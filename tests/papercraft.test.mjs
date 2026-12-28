import test from 'node:test'
import assert from 'node:assert/strict'
import {surface,paperHeight,terrainPatches,jumps,jumpHeight,windmills,cupPath,bubbleSheets,flourAt,spills} from '../ridgeline/app/tabletop.js'
import {solids,debris} from '../ridgeline/app/props.js'
import {createDebris} from '../ridgeline/app/debris.js'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {events} from '../ridgeline/app/trials.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {leverAt,breadAt} from '../ridgeline/app/clutter.js'
import {fleet} from '../ridgeline/app/models.js'
import {createCereal,BACK} from '../ridgeline/app/cereal.js'
import {createTire,STEP as PRINT,REACH} from '../ridgeline/app/flour.js'
import {createBubbles,REFILL} from '../ridgeline/app/bubblewrap.js'
const {hypot,PI,abs,max}=Math
const height=surface(paperHeight),bare=surface(paperHeight,undefined,undefined,false),live=surface(paperHeight,terrainPatches(),true)

test('the cardboard jumps lie on bare worktop',()=>{
 for(const o of jumps){
   assert.equal(jumpHeight(o.x-.1,o.z),0)
   for(let u=0;u<=o.line.at(-1)[0];u+=.4)for(let v=-o.w/2+.1;v<o.w/2;v+=.5)assert.ok(abs(height(o.x+u,o.z+v)-jumpHeight(o.x+u,o.z+v))<1e-9,`${o.x+u},${o.z+v}`)
   for(const p of solids(1,height)){const u=max(o.x-p.x,0,p.x-o.x-o.line.at(-1)[0]),v=max(0,abs(p.z-o.z)-o.w/2);assert.ok(hypot(u,v)>p.r,`post at ${p.x},${p.z}`)}
 }
})
for(const model of fleet.filter(m=>!m.fly&&!m.plane&&!m.heli))for(const [way,x] of [[1,7],[-1,51]])test(`${model.id} drives the cardboard jumps ${way>0?'east':'west'}`,()=>{
 const sim=new Crawler(live,model);sim.reset(x,-69,-way*PI/2)
 let least=1,t=0
 for(;t<40&&(sim.p.x-29)*way<17;t+=STEP){
   const fast=hypot(sim.v.x,sim.v.z),off=(sim.p.z+69)*way
   sim.step(fast<6?.6:0,0);least=Math.min(least,1-2*(sim.q.x**2+sim.q.z**2))
   assert.ok(abs(off)<6,'wanders off')
 }
 assert.ok(t<40,`stuck at ${sim.p.x.toFixed(1)}`);assert.ok(least>.3,'fell over')
})
test('windmills stand beside the ways, on bare worktop',()=>{
 for(const [x,z] of windmills){
   assert.ok(bare(x,z)<.05,`${x},${z}`)
   assert.ok(cupPath.every(p=>hypot(p.x-x,p.z-z)>6),`${x},${z}`)
   for(const e of events)if(e.course===1&&!e.air)for(const p of e.path??[])if((p.y??0)<3.5)assert.ok(hypot(p.x-x,p.z-z)>(p.half??1)+.7,`${x},${z} on ${e.id}`)
 }
})
test('the toaster pops its bread up and catches it again',()=>{
 let top=0
 for(const i of [0,1])for(let t=0;t<48;t+=.01){
   const a=breadAt(t,i),b=breadAt(t+.01,i)
   assert.ok(abs(a.y-b.y)<.4,`jumps at ${t.toFixed(2)}: ${a.y} to ${b.y}`);assert.ok(a.y>=-1.76);top=max(top,a.y)
 }
 assert.ok(top>1.5&&top<4,`${top}`);assert.deepEqual([leverAt(3),leverAt(12),leverAt(20)],[0,1,0]);assert.ok(43200%24===0)
})

test('a tap on the smallest domino brings down the whole run, and it stands up again when everybody has left',async()=>{
 const specs=debris[1].filter(o=>o.kind==='domino'),ground=surface(paperHeight),world=await createDebris(specs.map(spec=>({spec})),{ground,posts:solids(1,ground)})
 try{
   assert.equal(specs.length,20)
   const up=()=>world.items.filter(o=>new V(0,1,0).applyQuaternion(o.q).y>.95).length
   const truck={id:'self',own:true,model:fleet[0],p:new V(-3,.9,specs[0].z),q:new Q().setFromAxisAngle(new V(0,1,0),-Math.PI/2),yaw:-Math.PI/2,v:new V(),omega:new V()}
   for(let k=0;k<90;k++)world.update(1/60,[truck])
   assert.equal(up(),20,'they stand while a truck waits beside them')
   // Forward until the bumper touches, and back.
   for(let k=0;k<620;k++){const v=k<130&&up()>19?2:k<260?-2:0;truck.v.set(v,0,0);truck.p.x+=v/60;world.update(1/60,[truck])}
   assert.equal(up(),0,'all down')
   truck.v.set(0,0,0);truck.p.set(-40,.9,-60)
   for(let k=0;k<60*23;k++)world.update(1/60,[truck])
   assert.equal(up(),20,'and up again')
   const rows=[];for(let k=0;k<20;k++)rows.push(...world.report())
   world.place(rows);assert.ok(world.items.every(o=>!o.moved),'at home for everybody')
 }finally{world.dispose()}
})
test('bubble wrap lies on bare worktop beside the race line',()=>{
 for(const o of bubbleSheets){
   const {spots}=createBubbles([o])
   for(const [x,z] of spots){
     assert.equal(height(x,z),0,`${x},${z}`)
     assert.ok(cupPath.every(p=>hypot(p.x-x,p.z-z)>6),`on the track at ${x},${z}`)
     for(const p of solids(1,height))assert.ok(hypot(p.x-x,p.z-z)>p.r,`post at ${p.x},${p.z}`)
   }
 }
})
test('bubbles pop once under a wheel and fill again',()=>{
 const life=createBubbles(),[x,z]=life.spots[40],burst=life.press(x,z,.34)
 assert.ok(burst.includes(40)&&burst.length<5);assert.deepEqual(life.press(x,z,.34),[])
 for(let t=0;t<REFILL+15;t++)life.age(1)
 assert.deepEqual(life.press(x,z,.34),burst);assert.deepEqual(life.press(x+80,z,.34),[])
})
test('a tire marks the flour, then the worktop until it is clean',()=>{
 const tire=createTire(),prints=[]
 for(let z=-14;z<44;z+=.1){const p=tire.roll(-39,z,true);if(p)prints.push(p)}
 const inside=prints.filter(p=>p.white),out=prints.filter(p=>!p.white)
 assert.ok(inside.length>10&&inside.every(p=>flourAt(p.X,p.Z)))
 assert.ok(out[0].strength>.9&&out.every((p,i)=>!i||p.strength<out[i-1].strength),'they grow fainter')
 assert.ok(out.at(-1).Z<-3+REACH+1&&out.at(-1).Z>20)
 for(const [i,p] of prints.entries()){assert.ok(p.length>=PRINT&&p.length<PRINT+.11);if(i)assert.equal(p.z,prints[i-1].Z)}
 assert.equal(tire.roll(-39,-20,true),null,'no print across a jump to another place')
 tire.roll(-39,-20,false);assert.equal(tire.roll(-39,-21,true),null,'nor through the air')
})
test('the sugar pyramid waits for a truck, falls, and is built again',async()=>{
 const specs=debris[1].filter(o=>o.kind==='sugar'),ground=surface(paperHeight),posts=solids(1,ground),world=await createDebris(specs.map(spec=>({spec})),{ground,posts})
 try{
   assert.equal(specs.length,28)
   for(const o of specs){assert.ok(ground(o.x,o.z)<.01);for(const p of posts)assert.ok(hypot(p.x-o.x,p.z-o.z)>p.r+.6,`post at ${p.x},${p.z}`)}
   const shifted=()=>world.items.filter(o=>o.p.distanceTo(o.home.p)>.3).length
   const truck={id:'self',own:true,model:fleet[0],p:new V(-.6,.9,-21.9),q:new Q(),yaw:0,v:new V(),omega:new V()}
   for(let k=0;k<240;k++)world.update(1/60,[truck])
   assert.equal(shifted(),0,'it stands while a truck waits in front')
   for(let k=0;k<200;k++){truck.v.set(0,0,k<50?-6:0);truck.p.z+=truck.v.z/60;world.update(1/60,[truck])}
   assert.ok(shifted()>15,`${shifted()} fell`)
   truck.p.set(-40,.9,-60)
   for(let k=0;k<60*24;k++)world.update(1/60,[truck])
   assert.equal(shifted(),0,'and up again')
 }finally{world.dispose()}
})
test('spilled cereal scatters, comes to rest on the worktop and finds its heap again',()=>{
 let seed=5;const rand=()=>(seed=seed*16807%2147483647)/2147483647,heap=createCereal(height,rand),[x,z,r]=spills[0]
 for(const o of heap.list)assert.ok(height(o.home.x,o.home.z)<.03&&cupPath.every(p=>hypot(p.x-o.home.x,p.z-o.home.z)>5.4))
 const truck={own:true,sim:{p:new V(x,.8,z+6),v:new V(0,0,-6),yaw:0}}
 let hit=0
 for(let k=0;k<120;k++){truck.sim.p.z-=.1;hit+=heap.update(1/60,[truck]).hit}
 assert.ok(hit>25,`${hit} hit`)
 truck.sim.p.set(x+60,.8,z);truck.sim.v.set(0,0,0)
 for(let k=0;k<60*5;k++)heap.update(1/60,[truck])
 const gone=heap.list.filter(o=>o.moved)
 assert.ok(gone.length>25&&gone.every(o=>!o.awake&&hypot(o.x-o.home.x,o.z-o.home.z)<14&&abs(o.y-height(o.x,o.z))<.1))
 for(let k=0;k<20*(BACK+3);k++)heap.update(1/20,[truck])
 assert.ok(heap.list.every(o=>o.x===o.home.x&&o.y===o.home.y&&o.size===1))
})
