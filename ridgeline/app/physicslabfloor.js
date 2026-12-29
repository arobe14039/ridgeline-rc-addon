// The painted floor of the Physics Lab (physicslab.js): a lane with its name for
// every station, distances, ice and wet patches and the open field. Every place
// comes from the layout. One soft picture holds the paint and its wear. All lines and
// letters are one flat mesh over it, which stays crisp from close by.
import * as T from './node_modules/three/build/three.module.js'
import {grain} from './surface.js'
import {layout,hall,gate} from './physicslab.js'
const {PI,sin,cos,min,max,ceil,floor,hypot,round}=Math
const cream='#f1e2be',mustard='#f0b23a',coral='#d9583a',ink='#1b2440',lane='#162452'
export const groupColors={flat:cream,air:mustard,grip:'#58a9c4',grades:'#2f9a92',sides:'#e0a02e',steps:'#d9583a',bumps:'#a4527c',jumps:'#e8742a',drops:'#4f83cf',curved:'#7a9f4c',walls:'#c4402f',loose:'#c98f4e'}
const LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789°.-/'

export function physicsFloor({scene,mat,paint,lamplit,strip,tape}){
 // Its own dice, so that nothing else on the course moves when the floor changes.
 let seed=4711
 const dice=()=>(seed=seed*16807%2147483647)/2147483647
 // ---- The paint --------------------------------------------------------------------------
 const X0=hall.x0-1.7,X1=hall.x1+2,Z0=hall.z0,Z1=hall.z1+2,W=X1-X0,D=Z1-Z0,K=5,NORTH=max(...layout.stations.filter(s=>!s.start.yaw).map(s=>s.start.z))+1
 const map=paint(round(W*K),round(D*K),c=>{
   c.scale(K,K);c.translate(-X0,-Z0)
   const fill=(color,x,z,w,h)=>{c.fillStyle=color;c.fillRect(x,z,w,h)}
   fill('#2f4688',X0,Z0,W,D)
   // Rolled on in large fields, each its own tone, then worn. The lanes stand on a deeper blue.
   for(let i=0;i<8;i++)for(let j=0;j<4;j++)fill(['rgba(120,150,235,.07)','rgba(10,14,50,.09)','rgba(150,160,220,.02)'][(i*2+j)%3],X0+i*W/8,Z0+j*D/4,W/8,D/4)
   fill('rgba(14,18,58,.2)',X0,Z0,W,NORTH-Z0)
   for(let i=0;i<120;i++){c.fillStyle=i%2?'rgba(150,176,250,.03)':'rgba(10,12,46,.045)';c.beginPath();c.ellipse(X0+dice()*W,Z0+dice()*D,6+dice()*16,3+dice()*9,dice()*3,0,7);c.fill()}
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const ground=new T.Mesh(new T.PlaneGeometry(W,D,16,8).rotateX(-PI/2),lamplit(grain(mat(0xffffff,{map,roughness:.66}),{scale:1.6,tone:.03,bump:.003,gloss:.08})))
 ground.position.set((X0+X1)/2,-.002,(Z0+Z1)/2);ground.receiveShadow=true;scene.add(ground)

 // ---- Letters --------------------------------------------------------------------------------
 // One of each in a small picture. The first square is solid: shapes take their paint there.
 const CW=128,CH=128,COLS=8,SIZE=112,glyphs={},sheetW=CW*COLS,sheetH=CH*ceil((LETTERS.length+1)/COLS)
 let cap=.72
 const type=paint(sheetW,sheetH,c=>{
   c.fillStyle='#000';c.fillRect(0,0,sheetW,sheetH);c.fillStyle='#fff';c.fillRect(0,0,CW,CH)
   c.font='900 '+SIZE+'px sans-serif';c.textBaseline='alphabetic'
   cap=(c.measureText('H').actualBoundingBoxAscent||SIZE*.72)/SIZE
   for(const [i,l] of [...LETTERS].entries()){
     const x=(i+1)%COLS*CW,y=floor((i+1)/COLS)*CH,w=c.measureText(l).width,k=min(1,(CW-20)/w)
     // A little soft, so that the shader can cut a smooth edge at any distance.
     for(let j=0;j<12;j++){c.save();c.globalCompositeOperation='lighter';c.fillStyle='#161616';c.translate(x+10+1.7*cos(j*PI/6),y+CH-20+1.7*sin(j*PI/6));c.scale(k,1);c.fillText(l,0,0);c.restore()}
     glyphs[l]={wide:w/SIZE,u0:(x+8)/sheetW,u1:(x+12+w*k)/sheetW,edge:2/k/SIZE,v0:1-(y+CH-20-SIZE*cap-5)/sheetH,v1:1-(y+CH-20+5)/sheetH}
   }
 })
 type.colorSpace=T.NoColorSpace;type.wrapS=type.wrapT=T.ClampToEdgeWrapping

 // ---- The mesh ------------------------------------------------------------------------------
 // Drawn in the order it is laid, without writing depth, so layers never flicker.
 // area: place within a shape and its half size, for smooth edges. gloss: roughness.
 const P=[],C=[],U=[],A=[],G=[],tone=new T.Color(),SOLID=[.5*CW/sheetW,1-.5*CH/sheetH]
 const corner=(x,z,color,alpha,gloss,area=[0,0,1e3,1e3],uv=SOLID)=>{tone.set(color);P.push(x,0,z);C.push(tone.r,tone.g,tone.b,alpha);U.push(...uv);A.push(...area);G.push(gloss)}
 // Four corners in a ring, laid so that they face up whichever way they go round.
 const quad=points=>{const [a,b,c]=points,up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0;for(const i of up?[0,1,2,0,2,3]:[0,2,1,0,3,2])corner(...points[i])}
 // A place of its own: at(right, ahead) seen by a driver at x, z who looks along yaw.
 const frame=(x,z,yaw=0)=>(u,d)=>[x+u*cos(yaw)-d*sin(yaw),z-u*sin(yaw)-d*cos(yaw)]
 const world=(u,d)=>[u,d]
 const EDGE=.35
 // From a to b on one axis and c to d on the other.
 const rect=(at,a,b,c,d,color,alpha=1,gloss=.82)=>{
   const w=(b-a)/2,h=(d-c)/2,m=(a+b)/2,n=(c+d)/2
   quad([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const u=i*(w+EDGE),v=j*(h+EDGE);return [...at(m+u,n+v),color,alpha,gloss,[u,v,w,h]]}))
 }
 const line=(x,z,X,Z,width,color,alpha=1,gloss=.82)=>{const l=hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l;rect((s,o)=>[x+u*s-v*o,z+v*s+u*o],0,l,-width/2,width/2,color,alpha,gloss)}
 const outline=(at,a,b,c,d,w,color,alpha=1)=>{rect(at,a,b,c,c+w,color,alpha);rect(at,a,b,d-w,d,color,alpha);rect(at,a,a+w,c+w,d-w,color,alpha);rect(at,b-w,b,c+w,d-w,color,alpha)}
 const ring=(x,z,r,width,color,alpha=1,from=0,to=2*PI,n=ceil((to-from)*max(6,r*1.1+6)))=>{
   const h=width/2,e=min(EDGE,r-h)
   for(let i=0;i<n;i++){const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;quad([[a,-1],[b,-1],[b,1],[a,1]].map(([t,s])=>{const o=s*(h+e);return [x+(r+o)*cos(t),z+(r+o)*sin(t),color,alpha,.82,[o,0,h,1e3]]}))}
 }
 const disc=(x,z,r,color,alpha,gloss=.82,n=40,flat=1,turn=0)=>{for(let i=0;i<n;i+=2)quad([null,i,i+1,i+2].map(k=>{if(k===null)return [x,z,color,alpha,gloss];const a=k*2*PI/n,u=r*cos(a),v=r*flat*sin(a);return [x+u*cos(turn)-v*sin(turn),z+u*sin(turn)+v*cos(turn),color,alpha,gloss]}))}
 // Any convex shape, cut off at the rim of a rectangle.
 const shape=(points,[x0,z0],[x1,z1],color,alpha=1,gloss=.82)=>{
   for(const [k,edge,s] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){
     const out=[]
     points.forEach((p,i)=>{const q=points[(i+1)%points.length],a=(p[k]-edge)*s,b=(q[k]-edge)*s;if(a>=0)out.push(p);if(a>=0!==b>=0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}})
     points=out
   }
   for(let i=1;i<points.length-1;i+=2)quad([points[0],points[i],points[i+1],points[i+2]??points[i+1]].map(p=>[...p,color,alpha,gloss]))
 }
 // Mustard and ink, along the rim of something to watch out for.
 const hazard=(x0,x1,z0,z1)=>{
   const h=(z1-z0)/2,w=(x1-x0)/2
   rect(world,x0,x1,z0,z1,mustard)
   const long=max(w,h)*2,wide=min(w,h)*2,across=w>h
   for(let s=-wide;s<long;s+=1.8){const p=[[s,0],[s+.9,0],[s+.9+wide,wide],[s+wide,wide]];shape(p.map(([a,b])=>across?[x0+a,z0+b]:[x0+b,z0+a]),[x0,z0],[x1,z1],ink)}
 }
 // Letters of height h between ahead d and d+h, no wider than `wide`. align: -1 left, 0 middle, 1 right.
 const measure=(words,size)=>[...words].reduce((s,l)=>s+(glyphs[l]?.wide??.32)+.05,-.05)*size
 const text=(at,words,u,d,h,color,{wide=1e3,align=0,alpha=1,tall=1.25}={})=>{
   words=words.toUpperCase()
   let size=h/cap/tall,l=measure(words,size)
   if(l>wide){const k=max(.62,wide/l);size*=k;if(l*k>wide){const small=wide/l/k;size*=small;const was=h;h*=small;d+=(was-h)/2}l=measure(words,size)}
   let x=u-l*(align+1)/2
   const slack=5/SIZE/cap*h
   for(const c of words){
     const g=glyphs[c];if(!g){x+=.37*size;continue}
     const a=x-g.edge*size,b=x+(g.wide+g.edge)*size
     quad([[a,d-slack,g.u0,g.v1],[b,d-slack,g.u1,g.v1],[b,d+h+slack,g.u1,g.v0],[a,d+h+slack,g.u0,g.v0]].map(([i,j,p,q])=>[...at(i,j),color,alpha,.82,[0,0,1e3,1e3],[p,q]]))
     x+=(g.wide+.05)*size
   }
 }

 // ---- What a station needs ---------------------------------------------------------------------
 const {stations,solids,loose,surfaces,field}=layout,BACK=1,FRONT=1.5,RING=1.5
 const corners=s=>s.vertices??[-1,1].flatMap(i=>[-1,1].map(k=>{const [w,,d]=s.size??(s.axis==='x'?[s.height,0,s.radius*2]:[s.radius*2,0,s.radius*2]);return [s.center[0]+i*w/2,s.center[1]+(s.size?.[1]??s.radius)/2,s.center[2]+k*d/2]}))
 const points=s=>[...solids.filter(o=>s.solids.includes(o.id)).flatMap(corners),...loose.filter(o=>o.station===s.id).map(o=>[o.start.x,0,o.start.z+RING]),...surfaces.filter(o=>o.station===s.id).flatMap(o=>[[o.min[0],0,o.max[1]],[o.max[0],0,o.max[1]]])]
 const ahead=(s,[x,,z])=>-(x-s.start.x)*sin(s.start.yaw)-(z-s.start.z)*cos(s.start.yaw)
 // The number that a station stands for, and its name without it.
 const names=s=>{
   const found=s.name.match(/[\d.]+°?/)?.[0],grip=surfaces.find(o=>o.station===s.id)?.grip,mass=loose.find(o=>o.station===s.id)?.mass
   const value=found??(grip?'GRIP '+grip:mass?mass+' KG':s.group==='curved'||s.group==='bumps'&&s.radius?'R '+s.radius:s.degrees?s.degrees+'°':s.under??s.height??(s.count?s.count+'':s.radius?'R '+s.radius:''))
   return [String(value),(found?s.name.replace(found,''):s.name).replace(/ at\s*$/,'').replace(/ a /,' ').trim()]
 }
 const light=c=>{tone.set(c);return tone.r*.3+tone.g*.6+tone.b*.1>.3}
 const start=(at,half,color)=>{
   // Checkers across the lane, and an open box to stand in.
   const n=2*round(half/.5),w=half*2/n
   for(let k=0;k<n;k++)for(const r of [0,1])rect(at,-half+k*w,-half+k*w+w,FRONT+r*.32,FRONT+r*.32+.32,(k+r)%2?ink:cream)
   for(const s of [-1,1]){rect(at,s*1.5-.09,s*1.5+.09,-BACK,FRONT-.25,color);rect(at,s>0?.9:-1.5,s>0?1.5:-.9,-BACK,-BACK+.18,color)}
 }

 // ---- The lanes ----------------------------------------------------------------------------------
 const rows=stations.filter(s=>s.group!=='flat'&&!s.strip&&s.id!=='wall-angled').sort((a,b)=>b.start.z-a.start.z)
 for(const s of rows){
   const color=groupColors[s.group]??cream,{min:[x0,,z0],max:[x1]}=s.clear,{x,z,yaw}=s.start,at=frame(x,z,yaw),half=(x1-x0)/2,own=points(s)
   const near=min(...own.map(p=>ahead(s,p)))-(s.id==='post'?RING-s.radius:0),past=max(...own.map(p=>ahead(s,p)))
   const patch=surfaces.filter(o=>o.station===s.id),bend=s.exit,end=bend?near:yaw?past:patch.length?near-.5:z-z0
   // Lanes one behind the other are one strip: each starts where the last ends.
   rect(at,-half,half,-BACK,end,lane,.92)
   for(const k of [-1,1]){const o=half-.16,i=half-.5;rect(at,min(k*o-.16,k*o+.16),k*o+.16,-BACK,end,color);rect(at,k*i-.05,k*i+.05,-BACK,end,cream)}
   start(at,half-.62,cream)
   const room=near-FRONT-.64,[value,word]=names(s),k=min(1.55,room/4.5),plate=1.75*k,big=value?2*k:0,gap=min(1,(room-plate-big)/3),at0=FRONT+.64,wide=half*2-1.5
   if(value)text(at,value,0,at0+gap,big,cream,{wide:wide-.5})
   const base=at0+(value?gap*2+big:gap)
   rect(at,-half+.62,half-.62,base,base+plate,color)
   text(at,word,0,base+plate*.17,plate*.66,light(color)?ink:cream,{wide:wide-.5})
   if(bend){
     // Out of the bend, back to the field.
     const out=frame(bend.x,bend.z,PI),far=13
     rect(out,-half,half,0,far,lane,.92)
     for(const k of [-1,1]){const o=half-.16,i=half-.5;rect(out,k*o-.16,k*o+.16,0,far,color);rect(out,k*i-.05,k*i+.05,0,far,cream)}
     for(let d=2;d<far-2;d+=3)chevron(out,0,d,1.5,color)
     rect(out,-half,half,far-.3,far,cream)
   }
   // How far it flew: from the edge it leaves.
   if(s.group==='jumps'||s.group==='drops'){
     const top=max(...own.map(p=>p[1])),lip=max(...own.filter(p=>p[1]>top-.001).map(p=>ahead(s,p)))
     for(let d=5;lip+d<end-1;d+=5){
       const strong=d%10===0;rect(at,-half+.62,half-.62,lip+d-(strong?.13:.07),lip+d+(strong?.13:.07),strong?color:cream)
       text(at,String(d),strong?0:-half+1,lip+d+.4,strong?1.7:1,cream,{align:strong?0:-1})
     }
   }
 }
 function chevron(at,u,d,w,color,alpha=1){for(const k of [-1,1])quad([[u,d+w*.7],[u+k*w,d],[u+k*w,d+w*.45],[u,d+w*1.15]].map(p=>[...at(...p),color,alpha,.82]))}
 // How far it is to the crash wall.
 {
   const s=stations.find(s=>s.id==='wall'),face=max(...points(s).map(p=>p[2])),half=(s.clear.max[0]-s.clear.min[0])/2,flat=stations.find(s=>s.id==='flat').start.z
   for(let d=5;face+d<=s.start.z+s.runup;d+=5){
     const z=face+d,strong=d%10===0,at=frame(s.start.x,z)
     if(Math.abs(z-flat)<5||Math.abs(z-s.start.z+1.7)<4.8||Math.abs(z-NORTH-2.6)<1)continue
     for(const k of [-1,1])rect(at,k>0?half-(strong?2:1.4):-half+.62,k>0?half-.62:-half+(strong?2:1.4),-.08,.08,cream)
     text(at,String(d),half-2.4,-.45,.9,cream,{align:1})
   }
 }
 // The wall at an angle has no lane: a dashed line leads to it.
 {
   const s=stations.find(s=>s.id==='wall-angled'),color=groupColors.walls,at=frame(s.start.x,s.start.z,s.start.yaw),far=min(...solids.filter(o=>s.solids.includes(o.id)).map(o=>(s.start.z-o.center[2]-o.size[2]/2)/cos(s.start.yaw)))
   start(at,2.4,cream)
   for(let d=8.6;d<far-1;d+=2.4)rect(at,-.14,.14,d,min(far,d+1.4),mustard)
   const [value,word]=names(s);rect(at,-2.7,2.7,5.7,7,color);text(at,word,0,5.95,.8,cream,{wide:4.8});text(at,value,0,2.9,2.1,cream)
 }
 // Where the loose things stand, and the post.
 for(const o of [...loose.map(o=>o.start),...solids.filter(s=>s.id==='post').map(s=>({x:s.center[0],z:s.center[2]}))]){
   ring(o.x,o.z,1.2,.14,mustard);for(const k of [-1,1])line(o.x+k*1.1,o.z,o.x+k*2.4,o.z,.14,mustard)
 }

 // ---- Ice and wet ------------------------------------------------------------------------------------
 for(const s of surfaces.filter(s=>!s.everywhere)){
   const [x0,z0]=s.min,[x1,z1]=s.max,w=x1-x0,h=z1-z0,B=.5,ice=s.name==='ice'
   const {clear}=stations.find(o=>o.id===s.station)
   // The dry part of a lane that is only half covered.
   if(clear.max[0]>x1+1){rect(world,x1+B,clear.max[0],z0,z1+B,lane,.92);rect(world,clear.max[0]-.32,clear.max[0],z0,z1+B,groupColors.grip);rect(world,clear.max[0]-.55,clear.max[0]-.45,z0,z1+B,cream)}
   hazard(x0-B,x0,z0-B,z1+B);hazard(x1,x1+B,z0-B,z1+B);hazard(x0,x1,z1,z1+B);hazard(x0,x1,z0-B,z0)
   rect(world,x0,x1,z0,z1,ice?'#86c0e2':'#1b3d78',1,ice?.13:.12)
   if(ice){
     // Slanted sheens, then a few long cracks with side branches.
     for(let z=z0-w+3,i=0;z<z1;z+=5+dice()*6,i++){const t=1.2+dice()*3;shape([[x0,z+w*.8],[x1,z],[x1,z+t],[x0,z+w*.8+t]],s.min,s.max,i%2?'#b2dcf0':'#6fadd4',.5,i%2?.06:.2)}
     const crack=(x,z,a,l,width)=>{
       for(let i=0;i<l;i++){
         const X=x+cos(a)*(1.1+dice()),Z=z+sin(a)*(1.1+dice())
         if(X<x0+.3||X>x1-.3||Z<z0+.3||Z>z1-.3)return
         line(x,z,X,Z,width,'#f4fcff',.95,.3);line(x+.07,z+.07,X+.07,Z+.07,width*.5,'#5b95ba',.6,.3)
         if(width>.08&&dice()<.42)crack(X,Z,a+(dice()<.5?-1:1)*(.6+dice()*.5),2+floor(dice()*3),width*.55)
         x=X;z=Z;a+=(dice()-.5)*.9
       }
     }
     for(let i=0,n=round(h/12);i<n;i++)crack(x0+w*(.25+.5*dice()),z0+h*(i+.4)/n,(i%2?1:-1)*(PI/2)+(dice()-.5)*1.6,7,.19)
   }else{
     // Standing water: wide dark pools of two lobes with a glint on one side.
     for(let i=0,n=round(h/9);i<n;i++){
       const r=1.9+dice()*.8,side=i%2?1:-1,x=(x0+x1)/2+side*(.6+dice()*1.4),z=z0+h*(i+.5)/n,tilt=side*(.2+dice()*.4)
       disc(x,z,r*1.5,'#0c1f47',1,.03,40,.62,tilt);disc(x-side*r*.7,z+r*.55,r*.8,'#0c1f47',1,.03,32,.8,-tilt)
       ring(x,z+.1,r*.8,.1,'#8fb4e6',.6,3.7,4.9,6)
     }
   }
 }

 // ---- The open field -----------------------------------------------------------------------------------
 const [fx0]=field.min,[fx1,fz1]=field.max,fz0=NORTH+2.6
 outline(world,fx0,fx1,fz0,fz1,.16,cream,.75)
 {
   // The skid pad, in the middle of what the runway leaves free.
   const strip0=stations.find(s=>s.strip)?.strip,x=(max(strip0?strip0.center[0]+strip0.length/2:fx0,fx0)+fx1)/2-22,z=(fz0+fz1)/2
   disc(x,z,24,lane,.5,.82,96);disc(x,z,12,'#4a62a8',.22,.82,72)
   for(const [r,color] of [[6,coral],[12,mustard],[18,'#2f9a92'],[24,cream]]){ring(x,z,r,.2,color);text(frame(x,z+r-1.75),'R '+r,0,0,1.05,color===cream?cream:color)}
   for(const [u,v] of [[1,0],[0,1]]){line(x-u*3.2,z-v*3.2,x+u*3.2,z+v*3.2,.2,cream);for(const k of [-1,1])for(let d=4.4;d<24;d+=2.4)if(!v||k<0)line(x+k*u*d,z+k*v*d,x+k*u*min(24,d+1.1),z+k*v*min(24,d+1.1),.1,cream,.6)}
 }
 {
   // Straight ahead from the flat station, with the distance beside it.
   const s=stations.find(s=>s.id==='flat'),at=frame(s.start.x,s.start.z,s.start.yaw),far=fx1-s.start.x-.6
   start(at,2.5,cream)
   for(const k of [-1,1])rect(at,k*2.7-.08,k*2.7+.08,-BACK,far,cream)
   for(let d=FRONT+10;d<far;d+=10){
     const n=round(d-FRONT),strong=n%50===0
     rect(at,-2.62,2.62,d-(strong?.16:.07),d+(strong?.16:.07),strong?coral:cream,strong?1:.7)
     text(at,String(n),-3.3,d-.6,strong?1.7:1.2,strong?coral:cream,{align:1})
   }
   text(at,s.name,0,3.4,1.5,cream,{align:0,wide:4.6})
 }
 for(const s of stations.filter(s=>s.strip)){
   // The runway: edge lines, piano keys, its heading and a dashed middle.
   const {center:[x,,z],length:l,width:w}=s.strip,at=frame(x,z,s.start.yaw),h=w/2,e=l/2
   rect(at,-h,h,-e,e,lane,.92);for(const k of [-1,1])rect(at,k*(h-.3)-.12,k*(h-.3)+.12,-e,e,cream)
   for(const [o,name] of [[at,'09'],[frame(x,z,s.start.yaw+PI),'27']]){
     for(let i=0;i<8;i++){const u=(i-3.5)*1.32;rect(o,u-.36,u+.36,-e+.7,-e+4.2,cream)}
     text(o,name,0,-e+8.6,3.2,cream);chevron(o,0,-e+5.6,1.1,groupColors.air)
   }
   for(let d=-e+14.5;d<e-14;d+=4.4)rect(at,-.12,.12,d,d+2.6,cream)
 }

 // ---- The way in ---------------------------------------------------------------------------------------------
 {
   const x=(gate.x0+gate.x1)/2,at=frame(x,Z0,PI),wide=gate.x1-gate.x0
   text(at,'PHYSICS',0,8.6,3.4,cream,{wide});text(at,'LAB',0,4,3.4,mustard,{wide})
   rect(at,-wide/2,wide/2,2.6,2.85,cream);rect(at,-wide/2,wide/2,13,13.25,cream)
   for(let d=16;d<fz0-Z0-4;d+=7)chevron(at,0,d,2,mustard,.9)
   for(let u=gate.x0-.6;u<gate.x1+.5;u+=5.8)strip(tape,u,Z0,min(gate.x1+.6,u+6.2),Z0,1.2)
 }

 const g=new T.BufferGeometry(),n=P.length/3
 for(const [name,data,size] of [['position',P,3],['normal',Array.from({length:n*3},(_,i)=>i%3===1?1:0),3],['color',C,4],['uv',U,2],['area',A,4],['gloss',G,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 const marks=lamplit(grain(mat(0xffffff,{map:type,vertexColors:true,transparent:true,depthWrite:false,roughness:.7,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),{scale:1.6,tone:.07,bump:.003,gloss:.12}))
 const before=marks.onBeforeCompile,key=marks.customProgramCacheKey()
 marks.onBeforeCompile=(s,gl)=>{
   before.call(marks,s,gl)
   s.vertexShader='attribute vec4 area;attribute float gloss;varying vec4 inkArea;varying float inkGloss;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n inkArea=area;inkGloss=gloss;')
   s.fragmentShader='varying vec4 inkArea;varying float inkGloss;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    // How much of this pixel the shape covers, and letters with an edge one pixel wide.
    vec2 inkPx=max(fwidth(inkArea.xy),vec2(1e-5)),inkIn=clamp((min(inkArea.xy+inkPx*.5,inkArea.zw)-max(inkArea.xy-inkPx*.5,-inkArea.zw))/inkPx,0.,1.);
    vec2 inkStep=fwidth(vMapUv)*vec2(textureSize(map,0));
    diffuseColor.a*=inkIn.x*inkIn.y*clamp((texture2D(map,vMapUv).r-.5)*clamp(3./max(max(inkStep.x,inkStep.y),.001),1.,40.)+.5,0.,1.);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=inkGloss;')
 }
 marks.customProgramCacheKey=()=>'labfloor'+key
 const o=new T.Mesh(g,marks);o.position.y=.004;o.receiveShadow=true;o.renderOrder=-1;scene.add(o)
 return {triangles:n/3}
}
