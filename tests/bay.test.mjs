// The Proving Ground's second bay: the race track that runs round the camper
// van and under it.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loop,loopLength,HALF,LANE,onLoop,bay,bayPosts,kickers,van,vacuum,bayHeight} from '../ridgeline/app/bay.js'
import {labHeight,labRegion} from '../ridgeline/app/lab.js'
import {tours,circuits,Lap} from '../ridgeline/app/trials.js'
import {byCourse,beside} from '../ridgeline/app/stages.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
const {hypot,abs,atan2,sin,cos,max,min}=Math
const event=tours.find(e=>e.id==='garage-circuit')
test('the track is a closed loop, a little longer than the other small ones',()=>{
 const a=loop[0],b=loop.at(-1);assert.ok(hypot(a.x-b.x-b.dx,a.z-b.z-b.dz)<.2)
 assert.ok(abs(loopLength-event.length)<1e-6&&event.course===3)
 for(const c of circuits)if(c&&c.length<1000)assert.ok(loopLength>c.length&&loopLength<c.length*1.25)
})
test('nothing stands on the track, and it stays inside the barrier',()=>{
 for(const p of loop){
   assert.ok(p.x-LANE>bay.x0&&p.x+LANE<bay.x1&&abs(p.z)+LANE<bay.z)
   for(const s of solids(3,labHeight))if(s.y0<4&&s.y1>.1)assert.ok(hypot(s.x-p.x,s.z-p.z)>s.r+HALF,'something at '+s.x+', '+s.z)
   assert.ok(beside(3,p.x,p.z)>HALF,'a trial hangs over the track')
   assert.ok(hypot(vacuum.x-p.x,max(vacuum.z0-p.z,p.z-vacuum.z1,0))>vacuum.r+HALF,'the floor robot stays off it')
 }
 assert.ok(bayPosts.every(([x])=>x>bay.x0))
})
test('jumps have their drawn height and the way under the van is open',()=>{
 for(const k of kickers){const high=max(...k.line.map(([,h])=>h));let best=0;for(const p of loop)if(p.distance>k.at&&p.distance<k.at+k.line.at(-1)[0])best=max(best,bayHeight(p.x,p.z));assert.ok(best>high*.8&&best<=high+1e-9,k.kind)}
 const below=loop.filter(p=>abs(p.x-van.x)<van.long&&abs(p.z-van.z)<van.wide);assert.ok(below.length>50)
 for(const p of below)assert.equal(labRegion(p.x,p.z)[0],'Under the camper')
 assert.equal(onLoop(150,-60),null)
})
const field=solidField(solids(3,labHeight))
for(const [id,speed] of [['furrowby',7],['apex-27',12],['nettlewasp-200',7]])test(id+' laps the circuit',()=>{
 const model=vehicles.find(v=>v.id===id),car=new (driverOf(model))(labHeight,tune(model,[])),lap=new Lap(event,STEP)
 car.reset(event.start.x,event.start.z,event.start.a);let done=null,hits=0
 for(let t=0;t<200&&!done;t+=STEP){
   const at=onLoop(car.p.x,car.p.z);assert.ok(at,'left the track at '+car.p.x+', '+car.p.z)
   const v=hypot(car.v.x,car.v.z),q=loop[Math.round((at.s+3+v*.45)/loopLength*loop.length)%loop.length],r=loop[Math.round((at.s+6+v*1.1)/loopLength*loop.length)%loop.length]
   let e=atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw;e=atan2(sin(e),cos(e))
   const bend=abs(atan2(sin(atan2(-r.dx,-r.dz)-car.yaw),cos(atan2(-r.dx,-r.dz)-car.yaw))),aim=speed*(1-.5*min(1,bend))
   car.step(max(-.6,min(1,(aim-v)*.8)),max(-1,min(1,e*2.4)),false);if(field.bump(car)>1)hits++;byCourse[3].move([car],STEP)
   if(lap.step(car)==='finish')done=lap.finished
 }
 assert.ok(done,'no lap');console.log(id,done.time);assert.equal(hits,0)
})
