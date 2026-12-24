// Optional single-threaded Jolt world. Only poses flow from the RC solver.
// The WASM module is reused across tests, while each world owns its bodies.
import init from './vendor/jolt-1.1.2.js'
import * as T from './node_modules/three/build/three.module.js'
let runtime
export async function createWorld(collisions){
 const J=await (runtime??=init())
 const settings=new J.JoltSettings()
 settings.mMaxWorkerThreads=0
 settings.mMaxBodies=128
 settings.mMaxBodyPairs=256
 settings.mMaxContactConstraints=128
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
 return {J,world,bodies,pos,rot}
}
export async function startJolt(){
 const {J,world,bodies,pos,rot}=await createWorld(true)
 const root=new T.Group()
 const wire=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry()),new T.LineBasicMaterial({color:0x45ffde,depthTest:false}))
 wire.renderOrder=50
 const ball=new T.Mesh(new T.SphereGeometry(.25,24,16),new T.MeshStandardMaterial({color:0xff5312,emissive:0x802006}))
 root.add(wire,ball)
 let proxy,probe,last,age=0
 function create(shape,type){
   const config=new J.BodyCreationSettings(shape,pos,rot,type,0)
   config.mRestitution=.66
   const body=bodies.CreateBody(config)
   J.destroy(config)
   bodies.AddBody(body.GetID(),J.EActivation_Activate)
   return body
 }
 function remove(body){
   if(!body)return
   const id=body.GetID()
   bodies.RemoveBody(id)
   bodies.DestroyBody(id)
 }
 function step(sim,scene,dt){
   const {p,q,model}=sim
   const top=model.body==='jeep'?1:1.2
   const reset=last!==p||scene!==root.parent
   if(reset){
     scene.add(root)
     remove(proxy)
     proxy=null
     wire.scale.set(model.track+model.width,top+.2,3.1+.2*Number(!!model.pick.front)+.2*Number(!!model.pick.rear))
   }
   wire.position.set(0,(top-.2)/2,.1*(Number(!!model.pick.rear)-Number(!!model.pick.front))).applyQuaternion(q).add(p)
   wire.quaternion.copy(q)
   pos.Set(wire.position.x,wire.position.y,wire.position.z)
   rot.Set(q.x,q.y,q.z,q.w)
   if(reset){
     const half=new J.Vec3(wire.scale.x/2,wire.scale.y/2,wire.scale.z/2)
     proxy=create(new J.BoxShape(half,.025),J.EMotionType_Kinematic)
     J.destroy(half)
     last=p
   }else bodies.MoveKinematic(proxy.GetID(),pos,rot,dt)
   if(reset||age>=3||ball.position.y<p.y-2){
     remove(probe)
     probe=null
     pos.Set(p.x,p.y+top+1.65,p.z)
     probe=create(new J.SphereShape(.25),J.EMotionType_Dynamic)
     age=0
   }
   world.Step(dt,1)
   age+=dt
   const center=probe.GetPosition()
   ball.position.set(center.GetX(),center.GetY(),center.GetZ())
 }
 function dispose(){
   root.removeFromParent()
   for(const item of [wire,ball]){item.geometry.dispose();item.material.dispose()}
   remove(probe);remove(proxy)
   J.destroy(pos);J.destroy(rot);J.destroy(world)
 }
 return {step,dispose}
}

// Phase 2. Five dynamic bodies with four sprung, travel-limited sliders.
// Contact geometry still comes from the shared RC terrain/tread sampler.
export async function createChassis(){
 const {J,world,bodies,pos,rot}=await createWorld(false)
 const system=world.GetPhysicsSystem()
 const vec=new J.Vec3(),spin=new J.Vec3()
 const list=[],links=[],axis=new T.Vector3(),offset=new T.Vector3(),velocity=new T.Vector3()
 let last,ride,mass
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
   ride=m.droop-9.81/(4*m.spring)
   rot.Set(q.x,q.y,q.z,q.w)
   vec.Set(m.track/2,.36,m.wheelbase*.8)
   const frame=body(new J.BoxShape(vec,.03),p,.84*mass,sim)
   for(const w of sim.wheels){
     offset.set(w.x,-w.length,w.z).applyQuaternion(q).add(p)
     const hub=body(new J.SphereShape(m.radius),offset,.04*mass,sim)
     const cfg=new J.SliderConstraintSettings()
     cfg.mSpace=J.EConstraintSpace_LocalToBodyCOM
     cfg.mAutoDetectPoint=false
     cfg.mPoint1.Set(w.x,-ride,w.z)
     cfg.mPoint2.Set(0,0,0)
     cfg.mSliderAxis1.Set(0,-1,0);cfg.mSliderAxis2.Set(0,-1,0)
     cfg.mNormalAxis1.Set(1,0,0);cfg.mNormalAxis2.Set(1,0,0)
     cfg.mLimitsMin=m.bump-ride
     cfg.mLimitsMax=m.droop-ride
     const spring=cfg.mMotorSettings.mSpringSettings
     spring.mMode=J.ESpringMode_StiffnessAndDamping
     spring.mStiffness=m.spring*mass*.84
     // Higher roll damping for the taller Summit body.
     spring.mDamping=mass*m.drive.damping*(m.body==='jeep' ? 3.1 : 3.875)
     const link=J.castObject(cfg.Create(frame,hub),J.SliderConstraint)
     J.destroy(cfg)
     system.AddConstraint(link)
     links.push(link)
     link.SetMotorState(J.EMotorState_Position)
     link.SetTargetPosition(m.droop-ride)
   }
 }
 function begin(sim,up){
   if(last!==sim.p)build(sim)
   // Bring corrections from the multiplayer and prop solvers into all bodies.
   const {p,q,v,omega}=sim
   rot.Set(q.x,q.y,q.z,q.w)
   spin.Set(omega.x,omega.y,omega.z)
   for(let i=0;i<list.length;i++){
     const w=sim.wheels[i-1]
     if(w)offset.set(w.x,-w.length,w.z).applyQuaternion(q)
     else offset.setScalar(0)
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
   frame.AddForce(vec)
   vec.Set(torque.x*mass,torque.y*mass,torque.z*mass)
   frame.AddTorque(vec)
   world.Step(dt,1)
   const q=frame.GetRotation()
   sim.q.set(q.GetX(),q.GetY(),q.GetZ(),q.GetW()).normalize()
   read(frame.GetPosition(),sim.p)
   read(frame.GetLinearVelocity(),sim.v)
   read(frame.GetAngularVelocity(),sim.omega)
   const up=axis.set(0,1,0).applyQuaternion(sim.q)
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
 }
 return {begin,load,integrate,dispose}
}
