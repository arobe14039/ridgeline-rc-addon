// Tools shared by the scenery of the race-only tracks: batches of shapes,
// ribbons along the road, sawn wood, arrow boards and pennants. `layout` comes
// from racetrack.js. `steps`: how many shades of gloss plain parts keep; fewer is
// less to draw.
import {indexed} from './indexed.js'
import {picture as load} from './pictures.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {photo} from './surface.js'
import {split} from './cull.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round}=Math
const V=T.Vector3
export const curve=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)))
export function trackKit(scene,layout,{seed=97,margin=1.7,cell=48,steps=8}={}){
 const {path,length,bounds}=layout,n=path.length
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
 const image=file=>load(file,{sharp:8})
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.8,...props})
 // One mesh per material, cut into squares so what is out of view is not drawn.
 const batches=new Map(),euler=new T.Euler(),matrix=new T.Matrix4()
 let target=null
 function put(g,m){
   if(target){target.push({geometry:g,material:m});return}
   const flat=indexed(g)
   for(const name of Object.keys(flat.attributes))if(!['position','normal','uv'].includes(name)&&!(name==='color'&&m.vertexColors))flat.deleteAttribute(name)
   batches.get(m)?.push(flat)??batches.set(m,[flat])
 }
 const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>put(g.applyMatrix4(matrix.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ')).setPosition(x,y,z)),m)
 // Wood grain runs along the longest side; every piece is cut from one of the
 // eight photographed boards.
 function saw(g,w,h,d,cut=floor(rand()*8),long=24){
   const p=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,shift=rand(),size=[w,h,d],main=size.indexOf(max(w,h,d)),get=[i=>p.getX(i),i=>p.getY(i),i=>p.getZ(i)],face=[i=>abs(N.getX(i)),i=>abs(N.getY(i)),i=>abs(N.getZ(i))]
   const [a,b]=[0,1,2].filter(i=>i!==main)
   for(let i=0;i<p.count;i++){
     const side=face[a](i)>face[b](i)?b:a,across=min(.5,max(-.5,get[side](i)/max(size[side],1.2)))
     uv.setXY(i,(cut+.5+across*.92)/8,(get[main](i)+(face[main](i)>.8?get[b](i):0))/long+shift)
   }
   return g
 }
 const boards=image('photo-boards.webp')
 const wooden=(color,roughness=.86)=>{const m=photo(mat(color,{roughness}),{map:boards,uv:true,depth:.05});m.userData.wood=true;return m}
 const box=(m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>{const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);add(m.userData.wood?saw(g,w,h,d):g,m,x,y,z,rx,ry,rz)}
 const cylinder=(m,x,y,z,r,h,sides=24,top=r)=>add(new T.CylinderGeometry(top,r,h,sides),m,x,y,z)
 const lathe=(m,points,x,y,z,k=36)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k),m,x,y,z)
 // Bar between two points.
 const up=new V(0,1,0),one=new V(1,1,1)
 function rod(m,a,b,r,top=r,sides=12){
   const A=new V(...a),B=new V(...b),long=A.distanceTo(B),g=new T.CylinderGeometry(top,r,long,sides)
   if(m.userData.wood){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(2.04+.92*uv.getX(i))/8,uv.getY(i)*long/24)}
   put(g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(up,B.clone().sub(A).normalize()),one)),m)
 }
 const tube=(m,points,r,segments=points.length*6,sides=8)=>put(new T.TubeGeometry(curve(points),segments,r,sides),m)
 // Collect the parts of one loose object around its own origin.
 const piece=draw=>{target=[];draw();const parts=target;target=null;return parts}
 // Parts painted in one plain color share a material and carry the color
 // themselves, so that forty pots of paint are not forty things to draw.
 const plain=m=>m.type==='MeshStandardMaterial'&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.transparent&&!m.vertexColors&&!m.emissive.getHex()&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile
 const paints=new Map()
 function gather(){
   for(const [m,parts] of [...batches])if(plain(m)||m.userData.wood){
     const wood=m.userData.wood
     const rough=round(m.roughness*steps)/steps,metal=round(m.metalness*4)/4,key=[wood,rough,metal,m.side,m.flatShading].join()
     let shared=paints.get(key)
     if(!shared&&wood){paints.set(key,shared=wooden(0xffffff,rough));shared.vertexColors=true;shared.userData.wood=false}
     else if(!shared)paints.set(key,shared=new T.MeshStandardMaterial({roughness:rough,metalness:metal,side:m.side,flatShading:m.flatShading,vertexColors:true}))
     for(const g of parts){const count=g.attributes.position.count,rgb=new Float32Array(count*3);for(let i=0;i<count;i++)m.color.toArray(rgb,i*3);g.setAttribute('color',new T.BufferAttribute(rgb,3))}
     const list=batches.get(shared)??[];for(const g of parts)list.push(g);batches.set(shared,list);batches.delete(m)
   }
 }
 function flush(){
   gather()
   for(const [m,parts] of batches){
     const o=new T.Mesh(mergeGeometries(parts),m)
     o.castShadow=o.receiveShadow=!m.transparent;scene.add(o)
     if(o.geometry.attributes.position.count>3000)split(o,cell)
   }
   batches.clear()
 }
 // A ribbon along the lap, from distance d0 to d1. `at(p, t)` is the place across
 // the road and the height over it, for t from 0 (left) to 1.
 function strip(d0,d1,cols,at,uv,{step=1,tone=null}={}){
   const i0=floor(d0/length*n),i1=min(n,round(d1/length*n)),pos=[],tex=[],col=[],idx=[],W=cols+1
   let rows=0
   for(let i=i0;;i=min(i1,i+step)){
     const p=path[i%n],d=p.distance+(i>=n?length:0)
     for(let k=0;k<=cols;k++){
       const [off,y]=at(p,k/cols,d);pos.push(p.x-p.dz*off,y,p.z+p.dx*off);tex.push(...uv(off,d,k/cols,p))
       if(tone)tone(p,off,d,k/cols).toArray(col,col.length)
     }
     rows++
     if(i>=i1)break
   }
   for(let r=0;r+1<rows;r++)for(let k=0;k<cols;k++){const a=r*W+k;idx.push(a,a+1,a+W+1,a,a+W+1,a+W)}
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
   if(tone)g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   g.setIndex(idx);g.computeVertexNormals()
   return g
 }
 const show=(g,m,{cast=false,order=0,cut=true}={})=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=cast;o.renderOrder=order;scene.add(o);if(cut)split(o,cell+8);return o}
 // Many copies of one shape, in squares of the course for the same reason.
 function many(g,m,matrices,{colors=null,cast=true,cell:square=cell}={}){
   const squares=new Map()
   matrices.forEach((v,i)=>{const key=floor(v.elements[12]/square)+','+floor(v.elements[14]/square);squares.get(key)?.push(i)??squares.set(key,[i])})
   return [...squares.values()].map(list=>{
     const mesh=new T.InstancedMesh(g,m,list.length)
     list.forEach((i,k)=>{mesh.setMatrixAt(k,matrices[i]);if(colors)mesh.setColorAt(k,colors[i])})
     mesh.castShadow=cast;mesh.receiveShadow=true;scene.add(mesh)
     return mesh
   })
 }
 const road=(p,off,over=0)=>layout.level(p,off,0,true)+over
 // How far a spot is from the nearest barrier, the edge and what stands there.
 const taken=[],claim=(x,z,r)=>taken.push([x,z,r])
 const free=(x,z,edge=true)=>{
   const s=layout.near(x,z);let d=edge?min(x-bounds.x0,bounds.x1-x,z-bounds.z0,bounds.z1-z):99
   if(s)d=min(d,s.off>0?s.off-s.p.right-margin:-s.off-s.p.left-margin)
   for(const [u,v,r] of taken)d=min(d,hypot(u-x,v-z)-r)
   return d
 }
 // ---- Arrow boards outside every bend ------------------------------------------------
 function chevrons({ink='#c4281f',paper='#f6f1e4',back,every=9,out=2.2,size=2.7,least=.03}){
   const face=flip=>paint(256,256,(c,w,h)=>{
     c.fillStyle=paper;c.fillRect(0,0,w,h);c.fillStyle=ink
     if(flip){c.translate(w,0);c.scale(-1,1)}
     for(const x of [10,120]){c.beginPath();c.moveTo(x,20);c.lineTo(x+54,20);c.lineTo(x+116,128);c.lineTo(x+54,236);c.lineTo(x,236);c.lineTo(x+62,128);c.fill()}
     c.setTransform(1,0,0,1,0,0);for(let i=0;i<120;i++){c.fillStyle='rgba(70,44,24,'+rand()*.35+')';c.beginPath();c.arc(rand()*w,h-rand()**2*h,1+rand()*3.4,0,7);c.fill()}
   }),arrows=[mat(0xffffff,{map:face(true),roughness:.6}),mat(0xffffff,{map:face(false),roughness:.6})]
   let since=0
   for(let d=0;d<length;d+=1){
     const {p}=layout.beside(d),turn=p.turn
     if(abs(turn)<least){since=0;continue}
     if(since++%every!==2)continue
     const s=turn>0?-1:1,wall=s*(s>0?p.right:p.left),q=layout.beside(d,wall+s*out),y=layout.level(p,wall),yaw=q.turn+s*.62
     // Turned towards whoever arrives.
     box(back,q.x,y+size*.93,q.z,size,size,.16,.04,0,yaw);add(new T.PlaneGeometry(size*.94,size*.94),arrows[turn>0?1:0],q.x+sin(yaw)*.1,y+size*.93,q.z+cos(yaw)*.1,0,yaw)
     for(const u of [-1,1])box(back,q.x+cos(yaw)*u*size/3-sin(yaw)*.12,y+size*.05,q.z-sin(yaw)*u*size/3-cos(yaw)*.12,.2,size*1.7,.14,0,0,yaw)
   }
 }
 // ---- Pennants on string over the road: [[distance, reach], ...] ------------------------
 function pennants(spans,{high=11.5,colors,time,string,post}){
   const tones=colors.map(c=>new T.Color(c)),pos=[],col=[],hang=[]
   for(const [d,w] of spans){
     const a=layout.beside(d,-w),b=layout.beside(d,w),base=layout.level(a.p,0),sag=t=>base+high-2.2*(1-(2*t-1)**2)
     post(a,base+high);post(b,base+high)
     tube(string,Array.from({length:9},(_,i)=>{const t=i/8;return [a.x+(b.x-a.x)*t,sag(t),a.z+(b.z-a.z)*t]}),.05,24,5)
     const count=floor(w*1.25),ux=(b.x-a.x)/(2*w),uz=(b.z-a.z)/(2*w)
     for(let i=0;i<count;i++){
       const t=(i+.5)/count,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=sag(t),c=tones[(i+d)%tones.length]
       pos.push(x-ux*.62,y,z-uz*.62,x+ux*.62,y,z+uz*.62,x,y-1.6,z);for(let k=0;k<3;k++){col.push(c.r,c.g,c.b);hang.push(k<2?0:1)}
     }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('loose',new T.Float32BufferAttribute(hang,1));g.computeVertexNormals()
   const m=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.85})
   m.onBeforeCompile=s=>{s.uniforms.time=time;s.vertexShader='uniform float time;attribute float loose;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float gust=time*2.6+position.x*.35+position.z*.3;transformed+=loose*vec3(.34*sin(gust),.06*sin(gust*2.),.34*cos(gust*.83));')}
   m.customProgramCacheKey=()=>'pennant'
   const flags=new T.Mesh(g,m);flags.castShadow=true;scene.add(flags)
 }
 // ---- Start line, grid and lamps ---------------------------------------------------------
 function grid({chalk,over=.036}){
   const check=paint(1024,128,(c,w,h)=>{for(let i=0;i<16;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#f4efe2':'#15181b';c.fillRect(i*64,j*64,64,64)}for(let i=0;i<1400;i++){c.fillStyle=['#6b442644','#fff2','#0002'][i%3];c.fillRect(rand()*w,rand()*h,2+rand()*6,2+rand()*3)}})
   show(strip(0,1.7,10,(p,t)=>{const o=(t*2-1)*(p.half-.5);return [o,road(p,o,over)]},(o,d,t)=>[t,d/1.7]),mat(0xffffff,{map:check,roughness:.8}),{cut:false})
   for(let slot=0;slot<8;slot++){
     const d=length-3-slot*2.3+1.9,s=(slot%2?1:-1)*2.7
     for(const [w,l,u,v] of [[2.5,.16,0,0],[.16,1.5,-1.2,-.75],[.16,1.5,1.2,-.75]]){const q=layout.beside(d+v,s+u);box(chalk,q.x,road(q.p,s+u,over-.004),q.z,w,.012,l,0,0,q.turn)}
   }
 }
 // A row of lamps across the road, `y` high. Red until the race is on.
 function lamps({x,y,z,turn,body}){
   const lamp=mat(0x5a0f0a,{emissive:0xff2a12,emissiveIntensity:.05,roughness:.3}),green=mat(0x0c4a1c,{emissive:0x25e85a,emissiveIntensity:1.6,roughness:.3})
   for(let i=0;i<5;i++){
     const u=(i-2)*1.5,X=x+cos(turn)*u,Z=z-sin(turn)*u
     box(body,X,y,Z,1.2,1.3,.6,.16,0,turn)
     for(const s of [-1,1])add(new T.SphereGeometry(.4,18,10).scale(1,1,.35),i%2?green:lamp,X+sin(turn)*s*.31,y,Z+cos(turn)*s*.31,0,turn)
   }
   return go=>{lamp.emissiveIntensity=go?.05:1.9;green.emissiveIntensity=go?1.6:.03}
 }
 // ---- What an RC club builds with: plywood, tape and cardboard -----------------------------
 const torn=(c,x,y,w,h,color='#2f78c4')=>{
   // A strip of painter's tape, its ends torn by hand.
   c.fillStyle=color;c.beginPath();const long=w>h,n=5,side=long?h:w
   const ends=[0,1].map(()=>Array.from({length:n+1},(_,i)=>i?(rand()-.3)*side*.28:0))
   for(let i=0;i<=n;i++)long?c.lineTo(x-ends[0][i],y+h*i/n):c.lineTo(x+w*i/n,y-ends[0][i])
   for(let i=n;i>=0;i--)long?c.lineTo(x+w+ends[1][i],y+h*i/n):c.lineTo(x+w*i/n,y+h+ends[1][i])
   c.fill();c.fillStyle='#ffffff18';long?c.fillRect(x,y,w,h*.3):c.fillRect(x,y,w*.3,h)
 }
 // Sheets side by side, each with arrows painted up the middle.
 const plywood=({sheets=1,arrows='#f7c23a'}={})=>mat(0xffffff,{roughness:.72,map:paint(sheets>1?1024:512,sheets>1?640:768,(c,w,h)=>{
   const W=w/sheets
   for(let s=0;s<sheets;s++){
     c.save();c.beginPath();c.rect(s*W,0,W,h);c.clip();c.fillStyle=['#a5743f','#ae7e49','#9b6c3a','#b08350'][s%4];c.fillRect(s*W,0,W,h)
     // One tall flame of grain per sheet, in a slightly darker tone.
     const cx=s*W+W*(.35+rand()*.3);c.strokeStyle='#5a321440';for(let i=0;i<13;i++){const r=(i+.6)*W*.085,top=h*(.42-.05*i);c.lineWidth=3+rand()*5;c.beginPath();c.moveTo(cx-r,h+10);c.bezierCurveTo(cx-r*1.05,h*.6,cx-r*.75,top,cx,top-r*.8);c.bezierCurveTo(cx+r*.75,top,cx+r*1.05,h*.6,cx+r,h+10);c.stroke()}
     c.restore()
     c.fillStyle='#5a351a90';if(s)c.fillRect(s*W-2,0,4,h)
   }
   // Arrows brushed on by hand.
   c.strokeStyle=arrows;c.lineJoin='round';c.lineCap='butt'
   const lanes=Array.from({length:sheets},(_,i)=>(i+.5)/sheets),a=(sheets>1?.095:.33)*w,thick=(sheets>1?.042:.12)*w
   for(const u of lanes)for(const v of [.32,.62,.92]){const y=v*h,tall=h*.17;c.lineWidth=thick;c.beginPath();c.moveTo(u*w-a,y);c.lineTo(u*w,y-tall);c.lineTo(u*w+a,y);c.stroke()
     c.globalAlpha=.25;c.strokeStyle='#8a5a20';c.lineWidth=2;for(let i=0;i<6;i++){const k=(i/5-.5)*thick*.8;c.beginPath();c.moveTo(u*w-a,y+k);c.lineTo(u*w,y-tall+k);c.lineTo(u*w+a,y+k);c.stroke()}c.globalAlpha=1;c.strokeStyle=arrows}
   // Tape over the seams, along the lip and at the corners.
   const t=(sheets>1?.022:.06)*w
   for(let s=1;s<sheets;s++)torn(c,s*W-t/2,h*.04,t,h*.92)
   torn(c,0,h-t*1.1,w,t*1.1);torn(c,0,0,t,h);torn(c,w-t,0,t,h)
   c.fillStyle='#6e737a';for(let s=0;s<sheets;s++)for(const u of [.12,.88])for(const v of [.12,.5,.86]){c.beginPath();c.arc((s+u)*W,v*h,sheets>1?4:6,0,7);c.fill()}
 })})
 let board=null
 // A box of cardboard with tape over the top; `open` shows its flaps.
 function carton(x,y,z,w,h,d,turn=0,{print=0,open=false,tape=true}={}){
   board??={plain:mat(0xb98a57,{roughness:.9}),inside:mat(0x8f6538,{roughness:.95}),tape:mat(0x2f78c4,{roughness:.62}),brown:mat(0xa06d38,{roughness:.45}),prints:[0,1,2].map(k=>mat(0xffffff,{roughness:.9,map:paint(256,256,(c,W,H)=>{
     c.fillStyle='#c5955f';c.fillRect(0,0,W,H);c.fillStyle='#a8794518';for(let i=0;i<W;i+=16)c.fillRect(i,0,8,H)
     c.strokeStyle=c.fillStyle='#4a2f1c';c.lineWidth=11;c.lineJoin=c.lineCap='round'
     if(k===0)for(const u of [84,172]){c.beginPath();c.moveTo(u,190);c.lineTo(u,72);c.moveTo(u-30,104);c.lineTo(u,70);c.lineTo(u+30,104);c.stroke();c.fillRect(50,204,156,10)}
     // A race car, drawn with a marker.
     if(k===1){c.beginPath();c.moveTo(34,160);c.lineTo(48,120);c.lineTo(98,112);c.lineTo(124,80);c.lineTo(172,82);c.lineTo(186,116);c.lineTo(224,124);c.lineTo(224,160);c.closePath();c.stroke();for(const u of [82,184]){c.beginPath();c.arc(u,164,24,0,7);c.fill()}}
     if(k===2){c.font='800 92px B, sans-serif';c.textAlign='center';c.fillText('RC',128,118);c.font='800 54px B, sans-serif';c.fillText('PARTS',128,180)}
   })}))}
   const at=(u,v)=>[x+cos(turn)*u+sin(turn)*v,z-sin(turn)*u+cos(turn)*v],B=board
   box(B.plain,x,y+h/2,z,w,h,d,.08,0,turn)
   const p=B.prints[print%3],s=min(w,h)*.72
   for(const k of [-1,1]){const [X,Z]=at(0,k*(d/2+.02));add(new T.PlaneGeometry(s,s),p,X,y+h*.5,Z,0,turn+(k<0?PI:0))}
   if(open){
     add(new T.PlaneGeometry(w*.94,d*.94),B.inside,x,y+h+.012,z,-PI/2,0,0)
     for(const k of [-1,1]){const [X,Z]=at(0,k*(d/2+d*.17));box(B.plain,X,y+h-d*.05,Z,w*.97,.09,d*.38,0,k*.35,turn);const [U,V]=at(k*(w/2+w*.14),0);box(B.plain,U,y+h+.02+w*.05,V,w*.32,.09,d*.97,0,0,turn,k*.5)}
   }else if(tape){
     box(B.brown,x,y+h+.01,z,w+.03,.03,d*.13,0,0,turn)
     for(const k of [-1,1]){const [X,Z]=at(k*(w/2+.012),0);box(B.brown,X,y+h*.86,Z,.03,h*.28,d*.13,0,0,turn)}
   }
   return y+h
 }
 // Raked, packed soil: broad patches, soft rake lines along the road and small stones in loose groups.
 const soil=()=>mat(0xffffff,{roughness:.95,vertexColors:true,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#ebe5de';c.fillRect(0,0,w,h)
   const around=(x,y,r,draw)=>{for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h])if(X>-r&&X<w+r&&Y>-r&&Y<h+r)draw(X,Y)}
   for(let i=0;i<70;i++){
     const r=70+rand()*150,shade=i%2?'255,250,240':'120,84,60',a=rand()*3
     around(rand()*w,rand()*h,r,(X,Y)=>{const g=c.createRadialGradient(0,0,r*.45,0,0,r);g.addColorStop(0,`rgba(${shade},.13)`);g.addColorStop(1,`rgba(${shade},0)`);c.save();c.translate(X,Y);c.rotate(a);c.scale(1,.55);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore()})
   }
   for(let i=0;i<64;i++){
     const x=(i+.3*rand())*w/64,long=180+rand()*420,bow=rand()*14-7,thick=3+rand()*4,dark=i%2
     around(x,rand()*h,600,(X,Y)=>{c.fillStyle=dark?'#7a543a1e':'#ffffff2c';c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(X+bow+thick,Y+long/2,X,Y+long);c.quadraticCurveTo(X+bow-thick,Y+long/2,X,Y);c.fill()})
   }
   for(let i=0;i<15;i++){
     const x0=rand()*w,y0=rand()*h
     for(let k=2+floor(rand()*4);k--;){
       const r=5+rand()*9,a=rand()*3,fill=['#fff6e6','#e2cdb4','#cdb9a6'][floor(rand()*3)]
       around(x0+rand()*110-55,y0+rand()*110-55,40,(X,Y)=>{
         const oval=(dx,dy,k,style)=>{c.fillStyle=style;c.beginPath();c.ellipse(X+dx,Y+dy,r*k,r*.74*k,a,0,7);c.fill()}
         oval(r*.35,r*.4,1.15,'#5a382440');oval(0,0,1,fill);oval(-r*.2,-r*.2,.6,'#ffffff55')
       })
     }
   }
 })})
 // Drain pipe, as RC clubs lay round their tracks, pegged down and taped:
 // [place beside the road, height, slope] for every 3 units of it.
 function drains(list){
   const o=new T.Object3D();o.rotation.order='YXZ'
   const ribs=[],N=6,LONG=3.06;for(let k=0;k<=N*4;k++){const at=k%4,z=(k/(N*4)-.5)*LONG;ribs.push(new T.Vector2(at===1||at===2?.84:.7,z))}
   const pipe=new T.LatheGeometry(ribs,14).rotateX(PI/2),orange=mat(0xe06a24,{roughness:.48,side:T.DoubleSide}),blue=mat(0x2f78c4,{roughness:.62}),peg=wooden(0xc99a63),laid=[],bands=[],pegs=[],pegHeads=[]
   list.forEach(([q,y,fall,d],k)=>{
     o.position.set(q.x,y+.76,q.z);o.rotation.set(fall,q.turn,0);o.updateMatrix();laid.push(o.matrix.clone())
     if(k%4)return
     const w=(rand()-.5)*.06;o.rotation.set(fall,q.turn+w,0);o.updateMatrix();bands.push(o.matrix.clone())
     for(const s of [-1,1]){o.position.set(q.x+cos(q.turn)*s*1.02,y+.7,q.z-sin(q.turn)*s*1.02);o.rotation.set(0,q.turn,s*.07);o.updateMatrix();pegs.push(o.matrix.clone())}
   })
   many(pipe,orange,laid);many(new T.CylinderGeometry(.88,.88,.62,18,1,true).rotateX(PI/2),blue,bands)
   {const g=new T.BoxGeometry(.24,2.5,.34);saw(g,.24,2.5,.34);many(g,peg,pegs)}
 }
 // ---- Benches of toys beside the road, who hop when somebody comes past -----------------
 // stands: [distance, side, width, rows, height above the road, gap to the barrier].
 // kinds: [scan, size]. `glow` lifts scans that were photographed dark.
 function crowd({larder,stands,kinds,benches,leg,ground,moving,density,glow=1}){
   const seats=kinds.map(()=>[]),o=new T.Object3D()
   for(const [d,s,w,rows=3,base=1,out=3] of stands){
     const a=layout.beside(d),wall=s>0?a.p.right:a.p.left,c=layout.beside(d,s*(wall+out)),y0=layout.level(a.p,s*wall),yaw=a.turn-s*PI/2,at=(u,v)=>[c.x+cos(yaw)*u-sin(yaw)*v,c.z-sin(yaw)*u-cos(yaw)*v]
     for(let row=0;row<rows;row++){
       const top=y0+base+row*2.1,[x,z]=at(0,row*3.4+1.5),foot=min(ground(...at(-w/2,row*3.4+1.5)),ground(...at(w/2,row*3.4+1.5)),top-1)-.5
       box(benches[row%benches.length],x,top,z,w,.36,3,.06,0,yaw)
       for(let u=-w/2+.5;u<=w/2;u+=(w-1)/4){const [X,Z]=at(u,row*3.4+1.5);box(leg,X,(top+foot)/2,Z,.5,top-foot,2.4,0,0,yaw)}
       for(let i=0,k=floor(w/4.4);i<k;i++){if((i*5+row*3)%9===0)continue;const [X,Z]=at((i+.5)*w/k-w/2+(rand()-.5)*.5,row*3.4+1.5),a=rand()*9
         seats[(i+row)%kinds.length].push({x:X,y:top+.18,z:Z,yaw:yaw+(rand()-.5)*.6,a,near:0,tint:new T.Color().setHSL(.06+.12*(a%1),.35,.7).multiplyScalar(glow)})}
     }
     for(let u=-w/2;u<=w/2;u+=3)claim(...at(u,3.4*rows/2),3.4*rows/2)
     // Where paper is thrown from on the last lap (raceitems.js).
     {const [x,z]=at(0,1);(scene.userData.stands??=[]).push({x,y:y0+base+2.4,z,w,yaw})}
   }
   const teams=kinds.map(([id,k],i)=>({mesh:larder.crowd(id,seats[i].length),list:seats[i],k,seen:[]}));for(const {mesh} of teams)scene.add(mesh)
   // Only those near enough to be made out are drawn.
   let lastX=1e9,lastZ=0
   moving.push((t,dt,px,pz)=>{
     const fresh=hypot(px-lastX,pz-lastZ)>5,reach=62+40*density.value
     if(fresh){lastX=px;lastZ=pz}
     for(const team of teams){
       const {mesh,list,k}=team
       if(fresh){team.seen=list.filter(s=>hypot(px-s.x,pz-s.z)<reach);mesh.count=team.seen.length;if(glow!==1){team.seen.forEach((s,i)=>mesh.setColorAt(i,s.tint));if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}}
       let moved=fresh
       team.seen.forEach((s,i)=>{const {x,y,z,yaw,a}=s,near=max(0,min(1,(40-hypot(px-x,pz-z))/22));if(!near&&!s.near&&!fresh)return;s.near=near;moved=true;o.position.set(x,y+near*abs(sin(t*5.6+a*3))**1.4*.9,z);o.rotation.set(0,yaw,near*.1*sin(t*5.6+a*3));o.scale.setScalar(k*(1+.16*(a%1)));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
       if(moved)mesh.instanceMatrix.needsUpdate=true
     }
   })
 }
 // Paper windmills on sticks, which spin in the wind: [x, y, z, size, turn].
 function pinwheels(spots,{colors,moving}){
   const pos=[],idx=[];for(let i=0;i<4;i++){const a=i*PI/2,P=(r,b,z)=>pos.push(cos(a+b)*r,sin(a+b)*r,z);P(0,0,.12);P(1,0,0);P(1.12,PI/4,.02);P(.5,PI/3,.3);const k=i*4;idx.push(k,k+1,k+2,k,k+2,k+3)}
   const flat=new T.BufferGeometry();flat.setAttribute('position',new T.Float32BufferAttribute(pos,3));flat.setIndex(idx);const g=flat.toNonIndexed();g.computeVertexNormals()
   const stick=mat(0xe9d3a6,{roughness:.7}),pin=mat(0xd9b25a,{roughness:.35,metalness:.3}),sheet=mat(0xffffff,{side:T.DoubleSide,roughness:.6}),o=new T.Object3D();o.rotation.order='YXZ'
   const wheels=new T.InstancedMesh(g,sheet,spots.length);wheels.castShadow=true;wheels.frustumCulled=false;scene.add(wheels)
   spots.forEach(([x,y,z,s],i)=>{rod(stick,[x,y-.5,z],[x,y+s*2.5,z],s*.05,s*.05,6);wheels.setColorAt(i,new T.Color(colors[i%colors.length]))})
   for(const [x,y,z,s,a] of spots)add(new T.SphereGeometry(s*.1,8,6),pin,x+sin(a)*s*.42,y+s*2.4,z+cos(a)*s*.42)
   const turnAll=(t,dt,X,Z)=>{
     spots.forEach(([x,y,z,s,a],i)=>{o.position.set(x+sin(a)*s*.14,y+s*2.4,z+cos(a)*s*.14);o.rotation.set(0,a,-t*(2.2+(i*.37%1)*1.8)-.8*sin(t*.5+i));o.scale.setScalar(s);o.updateMatrix();wheels.setMatrixAt(i,o.matrix)})
     wheels.instanceMatrix.needsUpdate=true
   }
   turnAll(0);moving.push(turnAll)
 }
 return {scene,layout,rand,paint,image,mat,put,add,saw,wooden,box,cylinder,lathe,rod,tube,piece,flush,strip,show,many,road,claim,free,chevrons,pennants,grid,lamps,boards,plywood,carton,crowd,pinwheels,soil,drains}
}

// ---- Steam and spray: soft round puffs ------------------------------------------------------------------------------
export function puffs({scene,paint}){
 const soft=paint(128,128,(c,w)=>{const g=c.createRadialGradient(64,58,4,64,64,62);g.addColorStop(0,'#ffffffff');g.addColorStop(.45,'#ffffffb0');g.addColorStop(1,'#ffffff00');c.clearRect(0,0,w,w);c.fillStyle=g;c.fillRect(0,0,w,w)})
 return (count,{color,opacity})=>{
   const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1),spot=new T.InstancedBufferAttribute(new Float32Array(count*4),4),fade=new T.InstancedBufferAttribute(new Float32Array(count),1)
   g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);g.setAttribute('spot',spot);g.setAttribute('fade',fade);g.instanceCount=count
   const o=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:soft},color:{value:new T.Color(color)},opacity:{value:opacity}},
     vertexShader:'attribute vec4 spot;attribute float fade;varying vec2 at;varying float k;void main(){at=uv;k=fade;vec4 p=modelViewMatrix*vec4(spot.xyz,1.);p.xy+=position.xy*spot.w;gl_Position=projectionMatrix*p;}',
     fragmentShader:'uniform sampler2D map;uniform vec3 color;uniform float opacity;varying vec2 at;varying float k;void main(){vec4 c=texture2D(map,at);gl_FragColor=vec4(color*(.82+.18*at.y),c.a*k*opacity);\n#include <colorspace_fragment>\n}'}))
   o.frustumCulled=false;o.renderOrder=3;scene.add(o)
   return {mesh:o,each(fn){for(let i=0;i<count;i++)fn(i,(x,y,z,s,a)=>{spot.setXYZW(i,x,y,z,s);fade.setX(i,a)});spot.needsUpdate=fade.needsUpdate=true}}
 }
}
