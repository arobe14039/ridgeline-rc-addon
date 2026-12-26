import test from 'node:test'
import assert from 'node:assert/strict'
import {events,eligible,Lap,Watch,FAULT,medalOf,goalOf,saveBest,loadBest} from '../ridgeline/app/trials.js'
import {STEP} from '../ridgeline/app/physics.js'
import {fleet,racer,midget,gymkhana,sportsman,kdx,tallorder,cragjack,baron,skitter,comet} from '../ridgeline/app/models.js'
import {pen,createStage} from '../ridgeline/app/stagekit.js'
const trials=events.filter(e=>e.offroad),event=trials[0]
const at=(gate,along,across=0,y=0)=>({p:{x:gate.x+gate.dx*along-gate.dz*across,y:gate.y+.5+y,z:gate.z+gate.dz*along+gate.dx*across},q:{x:0,y:0,z:0,w:1},steer:0,model:fleet[0],wheels:Array(4).fill({length:.3})})
const cross=(lap,gate)=>{lap.step(at(gate,-.1));return lap.step(at(gate,.1))}
test('three trials on each course, with fair medal times',()=>{
 assert.equal(trials.length,12)
 assert.equal(new Set(events.map(e=>e.id)).size,events.length)
 for(const e of trials){
   const [platinum,gold,silver]=e.medals
   assert.ok(platinum<gold&&gold<silver)
   assert.ok(e.gates.length>=9)
   for(const [i,g] of e.gates.entries())if(i)assert.ok(Math.hypot(g.x-e.gates[i-1].x,g.z-e.gates[i-1].z)>5)
 }
})
test('trials are for anything with ground clearance',()=>{
 for(const m of [...fleet,sportsman,kdx,tallorder,cragjack,baron])assert.ok(eligible(event,m.body),m.id)
 for(const body of ['heli','plane',racer.body,midget.body,gymkhana.body,skitter.body,comet.body])assert.ok(!eligible(event,body),body)
})
test('faults add time, and only during a run',()=>{
 const lap=new Lap(event,STEP),g=event.gates[0]
 lap.fault();assert.equal(lap.faults,0)
 assert.equal(cross(lap,g),'start')
 lap.fault();lap.fault()
 assert.equal(lap.faults,2)
 assert.ok(Math.abs(lap.total-lap.time-2*FAULT)<1e-9)
 // Rolling back over the start does not restart the clock.
 const time=lap.time;lap.jump();assert.notEqual(cross(lap,g),'start');assert.ok(lap.time>time)
})
test('a finished run keeps its faults and earns its medal',()=>{
 const lap=new Lap(event,STEP)
 cross(lap,event.gates[0]);lap.fault()
 let news
 for(const g of event.gates.slice(1)){lap.jump();news=cross(lap,g)}
 assert.equal(news,'finish')
 assert.equal(lap.finished.faults,1);assert.ok(lap.finished.time>FAULT)
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
 assert.ok(saveBest(store,'',event.id,fleet[0].id,{...lap.finished,build:[]}))
 assert.equal(loadBest(store,'',event.id,fleet[0].id).faults,1)
 const [platinum,gold,silver]=event.medals
 assert.equal(medalOf(event,{time:platinum,faults:0}),'Platinum')
 assert.equal(medalOf(event,{time:platinum,faults:1}),'Gold')
 assert.deepEqual([null,{time:gold+1},{time:gold},{time:1}].map(b=>goalOf(event,b)?.[0]),['Gold','Gold','Platinum',undefined])
 assert.equal(medalOf(event,{time:gold+.1,faults:0}),'Silver')
 assert.equal(medalOf(event,{time:silver+.1,faults:0}),'Bronze')
})
test('falling, rolling and wandering off each cost a fault',()=>{
 const high=event.gates.findIndex((g,i)=>i&&i<event.gates.length-1&&g.y>5),g=event.gates[high]
 const after=(car,seconds)=>{const w=new Watch(event);w.from(high);for(let t=0;t<seconds;t+=STEP){const why=w.step(car,high+1,STEP);if(why)return why}return null}
 assert.equal(after(at(g,.5),3),null)
 assert.equal(after(at(g,.5,0,-4),.1),'fell')
 assert.equal(after(at(g,.5,8),.1),'left')
 const over={...at(g,.5),q:{x:0,y:0,z:1,w:0}}
 assert.equal(after(over,.3),null,'time to roll back onto the wheels')
 assert.equal(after(over,2),'rolled')
})
test('a seesaw tips under a vehicle and returns when it leaves',()=>{
 const stage={id:'t',course:3,...pen({x:0,z:0,skin:{tip:'ply',deck:'ply'}}).gate().run(3).seesaw(8,{tilt:.2}).run(3).gate().done()}
 const kit=createStage([stage]),[tip]=kit.tips
 const rest=kit.over(()=>0)
 const near=()=>rest(0,-4,9)
 const before=near(),far={p:{x:0,y:2,z:-10},model:fleet[0]}
 for(let i=0;i<360;i++)kit.move([far],STEP)
 assert.ok(near()>before+.3,'the near end rises: '+before+' to '+near())
 kit.reset();assert.ok(Math.abs(near()-before)<.02)
 assert.ok(tip)
})
test('drivers line up behind the first checkpoint',()=>{
 for(const {start,gates:[g]} of trials){
   const along=(start.x-g.x)*g.dx+(start.z-g.z)*g.dz
   assert.ok(along<-1.5&&along>-4)
   assert.ok(-Math.sin(start.a)*g.dx-Math.cos(start.a)*g.dz>.99,'facing it')
 }
})
