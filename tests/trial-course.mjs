// Every offroad trial of one course, driven whole by every vehicle that may
// enter it. One test file per course, so they run side by side.
import test from 'node:test'
import assert from 'node:assert/strict'
import {events,eligible,medalOf} from '../ridgeline/app/trials.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {byCourse} from '../ridgeline/app/stages.js'
import {solids} from '../ridgeline/app/props.js'
import {follow,run,leg} from './trial-driver.mjs'
const {hypot}=Math
export function trialCourse(course,height,inside){
 const trials=events.filter(e=>e.offroad&&e.course===course&&!e.spots),drivers=vehicles.filter(m=>eligible(trials[0],m.body)).map(m=>tune(m,[]))
 test('course '+course+' has easier and harder trials',()=>{for(const grade of course===3?['Medium','Hard']:['Medium','Hard','Extreme'])assert.ok(trials.some(e=>e.grade===grade),grade)})
 for(const event of trials){
   test(event.name+' can be finished by every offroad vehicle',()=>{
     assert.ok(drivers.length>=9)
     for(const model of drivers){
       const r=run(event,model,height)
       assert.ok(r.done,`${model.id} gave up after checkpoint ${r.gate}: ${JSON.stringify(r.reasons)}`)
       assert.ok(r.faults<=9,`${model.id} needed ${r.faults} faults: ${JSON.stringify(r.reasons)}`)
       assert.equal(r.splits.length,event.gates.length-2)
       assert.notEqual(medalOf(event,{time:1,faults:0}),medalOf(event,r),'platinum needs more than a careful run')
     }
   })
   test(event.name+' lets every vehicle carry on from each checkpoint',()=>{
     const traps=drivers.flatMap(model=>event.gates.slice(0,-1).flatMap((g,i)=>leg(event,model,height,i,[1,.85,1.2])?[]:[model.id+' after checkpoint '+i]))
     assert.deepEqual(traps,[])
   })
   test(event.name+' is not beaten by creeping',()=>{
     const model=drivers.find(m=>m.id==='furrowby')
     let at=0
     const creep=run(event,model,height,{limit:60,control:car=>{
       at=nearest(event.path,car.p,at)
       return {gas:hypot(car.v.x,car.v.z)>1?0:.55,steer:follow(car,event.path,at,1).steer}
     }})
     assert.ok(!creep.done)
   })
   test(event.name+' stays on the map, clear of what stands there',()=>{
     for(const p of event.path)assert.ok(inside(p.x,p.z),`${p.x},${p.z}`)
     // A checkpoint can sit on the edge of a step or between two boards.
     for(const g of event.gates)assert.ok([-.4,0,.4].some(d=>Math.abs(height(g.x+g.dx*d,g.z+g.dz*d,g.y+.5)-g.y)<.12),'no ground at the checkpoint at '+g.y)
     const legs=new Set(byCourse[course].posts.map(p=>p.x.toFixed(2)+p.z.toFixed(2)))
     for(const s of solids(course,height))for(const p of event.path)if(s.r&&!legs.has(s.x.toFixed(2)+s.z.toFixed(2))&&(s.y1??9)>p.y+.35&&(s.y0??0)<p.y+1)
       assert.ok(hypot(s.x-p.x,s.z-p.z)-s.r>.5,`something at ${s.x},${s.z} reaches over the line`)
   })
 }
}
function nearest(path,p,from){
 let best=from,d=Infinity
 for(let i=from;i<Math.min(path.length,from+12);i++){const e=hypot(path[i].x-p.x,path[i].z-p.z);if(e<d){d=e;best=i}}
 return best
}
