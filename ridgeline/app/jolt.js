// Optional single-threaded Jolt world. Only poses flow from the RC solver.
// The WASM module is reused across tests, while each world owns its bodies.
import init from './vendor/jolt-1.1.2.js'
import * as T from './node_modules/three/build/three.module.js'
let runtime
export async function startJolt(){
 const J=await (runtime??=init())
 const settings=new J.JoltSettings()
 settings.mMaxWorkerThreads=0
 settings.mMaxBodies=128
 settings.mMaxBodyPairs=256
 settings.mMaxContactConstraints=128
 const pairs=new J.ObjectLayerPairFilterTable(1)
 pairs.EnableCollision(0,0)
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
   pos.Set(...wire.position.toArray())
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
