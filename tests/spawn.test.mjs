import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {place,atStart,LANE} from '../ridgeline/app/spawn.js'
import {debris,solids} from '../ridgeline/app/props.js'
import {items} from '../ridgeline/app/shared.js'
import {playItems} from '../ridgeline/app/playroom.js'
import {createDebris} from '../ridgeline/app/debris.js'
import {kitchenWorld} from '../ridgeline/app/room.js'
import {summit} from '../ridgeline/app/models.js'
const {hypot,abs}=Math
const toys=[[],items,playItems,[],[]]

test('sixteen drivers fit side by side at the start',()=>{
 const spots=Array.from({length:16},(_,i)=>place(i))
 for(const [i,a] of spots.entries())for(const b of spots.slice(i+1))assert.ok(abs(a.x-b.x)>=LANE-.01||abs(a.z-b.z)>=3.9)
})

test('no loose object belongs at the start or where planes are set down',()=>{
 for(let course=0;course<5;course++){
   for(const {x,z} of Array.from({length:8},(_,i)=>place(i)))assert.ok(atStart(course,x,z))
   for(const o of debris[course])if(!o.flex)assert.ok(!atStart(course,o.x,o.z,Math.min(o.wide??.6,1.2)),`${course}: ${o.id??o.kind} ${o.x},${o.z}`)
   for(const o of toys[course])if(o.kind!=='book'||o.h>.5)assert.ok(!atStart(course,o.x,o.z,o.w??o.r),`${course}: ${o.kind} ${o.x},${o.z}`)
   for(const o of solids(course,()=>0))if(!o.anchor)for(let i=0;i<8;i++){const p=place(i);assert.ok(abs(o.x-p.x)>1.1+o.r||abs(o.z-p.z)>1.8+o.r||o.y0>3,`${course}: post ${o.x},${o.z}`)}
 }
})

test('a light thing left at the start goes home, one left elsewhere stays',async()=>{
 const spec=debris[1].find(o=>o.id==='soda'),said=[]
 const world=await createDebris([{spec},{spec:{...spec,x:spec.x+4}}],{ground:()=>0,clear:(x,z,r)=>atStart(1,x,z,r)})
 try{
   const [a,b]=world.items,truck={id:'self',own:true,model:summit,p:new V(2.65,.9,0),q:new Q(),yaw:0,v:new V(),omega:new V()}
   // As another driver left them.
   world.place([[0,5,a.p.y,-4,0,0,0,1],[1,20,b.p.y,20,0,0,0,1]])
   assert.ok(world.near(5,-4,1.15,1.85));assert.ok(!world.near(-2.65,0,1.15,1.85))
   for(let k=0;k<120;k++){world.update(1/30,[truck]);said.push(...world.report())}
   assert.ok(a.p.distanceTo(a.home.p)<.1,'home');assert.ok(!world.near(5,-4,1.15,1.85))
   assert.equal(said.filter(row=>row[0]===0).length,1,'the others hear it once')
   assert.ok(hypot(b.p.x-20,b.p.z-20)<.5,'stays')
 }finally{world.dispose()}
})

test('a can pushed to the start goes back, but not onto a driver',async()=>{
 const world=await kitchenWorld(1),can=items[0]
 const car=(x,z)=>{const s={state:Array(54).fill(0)};s.state[1]=x;s.state[2]=z;s.state[7]=.9;s.state[11]=1;s.state[18]=1;return s}
 const pusher=car(0,0),waiting=car(can.x,can.z+30),drivers=new Set([pusher])
 const at=()=>world.snapshot()[0]
 try{
   for(let turn=0;turn<8&&!atStart(1,at()[0],at()[2],-1);turn++){
     const [x,,z]=at(),far=hypot(x,z),dx=-x/far,dz=-z/far
     pusher.state[1]=x-dx*4;pusher.state[2]=z-dz*4;world.step(drivers,1/30)
     for(let k=0;k<400&&hypot(at()[0],at()[2])>1.5&&(at()[0]*dx+at()[2]*dz)<-.3;k++){pusher.state[1]+=dx*.1;pusher.state[2]+=dz*.1;world.step(drivers,1/30)}
   }
   assert.ok(atStart(1,at()[0],at()[2]),'pushed to '+at().slice(0,3))
   // Somebody stands where it belongs.
   waiting.state[2]=can.z;drivers.add(waiting);pusher.state[1]=-30;pusher.state[2]=10
   for(let k=0;k<240;k++)world.step(drivers,1/30)
   assert.ok(hypot(at()[0]-can.x,at()[2]-can.z)>4,'waits')
   waiting.state[2]=can.z+30
   for(let k=0;k<240;k++)world.step(drivers,1/30)
   assert.ok(hypot(at()[0]-can.x,at()[2]-can.z)<.3,'home, is at '+at().slice(0,3))
 }finally{world.dispose()}
})
