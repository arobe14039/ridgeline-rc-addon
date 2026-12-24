// LF, LR, RF, RR. A locked transfer case couples the two axle carriers.
// Use tread speed (rad/s × radius) and reflected inertia so wheel force
// and shaft torque use the same units as the existing motor model.
export const diffNames=['Locked','Limited slip','Open']
export function advanceAxles(wheels,drive,d,modes,brake,radius,dt){
 for(let axle=0;axle<2;axle++){
   const left=wheels[axle],right=wheels[axle+2],mode=modes[axle]
   let delta=0
   if(mode){
     // Equal drive torque cancels in the difference equation. A wheel with
     // less resisting force accelerates at the expense of its partner.
     const inertia=d.spinMass/4
     const previous=(left.speed-right.speed)/2
     delta=(previous+dt*(right.reaction-left.reaction)/(2*inertia))/(1+dt*d.loss/d.spinMass)
     // Clutch preload and viscous coupling are bounded, dissipative and
     // cannot overshoot through zero. The service brake acts on each hub.
     const clutch=mode===1?Math.min(1.65,.42+Math.abs(delta)*.84):0
     const drag=(clutch+(brake?6:0))*dt/inertia
     delta-=Math.sign(delta)*Math.min(Math.abs(delta),drag)
   }
   left.speed=drive+delta
   right.speed=drive-delta
   for(const w of [left,right])w.spin=(w.spin-w.speed*dt/radius)%(2*Math.PI)
 }
}

// Sample the tread shoulders as well as its centre on surface boundaries.
export function patchGrip(surface,x,z,fx,fz,width){
 if(!surface)return 1
 const u=fz*width*.4,v=-fx*width*.4
 return (surface(x-u,z+v)+2*surface(x,z)+surface(x+u,z-v))*.25
}

export function tractionLimit(load,grip,surface,slip,lateral,speed){
 // Fade from static adhesion to sliding friction with normalized slip.
 // A low-speed floor keeps the contact stable when crawling through zero.
 const ratio=Math.hypot(slip,lateral)/Math.max(1,Math.abs(speed)*.42)
 const slide=Math.min(1,ratio)
 const sensitivity=Math.max(.86,Math.min(1.05,1-.008*(load-2.4525)))
 return load*surface*sensitivity*(grip-.22*slide)
}
