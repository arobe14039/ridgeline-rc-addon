// Draws Geyser Basin: the Prism and its colored crust, geysers and steam, the
// filling station, the oil field and the bridge. Where it all stands and what is
// solid is in basin.js, the shapes are in basinkit.js.
import * as T from './node_modules/three/build/three.module.js'
import {basinShape} from './basinkit.js'
import {kitMaterial} from './desertkit.js'
import {haze} from './desert.js'
import {halos,festoon} from './evening.js'
import {noise,density} from './weather.js'
import {bridge,prism,prismShore,prismGap,geysers,geyserAt,stands} from './basin.js'
const {sin,cos,PI,min,max,hypot,floor,atan2,abs}=Math
const smooth=T.MathUtils.smoothstep

// ---- The Prism -----------------------------------------------------------------------
// One set of rings for the water and the wet crust round it, from the deep blue middle out.
const rings=`
 uniform float clock;uniform sampler2D rippleNoise;varying float out1;varying vec3 basinAt;
 vec3 prismColor(float d,float wobble){
   // d: distance from the shore, below zero in the water.
   d+=wobble;
   vec3 c=mix(vec3(.004,.045,.21),vec3(.008,.20,.42),smoothstep(-7.,-4.4,d));
   c=mix(c,vec3(.03,.44,.46),smoothstep(-4.1,-3.3,d));c=mix(c,vec3(.16,.50,.20),smoothstep(-2.6,-1.9,d));
   c=mix(c,vec3(.86,.58,.05),smoothstep(-1.2,-.5,d));c=mix(c,vec3(.80,.25,.025),smoothstep(.5,1.2,d));
   c=mix(c,vec3(.42,.085,.03),smoothstep(2.2,3.1,d));return mix(c,vec3(.55,.30,.16),smoothstep(4.4,5.6,d));
 }
`
const wet=(material,fragment)=>{
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{clock,rippleNoise:noise})
   s.vertexShader='attribute float shoreGap;varying float out1;varying vec3 basinAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n out1=shoreGap;basinAt=position;')
   s.fragmentShader=rings+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragment)
 }
 material.customProgramCacheKey=()=>'prism'+(material.roughness>.3?'crust':'water')
 return material
}
const clock={value:0}
function hotSpring(scene,land){
 // The crust: the ground's own triangles, so that it never floats.
 {
   const P=land.attributes.position,N=land.attributes.normal,I=land.index.array,ids=new Map(),xyz=[],up=[],gap=[],index=[]
   for(let t=0;t<I.length;t+=3){
     const x=P.getX(I[t]),z=P.getZ(I[t]);if(abs(x-prism.x)>17||abs(z-prism.z)>17)continue
     const g=[0,1,2].map(k=>prismGap(P.getX(I[t+k]),P.getZ(I[t+k])));if(min(...g)>7.4)continue
     for(let k=0;k<3;k++){const i=I[t+k];if(!ids.has(i)){ids.set(i,ids.size);xyz.push(P.getX(i),P.getY(i),P.getZ(i));up.push(N.getX(i),N.getY(i),N.getZ(i));gap.push(g[k])}index.push(ids.get(i))}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(up,3));g.setAttribute('shoreGap',new T.Float32BufferAttribute(gap,1));g.setIndex(index)
   const crust=wet(new T.MeshStandardMaterial({roughness:.5,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),`
     float w=texture2D(rippleNoise,basinAt.xz*.06).r-.5,fine=texture2D(rippleNoise,basinAt.zx*.31).r-.5;
     // Runnels that carry the color outward.
     float way=atan(basinAt.z-(${prism.z.toFixed(1)}),basinAt.x-${prism.x.toFixed(1)}),run=pow(abs(sin(way*7.+w*3.)),6.)*1.5;
     diffuseColor.rgb=prismColor(out1-run,w*2.6+fine*.9)*(.92+fine*.5);diffuseColor.a=.94*(1.-smoothstep(4.6,7.2,out1-run+w*2.));`)
   const o=new T.Mesh(g,crust);o.receiveShadow=true;scene.add(o)
 }
 const M=80,K=10,p=[prism.x,prism.level,prism.z],gap=[-prism.r],index=[]
 for(let j=1;j<=K;j++)for(let i=0;i<M;i++){const a=i/M*2*PI,r=(prismShore(a)+.35)*j/K;p.push(prism.x+cos(a)*r,prism.level,prism.z+sin(a)*r);gap.push(r-prismShore(a))}
 for(let i=0;i<M;i++){const n=(i+1)%M;index.push(0,1+n,1+i);for(let j=0;j<K-1;j++){const a=1+j*M+i,b=1+j*M+n;index.push(a,b,a+M,b,b+M,a+M)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('shoreGap',new T.Float32BufferAttribute(gap,1));g.setIndex(index);g.computeVertexNormals()
 const water=wet(new T.MeshStandardMaterial({roughness:.14,transparent:true}),`
   float slow=texture2D(rippleNoise,basinAt.xz*.05+clock*vec2(.009,.006)).r,quick=texture2D(rippleNoise,basinAt.zx*.12-clock*vec2(.015,.011)).r;
   diffuseColor.rgb=prismColor(out1,(slow-.5)*1.5)+vec3(.10,.20,.17)*smoothstep(.04,.0,abs(slow-quick))*.5;
   // Slow rings from the middle, where the water wells up.
   float d=length(basinAt.xz-vec2(${prism.x.toFixed(1)},${prism.z.toFixed(1)}));diffuseColor.rgb+=vec3(.05,.13,.16)*pow(max(0.,sin(d*2.2-clock*1.5+slow*4.)),8.)*exp(-d*.42);
   diffuseColor.a=.94*smoothstep(.34,.05,out1);`)
 const o=new T.Mesh(g,water);o.receiveShadow=true;o.renderOrder=1;scene.add(o)
}

export function geyserBasin(scene,land,ground){
 hotSpring(scene,land)
 // ---- Everything that somebody built: one material, one mesh for each shape ----
 const matter=kitMaterial(),shapes=new Map(),shape=name=>shapes.get(name)??shapes.set(name,basinShape(name)).get(name)
 const show=(name,parent=scene)=>{const o=new T.Mesh(shape(name),matter);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 const at={},pumps=[]
 for(const [name,x,z,a] of stands){
   const o=new T.Group(),y=ground(x,z);o.position.set(x,y,z);o.rotation.y=a;scene.add(o);show(name,o);at[name]=o
   if(name==='pumpjack'){
     const beam=new T.Group(),crank=new T.Group(),rod=new T.Mesh(new T.CylinderGeometry(.045,.045,1,10).translate(0,-.5,0),dark),arms=[-1,1].map(s=>{const m=new T.Mesh(new T.CylinderGeometry(.07,.07,1,10).translate(0,.5,0),dark);m.position.z=s*.42;o.add(m);return m})
     beam.position.set(.1,4.6,0);crank.position.set(-2.7,1.75,0);show('beam',beam);show('crank',crank);rod.castShadow=true;o.add(beam,crank,rod)
     pumps.push({beam,crank,rod,arms,at:pumps.length*2.1,pace:pumps.length?.74:.9})
   }
 }
 {const o=show('bridge');o.position.set(bridge.x,bridge.y,bridge.z)}
 // ---- Painted words ----
 const words=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';draw(x);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1})}
 const board=(parent,material,w,h,x,y,z,turn=0)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),material);o.position.set(x,y,z);o.rotation.y=turn;parent.add(o)}
 const name=words(1024,512,c=>{
   c.fillStyle='#fff3da';c.font='italic 800 214px "Barlow Condensed",sans-serif';c.fillText('LAST DROP',512,130,960)
   c.fillStyle='#d9583a';c.font='800 160px "Barlow Condensed",sans-serif';c.fillText('LAST DROP',512,390,900)
 }),half=(material,k)=>{const m=material.clone();m.map=material.map.clone();m.map.repeat.set(1,.5);m.map.offset.set(0,k*.5);m.map.needsUpdate=true;return m}
 const light=half(name,1),coral=half(name,0)
 board(at.station,light,8,1.05,0,6.24,2.8+.285)
 const sign=new T.Group();sign.position.y=8.95;at.signpost.add(sign);show('sign',sign);board(sign,coral,5.3,1.3,0,1.5,.52);board(sign,coral,5.3,1.3,0,1.5,-.52,PI)
 {const m=words(1024,256,c=>{c.fillStyle='#fff3da';c.font='800 190px "Barlow Condensed",sans-serif';c.fillText('BLACK GOLD',512,136,980)})
  for(const s of [-1,1])board(at.tank,m,4,.9,0,2.2,s*1.425,s<0?PI:0)}
 // ---- The wind pump ----
 const head=new T.Group();head.position.y=9.8;at.windpump.add(head);show('vane',head);const rotor=new T.Group();rotor.position.z=.45;head.add(rotor);show('rotor',rotor)
 // ---- Lights: strings round the station's yard, and a glow below its canopy ----
 {
   const S=at.station,p=(x,y,z)=>S.localToWorld(new T.Vector3(x,y,z)).toArray();S.updateMatrixWorld(true)
   const small=new T.Group();small.scale.setScalar(.4);scene.add(small)
   festoon(small,[[p(-5.4,5.6,10),p(-4.2,5.55,8.3),p(0,5.6,10.25),p(4.2,5.55,8.3),p(5.4,5.6,10)].map(q=>q.map(v=>v/.4)),[p(-5.9,5.1,3),p(-5.4,5.6,10)].map(q=>q.map(v=>v/.4)),[p(5.9,5.1,3),p(5.4,5.6,10)].map(q=>q.map(v=>v/.4))],{sag:.05,gap:4.2,glow:2.2})
   halos(scene,[p(-3.2,4.8,8),p(0,4.8,8),p(3.2,4.8,8),p(-1.7,3.3,8.3),p(1.7,3.3,8.3)],{size:3.4,strength:.34})
 }
 // ---- Steam and geysers ----
 const each=64,steam=haze(130,{color:[.93,.92,.95],alpha:.5}),jet=haze(geysers.length*each,{color:[.92,.98,1.04],alpha:.95})
 scene.add(steam.points,jet.points)
 const vents=[...Array.from({length:8},(_,i)=>{const a=i*2.4,r=prism.r*(.25+.6*((i*.37)%1));return [prism.x+cos(a)*r,prism.level,prism.z+sin(a)*r,1]}),...geysers.map(g=>[g.x,ground(g.x,g.z)+.1,g.z,.55])]
 const pools=new T.InstancedMesh(new T.CircleGeometry(1,28).rotateX(-PI/2),new T.MeshStandardMaterial({color:0x3f9fb0,roughness:.15}),geysers.length),M=new T.Matrix4()
 geysers.forEach((g,i)=>pools.setMatrixAt(i,M.makeScale(g.r*.27,1,g.r*.27).setPosition(g.x,ground(g.x,g.z)+.22*g.h,g.z)));pools.computeBoundingSphere();scene.add(pools)
 const foot=geysers.map(g=>ground(g.x,g.z)+.2)
 const A=new T.Vector3(),B=new T.Vector3(),UP=new T.Vector3(0,1,0)
 return (time,dt,sim,scale)=>{
   // Behind the wall nothing of it can be seen but the sign and the tower.
   const here=sim.p.x>58;steam.points.visible=jet.points.visible=here
   if(!here)return
   clock.value=time
   sign.rotation.y=time*.42;rotor.rotation.z=-time*1.7;head.rotation.y=.5+.35*sin(time*.07)+.08*sin(time*.4)
   for(const p of pumps){
     const w=time*p.pace+p.at,tilt=.2*sin(w);p.beam.rotation.z=tilt;p.crank.rotation.z=-w
     // The arms follow the crank pins to the tail of the beam, and the rod hangs from the head.
     A.set(-2.7+1.05*cos(-w),1.75+1.05*sin(-w),0);B.set(.1-3.6*cos(tilt)-.3*sin(tilt),4.6-3.6*sin(tilt)+.3*cos(tilt),0)
     for(const m of p.arms){m.position.x=A.x;m.position.y=A.y;m.scale.y=A.distanceTo(B);m.quaternion.setFromUnitVectors(UP,B.clone().sub(A).normalize())}
     const top=4.6+3.95*sin(tilt)-.3;p.rod.position.set(4.15,top,0);p.rod.scale.y=top-1.2
   }
   const share=min(1,density.value);let k=0
   const n=floor(130*share)
   for(let i=0;i<n;i++){
     const [x,y,z,big]=vents[i%vents.length],life=(time*(.07+i%5*.009)+i*.618)%1
     steam.set(k++,x+life*life*5+sin(i*2.1+time*.3)*(.4+life),y+.3+life*(5+i%4)*(.5+big*.6),z+cos(i*1.7+time*.23)*(.4+life)-life*1.4,(1.1+life*4.2)*(.5+big*.6),min(1,life*5)*(1-life)**1.4*.7,i*.37+time*.013)
   }
   steam.done(k,scale);k=0
   geysers.forEach((g,j)=>{
     const [power,since]=geyserAt(g,time);if(power<=0)return
     for(let i=0;i<each;i++){
       // Two parts in three are the column, which flies up and falls back. The rest is
       // spray that spreads at its top and drifts off.
       const spray=i%3===2,a=i*2.4+j,wide=.55+g.r*.32
       if(spray){const life=(time*.31+i*.618)%1;jet.set(k++,g.x+cos(a)*life*2.4+life*life*4,foot[j]+g.blow*power*(.72+.3*sin(i*1.9))-life*3,g.z+sin(a)*life*2.4,(1.6+life*3.6)*wide,min(1,life*5)*(1-life)*.75,i*.21)}
       else{const life=(time*(.7+i%4*.06)+i*.618)%1,h=life<.6?1-(1-life/.6)**2:1-((life-.6)/.4)**2*.7,out=.1+life*life*(.5+i%5*.16);jet.set(k++,g.x+cos(a)*out*g.r*.5+life*.5,foot[j]+h*g.blow*power*(.62+.38*((i*.37)%1)),g.z+sin(a)*out*g.r*.5,(.95+life*1.5)*wide,min(1,life*14)*(1-life)**.4,i*.21)}
     }
   })
   jet.done(k,scale)
 }
}
const dark=new T.MeshStandardMaterial({color:0x34383e,roughness:.45,metalness:.5})
