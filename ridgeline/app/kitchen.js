import {items,span,ramp} from './shared.js'
import {furnish} from './workshop.js'
import {debris} from './props.js'
import {drawDebris} from './debris.js'
import {follow,windows} from './lighting.js'
import {picture as load} from './pictures.js'
import {dressOffroad} from './offroadscape.js'
import {basin,south,north} from './offroad.js'
import {dressTrials} from './stagescape.js'
import {byCourse} from './stages.js'
import {grain,planks,pools,nearBoards} from './surface.js'
import {trafficCone} from './pantry.js'
import {openLarder} from './larder.js'
import {bakery} from './bakes.js'
import {bringToLife} from './life.js'
import {simmer} from './simmer.js'
import {airClock} from './clutter.js'
import {papercraft} from './papercraft.js'
import {printNews} from './news.js'
import {bubbleWrap} from './bubblewrap.js'
import {cereal} from './cereal.js'
import {flour} from './flour.js'
import {toast} from './toaster.js'
import {pendants} from './kitchenroom.js'
import {kitchenPack} from './kitchenpack.js'
import {createDusk} from './dusk.js'
import {lampLight} from './lamplight.js'
import {setTable,glazed,morsels,dinnerLamps} from './pizzascape.js'
import {table} from './pizzeria.js'
import {mote} from './weather.js'
import {RAMP} from './megaramp.js'
import {drawMegaRamp} from './megarampscape.js'
import {loosePaper} from './loosepaper.js'
import {watch,lying,lay,toyBlock} from './movers.js'
import {floorGames} from './floorgames.js'
import {painted} from './lanepaint.js'
import {lighter as T} from './lighter.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {SUGAR,terrainPatches,tableWidth,tableDepth,tableCenter,books,cans,rollers,deck,paperHeight,surface,heightFieldGrid} from './tabletop.js'
const {abs,max,min,sin,cos,hypot,PI}=Math
export function buildKitchen(){
 const scene=new T.Scene()
 const image=file=>load(file,{repeat:false})
 scene.fog=new T.FogExp2(0xb98f86,.0016)
 const pano=image('kitchen.jpg')
 pano.mapping=T.EquirectangularReflectionMapping
 // The photo is only seen in reflections. The room itself is built.
 scene.environment=pano
 scene.background=new T.Color(0x3a2c30)
 scene.environmentRotation.y=-.98
 scene.environmentIntensity=.42
 scene.userData.studio={pano,panels:[[-.6,.75,7,4,0xffe2b8,9],[2.2,.9,2,9,0xcfe6ff,5],[1.1,1.35,3,3,0xfff4e2,5]]}
 const sun=new T.DirectionalLight(0xffc07c,5.5)
 sun.position.set(-19,27,-25);sun.target.position.set(0,0,-5)
 sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-28,right:28,bottom:-27,top:27,near:.5,far:85})
 sun.shadow.bias=-.00013;sun.shadow.normalBias=.023;sun.shadow.radius=2
 const sky=new T.HemisphereLight(0x99a2ee,0xc08a55,.85)
 scene.add(sun,sun.target,sky)
 windows(scene,{width:300,depth:tableDepth+66,height:19,z:tableCenter,wall:11})
 const bounce=new T.DirectionalLight(0xa9b4ff,.4)
 bounce.position.set(9,7,9);scene.add(bounce)
 let seed=31
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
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
 const batches=new Map(),loose=[],flex=[]
 let target=null,bending=false
 function part(index){
   const group=new T.Group()
   scene.add(group)
   const item=items[index]
   group.position.set(item.x,item.y,item.z)
   if(item.kind==='pencil')group.rotation.x=PI/2
   group.updateMatrix()
   group.userData.inverse=group.matrix.clone().invert()
   return target=loose[index]=group
 }
 // One mesh per material, so a book is three draws and not sixteen.
 const endPart=()=>{
   const kinds=new Map()
   for(const o of target.children)if(o.geometry.attributes.position?.count)kinds.set(o.material,[...kinds.get(o.material)??[],o])
   for(const [m,list] of kinds)if(list.length>1){
     const mesh=new T.Mesh(mergeGeometries(list.map(o=>o.geometry.index?o.geometry.toNonIndexed():o.geometry)),m)
     mesh.castShadow=mesh.receiveShadow=true;target.remove(...list);target.add(mesh)
   }
   target=null
 }
 // Build one loose object around its own origin.
 function piece(draw){
   target=new T.Group();target.userData.inverse=new T.Matrix4()
   draw()
   const parts=target.children.map(o=>({geometry:o.geometry,material:o.material}))
   target=null
   return parts
 }
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){
   g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z))
   if(bending&&m!==shadow){
     const mesh=new T.Mesh(g,m)
     mesh.castShadow=mesh.receiveShadow=true
     mesh.frustumCulled=false
     flex.push([g.attributes.position,g.attributes.position.array.slice()])
     scene.add(mesh)
     return
   }
   if(target){
     if(m===shadow)return
     g.applyMatrix4(target.userData.inverse)
     const mesh=new T.Mesh(g,m)
     mesh.castShadow=mesh.receiveShadow=true
     target.add(mesh)
     return
   }
   if(!batches.has(m))batches.set(m,[])
   batches.get(m).push(g)
 }
 const box=(m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>add(bending&&d>5?new T.BoxGeometry(w,h,d,1,1,18):r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)
 const cylinder=(m,x,y,z,r,h,n=48)=>add(new T.CylinderGeometry(r,r,h,n),m,x,y,z)
 const ring=(m,x,y,z,r,t)=>add(new T.TorusGeometry(r,t,8,64),m,x,y,z,PI/2)
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,2,64,64,64)
   g.addColorStop(0,'#351502bd');g.addColorStop(.6,'#3b170854');g.addColorStop(1,'#431e0900')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })})
 const shade=(x,z,w,d,y=.012)=>add(new T.PlaneGeometry(w,d),shadow,x,y,z,-PI/2)
 const wood=image('oak.jpg')
 wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(2,2.38);wood.anisotropy=8
 const counter={x0:-tableWidth/2,x1:tableWidth/2,z0:north,z1:99},lamplit=m=>pools(m,pendants(counter))
 const oak=lamplit(nearBoards(planks(grain(mat(0xffe0b4,{map:wood,roughness:.42}),{scale:1.1,tone:.04,bump:.002,gloss:.2}))))
 // Join the old worktop to the rest of the counter without stretching its grain.
 for(const x of [-tableWidth/3,0,tableWidth/3])for(const z of [-29.33,22,73.33])box(oak,x,-.63,z,tableWidth/3,1.26,51.34,.055)
 // The offroad end, with a hole cut for the sink. Same grain, same size.
 {
   const west=basin.x-basin.w/2,east=basin.x+basin.w/2,front=basin.z+basin.d/2,back=basin.z-basin.d/2
   const plank=(x0,x1,z0,z1)=>{
     const w=x1-x0,d=z1-z0,g=new T.BoxGeometry(w,1.26,d),{uv,normal}=g.attributes
     for(let i=0;i<uv.count;i++)if(abs(normal.getY(i))>.5)uv.setXY(i,(x0+60+uv.getX(i)*w)/40,(uv.getY(i)*d-z1)/51.34)
     else uv.setXY(i,uv.getX(i)*max(w,d)/40,uv.getY(i)*1.26/51.34)
     add(g,oak,(x0+x1)/2,-.63,(z0+z1)/2)
   }
   for(const [x0,x1] of [[-60,west],[east,60]])plank(x0,x1,north,south)
   plank(west,east,front,south);plank(west,east,north,back)
 }
 const laid=m=>pools(m,[...dinnerLamps,[88,1,15]]),clay=glazed(mat,laid),dinner=setTable({scene,mat,paint,rand,add,shade,lamplit:laid,clay})
 const patches=terrainPatches()
 const foil=mat(0xebe8db,{metalness:.84,roughness:.24})
 const dark=mat(0x283039),cream=mat(0xffedbf),red=mat(0xe34222),blue=mat(0x007c89),yellow=mat(0xffad12)
 const card=grain(mat(0xc98f4e,{roughness:.86}),{scale:2,tone:.06,bump:.008})
 const tape=mat(0x2468cc,{roughness:.55})
 // Typeset a fictional newspaper, then lay strips across a crumpled height field.
 const news=paint(2048,2048,(c,w,h)=>{c.scale(4/3,4/3);w=h=1536;const line$=printNews(c)
   c.fillStyle='#dcc79c';c.fillRect(0,0,w,h)
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
     c.save();c.translate(i*384+192,j*384+192);c.rotate((rand()-.5)*.35)
     c.fillStyle=['#e3cda0','#eddcb4','#cbbd9c','#e2cfa6'][i^j];c.shadowColor='#3a281488';c.shadowBlur=16;c.beginPath();for(let k=0;k<=64;k++){const e=k/16,q=Math.floor(e)%4,t=(e%1)*400-200,r=200+3*Math.sin(k*2.7+i*5+j*3)+2.5*Math.sin(k*7.1);c.lineTo(...[[t,-r],[r,t],[-t,r],[-r,-t]][q])}c.fill();c.shadowColor='transparent'
     line$(i,j);c.fillStyle='#363531';c.font='bold 0px Georgia'
     c.fillText(['THE DAILY RC','TRAIL TIMES','ROCK & ROLL','RIDGELINE'][i^j],-172,-136)
     
     for(let k=0;k<3;k++)for(let line=0;line<24;line++){
       const x=-172+k*115,y=-106+line*12
       
     }
     c.restore()
   }
   for(let i=0;i<36000;i++){c.fillStyle=rand()<.5?'#fff3':'#37180012';c.fillRect(rand()*w,rand()*h,2,2)}
 })
 news.repeat.set(2,2)
 const paper=new T.PlaneGeometry(14,16,140,160).rotateX(-PI/2).translate(-11,.006,-10)
 const pos=paper.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,.01+max(0,paperHeight(pos.getX(i),pos.getZ(i))))
 paper.computeVertexNormals()
 const sample=heightFieldGrid(pos.array)
 const height=surface(sample,patches)
 const solid=surface(sample,patches,true),bare=surface(sample,patches,true,false)
 for(let i=0;i<pos.count;i++){const x=pos.getX(i)+11,z=pos.getZ(i)+10,n=q=>.5+.25*Math.sin(q*1.9)+.15*Math.sin(q*5.3+1)+.1*Math.sin(q*13.7+2);if(Math.abs(x)>6.99)pos.setX(i,-11+Math.sign(x)*(7-.42*n(z+x)));if(Math.abs(z)>7.99)pos.setZ(i,-10+Math.sign(z)*(8-.42*n(x+z)))}paper.computeVertexNormals();const papier=mat(0xfff8ee,{map:news,roughness:.93})
 const hill=new T.Mesh(paper,papier);hill.castShadow=hill.receiveShadow=true;scene.add(hill)
 for(let i=0;i<8;i++)rand()
 // Soup cans hold up the bridge where its slopes begin, and roll about the slalom.
 const larder=openLarder(scene,shadow),bakes=bakery({add,mat,paint,rand,box,ring,cylinder})
 cans.forEach(([x,z],i)=>{
   const size=[1.04,(i<4?2.6:3.15)/2.91,1.04],turn=i*2.2+.4
   if(i<4)shade(x,z,3.6,3.6)
   else{larder.carry(part(i-4),'soup',turn,size,items[i-4].y,x,z,1);endPart()}
 })
 // Bend the actual ramp and slat vertices with the server spring.
 bending=true
 // Corrugated approach ramps and separate craft sticks over the can piers.
 const slats=[0xffdfaa,0xffebb8,0xeacc94,0xffde91].map(color=>mat(color,{map:wood}))
 const gone=()=>{},slope=Math.atan(.575),length=hypot(5.6,3.22)
 for(const side of [-1,1]){
   const z=-11+side*5.2,angle=side*slope
   gone()
   for(let j=-1;j<=1;j+=2){
     gone()
     gone()
   }
   for(let j=-2;j<=2;j++){
     const v=z+j*.95
     gone(v)
   }
   shade(0,z,7.5,11)
 }
 for(let i=0;i<12;i++)gone((rand()-.5)*.012)
 shade(0,-11,7,11)
 bending=false
 // Hand-cut pennants on skewers and sagging cotton string.
 const fabric=new Map()
 function flag(x,y,z,color){
   cylinder(card,x,y+1.08,z,.044,2.16,10);add(new T.SphereGeometry(.095,18,12),card,x,y+2.2,z)
   // The cloth is folded round its stick and waves toward the tip.
   const g=new T.PlaneGeometry(1.2,1,8,4),P=g.attributes.position
   for(let i=0;i<P.count;i++){const t=P.getX(i)/1.2+.5,v=P.getY(i);P.setXYZ(i,-.05+1.2*t,-.34+v*.69*(1-t*.96)+.03*t,.12*t*Math.sin(t*5.2+v*.8)+(t<.01?.05:0))}
   g.computeVertexNormals()
   if(!fabric.has(color)){const m=color.clone();m.side=T.DoubleSide;m.userData.gives=true;fabric.set(color,m)}
   add(g,fabric.get(color),x,y+2.16,z)
 }
 for(const side of [-1,1]){
   const x=side*1.89
   for(const z of [-13.3,-8.7])flag(x,2.98,z,side===1?yellow:red)
   const path=new T.CatmullRomCurve3([new T.Vector3(x,4.17,-13.3),new T.Vector3(x,3.67,-11),new T.Vector3(x,4.17,-8.7)])
   add(new T.TubeGeometry(path,18,.036,6,false),cream,0,0,0)
 }
 books.forEach(([x,z,w,d,y],i)=>{part(23+i);bakes.book(x,y,z,w,d,i);endPart()})
 for(const [i,[x,r]] of rollers.entries()){
   part(14+i);bakes.pencil(x,r,r,i);endPart()
   shade(x,6,.9,8)
 }
 // A mug of coffee, with the froth it was poured with.
 shade(18,-15,7,7)
 larder.stand('mug',18.816,0,-15,0,[1.6,4.4/3.85,1.6])
 const froth=paint(512,512,(c,w,h)=>{
   const g=c.createRadialGradient(256,256,20,256,256,256);g.addColorStop(0,'#5a2f14');g.addColorStop(.72,'#43200c');g.addColorStop(.93,'#8a5a30');g.addColorStop(1,'#c79a66')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<900;i++){const a=rand()*7,r=232-60*rand()**3,s=1+rand()*5;c.strokeStyle='#e9c79a55';c.lineWidth=.8;c.beginPath();c.arc(256+r*cos(a),256+r*sin(a),s,0,7);c.stroke()}
   for(let i=0;i<30;i++){c.strokeStyle='#a8713e33';c.lineWidth=2+rand()*7;c.beginPath();c.arc(256+rand()*40-20,256+rand()*40-20,40+rand()*170,rand()*7,rand()*7);c.stroke()}
 })
 const coffee=new T.CircleGeometry(1.72,48).rotateX(-PI/2)

 // Tape lanes and a worn checker strip at the staging area.
 const grid=paint(1024,128,(c,w,h)=>{
   c.fillStyle='#fff2d4';c.fillRect(0,0,w,h)
   c.fillStyle='#263441'
   for(let i=0;i<16;i++)c.fillRect(i*64,i%2*64,64,64)
   for(let i=0;i<6000;i++){c.fillStyle='#ceb58642';c.fillRect(rand()*w,rand()*h,3,1)}
 })
 
 for(const s of [-1,1]){
   gone()
   for(let i=0;i<5;i++)gone()
   for(let i=0;i<3;i++)gone()
 }
 // The bare side of a cut-up carton: flutes, a fold and a stock number.
 const plain=mat(0xffffff,{roughness:.93,map:paint(512,256,(c,w,h)=>{
   c.fillStyle='#d9ae78';c.fillRect(0,0,w,h)
   for(let x=0;x<w;x+=8){c.fillStyle='#8a5a2c1c';c.fillRect(x,0,3,h);c.fillStyle='#fff1';c.fillRect(x+4,0,2,h)}
   for(let i=0;i<9000;i++){c.fillStyle=rand()<.5?'#6b401a1c':'#fff3';c.fillRect(rand()*w,rand()*h,4,1)}
   c.fillStyle='#7a4a2230';c.fillRect(0,150,w,3)
   c.save();c.translate(256,74);c.rotate(-.05);c.strokeStyle=c.fillStyle='#7d3a26b0';c.lineWidth=5;c.strokeRect(-78,-38,156,76);c.font='bold 30px sans-serif';c.textAlign='center';c.fillText('RC-0117',0,-2);c.font='22px sans-serif';c.fillText('THIS SIDE UP',0,26);c.restore()
 })})
 // Printed kraft sign fastened to a pair of skewers.
 function placard({heading,caption}){
   const x=0,z=0,turn=0
   const face=paint(768,384,(c,w,h)=>{
     c.fillStyle='#2c716c';c.fillRect(0,0,w,h);c.fillStyle='#f6e8c8';c.beginPath();c.roundRect(20,20,w-40,h-40,26);c.fill();c.save();c.clip();for(let i=0;i<48;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#2b2a33':'#fffaf0';c.fillRect(i*16,h-52+j*16,16,16)}c.restore()
     for(let i=0;i<9000;i++){c.fillStyle=rand()<.5?'#7a4a1c12':'#ffffff1a';c.fillRect(rand()*w,rand()*h,14+rand()*40,1)}
     for(const [X,Y] of [[44,44],[w-44,44]]){c.fillStyle='#b98a3c';c.beginPath();c.arc(X,Y,9,0,7);c.fill();c.strokeStyle='#6d4a18';c.lineWidth=3;c.beginPath();c.moveTo(X-6,Y-3);c.lineTo(X+6,Y+3);c.stroke()}
     c.textAlign='center';c.fillStyle='#2b2a33';c.font='bold 132px B, sans-serif';c.fillText(heading,384,184,640)
     c.fillStyle='#c2451e';c.font='bold 66px sans-serif';c.fillText(caption,384,284,640)
   })
   box(card,x,1.78,z,3.16,1.58,.09,.04,0,turn)
   add(new T.PlaneGeometry(3.13,1.55),mat(0xffffff,{map:face}),x+.05*sin(turn),1.78,z+.05*cos(turn),0,turn)
   add(new T.PlaneGeometry(3.13,1.55),plain,x-.05*sin(turn),1.78,z-.05*cos(turn),0,turn+PI)
   // The skewers run up the back of the board and stop below its top edge.
   for(const s of [-1,1]){
     const u=x+s*1.14*cos(turn)-.095*sin(turn),v=z-s*1.14*sin(turn)-.095*cos(turn)
     cylinder(card,u,1.23,v,.052,2.46,10)
     box(card,u,.04,v,.3,.08,.87,.03,0,turn);box(tape,u,.081,v,.306,.008,.24,.002,0,turn)
   }
 }
 const title=paint(1024,512,(c,w,h)=>{
   c.fillStyle='#ffdb85';c.textAlign='center'
   c.strokeStyle='#ffdb85';c.lineWidth=8;c.strokeRect(38,38,948,436)
   c.font='64px Georgia';c.fillText('THE FIELD GUIDE TO',512,170)
   c.font='bold 135px Georgia';c.fillText('CRAWLING',512,333,850)
   c.font='40px Georgia';c.fillText('•   VOL.  01   •',512,410)
 })
 {const T8=['THE ART OF THE DRIFT','SPRINGS, SHOCKS & SOUP','MAPS OF THE COUNTERTOP','A SHORT HISTORY OF JUMPING','BATTERIES FOR BEGINNERS','TYRES I HAVE LOVED','THE COMPLEAT PIT LANE COOK','HOW TO LAND ON ALL FOUR']
   const strips=mat(0xffffff,{transparent:true,roughness:.5,map:paint(1024,1024,(c,w,h)=>{c.textAlign='center';c.textBaseline='middle'
    T8.forEach((t,i)=>{const y=i*128+64;c.fillStyle=c.strokeStyle=i===3?'#7a3b1c':'#ffdb85';c.font='bold 62px Georgia';const l=Math.min(780,c.measureText(t).width);c.fillText(t,512,y+2,780)
     c.lineWidth=5;for(const s of [-1,1]){const a=512+s*(l/2+34);c.beginPath();c.moveTo(a,y);c.lineTo(512+s*490,y);c.stroke();c.save();c.translate(a,y);c.rotate(Math.PI/4);c.fillRect(-11,-11,22,22);c.restore()}})})})
   const back=target;books.slice(0,-1).forEach(([x,z,w,d,y],i)=>{target=loose.at(i-books.length);const n=books[i+1]
    for(const s of [-1,1]){const gap=s>0?z+d/2-n[1]-n[3]/2:n[1]-n[3]/2-z+d/2,h=Math.min(.5,gap-.33),g=new T.PlaneGeometry(w-.8,h),v=g.attributes.uv;for(let k=0;k<v.count;k++)v.setY(k,1-(i+1-v.getY(k)*.94-.03)/8)
     g.rotateX(-PI/2);if(s<0)g.rotateY(PI);add(g,strips,x,y+.009,z+s*(d/2-.3-h/2))}});target=back}
 const [bx,bz,bw,bd,by]=books.at(-1)
 target=loose.at(-1)
 add(new T.PlaneGeometry(bw-.8,bd-.33),mat(0xffffff,{map:title,transparent:true}),bx,by+.009,bz,-PI/2)
 endPart()
 // Shell with fine pores, and speckles on the brown ones.
 const shells=[['#c98a5a','#6b3a1e'],['#e0b088','#8f5630'],['#f3e9da','#cdb79a']].map(([base,spot])=>mat(0xffffff,{roughness:.62,map:paint(256,256,(c,w,h)=>{
   c.fillStyle=base;c.fillRect(0,0,w,h)
   for(let i=0;i<2600;i++){c.fillStyle=rand()<.5?'#fff1':'#3a1a0812';c.fillRect(rand()*w,rand()*h,1.4,1.4)}
   for(let i=0;i<150;i++){c.globalAlpha=.1+rand()*.35;c.fillStyle=spot;c.beginPath();c.arc(rand()*w,rand()*h,.5+rand()*rand()*2.4,0,7);c.fill()}
   c.globalAlpha=1
 })}))
 function egg({tint}){
   // Half outline of a hen's egg, 5.8 by 4.4 cm, blunt end down.
   const g=new T.LatheGeometry(Array.from({length:25},(_,i)=>{const a=i/24*PI,y=-cos(a);return new T.Vector2(.625*sin(a)*(1-.15*y-.03*y*y)*1.02,.83*y+.17)}),32)
   add(g,shells[tint],0,0,0)
 }
 const {settle}=furnish({ground:bare,lamplit,shadow,part,endPart,scene,patches,box,mat,add,paint,ring,cylinder,shade,foil,cream,card,dark,red,blue,yellow,rand,larder,bakes})
 // Painted wooden dominoes, one color each, with their dots on both sides.
 const block=mat(0xd9a05c,{roughness:.6}),faces=mat(0xffffff,{roughness:.5,map:paint(1280,512,(c,w,h)=>{
   const spots=[[],[[0,0]],[[-1,-1],[1,1]],[[-1,-1],[0,0],[1,1]],[[-1,-1],[1,-1],[-1,1],[1,1]],[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]]
   for(const [i,color] of ['#c8492f','#1f7d78','#e2a02c','#f0e2c4','#35549c'].entries()){
     c.fillStyle=color;c.fillRect(i*256,0,256,h);const ink=i===3?'#3a2c3c':'#fff3d6'
     c.fillStyle=ink;c.fillRect(i*256+34,h/2-6,188,12)
     for(const [k,n] of [[0,[5,2,6,3,4][i]],[1,[3,6,1,4,5][i]]])for(const [u,v] of spots[n]){c.beginPath();c.arc(i*256+128+u*62,128+k*256+v*68,25,0,7);c.fill()}
   }
 })})
 function domino({w,h,d,tint}){
   box(block,0,h/2,0,w,h,d,h*.035)
   for(const s of [0,1]){const g=new T.PlaneGeometry(w*.86,h*.92),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setX(i,(tint+uv.getX(i))/5);add(g,faces,0,h/2,(s?-1:1)*(d/2+.004),0,s*PI)}
 }
 // Sugar cubes: pressed grains, worn round at the edges.
 const grains=paint(256,256,(c,w,h)=>{
   c.fillStyle='#f3ece2';c.fillRect(0,0,w,h)
   for(let i=0;i<5200;i++){const s=1+rand()*3;c.fillStyle=['#ffffff','#fffaf0','#ddd0cf','#cdbfc9'][i%4];c.globalAlpha=.35+rand()*.5;c.fillRect(rand()*w,rand()*h,s,s)}
   c.globalAlpha=1
 }),sweet=mat(0xffffff,{map:grains,bumpMap:grains,bumpScale:.6,roughness:.55}),cube=()=>box(sweet,0,SUGAR/2,0,SUGAR,SUGAR,SUGAR,.09)
 const models={...morsels({add,clay}),domino,sugar:cube,placard,flag:({tint})=>flag(0,0,0,tint?yellow:red),cone:trafficCone({add,mat,paint,rand}),egg}
 // For tools/build-kitchen-solids.mjs: what is loose or belongs to a trial.
 const tag=(what,f)=>{const n=scene.children.length,out=f();for(const o of scene.children.slice(n))o.userData[what]=true;return out}
 const scanned=dressOffroad({scene,image,loose:debris[1].filter(o=>o.scan),box,cylinder,add,mat,ring,shade})
 const drawn=tag('loose',()=>drawDebris(scene,debris[1].filter(o=>!o.scan&&!o.larder&&!o.quat),spec=>piece(()=>models[spec.kind](spec))))
 const goods=tag('loose',()=>larder.loose(debris[1].filter(o=>o.larder&&o.id!=='cube'),solid))
 const props=debris[1].map(spec=>spec.quat||spec.id==='cube'?{spec,draw(p,q){lay((spec.quat?lying[spec.lies]:toyBlock).m,p.x,p.y,p.z,q.x,q.y,q.z,q.w)}}:spec.larder?goods.find(item=>item.spec===spec):spec.scan?scanned[spec.kind](spec):drawn.find(item=>item.spec===spec))
 // Little light gets under round things, so a soft dark patch goes with each.
 {
   const round=[...props.filter(o=>o.spec.kind==='egg'||o.spec.scan)],blot=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),shadow,round.length),m=new T.Matrix4()
   blot.frustumCulled=false;blot.renderOrder=1;scene.add(blot)
   round.forEach((o,i)=>{
     const draw=o.draw
     o.draw=(p,q)=>{
       draw(p,q)
       const r=o.spec.size??.62,y=solid(p.x,p.z),s=2.7*r*max(.01,1-max(0,p.y-y-r)/1.2)
       blot.setMatrixAt(i,m.makeScale(s,1,s).setPosition(p.x,y+.014,p.z));blot.instanceMatrix.needsUpdate=true
     }
   })
 }
 const trials=new T.Group();trials.userData.trial=true;scene.add(trials)
 const trialScene=dressTrials(trials,1,(x,z)=>byCourse[1].without(()=>bare(x,z,-Infinity)))
 const life=bringToLife({scene,larder,add,mat,paint,rand,ground:bare}),cook=simmer({scene,mat,paint,rand,ground:bare}),pop=toast({scene,mat,paint,rand,shade}),burst=bubbleWrap({scene,mat,shade}),powder=flour({scene}),oats=cereal({scene,mat,rand,height:solid}),turn=papercraft({scene,mat,paint,rand,add,box,ground:bare,shade})
 // Batch static geometry by material to keep draw calls down.
 for(const [m,parts] of batches){
   // Shared corners stay shared where every part has them: far less memory.
   const shared=parts.every(g=>g.index)
   const item=new T.Mesh(mergeGeometries(shared?parts:parts.map(g=>g.index?g.toNonIndexed():g)),m)
   item.castShadow=item.receiveShadow=m!==shadow
   scene.add(item)
 }
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:2300},()=>[-tableWidth/2+rand()*(table.x1+tableWidth/2),rand()*14,(rand()-.5)*tableDepth+tableCenter]).flat(),3))
 const flecks=new T.Points(dust,mote(new T.PointsMaterial({size:.032,color:0xffeabd,transparent:true,opacity:.52,depthWrite:false})))
 scene.add(flecks)
 // After the batches, in one group of its own: tools/build-kitchen-solids.mjs passes it by.
 if(RAMP){painted(oak);painted(scene.userData.tabletop,{mean:.124,maple:0})}
 const dipper=RAMP?drawMegaRamp({scene,wood,paint,worktop:oak,tabletop:scene.userData.tabletop}):null
 // Before the pack is drawn: it makes the shapes of what the games have put down.
 const games=floorGames((x,z,y)=>height(x,z,y,1))
 const room=kitchenPack(scene,{oak})
 const whirl=loosePaper(scene,{ground:solid,dipper:dipper?.papers,watch})
 let time=0
 let sag=0,tilt=0
 function deflect(x,z){return (sag+tilt*x)*span(z)+sag*.34*ramp(z)}
 function bridge(depth,angle){
   if(sag===depth&&tilt===angle)return
   sag=depth;tilt=angle
   for(const [pos,original] of flex){
     for(let i=0;i<pos.count;i++)pos.setY(i,original[3*i+1]-deflect(original[3*i],original[3*i+2]))
     pos.needsUpdate=true
   }
 }
 const dusk=room.rooms&&createDusk(scene,{sun,sky,bounce,rooms:room.rooms}),lamplight=room.rooms&&lampLight(scene,room.rooms)
 return {scene,dusk,height,solid,loose,props,spots:games.spots,touch:games.touch,play:games.play,train:life.train,movers:life.movers,bridge,deflect,stir(dt,rigs,scale){powder(dt,rigs,scale,solid);return {pops:burst(dt,rigs),crunch:oats(dt,rigs)}},update(dt,x=0,z=0,y=0){
   // Keep shadow resolution local even at the far corners, and up and down the mega ramp, which begins beside
   // the counter. On the counter and the table it stays at their height.
   const out=RAMP?max(counter.x0-x,x-table.x1,counter.z0-z,z-counter.z1,0):0
   follow(sun,x,z,-19,22,-20,y*min(1,out/10));dipper?.update(dt,x,z,y)
   time+=dt;whirl(dt);dusk?.update(dt);lamplight?.(dusk.value);trialScene.update();settle(solid);larder.settle(solid);life.update(dt,x,z);cook(airClock());turn(airClock());pop(airClock());dinner(airClock());room(time,x,y,z)
   flecks.position.set(.55*sin(time*.43),.28*sin(time*.65),.24*cos(time*.61))
 }}
}
