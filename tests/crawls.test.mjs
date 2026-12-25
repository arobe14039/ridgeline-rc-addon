import test from 'node:test'
import assert from 'node:assert/strict'
import {events,eligible,Lap,posts,PENALTY,saveBest,loadBest} from '../ridgeline/app/trials.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {fleet,racer} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {bumpProps,surface,paperHeight,offTable} from '../ridgeline/app/tabletop.js'
import {playHeight,guard,offRoom} from '../ridgeline/app/playroom.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {buildYard,wade,offYard} from '../ridgeline/app/yard.js'
import {solids,solidField} from '../ridgeline/app/props.js'
const crawls=events.filter(e=>e.crawl)
const heights=[buildWorld().height,surface(paperHeight),playHeight,null,buildYard()]
const yardPosts=solidField(solids(4,heights[4])),kitchenPosts=solidField(solids(1,heights[1]))
// Creep towards each gate in either range, the way a careful driver would.
function attempt(event,model,low,seconds=event.course===4||event.gates[0].z< -55?115:75){
 const car=new Crawler(heights[event.course],tune(model,[])),lap=new Lap(event,STEP)
 car.reset(event.start.x,event.start.z,event.start.a)
 for(let i=0;i<seconds/STEP;i++){
   const g=event.gates[lap.running?lap.next:0]
   const yaw=Math.atan2(car.p.x-g.x-g.dx*.5,car.p.z-g.z-g.dz*.5)
   const gas=Math.max(.25,Math.min(1,(1.3-car.v.length())*2.5))
   car.step(gas,Math.max(-1,Math.min(1,2.5*Math.sin(yaw-car.yaw))),false,low)
   if(event.course===1){bumpProps(car);kitchenPosts.bump(car)}else if(event.course===2)guard(car,STEP)
   else if(event.course===4){wade(car,STEP);yardPosts.bump(car)}
   if(lap.step(car)==='finish')return {car,lap}
 }
 return {car,lap}
}
for(const event of crawls)for(const model of fleet)for(const low of [false,true])test(model.id+' clears '+event.name+' clean in '+(low?'4L':'4H'),()=>{
 const {car,lap}=attempt(event,model,low)
 assert.ok(lap.done,'stopped at gate '+lap.next+' '+JSON.stringify(car.p))
 assert.equal(lap.penalty,0)
 assert.equal(lap.finished.splits.length,event.gates.length-2)
 assert.ok(car.q.x**2+car.q.z**2<.4)
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
 assert.ok(saveBest(store,'',event.id,model.id,{...lap.finished,build:car.model.settings}))
 assert.equal(loadBest(store,'',event.id,model.id).time,lap.finished.time)
})
test('gates are drivable ground, apart and unique',()=>{
 assert.equal(new Set(events.map(e=>e.id)).size,events.length)
 for(const {gates,course} of crawls)for(const [i,g] of gates.entries()){
   for(const [x,z] of posts(g))assert.ok(course===0?Math.max(Math.abs(x),Math.abs(z))<95:course===1?!offTable(x,z,1):course===4?!offYard(x,z,1):!offRoom(x,z,1))
   if(i)assert.ok(Math.hypot(g.x-gates[i-1].x,g.z-gates[i-1].z)>5)
 }
})
test('crawls are for crawlers',()=>{
 for(const e of events.filter(e=>!e.ring)){
   assert.equal(eligible(e,'heli'),false)
   assert.equal(eligible(e,racer.body),!e.crawl)
   for(const m of fleet)assert.ok(eligible(e,m.body))
 }
})
test('markers, recoveries and the winch add time once each',()=>{
 const event=crawls[0],lap=new Lap(event,STEP),[g]=event.gates
 const model=tune(fleet[0],[])
 const at=(along,across=0)=>({p:{x:g.x+g.dx*along-g.dz*across,y:1,z:g.z+g.dz*along+g.dx*across},q:{x:0,y:0,z:0,w:1},yaw:Math.atan2(-g.dx,-g.dz),steer:0,model,wheels:Array(4).fill({length:.3})})
 lap.fine('recovery')
 assert.equal(lap.penalty,0,'nothing counts before the start')
 lap.step(at(-.1));assert.equal(lap.step(at(.1)),'start')
 assert.equal(lap.penalty,0)
 lap.step(at(.2,1.3));lap.step(at(.3,1.3))
 assert.equal(lap.penalty,PENALTY.marker);assert.equal(lap.fault,'marker')
 lap.step(at(.3,-1.3))
 assert.equal(lap.penalty,2*PENALTY.marker)
 lap.fine('recovery');lap.fine('winch')
 assert.equal(lap.penalty,40)
 assert.ok(Math.abs(lap.total-lap.time-40)<1e-9)
 const race=new Lap(events[0],STEP);race.running=true;race.fine('recovery')
 assert.equal(race.penalty,0)
})
