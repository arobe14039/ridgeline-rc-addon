// Playroom Speedway renderer: the room, its furniture and the stunt track.
// Every solid shape here mirrors a collider in playroom.js.
import {follow,windows} from './lighting.js'
import {picture as load} from './pictures.js'
import {grain} from './surface.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {track,marks,jumps,loop,lane,rail,deck,bedTop,roomWidth,roomDepth,wallHeight,bed,chest,shelf,desk,beanBag,board,
 blanket,blanketHeight,pillow,storybooks,playHeight,playItems} from './playroom.js'
import {stock} from './toys.js'
import {debris,legs,archHeights,archShift,boosters,trainAt} from './props.js'
import {drawDebris} from './debris.js'
import {dressTrials} from './stagescape.js'
import {byCourse} from './stages.js'
const {sin,cos,PI,abs,max,min,hypot,atan,atan2}=Math
export function* playroomSteps(){
 const scene=new T.Scene()
 const image=file=>load(file,{repeat:false})
 scene.background=new T.Color(0xdfe9ee)
 scene.fog=new T.FogExp2(0xf6e8d4,.0026)
 const pano=image('kitchen.jpg')
 pano.mapping=T.EquirectangularReflectionMapping
 scene.environment=pano
 scene.environmentRotation.y=1.9
 scene.environmentIntensity=.5
 scene.userData.studio={pano,panels:[[2.7,.7,8,5,0xfff0d4,7],[-1,.9,2,9,0xcfe4ff,4],[.6,1.35,3,3,0xfff4e2,4]]}
 // Morning sun through the north window.
 const sun=new T.DirectionalLight(0xffdcae,5)
 sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-30,top:30,near:.5,far:120})
 sun.shadow.bias=-.0004;sun.shadow.normalBias=.045;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0xf4f8ff,0xdcae80,.16))
 windows(scene,{width:300,depth:300,height:29,pane:[23,31]})
 const fill=new T.DirectionalLight(0xc4e2ff,.35)
 fill.position.set(-12,14,16);scene.add(fill)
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
   scene.add(group)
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
   batches.get(m).push(g.index?g.toNonIndexed():g)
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
 const planks=[]
 for(let x=-roomWidth/2;x<roomWidth/2;x+=3){
   let z=-roomDepth/2-rand()*24
   while(z<roomDepth/2){
     const length=18+rand()*16,z0=max(z,-roomDepth/2),z1=min(z+length,roomDepth/2)
     z+=length
     if(z1-z0<.2)continue
     const g=new T.PlaneGeometry(2.93,z1-z0-.07).rotateX(-PI/2).translate(x+1.5,0,(z0+z1)/2)
     const uv=g.attributes.uv,u0=rand(),v0=rand(),tone=.8+rand()*.24
     for(let i=0;i<uv.count;i++)uv.setXY(i,u0+uv.getX(i)*.09,v0+uv.getY(i)*(z1-z0)/70)
     g.setAttribute('color',new T.Float32BufferAttribute(Array(12).fill(0).map((_,i)=>tone*[1,.93,.84][i%3]),3))
     planks.push(g.toNonIndexed())
   }
 }
 const floor=new T.Mesh(mergeGeometries(planks),grain(mat(0xecd0ac,{map:wood,bumpMap:wood,bumpScale:.08,roughness:.36,vertexColors:true}),{scale:1.1,tone:.1,bump:.004,gloss:.34}))
 floor.receiveShadow=true;scene.add(floor)
 add(new T.PlaneGeometry(roomWidth,roomDepth),mat(0x3a2414),0,-.03,0,-PI/2)
 const paper=paint(512,512,(c,w,h)=>{
   c.fillStyle='#c3d9e8';c.fillRect(0,0,w,h)
   for(let i=0;i<26;i++){
     const x=(i*197)%512,y=(i*331)%512,r=5+(i%4)*2.5
     c.fillStyle=i%3?'#ffffffb8':'#ffd76ad0'
     c.beginPath()
     for(let k=0;k<10;k++){const a=k*PI/5,q=k%2?r*.45:r;c.lineTo(x+q*sin(a),y-q*cos(a))}
     c.fill()
   }
   for(let i=0;i<9000;i++){c.fillStyle=rand()<.5?'#ffffff16':'#40608012';c.fillRect(rand()*w,rand()*h,2,2)}
 })
 const wallpaper=mat(0xffffff,{map:paper,roughness:.92})
 const dado=mat(0x86b3d6,{roughness:.75})
 const W=roomWidth/2,D=roomDepth/2
 function wall(x,z,turn,length){
   const upper=new T.PlaneGeometry(length,wallHeight-22)
   const uv=upper.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*length/26,uv.getY(i)*(wallHeight-22)/26)
   add(upper,wallpaper,x,22+(wallHeight-22)/2,z,0,turn)
   add(new T.PlaneGeometry(length,22),dado,x,11,z,0,turn)
   const out=.3
   box(white,x+out*sin(turn),22,z+out*cos(turn),length,1.1,.7,.2,0,turn)
   box(white,x+out*sin(turn),1.7,z+out*cos(turn),length,3.4,.6,.2,0,turn)
 }
 wall(0,-D,0,roomWidth);wall(0,D,PI,roomWidth);wall(-W,0,PI/2,roomDepth);wall(W,0,-PI/2,roomDepth)
 add(new T.PlaneGeometry(roomWidth,roomDepth),white,0,wallHeight,0,PI/2)
 // Window: a bright pane, white frame and striped curtains.
 const sky=new T.MeshBasicMaterial({map:paint(256,256,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h)
   g.addColorStop(0,'#bfe2ff');g.addColorStop(.55,'#f1f8ff');g.addColorStop(1,'#fff3d6')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.fillStyle='#8fbf7a'
   for(let i=0;i<9;i++){c.beginPath();c.arc(i*34-6,h+14-((i*37)%30),46,0,7);c.fill()}
 }),toneMapped:false})
 add(new T.PlaneGeometry(40,34),sky,28,41,-D+.12)
 for(const [x,y,w,h] of [[28,58.6,43,1.8],[28,23.4,45,2.2],[7.4,41,1.8,36],[48.6,41,1.8,36],[28,41,1.2,34],[28,41,40,1.2]])box(white,x,y,-D+.5,w,h,1.1,.3)
 const stripe=paint(256,256,(c,w,h)=>{
   c.fillStyle='#f4efe2';c.fillRect(0,0,w,h)
   c.fillStyle='#e8553d';for(let i=0;i<4;i++)c.fillRect(i*64,0,26,h)
   c.fillStyle='#2f6fb5';for(let i=0;i<4;i++)c.fillRect(i*64+36,0,8,h)
 })
 const cloth=mat(0xffffff,{map:stripe,roughness:.95,side:T.DoubleSide})
 for(const s of [-1,1]){
   const g=new T.PlaneGeometry(9,42,36,1),pos=g.attributes.position
   for(let i=0;i<pos.count;i++)pos.setZ(i,.7*sin(pos.getX(i)*2.6)+.25*sin(pos.getX(i)*5.1))
   g.computeVertexNormals()
   add(g,cloth,28+s*26,40,-D+1.6)
 }
 add(new T.CylinderGeometry(.45,.45,66,12),steel,28,61.4,-D+1.6,0,0,PI/2)
 // Sun patch: four soft panes on the floor.
 const pane=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.2,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,30,64,64,64)
   g.addColorStop(0,'#ffe9b8');g.addColorStop(1,'#000')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })})
 for(const i of [-1,1])for(const j of [-1,1]){
   const g=new T.PlaneGeometry(19,14).rotateX(-PI/2)
   const m=new T.Mesh(g,pane);m.position.set(11+i*10.4,.045,-30+j*8.2);m.rotation.y=-.42;m.renderOrder=2
   scene.add(m)
 }
 yield
 // Door on the south wall and a socket for scale.
 box(white,-10,29,D-.5,27,58,1.2,.3)
 const doorMat=mat(0xfbf6ec,{roughness:.5})
 box(doorMat,-10,28.4,D-.9,23.4,56.4,1,.25)
 for(const y of [14,41])box(white,-10,y,D-1.5,17,y<20?19:26,.5,.2)
 ball(mat(0xd9b25a,{metalness:.9,roughness:.25}),-.6,26,D-2.1,1.1)
 for(const [x,z,turn] of [[62,-D+.45,0],[-W+.45,44,PI/2]]){
   box(white,x,9,z,2.6,3.9,.5,.2,0,turn)
   for(const s of [-1,1])box(dark,x+.25*sin(turn)+s*.42*cos(turn),9.2,z+.25*cos(turn)-s*.42*sin(turn),.16,.7,.2,0,0,turn)
 }
 yield
 // Posters.
 function poster(x,y,z,turn,w,h,draw){
   const face=mat(0xffffff,{map:paint(512,Math.round(512*h/w),draw),roughness:.8})
   box(white,x,y,z,w+1.2,h+1.2,.3,0,0,turn)
   add(new T.PlaneGeometry(w,h),face,x+.2*sin(turn),y,z+.2*cos(turn),0,turn)
 }
 poster(-W+.3,42,6,PI/2,30,40,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ff8a1c');g.addColorStop(1,'#d5281c')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.fillStyle='#ffffff18';for(let i=0;i<18;i++){c.beginPath();c.moveTo(256,h*.62);c.lineTo(256+900*cos(i*.35),h*.62+900*sin(i*.35));c.lineTo(256+900*cos(i*.35+.17),h*.62+900*sin(i*.35+.17));c.fill()}
   c.fillStyle='#fff';c.textAlign='center';c.font='italic 800 92px B, sans-serif';c.fillText('RIDGELINE',256,120,460)
   c.font='italic 800 150px B, sans-serif';c.fillText('GRAND',256,270,460);c.fillText('PRIX',256,400,460)
   c.fillStyle='#1b2430';c.beginPath();c.roundRect(96,470,320,84,30);c.fill()
   c.fillStyle='#19a3e6';c.beginPath();c.roundRect(150,430,190,70,26);c.fill()
   c.fillStyle='#111';for(const x of [160,352]){c.beginPath();c.arc(x,560,40,0,7);c.fill()}
   c.fillStyle='#ffd23a';c.font='800 44px B, sans-serif';c.fillText('★  27  ★',256,640)
 })
 poster(34,40,D-.3,PI,34,26,(c,w,h)=>{
   c.fillStyle='#16233f';c.fillRect(0,0,w,h)
   for(let i=0;i<160;i++){c.fillStyle='#fff';c.fillRect(rand()*w,rand()*h,2,2)}
   c.fillStyle='#f6c945';c.beginPath();c.arc(400,96,52,0,7);c.fill()
   c.fillStyle='#e9eef2';c.beginPath();c.moveTo(200,330);c.quadraticCurveTo(256,40,312,330);c.fill()
   c.fillStyle='#e0372b';c.beginPath();c.moveTo(200,330);c.lineTo(150,372);c.lineTo(200,290);c.fill();c.beginPath();c.moveTo(312,330);c.lineTo(362,372);c.lineTo(312,290);c.fill()
   c.fillStyle='#2f9fe0';c.beginPath();c.arc(256,190,26,0,7);c.fill()
   c.fillStyle='#ffb02e';c.beginPath();c.moveTo(222,330);c.lineTo(256,388);c.lineTo(290,330);c.fill()
 })
 poster(-46,46,-D+.3,0,44,14,(c,w,h)=>{
   c.fillStyle='#1b2430';c.fillRect(0,0,w,h)
   for(let i=0;i<16;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#fff':'#1b2430';c.fillRect(i*32,j*16,32,16);c.fillRect(i*32,h-32+j*16,32,16)}
   c.fillStyle='#ff7a1a';c.textAlign='center';c.font='italic 800 86px B, sans-serif';c.fillText('PLAYROOM SPEEDWAY',256,h/2+30,480)
 })

 yield
 // ---- Furniture ------------------------------------------------------------
 const navy=mat(0x2c5884,{roughness:.5})
 const fabric=paint(512,512,(c,w,h)=>{
   c.fillStyle='#24487e';c.fillRect(0,0,w,h)
   for(let i=0;i<22;i++){
     const x=(i*173)%512,y=(i*311)%512,r=10+(i%3)*5
     c.fillStyle=i%4?'#f3efdf':'#ff8a2a'
     c.beginPath()
     for(let k=0;k<10;k++){const a=k*PI/5,q=k%2?r*.45:r;c.lineTo(x+q*sin(a),y-q*cos(a))}
     c.fill()
   }
   c.strokeStyle='#ffffff0d'
   for(let i=0;i<w;i+=4){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
 })
 const duvet=mat(0xffffff,{map:fabric,bumpMap:fabric,bumpScale:.02,roughness:.95})
 box(navy,bed.x,3.2,bed.z,bed.w,6.4,bed.d,.5)
 for(const s of [-1,1]){
   box(mat(0x356a9c,{roughness:.5}),bed.x+s*13.6,3.3,bed.z+bed.d/2+.1,25,4.8,.5,.2)
   box(steel,bed.x+s*13.6,3.6,bed.z+bed.d/2+.5,6,.5,.5,.2)
 }
 box(white,bed.x+.4,9,bed.z,bed.w-1.2,5.6,bed.d-.8,1.3)
 const cover=new RoundedBoxGeometry(bed.w-3,2.4,bed.d+.5,3,1)
 for(let i=0;i<cover.attributes.uv.count;i++)cover.attributes.uv.setXY(i,cover.attributes.uv.getX(i)*4,cover.attributes.uv.getY(i)*2)
 add(cover,duvet,bed.x+1.5,bedTop-1.2,bed.z+.1)
 box(navy,-W+.9,13,bed.z,1.6,26,bed.d,.5)
 ball(white,pillow.x,bedTop,pillow.z,1,pillow.w/2,pillow.h,pillow.d/2)
 shade(bed.x,bed.z+bed.d/2+1.5,bed.w+4,7);shade(bed.x+bed.w/2+1.5,bed.z,7,bed.d+4)
 yield
 // Blanket slipping off the south side: the crawler climb.
 const drape=new T.PlaneGeometry(blanket.w,blanket.d,96,96).rotateX(-PI/2)
 for(let i=0,p=drape.attributes.position;i<p.count;i++)p.setY(i,.03+blanketHeight(p.getX(i),p.getZ(i)))
 for(let i=0,uv=drape.attributes.uv;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.8,uv.getY(i)*1.8)
 drape.computeVertexNormals();drape.translate(blanket.x,0,blanket.z)
 const throwMesh=new T.Mesh(drape,duvet);throwMesh.castShadow=throwMesh.receiveShadow=true;scene.add(throwMesh)
 // Teddy on the corner of the bed.
 const fur=mat(0xb47a45,{roughness:1}),snout=mat(0xe8c79a,{roughness:1})
 ball(fur,-24,bedTop+2.6,-60,2.7,1,1.05,.95);ball(fur,-24,bedTop+6.4,-59.6,2);ball(snout,-24,bedTop+6,-57.9,.85)
 ball(dark,-24,bedTop+6.3,-57.2,.28);for(const s of [-1,1]){
   ball(fur,-24+s*1.5,bedTop+8,-59.8,.75);ball(dark,-24+s*.75,bedTop+6.9,-57.9,.2)
   ball(fur,-24+s*2.6,bedTop+3.4,-58.8,.95,1,1.5,1);ball(fur,-24+s*1.7,bedTop+.9,-57.6,1.1,1,.8,1.6)
 }
 yield
 // Toy chest, lid open against the wall.
 const crate=mat(0xd8442f,{roughness:.5})
 box(crate,chest.x,6,chest.z,chest.w,12,chest.d,.6)
 box(crate,chest.x-chest.w/2+1,19.5,chest.z,1.3,15,chest.d,.5,0,0,.1)
 add(new T.PlaneGeometry(11,4.4),plateText('TOYS',11,4.4,'#ffd21f','#b3261e'),chest.x+chest.w/2+.05,6.4,chest.z,0,PI/2)
 add(new T.PlaneGeometry(11,4.4),plateText('TOYS',11,4.4,'#ffd21f','#b3261e'),chest.x,6.4,chest.z-chest.d/2-.05,0,PI)
 for(const [dx,dz,m,r] of [[-3,-4,blue,2.6],[3,3,yellow,2.2],[-4,4,green,1.8],[4,-5,white,2.1],[0,0,red,1.7]])ball(m,chest.x+dx,12+r*.5,chest.z+dz,r)
 shade(chest.x+chest.w/2+1,chest.z,6,chest.d+4);shade(chest.x,chest.z-chest.d/2-1,chest.w+4,6)
 // Bookcase on the east wall.
 const spine=[red,blue,yellow,green,mat(0x8a4fb8),mat(0xf08a2c),cream,dark]
 box(white,shelf.x+shelf.w/2-.4,shelf.h/2,shelf.z,.8,shelf.h,shelf.d,.2)
 for(const s of [-1,1])box(white,shelf.x,shelf.h/2,shelf.z+s*(shelf.d/2-.4),shelf.w,shelf.h,.8,.2)
 for(let level=0;level<=5;level++){
   const y=level*10+.6
   box(white,shelf.x,y,shelf.z,shelf.w,1.2,shelf.d,.2)
   if(level===5)break
   let z=shelf.z-shelf.d/2+1.4
   while(z<shelf.z+shelf.d/2-2){
     const t=.7+rand()*1.1,h=5.5+rand()*3,gap=rand()<.12
     if(gap){z+=2+rand()*3;continue}
     box(spine[Math.floor(rand()*spine.length)],shelf.x-.4+rand()*.5,y+.6+h/2,z+t/2,5.2,h,t,.08)
     z+=t+.06
   }
 }
 box(mat(0x2a8f96,{roughness:.6}),shelf.x-shelf.w/2-.2,1.2,shelf.z,.5,2.4,shelf.d,.1)
 shade(shelf.x-shelf.w/2-1.5,shelf.z,6,shelf.d+4)
 yield
 // Desk and chair: open underneath, legs are the only obstacles.
 const birch=mat(0xf0cf9f,{map:wood,roughness:.45})
 box(birch,desk.x,desk.h+.75,desk.z,desk.w,1.5,desk.d,.3)
 for(const sx of [-1,1])for(const sz of [-1,1])cylinder(white,desk.x+sx*(desk.w/2-1.4),desk.h/2,desk.z+sz*(desk.d/2-1.4),1.1,desk.h)
 box(white,desk.x+10,desk.h-3.2,desk.z,12,5,desk.d-1,.3)
 const seat=mat(0xffb400,{roughness:.5})
 box(seat,52,12.5,41,12.6,1.1,12.6,.5);box(seat,52,20.5,35.3,12.6,11,1,.5)
 for(const sx of [-1,1])for(const sz of [-1,1])cylinder(steel,52+sx*5.2,sz<0?13:6,41+sz*5.2,.8,sz<0?26:12)
 // The wastebasket, full of drawings that went wrong.
 const tin=mat(0x3f8a84,{roughness:.45})
 cylinder(tin,66,4.4,60,2.96,8.8,40,3.36)
 for(const [y,r] of [[.35,3.08],[2.6,3.14],[6.2,3.3]])cylinder(tin,66,y,60,r,.35,40)
 add(new T.TorusGeometry(3.4,.16,10,48).rotateX(PI/2),cream,66,8.8,60)
 for(const [x,y,z,r] of [[-1.3,9,-.8,1.25],[1.2,9.1,.7,1.35],[.2,9.7,-1,1.05],[-.9,9.3,1.4,1.15]])add(new T.IcosahedronGeometry(r,1),white,66+x,y,60+z,x*2,y,z*3)
 // Floor lamp.
 cylinder(dark,70,.35,-8,2.2,.7);cylinder(steel,70,22,-8,.35,43,12)
 add(new T.CylinderGeometry(3.4,5.2,7,32,1,true),mat(0xfff1cf,{emissive:0xffc978,emissiveIntensity:.7,side:T.DoubleSide,roughness:.9}),70,45,-8)
 // Bean bag.
 const corduroy=paint(256,256,(c,w,h)=>{
   c.fillStyle='#2a9d8f';c.fillRect(0,0,w,h)
   for(let i=0;i<w;i+=8){c.fillStyle='#00000022';c.fillRect(i,0,3,h);c.fillStyle='#ffffff14';c.fillRect(i+4,0,2,h)}
 })
 corduroy.repeat.set(10,4)
 add(new T.SphereGeometry(1,48,24,0,2*PI,0,PI/2).scale(beanBag.r,beanBag.h,beanBag.r),mat(0xffffff,{map:corduroy,bumpMap:corduroy,bumpScale:.06,roughness:1}),beanBag.x,0,beanBag.z)
 shade(beanBag.x,beanBag.z,beanBag.r*2.7,beanBag.r*2.7)
 yield
 // Skateboard with a ruler leaning on the tail.
 const grip=mat(0x23262b,{roughness:1,side:T.DoubleSide})
 const plate=new T.PlaneGeometry(board.length,board.width,56,8).rotateX(-PI/2)
 for(let i=0,p=plate.attributes.position;i<p.count;i++){
   const u=p.getX(i),end=max(0,abs(u)-board.length/2+4)
   p.setXYZ(i,u,board.h+end*.3,p.getZ(i)*Math.sqrt(max(.05,1-(end/4.2)**2)))
 }
 plate.computeVertexNormals();plate.translate(board.x,0,board.z)
 put(plate,grip)
 const maple=plate.clone().translate(0,-.3,0)
 put(maple,mat(0xe9b877,{map:wood,side:T.DoubleSide}))
 const urethane=mat(0xf4e04a,{roughness:.3})
 for(const sx of [-1,1]){
   box(steel,board.x+sx*8.6,1.35,board.z,1.6,.9,6.4,.2)
   for(const sz of [-1,1])add(new T.CylinderGeometry(.95,.95,1.1,28),urethane,board.x+sx*8.6,.95,board.z+sz*3.3,PI/2)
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
   const m=[blue,red,green,yellow,spine[4],spine[5]][i]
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
     const tall=.34+max(0,abs(p.bank)-.25)*3
     return {c:new T.Vector3(p.x,p.y,p.z),a:new T.Vector3(-dz/span,p.bank,dx/span),b:up,half:p.half,
       wallL:p.bank<0?tall:.34,wallR:p.bank>0?tall:.34,v:travelled/6,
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
       for(const s of [-1,1])mount(new RoundedBoxGeometry(1.1,deck+.5,.16,1,.04),joiner,f,s*(K+.07),.16-deck/2)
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
   white,cream,dark,red,blue,yellow,green,steel,spine,wood,joiner,strut}
 yield
 const {animate,models}=stock(kit)
 yield
 const props=drawDebris(scene,debris[2],spec=>piece(()=>models[spec.kind](spec)))
 const train=[0,1,2].map(()=>({x:0,z:0,r:.85,y0:-.3,y1:1.9}))
 for(const [m,parts] of batches){
   yield
   const item=new T.Mesh(mergeGeometries(parts),m)
   item.castShadow=item.receiveShadow=m!==blob
   if(m===blob)item.renderOrder=1
   scene.add(item)
 }
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1500},()=>[(rand()-.5)*roomWidth,rand()*26,(rand()-.5)*roomDepth]).flat(),3))
 const flecks=new T.Points(dust,new T.PointsMaterial({size:.05,color:0xfff0c8,transparent:true,opacity:.5,depthWrite:false}))
 scene.add(flecks)
 let time=0
 const trialScene=dressTrials(scene,2,(x,z)=>byCourse[2].without(()=>playHeight(x,z,1,-Infinity)))
 return {scene,height:playHeight,solid:playHeight,loose,items:playItems,props,train,update(dt,x=0,z=0){
   trialScene.update()
   follow(sun,x,z,17,32,-31)
   time+=dt
   flecks.position.set(.6*sin(time*.4),.3*sin(time*.6),.3*cos(time*.55))
   for(const w of wheels)w.rotation.y+=w.userData.spin*dt
   animate(time)
   train.forEach((o,i)=>{const at=trainAt(time,i);o.x=at.x;o.z=at.z})
 }}
}
