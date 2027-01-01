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
import {cookieCrane} from '../ridgeline/app/floorgames.js'
import {crane} from '../ridgeline/app/floordata.js'
const {abs,hypot,max,cos,sin}=Math,kitchen=surface(paperHeight),truck=vehicles.find(v=>v.id==='tall-order'),specs=debris[1].filter(o=>o.quat)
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
test('the magnet carries the cutters into the biscuit tin, and the game counts them',async()=>{
 const heli=vehicles.find(v=>v.body==='heli'),w=await world(specs.filter(o=>/^tin_cutter/.test(o.kind))),count=cookieCrane(),said=[],c={...at('a',0,0,0),model:heli},face={p:new T.Vector3()}
 const fly=(x,y,z,on,pace=7)=>{for(let k=0;k<900;k++){const d=new T.Vector3(x,y,z).sub(face.p),l=d.length();if(l<.02)break;face.p.addScaledVector(d,Math.min(1,pace/50/l));c.p.copy(face.p);c.p.y+=3.2;w.lift(on?face:null,1/50);w.update(1/50,[c]);count(1/50,w,[c],s=>said.push(s))}}
 try{
  for(const [i,o] of w.items.entries()){
   face.p.set(o.p.x,o.p.y+5,o.p.z);fly(o.p.x,o.p.y+5.1,o.p.z,false);for(let k=0;k<5;k++)w.update(1/50,[c])
   fly(o.p.x,o.p.y+1.1,o.p.z,true,4);const held=w.lift(face,1/50);assert.equal(held,o,o.spec.kind+' hangs on the magnet')
   fly(o.p.x,-20,o.p.z,true);assert.ok(o.p.y>-22.5,o.spec.kind+' went up, to '+o.p.y)
   const a=i*1.05;fly(crane.x+cos(a)*2.9,-20,crane.z+sin(a)*2.9,true);fly(crane.x+cos(a)*2.9,-24.6,crane.z+sin(a)*2.9,true);fly(crane.x+cos(a)*2.9,-23,crane.z+sin(a)*2.9,false,2)
   for(let k=0;k<40;k++){w.update(1/50,[c]);count(1/50,w,[c],s=>said.push(s))}
  }
  assert.equal(said.at(-1),'All 6 cutters are in the tin!',said.join(', '))
  c.p.set(crane.x+30,-20,crane.z);for(let k=0;k<400;k++){w.update(1/50,[c]);count(1/50,w,[c],s=>said.push(s))}
  assert.ok(w.items.every(o=>o.p.distanceTo(o.home.p)<.01),'put out again')
 }finally{w.dispose()}
})
