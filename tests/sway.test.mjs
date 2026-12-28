import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Quaternion} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {createSway,styleOf,SWAY} from '../ridgeline/app/sway.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
const up=new Vector3(0,1,0),wheeled=vehicles.filter(m=>m.corners&&m.drive),truck=vehicles[0],car=vehicles[3]
// Drives along `path(t)` = [speed, turn a second, up speed] and hands over each frame.
function drive(model,seconds,path,{fps=60,each=()=>{}}={}){
 const sway=createSway(model),body={p:new Vector3(),q:new Quaternion(),v:new Vector3()},hang=model.radius*.8;let yaw=0
 for(let i=0;i<seconds*fps;i++){
   const dt=1/fps,[speed,rate,rise=0]=path(i*dt);yaw+=rate*dt;body.q.setFromAxisAngle(up,yaw)
   body.v.set(-Math.sin(yaw)*speed,rise,-Math.cos(yaw)*speed);body.p.addScaledVector(body.v,dt)
   each(sway.step(body,[hang,hang,hang,hang],dt),i*dt,body,hang)
 }
 return sway.out
}
test('the body leans out of a bend, squats when pushed and dives on the brakes',()=>{
 for(const m of [truck,car]){
   const left=drive(m,2,()=>[15,1.2]).roll,right=drive(m,2,()=>[15,-1.2]).roll
   assert.ok(left<-styleOf(m).roll*.5&&right>styleOf(m).roll*.5,m.id+' '+left+' '+right)
   assert.ok(drive(m,.4,t=>[t*20,0]).pitch>.02);assert.ok(drive(m,.4,t=>[16-t*20,0]).pitch<-.02)
 }
 assert.ok(SWAY.truck.pitch>SWAY.car.pitch,'a truck pitches more than a car')
 assert.equal(Math.abs(drive(vehicles[9],2,()=>[15,1.2]).roll),0,'a bike leans by itself')
})
test('it swings back a little after a bend, dips once on a landing, and comes to rest',()=>{
 let far=0,low=0,late=0
 drive(truck,6,t=>[15,t<2?1.2:0],{each:(s,t)=>{if(t>2)far=Math.max(far,s.roll);if(t>5)late=Math.max(late,Math.abs(s.roll))}})
 assert.ok(far>.003&&far<.03,'swings past the middle '+far);assert.ok(late<.02,'then stops '+late)
 drive(truck,3,t=>[15,0,t<.5?-6:0],{each:s=>{low=Math.min(low,s.heave)}})
 assert.ok(low<-.02&&low>=-SWAY.truck.heave*1.21,'sinks '+low)
 let up=0,sunk=false;drive(truck,3,t=>[15,0,t<.5?-6:0],{each:(s,t)=>{if(t<.5)return;sunk||=s.heave<-.02;if(sunk)up=Math.max(up,s.heave)}});assert.ok(up<.004,'and does not bounce back up '+up)
})
test('the wheels stay where they are on the road, and nothing goes past its limit',()=>{
 const w=new Vector3()
 for(const m of wheeled)drive(m,6,t=>[17,[1.6,-1.6,3,-3][Math.floor(t*2)%4],t%1<.1?-8:0],{each:(s,t,body,hang)=>{
   assert.ok(Math.abs(s.roll)<=styleOf(m).roll*1.3+1e-9&&Math.abs(s.pitch)<=styleOf(m).pitch*1.4+1e-9)
   m.corners.forEach(([x,z],i)=>{w.set(x,-s.lengths[i],z).applyQuaternion(s.q).add(s.p).sub(body.p).applyQuaternion(body.q.clone().invert());assert.ok(Math.abs(w.y+hang)<.035&&Math.hypot(w.x-x,w.z-z)<.06,m.id+' wheel '+i+' moved by '+[w.x-x,w.y+hang,w.z-z].map(v=>v.toFixed(3)))})
 }})
})
test('it feels the same at 30 and 175 frames a second, and a recovery does not shake it',()=>{
 const at=fps=>{const r=[];let k=0;drive(truck,3,t=>[15,t<1.5?1.2:-1.2],{fps,each:(s,t)=>{if(t>=k*.25){k++;r.push(s.roll)}}});return r}
 const a=at(30),b=at(175);// A frame at 30 a second is up to 33 ms later than one at 175.
 a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<.045,i+': '+v+' '+b[i]))
 const sway=createSway(truck),body={p:new Vector3(),q:new Quaternion(),v:new Vector3(0,0,-17)}
 sway.step(body,[.4,.4,.4,.4],1/60);body.p.set(30,0,4);body.v.set(0,0,0)
 const s=sway.step(body,[.4,.4,.4,.4],1/60);assert.ok(Math.abs(s.pitch)<.002&&Math.abs(s.heave)<.002)
})

test('in free roam it moves at speed, rests at a crawl and in the air, and stays inside its springs',()=>{
 const rocks=(x,z)=>.22*Math.sin(x*1.3)*Math.sin(z*1.1)+.12*Math.sin(z*2.3)
 // Drives the real physics and returns the most lean, and how far a wheel was drawn past its travel.
 const roam=(base,height,controls,low,lift)=>{
   const m=roamTune(tune(base,[])),c=new (driverOf(m))(height,m),sway=createSway(m);let lean=0,past=0
   for(let i=0;i<360;i++){
     for(let k=0;k<3;k++)c.step(...controls(i/60),false,low)
     if(lift){c.p.y=30;c.v.set(0,-3,-12)}
     const lengths=lift?m.corners.map(()=>m.droop):c.wheels.map(w=>w.length),s=sway.step(c,lengths,1/60,0,true)
     if(i>30)lean=Math.max(lean,Math.abs(s.roll),Math.abs(s.pitch))
     for(const l of s.lengths)past=Math.max(past,m.bump-l,l-m.droop)
   }
   return {lean,past}
 }
 for(const m of wheeled.filter(m=>m.body!=='heli'&&m.body!=='plane')){
   const bend=roam(m,()=>0,t=>[1,t>2?Math.sign(Math.sin(t*3)):0]),rough=roam(m,rocks,t=>[.8,Math.sin(t)*.5])
   assert.ok(bend.lean>.03,m.id+' leans '+bend.lean)
   for(const {past} of [bend,rough])assert.ok(past<.04,m.id+' wheel past its travel by '+past)
   if(!m.road&&!m.bike){const {lean}=roam(m,rocks,t=>[.8,Math.sin(t)*.5],true);assert.ok(lean<.015,m.id+' crawls with '+lean)}
   const {lean}=roam(m,()=>0,()=>[1,1],false,true);assert.ok(lean<.004,m.id+' in the air '+lean)
 }
})
