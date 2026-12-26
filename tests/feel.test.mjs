import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler} from '../ridgeline/app/physics.js'
import {summit,cj7,k10,wrangler,racer} from '../ridgeline/app/models.js'
import {tune,slots} from '../ridgeline/app/tuning.js'

const flat=model=>new Crawler(()=>0,model)
const run=(car,n,...inputs)=>{for(let i=0;i<n;i++)car.step(...inputs)}
const pitch=({q})=>Math.asin(2*(q.w*q.x-q.y*q.z))
// Angle between the nose and the direction of travel, positive in a left turn.
function slide(car){
 const side=car.v.x*Math.cos(car.yaw)-car.v.z*Math.sin(car.yaw)
 const ahead=-car.v.x*Math.sin(car.yaw)-car.v.z*Math.cos(car.yaw)
 return Math.atan2(side,ahead)
}
function drifting(turn=1){
 const car=flat(racer)
 run(car,1100,1,0)
 run(car,60,1,turn,true)
 run(car,480,1,turn)
 return car
}

test('a tapped handbrake starts a drift that throttle and steering hold',()=>{
 for(const turn of [1,-1]){
   const car=drifting(turn)
   assert.ok(slide(car)*turn>.25&&slide(car)*turn<.6,'angle '+slide(car))
   assert.ok(car.v.length()>12,'speed '+car.v.length())
 }
 const gentle=drifting(.5)
 assert.ok(slide(gentle)>.15&&slide(gentle)<slide(drifting(1)),'less steering holds less angle')
})
test('lifting, straightening and countersteering each end the drift',()=>{
 for(const [gas,turn] of [[0,1],[1,0],[1,-1]]){
   const car=drifting()
   run(car,150,gas,turn)
   assert.ok(Math.abs(slide(car))<.12,gas+' '+turn+' '+slide(car))
   assert.equal(car.driftMix,0)
 }
})
test('steering alone never starts a drift',()=>{
 const car=flat(racer)
 run(car,1100,1,0)
 run(car,540,1,1)
 assert.equal(car.driftMix,0)
 assert.ok(Math.abs(slide(car))<.1)
})
for(const model of [summit,cj7,k10,wrangler,racer])test(model.id+' pitches with the motor in the air and lands without trampolining',()=>{
 const tilt=(...inputs)=>{
   const car=flat(model)
   run(car,900,.5,0)
   car.p.y=12
   run(car,90,...inputs)
   return pitch(car)
 }
 const steady=tilt(.5,0),gas=tilt(1,0),brake=tilt(0,0,true)
 assert.ok(gas>steady+.01,'throttle lifts the nose')
 assert.ok(brake<steady-.03,'braking drops the nose')
 const car=flat(model)
 car.p.y+=1.5
 let rise=0
 for(let i=0;i<540;i++){car.step(0,0);rise=Math.max(rise,car.v.y)}
 assert.ok(rise<1.4,'rebound '+rise)
 assert.ok(car.v.length()<.01)
})
test('crawler tires settle promptly after a full-speed turn',()=>{
 for(const model of [summit,cj7,k10,wrangler]){
   const car=flat(model)
   run(car,900,1,0)
   run(car,360,1,.3)
   run(car,45,1,0)
   assert.ok(Math.abs(car.omega.y)<.05,model.id+' '+car.omega.y)
 }
})
const build=(model,parts)=>tune(model,slots.map(([name])=>parts[name]??0))
const upright=({q})=>1-2*(q.x*q.x+q.z*q.z)
test('tall, grippy, fast builds hold full steering on flat ground without rolling over',()=>{
 const parts={motor:2,battery:2,gear:2,tire:1,size:1,lift:1}
 for(const base of [racer,summit,cj7,k10,wrangler])for(const turn of [()=>1,i=>i%144<72?1:-1]){
   const car=flat(build(base,parts))
   run(car,3000,1,0)
   for(let i=0;i<700;i++){
     car.step(1,turn(i))
     assert.ok(upright(car)>.8,base.id+' leaned over at '+i)
   }
 }
})
test('a fast Apex survives a step in the surface while turning at top speed',()=>{
 const car=new Crawler((x,z)=>z<-12?.1:0,build(racer,{motor:2,battery:2,gear:2}))
 car.reset(0,0,0)
 car.v.z=-32;car.drive=32
 for(const w of car.wheels)w.speed=32
 for(let i=0;i<400;i++){car.step(1,1);assert.ok(upright(car)>.3)}
})
