import test from 'node:test'
import assert from 'node:assert/strict'
import {createChassis} from '../ridgeline/app/jolt.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {fleet,racer} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {surface} from '../ridgeline/app/tabletop.js'
const kitchen=surface(()=>0)
for(const base of fleet)test(base.id+' Jolt drive, suspension, recovery and upgrades',async t=>{
 const engine=await createChassis()
 t.after(()=>engine.dispose())
 let rig=new Crawler(()=>0,tune(base,[]))
 function run(n,gas=0,turn=0,low=false){
   for(let i=0;i<n;i++)rig.step(gas,turn,false,low,engine)
 }
 rig.p.y=3
 run(60,1)
 assert.ok(rig.v.y< -3&&Math.abs(rig.v.z)<.05)
 run(600)
 for(const w of rig.wheels)assert.ok(Math.abs(w.load-9.81/4)<.01)
 run(1100,1)
 assert.ok(-rig.v.z>7&&-rig.v.z<7.5)
 rig.reset(0,0,0)
 run(700,1,0,true)
 assert.ok(-rig.v.z>2.3&&-rig.v.z<2.5)
 run(120,1,.5,true)
 assert.ok(rig.yaw>.1)
 rig.height=kitchen
 rig.reset(-28,-37,-Math.PI/2)
 let peak=0
 for(let i=0;i<5700;i++){
   run(1,.85,0,true)
   peak=Math.max(peak,rig.p.y)
 }
 assert.ok(peak>7&&rig.p.x>26)
 rig.reset(-45,-2,0)
 for(let i=0;i<6930&&rig.p.z> -44;i++){
   const turn=Math.max(-1,Math.min(1,(rig.p.x+45)*.3-rig.yaw*1.7))
   run(1,.85,turn,true)
 }
 assert.ok(rig.p.z<= -44&&rig.q.x**2+rig.q.z**2<.5)
 rig=new Crawler((x,z)=>x<0&&z<0?.17:0,tune(base,Array(26).fill(1)))
 run(400)
 const travel=rig.wheels.map(w=>w.length)
 assert.ok(Math.max(...travel)-Math.min(...travel)>.025)
 assert.ok(travel.every(v=>v>=rig.model.bump&&v<=rig.model.droop))
})

test('lower frame mass reduces cornering roll without changing ride height',async t=>{
 const engine=await createChassis()
 t.after(()=>engine.dispose())
 function turn(model){
   const rig=new Crawler(()=>0,model)
   let peak=0,height
   for(let i=0;i<1200;i++){
     rig.step(1,i<850?0:1,false,false,engine)
     if(i===849)height=rig.p.y
     if(i>=850){
       const {x,y,z,w}=rig.q
       peak=Math.max(peak,Math.abs(2*(w*z+x*y)))
     }
   }
   return {peak,height}
 }
 for(const base of [...fleet,racer]){
   const original=turn({...base,massDrop:0}),current=turn(base)
   assert.ok(current.peak<original.peak*.95,base.id)
   assert.ok(Math.abs(current.height-original.height)<.002,base.id)
 }
})
