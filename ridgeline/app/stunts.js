// The loop cannot be a height field, so a car that enters it rides a rail:
// gravity, drive and the track reaction decide whether it makes it round.
import {Vector3 as V,Quaternion as Q,Matrix4} from './node_modules/three/build/three.module.js'
import {loop} from './playroom.js'
const {sin,cos,PI,abs,max,min,hypot}=Math
const G=9.81
const basis=new Matrix4(),target=new Q(),X=new V(),Y=new V(),Z=new V()
export function createStunts(){
 let ride=null,cooldown=0
 function release(sim,ux,uy,uz,speed){
   sim.v.set(ux,uy,uz).multiplyScalar(speed)
   sim.omega.set(0,0,0)
   sim.drive=speed*ride.facing
   ride=null;cooldown=.5
 }
 // Returns true while the rail owns the car. Call once per physics step.
 function step(sim,gas,dt){
   const {p,v}=sim
   if(!ride){
     cooldown=max(0,cooldown-dt)
     if(cooldown||abs(p.x-loop.x)>.5||p.y>loop.y+1.3||p.y<loop.y)return false
     const up=Y.set(0,1,0).applyQuaternion(sim.q).y
     const enter=abs(p.z-loop.z)<2.3&&v.x>2,back=abs(p.z-loop.z-loop.shift)<2.3&&v.x< -2
     if(up<.8||!enter&&!back)return false
     const height=min(.9,max(.25,p.y-loop.y))
     ride={phi:back?2*PI:0,u:v.x,lat:p.z-loop.z-(back?loop.shift:0),height,
       facing:Math.sign(-sin(sim.yaw))||1,yaw:sim.yaw,age:0}
   }
   const r=loop.radius-ride.height
   const lean=loop.shift*(1-cos(ride.phi))/(2*PI*r),scale=hypot(1,lean)
   const tx=cos(ride.phi)/scale,ty=sin(ride.phi)/scale,tz=lean/scale
   const drive=sim.model.drive
   const wanted=gas*ride.facing
   let pull=0
   if(wanted&&abs(ride.u)<drive.high)pull=wanted*6.5*drive.thrust
   ride.u+=(-G*ty+pull-.12*ride.u)*dt
   ride.phi+=ride.u*dt/(r*scale)
   ride.age+=dt
   // Track reaction per unit mass. Below zero the car has left the ceiling.
   const reaction=ride.u*ride.u/r+G*cos(ride.phi)
   const phi=ride.phi,nx=-sin(phi),ny=cos(phi)
   p.set(loop.x+r*sin(phi),loop.y+loop.radius-r*cos(phi),loop.z+ride.lat+loop.shift*(phi-sin(phi))/(2*PI))
   Y.set(nx,ny,0);Z.set(tx,ty,tz).multiplyScalar(-ride.facing);X.crossVectors(Y,Z).normalize()
   target.setFromRotationMatrix(basis.makeBasis(X,Y,Z))
   sim.q.slerp(target,min(1,ride.age*9+.25)).normalize()
   sim.v.set(tx,ty,tz).multiplyScalar(ride.u)
   sim.omega.set(0,0,0)
   sim.yaw=ride.yaw
   sim.steer*=.9;sim.throttle=gas
   sim.drive=ride.u*ride.facing
   for(const w of sim.wheels){
     w.speed=sim.drive;w.load=2.4;w.slip=0;w.reaction=0;w.shear.set(0,0,0)
     w.spin=(w.spin-sim.drive*dt/sim.model.radius)%(2*PI)
   }
   sim.spin=(sim.spin-sim.drive*dt/sim.model.radius)%(2*PI)
   if(phi<=0||phi>=2*PI){
     p.y=loop.y+ride.height
     p.x=loop.x+(phi<=0?-.55:.55)
     sim.q.copy(target.setFromAxisAngle(Y.set(0,1,0),ride.yaw))
     release(sim,1,0,0,ride.u)
     return true
   }
   if(reaction< -1.2)release(sim,tx,ty,tz,ride.u)
   return true
 }
 return {step,reset(){ride=null;cooldown=0},get riding(){return !!ride}}
}
