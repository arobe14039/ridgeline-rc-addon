// Working undercarriages for the solid-axle trucks: motor, gearbox, transfer
// case, telescoping driveshafts, axles, steering, links and dampers.
// Every rigid piece is a bone of one skinned mesh, so a whole drivetrain costs
// two draw calls. drivetrain.js holds the matching wheel torque physics.
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {rich} from './weather.js'
const {PI,sin,cos,min,max,hypot,sign}=Math,tau=2*PI,V=T.Vector3
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
const vec=p=>new V(...p)

// Color, roughness, metalness. Stored per vertex, so one material covers all.
const tones={
 cast:[0x74777a,.58,.55],black:[0x34373b,.46,.35],nylon:[0x2b2e32,.62,.05],gearcase:[0xa2a7ab,.42,.7],
 steel:[0xb4b8bc,.27,.88],dark:[0x4d5156,.38,.75],brass:[0xc09a52,.32,.8],chrome:[0xd3d7da,.14,.95],
 red:[0xc3301a,.4,.3],blue:[0x1d5fae,.33,.6],rubber:[0x17181a,.8,0],frame:[0x26292d,.5,.4],
 green:[0x3f8f56,.6,0],yellow:[0xd9a321,.6,0],label:[0xd8d2c2,.6,0]
}
function material(){
 const m=new T.MeshStandardMaterial({vertexColors:true})
 m.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 finish;varying vec2 vFinish;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFinish=finish;')
  shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vFinish.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vFinish.y;')
 }
 m.customProgramCacheKey=()=>'driveline'
 return m
}
const metal=material()

// Collects geometry in the truck's own drawing units, grouped by bone.
class Kit{
 constructor(unit){this.unit=unit;this.names=['chassis'];this.core=[];this.fine=[]}
 on(bone,fine=false){
  let index=this.names.indexOf(bone)
  if(index<0)index=this.names.push(bone)-1
  return new Pen(this,index,fine?this.fine:this.core)
 }
 build(list){
  const g=mergeGeometries(list)
  g.boundingSphere=new T.Sphere(new V(),2.4)
  return g
 }
}
const frame=(origin,dir,up=Y)=>{
 const z=dir.clone().normalize(),x=new V().crossVectors(Math.abs(z.dot(up))>.999?X:up,z).normalize()
 return new T.Matrix4().makeBasis(x,new V().crossVectors(z,x),z).setPosition(origin)
}
class Pen{
 constructor(kit,bone,list){Object.assign(this,{kit,bone,list})}
 put(tone,geometry,matrix,crease=.62){
  let g=toCreasedNormals(geometry,crease)
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  if(matrix)g.applyMatrix4(matrix)
  g.scale(this.kit.unit,this.kit.unit,this.kit.unit)
  const n=g.attributes.position.count,[hex,rough,shine]=tones[tone],c=new T.Color(hex)
  const color=new Float32Array(n*3),finish=new Float32Array(n*2),skin=new Uint16Array(n*4),weight=new Float32Array(n*4)
  for(let i=0;i<n;i++){
   c.toArray(color,i*3);finish[i*2]=rough;finish[i*2+1]=shine;skin[i*4]=this.bone;weight[i*4]=1
  }
  g.setAttribute('color',new T.BufferAttribute(color,3));g.setAttribute('finish',new T.BufferAttribute(finish,2))
  g.setAttribute('skinIndex',new T.BufferAttribute(skin,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  this.list.push(g)
  return this
 }
 // Turned part. The profile is [radius,distance] with distance rising along dir.
 lathe(tone,origin,dir,profile,n=28,squash){
  const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n).rotateX(PI/2)
  if(squash)g.scale(squash[0],squash[1],1)
  return this.put(tone,g,frame(vec(origin),vec(dir)))
 }
 rod(tone,a,b,r,R=r,n=14){
  const d=vec(b).sub(vec(a)),l=d.length()
  return this.put(tone,new T.CylinderGeometry(R,r,l,n).rotateX(PI/2).translate(0,0,l/2),frame(vec(a),d))
 }
 hose(tone,r,...points){
  return this.put(tone,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),points.length*5,r,8),null,1.2)
 }
 block(tone,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z)
  return this.put(tone,new RoundedBoxGeometry(w,h,d,1,min(w,h,d)*.16),m,.3)
 }
 // Flat outline with a chamfer. axis x takes [z,y], y takes [x,z], z takes [x,y].
 plate(tone,axis,outline,[x,y,z],depth,bevel=depth*.08){
  const shape=new T.Shape(outline.map(([a,b])=>axis==='x'?new T.Vector2(-a,b):axis==='y'?new T.Vector2(a,-b):new T.Vector2(a,b)))
  const g=new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:1,curveSegments:8}).translate(0,0,bevel-depth/2)
  if(axis==='x')g.rotateY(PI/2)
  if(axis==='y')g.rotateX(-PI/2)
  return this.put(tone,g.translate(x,y,z),null,.3)
 }
 bolt(tone,at,dir,r,h=r){
  return this.put(tone,new T.CylinderGeometry(r,r,h,6).rotateX(PI/2).translate(0,0,h/2),frame(vec(at),vec(dir)))
 }
 bolts(tone,center,dir,radius,n,r,h=r,phase=0){
  const m=frame(vec(center),vec(dir))
  for(let i=0;i<n;i++){
   const a=phase+i*tau/n
   this.bolt(tone,new V(radius*cos(a),radius*sin(a),0).applyMatrix4(m).toArray(),dir,r,h)
  }
  return this
 }
 gear(tone,origin,dir,r,teeth,depth,holes=0){
  const outline=[],h=min(r*.16,tau*r/teeth*.62)
  for(let i=0;i<teeth;i++)for(const [f,k] of [[0,-1],[.22,-1],[.38,0],[.66,0],[.82,-1]]){
   const a=(i+f)*tau/teeth,R=r+k*h
   outline.push(new T.Vector2(R*cos(a),R*sin(a)))
  }
  const shape=new T.Shape(outline)
  for(let i=0;i<holes;i++){
   const a=i*tau/holes
   shape.holes.push(new T.Path().absarc(r*.56*cos(a),r*.56*sin(a),r*.17,0,tau,true))
  }
  return this.put(tone,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:5}).translate(0,0,-depth/2),frame(vec(origin),vec(dir)),.3)
 }
 coil(tone,r,wire,length,turns){
  const points=[]
  for(let i=0;i<=turns*12;i++){
   const t=i/(turns*12),a=t*turns*tau
   points.push(new V(r*cos(a),r*sin(a),length*t))
  }
  return this.put(tone,new T.TubeGeometry(new T.CatmullRomCurve3(points),turns*14,wire,6),null,1.4)
 }
}

// Frame rail that follows a kicked centerline of [z,y,height].
function rail(pen,tone,x,width,line){
 pen.plate(tone,'x',[...line.map(([z,y,h])=>[z,y+h/2]),...line.toReversed().map(([z,y,h])=>[z,y-h/2])],[x,0,0],width)
}
// Differential carrier with a bolted cover on one side and the pinion snout on
// the other, as on a Dana or AMC axle. Its pinion points along z*pin.
function carrier(kit,bone,{x,y=0,R,pin,tone,cover,studs=10}){
 const pen=kit.on(bone),fine=kit.on(bone,true),dir=[0,0,pin],at=[x,y,0]
 const scaled=list=>list.map(([r,z])=>[r*R,z*R])
 pen.lathe(cover,at,dir,scaled([[0,-.94],[.3,-.93],[.56,-.86],[.75,-.7],[.82,-.53],[1.03,-.52],[1.03,-.43]]),30)
 pen.lathe(tone,at,dir,scaled([[1,-.44],[1,-.31],[.9,-.28],[.9,.06],[.8,.36],[.52,.74],[.41,.92],[.41,1.16],[.49,1.18],[.49,1.32],[.24,1.33]]),30)
 // Webs that tie the pinion bearing to the ring gear housing.
 for(let i=0;i<4;i++){
  const a=PI/4+i*PI/2
  pen.block(tone,x+.62*R*cos(a),y+.62*R*sin(a),pin*.56*R,.1*R,.42*R,.86*R,0,0,a-PI/2)
 }
 fine.bolts('steel',[x,y,-pin*.51*R],[0,0,-pin],.93*R,studs,.07*R,.08*R,.2)
 fine.bolt('dark',[x+.42*R,y+.1*R,-pin*.9*R],[0,0,-pin],.1*R,.08*R)
 fine.bolts('steel',[x,y,pin*1.18*R],[0,0,-pin],.45*R,6,.05*R,.05*R)
 return pin*1.33*R
}
// Universal joint pair. The flange turns with the gearbox or pinion, the shaft
// yoke turns with the driveshaft, and the cross sits between them at the origin.
function flange(pen,s,away,tone='steel'){
 pen.lathe(tone,[0,0,0],[0,0,away],[[0,.62*s],[.88*s,.62*s],[.88*s,.95*s],[.55*s,1*s],[.55*s,1.6*s],[0,1.6*s]],18)
 for(const k of [-1,1]){
  pen.block(tone,k*.72*s,0,away*.28*s,.3*s,.72*s,1*s)
  pen.rod('dark',[k*.5*s,0,0],[k*.92*s,0,0],.27*s,.27*s,10)
 }
 pen.rod('chrome',[-.6*s,0,0],[.6*s,0,0],.19*s,.19*s,8)
}
function yoke(pen,s,away,tone='steel'){
 for(const k of [-1,1]){
  pen.block(tone,0,k*.72*s,away*.3*s,.72*s,.3*s,1.05*s)
  pen.rod('dark',[0,k*.5*s,0],[0,k*.92*s,0],.27*s,.27*s,10)
 }
 pen.rod('chrome',[0,-.6*s,0],[0,.6*s,0],.19*s,.19*s,8)
 pen.lathe(tone,[0,0,0],[0,0,away],[[0,.7*s],[.9*s,.7*s],[.9*s,.86*s],[.6*s,1.3*s],[.5*s,1.7*s],[0,1.7*s]],18)
}
// Rod with ball ends. lift bends it upward for ground clearance.
function linkage(kit,name,length,r,tone,lift=0){
 const pen=kit.on(name),e=r*2.6
 if(lift)pen.hose(tone,r,[0,0,e*.7],[0,0,length*.16],[0,lift,length*.3],[0,lift*1.1,length*.52],[0,lift*.7,length*.74],[0,0,length*.9],[0,0,length-e*.7])
 else pen.rod(tone,[0,0,e*.7],[0,0,length-e*.7],r,r,12)
 for(const [z,k] of [[0,1],[length,-1]]){
  pen.rod('nylon',[0,0,z+k*e*.4],[0,0,z+k*e*1.9],r*1.35,r*1.15,8)
  pen.lathe('nylon',[-r*1,0,z],[1,0,0],[[r*.8,0],[r*1.9,0],[r*1.9,r*2],[r*.8,r*2]],14)
  pen.rod('steel',[-r*1.7,0,z],[r*1.7,0,z],r*.8,r*.8,8)
 }
}
// 540-size motor with vent slots, end bell and leads. Points along dir.
function motor(kit,origin,dir,r,length,type){
 const pen=kit.on('chassis'),fine=kit.on('chassis',true),m=frame(vec(origin),vec(dir)),at=(x,y,z)=>new V(x,y,z).applyMatrix4(m).toArray()
 const can=type===1?'black':type===2?'blue':'gearcase'
 pen.lathe(can,origin,dir,[[0,0],[r*.93,0],[r,r*.08],[r,length*.8],[r*.94,length*.82],[0,length*.82]],32)
 pen.lathe(type===2?'black':'nylon',origin,dir,[[0,length*.8],[r*.97,length*.8],[r*.97,length*.93],[r*.8,length*.97],[r*.36,length*.97],[r*.36,length*1.05],[0,length*1.05]],32)
 if(type===2)for(let i=0;i<7;i++)pen.lathe('blue',origin,dir,[[r*.9,length*(.12+i*.09)],[r*1.09,length*(.12+i*.09)],[r*1.09,length*(.145+i*.09)],[r*.9,length*(.145+i*.09)]],28)
 else{
  pen.lathe(type===1?'red':'label',origin,dir,[[r*1.004,length*.3],[r*1.012,length*.3],[r*1.012,length*.58],[r*1.004,length*.58]],32)
  for(let i=0;i<3;i++){
   const a=i*tau/3+.4,p=at(r*.93*cos(a),r*.93*sin(a),length*.7)
   fine.put('rubber',new RoundedBoxGeometry(r*.5,r*.2,length*.13,1,r*.03),frame(vec(p),vec(dir)).multiply(new T.Matrix4().makeRotationZ(a+PI/2)),.3)
  }
 }
 for(const [k,tone] of [[-1,'red'],[1,'rubber']]){
  fine.bolt('brass',at(k*r*.5,0,length*.95),dir,r*.13,r*.3)
  fine.hose(tone,r*.09,at(k*r*.5,0,length*1.05),at(k*r*.6,r*.3,length*1.25),at(k*r*.4,r*1.0,length*1.2),at(k*r*.3,r*1.5,length*.95))
 }
 fine.bolts('dark',origin,vec(dir).negate().toArray(),r*.62,2,r*.1,r*.09,.5)
}
// Oil damper. The coil and rod stretch with the bones that carry them.
function damper(kit,id,{r,body,coil,tone},length){
 const top=kit.on(id+'body'),low=kit.on(id+'rod')
 top.lathe('dark',[0,0,0],[0,0,1],[[0,-.2*r],[r*.7,-.2*r],[r*.7,.7*r],[r*1.12,.75*r],[r*1.12,1.7*r],[r,1.75*r],[0,1.75*r]],18)
 top.lathe(coil?'gearcase':'black',[0,0,0],[0,0,1],[[r*.9,1.7*r],[r,1.75*r],[r,body-r*.7],[r*1.1,body-r*.6],[r*1.1,body],[r*.4,body+r*.1],[0,body+r*.1]],18)
 top.rod('steel',[-r*1.3,0,0],[r*1.3,0,0],r*.36,r*.36,8)
 // The shaft has length one and is scaled to fit.
 kit.on(id+'shaft').rod('chrome',[0,0,0],[0,0,1],r*.34,r*.34,10)
 low.rod('steel',[-r*1.3,0,0],[r*1.3,0,0],r*.36,r*.36,8)
 low.lathe('nylon',[0,0,0],[0,0,-1],[[0,-.7*r],[r*.7,-.7*r],[r*.7,.6*r],[r*.45,1.1*r],[0,1.1*r]],14)
 if(coil){
  top.lathe('dark',[0,0,2*r],[0,0,1],[[r*.9,-.35*r],[coil*1.14,-.3*r],[coil*1.14,.1*r],[r*.9,.15*r]],20)
  low.lathe('dark',[0,0,-1.25*r],[0,0,1],[[r*.4,-.35*r],[coil*1.14,-.3*r],[coil*1.14,.1*r],[r*.4,.15*r]],20)
  kit.on(id+'coil').coil(tone,coil,r*.26,length,8)
 }
}

// Shared assembly. Each spec below supplies its own housings and gearbox.
function assemble(model,spec){
 const u=spec.unit,kit=new Kit(u),s=spec,half=[model.track/2/u,(model.rearTrack??model.track)/2/u]
 const inset=model.width/2/u+s.gap
 const links=[],shafts=[],dampers=[],spinners=[],ride=9.81/(4*model.spring)-model.droop-model.offset
 const hubY=ride/u,axleZ=model.wheelbase/2/u
 const reach=(bone,p)=>bone==='chassis'?vec(p):vec(p).add(new V(0,hubY,bone==='axle0'?-axleZ:axleZ))
 const link=(name,a,b,r,tone,lift)=>{
  const length=reach(...a).distanceTo(reach(...b))
  linkage(kit,name,length,r,tone,lift)
  links.push({name,a:[a[0],vec(a[1]).multiplyScalar(u)],b:[b[0],vec(b[1]).multiplyScalar(u)],length:length*u})
 }
 const pins=[half[0]-inset,half[1]-inset]
 for(const end of [0,1]){
  const pin=end?-1:1,bone='axle'+end,a=s.axles[end]
  const nose=s.axle(kit,bone,{...a,pin,end,pin0:pins[end]})
  const J=s.joint,out=a.output,tip=[a.x,a.y??0,nose+pin*1.5*J]
  const from='out'+end,to='pinion'+end
  flange(kit.on(from),J,pin);flange(kit.on(to),J,-pin)
  const start=vec(out).add(new V(0,0,-pin*1.5*J)),L=start.distanceTo(reach(bone,tip))
  // Splined slip joint: the slim shaft slides inside the large tube.
  const outer=kit.on('tube'+end),inner=kit.on('spline'+end)
  yoke(outer,J,1);yoke(inner,J,-1)
  const cut=L*.56,w=s.shaft
  outer.lathe(s.shaftTone,[0,0,0],[0,0,1],[[0,1.5*J],[w,1.6*J],[w,cut-w*1.2],[w*1.22,cut-w*1.1],[w*1.22,cut],[w*.72,cut],[w*.72,cut-w]],20)
  outer.block('steel',0,w*1.02,2.6*J,w*.8,w*.22,w*1.1)
  inner.gear('steel',[0,0,-L*.37],[0,0,1],w*.76,12,L*.62)
  shafts.push({from,to,tube:'tube'+end,spline:'spline'+end,axle:bone,length:L*u,a:start.multiplyScalar(u),b:vec(tip).multiplyScalar(u)})
  for(const side of [-1,1]){
   const id='damper'+end+(side>0?'R':'L'),x=min(s.damper.x,pins[end]-s.damper.clear)
   const topAt=[side*s.damper.top[0],s.damper.top[1],(end?1:-1)*axleZ+pin*s.damper.top[2]]
   const spring=vec(topAt).distanceTo(reach(bone,[side*x,s.damper.foot[0],pin*s.damper.foot[1]]))-3.4*s.damper.r
   damper(kit,id,s.damper,spring)
   dampers.push({id,axle:bone,spring:spring*u,a:vec(topAt).multiplyScalar(u),b:new V(side*x,s.damper.foot[0],pin*s.damper.foot[1]).multiplyScalar(u),
    body:s.damper.body*u,r:s.damper.r*u,coil:!!s.damper.coil})
   kit.on(bone).block(s.bracket,side*x,s.damper.foot[0]*.5+(a.y??0)*.5,pin*s.damper.foot[1]*.6,s.damper.r*1.2,Math.abs(s.damper.foot[0]-(a.y??0))+s.damper.r*2,s.damper.foot[1]*.9+s.damper.r)
  }
 }
 // Steering: a knuckle on each kingpin, a tie rod between them and a drag link
 // from the servo or steering box to the passenger side.
 const arm=s.steer.arm,rest=side=>new V(side*(pins[0]-s.steer.inboard),s.steer.y,arm)
 for(const side of [-1,1]){
  const name=side<0?'knuckleL':'knuckleR'
  s.knuckle(kit,name,side)
  const pen=kit.on(name)
  pen.plate(s.steer.tone,'y',[[-side*s.steer.inboard-.8*s.steer.w,arm-s.steer.w],[-side*s.steer.inboard+.8*s.steer.w,arm-s.steer.w],[side*s.steer.root,0],[-side*s.steer.w*.3,0]],[0,s.steer.y-s.steer.r*1.3,0],s.steer.r*1.1)
  pen.rod('steel',[-side*s.steer.inboard,s.steer.y-s.steer.r*2.4,arm],[-side*s.steer.inboard,s.steer.y+s.steer.r*(side>0?4.4:1.8),arm],s.steer.r*.7,s.steer.r*.7,8)
 }
 const span=rest(1).x*2,horn=s.steer.horn
 linkage(kit,'tie',span,s.steer.r,s.steer.rodTone)
 const hornTip=new V(0,-s.steer.drop,0)
 kit.on('horn').plate(s.steer.tone,'z',[[-.28,.14],[.28,.14],[.17,-1.12],[-.17,-1.12]].map(p=>p.map(n=>n*s.steer.drop)),[0,0,0],s.steer.r*1.2)
 kit.on('horn').rod('steel',[0,0,-s.steer.r],[0,0,s.steer.r*2],s.steer.r*1.1,s.steer.r*1.1,10)
 kit.on('horn').rod('steel',[0,-s.steer.drop,-s.steer.r*1.4],[0,-s.steer.drop,s.steer.r*1.4],s.steer.r*.6,s.steer.r*.6,8)
 const dragEnd=rest(1).add(new V(0,s.steer.r*3.4,0))
 const dragLength=vec(horn).add(hornTip).distanceTo(dragEnd.clone().add(new V(0,hubY,-axleZ)))
 linkage(kit,'drag',dragLength,s.steer.r,s.steer.rodTone)
 s.build(kit,{link,pins,axleZ,hubY,model,spin:(name,at,axis,ratio)=>spinners.push({name,at:vec(at).multiplyScalar(u),axis,ratio})})
 const steering={pin:pins[0]*u,arm:arm*u,in:s.steer.inboard*u,y:s.steer.y*u,horn:vec(horn).multiplyScalar(u),drop:s.steer.drop*u,span:span*u,drag:dragLength*u,up:s.steer.r*3.4*u}
 return {names:kit.names,core:kit.build(kit.core),fine:kit.build(kit.fine),links,shafts,dampers,spinners,steering,unit:u}
}

// ---- Summit: portal axles, four links and a two-speed box, as on a TRX-4 class crawler.
const stadium=(r,R,h,n=10)=>{
 const p=[]
 for(let i=0;i<=n;i++)p.push([-r*cos(i*PI/n),-r*sin(i*PI/n)])
 for(let i=0;i<=n;i++)p.push([R*cos(i*PI/n),h+R*sin(i*PI/n)])
 return p
}
const circle=(x,y,r,n=20)=>Array.from({length:n},(_,i)=>[x+r*cos(i*tau/n),y+r*sin(i*tau/n)])
const lift=.1
function portal(kit,bone,side,at){
 const pen=kit.on(bone),fine=kit.on(bone,true)
 // Drop box: the input gear sits on top, the wheel stub below it.
 pen.plate('nylon','x',stadium(.098,.076,lift),[at+side*.012,0,0],.062,.008)
 pen.plate('gearcase','x',stadium(.082,.061,lift),[at-side*.024,0,0],.02,.005)
 pen.rod('steel',[at+side*.03,0,0],[at+side*.09,0,0],.036,.036,16)
 for(const y of [-.03,.03,.07])pen.block('nylon',at-side*.034,y,0,.008,.007,.125)
 for(let i=0;i<8;i++){
  const a=i*PI/4+PI/8,top=sin(a)>0
  fine.bolt('steel',[at-side*.034,(top?lift:0)+(top?.068:.089)*sin(a),(top?.068:.089)*cos(a)],[-side,0,0],.0085,.008)
 }
}
const summit={
 unit:1,gap:-.012,joint:.03,shaft:.021,shaftTone:'dark',bracket:'nylon',
 axles:[{x:.09,y:lift,output:[.09,-.12,-.19]},{x:.09,y:lift,output:[.09,-.12,.2]}],
 damper:{r:.03,coil:.047,tone:'red',body:.2,x:.43,clear:.16,top:[.4,.335,.1],foot:[.03,.075]},
 steer:{arm:-.155,inboard:.03,y:.045,r:.0125,w:.02,root:.03,tone:'gearcase',rodTone:'steel',horn:[-.15,.075,-1.115],drop:.1},
 axle(kit,bone,{x,pin,end,pin0}){
  const pen=kit.on(bone),fine=kit.on(bone,true),R=.1
  const nose=carrier(kit,bone,{x,y:lift,R,pin,tone:'nylon',cover:'gearcase',studs:8})
  for(const s of [-1,1]){
   const from=x+s*.075,to=s*(pin0-(end?.02:.045))
   pen.rod('nylon',[from,lift,0],[x+s*.15,lift,0],.074,.047,18)
   pen.rod('nylon',[x+s*.14,lift,0],[to,lift,0],.043,.043,18)
   pen.lathe('nylon',[to-s*.03,lift,0],[s,0,0],[[.043,0],[.062,.002],[.062,.022],[.043,.03]],18)
   for(const z of [-.034,.034])pen.block('nylon',(x+s*.14+to)/2,lift-.012,z,Math.abs(to-x-s*.14)*.96,.03,.012)
   // Lower link and truss brackets.
   for(const k of [-1,1])pen.plate('nylon','x',[[pin*-.035,lift],[pin*.035,lift],[pin*.075,.03],[pin*.045,.012]],[s*.33+k*.021,0,0],.01)
   if(end)portal(kit,bone,s,s*pin0)
   else{
    // C-hub cradling the steering knuckle at the kingpins.
    for(const y of [-.105,.105])pen.plate('nylon','y',circle(0,0,.036,14),[s*(pin0-.012),lift+y*.86,0],.022,.004)
    pen.plate('nylon','x',[[-.03,.18],[.03,.18],[.055,.1],[.03,.02],[-.03,.02],[-.055,.1]],[s*(pin0-.05),0,0],.024,.005)
    for(const y of [.185,.015])pen.block('nylon',s*(pin0-.032),y,0,.05,.018,.055)
    fine.bolt('steel',[s*(pin0-.012),lift+.101,0],[0,1,0],.013,.012)
    fine.bolt('steel',[s*(pin0-.012),lift-.101,0],[0,-1,0],.013,.012)
   }
  }
  pen.plate('gearcase','z',[[-.3,.14],[-.24,.142],[-.1,.2],[.17,.215],[.26,.145],[.3,.14],[.3,.125],[-.3,.125]],[0,0,0],.05,.006)
  for(const bx of [-.2,-.05,.09,.2])fine.bolt('steel',[bx,.15,.025],[0,0,1],.009,.008)
  return nose
 },
 knuckle(kit,name,side){portal(kit,name,side,0)},
 build(kit,{link,axleZ,model,spin}){
  const pen=kit.on('chassis'),fine=kit.on('chassis',true)
  for(const s of [-1,1]){
   rail(pen,'frame',s*.27,.045,[[-1.4,.05,.08],[-1.16,.06,.08],[-1.06,.13,.055],[-.8,.13,.055],[-.66,.005,.085],[.66,.005,.085],[.8,.13,.055],[1.06,.13,.055],[1.16,.06,.08],[1.4,.05,.08]])
   for(const end of [-1,1]){
    // Shock hoops bolted over each axle.
    pen.hose('frame',.017,[s*.29,.12,end*axleZ-.17],[s*.36,.24,end*axleZ-.13],[s*.4,.345,end*axleZ-.05],[s*.4,.345,end*axleZ+.05],[s*.36,.24,end*axleZ+.13],[s*.29,.12,end*axleZ+.17])
    pen.rod('steel',[s*.36,.335,end*(axleZ-.1)],[s*.44,.335,end*(axleZ-.1)],.012)
    pen.block('dark',s*.235,-.02,end*.34,.03,.06,.05)
    pen.block('dark',s*.235,-.13,end*.2,.018,.09,.05)
    fine.bolt('steel',[s*.246,-.155,end*.2],[s,0,0],.014,.01)
    for(const z of [.62,.5,.4,.25,.12])fine.bolt('steel',[s*.293,.005,end*z],[s,0,0],.01,.008)
   }
  }
  for(const z of [-1.32,-.62,.62,1.32])pen.block('frame',0,Math.abs(z)>1?.05:.012,z,.52,.042,.05)
  // Two-speed gearbox with a dropped passenger-side output.
  const side=[[-.14,.0],[-.15,-.15],[-.115,-.195],[.125,-.195],[.165,-.155],[.165,-.03],[.11,.07],[-.1,.07]]
  pen.plate('nylon','x',side,[.03,0,0],.21,.012)
  for(const x of [-.035,.095])pen.plate('gearcase','x',side.map(([z,y])=>[z*1.06,(y+.06)*1.05-.06]),[x,0,0],.012,.003)
  for(const s of [-1,1])for(const z of [-.09,-.03,.03,.09])pen.block('nylon',.03+s*.108,-.07,z,.014,.2,.012)
  for(const x of [-.035,.095])for(const [z,y] of side)fine.bolt('steel',[x+.006,y*.95-.003,z*.96],[1,0,0],.01,.009)
  for(const k of [-1,1])pen.lathe('gearcase',[.09,-.12,k*.14],[0,0,k],[[.052,0],[.052,.022],[.036,.03],[.036,.052],[.018,.053]],20)
  // Selector fork and its servo on the frame.
  pen.rod('steel',[-.05,-.02,.15],[-.05,-.02,.25],.009)
  pen.block('black',-.19,.02,.27,.075,.07,.13)
  fine.rod('steel',[-.05,-.02,.25],[-.17,-.02,.3],.006)
  fine.block('label',-.151,.02,.27,.002,.04,.08)
  // Exposed pinion and spur on the motor plate.
  spin('spur',[.0,.045,-.176],'z',2.4);spin('pinion',[-.119,.045,-.176],'z',-10.4)
  kit.on('spur').gear('nylon',[0,0,0],[0,0,1],.099,44,.02,5).lathe('dark',[0,0,-.02],[0,0,1],[[0,0],[.028,0],[.028,.04],[0,.04]],14)
  kit.on('pinion').gear('brass',[0,0,0],[0,0,1],.023,11,.026)
  pen.plate('gearcase','z',[...circle(-.119,.045,.086,18).slice(3,16),[-.02,-.045],[.03,.03],[.02,.075],[-.03,.09]],[0,0,-.203],.014,.003)
  pen.block('gearcase',-.13,-.055,-.17,.05,.016,.08)
  motor(kit,[-.119,.045,-.21],[0,0,-1],.079,.27,model.pick?.motor??0)
  // Skid straps under the gearbox leave the case and yokes in view.
  for(const z of [-.115,.13]){
   pen.block('gearcase',0,-.207,z,.4,.016,.052)
   for(const s of [-1,1])pen.rod('gearcase',[s*.19,-.205,z],[s*.27,-.04,z],.016)
   for(const x of [-.12,.12])fine.bolt('steel',[x,-.214,z],[0,-1,0],.013,.008)
  }
  // Steering servo ahead of the axle, speed controller and receiver.
  pen.block('black',-.15,.085,-1.2,.09,.1,.14);pen.block('black',-.15,.085,-1.21,.12,.016,.06)
  pen.block('frame',-.15,.03,-1.21,.2,.014,.16)
  fine.block('label',-.104,.085,-1.2,.002,.05,.09)
  pen.block('blue',.2,.075,.42,.1,.06,.17)
  for(let i=0;i<6;i++)fine.block('gearcase',.2,.112,.35+i*.028,.09,.016,.008)
  fine.hose('red',.007,[.2,.08,.33],[.12,.09,.26],[.0,.1,.12],[-.08,.12,-.2],[-.1,.13,-.42])
  fine.hose('rubber',.007,[.18,.08,.33],[.09,.1,.26],[-.03,.11,.12],[-.11,.13,-.2],[-.13,.14,-.42])
  for(const s of [-1,1]){
   link('lowF'+s,['chassis',[s*.215,-.165,-.2]],['axle0',[s*.33,.03,.06]],.0145,'gearcase',.012)
   link('lowR'+s,['chassis',[s*.215,-.165,.2]],['axle1',[s*.33,.03,-.06]],.0145,'gearcase',.012)
   link('upR'+s,['chassis',[s*.235,-.03,.34]],['axle1',[s*.075,.225,-.01]],.0125,'gearcase')
  }
  link('upF',['chassis',[.235,-.03,-.34]],['axle0',[.21,.175,.01]],.0125,'gearcase')
  link('panhard',['chassis',[.25,.05,-.83]],['axle0',[-.24,.155,.11]],.0125,'gearcase')
  pen.block('frame',.25,.06,-.83,.03,.09,.04)
  kit.on('axle0').block('nylon',-.24,.14,.06,.03,.05,.11)
 }
}

// ---- K10: molded chassis, transverse motor and worm-drive gearbox of the SCX30.
const k10={
 joint:1.35,shaft:.95,gap:.6,shaftTone:'black',bracket:'nylon',
 axles:[{x:0,output:[0,24,-14.5]},{x:0,output:[0,24,13]}],
 damper:{r:1.35,coil:2.25,tone:'steel',body:10,x:15.6,clear:5.6,top:[14.4,46,4.6],foot:[1.2,4]},
 steer:{arm:-7.8,inboard:.6,y:1,r:.62,w:1,root:1.6,tone:'nylon',rodTone:'steel',horn:[-6.5,29.5,-57.4],drop:5.5},
 axle(kit,bone,{x,pin,end,pin0}){
  const pen=kit.on(bone),fine=kit.on(bone,true),R=5
  const nose=carrier(kit,bone,{x,R,pin,tone:'black',cover:end?'black':'black',studs:8})
  // Ramped belly lets the housing slide over rocks.
  pen.plate('black','x',[[-4.6,-1.5],[4.6,-1.5],[2.6,-5.3],[-2.6,-5.3]],[x,0,0],4.4,.5)
  for(const s of [-1,1]){
   const to=s*(pin0-(end?.2:1.8))
   pen.rod('black',[x+s*3.6,0,0],[x+s*7.4,0,0],3.7,2.3,18)
   pen.rod('black',[x+s*7,0,0],[to,0,0],2,2,18)
   pen.block('black',s*11.5,-1.9,0,8,1,2)
   for(const k of [-1,1])pen.plate('black','x',[[pin*-1.2,1],[pin*1.4,1],[pin*3.8,-1],[pin*2.8,-2.6],[0,-2.2]],[s*13+k*.95,0,0],.55,.08)
   if(end){
    pen.lathe('black',[to-s*1.4,0,0],[s,0,0],[[2,0],[3.6,.1],[3.6,1.3],[2.6,1.8],[2.6,3.4],[0,3.4]],20)
    fine.bolts('steel',[to-s*1.35,0,0],[-s,0,0],3,5,.42,.4)
   }else{
    pen.plate('black','x',[[-1.6,4.4],[1.6,4.4],[2.7,0],[1.6,-4.4],[-1.6,-4.4],[-2.7,0]],[to-s*.2,0,0],1.3,.25)
    for(const y of [-4,4]){
     pen.block('black',s*(pin0-.4),y,0,3.4,1,3.1)
     fine.bolt('steel',[s*pin0,y+sign(y)*.5,0],[0,sign(y),0],.72,.5)
    }
   }
  }
  // Upper link towers, with the two ball positions of the rear housing.
  for(const s of [-1,1])pen.plate('black','x',[[-1.6,2],[1.6,2],[1,6.6],[-1,6.6]],[s*4.4,0,0],1.3,.2)
  return nose
 },
 knuckle(kit,name,side){
  const pen=kit.on(name),fine=kit.on(name,true)
  pen.lathe('black',[-side*.9,0,0],[side,0,0],[[1.6,0],[2.9,.1],[3.3,.9],[3.3,2.2],[2.2,2.6],[2.2,4],[0,4]],20)
  pen.rod('black',[0,-3.3,0],[0,3.3,0],1.35,1.35,12)
  fine.bolts('steel',[-side*.85,0,0],[-side,0,0],2.3,4,.36,.35,.78)
 },
 build(kit,{link,axleZ,model,spin}){
  const pen=kit.on('chassis'),fine=kit.on('chassis',true)
  for(const s of [-1,1]){
   rail(pen,'frame',s*10,1.9,[[-71,32,3.6],[-61,33.6,3.6],[-55,35.2,3.2],[-43,35.2,3.2],[-33,30.5,3.8],[-26,28.6,4],[26,28.6,4],[35,30.5,3.8],[43,35.2,3.2],[56,35.2,3.2],[62,33.6,3.6],[80,32,3.6]])
   for(const end of [-1,1]){
    const z=end*(axleZ-4.6)
    // Molded shock tower with its row of mounting holes.
    pen.plate('frame','z',[[s*9.6,33.7],[s*11.6,33.7],[s*16,44.5],[s*16,47.4],[s*12.6,47.4],[s*9.6,39]],[0,0,z+end*2.6],1.4,.2)
    for(let i=0;i<3;i++)fine.bolt('dark',[s*(12+i*1.0),39.5+i*2.4,z+end*1.8],[0,0,-end],.5,.3)
    pen.rod('steel',[s*14.4,46,z+end*2.6],[s*14.4,46,z-end*1.2],.55)
   }
   for(const z of [-21,-9,6,20])fine.bolt('steel',[s*11,28.6,z],[s,0,0],.6,.4)
  }
  for(const z of [-68,-24,24,38,76])pen.block('frame',0,Math.abs(z)>60?32.5:Math.abs(z)>30?33:29.3,z,19,2.2,2.6)
  // One-piece gearbox: worm and output gears low, motor mount up front.
  const low=[[-12,20],[-13.5,22],[-13.5,29],[-12,31],[9,31],[12,28],[12,22],[10,20]]
  pen.plate('nylon','x',low,[0,0,0],10.6,.7)
  pen.plate('nylon','x',[[-10,31],[-27,31.1],[-28.4,46],[-38,46],[-38.6,33],[-32,29.4],[-20,27.4],[-10,27]],[0,0,0],7.4,.6)
  pen.plate('gearcase','x',low.map(([z,y])=>[z*1.05,(y-25.5)*1.06+25.5]),[0,0,0],.9,.15)
  for(const s of [-1,1]){
   for(const z of [-9,-4.5,0,4.5,8.5])pen.block('nylon',s*5.4,25,z,.6,8.6,.7)
   for(const [z,y] of [[-11.4,21.8],[-11.4,29],[9,21.8],[9.5,28.6],[-1,20.9]])fine.bolt('steel',[s*5.4,y,z],[s,0,0],.62,.45)
   for(const [z,y] of [[-36,44],[-36,35],[-23,29.6]])fine.bolt('steel',[s*3.7,y,z],[s,0,0],.6,.45)
  }
  // Worm housing bulge across the box.
  pen.rod('nylon',[-6,28,-3],[6,28,-3],2.5,2.5,18)
  for(const s of [-1,1])pen.lathe('brass',[s*6,28,-3],[s,0,0],[[1.7,0],[1.7,.5],[.7,.6],[0,.6]],16)
  for(const [z,k] of [[-13.4,-1],[12,1]])pen.lathe('gearcase',[0,24,z],[0,0,k],[[2.7,-.4],[2.7,.5],[1.9,.8],[1.9,1.4],[.8,1.5]],18)
  motor(kit,[3.8,40.4,-33],[1,0,0],4.9,14,model.pick?.motor??0)
  spin('spur',[-5.6,35.2,-33],'x',2.6);spin('pinion',[-5.6,40.4,-33],'x',-9)
  kit.on('spur').gear('nylon',[0,0,0],[1,0,0],4,30,1.5,4).rod('steel',[-1.2,0,0],[2,0,0],.6)
  kit.on('pinion').gear('brass',[0,0,0],[1,0,0],1.25,10,1.9)
  // Skid plate rails, electronics slider on the right and battery on the left.
  for(const z of [-9,7]){
   pen.block('gearcase',0,19.4,z,15.6,.8,3)
   for(const s of [-1,1]){
    pen.rod('gearcase',[s*7.4,19.5,z],[s*10,27,z],.95)
    fine.bolt('steel',[s*4,19,z],[0,-1,0],.7,.4)
   }
  }
  for(const s of [-1,1]){
   pen.block('frame',s*18.6,28.1,-5,13.4,.9,31)
   pen.rod('frame',[s*25.2,28.6,-20.5],[s*25.2,28.6,10.5],.95)
   for(const z of [-16,-5,6])pen.block('frame',s*14,27.3,z,8,1,1.4)
  }
  pen.block('blue',-17.6,30,-4.5,9.6,3,24)
  fine.block('label',-17.6,28.4,-4.5,6,.2,14)
  pen.block('nylon',17.6,29.9,-6,9.2,2.8,19)
  fine.block('green',17.6,28.4,-6,7,.2,14)
  fine.hose('red',.35,[17,30.6,-15],[13,33.6,-22],[15,37,-27],[17,40,-31])
  fine.hose('rubber',.35,[18.4,30.6,-15],[14.6,33.4,-22],[16.4,37,-28],[18,39,-33])
  // Steering servo between the rails.
  pen.block('black',-4.6,30.4,-62.4,5.2,6.4,9.4);pen.block('black',-4.6,31,-60.6,8.4,1,2)
  fine.block('label',-4.6,30.4,-67.2,3.4,3.6,.2)
  pen.block('frame',0,33,-62.4,19,1.3,6)
  for(const s of [-1,1]){
   for(const end of [0,1]){
    const d=end?1:-1
    link('low'+end+s,['chassis',[s*7.6,21,d*11.5]],['axle'+end,[s*13,-1.4,-d*3]],.8,'black',end?1.9:1.1)
    link('up'+end+s,['chassis',[s*7.3,28.3,d*15]],['axle'+end,[s*4.4,5.8,0]],.68,'steel')
    pen.block('nylon',s*7.4,22.4,d*10.6,1.4,4,3)
    pen.block('nylon',s*7.8,28.4,d*14,2.8,2.4,3)
   }
  }
 }
}

// ---- CJ-5: gearbox, cast transfer case and offset front axle of the 1976 Jeep,
// turned by an RC motor where the engine would sit. Drawn in inches.
const jeep={
 joint:1.5,shaft:.98,gap:.55,shaftTone:'gearcase',bracket:'black',
 axles:[{x:8,output:[8,-.6,-1.6]},{x:0,output:[0,2.4,15.4]}],
 damper:{r:1.08,coil:0,body:9.5,x:17.3,clear:3.2,top:[16.4,15.5,6.5],foot:[-1.1,4.2]},
 steer:{arm:-7.4,inboard:.7,y:.6,r:.52,w:1,root:1.6,tone:'cast',rodTone:'dark',horn:[-9.4,6.4,-49.6],drop:4.6},
 axle(kit,bone,{x,pin,end,pin0}){
  const pen=kit.on(bone),fine=kit.on(bone,true),R=end?5.1:4.5
  // Round-cover AMC 20 behind, Dana 30 in front.
  const nose=carrier(kit,bone,{x,R,pin,tone:'cast',cover:'black',studs:end?12:10})
  for(const s of [-1,1]){
   const to=s*(pin0-(end?.1:1.7)),r=end?1.4:1.25
   pen.rod('cast',[x+s*R*.7,0,0],[x+s*R*1.28,0,0],R*.5,r*1.18,18)
   pen.rod('black',[x+s*R*1.2,0,0],[to,0,0],r,r,18)
   // Leaf spring perch.
   pen.block('black',s*14.5,-1.5,0,2.9,1.5,4.6)
   if(end){
    // Backing plate and finned drum brake.
    pen.lathe('black',[to-s*.5,0,0],[s,0,0],[[1.4,0],[2.1,.05],[2.1,.35],[5.5,.5],[5.6,.8],[0,.8]],36)
    fine.bolts('steel',[to-s*.35,0,0],[-s,0,0],1.75,4,.24,.24,.78)
    pen.lathe('cast',[to+s*.3,0,0],[s,0,0],[[5.4,0],[5.4,.3],[5.1,.35],[5.1,.6],[5.4,.65],[5.4,.95],[5.1,1],[5.1,1.25],[5.2,1.5],[0,1.5]],36)
    fine.hose('dark',.12,[to-s*.4,1.6,-1.4],[to-s*2.4,1.7,-.6],[x+s*7,1.8,.2],[x+s*3,4,1.5],[x,5.3,-.6])
   }else{
    // Open knuckle yoke with ball joints.
    pen.plate('cast','x',[[-1,3.5],[1,3.5],[1.7,0],[1,-3.5],[-1,-3.5],[-1.7,0]],[to-s*.2,0,0],1.1,.2)
    for(const y of [-3.2,3.2]){
     pen.block('cast',s*(pin0-.8),y,0,2.9,.9,2.1)
     fine.bolt('steel',[s*pin0,y+sign(y)*.45,0],[0,sign(y),0],.55,.55)
    }
   }
  }
  return nose
 },
 knuckle(kit,name,side){
  const pen=kit.on(name),fine=kit.on(name,true)
  pen.rod('cast',[0,-2.7,0],[0,2.7,0],1.05,1.05,12)
  pen.lathe('cast',[-side*.2,0,0],[side,0,0],[[1.4,-.6],[2.2,-.5],[2.4,.3],[0,.3]],20)
  // Dust shield, rotor and caliper.
  pen.lathe('steel',[side*.55,0,0],[side,0,0],[[2,0],[5.2,0],[5.2,.2],[4.6,.22],[4.6,.42],[5.2,.44],[5.2,.64],[0,.64]],40)
  pen.plate('cast','x',[[2.9,-2.6],[5.6,-2.2],[6.2,0],[5.6,2.2],[2.9,2.6],[3.3,0]],[side*.55,0,0],1.7,.25)
  fine.bolts('steel',[-side*.7,0,0],[-side,0,0],1.7,6,.24,.24)
 },
 build(kit,{axleZ,model,spin}){
  const pen=kit.on('chassis'),fine=kit.on('chassis',true)
  for(const s of [-1,1]){
   rail(pen,'frame',s*13,2,[[-67.5,3.4,3.6],[-58,3.4,3.6],[-52,5.6,3.1],[-31,5.6,3.1],[-24,1.2,4],[25,1.2,4],[32,5,3.1],[52,5,3.1],[58,2.6,3.8],[67.5,2.6,3.8]])
   for(const end of [-1,1]){
    pen.plate('frame','x',[[end*(axleZ-10.5),6.5],[end*(axleZ-4),6.5],[end*(axleZ-5.4),16.4],[end*(axleZ-7.8),16.4]],[s*14.6,0,0],.6,.08)
    pen.rod('steel',[s*14.4,15.5,end*(axleZ-6.5)],[s*17.6,15.5,end*(axleZ-6.5)],.45)
   }
   for(const z of [-20,-12,-4,12,20])fine.bolt('steel',[s*14,1.2,z],[s,0,0],.36,.3)
  }
  for(const z of [-65,-27,27,64])pen.block('frame',0,Math.abs(z)>40?3:2.6,z,25,2.4,2.4)
  // Motor cradle and reduction gears in place of the engine.
  const plate=[...circle(0,10.6,4.7,20).slice(0,11),[-5.4,8.4],[-3.4,1.2],[3.4,1.2],[5.4,8.4]]
  pen.plate('gearcase','z',plate,[0,0,-27.6],.7,.12)
  motor(kit,[0,10.6,-28],[0,0,-1],4.3,16.5,model.pick?.motor??0)
  for(const s of [-1,1]){
   pen.rod('dark',[s*4.6,8.6,-27.6],[s*12.4,6,-29.5],.55)
   pen.block('rubber',s*12,5.8,-29.6,2,1.2,2.2)
   for(const y of [4,8.6])fine.bolt('steel',[s*3.6,y,-27.9],[0,0,-1],.4,.35)
  }
  spin('spur',[0,3.4,-25.6],'z',2.2);spin('pinion',[0,10.6,-25.6],'z',-10.2)
  kit.on('spur').gear('dark',[0,0,0],[0,0,1],6,46,1.2,6).lathe('steel',[0,0,-1.2],[0,0,1],[[0,0],[1.7,0],[1.7,3],[0,3]],16)
  kit.on('pinion').gear('brass',[0,0,0],[0,0,1],1.45,12,1.5)
  // Bell housing, three-speed case with top cover and shift tower.
  pen.lathe('gearcase',[0,3.4,-24],[0,0,1],[[1.6,0],[5.5,.1],[5.6,1],[5.2,1.3],[4.5,5],[4.1,7.4],[4.5,7.6],[4.5,8.3],[0,8.3]],28)
  for(let i=0;i<8;i++){const a=i*PI/4+.39;pen.block('gearcase',4.7*cos(a),3.4+4.7*sin(a),-20,.4,1,5.4,0,0,a-PI/2)}
  fine.bolts('steel',[0,3.4,-23],[0,0,-1],5.2,8,.32,.4,.39)
  pen.plate('cast','x',[[-16,6.9],[-16,-.2],[-13.6,-1.7],[-3.6,-1.7],[-1.4,-.4],[-1.4,6.9]],[0,0,0],7.2,.5)
  pen.block('cast',0,7.25,-8.7,6.4,.7,12.6);pen.lathe('cast',[0,7.4,-5],[0,1,0],[[2.1,0],[1.7,1.1],[1.1,1.7],[0,1.7]],18)
  for(const s of [-1,1]){
   for(const z of [-13,-9.6,-6.2])pen.block('cast',s*3.7,2.6,z,.35,6.4,.45)
   for(const z of [-14,-10.4,-6.8,-3.2])fine.bolt('steel',[s*2.8,7.6,z],[0,1,0],.28,.25)
   fine.bolt('dark',[s*3.6,.4,-4.4],[s,0,0],.6,.35)
  }
  pen.lathe('cast',[0,2.8,-1.6],[0,0,1],[[4.1,0],[4.1,.7],[3.5,.9],[3.5,2.6]],24)
  // Dana 20: gear-driven, centered rear output, front output on the right.
  const drop=[[-3.9,5.6],[2.6,6],[5.2,3.8],[9.4,2.8],[10.8,1],[10.8,-1.8],[9,-3.4],[3,-3.7],[-1.2,-3.1],[-3.9,-1]]
  pen.plate('cast','z',drop,[0,0,4.6],6.6,.6)
  pen.plate('cast','z',drop.map(([x,y])=>[(x-3.4)*1.07+3.4,(y-1)*1.07+1]),[0,0,3.1],.7,.12)
  for(const [x,y] of drop)fine.bolt('steel',[(x-3.4)*1.02+3.4,(y-1)*1.02+1,3.4],[0,0,1],.33,.35)
  pen.block('cast',3.2,-3.7,4.7,7.4,.55,5.2)
  for(let i=0;i<8;i++){const a=i*PI/4;fine.bolt('steel',[3.2+3.2*cos(a),-3.95,4.7+2.1*sin(a)],[0,-1,0],.26,.2)}
  pen.lathe('cast',[8,-.6,1.4],[0,0,-1],[[2.5,-.3],[2.5,.6],[1.8,1],[1.6,2.3],[0,2.3]],22)
  pen.lathe('cast',[8,-.6,7.7],[0,0,1],[[2.2,0],[2.2,.5],[1.6,.8],[0,.8]],22)
  pen.lathe('cast',[0,2.4,7.7],[0,0,1],[[3,0],[3,.6],[2.3,1],[2,3.8],[2.2,4],[2.2,5],[1.4,5.2],[1.4,6.2],[0,6.2]],24)
  fine.bolts('steel',[8,-.6,.8],[0,0,-1],2.15,4,.3,.35,.78)
  fine.bolts('steel',[0,2.4,8.3],[0,0,1],2.65,6,.3,.35)
  fine.rod('brass',[2,3.4,11],[3.6,4,11],.5);fine.hose('rubber',.22,[3.6,4,11],[6,4.6,9],[8.5,4.7,2],[8,4.8,-10],[6,6,-17])
  // Transmission crossmember with rubber mounts.
  pen.block('frame',0,-3.75,-3.1,17,.7,3)
  for(const s of [-1,1]){
   pen.rod('frame',[s*8,-3.7,-3.1],[s*12.6,-.4,-3.1],.95);pen.block('frame',s*12.8,-.9,-3.1,2.4,.7,3.6)
   pen.block('rubber',s*2,-2.6,-3.1,1.8,1.6,2.2);fine.bolt('steel',[s*2,-4.1,-3.1],[0,-1,0],.42,.3)
  }
  // Steering box on the driver's rail, with its shaft up to the column.
  pen.block('cast',-10.6,7.4,-52,3.6,4.2,4.4);pen.rod('cast',[-9.4,6.4,-50.4],[-9.4,6.4,-49.8],1.1)
  pen.rod('dark',[-11,8.8,-50],[-12.8,15.6,-16],.42);pen.rod('steel',[-11.05,8.9,-49.4],[-11.2,9.5,-46.4],.72)
  fine.bolts('steel',[-10.6,9.4,-52],[0,1,0],1.2,4,.24,.25,.78)
  // Speed controller and receiver on the inner fender.
  pen.block('blue',11.4,12.5,-30,3,4,7);pen.block('nylon',-12.4,13.5,-30,2.4,3.4,5)
  for(let i=0;i<6;i++)fine.block('gearcase',9.8,12.5,-32.6+i*1.05,.7,3.6,.35)
  fine.hose('red',.26,[10.6,14,-33],[7,17,-38],[3,16,-44],[2,13,-46])
  fine.hose('rubber',.26,[10.6,13,-33.6],[6,15.6,-39],[1,15.4,-45],[-2,13,-46])
 }
}
const specs={expedition:model=>summit,k10:model=>({...k10,unit:model.mm}),jeep:model=>({...jeep,unit:model.wheelbase/83.5})}

const built=new Map()
const blank=()=>new T.Object3D()
export const hasDriveline=model=>Object.hasOwn(specs,model.body)
// Mounts a drivetrain under a rig, or refits it when the build changes shape.
export function fitDriveline(rig,model){
 const key=[model.id,model.track,model.rearTrack,model.width,model.droop,model.spring,model.pick?.motor].join()
 if(rig.driveline?.key===key)return
 let plan=built.get(key)
 // Trying garage parts must not collect every combination in memory.
 if(!plan){
  if(built.size>11)built.delete(built.keys().next().value)
  built.set(key,plan=assemble(model,specs[model.body](model)))
 }
 const old=rig.driveline,root=new T.Group(),bones=plan.names.map(name=>Object.assign(blank(),{name:'driveline-'+name}))
 root.add(...bones)
 const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
 const [core,fine]=[plan.core,plan.fine].map(g=>{
  const m=new T.SkinnedMesh(g,metal)
  m.boundingSphere=g.boundingSphere
  m.receiveShadow=true;root.add(m);m.bind(skeleton,new T.Matrix4())
  return m
 })
 core.castShadow=true
 if(old){
  // Ghosts swap in their own material, so a refit keeps what was there.
  core.material=fine.material=old.core.material
  core.castShadow=old.core.castShadow;core.receiveShadow=fine.receiveShadow=old.core.receiveShadow
  old.root.removeFromParent();old.skeleton.dispose()
 }
 rig.p.add(root)
 const at=Object.fromEntries(plan.names.map((name,i)=>[name,bones[i]]))
 at.chassis.position.y=model.offset
 rig.driveline={key,root,skeleton,core,fine,plan,at,turn:old?.turn??[0,0]}
}
const a=new V(),b=new V(),x=new V(),y=new V(),z=new V(),basis=new T.Matrix4(),roll=new T.Quaternion()
const carry=(out,point,bone)=>out.copy(point).applyQuaternion(bone.quaternion).add(bone.position)
// Point a bone's +Z from one place to another, keeping its +Y upright.
function aim(bone,from,to){
 z.subVectors(to,from)
 const length=z.length()
 z.divideScalar(length);x.crossVectors(Y,z)
 if(x.lengthSq()<1e-6)x.copy(X)
 y.crossVectors(z,x.normalize())
 bone.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
 bone.position.copy(from)
 return length
}
const RATIO=3
const tip=new V()
// hubs: LF, LR, RF, RR in chassis space. rolled: each axle's wheel rotation since
// the last frame. Wheels are tilted here too, because a solid axle carries them.
export function moveDriveline(driveline,wheels,steer,rolled){
 const {plan,at,turn}=driveline
 driveline.fine.visible=rich.value>0
 for(const end of [0,1]){
  const left=wheels[end].mount,right=wheels[end+2].mount,axle=at['axle'+end]
  const tilt=Math.atan2(right.position.y-left.position.y,right.position.x-left.position.x)
  axle.position.addVectors(left.position,right.position).multiplyScalar(.5)
  axle.quaternion.setFromAxisAngle(Z,tilt)
  for(const mount of [left,right]){mount.rotation.order='ZYX';mount.rotation.z=tilt}
  turn[end]=(turn[end]+rolled[end]*RATIO)%(tau*10)
 }
 for(const [end,s] of plan.shafts.entries()){
  const axle=at[s.axle],out=at[s.from],pinion=at[s.to],tube=at[s.tube],spline=at[s.spline]
  a.copy(s.a).add(at.chassis.position);carry(b,s.b,axle)
  roll.setFromAxisAngle(Z,turn[end])
  out.position.copy(a);out.quaternion.copy(roll)
  pinion.position.copy(b);pinion.quaternion.copy(axle.quaternion).multiply(roll)
  aim(tube,a,b)
  // The front shaft points backwards along the car, so it counts turns the other way.
  if(!end)roll.invert()
  tube.quaternion.multiply(roll)
  spline.position.copy(b);spline.quaternion.copy(tube.quaternion)
 }
 for(const s of plan.spinners){
  const bone=at[s.name]
  bone.position.copy(s.at).add(at.chassis.position)
  bone.rotation[s.axis]=(turn[0]+turn[1])/2*s.ratio
 }
 const g=plan.steering,axle=at.axle0
 for(const side of [-1,1]){
  const bone=at[side<0?'knuckleL':'knuckleR']
  a.set(side*g.pin,0,0)
  carry(bone.position,a,axle)
  bone.quaternion.copy(axle.quaternion).multiply(roll.setFromAxisAngle(Y,wheels[side<0?0:2].mount.rotation.y))
 }
 a.set(g.in,g.y,g.arm);carry(a,a,at.knuckleL)
 b.set(-g.in,g.y,g.arm);carry(b,b,at.knuckleR)
 at.tie.scale.z=aim(at.tie,a,b)/g.span
 at.horn.position.copy(g.horn).add(at.chassis.position)
 at.horn.rotation.z=Math.asin(max(-.95,min(.95,g.arm*sin(steer)/g.drop)))
 carry(a,tip.set(0,-g.drop,0),at.horn)
 b.set(-g.in,g.y+g.up,g.arm);carry(b,b,at.knuckleR)
 at.drag.scale.z=aim(at.drag,a,b)/g.drag
 for(const l of plan.links){
  carry(a,l.a[1],at[l.a[0]]);carry(b,l.b[1],at[l.b[0]])
  at[l.name].scale.z=aim(at[l.name],a,b)/l.length
 }
 for(const d of plan.dampers){
  a.copy(d.a).add(at.chassis.position);carry(b,d.b,at[d.axle])
  const body=at[d.id+'body'],rod=at[d.id+'rod'],shaft=at[d.id+'shaft'],coil=at[d.id+'coil']
  const length=aim(body,a,b)
  rod.position.copy(b);rod.quaternion.copy(body.quaternion)
  // The rod always reaches from the lower eye into the oil body.
  shaft.quaternion.copy(body.quaternion)
  const start=min(d.body*.8,length*.6)
  shaft.position.copy(a).addScaledVector(z,start);shaft.scale.z=(length-start)/plan.unit
  if(coil){
   coil.quaternion.copy(body.quaternion);coil.position.copy(a).addScaledVector(z,2.1*d.r)
   coil.scale.z=max(.05,(length-3.4*d.r)/d.spring)
  }
 }
}
