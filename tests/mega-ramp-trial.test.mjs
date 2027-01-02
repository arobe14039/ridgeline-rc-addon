// The Big Dipper's time trial with the game's own rules: gates, checkpoints, times and saved ghosts.
import './room.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,fastTune,clean,counts} from '../ridgeline/app/tuning.js'
import {STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {Vector3 as V} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {surface,paperHeight,terrainPatches,offKitchen} from '../ridgeline/app/tabletop.js'
import {locate,line} from '../ridgeline/app/ramplayout.js'
import {holdOnRamp} from '../ridgeline/app/megaramp.js'
import {outline,solids,solidField} from '../ridgeline/app/props.js'
import {events,eligible,posts,Lap,flagsOf,restart,scaleOf,pack,unpack,saveBest,loadBest,RATE} from '../ridgeline/app/trials.js'
import {bodyAt,checkpoint,overLine} from '../ridgeline/app/passing.js'
import {createTimes} from '../ridgeline/app/times.cjs'
const {sin,cos,atan2,hypot,max,min,asin,abs}=Math,clamp=(x,a,b)=>max(a,min(b,x))
const whole=surface(paperHeight,terrainPatches(),true),ground=Object.assign((x,z,y=50,head)=>whole(x,z,y,head),whole),field=solidField(solids(1,ground)),event=events.find(e=>e.id==='big-dipper'),{gates}=event
const land=vehicles.filter(v=>!v.retired&&!['plane','heli'].includes(v.body)),nose=new V(),right=new V()
// From checkpoint `from` to the finish without help. Returns the finished run, or what went wrong.
function drive(v,{from=0,seconds=150,off=Infinity}={}){
 const car=new (driverOf(v))(ground,fastTune(tune(v,[]))),lap=new Lap(event,STEP),spot=restart(event,from),side=v.id==='tussock-500'?-4.5:0
 car.reset(spot.x,spot.z,spot.a);assert.ok(abs(car.p.y-spot.y)<1.6,'stands at '+car.p.y)
 // On from a checkpoint the clock and the gates run already.
 if(from){lap.begin(0,car);lap.next=from+1;lap.jump()}
 let at=max(0,locate(spot.x,spot.z)?.s??0),over=0
 for(let t=0;t<seconds;t+=STEP){
   const l=locate(car.p.x,car.p.z);if(l&&abs(l.s-at)<45)at=l.s
   const sp=hypot(car.v.x,car.v.z),c=line.at(at+4+sp*.35),gx=c.x+sin(c.a)*side,gz=c.z-cos(c.a)*side
   let e=atan2(car.p.x-gx,car.p.z-gz)-car.yaw;e=atan2(sin(e),cos(e))
   nose.set(0,0,-1).applyQuaternion(car.q)
   const pitch=asin(clamp(nose.y,-1,1)),rate=car.omega.dot(right.set(1,0,0).applyQuaternion(car.q)),want=atan2(car.v.y-3,sp)
   car.step(1,at>off?.6:clamp(e*2.6,-1,1),false,false,undefined,car.airTime>.1?clamp((max(-.6,want)-pitch)*2.5-rate*.6,-1,1):0,0)
   field.bump(car);holdOnRamp(car,outline(car.model))
   const g=gates[lap.next];if(g&&hypot(car.p.x-g.x,car.p.z-g.z)<1)over=max(over,car.p.y-g.y)
   const news=lap.step(car)
   if(news==='finish')return {done:true,...lap.finished,over}
   if(news==='missed')return {why:'missed',next:lap.next}
   if(offKitchen(car.p.x,car.p.z,car.p.y,.55))return {why:'off',next:lap.next,at,y:car.p.y}
 }
 return {why:'slow',next:lap.next,at}
}
const byId=id=>land.find(v=>v.id===id),runs=new Map()

test('it is a time trial like the Kitchen Cup, for everything with wheels',()=>{
 assert.ok(!event.offroad&&!event.ring&&event.once&&!event.medals&&!event.grade)
 // Listed after the Kitchen's other circuits and before the offroad trials.
 const here=events.filter(e=>e.course===1).map(e=>e.id),at=here.indexOf('big-dipper')
 assert.ok(at>here.indexOf('pizza-run')&&at<events.filter(e=>e.course===1).findIndex(e=>e.offroad))
 assert.equal(gates.length,11);assert.equal(event.spots.length,gates.length)
 for(const v of vehicles)assert.equal(eligible(event,v.body),!['plane','heli'].includes(v.body),v.id)
 assert.ok(counts(event,clean([]))&&!counts(event,clean([0,0,0,0,0,0,0,4])))
})
for(const v of land.filter(v=>v.body!=='nettlewasp'))test(v.id+' makes a clean run through all gates',()=>{
 const r=drive(v)
 assert.ok(r.done,JSON.stringify(r));runs.set(v.id,r)
 assert.equal(r.splits.length,gates.length-2)
 assert.ok(r.splits.every((t,i)=>t>(r.splits[i-1]??0)&&t<r.time))
 console.log(v.id,r.time.toFixed(1),'highest over a gate',r.over.toFixed(1))
})
for(const id of ['thistlejack','whirligust-88','tall-order'])test(id+' finishes from every restart',()=>{
 for(let i=1;i<gates.length-1;i++){const r=drive(byId(id),{from:i});assert.ok(r.done,'from '+i+': '+JSON.stringify(r))}
})
test('restarts stand where the trial goes on, and never cross their own gate',()=>{
 event.spots.forEach((s,i)=>{
   assert.equal(restart(event,i),s)
   const a=atan2(-gates[i].dx,-gates[i].dz)
   assert.ok(cos(s.a-a)>.99,'faces the way at '+i);assert.ok(abs(ground(s.x,s.z)-s.y)<.1,'nothing above '+i)
 })
 for(const e of events.filter(e=>e.offroad).slice(0,3))assert.equal(restart(e,1).x,e.gates[1].x-.8*e.gates[1].dx)
})
test('over the edge is off the map, and the way back keeps the run',()=>{
 // Hard over at different places of the lane, in the middle of a straight and in the bends.
 for(const id of ['thistlejack','whirligust-88'])for(const off of [60,180,520,640]){
   const r=drive(byId(id),{off,seconds:60})
   assert.ok(!r.done,id+' at '+off)
 }
 // Through the first two gates, off, and on from the second: the clock goes on.
 const car=(x,y,z)=>({p:{x,y,z},q:{x:0,y:0,z:0,w:1},steer:0,wheels:[]}),lap=new Lap(event,STEP)
 const cross=g=>{lap.jump();for(const s of [-.3,.3])lap.step(car(g.x+g.dx*s,g.y+.4,g.z+g.dz*s))}
 cross(gates[0]);assert.ok(lap.running);cross(gates[1]);assert.equal(lap.next,2)
 const time=lap.time,spot=restart(event,lap.next-1);lap.jump();lap.step(car(spot.x,spot.y+.4,spot.z))
 assert.ok(lap.running&&lap.time>time&&lap.total===lap.time);assert.equal(lap.next,2)
 for(let i=2;i<gates.length;i++)cross(gates[i])
 assert.ok(lap.done&&!lap.running&&lap.finished.time>time,'ends at the last gate')
 cross(gates[0]);assert.ok(lap.running&&!lap.done&&lap.next===1,'and the start begins another run')
})
test('a checkpoint counts between its flags only, not on the banks beside the lane',()=>{
 for(const [i,g] of gates.entries())for(const [w,ok] of [[0,true],[g.half-.5,true],[.5-g.half,true],[g.half+2,false],[-16,false],[16,false]]){
   const flags=flagsOf(event,i,ground),at=s=>bodyAt({x:g.x+g.dx*s-g.dz*w,y:g.y+1,z:g.z+g.dz*s+g.dx*w},{x:0,y:0,z:0,w:1})
   assert.equal((i&&i<gates.length-1?checkpoint:overLine)(flags,at(-1),at(1))>=0,ok,i+' '+w)
 }
})
test('the flags stand on the curbs, left and right in the right order',()=>{
 for(const [i,g] of gates.entries())posts(g).forEach(([x,z],side)=>{
   // Left of the way is +90 degrees.
   assert.ok((x-g.x)*g.dz-(z-g.z)*g.dx>0===(side===0),'side '+side+' of '+i)
   const s=side?1:-1,k=(g.half-.8)/g.half,h=ground(g.x+(x-g.x)*k,g.z+(z-g.z)*k,g.y+1)
   assert.ok(abs(h-g.posts[side])<.5,'flag '+i+' '+s+' at '+g.posts[side]+' over '+h)
 })
})
test('a ghost is saved and loaded with its height and the far corners',()=>{
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},r=runs.get('whirligust-88')??drive(byId('whirligust-88'))
 assert.ok(max(...r.rows.map(p=>p[1]))>48);assert.ok(r.rows.length<=r.time*RATE+3)
 assert.ok(saveBest(store,'',event.id,'whirligust-88',{...r,build:[]}))
 const best=loadBest(store,'',event.id,'whirligust-88')
 assert.equal(best.time,r.time);assert.equal(best.rows.length,r.rows.length)
 r.rows.forEach((row,i)=>row.forEach((v,j)=>assert.ok(abs(v-best.rows[i][j])<.0075,i+' '+j+' '+v+' '+best.rows[i][j])))
 const corner=[222,52,-157,0,0,0,1,.5,.3,.3,.3,.3],copy=unpack(pack([corner],scaleOf(event)),scaleOf(event))[0]
 corner.forEach((v,j)=>assert.ok(abs(v-copy[j])<.007))
})
test('the server keeps its leaderboard, in fair motors only',()=>{
 const times=createTimes(null),body={event:event.id,version:event.version,vehicle:'apex-27',player:'a'.repeat(32),name:'Ann',time:70,splits:gates.slice(2).map((_,i)=>i+1),build:[],path:null}
 assert.equal(times.submit(body),true);assert.equal(times.list(1).boards[event.id][0].time,70)
 assert.equal(times.submit({...body,time:60,build:[0,0,0,0,0,0,0,4]}),null);assert.equal(times.submit({...body,time:60,splits:[1]}),null)
})
