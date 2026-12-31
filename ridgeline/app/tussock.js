import * as T from 'three'
import {atvInch as inch,tussock as spec} from './models.js'
import {palette,glint} from './tuning.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {mat,group,mesh,box,disc,ring,bake,texture,rcAntenna,lensGlass} from './vehicle.js'
// The Bog Badger 500, a made-up utility quad in sand, drawn in inches: 50.5 in
// wheelbase, z = 0 midway between the axles, nose toward -z, driver's left at
// -x, with the suspension hanging.
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign}=Math,tau=2*PI,V=T.Vector3
const HUB=13,AXLE=25.25
// The body rides this much lower on its springs than in the picture.
const SIT=2
const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
const vec=p=>new V(...p)

// ---- Molded panels ----------------------------------------------------------
// A panel is a list of flat faces. Every edge gets a narrow rounded corner
// whose normals blend from one face to the next, and open panels get thickness.
function molded(points,faces,{r=.3,t=0,inside=[0,24,0]}={}){
 let v=points.map(vec),f=faces.map(a=>a.slice())
 const edge=new Map(),key=(a,b)=>a*4096+b
 const index=()=>{edge.clear();f.forEach((a,i)=>a.forEach((p,j)=>edge.set(key(p,a[(j+1)%a.length]),i)))}
 // Turn neighbours the same way round, then each piece to face outward.
 const sides=new Map()
 f.forEach((a,i)=>a.forEach((p,j)=>{const q=a[(j+1)%a.length],k=key(min(p,q),max(p,q));sides.set(k,[...sides.get(k)??[],[i,p<q]])}))
 const seen=new Set()
 const newell=a=>{const n=new V();a.forEach((p,j)=>{const A=v[p],B=v[a[(j+1)%a.length]];n.x+=(A.y-B.y)*(A.z+B.z);n.y+=(A.z-B.z)*(A.x+B.x);n.z+=(A.x-B.x)*(A.y+B.y)});return n.multiplyScalar(.5)}
 const middle=a=>a.reduce((s,p)=>s.add(v[p]),new V()).divideScalar(a.length)
 f.forEach((_,start)=>{
  if(seen.has(start))return
  const piece=[start],flip=new Map([[start,false]]);seen.add(start)
  for(const i of piece)f[i].forEach((p,j)=>{
   const q=f[i][(j+1)%f[i].length],up=p<q
   for(const [o] of sides.get(key(min(p,q),max(p,q)))){
    if(seen.has(o))continue
    const other=sides.get(key(min(p,q),max(p,q))).find(e=>e[0]===o)[1]
    seen.add(o);flip.set(o,flip.get(i)!==(other===up));piece.push(o)
   }
  })
  for(const i of piece)if(flip.get(i))f[i].reverse()
  let out=0,volume=0,open=false
  const c=vec(inside)
  for(const i of piece){const n=newell(f[i]),m=middle(f[i]);out+=n.dot(m.clone().sub(c));volume+=n.dot(m);if(f[i].some((p,j)=>sides.get(key(min(p,f[i][(j+1)%f[i].length]),max(p,f[i][(j+1)%f[i].length]))).length<2))open=true}
  if((open?out:volume)<0)for(const i of piece)f[i].reverse()
 })
 index()
 if(t){
  const n=v.length,N=v.map(()=>new V())
  for(const a of f){const k=newell(a).normalize();for(const p of a)N[p].add(k)}
  for(let i=0;i<n;i++)v.push(v[i].clone().addScaledVector(N[i].normalize(),-t))
  const rim=[]
  for(const a of f)a.forEach((p,j)=>{const q=a[(j+1)%a.length];if(!edge.has(key(q,p)))rim.push([q,p,p+n,q+n])})
  f=[...f,...f.map(a=>a.map(p=>p+n).reverse()),...rim];index()
 }
 const xyz=[],nor=[],uv=[]
 const put=(p,n)=>{xyz.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);const a=abs(n.x),b=abs(n.y),c=abs(n.z);uv.push((a>b&&a>c?p.z:p.x)*.1,(b>a&&b>c?p.z:p.y)*.1)}
 const inset=f.map(a=>{
  const n=newell(a).normalize(),at=new Map()
  a.forEach((p,j)=>{
   const o=v[p],e=v[a[(j+a.length-1)%a.length]].clone().sub(o),g=v[a[(j+1)%a.length]].clone().sub(o)
   const k=min(r,.36*min(e.length(),g.length()));e.normalize();g.normalize()
   const s=new V().crossVectors(g,e).dot(n)
   at.set(p,abs(s)<.12?o.clone().add(new V().crossVectors(n,g).multiplyScalar(k)):o.clone().add(e.add(g).multiplyScalar(max(-1.6*r,min(1.6*r,k/s)))))
  })
  // Flat face, cut into triangles even when it is not convex.
  const u=v[a[1]].clone().sub(v[a[0]]).normalize(),w=new V().crossVectors(n,u)
  const flat=a.map(p=>new T.Vector2(at.get(p).dot(u),at.get(p).dot(w)))
  for(const [i,j,k] of T.ShapeUtils.triangulateShape(flat,[]))for(const q of [i,j,k])put(at.get(a[q]),n)
  return {n,at}
 })
 const next=(i,p)=>{const a=f[i];return edge.get(key(p,a[(a.indexOf(p)+a.length-1)%a.length]))}
 const done=new Set()
 f.forEach((a,i)=>a.forEach((p,j)=>{
  const q=a[(j+1)%a.length],o=edge.get(key(q,p)),A=inset[i]
  if(o!==undefined&&i<o){
   const B=inset[o],l=[[A.at.get(q),A.n],[A.at.get(p),A.n],[B.at.get(p),B.n],[B.at.get(q),B.n]]
   for(const k of [0,1,2,0,2,3])put(...l[k])
  }
  if(done.has(p))return
  const loop=[i];for(let k=next(i,p);k!==undefined&&k!==i&&loop.length<16;k=next(k,p))loop.push(k)
  done.add(p)
  if(loop.length<3)return
  for(let k=1;k<loop.length-1;k++)for(const s of [loop[0],loop[k],loop[k+1]])put(inset[s].at.get(p),inset[s].n)
 }))
 const g=new T.BufferGeometry()
 for(const [name,list,n] of [['position',xyz,3],['normal',nor,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(list,n))
 return g
}
// Named corners, x measured outward. Built on both sides, joined where x = 0.
function pair(p,m,corners,faces,opts={}){
 const points=[],where=new Map(),list=[]
 for(const s of opts.only?[opts.only]:[-1,1])for(const face of faces)list.push(face.split(' ').map(name=>{
  const [x,y,z]=corners[name],id=name+(x?s:0)
  if(!where.has(id)){where.set(id,points.length);points.push([s*x,y,z])}
  return where.get(id)
 }))
 return mesh(p,molded(points,list,opts),m)
}
// A closed block from an outline in one plane and a second one behind it.
function block(p,m,a,b,r=.25){
 const n=a.length
 return mesh(p,molded([...a,...b],[range(0,n-1,n-1),range(n,2*n-1,n-1),...a.map((_,i)=>[i,(i+1)%n,(i+1)%n+n,i+n])],{r}),m)
}
// ---- Bent tube --------------------------------------------------------------
function pipe(p,m,r,points,bend=1.5,sides=10){
 const path=[],pts=points.map(vec)
 pts.forEach((a,i)=>{
  if(!i||i===pts.length-1)return path.push(a)
  const u=pts[i-1].clone().sub(a),w=pts[i+1].clone().sub(a),k=min(bend,u.length()*.48,w.length()*.48)
  const b=a.clone().addScaledVector(u.normalize(),k),c=a.clone().addScaledVector(w.normalize(),k)
  const n=max(2,min(7,Math.ceil(u.angleTo(w.clone().negate())*4+k*.3)))
  for(const t of range(0,1,n))path.push(b.clone().multiplyScalar((1-t)**2).addScaledVector(a,2*t*(1-t)).addScaledVector(c,t*t))
 })
 const xyz=[],nor=[],uv=[],index=[]
 let side=null
 path.forEach((a,i)=>{
  const d=(path[i+1]??a).clone().sub(path[i-1]??a).normalize()
  side=side?side.addScaledVector(d,-side.dot(d)).normalize():new V().crossVectors(d,abs(d.y)>.9?new V(1,0,0):new V(0,1,0)).normalize()
  const up=new V().crossVectors(d,side),R=typeof r==='function'?r(i/(path.length-1)):r
  for(let j=0;j<=sides;j++){
   const n=side.clone().multiplyScalar(cos(j/sides*tau)).addScaledVector(up,sin(j/sides*tau))
   xyz.push(a.x+n.x*R,a.y+n.y*R,a.z+n.z*R);nor.push(n.x,n.y,n.z);uv.push(j/sides,i/path.length)
   if(i&&j){const k=i*(sides+1)+j;index.push(k,k-1,k-sides-1,k-1,k-sides-2,k-sides-1)}
  }
 })
 for(const [i,s] of [[0,-1],[path.length-1,1]]){
  const d=(s>0?path[i].clone().sub(path[i-1]):path[0].clone().sub(path[1])).normalize(),o=xyz.length/3
  for(let j=0;j<sides;j++){const k=(i*(sides+1)+j)*3;xyz.push(xyz[k],xyz[k+1],xyz[k+2]);nor.push(d.x,d.y,d.z);uv.push(0,0)}
  for(let j=1;j<sides-1;j++)index.push(o,o+(s>0?j+1:j),o+(s>0?j:j+1))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 return mesh(p,g,m)
}
const both=run=>{run(-1);run(1)}
const flip=(s,points)=>points.map(([x,y,z])=>[s*x,y,z])
const mirror=points=>[...points,...points.toReversed().filter(p=>p[0]).map(([x,y,z])=>[-x,y,z])]
// Cylinder between two points.
function rod(p,m,r,a,b,R=r,n=14){
 const d=vec(b).sub(vec(a)),g=new T.CylinderGeometry(R,r,d.length(),n)
 const o=mesh(p,g,m,...vec(a).addScaledVector(d,.5));o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o
}
// Smooth skin through rows of points.
function skin(p,m,rows,closed){
 const xyz=[],uv=[],index=[],n=rows[0].length
 rows.forEach((row,i)=>row.forEach((q,j)=>{
  xyz.push(...q);uv.push(j/(n-1),i/(rows.length-1))
  if(i&&j){const k=i*n+j;index.push(k-n-1,k-1,k,k-n-1,k,k-n)}
 }))
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 return mesh(p,g,m)
}

// ---- Finishes ---------------------------------------------------------------
let shared
function finishes(){
 if(shared)return shared
 // Fine molded grain for the bare plastic.
 const grain=texture(128,128,(c,w,h)=>{
  const d=c.createImageData(w,h);let s=7
  for(let i=0;i<w*h;i++){s=48271*s%2147483647;const v=120+s%40;d.data.set([v,v,v,255],i*4)}
  c.putImageData(d,0,0)
 })
 grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(4,4)
 return shared={
  plastic:mat(0x2b2d30,0,.84,{bumpMap:grain,bumpScale:.35}),panel:mat(0x232528,0,.86),deep:mat(0x111214,0,.85),
  coat:mat(0x26282a,.1,.66),vinyl:mat(0x1c1d1f,0,.78,{bumpMap:grain,bumpScale:.25}),frame:mat(0x17181a,.15,.58),
  cast:mat(0x73777a,.65,.5),steel:mat(0xb9bdc0,.9,.24),dark:mat(0x4a4d50,.75,.38),rubber:mat(0x141415,0,.85),
  tread:mat(0x2a2b2c,0,.84),wall:mat(0x222324,0,.8),amber:mat(0xe87a10,.05,.25,{emissive:0x5a2400}),red:mat(0xa81410,.1,.2,{emissive:0x2a0201}),
  smoke:mat(0x120a0b,.2,.1),mirror:mat(0xdfe5e8,.9,.12),led:mat(0xffffff,.1,.2,{emissive:0xb8c4cc}),white:mat(0xe9ebec,0,.4),
  wire:mat(0x5b5f62,.45,.45),rim:mat(0x474a4d,.5,.4),clear:lensGlass,lamp:new T.MeshBasicMaterial({color:0xff240d})
 }
}
const decal=(w,h,paint,opts)=>mat(0xffffff,0,.45,{map:texture(w,h,paint),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...opts})
// Wide squared capitals, drawn as strokes in a unit box.
const glyphs={' ':[],B:[[0,0,.86,0,1,.14,1,.36,.86,.5,1,.64,1,.86,.86,1,0,1,0,0],[0,.5,.86,.5]],E:[[1,0,0,0,0,1,1,1],[0,.5,.9,.5]],G:[[1,.14,.86,0,.14,0,0,.14,0,.86,.14,1,.86,1,1,.86,1,.52,.55,.52]],U:[[0,0,0,.86,.14,1,.86,1,1,.86,1,0]],D:[[0,0,0,1,.84,1,1,.84,1,.16,.84,0,0,0]],H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],P:[[0,1,0,0,.86,0,1,.14,1,.5,.86,.62,.05,.62]],O:[[.14,0,.86,0,1,.14,1,.86,.86,1,.14,1,0,.86,0,.14,.14,0]],L:[[0,0,0,.86,.14,1,1,1]],A:[[0,1,.36,.08,.5,0,.64,.08,1,1],[.42,.7,.86,.7]],R:[[0,1,0,0,.86,0,1,.14,1,.46,.86,.58,.06,.58],[.55,.6,1,1]],I:[[.5,0,.5,1]],S:[[1,0,.14,0,0,.14,0,.36,.14,.48,.86,.48,1,.62,1,.86,.86,1,0,1]],T:[[0,0,1,0],[.5,0,.5,1]],M:[[0,1,0,0,.5,.6,1,0,1,1]],N:[[0,1,0,0,1,1,1,0]],5:[[1,0,0,0,0,.42,.86,.42,1,.56,1,.86,.86,1,0,1]],7:[[0,0,1,0,.4,1]],0:[[.14,0,.86,0,1,.14,1,.86,.86,1,.14,1,0,.86,0,.14,.14,0]]}
function letters(c,text,x,y,w,h,weight,color,lean=.12){
 c.save();c.strokeStyle=color;c.lineWidth=weight;c.lineJoin='miter';c.lineCap='butt'
 const each=[...text].map(k=>k==='I'?.28:k===' '?.4:1),gap=.3,total=each.reduce((a,b)=>a+b,0)+gap*(text.length-1),k=(w-lean*h)/total
 let at=x
 ;[...text].forEach((g,i)=>{
  for(const l of glyphs[g]){c.beginPath();for(let j=0;j<l.length;j+=2)c.lineTo(at+(g==='I'?.5*each[i]:l[j]*each[i])*k+lean*h*(1-l[j+1]),y+l[j+1]*h);c.stroke()}
  at+=(each[i]+gap)*k
 })
 c.restore()
}
// Reflector bowl broken into small tilted mirrors, as in a molded LED lamp.
function facets(p,m,w,h,nx,ny,depth=.5){
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const u=(i+.5)/nx*2-1,v=(j+.5)/ny*2-1,k=(i*7+j*5)%4-1.5
  const f=box(p,m.mirror,u*w/2,v*h/2,-depth*(u*u+v*v)*.5,w/nx*.99,h/ny*.99,.1,.03);f.rotation.set(v*.5+k*.16,-u*.55+k*.12,0)
 }
}
// Flat picture pinned to three corners: top left, top right, bottom left.
function sticker(p,m,a,b,c){
 const A=vec(a),B=vec(b),C=vec(c),D=B.clone().add(C).sub(A),g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([...C,...D,...A,...D,...B,...A],3))
 g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,0,1,1,0,1],2));g.computeVertexNormals()
 const o=mesh(p,g,m);o.castShadow=false;return o
}

// ---- Bodywork ---------------------------------------------------------------
function bodywork(p,m,paint){
 // Nose, inner fender and the strip above each headlight.
 pair(p,paint,{
  a:[0,35.1,-37.2],b:[5.3,35.1,-36.9],c:[9.3,37.2,-34.4],d:[14,37.7,-32.2],e:[18.4,37.9,-30.2],
  f:[0,31.9,-38.5],g:[4.4,31.9,-38.4],h:[7.2,33.4,-37.6],i:[9.4,35.2,-36.2],j:[15.2,36.9,-32.4],k:[18.6,37.1,-30.6],
  l:[0,29.7,-38.2],n:[3.7,29.7,-38.1],o:[5.6,31.8,-37.9]
 },['a b g f','b c i h','b h g','c d j i','d e k j','f g n l','g h o n'],{t:.5,r:.26,inside:[0,33,-24]})
 // Front fender: top strip, crease, outer face and the leg behind the wheel.
 pair(p,paint,{
  a:[18.4,37.9,-30.2],b:[19.4,37.2,-27.6],c:[20,37.5,-24.6],d:[20.6,36.8,-23.6],e:[21.2,37,-20.4],f:[21.2,38.2,-19.3],g:[22.4,38.4,-16.6],
  h:[21,35.9,-31],i:[22.2,36.5,-26],j:[23.3,37.1,-17.4],k:[21.2,34.1,-31.4],l:[22.6,34.7,-25],n:[24,35.1,-18.4],
  o:[22.4,33.4,-11.7],q:[21.9,29.2,-9.7],r:[22.3,24.6,-9.4],s:[22.5,21.4,-9.1],v:[23.7,30.6,-13.8],w:[23.7,25.4,-11.9],x:[23.3,21,-10.4]
 },['a b i h','b c d e j i','e f j','f g j','h i l k','i j n l','g o v n j','o q w v','q r s x w'],{t:.55,r:.34,inside:[4,30,-14]})
 // Side panel: from the cowl and the fender leg back under the seat.
 pair(p,paint,{
  g:[22.2,38.2,-16.5],o:[22.2,33.4,-11.5],q:[21.7,29.2,-9.5],r:[22.1,24.6,-9.2],s:[22.2,21.8,-8.9],
  A:[12,40.2,-17.4],B:[11,40.7,-9.6],C:[9.3,39.3,-3.4],V:[15.4,37.2,-15],U:[14.2,36.8,-7.6],a:[21.3,33.8,-10.8],b:[16.1,36.7,-13.5],c:[15.2,36.4,-7.9],d:[14.3,33.5,-5.1],e:[20.9,30.7,-9.3],Y:[13,33,-4],Z:[13,27.4,-3.4],D:[10.2,35.2,1.4],E:[10.2,31.8,6],F:[10.8,33.2,12],
  G:[10.2,28,10],H:[11.2,25.3,9.6],K:[11.8,28.9,3],L:[14.4,25.4,-4.2]
 },['g A V o','A B U V','B C U','U C D Y','o V b a','V U c b','U Y d c','Y q e d','q o a e','a b c d e','q Y Z r','r Z L s','Y D E K Z','Z K L','E F G H K'],{t:.5,r:.4,inside:[0,31,0]})
 // Heel side of the rear fender: a broad face behind the rider's leg, then the
 // flare round the rear wheel.
 pair(p,paint,{
  a:[14.8,38.5,16.2],b:[13.2,35.3,13.2],c:[12,31.7,11],d:[11.1,25.6,9.7],e:[19.4,38.3,16.3],f:[19.3,32.6,13],g:[19.4,28.6,11.4],
  h:[21.5,37.3,17.2],i:[22.2,32.3,13.2],j:[22.7,27.3,11.2],k:[23.1,34.8,18.5],l:[24.1,32.1,14.4],n:[24.2,27.8,13.1]
 },['a e f c b','c f g d','e h i f','f i j g','h k l i','i l n j'],{t:.6,r:.5,inside:[6,34,30]})
 // Rear fender running back to the tail.
 pair(p,paint,{
  a:[19.4,38.3,16.3],b:[21,38,20.4],c:[21.4,37.4,22.2],d:[21.7,37.6,26],e:[22,38.8,28.2],f:[21.6,40.1,39],g:[21.4,38.7,40.8],
  h:[21.5,37.3,17.2],i:[22.7,36.7,24],j:[22.8,37.8,29.4],k:[22.4,39.1,39.2],l:[23.1,34.8,18.5],n:[23.1,35.6,26.6],o:[22.8,37,35.4],q:[22,37.9,39.8],
  r:[13,39.9,40.8],s:[13,38.2,41.8]
 },['a b i h','b c d i','d e j i','e f k j','f g k','h i n l','i j n','j k o n','k q o','k g q','f r s g'],{t:.55,r:.32,inside:[0,40,28]})
}
function plastics(p,m){
 // Front storage lid and rack deck.
 pair(p,m.plastic,{
  a:[0,35.2,-37.4],b:[5.2,35.2,-37.1],c:[9.2,37.4,-34.5],d:[0,37.7,-35],e:[3.9,37.8,-34.8],f:[6.6,38.7,-33],
  g:[0,39,-31],h:[6.4,39.4,-30.4],i:[14,38.3,-32.2],j:[18,38.7,-30],k:[17.6,39.7,-27],l:[11.4,40,-27],
  n:[0,40,-27.4],o:[6,40.1,-27.2],q:[20.6,40.2,-22],r:[21,40.3,-18],s:[18.8,40.2,-15.6],t:[11,40.4,-14],u:[11,40.4,-21],
  J:[18.9,37.9,-30.2],K:[20.2,38,-27.6],L:[20.8,38.3,-25],Q:[21.8,38.3,-20.6],R:[22.1,38.6,-17.4],S:[19.6,38.5,-15]
 },['a b e d','b c f e','d e h g','e f h','g h o n','f i l o h','c i f','i j k l','k q u l','q r s t u','i J j','j J K k','k K L Q q','q Q R r','r R S s'],{t:.7,r:.3,inside:[0,30,-24]})
 // Recessed lid field and the ribs pressed into it.
 both(s=>{
  for(let i=0;i<4;i++)box(p,m.plastic,s*13.6,40.35-.02*i,-24.6+3.3*i,5.4,.5,1.7,.16)
  // Dark cargo-anchor pockets with a steel bar in the skirt.
  box(p,m.deep,s*20.5,38,-23,1.2,1.5,4.4,.3);rod(p,m.steel,.2,[s*21.2,38,-24.6],[s*21.5,38,-21.5])
  box(p,m.deep,s*21,38.6,24,1.2,1.6,3.8,.3);rod(p,m.steel,.2,[s*21.6,38.6,22.6],[s*21.7,38.6,25.6])
  box(p,m.deep,s*21.2,39.7,34.6,1.2,1.3,3.4,.3);rod(p,m.steel,.2,[s*21.7,39.8,33.2],[s*21.6,39.8,36])
 })
 // Rear rack deck with raised pads.
 pair(p,m.plastic,{
  a:[0,40,25],b:[12.6,40.1,20.6],c:[16.8,40.3,14.4],d:[19.4,40,17],e:[20.8,40.2,23],f:[21,41.2,31],g:[19.9,42.1,39.4],h:[0,42.3,40.8],
  B:[12.8,39.1,20],C:[17.8,38.5,13.2],D:[20.4,37.9,17],E:[21.8,38,23.2],F:[21.9,39,28.6],G:[20.8,40.4,40.2],H:[0,40.4,41.6]
 },['a b c d e f g h','b B C c','c C D d','d D E e','e E F f','f F G g','g G H h'],{t:.6,r:.3,inside:[0,30,28]})
 for(const [x,z,w,d] of [[16,20,5.4,4],[14.4,26,9,6.4],[14.4,34.2,9,7],[0,28,15,8],[0,36.4,15,6]])for(const s of x?[-1,1]:[1]){
  const y=39.4+(z-23)*.143+.45
  const pad=box(p,m.plastic,s*x,y,z,w,1.1,d,.35);pad.rotation.x=-.142
  for(const k of [-1,0,1]){const rib=box(p,m.panel,s*x,y+.52-k*d*.27*-.143,z+k*d*.27,w-1.8,.24,.5,.1);rib.rotation.x=-.142}
 }
 // Seat-side cowl between the racks, carrying the steering post.
 pair(p,m.plastic,{
  a:[0,40.1,-28],b:[5.4,40,-27.4],c:[5,42.3,-24.6],d:[0,42.6,-25],e:[5.4,42.9,-10],f:[0,43.2,-10],
  g:[10.6,40,-25.4],h:[11.4,40.2,-11],i:[8.6,38.6,-3.2],j:[0,39.3,-2.6]
 },['a b c d','d c e f','b g c','c g h e','e h i','f e i j'],{r:.35,t:.5,inside:[0,30,-16]})
 // Footwell: inner wall, front wall, the heel board and the ribbed floor.
 pair(p,m.panel,{
  K:[11.8,28.9,3],L:[14.4,25.4,-4.2],H:[11.2,25.4,9.7],s:[22.3,21.6,-9],i:[12.4,16.6,-7],k:[12.4,16.4,8],v:[22.8,17.2,-8.6],
  g:[19.4,28.5,11.5],f:[19.6,17.4,8.3]
 },['L K H k i','s L i v','H g f k'],{t:.5,r:.3,inside:[0,22,2]})
 pair(p,m.plastic,{
  g:[19.4,28.5,11.5],f:[19.6,17.4,8.3],j:[22.7,27.2,11.3],o:[23.3,16.6,8.3],n:[24.2,27.7,13.2],q:[24.2,18.4,9.4],
  i:[12.4,16.6,-7],k:[12.4,16.4,8],v:[23,17.1,-8.4],t:[22.4,14.5,-5.2],u:[23.2,15.3,8.4],w:[12.4,14.4,-5]
 },['g j o f','j n q o','i v o f k','v t u o','o q u','w t v i'],{t:.55,r:.3,inside:[0,30,24]})
 both(s=>{
  for(let i=0;i<6;i++)box(p,m.plastic,s*20.2,17.15,-6.2+2.3*i,4.6,.4,.5,.12)
  for(const [x,y,z] of [[23.6,26.4,12.2],[23.6,19,9]])disc(p,m.deep,s*x,y,z,.42,.5,14).rotation.set(0,0,PI/2)
 })
 // Round drive cover, on the left only.
 const cover=group(p,-12.6,20.6,1);cover.rotation.y=-PI/2
 for(const [r,z,h,k] of [[4.2,0,.9,'plastic'],[3.5,.35,.9,'panel'],[1.9,.6,.9,'plastic']]){const o=mesh(cover,new T.CylinderGeometry(r-.25,r,h,40),m[k],0,0,z);o.rotation.x=PI/2}
 // Liner behind the front wheel, creased down the middle.
 pair(p,m.deep,{
  a:[23.2,35,-18.2],b:[16,35.4,-15.6],c:[8,36.4,-16.4],d:[22.9,30.4,-13.4],e:[16,29.4,-10.6],f:[8,30,-11.4],g:[23,25.2,-11.6],h:[16,23,-9.4],i:[8,21,-9.6],
  j:[22.6,17,-9.4],k:[8,14,-9.8],l:[21,35.4,-31],n:[8,36,-32]
 },['a b e d','b c f e','d e h g','e f i h','g h i k j','a b c n l'],{t:.3,r:.2,inside:[12,60,30]})
 // Inner rear arch.
 pair(p,m.deep,{a:[22.6,35.4,19],b:[8,37.4,19],c:[23.6,28,14],d:[8,28,14],e:[20,17,10.4],f:[8,17,10.4],g:[21.4,38.2,39],h:[8,39.4,40]},['a b d c','c d f e','a b h g'],{t:.3,r:.2,inside:[12,60,0]})
 box(p,m.deep,0,30,4,15,14,20,1)
}
function face(p,m,lamp){
 // Black headlight housing, then the lamp set in it.
 pair(p,m.panel,{
  a:[6.4,32.1,-38.1],b:[9.8,34.9,-36.8],c:[15.4,36.7,-32.9],d:[17.8,36.9,-31],e:[19.4,34.7,-30.4],f:[17.6,31.6,-31.6],g:[8.6,30,-37.1],h:[13.4,33.4,-36.7],
  i:[10.4,33.8,-37.6],j:[11.7,35.1,-36.8],k:[16.8,36.1,-32.9],l:[18,34.4,-31.9],n:[17.1,33.4,-32.8],o:[12.6,31.5,-36.3]
 },['a b i','b c k j i','c d e l k','e f o n l','f g o','g a i o'],{t:.8,r:.22,inside:[0,33,-22]})
 const lens={i:[10.4,33.8,-37.6],j:[11.7,35.1,-36.8],k:[16.8,36.1,-32.9],l:[18,34.4,-31.9],n:[17.1,33.4,-32.8],o:[12.6,31.5,-36.3]}
 both(s=>{
  const at=(u,v,d=0)=>{const a=vec(lens.j).lerp(vec(lens.k),u),b=vec(lens.o).lerp(vec(lens.n),u);a.lerp(b,v);return [s*(a.x-d*.45),a.y-d*.05,a.z+d*.75]}
  box(p,m.deep,s*11.6,34,-29.6,13,6.4,3.4,.3)
  // Dark bowl, bright band of lights, projector and reflector.
  const bowl=Object.values(lens).map(([x,y,z])=>[s*(x-.9),y,z+1.6]);block(p,m.deep,bowl,bowl.map(([x,y,z])=>[x-s*.6,y,z+1]),.1)
  const strip=mesh(p,new T.TubeGeometry(new T.LineCurve3(vec(at(.02,.12,.5)),vec(at(1.02,.12,.5))),1,.3,8),m.mirror)
  for(let i=0;i<16;i++)mesh(p,new T.SphereGeometry(.2,8,6),m.led,...at(.02+i*.066,.12,.15))
  const aim=(o,r=0)=>{o.rotation.set(0,-s*(.52+r),0);return o}
  const eye=group(p,...at(.3,.58,.6));aim(eye);const ball=mesh(eye,new T.SphereGeometry(1.05,24,14),m.mirror);ball.scale.set(1.15,.92,.55);ring(eye,m.steel,0,0,-.05,1.16,.13,32).scale.set(1.1,.9,1)
  box(eye,m.dark,0,.05,-.62,2,.12,.2)
  for(const [u,v,w] of [[.66,.5,1.5],[.92,.45,1.1]]){const q=group(p,...at(u,v,.6));aim(q,.05);facets(q,m,w+.4,1.3,4,3,.3)}
  const wide=group(p,...at(.3,.58,1));aim(wide);facets(wide,m,2.9,1.8,6,4,.7)
  const cover=Object.values(lens).map(([x,y,z])=>[s*(x-.06),y,z+.12]),g=new T.BufferGeometry(),pos=[]
  for(let i=1;i<cover.length-1;i++)for(const k of s>0?[0,i,i+1]:[0,i+1,i])pos.push(...cover[k])
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();mesh(p,g,m.clear)
  // Cheek panel with the amber side marker.
  sheet(p,m.panel,flip(s,[[5.6,29.2,-38],[8.4,29.6,-37],[10.4,28.8,-35],[9.6,26.6,-35.2],[8.7,24.6,-35.7],[8.2,16.6,-36.4],[6.4,16.4,-37.3],[6.2,24,-38]]),.5)
  const mark=group(p,s*8,22.3,-36.75);mark.rotation.y=-s*.6;box(mark,m.deep,0,0,.05,1.7,4.5,.7,.25);box(mark,m.amber,0,0,-.3,1,3.6,.4,.15)
  // Ear beside the grille with its round port.
  sheet(p,m.panel,flip(s,[[3.6,29.6,-37.7],[6.6,31,-37.5],[7.2,28.4,-37.6],[5.4,26.6,-37.9],[5.2,17,-37.6],[3.9,17,-37.6],[3.9,24,-37.9]]),.6)
  disc(p,m.deep,s*5.5,28.9,-37.85,.62,.5,24);ring(p,m.panel,s*5.5,28.9,-38.05,.66,.12,24)
 })
 // Grille: expanded metal in a shallow frame in front of the radiator.
 box(p,m.panel,0,29.55,-37.4,7.2,.5,1.2,.12)
 both(s=>box(p,m.deep,s*5.2,24,-35,3.4,11,1.6,.2))
 both(s=>box(p,m.panel,s*3.95,26.7,-37.4,.5,5.6,1.2,.15));box(p,m.panel,0,23.9,-37.4,8.4,.6,1.2,.15)
 for(const s of [-1,1])box(p,m.deep,s*1.8,29.95,-38.3,1.2,.4,.5,.12)
 box(p,m.deep,0,26.8,-35.6,8.6,7.2,1.2);for(let i=0;i<16;i++)box(p,m.dark,0,23.6+i*.42,-36.25,7.4,.07,.2)
 const strands=group(p,0,26.8,-37.8)
 for(let i=-10;i<=10;i++){
  // Zigzag wires that touch their neighbours, which leaves diamond openings.
  const pts=[]
  for(let j=0;j<=16;j++){const x=i*.38+(j+i&1?.17:-.17);if(abs(x)<3.85)pts.push([x,-2.8+j*.35,0])}
  if(pts.length>1)pipe(strands,m.wire,.085,pts,.01,5)
 }
 // Skid plate, tow hook and lower crossmember.
 block(p,m.panel,[[-5,17.6,-37.6],[5,17.6,-37.6],[6.4,13.4,-34],[-6.4,13.4,-34]],[[-5,17.6,-36.8],[5,17.6,-36.8],[6.4,13.2,-33.2],[-6.4,13.2,-33.2]],.25)
 block(p,m.frame,[[-6.4,13.4,-34],[6.4,13.4,-34],[7.2,11.8,-14],[-7.2,11.8,-14]],[[-6.4,12.9,-34],[6.4,12.9,-34],[7.2,11.3,-14],[-7.2,11.3,-14]],.15)
 block(p,m.panel,mirror([[3.6,23.4,-37.3],[4.2,17.4,-37.2]]),mirror([[3.6,23.4,-36],[4.2,17.4,-36]]),.2)
 box(p,m.deep,0,20.6,-37.5,3.4,4,.4,.2);for(const x of [-1,1])disc(p,m.steel,x*2.9,18.4,-37.5,.3,.4,6)
 // The name pressed into the lid.
 const name=decal(1024,140,c=>{letters(c,'BOG BADGER',27,23,960,94,17,'rgba(120,126,130,.5)',.2);letters(c,'BOG BADGER',22,18,960,94,17,'#0a0b0c',.2)})
 sticker(p,name,[4.1,36.95,-35.98],[-4.1,36.95,-35.98],[4.1,35.85,-36.78])
}
// Plate from an outline in space, thickened toward the machine's middle.
function sheet(p,m,points,t,r=.22){
 const c=points.reduce((a,q)=>a.add(vec(q)),new V()).divideScalar(points.length)
 return mesh(p,molded(points,[range(0,points.length-1,points.length-1)],{t,r,inside:[0,c.y,0]}),m)
}
function bars(p,m){
 const R=.62
 // Trail bumper: upper hoop, side plates round the lamps and the lower legs.
 pipe(p,m.coat,R,mirror([[4.6,31.9,-41.2],[9.7,36.1,-39.2],[17.6,37.6,-35.2]]).toSorted((a,b)=>a[0]-b[0]),1.1)
 both(s=>{
  const q=a=>flip(s,a)
  mesh(p,molded([...q([[17.2,38.3,-35.6],[19.3,38.5,-34.2],[21.2,35.4,-32.6],[19.6,30.5,-34.3],[18,30.6,-35.4],[19.5,35.1,-34],[18.6,36.9,-34.9],[17.2,37,-35.6]]),...q([[17.2,38.3,-34.5],[19.3,38.5,-33.1],[21.2,35.4,-31.5],[19.6,30.5,-33.2],[18,30.6,-34.3],[19.5,35.1,-32.9],[18.6,36.9,-33.8],[17.2,37,-34.5]])],[range(0,7,7),range(8,15,7),...range(0,7,7).map(i=>[i,(i+1)%8,(i+1)%8+8,i+8])],{r:.26}),m.coat)
  pipe(p,m.coat,R,q([[18.8,31,-34.8],[14.4,29.7,-37.6],[8.9,28.3,-40.7],[7.4,26.6,-41.3],[6.9,21.4,-40.6],[5.9,17.3,-39.3],[4.3,15.6,-37.6],[3.6,14.6,-34.6]]),1.6)
  pipe(p,m.coat,.5,q([[6.4,32.7,-40.5],[9.9,28.8,-40.2]]))
  for(const [x,y,z] of [[19.4,37.6,-34.4],[19.4,31.4,-34.6]])disc(p,m.steel,s*x,y,z,.28,.5,6)
 })
 // Winch-mount shelf across the legs.
 const shelf=[[7.8,24,-40.6],[7.4,23.4,-42.2],[7,21.6,-41.9],[7,21.4,-41.4],[7.2,22.9,-41.6],[7.6,23.5,-40.5]]
 block(p,m.coat,shelf,shelf.map(([x,y,z])=>[-x,y,z]),.12)
 for(const x of [-3.2,1.6]){const h=disc(p,m.deep,x,22.5,-42.08,.45,.12,16);h.scale.x=1.35}
 // Front rack rail: low over the lid, high along the sides.
 const L=[[0,40.2,-35.7],[5.2,40.2,-35.6],[10.2,41.7,-34],[14.8,42,-30.6],[18.2,42.2,-26],[19.8,42.7,-22],[20,42.6,-19.8],[20,40,-18.4]]
 pipe(p,m.coat,.46,[...L.toReversed(),...L.slice(1).map(([x,y,z])=>[-x,y,z])],1.4)
 both(s=>{
  const q=a=>flip(s,a)
  pipe(p,m.coat,.36,q([[4.2,40.2,-35.6],[3.4,37.4,-34.2]]));pipe(p,m.coat,.36,q([[18.2,42.2,-26],[18.2,39.4,-26]]));pipe(p,m.coat,.36,q([[11.8,41.8,-32.8],[11.6,38.4,-32]]))
  // Tie-down loops.
  pipe(p,m.coat,.25,q([[19.8,42.5,-20.6],[18.5,41.1,-20.6],[18.4,41.1,-23.4],[19.6,42.5,-23.4]]),.6)
  pipe(p,m.coat,.25,q([[14.6,42,-30.8],[13.4,40.8,-29.6],[15,40.8,-27.6],[16.6,42.1,-28.2]]),.6)
  // Rear extender rail.
  pipe(p,m.coat,.46,q([[19.6,39.8,21],[19.6,42,22.8],[19.7,43.6,29.8],[19.2,45,40.2],[17.4,45.3,42.4],[0,45.4,43]]),1.6)
  pipe(p,m.coat,.36,q([[19.3,44.8,39],[19.2,41.6,38]]));pipe(p,m.coat,.36,q([[8,45.4,42.9],[7,42,40.2]]))
  pipe(p,m.coat,.25,q([[19.6,43.8,31.4],[18.3,42.4,31.6],[18.3,42.6,34.2],[19.5,44.2,34.6]]),.6);pipe(p,m.coat,.25,q([[12.4,45.4,42.8],[12.4,43.8,41.8],[9.6,43.8,41.8],[9.6,45.4,42.9]]),.6)
 })
}
function seat(p,m){
 // Rows run across the seat from left to right.
 const stations=[[-3.8,38.4,7,37.4,7],[-2.6,39.1,9.4,36.9,9.8],[1,38.4,10.2,34.8,11],[5.4,37.9,10.7,32.2,11.6],[10,38,11.1,33.2,12.2],[15.4,38.6,11.5,34.7,12.6],[20,39.5,11.6,37,12.4],[23.6,40.5,11.2,38.4,11.6],[25,40.1,10,38.6,10.2]]
 const at=t=>{const i=min(stations.length-2,t|0),f=t-i,c=stations.map(s=>s),g=k=>{const a=c[max(0,i-1)][k],b=c[i][k],d=c[i+1][k],e=c[min(stations.length-1,i+2)][k];return .5*(2*b+(d-a)*f+(2*a-5*b+4*d-e)*f*f+(3*b-a-3*d+e)*f**3)};return [0,1,2,3,4].map(g)}
 skin(p,m.vinyl,range(0,stations.length-1,40).map(t=>{
  const [z,top,w,low,w2]=at(t)
  return range(-1,1,36).map(u=>{
   const a=abs(u),s=sign(u)
   if(a<.62){const k=a/.62;return [s*w*.86*k,top-.55*k**3,z]}
   if(a<.76){const k=(a-.62)/.14*PI/2;return [s*w*(.86+.14*sin(k)),top-.55-.75*(1-cos(k)),z]}
   const k=(a-.76)/.24;return [s*(w+(w2-w)*k**.8),top-1.3+(low-top+1.3)*k,z]
  })
 })).material.side=T.DoubleSide
 // Welt along the side of the cover.
 both(s=>pipe(p,m.panel,.12,range(1,stations.length-2,14).map(t=>{const [z,top,w]=at(t);return [s*(w+.03),top-1.35,z]}),.2,6))
}
function badges(p,m,paint){
 // Black, white and orange plate under the seat, and the model name on the cowl.
 const art=flipped=>decal(512,512,c=>{
  if(flipped){c.translate(512,0);c.scale(-1,1)}
  c.fillStyle='#0c0d0f';c.beginPath();c.moveTo(20,150);c.lineTo(500,20);c.lineTo(500,250);c.lineTo(90,330);c.fill()
  c.fillStyle='#d9601a';c.beginPath();c.moveTo(110,365);c.lineTo(490,285);c.lineTo(440,480);c.lineTo(250,450);c.fill()
  if(flipped){c.translate(512,0);c.scale(-1,1)}
  c.transform(1,flipped?.22:-.22,0,1,0,flipped?0:112)
  letters(c,'500',flipped?90:140,110,290,110,32,'#fff',.2)
 })
 const name=flipped=>decal(1024,512,c=>{
  if(flipped){c.translate(1024,0);c.scale(-1,1)}
  c.fillStyle='#101113';c.beginPath();c.moveTo(20,150);c.lineTo(1000,30);c.lineTo(860,200);c.lineTo(190,490);c.fill()
  if(flipped){c.translate(1024,0);c.scale(-1,1)}
  c.transform(1,flipped?.16:-.16,0,1,0,flipped?20:150)
  letters(c,'BOG BADGER',flipped?250:170,70,600,54,8,'#d5dadd',.2);letters(c,'500',flipped?400:220,160,400,92,28,'#fff',.2)
 })
 const maker=decal(1024,160,c=>letters(c,'BOG BADGER',30,30,960,100,16,'#1b1c1e',.2))
 for(const s of [-1,1]){
  const put=(m,tl,tr,bl)=>sticker(p,m,...flip(s,[tl,tr,bl]))
  // Seen from the right the nose is on the right, so the corners swap.
  if(s<0){put(art(false),[11,32,4.6],[11,32,9.6],[12.3,27.6,4.6]);put(maker,[21.2,26.1,-8.5],[14.4,28.2,-4],[21.3,24.8,-8.5])}
  else{put(art(true),[11,32,9.6],[11,32,4.6],[12.3,27.6,9.6]);put(maker,[14.4,28.2,-4],[21.2,26.1,-8.5],[14.5,26.9,-4])}
  // The model name sits flat on the facet between cowl and fender.
  const on=(u,v)=>vec([12,40.2,-17.4]).lerp(vec([11,40.7,-9.6]),u).lerp(vec([15.4,37.2,-15]).lerp(vec([14.2,36.8,-7.6]),u),v).add(new V(.17,.17,.03)).toArray()
  put(name(s>0),...s<0?[on(.2,.08),on(1.14,.08),on(.2,.98)]:[on(1.14,.08),on(.2,.08),on(1.14,.98)])
  for(const [x,y,z] of [[10.7,32,11.2],[10.7,28,9.4]])disc(p,m.deep,s*x,y,z,.3,.4,12).rotation.set(0,0,PI/2)
  // Badge on the cowl: a badger's striped face.
  const star=decal(128,128,c=>{
   const egg=(x,y,a,b,k,turn=0)=>{c.fillStyle=k;c.beginPath();c.ellipse(x,y,a,b,turn,0,tau);c.fill()}
   c.fillStyle='#d9601a';c.fillRect(6,8,116,112)
   for(const s of [-1,1]){egg(64+s*36,34,13,12,'#1b1c1e');egg(64+s*36,36,7,6,'#f6f1e6')}
   egg(64,58,42,34,'#f6f1e6');egg(64,82,21,30,'#f6f1e6')
   for(const s of [-1,1]){egg(64+s*21,58,10,34,'#1b1c1e',s*.32);egg(64+s*20,60,4,4.5,'#f6f1e6')}
   egg(64,104,11,8,'#1b1c1e')
  })
  sticker(p,star,s<0?[-5.75,42.05,-24.3]:[5.75,42.05,-22.6],s<0?[-5.75,42.05,-22.6]:[5.75,42.05,-24.3],s<0?[-7.4,41.35,-24.4]:[7.4,41.35,-22.5])
  // Rear side reflector.
  const r=group(p,s*23.1,36.8,27);r.rotation.set(-.12,s*PI/2,0);box(r,m.red,0,0,0,3.4,1.1,.5,.12)
 }
}
function tail(p,m){
 // Dark corner pieces under each fender end, with a lamp that wraps round to the back.
 both(s=>{
  const side=[[30.4,37],[35.6,38.4],[41.6,38.4],[41.8,37.7],[40,37.2],[37.7,31.2],[36.2,31],[33.2,34.2]],x=y=>19.4+(y-31)*.4
  block(p,m.panel,side.map(([z,y])=>[s*x(y),y,z]),side.map(([z,y])=>[s*13,y,z]),.25)
  const lens=[[35.6,37.3],[38.2,37],[38.5,34.9],[37.7,34.1],[35.7,36.1]]
  block(p,m.smoke,lens.map(([z,y])=>[s*(x(y)+.12),y,z]),lens.map(([z,y])=>[s*(x(y)-.4),y,z]),.12)
  const beam=[[36,36.6],[38,36.3],[38.1,35.8],[36.2,36.1]];block(p,m.lamp,beam.map(([z,y])=>[s*(x(y)+.2),y,z]),beam.map(([z,y])=>[s*x(y),y,z]),.05)
  const l=group(p,s*17,35.5,39.5);l.rotation.x=.37;box(l,m.smoke,0,0,-.1,6.4,3,.5,.3);box(l,m.lamp,0,.4,.1,5.4,.7,.25,.12);box(l,m.red,0,-.7,.08,5.4,.8,.25,.12);for(let i=-3;i<=3;i++)box(l,m.deep,i*.75,.4,.2,.08,.75,.1)
 })
 // Tail panel between them, and the receiver hitch low on the frame.
 block(p,m.panel,mirror([[13,38.4,41.4],[13,35.2,39.4],[8,33.4,38.4]]),mirror([[13,38.4,40.2],[13,35.2,38.2],[8,33.4,37.2]]),.3)
 for(let i=0;i<4;i++)box(p,m.deep,0,34.6+i*.8,39.3+i*.5,12,.3,.3,.1)
 box(p,m.frame,0,14.8,33.6,3,2.6,8,.2);box(p,m.deep,0,14.8,37.5,1.7,1.4,.4);ring(p,m.frame,0,14.8,37.4,1.5,.35,4).rotation.z=PI/4
 both(s=>{pipe(p,m.frame,.6,flip(s,[[1.4,14.8,35.4],[5,15.4,33],[6,16.4,29.6]]),1.5);rod(p,m.steel,.3,[s*1.6,14.8,35.6],[s*2.1,14.8,35.6])
  // Upper rear frame: a boxed rail that ends in a gusset.
  box(p,m.frame,s*6.6,30,25.4,1.2,1.4,17,.15)
  const end=[[33.4,30.7],[37.3,30.7],[37.3,25.2],[36.2,25.2],[32.4,29.3]];block(p,m.frame,end.map(([z,y])=>[s*7.2,y,z]),end.map(([z,y])=>[s*6.6,y,z]),.1)
  rod(p,m.frame,.55,[s*6.6,30.4,23],[s*6.8,37.4,23]);rod(p,m.frame,.55,[s*6.6,30.4,36.4],[s*7.4,35,36.8])
 })
 box(p,m.frame,0,30,36.7,13.6,1.2,1,.12)
 // Belt drive's warm-air duct, left side only.
 pipe(p,m.panel,2.6,[[-13,17,14.4],[-13.4,25,16.6],[-13.6,32.2,16.8]],3,20);ring(p,m.deep,-13.4,25,16.6,2.62,.14,28).rotation.x=PI/2
}
function machinery(p,m){
 // Frame rails, uprights and the tubular bulkheads.
 both(s=>{
  const q=a=>flip(s,a)
  pipe(p,m.frame,.75,q([[4.4,28.4,-34.6],[4.6,18,-34.4],[5.6,12.8,-31],[7.2,12.2,-14],[7.4,12.2,14],[6,13,28.6],[5.8,18,30.4],[6,30,30.4]]),2.5)
  pipe(p,m.frame,.7,q([[4.6,28.4,-34.6],[8.4,33.4,-24.6],[7.6,35.4,-12],[7,34.6,4],[7.6,35.8,22],[6.4,34.4,38]]),2)
  pipe(p,m.frame,.65,q([[7.2,12.4,-14],[8,24,-16.6],[8.6,33.4,-24]]),2);pipe(p,m.frame,.65,q([[7.4,12.4,14],[8,24,18],[7.6,35.6,22]]),2)
  // Strut towers, front and rear.
  block(p,m.frame,q([[8,34,-26.4],[12.6,34.2,-26],[12.6,34.2,-22],[8,34,-21.6]]),q([[8,31.6,-26.4],[12.4,33,-26],[12.4,33,-22],[8,31.6,-21.6]]),.2)
  block(p,m.frame,q([[7,33.6,21.4],[11.4,33.2,21.8],[11.4,33.2,25],[7,33.6,25.4]]),q([[7,31.8,21.4],[11.2,32.1,21.8],[11.2,32.1,25],[7,31.8,25.4]]),.2)
  // A-arm brackets.
  for(const z of [-29.4,-21,21,29.6])for(const y of z>0?[12.9,19.4]:[12.9]){box(p,m.frame,s*6.6,y,z,1.8,2.4,1.6,.2);disc(p,m.steel,s*6.9,y,z-.95,.5,.3,6)}
  pipe(p,m.frame,.5,q([[11,31.6,-26.6],[12.4,30.4,-29.4],[6.4,29.4,-34.4]]),1)
 })
 for(const [y,z] of [[12.4,-30],[12.2,-14],[12.2,0],[12.2,14],[13,29],[33.6,38]])rod(p,m.frame,.65,[-7,y,z],[7,y,z])
 // Final drives.
 for(const [z,s] of [[-AXLE,-1],[AXLE,1]]){
  const o=mesh(p,new T.SphereGeometry(3,24,16),m.cast,0,15.6,z);o.scale.set(1.25,1,1.05)
  disc(p,m.cast,0,15.6,z-s*3.1,1.5,2.2,20);for(let i=0;i<8;i++)disc(p,m.steel,2.2*cos(i*PI/4),15.6+2.2*sin(i*PI/4),z+s*2.6,.28,.8,6)
  for(const k of [-1,1])disc(p,m.dark,k*3.9,15.6,z,1.5,1.4,20).rotation.set(0,0,PI/2)
 }
 rod(p,m.dark,.62,[1.4,14.6,-21.6],[1.6,15.4,-9]);rod(p,m.dark,.62,[1.4,14.6,21.6],[1.6,15.4,10])
 // Single-cylinder engine with a finned barrel, cam cover and pull housing.
 box(p,m.cast,1,17.4,1,11,8,15,1);const barrel=group(p,.6,24.4,-2.6);barrel.rotation.x=.12
 box(barrel,m.cast,0,0,0,8,7.6,8,.5);for(let i=0;i<7;i++)box(barrel,m.dark,0,-3+i*.95,0,9.2,.26,9.2,.1)
 box(barrel,m.panel,0,4.8,0,7.8,2.4,8.6,.7);for(const x of [-3.2,3.2])for(const z of [-3.4,3.4])disc(barrel,m.steel,x,6.05,z,.3,.3,6).rotation.x=0
 for(const [z,r] of [[-3.6,4.2],[7.6,5]]){const d=disc(p,m.panel,-9,20.4,z,r,3.4,36);d.rotation.set(0,0,PI/2);const c=disc(p,m.coat,-10.9,20.4,z,r*.7,.6,30);c.rotation.set(0,0,PI/2)}
 box(p,m.panel,-9,20.4,2,3.4,8,11,.8);for(let i=0;i<8;i++){const a=i*tau/8;disc(p,m.steel,-10.75,20.4+4.4*sin(a),2+8.2*cos(a),.28,.5,6).rotation.set(0,0,PI/2)}
 const stator=disc(p,m.cast,7.4,18.4,1,4,2.4,32);stator.rotation.set(0,0,PI/2)
 // Exhaust: header round the right side to the rear muffler.
 pipe(p,m.dark,.95,[[2.4,26,-7.4],[5,25,-10],[8.6,20.6,-9],[9.4,18.4,2],[9,20,12],[7.4,24.6,20]],2.4)
 const can=group(p,5.6,27.6,30);can.rotation.x=.08;const shell=disc(can,m.dark,0,0,0,3.4,16,30);shell.scale.set(1.15,1,.86);for(const z of [-7,7])ring(can,m.dark,0,0,z,3.2,.35,30).scale.set(1.15,.86,1);disc(can,m.dark,1.2,-.4,8.8,.8,2,16);disc(can,m.deep,1.2,-.4,9.75,.6,.2,16)
 // Ribbed intake hose behind the front struts, and the cooling hoses.
 both(s=>{
  const line=[[s*8.8,33,-20.6],[s*10.6,31.9,-17],[s*10.6,27.6,-15.2],[s*10,22,-14.6]]
  pipe(p,m.vinyl,1.95,line,3,20);const curve=new T.CatmullRomCurve3(line.map(vec))
  for(let i=3;i<12;i+=2){const a=curve.getPoint(i/12),d=curve.getTangent(i/12),o=ring(p,m.vinyl,...a,1.96,.07,22);o.quaternion.setFromUnitVectors(new V(0,0,1),d)}
 })
 pipe(p,m.rubber,.6,[[3.6,28.4,-34.6],[6,28,-30],[4,26.4,-14],[2,26,-6]],2);pipe(p,m.rubber,.6,[[-3.6,24.4,-34.6],[-5.6,22,-28],[-5,20,-12],[-3,20,-6]],2)
 box(p,m.panel,0,28.6,-29.6,10,7,7,1);box(p,m.dark,-7.4,25.4,-28.4,3,3.4,3.6,.4)
 pipe(p,m.rubber,.18,[[10,31,-25],[11.8,28,-27],[9,22,-28.4],[8,18,-26]],1,6)
 // Front bulkhead braces seen between bumper and wheel.
 both(s=>{pipe(p,m.frame,.45,flip(s,[[5,17,-34.2],[8.6,21.4,-30.4],[8.4,31,-26.4]]),1);box(p,m.frame,s*7,24.6,-30.6,1,4,2,.3)})
}
// Handlebar, headlight pod and controls. Origin on the steering post, y up.
function cockpit(m,paint){
 const w=new T.Group(),p=group(w,0,-41,13)
 pair(p,paint,{
  a:[0,48.4,-19.6],b:[4,47.8,-18.9],c:[0,49.6,-18.2],d:[3.2,49.4,-17.8],e:[0,43.1,-20.6],f:[4.3,43.3,-19.9],
  g:[0,50.6,-15.6],h:[3.4,50.5,-15.2],i:[5.4,49.8,-14],j:[6.6,47.2,-14.2],l:[5.6,44.5,-14.4],n:[4.9,45.2,-18.4],
  o:[3.4,47.4,-18.9],q:[3.1,44.3,-19.5],r:[0,47.9,-19.7],s:[0,43.9,-20.2]
 },['a b d c','c d h g','d i h','b i d','b n j i','f l j n','a r o b','b o q f n','q s e f'],{t:.5,r:.24,inside:[0,47,-12]})
 // Lamp: dark bowl, brow light, two projectors and a clear cover.
 block(p,m.deep,mirror([[3.7,47.6,-18],[3.5,43.9,-18.7]]),mirror([[3.6,47.6,-16.4],[3.4,43.9,-17]]),.1)
 both(s=>{
  const brow=sheet(p,m.led,flip(s,[[0,47.6,-19.35],[3.1,47.15,-18.75],[3,46.7,-18.8],[0,47.1,-19.4]]),.2,.06)
  const eye=group(p,s*1.6,45.6,-18.75);eye.rotation.y=-s*.15;facets(eye,m,2.7,2,6,4,.7);const ball=mesh(eye,new T.SphereGeometry(.5,18,12),m.mirror,0,0,-.2);ball.scale.z=.6
  disc(p,m.deep,s*5.75,45.8,-15.9,.3,.4,12).rotation.set(0,0,PI/2)
 })
 box(p,m.deep,0,45.7,-19.1,.4,2.8,.6,.1)
 const glass=sheet(p,m.clear,mirror([[3.35,47.35,-18.95],[3.05,44.35,-19.55]]).toSpliced(1,0),.05,.02)
 // Black rear half, gauge and its hood.
 pair(p,m.plastic,{
  a:[0,51,-15],b:[3.8,50.9,-14.8],c:[5.8,50,-13.8],d:[6.9,47.2,-13.8],e:[5.8,44.4,-14],f:[0,43.6,-14.6],
  g:[0,51.2,-11.8],h:[3.8,51,-11.6],i:[6.2,49.6,-10.8],j:[6.4,47,-10.6],k:[5,44.6,-11.4],l:[0,44,-12]
 },['a b h g','b c i h','c d j i','d e k j','e f l k','g h i j k l'],{t:.5,r:.35,inside:[0,47,-15]})
 const dial=group(p,0,49.2,-10.6);dial.rotation.x=-.5;box(dial,m.deep,0,0,0,6,3.4,.8,.5)
 const screen=mat(0xffffff,0,.25,{map:texture(256,128,c=>{c.fillStyle='#0a1014';c.fillRect(0,0,256,128);c.strokeStyle='#cfe3ea';c.lineWidth=5;c.beginPath();c.arc(70,70,42,2.4,6.9);c.stroke();c.fillStyle='#e6f2f6';c.font='700 54px Arial,sans-serif';c.fillText('H',122,84);c.font='700 24px Arial,sans-serif';c.fillText('4x4',182,52);c.fillText('500',182,92)})})
 mesh(dial,new T.PlaneGeometry(4.6,2.3),screen,0,0,.42)
 // Post, bar, grips.
 rod(p,m.frame,.85,[0,40,-14.4],[0,47,-11.4]);both(s=>{pipe(p,m.rubber,.28,flip(s,[[5.6,48.2,-9.6],[4.6,45,-9],[2.4,42.6,-11.4],[1.6,40,-13.4]]),1.6,8);pipe(p,m.rubber,.2,flip(s,[[7,48.4,-9.2],[5.4,44.6,-9.6],[3,42,-12.4]]),1.6,8)})
 pipe(p,m.coat,.45,mirror([[2.4,48,-11],[6.6,49.5,-9],[16.9,49.4,-6.4]]).toSorted((a,b)=>a[0]-b[0]),1.4,14)
 both(s=>{
  const dir=vec([10.3*s,-.1,2.6]).normalize(),on=k=>vec([s*6.6,49.5,-9]).addScaledVector(dir,k).toArray()
  rod(p,m.rubber,.66,on(5.2),on(10.1),.6,18);for(let i=0;i<14;i++){const o=ring(p,m.rubber,...on(5.5+i*.33),.6,.05,16);o.quaternion.setFromUnitVectors(new V(0,0,1),dir)}
  const end=ring(p,m.rubber,...on(10.1),.52,.18,16);end.quaternion.setFromUnitVectors(new V(0,0,1),dir)
  const pack=group(p,...on(4));pack.rotation.y=-s*.25
  box(pack,m.panel,0,0,0,2.1,2,1.9,.35);box(pack,s<0?m.white:m.panel,.1,1.1,.1,1,.5,.8,.18);for(let i=0;i<3;i++)box(pack,i===1?m.red:m.deep,-.55+i*.55,.2,1,.4,.5,.2,.08)
 })
 // Left: brake reservoir and polished lever. Right: thumb throttle.
 box(p,m.panel,-6.6,50,-9.4,2.7,1.8,2.2,.35);box(p,m.coat,-6.6,50.95,-9.4,2.9,.36,2.4,.15)
 for(const [x,z] of [[-7.7,-10.3],[-5.5,-10.3],[-7.7,-8.5],[-5.5,-8.5]])disc(p,m.steel,x,51.15,z,.16,.1,8).rotation.x=0
 box(p,m.cast,-8.4,49.2,-9.8,2.4,1.1,1.3,.3);disc(p,m.steel,-9,49.2,-10,.4,1.4,12).rotation.x=0
 pipe(p,m.steel,t=>.34-.1*t,[[-9,48.9,-10.2],[-11.6,48.8,-10],[-14.2,48.5,-8.8],[-15.8,48.4,-8.3]],1.4,10);mesh(p,new T.SphereGeometry(.38,14,10),m.steel,-15.8,48.4,-8.3)
 box(p,m.panel,10.2,49,-8.1,2.6,1.6,2.2,.4);const thumb=box(p,m.panel,11.6,48.2,-6.4,.7,.5,2.2,.2);thumb.rotation.y=-.4
 return bake(w)
}

// ---- Wheel ------------------------------------------------------------------
// 26 in mud tire on a 14 in cast wheel. Local +z faces out. `width` is 8 or 10.
function buildWheel(m,width){
 const w=new T.Group(),h=width/2
 const lathe=(o,line,n=64)=>{const a=mesh(w,new T.LatheGeometry(line.map(v=>new T.Vector2(...v)),n),o);a.rotation.x=PI/2;return a}
 lathe(m.wall,[[7.6,-h+.9],[8,-h+.25],[9.2,-h-.1],[10.4,-h+.05],[11.4,-h+.5],[11.95,-h+1.4],[12.1,0],[11.95,h-1.4],[11.4,h-.5],[10.4,h-.05],[9.2,h+.1],[8.1,h-.2],[7.8,h-.9]],72)
 // Tread. Outlines are [around, across] in inches at the tread face.
 const drop=z=>{const a=max(0,abs(z)-h*.42);return a*a*.17*5/h}
 const lugs=[]
 const lug=(points,a,top=13,depth=1.35)=>{
  const s=new T.Shape(points.map(q=>new T.Vector2(...q)))
  const g=new T.ExtrudeGeometry(s,{depth:depth-.12,bevelThickness:.12,bevelSize:.12,bevelOffset:-.12,bevelSegments:1})
  const at=g.attributes.position
  for(let i=0;i<at.count;i++){
   const u=at.getX(i),z=at.getY(i),k=at.getZ(i),r=top-depth+k-drop(z)*(.35+.65*k/depth),b=a+u/12.6
   at.setXYZ(i,r*sin(b),r*cos(b),z)
  }
  // Bending the outline round the tire mirrored it, so turn each face back.
  for(let i=0;i<at.count;i+=3)for(const k of ['getX','getY','getZ'].keys()){const a=at.array,p=(i+1)*3+k,q=(i+2)*3+k;[a[p],a[q]]=[a[q],a[p]]}
  g.computeVertexNormals();lugs.push(g)
 }
 const N=18,k=h/4
 for(let i=0;i<N;i++)for(const s of [1,-1]){
  const a=(i+(s<0?.5:0))*tau/N,q=l=>s<0?l.map(([u,v])=>[u*1.14,-v*k*.97]).reverse():l.map(([u,v])=>[u*1.14,v*k*.97])
  // Long angled centre bar split by a sipe, then the hooked shoulder lug.
  lug(q([[-1.5,-.35],[-.75,-.65],[.1,.75],[-.6,1.1]]),a);lug(q([[-.52,1.2],[.18,.85],[.95,2.1],[.2,2.45]]),a)
  lug(q([[1.05,.7],[1.8,.1],[2.5,.95],[2.1,2],[1.35,1.6]]),a)
  if(i%2)lug(q([[.1,2.75],[1.2,2.3],[2,3.1],[1.75,4.75],[.75,4.75],[.85,3.55]]),a)
  else lug(q([[.2,2.8],[1.1,2.35],[2.3,2.55],[2.35,3.3],[1.5,3.5],[1.3,4.75],[.3,4.75]]),a)
 }
 mesh(w,mergeGeometries(lugs),m.tread)
 // Raised zigzag lines that carry the tread down the sidewall.
 for(const s of [-1,1])for(let i=0;i<N;i++){
  const pts=(i%2?[[0,11.9],[.02,10.5],[.1,10.15],[.17,10.5],[.17,11.7]]:[[-.03,11.8],[0,11],[.09,10.9],[.12,10.2],[.23,10.2],[.24,11.2]]).map(([a,r])=>{const b=a+i*tau/N+(s<0?PI/N:0);return [r*sin(b),r*cos(b),s*(h+(r>11.2?-.36:r>10.6?-.02:.05))]})
  pipe(w,m.tread,.13,pts,.1,5)
 }
 for(const s of [-1,1])for(const r of [8.7,9.9])ring(w,m.wall,0,0,s*(h+(r<9?-.02:.02)),r,.08,60)
 // Rim lip, barrel and the four broad spokes.
 lathe(m.rim,[[7.8,h-1],[7.95,h-.3],[7.85,h+.06],[7.6,h+.12],[7,h-.12],[6.75,h-.5],[6.75,h-1.8]],72)
 lathe(m.dark,[[7.6,-h+.6],[7,-h+1],[6.5,-h+2],[6.5,h-2.4],[6.75,h-1.6]],56).material.side=T.DoubleSide
 const plate=new T.Shape(),P=(r,a)=>[r*sin(a),r*cos(a)]
 // One quarter: from the notch beside the hub, out along one spoke and back.
 for(let q=0;q<4;q++){
  const a=q*PI/2,line=[P(2.5,a-.74),P(3.2,a-.5),P(4.6,a-.34),P(6.6,a-.27),P(7.7,a-.36),P(7.7,a+.36),P(6.6,a+.27),P(4.6,a+.34),P(3.2,a+.5),P(2.5,a+.74)]
  line.forEach((v,i)=>q||i?plate.lineTo(...v):plate.moveTo(...v))
 }
 plate.closePath()
 const g=new T.ExtrudeGeometry(plate,{depth:.75,bevelThickness:.22,bevelSize:.2,bevelOffset:-.2,bevelSegments:2}),at=g.attributes.position
 for(let i=0;i<at.count;i++){const r=hypot(at.getX(i),at.getY(i));at.setZ(i,at.getZ(i)+h-1.12-.55*max(0,(6.4-r)/3.6))}
 g.computeVertexNormals();mesh(w,g,m.rim)
 disc(w,m.rim,0,0,h-1.2,1.75,1.5,32);disc(w,m.deep,0,0,h-.42,1.2,.35,28);ring(w,m.rim,0,0,h-.45,1.45,.2,30)
 for(let q=0;q<4;q++){const [x,y]=P(3.07,q*PI/2);disc(w,m.deep,x,y,h-.72,.66,.3,18);disc(w,m.steel,x,y,h-.5,.36,.5,6);mesh(w,new T.SphereGeometry(.3,10,8),m.steel,x,y,h-.27)}
 return bake(w)
}
// Hub, ventilated-style drilled rotor and caliper. They steer but do not roll.
function buildHub(m,end){
 const w=new T.Group(),z=-.6
 disc(w,m.cast,0,0,z-1,2,2.4,24);const r=disc(w,m.dark,0,0,z-.1,4.6,.22,48)
 for(let i=0;i<18;i++){const a=i*tau/18;for(const [d,k] of [[3.4,0],[4,.17]])disc(w,m.deep,d*cos(a+k),d*sin(a+k),z-.1,.2,.26,8)}
 box(w,m.panel,end?-3.6:3.6,1.4,z-.2,2,3.4,1.9,.4);box(w,m.dark,0,2.4,z-1.6,2,4.4,1.4,.4);box(w,m.dark,0,-2.2,z-1.6,1.8,2.6,1.4,.4)
 return bake(w)
}

// ---- Moving suspension ------------------------------------------------------
// Parts drawn from the origin along +z, one unit of `reach` long, placed
// between a chassis point and the wheel hub every frame.
function arm(m,spread,upper){
 const w=new T.Group(),L=upper?9.4:10
 for(const s of [-1,1])pipe(w,m.frame,upper?.55:.68,[[s*spread,0,0],[s*spread*.62,0,L*.55],[s*.8,0,L*.96]],1.5)
 rod(w,m.frame,.5,[-spread*.72,0,L*.42],[spread*.72,0,L*.42])
 for(const s of [-1,1])disc(w,m.rubber,s*spread,0,0,.95,1.7,16).rotation.set(0,0,PI/2)
 box(w,m.cast,0,0,L*.98,2.4,1.5,1.7,.3)
 // Guard under the lower arm.
 if(!upper)block(w,m.panel,[[-spread*.8,-1,L*.2],[spread*.8,-1,L*.2],[1.2,-1,L*.92],[-1.2,-1,L*.92]],[[-spread*.8,-.7,L*.2],[spread*.8,-.7,L*.2],[1.2,-.7,L*.92],[-1.2,-.7,L*.92]],.1)
 return bake(w)
}
function shaft(m){
 const w=new T.Group();rod(w,m.dark,.5,[0,0,.1],[0,0,.9].map(v=>v*10))
 for(const [z,s] of [[1,1],[9,-1]])for(let i=0;i<4;i++)disc(w,m.rubber,0,0,z+s*i*.42,1.45-i*.22,.3,20)
 return bake(w)
}
function strut(m){
 const w=new T.Group();disc(w,m.dark,0,0,1,1.7,.5,24);disc(w,m.rubber,0,0,.45,1,.9,20);disc(w,m.panel,0,0,5,.95,9,20);return bake(w)
}
function spring(m){
 const w=new T.Group(),pts=range(0,8,112).map(t=>new V(1.55*cos(t*tau),1.55*sin(t*tau),t/8*10))
 mesh(w,new T.TubeGeometry(new T.CatmullRomCurve3(pts),150,.24,6),m.coat);return bake(w)
}
function piston(m){const w=new T.Group();rod(w,m.steel,.42,[0,0,0],[0,0,10]);return bake(w)}
function foot(m){const w=new T.Group();disc(w,m.dark,0,0,-3,1.8,.4,24);disc(w,m.cast,0,0,-1.5,.85,3,18);return bake(w)}

let parts
function build(){
 if(parts)return parts
 const m=finishes(),paint=new T.MeshPhysicalMaterial(),body=new T.Group()
 bodywork(body,m,paint);plastics(body,m);face(body,m);bars(body,m);seat(body,m);badges(body,m,paint);tail(body,m);machinery(body,m);bake(body)
 parts={paint,body,bars:cockpit(m,paint),wheels:[buildWheel(m,8),buildWheel(m,10)],hubs:[buildHub(m,0),buildHub(m,1)],
  moving:{low:arm(m,4.2),high:arm(m,3.8,true),shaft:shaft(m),strut:strut(m),spring:spring(m),piston:piston(m),foot:foot(m)}}
 return parts
}
const A=new V(),B=new V(),D=new V(),Z=new V(0,0,1),M=new T.Matrix4(),Q=new T.Quaternion(),S=new V()
export function buildTussock(scene,model){
 const m=finishes(),kit=build(),p=group(scene),lift=-(spec.ride+spec.radius)-SIT*inch
 const paint=new T.MeshPhysicalMaterial({color:model.color,metalness:.04,roughness:.3,clearcoat:.8,clearcoatRoughness:.12}),rim=m.rim.clone(),lamp=m.lamp.clone()
 const own=new Map([[kit.paint,paint],[m.rim,rim],[m.lamp,lamp]])
 const dress=o=>{const c=o.clone();c.traverse(q=>{if(own.has(q.material))q.material=own.get(q.material)});return c}
 const shell=group(p,0,lift,0);shell.scale.setScalar(inch);shell.add(dress(kit.body))
 const post=group(shell,0,41,-13),bars=dress(kit.bars);post.add(bars)
 const whip=rcAntenna(p,16*inch,lift+41.4*inch,37*inch,paint)
 whip.scale.setScalar(.82)
 const wheels=model.corners.map(([x,z])=>{
  const mount=group(p,x,-spec.ride,z),tire=group(mount),end=z>0?1:0,s=sign(x),w=dress(kit.wheels[end])
  w.scale.setScalar(inch);w.rotation.y=s*PI/2;tire.add(w)
  const hub=dress(kit.hubs[end]);hub.scale.setScalar(inch);hub.rotation.y=s*PI/2;mount.add(hub)
  return {mount,tire}
 })
 // One instanced mesh per finish keeps the moving parts to a few draw calls.
 const chain=[]
 const fleet=(name,ends)=>{
  const list=wheels.map((_,i)=>i).filter(i=>ends.includes(i%2)),meshes=kit.moving[name].children.map(o=>{
   const a=new T.InstancedMesh(o.geometry,o.material,list.length);a.castShadow=a.receiveShadow=true;a.frustumCulled=false;p.add(a);return a
  })
  chain.push({name,list,meshes})
 }
 for(const [name,ends] of [['low',[0,1]],['high',[1]],['shaft',[0,1]],['strut',[0,1]],['spring',[0,1]],['piston',[0,1]],['foot',[0,1]]])fleet(name,ends)
 const rig={p,wheels,lamp,whip,
  // Bars turn with the front wheels; arms, shafts and springs follow the hubs.
  linkage(steer){
   bars.rotation.y=steer*.85
   for(const {name,list,meshes} of chain){
    list.forEach((i,n)=>{
     const hub=wheels[i].mount.position,s=sign(hub.x),end=i%2,x=abs(hub.x)/inch,y=(hub.y-lift)/inch,z=end?AXLE:-AXLE
     const inner=x-(end?6.4:5.6),stretch=length=>{A.set(0,0,0);D.copy(B).sub(A);return length}
     let from,to,scale=1
     if(name==='low'){from=[6.6,12.9,z];to=[inner,y-3.1,z];scale=.1}
     else if(name==='high'){from=[6.6,19.4,z];to=[inner,y+3.5,z];scale=1/9.4}
     else if(name==='shaft'){from=[4,15.6,z];to=[inner+1.6,y,z];scale=.1}
     else{
      const top=end?[10.4,32.4,23.4]:[11.2,33.4,-24],low=end?[inner-1.4,y-2.4,z-1.2]:[inner-.1,y+3.6,z+.4]
      A.set(...top);B.set(...low);D.copy(B).sub(A);const L=D.length();D.normalize()
      const at=k=>A.clone().addScaledVector(D,k).toArray()
      from=name==='foot'?low:name==='spring'?at(1.2):name==='piston'?at(8):top;to=name==='foot'?at(L+1):low
      scale=name==='spring'?(L-4.3)/10:name==='piston'?(L-9)/10:1
      if(name!=='spring'&&name!=='piston')scale=0
     }
     A.set(s*from[0],from[1],from[2]);B.set(s*to[0],to[1],to[2]);D.copy(B).sub(A);const L=D.length();D.normalize()
     Q.setFromUnitVectors(Z,D)
     const k=name==='spring'||name==='piston'?scale:scale?L*scale:1
     S.set(inch,inch,inch*max(.05,k));A.multiplyScalar(inch);A.y+=lift
     // Keep arms level across: their local x runs along the chassis.
     if(name==='low'||name==='high'){const X=new V(0,0,s),Y=new V().crossVectors(D,X);M.makeBasis(X,Y.y<0?Y.negate():Y,D);if(M.determinant()<0)M.makeBasis(X.negate(),Y,D);M.scale(S).setPosition(A)}
     else M.compose(A,Q,S)
     for(const a of meshes)a.setMatrixAt(n,M)
    })
    for(const a of meshes)a.instanceMatrix.needsUpdate=true
   }
  },
  fit(next){
   rig.model=next;const k=next.pick,f=k?.finish??0
   paint.color.setHex(palette[k?.paint??0]??model.color)
   paint.roughness=[.3,.7,.12][f];paint.clearcoat=[.8,.06,1][f];paint.clearcoatRoughness=[.12,.5,.03][f];glint(paint,k)
   rim.color.setHex([0x474a4d,0x1b1d1f,0xb99357,0xe6eaec][k?.wheel??0]);rim.metalness=k?.wheel===3?.9:.62
   wheels.forEach(({mount,tire},i)=>{const [x,z]=next.corners[i];mount.position.x=x;mount.position.z=z;tire.scale.set(next.width/spec.width,next.radius/spec.radius,next.radius/spec.radius)})
   rig.linkage(0)
  }}
 rig.fit(model);return rig
}
