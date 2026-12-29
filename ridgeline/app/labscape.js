// Proving Ground renderer: a giant cutting mat on the garage floor with the test
// lanes built on it from plywood, cardboard and tape. Every solid shape here
// mirrors lab.js. The room round it is in shed.js.
import {mote} from './weather.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {follow,windows} from './lighting.js'
import {picture} from './pictures.js'
import {grain,planks,pools} from './surface.js'
import {cartons,lanes} from './papercraft.js'
import {shed,lampPools} from './shed.js'
import {testGear} from './testgear.js'
import {secondBay} from './bayscape.js'
import {bay} from './bay.js'
import {hall,gate} from './physicslab.js'
import {physicsLab} from './physicslabscape.js'
import {dressTrials} from './stagescape.js'
import {byCourse} from './stages.js'
import {stations,labHeight,labSounds,cartonJumps,giants,washboard} from './lab.js'
const {PI,sin,cos,abs,min,max,round,floor,hypot}=Math
const cream='#f1e2be',mustard='#f0b23a',accents=['#2f9a92','#e0a02e','#d9583a','#83405f','#2f6fb8','#d9583a']

export function buildLab(){
 const scene=new T.Scene()
 scene.background=new T.Color(0x2f2a30)
 scene.fog=new T.FogExp2(0xb09a8c,.0014)
 const pano=picture('kitchen.jpg',{repeat:false})
 pano.mapping=T.EquirectangularReflectionMapping
 // The photo is only seen in reflections. The room itself is built.
 scene.environment=pano;scene.environmentRotation.y=1.9;scene.environmentIntensity=.42
 scene.userData.studio={pano,panels:[[2.7,.7,8,5,0xfff0d4,7],[-1,.9,2,9,0xcfe4ff,4],[.6,1.35,3,3,0xfff4e2,4]]}
 const sun=new T.DirectionalLight(0xffc07c,5)
 sun.castShadow=true;sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-28,right:28,bottom:-28,top:28,near:.5,far:120})
 sun.shadow.bias=-.0003;sun.shadow.normalBias=.045;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0x99a2ee,0xc08a55,.85))
 windows(scene,{width:334,depth:290,height:26,x:82,z:60,pane:[21,29],wall:12})
 let seed=1977
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 function paint(w,h,draw){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'),w,h)
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.wrapS=map.wrapT=T.RepeatWrapping
   return map
 }
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,...props}),batches=new Map()
 const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
   if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);g.translate(x,y,z)
   if(g.index)g=g.toNonIndexed()
   if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)
 }
 const blob=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(20,14,26,.62)');g.addColorStop(.55,'rgba(20,14,26,.42)');g.addColorStop(1,'rgba(20,14,26,0)');c.fillStyle=g;c.fillRect(0,0,128,128)
 })})
 const shade=(x,z,w,d,y=.016)=>add(new T.PlaneGeometry(w,d),blob,x,y,z,-PI/2)
 const lamplit=m=>pools(m,lampPools,{strength:.8})

 // ---- The mat -----------------------------------------------------------------------------
 const map=paint(2048,2048,c=>{
   c.scale(16,16);c.translate(64,64)
   const fill=(color,x,z,w,h)=>{c.fillStyle=color;c.fillRect(x,z,w,h)}
   const text=(words,x,z,size,color,wide=40,turn=0)=>{c.save();c.translate(x,z);c.rotate(turn);c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font='900 '+size+'px sans-serif';c.fillText(words,0,0,wide);c.restore()}
   fill('#357a6d',-64,-64,128,128)
   // Broad, faint wear, so no two corners look alike.
   for(let i=0;i<70;i++){c.fillStyle=i%2?'rgba(120,214,176,.05)':'rgba(6,46,58,.07)';c.beginPath();c.ellipse(rand()*128-64,rand()*128-64,5+rand()*13,3+rand()*8,rand()*3,0,7);c.fill()}
   for(let i=-60;i<=60;i+=4){const strong=i%20===0;for(const [x,z,w,h] of [[i,-60,.09,120],[-60,i,120,.09]])fill(strong?'rgba(241,226,190,.62)':'rgba(180,232,200,.26)',x-(w<1?w/2:0),z-(h<1?h/2:0),strong&&w<1?.17:w,strong&&h<1?.17:h)}
   // Angle lines from one corner, as on every cutting mat.
   c.strokeStyle='rgba(241,226,190,.34)';c.lineWidth=.13;for(const a of [30,45,60]){const l=70/max(cos(a*PI/180),sin(a*PI/180));c.beginPath();c.moveTo(-60,60);c.lineTo(-60+l*cos(a*PI/180),60-l*sin(a*PI/180));c.stroke()}
   c.lineWidth=.3;c.strokeStyle=cream;c.strokeRect(-60,-60,120,120)
   for(let i=0;i<=120;i++){const l=i%10?i%5?.55:.9:1.3;for(const s of [-1,1]){fill(cream,i-60-.05,s>0?60:-60-l,.1,l);fill(cream,s>0?60:-60-l,i-60-.05,l,.1)}}
   for(let i=0;i<=120;i+=10)for(const s of [-1,1]){text(String(i),i-60,s*62.3,1.4,cream);text(String(i),s*62.4,60-i,1.4,cream,4,s*PI/2)}
   // Lanes: a darker track with a colored and a cream line on each side.
   for(const [i,[name,x]] of stations.slice(0,6).entries()){
     const long=i===4?88:52,color=accents[i]
     fill('rgba(12,52,62,.55)',x-4,-54,8,long)
     for(const s of [-1,1]){fill(color,x+s*4-.22,-54,.44,long);fill(cream,x+s*4.42-.06,-54,.12,long)}
     fill(color,x-4,-9.2,8,6.1);text(name.toUpperCase(),x,-7.3,i<3?2.8:1.7,cream,7.2);text('0'+(i+1),x,-4.6,1.7,cream)
     if(i===4){
       // Stopping distance, counted from the line.
       for(let k=0;k<8;k++)for(const r of [0,1])fill((k+r)%2?cream:'#20303a',x-4+k,-11.2+r*.6,1,.6)
       for(let j=5;j<=40;j+=5){fill(cream,x-4,-10-j,8,.16);text(String(j),x-2.6,-11-j,1.3,cream)}
       for(let j=2;j<18;j+=4)for(const s of [-1,1]){c.strokeStyle=mustard;c.lineWidth=.45;c.beginPath();c.moveTo(x+s*1.5,28-j);c.lineTo(x,26.6-j);c.stroke()}
     }
   }
   // Washboard: the lane under the rods.
   {
     const {x,z}=washboard,top=z-31,long=36
     fill('rgba(12,52,62,.55)',x-3.6,top,7.2,long);for(const s of [-1,1]){fill(accents[4],x+s*3.6-.22,top,.44,long);fill(cream,x+s*4-.06,top,.12,long)}
     fill(accents[4],x-3.6,z+1.4,7.2,4.6);text('WASHBOARD',x,z+2.9,1.5,cream,6.6);text('16 RODS',x,z+4.8,1.1,cream,6)
   }
   text('BOX TUNNEL',56,53.6,1.4,cream,7);text('SLALOM',56.5,30.2,1.4,mustard,7)
   // Skidpad: two painted rings and the dashes between them.
   c.fillStyle='rgba(12,52,62,.5)';c.beginPath();c.arc(32,30,16,0,2*PI);c.arc(32,30,10,0,2*PI,true);c.fill()
   for(const [r,w,color] of [[16,.45,accents[2]],[15.5,.13,cream],[10,.45,accents[2]],[10.5,.13,cream]]){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(32,30,r,0,2*PI);c.stroke()}
   c.strokeStyle=mustard;c.lineWidth=.34;c.setLineDash([1.6,1.8]);c.beginPath();c.arc(32,30,13,0,2*PI);c.stroke();c.setLineDash([])
   text('SKIDPAD',32,27.6,2.6,cream);text('R 13',32,31.6,3.4,mustard);c.strokeStyle=cream;c.lineWidth=.3
   c.beginPath();c.arc(32,30,7.2,2.6,.54,true);c.stroke();c.beginPath();c.moveTo(24.2,35.6);c.lineTo(25.6,33.4);c.lineTo(27.4,35.4);c.stroke()
   text('RIDGELINE',-24,51.4,5,cream,34);text('TEST DIVISION',-24,56,2.4,mustard,34)
   // Old cuts and a few drops of paint.
   for(let i=0;i<46;i++){const x=rand()*116-58,z=rand()*116-58,a=rand()*3,l=2+rand()*7;c.strokeStyle='rgba(196,240,214,.22)';c.lineWidth=.06;c.beginPath();c.moveTo(x,z);c.lineTo(x+l*cos(a),z+l*sin(a));c.stroke()}
   for(const [x,z,color] of [[40,-44,accents[2]],[56,-52,mustard],[-55,52,accents[0]],[-56,8,mustard],[14,52,accents[2]]])for(let i=0;i<9;i++){c.fillStyle=color;c.beginPath();const d=i?1.2+rand()*2.4:0,a=rand()*7;c.ellipse(x+d*cos(a),z+d*sin(a),i?.12+rand()*.3:1.1,i?.12+rand()*.26:.9,a,0,7);c.fill()}
 })
 const sheet=new T.Mesh(new T.PlaneGeometry(128,128,8,8).rotateX(-PI/2),lamplit(grain(mat(0xffffff,{map,roughness:.72}),{scale:2.4,tone:.05,bump:.004,gloss:.2})))
 sheet.receiveShadow=true;scene.add(sheet)

 // ---- Lanes built on it ---------------------------------------------------------------------
 const oak=picture('oak.jpg',{repeat:true}),ply=lamplit(planks(grain(mat(0xffd9a2,{map:oak,roughness:.55}),{scale:1.1,tone:.05,bump:.002,gloss:.2}),{width:4,long:14,tone:.12}))
 const wood=grain(mat(0xe2a562,{map:oak,roughness:.6}),{scale:1.1,tone:.05,bump:.002,gloss:.2})
 const sides=accents.map(c=>grain(mat(c,{roughness:.62}),{scale:1.3,tone:.05,bump:.003})),white=mat(cream,{roughness:.7})
 // A sheet over the lane at x, on a grid of offsets across and distances along.
 // `along(d, dx)` may slant a row. Heights always come from lab.js.
 function lay(m,x,across,rows,lift=.012,along=d=>d){
   const p=[],uv=[],at=(dx,d)=>{const w=along(d,dx);return [x+dx,labHeight(x+dx,-10-w)+lift,-10-w]}
   for(let i=1;i<across.length;i++)for(let j=1;j<rows.length;j++){
     const a=at(across[i-1],rows[j-1]),b=at(across[i],rows[j-1]),c=at(across[i],rows[j]),d=at(across[i-1],rows[j])
     for(const v of [a,b,c,a,c,d]){p.push(...v);uv.push(v[0]/15,(v[2]+v[1])/52)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));add(toCreasedNormals(g,.5),m)
 }
 const kit={mat,paint,rand,add,shade},{tape,yellow,strip,arrow}=lanes(kit)
 const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
 // The three grades: a plywood deck on painted sides.
 for(let i=0;i<3;i++){
   const x=stations[i][1],rows=[0,14,30,44]
   lay(ply,x,[-4,4],rows)
   for(const s of [-1,1]){
     // The sides are twisted, so they are laid in small pieces.
     const fine=[...range(0,14,14),...range(14,30,2).slice(1),...range(30,44,14).slice(1)]
     lay(sides[i],x,range(s>0?4:-6,s>0?6:-4,4),fine)
     lay(tape,x,s>0?[3.45,3.95]:[-3.95,-3.45],[.3,13.9,14.1,29.9,30.1,43.7],.03)
     // A cream line along the side, under the deck.
     lay(white,x,s>0?[4.3,4.55]:[-4.55,-4.3],[1.4,...fine.slice(2,-2),42.6],.05)
   }
   lay(tape,x,[-4,4],[13.75,14.25],.04);lay(tape,x,[-4,4],[29.75,30.25],.04)
   for(const d of [5.6,7.4,9.2])for(const s of [-1,1])lay(yellow,x,s>0?[0,1.7]:[-1.7,0],[d,d+.55],.045,(v,dx)=>v-abs(dx)*.75)
 }
 // Cross steps: sheets of plywood, each a little further back and higher.
 {
   const x=stations[3][1],across=[-6,-4,4,6]
   const slant=j=>(d,dx)=>2+j*4-dx*(j%2?.3:-.3)+d
   const edges=[0,...Array.from({length:6},(_,j)=>[j,j+.36]).flat()]
   const along=(d,dx)=>{if(d<0)return 0;if(d>=100)return d-100;const j=floor(d+.001);return slant(j)(d-j,dx)}
   const rows=[-1,...edges.slice(1),134,144],cuts=[]
   for(let j=0;j<=6;j++){
     const from=j?j-1+.36:-1,to=j<6?j:134,m=j%2?ply:wood
     lay(m,x,[-4,4],[from,to],.012,along)
     if(j<6){cuts.push(j);lay(sides[3],x,[-4,4],[j,j+.36],.012,along);lay(tape,x,[-3.9,3.9],[j+.37,j+.62],.03,along)}
   }
   lay(ply,x,[-4,4],[134,144],.012,along)
   for(const s of [-1,1])lay(sides[3],x,s>0?[4,6]:[-6,-4],rows,.012,along)
 }
 // The launch: a bent sheet with a short drop.
 {
   const x=stations[5][1],rows=[...range(0,8,12),11]
   lay(ply,x,[-4,4],rows)
   for(const s of [-1,1]){lay(sides[5],x,range(s>0?4:-6,s>0?6:-4,4),[...range(0,8,8),...range(8,11,4).slice(1)]);lay(tape,x,s>0?[3.45,3.95]:[-3.95,-3.45],[.4,...range(.67,8,11)],.03)}
   lay(tape,x,[-4,4],[7.7,8],.035)
   for(const d of [3.4,4.8,6.2])for(const s of [-1,1])lay(yellow,x,s>0?[0,1.7]:[-1.7,0],[d,d+.5],.05,(v,dx)=>v-abs(dx)*.75)
 }

 // ---- Beside the lanes: cardboard and what fell off the workbench ----------------------------------
 cartons(kit,cartonJumps)
 for(const {x,z,w,line} of cartonJumps){
   const e=z-line.at(-1)[0]
   for(const s of [-1,1])for(let v=1;v<6;v+=1.7){const a=w/2+.2+v*.14,b=a+.15;strip(tape,x+s*a,z+v,x+s*b,z+v+1.05);strip(tape,x+s*a,e-v,x+s*b,e-v-1.05)}
   for(const v of [2,3.4])arrow(x,z+v,-PI/2);arrow(x,e-3,-PI/2)
 }
 const steel=mat(0xc4c8d0,{metalness:.8,roughness:.34}),iron=mat(0x33313b,{roughness:.6}),kraft=mat(0xb98448,{roughness:.9})
 const paints=accents.map(c=>mat(c,{roughness:.36})),gold=mat(0xd9a050,{metalness:.7,roughness:.35})
 const turned=(m,points,x,z,n=40)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),m,x,0,z)
 const label=(top,sub,color)=>mat(0xffffff,{roughness:.55,map:paint(1024,256,(c,w,h)=>{
   c.fillStyle=color;c.fillRect(0,0,w,h);c.fillStyle=cream;c.fillRect(0,h*.16,w,h*.68)
   for(const k of [0,1]){const x=w*(.25+k*.5);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#2a3442';c.font='900 92px sans-serif';c.fillText(top,x,h*.43,w*.42);c.fillStyle=color;c.font='800 44px sans-serif';c.fillText(sub,x,h*.71,w*.42)}
 })})
 const labels=[label('BODY PAINT','TIDEWATER TEAL','#2f8a86'),label('BODY PAINT','SUNDOWN ORANGE','#d9682e')],can=label('CLEAR COAT','SHAKE WELL','#c8502f')
 const drum=(m,x,z,r,h,y,turn)=>{const g=new T.CylinderGeometry(r,r,h,48,1,true);add(g,m,x,y,z,0,turn)}
 let tins=0
 for(const [kind,x,z,r,h,turn] of giants){
   shade(x,z,r*2.9,r*2.9)
   if(kind==='tin'){
     const i=tins++;turned(steel,[[0,0],[r*.97,0],[r,.12],[r,.5],[r*.96,.62],[r*.96,h-1],[r,h-.9],[r,h-.25],[r*.96,h-.05],[r*.84,h-.1],[r*.8,h-.45],[0,h-.45]],x,z)
     drum(labels[i%2],x,z,r*.975,h-3.4,h/2-.8,turn)
     // Paint that ran down, and the handle folded to the side.
     const c=paints[i%2?5:0];for(let k=0;k<5;k++){const a=turn+k*.34+1.2,l=.5+1.1*rand();add(new T.CapsuleGeometry(.2,l,4,10),c,x+r*.99*sin(a),h-.7-l/2,z+r*.99*cos(a))}
     add(new T.TorusGeometry(r*1.02,.09,6,30,PI),steel,x,h-1.3,z,0,turn,.12)
   }else if(kind==='spray'){
     turned(steel,[[0,0],[r,.05],[r,.3],[r*.96,.4],[r*.96,h*.72],[r,h*.74],[r*.7,h*.82],[r*.42,h*.84],[0,h*.84]],x,z)
     drum(can,x,z,r*.975,h*.66,h*.38,turn);turned(paints[2],[[r*.62,h*.8],[r*.66,h*.83],[r*.62,h*.99],[r*.5,h],[0,h]],x,z)
   }else if(kind==='roll'){
     const c=turn?yellow:tape;turned(c,[[r*.56,.02],[r*.97,0],[r,.08],[r,h-.08],[r*.97,h],[r*.56,h-.02]],x,z,56);turned(kraft,[[r*.56,h],[r*.5,h],[r*.5,0]],x,z,40)
     for(let k=1;k<5;k++)add(new T.TorusGeometry(r*(.56+k*.09),.025,4,48),kraft,x,h+.005,z,PI/2)
     // The loose end lies on the mat.
     add(new RoundedBoxGeometry(4.6,.06,h*.8,1,.02),c,x+2.2,.05,z+r+.4,0,-.25)
   }else if(kind==='nut'){
     const s=new T.Shape(),hole=new T.Path();for(let k=0;k<6;k++)s[k?'lineTo':'moveTo'](r*cos(k*PI/3),r*sin(k*PI/3));hole.absarc(0,0,r*.52,0,2*PI,true);s.holes.push(hole)
     add(new T.ExtrudeGeometry(s,{depth:h-.3,bevelSize:.15,bevelThickness:.15,bevelSegments:2,curveSegments:24}),kind&&turn===.6?gold:steel,x,.15,z,-PI/2,turn)
     for(let k=0;k<4;k++)add(new T.TorusGeometry(r*.5,.08,5,28),iron,x,.35+k*(h-.6)/3,z,PI/2)
   }else{
     // A reel of thread.
     for(const y of [.35,h-.35])turned(wood,[[0,y-.35],[r*.95,y-.35],[r,y],[r*.95,y+.35],[0,y+.35]],x,z);turned(paints[2],[[r*.5,.7],...range(.7,h-.7,22).map((y,k)=>[r*(.8+(k%2)*.035),y]),[r*.5,h-.7]],x,z)
   }
 }

 const gear=testGear({scene,mat,paint,rand,add,shade,strip,arrow,tape,yellow,ply,wood,white,sides,paints,steel,iron,kraft,cream})
 const second=secondBay({scene,mat,paint,rand,add,shade,strip,arrow,tape,yellow,ply,wood,white,paints,steel,iron,kraft,lamplit}),tests=physicsLab({scene,mat,paint,rand,add,shade,strip,arrow,tape,yellow,ply,wood,white,paints,steel,iron,kraft,lamplit}),trials=dressTrials(scene,3,(x,z)=>byCourse[3].without(()=>labHeight(x,z,1,-Infinity)))
 // ---- The barrier: ribbed drain pipe, held by blocks ---------------------------------------------------
 const profile=[];for(let i=0;i<=16;i++){const u=i/16;profile.push([i%4<2?.7:.58,4*u-2])}
 // South, east, north and west, in pieces of about four units. Then the partition to the Physics Lab, up to the gate and from there on.
 const rim=[[-64,hall.z1+.7,0,bay.x1+66],[bay.x1+.7,194,PI/2,258],[bay.x1+2,-63,PI,bay.x1+66],[-63,-64,-PI/2,258],[-63,63,0,gate.x0+61.85],[gate.x1+1.15,63,0,bay.x1-gate.x1-.45]]
   .flatMap(([x,z,a,long])=>{const n=round(long/4),s=long/n;return Array.from({length:n},(_,i)=>[x+cos(a)*(i+.5)*s,z-sin(a)*(i+.5)*s,a,s/4,i<n-1])})
 const pipe=new T.InstancedMesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),12).rotateZ(PI/2),mat(0xffffff,{roughness:.5}),rim.length)
 pipe.castShadow=pipe.receiveShadow=true
 const o=new T.Object3D(),tones=['#e8742a','#e8742a',cream,cream].map(c=>new T.Color(c))
 for(const [i,[x,z,a,s,more]] of rim.entries()){
   o.rotation.y=a;o.position.set(x,.7,z);o.scale.set(s,1,1);o.updateMatrix()
   pipe.setMatrixAt(i,o.matrix);pipe.setColorAt(i,tones[i%4])
   // The partition has a road on both sides, so its blocks are no wider than the pipe.
   if(i%4===3){const q=abs(sin(a))>.5,wide=z===63?1.38:2.4;if(more||wide>2)add(new RoundedBoxGeometry(q?2.4:.9,1.1,q?.9:wide,1,.15),wood,x+(q?0:2),.55,z+(q?2:0))}
 }
 scene.add(pipe)
 // The gate: a stout foot at each end of the pipe, and a sign on two poles.
 {
   const mid=(gate.x0+gate.x1)/2,wide=gate.x1-gate.x0,rust=mat('#e8742a',{roughness:.5}),pale=mat(cream,{roughness:.6})
   for(const x of [gate.x0-.6,gate.x1+.6]){
     add(new RoundedBoxGeometry(1.2,1.2,1.4,2,.06),rust,x,.6,63);add(new RoundedBoxGeometry(1,.2,1.2,2,.08),pale,x,1.27,63)
     add(new T.CylinderGeometry(.26,.26,9.5,16),steel,x,6.05,63);add(new T.CylinderGeometry(.42,.48,.3,16),iron,x,1.48,63)
     for(const y of [8.05,10.15])add(new T.CylinderGeometry(.38,.38,.34,16),iron,x,y,63)
     add(new T.SphereGeometry(.42,16,12),rust,x,11,63)
   }
   // The same block where the partition meets the pipe along the wall.
   for(const x of [-63,bay.x1+.7]){add(new RoundedBoxGeometry(1.4,1.44,1.4,2,.06),rust,x,.72,63);add(new RoundedBoxGeometry(1.1,.14,1.1,2,.06),pale,x,1.47,63)}
   for(const y of [8.05,10.15])add(new T.CylinderGeometry(.13,.13,wide+1.2,10).rotateZ(PI/2),steel,mid,y,63)
   add(new RoundedBoxGeometry(wide-1.6,2.9,.44,3,.16),rust,mid,9.1,63)
   const face=mat(0xffffff,{roughness:.6,map:paint(1024,176,(c,w,h)=>{
     c.fillStyle='#24485a';c.fillRect(0,0,w,h);c.strokeStyle=cream;c.lineWidth=6;c.strokeRect(12,12,w-24,h-24)
     c.fillStyle=cream;c.textAlign='center';c.textBaseline='middle';c.font='900 104px Arial, sans-serif';c.fillText('PHYSICS LAB',w/2,h/2+6,w-300)
     // An atom on either side.
     for(const u of [86,w-86]){c.lineWidth=6;c.strokeStyle=mustard;for(let k=0;k<3;k++){c.beginPath();c.ellipse(u,h/2,56,20,k*PI/3,0,2*PI);c.stroke()}c.fillStyle='#e8742a';c.beginPath();c.arc(u,h/2,11,0,2*PI);c.fill()}
   })})
   for(const s of [-1,1])add(new T.PlaneGeometry(wide-2.1,2.4),face,mid,9.1,63+s*.235,0,s<0?PI:0)
 }
 for(const [m,parts] of batches){
   const item=new T.Mesh(mergeGeometries(parts.map(g=>{for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name);return g})),m)
   item.castShadow=item.receiveShadow=m!==blob;if(m===blob)item.renderOrder=1
   scene.add(item)
 }
 // Somebody left an RC blimp flying: it circles under the lamps, above every plane.
 const blimp=new T.Group(),rotors=[]
 {
   const part=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);blimp.add(o);return o}
   const hull=mat(0xffffff,{roughness:.45,map:paint(1024,512,(c,w,h)=>{
     c.fillStyle=cream;c.fillRect(0,0,w,h);for(let i=0;i<8;i++){c.fillStyle=i%2?'#e8742a':cream;c.fillRect(i*w/8,0,w/8,h)}
     c.fillStyle='#2f8a86';c.fillRect(0,h*.34,w,h*.3);c.fillStyle=cream;c.fillRect(0,h*.325,w,h*.015);c.fillRect(0,h*.64,w,h*.015)
   })})
   const line=range(0,1,20).map(u=>new T.Vector2(3.1*sin(PI*u)**.62*(1.06-.22*u),8.6-17.2*u));part(new T.LatheGeometry(line,32).rotateX(-PI/2),hull)
   for(let k=0;k<4;k++){const s=new T.Shape([[0,0],[3.4,1.2],[3.4,3.4],[.6,3.6]].map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false}).rotateY(-PI/2).translate(.08,.7,4.2).rotateZ(k*PI/2+PI/4);part(g,paints[2])}
   part(new RoundedBoxGeometry(1.7,1.3,4.6,2,.4),paints[0],0,-3.4,-.4);part(new RoundedBoxGeometry(1.74,.5,2.4,1,.1),iron,0,-3.2,-1.2)
   for(const k of [-1,1]){part(new T.CylinderGeometry(.34,.34,1.3,14).rotateX(PI/2),steel,k*2,-3.3,.4);part(new T.CylinderGeometry(.1,.1,1.4,8).rotateZ(PI/2),steel,k*1.2,-3.3,.4);const r=part(new T.BoxGeometry(2.4,.26,.08),yellow,k*2,-3.3,1.14);rotors.push(r)}
   const lampOn=new T.MeshBasicMaterial({color:new T.Color(0xffd9a0).multiplyScalar(2)});part(new T.SphereGeometry(.3,12,8),lampOn,0,-3.4,-2.75)
   scene.add(blimp)
 }
 // Dust in the evening light.
 const dust=new T.BufferGeometry();dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:900},()=>[(rand()-.5)*126,rand()*24,(rand()-.5)*126]).concat(Array.from({length:900},()=>[hall.x0+rand()*(hall.x1-hall.x0),rand()*24,hall.z0+rand()*(hall.z1-hall.z0)])).flat(),3))
 const flecks=new T.Points(dust,mote(new T.PointsMaterial({size:.05,color:0xfff0c8,transparent:true,opacity:.5,depthWrite:false})));scene.add(flecks)
 const room=shed(scene);let time=0
 const drift=dt=>{
   time+=dt;room(time)
   const a=time*.085;blimp.position.set(43*cos(a),43.4+.7*sin(time*.6),36*sin(a));blimp.rotation.set(.03*sin(time*.6),-Math.atan2(36*cos(a),-43*sin(a))-PI/2,.05*sin(time*.4))
   rotors.forEach((r,i)=>{r.rotation.z=time*(i?-19:19)});flecks.position.set(.6*sin(time*.4),.3*sin(time*.6),.3*cos(time*.55))
 }
 return {scene,items:[],loose:[],train:second.train,props:gear.props,touch:gear.touch,spots:labSounds,solid:labHeight,height:labHeight,update(dt,x=0,z=0){follow(sun,x,z,17,32,-31);drift(dt);gear.update(dt,x,z);second.update(dt);tests?.update?.(dt);trials.update()}}
}
