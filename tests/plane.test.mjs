import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {soar,park,launch,altitude} from '../ridgeline/app/wings.js'
import {RUNWAY,RING,runways,threshold,flights,rings,zones,airGround,pass,resume,flightPath,navigate} from '../ridgeline/app/rings.js'
import {events,eligible,Lap,saveBest,loadBest} from '../ridgeline/app/trials.js'
import {vehicles} from '../ridgeline/app/models.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight} from '../ridgeline/app/playroom.js'
import {labHeight} from '../ridgeline/app/lab.js'
import {buildYard} from '../ridgeline/app/yard.js'
const STEP=1/180
const heights=[buildWorld().height,surface(paperHeight),playHeight,labHeight,buildYard()].map((h,i)=>airGround(i,h))
let model
const craft=(height=()=>0)=>({p:new V(),v:new V(),q:new Q(),omega:new V(),height,model,steer:0,wheels:Array(4).fill({length:.3})})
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

// All planes pass everything here.
for(const plane of vehicles.filter(v=>v.body==='plane')){
const check=(name,run)=>test(plane.id+': '+name,()=>{model=plane;run()})
for(const [course,list] of runways.entries())for(const strip of list)check('take off and land within '+strip.name,()=>{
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
check('full stick rolls and loops with height in hand, then levels out',()=>{
 for(const [stick,y,name] of [[{steering:1},8,'roll'],[{steering:-1},8,'roll'],[{pitch:1},8,'loop'],[{pitch:-1},24,'loop']]){
   const s=airborne(y)
   assert.ok(fly(s,3.6,stick).includes(name),JSON.stringify(stick))
   assert.equal(s.wreck,0)
   fly(s,8,{});assert.ok(upright(s)>.95&&s.air&&!s.wreck,'recovers after '+JSON.stringify(stick))
 }
})
check('a tap banks into a smooth turn that holds, then levels by itself',()=>{
 const s=airborne(10),bank=()=>{const r=new V(1,0,0).applyQuaternion(s.q),u=new V(0,1,0).applyQuaternion(s.q);return Math.atan2(r.y,u.y)}
 fly(s,.5,{steering:1});assert.ok(bank()>.5&&bank()<1.1,'half a second is a moderate bank, not a flip')
 fly(s,1,{});assert.ok(bank()>.5,'the bank holds');assert.ok(s.yaw>.4,'and turns the plane')
 assert.ok(Math.abs(s.p.y-10)<1.5,'without losing height')
 fly(s,8,{});assert.ok(bank()<.1&&s.air)
})
check('pulling back in a bank tightens the turn without going over',()=>{
 const heading=pitch=>{
   const s=airborne(10);let turned=0,last=0
   fly(s,.6,{steering:1})
   const tricks=fly(s,2,{pitch},s=>{const a=Math.atan2(-s.v.x,-s.v.z),d=a-last;turned+=Math.atan2(Math.sin(d),Math.cos(d));last=a})
   assert.deepEqual(tricks,[]);assert.ok(Math.abs(s.p.y-10)<4&&!s.wreck)
   return turned
 }
 assert.ok(heading(.8)>heading(0)*1.4)
})
check('the rudder swings the nose with little bank, in the air and on the ground',()=>{
 let s=airborne(10);fly(s,1.5,{rudder:1})
 assert.ok(s.yaw>.5&&upright(s)>.95)
 s=craft();park(s,{x:0,z:0,a:0});fly(s,1.2,{gas:1,rudder:1});assert.ok(!s.air&&s.yaw>.2)
})
check('there are no rolls just above the ground',()=>{
 const s=airborne(2.6)
 assert.deepEqual(fly(s,3,{steering:1}),[]);assert.ok(upright(s)>.5&&!s.wreck)
})
check('letting go upside down recovers',()=>{
 for(const stick of [{steering:1},{pitch:1},{pitch:-1}]){
   const s=airborne(22);fly(s,1.35,stick);fly(s,12,{})
   assert.ok(upright(s)>.9&&s.air&&!s.wreck,JSON.stringify(stick))
 }
})
check('a held dive rounds out and a wall ends the flight',()=>{
 const s=airborne(14);fly(s,5,{pitch:-.8});assert.ok(s.air&&!s.wreck)
 const w=airborne(5,(x,z)=>z<-30?10:0)
 fly(w,6,{},s=>s.wreck>0);assert.ok(w.wreck>0)
 fly(w,3,{},s=>s.crashed);assert.ok(w.crashed)
})
check('the plane turns back at the edge of every course',()=>{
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
for(const event of rings)check(event.name+' can be flown clean, and its ghost fits storage',()=>{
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
 assert.ok(saveBest(store,'',event.id,model.id,{...lap.finished,build:[]}))
 const saved=loadBest(store,'',event.id,model.id)
 assert.equal(saved.time,lap.finished.time)
 const top=Math.max(...event.gates.map(g=>g.y??0))
 assert.ok(Math.max(...saved.rows.map(r=>r[1]))>top-RING,'tall flights keep their height')
})
}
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
test('only planes fly rings',()=>{
 for(const e of events)for(const v of vehicles)if(e.ring||v.body==='plane')assert.equal(eligible(e,v.body),!!e.ring&&v.body==='plane')
})
test('the biplane is slower than the Swift, lifts off shorter and turns tighter, and the paper plane more so',()=>{
 const trial=id=>{
   model=vehicles.find(v=>v.id===id)
   const s=craft();park(s,{x:0,z:0,a:0});fly(s,6,{gas:1},s=>s.air);const run=-s.p.z
   launch(s,{x:0,y:20,z:0,a:0});fly(s,8,{gas:1});const top=s.v.length()
   launch(s,{x:0,y:20,z:0,a:0},9);fly(s,.6,{steering:1});let left=0,right=0
   fly(s,8,{pitch:.5,steering:.12},s=>{left=Math.min(left,s.p.x);right=Math.max(right,s.p.x)})
   return {run,top,wide:right-left}
 }
 const swift=trial('swift-a1'),balsa=trial('balsa-biplane'),sheet=trial('paper-plane')
 console.log(swift,balsa,sheet)
 assert.ok(balsa.run<swift.run&&balsa.top<swift.top*.8&&balsa.wide<swift.wide)
 assert.ok(sheet.run<balsa.run&&sheet.top<balsa.top*.93&&sheet.wide<balsa.wide)
})

test('the arrow in every hoop points to the side, and the height, of the next one',async()=>{
 const {signpost}=await import('../ridgeline/app/airfield.js')
 for(const [list,loop] of [[flights,true],[rings,false]])for(const e of list)e.gates.forEach((g,i)=>{
   if(!g.radius)return
   const n=e.gates.length,from=e.gates[(i+n-1)%n],to=e.gates[loop?(i+1)%n:i+1],{way,face}=signpost(e.gates,i,loop),name=e.name+' '+i
   assert.ok(Math.abs(way.length()-1)<1e-6&&Math.abs(way.dot(face))<1e-6,name)
   const cx=g.x-from.x,cz=g.z-from.z,c=Math.hypot(cx,cz)
   // Never seen only from behind, and turned towards whoever arrives.
   assert.ok((way.x*cx+way.z*cz)/c<.9,name+' shows its length');assert.ok(-(face.x*cx+face.z*cz)/c>.25,name+' faces the pilot')
   if(!to)return
   const tx=to.x-g.x,tz=to.z-g.z,turn=(cx*tz-cz*tx)/c/Math.hypot(tx,tz),side=(cx*way.z-cz*way.x)/c
   if(Math.abs(turn)>.1)assert.ok(turn*side>0,name+' points to the right side')
   if(Math.abs(to.y-g.y)>7)assert.ok((to.y-g.y)*way.y>0,name+' points up or down')
 })
})
