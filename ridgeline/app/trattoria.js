// What an Italian dinner table carries, built by hand for the Kitchen's table:
// turned, bent and blown shapes in two or three tones each. One unit is 3.5 cm,
// everything stands on y = 0. Shapes only: tools/build-table-solids.mjs cuts the
// solids in pizzasolids.js from them, pizzascape.js draws them.
import {mill,sheetTop,moundRings,moundWave,moundTop,eggs} from './pizzeria.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {loft} from './loft.js'
const {PI,sin,cos,min,max,hypot,abs,floor,ceil}=Math,V=T.Vector3
export const ink={cream:0xf4e6c8,white:0xf6f0e4,red:0xc9402b,deep:0x8f2a1f,tomato:0xd9432a,green:0x5f8f3c,leaf:0x5c9c42,pale:0x86ad52,basil:0x4f9440,straw:0xd9a95c,reed:0xb27f3c,bottle:0x2f5a3c,
 wax:0xf2e2bd,walnut:0x7a4a28,oak:0xc58b4c,honey:0xe0a95f,steel:0xb9bec6,brass:0xd9a441,teal:0x2f7f7a,navy:0x2c4a6e,terracotta:0xc06a3f,clay:0x9c4f2c,crust:0xcf8a3c,toast:0xa8602a,crumb:0xf0d39a,pasta:0xf0c869,noodle:0xdfae49,
 sauce:0xc23a1e,meat:0x7d4326,cheese:0xf3c545,rind:0xd8962c,garlic:0xf1e6d6,lilac:0xb79ab8,oil:0xe0b33a,dark:0x35303c,skin:0xe9b98c,blush:0xdf8f6e}

// ---- Builder: every piece in one color, all pieces in one mesh ------------------------
// `gloss`: 0 matte to 1 glazed. `grain`: how much a piece varies by its own noise.
export function bench(){
 const list=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new V(1,1,1),tone=new T.Color()
 let base=null
 function put(g,color,x=0,y=0,z=0,{rx=0,ry=0,rz=0,gloss=.35,tint}={}){
   g=g.index?g.toNonIndexed():g
   const P=g.attributes.position,n=P.count,c=new Float32Array(n*3),s=new Float32Array(n).fill(gloss)
   tone.set(color);for(let i=0;i<n;i++){const k=tint?tint(P.getX(i),P.getY(i),P.getZ(i)):1;typeof k==='number'?c.set([tone.r*k,tone.g*k,tone.b*k],i*3):k.toArray(c,i*3)}
   g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('gloss',new T.BufferAttribute(s,1));g.deleteAttribute('uv')
   m.compose(new V(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),one);if(base)m.premultiply(base)
   list.push(g.applyMatrix4(m));return g
 }
 const box=(color,x,y,z,w,h,d,r=.1,o)=>put(new RoundedBoxGeometry(w,h,d,2,min(r,w/2.02,h/2.02,d/2.02)),color,x,y,z,o)
 // [radius, height] from the bottom up. `crease`: edges sharper than this stay sharp.
 const turned=(color,points,x=0,y=0,z=0,o={})=>put(toCreasedNormals(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),o.n??48),o.crease??.75),color,x,y,z,o)
 const ball=(color,x,y,z,r,sy=1,sz=1,o={})=>put(new T.SphereGeometry(r,...o.n??(r<.3?[14,10]:r<1?[24,16]:[40,26])).scale(1,sy,sz),color,x,y,z,o)
 const tube=(color,points,r,o={})=>{const closed=!!o.closed;return put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p)),closed),o.steps??points.length*5,r,o.n??10,closed),color,0,0,0,o)}
 const ring=(color,x,y,z,r,t,o={})=>put(new T.TorusGeometry(r,t,o.n??12,o.k??56),color,x,y,z,{rx:PI/2,...o})
 // A bent leaf with a fold along its middle, from the stem outwards along +z.
 const leaf=(color,x,y,z,l,w,{rx=0,ry=0,rz=0,bend=.5,cup=.3,gloss=.45}={})=>{
   const N=7,K=3,pos=[],index=[]
   for(let i=0;i<=N;i++){const t=i/N,b=w*sin(PI*min(1,t*.96+.04))**.75*(1-.25*t);for(let j=-K;j<=K;j++){const u=j/K;pos.push(u*b,abs(u)*b*cup-bend*t*t*l*.6+.04*sin(t*9)*abs(u),t*l)}}
   for(let i=0;i<N;i++)for(let j=0;j<2*K;j++){const a=i*(2*K+1)+j,b=a+2*K+1;index.push(a,b,a+1,a+1,b,b+1)}
   const top=new T.BufferGeometry();top.setAttribute('position',new T.Float32BufferAttribute(pos,3));top.setIndex(index);top.computeVertexNormals()
   const under=top.clone();under.setIndex(index.map((_,i)=>index[i-i%3+2-i%3]));under.computeVertexNormals();under.translate(0,-.02,0)
   const o={rx,ry,rz,gloss,tint:(a,b,c)=>1.02+.42*c/l+.2*(abs(a)<.02*w?1:0)};put(top,color,x,y,z,o);put(under,color,x,y,z,{...o,tint:()=>.95})
 }
 const at=(x,y,z,turn,make,k=1)=>{const old=base;base=new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,turn,0)),new V(k,k,k));if(old)base.premultiply(old);make();base=old}
 // Darker and cooler toward the table and on undersides.
 function finish({ground=1.6,deep=.34,weld=true}={}){
   const g=mergeGeometries(list),P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color
   for(let i=0;i<P.count;i++){
     const low=1-min(1,max(0,P.getY(i))/ground),k=1-deep*low*low-(N.getY(i)<-.4?.24:0)
     C.setXYZ(i,C.getX(i)*k,C.getY(i)*k*(1-.03*low),C.getZ(i)*(k+.06*low))
   }
   return weld?mergeVertices(g,1e-3):g
 }
 return {put,box,turned,ball,tube,ring,leaf,at,list,finish}
}
// For the graphics card: equal corners once, in 28 bytes instead of 40 each. The
// gloss goes along as the fourth part of the color.
export function slim(g){
 const {position:P,normal:N,color:C,gloss:S}=g.attributes,ix=g.index?.array,n=ix?.length??P.count
 const size=1<<Math.ceil(Math.log2(P.count*2)),table=new Int32Array(size).fill(-1),from=new Uint32Array(P.count),keys=new Int32Array(P.count*10),index=new Uint32Array(n),key=new Int32Array(10)
 const p=P.array,q=N.array,c=C.array,s=S.array,seen=new Int32Array(P.count).fill(-1);let used=0
 for(let i=0;i<n;i++){
   const v=ix?ix[i]:i
   if(seen[v]<0){
     let h=17
     for(let k=0;k<3;k++){key[k]=Math.round(p[v*3+k]*1000);key[k+3]=Math.round(q[v*3+k]*120);key[k+6]=Math.round(c[v*3+k]*250)}
     key[9]=Math.round(s[v]*100)
     for(let k=0;k<10;k++)h=Math.imul(h^key[k],0x9E3779B1),h^=h>>>15
     h&=size-1
     search:for(;;h=(h+1)&size-1){
       const o=table[h]
       if(o<0){table[h]=used;from[used]=v;keys.set(key,used*10);seen[v]=used++;break}
       for(let k=0;k<10;k++)if(keys[o*10+k]!==key[k])continue search
       seen[v]=o;break
     }
   }
   index[i]=seen[v]
 }
 const pos=new Float32Array(used*3),nor=new Int16Array(used*4),col=new Uint16Array(used*4),short=v=>Math.round(min(1,max(0,v))*65535)
 for(let i=0;i<used;i++){
   const v=from[i]
   for(let k=0;k<3;k++){pos[i*3+k]=p[v*3+k];nor[i*4+k]=Math.round(min(1,max(-1,q[v*3+k]))*32767);col[i*4+k]=short(c[v*3+k])}
   col[i*4+3]=short(s[v])
 }
 const o=new T.BufferGeometry()
 o.setAttribute('position',new T.BufferAttribute(pos,3));o.setAttribute('normal',new T.BufferAttribute(nor,4,true));o.setAttribute('color',new T.BufferAttribute(col,4,true))
 o.setIndex(new T.BufferAttribute(used<65536?Uint16Array.from(index):index,1));return o
}
// One skin without a seam, for shapes that were pushed out of round.
const skin=g=>{g.deleteAttribute('uv');g.deleteAttribute('normal');const h=mergeVertices(g,1e-3);h.computeVertexNormals();return h}
const around=(n,f)=>{for(let i=0;i<n;i++)f(i*2*PI/n,i)}

// ---- Models -------------------------------------------------------------------------------
export const dishes={
 // A whole cheese with a slice taken out, and the slice beside it.
 wheel({put,ring,tube}){
   const wedge=(from,to,R,H,x=0,z=0)=>{
     const n=max(8,ceil((to-from)*14)),rim=[[0,0],[R-.35,0],[R-.08,.12],[R,.5],[R,H-.5],[R-.08,H-.12],[R-.35,H],[0,H]],pos=[],index=[]
     for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;for(const [r,y] of rim)pos.push(r*cos(a),y,r*sin(a))}
     for(let i=0;i<n;i++)for(let k=1;k<rim.length-2;k++){const a=i*rim.length+k,b=a+rim.length;index.push(a,a+1,b,b,a+1,b+1)}
     const skinOf=new T.BufferGeometry();skinOf.setAttribute('position',new T.Float32BufferAttribute(pos,3));skinOf.setIndex(index);skinOf.computeVertexNormals()
     put(skinOf,ink.rind,x,0,z,{gloss:.55,tint:(u,y,w)=>.93+.08*sin(Math.atan2(w,u)*9+y*2)*sin(y*4)})
     // Top, bottom and the two cuts.
     const N=32,fan=(y,up)=>{const v=[0,y,0],f=[];for(let i=0;i<=N;i++){const a=from+(to-from)*i/N;v.push((R-.34)*cos(a),y,(R-.34)*sin(a))}for(let i=1;i<=N;i++)up?f.push(0,i+1,i):f.push(0,i,i+1);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals();put(g,ink.rind,x,0,z,{gloss:.55})}
     fan(H,true);fan(0,false)
     for(const [a,s] of [[from,1],[to,-1]]){
       const v=[],f=[],c=cos(a),d=sin(a);rim.forEach(([r,y])=>v.push(r*c,y,r*d));for(let k=1;k<rim.length-1;k++)s>0?f.push(0,k+1,k):f.push(0,k,k+1)
       const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals();put(g,ink.cheese,x,0,z,{gloss:.4})
       // Eyes in the cut.
       for(const [u,h,q] of [[.2,.3,.3],[.36,.68,.46],[.5,.26,.36],[.62,.74,.3],[.72,.42,.5],[.87,.68,.24],[.86,.2,.22],[.24,.76,.22]]){
         const e=min(q,R*.07)
         for(const [k,color,o] of [[1,0xf9dd84,.012],[.82,0xc88a24,.02]]){const disc=new T.CircleGeometry(e*k,22);disc.rotateY(s>0?-a+PI:-a);put(disc,color,x+u*R*c+s*o*d,h*H-(1-k)*e*.3,z+u*R*d-s*o*c,{gloss:.3})}
       }
     }
   }
   wedge(.5,2*PI-.32,6.6,4.6);wedge(-.22,.36,6.4,4.6,3.1,.25)
   for(const r of [2.2,4.4])ring(ink.red,0,4.6,0,r,.05,{gloss:.4,n:6,k:64})
 },
 // Steaming pasta, drained.
 colander({turned,ring,tube,ball,put}){
   turned(ink.teal,[[0,.55],[2.1,.55],[2.3,.4],[2.35,0],[2.7,0],[2.7,.6],[3.6,1.5],[4.6,3.1],[5.05,4.8],[5.2,5.7],[5.55,5.8],[5.55,6.05],[5.0,6.05],[4.8,5]],0,0,0,{gloss:.9,n:72})
   for(let j=0;j<4;j++){const y=1.75+j*.95,r=[3.8,4.4,4.8,5.02][j];around(26,a=>{const b=a+(j%2)*PI/26;const g=new T.CircleGeometry(.17,12).rotateX([.62,.5,.32,.2][j]).rotateY(PI/2-b);put(g,ink.dark,(r+.05)*cos(b),y,(r+.05)*sin(b),{gloss:.1})})}
   for(const s of [-1,1])tube(ink.teal,[[s*5.3,5.7,-1.2],[s*6.5,5.95,-1],[s*6.9,6,0],[s*6.5,5.95,1],[s*5.3,5.7,1.2]],.24,{gloss:.9,n:12})
   ball(ink.noodle,0,4.9,0,4.7,.34,1,{gloss:.5})
   for(let i=0;i<46;i++){const a=i*2.4,r=.5+3.1*Math.sqrt((i+.5)/46),h=6.35-r*r*.055,l=.7+.3*(i%3);tube([ink.pasta,ink.noodle,0xf6d683][i%3],[[r*cos(a)-l*sin(a+i),h-.25,r*sin(a)+l*cos(a+i)],[r*cos(a)*.96,h+.22+.12*(i%4),r*sin(a)*.96],[r*cos(a)+l*sin(a+i*1.3),h-.2,r*sin(a)-l*cos(a+i*1.3)]],.17,{gloss:.6,n:8,steps:12})}
 },
 // The hand mill that rolls dough into sheets.
 pastamaker({box,turned,tube,put,ball}){
   for(const s of [-1,1]){box(ink.red,s*4.2,2.8,0,.7,5.6,3.4,.35,{gloss:.85});box(ink.steel,s*4.2,.2,0,1.3,.4,4.6,.15,{gloss:.95});ball(ink.brass,s*4.58,4,0,.34,1,.6,{gloss:.95});ball(ink.brass,s*4.58,1.6,0,.34,1,.6,{gloss:.95})}
   box(ink.steel,0,.95,0,7.8,1.1,2.6,.15,{gloss:.95})
   for(const z of [-.72,.72])put(new T.CylinderGeometry(.66,.66,7.8,40),ink.steel,0,4,z,{rz:PI/2,gloss:.98})
   put(new T.CylinderGeometry(.34,.34,7.8,20),ink.steel,0,2.2,-1.6,{rz:PI/2,gloss:.98})
   tube(ink.steel,[[4.6,4,0],[5.7,4,0],[6,4,.4],[6,2.6,2.4],[6,2.2,3]],.22,{gloss:.95,n:12});put(new T.CapsuleGeometry(.5,1.5,8,20),ink.walnut,6.9,2.1,3.05,{rz:PI/2,gloss:.6})
   // Racks that carry the sheet on both sides.
   for(const w of [-8.2,-4.4,4.4,8.2]){
     const y=sheetTop(w)-mill.thick-.2;put(new T.CylinderGeometry(.17,.17,8.3,16),ink.reed,0,y,w,{rz:PI/2,gloss:.35})
     for(const s of [-1,1]){turned(ink.walnut,[[0,0],[.55,0],[.55,.12],[.24,.3],[.2,y-.1],[.26,y+.1],[.16,y+.26],[0,y+.3]],s*3.95,0,w,{gloss:.5,n:18})}
   }
 },
 // The sheet of dough that runs over it, down to the table on both sides.
 pastasheet({put}){
   const M=72,K=12,pos=[],index=[]
   for(let i=0;i<=M;i++){const w=(i/M*2-1)*mill.long;for(let k=0;k<=K;k++){const u=k/K*2-1;pos.push(u*(mill.half+.09*sin(i*.8+u*2)),sheetTop(w)+.02*sin(i*.9)*abs(u)**3,w+(i%M?0:.1*sin(k*1.9)))}}
   for(let i=0;i<M;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1;index.push(a,b,a+1,a+1,b,b+1)}
   const last=M*(K+1),rim=[...Array(K+1).keys(),...Array.from({length:M},(_,i)=>(i+1)*(K+1)+K),...Array.from({length:K},(_,k)=>last+K-1-k),...Array.from({length:M-1},(_,i)=>(M-1-i)*(K+1))]
   for(const f of [0,1]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos.map((v,i)=>i%3===1?v-f*mill.thick:v),3));g.setIndex(f?index.map((_,i)=>index[i-i%3+2-i%3]):index);g.computeVertexNormals();put(g,ink.pasta,0,0,0,{gloss:.3,tint:(x,y,z)=>.97+.05*sin(z*1.7+x)*sin(x*1.3)-(abs(x)>mill.half-.3?.08:0)})}
   // Its cut edge.
   const edge=[],tri=[];rim.forEach(k=>{const [x,y,z]=pos.slice(k*3,k*3+3);edge.push(x,y,z,x,y-mill.thick,z)});const n=rim.length;for(let i=0;i<n;i++){const a=i*2,b=(i+1)%n*2;tri.push(a,b,a+1,b,b+1,a+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(edge,3));g.setIndex(tri);g.computeVertexNormals();put(g,ink.noodle,0,0,0,{gloss:.2})
 },
 // A well of flour with an egg in it.
 flour({put,ball,ring}){
   const g=new T.LatheGeometry(moundRings.map(r=>new T.Vector2(r,0)).reverse(),96),p=g.attributes.position
   for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),r=hypot(x,z),w=moundWave(a,r);p.setXYZ(i,x*w,moundTop(a,r),z*w)}
   put(skin(g),ink.white,0,0,0,{gloss:.02});eggs.forEach(([x,y,z,r,flat],i)=>ball(i?0xf4a02a:0xfbf6e4,x,y,z,r,flat,1,{gloss:i?1:.95}))
 },
 // Rolls through crust, stands on its wheel's guard.
 cutter({turned,put,tube,box}){
   put(new T.CylinderGeometry(3,3,.16,72),ink.steel,0,3.02,0,{rz:PI/2,gloss:.98});put(new T.CylinderGeometry(2.55,2.55,.2,72),0xd5dae0,0,3.02,0,{rz:PI/2,gloss:.9});put(new T.CylinderGeometry(.5,.5,.9,28),ink.brass,0,3.02,0,{rz:PI/2,gloss:.95})
   for(const s of [-1,1])tube(ink.steel,[[s*.42,3.02,0],[s*.5,3.7,1.5],[s*.4,4.0,2.9],[0,3.95,3.7]],.2,{gloss:.95,n:12})
   tube(ink.red,[[0,3.9,3.6],[0,3.5,5.2],[0,2.5,7.2],[0,1.3,9.2],[0,.75,10.4]],.62,{gloss:.8,n:20,steps:40});put(new T.SphereGeometry(.7,24,16),ink.red,0,.74,10.5,{gloss:.8});put(new T.CylinderGeometry(.68,.68,.35,24),ink.brass,0,3.8,3.95,{rx:PI/2+.25,gloss:.95})
 },
 // Grapes on their stalk.
 grapes({ball,tube,leaf}){
   let k=0;for(const [y,rows] of [[.62,[[0,1],[1.2,6],[2.35,12]]],[1.5,[[.62,3],[1.75,9]]],[2.35,[[0,1],[1.15,6]]],[3.05,[[.5,3]]]])for(const [r,n] of rows)for(let i=0;i<n;i++){const a=i*2*PI/n+y;ball([0x6b3a6e,0x7d4580,0x5b2f62][k++%3],r*cos(a)*1.15,y+.05*(k%3),r*sin(a),.66,1.06,1,{gloss:.85,n:[18,12]})}
   tube(ink.walnut,[[0,3,0],[.1,3.9,0],[.9,4.5,.2],[1.7,4.6,.5]],.14,{gloss:.2,n:10});leaf(ink.leaf,.3,3.8,0,2.4,1.1,{ry:2.4,bend:.5,cup:.25});leaf(ink.pale,.2,3.7,0,2,.95,{ry:-.6,bend:.6,cup:.25})
 },
 // A wine bottle in its straw, turned into a candlestick many dinners ago.
 candle({turned,ring,ball,put,tube}){
   turned(ink.straw,[[0,0],[2.7,0],[3,.25],[3.05,.6]],0,0,0,{gloss:.1})
   const body=[[3.0,.5],[3.5,1.4],[3.75,2.5],[3.7,3.6],[3.35,4.7],[2.7,5.7],[2.0,6.5]]
   const radius=y=>{for(let i=1;i<body.length;i++)if(y<=body[i][1]){const [a,p]=body[i-1],[b,q]=body[i],t=(y-p)/(q-p);return a+(b-a)*t}return 2}
   // Plaited: every round goes over and under twenty stakes.
   for(let k=0;k<17;k++){
     const y=.5+k*.36,r=radius(y),g=new T.TorusGeometry(r,.2,6,64).rotateX(PI/2),p=g.attributes.position
     for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),w=1+.028*cos(a*20+k*PI);p.setX(i,x*w);p.setZ(i,z*w)}
     put(skin(g),k%4===3?ink.reed:ink.straw,0,y,0,{gloss:.12,tint:(x,_,z)=>.9+.12*cos(Math.atan2(z,x)*20+k*PI)})
   }
   ring(ink.red,0,4.75,0,3.42,.13,{gloss:.2});ring(ink.reed,0,6.6,0,1.98,.24,{gloss:.1})
   for(const s of [-1,1])tube(ink.reed,[[s*3.5,3.4,0],[s*4.35,4.6,0],[s*3.9,6.3,0],[s*2.2,7,0],[s*1.5,7.1,0]],.17,{gloss:.1})
   turned(ink.bottle,[[2.0,6.3],[1.75,7],[1.3,7.8],[1.02,8.7],[.95,10.4],[1.12,10.5],[1.14,11],[.9,11.05],[0,11.05]],0,0,0,{gloss:.95})
   turned(ink.wax,[[0,10.9],[.78,10.9],[.8,14.1],[.66,14.42],[.45,14.3],[0,14.22]],0,0,0,{gloss:.5,n:32})
   // Runs of wax over the neck, each with a drop at its end.
   around(9,(a,i)=>{const l=1.6+1.5*abs(sin(i*2.3)),r=.98,top=11.3;tube(i%3?ink.wax:0xe9d3a4,[[.72*cos(a),13.6-i%3*.5,.72*sin(a)],[.86*cos(a),12,.86*sin(a)],[1.12*cos(a),top-.3,1.12*sin(a)],[r*1.16*cos(a),top-l,r*1.16*sin(a)]],.17,{gloss:.5,n:8});ball(i%3?ink.wax:0xe9d3a4,r*1.17*cos(a),top-l,r*1.17*sin(a),.25,1.35,1,{gloss:.5})})
   tube(ink.dark,[[0,14.2,0],[.03,14.5,0],[.08,14.75,.03]],.055,{gloss:0,n:6})
 },
 // The cook: a peg doll who has been throwing the same dough for years.
 cook({turned,ball,tube,box,put}){
   turned(ink.oak,[[0,0],[2.9,0],[3.05,.15],[3.05,.55],[2.9,.7],[0,.7]],0,0,0,{gloss:.3})
   turned(ink.dark,[[0,.7],[1.65,.7],[1.75,.9],[1.72,2],[0,2]],0,0,0,{gloss:.3})
   turned(ink.white,[[1.85,1.75],[1.98,1.9],[1.95,2.9],[1.72,4.3],[1.35,5.3],[.85,5.7],[0,5.8]],0,0,0,{gloss:.3})
   // Apron, buttons and a neckerchief.
   turned(ink.red,[[1.9,1.72],[2.06,1.8],[2.02,2.9],[1.88,3.7],[1.84,3.7]],0,0,0,{gloss:.15,n:48});turned(ink.deep,[[1.9,3.62],[2.0,3.7],[1.98,3.95],[1.84,4.0]],0,0,0,{gloss:.15})
   for(const s of [-1,1])for(let i=0;i<2;i++)ball(ink.brass,s*.42,4.35+i*.55,1.62-i*.2,.12,1,.6,{gloss:.8})
   turned(ink.green,[[.8,5.45],[1.12,5.5],[1.14,5.75],[.85,5.95]],0,0,0,{gloss:.15,n:32});for(const s of [-1,1])ball(ink.green,s*.24,5.45,1.05,.22,1.5,.5,{rz:s*.5,gloss:.15})
   ball(ink.skin,0,6.95,0,1.34,.98,.97,{gloss:.35})
   for(const s of [-1,1]){ball(ink.dark,s*.45,7.18,1.2,.11,1.35,.6,{gloss:.9});ball(ink.blush,s*.78,6.72,1.0,.24,.8,.35,{gloss:.3});ball(ink.skin,s*1.33,6.95,0,.27,1.15,.7,{gloss:.3})
     tube(ink.dark,[[s*.05,6.62,1.42],[s*.36,6.5,1.42],[s*.72,6.62,1.24],[s*.98,6.9,1.08]],.13,{gloss:.2,n:8});ball(ink.dark,s*.52,7.5,1.2,.2,.32,.4,{rz:s*-.2,gloss:.2})}
   ball(ink.blush,0,6.86,1.38,.2,.95,.9,{gloss:.35})
   turned(ink.white,[[1.2,7.7],[1.27,7.75],[1.24,8.55],[1.14,8.6]],0,0,-.05,{gloss:.1,n:40});around(7,(a,i)=>ball(ink.white,.72*cos(a),9.0,.72*sin(a)-.05,.72,1.02,1,{gloss:.08,n:[20,14]}));ball(ink.white,0,9.45,-.05,.9,.8,1,{gloss:.08})
   // Arms up, for the dough.
   for(const s of [-1,1]){tube(ink.white,[[s*1.1,5.0,.1],[s*2.0,5.5,.5],[s*2.25,6.9,.9],[s*1.95,8.4,1.2]],.42,{gloss:.12,n:14});ball(ink.white,s*1.93,8.5,1.2,.47,.45,1,{gloss:.12});ball(ink.skin,s*1.9,8.92,1.22,.4,1.05,.85,{gloss:.35})}
   box(ink.brass,0,.45,3.02,2.2,.34,.1,.04,{gloss:.8})
 },
 // A deep plate of spaghetti with the fork still standing in it.
 pasta({turned,ball,tube,put,ring,leaf}){
   turned(ink.cream,[[0,0],[2.6,0],[2.75,.12],[2.8,.3],[4.6,.9],[5.6,1.55],[5.75,1.7],[5.6,1.82],[4.4,1.35],[3.6,1.0],[0,.8]],0,0,0,{gloss:.8,n:72});ring(ink.teal,0,1.71,0,5.52,.075,{gloss:.7,k:72});ring(ink.teal,0,1.5,0,4.86,.06,{gloss:.7,k:72})
   for(let i=0;i<46;i++){
     const a=i*2.399,h=i/46,r=(3.5-1.9*h)*(.75+.25*sin(i*1.7)),pts=[]
     for(let k=0;k<9;k++){const b=a+k*.62*(i%2?1:-1),w=1+.13*sin(k*2.1+i);pts.push([r*w*cos(b)+.5*sin(i*3.1),1.25+h*2.0+.22*sin(k*1.9+i*2.7)-.05*r,r*w*sin(b)+.5*cos(i*1.9)])}
     tube(i%3?ink.pasta:ink.noodle,pts,.155,{gloss:.55,n:6,steps:28})
   }
   ball(ink.pasta,0,1.2,0,3.3,.62,1,{gloss:.4});ball(ink.sauce,.1,2.72,0,1.95,.42,.92,{gloss:.75,n:[36,18]});around(6,(a,i)=>ball(ink.sauce,1.75*cos(a+.3),2.45,1.65*sin(a+.3),.62+.1*sin(i*3),.5,.9,{gloss:.75}))
   for(const [x,z,r,y] of [[.95,.7,.95,3.6],[-1.05,.55,.9,3.5],[.05,-1.05,.98,3.62]])ball(ink.meat,x,y,z,r,.95,1,{gloss:.45,tint:(a,b,c)=>.9+.22*sin(a*7+b*3)*sin(c*6+1)*sin(b*8)})
   leaf(ink.basil,.1,4.35,.1,1.5,.55,{ry:.7,rx:-.15});leaf(ink.basil,0,4.32,0,1.25,.5,{ry:3.3,rx:-.2})
   // The fork leans a little; the last mouthful is wound round it.
   const lean={rz:-.16,rx:.05};turned(ink.steel,[[0,2.2],[.12,2.2],[.2,3.2],[.17,6],[.24,8.6],[.36,10.4],[.3,11.3],[0,11.5]],2.3,.4,-1.4,{...lean,gloss:.95,n:20});for(let k=0;k<7;k++)ring(k%2?ink.noodle:ink.pasta,2.72+k*.03,3.3+k*.24,-1.36,.62-.05*k,.15,{rx:PI/2+.25*sin(k*2),gloss:.55,n:7,k:24})
 },
 basil({turned,leaf,tube,ball}){
   turned(ink.terracotta,[[0,0],[1.5,0],[1.6,.1],[2.15,2.7],[2.45,2.72],[2.5,2.85],[2.52,3.6],[2.42,3.72],[2.2,3.72],[2.12,3.2],[0,3.15]],0,0,0,{gloss:.15});turned(0x4a3022,[[0,3.3],[2.1,3.25]].reverse(),0,0,0,{gloss:0})
   let n=0;around(8,(a,i)=>{
     const r=1.1+.55*(i%2),h=5.6+1.4*sin(i*2.1),x=r*cos(a),z=r*sin(a);tube(ink.pale,[[x*.3,3.2,z*.3],[x*.7,4.6,z*.7],[x,h,z]],.085,{gloss:.3,n:6})
     for(let k=0;k<4;k++){const y=4.2+(h-4.2)*k/3,f=.7+.3*k/3;for(const s of [0,PI]){n++;leaf([ink.basil,ink.leaf,ink.green][n%3],x*f,y,z*f,1.75-.22*k,.62-.06*k,{ry:-a+s+k*1.57,rx:-.25-.12*k,bend:.75})}}
     leaf(ink.pale,x,h,z,.9,.34,{ry:-a+.4,rx:-.8});leaf(ink.pale,x,h,z,.85,.32,{ry:-a+3.4,rx:-.8})
   })
 },
 tomatoes({ball,leaf,tube,put}){
   const spots=[[-2.1,.2,1.85],[1.35,-1.45,1.7],[1.6,1.95,1.6],[-1.6,-3.1,1.4]]
   for(const [i,[x,z,r]] of spots.entries()){
     const g=new T.SphereGeometry(r,44,28),p=g.attributes.position
     for(let k=0;k<p.count;k++){const a=Math.atan2(p.getZ(k),p.getX(k)),y=p.getY(k)/r,w=1+.028*cos(a*6+i)*(1-y*y);p.setXYZ(k,p.getX(k)*w,p.getY(k)*.86-(y>.6?(y-.6)*.45*r:0),p.getZ(k)*w)}
     put(skin(g),i===3?0xe56a2c:ink.tomato,x,r*.84,z,{gloss:.9,ry:i*1.3})
     around(6,a=>leaf(ink.leaf,x,r*1.5,z,r*.72,r*.15,{ry:a+i,rx:-.06,bend:-.35,cup:.5}));tube(ink.green,[[x,r*1.42,z],[x*.93,r*1.42+.5,z*.93],[x*.6,2.9+.2*i,z*.6]],.11,{gloss:.3,n:8})
   }
   tube(ink.green,[[-2.4,3.05,-2.6],[-1.2,2.95,-.4],[.7,3.1,.3],[1.7,3.3,1.6],[2.2,3.9,2.2]],.17,{gloss:.3,n:10})
 },
 mozzarella({turned,ball,leaf,ring}){
   turned(ink.navy,[[0,0],[2.3,0],[2.45,.15],[2.6,.4],[3.5,1.1],[3.95,1.7],[3.98,1.85],[3.82,1.88],[3.2,1.25],[2.4,.75],[0,.62]],0,0,0,{gloss:.85,n:60});ring(ink.cream,0,1.86,0,3.9,.07,{gloss:.7,k:60})
   for(const [x,z,r] of [[-1.15,-.55,1.35],[1.2,-.6,1.3],[0,1.25,1.3]])ball(ink.white,x,.72+r*.82,z,r,.86,1,{gloss:.65});ball(ink.white,.05,2.95,-.1,1.2,.86,1,{gloss:.65})
   leaf(ink.basil,.2,3.95,-.1,1.7,.6,{ry:.5,rx:-.05,bend:.8});leaf(ink.leaf,-.1,3.93,-.1,1.5,.55,{ry:2.9,rx:-.05,bend:.8})
 },
 cruet({turned,tube,ball,ring}){
   turned(ink.oil,[[0,0],[1.75,0],[1.95,.2],[2.0,2.4],[1.8,3.6],[1.05,4.8],[.62,5.6],[.58,6.9]],0,0,0,{gloss:1});turned(ink.brass,[[.58,6.7],[.78,6.75],[.8,7.15],[.55,7.3],[0,7.3]],0,0,0,{gloss:.9,n:32})
   tube(ink.steel,[[0,7.2,0],[0,7.9,0],[.5,8.5,0],[1.35,8.75,0]],.16,{gloss:.95,n:12});tube(ink.brass,[[-.55,6.5,0],[-2.0,6.3,0],[-2.5,4.6,0],[-1.9,2.6,0]],.2,{gloss:.85,n:12})
   turned(ink.cream,[[2.02,.9],[2.05,.92],[2.05,2.3],[2.02,2.32]],0,0,0,{gloss:.15});ring(ink.green,0,1.0,0,2.03,.06,{gloss:.3});ring(ink.green,0,2.22,0,2.03,.06,{gloss:.3});for(const s of [-.32,.32])ball(ink.green,s,1.62,2.02,.3,1.25,.25,{rz:s,gloss:.4});tube(ink.basil,[[-.5,1.3,1.98],[0,1.95,2.06],[.5,2.0,1.98]],.045,{gloss:.3,n:6})
 },
 mill({turned,ball,ring}){
   turned(ink.walnut,[[0,0],[2.05,0],[2.2,.12],[2.22,.75],[1.95,1.05],[1.62,1.35],[1.5,2.2],[1.25,3.6],[1.18,4.8],[1.42,5.9],[1.72,6.7],[1.75,7.15],[1.55,7.5],[0,7.5]],0,0,0,{gloss:.6,tint:(x,y,z)=>.95+.09*sin(Math.atan2(z,x)*5+y*.5)*sin(y*1.3+x)})
   turned(ink.steel,[[1.5,7.45],[1.56,7.5],[1.56,7.75],[1.5,7.8]],0,0,0,{gloss:.95});turned(ink.walnut,[[1.48,7.78],[1.85,8.05],[2.02,8.9],[1.8,9.9],[1.2,10.75],[.6,11.05],[0,11.1]],0,0,0,{gloss:.6,tint:(x,y,z)=>.95+.09*sin(Math.atan2(z,x)*4+y)})
   for(const y of [1.0,6.9])ring(ink.oak,0,y,0,y<2?1.98:1.78,.09,{gloss:.6});turned(ink.brass,[[0,11],[.45,11.02],[.42,11.2],[.3,11.35],[.55,11.7],[.45,12.05],[0,12.2]],0,0,0,{gloss:.95,n:28})
 },
 salt({turned,ball}){
   turned(ink.cream,[[0,0],[1.45,0],[1.6,.15],[1.62,1.2],[1.35,2.6],[1.05,3.5],[1.0,3.75]],0,0,0,{gloss:.8});turned(ink.red,[[1.63,.55],[1.66,.6],[1.66,.95],[1.62,1.0]],0,0,0,{gloss:.7});turned(ink.steel,[[1.02,3.65],[1.15,3.72],[1.16,4.2],[.95,4.6],[.5,4.85],[0,4.92]],0,0,0,{gloss:.95});ball(ink.dark,0,4.9,0,.09,.5,1,{gloss:.1});around(6,a=>ball(ink.dark,.45*cos(a),4.84,.45*sin(a),.085,.5,1,{gloss:.1}))
 },
 parmesan({turned,ring,ball}){
   turned(ink.pasta,[[0,0],[1.5,0],[1.6,.12],[1.7,2.9],[0,2.9]],0,0,0,{gloss:.6,tint:(x,y,z)=>.95+.1*sin(x*9)*sin(y*8)*sin(z*9)});for(let i=0;i<3;i++)ring(ink.white,0,.5+i*.95,0,1.62+i*.03,.09,{gloss:.95});turned(ink.steel,[[1.72,2.75],[1.82,2.8],[1.8,3.5],[1.6,4.0],[1.0,4.35],[0,4.5]],0,0,0,{gloss:.95});around(9,a=>ball(ink.dark,.8*cos(a),4.38,.8*sin(a),.1,.5,1,{gloss:.1}));around(4,a=>ball(ink.dark,.32*cos(a),4.47,.32*sin(a),.1,.5,1,{gloss:.1}))
 },
 garlic({put,tube,ball}){
   const g=new T.LatheGeometry([[0,.1],[.7,0],[1.25,.35],[1.42,.95],[1.2,1.55],[.6,2.0],[.26,2.4],[.2,2.9]].map(p=>new T.Vector2(...p)),60),p=g.attributes.position
   for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),w=1+.085*abs(cos(a*4.5))-.05;p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*w)}
   put(skin(g),ink.garlic,0,0,0,{gloss:.35,tint:(x,y,z)=>new T.Color(ink.garlic).lerp(new T.Color(ink.lilac),.38*max(0,sin(Math.atan2(z,x)*18))*(y<2?1:.2))});tube(ink.crumb,[[0,2.8,0],[.06,3.2,.02],[.2,3.6,.08]],.17,{gloss:.1,n:10});ball(ink.crumb,.22,3.62,.09,.18,.6,1,{gloss:.1})
 },
 // A folded cloth fan in a wooden ring.
 napkin({put,ring,turned}){
   const N=14,pos=[],index=[],R=4.6
   for(let i=0;i<=N*4;i++){const t=i/(N*4),a=PI*(.06+.88*t),f=(abs((i%4)-2)-1)*.42;for(let k=0;k<=5;k++){const r=.35+(R-.35)*k/5;pos.push(-cos(a)*r,1.0+sin(a)*r,f*(.3+.7*k/5))}}
   for(let i=0;i<N*4;i++)for(let k=0;k<5;k++){const a=i*6+k,b=a+6;index.push(a,b,a+1,a+1,b,b+1)}
   for(const side of [1,-1]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos.map((v,i)=>i%3===2?v+side*.035:v),3));g.setIndex(side>0?index.map((_,i)=>index[i-i%3+2-i%3]):index);g.computeVertexNormals();put(g,ink.red,0,0,0,{gloss:.08,tint:(x,y,z)=>hypot(x,y-1)>R-.62?new T.Color(ink.cream):.9+.5*z})}
   ring(ink.oak,0,1.0,0,.82,.3,{rx:0,ry:PI/2,gloss:.4,k:36});turned(ink.oak,[[0,0],[1.3,0],[1.35,.1],[1.3,.3],[.8,.4],[0,.4]],0,0,0,{gloss:.4})
 },
 bread({put,tube,ball,box}){
   // An oval basket: rounds of willow over and under its stakes.
   const X=5.6,Z=3.1
   for(let k=0;k<8;k++){const y=.22+k*.33,w=.86+.016*k;tube(k%3===2?ink.reed:ink.straw,Array.from({length:44},(_,i)=>{const a=i/44*2*PI,o=1+.022*cos(i*PI/2*2+k*PI);return [X*w*o*cos(a),y,Z*w*o*sin(a)]}),.2,{closed:true,steps:96,n:6,gloss:.12})}
   around(22,a=>tube(ink.reed,[[X*.84*cos(a),.05,Z*.84*sin(a)],[X*.93*cos(a),1.4,Z*.93*sin(a)],[X*.98*cos(a),2.75,Z*.98*sin(a)]],.13,{gloss:.12,n:7,steps:6}));tube(ink.reed,Array.from({length:32},(_,i)=>{const a=i/32*2*PI;return [X*.985*cos(a),2.85+.04*sin(i*4),Z*.985*sin(a)]}),.3,{closed:true,steps:96,n:9,gloss:.12})
   put(new T.CylinderGeometry(1,1,.3,48).scale(X*.85,1,Z*.85),ink.reed,0,.2,0,{gloss:.1})
   // Cloth under the bread, its corners over the rim.
   ball(ink.cream,0,1.5,0,1,1.35,1,{gloss:.05,n:[40,20]});const lining=new T.SphereGeometry(1,48,14).scale(X*.92,1.2,Z*.9);put(lining,ink.cream,0,1.85,0,{gloss:.05,tint:(x,y,z)=>(floor(x*1.3+99)+floor(z*1.3+99))%2?1:.88})
   for(const [x,z,ry,l,r,c] of [[-1.6,-.9,.28,4.3,1.02,ink.crust],[1.7,-.4,-.2,4.0,1.0,ink.toast],[.1,1.05,.06,4.5,.98,ink.crust],[.3,-.1,.5,3.7,.95,0xd99a4c]].map((o,i)=>[...o,i])){
     const up=(z<0?3:2.9)+(l<4?1.25:0)
     const g=loft([[-l,-.25,0,.12,.1],[-l*.86,0,0,r*.62,r*.55],[-l*.4,.1,0,r,r*.84],[l*.4,.1,0,r,r*.84],[l*.86,0,0,r*.62,r*.55],[l,-.25,0,.12,.1]],{n:26,rings:6});put(g,c,x*.45,up,z,{ry,gloss:.3,tint:(a,b)=>.86+.24*max(0,b/r)})
     for(let k=-2;k<=2;k++)tube(ink.crumb,[[-.55,0,-.42],[0,.2,0],[.55,0,.42]].map(([a,b,d])=>{const u=k*l*.3+a,c0=cos(ry),s0=sin(ry);return [x*.45+u*c0+d*s0,up+r*.8+b*.6,z-u*s0+d*c0]}),.11,{gloss:.15,n:7})
   }
 },
 // One of the two forks that hold the banner, stuck in a round loaf.
 fork({turned,box,ball,tube,put}){
   put(new T.SphereGeometry(1.7,40,24).scale(1,.72,1),ink.crust,0,.28,0,{gloss:.3,tint:(x,y,z)=>.8+.3*max(0,y)});for(const r of [0,PI/2])tube(ink.crumb,[[-1.0,1.28,0],[0,1.5,0],[1.0,1.28,0]].map(([x,y])=>[x*cos(r),y,x*sin(r)]),.12,{gloss:.1,n:8})
   turned(ink.steel,[[0,1],[.36,1.2],[.42,2],[.3,4],[.24,6.4],[.3,7.4]],0,0,0,{gloss:.95,n:24})
   const head=new T.Shape();head.moveTo(-.3,0);head.quadraticCurveTo(-.95,.35,-.98,1.2);for(let i=0;i<4;i++){const x=-.98+i*.55;head.lineTo(x,3.5);head.quadraticCurveTo(x+.155,3.8,x+.31,3.5);if(i<3){head.lineTo(x+.31,1.65);head.quadraticCurveTo(x+.43,1.42,x+.55,1.65)}}head.lineTo(.98,1.2);head.quadraticCurveTo(.95,.35,.3,0)
   put(toCreasedNormals(new T.ExtrudeGeometry(head,{depth:.12,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:8}).translate(0,0,-.06),.6),ink.steel,0,7.2,0,{gloss:.95})
 },
 // Drawn up to the table. The seat is out of sight under the top.
 chair({box,tube,turned}){
   for(const s of [-1,1]){tube(ink.teal,[[s*9,-28,1.5],[s*9,-10,.6],[s*9.1,2,0],[s*9.3,20,-2.2]],1.05,{gloss:.3,n:14,steps:26});turned(ink.brass,[[0,0],[1.1,0],[1.35,.7],[.9,1.7],[0,2]],s*9.3,19.8,-2.2,{gloss:.8,n:24})}
   for(const [y,h] of [[4,2.4],[10,2.6],[16.2,3.6]]){const z=-2.1*(y/20)**1.3,n=14;tube(ink.teal,Array.from({length:n},(_,i)=>{const t=i/(n-1)*2-1;return [t*9.1,y+(h>3?.7*(1-t*t):0),z-1.1*(1-t*t)]}),h*.32,{gloss:.3,n:12,steps:28})}
   box(ink.oak,0,-11,9.5,19.5,1.4,18,.6,{gloss:.2})
 }
}
const made=new Map()
export function dish(id){
 if(!made.has(id)){const b=bench();dishes[id](b);made.set(id,b.finish(id==='chair'?{deep:0}:{}))}
 return made.get(id)
}
