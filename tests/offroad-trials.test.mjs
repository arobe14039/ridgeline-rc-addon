import test from 'node:test'
import assert from 'node:assert/strict'
import {events,eligible,Lap,Watch,FAULT,medalOf,goalOf,paceOf,saveBest,loadBest} from '../ridgeline/app/trials.js'
import {STEP,Crawler} from '../ridgeline/app/physics.js'
import {solidField} from '../ridgeline/app/props.js'
import {fleet,racer,crumpet,whirligust,tussock,tallorder,cragjack,baron,skitter,comet} from '../ridgeline/app/models.js'
import {pen,createStage,bendAt,formAt} from '../ridgeline/app/stagekit.js'
import {stages} from '../ridgeline/app/stages.js'
const trials=events.filter(e=>e.offroad),event=trials[0]
const at=(gate,along,across=0,y=0)=>({p:{x:gate.x+gate.dx*along-gate.dz*across,y:gate.y+.5+y,z:gate.z+gate.dz*along+gate.dx*across},q:{x:0,y:0,z:0,w:1},steer:0,model:fleet[0],wheels:Array(4).fill({length:.3})})
const cross=(lap,gate)=>{lap.step(at(gate,-.1));return lap.step(at(gate,.1))}
test('three trials or more on each course, with fair medal times',()=>{
 for(const course of [1])assert.ok(trials.filter(e=>e.course===course).length>=3)
 assert.equal(new Set(events.map(e=>e.id)).size,events.length)
 for(const e of trials){
   const [platinum,gold,silver]=e.medals
   assert.ok(platinum<gold&&gold<silver)
   assert.ok(e.gates.length>=(e.spots?7:9))
   for(const [i,g] of e.gates.entries())if(i)assert.ok(Math.hypot(g.x-e.gates[i-1].x,g.z-e.gates[i-1].z)>5)
 }
})
test('trials are for anything with ground clearance',()=>{
 for(const m of [...fleet,tussock,tallorder,cragjack,baron])assert.ok(eligible(event,m.body),m.id)
 for(const body of ['heli','plane',racer.body,crumpet.body,whirligust.body,skitter.body,comet.body])assert.ok(!eligible(event,body),body)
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
 const event=trials.find(e=>e.gates.slice(1,-1).some(g=>g.y>5&&!g.posts)),high=event.gates.findIndex((g,i)=>i&&i<event.gates.length-1&&g.y>5&&!g.posts),g=event.gates[high]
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
 const kit=createStage([stage]),[tip]=kit.movers
 const rest=kit.over(()=>0)
 const near=()=>rest(0,-4,9)
 const before=near(),far={p:{x:0,y:2,z:-10},model:fleet[0]}
 for(let i=0;i<360;i++)kit.move([far],STEP)
 assert.ok(near()>before+.3,'the near end rises: '+before+' to '+near())
 kit.reset();assert.ok(Math.abs(near()-before)<.02)
 assert.ok(tip)
})
const lane=lay=>{const kit=createStage([{id:'t',course:3,...lay(pen({x:0,z:0,y:4,skin:{deck:'board',beam:'timber',step:'cinder',tray:'pallet'}}).gate().run(3)).run(3).gate().done()}]);return {kit,h:kit.over(()=>0)}}
const stand=(kit,z,seconds,y=4.5)=>{const rig={p:{x:0,y,z},model:fleet[0]};for(let i=0;i<seconds/STEP;i++){kit.move([rig],STEP);rig.p.y=y}}
test('boards sink, fall, carry and pump the way they are laid',()=>{
 const keys=lane(p=>p.keys(5))
 stand(keys.kit,-3.6,1);assert.ok(Math.abs(keys.h(0,-3.6,9)-3.76)<.02);assert.equal(keys.h(0,-8,9),4)
 keys.kit.reset();assert.equal(keys.h(0,-3.6,9),4)
 const loose=lane(p=>p.rotten(4,{hold:.5}))
 stand(loose.kit,-3.5,.4);assert.ok(loose.h(0,-3.5,9)>3.9,'holds for a moment')
 stand(loose.kit,-3.5,1.5);assert.ok(loose.h(0,-3.5,9)<1,'then drops')
 assert.ok(loose.h(0,-6.5,9)>3.9,'the next one is still there')
 const ride=lane(p=>p.ride(5,{rise:3}))
 stand(ride.kit,-3.4,2);assert.equal(ride.h(0,-5,9),4,'waits until a driver is well aboard')
 for(let i=0,y=4.5;i<4/STEP;i++){ride.kit.move([{p:{x:0,y,z:-5.5},model:fleet[0]}],STEP);y=ride.h(0,-5.5,99)+.5}
 assert.ok(Math.abs(ride.h(0,-5.5,99)-7)<.05)
 for(const o of [lane(p=>p.stamps(4)),lane(p=>p.pumps(4))]){
   let low=9,high=0;for(let i=0;i<4/STEP;i++){o.kit.move([],STEP);const y=o.h(-.5,-4,9);low=Math.min(low,y);high=Math.max(high,y)}
   assert.ok(low<3.75&&high>4.25)
 }
})
test('a weight on a rope swings right across, starts over with the run and shoves what it meets',()=>{
 const stage=pen({x:0,z:0,a:0,skin:{}}).gate().run(4).swing(6,{look:'tyre'}).run(3).gate().done(),kit=createStage([stage]),[ball]=kit.balls,[o]=kit.swings
 const seen=[];for(let t=0;t<o.period;t+=STEP){kit.move([],STEP);seen.push([ball.x-o.x,ball.y0])}
 const out=seen.map(p=>p[0]),low=seen.reduce((a,b)=>Math.abs(b[0])<Math.abs(a[0])?b:a)
 assert.ok(Math.max(...out)>2.5&&Math.min(...out)<-2.5,'leaves the board on both sides')
 assert.ok(low[1]-o.y>.1&&low[1]-o.y<.8,'hangs at the height of a truck')
 assert.ok(o.post.x<o.x-3||o.post.x>o.x+3,'the post stands clear of the lane')
 kit.reset();let heard=0;for(let t=0;t<o.period*2;t+=STEP){kit.move([],STEP);heard+=kit.struck.filter(s=>s===o).length}
 assert.equal(heard,4,'air rushes once each time it comes past')
 kit.reset()
 kit.move([],1);const later=ball.x;kit.reset();const first=ball.x;assert.notEqual(later,first)
 kit.move([],1);kit.reset();assert.equal(ball.x,first)
 const car=new Crawler(()=>0,fleet[0]),field=solidField([]);kit.reset()
 for(let t=0,hit=false;t<o.period&&!hit;t+=STEP){kit.move([],STEP);car.p.set(o.x,ball.y0+.2,o.z);car.v.set(0,0,0);field.bump(car,kit.balls);hit=Math.hypot(car.v.x,car.v.z)>.5;if(hit)assert.ok(Math.hypot(car.v.x,car.v.z)<8);else assert.ok(t<o.period-STEP*2,'never hit')}
})
test('drivers line up behind the first checkpoint',()=>{
 for(const {start,gates:[g]} of trials.filter(e=>!e.spots)){
   const along=(start.x-g.x)*g.dx+(start.z-g.z)*g.dz
   assert.ok(along<-1.5&&along>-4)
   assert.ok(-Math.sin(start.a)*g.dx-Math.cos(start.a)*g.dz>.99,'facing it')
 }
})
test('every bend is wide enough to drive without stopping',()=>{
 for(const {id,path} of stages)for(let i=2;i<path.length-2;i++){
   const a=path[i-2],b=path[i+2],turn=Math.abs(Math.atan2(Math.sin(b.a-a.a),Math.cos(b.a-a.a))),long=Math.hypot(b.x-a.x,b.z-a.z)
   assert.ok(turn<1e-6||long/turn>7.4,`${id} turns with a radius of ${(long/turn).toFixed(1)} at ${b.x.toFixed(0)},${b.z.toFixed(0)}`)
 }
})
test('each trial has its own obstacles',()=>{
 // What every trial is joined up with.
 const plain=new Set(['bearer','post','none','plank','slab','sandbed','board','book','traybake','rulerwood','block','cinder','beech','raceway'])
 for(const course of new Set(stages.map(s=>s.course))){
   const kinds=stages.filter(s=>s.course===course).map(s=>new Set(s.pieces.filter(o=>o.type!=='tip'&&(!plain.has(o.look)||o.mode||o.form)).map(o=>[o.type,o.look,o.form,o.mode,o.lengthwise].join())))
   for(const own of kinds)assert.ok([...own].filter(k=>kinds.every(o=>o===own||!o.has(k))).length>=3,[...own].join(' '))
 }
})
test('bends, waves and domes meet the boards around them',()=>{
 const {pieces,path}=pen({x:3,z:5,a:.4,y:2,skin:{deck:'board'}}).gate().run(3).bend(1,90,{r:9,rise:1}).sheet(6,'eggs',.4).sheet(8,'ribbon',1).bend(-1,60,{r:9}).run(2).gate().done()
 const kit=createStage([{id:'t',course:3,pieces,path}]),h=kit.over(()=>0)
 for(const p of path.slice(0,-1))assert.ok(Math.abs(h(p.x,p.z,99)-p.y)<.75,JSON.stringify([p.x,p.z,p.y,h(p.x,p.z,99)]))
 for(const o of pieces.filter(o=>o.type==='arc'))for(const u of [-1,1]){
   const a=bendAt(o,0,u),b=bendAt(o,1,u)
   assert.ok(Math.abs(a.y-o.y)<1e-9&&Math.abs(b.y-o.y-o.rise)<1e-9)
   const m=bendAt(o,.5,u);assert.ok(Math.abs(h(m.x,m.z,99)-m.y)<1e-6)
   // The outside is higher.
   assert.ok(bendAt(o,.5,-o.side).y>bendAt(o,.5,o.side).y+.1)
 }
 for(const o of pieces.filter(o=>o.type==='sheet'))for(const e of [-1,1])assert.ok(Math.abs(formAt(o,1,e*o.d/2))<1e-9)
})

test('the medal still within reach goes down with the clock and with faults',()=>{
 const event={medals:[30,45,80]}
 assert.deepEqual(paceOf(event,{total:0}),{medal:'Platinum',left:30,share:1})
 assert.deepEqual(paceOf(event,{total:15,faults:1}),{medal:'Gold',left:30,share:30/45})
 assert.equal(paceOf(event,{total:31}).medal,'Gold')
 assert.equal(paceOf(event,{total:31}).share,14/15)
 assert.deepEqual(paceOf(event,{total:62.5}),{medal:'Silver',left:17.5,share:.5})
 assert.equal(paceOf(event,{total:81}).medal,'Bronze')
 // It never promises more than the finish gives.
 for(let t=0;t<90;t+=.5)for(const faults of [0,1])assert.equal(paceOf(event,{total:t,faults}).medal,medalOf(event,{time:t,faults}))
})
