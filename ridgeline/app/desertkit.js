// What stands on the sand of Red Rock Pass, built by hand: boulders, quiver
// trees, fallen wood and the gear of the camp. Every shape has its longest side
// 1 and stands on y = 0. The solid shapes are cut from these by
// tools/build-desert-solids.mjs, so run that after changing one.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries,mergeVertices,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {loft} from './loft.js'
import {soft} from './toybox.js'
const {PI,sin,cos,min,max,abs,hypot,floor,sqrt}=Math
export const dice=seed=>()=>(seed=seed*16807%2147483647)/2147483647
const pair=f=>{f(-1);f(1)}

// ---- One picture for all of it. Colours are in the corners of the shapes ------------
export const SIZE=512
// Finishes: [place, roughness, metalness]. Drawings: [x, y, width, height], neutral.
export const finish={matte:[0,.94,0],satin:[1,.52,0],gloss:[2,.22,0],metal:[3,.34,.85]}
const drawn={bark:[0,64,256,256],wood:[256,64,256,128],ring:[256,192,128,128],dial:[384,192,128,128],
 cans:[0,320,256,96],power:[256,320,256,64],drum:[0,416,128,64],fuel:[128,416,128,64],bars:[256,384,128,128],scuff:[384,384,128,128]}
let shared=null
export function kitMaterial(){
 if(shared)return shared
 const make=draw=>{const c=document.createElement('canvas');c.width=c.height=SIZE;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=4;return t}
 const rand=dice(77),on=(c,id,f)=>{const [x,y,w,h]=drawn[id];c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);f(w,h);c.restore()}
 const word=(c,text,x,y,size,color,wide)=>{c.fillStyle=color;c.font=`900 ${size}px "Arial Black",Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,wide)}
 const map=make(c=>{
   c.fillStyle='#fff';c.fillRect(0,0,SIZE,SIZE)
   // Bark: across goes along the trunk, down goes round it. Long plates with soft edges.
   on(c,'bark',(w,h)=>{
     c.fillStyle='#e9e4dc';c.fillRect(0,0,w,h)
     for(let i=0;i<70;i++){const y=rand()*h,x=rand()*w,l=30+rand()*80;for(const d of [-w,0,w]){c.fillStyle=rand()<.5?'#fffaf0':'#cfc3b4';c.globalAlpha=.7;c.beginPath();c.ellipse(x+d,y,l/2,3+rand()*5,0,0,7);c.fill()}}
     c.globalAlpha=1;c.strokeStyle='#9a8570';c.lineCap='round'
     for(let i=0;i<34;i++){const y=rand()*h,x=rand()*w,l=26+rand()*70;c.lineWidth=1.5+rand()*2;for(const d of [-w,0,w]){c.beginPath();c.moveTo(x+d,y);c.bezierCurveTo(x+d+l*.3,y+6*(rand()-.5),x+d+l*.7,y+6*(rand()-.5),x+d+l,y);c.stroke()}}
   })
   on(c,'wood',(w,h)=>{
     c.fillStyle='#f4ece0';c.fillRect(0,0,w,h);c.lineWidth=2
     for(let i=0;i<15;i++){const y=(i+.5)*h/15+rand()*4;c.strokeStyle=i%3?'#d8c4a8':'#c2a581';c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+7*(rand()-.5),w*.7,y+7*(rand()-.5),w,y);c.stroke()}
     for(const [x,y] of [[w*.3,h*.36],[w*.78,h*.7]]){c.strokeStyle='#b08c62';for(let r=2;r<11;r+=3.5){c.beginPath();c.ellipse(x,y,r*1.9,r,0,0,7);c.stroke()}}
   })
   on(c,'ring',(w,h)=>{c.fillStyle='#ecd2a4';c.fillRect(0,0,w,h);c.strokeStyle='#b98a55';for(let r=6;r<64;r+=7){c.lineWidth=1.5+rand()*1.5;c.beginPath();c.ellipse(w/2+3,h/2-2,r,r*.95,.3,0,7);c.stroke()}c.strokeStyle='#8f6238';c.lineWidth=3;for(const a of [.4,2.6,4.4]){c.beginPath();c.moveTo(w/2+8*cos(a),h/2+8*sin(a));c.lineTo(w/2+50*cos(a+.06),h/2+50*sin(a+.06));c.stroke()}})
   on(c,'dial',(w,h)=>{c.fillStyle='#f6f1e4';c.fillRect(0,0,w,h);c.strokeStyle='#2a2a30';for(let i=0;i<=10;i++){const a=PI*.75+i*PI*.15;c.lineWidth=i%5?3:6;c.beginPath();c.moveTo(w/2+44*cos(a),h/2+44*sin(a));c.lineTo(w/2+55*cos(a),h/2+55*sin(a));c.stroke()}c.strokeStyle='#d2402c';c.lineWidth=6;c.beginPath();c.moveTo(w/2,h/2);c.lineTo(w/2+36,h/2-26);c.stroke();c.fillStyle='#2a2a30';c.beginPath();c.arc(w/2,h/2,8,0,7);c.fill();word(c,'BAR',w/2,h*.8,16,'#2a2a30')})
   // Labels with made-up names.
   on(c,'cans',(w,h)=>{c.fillStyle='#c8452e';c.fillRect(0,0,w,h);c.fillStyle='#f4e4bd';c.fillRect(0,h*.2,w,h*.6);c.fillStyle='#e6a233';c.fillRect(0,h*.2,w,5);c.fillRect(0,h*.8-5,w,5);for(const x of [w*.25,w*.75])word(c,'BEANS',x,h*.45,26,'#8a2c1c',w*.42),word(c,'MESA KITCHEN',x,h*.68,11,'#5a3a22',w*.42)})
   on(c,'power',(w,h)=>{c.fillStyle='#23262c';c.fillRect(0,0,w,h);word(c,'RIDGE POWER',w*.5,h*.4,27,'#f4b13a',w*.92);word(c,'4.8 KW   CAMP SERIES',w*.5,h*.76,13,'#f2ead8',w*.9)})
   on(c,'drum',(w,h)=>{c.fillStyle='#f3e6c8';c.fillRect(0,0,w,h);c.strokeStyle='#2c3138';c.lineWidth=4;c.strokeRect(4,4,w-8,h-8);word(c,'WATER',w/2,h*.4,27,'#2c3138',w*.8);word(c,'CAMP 1',w/2,h*.74,14,'#c8452e')})
   on(c,'fuel',(w,h)=>{c.fillStyle='#f3e6c8';c.fillRect(0,0,w,h);c.fillStyle='#d2552c';c.fillRect(0,0,w*.26,h);word(c,'20 L',w*.63,h*.5,30,'#2c3138',w*.6)})
   on(c,'bars',(w,h)=>{c.fillStyle='#e8b23a';c.fillRect(0,0,w,h);c.fillStyle='#24262b';for(let i=-2;i<6;i++){c.beginPath();c.moveTo(i*32,h);c.lineTo(i*32+16,h);c.lineTo(i*32+16+h,0);c.lineTo(i*32+h,0);c.fill()}})
   on(c,'scuff',(w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<14;i++){c.fillStyle=i%2?'#e3ded6':'#f3efe8';c.beginPath();c.ellipse(rand()*w,rand()*h,8+rand()*22,4+rand()*10,rand()*3,0,7);c.fill()}})
 })
 map.colorSpace=T.SRGBColorSpace
 const rough=make(c=>{c.fillStyle='rgb(0,226,0)';c.fillRect(0,0,SIZE,SIZE);for(const [i,r,m] of Object.values(finish)){c.fillStyle=`rgb(0,${r*255|0},${m*255|0})`;c.fillRect(i*64,0,64,64)}for(const id of ['cans','drum','fuel','power','dial'])on(c,id,(w,h)=>{c.fillStyle='rgb(0,120,0)';c.fillRect(0,0,w,h)})})
 shared=new T.MeshStandardMaterial({map,roughnessMap:rough,metalnessMap:rough,roughness:1,metalness:1,vertexColors:true})
 map.addEventListener('dispose',()=>{shared=null})
 return shared
}

// ---- The kit ------------------------------------------------------------------------------
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),ONE=new T.Vector3(1,1,1),tone=new T.Color(),up=new T.Vector3(0,1,0)
<<<<<<< HEAD
export function kit(){
=======
// `places`: where the drawings lie, for a kit with a picture of its own (gardenkit.js).
// `grain`: how much of the wood's picture lies across a board.
export function kit(places=drawn,grain=.25){
>>>>>>> origin/main
 const list=[]
 // look: a finish or a drawing. A drawing spans the uv of the shape, `times` over.
 function add(g,color,look='matte',at=[0,0,0],turn=[0,0,0],dark){
   g=g.index?g.toNonIndexed():g;g.applyMatrix4(M.compose(P.set(...at),Q.setFromEuler(E.set(...turn,'YXZ')),ONE))
   const n=g.attributes.position.count,uv=g.attributes.uv??new T.BufferAttribute(new Float32Array(n*2),2),f=finish[look],c=new Float32Array(n*3)
   if(f)for(let i=0;i<n;i++)uv.setXY(i,(f[0]*64+32)/SIZE,32/SIZE)
   else{const [x,y,w,h]=places[look];for(let i=0;i<n;i++)uv.setXY(i,(x+1.5+min(1,max(0,uv.getX(i)))*(w-3))/SIZE,(y+1.5+(1-min(1,max(0,uv.getY(i))))*(h-3))/SIZE)}
   g.setAttribute('uv',uv);tone.set(color)
   for(let i=0;i<n;i++){const k=dark?dark(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i)):1;c[i*3]=tone.r*k;c[i*3+1]=tone.g*k;c[i*3+2]=tone.b*k}
   g.setAttribute('color',new T.BufferAttribute(c,3))
   for(const name of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(name))g.deleteAttribute(name)
   list.push(g);return g
 }
 const box=(color,look,at,[w,h,d],r=.02,turn)=>add(soft(w,h,d,min(r,w/2.2,h/2.2,d/2.2)),color,look,at,turn)
 // A board with its grain along the longest side.
 const board=(color,at,[w,h,d],turn,r=.02)=>{
   const g=soft(w,h,d,min(r,w/2.2,h/2.2,d/2.2)),p=g.attributes.position,uv=g.attributes.uv,long=[w,h,d].indexOf(max(w,h,d)),a=['getX','getY','getZ'],[u,v]=[0,1,2].filter(k=>k!==long),size=[w,h,d],shift=abs(sin(at[0]*7.1+at[1]*3.3+at[2]*5.7))*.5
   for(let i=0;i<p.count;i++)uv.setXY(i,p[a[long]](i)/size[long]+.5,shift+(p[a[u]](i)+p[a[v]](i))/max(size[u],size[v],size[long]*.45)*grain+.25)
   return add(g,color,'wood',at,turn)
 }
 const turned=(color,look,points,at,n=20,turn)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),color,look,at,turn)
 const rod=(color,look,a,b,r,n=10)=>{
   const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),long=d.length(),g=new T.CylinderGeometry(r,r,long,n);g.translate(0,long/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()))
   return add(g,color,look,a)
 }
 // A round bar through points, with smooth bends.
 const pipe=(color,look,points,r,{closed=false,steps=points.length*5,n=8,tension=.5}={})=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed,'catmullrom',tension),steps,r,n,closed),color,look)
 // size: makes the longest side 1. low: how dark it gets at the ground.
 function done({shade=.62,to=.35}={}){
   const g=mergeGeometries(list);g.computeBoundingBox();const {min:a,max:b}=g.boundingBox,k=1/max(b.x-a.x,b.y-a.y,b.z-a.z)
   g.translate(-(a.x+b.x)/2,-a.y,-(a.z+b.z)/2).scale(k,k,k)
   const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color
   for(let i=0;i<p.count;i++){const v=min(1,shade+(1-shade)*p.getY(i)/to)*(n.getY(i)<-.5?.62:1);c.setXYZ(i,c.getX(i)*v,c.getY(i)*v,c.getZ(i)*v)}
   return mergeVertices(g,1e-4)
 }
 return {list,add,box,board,turned,rod,pipe,done}
}
export const label=(k,id,at,w,h,turn)=>k.add(new T.PlaneGeometry(w,h),0xffffff,id,at,turn)

// ---- Rock: a ball cut by flat sides, worn round, with ledges ------------------------------
// size: [x, y, z]. cuts: how many sides. ledge: how far its beds stand out.
const hash=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-floor(s)}
function wavy(x,y,z){
 const i=floor(x),j=floor(y),k=floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k),mix=(a,b,t)=>a+(b-a)*t
 const h=(a,b,c)=>hash(i+a,j+b,k+c)
 return mix(mix(mix(h(0,0,0),h(1,0,0),u),mix(h(0,1,0),h(1,1,0),u),v),mix(mix(h(0,0,1),h(1,0,1),u),mix(h(0,1,1),h(1,1,1),u),v),w)
}
export function rock(seed,size,{cuts=9,detail=12,ledge=.05,worn=9,flat=.62}={}){
 const rand=dice(seed),g=mergeVertices((()=>{const o=new T.IcosahedronGeometry(1,detail);o.deleteAttribute('uv');o.deleteAttribute('normal');return o})()),p=g.attributes.position,v=new T.Vector3()
 const sides=Array.from({length:cuts},(_,i)=>{const a=i*2.4+rand()*.9,y=-.25+rand()*.95,h=sqrt(max(0,1-y*y));return [cos(a)*h,y,sin(a)*h,.66+rand()*.26]});sides.push([.06,1,.04,flat],[0,-1,0,.7])
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).normalize()
   // The nearest side counts most, which rounds the edges between them.
   let sum=0;for(const [x,y,z,d] of sides){const c=v.x*x+v.y*y+v.z*z;if(c>.05)sum+=(c/d)**worn}
   let r=min(1.25,(sum+.35)**(-1/worn))
   r*=.95+.1*wavy(v.x*2.1+seed,v.y*2.1,v.z*2.1)
   const y=v.y*r,bed=y*5.2+wavy(v.x*1.4,seed,v.z*1.4)*1.3,part=bed-floor(bed),step=part<.72?1:1-sin((part-.72)/.28*PI)
   r*=1-ledge*(1-step)*(1-abs(v.y))*1.6
   p.setXYZ(i,v.x*r,v.y*r,v.z*r)
 }
 g.computeBoundingBox();const {min:a,max:b}=g.boundingBox
 g.translate(-(a.x+b.x)/2,-a.y,-(a.z+b.z)/2).scale(size[0]/(b.x-a.x),size[1]/(b.y-a.y),size[2]/(b.z-a.z));g.computeVertexNormals()
 return g
}
function rocks(list){
 const g=mergeGeometries(list.map(([seed,size,[x,y,z],turn=0,o])=>rock(seed,size,o).rotateY(turn).translate(x,y,z))),n=g.attributes.position.count,c=new Float32Array(n*3)
 // For sandstone(): how red the sand on it is, how light, and that it is no road.
 for(let i=0;i<n;i++){c[i*3]=.7;c[i*3+1]=min(1.02,.62+g.attributes.position.getY(i)*2.2)}
 g.setAttribute('color',new T.BufferAttribute(c,3));return g
}

// ---- Plants and wood ---------------------------------------------------------------------------
const BARK=0xc58f5e,PALE=0xe2b780,DEAD=0xb98d66
function limb(k,color,stations,n=12,rings=4){k.add(loft(stations,{n,rings,side:[.31,0,.95]}),color,'bark')}
// A thick pointed leaf that leaves along `a` and rises by `lift`, bent by `bow`.
function leaf(k,color,at,a,lift,long,wide,bow,rows=4){
 const pos=[],index=[],uv=[],c=cos(a),s=sin(a);let x=0,y=0,e=lift
 for(let i=0;i<=rows;i++){
   const t=i/rows,w=wide*(t<.25?.72+t*1.1:1)*(1-t)**.62+.0006,thick=w*.42
   for(const [u,v] of [[-w,0],[0,-thick],[w,0],[0,thick*.55-w*.12]]){const X=x-v*sin(e),Y=y+v*cos(e);pos.push(at[0]+c*X-s*u,at[1]+Y,at[2]+s*X+c*u);uv.push(0,0)}
   x+=cos(e)*long/rows;y+=sin(e)*long/rows;e-=bow/rows
 }
 for(let i=0;i<rows;i++)for(let j=0;j<4;j++){const p=i*4+j,q=i*4+(j+1)%4;index.push(p,p+4,q,q,p+4,q+4)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 const far=hypot(...at);k.add(g,color,'satin',[0,0,0],[0,0,0],(X,Y,Z)=>.62+.42*min(1,hypot(X-at[0],Y-at[1],Z-at[2])/long*1.25))
}
function rosette(k,at,long,{leaves=16,wide=.105,seed=1,colors=[0x8fb06a,0x7aa262,0xa3bd78],droop=0}={}){
 const rand=dice(seed)
 for(let i=0;i<leaves;i++){const t=i/leaves;leaf(k,colors[i%3],at,i*2.4,1.25-t*1.35-droop,long*(.72+.3*t+.1*rand()),long*wide,.25+t*.75)}
}
function tree(k,seed){
 // Branches fork, each a little thinner, and end in a rosette.
 const rand=dice(seed)
 const trunk=[[0,0,0,.062,.062],[.004,.03,0,.05,.05],[.01,.16,.004,.039,.039],[.004,.34,0,.034,.034],[0,.47,0,.036,.036]]
 limb(k,BARK,trunk,16,5)
 for(let i=0;i<4;i++){const a=i*1.7,r=.03;limb(k,BARK,[[cos(a)*r,.05,sin(a)*r,.02,.022],[cos(a)*.068,.012,sin(a)*.068,.014,.014],[cos(a)*.092,-.012,sin(a)*.092,.005,.005]],8,3)}
 for(let i=0;i<3;i++){
   const a=i*2.09+.4,c=cos(a),s=sin(a),r=.1+rand()*.03,y=.62+rand()*.05
   limb(k,PALE,[[0,.43,0,.024,.026],[c*.045,.5,s*.045,.025,.026],[c*r,y,s*r,.021,.021]],11,4)
   for(const t of [-.62,.62]){
     const b=a+t,q=r+.085+rand()*.04,top=y+.12+rand()*.07,x=c*r+cos(b)*(q-r),z=s*r+sin(b)*(q-r)
     limb(k,PALE,[[c*r*.93,y-.018,s*r*.93,.017,.017],[c*r+cos(b)*.035,y+.05,s*r+sin(b)*.035,.017,.017],[x,top,z,.014,.014]],10,4)
     rosette(k,[x,top-.004,z],.15,{seed:i*7+t*10+30,leaves:14})
   }
 }
 rosette(k,[0,.545,0],.13,{seed:9,leaves:9})
}
function palm(k){
 limb(k,BARK,[[0,0,0,.092,.092],[0,.03,0,.078,.078],[.012,.2,0,.063,.063],[.012,.4,.006,.057,.057],[0,.6,0,.06,.06],[0,.7,0,.04,.04]],16,5)
 // Rings where old leaves were.
 for(let i=0;i<7;i++){const y=.1+i*.075;k.add(new T.TorusGeometry(.0655-.0012*i-(i<2?-.006+.003*i:0),.0052,6,18).rotateX(PI/2),PALE,'matte',[.012*min(1,y/.2),y,.004])}
 const rand=dice(5)
 // Dry leaves hang down below the green ones.
 for(let i=0;i<15;i++)leaf(k,[0xc79255,0xb67d45,0xd6a968][i%3],[0,.6,0],i*2.4,-.25-rand()*.3,.24+rand()*.05,.026,.9)
 for(let i=0;i<26;i++){const t=i/26;leaf(k,[0x7fa65f,0x93b86c,0x6b9457][i%3],[0,.655,0],i*2.4+.5,1.35-t*1.25,.35-.02*t,.03,.35+t*.7,5)}
}
const end=(k,at,turn,r)=>k.add(new T.CylinderGeometry(r*.97,r*.93,.012,16),0xffffff,'ring',at,turn)

// ---- Everything by name ---------------------------------------------------------------------------
const BRASS=0xd9a441,STEEL=0xb9bec6,DARK=0x2a2d34,CREAM=0xf2e3c0
const builds={
 // Rocks. `sand` says that sandstone() paints them.
 block:()=>rocks([[41,[1,.75,.96],[0,0,0],.2,{cuts:8,flat:.7}]]),
 lump:()=>rocks([[87,[.6,.53,1],[0,0,0],0,{cuts:7,worn:7,flat:.78}]]),
 pillars:()=>rocks([[23,[.36,.35,.42],[-.31,0,.02],.3,{cuts:7,detail:9}],[52,[.4,.3,.46],[.03,0,-.01],1.1,{cuts:8,detail:9}],[71,[.3,.24,.36],[.34,0,.05],.7,{cuts:7,detail:9}]]),
 quiverA(k){tree(k,31);return {shade:.8}},
 quiverB(k){palm(k);return {shade:.8}},
 log(k){
   limb(k,DEAD,[[-.5,.112,0,.112,.112],[-.3,.108,.012,.104,.104],[0,.104,-.008,.098,.098],[.28,.1,.006,.092,.092],[.5,.098,0,.09,.09]],20,5)
   end(k,[-.5,.112,0],[0,0,PI/2],.112);end(k,[.5,.098,0],[0,0,PI/2],.09)
   // Stubs of branches, cut short.
   for(const [x,a,l,r] of [[-.22,.55,.1,.036],[.14,-.7,.085,.03],[.33,.3,.07,.024]]){const y=.1+cos(a)*(.085+l),z=sin(a)*(.085+l);limb(k,DEAD,[[x,.1+cos(a)*.05,sin(a)*.05,r*1.35,r*1.35],[x+.018,.1+cos(a)*.1,sin(a)*.1,r*1.05,r*1.05],[x+.03,y,z,r,r]],12,3);k.add(new T.CylinderGeometry(r*.94,r*.9,.008,12),0xffffff,'ring',[x+.03,y,z],[a,0,-.12])}
   return {shade:.7,to:.12}
 },
 // Branches lie on the sand along x.
 branch(k){
   limb(k,DEAD,[[-.5,.05,0,.046,.046],[-.25,.056,.03,.04,.04],[.02,.05,.01,.034,.034],[.28,.045,-.05,.024,.024],[.5,.035,-.03,.009,.009]],12,4);end(k,[-.5,.05,0],[0,-.1,PI/2],.046)
   limb(k,DEAD,[[-.12,.052,.025,.028,.028],[.02,.05,.12,.022,.022],[.2,.035,.2,.016,.016],[.33,.026,.21,.006,.006]],10,4);limb(k,DEAD,[[.12,.05,0,.02,.02],[.22,.06,-.13,.015,.015],[.34,.028,-.21,.005,.005]],10,4)
   limb(k,DEAD,[[-.3,.056,.02,.022,.022],[-.24,.045,-.1,.016,.016],[-.13,.026,-.17,.006,.006]],10,3);return {shade:.75,to:.08}
 },
 branchB(k){
   limb(k,PALE,[[-.5,.046,.05,.042,.042],[-.22,.05,-.02,.037,.037],[.06,.05,.02,.03,.03],[.3,.04,.1,.019,.019],[.5,.03,.1,.007,.007]],12,4);end(k,[-.5,.046,.05],[0,.24,PI/2],.042)
   limb(k,PALE,[[-.05,.05,0,.024,.024],[.1,.05,-.1,.019,.019],[.31,.028,-.16,.006,.006]],10,4);limb(k,PALE,[[-.3,.05,0,.02,.02],[-.16,.04,.12,.015,.015],[.02,.024,.18,.005,.005]],10,4);return {shade:.75,to:.08}
 },
 fire(k){
   const rand=dice(12);for(let i=0;i<13;i++){const a=i*2*PI/13,s=.17+rand()*.045,g=rock(60+i*3,[s*1.15,s*.8,s],{detail:4,cuts:6,ledge:0});k.add(g,[0xa58d80,0x8c7a72,0xbda290][i%3],'matte',[cos(a)*.41,rand()*.008,sin(a)*.41],[0,-a+PI/2+rand()*.4,0])}
   return {shade:.62,to:.12}
 },
 stool(k){
   // A folding table: slats on two pairs of crossed legs.
   for(let i=0;i<6;i++)board([0xd9964e,0xe2a55d,0xcf8a45][i%3],[-.4+i*.16,.79,0],[.142,.045,.98],undefined,.014)
   function board(c,at,s,turn,r){k.board(c,at,s,turn,r)}
   pair(s=>{
     board(0xb9743a,[0,.735,s*.4],[.92,.07,.05]);
     board(0xc5813f,[0,.37,s*.34],[.055,.95,.045],[0,0,.86]);board(0xb06d35,[0,.37,s*.29],[.055,.95,.045],[0,0,-.86])
     k.turned(BRASS,'metal',[[0,-.05],[.032,-.05],[.032,.04],[.02,.052],[0,.052]],[0,.37,s*.33],12,[PI/2*s,0,0])
     for(const x of [-.36,.36]){k.rod(0x8a5428,'matte',[x*.94,.07,-.33],[x*.94,.07,.33],.02,8);k.turned(BRASS,'metal',[[0,0],[.022,0],[.016,.014],[0,.016]],[x,.735,s*.426],10,[PI/2*s,0,0])}
   });return {shade:.72}
 },
 hat(k){
   const olive=0x8a8a55
   k.turned(olive,'matte',[[.3,.055],[.42,.035],[.49,.018],[.5,.03],[.485,.042],[.4,.062],[.3,.085]],[0,0,0],36);
   k.add(loft([[0,.05,0,.3,.285],[0,.16,0,.288,.268],[0,.26,0,.25,.225],[0,.315,0,.19,.165],[0,.33,0,.09,.07],[0,.322,0,.01,.01]],{n:30,rings:4,side:[1,0,0]}),0x969660,'matte')
   k.turned(0x6b3a22,'satin',[[.304,.078],[.309,.09],[.3055,.132],[.299,.14]],[0,0,0],36);k.box(BRASS,'metal',[.1,.108,.292],[.07,.056,.02],.008,[0,.32,0])
   for(const a of [1.4,1.75,4.5,4.85])k.turned(DARK,'satin',[[.012,0],[.02,.004],[.012,.008]],[cos(a)*.275,.2,sin(a)*.262],10,[0,-a,-PI/2+.2])
   return {shade:.7,to:.12}
 },
 lamp(k){
   const red=0xc8452e
   k.turned(red,'satin',[[0,0],[.2,0],[.21,.012],[.21,.1],[.19,.135],[.1,.16],[.1,.2],[0,.2]],[0,0,0],28);k.turned(BRASS,'metal',[[.1,.17],[.125,.18],[.125,.2],[.105,.215]],[0,0,0],24)
   k.turned(BRASS,'metal',[[0,-.012],[.03,-.012],[.03,.02],[0,.02]],[.15,.135,.06],12,[0,0,-.4])
   // Warm glass, held by four wires.
   k.turned(0xffd48a,'gloss',[[.085,.21],[.13,.27],[.14,.34],[.12,.42],[.08,.48]],[0,0,0],24);k.turned(0xfff3c4,'matte',[[0,.0],[.026,.03],[.03,.06],[.012,.115],[0,.14]],[0,.25,0],12)
   k.turned(red,'satin',[[.075,.47],[.125,.485],[.13,.51],[.08,.56],[.075,.62],[.11,.635],[.1,.67],[.04,.7],[0,.7]],[0,0,0],24)
   for(const y of [.3,.4])k.add(new T.TorusGeometry(.148,.0065,6,28).rotateX(PI/2),STEEL,'metal',[0,y,0])
   for(let i=0;i<4;i++){const a=i*PI/2+PI/4;k.pipe(STEEL,'metal',[[cos(a)*.11,.19,sin(a)*.11],[cos(a)*.148,.28,sin(a)*.148],[cos(a)*.148,.4,sin(a)*.148],[cos(a)*.11,.49,sin(a)*.11]],.0065,{steps:12,n:6})}
   // The two pipes at the sides and the handle.
   pair(s=>k.pipe(red,'satin',[[s*.17,.11,0],[s*.205,.2,0],[s*.205,.45,0],[s*.17,.58,0],[s*.08,.62,0]],.02,{steps:22,n:10}))
   k.pipe(STEEL,'metal',[[-.2,.5,0],[-.215,.66,.03],[-.14,.88,.06],[0,.955,.07],[.14,.88,.06],[.215,.66,.03],[.2,.5,0]],.0085,{steps:36,n:8});k.turned(0xb9743a,'satin',[[0,-.09],[.02,-.085],[.024,0],[.02,.085],[0,.09]],[0,.955,.07],12,[0,0,PI/2])
   return {shade:.78}
 },
 jerrycan(k){
   const green=0x4c8a72,W=.68,H=.84,D=.31
   const outline=()=>{const s=new T.Shape(),a=W/2,r=.07;s.moveTo(-a+r,0);s.lineTo(a-r,0);s.quadraticCurveTo(a,0,a,r);s.lineTo(a,H-.2);s.quadraticCurveTo(a,H-.12,a-.07,H-.06);s.lineTo(a-.16,H);s.lineTo(-a+r,H);s.quadraticCurveTo(-a,H,-a,H-r);s.lineTo(-a,r);s.quadraticCurveTo(-a,0,-a+r,0);return s}
   k.add(toCreasedNormals(new T.ExtrudeGeometry(outline(),{depth:D-.09,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelOffset:-.045,bevelSegments:3,curveSegments:6}).translate(0,0,-(D-.09)/2),.8),green,'satin')
   // The seam round the middle, and the pressed cross on both sides.
   k.add(toCreasedNormals(new T.ExtrudeGeometry(outline(),{depth:.012,bevelEnabled:true,bevelSize:.012,bevelThickness:.004,bevelOffset:0,bevelSegments:1,curveSegments:6}).translate(0,0,-.006),.8),0x3f7562,'satin')
   pair(s=>{const z=s*(D/2+.002);for(const a of [.86,-.86])k.box(0x5d9b82,'satin',[0,.38,z],[.66,.05,.022],.01,[0,0,a]);k.box(0x5d9b82,'satin',[0,.1,z],[.5,.032,.02],.01);k.box(0x5d9b82,'satin',[0,.66,z],[.44,.032,.02],.01);label(k,'fuel',[0,.38,s*(D/2+.0145)],.2,.1,[0,s>0?0:PI,0])})
   for(const z of [-.085,0,.085])k.pipe(green,'satin',[[-.2,H-.02,z],[-.18,H+.075,z],[-.12,H+.1,z],[.02,H+.1,z],[.08,H+.075,z],[.1,H-.02,z]],.017,{steps:20,n:8})
   k.turned(DARK,'satin',[[.05,-.02],[.055,.05],[.075,.055],[.075,.11],[.06,.125],[0,.125]],[.235,H-.05,0],18,[0,0,-.5]);k.box(STEEL,'metal',[.22,H+.055,0],[.13,.018,.05],.006,[0,0,-.5])
   return {shade:.72}
 },
 crate(k){
   // Planks on a frame, corners of iron, a lid with a latch. A tint colours it.
   const W=1,H=.4,D=.48,wood=[0xf2dcb8,0xe8cda4,0xf7e4c4]
   k.box(0x4a3a30,'matte',[0,.2,0],[W-.05,H-.05,D-.05],.01)
   for(let i=0;i<3;i++){const y=.065+i*.108;pair(s=>{k.board(wood[(i+(s>0?1:0))%3],[0,y,s*(D/2-.012)],[W-.02,.1,.024],undefined,.01);k.board(wood[(i+2)%3],[s*(W/2-.012),y,0],[.024,.1,D-.03],undefined,.01)})}
   for(let i=0;i<4;i++)k.board(wood[i%3],[0,.372,-.183+i*.122],[W+.012,.034,.116],undefined,.01)
   pair(s=>{for(const x of [-.3,.3])k.board(wood[1],[x,.18,s*(D/2+.008)],[.075,.34,.02],undefined,.008)
     pair(t=>{for(const y of [.035,.325])k.box(0x6d7078,'metal',[s*(W/2-.045),y,t*(D/2+.002)],[.1,.06,.02],.006),k.box(0x6d7078,'metal',[s*(W/2+.002),y,t*(D/2-.045)],[.02,.06,.1],.006),k.turned(0xd6d9de,'metal',[[0,0],[.011,0],[.007,.008],[0,.009]],[s*(W/2-.045),y,t*(D/2+.0115)],8,[t*PI/2,0,0])})
     // Rope handles.
     k.pipe(0xd8b277,'matte',[[s*(W/2),.24,-.09],[s*(W/2+.035),.2,-.075],[s*(W/2+.045),.165,0],[s*(W/2+.035),.2,.075],[s*(W/2),.24,.09]],.013,{steps:18,n:8})})
   k.box(BRASS,'metal',[0,.335,D/2+.012],[.08,.09,.02],.006);k.turned(DARK,'satin',[[0,0],[.014,0],[.014,.012],[0,.012]],[0,.32,D/2+.021],10,[PI/2,0,0])
   return {shade:.76}
 },
 barrel(k){
   const c=0xf6ead2
   k.turned(c,'satin',[[0,0],[.2,0],[.232,.02],[.24,.06],[.245,.16],[.262,.29],[.262,.315],[.254,.33],[.262,.345],[.268,.5],[.262,.655],[.254,.67],[.262,.685],[.262,.71],[.245,.84],[.236,.905],[.22,.925]],[0,0,0],36)
   // Black lid with a clamp ring and two caps.
   k.turned(DARK,'satin',[[.225,.905],[.252,.91],[.257,.928],[.252,.95],[.235,.956],[.225,.94],[0,.94]],[0,0,0],36)
   for(const [x,z,r] of [[.12,.06,.036],[-.12,-.05,.026]])k.turned(0xe6b23c,'satin',[[r,-.01],[r*1.05,.02],[r*.9,.03],[0,.03]],[x,.94,z],16)
   k.box(STEEL,'metal',[0,.93,.258],[.1,.026,.02],.006)
   // Two hollow grips near the top, and a paper label that follows the round side.
   for(const s of [-1,1])k.box(DARK,'satin',[s*.243,.79,0],[.02,.045,.12],.008,[0,0,s*-.1])
   const g=new T.CylinderGeometry(.2695,.2695,.17,14,1,true,-.52,1.04);k.add(g,0xffffff,'drum',[0,.5,0])
   return {shade:.68}
 },
 oldcan(k){
   const side=[[.352,.06],[.36,.07]];for(let i=0;i<7;i++)side.push([.36,.12+i*.03],[.352,.135+i*.03]);
   k.turned(STEEL,'metal',[[0,.02],[.33,.02],[.34,0],[.372,0],[.38,.02],[.372,.045],[.355,.055],[.355,.93],[.372,.945],[.38,.965],[.372,.99],[.345,.99],[.338,.965],[.338,.12],[0,.12]],[0,0,0],36)
   k.add(new T.CylinderGeometry(.3615,.3615,.72,36,1,true),0xffffff,'cans',[0,.49,0])
   // The lid stands open.
   k.turned(0xd3d7dd,'metal',[[0,0],[.29,0],[.315,.008],[.32,.02],[.3,.026],[0,.026]],[0,1.22,-.42],28,[1.15,0,0]);k.box(STEEL,'metal',[0,.99,-.345],[.09,.02,.05],.006)
   return {shade:.75}
 },
 generator(k){
   const yellow=0xf0a92c
   // Frame of bent tube on rubber feet.
   pair(s=>{k.pipe(DARK,'satin',[[-.46,.07,s*.29],[-.48,.12,s*.29],[-.48,.58,s*.29],[-.44,.66,s*.29],[.44,.66,s*.29],[.48,.58,s*.29],[.48,.12,s*.29],[.46,.07,s*.29]],.024,{closed:true,steps:70,n:10,tension:.12});for(const x of [-.36,.36])k.turned(0x3b3e46,'matte',[[0,0],[.045,0],[.036,.055],[0,.055]],[x,0,s*.29],14)})
   for(const [x,y] of [[-.48,.35],[.48,.35],[-.36,.06],[.36,.06],[-.43,.665],[.43,.665]])k.rod(DARK,'satin',[x,y,-.29],[x,y,.29],.021,10)
   // Tank with a cap and a gauge.
   k.add(loft([[-.4,.565,0,.23,.06,4],[-.36,.565,0,.25,.085,4.5],[0,.57,0,.255,.092,4.5],[.36,.565,0,.25,.085,4.5],[.4,.565,0,.23,.06,4]],{n:32,rings:4}),yellow,'satin');k.turned(DARK,'satin',[[.05,-.02],[.055,.02],[.045,.035],[0,.035]],[.14,.665,0],18);k.turned(CREAM,'gloss',[[.032,-.01],[.032,.008],[0,.01]],[-.14,.662,0],14)
   // Engine with cooling ribs, a pull starter and the round alternator.
   k.box(0x9aa0a8,'metal',[-.16,.27,0],[.3,.34,.34],.04);for(let i=0;i<6;i++)k.box(0xc4c9cf,'metal',[-.16,.17+i*.042,0],[.33,.014,.37],.005)
   k.turned(DARK,'satin',[[0,-.06],[.13,-.06],[.14,0],[.12,.035],[0,.04]],[-.16,.27,.2],26,[PI/2,0,0]);for(let i=0;i<9;i++){const a=i*2*PI/9;k.box(0x565b66,'matte',[-.16+cos(a)*.085,.27+sin(a)*.085,.238],[.045,.012,.01],.004,[0,0,a])}k.box(0xd2402c,'satin',[-.05,.37,.235],[.07,.026,.03],.01,[0,0,.5])
   k.turned(0x7d838d,'metal',[[0,-.2],[.13,-.2],[.145,-.18],[.145,.14],[.12,.18],[0,.18]],[.21,.24,-.02],26,[0,0,PI/2]);for(const x of [.08,.13,.18,.23,.28])k.add(new T.TorusGeometry(.147,.007,6,26).rotateY(PI/2),0x5d626c,'metal',[x,.24,-.02])
   k.turned(0xb4b9c0,'metal',[[0,-.13],[.06,-.13],[.07,-.11],[.07,.11],[.06,.13],[0,.13]],[-.2,.3,-.24],18,[0,0,PI/2])
   // Panel with sockets and a switch.
   k.box(0x33373f,'satin',[.17,.33,.23],[.42,.24,.07],.02);label(k,'power',[.17,.4,.2665],.36,.075);for(const x of [.04,.15,.26])k.turned(CREAM,'satin',[[.034,0],[.036,.012],[.026,.014],[.024,.004],[0,.004]],[x,.29,.263],16,[PI/2,0,0]);k.box(0xd2402c,'gloss',[.345,.29,.27],[.03,.05,.02],.006)
   label(k,'bars',[0,.525,.2555],.7,.03);k.box(0x33373f,'satin',[0,.09,0],[.8,.03,.5],.01)
   return {shade:.74}
 },
 chest(k){
   const red=0xcf4630,deep=0xb23825,W=.96,D=.55
   // Roll cabinet: a body with drawers and a top box with an open tray.
   k.box(deep,'satin',[0,.33,0],[W,.52,D],.03);k.box(DARK,'satin',[0,.605,0],[W+.02,.04,D+.02],.012);k.box(red,'satin',[0,.72,-.02],[W-.04,.2,D-.06],.03);k.box(red,'satin',[0,.845,-.02],[W-.01,.06,D-.02],.026)
   for(const [y,h] of [[.52,.09],[.41,.1],[.27,.15],[.12,.11]]){k.box(red,'satin',[0,y,D/2],[W-.08,h-.014,.03],.01);k.pipe(STEEL,'metal',[[-.3,y+h*.2,D/2+.012],[-.29,y+h*.2,D/2+.04],[.29,y+h*.2,D/2+.04],[.3,y+h*.2,D/2+.012]],.0105,{steps:18,n:8,tension:.1})}
   for(const [y,x] of [[.755,-.23],[.755,.23],[.675,0]])k.box(0xda5840,'satin',[x,y,D/2-.045],[x?.42:.88,.07,.025],.008),k.box(STEEL,'metal',[x,y,D/2-.027],[.12,.018,.02],.006)
   pair(s=>{k.box(STEEL,'metal',[s*.3,.82,D/2-.02],[.05,.07,.02],.006);k.pipe(STEEL,'metal',[[s*(W/2),.5,-.13],[s*(W/2+.045),.5,-.12],[s*(W/2+.045),.5,.12],[s*(W/2),.5,.13]],.013,{steps:18,n:8,tension:.1});for(const z of [-.19,.19]){k.turned(DARK,'satin',[[0,-.024],[.045,-.024],[.052,0],[.045,.024],[0,.024]],[s*.39,.045,z],18,[0,0,PI/2]);k.box(STEEL,'metal',[s*.39,.075,z],[.075,.03,.07],.008)}})
   k.pipe(DARK,'satin',[[-.17,.87,-.02],[-.16,.94,-.02],[.16,.94,-.02],[.17,.87,-.02]],.016,{steps:20,n:10,tension:.1});label(k,'power',[0,.845,D/2-.029],.26,.045)
   return {shade:.7}
 },
 pump(k){
   const teal=0x2f8f8a
   k.box(DARK,'satin',[0,.022,0],[.42,.04,.15],.018);pair(s=>{k.box(teal,'satin',[s*.15,.046,0],[.1,.014,.13],.006)});k.turned(DARK,'satin',[[.055,.03],[.05,.075],[.036,.09],[.036,.12],[0,.12]],[0,0,0],20)
   k.turned(teal,'satin',[[.031,.1],[.031,.66],[.034,.665],[.034,.69],[.02,.7]],[0,0,0],20);for(const y of [.2,.58])k.turned(CREAM,'satin',[[.0318,y],[.0325,y+.004],[.0325,y+.03],[.0318,y+.034]],[0,0,0],20)
   k.rod(0xd6d9de,'metal',[0,.68,0],[0,.955,0],.011,12);k.turned(0xb9743a,'satin',[[0,-.2],[.022,-.196],[.029,-.15],[.021,-.05],[.021,.05],[.029,.15],[.022,.196],[0,.2]],[0,.975,0],16,[0,0,PI/2])
   k.turned(STEEL,'metal',[[0,-.02],[.066,-.02],[.07,0],[.066,.018],[.06,.018]],[0,.3,.055],24,[PI/2,0,0]);k.add(new T.CircleGeometry(.06,24),0xffffff,'dial',[0,.3,.0715])
   k.pipe(DARK,'matte',[[.03,.09,.02],[.13,.12,.05],[.17,.32,.05],[.12,.56,.04],[.05,.63,.035],[.034,.55,.035],[.036,.46,.036]],.0105,{steps:44,n:8});k.turned(BRASS,'metal',[[0,0],[.016,0],[.016,.05],[.01,.06],[0,.06]],[.036,.41,.036],12)
   return {shade:.78}
 },
 // The same four stones in three sizes: loose ones, small ones and grit.
 ...Object.fromEntries([['stone',2],['small',1],['grit',0]].flatMap(([name,detail])=>[[3,.68,.5,1],[8,.62,.42,1],[15,1,.44,.78],[27,1,.58,.92]].map(([seed,...size],i)=>[name+'ABCD'[i],()=>pebble(seed,size,detail)])))
}
function pebble(seed,size,detail){const g=rock(seed,size,{detail,cuts:6,ledge:.02,worn:8}),n=g.attributes.position.count,uv=new Float32Array(n*2),c=new Float32Array(n*3);for(let i=0;i<n;i++){uv[i*2]=32/SIZE;uv[i*2+1]=32/SIZE;c.fill(.72+.28*min(1,g.attributes.position.getY(i)/size[1]*1.6),i*3,i*3+3)}g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(c,3));return g}
export const isRock=name=>['block','lump','pillars'].includes(name)
export const made=name=>name in builds
const shapes=new Map()
export function kitShape(name){
 if(!shapes.has(name)){const make=builds[name];if(make.length){const k=kit();shapes.set(name,k.done(make(k)))}else shapes.set(name,make())}
 return shapes.get(name)
}
// Copies standing about, one mesh for each square of the course. `stone` paints rocks.
const SQUARE=48
export function standKit(scene,name,places,stone){
 const o=new T.Object3D(),geometry=kitShape(name),material=isRock(name)&&stone?stone:kitMaterial();o.rotation.order='YXZ'
 return Object.values(Object.groupBy(places,p=>floor(p.x/SQUARE)+','+floor(p.z/SQUARE))).map(list=>{
   const mesh=new T.InstancedMesh(geometry,material,list.length)
   list.forEach(({x,y,z,s,a=0,rx=0,rz=0,tint},i)=>{o.position.set(x,y,z);o.rotation.set(rx,a,rz);o.scale.setScalar(s);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(places.some(p=>p.tint))mesh.setColorAt(i,tone.set(tint??0xffffff))})
   mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh
 })
}
