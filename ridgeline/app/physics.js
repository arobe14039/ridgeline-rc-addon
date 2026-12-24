import {advanceAxles,patchGrip,tractionLimit} from './drivetrain.js'
import {stockDrive} from './tuning.js'
import {summit} from './models.js'
import {Vector3 as V,Quaternion as Q} from './node_modules/three/build/three.module.js'

export const STEP=1/180
const {abs,min,max,sin,cos,hypot}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
// Interpolate the two triangles actually rendered in each terrain cell.
export function heightField(positions,cols=260,rows=320,x0=-36,z0=-74){
  const stride=cols+1, row=3*stride
  return (x,z)=>{
    const u=clamp((x-x0)/.3,0,cols-.00001),v=clamp((z-z0)/.3,0,rows-.00001)
    const i=Math.floor(u),j=Math.floor(v),k=3*(i+stride*j)+1
    const a=u-i,b=v-j,p=positions
    return a+b<=1?p[k]*(1-a-b)+p[k+3]*a+p[k+row]*b:
      p[k+row+3]*(a+b-1)+p[k+3]*(1-b)+p[k+row]*(1-a)
  }
}

// Round tread envelope. Sample ahead and behind the hub to roll up ledges.
function treadHeight(h,x,z,fx,fz,{radius,width}){
  const edge=width*.14/.38
  let top=h(x,z)+radius
  for(let i=-3;i<=3;i++){
    const d=i*.125*radius/.44,X=x+d*fx,Z=z+d*fz
    const center=h(X,Z),left=h(X-edge*fz,Z+edge*fx),right=h(X+edge*fz,Z-edge*fx)
    top=max(top,max(center,left-.035,right-.035)+Math.sqrt(radius*radius-d*d))
  }
  return top
}

export function steerAngle(steer,x,z,{wheelbase}=summit){
  return z>0?0:Math.atan2(wheelbase*Math.tan(steer),wheelbase+x*Math.tan(steer))
}

export class Crawler {
  constructor(height,model=summit){
    this.diffs=[0,0]
    this.model=model
    this.height=height
    this.reset(0,0,0)
  }
  reset(x,z,yaw){
    const {corners,wheelbase,track,radius}=this.model
    this.yaw=yaw
    this.q=new Q().setFromAxisAngle(new V(0,1,0),yaw)
    const heights=corners.map(([u,v])=>this.height(x+u*cos(yaw)+v*sin(yaw),z+v*cos(yaw)-u*sin(yaw)))
    const [lf,lr,rf,rr]=heights
    const normal=new V((lf+lr-rf-rr)/(track+(this.model.rearTrack??track)),1,(lf+rf-lr-rr)/(2*wheelbase)).normalize()
    this.q.multiply(new Q().setFromUnitVectors(new V(0,1,0),normal))
    this.p=new V(x,max(this.height(x,z),(lf+lr+rf+rr)/4)+(radius+.34)/normal.y,z)
    this.v=new V()
    this.omega=new V()
    this.steer=this.drive=this.spin=this.throttle=0
    this.wheels=corners.map(([x,z])=>({x,z,speed:0,spin:0,reaction:0,slip:0,length:this.model.droop-9.81/(4*this.model.spring),load:0,shear:new V()}))
    // Settle the suspension at the recovery point before returning control.
    for(let i=0;i<130;i++)this.step(0,0,true)
  }
  step(gas,steering,brake=false,low=false,chassis=null){
    const {shell,radius,bump,droop,spring}=this.model
    const d=this.model.drive??stockDrive
    const dt=STEP,h=this.supportHeight||this.height,{q,p,v,omega}=this
    const up=new V(0,1,0).applyQuaternion(q)
    if(chassis)chassis.begin(this,up)
    const nose=new V(0,0,-1).applyQuaternion(q)
    if(hypot(nose.x,nose.z)>.2)this.yaw=Math.atan2(-nose.x,-nose.z)
    this.steer+=clamp(steering*d.lock-this.steer,-d.rate*dt,d.rate*dt)
    this.throttle+=clamp(gas-this.throttle,-d.ramp*dt,d.ramp*dt)
    if(brake||!gas)this.throttle=0
    // Forces normalized by sprung mass. Inertia is in squared world units.
    const force=new V(0,chassis?0:-9.81,0),torque=new V()
    const apply=(r,f)=>{force.add(f);torque.add(new V().crossVectors(r,f))}
    const velocity=r=>new V().crossVectors(omega,r).add(v)
    const normal=(x,z,e)=>new V(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize()
    function collide(r,size){
      const X=p.x+r.x,Z=p.z+r.z
      const depth=h(X,Z)+size-p.y-r.y
      if(depth<=0)return
      const n=normal(X,Z,.12),vel=velocity(r),vn=vel.dot(n)
      const load=clamp(650*depth*n.y-16*vn,0,95)
      vel.addScaledVector(n,-vn).multiplyScalar(-min(15,.65*load/max(.001,vel.length())))
      apply(r,vel.addScaledVector(n,load))
    }
    for(const [x,y,z,r] of shell)collide(new V(x,y,z).applyQuaternion(q),r)

    let reaction=0
    for(const [index,w] of this.wheels.entries()){
      const mount=new V(w.x,0,w.z).applyQuaternion(q)
      const angle=steerAngle(this.steer,w.x,w.z,this.model)
      const forward=new V(-sin(angle),0,-cos(angle)).applyQuaternion(q)
      const yaw=this.yaw+angle,fx=-sin(yaw),fz=-cos(yaw)
      const X=p.x+mount.x-up.x*w.length,Z=p.z+mount.z-up.z*w.length
      const top=treadHeight(h,X,Z,fx,fz,this.model)
      const n=normal(X,Z,.29)
      const alignment=up.dot(n)
      const gap=(p.y+mount.y-top)*n.y/max(.35,alignment)
      w.load=w.reaction=w.slip=0
      if(alignment<.25||gap>=(chassis?w.length:droop)){
        if(!chassis)w.length=min(droop,w.length+dt*1.9)
        w.shear.set(0,0,0)
        if(alignment<.25)collide(mount.addScaledVector(up,-w.length),radius)
        continue
      }
      if(!chassis)w.length=clamp(gap,bump,droop)
      const r=mount.addScaledVector(up,-w.length).addScaledVector(n,-radius)
      const vel=velocity(r)
      if(chassis)vel.addScaledVector(up,w.hubSpeed||0)
      const vn=vel.dot(n)
      // Jolt sliders carry spring and damper loads. Only tire compliance
      // contributes here in that mode. Classic uses massless wheel stations.
      w.load=chassis?clamp(260*[1,.8,1.22][this.model.pick.response]*(w.length-gap)-4.4*vn,0,45):clamp(spring*(droop-gap)+max(0,bump-gap)*210-vn*d.damping*(vn<0?3.2:3.8),0,45)
      if(!w.load){w.shear.set(0,0,0);continue}
      forward.projectOnPlane(n).normalize()
      const side=new V().crossVectors(forward,n)
      const speed=vel.dot(forward),lateral=vel.dot(side)
      const slip=speed-(chassis?w.speed:this.drive)
      w.slip=hypot(slip,lateral)
      // Elastic contact patch stores static friction even at zero velocity.
      w.shear.projectOnPlane(n).addScaledVector(forward,slip*dt).addScaledVector(side,lateral*dt)
      const limit=chassis?tractionLimit(w.load,d.grip,patchGrip(h.grip,X,Z,fx,fz,this.model.width),slip,lateral,speed)
        :w.load*(d.grip-.22*min(1,w.slip))
      const stiffness=d.stiffness??105
      const tire=w.shear.clone().multiplyScalar(-stiffness).addScaledVector(forward,-4*slip).addScaledVector(side,-5*lateral)
      if(tire.length()>limit){
        tire.setLength(limit)
        w.shear.copy(tire).multiplyScalar(-1/stiffness)
      }
      w.reaction=tire.dot(forward)
      reaction+=w.reaction
      tire.addScaledVector(n,w.load)
      if(chassis)chassis.load(index,tire,r.add(p))
      else apply(r,tire)
    }
    // Locked transfer case, reflected motor inertia, back EMF and ESC drag brake.
    const target=this.throttle*(low?d.low:d.high)
    const motor=d.thrust*clamp((target-this.drive)*(low?10:3),low?-15:-10,low?15:10)
    this.drive+=dt*((gas&&!brake?motor:0)-reaction-d.loss*this.drive)/d.spinMass
    if(!gas||brake){
      const drag=(brake?24:this.freewheel?.25:d.drag)*dt/d.spinMass
      this.drive-=clamp(this.drive,-drag,drag)
    }
    this.spin=(this.spin-this.drive*dt/radius)%(2*Math.PI)
    if(chassis){
      advanceAxles(this.wheels,this.drive,d,this.diffs,brake,radius,dt)
      return chassis.integrate(this,force,torque,dt)
    }
    for(const w of this.wheels){w.speed=this.drive;w.spin=this.spin}
    v.addScaledVector(force,dt)
    p.addScaledVector(v,dt)
    // Integrate angular momentum in the body frame.
    const inv=q.clone().invert(),local=omega.clone().applyQuaternion(inv)
    const inertia=new V(...this.model.inertia)
    torque.applyQuaternion(inv).sub(local.clone().cross(local.clone().multiply(inertia)))
    omega.addScaledVector(torque.divide(inertia).applyQuaternion(q),dt).multiplyScalar(1-.16*dt)
    const rate=omega.length()
    if(rate>1e-8)q.premultiply(new Q().setFromAxisAngle(omega.clone().normalize(),rate*dt)).normalize()
  }
}

// Horizontal chassis contact. Test both rigs' side and end planes, then
// check vertical overlap at the contact patch so split-level trails work.
function footprint(rig){
 const {model:m,yaw}=rig
 const right=new V(cos(yaw),0,-sin(yaw)),back=new V(sin(yaw),0,cos(yaw))
 const front=m.pick.front?1.76:1.54,rear=m.pick.rear?1.76:1.57
 const center=rig.p.clone().addScaledVector(back,(rear-front)/2)
 const width=(max(m.track,m.rearTrack)+m.width)/2
 const length=(rear+front)/2
 const span=n=>abs(right.dot(n))*width+abs(back.dot(n))*length
 const up=new V(0,1,0).applyQuaternion(rig.q)
 function vertical(point){
   const slope=((center.x-point.x)*up.x+(center.z-point.z)*up.z)/max(.55,abs(up.y))
   const y=center.y+clamp(slope,-1,1)*Math.sign(up.y)
   const bottom=m.radius+m.droop-.1,top=m.body==='jeep'?1:1.17
   return up.y>=0?[y-bottom,y+top]:[y-top,y+bottom]
 }
 return {right,back,center,span,vertical}
}

// Only enable roof contact from above. Side strikes still use the
// horizontal impulse solver, so a bumper cannot launch a truck onto a roof.
function above(upper,lower){
 const top=lower.q.x**2+lower.q.z**2>.5?lower.model.radius+lower.model.droop-.1:
   lower.model.body==='jeep'?1:1.17
 return upper.p.y-lower.p.y>top+upper.model.radius-.13
}
export function supportOnRigs(truck,others){
 truck.supportHeight=null
 for(const {proxy:b} of others){
   if(truck.p.distanceToSquared(b.p)>25||!above(truck,b))continue
   const box=footprint(b),base=truck.supportHeight||truck.height
   const width=box.span(box.right),length=box.span(box.back)
   const surface=(x,z)=>{
     const dx=x-box.center.x,dz=z-box.center.z
     const y=base(x,z)
     if(abs(dx*box.right.x+dz*box.right.z)>width||
        abs(dx*box.back.x+dz*box.back.z)>length)return y
     return max(y,box.vertical({x,z})[1])
   }
   surface.grip=base.grip
   truck.supportHeight=surface
 }
}

export function collideRigs(a,b,tie=1){
 if(a.p.distanceToSquared(b.p)>25||above(a,b)||above(b,a))return false
 const A=footprint(a),B=footprint(b),delta=B.center.clone().sub(A.center)
 let depth=Infinity,n
 for(const axis of [A.right,A.back,B.right,B.back]){
   const d=delta.dot(axis),overlap=A.span(axis)+B.span(axis)-abs(d)
   if(overlap<=0)return false
   if(overlap<depth){
     depth=overlap
     n=axis.clone().multiplyScalar(Math.sign(d)||tie)
   }
 }
 const tangent=new V(-n.z,0,n.x)
 const offset=delta.dot(tangent),u=A.span(tangent),v=B.span(tangent)
 const mid=(max(-u,offset-v)+min(u,offset+v))/2
 const point=A.center.clone().addScaledVector(n,A.span(n)-depth/2).addScaledVector(tangent,mid)
 const [lo,hi]=A.vertical(point),[low,high]=B.vertical(point)
 if(hi<=low||high<=lo)return false

 // Resolve equal and opposite impulses at the contact point. A remote
 // vehicle is a short-lived prediction, replaced on its next snapshot.
 function contact(rig){
   const arm=point.clone().sub(rig.p).dot(tangent)
   const mass=rig.parked?0:1/rig.model.mass
   const inertia=mass/rig.model.inertia[1]
   return {mass,normal:rig.v.dot(n)+arm*rig.omega.y,
     effective:mass+arm*arm*inertia,
     apply(j,shift){
       rig.p.addScaledVector(n,shift*mass)
       rig.v.addScaledVector(n,j*mass)
       rig.omega.y+=arm*j*inertia
     }}
 }
 const l=contact(a),r=contact(b)
 if(!l.mass&&!r.mass)return false
 const closing=max(0,l.normal-r.normal)
 const impulse=closing*(closing>1?1.1:1)/(l.effective+r.effective)
 const shift=depth/(l.mass+r.mass)
 l.apply(-impulse,-shift)
 r.apply(impulse,shift)
 return true
}
