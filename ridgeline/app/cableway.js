// A homemade cableway along the back fence: four painted wooden cabins on one
// endless line, turning round two old RC wheels.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {sin,cos,PI,floor}=Math
const R=3.2,HANG=4.4,PACE=5.5

const paint=(g,color)=>{
 const flat=g.index?g.toNonIndexed():g,n=flat.attributes.position.count,c=new T.Color(color),rgb=new Float32Array(n*3)
 for(let i=0;i<n;i++)c.toArray(rgb,i*3)
 flat.setAttribute('color',new T.BufferAttribute(rgb,3));flat.deleteAttribute('uv');return flat
}
const block=(w,h,d,x,y,z,r=.12)=>new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z)
const bar=(r,a,b,sides=8)=>{
 const from=new T.Vector3(...a),to=new T.Vector3(...b),way=to.clone().sub(from)
 return new T.CylinderGeometry(r,r,way.length(),sides).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),way.normalize())).translate(...from.add(to).multiplyScalar(.5).toArray())
}
// Both hang from the cable at the origin and travel along x.
// The shell takes each cabin's own color, everything else is shared.
function shell(){
 const parts=[],y=-HANG
 for(const s of [-1,1])parts.push(block(6.8,1.9,.34,0,y-4,s*2.05),block(.34,1.9,4.1,s*3.23,y-4,0),block(6.8,.5,.36,0,y-.35,s*2.05),block(.36,.5,4.1,s*3.22,y-.35,0))
 for(const s of [-1,1])for(const x of [-3.17,-1.05,1.05,3.17])parts.push(block(.42,2.9,.38,x,y-1.7,s*2.03,.08))
 return mergeGeometries(parts.map(g=>paint(g,0xffffff)))
}
function trim(){
 const parts=[],y=-HANG,cream=0xf4e6c8,wood=0x9a6236,iron=0x34302e,brass=0xe0a83a
 const of=(color,...g)=>parts.push(...g.map(o=>paint(o,color)))
 of(cream,block(7.7,.36,5,0,y+.05,0,.16),block(5.9,.34,3.5,0,y+.36,0,.16))
 of(wood,block(6.6,.3,4.1,0,y-4.85,0,.08),block(5.4,.24,1,0,y-3.5,1.2,.08),block(5.4,.24,1,0,y-3.5,-1.2,.08))
 for(const s of [-1,1])of(cream,block(6.95,.26,.16,0,y-3.02,s*2.25,.07),block(6.95,.2,.14,0,y-4.62,s*2.24,.06),block(.16,.26,4.3,s*3.42,y-3.02,0,.07))
 // Yoke, arm and the two small wheels that ride the line.
 of(iron,bar(.17,[0,y+.4,0],[0,-1.1,0],10),bar(.13,[-1.5,y+.5,0],[0,y+2,0]),bar(.13,[1.5,y+.5,0],[0,y+2,0]),block(2.6,.42,.3,0,-.95,.42,.1),bar(.12,[0,-1,0],[0,-1,.5]))
 for(const x of [-.95,.95])of(brass,new T.CylinderGeometry(.62,.62,.12,18).rotateX(PI/2).translate(x,-.42,.2),new T.CylinderGeometry(.62,.62,.12,18).rotateX(PI/2).translate(x,-.42,-.2),new T.CylinderGeometry(.42,.42,.4,18).rotateX(PI/2).translate(x,-.42,0)),of(iron,bar(.1,[x,-.42,-.3],[x,-.9,.42]))
 return mergeGeometries(parts)
}
// Lies flat: tread, sidewalls and six spokes.
function pulley(){
 const parts=[],of=(color,...g)=>parts.push(...g.map(o=>paint(o,color)))
 of(0x2b2826,new T.LatheGeometry([[2,-.75],[2.7,-.9],[3.25,-.72],[3.05,-.2],[3.05,.2],[3.25,.72],[2.7,.9],[2,.75]].map(p=>new T.Vector2(...p)),36))
 for(let i=0;i<30;i++){const a=i*PI/15;for(const s of [-1,1])of(0x37332f,new T.BoxGeometry(.2,.5,.42).translate(3.18,s*.62,0).rotateY(a+s*.05))}
 of(0xe9e2d2,new T.CylinderGeometry(2.05,2.05,1.2,30,1,true),new T.TorusGeometry(2.05,.13,8,30).rotateX(PI/2).translate(0,.62,0),new T.TorusGeometry(2.05,.13,8,30).rotateX(PI/2).translate(0,-.62,0),new T.CylinderGeometry(.6,.6,1.3,16))
 for(let i=0;i<6;i++)of(0xe9e2d2,block(1.6,.7,.4,1.2,0,0,.1).rotateY(i*PI/3))
 of(0xe0a83a,new T.CylinderGeometry(.3,.3,1.7,6))
 return mergeGeometries(parts)
}
// from, to: the two wheels, both at height y and depth z. wall: depth of the
// fence they are bolted to. Returns update(time) and `solid` for props.js bump().
export function cableway({scene,mat,wood,box,rod,from,to,y,z,wall,sag=2}){
 const long=to-from,half=PI*R,whole=2*(long+half),tones=[0xd0452c,0xe9a92f,0x2f8a88,0xd9702c]
 // Where the line is after s, with its heading.
 const at=(s,out)=>{
   s-=floor(s/whole)*whole
   if(s<long){const t=s/long;return out.set(from+s,y-4*sag*t*(1-t),z+R,0)}
   s-=long
   if(s<half){const a=s/R;return out.set(to+R*sin(a),y,z+R*cos(a),a)}
   s-=half
   if(s<long){const t=s/long;return out.set(to-s,y-4*sag*t*(1-t),z-R,PI)}
   const a=(s-long)/R;return out.set(from-R*sin(a),y,z-R*cos(a),PI+a)
 }
 const V=new T.Vector4(),line=new class extends T.Curve{getPoint(t,p=new T.Vector3()){at(t*whole,V);return p.set(V.x,V.y,V.z)}}
 const cable=new T.Mesh(new T.TubeGeometry(line,260,.11,5,true),mat(0x3a3532,{roughness:.6,metalness:.4}))
 const hulls=new T.InstancedMesh(shell(),mat(0xffffff,{vertexColors:true,roughness:.62}),tones.length)
 const rest=new T.InstancedMesh(trim(),mat(0xffffff,{vertexColors:true,roughness:.6}),tones.length)
 // A bulb like those along the fence hangs from each ceiling.
 const lamps=new T.InstancedMesh(new T.SphereGeometry(.42,12,10).translate(0,-HANG-.75,0),new T.MeshBasicMaterial({color:new T.Color(0xffc266).multiplyScalar(3.2)}),tones.length)
 lamps.frustumCulled=false;scene.add(lamps)
 const wheels=new T.InstancedMesh(pulley(),rest.material,2),t=new T.Object3D(),tint=new T.Color()
 tones.forEach((c,i)=>hulls.setColorAt(i,tint.set(c)))
 for(const o of [hulls,rest,wheels]){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o)}
 cable.castShadow=true;scene.add(cable)
 for(const x of [from,to]){
   const mid=(wall+z+1.6)/2,deep=z+1.6-wall
   box(wood,x,y+2.2,mid,1.5,1.5,deep,.12);box(wood,x,y-1.6,wall+.5,2.4,11,1,.12)
   rod(wood,[x,y-6,wall+1],[x,y+1.6,z-3.6],.5)
 }
 t.rotation.order='YXZ'
 // What an aircraft can hit: two upright posts in each cabin, and the wheels.
 const solid=[...tones.flatMap(()=>[-1.4,1.4].map(u=>({u,x:0,z:0,r:2.25,y0:0,y1:0}))),...[from,to].map(x=>({x,z,r:R+.05,y0:y-.9,y1:y+.9}))]
 const update=time=>{
   for(let i=0;i<tones.length;i++){
     at(time*PACE+i*whole/tones.length,V)
     t.position.set(V.x,V.y,V.z);t.rotation.set(.045*sin(time*1.1+i*2),V.w,.03*sin(time*1.7+i));t.updateMatrix()
     for(const o of solid.slice(i*2,i*2+2)){o.x=V.x+o.u*cos(V.w);o.z=V.z-o.u*sin(V.w);o.y0=V.y-HANG-5;o.y1=V.y-HANG+.5}
     hulls.setMatrixAt(i,t.matrix);rest.setMatrixAt(i,t.matrix);lamps.setMatrixAt(i,t.matrix)
   }
   for(const [i,x] of [from,to].entries()){t.position.set(x,y,z);t.rotation.set(0,time*PACE/R,0);t.updateMatrix();wheels.setMatrixAt(i,t.matrix)}
   for(const o of [hulls,rest,lamps,wheels])o.instanceMatrix.needsUpdate=true
 }
 update(0)
 return {update,solid}
}
