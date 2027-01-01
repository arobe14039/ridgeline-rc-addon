import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {loose,clutter,things,carriages,workshopLife,loop} from '../ridgeline/app/clutter.js'
import {cupPath,cupStarts,tablePlaces,offTable,surface,paperHeight,terrainPatches} from '../ridgeline/app/tabletop.js'
import {debris,solids,solidField} from '../ridgeline/app/props.js'
import {createDebris} from '../ridgeline/app/debris.js'
import {events} from '../ridgeline/app/trials.js'
import {runways,RUNWAY} from '../ridgeline/app/rings.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {summit} from '../ridgeline/app/models.js'
const {hypot,abs,sin,cos,min,max}=Math
const {flights,butterflies,butterflyAt,bees,beeAt,railAt,railLength,trainPosts,moveTrain}=workshopLife
const height=surface(paperHeight),live=surface(paperHeight,terrainPatches(),true),posts=solids(1,height)
// Toys that toybox.js draws have no scan.
const drawn=[...fs.readFileSync(new URL('../ridgeline/app/toybox.js',import.meta.url),'utf8').matchAll(/^ (\w+)\(k\)\{|[ ,](\w+):\(\)=>\{const k=builder/gm)].map(m=>m[1]??m[2])
const {size}=(()=>{
 const b=fs.readFileSync(new URL('../ridgeline/app/scans-larder.bin',import.meta.url)),n=b.readUInt32LE(0)
 return {size:JSON.parse(b.subarray(4,4+n).toString())}
})()

test('every loose thing and carriage has a scan',()=>{
 for(const [id] of [...clutter,...carriages,['redplane'],['woodplane']])assert.ok(size[id]||drawn.includes(id),id)
 for(const [id] of clutter)assert.ok(things[id],id)
 assert.ok(loose.every(o=>debris[1].includes(o)))
})

test('loose groceries keep off the race, the trials, the runways and the starts',()=>{
 for(const o of loose){
   const at=`${o.id} ${o.x},${o.z}`
   assert.ok(!offTable(o.x,o.z,1.2),at+' hangs over the edge')
   // The road is 5 wide each side of its middle.
   assert.ok(cupPath.every(p=>hypot(p.x-o.x,p.z-o.z)>5.4+min(o.wide,2.6)),at+' on the Kitchen Cup')
   // High boards pass over what lies on the counter.
   for(const e of events)if(e.offroad&&e.course===1)for(const p of e.path)if(p.y<2.5)assert.ok(hypot(p.x-o.x,p.z-o.z)>p.half+.3+o.wide,at+' on '+e.id)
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
   for(const o of [...debris[1].filter(o=>!(o.y< -4)),...posts])assert.ok(hypot(o.x-x,o.z-z)>.68+(o.wide??o.r??.3)*.75,`${o.id??o.kind??'post'} ${o.x},${o.z}`)
   assert.ok(((q.x-x)*sin(turn)+(q.z-z)*cos(turn))>.009,'faces the way it goes')
 }
 const train=trainPosts(),field=solidField([]),sim=new Crawler(live,summit)
 sim.reset(57.6,48,0)
 let top=0
 for(let i=0;i<30/STEP;i++){moveTrain(train,i*STEP);sim.step(0,0);field.bump(sim,train);top=max(top,hypot(sim.v.x,sim.v.z));assert.ok(sim.q.x**2+sim.q.z**2<.3,'stays on its wheels')}
 assert.ok(top<6,'pushed at '+top)
})

test('nothing in the air touches the counter or a tall object, or jumps',()=>{
 // The lamps hang high above all of them.
 const tall=(x,z)=>max(height(x,z),...posts.filter(o=>o.y0<40&&hypot(o.x-x,o.z-z)<o.r+.8).map(o=>o.y1))
 for(const [id,path] of Object.entries(flights)){
   let last=null
   for(let t=0;t<400;t+=.1){
     const p=path(t)
     // Between two darts there is nothing in the air.
     if(!p){assert.equal(id,'dart');assert.ok(offTable(last?.[0]??99,last?.[2]??0)||!last,'gone before the edge');last=null;continue}
     const [x,y,z]=p
     if(!offTable(x,z))assert.ok(y>tall(x,z)+(id==='dart'?.6:4),`${id} ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`)
     if(last)assert.ok(hypot(x-last[0],y-last[1],z-last[2])<3,'smooth')
     last=p
   }
 }
 for(const i of butterflies){
   let last=butterflyAt(0,i)
   for(let t=.05;t<300;t+=.05){const p=butterflyAt(t,i);assert.ok(hypot(p.x-last.x,p.y-last.y,p.z-last.z)<1,`butterfly ${i} at ${t}`);assert.ok(p.y>0);last=p}
 }
 for(const i of bees)for(let t=0;t<60;t+=.5)assert.ok(beeAt(t,i).y>1)
})

test('toy planes point where they fly and lean into their turns',()=>{
 for(const id of ['redplane','woodplane','dart']){
   const path=flights[id],span=path.period??path.gap*path.count
   let leaned=0,rolled=0
   for(let t=.05;t<span;t+=1/20){
     const a=path(t-.05),b=path(t+.05),c=path(t+.3),z=path(t-.3)
     if(!a||!b||!c||!z)continue
     const {nose,top,bank}=path.pose(t),go=new V().subVectors(new V(...b),new V(...a)).normalize(),n=new V(...nose),u=new V(...top)
     assert.ok(n.dot(go)>.9,`${id} flies sideways at ${t.toFixed(1)}: ${n.dot(go).toFixed(2)}`)
     assert.ok(abs(n.dot(u))<1e-4&&abs(u.length()-1)<1e-4)
     // Up points to the inside of the bend, by as much as the speed asks for.
     const pull=new V(...c).add(new V(...z)).addScaledVector(new V(...path(t)),-2).multiplyScalar(1/.09).setY(0),want=Math.atan(pull.length()/9.8)
     if(abs(bank)>1.3){rolled++;continue}
     if(want>.3&&id!=='dart'){leaned++;assert.ok(u.dot(pull)/pull.length()>sin(want)-.3,`${id} at ${t.toFixed(1)}: ${u.dot(pull)/pull.length()} for ${want}`)}
   }
   if(id!=='dart')assert.ok(leaned>100,id+' never turns')
   if(id==='redplane')assert.ok(rolled>10,'no roll')
 }
 // The clock starts over at noon and midnight without a jump.
 for(const id of ['redplane','woodplane']){const a=flights[id](43199.99),b=flights[id](0);assert.ok(hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1.2,id)}
})

test('the planes never meet',()=>{
 for(let t=0;t<43200;t+=t<200?.1:.7){
   const at=['redplane','woodplane','dart'].map(id=>flights[id](t))
   for(const [a,b] of [[0,1],[0,2],[1,2]])if(at[a]&&at[b])assert.ok(hypot(...at[a].map((v,k)=>v-at[b][k]))>9,`${a} and ${b} at ${t}`)
 }
})

test('two butterflies never sit on the same spot',()=>{
 for(let t=0;t<2000;t+=.5){
   const taken=butterflies.map(i=>butterflyAt(t,i)).filter(o=>o.rest).map(o=>o.stop.join())
   assert.equal(new Set(taken).size,taken.length,'at '+t)
 }
})

test('groceries stay put until hit, then move and settle',async()=>{
 const ids=[...new Set(loose.map(o=>o.id))],kinds=ids.map(id=>loose.find(o=>o.id===id))
 const world=await createDebris(kinds.map((spec,i)=>({spec:{...spec,x:i*60,z:0,lift:spec.lift>.6?0:spec.lift}})),{ground:()=>0})
 try{
   for(const [i,item] of world.items.entries()){
     const truck={id:'self',own:true,model:summit,p:new V(item.p.x+item.spec.wide+2.5,.9,item.p.z),q:new Q(),yaw:0,v:new V(),omega:new V()}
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

test('the tea things stand still on the folds of the tablecloth',async()=>{
 const specs=loose.filter(o=>o.x>43&&o.x<56&&o.z> -42&&o.z< -6),world=await createDebris(specs.map(spec=>({spec})),{ground:live,posts})
 try{
   assert.ok(specs.length>8)
   const truck={id:'self',own:true,model:summit,p:new V(),q:new Q(),yaw:0,v:new V(),omega:new V()}
   for(const item of world.items){
     // Beside the cloth: near enough to wake them, too far to touch.
     truck.p.set(57.4,.9,item.p.z)
     for(let k=0;k<90;k++)world.update(1/30,[truck])
     assert.ok(item.p.distanceTo(item.home.p)<.2,`${item.spec.id} moved ${item.p.distanceTo(item.home.p).toFixed(2)}`)
   }
 }finally{world.dispose()}
})

test('the ants walk from the edge of the counter to the cake, round everything',()=>{
 const {ants}=workshopLife,cake=clutter.find(([id])=>id==='carrotcake')
 assert.equal(ants[0][0],60)
 assert.ok(hypot(ants.at(-1)[0]-cake[1],ants.at(-1)[1]-cake[2])<6)
 for(let i=1;i<ants.length;i++)for(let k=0;k<=1;k+=.1){
   const [a,b]=ants.slice(i-1,i+1),x=a[0]+(b[0]-a[0])*k,z=a[1]+(b[1]-a[1])*k
   assert.ok(height(x,z)<.8)
   for(const o of [...debris[1].filter(o=>!(o.y< -4)),...posts])assert.ok(hypot(o.x-x,o.z-z)>.3+(o.shapes?.[0][0]==='box'?1:o.wide??o.r??.3)*.8,`${o.id??o.kind} ${o.x},${o.z}`)
 }
})

test('the shelf train goes round without a jump and looks where it goes',()=>{
 const way=loop(-120,130,-190,180,15)
 for(let s=0;s<way.length+20;s+=.5){
   const p=way.at(s),q=way.at(s+.5),x=q.x-p.x,z=q.z-p.z
   assert.ok(Math.abs(Math.hypot(x,z)-.5)<.01,'even steps at '+s)
   assert.ok((x*Math.cos(p.turn)-z*Math.sin(p.turn))/.5>.99,'heading at '+s)
   assert.ok(p.x>=-120.01&&p.x<=130.01&&p.z>=-190.01&&p.z<=180.01)
 }
})
