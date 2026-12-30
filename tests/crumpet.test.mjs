import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {crumpet,racer,vehicles} from '../ridgeline/app/models.js'
import {tune,stats,slots} from '../ridgeline/app/tuning.js'
import {circuits,Lap,eligible,events} from '../ridgeline/app/trials.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight,guard,pilot} from '../ridgeline/app/playroom.js'
import {createStunts} from '../ridgeline/app/stunts.js'
import {driver} from '../ridgeline/app/benchmark.js'

test('the Crumpet keeps its network index and real proportions',()=>{
 assert.equal(vehicles.indexOf(crumpet),6)
 const inch=crumpet.wheelbase/80
 assert.ok(Math.abs(crumpet.halfLength*2/inch-137.6)<1)
 assert.ok(Math.abs(crumpet.track/inch-46.3)<.01)
 for(const e of events)assert.equal(eligible(e,'crumpet'),(!e.offroad||!!e.open)&&!e.ring)
})
test('the Crumpet is a little slower than the Apex, drifts, recovers and stops upright',()=>{
 const car=new Crawler(()=>0,crumpet),top=stats(car.model)['Top speed · 4H'][0]
 const slip=()=>Math.abs(Math.asin((car.v.x*Math.cos(car.yaw)-car.v.z*Math.sin(car.yaw))/car.v.length()))
 const up=()=>1-2*(car.q.x**2+car.q.z**2)
 assert.ok(top<stats(tune(racer,[]))['Top speed · 4H'][0])
 for(let i=0;i<1400;i++)car.step(1,0)
 assert.ok(Math.abs(car.v.length()*3.6-top)<.2)
 for(let i=0;i<155;i++){car.step(1,1,true);assert.ok(up()>.9)}
 assert.ok(slip()>.3&&slip()<.95,'slip '+slip())
 for(let i=0;i<400;i++)car.step(1,0)
 assert.ok(slip()<.06)
 for(let i=0;i<620;i++)car.step(0,0,true)
 assert.ok(car.v.length()<.1&&up()>.99)
})
test('the Crumpet does not tip over in flat turns, with any motor',()=>{
 for(const motor of [0,2])for(const speed of [300,700,1200]){
   const car=new Crawler(()=>0,tune(crumpet,slots.map(([n])=>n==='motor'?motor:0)))
   for(let i=0;i<speed;i++)car.step(1,0)
   for(let i=0;i<500;i++){car.step(1,i<250?1:-1);assert.ok(1-2*(car.q.x**2+car.q.z**2)>.85)}
 }
})
for(const [course,seconds] of [[1,170],[2,340]])test('the Crumpet laps '+circuits[course].name,()=>{
 const height=course===2?playHeight:surface(paperHeight)
 const car=new Crawler(height,tune(crumpet,[])),lap=new Lap(circuits[course],STEP),stunts=createStunts()
 const route=driver('cup'),start=course===2?circuits[2].start:route.start,done=[]
 car.reset(start.x,start.z,start.a)
 for(let i=0;i<seconds/STEP&&done.length<2;i++){
   const input=course===2?pilot(car):route.controls(car,i)
   if(course!==2||!stunts.step(car,input.gas,STEP)){
     car.step(input.gas,input.steering,!!input.brake,false,undefined,input.airPitch)
     course===2?guard(car,STEP):bumpProps(car)
   }
   if(lap.step(car)==='finish')done.push(lap.finished)
 }
 console.log(circuits[course].name,done.map(l=>l.time))
 assert.equal(done.length,2)
})
