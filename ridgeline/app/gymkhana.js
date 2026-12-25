import * as T from 'three'
import {rallyInch as inch,gymkhana as spec} from './models.js'
import {palette} from './tuning.js'
import {mat,group,mesh,box,disc,ring,bake,tube,texture,rcAntenna,lensGlass} from './vehicle.js'
import {spot,wrap,word,stars,sti,pill,hoonigan,ink} from './livery.js'
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign}=Math
// Travis Pastrana's 2020 Gymkhana Subaru WRX STI, drawn in inches from photos:
// 104.3 in wheelbase, y = 0 on the ground at ride height, z = 0 midway between
// the axles, nose toward -z and the driver's left at -x.
const HUB=12.5,AXLE=52.15
export const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
// Smooth curve through [t, value] pairs.
export function curve(points){
 return t=>{
  let i=0
  while(i<points.length-2&&t>points[i+1][0])i++
  const at=k=>points[min(points.length-1,max(0,k))]
  const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],h=c[0]-b[0],u=min(1,max(0,(t-b[0])/h))
  const m=(c[1]-a[1])/(c[0]-a[0])*h,n=(d[1]-b[1])/(d[0]-b[0])*h
  return (2*u**3-3*u*u+1)*b[1]+(u**3-2*u*u+u)*m+(3*u*u-2*u**3)*c[1]+(u**3-u*u)*n
 }
}
// Signed distance to a polygon, positive inside.
export function within(poly,x,y){
 let d=1e9,inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [ax,ay]=poly[i],[bx,by]=poly[j],ex=bx-ax,ey=by-ay,wx=x-ax,wy=y-ay
  const t=min(1,max(0,(wx*ex+wy*ey)/(ex*ex+ey*ey)));d=min(d,hypot(wx-ex*t,wy-ey*t))
  if(ay>y!==by>y&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside
 }
 return inside?d:-d
}
// --- Outline of the body seen from above, from the nose round to the tail.
const plan=new T.CatmullRomCurve3([[0,-90.3],[10,-89.4],[19,-86.6],[26,-82.4],[31,-77],[33.6,-70],[34.6,-58],[34.7,-30],[34.6,0],[34.4,30],[33.8,52],[32.8,66],[31.2,77],[28.6,83.4],[23,87],[13,89.4],[0,90.2]].map(([x,z])=>new T.Vector3(x,0,z)))
const N=900,line=range(0,1,N).map(t=>plan.getPoint(t)),along=[0]
for(let i=1;i<=N;i++)along.push(along[i-1]+line[i].distanceTo(line[i-1]))
const LENGTH=along[N]
function on(s){
 let a=0,b=N;while(b-a>1){const m=a+b>>1;along[m]>s?b=m:a=m}
 const t=min(1,max(0,(s-along[a])/(along[b]-along[a]))),p=line[a],q=line[b],x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t
 const i=min(N-1,max(1,t<.5?a:b)),u=line[i+1].x-line[i-1].x,v=line[i+1].z-line[i-1].z,l=hypot(u,v)
 return [x,z,-v/l*-1,-u/l]
}
// Distance along the outline for a place on the side, or for x across the nose.
const findZ=z=>{let a=0,b=N;while(b-a>1){const m=a+b>>1;line[m].z>z?b=m:a=m}return along[a]+(along[b]-along[a])*(z-line[a].z)/(line[b].z-line[a].z)}
const findX=(x,end)=>{let i=0;while(line[i].x<x)i++;if(end){i=N;while(line[i].x<x)i--}return along[i]}
const MIDDLE=findZ(0)
const height=curve([[0,25.9],[15,26.2],[findX(28),27.4],[findZ(-74),28.7],[findZ(-66),30],[findZ(-57),32.4],[findZ(-47),34.8],[findZ(-37),36.2],[findZ(-28),36.7],[MIDDLE,37.3],[findZ(30),38.4],[findZ(55),39.6],[findZ(75),39.9],[LENGTH,39.7]])
const sideCurve=curve([[0,6.4],[.5,5.1],[1.4,3.9],[3,2.6],[5,1.5],[9,.5],[14,0],[20,0],[26,.4],[32,.8]])
const noseCurve=curve([[0,3.6],[.6,2.5],[1.6,1.8],[4,1],[8,.3],[11,0],[20,0]])
const tailCurve=curve([[0,5],[.4,4.5],[3,3.9],[10,2.7],[16,1],[19,0],[24,0],[34,1]])
const NOSE=[findX(20),findZ(-70)],TAIL=[findZ(74),findX(24,true)]
const flareEnd=[findZ(-33.6),findZ(72)]
const base=s=>s<findZ(-60)?8:s<findZ(62)?4.6:7.4+smooth(findX(30.4,true),findX(28.4,true),s)*9.3
// Outward push of the boxed wheel flares.
function flare(s,z,y){
 if(s<flareEnd[0]&&s>NOSE[0])return smooth(-83,-66,z)*smooth(34.5,30,y)*(3.6+.7*smooth(16,30,y))*smooth(0,30,s)
 if(s>flareEnd[0]&&s<flareEnd[1])return smooth(14,36,z)*smooth(36.5,32,y)*4.6*(1-smooth(60,64,z)*(1-smooth(15,20.5,y)))
 return 0
}
// A point on the body band: s along the outline (negative on the left), y up.
function skin(s,y,lift=0){
 const e=sign(s)||1,q=abs(s),[x,z,nx,nz]=on(q),h=height(q)-y
 const a=1-smooth(...NOSE,q),b=smooth(...TAIL,q)
 let inset=sideCurve(h)*(1-a-b)+noseCurve(h)*a+tailCurve(h)*b
 if(abs(z)<37)inset-=1.6*smooth(8.9,8.1,y)
 const out=lift-inset+flare(q,z,y)
 return [e*(x+nx*out),y,z+nz*out]
}
// skin() for places given as z on the left or right flank.
const side=(e,z,y,lift)=>skin(e*findZ(z),y,lift)
// --- Meshing. A grid of points is cut along field(…)=0 without jagged edges.
export function facet(at,rows,cols,{keep,uv,turn=false}){
 const xyz=[],nor=[],tex=[],index=[],cell=new Map(),p=rows.map(a=>cols.map(b=>at(a,b)))
 const f=keep?rows.map((a,i)=>cols.map((b,j)=>keep(a,b,p[i][j]))):null
 const u=new T.Vector3(),v=new T.Vector3(),d=.02
 const put=(a,b)=>{
  const o=at(a,b);u.set(...at(a+d,b)).sub(v.set(...at(a-d,b)));const w=new T.Vector3(...at(a,b+d*.05)).sub(v.set(...at(a,b-d*.05)))
  u.cross(w).normalize();if(!turn)u.negate();if(!u.lengthSq())u.set(0,1,0)
  xyz.push(...o);nor.push(u.x,u.y,u.z);tex.push(...(uv?uv(a,b,o):[0,0]));return xyz.length/3-1
 }
 const get=(key,a,b)=>{if(!cell.has(key))cell.set(key,put(a,b));return cell.get(key)}
 for(let i=1;i<rows.length;i++)for(let j=1;j<cols.length;j++){
  const c=[[i-1,j-1],[i-1,j],[i,j],[i,j-1]],loop=[]
  c.forEach(([m,n],k)=>{
   const [r,t]=c[(k+1)%4],g=f?f[m][n]:1,h=f?f[r][t]:1
   if(g>0)loop.push(get(m+':'+n,rows[m],cols[n]))
   if(g>0!==h>0){const w=g/(g-h),flip=m*1e4+n>r*1e4+t;loop.push(get(flip?r+':'+t+'|'+m+':'+n:m+':'+n+'|'+r+':'+t,rows[m]+(rows[r]-rows[m])*w,cols[n]+(cols[t]-cols[n])*w))}
  })
  for(let k=2;k<loop.length;k++)turn?index.push(loop[0],loop[k],loop[k-1]):index.push(loop[0],loop[k-1],loop[k])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 g.setIndex(index);return g
}
// A smooth two-sided sheet through rows of points.
export function sheet(p,m,rows,crisp=false){
 const n=rows[0].length,xyz=rows.flat(2),uv=[],index=[]
 rows.forEach((row,i)=>row.forEach((_,j)=>{uv.push(j/(n-1),i/(rows.length-1));const k=i*n+j;if(i&&j)index.push(k-n-1,k-n,k,k-n-1,k,k-1)}))
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
 if(crisp)g=g.toNonIndexed()
 g.computeVertexNormals();return mesh(p,g,m)
}
// A flat plate of even thickness through 3D corner points.
function plate(p,m,corners,thick=.35){
 const v=corners.map(c=>new T.Vector3(...c)),mid=v.reduce((a,b)=>a.add(b),new T.Vector3()).divideScalar(v.length)
 const n=new T.Vector3();v.forEach((a,i)=>n.add(a.clone().sub(mid).cross(v[(i+1)%v.length].clone().sub(mid))));n.normalize().multiplyScalar(thick/2)
 const xyz=[],tri=(...q)=>q.forEach(a=>xyz.push(a.x,a.y,a.z)),up=v.map(a=>a.clone().add(n)),dn=v.map(a=>a.clone().sub(n)),mu=mid.clone().add(n),md=mid.clone().sub(n)
 v.forEach((_,i)=>{const j=(i+1)%v.length;tri(mu,up[i],up[j]);tri(md,dn[j],dn[i]);tri(up[i],dn[i],up[j]);tri(up[j],dn[i],dn[j])})
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(xyz.map(()=>0).slice(0,xyz.length/3*2),2));g.computeVertexNormals()
 return mesh(p,g,m)
}
const dense=(poly,step=1.2)=>poly.flatMap((a,i)=>{const b=poly[(i+1)%poly.length],n=max(1,Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/step));return range(0,n-1,max(1,n-1)).slice(0,n).map(k=>mix(a,b,k/n))})
// Walls and floor behind an opening in a surface.
function pocket(p,at,poly,depth,wall,floor,{shrink=.94,lip,r=.3}={}){
 const loop=dense(poly),c=loop.reduce((a,b)=>[a[0]+b[0]/loop.length,a[1]+b[1]/loop.length],[0,0]);loop.push(loop[0])
 const inner=loop.map(q=>mix(c,q,shrink))
 sheet(p,wall,[loop.map(q=>at(...q,.02)),inner.map(q=>at(...q,-depth))])
 const bed=sheet(p,floor,[0,.25,.5,.75,1].map(t=>inner.map(q=>at(...mix(c,q,t),-depth)))),plane=bed.geometry.attributes.uv
 ;[0,.25,.5,.75,1].forEach((t,i)=>inner.forEach((q,j)=>{const [u,v]=mix(c,q,t);plane.setXY(i*inner.length+j,u/22+5,v/5.5+5)}))
 if(lip)rope(p,lip,r,loop.map(q=>at(...q,.04)))
}
// Straight-sided tube that keeps the corners of a loop.
export function rope(p,m,r,points,sides=8){
 const path=new T.CurvePath();for(let i=1;i<points.length;i++)if(hypot(...points[i].map((v,k)=>v-points[i-1][k]))>1e-6)path.add(new T.LineCurve3(new T.Vector3(...points[i-1]),new T.Vector3(...points[i])))
 return mesh(p,new T.TubeGeometry(path,points.length*2,r,sides,false),m)
}
const GRILLE=[[-12,24.5],[12,24.5],[15.3,22.4],[12.6,18.3],[-12.6,18.3],[-15.3,22.4]]
const INTAKE=[[-16,15.7],[16,15.7],[18.6,8.3],[-18.6,8.3]]
const across=x=>sign(x)*findX(abs(x))
const mapX=poly=>poly.map(([x,y])=>[across(x),y])
const grille=mapX(GRILLE),intake=mapX(INTAKE),fog=[[findX(20.4),16.4],[findX(29.5),16.6],[findZ(-78.2),15.8],[findZ(-78.2),9.2],[findX(24.6),8.8],[findX(22.6),11.6]]
const DUCT=[[34.6,32.6],[31,36],[16,33],[24.4,23.2]]
const arch=(z,y)=>{const f=abs(z+AXLE)<abs(z-AXLE),c=f?-AXLE:AXLE;return (hypot(abs((z-c)/(f?15.4:15)),max(0,y-10)/(f?19.6:20.3))-1)*15}
const range2=(...parts)=>[...new Set(parts.flat())].sort((a,b)=>a-b)
function hull(p,m){
 const stations=range2(range(0,LENGTH,Math.round(LENGTH/1.15)).filter(s=>flareEnd.every(e=>abs(e-s)>.5)),flareEnd.flatMap(e=>[e-.05,e+.05]))
 // Fine rows over the shoulder, even ones below it. t runs from the top edge down.
 const rows=[0,.012,.03,.055,.09,...range(.125,1,27)]
 for(const e of [-1,1]){
  const at=(s,t)=>{const h=height(s),b=base(s);return skin(e*max(.0001,s),h+(b-h)*t)}
  const keep=(s,t,[x,y,z])=>{
   let d=1e3
   if(abs(z)<70&&abs(z)>34)d=min(d,arch(z,y))
   if(s<findZ(-68))for(const hole of [grille,intake,fog])d=min(d,-within(hole,s,y))
   if(z>14&&z<38)d=min(d,-within(DUCT,z,y))
   return d
  }
  const g=facet(at,stations,rows,{keep,turn:e>0,uv:(s,t,o)=>spot(e<0?'left':'right',e*-(s-MIDDLE),o[1])})
  mesh(p,g,m.paint);mesh(p,g.clone(),m.inside)
 }
 // Bonnet and boot lid close the band from its top edge inward.
 for(const front of [true,false]){
  const corner=front?findX(27):findX(25,true),last=front?findZ(-34):findZ(57),edge=s=>skin(s,height(abs(s)))
  const E0=edge(corner),mid=edge(front?1e-4:LENGTH-1e-4)
  const rim=x=>{let a=front?0:corner,b=front?corner:LENGTH;for(let i=0;i<22;i++){const c=(a+b)/2;(edge(c)[0]<x)===front?a=c:b=c}return edge((a+b)/2)}
  const spine=front?curve([[-86.7,25.9],[-84.6,28],[-79,31],[-68,33.6],[-57,35.1],[-46,36.5],[-41,37.1]]):curve([[60,41.8],[70,41.3],[79,40.6],[85.2,39.7]])
  const table=range(0,1,48).map(u=>{const [,y,z]=rim(u*E0[0]);return [u,(z-mid[2])/(E0[2]-mid[2]),(y-mid[1])/((E0[1]-mid[1])||1)]})
  const look=(u,k)=>{const i=min(47,Math.floor(u*48)),t=u*48-i;return table[i][k]+(table[i+1][k]-table[i][k])*t}
  const at=(r,u)=>{
   const a=abs(u),q=min(1,max(0,r)),S=edge(corner+(last-corner)*q),zc=mid[2]+((front?-43:60)-mid[2])*q,k=smooth(0,.22,q)
   const y=spine(zc)+(S[1]-spine(zc))*(look(min(1,a),2)*(1-k)+a**2.8*k)
   return [u*S[0],y+(front?scoop(u*S[0],zc+(S[2]-zc)*look(min(1,a),1)):0),zc+(S[2]-zc)*look(min(1,a),1)]
  }
  const keep=front?(r,u,[x,,z])=>min(-within(SCOOP,x,z),-within(VENT,abs(x),z)):null
  const g=facet(at,range(0,1,front?52:20),range(-1,1,front?72:44),{keep,turn:front,uv:(r,u,[x,,z])=>front?spot('hood',-x,z):spot('deck',x,-z)})
  mesh(p,g,m.paint)
  if(front)hull.bonnet=(x,z,lift=0)=>{
   // Invert the lid by relaxation; good to a hundredth of an inch.
   let r=(z+87)/45,u=x/29;for(let i=0;i<14;i++){const o=at(r,u);r+=(z-o[2])/46;u+=(x-o[0])/30}
   const o=at(r,u);return [o[0],o[1]+lift,o[2]]
  };else hull.boot=(x,z,lift=0)=>{let r=(86-z)/26,u=x/26;for(let i=0;i<14;i++){const o=at(r,u);r-=(z-o[2])/26;u+=(x-o[0])/27}const o=at(r,u);return [o[0],o[1]+lift,o[2]]}
 }
}
// Raised air scoop in the middle of the bonnet, open to the front.
const SCOOP=[[-12.2,-71.8],[12.2,-71.8],[12.9,-69.8],[12,-67],[-12,-67],[-12.9,-69.8]]
const VENT=[[14.6,-66],[23.4,-65],[25,-54.6],[16.6,-56]]
const scoop=(x,z)=>(1.35*smooth(-70.5,-67,z)*(1-smooth(-62,-45,z))-.9*smooth(-84,-73,z)*(1-smooth(-72,-66,z)))*smooth(15.4,12.2,abs(x))
// --- Cabin: windscreen, roof and rear window as one arched shell.
const roof=curve([[-46,36.6],[-40,39.3],[-30,43.9],[-20,48.1],[-11,51.6],[-5,53.2],[3,54.4],[14,55],[26,54.6],[38,53.2],[47,51.2],[55,48.2],[63,44.7],[71,41.2],[77,39.4]])
const belt=z=>height(findZ(max(-46,min(74,z))))-.5
const foot=curve([[-46,27.6],[-30,28.4],[0,28.6],[30,28.3],[55,27.4],[77,25.6]])
const bow=z=>9.4*smooth(8,-22,z)-9*smooth(34,60,z)
function cabin(e,z,c,lift=0){
 const top=roof(z),b=min(belt(z+bow(z)*.9),top-.05),open=min(1,(top-b)/6),drop=2*open*(1-.35*smooth(-6,-20,z)-.3*smooth(44,56,z))
 const g=foot(z),edge=top-drop,run=y=>{const t=(y-b)/15;return g-5.6*t-1*t*t}
 const X=run(edge),r=2.6*open,cap=x=>top-drop*(abs(x)/X)**2.5
 let x,y
 if(c<.5){y=b+(edge-r-b)*c*2;x=run(y)}
 else if(c<.66){
  const t=(c-.5)/.16,A=[run(edge-r),edge-r],B=[X-.1*open,edge+.1],C=[X-r*1.25,cap(X-r*1.25)]
  x=(1-t)**2*A[0]+2*t*(1-t)*B[0]+t*t*C[0];y=(1-t)**2*A[1]+2*t*(1-t)*B[1]+t*t*C[1]
 }else{x=(X-r*1.25)*(1-(c-.66)/.34);y=cap(x)}
 return [e*x,y+lift*(c<.5?.2:1),z+bow(z)*(x/25)**2].map((v,i)=>i===0?v+e*lift*(c<.6?1:.1):v)
}
const WINDOWS=[[[10,38.1],[10.8,51],[0,50.2],[-9,47.6],[-19,43.2],[-28.6,38],[-28.6,37.6]],[[15.6,38.9],[16.4,51.1],[27,50.6],[38,48.2],[47,44.8],[52,41.8],[50.6,40.6]]]
const pillar=z=>{const [x]=cabin(1,z,.66);return x}
const screen=(z,x)=>min(z+43.4,-11.4-z,(pillar(z)-.5-abs(x))*1.4)
const back=(z,x)=>min(z-47.4,70.6-z,(pillar(z)-.6-abs(x))*1.4)
function upper(p,m){
 const rows=range(-45.8,76,96),cols=[...range(0,.5,15),...range(.53,.66,4),...range(.69,1,13)]
 const glazed=(z,c,[x,y,Z])=>c<.55?max(...WINDOWS.map(w=>within(w,Z,y))):max(screen(z,x),back(z,x))
 for(const e of [-1,1]){
  const at=(z,c)=>cabin(e,z,min(1,c)),uv=(z,c,[x,y,Z])=>c<.585?spot(e<0?'glassLeft':'glassRight',e<0?Z:-Z,y):spot('roof',-x,z)
  const shell=facet(at,rows,cols,{keep:(z,c,o)=>-glazed(z,c,o),uv,turn:e<0})
  mesh(p,shell,m.paint);mesh(p,shell.clone(),m.inside)
  mesh(p,facet(at,rows,cols,{keep:glazed,turn:e<0}),m.glass).castShadow=false
  for(const w of WINDOWS)rope(p,m.seal,.24,[...dense(w,2),w[0]].map(([z,y])=>wall(e,z,y,.05)))
  // Rivets around the polycarbonate panes.
  for(const w of WINDOWS)for(const [z,y] of dense(w,7)){const c=w.reduce((a,b)=>[a[0]+b[0]/w.length,a[1]+b[1]/w.length],[0,0]),q=mix([z,y],c,.05),d=disc(p,m.black,...wall(e,...q,.12),.24,.2,6);d.rotation.set(0,0,PI/2)}
 }
}
// A place on the side glass, given as z and y.
function wall(e,z,y,lift=0){
 let a=z,c=.25
 for(let i=0;i<16;i++){const o=cabin(e,a,c);a+=z-o[2];c=min(.6,max(0,c+(y-o[1])/32))}
 return cabin(e,a,c,lift)
}
// Flat art mapped over a patch of a curved surface.
export function decal(p,at,w,h,draw,{px=60,n=16,k=6,solid=false,m}={}){
 const map=texture(Math.round(w*px),Math.round(h*px),(c,W,H)=>{c.setTransform(W/w,0,0,-H/h,0,H);draw(c)})
 const s=mat(0xffffff,.05,.4,{map,...m,...(solid?{}:{transparent:true,depthWrite:false}),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide})
 const o=sheet(p,s,range(0,h,k).map(y=>range(0,w,n).map(x=>at(x,y))));o.castShadow=false
 return o
}
let kit
function materials(){
 return kit??={
  carbon:mat(0x17181b,.25,.42,{side:T.DoubleSide}),black:mat(0x0e0f11,.1,.5,{side:T.DoubleSide}),dark:mat(0x060607,0,.9,{side:T.DoubleSide}),seal:mat(0x101012,0,.7),
  steel:mat(0xa9afb4,.9,.28),cage:mat(0x5b6066,.35,.45),rubber:mat(0x151517,0,.74),tread:mat(0x1c1c1e,0,.9),lime:mat(0xdcf500,.02,.42,{side:T.DoubleSide}),
  titan:mat(0xb39a7c,.95,.24,{side:T.DoubleSide}),heat:mat(0x5a5f96,.95,.26,{side:T.DoubleSide}),cloth:mat(0x141417,0,.85),glow:mat(0xf2f4f6,.1,.25,{emissive:0x44403c,side:T.DoubleSide}),
  skirt:mat(0x1d1f27,.05,.6,{side:T.DoubleSide}),brake:mat(0x6d7174,.8,.4),inside:mat(0x0b0b0d,0,.9,{side:T.BackSide}),
  // Stand-ins, swapped for each car's own material.
  paint:mat(0xffffff),lamp:mat(0xff0000),rim:mat(0xdcf500,.05,.38),glass:lensGlass.clone(),
  mesh:mat(0xffffff,.3,.7,{side:T.DoubleSide,map:texture(1024,256,(c,w,h)=>{
   c.fillStyle='#050506';c.fillRect(0,0,w,h);c.fillStyle='#2c2d31'
   for(let x=0;x<w;x+=10)c.fillRect(x,0,3,h)
   for(let y=0;y<h;y+=10)c.fillRect(0,y,w,3)
  })})
 }
}
// 18 in Method rally wheel with ten windows and a black wedge, on Yokohamas.
function rallyWheel(m){
 const w=new T.Group(),lathe=(material,points)=>{mesh(w,new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),64),material).rotation.x=PI/2}
 lathe(m.rubber,[[9.3,-4.5],[9.8,-4.8],[10.8,-4.85],[11.9,-4.6],[12.35,-4.1],[12.5,-3.3],[12.5,3.3],[12.35,4.1],[11.9,4.6],[10.8,4.85],[9.8,4.8],[9.3,4.5]])
 for(const x of [-2.6,-.9,.9,2.6])ring(w,m.dark,0,0,x,12.48,.1,64)
 for(let i=0;i<40;i++)for(const s of [-1,1]){const lug=group(w);lug.rotation.z=(i+(s>0?.5:0))*PI/20;box(lug,m.dark,0,12.46,s*3.4,.16,.12,1.9).rotation.y=s*.5}
 const words=mesh(w,new T.RingGeometry(9.7,12.1,72),mat(0xffffff,0,.8,{transparent:true,depthWrite:false,map:texture(1024,1024,c=>{
  c.setTransform(512/12.1,0,0,-512/12.1,512,512)
  const text='YOKOHAMA'
  for(let i=0;i<text.length;i++){c.save();c.rotate(-(i-3.5)*.215);word(c,text[i],-.98,10.05,1.96,1.6,'#f1efe9',{weight:.19});c.restore()}
  c.save();c.rotate(1.06);c.strokeStyle='#f1efe9';c.lineWidth=.17;for(let i=0;i<5;i++){c.beginPath();c.moveTo(-.9,11.6-i*.3);c.lineTo(.15,11.2-i*.3);c.lineTo(.7-i*.1,11.6);c.stroke()}c.restore()
  for(let i=0;i<11;i++){
   c.save();c.rotate(PI-1.15+i*.23);c.translate(0,10.9);c.fillStyle='#f1efe9';c.beginPath()
   const r=i%2?.42:.68;for(let k=0;k<10;k++)c.lineTo((k%2?.42:1)*r*sin(k*PI/5),(k%2?.42:1)*r*cos(k*PI/5));c.fill();c.restore()
  }
 })}),0,0,4.9);words.castShadow=false
 // Barrel, brake disc and caliper behind the windows.
 lathe(m.black,[[9.35,-4.4],[8.7,-3.6],[8.5,3.2],[9,3.9]]);lathe(m.dark,[[8.6,-1.2],[0,-1.2]])
 disc(w,m.brake,0,0,.6,6.9,.8,40);for(let i=0;i<16;i++){const a=i*PI/8;disc(w,m.dark,5.9*cos(a),5.9*sin(a),1.02,.2,.06,8)}
 lathe(m.rim,[[9,3.6],[9.45,4.35],[9.5,4.75],[9.3,4.95],[9.05,4.85],[8.95,4.3]])
 // A dished face with ten windows. One wedge is painted black.
 const dish=q=>4.35-.75*(1-smooth(5.9,8.8,q))
 const face=(a,q)=>[q*cos(a),q*sin(a),dish(q)],pane=[[-1.4,8.35],[0,8.55],[1.4,8.35],[1.62,8],[.78,6.25],[0,5.95],[-.78,6.25],[-1.62,8]]
 const gapAt=(a,q)=>{const t=((a%(PI/5))+PI/5)%(PI/5)-PI/10;return within(pane,q*sin(t),q*cos(t))}
 for(const [from,to,o] of [[PI*.785,PI*1.215,m.black],[-PI*.785,PI*.785,m.rim]])mesh(w,facet(face,range(from,to,Math.round((to-from)*34)),range(2.1,9.12,18),{keep:(a,q)=>-gapAt(a,q),turn:false}),o)
 for(let i=0;i<10;i++){
  const c=(i+.5)*PI/5,o=abs(c-PI)<.68?m.black:m.rim,edge=dense([...pane,],.5);edge.push(edge[0])
  sheet(w,o===m.rim?m.lime2??=mat(0xb9ce00,.05,.45,{side:T.DoubleSide}):m.black,[0,1.3].map(d=>edge.map(([x,y])=>{const q=hypot(x,y),a=c-Math.atan2(x,y);return [q*cos(a),q*sin(a),dish(q)-d]})))
 }
 mesh(w,new T.LatheGeometry([[2.05,3.72],[3.95,3.76],[4.15,3.6],[4.2,3.2]].map(v=>new T.Vector2(...v)),48),m.rim).rotation.x=PI/2
 for(let i=0;i<5;i++){const a=i*2*PI/5+PI/2;disc(w,m.dark,3.1*cos(a),3.1*sin(a),3.76,.6,.1,16);disc(w,m.steel,3.1*cos(a),3.1*sin(a),4.1,.34,1,6)}
 disc(w,m.black,0,0,3.4,1.95,.9,28);disc(w,m.steel,0,0,3.9,.8,.3,6);ring(w,m.dark,0,0,3.82,1.6,.22,28)
 const maker=mesh(w,new T.RingGeometry(4.5,5.6,60),mat(0xffffff,0,.6,{transparent:true,depthWrite:false,map:texture(512,512,c=>{
  c.setTransform(256/5.6,0,0,-256/5.6,256,256)
  for(const t of [0,PI])for(let i=0;i<6;i++){c.save();c.rotate(t-(i-2.5)*.19);word(c,'METHOD'[i],-.4,4.62,.8,.72,'#111',{weight:.24});c.restore()}
 })}),0,0,3.72);maker.castShadow=false
 return bake(w)
}
// Head and tail lamps: rows between a lower and an upper edge on the body.
function lens(p,m,low,high,n=26,puff=.35){
 return sheet(p,m,range(0,1,8).map(t=>range(0,1,n).map(u=>{const s=low[0][0]+(low.at(-1)[0]-low[0][0])*u;return skin(s,curve(low)(s)*(1-t)+curve(high)(s)*t,.12+puff*sqrt(max(0,sin(PI*t)*sin(PI*min(1,max(0,u))))))})))
}
function lamps(p,m){
 for(const e of [-1,1]){
  const f=(x,z)=>x!=null?findX(x):findZ(z),flipS=l=>l.map(([s,y])=>[e*s,y])
  const low=[[f(18.4),21.7],[f(22),21.3],[f(27),21.9],[f(null,-79),22.9],[f(null,-74),24.1],[f(null,-68.6),28.2]],high=[[f(18.4),23.4],[f(22),25.4],[f(27),27],[f(null,-79),27.9],[f(null,-74),28.7],[f(null,-68.6),29]]
  const order=l=>e>0?flipS(l):flipS(l).reverse(),W=low.at(-1)[0]-low[0][0]
  const map=texture(1024,320,c=>{
   // Drawn from the inner tip (0) to the outer corner (1), y up.
   c.setTransform(1024,0,0,-320,0,320);if(e<0){c.translate(1,0);c.scale(-1,1)}
   // Yellow film over a dark housing: reflector, projector, amber corner.
   c.fillStyle='#1b1905';c.fillRect(0,0,1,1);c.scale(1,1024/320);const H=.3125
   const box=(x,y,w,h,...k)=>{const g=c.createLinearGradient(0,y+h,0,y);k.forEach((v,i)=>g.addColorStop(i/(k.length-1),v));c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,.02);c.fill()}
   box(.02,.02,.3,H-.04,'#d8c90f','#7a6e07','#c6b70c')
   let n=7;const rand=()=>(n=n*48271%2147483647)/2147483647
   for(let i=0;i<150;i++){c.fillStyle=['#fff36c','#3a3404','#a89a0a','#5c5205'][i%4];c.globalAlpha=.75;const x=.03+rand()*.26,y=.03+rand()*.24;c.beginPath();c.moveTo(x,y);c.lineTo(x+.012+rand()*.012,y+rand()*.03);c.lineTo(x+rand()*.012,y+.025+rand()*.02);c.fill()}
   c.globalAlpha=1;box(.35,.02,.43,H-.04,'#e9da12','#8d8008','#d2c20d','#746905')
   c.strokeStyle='#3f3904';c.lineWidth=.004;for(let i=0;i<9;i++){c.beginPath();c.moveTo(.36+i*.017,.03);c.lineTo(.36+i*.017,H-.03);c.stroke()}
   // Smoked lens of the projector inside a bright bezel.
   for(const [r,k] of [[.112,'#8f8309'],[.106,'#efe12e'],[.099,'#857909']]){c.fillStyle=k;c.beginPath();c.arc(.625,.155,r,0,2*PI);c.fill()}
   const ball=c.createRadialGradient(.6,.19,.005,.625,.155,.085);ball.addColorStop(0,'#fffbc8');ball.addColorStop(.2,'#d2c41a');ball.addColorStop(.75,'#6d6207');ball.addColorStop(1,'#d8ca20');c.fillStyle=ball;c.beginPath();c.arc(.625,.155,.088,0,2*PI);c.fill();c.fillStyle='#2f2a04';c.beginPath();c.arc(.625,.155,.088,PI*1.08,PI*1.92);c.fill()
   c.strokeStyle='#fff47a';c.lineWidth=.011;c.beginPath();c.moveTo(.37,H-.035);c.lineTo(.75,H-.04);c.quadraticCurveTo(.775,H-.05,.77,.05);c.lineTo(.68,.03);c.stroke()
   box(.8,.01,.2,H-.02,'#ffab2a','#d96a04','#f08c14');c.fillStyle='#fdc063';for(let i=0;i<8;i++)c.fillRect(.82,.03+i*.034,.15,.008)
   c.strokeStyle='#0a0a0b';c.lineWidth=.022;c.strokeRect(0,0,1,H);c.fillStyle='#0a0a0b';c.fillRect(.782,0,.014,H)
  })
  lens(p,new T.MeshPhysicalMaterial({map,roughness:.12,metalness:.1,clearcoat:1,clearcoatRoughness:.03,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.18,side:T.DoubleSide}),order(low),order(high))
  rope(p,m.black,.34,[...low,...high.slice().reverse(),low[0]].map(([s,y])=>skin(e*s,y,.1)))
  // Tail lamps wrap round the corner with a white C and a lit edge.
  const a=findZ(71.6),b=findZ(78),c=findX(27,true),d=findX(20,true)
  const tl=[[a,33],[b,30],[c,29.6],[d,29.3]],th=[[a,34.2],[b,37.2],[c,37.2],[d,36.2]]
  const red=texture(1024,384,k=>{
   k.setTransform(1024,0,0,-384,0,384);if(e<0){k.translate(1,0);k.scale(-1,1)}
   k.fillStyle='#c4101c';k.fillRect(0,0,1,1);k.fillStyle='#e8232c';for(let i=0;i<30;i++)k.fillRect(0,i/30,1,.014)
   k.fillStyle='#7d0710';k.fillRect(.06,.6,.3,.1);k.fillRect(.06,.4,.3,.05)
   k.fillStyle='#e9edf0';k.beginPath();k.moveTo(.6,.82);k.lineTo(.95,.8);k.lineTo(.985,.1);k.lineTo(.86,.1);k.quadraticCurveTo(.84,.5,.74,.52);k.lineTo(.62,.54);k.closePath();k.fill()
   k.fillStyle='#aab2b8';for(let i=0;i<14;i++)k.fillRect(.6,.12+i*.052,.4,.01)
   k.fillStyle='#c4101c';k.fillRect(.55,.0,.3,.1)
  })
  lens(p,new T.MeshPhysicalMaterial({map:red,roughness:.14,clearcoat:1,clearcoatRoughness:.03,emissive:0xffffff,emissiveMap:red,emissiveIntensity:.14,side:T.DoubleSide}),order(tl),order(th),30)
  rope(p,m.black,.2,[...tl,...th.slice().reverse(),tl[0]].map(([s,y])=>skin(e*s,y,.06)))
  tube(p,m.lamp,.13,range(0,1,8).map(t=>skin(e*(c-2+(d-c+.6)*t),35.6-.5*t,.5)))
 }
}
function front(p,m){
 pocket(p,skin,grille,2.6,m.black,m.mesh,{lip:m.carbon,r:.72})
 pocket(p,skin,intake,3.2,m.black,m.mesh,{shrink:.93,lip:m.carbon,r:.4})
 // Crossbar and badge, then the red outline behind the lower mesh.
 for(const e of [-1,1]){sheet(p,m.carbon,[[1.05,-.6],[.7,.5],[-.3,.5],[-.7,-.6]].map(([y,l])=>range(1,15,10).map(x=>skin(e*findX(x),22.3+y*(1-x/40),l))));box(p,m.black,e*1.1,19.6,-88.5,.12,2.4,.6)}
 const badge=group(p,0,21.9,-90.4);badge.rotation.set(-.1,PI,0)
 const oval=(r,o,z)=>{const d=disc(badge,o,0,0,z,1,.5,40);d.scale.set(r*1.0,1,r*.56);return d};oval(3,m.black,-.1)
 decal(badge,(x,y)=>[x-2.9,y-1.65,.2],5.8,3.3,c=>stars(c,2.9,1.65,2.88,1.62,.09),{px:80,n:2,k:2})
 decal(p,(x,y)=>skin(across(7.5-x),y+9.2,-2.9),15,5.4,c=>{sti(c,.2,.2,14.4,5,'#b01d36',.25);c.globalCompositeOperation='destination-out';word(c,'STI',.55,.55,13.7,4.3,'#000',{weight:.13,lean:.42,space:1.35,curl:.9});for(let i=0;i<60;i++)c.fillRect(i*.25,0,.07,6);for(let i=0;i<24;i++)c.fillRect(0,i*.25,15,.07)},{px:50})
 decal(p,(x,y)=>skin(across(5.8-x),y+16.5,.1),11.6,1.1,c=>{c.scale(1,-1);c.fillStyle='#f3f2ee';c.font='800 1.18px Arial,Helvetica,sans-serif';c.textAlign='center';c.fillText('Vermont SportsCar',5.8,-.22,11.4)},{px:80})
 for(const e of [-1,1]){
  const at=(s,y,l)=>skin(e*s,y,l)
  pocket(p,at,fog,2.4,m.black,m.dark,{shrink:.9})
  for(const [s0,s1,y0,y1] of [[.12,.62,.55,.93],[.67,.92,.5,.9],[.36,.86,.07,.42]])sheet(p,m.seal,[y0,y1].map(y=>range(s0,s1,5).map(u=>at(fog[0][0]+(fog[2][0]-fog[0][0])*u,8.8+7.6*y,-1.9))))
  // Three canards climb round the corner of the bumper.
  const fin=(s0,s1,y,reach,lip,o=m.carbon)=>{
   const pts=range(0,1,18),wide=t=>reach*sin(PI*min(1,.08+t*.62))**.8*(t<.06?.3+t*11:1)
   sheet(p,o,[-.3,0,.35,.7,1].map(k=>pts.map(t=>at(s0+(s1-s0)*t,y(t)+max(0,k)*lip*t**1.1*(1.25-t*.35),k<0?-.3:wide(t)*k))))
  }
  fin(findX(19.4),findZ(-62.5),t=>16.7+.4*t+4.9*t**2.6,4.6,2.6);fin(findX(23),findZ(-66),t=>11.6+.6*t+4*t**2.4,3.6,1.9);fin(findX(27),findZ(-65.5),t=>8.4+3.6*t**2.2,1,.4)
 }
 // Splitter shelf with the striped edge, and the rub skirt bolted to its front.
 const edge=[[-37.4,-66.5],[-37.4,-77],[-34.4,-84],[-27,-88.6],[-14,-91],[0,-91.7],[14,-91],[27,-88.6],[34.4,-84],[37.4,-77],[37.4,-66.5]]
 const stripes=mat(0xffffff,.05,.5,{side:T.DoubleSide,map:texture(2048,64,(c,w,h)=>{c.fillStyle='#15151c';c.fillRect(0,0,w,h);c.fillStyle='#4a4657';for(let i=-1;i<56;i++){c.beginPath();c.moveTo(i*37,0);c.lineTo(i*37+18,0);c.lineTo(i*37+10,h);c.lineTo(i*37-8,h);c.fill()}})})
 const bend=new T.CatmullRomCurve3(edge.map(([x,z])=>new T.Vector3(x*.985,0,z))),lap=range(0,1,60).map(t=>{const v=bend.getPoint(t);return [v.x,v.z]})
 sheet(p,m.carbon,[lap.map(([x])=>[x*.8,7.7,-66]),lap.map(([x,z])=>[x,7.7,z])],true)
 sheet(p,stripes,[lap.map(([x,z])=>[x*.93,8.3,z*.955]),lap.map(([x,z])=>[x,7.7,z])],true)
 sheet(p,m.skirt,[lap.map(([x,z])=>[x,7.75,z]),lap.map(([x,z])=>[x*1.004,3.3,z-.35])],true)
 sheet(p,m.dark,[lap.map(([x,z])=>[x*1.004,3.3,z-.35]),lap.map(([x,z])=>[x*.985,3.5,z+.4]),lap.map(([x,z])=>[x*.985,7.6,z+.4])],true)
 for(let i=2;i<lap.length-2;i+=3){const [x,z]=lap[i],b=mesh(p,new T.SphereGeometry(.24,8,6),m.steel,x,7,z-.12);b.castShadow=false}
}
function bonnet(p,m){
 const at=hull.bonnet
 // Scoop throat with its mesh strip and polished intake pipe.
 const over=(x,z,l=0)=>at(x,z,l)
 pocket(p,(x,z,l)=>{const o=over(x,z);return [o[0],o[1]+(l<-1?l:0),o[2]+(l<-1?1.5:0)]},SCOOP,4.6,m.black,m.dark,{shrink:.97})
 sheet(p,m.mesh,[[-71.4,-.2],[-71,-2.2]].map(([z,l])=>range(-12,12,12).map(x=>over(x,z,l))))
 rope(p,m.carbon,.38,range(-12.4,12.4,20).map(x=>over(x,-66.9,0)));tube(p,m.steel,1.2,[[-4,29.4,-71],[-1,31.4,-68.6],[1,32,-66]])
 for(const e of [-1,1])rope(p,m.seal,.09,[[12.7,-72.4],[13.2,-76],[12.6,-79.4],[0,-79.9]].map(([x,z])=>over(e*x,z,-.02)))
 for(const e of [-1,1]){
  const poly=VENT.map(([x,z])=>[e*x,z])
  pocket(p,(x,z,l)=>over(x,z,l),poly,4,m.black,m.dark,{shrink:.96,lip:m.carbon,r:.42})
  // Raised rear lips around the vents.
  sheet(p,m.carbon,[[0,0],[1.5,-.9]].map(([l,b])=>range(0,1,6).map(t=>{const [x,z]=mix(poly[0],poly[3],t);return over(x,z+b,l*(.35+.65*t))})));sheet(p,m.carbon,[[0,0],[1.5,1]].map(([l,b])=>range(0,1,8).map(t=>{const [x,z]=mix(poly[3],poly[2],t);return over(x,z+b,l)})))
  // Bonnet pins, small cowl vents and the shut line.
  for(const [x,z] of [[20,-75],[26,-45.5]]){const [X,Y,Z]=over(e*x,z,.15),q=group(p,X,Y,Z);q.rotation.x=-.2;ring(q,m.steel,0,0,0,.75,.14,18).rotation.x=PI/2;box(q,m.steel,0,.2,.5,.35,.3,1.7,.1);disc(q,m.red??=mat(0xd01f3c,.3,.4),0,.32,-.3,.24,.3,10).rotation.x=0}
  box(p,m.black,...over(e*18,-46.4,.35),5,.7,1.7,.2)
  rope(p,m.seal,.1,range(-81,-38,18).map(z=>over(e*(26.6+.5*smooth(-80,-50,z)),z,-.02)))
 }
 rope(p,m.seal,.1,range(-26.4,26.4,30).map(x=>over(x,-81.2+.008*x*x,-.02)))
 // Twin heat-tinted exhausts leave through the right-hand vent.
 for(const [x,z,r,l] of [[17.6,-60.6,1.95,6.6],[20.8,-61.6,1.35,5]]){
  const g=new T.CylinderGeometry(r,r,l,28,6,true),v=g.attributes.position
  for(let i=0;i<v.count;i++)if(v.getY(i)>l/2-.01)v.setY(i,v.getY(i)+v.getZ(i)*.75+r*.2)
  g.computeVertexNormals()
  const pipe=mesh(p,g,m.titan,x,33.2,z);pipe.rotation.set(.62,0,-.1)
  const hot=mesh(p,new T.CylinderGeometry(r*1.012,r*1.012,1.6,28,1,true),m.heat,x,32.4,z-.6);hot.rotation.copy(pipe.rotation)
  const core=disc(p,m.dark,x,33,z,r*.95,.2,20);core.rotation.set(.62,0,-.1)
 }
 // Single wiper parked on the screen.
 tube(p,m.black,.22,[[-9,37.6,-46.6],[2,38,-46],[12,37.8,-45]]);tube(p,m.black,.3,[[4,38.2,-45.6],[16,37.9,-43.6]])
}
function flanks(p,m){
 for(const e of [-1,1]){
  const seam=(points,r=.13)=>rope(p,m.seal,r,points.map(([z,y])=>side(e,z,y,0)))
  seam(range(36,8.6,16).map(y=>[-30.6+.5*sin((y-8)/9),y]));seam(range(36.8,8.6,16).map(y=>[12.6+.7*sin((y-8)/10),y]))
  seam([...range(39,33,4).map(y=>[52-.2*(39-y),y]),...range(33,16,8).map(y=>[46-(33-y)*.85,y]),[29,9]]);seam(range(-30,28,18).map(z=>[z,8.8]))
  pocket(p,(z,y,l)=>side(e,z,y,l),DUCT,3.6,m.dark,m.dark,{shrink:.96,lip:m.black,r:.26})
  // Pull handles over their recesses.
  for(const [z,y] of [[5,31.2],[42.6,33]]){tube(p,m.paint2,.5,[side(e,z-4,y,.1),side(e,z-3,y,.6),side(e,z+3,y,.6),side(e,z+4,y,.1)]);const cup=mesh(p,new T.SphereGeometry(1,16,10),m.black,...side(e,z,y,-.05));cup.scale.set(.25,1.2,2)}
  // Rolled arch lips. The dark liner keeps daylight out of the wheel wells.
  for(const c of [-AXLE,AXLE]){
   const f=c<0,A=f?15.4:15,B=f?19.6:20.3
   const loop=[...range(6,10,2).map(y=>[c-A,y]),...range(PI,0,30).slice(1,-1).map(a=>[c+A*cos(a),10+B*sin(a)]),...range(10,6,2).map(y=>[c+A,y])]
   rope(p,m.black,.28,loop.map(([z,y])=>side(e,z,max(y,f&&z<c?8.1:5),-.12)))
   const well=mesh(p,new T.CylinderGeometry(1,1,17,30,1,true,0,PI),m.liner??=mat(0x070708,0,.95,{side:T.DoubleSide}),e*27.5,10,c);well.scale.set(B+.4,1,A+.3);well.rotation.z=PI/2
   box(p,m.liner,e*19.2,18,c,.4,24,2*A)
   // Coil-over behind each wheel.
   for(let i=0;i<7;i++){const k=ring(p,m.steel,e*23,17+i*1.5,c+2.5,1.5,.24,16);k.rotation.x=PI/2}
   disc(p,m.brake,e*23,22,c+2.5,.8,12,12).rotation.x=0
  }
  // Ducts at the back of both flares.
  for(const [z,x0,x1,y0,y1] of [[-33.35,33.6,37.3,15,30.5],[72.3,32.4,36,20,32.6]]){
   sheet(p,m.dark,[y0,y1].map(y=>[[e*x0,y,z],[e*(x1+.4),y,z]]))
  }
  // Winglet and three louvres where the front flare ends.
  plate(p,m.carbon,[[e*31.8,32.7,-47],[e*38.6,31.2,-45.4],[e*40.4,35.6,-27.4],[e*36,36.4,-28],[e*31.4,36.8,-31]],.3)
  plate(p,m.carbon,[[e*38.5,31,-45.4],[e*38.9,32,-45],[e*40.9,37.6,-26.4],[e*40.4,35.5,-27.4]],.24);rope(p,m.white??=mat(0xecebe6,0,.5),.2,[[e*40,35,-31.5],[e*40.9,37.5,-26.5]])
  for(const [y,w] of [[28.4,3.4],[25.4,3.8],[22.4,3.2]]){
   plate(p,m.carbon,[[e*36.8,y-.4,-41],[e*(37.6+w*.5),y+.6,-38.6],[e*(37.4+w),y+3,-29.6],[e*36.4,y+1.4,-32.6]],.26)
   plate(p,m.white,[[e*(37.5+w*.7),y+1.3,-35.6],[e*(37.4+w),y+3.05,-29.5],[e*(36.7+w*.75),y+2.45,-30.6]],.36)
  }
  // Rear quarter canards and the side of the diffuser.
  for(const [y,z,w,rise] of [[17.6,66,5.4,4.4],[11.4,67,5.6,4.4]]){
   sheet(p,m.carbon,[-.2,.35,.75,1].map(k=>range(0,1,10).map(t=>{const Z=z+16.5*t,o=side(e,min(Z,80),max(y,9)+rise*t**1.4,-.3);return [e*(abs(o[0])+w*max(0,k)*(.35+.65*t)),o[1]+(k===1?1.4*t:0),Z]})))
  }
  // Slim sill splitter with its lime edge.
  plate(p,m.carbon,[[e*34,4.5,-36],[e*37.4,4.5,-34],[e*37.4,4.5,35],[e*34,4.5,37]],.4);plate(p,m.lime,[[e*35,4.15,-32],[e*37,4.15,-31],[e*37,4.15,32],[e*35,4.15,33]],.16)
 }
}
function rear(p,m){
 const at=(x,y,l=0)=>skin(sign(x||1)*findX(abs(x),true),y,l)
 const across=(x,y,l)=>{const a=skin(max(findX(max(.01,abs(x)),true),.01),y,l);return [sign(x)*abs(a[0]),a[1],a[2]]}
 // Boot opening: carbon frame, bolts, radiator and its hose.
 const poly=[[-15.8,37],[15.8,37],[12.6,26.4],[-12.6,26.4]],outer=[[-18.4,38.3],[18.4,38.3],[14.8,24.6],[-14.8,24.6]]
 const O=dense(outer,2),I=O.map(([x,y])=>[x*.84,31.5+(y-31.5)*.77]);O.push(O[0]);I.push(I[0])
 sheet(p,m.carbon,[O.map(q=>across(...q,.1)),O.map((q,i)=>across(...mix(q,I[i],.3),.4)),I.map(q=>across(...q,.4)),I.map(q=>across(...q,.05))])
 const core=mat(0xffffff,.3,.6,{side:T.DoubleSide,map:texture(1024,512,(c,w,h)=>{c.fillStyle='#060607';c.fillRect(0,0,w,h);c.fillStyle='#1d1e21';for(let x=0;x<w;x+=12)c.fillRect(x,h*.2,4,h);c.fillStyle='#0a0a0b';for(let y=0;y<h;y+=26)c.fillRect(0,y,w,5)})})
 sheet(p,core,[26,37.4].map(y=>range(-15.6,15.6,8).map(x=>across(x*(y>30?1.06:.86),y,.16))))
 tube(p,m.black,.7,[[6.6,36,87.6],[6.9,31,88.4],[5,28,89],[2.6,26.8,89.3]])
 for(const [x,y] of [[-16.8,37.6],[16.8,37.6],[13.4,25.4],[-13.4,25.4]])disc(p,m.steel,...across(x,y,.5),.36,.3,10)
 const badge=group(p,0,37.4,86.7);badge.rotation.x=-.1;const back=disc(badge,m.black,0,0,0,1,.4,36);back.scale.set(2.55,1,1.4)
 decal(badge,(x,y)=>[x-2.45,y-1.35,.25],4.9,2.7,c=>stars(c,2.45,1.35,2.43,1.33,.09),{px:80,n:2,k:2})
 // Boot shut line.
 const lid=e=>[[e*19,38.6],[e*19,36.6],[e*17.6,27],[e*15.6,23.6],[e*13,22.8]];rope(p,m.seal,.12,[...lid(-1),...lid(1).reverse()].map(q=>across(...q,.02)))
 decal(p,(x,y)=>across(x-22,y+18.7,.08),44,2.6,c=>{word(c,'SUBARU',1,.3,15,2,'#f4f3ef',{weight:.24});word(c,'MOTORSPORTS USA',17.4,.3,25.6,2,ink.lime,{weight:.2})},{px:40,n:30,k:2})
 // Diffuser: dark tunnel, side walls and four strakes behind the bumper.
 sheet(p,m.black,[[17.4,88],[13.4,84],[8.6,74],[6.4,60]].map(([y,z])=>range(-29.4,29.4,10).map(x=>[x,y,z-.002*x*x])))
 rope(p,m.carbon,.5,[[-29.8,8,91.6],[-29,16.4,92.6],[-27,17.6,92.6],[27,17.6,92.6],[29,16.4,92.6],[29.8,8,91.6]])
 sheet(p,m.carbon,[[17.9,92.8],[17.5,87]].map(([y,z])=>range(-28,28,8).map(x=>[x,y,z])))
 for(const x of [-14.6,-7.4,7.4,14.6])plate(p,m.carbon,[[x,17.4,92.6],[x,6.6,91.4],[x,5.8,72],[x,8.6,74],[x,14,86]],.28)
 for(const e of [-1,1])plate(p,m.carbon,[[e*29.4,17.6,93],[e*30.4,7.4,92],[e*30.6,6.4,80],[e*30.6,7,70],[e*30.8,15,80]],.4)
}
// The wing is a part of its own, so a race build can swap it.
function wing(p,m){
 // Black inner fins, lime outer fins, box ducts between and two elements.
 const inner=[[98.4,54.6],[84,53.8],[78,53],[67,44],[66,39.4],[84,40],[90,45.4]],outside=[[94.8,51],[80,51],[67,39.2],[83.6,39.6],[88.4,45.6]]
 for(const e of [-1,1]){
  plate(p,m.carbon,inner.map(([z,y])=>[e*24.4,y,z]),.4)
  plate(p,m.lime,outside.map(([z,y])=>[e*32.2,y,z]),.34);plate(p,m.carbon,outside.map(([z,y])=>[e*31.9,y,z]),.3)
  decal(p,(u,v)=>{const y=40.4+v,z=69.4+u+(v)*1.02;return [e*32.44,y,z]},14,9.2,c=>{if(e>0){c.translate(14,0);c.scale(-1,1)}word(c,'STI',1.2,1.1,11.6,7.2,'#101014',{weight:.17,space:.35,curl:.9,lean:e<0?.3:0})},{px:48,n:2,k:2})
  for(const [z,y] of [[80,49.6],[74.6,42.6]])sheet(p,m.carbon,[[0,0],[7,.4],[12,1.4]].map(([a,b])=>[[e*24.4,y+b,z+a-3],[e*32,y+b,z+a-3]]))
  tube(p,m.black,.32,[[e*18.6,40.4,83],[e*18.6,49.4,92.4]]);box(p,m.steel,e*18.6,49.8,92.6,1.7,1.4,1.2,.2);box(p,m.steel,e*18.6,40.6,82.8,2.4,.5,2,.15)
  for(const z of [68,74,80]){const b=disc(p,m.steel,e*23.4,40.9,z,.3,.4,8);b.rotation.x=0}
 }
 const foil=(z,y,chord,tilt,arch)=>sheet(p,m.carbon,range(0,2*PI,22).map(a=>range(-24.2,24.2,18).map(x=>{const u=(cos(a)+1)/2,h=sin(a)*(.09*sqrt(u)+.02)*chord*(u<.98?1:.4)-.05*chord*sin(PI*u);return [x,y+arch*(1-(x/24.2)**4)+h*cos(tilt)+(1-u)*0+(u-.5)*chord*sin(tilt),z+(u-.5)*chord*cos(tilt)-h*sin(tilt)]})))
 foil(76,47.4,14,.08,.7);foil(90.4,51.4,9.4,.42,.9)
 decal(p,(x,y)=>[x-17,51.05+.75*(1-((x-17)/24.2)**4)+(y-1.6)*.42,95.2-(1.6-y)*-.05+(y-1.6)*-.0],34,2.6,c=>word(c,'[HOONIGAN]',2,.35,30,1.9,'#f4f3ef',{weight:.22,space:.6}),{px:40,n:12,k:2})
 decal(p,(x,y)=>[17-x,52.35+.9*(1-((17-x)/24.2)**4)+(y-2.4)*.44,90.3+(y-2.4)*1.0],34,4,c=>word(c,'SUBARU',2,.7,30,2.7,'#f4f3ef',{weight:.24}),{px:40,n:12,k:2})
}
// Banner, names and badges on the glass.
function signs(p,m){
 const top=(z,x,l)=>{const X=pillar(z);let c=1-.34*min(1,abs(x)/X);return cabin(x<0?-1:1,z,c,l)}
 decal(p,(x,y)=>top(-19.6+y,22.4-x>=0?(22.4-x)*pillar(-19.6+y)/22.4*.98:(22.4-x)*pillar(-19.6+y)/22.4*.98,.1),44.8,8.4,c=>{
  c.fillStyle='#0c0c10';c.fillRect(0,1.6,44.8,7);c.fillStyle='#f3f2ee';c.fillRect(0,.15,44.8,1.5)
  for(let i=0;i<4;i++)hoonigan(c,.9+i*11,.35,10.2,1.02,'#111116')
  word(c,'SUBARU',10.6,4.7,23.6,2.9,'#f4f3ef',{weight:.25,curl:1.2});word(c,'MOTORSPORTS USA',10.8,2.4,23.2,1.55,ink.lime,{weight:.2})
 },{px:44,n:36,k:10,solid:true})
 decal(p,(x,y)=>top(66-y,x-11,.12),22,8,c=>{word(c,'199',2,.6,18,6.6,'#e9edf2',{weight:.13,lean:.25});c.globalCompositeOperation='destination-out';word(c,'199',2.35,.95,17.3,5.9,'#000',{weight:.06,lean:.25})},{px:36,k:8})
 for(const e of [-1,1]){
  const glass=(z,y)=>wall(e,z,y,.12),run=(z,w)=>(x,y)=>glass(e<0?z+x:z+w-x,y)
  decal(p,(x,y)=>run(17.4,17)(x,y+40.6),17,2.4,c=>{
   c.fillStyle='#f4f3ef';c.fillRect(0,.1,3.4,2.1);c.fillStyle='#c8202e';for(let i=0;i<7;i+=2)c.fillRect(0,.1+i*.3,3.4,.3);c.fillStyle='#22336e';c.fillRect(0,1,1.5,1.2)
   word(c,'T.PASTRANA',4.1,.2,12.6,1.9,'#f4f3ef',{weight:.21})
  },{px:56})
  decal(p,(x,y)=>run(43.2,4.4)(x,y+41.4),4.4,4.4,c=>{c.fillStyle='#f1f0ec';c.beginPath();c.arc(2.2,2.2,2.1,0,2*PI);c.fill();c.strokeStyle='#26262c';c.lineWidth=.14;c.beginPath();c.arc(2.2,2.2,1.85,0,2*PI);c.stroke();c.fillStyle='#c8202e';c.fillRect(1,1.2,2.4,.4);c.fillRect(1,2,2.4,.4);c.fillStyle='#22336e';c.fillRect(1,2.5,1.3,.8);c.fillStyle='#1c1c20';c.beginPath();c.arc(2.6,2.3,.75,0,2*PI);c.fill()},{px:90,n:4,k:4})
  // Pane dividers.
  rope(p,m.seal,.42,range(0,1,6).map(t=>wall(e,41+.6*t,39.8+7.6*t,.1)));rope(p,m.seal,.42,range(0,1,6).map(t=>wall(e,-20.6-.4*t,37.6+4.6*t,.1)))
 }
 // Roof: rear antenna bases and the forward camera mount.
 for(const [x,z] of [[0,40],[-9,42]])disc(p,m.black,x,roof(z)+.1,z,.9,.7,16).rotation.x=0
 box(p,m.black,0,roof(6)+.5,6,2.6,1.1,4.6,.4)
}
function interior(p,m){
 box(p,m.cloth,0,7,10,58,1.4,84);box(p,m.cloth,0,22,-36,56,26,1.4);box(p,m.cloth,0,23,55,54,30,1.4);box(p,m.cloth,0,31.6,63,52,1,16)
 for(const e of [-1,1])box(p,m.cloth,e*29.6,22,10,1,28,84)
 // Welded cage: hoops, roof rails, crosses and door bars.
 const bar=(...q)=>rope(p,m.cage,.85,q,10)
 for(const e of [-1,1]){
  bar([e*25,8,-33],[e*25,34,-31],[e*20.4,48.8,-7],[e*20,51.6,14],[e*20,50.4,34],[e*23,36,56],[e*23,28,62]);bar([e*25.4,8,14],[e*25,34,14],[e*20,51.4,14])
  bar([e*25.4,12,-31],[e*25.4,27,13]);bar([e*25.4,27,-31],[e*25.4,12,13]);bar([e*20,51.2,14],[-e*20,30,54]);bar([e*22,46,14],[-e*22,12,14])
 }
 bar([-20.4,48.8,-7],[20.4,48.8,-7]);bar([-20,51.4,14],[20,51.4,14]);bar([-25,33,-31],[25,33,-31]);bar([-20,50.4,34],[20,50.4,34]);bar([-24,32,14],[24,32,14])
 // Dash, display and the driver's shell seat with lime belts.
 box(p,m.cloth,0,33.6,-31,54,5,12,2);box(p,m.black,-12.6,36.6,-26,9,3.4,1.2,.4);box(p,m.brake,-12.6,36.6,-25.3,7.6,2.4,.2)
 const seat=group(p,-12.6,8,8);box(seat,m.cloth,0,6,0,18,6,20,2)
 const spine=group(seat,0,8,9);spine.rotation.x=.2;box(spine,m.cloth,0,13,0,17,27,4,1.8);for(const s of [-1,1]){box(spine,m.cloth,s*8.4,15,-3,2.4,18,7,1);box(spine,m.cloth,s*7.6,27,-3.6,2.2,9,8,1);box(spine,m.lime,s*3.4,14,-2.3,2,22,.4)}
 box(p,m.black,2,14,-6,7,8,22,1.6);tube(p,m.steel,.5,[[1.6,18,-10],[1.2,29,-12]]);mesh(p,new T.SphereGeometry(1.1,14,10),m.lime,1.2,29.6,-12);tube(p,m.steel,.6,[[5,18,-4],[5,30,-9]])
 // Yellow and black pad behind the driver's window.
 const pad=mesh(p,new T.CapsuleGeometry(1.75,9.6,8,24),mat(0xffffff,.05,.35,{map:texture(512,256,(c,w,h)=>{c.fillStyle='#0c0c0e';c.fillRect(0,0,w,h);c.fillStyle='#e9ef00';c.fillRect(0,0,w,h*.24);for(let i=0;i<4;i++)for(const y of [.36,.68]){c.beginPath();c.moveTo(i*w/4,h*(y+.13));c.lineTo((i+.5)*w/4,h*(y-.13));c.lineTo((i+1)*w/4,h*(y+.13));c.lineTo((i+.5)*w/4,h*(y+.3));c.fill()}})}),-23.6,39.9,-3);pad.rotation.x=PI/2
 // Rear radiator duct from the door scoops.
 box(p,m.carbon,0,22,40,44,16,14,2);for(const e of [-1,1])tube(p,m.black,2.6,[[e*29,28,26],[e*22,29,36],[e*14,28,44]])
 // Flat floor with the number that shows on big jumps.
 box(p,m.black,0,5.4,2,66,.9,74);box(p,m.black,0,5.6,-73,58,.8,24);box(p,m.black,0,8.4,64,50,.8,20)
 decal(p,(x,y)=>[x-20,4.9,y-86],40,18,c=>word(c,'199',2,2,36,14,'#e2ea12',{weight:.2,lean:.15}),{px:24,n:2,k:2})
 decal(p,(x,y)=>[x-24,4.86,y-30],48,44,c=>{stars(c,24,31,15,8,.08);word(c,'SUBARU',5,12,38,6,'#f4f3ef',{weight:.24});hoonigan(c,8,2,32,5)},{px:20,n:2,k:2})
}
function steering(m){
 const column=group(new T.Group(),-12.6*inch,33.4*inch,-15*inch);column.scale.setScalar(inch);column.rotation.x=-.32
 const post=group(column);tube(post,m.black,.8,[[0,0,-11],[0,0,-.6]]);bake(post)
 const w=group(column);w.name='handwheel';ring(w,m.cloth,0,0,0,6.2,.62,40);disc(w,m.black,0,0,-.2,1.9,1,24)
 for(const a of [PI/2,-PI/2,PI]){const s=group(w);s.rotation.z=a;box(s,m.black,0,3.6,-.2,1.3,4.6,.4,.1)}
 box(w,m.lime,0,6.2,0,1.2,1.5,1.5,.3);bake(w);column.removeFromParent();return column
}
const airfoil=()=>{const p=new T.Group();wing(p,materials());return bake(p)}
function build(){
 const m=materials(),p=new T.Group()
 hull(p,m);upper(p,m);lamps(p,m);front(p,m);bonnet(p,m);flanks(p,m);rear(p,m);signs(p,m);interior(p,m)
 return bake(p)
}
let parts
export function buildGymkhana(scene,model){
 const m=materials()
 if(!parts){
  m.mesh.map.wrapS=m.mesh.map.wrapT=T.RepeatWrapping
  m.glass.side=T.DoubleSide;m.glass.onBeforeCompile=lensGlass.onBeforeCompile;m.paint2=mat(0x1246b4,.05,.45)
  const small=globalThis.localStorage?.getItem('ridgeline.graphics')==='low'||globalThis.matchMedia?.('(pointer:coarse)').matches
  m.sheet=wrap(small)
  parts={body:build(),wing:airfoil(),wheel:rallyWheel(m),column:steering(m)}
  for(const part of [parts.body,parts.wing,parts.wheel])for(const o of part.children)o.geometry.scale(inch,inch,inch)
 }
 const p=group(scene),ground=-(spec.ride+spec.radius)
 const paint=new T.MeshPhysicalMaterial({map:m.sheet,metalness:.06,roughness:.42,clearcoat:.55,clearcoatRoughness:.22}),rim=m.rim.clone(),tint=m.glass.clone()
 tint.onBeforeCompile=m.glass.onBeforeCompile
 // The livery keeps its drawing in every color: only the blue and red ink turn.
 const wash={value:new T.Color(0x1559e0)},strength={value:0}
 paint.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{wash,strength})
  shader.fragmentShader='uniform vec3 wash;uniform float strength;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float high=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),low=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
   float blue=smoothstep(.12,.5,(high-low)/(high+.02))*step(diffuseColor.r,diffuseColor.b)*strength;
   diffuseColor.rgb=mix(diffuseColor.rgb,wash*(.35+high*.9),blue);`)
 }
 const lamp=new T.MeshBasicMaterial({color:0xff240d}),own=new Map([[m.paint,paint],[m.rim,rim],[m.glass,tint],[m.lamp,lamp]])
 const dress=o=>{o.traverse(c=>{if(own.has(c.material))c.material=own.get(c.material)});return o}
 const shell=group(p,0,ground,0);const foils=dress(parts.wing.clone());shell.add(dress(parts.body.clone()),foils,dress(parts.column.clone()))
 const at=cabin(-1,37,.8).map(v=>v*inch),whip=rcAntenna(p,at[0],at[1]+ground-.01,at[2],m.lime);whip.scale.setScalar(.72)
 const wheels=model.corners.map(([x,z])=>{
  const mount=group(p,x,-spec.ride,z),tire=group(mount),w=dress(parts.wheel.clone())
  w.rotation.set(0,sign(x)*PI/2,x>0?PI:0);tire.add(w);return {mount,tire}
 })
 const rig={p,wheels,lamp,whip,wing:foils,handwheel:shell.getObjectByName('handwheel'),fit(next){
  rig.model=next;const k=next.pick,f=k?.finish??0,color=palette[k?.paint??0]
  strength.value=color===null||color===undefined?0:1;if(strength.value)wash.value.setHex(color)
  paint.roughness=[.42,.72,.16][f];paint.clearcoat=[.55,.05,1][f];paint.clearcoatRoughness=[.22,.5,.04][f]
  rim.color.setHex([0xdcf500,0x3c4046,0xb99357,0xf2f6f8][k?.wheel??0]);rim.metalness=k?.wheel?.65:.05
  tint.color.setHex([0x59626b,0x18191b,0x2281bd][k?.glass??0])
  wheels.forEach(({mount,tire},i)=>{const [x,z]=next.corners[i];mount.position.x=x;mount.position.z=z;tire.scale.set(next.width/spec.width,next.radius/spec.radius,next.radius/spec.radius)})
 }}
 rig.fit(model);return rig
}
