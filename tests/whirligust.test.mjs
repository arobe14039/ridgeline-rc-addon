import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {whirligust,racer,vehicles,rallyInch} from '../ridgeline/app/models.js'
import {tune,stats,slots} from '../ridgeline/app/tuning.js'
import {circuits,Lap,eligible,events} from '../ridgeline/app/trials.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {driver} from '../ridgeline/app/benchmark.js'

const upright=car=>1-2*(car.q.x**2+car.q.z**2)
const build=(model,parts={})=>tune(model,slots.map(([n])=>parts[n]??0))
test('the Gravel Hare keeps its network index and real proportions',()=>{
 assert.equal(vehicles.indexOf(whirligust),7)
 assert.ok(Math.abs(whirligust.wheelbase/rallyInch-104.3)<.01)
 assert.ok(Math.abs(whirligust.halfLength*2/rallyInch-184)<1)
 for(const e of events)assert.equal(eligible(e,'whirligust'),!e.offroad&&!e.ring)
})
test('the Gravel Hare drifts with the brake, recovers and stops upright',()=>{
 const car=new Crawler(()=>0,whirligust),top=stats(car.model)['Top speed · 4H'][0]
 const slip=()=>Math.abs(Math.asin((car.v.x*Math.cos(car.yaw)-car.v.z*Math.sin(car.yaw))/car.v.length()))
 for(let i=0;i<1400;i++)car.step(1,0)
 assert.ok(Math.abs(car.v.length()*3.6-top)<.2)
 for(let i=0;i<155;i++){car.step(1,1,true);assert.ok(upright(car)>.9)}
 assert.ok(slip()>.3&&slip()<1.05,'slip '+slip())
 for(let i=0;i<400;i++)car.step(1,0)
 assert.ok(slip()<.06)
 for(let i=0;i<620;i++)car.step(0,0,true)
 assert.ok(car.v.length()<.1&&upright(car)>.99)
})
test('the Gravel Hare does not tip over in flat turns, with any motor',()=>{
 for(const motor of [0,2])for(const speed of [300,700,1200]){
   const car=new Crawler(()=>0,build(whirligust,{motor}))
   for(let i=0;i<speed;i++)car.step(1,0)
   for(let i=0;i<500;i++){car.step(1,i<250?1:-1);assert.ok(upright(car)>.85)}
 }
})
for(const [course,seconds] of [[1,170]])test('the Gravel Hare laps '+circuits[course].name,()=>{
 const height=surface(paperHeight)
 const car=new Crawler(height,build(whirligust)),lap=new Lap(circuits[course],STEP)
 const route=driver('cup'),start=route.start,done=[]
 car.reset(start.x,start.z,start.a)
 for(let i=0;i<seconds/STEP&&done.length<2;i++){
   const input=route.controls(car,i)
   car.step(input.gas,input.steering,!!input.brake,false,undefined,input.airPitch);bumpProps(car)
   if(lap.step(car)==='finish')done.push(lap.finished)
 }
 console.log(circuits[course].name,done.map(l=>l.time))
 assert.equal(done.length,2)
})
