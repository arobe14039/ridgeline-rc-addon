// Flight model for the RC plane. No renderer imports beyond vector math, so
// the tests fly the same code as the browser.
//
// The stick sets how fast the plane rolls and pitches, not an angle. Bank and
// let go, and it holds the bank and carves round; pull back to tighten the
// turn. With the stick centred it drifts back to level by itself.
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'
const {abs,min,max,sin,cos,hypot,atan2,asin,exp,sign,PI}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
// Height of the wheels' contact point below the origin, and half the span.
export const GEAR=.62,SPAN=1.62
// One table per plane, found by vehicle id.
export const flight={
 // Shape: wheels below and ahead of the origin, half span, nose-up angle while
 // parked on the tail, and the points that must not touch anything solid.
 gear:GEAR,axle:.4,span:SPAN,rest:.185,run:.13,
 probes:[[0,0,-1.35],[0,.1,1.2],[-SPAN,.06,.05],[SPAN,.06,.05]],
 // Speeds in units a second: too slow to fly, able to lift off, lifts off by itself.
 stall:6.2,rotate:7.6,unstick:9.8,cruise:.38,thrust:11.5,drag:.0295,
 // Radians a second at full stick, and heights below which it will not go over.
 rollRate:2.7,loopRate:1.9,rudder:.8,rollHeight:4.5,pushHeight:15,
 // Turn rate that comes free with a steep bank.
 turn:1.15,
 // Speed with full control, and the least speed carried over a loop.
 firm:9,carry:9
}
// A few grams of balsa: slow and floaty, off the ground at once, and it turns
// in its own length. Little power, so it cannot outrun the Swift.
export const balsa={...flight,
 gear:.88,axle:.8,span:1.69,rest:.36,run:.05,
 probes:[[0,-.14,-1.15],[0,.1,1.4],[-1.69,.2,.04],[1.69,.2,.04],[-1.65,.72,.06],[1.65,.72,.06]],
 stall:4.4,rotate:5.4,unstick:7,cruise:.42,thrust:9.4,drag:.044,
 rollRate:2.5,loopRate:2.15,rudder:1,turn:1.4,firm:7,carry:7
}
// One sheet of A4 and two tiny motors: the slowest of all, hangs in the air at a
// walking pace, and answers gently. It stands on two tall wheels and its tail.
export const paper={...flight,
 gear:1.275,axle:-.03,span:1.2,rest:.62,run:.06,
 probes:[[0,.3,-1.22],[0,-.08,1.55],[-1.18,.45,.9],[1.18,.45,.9]],
 stall:3.5,rotate:5,unstick:6.8,cruise:.46,thrust:7.6,drag:.047,
 rollRate:2.3,loopRate:2.1,rudder:1.1,turn:1.5,firm:5.8,carry:6
}
const planes={'balsa-biplane':balsa,'paper-plane':paper}
// A race brings its own table, so both planes are worth picking.
export const flightOf=model=>model?.flight??planes[model?.id]??flight
const AHEAD=.6
// Small stick movements are fine adjustments, the last third is the hard roll.
export const curve=x=>.4*x+.6*x*x*x
const Y=new V(0,1,0),fwd=new V(),up=new V(),right=new V(),axis=new V(),spin=new V(),dir=new V(),point=new V(),normal=new V()
const turnQ=new Q(),goal=new Q(),tilt=new Q()

function axes(s){
 fwd.set(0,0,-1).applyQuaternion(s.q);up.set(0,1,0).applyQuaternion(s.q);right.set(1,0,0).applyQuaternion(s.q)
}
// `zone` may add solids the height field cannot hold, such as a table top.
// Bridges and decks overhead are not ground. Anything the wheels could reach is.
// `at` is the height of the part being checked: a raised road is open below it.
const ground=(s,x,z,y=s.p.y,at=s.p.y)=>{const level=y-flightOf(s.model).gear-1.5;return s.height(x,z,level,at-level)}
export function altitude(s){return s.p.y-flightOf(s.model).gear-ground(s,s.p.x,s.p.z)}

// Height of the origin while the wheels are down and the nose is up by `tilt`.
const stance=({gear,axle},tilt)=>gear*cos(tilt)-axle*sin(tilt)
export function park(s,{x,z,a,y}){
 const flight=flightOf(s.model)
 s.yaw=a;s.q.setFromAxisAngle(Y,a).multiply(tilt.setFromAxisAngle(axis.set(1,0,0),flight.rest))
 s.v.set(0,0,0);s.omega.set(0,0,0)
 const h=s.height(x,z,y??Infinity)
 s.p.set(x,h+stance(flight,flight.rest),z)
 Object.assign(s,{air:false,wreck:0,crashed:false,pace:0,throttle:0,rotor:0,stickX:0,stickY:0,stunt:null,rudder:0,
   climbOut:false,over:false,rolled:0,looped:0,trick:null,guided:false,rush:0,fuselage:0,steer:0})
}
// Put the plane straight into the air, for restarts at a ring.
export function launch(s,{x,y,z,a},speed=13){
 park(s,{x,z,a,y})
 s.q.setFromAxisAngle(Y,a);s.p.set(x,y,z);s.air=true;s.rotor=.6;s.throttle=.4;s.pace=speed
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
 const flight=flightOf(s.model),GEAR=flight.gear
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
 // Sits on its tail, lifts it as it rolls, then raises the nose as the wing
 // starts to carry. The plane tips about its wheels, ahead of the centre.
 const rise=flight.rest*(1-smooth(u,2.2,5.5))+flight.run*smooth(u,5.5,flight.unstick)*(gas>=0?1:0)
 const h=ground(s,s.p.x,s.p.z,s.p.y+.7)+stance(flight,rise)
 s.v.set(dx*u,0,dz*u)
 const lift=u>flight.rotate&&pitch>.1||u>flight.unstick&&gas>=0
 if(lift||s.p.y-h>.45){
   s.air=true;s.climbOut=lift;s.stickX=s.stickY=0
   if(lift)s.v.y=.8
   return
 }
 s.v.y=(h-s.p.y)/dt*.2
 s.p.y+=(h-s.p.y)*(1-exp(-dt*28))
 s.q.slerp(goal.setFromUnitVectors(Y,groundNormal(s)).multiply(turnQ.setFromAxisAngle(Y,s.yaw)).multiply(tilt.setFromAxisAngle(axis.set(1,0,0),rise)),1-exp(-dt*11))
}

// `zone` keeps the plane over the course: {x0,x1,z0,z1,ceiling}. Outside it
// the plane turns itself back. Returns nothing: events are read off `s`.
export function soar(s,dt,{gas=0,steering=0,pitch=0,rudder=0},zone){
 s.trick=null
 // Some courses have a second room behind a door.
 if(zone?.at)zone=zone.at(s.p,s.v)
 if(s.wreck>0){tumble(s,dt);return}
 if(!s.air){taxi(s,dt,gas,clamp(steering+rudder,-1,1),pitch);if(!s.air)return}
 axes(s)
 const {v,p}=s,flight=flightOf(s.model),GEAR=flight.gear
 let speed=v.length()
 const h=altitude(s)

 // ---- Stick ----------------------------------------------------------------
 const ease=1-exp(-dt*12)
 s.stickX+=(clamp(steering,-1,1)-s.stickX)*ease;s.stickY+=(clamp(pitch,-1,1)-s.stickY)*ease;s.rudder+=(clamp(rudder,-1,1)-s.rudder)*ease
 let sx=s.stickX,sy=s.stickY
 if(s.climbOut&&(abs(pitch)>.1||h>5))s.climbOut=false
 // Turn back at the edge of the course, whatever the stick says.
 let out=0,wanted=0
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
     out=sign(d)||1;wanted=clamp(d*1.6,-1.15,1.15)
   }
 }
 s.guided=out

 // ---- Attitude -------------------------------------------------------------
 const pitchNow=asin(clamp(fwd.y,-1,1)),flat=hypot(right.y,up.y)
 const bank=atan2(right.y,up.y),steep=sin(bank)
 const control=smooth(speed,2.5,flight.firm)
 const near=1-smooth(h,2,9)
 // Hands off, the wings come level: slowly up high, sooner near a runway.
 // Pulling back keeps the bank, so a turn holds itself.
 const idle=(1-smooth(abs(sx),.04,.3))*(1-smooth(abs(sy),.1,.4))*smooth(flat,.1,.5)
 let rollCmd=curve(sx)*flight.rollRate+idle*clamp((s.rudder*.35-bank)*(.38+1.45*near),-1.3,1.3)
 // A hard pull with the wings nearly level is a loop: square them up for it.
 rollCmd-=smooth(sy,.6,.95)*(1-smooth(abs(sx),.04,.3))*(1-smooth(abs(bank),.35,.65))*bank*3
 // No knife edge just above the ground, but a roll that has started may finish.
 if(h<flight.rollHeight&&abs(bank)<1.5){
   const most=.5+.5*smooth(h,.5,flight.rollHeight)
   if(abs(bank)>most)rollCmd=sign(bank)*min(sign(bank)*rollCmd,(most-abs(bank))*4)
 }
 let turnCmd=flight.turn*steep*cos(pitchNow)*(up.y>0?1:.3)
 let pull=curve(sy)*flight.loopRate
 if(out){
   rollCmd=clamp((wanted-bank)*5,-4,4)
   turnCmd=3.1*steep*cos(pitchNow)*(up.y>0?1:.3)/(1+max(0,speed-13)*.03)
   pull=0
 }
 // The horizon the nose drifts back to. In a banked pull it keeps the turn flat.
 const quiet=out?1:1-smooth(abs(sy),.05,.4)
 let nose=(s.climbOut?.24:0)-pitchNow
 nose=clamp(nose*(s.climbOut||out?3:1.1+.7*near),-1.2,1.2)*quiet+(1-quiet)*clamp(-pitchNow*1.3,-1,1)*steep*steep
 const free=idle>.5
 nose*=up.y>.2||free?1:.3
 if(up.y>.2||free){
   // Too low to go over the top, or to point at the ground.
   if(h<flight.rollHeight&&pitchNow>.8)pull=min(pull,0)
   const least=h>flight.pushHeight?-PI:-.11-.75*smooth(h,1.5,flight.pushHeight)
   if(pitchNow<least+.2)pull=max(pull,-max(0,pitchNow-least)*6)
   if(pitchNow<least)nose=max(nose,(least-pitchNow)*4)
   // Pull out early in a steep dive.
   if(v.y<0&&h+v.y*(up.y>.2?.85:1.3)<1.2){
     const safe=.12*smooth(speed,flight.stall,11)-.06
     if(pitchNow<safe){nose=max(nose,min(2.8,(safe-pitchNow)*5));pull=max(pull,0)}
   }
 }
 if(zone&&p.y>zone.ceiling-6&&up.y>0){
   const most=(zone.ceiling-p.y)*.08
   if(pitchNow>most){nose=min(nose,(most-pitchNow)*4);pull=min(pull,0)}
 }
 // Going over: used by the camera, the trick names and the flaps.
 const looping=!out&&abs(sy)>.45,rolling=!out&&abs(sx)>.45
 s.stunt=out?null:abs(fwd.y)>.85||up.y<.1&&s.stunt==='loop'?'loop':up.y<.1?'roll':null
 spin.copy(fwd).multiplyScalar(-rollCmd).addScaledVector(right,pull).addScaledVector(up,out?0:s.rudder*flight.rudder)
 // Raise the nose toward the sky. Pointing straight up or down has no
 // horizon to hold, so use the wing instead.
 axis.crossVectors(fwd,Y)
 if(axis.lengthSq()>.04)axis.normalize();else axis.copy(right).multiplyScalar(up.y<0?-1:1)
 spin.addScaledVector(axis,nose)
 spin.y+=turnCmd
 // A stalled wing drops its nose until there is speed again.
 const lift=min(1,(speed/flight.stall)**2)
 s.omega.lerp(spin.multiplyScalar(.25+.75*control),1-exp(-dt*(out?12:9)))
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
 // `rush` is extra push from boost hoops and slipstreams, in races and trials.
 speed+=(flight.thrust*(s.throttle+(s.rush||0))-flight.drag*flaps*speed*speed-slip*speed*.9-5.2*dir.y)*dt
 // Enough push to carry any loop over the top.
 if(s.stunt==='loop'&&speed<flight.carry)speed+=(flight.carry-speed)*dt*4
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
 // A loop goes over the top. A hard level turn does not count.
 s.over=looping&&(s.over||up.y<-.6)
 s.looped=looping?s.looped+s.omega.dot(right)*dt:0
 if(abs(s.rolled)>=2*PI-.3){s.trick='roll';s.rolled-=sign(s.rolled)*2*PI}
 else if(s.over&&up.y>.8&&abs(s.looped)>=2*PI-.6){s.trick='loop';s.looped=0;s.over=false}

 // Fell off the edge of the world.
 if(p.y<(zone?.low??-7)){s.wreck=.01;return}
 // ---- Contact --------------------------------------------------------------
 const floor=ground(s,p.x,p.z),low=p.y-GEAR+flight.axle*min(0,fwd.y)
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
 for(const [x,y,z] of flight.probes){
   point.set(x,y,z).applyQuaternion(s.q).add(p)
   const over=ground(s,point.x,point.z,point.y+GEAR+1.5-.3,point.y)-point.y
   if(zone?.solid?.(point.x,point.y,point.z)){crash(s);return}
   if(over<=0||over>6&&s.height(point.x,point.z,point.y-1.9,1.9)<point.y)continue
   // A wingtip brushing the ground levels out. Anything solid is a crash.
   if(over<.4&&low-floor<1.3&&up.y>.55){p.y+=over*.5;v.y=max(v.y,.4);continue}
   crash(s);return
 }
}
