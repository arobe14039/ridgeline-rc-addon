// The pumpkin patch: ribbed fruit, curled stems, vines over the soil and broad
// leaves that move in the wind. Places come from yard.js.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {breeze} from './scans.js'
import {seeThrough} from './debris.js'
const {sin,cos,PI,abs,max,min,exp,hypot,atan2}=Math
const RIBS=11,FLAT=.76
const tint=(g,at)=>{
 const p=g.attributes.position,rgb=new Float32Array(p.count*3),c=new T.Color(),v=new T.Vector3()
 for(let i=0;i<p.count;i++)at(v.fromBufferAttribute(p,i),c,i).toArray(rgb,i*3)
 g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
}
// Radius 1, middle at the origin. The skin is white so that each one can have
// its own color; seams are darker, and the rind pales towards the stem.
function skin(sides,rows){
 const g=new T.SphereGeometry(1,sides,rows),p=g.attributes.position,rib=[]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=atan2(z,x),flat=hypot(x,z)
   // Ribs differ a little in width, and all run out at the two ends.
   const k=abs(sin(a*RIBS/2+.22*sin(a*3)))**.55,r=1-.17*(1-k)*min(1,flat*2.4)
   rib[i]=k
   p.setXYZ(i,x*r,FLAT*(y*r-.36*exp(-((flat/.26)**2))*Math.sign(y))*(1+.03*sin(a*2+1)),z*r)
 }
 g.computeVertexNormals()
 // The sphere's first and last column share a place, so they share a normal.
 const n=g.attributes.normal,row=sides+1
 for(let j=0;j<=rows;j++){const a=j*row,b=a+sides,v=new T.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,...v);n.setXYZ(b,...v)}
 const dark=new T.Color(.6,.42,.34),pale=new T.Color(1,1.04,.92)
 return tint(g,({x,y,z},c,i)=>{const top=max(0,1-hypot(x,z)/.5)*(y>0?1:0),a=atan2(z,x);return c.setRGB(1,1,1).lerp(dark,.75*(1-rib[i])**1.5).lerp(pale,top*.6).multiplyScalar(.95+.05*sin(a*5+y*3)-.14*max(0,-y))})
}
// Five blunt corners, a twist and a bend, flared where it joins the fruit.
function stem(){
 const N=9,M=20,g=new T.CylinderGeometry(1,1,1,M,N),p=g.attributes.position
 for(let i=0;i<p.count;i++){
   const t=p.getY(i)+.5,a=atan2(p.getZ(i),p.getX(i)),edge=hypot(p.getX(i),p.getZ(i))
   const r=edge*(.1+.13*exp(-t*7)+.035*max(0,t-.8)*5)*(1+.2*cos(a*5)),turn=a+t*1.3
   p.setXYZ(i,cos(turn)*r+.2*t*t,FLAT*.6+t*.44,sin(turn)*r+.05*sin(t*3))
 }
 g.computeVertexNormals()
 const low=new T.Color(0x6d8a3a),high=new T.Color(0x9a8352)
 return tint(g,({x,y,z},c)=>c.copy(low).lerp(high,min(1,max(0,(y-.5)*2.4))).multiplyScalar(.86+.14*cos(atan2(z,x)*5)))
}
// One leaf on its stalk, one unit across. It looks along +z.
function leaf(){
 const R=8,S=40,xyz=[],ix=[],rgb=[],deep=new T.Color(0x2c6127),light=new T.Color(0x7fae46),c=new T.Color()
 for(let i=0;i<=R;i++)for(let j=0;j<=S;j++){
   const t=i/R,a=(j/S*2-1)*PI,lobe=.85+.15*cos(a*5),notch=1-.75*exp(-(((PI-abs(a))/.3)**2)),r=t*.56*lobe*notch*(1+.05*sin(a*23)*t)
   const vein=exp(-((((a*5/(2*PI)+20.5)%1-.5)/.05)**2))*(1-t*.5)
   xyz.push(sin(a)*r,1+.22*t*t-.2*t+.05*cos(a*5)*t-.022*vein,cos(a)*r+.1)
   c.copy(deep).lerp(light,.06+.6*vein+.14*t).toArray(rgb,rgb.length)
   if(i<R&&j<S){const q=i*(S+1)+j,w=q+S+1;ix.push(q,w,q+1,w,w+1,q+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals()
 const stalk=tint(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0,0,-.12),new T.Vector3(0,.55,-.14),new T.Vector3(0,1,.1)),6,.028,6),(v,k)=>k.set(0x7f9c46));stalk.deleteAttribute('uv')
 return mergeGeometries([g.toNonIndexed(),stalk.toNonIndexed()])
}
// A loose one for debris.js: skin and stem around its own middle.
// Taller than the big ones: it rolls as a ball, so a flat one would hang in the air.
let small
const UP=.97/FLAT
export function pumpkin(mat,r,color){
 small??=mat(0xffffff,{vertexColors:true,roughness:.5})
 const own=new T.Color(color),body=skin(44,18),c=body.attributes.color
 for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*own.r,c.getY(i)*own.g,c.getZ(i)*own.b)
 return [body,stem()].map(g=>({geometry:g.scale(r,r*UP,r),material:small}))
}
export const peel=[0xe8711c,0xf08a24,0xd95f18,0xf3e3bd,0x6f8f5a]
export function patch({scene,mat,pumpkins,vines,leaves,ground}){
 const rind=mat(0xffffff,{vertexColors:true,roughness:.5}),green=mat(0xffffff,{vertexColors:true,roughness:.8}),t=new T.Object3D(),c=new T.Color()
 const fruit=new T.InstancedMesh(skin(66,26),rind,pumpkins.length),stems=new T.InstancedMesh(stem(),green,pumpkins.length)
 pumpkins.forEach(({x,z,r,tone,a},i)=>{
   t.position.set(x,ground(x,z)+r*FLAT*.86,z);t.rotation.set(.1*sin(a*3),a,.1*cos(a*5));t.scale.setScalar(r);t.updateMatrix()
   fruit.setMatrixAt(i,t.matrix);fruit.setColorAt(i,c.set(peel[tone]));stems.setMatrixAt(i,t.matrix)
 })
 const runs=vines.map(line=>new T.TubeGeometry(new T.CatmullRomCurve3(line.map(([x,z],i)=>new T.Vector3(x,ground(x,z)+.12+.16*(i%2),z))),line.length*8,.15,7))
 const vine=new T.Mesh(mergeGeometries(runs),mat(0x6f8d3e,{roughness:.8}))
 const blade=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.75})
 blade.onBeforeCompile=s=>{
   s.uniforms.breeze=breeze
   s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 root=instanceMatrix[3].xyz;transformed.xz+=position.y*(.05*sin(breeze*1.5+root.x*.4+root.z*.3)+.02*sin(breeze*3.9+root.z));`)
   // Evening sun shines through them.
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.1,.1,.03);')
 }
 blade.customProgramCacheKey=()=>'pumpkin leaves';seeThrough(blade,true)
 const foliage=new T.InstancedMesh(leaf(),blade,leaves.length)
 leaves.forEach(({x,z,s,a},i)=>{
   t.position.set(x,ground(x,z),z);t.rotation.set(.16*sin(a*7),a,.14*cos(a*4));t.scale.set(s,s*(.62+.2*sin(a*9)),s);t.updateMatrix()
   foliage.setMatrixAt(i,t.matrix);foliage.setColorAt(i,c.setScalar(.86+.2*abs(sin(a*13))))
 })
 for(const o of [fruit,stems,vine,foliage]){o.castShadow=o.receiveShadow=true;scene.add(o)}
}
