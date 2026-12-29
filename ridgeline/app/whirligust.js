import * as T from 'three'
import {rallyInch as inch,whirligust as spec} from './models.js'
import {palette} from './tuning.js'
import {mat,group,mesh,box,disc,ring,bake,tube,texture,rcAntenna,lensGlass} from './vehicle.js'
import {spot,wrap,word,crest,number,pill,honey,ink} from './livery.js'
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign}=Math
// The Whirligust, a made-up all-wheel drive rally saloon, drawn in inches:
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
const GRILLE=[[-12,23.6],[12,23.6],[12.8,22.5],[12,21.4],[-12,21.4],[-12.8,22.5]]
const INTAKE=[[-19.4,16.4],[19.4,16.4],[15.4,8.4],[-15.4,8.4]]
const across=x=>sign(x)*findX(abs(x))
const mapX=poly=>poly.map(([x,y])=>[across(x),y])
const grille=mapX(GRILLE),intake=mapX(INTAKE),fog=[[findX(24.4),17.2],[findX(28.6),17.4],[findX(30.6),9.4],[findX(26),9]]
// Dark capsule in each corner of the nose that holds two round lamps.
const EYES=(()=>{const a=findX(18.6),b=findX(30.6),y=23.5,r=2.9;return [...range(-PI/2,PI/2,8).map(t=>[b+r*cos(t),y+.5+r*sin(t)]),...range(PI/2,PI*1.5,8).map(t=>[a+r*cos(t),y+r*sin(t)])]})()
const DUCT=[[34,34.4],[19,33.6],[17.6,31],[32.6,30.6]]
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
   if(s<findZ(-68))for(const hole of [grille,intake,fog,EYES])d=min(d,-within(hole,s,y))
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
  const keep=front?(r,u,[x,,z])=>min(-within(SLOT,abs(x),z),-within(VENT,abs(x),z)):null
  const g=facet(at,range(0,1,front?52:20),range(-1,1,front?72:44),{keep,turn:front,uv:(r,u,[x,,z])=>front?spot('hood',-x,z):spot('deck',x,-z)})
  mesh(p,g,m.paint)
  if(front)hull.bonnet=(x,z,lift=0)=>{
   // Invert the lid by relaxation; good to a hundredth of an inch.
   let r=(z+87)/45,u=x/29;for(let i=0;i<14;i++){const o=at(r,u);r+=(z-o[2])/46;u+=(x-o[0])/30}
   const o=at(r,u);return [o[0],o[1]+lift,o[2]]
  };else hull.boot=(x,z,lift=0)=>{let r=(86-z)/26,u=x/26;for(let i=0;i<14;i++){const o=at(r,u);r-=(z-o[2])/26;u+=(x-o[0])/27}const o=at(r,u);return [o[0],o[1]+lift,o[2]]}
 }
}
// A low spine down the middle of the bonnet with a slim slot on either side,
// and a long outlet nearer each wing.
const SLOT=[[4.4,-72.6],[11.6,-70.6],[11.2,-68.6],[4.4,-70.4]]
const VENT=[[17.4,-63.6],[22.6,-62.6],[24.4,-50.6],[20.4,-50]]
const scoop=(x,z)=>.95*smooth(-84,-74,z)*(1-smooth(-56,-42,z))*smooth(3.6,1.8,abs(x))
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
const WINDOWS=[[[10,38.1],[10.8,51],[0,50.2],[-9,47.6],[-19,43.2],[-28.6,38],[-28.6,37.6]],[[15.6,38.9],[16.4,51.1],[25,50.7],[31.4,49.4],[36.6,44.6],[37.4,40]]]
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
  steel:mat(0xa9afb4,.9,.28),cage:mat(0x5b6066,.35,.45),rubber:mat(0x151517,0,.74),tread:mat(0x1c1c1e,0,.9),lime:mat(0xff7418,.02,.42,{side:T.DoubleSide}),
  titan:mat(0xb39a7c,.95,.24,{side:T.DoubleSide}),heat:mat(0x5a5f96,.95,.26,{side:T.DoubleSide}),cloth:mat(0x141417,0,.85),glow:mat(0xf2f4f6,.1,.25,{emissive:0x44403c,side:T.DoubleSide}),
  skirt:mat(0x1d1f27,.05,.6,{side:T.DoubleSide}),brake:mat(0x6d7174,.8,.4),inside:mat(0x0b0b0d,0,.9,{side:T.BackSide}),
  // Stand-ins, swapped for each car's own material.
  paint:mat(0xffffff),lamp:mat(0xff0000),rim:mat(0xff7418,.05,.38),glass:lensGlass.clone(),
  mesh:mat(0xffffff,.3,.7,{side:T.DoubleSide,map:texture(1024,256,(c,w,h)=>{
   c.fillStyle='#050506';c.fillRect(0,0,w,h);c.fillStyle='#2c2d31'
   for(let x=0;x<w;x+=10)c.fillRect(x,0,3,h)
   for(let y=0;y<h;y+=10)c.fillRect(0,y,w,3)
  })})
 }
}
// 18 in rally wheel with seven windows on made-up Tumble Tires.
function rallyWheel(m){
 const w=new T.Group(),lathe=(material,points)=>{mesh(w,new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),64),material).rotation.x=PI/2}
 lathe(m.rubber,[[9.3,-4.5],[9.8,-4.8],[10.8,-4.85],[11.9,-4.6],[12.35,-4.1],[12.5,-3.3],[12.5,3.3],[12.35,4.1],[11.9,4.6],[10.8,4.85],[9.8,4.8],[9.3,4.5]])
 for(const x of [-2.6,-.9,.9,2.6])ring(w,m.dark,0,0,x,12.48,.1,64)
 for(let i=0;i<40;i++)for(const s of [-1,1]){const lug=group(w);lug.rotation.z=(i+(s>0?.5:0))*PI/20;box(lug,m.dark,0,12.46,s*3.4,.16,.12,1.9).rotation.y=s*.5}
 const words=mesh(w,new T.RingGeometry(9.7,12.1,72),mat(0xffffff,0,.8,{transparent:true,depthWrite:false,map:texture(1024,1024,c=>{
  c.setTransform(512/12.1,0,0,-512/12.1,512,512)
  const text='TUMBLE TIRES'
  for(let i=0;i<text.length;i++){c.save();c.rotate(-(i-5.5)*.165);if(text[i]==='I'){c.fillStyle='#f1efe9';c.fillRect(-.15,10.05,.3,1.6)}else if(text[i]!==' ')word(c,text[i],-.75,10.05,1.5,1.6,'#f1efe9',{weight:.19});c.restore()}
  for(let i=0;i<11;i++){
   c.save();c.rotate(PI-1.15+i*.23);c.translate(0,10.9);c.fillStyle='#f1efe9';c.fillRect(-.5,i%2?-.2:-.5,1,i%2?.4:1);c.restore()
  }
 })}),0,0,4.9);words.castShadow=false
 // Barrel, brake disc and caliper behind the windows.
 lathe(m.black,[[9.35,-4.4],[8.7,-3.6],[8.5,3.2],[9,3.9]]);lathe(m.dark,[[8.6,-1.2],[0,-1.2]])
 disc(w,m.brake,0,0,.6,6.9,.8,40);for(let i=0;i<16;i++){const a=i*PI/8;disc(w,m.dark,5.9*cos(a),5.9*sin(a),1.02,.2,.06,8)}
 lathe(m.rim,[[9,3.6],[9.45,4.35],[9.5,4.75],[9.3,4.95],[9.05,4.85],[8.95,4.3]])
 // A dished face with seven windows.
 const dish=q=>4.35-.75*(1-smooth(5.9,8.8,q))
 const face=(a,q)=>[q*cos(a),q*sin(a),dish(q)],pane=[[-2.1,8.2],[0,8.55],[2.1,8.2],[2.5,7.6],[1.15,5.6],[0,5.2],[-1.15,5.6],[-2.5,7.6]]
 const gapAt=(a,q)=>{const t=((a%(PI/3.5))+PI/3.5)%(PI/3.5)-PI/7;return within(pane,q*sin(t),q*cos(t))}
 for(const [from,to,o] of [[-PI,PI,m.rim]])mesh(w,facet(face,range(from,to,Math.round((to-from)*34)),range(2.1,9.12,18),{keep:(a,q)=>-gapAt(a,q),turn:false}),o)
 for(let i=0;i<7;i++){
  const c=(i+.5)*PI/3.5,edge=dense([...pane,],.5);edge.push(edge[0])
  sheet(w,m.lime2??=mat(0xd65c0c,.05,.45,{side:T.DoubleSide}),[0,1.3].map(d=>edge.map(([x,y])=>{const q=hypot(x,y),a=c-Math.atan2(x,y);return [q*cos(a),q*sin(a),dish(q)-d]})))
 }
 mesh(w,new T.LatheGeometry([[2.05,3.72],[3.95,3.76],[4.15,3.6],[4.2,3.2]].map(v=>new T.Vector2(...v)),48),m.rim).rotation.x=PI/2
 for(let i=0;i<5;i++){const a=i*2*PI/5+PI/2;disc(w,m.dark,3.1*cos(a),3.1*sin(a),3.76,.6,.1,16);disc(w,m.steel,3.1*cos(a),3.1*sin(a),4.1,.34,1,6)}
 disc(w,m.black,0,0,3.4,1.95,.9,28);disc(w,m.steel,0,0,3.9,.8,.3,6);ring(w,m.dark,0,0,3.82,1.6,.22,28)
 const maker=mesh(w,new T.RingGeometry(4.5,5.6,60),mat(0xffffff,0,.6,{transparent:true,depthWrite:false,map:texture(512,512,c=>{
  c.setTransform(256/5.6,0,0,-256/5.6,256,256)
  for(const t of [0,PI])for(let i=0;i<6;i++){c.save();c.rotate(t-(i-2.5)*.19);word(c,'WALLOP'[i],-.4,4.62,.8,.72,'#111',{weight:.24});c.restore()}
 })}),0,0,3.72);maker.castShadow=false
 return bake(w)
}
// Head and tail lamps: rows between a lower and an upper edge on the body.
function lens(p,m,low,high,n=26,puff=.35){
 return sheet(p,m,range(0,1,8).map(t=>range(0,1,n).map(u=>{const s=low[0][0]+(low.at(-1)[0]-low[0][0])*u;return skin(s,curve(low)(s)*(1-t)+curve(high)(s)*t,.12+puff*sqrt(max(0,sin(PI*t)*sin(PI*min(1,max(0,u))))))})))
}
function lamps(p,m){
 for(const e of [-1,1]){
  const at=(s,y,l)=>skin(e*s,y,l)
  pocket(p,at,EYES,2.2,m.black,m.dark,{shrink:.97,lip:m.carbon,r:.32})
  // Two round lamps in chrome bezels: clear glass over a ribbed reflector.
  for(const [x,y,r] of [[20.2,23.5,2.55],[29,23.9,2.3]]){
   const s=findX(x),a=at(s,y,-1.1),b=at(s,y,0),o=group(p,...a);o.lookAt(...b.map((v,i)=>(a[i]*(i===1?0:1)+(i===1?a[1]:0))+(v-a[i])*50))
   disc(o,m.steel,0,0,0,r,1.4,40);ring(o,m.steel,0,0,.75,r,.18,44);disc(o,m.glow,0,0,.35,r*.93,.9,40)
   for(let i=-5;i<=5;i++){const h=sqrt(max(0,(r*.86)**2-(i*r*.15)**2));box(o,m.brake,i*r*.15,0,.84,.05,2*h,.06)}
   disc(o,m.steel,0,0,.86,r*.24,.1,20)
  }
  disc(p,m.amber??=mat(0xf5861a,.1,.2,{emissive:0x4a2000}),...at(findZ(-74.6),23.4,.1),1.1,.4,24).rotation.set(0,0,PI/2)
  // One slim lamp runs round the whole tail, from flank to flank.
  const a=findZ(73),b=LENGTH-.02,red=texture(1024,64,k=>{
   k.fillStyle='#7d0710';k.fillRect(0,0,1024,64);k.fillStyle='#d8202a';for(let i=0;i<40;i++)k.fillRect(i*26,6,20,52)
   k.fillStyle='#ff9a2a';for(let i=0;i<5;i++)k.fillRect((e>0?i:39-i)*26,6,20,52)
  })
  const low=[[a,33.6],[findZ(80),33],[findX(20,true),32.8],[b,32.8]],high=[[a,35],[findZ(80),36],[findX(20,true),36.2],[b,36.2]]
  const order=l=>e>0?l:l.map(([s,y])=>[-s,y]).reverse()
  lens(p,new T.MeshPhysicalMaterial({map:red,roughness:.14,clearcoat:1,clearcoatRoughness:.03,emissive:0xffffff,emissiveMap:red,emissiveIntensity:.14,side:T.DoubleSide}),order(low),order(high),60)
  for(const l of [low,high])rope(p,m.black,.24,range(a,b,36).map(s=>skin(e*s,curve(l)(s),.06)))
  tube(p,m.lamp,.22,range(findX(26,true),b,16).map(s=>skin(e*s,34.5,.62)))
 }
}
function front(p,m){
 pocket(p,skin,grille,2.6,m.black,m.mesh,{lip:m.carbon,r:.34})
 pocket(p,skin,intake,3.2,m.black,m.mesh,{shrink:.93,lip:m.carbon,r:.4})
 // The badge sits above the slim slot.
 const badge=group(p,0,24.9,-89.6);badge.rotation.set(-.35,PI,0);disc(badge,m.black,0,0,-.1,1.5,.5,40)
 decal(badge,(x,y)=>[x-1.4,y-1.4,.2],2.8,2.8,c=>crest(c,1.4,1.4,1.38,1.38,.09),{px:110,n:2,k:2})
 decal(p,(x,y)=>skin(across(7.5-x),y+9.2,-2.9),15,5.4,c=>{number(c,3.4,.2,8.2,5,'#c2560f',.25);c.globalCompositeOperation='destination-out';for(let i=0;i<60;i++)c.fillRect(i*.25,0,.07,6);for(let i=0;i<24;i++)c.fillRect(0,i*.25,15,.07)},{px:50})
 decal(p,(x,y)=>skin(across(5.8-x),y+18.6,.1),11.6,1.1,c=>{c.scale(1,-1);c.fillStyle='#f3f2ee';c.font='800 1.18px Arial,Helvetica,sans-serif';c.textAlign='center';c.fillText('Biscuit and Bolt',5.8,-.22,11.4)},{px:80})
 for(const e of [-1,1]){
  const at=(s,y,l)=>skin(e*s,y,l)
  pocket(p,at,fog,2.4,m.black,m.dark,{shrink:.9})
  for(const [s0,s1,y0,y1] of [[.2,.8,.62,.7],[.3,.86,.36,.44]])sheet(p,m.seal,[y0,y1].map(y=>range(s0,s1,5).map(u=>at(fog[0][0]+(fog[2][0]-fog[0][0])*u,9+8*y,-1.9))))
  // Two canards climb round the corner of the bumper.
  const fin=(s0,s1,y,reach,lip,o=m.carbon)=>{
   const pts=range(0,1,18),wide=t=>reach*sin(PI*min(1,.08+t*.62))**.8*(t<.06?.3+t*11:1)
   sheet(p,o,[-.3,0,.35,.7,1].map(k=>pts.map(t=>at(s0+(s1-s0)*t,y(t)+max(0,k)*lip*t**1.1*(1.25-t*.35),k<0?-.3:wide(t)*k))))
  }
  fin(findX(23),findZ(-66),t=>11.6+.6*t+4*t**2.4,3.6,1.9);fin(findX(27),findZ(-65.5),t=>8.4+3.6*t**2.2,1,.4)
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
 for(const e of [-1,1])pocket(p,(x,z,l)=>at(x,z,l),SLOT.map(([x,z])=>[e*x,z]),2.4,m.black,m.dark,{shrink:.96,lip:m.carbon,r:.2})
 for(const e of [-1,1]){
  const poly=VENT.map(([x,z])=>[e*x,z])
  pocket(p,(x,z,l)=>at(x,z,l),poly,4,m.black,m.dark,{shrink:.96,lip:m.carbon,r:.42})
  // Three blades across each outlet, and a raised lip on its inner edge.
  for(const k of [.25,.5,.75])sheet(p,m.carbon,[[0,-.5],[.7,.9]].map(([l,b])=>range(0,1,5).map(t=>{const [x,z]=mix(mix(poly[0],poly[3],k),mix(poly[1],poly[2],k),t);return at(x,z+b,l-.2)})))
  sheet(p,m.carbon,[[0,0],[1.5,-.9]].map(([l,b])=>range(0,1,6).map(t=>{const [x,z]=mix(poly[0],poly[3],t);return at(x,z+b,l*(.35+.65*t))})));
  // Bonnet pins, small cowl vents and the shut line.
  for(const [x,z] of [[20,-75],[26,-45.5]]){const [X,Y,Z]=at(e*x,z,.15),q=group(p,X,Y,Z);q.rotation.x=-.2;ring(q,m.steel,0,0,0,.75,.14,18).rotation.x=PI/2;box(q,m.steel,0,.2,.5,.35,.3,1.7,.1);disc(q,m.red??=mat(0xd01f3c,.3,.4),0,.32,-.3,.24,.3,10).rotation.x=0}
  box(p,m.black,...at(e*18,-46.4,.35),5,.7,1.7,.2)
  rope(p,m.seal,.1,range(-81,-38,18).map(z=>at(e*(26.6+.5*smooth(-80,-50,z)),z,-.02)))
 }
 rope(p,m.seal,.1,range(-26.4,26.4,30).map(x=>at(x,-81.2+.008*x*x,-.02)))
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
  // Three louvres where the front flare ends.
  for(const [y,w] of [[28.4,3.4],[25.4,3.8],[22.4,3.2]])plate(p,m.carbon,[[e*36.8,y-.4,-41],[e*(37.6+w*.5),y+.6,-38.6],[e*(37.4+w),y+3,-29.6],[e*36.4,y+1.4,-32.6]],.26)
  // Twin heat-tinted exhausts under the sill, ahead of the rear wheel.
  if(e>0)for(const z of [15.6,20]){tube(p,m.titan,1.25,[[26,6.9,z-8],[33,7,z-2],[38.6,7.2,z]]);const q=ring(p,m.heat,38.6,7.2,z,1.25,.2,24);q.rotation.y=PI/2;const h=disc(p,m.dark,38.55,7.2,z,1.1,.2,20);h.rotation.set(0,0,PI/2)}
  // Rear quarter canards and the side of the diffuser.
  for(const [y,z,w,rise] of [[17.6,66,5.4,4.4],[11.4,67,5.6,4.4]]){
   sheet(p,m.carbon,[-.2,.35,.75,1].map(k=>range(0,1,10).map(t=>{const Z=z+16.5*t,o=side(e,min(Z,80),max(y,9)+rise*t**1.4,-.3);return [e*(abs(o[0])+w*max(0,k)*(.35+.65*t)),o[1]+(k===1?1.4*t:0),Z]})))
  }
  // Slim sill splitter with its orange edge.
  plate(p,m.carbon,[[e*34,4.5,-36],[e*37.4,4.5,-34],[e*37.4,4.5,35],[e*34,4.5,37]],.4);plate(p,m.lime,[[e*35,4.15,-32],[e*37,4.15,-31],[e*37,4.15,32],[e*35,4.15,33]],.16)
 }
}
function rear(p,m){
 const at=(x,y,l=0)=>skin(sign(x||1)*findX(abs(x),true),y,l)
 const across=(x,y,l)=>{const a=skin(max(findX(max(.01,abs(x)),true),.01),y,l);return [sign(x)*abs(a[0]),a[1],a[2]]}
 // Three cooling slots low in the boot lid, and the badge under the lamp.
 for(const [y,w] of [[26.2,13],[24.4,12],[22.6,11]]){const q=[[-w,y+.6],[w,y+.6],[w-.5,y-.6],[-w+.5,y-.6]];pocket(p,(x,Y,l)=>across(x,Y,l),q,.01,m.black,m.dark,{shrink:.99,lip:m.black,r:.12})}
 const badge=group(p,...across(0,29.4,.1));badge.rotation.x=.05;disc(badge,m.black,0,0,.1,2.2,.5,40)
 decal(badge,(x,y)=>[x-2.05,y-2.05,.4],4.1,4.1,c=>crest(c,2.05,2.05,2,2,.09),{px:90,n:2,k:2})
 // Boot shut line.
 const lid=e=>[[e*20,38.6],[e*20,28],[e*18,20.6],[e*15,19.8]];rope(p,m.seal,.12,[...lid(-1),...lid(1).reverse()].map(q=>across(...q,.02)))
 decal(p,(x,y)=>across(x-22,y+18.3,.08),44,2.6,c=>{word(c,'WHIRLIGUST',1,.3,20.4,2,'#f4f3ef',{weight:.22});word(c,'ALL WEATHER',23.6,.3,18.4,2,ink.gold,{weight:.2})},{px:40,n:30,k:2})
 // Diffuser: dark tunnel, side walls and four strakes behind the bumper.
 sheet(p,m.black,[[17.4,88],[13.4,84],[8.6,74],[6.4,60]].map(([y,z])=>range(-29.4,29.4,10).map(x=>[x,y,z-.002*x*x])))
 rope(p,m.carbon,.5,[[-29.8,8,91.6],[-29,16.4,92.6],[-27,17.6,92.6],[27,17.6,92.6],[29,16.4,92.6],[29.8,8,91.6]])
 sheet(p,m.carbon,[[17.9,92.8],[17.5,87]].map(([y,z])=>range(-28,28,8).map(x=>[x,y,z])))
 for(const x of [-14.6,-7.4,7.4,14.6])plate(p,m.carbon,[[x,17.4,92.6],[x,6.6,91.4],[x,5.8,72],[x,8.6,74],[x,14,86]],.28)
 for(const e of [-1,1])plate(p,m.carbon,[[e*29.4,17.6,93],[e*30.4,7.4,92],[e*30.6,6.4,80],[e*30.6,7,70],[e*30.8,15,80]],.4)
}
// The wing is a part of its own, so a race build can swap it.
function wing(p,m){
 // One deep plane between rounded orange end plates, on two swept posts.
 const end=[[94,55],[92,56.6],[74,55],[70.6,52],[70,44],[72,42],[90,43.6],[93.4,46]]
 for(const e of [-1,1]){
  plate(p,m.lime,end.map(([z,y])=>[e*31.2,y,z]),.5);rope(p,m.black,.26,[...end,end[0]].map(([z,y])=>[e*31.2,y,z]))
  decal(p,(u,v)=>[e*31.5,45+v,76+u],14,8,c=>{if(e>0){c.translate(14,0);c.scale(-1,1)}word(c,'88',2,.8,10,6.4,'#101014',{weight:.17,space:.35,curl:1.1})},{px:48,n:2,k:2})
  for(const s of [-1,1])plate(p,m.carbon,[[e*17+s*.01,40,70],[e*17+s*.01,40,79],[e*17,49.6,86],[e*17,50,76]],.6)
  box(p,m.steel,e*17,40.3,74.6,2.6,.5,10,.15)
 }
 const foil=(z,y,chord,tilt,arch)=>sheet(p,m.carbon,range(0,2*PI,22).map(a=>range(-31,31,18).map(x=>{const u=(cos(a)+1)/2,h=sin(a)*(.09*sqrt(u)+.02)*chord*(u<.98?1:.4)-.05*chord*sin(PI*u);return [x,y+arch*(1-(x/31)**4)+h*cos(tilt)+(u-.5)*chord*sin(tilt),z+(u-.5)*chord*cos(tilt)-h*sin(tilt)]})))
 foil(81,50.4,19,.2,.5);box(p,m.lime,0,53.4,90.4,61,1.5,.4)
 decal(p,(x,y)=>[x-15,52.75+y*.9,90.66],30,1.6,c=>word(c,'HONEY HUBS',1,.2,28,1.1,'#15121c',{weight:.2,space:.6}),{px:50,n:2,k:2})
 decal(p,(x,y)=>{const k=(y-3)/6;return [x-17,52.55+k*1.35+.5,81-k*6]},34,6,c=>word(c,'WHIRLIGUST',2,1.4,30,3.2,'#f4f3ef',{weight:.22}),{px:40,n:12,k:4})
}
// Banner, names and badges on the glass.
function signs(p,m){
 const top=(z,x,l)=>{const X=pillar(z);let c=1-.34*min(1,abs(x)/X);return cabin(x<0?-1:1,z,c,l)}
 decal(p,(x,y)=>top(-19.6+y,22.4-x>=0?(22.4-x)*pillar(-19.6+y)/22.4*.98:(22.4-x)*pillar(-19.6+y)/22.4*.98,.1),44.8,8.4,c=>{
  c.fillStyle='#0c0c10';c.fillRect(0,1.6,44.8,7);c.fillStyle='#f3f2ee';c.fillRect(0,.15,44.8,1.5)
  for(let i=0;i<4;i++)honey(c,.9+i*11,.35,10.2,1.02,'#111116')
  word(c,'WHIRLIGUST',7.4,3.2,30,3.4,'#f4f3ef',{weight:.23,curl:1.2})
 },{px:44,n:36,k:10,solid:true})
 decal(p,(x,y)=>top(66-y,x-11,.12),22,8,c=>{word(c,'88',4,.6,14,6.6,'#e9edf2',{weight:.13,lean:.25});c.globalCompositeOperation='destination-out';word(c,'88',4.35,.95,13.3,5.9,'#000',{weight:.06,lean:.25})},{px:36,k:8})
 for(const e of [-1,1]){
  const glass=(z,y)=>wall(e,z,y,.12),run=(z,w)=>(x,y)=>glass(e<0?z+x:z+w-x,y)
  decal(p,(x,y)=>run(18.6,14)(x,y+40.8),14,2,c=>word(c,'GUST BUS',1,.2,12,1.6,'#f4f3ef',{weight:.21}),{px:56})
rope(p,m.seal,.42,range(0,1,6).map(t=>wall(e,-20.6-.4*t,37.6+4.6*t,.1)))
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
 // Dash, display and the driver's shell seat with orange belts.
 box(p,m.cloth,0,33.6,-31,54,5,12,2);box(p,m.black,-12.6,36.6,-26,9,3.4,1.2,.4);box(p,m.brake,-12.6,36.6,-25.3,7.6,2.4,.2)
 const seat=group(p,-12.6,8,8);box(seat,m.cloth,0,6,0,18,6,20,2)
 const spine=group(seat,0,8,9);spine.rotation.x=.2;box(spine,m.cloth,0,13,0,17,27,4,1.8);for(const s of [-1,1]){box(spine,m.cloth,s*8.4,15,-3,2.4,18,7,1);box(spine,m.cloth,s*7.6,27,-3.6,2.2,9,8,1);box(spine,m.lime,s*3.4,14,-2.3,2,22,.4)}
 box(p,m.black,2,14,-6,7,8,22,1.6);tube(p,m.steel,.5,[[1.6,18,-10],[1.2,29,-12]]);mesh(p,new T.SphereGeometry(1.1,14,10),m.lime,1.2,29.6,-12);tube(p,m.steel,.6,[[5,18,-4],[5,30,-9]])
 // Yellow and black pad behind the driver's window.
 const pad=mesh(p,new T.CapsuleGeometry(1.75,9.6,8,24),mat(0xffffff,.05,.35,{map:texture(512,256,(c,w,h)=>{c.fillStyle='#0c0c0e';c.fillRect(0,0,w,h);c.fillStyle='#ffc531';c.fillRect(0,0,w,h*.24);for(let i=0;i<4;i++)for(const y of [.36,.68]){c.beginPath();c.moveTo(i*w/4,h*(y+.13));c.lineTo((i+.5)*w/4,h*(y-.13));c.lineTo((i+1)*w/4,h*(y+.13));c.lineTo((i+.5)*w/4,h*(y+.3));c.fill()}})}),-23.6,39.9,-3);pad.rotation.x=PI/2
 // Rear radiator duct from the door scoops.
 box(p,m.carbon,0,22,40,44,16,14,2);for(const e of [-1,1])tube(p,m.black,2.6,[[e*29,28,26],[e*22,29,36],[e*14,28,44]])
 // Flat floor with the number that shows on big jumps.
 box(p,m.black,0,5.4,2,66,.9,74);box(p,m.black,0,5.6,-73,58,.8,24);box(p,m.black,0,8.4,64,50,.8,20)
 decal(p,(x,y)=>[x-20,4.9,y-86],40,18,c=>word(c,'88',6,2,28,14,ink.gold,{weight:.2,lean:.15}),{px:24,n:2,k:2})
 decal(p,(x,y)=>[x-24,4.86,y-30],48,44,c=>{crest(c,24,31,9,9,.08);word(c,'WHIRLIGUST',4,12,40,6,'#f4f3ef',{weight:.24});honey(c,8,2,32,5)},{px:20,n:2,k:2})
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
export function buildWhirligust(scene,model){
 const m=materials()
 if(!parts){
  m.mesh.map.wrapS=m.mesh.map.wrapT=T.RepeatWrapping
  m.glass.side=T.DoubleSide;m.glass.onBeforeCompile=lensGlass.onBeforeCompile;m.paint2=mat(0x5f33d6,.05,.45)
  const small=globalThis.localStorage?.getItem('ridgeline.level')==='low'||globalThis.matchMedia?.('(pointer:coarse)').matches
  m.sheet=wrap(small)
  parts={body:build(),wing:airfoil(),wheel:rallyWheel(m),column:steering(m)}
  for(const part of [parts.body,parts.wing,parts.wheel])for(const o of part.children)o.geometry.scale(inch,inch,inch)
 }
 const p=group(scene),ground=-(spec.ride+spec.radius)
 const paint=new T.MeshPhysicalMaterial({map:m.sheet,metalness:.06,roughness:.42,clearcoat:.55,clearcoatRoughness:.22}),rim=m.rim.clone(),tint=m.glass.clone()
 tint.onBeforeCompile=m.glass.onBeforeCompile
 // The livery keeps its drawing in every color: only the violet ink turns.
 const wash={value:new T.Color(0x5f33d6)},strength={value:0}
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
  rim.color.setHex([0xff7418,0x3c4046,0xb99357,0xf2f6f8][k?.wheel??0]);rim.metalness=k?.wheel?.65:.05
  tint.color.setHex([0x59626b,0x18191b,0x2281bd][k?.glass??0])
  wheels.forEach(({mount,tire},i)=>{const [x,z]=next.corners[i];mount.position.x=x;mount.position.z=z;tire.scale.set(next.width/spec.width,next.radius/spec.radius,next.radius/spec.radius)})
 }}
 rig.fit(model);return rig
}
