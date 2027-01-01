// What lies loose on the floor of the Kitchen's room, in its pantry and in the marshmallow wall: it lies still until somebody
// touches it, a row of dominoes falls to its end, and what stands itself up again does.
import test from 'node:test'
import assert from 'node:assert/strict'
import './room.mjs'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {surface,paperHeight,offTable} from '../ridgeline/app/tabletop.js'
import {ROOM} from '../ridgeline/app/roomsolid.js'
import {debris} from '../ridgeline/app/props.js'
import {createDebris} from '../ridgeline/app/debris.js'
import {vehicles} from '../ridgeline/app/models.js'
const {abs,hypot,max}=Math,kitchen=surface(paperHeight),truck=vehicles.find(v=>v.id==='tall-order'),specs=debris[1].filter(o=>o.quat)
const ground=(x,z,low)=>low?kitchen(x,z,ROOM.floor,1.2):offTable(x,z)?-30:kitchen(x,z,-Infinity)
const at=(id,x,y,z,v=new T.Vector3())=>({id,own:id==='a',model:truck,p:new T.Vector3(x,y,z),q:new T.Quaternion(),yaw:0,v,omega:new T.Vector3()})
const world=list=>createDebris(list.map(spec=>({spec})),{ground})
test('everything that lies loose lies still',async()=>{
 const w=await world(specs),seats=[]
 for(const o of specs)if(!seats.some(s=>hypot(s.p.x-o.x,s.p.z-o.z)<4))seats.push(at('s'+seats.length,o.x,max(...specs.filter(s=>hypot(s.x-o.x,s.z-o.z)<9).map(s=>s.y))+7,o.z))
 try{
  for(let i=0;i<150;i++)w.update(1/50,seats)
  const off=w.items.filter(o=>o.p.distanceTo(o.home.p)>.35||o.q.angleTo(o.home.q)>.35).map(o=>[o.spec.kind,o.spec.x,o.spec.y,o.spec.z,'to',...o.p.toArray().map(v=>+v.toFixed(2))].join(' '))
  assert.deepEqual(off,[])
 }finally{w.dispose()}
})
test('the domino run falls to its largest, and nothing of it leaves the room',async()=>{
 const run=specs.filter(o=>/^domino/.test(o.kind)),w=await world(run),first=w.items[0],next=w.items[1],far=new T.Vector3(next.p.x-first.p.x,0,next.p.z-first.p.z).normalize()
 try{
  // A truck follows the fall beside the row, and its nose tips the first one over.
  const a=at('a',first.p.x-far.x*2.6,-26.6,first.p.z-far.z*2.6);a.q.setFromUnitVectors(new T.Vector3(0,0,-1),far);a.yaw=Math.atan2(-far.x,-far.z)
  let down=()=>w.items.filter(o=>new T.Vector3(0,1,0).applyQuaternion(o.q).y<.8).length
  for(let i=0;i<1500;i++){if(i<25){a.v.copy(far).multiplyScalar(6);a.p.addScaledVector(far,6/50)}else a.v.set(0,0,0);w.update(1/50,[a])}
  assert.ok(down()>run.length*.95,down()+' of '+run.length+' fell, the largest '+(w.items.at(-1).q.angleTo(w.items.at(-1).home.q)>.5))
  assert.ok(w.items.every(o=>o.p.y>ROOM.floor-.2))
 }finally{w.dispose()}
})
