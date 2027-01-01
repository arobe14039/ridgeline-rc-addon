// Workshop for the game's own RC designs (tallorder.js, dustbaron.js, cragjack.js,
// skitter.js, claycomet.js): finishes, tubes, plates, tires, shocks, electronics,
// a driver, and the rig that moves the suspension. Everything is drawn in
// millimeters of the model: y = 0 on the ground at ride height, z = 0 midway
// between the axles, nose toward -z.
import * as T from 'three'
import {palette,glint} from './tuning.js'
import {mat,group,mesh,box,disc,bake,texture,rcAntenna} from './vehicle.js'
import {facet,sheet,smooth,range} from './whirligust.js'
import {word} from './livery.js'
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign,atan2}=Math,tau=2*PI,V=T.Vector3
export {smooth,range}

// ---- Finishes ---------------------------------------------------------------------
let shared
export function finishes(){
 if(shared)return shared
 shared={
  nylon:mat(0x1a1b1d,.02,.56),dark:mat(0x0a0a0b,0,.85),black:mat(0x101113,.15,.38),graphite:mat(0x2b2d30,.35,.5),
  alloy:mat(0xb4b9bd,.9,.3),gun:mat(0x565b61,.85,.36),steel:mat(0x8e9296,.9,.28),chrome:mat(0xe3e6e8,1,.09),
  brass:mat(0xb98f45,.85,.32),rubber:mat(0x18181a,0,.8),tread:mat(0x1f1f21,0,.92),
  red:mat(0xc3201c,.75,.3),blue:mat(0x1c55c4,.8,.28),orange:mat(0xf05a14,.6,.32),gold:mat(0xcf9a3c,.88,.27),
  plug:mat(0xf0a313,.05,.45),wire:mat(0x0f0f10,0,.55),wireRed:mat(0xc41d1b,0,.45),label:mat(0xe8e6de,0,.55),
  glass:new T.MeshPhysicalMaterial({color:0x11161a,roughness:.05,metalness:.35,transparent:true,opacity:.62,clearcoat:1,clearcoatRoughness:.03,side:T.DoubleSide}),
  // Stand-ins, swapped for each car's own.
  paint:mat(0xffffff,.1,.3,{side:T.DoubleSide}),coat:mat(0xfffffe,.1,.3),lamp:mat(0xff2010),rim:mat(0xeeeeee,.2,.4),
  beam:new T.MeshBasicMaterial({color:0xfff6dc}),inside:mat(0x26282a,.05,.6)
 }
 // Turned and folded parts show their inner faces too.
 for(const o of Object.values(shared))o.side=T.DoubleSide
 shared.paint.side=T.FrontSide;shared.lining=mat(0x141517,0,.8,{side:T.BackSide})
 return shared
}

// ---- Shapes -----------------------------------------------------------------------
const flat=xyz=>{
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2))
 g.computeVertexNormals();return g
}
// Rounds the corners of a line of points, the way a tube bender does.
export function bent(points,radius){
 const p=points.map(v=>new V(...v)),out=[p[0].toArray()]
 for(let i=1;i<p.length-1;i++){
  const a=p[i-1].clone().sub(p[i]),b=p[i+1].clone().sub(p[i]),r=min(radius,a.length()*.48,b.length()*.48)
  a.setLength(r).add(p[i]);b.setLength(r).add(p[i])
  for(let k=0;k<=6;k++){const t=k/6;out.push([0,1,2].map(n=>(1-t)**2*a.getComponent(n)+2*t*(1-t)*p[i].getComponent(n)+t*t*b.getComponent(n)))}
 }
 out.push(p.at(-1).toArray());return out
}
// A round bar through points, with one ring of vertices at each.
export function sweep(p,m,r,points,sides=10,closed=false){
 const at=points.map(v=>new V(...v)).filter((v,i,a)=>!i||v.distanceToSquared(a[i-1])>1e-8),n=at.length
 const xyz=[],nor=[],uv=[],index=[],t=new V(),u=new V(),w=new V(),last=new V()
 for(let i=0;i<n;i++){
  t.subVectors(at[closed?(i+1)%n:min(n-1,i+1)],at[closed?(i+n-1)%n:max(0,i-1)]).normalize()
  if(!i)u.set(abs(t.y)<.9?0:1,abs(t.y)<.9?1:0,0)
  else u.copy(last)
  u.addScaledVector(t,-u.dot(t)).normalize();last.copy(u);w.crossVectors(t,u)
  const R=typeof r==='function'?r(i/(n-1)):r
  for(let k=0;k<=sides;k++){const a=k/sides*tau,x=cos(a),y=sin(a);nor.push(u.x*x+w.x*y,u.y*x+w.y*y,u.z*x+w.z*y);xyz.push(...at[i].toArray().map((c,j)=>c+nor.at(j-3)*R));uv.push(0,0)}
 }
 const row=sides+1
 for(let i=1;i<n+(closed?1:0);i++)for(let k=1;k<row;k++){const a=(i-1)*row+k,b=(i%n)*row+k;index.push(a-1,b,b-1,a-1,a,b)}
 if(!closed)for(const [i,s] of [[0,1],[n-1,-1]]){
  const c=xyz.length/3;t.subVectors(at[i],at[i?i-1:1]).normalize()
  xyz.push(...at[i]);nor.push(...t);uv.push(0,0)
  for(let k=0;k<=sides;k++){const o=(i*row+k)*3;xyz.push(xyz[o],xyz[o+1],xyz[o+2]);nor.push(...t);uv.push(0,0)}
  for(let k=1;k<=sides;k++)s>0?index.push(c,c+k+1,c+k):index.push(c,c+k,c+k+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 return mesh(p,g,m)
}
export const rod=(p,m,r,a,b,sides=12)=>sweep(p,m,r,[a,b],sides)
export const bar=(p,m,r,points,bend=12,sides=10)=>sweep(p,m,r,bent(points,bend),sides)
// The same bar on both sides of the car.
export const pair=(p,m,r,points,bend=12,sides=10)=>{for(const s of [-1,1])bar(p,m,r,points.map(([x,y,z])=>[s*x,y,z]),bend,sides)}
// Smooth hose or cable through points.
export function hose(p,m,r,points,sides=8){
 const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)),false,'centripetal')
 return sweep(p,m,r,path.getPoints(points.length*7).map(v=>v.toArray()),sides)
}
export const ball=(p,m,at,r,n=14)=>mesh(p,new T.SphereGeometry(r,n,max(6,n*.6|0)),m,...at)
// Turned part: points are [radius, distance] along `dir` from `at`.
export function lathe(p,m,at,dir,points,sides=32){
 const o=mesh(p,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(max(r,1e-4),h)),sides),m,...at)
 o.quaternion.setFromUnitVectors(new V(0,1,0),new V(...dir).normalize());return o
}
export const barrel=(p,m,at,dir,r,h,sides=24,bevel=min(r,h)*.12)=>lathe(p,m,at,dir,[[0,-h/2],[r-bevel,-h/2],[r,-h/2+bevel],[r,h/2-bevel],[r-bevel,h/2],[0,h/2]].flatMap((q,i)=>i===1||i===4?[q,q]:[q]),sides)
// Button-head screw, its head raised along `dir`.
export function screw(p,m,at,dir,r=1.6){
 lathe(p,m,at,dir,[[r,-.4],[r,r*.35],[r*.8,r*.72],[r*.46,r*.82],[r*.46,r*.3],[0,r*.3]],10)
}
// Flat plate from an outline. axis is the direction of its thickness; the
// outline is given in the other two: x → [z,y], y → [x,z], z → [x,y].
export function plate(p,m,axis,outline,at,thick,{holes=[],round=0,bevel=.25}={}){
 const s=new T.Shape(),n=outline.length
 outline.forEach(([x,y],i)=>{
  if(!round){i?s.lineTo(x,y):s.moveTo(x,y);return}
  const a=outline[(i+n-1)%n],b=outline[(i+1)%n],la=hypot(a[0]-x,a[1]-y),lb=hypot(b[0]-x,b[1]-y),r=min(round,la*.48,lb*.48)
  const from=[x+(a[0]-x)*r/la,y+(a[1]-y)*r/la],to=[x+(b[0]-x)*r/lb,y+(b[1]-y)*r/lb]
  i?s.lineTo(...from):s.moveTo(...from);s.quadraticCurveTo(x,y,...to)
 })
 s.closePath()
 for(const h of holes){
  const q=new T.Path()
  if(h.length===3&&!Array.isArray(h[0]))q.absarc(h[0],h[1],h[2],0,tau,true)
  else{h.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath()}
  s.holes.push(q)
 }
 const g=new T.ExtrudeGeometry(s,{depth:thick,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:8});g.translate(0,0,-thick/2)
 const o=mesh(p,g,m,...at)
 if(axis==='x'){g.applyMatrix4(new T.Matrix4().set(0,0,1,0, 0,1,0,0, 1,0,0,0, 0,0,0,1));flip(g)}
 if(axis==='y'){g.applyMatrix4(new T.Matrix4().set(1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,1));flip(g)}
 return o
}
// Turns triangles round after a mirror. Extruded shapes have no index.
function flip(g){
 for(const a of Object.values(g.attributes)){
  const k=a.itemSize,v=a.array
  for(let i=0;i<a.count;i+=3)for(let j=0;j<k;j++){const q=v[(i+1)*k+j];v[(i+1)*k+j]=v[(i+2)*k+j];v[(i+2)*k+j]=q}
 }
}
// Molded wing: one section all the way across, given as [z,y] round its outline.
export const aerofoil=(chord,thick,curve,n=18)=>{
 const mid=u=>-curve*4*u*(1-u),half=u=>thick*1.5*(1.03*sqrt(u)-.44*u-1.2*u*u+.61*u**3)+.35
 return [...range(1,0,n).map(u=>[u*chord,mid(u)+half(u)]),...range(0,1,n).slice(1).map(u=>[u*chord,mid(u)-half(u)])]
}
export {box,disc,sheet,mesh,group,bake}

// A painted panel with a dark back.
export function panel(p,m,g){const o=mesh(p,g,m.paint);mesh(p,g.clone(),m.lining);return o}

// A folded shell from sections: stations are [z, [[x,y], ...]], every one with the
// same corners from the lower edge up to the middle of the roof. `round` is the
// share of each face that its corners take.
export function loft(stations,{round=.16,at:ref}={}){
 const n=stations[0][1].length,zs=stations.map(s=>s[0]),lines=range(0,n-1,n-1).map(k=>[0,1].map(j=>{
  // Monotone cubic through the stations, so nothing overshoots.
  const v=stations.map(s=>s[1][k][j]),d=v.slice(1).map((q,i)=>(q-v[i])/(zs[i+1]-zs[i])),t=v.map((_,i)=>!i?d[0]:i===v.length-1?d.at(-1):d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))
  return z=>{let i=0;while(i<zs.length-2&&z>zs[i+1])i++;const h=zs[i+1]-zs[i],u=min(1,max(0,(z-zs[i])/h));return (2*u**3-3*u*u+1)*v[i]+(u**3-2*u*u+u)*h*t[i]+(3*u*u-2*u**3)*v[i+1]+(u**3-u*u)*h*t[i+1]}
 }))
 const corner=(k,z)=>lines[k].map(f=>f(z)),mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
 const flatAt=(z,c)=>{
  c=min(n-1,max(0,c));const k=min(n-2,Math.floor(c)),t=c-k
  if(t<round&&k)return blend(z,k,(t+round)/2/round)
  if(t>1-round&&k<n-2)return blend(z,k+1,(t-1+round)/2/round)
  return mix(corner(k,z),corner(k+1,z),t)
 }
 const blend=(z,k,u)=>{const o=corner(k,z),a=mix(o,corner(k-1,z),round),b=mix(o,corner(k+1,z),round);return mix(mix(a,o,u),mix(o,b,u),u)}
 const at=(e,z,c,lift=0)=>{
  const [x,y]=flatAt(z,c);if(!lift)return [e*x,y,z]
  const a=flatAt(z,c-.02),b=flatAt(z,c+.02),l=hypot(b[0]-a[0],b[1]-a[1])||1;return [e*(x+(b[1]-a[1])/l*lift),y-(b[0]-a[0])/l*lift,z]
 }
 // Distance over the skin at one station: the livery is drawn on the shell unrolled.
 const reach=[0];for(let k=1;k<n;k++){const a=corner(k-1,ref??0),b=corner(k,ref??0);reach.push(reach[k-1]+hypot(a[0]-b[0],a[1]-b[1]))}
 const over=c=>{const k=min(n-2,Math.floor(c));return reach[k]+(reach[k+1]-reach[k])*(c-k)}
 const cols=range(0,n-1,n-1).flatMap(k=>k&&k<n-1?[-1,-.6,-.2,.2,.6,1].map(q=>k+q*round):[k]).flatMap((c,i,a)=>i&&c-a[i-1]>.3?[(c+a[i-1])/2,c]:[c])
 return {at,over,cols,reach,from:zs[0],to:zs.at(-1),rows:step=>range(zs[0],zs.at(-1),Math.round((zs.at(-1)-zs[0])/step))}
}
export function skinned(p,m,body,{step=4,keep,uv,rim=0,rimTone=m.dark}={}){
 for(const e of [-1,1])panel(p,m,facet((z,c)=>body.at(e,z,c),body.rows(step),body.cols,{turn:e<0,keep:keep&&((z,c,o)=>keep(z,c,o,e)),uv:(z,c)=>uv(e<0?'left':'right',e<0?z:-z,body.over(c))}))
 if(rim)for(const e of [-1,1])sweep(p,rimTone,rim,body.rows(step).map(z=>body.at(e,z,0)),6)
}

// A patch of bodywork that takes its picture straight from one area of the sheet.
export const painted=(p,m,uv,name,[x0,x1],[y0,y1],at,{n=20,k=8,turn=false,keep}={})=>panel(p,m,facet((x,y)=>at(x,y),range(x0,x1,n),range(y0,y1,k),{turn,keep,uv:(x,y)=>uv(name,x,y)}))

// ---- Tires ------------------------------------------------------------------------
// The outline of the rubber runs from the bead over the crown (t=0) to the other
// bead, t from -1 to 1. `square` 2 is round, 4 is a flat tread with tight shoulders.
export function outline({R,W,rim,high,square=3}){
 const top=R-high
 return t=>{
  const a=t*PI/2,e=2/square
  return [rim+(top-rim)*cos(a)**e,sign(a)*abs(sin(a))**e*W/2]
 }
}
const push=(xyz,...q)=>{for(const v of q)xyz.push(v[0],v[1],v[2])}
// Lugs: {path:[[t,angle],...], wide, high, taper} in millimeters and steps of the
// pattern, repeated `count` times round the tire.
export function tire(p,m,shape,lugs,count){
 const at=outline(shape),spot=t=>{
  const [r,z]=at(t),[r1,z1]=at(max(-1,t-.004)),[r2,z2]=at(min(1,t+.004)),l=hypot(r2-r1,z2-z1)||1
  return {r,z,nr:(z2-z1)/l,nz:-(r2-r1)/l}
 }
 lathe(p,m.rubber,[0,0,0],[0,0,1],range(-1,1,44).map(at),80)
 const xyz=[],nor=[]
 for(const {path,wide,high=shape.high,taper=.72,sink=1} of lugs)for(let c=0;c<count;c++){
  const turn=c*tau/count
  const row=path.map(([t,a])=>{
   const q=spot(t),b=turn+a*tau/count,n=new V(q.nr*cos(b),q.nr*sin(b),q.nz).normalize()
   return {o:new V(q.r*cos(b),q.r*sin(b),q.z),n}
  })
  const rings=row.map(({o,n},i)=>{
   const d=row[min(row.length-1,i+1)].o.clone().sub(row[max(0,i-1)].o),side=new V().crossVectors(n,d).normalize(),w=(Array.isArray(wide)?wide[0]+(wide[1]-wide[0])*i/(row.length-1):wide)/2
   const tall=Array.isArray(high)?high[i]??high.at(-1):high
   const f=(s,h)=>o.clone().addScaledVector(side,s).addScaledVector(n,h).toArray()
   return [f(-w,-sink),f(-w*taper,tall),f(w*taper,tall),f(w,-sink)]
  })
  // Smooth along the lug, sharp across it.
  const lean=row.map(({n},i)=>{const [a,,,d]=rings[i].map(v=>new V(...v)),l=d.sub(a).normalize();const face=v=>v.addScaledVector(n,.3).normalize();return [face(l.clone().negate()).toArray(),n.toArray(),face(l.clone()).toArray()]})
  for(let i=1;i<rings.length;i++)for(let k=0;k<3;k++){const [a,b,c1,d]=[rings[i-1][k],rings[i-1][k+1],rings[i][k+1],rings[i][k]],[p0,p1]=[lean[i-1][k],lean[i][k]];push(xyz,a,c1,b,a,d,c1);push(nor,p0,p1,p0,p0,p1,p1)}
  const [a,z]=[rings[0],rings.at(-1)],end=(q,s)=>{const f=new V(...q[2]).sub(new V(...q[0])).cross(new V(...q[3]).sub(new V(...q[1]))).normalize().multiplyScalar(s).toArray();for(let i=0;i<6;i++)push(nor,f)}
  push(xyz,a[0],a[1],a[2],a[0],a[2],a[3],z[0],z[2],z[1],z[0],z[3],z[2]);const out=new V(...rings[1]?.[0]??z[0]).sub(new V(...a[0]))
  const test=new V(...a[2]).sub(new V(...a[0])).cross(new V(...a[3]).sub(new V(...a[1])));const s=test.dot(out)>0?-1:1;end(a,s);end(z,-s)
 }
 const g=flat(xyz);g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return mesh(p,g,m.tread)
}
// Molded words on the outer sidewall, one after another round the tire.
export function sidewall(p,shape,text,{from=.62,to=.8,color='#8a8a88',size=.7,turns=2,raise=.35}={}){
 const at=outline(shape),R=at(from)[0]
 const map=texture(1024,1024,c=>{
  c.setTransform(512/R,0,0,-512/R,512,512)
  const lo=at(to)[0],hi=at(from)[0],h=(hi-lo)*size,y=(hi+lo-h)/2,w=h*.82
  for(let k=0;k<turns;k++)[...text].forEach((l,i)=>{c.save();c.rotate(-(k*tau/turns+(i-(text.length-1)/2)*w*1.22/(y+h/2)));if(l==='I'){c.fillStyle=color;c.fillRect(-h*.1,y,h*.2,h)}else if(l!==' ')word(c,l,-w/2,y,w,h,color,{weight:.2,curl:1.2});c.restore()})
 })
 const rows=range(from,to,6).map(t=>range(0,tau,64).map(a=>{const [r,z]=at(t);return [r*cos(a),r*sin(a),z+raise]}))
 const o=sheet(p,mat(0xffffff,0,.7,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide}),rows)
 const uv=o.geometry.attributes.uv,xyz=o.geometry.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+xyz.getX(i)/R/2,.5+xyz.getY(i)/R/2)
 o.castShadow=false;return o
}
export const turned=(p,n,draw,start=0)=>{for(let i=0;i<n;i++){const g=group(p);g.rotation.z=start+i*tau/n;draw(g,i)}}

// ---- Shocks -----------------------------------------------------------------------
// Four parts, drawn from the upper mount along +z. `long` is the length of the oil body.
export function shock(m,{r,long,coat,free=long*1.4,body=m.alloy,cap=body,turns=8,wire=.19,rod:thin=.24}){
 const head=new T.Group(),spring=new T.Group(),shaft=new T.Group(),foot=new T.Group()
 ball(head,m.nylon,[0,0,0],r*.52);barrel(head,m.steel,[0,0,0],[1,0,0],r*.24,r*1.5,12)
 lathe(head,cap,[0,0,r*.35],[0,0,1],[[r*.4,0],[r*.62,.1*r],[r*.96,r*.35],[r*.98,r*.95],[r*.86,r]],28)
 lathe(head,body,[0,0,r*1.3],[0,0,1],[[r*.8,0],...range(0,1,14).flatMap(t=>[[r*.8,t*long*.86],[r*.75,(t+.034)*long*.86]]),[r*.8,long*.95],[r*.6,long],[0,long]],24)
 // Preload collar.
 lathe(head,m.nylon,[0,0,r*2.1],[0,0,1],[[r*.8,0],[r*1.22,0],[r*1.28,r*.12],[r*1.28,r*.3],[r*.8,r*.42]],24)
 for(let i=0;i<8;i++){const a=i*tau/8;box(head,m.nylon,r*1.27*cos(a),r*1.27*sin(a),r*2.3,r*.16,r*.16,r*.3)}
 const s=range(0,turns,turns*14).map(t=>{const end=min(1,t,turns-t),d=wire*r*1.9,z=t<1?t*d:t>turns-1?free-(turns-t)*d:d+(t-1)/(turns-2)*(free-2*d);return [r*(1.06-.06*(1-end))*cos(t*tau),r*(1.06-.06*(1-end))*sin(t*tau),z]})
 sweep(spring,coat,r*wire,s,7)
 rod(shaft,m.chrome,r*thin,[0,0,0],[0,0,10],10)
 ball(foot,m.nylon,[0,0,0],r*.5);barrel(foot,m.steel,[0,0,0],[1,0,0],r*.22,r*1.5,12)
 lathe(foot,m.nylon,[0,0,-r*1.75],[0,0,1],[[r*.3,-r*.2],[r*1.16,-r*.2],[r*1.24,0],[r*1.24,r*.14],[r*.5,r*.34],[r*.42,r*1.4]],24)
 return {head:bake(head),spring:bake(spring),shaft:bake(shaft),foot:bake(foot),r,long,free}
}
// Rows for the rig: how each of the four follows its two mounts.
export const shockLinks=(name,parts,list,near)=>[
 {name:name+'Head',part:parts.head,list,fit:'head'},{name:name+'Foot',part:parts.foot,list,fit:'foot'},
 {name:name+'Spring',part:parts.spring,list,fit:'span',from:near?? parts.r*2.45,trim:parts.r*1.9,size:parts.free},
 {name:name+'Shaft',part:parts.shaft,list,fit:'span',from:parts.r*1.2+parts.long,trim:parts.r*1.5,least:.02}
]
// Rod with ball ends, ten units long before it is stretched.
export function link(m,r,tone,{ends=1.9,flats=true}={}){
 const g=new T.Group(),caps=new T.Group()
 rod(g,tone,r,[0,0,.06*10],[0,0,9.4],14)
 ball(caps,m.nylon,[0,0,0],r*ends);lathe(caps,m.nylon,[0,0,0],[0,0,1],[[r*1.25,0],[r*1.3,r*4.6],[r*.9,r*5]],12)
 barrel(caps,m.steel,[0,0,0],[1,0,0],r*.7,r*ends*2.15,10)
 if(flats)barrel(caps,m.steel,[0,0,r*5.6],[0,0,1],r*1.35,r*1.1,6)
 return {rod:bake(g),end:bake(caps)}
}
export const linkRows=(name,parts,list)=>[
 {name:name+'Rod',part:parts.rod,list,fit:'span',from:0,trim:0},{name:name+'A',part:parts.end,list,fit:'head'},
 {name:name+'B',part:parts.end,list:h=>list(h).map(([a,b,hint])=>[b,a,hint]),fit:'head'}
]
// Driveshaft with a cup at each end.
export function halfshaft(m,r,tone=m.steel){
 const g=new T.Group(),cup=new T.Group()
 rod(g,tone,r,[0,0,0],[0,0,10],14)
 lathe(cup,m.gun,[0,0,-r*1.5],[0,0,1],[[r*1.5,0],[r*2.1,.1],[r*2.1,r*3.4],[r*1.3,r*3.5],[r*1.1,r*2.5]],18)
 lathe(cup,m.rubber,[0,0,r*1.9],[0,0,1],[[r*2,0],...range(0,1,5).flatMap(t=>[[r*(1.95-t*.7),t*r*3.2],[r*(1.6-t*.6),t*r*3.2+r*.3]])],16)
 return {rod:bake(g),end:bake(cup)}
}

// ---- Radio gear -------------------------------------------------------------------
// Everything stands on y=0 of its group, long side along z.
export function battery(p,m,at,[w,h,l],tone=0x2d5fd0){
 const g=group(p,...at);box(g,m.black,0,h/2,0,w,h,l,min(w,h)*.12);box(g,mat(tone,.05,.42),0,h/2,0,w*1.012,h*1.012,l*.62,min(w,h)*.1)
 box(g,m.label,0,h*1.015,0,w*.7,.2,l*.22);for(const s of [-1,1])hose(g,s>0?m.wireRed:m.wire,1.5,[[s*w*.16,h*.6,l*.5],[s*w*.18,h*.8,l*.6],[s*w*.4,h*1.1,l*.62],[s*w*.6,h*1.05,l*.5]])
 box(g,m.plug,w*.02+w*.55,h*1.05,l*.46,w*.36,h*.3,l*.09,1);return g
}
export function motor(p,m,at,dir,r,long,tone=m.red){
 const g=group(p,...at);g.quaternion.setFromUnitVectors(new V(0,0,1),new V(...dir).normalize())
 lathe(g,tone,[0,0,-long/2],[0,0,1],[[r*.7,0],[r,r*.12],...range(.06,.9,9).flatMap(t=>[[r,t*long],[r*.9,t*long+.6],[r*.9,(t+.045)*long],[r,(t+.045)*long+.4]]),[r,long*.97],[r*.88,long],[r*.3,long]],36)
 lathe(g,m.gun,[0,0,-long/2],[0,0,1],[[0,-r*.14],[r*.66,-r*.14],[r*.72,0]],28)
 for(let i=0;i<4;i++)screw(g,m.steel,[r*.6*cos(i*PI/2+.5),r*.6*sin(i*PI/2+.5),long/2],[0,0,1],r*.09)
 for(const s of [-1,0,1])hose(g,[m.wireRed,m.wire,mat(0x1a4fb8,0,.45)][s+1],r*.11,[[s*r*.4,r*.3,-long/2],[s*r*.44,r*.4,-long/2-r*.5],[s*r*.5,r*.8,-long/2-r*.7],[s*r*.5,r*1.05,-long/2]])
 return g
}
export function esc(p,m,at,[w,h,l],tone=m.graphite){
 const g=group(p,...at);box(g,m.black,0,h*.25,0,w,h*.5,l,1.2);for(let i=0;i<9;i++)box(g,tone,-w*.44+i*w*.11,h*.62,0,w*.045,h*.4,l*.94)
 const f=group(g,0,h*.92,0);box(f,m.black,0,0,0,w*.72,h*.2,w*.72,1);lathe(f,m.dark,[0,h*.105,0],[0,1,0],[[w*.31,0],[0,0]],24)
 turned2(f,7,(q)=>box(q,m.graphite,w*.17,h*.12,0,w*.24,.3,w*.1).rotation.x=.4);barrel(f,m.black,[0,h*.13,0],[0,1,0],w*.1,h*.1,16);return g
}
const turned2=(p,n,draw)=>{for(let i=0;i<n;i++){const g=group(p);g.rotation.y=i*tau/n;draw(g)}}
export function servo(p,m,at,[w,h,l],horn=true){
 const g=group(p,...at);box(g,m.black,0,h*.42,0,w,h*.84,l,1);box(g,m.gun,0,h*.5,0,w*1.03,h*.3,l*1.02,.6);box(g,m.black,0,h*.66,0,w,h*.09,l*1.42,.4)
 for(const s of [-1,1])for(const t of [-1,1])screw(g,m.steel,[s*w*.28,h*.71,t*l*.61],[0,1,0],1.3)
 if(horn){barrel(g,m.steel,[0,h*.92,l*.24],[0,1,0],w*.24,h*.18,16);box(g,m.gold,w*.5,h*1.01,l*.24,w*1.3,h*.08,w*.36,.6)}
 return g
}

// ---- Driver -----------------------------------------------------------------------
// Seated figure in a race suit, hands on the wheel. Origin at the hips, 100 units
// from there to the top of the helmet.
export function driver(p,at,scale,{suit=0x2a2d33,second=0xe9e6dc,helmet=0xf1efe8,stripe=0xd22b1f,wheel=[0,40,-42]}={}){
 const m=finishes(),g=group(p,...at);g.scale.setScalar(scale)
 const cloth=mat(suit,0,.82),trim=mat(second,0,.8),shell=new T.MeshPhysicalMaterial({color:helmet,roughness:.25,clearcoat:1,clearcoatRoughness:.05}),band=mat(stripe,.05,.35),visor=new T.MeshPhysicalMaterial({color:0x0c1016,roughness:.06,metalness:.6,clearcoat:1})
 // Torso: rings of an oval that narrows at the waist and rolls over the shoulders.
 const rings=[[-4,15,12,0],[6,16,12.5,1],[18,17.5,13,1.5],[30,20.5,13.5,1],[40,22,12.5,0],[46,20,10.5,-.5],[50,14,9,-1],[53,8,7.5,-2],[57,6.6,6.6,-3]]
 sheet(g,cloth,rings.map(([y,a,b,z])=>range(0,tau,28).map(t=>[a*sign(cos(t))*abs(cos(t))**.85,y,z-b*sign(sin(t))*abs(sin(t))**.85])))
 for(const s of [-1,1]){
  // Harness straps over the shoulders to a buckle.
  sweep(g,m.red,1.9,[[s*3,20,-13],[s*7,34,-13.4],[s*9.5,46,-11.4],[s*10,51,-5],[s*10,50,6]],4)
  const hand=[wheel[0]+s*11,wheel[1]+2,wheel[2]+4],elbow=[s*27,24,-14]
  sweep(g,cloth,t=>6.6-2.3*t,bent([[s*17,43,0],[s*22,38,-3],elbow,[(elbow[0]+hand[0])/2,(elbow[1]+hand[1])/2,(elbow[2]+hand[2])/2],hand],9),14)
  ball(g,cloth,[s*18,43.5,0],7.4,18);ball(g,m.dark,hand,4.6,14);sweep(g,m.dark,4.5,[hand.map((v,i)=>v+(elbow[i]-v)*.18),hand],12)
  sweep(g,cloth,t=>8.5-2.6*t,bent([[s*8,-2,0],[s*11,6,-26],[s*9,0,-46],[s*8,-13,-60]],12),14)
 }
 box(g,m.steel,0,20,-14,6,5,1.6,.8)
 // Helmet: an egg with a chin bar, an eye port and a visor just proud of it.
 const head=group(g,0,72,-3);head.rotation.x=.06
 const egg=(a,b,k=1)=>{
  const y=sin(b),c=cos(b),front=-sin(a),jaw=smooth(.1,-.85,y)
  return [13.4*k*c*cos(a)*(1-.12*jaw),16*k*y+(y<-.55?(y+.55)*-9:0),-(front*-1)*-16.8*k*c*-1*(1+(front>0?.12*jaw:-.04*jaw))]
 }
 const skin=(o,a0,a1,b0,b1,k)=>sheet(head,o,range(b0,b1,16).map(b=>range(a0,a1,36).map(a=>egg(a,b,k))))
 skin(shell,0,tau,-1.15,1.5707,1);skin(visor,-PI/2-1.05,-PI/2+1.05,-.12,.52,1.02)
 for(const [b0,b1] of [[.62,.8]])skin(band,0,tau,b0,b1,1.008)
 sheet(head,band,range(.86,PI/2,12).map(b=>[-3,3].map(x=>{const q=egg(-PI/2,b,1.01);return [x,q[1],q[2]]})));sheet(head,band,range(PI/2,-.2,16).map(b=>[-3,3].map(x=>{const q=egg(PI/2,b,1.01);return [x,q[1],q[2]]})))
 for(let i=-2;i<=2;i++)box(head,m.dark,i*2.6,-9.5,-18.1,1.2,3.4,1)
 for(const s of [-1,1])barrel(head,m.steel,[s*13.2,3.4,-4],[1,0,0],1.6,1.6,14)
 const w=group(g,...wheel);w.rotation.x=-.45
 const steer=new T.Group();sweep(steer,m.dark,1.5,range(0,tau,30).slice(0,-1).map(a=>[12*cos(a),12*sin(a),0]),8,true);barrel(steer,m.gun,[0,0,-1],[0,0,1],3.4,2,20)
 for(const a of [0,PI,-PI/2])rod(steer,m.gun,1,[3*cos(a),3*sin(a),-1],[11.4*cos(a),11.4*sin(a),0],8)
 w.add(steer);return g
}

// ---- Livery -----------------------------------------------------------------------
// One sheet for a whole body. Areas are stacked, each drawn in millimeters with y
// up. The drawing's red is the paint the player picks, green the second color and
// blue the accent, so one picture serves every color.
export function sheetOf(areas,scale){
 const rows={};let wide=0,tall=0
 for(const [name,a] of Object.entries(areas)){const w=(a.x[1]-a.x[0])*scale,h=(a.y[1]-a.y[0])*scale;rows[name]={...a,top:tall,w,h};wide=max(wide,w);tall+=h+8}
 wide=Math.ceil(wide);tall=Math.ceil(tall)
 return {
  uv:(name,a,b)=>{const r=rows[name];return [(a-r.x[0])*scale/wide,1-(r.top+r.h-(b-r.y[0])*scale)/tall]},
  paint(small=false){
   const k=small?.5:1
   const map=texture(Math.round(wide*k),Math.round(tall*k),c=>{
    for(const r of Object.values(rows)){
     c.setTransform(k,0,0,k,0,0);c.save();c.beginPath();c.rect(0,r.top-3,r.w,r.h+6);c.clip()
     c.transform(scale,0,0,-scale,-r.x[0]*scale,r.top+r.h+r.y[0]*scale);r.draw(c);c.restore()
    }
   });map.colorSpace=T.NoColorSpace;return map
  }
 }
}
export const small=()=>globalThis.localStorage?.getItem('ridgeline.level')==='low'||!!globalThis.matchMedia?.('(pointer:coarse)').matches
export function liveryPaint(map,color,second,accent,black=0x0d0e10){
 const m=new T.MeshPhysicalMaterial({color:0xffffff,map,metalness:.08,roughness:.3,clearcoat:1,clearcoatRoughness:.05})
 const tones={first:{value:new T.Color(color)},second:{value:new T.Color(second)},accent:{value:new T.Color(accent)},dark:{value:new T.Color(black)}}
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,tones)
  shader.fragmentShader='uniform vec3 first,second,accent,dark;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 key=texture2D(map,vMapUv).rgb;
   diffuseColor.rgb=first*key.r+second*key.g+accent*key.b+dark*max(0.,1.-key.r-key.g-key.b);`)
 }
 m.customProgramCacheKey=()=>'livery'
 m.userData.tones=tones;return m
}
export const key={paint:'#ff0000',second:'#00ff00',accent:'#0000ff',black:'#000000'}
// Made-up sponsors, as a race car wears them: [field, ink, shape].
const SPONSORS={'HONEY HUBS':['accent','black','pill'],'TUMBLE TIRES':['black','second','bar'],'SIXPENNY SHOCKS':['second','black','box'],'TRAIL CRISPS':['second','paint','pill'],'OLD KETTLE OIL':['black','accent','box'],'BISCUIT AND BOLT':['second','black','bar']}
// A row of stickers from x to the right, h high, up to `room` wide.
export function stickers(c,x,y,h,names,room=1e3){
 const wide=names.map(n=>n.length*h*.44+h*.9),gap=h*.22,fit=min(1,room/(wide.reduce((a,b)=>a+b+gap,-gap)))
 names.forEach((name,i)=>{
  const [field,ink,shape]=SPONSORS[name],w=wide[i]*fit
  c.fillStyle=key[field];c.beginPath();shape==='pill'?c.roundRect(x,y,w,h,h/2):shape==='box'?c.roundRect(x,y,w,h,h*.12):(c.moveTo(x+h*.3,y+h),c.lineTo(x+w,y+h),c.lineTo(x+w-h*.3,y),c.lineTo(x,y),c.closePath());c.fill()
  if(shape!=='bar'){c.strokeStyle=key[ink];c.lineWidth=h*.06;c.beginPath();c.roundRect(x+h*.1,y+h*.1,w-h*.2,h*.8,shape==='pill'?h*.4:h*.06);c.stroke()}
  word(c,name,x+h*.5,y+h*.25,w-h,h*.5,key[ink],{weight:.19,lean:shape==='bar'?.2:0,curl:.8});x+=w+gap*fit
 })
}
export function area(c,color,points){c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill()}

// ---- The rig ----------------------------------------------------------------------
const Z=new V(0,0,1),A=new V(),B=new V(),D=new V(),X=new V(),Y=new V(),S=new V(),Q=new T.Quaternion(),M=new T.Matrix4(),N=new T.Matrix4()
// kit: {unit, body, wing, wheels:[front,rear], hubs:[front,rear], axles:[front,rear],
// moving:[{part, list(h), fit, from, trim}], livery, antenna, rims}
// h passed to `list`: hub(i,[x,y,z]) is a point carried by a wheel hub, x outward;
// axle(e,[x,y,z]) one on a solid axle, measured from the middle of the wheels.
export function assemble(scene,model,kit){
 const base=model.base??model,m=finishes(),{unit}=kit,p=group(scene),lift=-(base.ride+base.radius)
 const paint=kit.livery(model.color),coat=new T.MeshPhysicalMaterial({color:kit.frame??model.color,metalness:.15,roughness:.34,clearcoat:.7,clearcoatRoughness:.12}),rim=kit.rim.clone(),lamp=new T.MeshBasicMaterial({color:0xff240d}),tint=m.glass.clone()
 const own=new Map([[m.paint,paint],[m.coat,coat],[m.rim,rim],[m.lamp,lamp],[m.glass,tint]])
 const dress=o=>{const c=o.clone();c.traverse(q=>{if(own.has(q.material))q.material=own.get(q.material)});return c}
 const shell=group(p,0,lift,0);shell.scale.setScalar(unit);shell.add(dress(kit.body))
 const wing=kit.wing&&dress(kit.wing);if(wing)shell.add(wing)
 const [ax,ay,az]=kit.antenna.at,whip=rcAntenna(p,ax*unit,lift+ay*unit,az*unit,coat);whip.scale.setScalar(kit.antenna.size??.75)
 const wheels=model.corners.map(([x,z])=>{
  const mount=group(p,x,-base.ride,z),tire=group(mount),end=z>0?1:0,s=sign(x),w=dress(kit.wheels[end])
  w.scale.setScalar(unit);w.rotation.y=s*PI/2;tire.add(w)
  if(kit.hubs?.[end]){const hub=dress(kit.hubs[end]);hub.scale.set(s*unit,unit,unit);if(s<0)hub.traverse(o=>{if(o.isMesh)o.geometry=mirrored(o.geometry)});if(s<0)hub.scale.x=unit;mount.add(hub)}
  return {mount,tire}
 })
 const axles=kit.axles?.map(a=>{if(!a)return null;const o=dress(a);shell.add(o);return o})
 const at=[0,1,2,3].map(()=>({x:0,y:0,z:0,s:1,sin:0,cos:1})),span=[1,1],roll=[0,0]
 const h={at,
  hub(i,[x,y,z]){const o=at[i],u=o.s*x;return [o.x+u*o.cos+z*o.sin,o.y+y,o.z-u*o.sin+z*o.cos]},
  axle(e,[x,y,z]){const a=at[e],b=at[e+2],c=cos(roll[e]),s=sin(roll[e]);return [(a.x+b.x)/2+x*c-y*s,(a.y+b.y)/2+x*s+y*c,(a.z+b.z)/2+z]}
 }
 let ready=false
 const chain=kit.moving.map(row=>{
  const count=row.count??4,meshes=row.part.children.map(o=>{
   const a=new T.InstancedMesh(o.geometry,own.get(o.material)??o.material,count);a.castShadow=a.receiveShadow=true;a.frustumCulled=false;shell.add(a);return a
  })
  return {...row,meshes}
 })
 const rig={p,wheels,lamp,whip,wing,rigid:shell,handwheel:null,
  linkage(){
   if(!ready)return
   wheels.forEach(({mount},i)=>{const o=at[i];o.x=mount.position.x/unit;o.y=(mount.position.y-lift)/unit;o.z=mount.position.z/unit;o.s=sign(o.x);o.sin=sin(mount.rotation.y);o.cos=cos(mount.rotation.y)})
   for(const e of [0,1]){
    const a=at[e],b=at[e+2];roll[e]=atan2(b.y-a.y,b.x-a.x)
    if(axles?.[e]){const o=axles[e];o.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.rotation.z=roll[e];o.scale.x=hypot(b.x-a.x,b.y-a.y)/span[e]}
   }
   for(const {list,fit,from=0,trim=0,least=.05,size=10,meshes} of chain){
    list(h).forEach(([a,b,hint],n)=>{
     A.set(...a);B.set(...b);D.copy(B).sub(A);const L=D.length();D.normalize()
     let k=1
     if(fit==='foot')A.copy(B)
     else if(fit==='span'){A.addScaledVector(D,from);k=max(least,(L-from-trim)/size)}
     // The part's own x runs along the hint, or level with the ground.
     if(hint){X.set(...hint);Y.crossVectors(D,X).normalize();X.crossVectors(Y,D);M.makeBasis(X,Y,D)}
     else M.makeRotationFromQuaternion(Q.setFromUnitVectors(Z,D))
     M.scale(S.set(1,1,k)).setPosition(A)
     for(const o of meshes)o.setMatrixAt(n,M)
    })
    for(const o of meshes)o.instanceMatrix.needsUpdate=true
   }
   kit.pose?.(rig,h)
  },
  fit(next){
   rig.model=next;const k=next.pick,f=k?.finish??0,color=palette[k?.paint??0]??model.color
   paint.userData.tones.first.value.setHex(color);if(kit.frame===undefined)coat.color.setHex(color)
   paint.roughness=[.3,.66,.1][f];paint.clearcoat=[1,.08,1][f];paint.clearcoatRoughness=[.05,.5,.02][f];glint(paint,k)
   if(k?.wheel){rim.color.setHex([0,0x33363a,0xb99357,0xf0f4f5][k.wheel]);rim.metalness=.75;rim.roughness=.28}
   else{rim.color.copy(kit.rim.color);rim.metalness=kit.rim.metalness;rim.roughness=kit.rim.roughness}
   tint.color.setHex([0x11161a,0x060607,0x1f6ea6][k?.glass??0])
   wheels.forEach(({mount,tire},i)=>{const [x,z]=next.corners[i];mount.position.x=x;mount.position.z=z;tire.scale.set(next.width/base.width,next.radius/base.radius,next.radius/base.radius)})
   rig.linkage()
  }}
 for(const e of [0,1])span[e]=(model.corners[e+2][0]-model.corners[e][0])/unit
 span[0]=base.track/unit;span[1]=(base.rearTrack??base.track)/unit
 ready=true;rig.fit(model);return rig
}
const mirrors=new WeakMap()
function mirrored(g){
 if(!mirrors.has(g)){const c=g.index?g.toNonIndexed():g.clone();c.applyMatrix4(N.makeScale(-1,1,1));flip(c);mirrors.set(g,c)}
 return mirrors.get(g)
}
