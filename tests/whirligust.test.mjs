import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {whirligust,racer,vehicles,rallyInch} from '../ridgeline/app/models.js'
import {tune,stats,slots} from '../ridgeline/app/tuning.js'
import {circuits,Lap,eligible,events} from '../ridgeline/app/trials.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight,guard,pilot} from '../ridgeline/app/playroom.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {rallyPath,rallyStart,rallyHalf,rallyLine} from '../ridgeline/app/rally.js'
import {createStunts} from '../ridgeline/app/stunts.js'
import {driver} from '../ridgeline/app/benchmark.js'

const desert=buildWorld().height,upright=car=>1-2*(car.q.x**2+car.q.z**2)
const build=(model,parts={})=>tune(model,slots.map(([n])=>parts[n]??0))
// Follow the rally road at a chosen pace in bends, or hold one throttle setting.
function rally(model,{bends=Infinity,gas},seconds,laps=Infinity){
 const car=new Crawler(desert,model),lap=new Lap(circuits[0],STEP),n=rallyPath.length,done=[]
 const gap=i=>Math.hypot(rallyPath[i].x-car.p.x,rallyPath[i].z-car.p.z)
 car.reset(rallyStart.x,rallyStart.z,rallyStart.a)
 let at=rallyPath.reduce((b,_,i)=>gap(i)<gap(b)?i:b,0),wide=0,low=1
 for(let i=0;i<seconds/STEP&&done.length<laps;i++){
   for(let j=0;j<30&&gap((at+1)%n)<=gap(at);j++)at=(at+1)%n
   const pace=car.v.length(),q=rallyPath[(at+Math.round((2.2+pace*.3)/.4))%n]
   const bend=[0,10,20].some(k=>rallyPath[(at+k)%n].curve)
   car.step(gas??(bend&&pace>bends?-.3:pace<bends+3?1:.5),Math.max(-1,Math.min(1,2.4*Math.sin(Math.atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw))))
   wide=Math.max(wide,Math.abs(rallyLine(car.p.x,car.p.z)));low=Math.min(low,upright(car))
   if(lap.step(car)==='finish')done.push(lap.finished.time)
 }
 return {done,wide,low}
}

test('the Gravel Hare keeps its network index and real proportions',()=>{
 assert.equal(vehicles.indexOf(whirligust),7)
 assert.ok(Math.abs(whirligust.wheelbase/rallyInch-104.3)<.01)
 assert.ok(Math.abs(whirligust.halfLength*2/rallyInch-184)<1)
 for(const e of events)assert.equal(eligible(e,'whirligust'),(!e.offroad||!!e.open)&&!e.ring)
})
test('the Gravel Hare takes the rally bends faster than the Apex and stays on the road',()=>{
 // The quickest cornering pace each car can hold for a lap without running wide.
 const quickest=model=>Math.min(...[12,13.5,15].map(bends=>rally(build(model),{bends},70,2)).filter(r=>r.done.length===2&&r.wide<rallyHalf&&r.low>.5).map(r=>Math.min(...r.done)))
 const rallyCar=quickest(whirligust),apex=quickest(racer)
 console.log('rally laps',rallyCar,apex)
 // Both land flat since 1.190.0, which lets the Apex hold a higher pace too.
 assert.ok(rallyCar<apex-.2)
})
test('the Gravel Hare stays on its wheels at a held throttle over every rally crest',()=>{
 for(const gas of [.65,.8,.9,1]){const {low}=rally(build(whirligust),{gas},45);assert.ok(low>.3,gas+' leaned to '+low)}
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
for(const [course,seconds] of [[1,170],[2,340]])test('the Gravel Hare laps '+circuits[course].name,()=>{
 const height=course===2?playHeight:surface(paperHeight)
 const car=new Crawler(height,build(whirligust)),lap=new Lap(circuits[course],STEP),stunts=createStunts()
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
