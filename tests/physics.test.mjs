import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP,steerAngle,heightField} from '../ridgeline/app/physics.js'
import {Vector3 as V} from '../ridgeline/app/node_modules/three/build/three.module.js'

function run(car,seconds,...inputs){
  for(let i=0;i<Math.round(seconds/STEP);i++)car.step(...inputs)
}
// Velocity of the combined center of mass: frame 84%, each hub 4%.
function momentum(c){
  const up=new V(0,1,0).applyQuaternion(c.q)
  const at=r=>new V().crossVectors(c.omega,r).add(c.v)
  const total=at(up.clone().multiplyScalar(-(c.model.massDrop??0))).multiplyScalar(.84)
  for(const w of c.wheels)total.addScaledVector(at(new V(w.x,-w.length,w.z).applyQuaternion(c.q)).addScaledVector(up,w.hubSpeed||0),.04)
  return total
}
const flat=()=>new Crawler(()=>0)

test('flat static equilibrium supports weight equally',()=>{
  const c=flat()
  run(c,3,0,0)
  assert.ok(Math.abs(c.p.y-(.65-9.81/(4*260)))<.001)
  for(const w of c.wheels)assert.ok(Math.abs(w.load-9.81/4)<.001)
})
test('low range climbs 45 degrees and holds on drag brake',()=>{
  const c=new Crawler((x,z)=>-z)
  run(c,3,1,0,false,true)
  assert.ok(c.p.z< -1.4)
  run(c,2,0,0)
  const stop=c.p.clone()
  run(c,3,0,0)
  assert.ok(c.p.distanceTo(stop)<.01)
})
test('airborne wheels cannot accelerate chassis, landing settles',()=>{
  const c=flat()
  c.p.y=3
  run(c,.35,1,0)
  assert.ok(c.drive>1 && c.wheels.every(w=>!w.load))
  // The motor may pitch the chassis about the rig's center of mass, but the
  // frame and four hubs together must gain no horizontal momentum.
  assert.ok(Math.abs(momentum(c).z)<.01 && c.v.y< -3)
  run(c,4,0,0,true)
  assert.ok(Math.abs(c.p.y-.65)<.01 && c.v.length()<.01)
})
test('roof contact and recovery',()=>{
  const c=flat()
  c.q.set(0,0,1,0)
  c.p.y=1.5
  run(c,2,0,0)
  assert.ok(Math.abs(c.q.z)>.99 && c.p.y>1)
  c.reset(0,0,0)
  assert.ok(c.q.w>.99 && c.wheels.every(w=>w.load>0))
})
test('Ackermann steering, rear weight transfer and braking distance',()=>{
  assert.ok(steerAngle(.5,-.805,-.94)>steerAngle(.5,.805,-.94))
  const c=flat()
  run(c,.25,1,0)
  assert.ok(c.wheels[1].load>c.wheels[0].load)
  run(c,3,5.2/7.7,0)
  const start=c.p.z
  run(c,2,0,0,true)
  assert.ok(start-c.p.z>.4 && start-c.p.z<2 && c.v.length()<.05)
  run(c,1,-1,0)
  assert.ok(c.v.z>1)
})
test('height interpolates both terrain triangles',()=>{
  const arr=new Float32Array(261*321*3)
  arr[4]=1;arr[784]=1;arr[787]=4
  const h=heightField(arr)
  assert.ok(Math.abs(h(-35.925,-73.925)-.5)<1e-6)
  assert.ok(Math.abs(h(-35.775,-73.775)-2.5)<1e-6)
})
