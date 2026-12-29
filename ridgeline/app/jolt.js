// Single-threaded Jolt worlds share a WASM runtime. Its memory is fixed and holds
// twelve worlds at most. One more than that breaks all of them for good, so a
// server with many rooms starts another runtime in time.
import init from './vendor/jolt-1.1.2.js'
import * as T from './node_modules/three/build/three.module.js'
const CROWD=8,runtimes=[]
function seat(){
 let home=runtimes.find(r=>r.worlds<CROWD)
 if(!home)runtimes.push(home={module:init(),worlds:0})
 home.worlds++
 return home
}
export async function createWorld(collisions,{bodies:most=128,pairs:touching=256,contacts=128}={}){
 const home=seat()
 let J
 try{J=await home.module}catch(error){
   // The next one tries again.
   const at=runtimes.indexOf(home)
   if(at>=0)runtimes.splice(at,1)
   throw error
 }
 const settings=new J.JoltSettings()
 settings.mMaxWorkerThreads=0
 settings.mMaxBodies=most
 settings.mMaxBodyPairs=touching
 settings.mMaxContactConstraints=contacts
 const pairs=new J.ObjectLayerPairFilterTable(1)
 if(collisions)pairs.EnableCollision(0,0)
 const layers=new J.BroadPhaseLayerInterfaceTable(1,1)
 const layer=new J.BroadPhaseLayer(0)
 layers.MapObjectToBroadPhaseLayer(0,layer)
 J.destroy(layer)
 // JoltInterface takes ownership of all three filters.
 settings.mObjectLayerPairFilter=pairs
 settings.mBroadPhaseLayerInterface=layers
 settings.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(layers,1,pairs,1)
 const world=new J.JoltInterface(settings)
 J.destroy(settings)
 const bodies=world.GetPhysicsSystem().GetBodyInterface()
 const pos=new J.RVec3(0,0,0),rot=new J.Quat(0,0,0,1)
 // Call after the world is destroyed, to make room for another.
 let left=false
 function leave(){
   if(left)return
   left=true
   if(!--home.worlds&&runtimes.length>1)runtimes.splice(runtimes.indexOf(home),1)
 }
 return {J,world,bodies,pos,rot,leave}
}
// Five dynamic bodies with four sprung, travel-limited sliders.
// Contact geometry still comes from the shared RC terrain/tread sampler.
export async function createChassis(){
 const {J,world,bodies,pos,rot,leave}=await createWorld(false)
 const system=world.GetPhysicsSystem()
 const vec=new J.Vec3(),spin=new J.Vec3()
 const list=[],links=[],axis=new T.Vector3(),offset=new T.Vector3(),velocity=new T.Vector3()
 let last,ride,mass,drop,damping
 const read=(v,out)=>out.set(v.GetX(),v.GetY(),v.GetZ())
 function clear(){
   for(const link of links)system.RemoveConstraint(link)
   for(const body of list){
     const id=body.GetID()
     bodies.RemoveBody(id);bodies.DestroyBody(id)
   }
   list.length=links.length=0
 }
 function body(shape,p,weight,sim){
   pos.Set(p.x,p.y,p.z)
   const cfg=new J.BodyCreationSettings(shape,pos,rot,J.EMotionType_Dynamic,0)
   cfg.mAllowSleeping=false
   cfg.mLinearDamping=0
   cfg.mAngularDamping=.16
   cfg.mApplyGyroscopicForce=true
   cfg.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia
   cfg.mMassPropertiesOverride.mMass=weight
   if(!list.length){
     const [x,y,z]=sim.model.inertia
     cfg.mOverrideMassProperties=J.EOverrideMassProperties_MassAndInertiaProvided
     vec.Set(x*weight,y*weight,z*weight)
     cfg.mMassPropertiesOverride.mInertia.SetDiagonal3(vec)
   }
   const b=bodies.CreateBody(cfg)
   J.destroy(cfg)
   bodies.AddBody(b.GetID(),J.EActivation_Activate)
   list.push(b)
   return b
 }
 function build(sim){
   clear()
   const {model:m,p,q}=sim
   last=p;mass=m.mass
   drop=m.massDrop??0
   ride=m.droop-9.81/(4*m.spring)
   rot.Set(q.x,q.y,q.z,q.w)
   vec.Set(m.track/2,.36,m.wheelbase*.8)
   offset.set(0,-drop,0).applyQuaternion(q).add(p)
   const frame=body(new J.BoxShape(vec,.03),offset,.84*mass,sim)
   for(const w of sim.wheels){
     offset.set(w.x,-w.length,w.z).applyQuaternion(q).add(p)
     const hub=body(new J.SphereShape(m.radius),offset,.04*mass,sim)
     const cfg=new J.SliderConstraintSettings()
     cfg.mSpace=J.EConstraintSpace_LocalToBodyCOM
     cfg.mAutoDetectPoint=false
     cfg.mPoint1.Set(w.x,drop-ride,w.z)
     cfg.mPoint2.Set(0,0,0)
     cfg.mSliderAxis1.Set(0,-1,0);cfg.mSliderAxis2.Set(0,-1,0)
     cfg.mNormalAxis1.Set(1,0,0);cfg.mNormalAxis2.Set(1,0,0)
     cfg.mLimitsMin=m.bump-ride
     cfg.mLimitsMax=m.droop-ride
     const spring=cfg.mMotorSettings.mSpringSettings
     spring.mMode=J.ESpringMode_StiffnessAndDamping
     spring.mStiffness=m.spring*mass*.84
     // Higher roll damping for the taller Summit body.
     damping=mass*m.drive.damping*(m.body==='thistlejack' ? 3.038 : 3.875)
     spring.mDamping=damping
     const link=J.castObject(cfg.Create(frame,hub),J.SliderConstraint)
     J.destroy(cfg)
     system.AddConstraint(link)
     links.push(link)
     link.SetMotorState(J.EMotorState_Position)
     link.SetTargetPosition(m.droop-ride)
   }
 }
 function begin(sim,up,low){
   if(last!==sim.p)build(sim)
   // In low range soften only the diagonal twist mode. Equal and opposite
   // spring offsets preserve ride height and pure cornering roll stiffness.
   const m=sim.model
   if(m.handling){
     const [lf,lr,rf,rr]=sim.wheels
     const twist=(lf.length+rr.length-lr.length-rf.length)*.25
     const bias=low?m.handling.flex*twist:0
     for(let i=0;i<4;i++)links[i].SetTargetPosition(m.droop-ride+(i===0||i===3?bias:-bias))
   }
   // Oil shocks pack up over the last 40% of compression to soften landings.
   for(let i=0;i<4;i++){
     const w=sim.wheels[i],pack=Math.max(0,1-(w.length-m.bump)/((m.droop-m.bump)*.4))
     links[i].GetMotorSettings().mSpringSettings.mDamping=damping*(w.hubSpeed>0?1+3*pack:1)
   }
   // Bring corrections from the multiplayer and prop solvers into all bodies.
   const {p,q,v,omega}=sim
   rot.Set(q.x,q.y,q.z,q.w)
   spin.Set(omega.x,omega.y,omega.z)
   for(let i=0;i<list.length;i++){
     const w=sim.wheels[i-1]
     if(w)offset.set(w.x,-w.length,w.z).applyQuaternion(q)
     else offset.copy(up).multiplyScalar(-drop)
     pos.Set(p.x+offset.x,p.y+offset.y,p.z+offset.z)
     velocity.crossVectors(omega,offset).add(v)
     if(w)velocity.addScaledVector(up,w.hubSpeed||0)
     vec.Set(velocity.x,velocity.y,velocity.z)
     bodies.SetPositionRotationAndVelocity(list[i].GetID(),pos,rot,vec,spin)
   }
 }
 function load(index,f,point){
   vec.Set(f.x*mass,f.y*mass,f.z*mass)
   pos.Set(point.x,point.y,point.z)
   list[index+1].AddForce(vec,pos)
 }
 function integrate(sim,force,torque,dt){
   const frame=list[0]
   vec.Set(force.x*mass,force.y*mass,force.z*mass)
   // Contact torques are relative to the chassis origin, so apply the resultant there.
   pos.Set(sim.p.x,sim.p.y,sim.p.z)
   frame.AddForce(vec,pos)
   vec.Set(torque.x*mass,torque.y*mass,torque.z*mass)
   frame.AddTorque(vec)
   world.Step(dt,1)
   const q=frame.GetRotation()
   sim.q.set(q.GetX(),q.GetY(),q.GetZ(),q.GetW()).normalize()
   read(frame.GetPosition(),sim.p)
   read(frame.GetLinearVelocity(),sim.v)
   read(frame.GetAngularVelocity(),sim.omega)
   const up=axis.set(0,1,0).applyQuaternion(sim.q)
   // Return position and velocity at the same origin used by wheels and network poses.
   sim.p.addScaledVector(up,drop)
   sim.v.addScaledVector(velocity.crossVectors(sim.omega,up),drop)
   links.forEach((link,i)=>{
     const w=sim.wheels[i]
     w.length=T.MathUtils.clamp(ride+link.GetCurrentPosition(),sim.model.bump,sim.model.droop)
     read(list[i+1].GetLinearVelocity(),velocity).sub(sim.v)
     offset.set(w.x,-w.length,w.z).applyQuaternion(sim.q)
     w.hubSpeed=velocity.sub(offset.crossVectors(sim.omega,offset)).dot(up)
   })
 }
 function dispose(){
   clear()
   for(const item of [vec,spin,pos,rot,world])J.destroy(item)
   leave()
 }
 return {begin,load,integrate,dispose}
}
