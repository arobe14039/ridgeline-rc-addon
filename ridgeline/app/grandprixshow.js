// The big moments of the Kitchen Grand Prix: the jump off the board into the sink,
// the way across the hob, and the models of what moves over the road. `kit` comes from
// grandprixscape.js, `moving` as in grandprixprops.js.
import * as T from './node_modules/three/build/three.module.js'
import {kitchen,beside} from './grandprix.js'
const {min,max,sin,cos,PI,sqrt,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const V=T.Vector3

// ---- Off the board into the sink --------------------------------------------------------------
export function dive(kit,moving){
 const {mat,add,paint,box,cylinder,scene,claim,brass,cork,rand,show,strip,road,club}=kit
 const [from,lip]=kitchen.ramps[0],[start,end]=kitchen.tall[0]
 // Tape and arrows on the way up to the edge, and hazard stripes along it.
 const half=beside(lip-3).p.half
 show(strip(from-1,lip-1.3,16,(p,t)=>{const o=(t*2-1)*(half-.6);return [o,road(p,o,.03)]},(o,d,t)=>[t,(d-from+1)/(lip-from-.3)]),club.plywood({sheets:3}),{cut:false})
 const stripes=mat(0xffffff,{roughness:.6,map:paint(1024,64,(c,w,h)=>{c.fillStyle='#f2b233';c.fillRect(0,0,w,h);c.fillStyle='#2a2320';for(let x=-64;x<w;x+=64){c.beginPath();c.moveTo(x,h);c.lineTo(x+32,h);c.lineTo(x+64,0);c.lineTo(x+32,0);c.fill()}})})
 show(strip(lip-1.3,lip+.1,12,(p,t)=>{const o=(t*2-1)*(p.half-.5);return [o,road(p,o,.035)]},(o,d,t)=>[t,(d-lip+1.3)/1.4]),stripes,{cut:false})
 // Chopping boards stand along both sides, higher than any car flies.
 const woods=['#c98a4e','#a9683a','#dba968','#8f5a34','#c67b45'].map((color,i)=>mat(0xffffff,{roughness:.62,map:paint(512,512,(c,w,h)=>{
   c.fillStyle=color;c.fillRect(0,0,w,h)
   for(let k=0;k<5;k++){c.fillStyle=k%2?'#fff1cf18':'#4a240c1c';c.fillRect(k*w/5,0,w/5,h);c.fillStyle='#4a240c50';c.fillRect(k*w/5,0,3,h)}
   c.strokeStyle='#5a2f1230';for(let k=0;k<26;k++){const x=rand()*w,s=rand()*6;c.lineWidth=2+rand()*4;c.beginPath();for(let y=0;y<=h;y+=16)c.lineTo(x+7*sin(y*.012+s),y);c.stroke()}
 })})),dark=mat(0x4b2b18,{roughness:.8})
 const plank=(w,h,kind)=>{
   const r=1.1,s=new T.Shape(),u=w/2;s.moveTo(-u+r,0);s.lineTo(u-r,0);s.quadraticCurveTo(u,0,u,r)
   if(kind===1){s.lineTo(u,h-3.4);s.quadraticCurveTo(u,h-2.2,u-1.4,h-2.2);s.lineTo(1.5,h-2.2);s.quadraticCurveTo(1.1,h-2.1,1.1,h-1.6);s.lineTo(1.1,h);s.absarc(0,h,1.1,0,PI);s.lineTo(-1.1,h-1.6);s.quadraticCurveTo(-1.1,h-2.1,-1.5,h-2.2);s.lineTo(-u+1.4,h-2.2);s.quadraticCurveTo(-u,h-2.2,-u,h-3.4)}
   else{s.lineTo(u,h-r);s.quadraticCurveTo(u,h,u-r,h);s.lineTo(-u+r,h);s.quadraticCurveTo(-u,h,-u,h-r)}
   s.lineTo(-u,r);s.quadraticCurveTo(-u,0,-u+r,0)
   const hole=new T.Path();if(kind===1)hole.absarc(0,h-.1,.55,0,2*PI,true);else if(kind===2){hole.absarc(1.3,h-1.7,.5,-PI/2,PI/2);hole.absarc(-1.3,h-1.7,.5,PI/2,1.5*PI)}else hole.absarc(u-1.6,h-1.6,.6,0,2*PI,true)
   s.holes.push(hole)
   const g=new T.ExtrudeGeometry(s,{depth:.46,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2,curveSegments:10}),uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/9,uv.getY(i)/9)
   return g
 }
 for(const s of [-1,1])for(let d=start+4,i=s>0?0:2;d<end-2;d+=7.9,i++){
   const {p}=beside(d),wall=s>0?p.right:p.left,q=beside(d,s*(wall+1.15)),y=kitchen.level(p,s*wall),w=7.7,foot=max(-.1,y-2.6),h=y+8.6+[0,1.4,.5][i%3]-foot
   add(plank(w,h,i%3),woods[i%5],q.x,foot,q.z,0,q.turn-s*PI/2,.018*sin(i*4.1))
   claim(q.x,q.z,3)
   // A foot of cork holds each one up from behind.
   const back=beside(d,s*(wall+2.6));if(y>=0)box(dark,back.x,foot+.8,back.z,1.8,1.6,5,.2,0,back.turn)
 }
 // The name of the jump, on a beam between two rolling pins.
 {
   const d=lip+1.2,{p}=beside(d),a=beside(d,-p.left-1.9),b=beside(d,p.right+1.9),top=p.lift+13.2,pin=mat(0xd9ab72,{roughness:.55}),wide=p.left+p.right+3.8
   for(const q of [a,b]){cylinder(pin,q.x,top/2,q.z,.95,top,24);add(new T.LatheGeometry([[.95,0],[.6,.15],[.55,.6],[.85,1.2],[.8,2.6],[.45,3.1],[0,3.2]].map(p=>new T.Vector2(...p)),20),pin,q.x,top,q.z);claim(q.x,q.z,1.6)}
   const face=mat(0xffffff,{roughness:.6,map:paint(2048,256,(c,w,h)=>{
     c.fillStyle='#1f6f78';c.fillRect(0,0,w,h);c.fillStyle='#f3e4c4';c.fillRect(0,0,w,14);c.fillRect(0,h-14,w,14)
     c.strokeStyle='#8fd0cf60';c.lineWidth=12;for(let k=0;k<3;k++){c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,196-k*26+12*sin(x*.018+k*2));c.stroke()}
     c.textAlign='center';c.fillStyle='#fff3d6';c.font='italic bold 168px B, sans-serif';c.fillText('THE BIG DIP',w/2,186)
     for(const x of [260,w-260]){c.fillStyle='#f2b233';c.beginPath();c.moveTo(x-70,84);c.lineTo(x+70,84);c.lineTo(x,196);c.fill()}
   })}),m=beside(d,(p.right-p.left)/2)
   box(dark,m.x,top-1.4,m.z,wide,3,.5,.1,0,m.turn)
   for(const k of [0,PI])add(new T.PlaneGeometry(wide-2.4,2.7),face,m.x+.27*sin(m.turn+k),top-1.4,m.z+.27*cos(m.turn+k),0,m.turn+k)
 }
 // ---- The splash of your own car when it comes down
 const count=90,drop=new T.InstancedMesh(new T.IcosahedronGeometry(.17,1),mat(0xdff2f6,{roughness:.12,emissive:0x7fb4c4,emissiveIntensity:.25}),count),o=new T.Object3D()
 drop.frustumCulled=false;drop.visible=false;scene.add(drop)
 const ring=new T.Mesh(new T.RingGeometry(.82,1,48).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xf2fbff,transparent:true,depthWrite:false}));ring.visible=false;ring.renderOrder=3;scene.add(ring)
 let last=null,fall=0,age=9,X=0,Y=0,Z=0,U=0,W=0
 moving.push((t,dt,x,z,y)=>{
   if(dt>0){
     const vy=last?(y-last.y)/dt:0,s=kitchen.near(x,z)?.p
     if(fall<-5.5&&vy>fall*.4&&s&&s.distance>lip+6&&s.distance<end+6&&age>1){age=0;X=x;Z=z;Y=kitchen.ground(x,z);U=clamp((x-last.x)/dt,-26,26);W=clamp((z-last.z)/dt,-26,26)}
     fall=vy;last={x,y,z}
   }
   age+=dt
   drop.visible=age<1.1;ring.visible=age<.7
   if(ring.visible){const r=1.2+9*sqrt(age);ring.position.set(X+U*age*.5,Y+.12,Z+W*age*.5);ring.scale.setScalar(r);ring.material.opacity=.7*(1-age/.7)}
   if(!drop.visible)return
   for(let i=0;i<count;i++){
     const a=i*2.39996,k=.4+.6*((i*.618)%1),out=(3.4+3.4*((i*.37)%1))*age,up=(3.2+5.2*((i*.29)%1))*age-9.8*age*age
     const px=X+U*age*.55+cos(a)*(.8+out*k),pz=Z+W*age*.55+sin(a)*(.8+out*k)
     o.position.set(px,Y+.15+max(0,up),pz);o.scale.setScalar(up<-.1?0:(.5+1.1*((i*.77)%1))*(1-.6*age));o.updateMatrix();drop.setMatrixAt(i,o.matrix)
   }
   drop.instanceMatrix.needsUpdate=true
 })
}

// ---- Across the hob ----------------------------------------------------------------------------
export function shortcut({mat,add,paint,box,cylinder,scene,show,ribbon,sugar,copper,ply,claim,brass,cork}){
 const cut=kitchen.cuts[0],list=cut.path,level=(p,o,h=0)=>kitchen.level(p,o,0,true)+h
 const [a,b]=[max(2,cut.free[0]-8),min(list.length-3,cut.free[1]+8)]
 // Under the road of the lap where the two overlap, so that the sugar ends at its edge.
 const under=(p,o)=>{const x=p.x-p.dz*o,z=p.z+p.dx*o,s=nearLap(x,z);return s<-.25?-.12:s<.4?0:.012+.04*sin(p.s*1.1+o)**2}
 const nearLap=(x,z)=>{let best=1e9,out=9;for(const q of lap){const d=(q.x-x)**2+(q.z-z)**2;if(d<best){best=d;const off=(z-q.z)*q.dx-(x-q.x)*q.dz;out=off>0?off-q.right:-off-q.left}}return out}
 const lap=kitchen.path.filter(p=>p.distance>cut.from-30&&p.distance<cut.to+30)
 show(ribbon(list,a,b,16,(p,t)=>{const o=-p.left+t*(p.left+p.right);return [o,level(p,o,under(p,o))]},(o,d)=>[o/7,d/7]),sugar,{cut:false})
 // Two tracks where others went through.
 const trod=mat(0xffffff,{transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-1,map:paint(128,256,(c,w,h)=>{for(const x of [30,86]){const g=c.createLinearGradient(x-14,0,x+26,0);g.addColorStop(0,'#8a572800');g.addColorStop(.5,'#8a572890');g.addColorStop(1,'#8a572800');c.fillStyle=g;c.fillRect(x-14,0,40,h)}})})
 show(ribbon(list,a,b,8,(p,t)=>{const o=(t*2-1)*1.9;return [o,level(p,o,.07)]},(o,d,t)=>[t,d/6]),trod,{cut:false,order:1})
 // A copper gas pipe on short posts along both edges, and the side under it.
 for(const s of [-1,1])for(const [i,j] of kitchen.closed(list,s,.35)){
   const edge=p=>s*(s>0?p.right:p.left)
   if(j-i<4)continue
   for(const [r,h] of [[.24,.45],[.2,1.05]])show(ribbon(list,i,j,8,(p,t)=>{const a=-t*2*PI;return [edge(p)+s*.36+r*cos(a),level(p,edge(p),h+r*sin(a))]},(o,d,t)=>[t,d/3]),copper,{cast:true,cut:false})
   show(ribbon(list,i,j,2,(p,t)=>{const k=s>0?t:1-t,y=level(p,edge(p));return [edge(p)+s*[.05,.62,.7][round(k*2)],[y+.01,y-.05,-.02][round(k*2)]]},(o,d,t)=>[t,d/8]),ply,{cast:true,cut:false})
   for(let k=i+2;k<j;k+=7){const p=list[k],o=edge(p)+s*.36;cylinder(brass,p.x-p.dz*o,level(p,edge(p))+.55,p.z+p.dx*o,.13,1.3,10)}
 }
 // A bollard with a brass cap where a barrier ends, so that no pipe is left open.
 const stood=[],bollard=(road,i,s,out)=>{const p=road[i],wall=s*(s>0?p.right:p.left),o=wall+s*out,x=p.x-p.dz*o,z=p.z+p.dx*o,y=level(p,wall);if(!stood.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.9)){stood.push([x,z]);cylinder(cork,x,y+.55,z,.52,1.7,24);add(new T.SphereGeometry(.54,24,10,0,2*PI,0,PI/2).scale(1,.5,1),brass,x,y+1.4,z);cylinder(brass,x,y+1.12,z,.55,.13,24)}return [x,y,z,Math.atan2(-p.dx,-p.dz)]}
 const nose=[]
 for(const s of [-1,1]){for(const [i,j] of kitchen.closed(list,s,.35)){if(j-i<4)continue;for(const k of [i,j])bollard(list,k,s,.36)}
   for(const [i,j] of kitchen.closed(kitchen.path,s,.4)){if(i>0)nose.push(bollard(kitchen.path,i,s,.46));if(j<kitchen.path.length-1)bollard(kitchen.path,j,s,.46)}}
 // A lightning bolt on the corner between the two roads: worth it with a boost.
 {
   const [x,y,z,turn]=nose[0]
   const face=mat(0xffffff,{roughness:.55,map:paint(256,256,c=>{c.fillStyle='#f2b233';c.fillRect(0,0,256,256);c.strokeStyle='#1f2226';c.lineWidth=16;c.strokeRect(12,12,232,232);c.fillStyle='#1f2226';c.beginPath();for(const [x,y] of [[150,34],[72,142],[122,142],[104,222],[186,108],[136,108]])c.lineTo(x,y);c.fill()})})
   const wood=mat(0x8a5c34,{roughness:.8})
   cylinder(wood,x,y+2.6,z,.15,2.6,12);box(wood,x,y+5.2,z,2.5,2.5,.2,.08,0,turn);add(new T.PlaneGeometry(2.25,2.25),face,x+.115*sin(turn),y+5.2,z+.115*cos(turn),0,turn)
 }
 for(let i=a;i<b;i+=8)claim(list[i].x,list[i].z,4)
}

// ---- What moves over the road ---------------------------------------------------------------------
export const showKinds=({mat,copper,brass})=>({
 // A copper ladle as long as a car is wide, on a hook under the shelf.
 ladle(group){
   const o=new T.Group(),arm=new T.Group(),inner=mat(0xe7b184,{metalness:.6,roughness:.35,side:T.DoubleSide}),shell=copper.clone();shell.side=T.DoubleSide
   const mesh=(g,m)=>{const a=new T.Mesh(g,m);a.castShadow=a.receiveShadow=true;arm.add(a);return a}
   const bowl=[];for(let i=0;i<=14;i++){const a=i/14*PI/2;bowl.push(new T.Vector2(1.75*sin(a),1.55-1.55*cos(a)))}
   bowl.push(new T.Vector2(1.9,1.62),new T.Vector2(1.86,1.72),new T.Vector2(1.68,1.62));for(let i=13;i>=0;i--){const a=i/14*PI/2;bowl.push(new T.Vector2(1.6*sin(a),1.6-1.45*cos(a)))}
   mesh(new T.LatheGeometry(bowl,40),shell)
   mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0,1.55,1.75],[0,2.1,2],[0,3,1.5],[0,4.4,.5],[0,6,.1],[0,9.4,0]].map(p=>new V(...p))),40,.21,12),copper)
   for(const [x,y,z] of [[-.3,1.3,1.62],[.3,1.3,1.62]])mesh(new T.SphereGeometry(.13,10,8),brass).position.set(x,y,z)
   mesh(new T.TorusGeometry(.52,.15,10,24),copper).position.set(0,9.9,0)
   mesh(new T.TorusGeometry(.3,.1,8,20,PI*1.5),brass).position.set(0,10.6,0)
   arm.position.y=.35;o.add(arm);group.add(o)
   return Object.assign(o,{go(t,side,speed,at){arm.rotation.x=at.tilt}})
 },
 // A gas ring let into the road. It ticks blue, then the flames shoot up.
 flame(group){
   const o=new T.Group(),iron=mat(0x2b2a2f,{roughness:.6,metalness:.3}),hot=mat(0x3a2018,{roughness:.6,emissive:0xff5a18,emissiveIntensity:0})
   const flat=(g,m,y)=>{const a=new T.Mesh(g,m);a.position.y=y;a.receiveShadow=true;o.add(a);return a}
   flat(new T.CylinderGeometry(2.2,2.2,.6,44),iron,-.24);flat(new T.TorusGeometry(1.55,.09,8,44).rotateX(PI/2),hot,.1);flat(new T.CylinderGeometry(.75,.8,.08,28),iron,.11)
   // Tongues: a hot core inside an orange one, both solid shapes that dance.
   const N=12,tongue=(r,h,low,high)=>{
     // Round below, drawn out to a soft tip, and shaded from the foot up.
     const line=[];for(let i=0;i<=16;i++){const u=i/16;line.push(new T.Vector2(r*sqrt(max(0,sin(PI*min(1,u*1.02)**.62)))*(1-.35*u),h*u))}
     const g=new T.LatheGeometry(line,14),P=g.attributes.position,rgb=new Float32Array(P.count*3),a=new T.Color(low),b=new T.Color(high),c=new T.Color()
     for(let i=0;i<P.count;i++)c.copy(a).lerp(b,clamp(P.getY(i)/h*1.25)).toArray(rgb,i*3)
     g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
   },glow=()=>new T.MeshBasicMaterial({vertexColors:true})
   const outer=new T.InstancedMesh(tongue(.46,2.3,0xffc04a,0xe8501c),glow(),N),core=new T.InstancedMesh(tongue(.3,1.7,0xfff0b8,0xffb03a),glow(),N),pilot=new T.InstancedMesh(tongue(.17,.55,0x3f7ff0,0xa8dcff),glow(),N)
   for(const m of [outer,core,pilot]){m.frustumCulled=false;o.add(m)}
   const k=new T.Object3D();group.add(o)
   return Object.assign(o,{go(t,side,speed,at){
     const up=at.here?min(1,at.burst*9)*min(1,(1-at.burst)*6):0,soon=at.here?0:at.warn
     hot.emissiveIntensity=2.6*max(up,soon*(.55+.45*sin(t*26)))
     for(let i=0;i<N;i++){
       const a=i/N*2*PI,dance=.8+.2*sin(t*17+i*2.1)+.12*sin(t*31+i*4.7)
       for(const [m,r,s] of [[outer,1.5,up*dance],[core,1.32,up*(1.8-dance)*.9],[pilot,1.55,soon*(sin(t*26+i)>-.3?1:.4)*(.6+soon*.7)]]){
         k.position.set(cos(a)*r,.1,sin(a)*r);k.rotation.set(.12*sin(t*9+i),0,-.16*cos(a));k.scale.set(s?.8+.4*s:0,s,s?.8+.4*s:0);k.updateMatrix();m.setMatrixAt(i,k.matrix)
       }
     }
     outer.visible=core.visible=up>0;pilot.visible=soon>0
     for(const m of [outer,core,pilot])m.instanceMatrix.needsUpdate=true
   }})
 }
})
