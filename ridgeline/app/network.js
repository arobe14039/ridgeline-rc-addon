// Other players' cars, a little ahead of the news about them. Prediction runs at
// the same fixed rate as contact resolution. Keep residual error separate from
// velocity so it never becomes extra collision energy.
import {Vector3,Quaternion} from './node_modules/three/build/three.module.js'
import {CLOCK} from './clock.js'
const {min,max,atan2,sin,cos,exp,hypot}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
// How long a car is trusted to go on as it did, and when it has stopped.
const TRUST=.35,GONE=.9
// How fast an error is taken back, per second, and the most units a second for
// that. How fast the bend a car was in is forgotten.
const EASE=10,GLIDE=24,FADE=3
const up=new Vector3(0,1,0),turned=new Quaternion()
// How fast the way a car goes turns, from its last two reports. A car that spins
// goes straight on, so its own turning says little.
function bending(old,next){
 const dt=((next.stamp-old.stamp)%CLOCK+CLOCK)%CLOCK/1000
 if(!(dt>.01&&dt<.3))return old.turn??0
 const a=old.heard??old.v,b=next.v
 // A crash is no bend.
 if(old.guard>0||hypot(a.x,a.z)<2||hypot(b.x,b.z)<2||a.x*b.x+a.z*b.z<0)return 0
 const turn=atan2(a.z*b.x-a.x*b.z,a.x*b.x+a.z*b.z)/dt
 return next.turn=clamp((old.turn??0)*.5+turn*.5,-2.2,2.2)
}
// Where it will be `t` seconds on, on a bend that straightens out.
function carry(p,v,car,t){
 for(let left=t;left>1e-6;){
   const dt=min(.05,left);left-=dt
   follow(v,car,dt)
   p.x+=v.x*dt;p.z+=v.z*dt
 }
 p.y+=v.y*min(t,.15)
}
function follow(v,car,dt){
 if(!car.bend)return
 car.bend*=exp(-dt*FADE)
 const angle=car.bend*dt,s=sin(angle),c=cos(angle),x=v.x
 v.x=x*c+v.z*s;v.z=v.z*c-x*s
}
export function reconcile(old,next,lead,record){
 const snap=!old||old.epoch!==next.epoch||old.parked!==next.parked||
   old.age>1.2||old.p.distanceToSquared(next.p)>100
 next.residual=old?.residual??next.p.clone()
 next.residual.setScalar(0)
 next.guard=0
 next.touch=old?.touch??0;next.firm=!!old?.firm
 next.bend=0
 if(next.parked)next.v.setScalar(0)
 if(snap)return next
 if(!next.parked){
   next.bend=bending(old,next)
   next.heard=next.v.clone()
   const ahead=min(.5,lead)
   carry(next.p,next.v,next,ahead)
   turned.setFromAxisAngle(up,next.omega.y*min(.15,ahead))
   next.q.premultiply(turned);next.yaw+=next.omega.y*min(.15,ahead)
 }
 next.residual.subVectors(next.p,old.p)
 const error=next.residual.length()
 // A delayed pre-impact snapshot must not undo an impulse we just solved.
 if(old.guard>0&&!next.parked){
   next.guard=old.guard
   const stale=old.guard>.025&&next.v.distanceToSquared(old.v)>1
   next.v.lerp(old.v,stale?1:.55)
   next.residual.multiplyScalar(stale?0:.5)
 }
 record?.(error,old.guard>0,next.residual.length())
 next.targetQ=next.q
 next.q=old.q
 next.targetYaw=next.yaw
 next.yaw=old.yaw
 next.p.copy(old.p)
 return next
}
export function advancePeer(peer,dt){
 peer.age+=dt
 peer.guard=max(0,peer.guard-dt)
 peer.touch=max(0,(peer.touch??0)-dt)
 // Still against each other when the news about the impact is in: from then on the
 // other driver decides where that car is, and this one gives way.
 peer.firm=peer.touch>0&&!peer.guard
 if(peer.age<GONE&&!peer.parked){
   follow(peer.v,peer,dt)
   // Without news for a while it rolls out, on a straighter line.
   if(peer.age>TRUST){const slow=exp(-dt*3);peer.v.multiplyScalar(slow);peer.omega.y*=slow}
   if(peer.age>.15)peer.v.y*=exp(-dt*12)
   peer.p.addScaledVector(peer.v,dt)
 }
 else {peer.parked=true;peer.v.setScalar(0);peer.omega.y=0}
 const alpha=1-exp(-dt*25),ease=1-exp(-dt*EASE)
 if(peer.targetQ){
   peer.q.slerp(peer.targetQ,alpha)
   const turn=peer.targetYaw-peer.yaw
   peer.yaw+=atan2(sin(turn),cos(turn))*alpha
 }
 // Far off, it glides back at a steady pace instead of darting there.
 const share=min(ease,GLIDE*dt/(peer.residual.length()+1e-9))
 peer.p.addScaledVector(peer.residual,share)
 peer.residual.multiplyScalar(1-share)
}
// The front wheels, springs and turning wheels of another car, between the news
// about them. News comes 30 times a second and a frame up to 240 times.
const STEER=16,SPRING=26
export function easeParts(rig,dt){
 const {body}=rig,four=body.length>=45,spins=four?body.slice(41,45):Array(4).fill(body[6])
 let w=rig.parts
 if(!w||!rig.ready)return rig.parts={body,news:spins,steer:body[5],spins:spins.slice(),rates:[0,0,0,0],lengths:body.slice(7,11)}
 if(w.body!==body){
   const gap=((body[47]-w.body[47])%CLOCK+CLOCK)%CLOCK/1000,time=gap>=0?gap:.033
   // A wheel turns less than half way round between two reports.
   if(time>.01&&time<.2)spins.forEach((s,i)=>{const turn=s-w.news[i];w.rates[i]=atan2(sin(turn),cos(turn))/time})
   w.body=body;w.news=spins
 }
 const slow=rig.proxy.parked?0:rig.proxy.age>TRUST?exp(-dt*3):1,near=1-exp(-dt*STEER),sink=1-exp(-dt*SPRING)
 w.steer+=(body[5]-w.steer)*near
 for(let i=0;i<4;i++){w.rates[i]*=slow;w.spins[i]=(w.spins[i]+w.rates[i]*dt)%(2*Math.PI);w.lengths[i]+=(body[7+i]-w.lengths[i])*sink}
 return w
}
// This car just touched it. Only a new impact is worked out here for as long as the
// other driver cannot have seen it. Otherwise both would push the other away on
// their own screens and drive through each other.
export function touched(peer,lead){
 if(!peer.touch&&!peer.guard)peer.guard=lead+.04
 peer.touch=max(peer.guard,.25)
}
// Nobody gets in the way of a trial run: while either driver is in one (`run`), the
// two drive through each other. Afterwards they stay that way until they have parted,
// so that nobody is thrown out of a car they happen to stand in.
const PART=4.2
export function passing(rig,run,p){
 if(run)rig.through=true
 else if(rig.through&&!(rig.proxy?.p.distanceToSquared(p)<PART*PART))rig.through=false
 return !!rig.through
}
export function corrections(){
 const rows=[]
 return {
   record(error,contact,applied){rows.push([+error.toFixed(4),+contact,+applied.toFixed(4)]);if(rows.length>1800)rows.shift()},
   report(){
     const sorted=rows.map(r=>r[0]).sort((a,b)=>a-b)
     const applied=rows.map(r=>r[2]).sort((a,b)=>a-b)
     return {appliedP95Meters:applied[Math.ceil(rows.length*.95)-1]??0,samples:rows.length,p95Meters:sorted[Math.ceil(rows.length*.95)-1]??0,
       maxMeters:sorted.at(-1)??0,contactSamples:rows.filter(r=>r[1]).length}
   },
   reset(){rows.length=0}
 }
}
