// Paper Plane, after the DIY kits that clip a twin-propeller power module onto a
// plane folded from one sheet of A4. The sheet is really folded here: every layer
// is cut in flat millimeters, then bent along the keel and wing creases without
// stretching, so flaps and edges land where they do on a real one.
//
// Flat coordinates are (x, s): millimeters from the center crease and back from
// the nose. The nose points to -z, and the origin is just above the module's arm.
import * as T from './node_modules/three/build/three.module.js'
import {toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {assembly,canvas,finishes,smear} from './helicopter.js'
import {paddle} from './biplane.js'
const {sin,cos,PI,abs,min,max,hypot,atan}=Math
const U=.015
const BLACK=0x17181b,SATIN=0x222428,GOLD=0xd3a24a,RED=0xc4161c,WHITE=0xf2f0ea
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,l,h)=>max(l,min(h,x))

// ---- The folds ----------------------------------------------------------------
// A4 is 210 x 297. The first two folds leave 192 behind the nose. The corners
// then go to the center line but leave a blunt nose, and the little triangle
// that sticks out below them is folded up to lock them.
const HALF=105,LONG=192,BLUNT=20,MEET=Math.sqrt((HALF-BLUNT)**2-BLUNT**2)
const SLOPE=(MEET/2)/((HALF+0)/2-BLUNT),SHOULDER=(HALF-BLUNT)*SLOPE,LOCK=HALF-MEET
const CREASE=12,TAPER=.094,crease=s=>CREASE+TAPER*s
const layers=[
 // The sheet itself, then the two corner flaps, then the lock.
 {from:0,to:.4,s:[0,LONG],breaks:[SHOULDER],left:()=>0,right:s=>min(HALF,BLUNT+s/SLOPE),inner:true},
 {from:.4,to:1.05,s:[0,SHOULDER],breaks:[MEET,(BLUNT-CREASE)/(BLUNT/MEET+TAPER),(MEET*HALF/(SHOULDER-MEET)+CREASE)/(HALF/(SHOULDER-MEET)-TAPER)],
   left:s=>s<MEET?BLUNT*(1-s/MEET):(s-MEET)/(SHOULDER-MEET)*HALF,right:s=>BLUNT+s/SLOPE},
 {from:1.05,to:1.55,s:[MEET-LOCK,MEET],breaks:[(MEET-LOCK+CREASE)/(1-TAPER)],left:()=>0,right:s=>s-MEET+LOCK}
]
const OPEN=.1,DIHEDRAL=.13,HANG=22,MODULE=84
const v3=(...a)=>new T.Vector3(...a)
const level=new T.Matrix4().makeRotationX(atan(TAPER*cos(OPEN)))
// Directions along the wing crease, out along the wing, and away from the top
// face of the sheet, for each side of the plane.
const frames=Object.fromEntries([-1,1].map(m=>{
 const along=v3(m*sin(OPEN)*TAPER,cos(OPEN)*TAPER,1).normalize(),wing=v3(m*cos(DIHEDRAL),sin(DIHEDRAL),0)
 wing.addScaledVector(along,-wing.dot(along)).normalize()
 const under=v3().crossVectors(wing,along).normalize();if(under.y>0)under.negate()
 const keel=v3(m*sin(OPEN),cos(OPEN),0),side=v3(m*cos(OPEN),-sin(OPEN),0),corner=under.clone().add(side);corner.multiplyScalar(2/corner.lengthSq())
 return [m,{along,wing,under,keel,side,corner}]
}))
const base=v3(0,CREASE*cos(OPEN),0).applyMatrix4(level)
// Where a spot on the flat sheet ends up, `h` below or outside the top face.
function fold(m,x,s,h=0){
 const f=frames[m],edge=x-crease(s),p=v3()
 if(edge<=1e-6)p.copy(f.keel).multiplyScalar(x).setZ(s).addScaledVector(x<1e-6?v3(0,-1.2,0):edge>-1e-6?f.corner:f.side,h)
 else{
   const n=hypot(1,TAPER),out=((x-CREASE)-s*TAPER)/n,t=((x-CREASE)*TAPER+s)/n
   // Paper never lies dead flat: the wings cup a little, the back edge is bent up
   // to trim the plane, and handling leaves soft waves.
   const w=out/80,r=clamp(s/LONG,0,1),wave=.55*sin(s*.047+m*1.3)*w+.4*sin(s*.09+out*.06+m)*w
   const lift=2.6*w*w*(.35+.65*r)-1.7*sin(min(1,w)*PI)*(1-r*.5)+2.4*max(0,(r-.86)/.14)**2*min(1,w*2.5)+wave
   p.copy(f.keel).multiplyScalar(CREASE).addScaledVector(f.along,t).addScaledVector(f.wing,out).addScaledVector(f.under,h-lift)
 }
 p.applyMatrix4(level);p.y+=HANG-base.y;p.z-=MODULE
 return p
}
// Tips bending up under load, and the back edge shivering in the wind.
const bend=(x,s)=>{const w=max(0,x-crease(s))/80,r=clamp(s/LONG,0,1);return [7*w*w,1.5*w*w*r**3]}

const MAP=[110,-4,220,200]
function paperGeometry(under){
 const pos=[],uv=[],flex=[],shiver=[],a=v3(),b=v3(),n=v3()
 const tri=(t,out)=>{
   n.crossVectors(a.subVectors(t[1].p,t[0].p),b.subVectors(t[2].p,t[0].p))
   if(n.lengthSq()<1e-8)return
   for(const q of n.dot(out)<0?[t[0],t[2],t[1]]:t){
     pos.push(q.p.x,q.p.y,q.p.z);uv.push((q.m*q.x+MAP[0])/MAP[2],1-(q.s-MAP[1])/MAP[3])
     const [f,w]=bend(q.x,q.s);flex.push(0,f,0);shiver.push(0,q.m*w*cos(q.x*.11),0)
   }
 }
 const quad=(p,q,r,s,out)=>{tri([p,q,r],out);tri([q,s,r],out)}
 for(const {from,to,s:[s0,s1],breaks,left,right,inner} of layers)for(const m of [-1,1]){
   const cuts=[s0,...breaks,s1].sort((a,b)=>a-b),steps=[]
   cuts.slice(1).forEach((end,i)=>{const n=Math.ceil((end-cuts[i])/9);for(let k=0;k<n;k++)steps.push(mix(cuts[i],end,k/n))});steps.push(s1)
   const sheet=h=>steps.map(s=>{
     const l=max(0,left(s)),r=max(l,right(s)),c=clamp(crease(s),l,r)
     return [...Array.from({length:4},(_,i)=>mix(l,c,i/3)),...Array.from({length:11},(_,i)=>mix(c,r,i/10))].map(x=>({p:fold(m,x,s,h),x,s,m}))
   })
   const top=sheet(from),low=sheet(to),out=v3()
   for(let j=0;j+1<steps.length;j++)for(let i=0;i<14;i++)if(i!==3){
     out.subVectors(low[j][i].p,top[j][i].p)
     if(under)quad(low[j][i],low[j][i+1],low[j+1][i],low[j+1][i+1],out)
     else if(inner)quad(top[j][i],top[j][i+1],top[j+1][i],top[j+1][i+1],out.negate())
   }
   if(!under)continue
   // Cut edges.
   const rim=(line,next)=>{for(let i=0;i+1<line.length;i++){const [j,k]=line[i],[q,r]=line[i+1],[u,w]=next(j,k);quad(top[j][k],top[q][r],low[j][k],low[q][r],out.subVectors(top[j][k].p,top[u][w].p))}}
   const rows=steps.map((_,j)=>j),cols=[0,1,2,3,...Array.from({length:10},(_,i)=>i+5)],last=rows.length-1
   rim(rows.map(j=>[j,14]),(j,k)=>[j,k-4])
   if(!inner)rim(rows.map(j=>[j,0]),j=>[j,8])
   rim(cols.map(k=>[0,k]),(_,k)=>[1,k]);rim(cols.map(k=>[last,k]),(_,k)=>[last-1,k])
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g=toCreasedNormals(g,.5)
 g.morphAttributes.position=[new T.Float32BufferAttribute(flex,3),new T.Float32BufferAttribute(shiver,3)];g.morphTargetsRelative=true
 return g
}

// ---- Paper ---------------------------------------------------------------------
const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
// Creases are pressed hard. Edges of hidden layers only show as a soft ridge.
const pressed=[[[0,0],[0,LONG]],[[CREASE,0],[crease(LONG),LONG]]]
const hidden=[[[0,MEET],[HALF,SHOULDER]],[[0,HALF],[HALF*.52,HALF*.48]],[[0,MEET-LOCK],[LOCK,MEET],[0,MEET]]]
let paint
const paints=()=>paint??=(()=>{
 const W=1024,H=932,r=dice(7)
 const draw=(g,relief,below)=>{
   g.fillStyle=relief?'#808080':below?'#eceae5':'#dddbd5';g.fillRect(0,0,W,H)
   // Fibers.
   g.lineCap='round'
   for(let i=0;i<9000;i++){
     const x=r()*W,y=r()*H,a=r()*PI,l=2+7*r(),dark=r()<.5
     g.strokeStyle=(dark?'rgba(120,116,108,':'rgba(255,255,255,')+(relief?.16:.045)+')';g.lineWidth=.6+r()
     g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+cos(a+.5)*l*.5,y+sin(a+.5)*l*.5,x+cos(a)*l,y+sin(a)*l);g.stroke()
   }
   g.save();g.scale(W/MAP[2],H/MAP[3]);g.translate(MAP[0],-MAP[1])
   const line=(points,m,color,wide,off=0)=>{g.beginPath();points.forEach(([x,s],i)=>g[i?'lineTo':'moveTo'](x*m,s+off));g.strokeStyle=color;g.lineWidth=wide;g.stroke()}
   for(const m of [-1,1]){
     for(const p of hidden){line(p,m,relief?'rgba(200,200,200,.45)':'rgba(96,98,108,.13)',relief?1.6:.9);line(p,m,relief?'rgba(60,60,60,.5)':'rgba(90,92,102,.3)',.35,.5)}
     for(const p of pressed){line(p,m,relief?'rgba(40,40,40,.4)':'rgba(96,98,108,.09)',2);line(p,m,relief?'#303030':'rgba(70,72,82,.5)',.5)}
   }
   // Faint dents from handling.
   for(let i=0;i<14;i++){
     const x=(r()-.5)*190,s=20+r()*165,a=r()*PI,l=6+r()*16
     line([[x,s],[x+cos(a)*l,s+sin(a)*l*.6]],1,relief?'rgba(60,60,60,.3)':below?'rgba(96,98,108,.04)':'rgba(96,98,108,.08)',.7)
   }
   g.restore()
 }
 const top=canvas(W,H,g=>draw(g,false,false)),low=canvas(W,H,g=>draw(g,false,true)),relief=canvas(W,H,g=>draw(g,true,false))
 relief.colorSpace=T.NoColorSpace
 // Thin paper lets some light through, so the shaded side never goes dark.
 const paper=(map,glow)=>new T.MeshStandardMaterial({map,bumpMap:relief,bumpScale:.7,metalness:0,roughness:.93,emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow})
 const label=canvas(256,128,g=>{
   const f=g.createLinearGradient(0,0,256,128)
   for(const [t,c] of [[0,'#c9953c'],[.3,'#f0cd7c'],[.5,'#c08a32'],[.75,'#ecc673'],[1,'#a97526']])f.addColorStop(t,c)
   g.fillStyle=f;g.fillRect(0,0,256,128)
   g.fillStyle='#1a1408';g.font='700 40px A,Arial,sans-serif';g.textBaseline='middle';g.fillText('3.7V',20,42);g.fillText('LiPo',20,88)
   g.font='700 22px A,Arial,sans-serif';g.fillText('+',222,34);g.fillText('–',222,98);g.fillRect(128,22,4,84)
   for(let i=0;i<5;i++)g.fillRect(144,30+i*15,[62,50,58,38,54][i],4)
 })
 return {top:paper(top,.03),under:paper(low,.22),label:new T.MeshStandardMaterial({map:label,metalness:.55,roughness:.34})}
})()

export function paperplane(scene,model){
 const p=new T.Group(),body=new T.Group(),finish={...finishes(),...paints()}
 body.scale.setScalar(U);p.add(body);scene.add(p)
 const sheets=[false,true].map(under=>{
   const o=new T.Mesh(paperGeometry(under),under?finish.under:finish.top)
   o.castShadow=o.receiveShadow=true;o.updateMorphTargets();body.add(o);return o
 })
 const {add,box,disc,rod,tube,ball,build}=assembly(finish)
 const Y=v3(0,1,0)
 // Flat molded strut: `w` along the plane, `t` across it.
 const strut=(a,b,w,t,color=BLACK)=>{
   const d=v3(...b).sub(v3(...a)),l=d.length(),mid=v3(...a).addScaledVector(d,.5)
   add('plastic',color,new RoundedBoxGeometry(t,l,w,2,min(t,w)*.3),mid.x,mid.y,mid.z,new T.Quaternion().setFromUnitVectors(Y,d.normalize()))
 }

 // ---- Module: a clamp on the keel ----
 const ARM=-14
 for(const m of [-1,1]){
   box('plastic',SATIN,m*4.9,7,0,2.4,17,22,[0,0,-m*OPEN],.6)
   for(const y of [2,12])disc('metal',0x8d949b,m*6.3,y,7.5,1.05,.7,[0,0,PI/2],12)
   for(let i=0;i<4;i++)box('plastic',BLACK,m*6.25,3+i*3,-1,.5,1,8,[0,0,-m*OPEN],.2)
 }
 box('plastic',SATIN,0,-5,0,12,6,20,null,1.2)
 box('plastic',BLACK,0,-15,0,11.5,17,13,null,1.2)
 box('plastic',SATIN,0,ARM,0,17,7.4,8.4,null,1)
 box('plastic',BLACK,0,-15,-6.7,7,11,1.2,null,.4)
 disc('metal',0x9aa1a8,0,-20.5,-6.9,1.25,1,[PI/2,0,0],14);disc('plastic',0x050506,0,-20.5,-7.45,.6,.2,[PI/2,0,0],6)
 // Receiver with its slide switch and lamp, ahead of the battery on the left side.
 box('plastic',BLACK,-8.6,8.5,-13,4.6,15,13,[0,0,OPEN],1)
 box('plastic',SATIN,-11,8.7,-13,.5,11.5,10,[0,0,OPEN],.2)
 box('metal',0xb8bec4,-11.3,11.8,-14.5,.5,2.2,5,[0,0,OPEN],.1);box('plastic',WHITE,-11.8,11.8,-15.4,1,1.5,1.7,[0,0,OPEN],.2)
 ball('glow',0xff2436,-11,5.4,-16,.75)
 // Battery: a foil pouch with a folded seam, strapped upright to the clamp.
 const cell=new RoundedBoxGeometry(5.4,19,11.5,3,1.5)
 {const at=cell.attributes,q=v3();for(let i=0;i<at.position.count;i++){q.fromBufferAttribute(at.position,i);at.uv.setXY(i,(q.y+9.5)/19,q.x>0?.5-q.z/11.5:.5+q.z/11.5)}}
 const BZ=1.5
 add('label',0,cell,-9.7,8,BZ,[0,0,OPEN])
 box('metal',GOLD,-9.4,-1.9,BZ,3,1.4,9.5,[0,0,OPEN],.3);box('plastic',0xe0b13c,-9.3,-2.5,BZ,3.4,.9,8,[0,0,OPEN],.2)
 for(const y of [2.5,13.5])box('plastic',SATIN,-9.6+(y-8)*.1,y,BZ,6.1,1.2,12.1,[0,0,OPEN],.4)
 // Red leads loop down, forward and up into the plug on the body.
 for(const k of [0,1])tube('plastic',RED,[[-9.3-k*.5,-2,BZ+1-k*3.4],[-10.4,-8,BZ-.5-k*2.4],[-10.2-k*.6,-17,-5-k*1.6],[-7.4-k*.6,-23-k*1.3,-11.5-k],[-3.6-k*.4,-21.4-k,-15.6],[-1.6+k*1.7,-14.5,-14.6],[-1.4+k*1.7,-9.5,-11.6]],.72,40,8)
 box('plastic',WHITE,-.6,-8.4,-10.8,5,3.6,3.4,null,.4);box('plastic',BLACK,-.6,-5.8,-10.4,6.2,3,4.6,null,.4)

 // ---- Arms, pods and struts up to the wings ----
 const POD=46,props=[]
 for(const m of [-1,1]){
   rod('plastic',BLACK,[m*7,ARM,0],[m*42,ARM,0],1.65,1.65,14)
   for(const [x,r,l] of [[10.5,2.7,5],[38.4,2.7,5.4],[35.4,2.15,1.6]])disc('plastic',SATIN,m*x,ARM,0,r,l,[0,0,PI/2],16)
   box('plastic',BLACK,m*POD,ARM,-1,10,9.6,17,null,1.7)
   box('plastic',SATIN,m*POD,ARM,-10.2,6.6,6.4,2.6,null,1)
   box('plastic',SATIN,m*POD,ARM+5,-1,6.6,1.4,10,null,.4)
   // Brass motor can showing through the window in the pod.
   box('plastic',0x08090a,m*(POD+4.9),ARM,-1.6,.6,6.6,9.6,null,.2);box('metal',GOLD,m*(POD+5.1),ARM,-1.6,.6,5.2,8,null,.25)
   box('plastic',0x08090a,m*POD,ARM-4.7,-1.6,6,.5,9,null,.2);box('metal',GOLD,m*POD,ARM-4.85,-1.6,4.6,.5,7.4,null,.2)
   disc('metal',0xb9bfc5,m*POD,ARM,9.4,3.5,5.4,[PI/2,0,0],24);disc('plastic',WHITE,m*POD,ARM,13,2.7,2.2,[PI/2,0,0],24)
   disc('metal',0xd8dde1,m*POD,ARM,17,.55,8,[PI/2,0,0],10)
   // Motor leads tucked along the arm.
   for(const k of [0,1])tube('plastic',k?0x1c4fa8:RED,[[m*(POD-4.8),ARM+2.2,3+k],[m*36,ARM+2.4,1.4+k*.9],[m*24,ARM+1.9,1+k*.9],[m*11,ARM+2.4,1.6+k*.9],[m*6,ARM+4.5,3+k]],.38,24,6)
   for(const [x,z,foot] of [[17.5,1,ARM+1],[POD,-1,ARM+4]]){
     const s=MODULE+z,h=1.05,at=fold(m,x+9,s,h),a=fold(m,x+3,s,h),b=fold(m,x+15,s,h),e=fold(m,x+9,s+5,h)
     const right=b.sub(a).normalize(),back=e.sub(at).normalize(),down=v3().crossVectors(right,back).normalize();if(down.y>0)down.negate()
     const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,v3().crossVectors(back,right).normalize(),back))
     // Long pad with cut corners, taped flat against the wing.
     const pad=new T.Shape([[-10.5,-2],[-7,-4.6],[7,-4.6],[10.5,-2],[10.5,2],[7,4.6],[-7,4.6],[-10.5,2]].map(c=>new T.Vector2(...c)))
     const plate=new T.ExtrudeGeometry(pad,{depth:1,bevelThickness:.3,bevelSize:.3,bevelSegments:1}).rotateX(-PI/2).translate(0,-.5,0),c=at.clone().addScaledVector(down,1)
     add('plastic',SATIN,plate,c.x,c.y,c.z,q)
     const head=[c.x+down.x*.4,c.y+down.y*.4,c.z],toe=[m*x,foot,z]
     strut(toe,head,4.6,2.1);strut([mix(head[0],toe[0],.14),mix(head[1],toe[1],.14),z],head,6.4,3.2,SATIN)
     if(x<POD)box('plastic',SATIN,m*x,ARM,z,5,5,6,null,.8)
   }
   // ---- Landing gear ----
   const AX=21.5,AY=-72,AZ=-2,R=13
   box('plastic',BLACK,m*3.5,-27,0,5,9,9,[0,0,m*.32],.9)
   strut([m*4,-27,0],[m*AX,AY+1,AZ],3.4,2.5)
   disc('plastic',SATIN,m*(AX-.3),AY,AZ,2.9,5,[0,0,PI/2],18)
   disc('metal',0x9aa1a8,m*(AX+7.1),AY,AZ,.8,1.2,[0,0,PI/2],10)
   const wheel=[[.001,2.9],[2.1,2.9],[2.6,2.5],[3.9,1.5],[4.1,.9],[4.1,-.9],[3.9,-1.5],[2.6,-2.5],[2.1,-2.9],[.001,-2.9]].map(([r,y])=>new T.Vector2(r,y)).reverse()
   add('plastic',BLACK,new T.LatheGeometry(wheel,28),m*(AX+4),AY,AZ,[0,0,PI/2])
   const tire=[[R-1.9,-1.1],[R-.7,-1.5],[R,-.7],[R,.7],[R-.7,1.5],[R-1.9,1.1],[R-2.1,0],[R-1.9,-1.1]].map(([r,y])=>new T.Vector2(r,y))
   add('plastic',BLACK,new T.LatheGeometry(tire,48),m*(AX+4),AY,AZ,[0,0,PI/2])
   // Four spokes, wide at the rim.
   const spoke=new T.Shape([[-1.05,3.4],[-.8,7],[-1.05,9.4],[-2.4,R-1.7],[2.4,R-1.7],[1.05,9.4],[.8,7],[1.05,3.4]].map(c=>new T.Vector2(...c)))
   for(let i=0;i<4;i++)add('plastic',BLACK,new T.ExtrudeGeometry(spoke,{depth:1.1,bevelEnabled:false}).translate(0,0,-.55).rotateZ(i*PI/2+PI/4).rotateY(PI/2),m*(AX+4),AY,AZ)

   const prop=new T.Group(),turning=assembly(finish),span=27.5;prop.position.set(m*POD,ARM,18.5);body.add(prop)
   for(const s of [0,PI])turning.add('plastic',SATIN,paddle(3).scale(span/3*m,span/3,span/3*m),0,0,0,[0,0,s])
   turning.disc('plastic',SATIN,0,0,0,2.3,4.6,[PI/2,0,0],18);turning.rod('plastic',BLACK,[0,0,2],[0,0,6.4],2,1.3,16)
   turning.build(prop);prop.rotation.z=m*.5
   const blur=smear(2.2,span,[[2,'#c4c7cc']],.4);blur.rotation.x=-m*PI/2;blur.visible=false;prop.add(blur)
   props.push({prop,blur,m,blades:prop.children.filter(o=>o!==blur),rate:0})
 }
 rod('plastic',BLACK,[-16.4,-59,-1.4],[16.4,-59,-1.4],.95,.95,12)

 // The extra Alex asked for: an RC antenna, up through the fold behind the clamp.
 box('plastic',BLACK,0,9,14,3.4,7,5,null,.7)
 disc('plastic',BLACK,0,16,14.6,1.5,8,null,14);rod('plastic',BLACK,[0,19,14.8],[0,92,25],.72,.42,8);ball('plastic',BLACK,0,92,25,1.25)
 build(body)

 const flex={load:0,wind:0,time:0,yaw:0}
 return {p,model,fly(position,q,blend,dt=0,rpm=.6,stick){
   p.position.lerp(position,blend);p.quaternion.slerp(q,blend)
   const ease=min(1,dt*10),pace=stick?.v?.length()??0,turn=(stick?.rudder||0)+(stick?.stickX??0)*.7
   flex.yaw+=(clamp(turn,-1,1)-flex.yaw)*ease
   // There are no flaps. The kit steers by running one propeller faster.
   for(const o of props){
     const speed=max(0,rpm*(1+o.m*.3*flex.yaw))
     o.prop.rotation.z-=o.m*dt*(2+speed*62)
     for(const b of o.blades)b.visible=rpm<.5
     o.blur.visible=rpm>.16;o.blur.material.opacity=min(1,speed*1.4)
   }
   const load=stick?.air?min(1,(stick.omega?.length()??0)*.32)+.15:0
   flex.load+=(load-flex.load)*ease;flex.wind+=((stick?.air?min(1,pace/12):min(.4,rpm*.4))-flex.wind)*ease
   flex.time+=dt*(16+pace*1.6)
   for(const o of sheets){o.morphTargetInfluences[0]=flex.load;o.morphTargetInfluences[1]=flex.wind*sin(flex.time)*(.6+.4*sin(flex.time*.37))}
 }}
}
