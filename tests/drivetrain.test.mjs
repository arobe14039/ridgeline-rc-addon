import test from 'node:test'
import assert from 'node:assert/strict'
import {createChassis} from '../ridgeline/app/jolt.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {fleet} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {patchGrip,tractionLimit} from '../ridgeline/app/drivetrain.js'
import {kitchenGrip} from '../ridgeline/app/tabletop.js'

test('tread spans surfaces, combined slip and load reduce friction coefficient',()=>{
 assert.equal(patchGrip(x=>x<0?.5:1,0,0,0,-1,.4),.875)
 assert.ok(kitchenGrip(32,-20)<kitchenGrip(49,-20))
 const limit=(load,slip,side)=>tractionLimit(load,1.32,1,slip,side,3)/load
 assert.ok(limit(4,0,0)<limit(2,0,0))
 assert.ok(limit(2,.4,.5)<limit(2,.4,0))
})
for(const base of fleet)test(base.id+' split grip, locking, braking and reverse',async t=>{
 const engine=await createChassis()
 t.after(()=>engine.dispose())
 const flat=()=>0
 flat.grip=x=>x<0?.05:1
 const spread=[],travel=[]
 for(const mode of [0,1,2]){
   const car=new Crawler(flat,tune(base,[]))
   car.diffs=[mode,mode]
   for(let i=0;i<144;i++)car.step(1,0,false,false,engine)
   spread.push(car.wheels[0].speed-car.wheels[2].speed)
   travel.push(-car.p.z)
   for(const i of [0,1])assert.ok(Math.abs(car.wheels[i].speed+car.wheels[i+2].speed-2*car.drive)<1e-6)
   car.height=()=>0
   for(let i=0;i<540;i++)car.step(0,0,true,false,engine)
   assert.ok(car.wheels.every(w=>Math.abs(w.speed)<.01)&&car.v.length()<.05)
   car.reset(0,0,0)
   for(let i=0;i<250;i++)car.step(-1,0,false,true,engine)
   assert.ok(car.p.z>1&&car.wheels.every(w=>w.speed<0))
 }
 assert.ok(spread[0]===0&&spread[1]>0&&spread[1]<spread[2])
 assert.ok(travel[0]>travel[2]&&travel[1]>travel[2])
})
