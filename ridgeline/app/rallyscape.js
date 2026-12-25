// What stands beside the Red Rock Rally, and the packed dirt drawn on it.
// Positions and contact shapes are in rally.js and props.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {grain} from './surface.js'
import {drawDebris} from './debris.js'
import {debris} from './props.js'
import {nearRally,rallyPath,rallyLength,rallyLine,gantry,tent} from './rally.js'
const {abs,sin,cos,PI,atan2,round,floor,min,max,hypot}=Math
const V=T.Vector3
let seed=77
const rand=()=>(seed=seed*16807%2147483647)/2147483647
// Width of the drawn road, soft edges included, and texture repeats per lap.
const WIDE=13.6,REPEATS=16
function paint(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
function dirt(){
 const map=paint(512,1024,(c,w,h)=>{
   const u=w/WIDE,v=h*REPEATS/rallyLength
   c.fillStyle='#d9ab84';c.fillRect(0,0,w,h)
   // Every mark is drawn three times so the texture repeats without a seam.
   const wrap=draw=>{for(const y of [-h,0,h]){c.save();c.translate(0,y);draw();c.restore()}}
   const blot=(x,y,r,color)=>wrap(()=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,r*2.6,0,0,7);c.fill()})
   for(let i=0;i<260;i++)blot(rand()*w,rand()*h,8+rand()*30,i%2?'#a3643b16':'#e9b88318')
   // Grooves polished by tires, wandering across the lane.
   const groove=(at,wide,color,swing,phase)=>{
     c.strokeStyle=color;c.lineWidth=wide*u;c.beginPath()
     for(let y=-20;y<=h+20;y+=8)c.lineTo(w/2+(at+swing*sin(2*PI*y/h+phase)+.12*sin(6*PI*y/h+phase*2))*u,y)
     c.stroke()
   }
   for(const s of [-1,1])for(const [wide,color] of [[1.5,'#8f573422'],[1.05,'#84492830'],[.62,'#6b372038']])groove(s*.72,wide,color,.55,0)
   for(let i=0;i<34;i++)groove((rand()-.5)*6.4,.09+rand()*.16,i%3?'#5f301c1e':'#f0c79620',.3+rand()*.5,rand()*7)
   // Tread blocks pressed into the damp parts.
   for(let i=0;i<9;i++){
     const x=(rand()-.5)*6,phase=rand()*7,from=rand()*h
     for(let k=0;k<70;k++){
       const y=(from+k*5)%h,X=w/2+(x+.5*sin(2*PI*y/h+phase))*u
       c.fillStyle='#54291828';c.fillRect(X-5,y,4,2.4);c.fillRect(X+1,y+2,4,2.4)
     }
   }
   // Loose gravel gathers off the line.
   for(let i=0;i<9000;i++){
     const side=rand()<.5?-1:1,x=side*(1.9+rand()**.7*4.9),r=.012+rand()**4*.055
     c.fillStyle=['#7e4428','#f0c898','#a9683f','#5c3322'][i%4]+'b8'
     c.beginPath();c.arc(w/2+x*u,rand()*h,max(.6,r*u),0,7);c.fill()
   }
   // Ragged edges fade into the desert.
   const image=c.getImageData(0,0,w,h),wave=Array.from({length:9},(_,i)=>[i+1,rand()*7,.34/(1+i*.4)])
   for(let y=0;y<h;y++)for(const s of [-1,1]){
     const edge=5.75+wave.reduce((n,[f,p,a])=>n+a*sin(2*PI*f*y/h*3+p*s),0)*.6
     for(let x=0;x<w/2;x++){
       const X=s<0?x:w-1-x,d=abs(X-w/2)/u
       const k=T.MathUtils.smoothstep(edge+.5-d+(rand()-.5)*.35,0,.95)
       image.data[(y*w+X)*4+3]=250*k
     }
   }
   c.putImageData(image,0,0)
 })
 map.wrapT=T.RepeatWrapping
 return grain(new T.MeshStandardMaterial({map,roughness:.94,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),{scale:3.4,tone:.34,bump:.05,gloss:.12})
}
// Reuse the ground's own triangles, so the road never floats or flickers.
function road(root,terrain){
 const pos=terrain.attributes.position,normal=terrain.attributes.normal,index=terrain.index.array
 const chunks=Array.from({length:REPEATS},()=>({ids:new Map(),xyz:[],up:[],uv:[],index:[]}))
 const cache=new Map()
 const spot=i=>{
   if(!cache.has(i)){
     const x=pos.getX(i),z=pos.getZ(i),p=nearRally(x,z)
     cache.set(i,p&&hypot(p.x-x,p.z-z)<WIDE/2+.5?[rallyLine(x,z)/WIDE+.5,(p.distance+(x-p.x)*p.dx+(z-p.z)*p.dz)/rallyLength*REPEATS]:null)
   }
   return cache.get(i)
 }
 for(let t=0;t<index.length;t+=3){
   if(pos.getZ(index[t])<109)continue
   const at=[spot(index[t]),spot(index[t+1]),spot(index[t+2])]
   if(at.some(p=>!p))continue
   const part=chunks[(floor(at[0][1])+REPEATS)%REPEATS]
   at.forEach(([u,v],k)=>{
     // Around the start line the lap distance wraps back to zero.
     const turn=round((at[0][1]-v)/REPEATS),id=index[t+k]+':'+turn
     if(!part.ids.has(id)){
       const i=index[t+k]
       part.ids.set(id,part.ids.size)
       part.xyz.push(pos.getX(i),pos.getY(i),pos.getZ(i));part.up.push(normal.getX(i),normal.getY(i),normal.getZ(i));part.uv.push(u,v+turn*REPEATS)
     }
     part.index.push(part.ids.get(id))
   })
 }
 const material=dirt()
 for(const {xyz,up,uv,index} of chunks){
   const g=new T.BufferGeometry()
   for(const [name,list,size] of [['position',xyz,3],['normal',up,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(list,size))
   g.setIndex(index)
   const mesh=new T.Mesh(g,material)
   mesh.receiveShadow=true;root.add(mesh)
 }
}
export function buildRally(scene,terrain,height){
 const root=new T.Group();scene.add(root)
 road(root,terrain)
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.7,...extra})
 const steel=mat(0xc9d0d4,{metalness:.6,roughness:.36}),black=mat(0x1b1f24,{roughness:.85}),cream=mat(0xfff0d2),orange=mat(0xf2581d),teal=mat(0x12798a),cloth=mat(0xffffff,{side:T.DoubleSide,roughness:.9})
 const add=(g,m,p,parent=root)=>{const o=new T.Mesh(g,m);o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o}

 // Start gantry: truss legs, a printed beam and two flags.
 {
   const p=rallyPath[0],arch=new T.Group(),{reach,top,r}=gantry
   arch.position.set(p.x,0,p.z);arch.rotation.y=atan2(-p.dx,-p.dz);root.add(arch)
   const deck=p.y+top
   for(const s of [-1,1]){
     const x=s*reach,foot=height(p.x-p.dz*x,p.z+p.dx*x)
     const tall=deck+.55-foot
     for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]])add(new T.CylinderGeometry(.035,.035,tall,8),steel,[x+u*r*.7,foot+tall/2,v*r*.7],arch)
     for(let y=0,i=0;y<tall-.4;y+=.4,i++)for(const v of [-1,1]){
       const brace=add(new T.CylinderGeometry(.018,.018,hypot(.4,r*1.4),6),steel,[x,foot+y+.2,v*r*.7],arch)
       brace.rotation.z=(i%2?1:-1)*atan2(r*1.4,.4)
       const other=add(brace.geometry,steel,[x+v*r*.7,foot+y+.2,0],arch)
       other.rotation.x=(i%2?1:-1)*atan2(r*1.4,.4)
     }
     add(new RoundedBoxGeometry(r*3.4,.16,r*3.4,1,.04),black,[x,foot+.05,0],arch)
     add(new T.CylinderGeometry(.02,.028,1.3,8),steel,[x,deck+1.2,0],arch)
     const flag=new T.PlaneGeometry(1,.6,10,1).translate(.5,0,0),q=flag.attributes.position
     for(let i=0;i<q.count;i++)q.setZ(i,.09*sin(q.getX(i)*6))
     flag.computeVertexNormals()
     add(flag,s>0?orange.clone():teal.clone(),[x,deck+1.5,0],arch).material.side=T.DoubleSide
   }
   const banner=paint(2048,192,(c,w,h)=>{
     c.fillStyle='#16242c';c.fillRect(0,0,w,h)
     c.fillStyle='#f2581d';c.beginPath();c.moveTo(330,0);c.lineTo(1718,0);c.lineTo(1660,h);c.lineTo(388,h);c.fill()
     for(const x0 of [0,w-288])for(let i=0;i<6;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#fff3da':'#11181d';c.fillRect(x0+i*48,j*48,48,48)}
     c.fillStyle='#fff6e4';c.textAlign='center';c.textBaseline='middle';c.font='italic 800 138px B, sans-serif'
     c.fillText('RED ROCK RALLY',w/2,h/2+8,1180)
   })
   const beam=reach*2+r*2.6
   add(new T.BoxGeometry(beam,1.1,.34),[black,black,black,black,mat(0xffffff,{map:banner}),mat(0xffffff,{map:banner})],[0,deck+.3,0],arch)
   for(let i=-3;i<=3;i++)add(new T.SphereGeometry(.09,12,8),mat(0xfff0c8,{emissive:0xffb45a,emissiveIntensity:1.8}),[i*1.35,deck-.29,0],arch)
 }
 // Timing tent. Its four legs are solid.
 {
   const {x,z,w,d,h}=tent,base=max(...[-1,1].flatMap(s=>[-1,1].map(t=>height(x+s*w,z+t*d))))+h
   for(const s of [-1,1])for(const t of [-1,1]){
     const y=height(x+s*w,z+t*d)-.2
     add(new T.CylinderGeometry(.06,.06,base-y,10),steel,[x+s*w,(base+y)/2,z+t*d])
   }
   const corners=[[-w-.15,0,-d-.15],[w+.15,0,-d-.15],[w+.15,0,d+.15],[-w-.15,0,d+.15]],roof=[],skirt=[]
   corners.forEach((a,i)=>{
     const b=corners[(i+1)%4],low=p=>[p[0],-.34,p[2]]
     roof.push(...b,...a,0,1.05,0);skirt.push(...low(a),...a,...b,...low(a),...b,...low(b))
   })
   for(const [list,m] of [[roof,orange.clone()],[skirt,cloth]]){
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(list,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(list.length/3*2),2));g.computeVertexNormals()
     m.side=T.DoubleSide;add(g,m,[x,base,z])
   }
 }

 // Loose things: one model per kind, around its own origin on the ground.
 const straw=grain(mat(0xffffff,{roughness:1,map:paint(256,128,(c,w,h)=>{
   c.fillStyle='#d9ab52';c.fillRect(0,0,w,h)
   for(let i=0;i<5200;i++){
     c.strokeStyle=['#f3d58c','#a87a2c','#e8bf66','#7e5a20'][i%4]+'a0';c.lineWidth=.6+rand()
     const x=rand()*w,y=rand()*h,a=(rand()-.5)*1.1;c.beginPath();c.moveTo(x,y);c.lineTo(x+13*cos(a),y+13*sin(a));c.stroke()
   }
 })}),{scale:5,tone:.3,bump:.05})
 const rubber=grain(mat(0x23262a,{roughness:.9}),{scale:4,tone:.2,bump:.02}),white=mat(0xf6efe0,{roughness:.6})
 const chevron=paint(512,192,(c,w,h)=>{
   c.fillStyle='#17222a';c.fillRect(0,0,w,h);c.fillStyle='#ffb21e'
   for(let i=0;i<4;i++){const x=26+i*122;c.beginPath();c.moveTo(x,18);c.lineTo(x+48,18);c.lineTo(x+104,h/2);c.lineTo(x+48,h-18);c.lineTo(x,h-18);c.lineTo(x+56,h/2);c.fill()}
 })
 const arrows=[1,-1].map(s=>{const map=chevron.clone();map.wrapS=T.RepeatWrapping;map.repeat.x=s;return mat(0xffffff,{map,roughness:.6})})
 const shift=(g,x,y,z)=>g.translate(x,y,z)
 const model={
   cone:()=>[
     {geometry:shift(new RoundedBoxGeometry(.86,.1,.86,1,.03),0,.05,0),material:black},
     {geometry:shift(new T.CylinderGeometry(.075,.32,1.1,20),0,.62,0),material:orange},
     {geometry:shift(new T.CylinderGeometry(.158,.214,.25,20),0,.72,0),material:white}],
   bale:()=>[
     {geometry:shift(new RoundedBoxGeometry(1.7,.84,.9,2,.07),0,.42,0),material:straw},
     ...[-.42,.42].map(x=>({geometry:shift(new T.BoxGeometry(.035,.86,.92),x,.42,0),material:orange}))],
   tire:({tint})=>[
     {geometry:new T.TorusGeometry(.36,.165,12,26).rotateX(PI/2),material:tint?white:rubber}],
   stake:({tint})=>[
     {geometry:shift(new T.CylinderGeometry(.03,.04,1.35,8),0,.675,0),material:white},
     {geometry:shift(new T.CylinderGeometry(.052,.052,.26,10),0,1.18,0),material:tint?orange:teal}],
   chevron:({tint})=>[
     // The board hangs in front of its posts.
     {geometry:shift(new T.BoxGeometry(2.3,.86,.05),0,1.05,.07),material:black},
     {geometry:shift(new T.PlaneGeometry(2.24,.8),0,1.05,.097),material:arrows[tint]},
     ...[-.8,.8].flatMap(x=>[{geometry:shift(new T.BoxGeometry(.09,1.4,.07),x,.7,0),material:steel},{geometry:shift(new T.BoxGeometry(.12,.07,.9),x,.035,0),material:steel}])]
 }
 const up=new V(0,1,0),n=new V(),turn=new T.Quaternion()
 // Set everything square on the slope it stands on.
 const specs=debris[0].map(spec=>{
   if(spec.flex)return spec
   const {x,z}=spec,e=.45
   n.set(height(x-e,z)-height(x+e,z),2*e,height(x,z-e)-height(x,z+e)).normalize()
   const lift=spec.lift??0
   return {...spec,x:x+n.x*lift,z:z+n.z*lift,y:height(x,z)+n.y*lift,lift:0,q:new T.Quaternion().setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,spec.turn??0))}
 })
 const props=drawDebris(root,specs,spec=>model[spec.kind](spec))
 return {root,props}
}
