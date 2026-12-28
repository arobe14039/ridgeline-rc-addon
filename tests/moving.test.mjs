// Floors that move: belts, turntables, ferries, shakers and turning drums carry
// a vehicle along, and every offroad vehicle can drive a line made of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pen,createStage} from '../ridgeline/app/stagekit.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {eligible,Watch} from '../ridgeline/app/trials.js'
import {tune} from '../ridgeline/app/tuning.js'
import {follow} from './trial-driver.mjs'
const skin={deck:'plank',beam:'timber',step:'cinder',bar:'log',tip:'ply',bend:'plank'}
const lay=(build,x=0)=>{
 const s=build(pen({x,z:0,y:2,w:3.4,skin}).pace(2.6).run(2.6).gate().run(3.4)).run(7).gate().done()
 const kit=createStage([{id:'t',course:3,...s}]),flat=()=>0
 flat.grip=()=>1
 return {event:{...s,offroad:true},kit,height:kit.over(flat)}
}
const pieces={
 belt:p=>p.belt(7,1.1),'belt against you':p=>p.belt(6,-1.2),turntable:p=>p.turntable(3.6,.6),ferry:p=>p.ferry(5.4,7),
 shakers:p=>p.shakers(3),nod:p=>p.nod(6,{tilt:.16}),drums:p=>p.drums(3,{r:.8,spin:.8}),'drums against you':p=>p.drums(3,{r:.8,spin:-.7}),fan:p=>p.sheet(6,'fan',.3,{n:4})
}
const drivers=vehicles.filter(m=>eligible({offroad:true},m.body)).map(m=>tune(m,[]))
for(const [name,build] of Object.entries(pieces))test('every offroad vehicle gets over the '+name,()=>{
 const {event,kit,height}=lay(build),failed=[]
 for(const model of drivers){
   const ok=[1,.8,1.3].some(k=>{
     kit.reset();const car=new (driverOf(model))(height,model),watch=new Watch(event);car.reset(0,-2.6,0);car.v.set(0,0,0);watch.from(0)
     for(let t=0;t<30;t+=STEP){
       const c=follow(car,event.path,watch.at,k)
       car.step(c.gas,c.steer,false,false,undefined,c.pitch,0);kit.move([car],STEP)
       if(watch.step(car,1,STEP))return false
       if(watch.at>=event.path.length-4)return true
     }
     return false
   })
   if(!ok)failed.push(model.id)
 }
 assert.deepEqual(failed,[])
})
const truck=drivers.find(m=>m.id==='scx30-k10')
const park=(height,kit,z,seconds)=>{
 const car=new Crawler(height,truck);car.reset(0,z,0);car.v.set(0,0,0);car.from={z:car.p.z,yaw:car.yaw}
 for(let t=0;t<seconds;t+=STEP){car.step(0,0,true);kit.move([car],STEP)}
 return car
}
const moved=car=>Math.abs(car.from.z-car.p.z-3)<.4
test('a parked truck rides a belt, a turntable and a ferry',()=>{
 let {kit,height}=lay(p=>p.belt(12,1))
 assert.ok(moved(park(height,kit,-9,3)),'the belt moves it three units in three seconds')
 ;({kit,height}=lay(p=>p.turntable(3.6,.6)))
 const turned=park(height,kit,-9.6,2);assert.ok(Math.abs(turned.yaw-turned.from.yaw-1.2)<.2,'turned '+(turned.yaw-turned.from.yaw))
 ;({kit,height}=lay(p=>p.ferry(5.4,7)))
 const far=park(height,kit,-8.7,7);assert.ok(Math.abs(-8.7-far.p.z-7)<.5,'the ferry took it '+(-8.7-far.p.z))
 for(let t=0;t<9;t+=STEP)kit.move([],STEP)
 assert.ok(kit.pieces.find(o=>o.mode==='ferry').sail<.05,'and comes back')
})
test('trials may lie up to 500 units out',()=>{
 const {height}=lay(p=>p.run(3),390);assert.equal(height(390,-8),2);assert.equal(height(390-256,-8),0)
})
