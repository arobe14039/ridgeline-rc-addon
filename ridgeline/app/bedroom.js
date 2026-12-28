// Playroom Speedway renderer: the room, its furniture and the stunt track.
// Every solid shape here mirrors a collider in playroom.js.
import {indexed} from './indexed.js'
import {follow,windows} from './lighting.js'
import {picture as load} from './pictures.js'
import {grain,planks,pools} from './surface.js'
import {nursery,lampPools,GAP} from './nursery.js'
import {openLarder} from './larder.js'
import {cartons,lanes} from './papercraft.js'
import {festoon} from './evening.js'
import {mote} from './weather.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {ways,WAY,inWay,railHeight,track,marks,jumps,loop,lane,rail,deck,bedTop,roomWidth,roomDepth,wallHeight,bed,chest,shelf,desk,beanBag,board,boardHalf,boardRise,
 blanket,blanketHeight,pillow,headboard,cartonJumps,giants,storybooks,playHeight,playItems} from './playroom.js'
import {stock} from './toys.js'
import {playthings} from './playthingscape.js'
import {playSounds} from './playthings.js'
import {floorPiano} from './pianoscape.js'
import {loose as gameToys,doorway} from './gamesroom.js'
import {gamesRoom} from './gamescape.js'
import {debris,legs,archHeights,archShift,boosters,trainAt} from './props.js'
import {drawDebris} from './debris.js'
import {dressTrials} from './stagescape.js'
import {byCourse} from './stages.js'
const {sin,cos,PI,abs,max,min,hypot,atan,atan2}=Math
export function* playroomSteps(){
 // `scene` holds what stays in this room, and is drawn only while the camera can see
 // into it. Light, trials and whatever can be pushed next door go into the world.
 const world=new T.Scene(),scene=new T.Group();world.add(scene)
 const image=file=>load(file,{repeat:false})
 world.background=new T.Color(0x3a2c30)
 world.fog=new T.FogExp2(0xb98f86,.0012)
 const pano=image('kitchen.jpg')
 pano.mapping=T.EquirectangularReflectionMapping
 // The photo is only seen in reflections. The room itself is built.
 world.environment=pano
 world.environmentRotation.y=1.9
 world.environmentIntensity=.42
 world.userData.studio={pano,panels:[[2.7,.7,8,5,0xfff0d4,7],[-1,.9,2,9,0xcfe4ff,4],[.6,1.35,3,3,0xfff4e2,4]]}
 // Late sun through the north windows, violet shade.
 const sun=new T.DirectionalLight(0xffc07c,5.5)
 sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-30,top:30,near:.5,far:120})
 sun.shadow.bias=-.0004;sun.shadow.normalBias=.045;sun.shadow.radius=2
 world.add(sun,sun.target,new T.HemisphereLight(0x99a2ee,0xc08a55,.85))
 windows(scene,{width:300,depth:300,height:29,pane:[23,31],wall:14})
 const fill=new T.DirectionalLight(0xa9b4ff,.4)
 fill.position.set(-12,14,16);world.add(fill)
 let seed=77
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 function paint(w,h,draw){
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   draw(canvas.getContext('2d'),w,h)
   const tex=new T.CanvasTexture(canvas)
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   return tex
 }
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,...props})
 const batches=new Map(),loose=[]
 let target=null
 function part(index){
   const group=new T.Group(),item=playItems[index]
   world.add(group)
   group.position.set(item.x,item.y,item.z)
   group.updateMatrix()
   group.userData.inverse=group.matrix.clone().invert()
   target=loose[index]=group
 }
 const endPart=()=>{target=null}
 // Build one loose object around its own origin.
 function piece(draw){
   target=new T.Group();target.userData.inverse=new T.Matrix4()
   draw()
   const parts=target.children.map(o=>({geometry:o.geometry,material:o.material}))
   target=null
   return parts
 }
 // Geometry arrives in world space and is merged per material.
 function put(g,m){
   if(target){
     g.applyMatrix4(target.userData.inverse)
     const mesh=new T.Mesh(g,m)
     mesh.castShadow=mesh.receiveShadow=true
     target.add(mesh)
     return
   }
   if(!batches.has(m))batches.set(m,[])
   batches.get(m).push(indexed(g))
 }
 const euler=new T.Euler(),matrix=new T.Matrix4()
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){
   put(g.applyMatrix4(matrix.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ')).setPosition(x,y,z)),m)
 }
 const box=(m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>add(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)
 const cylinder=(m,x,y,z,r,h,n=32,top=r)=>add(new T.CylinderGeometry(top,r,h,n),m,x,y,z)
 const ball=(m,x,y,z,r,sx=1,sy=1,sz=1)=>add(new T.SphereGeometry(r,32,20).scale(sx,sy,sz),m,x,y,z)
 const blob=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,2,64,64,64)
   g.addColorStop(0,'#2a140699');g.addColorStop(.6,'#2e180a40');g.addColorStop(1,'#34200e00')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })})
 const shade=(x,z,w,d,y=.02)=>add(new T.PlaneGeometry(w,d),blob,x,y,z,-PI/2)
 const white=mat(0xf6f3ea,{roughness:.55}),cream=mat(0xfff0cf),dark=mat(0x23282e,{roughness:.6})
 const red=mat(0xe0372b,{roughness:.42}),blue=mat(0x1f6fd0,{roughness:.4}),yellow=mat(0xffc21a,{roughness:.45})
 const green=mat(0x3fa652,{roughness:.5}),steel=mat(0xb9c0c4,{metalness:.8,roughness:.3})

 // ---- Shell: plank floor, papered walls, window and door -----------------
 const wood=image('oak.jpg')
 wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.anisotropy=8
 const lamplit=m=>pools(m,lampPools)
 const oak=lamplit(planks(grain(mat(0xffdcae,{map:wood,roughness:.42}),{scale:1.1,tone:.04,bump:.002,gloss:.2}),{width:5.6,long:52}))
 {
   const w=roomWidth+2*GAP,d=roomDepth+2*GAP,g=new T.PlaneGeometry(w,d).rotateX(-PI/2),uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/34,uv.getY(i)*d/70)
   const floor=new T.Mesh(g,oak);floor.receiveShadow=true;scene.add(floor)
 }
 let placed;const larder=openLarder(scene,blob,new Promise(done=>{placed=done}),'toys')
 const room=nursery(scene,{door:[doorway.z0,doorway.z1,doorway.high]})
 for(const [id,x,y,z,turn,k,tilt] of room.tops)larder.stand(id,x,y,z,turn,[k,k,k],tilt)
 {
   // String lights round the room, under the ceiling.
   const X=roomWidth/2+GAP-3,Z=roomDepth/2+GAP-3,y=70,loopOf=[]
   for(const [a,b,c,d] of [[-X,-Z,X,-Z],[X,-Z,X,Z],[X,Z,-X,Z],[-X,Z,-X,-Z]])for(let i=0;i<4;i++)loopOf.push([a+(c-a)*i/4,y,b+(d-b)*i/4])
   loopOf.push(loopOf[0]);festoon(scene,[loopOf],{gap:7.5,bulb:1,glow:8})
 }
 yield
 // ---- Furniture ------------------------------------------------------------
 // Boards with the grain along their longest side, at one size everywhere.
 const honey=grain(mat(0xe2a562,{map:wood,roughness:.5}),{scale:1.1,tone:.05,bump:.002,gloss:.2}),walnut=mat(0x9a6238,{map:wood,roughness:.5})
 function timber(m,x,y,z,w,h,d,r=.25,rx=0,ry=0,rz=0){
   const g=new RoundedBoxGeometry(w,h,d,2,min(r,w/2.1,h/2.1,d/2.1)),{position:P,normal:N,uv:U}=g.attributes,size=[w,h,d],long=size.indexOf(max(w,h,d)),shift=rand()
   for(let i=0;i<P.count;i++){
     const p=[P.getX(i),P.getY(i),P.getZ(i)],n=[abs(N.getX(i)),abs(N.getY(i)),abs(N.getZ(i))],face=n.indexOf(max(...n)),along=face===long?(long+1)%3:long
     U.setXY(i,shift+p[3-face-along]/15,shift*3+p[along]/52)
   }
   add(g,m,x,y,z,rx,ry,rz)
 }
 const turnedOn=(m,points,x,y,z,n=24,rx=0,ry=0,rz=0)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),m,x,y,z,rx,ry,rz)
 const brass=mat(0xd9a050,{metalness:.75,roughness:.32}),teal=mat(0x2f8a86,{roughness:.55}),tealDark=mat(0x1f5f5d,{roughness:.6}),coral=mat(0xd9583a,{roughness:.55}),mustard=mat(0xe0a02e,{roughness:.6}),kraft=mat(0xc4915a,{roughness:.9}),tape=mat(0x2a6fd0,{roughness:.6})
 const knob=(x,y,z,a,k=1)=>turnedOn(brass,[[0,0],[.42*k,0],[.36*k,.5*k],[.85*k,.9*k],[.8*k,1.4*k],[0,1.7*k]],x,y,z,16,PI/2,a)
 // Quilt: broad woven stripes with a few stars.
 const fabric=paint(512,512,(c,w,h)=>{
   c.fillStyle='#27467c';c.fillRect(0,0,w,h);c.fillStyle='#223c6b';for(let i=0;i<4;i++)c.fillRect(i*128,0,64,h)
   for(let i=0;i<16;i++){
     const x=32+i%4*128+(i>>2)%2*64,y=64+(i>>2)*128,r=i%5===2?26:18
     c.fillStyle=i%5===2?'#f0a23a':'#efdfba'
     c.beginPath();for(let k=0;k<10;k++){const a=k*PI/5,q=k%2?r*.46:r;c.lineTo(x+q*sin(a),y-q*cos(a))}c.fill()
   }
   c.strokeStyle='rgba(160,190,240,.16)';c.lineWidth=5;c.setLineDash([18,12]);for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,i*128+3);c.lineTo(w,i*128+3);c.stroke()}
 })
 const duvet=mat(0xffffff,{map:fabric,roughness:.95})
 // Bed: a honey frame with two drawers, a headboard of boards, thick bedding.
 const end=bed.z+bed.d/2
 timber(honey,bed.x,4.4,end-.6,bed.w,5.6,1.2);timber(honey,bed.x,4.4,bed.z-bed.d/2+.6,bed.w,5.6,1.2);timber(honey,bed.x+bed.w/2-.6,4.8,bed.z,1.2,6.4,bed.d)
 box(dark,bed.x,2.6,bed.z,bed.w-3,5,bed.d-3)
 for(const s of [-1,1]){timber(walnut,bed.x+s*13.6,4.3,end+.1,25,4.2,.6);for(const k of [-1,1])knob(bed.x+s*13.6+k*6,4.4,end+.4,0)}
 for(const x of [-1,1])for(const z of [-1,1])timber(walnut,bed.x+x*(bed.w/2-1.4),1.6,bed.z+z*(bed.d/2-1.4),2.4,3.2,2.4)
 {
   const {x,z,w,d,h}=headboard,n=6
   box(walnut,x,h/2,z,.4,h-2,d-3)
   for(let i=0;i<n;i++)timber(honey,x,h/2-.6,z+(i+.5-n/2)*(d-3)/n,w*.55,h-2,(d-3)/n-.24,.3)
   for(const s of [-1,1]){timber(walnut,x,h/2,z+s*(d/2-.9),w,h,1.8,.4);turnedOn(brass,[[0,0],[.9,0],[.6,.5],[1.05,1.3],[.8,2],[0,2.3]],x,h,z+s*(d/2-.9))}
   timber(walnut,x,h-1.4,z,w,2.4,d-2,.5);timber(walnut,x,10,z,w,1.6,d-2,.4)
 }
 box(white,bed.x+.6,9.2,bed.z,bed.w-1.6,5,bed.d-1.4,1.3)
 const cover=new RoundedBoxGeometry(bed.w-3,2.8,bed.d+.5,3,1.1)
 for(let i=0,{position:P,normal:N,uv:U}=cover.attributes;i<U.count;i++)U.setXY(i,P.getX(i)/18+(abs(N.getX(i))>.6?P.getY(i)/18:0),(P.getZ(i)+(abs(N.getZ(i))>.6?P.getY(i):0))/18)
 add(cover,duvet,bed.x+1.5,bedTop-1.4,bed.z+.1)
 box(cream,bed.x-15.4,bedTop-1.35,bed.z+.1,6,2.94,bed.d+.8,1.1)
 add(new RoundedBoxGeometry(pillow.w,pillow.h*2,pillow.d,6,pillow.h*.95).scale(1,1,1),white,pillow.x,bedTop,pillow.z)
 shade(bed.x,bed.z+bed.d/2+1.5,bed.w+4,7);shade(bed.x+bed.w/2+1.5,bed.z,7,bed.d+4)
 yield
 // Blanket slipping off the south side: the crawler climb.
 const drape=new T.PlaneGeometry(blanket.w,blanket.d,96,96).rotateX(-PI/2)
 for(let i=0,p=drape.attributes.position;i<p.count;i++)p.setY(i,.03+blanketHeight(p.getX(i),p.getZ(i)))
 for(let i=0,uv=drape.attributes.uv;i<uv.count;i++)uv.setXY(i,uv.getX(i)*blanket.w/18,uv.getY(i)*blanket.d/18)
 drape.computeVertexNormals();drape.translate(blanket.x,0,blanket.z)
 const throwMesh=new T.Mesh(drape,duvet);throwMesh.castShadow=throwMesh.receiveShadow=true;scene.add(throwMesh)
 yield
 // Toy chest: boards between corner posts, a lid with rope stays, full of toys.
 {
   const {x,z,w,d,h}=chest
   box(dark,x,h/2-1,z,w-2,h-2.4,d-2)
   for(let i=0;i<3;i++){const y=2+i*3.7;for(const s of [-1,1]){timber(honey,x,y+.1,z+s*(d/2-.6),w-2,3.4,1,.25);timber(honey,x+s*(w/2-.6),y+.1,z,1,3.4,d-2,.25)}}
   for(const a of [-1,1])for(const b of [-1,1]){timber(walnut,x+a*(w/2-.8),h/2,z+b*(d/2-.8),1.6,h,1.6,.3);for(const y of [2,h-2])for(const q of [0,1])add(new T.SphereGeometry(.26,10,8),brass,x+a*(w/2-(q?1.6:0))+0,y,z+b*(d/2-(q?0:1.6)))}
   for(const s of [-1,1]){timber(walnut,x,h-.6,z+s*(d/2-.7),w,1.2,1.4,.3);timber(walnut,x+s*(w/2-.7),h-.6,z,1.4,1.2,d,.3)}
   for(let i=0;i<4;i++)timber(honey,x-w/2-.1-i*.38,h+2+i*3.8,z,.9,3.7,d,.25,0,0,.1)
   for(const s of [-1,1])timber(walnut,x-w/2+.5,h+7.6,z+s*(d/2-3),.7,14.6,1.6,.25,0,0,.1)
   // Rope handles.
   for(const s of [-1,1])add(new T.TorusGeometry(2.4,.36,8,20,PI),cream,x,h-3.6,z+s*(d/2+.2),0,0,PI)
   box(mustard,x+w/2+.02,h*.56,z,.24,4.4,9.4,.2);add(new T.PlaneGeometry(8.6,3.8),plateText('TOYS',9,4,'#e0a02e','#5a2c1c'),x+w/2+.16,h*.56,z,0,PI/2)
   for(const [id,a,b,t,k,tilt,y] of [['trainset',-3,-3,1.1,1,.5,1],['rings',4,5,.4,1,.5,0],['castle',2,-3,.5,.8,-.5,0],['speedboat',-4,5,2.2,1.3,-.4,1.4],['trex',5,-1,2.4,.9,-.5,1]])larder.stand(id,x+a,h-2.6+y,z+b,t,[k,k,k],tilt)
   shade(x+w/2+1,z,6,d+4);shade(x,z-d/2-1,w+4,6)
 }
 // Bookcase: painted sides, honey shelves, open books, bins and toys.
 {
   const {x,z,w,d,h}=shelf,W=x-w/2,E=x+w/2,colors=[red,blue,yellow,green,teal,coral,mustard,cream]
   box(tealDark,E-.3,h/2,z,.6,h-.6,d-.4);for(let i=0;i<8;i++)box(teal,E+.02,h/2,z+(i-3.5)*(d-1)/8,.3,h-1,(d-1)/8-.3,.1)
   for(const s of [-1,0,1]){box(teal,x,h/2,z+s*(d/2-.6),w,h,1.2,.25)}
   for(let level=0;level<=5;level++){
     const y=level*10+.6;timber(honey,x,y,z,w+(level===5?.4:0),1.3,d-(level===5?-.4:1.4),.25)
     if(level===5)break
     for(const s of [-1,1]){
       const a=z+s*d/4-d/4+1.1,b=a+d/2-1.7,kind=(level*2+(s>0))%5,Y=y+.65
       if(kind===2){for(let i=0;i<2;i++){const u=a+(i+.5)*(b-a)/2;box([coral,mustard][i],x-.6,Y+3.2,u,w-1.6,6.4,(b-a)/2-1,.8);box(cream,x-.6,Y+5.8,u,w-1.5,.9,(b-a)/2-.9,.35);box(dark,W-.02+.1,Y+3.4,u,.3,.9,2.6,.1)}continue}
       let u=a,stop=kind%2?a+(b-a)*.62:b
       while(u<stop-2){const t=.9+rand()*1.1,tall=5.6+rand()*2.6,m=colors[Math.floor(rand()*8)],lean=rand()<.08?.12:0;box(m,W+3.2+rand()*.5,Y+tall/2,u+t/2,5.6,tall,t-.08,.14,lean);if(rand()<.5)box(m===cream?coral:cream,W+.36,Y+tall*.72,u+t/2,.1,.5,t*.66);u+=t+lean*6}
       if(kind%2){const c=(stop+b)/2;larder.stand(['rings','roller','triceratops','redplane'][(level+(s>0?2:0))%4],W+4,Y,c,-PI/2+.3,[1,1,1].map(k=>k*[1.1,.95,1.3,.7][(level+(s>0?2:0))%4]))}
     }
   }
   larder.stand('basket',x,h+.6,z-12,.2+PI/2,[1.1,1.1,1.1]);larder.stand('bear',x-.6,h+.6,z+2,-PI/2);larder.stand('robot',x,h+.6,z+13,PI/2,[1,1,1])
   shade(W-1.5,z,6,d+4);shade(E+1.5,z,6,d+4)
 }
 yield
 // Desk and chair: open underneath, legs are the only obstacles.
 {
   const {x,z,w,d,h}=desk
   timber(honey,x,h+.75,z,w,1.5,d,.35)
   for(const a of [-1,1])for(const b of [-1,1])turnedOn(walnut,[[0,0],[.8,0],[.95,1],[.8,1.6],[1.1,3],[1.1,h-1],[1.1,h],[0,h]],x+a*(w/2-1.4),0,z+b*(d/2-1.4),20)
   timber(walnut,x,h-1.4,z+d/2-1.4,w-4,2.6,.8);timber(walnut,x,h-1.4,z-d/2+1.4,w-4,2.6,.8);for(const a of [-1,1])timber(walnut,x+a*(w/2-1.4),h-1.4,z,.8,2.6,d-4)
   box(teal,x+9,h-2.4,z-d/2+.9,11,4,.6,.2);knob(x+9,h-2.4,z-d/2+.5,PI,.9)
   // Somebody was building a car here.
   larder.stand('sticks',x-13,h+1.5,z+3,.3);box(kraft,x+12,h+5,z+3,8,7,6,.2,0,.2);box(tape,x+12,h+8.55,z+3,1.5,.14,6.1,0,0,.2)
   box(cream,x-1,h+1.6,z-1,11,.12,8,0,0,.12);for(const [i,m] of [coral,mustard,blue].entries())add(new T.CylinderGeometry(.22,.22,5,8),m,x+3+i*1.3,h+1.75,z-3+i*.8,PI/2,.6+i*.5)
   turnedOn(teal,[[0,0],[2.6,0],[2.6,.5],[.4,.9],[.4,8]],x+6,h+1.5,z+4);add(new T.CylinderGeometry(.28,.28,7,10),teal,x+4.4,h+11.4,z+3,0,0,1.0)
   turnedOn(mat(0x2f8a86,{roughness:.5,side:T.DoubleSide}),[[.8,3],[1.2,2.8],[3.1,0]],x+1.6,h+10.6,z+2.2,24,-.2,0,-.35);ball(mat(0xffe0a8,{emissive:0xffb860,emissiveIntensity:2.4}),x+1.4,h+11.2,z+2.2,1.2)
   // Chair, pushed back from the desk.
   timber(honey,52,12.5,41,12.6,1.1,12.6,.45);box(coral,52,13.5,41,11,1.1,11,.5)
   for(const y of [18.4,22,25.2])timber(honey,52,y,35.5,11.4,y>25?2.2:1.5,.9,.4);
   for(const a of [-1,1])for(const b of [-1,1])b<0?timber(walnut,52+a*5.2,13.2,35.8,1.5,26.4,1.5,.5):turnedOn(walnut,[[0,0],[.55,0],[.8,8],[.8,12.2],[0,12.2]],52+a*5.2,0,46.2,16)
   for(const a of [-1,1])timber(walnut,52+a*5.2,9.6,41,.7,.9,10);
   // Waste basket: woven rings.
   for(let i=0;i<9;i++)add(new T.TorusGeometry(2.62+i*.075,.36,6,28),i%3===1?coral:kraft,66,.5+i*1,60,PI/2);turnedOn(dark,[[0,.3],[2.6,.3]],66,0,60);for(const [i,a] of [0,2,4].entries())add(new T.IcosahedronGeometry(1.5,0),cream,66+.9*cos(a),8+i*.4,60+.9*sin(a),i,a)
 }
 // Floor lamp: a round foot, a turned pole and a pleated shade.
 turnedOn(walnut,[[0,0],[2.2,0],[2.2,.5],[1.8,.9],[.7,1.3],[.42,2.4],[.42,20],[.75,20.6],[.42,21.2],[.38,40],[0,40]],70,0,-8,28)
 {
   const pleats=new T.CylinderGeometry(3.6,6.2,8,72,1,true),p=pleats.attributes.position
   for(let i=0;i<p.count;i++){const k=1+(i%2?.018:-.018);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}
   pleats.computeVertexNormals();add(pleats,mat(0xffdfa8,{emissive:0xffa850,emissiveIntensity:1.15,side:T.DoubleSide,roughness:.9}),70,43,-8)
   for(const [r,y] of [[6.25,39],[3.65,47]])add(new T.TorusGeometry(r,.2,6,48),coral,70,y,-8,PI/2)
   add(new T.CylinderGeometry(.05,.05,5,6),cream,72.4,37,-8);ball(coral,72.4,34.4,-8,.4)
 }
 // Bean bag: eight panels with piped seams and a dimple on top.
 {
   const sack=new T.SphereGeometry(1,96,28,0,2*PI,0,PI/2),p=sack.attributes.position
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=atan2(z,x),seam=abs(sin(a*4))
     const k=1-.045*(1-Math.sqrt(seam))*min(1,hypot(x,z)*2),low=y<.3?1+.03*sin(y/.3*PI):1
     p.setXYZ(i,x*k*low*beanBag.r,(y*k-.05*Math.exp(-(x*x+z*z)*14))*beanBag.h,z*k*low*beanBag.r)
   }
   sack.computeVertexNormals();add(sack,mat(0xe0a02e,{roughness:.95}),beanBag.x,0,beanBag.z)
   turnedOn(coral,[[1.1,-.3],[1.1,.1],[.9,.42],[0,.5]],beanBag.x,beanBag.h-.42,beanBag.z)
   for(let i=0;i<8;i++){const a=(i+.0)*PI/4,pts=[];for(let j=1;j<=12;j++){const t=PI/2*j/12;pts.push(new T.Vector3(beanBag.x+cos(a)*sin(t)*beanBag.r*.965,cos(t)*beanBag.h*.965+.02,beanBag.z+sin(a)*sin(t)*beanBag.r*.965))}put(new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.13,6),coral)}
 }
 shade(beanBag.x,beanBag.z,beanBag.r*2.7,beanBag.r*2.7)
 yield
 // Skateboard with a ruler leaning on the tail.
 const grip=mat(0x23262b,{roughness:1,side:T.DoubleSide})
 const plate=new T.PlaneGeometry(board.length,board.width,56,8).rotateX(-PI/2)
 for(let i=0,p=plate.attributes.position;i<p.count;i++){
   const u=p.getX(i)
   p.setXYZ(i,u,board.h+boardRise(u),p.getZ(i)*boardHalf(u)*2/board.width)
 }
 plate.computeVertexNormals();plate.translate(board.x,0,board.z)
 put(plate,grip)
 const maple=plate.clone().translate(0,-.3,0)
 put(maple,mat(0xe9b877,{map:wood,side:T.DoubleSide}))
 // Its edge: seven plies of maple, every other one dyed.
 {
   const rim=[],across=57,p=plate.attributes.position
   for(let i=0;i<across-1;i++)rim.push(i);for(let j=0;j<8;j++)rim.push(j*across+across-1);for(let i=across-1;i>0;i--)rim.push(8*across+i);for(let j=8;j>0;j--)rim.push(j*across)
   for(const [k,m] of [0xf0c78e,0xd2452f,0xe9b877,0xd2452f,0xf0c78e].map((c,k)=>[k,mat(c,{roughness:.5,side:T.DoubleSide})])){
     const pos=[],index=[];rim.forEach((v,i)=>{const n=(i+1)%rim.length;for(const d of [0,-.06])pos.push(p.getX(v),p.getY(v)-k*.06+d,p.getZ(v));index.push(i*2,i*2+1,n*2,n*2,i*2+1,n*2+1)})
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(index);g.computeVertexNormals();put(g,m)
   }
 }
 const urethane=mat(0xf4e04a,{roughness:.42}),cap=mat(0xe05a3a,{roughness:.45})
 for(const sx of [-1,1]){
   const x=board.x+sx*8.6
   // A truck: plate, rubber cushion and kingpin over a hanger that tapers to its axle.
   box(steel,x,1.9,board.z,1.86,.16,3.4,.06);turnedOn(cap,[[0,0],[.44,0],[.5,.08],[.5,.2],[.44,.28],[0,.28]],x,1.56,board.z,26);turnedOn(steel,[[0,0],[.2,0],[.2,.16],[0,.16]],x,.18,board.z,6)
   turnedOn(steel,[[0,-2.8],[.26,-2.8],[.3,-2.6],[.34,-1],[.62,-.5],[.66,0],[.62,.5],[.34,1],[.3,2.6],[.26,2.8],[0,2.8]],x,.95,board.z,24,PI/2)
   for(const u of [-.68,.68])for(const v of [-1.35,1.35])turnedOn(steel,[[0,-.07],[.12,-.05],[.12,0],[0,0]],x+u,1.82,board.z+v,10)
   for(const sz of [-1,1]){
     const z=board.z+sz*3.3,out=sz*PI/2
     // A wheel with round shoulders on a solid core, and a ball bearing in each
     // face of it: outer race, balls, inner race. The axle runs right through.
     turnedOn(urethane,[[.44,-.42],[.6,-.55],[.78,-.55],[.9,-.45],[.95,-.28],[.95,.28],[.9,.45],[.78,.55],[.6,.55],[.44,.42]],x,.95,z,44,out)
     turnedOn(cap,[[0,-.32],[.46,-.32],[.46,.32],[0,.32]],x,.95,z,36,out)
     for(const face of [out,-out]){
       turnedOn(cap,[[.46,.44],[.4,.45],[.385,.43],[.385,.3]],x,.95,z,36,face)
       turnedOn(steel,[[.385,.3],[.385,.43],[.37,.45],[.31,.45],[.295,.43],[.295,.3]],x,.95,z,36,face)
       turnedOn(steel,[[.2,.3],[.2,.43],[.185,.45],[.1,.45]],x,.95,z,30,face)
       for(let i=0;i<8;i++){const a=i*PI/4;add(new T.SphereGeometry(.056,12,8),steel,x+cos(a)*.247,.95+sin(a)*.247,z+Math.sign(face)*.385)}
     }
     turnedOn(steel,[[0,.44],[.17,.44],[.17,.49],[0,.49]],x,.95,z,26,out);turnedOn(steel,[[0,.49],[.155,.49],[.155,.6],[.12,.63],[0,.63]],x,.95,z,6,out);turnedOn(steel,[[0,-.6],[.1,-.6],[.1,.7],[.08,.73],[0,.73]],x,.95,z,20,out)
   }
 }
 const ruler=mat(0xffffff,{map:paint(512,128,(c,w,h)=>{
   c.fillStyle='#ffd447';c.fillRect(0,0,w,h);c.fillStyle='#3a2d12'
   for(let i=0;i<64;i++)c.fillRect(i*8,0,2,i%8?i%4?18:30:46)
   c.font='bold 30px sans-serif';for(let i=1;i<8;i++)c.fillText(i*5,i*64-12,84)
 }),roughness:.4})
 box(ruler,board.x+board.length/2+4.5,1.6,board.z,9.7,.18,4.4,.05,0,0,-atan(.36))
 shade(board.x,board.z,board.length+3,board.width+3)
 yield
 // Storybooks.
 const pages=mat(0xfff0d0,{roughness:.9})
 storybooks.forEach(([x,z,w,d,y],i)=>{
   const m=[blue,coral,teal,mustard,green,red][i]
   box(pages,x,y-.575,z,w-.3,.85,d-.3,.05)
   for(const dy of [-1.07,-.08])box(m,x,y+dy,z,w,.14,d,.05)
   box(m,x-w/2+.1,y-.575,z,.22,1.1,d,.08)
 })
 shade(22,57.5,21,17)

 yield
 // ---- Stunt track ------------------------------------------------------------
 const plastic=grain(new T.MeshPhysicalMaterial({color:0xff4a06,roughness:.4,clearcoat:.5,clearcoatRoughness:.22}),{scale:2.2,tone:.05,bump:.0035,gloss:.3})
 const joiner=mat(0x1859c9,{roughness:.4}),strut=mat(0x2a7de0,{roughness:.45})
 // Extrude the channel profile along a list of frames {c, a, b, half, wallL, wallR, v}.
 function ribbon(frames){
   const position=[],uv=[],index=[]
   frames.forEach((f,i)=>{
     const H=f.half,K=H+rail,l=f.wallL,r=f.wallR
     const profile=[[H,0,-H,0],[-H,0,-H,l],[-H,l,-K,l],[-K,l,-K,-deck],[-K,-deck,K,-deck],[K,-deck,K,r],[K,r,H,r],[H,r,H,0]]
     profile.forEach(([u0,h0,u1,h1],e)=>{
       for(const [u,h,k] of [[u0,h0,0],[u1,h1,1]]){
         position.push(f.c.x+f.a.x*u+f.b.x*h,f.c.y+f.a.y*u+f.b.y*h,f.c.z+f.a.z*u+f.b.z*h)
         uv.push(e?.05+k*.05:.2+k*.6,f.v)
       }
       if(i+1<frames.length){
         const n=(i*8+e)*2,m=n+16
         index.push(n,m,n+1,n+1,m,m+1)
       }
     })
   })
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(position,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(index);g.computeVertexNormals()
   return g
 }
 const up=new T.Vector3(0,1,0)
 const frames=track.map(points=>{
   let travelled=0
   return points.map((p,i)=>{
     const q=points[min(points.length-1,i+1)],o=points[max(0,i-1)]
     const dx=q.x-o.x,dz=q.z-o.z,span=hypot(dx,dz)
     if(i)travelled+=hypot(p.x-o.x,p.z-o.z)
     const open=p.y<1&&inWay(p.x,p.z)
     return {c:new T.Vector3(p.x,p.y,p.z),a:new T.Vector3(-dz/span,p.bank,dx/span),b:up,half:p.half,
       open,wallL:open?0:railHeight(p.bank,-1),wallR:open?0:railHeight(p.bank,1),v:travelled/6,
       dx:dx/span,dz:dz/span,slope:(q.y-o.y)/span,bank:p.bank,boost:p.boost,travelled}
   })
 })
 // Oriented box on a track frame: x along the deck, z across it.
 const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3()
 function mount(g,m,f,lat=0,lift=0,along=0){
   X.set(f.dx,f.slope,f.dz).normalize();Z.set(-f.dz,f.bank,f.dx).normalize();Y.crossVectors(Z,X).normalize()
   Z.crossVectors(X,Y)
   put(g.applyMatrix4(matrix.makeBasis(X,Y,Z).setPosition(
     f.c.x+f.dx*along-f.dz*lat,f.c.y+f.bank*lat+lift,f.c.z+f.dz*along+f.dx*lat)),m)
 }
 for(const [run,list] of frames.entries()){
   const body=new T.Mesh(ribbon(list),plastic)
   body.castShadow=body.receiveShadow=true;scene.add(body)
   for(const [i,f] of list.entries()){
     if(i%100===0)yield
     const K=f.half+rail
     // Blue joiners clip round the channel from below.
     if(i%24===12||i===0||i===list.length-1){
       mount(new T.BoxGeometry(1.1,.1,2*K+.3),joiner,f,0,-deck-.04)
       if(!f.open)for(const s of [-1,1])mount(new RoundedBoxGeometry(1.1,deck+.5,.16,1,.04),joiner,f,s*(K+.07),.16-deck/2)
     }
     if(i%10!==5)continue
     // Trestles wherever the deck leaves the ground, unless another deck is below.
     const brace=legs[run].filter(leg=>leg.i===i)
     for(const {x,z,top,ground} of brace){
       box(strut,x,(top+ground)/2,z,.5,top-ground,.5,.08)
       box(joiner,x,ground+.08,z,1.3,.16,1.3,.05)
     }
     if(brace.length)mount(new T.BoxGeometry(.6,.3,2*K+1.3),strut,f,0,-deck-.15)
   }
 }
 // Gates in the rails: a ramp up to the deck on either side, arrows on it, and
 // a post with a pennant at each end of the rails.
 for(const g of ways){
   const f={c:new T.Vector3(g.x,deck,g.z),dx:g.dx,dz:g.dz,slope:0,bank:0},K=lane/2+rail,lean=atan(deck/WAY.ramp)
   for(const s of [-1,1]){
     const wedge=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0,-deck),new T.Vector2(WAY.ramp,-deck),new T.Vector2(0,0)]),{depth:g.half*2,bevelEnabled:false}).translate(0,0,-g.half)
     mount(wedge.rotateY(-s*PI/2),joiner,f,s*K)
     for(const at of [-2.2,0,2.2])for(const e of [-1,1])mount(new T.BoxGeometry(.24,.02,.95).rotateY(e*.75).translate(e*.3,0,0).rotateX(s*lean),yellow,f,s*(K+WAY.ramp*.5),.012-deck/2,at)
     for(const e of [-1,1]){
       const at=e*(g.half+.2),lat=s*(lane/2+rail/2)
       mount(new T.LatheGeometry([[0,0],[.1,0],[.1,2],[.07,2.04],[.07,2.1],[.15,2.18],[.17,2.28],[.13,2.4],[0,2.44]].map(p=>new T.Vector2(...p)),20),cream,f,lat,0,at)
       mount(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0,1.94),new T.Vector2(1,1.62),new T.Vector2(0,1.3)]),{depth:.04,bevelEnabled:false}).rotateY(e>0?0:PI).translate(e*.09,0,e>0?-.02:.02),[teal,mustard][(e>0)^(s>0)?1:0],f,lat,0,at)
     }
   }
 }
 // The loop: same channel wrapped round the rail path.
 const ring=[]
 for(let i=0;i<=96;i++){
   const phi=i/96*2*PI
   ring.push({c:new T.Vector3(loop.x+loop.radius*sin(phi),loop.y+loop.radius*(1-cos(phi)),loop.z+loop.shift*(phi-sin(phi))/(2*PI)),
     a:new T.Vector3(0,0,1),b:new T.Vector3(-sin(phi),cos(phi),0),half:lane/2,wallL:.34,wallR:.34,v:i/12})
 }
 const hoop=new T.Mesh(ribbon(ring),plastic)
 hoop.castShadow=hoop.receiveShadow=true;scene.add(hoop)
 const lz=loop.z+loop.shift/2,top=loop.y+2*loop.radius+deck
 // One tower on the wall side keeps the stunt camera's view clear.
 const tower=lz-loop.shift/2-lane/2-1.2
 box(strut,loop.x,(top+.9)/2,tower,1.3,top+.9,1.1,.15)
 box(joiner,loop.x,top+.75,(tower+lz)/2+2.2,1.5,.9,lz-tower+5,.2)
 box(joiner,loop.x,.12,lz,9,.24,loop.shift+lane+4.6,.1)
 function plateText(text,w,h,back,ink,sub){
   return mat(0xffffff,{roughness:.5,map:paint(512,Math.round(512*h/w),(c,W,H)=>{
     c.fillStyle=back;c.fillRect(0,0,W,H)
     c.strokeStyle=ink;c.lineWidth=10;c.strokeRect(12,12,W-24,H-24)
     c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
     c.font='italic 800 '+Math.round(H*(sub?.5:.66))+'px B, sans-serif';c.fillText(text,W/2,H*(sub?.4:.54),W-60)
     if(sub){c.font='800 '+Math.round(H*.2)+'px B, sans-serif';c.fillText(sub,W/2,H*.8,W-60)}
   })})
 }
 add(new T.PlaneGeometry(9,2.2),plateText('THE LOOP',9,2.2,'#ffd21f','#1b2430'),loop.x-.8,top+2.1,lz,0,-PI/2)
 box(joiner,loop.x-.5,top+2.1,lz,.5,2.6,9.4,.1)
 // Arch over the deck at a named mark, facing oncoming cars.
 function arch(name,text,back,ink,lights=false){
   const along=archShift(name),height=archHeights[name]
   const m=marks[name],f={c:new T.Vector3(m.x+m.dx*along,m.y,m.z+m.dz*along),dx:m.dx,dz:m.dz,slope:0,bank:0}
   const K=lane/2+rail+.55
   for(const s of [-1,1]){
     mount(new RoundedBoxGeometry(.7,height,.7,1,.1),joiner,f,s*K,height/2-deck)
     mount(new RoundedBoxGeometry(1.5,.3,1.5,1,.05),strut,f,s*K,-deck+.15)
   }
   mount(new RoundedBoxGeometry(.8,1.9,2*K+1.4,1,.12),joiner,f,0,height+.5)
   const sign=plateText(text,2*K+.6,1.5,back,ink)
   for(const s of [-1,1])mount(new T.PlaneGeometry(2*K+.6,1.5).rotateY(s*PI/2),sign,f,0,height+.5,s*.42)
   if(lights)for(const [i,color] of [[-1,0xff3b30],[0,0xffcc00],[1,0x34c759]])
     mount(new T.SphereGeometry(.34,16,12),mat(color,{emissive:color,emissiveIntensity:1.6}),f,i*1.1,height-.75,-.5)
 }
 for(const [name,title] of [['whoops','WHOOPS ×7'],['double','DOUBLE'],['triple','TRIPLE'],['plunge','SKY DIVE'],['rollers','ROLLERS'],['bigAir','BIG AIR'],['switch','SNAKE RUN']]){
   arch(name,title,name==='plunge'?'#1962d5':'#22234a','#ffdf44')
 }
 // Each jump gets a striped crown and alternating rail tabs. Concentric
 // hoops frame the long jumps without obstructing the landing zone.
 for(const j of jumps){
   const f={...j,c:new T.Vector3(j.x,j.y,j.z),bank:0,slope:0}
   for(const side of [-1,1]){
     mount(new T.BoxGeometry(1.1,.12,.29),j.i%2?blue:yellow,f,side*4.3,.38)
     mount(new T.BoxGeometry(.36,.025,2.2),white,f,side*2.92,.014)
   }
   if(j.length>=10){
     mount(new T.TorusGeometry(5.1,.27,8,40,PI).rotateY(PI/2),blue,f)
     mount(new T.TorusGeometry(4.84,.095,6,40,PI).rotateY(PI/2),yellow,f)
     for(const side of [-1,1])mount(new T.BoxGeometry(1.3,j.y+.24,1),joiner,f,side*5.1,-j.y/2)
   }
 }
 // Red and white curbing traces the banking through the outer bends.
 for(const f of frames[1])if((abs(f.c.x)>85||abs(f.c.z)>75)&&abs(f.bank)>.055){
   const outside=Math.sign(f.bank)
   mount(new T.BoxGeometry(.52,.065,.29),Math.floor(f.travelled/2)%2?white:red,f,outside*(f.half-.16),.035)
 }
 arch('start','START','#1b2430','#ffffff',true)
 arch('drop','MEGA DROP','#ffd21f','#1b2430')
 arch('launch','GAP JUMP','#e0372b','#ffffff')
 arch('hairpin','WALL RIDE','#1859c9','#ffffff')
 yield
 // Chequered start line and chevrons.
 const chequer=mat(0xffffff,{roughness:.6,map:paint(256,64,(c,w,h)=>{
   for(let i=0;i<16;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#fff':'#15191e';c.fillRect(i*16,j*16,16,16)}
 })})
 const chevron=mat(0xffffff,{transparent:true,roughness:.6,map:paint(256,128,(c,w,h)=>{
   c.strokeStyle='#fff';c.lineWidth=20;c.lineJoin='miter'
   for(const x of [40,110,180]){c.beginPath();c.moveTo(x,14);c.lineTo(x+48,64);c.lineTo(x,114);c.stroke()}
 })})
 const decal=(name,along,g,m)=>{
   const k=marks[name]
   add(g.rotateX(-PI/2),m,k.x+k.dx*along,k.y+.012,k.z+k.dz*along,0,atan2(-k.dz,k.dx))
 }
 decal('start',3,new T.PlaneGeometry(1.3,lane),chequer)
 yield
 // Boosters: housings, an arch and two spinning foam wheels.
 const foam=mat(0xffe23a,{roughness:.8,map:paint(128,128,c=>{
   c.fillStyle='#ffe23a';c.fillRect(0,0,128,128);c.fillStyle='#d99a00'
   for(let i=0;i<8;i++){c.save();c.translate(64,64);c.rotate(i*PI/4);c.fillRect(-5,10,10,54);c.restore()}
 })})
 const glow=mat(0x8fe6ff,{emissive:0x35c8ff,emissiveIntensity:2.2})
 const wheels=[]
 for(const name of boosters){
   const k=marks[name],f={c:new T.Vector3(k.x+k.dx*1.5,k.y,k.z+k.dz*1.5),dx:k.dx,dz:k.dz,slope:0,bank:0}
   const K=lane/2+rail
   for(const s of [-1,1]){
     mount(new RoundedBoxGeometry(3.6,2.3,2,2,.25),joiner,f,s*(K+1.25),1.15-deck)
     mount(new RoundedBoxGeometry(3,.25,.25,1,.08),glow,f,s*(K+.22),1.5)
     const wheel=new T.Mesh(new T.CylinderGeometry(1.05,1.05,.8,28),foam)
     wheel.position.set(f.c.x-f.dz*s*(K+.82),f.c.y+.62,f.c.z+f.dx*s*(K+.82))
     wheel.castShadow=true;wheel.userData.spin=s*16
     scene.add(wheel);wheels.push(wheel)
   }
   mount(new RoundedBoxGeometry(3.6,1.5,2*K+4.5,2,.2),joiner,f,0,3.9)
   const sign=plateText('TURBO',2*K+2,1.2,'#15191e','#5fd8ff')
   for(const s of [-1,1])mount(new T.PlaneGeometry(2*K+2,1.2).rotateY(s*PI/2),sign,f,0,3.9,s*1.82)
   for(const s of [-1,1])mount(new RoundedBoxGeometry(.5,1.4,.5,1,.1),joiner,f,s*(K+1.25),2.9)
   decal(name,-2.6,new T.PlaneGeometry(3.6,2.6),chevron)
   decal(name,5.4,new T.PlaneGeometry(3.6,2.6),chevron)
 }
 // One whole texture per face, whatever the box size.
 function faceUV(g){
   const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
   g.computeBoundingBox()
   const b=g.boundingBox,size=b.getSize(new T.Vector3())
   for(let i=0;i<p.count;i++){
     const ax=abs(n.getX(i)),ay=abs(n.getY(i)),az=abs(n.getZ(i))
     const x=(p.getX(i)-b.min.x)/size.x,y=(p.getY(i)-b.min.y)/size.y,z=(p.getZ(i)-b.min.z)/size.z
     if(ay>=ax&&ay>=az)uv.setXY(i,x,1-z)
     else if(ax>=az)uv.setXY(i,n.getX(i)>0?1-z:z,y)
     else uv.setXY(i,n.getZ(i)>0?x:1-x,y)
   }
   return g
 }
 const kit={T,scene,put,add,box,faceUV,cylinder,ball,mat,paint,shade,part,endPart,rand,plateText,RoundedBoxGeometry,
   white,cream,dark,red,blue,yellow,green,steel,wood,joiner,strut}
 yield
 const {animate,models}=stock(kit)
 yield
// Parked cars are scans; the rest is drawn here.
 const garage=[['carred',1.64],['police',1.43],['caryellow',1.74],['cargreen',1.67],['taxi',1.43],['bus',.91]]
 const own=debris[2].slice(0,-gameToys.length),drawn=drawDebris(world,own.filter(o=>o.kind!=='car'),spec=>piece(()=>models[spec.kind](spec)))
 const fixed=scene.children.length
 const parked=larder.loose(own.filter(o=>o.kind==='car').map(spec=>{
   const [id,k]=garage[spec.tint]
   return {...spec,id,lift:0,wide:1,place:new T.Matrix4().makeRotationY(PI/2).scale(new T.Vector3(k,k,k))}
 }),playHeight)
 world.add(...scene.children.slice(fixed))
 const line=[parked.values(),drawn.values()],props=own.map(spec=>line[spec.kind==='car'?0:1].next().value)
 for(const [id,x,z,turn,k,w,d] of giants)if(k){larder.stand(id,x,0,z,turn,[k,k,k]);shade(x,z,(w+1)*2,((d||w)+1)*2)}
 yield
 const play=playthings({...kit,timber,honey,walnut,larder}),keys=floorPiano({...kit,walnut})
 yield
 // On the corner of the bed.
 larder.stand('bear',-24,bedTop,-60,.4,[1.18,1.18,1.18])
 // Cardboard jumps with lanes of tape before and after, and tape on the floor.
 cartons(kit,cartonJumps)
 {
   const {tape,strip,arrow}=lanes(kit)
   for(const {x,z,w,line} of cartonJumps){
     const e=z+line.at(-1)[0]
     for(const s of [-1,1])for(let v=1;v<8;v+=1.7){const a=w/2+.2+v*.14,b=a+.15;strip(tape,x+s*a,z-v,x+s*b,z-v-1.05);strip(tape,x+s*a,e+v,x+s*b,e+v+1.05)}
     for(const v of [2,3.4])arrow(x,z-v,PI/2);arrow(x,e+3,PI/2)
   }
   // Parking bays for the big toys.
   for(const [,x,z,,,w,d] of giants){const a=w+1.6,b=(d||w)+1.6;for(const s of [-1,1])for(const t of [-1,1]){strip(tape,x+s*a,z+t*b,x+s*(a-2.4),z+t*b);strip(tape,x+s*a,z+t*b,x+s*a,z+t*(b-2.4))}}
 }
 // Two wooden planes on strings under the ceiling, always circling.
 const flyers=[['woodplane',34,46,17,56,3.2],['redplane',-14,-88,19,54,1.1]].map(([id,x,z,r,y,k])=>{const o=larder.model(id,new T.Matrix4().makeScale(k,k,k));scene.add(o);return [o,x,z,r,y]})
 const train=[0,1,2].map(()=>({x:0,z:0,r:.85,y0:-.3,y1:1.9}))
 for(const [m,parts] of batches){
   yield
   const item=new T.Mesh(mergeGeometries(parts),m)
   item.castShadow=item.receiveShadow=m!==blob
   if(m===blob)item.renderOrder=1
   scene.add(item)
 }
 const games=yield* gamesRoom(world,{blob,larder})
 placed()
 props.push(...games.props.items)
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1500},()=>[(rand()-.5)*roomWidth,rand()*26,(rand()-.5)*roomDepth]).flat(),3))
 const flecks=new T.Points(dust,mote(new T.PointsMaterial({size:.05,color:0xfff0c8,transparent:true,opacity:.5,depthWrite:false})))
 scene.add(flecks)
 let time=0
 const trialScene=dressTrials(world,2,(x,z)=>byCourse[2].without(()=>playHeight(x,z,1,-Infinity)))
 // Each room is seen from the other one only through the doorway.
 const way=new T.Box3(new T.Vector3(doorway.x0,0,doorway.z0),new T.Vector3(doorway.x1,doorway.high,doorway.z1)),view=new T.Frustum(),look=new T.Matrix4(),eye=new T.Vector3()
 world.userData.whole=false
 world.onBeforeRender=(gl,_,camera)=>{
   if(world.userData.whole){scene.visible=games.scene.visible=true;return}
   eye.setFromMatrixPosition(camera.matrixWorld)
   const through=view.setFromProjectionMatrix(look.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsBox(way)
   scene.visible=through||eye.x<doorway.x1;games.scene.visible=through||eye.x>doorway.x0
 }
 return {scene:world,height:playHeight,solid:playHeight,loose,items:playItems,props,train,spots:playSounds,touch(...now){keys.touch(...now);games.props.touch(...now)},update(dt,x=0,z=0){
   trialScene.update()
   follow(sun,x,z,17,32,-31)
   time+=dt
   flecks.position.set(.6*sin(time*.4),.3*sin(time*.6),.3*cos(time*.55))
   for(const w of wheels)w.rotation.y+=w.userData.spin*dt
   animate(time);play(time);room.update(time);games.update(time,dt,x,z)
   flyers.forEach(([o,x,z,r,y],i)=>{const a=time*(i?-.24:.3)+i*2;o.position.set(x+r*cos(a),y+1.2*sin(time*.7+i),z+r*sin(a));o.rotation.set(0,-a+(i?PI:0),i?-.35:.35,'YXZ')})
   train.forEach((o,i)=>{const at=trainAt(time,i);o.x=at.x;o.z=at.z})
   Object.assign(playSounds[2],{x:train[0].x,z:train[0].z})
 }}
}
