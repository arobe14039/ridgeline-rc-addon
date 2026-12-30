// Draws the dinner table of pizzeria.js: painted boards under a checked cloth, a
// blackboard road with chalk on it, the pizza, the cheese, the grater and all
// that stands around them. The shapes of the small things are in trattoria.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {grain,planks} from './surface.js'
import {bench,dish,ink,slim} from './trattoria.js'
import {cloth,table,tourPath,tourLength,beside,roadHeight,tableHeight,cheese,rollers,piles,grater,pizza,toppings,standing,chairs,gantry,ROAD} from './pizzeria.js'
const {PI,sin,cos,abs,min,max,hypot,floor,round,sqrt,atan2}=Math,V=T.Vector3
const CLOTH={...cloth,tile:8},LIFT=.016,FLOOR=-28
// Lamps hang over the table too: [x, z, radius of their light].
export const dinnerLamps=[[108,-6,27],[112,34,25],[108,76,27],[112,-70,30]]
const candle=standing.find(o=>o[0]==='candle')

// One material for everything built in trattoria.js. `gloss` is in its corners.
export function glazed(mat,lamplit){
 const m=lamplit(grain(mat(0xffffff,{vertexColors:true,roughness:.5}),{scale:3.2,tone:.09,bump:.01,gloss:.14})),before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=(s,gl)=>{
   before.call(m,s,gl)
   s.vertexShader='varying float glossy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglossy=color.a;')
   s.fragmentShader='varying float glossy;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.42-.72*glossy,.12,1.);')
 }
 m.customProgramCacheKey=()=>'glazed'+key
 return m
}
// Loose things of the table, for debris.js: each is one shape.
export function morsels({add,clay}){
 const once=make=>{let g=null;return spec=>{g??=(b=>{make(b);return slim(b.finish({ground:.5,deep:.2,weld:false}))})(bench());add(g.clone(),clay,0,0,0)}}
 const tubeOf=b=>{
   // Rigatoni: open, ridged all round and cut straight.
   const n=48,pos=[],index=[],ring=(r,y,ridge)=>{for(let i=0;i<=n;i++){const a=i/n*2*PI,w=r+(ridge?.035*cos(a*12):0);pos.push(w*cos(a),y,w*sin(a))}},rows=[[.38,-1.2],[.52,-1.22,1],[.55,-1.12,1],[.55,1.12,1],[.52,1.22,1],[.38,1.2],[.38,-1.2]]
   for(const row of rows)ring(...row);for(let k=0;k<rows.length-1;k++)for(let i=0;i<n;i++){const a=k*(n+1)+i,c=a+n+1;index.push(a,c,a+1,a+1,c,c+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();b.put(toCreasedNormals(g,1),ink.pasta,0,0,0,{gloss:.35})
 }
 const olive=once(b=>{b.ball(0x8a9a3a,0,0,0,.52,1.18,1,{gloss:.95,n:[28,20]});b.ball(ink.tomato,0,.56,0,.17,.5,1,{gloss:.8});b.ring(0x6d7c2c,0,.55,0,.2,.05,{gloss:.7,n:8,k:24})})
 const black=once(b=>{b.ball(0x37303f,0,0,0,.52,1.15,1,{gloss:.95,n:[28,20]});b.ring(0x251f2c,0,.54,0,.17,.06,{gloss:.5,n:8,k:24})})
 return {
   rigatoni:once(tubeOf),olive:spec=>(spec.tint?black:olive)(spec),
   cherry:once(b=>{b.ball(ink.tomato,0,0,0,.72,.94,1,{gloss:.95,n:[32,22]});for(let i=0;i<5;i++)b.leaf(ink.leaf,0,.66,0,.42,.1,{ry:i*1.257,rx:-.1,bend:-.3,cup:.4});b.tube(ink.green,[[0,.64,0],[.03,.85,0],[.12,1.0,.03]],.04,{gloss:.3,n:6})})
 }
}

export function setTable({scene,mat,paint,rand,add,shade,lamplit,clay}){
 // ---- Table top: broad boards in worn petrol blue --------------------------------------
 const strokes=paint(512,512,(c,w,h)=>{
   c.fillStyle='#e9e4da';c.fillRect(0,0,w,h)
   for(let i=0;i<900;i++){c.globalAlpha=.05+rand()*.12;c.fillStyle=rand()<.5?'#8fa3ad':'#ffffff';c.fillRect(rand()*w,rand()*h,1+rand()*3,60+rand()*260)}
   // Where the paint has gone thin, the wood looks through.
   for(let i=0;i<34;i++){c.globalAlpha=.16+rand()*.3;c.fillStyle='#d79a5c';const x=rand()*w,y=rand()*h,l=20+rand()*120;c.beginPath();c.ellipse(x,y,1+rand()*3,l,0,0,7);c.fill()}
   c.globalAlpha=1
 })
 const blue=lamplit(planks(grain(mat(0x3f7f8c,{map:strokes,roughness:.5}),{scale:1.1,tone:.05,bump:.003,gloss:.2}),{width:7.15,long:200,tone:.13}))
 // The mega ramp rolls out of this table top, in the same boards.
 scene.userData.tabletop=blue
 const W=table.x1-table.x0,D=table.z1-table.z0,mx=(table.x0+table.x1)/2,mz=(table.z0+table.z1)/2
 const flat=(g,k)=>{const p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<p.count;i++)abs(n.getY(i))>.5?uv.setXY(i,p.getX(i)/k,p.getZ(i)/k):uv.setXY(i,(p.getX(i)+p.getZ(i))/k,p.getY(i)/k);return g}
 add(flat(new RoundedBoxGeometry(W,1.5,D,3,.3),14),blue,mx,-.75,mz)
 // Rail and turned legs. The counter hides the west side.
 {
   const b=bench(),c=0x2d6470
   for(const s of [-1,1])b.box(c,mx,-3.4,mz+s*(D/2-4),W-10,3.8,1.6,.3,{gloss:.4});b.box(c,table.x1-4,-3.4,mz,1.6,3.8,D-10,.3,{gloss:.4})
   for(const x of [table.x0+6,table.x1-5])for(const z of [table.z0+5,table.z1-5])b.turned(c,[[0,FLOOR],[1.5,FLOOR],[1.9,FLOOR+1.2],[1.3,FLOOR+3],[1.7,FLOOR+8],[2.4,-9],[2.0,-7.4],[2.7,-6.6],[2.7,-1.6],[0,-1.6]],x,0,z,{gloss:.4,n:28})
   for(const [x,z,turn] of chairs)b.at(x,0,z,turn,()=>b.list.push(dish('chair').clone().toNonIndexed().rotateY(turn).translate(x,0,z)))
   add(slim(b.finish({deep:0,weld:false})),clay,0,0,0)
 }

 // ---- Cloth -----------------------------------------------------------------------------
 const check=paint(512,512,(c,w,h)=>{
   c.fillStyle='#f3e2c2';c.fillRect(0,0,w,h);const q=w/4
   c.globalAlpha=.62;c.fillStyle='#cf5a3e';for(let i=0;i<4;i+=2){c.fillRect(i*q,0,q,h);c.fillRect(0,i*q,w,q)}
   // The weave: every other thread goes under.
   c.globalAlpha=.1;c.fillStyle='#5a2338';for(let i=0;i<w;i+=4){c.fillRect(i,0,1.5,h);c.fillRect(0,i,w,1.5)}
   c.globalAlpha=.16;c.fillStyle='#fff';for(let i=2;i<w;i+=8){c.fillRect(i,0,1.5,h);c.fillRect(0,i,w,1.5)}
   c.globalAlpha=1
 })
 const cloth=lamplit(grain(mat(0xffffff,{map:check,roughness:.94}),{scale:1.2,tone:.07,bump:.006,gloss:.05,vary:true}))
 {
   // Two free edges, hemmed and never quite straight.
   const wave=t=>.16*sin(t*.5)+.1*sin(t*1.27+1),edge=new T.Shape(),X=table.x1+.02,Z=table.z1+.02
   edge.moveTo(X,Z);edge.lineTo(CLOTH.x0,Z);for(let z=Z-1;z>CLOTH.z0;z-=1)edge.lineTo(CLOTH.x0+wave(z),z);edge.lineTo(CLOTH.x0,CLOTH.z0);for(let x=CLOTH.x0+1;x<X;x+=1)edge.lineTo(x,CLOTH.z0+wave(x+40));edge.lineTo(X,CLOTH.z0)
   const g=new T.ShapeGeometry(edge),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal
   for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i);p.setXYZ(i,x,LIFT,z);uv.setXY(i,x/CLOTH.tile,z/CLOTH.tile);n.setXYZ(i,0,1,0)}
   const index=g.index.array;for(let i=0;i<index.length;i+=3){const t=index[i];index[i]=index[i+1];index[i+1]=t}
   // Seen from above, whichever way the outline ran.
   const a=[0,1,2].map(k=>index[k]),up=(p.getZ(a[1])-p.getZ(a[0]))*(p.getX(a[2])-p.getX(a[0]))-(p.getX(a[1])-p.getX(a[0]))*(p.getZ(a[2])-p.getZ(a[0]));if(up<0)for(let i=0;i<index.length;i+=3){const t=index[i];index[i]=index[i+1];index[i+1]=t}
   add(g,cloth,0,0,0)
   // The rest hangs over the south and east edges, round the corner in one piece.
   const south=table.x1-CLOTH.x0,east=table.z1-CLOTH.z0,total=south+4+east,pos=[],tex=[],tri=[],M=round(total/.55),K=9,deep=12.5
   for(let i=0;i<=M;i++){
     const u=i/M*total,turn=u<south?0:u<south+4?(u-south)/4*PI/2:PI/2,x=u<south?CLOTH.x0+u:table.x1,z=u<south+4?table.z1:table.z1-(u-south-4),nx=sin(turn),nz=cos(turn),fold=sin(u*.62+1.4*sin(u*.11))+.35*sin(u*1.7+.6)
     for(let k=0;k<=K;k++){const t=k/K,out=.1+.5*sin(min(1,t*5)*PI/2)+t*(.9+.8*fold)+(turn&&turn<PI/2?1.6*t:0),y=k?-.35-(t-.02)*(deep+.5*sin(u*.3)):LIFT;pos.push(x+nx*(k?out:0),y,z+nz*(k?out:0));tex.push((x+nx*t*deep)/CLOTH.tile,(z+nz*t*deep)/CLOTH.tile)}
   }
   for(let i=0;i<M;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1;tri.push(a,a+1,b,b,a+1,b+1)}
   const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(pos,3));h.setAttribute('uv',new T.Float32BufferAttribute(tex,2));h.setIndex(tri);h.computeVertexNormals();add(h,cloth,0,0,0)
 }

 // ---- Road: a menu blackboard ------------------------------------------------------------
 const reel=round(tourLength/23),slate=paint(512,1024,(c,w,h)=>{
   const U=o=>(o/ROAD.skirt+1)/2*w,px=w/2/ROAD.skirt
   c.fillStyle='#a8743f';c.fillRect(0,0,w,h);for(let i=0;i<500;i++){c.fillStyle=rand()<.5?'#7c4f2530':'#e0ac6a30';c.fillRect(rand()*w,rand()*h,2,20+rand()*60)}
   const inner=ROAD.half-.72,r0=U(-ROAD.half),r1=U(ROAD.half)
   c.fillStyle='#f1dfba';c.fillRect(r0,0,r1-r0,h)
   for(let i=0;i<10;i++){c.fillStyle='#c8432c';c.fillRect(r0,i*h/10,r1-r0,h/20)}
   c.fillStyle='#e0b06a';c.fillRect(U(-inner-.09),0,U(inner+.09)-U(-inner-.09),h)
   c.fillStyle='#3b4a52';c.fillRect(U(-inner),0,U(inner)-U(-inner),h)
   c.save();c.beginPath();c.rect(U(-inner),0,U(inner)-U(-inner),h);c.clip()
   // Wiped many times: long pale smears, and dark lanes where the wheels go.
   for(let i=0;i<46;i++)for(const s of [-h,0,h]){const x=U((i*.618%1-.5)*2*inner),y=i*.37%1*h,g=c.createLinearGradient(x,y-150,x,y+150);g.addColorStop(0,'#dfe8e400');g.addColorStop(.5,'#dfe8e412');g.addColorStop(1,'#dfe8e400');c.fillStyle=g;c.save();c.translate(0,s);c.fillRect(x-14-i%5*6,y-150,28+i%5*12,300);c.restore()}
   for(const o of [-1.7,1.7]){const g=c.createLinearGradient(U(o-1),0,U(o+1),0);g.addColorStop(0,'#1c262c00');g.addColorStop(.5,'#1c262c66');g.addColorStop(1,'#1c262c00');c.fillStyle=g;c.fillRect(U(o-1),0,2*px,h)}
   for(let i=0;i<9000;i++){c.fillStyle=rand()<.5?'#ffffff10':'#10181c18';c.fillRect(rand()*w,rand()*h,1.5,2+rand()*3)}
   const chalk=(color,width,draw)=>{for(let k=0;k<3;k++){c.strokeStyle=color;c.globalAlpha=.42;c.lineWidth=width*(1-.2*k);c.lineCap='round';c.lineJoin='round';c.setLineDash(k?[13,2,6,1]:[]);c.save();c.translate((k-1)*1.4,(k-1)*1.1);c.beginPath();draw();c.stroke();c.restore()}c.setLineDash([]);c.globalAlpha=1}
   // Drawn with the way up the picture being the way along.
   for(let i=0;i<4;i++)chalk('#f4f1e4',7,()=>{const y=h*(.08+i*.25);c.moveTo(w/2,y);c.lineTo(w/2+1,y+h*.09)})
   chalk('#f6c84a',10,()=>{for(const k of [0,1]){const y=h*(.5+k*.042);c.moveTo(U(-1.3),y+40);c.lineTo(U(0),y);c.lineTo(U(1.3),y+40)}})
   // Doodles at the sides: a slice, a leaf, a star.
   chalk('#e9efe6',4,()=>{const x=U(-3.9),y=h*.2;c.moveTo(x,y);c.lineTo(x+44,y+18);c.lineTo(x+6,y+48);c.closePath();c.moveTo(x+20,y+20);c.arc(x+14,y+22,6,0,7)})
   chalk('#a9d39a',4,()=>{const x=U(3.5),y=h*.73;c.moveTo(x,y);c.quadraticCurveTo(x+30,y+14,x+8,y+56);c.quadraticCurveTo(x-20,y+24,x,y);c.lineTo(x+7,y+66)})
   chalk('#f0a58a',4,()=>{const x=U(3.7),y=h*.32;for(let k=0;k<=5;k++){const a=k*4*PI/5-PI/2;c[k?'lineTo':'moveTo'](x+22*cos(a),y+22*sin(a))}})
   c.restore()
 })
 const board=lamplit(grain(mat(0xffffff,{map:slate,roughness:.74}),{scale:2.6,tone:.09,bump:.008,gloss:.18,vary:true}))
 {
   const across=[-7.8,-7.45,-7,-6.5,-6,-5.3,-4.4,-3.5,-2.6,-1.6,-.6,.6,1.6,2.6,3.5,4.4,5.3,6,6.5,7,7.45,7.8],C=across.length,pos=[],uv=[],index=[],N=tourPath.length
   const near=d=>[...rollers,...piles].some(o=>abs(d-o.at)<6),rows=tourPath.filter(p=>p.i%2===0||near(p.distance)).map(p=>p.i);rows.push(N)
   for(const i of rows){const p=tourPath[i%N],d=i===N?tourLength:p.distance;for(const o of across){const x=p.x-p.dz*o,z=p.z+p.dx*o;pos.push(x,roadHeight(x,z)+LIFT+.014,z);uv.push((o/ROAD.skirt+1)/2,d/tourLength*reel)}}
   for(let j=0;j<rows.length-1;j++)for(let i=0;i<C-1;i++){const a=j*C+i,b=a+C;index.push(a,a+1,b,b,a+1,b+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();add(g,board,0,0,0)
 }
 // The line, in chalk squares, and the banner between two forks.
 const flag=paint(512,64,(c,w,h)=>{c.fillStyle='#f4efdf';c.fillRect(0,0,w,h);c.fillStyle='#2c3338';for(let i=0;i<16;i++)for(let j=0;j<2;j++)if((i+j)%2)c.fillRect(i*32,j*32,32,32);for(let i=0;i<1500;i++){c.fillStyle='#8f9aa030';c.fillRect(rand()*w,rand()*h,3,1)}})
 add(new T.PlaneGeometry(2*(ROAD.half-.8),1.4).rotateX(-PI/2),mat(0xffffff,{map:flag,roughness:.85}),gantry.x,roadHeight(gantry.x,gantry.z)+.05,gantry.z)
 const sign=paint(1024,256,(c,w,h)=>{
   c.fillStyle='#f3e2c2';c.fillRect(0,0,w,h);for(const [x,col] of [[0,'#4f8a3a'],[1,'#f3e2c2'],[2,'#c9402b']]){c.fillStyle=col;c.fillRect(x*34,0,34,h);c.fillRect(w-102+x*34,0,34,h)}
   c.textAlign='center';c.textBaseline='middle';c.font='900 158px B, "Arial Black", sans-serif';c.lineJoin='round';c.strokeStyle='#4a2030';c.lineWidth=20;c.strokeText('PIZZA RUN',w/2,h/2+8,760);c.fillStyle='#e0532f';c.fillText('PIZZA RUN',w/2,h/2+8,760)
   c.globalAlpha=.07;c.fillStyle='#5a2338';for(let i=0;i<w;i+=5)c.fillRect(i,0,1.5,h);for(let i=0;i<h;i+=5)c.fillRect(0,i,w,1.5)
 })
 const signs=mat(0xffffff,{map:sign,roughness:.9}),pennon=new T.Group(),half=gantry.out-1.25
 {
   const face=side=>{const g=new T.PlaneGeometry(2*half,3.6,28,6),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.025+side*.2*cos(p.getY(i)/3.6*PI)**2*sin((p.getX(i)*side+half)*1.1));g.computeVertexNormals();return side>0?g:g.rotateY(PI)}
   for(const s of [1,-1]){const o=new T.Mesh(face(s),signs);o.castShadow=s>0;o.receiveShadow=true;pennon.add(o)}
   pennon.position.set(gantry.x,8.3,gantry.z);scene.add(pennon)
   const b=bench();for(const y of [10.24,6.36])b.tube(ink.reed,[[gantry.x-gantry.out,y,gantry.z],[gantry.x-half*.5,y,gantry.z],[gantry.x+half*.5,y,gantry.z],[gantry.x+gantry.out,y,gantry.z]],.13,{gloss:.1,n:10});add(slim(b.finish({deep:0,weld:false})),clay,0,0,0)
 }

 // ---- Under the road: rolling pins and lasagne --------------------------------------------
 {
   const b=bench()
   for(const [i,o] of rollers.entries()){
     const {x,z,turn}=beside(o.at),wood=[ink.honey,ink.oak][i%2]
     b.at(x,0,z,turn,()=>{
       const line=[[0,-o.body],[o.r-.1,-o.body],[o.r,-o.body+.1],[o.r,o.body-.1],[o.r-.1,o.body],[0,o.body]]
       b.turned(wood,line,0,o.r,0,{rz:PI/2,gloss:.5,n:36,tint:(a,y,c)=>.95+.07*sin(y*.7+atan2(c,a)*4)})
       for(const s of [-1,1]){b.turned(i%2?ink.teal:ink.red,[[.12,o.body-.1],[.14,o.body+.12],[.3,o.body+.3],[.34,o.body+.9],[.27,o.body+1.5],[.33,o.end-.25],[.2,o.end-.03],[0,o.end]],0,o.r,0,{rz:-s*PI/2,gloss:.7,n:24})}
     })
     shade(x,z,5,23,.03)
   }
   for(const o of piles){
     const {x,z,turn}=beside(o.at),n=6,t=o.high/n
     b.at(x,0,z,turn,()=>{for(let k=0;k<n;k++){
       // Sheets with ruffled long edges, and sauce between them.
       const X=o.out-.06*(k%2),Z=o.half,M=70,pos=[],index=[]
       for(let i=0;i<=M;i++)for(const [w,y] of [[-Z,.02],[-Z,t*.8],[-Z+.22,t*.8],[Z-.22,t*.8],[Z,t*.8],[Z,.02]]){const e=abs(w)>Z-.1,u=(i/M*2-1)*X;pos.push(u,k*t+y+(e?.075*sin(u*3.4+k*1.7+(w>0?1:0)):0),w+(e?.05*sin(u*3.4+k+1.5):0))}
       for(let i=0;i<M;i++)for(let j=0;j<5;j++){const a=i*6+j,c=a+6;index.push(a,c,a+1,a+1,c,c+1)}
       for(const i of [0,M])for(let j=1;j<5;j++){const a=i*6;i?index.push(a,a+j+1,a+j):index.push(a,a+j,a+j+1)}
       const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();b.put(toCreasedNormals(g,.8),k%2?ink.pasta:0xf6d98a,0,0,0,{gloss:.4})
       if(k<n-1)b.box(k%2?ink.white:ink.sauce,0,(k+1)*t-.03,0,2*X-.5,.1,2*Z-.1,.04,{gloss:.7})
     }})
     shade(x,z,6,21,.03)
   }
   // ---- Cheese to jump off -----------------------------------------------------------------
   const {x,z,turn}=beside(cheese.at),H=cheese.half,line=cheese.line,top=v=>{const i=max(1,line.findIndex(p=>p[0]>=v)),[a,p]=line[i-1],[c,q]=line[i];return p+(q-p)*(v-a)/(c-a)}
   b.at(x,0,z,turn,()=>{
     const s=new T.Shape();s.moveTo(-.02,0);for(const [v,h] of line)if(h){const k=v<10?-1:1;s.lineTo(v+(k<0?-.5:-.4),k<0?h-.153:h);s.quadraticCurveTo(v,h,v+(k<0?.4:.5),k<0?h:h-.177)}s.lineTo(line.at(-1)[0]+.02,0);s.closePath()
     b.put(toCreasedNormals(new T.ExtrudeGeometry(s,{depth:2*H-.3,bevelEnabled:true,bevelSize:.1,bevelThickness:.15,bevelOffset:-.1,bevelSegments:3,curveSegments:6}).translate(0,0,-H+.15).rotateY(PI/2),.5),ink.cheese,0,.03,0,{gloss:.55,tint:(a,y,c)=>.94+.07*sin(c*.9+a*.5)})
     // Holes: a hollow in shade with a light lower lip.
     const hole=(px,py,pz,r,o)=>{b.put(new T.CircleGeometry(r,26),0xd9992a,px,py,pz,{...o,gloss:.4});b.put(new T.CircleGeometry(r*.8,24).translate(-r*.07,r*.12,.006),0xb5741c,px,py,pz,{...o,gloss:.3})}
     for(let i=0;i<34;i++){
       const side=i%2?1:-1,v=2.2+15*((i*.618)%1),h=top(v),r=.2+.42*((i*.37)%1),y=.3+r+(h-2*r-.55)*((i*.77)%1);if(h<2*r+.7)continue
       hole(side*(H+.012),y,-v,r,{ry:side*PI/2})
     }
     for(let i=0;i<26;i++){const v=1.4+17*((i*.618+.2)%1),u=(((i*.77)%1)*2-1)*(H-1),r=.24+.4*((i*.37)%1),a=top(v-.05),c=top(v+.05),tilt=Math.atan((c-a)/.1);if(line.some(p=>abs(p[0]-v)<r+.45))continue;hole(u,top(v)+.045,-v,r,{rx:-PI/2+tilt})}
     // Blue tape at the lip and on the landing, so it shows from afar.
     for(const [v,w] of [[line[1][0]+.35,.34],[line[2][0]-.35,.34]])b.box(0x2468cc,0,top(v)+.05,-v,2*H-.6,.03,w,.01,{gloss:.3})
   })
   shade(x,z-9.7,15,23,.03)
   add(slim(b.finish({ground:1.2,deep:.22,weld:false})),clay,0,0,0)
 }

 // ---- The pizza ------------------------------------------------------------------------------
 {
   const {x,z,r,board:R,lift,gap}=pizza,b=bench()
   const wood=(a,y,c)=>.93+.09*sin(c*2.6+.6*sin(a*.25))+.05*sin(c*7.1+a*.12)
   const peel=new T.Shape();{const h=pizza.handle,a=Math.asin(h.wide/R);peel.absarc(0,0,R,PI+a,PI-a+2*PI,false);const X=-R-h.long;peel.lineTo(X+1.6,h.wide);peel.quadraticCurveTo(X,h.wide,X,.0);peel.quadraticCurveTo(X,-h.wide,X+1.6,-h.wide);peel.closePath();const eye=new T.Path();eye.absarc(X+2.2,0,.62,0,2*PI,true);peel.holes.push(eye)}
   b.put(toCreasedNormals(new T.ExtrudeGeometry(peel,{depth:lift-.16,bevelEnabled:true,bevelSize:.1,bevelThickness:.08,bevelOffset:-.1,bevelSegments:3,curveSegments:90}).rotateX(PI/2).translate(0,lift-.08,0),.6),ink.oak,x,0,z,{gloss:.35,tint:wood})
   // Dough and cheese follow the height the wheels feel.
   const face=paint(1024,1024,(c,w,h)=>{
     const k=w/2/r;c.translate(w/2,h/2);c.fillStyle='#c98a42';c.fillRect(-w,-h,2*w,2*h)
     const blob=(X,Y,s,color,a=1)=>{c.globalAlpha=a;c.fillStyle=color;c.beginPath();const n=11;for(let i=0;i<=n;i++){const t=i/n*2*PI,q=s*(.8+.3*sin(t*3+X)+.14*sin(t*5+Y));c[i?'lineTo':'moveTo'](X+q*cos(t),Y+q*sin(t))}c.fill();c.globalAlpha=1}
     // Crust, darkest on top, blistered here and there.
     for(const [q,color] of [[r,'#b87432'],[r-.35,'#cf8e42'],[r-.9,'#dba054'],[r-1.55,'#e8b768'],[r-1.8,'#c23b1f']]){c.fillStyle=color;c.beginPath();c.arc(0,0,q*k,0,7);c.fill()}
     for(let i=0;i<90;i++){const a=rand()*7,q=(r-.2-rand()*1.3)*k;blob(q*cos(a),q*sin(a),4+rand()*13,rand()<.6?'#a8602a':'#8a4a22',.35+rand()*.35)}
     const at=(n,far,f)=>{for(let i=0;i<n;i++){const a=rand()*7,q=sqrt(rand())*(r-far)*k;f(q*cos(a),q*sin(a))}}
     at(130,2.3,(X,Y)=>blob(X,Y,34+rand()*36,'#f6cf6b',.95));at(80,2.6,(X,Y)=>blob(X,Y,16+rand()*24,'#fbe39c',.8));at(26,2.8,(X,Y)=>blob(X,Y,14+rand()*22,'#cf4424',.85));at(60,2.4,(X,Y)=>blob(X,Y,5+rand()*12,'#dd9a3c',.6));at(240,2.2,(X,Y)=>{c.fillStyle=rand()<.5?'#4d7a2f':'#7a3a1c';c.globalAlpha=.7;c.fillRect(X,Y,3+rand()*5,2);c.globalAlpha=1})
   })
   const rings=[0,2,4,6,8,9.5,r-1.95,r-1.88,r-1.75,r-1.5,r-1.25,r-.95,r-.65,r-.4,r-.2,r-.08,r],from=gap[1]-2*PI,A=132,pos=[],uv=[],index=[],n=rings.length,yAt=d=>{const c=(d-r+.95)/.95;return lift+pizza.base+(abs(c)<1?.72*sqrt(1-c*c):0)}
   for(let i=0;i<=A;i++){const a=from+(gap[0]-from)*i/A;for(const d of rings){pos.push(x+d*cos(a),yAt(d),z+d*sin(a));uv.push(.5+d*cos(a)/r/2,.5-d*sin(a)/r/2)}pos.push(x+(r-.05)*cos(a),lift,z+(r-.05)*sin(a));uv.push(.5+.99*cos(a)/2,.5-.99*sin(a)/2)}
   for(let i=0;i<A;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,c=a+n+1;index.push(a,c,a+1,a+1,c,c+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
   add(g,lamplit(grain(mat(0xffffff,{map:face,roughness:.55}),{scale:2.2,tone:.1,bump:.02,gloss:.3})),0,0,0)
   // The two cut faces: crumb below, cheese running over the edge.
   for(const [a,s] of [[gap[0],1],[gap[1],-1]]){
     const p=[],t=[];for(let j=0;j<n;j++){p.push(rings[j],yAt(rings[j])-lift,0,rings[j],0,0)}for(let j=0;j<n-1;j++){const q=j*2;s>0?t.push(q,q+1,q+2,q+2,q+1,q+3):t.push(q,q+2,q+1,q+2,q+3,q+1)}
     const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setIndex(t);h.computeVertexNormals();b.put(h,ink.crumb,x,lift,z,{ry:-a,gloss:.1,tint:(u,y)=>y>.26&&u<r-1.8?new T.Color(ink.sauce):.92+.1*sin(u*5)})
     for(const d of [3.1,6.4,9.2])b.ball(ink.cheese,x+d*cos(a)-s*.02*sin(a),lift+.2,z+d*sin(a),.17,1.7,1,{gloss:.6})
   }
   for(const o of toppings){
     const X=x+o.u,Z=z+o.w,y=lift+pizza.base,q=o.high
     if(o.kind==='salami'){b.turned(0xb8371f,[[0,0],[o.r,0],[o.r,q*.7],[o.r-.09,q],[o.r-.22,q*.8],[0,q*.72]],X,y,Z,{ry:o.turn,gloss:.7,n:30,tint:(a,h,c)=>sin(a*9+o.turn)*sin(c*8+a*3)>.72?new T.Color(0xf0c0a0):hypot(a,c)>o.r-.15?.78:1});for(let k=0;k<7;k++){const a=k*2.4+o.turn,d=o.r*.75*sqrt((k+.5)/7);b.put(new T.CircleGeometry(.09+.03*(k%3),10).rotateX(-PI/2),0xf2c9a8,X+d*cos(a),y+q*.8+.012,Z+d*sin(a),{gloss:.6})}}
     else if(o.kind==='olive')b.ring(0x352c40,X,y+.12,Z,o.r-.14,.13,{gloss:.9,n:10,k:24})
     else if(o.kind==='basil')b.leaf(ink.basil,X-.8*sin(o.turn),y+.07,Z-.8*cos(o.turn),1.6,.52,{ry:o.turn,bend:-.05,cup:.16,gloss:.5})
     else{
       const s=new T.Shape();s.moveTo(-.2,-.75);s.lineTo(-.17,-.12);s.bezierCurveTo(-.55,-.3,-.92,-.2,-.82,.12);s.bezierCurveTo(-.7,.78,.7,.78,.82,.12);s.bezierCurveTo(.92,-.2,.55,-.3,.17,-.12);s.lineTo(.2,-.75);s.closePath()
       b.put(toCreasedNormals(new T.ExtrudeGeometry(s,{depth:q-.08,bevelEnabled:true,bevelSize:.035,bevelThickness:.04,bevelSegments:2,curveSegments:10}).rotateX(-PI/2),.6),0xe7d3b0,X,y+.04,Z,{ry:o.turn,gloss:.3,tint:(a,h,c)=>-c>.38?.62:1})
     }
   }
   add(slim(b.finish({ground:.4,deep:.12,weld:false})),clay,0,0,0);shade(x,z,32,32,.03);shade(x-R-4,z,13,6,.03)
 }

 // ---- Box grater: the tunnel -------------------------------------------------------------------
 {
   const L=grater.long,H=grater.high,t=grater.thick,[a,c]=grater.wide,round0=1.1,steel=lamplit(grain(mat(0x9aa6ba,{metalness:.8,roughness:.3}),{scale:2.4,tone:.05,bump:.003,gloss:.2}));steel.userData.plain=new T.Color(0x9ba6b8)
   const parts=[],put=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z));parts.push(g)}
   // Section: up one side, over with round shoulders, down the other; outside and inside.
   const section=(w,k)=>{const p=[],r=round0-k;for(let i=0;i<=1;i++)p.push([-w+k,i*(H-round0)]);for(let i=1;i<=6;i++){const q=i/6*PI/2;p.push([-w+k+r-r*cos(q),H-round0+r*sin(q)])}return [...p,...p.slice().reverse().map(([u,y])=>[-u,y])]}
   const wall=(k,inside)=>{const pos=[],index=[],A=section(a,k),B=section(c,k),n=A.length,S=8;for(let s=0;s<=S;s++)for(let i=0;i<n;i++)pos.push(A[i][0]+(B[i][0]-A[i][0])*s/S,A[i][1],L/2-L*s/S);for(let s=0;s<S;s++)for(let i=0;i<n-1;i++){const p=s*n+i,q=p+n;inside?index.push(p,p+1,q,q,p+1,q+1):index.push(p,q,p+1,p+1,q,q+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();put(g)}
   wall(0,false);wall(t,true)
   // Rolled rims at both ends.
   for(const [w,z] of [[a,L/2],[c,-L/2]]){const p=section(w-t/2,0).map(([u,y])=>new V(u,y,z)),curve=new T.CurvePath();for(let i=1;i<p.length;i++)curve.add(new T.LineCurve3(p[i-1],p[i]));for(let i=1;i<p.length;i++){const l=p[i].distanceTo(p[i-1]);if(l<.01)continue;put(new T.CylinderGeometry(.23,.23,l,12).translate(0,l/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),p[i].clone().sub(p[i-1]).normalize())),p[i-1].x,p[i-1].y,p[i-1].z);if(i<p.length-1)put(new T.SphereGeometry(.23,12,8),p[i].x,p[i].y,p[i].z)}}
   // Teeth: raised eyes in rows, coarse on the roof, fine on the sides.
   const eye=(r,h)=>new T.LatheGeometry([[r*1.35,0],[r*1.05,h*.35],[r*.72,h],[r*.6,h*.8]].map(p=>new T.Vector2(...p)),20),dark=[],hole=r=>new T.CircleGeometry(r*.66,20)
   const roof=[],flank=[]
   for(let j=0;j<7;j++)for(let i=0;i<9;i++)roof.push([(j-3)*1.72+(i%2?.43:-.43),(i-4)*1.85])
   for(let j=0;j<4;j++)for(let i=0;i<13;i++)flank.push([1.5+j*1.35,(i-6)*1.3+(j%2?.33:-.33)])
   const widthAt=z=>a+(c-a)*(L/2-z)/L
   const hollow=mat(0x3a3442,{roughness:.8}),M=(g,x,y,z,rx,rz)=>{g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz,'YXZ')).setPosition(x,y,z));dark.push(g.toNonIndexed())}
   for(const [u,z] of roof){put(eye(.42,.26),u,H,z);M(hole(.42),u,H+.21,z,-PI/2,0)}
   for(const s of [-1,1])for(const [y,z] of flank){const w=widthAt(z);put(eye(.26,.17),s*w,y,z,0,0,-s*PI/2);const g=hole(.26).rotateY(s*PI/2);g.translate(s*(w+.135),y,z);dark.push(g.toNonIndexed())}
   // From inside, the light of the kitchen falls through every eye.
   const beams=[],glint=(r,make)=>{for(const [k,tone] of [[1.25,[.36,.33,.37]],[.92,[1,.83,.55]]]){const g=make(new T.CircleGeometry(r*k,18),k<1?.034:.02),c=new Float32Array(g.attributes.position.count*3);for(let i=0;i<c.length;i++)c[i]=tone[i%3];g.setAttribute('color',new T.BufferAttribute(c,3));beams.push(g)}}
   for(const [u,z] of roof)glint(.3,(g,o)=>g.rotateX(PI/2).translate(u,H-t-o,z))
   for(const s of [-1,1])for(const [y,z] of flank)glint(.2,(g,o)=>g.rotateY(-s*PI/2).translate(s*(widthAt(z)-t-o),y,z))
   add(mergeGeometries(beams).rotateY(grater.turn).translate(grater.x,0,grater.z),new T.MeshBasicMaterial({vertexColors:true}),0,0,0)
   // A bail handle that stands up at the narrow end.
   put(new T.TorusGeometry(4.4,.42,14,40,PI).scale(1,.55,1),0,H+.1,-L/2+1.2);for(const s of [-1,1])put(new T.CylinderGeometry(.62,.62,.7,20),s*4.4,H+.2,-L/2+1.2)
   const body=mergeGeometries(parts).rotateY(grater.turn).translate(grater.x,0,grater.z),holes=mergeGeometries(dark).rotateY(grater.turn).translate(grater.x,0,grater.z)
   for(const g of [body])g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   add(mergeVertices(body,1e-3),steel,0,0,0);add(mergeVertices(holes,1e-3),hollow,0,0,0)
   const b=bench();b.at(grater.x,0,grater.z,grater.turn,()=>b.tube(ink.red,Array.from({length:9},(_,i)=>{const q=PI*(.25+.5*i/8);return [4.4*cos(q),H+.1+2.42*sin(q),-L/2+1.2]}),.62,{gloss:.6,n:16,steps:30}));add(slim(b.finish({deep:0,weld:false})),clay,0,0,0)
   for(const s of [-1,1]){const u=s*(a+c)/2;shade(grater.x-u*grater.dz,grater.z+u*grater.dx,L+3,4,.09)}
 }

 // ---- Everything else ----------------------------------------------------------------------------
 {
   const list=[]
   const one=(id,x,z,turn,k)=>{const g=dish(id).clone();g.applyMatrix4(new T.Matrix4().makeRotationY(turn).scale(new V(k,k,k)).setPosition(x,LIFT,z));list.push(g)}
   for(const [id,x,z,turn,k] of standing){one(id,x,z,turn,k);const w={candle:9,pasta:14,bread:14,mozzarella:10,cook:8.5,tomatoes:9.5,napkin:8,pastasheet:0}[id]??5.4;if(w)shade(x,z,w*k,(id==='bread'?9:id==='napkin'?4.5:w)*k,.03)}
   for(const s of [-1,1]){one('fork',gantry.x+s*gantry.out,gantry.z,0,1);shade(gantry.x+s*gantry.out,gantry.z,5.4,5.4,.03)}
   add(slim(mergeGeometries(list)),clay,0,0,0)
 }

 // Flour where the dough was rolled.
 {
   const dusty=lamplit(grain(mat(0xffffff,{transparent:true,depthWrite:false,roughness:1,map:paint(256,256,(c,w)=>{
     c.clearRect(0,0,w,w);for(let i=0;i<2600;i++){const a=rand()*2*PI,r=w*.48*rand()**.7,s=.6+rand()*2.2;c.globalAlpha=.75*(1-r/w*2)**.8;c.fillStyle='#fffaf0';c.beginPath();c.arc(w/2+r*cos(a),w/2+r*sin(a)*.8,s,0,7);c.fill()}
     c.globalAlpha=1})}),{scale:3,tone:.05,bump:0,gloss:0}))
   for(const [x,z,w,turn] of [[113,-37,22,0],[126,-38,20,1],[104,-57,15,2],[143,-76,16,.6],[96,-75,14,2.4]])add(new T.PlaneGeometry(w,w).rotateX(-PI/2).rotateY(turn),dusty,x,.016,z)
 }

 // ---- What moves -----------------------------------------------------------------------------------
 const time={value:0},[,cx,cz]=candle,TIP=14.55
 const flame=new T.Mesh(new T.LatheGeometry([[0,0],[.2,.08],[.33,.34],[.31,.7],[.18,1.15],[.07,1.55],[0,1.8]].map(p=>new T.Vector2(...p)),20),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time},
   vertexShader:'uniform float time;varying float h,edge;void main(){vec3 p=position;h=p.y/1.8;p.y*=1.+.07*sin(time*9.)+.05*sin(time*23.);p.x+=h*h*(.14*sin(time*5.3)+.06*sin(time*17.));p.z+=h*h*.1*sin(time*6.7+1.);vec4 e=modelViewMatrix*vec4(p,1.);edge=abs(dot(normalize(normalMatrix*normal),normalize(e.xyz)));gl_Position=projectionMatrix*e;}',
   fragmentShader:'varying float h,edge;void main(){vec3 c=mix(vec3(.25,.4,1.),vec3(1.,.62,.18),smoothstep(.0,.22,h));c=mix(c,vec3(1.,.93,.66),smoothstep(.2,.45,h)*(1.-smoothstep(.55,1.,h))*edge);gl_FragColor=vec4(c*1.5,(.35+.65*edge)*(1.-.55*smoothstep(.7,1.,h)));\n#include <colorspace_fragment>\n}'}))
 flame.position.set(cx,TIP,cz);flame.renderOrder=4;scene.add(flame)
 const halo=new T.Sprite(new T.SpriteMaterial({map:paint(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#ffd48a66');g.addColorStop(.35,'#ffae5030');g.addColorStop(1,'#ff902000');c.clearRect(0,0,w,h);c.fillStyle=g;c.fillRect(0,0,w,h)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 halo.position.set(cx,TIP+.8,cz);halo.renderOrder=5;scene.add(halo)
 // The cook throws the dough, spinning, and it comes down wider.
 const [,kx,kz,turn]=standing.find(o=>o[0]==='cook'),b=bench()
 b.turned(ink.crumb,[[0,-.14],[1.5,-.12],[2.1,-.1],[2.32,.02],[2.28,.16],[2.08,.2],[1.9,.12],[0,.06]],0,0,0,{gloss:.15,n:56,tint:(x,y,z)=>.93+.08*sin(atan2(z,x)*5+hypot(x,z)*2)})
 const dough=new T.Mesh(slim(b.finish({deep:0,weld:false})),clay),px=kx+1.22*sin(turn),pz=kz+1.22*cos(turn);dough.castShadow=dough.receiveShadow=true;scene.add(dough)
 return t=>{
   time.value=t%1000
   const f=1+.05*sin(t*9)+.04*sin(t*23);halo.scale.set(7*f,7*f,1)
   const beat=t%2.6/2.6,up=beat<.72?beat/.72:0,held=beat>=.72?(beat-.72)/.28:0,y=9.32+(up?4*2.9*up*(1-up):-.35*sin(held*PI)),wide=.86+.16*(up?up:1-held)
   dough.position.set(px,y,pz);dough.rotation.set(.10*sin(t*5)*(up?1:.2),t*7%(2*PI),0,'YXZ');dough.scale.set(wide,1.1-.25*(up||1-held),wide)
   pennon.rotation.x=.05*sin(t*1.3)+.025*sin(t*2.9)
 }
}
