import * as T from 'three'
import {bikeInch as inch,nettlewasp as spec} from './models.js'
import {palette,glint} from './tuning.js'
import {mat,group,mesh,box,disc,ring,bake,tube,texture,rcAntenna,lensGlass} from './vehicle.js'
import {word} from './livery.js'
import {curve,within,facet,sheet,rope,decal,smooth,range} from './whirligust.js'
const {PI,sin,cos,tan,abs,min,max,sqrt,hypot,asin,exp,log,round,floor}=Math
// The Dirt Cricket 200, a made-up 1980s two-stroke enduro bike. Drawn in inches:
// y = 0 on the ground at ride height, z = 0 midway
// between the axles, the front wheel toward -z and the rider's left at -x.
const AXLE=28,FRONT=13.7,REAR=13.05,RAKE=.471
// The fork legs, and the steering axis just behind them. The axle leads the legs.
const legZ=y=>-26.7+(y-FRONT)*tan(RAKE)
const HEAD=[39,legZ(39)+1.9]
const PIVOT=[17.6,6.4]
const X=new T.Vector3(1,0,0)

// ---- Materials -----------------------------------------------------------------------
// Real surfaces are never one flat tone: a fine grain in the plastic and castings,
// and gloss that wanders. `size` is grains per inch, `bump` their depth in inches.
const NOISE=`
varying vec3 vGrain;uniform vec4 grain;
float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`
function grain(m,size=9,bump=.004,gloss=.12,tone=.05){
 m.vertexColors=true
 m.onBeforeCompile=s=>{
  s.uniforms.grain={value:new T.Vector4(size/inch,bump*inch,gloss,tone)}
  s.vertexShader='varying vec3 vGrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGrain=position;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE)
   .replace('#include <color_fragment>',`#include <color_fragment>
    float wander=noise3(vGrain*${(.9/inch).toFixed(1)})*.65+noise3(vGrain*${(3.7/inch).toFixed(1)})*.35-.5;
    diffuseColor.rgb*=1.+wander*grain.w;`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+wander*grain.z,.04,1.);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 grit=vGrain*grain.x;float fade=1.-smoothstep(.25,.8,length(fwidth(grit)));
    if(fade>0.){
     float rise=noise3(grit)*grain.y*fade;
     vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);
     float det=dot(px,r1)*faceDirection;
     normal=normalize(abs(det)*normal-sign(det)*(dFdx(rise)*r1+dFdy(rise)*r2));
    }`)
 }
 m.customProgramCacheKey=()=>'nettlewasp-grain'
 return m
}
let kit
function materials(){
 const two={side:T.DoubleSide}
 return kit??={
  frame:grain(mat(0x9fa4a8,.55,.4,two),12,.002,.14),alloy:grain(mat(0xb4b8bb,.82,.38,two),16,.0035,.2,.08),polish:grain(mat(0xd2d5d7,.95,.2),6,0,.12),
  chrome:grain(mat(0xd9dcde,1,.09),6,0,.07,.02),steel:grain(mat(0x9a9ea1,.9,.32),14,.001,.2,.08),
  chain:grain(mat(0x55585b,.85,.42)),
  engine:grain(mat(0x161617,.35,.44,two),22,.004,.16,.16),fins:grain(mat(0x1a1a1b,.3,.55),20,.004,.2,.2),pipe:grain(mat(0x1b1a1a,.35,.5,two),16,.0025,.22,.22),
  black:grain(mat(0x131314,.02,.5,two),24,.003,.14,.12),rubber:grain(mat(0x1a1a1b,0,.72),14,.002,.16,.14),knob:grain(mat(0x1f1f20,0,.86),14,.006,.1,.22),
  cable:grain(mat(0x0e0e10,0,.42)),grip:grain(mat(0x151516,0,.8)),
  boot:grain(mat(0x4a1238,0,.46,two),14,.002,.1,.08),vinyl:grain(mat(0x4d143b,0,.5,two),15,.006,.1,.06),bag:grain(mat(0x421032,0,.44,two),13,.007,.14,.08),piping:grain(mat(0xd9601a,0,.6)),
  spring:grain(mat(0xb01c20,.1,.35)),gold:grain(mat(0xb09a62,.85,.34)),nylon:grain(mat(0xdedac6,0,.5,two),9,.002,.1),plate:grain(mat(0xe9e9e4,0,.42,two),14,.002,.12,.02),
  label:grain(mat(0xd9601a,.05,.35)),dark:grain(mat(0x09090a,0,.85,two)),lining:grain(mat(0x0c0c0d,0,.95,two)),
  red:new T.MeshPhysicalMaterial({color:0x8f0b13,roughness:.14,clearcoat:1,clearcoatRoughness:.05,emissive:0x3a0205,side:T.DoubleSide}),
  mirror:mat(0xf6f5ee,1,.1,{side:T.DoubleSide,emissive:0xfff3d6,emissiveIntensity:.1}),
  // Stand-ins, swapped for each bike's own material.
  paint:mat(0xffffff,0,.4,two),rim:mat(0xffffff),lamp:mat(0xff0000)
 }
}
// Soft shade where parts crowd together. Marks which cells of a coarse grid hold
// surface, blurs them, and darkens each vertex by what lies in front of it.
const CELL=.75,GX=52,GY=72,GZ=122,OX=-19.5,OY=-1,OZ=-45.75
function crowd(list){
 const full=new Float32Array(GX*GY*GZ),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3()
 for(const [root,shift] of list)for(const o of root.children){
  if(o.material.transparent)continue
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i+=3){
   a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2)
   if(shift)for(const v of [a,b,c])v.applyMatrix4(shift)
   const n=min(24,max(1,Math.ceil(max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/CELL)))
   for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){
    q.copy(a).multiplyScalar(1-(u+v)/n).addScaledVector(b,u/n).addScaledVector(c,v/n)
    const x=floor((q.x-OX)/CELL),y=floor((q.y-OY)/CELL),z=floor((q.z-OZ)/CELL)
    if(x>=0&&y>=0&&z>=0&&x<GX&&y<GY&&z<GZ)full[x+GX*(y+GY*z)]=1
   }
  }
 }
 const blur=(from,r)=>{
  let s=from
  for(const [step,n] of [[1,GX],[GX,GY],[GX*GY,GZ]]){
   const d=new Float32Array(s.length)
   for(let i=0;i<s.length;i++){
    if(floor(i/step)%n)continue
    let sum=0
    for(let k=0;k<min(r,n);k++)sum+=s[i+k*step]
    for(let k=0;k<n;k++){if(k+r<n)sum+=s[i+(k+r)*step];d[i+k*step]=sum/(2*r+1);if(k-r>=0)sum-=s[i+(k-r)*step]}
   }
   s=d
  }
  return s
 }
 const near=blur(blur(full,1),1),far=blur(blur(full,3),2)
 const read=(f,x,y,z)=>{
  x=(x-OX)/CELL-.5;y=(y-OY)/CELL-.5;z=(z-OZ)/CELL-.5
  const i=floor(x),j=floor(y),k=floor(z);if(i<0||j<0||k<0||i>GX-2||j>GY-2||k>GZ-2)return 0
  const u=x-i,v=y-j,w=z-k,n=i+GX*(j+GY*k),P=GX*GY
  const row=m=>f[m]*(1-u)+f[m+1]*u
  return (row(n)*(1-v)+row(n+GX)*v)*(1-w)+(row(n+P)*(1-v)+row(n+P+GX)*v)*w
 }
 const open=(p,n,s)=>{
  const at=d=>[p.x+n.x*d*s,p.y+n.y*d*s,p.z+n.z*d*s]
  return max(0,read(near,...at(1.9))-.1)*1.25+max(0,read(far,...at(4.2))-.07)*2.1
 }
 return (root,shift)=>{
  const turn=shift&&new T.Matrix3().getNormalMatrix(shift)
  for(const o of root.children){
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,col=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(n,i);if(shift){a.applyMatrix4(shift);b.applyMatrix3(turn)}
    // A thin sheet shows its open side, whichever way it was drawn.
    const v=max(.2,1-min(open(a,b,1),open(a,b,-1)*1.06+.02));col[i*3]=col[i*3+1]=col[i*3+2]=v
   }
   g.setAttribute('color',new T.BufferAttribute(col,3))
  }
 }
}
// Shade from a rule instead, for parts that turn or stretch.
function tint(root,rule){
 for(const o of root.children){
  const p=o.geometry.attributes.position,col=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++)col.fill(rule(p.getX(i),p.getY(i),p.getZ(i),o.material),i*3,i*3+3)
  o.geometry.setAttribute('color',new T.BufferAttribute(col,3))
 }
 return root
}

// ---- Shapes --------------------------------------------------------------------------
// Rounded polygon through its corners, for the edges of molded plastic.
const soft=(poly,r=.35,n=5)=>poly.flatMap((b,i)=>{
 const a=poly.at(i-1),c=poly[(i+1)%poly.length],q=b[2]??r
 const to=p=>{const d=hypot(p[0]-b[0],p[1]-b[1]),k=min(.48,q/d);return [b[0]+(p[0]-b[0])*k,b[1]+(p[1]-b[1])*k]}
 const u=to(a),v=to(c)
 return range(0,1,n).map(t=>[0,1].map(k=>(1-t)**2*u[k]+2*t*(1-t)*b[k]+t*t*v[k]))
})
const bounds=poly=>[0,1].flatMap(k=>[min(...poly.map(p=>p[k])),max(...poly.map(p=>p[k]))])
// A molded panel: a curved surface cut to an outline, with a rolled edge.
// place(a, b, sink) returns the point; sink moves it in behind the face.
function molded(p,m,outline,place,{roll=.5,step=.3,thick=.35}={}){
 // Even points round the outline, each with its inward direction.
 const corners=soft(outline,.35,8),dense=[]
 corners.forEach((a,i)=>{const b=corners[(i+1)%corners.length],n=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/(step*1.4)));if(hypot(b[0]-a[0],b[1]-a[1])>1e-4)for(let k=0;k<n;k++)dense.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
 const inner=(d,q,i)=>{
  const a=dense.at(i-1),b=dense[(i+1)%dense.length],l=hypot(b[0]-a[0],b[1]-a[1])||1,u=[(a[1]-b[1])/l,(b[0]-a[0])/l],s=turn;return [q[0]+u[0]*d*s,q[1]+u[1]*d*s]
 }
 const area=dense.reduce((s,a,i)=>{const b=dense[(i+1)%dense.length];return s+a[0]*b[1]-b[0]*a[1]},0),turn=area>0?1:-1
 const rim=range(0,PI/2,5).map(t=>{const r=dense.map((q,i)=>place(...inner(roll*(1-cos(t)),q,i),thick*(1-sin(t))));return [...r,r[0]]})
 sheet(p,m,rim)
 const face=dense.map((q,i)=>inner(roll,q,i)),[a0,a1,b0,b1]=bounds(face),n=q=>max(6,round(q/step))
 return mesh(p,facet((a,b)=>place(a,b,0),range(a0-.01,a1+.01,n(a1-a0)),range(b0-.01,b1+.01,n(b1-b0)),{keep:(a,b)=>within(face,a,b)}),m)
}
// Round tube whose radius changes along the way: [x, y, z, radius].
function flute(p,m,points,sides=28,steps=points.length*9){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'centripetal'),last=points.length-1
 const radius=curve(points.map((q,i)=>[i/last,q[3]])),frame=path.computeFrenetFrames(steps)
 const rows=range(0,1,steps).map((t,i)=>{
  const c=path.getPointAt(t),r=radius(path.getUtoTmapping(t))
  return range(0,2*PI,sides).map(a=>c.clone().addScaledVector(frame.normals[i],r*cos(a)).addScaledVector(frame.binormals[i],r*sin(a)).toArray())
 })
 return sheet(p,m,rows)
}
const bar=(p,m,r,...q)=>rope(p,m,r,q,12)
// Round part on an axis across the bike.
const across=(p,m,x,y,z,r,w,n=32)=>{const o=disc(p,m,x,y,z,r,w,n);o.rotation.set(0,0,PI/2);return o}
const bolt=(p,m,x,y,z,r=.3)=>{const s=Math.sign(x)||1;across(p,m,x,y,z,r,.28,6);across(p,m,x-s*.1,y,z,r*1.5,.12,16)}
// Extruded plate in the side plane: outline as [z, y], centred on x.
function plate(p,m,x,outline,thick,{holes=[],bevel=.05,r=.2}={}){
 const s=new T.Shape(soft(outline,r,4).map(([z,y])=>new T.Vector2(-z,y)))
 for(const [z,y,q] of holes){const h=new T.Path();h.absarc(-z,y,q,0,2*PI,true);s.holes.push(h)}
 const g=new T.ExtrudeGeometry(s,{depth:max(.01,thick-2*bevel),bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:8,bevelEnabled:bevel>0})
 g.translate(0,0,-thick/2+bevel);g.rotateY(PI/2);return mesh(p,g,m,x,0,0)
}
// A body cut from flat faces with rounded edges, as the real moldings are. Each
// face is [normal, point on it]; faces that lean sideways are mirrored.
const both=faces=>faces.flatMap(([n,q])=>{const l=hypot(...n),u=n.map(v=>v/l),h=u.reduce((s,v,i)=>s+v*q[i],0);return u[0]?[[...u,h],[-u[0],u[1],u[2],h]]:[[...u,h]]})
function solid(p,m,faces,{r=.35,sink=0,keep,size=.8}={}){
 const list=both(faces).map(([a,b,c,h])=>({n:new T.Vector3(a,b,c),h:h-r-sink})),corners=[]
 const u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3()
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)for(let k=j+1;k<list.length;k++){
  const [a,b,c]=[list[i],list[j],list[k]],d=a.n.dot(u.crossVectors(b.n,c.n));if(abs(d)<1e-5)continue
  const q=new T.Vector3().addScaledVector(u,a.h).addScaledVector(v.crossVectors(c.n,a.n),b.h).addScaledVector(w.crossVectors(a.n,b.n),c.h).multiplyScalar(1/d)
  if(list.some(f=>f.n.dot(q)>f.h+1e-4))continue
  const same=corners.find(o=>o.q.distanceTo(q)<1e-3),s=same??{q,on:new Set()};if(!same)corners.push(s);for(const x of [i,j,k])s.on.add(x)
 }
 const xyz=[],nor=[]
 // Triangles split until small enough to cut and shade, then trimmed.
 const emit=(...t)=>{
  let far=0,at=0;for(let i=0;i<3;i++){const d=t[i][0].distanceTo(t[(i+1)%3][0]);if(d>far){far=d;at=i}}
  if(far>size){const a=t[at],b=t[(at+1)%3],c=t[(at+2)%3],q=[a[0].clone().lerp(b[0],.5),a[1].clone().add(b[1]).normalize()];emit(a,q,c);emit(q,b,c);return}
  let loop=t
  if(keep){
   const f=t.map(([q])=>keep(q.x,q.y,q.z));loop=[]
   t.forEach((a,i)=>{const b=t[(i+1)%3],g=f[i],h=f[(i+1)%3];if(g>0)loop.push(a);if(g>0!==h>0){const k=g/(g-h);loop.push([a[0].clone().lerp(b[0],k),a[1].clone().lerp(b[1],k).normalize()])}})
  }
  for(let i=2;i<loop.length;i++)for(const [q,n] of [loop[0],loop[i-1],loop[i]]){xyz.push(q.x,q.y,q.z);nor.push(n.x,n.y,n.z)}
 }
 const out=(q,n)=>[q.clone().addScaledVector(n,r),n]
 const quad=(a,b,c,d)=>{
  // Wind outward.
  const f=u.subVectors(b[0],a[0]).cross(v.subVectors(c[0],a[0])).dot(a[1])
  if(f>0){emit(a,b,c);emit(a,c,d)}else{emit(a,c,b);emit(a,d,c)}
 }
 const tri=(a,b,c)=>u.subVectors(b[0],a[0]).cross(v.subVectors(c[0],a[0])).dot(a[1])>0?emit(a,b,c):emit(a,c,b)
 const round3=5,arc=(a,b)=>range(0,1,round3).map(t=>a.clone().lerp(b,t).normalize())
 list.forEach((f,i)=>{
  const ring=corners.filter(c=>c.on.has(i));if(ring.length<3)return
  const mid=ring.reduce((s,c)=>s.add(c.q),new T.Vector3()).multiplyScalar(1/ring.length),ex=ring[0].q.clone().sub(mid).normalize(),ey=new T.Vector3().crossVectors(f.n,ex)
  const turn=c=>Math.atan2(c.q.clone().sub(mid).dot(ey),c.q.clone().sub(mid).dot(ex));ring.sort((a,b)=>turn(a)-turn(b))
  for(let k=2;k<ring.length;k++)tri(out(ring[0].q,f.n),out(ring[k-1].q,f.n),out(ring[k].q,f.n))
  ring.forEach((a,k)=>{
   const b=ring[(k+1)%ring.length],j=[...a.on].find(x=>x>i&&b.on.has(x));if(j===undefined)return
   const ns=arc(f.n,list[j].n);for(let s=1;s<ns.length;s++)quad(out(a.q,ns[s-1]),out(b.q,ns[s-1]),out(b.q,ns[s]),out(a.q,ns[s]))
  })
 })
 for(const c of corners){
  const ns=[...c.on].map(i=>list[i].n),mid=ns.reduce((s,n)=>s.add(n),new T.Vector3()).normalize(),ex=ns[0].clone().addScaledVector(mid,-ns[0].dot(mid)).normalize(),ey=new T.Vector3().crossVectors(mid,ex)
  ns.sort((a,b)=>Math.atan2(a.dot(ey),a.dot(ex))-Math.atan2(b.dot(ey),b.dot(ex)))
  ns.forEach((n,i)=>{
   const edge=arc(n,ns[(i+1)%ns.length])
   for(let s=1;s<edge.length;s++)for(let t=0;t<3;t++){
    const at=(e,t)=>out(c.q,e.clone().lerp(mid,t/3).normalize());t<2?quad(at(edge[s-1],t),at(edge[s],t),at(edge[s],t+1),at(edge[s-1],t+1)):tri(at(edge[s-1],2),at(edge[s],2),out(c.q,mid))
   }
  })
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2))
 return mesh(p,g,m)
}
// Where a ray across the bike meets the right side of such a body.
const flankOf=faces=>{const list=both(faces).filter(f=>f[0]>1e-6);return (z,y)=>min(...list.map(([a,b,c,h])=>(h-b*y-c*z)/a))}
// The same for a finished mesh, rounded edges included.
const sideOf=g=>{
 const p=g.attributes.position.array,t=[]
 for(let i=0;i<p.length;i+=9)if(max(p[i],p[i+3],p[i+6])>0)t.push(p.slice(i,i+9))
 return (z,y)=>{
  let best
  for(const q of t){
   const d=(q[4]-q[1])*(q[8]-q[2])-(q[7]-q[1])*(q[5]-q[2]);if(abs(d)<1e-9)continue
   const u=((y-q[1])*(q[8]-q[2])-(q[7]-q[1])*(z-q[2]))/d,v=((q[4]-q[1])*(z-q[2])-(y-q[1])*(q[5]-q[2]))/d
   if(u>-1e-4&&v>-1e-4&&u+v<1.0002)best=max(best??-99,q[0]+(q[3]-q[0])*u+(q[6]-q[0])*v)
  }
  return best
 }
}
// Skin lofted along a path in the side plane: stations of [z, y, half width, drop].
// `shift` slides the edges along the path, for a pointed or rounded end.
// profile(a, station) returns [out 0-1, down 0-1] for a = 0 centre to 1 edge.
function skin(p,m,stations,profile,{across:n=36,steps=60,lip=.11,shift=()=>0}={}){
 const last=stations.length-1,at=[0,1,2,3].map(k=>curve(stations.map((s,i)=>[i/last,s[k]])))
 const point=(t,u)=>{
  const a=abs(u);t=max(0,min(1,t+shift(a,t)))
  const [z,y,w,d]=at.map(f=>f(t)),dz=at[0](min(1,t+.005))-at[0](max(0,t-.005)),dy=at[1](min(1,t+.005))-at[1](max(0,t-.005)),l=hypot(dz,dy)
  const [o,h]=profile(a,t);return [Math.sign(u)*w*o,y-dz/l*h*d,z+dy/l*h*d]
 }
 const us=range(-1,1,n),ts=range(0,1,steps)
 sheet(p,m,ts.map(t=>us.map(u=>point(t,u))))
 if(lip)rope(p,m,lip,[...ts.slice().reverse().map(t=>point(t,-1)),...us.map(u=>point(0,u)),...ts.map(t=>point(t,1)),...us.slice().reverse().map(u=>point(1,u))],7)
 return point
}
const nut=(p,m,x,y,z,r,l,turn=[0,0,0],n=6)=>{const o=mesh(p,new T.CylinderGeometry(r,r,l,n),m,x,y,z);o.rotation.set(...turn);return o}

// Wound spring: a thin wire through many points needs few sides.
const coil=(p,m,r,points,sides=5)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),points.length*2,r,sides,false),m)

// ---- Lettering, drawn as strokes on a grid with y up -----------------------------
const glyphs={
 H:[1.3,[[.2,0],[.2,1.42]],[[1.08,1.42],[1.08,0]],[[.2,.74],[1.08,.74]]],
 D:[1.2,[[.2,0],[.2,1.42],[.5,1.42],['q',1.08,1.42,1.08,.72],['q',1.08,0,.5,0],[.2,0]]],
 C:[1.2,[[1.08,1.14],['q',.96,1.44,.62,1.44],['q',.14,1.42,.14,.72],['q',.14,0,.62,-.02],['q',.96,0,1.08,.28]]],
 c:[.92,[[.84,.84],['q',.74,1.02,.5,1.02],['q',.14,1.02,.14,.5],['q',.14,.02,.5,.02],['q',.74,.02,.84,.2]]],
 ' ':[.5],
 o:[1.08,[[.5,.02],['q',.14,.02,.14,.5],['q',.14,1.02,.52,1.02],['q',.9,1.02,.9,.52],['q',.9,.02,.5,.02]]],
 e:[1.02,[[.16,.54],[.86,.54],['q',.86,1.02,.5,1.02],['q',.14,1.02,.14,.5],['q',.14,.02,.52,.02],['q',.76,.02,.86,.18]]],
 f:[.72,[[.26,0],[.26,1.1],['q',.28,1.46,.66,1.42]],[[.04,.92],[.6,.92]]],
 l:[.5,[[.24,1.44],[.24,.2],['q',.24,.02,.44,.02]]],
 y:[1,[[.14,1.04],[.5,.1]],[[.86,1.04],[.44,-.24],['q',.36,-.42,.1,-.38]]],
 K:[1.15,[[.2,0],[.2,1.42]],[[1.02,1.42],[.32,.66]],[[.5,.82],[1.06,0]]],
 a:[1.08,[[.14,.82],['q',.2,1.02,.52,1.02],['q',.9,1.02,.9,.7],[.9,0]],[[.9,.6],[.44,.6],['q',.14,.58,.14,.3],['q',.14,.02,.44,.02],['q',.78,.04,.9,.3]]],
 w:[1.46,[[.1,1.04],[.4,.06],[.74,.98],[1.08,.06],[1.38,1.04]]],
 s:[.96,[[.84,.84],['q',.72,1.02,.46,1.02],['q',.14,1,.16,.76],['q',.18,.58,.5,.54],['q',.84,.48,.84,.27],['q',.82,.02,.46,.02],['q',.16,.02,.1,.24]]],
 k:[1,[[.2,0],[.2,1.42]],[[.86,1.04],[.3,.5]],[[.46,.62],[.92,0]]],
 i:[.5,[[.25,0],[.25,1.04]],[[.25,1.2],[.25,1.46]]],
 u:[1.04,[[.18,1.04],[.18,.34],['q',.2,.02,.5,.02],['q',.84,.04,.84,.4]],[[.84,1.04],[.84,0]]],
 n:[1.04,[[.18,0],[.18,1.04]],[[.18,.62],['q',.2,1.02,.54,1.02],['q',.84,1,.84,.68],[.84,0]]],
 t:[.7,[[.3,1.36],[.3,.3],['q',.3,.03,.62,.05]],[[.04,.98],[.62,.98]]],
 r:[.7,[[.18,0],[.18,1.04]],[[.18,.58],['q',.22,1,.64,.98]]],
 '-':[.62,[[.08,.52],[.52,.52]]],
 2:[1.06,[[.12,1.02],[.12,1.2],['q',.14,1.4,.36,1.4],[.7,1.4],['q',.92,1.4,.92,1.18],[.92,.92],['q',.92,.76,.7,.74],[.34,.7],['q',.12,.66,.12,.44],[.12,.02],[.96,.02]]],
 0:[1.06,[[.12,.24],[.12,1.18],['q',.12,1.4,.34,1.4],[.7,1.4],['q',.92,1.4,.92,1.18],[.92,.24],['q',.92,.02,.7,.02],[.34,.02],['q',.12,.02,.12,.24],[.12,.6]]]
}
function script(c,text,x,y,w,size,strokes,lean=0){
 const total=[...text].reduce((n,k)=>n+glyphs[k][0],0),k=w/total
 for(const [color,weight] of strokes){
  c.strokeStyle=color;c.lineWidth=weight;c.lineCap='butt';c.lineJoin='round'
  if(weight>.4)c.lineCap='round'
  let at=0
  for(const l of text){
   const [step,...lines]=glyphs[l]
   c.save();c.translate(x+at*k,y);c.transform(1,0,lean,1,0,0);c.scale(k,size)
   for(const line of lines){c.beginPath();line.forEach((q,i)=>q[0]==='q'?c.quadraticCurveTo(...q.slice(1)):i?c.lineTo(...q):c.moveTo(...q));c.stroke()}
   c.restore();at+=step
  }
 }
}
// The badge on the side plates: a cricket seen from above, two units wide.
function cricket(c){
 const egg=(x,y,a,b,turn,k)=>{c.fillStyle=k;c.beginPath();c.ellipse(x,y,a,b,turn,0,2*PI);c.fill()}
 const line=(w,...q)=>{c.strokeStyle='#2a1022';c.lineWidth=w;c.lineCap=c.lineJoin='round';for(const s of [-1,1]){c.beginPath();for(const [x,y] of q)c.lineTo(s*x,y);c.stroke()}}
 // Feelers, two pairs of short legs and the long folded jumping legs.
 line(.05,[.1,.7],[.3,.92],[.72,.98]);line(.08,[.1,.4],[.52,.5],[.72,.76]);line(.08,[.1,.14],[.58,.14],[.84,-.04])
 line(.17,[.16,-.1],[.62,.3]);line(.08,[.62,.3],[.6,-.62],[.8,-.92]);line(.05,[.08,-.7],[.2,-1])
 egg(0,-.24,.29,.6,0,'#4a1238')
 for(const s of [-1,1])egg(s*.12,-.2,.14,.52,s*.08,'#149c98')
 egg(0,.38,.27,.2,0,'#d9601a');egg(0,.62,.22,.18,0,'#4a1238');for(const s of [-1,1])egg(s*.15,.68,.07,.07,0,'#f3f4f6')
}

// ---- Bodywork ----------------------------------------------------------------------
// Half sections run from the top centre round the side to the bottom centre, as
// fractions of the width and height of each station.
const sectionOf=points=>{const last=points.length-1,u=curve(points.map((q,i)=>[i/last,q[0]])),v=curve(points.map((q,i)=>[i/last,q[1]]));return t=>[u(t),v(t)]}
// ---- Tank and seat -------------------------------------------------------------------
const tankFaces=[
 [[0,1,0],[0,42.1,0]],[[0,.74,-.67],[0,42,-7.7]],[[0,.12,-1],[0,37,-12.1]],[[0,-.44,-.9],[0,36.4,-11.9]],[[0,-1,.02],[0,30.45,-3]],
 [[0,.66,.75],[0,42.05,-3.4]],[[0,-.75,.66],[0,30.9,5.1]],
 // Flank under the shoulder, shoulder, front cheek, nose cheek, tucked belly.
 [[1,.1,.2],[6.75,35.2,-7.4]],[[1,.62,.1],[6.75,35.6,-7.4]],[[1,.2,-.72],[6.7,35,-8.1]],[[1,.22,-1.9],[5.1,36,-10.4]],[[1,-.5,.1],[6.5,32.6,-6]],[[.8,1.6,-.2],[3.5,41.9,-6]]
]
const tankFlank=flankOf(tankFaces)
// The lower front of each side steps in behind a molded edge.
const STEP=[[-5,29],[-5.9,32.9],[-6.6,33.5],[-9.2,33.2],[-13.4,36.2],[-14,29]]
let tankSkin
function tankSide(z,y,e,lift){
 tankSkin??=sideOf(solid(new T.Group(),null,tankFaces,{r:.85,size:99}).geometry)
 return [e*((tankSkin(z,y)??tankFlank(z,y)-.4)+lift),y+lift*.2,z]
}
function tank(p,m){
 // Which side of the step a point is on, seen from the side.
 const edge=(x,y,z)=>-within(STEP,z,y)
 solid(p,m.paint,tankFaces,{r:.85,keep:edge,size:1.3});solid(p,m.paint,tankFaces,{r:.85,sink:.24,keep:(x,y,z)=>1-edge(x,y,z),size:1.3})
 for(const e of [-1,1]){
  // The molded step itself, rounded over from the upper surface.
  const line=soft(STEP.slice(0,5).map(q=>[...q,.35]),.35,5).filter(([z,y])=>y>30.9&&z>-11.4)
  rope(p,m.paint,.085,line.map(([z,y])=>tankSide(z,y,e,.0)),6)
  // Welded seam round the belly.
  rope(p,m.paint,.055,range(-4.4,4.2,36).map(z=>tankSide(z,31.7+.02*z,e,.01)),6)
  decal(p,(x,y)=>{const u=e<0?x:7.4-x;return tankSide(-6.4+u,34.7+y-u*.05,e,.05)},7.4,3.1,c=>{
   c.scale(.8,.8);script(c,'Dirt Cricket',.45,1.8,8.2,1.02,[['#f3f4f6',.6],['#4a1238',.35]])
   script(c,'200',5.2,.36,2.9,.72,[['#f3f4f6',.62],['#d9601a',.33]])
  },{px:90,n:36,k:16})
  // Mounting bolt through a washer at the nose.
  const [x,y,z]=tankSide(-10.9,37.5,e,0),o=group(p,x+e*.1,y,z-.1);o.rotation.set(0,e*-.95,0)
  disc(o,m.rubber,0,0,-.05,.62,.2,24);disc(o,m.chrome,0,0,-.16,.46,.1,24);disc(o,m.steel,0,0,-.28,.27,.2,6)
 }
 // Cap with its ribbed rim and the breather hose to the steering head.
 const cap=group(p,0,42.05,-5.75)
 const flat=(m,y,r,h,n=36)=>mesh(cap,new T.CylinderGeometry(r,r*1.02,h,n),m,0,y,0)
 flat(m.black,.12,1.5,.3);flat(m.black,.55,1.42,.7);flat(m.black,.93,1.25,.12);flat(m.black,1.02,.42,.2,18)
 for(let i=0;i<30;i++){const a=i*PI/15;box(cap,m.black,1.44*cos(a),.55,1.44*sin(a),.13,.62,.13,.04).rotation.y=-a}
 tube(p,m.cable,.13,[[0,43.1,-5.75],[.1,44.4,-6.1],[.5,45,-7.4],[.7,43.8,-9],[.6,41.4,-10]])
 // Fuel tap and its line to the carburetor.
 box(p,m.alloy,-2.9,30,-1.9,1.1,1.2,1.3,.2);across(p,m.black,-3.7,29.8,-1.9,.42,.5,16);box(p,m.black,-3.95,29.4,-1.9,.2,1.1,.4,.08);tube(p,m.cable,.15,[[-2.9,29.3,-1.6],[-2.8,28,-.6],[-.6,26.4,.6],[1.2,24.4,1.6]])
}
const seatTop=curve([[-.2,38.3],[.7,38.35],[2.8,37.4],[6.6,36.6],[10.9,36.5],[15.2,37.25],[19.5,38.35],[22.8,39.15],[24,39],[24.7,38.2]])
const seatLow=curve([[-.2,37.7],[.9,36.7],[3,34.4],[5,32.1],[6,31.2],[7.2,30.95],[11,31.55],[15.2,32.8],[19.5,34.3],[23.5,35.6],[24.7,36.4]])
const seatWide=curve([[-.2,3.1],[1,4],[4,4.9],[9,5.35],[14,5.4],[20,5.3],[24,5],[24.7,4.6]])
const seatShape=sectionOf([[0,1],[.35,.998],[.6,.985],[.76,.95],[.86,.88],[.92,.77],[.955,.6],[.985,.35],[1,.1],[.985,.02],[.93,-.01],[.7,-.01],[0,.02]])
function seatAt(z,t,e=1,lift=0){
 const [u,v]=seatShape(t),a=seatTop(z),b=seatLow(z)
 return [e*(u*seatWide(z)+lift*(t>.3?1:0)),b+(a-b)*v+lift*(t<.45?1:0),z]
}
function seatSide(z,y,e,lift){let a=.3,b=.76,t=.5;for(let i=0;i<20;i++){t=(a+b)/2;seatAt(z,t)[1]>y?a=t:b=t}return seatAt(z,t,e,lift)}
function seat(p,m){
 const ts=range(0,1,52),zs=range(-.2,24.7,64)
 for(const e of [-1,1]){
  const rows=zs.map(z=>ts.map(t=>seatAt(z,t,e)))
  for(const [end,mid,push] of [[0,[0,38,0],-1],[1,[0,37.2,24.6],1]]){
   const edge=end?rows.at(-1):rows[0],more=[.96,.8,.4].map((k,i)=>edge.map(q=>q.map((v,j)=>mid[j]+(v-mid[j])*k+(j===2?push*[.12,.24,.3][i]:0))))
   end?rows.push(...more):rows.unshift(...more.reverse())
  }
  sheet(p,m.vinyl,rows)
  // Stitched seam where the top cover meets the sides, and the bottom welt.
  rope(p,m.vinyl,.07,zs.slice(1).map(z=>seatAt(z,.4,e,.01)),6);rope(p,m.black,.11,zs.slice(2).map(z=>seatAt(z,.77,e,.0)),6)
  decal(p,(x,y)=>{const z=e<0?14.9+x:23.9-x;return seatSide(z,33.05+y*.96+(z-14.9)*.33,e,.05)},9,3.5,c=>{c.translate(.3,.35);c.scale(.95,.92);word(c,'DIRT CRICKET',.1,.5,8.4,2,'#f3efe6',{weight:.2,lean:.16})},{px:64,n:26,k:14})
 }
 // Tool bag strapped on the rear fender: soft, a little slumped, with a zipped lid.
 const bag=group(p,0,39.5,28.55);bag.rotation.x=-.02
 const wave=(a,y)=>1+.012*sin(a*5+y*2)+.01*sin(a*9-y*3)
 const oval=(t,n=6)=>{const c=cos(t),s=sin(t),k=(abs(c)**n+abs(s)**n)**(-1/n);return [c*k,s*k]}
 const shell=(rows,grow=0)=>sheet(bag,m.bag,rows.map(([y,k])=>range(0,2*PI,72).map(t=>{const [a,b]=oval(t),q=k*wave(t,y);return [a*(4.4+grow)*q,y+.1*cos(a*1.6)*(y>0?1:0)-.08*b*b*(y>0?1:0),b*(4.2+grow)*q]})))
 shell([[-1.6,.6],[-1.6,.93],[-1.5,.99],[-1.1,1.005],[-.3,1.012],[.45,1]]);shell([[.42,1],[.44,1.018],[.6,1.022],[1.1,1.012],[1.4,.995],[1.52,.95],[1.6,.8],[1.63,.4],[1.63,.01]],.02)
 rope(bag,m.piping,.09,range(0,2*PI,72).map(t=>{const [a,b]=oval(t);return [a*4.42*1.02,.46-.08*b*b,b*4.22*1.02]}),6)
 for(const x of [-2.5,2.5]){
  sheet(bag,m.black,[[-1.5,4.32],[.2,4.4],[1.2,4.4],[1.6,4.1],[1.66,3],[1.66,-3],[1.6,-4.1],[1.2,-4.4],[-1.5,-4.32]].map(([y,z])=>[x-.42,x+.42].map(q=>[q,y,z])))
  box(bag,m.chrome,x,.1,4.48,1.05,.7,.1,.04);box(bag,m.black,x,.1,4.52,.7,.36,.1,.02)
 }
}

// ---- Side panels -----------------------------------------------------------------------
const TOP=[[7.1,30.75],[14.6,32.25],[18.7,33.7],[19.4,33.2,.25],[20.2,33.25,.25],[20.7,34.2,.3],[23.8,34.5,1.4],[25.8,33.2,1.6],[27.6,29.6,2],[27.3,27.2,1.6],[25.6,26,1.6],[20.7,24.35,1],[19.1,24.6,1]]
const SIDE={[-1]:[[4.1,30.75,.4],[5.7,31,.5],...TOP,[16.6,26.8,1.5],[14.6,27.7,.8],[12.9,27.75,.6],[7.4,29.3,.8],[4.6,29.85,.45]],1:[[3.7,30.5,.6],[5.4,31.1,.5],...TOP,[17.2,26.6,1],[16.2,27.3,.8],[6.4,27.5,.7],[3.4,29.2,.7]]}
const PLATE=[[14.9,31.6,.9],[18.9,33.15,.3],[19.5,32.75,.25],[20.3,32.8,.25],[20.95,33.75,.4],[23.6,34,1.5],[25.4,32.8,1.6],[27.1,29.5,2],[26.8,27.4,1.5],[25.2,26.4,1.4],[20.8,24.85,.8],[19.5,25.1,.9],[17.3,27.3,1.2]]
const COVER=[[.8,29.3,.6],[4.7,29.2,1.5],[13,27.5,.5],[9.7,21.2,.8],[3.6,20.5,.7]]
const flank=(z,y)=>4.95+1.55*smooth(2,15,z)-.8*smooth(20,28.5,z)+.35*sin((y-20)*.26)-.012*max(0,28-y)**2
function sides(p,m){
 for(const e of [-1,1]){
  molded(p,m.paint,SIDE[e],(z,y,s)=>[e*(flank(z,y)-s),y,z],{thick:.45,roll:.3,step:.36})
  // White number plate standing just proud of the green.
  molded(p,m.plate,PLATE,(z,y,s)=>[e*(flank(z,y)+.15-s),y,z],{thick:.1,roll:.16,step:.55})
  decal(p,(x,y)=>{const z=20.3+x,Y=26.9+y;return [e*(flank(z,Y)+.2),Y,z]},4.6,4.6,c=>{c.translate(2.3,2.3);c.scale(2.05,2.05);cricket(c)},{px:90,n:16,k:16})
  const stud=(z,y,r=.3)=>{const x=flank(z,y);across(p,m.black,e*(x+.03),y,z,r*1.35,.12,20);across(p,m.steel,e*(x+.1),y,z,r,.14,18);across(p,m.dark,e*(x+.18),y,z,r*.42,.02,6)}
  stud(e<0?14.6:8.6,e<0?28.4:28.9);stud(19.75,33.75,.24);stud(20.8,29.2,.2)
 }
 molded(p,m.black,COVER,(z,y,s)=>[-(5.1-s+.03*(z-1)),y,z],{thick:.45,roll:.3,step:.24})
 rope(p,m.black,.07,[...soft(COVER.map(([z,y,r])=>[z+(6.2-z)*.07,y+(25.4-y)*.09,r]),.5,5)].concat([[1.2,28.8]]).slice(0,-1).map(([z,y])=>[-(5.12+.03*(z-1)),y,z]),6)
 for(const [z,y] of [[1.7,28.3],[11.2,26.6],[4,21.2],[9.1,21.8]]){across(p,m.steel,-5.18-.03*z,y,z,.26,.14,20);across(p,m.dark,-5.26-.03*z,y,z,.1,.02,6)}
 // Airbox and electrics fill the middle, dark behind the panels.
 box(p,m.lining,-.4,25,7,8.4,7.4,9.6,1);box(p,m.lining,0,29.6,14,7.6,4.4,14,.8);box(p,m.lining,-.5,31.5,21,7,3,6,.6)
}

// ---- Rear fender -------------------------------------------------------------------------
const TAIL=[[23.6,37.75,4.55,2.3],[27,37.9,4.6,3.4],[29.4,37.95,4.6,4.3],[31.6,37.95,4.55,4.1],[33.6,37.7,4.45,3.3],[35.2,36.7,4.35,2.75],[37.2,34.9,4.25,2.1],[38.8,33.5,4.1,1.5],[40.2,32.5,3.8,.9],[41.6,32,3.2,.35]]
function tail(p,m){
 const at=skin(p,m.paint,TAIL,a=>a<.7?[a/.7*.94,.012+.05*(a/.7)**4]:[.94+.06*sin((a-.7)/.3*PI/2),.062+.938*((a-.7)/.3)**1.25],{across:52,steps:70,lip:.1,shift:(a,t)=>-.06*a*a*smooth(.8,1,t)})
 // Pressed ribs along the top.
 for(const u of [-.42,.42])rope(p,m.paint,.13,range(.05,.52,20).map(t=>at(t,u)),8)
 // Angular tail lamp down the slope.
 const lamp=(m2,k,lift)=>{
  const side=[[34.3,37.75],[36.3,37.35],[37.75,36.2],[38.5,34.6],[38.2,33.7]],low=[[34.3,37.2],[35.2,36.4],[36.4,35.3],[37.6,34.2],[38.2,33.6]],rows=[]
  for(let i=0;i<5;i++){const w=2.7*k*[.93,1,1.02,1,.95][i];rows.push([[-w,low[i][1],low[i][0]],[-w,(side[i][1]*2+low[i][1])/3+lift,(side[i][0]*2+low[i][0])/3+lift],[-w*.86,side[i][1]+lift,side[i][0]+lift],[w*.86,side[i][1]+lift,side[i][0]+lift],[w,(side[i][1]*2+low[i][1])/3+lift,(side[i][0]*2+low[i][0])/3+lift],[w,low[i][1],low[i][0]]])}
  rows.push(rows.at(-1).map(([x])=>[x,33.6,38.1]));rows.unshift(rows[0].map(([x])=>[x,37.3,34.2]));return sheet(p,m2,rows,true)
 }
 lamp(m.black,1.02,-.42);lamp(m.red,1,.06)
 box(p,m.lamp,0,35.9,36.6,2,.7,1.4,.2).rotation.x=.75
 for(let i=0;i<9;i++){const t=i/8,z=36.4+1.9*t,y=37.35-2.6*t**1.15;box(p,m.red,0,y,z,4.3,.05,.07)}
 // Grab rail each side of the tail, with its bolt.
 for(const e of [-1,1]){
  tube(p,m.frame,.3,[[e*4.9,35.7,23],[e*5,35.95,26.5],[e*4.95,35.95,30.7]]);bar(p,m.frame,.28,[e*4.9,33.6,25],[e*4.95,35.8,30.6])
  plate(p,m.frame,e*4.95,[[30,36.4,.3],[31.4,36.3,.4],[31.3,35.4,.4],[29.8,35.4,.3]],.2);across(p,m.steel,e*5.15,35.9,30.7,.3,.3,6)
 }
}
// ---- Front fender, sprung with the bars -----------------------------------------------------
const MUD=[[-35.3,30.4,4,.9],[-33.6,32.55,4.35,1.5],[-31,34.95,4.55,2],[-27.6,36.45,4.6,2.25],[-23.4,36.95,4.45,2.35],[-19.6,36.35,3.4,2],[-16.2,35,2.35,1.6],[-13.3,32.6,2.35,1.6],[-11.3,29.2,2.9,1.75],[-10.2,25.6,3.25,1.7],[-9.7,22.3,3.3,1.3]]
function mudguard(p,m){
 // Raised spine between two creases, shoulders falling away, rolled edges.
 const spine=t=>smooth(.0,.12,t)*(1-smooth(.5,.62,t))+.75*smooth(.7,.8,t)
 const at=skin(p,m.paint,MUD,(a,t)=>{
  const s=.34*spine(t),rise=a<.36?0:a<.46?s*(a-.36)/.1:s
  return [a<.86?a/.86*.965:.965+.035*sin((a-.86)/.14*PI/2),-.1+rise*.8+.34*max(0,a-.3)**1.15+(a>.86?.36*((a-.86)/.14)**1.4:0)]
 },{across:48,steps:76,lip:.085,shift:(a,t)=>.075*a**1.7*max(0,1-t/.5)**1.4})
 for(const x of [-.5,.5])for(const t of [.5,.565]){const [a,b,c]=at(t,x);nut(p,m.chrome,a,b+.12,c,.34,.2,[.2,0,0]);nut(p,m.steel,a,b+.05,c,.55,.08,[.2,0,0],20)}
}

// ---- Headlight shell ---------------------------------------------------------------------------
const LENS=[[-2.25,41.35,.4],[2.25,41.35,.4],[2.4,45,.4],[-2.4,45,.4]],LAMP=-17.2
const maskFaces=[
 [[0,.03,-1],[0,43,LAMP-.05]],[[1,.1,-.3],[3.05,43,LAMP]],[[1,-.3,-.42],[2.95,41,LAMP]],[[0,.88,-.48],[0,45.3,LAMP]],
 [[0,-.86,-.52],[0,40.75,LAMP]],[[.5,.7,-.4],[2.95,45.25,LAMP]],[[.6,-.7,-.4],[2.75,40.9,LAMP]],[[0,0,1],[0,0,-6]]
]
function mask(p,m){
 const lens=soft(LENS,.4)
 // Body round the lamp, open at the back where the fork passes.
 solid(p,m.paint,maskFaces,{r:.3,size:.8,keep:(x,y,z)=>min(z<LAMP+.5?-within(lens,x,y):1,legZ(y)-2.3-z,y>44?max(-14.3-z,44.6-y):1)})
 for(const e of [-1,1]){
  // Leg down each side to the lower clamp, with a return along the fork.
  const leg=(u,y)=>{const t=(40.6-y)/4.9;return [e*(3.2-.3*t-.95*(1-min(1,u*2.2))),y,-16.45+.7*t+max(0,u-.455)*2.6]}
  sheet(p,m.paint,range(35.7,41.6,12).map(y=>range(0,1,18).map(u=>leg(u,y))))
  sheet(p,m.paint,range(35.7,41.6,6).map(y=>[leg(0,y),[e*2.1,y,-15.7+.6*(40.6-y)/4.9]]))
  nut(p,m.chrome,e*2.35,36.25,-16.05,.3,.2,[PI/2,0,0]);nut(p,m.black,e*2.35,36.25,-15.98,.5,.12,[PI/2,0,0],20)
 }
 // Cross piece under the open window.
 sheet(p,m.paint,[[36.9,-15.75],[36.85,-16],[35.8,-15.9],[35.5,-15.3]].map(([y,z])=>range(-2.9,2.9,6).map(x=>[x,y,z])))
 // Visor: a flat sloping board with turned-down edges, and its white plate.
 const deep=t=>[LAMP-.15+(t<.5?0:0)+7.4*t,45.62+3.55*t-.35*t*t],half=t=>2.95+1.75*t**.8
 const board=(t,u,lift=0)=>{const a=abs(u),[z,y]=deep(t),w=half(t),d=a>.86?((a-.86)/.14)**1.6:0;return [Math.sign(u)*w*(a<.86?a/.86*.96:.96+.04*sin((a-.86)/.14*PI/2)),y+.22*(1-(a/.86)**2)*(a<.86?1:0)-.75*d+lift,z+.3*d-lift*.5]}
 const us=range(-1,1,40),ts=range(0,1,26),tip=(t,u)=>board(t-.13*abs(u)**5*smooth(.75,1,t),u)
 sheet(p,m.paint,ts.map(t=>us.map(u=>tip(t,u))))
 rope(p,m.paint,.09,[...ts.map(t=>tip(t,-1)),...us.map(u=>tip(1,u)),...ts.slice().reverse().map(t=>tip(t,1))],7)
 const pane=soft([[-.68,.09,.06],[.68,.09,.06],[.76,.72,.1],[.5,.93,.12],[-.5,.93,.12],[-.76,.72,.1]],.08)
 mesh(p,facet((u,t)=>board(t,u,.07),range(-.8,.8,36),range(.05,.97,24),{keep:(u,t)=>within(pane,u,t)*4}),m.plate)
 // Lamp: black rim, bright pressed reflector, bulb with its hood, fluted glass.
 const loop=[...lens,lens[0]]
 sheet(p,m.paint,[0,.35].map(d=>loop.map(([x,y])=>[x*(1-d*.06),y,LAMP-.02+d])));rope(p,m.black,.13,loop.map(([x,y])=>[x*.975,43.2+(y-43.2)*.975,LAMP+.1]),8)
 const bowl=(x,y)=>LAMP+.35+1.9*(1-min(1,(x/2.6)**2*.8+((y-43.2)/2.3)**2*.8))
 sheet(p,m.mirror,range(41.3,45.05,22).map(y=>range(-2.4,2.4,26).map(x=>[x,y,bowl(x,y)+(abs(y-43.2)<.55?-.25:0)])))
 disc(p,m.mirror,0,43.2,LAMP+1.2,.34,.8,20);mesh(p,new T.SphereGeometry(.3,16,12),m.plate,0,43.2,LAMP+.85)
 const glass=sheet(p,lensGlass,range(41.3,45.05,8).map(y=>range(-2.3,2.3,20).map(x=>[x,y,LAMP-.02-.16*(1-(x/2.4)**2)])));glass.castShadow=false
 for(let i=-6;i<=6;i++){const o=box(p,lensGlass,i*.32,43.2,LAMP-.02,.05,3,.06);o.castShadow=false}
 for(const [x,y] of [[-2.05,44.75],[2.05,41.6],[-2,41.6]])nut(p,m.steel,x,y,LAMP-.06,.1,.08,[PI/2,0,0],10)
 mesh(p,new T.CylinderGeometry(2.2,1.5,2.6,24),m.black,0,43.2,-13.9).rotation.x=PI/2
 for(let i=0;i<5;i++)tube(p,m.cable,.1,[[-.4+i*.2,42.8,-12.8],[-.9+i*.4,41.6,-12],[-.8+i*.3,40.4,-11.2]])
 // Odometer behind the visor.
 const dial=group(p,.3,46.3,-11.5);dial.rotation.x=-.75
 box(dial,m.black,0,0,.1,4.2,1.9,3.1,.3)
 const face=mesh(dial,new T.PlaneGeometry(3.7,2.7),mat(0xffffff,.05,.45,{map:texture(512,374,(c,w,h)=>{
  c.fillStyle='#17191b';c.fillRect(0,0,w,h);c.strokeStyle='#4b5053';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16)
  c.fillStyle='#050506';c.fillRect(48,52,264,66);c.fillRect(48,140,264,58);c.fillStyle='#e9ebe8';for(let i=0;i<5;i++){c.fillRect(68+i*50,64,10,42);c.fillRect(68+i*50,150,9,38)}
  c.fillStyle='#d8dbd8';c.font='700 30px sans-serif';c.fillText('TRIP',334,96);c.fillText('ODO',334,180)
  for(const [i,q] of ['#c43a22','#d8a11e','#2e8a4a'].entries()){c.fillStyle=q;c.beginPath();c.arc(110+i*140,285,20,0,7);c.fill()}
 })}),0,.97,.1);face.rotation.x=-PI/2
}

// ---- Fork, bars and controls -----------------------------------------------------------
const LEG=3.95,GAITER=[34.7,22.5]
const onLeg=(e,y,out=0)=>[e*(LEG+out),y,legZ(y)]
function along(p,m,e,y0,y1,r0,r1=r0,n=32,out=0){
 const a=new T.Vector3(...onLeg(e,y0,out)),b=new T.Vector3(...onLeg(e,y1,out)),o=mesh(p,new T.CylinderGeometry(r1,r0,a.distanceTo(b),n),m)
 o.position.copy(a.add(b).multiplyScalar(.5));o.rotation.x=RAKE;return o
}
const BZ=legZ(45)+.75
function clampAt(p,m,y,deep){
 // Cast triple clamp: a waisted bridge, split round each leg, two pinch bolts a side.
 const o=group(p,0,y,legZ(y));o.rotation.x=RAKE
 const s=new T.Shape(soft([[-5.35,-1.15,.9],[-2.9,-1.35,.6],[-1.6,-.1,.8],[1.6,-.1,.8],[2.9,-1.35,.6],[5.35,-1.15,.9],[5.4,1.2,.9],[2.6,2.9,1.4],[-2.6,2.9,1.4],[-5.4,1.2,.9]].map(([x,z,r])=>[x,-z,r]),.6,6).map(q=>new T.Vector2(...q)))
 for(const e of [-1,1]){const h=new T.Path();h.absarc(e*LEG,0,.8,0,2*PI,true);s.holes.push(h)}
 const g=new T.ExtrudeGeometry(s,{depth:deep-.16,bevelThickness:.08,bevelSize:.08,bevelSegments:2,curveSegments:14});g.rotateX(-PI/2);g.translate(0,-deep/2,0);mesh(o,g,m.alloy)
 for(const e of [-1,1]){
  box(o,m.dark,e*5.2,0,-.15,.7,deep+.02,.12)
  for(const d of deep>1.5?[-.45,.45]:[0]){nut(o,m.steel,e*4.95,d,-1.2,.26,.5,[PI/2,0,0]);nut(o,m.steel,e*4.95,d,1.25,.22,.4,[PI/2,0,0])}
 }
 return o
}
function upper(p,m){
 for(const e of [-1,1]){
  along(p,m.chrome,e,34,44.3,.8);along(p,m.alloy,e,44.2,44.8,.92,.86);along(p,m.black,e,44.75,45.05,.4)
  along(p,m.black,e,34.3,34.95,1.12,.98)
 }
 clampAt(p,m,35.9,1.7);const top=clampAt(p,m,43.7,1.15);disc(top,m.chrome,0,.75,1.95,.8,.5,6).rotation.x=0
 // Bars: black, swept back, on two clamps, with a crossbar.
 const z=BZ
 for(const x of [-1.55,1.55]){box(p,m.alloy,x,44.6,z+.15,1.2,1.7,1.6,.25);box(p,m.alloy,x,45.65,z,1.2,.75,1.75,.25);for(const d of [-.58,.58])nut(p,m.steel,x,46.1,z+d,.19,.3)}
 const path=[[-16.7,46.5,z+5.6],[-10.2,46.7,z+2.9],[-8,46.5,z+1.9],[-4.6,45.5,z+.2],[-2.7,45.25,z],[2.7,45.25,z],[4.6,45.5,z+.2],[8,46.5,z+1.9],[10.2,46.7,z+2.9],[16.7,46.5,z+5.6]]
 tube(p,m.black,.44,path);bar(p,m.black,.26,[-6.9,46.25,z+1.3],[6.9,46.25,z+1.3]);for(const e of [-1,1])box(p,m.black,e*6.9,46.2,z+1.3,.7,.8,.9,.2)
 for(const e of [-1,1]){
  const at=x=>{const t=(x-10.2)/6.5;return [e*x,46.7-.2*t,z+2.9+2.7*t]},dir=new T.Vector3(e*6.5,-.2,2.7).normalize(),turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir)
  const on=(material,x,r,l,n=28)=>{const o=mesh(p,new T.CylinderGeometry(r,r,l,n),material,...at(x));o.quaternion.copy(turn);return o}
  // Grip: end flange, rings and lengthwise ribs.
  on(m.grip,14.4,.6,4.4);on(m.grip,12.1,1.05,.22);on(m.grip,16.75,.8,.35)
  for(let i=0;i<9;i++)on(m.grip,12.6+i*.44,.675,.2,22)
  const [gx,gy,gz]=at(14.4),ribs=group(p,gx,gy,gz);ribs.quaternion.copy(turn);for(let i=0;i<14;i++){const a=i*PI/7;box(ribs,m.grip,.64*cos(a),0,.64*sin(a),.1,3.7,.1)}
  // Lever perch and clamp; master cylinder and throttle drum on the right.
  on(m.black,10.4,.74,1);const [px,py,pz]=at(10.4)
  box(p,m.black,px,py-.05,pz-1,1.3,.8,1.5,.25);nut(p,m.steel,px,py-.05,pz-1.35,.22,1,[0,0,0])
  if(e>0){
   on(m.black,11.5,.95,.9);const [ax,ay,az]=at(9)
   box(p,m.black,ax,ay+.35,az-.9,2.9,1.2,1.5,.25);box(p,m.black,ax,ay+1.05,az-.9,3,.25,1.6,.08);for(const d of [-1.1,1.1])nut(p,m.steel,ax+d,ay+1.2,az-.9,.13,.08,[0,0,0],10)
   across(p,m.alloy,ax-1.7,ay+.3,az-.9,.38,.6,16)
  }else{on(m.black,11.4,.86,.8);const [ax,ay,az]=at(9.2);box(p,m.black,ax,ay+.1,az,1.1,1.5,1.4,.3);nut(p,m.red,ax,ay+.95,az,.24,.3,[0,0,0],14)}
  // Blade of the lever, dog-legged, with a ball at the end.
  const blade=[[10.2,46.55,z+1.7],[11.4,46.4,z+1.35],[13,46.25,z+2.2],[15.2,46.1,z+3.1],[16.5,46.05,z+3.7]]
  for(const d of [-.12,.12])tube(p,m.polish,.17,blade.map(([a,b,c])=>[e*a,b+d,c]));mesh(p,new T.SphereGeometry(.36,16,12),m.polish,e*16.6,46.05,z+3.75)
  // Handguard: a faceted scoop that wraps back over and under the hand.
  const bend=(v,k=.22)=>v/k>30?v:k*log(1+exp(v/k))
  const front=(x,y)=>z-1.1+bend(y-46.9)*1.9+bend(44.7-y)*1.75+bend(x-14.8)*.95+bend(12-x)*.55+.05*(x-12)
  const guard=[[10.5,47.6,.4],[12.2,48.2,.5],[15.9,48.55,.5],[16.7,47.5,.7],[17.3,45.6,.8],[16.2,42.75,.4],[13.2,43.3,.7],[12.1,44.7,.6],[11.6,45.6,.4],[10.4,45.8,.3]]
  molded(p,m.paint,guard,(x,y,s)=>[e*x,y,front(x,y)+s],{step:.2,thick:.22,roll:.22})
  molded(p,m.paint,guard,(x,y,s)=>[e*x,y,front(x,y)+.26+s*0],{step:.4,thick:-.12,roll:.22})
  box(p,m.paint,e*10.3,46.7,z+1.1,1.1,1.6,1.5,.25);nut(p,m.steel,e*10.9,46.7,front(10.9,46.7)-.05,.26,.14,[PI/2,0,0],14)
 }
 // Cables: throttle, clutch, front brake hose, speedometer.
 tube(p,m.cable,.17,[[10.9,47.4,z+3],[8.4,48.2,z+1.2],[4.4,47.4,z-.6],[1.9,44.6,z-.6],[1.3,40.6,z+1.4],[1.6,37,z+4]])
 tube(p,m.cable,.17,[[-10.2,46.6,z+1.2],[-8,47.5,z],[-4,46.6,z-1],[-1.9,43.6,z-1],[-1.6,38.5,z+2.4]])
 tube(p,m.cable,.17,[[7.2,47,z+1.6],[5.6,46.2,z-.6],[1.6,44.6,z-1.5],[-3.4,42.2,z-2.1],[-5.4,38.6,legZ(38.6)+.2],[-5.3,35,legZ(35)+1.4],[-5.6,31,legZ(31)+1.7]])
 tube(p,m.cable,.15,[[.6,45.4,-12.2],[2.4,42,-13],[2.6,38,-14.4],[2.4,34,-14.2]])
 for(const e of [-1,1])tube(p,m.cable,.12,[[e*2,45.8,z+.6],[e*4,45.95,z-.3],[e*7.6,46.9,z+1.4],[e*9.6,47.05,z+2.4]])
}
function boot(m,p){
 // Pleated gaiter: local y runs down from the clamp, one unit long.
 const n=22,profile=[[.8,0],[1.3,0],[1.38,-.012]]
 for(let i=0;i<n;i++){const y=-.02-i*.965/n,s=.965/n;profile.push([1.17,y],[1.2,y-s*.12],[1.47,y-s*.42],[1.49,y-s*.5],[1.47,y-s*.58],[1.2,y-s*.88])}
 profile.push([1.3,-1],[.8,-1])
 return mesh(p,new T.LatheGeometry(profile.reverse().map(q=>new T.Vector2(...q)),36),m.boot)
}
function lower(p,m){
 for(const e of [-1,1]){
  // Black band on the gaiter's end, then the cast leg down past the axle.
  along(p,m.black,e,21.4,22.7,1.45,1.42);along(p,m.steel,e,22.1,22.35,1.47);along(p,m.alloy,e,20.5,21.45,1.2,1.33);along(p,m.alloy,e,12,20.6,1.13,1.2);along(p,m.alloy,e,9.3,12.1,1,1.13);along(p,m.steel,e,9.1,9.35,.6)
  along(p,m.chrome,e,20,34,.8)
  // Leading axle lug with its pinch nuts.
  const [x,y,z]=onLeg(e,FRONT),lug=group(p,x,y,z-.6);box(lug,m.alloy,0,0,0,1.75,2.5,2.4,.45);across(p,m.steel,x+e*1,y,-AXLE,.62,.5,6);across(p,m.steel,x+e*1.2,y,-AXLE,.34,.5,14)
  for(const d of [-.8,.8])nut(p,m.steel,x,y+d,z-1.95,.2,.4,[PI/2,0,0])
  // Slim guide rod ahead of each leg, from the band up to the clamp.
  const rod=y=>[e*(LEG+.1),y,legZ(y)-2]
  bar(p,m.polish,.24,rod(22),rod(43.6));box(p,m.black,e*(LEG+.1),22.1,legZ(22.1)-1.55,.7,1,1.1,.2)
  box(p,m.alloy,e*(LEG+.1),37.7,legZ(37.7)-1.5,.9,.7,1.6,.25);nut(p,m.steel,e*(LEG+.1),37.7,legZ(37.7)-2.45,.2,.3,[PI/2,0,0])
 }
 across(p,m.steel,0,FRONT,-AXLE,.4,8.4,16)
 // Caliper behind the left leg, its hose, and the speedometer drive on the right.
 const c=group(p,-2.75,FRONT+.9,-AXLE+4.7);c.rotation.x=-.25
 plate(c,m.alloy,-.35,[[-1.3,1.5,.4],[1,1.6,.6],[1.3,-1.2,.6],[-1.1,-1.7,.5]],1.1,{bevel:.12});plate(c,m.alloy,.7,[[-1.1,1.3,.4],[1,1.4,.6],[1.1,-1.1,.6],[-1,-1.4,.5]],.8,{bevel:.1})
 for(const y of [-.7,.75]){across(c,m.steel,-1,y,.1,.55,.3,24);across(c,m.dark,-1.16,y,.1,.2,.02,6)}
 plate(p,m.alloy,-3.3,[[-AXLE+1.6,FRONT+2.4,.4],[-AXLE+4.8,FRONT+2.3,.5],[-AXLE+5,FRONT-.6,.5],[-AXLE+1.6,FRONT-1,.4]],.35,{holes:[[-AXLE+3.1,FRONT+.7,.5]]})
 tube(p,m.cable,.18,[[-2.9,FRONT+2.4,-AXLE+5.2],[-3,FRONT+4.4,-AXLE+6.4],[-4.4,19.4,legZ(19.4)+1.9],[-5.5,22,legZ(22)+1.6],[-5.6,25,legZ(25)+1.8],[-5.6,31,legZ(31)+1.7]])
 across(p,m.alloy,2.45,FRONT,-AXLE,1.5,.9,32);across(p,m.steel,2.95,FRONT,-AXLE,1,.2,28)
 tube(p,m.cable,.15,[[2.7,FRONT+1.2,-AXLE+1],[3,17,-AXLE+3.4],[2.6,24,legZ(24)+1.2],[2.4,34,-14.2]])
}

// ---- Wheels ------------------------------------------------------------------------------
// Drawn on an axis along x. Knobs stand on a round carcass.
function wheel(m,{radius,rim,half,count,front}){
 const w=new T.Group(),lathe=(material,points,n=80)=>{const o=mesh(w,new T.LatheGeometry(points.map(([r,x])=>new T.Vector2(r,x)),n),material);o.rotation.z=-PI/2;return o}
 const deep=front?.5:.62,tall=radius-deep-rim,hug=a=>rim+tall-(1-cos(a))*tall*.62
 const carcass=range(-1,1,22).map(t=>{const a=t*2.05;return [hug(a),half*.93*sin(a)*(abs(a)>PI/2?.93+.07*sin(abs(a)):1)]})
 lathe(m.rubber,[[rim-.1,-half*.62],...carcass,[rim-.1,half*.62]])
 for(const s of [-1,1])for(const [r,d] of [[.3,.05],[.42,.05],[1.05,.04]]){const o=ring(w,m.rubber,0,0,0,rim+r,d,80);o.rotation.y=PI/2;o.position.x=s*(half*(r>1?.92:.82)+.02)}
 // Raised maker's lettering on each sidewall.
 for(const s of [-1,1]){
  const o=mesh(w,new T.RingGeometry(rim+.45,rim+1.15,72,1),mat(0x1d1d1e,0,.6,{transparent:true,depthWrite:false,map:texture(1024,1024,c=>{
   c.translate(512,512);c.fillStyle='#fff';const k=512/(rim+1.15);c.font='800 '+round(k*.44)+'px sans-serif';c.textAlign='center'
   for(const [label,turn] of [['TUMBLE TIRES',0],[front?'80/100-21 51M':'100/100-18 59M',PI/2],['ENDURO',PI],['TUBE TYPE',PI*1.5]])for(let i=0;i<label.length;i++){c.save();c.rotate(turn+(i-(label.length-1)/2)*.048);c.fillText(label[i],0,-k*(rim+.62));c.restore()}
  })}),s*(half*.905),0,0);o.rotation.y=s*PI/2;o.castShadow=false
 }
 // A block standing on the carcass, facing outward at `lean`, slightly tapered.
 const knobs=front?[[[-.2,.5,.8],[.62,.46,.6]],[[.2,.5,.8],[-.62,.46,.6]]]:[[[0,.44,1.15],[-.62,.5,.8],[.62,.5,.8]],[[-.27,.48,.82],[.27,.48,.82]]]
 for(let i=0;i<count;i++){
  const pitch=2*PI*radius/count
  const put=(lean,l,b,shift=0)=>{
   const g=new T.CylinderGeometry(.86*Math.SQRT1_2,Math.SQRT1_2*1.06,1,4,1);g.rotateY(PI/4)
   const at=group(w),o=mesh(at,g,m.knob);at.rotation.x=(i+shift)*2*PI/count;o.scale.set(b,deep+.16,l*pitch)
   const h=(deep+.16)/2-.14;o.position.set(half*.93*sin(lean)+sin(lean)*h,hug(lean)+cos(lean)*h,0);o.rotation.z=-lean
  }
  for(const k of knobs[i%2])put(...k)
  for(const s of [-1,1]){put(s*1.02,front?.5:.52,front?.52:.66,.5*(i%2));if(!front||i%2)put(s*1.36,.34,.3,.5)}
 }
 // Polished rim with rolled lips (its outline runs so that the faces point out), hub, crossed spokes and their nipples.
 const wide=half*.64
 lathe(m.rim,[[rim-.05,-wide+.1],[rim+.22,-wide-.02],[rim+.24,-wide-.14],[rim+.1,-wide-.2],[rim-.12,-wide-.1],[rim-.4,-wide+.12],[rim-.62,-wide*.5],[rim-.78,-wide*.22],[rim-.82,0],[rim-.78,wide*.22],[rim-.62,wide*.5],[rim-.4,wide-.12],[rim-.12,wide+.1],[rim+.1,wide+.2],[rim+.24,wide+.14],[rim+.22,wide+.02],[rim-.05,wide-.1]].reverse(),96)
 const flange=front?1.5:2.75,hx=front?1.3:1.6
 lathe(m.alloy,front?[[.5,-2.2],[1.1,-2.2],[1.2,-1.75],[flange+.28,-1.45],[flange+.28,-1.15],[1.15,-.9],[1,0],[1.15,.9],[flange+.28,1.15],[flange+.28,1.45],[1.2,1.8],[1.05,2.1],[.5,2.1]]
  :[[.5,-2.3],[1.4,-2.3],[1.6,-1.95],[2.2,-1.8],[flange+.28,-1.72],[flange+.28,-1.45],[2.62,-1.25],[2.6,-.4],[2.68,-.35],[2.68,-.2],[2.6,-.15],[2.6,.4],[2.68,.45],[2.68,.6],[2.6,.65],[2.62,1.2],[flange+.28,1.45],[flange+.28,1.9],[2.8,2.1],[.6,2.3]],56)
 const from=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0),n=36
 for(let i=0;i<n;i++){
  // Pairs leave each flange in opposite directions and cross three others.
  const s=i%2?1:-1,a=(i+.5)*2*PI/n,way=floor(i/2)%2?1:-1,b=a+way*(front?1.12:.82),q=.62
  from.set(s*(hx+(way>0?.14:-.14)),(flange+.08)*cos(b),(flange+.08)*sin(b));to.set(s*.2,(rim-.78)*cos(a),(rim-.78)*sin(a))
  const l=from.distanceTo(to),o=mesh(w,new T.CylinderGeometry(.068,.068,l,6),m.polish);o.quaternion.setFromUnitVectors(up,to.clone().sub(from).normalize());o.position.copy(from).add(to).multiplyScalar(.5)
  const k=mesh(w,new T.CylinderGeometry(.13,.11,q,6),m.steel);k.quaternion.copy(o.quaternion);k.position.copy(to).addScaledVector(from.clone().sub(to).normalize(),.18)
  const head=mesh(w,new T.SphereGeometry(.13,6,4),m.polish);head.position.copy(from)
 }
 // Rim lock and valve stem.
 for(const [a,l,r] of [[.35,1.1,.16],[2.6,.7,.13]]){const g=group(w);g.rotation.x=a;mesh(g,new T.CylinderGeometry(r,r,l,10),l>1?m.black:m.steel,0,rim-.8-l/2,0);if(l<1)mesh(g,new T.CylinderGeometry(.3,.3,.18,6),m.steel,0,rim-.9,0)}
 const rotor=(x,thick,outer,inner,teeth,holes,material)=>{
  const s=new T.Shape(),steps=teeth?teeth*4:96
  for(let i=0;i<steps;i++){const a=i*2*PI/steps,r=outer+(teeth?[-.24,.02,.1,.02][i%4]:0);i?s.lineTo(r*cos(a),r*sin(a)):s.moveTo(r*cos(a),r*sin(a))}
  s.closePath()
  const cut=(cx,cy,r)=>{const h=new T.Path();h.absarc(cx,cy,r,0,2*PI,true);s.holes.push(h)}
  // A slot is a run of [radius, angle] corners.
  cut(0,0,inner);for(const h of holes)if(h.length===3)cut(h[0]*cos(h[1]),h[0]*sin(h[1]),h[2]);else{const [q0,q1,a0,a1]=h;const c=soft([...range(a0,a1,4).map(a=>[q1*cos(a),q1*sin(a)]),...range(a1,a0,4).map(a=>[q0*cos(a),q0*sin(a)])],.16,3);s.holes.push(new T.Path(c.map(v=>new T.Vector2(...v))))}
  const o=mesh(w,new T.ExtrudeGeometry(s,{depth:thick,bevelEnabled:false,curveSegments:8}),material);o.rotation.y=PI/2;o.position.x=x
 }
 if(front){
  // 220 mm drilled disc on the left.
  rotor(-2.8,.14,4.35,2.75,0,range(0,35,35).map(i=>[[4.02,3.55,3.1][i%3],i*PI/18,.15]),m.steel)
  rotor(-2.62,.14,3.05,1.2,0,range(0,5,5).map(i=>[1.75,2.55,i*PI/3+.16,i*PI/3+.88]),m.alloy)
  for(let i=0;i<6;i++){const a=i*PI/3;across(w,m.steel,-2.9,2.85*cos(a),2.85*sin(a),.22,.2,6)}
 }else{
  // 48 teeth on the left with long cutouts, drum brake plate on the right.
  rotor(-2.75,.24,4.85,2.35,48,[...range(0,5,5).map(i=>[3.35,4.1,i*PI/3+.14,i*PI/3+.9]),...range(0,5,5).map(i=>[3.75,i*PI/3,.13])],m.alloy)
  for(let i=0;i<6;i++){const a=i*PI/3;across(w,m.steel,-2.92,2.85*cos(a),2.85*sin(a),.24,.26,6)}
 }
 return tint(bake(w),(x,y,z,k)=>{const r=hypot(y,z);return k===m.knob?.42+.62*smooth(radius-deep-.1,radius-.05,r+abs(x)*.12):k===m.rubber&&r>radius-deep-.4?.62:r<rim-1.2?.88:1})
}

// ---- Rear end --------------------------------------------------------------------------------
const AX=[REAR,AXLE]
function swingarm(p,m){
 const [py,pz]=PIVOT
 // Along the arm: t = 0 at the pivot, 1 at the axle, d up from its centre line.
 const run=hypot(AXLE-pz,REAR-py),on=(t,d)=>[pz+(AXLE-pz)*t+d*(py-REAR)/run,py+(REAR-py)*t+d*(AXLE-pz)/run]
 for(const e of [-1,1]){
  // Boxed alloy arm, deepest ahead of the wheel, with a weld bead round its end cap.
  plate(p,m.alloy,e*4.5,[on(-.04,1.05),on(.1,1.3),on(.45,1.22),on(.96,.95),on(1.09,.7),on(1.1,-.6),on(.98,-1),on(.45,-1.28),on(.1,-1.25),on(-.04,-1)],1.35,{bevel:.16,r:.5})
  rope(p,m.alloy,.09,[...range(-1,1,8).map(k=>{const [z,y]=on(.91,k*1);return [e*5.14,y,z]})],6)
  across(p,m.alloy,e*4.5,py,pz,1.4,1.9,32);across(p,m.steel,e*5.6,py,pz,.7,.5,6);across(p,m.steel,e*5.85,py,pz,.4,.4,16)
  // Snail adjuster with its pointer, washer, axle and nut.
  const snail=range(0,2*PI*.97,40).map(a=>{const r=.85+.75*a/(2*PI);return [AXLE+r*cos(a+2.6),REAR+r*sin(a+2.6)]})
  plate(p,m.polish,e*5.3,snail,.18,{bevel:.03,r:.05});across(p,m.steel,e*5.5,REAR,AXLE,.66,.36,6);across(p,m.polish,e*5.75,REAR,AXLE,.36,.5,16);across(p,m.dark,e*6.01,REAR,AXLE,.18,.02,12)
  decal(p,(x,y)=>{const s=.3+(e<0?x:9.6-x)/run,[z,yy]=on(s,y-.95);return [e*5.19,yy,z]},9.6,1.9,c=>{
   c.save();c.translate(.1,-.1);script(c,'racket',.3,.35,8.8,.95,[['#17181a',.36]],.1);c.restore();script(c,'racket',.3,.35,8.8,.95,[['#fbfbfa',.33]],.1)
  },{px:90,n:4,k:2})
 }
 across(p,m.steel,0,REAR,AXLE,.42,10.6,16);across(p,m.alloy,0,py,pz,.95,8.4,24)
 {const [z,y]=on(.2,0);box(p,m.alloy,0,y,z,8,2.1,2,.4)}
 // Alloy guard round the front of the tire, and the plate over the chain side.
 sheet(p,m.frame,range(-.02,.95,12).map(a=>range(-3.1,3.1,10).map(x=>{const r=15.1-.03*x*x;return [x,REAR+r*sin(a),AXLE-r*cos(a)]})).filter(r=>r[0][1]>9))
 plate(p,m.frame,-3.35,[[14.2,20.8,.4],[16,20.6,.8],[25.2,18.9,.8],[24.2,17.6,.6],[15.4,18.2,.6],[14,15.4,.6],[13.2,17,.5]],.1,{bevel:.02,r:.4})
 plate(p,m.frame,-3.35,[[13.4,14.9,.4],[17.2,14.6,.5],[18.4,11.2,.5],[17.4,10.6,.4],[13.7,12.4,.5]],.1,{bevel:.02,r:.4})
 // Chain round both sprockets.
 const spin=[],R=4.72,r=1.45,front=[py-.1,pz-2.7]
 const top=[[front[0]+r,front[1]],[REAR+R,AXLE]],low=[[REAR-R,AXLE],[front[0]-r,front[1]]]
 spin.push(...range(0,1,38).map(t=>[top[0][0]+(top[1][0]-top[0][0])*t-.35*sin(PI*t),top[0][1]+(top[1][1]-top[0][1])*t]))
 spin.push(...range(.05,PI-.05,22).map(a=>[REAR+R*cos(a),AXLE+R*sin(a)]))
 spin.push(...range(0,1,38).map(t=>[low[0][0]+(low[1][0]-low[0][0])*t-.3*sin(PI*t),low[0][1]+(low[1][1]-low[0][1])*t]))
 spin.push(...range(.1,PI-.1,8).map(a=>[front[0]-r*cos(a),front[1]-r*sin(a)]))
 // Even links along the loop.
 let gap=0
 for(let i=1;i<spin.length;i++){
  const [y0,z0]=spin[i-1],[y1,z1]=spin[i],l=hypot(y1-y0,z1-z0);let at=.625-gap
  while(at<=l){
   const k=at/l,o=group(p,-2.62,y0+(y1-y0)*k,z0+(z1-z0)*k);o.rotation.x=-Math.atan2(y1-y0,z1-z0)
   box(o,m.chain,-.24,0,0,.09,.4,.7,.0);box(o,m.chain,.24,0,0,.09,.4,.7,.0);across(o,m.engine,0,0,.3,.2,.5,8);at+=.625
  }
  gap=(gap+l)%.625
 }
 // Block guide in its drilled alloy bracket, and the slider over the arm.
 plate(p,m.alloy,-2.05,[[19.6,13.6],[22.4,13],[23.4,8.8],[21,8.7]],.14,{holes:[[21,12.2,.3],[21.8,10,.35],[22.4,11.6,.25]]});plate(p,m.alloy,-3.2,[[19.6,13.6],[22.4,13],[23.4,8.8],[21,8.7]],.14,{holes:[[21,12.2,.3],[21.8,10,.35],[22.4,11.6,.25]]})
 plate(p,m.nylon,-2.62,[[21.4,11.2,.4],[24.4,11.2,.8],[25.2,9.9,.7],[24.6,8.6,.7],[21.6,8.5,.4]],.95,{bevel:.1})
 {const [z,y]=on(.12,1.35);box(p,m.nylon,-2.9,y,z+1,1.5,.45,5,.15).rotation.x=.2}
 // Drum backing plate, brake arm, cable-operated rod and torque link on the right.
 const drum=mesh(p,new T.LatheGeometry([[.3,.95],[1.1,.95],[1.25,.6],[2.3,.5],[2.6,.3],[2.78,.1],[2.78,-.3]].map(q=>new T.Vector2(...q)),48),m.alloy,2.35,REAR,AXLE);drum.rotation.z=-PI/2
 for(let i=0;i<5;i++){const a=i*2*PI/5+.4,g=group(p,2.78,REAR,AXLE);g.rotation.x=a;box(g,m.alloy,0,1.7,0,.3,1.3,.22,.08)}
 across(p,m.steel,3.3,REAR-1.7,AXLE-1.1,.36,.8,16);plate(p,m.steel,3.55,[[AXLE-1.5,REAR-1.3,.3],[AXLE-.7,REAR-1.4,.3],[AXLE-1.4,REAR-4,.3],[AXLE-1.9,REAR-3.9,.3]],.22)
 tube(p,m.steel,.15,[[3.6,REAR-3.7,AXLE-1.6],[4.3,11.6,18],[5.1,14,8]]);bar(p,m.alloy,.32,[3.4,REAR+2,AXLE-1.2],[3.7,on(.45,-1.3)[1],on(.45,-1.3)[0]])
 // Side stand folded along the left arm, with its bracket and return spring.
 {const [z,y]=on(.13,-.35);plate(p,m.alloy,-5.35,[[z-1.2,y+1.6,.4],[z+1.3,y+1.2,.4],[z+1.2,y-1.3,.5],[z-1.1,y-1.5,.4]],.3);for(const d of [-.6,.6])across(p,m.steel,-5.6,y+.7,z+d,.24,.3,6)
  const a=on(.14,-1.35),b=on(.78,-1.5);bar(p,m.alloy,.42,[-5.6,a[1],a[0]],[-5.5,b[1],b[0]]);box(p,m.alloy,-5.5,b[1],b[0]+.4,1.2,.4,1.6,.12)
  const c=on(.17,-.7),d=on(.36,-1);coil(p,m.steel,.07,range(0,1,110).map(t=>[-5.75+.24*cos(t*30*PI),c[1]+(d[1]-c[1])*t+.24*sin(t*30*PI),c[0]+(d[0]-c[0])*t]))}
}
// ---- Frame, engine and exhaust ------------------------------------------------------------------
const PEG=[15,6.3]
function chassis(p,m){
 const s=m.frame,post=y=>-8.6+(30-y)*.235
 // Steering head, backbone, boxed down tube and its drilled gussets.
 const head=group(p,0,39.7,legZ(39.7)+1.9);head.rotation.x=RAKE;mesh(head,new T.CylinderGeometry(1.3,1.3,6,28),s);for(const y of [-3,3])mesh(head,new T.CylinderGeometry(1.55,1.55,.5,28),m.steel,0,y,0)
 bar(p,s,1.05,[0,39.8,-10.6],[0,33.5,2],[0,31,8]);bar(p,s,.75,[0,37.4,-10.6],[0,33.2,1])
 const tilt=-Math.atan(.235),leg=group(p,0,26.7,post(26.7));leg.rotation.x=tilt;box(leg,s,0,0,0,1.7,21.6,2.1,.35);rope(leg,s,.06,range(-10,10,20).map(y=>[.86,y,-.6]),5)
 for(const e of [-1,1]){
  plate(p,s,e*1.05,[[-10.8,38.2],[-6.8,37.6],[-6.6,33],[-6.4,26.4],[-8.2,26],[-10.4,33]],.16,{holes:[[-8.3,34.6,.55],[-7.9,32,.5],[-7.5,29.6,.45],[-7.2,27.6,.35]],bevel:.02})
  // Cradle, pivot casting, seat rail and the subframe behind the panels.
  tube(p,s,.62,[[e*.7,17.6,-5.9],[e*2,16.1,-4.6],[e*3.4,15,-1.6],[e*4,14.3,1.4],[e*4.4,14.4,5],[e*4.8,15.8,6.4]])
  tube(p,s,.85,[[e*4.8,14.5,6],[e*4.95,17.6,6.6],[e*4.9,21.6,9.4],[e*4.7,25.6,12.2],[e*4.3,30.5,14]])
  plate(p,s,e*4.85,[[4.9,19.4,.5],[8.8,21.6,.6],[9.6,19.8,.6],[7.6,16.6,.6],[7.4,13.6,.6],[4.8,13.7,.6]],.5,{bevel:.1})
  plate(p,s,e*4.85,[[10.8,24.4,.5],[13.2,24.3,.7],[13.4,22.3,.7],[11,21.8,.5]],.5,{bevel:.1})
  bar(p,s,.55,[e*2.4,31.6,3],[e*4,31.6,10],[e*4.5,33.2,18],[e*4.8,35.6,26]);bar(p,s,.5,[e*4.6,25.6,12.4],[e*4.7,30.4,21],[e*4.75,33.6,25.5])
  across(p,m.steel,e*5.5,PIVOT[0],PIVOT[1],.95,.6,28);across(p,m.steel,e*5.3,23.2,12.4,.62,.5,6);across(p,m.steel,e*5.3,20.6,8.6,.4,.4,6)
  // Folding footpeg with its teeth.
  const peg=group(p,e*5.3,...PEG);peg.rotation.z=e*.06;box(peg,m.alloy,e*.4,0,0,1.5,1.5,1.5,.3);nut(peg,m.steel,e*.9,0,0,.3,1.8)
  for(const d of [-.75,.75])box(peg,m.alloy,e*2.9,.1,d,4,.8,.2,.05);box(peg,m.alloy,e*4.85,.1,0,.2,.8,1.6,.05);for(let i=0;i<7;i++){box(peg,m.alloy,e*(1.2+i*.58),.15,0,.16,.6,1.4,.04);for(const d of [-.75,.75]){const t=mesh(peg,new T.ConeGeometry(.2,.34,4),m.alloy,e*(1.2+i*.58),.62,d);t.rotation.y=PI/4}}
 }
 for(const [y,z] of [[33.2,16],[35.4,25]])bar(p,s,.45,[-4.7,y,z],[4.7,y,z])
 plate(p,m.black,0,[[-1.6,14.9],[3.6,14],[4.6,14.1],[4.4,13.7],[3.4,13.6],[-1.8,14.5]],5.4,{bevel:.04,r:.1})
 // Uni-Trak: cast rocker on top, a ribbed strut each side up from the arm, coil-over with reservoir.
 plate(p,m.alloy,0,[[10.6,27.6,.6],[15.8,27.3,.8],[16,25.4,.7],[10.8,25.2,.6]],5.2,{bevel:.2})
 for(const e of [-1,1]){
  plate(p,m.alloy,e*3.25,[[13.9,26.9,.7],[15.5,26.8,.7],[15.1,24.4,.8],[14.5,20.8,.6],[15,18.6,.7],[13.2,18.4,.6],[13.4,21,.6],[13.7,24.4,.6]],.8,{bevel:.14,holes:[]})
  plate(p,m.dark,e*3.66,[[14.1,24.2,.2],[14.7,24.2,.2],[14.3,20.9,.2],[13.8,20.9,.2]],.05,{bevel:0});across(p,m.steel,e*3.8,26.1,14.7,.46,.4,6);across(p,m.steel,e*3.8,19.3,14.1,.42,.4,6)
 }
 const from=new T.Vector3(.6,15.6,8.6),to=new T.Vector3(.6,26.4,11.6),l=from.distanceTo(to),shock=group(p,...from);shock.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.clone().sub(from).normalize())
 mesh(shock,new T.CylinderGeometry(.5,.5,l,16),m.chrome,0,l/2,0);mesh(shock,new T.CylinderGeometry(1.05,1.05,l*.45,24),m.black,0,l*.74,0)
 coil(shock,m.spring,.25,range(0,1,90).map(t=>[1.5*cos(t*8*2*PI),1.4+t*(l-3),1.5*sin(t*8*2*PI)]),8)
 // Reservoir on the right with its blue label, clamped to the frame.
 const can=group(p,4.4,23.2,9.2);can.rotation.x=-.34
 mesh(can,new T.CylinderGeometry(1,1,5.2,32),m.alloy);mesh(can,new T.CylinderGeometry(1.02,1.02,2.7,32,1,true),m.label,0,.2,0);for(const y of [-2.55,2.5])mesh(can,new T.CylinderGeometry(1.1,1.1,.45,32),m.steel,0,y,0);nut(can,m.black,0,2.9,0,.4,.4);box(can,m.plate,1.02,.2,0,.02,1.7,.35);box(can,m.black,-.2,-1.7,0,2.3,.4,2.3,.15)
 box(p,m.alloy,3.9,19.5,8,1.7,2.4,1.8,.35);nut(p,m.steel,4.9,19.6,7.7,.42,.5,[0,0,PI/2]);tube(p,m.steel,.16,[[4.3,20.6,8.4],[3.6,19,7.6],[1.6,20,8.6]])
 // White mud flap ahead of the rear tire.
 sheet(p,m.nylon,[[29.4,16.4],[25.4,16.2],[21.4,15.2],[18.6,14.4]].map(([y,z])=>range(-3.4,3.4,8).map(x=>[x,y,z-.04*x*x])))
 // Brake pedal on the right, shift lever on the left.
 plate(p,m.alloy,5.35,[[5.2,17.2,.5],[6.2,16,.5],[3.8,16.5,.6],[1.4,15.3,.8],[-1.7,15.5,.4],[-1.7,16.2,.3],[1.2,16.3,.8],[3.4,17.6,.8]],.5,{bevel:.12});box(p,m.alloy,5.9,16.2,-1.2,1.8,.35,1.3,.1);for(let i=0;i<5;i++)box(p,m.alloy,5.9,16.45,-1.7+i*.26,1.7,.22,.08)
 plate(p,m.alloy,-5.1,[[4.8,16.6,.6],[4,15.7,.5],[.6,15.9,.4],[-3.4,16.2,.4],[-3.4,16.9,.4],[.4,17,.6],[3.6,17.5,.7]],.45,{bevel:.12});across(p,m.steel,-4.7,16.5,4,.42,.8,14);const toe=bar(p,m.black,.4,[-5.2,16.6,-3.1],[-6.9,16.6,-3.1])
}
function engine(p,m){
 const e=m.engine
 // Cases: crank at the front, gearbox behind, round covers on both sides.
 const cz=-1.4,cy=19.3
 across(p,e,0,cy,cz,3.5,6.4,56);across(p,e,0,18.4,3,3,6.2,48);box(p,e,0,19.4,1,6.2,5.6,5.6,.9);box(p,e,0,22,-1.8,5.6,2.2,5.4,.6);box(p,e,0,15.9,1.4,6,1.4,6.6,.5)
 rope(p,e,.09,range(0,2*PI,48).map(a=>[0,cy+3.55*cos(a),cz+3.55*sin(a)]),6)
 const lid=(x,y,z,r,d,s,mm=e)=>{const o=mesh(p,new T.LatheGeometry([[0,d],[r*.7,d*.98],[r*.84,d*.9],[r*.92,d*.72],[r*.955,d*.42],[r*1.0,d*.36],[r*1.04,d*.3],[r*1.05,0]].map(q=>new T.Vector2(...q)),56),mm,x,y,z);o.rotation.z=-s*PI/2;return o}
 // Right: clutch cover with a rib down its face, water-thin gasket line, oil cap. Left: flywheel cover, sprocket plate.
 plate(p,e,3.4,[[-4.4,20.6,1.4],[-1.4,22.8,1.6],[3.4,22.4,1.6],[5.2,18.6,1.6],[3.2,15.7,1.4],[-2.6,15.9,1.4],[-4.6,17.6,1]],.9,{bevel:.14})
 lid(3.7,18.9,1.7,2.95,1.35,1);lid(3.7,19.2,-2.8,1.55,1.1,1);box(p,e,5.06,18.9,1.9,.12,4.6,.14,.04)
 for(const [z,y] of [[-4.1,20.2],[-3.4,17.1],[-1.3,22.3],[-1,16.4],[1.6,22.5],[3.6,21.9],[4.8,19.4],[4.1,16.6],[1.6,16]]){across(p,e,3.95,y,z,.42,.5,14);across(p,m.steel,4.25,y,z,.22,.28,6);across(p,m.dark,4.4,y,z,.1,.02,6)}
 across(p,m.steel,4.3,21.4,-3.1,.42,.7,14);across(p,m.gold,4.2,16.6,-2.6,.4,.3,6)
 lid(-3.25,cy+.1,-1.3,2.75,1.5,-1);lid(-3.2,18,3.2,2.2,.5,-1)
 for(let i=0;i<4;i++){const a=i*PI/2+.6;across(p,m.steel,-3.75,cy+.1+2.95*cos(a),-1.3+2.95*sin(a),.2,.5,6)}
 plate(p,m.alloy,-3.95,[[1.5,20.9,.4],[5.3,21,.5],[5.4,18.6,.4],[3.8,17.4,.6],[1.8,18.4,.5]],.22,{holes:[[2.2,20.2,.3],[3,20.4,.33],[4.1,20.4,.42],[2.1,19.3,.22]]})
 // Engine mounts, drilled.
 for(const x of [-1,1])plate(p,m.alloy,x*2.6,[[-6.6,20.8,.4],[-4.4,20.4,.4],[-4.2,18.8,.4],[-5.4,17.6,.4],[-6.2,18.4,.4]],.2,{holes:[[-5.3,19.7,.42]]});for(const [z,y] of [[-6.2,20.2],[-5.3,18.2]])across(p,m.steel,0,y,z,.3,5.8,6)
 // Finned barrel and head, leaning forward a little; machined edges on the fins.
 const top=group(p,0,21.8,-2.7);top.rotation.x=-.16
 mesh(top,new T.CylinderGeometry(2.1,2.25,5.6,32),e,0,2.8,0);box(top,e,0,.5,0,5.2,1,5,.4)
 const fin=(y,w,d,shift=0,h=.15)=>{
  const s=new T.Shape(soft([[-w,-d],[w,-d],[w,d],[-w,d]],1.1).map(q=>new T.Vector2(...q))),g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);mesh(top,g,m.fins,0,y,shift)
  const edge=soft([[-w,-d],[w,-d],[w,d],[-w,d]],1.1).map(([x,z])=>[x*1.004,y+h/2,z*1.004+shift]);rope(top,m.steel,.05,[...edge,edge[0]],5)
 }
 for(let i=0;i<5;i++)fin(1.15+i*.62,3.3+.1*i,3.2+.08*i,.1,.2);for(let i=0;i<4;i++)fin(4.35+i*.58,3.75-.07*i*i,3.55-.05*i*i,.1,.22)
 mesh(top,new T.SphereGeometry(2.5,28,12,0,2*PI,0,PI/2),e,0,5.4,0).scale.y=.62
 for(let i=-4;i<=4;i++)box(top,m.fins,i*.62,6.55-.03*i*i,0,.13,1,4.6-abs(i)*.34,.05)
 for(const a of [-1,1])for(const b of [-1,1]){nut(top,m.steel,a*2.2,6.5,b*2,.32,.5);nut(top,m.steel,a*2.5,1,b*2.2,.3,.4)}
 nut(top,m.steel,0,7.1,0,.4,.5);nut(top,m.plate,0,7.5,0,.24,.7,[0,0,0],14);nut(top,m.black,0,8,0,.42,1,[0,0,0],16);tube(p,m.cable,.17,[[0,29.7,-4],[-.5,30,-5],[-1.4,29.6,-7]])
 // KIPS power valve housing across the front of the barrel, its cover on the left.
 box(top,e,0,1.9,-2.9,5.4,1.3,1.3,.3);for(const x of [-2.6,2.6]){across(top,e,x*1.1,1.9,-2.9,.62,.4,20);across(top,m.steel,x*1.2,1.9,-2.9,.2,.3,6)}
 plate(p,e,-2.95,[[-3.7,24.2,.4],[-1.1,24.4,.4],[-.9,22,.4],[-3.4,21.8,.4]],.5,{bevel:.08});for(const [z,y] of [[-3.3,23.8],[-1.4,24],[-1.3,22.4],[-3.1,22.2]])across(p,m.steel,-3.28,y,z,.17,.2,6);box(p,m.alloy,-3.26,23.1,-2.3,.08,.9,1.5,.03)
 // Mikuni carburetor behind the barrel on the right, with its boot to the airbox.
 const carb=group(p,1.9,24,2.2);carb.rotation.x=-.12
 const lying=(m2,z,r,l)=>disc(carb,m2,0,0,z,r,l,28);lying(m.black,-1.8,1.25,1.6);lying(m.alloy,0,1.15,2.4);lying(m.black,2.2,1.45,2.2);for(const z of [-1.5,1.4])ring(carb,m.steel,0,0,z,1.32,.08,28)
 box(carb,m.alloy,0,.9,0,2.1,2.2,2,.35);mesh(carb,new T.CylinderGeometry(1,1,.9,28),m.black,0,2.4,0);for(let i=0;i<18;i++){const a=i*PI/9;box(carb,m.black,cos(a),2.4,sin(a),.12,.85,.12)}mesh(carb,new T.CylinderGeometry(.3,.55,.7,16),m.black,0,3.1,0)
 box(carb,m.alloy,0,-1.4,0,2,1.7,2.1,.3);box(carb,m.steel,0,-.6,0,2.3,.16,2.4,.05);for(const a of [-1,1])for(const b of [-1,1])nut(carb,m.steel,a*.9,-2.2,b*.9,.13,.2,[0,0,0],8);nut(carb,m.gold,0,-2.4,0,.42,.5)
 across(carb,m.gold,1.15,.3,.3,.24,.5,12);across(carb,m.gold,1.1,-.3,-.5,.17,.4,12);nut(carb,m.black,1,1.2,-.8,.22,.9,[0,0,0],12)
 tube(p,m.cable,.16,[[1.9,27.2,1.9],[2,28.6,1],[1.7,30.6,-2]]);tube(p,m.cable,.13,[[2.9,23,2.2],[3.6,20.6,3.8],[3.4,17,4.6],[3.2,15,5]]);tube(p,m.cable,.13,[[1,23,3],[3.2,21.5,3.6],[3.7,17.4,5.2],[3.4,14.6,5.6]])
 tube(p,m.cable,.13,[[4.1,22.4,-1],[4.3,25,-1.6],[3.2,29,-2.4]])
 // Kick starter folded up behind the clutch cover.
 across(p,m.steel,4.7,20.8,4.9,.6,1.1,20);tube(p,m.steel,.32,[[5.1,20.8,4.9],[5.3,22.6,5.2],[5.3,25,4.6],[5.3,26.4,4]]);bar(p,m.steel,.36,[5.2,26.4,4],[6.4,26.4,3.7])
 // Expansion chamber: out of the port, forward and down round the left of the
 // down tube, under it in a loop, up the right side, then back under the panel.
 const line=[[0,23.8,-6,.95],[-.8,23.9,-7.6,1],[-2.4,22.6,-9.3,1.08],[-3,20,-10,1.18],[-2.4,17.4,-9.8,1.32],[-.4,16.2,-9.2,1.45],[2.1,16.2,-8.5,1.6],[4.4,17.4,-7.6,1.78],[5.5,20,-6.7,1.95],[5.7,23.2,-5.9,2.02],[5.6,26.2,-4.9,2.02],[5.3,28,-3,1.9],[5,28.7,-.4,1.6],[4.8,28.9,2.4,1.2],[4.6,28.9,5.4,.85],[4.4,29,11,.8],[4.6,29.6,18,.8],[5,30.6,25,.85]]
 flute(p,m.pipe,line,30,130)
 const seam=(i,r)=>{const q=line[i],n=line[min(line.length-1,i+1)],b=line[i-1],o=mesh(p,new T.TorusGeometry(r,.055,6,40),m.pipe,q[0],q[1],q[2]);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(n[0]-b[0],n[1]-b[1],n[2]-b[2]).normalize())}
 for(const [i,r] of [[2,1.1],[5,1.47],[6,1.62],[9,2.04],[11,1.92],[13,1.22]])seam(i,r)
 // Pressed weld line along the outside of the chamber, stamped number, springs.
 tube(p,m.pipe,.06,line.slice(6,14).map(([x,y,z,r])=>[x+r*.99,y,z]))
 for(const d of [-.8,.8])coil(p,m.steel,.06,range(0,1,60).map(t=>[d+.13*cos(t*20*PI),24.9+.13*sin(t*20*PI),-5.6-1.9*t]))
 for(const d of [0,1])coil(p,m.steel,.06,range(0,1,50).map(t=>[5.75-d*.2+.12*cos(t*18*PI),29.3-d+.12*sin(t*18*PI),4+2*t]))
 // Silencer on its rubber-mounted bracket at the right rear.
 const muffler=group(p,5.1,31.4,29.4);muffler.rotation.x=-.12
 disc(muffler,m.black,0,0,0,1.9,7,44);disc(muffler,m.black,0,0,-3.7,1.5,.7,36);disc(muffler,m.black,0,0,3.65,1.72,.4,40);disc(muffler,m.pipe,.1,-.2,4.4,.62,1.5,24);disc(muffler,m.dark,.1,-.2,5.16,.5,.03,20)
 for(const z of [-3.4,-1.6,3.3])ring(muffler,m.black,0,0,z,1.9,.07,44);for(let i=0;i<5;i++){const a=i*2*PI/5;nut(muffler,m.steel,1.35*cos(a),1.35*sin(a),3.9,.14,.16,[PI/2,0,0])}
 plate(p,m.black,5.4,[[28.6,35.6,.5],[30.2,35.6,.5],[30.6,33,.3],[28.2,32.8,.3]],.35);across(p,m.rubber,5.7,34.8,29.4,.62,.4,24);across(p,m.polish,5.95,34.8,29.4,.42,.14,20);across(p,m.steel,6.05,34.8,29.4,.2,.2,6)
}

// Move parts drawn in bike coordinates into the frame of the steering axis.
const headFrame=new T.Matrix4().compose(new T.Vector3(0,HEAD[0],HEAD[1]),new T.Quaternion().setFromAxisAngle(X,RAKE),new T.Vector3(1,1,1))
const toHead=headFrame.clone().invert()
const scaled=(root,shift)=>{for(const o of root.children){if(shift)o.geometry.applyMatrix4(shift);o.geometry.scale(inch,inch,inch)}return root}
const assemble=(make,m)=>{const g=new T.Group();make(g,m);return bake(g)}
const build=m=>{
 const about=new T.Matrix4().makeTranslation(0,-PIVOT[0],-PIVOT[1])
 const body=assemble((p,m)=>{chassis(p,m);engine(p,m);tank(p,m);seat(p,m);sides(p,m);tail(p,m)},m),bars=assemble((p,m)=>{upper(p,m);mudguard(p,m);mask(p,m)},m),legs=assemble(lower,m),arm=assemble(swingarm,m)
 const shade=crowd([[body],[bars],[legs],[arm]]);for(const o of [body,bars,legs,arm])shade(o)
 return {
  body:scaled(body),bars:scaled(bars,toHead),legs:scaled(legs,toHead),arm:scaled(arm,about),
  boot:scaled(tint(assemble((p,m)=>boot(m,p),m),(x,y,z)=>.5+.5*smooth(1.17,1.46,hypot(x,z)))),
  front:scaled(wheel(m,{radius:FRONT,rim:10.75,half:1.62,count:40,front:true})),rear:scaled(wheel(m,{radius:REAR,rim:9.3,half:2.1,count:34}))
 }
}
let parts
export function buildNettlewasp(scene,model){
 const m=materials()
 parts??=build(m)
 const p=group(scene),ground=-(spec.ride+spec.radius)
 const paint=grain(new T.MeshPhysicalMaterial({color:model.color,side:T.DoubleSide,metalness:0,roughness:.36,clearcoat:.45,clearcoatRoughness:.24}),18,.0016,.1,.05),rim=grain(mat(0xc9cccd,.9,.26),14,.001,.14,.05),lamp=new T.MeshBasicMaterial({color:0xff240d})
 const own=new Map([[m.paint,paint],[m.rim,rim],[m.lamp,lamp]])
 const dress=o=>{o=o.clone();o.traverse(c=>{if(own.has(c.material))c.material=own.get(c.material)});return o}
 const frame=group(p,0,ground,0);frame.add(dress(parts.body))
 const whip=rcAntenna(p,-3.4*inch,37.4*inch+ground,33.9*inch,paint);whip.scale.setScalar(.56)
 // Steering head, then everything that turns, then what slides on the legs.
 const head=group(frame,0,HEAD[0]*inch,HEAD[1]*inch);head.rotation.x=RAKE
 const bars=group(head);bars.add(dress(parts.bars))
 const legs=group(bars);legs.add(dress(parts.legs))
 const point=(y,z)=>new T.Vector3(0,y,z).applyMatrix4(toHead).multiplyScalar(inch)
 const clamp=point(GAITER[0],legZ(GAITER[0])),cuff=point(GAITER[1],legZ(GAITER[1])),reach=clamp.y-cuff.y
 const boots=[-1,1].map(e=>{const b=dress(parts.boot);b.position.set(e*LEG*inch,clamp.y,clamp.z);bars.add(b);return b})
 const hub=point(FRONT,-AXLE),front=group(legs,0,hub.y,hub.z),tireF=group(front);front.rotation.x=-RAKE;tireF.add(dress(parts.front))
 const arm=group(frame,0,PIVOT[0]*inch,PIVOT[1]*inch);arm.add(dress(parts.arm))
 const rear=group(arm,0,(REAR-PIVOT[0])*inch,(AXLE-PIVOT[1])*inch),tireR=group(rear);tireR.add(dress(parts.rear))
 // Where the leaning tire meets the ground, for dust, tracks and shadows.
 const lean=new T.Vector3()
 for(const o of [front,rear])o.getWorldPosition=v=>{
  o.updateWorldMatrix(true,false);lean.setFromMatrixColumn(p.matrixWorld,1).normalize();v.setFromMatrixPosition(o.matrixWorld)
  v.x-=lean.x*spec.radius;v.z-=lean.z*spec.radius;return v
 }
 const f={mount:front,tire:tireF},r={mount:rear,tire:tireR},span=(AXLE-PIVOT[1])*inch
 const roll=(tire,angle,blend)=>{tire.rotation.x+=Math.atan2(sin(angle-tire.rotation.x),cos(angle-tire.rotation.x))*blend}
 const now=[spec.ride,spec.ride]
 const rig={p,lamp,whip,wheels:[f,r,f,r],bars,radii:[FRONT*inch,REAR*inch],
  // Suspension and steering, from the same numbers the cars use.
  ride(steer,spin,lengths,blend){
   for(const i of [0,1])now[i]+=(lengths[i]-now[i])*blend
   bars.rotation.y=steer
   const up=(spec.ride-now[0])/cos(RAKE)
   legs.position.y=up
   for(const b of boots)b.scale.y=(reach-up)/inch
   arm.rotation.x=-asin(max(-.9,min(.9,(spec.ride-now[1])/span)))
   roll(tireF,Array.isArray(spin)?spin[0]:spin,blend);roll(tireR,Array.isArray(spin)?spin[1]:spin,blend)
  },
  fit(next){
   rig.model=next;const k=next.pick,s=k?.finish??0
   paint.color.setHex(palette[k?.paint??0]??next.color);paint.roughness=[.36,.7,.16][s];paint.clearcoat=[.45,.04,1][s];paint.clearcoatRoughness=[.24,.6,.04][s];glint(paint,k)
   rim.color.setHex([0xc9cccd,0x33363a,0xb58f4a,0xf4f7f8][k?.wheel??0])
   const size=next.radius/spec.radius,width=next.width/spec.width;for(const t of [tireF,tireR])t.scale.set(width,size,size)
  }}
 rig.fit(model);rig.ride(0,0,[spec.ride,spec.ride,spec.ride,spec.ride],1)
 return rig
}
