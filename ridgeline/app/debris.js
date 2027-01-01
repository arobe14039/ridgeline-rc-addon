// Loose course objects: cones, signs, toy cars, bricks, block towers, stones.
// Each browser simulates them itself, so they react as they are hit.
// Bodies exist only near a vehicle. Where an object comes to rest is shared
// through the room, so every driver ends up with the same course.
import {createWorld} from './jolt.js'
import {outline,overlap,strike} from './props.js'
import {LINGER} from './spawn.js'
import * as T from './node_modules/three/build/three.module.js'
const {abs,min,max,hypot,ceil,floor,atan2,sqrt}=Math
const V=T.Vector3,Q=T.Quaternion
const NEAR=7,SAMPLES=32,PITCH=.25,TILE=(SAMPLES-1)*PITCH
const euler=new T.Euler()

// ---- Markers that bend --------------------------------------------------------
const axis=new V()
// `s` is {x, y, z, h, r}. Leans away from vehicles, then springs upright, or
// stays flat while `down` is set. Returns true while it moves.
export function bend(s,movers,dt,down=false,out){
 s.lx??=0;s.lz??=0;s.vx??=0;s.vz??=0
 let held=false
 for(const m of movers){
   const hit=overlap(m,s.x,s.z,s.r,s.y,s.y+s.h)
   if(!hit)continue
   held=true
   if(hypot(s.lx,s.lz)<.12){
     // Fall the way the bumper is travelling, and away from it.
     const pace=max(1,hypot(m.v.x,m.v.z)),x=m.v.x/pace-hit.nx,z=m.v.z/pace-hit.nz,n=hypot(x,z)||1
     s.dx=x/n;s.dz=z/n
   }
   const angle=min(1.42,max(hypot(s.lx,s.lz),atan2(hit.depth+.1,.34)))
   s.vx=(s.dx*angle-s.lx)/max(dt,.004)*.2;s.vz=(s.dz*angle-s.lz)/max(dt,.004)*.2
   s.lx=s.dx*angle;s.lz=s.dz*angle
 }
 if(!held){
   const gx=down?(s.dx??1)*1.36:0,gz=down?(s.dz??0)*1.36:0
   if(abs(s.lx-gx)+abs(s.lz-gz)+abs(s.vx)+abs(s.vz)<.004){
     if(s.lx===gx&&s.lz===gz)return false
     s.lx=gx;s.lz=gz;s.vx=s.vz=0
   }else for(let left=min(dt,.1);left>1e-6;left-=.008){
     const h=min(.008,left)
     s.vx+=((gx-s.lx)*190-s.vx*4.2)*h;s.vz+=((gz-s.lz)*190-s.vz*4.2)*h
     s.lx+=s.vx*h;s.lz+=s.vz*h
     const n=hypot(s.lx,s.lz)
     if(n>1.42){s.lx*=1.42/n;s.lz*=1.42/n;s.vx*=-.2;s.vz*=-.2}
   }
 }
 const angle=hypot(s.lx,s.lz)
 out.setFromAxisAngle(angle>1e-5?axis.set(s.lz/angle,0,-s.lx/angle):axis.set(1,0,0),angle)
 return true
}

// ---- Seeing the car --------------------------------------------------------------
// How far from the lens plants fold away when they grow between it and the vehicle
// that the camera follows. 0: none does.
export const lens={value:0}
// For instanced plants. Each one shrinks to its root as a whole, so nothing on
// screen is ever half there. Solid things never go: they stay as they are.
// `round` is the radius of a bulky one at scale 1: it goes once its side is in the way.
export function foldAway(m,round=0){
 if(!m.isMeshStandardMaterial||m.customProgramCacheKey().startsWith('folds'))return m
 const before=Object.hasOwn(m,'onBeforeCompile')?m.onBeforeCompile:null,key=before?m.customProgramCacheKey():''
 m.onBeforeCompile=(s,gl)=>{
   before?.call(m,s,gl)
   s.uniforms.lens=lens
   s.vertexShader='uniform float lens;\n'+s.vertexShader.replace('#include <project_vertex>',`#ifdef USE_INSTANCING
     {vec3 root=(modelViewMatrix*instanceMatrix[3]).xyz;float reach=lens*1.55,wide=length(instanceMatrix[0].xyz)*${round.toFixed(2)};
      transformed*=1.-(1.-smoothstep(reach*.86,reach,-root.z-wide))*(1.-smoothstep(2.2,3.2,length(root.xy)-wide));}
     #endif
     #include <project_vertex>`)
 }
 m.customProgramCacheKey=()=>'folds'+round+key
 return m
}

// ---- Drawing --------------------------------------------------------------------
// One draw call per material. `model(spec)` returns [{geometry, material}] in
// body space; specs with the same key share geometry.
export function drawDebris(scene,specs,model){
 const cache=new Map(),groups=new Map()
 const items=specs.map(spec=>{
   const key=[spec.kind,spec.tint,spec.w,spec.d,spec.h,spec.heading].join()
   if(!cache.has(key))cache.set(key,model(spec))
   const item={spec,slots:[]}
   for(const part of cache.get(key)){
     if(!groups.has(part.material))groups.set(part.material,[])
     groups.get(part.material).push([item,part.geometry])
   }
   return item
 })
 for(const [material,list] of groups){
   const shapes=[...new Set(list.map(([,g])=>g))],flat=new Map(shapes.map(g=>[g,g.index?g.toNonIndexed():g]))
   const paint=material.clone()
   // Cloning drops shader edits such as surface grain.
   if(Object.hasOwn(material,'onBeforeCompile')){paint.onBeforeCompile=material.onBeforeCompile;paint.customProgramCacheKey=material.customProgramCacheKey}
   const mesh=new T.BatchedMesh(list.length,[...flat.values()].reduce((n,g)=>n+g.attributes.position.count,0),0,paint)
   // Objects travel, so the mesh as a whole has no useful bounds.
   mesh.frustumCulled=false;mesh.sortObjects=false
   mesh.castShadow=mesh.receiveShadow=true
   const ids=new Map([...flat].map(([g,f])=>[g,mesh.addGeometry(f)]))
   for(const [item,g] of list)item.slots.push([mesh,mesh.addInstance(ids.get(g))])
   scene.add(mesh)
 }
 const matrix=new T.Matrix4(),one=new V(1,1,1)
 for(const item of items)item.draw=(p,q)=>{
   matrix.compose(p,q,one)
   for(const [mesh,id] of item.slots)mesh.setMatrixAt(id,matrix)
 }
 return items
}

// ---- Simulation -------------------------------------------------------------------
// items: [{spec, draw}]. ground(x, z): height of the fixed course.
// posts: entries of props.js solids().
// slabs: decks from covers.js that stand clear of that ground.
// clear(x, z, r): must nothing stay here? See spawn.js.
export async function createDebris(items,{ground,posts=[],slabs=[],clear}){
 const {J,world,bodies,pos,rot,leave}=await createWorld(true,{bodies:1024,pairs:4096,contacts:2048})
 const vec=new J.Vec3(),shapes=new Map(),tiles=new Map(),cars=new Map(),active=new Set()
 const v0=new V(),out=new V(),up=new V(0,1,0),turnQ=new Q()
 let clock=0,settled=[]
 // What was knocked, and how fast, for the driver to hear.
 const knocks=[]
 const flexes=[],loose=[]
 items.forEach((item,index)=>{
   const {spec}=item
   item.index=index
   if(spec.flex){
     Object.assign(item,{x:spec.x,z:spec.z,y:ground(spec.x,spec.z),h:spec.h,r:spec.r,p:new V(),q:new Q()})
     item.p.set(item.x,item.y,item.z);item.draw?.(item.p,item.q);flexes.push(item)
     return
   }
   // Below the table there is a second ground, the floor of the room.
   item.low=spec.y<-4
   item.home={p:new V(spec.x,(spec.y??ground(spec.x,spec.z))+(spec.lift??0),spec.z),
     q:spec.q?.clone()??(spec.quat?new Q(...spec.quat).normalize():null)??new Q().setFromEuler(euler.set(spec.pitch??0,spec.turn??0,spec.roll??0,'YXZ'))}
   item.p=item.home.p.clone();item.q=item.home.q.clone();item.v=new V();item.body=null;item.moved=item.awake=item.dirty=false
   item.reach=max(...spec.shapes.map(([type,size,at])=>hypot(...at)+hypot(...size)))
   if(!spec.kick)item.draw?.(item.p,item.q)
   loose.push(item)
 })
 function compound(parts){
   const cfg=new J.StaticCompoundShapeSettings(),hulls=[]
   for(const [type,size,at,density=1] of parts){
     let shape
     if(type==='box'){vec.Set(...size);shape=new J.BoxShape(vec,min(.03,...size.map(n=>n*.5)))}
     else if(type==='sphere')shape=new J.SphereShape(size[0])
     else if(type==='hull'){
       const hull=new J.ConvexHullShapeSettings();hull.mMaxConvexRadius=.02;hull.mDensity=1000*density
       for(let i=0;i<size.length;i+=3){vec.Set(size[i],size[i+1],size[i+2]);hull.mPoints.push_back(vec)}
       const made=hull.Create();if(!made.IsValid())throw Error('Invalid prop shape')
       // The settings hold the shape until the compound does.
       shape=made.Get();hulls.push(hull)
     }
     else shape=new J.CylinderShape(size[0],size[1],min(.03,size[1]*.3,size[0]*.3))
     if(type!=='hull')shape.SetDensity(1000*density)
     vec.Set(...at);rot.Set(0,0,0,1)
     cfg.AddShapeShape(vec,rot,shape,0)
   }
   const result=cfg.Create()
   if(!result.IsValid())throw Error('Invalid prop shape')
   const shape=result.Get();shape.AddRef()
   result.Clear();J.destroy(cfg);hulls.forEach(J.destroy)
   return shape
 }
 function shapeOf(key,parts){
   if(!shapes.has(key))shapes.set(key,compound(parts))
   return shapes.get(key)
 }
 // What the model looks like, if somebody cut it; the plain shapes if not.
 const solidOf=spec=>spec.solid?shapeOf(spec.solid,spec.solid.map(points=>['hull',points,[0,0,0]])):shapeOf(JSON.stringify(spec.shapes),spec.shapes)
 function create(shape,p,q,type,{mass=0,friction=.8,fast=false,drag=[.12,.35],bounce=.18}={}){
   pos.Set(p.x,p.y,p.z);rot.Set(q.x,q.y,q.z,q.w)
   const cfg=new J.BodyCreationSettings(shape,pos,rot,type,0)
   cfg.mFriction=friction;cfg.mRestitution=type===J.EMotionType_Dynamic?bounce:.1
   if(type===J.EMotionType_Dynamic){
     cfg.mLinearDamping=drag[0];cfg.mAngularDamping=drag[1]
     cfg.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia
     cfg.mMassPropertiesOverride.mMass=mass
     if(fast)cfg.mMotionQuality=J.EMotionQuality_LinearCast
   }
   const b=bodies.CreateBody(cfg)
   J.destroy(cfg)
   // Objects sleep until something touches them.
   bodies.AddBody(b.GetID(),type===J.EMotionType_Kinematic?J.EActivation_Activate:J.EActivation_DontActivate)
   return b
 }
 function destroy(b){const id=b.GetID();bodies.RemoveBody(id);bodies.DestroyBody(id)}
 const still=new Q()
 // Ground is built in small squares, only under objects that may move.
 function floorUnder(x,z,low=false,pad=1.7){
   for(let i=floor((x-pad)/TILE);i<=floor((x+pad)/TILE);i++)for(let j=floor((z-pad)/TILE);j<=floor((z+pad)/TILE);j++){
     const key=((i+512)*1024+j+512)*2+ +low
     let tile=tiles.get(key)
     if(!tile){
       const cfg=new J.HeightFieldShapeSettings(),x0=i*TILE,z0=j*TILE
       cfg.mSampleCount=SAMPLES
       cfg.mOffset.Set(x0,0,z0);cfg.mScale.Set(PITCH,1,PITCH)
       const data=cfg.mHeightSamples
       data.reserve(SAMPLES*SAMPLES)
       for(let b=0;b<SAMPLES;b++)for(let a=0;a<SAMPLES;a++)data.push_back(ground(x0+a*PITCH,z0+b*PITCH,low))
       const result=cfg.Create()
       if(!result.IsValid())throw Error('Invalid prop ground')
       tile={bodies:[create(result.Get(),out.set(0,0,0),still,J.EMotionType_Static)]}
       result.Clear();J.destroy(cfg)
       const stands=[]
       if(!low)for(const o of posts){
         // A thick post also belongs to the squares it reaches into.
         const r=max(0,o.r-1)
         if(o.x+r<x0||o.x-r>=x0+TILE||o.z+r<z0||o.z-r>=z0+TILE)continue
         const half=(o.y1-o.y0)/2
         stands.push(['cylinder',[half,o.r],[o.x-x0,o.y0+half,o.z-z0]])
       }
       // One body for all of them: some things are filled with dozens of discs.
       if(stands.length){const shape=compound(stands);tile.bodies.push(create(shape,out.set(x0,0,z0),still,J.EMotionType_Static));shape.Release()}
       if(!low)for(const {x,y,z,half,turn,pitch} of slabs){
         const reach=hypot(half[0],half[2])
         if(x+reach<x0||x-reach>x0+TILE||z+reach<z0||z-reach>z0+TILE)continue
         vec.Set(...half)
         tile.bodies.push(create(new J.BoxShape(vec,.02),out.set(x,y,z),turnQ.setFromEuler(euler.set(pitch,turn,0,'YXZ')),J.EMotionType_Static))
       }
       tiles.set(key,tile)
     }
     tile.used=clock
   }
 }
 function wake(item,own){
   if(item.body)return
   const {spec}=item
   floorUnder(item.p.x,item.p.z,item.low,max(1.7,min(item.reach,6)))
   item.body=create(solidOf(spec),item.p,item.q,J.EMotionType_Dynamic,{mass:spec.mass,friction:spec.friction,fast:spec.mass<.1,drag:spec.drag,bounce:spec.bounce})
   item.v.set(0,0,0);item.own=own;item.still=0
   active.add(item)
 }
 function rest(item){
   if(!item.body)return
   destroy(item.body);item.body=null;active.delete(item)
 }
 // Toys that set themselves up again, once nobody is near enough to see it happen.
 function standUp(item,vehicles){
   if(vehicles.some(m=>(m.p.x-item.p.x)**2+(m.p.z-item.p.z)**2<900))item.left=clock
   else if(clock-(item.left??=clock)>item.spec.again){home(item);item.left=null;settled.push(item)}
 }
 // Something was left where drivers arrive: back to where it belongs, for everybody.
 function tidy(item,vehicles,dt){
   if(!item.moved||item.awake||!clear(item.p.x,item.p.z,min(item.reach,1.2)))return item.lain=0
   item.lain=(item.lain??0)+dt
   const {p}=item.home
   if(item.lain<LINGER||item.p.distanceTo(p)<1||vehicles.some(m=>hypot(m.p.x-p.x,m.p.z-p.z)<item.reach+2.5))return
   item.lain=0;home(item);item.dirty=false;settled.push(item)
 }
 function home(item){
   rest(item)
   item.p.copy(item.home.p);item.q.copy(item.home.q);item.moved=false
   item.draw?.(item.p,item.q,true)
 }
 // A vehicle is a moving solid here: a body box on four round tires.
 function carShape(model){
   const b=outline(model),mid=(b.rear-b.front)/2,half=(b.rear+b.front)/2
   if(model.id==='balsa-biplane')return [['box',[.08,.1,half],[0,0,mid]],['box',[b.w,.04,.3],[0,.1,.04]],['box',[b.w,.04,.3],[0,.62,.06]],['sphere',[.1],[-.47,-.78,-.8]],['sphere',[.1],[.47,-.78,-.8]]]
   if(model.id==='paper-plane')return [['box',[.05,.16,half],[0,.16,mid]],['box',[1,.04,.62],[0,.38,.85]],['box',[.76,.08,.14],[0,-.21,0]],['sphere',[.18],[-.38,-1.08,-.03]],['sphere',[.18],[.38,-1.08,-.03]]]
   if(model.body==='plane')return [['box',[.3,.36,half],[0,-.02,mid]],['box',[b.w,.05,.34],[0,.06,.05]],['sphere',[.16],[-.55,-.44,-.35]],['sphere',[.16],[.55,-.44,-.35]]]
   if(model.body==='heli')return [['box',[b.w,.86,half],[0,.06,mid]]]
   const w=model.droop-9.81/(4*model.spring),wide=model.halfWidth??max(model.track,model.rearTrack??0)/2,low=-min(.12,w*.5)
   return [['box',[wide,(b.high-low)*.5,half],[0,(b.high+low)*.5,mid]],
     ...model.corners.map(([x,z])=>['sphere',[model.radius*.98],[x,-w,z]])]
 }
 function drive(movers,dt){
   for(const [id,c] of cars)if(!movers.some(m=>m.id===id&&(m.model??m.shape)===c.kind)){destroy(c.body);cars.delete(id)}
   for(const m of movers){
     const kind=m.model??m.shape
     let c=cars.get(m.id)
     if(!c){
       const parts=m.model?carShape(m.model):m.shape
       c={kind,body:create(shapeOf(JSON.stringify(parts),parts),m.p,m.q,J.EMotionType_Kinematic,{friction:.5}),p:m.p.clone()}
       cars.set(m.id,c)
     }
     pos.Set(m.p.x,m.p.y,m.p.z);rot.Set(m.q.x,m.q.y,m.q.z,m.q.w)
     // Recoveries and course changes are jumps, not motion.
     if(c.p.distanceTo(m.p)>max(1.5,45*dt))bodies.SetPositionAndRotation(c.body.GetID(),pos,rot,J.EActivation_Activate)
     else bodies.MoveKinematic(c.body.GetID(),pos,rot,dt)
     c.p.copy(m.p)
   }
 }
 // Tires dig a stone out of the ground instead of waking everything around.
 function kicks(m,item){
   const {model}=m
   if(!model.radius||model.body==='heli'||model.body==='plane')return false
   const w=model.droop-9.81/(4*model.spring)
   return model.corners.some(([x,z])=>{
     out.set(x,-w-model.radius,z).applyQuaternion(m.q).add(m.p)
     return hypot(out.x-item.p.x,out.z-item.p.z)<model.width*.55+item.spec.size&&abs(out.y-item.home.p.y)<.45
   })
 }
 // The helicopter's magnet takes the nearest tin thing within REACH of its face and draws it
 // close. face: {p, up} of a magnet that is on and has no vehicle; null lets go.
 const REACH=1.1,metal=item=>(item.spec.sound??item.spec.kind)==='tin'&&!item.spec.kind?.startsWith('floor_')
 const crest=item=>{let top=-9;const at=(x,y,z)=>top=max(top,out.set(x,y,z).applyQuaternion(item.q).y)
   if(item.spec.solid)for(const h of item.spec.solid)for(let i=0;i<h.length;i+=3)at(h[i],h[i+1],h[i+2])
   else for(const [type,size,o] of item.spec.shapes)if(type==='sphere')top=max(top,out.set(...o).applyQuaternion(item.q).y+size[0]);else for(const s of [-1,1])at(o[0],o[1]+s*(type==='box'?size[1]:size[0]),o[2])
   return top}
 let held=null
 function lift(face,dt){
   if(held&&(!face||!held.body||held.p.distanceTo(face.p)>held.reach+2.2))held=null
   if(!face)return null
   if(!held){
     let best=REACH
     for(const item of loose)if(metal(item)&&item.body&&item.p.distanceToSquared(face.p)<(item.reach+REACH)**2){
       const gap=hypot(max(0,hypot(item.p.x-face.p.x,item.p.z-face.p.z)-item.reach*.7),face.p.y-item.p.y-crest(item))
       if(gap<best){best=gap;held=item}
     }
     if(!held)return null
   }
   const id=held.body.GetID(),pull=min(14,.35/max(.004,dt)),v=v0.copy(face.p).sub(held.p);v.y-=crest(held)+.03
   v.multiplyScalar(pull).clampLength(0,26)
   vec.Set(v.x,v.y,v.z);bodies.SetLinearVelocity(id,vec)
   const w=held.body.GetAngularVelocity();vec.Set(w.GetX()*.9,w.GetY()*.9,w.GetZ()*.9);bodies.SetAngularVelocity(id,vec)
   bodies.ActivateBody(id);held.own=true
   return held
 }
 // movers: [{id, own, model, p, q, yaw, v, omega}] and server toys as
 // [{id, shape, p, q}]. Returns how hard the driver's own vehicle was hit.
 function update(dt,movers){
   let hard=0
   if(dt<=0)return hard
   dt=min(dt,.1);clock+=dt
   const vehicles=movers.filter(m=>m.model),self=vehicles.find(m=>m.own)
   for(const f of flexes)if(bend(f,vehicles,dt,false,f.q))f.draw?.(f.p,f.q)
   for(const item of loose){
     if(clear&&item.moved)tidy(item,vehicles,dt)
     if(item.body)continue
     if(item.spec.again&&item.moved)standUp(item,vehicles)
     for(const m of vehicles){
       const dx=item.p.x-m.p.x,dz=item.p.z-m.p.z
       if(item.spec.kick&&!item.moved){
         if(dx*dx+dz*dz>5||!kicks(m,item))continue
         item.p.y+=item.spec.size*.8;item.moved=true
         wake(item,!!m.own)
         const kick=.35+.5*((item.index*7)%5)/5
         vec.Set(m.v.x*kick,min(3,.5+hypot(m.v.x,m.v.z)*.16),m.v.z*kick)
         bodies.SetLinearVelocity(item.body.GetID(),vec);bodies.ActivateBody(item.body.GetID())
         break
       }
       const reach=NEAR+hypot(m.v.x,m.v.z)*.12+(item.spec.wide??0)*.6
       if(dx*dx+dz*dz<reach*reach&&abs(item.p.y-m.p.y)<12){wake(item,!!m.own);break}
     }
   }
   // Neighbours must be there before a tumbling object reaches them.
   for(const a of [...active])if(a.awake)for(const item of loose)
     if(!item.body&&!(item.spec.kick&&!item.moved)&&abs(item.p.x-a.p.x)<max(3.4,a.reach+item.reach)&&abs(item.p.z-a.p.z)<max(3.4,a.reach+item.reach)&&item.low===a.low)wake(item,a.own)
   if(!active.size){
     if(cars.size)drive([],dt)
     return hard
   }
   drive(movers.filter(m=>m.model||[...active].some(a=>a.p.distanceToSquared(m.p)<40)),dt)
   for(const a of active)if(a.awake)floorUnder(a.p.x,a.p.z,a.low,max(1.7,min(a.reach,6)))
   world.Step(dt,min(6,ceil(dt*100)))
   let jx=0,jz=0,twist=0
   for(const a of [...active]){
     a.awake=a.body.IsActive()
     if(a.awake){
       const p=a.body.GetPosition(),q=a.body.GetRotation(),v=a.body.GetLinearVelocity()
       a.p.set(p.GetX(),p.GetY(),p.GetZ());a.q.set(q.GetX(),q.GetY(),q.GetZ(),q.GetW())
       v0.copy(a.v);a.v.set(v.GetX(),v.GetY(),v.GetZ())
       if(!Number.isFinite(a.p.x+a.p.y+a.p.z)||a.p.y<(a.low?-45:-4)){home(a);continue}
       a.moved=a.dirty=true
       const jolt=hypot(a.v.x-v0.x,a.v.y-v0.y,a.v.z-v0.z)
       if(self&&jolt>1.2&&clock>(a.heard??0)&&knocks.length<6&&a.p.distanceToSquared(self.p)<600){a.heard=clock+.09;knocks.push({kind:a.spec.sound??a.spec.kind,power:jolt,p:a.p})}
       a.draw?.(a.p,a.q)
       if(self&&a.p.distanceToSquared(self.p)<(a.reach+3)**2){
         a.own=true
         // What the object gained, the vehicle lost.
         const x=(a.v.x-v0.x)*a.spec.mass,z=(a.v.z-v0.z)*a.spec.mass
         if(x*self.v.x+z*self.v.z>0){
           jx+=x;jz+=z
           twist-=(a.p.z-self.p.z)*x-(a.p.x-self.p.x)*z
         }
         // Wedged against something solid: the vehicle stops too.
         const {core,lift=0}=a.spec
         if(core){
           const base=a.p.y-(lift?core:0),hit=overlap(self,a.p.x,a.p.z,core,base,base+core*2)
           if(hit&&hit.depth>.18){
             self.p.x+=hit.nx*(hit.depth-.18);self.p.z+=hit.nz*(hit.depth-.18)
             // Free objects are already moving off at the bumper's pace.
             hard=max(hard,a.v.x*hit.nx+a.v.z*hit.nz>0?strike(self,hit,Infinity,0):strike(self,hit,Infinity,0,a.v.x,a.v.z))
           }
         }
       }
     }else{
       if(a.dirty){a.dirty=false;if(a.own)settled.push(a)}
       if(!vehicles.some(m=>hypot(m.p.x-a.p.x,m.p.z-a.p.z)<NEAR+3+(a.spec.wide??0)*.6+hypot(m.v.x,m.v.z)*.15)&&![...active].some(b=>b.awake&&abs(b.p.x-a.p.x)<4&&abs(b.p.z-a.p.z)<4))rest(a)
     }
   }
   if(self&&(jx||jz)){
     const {v,model}=self,speed=hypot(v.x,v.z),loss=hypot(jx,jz)/model.mass
     const k=min(1,.3*speed/max(1e-6,loss))
     v.x-=jx*k/model.mass;v.z-=jz*k/model.mass
     if(self.omega&&model.wheelbase&&model.body!=='heli'&&model.body!=='plane')self.omega.y+=T.MathUtils.clamp(twist*k/(model.mass*model.inertia[1]),-.6,.6)
     hard=max(hard,loss*k)
   }
   if(tiles.size>72)for(const [id,tile] of tiles)if(tile.used<clock-4&&![...active].some(a=>{
     const key=floor(id/2),i=floor(key/1024)-512,j=key%1024-512
     return a.p.x>i*TILE-2&&a.p.x<(i+1)*TILE+2&&a.p.z>j*TILE-2&&a.p.z<(j+1)*TILE+2
   })){tile.bodies.forEach(destroy);tiles.delete(id)}
   return hard
 }
 // Would a lens here be inside something bulky?
 const bulky=loose.filter(o=>o.spec.core>1)
 const hides=(x,y,z)=>bulky.some(o=>o.spec.shapes[0][0]==='sphere'?(o.p.x-x)**2+(o.p.y-y)**2+(o.p.z-z)**2<(o.spec.shapes[0][1][0]+.25)**2:abs(o.p.x-x)<1.7&&abs(o.p.y-y)<1.7&&abs(o.p.z-z)<1.7&&(o.p.x-x)**2+(o.p.y-y)**2+(o.p.z-z)**2<3.2)
 const round=n=>Math.round(n*1000)/1000
 // Is something loose within `wide` and `long` of this place?
 const near=(x,z,wide,long)=>loose.some(({p,reach,spec})=>!spec.kick&&abs(p.x-x)<wide+min(reach,1.2)&&abs(p.z-z)<long+min(reach,1.2))
 return {items,update,lift,hides,knocks,near,
   get active(){return [...active].filter(a=>a.awake).length},
   // Resting places of objects this driver moved, a few at a time.
   report(){
     return settled.splice(0,8).filter(a=>!a.awake).map(a=>[a.index,...a.p.toArray(),...a.q.toArray()].map(round))
   },
   // Resting places from other drivers. Leave alone what is moving here.
   place(rows){
     for(const [index,...a] of rows){
       const item=items[index]
       if(!item?.home||item.awake&&item.own)continue
       rest(item)
       item.p.fromArray(a);item.q.fromArray(a,3).normalize();item.moved=!item.spec.again||item.p.distanceTo(item.home.p)>.01||item.q.angleTo(item.home.q)>.02;item.awake=item.dirty=false
       item.draw?.(item.p,item.q)
     }
   },
   // Back to where it started, for everybody.
   send(item){home(item);item.dirty=item.awake=false;settled.push(item)},
   reset(){
     settled=[]
     for(const item of loose)if(item.moved||item.body){item.awake=item.dirty=false;home(item)}
   },
   dispose(){
     for(const item of active)destroy(item.body)
     for(const {body} of cars.values())destroy(body)
     for(const tile of tiles.values())tile.bodies.forEach(destroy)
     for(const shape of shapes.values())shape.Release()
     for(const o of [vec,pos,rot,world])J.destroy(o)
     leave()
   }}
}
