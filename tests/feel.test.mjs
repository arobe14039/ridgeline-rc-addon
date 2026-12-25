import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler} from '../ridgeline/app/physics.js'
import {summit,cj5,k10,racer} from '../ridgeline/app/models.js'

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
for(const model of [summit,cj5,k10,racer])test(model.id+' pitches with the motor in the air and lands without trampolining',()=>{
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
 for(const model of [summit,cj5,k10]){
   const car=flat(model)
   run(car,900,1,0)
   run(car,360,1,.3)
   run(car,45,1,0)
   assert.ok(Math.abs(car.omega.y)<.05,model.id+' '+car.omega.y)
 }
})
