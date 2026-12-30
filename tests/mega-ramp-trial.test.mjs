// The Big Dipper's time trial with the game's own rules: gates, faults, restarts, medals and saved ghosts.
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,roamTune,clean,counts} from '../ridgeline/app/tuning.js'
import {STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {Vector3 as V} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {surface,paperHeight,terrainPatches,offKitchen} from '../ridgeline/app/tabletop.js'
import {locate,line} from '../ridgeline/app/ramplayout.js'
import {holdOnRamp} from '../ridgeline/app/megaramp.js'
import {outline,solids,solidField} from '../ridgeline/app/props.js'
import {events,eligible,posts,Lap,Watch,restart,medalOf,goalOf,scaleOf,pack,unpack,saveBest,loadBest,RATE} from '../ridgeline/app/trials.js'
import {createTimes} from '../ridgeline/app/times.cjs'
const {sin,cos,atan2,hypot,max,min,asin,abs}=Math,clamp=(x,a,b)=>max(a,min(b,x))
const ground=surface(paperHeight,terrainPatches(),true),field=solidField(solids(1,ground)),event=events.find(e=>e.id==='big-dipper'),{gates}=event
const land=vehicles.filter(v=>!v.retired&&!['plane','heli'].includes(v.body)),nose=new V(),right=new V()
// From checkpoint `from` to the finish without help. Returns the finished run, or the first fault.
function drive(v,{from=0,seconds=150,off=Infinity}={}){
 const car=new (driverOf(v))(ground,roamTune(tune(v,[]))),lap=new Lap(event,STEP),watch=new Watch(event),spot=restart(event,from),side=v.id==='tussock-500'?-4.5:0
 car.reset(spot.x,spot.z,spot.a);assert.ok(abs(car.p.y-spot.y)<1.6,'stands at '+car.p.y)
 // On from a checkpoint the clock and the gates run already.
 if(from){lap.begin(0,car);lap.next=from+1;lap.jump();watch.from(from)}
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
   const why=lap.running&&watch.step(car,lap.next,STEP)
   if(why)return {why,next:lap.next,at,y:car.p.y,off:offKitchen(car.p.x,car.p.z,car.p.y,.55)}
   if(offKitchen(car.p.x,car.p.z,car.p.y,.55))return {why:'off',next:lap.next,at,y:car.p.y}
 }
 return {why:'slow',next:lap.next,at}
}
const byId=id=>land.find(v=>v.id===id),runs=new Map()

test('it is an event for everything with wheels, in the free roam gears',()=>{
 assert.equal(gates.length,11);assert.equal(event.spots.length,gates.length)
 for(const v of vehicles)assert.equal(eligible(event,v.body),!['plane','heli'].includes(v.body),v.id)
 // With those gears a wild motor would win it.
 assert.ok(counts(event,clean([]))&&!counts(event,clean([0,0,0,0,0,0,0,4])))
})
for(const v of land.filter(v=>v.body!=='nettlewasp'))test(v.id+' makes a clean run through all gates',()=>{
 const r=drive(v)
 assert.ok(r.done,JSON.stringify(r));runs.set(v.id,r)
 assert.equal(r.faults,0);assert.equal(r.splits.length,gates.length-2)
 assert.ok(r.splits.every((t,i)=>t>(r.splits[i-1]??0)&&t<r.time))
 console.log(v.id,r.time.toFixed(1),medalOf(event,r),'highest over a gate',r.over.toFixed(1))
})
test('every medal is within reach and platinum is not a gift',()=>{
 const times=[...runs.values()].map(r=>r.time),[platinum,gold,silver]=event.medals
 assert.ok(platinum<gold&&gold<silver)
 assert.ok(min(...times)<=platinum,'best '+min(...times));assert.ok(max(...times)<=silver&&max(...times)>platinum,'slowest '+max(...times))
 assert.deepEqual(goalOf(event,null),['Gold',gold])
})
for(const id of ['thistlejack','whirligust-88','tall-order'])test(id+' finishes from every restart',()=>{
 for(let i=1;i<gates.length-1;i++){const r=drive(byId(id),{from:i});assert.ok(r.done&&!r.faults,'from '+i+': '+JSON.stringify(r))}
})
test('restarts stand where the trial goes on, and never cross their own gate',()=>{
 event.spots.forEach((s,i)=>{
   assert.equal(restart(event,i),s)
   const a=atan2(-gates[i].dx,-gates[i].dz)
   assert.ok(cos(s.a-a)>.99,'faces the way at '+i);assert.ok(abs(ground(s.x,s.z)-s.y)<.1,'nothing above '+i)
 })
 for(const e of events.filter(e=>e.offroad&&!e.open).slice(0,3))assert.equal(restart(e,1).x,e.gates[1].x-.8*e.gates[1].dx)
})
test('driving off the edge is a fault',()=>{
 // Hard over at different places of the lane, in the middle of a straight and in the bends.
 let fell=0
 for(const id of ['thistlejack','whirligust-88'])for(const off of [60,180,520,640]){
   const r=drive(byId(id),{off,seconds:60})
   assert.ok(!r.done,id+' at '+off);if(['fell','left'].includes(r.why))fell++
 }
 assert.equal(fell,8,'the trial says so before the map does')
})
test('a vehicle held beside or under the lane is a fault too',()=>{
 for(const at of [20,100,250,480,700,900]){
   const p=event.path[at],q=event.path[at+1],l=hypot(q.x-p.x,q.z-p.z),nx=-(q.z-p.z)/l,nz=(q.x-p.x)/l,car={p:{x:p.x,y:p.y+.5,z:p.z},q:{x:0,z:0},model:{radius:.4}}
   const ask=(x,y,z)=>{const watch=new Watch(event);watch.at=at;Object.assign(car.p,{x,y,z});return watch.step(car,gates.findIndex(g=>g.at>at),STEP)}
   assert.equal(ask(p.x,p.y+.5,p.z),null);assert.equal(ask(p.x,p.y+12,p.z),null,'high in the air')
   assert.equal(ask(p.x+nx*11,p.y+.5,p.z+nz*11),'left');assert.equal(ask(p.x,p.y-4,p.z),'fell')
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
