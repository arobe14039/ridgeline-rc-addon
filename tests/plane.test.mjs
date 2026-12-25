import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {soar,park,launch,altitude,flight} from '../ridgeline/app/wings.js'
import {RUNWAY,RING,runways,threshold,rings,zones,airGround,pass,resume,flightPath,navigate} from '../ridgeline/app/rings.js'
import {events,eligible,Lap,saveBest,loadBest} from '../ridgeline/app/trials.js'
import {vehicles} from '../ridgeline/app/models.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight} from '../ridgeline/app/playroom.js'
import {labHeight} from '../ridgeline/app/lab.js'
const STEP=1/180,plane=vehicles[5]
const heights=[buildWorld().height,surface(paperHeight),playHeight,labHeight].map((h,i)=>airGround(i,h))
const craft=(height=()=>0)=>({p:new V(),v:new V(),q:new Q(),omega:new V(),height,model:plane,steer:0,wheels:Array(4).fill({length:.3})})
const upright=s=>new V(0,1,0).applyQuaternion(s.q).y
function fly(s,seconds,controls,each){
 const tricks=[]
 for(let i=0;i<seconds/STEP;i++){
   soar(s,STEP,typeof controls==='function'?controls(s):controls)
   if(s.trick)tricks.push(s.trick)
   if(each?.(s,i*STEP))break
 }
 return tricks
}
const airborne=(y,height)=>{const s=craft(height);launch(s,{x:0,y,z:0,a:0});return s}

for(const [course,list] of runways.entries())for(const strip of list)test('take off and land within '+strip.name,()=>{
 const s=craft(heights[course]),start=threshold(strip)
 park(s,start)
 fly(s,6,{gas:1},s=>s.air)
 assert.ok(s.air&&!s.wreck)
 assert.ok(Math.hypot(s.p.x-start.x,s.p.z-start.z)<RUNWAY.length*.6,'lifts off well before the end')
 fly(s,1.5,{gas:1});assert.ok(!s.wreck&&altitude(s)>1.5,'clears the end of the strip')
 // Come in over the threshold with the flaps out.
 const back=16,x=strip.x+Math.sin(strip.a)*back,z=strip.z+Math.cos(strip.a)*back
 launch(s,{x,y:s.height(strip.x,strip.z)+2.6,z,a:strip.a},10)
 fly(s,12,{gas:-1},s=>!s.air&&s.pace<.1)
 assert.ok(!s.air&&!s.wreck&&s.pace<.1,'lands and stops')
 const dx=s.p.x-strip.x,dz=s.p.z-strip.z
 assert.ok(Math.abs(dx*Math.sin(strip.a)+dz*Math.cos(strip.a))<RUNWAY.length/2,'stops on the runway')
})
test('full stick rolls and loops with height in hand, then levels out',()=>{
 for(const [stick,y,name] of [[{steering:1},8,'roll'],[{steering:-1},8,'roll'],[{pitch:1},8,'loop'],[{pitch:-1},24,'loop']]){
   const s=airborne(y)
   assert.ok(fly(s,3,stick).includes(name),JSON.stringify(stick))
   assert.equal(s.wreck,0)
   fly(s,2,{});assert.ok(upright(s)>.95&&s.air&&!s.wreck,'recovers after '+JSON.stringify(stick))
 }
})
test('there are no flips near the ground or at part stick',()=>{
 let s=airborne(2.6)
 assert.deepEqual(fly(s,1,{steering:1}),[]);assert.ok(upright(s)>.2)
 s=airborne(12)
 assert.deepEqual(fly(s,4,{steering:flight.edge-.04}),[]);assert.ok(upright(s)>.2)
})
test('a held dive rounds out and a wall ends the flight',()=>{
 const s=airborne(14);fly(s,5,{pitch:-.8});assert.ok(s.air&&!s.wreck)
 const w=airborne(5,(x,z)=>z<-30?10:0)
 fly(w,6,{},s=>s.wreck>0);assert.ok(w.wreck>0)
 fly(w,3,{},s=>s.crashed);assert.ok(w.crashed)
})
test('the plane turns back at the edge of every course',()=>{
 for(const zone of zones)for(const a of [0,.8,1.57,2.6,3.14,-1.57]){
   const s=craft(()=>-50);launch(s,{x:0,y:zone.ceiling-8,z:0,a})
   let held=0
   for(let i=0;i<20/STEP;i++){
     soar(s,STEP,{gas:1},zone)
     assert.ok(s.p.y<=zone.ceiling)
     if(s.p.x<=zone.x0-zone.pad||s.p.x>=zone.x1+zone.pad||s.p.z<=zone.z0-zone.pad||s.p.z>=zone.z1+zone.pad)held+=STEP
   }
   // Flat out into a corner may brush the limit, but never sticks to it.
   assert.ok(held<.5,'held at the limit for '+held)
 }
})
for(const event of rings)test(event.name+' can be flown clean, and its ghost fits storage',()=>{
 const s=craft(heights[event.course]),lap=new Lap(event,STEP),path=flightPath(event),state={at:0}
 park(s,event.start);lap.step(s)
 let news
 for(let i=0;i<70/STEP&&news!=='finish';i++){
   soar(s,STEP,navigate(s,path,state),zones[event.course])
   assert.equal(s.wreck,0,'crash at ring '+lap.next)
   news=lap.step(s)
 }
 assert.equal(news,'finish');assert.equal(lap.finished.splits.length,event.gates.length-2)
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
 assert.ok(saveBest(store,'',event.id,plane.id,{...lap.finished,build:[]}))
 const saved=loadBest(store,'',event.id,plane.id)
 assert.equal(saved.time,lap.finished.time)
 const top=Math.max(...event.gates.map(g=>g.y??0))
 assert.ok(Math.max(...saved.rows.map(r=>r[1]))>top-RING,'tall flights keep their height')
})
test('rings count inside the hoop, from either side',()=>{
 const ring={x:0,y:5,z:0,dx:0,dy:0,dz:-1,radius:RING}
 const at=(x,y,z)=>({x,y,z})
 assert.ok(pass(ring,at(0,5,1),at(0,5,-1)).off<.01)
 assert.ok(pass(ring,at(0,5,-1),at(0,5,1)).off<.01)
 assert.ok(pass(ring,at(4,5,1),at(4,5,-1)).off>RING)
 assert.equal(pass(ring,at(0,5,3),at(0,5,1)),null)
 assert.equal(resume(rings[0],1),null)
 assert.equal(resume(rings[0],3).y,rings[0].gates[2].y)
})
test('only the plane flies rings',()=>{
 for(const e of events)for(const v of vehicles)if(e.ring||v.body==='plane')assert.equal(eligible(e,v.body),!!e.ring&&v.body==='plane')
})
