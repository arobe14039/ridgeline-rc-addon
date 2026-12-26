import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {loose,clutter,things,carriages,workshopLife} from '../ridgeline/app/clutter.js'
import {cupPath,cupStarts,tablePlaces,offTable,surface,paperHeight,terrainPatches} from '../ridgeline/app/tabletop.js'
import {debris,solids,solidField} from '../ridgeline/app/props.js'
import {createDebris} from '../ridgeline/app/debris.js'
import {crawls} from '../ridgeline/app/crawls.js'
import {runways,RUNWAY} from '../ridgeline/app/rings.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {fleet} from '../ridgeline/app/models.js'
const {hypot,abs,sin,cos,min,max}=Math
const {flights,butterflies,butterflyAt,bees,beeAt,railAt,railLength,trainPosts,moveTrain}=workshopLife
const height=surface(paperHeight),live=surface(paperHeight,terrainPatches(),true),posts=solids(1,height)
const {size}=(()=>{
 const b=fs.readFileSync(new URL('../ridgeline/app/scans-larder.bin',import.meta.url)),n=b.readUInt32LE(0)
 return {size:JSON.parse(b.subarray(4,4+n).toString())}
})()

test('every loose thing and carriage has a scan',()=>{
 for(const [id] of [...clutter,...carriages,['redplane'],['woodplane']])assert.ok(size[id],id)
 for(const [id] of clutter)assert.ok(things[id],id)
 assert.ok(loose.every(o=>debris[1].includes(o)))
})

test('loose groceries keep off the race, the crawls, the runways and the starts',()=>{
 for(const o of loose){
   const at=`${o.id} ${o.x},${o.z}`
   assert.ok(!offTable(o.x,o.z,1.2),at+' hangs over the edge')
   // The road is 5 wide each side of its middle.
   assert.ok(cupPath.every(p=>hypot(p.x-o.x,p.z-o.z)>5.4+min(o.wide,2.6)),at+' on the Kitchen Cup')
   for(const c of crawls)if(c.course===1)[c.start,...c.gates].forEach((a,i,all)=>{
     const b=all[i+1]??a,l=(b.x-a.x)**2+(b.z-a.z)**2,t=l?max(0,min(1,((o.x-a.x)*(b.x-a.x)+(o.z-a.z)*(b.z-a.z))/l)):0
     assert.ok(hypot(a.x+(b.x-a.x)*t-o.x,a.z+(b.z-a.z)*t-o.z)>2+o.wide,at+' on '+c.id)
   })
   for(const r of runways[1]){
     const u=o.x-r.x,v=o.z-r.z
     assert.ok(abs(u*cos(r.a)-v*sin(r.a))>RUNWAY.width/2+min(o.wide,2.6)||abs(u*sin(r.a)+v*cos(r.a))>RUNWAY.length/2+o.wide,at+' on a runway')
   }
   for(const [x,z] of [[0,0],...tablePlaces.map(p=>p.slice(1,3)),...cupStarts.map(s=>[s[1].x,s[1].z])])assert.ok(hypot(o.x-x,o.z-z)>1.9+o.wide,at+' at a start')
 }
})

test('the railway is clear and its train stops a truck without throwing it',()=>{
 for(let s=0;s<railLength;s+=.4){
   const {x,z,turn}=railAt(s),q=railAt(s+.01)
   for(let a=0;a<6.3;a+=.7)assert.equal(height(x+.8*cos(a),z+.8*sin(a)),0)
   for(const o of [...debris[1],...posts])assert.ok(hypot(o.x-x,o.z-z)>.68+(o.wide??o.r??.3)*.75,`${o.id??o.kind??'post'} ${o.x},${o.z}`)
   assert.ok(((q.x-x)*sin(turn)+(q.z-z)*cos(turn))>.009,'faces the way it goes')
 }
 const train=trainPosts(),field=solidField([]),sim=new Crawler(live,fleet[0])
 sim.reset(57.6,48,0)
 let top=0
 for(let i=0;i<30/STEP;i++){moveTrain(train,i*STEP);sim.step(0,0);field.bump(sim,train);top=max(top,hypot(sim.v.x,sim.v.z));assert.ok(sim.q.x**2+sim.q.z**2<.3,'stays on its wheels')}
 assert.ok(top<6,'pushed at '+top)
})

test('nothing in the air touches the counter or a tall object, or jumps',()=>{
 const tall=(x,z)=>max(height(x,z),...posts.filter(o=>hypot(o.x-x,o.z-z)<o.r+.8).map(o=>o.y1))
 for(const [id,path] of Object.entries(flights)){
   let last=path(0)
   for(let t=.1;t<400;t+=.1){
     const [x,y,z]=path(t)
     assert.ok(y>tall(x,z)+.6,`${id} ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`)
     assert.ok(hypot(x-last[0],y-last[1],z-last[2])<3,'smooth');last=[x,y,z]
   }
 }
 for(const i of butterflies){
   let last=butterflyAt(0,i)
   for(let t=.05;t<300;t+=.05){const p=butterflyAt(t,i);assert.ok(hypot(p.x-last.x,p.y-last.y,p.z-last.z)<1,`butterfly ${i} at ${t}`);assert.ok(p.y>0);last=p}
 }
 for(const i of bees)for(let t=0;t<60;t+=.5)assert.ok(beeAt(t,i).y>1)
})

test('groceries stay put until hit, then move and settle',async()=>{
 const ids=[...new Set(loose.map(o=>o.id))],kinds=ids.map(id=>loose.find(o=>o.id===id))
 const world=await createDebris(kinds.map((spec,i)=>({spec:{...spec,x:i*60,z:0,lift:spec.lift>.6?0:spec.lift}})),{ground:()=>0})
 try{
   for(const [i,item] of world.items.entries()){
     const truck={id:'self',own:true,model:fleet[0],p:new V(item.p.x+item.spec.wide+2.5,.9,item.p.z),q:new Q(),yaw:0,v:new V(),omega:new V()}
     for(let k=0;k<50;k++)world.update(1/30,[truck])
     assert.ok(item.p.distanceTo(item.home.p)<.12,`${ids[i]} stands still, moved ${item.p.distanceTo(item.home.p).toFixed(2)}`)
     // Drive through it sideways.
     truck.v.set(-6,0,0)
     for(let k=0;k<70;k++){truck.p.x-=6/30;world.update(1/30,[truck])}
     assert.ok(item.p.distanceTo(item.home.p)>.3,ids[i]+' moves')
     truck.p.set(-200,1,-200);truck.v.set(0,0,0)
     for(let k=0;k<400&&world.active;k++)world.update(1/30,[truck])
     assert.ok(Number.isFinite(item.p.y),ids[i]);world.reset()
   }
 }finally{world.dispose()}
})
