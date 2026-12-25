// Swinging hoist load, shared by every browser and the room server. The state
// is relative to the hook under the aircraft, so a teleport never whips it.
const {hypot,exp,min,max,sin,sqrt}=Math
const G=9.81,STEP=1/120
// The arcade flight model changes speed faster than a real helicopter can.
// Limit the pull this puts on the load, so it swings wide but never loops.
const PULL=5.5

export function createHoist(){
 return {r:[0,-1,0],u:[0,0,0],a:[0,0,0],v:null,t:0,length:0,grounded:false}
}
// velocity: of the hook. ground(x,y,z): height of the surface under the load,
// all measured from the hook. Advances by at most a tenth of a second.
export function swing(s,velocity,length,ground,dt){
 const {r,u,a}=s
 if(!s.v){s.v=[...velocity];r[0]=r[2]=0;r[1]=max(min(0,ground(0,-length,0)),-length);u.fill(0);a.fill(0)}
 const steps=Math.ceil(min(.1,dt)/STEP-1e-6)
 if(steps<1)return s
 const h=min(.1,dt)/steps
 for(let n=0;n<steps;n++){
   // Snapshots change speed in jumps. Smooth them into an acceleration.
   const blend=1-exp(-h*9)
   for(let i=0;i<3;i++){a[i]=(velocity[i]-s.v[i])*blend/h;s.v[i]+=a[i]*h}
   const size=hypot(...a),limit=PULL/sqrt(PULL*PULL+size*size)
   for(let i=0;i<3;i++)a[i]*=limit
   s.t+=h
   // Air drag trails the load behind; rotor wash keeps it from hanging dead still.
   const w=[0,1,2].map(i=>velocity[i]+u[i]),drag=.018*hypot(...w)
   const wash=[.13*sin(s.t*1.31)+.09*sin(s.t*2.9+1),0,.12*sin(s.t*1.07+2)+.09*sin(s.t*3.3)]
   for(let i=0;i<3;i++)u[i]+=(-a[i]-drag*w[i]-.24*u[i]+wash[i]-(i===1?G:0))*h
   for(let i=0;i<3;i++)r[i]+=u[i]*h
   const d=hypot(...r)
   // Stick pumping can feed a swing without limit. Bleed it off past 45°.
   const wide=exp(-h*22*max(0,.7+r[1]/max(.01,d)))
   for(let i=0;i<3;i++)u[i]*=wide
   if(d>length){
     let out=0
     for(let i=0;i<3;i++){r[i]/=d;out+=r[i]*u[i]}
     for(let i=0;i<3;i++){if(out>0)u[i]-=out*r[i];r[i]*=length}
   }
   let floor=ground(...r)
   if(floor-r[1]>.25){
     // Ran into the side of something. Knock back, and ride up it if the
     // helicopter keeps pulling.
     for(const i of [0,2]){
       const speed=velocity[i]+u[i]
       r[i]-=speed*h;u[i]=-.25*speed-velocity[i]
     }
     floor=ground(...r)
     if(floor-r[1]>.25)floor=r[1]+6*h
   }
   s.grounded=r[1]<=floor
   if(s.grounded){
     r[1]=floor
     // No room under a landed aircraft: the magnet slides out from below.
     const flat=hypot(r[0],r[2])
     if(floor>-.36&&flat<.7){
       if(flat<.01)r[2]=-.02
       else for(const i of [0,2])r[i]*=1+1.5*h/flat
     }
     // A small bounce, then friction against the ground rather than the hook.
     const fall=velocity[1]+u[1]
     if(fall<0)u[1]=(fall< -1?-.22*fall:0)-velocity[1]
     const grip=exp(-h*7)
     for(const i of [0,2])u[i]=(velocity[i]+u[i])*grip-velocity[i]
   }
 }
 return s
}
// Hold the load on a truck roof, given as an offset from the hook. It keeps
// the truck's motion, so letting go starts a natural swing.
export function carry(s,velocity,offset,motion,dt){
 if(!s.v)s.r=[...offset]
 s.v=[...velocity]
 const blend=1-exp(-dt*16)
 for(let i=0;i<3;i++){s.r[i]+=(offset[i]-s.r[i])*blend;s.u[i]=motion[i]-velocity[i]}
 s.grounded=false
 return s
}
