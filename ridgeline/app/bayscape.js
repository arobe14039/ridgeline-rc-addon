// Draws the garage's second bay (bay.js): the painted floor with the race track
// on it, the cardboard and plywood along the way, and the camper van that is
// up on stands. The walls round it are in shed.js, the trials in stagescape.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {grain} from './surface.js'
import {bay,loop,loopLength,kickers,berm,HALF,bayHeight,lean,van,stands,pan,bayThings,vacuum} from './bay.js'
const {PI,sin,cos,min,max,floor,hypot,round}=Math
const cream='#f1e2be',mustard='#f0b23a',coral='#d9583a',ink='#33406b'

export function secondBay({scene,mat,paint,rand,add,shade,strip,arrow,tape,yellow,ply,wood,white,paints,steel,iron,kraft,lamplit}){
 const box=(m,x,y,z,w,h,d,r=.05,rx=0,ry=0,rz=0)=>add(new RoundedBoxGeometry(w,h,d,2,min(r,w/2.1,h/2.1,d/2.1)),m,x,y,z,rx,ry,rz)
 const rod=(m,x,y,z,r,h,rx=0,ry=0,rz=0,top=r,n=24)=>add(new T.CylinderGeometry(top,r,h,n),m,x,y,z,rx,ry,rz)
 const turned=(m,points,x,y,z,n=36,rx=0,ry=0,rz=0)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),m,x,y,z,rx,ry,rz)
 // ---- The floor -------------------------------------------------------------------------
 const X0=bay.x0,W=bay.x1+2-X0,D=128,K=12
 const map=paint(W*K,D*K,c=>{
   c.scale(K,K);c.translate(-X0,64)
   const fill=(color,x,z,w,h)=>{c.fillStyle=color;c.fillRect(x,z,w,h)}
   const text=(words,x,z,size,color,wide=40,turn=0)=>{c.save();c.translate(x,z);c.rotate(turn);c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font='900 '+size+'px sans-serif';c.fillText(words,0,0,wide);c.restore()}
   fill('#b9623f',X0,-64,W,D)
   // Poured in large slabs, each its own tone, then painted and worn.
   for(let i=0;i<6;i++)for(let j=0;j<4;j++)fill(['rgba(255,196,132,.10)','rgba(70,20,40,.09)','rgba(255,220,170,.03)'][(i*2+j)%3],X0+i*28,-64+j*32,28,32)
   for(let i=0;i<90;i++){c.fillStyle=i%2?'rgba(255,206,150,.05)':'rgba(70,20,46,.06)';c.beginPath();c.ellipse(X0+rand()*W,rand()*D-64,5+rand()*14,3+rand()*9,rand()*3,0,7);c.fill()}
   for(let i=1;i<6;i++)fill('rgba(74,28,40,.45)',X0+i*28-.12,-64,.24,D)
   for(let j=1;j<4;j++)fill('rgba(74,28,40,.45)',X0,-64+j*32-.12,W,.24)
   // Where a car would park, and where the van drips.
   c.strokeStyle='rgba(241,226,190,.55)';c.lineWidth=.8;c.strokeRect(van.x-52,van.z-22,104,44)
   for(let i=0;i<7;i++){c.fillStyle='rgba(38,22,40,.2)';c.beginPath();c.ellipse(pan.x+(rand()-.5)*9,pan.z+(rand()-.5)*8,1+rand()*3.4,1+rand()*2.4,rand()*3,0,7);c.fill()}
   // The two trials run over darker lanes along the walls.
   for(const [z,color,name] of [[-48,'#2f9a92','TOOL TIME'],[48,'#e0a02e','CRASH TEST']]){
     fill('rgba(58,24,52,.2)',72,z-13.6,150,27.2);for(const s of [-1,1]){fill(color,72,z+s*13.6-.25,150,.5)}
     text(name,146,z,7,'rgba(241,226,190,.5)',90)
   }
   // The track: kerbs in the bends, dark paint between cream lines.
   const way=(offset,width,color,from=0,to=loopLength)=>{c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.beginPath();let on=false;for(const p of [...loop,{...loop[0],distance:loopLength}]){if(p.distance<from||p.distance>to)continue;const x=p.x-p.dz*offset,z=p.z+p.dx*offset;on?c.lineTo(x,z):c.moveTo(x,z);on=true}c.stroke()}
   way(0,HALF*2+1.5,cream);way(0,HALF*2,ink);way(0,HALF*2-5,'rgba(120,140,210,.10)')
   const bend=loop.map((p,i)=>{const a=loop[(i+loop.length-3)%loop.length],b=loop[(i+3)%loop.length];return a.dx*b.dz-a.dz*b.dx})
   loop.forEach((p,i)=>{if(Math.abs(bend[i])<.12)return;const s=bend[i]>0?1:-1;way(s*(HALF+.35),1.3,floor(p.distance/2.6)%2?coral:'#f7ecd0',p.distance-.1,p.distance+1.35)})
   for(const s of [-1,1])way(s*(HALF-.45),.22,mustard)
   c.setLineDash([2.2,3]);way(0,.28,'rgba(241,226,190,.7)');c.setLineDash([])
   // The line, checkered across the lane.
   for(let k=0;k<13;k++)for(const r of [0,1,2])fill((k+r)%2?'#f7ecd0':'#20263c',100+r*.8-1.2,28-HALF+k*.8,.8,.8)
   text('START',93.5,28,2.4,cream,9,PI/2)
   text('BAY 2',69,-38,4,'rgba(241,226,190,.75)',20);text('GARAGE CIRCUIT',150,18.6,2.6,'rgba(241,226,190,.6)',50)
   for(const [x,z,color] of [[90,18,'#2f9a92'],[210,-52,mustard],[218,8,coral],[74,46,'#2f6fb8']])for(let i=0;i<9;i++){c.fillStyle=color;c.beginPath();const d=i?1.2+rand()*2.4:0,a=rand()*7;c.ellipse(x+d*cos(a),z+d*sin(a),i?.1+rand()*.3:.9,i?.1+rand()*.3:.7,a,0,7);c.fill()}
 })
 const floorMesh=new T.Mesh(new T.PlaneGeometry(W,D,8,8).rotateX(-PI/2),lamplit(grain(mat(0xffffff,{map,roughness:.62,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}),{scale:1.6,tone:.06,bump:.004,gloss:.25})))
 floorMesh.position.set(X0+W/2,-.002,0);floorMesh.receiveShadow=true;scene.add(floorMesh)
 // Two floors meet under a wide strip of tape.
 for(let z=-62;z<62;z+=8.2)strip(tape,X0,z,X0,min(62.4,z+7.9),1.2)

 // ---- Built along the track ------------------------------------------------------------------
 const at=s=>{
   s=(s+loopLength)%loopLength
   let i=min(loop.length-1,round(s/loopLength*loop.length))
   while(i>0&&loop[i].distance>s)i--
   while(i<loop.length-1&&loop[i+1].distance<=s)i++
   const p=loop[i],q=loop[(i+1)%loop.length],d=s-p.distance,k=d/((q.distance||loopLength)-p.distance),dx=p.dx+(q.dx-p.dx)*k,dz=p.dz+(q.dz-p.dz)*k,l=hypot(dx,dz)
   return {x:p.x+(q.x-p.x)*k,z:p.z+(q.z-p.z)*k,dx:dx/l,dz:dz/l}
 }
 const spot=(s,u)=>{const p=at(s);return [p.x-p.dz*u,p.z+p.dx*u]}
 // A strip that follows the track. `us` and `ss` are offsets across and along it,
 // height(u, s) its top. `skew` moves a row on, `wall` hangs one down to the floor.
 function lay(m,us,ss,height,{skew=()=>0,wall=false}={}){
   const P=[],U=[],I=[],n=us.length
   for(const s of ss)for(const [k,u] of us.entries()){const S=s+skew(u),[x,z]=spot(S,u),y=wall===(k?1:-1)?-.02:height(u,S);P.push(x,y,z);U.push(wall?y/8:u/8,S/26)}
   for(let i=1;i<ss.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j-1,b=a+1,c=a+n,d=c+1;I.push(a,b,d,a,d,c)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();add(g,m)
 }
 const range=(a,b,step)=>{const n=max(1,Math.ceil((b-a)/step));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)}
 // An arrow head painted or taped on the way, its point at s.
 const head=(s,u,height,wide=1.5)=>{for(const k of [-1,1])lay(yellow,range(k<0?u-wide:u,k<0?u:u+wide,.3),[s-.5,s-.25,s],(a,b)=>height(a,b)+.06,{skew:a=>-Math.abs(a-u)*.75})}
 // The bends in the east: bent plywood on painted ribs.
 {
   const rise=(u,s)=>{const t=(u+HALF)/(2*HALF);return lean(s)*t*t+.016},ss=range(berm.from+.6,berm.to-.6,1),inner=-HALF*.5
   lay(ply,range(inner,HALF,.8),ss,rise);lay(paints[1],[HALF,HALF+.02],ss,(u,s)=>rise(HALF,s),{wall:1})
   lay(tape,[HALF-.62,HALF-.14],ss,(u,s)=>rise(u,s)+.02);lay(white,[inner-.1,inner+.2],ss,(u,s)=>rise(u,s)+.02)
   for(let s=berm.from+5;s<berm.to-4;s+=4.4){const [x,z]=spot(s,HALF+.24),p=at(s),h=rise(HALF,s);if(h>.4)box(wood,x,h/2,z,.42,h,.46,.06,0,Math.atan2(p.dx,p.dz))}
   for(let s=berm.from+9;s<berm.to-6;s+=8)for(const d of [0,1.3])head(s+d,1.6,rise)
 }
 // Jumps and bumps. Their tops and sides come from the same line the tires feel.
 for(const {kind,at:from,half,line} of kickers){
   const end=line.at(-1)[0],height=(u,s)=>{const [x,z]=spot(s,max(-half+.01,min(half-.01,u)));return bayHeight(x,z)+.014}
   const ss=[...new Set([...range(from,from+end,kind==='table'||kind==='bridge'?1.6:.42),...line.map(([a])=>from+a)])].sort((a,b)=>a-b).filter((s,i,all)=>!i||s-all[i-1]>.02)
   const top={table:kraft,rollers:ply,cables:paints[1],bridge:ply}[kind],side={table:kraft,rollers:paints[0],cables:iron,bridge:paints[2]}[kind]
   lay(top,range(-half,half,1.1),ss,height)
   lay(side,[half,half+.015],ss,(u,s)=>height(half,s),{wall:1});lay(side,[-half-.015,-half],ss,(u,s)=>height(-half,s),{wall:-1})
   if(kind==='cables'){
     // A floor ramp for cables: rubber with a bright strip on every hump.
     for(let k=0;k<3;k++)lay(yellow,[-half+.3,half-.3],range(from+k*3.4+1.45,from+k*3.4+1.95,.25),(u,s)=>height(u,s)+.02)
     continue
   }
   for(const k of [-1,1])lay(tape,k>0?[half-.6,half-.12]:[-half+.12,-half+.6],ss,(u,s)=>height(u,s)+.02)
   if(kind==='rollers'){for(let k=0;k<5;k++)lay(k%2?white:yellow,range(-half+.8,half-.8,2),range(from+k*4.4+1.95,from+k*4.4+2.45,.25),(u,s)=>height(u,s)+.02);continue}
   for(const [a] of line.slice(1,-1))lay(tape,range(-half,half,2.2),[from+a-.22,from+a+.22],(u,s)=>height(u,s)+.022)
   for(const s of [1.8,3.1,4.4])for(const u of [-1.6,1.6])head(from+s,u,height,1.15)
   if(kind==='bridge'){
     // Handrails of dowel, low enough to look over.
     for(const k of [-1,1])for(const a of [4,8,11,14,18]){const [x,z]=spot(from+a,k*(half-.05)),y=height(0,from+a);rod(wood,x,y+.42,z,.09,.9);add(new T.SphereGeometry(.15,14,10),paints[2],x,y+.92,z)}
   }
 }

 // ---- The camper van --------------------------------------------------------------------------
 const enamel=(color,rough=.34)=>grain(mat(color,{roughness:rough}),{scale:.7,tone:.05,bump:.002,gloss:.2})
 const red=enamel(0xd0553a),milk=enamel(0xf3e6c8),dark=mat(0x2a2a33,{roughness:.8}),glass=mat(0x24384c,{roughness:.12,metalness:.3}),chrome=mat(0xdfe3e8,{metalness:.9,roughness:.2}),navy=mat(0x35496f,{roughness:.6}),rust=mat(0x9a5a3a,{roughness:.8}),copper=mat(0xc9793f,{metalness:.7,roughness:.35})
 const glow=c=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(1.8)})
 {
   const {x,z,long:L,wide:B,low,top}=van,big=(m,X,Y,Z,w,h,d,r,n=8)=>add(new RoundedBoxGeometry(w,h,d,n,r),m,X,Y,Z)
   // Two halves of the body, the belt line between them and a gutter under the roof.
   big(red,x,low+9.4,z,L*2,17.6,B*2,6.4);big(milk,x,low+22.6,z,L*2-4.4,23,B*2-3.2,7.6)
   big(chrome,x,low+17.4,z,L*2-.6,.9,B*2+.5,.44,3);big(milk,x,low+18.6,z,L*2-2.6,2.2,B*2-1,1.08,4)
   // Windows with bright frames, and curtains behind them.
   const pane=(X,Z,w,ry=0)=>{const h=8.6,y=low+25,off=.55
     const s=(m,r,d,t)=>{const g=new RoundedBoxGeometry(w+t,h+t,d,3,r);add(g,m,X,y,Z,0,ry)}
     s(chrome,1.5,1.1,1.3);s(glass,1.2,1.3,0)
     for(const k of [-1,1])for(let i=0;i<4;i++)add(new T.CylinderGeometry(.42,.42,h-1,8),paints[1],X+cos(ry)*k*(w/2-1-i*.8)+sin(ry)*off,y,Z-sin(ry)*k*(w/2-1-i*.8)+cos(ry)*off)
   }
   for(const k of [-1,1])for(const [i,w] of [[-31,15],[-11.5,17],[9,17],[29.5,17]])pane(x+i,z+k*(B-1.35),w,k>0?0:PI)
   // The front looks at the mat. Two panes, a painted V, lamps, a badge and a bumper.
   const F=x-L
   for(const k of [-1,1]){
     add(new RoundedBoxGeometry(1.2,9.4,14.4,3,1.2),chrome,F+2.05,low+25,z+k*7.7);add(new RoundedBoxGeometry(1.3,8.4,13.4,3,1),glass,F+1.95,low+25,z+k*7.7)
     // Wipers rest against the glass.
     add(new T.CylinderGeometry(.14,.14,8,8),iron,F+1.2,low+22.6,z+k*6.4,k*1.05)
     // Lamps in chrome rings with a warm bulb behind ribbed glass.
     turned(chrome,[[0,0],[3.5,0],[3.7,.6],[3.2,1.1],[2.9,.8]],F+.3,low+10,z+k*12,44,0,0,PI/2)
     turned(glow(0xffe2ae),[[2.95,.7],[2.4,1.3],[1.3,1.7],[0,1.8]],F+.3,low+10,z+k*12,36,0,0,PI/2)
     turned(chrome,[[0,0],[1.2,0],[1.2,.5]],F+.4,low+16,z+k*12.6,24,0,0,PI/2);turned(glow(0xf08a2a),[[1,.4],[.7,1],[0,1.2]],F+.4,low+16,z+k*12.6,20,0,0,PI/2)
   }
   {
     // A wide mouth of a grille between the lamps, and a badge with a mountain on it.
     add(new RoundedBoxGeometry(1.6,8.4,31.4,5,.8).translate(F-.1,low+10,z),milk);add(new RoundedBoxGeometry(1.2,5.4,14.6,4,.6),chrome,F-.55,low+10,z);add(new RoundedBoxGeometry(1.2,4.6,13.8,4,.5),dark,F-.7,low+10,z)
     for(let i=0;i<5;i++)rod(chrome,F-1.25,low+8.4+i*.8,z,.2,13.4,PI/2)
     const peak=new T.Shape([[-2.6,-1.3],[-.9,1.3],[0,.2],[.8,1],[2.6,-1.3]].map(p=>new T.Vector2(...p)))
     turned(chrome,[[0,0],[2.1,0],[2.2,.4],[1.8,.6],[0,.5]],F+.1,low+16.2,z,40,0,0,PI/2);add(new T.ExtrudeGeometry(peak,{depth:.3,bevelEnabled:false}).scale(.55,.8,1).rotateY(-PI/2),paints[0],F-.4,low+16.2,z)
   }
   for(const e of [-1,1]){
     big(chrome,x+e*(L+.6),low+2.6,z,2.2,3.4,B*2+1.4,1.05,4);for(const k of [-1,1])big(chrome,x+e*(L+1.3),low+3.4,z+k*10,1.8,5.6,2.2,.85,4)
     for(const k of [-1,1])if(e>0){turned(glow(0xe04a34),[[1.7,0],[1.6,.8],[.9,1.2],[0,1.3]],x+L-.3,low+12,z+k*14,28,0,0,-PI/2);turned(chrome,[[0,0],[2.1,0],[2.1,.4],[1.7,.5]],x+L-.35,low+12,z+k*14,30,0,0,-PI/2)}
   }
   add(new RoundedBoxGeometry(1,9.4,22,3,1.2),chrome,x+L-2.05,low+25,z);add(new RoundedBoxGeometry(1.1,8.4,21,3,1),glass,x+L-1.95,low+25,z)
   // Seams of the doors: wide, faint and a shade darker than the paint.
   const seam=mat(0xa8412c,{roughness:.6})
   for(const k of [-1,1]){
     for(const i of [-40.4,-20.6,-1.2,19.4])box(seam,x+i,low+9.6,z+k*(B-.06),.42,14.6,.4,.1)
     for(const i of [-22.8,-4])box(chrome,x+i,low+13.6,z+k*(B+.3),3.4,.8,.7,.3)
     // Open arches: the wheels are off. A drum with its studs waits in each.
     for(const i of [-28.5,28.5]){
       const lip=new T.Shape();lip.absarc(0,0,9.3,0,PI,false);lip.absarc(0,0,8,PI,0,true)
       add(new T.ExtrudeGeometry(lip,{depth:6.2,bevelEnabled:true,bevelSize:.25,bevelThickness:.3,bevelSegments:3,curveSegments:30}).translate(0,0,-6),red,x+i,low+.4,z+k*(B+.3),0,k>0?0:PI)
       add(new T.CylinderGeometry(8.1,8.1,.3,48,1,false,PI/2,PI).rotateX(PI/2),dark,x+i,low+.4,z+k*(B+.1))
       turned(iron,[[0,0],[4.6,0],[4.8,.5],[4.8,2.2],[4.2,2.8],[1.6,2.8],[1.4,3.8],[0,3.8]],x+i,low+1.6,z+k*(B-1.6),40,k*PI/2)
       for(let j=0;j<5;j++){const a=j*2*PI/5;rod(copper,x+i+2.9*cos(a),low+1.6+2.9*sin(a),z+k*(B+1.4),.3,1.2,PI/2)}
     }
   }
   // On the roof: a rack with a surfboard, a trunk and a rolled mat.
   for(const k of [-1,1])rod(chrome,x+6,top+.9,z+k*13,.35,58,0,0,PI/2);for(let i=0;i<7;i++){rod(wood,x-21+i*9,top+1,z,.5,27,PI/2);for(const k of [-1,1])rod(chrome,x-21+i*9,top,z+k*13,.3,1.8)}
   {
     const g=new T.SphereGeometry(1,40,16).scale(23,.8,4.3),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getX(i)/23;p.setZ(i,p.getZ(i)*(1.06-.3*t));p.setY(i,p.getY(i)+t*t*1.1)}g.computeVertexNormals()
     add(g,paints[0],x+4,top+2.4,z+6.6);box(milk,x+4,top+3.18,z+6.6,38,.14,.9,.05)
     box(wood,x+18,top+4.4,z-5.4,13,6,9.4,.6);for(const i of [-4,4])box(iron,x+18+i,top+4.5,z-5.4,1,6.3,9.7,.2);box(copper,x+18,top+5.6,z-.5,2,1.4,.5,.2)
     rod(paints[2],x-3,top+4,z-6,2.7,16,0,0,PI/2);for(const i of [-5,5])rod(yellow,x-3+i,top+4,z-6,2.78,1,0,0,PI/2)
   }

   // Underneath, where the track goes: frame, driveline, exhaust and tank.
   const Y=low
   box(dark,x,Y+.3,z,L*2-9,.8,B*2-7,.3)
   for(const k of [-1,1])box(navy,x,Y-.5,z+k*9.4,L*2-12,1.7,2.1,.3);for(const i of [-36,-14,4,22,37])box(navy,x+i,Y-.3,z,1.7,1.3,18,.25)
   for(const i of [-28.5,28.5]){rod(iron,x+i,Y-.5,z,1,30,PI/2);add(new T.SphereGeometry(2.9,28,20).scale(1,.86,1.1),paints[4],x+i,Y-.7,z);for(const k of [-1,1])for(let j=0;j<5;j++)box(steel,x+i,Y+.1-j*.32,z+k*12.4,17-j*3,.28,1.7,.1)}
   rod(steel,x+2,Y-.8,z,.75,51,0,0,PI/2);for(const i of [-22,26])add(new T.SphereGeometry(1.3,18,14),copper,x+i,Y-.8,z)
   rod(copper,x+10,Y-1,z-5.6,.6,64,0,0,PI/2);rod(steel,x+20,Y-1.3,z-5.6,2.1,15,0,0,PI/2);rod(chrome,x+45.5,Y-1,z-5.6,.85,7,0,0,PI/2)
   box(paints[1],x+13,Y-1.2,z+5.4,14,3,6,1);for(const i of [-3.4,3.4])box(steel,x+13+i,Y-1.25,z+5.4,.8,3.2,6.3,.15)
   // The sump, with the plug that drips.
   box(iron,pan.x,Y-.9,pan.z,7,2.8,5,.9);rod(copper,pan.x,Y-2.5,pan.z,.5,.6,0,0,0,.5,6)
 }
 for(const [i,[x,z]] of stands.entries()){
   const m=paints[[2,1,1,2][i]]
   shade(x,z,8,8);turned(m,[[2.35,0],[2.4,.35],[2.15,.5],[1.75,2.4],[1.2,5.2],[1.15,6.4],[.85,6.5],[0,6.5]],x,0,z,40);rod(steel,x,8.7,z,.62,5.4);for(let k=0;k<5;k++)add(new T.TorusGeometry(.64,.07,6,24),iron,x,6.9+k*.8,z,PI/2)
   box(m,x,11.6,z,2.8,.8,2,.3);for(const k of [-1,1])box(m,x+k*1.15,12,z,.5,.9,2,.2);rod(iron,x+1.1,6,z+.8,.2,3,PI/2,.4);add(new T.TorusGeometry(2.3,.07,6,40),yellow,x,.42,z,PI/2)
 }
 // The pan under the drip, and a lamp on a hook that swings over the track.
 shade(pan.x,pan.z,pan.r*2.8,pan.r*2.8);turned(steel,[[0,.05],[pan.r-.3,.05],[pan.r-.2,pan.h],[pan.r,pan.h],[pan.r-.05,.1],[pan.r-.3,0]],pan.x,0,pan.z);add(new T.CircleGeometry(pan.r-.32,36),mat(0x1c1620,{roughness:.12}),pan.x,pan.h*.55,pan.z,-PI/2)

 // ---- Round about ------------------------------------------------------------------------------
 const rubber=mat(0x2f2e36,{roughness:.88})
 const tire=(x,y,z,R=4.2)=>{turned(rubber,[[R*.62,0],[R*.94,.05],[R,.4],[R,1.7],[R*.94,2.05],[R*.62,2.1],[R*.55,1.7],[R*.55,.4],[R*.62,0]],x,y,z,48);turned(milk,[[R*.55,.3],[R*.57,1.8],[R*.44,1.5],[R*.2,1.5],[0,1.6]],x,y,z,40);turned(chrome,[[R*.24,1.4],[R*.2,2],[0,2.2]],x,y,z,30);add(new T.TorusGeometry(R*.8,.09,6,48),white,x,y+2.06,z,PI/2)}
 for(const [kind,x,z,r,h,turn] of bayThings){
   shade(x,z,r*2.9,r*2.9)
   if(kind==='wheel'){if(turn)continue;for(const [i,d] of [[0,0],[1,.5]])tire(x+d,i*2.1,z+d*.8,6.2)}
   else if(kind==='stack'){const n=round(h/1.1);for(let i=0;i<n;i++){const c=[paints[2],white][i%2];add(new T.TorusGeometry(r*.68,r*.24,14,36).scale(1,1,.9),i%3===2?rubber:c,x+.12*sin(i*3),.56+i*h/n,z+.12*cos(i*2),PI/2)}}
   else if(kind==='creeper'){
     // Off to one side, ready for the next look at the sump.
     const c=cos(turn),s=sin(turn),put=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
     for(const [u,v,w,d,m] of [[0,0,3,5,paints[2]],[0,-2,2.2,1,navy]]){const [X,Z]=put(u,v);box(m,X,v?1.12:.8,Z,w,v?.3:.42,d,.14,0,turn)}
     for(const u of [-1.1,1.1])for(const v of [-2,2]){const [X,Z]=put(u,v);rod(iron,X,.3,Z,.3,.3,0,turn,PI/2)}
   }else if(kind==='chest'){
     box(paints[2],x,h/2,z,5.4,h-.4,5.4,.5,0,turn);for(let i=0;i<4;i++)for(const k of [0,PI]){const a=turn+k;box(paints[2],x+2.75*sin(a),1.1+i*1.5,z+2.75*cos(a),4.8,1.3,.3,.12,0,a);box(chrome,x+2.95*sin(a),1.5+i*1.5,z+2.95*cos(a),3.2,.24,.24,.1,0,a)}
     box(iron,x,h,z,5.6,.4,5.6,.15,0,turn);rod(steel,x+.6,h+.4,z,.3,4,PI/2,turn+.6);rod(paints[0],x-1,h+.7,z-.8,.55,2.2,PI/2,.4)
   }else if(kind==='bucket'){
     turned(paints[0],[[0,0],[r*.76,0],[r*.98,h*.92],[r*1.04,h*.94],[r*1.04,h],[r*.92,h],[r*.72,.3],[0,.3]],x,0,z,40);add(new T.TorusGeometry(r*1.02,.1,8,36,PI),steel,x,h*.9,z,0,.7,.25)
     for(const [a,m] of [[.3,yellow],[1.7,white],[3.4,paints[2]]])box(m,x+r*.5*cos(a),h+.1,z+r*.5*sin(a),r*.9,.9,r*.7,.35,.3,a,.2)
   }else if(kind==='jug'){
     box(paints[1],x,h*.42,z,r*1.7,h*.84,r*1.1,.6,0,turn);rod(iron,x+.7,h*.9,z,.55,.8);add(new T.TorusGeometry(.8,.24,8,24,PI),paints[1],x-.8,h*.82,z,0,turn);box(white,x,h*.42,z,r*1.2,h*.34,r*1.14,.1,0,turn)
   }
 }

 // ---- What moves -------------------------------------------------------------------------------
 const part=(into,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;into.add(o);return o}
 // A floor robot sweeps the end of the bay, turns and sweeps back.
 const robot=new T.Group(),solid={x:vacuum.x,z:vacuum.z0,r:vacuum.r,y0:-.2,y1:vacuum.h,vx:0,vz:0,mass:3},brushes=[]
 {
   const {r,h}=vacuum
   part(robot,new T.LatheGeometry([[0,.2],[r-.2,.2],[r,.45],[r,h*.72],[r-.25,h*.9],[0,h*.94]].map(p=>new T.Vector2(...p)),48),milk)
   part(robot,new T.TorusGeometry(r-.02,.13,8,48).rotateX(PI/2),paints[2],0,h*.5,0);part(robot,new T.CylinderGeometry(.75,.75,.3,30),paints[0],0,h*.98,0)
   part(robot,new T.TorusGeometry(.42,.07,8,28).rotateX(PI/2),glow(0x9ff0c8),0,h*1.09,0);for(const k of [-1,1])part(robot,new T.SphereGeometry(.17,14,10),glow(0xffe2ae),k*.8,h*.62,-r+.12)
   for(const k of [-1,1]){const b=new T.Group();for(let i=0;i<3;i++){const g=part(b,new T.BoxGeometry(.12,.05,1.5),yellow,0,0,0);g.rotation.y=i*PI/3}b.position.set(k*1.7,.1,-1.7);robot.add(b);brushes.push(b)}
   scene.add(robot)
 }
 const lampAt=new T.Group();lampAt.position.set(136,van.low-.6,-8)
 part(lampAt,new T.CylinderGeometry(.06,.06,2,6),iron,0,-1,0);part(lampAt,new T.LatheGeometry([[.4,-.4],[1.2,-1.6],[1.3,-1.6],[.5,-.3],[.3,0]].map(p=>new T.Vector2(...p)),30),paints[1],0,-1.9,0);part(lampAt,new T.SphereGeometry(.6,18,14),glow(0xffd9a0),0,-3.1,0);scene.add(lampAt)
 // The ceiling fan, slow enough to count its blades.
 const fan=new T.Group();fan.position.set(90,52,-1)
 part(fan,new T.CylinderGeometry(.5,.5,10,14),chrome,0,5,0);part(fan,new T.LatheGeometry([[0,-1.6],[2,-1.4],[2.6,-.4],[2.4,.8],[0,1]].map(p=>new T.Vector2(...p)),36),milk);for(let i=0;i<5;i++){const b=part(fan,new RoundedBoxGeometry(13,.35,3.4,3,.17).rotateX(.16).translate(9,0,0),i%2?paints[0]:wood);b.rotation.y=i*2*PI/5}scene.add(fan)
 const drop=part(scene,new T.SphereGeometry(.16,12,10),mat(0x1c1620,{roughness:.15}),pan.x,0,pan.z),ripple=part(scene,new T.TorusGeometry(1,.04,6,32).rotateX(PI/2),mat(0x5a4a58,{roughness:.2}),pan.x,pan.h*.57,pan.z);ripple.castShadow=false
 const {z0,z1}=vacuum,ride=z1-z0,TURN=1.6,PACE=3.2,half=ride/PACE+TURN
 let time=0
 return {train:[solid],update(dt){
   time+=dt;fan.rotation.y=time*.9
   const k=(time/half)%2,back=k>=1,t=(k%1)*half,going=t<ride/PACE,u=min(1,t/(ride/PACE)),spin=going?0:(t-ride/PACE)/TURN
   solid.z=back?z1-ride*u:z0+ride*u;solid.vz=going?back?-PACE:PACE:0
   robot.position.set(solid.x,0,solid.z);robot.rotation.y=(back?0:PI)+PI*spin*spin*(3-2*spin);brushes.forEach((b,i)=>{b.rotation.y=time*(i?-9:9)})
   lampAt.rotation.set(.12*sin(time*1.3),0,.1*sin(time*1.05+1))
   const f=time%2.6,fall=max(0,f-1.2),y=van.low-2.9-9*fall*fall;drop.visible=y>pan.h*.55;drop.position.y=y;drop.scale.setScalar(min(1,f/1.1))
   const since=(f-2.19+2.6)%2.6;ripple.visible=since<1;ripple.scale.setScalar(.2+since*2.4)
 }}
}
