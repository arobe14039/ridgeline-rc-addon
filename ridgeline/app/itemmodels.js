// What the race items look like. The parcel, mouse, fuel can, radio, tire and
// tape are real 3D scans (tools/build-item-scans.mjs). The rest is built to the
// size and materials of the real thing, against a car three units long.
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {texture,mat,group,mesh,bake} from './vehicle.js'
import {scanSet,gather} from './scans.js'
const {PI,sin,cos,min,max,abs,hypot,sqrt}=Math,V=T.Vector3
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const once=make=>{let made;return ()=>made??=make()}
let set=null
const scans=()=>set??=scanSet('items')
const shapes=new Map()
// A scan as a mesh that fills in when the file arrives. `pose` is a matrix.
function scan(parent,id,pose=null,tint=null){
 const m=mesh(parent,new T.BufferGeometry(),scans().material)
 m.visible=false
 const key=id+(pose?pose.elements.join():'')+(tint?.getHexString()??'')
 if(!shapes.has(key))shapes.set(key,scans().ready.then(list=>gather(list,[{id,matrix:pose??new T.Matrix4(),tint}])))
 m.userData.ready=shapes.get(key).then(g=>{m.geometry=g;m.visible=true}).catch(e=>console.error('Item scans unavailable',e))
 return m
}
export const scansReady=()=>scans().ready
// A strip of quads through rows of points, with texture positions.
function sheet(rows,uvs){
 const n=rows[0].length,g=new T.BufferGeometry(),index=[]
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs.flat(2),2))
 for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<n;i++){const a=j*n+i;index.push(a,a+1,a+n,a+1,a+n+1,a+n)}
 g.setIndex(index);g.computeVertexNormals()
 return g
}

// ---- The parcel ---------------------------------------------------------------------
const label=once(()=>texture(512,512,(c,w,h)=>{
 const rand=seeded(41)
 c.fillStyle='#efece3';c.beginPath();c.roundRect(14,14,w-28,h-28,16);c.fill()
 c.strokeStyle='#22252a';c.lineWidth=5;c.strokeRect(34,34,w-68,h-68)
 c.fillStyle='#e8601c';c.textAlign='center';c.font='330px B';c.fillText('?',246,356)
 c.fillStyle='#22252a'
 c.font='700 24px A';c.textAlign='left';c.fillText('RIDGELINE HOBBY',52,74);c.textAlign='right';c.fillText('RC PARTS',w-52,74)
 c.fillRect(34,88,w-68,4);c.fillRect(34,388,w-68,4)
 for(let x=54;x<330;){const t=2+(rand()*4|0);c.fillRect(x,406,t,56);x+=t+2+(rand()*5|0)}
 c.font='700 17px A';c.fillText('HANDLE WITH',w-52,430);c.fillText('THROTTLE',w-52,454)
 // Scuffs from the post.
 for(let i=0;i<80;i++){c.fillStyle=`rgba(90,70,50,${.03+rand()*.1})`;c.fillRect(20+rand()*(w-50),20+rand()*(h-50),rand()*30,1+rand()*2)}
}))
// Geometry and material for the rows of boxes, which are drawn as instances.
export function parcel(){
 const sticker=new T.MeshStandardMaterial({map:label(),roughness:.62,transparent:true,polygonOffset:true,polygonOffsetFactor:-2})
 // Shipping label on both long sides and on top.
 const side=.66,parts=[
   new T.PlaneGeometry(side,side).rotateY(PI/2).translate(.516,.44,0),
   new T.PlaneGeometry(side,side).rotateY(-PI/2).translate(-.516,.44,0),
   new T.PlaneGeometry(side,side).translate(0,.44,.692),
   new T.PlaneGeometry(side,side).rotateY(PI).translate(0,.44,-.692)]
 return {material:scans().material,ready:scans().ready.then(list=>gather(list,[{id:'parcel',matrix:new T.Matrix4()}])),sticker,labels:mergeGeometries(parts)}
}

// ---- Banana peel ----------------------------------------------------------------------
const pith=once(()=>texture(128,256,(c,w,h)=>{
 const rand=seeded(77)
 c.fillStyle='#efe2b4';c.fillRect(0,0,w,h)
 for(let i=0;i<260;i++){c.fillStyle=rand()<.5?`rgba(196,170,104,${.06+rand()*.16})`:`rgba(255,250,226,${.1+rand()*.25})`;c.fillRect(rand()*w,rand()*h,1+rand()*2,20+rand()*90)}
 for(let i=0;i<26;i++){c.fillStyle=`rgba(120,82,34,${.05+rand()*.14})`;c.beginPath();c.ellipse(rand()*w,rand()*h,2+rand()*9,3+rand()*16,0,0,7);c.fill()}
}))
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
         // The banana scan: a strip of skin from the stalk down.
         uv.push(list===skin?[.75+(.52+s*.10)*.25,.5+(.62+t*.36)*.5]:[i/COLS,t])
       }
       rows.push(row);uvs.push(uv)
     }
     list.push(sheet(rows,uvs))
   }
 }
 const stalk=new T.CylinderGeometry(.05,.075,.26,9,3),p=stalk.attributes.position,uv=stalk.attributes.uv
 for(let i=0;i<p.count;i++){const y=p.getY(i)+.13;p.setX(i,p.getX(i)+y*y*.9);uv.setXY(i,.75+(.49+uv.getX(i)*.06)*.25,.5+(.62-y*.2)*.5)}
 stalk.translate(0,.44,0);stalk.computeVertexNormals()
 const outer=mergeGeometries([...skin,stalk.toNonIndexed()].map(g=>g.index?g.toNonIndexed():g))
 outer.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(outer.attributes.position.count*3).fill(1),3))
 return [outer,mergeGeometries(inside.map(g=>g.toNonIndexed()))]
})
const pulp=once(()=>new T.MeshStandardMaterial({map:pith(),roughness:.7,side:T.DoubleSide}))
const rind=once(()=>{const m=scans().material.clone();m.side=T.DoubleSide;m.metalness=0;m.roughness=.9;return m})
export function peel(parent){
 const p=group(parent),[outer,inner]=peelShape()
 mesh(p,outer,rind());mesh(p,inner,pulp())
 return p
}

// ---- Glass marbles --------------------------------------------------------------------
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
const vanes=[0xf4a51c,0x1f66d6,0xd62a22,0x1f9a4a,0xf2ede0,0x8c3fc2,0x17a7b8].map(c=>new T.Color(c))
const pile=once(()=>{
 const rand=seeded(5),spots=[],parts=[]
 for(let tries=0;tries<900&&spots.length<30;tries++){
   const r=.115+rand()*.05,far=1.75*sqrt(rand()),a=rand()*7,x=far*cos(a),z=far*sin(a)
   if(spots.some(s=>hypot(s[0]-x,s[1]-z)<s[2]+r+.01))continue
   spots.push([x,z,r])
   const g=new T.SphereGeometry(r,16,11).translate(x,r,z),n=g.attributes.position.count,c=vanes[spots.length%vanes.length]
   g.setAttribute('ball',new T.Float32BufferAttribute(Array.from({length:n},()=>[x,r,z,r]).flat(),4))
   g.setAttribute('vane',new T.Float32BufferAttribute(Array.from({length:n},()=>[c.r,c.g,c.b]).flat(),3))
   parts.push(g)
 }
 return mergeGeometries(parts)
})
export function marbles(parent){
 const p=group(parent),g=pile().clone(),flat=pile().attributes.position,o=mesh(p,g,glass())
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

// ---- Sticky tape ----------------------------------------------------------------------
const silver=new T.Color(.5,.53,.57)
const weave=once(()=>texture(512,96,(c,w,h)=>{
 const rand=seeded(29)
 c.fillStyle='#8d949b';c.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=3){c.fillStyle=y%6?'#7d848c':'#a7aeb5';c.globalAlpha=.55;c.fillRect(0,y,w,1)}
 for(let x=0;x<w;x+=4){c.fillStyle='#5f666e';c.globalAlpha=.32;c.fillRect(x,0,1,h)}
 for(let i=0;i<150;i++){c.globalAlpha=.03+rand()*.13;c.fillStyle='#3c4046';c.beginPath();c.ellipse(rand()*w,rand()*h,3+rand()*20,1+rand()*6,rand()*3,0,7);c.fill()}
 c.globalAlpha=1
}))
const sticky=once(()=>new T.MeshStandardMaterial({map:Object.assign(weave(),{wrapS:T.RepeatWrapping}),roughness:.34,metalness:.35,side:T.DoubleSide}))
// `ground(u,v)` is the height under a point beside the middle, so that the
// strip lies on the road. The roll it came from rests at one end.
export function strip(parent,ground=()=>0){
 const p=group(parent),rand=seeded(63),rows=[],uvs=[],N=30,LONG=4.4,WIDE=.94
 for(let j=0;j<=N;j++){
   const u=(j/N-.5)*LONG,row=[],uv=[],wave=.012+rand()*.022,end=max(0,1-j/2.2)
   for(let i=0;i<=5;i++){
     const v=(i/5-.5)*WIDE
     row.push([u+(j?0:.03*sin(i*4)),ground(u,v)+.045+wave*(1+sin(i*1.6+j))+end*end*.16,v]);uv.push([j/N*4,i/5])
   }
   rows.push(row);uvs.push(uv)
 }
 const flat=mesh(p,sheet(rows,uvs),sticky());flat.castShadow=false
 scan(p,'tape',new T.Matrix4().compose(new V(0,0,0),new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0)),new V(1.12,1.65,1.12)),silver).position.set(LONG/2+.1,ground(LONG/2,0)+.56,-WIDE/2+.02)
 return p
}
export function roll(parent){return scan(group(parent),'tape',null,silver).parent}

// ---- Wind-up mouse ----------------------------------------------------------------------
const brass=once(()=>mat(0xc99a45,.92,.3))
function windKey(parent){
 const k=group(parent),flat=new T.Shape()
 // Two loops, as stamped from sheet brass.
 flat.absarc(.17,0,.17,0,2*PI);const other=new T.Shape();other.absarc(-.17,0,.17,0,2*PI)
 for(const [s,x] of [[flat,.17],[other,-.17]]){const hole=new T.Path();hole.absarc(x,0,.085,0,2*PI,true);s.holes.push(hole)}
 const g=new T.ExtrudeGeometry([flat,other],{depth:.045,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:18}).translate(0,0,-.022)
 mesh(k,g,brass(),0,.33,0)
 mesh(k,new T.CylinderGeometry(.04,.04,.36,12),brass(),0,.12,0)
 mesh(k,new T.CylinderGeometry(.075,.075,.05,14),brass(),0,.2,0)
 return bake(k)
}
export function mouse(parent){
 const p=group(parent),body=group(p)
 scan(body,'mouse')
 const collar=mesh(body,new T.CylinderGeometry(.1,.12,.05,16),brass(),0,.58,-.42);collar.rotation.x=.1
 const key=windKey(body);key.position.set(0,.56,-.42)
 return Object.assign(p,{move(dt,speed){
   p.userData.t=(p.userData.t??0)+dt
   const t=p.userData.t
   key.rotation.y-=dt*9
   body.rotation.y=.09*sin(t*21);body.rotation.z=.05*sin(t*27);body.position.y=.035*abs(sin(t*24))
 }})
}

// ---- Robot vacuum -------------------------------------------------------------------------
const lid=once(()=>texture(1024,1024,(c,w)=>{
 const rand=seeded(8),m=w/2
 c.fillStyle='#1d1f23';c.fillRect(0,0,w,w)
 // Brushed ring and a seam around the dust bin.
 for(let i=0;i<900;i++){const a=rand()*7;c.strokeStyle=`rgba(255,255,255,${rand()*.035})`;c.beginPath();c.arc(m,m,rand()*500,a,a+.5+rand());c.stroke()}
 c.strokeStyle='#090a0c';c.lineWidth=7;c.beginPath();c.arc(m,m,392,0,7);c.stroke()
 c.strokeStyle='#4b5058';c.lineWidth=2;c.beginPath();c.arc(m,m,397,0,7);c.stroke()
 c.strokeStyle='#090a0c';c.lineWidth=5;c.beginPath();c.moveTo(m-340,m+196);c.lineTo(m+340,m+196);c.stroke()
 // Buttons.
 for(const [x,r] of [[-96,26],[0,40],[96,26]]){
   c.strokeStyle='#71777f';c.lineWidth=3;c.beginPath();c.arc(m+x,m-300,r,0,7);c.stroke()
 }
 c.strokeStyle='#cfe9ff';c.lineWidth=5;c.beginPath();c.arc(m,m-300,17,-PI*.32,PI*1.32);c.moveTo(m,m-324);c.lineTo(m,m-302);c.stroke()
 c.fillStyle='#8b929b';c.font='700 30px A';c.textAlign='center';c.fillText('DUSTY 3000',m,m+276)
 // Dust and hairline scratches from under the sofa.
 for(let i=0;i<700;i++){c.fillStyle=`rgba(200,195,185,${rand()*.14})`;const a=rand()*7,r=500*sqrt(rand());c.fillRect(m+r*cos(a),m+r*sin(a),1+rand()*3,1+rand()*2)}
 for(let i=0;i<34;i++){c.strokeStyle=`rgba(255,255,255,${.03+rand()*.09})`;c.lineWidth=1;const x=rand()*w,y=rand()*w;c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*90-45,y+rand()*90-45);c.stroke()}
}))
export function vacuum(parent){
 const p=group(parent),body=group(p),R=1.16
 const shell=mat(0x24272c,.2,.36),bumper=mat(0x0e0f12,.05,.62),dark=mat(0x050607,.3,.2),chrome=mat(0xb9bec4,.9,.24)
 const still=group(body)
 const wall=[[R-.1,.09],[R-.03,.13],[R,.2],[R,.46],[R-.025,.52],[R-.08,.55]].map(q=>new T.Vector2(...q))
 mesh(still,new T.LatheGeometry(wall,72),shell)
 mesh(still,new T.CylinderGeometry(R-.12,R-.12,.03,48),bumper,0,.1,0)
 // The front half is a sprung bumper with a dark sensor window.
 mesh(still,new T.LatheGeometry([[R+.012,.17],[R+.045,.2],[R+.045,.43],[R+.012,.47]].map(q=>new T.Vector2(...q)),48,PI/2,PI),bumper)
 mesh(still,new T.LatheGeometry([[R+.05,.27],[R+.052,.37]].map(q=>new T.Vector2(...q)),30,PI*.72,PI*.56),dark)
 const top=new T.CircleGeometry(R-.078,72).rotateX(-PI/2)
 mesh(still,top,new T.MeshStandardMaterial({map:lid(),roughness:.52,metalness:.05,envMapIntensity:.7}),0,.551,0)
 mesh(still,new T.TorusGeometry(R-.075,.011,6,72).rotateX(PI/2),chrome,0,.55,0)
 // Laser turret.
 mesh(still,new T.CylinderGeometry(.3,.32,.13,40),shell,0,.615,.12)
 mesh(still,new T.CylinderGeometry(.245,.245,.09,32),dark,0,.63,.12)
 mesh(still,new T.CylinderGeometry(.3,.3,.03,40),shell,0,.7,.12)
 for(let i=0;i<3;i++){const a=i*2.094+.5;mesh(still,new T.BoxGeometry(.05,.12,.03),shell,.27*cos(a),.63,.12+.27*sin(a))}
 for(const x of [-.62,.62]){const w=mesh(still,new T.CylinderGeometry(.2,.2,.13,24),bumper,x,.2,.05);w.rotation.z=PI/2}
 bake(still)
 const glow=new T.MeshBasicMaterial({color:0x8fd6ff}),led=mesh(body,new T.RingGeometry(.085,.1,28).rotateX(-PI/2),glow,0,.5565,-.63);led.castShadow=false
 // Side brush: three tufts that sweep dirt under the bumper.
 const brush=group(body,.78,.07,-.74),bristle=mat(0xe8e8e4,0,.8)
 for(let i=0;i<3;i++)for(let j=0;j<7;j++){const b=mesh(brush,new T.CylinderGeometry(.006,.006,.52,4),bristle);b.rotation.set(0,0,PI/2-.1);b.position.x=.27;const arm=group(brush);arm.add(b);arm.rotation.y=i*2.094+j*.045}
 bake(brush)
 return Object.assign(p,{move(dt,speed,holding){
   const t=p.userData.t=(p.userData.t??0)+dt
   brush.rotation.y+=dt*17
   body.rotation.y=holding?body.rotation.y+dt*7:.05*sin(t*5)
   glow.color.setHex(holding?0xff5a3c:sin(t*9)>0?0x8fd6ff:0x2f5f7c)
 }})
}

// ---- Rubber band ----------------------------------------------------------------------------
const loopShape=once(()=>{
 const N=96,rows=[],uvs=[]
 for(let j=0;j<=N;j++){
   const a=j/N*2*PI,r=1+.05*sin(a*3),x=.92*r*cos(a),z=.5*r*sin(a)*(1+.12*cos(a)),y=.05*sin(a*2),twist=.5*sin(a*2)
   const n=[cos(a)*.5,sin(a)*.92],l=hypot(...n),nx=n[0]/l,nz=n[1]/l
   // A flat ribbon, thicker than paper: four corners round its section.
   rows.push([[-.022,-.085],[.022,-.085],[.022,.085],[-.022,.085],[-.022,-.085]].map(([u,v])=>{const U=u*cos(twist)-v*sin(twist),W=u*sin(twist)+v*cos(twist);return [x+U*nx,y+W,z+U*nz]}))
   uvs.push([0,1,2,3,4].map(i=>[j/N*6,i/4]))
 }
 const g=sheet(rows,uvs).toNonIndexed();g.computeVertexNormals();return g
})
const latex=once(()=>new T.MeshStandardMaterial({color:0xc9985c,roughness:.55,side:T.DoubleSide,emissive:0x3a1f08,emissiveIntensity:.35}))
export function band(parent){
 const p=group(parent),spin=group(p,0,.32,0)
 mesh(spin,loopShape(),latex())
 return Object.assign(p,{move(dt){spin.rotation.y+=dt*15;const t=p.userData.t=(p.userData.t??0)+dt;spin.rotation.z=.18*sin(t*9);spin.scale.x=1+.12*sin(t*26);spin.scale.z=1-.12*sin(t*26)}})
}

// ---- Battery pack ---------------------------------------------------------------------------
const wrapper=once(()=>texture(1024,320,(c,w,h)=>{
 const rand=seeded(3),g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#26292e');g.addColorStop(1,'#111316');c.fillStyle=g;c.fillRect(0,0,w,h)
 c.fillStyle='#e8601c';c.beginPath();c.moveTo(0,0);c.lineTo(310,0);c.lineTo(230,h);c.lineTo(0,h);c.fill()
 c.fillStyle='#f3efe4';c.beginPath();c.moveTo(322,0);c.lineTo(340,0);c.lineTo(260,h);c.lineTo(242,h);c.fill()
 c.font='150px B';c.fillStyle='#14161a';c.fillText('3S',58,196)
 c.fillStyle='#fff';c.font='118px B';c.fillText('FRESH PACK',360,140)
 c.font='700 46px A';c.fillStyle='#ffb27d';c.fillText('5200 mAh   11.1 V   60C',362,208)
 c.font='700 24px A';c.fillStyle='#aab2bc';c.fillText('LiPo. Balance charge only. Never puncture.',364,262)
 for(let i=0;i<70;i++){c.strokeStyle=`rgba(255,255,255,${.02+rand()*.06})`;const x=rand()*w,y=rand()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*70-35,y+rand()*20-10);c.stroke()}
}))
function wire(p,color,points,r=.045){
 mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new V(...q))),28,r,9),mat(color,0,.44))
}
export function lipo(parent){
 const p=group(parent),L=1.5,H=.44,D=.52
 const g=new RoundedBoxGeometry(L,H,D,4,.055),pos=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal
 // The shrink wrap runs over the top and both sides.
 for(let i=0;i<pos.count;i++){const top=abs(n.getY(i))>.7;const way=n.getZ(i)>.7?1:-1;uv.setXY(i,pos.getX(i)/L*way+.5,(top?pos.getZ(i)/D:pos.getY(i)/H)*.98+.5)}
 mesh(p,g,new T.MeshStandardMaterial({map:wrapper(),roughness:.24,metalness:.05}),0,H/2,0)
 mesh(p,new RoundedBoxGeometry(.03,H*.8,D*.82,2,.012),mat(0x2f3338,0,.8),L/2,H/2,0)
 wire(p,0xb81414,[[L/2-.02,.27,.1],[L/2+.2,.3,.12],[L/2+.42,.42,.02],[L/2+.5,.44,-.18]])
 wire(p,0x141416,[[L/2-.02,.27,-.06],[L/2+.18,.24,-.08],[L/2+.36,.36,-.1],[L/2+.42,.4,-.2]])
 // Yellow nylon plug with two gold bullets.
 const plug=group(p,L/2+.46,.42,-.3);mesh(plug,new RoundedBoxGeometry(.25,.13,.24,2,.03),mat(0xf0b41c,0,.45))
 for(const x of [-.06,.06]){const b=mesh(plug,new T.CylinderGeometry(.034,.034,.09,12),mat(0xd7aa4c,.95,.2),x,0,-.14);b.rotation.x=PI/2}
 for(const [i,c] of [0xb81414,0xe0e0dc,0xe0e0dc,0x141416].entries())wire(p,c,[[L/2-.02,.36,.12+i*.026],[L/2+.12,.42,.18+i*.028],[L/2+.2,.3,.33+i*.026],[L/2+.17,.13,.4+i*.026]],.012)
 mesh(p,new T.BoxGeometry(.1,.07,.15),mat(0xeeeee8,0,.5),L/2+.16,.09,.44)
 return p
}

// ---- Horseshoe magnet -------------------------------------------------------------------------
const enamel=once(()=>texture(512,128,(c,w,h)=>{
 const rand=seeded(17)
 c.fillStyle='#b3171a';c.fillRect(0,0,w,h)
 for(let i=0;i<500;i++){c.fillStyle=rand()<.5?`rgba(60,4,6,${rand()*.18})`:`rgba(255,120,100,${rand()*.09})`;c.fillRect(rand()*w,rand()*h,2+rand()*26,1+rand()*3)}
 // Chipped down to steel along the edges.
 for(let i=0;i<120;i++){const y=rand()<.5?rand()*7:h-rand()*7;c.fillStyle=`rgba(150,150,152,${.3+rand()*.6})`;c.beginPath();c.ellipse(rand()*w,y,2+rand()*9,1+rand()*3,0,0,7);c.fill()}
}))
export function magnet(parent){
 const p=group(parent),R=.42,W=.15,arc=[],uvs=[]
 const section=[[-W,-.14],[W,-.14],[W,.14],[-W,.14],[-W,-.14]],round=.03
 const ring=(a,down)=>section.map(([u,v],i)=>[(R+u)*cos(a),(R+u)*sin(a)-down,v])
 const path=[[0,.62],[0,.34],[0,0],...Array.from({length:24},(_,i)=>[(i+1)/24*PI,0]),[PI,.34],[PI,.62]]
 const flat=(list)=>{const g=sheet(list.map(([a,d])=>ring(a,d)),list.map((_,j)=>section.map((_,i)=>[j/list.length*2,i/4]))).toNonIndexed();g.computeVertexNormals();return g}
 mesh(p,flat(path.slice(1,-1)),new T.MeshStandardMaterial({map:enamel(),roughness:.34,metalness:.2,side:T.DoubleSide}))
 const steel=new T.MeshStandardMaterial({color:0xc9ccd0,roughness:.27,metalness:.95,side:T.DoubleSide})
 for(const x of [-R,R])mesh(p,new RoundedBoxGeometry(2*W+.004,.29,.284,3,round),steel,x,-.48,0)
 for(const c of p.children)c.position.y+=.64
 return p
}

// ---- Bubble wrap ------------------------------------------------------------------------------
// Rows of air cells as relief, with light caught on their rims.
const cells=once(()=>{
 const W=128,H=222,normal=new Uint8Array(W*H*4),look=new Uint8Array(W*H*4),s=W/2,r=s*.43
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let best=9,dx=0,dy=0
   for(let j=-1;j<4;j++)for(let i=-1;i<4;i++){const cx=(i+(j&1)*.5)*s+s/4,cy=j*H/4+H/8,d=hypot(x-cx,y-cy)/r;if(d<best){best=d;dx=(x-cx)/r;dy=(y-cy)/r}}
   const k=best<1?best**3*1.5:0,z=1/sqrt(1+(dx*k)**2+(dy*k)**2),at=(y*W+x)*4,rim=best<1?best**5:0
   normal.set([128+127*dx*k*z,128+127*dy*k*z,128+127*z,255],at)
   look.set([255,255,255,best<1?60+150*rim:46],at)
 }
 return [normal,look].map((data,i)=>{const t=new T.DataTexture(data,W,H);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(i)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t})
})
const film=once(()=>new T.MeshStandardMaterial({color:0xe9f3f7,map:cells()[1],normalMap:cells()[0],normalScale:new T.Vector2(1.5,1.5),transparent:true,depthWrite:false,roughness:.13,metalness:.05,envMapIntensity:1.7}))
const parcelTape=once(()=>new T.MeshStandardMaterial({color:0xb98b4d,roughness:.3,transparent:true,opacity:.86,side:T.DoubleSide}))
// Lay the picture on from the side that a face looks to.
function cover(g,scale=2.8){
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 for(let i=0;i<p.count;i++){const [a,b,c]=[n.getX(i),n.getY(i),n.getZ(i)].map(abs);uv.setXY(i,(a>b&&a>c?p.getZ(i):p.getX(i))*scale,(b>=a&&b>=c?p.getZ(i):p.getY(i))*scale/1.734)}
 return g
}
// Wrapped round a car of this size, with parcel tape over the top.
export function shell(parent,{long,wide,low,high}){
 const p=group(parent),size=[wide*2,high-low,long*2],g=new RoundedBoxGeometry(...size,7,min(.3,(high-low)*.36)),at=g.attributes.position,q=new V()
 for(let i=0;i<at.count;i++){
   q.fromBufferAttribute(at,i)
   const k=1+.022*sin(q.x*5.1+q.z*3.3)+.02*sin(q.y*7+q.z*4.7)
   // The roof line narrows towards both ends, as it does over a cabin.
   const top=max(0,q.y/size[1]+.5),ends=1-.34*top*min(1,abs(q.z)/long)**2
   at.setXYZ(i,q.x*k*(1-.1*top),(q.y+size[1]/2)*ends-size[1]/2,q.z*k)
 }
 g.computeVertexNormals();cover(g)
 const skin=mesh(p,g,film(),0,(high+low)/2,0);skin.castShadow=false;skin.renderOrder=3
 for(const z of [-.42,.4]){
   const H=size[1]/2*(1-.34*(abs(z)*long/long)**2),row=[],uvs=[]
   for(let i=0;i<=40;i++){const a=i/40*2*PI,c=cos(a),s=sin(a),k=1/((abs(c)**5+abs(s)**5)**.2),x=wide*k*c*1.03*(1-.1*max(0,s)),y=(size[1]/2+.02)*k*s*(s>0?H/(size[1]/2):1);row.push([-.1,.1].map(w=>[x,y,z*long+w]));uvs.push([[i,0],[i,1]])}
   const belt=mesh(p,sheet(row,uvs),parcelTape(),0,(high+low)/2,0);belt.castShadow=false;belt.renderOrder=4
 }
 return p
}
// A roll of it, for the picture on the button.
export function wrapRoll(parent){
 const p=group(parent),g=new T.CylinderGeometry(.5,.5,1.3,56,1,true)
 for(let i=0,uv=g.attributes.uv,pos=g.attributes.position;i<uv.count;i++)uv.setXY(i,(i%57)/56*10,pos.getY(i)*3.2/1.734)
 const core=mesh(p,new T.CylinderGeometry(.465,.465,1.28,40,1,true),mat(0xaebfc7,.05,.3),0,.65,0)
 core.receiveShadow=false
 mesh(p,g,film(),0,.65,0)
 for(let i=0;i<9;i++)for(const y of [.012,1.288]){const r=mesh(p,new T.TorusGeometry(.48-i*.036,.011,5,48),mat(0xd8e6ec,.05,.25),0,y,0);r.rotation.x=PI/2}
 mesh(p,new T.CylinderGeometry(.16,.16,1.3,28,1,true),mat(0xa27a4d,0,.85,{side:T.DoubleSide}),0,.65,0)
 return p
}

// ---- Boost flame --------------------------------------------------------------------------------
// One jet from the back of the car, drawn with added light.
export function jet(parent){
 const g=new T.ConeGeometry(.13,1,18,8,true).translate(0,-.5,0).rotateX(-PI/2)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{time:{value:0},hot:{value:new T.Color(0xffa040)},tip:{value:new T.Color(0x3f7dff)},power:{value:1}},
   vertexShader:'varying float along;varying vec3 vn,ve;uniform float time;void main(){along=abs(position.z);vec3 p=position;p.xy*=1.+.25*sin(along*19.-time*60.)*along;vec4 q=modelViewMatrix*vec4(p,1.);vn=normalMatrix*normal;ve=q.xyz;gl_Position=projectionMatrix*q;}',
   fragmentShader:'varying float along;varying vec3 vn,ve;uniform float power,time;uniform vec3 hot,tip;void main(){float face=abs(dot(normalize(vn),normalize(ve)));float a=pow(1.-along,1.4)*pow(face,1.5)*(.8+.2*sin(time*90.+along*30.));vec3 c=mix(tip,hot,smoothstep(.02,.4,along))+vec3(.9)*pow(max(0.,1.-along*3.),2.);gl_FragColor=vec4(c*a*power*1.8,a);}'})
 const o=mesh(parent,g,m);o.castShadow=o.receiveShadow=false;o.renderOrder=5
 return o
}
// The picture of each item on the button, and what a driver holds.
const still=id=>parent=>{const p=group(parent);scan(p,id);return p}
export const pictures={lipo,nitro:still('can'),mouse,band,jammer:still('radio'),vacuum,peel,marbles,tape:roll,wrap:wrapRoll,magnet,monster:still('tire')}
export {scan}
