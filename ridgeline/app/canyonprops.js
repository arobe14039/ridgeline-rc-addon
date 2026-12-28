// Landmarks of Red Rock Canyon Run that stand outside the wide bends, one
// function each: the dinosaur dig, a painted billboard, the ore train and the eagles.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {layout} from './canyonprix.js'
const {abs,max,sin,cos,PI,floor,round,hypot,atan2}=Math
const {beside,level}=layout

// Bones of something with a very long neck, half out of the sand. It is built
// around the origin with its head at -x, then turned to its place.
export function dig({kit,terrain,x,z,turn,timber,size=1.4}){
 const y=terrain(x,z),parts=kit.piece(()=>bones({kit,terrain,x,z,turn,timber}))
 for(const {geometry,material} of parts)kit.put(geometry.translate(-x,-y,-z).scale(size,size,size).translate(x,y,z),material)
}
function bones({kit,terrain,x,z,turn,timber}){
 const {mat,add,rod,box,lathe,paint}=kit,y=terrain(x,z),at=(u,v)=>[x+u*cos(turn)+v*sin(turn),z-u*sin(turn)+v*cos(turn)]
 const bone=mat(0xf0dfba,{roughness:.7}),shade=mat(0xcfae7c,{roughness:.8}),dirt=mat(0xc98a4e,{roughness:1}),dark=mat(0x3a2622,{roughness:.8}),rope=mat(0xe8dcc0,{roughness:.9}),teal=mat(0x2f7d7c,{roughness:.55})
 const P=(u,h,v=0)=>{const [X,Z]=at(u,v);return [X,y+h,Z]}
 // The sand is dug away around it: a low bank.
 {const g=new T.CylinderGeometry(1,1.16,2.2,44,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=atan2(p.getZ(i),p.getX(i)),k=1+.06*sin(a*3+1)+.04*sin(a*8);p.setX(i,p.getX(i)*12.4*k);p.setZ(i,p.getZ(i)*6.6*k)}g.computeVertexNormals();add(g,dirt,x,y+.5,z,0,turn)}
 const spine=new T.CatmullRomCurve3([[-10.6,12.2],[-9.4,12.4],[-7.6,10.6],[-5.6,7.6],[-2.4,6.9],[1.6,7.1],[5,5.6],[8.4,3.2],[11.6,1.7]].map(([u,h])=>new T.Vector3(u,h,0)))
 for(let i=0;i<=26;i++){
   const t=i/26,p=spine.getPointAt(t),d=spine.getTangentAt(t),tilt=atan2(d.y,d.x),r=.5+.5*sin(PI*Math.min(1,t*1.15))**1.2-(t>.75?(t-.75)*1.4:0)
   add(new RoundedBoxGeometry(r*1.15,r*1.5,r*1.4,2,r*.3).rotateZ(tilt),bone,...P(p.x,p.y),0,turn)
   if(i>2&&i<22)add(new T.ConeGeometry(r*.34,r*1.7,7).translate(0,r*1.2,0).rotateZ(tilt+.25),shade,...P(p.x,p.y),0,turn)
 }
 for(let i=0;i<9;i++){
   const u=-4+i*.95,top=spine.getPointAt(.44+i*.036),big=3.1*sin(PI*(i+1.6)/11.6),low=2.3+.25*abs(i-4)
   for(const s of [-1,1])kit.put(new T.TubeGeometry(new T.CatmullRomCurve3([P(top.x,top.y,s*.3),P(top.x-.1,top.y-.2,s*big*.8),P(top.x-.3,(top.y+low)/2,s*big*1.05),P(top.x-.7,low,s*big*.55)].map(p=>new T.Vector3(...p))),14,.24,7),bone)
 }
 const limb=(points,r)=>{for(let i=0;i+1<points.length;i++){rod(bone,points[i],points[i+1],r,r*.85);add(new T.SphereGeometry(r*1.5,14,10),bone,...points[i+1])}add(new T.SphereGeometry(r*1.6,14,10),bone,...points[0])}
 for(const s of [-1,1]){limb([P(-4.6,6.4,s*1.7),P(-5.1,4.1,s*2.5),P(-4.5,1.5,s*2.5)],.48);limb([P(4.4,5.7,s*1.6),P(3.6,3.9,s*2.7),P(4.5,1.5,s*2.6)],.52)}
 // The skull looks over the road.
 {const g=new RoundedBoxGeometry(3.1,1.5,1.7,3,.5),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getX(i)+1.55)/3.1;p.setY(i,p.getY(i)*(.55+.5*t));p.setZ(i,p.getZ(i)*(.62+.42*t))}g.computeVertexNormals();add(g,bone,...P(-11.9,12.5),0,turn,.12)
  add(new RoundedBoxGeometry(2.5,.45,1.1,2,.18),shade,...P(-11.7,11.35),0,turn,.3);for(const s of [-1,1]){add(new T.SphereGeometry(.4,14,10).scale(1,1,.5),dark,...P(-11.2,12.75,s*.86),0,turn);add(new T.SphereGeometry(.17,8,6),dark,...P(-13.1,12.5,s*.5))}
  for(let i=0;i<6;i++)for(const s of [-1,1])add(new T.ConeGeometry(.13,.5,6).rotateX(PI),bone,...P(-13+i*.36,11.86,s*.5))}
 // Props that hold it up, and what the diggers left: pegs and rope, a crate, a sign.
 for(const [u,h] of [[-7.8,10.2],[0,6.4],[7,3.8]])for(const s of [-1,1])rod(timber[0],P(u+s*.7,0,s*1.6),P(u,h,0),.2,.17,8)
 let last=null;for(let i=0;i<=16;i++){const a=i/16*2*PI,[X,Z]=at(cos(a)*15,sin(a)*8.4),q=[X,terrain(X,Z)+1.9,Z];if(i<16)rod(timber[1],[X,q[1]-2.6,Z],[X,q[1]+.2,Z],.17,.15,8);if(last)rod(rope,last,q,.07,.07,5);last=q}
 const sign=mat(0xffffff,{roughness:.7,map:paint(512,256,(c,w,h)=>{c.fillStyle='#2f7d7c';c.fillRect(0,0,w,h);c.strokeStyle='#f2dfb8';c.lineWidth=12;c.strokeRect(16,16,w-32,h-32);c.fillStyle='#f6e7c6';c.textAlign='center';c.textBaseline='middle';c.font='800 104px B, sans-serif';c.fillText('BONE DIG',w/2,h*.42,w-80);c.font='700 40px B, sans-serif';c.fillStyle='#ffc23d';c.fillText('PLEASE DO NOT FETCH',w/2,h*.75,w-80)})})
 {const [X,Z]=at(8.6,9.6),h=terrain(X,Z);for(const s of [-1,1])rod(timber[0],[X+cos(turn)*s*2.6,h-.5,Z-sin(turn)*s*2.6],[X+cos(turn)*s*2.6,h+5.8,Z-sin(turn)*s*2.6],.24,.2,8);box(timber[2],X,h+4.4,Z,6.8,3.5,.22,.05,0,turn);add(new T.PlaneGeometry(6.5,3.25),sign,X+sin(turn)*.14,h+4.4,Z+cos(turn)*.14,0,turn)}
}

// A billboard beside the road, on a frame of poles.
export function billboard({kit,terrain,x,z,y,turn,timber}){
 const {mat,add,rod,box,paint}=kit,W=17,H=8,foot=terrain(x,z)-.5,X=u=>x+cos(turn)*u,Z=u=>z-sin(turn)*u,back=[-sin(turn),-cos(turn)]
 const face=mat(0xffffff,{roughness:.8,map:paint(1024,480,(c,w,h)=>{
   c.fillStyle='#e9a03b';c.fillRect(0,0,w,h);c.fillStyle='#d2492a';c.beginPath();c.moveTo(0,h*.72);c.quadraticCurveTo(w*.3,h*.5,w*.55,h*.7);c.quadraticCurveTo(w*.8,h*.86,w,h*.62);c.lineTo(w,h);c.lineTo(0,h);c.fill()
   c.fillStyle='#ffd98a';c.beginPath();c.arc(w*.78,h*.4,120,0,7);c.fill()
   // A battery pack with its leads, and a spark on it.
   c.save();c.translate(w*.79,h*.46);c.rotate(.12);c.strokeStyle='#17191c';c.lineWidth=16;c.lineCap='round';c.beginPath();c.moveTo(-60,-100);c.quadraticCurveTo(-70,-190,-150,-170);c.stroke();c.strokeStyle='#b8321f';c.beginPath();c.moveTo(-20,-100);c.quadraticCurveTo(-10,-200,-110,-206);c.stroke()
   c.fillStyle='#2f7d7c';c.beginPath();c.roundRect(-165,-105,330,210,26);c.fill();c.fillStyle='#f2dfb8';c.fillRect(-165,62,330,16);c.fillRect(-165,-80,330,10)
   c.fillStyle='#ffc23d';c.strokeStyle='#17191c';c.lineWidth=10;c.beginPath();[[22,-88],[-58,14],[-8,14],[-26,88],[60,-20],[10,-20]].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke();c.restore()
   c.textAlign='left';c.textBaseline='middle';c.fillStyle='#fff3d6';c.strokeStyle='#5a2a1c';c.lineWidth=16;c.lineJoin='round';c.font='800 132px B, sans-serif';for(const [t,v] of [['LOW ON',.27],['SPARK?',.55]]){c.strokeText(t,52,h*v,w*.6);c.fillText(t,52,h*v,w*.6)}
   c.font='700 56px B, sans-serif';c.fillText('BATTERY BANK, 2 BENDS ON',52,h*.85,w*.6)
 })})
 for(const u of [-6.4,0,6.4]){rod(timber[0],[X(u),foot,Z(u)],[X(u),y+H,Z(u)],.36,.3,9);rod(timber[1],[X(u)+back[0]*4.4,foot,Z(u)+back[1]*4.4],[X(u)+back[0]*.3,y+H*.7,Z(u)+back[1]*.3],.26,.22,8)}
 box(timber[2],x-back[0]*.42,y+H/2,z-back[1]*.42,W+.8,H+.7,.3,.06,0,turn);add(new T.PlaneGeometry(W,H),face,x-back[0]*.62,y+H/2,z-back[1]*.62,0,turn)
 box(timber[1],x-back[0]*1.3,y-.7,z-back[1]*1.3,W+.6,.24,1.6,.04,0,turn)
 const cap=mat(0x2a2326,{roughness:.5}),glow=mat(0xffe2a0,{emissive:0xffc262,emissiveIntensity:2.4})
 for(const u of [-5.6,0,5.6]){const top=[X(u)-back[0]*2.5,y+H+1.5,Z(u)-back[1]*2.5];rod(cap,[X(u),y+H+.2,Z(u)],top,.1,.1,6);add(new T.ConeGeometry(.75,.7,16,1,true),cap,top[0],top[1]-.2,top[2]);add(new T.SphereGeometry(.34,10,8),glow,top[0],top[1]-.45,top[2])}
}

// Ore trucks out of one tunnel, along the bend and into the next.
export function oreTrain({kit,scene,terrain,mesa,stone,from,to,out,timber,moving}){
 const {mat,add,rod,box,saw,many}=kit,points=[],iron=mat(0x6a5a58,{roughness:.4,metalness:.6}),dark=mat(0x150d10,{roughness:1}),o=new T.Object3D()
 for(let d=from;d<=to;d+=6){const {p}=beside(d),v=beside(d,p.right+out);points.push(new T.Vector3(v.x,level(p,p.right)+2.4,v.z))}
 const line=new T.CatmullRomCurve3(points),long=line.getLength(),P=new T.Vector3(),D=new T.Vector3(),N=round(long/1.6),ties=[]
 const side=(t,s,h)=>{line.getPointAt(t,P);line.getTangentAt(t,D);const k=hypot(D.x,D.z);return new T.Vector3(P.x-D.z/k*s,P.y+h,P.z+D.x/k*s)}
 for(const s of [-1,1]){kit.put(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:50},(_,i)=>side(i/49,s*.95,.2))),110,.13,5),iron);kit.put(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:50},(_,i)=>side(i/49,s*1.05,-.4))),90,.3,5),timber[0])}
 for(let i=0;i<=N;i++){
   const t=i/N,m=side(t,0,0);o.position.copy(m);o.rotation.set(0,atan2(D.x,D.z),0);o.updateMatrix();ties.push(o.matrix.clone())
   if(i%5===2){for(const s of [-1,1]){const a=side(t,s*1.05,-.5),b=side(t,s*2.1,0);rod(timber[(i>>1)%2],[b.x,terrain(b.x,b.z)-.6,b.z],[a.x,a.y,a.z],.32,.26,8)}
     const a=side(t,1.7,-2.4),b=side(t,-1.4,-.9);rod(timber[1],[a.x,a.y,a.z],[b.x,b.y,b.z],.18,.18,6)}
 }
 {const g=new T.BoxGeometry(3,.22,.7);saw(g,3,.22,.7);many(g,timber[2],ties)}
 // A hill at each end, with a timbered mouth.
 for(const [t,s] of [[0,-1],[1,1]]){
   const m=side(t,0,0),a=atan2(D.x*s,D.z*s),fx=sin(a),fz=cos(a);kit.claim(m.x+fx*4.4,m.z+fz*4.4,6)
   add(mesa(m.x+fx*6,terrain(m.x+fx*6,m.z+fz*6)-1,m.z+fz*6,6.4,6,m.y-terrain(m.x+fx*6,m.z+fz*6)+8,{wild:.6}),stone)
   const at=(u,h,f)=>[m.x+fx*f+fz*u,m.y+h,m.z+fz*f-fx*u]
   box(dark,...at(0,1.9,.9),4.4,4.9,1.6,0,0,a);for(const u of [-1,1])box(timber[0],...at(u*2.35,1.9,0),.8,5.4,1.4,.08,0,a);box(timber[1],...at(0,4.8,-.1),6.4,.9,1.7,.08,0,a)
 }
 const paint=[0xd2492a,0x2f7d7c,0xe8a23a,0xd2492a,0x2f7d7c],ore=[0xe8a23a,0x5ed0cc],body=()=>{const g=new T.CylinderGeometry(1.62,1.02,1.7,4,1).rotateY(PI/4);g.scale(1,1,1.35);return g.toNonIndexed()}
 const cars=paint.map((color,i)=>{
   const g=new T.Group(),part=(geo,m,x,y,z)=>{const k=new T.Mesh(geo,m);k.position.set(x,y,z);k.castShadow=true;g.add(k);return k},skin=mat(color,{roughness:.5,flatShading:true})
   part(body(),skin,0,1.55,0);part(new T.BoxGeometry(2.5,.24,3.3),iron,0,2.42,0);part(new T.BoxGeometry(1.3,.3,3.4),iron,0,.62,0)
   for(const s of [-1,1])for(const k of [-1,1])part(new T.CylinderGeometry(.42,.42,.22,16).rotateZ(PI/2),iron,s*.95,.42,k*.95)
   const load=mat(ore[i%2],{roughness:.35,flatShading:true,emissive:ore[i%2],emissiveIntensity:i%2?.35:.08})
   for(let j=0;j<7;j++)part(new T.IcosahedronGeometry(.55+.2*sin(j*3+i),0),load,.75*sin(j*2.4+i),2.5+.35*(j%2),1.05*cos(j*2.4+i)*.95)
   scene.add(g);return g
 })
 moving.push((t,dt,px,pz)=>{
   const near=hypot(px-P0.x,pz-P0.z)<130,run=(t*7.5)%(long+34)
   cars.forEach((g,i)=>{
     const s=run-i*4.3;g.visible=near&&s>0&&s<long;if(!g.visible)return
     line.getPointAt(s/long,P);line.getTangentAt(s/long,D);g.position.set(P.x,P.y+.3+.04*sin(t*11+i*2),P.z);g.rotation.set(-atan2(D.y,hypot(D.x,D.z)),atan2(D.x,D.z),.02*sin(t*7+i),'YXZ')
   })
 })
 const P0=line.getPointAt(.5).clone()
}

// Eagle Bend: a needle of rock with a nest on top, and eagles that circle over it.
export function eagles({kit,scene,terrain,mesa,stone,x,z,moving}){
 const {mat,add,rod}=kit,y=terrain(x,z)-1.5,H=24,twig=[0x8a6238,0xa87b46,0x6f4c2b].map(c=>mat(c,{roughness:.95})),egg=mat(0xf2e6cc,{roughness:.5})
 add(mesa(x,y,z,5.4,4.8,H*.62,{wild:1}),stone);add(mesa(x+.4,y+H*.5,z-.2,3.6,3.3,H*.5,{wild:.9,seed:5}),stone);kit.claim(x,z,7)
 const top=y+H;for(let i=0;i<34;i++){const a=i*2.4,r=2.7+.7*sin(i*5.1),h=.3+.35*(i%4),u=a+1.25;rod(twig[i%3],[x+cos(a)*r,top+h,z+sin(a)*r],[x+cos(u)*r*1.08,top+h+.35*sin(i*3),z+sin(u)*r*1.08],.13,.07,5)}
 for(const [u,v] of [[-.6,.2],[.7,.5],[.1,-.8]])add(new T.SphereGeometry(.62,14,10).scale(1,1.3,1),egg,x+u,top+.9,z+v)
 // Flies towards -z.
 const parts=[],c=new T.Color(),part=(g,color)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');c.set(color);const n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(rgb,i*3);g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)}
 part(new T.SphereGeometry(1,16,10).scale(.55,.48,1.5),'#5a3a24');part(new T.SphereGeometry(.42,14,10).translate(0,.16,-1.6),'#f6ead2');part(new T.ConeGeometry(.16,.5,8).rotateX(-PI/2).translate(0,.1,-2.12),'#f0a52a');part(new T.CylinderGeometry(.35,.95,1.3,8).scale(1,1,.16).rotateX(PI/2).translate(0,.05,1.9),'#f6ead2')
 for(const s of [-1,1]){
   part(new T.BoxGeometry(2.3,.14,1.25).translate(s*1.5,0,0).rotateZ(s*.16),'#6b4629');part(new T.BoxGeometry(1.9,.12,1).translate(s*1.9,0,.12).rotateZ(-s*.06).translate(s*1.35,.42,0),'#4a2f1e')
   for(let i=0;i<4;i++)part(new T.BoxGeometry(1.3,.08,.24).translate(s*.6,0,0).rotateY(-s*(i-1)*.2).translate(s*4,.32,-.25+i*.28),'#3a2518')
 }
 const birds=new T.InstancedMesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),3),o=new T.Object3D();birds.castShadow=true;birds.frustumCulled=false;scene.add(birds);o.rotation.order='YXZ'
 const pose=(t,dt,px,pz)=>{
   birds.visible=px===undefined||hypot(px-x,pz-z)<170;if(!birds.visible)return
   for(let i=0;i<3;i++){
     const way=i===1?-1:1,a=way*(t*(.34+.05*i)+i*2.1),r=13+6*i+3*sin(t*.21+i),h=top+6+4*i+2.2*sin(t*.4+i*2)
     o.position.set(x+cos(a)*r,h,z+sin(a)*r);o.rotation.set(.08*sin(t*.4+i),way>0?PI-a:-a,-way*(-.38)+.06*sin(t*.9+i));o.scale.setScalar(1.25-.15*i);o.updateMatrix();birds.setMatrixAt(i,o.matrix)
   }
   birds.instanceMatrix.needsUpdate=true
 }
 pose(0);moving.push(pose)
}
