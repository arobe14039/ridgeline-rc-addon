// What stands beside the dirt tracks of Red Rock Pass, the Rally and the Copperhead,
// and the packed dirt drawn on them. Positions and contact shapes are in rally.js,
// basin.js and props.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {grain} from './surface.js'
import {drawDebris} from './debris.js'
import {debris} from './props.js'
import {nearRally,rallyPath,rallyLength,gantry,tent} from './rally.js'
import {nearCopper,copperPath,copperLength,copperGantry} from './basin.js'
const {abs,sin,cos,PI,atan2,round,floor,min,max,hypot}=Math
const V=T.Vector3
let seed=77
const rand=()=>(seed=seed*16807%2147483647)/2147483647
// Width of the drawn road, soft edges included, and how often its picture repeats in a lap.
const WIDE=13.6,REPEATS=16
const tracks={
 rally:{near:nearRally,length:rallyLength,wide:WIDE,repeats:REPEATS,above:109},
 // Nothing is drawn on the ground below the bridge for the road that crosses it.
 copper:{near:(x,z)=>nearCopper(x,z,p=>!p.over),length:copperLength,wide:15.9,repeats:19,above:-1e9}
}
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
   c.fillStyle='#cf9660';c.fillRect(0,0,w,h)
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
   for(let i=0;i<14;i++)groove((rand()-.5)*6.4,.2+rand()*.3,i%3?'#5f301c1e':'#f0c79620',.3+rand()*.5,rand()*7)
   // Tread blocks pressed into the damp parts.
   for(let i=0;i<9;i++){
     const x=(rand()-.5)*6,phase=rand()*7,from=rand()*h
     for(let k=0;k<70;k++){
       const y=(from+k*5)%h,X=w/2+(x+.5*sin(2*PI*y/h+phase))*u
       c.fillStyle='#54291828';c.fillRect(X-5,y,4,2.4);c.fillRect(X+1,y+2,4,2.4)
     }
   }
   // Loose gravel gathers off the line.
   for(let i=0;i<1500;i++){
     const side=rand()<.5?-1:1,x=side*(1.9+rand()**.7*4.9),r=.03+rand()**3*.09
     c.fillStyle=['#a9663c','#ecc48c','#b8764a','#8a5030'][i%4]+'c0'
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
function road(root,terrain,material,{near,length,wide,repeats,above}){
 const pos=terrain.attributes.position,normal=terrain.attributes.normal,index=terrain.index.array
 const chunks=Array.from({length:repeats},()=>({ids:new Map(),xyz:[],up:[],uv:[],index:[]}))
 const cache=new Map()
 const spot=i=>{
   if(!cache.has(i)){
     const x=pos.getX(i),z=pos.getZ(i),p=near(x,z)
     cache.set(i,p&&hypot(p.x-x,p.z-z)<wide/2+.5?[((z-p.z)*p.dx-(x-p.x)*p.dz)/wide+.5,(p.distance+(x-p.x)*p.dx+(z-p.z)*p.dz)/length*repeats]:null)
   }
   return cache.get(i)
 }
 for(let t=0;t<index.length;t+=3){
   if(pos.getZ(index[t])<above)continue
   const at=[spot(index[t]),spot(index[t+1]),spot(index[t+2])]
   if(at.some(p=>!p))continue
   const part=chunks[(floor(at[0][1])+repeats)%repeats]
   at.forEach(([u,v],k)=>{
     // Around the start line the lap distance wraps back to zero.
     const turn=round((at[0][1]-v)/repeats),id=index[t+k]+':'+turn
     if(!part.ids.has(id)){
       const i=index[t+k]
       part.ids.set(id,part.ids.size)
       part.xyz.push(pos.getX(i),pos.getY(i),pos.getZ(i));part.up.push(normal.getX(i),normal.getY(i),normal.getZ(i));part.uv.push(u,v+turn*repeats)
     }
     part.index.push(part.ids.get(id))
   })
 }
 for(const {xyz,up,uv,index} of chunks){
   if(!index.length)continue
   const g=new T.BufferGeometry()
   for(const [name,list,size] of [['position',xyz,3],['normal',up,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(list,size))
   g.setIndex(index)
   const mesh=new T.Mesh(g,material)
   mesh.receiveShadow=true;root.add(mesh)
 }
}
// `land` is the ground of Geyser Basin. Returns a group for each track, and the loose things.
export function buildRally(scene,terrain,land,height){
 const root=new T.Group(),copper=new T.Group();scene.add(root,copper)
 {const m=dirt();road(root,terrain,m,tracks.rally);road(copper,land,m,tracks.copper)}
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.7,...extra})
 const steel=mat(0xc9d0d4,{metalness:.6,roughness:.36}),black=mat(0x1b1f24,{roughness:.85}),orange=mat(0xd9501f,{roughness:.85}),teal=mat(0x12697a,{roughness:.85}),cloth=mat(0xffffff,{side:T.DoubleSide,roughness:.9})
 const add=(g,m,p,parent=root)=>{const o=new T.Mesh(g,m);o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o}

 const burlap=grain(mat(0xb39a70,{roughness:1}),{scale:9,tone:.36,bump:.02})
 // A filled sack: slumped in the middle, flat sewn hems at both ends.
 function sack(){
   const g=new T.SphereGeometry(1,28,18),q=g.attributes.position,square=(v,k)=>Math.sign(v)*abs(v)**k
   for(let i=0;i<q.count;i++){
     const x=square(q.getX(i),.5),y=square(q.getY(i),.7),z=square(q.getZ(i),.5),hem=1-.86*T.MathUtils.smoothstep(abs(x),.72,.97)
     q.setXYZ(i,x*.34,max(-.055,(y*.085+.012*sin(x*7+z*3)*cos(z*6-x*2))*hem*(1-.35*z*z)),z*.19*(1-.06*sin(x*9)))
   }
   g.computeVertexNormals()
   return g
 }
 const bag=sack()
 function sandbag(parent,x,y,z,yaw=0){add(bag,burlap,[x,y,z],parent).rotation.y=yaw}
 // Start gantry: truss legs, a printed beam and two flags.
 for(const [into,p,{reach,top,r},title,middle,back] of [[root,rallyPath[0],gantry,'RED ROCK RALLY','#f2581d','#16242c'],[copper,copperPath[0],copperGantry,'COPPERHEAD','#b8482a','#1d4a4c']]){
   const arch=new T.Group()
   arch.position.set(p.x,0,p.z);arch.rotation.y=atan2(-p.dx,-p.dz);into.add(arch)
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
     add(new T.BoxGeometry(r*3.4,.07,r*3.4),steel,[x,foot+.03,0],arch)
     for(const u of [-1,1])for(const v of [-1,1])add(new T.CylinderGeometry(.045,.045,.07,6),black,[x+u*r*1.4,foot+.09,v*r*1.4],arch)
     for(const v of [-1,1])sandbag(arch,x,foot+.12,v*.44,v*.12)
     add(new T.CylinderGeometry(.02,.028,1.3,8),steel,[x,deck+1.2,0],arch)
     const flag=new T.PlaneGeometry(1,.6,10,1).translate(.5,0,0),q=flag.attributes.position
     for(let i=0;i<q.count;i++)q.setZ(i,.09*sin(q.getX(i)*6))
     flag.computeVertexNormals()
     add(flag,s>0?orange.clone():teal.clone(),[x,deck+1.5,0],arch).material.side=T.DoubleSide
   }
   const banner=paint(2048,192,(c,w,h)=>{
     c.fillStyle=back;c.fillRect(0,0,w,h)
     c.fillStyle=middle;c.beginPath();c.moveTo(330,0);c.lineTo(1718,0);c.lineTo(1660,h);c.lineTo(388,h);c.fill()
     for(const x0 of [0,w-288])for(let i=0;i<6;i++)for(let j=0;j<4;j++){c.fillStyle=(i+j)%2?'#fff3da':'#11181d';c.fillRect(x0+i*48,j*48,48,48)}
     c.fillStyle='#fff6e4';c.textAlign='center';c.textBaseline='middle';c.font='italic 800 138px B, sans-serif'
     c.fillText(title,w/2,h/2+8,1180)
     // Printed vinyl: tension creases, eyelets, dust along the bottom.
     for(let i=0;i<70;i++){const x=rand()*w,g=c.createLinearGradient(x-14,0,x+14,0);g.addColorStop(0,'#0000');g.addColorStop(.5,i%2?'#0000001c':'#ffffff16');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(x-14,0,28,h)}
     for(let x=24;x<w;x+=125)for(const y of [11,h-11]){c.fillStyle='#aab0b2';c.beginPath();c.arc(x,y,6,0,7);c.fill();c.fillStyle='#0c1114';c.beginPath();c.arc(x,y,3,0,7);c.fill()}
     const dust=c.createLinearGradient(0,h*.35,0,h);dust.addColorStop(0,'#c98a5b00');dust.addColorStop(1,'#c98a5b66');c.fillStyle=dust;c.fillRect(0,0,w,h)
   })
   const beam=reach*2+r*2.6
   add(new T.BoxGeometry(beam,1.1,.62),[black,black,black,black,mat(0xffffff,{map:banner}),mat(0xffffff,{map:banner})],[0,deck+.3,0],arch)
   // LED work lights, tilted at the line from both sides.
   const lens=mat(0xfff4dc,{emissive:0xffd9a0,emissiveIntensity:1.5,roughness:.25})
   for(let i=-2;i<=2;i++)for(const v of [-1,1]){
     const lamp=new T.Group();lamp.position.set(i*2.1,deck-.4,v*.2);lamp.rotation.x=v*.75;arch.add(lamp)
     add(new RoundedBoxGeometry(.42,.1,.22,1,.025),black,[0,0,0],lamp)
     for(let k=-3;k<=3;k++)add(new T.BoxGeometry(.018,.05,.2),steel,[k*.055,.07,0],lamp)
     add(new T.BoxGeometry(.36,.012,.16),lens,[0,-.053,0],lamp)
   }
 }
 // Timing tent. Its four legs are solid.
 {
   const {x,z,w,d,h}=tent,base=max(...[-1,1].flatMap(s=>[-1,1].map(t=>height(x+s*w,z+t*d))))+h
   for(const s of [-1,1])for(const t of [-1,1]){
     const y=height(x+s*w,z+t*d)-.2
     add(new T.BoxGeometry(.1,base-y-1,.1),steel,[x+s*w,(base+y+1)/2,z+t*d])
     add(new T.BoxGeometry(.074,1.2,.074),steel,[x+s*w,y+.6,z+t*d])
     add(new T.BoxGeometry(.13,.12,.13),black,[x+s*w,y+1,z+t*d])
     add(new T.BoxGeometry(.3,.03,.3),steel,[x+s*w,y+.215,z+t*d])
     sandbag(root,x+s*w,y+.28,z+t*(d+.2))
   }
   // Folding scissor frame under the canopy.
   const strut=(a,b)=>{const from=new V(...a),to=new V(...b),o=add(new T.BoxGeometry(.045,from.distanceTo(to),.03),steel,from.clone().lerp(to,.5).toArray());o.quaternion.setFromUnitVectors(new V(0,1,0),to.sub(from).normalize())}
   for(const s of [-1,1])for(let k=0;k<2;k++)for(const [lo,hi] of [[-.62,-.06],[-.06,-.62]]){
     strut([x-w+k*w,base+lo,z+s*d],[x-w+(k+1)*w,base+hi,z+s*d])
     strut([x+s*w,base+lo,z-d+k*d],[x+s*w,base+hi,z-d+(k+1)*d])
   }
   for(const s of [-1,1])for(const t of [-1,1])strut([x+s*w,base-.05,z+t*d],[x,base+1,z])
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

 const shift=(g,x,y,z)=>g.translate(x,y,z),plain=g=>g.index?g.toNonIndexed():g
 const merge=list=>mergeGeometries(list.map(plain))
 // The gantry and the tent have about 250 parts. One mesh for each finish.
 for(const into of [root,copper]){
  into.updateMatrixWorld(true)
  for(const m of [steel,black,burlap]){
   const parts=[]
   into.traverse(o=>{if(o.material===m)parts.push(o)})
   const whole=add(merge(parts.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld))),m,[0,0,0],into)
   for(const o of parts)o.removeFromParent()
   whole.updateMatrixWorld()
  }
 }

 // Loose things: one model per kind, around its own origin on the ground.
 // Dust and scuffs over a base colour. `v` runs from the ground up.
 const worn=(color,{w=256,h=256,dust=.5,art,...extra}={})=>mat(0xffffff,{map:paint(w,h,c=>{
   c.fillStyle=color;c.fillRect(0,0,w,h);art?.(c,w,h)
   for(let i=0;i<420;i++){c.strokeStyle=(i%3?'#2a1a12':'#fff3e0')+'1c';c.lineWidth=.5+rand()*1.6;const x=rand()*w,y=rand()*h,a=rand()*7,l=4+rand()*26;c.beginPath();c.moveTo(x,y);c.lineTo(x+l*cos(a),y+l*sin(a));c.stroke()}
   for(let i=0;i<900;i++){c.fillStyle='#b8794c'+(i%2?'20':'30');const y=h*(1-rand()**2);c.beginPath();c.arc(rand()*w,y,1+rand()*7,0,7);c.fill()}
   const g=c.createLinearGradient(0,h*.4,0,h);g.addColorStop(0,'#b8794c00');g.addColorStop(1,'#b8794c'+round(dust*255).toString(16).padStart(2,'0'));c.fillStyle=g;c.fillRect(0,0,w,h)
 }),...extra})
 // --- Straw bales: compressed flakes, twine sunk into the sides, stray stalks.
 const straw=grain(mat(0xffffff,{roughness:1,map:paint(1024,512,(c,w,h)=>{
   c.fillStyle='#d3a24c';c.fillRect(0,0,w,h)
   // Few, broad stalks in three tones, and the shade between the flakes.
   for(let i=0;i<1500;i++){
     const x=rand()*w,y=rand()*h,a=(rand()-.5)*.6,l=40+rand()*90
     c.strokeStyle=['#f0cf7e70','#a8742c58','#e8bf6670'][i%3];c.lineWidth=2.5+rand()*5
     c.beginPath();c.moveTo(x,y);c.lineTo(x+l*cos(a),y+l*sin(a));c.stroke()
   }
   for(let x=60;x<w;x+=110+rand()*70){c.strokeStyle='#8a5a2438';c.lineWidth=9+rand()*7;c.beginPath();for(let y=0;y<=h;y+=32)c.lineTo(x+(rand()-.5)*12,y);c.stroke()}
 })}),{scale:3,tone:.1,bump:.02})
 const twine=mat(0x9b8a62,{roughness:1}),stalk=mat(0xd2b26c,{roughness:1,side:T.DoubleSide})
 function bale(){
   const g=new RoundedBoxGeometry(1.7,.84,.9,5,.09),q=g.attributes.position
   for(let i=0;i<q.count;i++){
     const x=q.getX(i),y=q.getY(i),z=q.getZ(i),bump=.018*sin(x*13+y*7)*cos(z*11+x*3)+.012*sin(y*23+z*19)
     const waist=.03*min(1,2*(Math.exp(-(((x-.42)/.07)**2))+Math.exp(-(((x+.42)/.07)**2))))
     q.setXYZ(i,x*(1+bump),y*(1+bump*1.4-waist),z*(1+bump*1.4-waist))
   }
   g.computeVertexNormals()
   const ends=[]
   for(let i=0;i<110;i++){
     // Stalks poke out of a random face.
     const face=i%5,u=(rand()-.5)*1.6,v=(rand()-.5)*.76,p=face<2?[u,v*.95,(face?1:-1)*.44]:face<4?[(face>2?1:-1)*.84,v*.95,(rand()-.5)*.8]:[u,.41,(rand()-.5)*.8]
     const d=new V(face>1&&face<4?p[0]:(rand()-.5)*.9,face===4?.8:(rand()-.5)*.7,face<2?p[2]*2:(rand()-.5)*.9).normalize()
     const blade=new T.PlaneGeometry(.006,.05+rand()*.09);blade.translate(0,.03,0);blade.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d))
     ends.push(shift(blade,...p))
   }
   const loop=x=>{const path=new T.CurvePath(),c=[[-.4,-.43],[.4,-.43],[.4,.43],[-.4,.43]].map(([y,z])=>new V(x+.012*z,y,z));c.forEach((p,i)=>path.add(new T.LineCurve3(p,c[(i+1)%4])));return new T.TubeGeometry(path,40,.014,6,true)}
   return [
     {geometry:shift(g,0,.42,0),material:straw},
     {geometry:shift(merge([loop(-.42),loop(.42)]),0,.42,0),material:twine},
     {geometry:shift(merge(ends),0,.42,0),material:stalk}]
 }
 // --- Worn off-road tires: carcass, sidewall ribs, staggered tread blocks.
 const rubber=grain(mat(0x3b3733,{roughness:.96}),{scale:6,tone:.34,bump:.018}),chalk=grain(mat(0xd9d0bf,{roughness:.9}),{scale:5,tone:.4,bump:.018})
 function tire(tint){
   const side=[[.27,-.1],[.285,-.135],[.33,-.15],[.345,-.163],[.36,-.155],[.42,-.155],[.468,-.125],[.486,-.08]]
   const outer=[...side,...side.slice().reverse().map(([r,y])=>[r,-y])],inner=[[.3,.085],[.4,.1],[.44,0],[.4,-.1],[.3,-.085],[.27,-.1]]
   const body=new T.LatheGeometry([...outer,...inner].map(p=>new T.Vector2(...p)),30)
   const blocks=[]
   for(let i=0;i<22;i++)for(let row=0;row<3;row++){
     const a=(i+(row===1?.5:0))/22*2*PI,g=new T.BoxGeometry(.028,row===1?.074:.086,row===1?.092:.084)
     if(row===1)g.rotateX(i%2?.16:-.16)
     blocks.push(shift(g,row===1?.492:.483,(row-1)*.103,0).rotateY(a))
   }
   return [{geometry:body,material:tint?chalk:rubber},{geometry:merge(blocks),material:tint?chalk:rubber}]
 }
 // --- Traffic cones: heavy recycled base, flared skirt, reflective sleeves.
 const orange2=worn('#e2521a',{dust:.55,roughness:.62}),sleeve=worn('#e9e7e0',{dust:.25,roughness:.38}),base=grain(mat(0x26262a,{roughness:.95}),{scale:7,tone:.35,bump:.02})
 function cone(){
   const wall=y=>.3-.232*((y-.1)/1.07),turn=list=>new T.LatheGeometry(list.map(p=>new T.Vector2(...p)),28)
   const foot=new RoundedBoxGeometry(.86,.09,.86,2,.03),pads=[-1,1].flatMap(x=>[-1,1].map(z=>shift(new T.BoxGeometry(.2,.035,.2),x*.3,.0175,z*.3)))
   return [
     {geometry:merge([shift(foot,0,.065,0),...pads]),material:base},
     {geometry:turn([[.37,.108],[.365,.125],[.315,.14],[wall(.16),.17],[wall(1.12),1.12],[.066,1.155],[.05,1.17],[.04,1.165],[.04,1.02]]),material:orange2},
     ...[[.52,.76],[.86,.98]].map(([a,b])=>({geometry:turn([[wall(a)+.002,a],[wall(a)+.008,a+.006],[wall(b)+.008,b-.006],[wall(b)+.002,b]]),material:sleeve}))]
 }
 // --- Course marker posts: flexible white blade, reflector and rubber foot.
 const post=worn('#e8e4da',{w:64,dust:.6,roughness:.55}),reflect=[0x0f7f92,0xe0461a].map(color=>mat(color,{roughness:.22,metalness:.15,emissive:color,emissiveIntensity:.18}))
 const stake=tint=>[
   {geometry:merge([shift(new RoundedBoxGeometry(.1,1.3,.034,2,.015),0,.65,0)]),material:post},
   {geometry:merge([shift(new T.CylinderGeometry(.075,.13,.07,16),0,.03,0)]),material:base},
   {geometry:merge([1.17,1.02].map(y=>shift(new RoundedBoxGeometry(.108,.1,.044,1,.01),0,y,0))),material:reflect[tint]}]
 // --- Bend boards: printed aluminium on timber legs, weighed down by sacks.
 const timber=worn('#8d6b47',{dust:.45,roughness:.95,art(c,w,h){for(let i=0;i<150;i++){c.strokeStyle=(i%2?'#4d351f':'#c09a6c')+'55';c.lineWidth=.6+rand()*2;const x=rand()*w;c.beginPath();for(let y=0;y<=h;y+=32)c.lineTo(x+3*sin(y*.03+i),y);c.stroke()}}})
 const board=[1,-1].map(s=>worn('#1b2226',{w:1024,h:384,dust:.42,roughness:.5,metalness:.15,art(c,w,h){
   c.save();if(s<0){c.translate(w,0);c.scale(-1,1)}
   c.fillStyle='#eaa21c'
   for(let i=0;i<4;i++){const x=62+i*240;c.beginPath();c.moveTo(x,44);c.lineTo(x+88,44);c.lineTo(x+196,h/2);c.lineTo(x+88,h-44);c.lineTo(x,h-44);c.lineTo(x+108,h/2);c.fill()}
   c.restore();c.strokeStyle='#eaa21c';c.lineWidth=6;c.strokeRect(14,14,w-28,h-28)
 }}))
 const alloy=mat(0x9aa0a2,{metalness:.7,roughness:.45})
 function chevron(tint){
   const legs=[],bolts=[],sacks=[]
   for(const x of [-.8,.8]){
     // Legs stop behind the board.
     legs.push(shift(new T.BoxGeometry(.1,1.42,.075),x,.71,0),shift(new T.BoxGeometry(.1,.075,.92),x,.0375,0))
     const brace=new T.BoxGeometry(.06,.62,.045);brace.rotateX(.72);legs.push(shift(brace,x,.28,-.22))
     for(const y of [.75,1.35])bolts.push(shift(new T.CylinderGeometry(.026,.026,.02,6).rotateX(PI/2),x,y,.108))
     sacks.push(shift(sack().scale(.75,1,.75).rotateY(.1*x),x,.13,-.33))
   }
   return [
     {geometry:shift(new RoundedBoxGeometry(2.32,.88,.045,2,.02),0,1.05,.072),material:alloy},
     {geometry:shift(new T.PlaneGeometry(2.28,.84),0,1.05,.0965),material:board[tint]},
     {geometry:merge(legs),material:timber},{geometry:merge(bolts),material:alloy},{geometry:merge(sacks),material:burlap}]
 }
 const model={cone,bale,tire:({tint})=>tire(tint),stake:({tint})=>stake(tint),chevron:({tint})=>chevron(tint)}
 const up=new V(0,1,0),n=new V(),turn=new T.Quaternion()
 // Set everything square on the slope it stands on.
 const specs=debris[0].map(spec=>{
   if(spec.flex)return spec
   const {x,z}=spec,e=.45
   n.set(height(x-e,z)-height(x+e,z),2*e,height(x,z-e)-height(x,z+e)).normalize()
   const lift=spec.lift??0
   return {...spec,x:x+n.x*lift,z:z+n.z*lift,y:height(x,z)+n.y*lift,lift:0,q:new T.Quaternion().setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,spec.turn??0))}
 })
 // Each track draws its own, so that the far one costs nothing. They share the shapes.
 const shapes=new Map(),shape=spec=>{const k=spec.kind+spec.tint;if(!shapes.has(k))shapes.set(k,model[spec.kind](spec));return shapes.get(k)}
 const first=specs.findIndex(s=>s.x>108)
 return {root,copper,props:[...drawDebris(root,specs.slice(0,first),shape),...drawDebris(copper,specs.slice(first),shape)]}
}
