import {readFileSync} from 'node:fs'
// The vegetable garden behind the Backyard's fence and its race track.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run,runLength,runHalf,lapOf,plot,gap,house,tractorRound,arch} from '../ridgeline/app/allotment.js'
import {buildYard,yardRegion,yardPlaces,yardDebris,wade} from '../ridgeline/app/yard.js'
import {tours,circuits,Lap} from '../ridgeline/app/trials.js'
import {beside} from '../ridgeline/app/stages.js'
import {solids,solidField,insideWalls,border} from '../ridgeline/app/props.js'
import {STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'
const {hypot,abs,atan2,sin,cos,max,min}=Math
const height=buildYard(),event=tours.find(e=>e.id==='harvest-run'),standing=solids(4,height)
test('the track is a closed loop, a little longer than the Backyard Scramble',()=>{
 const a=run[0],b=run.at(-1);assert.ok(hypot(a.x-b.x-b.dx*.2,a.z-b.z-b.dz*.2)<.6)
 assert.ok(event.course===4&&abs(event.length-runLength)<1e-6)
 assert.ok(runLength>circuits[4].length&&runLength<circuits[4].length*1.25)
})
test('nothing stands on the track, and it stays clear of fences and trials',()=>{
 for(const p of run){
   assert.ok(p.x-runHalf>plot.x0+1&&p.x+runHalf<plot.x1&&abs(p.z)+runHalf<plot.z)
   for(const s of standing)if(s.y0<height(p.x,p.z)+4&&s.y1>height(p.x,p.z)+.15)assert.ok(hypot(s.x-p.x,s.z-p.z)>s.r+runHalf-.2,`something at ${s.x}, ${s.z}`)
   assert.ok(beside(4,p.x,p.z)>runHalf,'a trial hangs over the track')
   assert.ok(hypot(p.x-tractorRound.x,p.z-tractorRound.z)>tractorRound.r+5+runHalf,'the tractor stays off it')
 }
 for(const o of yardDebris)if(o.x>plot.x0)assert.ok(abs(lapOf(o.x,o.z).off)>runHalf+1,`${o.kind} at ${o.x}, ${o.z}`)
})
test('the way in is open: a truck drives from the yard to the start line and through the glasshouse',()=>{
 const field=solidField(standing),model=vehicles.find(v=>v.id==='scx30-k10'),car=new (driverOf(model))(height,tune(model,[]))
 const middle=(gap.from+gap.to)/2;car.reset(80,middle,-Math.PI/2)
 for(let t=0;t<20&&car.p.x<112;t+=STEP){let e=atan2(car.p.x-(car.p.x+6),car.p.z-middle)-car.yaw;e=atan2(sin(e),cos(e));car.step(.5,max(-1,min(1,e*2.4)),false);field.bump(car);border(car,4)}
 assert.ok(car.p.x>=112,'stuck at '+car.p.x+', '+car.p.z)
 const inside=run.filter(p=>abs(p.x-house.x)<house.w/2&&abs(p.z-house.z)<house.d/2);assert.ok(inside.length>100)
 for(const p of inside)assert.equal(insideWalls({p:{x:p.x,y:1,z:p.z},v:{x:0,y:0,z:0},model},4),0)
})
test('every place has its name on the map, and starts lie on open ground',()=>{
 for(const p of yardPlaces.slice(11))assert.equal(yardRegion(p[1],p[2])[0],p[0])
 assert.ok(abs(lapOf(arch.x,arch.z).off)<.5)
})
const field=solidField(standing)
for(const [id,speed,roam] of [['summit-01',15,true],['scx30-k10',8],['summit-01',8],['apex-27',11],['mg-midget-1972',10],['kdx200-1987',7]].filter(([id])=>vehicles.some(v=>v.id===id)))test(id+' laps Harvest Run'+(roam?' at free roam speed':''),()=>{
 const model=vehicles.find(v=>v.id===id),car=new (driverOf(model))(height,roam?roamTune(tune(model,[])):tune(model,[])),lap=new Lap(event,STEP)
 car.reset(event.start.x,event.start.z,event.start.a);let done=null,hits=0
 for(let t=0;t<200&&!done;t+=STEP){
   const at=lapOf(car.p.x,car.p.z);assert.ok(abs(at.off)<runHalf+2.5,'left the track at '+car.p.x+', '+car.p.z)
   const v=hypot(car.v.x,car.v.z),on=d=>run[Math.round((at.s+d)/runLength*run.length)%run.length],q=on(3+v*.45),r=on(6+v*1.1)
   let e=atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw;e=atan2(sin(e),cos(e))
   const turn=atan2(-r.dx,-r.dz)-car.yaw,aim=speed*(1-.45*min(1,abs(atan2(sin(turn),cos(turn)))))
   car.step(max(-.6,min(1,(aim-v)*.8)),max(-1,min(1,e*2.4)),false);wade(car,STEP);if(field.bump(car)>1)hits++;border(car,4)
   if(lap.step(car)==='finish')done=lap.finished
 }
 assert.ok(done,'no lap, at '+JSON.stringify(car.p));console.log(id,done.time);assert.equal(hits,0)
})

test('the camera has room behind the starts of both garden trials',async()=>{
 const {plotWalls}=await import('../ridgeline/app/allotment.js'),{yardTrials}=await import('../ridgeline/app/yardtrials.js')
 for(const t of yardTrials){
   const s=t.start;if(s.x<plot.x0)continue
   for(let back=0;back<=14;back+=.5)for(const side of [-5,0,5]){
     const x=s.x+Math.sin(s.a)*back+Math.cos(s.a)*side,z=s.z+Math.cos(s.a)*back-Math.sin(s.a)*side
     assert.ok(!plotWalls.some(o=>x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1),`${t.title??t.name}: a wall ${back} behind the start`)
   }
 }
})
test('shaders in the garden read all kinds of vertex colors',()=>{
 // Colors may have three or four numbers; vec3*color fails to compile with four.
 for(const f of ['henhouse','gardenlife','crops','beanstalk','glasshouse']){
   const text=readFileSync(new URL(`../ridgeline/app/${f}.js`,import.meta.url),'utf8')
   assert.doesNotMatch(text,/\*color;/,f)
 }
})
