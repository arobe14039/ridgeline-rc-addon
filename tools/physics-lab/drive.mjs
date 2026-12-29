// Drives a vehicle of the browser game through one test and records it. The step is the
// one of game.js in free roam: the vehicle, then posts and walls, then other cars, then
// loose objects at 90 Hz.
import {Crawler,STEP,collideRigs,supportOnRigs} from '../../ridgeline/app/physics.js'
import {driverOf} from '../../ridgeline/app/motorbike.js'
import {vehicles} from '../../ridgeline/app/models.js'
import {tune,roamTune,isTruck} from '../../ridgeline/app/tuning.js'
import {soar,park,flightOf} from '../../ridgeline/app/wings.js'
import {fly} from '../../ridgeline/app/flight.js'
import {createChassis} from '../../ridgeline/app/jolt.js'
import {createDebris} from '../../ridgeline/app/debris.js'
import {noseOf,tailOf} from '../../ridgeline/app/tuning.js'
import {Vector3 as V,Quaternion as Q} from '../../ridgeline/app/node_modules/three/build/three.module.js'
import {base,RATE} from './signals.mjs'
const {hypot,atan2,sin,cos,abs,max,min}=Math,clamp=(x,l,h)=>max(l,min(h,x))
export const fleet=vehicles.filter(m=>!m.retired).map(m=>m.id)
export const modelOf=id=>{const m=vehicles.find(m=>m.id===id&&!m.retired);if(!m)throw Error('No vehicle '+id);return roamTune(tune(m,[]))}
export const kindOf=m=>m.body==='heli'?'heli':m.body==='plane'?'plane':'land'
// Words a test may use in `for`.
export const kindsOf=m=>{const k=kindOf(m);return k!=='land'?[k]:['land',m.bike?'bike':'fourwheel',isTruck(m)?'truck':m.road?'road':'atv',...m.wheelie||m.bike?['wheelie']:[]]}
export const fits=(test,m)=>(test.for??['land']).some(k=>kindsOf(m).includes(k)||k===m.id)
export {STEP}

// Input over time. Keys are [t, gas, steer, brake, pitchStick, rollStick]; each holds until
// the next, or with `between:"line"` they are joined by straight lines.
const keyed=({keys=[[0,0,0,0,0,0]],between='hold'},t)=>{
 let i=keys.findLastIndex(k=>k[0]<=t+1e-9);if(i<0)i=0
 const a=keys[i],b=keys[i+1],k=between==='line'&&b?(t-a[0])/(b[0]-a[0]):0
 return [1,2,3,4,5].map(j=>(a[j]??0)+((b?.[j]??0)-(a[j]??0))*k)
}
// The two small drivers. DRIVERS in tests.json states the same rules in words.
function pilot(drive,rig,start,memory,t,aloft){
 const out=keyed(drive,t),s=sin(rig.yaw),c=cos(rig.yaw)
 if(drive.speed!==undefined&&t<(drive.hold??Infinity)){
   const e=drive.speed-(-rig.v.x*s-rig.v.z*c)
   memory.sum=clamp((memory.sum??0)+.6*e*STEP,0,1)
   out[0]=clamp(.6*e+memory.sum,.02,1)
 }
 // Up to the banked turn, round it to the left and out again: {x, z, r} is its middle line.
 const o=drive.circle,heads=want=>atan2(sin(rig.yaw-want),cos(rig.yaw-want))
 if(o&&rig.p.z<o.z){
   const dx=rig.p.x-o.x,dz=rig.p.z-o.z
   out[1]=clamp(atan2(rig.model.wheelbase,o.r)/rig.model.drive.lock+.3*(hypot(dx,dz)-o.r)-1.5*heads(atan2(-dz,dx)),-1,1)
 }else if(o&&rig.p.x<o.x)out[1]=clamp(-.12*(rig.p.x-o.x+o.r)-1.5*heads(Math.PI),-1,1)
 else if(drive.line){
   const dx=rig.p.x-start.x,dz=rig.p.z-start.z,a=start.yaw,left=-dx*cos(a)+dz*sin(a),turned=atan2(sin(rig.yaw-a),cos(rig.yaw-a))
   out[1]=aloft?0:clamp(-.12*left-1.5*turned,-1,1)
 }
 return out
}
const Y=new V(0,1,0)
function place(rig,at,start,kind){
 // `along` metres ahead of the station's start, `left` of it, `turn` radians to the left.
 // It moves where its nose points, or `way` radians to the left of the station's heading.
 const a=at.yaw+(start.turn??0),x=at.x-sin(at.yaw)*(start.along??0)-cos(at.yaw)*(start.left??0),z=at.z-cos(at.yaw)*(start.along??0)+sin(at.yaw)*(start.left??0)
 const lift=start.lift??0,speed=start.speed??0,free=lift||start.roll||start.pitch
 if(kind==='plane'){
   park(rig,{x,z,a,y:at.y+1.5})
   if(lift){rig.air=true;rig.p.y+=lift;rig.q.setFromAxisAngle(Y,a);rig.rotor=.6;rig.throttle=flightOf(rig.model).cruise;rig.pace=speed;rig.v.set(-sin(a)*speed,-(start.fall??0),-cos(a)*speed)}
   return
 }
 if(kind==='heli'){
   rig.yaw=a;rig.q.setFromAxisAngle(Y,a);rig.p.set(x,rig.height(x,z,at.y+1.5)+.85+lift,z);rig.v.set(0,0,0);rig.omega.set(0,0,0);rig.rotor=lift?1:.6
   return
 }
 rig.placing=at.y+1.5
 rig.reset(x,z,a)
 rig.placing=undefined
 if(free){
   rig.p.y+=lift
   const right=new V(1,0,0).applyQuaternion(rig.q),nose=new V(0,0,-1).applyQuaternion(rig.q)
   rig.q.premultiply(new Q().setFromAxisAngle(right,start.pitch??0)).premultiply(new Q().setFromAxisAngle(nose,-(start.roll??0)))
   for(const w of rig.wheels){w.load=0;w.length=rig.model.droop;w.hubSpeed=0}
 }
 if(speed){
   const way=at.yaw+(start.way??start.turn??0)
   rig.v.set(-sin(way)*speed,0,-cos(way)*speed);const f=speed*cos(way-a);rig.drive=f
   for(const w of rig.wheels)w.speed=f
 }
}
function makeRig(model,world,kind){
 const rig=kind==='land'?null:{model,p:new V(),q:new Q(),v:new V(),omega:new V(),yaw:0,wheels:[],steer:0}
 // Before a vehicle stands somewhere, a layered course needs to know which floor is meant.
 const height=(x,z,y,head)=>world.height(x,z,y??made?.placing??made?.p?.y??world.startY??1.5,head)
 Object.assign(height,{grip:world.height.grip,roof:world.height.roof,flow:world.height.flow})
 let made=null
 if(rig){rig.height=height;return made=rig}
 made=Object.create(driverOf(model).prototype)
 made.placing=world.startY??1.5
 // The constructor of Crawler, without a first stop at 0, 0.
 made.diffs=model.road?[1,0]:[0,0];made.model=model;made.height=height
 return made
}
let spare
const row=(t,rig,input,hit)=>{
 const w=rig.wheels,at=k=>[0,1,2,3].map(i=>w[i]?w[i][k]??0:0)
 return [t,...input,rig.p.x,rig.p.y,rig.p.z,rig.q.x,rig.q.y,rig.q.z,rig.q.w,rig.v.x,rig.v.y,rig.v.z,rig.omega.x,rig.omega.y,rig.omega.z,rig.steer??0,...at('length'),...rig.air===undefined?at('load'):[0,1,2,3].map(()=>rig.air?0:1),...at('speed'),hit].map(n=>+(+n).toFixed(5))
}
const thing=(t,o)=>row(t,{p:o.p,q:o.q,v:o.v,omega:{x:0,y:0,z:0},wheels:[],steer:0},[0,0,0,0,0],0)
// `shift` moves the start a little, for the tolerances: {left, turn, gas}.
export async function run(test,id,world,shift={}){
 const model=modelOf(id),kind=kindOf(model),station=world.stations[test.station]
 if(!station)throw Error('No station '+test.station)
 const at={yaw:0,y:0,...station}
 world.startY=at.y+1.5
 const rig=makeRig(model,world,kind),start={...test.start}
 start.left=(start.left??0)+(shift.left??0);start.turn=(start.turn??0)+(shift.turn??0)
 if(start.way!==undefined)start.way+=shift.turn??0
 if(start.lift)start.lift+=shift.lift??0
 if(start.speed)start.speed*=shift.speed??1
 const heading=at.yaw+(test.prepare?0:shift.turn??0)
 place(rig,at,start,kind)
 let other=null
 if(test.other){
   spare??=await createChassis()
   const m=modelOf(test.other.vehicle==='same'?id:test.other.vehicle)
   other=makeRig(m,world,'land');const step=other.step;other.step=function(g,s,b,l){return step.call(this,g,s,b,l,spare)}
   place(other,at,test.other.start??{},'land')
 }
 let debris=null
 const loose=world.loose?.(test.station)??[]
 if(loose.length)debris=await createDebris(loose.map(spec=>({spec})),{ground:(x,z)=>world.height(x,z,at.y+1.5),posts:world.posts??[],slabs:world.slabs??[]})
 const origin={x:rig.p.x,z:rig.p.z,yaw:at.yaw},otherOrigin=other&&{x:other.p.x,z:other.p.z,yaw:other.yaw}
 let ticks=0,hard=0
 // The course a plane is kept over, in metres from the station's start. Stations head along an axis.
 let zone
 if(test.zone){
   const {behind,ahead,side,ceiling}=test.zone,s=sin(at.yaw),c=cos(at.yaw),xs=[],zs=[]
   for(const a of [-behind,ahead])for(const l of [-side,side]){xs.push(at.x-s*a-c*l);zs.push(at.z-c*a+s*l)}
   zone={x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),ceiling:at.y+ceiling}
 }
 const step=(drive,memory,t)=>{
   const input=pilot(drive,rig,origin,memory,t,kind==='land'&&!rig.wheels.some(w=>w.load>0))
   input[0]*=shift.gas??1
   // In the game the steering stick also tilts a car in the air.
   if(kind==='land')input[4]=input[1]
   const [gas,steer,brake,pitch,roll]=input
   if(kind==='plane'){if(!rig.crashed)soar(rig,STEP,{gas,steering:steer,pitch,rudder:roll},zone);else{rig.v.set(0,0,0);rig.omega.set(0,0,0)}}
   else if(kind==='heli')fly(rig,STEP,gas,steer,pitch,roll,false)
   else{
     if(other)supportOnRigs(rig,[{proxy:other}])
     rig.step(gas,steer,brake>.5,!!test.low,undefined,pitch,roll)
   }
   const hit=max(world.bump?.(rig)??0,rig.touch??0);rig.touch=0
   hard=max(hard,hit)
   if(other){
     other.memory??={}
     supportOnRigs(other,[{proxy:rig}])
     const o=pilot(test.other.drive??{},other,otherOrigin,other.memory,t,false)
     other.step(o[0],o[1],o[2]>.5,!!test.low);world.bump?.(other)
     if(kind==='land')collideRigs(rig,other,1,false)
   }
   if(debris&&++ticks%2===0)hard=max(hard,debris.update(STEP*2,[{id:'self',own:true,model:rig.model,p:rig.p,q:rig.q,yaw:rig.yaw,v:rig.v,omega:rig.omega}]))
   if(!Number.isFinite(rig.p.x+rig.p.y+rig.p.z+rig.v.x+rig.q.x))throw Error('not a number')
   return input
 }
 // What happens before the clock starts. Each part ends at its first `until`.
 let reached=true
 const memory={}
 for(const part of test.prepare??[]){
   const {until}=part,most=until.seconds??part.atMost??20
   let done=false
   for(let i=0;i<most/STEP&&!done;i++){
     step(part.drive,memory,i*STEP)
     const f=-rig.v.x*sin(rig.yaw)-rig.v.z*cos(rig.yaw),d=-(rig.p.x-at.x)*sin(at.yaw)-(rig.p.z-at.z)*cos(at.yaw)
     done=until.speed!==undefined&&f>=until.speed||until.along!==undefined&&d>=until.along
   }
   if(!done&&until.seconds===undefined)reached=false
 }
 const every=Math.round(1/(RATE*STEP)),rows=[],others=[]
 hard=0
 const objects=debris?.items??[]
 let input=pilot(test.drive,rig,origin,memory,0,false)
 rows.push(row(0,rig,input,0))
 if(other)others.push(row(0,other,[0,0,0,0,0],0));else if(objects.length)others.push(thing(0,objects[test.object??0]))
 for(let i=0;i<Math.round(test.seconds/STEP);i++){
   input=step(test.drive,memory,i*STEP)
   if((i+1)%every===0){
     rows.push(row((i+1)*STEP,rig,input,hard));hard=0
     if(other)others.push(row((i+1)*STEP,other,[0,0,0,0,0],0));else if(objects.length)others.push(thing((i+1)*STEP,objects[test.object??0]))
   }
 }
 debris?.dispose()
 return {reached,heading,floor:at.y,columns:base,rows,...others.length&&{other:{heading:other?otherOrigin.yaw:at.yaw,floor:at.y,columns:base,rows:others}}}
}
