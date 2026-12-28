// Draws what can be seen from far off on Red Rock Pass: the stone arch, the
// spring with its paper boat, the camper and hot-air balloons over the rim.
// The solid shapes are in landmarks.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {halos} from './evening.js'
import {noise} from './weather.js'
import {arch,archAt,spring,shore,springGap,camper,camperAt,awning} from './landmarks.js'
const {sin,cos,PI,abs,max,min,hypot,floor,round,atan2}=Math
const TEAL=0x2f8a86,CREAM=0xf3e6c6,CORAL=0xd9583a,ORANGE=0xe8742a,MUSTARD=0xeab044,INK=0x3a2a2c
const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
// Colored in the shape itself, so one material draws everything.
const tinted=(g,color)=>{
 g=g.index?g.toNonIndexed():g
 const c=new T.Color(color),n=g.attributes.position.count,list=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(list,i*3)
 g.setAttribute('color',new T.BufferAttribute(list,3));for(const key of Object.keys(g.attributes))if(!['position','normal','color'].includes(key))g.deleteAttribute(key)
 return g
}
// The arch where it stands. tools/build-desert-tops.mjs makes these two solid.
export function archShape(){
 const N=96,K=40,p=[],index=[],color=[],P=new T.Vector3(),side=new T.Vector3(sin(arch.a),0,cos(arch.a)),along=new T.Vector3(cos(arch.a),0,-sin(arch.a))
 for(let i=0;i<=N;i++){
   // The feet go on below the sand.
   const t=i/N,at=archAt(t),a=archAt(max(0,t-.01)),b=archAt(min(1,t+.01)),run=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z).normalize(),out=new T.Vector3().crossVectors(side,run).normalize()
   for(let k=0;k<K;k++){
     const q=k/K*2*PI,c=cos(q),s=sin(q),u=t*24
     // Broad and flat rather than round, with ledges where a bed is harder.
     const y=at.y+c*out.y*at.r,ledge=.1*sin(y*4.05)+.06*sin(y*7.3+1),lump=.13*sin(u*.9+2*q)+.1*sin(u*1.7-q*3+1)+.06*sin(u*3.1+q*5)
     const r=at.r*(1+lump)+ledge*(1-.6*abs(out.y))
     P.set(at.x,at.y,at.z).addScaledVector(out,c*r).addScaledVector(side,s*r*1.18)
     p.push(P.x,P.y,P.z);color.push(.92,.96+.06*sin(P.y*2.6),0)
   }
   if(i)for(let k=0;k<K;k++){const m=(k+1)%K,A=(i-1)*K+k,B=(i-1)*K+m,C=i*K+m,D=i*K+k;index.push(A,B,C,A,C,D)}
 }
 // Closed at both ends, so that its inside is known.
 for(const i of [0,N]){const at=archAt(i/N),m=p.length/3;p.push(at.x,at.y,at.z);color.push(.92,.96,0);for(let k=0;k<K;k++){const a=i*K+k,b=i*K+(k+1)%K;index.push(m,...i?[a,b]:[b,a])}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals()
 // Outward, whichever way the ring was wound.
 const n=g.attributes.normal,top=round(N/2)*K;let highest=top;for(let k=0;k<K;k++)if(p[(top+k)*3+1]>p[highest*3+1])highest=top+k
 if(n.getY(highest)<0){for(let i=0;i<index.length;i+=3)[index[i+1],index[i+2]]=[index[i+2],index[i+1]];g.setIndex(index);g.computeVertexNormals()}
 return g
}
// The camper around its own middle: painted parts, cloth and what glows.
export function camperShape(){
 const {l,w}=camper,body=[],glow=[],cloth=[]
 const add=(list,g,color,x=0,Y=0,z=0,rx=0,ry=0,rz=0)=>{if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);g.translate(x,Y,z);list.push(tinted(g,color));return g}
 const box=(list,c,x,Y,z,a,b,d,r=.1,...turn)=>add(list,new RoundedBoxGeometry(a,b,d,2,min(r,a/2.02,b/2.02,d/2.02)),c,x,Y,z,...turn)
 // Its side: low at the back, a round nose.
 const outline=new T.Shape();outline.moveTo(-l/2+.8,1.25);outline.lineTo(l/2-1,1.25);outline.quadraticCurveTo(l/2,1.3,l/2,2.4);outline.bezierCurveTo(l/2+.05,5,l/2-.8,6.6,l/2-3,6.75);outline.lineTo(-l/2+2.6,6.75);outline.bezierCurveTo(-l/2+.5,6.7,-l/2,5.2,-l/2,2.4);outline.quadraticCurveTo(-l/2,1.3,-l/2+.8,1.25)
 add(body,toCreasedNormals(new T.ExtrudeGeometry(outline,{depth:w-.7,bevelEnabled:true,bevelSize:.3,bevelThickness:.35,bevelSegments:8,curveSegments:32}),.7),CREAM,0,0,-(w-.7)/2)
 // The lower half in teal, with a coral line above it.
 const skirt=new T.Shape();skirt.moveTo(-l/2+.8,1.2);skirt.lineTo(l/2-1,1.2);skirt.quadraticCurveTo(l/2+.04,1.25,l/2+.04,2.4);skirt.lineTo(l/2,3.5);skirt.lineTo(-l/2+.02,3.5);skirt.lineTo(-l/2-.04,2.4);skirt.quadraticCurveTo(-l/2-.04,1.25,-l/2+.8,1.2)
 add(body,toCreasedNormals(new T.ExtrudeGeometry(skirt,{depth:w-.62,bevelEnabled:true,bevelSize:.33,bevelThickness:.36,bevelSegments:8,curveSegments:28}),.7),TEAL,0,0,-(w-.62)/2)
 for(const s of [-1,1])box(body,CORAL,0,3.72,s*(w/2+.02),l+.5,.26,.12,.05);for(const s of [-1,1])box(body,CORAL,s*(l/2+.28),3.72,0,.14,.26,w-.2,.05)
 // Windows: a frame, warm light, two bars.
 const pane=(x,Y,a,b,s=1)=>{box(body,0xb9bcc6,x,Y,s*(w/2+.03),a+.36,b+.36,.16,.3);box(glow,0xffffff,x,Y,s*(w/2+.09),a,b,.1,.25);box(body,0xb9bcc6,x,Y,s*(w/2+.12),.1,b,.08,.03);box(body,CORAL,x,Y+b/2+.42,s*(w/2+.4),a+.7,.12,.9,.05,s*.35)}
 pane(-3.6,5,2.9,1.3);pane(4.35,5,1.9,1.3);pane(-2.6,5,3,1.3,-1);pane(2.8,5,3,1.3,-1)
 box(body,0xb9bcc6,l/2+.05,5.15,0,.5,1.7,3.6,.2,0,0,.28);box(glow,0xffffff,l/2+.14,5.2,0,.42,1.4,3.2,.2,0,0,.28)
 // Door with a round window, a step and a lamp.
 const D=1.95;box(body,CORAL,D,3.75,w/2+.05,2,4.4,.2,.3);add(body,new T.TorusGeometry(.55,.1,12,44),0xb9bcc6,D,4.95,w/2+.18);add(glow,new T.CircleGeometry(.5,44),0xffffff,D,4.95,w/2+.18);add(body,new T.SphereGeometry(.12,10,8),MUSTARD,D+.7,3.5,w/2+.24)
 box(body,0x9c6236,D,.62,w/2+1,2.2,.3,1.2,.08);for(const s of [-1,1])box(body,0x9c6236,D+s*.85,.24,w/2+1,.25,.6,1,.05)
 add(glow,new T.SphereGeometry(.22,12,10),0xffffff,D-1.45,5.6,w/2+.3);add(body,new T.CylinderGeometry(.1,.3,.2,22),INK,D-1.45,5.85,w/2+.3)
 // Wheels under their arches, a hitch, a jack and a roof box.
 for(const s of [-1,1]){
   add(body,new T.TorusGeometry(.82,.36,18,48),INK,-.9,1.18,s*(w/2-.1));add(body,new T.CylinderGeometry(.56,.56,.3,40),CREAM,-.9,1.18,s*(w/2+.02),PI/2);add(body,new T.SphereGeometry(.24,12,8),0xb9bcc6,-.9,1.18,s*(w/2+.18))
   add(body,new T.TorusGeometry(1.24,.15,12,40,PI),CREAM,-.9,1.3,s*(w/2+.12));add(body,new T.CylinderGeometry(.09,.09,2.4,16),0xb9bcc6,l/2+1,1.35,s*.5,0,-s*.38,PI/2)
   for(const x of [-5,4.9])add(body,new T.CylinderGeometry(.11,.2,1.3,16),0xb9bcc6,x,.62,s*1.9)
 }
 add(body,new T.CylinderGeometry(.16,.16,1.4,18),0xb9bcc6,l/2+1.9,.7,0);add(body,new T.LatheGeometry([[0,-.6],[.3,-.6],[.4,-.54],[.42,-.44],[.42,.36],[.38,.5],[.24,.6],[.1,.64],[.1,.74],[0,.74]].map(p=>new T.Vector2(...p)),36),MUSTARD,l/2+.9,2.05,0);add(body,new T.TorusGeometry(.2,.035,8,26).rotateX(PI/2),0xb9bcc6,l/2+.9,2.82,0);for(const u of [-.24,.2])add(body,new T.TorusGeometry(.425,.022,8,36).rotateX(PI/2),0xc98f2e,l/2+.9,2.05+u,0)
 box(body,MUSTARD,-2.4,7.4,.2,3.6,.9,2.6,.3);box(body,INK,-2.4,7.42,.2,.3,.95,2.66,.05);add(body,new T.CylinderGeometry(.28,.34,.7,22),0xb9bcc6,1.8,7.25,-1);add(body,new T.ConeGeometry(.5,.3,24),TEAL,1.8,7.75,-1)
 // Its aerial, as on every car here.
 add(body,new T.CylinderGeometry(.035,.05,3.6,12),INK,-5,8.4,-1.6);add(body,new T.SphereGeometry(.16,10,8),ORANGE,-5,10.2,-1.6)
 // Awning in stripes, its front edge scalloped.
 const A=-4,B=4,n=8,top=6.35,low=4.55,z0=w/2+.05,z1=w/2+3.35
 for(let i=0;i<n;i++){
   const a=A+(B-A)*i/n,b=A+(B-A)*(i+1)/n,c=i%2?CREAM:CORAL,sheet=new T.PlaneGeometry(b-a,1,1,6),q=sheet.attributes.position
   for(let j=0;j<q.count;j++){const v=.5-q.getY(j);q.setXYZ(j,q.getX(j)+(a+b)/2,top+(low-top)*v-.22*sin(PI*v),z0+(z1-z0)*v)}
   sheet.computeVertexNormals();cloth.push(tinted(sheet,c));const flap=new T.CircleGeometry((b-a)/2,24,PI,PI);add(cloth,flap,c,(a+b)/2,low,z1+.01)
 }
 for(const [x] of [[-3.6],[3.4]])add(body,new T.CylinderGeometry(.09,.1,low+.35,18),0xe9dcc0,x,low/2-.15,5.9)
 // Under it: a folding table with a radio-control transmitter, two chairs and a rug.
 box(body,0x9c6236,-3,1.65,4.6,2.4,.16,1.5,.06);for(const s of [-1,1])for(const t of [-1,1])add(body,new T.CylinderGeometry(.06,.06,2,12),0xb9bcc6,-3+s*.9,.72,4.6+t*.55,t*.14)
 box(body,INK,-3.2,2.05,4.6,.9,.6,.4,.12,-.25);add(body,new T.CylinderGeometry(.03,.03,1.3,12),0xb9bcc6,-3.5,2.9,4.5);for(const s of [-1,1])add(body,new T.SphereGeometry(.09,8,6),ORANGE,-3.2+s*.22,2.15,4.85)
 add(body,new T.CylinderGeometry(.16,.13,.36,22),CORAL,-2.2,1.9,4.8)
 for(const [x,c,a] of [[-.7,TEAL,-.35],[-5.2,MUSTARD,.5]]){const chair=[];box(chair,c,0,1,0,1.3,.12,1.1,.05);box(chair,c,0,1.75,-.6,1.3,1.1,.12,.05,-.22);for(const s of [-1,1]){box(chair,0x9c6236,s*.68,1.3,-.05,.12,.12,1.2,.04);for(const t of [-1,1])add(chair,new T.CylinderGeometry(.05,.05,1.5,12),0xb9bcc6,s*.66,.66,0,t*.5)};const g=mergeGeometries(chair);g.rotateY(a).translate(x,0,4.7);body.push(g)}
 for(let i=0;i<5;i++)box(cloth,[CORAL,CREAM,TEAL,CREAM,MUSTARD][i],1.1+i*.42,.05,5,.42,.05,2.6,.02)
 return {body:mergeGeometries(body),cloth:mergeGeometries(cloth),glow:mergeGeometries(glow)}
}
export function landmarks(scene,ground,stone){
 const paintwork=new T.MeshStandardMaterial({vertexColors:true,roughness:.42}),matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})
 // ---- The arch, of the same beds of rock as the hills ----
 {
   const o=new T.Mesh(archShape(),stone);o.castShadow=o.receiveShadow=true;scene.add(o)
 }
 // ---- The spring ----
 const clock={value:0},rings=Array.from({length:10},()=>new T.Vector4(0,0,-99,0))
 {
   const p=[0,0,0],uv=[0],index=[],M=64
   for(let i=0;i<M;i++){const a=i/M*2*PI,r=shore(a)+.55;p.push(cos(a)*r,0,sin(a)*r);uv.push(1);index.push(0,1+(i+1)%M,1+i)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('edge',new T.Float32BufferAttribute(uv,1));g.setIndex(index);g.computeVertexNormals();g.translate(spring.x,spring.level,spring.z)
   const water=new T.MeshStandardMaterial({color:0xffffff,roughness:.12,transparent:true})
   water.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{clock,rippleNoise:noise,rings:{value:rings}})
     s.vertexShader='attribute float edge;varying float rim;varying vec3 pondAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rim=edge;pondAt=position;')
     s.fragmentShader='uniform float clock;uniform sampler2D rippleNoise;uniform vec4 rings[10];varying float rim;varying vec3 pondAt;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float slow=texture2D(rippleNoise,pondAt.xz*.045+clock*vec2(.011,.007)).r,quick=texture2D(rippleNoise,pondAt.zx*.11-clock*vec2(.017,.012)).r;
      float edgeAt=rim+(slow-.5)*.12;
      diffuseColor.rgb=mix(vec3(.006,.125,.16),vec3(.045,.33,.31),smoothstep(.2,.9,edgeAt));
      // Soft bands of light that wander over the bottom, and a pale line along the shore.
      float light=smoothstep(.035,.0,abs(slow-quick))*.5;
      diffuseColor.rgb+=vec3(.10,.22,.17)*light*(1.-.5*rim);
      float shoreLine=smoothstep(.045,.0,abs(edgeAt-.93-.014*sin(clock*.8)));
      for(int i=0;i<10;i++){float age=clock-rings[i].z;if(age>0.&&age<2.4){float d=length(pondAt.xz-rings[i].xy),r=.25+age*1.5;shoreLine=max(shoreLine,rings[i].w*smoothstep(.16,.0,abs(d-r))*(1.-age/2.4));}}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,.82),shoreLine*.6);
      diffuseColor.a=smoothstep(1.,.955,edgeAt)*mix(.93,.6,smoothstep(.5,.96,edgeAt));`)
   }
   const o=new T.Mesh(g,water);o.receiveShadow=true;o.renderOrder=1;scene.add(o)
 }
 // A boat folded from a printed page.
 const boat=new T.Group()
 {
   const face=(points,color)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals();return tinted(g,color)}
   const L=1.25,W=.5,H=.62,parts=[]
   for(const s of [-1,1]){
     const bow=[L,H,0],stern=[-L,H,0],keelA=[.62,0,0],keelB=[-.62,0,0],lip=[0,.44,s*W]
     parts.push(face([keelB,keelA,lip],CREAM),face([keelA,bow,lip],CREAM),face([stern,keelB,lip],CREAM),face([[-.5,.3,s*.16],[.5,.3,s*.16],[0,1.32,0]],ORANGE))
   }
   const hull=new T.Mesh(mergeGeometries(parts),matte);hull.castShadow=true;boat.add(hull);scene.add(boat)
 }
 // ---- The camper, seen from its door side along +z ----
 {
   const {w}=camper,y0=camper.y,{body,cloth,glow}=camperShape()
   const place=new T.Matrix4().makeRotationY(camper.a).setPosition(camper.x,y0,camper.z),lit=new T.MeshBasicMaterial({color:new T.Color(0xffc266).multiplyScalar(1.5)})
   for(const [list,m,shadow] of [[body,paintwork,1],[cloth,matte,1],[glow,lit,0]]){const o=new T.Mesh(list.applyMatrix4(place),m);o.castShadow=o.receiveShadow=!!shadow;scene.add(o)}
   const [hx,hz]=camperAt(.5,w/2+.4),[ix,iz]=camperAt(-3.6,w/2+.5),[jx,jz]=camperAt(4.35,w/2+.5);halos(scene,[[hx,y0+5.6,hz,.8],[ix,y0+5,iz,.7],[jx,y0+5,jz,.7]],{size:4,strength:.4})
 }
 // ---- Balloons ----
 const fleet=[]
 {
   const looks=[[CORAL,CREAM,MUSTARD],[TEAL,CREAM,ORANGE],[MUSTARD,TEAL,CREAM]],line=range(0,1,22).map(t=>{const a=PI*(.04+.80*t);return [sin(a)**.92*(1-.10*t),cos(a)*1.12]})
   const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,emissive:0xff9a4a,emissiveIntensity:.05})
   // The haze takes less of them than of the rocks around.
   skin.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth*=.55;\n#endif')}
   looks.forEach((colors,k)=>{
     const g=new T.LatheGeometry(line.slice().reverse().map(p=>new T.Vector2(...p)),48).toNonIndexed(),p=g.attributes.position,list=[]
     const paints=colors.map(c=>new T.Color(c))
     for(let i=0;i<p.count;i+=3){
       const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,gore=floor((atan2(x,z)/PI+1)*8-1e-6)
       // Gores in two colors, with a band, chevrons or a plain cap.
       const c=k===0?paints[y>.86?2:gore%2]:k===1?paints[abs(y-.18-.16*(gore%2))<.17?2:gore%4<2?0:1]:paints[y<-.42?1:y>.62?2:gore%2?0:2]
       for(let j=0;j<3;j++)list.push(c.r,c.g,c.b)
     }
     // Each gore bulges a little.
     for(let i=0;i<p.count;i++){const a=atan2(p.getX(i),p.getZ(i)),f=1+.022*abs(sin(a*8));p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}
     g.setAttribute('color',new T.Float32BufferAttribute(list,3));g.computeVertexNormals();g.deleteAttribute('uv')
     const basket=[];const add=(h,c)=>basket.push(tinted(h,c));add(new RoundedBoxGeometry(.34,.26,.34,1,.04).translate(0,-1.42,0),0x9c6236);add(new T.BoxGeometry(.37,.05,.37).translate(0,-1.29,0),INK)
     for(const s of [-1,1])for(const t of [-1,1]){const h=new T.CylinderGeometry(.008,.008,.52,4);h.rotateX(t*.16).rotateZ(-s*.16);add(h.translate(s*.2,-1.08,t*.2),INK)}
     const o=new T.Group();o.add(new T.Mesh(g,skin),new T.Mesh(mergeGeometries(basket),matte));scene.add(o);fleet.push(o)
   })
 }
 const courses=[[-26,-128,52,14,.0016,0],[116,-62,60,12,.0021,2],[-120,42,50,13,.0018,4]]
 const push=new T.Vector2()
 let next=0,last=0
 return (time,dt,sim)=>{
   clock.value=time
   fleet.forEach((o,i)=>{const [x,z,y,size,speed,phase]=courses[i],a=time*speed*2*PI/3+phase;o.position.set(x+12*sin(a),y+3.5*sin(time*.11+phase),z+10*cos(a*.8));o.scale.setScalar(size);o.rotation.set(.025*sin(time*.23+phase),time*.02+phase,.025*cos(time*.19))})
   const a=time*.09,r=spring.r*.42
   {
     let x=spring.x+r*cos(a)+.3*sin(time*.4)+push.x,z=spring.z+r*sin(a*1.3)+push.y
     // A vehicle pushes it aside, and it drifts back.
     if(sim){const u=x-sim.p.x,v=z-sim.p.z,d=max(.1,hypot(u,v));if(d<3&&abs(sim.p.y-spring.level)<2){push.x+=u/d*(3-d);push.y+=v/d*(3-d)}}
     push.multiplyScalar(1-min(1,dt*.5));const out=springGap(x,z)+1.3;if(out>0){const u=x-spring.x,v=z-spring.z,k=1-out/hypot(u,v);x=spring.x+u*k;z=spring.z+v*k}
     boat.position.set(x,spring.level-.12+.035*sin(time*1.6),z)
   }
   boat.rotation.set(.07*sin(time*1.3),-a*1.1,.06*cos(time*1.1),'YXZ')
   // Wheels in the water leave rings.
   if(sim&&time-last>.16&&hypot(sim.p.x-spring.x,sim.p.z-spring.z)<9&&sim.p.y<spring.level+1.6&&hypot(sim.v.x,sim.v.z)>.3){
     const w=sim.wheels?.[next%4]?.p??sim.p,x=w.x??sim.p.x,z=w.z??sim.p.z
     if(springGap(x,z)<-.2){rings[next%10].set(x,z,time,min(1,hypot(sim.v.x,sim.v.z)/3));next++;last=time}
   }
 }
}
