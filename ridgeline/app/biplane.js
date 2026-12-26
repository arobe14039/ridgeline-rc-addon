// Balsa Biplane, after the rubber-band biplanes sold as printed
// giveaways: flat stick fuselage, bent balsa sheet wings held apart by red
// plastic struts, a red nose block and propeller, and a blue rubber motor.
// Everything is drawn in inches. The origin is on the stick between the wings,
// and the nose points to -z.
import * as T from './node_modules/three/build/three.module.js'
import {assembly,canvas,finishes,smear} from './helicopter.js'
import {skin} from './airplane.js'
const {sin,cos,PI,abs,min,max,sqrt}=Math
export const U=.225
const RED=0xec2430,WIRE=0xa9b0b6,INK='#181b6c'
const NOSE=-4.2,TAIL=6.3,HALF=7.5,CHORD=2.45,GAP=2.3,DIHEDRAL=.12,STRUT=4.5,SHAFT=-.62
const mix=(a,b,t)=>a+(b-a)*t

// ---- Balsa and ink ----------------------------------------------------------
// Repeatable numbers, so the grain and the relief under it line up.
const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
// Grain runs along x: broad pale streaks, then the short dark pores that make
// balsa look like balsa. px is pixels to the inch.
function grain(g,x,y,w,h,px,seed,relief=false){
 const r=dice(seed)
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
 g.fillStyle=relief?'#b4b4b4':'#dcc9b2';g.fillRect(x,y,w,h)
 const wander=(at,length,bend)=>{
   g.beginPath();g.moveTo(at[0],at[1]);g.bezierCurveTo(at[0]+length*.33,at[1]+bend,at[0]+length*.66,at[1]-bend,at[0]+length,at[1]+bend*.4);g.stroke()
 }
 if(!relief)for(let i=0;i<h/px*80;i++){
   const pale=r()<.5
   g.strokeStyle=pale?'rgba(250,240,222,'+(.1+.2*r())+')':'rgba('+(r()<.4?'190,150,120,':'186,158,120,')+(.08+.2*r())+')'
   g.lineWidth=px*(.012+.07*r()**3)
   wander([x-w*.2+r()*w,y+r()*h],w*(.3+.9*r()),px*(r()-.5)*.14)
 }
 g.lineCap='round'
 for(let i=0;i<w*h/px/px*120;i++){
   const dark=r()
   g.strokeStyle=relief?'rgba(60,60,60,'+(.15+.4*dark)+')':'rgba('+(dark>.8?'128,88,58,':'158,120,84,')+(.1+.3*dark*dark)+')'
   g.lineWidth=px*(.005+.009*r())
   wander([x+r()*w,y+r()*h],px*(.05+.32*r()*r()),px*(r()-.5)*.012)
 }
 g.restore()
}
// Runs `draw` in inches inside one panel of the sheet.
function panel(g,[x,y,w,h],[x0,y0,x1,y1],draw,mirror){
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y)
 if(mirror){g.translate(w,0);g.scale(-1,1)}
 g.scale(w/(x1-x0),h/(y1-y0));g.translate(-x0,-y0);draw();g.restore()
}
const S=2048
// Pixel boxes on the sheet and the inches they cover.
const sheet={
 wing:{box:[0,0,S,448],view:[-7.6,-1.3,7.6,1.3]},
 stab:{box:[0,460,900,560],view:[-3.05,-.6,3.05,1.3]},
 finL:{box:[920,460,540,460],view:[0,-1.65,2,.05]},finR:{box:[1480,460,540,460],view:[0,-1.65,2,.05],mirror:true},
 podL:{box:[0,1040,1000,240],view:[0,-.86,3.7,.03]},podR:{box:[1020,1040,1000,240],view:[0,-.86,3.7,.03],mirror:true}
}
const spot=name=>{
 const {box:[x,y,w,h],view:[x0,y0,x1,y1],mirror}=sheet[name]
 return (u,v)=>{const f=(u-x0)/(x1-x0);return [(x+(mirror?1-f:f)*w)/S,1-(y+(v-y0)/(y1-y0)*h)/(S/1.6)]}
}
// ---- Outlines, in inches -----------------------------------------------------
// Square-cut wing with the leading corner rounded away outside the struts.
const LE=s=>-CHORD/2+(s>4.8?.88*((s-4.8)/2.7)**1.55:0),TE=s=>CHORD/2-(s>5.6?.24*((s-5.6)/1.9)**2:0)-(s>7.35?.12*(s-7.35)/.15:0)
const stations=[0,1.2,2.4,3.4,4.2,4.8,5.2,5.6,5.95,6.3,6.6,6.9,7.15,7.35,HALF]
const pod=[[.0,-.02],[.1,-.09],[.55,-.25],[1.05,-.43],[1.5,-.58],[1.8,-.66],[1.95,-.64],[2.12,-.665],[2.3,-.635],[2.5,-.655],[2.7,-.625],[2.95,-.6],[3.2,-.5],[3.45,-.32],[3.58,-.12],[3.6,0]]
const fin=[[0,0],[.18,-.12],[1.14,-1.02],[1.4,-1.26],[1.56,-1.35],[1.76,-1.33],[1.86,-1.24],[1.85,-1.08],[1.58,0]]
const trace=(g,points)=>{g.beginPath();points.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.closePath()}

function ink(g){
 const {wing,stab}=sheet
 panel(g,wing.box,wing.view,()=>{
   // Rule just inside the edge.
   const edge=[],inset=.13
   for(const s of stations)if(s<=7.15)edge.push([s,LE(s)+inset])
   edge.push([HALF-inset,LE(HALF)+.2],[HALF-inset,TE(HALF)-.2],[HALF-inset-.12,TE(7.35)-inset])
   for(const s of [...stations].reverse())if(s<=7.15)edge.push([s,TE(s)-inset])
   for(const m of [-1,1]){
     g.beginPath();edge.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](x*m,z))
     g.strokeStyle=INK;g.lineWidth=.062;g.lineJoin='round';g.stroke()
   }
   // One line from the left tip to the right one, upright from behind.
   g.save();g.font='700 100px A,Arial,sans-serif';g.textBaseline='alphabetic';g.textAlign='left'
   const text='AADYNETICS.COM',m=g.measureText(text),cap=g.measureText('E').actualBoundingBoxAscent,wide=m.actualBoundingBoxRight+m.actualBoundingBoxLeft
   const X=12.7/wide,Y=1.2/cap
   g.translate(-6.35+m.actualBoundingBoxLeft*X,.66);g.scale(X,Y);g.fillStyle=INK;g.fillText(text,0,0);g.lineWidth=1.6;g.strokeStyle=INK;g.strokeText(text,0,0);g.restore()
 })
 panel(g,stab.box,stab.view,()=>{
   g.fillStyle=INK
   for(const m of [-1,1]){
     g.save();g.scale(m,1)
     g.fillRect(1.95,-2,2,4);g.fillRect(0,.99,4,1);g.restore()
   }
 })
 for(const name of ['finL','finR'])panel(g,sheet[name].box,sheet[name].view,()=>{
   g.fillStyle=INK;g.fillRect(-1,-3,4,4)
   // Speed lines that widen towards the back.
   g.fillStyle='#ece0cb'
   for(let i=0;i<5;i++){const y=-.33-i*.13;trace(g,[[0,y-.035],[2,y-.035],[2,y+.045],[0,y-.005]]);g.fill()}
 },sheet[name].mirror)
 for(const name of ['podL','podR'])panel(g,sheet[name].box,sheet[name].view,()=>{
   const pale='#ece0cb'
   g.fillStyle=INK;g.fillRect(-1,-2,6,3)
   g.fillStyle=g.strokeStyle=pale;g.lineJoin=g.lineCap='round'
   // Engine cowl flash and its louvre.
   trace(g,[[.42,-.09],[1.5,-.34],[1.5,-.11]]);g.fill()
   g.lineWidth=.045;g.beginPath();g.moveTo(1.42,-.56);g.lineTo(1.4,-.44);g.moveTo(1.62,-.62);g.lineTo(1.6,-.44);g.moveTo(1.41,-.52);g.lineTo(1.61,-.54);g.stroke()
   // Windshield post.
   g.lineWidth=.04;g.beginPath();g.moveTo(1.82,-.9);g.bezierCurveTo(1.76,-.6,1.84,-.3,1.78,.1);g.stroke()
   // Pilot in helmet and goggles, leaning into it.
   g.lineWidth=.035
   g.beginPath();g.arc(2.17,-.45,.19,0,PI*2);g.stroke()
   g.beginPath();g.ellipse(2.08,-.47,.075,.06,0,0,PI*2);g.fill()
   g.beginPath();g.moveTo(2.15,-.48);g.lineTo(2.35,-.53);g.stroke()
   g.beginPath();g.moveTo(1.94,-.2);g.bezierCurveTo(2,-.3,2.06,-.24,2.12,-.2);g.bezierCurveTo(2.2,-.14,2.3,-.12,2.4,-.12);g.stroke()
   trace(g,[[2.42,-.55],[2.75,-.52],[2.66,-.2],[2.92,-.18],[2.88,-.1],[2.3,-.1],[2.36,-.24]]);g.fill()
   g.beginPath();g.moveTo(2.98,-.1);g.bezierCurveTo(3.12,-.2,3.12,-.4,2.98,-.56);g.stroke()
 },sheet[name].mirror)
}
let paint
const paints=()=>paint??=(()=>{
 const base=g=>{let seed=11;for(const {box:[x,y,w,h],view} of Object.values(sheet))grain(g,x,y,w,h,w/(view[2]-view[0]),seed++)}
 const draw=g=>{base(g);ink(g)}
 const print=canvas(S,S/1.6,draw)
 // Lettered again once the game's own font has arrived.
 document.fonts?.load('700 100px A').then(f=>{if(f.length){draw(print.image.getContext('2d'));print.needsUpdate=true}}).catch(()=>{})
 const relief=canvas(S/2,S/3.2,g=>{g.scale(.5,.5);let seed=11;for(const {box:[x,y,w,h],view} of Object.values(sheet))grain(g,x,y,w,h,w/(view[2]-view[0]),seed++,true)})
 const wood=canvas(1024,512,g=>grain(g,0,0,1024,512,128,5)),pores=canvas(1024,512,g=>grain(g,0,0,1024,512,128,5,true))
 for(const t of [wood,pores])t.wrapS=t.wrapT=T.MirroredRepeatWrapping
 relief.colorSpace=pores.colorSpace=T.NoColorSpace
 return {
   print:new T.MeshStandardMaterial({map:print,bumpMap:relief,bumpScale:.5,metalness:0,roughness:.74}),
   balsa:new T.MeshStandardMaterial({map:wood,bumpMap:pores,bumpScale:.5,metalness:0,roughness:.82}),
   gloss:new T.MeshPhysicalMaterial({vertexColors:true,metalness:0,roughness:.36,clearcoat:.45,clearcoatRoughness:.25})
 }
})()

// ---- Shapes -------------------------------------------------------------------
// A bent balsa sheet, one side of the plane at a time so the centre joint stays
// sharp. `at(s,c)` gives the middle of the sheet for a span and chord fraction.
function ply(rows,cols,at,thick,face,back){
 const row=(s,k)=>Array.from({length:cols+1},(_,i)=>{const [x,y,z]=at(s,i/cols);return [x,y+k*thick/2,z]})
 const upper=rows.map(s=>row(s,1)),lower=rows.map(s=>row(s,-1)),line=i=>[upper.map(r=>r[i]),lower.map(r=>r[i])]
 return [skin([{rows:upper,uv:face,out:()=>[0,1,0]}]),
  skin([{rows:lower,uv:back,out:()=>[0,-1,0]},{rows:line(0),uv:back,out:()=>[0,0,-1]},{rows:line(cols),uv:back,out:()=>[0,0,1]},
   {rows:[upper.at(-1),lower.at(-1)],uv:back,out:()=>[at(1,.5)[0],0,0]}])]
}
const rise=c=>.17*(1-((c-.45)/.55)**2)
const wingAt=(m,y,z)=>(s,c)=>[m*s,y+s*DIHEDRAL+rise(c)*(1-.75*max(0,(s-STRUT-.3)/(HALF-STRUT))),z+mix(LE(s),TE(s),c)]
// Flat plate cut to a side view, printed on both faces.
function profile(points,thick,names,z0,y0){
 const shape=new T.Shape(points.map(([z,y])=>new T.Vector2(z,-y))),faces=T.ShapeUtils.triangulateShape(shape.getPoints(),[]),pts=shape.getPoints(),pos=[],uv=[]
 for(const m of [-1,1]){
   const to=spot(names[m<0?0:1])
   for(const f of faces)for(const i of m<0?[...f].reverse():f){const p=pts[i];pos.push(m*thick/2,y0+p.y,z0+p.x);uv.push(...to(p.x,-p.y))}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const c=points.reduce((a,p)=>[a[0]+p[0]/points.length,a[1]+p[1]/points.length],[0,0])
 const loop=[...points,points[0]],rim=skin([{rows:[-1,1].map(m=>loop.map(([z,y])=>[m*thick/2,y0-y,z0+z])),uv:([x,,z])=>[z/8,x/4],out:([,y,z])=>[0,y-(y0-c[1]),z-(z0+c[0])]}])
 return [g,rim]
}
// Broad moulded paddle blade, square at the tip, twisted along its length.
export function paddle(R){
 const rows=Array.from({length:25},(_,j)=>{
   const f=j/24,r=mix(.12,R,f),e=max(0,(f-.9)/.1)
   const chord=(f<.12?mix(.2,.3,f/.12):.3+.66*sin(min(1,(f-.12)/.55)*PI/2)-.16*max(0,(f-.67)/.33)**2)*sqrt(max(.03,1-e**2.6)),turn=1.02-.62*f,t=.1*(1-.62*f)
   return Array.from({length:17},(_,i)=>{const a=i/16*2*PI,x=cos(a)*chord/2+.03*sin(f*PI),y=sin(a)*t/2+.05*(1-cos(a)**2)*(1-f);return [x*cos(turn)-y*sin(turn),r,x*sin(turn)+y*cos(turn)]})
 })
 const mid=rows.map(r=>[0,1,2].map(k=>r.slice(1).reduce((s,v)=>s+v[k],0)/16))
 return skin([{rows,out:([x,y,z])=>{const i=max(0,min(24,Math.round((y-.12)/(R-.12)*24)));return [x-mid[i][0],0,z-mid[i][2]]}},{rows:[rows.at(-1),rows.at(-1).map(()=>mid.at(-1))],out:()=>[0,1,0]}])
}

export function biplane(scene,model){
 const p=new T.Group(),body=new T.Group(),finish={...finishes(),...paints()}
 body.scale.setScalar(U);p.add(body);scene.add(p)
 const {add,box,disc,rod,tube,ball,build}=assembly(finish)
 const wood=([x,,z])=>[x/8,z/4]
 // Sheets that warp to steer: the outer wing and the back of the tail bend.
 const warps=[]
 function flexing(g,m,bend,read){
   const at=g.attributes.position,d=new Float32Array(at.count*3)
   for(let i=0;i<at.count;i++)d.set(bend(at.getX(i),at.getY(i),at.getZ(i)),i*3)
   g.morphAttributes.position=[new T.BufferAttribute(d,3)];g.morphTargetsRelative=true
   const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.updateMorphTargets();body.add(o);warps.push({o,read})
 }

 // ---- Wings ----
 const TOP=.18,low=-.02,back=.1,mark=spot('wing')
 for(const [y,z,printed] of [[low,TOP,false],[low+GAP,TOP+back,true]])for(const m of [-1,1]){
   const face=printed?([x,,q])=>mark(x,q-z):([x,,q])=>[x/8+.31,q/4+.4]
   const twist=(x,_,q)=>[0,-m*.34*max(0,(abs(x)-STRUT-.1)/2.9)**1.5*max(0,(q-z+.6)/1.85),0]
   ply(stations,10,wingAt(m,y,z),.075,face,wood).forEach((g,i)=>flexing(g,i||!printed?finish.balsa:finish.print,twist,s=>s.roll))
 }

 // ---- Struts: a curved rail clipped round each wing, and two posts ----
 for(const m of [-1,1]){
   const rail=(y,z,k)=>c=>{const q=wingAt(m,y,z)(STRUT,c);q[1]+=k*.085;return q}
   const lower=rail(low,TOP,1),upper=rail(low+GAP,TOP+back,-1)
   for(const [line,k] of [[lower,-1],[upper,1]]){
     tube('gloss',RED,Array.from({length:9},(_,i)=>line(i/8)),.055,24,8)
     // Hooks fold over the edges of the sheet.
     for(const [c,d] of [[0,-1],[1,1]]){
       const [x,y,z]=line(c)
       tube('gloss',RED,[[x,y,z-d*.04],[x,y+k*.01,z+d*.07],[x,y+k*.09,z+d*.11],[x,y+k*.17,z+d*.06],[x,y+k*.175,z-d*.1]],.058,16,8)
       ball('gloss',RED,x,y+k*.175,z-d*.1,.06);ball('gloss',RED,x,y,z+d*.06,.075)
     }
   }
   for(const c of [.24,.76]){
     const a=lower(c),b=upper(c)
     rod('gloss',RED,a,b,.068,.056,12)
     for(const [q,k] of [[a,1],[b,-1]])rod('gloss',RED,q,[q[0],q[1]+k*.12,q[2]],.1,.062,12)
   }
 }

 // ---- Stick fuselage, laminated from two strips, with its slots ----
 const stick=(a,b,y0,y1,e0,e1,w)=>{
   const p=(m,y,z)=>[m*w/2,y,z]
   const side=([,y,z])=>[z/8+.13,y/4+.2],flat=([x,,z])=>[z/8,x/4+.6]
   add('balsa',0,skin([...[-1,1].map(m=>({rows:[[p(m,y0,a),p(m,e0,b)],[p(m,y1,a),p(m,e1,b)]],uv:side,out:()=>[m,0,0]})),
    {rows:[[p(-1,y1,a),p(-1,e1,b)],[p(1,y1,a),p(1,e1,b)]],uv:flat,out:()=>[0,1,0]},{rows:[[p(-1,y0,a),p(-1,e0,b)],[p(1,y0,a),p(1,e0,b)]],uv:flat,out:()=>[0,-1,0]},
    {rows:[[p(-1,e0,b),p(1,e0,b)],[p(-1,e1,b),p(1,e1,b)]],uv:([x,y])=>[y/8,x/4],out:()=>[0,0,1]},{rows:[[p(-1,y0,a),p(1,y0,a)],[p(-1,y1,a),p(1,y1,a)]],uv:([x,y])=>[y/8,x/4],out:()=>[0,0,-1]}]))
 }
 stick(NOSE,2.4,-.25,.25,-.25,.25,.25);stick(2.4,TAIL,-.25,.25,-.2,.17,.25)
 const cut=(z0,z1,y,h=.02)=>box('plastic',0x5a4028,0,y,(z0+z1)/2,.256,h,z1-z0,null,.002)
 cut(-2.35,TOP-1.2,low+.03,.03);cut(TOP+1.2,1.75,low+.03,.024);cut(4.3,4.75,-.03);cut(4.1,TAIL,-.115,.008)

 // ---- Printed cockpit and tail ----
 for(const [points,thick,names,z] of [[pod,.13,['podL','podR'],-3.05],[fin,.085,['finL','finR'],TAIL-1.62]]){
   const y=z>0?.17:.24,[faces,rim]=profile(points,thick,names,z,y)
   if(z>0){
     const bend=(x,h,q)=>[.34*max(0,(q-z-.7)/1)**1.3*min(1,max(0,h-y)/.5),0,0]
     flexing(faces,finish.print,bend,s=>s.yaw);flexing(rim,finish.balsa,bend,s=>s.yaw)
   }else{add('print',0,faces);add('balsa',0,rim)}
 }
 const tail=spot('stab'),stabZ=4.95,SY=-.04
 for(const m of [-1,1]){
   const front=s=>mix(-.45,.42,s/2.9)+(s>2.65?.3*((s-2.65)/.25):0),rear=s=>1.2-(s>2.78?.08*((s-2.78)/.12):0)
   const at=(s,c)=>[m*s,SY,stabZ+mix(front(s),rear(s),c)]
   ply([.1,.8,1.5,2.1,2.65,2.78,2.9],8,at,.07,([x,,z])=>tail(x,z-stabZ),wood).forEach((g,i)=>flexing(g,i?finish.balsa:finish.print,(x,y,z)=>[0,.34*max(0,(z-stabZ-.3)/.9)**1.3*min(1,(abs(x)-.1)/.6),0],s=>s.pitch))
 }

 // ---- Nose block, bearing arm and shaft ----
 box('gloss',RED,0,.01,NOSE+.28,.42,.64,.8,null,.05)
 box('gloss',RED,0,.335,NOSE+.3,.3,.05,.66,null,.02);box('gloss',RED,0,.01,NOSE+.63,.46,.68,.09,null,.03)
 for(const m of [-1,1])for(const y of [-.15,.16])box('gloss',RED,m*.212,y,NOSE+.25,.03,.05,.62,null,.012)
 for(const [z0,y0,z1,y1,w] of [[NOSE-.02,-.18,NOSE-.24,SHAFT,.2],[NOSE+.2,-.26,NOSE-.2,SHAFT,.15]])rod('gloss',RED,[0,y0,z0],[0,y1,z1],w/1.6,w/2,12)
 disc('gloss',RED,0,SHAFT,NOSE-.3,.105,.42,[PI/2,0,0],20)
 rod('metal',WIRE,[0,SHAFT,NOSE-1],[0,SHAFT,NOSE+.1],.032,.032,10)
 // The shaft ends in a hook for the band.
 tube('metal',WIRE,[[0,SHAFT,NOSE+.08],[0,SHAFT+.03,NOSE+.3],[0,SHAFT-.09,NOSE+.52],[0,SHAFT-.16,NOSE+.68],[0,SHAFT-.06,NOSE+.8],[0,SHAFT+.03,NOSE+.72]],.03,22,8)
 // Rear hook, clipped through the stick.
 const REAR=3.5,HY=-.6
 tube('metal',WIRE,[[.13,.27,REAR+.02],[0,.285,REAR],[-.14,.25,REAR],[-.145,-.1,REAR+.02],[-.1,-.33,REAR+.03],[0,-.48,REAR+.05],[0,HY-.05,REAR],[0,HY-.03,REAR-.1],[0,HY+.06,REAR-.12]],.028,30,7)

 // ---- Landing gear: one bent wire and two moulded wheels ----
 const AX=2.1,AY=-3.5,AZ=-3.55,WHEEL=.42
 const lathe=[[.001,.045],[.07,.13],[.11,.13],[.115,.05],[.3,.03],[.325,.075],[.4,.07],[WHEEL,.03],[WHEEL,-.03],[.4,-.07],[.325,-.075],[.3,-.03],[.115,-.05],[.11,-.13],[.07,-.13],[.001,-.045]].map(([r,y])=>new T.Vector2(r,y)).reverse()
 for(const m of [-1,1]){
   rod('metal',WIRE,[m*.2,.2,NOSE+.72],[m*(AX-.12),AY+.12,AZ],.032,.032,8)
   tube('metal',WIRE,[[m*(AX-.13),AY+.14,AZ],[m*(AX-.1),AY+.01,AZ],[m*(AX+.1),AY,AZ],[m*(AX+.19),AY,AZ],[m*(AX+.23),AY-.07,AZ],[m*(AX+.2),AY-.15,AZ+.03]],.032,20,8)
   add('gloss',RED,new T.LatheGeometry(lathe,40),m*AX,AY,AZ,[0,0,PI/2])
 }
 // The only extra: a receiver aerial behind the wing.
 box('plastic',0x17181b,0,.285,2.35,.12,.08,.2,null,.02);rod('plastic',0x17181b,[0,.3,2.35],[0,2.7,3.05],.026,.014,7);ball('plastic',0x17181b,0,2.7,3.05,.035)
 build(body)

 // ---- Propeller and rubber motor ----
 const prop=new T.Group(),R=3,spin=assembly(finish);prop.position.set(0,SHAFT,NOSE-.75);body.add(prop)
 const lit=0xf0344c
 for(const s of [0,PI])spin.add('gloss',lit,paddle(R),0,0,0,[0,0,s])
 spin.disc('gloss',lit,0,0,0,.14,.46,[PI/2,0,0],20);spin.disc('gloss',lit,0,0,-.24,.09,.1,[PI/2,0,0],16)
 spin.build(prop);prop.rotation.z=-.1
 const blur=smear(.2,R,[[.2,'#e02a3c'],[R-.25,'#f0566a']],.42);blur.rotation.x=-PI/2;blur.visible=false;prop.add(blur)
 const blades=prop.children.filter(o=>o!==blur)
 const bandSkin=new T.MeshStandardMaterial({color:0x1494d2,roughness:.55,side:T.DoubleSide}),Z0=NOSE+.66,long=REAR-Z0
 const strip=(at,n)=>{
   const rows=Array.from({length:n+1},(_,i)=>at(i/n)),g=new T.PlaneGeometry(1,1,1,n)
   rows.flat().forEach((q,i)=>g.attributes.position.setXYZ(i,...q));g.computeVertexNormals();return g
 }
 const bandAt=(o)=>{o.castShadow=true;body.add(o);return o}
 // At rest the loop hangs flat. Wound, it is a tight rope that turns with the shaft.
 const slack=bandAt(new T.Group())
 for(const m of [-1,1])slack.add(new T.Mesh(strip(t=>{
   const e=sin(t*PI),turn=m*(.25+.5*sin(t*7+m)),y=mix(SHAFT-.12,HY,t)-e*(.1+m*.035)+.03*sin(t*13),x=m*.05*e,w=.1
   return [[x-sin(turn)*w,y+cos(turn)*w,Z0+t*long],[x+sin(turn)*w,y-cos(turn)*w,Z0+t*long]]
 },48),bandSkin))
 slack.children.forEach(o=>o.castShadow=true)
 const wound=bandAt(new T.Group());wound.position.set(0,SHAFT-.08,Z0);wound.rotation.x=-Math.atan2(HY-SHAFT+.08,long);wound.visible=false
 for(const m of [0,PI]){
   const helix=new T.Curve();helix.getPoint=(t,q=new T.Vector3())=>{const a=m+t*PI*34,w=.055*min(1,.2+sin(t*PI)*5);return q.set(cos(a)*w,sin(a)*w,t*long)}
   const o=new T.Mesh(new T.TubeGeometry(helix,260,.062,5),bandSkin);o.castShadow=true;wound.add(o)
 }
 const flex={roll:0,pitch:0,yaw:0}
 return {p,model,fly(position,q,blend,dt=0,rpm=.6,stick){
   p.position.lerp(position,blend);p.quaternion.slerp(q,blend)
   prop.rotation.z-=dt*(3+rpm*46);wound.rotation.z-=dt*(3+rpm*46)
   slack.visible=rpm<.05;wound.visible=!slack.visible
   for(const b of blades)b.visible=rpm<.55
   blur.visible=rpm>.16;blur.material.opacity=min(1,rpm*1.5)
   const ease=min(1,dt*14),x=stick?.stickX??0,y=stick?.stickY??0
   flex.roll+=(x-flex.roll)*ease;flex.pitch+=(y-flex.pitch)*ease;flex.yaw+=((stick?.rudder||x*.3)-flex.yaw)*ease
   for(const {o,read} of warps)o.morphTargetInfluences[0]=read(flex)
 }}
}
