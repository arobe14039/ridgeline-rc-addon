// What somebody added to the desert on a free weekend: folded cartons to jump,
// string lights over the camp, a signpost and paper windmills. Where they stand
// is in world.js and wild.js; this file only draws.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {cartons} from './papercraft.js'
import {festoon} from './evening.js'
import {windmills} from './washday.js'
import {photo} from './surface.js'
import {picture} from './pictures.js'
import {cartonJumps,places} from './world.js'
import {poles,signpost,pinwheels} from './wild.js'
const {PI,atan2,hypot,min}=Math
const TEAL='#2f7d7c',CREAM='#f3e6c6',ORANGE='#e2632c',YELLOW='#f4b92e',INK='#4a2618'
export function outpost(scene,ground){
 let seed=733
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.7,...extra})
 const paint=(w,h,draw)=>{
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;return t
 }
 const batches=new Map(),put=(g,m)=>{const list=batches.get(m)??[];batches.set(m,list);list.push(g.index?g.toNonIndexed():g)}
 const wood=color=>photo(mat(color,{roughness:.88}),{map:picture('photo-boards.webp',{color:false,sharp:8}),uv:true,depth:.05})
 const timber=wood(0x9c6236),nail=mat(0x6d6a66,{metalness:.7,roughness:.4})
 const rod=(m,a,b,r,top=r,n=10)=>{
   const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),g=new T.CylinderGeometry(top,r,d.length(),n)
   const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.24,uv.getY(i)*d.length()/8)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())).translate(...A.addScaledVector(d,.5));put(g,m)
 }
 // ---- Jumps. cartons() builds on a level top at zero; here every jump has its own height.
 cartons({mat,paint,rand,shade(){},add:(g,m)=>{
   g.computeBoundingBox();const {min:a,max:b}=g.boundingBox,x=(a.x+b.x)/2,z=(a.z+b.z)/2
   const j=cartonJumps.reduce((p,q)=>hypot(q.x-x,q.z-z)<hypot(p.x-x,p.z-z)?q:p);g.translate(0,ground(j.x,j.z+j.line.at(-1)[0]/2)+.01,0);put(g,m)
 }},cartonJumps)
 // ---- Lights over the camp, from pole to pole.
 const tops=poles.map(([x,z,,h])=>{
   const y=ground(x,z);rod(timber,[x,y-.4,z],[x,y+h,z],.17,.12,12)
   put(new T.TorusGeometry(.16,.035,6,14).rotateX(PI/2).translate(x,y+h-.25,z),nail)
   return [x,y+h-.2,z]
 })
 // Made for the garden, where everything is larger, so both kits are drawn small.
 const small=k=>{const g=new T.Group();g.scale.setScalar(k);scene.add(g);return g}
 festoon(small(.4),[[...tops,tops[0]].map(p=>p.map(v=>v/.4))],{sag:.08,gap:4.4,glow:2.4})
 // ---- Signpost: every board points at its place.
 {
   const [x,z,,h]=signpost,y=ground(x,z);rod(timber,[x,y-.4,z],[x,y+h,z],.2,.17,14)
   put(new T.ConeGeometry(.27,.34,14).translate(x,y+h+.15,z),timber)
   const looks=[[CREAM,INK],[TEAL,CREAM],[ORANGE,CREAM],[YELLOW,INK],[CREAM,TEAL],[TEAL,CREAM],[ORANGE,CREAM]],signs=places.slice(1,8),W=1024,H=128*signs.length
   const sheet=mat(0xffffff,{roughness:.75,map:paint(W,H,(c,w)=>signs.forEach(([name],i)=>{
     const [back,ink]=looks[i%looks.length],top=i*128
     c.fillStyle=back;c.fillRect(0,top,w,128)
     // Brushed on: long streaks in nearly the same tone.
     for(let k=0;k<26;k++){c.fillStyle=rand()<.5?'#ffffff12':'#5a2c1410';c.fillRect(rand()*w*.7,top+rand()*122,w*(.2+rand()*.5),2+rand()*7)}
     c.fillStyle=ink;c.font='800 78px "Barlow Condensed",sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText(name.toUpperCase(),w*.47,top+68,w*.76)
   }))})
   const boards=looks.map(([c])=>mat(c,{roughness:.75}))
   signs.forEach(([name,X,Z],i)=>{
     const shape=new T.Shape([[-1.75,-.3],[1.45,-.3],[1.85,0],[1.45,.3],[-1.75,.3],[-1.62,0]].map(p=>new T.Vector2(...p)))
     // Two thin boards with the post between them, so it can be read from both sides.
     const a=atan2(-(Z-z),X-x),tilt=(rand()-.5)*.09,back=boards[i%looks.length]
     for(const side of [1,-1]){
       const hang=g=>{if(side<0)g.scale(1,1,-1);g.rotateZ(tilt).translate(.75,0,0).rotateY(a).translate(x,y+h-.35-i*.68,z);return g}
       // Turned over, a shape needs its corners the other way round.
       const turn=g=>{if(side<0)for(const {array:v,itemSize:n} of Object.values(g.attributes))for(let k=0;k<v.length;k+=n*3)for(let j=0;j<n;j++){const t=v[k+n+j];v[k+n+j]=v[k+2*n+j];v[k+2*n+j]=t}return g}
       put(hang(turn(new T.ExtrudeGeometry(shape,{depth:.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1}).toNonIndexed().translate(0,0,.23))),back)
       const face=new T.ShapeGeometry(shape).toNonIndexed().translate(0,0,.305),p=face.attributes.position,uv=face.attributes.uv
       for(let k=0;k<p.count;k++){const u=(p.getX(k)+1.77)/3.64;uv.setXY(k,side>0?u:1-u,1-(i+min(.98,.5-p.getY(k)/.66))/signs.length)}
       put(hang(turn(face)),sheet)
     }
   })
 }
 const S=.52,spin=windmills({scene:small(S),mat,rod:(m,a,b,r,top,n)=>rod(m,a.map(v=>v*S),b.map(v=>v*S),r*S,top*S,n),stick:timber,places:pinwheels.map(([x,z])=>[x/S,ground(x,z)/S,z/S,atan2(-x,-z)]),tall:3.7/S})
 for(const [m,list] of batches){
   for(const g of list)for(const key of Object.keys(g.attributes))if(!['position','normal','uv'].includes(key))g.deleteAttribute(key)
   const mesh=new T.Mesh(mergeGeometries(list),m);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
 return spin
}
