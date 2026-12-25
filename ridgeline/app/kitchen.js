import {items,span,ramp} from './shared.js'
import {furnish} from './workshop.js'
import {debris} from './props.js'
import {drawDebris} from './debris.js'
import {follow,windows} from './lighting.js'
import {dressOffroad} from './offroadscape.js'
import {basin,south,north} from './offroad.js'
import {grain} from './surface.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {terrainPatches,tableWidth,tableDepth,tableCenter,books,cans,rollers,deck,paperHeight,surface,heightFieldGrid} from './tabletop.js'
const {abs,max,sin,cos,hypot,PI}=Math
export function buildKitchen(){
 const scene=new T.Scene(),loader=new T.TextureLoader()
 const image=file=>{
   const source=globalThis.boot?.texture(file)
   const tex=source?new T.Texture(source):loader.load(new URL(file,import.meta.url).href)
   if(source){
     if(source.complete&&source.naturalWidth)tex.needsUpdate=true
     else source.addEventListener("load",()=>{tex.needsUpdate=true},{once:true})
   }
   tex.colorSpace=T.SRGBColorSpace
   return tex
 }
 scene.fog=new T.FogExp2(0xffeacd,.008)
 const pano=image('kitchen.jpg')
 pano.mapping=T.EquirectangularReflectionMapping
 scene.background=scene.environment=pano
 scene.backgroundRotation.y=scene.environmentRotation.y=-.98
 scene.backgroundBlurriness=.02
 scene.environmentIntensity=.56
 scene.userData.studio={pano,panels:[[-.6,.75,7,4,0xffe2b8,9],[2.2,.9,2,9,0xcfe6ff,5],[1.1,1.35,3,3,0xfff4e2,5]]}
 scene.backgroundIntensity=1.12
 const sun=new T.DirectionalLight(0xffd9a6,5.2)
 sun.position.set(-19,27,-25);sun.target.position.set(0,0,-5)
 sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-28,right:28,bottom:-27,top:27,near:.5,far:85})
 sun.shadow.bias=-.00013;sun.shadow.normalBias=.023;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0xfff5ed,0xe6a372,.1))
 windows(scene,{width:200,depth:tableDepth+66,height:19,z:tableCenter})
 const bounce=new T.DirectionalLight(0xbdeaff,.3)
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
   batches.get(m).push(g.index?g.toNonIndexed():g)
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
 const oak=grain(mat(0xffdbb1,{map:wood,bumpMap:wood,bumpScale:.09,roughness:.36}),{scale:1.1,tone:.1,bump:.004,gloss:.34})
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
 const patches=terrainPatches()
 const foil=mat(0xebe8db,{metalness:.84,roughness:.24})
 const dark=mat(0x283039),cream=mat(0xffedbf),red=mat(0xe34222),blue=mat(0x007c89),yellow=mat(0xffad12)
 const card=grain(mat(0xc78e55,{map:wood,roughness:.86}),{scale:2,tone:.16,bump:.02})
 const tape=mat(0x168caa,{roughness:.47})
 // Typeset a fictional newspaper, then lay strips across a crumpled height field.
 const news=paint(1536,1536,(c,w,h)=>{
   c.fillStyle='#e5d9bc';c.fillRect(0,0,w,h)
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
     c.save();c.translate(i*384+192,j*384+192);c.rotate((rand()-.5)*.35)
     c.fillStyle=['#eddfc2','#faf2de','#c9cbc2','#eee5cc'][i^j];c.fillRect(-192,-192,384,384)
     c.fillStyle='#363531';c.font='bold 37px Georgia'
     c.fillText(['THE DAILY RC','TRAIL TIMES','ROCK & ROLL','RIDGELINE'][i^j],-172,-136)
     c.fillRect(-172,-128,340,4)
     for(let k=0;k<3;k++)for(let line=0;line<24;line++){
       const x=-172+k*115,y=-106+line*12
       c.font='10px serif';c.fillText(['On a little wooden table','the crew built a summit','of paper, glue and twine.','Climbing into the light,','the four wheels gripped'][line%5],x,y,105)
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
 const solid=surface(sample,patches,true)
 const papier=mat(0xfffafa,{map:news,flatShading:true,roughness:.93})
 const hill=new T.Mesh(paper,papier);hill.castShadow=hill.receiveShadow=true;scene.add(hill)
 for(const side of [-1,1])for(let i=0;i<4;i++)box(tape,-11+side*6.96,.032,-4-4*i,1.38,.025,.55,0,0,(rand()-.5)*.36)
 const labels=['CHERRY','CITRUS','LIME'].map((flavor,i)=>{
   const label=paint(1024,512,(c,w,h)=>{
     c.fillStyle=['#cf2321','#f68121','#007880'][i];c.fillRect(0,0,w,h)
     for(let k=0;k<2;k++){
       c.save();c.translate(256+k*512,256);c.rotate(-.13)
       c.fillStyle='#fff0ce';c.textAlign='center'
       c.font='bold 26px sans-serif';c.fillText('★   TRAIL   ★',0,-125)
       c.font='italic bold 150px Georgia';c.fillText('Fizz',0,24)
       c.lineWidth=9;c.strokeStyle='#fff0ce';c.beginPath();c.moveTo(-135,48);c.quadraticCurveTo(0,25,140,55);c.stroke()
       c.font='bold 38px sans-serif';c.fillText(flavor,0,112)
       c.font='18px sans-serif';c.fillText('SPARKLING   •   330 ml',0,161)
       c.restore()
     }
   })
   return mat(0xffffff,{map:label,metalness:.26,roughness:.31})
 })
 cans.forEach(([x,z],i)=>{
   if(i>=4)part(i-4)
   shade(x,z,3.6,3.6)
   const body=new T.LatheGeometry([[.85,.08],[.98,.21],[1,.27],[1,2.78],[.85,3.06]].map(v=>new T.Vector2(...v)),64)
   for(let k=0;k<body.attributes.uv.count;k++)body.attributes.uv.setY(k,body.attributes.position.getY(k)/3.1)
   add(body,labels[i%3],x,0,z,0,PI/2+.24*sin(i))
   for(const y of [.086,3.09])ring(foil,x,y,z,.854,.061)
   cylinder(foil,x,3.045,z,.846,.055)
   ring(foil,x,3.075,z,.66,.016)
   add(new T.TorusGeometry(.15,.05,8,22).scale(1,1.75,1),foil,x,3.1,z,PI/2)
   endPart()
 })
 // Bend the actual ramp and slat vertices with the server spring.
 bending=true
 // Corrugated approach ramps and separate craft sticks over the can piers.
 const slats=[0xffdfaa,0xffebb8,0xeacc94,0xffde91].map(color=>mat(color,{map:wood}))
 const slope=Math.atan(.575),length=hypot(5.6,3.22)
 for(const side of [-1,1]){
   const z=-11+side*5.2,angle=side*slope
   box(card,0,1.5,z,3.82,.18,length,.032,angle)
   for(let j=-1;j<=1;j+=2){
     box(tape,j*1.62,1.614,z,.33,.027,length,0,angle)
     box(card,j*1.44,3.01,-11,.24,.22,5.5,.024)
   }
   for(let j=-2;j<=2;j++){
     const v=z+j*.95
     box(cream,0,deck(v)+.012,v,2.54,.038,.085,0,angle)
   }
   shade(0,z,7.5,11)
 }
 for(let i=0;i<12;i++)box(slats[i%4],0,3.15,-13.2+i*.4,3.83,.14,.387,.066,0,(rand()-.5)*.012)
 shade(0,-11,7,11)
 bending=false
 // Hand-cut pennants on skewers and sagging cotton string.
 function flag(x,y,z,color){
   cylinder(card,x,y+1.08,z,.044,2.16,10)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,-.69,0,1.14,-.28,.12],3))
   g.setAttribute('uv',new T.Float32BufferAttribute([0,1,0,0,1,.5],2))
   g.computeVertexNormals();color.side=T.DoubleSide
   add(g,color,x,y+2.16,z)
 }
 for(const side of [-1,1]){
   const x=side*1.89
   for(const z of [-13.3,-8.7])flag(x,3.2,z,side===1?yellow:red)
   const path=new T.CatmullRomCurve3([new T.Vector3(x,4.39,-13.3),new T.Vector3(x,3.88,-11),new T.Vector3(x,4.39,-8.7)])
   add(new T.TubeGeometry(path,18,.036,6,false),cream,0,0,0)
 }
 const pages=mat(0xffedcc,{map:paint(16,128,c=>{
   for(let i=0;i<128;i++){c.fillStyle='hsl(40 34% '+(68+rand()*31)+'%)';c.fillRect(0,i,16,1)}
 })})
 const covers=[blue,red,dark,yellow]
 books.forEach(([x,z,w,d,y],i)=>{
   part(23+i)
   const m=covers[i%4]
   box(pages,x,y-.117,z,w-.13,.17,d-.12,.025)
   for(const dy of [-.215,-.02])box(m,x,y+dy,z,w,.04,d,.019)
   box(m,x-w/2+.07,y-.116,z,.16,.23,d,.071)
   for(const side of [-1,1])box(cream,x+side*(w/2-.24),y+.006,z,.024,.008,d-.48)
   endPart()
 })
 for(const [i,[x,r]] of rollers.entries()){
   part(14+i)
   add(new T.CylinderGeometry(r,r,6.2,6),covers[i%4],x,r,6,PI/2)
   add(new T.ConeGeometry(r,.51,6),cream,x,r,2.65,-PI/2)
   add(new T.ConeGeometry(.045,.15,6),dark,x,r,2.4,-PI/2)
   add(new T.CylinderGeometry(r,r,.35,16),foil,x,r,9,PI/2)
   shade(x,6,.9,8)
   endPart()
 }
 const glaze=mat(0x2c9095,{roughness:.16})
 shade(18,-15,7,7)
 const cup=new T.LatheGeometry([[0,.04],[1.74,.04],[1.93,.19],[2.12,4.3],[2.08,4.4],[1.95,4.4],[1.91,4.25],[1.8,.33],[0,.33]].map(v=>new T.Vector2(...v)),72)
 add(cup,glaze,18,0,-15)
 ring(cream,18,4.38,-15,2.02,.088)
 cylinder(mat(0x321104,{roughness:.18}),18,3.9,-15,1.935,.05)
 add(new T.TorusGeometry(1.22,.248,12,48).scale(1,1.19,1),glaze,19.96,2.34,-15)
 // Tape lanes and a worn checker strip at the staging area.
 const grid=paint(1024,128,(c,w,h)=>{
   c.fillStyle='#fff2d4';c.fillRect(0,0,w,h)
   c.fillStyle='#263441'
   for(let i=0;i<16;i++)c.fillRect(i*64,i%2*64,64,64)
   for(let i=0;i<6000;i++){c.fillStyle='#ceb58642';c.fillRect(rand()*w,rand()*h,3,1)}
 })
 box(mat(0xffffff,{map:grid}),0,.016,-2.6,4.6,.02,.57,.008)
 for(const s of [-1,1]){
   box(tape,s*2.17,.01,.16,.21,.016,5.15,0,0,s*.022)
   for(let i=0;i<5;i++)box(cream,s*2.45,.022,-1.8+i,.17,.018,.51)
   for(let i=0;i<3;i++)box(yellow,s*(3+i*.57),.019,-1,.33,.018,.86,0,0,-.38)
 }
 // Printed kraft sign fastened to a pair of skewers.
 function placard({heading,caption}){
   const x=0,z=0,turn=0
   const face=paint(768,384,(c,w,h)=>{
     c.fillStyle='#e7bf86';c.fillRect(0,0,w,h)
     for(let i=0;i<22000;i++){c.fillStyle=rand()<.4?'#74421419':'#fff2';c.fillRect(rand()*w,rand()*h,5,1)}
     c.strokeStyle='#4a301f';c.lineWidth=8;c.strokeRect(21,20,w-42,h-40)
     c.textAlign='center';c.fillStyle='#433126';c.font='bold 132px B, sans-serif';c.fillText(heading,384,181,672)
     c.fillStyle='#af3815';c.font='bold 70px sans-serif';c.fillText(caption,384,288,655)
   })
   box(card,x,1.78,z,3.16,1.58,.09,.04,0,turn)
   add(new T.PlaneGeometry(3.13,1.55),mat(0xffffff,{map:face}),x+.05*sin(turn),1.78,z+.05*cos(turn),0,turn)
   // The skewers run up the back of the board and stop below its top edge.
   for(const s of [-1,1]){
     const u=x+s*1.14*cos(turn)-.095*sin(turn),v=z-s*1.14*sin(turn)-.095*cos(turn)
     cylinder(card,u,1.23,v,.052,2.46,10)
     box(tape,u,.04,v,.34,.08,.87,.025,0,turn)
   }
 }
 const title=paint(1024,512,(c,w,h)=>{
   c.fillStyle='#ffdb85';c.textAlign='center'
   c.strokeStyle='#ffdb85';c.lineWidth=8;c.strokeRect(38,38,948,436)
   c.font='64px Georgia';c.fillText('THE FIELD GUIDE TO',512,170)
   c.font='bold 135px Georgia';c.fillText('CRAWLING',512,333,850)
   c.font='40px Georgia';c.fillText('•   VOL.  01   •',512,410)
 })
 const [bx,bz,bw,bd,by]=books.at(-1)
 target=loose.at(-1)
 add(new T.PlaneGeometry(bw-.8,bd-.33),mat(0xffffff,{map:title,transparent:true}),bx,by+.009,bz,-PI/2)
 endPart()
 furnish({part,endPart,scene,patches,box,mat,add,paint,ring,cylinder,shade,foil,cream,card,dark,red,blue,yellow,rand})
 const cone=mat(0xfa5617)
 const models={placard,flag:({tint})=>flag(0,0,0,tint?yellow:red),cone(){
   box(cone,0,.063,0,.86,.12,.86,.055)
   add(new T.ConeGeometry(.36,1.27,16),cone,0,.75,0)
   cylinder(cream,0,.75,0,.199,.16,16)
 }}
 const scanned=dressOffroad({scene,image,loose:debris[1].filter(o=>o.scan),box,cylinder,add,mat,ring,shade})
 const drawn=drawDebris(scene,debris[1].filter(o=>!o.scan),spec=>piece(()=>models[spec.kind](spec)))
 const props=debris[1].map(spec=>spec.scan?scanned[spec.kind](spec):drawn.find(item=>item.spec===spec))
 // Batch static geometry by material to keep draw calls down.
 for(const [m,parts] of batches){
   const item=new T.Mesh(mergeGeometries(parts),m)
   item.castShadow=item.receiveShadow=m!==shadow
   scene.add(item)
 }
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1350},()=>[(rand()-.5)*tableWidth,rand()*14,(rand()-.5)*tableDepth+tableCenter]).flat(),3))
 const flecks=new T.Points(dust,new T.PointsMaterial({size:.032,color:0xffeabd,transparent:true,opacity:.52,depthWrite:false}))
 scene.add(flecks)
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
 return {scene,height,solid,loose,props,bridge,deflect,update(dt,x=0,z=0){
   // Keep shadow resolution local even at the far corners.
   follow(sun,x,z,-19,22,-20)
   time+=dt
   flecks.position.set(.55*sin(time*.43),.28*sin(time*.65),.24*cos(time*.61))
 }}
}
