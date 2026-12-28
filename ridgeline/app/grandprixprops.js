// The landmarks of the Kitchen Grand Prix, one function each. Every one stands
// behind the barrier or high over the road. `kit` comes from grandprixscape.js,
// `moving` takes functions that run every frame as (time, dt, x, z).
import {soapFilm} from './simmer.js'
import * as T from './node_modules/three/build/three.module.js'
import {toCreasedNormals,mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {kitchen,toaster,beside,sectionAt} from './grandprix.js'
const {abs,min,max,sin,cos,hypot,PI,floor,sqrt,atan2}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const {length,path,bounds}=kitchen
const V=T.Vector3
const curve=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)))
// Place beside the road: `side` counts from the middle, positive to the right.
const at=(d,side)=>{const {x,z,dx,dz,turn,p}=beside(d,side);return {x,z,dx,dz,turn,p}}
const flat=(color,props)=>new T.MeshStandardMaterial({color,...props})

// ---- Start and finish --------------------------------------------------------------
export function startLine(kit,moving){
 const {paint,mat,box,cylinder,add,bakes,strip,show,road,claim,cork,scene,brass}=kit
 const {x,z}=at(0,0),side=13.6
 const check=paint(1024,128,(c,w,h)=>{for(let i=0;i<16;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#f4efe2':'#15181b';c.fillRect(i*64,j*64,64,64)}for(let i=0;i<900;i++){c.fillStyle=i%2?'#0002':'#fff2';c.fillRect(Math.random()*w,Math.random()*h,4,2)}})
 show(strip(0,1.7,10,(p,t)=>{const o=(t*2-1)*(p.half-.5);return [o,road(p,o,.036)]},(o,d,t)=>[t,d/1.7]),mat(0xffffff,{map:check,roughness:.7}),{cut:false})
 // Boxes on the grid, in chalk.
 const chalk=mat(0xf4f1e6,{roughness:.9,transparent:true,opacity:.82})
 for(let slot=0;slot<8;slot++){
   const d=length-3-slot*2.3+1.9,s=(slot%2?1:-1)*2.7
   for(const [w,l,u,v] of [[2.5,.14,0,0],[.14,1.5,-1.2,-.75],[.14,1.5,1.2,-.75]]){const q=at(d+v,s+u);box(chalk,q.x,.34,q.z,l,.012,w)}
 }
 // Two wooden rulers and a beam of three wooden spoons' worth of beech.
 for(const s of [-1,1]){
   const q=at(0,s*side);bakes.ruler(q.x,q.z,12.4,1.7,.34,PI/2)
   box(cork,q.x,.45,q.z,2.6,.9,2.6,.2);claim(q.x,q.z,2)
 }
 const face=paint(2048,256,(c,w,h)=>{
   c.fillStyle='#10212c';c.fillRect(0,0,w,h)
   for(let i=0;i<8;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#f4efe2':'#10212c';c.fillRect(i*32,j*64,32,64);c.fillRect(w-256+i*32,j*64,32,64)}
   c.fillStyle='#ffb01f';c.fillRect(256,0,w-512,12);c.fillRect(256,h-12,w-512,12)
   c.textAlign='center';c.fillStyle='#fff6e2';c.font='italic bold 150px B, sans-serif';c.fillText('KITCHEN GRAND PRIX',w/2,176,w-600)
 })
 const board=mat(0xffffff,{map:face,roughness:.55}),dark=mat(0x14212b,{roughness:.5})
 box(dark,x,11.1,z,.5,3.2,side*2+1.6,.08)
 for(const s of [-1,1])add(new T.PlaneGeometry(side*2+1.2,3),board,x+s*.27,11.1,z,0,s*PI/2)
 // A row of lamps under the beam, as on a real start gantry.
 const lamp=mat(0x5a0f0a,{emissive:0xff2a12,emissiveIntensity:.05,roughness:.3}),green=mat(0x0c4a1c,{emissive:0x25e85a,emissiveIntensity:1.6,roughness:.3})
 for(let i=0;i<5;i++){box(dark,x,8.9,z+(i-2)*1.5,.6,1.3,1.2,.16);for(const s of [-1,1])add(new T.SphereGeometry(.4,18,10).scale(.35,1,1),i%2?green:lamp,x+s*.31,8.9,z+(i-2)*1.5)}
 for(const s of [-1,1])cylinder(brass,x,9.4,z+s*3.4,.06,.6,8)
 // Red until the race is on.
 kit.signal=go=>{lamp.emissiveIntensity=go?.05:1.9;green.emissiveIntensity=go?1.6:.03}
}

// ---- The toaster in the middle of the road --------------------------------------------
export function toastIsland({put,paint,mat,add,box,scene,sets,shade},moving){
 const mid=(toaster.from+toaster.to)/2,{x,z,turn,p}=at(mid,0),y=p.lift
 shade(x,z,11,15,y+.03)
 // Red enamel between two chrome ends. Across is x, along the road is z.
 const enamel=mat(0xb83a28,{roughness:.24}),chrome=mat(0xe2d8ca,{metalness:.85,roughness:.24}),black=mat(0x231f27,{roughness:.55}),ivory=mat(0xf0dfba,{roughness:.4})
 const part=(g,m,u,h,v,rx=0,ry=0,rz=0)=>add(g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(u,h,v)),m,x,y,z,0,turn)
 const hump=(w,h,r)=>{const o=new T.Shape();o.moveTo(-w,0);o.lineTo(-w,h-r);o.bezierCurveTo(-w,h-r*.4,-w+r*.4,h,-w+r,h);o.lineTo(w-r,h);o.bezierCurveTo(w-r*.4,h,w,h-r*.4,w,h-r);o.lineTo(w,0);o.lineTo(-w,0);return o}
 const loaf=(w,h,r,long,bevel)=>toCreasedNormals(new T.ExtrudeGeometry(hump(w-bevel,h-bevel,r),{depth:long-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:12}).translate(0,0,-long/2+bevel),.7)
 part(loaf(3.7,5.9,2,8.9,.12),enamel,0,.55,0)
 part(new RoundedBoxGeometry(7.7,.7,11,3,.3),chrome,0,.55,0)
 for(const u of [-1,1])for(const v of [-1,1])part(new T.CylinderGeometry(.5,.62,.5,16),black,u*3,.2,v*4.6)
 // Pressed lines along the sides, and a chrome strip.
 for(const s of [-1,1]){for(const h of [2.1,2.6,3.1])part(new RoundedBoxGeometry(.14,.2,8.2,2,.06),chrome,s*3.72,h,0)}
 const wires=[0,1].map(()=>mat(0x3a1408,{emissive:0xff5a14,emissiveIntensity:0,roughness:.8})),knobs=[]
 for(const v of [-1,1]){
   part(loaf(3.95,6.2,2.1,1.5,.3),chrome,0,.55,v*4.75)
   part(loaf(3.2,5.2,1.6,.3,.1),enamel,0,.8,v*5.5)
   for(const u of [-1.15,1.15]){
     part(new RoundedBoxGeometry(1.5,.24,4.3,3,.1),chrome,u,6.47,v*2.15);part(new T.BoxGeometry(1.02,.06,3.8),wires[v>0?1:0],u,6.58,v*2.15)
     part(new RoundedBoxGeometry(.8,3.4,.08,2,.03),chrome,u*1.35,3.8,v*5.67);part(new RoundedBoxGeometry(.42,3,.1,2,.04),black,u*1.35,3.8,v*5.7)
   }
   // The dial, with a mark, and the lamp.
   part(new T.CylinderGeometry(.72,.8,.5,28),black,0,1.9,v*5.85,PI/2);part(new T.CylinderGeometry(.5,.5,.1,28),chrome,0,1.9,v*6.14,PI/2);part(new T.BoxGeometry(.1,.42,.08),black,.0,2.1,v*6.2)
   for(let i=0;i<7;i++){const a=(i-3)*.62;part(new T.CylinderGeometry(.07,.07,.06,8),ivory,sin(a)*1.12,1.9+cos(a)*1.12,v*5.67,PI/2)}
   // Both levers ride with the bread on their side.
   const lever=new T.Group(),bar=new RoundedBoxGeometry(1.5,.5,.8,4,.22)
   for(const u of [-1.55,1.55]){const o=new T.Mesh(bar,black);o.position.set(u,0,0);o.castShadow=true;lever.add(o)}
   lever.position.set(x+sin(turn)*v*6.05,y+5,z+cos(turn)*v*6.05);lever.rotation.y=turn;scene.add(lever);knobs.push(lever)
 }
 const crumb=paint(256,256,(c,w,h)=>{
   c.fillStyle='#d99c4e';c.fillRect(0,0,w,h)
   const g=c.createRadialGradient(w/2,h/2,20,w/2,h/2,150);g.addColorStop(0,'#b8702a');g.addColorStop(.6,'#c98238');g.addColorStop(.86,'#e2ac62');g.addColorStop(1,'#7a4116');c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<2600;i++){c.fillStyle=['#8a4d1c40','#f0c98440','#5f300e50'][i%3];c.beginPath();c.arc(Math.random()*w,Math.random()*h,Math.random()*3.4,0,7);c.fill()}
 })
 const bread=mat(0xffffff,{map:crumb,roughness:.95}),crust=mat(0x8a4c1a,{roughness:.9})
 const slice=new T.Shape();slice.moveTo(-1.7,-1.7);slice.lineTo(1.7,-1.7);slice.lineTo(1.7,.7);slice.bezierCurveTo(2.3,1,2.2,2,1.3,1.9);slice.lineTo(-1.3,1.9);slice.bezierCurveTo(-2.2,2,-2.3,1,-1.7,.7);slice.lineTo(-1.7,-1.7)
 const g=new T.ExtrudeGeometry(slice,{depth:.5,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2,curveSegments:8});g.translate(0,0,-.25)
 const uv=g.attributes.uv,P=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,P.getX(i)/4.4+.5,P.getY(i)/4.4+.5)
 // Two pairs, which jump in turn.
 const slices=[[-1.15,-2.3],[1.15,-2.3],[-1.15,2.3],[1.15,2.3]].map(([u,v],i)=>{
   const o=new T.Mesh(g,[bread,crust]);o.castShadow=true
   o.position.set(x+cos(turn)*u+sin(turn)*v,y,z-sin(turn)*u+cos(turn)*v);o.rotation.y=turn+PI/2;scene.add(o);return o
 })
 moving.push(t=>slices.forEach((o,i)=>{
   const f=((t+(i>1?4.5:0)+(i%2)*.09)%9),jump=f<1.15?4*f/1.15*(1-f/1.15):0
   // Down for the wait, up with a jump, then they sit in the slots.
   const rest=f<5.6?4.6:4.6-2.4*ease((f-5.6)/.8),up=f<.12?2.2+2.4*f/.12:rest
   o.position.y=y+up+jump*4.4
   if(i%2===0){const k=i>>1,warm=ease((f-5.8)/1.2)*(1-ease((f-8.9)/.1));wires[k].emissiveIntensity=1.6*warm;knobs[k].position.y=y+2.7+(f<.12?2.3*f/.12:f<5.6?2.3:2.3-2.3*ease((f-5.6)/.8))}
   o.rotation.z=f<1.15?.5*sin(f/1.15*2*PI)*(i%2?1:-1):0
 }))
 // Which way round? Both are right.
 const arrow=paint(256,256,(c,w,h)=>{c.fillStyle='#ffc21a';c.fillRect(0,0,w,h);c.fillStyle='#17191c';c.beginPath();c.moveTo(128,226);c.lineTo(20,110);c.lineTo(86,110);c.lineTo(86,30);c.lineTo(170,30);c.lineTo(170,110);c.lineTo(236,110);c.fill();c.lineWidth=14;c.strokeStyle='#17191c';c.strokeRect(7,7,w-14,h-14)})
 const sign=mat(0xffffff,{map:arrow,roughness:.6}),wood=mat(0xc78e55,{roughness:.8})
 for(const s of [-1,1]){
   const q=at(toaster.from-3.2,s*1.6),yaw=q.turn
   box(wood,q.x,y+1.2,q.z,.16,2.4,.16);add(new T.BoxGeometry(1.9,1.9,.12).rotateZ(PI/4),wood,q.x,y+2.6,q.z,0,yaw)
   const face=new T.PlaneGeometry(1.8,1.8).rotateZ(-s*PI/4*-1);add(face,sign,q.x+sin(yaw)*.08,y+2.6,q.z+cos(yaw)*.08,0,yaw)
 }
}

// ---- The sink: a mixer tap in the bend, water, and soap bubbles ------------------------------
export function sink({put,mat,add,cylinder,ring,lathe,chrome,claim,scene,time,shade,box},moving){
 const x=72.6,z=-44,top=kitchen.path.reduce((a,b)=>b.lift<a.lift?b:a),apex=at(254,-(top.half+1.4)),floor=kitchen.level(apex.p,-(top.half+1.4))
 claim(x,z,4)
 shade(x,z,9,9)
 cylinder(chrome,x,.2,z,2.5,.4);cylinder(chrome,x,3,z,1.7,5.6);ring(chrome,x,5.8,z,1.6,.16)
 const tipX=apex.x,tipZ=apex.z,reach=(u,h)=>[x+(tipX-x)*u,h,z+(tipZ-z)*u]
 add(new T.TubeGeometry(curve([reach(0,3),reach(0,11),reach(.12,14.4),reach(.5,16),reach(.86,14.6),reach(1,11.6)]),60,.86,22),chrome,0,0,0)
 cylinder(chrome,tipX,11.2,tipZ,1.12,1.5);cylinder(mat(0x191c1f,{roughness:.5}),tipX,10.42,tipZ,.86,.1)
 add(new T.CylinderGeometry(.62,.72,2,20),chrome,x+2.2,4.4,z,0,0,-PI/2);add(new T.CylinderGeometry(.26,.42,6.4,16),chrome,x+4,7,z,0,0,-.35)
 const red=mat(0xc52f22,{roughness:.3}),blue=mat(0x2a6fb5,{roughness:.3});add(new T.SphereGeometry(.3,12,8),red,x+2.9,4.9,z+.6);add(new T.SphereGeometry(.3,12,8),blue,x+2.9,4.9,z-.6)
 // Running water: a bundle of streaks that slide down.
 const water=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time},
   vertexShader:'varying vec2 u;varying vec3 n,v;uniform float time;void main(){u=uv;vec3 p=position;float w=1.+.09*sin(p.y*2.2+time*17.)+.05*sin(p.y*5.1+time*29.);p.xz*=w*mix(1.25,.82,smoothstep(0.,.5,uv.y));n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(p,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
   fragmentShader:'varying vec2 u;varying vec3 n,v;uniform float time;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}void main(){float a=floor(u.x*26.),s=fract(u.y*2.2+time*(2.4+h(vec2(a,1.)))+h(vec2(a,2.)));float edge=1.-abs(dot(normalize(n),normalize(v)));float streak=smoothstep(.55,1.,s)*step(.35,h(vec2(a,floor(u.y*2.2+time*2.4))));vec3 c=mix(vec3(.56,.72,.78),vec3(1.),.35*streak+.6*edge*edge);gl_FragColor=vec4(c,.34+.35*edge+.25*streak);\n#include <colorspace_fragment>\n}'})
 const high=10.4-floor,stream=new T.Mesh(new T.CylinderGeometry(.62,.62,high,20,24,true),water);stream.position.set(tipX,floor+high/2,tipZ);stream.renderOrder=3;scene.add(stream)
 const ripple=new T.Mesh(new T.CircleGeometry(4.4,48).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time},
   vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 u;uniform float time;void main(){float r=length(u),w=.5+.5*sin(r*34.-time*15.);float a=(1.-smoothstep(.55,1.,r))*(.2+.5*pow(w,3.)*(1.-r))+.75*(1.-smoothstep(.1,.24,r));gl_FragColor=vec4(vec3(.93,.98,1.),a);\n#include <colorspace_fragment>\n}'}))
 ripple.position.set(tipX,floor+.34,tipZ);ripple.renderOrder=2;scene.add(ripple)
 // Drops thrown up where it lands.
 const drops=new T.InstancedMesh(new T.SphereGeometry(.1,6,5),flat(0xdff2f8,{roughness:.05,transparent:true,opacity:.8}),36),o=new T.Object3D();drops.frustumCulled=false;scene.add(drops)
 // Soap bubbles rise from the suds and drift over the road.
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,16,12),soapFilm(),46);bubbles.frustumCulled=false;bubbles.renderOrder=4;scene.add(bubbles)
 const seeds=Array.from({length:46},(_,i)=>{const d=226+(i*.618%1)*56,s=(i%2?1:-1)*(i%2?11:12.5)+sin(i*7)*2.4,q=at(d,s);return [q.x,q.z,.14+.42*((i*.37)%1)**2,i*1.7,kitchen.level(q.p,clamp(s,-13,11))]})
 moving.push((t,dt,px,pz)=>{
   if(hypot(px-x,pz-z)>120){bubbles.visible=drops.visible=false;return}
   bubbles.visible=drops.visible=true
   for(let i=0;i<36;i++){
     const f=(t*1.7+i*.381)%1,a=i*2.4,r=.6+f*(1.6+(i%5)*.5)
     o.position.set(tipX+cos(a)*r,floor+.3+(3+(i%4))*f*(1-f)*1.6,tipZ+sin(a)*r);o.scale.setScalar(.6+(i%3)*.4);o.updateMatrix();drops.setMatrixAt(i,o.matrix)
   }
   drops.instanceMatrix.needsUpdate=true
   seeds.forEach(([u,v,r,k,y],i)=>{
     const f=(t*.045+i*.273)%1,grow=min(1,f*9)*(f>.985?0:1)
     o.position.set(u+1.7*sin(t*.5+k)+2*f*sin(k*3),y+.6+f*15,v+1.6*cos(t*.43+k)+2*f*cos(k*2));o.scale.setScalar(max(.001,r*grow*(1+.03*sin(t*5+k))));o.updateMatrix();bubbles.setMatrixAt(i,o.matrix)
   })
   bubbles.instanceMatrix.needsUpdate=true
 })
 // Foam has slopped over the edge all round the outside, a rack of plates drips beside it.
 {
   const foam=mat(0xf2f7fb,{roughness:.55,emissive:0x9fb4d8,emissiveIntensity:.16})
   for(let d=226,i=0;d<280;d+=1.5,i++){
     const k=.5+.5*sin(d*.42)*sin(d*.17+1);if(k<.34)continue
     const w=at(d,0).p.right,q=at(d,w+2.7+1.1*sin(i*2.4)),y=kitchen.level(q.p,w),r=(.75+1.5*k)*(.8+.3*sin(i*5.1))
     for(let j=0;j<7;j++){const g=j*2.4+i,o=j?r*(.5+.3*((j*.618)%1)):0,m=j?r*(.34+.24*((j*.37+i*.21)%1)):r*.8;add(new T.IcosahedronGeometry(m,j?2:3),foam,q.x+cos(g)*o,max(y,.2)+(j?r*(.15+.75*((j*.45+i*.3)%1)):r*.25),q.z+sin(g)*o)}
   }
   const v=at(240,23),X=v.x,Z=v.z,a=v.turn-PI/2+1.05,ux=cos(a),uz=-sin(a),wire=mat(0xdfe5e6,{metalness:.35,roughness:.3})
   claim(X,Z,6)
   const line=(...points)=>add(new T.TubeGeometry(curve(points),14,.16,6),wire)
   for(const k of [-1,1])for(const h of [.6,2.6])line([X-ux*6.4+uz*k*2,h,Z-uz*6.4-ux*k*2],[X+uz*k*2,h,Z-ux*k*2],[X+ux*6.4+uz*k*2,h,Z+uz*6.4-ux*k*2])
   const glaze=['#e8702a','#f2e6cf','#2f78c4','#f0b52e','#2f8f83','#d0432c'].map(c=>mat(c,{roughness:.28}))
   for(let i=0;i<6;i++){
     const u=-5+i*2,R=4.6-.5*(i%3),g=new T.LatheGeometry([[0,.1],[R*.6,.1],[R,.62],[R,.78],[R*.6,.3],[0,.3]].map(p=>new T.Vector2(...p)),44).rotateX(PI/2).rotateY(PI/2)
     add(g,glaze[i],X+ux*u,R+.5,Z+uz*u,.0,a,.16)
     for(const k of [-1,1])line([X+ux*(u-.5)+uz*k*2,.5,Z+uz*(u-.5)-ux*k*2],[X+ux*(u-.6)+uz*k*2.1,2,Z+uz*(u-.6)-ux*k*2.1],[X+ux*(u-.7)+uz*k*2,3.6,Z+uz*(u-.7)-ux*k*2])
   }
 }
 // The washing-up beside it.
 for(const [id,u,v,a,k,r] of [['k:soap',119.4,-52,.4,2.1,3],['k:cleaner',119,-66,-1.3,1.9,4],['l:sponge',118.6,-42,.3,2,3.6],['l:bluecloth',117.6,-26,.2,1.4,5],['k:duck',72,-92.5,2.8,1.25,5],['l:plate',88,-92,0,1.2,4.8],['l:blueplate',98.6,-92,1,1.2,4],['l:tealbowl',57,-92.4,0,1.5,3.6],['l:redbowl',46,-92,0,1,4.2],['k:kettle',33,-90,.6,1.25,6],['l:greencloth',110,-92,1.2,1.2,4.4]])put(id,u,v,a,k,r)
}

// ---- Waffles, fruit and coffee inside the Tablecloth Turn -----------------------------------------
export function breakfast({put,bakes,sets,claim,shade,paint,mat,add}){
 const x=31,z=7
 shade(x,z,17,17);claim(x,z,6.6);sets.l('plate',x,0,z,0,[1.62,1.5,1.62])
 // Three on a plate, the top one with butter and syrup.
 bakes.waffle(x-.2,1.1,z+.1,.4);bakes.waffle(x+.25,2.1,z-.2,1.3);bakes.waffle(x,3.1,z,2.2)
 for(const [id,u,v,a,k,r] of [['l:mug',22.6,-7.4,2.4,1.7,3.2],['k:bananas',36.4,-10,.9,1.5,4.6],['k:jug',25.6,-18,-.4,1.35,4.6],['l:pomegranate',33.4,-19.6,1,1.2,2.2],['p:orange',23,-27,0,1.7,2],['p:orange',26.6,-29.4,2,1.6,2],['k:apple',36.2,-26,1.1,1.3,2.2],['k:croissant',30.4,-36,.7,1.7,4.4],['l:cup',36.8,-36.6,1.2,1.5,2.8],['k:milk',22.6,-38,.3,2,3],['l:carrotcake',29,-49,.2,1.3,4.6],['k:basket',30,-64,.6,1.3,7.4],['l:sauce',23,-53,1,1.8,2],['k:teapot',37,-79,2.4,1.5,5.4],['l:berrycake',22,-78,1,1.1,4.4],['k:lemon',40.6,-52,1,1.5,2],['k:lime',38.6,-56.6,.4,1.5,1.6]])put(id,u,v,a,k,r)
}

// ---- Cereal boxes with a shelf across them -----------------------------------------------------------
export function tunnel({sets,mat,add,box,paint,claim,shade,scene,wood}){
 const shelf=mat(0xc79058,{map:wood,roughness:.55}),kinds=[['honey',1.5,5.8],['cakemix',2.12,4.3],['crackers',1.98,4],['fruitsnacks',1.64,6.2]]
 for(const s of [-1,1])for(let d=417,i=0;d<450;i++){
   const [id,k,w]=kinds[(i+(s>0?2:0))%4],wide=w*k,q=at(d+wide/2,s*13.1)
   sets.l(id,q.x,0,q.z,q.turn+(s>0?-1:1)*PI/2,[k,12/[8,5.6,6,7.3][(i+(s>0?2:0))%4],k]);shade(q.x,q.z,7,wide*1.3);claim(q.x,q.z,wide/2)
   d+=wide+.25
 }
 const a=at(415,0),b=at(452,0),x=(a.x+b.x)/2,z=(a.z+b.z)/2,yaw=a.turn,L=hypot(a.x-b.x,a.z-b.z)
 // Three boards, with daylight between them.
 for(const i of [-1,0,1])box(shelf,x+sin(yaw)*i*L/3,12.5,z+cos(yaw)*i*L/3,30,.9,L/3-1.7,.12,0,yaw)
 const label=paint(1024,128,(c,w,h)=>{c.fillStyle='#8c2018';c.fillRect(0,0,w,h);c.fillStyle='#ffe9c4';c.textAlign='center';c.font='bold 92px B, sans-serif';c.fillText('CEREAL TUNNEL',w/2,96);c.strokeStyle='#ffcf6a';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16)})
 const sign=mat(0xffffff,{map:label,roughness:.6}),back=mat(0x5c1610,{roughness:.7})
 for(const [q,s] of [[a,1],[b,-1]]){box(back,q.x+q.dx*-.4*s,14.1,q.z+q.dz*-.4*s,17,2.3,.3,.05,0,yaw);add(new T.PlaneGeometry(16.6,2),sign,q.x-q.dx*.58*s,14.1,q.z-q.dz*.58*s,0,yaw+(s>0?0:PI))}
 // Fairy lights under the shelf.
 const wire=mat(0x20262a),glow=mat(0xffe2a0,{emissive:0xffb648,emissiveIntensity:2.6})
 for(let k=0;k<6;k++){
   const d=418+k*6.2,sag=t=>10.9-1.1*sin(PI*t),pts=[]
   for(let i=0;i<=10;i++){const q=at(d+(i%2?.6:0),(i/10*2-1)*11.4);pts.push([q.x,sag(i/10),q.z]);if(i&&i<10)add(new T.SphereGeometry(.2,8,6),glow,q.x,sag(i/10)-.2,q.z)}
   add(new T.TubeGeometry(curve(pts),30,.04,5),wire,0,0,0)
 }
}

// ---- The hob: a gas ring in the bend, and jets round the outside ------------------------------------------
export function hob({put,mat,add,box,cylinder,claim,scene,time,sets,shade,iron},moving){
 const x=-17,z=-38,black=mat(0x0c0e10,{metalness:.1,roughness:.12}),cast=mat(0x24272a,{metalness:.35,roughness:.62}),alloy=mat(0xa4a7a8,{metalness:.85,roughness:.4})
 // The cooker top ends where the shortcut runs past the flames.
 box(black,x,1.05,z+6.7,15,2.1,16.6,.16);claim(x,z,6);claim(x,z+10,6)
 const flame=(kind)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time},
   vertexShader:'varying vec2 u;varying float k;void main(){u=uv;vec4 o=instanceMatrix*vec4(0.,0.,0.,1.);k=o.x*1.7+o.z*2.3;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 u;varying float k;uniform float time;void main(){float y=u.y,w=sin(y*7.-time*13.+k)*.1*y+sin(y*13.-time*21.+k*2.)*.05*y;float x=abs(u.x-.5+w)*2.,tall=.74+.2*sin(time*9.+k)+.08*sin(time*23.+k*3.);float body=smoothstep(1.,.2,x/max(.05,sqrt(max(0.,1.-y/tall))*(.55+.45*smoothstep(0.,.25,y))))*step(y,tall);vec3 c=mix(vec3(.02,.12,.9),${kind?'vec3(.95,.17,.008)':'vec3(.06,.26,1.)'},smoothstep(.12,.6,y/tall));c=mix(c,${kind?'vec3(1.,.55,.1)':'vec3(.7,.85,1.)'},${kind?'.45':'.2'}*smoothstep(.5,.1,x));gl_FragColor=vec4(c,body*${kind?'.88':'.8'});\n#include <colorspace_fragment>\n}`})
 const jets=(places,w,h,kind)=>{
   const mesh=new T.InstancedMesh(new T.PlaneGeometry(w,h).translate(0,h/2,0),flame(kind),places.length*2),o=new T.Object3D()
   places.forEach(([u,y,v,a],i)=>{for(const k of [0,1]){o.position.set(u,y,v);o.rotation.set(0,a+k*PI/2,0);o.updateMatrix();mesh.setMatrixAt(i*2+k,o.matrix)}})
   mesh.renderOrder=3;mesh.computeBoundingSphere();scene.add(mesh)
 }
 for(const [v,r] of [[z+7.4,4.6]]){
   add(new T.CylinderGeometry(r*.94,r*1.06,.24,40),alloy,x,2.2,v);add(new T.CylinderGeometry(r*.8,r*.88,.6,40),cast,x,2.6,v)
   for(let i=0;i<4;i++)for(const s of [-1,1]){const a=i*PI/2+PI/4;box(cast,x+cos(a)*r*1.02,3.4,v-sin(a)*r*1.02,r*.95,.34,.4,.06,0,a)}
   jets(Array.from({length:18},(_,i)=>{const a=i*PI/9;return [x+cos(a)*r*.86,2.7,v+sin(a)*r*.86,-a]}),1,1.5,0)
 }
 sets.h('frypan',x,3.6,z+7.4,.9,[1.15,1,1.15])
 // Jets behind the barrier all the way round the outside.
 const list=[]
 for(let d=464;d<518;d+=2.1){const p=at(d,0).p,o=p.right+2.5,q=at(d,o);list.push([q.x,kitchen.level(p,p.right)+.1,q.z,q.turn]);cylinder(cast,q.x,kitchen.level(p,p.right)-.1,q.z,.5,.6,12)}
 jets(list,1.7,3.6,1)
 // Popcorn for the crowd: a tall pot at the far side of the bend, and it is just starting.
 {
   const v=at(497,25),X=v.x,Z=v.z,red=mat(0xc9402b,{roughness:.32}),cream=mat(0xf1e2c4,{roughness:.4}),corn=mat(0xffffff,{roughness:.7,vertexColors:true}),top=11.6
   claim(X,Z,9)
   cylinder(cast,X,.7,Z,6.2,1.4);cylinder(alloy,X,1.6,Z,4.6,.5)
   add(new T.LatheGeometry([[0,2],[6.6,2],[7,2.5],[7,top],[7.3,top],[7.3,top+.4],[6.6,top+.4],[6.6,top-1],[0,top-1]].map(p=>new T.Vector2(...p)),52),red,X,0,Z)
   add(new T.CylinderGeometry(7.06,7.06,2.6,52,1,true),cream,X,7,Z)
   for(const s of [-1,1])add(new T.TorusGeometry(1.5,.38,10,20,PI).rotateZ(-s*PI/2),cast,X+cos(v.turn)*s*7,8.8,Z-sin(v.turn)*s*7,0,v.turn)
   // One popped kernel: a few soft lobes, gold where it broke open.
   const lobes=[[0,0,0,.5,0],[.42,.18,.1,.4,0],[-.36,.26,.16,.42,0],[.04,.4,-.3,.4,0],[.02,-.24,.34,.36,1],[-.1,.1,.44,.36,0]].map(([x,y,z,r,gold])=>{
     const g=new T.IcosahedronGeometry(r,2).translate(x,y,z),n=g.attributes.position.count,c=new T.Color(gold?0xe8a63a:0xffe9bb),rgb=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(rgb,i*3)
     g.setAttribute('color',new T.BufferAttribute(rgb,3));return g})
   const kernel=mergeGeometries(lobes),still=130,flying=42,yard=Math.atan2(at(497,0).z-Z,at(497,0).x-X),pop=new T.InstancedMesh(kernel,corn,still),fly=new T.InstancedMesh(kernel,corn,flying),o=new T.Object3D()
   for(let i=0;i<still;i++){
     const a=i*2.39996,k=sqrt((i+.5)/118)
     // The last few lie on the worktop.
     if(i<118)o.position.set(X+cos(a)*k*6.5,top-.3+2.6*(1-k*k)+.25*sin(i*9),Z+sin(a)*k*6.5);else o.position.set(X+cos(a)*(8.6+i%4),.5,Z+sin(a)*(8.6+i%4))
     o.rotation.set(i,i*2.3,i*.7);o.scale.setScalar(1+.35*sin(i*3.7));o.updateMatrix();pop.setMatrixAt(i,o.matrix)
   }
   pop.castShadow=pop.receiveShadow=true;pop.computeBoundingSphere();fly.frustumCulled=false;scene.add(pop,fly)
   moving.push((t,dt,px,pz)=>{
     fly.visible=hypot(px-X,pz-Z)<110;if(!fly.visible)return
     for(let i=0;i<flying;i++){
       const beat=t*(.42+.012*(i%7))+i*.381,f=beat%1,turn=floor(beat)*2.4+i,far=(2+4.6*((i*.618)%1))*f,high=5+4*((i*.37)%1)
       // Every third one flies right over the barrier and lands on the road.
       if(i%3===0){
         const way=yard+((i*.618)%1-.5)*1.5,reach=(17+13*((i*.37)%1))*f,x=X+cos(way)*reach,z=Z+sin(way)*reach,floorY=f>.6?max(kitchen.ground(x,z),0)+.4:0
         o.position.set(x,max(floorY,top+1.2+10*4*f*(1-f)-(top-3)*f*f),z);o.rotation.set(t*6+i,t*4+i,0);o.scale.setScalar(1.25*min(1,(1-f)*14))
       }else{o.position.set(X+cos(turn)*(1.5+far),top+1.2+high*4*f*(1-f),Z+sin(turn)*(1.5+far));o.rotation.set(t*6+i,t*4+i,0);o.scale.setScalar(1.05)};o.updateMatrix();fly.setMatrixAt(i,o.matrix)
     }
     fly.instanceMatrix.needsUpdate=true
   })
 }
 for(const [id,u,v,a,k,r] of [['k:pot',-64,-60,.4,1.5,7],['k:casserole',-61,-78,1.2,1.4,8],['h:brasspan',-46,-91,1.4,1.1,5],['h:kitchentools',7,-92.6,0,1.35,3.6],['l:mustard',-6,-93.4,.4,1.5,2.6],['l:sugar',14.6,-92.6,.5,1.6,2.8],['l:instant',-13,-93.6,.3,1.4,2.8]])put(id,u,v,a,k,r)
}

// ---- Baking: flour, a rolling pin and bowls in the north-west ------------------------------------------------
export function bakerCorner({put,mat,add,lathe,cylinder,claim,shade,paint,cork,rand,tile,scene},moving){
 const beech=mat(0xd9ab72,{roughness:.55}),flour=mat(0xe9dabd,{roughness:1})
 // Rolling pin.
 {
   const x=-92,z=-48,a=.32
   shade(x,z,34,12);claim(x,z,7);claim(x-9,z+3,6);claim(x+9,z-3,6)
   add(new T.CylinderGeometry(2.6,2.6,20,40),beech,x,2.6,z,0,a,PI/2)
   for(const s of [-1,1])add(new T.LatheGeometry([[0,0],[.7,0],[.7,.8],[.95,1.2],[1.12,2.4],[1.05,4],[.7,5],[0,5.3]].map(p=>new T.Vector2(...p)),24),beech,x+s*10*cos(a),2.6,z-s*10*sin(a),0,a,-s*PI/2)
 }
 // Heaps of flour: a few soft cones run together.
 for(const [x,z,r,h] of [[-117,-46,9,4.6],[-76,-72,12,5.4],[-108,-74,10,4.2],[-62,-38,5,2]]){
   const g=new T.CircleGeometry(r,56,0,2*PI),rings=[],pos=[],idx=[],R=18,A=56
   for(let i=0;i<=R;i++)for(let j=0;j<A;j++){const a=j/A*2*PI,k=i/R,q=r*k*(1+.08*sin(a*3+x)+.05*sin(a*7+z)),y=h*(1-ease(k))**1.25*(1+.06*sin(a*5+k*9))+.05*sin(a*11+i);pos.push(cos(a)*q,max(0,i===R?-.02:y),sin(a)*q)}
   for(let i=0;i<R;i++)for(let j=0;j<A;j++){const a=i*A+j,b=i*A+(j+1)%A;idx.push(a,b,a+A,b,b+A,a+A)}
   g.dispose();const heap=new T.BufferGeometry();heap.setAttribute('position',new T.Float32BufferAttribute(pos,3));heap.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));heap.setIndex(idx);heap.computeVertexNormals()
   add(heap,flour,x,.01,z);claim(x,z,r*.92)
 }
 // Pepper and salt mills watch over the tight bend.
 const mill=(x,z,k,m,cap)=>{
   shade(x,z,9*k,9*k);claim(x,z,3*k)
   lathe(m,[[0,0],[2.5,0],[2.6,.4],[2.3,1.2],[1.5,3],[1.35,4.6],[1.75,6.4],[2.05,7.4],[1.9,8]].map(p=>p.map(v=>v*k)),x,0,z)
   lathe(cap,[[1.9,8],[1.3,8.4],[1.75,9.2],[2.1,10.4],[1.8,11.6],[1,12.3],[0,12.4]].map(p=>p.map(v=>v*k)),x,0,z);add(new T.SphereGeometry(.5*k,16,12),mat(0xd0ab62,{metalness:.9,roughness:.3}),x,12.7*k,z)
 }
 mill(-47,8.6,1.05,mat(0x4a2413,{roughness:.24}),mat(0x4a2413,{roughness:.24}));mill(-37,10.4,.9,mat(0x6b8440,{roughness:.35}),mat(0xe0c48e,{roughness:.4}))
 const corn=new T.SphereGeometry(.34,9,7),pepper=mat(0x2b1a12,{roughness:.9})
 for(let i=0;i<40;i++){const a=i*2.4,r=3+sqrt(i)*1.1;add(corn.clone().scale(1,.94,1),pepper,-44+cos(a)*r*1.2,.3,14+sin(a)*r*.6)}
 for(const [id,u,v,a,k,r] of [['l:earthbowl',-118,-22,.3,1.7,7.4],['l:cocoamix',-62,-92,.6,2.2,4],['l:cakemix',-80,-92.6,.1,1.9,5.4],['l:bundt',-94,-90,.4,1.5,6.4],['k:milk',-110,-91,.7,2.2,4],['l:sprinkles',-122,-60,.2,1.8,1.8],['l:dipper',-52,-50,.4,2.2,1.4],['l:patternbowl',-124,-6,1,1.6,4],['k:book1',-72,-54,.4,1.7,7]])put(id,u,v,a,k,r)
}

// ---- The paddock inside the track ---------------------------------------------------------------------
export function infield({put,mat,add,box,paint,claim,shade,sets,rand,bakes,cylinder}){
 const ink=mat(0x173246,{roughness:.8}),orange=mat(0xf2601c,{roughness:.4}),dark=mat(0x1d242a,{roughness:.6}),line=mat(0xf4efe2,{roughness:.8})
 // The pit mat with four garages of battery packs.
 box(ink,-20,.03,46,66,.05,10,.02);claim(-44,46,6);claim(-34,46,6);claim(-24,46,6);claim(-14,46,6);claim(-4,46,6);claim(6,46,6)
 for(let i=0;i<=6;i++)box(line,-50+i*10,.062,46,.16,.012,9)
 const label=paint(1024,256,(c,w,h)=>{c.fillStyle='#162633';c.fillRect(0,0,w,h);c.fillStyle='#ff5c13';c.fillRect(0,0,24,h);c.fillRect(w-24,0,24,h);c.font='italic bold 124px sans-serif';c.fillStyle='#fff';c.textAlign='center';c.fillText('RIDGELINE RC',512,139,935);c.fillStyle='#ffc144';c.font='bold 48px sans-serif';c.fillText('7.4 V    •    PIT CREW',512,214)})
 const logo=mat(0xffffff,{map:label})
 for(let i=0;i<6;i++){
   const x=-45+i*10
   if(i%2===0){box(dark,x,1.1,43.4,6.3,2.2,2.6,.2);for(const s of [-1,1]){box(orange,x+s*2.7,1.1,43.4,.3,2.24,2.66,.1);add(new T.PlaneGeometry(4.9,1.3),logo,x,1.12,43.4+s*1.32,0,s>0?0:PI)}shade(x,43.4,8,4.4,.07)}
   else for(const u of [-1.5,1.5])for(let j=0;j<4;j++)sets.p('tire',x+u+.05*sin(j*5+i),.06+j*.78,43.6+.05*cos(j*7),j*2.1+u,[1.36,1.42,1.36])
   sets.l(['carred','taxi','cargreen','police','caryellow','bus'][i],x,.06,47.2,PI/2+.1*sin(i*3),[1.4,1.4,1.4]);shade(x,47.2,4,3.4,.07)
 }
 for(const [id,u,v,a,k,r] of [['p:coffee',-54,40,.4,1.5,2.6],['p:coffee',14,40,2,1.5,2.6],['l:gaffer',19,46,0,1.3,3.2],['h:kitchentools',14,48.6,.6,1.75,3.2],['l:pencilcase',24.6,51,.5,1.4,4.6],['k:cleaner',40.8,48.7,2.9,1.9,3],['l:trex',-36,30,.9,1.35,5.4],['l:triceratops',-24,22,3.6,1.3,4.4],['l:horse',-42,18,2.2,1.3,4.6],
   ['k:bananas',-28,34,2,1.35,4.4],['k:bowl',-40,40-1.6,.2,.9,4.2],['l:avocado',-16,34,1,1.4,2.4],['l:kiwi',-12,29,2,1.4,1.8],['k:tomatoes',-7,34,1,1.4,2.6],['l:mug',-16,12,1.2,1.7,3.4],['l:cube',-8,18,.5,1.6,2],['k:sardines',-12,3,.7,1.5,3],['l:tuna',-30,8,.4,1.8,2.4],['l:meat',-25,2,.2,1.6,2.8],
   ['l:redcloth',-72,2,.3,1.4,5],['l:bee',-83,8,1,1.4,4.4],['l:chicken',-88,40,2,1.4,2.6],['l:bunny',-81,46.6,2.6,1.4,2.6],['l:greentape',-73,46,.4,1.4,2.4],['k:apple',-88,20,.6,1.4,2.2],['k:onion',-86.6,28,1,1.5,2],
   ['l:tea',76,46,.2,1.6,4],['l:cocoa',74,34,1.5,1.6,4],['k:basket',75,18,1.3,1.15,7],['k:lemon',79,5,.2,1.6,2.2],['k:lime',74,3,1,1.6,1.8],['l:avocado',71,-1.6,2.6,1.4,2.4],['l:butterdish',76,-9,.6,1.4,2.8],['l:sunbowl',71,-15,0,1.7,3],['k:beans',78,-19,.4,1.4,2.2],['l:soup',73,-23,.8,1.6,2],['l:sprinkles',66,8,.3,1.7,1.6],['l:ramekin',69,-30,0,1.6,2.4],['l:raisins',69,40,.8,1.5,3.4]])put(id,u,v,a,k,r)
 // Spoons, a spatula and a whisk stand in the crock, tall enough to steer by.
 {
   const x=14,z=48.6,beech=mat(0xc9935a,{roughness:.6}),dim=mat(0x8d5a30,{roughness:.55}),wire=mat(0xc9cdd0,{metalness:.9,roughness:.25})
   const stand=(a,lean,long,m,head)=>{
     const up=new T.Vector3(sin(lean)*cos(a),cos(lean),sin(lean)*sin(a)),turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),up),foot=new T.Vector3(x-cos(a)*1.3,.6,z-sin(a)*1.3)
     const place=(g,o)=>add(g.translate(0,o,0).applyQuaternion(turn),m,foot.x,foot.y,foot.z)
     place(new T.CylinderGeometry(.34,.27,long,14),long/2);head(place,long)
   }
   const spoon=(place,l)=>place(new T.SphereGeometry(1,24,16).scale(1.45,2,.42),l+1.5)
   const spatula=(place,l)=>place(new RoundedBoxGeometry(2.7,4.4,.3,3,.14),l+1.8)
   const whisk=(place,l)=>{for(let i=0;i<6;i++)place(new T.TorusGeometry(1.35,.07,6,36).scale(1,2,1).rotateY(i*PI/6),l+2.4)}
   stand(.3,.2,12.5,beech,spoon);stand(1.7,.24,11.5,dim,spatula);stand(3,.17,13,wire,whisk);stand(4.2,.26,11,dim,spoon);stand(5.3,.2,13.4,beech,spatula)
 }
 bakes.waffle(1,.0,24,.4);claim(1,24,4.4);shade(1,24,10,10)
}

// ---- Along the edges of the counter: what stands on a kitchen worktop ------------------------------------------
export function edges({put,free,rand}){
 // Tall at the back, then smaller things until every gap is filled.
 const tall=[['l:honey',1.7,5.2],['l:crackers',1.9,4],['l:cakemix',1.8,4.2],['l:cola',1.35,8],['l:fruitsnacks',1.6,5.4],['k:cleaner',1.8,4.4],['l:soda',1.35,8],['k:jug',1.5,6]]
 const small=[['l:soup',1.7,1.9],['l:sauce',1.8,1.9],['k:beans',1.6,2.2],['l:tuna',1.7,2.2],['l:meat',1.6,2.7],['p:orange',1.7,1.9],['k:apple',1.4,2],['l:cup',1.4,2.8],['l:gelatin',1.6,3],['k:potato',1.5,2.2],['l:kiwi',1.4,1.6],['k:tomatoes',1.5,2.6],['l:mustard',1.5,2.5],['k:onion',1.5,1.9],['l:raisins',1.5,3.6],['p:coffee',1.4,2.4],['l:instant',1.5,2.8],['k:bun',1.5,2.6],['l:ramekin',1.6,2.2],['k:lime',1.5,1.5]]
 let t=0,s=0
 for(let k=0;k<900;k++){
   const x=bounds.x0+4+rand()*(bounds.x1-bounds.x0-8),z=bounds.z0+4+rand()*(bounds.z1-bounds.z0-8)
   const back=min(x-bounds.x0,bounds.x1-x,z-bounds.z0)<13,far=k<420&&back,[id,size,r]=far?tall[t%tall.length]:small[s%small.length]
   // The grandstand has the near side.
   if(z>76&&x>-84&&x<72||free(x,z)<r+(far?.4:3.4))continue
   far?t++:s++
   put(id,x,z,far?round90(x,z)+(rand()-.5)*.4:rand()*6.3,size*(.94+rand()*.12),r)
 }
}
const round90=(x,z)=>z<bounds.z0+16?0:x<0?PI/2:-PI/2

// ---- Arrow boards outside every bend --------------------------------------------------------------------
export function chevrons({paint,mat,box,add}){
 const face=flip=>paint(256,256,(c,w,h)=>{
   c.fillStyle='#f4b92e';c.fillRect(0,0,w,h);c.fillStyle='#2a2019'
   if(flip){c.translate(w,0);c.scale(-1,1)}
   for(const x of [10,120]){c.beginPath();c.moveTo(x,20);c.lineTo(x+54,20);c.lineTo(x+116,128);c.lineTo(x+54,236);c.lineTo(x,236);c.lineTo(x+62,128);c.fill()}
 })
 const boards=[mat(0xffffff,{map:face(true),roughness:.6}),mat(0xffffff,{map:face(false),roughness:.6})],card=mat(0xb98149,{roughness:.8})
 let since=0
 for(let d=0;d<length;d+=1){
   const p=at(d,0).p,turn=p.turn
   if(abs(turn)<.03){since=0;continue}
   if(since++%9!==2)continue
   const s=turn>0?-1:1,o=s*((s>0?p.right:p.left)+2.2),q=at(d,o),y=kitchen.level(p,s*(s>0?p.right:p.left)),yaw=q.turn-s*-.62
   // Turned towards whoever arrives.
   box(card,q.x,y+2.5,q.z,2.7,2.7,.14,.04,0,yaw);add(new T.PlaneGeometry(2.55,2.55),boards[turn>0?1:0],q.x+sin(yaw)*.09,y+2.5,q.z+cos(yaw)*.09,0,yaw)
   for(const u of [-1,1])box(card,q.x+cos(yaw)*u*.9-sin(yaw)*.1,y+.7,q.z-sin(yaw)*u*.9-cos(yaw)*.1,.16,2.4,.12)
 }
}

// ---- Paper pennants on string, over the straights ------------------------------------------------------------
export function bunting({mat,cylinder,cork,box,claim,scene,time,add}){
 const colors=[0xb8432f,0xe0a02e,0x2f7d7c,0xecdcbc,0x6b8440].map(c=>new T.Color(c)),pos=[],col=[],top=[],string=mat(0xf1e6cf,{roughness:.9}),stick=mat(0xc78e55,{roughness:.8})
 const spans=[[48,16],[121,18],[311,15],[640,17],[722,16]]
 for(const [d,w] of spans){
   const a=at(d,-w),b=at(d,w),high=11.5,sag=t=>high-2.2*(1-(2*t-1)**2)
   for(const q of [a,b]){cylinder(stick,q.x,high/2,q.z,.16,high+.6,10);box(cork,q.x,.4,q.z,1.5,.8,1.5,.2)}
   add(new T.TubeGeometry(curve(Array.from({length:9},(_,i)=>{const t=i/8;return [a.x+(b.x-a.x)*t,sag(t),a.z+(b.z-a.z)*t]})),24,.05,5),string,0,0,0)
   const count=floor(w*1.25),ux=(b.x-a.x)/(2*w),uz=(b.z-a.z)/(2*w)
   for(let i=0;i<count;i++){
     const t=(i+.5)/count,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=sag(t),c=colors[(i+d)%5]
     pos.push(x-ux*.62,y,z-uz*.62,x+ux*.62,y,z+uz*.62,x,y-1.6,z);for(let k=0;k<3;k++){col.push(c.r,c.g,c.b);top.push(k<2?0:1)}
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('loose',new T.Float32BufferAttribute(top,1));g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.85})
 m.onBeforeCompile=s=>{s.uniforms.time=time;s.vertexShader='uniform float time;attribute float loose;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float gust=time*2.6+position.x*.35+position.z*.3;transformed+=loose*vec3(.34*sin(gust),.06*sin(gust*2.),.34*cos(gust*.83));')}
 m.customProgramCacheKey=()=>'pennant'
 const flags=new T.Mesh(g,m);flags.castShadow=true;scene.add(flags)
}

// ---- Toys on stands along the start straight ---------------------------------------------------------------------
// Benches full of toys: [x, z, turn, width, rows, how high they
// stand]. They face the road. Those in a bend look over the barrier.
const benches=()=>{
 const by=(d,side,w,rows)=>{const q=at(d,side);return [q.x,q.z,q.turn-Math.sign(side)*PI/2,w,rows,1.9]}
 return [[-53,78.4,PI,38,3,0],[-1,78.4,PI,38,3,0],[46,78.4,PI,32,3,0],by(320,-14.4,17,2),by(367,-14.6,15,2),by(626,13.6,15,2)]
}
export function crowd({mat,box,wood,scene,larder,paint,shade,add,claim},moving){
 const beech=mat(0xd6a56a,{map:wood,roughness:.6}),blue=mat(0x24546b,{roughness:.6})
 const banner=paint(1024,96,(c,w,h)=>{c.fillStyle='#24546b';c.fillRect(0,0,w,h);c.fillStyle='#fff3d8';c.textAlign='center';c.font='bold 66px B, sans-serif';c.fillText('RIDGELINE   •   COUNTERTOP RACING   •   RIDGELINE',w/2,71,w-30)})
 const front=mat(0xffffff,{map:banner,roughness:.7})
 // Kinds of spectators: [scan, size, how it was photographed turned].
 const kinds=[['bunny',1.05,0],['mouseteal',1.25,0],['chicken',1.05,0],['mousepink',1.25,PI/2],['dog',1.75,0],['mouseyellow',1.25,0]],seats=kinds.map(()=>[])
 for(const [x,z,yaw,w,rows,base] of benches()){
   // u runs along the bench, v away from the road.
   const put=(u,v)=>[x+cos(yaw)*u-sin(yaw)*v,z-sin(yaw)*u-cos(yaw)*v]
   for(let row=0;row<rows;row++){const [a,b]=put(0,row*3.1+1.5);box(row%2?blue:beech,a,(base+1.4+row*1.6)/2,b,w,base+1.4+row*1.6,3.1,.06,0,yaw)}
   const [fx,fz]=put(0,-.07);add(new T.PlaneGeometry(w-.6,min(1.2,w/12)),front,fx,base+.72,fz,0,yaw)
   {const [a,b]=put(0,1);(scene.userData.stands??=[]).push({x:a,y:base+3.6,z:b,w,yaw})}
   const [sx,sz]=put(0,rows*1.55);shade(sx,sz,rows===3?w+5:w,rows===3?14:w*.8)
   for(let u=-w/2+2;u<w/2;u+=4){const [a,b]=put(u,rows*1.5);claim(a,b,rows*1.6)}
   for(let row=0;row<rows;row++)for(let i=0,c=floor(w/4.6);i<c;i++){
     const k=((i*7+row*3+floor(x))%6+6)%6,[a,b]=put((i+.5+(row%2)*.25)*w/(c+.3)-w/2,row*3.1+1.6)
     seats[k].push([a,base+1.4+row*1.6,b,i*1.3+row*2.1,yaw])
   }
 }
 const o=new T.Object3D()
 const teams=kinds.map(([id,k,turn],i)=>{
   const list=seats[i],mesh=larder.crowd(id,list.length);scene.add(mesh)
   return {mesh,list:list.map(s=>({s,near:0})),k,turn}
 })
 // They hop when somebody drives past, and look along the road after them.
 let first=true
 moving.push((t,dt,px,pz)=>{
   for(const {mesh,list,k,turn} of teams){
     let moved=first
     list.forEach((one,i)=>{
       const [x,y,z,a,yaw]=one.s,near=clamp(1-hypot(px-x,pz-z)/40)
       if(!near&&!one.near&&!first)return
       one.near=near;moved=true
       const hop=min(1,near*1.6)*abs(sin(t*6.2+a*3))**1.4*.75,aim=clamp(((x-px)*cos(yaw)-(z-pz)*sin(yaw))/30,-.8,.8)
       o.position.set(x,y+hop,z);o.rotation.set(0,yaw+turn-aim*near+.12*sin(a*5),near*.09*sin(t*6.2+a*3));o.scale.setScalar(k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
     })
     if(moved)mesh.instanceMatrix.needsUpdate=true
   }
   first=false
 })
}

// ---- What the race club brought along: string lights, plywood, cardboard, umbrellas -------
export function club({club:{plywood,carton},festoon,strip,show,road,scene,mat,cylinder,cork,box,claim,free,shade},moving){
 // Sheets of plywood up to the jump, taped together.
 for(const [from,lip] of kitchen.ramps){
   const half=at(lip-3,0).p.half
   show(strip(from-1,lip,16,(p,t)=>{const o=(t*2-1)*(half-.6);return [o,road(p,o,.08)]},(o,d,t)=>[t,(d-from+1)/(lip-from+1)]),plywood({sheets:3}),{cut:false})
 }
 // Lights on sticks, from side to side over the straights.
 const stick=mat(0xa86d38,{roughness:.7})
 const zigzag=(from,to,by,reach,h=11.6)=>{const run=[];for(let d=from,s=1;d<=to;d+=by,s=-s){const q=at(d,s*reach),y=q.p.lift;cylinder(stick,q.x,(y+h)/2,q.z,.22,y+h+.5,10);box(cork,q.x,.4,q.z,1.7,.8,1.7,.2);claim(q.x,q.z,1.2);run.push([q.x,y+h,q.z])}return run}
 festoon(scene,[zigzag(12,84,18,15.6),zigzag(104,158,18,16.4),zigzag(600,654,18,14.8),zigzag(684,738,18,15.2)],{gap:3.4,bulb:.5,glow:4.2})
 // Stacks of boxes: [distance, side, further out].
 for(const [k,[d,s,out]] of [[100,1,6],[152,-1,6],[204,1,8],[300,-1,6],[338,1,6],[408,-1,6],[526,1,6],[574,-1,6],[622,-1,6],[664,1,6]].entries()){
   const p=at(d,0).p,q=at(d,s*((s>0?p.right:p.left)+out));if(free(q.x,q.z)<2.6)continue
   const a=q.turn+(k%3-1)*.3;claim(q.x,q.z,5.4);shade(q.x,q.z,14,9)
   const top=carton(q.x,0,q.z,5.4,4,4.6,a,{print:k});carton(q.x+.4,top,q.z-.2,3.8,3,3.6,a+.35,{print:k+1,open:k%2===0})
   carton(q.x+cos(a)*5.2,0,q.z-sin(a)*5.2,3.8,3.1,3.8,a-.4,{print:k+2,open:k%2===1})
 }
 // Paper umbrellas from the cocktail shelf turn slowly behind the barrier.
 {
   const RIB=12,pos=[],col=[],spots=[],tones=[[0xb8432f,0xecdcbc],[0x2f7d7c,0xecdcbc],[0xe0a02e,0xb8432f]]
   for(const [d,s] of [[92,1],[136,1],[232,1],[262,1],[346,-1],[380,-1],[470,1],[500,1],[556,-1],[596,1],[676,1]]){const p=at(d,0).p;for(const [k,u] of [0,3.4].entries()){const q=at(d+u,s*((s>0?p.right:p.left)+2.7+k*.8)),y=max(0,kitchen.level(q.p,s*(s>0?q.p.right:q.p.left)));spots.push([q.x,y,q.z,1.9+k*.5])}}
   for(let i=0;i<RIB;i++)for(let j=0;j<3;j++){
     // Paper sags a little between the ribs.
     const P=(a,k)=>[cos(a)*k,.62*(1-k)-.05*k*k,sin(a)*k],a=i/RIB*2*PI,b=(i+1)/RIB*2*PI,k0=j/3,k1=(j+1)/3,q=[P(a,k0),P(b,k0),P(a,k1),P(b,k1)]
     for(const n of j?[0,1,2,1,3,2]:[0,3,2]){pos.push(...q[n]);col.push(i%2?1:0,0,0)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
   const o=new T.Object3D(),sets=tones.map(([a,b],k)=>{
     const A=new T.Color(a),B=new T.Color(b),one=g.clone(),mine=spots.filter((_,i)=>i%3===k)
     one.setAttribute('color',new T.Float32BufferAttribute(col.flatMap((v,i)=>i%3?[]:(v?A:B).toArray()),3))
     const mesh=new T.InstancedMesh(one,mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.75}),mine.length);mesh.castShadow=true;mesh.frustumCulled=false;scene.add(mesh)
     return [mesh,mine]
   })
   for(const [x,y,z,k] of spots){cylinder(stick,x,y+k,z,.09,k*2.3,8);box(cork,x,y+.3,z,1.1,.6,1.1,.15)}
   const spin=t=>{for(const [mesh,mine] of sets){mine.forEach(([x,y,z,k],i)=>{o.position.set(x,y+k*1.7,z);o.rotation.set(.1*sin(t*.7+x),t*(.35+.12*(i%3)),.1*cos(t*.6+z));o.scale.set(k,k,k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.instanceMatrix.needsUpdate=true}}
   spin(0);moving.push(spin)
 }
}
