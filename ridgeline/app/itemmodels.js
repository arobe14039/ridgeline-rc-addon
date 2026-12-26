// What the race items look like: chunky toys in bright colors with a dark
// outline, big enough to read at speed. Nothing here needs a download.
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {texture,group,mesh,bake} from './vehicle.js'
const {PI,sin,cos,min,max,abs,hypot,sqrt}=Math,V=T.Vector3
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

// ---- Toy materials --------------------------------------------------------------------
// The outline is the same shape again, a little fatter and seen from inside.
export const ink=once(()=>{
 const m=new T.MeshBasicMaterial({color:0x17111f,side:T.BackSide})
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*.035;')}
 m.customProgramCacheKey=()=>'ink'
 return m
})
const paints=new Map()
function paint(color,{map=null,rough=.32,glow=.2,side=T.FrontSide}={}){
 const key=[color,map?.uuid,rough,glow,side].join()
 if(!paints.has(key)){
   const m=new T.MeshStandardMaterial({color,map,roughness:rough,metalness:0,envMapIntensity:.8,emissive:color,emissiveIntensity:glow,side})
   if(map)m.emissiveMap=map
   paints.set(key,m)
 }
 return paints.get(key)
}
// One part of a toy, with its outline. `thin` parts go without.
function part(p,g,color,x=0,y=0,z=0,{thin=false,...look}={}){
 const o=mesh(p,g,paint(color,look),x,y,z)
 if(!thin){const line=new T.Mesh(g,ink());line.castShadow=line.receiveShadow=false;o.add(line)}
 return o
}
const ball=(r,n=20)=>new T.SphereGeometry(r,n,Math.ceil(n*.7)),rod=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n)
// Googly eyes that look forward, -z. `cross` slants the lids.
function eyes(p,y,z,r=.2,gap=.21,cross=0,lid=0x000000){
 for(const s of [-1,1]){
   part(p,ball(r),0xffffff,s*gap,y,z,{glow:.35})
   part(p,ball(r*.52,14),0x10101a,s*gap*.86,y-r*.02,z-r*.62,{thin:true,glow:0})
   part(p,ball(r*.17,8),0xffffff,s*gap*.86-r*.2,y+r*.22,z-r*1.1,{thin:true,glow:.6})
   if(cross){const l=part(p,new T.SphereGeometry(r*1.09,18,8,0,2*PI,0,PI*.36),lid,s*gap,y,z,{thin:true});l.rotation.set(-.55,0,s*cross)}
 }
}
const finish=p=>bake(p)
// Merged shapes are kept: each new one of a kind shares them.
const kept=new Map()
function copy(parent,name,make){
 if(!kept.has(name)){const g=new T.Group();make(g);kept.set(name,finish(g))}
 const p=group(parent)
 for(const o of kept.get(name).children){const c=mesh(p,o.geometry,o.material);if(o.material===ink())c.castShadow=c.receiveShadow=false}
 return p
}

// ---- The mystery box ------------------------------------------------------------------
const face=once(()=>texture(256,256,(c,w)=>{
 const g=c.createLinearGradient(0,0,w,w);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#c9c9d6');c.fillStyle=g;c.fillRect(0,0,w,w)
 c.fillStyle='rgba(20,10,40,.16)'
 for(let i=-4;i<8;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64+32,0);c.lineTo(i*64+32-w,w);c.lineTo(i*64-w,w);c.fill()}
 c.strokeStyle='#ffffff';c.lineWidth=20;c.beginPath();c.roundRect(12,12,w-24,w-24,34);c.stroke()
 c.font='210px B';c.textAlign='center';c.lineJoin='round'
 c.strokeStyle='#1c1230';c.lineWidth=34;c.strokeText('?',w/2-8,204);c.fillStyle='#fff';c.fillText('?',w/2-8,204)
}))
// Shapes and materials for the rows of boxes, which are drawn as instances. Each
// box has a color of its own.
export function crate(){
 const S=1.3,body=new RoundedBoxGeometry(S,S,S,3,.16).translate(0,S/2+.12,0)
 // The whole picture on each side.
 const at=body.attributes.position,n=body.attributes.normal,uv=body.attributes.uv
 for(let i=0;i<at.count;i++){
   const x=at.getX(i)/S,y=(at.getY(i)-.12)/S-.5,z=at.getZ(i)/S,[a,b,c]=[n.getX(i),n.getY(i),n.getZ(i)]
   const [u,v]=abs(a)>=abs(b)&&abs(a)>=abs(c)?[-z*Math.sign(a),y]:abs(b)>=abs(c)?[x,-z*Math.sign(b)]:[x*Math.sign(c),y]
   uv.setXY(i,u+.5,v+.5)
 }
 const bow=[]
 for(const s of [-1,1]){const g=new T.TorusGeometry(.2,.07,8,18);g.scale(1.25,.8,1.5).rotateZ(s*.5).translate(s*.27,S+.27,0);bow.push(g)}
 bow.push(ball(.13,14).translate(0,S+.2,0))
 const skin=new T.MeshStandardMaterial({map:face(),emissiveMap:face(),emissive:0xffffff,emissiveIntensity:.16,roughness:.25,envMapIntensity:.9})
 // Glows in its own color.
 skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance*=vColor.rgb*2.;\n#endif')}
 return {body,skin,bow:mergeGeometries(bow),gold:paint(0xffd23c,{glow:.35}),ink:ink()}
}
// ---- Gold cogs -------------------------------------------------------------------------
export function cog(){
 const s=new T.Shape(),N=8
 for(let i=0;i<N;i++)for(const [t,r] of [[.0,.34],[.16,.34],[.24,.46],[.52,.46],[.6,.34],[1,.34]]){const a=(i+t)/N*2*PI;i||t?s.lineTo(r*cos(a),r*sin(a)):s.moveTo(r,0)}
 s.holes.push(new T.Path().absarc(0,0,.14,0,2*PI,true))
 const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:14}).translate(0,.62,-.05)
 return {shape:g,gold:new T.MeshStandardMaterial({color:0xffc21f,metalness:.35,roughness:.25,emissive:0xff9a00,emissiveIntensity:.45}),ink:ink()}
}

// ---- Boost pad -------------------------------------------------------------------------
// A strip that lies on the road, with arrows that run along it. `under(x,z)` is how
// far the road is above the middle.
const arrows=once(()=>{
 const t=texture(128,128,(c,w)=>{
   c.fillStyle='#ff5a1f';c.fillRect(0,0,w,w);c.fillStyle='#ffe34a'
   c.beginPath();for(const [x,y] of [[64,14],[118,68],[118,104],[64,50],[10,104],[10,68]])c.lineTo(x,y);c.fill()
   c.fillStyle='#fff';c.fillRect(0,0,7,w);c.fillRect(w-7,0,7,w)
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
 const [outer,inner]=peelShape(),o=part(p,outer,0xffd21f,0,0,0,{side:T.DoubleSide,thin:true,glow:.3}),i=mesh(p,inner,paint(0xfff3bf,{side:T.DoubleSide,glow:.25}))
 part(p,rod(.075,.1,.16),0x6b4a1c,.02,.62,0)
 const line=mesh(p,outer,ink());for(const q of [o,i,line])q.scale.setScalar(1.3)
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
 const p=group(parent),g=pile().clone(),flat=pile().attributes.position,o=mesh(p,g,glass()),line=mesh(p,g,ink())
 line.castShadow=line.receiveShadow=false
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

// ---- Whoopee cushion --------------------------------------------------------------------
const pfft=once(()=>texture(256,256,(c,w)=>{
 c.fillStyle='#ff4f8b';c.fillRect(0,0,w,w);c.font='88px B';c.textAlign='center';c.lineJoin='round';c.lineWidth=20;c.strokeStyle='#7a1038';c.save();c.translate(w/2,w/2);c.rotate(-.12);c.strokeText('PFFT!',0,30);c.fillStyle='#fff';c.fillText('PFFT!',0,30);c.restore()
}))
export function cushion(parent){
 const p=group(parent),body=copy(p,'cushion',q=>{
   const curve=[[0,0],[.8,.02],[1.02,.12],[1.08,.27],[1,.42],[.7,.56],[.3,.62],[0,.63]].map(a=>new T.Vector2(...a))
   part(q,new T.LatheGeometry(curve,30),0xff4f8b)
   const top=new T.CircleGeometry(.78,30),at=top.attributes.position
   for(let i=0;i<at.count;i++)at.setZ(i,.665-.16*(hypot(at.getX(i),at.getY(i))/.78)**2.4)
   top.rotateX(-PI/2);top.computeVertexNormals();part(q,top,0xffffff,0,0,0,{map:pfft(),thin:true})
   part(q,new T.TorusGeometry(1.07,.06,8,34).rotateX(PI/2),0xd42a68,0,.27,0)
   part(q,rod(.3,.17,.62).rotateX(PI/2),0xd42a68,0,.26,1.32)
   part(q,new T.TorusGeometry(.29,.07,8,20),0xff8ab3,0,.26,1.62)
 })
 // It breathes.
 return Object.assign(p,{tick(t){const s=.06*sin(t*5);body.scale.set(1-s*.4,1+s,1-s*.4)}})
}

// ---- Wind-up mouse ----------------------------------------------------------------------
function windKey(parent){
 const k=group(parent)
 for(const s of [-1,1])part(k,new T.TorusGeometry(.17,.06,8,20),0xffc21f,s*.2,.42,0)
 part(k,rod(.06,.06,.4),0xffc21f,0,.18,0)
 return finish(k)
}
export function mouse(parent){
 const p=group(parent),body=group(p)
 copy(body,'mouse',q=>{
   const egg=part(q,ball(.62,26),0x8f7bff,0,.6,.12);egg.scale.set(.95,.9,1.35)
   const belly=part(q,ball(.5,20),0xd9d0ff,0,.42,-.3,{thin:true});belly.scale.set(.9,.75,1.2)
   for(const s of [-1,1]){
     const ear=part(q,rod(.36,.36,.12,24).rotateX(PI/2),0x8f7bff,s*.5,1.22,-.05);ear.rotation.y=-s*.25
     const pink=part(q,rod(.24,.24,.13,24).rotateX(PI/2),0xff9ac0,s*.5,1.22,-.075,{thin:true});pink.rotation.y=-s*.25
     part(q,rod(.24,.24,.16,18).rotateZ(PI/2),0x3b2f7a,s*.55,.22,.45);part(q,rod(.2,.2,.16,18).rotateZ(PI/2),0x3b2f7a,s*.5,.2,-.4)
     for(const a of [-.2,.12]){const w=part(q,rod(.012,.012,.6,5).rotateZ(PI/2),0x17111f,s*.42,.62+a*.4,-.82,{thin:true});w.rotation.z=s*a}
   }
   part(q,ball(.13,14),0xff5a8f,0,.66,-.8);eyes(q,.93,-.52,.2,.21)
   part(q,new T.BoxGeometry(.2,.17,.05),0xffffff,0,.4,-.74)
   part(q,new T.TubeGeometry(new T.CatmullRomCurve3([[0,.4,.9],[.12,.35,1.3],[-.1,.5,1.7],[.12,.75,1.95]].map(a=>new V(...a))),20,.06,7),0xff9ac0)
 })
 const key=windKey(body);key.position.set(0,1.05,.35)
 return Object.assign(p,{move(dt){
   const t=p.userData.t=(p.userData.t??0)+dt
   key.rotation.y-=dt*14
   body.rotation.y=.16*sin(t*21);body.rotation.z=.1*sin(t*27);body.position.y=.12*abs(sin(t*15))
 }})
}

// ---- Robot vacuum -------------------------------------------------------------------------
export function vacuum(parent){
 const p=group(parent),body=group(p)
 copy(body,'vacuum',q=>{
   part(q,new T.LatheGeometry([[0,.08],[1.1,.08],[1.28,.2],[1.32,.42],[1.22,.62],[.9,.74],[0,.78]].map(a=>new T.Vector2(...a)),40),0x25c9c0)
   part(q,new T.TorusGeometry(1.3,.09,10,44).rotateX(PI/2),0x12414f,0,.34,0)
   part(q,rod(.5,.56,.12,30),0x12414f,0,.8,.35)
   // A mouth full of teeth.
   const jaw=part(q,new T.SphereGeometry(.62,24,14),0x3a0c22,0,.3,-.92);jaw.scale.set(1.15,.42,.7)
   for(let i=0;i<5;i++)for(const s of [1,-1]){const t=part(q,new T.ConeGeometry(.1,.22,8),0xffffff,(i-2)*.24,.3+s*.16,-1.3+.05*(i-2)**2,{thin:true,glow:.4});if(s>0)t.rotation.z=PI}
   eyes(q,.98,-.55,.27,.3,.5,0x12414f)
 })
 const lamp=part(body,ball(.17,16),0xff3a2a,0,.98,.35,{glow:.9})
 return Object.assign(p,{move(dt,speed,holding){
   const t=p.userData.t=(p.userData.t??0)+dt
   body.rotation.y=holding?body.rotation.y+dt*14:.14*sin(t*9);body.position.y=.08*abs(sin(t*18));body.rotation.x=holding?0:-.07
   lamp.scale.setScalar(1+.35*max(0,sin(t*13)))
 }})
}

// ---- Rubber band ----------------------------------------------------------------------------
export function band(parent){
 const p=group(parent),spin=group(p,0,.45,0)
 copy(spin,'band',q=>part(q,new T.TorusGeometry(.72,.16,10,34).rotateX(PI/2),0x3dff6e,0,0,0,{glow:.45}))
 return Object.assign(p,{move(dt){const t=p.userData.t=(p.userData.t??0)+dt;spin.rotation.y+=dt*15;spin.rotation.z=.3*sin(t*9);spin.scale.set(1+.22*sin(t*24),1,1-.22*sin(t*24))}})
}

// ---- Things for the button, and what a driver wears ----------------------------------------
const bolt=(size=1)=>{
 const s=new T.Shape([[.08,.62],[-.34,-.08],[-.05,-.08],[-.14,-.62],[.34,.14],[.04,.14],[.24,.62]].map(([x,y])=>new T.Vector2(x*size,y*size)))
 return new T.ExtrudeGeometry(s,{depth:.08*size,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1})
}
export const lipo=parent=>copy(parent,'lipo',p=>{
 part(p,new RoundedBoxGeometry(1.5,.72,.76,3,.14),0xff7a1a,0,.4,0)
 part(p,new RoundedBoxGeometry(.34,.76,.8,3,.12),0x2b2140,.56,.4,0)
 for(const s of [-1,1]){const b=part(p,bolt(.5),0xffe94a,-.22,.4,s*.42,{glow:.5,thin:true});if(s<0)b.rotation.y=PI}
 for(const [z,c] of [[.2,0xff3030],[-.2,0x2b2140]])part(p,new T.TubeGeometry(new T.CatmullRomCurve3([[.7,.5,z],[1,.6,z],[1.1,.95,z*.6]].map(a=>new V(...a))),14,.08,8),c)
 part(p,new RoundedBoxGeometry(.3,.26,.46,2,.06),0xffe94a,1.1,1.05,0)
})
const flameLabel=once(()=>texture(512,256,(c,w,h)=>{
 c.fillStyle='#ff2f3a';c.fillRect(0,0,w,h)
 for(const [color,k] of [['#ff9a1f',1],['#ffe34a',.62]]){c.fillStyle=color;c.beginPath();c.moveTo(0,h);for(let i=0;i<=16;i++)c.quadraticCurveTo((i-.5)*w/16,h-(i%2?120:60)*k-20,i*w/16,h-(i%2?20:110)*k);c.lineTo(w,h);c.fill()}
 c.font='92px B';c.textAlign='center';c.lineJoin='round'
 for(const x of [w*.25,w*.75]){c.strokeStyle='#5a0a14';c.lineWidth=18;c.strokeText('NITRO',x,112);c.fillStyle='#fff';c.fillText('NITRO',x,112)}
}))
const nitro=parent=>copy(parent,'nitro',p=>{
 part(p,rod(.5,.5,1.2,30),0xffffff,0,.68,0,{map:flameLabel()})
 part(p,new T.SphereGeometry(.5,28,10,0,2*PI,0,PI/2),0xe8e8f0,0,1.28,0).scale.y=.55
 part(p,new T.TorusGeometry(.49,.07,8,30).rotateX(PI/2),0xe8e8f0,0,.1,0);part(p,rod(.15,.15,.3),0x2b2140,0,1.65,0);part(p,rod(.24,.24,.14),0xffe34a,0,1.82,0)
})
const zapper=parent=>copy(parent,'zapper',p=>{
 const b=part(p,ball(.42,24),0x7a3cff,0,.95,.15);b.scale.set(.85,.85,1.35)
 for(const [z,r] of [[-.45,.34],[-.68,.28],[-.88,.22]])part(p,new T.TorusGeometry(r,.075,9,24),0x36f0ff,0,.95,z,{glow:.6})
 part(p,rod(.1,.16,.9).rotateX(PI/2),0xeeeeff,0,.95,-.65);part(p,ball(.18,16),0xff3d7f,0,.95,-1.15,{glow:.7})
 const grip=part(p,new RoundedBoxGeometry(.26,.75,.32,3,.1),0xffc21f,0,.42,.42);grip.rotation.x=-.3
 const fin=part(p,new RoundedBoxGeometry(.1,.42,.5,2,.05),0xffc21f,0,1.38,.4);fin.rotation.x=.5
})
const bubble=parent=>{const p=group(parent);const s=mesh(p,new T.SphereGeometry(.8,40,28),film(),0,.8,0);s.castShadow=false;return p}
export const magnet=parent=>copy(parent,'magnet',p=>{
 const R=.5,arc=new T.TorusGeometry(R,.21,12,26,PI)
 part(p,arc,0xff2f3a,0,.95,0)
 for(const x of [-R,R]){part(p,rod(.21,.21,.4,20),0xff2f3a,x,.75,0);part(p,rod(.215,.215,.3,20),0xf4f4ff,x,.4,0)}
 for(const s of [-1,1]){const b=part(p,bolt(.34),0xffe94a,s*1,.42,0,{glow:.6});b.rotation.z=-s*.5}
})
const monster=parent=>copy(parent,'monster',p=>{
 const q=group(p,0,.95,0)
 part(q,new T.TorusGeometry(.6,.34,14,34),0x2b2736,0,0,0,{glow:.1})
 for(let i=0;i<14;i++){const a=i/14*2*PI,k=part(q,new RoundedBoxGeometry(.24,.2,.72,2,.06),0x3c3650,.92*cos(a),.92*sin(a),0,{glow:.1});k.rotation.z=a+PI/2}
 part(q,rod(.36,.36,.4,24).rotateX(PI/2),0xffc21f);part(q,rod(.14,.14,.5,14).rotateX(PI/2),0xff2f3a)
 q.rotation.y=.45
})
const stripes=once(()=>{const t=texture(256,128,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#2a6bff';for(let i=-2;i<6;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64+32,0);c.lineTo(i*64+96,h);c.lineTo(i*64+64,h);c.fill()}});return t})
// Points forward, -z, and is about three units long.
export const rocket=parent=>copy(parent,'rocket',p=>{
 part(p,rod(.36,.36,1.7,28).rotateX(PI/2),0xffffff,0,.5,.1,{map:stripes()})
 part(p,new T.ConeGeometry(.46,.85,28).rotateX(-PI/2),0xff2f3a,0,.5,-1.15)
 part(p,new T.TorusGeometry(.38,.08,8,28),0xffc21f,0,.5,.92);part(p,rod(.22,.3,.24).rotateX(PI/2),0x2b2140,0,.5,1.05)
 for(let i=0;i<3;i++){const a=i*2.094+PI/2,f=part(p,new RoundedBoxGeometry(.5,.07,.55,2,.03),0xffc21f,.52*cos(a),.5+.52*sin(a),.72);f.rotation.z=a}
 eyes(p,.72,-.62,.15,.17)
})
const horn=parent=>copy(parent,'horn',p=>{
 part(p,rod(.36,.36,.95,26),0x2a8bff,0,.5,.25);part(p,new T.TorusGeometry(.35,.06,8,26).rotateX(PI/2),0xffffff,0,.05,.25)
 part(p,rod(.16,.2,.24),0xffffff,0,1.08,.25)
 const bell=[[.12,-.5],[.14,-.1],[.22,.25],[.4,.5],[.6,.6]].map(a=>new T.Vector2(...a))
 part(p,new T.LatheGeometry(bell,28).rotateX(-PI/2),0xff2f3a,0,1.25,-.25,{side:T.DoubleSide})
 part(p,ball(.2,16),0xffc21f,0,1.25,.3)
})

// ---- The bubble -------------------------------------------------------------------------------
const film=once(()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},
 vertexShader:'varying vec3 vn,ve,vp;uniform float time;void main(){vec3 p=position;p+=normal*.03*sin(p.y*5.+time*5.)*(1.+sin(p.x*4.+time*3.));vp=p;vec4 q=modelViewMatrix*vec4(p,1.);vn=normalMatrix*normal;ve=q.xyz;gl_Position=projectionMatrix*q;}',
 fragmentShader:'varying vec3 vn,ve,vp;uniform float time;void main(){vec3 n=normalize(vn),e=normalize(-ve);float f=1.-abs(dot(n,e));vec3 c=.55+.45*cos(6.28*(f*1.3+vp.y*.18+time*.12+vec3(0.,.33,.67)));float s=pow(max(0.,dot(reflect(-e,n),normalize(vec3(-.45,.8,.5)))),60.);float a=.07+.75*pow(f,2.2)+s;gl_FragColor=vec4(mix(c,vec3(1.),s),min(1.,a));}'}))
export function shell(parent,{long,wide,low,high}){
 const p=group(parent),o=mesh(p,new T.SphereGeometry(1,36,24),film(),0,(low+high)/2,0)
 o.scale.set(max(wide*1.5,1.1),max((high-low)*.8,.95),long*1.22);o.castShadow=o.receiveShadow=false;o.renderOrder=6
 return p
}
export const breathe=t=>{film().uniforms.time.value=t}

// ---- Boost flame --------------------------------------------------------------------------------
// A cartoon flame: a white heart in a bright body, flickering in steps.
const tongue=once(()=>new T.LatheGeometry([[0,0],[.7,.12],[1,.36],[.82,.6],[.45,.82],[0,1]].map(a=>new T.Vector2(...a)),14).rotateX(PI/2))
export function jet(parent){
 const p=group(parent),make=(color,k,order)=>{const o=mesh(p,tongue(),new T.MeshBasicMaterial({color,transparent:true,opacity:.94,depthWrite:false,toneMapped:false}));o.scale.set(.2*k,.2*k,k);o.castShadow=o.receiveShadow=false;o.renderOrder=order;return o}
 const outer=make(0xff6a1a,1,4),inner=make(0xfff2a8,.6,5)
 return Object.assign(p,{burn(t,size,color){const f=1+.22*sin(t*61)+.13*sin(t*97+1);outer.scale.z=size*f;inner.scale.z=size*.55*(2-f);outer.scale.x=outer.scale.y=.24*sqrt(size);inner.scale.x=inner.scale.y=.13*sqrt(size);outer.material.color.setHex(color)}})
}
// The picture of each item on the button, and what a driver holds.
export const pictures={lipo,nitro,mouse,band,zapper,vacuum,peel,marbles,cushion,wrap:bubble,magnet,monster,rocket,horn}
