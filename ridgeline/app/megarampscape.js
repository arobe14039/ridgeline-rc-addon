// Draws the Big Dipper, the Kitchen's mega ramp. The shapes come from rampmodels.js, which is copied from the
// Unreal version and never edited here. It makes about 900000 triangles of them, one mesh per part and material.
// This file takes every shape as it is made, leaves out what nobody sees, and packs the rest for the browser:
//  - one material for all of it (wood, paint, steel, lamps), so that a piece of the ramp is one draw
//  - pieces of about 50 metres, so that what is out of view is not drawn, each with a coarser version for
//    further away (distance.js) that uses the same corners
//  - 24 bytes a corner instead of 44
import {mural} from './roomsurface.js'
import * as T from './node_modules/three/build/three.module.js'
import {build} from './rampmodels.js'
import {plywood} from './homemade.js'
import {coated} from './lanepaint.js'
import {grain} from './surface.js'
import {isLean} from './pictures.js'
const {abs,min,max,sqrt,floor,round,ceil,hypot,sin,cos}=Math
// How far a shape may be off, in metres: up close, the way itself up close, and further away.
const NEAR=.014,TOP=.005,FAR=.08,TOPFAR=.035,MOST=16000,WIDE=48
// The materials that rampmodels.js looks for, by the names they have in the export to Unreal.
const PLY=0,OAK=1,PAINT=2,GLOSS=3,STEEL=4,TAPE=5,MATT=6,LAMP=7,CARD=8,CRUMB=9
const names={M_pic_dbvgde1b4:PLY,M_pic_19mds4mfux:OAK,M_grain_6miimn1hn:PAINT,M_grain_x9670ejkc:GLOSS,M_grain_156atsh14u:STEEL,M_cffffff_1pit8o2v00:TAPE,M_grain_a1znh1mz:MATT,M_shader_waokr0nga:LAMP,M_pic_15mwxsyxa6:CARD,M_grain_1wfkjwh1v8:CRUMB}
const ROUGH=[.62,.5,.42,.36,.36,.5,.95,1,.92,.95]

// ---- One material ---------------------------------------------------------------------
// Attribute `look`: the number of the material. Colors are stored as square roots, which keeps dark ones exact.
const UV=8
function skin(ply,oak){
 const m=grain(new T.MeshStandardMaterial({vertexColors:true,map:ply,roughness:.5}),{scale:1.6,tone:.05,bump:.004,gloss:.2}),before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=(s,gl)=>{
   before.call(m,s,gl)
   s.uniforms.oakMap={value:oak}
   s.vertexShader='attribute float look;varying float vLook;\n'+coated.vertex(s.vertexShader).replace('#include <color_vertex>','#include <color_vertex>\n vColor*=vColor;vLook=look;')
   s.fragmentShader=coated.top+mural+'uniform sampler2D oakMap;varying float vLook;float laneCoat=0.;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    float kind=floor(vLook+.5);
    {vec2 X=dFdx(vMapUv),Y=dFdy(vMapUv);if(kind<.5)${coated.wood}
    // The picture of oak is dark orange itself. Evened out, honey stays honey.
    else if(kind<1.5)diffuseColor.rgb*=textureGrad(oakMap,vMapUv,X,Y).rgb*vec3(1.5,2.2,4.);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix);if(kind>1.5&&kind<2.5&&at.y<2.)diffuseColor.rgb=mural(diffuseColor.rgb,inverseTransformDirection(normalize(vNormal),viewMatrix).xzy,at,max(length(dFdx(at)),length(dFdy(at))));}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=kind<.5?mix(${ROUGH[0]},.42,laneCoat):kind<1.5?.5:kind<2.5?${ROUGH[2]}:kind<4.5?${ROUGH[3]}:kind<5.5?.5:.95;`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    if(abs(kind-${STEEL}.)<.5)metalnessFactor=.85;`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(abs(kind-${LAMP}.)<.5){totalEmissiveRadiance+=diffuseColor.rgb*2.4;diffuseColor.rgb=vec3(0.);}`)
 }
 m.customProgramCacheKey=()=>'dipper'+key
 return m
}

// ---- What a shape is made of ------------------------------------------------------------
// Most of them are nets of squares, a..b along and n across: triangles (a, a+n, a+n+1) and (a, a+n+1, a+1).
function nets(I){
 const out=[];let rest=null,net=null
 for(let i=0;i<I.length;i+=6){
   let a=-1,n=0
   if(i+5<I.length){
     const s=[I[i],I[i+1],I[i+2],I[i+3],I[i+4],I[i+5]],lo=min(...s),hi=max(...s),w=hi-lo-1
     const has=(k,v)=>s[k]===v||s[k+1]===v||s[k+2]===v
     // Cut from corner to corner one way or the other.
     if(w>1&&(has(0,lo)&&has(0,hi)&&has(3,lo)&&has(3,hi)&&(has(0,lo+1)&&has(3,lo+w)||has(3,lo+1)&&has(0,lo+w))||has(0,lo+1)&&has(0,lo+w)&&has(3,lo+1)&&has(3,lo+w)&&(has(0,lo)&&has(3,hi)||has(3,lo)&&has(0,hi)))){a=lo;n=w}
   }
   if(a<0){(rest??=[]).push(...I.slice(i,i+6));net=null;continue}
   // The way round: the first triangle runs a, a+n, a+n+1 or the other way.
   const f=I[i]===a||I[i+1]===a||I[i+2]===a?i:i+3,t=I[f]===a?f:I[f+1]===a?f+1:f+2,at=k=>I[f+(t-f+k)%3],turned=at(1)!==a+n&&at(2)!==a+1
   if(!net||net.n!==n||net.turned!==turned||(a-net.a)%n>net.n-2||a<=net.last||a-net.last>2){
     net={a,n,turned,last:a,quads:0};out.push(net)
   }
   net.last=a;net.quads++
 }
 const good=[]
 for(const g of out){
   const m=g.quads/(g.n-1)
   // Not a whole net after all: as it was.
   if(!Number.isInteger(m)||g.last!==g.a+m*g.n-2){rest??=[];for(let k=0;k<g.quads;k++){const a=g.a+floor(k/(g.n-1))*g.n+k%(g.n-1),b=a+g.n;g.turned?rest.push(a,b+1,b,a,a+1,b+1):rest.push(a,b,b+1,a,b+1,a+1)}continue}
   g.rows=m+1;good.push(g)
 }
 return {good,rest}
}
// Which of the lines 0..count-1 have to stay so that no corner is further off than `tol`.
// spots(i): the corners of line i, as places in P.
// `most`: how many lines apart at the most, as a twisted square bends along its diagonal.
function keep(count,spots,P,tol,must,most=1e9){
 const out=[0];let a=0
 while(a<count-1){
   let b=a+1
   if(!must?.has(b))while(b<count-1&&b-a<most){
     const c=b+1,A=spots(a),C=spots(c);let good=true
     for(let j=0;good&&j<A.length;j++){
       const p=A[j],q=C[j],x=P[p],y=P[p+1],z=P[p+2],u=P[q]-x,v=P[q+1]-y,w=P[q+2]-z,l=u*u+v*v+w*w
       for(let k=a+1;k<c;k++){
         const o=spots(k)[j],e=P[o]-x,f=P[o+1]-y,g=P[o+2]-z,t=l?max(0,min(1,(e*u+f*v+g*w)/l)):0
         if((e-t*u)**2+(f-t*v)**2+(g-t*w)**2>tol*tol){good=false;break}
       }
     }
     if(!good)break
     b=c
     if(must?.has(b))break
   }
   out.push(b);a=b
 }
 return out
}
const lay=(I,net,R,C)=>{for(let i=1;i<R.length;i++)for(let j=1;j<C.length;j++){const a=net.a+R[i-1]*net.n+C[j-1],b=net.a+R[i]*net.n+C[j-1],c=net.a+R[i]*net.n+C[j],d=net.a+R[i-1]*net.n+C[j];net.turned?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}}
const lines=net=>[Array.from({length:net.rows},(_,i)=>Array.from({length:net.n},(_,j)=>(net.a+i*net.n+j)*3)),Array.from({length:net.n},(_,j)=>Array.from({length:net.rows},(_,i)=>(net.a+i*net.n+j)*3))]
const all=n=>Array.from({length:n},(_,i)=>i)

// Reads shapes in the order in which rampmodels.js adds them. Gives each `near` and `far`: lists of triangles.
function reader(){
 let sheet=null
 const hidden=new Map()
 // A timber with planed edges, 28 triangles: the planes go, its four sides grow into the corners.
 function timber(s){
   const {P,I}=s,near=[],far=[],go=(a,b,k)=>{const l=hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2])||1;return [0,1,2].map(c=>P[a+c]+(P[a+c]-P[b+c])/l*k)}
   // Corners of the ends: 32 to 39 and 40 to 47, in the order of the ring.
   const cut=hypot(P[32*3+3]-P[32*3+6],P[32*3+4]-P[32*3+7],P[32*3+5]-P[32*3+8])/Math.SQRT2
   for(let i=0;i<8;i+=2){
     const o=i*12,A=go(o,o+3,cut),B=go(o+3,o,cut),C=go(o+6,o+9,cut),D=go(o+9,o+6,cut)
     P.set(A,o);P.set(B,o+3);P.set(C,o+6);P.set(D,o+9)
     for(let k=0;k<6;k++)far.push(I[i*6+k])
   }
   near.push(...far)
   for(const [e,i] of [[32,48],[40,66]]){
     // Its four corners are those of the sides: 0 and 1 of sides 0 and 4, or 3 and 2.
     const [u,v]=e<40?[0,1]:[3,2]
     for(const [k,o] of [[0,u],[1,v],[2,16+u],[3,16+v]])for(let c=0;c<3;c++)P[(e+k)*3+c]=P[o*3+c]
     // Same way round as the fan it was.
     const turned=I[i+1]>I[i+2];turned?near.push(e,e+2,e+1,e,e+3,e+2):near.push(e,e+1,e+2,e,e+2,e+3)
   }
   s.near=near;s.far=far
 }
 function read(s){
   const {P,I,n,tone}=s
   if(n===48&&I.length===84){sheet=null;return timber(s)}
   // A bolt: only its two heads. The rest is inside the wood.
   if(n===34&&I.length===84){s.near=I.filter((_,k)=>{const v=I[k-k%3];return v>=9&&v<17||v>=26});s.far=[];if(s.near.length!==36)s.near=I;return}
   // The sides of a sheet, three layers of squares round its edge.
   if(sheet&&tone&&n===sheet.loop.length*12){return edges(s)}
   const {good,rest}=nets(I)
   // Its underside: the same corners as the top.
   if(sheet&&tone&&n===sheet.n&&good.length===1&&abs(tone[0]-.8)<.01){
     const inner=l=>l.filter((_,i)=>i!==1&&i!==l.length-2);s.near=[];s.far=[]
     lay(s.near,good[0],inner(sheet.R),inner(sheet.C));lay(s.far,good[0],inner(sheet.R2),inner(sheet.C2));return
   }
   if(!good.length){small(s);return}
   s.near=rest?[...rest]:[];s.far=rest?[...rest]:[]
   if(tone&&good.length===1&&!rest){
     // The top of a sheet. The dark lines along its edges stay.
     const g=good[0],[r,c]=lines(g),q=g.rows,m=g.n,rim=l=>new Set([1,l-2]),cols=t=>keep(m,j=>c[j],P,t,m>4?rim(m):null),rows=t=>keep(q,i=>r[i],P,t,q>4?rim(q):null)
     const R=rows(TOP),C=cols(TOP),R2=rows(TOPFAR),C2=cols(TOPFAR);lay(s.near,g,R,C);lay(s.far,g,R2,C2)
     const loop=[];for(let j=0;j<m;j++)loop.push(j);for(let i=1;i<q;i++)loop.push(i*m+m-1);for(let j=m-2;j>=0;j--)loop.push((q-1)*m+j);for(let i=q-2;i>0;i--)loop.push(i*m)
     const wanted=(R,C)=>new Set([...C.flatMap(j=>[j,(q-1)*m+j]),...R.flatMap(i=>[i*m,i*m+m-1])])
     sheet={n,R,C,R2,C2,loop,stay:wanted(R,C),stay2:wanted(R2,C2),corners:[0,m-1,(q-1)*m+m-1,(q-1)*m]}
     return
   }
   sheet=null
   // Strips that lie side by side lose the same rows, or there would be cracks between them.
   const groups=new Map();for(const g of good){const k=g.n===2?g.rows:-1-groups.size;groups.get(k)?.push(g)??groups.set(k,[g])}
   for(const list of groups.values()){
     const spots=list.map(lines),row=all(list[0].rows).map(i=>spots.flatMap(([r])=>r[i]))
     // Round things keep enough corners to stay round.
     const col=list.length===1?spots[0][1]:null,n=list[0].n
     for(const [out,t] of [[s.near,s.fine??NEAR],[s.far,s.fine?.015:FAR]]){
       const R=keep(row.length,i=>row[i],P,t,null,s.fine?out===s.near?3:6:1e9),C=n>2&&col?keep(n,j=>col[j],P,min(t,n>5?.04:t)):all(n)
       for(const g of list)lay(out,g,R,C)
     }
   }
   small(s,true)
 }
 // Tiny things are not drawn from afar.
 function small(s,known){
   const {P,I}=s;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9
   for(let i=0;i<P.length;i+=3){x0=min(x0,P[i]);x1=max(x1,P[i]);y0=min(y0,P[i+1]);y1=max(y1,P[i+1]);z0=min(z0,P[i+2]);z1=max(z1,P[i+2])}
   s.size=max(x1-x0,y1-y0,z1-z0)
   if(!known)s.near=s.far=I
 }
 function edges(s){
   const {P,I}=s,{loop,stay,stay2,corners}=sheet,N=loop.length;s.near=[];s.far=[];s.sides=[]
   const turned=I[1]>I[2],quad=(out,a,b,c,d)=>turned?out.push(a,c,b,a,d,c):out.push(a,b,c,a,c,d)
   // Edge k runs from loop[k] to loop[k+1]. Four sides, from corner to corner.
   let side=null
   const start=[0,0];for(let k=0;k<N;k++){
     if(corners.includes(loop[k])){const p=k*36;side={from:s.near.length,from2:s.far.length,p};s.sides.push(side);start[0]=start[1]=k}
     const next=loop[(k+1)%N],corner=corners.includes(next)
     if(corner||stay.has(next)){for(let m=0;m<3;m++){const a=start[0]*12+m*4,b=k*12+m*4;quad(s.near,a,b+1,b+2,a+3)}start[0]=k+1}
     if(corner||stay2.has(next)){const a=start[1]*12,b=k*12;quad(s.far,a,b+1,b+10,a+11);start[1]=k+1}
     if(corner){
       side.to=s.near.length;side.to2=s.far.length
       // Where two sheets meet, neither side can be seen.
       const at=[side.p,k*36+3].map(p=>[0,1,2].map(c=>round(P[p+c]*20)).join()).sort().join('|');side.key=at;hidden.set(at,(hidden.get(at)??0)+1)
     }
   }
 }
 // After everything is read.
 function finish(s){
   if(!s.sides)return
   const drop=s.sides.filter(q=>hidden.get(q.key)>1);if(!drop.length)return
   s.near=s.near.filter((_,i)=>!drop.some(q=>i>=q.from&&i<q.to));s.far=s.far.filter((_,i)=>!drop.some(q=>i>=q.from2&&i<q.to2))
 }
 return {read,finish}
}

// ---- Taking the shapes from rampmodels.js ----------------------------------------------------
// Round things with as many corners as their size needs.
const L=(r,a=3)=>round(a+11*sqrt(r))
const shapes={...T,
 LatheGeometry:class extends T.LatheGeometry{constructor(p,n=12,...a){super(p,min(n,L(max(...p.map(q=>q.x)))),...a)}},
 SphereGeometry:class extends T.SphereGeometry{constructor(r,w=32,h=16,...a){const n=min(w,L(r,1));super(r,n,min(h,max(3,ceil(n*.6))),...a)}},
 TorusGeometry:class extends T.TorusGeometry{constructor(r,t,a=12,b=48,...c){super(r,t,min(a,6),min(b,L(r,5)),...c)}},
 CapsuleGeometry:class extends T.CapsuleGeometry{constructor(r,h,a,b){super(r,h,1,min(b,5))}}}
function collect(tops){
 const list=[],scene=new T.Scene(),box=new T.BufferGeometry(),{read,finish}=reader(),own=T.BufferGeometry.prototype.setAttribute
 for(const [name,look] of Object.entries(names)){const m=new T.MeshStandardMaterial();m.name=name;m.userData.look=look;scene.add(new T.Mesh(box,m))}
 // The worktop and the blue table go on into the lane, in their own materials.
 for(const [name,m] of Object.entries(tops)){const t=new T.MeshStandardMaterial();t.name=name;t.userData.real=m;scene.add(new T.Mesh(box,t))}
 // add() of rampmodels.js sets the colors last, when a shape is done. It is read here and leaves its number
 // behind in place of its corners, so that merging the parts costs nothing.
 const one=(g,name,v,n)=>own.call(g,name,new T.BufferAttribute(Float32Array.from(Array.isArray(v)?v:[v]),n))
 T.BufferGeometry.prototype.setAttribute=function(name,a){
   if(name==='tone'&&a)this.userData.tone=a.array
   if(name==='stuff'&&this.userData.shape){this.userData.shape.stuff=a.array[0];return one(this,'stuff',0,1)}
   if(name!=='color'||a.itemSize!==3||!this.index||!this.attributes.position)return own.call(this,name,a)
   const {position,normal,uv}=this.attributes,s=this.userData.shape={P:position.array,N:normal.array,U:uv?.array??null,C:a.array,I:Array.from(this.index.array),n:position.count,tone:this.userData.tone}
   this.attributes={};one(this,'position',[0,0,0],3);one(this,'normal',[0,1,0],3);one(this,'uv',[0,0],2);one(this,'color',list.push(s)-1,1);this.setIndex([0])
   return this
 }
 let made
 try{made=build(shapes,scene,{material:m=>m.name})}finally{T.BufferGeometry.prototype.setAttribute=own}
 const shapesOf=g=>Array.from(g.attributes.color.array,i=>list[i])
 // The worktop that rolls down, the table that rises, and the stripes painted on them: a hair too low, and one is under the other.
 for(const {name,mesh} of made.parts)if(mesh.material.userData.real||/_paint$/.test(name))for(const s of shapesOf(mesh.geometry)){
   s.fine=name.startsWith('home')?.003:.006
   if(name.includes('_stripes'))for(let i=1;i<s.P.length;i+=3)s.P[i]+=.03
   else if(/_paint$/.test(name))for(let i=1;i<s.P.length;i+=3)s.P[i]+=.012
 }
 for(const s of list)read(s)
 for(const s of list)finish(s)
 return {list,made,shapesOf}
}

// ---- Packing ----------------------------------------------------------------------------------
// One mesh out of some shapes. `full`: with pictures over the whole of it, for signs.
function pack(list,material,full){
 let corners=0,count=0,count2=0
 for(const s of list){s.at??=new Int32Array(s.n).fill(-1);s.used=0;for(const i of s.near)if(s.at[i]<0)s.at[i]=s.used++;for(const i of s.far)if(s.at[i]<0)s.at[i]=s.used++;corners+=s.used;count+=s.near.length;count2+=s.far.length}
 const P=new Float32Array(corners*3),N=new Int8Array(corners*4),U=full?new Float32Array(corners*2):new Int16Array(corners*2),C=new Uint8Array(corners*4),A=corners>65535?Uint32Array:Uint16Array,I=new A(count),F=new A(count2)
 let o=0,i=0,f=0
 for(const s of list){
   let u0=0,v0=0
   const wood=s.look<2&&s.U
   if(wood&&!full){u0=v0=1e9;for(let k=0;k<s.n;k++)if(s.at[k]>=0){u0=min(u0,s.U[k*2]);v0=min(v0,s.U[k*2+1])}u0=floor(u0);v0=floor(v0)}
   for(let k=0;k<s.n;k++){
     if(s.at[k]<0)continue
     const v=o+s.at[k]
     for(let c=0;c<3;c++){P[v*3+c]=s.P[k*3+c];N[v*4+c]=round(s.N[k*3+c]*127);C[v*4+c]=round(sqrt(max(0,min(1,s.C[k*3+c])))*255)}
     C[v*4+3]=s.look
     if(full&&s.U){U[v*2]=s.U[k*2];U[v*2+1]=s.U[k*2+1]}
     else if(wood){U[v*2]=round(min(1,(s.U[k*2]-u0)/UV)*32767);U[v*2+1]=round(min(1,(s.U[k*2+1]-v0)/UV)*32767)}
   }
   for(const k of s.near)I[i++]=o+s.at[k]
   for(const k of s.far)F[f++]=o+s.at[k]
   o+=s.used;s.at=null
 }
 const g=new T.BufferGeometry(),colors=new T.InterleavedBuffer(C,4),far=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('uv',new T.BufferAttribute(U,2,!full))
 if(!full){g.setAttribute('color',new T.InterleavedBufferAttribute(colors,3,0,true));g.setAttribute('look',new T.InterleavedBufferAttribute(colors,1,3,false))}
 g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();g.computeBoundingBox()
 if(count2){for(const [name,a] of Object.entries(g.attributes))far.setAttribute(name,a);far.setIndex(new T.BufferAttribute(F,1));far.boundingSphere=g.boundingSphere;far.boundingBox=g.boundingBox;g.userData.coarser=[far]}
 const mesh=new T.Mesh(g,material);mesh.castShadow=!full;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
 // splitLarge() in cull.js cuts what may be left out of view into still smaller pieces. These are cut already, so
 // they only say that they may once the course is loaded, in update().
 mesh.frustumCulled=false
 return mesh
}
// Halves a list of shapes until each piece is small enough.
function cut(list,out=[]){
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let count=0
 for(const s of list){count+=s.near.length/3;for(let c=0;c<3;c++){lo[c]=min(lo[c],s.mid[c]);hi[c]=max(hi[c],s.mid[c])}}
 const size=hi.map((h,c)=>h-lo[c]),axis=size.indexOf(max(...size))
 if(list.length<2||count<=MOST&&(size[axis]<=WIDE*2||count<2500)){out.push(list);return out}
 list.sort((a,b)=>a.mid[axis]-b.mid[axis])
 const middle=(lo[axis]+hi[axis])/2;let half=0,i=0
 while(i<list.length-1&&(count>MOST?half<count/2:list[i].mid[axis]<middle))half+=list[i++].near.length/3
 i=max(1,i);cut(list.slice(0,i),out);cut(list.slice(i),out)
 return out
}

// ---- What moves: the crowd, the pinwheels and the wheel of teacups. Drawn once at the origin, looking toward +x, and
// placed by the list `life` of rampmodels.js. The same moves as RidgeRampLife.cpp in the Unreal version.
const NEARBY=42,CELL=130
function life(made,take,material,group){
 const shapes=new Map(),sets=[],M=new T.Matrix4(),R=new T.Matrix4(),P=new T.Vector3(),Y=new T.Matrix4()
 for(const {name,class:kind,mesh} of made.parts)if(kind==='moving')shapes.set(name,[...shapes.get(name)??[],...take(mesh)])
 const lists=new Map()
 // The people in the stands are the room's own (movers.js).
 for(const l of made.life){if(l.name.startsWith('life_peg')||l.move==='confetti')continue;const [x,,z]=l.at,k=l.name+floor(x/CELL)+','+floor(z/CELL);lists.has(k)?lists.get(k).push(l):lists.set(k,[l])}
 const packed=new Map()
 for(const list of lists.values()){
   const {name}=list[0];if(!shapes.get(name)?.length)continue
   if(!packed.has(name)){const g=pack(shapes.get(name),material).geometry;delete g.userData.coarser;packed.set(name,g)}
   const mesh=new T.InstancedMesh(packed.get(name),material,list.length);mesh.matrixAutoUpdate=false;mesh.castShadow=mesh.receiveShadow=true
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   const box=new T.Box3().setFromPoints(list.map(l=>new T.Vector3(...l.at)));mesh.boundingSphere=box.getBoundingSphere(new T.Sphere());mesh.boundingSphere.radius+=packed.get(name).boundingSphere.radius*1.3+2+max(...list.map(l=>l.radius??0))
   sets.push({mesh,list,joy:new Float32Array(list.length),still:false});group.add(mesh)
 }
 return (time,dt,x,z,y)=>{
   for(const set of sets){
     const {mesh,list,joy}=set,{center:c,radius}=mesh.boundingSphere,cheer=list[0].move==='cheer'
     // A crowd far away stands still.
     if(cheer&&hypot(c.x-x,c.y-y,c.z-z)>radius+NEARBY*3){if(set.still)continue;set.still=true}else set.still=false
     list.forEach((l,i)=>{
       const [X,H,Z,turn]=l.at,phase=l.phase*2*Math.PI;P.set(X,H,Z);M.makeRotationY(turn)
       if(cheer){
         const want=max(0,min(1,1.6*(1-hypot(X-x,H-y,Z-z)/NEARBY)));joy[i]+=(want-joy[i])*min(1,dt*(want>joy[i]?5:1.2))
         const beat=time*(6.2+1.6*l.phase)+phase;P.y+=abs(sin(beat))*joy[i]*(.55+.45*(l.phase*7%1))
         M.multiply(R.makeRotationZ(-.1*joy[i])).multiply(Y.makeRotationX(.035*sin(time*1.3+phase)+.13*joy[i]*sin(beat)))
       }else if(l.move==='ride'){
         const a=phase-time*l.rate;P.add(new T.Vector3(0,sin(a)*l.radius,cos(a)*l.radius).applyMatrix4(M));M.multiply(R.makeRotationX(.05*sin(time*1.1+phase*3)))
       }else if(l.move==='orbit'){
         // A paper dart flies level circles and leans into the turn.
         const a=phase+time*l.rate,way=l.rate<0?1:-1;P.x+=cos(a)*l.radius;P.y+=.9*sin(time*.7+phase*2);P.z+=sin(a)*l.radius
         M.makeRotationY(-a+way*Math.PI/2).multiply(R.makeRotationX(-way*(.38+.08*sin(time*1.9+phase))))
       }else M.multiply(R.makeRotationX(phase+time*l.rate))
       M.scale(new T.Vector3(l.scale,l.scale,l.scale)).setPosition(P);mesh.setMatrixAt(i,M)
     })
     mesh.instanceMatrix.needsUpdate=true
   }
 }
}

// wood: the Kitchen's picture of oak. paint(w,h,draw): its canvas pictures.
// worktop, tabletop: the materials of the counter and of the dinner table.
// Returns {group,update(dt,x,z,y)}.
export function drawMegaRamp({scene,wood,paint,worktop,tabletop}){
 const start=performance.now(),{list,made,shapesOf}=collect({M_pools_vig6fh1t1:worktop,M_pools_u9yt5ikwo:tabletop}),lean=isLean()
 const ply=paint(lean?256:512,lean?512:1024,plywood);ply.repeat.set(UV,UV);ply.updateMatrix()
 const oak=wood,material=skin(ply,oak),group=new T.Group()
 group.name='mega ramp';group.userData.megaRamp=true;group.userData.loose=true
 // Paint lies a hair above the wood. From far away that is less than the depth buffer can tell apart, so it goes first.
 const first=m=>Object.assign(m,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}),coat=first(skin(ply,oak))
 const solid=[],painted=[],others=new Map()
 const take=mesh=>{
   const look=mesh.material.userData.look,found=[]
   for(const s of shapesOf(mesh.geometry)){
     s.look=look??0
     if(look===LAMP&&s.stuff!==5)s.look=PAINT
     if(s.size<(s.n===900?.8:.36)&&s.look!==LAMP)s.far=[]
     if(!s.near.length)continue
     const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<s.P.length;i++){const c=i%3;a[c]=min(a[c],s.P[i]);b[c]=max(b[c],s.P[i])}
     s.mid=a.map((v,c)=>(v+b[c])/2)
     found.push(s)
   }
   return found
 }
 const moves=life(made,take,material,group)
 const still=group.children.length
 for(const {name,mesh,class:kind} of made.parts){
   if(kind==='moving')continue
   const found=take(mesh),m=mesh.material
   if(m.userData.look===undefined)others.get(m)?.push(...found)??others.set(m,found);else (/_paint$/.test(name)?painted:solid).push(...found)
   if(/_paint$/.test(name)&&m.userData.look===undefined&&!m.userData.real)first(m)
 }
 for(const l of cut(solid))group.add(pack(l,material))
 if(painted.length)for(const l of cut(painted)){const o=pack(l,coat);o.castShadow=false;group.add(o)}
 for(const [m,l] of others)if(m.userData.real)for(const c of cut(l))group.add(pack(c,m.userData.real,true));else group.add(pack(l,m,true))
 scene.add(group)
 const stats=group.userData.stats={ms:round(performance.now()-start),pieces:group.children.length,triangles:0,far:0,bytes:0,corners:0}
 for(const {geometry:g} of group.children){const c=g.attributes.position.count;stats.corners+=c;stats.triangles+=g.index.count/3;stats.far+=(g.userData.coarser?.[0].index.count??0)/3;stats.bytes+=c*24+g.index.array.byteLength+(g.userData.coarser?.[0].index.array.byteLength??0)}
 const clock={time:0};let loaded=false
 // Loose paper round the finish, eight kinds: loosepaper.js draws it and lets it fly.
 const papers=Array.from({length:8},(_,k)=>made.life.filter(l=>l.move==='confetti'&&l.name==='life_paper'+k).map(l=>[...l.at,l.scale,l.phase,l.rate]))
 return {group,papers,update(dt,x=0,z=0,y=0){
   if(!loaded){loaded=true;for(const o of group.children.slice(still))o.frustumCulled=true}
   clock.time+=dt;moves(clock.time,dt,x,z,y)
 }}
}
