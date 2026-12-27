// Tools shared by the scenery of the race-only tracks: batches of shapes,
// ribbons along the road, sawn wood, arrow boards and pennants. `layout` comes
// from racetrack.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {photo} from './surface.js'
import {split} from './cull.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round}=Math
const V=T.Vector3
export const curve=points=>new T.CatmullRomCurve3(points.map(p=>new V(...p)))
export function trackKit(scene,layout,{seed=97,margin=1.7}={}){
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
 const image=file=>{
   const source=globalThis.boot.texture(file),tex=new T.Texture(source)
   if(source.complete&&source.naturalWidth)tex.needsUpdate=true
   else source.addEventListener('load',()=>{tex.needsUpdate=true},{once:true})
   tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8
   return tex
 }
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.8,...props})
 // One mesh per material, cut into squares so what is out of view is not drawn.
 const batches=new Map(),euler=new T.Euler(),matrix=new T.Matrix4()
 let target=null
 function put(g,m){
   if(target){target.push({geometry:g,material:m});return}
   const flat=g.index?g.toNonIndexed():g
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
   if(m.userData.wood){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(3.04+.92*uv.getX(i))/8,uv.getY(i)*long/24)}
   put(g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(up,B.clone().sub(A).normalize()),one)),m)
 }
 const tube=(m,points,r,segments=points.length*6,sides=8)=>put(new T.TubeGeometry(curve(points),segments,r,sides),m)
 // Collect the parts of one loose object around its own origin.
 const piece=draw=>{target=[];draw();const parts=target;target=null;return parts}
 function flush(){
   for(const [m,parts] of batches){
     const o=new T.Mesh(mergeGeometries(parts),m)
     o.castShadow=o.receiveShadow=!m.transparent;scene.add(o)
     if(o.geometry.attributes.position.count>3000)split(o,48)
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
 const show=(g,m,{cast=false,order=0,cut=true}={})=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=cast;o.renderOrder=order;scene.add(o);if(cut)split(o,56);return o}
 // Many copies of one shape, in squares of the course for the same reason.
 function many(g,m,matrices,{colors=null,cast=true,cell=48}={}){
   const squares=new Map()
   matrices.forEach((v,i)=>{const key=floor(v.elements[12]/cell)+','+floor(v.elements[14]/cell);squares.get(key)?.push(i)??squares.set(key,[i])})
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
 return {scene,layout,rand,paint,image,mat,put,add,saw,wooden,box,cylinder,lathe,rod,tube,piece,flush,strip,show,many,road,claim,free,chevrons,pennants,grid,lamps,boards}
}
