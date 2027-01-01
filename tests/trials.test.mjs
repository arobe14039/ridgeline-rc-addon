import test from 'node:test'
import assert from 'node:assert/strict'
import {inRange} from '../ridgeline/app/challenge.js'
import {events,circuits,tours,scaleOf,unpack,Lap,crossing,pack,saveBest,loadBest,loadFastest,outdated,ghostAt,clock,gap,RATE} from '../ridgeline/app/trials.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {summit,racer} from '../ridgeline/app/models.js'
import {tune,clean,counts,isWild} from '../ridgeline/app/tuning.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {driver} from '../ridgeline/app/benchmark.js'

const table=surface(paperHeight)
function memory(limit=Infinity){
 const data=new Map()
 return {data,getItem:k=>data.get(k)??null,setItem(k,v){if(v.length>limit)throw new Error('quota');data.set(k,v)}}
}
function drive(course,model,laps,seconds){
 const car=new Crawler(table,tune(model,[])),lap=new Lap(circuits[course],STEP)
 const route=driver('cup'),start=route.start,events=[],done=[]
 car.reset(start.x,start.z,start.a)
 for(let i=0;i<seconds/STEP&&done.length<laps;i++){
   const input=route.controls(car,i)
   car.step(input.gas,input.steering,!!input.brake,false,undefined,input.airPitch);bumpProps(car)
   const event=lap.step(car)
   if(event)events.push(event)
   if(event==='finish')done.push(lap.finished)
 }
 return {events,done,lap}
}
for(const [course,model,seconds] of [[1,racer,160],[1,summit,260]])
test(circuits[course].name+' times two laps in the '+model.id,()=>{
 const {events,done}=drive(course,model,2,seconds),{gates}=circuits[course]
 assert.equal(done.length,2,JSON.stringify(events))
 assert.equal(events.filter(e=>e==='start').length,1)
 assert.ok(!events.includes('missed'))
 for(const {time,splits,rows} of done){
   assert.equal(splits.length,gates.length-1)
   assert.ok(splits.every((t,i)=>t>(splits[i-1]??0)&&t<time))
   assert.ok(Math.abs(rows.length-time*RATE)<3)
   // The packed ghost follows the drive and fits comfortably in storage.
   const store=memory(),name=model.id
   assert.ok(saveBest(store,'',course,name,{time,splits,rows,build:[]}))
   const text=JSON.parse([...store.data.values()][0]).path,copy=loadBest(store,'',course,name).rows
   assert.ok(text.length<160000,'ghost size '+text.length)
   for(let i=0;i<rows.length;i+=17)rows[i].forEach((v,j)=>assert.ok(Math.abs(v-copy[i][j])<.004))
 }
})
test('gates only count forwards, inside the lane and on the right deck',()=>{
 const gate={x:0,z:0,y:7,dx:1,dz:0,half:3}
 const at=(x,z,y=7)=>({x,z,y})
 assert.ok(Math.abs(crossing(gate,at(-1,0),at(3,0))-.25)<1e-9)
 assert.equal(crossing(gate,at(1,0),at(-1,0)),-1)
 assert.equal(crossing(gate,at(-1,4),at(1,4)),-1)
 assert.equal(crossing(gate,at(-1,0,0),at(1,0,0)),-1)
 assert.ok(crossing(gate,at(-1,0,10),at(1,0,10))>=0)
})
// Slide a dummy car through chosen gates.
function visitor(){
 const lap=new Lap(circuits[1],STEP),events=[]
 const car={p:{x:0,y:1,z:0},q:{x:0,y:0,z:0,w:1},steer:0,wheels:[0,0,0,0].map(()=>({length:.3}))}
 const visit=i=>{
   const g=circuits[1].gates[i]
   lap.jump()
   for(const d of [-.1,.1]){
     Object.assign(car.p,{x:g.x+g.dx*d,z:g.z+g.dz*d})
     const event=lap.step(car)
     if(event)events.push(event)
   }
 }
 return {lap,events,visit}
}
test('a shortcut is flagged and does not count as a lap',()=>{
 const {lap,events,visit}=visitor(),n=circuits[1].gates.length
 visit(0);visit(1);visit(3)
 assert.deepEqual(events,['start','split','missed'])
 visit(0)
 assert.equal(events.at(-1),'start')
 assert.equal(lap.finished,undefined)
 for(let i=1;i<n;i++)visit(i)
 visit(0)
 assert.equal(events.at(-1),'finish')
})
test('teleports never cross a gate and a void clears the lap',()=>{
 const {lap,events,visit}=visitor()
 visit(0);lap.void()
 assert.equal(lap.running,false)
 visit(1)
 assert.deepEqual(events,['start'])
})
test('best laps survive a reload, a full disk and bad data',()=>{
 const n=circuits[1].gates.length-1
 const lap={time:61.5,splits:Array.from({length:n},(_,i)=>i+1),build:[1,2],rows:Array.from({length:30},(_,i)=>[i,1,2,0,0,0,1,0,.3,.3,.3,.3])}
 const store=memory()
 assert.ok(saveBest(store,'p2:',1,'apex',lap))
 const best=loadBest(store,'p2:',1,'apex')
 assert.equal(best.time,61.5);assert.equal(best.rows.length,30)
 assert.equal(loadBest(store,'',1,'apex'),null)
 const small=memory(500)
 assert.ok(saveBest(small,'',1,'apex',lap))
 assert.equal(loadBest(small,'',1,'apex').rows,null)
 assert.equal(saveBest(memory(10),'',1,'apex',lap),false)
 const key=[...store.data.keys()][0],old=JSON.parse(store.data.get(key))
 for(const bad of ['{','null',JSON.stringify({...old,version:1}),JSON.stringify({...old,splits:[1]})]){
   store.data.set(key,bad)
   assert.equal(loadBest(store,'p2:',1,'apex'),null)
 }
})
test('the fastest ghost is picked across vehicles and both seats',()=>{
 const n=circuits[1].gates.length-1,store=memory()
 const lap=time=>({time,splits:Array(n).fill(1),build:[],rows:null})
 assert.equal(loadFastest(store,1,['a','b']),null)
 saveBest(store,'',1,'a',lap(50));saveBest(store,'',1,'b',lap(48));saveBest(store,'p2:',1,'a',lap(47))
 const best=loadFastest(store,1,['a','b'])
 assert.equal(best.time,47);assert.equal(best.vehicle,'a')
 assert.equal(loadFastest(store,0,['a']),null)
})
test('the start-line prompt appears nearby, holds a little and respects height',()=>{
 const line={x:0,z:0,y:14},at=(x,y=14)=>({x,y,z:0})
 assert.equal(inRange([line],at(10)),null)
 assert.equal(inRange([line],at(8)),line)
 assert.equal(inRange([line],at(10),line),line)
 assert.equal(inRange([line],at(13),line),null)
 assert.equal(inRange([line],at(0,0)),null)
})
test('ghost poses interpolate and end with the lap',()=>{
 const rows=[[0,0,0,0,0,0,1,0,0,0,0,0],[2,0,0,0,0,0,-1,0,0,0,0,0]]
 const pose=ghostAt(rows,.5/RATE)
 assert.equal(pose[0],1);assert.equal(Math.abs(pose[6]),1)
 assert.equal(ghostAt(rows,1),null)
 assert.equal(clock(61.5),'1:01.500');assert.equal(clock(59.9999),'1:00.000')
 assert.equal(gap(-.25),'−0.250')
})
test('an offroad trial counts with any motor, a lap only with a fair one',()=>{
 const wild=clean([0,0,0,0,0,0,0,4]),trial=events.find(e=>e.offroad)
 assert.ok(isWild(wild)&&counts(trial,wild)&&!counts(circuits[1],wild)&&counts(circuits[1],clean([])))
})
test('a time from an older layout is not a best time, but is still told about',()=>{
 const store=memory(),e=events.find(e=>e.offroad),run={time:50,faults:0,splits:e.gates.slice(2).map((_,i)=>i+1),build:[]}
 assert.ok(saveBest(store,'',e.id,'apex',run));assert.equal(outdated(store,'',e.id,'apex'),null)
 const [[key,text]]=[...store.data];store.setItem(key,text.replace(String(e.version),'1'))
 assert.equal(loadBest(store,'',e.id,'apex'),null);assert.equal(outdated(store,'',e.id,'apex'),50);assert.equal(outdated(store,'',e.id,'other'),null)
})

test('second circuits have names of their own and ghosts reach the far end of a large map',()=>{
 for(const e of tours){
   assert.equal(typeof e.id,'string');assert.ok(events.includes(e)&&circuits[e.course]!==e)
   // A ghost's places are stored in 16 bits, so the track and a wide slip off it must fit its scale.
   const [sx,,sz]=scaleOf(e)
   assert.ok(e.gates.length>5&&(e.path??e.gates).every(p=>(Math.abs(p.x)+11)*sx<32767&&(Math.abs(p.z)+11)*sz<32767),e.id)
 }
 const row=[-390.37,3.21,288.04,0,0,0,1,.5,.3,.3,.3,.3],far={path:[{x:-214,z:0}]},near={path:[{x:20,z:-90}]}
 const copy=unpack(pack([row,row],scaleOf(far)),scaleOf(far))[1]
 row.forEach((v,i)=>assert.ok(Math.abs(v-copy[i])<.007))
 assert.equal(scaleOf(near),scaleOf(events.find(e=>e.id===1)),'old ghosts stay readable')
})
