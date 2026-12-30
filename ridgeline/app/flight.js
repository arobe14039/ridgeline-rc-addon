import * as T from './node_modules/three/build/three.module.js'
import {HEAD,roofOver,keepUnder} from './covers.js'
const {sin,cos,exp,max,min}=Math
// Self-levelling collective and cyclic control. A suspended load reduces climb and thrust.
const angles=new T.Euler(0,0,0,'YXZ'),target=new T.Quaternion()
export function fly(s,dt,gas,turn,lift,strafe,loaded){
 const {v,p}=s
 s.rotor=1-(1-(s.rotor??.6))*exp(-dt*3.8)
 const k=1-exp(-dt*(loaded?3.1:gas||strafe?3.6:5.2)),speed=(loaded?6:10)*s.rotor
 const collective=lift*(loaded?3.3:5)*s.rotor
 s.yaw+=turn*dt*(loaded?1.6:1.95)*s.rotor
 const a=s.yaw
 v.x+=((-sin(a)*gas+cos(a)*strafe)*speed-v.x)*k
 v.z+=((-cos(a)*gas-sin(a)*strafe)*speed-v.z)*k
 v.y+=(collective-v.y)*(1-exp(-dt*6))
 const lid=roofOver(s,s.height,HEAD)
 p.addScaledVector(v,dt);keepUnder(s,s.height,lid,HEAD)
 const floor=s.height(p.x,p.z,p.y)+.85
 if(p.y<floor){p.y=floor;v.y=max(0,v.y)}
 // Never more than 24 above what is below. Past an edge it comes down in its own time, and a floor far down does
 // not count.
 const most=max(0,floor)+24
 if(p.y>most){p.y=max(most,p.y-12*dt);v.y=min(0,v.y)}
 s.q.slerp(target.setFromEuler(angles.set(-gas*.23,a,-strafe*.28+turn*gas*.15)),k)
 s.throttle=min(1,.38+.32*Math.abs(lift)+.25*Math.abs(gas)+(loaded?.18:0))
}

export function sling(sim,dt,own){
 // Damped sling. Take up slack before lifting and never push a load down.
 const dx=own[4]-sim.p.x,dz=own[6]-sim.p.z
 const dy=own[5]-sim.p.y-(sim.model.roof??.86)
 const distance=Math.hypot(dx,dy,dz),stretch=distance-own[3]
 if(stretch<=0)return
 const vx=own[15]-sim.v.x,vz=own[16]-sim.v.z
 const radial=(dx*vx+dz*vz-dy*sim.v.y)/distance
 const tension=max(0,min(55,stretch*68+radial*11))
 const damping=1-Math.exp(-dt*min(2.4,tension*.24))
 sim.v.x+=dx*tension*dt/distance+vx*damping
 sim.v.z+=dz*tension*dt/distance+vz*damping
 sim.v.y+=max(0,dy)*tension*dt/distance
 sim.omega.multiplyScalar(Math.exp(-3*dt))
}
