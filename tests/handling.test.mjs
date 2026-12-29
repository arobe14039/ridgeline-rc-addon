import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {summit,thistlejack,furrowby,brackenback,racer} from '../ridgeline/app/models.js'
import {tune,slots} from '../ridgeline/app/tuning.js'
import {labHeight,Recorder,stations} from '../ridgeline/app/lab.js'
import {clearDistance} from '../ridgeline/app/camera.js'
import {fly,sling} from '../ridgeline/app/flight.js'
import {Vector3 as V} from '../ridgeline/app/node_modules/three/build/three.module.js'

for(const model of [summit,thistlejack,furrowby,brackenback])test(model.id+' climbs marked grades and articulates on cross steps',()=>{
 const s=new Crawler(labHeight,model)
 for(const [i,[,x,z]] of stations.slice(0,4).entries()){
   if(i<3)assert.ok(Math.abs(labHeight(x,-20)-10*Math.tan((15+i*10)*Math.PI/180))<1e-6)
   s.reset(x,z,0)
   let flex=0
   for(let tick=0;tick<3000&&s.p.z> -30;tick++){
     s.step(1,0,false,true)
     flex=Math.max(flex,Math.abs(s.wheels[0].length-s.wheels[2].length))
   }
   assert.ok(s.p.z<=-30&&Math.abs(s.q.w)>.96)
   if(i===3)assert.ok(flex>.04)
 }
})
for(const model of [racer,tune(racer,slots.map(([n])=>n==='motor'?2:0))]){
 test('Apex launch and landing with '+(model.drive?'upgraded':'stock')+' motor',()=>{
   const s=new Crawler(labHeight,model),log=new Recorder()
   s.reset(24,3,0)
   let air=0
   for(let i=0;i<1500&&s.p.z> -60;i++){
     s.step(1,0)
     log.step(s)
     air=Math.max(air,s.airTime)
   }
   assert.ok(air>1&&s.p.y<.5&&s.p.z<=-60&&Math.abs(s.q.w)>.98)
   assert.ok(log.rebound>0&&log.rebound<3)
   assert.equal(log.rows.at(-1).wheels.length,4)
   assert.ok(log.rows.at(-1).wheels.every(w=>w.newtons>0&&Number.isFinite(w.slip)))
 })
}
test('camera passes beneath desk and track but stops at deck, desk legs and wall',()=>{
 const span=(x,y,z,u,v,w)=>clearDistance(new V(x,y,z),new V(u,v,w))
 assert.equal(span(55,1,56,55,5,56),4)
 assert.ok(span(55,15,56,55,24,56)<6)
 assert.ok(span(45,1,50.4,39,1,50.4)<5)
 assert.equal(span(-8,1,-50,-8,6,-50),5)
 assert.ok(span(-8,1,-50,-8,16,-50)<12)
 assert.ok(span(134,3,0,145,3,0)<4)
})
test('rotor spools, hands-off hover settles and released Hay Bale settles on uneven steps',()=>{
 const h=new Crawler(labHeight)
 h.p.set(-6,6,-20)
 for(let i=0;i<180;i++)fly(h,STEP,1,0,1,0,true)
 assert.ok(h.rotor>.98&&h.p.y>8)
 for(let i=0;i<540;i++)fly(h,STEP,0,0,0,0,false)
 assert.ok(h.v.length()<.001)
 const s=new Crawler(labHeight,furrowby)
 s.reset(-6,-17,0);s.p.y=4
 const line=[1,2,-2,2,-6,7,-17,0,0,0,0,0,0,0,1,0,-1]
 for(let i=0;i<180;i++){line[6]-=STEP;sling(s,STEP,line);s.step(0,0)}
 assert.ok(s.p.y>3&&s.p.z< -17.3&&s.p.z>line[6])
 for(let i=0;i<720;i++)s.step(0,0)
 assert.ok(s.p.y<2&&s.v.length()<.1&&s.wheels.some(w=>w.load))
})

for(const [m,meters,ms] of [[summit,.877,150],[thistlejack,.918,161],[furrowby,.841,144]]){
 test(m.id+' precision throttle, return to center and low range hill hold',()=>{
   const car=new Crawler(()=>0,m)
   for(let i=0;i<540;i++)car.step(.15,0,false,true)
   assert.ok(Math.abs(car.p.z+meters)<.015)
   for(let i=0;i<90;i++)car.step(0,1)
   let ticks=0
   while(car.steer>.001&&ticks<180){car.step(0,0);ticks++}
   assert.ok(Math.abs(ticks*1000/180-ms)<6)
   const hill=new Crawler((x,z)=>-z*Math.tan(35*Math.PI/180),m)
   for(let i=0;i<900;i++)hill.step(i<540?1:0,0,false,true)
   const stop=hill.p.clone()
   for(let i=0;i<540;i++)hill.step(0,0,false,true)
   assert.ok(stop.z< -1&&hill.p.distanceTo(stop)<.02)
 })
}
test('Apex air trim changes pitch in both directions with each motor',()=>{
 for(const motor of [0,1,2]){
   const s=new Crawler(()=>0,tune(racer,slots.map(([n])=>n==='motor'?motor:0)))
   for(const sign of [1,-1]){
     s.reset(0,0,0);s.p.y=10
     for(let i=0;i<45;i++)s.step(0,0,false,false,undefined,sign)
     assert.ok(s.q.x*sign>.12)
   }
 }
})
