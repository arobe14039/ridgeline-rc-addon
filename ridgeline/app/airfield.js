// Runways, windsocks and hoops. Positions come from rings.js.
import * as T from './node_modules/three/build/three.module.js'
import {runways,RUNWAY,RING,GOLD} from './rings.js'
const {sin,cos,PI,max,min,round,exp}=Math
// Surface, grain, paint, edge line: packed dirt, grip tape, play mat, tarmac.
const looks=[
 {base:'#b98257',grain:['#8d5a38','#d9a878'],paint:'#fff3dc',edge:'#fff3dc',rough:true},
 {base:'#38434c',grain:['#2a333b','#4b5862'],paint:'#fff0cf',edge:'#ff7a2c'},
 {base:'#3d4756',grain:['#343d4a','#48536a'],paint:'#ffffff',edge:'#ffc531'},
 {base:'#25313b',grain:['#1d2830','#33434f'],paint:'#d2e7ed',edge:'#55ded7'},
 {base:'#8f8a80',grain:['#767167','#aaa59a'],paint:'#fffbe8',edge:'#ffd23f'}
]
function surface(look,a){
 const W=432,H=1920,k=H/RUNWAY.length,canvas=document.createElement('canvas')
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d')
 let seed=17
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 c.fillStyle=look.base;c.fillRect(0,0,W,H)
 for(let i=0;i<26000;i++){c.fillStyle=look.grain[i%2]+'66';const r=1+rand()*(look.rough?5:2);c.fillRect(rand()*W,rand()*H,r,r)}
 // Tyre marks where planes touch down.
 for(let i=0;i<26;i++){
   c.fillStyle='#0b0d1012';const end=i%2?1:0,y=(end?H-6*k:3*k)+rand()*2*k
   for(const x of [-.6,.6])c.fillRect(W/2+x*k+(rand()-.5)*22,y,9,(1+rand()*2.4)*k*(end?-1:1))
 }
 c.fillStyle=look.edge
 for(const x of [.12*k,W-.3*k])c.fillRect(x,.2*k,.18*k,H-.4*k)
 c.fillStyle=look.paint
 for(const end of [0,1]){
   c.save()
   if(end){c.translate(W,H);c.rotate(PI)}
   // Threshold keys, then the heading, read by a pilot coming in over them.
   for(let i=0;i<8;i++)c.fillRect(W/2+(i-3.5)*.54*k-.15*k,H-2.1*k,.3*k,1.6*k)
   const deg=round((((end?PI-a:-a)*180/PI)%360+360)%360/10)||36
   c.font='bold '+1.5*k+'px sans-serif';c.textAlign='center'
   c.fillText(String(deg).padStart(2,'0'),W/2,H-2.7*k)
   for(const s of [-1,1])c.fillRect(W/2+s*1.35*k-.2*k,H-7.4*k,.4*k,1.7*k)
   c.restore()
 }
 for(let y=5.2*k;y<H-5.4*k;y+=1.7*k)c.fillRect(W/2-.07*k,y,.14*k,.95*k)
 if(look.rough){
   // Worn edges let the desert show through.
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<900;i++){const s=i%2,r=3+rand()*13;c.globalAlpha=.5;c.beginPath();c.arc(s?rand()*7:W-rand()*7,rand()*H,r,0,7);c.fill();c.beginPath();c.arc(rand()*W,i%4<2?rand()*6:H-rand()*6,r,0,7);c.fill()}
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=16
 return new T.MeshStandardMaterial({map,roughness:.92,transparent:!!look.rough,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})
}
export function buildAirfield(scene,course,height){
 const root=new T.Group(),socks=[]
 scene.add(root)
 const steel=new T.MeshStandardMaterial({color:0xdfe6ea,roughness:.4,metalness:.5}),glow=new T.MeshStandardMaterial({color:0xfff0c0,emissive:0xffb648,emissiveIntensity:1.6})
 const cloth=[0xff5a1c,0xfff6e4].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.8}))
 for(const {x,z,a} of runways[course]){
   const {length,width}=RUNWAY,c=cos(a),s=sin(a),place=(u,v)=>[x+u*c+v*s,z+v*c-u*s]
   const y0=height(x,z)
   // The strip follows the ground it lies on.
   const at=(X,Z)=>height(X,Z,y0-.6)
   const g=new T.PlaneGeometry(width,length,18,80).rotateX(-PI/2),q=g.attributes.position
   for(let i=0;i<q.count;i++){const [X,Z]=place(q.getX(i),q.getZ(i));q.setXYZ(i,X,at(X,Z)+(course?.022:.06),Z)}
   g.computeVertexNormals()
   const strip=new T.Mesh(g,surface(looks[course],a));strip.receiveShadow=true;root.add(strip)
   const lamps=new T.InstancedMesh(new T.SphereGeometry(.075,10,8),glow,22),m=new T.Matrix4()
   for(let i=0;i<22;i++){const [X,Z]=place((i%2?1:-1)*(width/2+.22),-length/2+(i>>1)*length/10);lamps.setMatrixAt(i,m.makeTranslation(X,at(X,Z)+.06,Z))}
   root.add(lamps)
   const [X,Z]=place(-width/2-1.1,length/2-3.4),pole=new T.Mesh(new T.CylinderGeometry(.035,.05,2.3,10),steel)
   const base=at(X,Z);pole.position.set(X,base+1.15,Z);pole.castShadow=true;root.add(pole)
   const sock=new T.Group();sock.position.set(X,base+2.2,Z);root.add(sock)
   for(let i=0;i<5;i++){
     const r=.2-i*.025,part=new T.Mesh(new T.CylinderGeometry(r-.025,r,.26,16,1,true).rotateX(PI/2).translate(0,0,-.16-i*.255),cloth[i%2])
     part.castShadow=true;sock.add(part)
   }
   sock.rotation.y=a+1.9;socks.push(sock)
 }
 let time=0
 return {root,update(dt){
   time+=dt
   socks.forEach((o,i)=>{o.rotation.x=-.22+.09*sin(time*2.3+i);o.rotation.y+=.0016*sin(time*.9+i)})
 }}
}

// Which way the sign in the middle of gate i points: at the gate after it. Mostly
// that is ahead, where an arrow shows only its tail, so most of "ahead" is left out
// and the turn, climb or dive stands out. Close to straight on it leans up, like the
// arrow on a road sign, or down when the next hoop is lower. `face` is the side turned to whoever
// arrives. The last gate of a trial has nothing after it: straight on.
export function signpost(gates,i,loop){
 const n=gates.length,g=gates[i],to=gates[loop?(i+1)%n:i+1],from=gates[loop?(i+n-1)%n:i-1]
 const at=o=>new T.Vector3(o.x,o.y??0,o.z),here=at(g),through=new T.Vector3(g.dx,g.dy,g.dz)
 const come=from?here.clone().sub(at(from)).normalize():through.clone(),way=to?at(to).sub(here).normalize():through
 way.addScaledVector(come,-.7*max(0,way.dot(come))).normalize()
 way.y+=max(0,way.dot(come)-.7)*(way.y<-.03?-2.2:2.2);way.normalize()
 const face=come.negate();face.y+=.35
 face.addScaledVector(way,-face.dot(way)).normalize()
 return {way,face}
}
// Hoops for one ring course or flight race, with a big arrow in each to the next one,
// plus a small arrow at the plane when the next hoop is out of view.
export function createHoops(){
 const root=new T.Group(),hoop=new T.TorusGeometry(RING+.12,.115,12,72),band=new T.TorusGeometry(RING+.12,.15,10,6,PI/7)
 const look=(color,glow,opacity)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.4,transparent:opacity<1,opacity,fog:false})
 const looks={next:look(0xff6a1f,1.5,1),after:look(0x46c8ff,.75,.85),later:look(0xdcefff,.3,.42),flash:look(0x8dffb0,2,1)}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,30,64,64,64)
 g.addColorStop(0,'#ff8a3c00');g.addColorStop(1,'#ff8a3c88');c.fillStyle=g;c.beginPath();c.arc(64,64,64,0,7);c.fill()
 const film=new T.Mesh(new T.CircleGeometry(RING,48),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}))
 const arrow=new T.Group(),head=new T.Mesh(new T.ConeGeometry(.17,.5,4).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xff7a2c,transparent:true,opacity:.95,depthTest:false}))
 head.scale.y=.45;head.renderOrder=5;arrow.add(head)
 // The big arrow in a hoop: a white arrow on a wider coloured one, tip along +z.
 const pointer=(grow,thick)=>{
   const s=new T.Shape(),k=grow
   for(const [i,[x,y]] of [[0,1.5+k*1.7],[1.3+k*1.7,.12-k],[.5+k,.12-k],[.5+k,-1.5-k],[-.5-k,-1.5-k],[-.5-k,.12-k],[-1.3-k*1.7,.12-k]].entries())i?s.lineTo(x,y):s.moveTo(x,y)
   return new T.ExtrudeGeometry(s,{depth:thick,bevelEnabled:false}).translate(0,0,-thick/2).rotateX(PI/2)
 }
 const plate=pointer(.2,.2),sign=pointer(0,.32)
 const signs={next:[look(0xff5a10,.9,.95),look(0xffffff,.9,.95)],after:[look(0x1f8fd0,.6,.9),look(0xffffff,.55,.9)],later:[look(0x5f9cc4,.3,.5),look(0xffffff,.3,.5)]}
 // Boost hoops: slim gold rings with chevrons that run through them.
 const goldRing=new T.TorusGeometry(GOLD+.08,.085,12,56),goldRim=new T.TorusGeometry(GOLD-.14,.03,8,56),chevron=new T.Shape()
 for(const [i,[x,y]] of [[-.62,-.34],[0,.2],[.62,-.34],[.62,0],[0,.54],[-.62,0]].entries())i?chevron.lineTo(x,y):chevron.moveTo(x,y)
 const arrowShape=new T.ShapeGeometry(chevron).rotateX(PI/2)
 const gold=new T.MeshStandardMaterial({color:0xf2b632,emissive:0xc77a08,emissiveIntensity:.7,roughness:.28,metalness:.85,fog:false}),spent=new T.MeshStandardMaterial({color:0x8dffb0,emissive:0x8dffb0,emissiveIntensity:1.6,fog:false})
 const streak=[0,1,2].map(()=>new T.MeshBasicMaterial({color:0xffd66b,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}))
 let event=null,meshes=[],boosts=[],time=0,flash=null
 const basis=new T.Matrix4(),v=new T.Vector3(),z=new T.Vector3(0,0,1)
 function show(scene,e){
   root.removeFromParent();arrow.removeFromParent()
   if(!e){event=null;return}
   scene.add(root,arrow)
   if(e===event)return
   event=e;flash=null;root.clear()
   meshes=e.gates.map((g,i)=>{
     if(!g.radius)return null
     const o=new T.Group(),ring=new T.Mesh(hoop)
     o.add(ring)
     // Candy stripes read as a hoop from any distance.
     for(let i=0;i<7;i++){const b=new T.Mesh(band);b.rotation.z=i*2*PI/7;o.add(b)}
     o.position.set(g.x,g.y,g.z);o.quaternion.setFromUnitVectors(z,v.set(g.dx,g.dy,g.dz))
     o.userData.size=g.radius/RING
     const {way,face}=signpost(e.gates,i,!e.ring),big=new T.Group()
     big.add(new T.Mesh(plate),new T.Mesh(sign))
     // The arrow stands in the course, not in the leaning hoop.
     big.quaternion.setFromRotationMatrix(basis.makeBasis(v.crossVectors(face,way),face,way))
     big.position.copy(o.position);big.userData.way=way
     o.userData.sign=big
     root.add(o,big);return o
   })
   boosts=(e.boosts??[]).map(g=>{
     const o=new T.Group();o.add(new T.Mesh(goldRing,gold),new T.Mesh(goldRim,gold))
     // Flat arrows on the floor of the hoop, pointing the way through.
     streak.forEach((m,i)=>{const a=new T.Mesh(arrowShape,m);a.position.set(0,-GOLD+.55,(i-1)*.75);o.add(a)})
     o.position.set(g.x,g.y,g.z);o.lookAt(g.x+g.dx,g.y+g.dy,g.z+g.dz)
     o.userData.glow=0;root.add(o);return o
   })
   root.add(film)
 }
 const white=look(0xfff6e4,.5,1)
 // next: index of the hoop to fly, or 0 before the start.
 // On a lap (`left` hoops to go) the numbers wrap round and hoop 0 is a hoop too.
 function update(dt,next,plane,cam,left){
   if(!event)return
   time+=dt
   const n=event.gates.length,laps=left!==undefined,aim=laps?left>0?next%n:-1:max(1,next)
   meshes.forEach((o,i)=>{
     if(!o)return
     // How many hoops from now. On a trial the first is also the last: draw one.
     const k=laps?aim<0?-1:(i-aim+n)%n:i-aim,size=o.userData.size
     const gone=k<0||laps&&k>=left||!laps&&k>0&&i===n-1&&aim===1
     o.visible=!gone||flash?.i===i
     const m=!k?looks.next:k===1?looks.after:looks.later
     o.children.forEach((q,j)=>{q.material=flash?.i===i?looks.flash:j&&!k?white:m;q.visible=!j||k<2})
     o.scale.setScalar(size*(k?1:1+.025*sin(time*5)))
     // The arrow nudges the way it points.
     const {sign}=o.userData,pair=!k?signs.next:k===1?signs.after:signs.later
     // Just flown: out of the way until the camera has left it behind.
     sign.visible=!gone&&!(k>1&&cam.position.distanceTo(o.position)<18)
     sign.children.forEach((q,j)=>q.material=pair[j])
     sign.scale.setScalar(size*1.25)
     sign.position.set(event.gates[i].x,event.gates[i].y,event.gates[i].z)
     if(!k){
       sign.position.addScaledVector(sign.userData.way,.22*sin(time*5))
       // Read by now: clear the view for flying through.
       const near=plane?plane.p.distanceTo(o.position):Infinity
       for(const m of pair)m.opacity=.95*min(1,max(.12,(near-3)/7))
     }
   })
   if(flash){
     flash.t+=dt;meshes[flash.i]?.scale.setScalar(meshes[flash.i].userData.size*(1+flash.t*1.7))
     if(flash.t>.32)flash=null
   }
   streak.forEach((m,i)=>m.opacity=.25+.7*max(0,sin(time*7-i*1.3)))
   for(const o of boosts){
     o.userData.glow=max(0,o.userData.glow-dt*1.6)
     o.children[0].material=o.children[1].material=o.userData.glow?spent:gold
     o.scale.setScalar(1+o.userData.glow*.25)
   }
   const g=event.gates[aim]
   film.visible=!!g
   if(g){film.position.set(g.x,g.y,g.z);film.quaternion.copy(meshes[aim].quaternion);film.scale.setScalar(g.radius/RING)}
   arrow.visible=!!g&&!!plane
   if(arrow.visible){
     // Only needed when the hoop is off to the side or behind.
     v.set(g.x,g.y,g.z).project(cam)
     const seen=v.z<1&&Math.abs(v.x)<.8&&Math.abs(v.y)<.8
     arrow.position.copy(plane.p);arrow.position.y+=1.25
     arrow.lookAt(2*arrow.position.x-g.x,2*arrow.position.y-g.y,2*arrow.position.z-g.z)
     head.material.opacity+=((seen?0:.95)-head.material.opacity)*(1-exp(-dt*8))
     arrow.visible=head.material.opacity>.03
   }
 }
 // One of everything a course can show, to get it ready behind the loading screen.
 const samples=()=>[[hoop,looks.next],[band,white],[hoop,looks.after],[film.geometry,film.material],[head.geometry,head.material],
   [goldRing,gold],[goldRim,spent],[arrowShape,streak[0]],[plate,signs.next[0]],[sign,signs.next[1]]].map(([g,m])=>new T.Mesh(g,m))
 return {show,update,samples,pass(i){flash={i,t:0}},boost(i){if(boosts[i])boosts[i].userData.glow=1},get event(){return event}}
}
