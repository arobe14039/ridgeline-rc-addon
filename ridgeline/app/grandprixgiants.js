// The big things that move round the Kitchen Grand Prix: a stand mixer, a teapot that
// pours, tools on a rack over the road, and the water in the sink. `kit` comes from
// grandprixscape.js, `moving` as in grandprixprops.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {beside} from './grandprix.js'
const {min,max,sin,cos,abs,hypot,PI,floor}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const V=T.Vector3,turnY=(x,z)=>Math.atan2(x,z)
const curve=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)))
const lathe=(points,k=36)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k)
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z))
// Parts that move together, one mesh for each material.
function body(parent,parts){
 const o=new T.Group();parent.add(o)
 const by=new Map();for(const [g,m] of parts){if(!by.has(m))by.set(m,[]);by.get(m).push(g.index?g.toNonIndexed():g)}
 for(const [m,list] of by){const mesh=new T.Mesh(mergeGeometries(list),m);mesh.castShadow=mesh.receiveShadow=true;o.add(mesh)}
 return o
}

// ---- A stand mixer outside the first bend, stirring dough --------------------------------------
export function mixer({mat,add,claim,shade,scene},moving){
 const x=109,z=77,yaw=turnY(-1,-.8),root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;scene.add(root)
 claim(x,z,11);claim(x-7,z-5.6,8);shade(x-3,z-2.4,30,26)
 const enamel=mat(0xe9a92e,{roughness:.25}),steel=mat(0xe4e2dc,{metalness:.8,roughness:.22}),dark=mat(0x2a2422,{roughness:.6}),cream=mat(0xf4e4c4,{roughness:.8}),red=mat(0xc0402e,{roughness:.35})
 // Its front points along +z.
 body(root,[
   [at(new RoundedBoxGeometry(9.4,1.9,19,5,.9),0,1.05,3.2),enamel],
   [at(lathe([[0,0],[4.7,0],[4.2,2.4],[3.3,5],[2.9,8.4],[3.1,11.4],[0,11.4]],40).scale(1,1,1.08),0,1.7,-3.4),enamel],
   [at(new T.CylinderGeometry(4.4,4.7,.6,44),0,2.2,7),steel],[at(new T.CylinderGeometry(.8,.8,.5,24),4.75,1.3,-2,0,0,PI/2),dark],
   ...[-1,1].map(s=>[at(new RoundedBoxGeometry(.2,.7,10,2,.09),s*4.72,1.1,5),steel])
 ])
 // The bowl, with a handle and a thick rim.
 body(root,[
   [at(lathe([[0,0],[2.6,0],[2.9,.4],[4.6,1.6],[5.7,3.8],[6,6.4],[6.3,6.6],[6.3,6.9],[5.8,6.9],[5.6,6.5],[5.3,4],[4.3,2],[0,1.1]],56),0,2.5,7),steel],
   [new T.TubeGeometry(curve([[5.7,7.4,7],[8.2,7.6,7],[8.4,5.2,7],[5.8,4.4,7]]),24,.42,12),steel]
 ])
 const dough=body(root,[[at(lathe([[0,.7],[1.6,.5],[2.6,.9],[4.1,.2],[5.5,.1],[5.4,-.6],[0,-.6]],48),0,7.3,7),cream]])
 // The head tips a little as it works.
 const head=new T.Group();head.position.set(0,13,-3.4);root.add(head)
 const shell=new T.CapsuleGeometry(3.3,11,12,36).rotateX(PI/2).scale(1.05,.95,1)
 body(head,[
   [at(shell,0,1.2,5),enamel],[at(new T.CylinderGeometry(3.38,3.38,.5,48).rotateX(PI/2).scale(1.05,.95,1),0,1.2,8.4),steel],
   [at(new T.CylinderGeometry(1.2,1.35,1.2,28).rotateX(PI/2),0,1.3,14),steel],[at(new T.SphereGeometry(.5,16,12),0,1.3,14.7),red],
   [at(new T.CylinderGeometry(1.5,1.2,1.2,28),0,-2.3,10.4),steel],
   ...[-1,1].flatMap(s=>[[at(new RoundedBoxGeometry(.2,.5,11,2,.08),s*3.45,1.6,4.6),steel],[at(new T.SphereGeometry(.75,20,14),s*3.7,1.2,-1.4),red]])
 ])
 const orbit=new T.Group(),whisk=new T.Group();orbit.position.set(0,-2.6,10.4);head.add(orbit);orbit.add(whisk);whisk.position.x=1.1
 {const wires=[[at(new T.CylinderGeometry(.42,.42,1.7,16),0,-.8,0),steel]]
   for(let i=0;i<5;i++)wires.push([new T.TubeGeometry(curve([[0,-1.4,0],[1.1,-2.2,0],[1.75,-3.8,0],[1.2,-5.2,0],[0,-5.7,0],[-1.2,-5.2,0],[-1.75,-3.8,0],[-1.1,-2.2,0],[0,-1.4,0]]),40,.11,7).rotateY(i*PI/5),steel])
   body(whisk,wires)}
 // Flour thrown up over the rim.
 const puffs=new T.InstancedMesh(new T.IcosahedronGeometry(.34,1),mat(0xfff4dc,{roughness:1}),26),o=new T.Object3D();puffs.frustumCulled=false;root.add(puffs)
 moving.push((t,dt,px,pz)=>{
   if(!(root.visible=hypot(px-x,pz-z)<150))return
   orbit.rotation.y=t*2.2;whisk.rotation.y=-t*9;dough.rotation.y=t*1.1;dough.scale.y=1+.12*sin(t*2.6)
   head.rotation.x=.018*sin(t*13)+.03*sin(t*1.9);root.rotation.z=.006*sin(t*17)
   for(let i=0;i<26;i++){
     const f=(t*.62+i*.381)%1,a=i*2.4+floor(t*.62+i*.381)*1.7,r=1.5+f*(4.4+(i%4))
     o.position.set(cos(a)*r,9+(5+(i%5))*4*f*(1-f)*.55-1.6*f,7+sin(a)*r);o.scale.setScalar((.4+.7*((i*.37)%1))*sin(PI*f));o.updateMatrix();puffs.setMatrixAt(i,o.matrix)
   }
   puffs.instanceMatrix.needsUpdate=true
 })
}

// ---- A teapot on the tablecloth, which tips and fills a cup -----------------------------------------
export function teatime({mat,claim,shade,scene,paint},moving){
 const x=62,z=47,yaw=PI,root=new T.Group();root.position.set(x,0,z);root.rotation.y=yaw;scene.add(root)
 claim(x,z,7.4);claim(x-11.5,z,7);shade(x,z,19,19);shade(x-11.5,z,13,13)
 const china=mat(0xffffff,{roughness:.22,map:paint(1024,512,(c,w,h)=>{
   c.fillStyle='#2f8f8c';c.fillRect(0,0,w,h);c.fillStyle='#f4e4c6';c.fillRect(0,h*.3,w,h*.34)
   c.fillStyle='#e9a92e';c.fillRect(0,h*.27,w,h*.03);c.fillRect(0,h*.64,w,h*.03)
   for(let i=0;i<16;i++){const x=(i+.5)*w/16,y=h*.47;for(let k=0;k<6;k++){c.fillStyle=i%2?'#c9482f':'#e07a33';c.beginPath();c.ellipse(x+cos(k*PI/3)*15,y+sin(k*PI/3)*15*1.5,10,16,k*PI/3+PI/2,0,7);c.fill()}c.fillStyle='#f0b83c';c.beginPath();c.ellipse(x,y,8,12,0,0,7);c.fill()}
 })}),teal=mat(0x2f8f8c,{roughness:.22}),gold=mat(0xe0a83a,{metalness:.6,roughness:.3}),cream=mat(0xf4e4c6,{roughness:.3}),tea=mat(0xa3521c,{roughness:.12,emissive:0x6a2c08,emissiveIntensity:.3})
 const pot=new T.Group();root.add(pot)
 body(pot,[
   [lathe([[0,.3],[3.4,.3],[3.6,.7],[5.6,2.6],[6.3,5],[5.9,7.4],[4.4,9.2],[2.9,9.9],[0,9.9]],56),china],
   [at(lathe([[3,0],[3.3,.15],[3.2,.5],[2.2,1.3],[.7,1.8],[0,1.9]],40),0,9.8,0),teal],[at(new T.SphereGeometry(.75,20,14),0,12.1,0),gold],
   [at(new T.TorusGeometry(3.15,.2,10,48).rotateX(PI/2),0,9.85,0),gold],
   // Spout to +x, handle to -x.
   [new T.TubeGeometry(curve([[5,3.4,0],[7.4,4.2,0],[8.6,6.6,0],[10,8.7,0]]),28,.95,16),teal],[at(new T.TorusGeometry(.98,.22,10,24),10,8.7,0,PI/2,0,.55),gold],
   [new T.TubeGeometry(curve([[-5.2,8,0],[-8.4,8.6,0],[-9.2,5.6,0],[-7.6,3,0],[-5.4,2.9,0]]),36,.6,14),teal]
 ])
 // Cup and saucer under the spout.
 const X=11.5,Z=0
 body(root,[
   [at(lathe([[0,.1],[2.4,.1],[4.9,.8],[5,1.05],[2.6,.5],[0,.5]],48),X,0,Z),cream],
   [at(lathe([[0,.4],[1.7,.4],[1.8,.8],[3,2],[3.5,4.2],[3.6,4.5],[3.3,4.5],[2.9,2.4],[0,1.4]],48),X,0,Z),teal],
   [new T.TubeGeometry(curve([[X+3.3,3.9,Z],[X+5,4,Z],[X+4.9,2.2,Z],[X+2.8,2,Z]]),20,.3,10),gold],[at(new T.TorusGeometry(3.45,.12,8,48).rotateX(PI/2),X,4.5,Z),gold]
 ])
 const level=body(root,[[new T.CylinderGeometry(3.05,2.8,.2,40),tea]]);level.position.set(X,2.6,Z)
 // The tea in the air: a rod that thins on the way down.
 const stream=body(root,[[lathe([[.16,0],[.2,.3],[.3,.9],[.3,1]],12),tea]]),splash=new T.InstancedMesh(new T.IcosahedronGeometry(.16,1),tea,12),o=new T.Object3D();splash.frustumCulled=false;root.add(splash)
 const tip=new V()
 moving.push((t,dt,px,pz)=>{
   if(!(root.visible=hypot(px-x,pz-z)<130))return
   // Nine seconds: tip, pour, back. The cup goes down again while nobody looks at it.
   const f=(t%9)/9,lean=ease((f-.08)/.14)*(1-ease((f-.62)/.14)),pour=f>.2&&f<.64
   pot.rotation.z=-.42*lean+.012*sin(t*3);pot.position.set(-.6*lean,1.9*lean+.05,0)
   tip.set(10.6,9,0).applyAxisAngle(new V(0,0,1),pot.rotation.z).add(pot.position)
   const fill=clamp((f-.2)/.44)*(1-ease((f-.8)/.18)),y=1.7+2.3*fill;level.position.y=y;level.scale.set(.82+.3*fill,1,.82+.3*fill)
   stream.visible=splash.visible=pour
   if(pour){const long=tip.y-y;stream.position.set(tip.x+.12,y,0);stream.scale.set(1+.12*sin(t*31),long,1+.12*cos(t*27))
     for(let i=0;i<12;i++){const k=(t*2.3+i*.381)%1,a=i*2.4;o.position.set(tip.x+cos(a)*k*1.5,y+2.2*k*(1-k)*(1+i%3*.4),sin(a)*k*1.5);o.scale.setScalar(1-k*.6);o.updateMatrix();splash.setMatrixAt(i,o.matrix)}splash.instanceMatrix.needsUpdate=true}
 })
}

// ---- Copper pans and tools on racks over the road, swaying --------------------------------------------
export function racks({mat,copper,brass,scene},moving){
 const iron=mat(0x332f33,{roughness:.6,metalness:.4}),beech=mat(0xd0995c,{roughness:.6}),steel=mat(0xdedcd6,{metalness:.8,roughness:.25}),teal=mat(0x2f8f8c,{roughness:.35}),red=mat(0xc0402e,{roughness:.35})
 const hook=()=>[at(new T.TorusGeometry(.42,.1,8,18,PI*1.4),0,-.2,0),iron]
 const kinds=[
   // A saucepan, a colander, a whisk, a slotted turner, a rolling pin, a frying pan.
   ()=>[hook(),[at(new RoundedBoxGeometry(.5,4.2,.22,2,.1),0,-2.5,0),brass],[at(lathe([[0,0],[2.1,0],[2.3,.3],[2.35,2.2],[2.5,2.3],[2.2,2.3],[2.1,.4],[0,.3]],40).rotateX(PI/2),0,-6.8,-1.1),copper]],
   ()=>[hook(),[at(new T.TorusGeometry(.7,.14,8,20),0,-1,0),red],[at(lathe([[0,0],[1,.1],[2.2,1],[2.7,2.4],[2.9,2.5],[2.6,2.6],[2,1.2],[0,.3]],40).rotateX(PI/2),0,-4.3,-1.2),red],...Array.from({length:12},(_,i)=>[at(new T.SphereGeometry(.17,8,6),cos(i*PI/6)*1.5,-4.3+sin(i*PI/6)*1.5,-.72),iron])],
   ()=>[hook(),[at(new T.CylinderGeometry(.34,.28,3.2,14),0,-2,0),beech],...Array.from({length:4},(_,i)=>[at(new T.TorusGeometry(1.05,.08,6,34).scale(1,1.9,1).rotateY(i*PI/4),0,-5.4,0),steel])],
   ()=>[hook(),[at(new T.CylinderGeometry(.28,.24,3.6,14),0,-2.2,0),teal],[at(new RoundedBoxGeometry(2.6,3.4,.24,3,.11),0,-5.4,0),teal],...[-.7,0,.7].map(u=>[at(new RoundedBoxGeometry(.3,2.2,.28,2,.1),u,-5.4,0),iron])],
   ()=>[hook(),[at(new T.CylinderGeometry(.95,.95,5,28),0,-4.4,0),beech],[at(new T.CylinderGeometry(.35,.42,1.5,16),0,-1.2,0),red],[at(new T.CylinderGeometry(.42,.35,1.5,16),0,-7.6,0),red]],
   ()=>[hook(),[at(new RoundedBoxGeometry(.55,3.6,.26,2,.12),0,-2.2,0),iron],[at(lathe([[0,0],[2.3,0],[2.9,.7],[3.05,.75],[2.7,.8],[2.2,.25],[0,.2]],44).rotateX(PI/2),0,-6.6,-.3),copper]]
 ]
 const list=[]
 for(const [d,off,first] of [[117,1,0],[372,-1,2],[556,0,4]]){
   const q=beside(d),wide=11.5,root=new T.Group(),y=q.y+17.2;root.position.set(q.x-q.dz*off,y,q.z+q.dx*off);root.rotation.y=q.turn;scene.add(root)
   // Two brass rails and the chains they hang from, up to the ceiling.
   const rails=[];for(const v of [-1.4,1.4])rails.push([at(new T.CylinderGeometry(.24,.24,wide*2,14).rotateZ(PI/2),0,0,v),brass]);for(const u of [-wide,0,wide])rails.push([at(new T.CylinderGeometry(.18,.18,2.8,10).rotateX(PI/2),u,0,0),brass])
   for(const u of [-wide*.72,wide*.72])rails.push([at(new T.CylinderGeometry(.09,.09,26,6),u,13,0),iron])
   body(root,rails)
   for(let i=0;i<6;i++){const o=body(root,kinds[(i*5+first)%6]());o.position.set(-9.4+i*3.76,-.2,i%2?1.4:-1.4);o.rotation.y=(i%3-1)*.35;list.push({o,k:i*1.7+first,root,x:q.x,z:q.z})}
 }
 moving.push((t,dt,px,pz)=>{for(const {o,k,root,x,z} of list){root.visible=hypot(px-x,pz-z)<80;if(root.visible){o.rotation.z=.13*sin(t*1.5+k)+.04*sin(t*3.1+k*2);o.rotation.x=.09*sin(t*1.2+k*1.6)}}})
}

// ---- Water in the sink: light plays on the floor, and it laps at the slope -----------------------------
export function wet(material,time){
 const m=material.clone()
 m.onBeforeCompile=s=>{
   s.uniforms.wetTime=time
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWet;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWet=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWet;uniform float wetTime;
float wetNet(vec2 p){float t=wetTime*.55+3.;vec2 i=p;float c=1.;for(int n=0;n<3;n++){float k=t*(1.-.35/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)/.006),p.y/(cos(i.y+k)/.006)));}c=1.17-pow(c/3.,1.4);return clamp(pow(abs(c),9.),0.,1.);}`)
     .replace('#include <map_fragment>',`#include <map_fragment>
float lap=vWet.y+2.55+.16*sin(vWet.x*.6+wetTime*1.3)+.13*sin(vWet.z*.8-wetTime*1.1),under=1.-smoothstep(-.05,.05,lap);
{float net=wetNet(mod(vWet.xz*.42,6.2831853)-250.);
vec3 deep=mix(diffuseColor.rgb*vec3(.5,.84,.95),vec3(.10,.44,.52),.42*smoothstep(0.,2.,-lap));
diffuseColor.rgb=mix(diffuseColor.rgb,deep+vec3(.42,.55,.5)*net,under);
float rim=smoothstep(-.34,-.12,lap)*under;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.98,.98),rim*(.55+.45*sin(vWet.x*2.3+vWet.z*1.9+wetTime*.9)));}`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,under);')
 }
 m.customProgramCacheKey=()=>'wet-sink'
 return m
}

// ---- The hob: heating rings glow through the iron of the road ------------------------------------------
// Three to the bend, each a coil. The heat runs round them and comes and goes.
export function hot(material,time){
 const m=material.clone()
 m.onBeforeCompile=s=>{
   s.uniforms.hotTime=time
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float hotTime;')
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{vec2 u=vec2((floorUv.x-.5)*18.,floorUv.y*18.);float nth=floor((u.y-455.)/22.);vec2 q=vec2(u.x,u.y-455.-(nth+.5)*22.);
float a=atan(q.y,q.x),r=length(q)+a/6.2831853*1.5,k=fract(r/1.5),wire=smoothstep(.2,.3,k)*(1.-smoothstep(.62,.72,k))*smoothstep(1.4,1.7,r)*(1.-smoothstep(7.4,7.6,r));
float beat=.5+.5*sin(hotTime*.9+nth*2.1),run=.5+.5*sin(a*2.-hotTime*1.7+r*.5),core=1.-abs(k-.46)*4.;
vec3 glow=mix(vec3(.72,.045,.01),vec3(1.25,.27,.025),clamp(core*(.35+.65*run),0.,1.));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.02,.015),wire*.92);
totalEmissiveRadiance+=glow*wire*(.42+.5*beat);
totalEmissiveRadiance+=vec3(.5,.12,.03)*.16*(1.-smoothstep(2.,8.8,length(q)))*(.4+.6*beat);}`)
 }
 m.customProgramCacheKey=()=>'hot-iron'
 return m
}

// ---- A sieve over the flour, tapped from side to side --------------------------------------------------
export function sieve({mat,brass,scene},moving){
 const q=beside(646),y=q.y+15.5,root=new T.Group();root.position.set(q.x,y,q.z);root.rotation.y=q.turn;scene.add(root)
 const tin=mat(0xd8dcd8,{metalness:.55,roughness:.3}),red=mat(0xc0402e,{roughness:.35}),iron=mat(0x332f33,{roughness:.6}),beech=mat(0xd0995c,{roughness:.6}),powder=mat(0xf6ead2,{roughness:1})
 const pan=body(root,[
   [lathe([[5,-1.9],[5.25,-1.9],[5.35,1.9],[5.6,2],[5.6,2.25],[5.1,2.25],[5,1.9],[5,-1.9]],64),tin],[at(new T.CylinderGeometry(5.38,5.32,.8,64,1,true),0,.3,0),red],
   [at(new T.CylinderGeometry(5.05,5.05,.16,56),0,-1.7,0),powder],[at(lathe([[0,1.6],[1.6,1.2],[3.4,.3],[4.9,0]],40),0,-1.5,0),powder],
   ...Array.from({length:9},(_,i)=>{const u=-4.4+i*1.1,l=2*Math.sqrt(27-u*u)*.97;return [[at(new T.CylinderGeometry(.07,.07,l,6).rotateX(PI/2),u,-1.86,0),iron],[at(new T.CylinderGeometry(.07,.07,l,6).rotateZ(PI/2),0,-1.86,u),iron]]}).flat(),
   [at(new T.CylinderGeometry(.55,.7,7,18).rotateZ(PI/2),9,.4,0),beech],[at(new T.SphereGeometry(.75,18,12),12.5,.4,0),red]
 ])
 // It hangs from the ceiling by three cords.
 body(root,Array.from({length:3},(_,i)=>[new T.TubeGeometry(new T.LineCurve3(new V(cos(i*2.1+.5)*5.4,2,sin(i*2.1+.5)*5.4),new V(0,25,0)),1,.08,6),iron]))
 const N=130,snow=new T.InstancedMesh(new T.IcosahedronGeometry(.13,1),powder,N),o=new T.Object3D();snow.frustumCulled=false;root.add(snow)
 moving.push((t,dt,px,pz)=>{
   if(!(root.visible=hypot(px-q.x,pz-q.z)<120))return
   // Three quick taps, then a rest. The flour falls in clouds after the taps.
   const f=t*1.1%3,tap=f<1.5?sin(f*PI*4)*(1-f/1.5):0
   pan.position.x=.55*tap;pan.rotation.z=.05*tap;pan.position.y=.18*abs(tap)
   for(let i=0;i<N;i++){
     const v=(t*.36+i*.618)%1,a=i*2.4,r=4.7*Math.sqrt((i*.37)%1),puff=.55+.45*cos((t-v/.36)*1.1/3*2*PI)
     o.position.set(cos(a)*r+.7*sin(t*1.3+i)*v+.55*tap*(1-v),-2-v*13.2,sin(a)*r+.6*cos(t*1.1+i*2)*v);o.scale.setScalar(max(.01,(.55+.9*((i*.71)%1))*puff*min(1,(1-v)*9)));o.updateMatrix();snow.setMatrixAt(i,o.matrix)
   }
   snow.instanceMatrix.needsUpdate=true
 })
}

// ---- What moves over the road -----------------------------------------------------------------------------
export const giantKinds=({mat})=>({
 // The bath duck, out for a swim.
 duck(group){
   const yellow=mat(0xf6bd2a,{roughness:.3}),beak=mat(0xe8671f,{roughness:.35}),black=mat(0x1c1a1a,{roughness:.2}),white=mat(0xffffff,{roughness:.2}),foam=mat(0xeef8f8,{roughness:.8})
   const o=new T.Group();group.add(o)
   const b=body(o,[
     [at(new T.SphereGeometry(1.9,36,24).scale(.95,.72,1.15),0,1.15,.1),yellow],[at(new T.SphereGeometry(.9,24,16).scale(.8,.7,1.2),0,1.9,1.9,-.7),yellow],
     [at(new T.SphereGeometry(1.2,32,22),0,2.95,-1),yellow],...[-1,1].map(s=>[at(new T.SphereGeometry(1.1,24,16).scale(.3,.62,1),s*1.68,1.5,.3,-.25,s*.12),yellow]),
     [at(new T.SphereGeometry(.62,20,12).scale(1,.32,1.05),0,2.78,-2.2),beak],[at(new T.SphereGeometry(.5,20,12).scale(.9,.3,.9),0,2.55,-2.05),beak],
     ...[-1,1].flatMap(s=>[[at(new T.SphereGeometry(.24,14,10),s*.55,3.3,-1.95),white],[at(new T.SphereGeometry(.15,12,8),s*.58,3.32,-2.13),black]])
   ])
   const ring=body(o,[[at(new T.TorusGeometry(1.95,.42,12,48).rotateX(PI/2).scale(1,.62,1.15),0,.02,.1),foam]])
   // It lies on the water as the sink slopes: nose up where it swims uphill.
   let was=null,level=0,lean=0
   return Object.assign(o,{go(t,side,speed,at){
     if(was!==null&&abs(side-was)>.004){const k=clamp((at.y-level)/abs(side-was),-.5,.5);lean+=(k-lean)*.12}
     was=side;level=at.y;o.rotation.x=Math.atan(lean);b.position.y=.14*sin(t*3.4);b.rotation.z=.1*sin(t*2.7);b.rotation.x=.05*sin(t*3.4+1);const k=1+.05*sin(t*5);ring.scale.set(k,1,k)}})
 },
 // A jelly fresh from its mould. Whoever drives into it is thrown up.
 jelly(group){
   const red=mat(0xd2283a,{roughness:.12,emissive:0x7a0a18,emissiveIntensity:.35}),pale=mat(0xf4e4c6,{roughness:.35}),green=mat(0x4f8f3a,{roughness:.5}),o=new T.Group();group.add(o)
   const g=mergeVertices(lathe([[0,2.5],[.55,2.48],[.95,2.3],[1.1,1.95],[1.2,1.75],[1.6,1.6],[1.75,1.2],[1.85,.95],[2.15,.75],[2.3,.3],[2.25,.1],[0,.1]],96)),P=g.attributes.position
   // Flutes, as the mould has them.
   for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),r=hypot(x,z);if(r>.6){const k=1+.075*cos(Math.atan2(z,x)*12);P.setX(i,x*k);P.setZ(i,z*k)}}
   g.computeVertexNormals()
   body(o,[[lathe([[0,0],[2.6,0],[2.9,.16],[2.85,.24],[2.5,.12],[0,.12]],56),pale]])
   const wob=body(o,[[g,red],[at(new T.SphereGeometry(.42,20,14),0,2.75,0),red],...[-1,1].map(s=>[at(new T.SphereGeometry(.5,14,10).scale(1,.16,.45),s*.5,2.52,.1,0,s*.5,s*.25),green])])
   return Object.assign(o,{go(t,side,speed){const k=.07*sin(t*7.3)+.035*sin(t*12.1);wob.scale.set(1-k*.6,1+k,1-k*.6);wob.rotation.z=.07*sin(t*5.2);wob.rotation.x=.06*sin(t*6.1+1)}})
 },
 // Peppercorns as big as a wheel, straight out of the mill.
 pepper(group){
   const raw=new T.IcosahedronGeometry(1.02,14);raw.deleteAttribute('uv');raw.deleteAttribute('normal')
   // Joined at its corners, so that it is shaded round and its wrinkles are soft.
   const g=mergeVertices(raw),P=g.attributes.position,v=new V()
   for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).normalize();const r=1.02*(1-.07*abs(sin(v.x*5.1+v.y*3.3+1)*sin(v.y*4.7-v.z*4.1))-.04*abs(sin(v.z*9+v.x*7)));v.multiplyScalar(r);P.setXYZ(i,v.x,v.y,v.z)}
   g.computeVertexNormals()
   const o=new T.Group(),ball=new T.Mesh(g,mat(0x4a3020,{roughness:.75}));ball.castShadow=ball.receiveShadow=true;ball.position.y=.98;o.add(ball);group.add(o)
   return Object.assign(o,{go(t,side,speed,at){o.scale.setScalar(max(.05,ease(min(at.side+at.p.left+5,at.p.right+5-at.side)/1.6)));ball.rotation.x=-side/1.0;ball.position.y=.98+.12*abs(sin(t*7))}})
 }
})
