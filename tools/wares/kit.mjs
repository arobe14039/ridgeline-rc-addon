// Building blocks for the models in this folder. Nothing here is a scan: every
// outline is a formula, so it is as round from close by as its corners allow.
// Colors are painted on the corners, on top of a plain patch of the shared
// picture that only sets how much the surface shines (`skins`), or on top of a
// drawing of its own (`art`).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {loft as run} from '../../ridgeline/app/loft.js'
export {T}
const {PI,sin,cos,abs,min,max,floor,hypot,sqrt}=Math
// Plain patches of the shared picture: roughness, metal.
export const skins={gloss:[.16,0],glaze:[.28,0],satin:[.42,0],matt:[.62,0],dry:[.86,0],steel:[.3,.85],brass:[.34,.7],chrome:[.14,.92]}

// ---- Color. Linear light, like the renderer ------------------------------------------
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
export const hue=c=>typeof c==='string'?[1,3,5].map(i=>lin(parseInt(c.slice(i,i+2),16)/255)):c
export const mix=(a,b,t)=>{a=hue(a);b=hue(b);t=max(0,min(1,t));return a.map((v,i)=>v+(b[i]-v)*t)}
export const step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const hash=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)}
export function noise(x,y,z){
 const X=floor(x),Y=floor(y),Z=floor(z),u=step(0,1,x-X),v=step(0,1,y-Y),w=step(0,1,z-Z),l=(a,b,t)=>a+(b-a)*t,h=(a,b,c)=>hash(X+a,Y+b,Z+c)
 return l(l(l(h(0,0,0),h(1,0,0),u),l(h(0,1,0),h(1,1,0),u),v),l(l(h(0,0,1),h(1,0,1),u),l(h(0,1,1),h(1,1,1),u),v),w)*2-1
}
export const cloud=(x,y,z)=>(noise(x,y,z)*.6+noise(x*2.1+3,y*2.1,z*2.1+7)*.3+noise(x*4.3,y*4.3+5,z*4.3)*.15)

// ---- Surfaces ----------------------------------------------------------------------------
// f(u, v) gives [x, y, z]. Normals come from the formula, so there is no seam.
export function sheet(f,nu,nv,{flip=false,color,us,vs,solid=false}={}){
 const pos=[],nor=[],uv=[],idx=[],col=[],e=1e-3,a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3()
 const U=us??Array.from({length:nu+1},(_,i)=>i/nu),W=vs??Array.from({length:nv+1},(_,i)=>i/nv);nu=U.length-1;nv=W.length-1
 for(const v of W)for(const u of U){
   const p=f(u,v);pos.push(...p)
   // Near a pole one direction has no length: look a little further in.
   let q=v;for(let k=0;k<4;k++){
     const [A,B,C,D]=[f(u+e,q),f(u-e,q),f(u,min(1,q+e)),f(u,max(0,q-e))]
     a.set(A[0]-B[0],A[1]-B[1],A[2]-B[2]);b.set(C[0]-D[0],C[1]-D[1],C[2]-D[2]);n.crossVectors(a,b)
     if(n.lengthSq()>1e-16&&a.lengthSq()>1e-12)break
     q+=v>.5?-.004:.004
   }
   n.normalize();if(flip)n.negate();nor.push(n.x,n.y,n.z);uv.push(u,v)
   if(color)col.push(...hue(color(p,[n.x,n.y,n.z],u,v)))
 }
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
   const k=j*(nu+1)+i,l=k+nu+1,q=flip?[k,l,k+1,k+1,l,l+1]:[k,k+1,l,k+1,l+1,l]
   for(let t=0;t<6;t+=3){const [x,y,z]=[q[t],q[t+1],q[t+2]].map(i=>pos.slice(i*3,i*3+3)),g=hypot((y[1]-x[1])*(z[2]-x[2])-(y[2]-x[2])*(z[1]-x[1]),(y[2]-x[2])*(z[0]-x[0])-(y[0]-x[0])*(z[2]-x[2]),(y[0]-x[0])*(z[1]-x[1])-(y[1]-x[1])*(z[0]-x[0]));if(g>1e-9)idx.push(q[t],q[t+1],q[t+2])}
 }
 // `solid`: find out which side is the outside.
 if(solid){const c=[0,1,2].map(k=>pos.reduce((s,q,i)=>i%3===k?s+q:s,0)*3/pos.length);let out=0;for(let i=0;i<pos.length;i++)out+=(pos[i]-c[i%3])*nor[i];if(out<0){for(let i=0;i<nor.length;i++)nor[i]*=-1;for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]]}}
 return shape(pos,nor,uv,idx,color?col:null)
}
export function shape(pos,nor,uv,idx,col){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);if(!nor)g.computeVertexNormals();return g
}
// Turned on a lathe, from the middle of the underside, out, and up over the top.
// Points [radius, height, {s: sharp corner, c: color from here on}]. Between
// sharp corners the line is one smooth curve. wave(angle, r, y) bends the outline.
export function turned(points,{n=40,fine=3,wave,color,start=0}={}){
 const pos=[],nor=[],uv=[],col=[],idx=[],P=points.map(([r,y,o={}])=>({r,y,...o}));let paint=P[0].c??'#ffffff'
 const total=P.reduce((s,p,i)=>s+(i?hypot(p.r-P[i-1].r,p.y-P[i-1].y):0),0);let along=0
 const put=(q,t,c)=>{
   for(let i=0;i<=n;i++){
     const a=start+i/n*2*PI,w=(r,y,b)=>wave?wave(b,r,y):r,R=w(q.r,q.y,a),e=.004
     const d=wave?(w(q.r,q.y,a+e)-w(q.r,q.y,a-e))/(2*e):0,l=hypot(t[0],t[1])||1,nr=t[1]/l,ny=-t[0]/l
     // Around the axis the outline may bend in and out.
     const k=R>1e-4?-d/R*nr:0,x=nr*sin(a)+k*cos(a),z=nr*cos(a)-k*sin(a),m=hypot(x,ny,z)||1
     const p=[R*sin(a),q.y,R*cos(a)];pos.push(...p);nor.push(x/m,ny/m,z/m);uv.push(i/n,along/total);col.push(...hue(color?color(p,[x/m,ny/m,z/m],a,c):c))
   }
 }
 let last=-1
 const ring=(q,t,c,join)=>{put(q,t,c);const k=pos.length/3-(n+1);if(join)for(let i=0;i<n;i++){const a=last+i,b=k+i;if(hypot(pos[a*3],pos[a*3+2])>1e-5)idx.push(a,a+1,b);if(hypot(pos[b*3],pos[b*3+2])>1e-5)idx.push(a+1,b+1,b)}last=k}
 let from=0
 while(from<P.length-1){
   let to=from+1;while(to<P.length-1&&!P[to].s)to++
   const line=P.slice(from,to+1),at=i=>line[max(0,min(line.length-1,i))]
   const point=(i,t)=>{const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],f=k=>{const m=i>0?(c[k]-a[k])/2:(c[k]-b[k]),q=i<line.length-2?(d[k]-b[k])/2:(c[k]-b[k]),t2=t*t,t3=t2*t;return [(2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*m+(-2*t3+3*t2)*c[k]+(t3-t2)*q,(6*t2-6*t)*b[k]+(3*t2-4*t+1)*m+(-6*t2+6*t)*c[k]+(3*t2-2*t)*q]},[r,dr]=f('r'),[y,dy]=f('y');return [{r:max(0,r),y},[dr,dy]]}
   let join=false,was=null
   for(let i=0;i<line.length-1;i++){
     if(line[i].c)paint=line[i].c
     const steps=line.length===2?1:line[i].k??line[i].f??fine
     for(let j=i&&!line[i].c?1:0;j<=steps;j++){const [q,t]=point(i,j/steps);if(was&&(j||!line[i].c))along+=hypot(q.r-was.r,q.y-was.y);ring(q,t,paint,join&&!(i&&j===0));join=true;was=q}
   }
   from=to
 }
 return shape(pos,nor,uv,idx,col)
}
// A rounded lump. size: half sizes. bump(direction) stretches it. Poles along `axis`.
export function lump([x,y,z],{n=24,m=16,bump,axis='y',color}={}){
 const f=(u,v)=>{const a=u*2*PI,b=v*PI;let d=[sin(b)*sin(a),-cos(b),sin(b)*cos(a)];if(axis==='x')d=[d[1],-d[0],d[2]];else if(axis==='z')d=[d[0],-d[2],d[1]];const k=bump?bump(d):1;return [d[0]*x*k,d[1]*y*k,d[2]*z*k]}
 return sheet(f,n,m,{color})
}
// A round rod through points, thickness r(t) or [across, up].
export function tube(points,r,{n=10,steps=24,closed=false,color,caps=true}={}){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'centripetal'),K=steps,frames=path.computeFrenetFrames(K,closed)
 // Frames that never spin round the rod.
 const g=new T.BufferGeometry(),pos=[],uv=[],idx=[],p=new T.Vector3(),size=t=>{const s=typeof r==='function'?r(t):r;return Array.isArray(s)?s:[s,s]}
 for(let i=0;i<=K;i++){path.getPointAt(closed&&i===K?0:i/K,p);const [a,b]=size(i/K),N=frames.normals[i],B=frames.binormals[i];for(let j=0;j<=n;j++){const o=j/n*2*PI,s=sin(o)*a,c=-cos(o)*b;pos.push(p.x+N.x*c+B.x*s,p.y+N.y*c+B.y*s,p.z+N.z*c+B.z*s);uv.push(j/n,i/K)}}
 for(let i=0;i<K;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,a+1,b,b+1)}
 if(caps&&!closed)for(const i of [0,K]){path.getPointAt(i/K,p);const t=path.getTangentAt(i/K),[a,b]=size(i/K),s=min(a,b)*.55*(i?1:-1),m=pos.length/3;pos.push(p.x+t.x*s,p.y+t.y*s,p.z+t.z*s);uv.push(.5,i/K);for(let j=0;j<n;j++){const q=i*(n+1)+j;i?idx.push(q+1,q,m):idx.push(q,q+1,m)}}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 // One normal on both sides of the seam.
 const N=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
 for(let i=0;i<=K;i++){const k=i*(n+1);a.fromBufferAttribute(N,k).add(b.fromBufferAttribute(N,k+n)).normalize();N.setXYZ(k,a.x,a.y,a.z);N.setXYZ(k+n,a.x,a.y,a.z)}
 if(closed)for(let j=0;j<=n;j++){const q=K*(n+1)+j;a.fromBufferAttribute(N,j).add(b.fromBufferAttribute(N,q)).normalize();N.setXYZ(j,a.x,a.y,a.z);N.setXYZ(q,a.x,a.y,a.z)}
 return g
}
export const box=(w,h,d,r=.06,k=2)=>!r?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,k,min(r,w/2.01,h/2.01,d/2.01))
export const loft=(stations,o)=>run(stations,o)
// A flat outline [[x, y], …] made `deep` thick with round edges, facing +z.
export function cut(points,deep,round=.05,{smooth=false,holes=[],k=2,curve=10}={}){
 const V=points.map(p=>new T.Vector2(...p)),s=new T.Shape(smooth?new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[0],p[1],0)),true,'centripetal').getPoints(smooth===true?points.length*4:smooth).slice(0,-1).map(p=>new T.Vector2(p.x,p.y)):V)
 for(const [x,y,r] of holes){const h=new T.Path();h.absarc(x,y,r,0,2*PI,true);s.holes.push(h)}
 const g=new T.ExtrudeGeometry(s,{depth:max(.001,deep-2*round),bevelEnabled:round>0,bevelSize:round,bevelThickness:round,bevelOffset:-round,bevelSegments:k,curveSegments:curve});g.translate(0,0,-max(.001,deep-2*round)/2)
 return crease(g,.6)
}
// Smooth where faces nearly agree, sharp elsewhere.
export function crease(g,angle=.6){
 g=g.index?g.toNonIndexed():g;const P=g.attributes.position,n=P.count,at=new Map(),face=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),N=new Float32Array(n*3),key=i=>[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*2e3)).join()
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1).sub(a);c.fromBufferAttribute(P,i+2).sub(a);const f=b.clone().cross(c);face.push({f,u:f.clone().normalize()});for(let k=0;k<3;k++){const q=key(i+k);at.has(q)||at.set(q,[]);at.get(q).push(i/3)}}
 for(let i=0;i<n;i++){const me=face[floor(i/3)];a.set(0,0,0);for(const k of at.get(key(i)))if(face[k].u.dot(me.u)>cos(angle))a.add(face[k].f);a.normalize().toArray(N,i*3)}
 g.setAttribute('normal',new T.BufferAttribute(N,3));return g
}

// ---- Putting a model together -----------------------------------------------------------
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler()
export function ware(){
 const parts=[]
 const o={parts,
   // skin: a name from `skins`; {art, wrap: [low, high]} for a drawing round it; {art, at(x, y, z)}
   // for any other place in a drawing, [u, v] from the top left.
   add(g,skin,color=null,at=[0,0,0],turn=[0,0,0],size=[1,1,1]){
     const own=g.attributes.color,n=g.attributes.position.count,P=g.attributes.position,N=g.attributes.normal
     if(!own||color){const c=new Float32Array(n*3),flat=typeof color==='function'?null:hue(color??'#ffffff');for(let i=0;i<n;i++)c.set(flat??hue(color([P.getX(i),P.getY(i),P.getZ(i)],[N.getX(i),N.getY(i),N.getZ(i)],i)),i*3);g.setAttribute('color',new T.BufferAttribute(c,3))}
     // Once round a turned thing, seam at +z before `turn`.
     if(skin.wrap){const uv=g.attributes.uv,[a,b]=skin.wrap;for(let i=0;i<n;i++)uv.setY(i,1-(P.getY(i)-a)/(b-a))}
     if(skin.art&&skin.at){const uv=g.attributes.uv;for(let i=0;i<n;i++)uv.setXY(i,...skin.at(P.getX(i),P.getY(i),P.getZ(i),N.getY(i),N.getX(i),N.getZ(i)))}
     g.applyMatrix4(M.compose(new T.Vector3(...at),Q.setFromEuler(E.set(...turn,'YXZ')),new T.Vector3(...size)))
     parts.push({g,skin});return o
   },
   // The same thing again elsewhere.
   ring(count,f){for(let i=0;i<count;i++)f(i/count*2*PI,i);return o}}
 return o
}
// One mesh out of the parts, darker toward the ground and underneath.
export function join({parts},{shade=.28,fit,middle=false}={}){
 const pos=[],nor=[],uv=[],col=[],idx=[],own=[]
 for(const {g,skin} of parts){
   const k=pos.length/3,{position:P,normal:N,uv:U,color:C}=g.attributes
   for(let i=0;i<P.count;i++){pos.push(...[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*1e5)/1e5));nor.push(N.getX(i),N.getY(i),N.getZ(i));uv.push(U.getX(i),U.getY(i));col.push(C.getX(i),C.getY(i),C.getZ(i));own.push(skin)}
   if(g.index)for(const i of g.index.array)idx.push(k+i);else for(let i=0;i<P.count;i++)idx.push(k+i)
 }
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];pos.forEach((v,i)=>{lo[i%3]=min(lo[i%3],v);hi[i%3]=max(hi[i%3],v)})
 // To the exact size the courses were laid out for.
 const k=fit?fit.map((s,i)=>s?s/(hi[i]-lo[i]):1):[1,1,1],mid=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
 for(let i=0;i<pos.length;i+=3){
   for(let j=0;j<3;j++)pos[i+j]=(pos[i+j]-mid[j])*k[j]
   const n=[0,1,2].map(j=>nor[i+j]/k[j]),l=hypot(...n)||1;for(let j=0;j<3;j++)nor[i+j]=n[j]/l
   const h=pos[i+1]/((hi[1]-lo[1])*k[1]),s=(1-shade*(1-step(0,.42,h)))*(1-.7*shade*max(0,-nor[i+1]));for(let j=0;j<3;j++)col[i+j]=max(0,col[i+j]*s)
 }
 if(middle){const half=(hi[1]-lo[1])*k[1]/2;for(let i=1;i<pos.length;i+=3)pos[i]-=half}
 return {pos,nor,uv,col,idx,own,stretch:k}
}
