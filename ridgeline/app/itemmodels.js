// What the race items look like: things from an RC workshop and a kitchen drawer,
// a little larger than life so that they read at speed. Nothing here needs a download.
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {texture,group,mesh,bake} from './vehicle.js'
const {PI,sin,cos,min,max,abs,sqrt}=Math,V=T.Vector3
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const once=make=>{let made;return ()=>made??=make()}
// A strip of quads through rows of points, with texture positions.
function sheet(rows,uvs){
 const n=rows[0].length,g=new T.BufferGeometry(),index=[]
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs.flat(2),2))
 for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<n;i++){const a=j*n+i;index.push(a,a+1,a+n,a+1,a+n+1,a+n)}
 g.setIndex(index);g.computeVertexNormals()
 return g
}

// ---- Materials ------------------------------------------------------------------------
const paints=new Map()
function paint(color,{map=null,rough=.45,glow=.05,metal=0,side=T.FrontSide}={}){
 const key=[color,map?.uuid,rough,glow,metal,side].join()
 if(!paints.has(key)){
   const m=new T.MeshStandardMaterial({color,map,roughness:rough,metalness:metal,envMapIntensity:.9,emissive:color,emissiveIntensity:glow,side})
   if(map)m.emissiveMap=map
   paints.set(key,m)
 }
 return paints.get(key)
}
const part=(p,g,color,x=0,y=0,z=0,look={})=>mesh(p,g,paint(color,look),x,y,z)
const STEEL={metal:.8,rough:.35},BLACK=0x1e2125
const ball=(r,n=20)=>new T.SphereGeometry(r,n,Math.ceil(n*.7)),rod=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n)
const finish=p=>bake(p)
// Merged shapes are kept: each new one of a kind shares them.
const kept=new Map()
function copy(parent,name,make){
 if(!kept.has(name)){const g=new T.Group();make(g);kept.set(name,finish(g))}
 const p=group(parent)
 for(const o of kept.get(name).children)mesh(p,o.geometry,o.material)
 return p
}

// ---- The mystery box ------------------------------------------------------------------
const face=once(()=>texture(256,256,(c,w)=>{
 // A parts box: printed card with a white band and a question mark.
 c.fillStyle='#f4f1ea';c.fillRect(0,0,w,w)
 c.fillStyle='rgba(20,18,16,.13)';c.fillRect(0,0,w,10);c.fillRect(0,w-10,w,10);c.fillRect(0,0,10,w);c.fillRect(w-10,0,10,w)
 c.fillStyle='rgba(20,18,16,.78)';c.fillRect(0,w*.8,w,w*.075)
 c.font='190px B';c.textAlign='center';c.fillStyle='rgba(255,255,255,.95)';c.strokeStyle='rgba(20,18,16,.85)';c.lineWidth=16;c.lineJoin='round'
 c.strokeText('?',w/2-6,176);c.fillText('?',w/2-6,176)
}))
// Shapes and materials for the rows of boxes, which are drawn as instances. Each
// box has a color of its own.
export function crate(){
 const S=1.3,body=new RoundedBoxGeometry(S,S,S,2,.06).translate(0,S/2+.12,0)
 // The whole picture on each side.
 const at=body.attributes.position,n=body.attributes.normal,uv=body.attributes.uv
 for(let i=0;i<at.count;i++){
   const x=at.getX(i)/S,y=(at.getY(i)-.12)/S-.5,z=at.getZ(i)/S,[a,b,c]=[n.getX(i),n.getY(i),n.getZ(i)]
   const [u,v]=abs(a)>=abs(b)&&abs(a)>=abs(c)?[-z*Math.sign(a),y]:abs(b)>=abs(c)?[x,-z*Math.sign(b)]:[x*Math.sign(c),y]
   uv.setXY(i,u+.5,v+.5)
 }
 const skin=new T.MeshStandardMaterial({map:face(),emissiveMap:face(),emissive:0xffffff,emissiveIntensity:.1,roughness:.5,envMapIntensity:.8})
 // Glows in its own color.
 skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance*=vColor.rgb*2.;\n#endif')}
 return {body,skin}
}
// ---- Gold cogs -------------------------------------------------------------------------
export function cog(){
 const s=new T.Shape(),N=8
 for(let i=0;i<N;i++)for(const [t,r] of [[.0,.34],[.16,.34],[.24,.46],[.52,.46],[.6,.34],[1,.34]]){const a=(i+t)/N*2*PI;i||t?s.lineTo(r*cos(a),r*sin(a)):s.moveTo(r,0)}
 s.holes.push(new T.Path().absarc(0,0,.14,0,2*PI,true))
 const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:14}).translate(0,.62,-.05)
 return {shape:g,gold:new T.MeshStandardMaterial({color:0xffc21f,metalness:.75,roughness:.3,emissive:0xff9a00,emissiveIntensity:.2})}
}

// ---- Boost pad -------------------------------------------------------------------------
// A strip that lies on the road, with arrows that run along it. `under(x,z)` is how
// far the road is above the middle.
const arrows=once(()=>{
 const t=texture(128,128,(c,w)=>{
   c.fillStyle='#24282d';c.fillRect(0,0,w,w);c.fillStyle='#f0702b'
   c.beginPath();for(const [x,y] of [[64,14],[118,68],[118,104],[64,50],[10,104],[10,68]])c.lineTo(x,y);c.fill()
   c.fillStyle='#d9d5cc';c.fillRect(0,0,4,w);c.fillRect(w-4,0,4,w)
 })
 t.wrapS=t.wrapT=T.RepeatWrapping
 return new T.MeshBasicMaterial({map:t,color:0xffffff,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})
})
export function boostPad(parent,wide,long,under){
 const g=new T.PlaneGeometry(wide,long,6,8).rotateX(-PI/2),at=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<at.count;i++){at.setY(i,under(at.getX(i),at.getZ(i)));uv.setY(i,uv.getY(i)*2)}
 const o=mesh(parent,g,arrows());o.castShadow=false
 return o
}

// ---- Banana peel ----------------------------------------------------------------------
const peelShape=once(()=>{
 const skin=[],inside=[],rand=seeded(12),ROWS=22,COLS=8
 // The stalk end stands up and four flaps of skin fall away from it.
 for(let k=0;k<4;k++){
   const a=k*PI/2+(rand()-.5)*.5,long=.92+rand()*.24,curl=(rand()-.3)*.34,sway=(rand()-.5)*.5,lift=.42+rand()*.06
   for(const [list,gap] of [[skin,.022],[inside,0]]){
     const rows=[],uvs=[]
     for(let j=0;j<=ROWS;j++){
       const t=j/ROWS
       // Up over the shoulder, down to the ground and out along it.
       const r=.05+long*(t<.3?t*.62:.186+(t-.3)*1.163),y=.03+(t<.12?lift+.06*cos(t/.12*PI/2):lift*max(0,cos(min(1,(t-.12)/.42)*PI)+1)/2)+max(0,t-.74)**2*curl*7
       const wide=.075+.16*sin(min(1,t*1.9)*PI/2)*(1-max(0,(t-.72)/.28)**2.2*.93)
       const turn=a+sway*t*t
       const row=[],uv=[]
       for(let i=0;i<=COLS;i++){
         const s=i/COLS*2-1,arch=(1-s*s)*(.085*(1-t*.55))
         const x=r,z=s*wide,h=y+arch+gap+.012*sin(s*5+t*9+k)
         row.push([x*cos(turn)-z*sin(turn),h,x*sin(turn)+z*cos(turn)])
         uv.push([i/COLS,t])
       }
       rows.push(row);uvs.push(uv)
     }
     list.push(sheet(rows,uvs))
   }
 }
 const stalk=new T.CylinderGeometry(.05,.075,.26,9,3),p=stalk.attributes.position
 for(let i=0;i<p.count;i++){const y=p.getY(i)+.13;p.setX(i,p.getX(i)+y*y*.9)}
 stalk.translate(0,.44,0);stalk.computeVertexNormals()
 const outer=mergeGeometries([...skin,stalk.toNonIndexed()].map(g=>g.index?g.toNonIndexed():g))
 return [outer,mergeGeometries(inside.map(g=>g.toNonIndexed()))]
})
export const peel=parent=>copy(parent,'peel',p=>{
 const [outer,inner]=peelShape(),o=part(p,outer,0xe8bd2c,0,0,0,{side:T.DoubleSide,glow:.08}),i=part(p,inner,0xeee0b0,0,0,0,{side:T.DoubleSide})
 part(p,rod(.075,.1,.16),0x5c431f,.02,.62,0)
 for(const q of [o,i])q.scale.setScalar(1.3)
})

// ---- Giant marbles --------------------------------------------------------------------
// Clear glass over twisted colored vanes, followed through the ball in the shader.
const glass=once(()=>{
 const m=new T.MeshStandardMaterial({roughness:.045,metalness:0,envMapIntensity:1.35})
 m.onBeforeCompile=s=>{
   s.vertexShader='attribute vec4 ball;attribute vec3 vane;varying vec3 vIn,vEye,vVane;varying float vSpin;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vIn=(position-ball.xyz)/ball.w;vVane=vane;vSpin=ball.x*17.+ball.z*31.;
    vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vEye=position-eye;`)
   s.fragmentShader='varying vec3 vIn,vEye,vVane;varying float vSpin;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 at=normalize(vIn),way=refract(normalize(vEye),at,.67);
    float reach=-2.*dot(at,way),hit=0.,deep=0.;
    mat2 tip=mat2(cos(vSpin),sin(vSpin),-sin(vSpin),cos(vSpin));
    for(int i=0;i<12;i++){
      vec3 q=at+way*reach*(float(i)+.5)/12.;
      q.xy=tip*q.xy;q.yz=tip*q.yz;
      float t=q.y*2.6,u=q.x*cos(t)-q.z*sin(t),v=q.x*sin(t)+q.z*cos(t);
      float body=smoothstep(.1,.03,abs(u))*smoothstep(.6,.45,abs(v));
      body*=smoothstep(.8,.6,abs(q.y));
      if(body>hit){hit=body;deep=float(i)/12.;}
    }
    vec3 clear=mix(vec3(.30,.36,.35),vec3(.62,.72,.70),pow(1.-abs(dot(at,normalize(vEye))),2.));
    diffuseColor.rgb=mix(clear*.55,vVane*(1.1-.5*deep),min(1.,hit));`)
 }
 m.customProgramCacheKey=()=>'marble'
 return m
})
const vanes=[0xffb01f,0x2a7bff,0xff3b3b,0x23c45e,0xffffff,0xb04dff,0x17d1e0].map(c=>new T.Color(c))
const pile=once(()=>{
 const parts=[[0,0,.46],[.95,.35,.36],[-.9,.5,.4],[.35,-1.05,.42],[-.6,-.8,.33],[1.45,-.5,.3],[-1.55,-.25,.34],[.2,1.15,.35],[-.5,1.5,.27]].map(([x,z,r],k)=>{
   const g=new T.SphereGeometry(r,20,14).translate(x,r,z),n=g.attributes.position.count,c=vanes[k%vanes.length]
   g.setAttribute('ball',new T.Float32BufferAttribute(Array.from({length:n},()=>[x,r,z,r]).flat(),4))
   g.setAttribute('vane',new T.Float32BufferAttribute(Array.from({length:n},()=>[c.r,c.g,c.b]).flat(),3))
   return g
 })
 return mergeGeometries(parts)
})
export function marbles(parent){
 const p=group(parent),g=pile().clone(),flat=pile().attributes.position
 mesh(p,g,glass())
 // Each one rests on the ground under it.
 return Object.assign(p,{settle(ground){
   const at=g.attributes.position,ball=g.attributes.ball
   let x=NaN,z=NaN,y=0
   for(let i=0;i<at.count;i++){
     if(ball.getX(i)!==x||ball.getZ(i)!==z){x=ball.getX(i);z=ball.getZ(i);y=ground(x,z)}
     at.setY(i,flat.getY(i)+y);ball.setY(i,ball.getW(i)+y)
   }
   at.needsUpdate=ball.needsUpdate=true;g.computeBoundingSphere()
 }})
}

// ---- Shock spring ------------------------------------------------------------------------
class Coil extends T.Curve{
 constructor(r,h,n){super();Object.assign(this,{r,h,n})}
 getPoint(t,to=new V()){const a=t*this.n*2*PI,flat=min(1,min(t,1-t)*this.n*1.2);return to.set(this.r*cos(a),this.h*(t+.03*(1-flat)*(t<.5?-1:1)),this.r*sin(a))}
}
// A big coil spring off a shock, with its cups. It pops up what drives over it.
export function spring(parent){
 const p=group(parent),coil=group(p,0,.12,0)
 copy(p,'cup',q=>{part(q,rod(.92,1,.12,34),BLACK,0,.06,0);part(q,rod(.42,.46,.3,26),0x8d9299,0,.2,0,STEEL)})
 copy(coil,'coil',q=>part(q,new T.TubeGeometry(new Coil(.72,.78,4),150,.085,9),0xe0561f,0,.06,0,{rough:.3,glow:.08}))
 const lid=copy(p,'lid',q=>{part(q,rod(.9,.84,.12,34),BLACK);part(q,rod(.3,.3,.16,24),0x8d9299,0,.02,0,STEEL)})
 lid.position.y=1.02
 // Trembles a little under its load.
 return Object.assign(p,{tick(t){const s=1+.025*sin(t*6);coil.scale.y=s;lid.position.y=.24+.78*s}})
}

// ---- Wind-up mouse ----------------------------------------------------------------------
function windKey(parent){
 const k=group(parent)
 for(const s of [-1,1])part(k,new T.TorusGeometry(.15,.04,8,20),0xb8924a,s*.17,.4,0,STEEL)
 part(k,rod(.045,.045,.4),0xb8924a,0,.18,0,STEEL)
 return finish(k)
}
export function mouse(parent){
 const p=group(parent),body=group(p)
 // Tin and felt, on rubber wheels.
 copy(body,'mouse',q=>{
   const tin={rough:.38,metal:.35}
   const egg=part(q,ball(.6,28),0x858b94,0,.5,.15,tin);egg.scale.set(.88,.78,1.5)
   const snout=part(q,ball(.36,20),0x858b94,0,.44,-.62,tin);snout.scale.set(.85,.8,1.3)
   for(const s of [-1,1]){
     const ear=part(q,rod(.24,.24,.05,24).rotateX(PI/2),0x6a6f77,s*.36,.98,-.22);ear.rotation.y=-s*.3
     const pink=part(q,rod(.17,.17,.055,24).rotateX(PI/2),0xb98a86,s*.36,.98,-.228);pink.rotation.y=-s*.3
     part(q,ball(.055,12),0x0c0d0f,s*.2,.66,-.88,{rough:.12})
     part(q,rod(.2,.2,.13,20).rotateZ(PI/2),BLACK,s*.5,.2,.55);part(q,rod(.2,.2,.13,20).rotateZ(PI/2),BLACK,s*.44,.2,-.35)
     for(const y of [.2,.55])part(q,rod(.08,.08,.14,12).rotateZ(PI/2),0xb8bcc2,s*(y>.3?.5:.44),.2,y>.3?.55:-.35,STEEL)
   }
   part(q,ball(.075,14),0x2b2224,0,.46,-1.08)
   part(q,new T.TubeGeometry(new T.CatmullRomCurve3([[0,.42,.95],[.1,.3,1.35],[-.08,.32,1.7],[.08,.42,2]].map(a=>new V(...a))),20,.035,7),0x4a4446)
 })
 const key=windKey(body);key.position.set(0,.88,.3)
 return Object.assign(p,{move(dt){
   const t=p.userData.t=(p.userData.t??0)+dt
   key.rotation.y-=dt*9
   body.rotation.y=.06*sin(t*17);body.rotation.z=.03*sin(t*23);body.position.y=.03*abs(sin(t*19))
 }})
}

// ---- Robot vacuum -------------------------------------------------------------------------
export function vacuum(parent){
 const p=group(parent),body=group(p),sweeps=[]
 copy(body,'vacuum',q=>{
   part(q,new T.LatheGeometry([[0,.1],[1.18,.1],[1.26,.16],[1.27,.42],[1.22,.5],[0,.52]].map(a=>new T.Vector2(...a)),48),0xdfe2e5,0,0,0,{rough:.3})
   part(q,new T.TorusGeometry(1.26,.075,10,48,PI).rotateX(-PI/2),0x33383e,0,.28,0)
   part(q,rod(.98,.98,.03,44),0x2b3036,0,.53,0,{rough:.22})
   part(q,rod(.3,.32,.17,30),0xdfe2e5,0,.62,.3,{rough:.3});part(q,rod(.305,.325,.05,30),BLACK,0,.62,.3)
   for(const s of [-1,1])part(q,rod(.24,.24,.12,20).rotateZ(PI/2),BLACK,s*.95,.18,.1)
 })
 for(const s of [-1,1])sweeps.push(Object.assign(copy(body,'sweep',q=>{for(let i=0;i<3;i++){const a=part(q,new RoundedBoxGeometry(.62,.03,.06,1,.01),0x3b4046,.3*cos(i*2.094),0,-.3*sin(i*2.094));a.rotation.y=i*2.094}}),{side:s}))
 for(const o of sweeps)o.position.set(o.side*.85,.08,-.95)
 const lamp=part(body,rod(.09,.09,.03,18),0xff4a2a,0,.555,-.6,{glow:1.4})
 return Object.assign(p,{move(dt,speed,holding){
   const t=p.userData.t=(p.userData.t??0)+dt
   body.rotation.y=holding?body.rotation.y+dt*7:.04*sin(t*7)
   for(const o of sweeps)o.rotation.y+=o.side*dt*16
   lamp.scale.setScalar(1+.25*max(0,sin(t*9)))
 }})
}

// ---- What crosses the race tracks by itself, see hazards.js ---------------------------------
const zest=once(()=>texture(512,256,(c,w,h)=>{
 const rand=seeded(41)
 c.fillStyle='#f08a24';c.fillRect(0,0,w,h)
 for(let i=0;i<14;i++){const x=rand()*w,y=rand()*h,r=40+rand()*60,g=c.createRadialGradient(x,y,4,x,y,r);g.addColorStop(0,i%2?'#ffab3c70':'#d9661a60');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h)}
 for(let i=0;i<420;i++){c.fillStyle=i%3?'#c9591638':'#ffc56a50';c.beginPath();c.arc(rand()*w,rand()*h,1.6+rand()*2.2,0,7);c.fill()}
 // A sticker, as on every piece of fruit.
 c.save();c.translate(w*.3,h*.46);c.rotate(-.2);c.fillStyle='#2f6fd0';c.beginPath();c.ellipse(0,0,42,34,0,0,7);c.fill();c.fillStyle='#f6e6c4';c.beginPath();c.ellipse(0,0,34,26,0,0,7);c.fill();c.fillStyle='#2f6f45';c.font='800 24px B';c.textAlign='center';c.fillText('ZING',0,9);c.restore()
}))
// Each of them has go(time, side, speed): how far across the road it is, and how fast it goes.
export function orange(parent){
 const R=1.15,p=group(parent),body=group(p,0,R,0)
 copy(body,'orange',q=>{
   part(q,ball(R,36),0xffffff,0,0,0,{map:zest(),rough:.6}).scale.y=.95
   part(q,rod(.1,.17,.12,8),0x5c7a35,0,R*.95,0,{rough:.8});const leaf=part(q,new T.SphereGeometry(.4,14,8).scale(1,.09,.5),0x4f8c3c,.36,R*.98,0,{rough:.6});leaf.rotation.z=.12
 })
 return Object.assign(p,{go(t,side){body.rotation.z=.35;body.rotation.x=-side/R}})
}
export function mower(parent){
 const p=group(parent),body=group(p),wheels=[]
 copy(body,'mower',q=>{
   part(q,new RoundedBoxGeometry(1.9,.5,2.3,4,.24),0xf2dfb8,0,.55,0,{rough:.4});part(q,new RoundedBoxGeometry(1.5,.34,1.75,4,.16),0x2f8a86,0,.86,.1,{rough:.35})
   part(q,new RoundedBoxGeometry(2.02,.16,2.42,3,.08),BLACK,0,.36,0);part(q,new RoundedBoxGeometry(1.3,.05,.5,2,.02),0xf4b92e,0,1.05,.4,{rough:.5});part(q,rod(.24,.27,.12,24),0xd2452f,0,1.08,-.25,{rough:.4})
   for(let i=0;i<5;i++){const s=part(q,new RoundedBoxGeometry(.2,.12,.03,1,.01),i%2?BLACK:0xf4b92e,-.6+i*.3,.55,-1.16,{rough:.5});s.rotation.z=.3}
   part(q,rod(.03,.04,.7,8),BLACK,.6,1.3,.7);part(q,new T.PlaneGeometry(.5,.32),0xe8662a,.85,1.5,.7,{side:T.DoubleSide,glow:.2})
 })
 for(const s of [-1,1])wheels.push(copy(p,'mowerwheel',q=>{part(q,rod(.46,.46,.26,22).rotateZ(PI/2),BLACK,0,0,0,{rough:.9});part(q,rod(.24,.24,.3,16).rotateZ(PI/2),0xe8662a);for(let i=0;i<12;i++){const a=i/12*2*PI,k=part(q,new T.BoxGeometry(.26,.1,.14),BLACK,0,.47*cos(a),.47*sin(a),{rough:.9});k.rotation.x=a}}))
 wheels.forEach((o,i)=>o.position.set(i?1.02:-1.02,.46,.6))
 const lamp=part(p,ball(.12,14),0xffa726,0,1.2,-.25,{glow:1.6})
 return Object.assign(p,{go(t,side){
   for(const o of wheels)o.rotation.x=-side/.46
   body.position.y=.02*sin(t*31);body.rotation.z=.012*sin(t*27);lamp.scale.setScalar(sin(t*7)>0?1.25:.7)
 }})
}
export function tumbleweed(parent){
 const R=1.1,p=group(parent),body=group(p,0,R,0)
 copy(body,'tumbleweed',q=>{
   const rand=seeded(77),tones=[0xc49a5a,0xa87b42,0xdab878,0x8f6534]
   for(let i=0;i<26;i++){
     const r=R*(.55+.45*rand()),g=new T.TorusGeometry(r,.035+.03*rand(),5,18,PI*(1+rand())),o=part(q,g,tones[i%4],0,0,0,{rough:.95})
     o.rotation.set(rand()*7,rand()*7,rand()*7)
     if(i%3===0){const k=part(q,rod(.02,.045,.55,5),tones[(i+1)%4],0,0,0,{rough:.95}),a=rand()*7,b=acosOf(rand);k.position.set(R*.92*sin(b)*cos(a),R*.92*cos(b),R*.92*sin(b)*sin(a));k.quaternion.setFromUnitVectors(new V(0,1,0),k.position.clone().normalize())}
   }
 })
 return Object.assign(p,{go(t,side){body.rotation.x=-side/R*.8;body.rotation.z=.4*sin(side*.5)}})
}
const acosOf=rand=>Math.acos(2*rand()-1)
export function robot(parent){
 const o=group(parent),p=group(o),body=group(p,0,.95,0),legs=[],arms=[]
 p.scale.setScalar(1.35)
 copy(body,'tinrobot',q=>{
   part(q,new RoundedBoxGeometry(1.15,1.05,.8,3,.12),0x3a7fa8,0,.55,0,{rough:.32,metal:.25});part(q,new RoundedBoxGeometry(.8,.58,.05,2,.02),0xf2dfb8,0,.6,-.41,{rough:.4})
   for(const [x,c] of [[-.22,0xd2452f],[.02,0xf4b92e],[.26,0x3f8f52]])part(q,rod(.08,.08,.05,16).rotateX(PI/2),c,x,.72,-.45,{glow:.25});part(q,rod(.17,.17,.04,24).rotateX(PI/2),BLACK,0,.47,-.44)
   part(q,rod(.2,.2,.16,16),0xb8bcc2,0,1.14,0,STEEL);part(q,new RoundedBoxGeometry(.86,.66,.7,3,.1),0xe07a2c,0,1.52,0,{rough:.32,metal:.2})
   for(const x of [-.2,.2]){part(q,rod(.16,.16,.07,20).rotateX(PI/2),0xb8bcc2,x,1.58,-.36,STEEL);part(q,ball(.11,14),0xffd98a,x,1.58,-.38,{glow:1.3})}
   part(q,new RoundedBoxGeometry(.44,.08,.05,1,.02),BLACK,0,1.32,-.35);part(q,rod(.03,.03,.36,8),0xb8bcc2,0,2,0,STEEL);part(q,ball(.09,12),0xd2452f,0,2.2,0,{glow:.5})
 })
 for(const s of [-1,1]){
   legs.push(Object.assign(copy(p,'robotleg',q=>{part(q,rod(.15,.15,.7,14),0xb8bcc2,0,.52,0,STEEL);part(q,new RoundedBoxGeometry(.42,.24,.7,2,.08),0xe07a2c,0,.13,-.08,{rough:.35})}),{side:s}))
   arms.push(Object.assign(copy(body,'robotarm',q=>{part(q,rod(.11,.11,.7,12),0xb8bcc2,0,-.32,0,STEEL);part(q,ball(.17,14),0xe07a2c,0,0,0,{rough:.35});part(q,new T.TorusGeometry(.15,.06,8,16,PI*1.4).rotateZ(2.7),0xe07a2c,0,-.78,0,{rough:.35})}),{side:s}))
 }
 const key=copy(body,'robotkey',q=>{part(q,rod(.05,.05,.3,10).rotateX(PI/2),0xd9a050,0,0,.15,STEEL);for(const s of [-1,1])part(q,new T.TorusGeometry(.17,.055,8,18),0xd9a050,s*.19,0,.32,STEEL)})
 key.position.set(0,.6,.4)
 return Object.assign(o,{go(t,side){
   const w=side*1.9
   legs.forEach(o=>o.position.set(o.side*.3,max(0,.24*sin(w*o.side)),.24*cos(w)*o.side))
   arms.forEach(o=>{o.position.set(o.side*.72,.88,0);o.rotation.x=-.6*cos(w)*o.side})
   body.rotation.z=.09*sin(w);body.position.y=.95+.05*abs(sin(w));key.rotation.z=t*2.4
 }})
}
// A warning board with a picture of what crosses the road ahead.
const alert=(kind,draw)=>texture(256,256,c=>{
 c.translate(128,128);c.rotate(PI/4);c.fillStyle='#1f2226';c.beginPath();c.roundRect(-84,-84,168,168,16);c.fill();c.fillStyle='#f4b92e';c.beginPath();c.roundRect(-76,-76,152,152,12);c.fill();c.rotate(-PI/4)
 c.fillStyle=c.strokeStyle='#1f2226';c.lineWidth=9;c.lineCap='round'
 if(kind==='orange'){c.beginPath();c.arc(8,8,38,0,7);c.fill();c.beginPath();c.ellipse(24,-36,18,8,-.4,0,7);c.fill();for(const y of [-10,10,30]){c.beginPath();c.moveTo(-66,y);c.lineTo(-44,y);c.stroke()}}
 else if(kind==='mower'){c.beginPath();c.roundRect(-52,-22,104,38,16);c.fill();for(const x of [-28,30]){c.beginPath();c.arc(x,22,15,0,7);c.fill()}c.beginPath();c.moveTo(30,-22);c.lineTo(30,-44);c.stroke()}
 else if(kind==='tumbleweed'){c.lineWidth=6;for(let i=0;i<7;i++){c.beginPath();c.ellipse(8,6,40,14+i*4,i*.9,0,5.4);c.stroke()}for(const y of [-14,8,30]){c.beginPath();c.moveTo(-68,y);c.lineTo(-46,y);c.stroke()}}
 else if(draw)draw(c)
 else if(kind!=='robot'){c.beginPath();c.moveTo(-13,-54);c.lineTo(13,-54);c.lineTo(8,16);c.lineTo(-8,16);c.closePath();c.fill();c.beginPath();c.arc(0,40,12,0,7);c.fill()}
 else{c.fillRect(-26,-8,52,42);c.fillRect(-20,-44,40,30);c.fillRect(-22,36,16,16);c.fillRect(6,36,16,16);c.fillRect(-42,-6,11,32);c.fillRect(31,-6,11,32);c.fillRect(-2,-58,4,14);c.fillStyle='#f4b92e';for(const x of [-9,9]){c.beginPath();c.arc(x,-30,5,0,7);c.fill()}}
})
// `draw(c)` puts the picture of a hazard that belongs to one track on its board, 90 units high around the middle.
export function warning(parent,kind,draw){
 const p=group(parent)
 part(p,rod(.13,.16,3.4,10),0x8a5c34,0,1.7,0,{rough:.8})
 const face=mesh(p,new T.PlaneGeometry(3.3,3.3),new T.MeshStandardMaterial({map:alert(kind,draw),alphaTest:.5,roughness:.6,emissive:0xffffff,emissiveMap:null,emissiveIntensity:0,side:T.DoubleSide}),0,4,.16)
 return Object.assign(p,{face})
}

// ---- Rubber band ----------------------------------------------------------------------------
export function band(parent){
 const p=group(parent),spin=group(p,0,.4,0)
 copy(spin,'band',q=>part(q,new T.TorusGeometry(.68,.1,10,40).scale(1,1,1.5).rotateX(PI/2),0xd2452f,0,0,0,{rough:.6,glow:.12}))
 return Object.assign(p,{move(dt){const t=p.userData.t=(p.userData.t??0)+dt;spin.rotation.y+=dt*11;spin.rotation.z=.16*sin(t*9);const s=.1*sin(t*20);spin.scale.set(1+s,1,1-s)}})
}

// ---- Things for the button, and what a driver wears ----------------------------------------
const packLabel=once(()=>texture(512,256,(c,w,h)=>{
 c.fillStyle='#20252c';c.fillRect(0,0,w,h);c.fillStyle='#e8662a';c.fillRect(0,h*.62,w,h*.2);c.fillStyle='#d9d5cc';c.fillRect(0,h*.82,w,6)
 c.fillStyle='#f4f1ea';c.textAlign='left';c.font='118px B';c.fillText('LiPo',34,132);c.font='700 38px A';c.textAlign='right';c.fillText('11.1 V',w-34,84);c.fillText('5000 mAh',w-34,132)
}))
export const lipo=parent=>copy(parent,'lipo',p=>{
 part(p,new RoundedBoxGeometry(1.7,.62,.74,3,.07),0xffffff,0,.36,0,{map:packLabel(),rough:.35})
 for(const [z,c] of [[.14,0xb3261e],[-.14,0x17191c]])part(p,new T.TubeGeometry(new T.CatmullRomCurve3([[.82,.5,z],[1.05,.56,z],[1.15,.8,z*.7]].map(a=>new V(...a))),14,.055,8),c)
 part(p,new RoundedBoxGeometry(.2,.26,.36,2,.03),0xe0b23a,1.15,.9,0)
})
const canLabel=once(()=>texture(512,256,(c,w,h)=>{
 c.fillStyle='#b8281f';c.fillRect(0,0,w,h);c.fillStyle='#f1eee7';c.fillRect(0,h*.2,w,h*.46)
 for(let i=0;i<32;i++)for(const j of [0,1]){c.fillStyle=(i+j)%2?'#f1eee7':'#1e2125';c.fillRect(i*16,h*.76+j*16,16,16)}
 c.font='88px B';c.textAlign='center';c.fillStyle='#1e2125';for(const x of [w*.25,w*.75])c.fillText('NITRO',x,h*.55)
}))
const nitro=parent=>copy(parent,'nitro',p=>{
 part(p,rod(.5,.5,1.2,36),0xffffff,0,.68,0,{map:canLabel(),rough:.3,metal:.2})
 part(p,new T.SphereGeometry(.5,32,10,0,2*PI,0,PI/2),0xc4c8cd,0,1.28,0,STEEL).scale.y=.4
 part(p,new T.TorusGeometry(.49,.035,8,36).rotateX(PI/2),0xc4c8cd,0,.09,0,STEEL);part(p,new T.TorusGeometry(.49,.035,8,36).rotateX(PI/2),0xc4c8cd,0,1.28,0,STEEL)
 part(p,rod(.14,.14,.2),0xc4c8cd,0,1.52,0,STEEL);part(p,rod(.19,.19,.16),BLACK,0,1.66,0)
})
// A pistol transmitter with its wheel, trigger and aerial.
const zapper=parent=>copy(parent,'zapper',p=>{
 part(p,new RoundedBoxGeometry(.5,.46,1,3,.1),0x2c3138,0,1.12,-.05);part(p,new RoundedBoxGeometry(.52,.1,.7,2,.04),0xe8662a,0,1.3,-.05)
 const grip=part(p,new RoundedBoxGeometry(.32,.8,.36,3,.12),BLACK,0,.6,.2);grip.rotation.x=.18
 part(p,new RoundedBoxGeometry(.62,.2,.8,3,.08),0x2c3138,0,.16,.22)
 const guard=part(p,new T.TorusGeometry(.17,.035,8,22),BLACK,0,.78,-.18);guard.rotation.y=PI/2
 part(p,new T.TorusGeometry(.31,.09,12,30).rotateY(PI/2),BLACK,.4,1.12,.05,{rough:.9});part(p,rod(.22,.22,.12,26).rotateZ(PI/2),0xb8bcc2,.38,1.12,.05,STEEL)
 const aerial=part(p,rod(.018,.022,.95,8),0xb8bcc2,-.12,1.75,-.3,STEEL);aerial.rotation.x=-.22
 part(p,ball(.045,10),0xe8662a,-.12,2.22,-.41);part(p,ball(.04,10),0x5fe08a,.12,1.37,-.25,{glow:1.2})
})
const bubble=parent=>{const p=group(parent);const s=mesh(p,new T.SphereGeometry(.8,40,28),film(),0,.8,0);s.castShadow=false;return p}
export const magnet=parent=>copy(parent,'magnet',p=>{
 const R=.5
 part(p,new T.TorusGeometry(R,.19,14,30,PI),0xb8281f,0,.95,0,{rough:.35})
 for(const x of [-R,R]){part(p,rod(.19,.19,.4,22),0xb8281f,x,.75,0,{rough:.35});part(p,rod(.192,.192,.3,22),0xc4c8cd,x,.4,0,STEEL)}
})
const monster=parent=>copy(parent,'monster',p=>{
 const q=group(p,0,.95,0)
 part(q,new T.TorusGeometry(.6,.34,14,34),BLACK,0,0,0,{rough:.85,glow:0})
 for(let i=0;i<14;i++){const a=i/14*2*PI,k=part(q,new RoundedBoxGeometry(.24,.2,.72,2,.06),0x2a2d31,.92*cos(a),.92*sin(a),0,{rough:.85,glow:0});k.rotation.z=a+PI/2}
 part(q,rod(.36,.36,.4,28).rotateX(PI/2),0xb8bcc2,0,0,0,STEEL);part(q,rod(.11,.11,.5,6).rotateX(PI/2),0xe8662a)
 q.rotation.y=.45
})
const stripes=once(()=>texture(256,128,(c,w,h)=>{c.fillStyle='#e9e4da';c.fillRect(0,0,w,h);c.fillStyle='#2f5d85';for(const x of [0,128])c.fillRect(x,0,64,h)}))
// Points forward, -z, and is about three units long.
export const rocket=parent=>copy(parent,'rocket',p=>{
 part(p,rod(.34,.34,1.7,30).rotateX(PI/2),0xffffff,0,.5,.1,{map:stripes(),rough:.7})
 part(p,new T.ConeGeometry(.35,.75,30).rotateX(-PI/2),0xb8281f,0,.5,-1.12)
 part(p,new T.TorusGeometry(.345,.03,8,30),0xb8bcc2,0,.5,.92,STEEL);part(p,rod(.18,.26,.22).rotateX(PI/2),BLACK,0,.5,1.03)
 part(p,rod(.045,.045,2.9,8).rotateX(PI/2),0xb99566,0,.12,.75,{rough:.8})
 for(let i=0;i<3;i++){const a=i*2.094+PI/2,f=part(p,new RoundedBoxGeometry(.42,.045,.5,1,.02),0xb8281f,.5*cos(a),.5+.5*sin(a),.7);f.rotation.z=a}
})
const horn=parent=>copy(parent,'horn',p=>{
 part(p,rod(.36,.36,.95,30),0xe9e4da,0,.5,.25,{rough:.3});part(p,rod(.363,.363,.36,30),0xb8281f,0,.52,.25,{rough:.3})
 part(p,new T.TorusGeometry(.35,.03,8,30).rotateX(PI/2),0xc4c8cd,0,.04,.25,STEEL);part(p,new T.TorusGeometry(.35,.03,8,30).rotateX(PI/2),0xc4c8cd,0,.97,.25,STEEL)
 part(p,rod(.16,.2,.24),BLACK,0,1.08,.25)
 const bell=[[.12,-.5],[.13,-.1],[.18,.25],[.32,.5],[.5,.6]].map(a=>new T.Vector2(...a))
 part(p,new T.LatheGeometry(bell,32).rotateX(-PI/2),0xb8281f,0,1.25,-.25,{side:T.DoubleSide})
 part(p,ball(.17,18),BLACK,0,1.25,.3)
})

// ---- Things for planes --------------------------------------------------------------------
// A dart folded from the page of a manual, nose along -z, with its tail in racing orange.
const page=once(()=>texture(256,256,(c,w)=>{
 c.fillStyle='#f4f0e4';c.fillRect(0,0,w,w)
 c.fillStyle='#9aa3ad';for(let y=20;y<w*.6;y+=15)c.fillRect(16,y,w*(.55+.3*sin(y)),5)
 c.fillStyle='#e8662a';c.fillRect(0,w*.68,w,w*.2);c.fillStyle='#c23b2e';c.fillRect(0,w*.88,w,w*.12)
}))
export const dart=parent=>copy(parent,'dart',p=>{
 // Each wing with its fold down to the keel.
 for(const s of [-1,1])part(p,sheet([[[0,.12,-1.35],[s*.02,.12,-1.35],[s*.04,.13,-1.33]],[[0,-.3,.95],[s*.1,.12,.95],[s*.92,.24,1]]],[[[.5,0],[.5,0],[.5,0]],[[.5,1],[.6,1],[1,1]]]),0xffffff,0,0,0,{map:page(),rough:.8,glow:.12,side:T.DoubleSide})
})
// A rubber balloon with its knot, round the origin.
const skinOf=r=>mergeGeometries([new T.SphereGeometry(r,22,16).scale(1,1.14,1),new T.ConeGeometry(r*.13,r*.2,8).translate(0,-r*1.2,0)])
const RUBBER={rough:.22,glow:.12}
export const balloons=parent=>copy(parent,'balloons',p=>{
 const list=[[0,.75,0,.62,0xe23b2e],[.85,.3,.25,.56,0xffc21f],[-.8,.25,-.2,.58,0x2a7bff],[.3,.05,-.8,.52,0x23c45e],[-.3,-.1,.75,.54,0xff7a1f]]
 for(const [x,y,z,r,color] of list){
   part(p,skinOf(r),color,x,y,z,RUBBER)
   part(p,new T.TubeGeometry(new T.LineCurve3(new V(x,y-r*1.25,z),new V(0,-1.75,0)),2,.018,5),0xf4f0e4,0,0,0,{rough:.9})
 }
 // The wheel nut that holds them together.
 part(p,rod(.17,.17,.16,6),0xb8bcc2,0,-1.8,0,STEEL)
})
// What a mystery box hangs from in the air: a balloon with its string.
export const lifter=()=>mergeGeometries([skinOf(.8).translate(0,2.95,0),new T.CylinderGeometry(.02,.02,.7,5).translate(0,1.7,0)])

// ---- The bubble -------------------------------------------------------------------------------
const film=once(()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},
 vertexShader:'varying vec3 vn,ve,vp;uniform float time;void main(){vec3 p=position;p+=normal*.012*sin(p.y*5.+time*5.)*(1.+sin(p.x*4.+time*3.));vp=p;vec4 q=modelViewMatrix*vec4(p,1.);vn=normalMatrix*normal;ve=q.xyz;gl_Position=projectionMatrix*q;}',
 fragmentShader:'varying vec3 vn,ve,vp;uniform float time;void main(){vec3 n=normalize(vn),e=normalize(-ve);float f=1.-abs(dot(n,e));vec3 c=.72+.28*cos(6.28*(f*1.3+vp.y*.18+time*.12+vec3(0.,.33,.67)));float s=pow(max(0.,dot(reflect(-e,n),normalize(vec3(-.45,.8,.5)))),60.);float a=.04+.42*pow(f,2.4)+s*.8;gl_FragColor=vec4(mix(c,vec3(1.),s),min(1.,a));}'}))
export function shell(parent,{long,wide,low,high}){
 const p=group(parent),o=mesh(p,new T.SphereGeometry(1,36,24),film(),0,(low+high)/2,0)
 o.scale.set(max(wide*1.5,1.1),max((high-low)*.8,.95),long*1.22);o.castShadow=o.receiveShadow=false;o.renderOrder=6
 return p
}
export const breathe=t=>{film().uniforms.time.value=t}

// ---- Boost flame --------------------------------------------------------------------------------
// A flame that adds its light and fades out towards the tip.
const tongue=once(()=>{
 const g=new T.LatheGeometry([[0,0],[.75,.04],[1,.2],[.8,.5],[.42,.8],[0,1]].map(a=>new T.Vector2(...a)),16).rotateX(PI/2),at=g.attributes.position
 g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:at.count},(_,i)=>Array(3).fill((1-at.getZ(i))**1.5)).flat(),3))
 return g
})
export function jet(parent){
 const p=group(parent),make=(color,order)=>{const o=mesh(p,tongue(),new T.MeshBasicMaterial({color,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));o.castShadow=o.receiveShadow=false;o.renderOrder=order;return o}
 const outer=make(0xff6a1a,4),inner=make(0xfff0d0,5)
 return Object.assign(p,{burn(t,size,color){const f=1+.14*sin(t*61)+.1*sin(t*97+1);outer.scale.set(.13*sqrt(size),.13*sqrt(size),size*.8*f);inner.scale.set(.07*sqrt(size),.07*sqrt(size),size*.4*(2-f));outer.material.color.setHex(color)}})
}
// The picture of each item on the button, and what a driver holds.
export const pictures={lipo,nitro,mouse,band,zapper,vacuum,peel,marbles,cushion:spring,wrap:bubble,magnet,monster,rocket,horn,dart,balloons}
