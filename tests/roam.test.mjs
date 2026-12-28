// Trucks in free roam: twice as fast in 4H, and just as easy to keep upright.
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../ridgeline/app/models.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {tune,slots,roamTune,isTruck} from '../ridgeline/app/tuning.js'
import {raceTune} from '../ridgeline/app/race.js'

const build=parts=>slots.map(([key])=>parts[key]||0)
const trucks=vehicles.filter(isTruck),{hypot,atan2,sin,cos,acos}=Math
const drive=(model,seconds,controls,height=()=>0)=>{
 const c=new Crawler(height,model)
 for(let i=0;i<seconds*180;i++)c.step(...controls(i/180,c))
 return c
}
const lean=c=>acos(1-2*(c.q.x**2+c.q.z**2))

test('the seven trucks and Jeeps get the free roam gears, nothing else does',()=>{
 assert.deepEqual(trucks.map(m=>m.id).sort(),['cj5-1976','cragjack','dust-baron','scx30-k10','scx30-rubicon','summit-01','tall-order'])
 for(const base of vehicles.filter(m=>!isTruck(m))){const m=tune(base,[]);assert.equal(roamTune(m),m,base.id)}
})
for(const base of trucks){
 const trail=tune(base,[]),roam=roamTune(trail)
 test(base.id+' is twice as fast in 4H, forwards only, and the same in 4L',()=>{
   const speed=(m,gas,low)=>drive(m,8,()=>[gas,0,false,low]).v.length()
   const times=speed(roam,1,false)/speed(trail,1,false)
   assert.ok(times>1.95&&times<2.08,times)
   assert.ok(Math.abs(speed(roam,-1,false)/speed(trail,-1,false)-1)<.03)
   const a=drive(trail,5,t=>[1,sin(t),t>4,true]),b=drive(roam,5,t=>[1,sin(t),t>4,true])
   assert.deepEqual(b.p.toArray(),a.p.toArray())
 })
 test(base.id+' turns, drifts and stops at that speed',()=>{
   for(const parts of [{},{motor:2,size:1,lift:1},{motor:4}]){
     const m=roamTune(tune(base,build(parts)))
     for(const drift of [false,true]){
       const c=drive(m,6,()=>[1,0]);let most=0,slip=0
       const from=atan2(-c.v.x,-c.v.z);let turned=0,last=from
       for(let i=0;i<450;i++){
         c.step(1,1,drift&&i<60)
         const way=atan2(-c.v.x,-c.v.z);turned+=atan2(sin(way-last),cos(way-last));last=way
         most=Math.max(most,lean(c))
         slip=Math.max(slip,Math.abs(atan2(sin(way-c.yaw),cos(way-c.yaw))))
       }
       assert.ok(most<.4,'leans '+most);assert.ok(slip<.9,'slides '+slip)
       if(!parts.motor)assert.ok(Math.abs(turned)>1.5,'turns '+turned)
     }
   }
   const c=drive(roam,6,()=>[1,0]),z=c.p.z
   for(let i=0;i<540;i++)c.step(0,0,true)
   assert.ok(c.v.length()<.2&&z-c.p.z<24,z-c.p.z)
 })
 test(base.id+' never flips over backwards at full throttle or on a steep climb',()=>{
   for(const motor of [0,2,4]){
     const m=roamTune(tune(base,build({motor})));let most=0
     drive(m,5,(t,c)=>{most=Math.max(most,lean(c));return [1,0]})
     assert.ok(most<1.1,motor+' rears '+most)
   }
   const hill=(x,z)=>Math.min(20,Math.max(0,-z-15))*.9
   assert.ok(drive(roam,8,()=>[1,0],hill).p.z<-36)
 })
}
test('races and offroad trials keep their own gears',()=>{
 for(const base of trucks){
   const m=tune(base,[]),race=raceTune(m,[])
   assert.ok(!m.quick&&!race.quick)
   assert.equal(m.drive.reverse,undefined)
 }
})
