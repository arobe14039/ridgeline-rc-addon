import {createChassis} from '../ridgeline/app/jolt.js'
import {tune} from '../ridgeline/app/tuning.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildWorld,tiles} from '../ridgeline/app/world.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {fleet} from '../ridgeline/app/models.js'

const {terrain,height}=buildWorld()
test('terrain tiles cover the physics mesh without dropping triangles',()=>{
 const parts=tiles(terrain)
 assert.equal(parts.reduce((n,g)=>n+g.index.count,0),terrain.index.count)
 const pos=terrain.attributes.position
 for(let i=0;i<pos.count;i+=97){
  assert.ok(Math.abs(pos.getY(i)-height(pos.getX(i),pos.getZ(i)))<.001)
 }
})

// Sample approaches for testing only. The game never prescribes a route.
const wash=z=>5*Math.sin(z*.083)+3*Math.sin(z*.18)
const drives=[
 ['High Mesa',0,0,-74,wash],
 ['Dry Lake',0,0,75,wash],
 ['Staircase',-46,0,-70,()=>-46],
 ['Razorback',48,0,-57,z=>48-6*Math.sin(z*.115)],
 ['Split Rock',-52,15,72,z=>-52+4*Math.sin(z*.18)],
 ['Devil’s Garden',54,0,72,()=>54]
]
for(const jolt of [false,true])for(const model of fleet)for(const [label,x,z,goal,line] of drives){
 test(model.id+' climbs or crosses '+label+' in 4L '+(jolt?'Jolt':'Classic'),async t=>{
  const engine=jolt?await createChassis():null
  if(engine)t.after(()=>engine.dispose())
  const car=new Crawler(height,jolt?tune(model,[]):model),dir=Math.sign(goal-z)
  car.reset(x,z,dir===1?Math.PI:0)
  for(let i=0;i<12000&&dir*(goal-car.p.z)>0;i++){
   const target=car.p.z+dir*3
   const yaw=Math.atan2(car.p.x-line(target),car.p.z-target)
   const steering=Math.max(-1,Math.min(1,Math.sin(yaw-car.yaw)*2.5))
   car.step(1,steering,false,true,engine)
  }
  assert.ok(dir*(goal-car.p.z)<=0)
  assert.ok(car.q.x**2+car.q.z**2<.5)
 })
}
