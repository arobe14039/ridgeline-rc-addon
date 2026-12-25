// Flight model for the RC plane. No renderer imports beyond vector math, so
// the tests fly the same code as the browser.
//
// Close to the ground the stick asks for a bank and climb angle and the plane
// levels itself. With enough height, pushing the stick all the way over asks
// for a rate instead: it keeps rolling or looping until the stick comes back.
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
const {abs,min,max,sin,cos,hypot,atan2,asin,exp,sign,PI}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
// Height of the axles' contact point below the origin, and half the span.
export const GEAR=.62,SPAN=1.62
export const flight={
 // Speeds in units a second: too slow to fly, able to lift off, lifts off by itself.
 stall:6.2,rotate:7.6,unstick:9.8,cruise:.4,thrust:13,drag:.0295,
 // Stick travel past `edge` becomes a flip or a spin above these heights.
 edge:.86,rollHeight:4.5,pushHeight:15,rollRate:5.4,loopRate:2.7,
 bank:1.2,climb:.68,turn:1.95
}
const AHEAD=.6
const Y=new V(0,1,0),fwd=new V(),up=new V(),right=new V(),axis=new V(),spin=new V(),dir=new V(),point=new V(),normal=new V()
const turnQ=new Q(),goal=new Q(),tilt=new Q()
const probes=[[0,0,-1.35],[0,.1,1.2],[-SPAN,.06,.05],[SPAN,.06,.05]]

function axes(s){
 fwd.set(0,0,-1).applyQuaternion(s.q);up.set(0,1,0).applyQuaternion(s.q);right.set(1,0,0).applyQuaternion(s.q)
}
// `zone` may add solids the height field cannot hold, such as a table top.
// Bridges and decks overhead are not ground. Anything the wheels could reach is.
const ground=(s,x,z,y=s.p.y)=>s.height(x,z,y-GEAR-1.5)
export function altitude(s){return s.p.y-GEAR-ground(s,s.p.x,s.p.z)}

export function park(s,{x,z,a,y}){
 s.yaw=a;s.q.setFromAxisAngle(Y,a)
 s.v.set(0,0,0);s.omega.set(0,0,0)
 const h=s.height(x,z,y??Infinity)
 s.p.set(x,h+GEAR,z)
 Object.assign(s,{air:false,wreck:0,crashed:false,pace:0,throttle:0,rotor:0,stickX:0,stickY:0,stunt:null,
   climbOut:false,rolled:0,looped:0,trick:null,guided:false,fuselage:0,steer:0})
}
// Put the plane straight into the air, for restarts at a ring.
export function launch(s,{x,y,z,a},speed=13){
 park(s,{x,z,a,y})
 s.p.set(x,y,z);s.air=true;s.rotor=.6;s.throttle=.4;s.pace=speed
 s.v.set(-sin(a)*speed,0,-cos(a)*speed)
}
export function crash(s){
 s.wreck=1.5;s.stunt=null;s.trick=null
 s.v.multiplyScalar(-.22);s.v.y=max(3.2,abs(s.v.y))
 s.omega.set(5.5,3,s.stickX>0?7:-7)
}
function groundNormal(s){
 const {x,z}=s.p,e=.55
 return normal.set(ground(s,x-e,z)-ground(s,x+e,z),2*e,ground(s,x,z-e)-ground(s,x,z+e)).normalize()
}
function rotate(s,w,dt){
 const angle=w.length()*dt
 if(angle>1e-7)s.q.premultiply(turnQ.setFromAxisAngle(axis.copy(w).normalize(),angle)).normalize()
}
function tumble(s,dt){
 s.wreck=max(0,s.wreck-dt);s.rotor*=exp(-dt*3);s.throttle=0
 s.v.y-=11*dt;s.p.addScaledVector(s.v,dt)
 rotate(s,s.omega,dt)
 const h=ground(s,s.p.x,s.p.z,s.p.y+1.5)+.34
 if(s.p.y<h){
   if(h-s.p.y<1.6)s.p.y=h
   s.v.y=abs(s.v.y)*.32;s.v.x*=.55;s.v.z*=.55;s.omega.multiplyScalar(.5)
 }
 if(!s.wreck)s.crashed=true
}

// Taxi, take-off run and landing roll.
function taxi(s,dt,gas,steering,pitch){
 const n=groundNormal(s)
 axes(s)
 const a=s.yaw
 const slope=-(n.x*-sin(a)+n.z*-cos(a))/n.y
 let u=s.pace
 s.throttle+=(max(0,gas)-s.throttle)*(1-exp(-dt*5))
 s.rotor+=(.22+.78*s.throttle-s.rotor)*(1-exp(-dt*4))
 u+=(6.4*s.throttle-.012*u*abs(u)-3*slope)*dt
 // Letting go coasts to a stop. Pulling back brakes, then backs up slowly.
 const hold=gas>0?0:(gas<0&&u>.05?8.5:gas<0?0:2.6)*dt
 u=u>0?max(0,u-hold):min(0,u+hold)
 if(gas<0&&u<=.05)u=max(-1.8,u+3*gas*dt)
 s.yaw+=steering*clamp(u/2.4,-1,1)*1.75/(1+abs(u)*.09)*dt
 const dx=-sin(s.yaw),dz=-cos(s.yaw)
 // A step taller than the wheels stops the nose. At speed it breaks the plane.
 const reach=sign(u||1)*1.3,ahead=ground(s,s.p.x+dx*reach,s.p.z+dz*reach,s.p.y+1.5)
 if(ahead>s.p.y-GEAR+.62){
   if(u>8.2){s.v.set(dx*u,1,dz*u);crash(s);return}
   s.pace=-.25*u;s.v.set(0,0,0);return
 }
 s.pace=u
 s.p.x+=dx*u*dt;s.p.z+=dz*u*dt
 const h=ground(s,s.p.x,s.p.z,s.p.y+.7)+GEAR
 s.v.set(dx*u,0,dz*u)
 const lift=u>flight.rotate&&pitch>.1||u>flight.unstick&&gas>=0
 if(lift||s.p.y-h>.45){
   s.air=true;s.climbOut=lift;s.stickX=s.stickY=0
   if(lift)s.v.y=.8
   return
 }
 s.v.y=(h-s.p.y)/dt*.2
 s.p.y+=(h-s.p.y)*(1-exp(-dt*28))
 // The nose comes up as the wing starts to carry.
 const rise=.13*smooth(u,5,flight.unstick)*(gas>=0?1:0)
 s.q.slerp(goal.setFromUnitVectors(Y,groundNormal(s)).multiply(turnQ.setFromAxisAngle(Y,s.yaw)).multiply(tilt.setFromAxisAngle(axis.set(1,0,0),rise)),1-exp(-dt*11))
}

// `zone` keeps the plane over the course: {x0,x1,z0,z1,ceiling}. Outside it
// the plane turns itself back. Returns nothing: events are read off `s`.
export function soar(s,dt,{gas=0,steering=0,pitch=0},zone){
 s.trick=null
 if(s.wreck>0){tumble(s,dt);return}
 if(!s.air){taxi(s,dt,gas,steering,pitch);if(!s.air)return}
 axes(s)
 const {v,p}=s
 let speed=v.length()
 const h=altitude(s)

 // ---- Stick ----------------------------------------------------------------
 const ease=1-exp(-dt*18)
 s.stickX+=(clamp(steering,-1,1)-s.stickX)*ease;s.stickY+=(clamp(pitch,-1,1)-s.stickY)*ease
 let sx=s.stickX,sy=s.stickY
 if(s.climbOut&&(abs(pitch)>.1||h>5))s.climbOut=false
 // Turn back at the edge of the course, whatever the stick says.
 let out=0
 if(zone){
   // Look ahead, so a fast plane has room for its wider turn.
   const x=p.x+v.x*AHEAD,z=p.z+v.z*AHEAD
   const wx=x<zone.x0?1:x>zone.x1?-1:0,wz=z<zone.z0?1:z>zone.z1?-1:0
   if((wx||wz)&&(v.x*wx+v.z*wz)<.55*speed*hypot(wx,wz)){
     const cx=(zone.x0+zone.x1)/2,cz=(zone.z0+zone.z1)/2
     let d=atan2(-(cx-p.x),-(cz-p.z))-atan2(-v.x,-v.z);d=atan2(sin(d),cos(d))
     // With the centre behind, turn the short way off the edge, then finish
     // the turn the way it started.
     if(abs(d)>2.2){
       const e=atan2(-wx,-wz)-atan2(-v.x,-v.z)
       d=(s.guided||(sin(e)<0?-1:1))*abs(d)
     }
     out=sign(d)||1;sx=clamp(d*1.4,-.84,.84);sy=clamp(sy,-.3,.84)
   }
 }
 s.guided=out
 const {edge}=flight
 // Start a stunt with height in hand, then let it finish.
 const full=x=>abs(x)>edge
 if(out)s.stunt=null
 else if(s.stunt){
   const roll=s.stunt.includes('roll')&&full(sx),loop=s.stunt.includes('loop')&&full(sy)
   const start=full(sx)&&h>flight.rollHeight?'roll':'',begin=full(sy)&&(sy>0?h>flight.rollHeight:h>flight.pushHeight)?'loop':''
   s.stunt=((roll||start?'roll':'')+(loop||begin?'loop':''))||null
   // Too low and pointing at the ground: stop playing and pull out.
   if(s.stunt&&h<2.2&&v.y<-2&&!(loop&&sy>0&&up.y>0))s.stunt=null
 }else{
   s.stunt=((full(sx)&&h>flight.rollHeight?'roll':'')+(full(sy)&&(sy>0?h>flight.rollHeight:h>flight.pushHeight)?'loop':''))||null
 }
 const rolling=s.stunt?.includes('roll'),looping=s.stunt?.includes('loop')

 // ---- Attitude -------------------------------------------------------------
 const pitchNow=asin(clamp(fwd.y,-1,1)),flat=hypot(right.y,up.y)
 const bank=atan2(right.y,up.y)
 const control=smooth(speed,2.5,9)
 let rollCmd,turnCmd=0,noseCmd=0
 if(rolling)rollCmd=sign(sx)*flight.rollRate
 else if(looping)rollCmd=sx/edge*3
 else rollCmd=clamp((clamp(sx/edge,-1,1)*flight.bank-bank)*7.5,-6,6)*smooth(flat,.05,.4)
 if(!rolling&&!looping)turnCmd=flight.turn*sin(bank)*cos(pitchNow)*(up.y>0?1:.3)/(1+max(0,speed-13)*.03)*(out?1.6:1)
 spin.copy(fwd).multiplyScalar(-rollCmd)
 if(looping)spin.addScaledVector(right,sign(sy)*flight.loopRate)
 else{
   // Nose-down authority shrinks near the ground, which rounds out a landing.
   let target=clamp(sy/edge,-1,1)*flight.climb
   if(s.climbOut)target=.24
   target=max(target,-.11-.6*smooth(h,1.5,11))
   if(zone&&p.y>zone.ceiling-6)target=min(target,(zone.ceiling-p.y)*.08)
   // Pull out early in a steep dive.
   if(v.y<0&&h+v.y*.75<1.2)target=max(target,.12*smooth(speed,flight.stall,11)-.06)
   const near=rolling?.35:1
   noseCmd=clamp((target-pitchNow)*4.2,-2.6,2.6)*near
   // Raise the nose toward the sky. Pointing straight up or down has no
   // horizon to hold, so use the wing instead.
   axis.crossVectors(fwd,Y)
   if(axis.lengthSq()>.04)axis.normalize();else axis.copy(right).multiplyScalar(up.y<0?-1:1)
   spin.addScaledVector(axis,noseCmd)
 }
 spin.y+=turnCmd
 // A stalled wing drops its nose until there is speed again.
 const lift=min(1,(speed/flight.stall)**2)
 s.omega.lerp(spin.multiplyScalar(.25+.75*control),1-exp(-dt*(rolling?13:14)))
 if(lift<1&&h>1.2){axis.crossVectors(fwd,Y);if(axis.lengthSq()>.01)s.omega.addScaledVector(axis.normalize(),-(1-lift)*5*dt)}
 rotate(s,s.omega,dt)
 axes(s)

 // ---- Forces ---------------------------------------------------------------
 const want=gas>0?flight.cruise+(1-flight.cruise)*gas:flight.cruise*(1+gas)
 s.throttle+=(want-s.throttle)*(1-exp(-dt*4))
 s.rotor=.35+.65*s.throttle
 dir.copy(v).divideScalar(speed||1)
 if(speed<.5)dir.copy(fwd)
 // The wing carries the plane along its nose and keeps most of its speed.
 const grip=1-exp(-dt*(1.2+6.3*control)),slip=1-clamp(dir.dot(fwd),-1,1)
 dir.lerp(fwd,grip).normalize()
 const flaps=gas<0&&!s.stunt?1-gas*1.5:1
 speed+=(flight.thrust*s.throttle-flight.drag*flaps*speed*speed-slip*speed*.9-5.2*dir.y)*dt
 // Enough push to carry any loop over the top.
 if(looping&&speed<9)speed+=(9-speed)*dt*4
 speed=clamp(speed,.5,30)
 v.copy(dir).multiplyScalar(speed)
 v.y-=(1-lift)*8.5*dt
 p.addScaledVector(v,dt)
 // Holding the brake lowers the flaps, so the plane settles onto a runway.
 if(gas<0&&!s.stunt)p.y+=gas*1.5*smooth(9-h,0,6)*dt
 if(zone){
   const pad=zone.pad??12
   p.x=clamp(p.x,zone.x0-pad,zone.x1+pad);p.z=clamp(p.z,zone.z0-pad,zone.z1+pad)
   if(p.y>zone.ceiling){p.y=zone.ceiling;v.y=min(0,v.y)}
 }
 if(up.y>.1&&hypot(fwd.x,fwd.z)>.25)s.yaw=atan2(-fwd.x,-fwd.z)
 s.pace=speed

 // ---- Tricks ---------------------------------------------------------------
 s.rolled=rolling?s.rolled-s.omega.dot(fwd)*dt:0
 s.looped=looping?s.looped+s.omega.dot(right)*dt:0
 if(abs(s.rolled)>=2*PI-.3){s.trick='roll';s.rolled-=sign(s.rolled)*2*PI}
 else if(abs(s.looped)>=2*PI-.35){s.trick='loop';s.looped-=sign(s.looped)*2*PI}

 // Fell off the edge of the world.
 if(p.y<-7){s.wreck=.01;return}
 // ---- Contact --------------------------------------------------------------
 const floor=ground(s,p.x,p.z),low=p.y-GEAR
 if(low<floor){
   const n=groundNormal(s),into=v.dot(n)
   if(up.dot(n)>.7&&n.y>.8&&floor-low<.75&&into>-6.5){
     s.air=false;s.stunt=null;s.touch=max(0,-into)
     s.yaw=atan2(-fwd.x,-fwd.z);s.pace=v.x*-sin(s.yaw)+v.z*-cos(s.yaw)
     s.omega.set(0,0,0);p.y=max(p.y,floor+GEAR-.25)
     return
   }
   if(floor-low>.12||up.dot(n)<=.7||into<=-6.5){crash(s);return}
 }
 for(const [x,y,z] of probes){
   point.set(x,y,z).applyQuaternion(s.q).add(p)
   const over=ground(s,point.x,point.z,point.y+GEAR+1.5-.3)-point.y
   if(zone?.solid?.(point.x,point.y,point.z)){crash(s);return}
   if(over<=0||over>6&&s.height(point.x,point.z,point.y-1.9)<point.y)continue
   // A wingtip brushing the ground levels out. Anything solid is a crash.
   if(over<.4&&low-floor<1.3&&up.y>.55){p.y+=over*.5;v.y=max(v.y,.4);continue}
   crash(s);return
 }
}
