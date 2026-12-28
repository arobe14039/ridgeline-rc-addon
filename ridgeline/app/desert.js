// Draws what wild.js planned for Red Rock Pass: scanned boulders, quiver trees,
// bushes and the camp, dry grass, and the life in between.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {whenScanned,stand,parts,picture} from './scans.js'
import {noise,density} from './weather.js'
import {fire} from './wild.js'
const {PI,sin,cos,min,max,abs,hypot,floor}=Math
const V=T.Vector3
// Pictures are neutral stone and gray wood. The desert's dust is on all of it.
const dusty={pillars:0xe9a27c,block:0xe0997a,lump:0xe39a72,log:0xe8c4a2,fire:0xd9a88a}
// How far away each still shows. Small plants go first.
const reach={quiverA:3,quiverB:2.4,pillars:2.4,block:2.4,lump:2,log:1.6,barrel:2,crate:2,chest:2,fire:2,generator:2,scrubA:1.3,scrubB:1.3,othonna:1.2,rooibosA:1.2}
export function dressDesert(scene,things,details){
 whenScanned(()=>{
   for(const [name,list] of Object.entries(Object.groupBy(things,o=>o.scan))){
     const meshes=stand(scene,name,list)
     for(const mesh of meshes){
       if(dusty[name])mesh.material.color.set(dusty[name]).multiplyScalar(1.9)
       mesh.computeBoundingSphere();mesh.userData.reach=reach[name]??1
       details.push(mesh)
     }
   }
 },'scans-desert.bin')
}
// Loose stones and grit take the shape of real ones, fitted to the size that
// debris.js rolls them at.
const stoneFaces=['boulders-01','boulders-01','rocks-01','stones-01'].map(name=>'scan-desert-namaqualand-'+name+'.webp')
export function realStones(kinds){
 whenScanned(()=>kinds.forEach((geometry,i)=>{
   const [part]=parts(['stoneA','stoneB','stoneC','stoneD','gritA','gritB','gritC','gritD'][i]),g=part.geometry.clone()
   g.computeBoundingBox()
   const {min:a,max:b}=g.boundingBox,m=new T.Matrix4().makeScale(2/(b.x-a.x),2/(b.y-a.y),2/(b.z-a.z)).multiply(new T.Matrix4().makeTranslation(-(a.x+b.x)/2,-(a.y+b.y)/2,-(a.z+b.z)/2))
   g.applyMatrix4(m)
   for(const key of ['position','normal','uv'])geometry.setAttribute(key,g.attributes[key])
   geometry.setIndex(g.index);geometry.boundingSphere=geometry.boundingBox=null
 }),'scans-desert.bin')
}
// A clump of dry grass: thin curved blades, bleached at the tips.
export function tuftGeometry(seed=5,blades=20){
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const xyz=[],color=[],index=[]
 for(let i=0;i<blades;i++){
   const a=rand()*2*PI,from=rand()*.13,tall=.45+rand()*.55,bow=.12+rand()*.5,wide=.014+rand()*.011,turn=a+(rand()-.5)*1.6,pale=.75+rand()*.5,k=xyz.length/3
   for(let j=0;j<=3;j++){
     const t=j/3,r=from+bow*t*t*tall,y=tall*t*(1-.22*t*bow),w=wide*(1-t*.94)
     for(const s of [-1,1]){xyz.push(cos(a)*r-sin(turn)*w*s,y,sin(a)*r+cos(turn)*w*s);const l=(.3+.75*t)*pale;color.push(l,l*(.98-.02*t),l*(.8-.08*t))}
     if(j<3)index.push(k+j*2,k+j*2+1,k+j*2+2,k+j*2+1,k+j*2+3,k+j*2+2)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 // Lit from above like the ground around it, whichever way a blade faces.
 g.setAttribute('normal',new T.Float32BufferAttribute(xyz.map((v,i)=>i%3===1?.92:v*.7),3))
 g.setIndex(index)
 return g
}

// ---- Life ------------------------------------------------------------------------
// Everything here follows the clock, so all players in a room see the same.
const soft=`float puff(vec2 uv){float d=length(uv-.5)*2.;return max(0.,1.-d*d);}`
// Soft dots that face the camera. attributes: size, seed, tone (0 dark, 1 bright).
function haze(count,{glow=false,color=[1,1,1],alpha=1}){
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3),3),look=new T.BufferAttribute(new Float32Array(count*3),3)
 g.setAttribute('position',pos);g.setAttribute('look',look)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending,uniforms:{noise,scale:{value:600}},
   vertexShader:`attribute vec3 look;varying vec3 vLook;uniform float scale;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vLook=look;gl_PointSize=min(400.,look.x*scale/max(.3,-p.z));}`,
   fragmentShader:`uniform sampler2D noise;varying vec3 vLook;${soft}
   void main(){float n=texture2D(noise,gl_PointCoord*.31+vLook.z).r,a=puff(gl_PointCoord)*vLook.y*${glow?'1.':'smoothstep(.25,.75,n)'};if(a<.004)discard;
    gl_FragColor=vec4(vec3(${color.map(v=>v.toFixed(3))})*(.75+.5*n),a*${alpha.toFixed(3)});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const points=new T.Points(g,m);points.frustumCulled=false
 return {points,set(i,x,y,z,size,a,seed){pos.setXYZ(i,x,y,z);look.setXYZ(i,size,a,seed)},done(n,scale){g.setDrawRange(0,n);m.uniforms.scale.value=scale;pos.needsUpdate=look.needsUpdate=true}}
}
// A bird of prey from above: broad wings with fingered tips, wedge tail.
function hawk(){
 const wing=s=>{
   const line=[[0,-.16],[.42,-.24],[.8,-.17],[1.12,-.05],[1.42,.02],[1.2,.07],[1.4,.14],[1.14,.14],[1.3,.24],[1.02,.19],[.62,.24],[.3,.27],[0,.3]],shape=new T.Shape()
   line.forEach(([x,y],i)=>i?shape.lineTo(x*s,y):shape.moveTo(x*s,y))
   const g=new T.ShapeGeometry(shape).rotateX(PI/2),p=g.attributes.position
   for(let i=0;i<p.count;i++){const x=abs(p.getX(i));p.setY(i,.05*sin(x*2.2))}
   g.computeVertexNormals();return g
 }
 const body=new T.SphereGeometry(.13,12,8).scale(.8,.7,3.2),tail=new T.CircleGeometry(.42,7,PI/2-.42,.84).rotateX(PI/2).translate(0,0,.28)
 return {wings:[wing(1),wing(-1)],body:mergeGeometries([body.toNonIndexed(),tail.toNonIndexed()].map(g=>{g.deleteAttribute('uv');return g}))}
}
// Twigs bent around a ball, thicker towards the middle.
function tumbleweed(){
 let seed=71;const rand=()=>(seed=seed*16807%2147483647)/2147483647,list=[]
 for(let i=0;i<150;i++){
   const a=rand()*2*PI,v=rand()*2-1,h=Math.sqrt(1-v*v),out=new V(cos(a)*h,v,sin(a)*h),side=new V(rand()-.5,rand()-.5,rand()-.5).cross(out).normalize()
   const from=.1+rand()*.35,far=.8+rand()*.24,bend=.35+rand()*.8
   const curve=new T.QuadraticBezierCurve3(out.clone().multiplyScalar(from),out.clone().multiplyScalar(far*.75).addScaledVector(side,bend*.35),out.clone().multiplyScalar(far*.72).addScaledVector(side,bend).setLength(far))
   list.push(new T.TubeGeometry(curve,5,.006+rand()*.009,3,false))
 }
 return mergeGeometries(list)
}
export function desertLife(scene,ground){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const base=ground(fire.x,fire.z)
 // ---- Campfire ----
 const flameMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{noise,clock:{value:0}},
   vertexShader:`varying vec2 vUv;varying float lean;void main(){vUv=uv;
    // Turns about its own upright to face the camera.
    vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 to=cameraPosition-o.xyz;vec2 f=normalize(to.xz);float wide=length(instanceMatrix[0].xyz),tall=length(instanceMatrix[1].xyz);lean=o.x*3.1+o.z*1.7;
    vec3 p=o.xyz+vec3(f.y,0.,-f.x)*position.x*wide+vec3(0.,position.y*tall,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`uniform sampler2D noise;uniform float clock;varying vec2 vUv;varying float lean;
    void main(){
     float y=vUv.y,n=texture2D(noise,vec2(vUv.x*.21+lean,y*.16-clock*.38)).r,k=texture2D(noise,vec2(vUv.x*.5-lean,y*.4-clock*.71)).r;
     float x=(vUv.x-.5)*2.+(n-.5)*1.7*y;
     float body=1.-abs(x)/(max(.02,(1.-y)*(.42+.5*sqrt(y))*1.35)),heat=clamp(body*1.5+(k-.5)*1.6-y*.55,0.,1.);
     heat*=smoothstep(0.,.07,y)*smoothstep(1.,.75,y);
     gl_FragColor=vec4(mix(vec3(1.5,.16,.01),vec3(3.,1.05,.2),heat)*heat,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`})
 const flames=new T.InstancedMesh(new T.PlaneGeometry(1,1).translate(0,.5,0),flameMaterial,5),dummy=new T.Object3D()
 ;[[0,0,2.1,2.9],[.55,.3,1.4,1.9],[-.5,.35,1.5,2.1],[.2,-.55,1.4,1.7],[-.35,-.4,1.2,1.5]].forEach(([x,z,w,h],i)=>{dummy.position.set(fire.x+x,base+.18,fire.z+z);dummy.scale.set(w,h,1);dummy.updateMatrix();flames.setMatrixAt(i,dummy.matrix)})
 flames.frustumCulled=false;scene.add(flames)
 const charred=new T.MeshStandardMaterial({color:0x2a1a12,roughness:1,emissive:0xff4a10,emissiveIntensity:.35}),wood=[]
 for(let i=0;i<6;i++){const a=i*PI/3+.2;wood.push(new T.CylinderGeometry(.13,.16,1.9,9).rotateZ(1.02).translate(.62,.42,0).rotateY(a))}
 const logs=new T.Mesh(mergeGeometries(wood),charred);logs.position.set(fire.x,base,fire.z);logs.castShadow=true;scene.add(logs)
 // Ash inside the ring, higher in the middle.
 const ash=new T.Mesh(new T.CircleGeometry(1.62,28).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x2b211d,roughness:1})),heap=ash.geometry.attributes.position
 heap.setY(0,.14);ash.geometry.computeVertexNormals();ash.position.set(fire.x,base+.03,fire.z);ash.receiveShadow=true;scene.add(ash)
 const glow=haze(26,{glow:true,color:[2.2,.62,.1]}),smoke=haze(18,{color:[.5,.42,.38],alpha:.34})
 // ---- Dust devils and the haze they carry ----
 const spout=haze(150,{color:[.74,.36,.17],alpha:.42}),devils=[[-28,-22,19,11,.021,0],[30,28,17,14,.017,2.1],[10,150,24,20,.015,4]]
 scene.add(glow.points,smoke.points,spout.points)
 // ---- Birds ----
 const {wings,body}=hawk(),feather=new T.MeshStandardMaterial({color:0x2c1f18,roughness:.95,side:T.DoubleSide}),birds=[]
 for(const [x,z,r,y,speed,size,phase] of [[-18,-34,25,31,.115,1.5,0],[-10,-30,20,35,.13,1.35,2.4],[34,-20,28,38,-.1,1.6,1],[-6,132,26,28,.12,1.5,3],[14,140,32,35,-.095,1.45,5],[-40,40,24,33,-.12,1.4,4]]){
   const o=new T.Group(),arms=wings.map(g=>{const m=new T.Mesh(g,feather);o.add(m);return m});o.add(new T.Mesh(body,feather));o.scale.setScalar(size);scene.add(o)
   birds.push({o,arms,x,z,r,y,speed,phase})
 }
 // ---- Tumbleweeds ----
 // They blow across in the wind, from one rim to the other, clear of the jumps.
 const twigs=new T.MeshStandardMaterial({color:0xb48a58,roughness:1}),shape=tumbleweed(),weeds=[]
 for(const [z,size,speed,at,sway] of [[-14,.95,4.3,0,7],[9,.75,5.1,62,5],[45,1.1,3.9,120,3],[-24,.8,4.7,150,4],[128,1,4.6,40,8],[158,.85,5.2,110,7]]){
   const m=new T.Mesh(shape,twigs);m.castShadow=true;scene.add(m);weeds.push({m,z,size,speed,at,sway,push:new V(),y:null})
 }
 const WAY=184,axis=new V()
 return function update(seconds,dt,sim,scale){
   const t=seconds%3600
   flameMaterial.uniforms.clock.value=t
   charred.emissiveIntensity=.35+.2*sin(t*7)*sin(t*3.1)
   const share=min(1,density.value)
   for(let i=0;i<26;i++){
     const life=(t*(.32+i%5*.05)+i*.618)%1,a=i*2.4+life*3
     if(i<2)glow.set(i,fire.x,base+.4+i*.6,fire.z,5.5-i*2+.4*sin(t*(9+i*4)),.1,0)
     else glow.set(i,fire.x+cos(a)*(.3+life*.8)+life*life*1.6,base+.5+life*(3.4+i%4),fire.z+sin(a)*(.3+life*.7),.045+.03*(i%3),(1-life)*1.4,i)
   }
   glow.done(26,scale)
   for(let i=0;i<18;i++){const life=(t*.085+i/18)%1;smoke.set(i,fire.x+life*life*6+.5*sin(i*2.1+t*.4),base+2+life*13,fire.z+.6*cos(i*1.7+t*.3)-life*1.5,1.2+life*4.6,min(1,life*5)*(1-life)**1.5,i*.37+t*.02)}
   smoke.done(18,scale)
   const each=floor(50*share);let k=0
   for(const [X,Z,rx,rz,speed,phase] of devils){
     const p=t*speed*2+phase,x=X+rx*sin(p*1.3),z=Z+rz*sin(p*1.9+phase),y=ground(x,z)
     // They die down and come back.
     const alive=T.MathUtils.smoothstep(sin(t*.045+phase*2),-.35,.1)
     for(let i=0;i<each;i++){
       const up=((i*.618+t*(.1+i%4*.012))%1),h=up**1.25*13,r=.35+h*.16+.25*sin(t*2+h),a=i*2.4+t*(5.4-up*2.6)
       spout.set(k++,x+cos(a)*r+.7*sin(h*.42+t*.9),y+h,z+sin(a)*r+.5*cos(h*.36+t*.7),.8+up*2.5,alive*min(1,up*9)*(1-up)**.8,i*.29)
     }
   }
   spout.done(k,scale)
   for(const b of birds){
     const a=b.phase+t*b.speed*(reduced?.4:1),turn=Math.sign(b.speed),beat=max(0,sin(t*.31+b.phase*3)-.72)*3.5
     b.o.position.set(b.x+cos(a)*b.r,b.y+2.2*sin(t*.13+b.phase),b.z+sin(a)*b.r)
     b.o.rotation.set(0,-a+(turn>0?PI:0),turn*.34,'YXZ')
     const lift=.12+.03*sin(t*1.7+b.phase)+beat*.55*sin(t*9+b.phase)
     b.arms[0].rotation.z=lift;b.arms[1].rotation.z=-lift
   }
   for(const w of weeds){
     const gone=((t+w.at)*w.speed)%WAY,x=gone-WAY/2,z=w.z+w.sway*sin(x*.045+w.at),r=w.size
     const {m,push}=w,X=x+push.x,Z=z+push.z
     // A vehicle knocks it aside. The wind brings it back to its path.
     const dx=X-sim.p.x,dz=Z-sim.p.z,near=hypot(dx,dz),reach=r+1.1
     if(near<reach&&abs(m.position.y-sim.p.y)<2){const k=(reach-near)/max(near,.1);push.x+=dx*k;push.z+=dz*k}
     push.multiplyScalar(1-min(1,dt*.35))
     const y=max(ground(X,Z),ground(X+.7,Z)-.2,ground(X-.7,Z)-.2)+r*.86+abs(sin(x*.9+w.at))**2*.5*r
     w.y=w.y===null||abs(y-w.y)>6?y:w.y+(y-w.y)*min(1,dt*9)
     m.position.set(X,w.y,Z);m.scale.setScalar(r)
     axis.set(.12*sin(w.at),.1,-1).normalize();m.quaternion.setFromAxisAngle(axis,gone/r*.85)
   }
 }
}
export const stoneMaterial=i=>new T.MeshStandardMaterial({map:picture(stoneFaces[i%4],true),color:new T.Color().setScalar(2.8),roughness:.95})
