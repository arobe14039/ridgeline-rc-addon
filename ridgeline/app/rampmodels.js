// Copied by tools/sync-mega-ramp.mjs from ridgeline-unreal, scripts/kitchen-ramp, acc01933. Change it there.
import {RoundedBoxGeometry as RBG} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries as merge} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {FLOOR} from './rampcourse.js'
import {smooth,TOP,HALF,HOMEX,COUNTER,line,LENGTH,banks,hits,molds,wings,doors,home,openings,shape,gaps,mid,steep,level,surface,half,point,wall,UP,upLength,upPoint,DECK,height} from './ramplayout.js'
const {sin,cos,tan,abs,min,max,hypot,PI,sqrt,atan2,floor,ceil,round}=Math,RAD=PI/180
// Draws the Big Dipper inside the web game's page: put.sh and export.cjs join course.mjs, layout.mjs and this file.
// Uses the Kitchen's own materials (found in the scene), so Unreal already has them. Only the signs' picture is new.
// Every part is a closed shape. build() returns {parts:[{name,class,mesh}]}; class as in export/kitchen/static.json.
export function build(T,scene,EX,only){
const V=T.Vector3,UPV=new V(0,1,0),{clamp,lerp}=T.MathUtils
// ---- Materials of the Kitchen, by the names that the export gives them.
const lib={};scene.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())if(m&&!m.isMeshBasicMaterial){const n=EX.material(m);lib[n]??=m}})
const M={ply:'M_pic_dbvgde1b4',oak:'M_pic_19mds4mfux',paint:'M_grain_6miimn1hn',gloss:'M_grain_x9670ejkc',steel:'M_grain_156atsh14u',tape:'M_cffffff_1pit8o2v00',matt:'M_grain_a1znh1mz',room:'M_shader_waokr0nga',top:'M_pools_vig6fh1t1',teal:'M_pools_u9yt5ikwo',card:'M_pic_15mwxsyxa6',crumb:'M_grain_1wfkjwh1v8'}
for(const [k,n] of Object.entries(M)){if(!lib[n])throw new Error('no material '+k+' '+n);M[k]=lib[n]}
const C={honey:0xc98a45,light:0xe6b070,walnut:0x7d4a26,dark:0x5f3a20,teal:0x2f8a86,cream:0xf3e2c0,terra:0xc8623a,olive:0x7d8c46,must:0xe0a63a,tape:0x2b6fd6,orange:0xe8742a,copper:0xd07a42,iron:0x2b2a33,yellow:0xf7ad12,red:0xb8392b,white:0xfbf3e2}
let seed=4711;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=l=>l[floor(rnd()*l.length)]
// ---- Collecting: triangles per part and material.
const bags=new Map(),tint=new T.Color();let part='ramp',cls='solid'
const life=[] // what moves: {name, move, at:[x,y,z,turn], scale, phase, rate, radius}
// Chance starts anew for every part, so that a change to one leaves the files of the others as they are.
const turns_={},into=(name,c,f)=>{const [p,q,r]=[part,cls,seed];if(p!==name){const n=turns_[name]=(turns_[name]??0)+1;seed=[...name].reduce((a,x)=>(a*31+x.charCodeAt(0))%2147483629,n*7919)+1}part=name;cls=c;f();part=p;cls=q;seed=r}
function add(mat,g,color=0xffffff,shade=1,stuff){
 if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()])
 const n=g.attributes.position.count,c=new Float32Array(n*3)
 if(g.attributes.tone){const t=g.attributes.tone;for(let i=0;i<n;i++){tint.set(color).multiplyScalar(shade*t.getX(i));tint.toArray(c,i*3)}g.deleteAttribute('tone')}
 else{tint.set(color).multiplyScalar(shade);for(let i=0;i<n;i++)tint.toArray(c,i*3)}
 g.setAttribute('color',new T.BufferAttribute(c,3))
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
 if(mat===M.room)g.setAttribute('stuff',new T.BufferAttribute(new Float32Array(n).fill(stuff??0),1))
 const k=part+'|'+cls;if(!bags.has(k))bags.set(k,new Map());const b=bags.get(k);if(!b.has(mat))b.set(mat,[]);b.get(mat).push(g)}
const geo=(P,U,I,N,tone)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);if(N)g.setAttribute('normal',new T.Float32BufferAttribute(N,3));else g.computeVertexNormals();if(tone)g.setAttribute('tone',new T.Float32BufferAttribute(tone,1));return g}
// ---- A timber from a to b with planed edges. wide across, high along `up`. Its middle runs through a and b.
const vA=new V,vB=new V,dir=new V,R_=new V,U_=new V
function bar(a,b,wide,high,mat,color,{up=UPV,shade=.86+rnd()*.24,cut=min(.09,wide*.2,high*.2)}={}){
 vA.set(...a);vB.set(...b);dir.subVectors(vB,vA);const L=dir.length();if(L<.02)return;dir.divideScalar(L)
 const u=Array.isArray(up)?new V(...up):up;R_.crossVectors(dir,u);if(R_.lengthSq()<1e-4)R_.crossVectors(dir,new V(1,0,0));R_.normalize();U_.crossVectors(R_,dir)
 const w=wide/2,h=high/2,c=cut,ring=[[-w,-h+c],[-w,h-c],[-w+c,h],[w-c,h],[w,h-c],[w,-h+c],[w-c,-h],[-w+c,-h]],P=[],N=[],U=[],I=[],strip=floor(rnd()*8),off=rnd()
 const at=(x,y,t)=>[vA.x+R_.x*x+U_.x*y+dir.x*t*L,vA.y+R_.y*x+U_.y*y+dir.y*t*L,vA.z+R_.z*x+U_.z*y+dir.z*t*L]
 for(let i=0;i<8;i++){const p=ring[i],q=ring[(i+1)%8],dx=q[0]-p[0],dy=q[1]-p[1],n=hypot(dx,dy),nx=-dy/n,ny=dx/n,k=P.length/3
  for(const [r,t] of [[p,0],[q,0],[q,1],[p,1]]){P.push(...at(r[0],r[1],t));N.push(R_.x*nx+U_.x*ny,R_.y*nx+U_.y*ny,R_.z*nx+U_.z*ny)
   const x=abs(dx)>abs(dy)?r[0]/max(wide,.8):r[1]/max(high,.8);U.push((strip+.5+clamp(x,-.46,.46))/8,off+t*L/24)}
  I.push(k,k+1,k+2,k,k+2,k+3)}
 for(const t of [0,1]){const k=P.length/3,s=t?1:-1;for(const r of ring){P.push(...at(r[0],r[1],t));N.push(dir.x*s,dir.y*s,dir.z*s);U.push((strip+.5+clamp(r[0]*.3,-.4,.4))/8,off+r[1]*.02)}
  for(let i=1;i<7;i++)t?I.push(k,k+i,k+i+1):I.push(k,k+i+1,k+i)}
 // bar's rings run clockwise seen from b: turn the faces outward.
 const g=geo(P,U,I,N);fix(g);add(mat,g,color,shade)}
// Faces that look against their normals are turned round.
function fix(g){const p=g.attributes.position,n=g.attributes.normal,I=g.index.array,a=new V,b=new V,c=new V,m=new V
 for(let i=0;i<I.length;i+=3){a.fromBufferAttribute(p,I[i]);b.fromBufferAttribute(p,I[i+1]);c.fromBufferAttribute(p,I[i+2]);b.sub(a);c.sub(a);b.cross(c);m.fromBufferAttribute(n,I[i]);if(b.dot(m)<0){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}}return g}
// A round rod along points, closed at both ends.
function rod(points,r,mat,color,{sides=12,shade=1,stuff}={}){
 const base=[],pts=points.map(p=>new V(...p)),P=[],N=[],U=[],I=[];let long=0
 const nor=new V(0,1,0);pts.forEach((p,i)=>{const t=new V().subVectors(pts[min(i+1,pts.length-1)],pts[max(i-1,0)]).normalize()
  if(!i&&abs(t.y)>.9)nor.set(1,0,0);nor.addScaledVector(t,-nor.dot(t)).normalize();const bi=new V().crossVectors(t,nor);if(i)long+=p.distanceTo(pts[i-1])
  base.push(P.length/3);for(let k=0;k<=sides;k++){const a=k/sides*2*PI,x=cos(a),y=sin(a);const n=new V().addScaledVector(nor,x).addScaledVector(bi,y);P.push(p.x+n.x*r,p.y+n.y*r,p.z+n.z*r);N.push(n.x,n.y,n.z);U.push(k/sides*.12+.1,long/24)}
  if(i)for(let k=0;k<sides;k++){const a=base[i-1]+k,b=base[i]+k;I.push(a,a+1,b+1,a,b+1,b)}
  if(!i||i===pts.length-1){const s=i?1:-1,o=P.length/3;for(let k=0;k<sides;k++){const a=k/sides*2*PI,n=new V().addScaledVector(nor,cos(a)).addScaledVector(bi,sin(a));P.push(p.x+n.x*r,p.y+n.y*r,p.z+n.z*r);N.push(t.x*s,t.y*s,t.z*s);U.push(.1,.1)}for(let k=1;k<sides-1;k++)I.push(o,o+k,o+k+1)}
 });add(mat,fix(geo(P,U,I,N)),color,shade,stuff)}
const box=(x,y,z,a,b,c,mat,color,{r=.12,turn=0,shade=1,stuff,tilt=0,roll=0}={})=>{const g=new RBG(a,b,c,2,min(r,a/2.01,b/2.01,c/2.01));g.applyMatrix4(new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(tilt,turn,roll,'YXZ')),new V(1,1,1)));add(mat,g,color,shade,stuff)}
const lathe=(points,x,y,z,mat,color,{n=40,shade=1,stuff,turn}={})=>{const g=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n);if(turn)g.applyMatrix4(turn);g.translate(x,y,z);add(mat,g,color,shade,stuff)}
// ---- Places on the lane
// lane: (s,w) -> [x,y,z]. Both lanes (the ramp and the way up) are drawn by the same code.
const ramp={at:(s,w)=>{const p=point(s,w);return [p.x,p.y,p.z]}},up={at:(u,w)=>{const p=upPoint(u,w);return [p.x,p.y,p.z]}}
// Points of a strip at rows S and columns W, `lift` metres along the normal (down: along y).
function grid(lane,S,W,lift=0){const lo=S[0],hi=S.at(-1),e=.04;return S.map(s=>W.map(w=>{const p=new V(...lane.at(s,w));if(!lift)return p
  const a=new V(...lane.at(max(lo,s-e),w)),b=new V(...lane.at(min(hi,s+e),w)),c=new V(...lane.at(s,w-e)),d=new V(...lane.at(s,w+e));b.sub(a);d.sub(c);b.cross(d).normalize();if(b.y<0)b.negate();return p.addScaledVector(b,lift)}))}
const rows=(a,b,step)=>{const n=max(1,ceil((b-a)/step-1e-6));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)}
// One sheet: closed, `thick` deep, with darker rims so that every joint reads as a joint.
function sheet(lane,S,W,thick,mat,color,{shade=1,uv,rim=true,layers=true,lift=0}={}){
 const e=.045,q=rim?[S[0],S[0]+e,...S.slice(1,-1),S.at(-1)-e,S.at(-1)]:S,v=rim?[W[0],W[0]+e,...W.slice(1,-1),W.at(-1)-e,W.at(-1)]:W,top=grid(lane,q,v,lift),P=[],U=[],I=[],K=[],a0=rnd(),b0=rnd(),n=v.length
 uv??=(s,w)=>[w/3.7+a0,s/7+b0]
 top.forEach((r,i)=>r.forEach((p,j)=>{P.push(p.x,p.y,p.z);U.push(...uv(q[i],v[j]));K.push(rim&&(i===0||j===0||i===q.length-1||j===n-1)?.5:1)}))
 for(let i=0;i<q.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;I.push(a,b,b+1,a,b+1,a+1)}
 const g=geo(P,U,I,null,K);if(up3(g))flip(g);const N=g.attributes.normal
 // Underside: the same points, pushed back along their normals.
 const P2=[],U2=[],I2=[],T2=[];for(let i=0;i<P.length;i+=3)P2.push(P[i]-N.array[i]*thick,P[i+1]-N.array[i+1]*thick,P[i+2]-N.array[i+2]*thick),U2.push(U[i/3*2],U[i/3*2+1]),T2.push(.8)
 const src=g.index.array;for(let i=0;i<src.length;i+=3)I2.push(src[i],src[i+2],src[i+1])
 // Sides
 const loop=[];for(let j=0;j<n;j++)loop.push(j);for(let i=1;i<q.length;i++)loop.push(i*n+n-1);for(let j=n-2;j>=0;j--)loop.push((q.length-1)*n+j);for(let i=q.length-2;i>0;i--)loop.push(i*n)
 const steps=layers&&thick>.15?[0,.33,.33,.66,.66,1]:[0,1],P3=[],U3=[],I3=[],T3=[]
 for(let k=0;k<loop.length;k++){const a=loop[k],b=loop[(k+1)%loop.length]
  for(let m=0;m<steps.length-1;m+=2){const o=P3.length/3,t=steps.length>2&&m===2?.55:.9;for(const [i,h] of [[a,steps[m]],[b,steps[m]],[b,steps[m+1]],[a,steps[m+1]]]){for(let c=0;c<3;c++)P3.push(P[i*3+c]-N.array[i*3+c]*thick*h);U3.push(U[i*2]+h*.02,U[i*2+1]);T3.push(t)}I3.push(o,o+1,o+2,o,o+2,o+3)}}
 // Thin seams between the layers would be open: close them by letting each layer reach the next one.
 for(let i=0;i<P3.length;i+=3);const s3=geo(P3,U3,I3,null,T3)
 // Which way round? The sides must look away from the middle of the sheet.
 {const m=new V;for(const r of top)for(const p of r)m.add(p);m.divideScalar(P.length/3);const p=s3.attributes.position,nn=s3.attributes.normal;let d=0;for(let i=0;i<p.count;i+=4)d+=(p.getX(i)-m.x)*nn.getX(i)+(p.getY(i)-m.y)*nn.getY(i)+(p.getZ(i)-m.z)*nn.getZ(i);if(d<0)flip(s3)}
 add(mat,g,color,shade);add(mat,geo(P2,U2,I2,null,T2),color,shade*.9);add(mat,s3,color,shade)}
const up3=g=>{const n=g.attributes.normal;let y=0;for(let i=0;i<n.count;i++)y+=n.getY(i);return y<0}
const flip=g=>{const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}const n=g.attributes.normal.array;for(let i=0;i<n.length;i++)n[i]=-n[i]}
// A beam that follows the lane at w, its top `down` below the surface.
function follow(lane,S,w,wide,high,down,mat,color,shade=1){
 const e=.05,lo=S[0],hi=S.at(-1),P=[],U=[],I=[],strip=floor(rnd()*8),off=rnd();let long=0,last=null
 S.forEach((s,i)=>{const c=lane.at(s,w),a=lane.at(s,w-wide/2),b=lane.at(s,w+wide/2);if(last)long+=hypot(c[0]-last[0],c[1]-last[1],c[2]-last[2]);last=c
  for(const [p,y] of [[a,-down],[b,-down],[b,-down-high],[a,-down-high]])P.push(p[0],p[1]+y,p[2])})
 // Four sides with their own corners, then the ends.
 const Q=[],F=[];for(let k=0;k<4;k++){const o=Q.length/3;S.forEach((_,i)=>{let l=0;for(let j=1;j<=i;j++)l+=0;for(const m of [k,(k+1)%4]){const t=(i*4+m)*3;Q.push(P[t],P[t+1],P[t+2]);U.push((strip+(m===k?.1:.9))/8,off+(S[i]-lo)/24)}});for(let i=0;i<S.length-1;i++){const a=o+i*2;F.push(a,a+1,a+3,a,a+3,a+2)}}
 for(const i of [0,S.length-1]){const o=Q.length/3;for(let m=0;m<4;m++){const t=(i*4+m)*3;Q.push(P[t],P[t+1],P[t+2]);U.push((strip+.5)/8,off)}i?F.push(o,o+1,o+2,o,o+2,o+3):F.push(o,o+2,o+1,o,o+3,o+2)}
 const g=geo(Q,U,F);outward(g);add(mat,g,color,shade)}
// Closed shape: if its volume is negative it is inside out.
function outward(g){const p=g.attributes.position.array,I=g.index.array;let v=0;for(let i=0;i<I.length;i+=3){const [a,b,c]=[I[i]*3,I[i+1]*3,I[i+2]*3];v+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])-p[a+1]*(p[b]*p[c+2]-p[b+2]*p[c])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c])}if(v<0)flip(g);return g}
// Paint and tape: thin, without collision.
function sticker(lane,S,W,mat,color,{shade=1,lift=.028,uv}={}){const t=grid(lane,S,W,lift),P=[],U=[],I=[],n=W.length;t.forEach((r,i)=>r.forEach((p,j)=>{P.push(p.x,p.y,p.z);U.push(...(uv?uv(S[i],W[j]):[W[j]*.2,S[i]*.2]))}))
 for(let i=0;i<S.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;I.push(a,b,b+1,a,b+1,a+1)}const g=geo(P,U,I);if(up3(g))flip(g);into(part.replace(/$/,'_paint'),'soft',()=>add(mat,g,color,shade))}
function chevron(lane,s,w,half,color=C.yellow,long=.9,bent=1.5){ // points the way of travel
 // Fine enough to follow the lane where it bends from one slope into the next.
 const f=x=>s-abs(x)/half*bent,W=Array.from({length:9},(_,i)=>half*(i/4-1)),D=[0,1,2,3].map(i=>i*long/3),k=D.length,P=[],I=[],U=[]
 for(const x of W)for(const d of D){const p=grid(lane,[f(x)+d-.05,f(x)+d,f(x)+d+.05],[w+x],.052)[1][0];P.push(p.x,p.y,p.z);U.push(x*.2,d*.2)}
 for(let i=0;i<W.length-1;i++)for(let j=0;j<k-1;j++){const a=i*k+j;I.push(a,a+k,a+k+1,a,a+k+1,a+1)}const g=geo(P,U,I);if(up3(g))flip(g);into(part+'_paint','soft',()=>add(M.paint,g,color))}
const need=n=>!only||only.includes(n)
// The lane itself, its timbers, the tower and the way up. Runs inside build() of models.js.
const flatAt=(lane,a,b,w=0)=>{const p=lane.at(a,w),q=lane.at(b,w);for(let i=1;i<12;i++){const m=lane.at(a+(b-a)*i/12,w);if(abs(p[1]+(q[1]-p[1])*i/12-m[1])>.004)return false}return true}
const DECKT=.32,w1_=z=>z.w[1]-.7
const [G1,G2,G3,G4,G5]=gaps,E_=1e-5,[B1,B2,B3,B4]=banks.map(b=>[b.a-b.fore,b.b+b.aft]),[MA,MB]=molds,TABLE=LENGTH-(COUNTER.x1-HOMEX)
// Every part is shorter than 95 m: a, b along the lane, w: only this side, c: color of the edges, n: name, bank.
const zones=[
 {a:0,b:G1.d0,c:C.teal,n:'run'},{a:G1.d0+G1.shelf[0]+E_,b:G1.d1+G1.long,w:[-HALF,G1.split],c:C.terra,n:'hill1'},{a:G1.d1+G1.long+E_,b:G2.d0,c:C.terra,n:'hill1'},
 {a:G2.d0+G2.shelf[0]+E_,b:G2.d1+G2.long,w:[-HALF,G2.split],c:C.must,n:'hill2'},{a:G2.d1+G2.long+E_,b:MA.a,c:C.must,n:'hill2'},{a:MA.a,b:B1[0],c:C.must,n:'mold_south',mold:1},
 {a:B1[0],b:B1[1],c:C.teal,n:'bank1',bank:1,mold:2},{a:B1[1],b:G3.d0,c:C.terra,n:'mold_west1',mold:1},{a:G3.d1+E_,b:B2[0],c:C.must,n:'mold_west2',mold:1},
 {a:B2[0],b:B2[1],c:C.orange,n:'bank2',bank:1,mold:2},{a:B2[1],b:MA.b,c:C.teal,n:'mold_north1',mold:1},{a:MA.b,b:G4.d0,c:C.olive,n:'north'},
 {a:G4.d1+E_,b:G5.d0,c:C.red,n:'isle'},{a:G5.d1+E_,b:MB.a,c:C.must,n:'glide'},{a:MB.a,b:B3[0],c:C.must,n:'mold_glide',mold:1},{a:B3[0],b:B3[1],c:C.teal,n:'bank3',bank:1,mold:2},{a:B3[1],b:MB.b,c:C.terra,n:'mold_rise',mold:1},{a:MB.b,b:B4[0],c:C.terra,n:'rise'},{a:B4[0],b:B4[1],c:C.must,n:'bank4',bank:1},{a:B4[1],b:LENGTH,c:C.terra,n:'home',mold:1}]
// A hair before the jump: a rounding error past it would already be the height of the landing, a wall across the lane.
for(const z of zones)if(gaps.some(g=>abs(g.d0-z.b)<.01))z.b-=1e-6
// Where the hollow of the lane fades out toward a level place.
const fades=(a,b)=>[...molds.map(m=>[m.a-7,m.a]),...molds.map(m=>[m.b,m.b+7])].some(([p,q])=>a<q&&b>p)
const mix=(a,b)=>fades(a,b)||rows(a,b,1).some(s=>level(s)>.001&&level(s)<.999)
// Where the lane is open to the side: along the molds, on the right.
const spans=(a,b,k)=>{let L=[[a,b]];if(k>0)for(const [a,b] of openings)L=L.flatMap(([p,q])=>[[p,min(q,a)],[max(p,b),q]].filter(([x,y])=>y-x>.3));return L}
const sheets=[0xe9b777,0xe2ab69,0xefc084,0xe5b172]
for(const z of zones)if(z.mold!==1&&(need(z.n)||need('track')))into(z.n,'solid',()=>{
 const [w0,w1]=z.w??[-HALF,HALF],cols=z.w?[w0,w1]:[w0,-2.35,2.35,w1],n=max(1,round((z.b-z.a)/7.4)),len=(z.b-z.a)/n
 // Sheets of plywood, each a little different, laid row by row.
 for(let i=0;i<n;i++){const a=z.a+i*len,b=i<n-1?a+len:z.b,fine=z.bank||steep(a)+steep(b)>0||mix(a,b)?.5:flatAt(ramp,a,b,(w0+w1)/2)?len:.6
  for(let c=0;c<(z.mold?1:cols.length-1);c++){const W=z.bank||steep(a)+steep(b)>0||mix(a,b)?rows(cols[c],cols[c+1],.6):cols[c+1]-cols[c]>4.4&&cols[c]*cols[c+1]>0?rows(cols[c],cols[c+1],.78):[cols[c],...(cols[c]<-2.61?rows(-6.4,-2.6,.8).filter(w=>w>cols[c]&&w<cols[c+1]):[]),cols[c+1]]
   sheet(ramp,rows(a,b,fine),W,DECKT,M.ply,z.bank&&c===0?(i%2?C.white:z.c):!z.bank&&!z.w&&c!==1&&i%3===1?z.c:pick(sheets),{shade:.93+rnd()*.12})}}
 // Curbs, in painted lengths, just outside the lane.
 for(const k of [-1,1]){const w=k<0?w0-.24:w1+.24;if(z.w&&k>0){follow(ramp,rows(z.a,z.b,.6),w1-.16,.3,.02,-.03,M.tape,C.tape);continue}
  if(z.bank&&k<0){const m=round((z.b-z.a)/2.9),l=(z.b-z.a)/m;for(let i=0;i<m;i++)panel(z.a+i*l+(i?.02:0),z.a+(i+1)*l-(i<m-1?.02:0),i%2?C.white:z.c);continue}
  for(const [A,B] of spans(z.a,z.b,k)){const m=max(1,round((B-A)/2.9)),l=(B-A)/m;for(let i=0;i<m;i++)follow(ramp,rows(A+i*l+(i?.02:.04),A+(i+1)*l-(i<m-1?.02:.04),z.bank?.6:.75),w,.48,.95,-.42,M.paint,i%2?C.white:z.c,.95+rnd()*.1)}}
 // Stringers under the sheets.
 for(const w of z.w?[w0+.5,(w0+w1)/2,w1-.5]:z.mold?[-6.4,-2.6]:[-6.4,-2.35,2.35,6.4]){const S=rows(z.a+.05,z.b-.05,z.bank?.8:1);follow(ramp,S,w,.42,.95,DECKT+.005,M.oak,C.honey,.8+rnd()*.15)}
 for(const s of rows(z.a+.6,z.b-.6,3.7)){const q=rows(w0+.35,(z.mold?-2.4:w1)-.05,z.bank||steep(s)>0?1.7:99),d=.8+rnd()*.15;for(let i=1;i<q.length;i++)bar(low(s,q[i-1]-(i>1?.03:0),DECKT+.65),low(s,q[i]+(i<q.length-1?.03:0),DECKT+.65),.4,.5,M.oak,C.light,{shade:d})}
 // Tape along the inside of both curbs and arrows.
 for(const k of [-1,1])if(!z.w)for(const [A,B] of spans(z.a,z.b,k))for(let s=A+.5;s<B-1.6;){const l=min(B-.3-s,2+rnd()*.8);sticker(ramp,rows(s,s+l,.7),[k*(HALF-.34)-.13,k*(HALF-.34)+.13],M.tape,C.tape);s+=l+.9+rnd()*.4}
 // The end of a jump: a round copper edge, flush with the way.
})
// A piece of the wall outside a bank: inner face, top, back and foot, closed at both ends.
function panel(a,b,color){const S=rows(a,b,.6),T=[0,.12,.25,.38,.5,.62,.75,.88,1],ring=s=>[...T.map(t=>wall(s,t)),...[...T].reverse().map(t=>wall(s,t,.3))].map(p=>[p.x,p.y,p.z]),R=S.map(ring),n=T.length*2,V4=[],U=[],F=[],k=rnd()*5
 for(let m=0;m<n;m++){const o=V4.length/3;R.forEach((r,j)=>{for(const q of [m,(m+1)%n]){V4.push(...r[q]);U.push(S[j]/7+k,(q%T.length)/12)}});for(let j=0;j<S.length-1;j++){const o2=o+j*2;F.push(o2,o2+1,o2+3,o2,o2+3,o2+2)}}
 for(const j of [0,S.length-1])for(let q=0;q<T.length-1;q++){const o=V4.length/3;for(const e of [q,q+1,n-2-q,n-1-q]){V4.push(...R[j][e]);U.push(0,0)}F.push(...(j?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]))}
 add(M.paint,outward(geo(V4,U,F)),color,.97)}
function low(s,w,d){const p=ramp.at(s,w);p[1]-=d;return p}
// It follows the hollow of the lane: a straight bar would stand up to half a metre above it.
const edge=(p)=>rod(p.map(q=>[q.x,q.y,q.z]),.35,M.steel,C.copper,{sides:20})
const lip=(s,a,b)=>edge(grid(ramp,[s-.05,s],rows(a,b,.4),-.38)[1])
if(need('track')){for(const g of gaps){const by=zones.find(z=>abs(z.b-g.d0)<.01).n,on=zones.find(z=>z.a>g.d0&&z.a<g.d1+.1).n;into(by,'solid',()=>lip(g.d0-.2,-HALF,HALF))
 into(on,'solid',()=>{if(g.split){landlip(g.d0+g.shelf[0]+.2,-HALF,g.split);landlip(g.d1+g.long+.2,g.split+.1,HALF)}else landlip(g.d1+.2,-HALF,HALF)})}}
function landlip(s,a,b){edge(grid(ramp,[s,s+.05],rows(a+.06,b-.06,.4),-.38)[0])}
// ---- Arrows on the run-ins
if(need('track')){for(const [a,b,d] of [[16,G1.d0-1,4],[99,G2.d0-2,4],[217,251,5],[322,330,4],[338,344,3],[361,367,3],[384,390,3],[398,410,4],[G3.d0-4,G3.d0-3,4],[492,524,6],[600,606,3],[664,672,4],[692,699,3.5],[708,712,4],[G5.d1+16,808,6],[893,916,5],[B4[1]+3,LENGTH-10,4]])for(let s=a;s<=b;s+=d){if([29,105.9].some(q=>s>q-4&&s<q+7))continue;const z=zones.find(z=>s>=z.a+1&&s<z.b-1.5&&!z.w);if(z)into(z.n,'solid',()=>chevron(ramp,s,0,1.7))}
 // Distance lines on the landings, every ten feet from the edge of the jump. The game shows one of our metres as half a metre.
 for(const [g,n,end] of [[G1,'hill1',108],[G2,'hill2',200]])into(n,'solid',()=>{for(let d=30;d<=100;d+=10){const s=g.d0+d*.6096;if(s>end)break;const w=mid(s,3)===null||s<g.d1+g.long+.4?[-6.2,g.split-.4]:[-6.2,6.2];sticker(ramp,[s-.14,s+.14],rows(...w,.6),M.paint,d%50?C.white:C.orange,{lift:.04});number(ramp,s+1.5,d<100?-4.9:-4.05,d);if(w[1]>4)number(ramp,s+1.5,d<100?4.4:4.05,d)}})}
// Numbers as painted strokes: seven bars each, read by a driver who comes from s-.
function number(lane,s,w,n){const seg=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'],str=String(n)
 ;[...str].forEach((d,i)=>{const x=w+(i-(str.length-1)/2)*1.7,h=1.05,v=.55,t=.13,B={a:[-v,v,h,h],g:[-v,v,0,0],d:[-v,v,-h,-h],f:[-v,-v,0,h],b:[v,v,0,h],e:[-v,-v,-h,0],c:[v,v,-h,0]}
  for(const k of seg[d]){const [p,q,r,u]=B[k];sticker(lane,[s+r-t,s+u+t],[x+p-t,x+q+t],M.paint,C.white,{lift:.04})}})}
// ---- Trestles. A row of legs under the lane, tied level by level and braced crosswise.
const LEVEL=9.5,tone=()=>pick([C.honey,C.honey,0xd49a55,0xb97c3e])
function trestle(lane,s,ws,{splay=.02,down=1.6,color=C.teal,size=.72,skip}={}){
 const tops=ws.map(w=>{const p=lane.at(s,w);return [p[0],p[1]-down,p[2]]}),a=lane.at(s,-1),b=lane.at(s,1),r=new V(b[0]-a[0],0,b[2]-a[2]).normalize()
 const legs=ws.map((w,i)=>{const t=tops[i],h=t[1]-FLOOR,k=w*splay*h/6.2;return {t,f:[t[0]+r.x*k,FLOOR,t[2]+r.z*k],h,at:y=>{const q=clamp((t[1]-y)/h,0,1);return [t[0]+r.x*k*q,y,t[2]+r.z*k*q]},hide:skip?.(i)}})
 const fw=[-r.z,0,r.x]
 for(let i=0;i<legs.length-1;i++){const p=[...tops[i]],q=[...tops[i+1]],e=.55;const d=[(q[0]-p[0]),(q[1]-p[1]),(q[2]-p[2])],l=hypot(...d);for(let k=0;k<3;k++){if(i===0)p[k]-=d[k]/l*e;if(i===legs.length-2)q[k]+=d[k]/l*e}bar(p,q,.62,.66,M.oak,C.honey,{shade:.9})}
 for(const l of legs){if(l.hide)continue;bar([l.t[0],l.t[1]-.3,l.t[2]],[l.f[0],FLOOR+.15,l.f[2]],size,size,M.oak,tone(),{up:fw})
  // A felt shoe and a painted band.
  lathe([[0,0],[.95,0],[.95,.28],[.82,.42],[0,.42]],l.f[0],FLOOR+.01,l.f[2],M.paint,color,{n:20});const b1=l.at(FLOOR+1.9),b2=l.at(FLOOR+3.1);bar(b1,b2,size+.05,size+.05,M.paint,C.white,{up:fw,shade:1})}
 const show=legs.filter(l=>!l.hide);if(show.length<2)return {legs,s,fw}
 const top=min(...show.map(l=>l.t[1])),n=max(1,round((top-FLOOR-2)/LEVEL)),step=(top-FLOOR-2)/n,first=show[0],last=show.at(-1)
 for(let k=0;k<n;k++){const y0=FLOOR+1.2+k*step,y1=y0+step-.4;const o=.5
  const off=(p,m)=>[p[0]+fw[0]*m,p[1],p[2]+fw[2]*m];bar(off(first.at(y1),o),off(last.at(y1),o),.3,.62,M.oak,C.light,{shade:.85})
  for(let j=0;j<show.length-1;j++){const A=show[j],B=show[j+1];bar(off(A.at(y0),-o),off(B.at(y1),-o),.24,.5,M.oak,tone(),{shade:.82});bar(off(A.at(y1),-o-.26),off(B.at(y0),-o-.26),.24,.5,M.oak,tone(),{shade:.88})
   }
  for(const l of show)for(const m of [o+.2,-o-.42]){const p=off(l.at(y1),m);into(part,'solid',()=>rod([[p[0]-fw[0]*.12,p[1],p[2]-fw[2]*.12],[p[0]+fw[0]*.12,p[1],p[2]+fw[2]*.12]],.13,M.steel,C.iron,{sides:8}))}}
 return {legs,s,fw}}
// No leg and no low beam stands in a doorway (doors in layout.mjs): a leg moves on along the lane until its shoe is clear.
const inWay=(x,z,m)=>doors.find(g=>x>g.x0-m&&x<g.x1+m&&z>g.z0-m&&z<g.z1+m)
const clearOf=(lane,s,w)=>{const bad=q=>{const p=lane.at(q,w),c=lane.at(q,0),l=hypot(p[0]-c[0],p[2]-c[2]),o=.4;return inWay(p[0]+(p[0]-c[0])/l*o,p[2]+(p[2]-c[2])/l*o,1.05)};for(let d=0;d<9;d+=.1)for(const k of [-1,1])if(!bad(s+d*k))return s+d*k;return s}
// Ties from one trestle to the next, on the outside.
function tie(A,B,{levels=true}={}){for(const i of [0,A.legs.length-1]){const a=A.legs[i],b=B.legs[i];if(a.hide||b.hide)continue
  const way=rows(0,1,.1).map(q=>inWay(lerp(a.f[0],b.f[0],q),lerp(a.f[2],b.f[2],q),.4)).find(g=>g),H0=way?way.top+1.2:FLOOR+LEVEL;const y=min(a.t[1],b.t[1]);for(let k=1,h=H0;h<y-2.5;h+=LEVEL,k++)bar(a.at(h),b.at(h),.3,.5,M.oak,C.light,{shade:.8})
  const p=rnd()<.5;if(y-FLOOR>12){const lo=H0,hi=min(y-1.5,lo+LEVEL);bar((p?a:b).at(lo),(p?b:a).at(hi),.26,.46,M.oak,tone(),{shade:.8})}}}
if(need('track')){
 // Legs under every part, about ten metres apart. Where the lane lies on the table it needs none.
 let was=null;for(const z of zones)if(z.mold===1)was=null;else into(z.n+'_frame','solid',()=>{const a=z.a+(z.a===0?8:zones.some(q=>abs(q.b-z.a)<.01)?5:.9),b=min(z.b,TABLE-2.4)-(gaps.some(g=>abs(g.d0-z.b)<.01)?1.5:z.w?1:.2);
  if(z.w)was=null;const L=z.w?[a,...(z.b-z.a>9?[(a+b)/2]:[])]:z.b-z.a<13?(b-a<3?[b]:[a,b]):rows(a,b,10.8).filter((s,i,l)=>i<l.length-1||gaps.some(g=>abs(g.d0-z.b)<.01)||z.n==='home')
  for(const s0 of L){const s=z.mold?clearOf(ramp,s0,-6.2):s0,t=trestle(ramp,s,z.w?[-6.2,(w1_(z)-6.2)/2,w1_(z)]:[-6.2,0,6.2],{color:z.c,down:z.mold?1.64:1.6,skip:z.mold&&(i=>i>0)});if(was&&was.legs.length===t.legs.length&&s-was.at<14)tie(was,t);t.at=s;was=t}
  if(gaps.some(g=>abs(g.d0-z.b)<.01)||z.w)was=null})}
// ---- The level decks between the lane and the counter.
// A sheet that lies on the worktop and thins out to its end, so that a car feels no step.
function wedge(lane,S,W,floorY,colors,mat=M.oak){for(let i=0;i<W.length-1;i++){const a=W[i],b=W[i+1],Q=[];for(const s of S)for(const [w,t] of [[a,0],[b,0],[b,1],[a,1]]){const p=lane.at(s,w);Q.push(p[0],t?max(floorY,p[1]-DECKT):p[1],p[2])}
 const V4=[],U=[],F=[],k=rnd()*5;for(let m=0;m<4;m++){const o=V4.length/3;S.forEach((s,j)=>{for(const q of [m,(m+1)%4]){const t=(j*4+q)*3;V4.push(Q[t],Q[t+1],Q[t+2]);U.push((i%8+(q===m?.06:.94))/8,k+s/24)}});for(let j=0;j<S.length-1;j++){const o2=o+j*2;F.push(o2,o2+1,o2+3,o2,o2+3,o2+2)}}
 for(const j of [0,S.length-1]){const o=V4.length/3;for(let q=0;q<4;q++){const t=(j*4+q)*3;V4.push(Q[t],Q[t+1],Q[t+2]);U.push((i%8+.5)/8,k)}F.push(...(j?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]))}
 add(mat,outward(geo(V4,U,F)),colors[i%colors.length],1)}}
const planks=[0xe0a05c,0xb8713a,0xe9b777,0xcf8a4a]
// ---- Molds: the worktop goes on past its edge and becomes the lane. One closed piece of its own wood, 1.26 thick like the worktop,
// with a soft rim on the outside, on cabinets like the counter's.
const TOPT=1.26,RIMP=[[.3,.05],[.6,.22],[.86,.52],[1.08,.76],[1.3,.84],[1.52,.76],[1.68,.5],[1.72,.1],[1.72,-.6],[1.68,-1.05],[1.5,-1.24],[1.2,-1.3]]
const TEAL=60.0,RIMP_HOME=RIMP
const grain=(x,z,teal)=>teal?[(x-110)/14,(z+8)/14]:[(x+60)/40,z>-45?(99-z)/51.34:z<-65?-z/51.34:lerp((99-z)/51.34,1-z/51.34+(99/51.34-1)*0,smooth(-45,-65,z))]
// w0: how far it reaches to the left: the lane's right edge beside a gap, a part of the lane on a bank, else all of it with the rim.
// Rows exactly on the lips of the jumps, so that their edges are sharp.
const lips=(m,a,b)=>hits.flatMap(h=>h.dir?[h.u[0],h.u[0]+h.u[1]].map(u=>{const x=h.x+h.dir[0]*u,z=h.z+h.dir[1]*u;let q=0,d=1e9;for(let s=m.a;s<m.b;s+=.5){const p=line.at(s),e=abs((x-p.x)*cos(p.a)+(z-p.z)*sin(p.a));if(hypot(x-p.x,z-p.z)<30&&e<d){d=e;q=s}}if(d>2)return -1;const p=line.at(q);return q-((x-p.x)*cos(p.a)+(z-p.z)*sin(p.a))}).filter(s=>s>a+.1&&s<b-.1):[])
// The bowl's round rim needs a finer net, or the paint on it stands above the wood.
const bowlAt=(m,s,k=1.2)=>hits.some(h=>h.kind==='bowl'&&Array.from({length:25},(_,i)=>m.at(s,i/24)).some(p=>hypot(p[0]-h.x,p[2]-h.z)<h.r+h.ring+k))
const alongMold=(m,a,b)=>[...new Set([...rows(a,b,.75),...rows(a,b,.375).filter(s=>s>a&&s<b&&bowlAt(m,s)),...lips(m,a,b)])].sort((a,b)=>a-b).filter((s,i,l)=>i===0||i===l.length-1||s-l[i-1]>.04)
// How the mold ends on the worktop: a hair above it, over its rounded edge. In the west the worktop begins with a sheet of the same height, square and
// flat: there the mold dips under it instead, or the two would flicker.
const lap=(x,z)=>x>COUNTER.x0+.01?.012:lerp(.012,-.02,min(smooth(-15,-14,z),smooth(97.2,96.5,z)))
function moldPiece(m,a,b,w0,wood,wing){
 const full=w0===-HALF&&!wing,teal=wood===M.teal
 const S=alongMold(m,a,b),most=max(4,ceil(max(...S.map(m.wide))/(S.some(s=>bowlAt(m,s,0))?.5:1.15))),top=S.map(s=>{const L=[],d=m.wide(s),e0=m.at(s,1),e1=m.at(s,.99),h0=hypot(e0[0]-e1[0],e0[2]-e1[2]),q=line.at(s),out=[-sin(q.a),cos(q.a)],T=rows(0,1,1/most);{const x=e0[0]+(e0[0]-e1[0])/h0*.35,z=e0[2]+(e0[2]-e1[2])/h0*.35;L.push([x,lap(e0[0],z),z,HALF+d+.35,...grain(x,z,teal)]);const u=e0[0]+(e0[0]-e1[0])/h0*.02,v=e0[2]+(e0[2]-e1[2])/h0*.02;L.push([u,.012,v,HALF+d+.02,...grain(u,v,teal)])}for(const t of T.slice().reverse()){const p=m.at(s,t);L.push([...p,HALF+t*d,...grain(p[0],p[2],teal)])}
   if(w0<HALF)for(const w of rows(w0,HALF,.7).reverse().slice(1)){const p=ramp.at(s,w);L.push([...p,w,...grain(p[0],p[2],teal)])}
   if(full){const e=ramp.at(s,-HALF);let arc=0,was=[0,0];for(const [o,y] of RIMP){arc+=hypot(o-was[0],y-was[1]);was=[o,y];L.push([e[0]+out[0]*o,e[1]+y,e[2]+out[1]*o,-HALF-o,...grain(e[0]+out[0]*arc,e[2]+out[1]*arc,teal)])}}
   return L}),n=top[0].length,P=[],U=[],I=[]
 for(const r of top)for(const q of r){P.push(q[0],q[1],q[2]);U.push(q[4],q[5])}
 for(let i=0;i<S.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;I.push(a,b,b+1,a,b+1,a+1)}
 const g=geo(P,U,I);if(up3(g))flip(g);add(wood,g)
 // Underside, from the foot of the rim back to the worktop.
 const last=n-1,k=full?n-RIMP.length:n,under=top.map(r=>[r[last],...r.slice(0,k).reverse().map(q=>[q[0],q[1]-TOPT,q[2],q[3],q[4],q[5]])]);{const w=under[0].length,P=[],U=[],I=[];for(const r of under)for(const q of r){P.push(q[0],q[1],q[2]);U.push(q[4],q[5])}for(let i=0;i<S.length-1;i++)for(let j=0;j<w-1;j++){const a=i*w+j,b=a+w;I.push(a,b,b+1,a,b+1,a+1)}const g=geo(P,U,I);if(!up3(g))flip(g);add(wood,g)}
 // Against the worktop, and both ends.
 {const P=[],U=[],I=[];top.forEach((r,i)=>{for(const d of [0,TOPT]){P.push(r[0][0],r[0][1]-d,r[0][2]);U.push(r[0][4],r[0][5]+d/51)}if(i)I.push(i*2-2,i*2,i*2+1,i*2-2,i*2+1,i*2-1)});const g=geo(P,U,I),c=top[0][5],w=[top[0][0][0]-c[0],top[0][0][2]-c[2]],N=g.attributes.normal;if(N.getX(0)*w[0]+N.getZ(0)*w[1]<0)flip(g);add(wood,g)}
 for(const i of [0,S.length-1]){const ring=[...top[i],...under[i].slice(1)],V2=ring.map(q=>new T.Vector2(q[3],q[1])),F=T.ShapeUtils.triangulateShape(V2,[]),P=[],U=[];for(const q of ring){P.push(q[0],q[1],q[2]);U.push(q[4],(q[5]+(q[1])/51.34))}
  const g=geo(P,U,F.flat()),q=line.at(S[i]),f=[-cos(q.a)*(i?1:-1),-sin(q.a)*(i?1:-1)],N=g.attributes.normal;let d=0;for(let k=0;k<N.count;k++)d+=N.getX(k)*f[0]+N.getZ(k)*f[1];if(d<0)flip(g);add(wood,g)}}
// A wing: the same wood from the lane's left edge to the worktop along the wall. Its two open ends are rounded, with the same soft rim,
// which turns into the wall worktop's own nose.
function wingPiece(m,g,cuts){
 const s0=g.a-g.flare,s1=g.b+g.flare,S=[...new Set(cuts.flatMap(c=>alongMold(m,c.a,c.b)))].sort((a,b)=>a-b).filter((s,i,l)=>!i||s-l[i-1]>1e-3),L=g.long,f=g.flare
 const Q=rows(0,PI/2,PI/2/12).map(q=>f*(1-cos(q))),D=[...Q,...rows(f,L-f,.9).slice(1,-1),...Q.map(d=>L-d).reverse()],q0=line.at(g.a),out=[-sin(q0.a),cos(q0.a)],fwd=[-cos(q0.a),-sin(q0.a)]
 const uv=(x,z)=>grain(x,z,false),V=(p,h=0)=>[p[0],p[1]-h,p[2],...uv(p[0],p[2])]
 const top=D.map(d=>{const t=d/L,a=g.end(t,-1),b=g.end(t,1);return S.map(s=>V(g.at(a+(s-s0)/(s1-s0)*(b-a),t)))})
 {const e=top.at(-1).map(p=>{const x=p[0]+out[0]*.4,z=p[2]+out[1]*.4;return [x,.012,z,...uv(x,z)]});top.push(e)}
 const n=S.length,mesh=(R,up,mat=M.top)=>{const P=[],U=[],I=[],w=R[0].length;for(const r of R)for(const q of r){P.push(q[0],q[1],q[2]);U.push(q[3],q[4])}for(let i=0;i<R.length-1;i++)for(let j=0;j<w-1;j++){const a=i*w+j,b=a+w;I.push(a,b,b+1,a,b+1,a+1)}const G=geo(P,U,I);if(up!==null&&up3(G)===up)flip(G);add(mat,G);return G}
 // The rims at both ends, one strip from the top's edge round to the underside.
 const NOSE=rows(0,PI,PI/11).map(q=>[1.13*sin(q),-1.115*(1-cos(q))]),rims=[-1,1].map(k=>D.map((d,i)=>{const j=k<0?0:n-1,p=top[i][j],lo=top[max(0,i-1)][j],hi=top[min(D.length-1,i+1)][j];let x=hi[0]-lo[0],z=hi[2]-lo[2];if(i===0||i===D.length-1){x=-fwd[0]*k;z=-fwd[1]*k;if(i)x=-x,z=-z}
  const l=hypot(x,z);let N=[z/l,-x/l];if(i===0)N=out;else if(i===D.length-1)N=[-out[0],-out[1]];else if(N[0]*fwd[0]*k+N[1]*fwd[1]*k<0)N=[-N[0],-N[1]]
  const e=smooth(L-f*1.3,L-f*.25,d);let arc=0,was=[0,0];return [p,...RIMP.map(([o,y],q)=>{const c=NOSE[q],O=o+(c[0]-o)*e,Y=y+(c[1]-y)*e;arc+=hypot(O-was[0],Y-was[1]);was=[O,Y];return [p[0]+N[0]*O,p[1]+Y,p[2]+N[1]*O,...uv(p[0]+N[0]*arc,p[2]+N[1]*arc)]})]}))
 // The last short row over the worktop is flat at its ends.
 mesh(top,true);mesh(top.map(r=>r.map(q=>[q[0],q[1]-TOPT,q[2],q[3],q[4]])),false)
 for(const [R,k] of [[rims[0],0],[rims[1],1]]){const full=R.map((r,i)=>{const p=top[i][k?n-1:0];return [...r,[p[0],p[1]-TOPT,p[2],p[3],p[4]]]}),G=mesh(full,null)
  // Its faces look away from the wood: the strip's highest line must look up.
  const N=G.attributes.normal,w=full[0].length;let u=0;for(let i=0;i<full.length;i++)u+=N.getY(i*w+4);if(u<0)flip(G)
  for(const i of [0,full.length-1]){const ring=full[i],c=ring[0],F=T.ShapeUtils.triangulateShape(ring.map(q=>new T.Vector2(hypot(q[0]-c[0],q[2]-c[2]),q[1])),[]),E=geo(ring.flatMap(q=>q.slice(0,3)),ring.flatMap(q=>q.slice(3)),F.flat()),W=E.attributes.normal;if((W.getX(0)*fwd[0]+W.getZ(0)*fwd[1])*(k?1:-1)<0)flip(E);add(M.top,E)}}
 const wall=(P,ends,dir)=>{const G=mesh([P,P.map(q=>[q[0],q[1]-TOPT,q[2],q[3],q[4]])],null),N=G.attributes.normal;if(N.getX(0)*dir[0]+N.getZ(0)*dir[1]<0)flip(G)}
 wall(top[0],0,[-out[0],-out[1]]);wall(top.at(-1),0,out)
 for(const j of [0,n-1])wall(top.slice(-2).map(r=>r[j]),0,[fwd[0]*(j?1:-1),fwd[1]*(j?1:-1)])
 // Below: a wall of the same cabinets round both ends, with doors where it is straight.
 for(const k of [-1,1]){const at=d=>{const t=min(1,d/L),h=.5,e=(g.end(t,k)-g.end(max(0,t-1e-4),k))/(1e-4*L)*k,l=hypot(1,e);const p=g.at(g.end(t,k)-k*.9/l,t),o=.9*e/l;return [p[0]+out[0]*o,p[1],p[2]+out[1]*o]}
  const C=[...rows(0,PI/2,PI/2/6).map(q=>f*(1-cos(q))),...rows(0,PI/2,PI/2/6).map(q=>L-f*(1-cos(q))).reverse()];for(let i=1;i<C.length;i++){const A=at(C[i-1]),B=at(C[i]),l=hypot(B[0]-A[0],B[2]-A[2]);if(l<.05)continue;let N=[(B[2]-A[2])/l,-(B[0]-A[0])/l];if(N[0]*fwd[0]*k+N[1]*fwd[1]*k<0)N=[-N[0],-N[1]]
   cabinets([A[0],A[2]],[B[0],B[2]],u=>g.y(clampS(g,at,C[i-1]+(C[i]-C[i-1])*u,k),(C[i-1]+(C[i]-C[i-1])*u)/L),N,l>5?10.5:0)}}}
const clampS=(g,at,d,k)=>g.end(min(1,d/g.long),k)
// Cabinets from A to B on the floor, under a top that may slope: y(u) for u from 0 to 1, looking toward n.
// The cupboards' own fresh paint: FRESH and PANEL of ../kitchen/export/room/kitfine.js, the groove a little deeper, and simple ones of their pictures.
const OLIVE=0x74b45c,OLIVED=0x578c4b,CREAM=0xf8ecd0,GLAZE=[0xd8432f,0xf2b632,0x2a8f8a],STEM=0x3f9455,PAINTED=.25,MINT=0xc9dfae // of the plain walls round the bends, which were a dark hole beside the courses
// i: which one, k: its size, at(u,o): from the wall's own metres to the room. Flat drops of paint, 9 cm thick.
function picture(at,turn,u,y,o,k,i){
 const drop=(c,x,h,a,b=a,r=0,up=0)=>{const g=new T.SphereGeometry(1,14,9),p=at(u+x*k,o+up);g.applyMatrix4(new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeRotationZ(r*side)).multiply(new T.Matrix4().makeScale(a*k,b*k,.09)).setPosition(p[0],y+h*k,p[1]));add(M.room,g,c,1,PAINTED)}
 // The wall's own metres may run to the left when seen from the front: then what leans is turned over too.
 const p0=at(0,0),p1=at(1,0),side=Math.sign((p1[0]-p0[0])*cos(turn)-(p1[1]-p0[1])*sin(turn))||1
 const line=(x0,h0,x1,h1)=>{const l=hypot(x1-x0,h1-h0);drop(STEM,(x0+x1)/2,(h0+h1)/2,l/2+.05,.09,atan2(h1-h0,x1-x0))}
 if(i%3===0){line(0,-1.9,0,.5);drop(STEM,.5,-1.05,.5,.21,.6);drop(STEM,-.5,-.8,.5,.21,PI-.6);for(let q=0;q<6;q++){const a=q*PI/3;drop(GLAZE[floor(i/3)%3],cos(a)*.72,.8+sin(a)*.72,.52,.4,a,.05)}drop(GLAZE[floor(i/3)%3===1?0:1],0,.8,.36,.36,0,.09)}
 else if(i%3===1){line(-.75,-.4,.1,1.55);line(.8,-.1,.1,1.55);drop(STEM,.6,1.6,.55,.22,.15);for(const [x,h] of [[-.75,-.9],[.8,-.6]]){drop(GLAZE[0],x,h,.74,.7,0,.02);drop(CREAM,x-.24,h+.26,.16,.1,.7,.08)}}
 else{drop(GLAZE[1],0,0,1.55);drop(CREAM,0,0,1.24,1.24,0,.05);for(let q=0;q<8;q++){const a=(q+.5)*PI/4;drop(GLAZE[1],cos(a)*.72,sin(a)*.72,.44,.21,a,.1)}}}
let painted=0
function cabinets(A,B,y,n,wide=10.5,down=.9){const L=hypot(B[0]-A[0],B[1]-A[1]),d=[(B[0]-A[0])/L,(B[1]-A[1])/L],turn=atan2(n[0],n[1]),at=(u,o)=>[A[0]+d[0]*u+n[0]*o,A[1]+d[1]*u+n[1]*o]
 // The wall itself follows the slope.
 const inDoor=(u,g)=>{const p=at(u,0);return p[0]>g.x0&&p[0]<g.x1&&p[1]>g.z0&&p[1]<g.z1},open=[];for(const g of doors){const U=rows(0,L,.05).filter(u=>inDoor(u,g));if(U.length>3)open.push([U[0],U.at(-1),g.top])}
 // A doorway (doors in layout.mjs) leaves only the wall above it.
 const cuts=[...new Set([0,L,...open.flatMap(o=>[o[0],o[1]])])].sort((a,b)=>a-b)
 for(let c=1;c<cuts.length;c++){const u0=cuts[c-1],u1=cuts[c],way=open.find(o=>(u0+u1)/2>o[0]&&(u0+u1)/2<o[1]),foot=way?way[2]:FLOOR+.01;if(u1-u0<.03)continue
  const S=rows(u0,u1,.8),P=[],Q=[],F=[],o1=!wide||L<4?.02:0;S.forEach(u=>{const t=y(u/L)-down;for(const [o,h] of [[o1,t],[o1,foot],[-.6,foot],[-.6,t]]){const p=at(u,o);P.push(p[0],h,p[1])}})
  for(let m=0;m<4;m++){const o=Q.length/3;S.forEach((_,i)=>{for(const e of [m,(m+1)%4]){const t=(i*4+e)*3;Q.push(P[t],P[t+1],P[t+2])}});for(let i=0;i<S.length-1;i++){const t=o+i*2;F.push(t,t+1,t+3,t,t+3,t+2)}}
  for(const i of [0,S.length-1]){const o=Q.length/3;for(let m=0;m<4;m++){const t=(i*4+m)*3;Q.push(P[t],P[t+1],P[t+2])}F.push(...(i?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]))}
  add(M.room,outward(geo(Q,new Array(Q.length/3*2).fill(0),F)),!wide||L<4?MINT:OLIVED,1,PAINTED)}
 if(!wide||L<4)return;const m=max(1,round(L/wide)),s=L/m;for(let i=0;i<m;i++){const top=min(...rows(i/m,(i+1)/m,.1/m).map(y))-1.9,h0=FLOOR+2.6,h=top-h0;if(h<2.4)continue
  const u=(i+.5)*s,a=s-.8;if(open.some(o=>u+a/2+.3>o[0]&&u-a/2-.3<o[1]))continue
  const T_=h>11?[[top-5.6,5.6,1],[h0,h-6.2,0]]:[[h0,h,h<7]];for(const [b0,b,drawer] of T_){const f=min(2,b*.24),box3=(o,w,h,t,c,r)=>{const p=at(u,o);box(p[0],b0+b/2,p[1],w,h,t,M.room,c,{turn,r,stuff:PAINTED})}
   box3(.45,a,b,1,OLIVE,.3);box3(.75,a-f*2+.6,b-f*2+.6,.5,OLIVED,.1);box3(.92,a-f*2-.5,b-f*2-.5,.5,CREAM,.2);const pw=a-f*2-.5,ph=b-f*2-.5;if(!drawer&&min(pw,ph)>2.5)picture(at,turn,u,b0+b/2,1.17,min(pw*.3,ph*.19),painted++)
   const k=at(u+(drawer?0:(i%2?-1:1)*(a/2-f/2)),1.1),g=new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeRotationX(PI/2)).setPosition(k[0],b0+(drawer?b/2:b*.62),k[1]);const e=min(1.5,a*.14,b*.22);lathe(drawer?[[0,0],[e,0],[e*.94,e*.4],[e*.55,e*.62],[0,e*.72]]:[[0,0],[.45,0],[.4,.6],[.8,1],[.75,1.5],[0,1.7]],0,0,0,M.paint,GLAZE[(i+(drawer?1:0))%3],{n:16,turn:g})}}}
if(need('track'))for(const m of molds){const n='mold_'+m.id,G=gaps.filter(g=>g.d0>m.a&&g.d1<m.b)
 // Cut at both ends of every gap and bank, and where the counter ends and the blue table begins.
 const seam=m.a<700?rows(700,760,.25).find(s=>line.at(s).x>=TEAL):0,W=wings.filter(g=>g.a>m.a&&g.b<m.b),stops=[m.a,...W.flatMap(g=>[g.a-g.flare,g.b+g.flare]),...G.flatMap(g=>[g.d0,g.d1]),...[B1,B2,B3].flat().filter(s=>s>m.a&&s<m.b),...(seam?[seam]:[]),m.b].sort((a,b)=>a-b),cuts=[]
 for(let i=1;i<stops.length;i++){const a=stops[i-1],b=stops[i],s=(a+b)/2,hole=G.some(g=>s>g.d0&&s<g.d1),bank=[B1,B2,B3].some(([p,q])=>s>p&&s<q),wing=W.find(g=>s>g.a-g.flare&&s<g.b+g.flare);cuts.push({wing,a:G.some(g=>g.d1===a)?a+E_:a,b,w0:hole?HALF:bank?-2.35:-HALF,wood:s>(seam||1e9)||m===MB?M.teal:M.top})}
 let i=0;for(const {a,b,w0,wood,wing} of cuts){const k=max(1,ceil((b-a)/64));for(let j=0;j<k;j++)into(n+'_top'+(++i),'solid',()=>moldPiece(m,a+(b-a)*j/k,a+(b-a)*(j+1)/k,w0,wood,wing))}
 for(const g of W)into(n+'_wing_'+g.id,'solid',()=>wingPiece(m,g,cuts.filter(c=>c.wing===g)))
 const xz=(s,w)=>{const p=line.at(s);return [p.x+sin(p.a)*w,p.z-cos(p.a)*w]},norm=(s,k)=>{const q=line.at(s);return k==='out'?[-sin(q.a),cos(q.a)]:[-cos(q.a)*k,-sin(q.a)*k]}
 // The side toward the room, the faces at the ends and on both sides of a gap.
 for(const {a,b,w0,wing} of cuts){const k=max(1,round((b-a)/62));if(wing)continue;if(w0===-HALF)for(let j=0;j<k;j++){const A=a+(b-a)*j/k+.02,B=a+(b-a)*(j+1)/k-.02;into(n+'_side'+round(A),'solid',()=>cabinets(xz(A,-6.9),xz(B,-6.9),u=>ramp.at(A+(B-A)*u,-HALF)[1],norm(A,'out')))}
  else if(w0===HALF)into(n+'_gap'+round(a),'solid',()=>cabinets(xz(a+.6,HALF+.1),xz(b-.6,HALF+.1),u=>m.edge(a+(b-a)*u)[1],norm(a,'out'),9))
  else into(n+'_bend'+round(a),'solid',()=>{const q=max(2,round((b-a)/9));for(let j=0;j<q;j++){const A=a+(b-a)*j/q+(j?0:.04),B=a+(b-a)*(j+1)/q-(j<q-1?0:.04);cabinets(xz(A,-3),xz(B,-3),u=>ramp.at(A+(B-A)*u,-2.6)[1],norm((A+B)/2,'out'),10.5,1.22)}})}
 // At an end the face runs from the lane's outside to the worktop, also where that is not straight across.
 const face=(s,k,far)=>into(n+'_face'+round(s),'solid',()=>{const A=xz(s-k*.7,-6.9),B=xz(s-k*.7,HALF);cabinets(A,B,u=>ramp.at(s,-6.9+u*(HALF+6.9))[1],norm(s,k));if(far){const e=m.at(s,1),d=norm(s,k),E=[e[0]-d[0]*.7,e[2]-d[1]*.7],l=hypot(E[0]-B[0],E[1]-B[1]),x=[E[0]+(E[0]-B[0])/l*3.4,E[1]+(E[1]-B[1])/l*3.4];cabinets(B,x,u=>m.at(s,min(1,u*(l+3.4)/l))[1],d)}})
 face(m.a+.001,-1,1);face(m.b-.001,1,1);for(const g of G){face(g.d0-.001,1);face(g.d1+.001,-1)}
 // Tape along both edges of the lane.
 into(n+'_line','soft',()=>{for(const {a,b,w0} of cuts)if(w0<HALF)for(let s=a+.5;s<b-2;s+=3.4)for(const k of w0===-HALF?[-1,1]:[1])sticker(ramp,rows(s,min(b-.3,s+2.4),.6),k>0?[HALF-.5,HALF-.24]:[-HALF+.24,-HALF+.5],M.tape,C.tape,{lift:.045})})}
// Three painted stripes run beside the lane over the whole length of the molds and show the way from afar.
if(need('track'))for(const m of molds)into('mold_'+m.id+'_stripes','soft',()=>{
 const seam=m.a<700?rows(700,760,.25).find(s=>line.at(s).x>=TEAL):0,wide=rows(m.a+1.5,m.b-1.5,.75).map(s=>[s,m.wide(s)>10.5]),beside={at:(s,w)=>m.at(s,(w-HALF)/m.wide(s))}
 const runs=[];for(const [s,ok] of wide){if(!ok){runs.push([]);continue}if(!runs.length)runs.push([]);if(seam&&s>seam&&runs.at(-1)[0]<seam)runs.push([runs.at(-1).at(-1)]);runs.at(-1).push(s)}
 for(const S of runs)if(S.length>6)for(const [i,c] of (S.at(-1)>(seam||0)&&(S[1]>=(seam||0))?[C.white,C.must,C.terra]:[C.terra,C.must,C.teal]).entries())for(let k=0;k<S.length-1;k+=60)sticker(beside,S.slice(k,k+61),rows(HALF+1.7+i*1.15,HALF+2.6+i*1.15,.45),M.paint,c,{lift:.045})})
// The finish, painted on the dinner table's boards: a checkered band under the finish line, three stripes that run on from it, and at their
// end the seven stars of the dipper. Behind the lane's end it lies flat at height 0.
if(need('track'))into('finish','soft',()=>{const end=ramp.at(LENGTH-.01,0),at=(s,w)=>{if(s<LENGTH)return ramp.at(s,w);return [end[0]-(s-LENGTH),0,end[2]-w]},on={at},F=LENGTH-6,
  // The same with w in true metres, although the lane narrows: what crosses the lane's end keeps its shape.
  true_=(s,w)=>s>=LENGTH?at(s,w):abs(w)>half(s)?home.at(s,Math.sign(w),abs(w)-half(s)):ramp.at(s,w*HALF/half(s)),far={at:true_}
 for(let i=0;i<4;i++)for(let j=0;j<14;j++)sticker(on,[F-2+i,F-1.5+i,F-1+i],[-7+j,-6.5+j,-6+j],M.paint,(i+j)%2?C.white:C.iron,{lift:.05,shade:.95+rnd()*.08})
 for(const s of [F-2.35,F+2.05])sticker(on,[s,s+.3],rows(-7,7,.7),M.paint,C.must,{lift:.05})
 const lead=LENGTH+17;[[C.teal,-1.15],[C.must,0],[C.terra,1.15]].forEach(([c,w],i)=>sticker(far,rows(F+3.2,i===1?lead-1.4:lead-4.5+i*.6,.7),[w-.42,w+.42],M.paint,c===C.teal?C.white:c,{lift:.035}));const laid0=[[F+3.2,lead,-1.6,1.6,0]]
 const D=[[0,0],[8,2.2],[13.5,1.4],[19,-.4],[20.4,-5.6],[29,-5.4],[29.6,1.2]],P=D.map(([u,v])=>[lead+u,v])
 const laid=laid0,flat=(L,c)=>{
  // Paint over paint: a piece that touches an earlier one lies a layer of 8 mm above it, or both would flicker.
  const o=[min(...L.map(p=>p[0])),max(...L.map(p=>p[0])),min(...L.map(p=>p[1])),max(...L.map(p=>p[1]))],n=laid.reduce((n,q)=>q[0]<o[1]&&q[1]>o[0]&&q[2]<o[3]&&q[3]>o[2]?max(n,q[4]+1):n,0),h=.035+.008*n;laid.push([...o,n])
  const m=L.reduce((a,p)=>[a[0]+p[0]/L.length,a[1]+p[1]/L.length],[0,0]),V3=[],U=[],I=[];for(const p of [m,...L]){const q=true_(p[0],p[1]);V3.push(q[0],q[1]+h,q[2]);U.push(p[0]*.2,p[1]*.2)}for(let j=1;j<=L.length;j++)I.push(0,j,j%L.length+1);const g=geo(V3,U,I);if(up3(g))flip(g);add(M.paint,g,c)}
 const line2=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-d[1]*.17,d[0]*.17],A=[a[0]+d[0]*1.75,a[1]+d[1]*1.75],B=[b[0]-d[0]*1.75,b[1]-d[1]*1.75];flat([[A[0]+n[0],A[1]+n[1]],[B[0]+n[0],B[1]+n[1]],[B[0]-n[0],B[1]-n[1]],[A[0]-n[0],A[1]-n[1]]],C.white)}
 for(let i=1;i<7;i++)line2(P[i-1],P[i]);line2(P[6],P[3])
 P.forEach((p,i)=>{const r=i===0||i===5?1.5:1.25,t=rnd();flat(Array.from({length:10},(_,j)=>{const a=t+j*PI/5,q=j%2?r*.46:r;return [p[0]+cos(a)*q,p[1]+sin(a)*q]}),C.must)})
 // Loose paper confetti round the finish line: whirled up by whoever drives by (Kitchen/RidgeConfetti.cpp). Place, turn, size, a number of its own,
 // and how high its middle lies: above all paint, and never two alike.
 for(let i=0;i<800;i++){const s=max(F-7+rnd()*5,F+6+(rnd()+rnd()+rnd()-1.5)*17),most=s<LENGTH?half(s)-.5:min(8.8,half(LENGTH-.01)-.5+(s-LENGTH)*.3),w=(rnd()<.45?2*rnd()-1:rnd()+rnd()-1)*most,lie=.075+.09*rnd(),p=true_(s,w);life.push({name:'life_paper'+i%8,move:'confetti',at:[p[0],p[1]+lie,p[2],rnd()*2*PI],scale:.8+rnd()*.5,phase:rnd(),rate:lie})}})
// The jump lines beside the lane, and the bowl: arrows to the ramps, a line along every lip, rings round the bowl.
if(need('track'))for(const h of hits){const m=molds.find(m=>m.find(h.x+(h.dir?.[0]??0),h.z+(h.dir?.[1]??0))!==null),y=(x,z)=>m.find(x,z)
 if(h.kind==='bowl'){const ring={at:(a,d)=>{const x=h.x+cos(a/h.r)*d,z=h.z+sin(a/h.r)*d;return [x,y(x,z),z]}},n=2*PI*h.r
  into('hits','soft',()=>{for(const [d0,d1,c] of [[h.r-.15,h.r+.75,C.white],[h.r-1.3,h.r-.4,C.must],[h.r-2.45,h.r-1.55,C.terra],[h.flat-.3,h.flat+.3,C.white]])for(let i=0;i<4;i++)sticker(ring,rows(n*i/4,n*(i+1)/4,.35),rows(d0,d1,.3),M.paint,c,{lift:.05})})}
 else{const run={at:(u,v)=>{const x=h.x+h.dir[0]*u-h.dir[1]*v,z=h.z+h.dir[1]*u+h.dir[0]*v;return [x,y(x,z),z]}},[a,b]=h.u
  into('hits','soft',()=>{for(const u of [1.2,3.6])chevron(run,u,0,1.5,C.yellow);sticker(run,[a-.55,a-.3,a-.05],rows(-h.half,h.half,.6),M.paint,C.terra,{lift:.05});sticker(run,[a-.95,a-.8,a-.65],rows(-h.half,h.half,.6),M.paint,C.white,{lift:.05});if(b>2)sticker(run,[a+b+.05,a+b+.3,a+b+.55],rows(-h.half,h.half,.6),M.paint,C.white,{lift:.05})})}}
// ---- The start: a deck on a braced tower.
if(need('track'))into('deck','solid',()=>{
 const {x0,x1,z0,z1}=DECK,nx=2,nz=3
 const flat={at:(s,w)=>[x0+s,TOP,z0+w]}
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)sheet(flat,[i*(x1-x0)/nx,(i+1)*(x1-x0)/nx],[j*(z1-z0)/nz,(j+1)*(z1-z0)/nz],DECKT,M.ply,pick(sheets),{shade:.95+rnd()*.1})
 for(let x=x0+.5;x<x1;x+=3.6)bar([x,TOP-DECKT-.5,z0+.1],[x,TOP-DECKT-.5,z1-.1],.45,.95,M.oak,C.honey)
 for(const z of [z0+.8,147.6,z1-.8])bar([x0+.1,TOP-DECKT-1.4,z],[x1-.1,TOP-DECKT-1.4,z],.6,.85,M.oak,C.light)
 const X=[x0+.9,x1-3],Z=[z0+.8,147.6,z1-.8],y1=TOP-DECKT-1.8
 for(const x of X)for(const z of Z){bar([x,y1,z],[x,FLOOR+.15,z],.95,.95,M.oak,tone(),{up:[1,0,0]});lathe([[0,0],[1.25,0],[1.25,.3],[1.05,.45],[0,.45]],x,FLOOR+.01,z,M.paint,C.red,{n:20});bar([x,FLOOR+2,z],[x,FLOOR+3.5,z],1.01,1.01,M.paint,C.white,{up:[1,0,0]})}
 const n=6,h=(y1-FLOOR-1)/n;for(let k=0;k<n;k++){const a=FLOOR+1+k*h,b=a+h-.3
  for(const x of X)for(let j=0;j<2;j++){const o=x<215?-.62:.62;bar([x+o,a,Z[j]],[x+o,b,Z[j+1]],.24,.55,M.oak,tone());bar([x+o*1.45,b,Z[j]],[x+o*1.45,a,Z[j+1]],.24,.55,M.oak,tone());bar([x-o,b,Z[j]],[x-o,b,Z[j+1]],.3,.6,M.oak,C.light)}
  for(const z of Z){const o=z<140?-.62:.62;bar([X[0],a,z+o],[X[1],b,z+o],.24,.55,M.oak,tone());bar([X[0],b,z+o*1.45],[X[1],a,z+o*1.45],.24,.55,M.oak,tone());bar([X[0],b+.06,z-o],[X[1],b+.06,z-o],.3,.6,M.oak,C.light)}}
 // The way up ends at the deck: fill the corner beside the first drop.
 })
// Fence: posts with two rails and a painted cap.
function fence(points,{step=3.4,color=C.teal,h=2.1,lamps}={}){ // points: list of [x,y,z] close together
 const at=[];let l=0,next=0;points.forEach((p,i)=>{if(i){const q=points[i-1];l+=hypot(p[0]-q[0],p[2]-q[2])}if(l>=next-1e-6||i===points.length-1){at.push(p);next=l+step}})
 // The last post closes the row. One that would stand in it goes.
 if(at.length>2&&hypot(at.at(-1)[0]-at.at(-2)[0],at.at(-1)[2]-at.at(-2)[2])<.9)at.splice(-2,1)
 at.forEach((p,i)=>{bar([p[0],p[1]-.9,p[2]],[p[0],p[1]+h,p[2]],.34,.34,M.oak,C.honey);lathe([[0,0],[.3,0],[.36,.12],[.3,.34],[.12,.46],[0,.48]],p[0],p[1]+h,p[2],M.paint,color,{n:12})
  if(i){const q=at[i-1];for(const y of [.95,1.65])bar([q[0],q[1]+y,q[2]],[p[0],p[1]+y,p[2]],.16,.36,M.paint,y>1?color:C.white,{shade:.95})}})
 return at}
let posts=[]
if(need('track')){into('deck','solid',()=>{const {x0,x1,z0,z1}=DECK,edge=(a,b)=>Array.from({length:41},(_,i)=>[lerp(a[0],b[0],i/40),TOP,lerp(a[1],b[1],i/40)])
  // Open in the north from x 213.4 on: there The High Line climbs away (the Kitchen's own course, scripts/kitchen).
  posts.push(fence(edge([x0+.3,z0+.2],[213.2,z0+.2]),{color:C.red,step:2.2}))
  posts.push(fence([...edge([x1-.2,z0+.2],[x1-.2,z1-.2]),...edge([x1-.2,z1-.2],[x0,z1-.2]).slice(1)],{color:C.red}))
  posts.push(fence(edge([x0+.2,148.2],[x0+.2,149.9]),{color:C.red,step:1.9}))})
 into('climb','solid',()=>{
  // From the counter to the deck.
  const a=.0,b=upLength+7,H=UP.half,lane={at:(u,w)=>u<=upLength?(([x,y,z])=>[x,y+.02*(1-smooth(1,3,u)),z])(up.at(u,w)):[UP.top+u-upLength,TOP,UP.z-(-w)]}
  const n=round((b-a)/7.2),l=(b-a)/n;for(let i=0;i<n;i++){const u=a+i*l,curved=!flatAt(lane,u,u+l)||u+l>38&&u<66;for(const [p,q] of [[-H,0],[0,H]])sheet(lane,rows(u,u+l,curved?.45:l),[p,q],DECKT,M.ply,pick(sheets),{shade:.92+rnd()*.12})}
  for(const w of [-H+.4,H-.4])for(let i=0;i<n;i++)follow(lane,rows(a+i*l+.6*(i===0),a+(i+1)*l,.5),w,.4,.85,DECKT+.005,M.oak,C.honey,.85+rnd()*.1)
  for(const u of rows(3,b-1,3.6)){const p=lane.at(u,-H+.4),q=lane.at(u,H-.4);p[1]-=DECKT+.6;q[1]-=DECKT+.6;bar(p,q,.36,.42,M.oak,C.light,{shade:.85})}
  for(const k of [-1,1])posts.push(fence(rows(k>0?2.2:2.2,b-.3,.5).map(u=>lane.at(u,k*(H+.2))),{color:C.teal}))
  for(let u=70;u<upLength-10;u+=14)chevron(lane,u,0,1.2,C.yellow,.7,1.1)
  for(const k of [-1,1])for(let u=2;u<b-3;u+=4.2)sticker(lane,rows(u,u+2.6,.8),[k*(H-.3)-.11,k*(H-.3)+.11],M.tape,C.tape)
 })
 into('climb_frame','solid',()=>{let was=null
  for(const u of [23.5,57.5,68,79,90,101,112,123,134,145,156,167,178,189,200,211,222,233,244,255,266,277,288,299]){
   const t=trestle(up,min(u,upLength),[-2.9,2.9],{color:C.red,down:1.35,splay:.004,size:.62});if(was&&u>58)tie(was,t);was=t}
  // The bridge over the ramp: a truss on both sides, below the deck.
  for(const w of [-2.9,2.9]){const P=rows(23.5,57.5,3.4),top=P.map(u=>{const p=up.at(u,w);p[1]-=1.35;return p}),bot=P.map((u,i)=>{const p=[...top[i]];p[1]-=.4+2.6*sin(PI*i/(P.length-1))**.7;return p})
   for(let i=1;i<P.length;i++){bar(bot[i-1],bot[i],.42,.5,M.paint,C.red);bar(top[i-1],top[i],.42,.5,M.paint,C.red);if(i<P.length-1)bar(top[i],bot[i],.26,.34,M.oak,C.light);bar(i%2?top[i-1]:bot[i-1],i%2?bot[i]:top[i],.22,.34,M.oak,C.honey)}}
 })}
// ---- Home: the lane runs out on the table.
// ---- Home: the dinner table reaches out past its edge and takes the lane in. Over the floor it has the soft rim and the thickness of the
// other molds, on the table it is a low hill of the same boards that thins out to nothing.
if(need('track'))for(const [n,a,b,over] of [['home',home.a,TABLE,true],['home_table',TABLE,LENGTH,false]])into(n,'solid',()=>{
 const S=rows(a,b,.5),N=14,M_=20,side=(s,k)=>{const d=home.reach(s,k),L=[];for(let i=1;i<=N;i++)L.push([...home.at(s,k,d*i/N),k*(half(s)+d*i/N)])
   const e=L.at(-1),q=line.at(s),o=[sin(q.a)*k,-cos(q.a)*k],off=(x,y)=>[e[0]+o[0]*x,y,e[2]+o[1]*x,e[3]+k*x]
   if(over)for(const [x,y] of RIMP_HOME)L.push(off(x,e[1]+y));else L.push(off(.35,.012),off(.35,-.03));return L}
 const top=S.map(s=>[...side(s,-1).reverse(),...rows(-HALF,HALF,2*HALF/M_).map(w=>{const p=ramp.at(s,w);return [...p,w*half(s)/HALF]}),...side(s,1)])
 const E=over?RIMP_HOME.length:1,ring=top.map(r=>[...r,...r.slice(E+(over?0:1),r.length-E-(over?0:1)).reverse().map(q=>[q[0],over?q[1]-TOPT:-.03,q[2],q[3]])]),n_=ring[0].length,nt=top[0].length
 const sheet_=(from,to,close)=>{const P=[],U=[],I=[],w=to-from;ring.forEach(r=>{for(let j=from;j<to;j++){const q=r[j%n_];P.push(q[0],q[1],q[2]);U.push(...grain(q[0],q[2],true))}});for(let i=0;i<S.length-1;i++)for(let j=0;j<w-1;j++){const a=i*w+j,b=a+w;I.push(a,b,b+1,a,b+1,a+1)}const g=geo(P,U,I);if(up3(g)!==close)flip(g);add(M.teal,g)}
 sheet_(0,nt,false);sheet_(nt-1,n_+1,true)
 for(const i of [0,S.length-1]){const r=ring[i],F=T.ShapeUtils.triangulateShape(r.map(q=>new T.Vector2(q[3],q[1])),[]),P=[],U=[];for(const q of r){P.push(q[0],q[1],q[2]);U.push(...grain(q[0],q[2]+q[1],true))}
  const g=geo(P,U,F.flat()),q=line.at(S[i]),f=[-cos(q.a)*(i?1:-1),-sin(q.a)*(i?1:-1)],Q=g.attributes.normal;let d=0;for(let k=0;k<Q.count;k++)d+=Q.getX(k)*f[0]+Q.getZ(k)*f[1];if(d<0)flip(g);add(M.teal,g)}
 if(over){// Cabinets below: both sides follow the rim in steps, and one face toward the last bank.
  const at=(s,k)=>{const p=home.at(s,k,max(0,home.reach(s,k)-.1));return [p[0],p[2]]},P=[a+.7,a+(b-a)*.5,b]
  for(const k of [-1,1])for(let i=0;i<P.length-1;i++){const A=at(P[i],k),B=at(P[i+1],k),l=hypot(B[0]-A[0],B[1]-A[1]);let n=[(B[1]-A[1])/l,-(B[0]-A[0])/l];if(n[1]*-k<0)n=[-n[0],-n[1]];cabinets(A,B,u=>{const s=P[i]+(P[i+1]-P[i])*u;return home.y(s,k,home.reach(s,k))},n,9)}
  const A=at(a+.7,-1),B=at(a+.7,1);cabinets(A,B,()=>home.y(a+.7,1,0),[1,0],7)}})
if(need('track'))into('home_line','soft',()=>{for(let s=home.a+.5;s<LENGTH-11;s+=3.4)for(const k of [-1,1])sticker(ramp,rows(s,s+2.4,.6),k>0?[HALF-.5,HALF-.24]:[-HALF+.24,-HALF+.5],M.tape,C.tape)})

// What stands around the Big Dipper: signs, lights, the cake and the soup under the big gaps, the crowd. Runs inside build() of models.js.
// ---- One picture for all signs, painted by hand: 2048 x 2048, rows from the top.
const ART=window.rampArt??=(()=>{const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d');let q=99;const R=()=>(q=q*16807%2147483647)/2147483647
 const board=(X,Y,W,H,col,rim)=>{x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.fillStyle=col;x.fillRect(X,Y,W,H);for(let i=0;i<W*H/900;i++){x.fillStyle=R()<.5?'rgba(255,255,255,.028)':'rgba(0,0,0,.035)';x.fillRect(X+R()*W,Y+R()*H,40+R()*160,1+R()*3)}
  if(rim){x.strokeStyle=rim;x.lineWidth=H*.028;x.strokeRect(X+H*.06,Y+H*.06,W-H*.12,H-H*.12)}x.restore()}
 const word=(t,X,Y,s,col,sh,{font='900 italic',fam='"Arial Black",Arial,"Liberation Sans",sans-serif',d=.055,wide}={})=>{x.save();x.font=`${font} ${s}px ${fam}`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';const k=wide?min(1,wide/x.measureText(t).width):1;x.translate(X,Y);x.scale(k,1);if(sh){x.fillStyle=x.strokeStyle=sh;x.lineWidth=s*.09;for(let i=6;i>=0;i--){x.strokeText(t,s*d*i/6,s*d*i/6);x.fillText(t,s*d*i/6,s*d*i/6)}}x.fillStyle=col;x.fillText(t,0,0);x.restore()}
 const star=(X,Y,r,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,k=i%2?r*.42:r;x.lineTo(X+cos(a)*k,Y+sin(a)*k)}x.closePath();x.fill()}
 const arrow=(X,Y,s,a,col)=>{x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=col;x.beginPath();for(const [u,v] of [[-1,-.28],[.1,-.28],[.1,-.75],[1,0],[.1,.75],[.1,.28],[-1,.28]])x.lineTo(u*s,v*s);x.closePath();x.fill();x.restore()}
 // The title: night blue, with the seven stars of the dipper as a ladle.
 board(0,0,2048,640,'#1f4f57','#f3e2c0');word('THE',610,150,120,'#f3e2c0',null,{font:'700 italic',fam:'Georgia,"Liberation Serif",serif'});word('BIG DIPPER',1180,365,300,'#f7b733','#a63f22',{wide:1480})
 {const P=[[90,170],[190,140],[270,190],[330,270],[320,420],[480,440],[520,300]].map(([a,b])=>[a-10,b+40]);x.strokeStyle='#f3e2c0';x.lineWidth=9;x.lineCap='round';x.beginPath();P.forEach(p=>x.lineTo(...p));x.lineTo(...P[3]);x.stroke();for(const p of P)star(p[0],p[1],34,'#ffe9a8')}
 for(let i=0;i<26;i++)star(620+R()*1330,R()<.5?70+R()*40:540+R()*40,7+R()*9,'rgba(255,233,168,.75)')
 board(0,640,1024,384,'#c8623a','#f3e2c0');word('BIG DIPPER',500,770,150,'#fff3d8','#6d2a17',{wide:860});word('this way up',430,905,92,'#ffe0a0',null,{font:'700 italic',fam:'Georgia,"Liberation Serif",serif'});arrow(820,905,70,-PI/2,'#ffe0a0')
 board(1024,640,512,384,'#2f8a86','#f3e2c0');word('SHORT',1280,765,118,'#fff3d8','#143f42',{wide:400});arrow(1280,905,70,-PI/2,'#ffe0a0')
 board(1536,640,512,384,'#b8392b','#f3e2c0');word('LONG',1792,765,130,'#fff3d8','#5a1812',{wide:400});arrow(1792,905,70,-PI/2,'#ffe0a0')
 board(0,1024,2048,256,'#e0a63a','#7a3f22');word('NO BRAKES  ·  JUST SOUP',1024,1152,140,'#7a2f1a',null,{wide:1800})
 // The soup and the icing, seen from above.
 x.fillStyle='#d9682a';x.fillRect(0,1280,768,768);for(let i=0;i<900;i++){x.fillStyle=['rgba(255,190,90,.16)','rgba(160,50,15,.14)','rgba(255,225,150,.12)'][i%3];x.beginPath();x.ellipse(R()*768,1280+R()*768,8+R()*60,4+R()*26,R()*3,0,7);x.fill()}
 for(let i=0;i<70;i++){const X=60+R()*650,Y=1340+R()*650;x.fillStyle='rgba(90,25,5,.35)';x.beginPath();x.ellipse(X+5,Y+6,20,15,0,0,7);x.fill();x.fillStyle=['#f08a24','#7fa344','#f2d9a0'][i%3];x.beginPath();x.ellipse(X,Y,20,15,R()*3,0,7);x.fill();x.fillStyle='rgba(255,255,255,.25)';x.beginPath();x.ellipse(X-5,Y-5,8,4,0,0,7);x.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,roughness:.62,name:'ramp'})})()
const SIGN={title:[0,0,2048,640],up:[0,640,1024,384],short:[1024,640,512,384],long:[1536,640,512,384],soup:[0,1024,2048,256]}
// A sign: a board with a frame. (x,y,z) its middle, `turn` the way it faces (0 = +z). wide in metres.
function sign(kind,x,y,z,wide,turn=0,{frame=C.walnut,bulbs=0,back=true,tilt=0}={}){
 const [a,b,w,h]=SIGN[kind],high=wide*h/w,m=new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeRotationX(tilt)).setPosition(x,y,z),at=(u,v,d)=>new V(u,v,d).applyMatrix4(m).toArray(),up=new V(0,1,0).transformDirection(m)
 bar(at(-wide/2,0,0),at(wide/2,0,0),.3,high,M.oak,C.honey,{up})
 for(const s of [-1,1])bar(at(-wide/2-.25,s*(high/2+.1),.05),at(wide/2+.25,s*(high/2+.1),.05),.62,.42,M.paint,frame,{up,shade:1})
 for(const s of [-1,1])bar(at(s*(wide/2+.1),-high/2+.1,.05),at(s*(wide/2+.1),high/2-.1,.05),.58,.42,M.paint,frame,{up:new V(1,0,0).transformDirection(m),shade:1})
 const g=new T.PlaneGeometry(wide-.1,high-.1);const U=g.attributes.uv;for(let i=0;i<4;i++)U.setXY(i,(a+U.getX(i)*w)/2048,1-(b+(1-U.getY(i))*h)/2048);g.translate(0,0,.165);g.applyMatrix4(m);into('signs_face','soft',()=>add(ART,g))
 if(bulbs){const n=round(wide/bulbs),k=round(high/bulbs);for(let i=0;i<=n;i++)for(const s of [-1,1])bulb(...at(-wide/2+wide*i/n,s*(high/2+.1),.5),.2,i%2?0xffc36a:0xffe2ae,true);for(let i=1;i<k;i++)for(const s of [-1,1])bulb(...at(s*(wide/2+.1),-high/2+high*i/k,.5),.2,i%2?0xffc36a:0xffe2ae,true)}
 return high}
const bulb=(x,y,z,r,c,fine=false)=>into('lights_glow','soft',()=>add(M.room,new T.SphereGeometry(r,...(fine?[12,8]:[8,5])).translate(x,y,z),c,1,5))
// A string of lamps that hangs from one pole to the next.
function garland(poles,{sag=1.3,step=2.2,r=.26}={}){const colors=[0xffb45a,0xffd08a,0xff9a4a,0xffe0a8]
 for(let i=1;i<poles.length;i++){const a=poles[i-1],b=poles[i],l=hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),n=max(3,round(l/step)),f=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t)*min(1,l/13),lerp(a[2],b[2],t)]
  into('lights','soft',()=>rod(Array.from({length:9},(_,k)=>f(k/8)),.045,M.paint,C.iron,{sides:5}))
  for(let k=0;k<n;k++){const p=f((k+.5)/n);into('lights','soft',()=>lathe([[0,.32],[.12,.32],[.14,.1],[.1,0],[0,0]],p[0],p[1]-.36,p[2],M.paint,C.iron,{n:8}));bulb(p[0],p[1]-.52,p[2],r,colors[(k+i)%4])}}}
const pole=(p,h,color=C.teal)=>{bar([p[0],p[1]-.93,p[2]],[p[0],p[1]+h,p[2]],.3,.3,M.oak,C.honey);lathe([[0,0],[.26,0],[.32,.12],[.24,.36],[0,.44]],p[0],p[1]+h,p[2],M.paint,color,{n:12});return [p[0],p[1]+h-.1,p[2]]}
if(need('scenery')){
 // ---- Signs
 into('signs','solid',()=>{const {x1,z0,z1}=DECK,zm=145
  // Behind the start, seen all the way down the lane, and on the tower toward the counter.
  const w=17,h=w*640/2048;for(const z of [zm-w/2+1.2,zm,zm+w/2-1.2]){bar([x1+.27,TOP-1,z],[x1+.27,TOP+4.6+h,z],.5,.5,M.oak,C.honey,{up:[1,0,0]});}
  sign('title',x1-.17,TOP+4.2+h/2,zm,w,-PI/2,{bulbs:1.25})
  sign('title',213.7,TOP-7,z0-.55,14.6,PI,{bulbs:1.25});for(const x of [208,219.4])bar([x,TOP-3.6,z0-.1],[x,TOP-10.6,z0-.1],.4,.4,M.oak,C.honey,{up:[1,0,0]})
  // The arch at the foot of the way up.
  for(const s of [-1,1]){const x=UP.x+s*4.35;bar([x,.1,97.6],[x,8.6,97.6],.6,.6,M.oak,C.honey,{up:[0,0,1]});lathe([[0,0],[1,0],[1,.25],[.85,.4],[0,.4]],x,0,97.6,M.paint,C.terra,{n:20})}
  bar([UP.x-4.9,8.5,97.6],[UP.x+4.9,8.5,97.6],.5,.5,M.oak,C.honey);sign('up',UP.x,6.6,97.2,8,PI,{bulbs:1.3,frame:C.teal})
  // Which side of the first and second landing is which: beside the run-in. The slow side is on the left.
  for(const s of [34,117])for(const [k,n] of [[-1,'short'],[1,'long']]){const p=point(s,k*(HALF+.35)),y=p.y;bar([p.x,y-1.5,p.z],[p.x,y+5.4,p.z],.36,.36,M.oak,C.honey,{up:[1,0,0]});sign(n,p.x+.36,y+4.1,p.z,3.4,PI/2,{frame:C.cream})}
  // On the frame under the first wall ride, toward the counter.
  {const p=point(293,HALF);sign('soup',p.x+1.6,p.y-3.4,p.z-1.6,12,PI/2+.62,{frame:C.walnut})
   for(const u of [-4.5,4.5]){const c=cos(.62+PI/2),q=sin(.62+PI/2);bar([p.x+1.45+c*u-.0,p.y-3.4,p.z-1.75-q*u],[p.x+1.1+c*u*.86,p.y-1.4,p.z-1.9-q*u*.86],.3,.3,M.oak,C.honey)}}
 })
 // The same words painted large on the run-ins, so that nobody has to look aside: slow cars keep left for the short jump.
 into('signs_floor','soft',()=>{const paint=(kind,s,w0,w1,l)=>{const [X,Y,W,H]=SIGN[kind];sticker(ramp,rows(s,s+l,.5),rows(w0,w1,.5),ART,C.white,{lift:.045,uv:(q,w)=>[(X+14+(w-w0)/(w1-w0)*(W-28))/2048,1-(Y+14+(1-(q-s)/l)*(H-28))/2048]})}
  for(const [g,s] of [[G1,29],[G2,105.9]]){const m=(-6.3+g.split)/2,h=min(2.1,(g.split-.3+6.3)/2);paint('short',s,m-h,m+h,5.4);const n=max(g.split+.4,2.4);paint('long',s,(n+6.3)/2-1.9,(n+6.3)/2+1.9,5.4)}})
 // ---- Lamps: along the way up, over the rhythm section and round both wall rides.
 into('lights_poles','solid',()=>{const P=[];for(const u of [2.6,15,28,41,54,...rows(66,upLength-1,13.2)]){const p=upPoint(u,-(UP.half+.2)),q=upPoint(u,UP.half+.31);P.push(pole([q.x,q.y,q.z],5.2,C.must))}
  const D=DECK,e=[[D.x1-.2,TOP,D.z1-.2]].map(p=>pole(p,5.2,C.must));garland([...P,...e])
  for(const [a,b] of [[B1[0],344],[B2[0]+2,616],[B3[0]+2,891],[B4[0]+2,B4[1]]]){const L=rows(a,b,11.5).map(s=>{const p=point(s,-HALF);const o=.75+.22*min(1,steep(s)*1.5);const q=line.at(s);return pole([p.x-sin(q.a)*o,p.y,p.z+cos(q.a)*o],4.4,C.red)});garland(L)}})
 // ---- Painted sides of the jumps
 const skirt=(a,b,yb,color,stripe,name)=>into(name,'solid',()=>{for(const k of [-1,1]){const S=rows(a,b,.8),w=k*(HALF+.62);
  const f=(d0,d1,wide,mat,c,o)=>{const P=[],I=[],U=[];S.forEach(s=>{const p=ramp.at(s,k*HALF),q=line.at(s),n=[sin(q.a)*k,-cos(q.a)*k],t=p[1]-d0,l=d1===null?min(yb,t-.02):min(p[1]-d1,t-.02);for(const [out,y] of [[.52+o,t],[.52+o+wide,t],[.52+o+wide,l],[.52+o,l]]){P.push(p[0]+n[0]*out,y,p[2]+n[1]*out);U.push(s/7,y/7)}})
   const Q=[],F=[],UU=[];for(let m=0;m<4;m++){const o0=Q.length/3;S.forEach((_,i)=>{for(const e of [m,(m+1)%4]){const t=(i*4+e)*3;Q.push(P[t],P[t+1],P[t+2]);UU.push(U[(i*4+e)*2],U[(i*4+e)*2+1])}});for(let i=0;i<S.length-1;i++){const t=o0+i*2;F.push(t,t+1,t+3,t,t+3,t+2)}}
   for(const i of [0,S.length-1]){const o0=Q.length/3;for(let m=0;m<4;m++){const t=(i*4+m)*3;Q.push(P[t],P[t+1],P[t+2]);UU.push(0,0)}F.push(...(i?[o0,o0+1,o0+2,o0,o0+2,o0+3]:[o0,o0+2,o0+1,o0,o0+3,o0+2]))}
   add(mat,outward(geo(Q,UU,F)),c)}
  f(.28,null,.16,M.paint,color,0);f(1.15,1.75,.05,M.paint,stripe,.16)}})
 skirt(39,G1.d0-.05,G1.h0-5,C.terra,C.cream,'run_side');skirt(114,G2.d0-.05,G2.h0-7,C.must,C.white,'hill1_side');skirt(G4.d0-9,G4.d0-.05,G4.h0-3,C.teal,C.cream,'north_side');skirt(G4.d1+.05,G5.d0-.05,G5.h0-3.4,C.red,C.cream,'isle_side')
 // ---- Under the first gap: a birthday cake on a stool.
 const stool=(x,z,y,r,color,seat)=>{lathe([[0,0],[r-.3,0],[r,.25],[r,.9],[r-.25,1.2],[0,1.2]],x,y-1.2,z,M.paint,seat,{n:48});for(let i=0;i<4;i++){const a=PI/4+i*PI/2,p=[x+cos(a)*r*.68,y-1.1,z+sin(a)*r*.68],q=[x+cos(a)*r*.98,FLOOR+.02,z+sin(a)*r*.98],b=a+PI/2,s=t=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)]
   rod([p,q],.42,M.paint,color,{sides:16});rod([s(.86),s(1)].map((v,k)=>v),.46,M.paint,C.cream,{sides:16})
   for(const t of [.35,.65]){const o=(c)=>[x+cos(c)*r*lerp(.68,.98,t),lerp(p[1],q[1],t)+(i%2?.5:-.5),z+sin(c)*r*lerp(.68,.98,t)];rod([o(a),o(b)],.24,M.paint,color,{sides:12})}}}
 into('cake','solid',()=>{const x=149.8,z=132.6;let y=3;stool(x,z,y,5.3,C.teal,C.must)
  lathe([[0,0],[3.4,0],[4.9,.35],[5.15,.6],[5.1,.72],[0,.72]],x,y,z,M.gloss,C.white,{n:64});y+=.72
  const tiers=[[4.5,5.4,0xf6d9c4,C.terra],[3.35,4.8,0xfbf1dc,C.teal],[2.2,4.2,0xf3bfae,C.must]]
  tiers.forEach(([r,h,icing,trim],n)=>{const e=.32;lathe([[0,0],[r-.12,0],[r,.12],[r,h-e],[r-.08,h-e*.4],[r-e,h],[0,h]],x,y,z,M.matt,icing,{n:72})
   // Icing that runs down, piped pearls at the foot, sprinkles on the side.
   const P=[],N=96,ring=[];for(let i=0;i<N;i++){const a=i/N*2*PI,d=.75+.5*sin(a*9+n)+.35*sin(a*5+2*n);ring.push([a,max(.35,d)])}
   const g=[],F=[],U=[],prof=[[r+.13,1],[r+.15,.6],[r+.14,.12],[r+.03,-.06],[r-.5,-.09]];prof.forEach(([q,k])=>{for(let i=0;i<=N;i++){const [a,d]=ring[i%N];g.push(x+cos(a)*(k===1?r-.03:q),y+h-(k>0?k*d+ (k===1?.06:0):k),z+sin(a)*(k===1?r-.03:q));U.push(i/N,k)}})
   for(let j=0;j<prof.length-1;j++)for(let i=0;i<N;i++){const t=j*(N+1)+i;F.push(t,t+N+1,t+N+2,t,t+N+2,t+1)}
   const cap=g.length/3;g.push(x,y+h+.09,z);U.push(0,0);for(let i=0;i<N;i++)F.push((prof.length-1)*(N+1)+i,cap,(prof.length-1)*(N+1)+i+1);add(M.gloss,outward(geo(g,U,F)),trim)
   const k=round(r*2*PI/.62);for(let i=0;i<k;i++){const a=i/k*2*PI;add(M.gloss,new T.SphereGeometry(.3,12,8).scale(1,.85,1).translate(x+cos(a)*(r+.05),y+.24,z+sin(a)*(r+.05)),i%2?C.white:0xffe3c0)}
   for(let i=0;i<34-n*6;i++){const a=rnd()*2*PI,v=y+.9+rnd()*(h-2.9),m=new T.Matrix4().compose(new V(x+cos(a)*(r+.02),v,z+sin(a)*(r+.02)),new T.Quaternion().setFromEuler(new T.Euler(0,-a,rnd()*3,'YXZ')),new V(1,1,1));const s=new T.CapsuleGeometry(.075,.34,3,8).rotateX(rnd()*3);s.applyMatrix4(m);add(M.gloss,s,pick([C.red,C.teal,C.must,C.tape,C.orange]))}
   y+=h})
  for(let i=0;i<8;i++){const a=i/8*2*PI,q=[x+cos(a)*2.78,y-4.2+.08,z+sin(a)*2.78];lathe([[0,0],[.42,0],[.4,.3],[.28,.55],[.1,.8],[0,.86]],q[0],q[1],q[2],M.gloss,C.white,{n:14});add(M.gloss,new T.SphereGeometry(.34,16,12).translate(q[0],q[1]+1,q[2]),C.red)}
  for(let i=0;i<7;i++){const a=i/7*2*PI,q=i?1.45:0,X=x+cos(a)*q,Z=z+sin(a)*q,h=i?2.5:3.3;rod([[X,y,Z],[X,y+h,Z]],.17,M.gloss,[C.tape,C.white,C.must,C.teal][i%4],{sides:12});rod([[X,y+h,Z],[X,y+h+.25,Z]],.035,M.paint,C.iron,{sides:6});into('cake_glow','soft',()=>add(M.room,new T.LatheGeometry([[0,0],[.1,.08],[.17,.26],[.13,.5],[.05,.74],[0,.86]].map(p=>new T.Vector2(...p)),12).translate(X,y+h+.18,Z),0xffb040,1,5))}
 })
 // ---- Under the second gap: the soup, and the dipper itself.
 into('soup','solid',()=>{const x=65.4,z=130.7,y=-11;stool(x,z,y,5.6,C.terra,C.walnut);
  lathe([[0,0],[4.9,0],[5.35,.25],[5.5,.7],[5.5,9.2],[5.8,9.45],[5.8,9.7],[5.5,9.85],[5.2,9.7],[5.2,1],[4.8,.6],[0,.6]],x,y,z,M.steel,0xe08a50,{n:80});for(const h of [2.2,7.9])add(M.steel,new T.TorusGeometry(5.52,.11,10,80).rotateX(PI/2).translate(x,y+h,z),0xc87440)
  for(const s of [-1,1]){rod(Array.from({length:15},(_,i)=>{const t=i/14*PI;return [x+cos(t)*1.7,y+7.2+sin(t)*.35,z+s*(5.45+sin(t)*1.35)]}),.3,M.steel,0xc87440,{sides:14});for(const k of [-1,1])for(const q of [-.3,.3])add(M.steel,new T.SphereGeometry(.17,10,8).translate(x+k*1.7+q,y+7.2,z+s*5.52),0xf0b080)}
  const g=new T.CircleGeometry(5.19,64).rotateX(-PI/2),U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,(384+(U.getX(i)-.5)*740)/2048,1-(1664+(.5-U.getY(i))*740)/2048);g.translate(x,y+8.6,z);into('soup_top','soft',()=>add(ART,g))
  // The ladle: a bowl that lies half in the soup, its handle over the rim.
  const bx=x+.6,bz=z-1.2,by=y+8.1,tilt=.5,m=new T.Matrix4().makeRotationX(tilt).setPosition(bx,by,bz),Bp=[];for(let i=0;i<=14;i++){const a=i/14*PI/2;Bp.push([sin(a)*2.3,2.3-cos(a)*2.3])}for(let i=14;i>=0;i--){const a=i/14*PI/2;Bp.push([sin(a)*2.12,2.3-cos(a)*2.12])}
  add(M.steel,new T.LatheGeometry(Bp.map(p=>new T.Vector2(...p)),48).applyMatrix4(m),0xf09a5c)
  const h=t=>new V(0,2.25+t*9.6+.0,-2.2-.5*t-2.2*sin(t*1.5)*t).applyMatrix4(m).toArray();const pts=Array.from({length:19},(_,i)=>h(i/18));rod(pts,.3,M.steel,0xf09a5c,{sides:16});const e=pts.at(-1);add(M.steel,new T.TorusGeometry(.8,.24,12,28).rotateY(PI/2).translate(e[0],e[1]+.75,e[2]-.25),0xf09a5c)
 })
 // ---- What moves: drawn once at the origin, looking toward +x, and placed by the list `life` (RidgeRampLife.cpp, life.json).
 const peg=(X,y,zz,k,shirt,skin,cap,hair,flag)=>{lathe([[0,0],[.62,0],[.7,.1],[.66,.9],[.46,1.7],[.34,1.95],[0,1.95]].map(p=>[p[0]*k,p[1]*k]),X,y,zz,M.paint,shirt,{n:20});const hy=y+2.42*k;add(M.matt,new T.SphereGeometry(.56*k,20,14).translate(X,hy,zz),skin)
  if(cap!==null){lathe([[.6,.02],[.6,.1],[.5,.38],[.3,.56],[0,.62],[0,.02]].map(p=>[p[0]*k,p[1]*k]),X,hy+.08*k,zz,M.paint,cap,{n:20});box(X+.55*k,hy+.14*k,zz,.62*k,.08,.7*k,M.paint,cap,{r:.03})}else lathe([[.585,-.05],[.6,.2],[.45,.48],[.2,.6],[0,.62],[0,-.05]].map(p=>[p[0]*k,p[1]*k]),X-.05,hy+.05,zz,M.matt,hair,{n:20})
  for(const s of [-1,1])add(M.gloss,new T.SphereGeometry(.07*k,8,6).translate(X+.53*k,hy+.02,zz+s*.19*k),C.iron)
  if(flag){const e=[X+.45,y+3.9*k,zz+.95*k];rod([[X+.35,y+1.3*k,zz+.55*k],e],.06,M.oak,C.light,{sides:8});tri([e,[e[0],e[1]-.75,e[2]],[e[0],e[1]-.38,e[2]+1.1]],.06,flag)}}
 // A flat three-cornered piece, `t` thick.
 const tri=(p,t,color,mat=M.paint)=>{const [a,b,c]=p.map(q=>new V(...q)),n=new V().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize().multiplyScalar(t/2),A=[a,b,c].map(q=>q.clone().add(n)),B=[a,b,c].map(q=>q.clone().sub(n)),P=[],F=[],put=(...l)=>{const o=P.length/3;for(const q of l)P.push(q.x,q.y,q.z);for(let i=1;i<l.length-1;i++)F.push(o,o+i,o+i+1)}
  put(...A);put(B[0],B[2],B[1]);for(let i=0;i<3;i++){const j=(i+1)%3;put(A[i],B[i],B[j],A[j])}add(mat,outward(geo(P,new Array(P.length/3*2).fill(0),F)),color)}
 const PEGS=[[C.teal,0xe8b588,C.red,0,C.must],[C.terra,0xc98a5a,null,0x2b1c14,0],[C.must,0xf1c9a0,C.tape,0,0],[C.olive,0x9a6238,null,0x4a2c18,C.red],[C.tape,0xe8b588,C.must,0,0],[C.red,0xf1c9a0,null,0xd9a441,C.tape],[C.cream,0x9a6238,C.teal,0,0],[C.orange,0xc98a5a,null,0xb8702c,0]]
 // Paper confetti: strips, squares, rounds and curls, bent a little, with a face on both sides. Lies flat, its middle at the origin.
 {const paper=(n,l,b,c,bend)=>{const nu=l>b*2?8:4,nv=4,P=[],I=[],top=(u,v,d)=>{let [x,y,z]=bend((u-.5)*l,(v-.5)*b);return [x,y+d,z]}
   for(const d of [.004,-.004]){const o=P.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)P.push(...top(i/nu,j/nv,d));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=o+i*(nv+1)+j,b=a+nv+1;I.push(...(d>0?[a,a+1,b+1,a,b+1,b]:[a,b+1,a+1,a,b,b+1]))}}
   into('life_paper'+n,'moving',()=>add(M.paint,geo(P,new Array(P.length/3*2).fill(0),I),c))}
  const strip=(x,z)=>[x,.05*cos(x*5)-.03,z],square=(x,z)=>[x,.35*x*z+.04*sin(x*8),z],curl=(x,z)=>[x*.8,.055*sin(x*9),z*cos(x*2)+.09*sin(x*4)]
  // A round: the square's grid pressed into a circle.
  const round_=(x,z)=>{const m=max(abs(x),abs(z)),l=hypot(x,z)||1;return [x/l*m*1.1,.9*(x/l*m)**2-.02,z/l*m*1.1]}
  paper(0,.62,.22,C.red,strip);paper(1,.62,.22,C.must,strip);paper(2,.36,.36,C.white,round_);paper(3,.36,.36,C.teal,round_)
  paper(4,.36,.36,C.terra,square);paper(5,.36,.36,C.yellow,square);paper(6,1,.13,0x4a90d9,curl);paper(7,1,.13,0xf08bb0,curl)}
 PEGS.forEach(([a,b,c,d,e],i)=>into('life_peg'+i,'moving',()=>peg(0,0,0,1,a,b,c,d,e)))
 // A stand of three benches in the room. x,z: middle of its front, turn: where it looks (0 = +x, PI/2 = -z), y: height of the front bench.
 const stand=(name,x,y,z,turn,long,benches=3)=>into(name,'solid',()=>{const at=(f,h,r)=>[x+cos(turn)*f+sin(turn)*r,h,z-sin(turn)*f+cos(turn)*r],posts=rows(-long/2+.8,long/2-.8,12.5),up=[cos(turn),0,-sin(turn)]
  for(let b=0;b<benches;b++){const h=y+b*2.1,f=-b*2.7;for(let i=0;i<posts.length-1;i++)bar(at(f,h-.2,i?posts[i]+.03:-long/2),at(f,h-.2,i<posts.length-2?posts[i+1]-.03:long/2),2.4,.4,M.oak,pick([C.honey,C.light]),{up:[0,1,0]})
   for(const r of posts){bar(at(f,h-.4,r),at(f,FLOOR,r),.6,.6,M.oak,C.honey,{up});if(b<benches-1)bar(at(f+.35,FLOOR+3,r+.45),at(f-2.4,h+1.6,r+.45),.24,.42,M.oak,C.light)}
   for(let r=-long/2+1.4;r<long/2-1;r+=2.9+rnd()*.5){if(rnd()<.14)continue;const i=floor(rnd()*PEGS.length);life.push({name:'life_peg'+i,move:'cheer',at:[...at(f-.1+rnd()*.3,h+.05,r+rnd()*.7),turn+(rnd()-.5)*.5],scale:.82+rnd()*.32,phase:rnd()})}}})
 // Their heights and places are measured: from every seat lines were drawn to the track's middle, and the edge of the bank before them must not hide it.
 // The home stand was beside the finish and saw the outside of the bank only (Alex, 2026-12-31: "these guys in the stands cant see anything").
 stand('crowd_west',-105.2,-11.4,81.5,0,39);stand('crowd_leap',-105.4,-11.6,-62,0,28);stand('crowd_north',8,-12.4,-160.2,-PI/2,54);stand('crowd_home',168,3.3,-25,PI/2+.2,9.4,3)
 // Folded paper darts that circle high above the lap, two and two. at: the middle of the circle.
 ;[[C.white,C.red],[C.must,C.teal]].forEach(([c,d],i)=>into('life_dart'+i,'moving',()=>{for(const s of [-1,1]){tri([[2.3,0,s*.02],[-1.7,.5,s*1.75],[-1.7,.04,s*.1]],.05,c);tri([[2.3,.01,s*.02],[-1.7,.56,s*1.95],[-1.7,.49,s*1.7]],.05,d)}tri([[2.3,0,0],[-1.7,.04,0],[-1.35,-.95,0]],.06,c)}))
 for(const [x,y,z,r,v] of [[178,57,139,12,.5],[-95,19,-40,10,-.75],[128,19,-36,12,.6],[172,20,-108,12,-.62]])for(const i of [0,1])life.push({name:'life_dart'+i,move:'orbit',at:[x,y,z,0],radius:r,rate:v,scale:1.15,phase:i*.42})
 // Pinwheels of paper beside every edge that a car jumps from.
 into('life_pinwheel','moving',()=>{const col=[C.red,C.must,C.teal,C.cream];for(let i=0;i<4;i++){const a=i*PI/2,q=(r,b,d)=>[d,sin(a+b)*r,cos(a+b)*r];tri([q(0,0,.1),q(1.9,0,.08),q(1.9,PI/4,.5)],.05,col[i]);tri([q(0,0,.12),q(1.9,PI/4,.5),q(.95,PI/2.6,.62)],.05,col[(i+2)%4])}
  lathe([[0,0],[.26,0],[.3,.1],[.22,.26],[0,.32]],0,0,0,M.gloss,C.tape,{n:16,turn:new T.Matrix4().makeRotationZ(-PI/2).setPosition(.5,0,0)});rod([[-.35,0,0],[.6,0,0]],.07,M.steel,C.iron,{sides:8})})
 into('pinwheel_poles','solid',()=>{const S=[...gaps.map(g=>g.d0-1.2)];S.forEach((s,i)=>{for(const k of [-1,1]){if(k>0&&molds.some(m=>s>m.a&&s<m.b))continue;const p=point(s,k*HALF),q=line.at(s),o=1.15,x=p.x+sin(q.a)*k*o,z=p.z-cos(q.a)*k*o,h=4.4;bar([x,p.y-1.6,z],[x,p.y+h,z],.32,.32,M.oak,C.honey);bar([p.x+sin(q.a)*k*.2,p.y-.7,p.z-cos(q.a)*k*.2],[x,p.y-.7,z],.3,.4,M.oak,C.light);lathe([[0,0],[.26,0],[.3,.12],[.2,.34],[0,.4]],x,p.y+h,z,M.paint,C.red,{n:12})
   life.push({name:'life_pinwheel',move:'spin',at:[x+cos(q.a)*.45,p.y+h-.45,z+sin(q.a)*.45,-q.a],rate:k*(2.2+.5*(i%3)),scale:1,phase:rnd()})}})})
 // ---- The teacup wheel in the open corner inside the third bank.
 {const X=107,Z=121.6,Y=-8.2,Rw=15.5,turn=PI/2,n=10
  into('life_wheel','moving',()=>{for(const s of [-1,1]){const x=s*1.5;add(M.paint,new T.TorusGeometry(Rw,.3,10,80).rotateY(PI/2).translate(x,0,0),s>0?C.red:C.teal);add(M.oak,new T.TorusGeometry(Rw*.55,.2,8,60).rotateY(PI/2).translate(x,0,0),C.honey)
    for(let i=0;i<n;i++){const a=i/n*2*PI;bar([x,sin(a)*1.2,cos(a)*1.2],[x,sin(a)*(Rw-.15),cos(a)*(Rw-.15)],.32,.5,M.oak,i%2?C.honey:C.light,{up:[1,0,0]});lathe([[0,0],[.34,0],[.34,.12],[.2,.3],[0,.34]],0,0,0,M.paint,C.must,{n:14,turn:new T.Matrix4().makeRotationZ(-s*PI/2).setPosition(x+s*.28,sin(a)*Rw,cos(a)*Rw)})}}
   for(let i=0;i<n;i++){const a=i/n*2*PI;rod([[-1.5,sin(a)*Rw,cos(a)*Rw],[1.5,sin(a)*Rw,cos(a)*Rw]],.17,M.steel,C.iron,{sides:12});const b=(i+.5)/n*2*PI;bar([-1.5,sin(b)*Rw*.55,cos(b)*Rw*.55],[1.5,sin(b)*Rw*.55,cos(b)*Rw*.55],.24,.24,M.oak,C.light)}
   // The hub: a biscuit tin.
   for(const s of [1])lathe([[0,-1.9],[1.9,-1.9],[2,-1.8],[2,1.8],[1.9,1.9],[0,1.9]],0,0,0,M.gloss,C.red,{n:48,turn:new T.Matrix4().makeRotationZ(-PI/2)});for(const s of [-1,1])lathe([[0,0],[1.4,0],[1.3,.16],[0,.2]],0,0,0,M.gloss,C.cream,{n:40,turn:new T.Matrix4().makeRotationZ(-s*PI/2).setPosition(s*1.9,0,0)})})
  // Teacups hang from the rods and stay level; a guest sits in each.
  const cups=[[C.teal,C.cream],[C.must,C.white],[C.terra,C.cream]];cups.forEach(([a,b],i)=>into('life_cup'+i,'moving',()=>{for(const z of [-1.62,1.62])rod([[0,.02,0],[0,-.9,z*.7],[0,-2.35,z]],.1,M.steel,0xc87440,{sides:10});const y=-4.3
   lathe([[0,0],[.75,0],[.8,.12],[.62,.3],[1.15,.75],[1.55,1.4],[1.72,2.05],[1.6,2.05],[1.42,1.45],[1,.9],[0,.75]],0,y,0,M.gloss,a,{n:40});add(M.gloss,new T.TorusGeometry(1.665,.07,8,48).rotateX(PI/2).translate(0,y+2.05,0),b);rod(Array.from({length:11},(_,j)=>{const t=j/10*PI;return [1.42+sin(t)*.75,y+1.15-cos(t)*.5,0]}),.13,M.gloss,a,{sides:10})
   const P=PEGS[i*2];peg(-.15,y+.8,0,.78,P[0],P[1],P[2],P[3],0)}))
  life.push({name:'life_wheel',move:'spin',at:[X,Y,Z,turn],rate:.16,scale:1,phase:0});for(let i=0;i<n;i++)life.push({name:'life_cup'+i%3,move:'ride',at:[X,Y,Z,turn],radius:Rw,rate:.16,scale:1,phase:i/n})
  into('wheel_frame','solid',()=>{const f=(a,h,b)=>[X+cos(turn)*a+sin(turn)*b,h,Z-sin(turn)*a+cos(turn)*b];for(const s of [-1,1]){const x=s*3.1;for(const k of [-1,1]){bar(f(x+k*.03,Y+.7,-k*.45),f(x+s*.5+k*.03,FLOOR+.15,k*9),.95,.95,M.oak,C.honey,{up:[cos(turn),0,-sin(turn)]});lathe([[0,0],[1.2,0],[1.2,.3],[1,.45],[0,.45]],...f(x+s*.5,FLOOR+.01,k*9),M.paint,C.red,{n:20})}
    bar(f(x+s*.28,FLOOR+7.5,-5.6),f(x+s*.28,FLOOR+7.5,5.6),.4,.8,M.oak,C.light)}rod([f(-3.7,Y,0),f(3.7,Y,0)],.42,M.steel,C.iron,{sides:20});for(const s of [-1,1])lathe([[0,0],[.8,0],[.7,.3],[0,.4]],0,0,0,M.paint,C.must,{n:24,turn:new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeRotationZ(-s*PI/2)).setPosition(...f(s*3.6,Y,0))})})}
 // ---- Flags over the rollers and along the decks, high enough to jump under.
 const flags=(a,b,sag=1.2)=>{const l=hypot(a[0]-b[0],a[2]-b[2]),n=max(4,round(l/1.7)),f=t=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t),lerp(a[2],b[2],t)],d=[(b[0]-a[0])/l,0,(b[2]-a[2])/l];into('flags','soft',()=>{rod(Array.from({length:9},(_,k)=>f(k/8)),.05,M.paint,C.cream,{sides:5});for(let k=0;k<n;k++){const p=f((k+.5)/n);tri([[p[0]-d[0]*.6,p[1],p[2]-d[2]*.6],[p[0]+d[0]*.6,p[1],p[2]+d[2]*.6],[p[0],p[1]-1.35,p[2]]],.05,[C.red,C.must,C.teal,C.cream,C.tape][k%5])}})}
 into('flag_poles','solid',()=>{let was=null;for(const s of [608,622,636,650,961,974]){
  // Beside a mold only on the outside, in one line along the lane: the wood on the other side is there to drive on.
  const wood=molds.some(m=>s>m.a&&s<m.b),P=(wood?[-1]:[-1,1]).map(k=>{const p=point(s,k*HALF),q=line.at(s),x=p.x+sin(q.a)*k*1.2,z=p.z-cos(q.a)*k*1.2;bar([p.x+sin(q.a)*k*.2,p.y-.7,p.z-cos(q.a)*k*.2],[x,p.y-.7,z],.26,.4,M.oak,C.light);return pole([x,p.y,z],wood?7.5:10.5,C.must)});if(!wood)flags(P[0],P[1]);else if(was)flags(was,P[0]);was=wood?P[0]:null}
})
}

// ---- Together
const parts=[];for(const [k,b] of bags){const [name,c]=k.split('|');for(const [mat,list] of b)parts.push({name,class:c,mesh:Object.assign(new T.Mesh(merge(list),mat),{castShadow:c==='solid',receiveShadow:true})})}
return {parts,life}}
