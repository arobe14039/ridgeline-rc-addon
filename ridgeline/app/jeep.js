import * as T from 'three'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {mat,group,mesh,box,disc,ring,bake,texture,lensGlass} from './vehicle.js'
// Axial SCX30 Jeep CJ-7 "Renegade" with GenRight armor. Drawn in the K10's
// millimeters, because both sit on the same chassis: y = 0 on the ground at
// ride height, z = 0 midway between the axles, nose toward -z.
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign}=Math,tau=2*PI
const armor=mat(0x505153,.05,.66),satin=mat(0x17181a,.05,.5),dark=mat(0x08090a,0,.8),grain=mat(0x1b1c1f,0,.78)
const hardware=mat(0x24262a,.5,.42),bright=mat(0xc9cdd1,.85,.24),pan=mat(0x111214,0,.72)
const amber=mat(0xf07c12,.05,.24,{emissive:0x4a1c00})
export const seatBlack=mat(0x20232a,0,.74),beadlock=mat(0xbd1a20,.08,.4)
const tireRubber=mat(0x161617,0,.82),lugRubber=mat(0x1d1d1e,0,.9)
// The body is drawn this much higher than it sits over the frame.
const SIT=1.6
export const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export const mix=(a,b,t)=>a+(b-a)*t

export const tube=(p,m,r,points)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),points.length>2?points.length*3:1,r,r<.5?6:10,false),m)
// Closed outline through [x, y, corner radius].
export function outline(points,Kind=T.Shape){
 const s=new Kind(),n=points.length
 points.forEach(([x,y,r=0],i)=>{
  const [px,py]=points[(i+n-1)%n],[qx,qy]=points[(i+1)%n]
  const a=hypot(px-x,py-y),b=hypot(qx-x,qy-y),k=min(r,a*.49,b*.49)
  const from=[x+(px-x)/a*k,y+(py-y)/a*k],to=[x+(qx-x)/b*k,y+(qy-y)/b*k]
  i?s.lineTo(...from):s.moveTo(...from)
  if(k)s.quadraticCurveTo(x,y,...to)
 })
 s.closePath();return s
}
export const extrude=(shape,depth,bevel,fine=2)=>new T.ExtrudeGeometry(shape,{depth:max(.01,depth-2*bevel),bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:fine,curveSegments:fine*3}).translate(0,0,bevel)
// Upright sheet on side s, outlined in [z, y], from x inward by depth.
export function sheet(p,m,s,x,depth,points,bevel=.12,holes=[]){
 const shape=outline(points.map(([z,y,r])=>[-z,y,r]))
 for(const h of holes)shape.holes.push(outline(h.map(([z,y,r])=>[-z,y,r]),T.Path))
 const a=mesh(p,extrude(shape,depth,bevel),m)
 a.rotation.y=PI/2;a.position.x=s>0?x-depth:-x
 return a
}
// Sheet that faces the nose or tail, outlined in [x, y], starting at z.
export const front=(p,m,z,depth,points,bevel=.12,holes=[])=>{
 const shape=outline(points)
 for(const h of holes)shape.holes.push(outline(h,T.Path))
 return mesh(p,extrude(shape,depth,bevel),m,0,0,z)
}
export const mirror=points=>[...points,...points.toReversed().map(([x,y,r])=>[-x,y,r])]
export const decal=(map,opts)=>mat(0xffffff,0,.38,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...opts})
export const FACE='"Helvetica Neue",Helvetica,Arial,"Liberation Sans",Roboto,sans-serif'
// Text stretched to an exact box, so every device's own font fills it alike.
export function lettering(c,text,x,y,w,h,weight=700){
 c.save();c.font=weight+' 200px '+FACE;c.textAlign='left';c.textBaseline='alphabetic'
 const m=c.measureText(text),cap=m.actualBoundingBoxAscent,wide=m.actualBoundingBoxRight+m.actualBoundingBoxLeft
 c.translate(x,y+h);c.scale(w/wide,h/cap);c.translate(m.actualBoundingBoxLeft,0)
 return ()=>c.restore()
}

// ---- Hood -------------------------------------------------------------------
const NOSE=-64.8,COWL=-11.4,SEAM=-21,EDGE=46.4
const blunt=z=>1-sqrt(1-max(0,1-(z-NOSE)/3)**2)
const halfWidth=z=>21.6+7.7*(1-(1-min(1,(z-NOSE)/36))**2)-2.5*blunt(z)
const crown=z=>mix(55,57.6,min(1,(z-NOSE)/40))-3*blunt(z)
// Point at distance s across the hood from its centerline, over the shoulder
// and down the side.
const SHOULDER=5
const span=z=>{const w=halfWidth(z);return w-SHOULDER+SHOULDER*PI/2+crown(z)-1.3-SHOULDER-EDGE}
const ridge=z=>mix(8,11.9,(z+58)/37)
function hood(s,z,lift=0){
 const w=halfWidth(z),top=crown(z),flat=w-SHOULDER,a=abs(s),k=sign(s)||1
 // Raised center panel, wider toward the cowl, with a stepped front edge.
 const power=.8*smooth(ridge(z)+.7,ridge(z),a)*smooth(NOSE+1.4,NOSE+3,z)*smooth(SEAM+.4,SEAM-.2,z)
 if(a<=flat)return [k*a,top-1.3*(a/flat)**2.4+power+lift,z]
 const y=top-1.3-SHOULDER,arc=SHOULDER*PI/2
 if(a<=flat+arc){const t=(a-flat)/SHOULDER;return [k*(flat+(SHOULDER+lift)*sin(t)),y+(SHOULDER+lift)*cos(t),z]}
 return [k*(w+lift),y-(a-flat-arc),z]
}
const SPAN=40
function hoodSkin(p,m,lift,z0=NOSE,z1=COWL){
 const across=104,along=lift?36:52,xyz=[],uv=[],index=[]
 for(let j=0;j<=along;j++){
  const z=lift?mix(z0,z1,j/along):z0+(z1-z0)*(j/along)**1.5,l=span(z)
  for(let i=0;i<=across;i++){
   const s=(i/across*2-1)*l
   xyz.push(...hood(s,z,lift));uv.push((z-NOSE)/(COWL-NOSE),1-(s/SPAN+1)/2)
   const k=j*(across+1)+i
   if(i<across&&j<along)index.push(k,k+across+1,k+1,k+1,k+across+1,k+across+2)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 return mesh(p,g,m)
}
// Silver Renegade stripes over the hood and a gray panel behind them. Canvas x
// follows z, canvas y crosses the hood.
function hoodArt(){
 const X=34,W=Math.round((COWL-NOSE)*X),H=Math.round(SPAN*2*X/1.6),k=H/(SPAN*2)
 return texture(W,H,c=>{
  const at=(z,s)=>[(z-NOSE)*X,(s+SPAN)*k]
  const black='#121215',silver='#d9dadd'
  let z=-47
  for(const [w,color] of [[.22,black],[2.75,'#6f7072'],[.3,black],[1.8,'#64656a'],[.42,black],[1.8,silver],[.42,black],[1.25,silver],[.46,black],[.6,silver],[.4,black],[.46,silver],[.2,black]]){
   c.fillStyle=color;c.beginPath()
   for(const [end,dir] of [[z,1],[z-w,-1]])for(let s=-SPAN*dir;abs(s)<=SPAN;s+=dir)c.lineTo(...at(end,min(max(s,-span(end)+1.2),span(end)-1.2)))
   c.fill();z-=w
  }
  c.fillStyle='#5d5e60';c.strokeStyle=black;c.lineWidth=7;c.beginPath()
  for(const [z,s] of [[-46.3,-8.1],[-21.6,-11.6],[-21.6,11.6],[-46.3,8.1]])c.lineTo(...at(z,s))
  c.closePath();c.fill();c.stroke()
  // The name reads from the outside on both flanks.
  for(const s of [-1,1]){
   c.save();c.translate(...at(-34.3,s*(span(-34)-4.5)));if(s>0)c.scale(-1,1);else c.scale(1,-1)
   const w=22.4*X,h=3.35*k,done=lettering(c,'Renegade',-w/2,-h/2,w,h,700)
   c.lineJoin='round';c.strokeStyle=black;c.lineWidth=30;c.strokeText('Renegade',0,0)
   c.fillStyle='#eceded';c.fillText('Renegade',0,0);done()
   c.restore()
  }
 })
}

// ---- Body -------------------------------------------------------------------
const ARCH=[[66,32],[62.8,38.4,3],[56.6,42,4],[48.6,43.4,5],[40.6,42.8,4],[34.6,39,3],[30.4,32.8,3],[28.4,26.6]]
const SKIN=29.6
export const badge=(p,m,s,x,y,z,w,h)=>{const a=mesh(p,new T.PlaneGeometry(w,h),m,s*x,y,z);a.rotation.y=s*PI/2;a.castShadow=false;return a}
let art
function decals(){
 return art??={
  hood:decal(hoodArt(),{metalness:.25,roughness:.32}),
  banner:decal(texture(1536,150,c=>{
   c.fillStyle='rgba(190,196,204,.16)';c.fillRect(0,0,1536,150)
   c.transform(1,0,-.2,1,24,0)
   for(const [text,x,w] of [['GENRIGHT',24,704],['OFF',806,232],['ROAD',1090,390]]){
    const done=lettering(c,text,x,24,w,100,900)
    c.lineJoin='round';c.strokeStyle=c.fillStyle='#eef0f2';c.lineWidth=11;c.strokeText(text,0,0);c.fillText(text,0,0);done()
   }
   c.strokeStyle='#eef0f2';c.lineWidth=4;c.beginPath();c.arc(768,112,15,0,tau);c.stroke()
   c.fillStyle='#eef0f2';c.font='700 20px '+FACE;c.textAlign='center';c.fillText('R',768,119)
  }),{side:T.DoubleSide,roughness:.5}),
  scale:decal(texture(560,150,c=>{
   c.fillStyle='#0d0e0f';c.beginPath();c.roundRect(1,1,558,148,34);c.fill()
   const g=c.createLinearGradient(0,0,0,150);g.addColorStop(0,'#eef0f1');g.addColorStop(1,'#c3c6c9')
   c.fillStyle=g;c.beginPath();c.roundRect(13,13,534,124,26);c.fill()
   // Squared technical lettering, drawn as strokes.
   c.strokeStyle='#121314';c.lineWidth=17;c.lineJoin='round'
   const glyph={S:[[1,0,0,0,0,.5,1,.5,1,1,0,1]],C:[[1,0,0,0,0,1,1,1]],X:[[0,0,1,1],[1,0,0,1]],3:[[0,0,1,0,1,1,0,1],[.25,.5,1,.5]],0:[[0,0,1,0,1,1,0,1,0,0,.2,0]]}
   ;[['S',44],['C',138],['X',230],['3',354],['0',448]].forEach(([k,x])=>glyph[k].forEach(l=>{
    c.beginPath();for(let i=0;i<l.length;i+=2)c.lineTo(x+l[i]*70,42+l[i+1]*66);c.stroke()
   }))
  }),{metalness:.3,roughness:.35}),
  // Molded name: lit from above, so only its edges show against the paint.
  jeep:decal(texture(512,220,c=>{
   const done=lettering(c,'Jeep',20,22,472,140,700)
   c.fillStyle='rgba(255,235,230,.5)';c.fillText('Jeep',-3,-5);c.fillStyle='rgba(12,0,2,.7)';c.fillText('Jeep',4,6)
   c.globalCompositeOperation='destination-out';c.fillText('Jeep',0,0);done()
  })),
  // Axial emblem pressed into the door: a split ring around a forked stem.
  door:decal(texture(320,320,c=>{
   const cut=(color,dx,dy)=>{
    c.save();c.translate(160+dx,160+dy);c.strokeStyle=color;c.lineWidth=10;c.lineCap=c.lineJoin='round'
    const arc=(r,a,b)=>{c.beginPath();c.arc(0,0,r,a*PI,b*PI);c.stroke()},path=(...v)=>{c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.stroke()}
    arc(118,.64,1.26);arc(118,-.26,.36);arc(66,.72,1.08);arc(66,-.08,.28)
    path(-84,-83,-50,-70,-64,-22);path(84,-83,50,-70,64,-22)
    path(-44,110,-30,70,-54,40);path(44,110,30,70,54,40)
    path(-22,-132,-22,-20,-46,8,-30,34,0,12,30,34,46,8,22,-20,22,-132)
    c.restore()
   }
   cut('rgba(130,133,136,.5)',2,3);cut('#141516',0,0)
  })),
  plate:mat(0xffffff,.05,.45,{map:texture(512,300,c=>{
   c.fillStyle='#101113';c.fillRect(0,0,512,300);c.strokeStyle='#3b3d40';c.lineWidth=8;c.strokeRect(8,8,496,284)
   c.fillStyle='#e6b81e';let done=lettering(c,'CALIFORNIA',128,34,256,42,700);c.fillText('CALIFORNIA',0,0);done()
   done=lettering(c,'AXICJ-7',58,104,396,140,700);c.fillText('AXICJ-7',0,0);done()
   c.fillStyle='#cfd6e6';c.fillRect(26,30,74,44);c.fillStyle='#b32a2a';c.fillRect(412,30,74,44)
  })}),
  // Printed floor: gray pads, seams and tread-pattern mats on gloss black.
  floor:mat(0xffffff,.05,.42,{map:texture(1024,1536,c=>{
   const U=1024/56,at=(x,z)=>[(x+28)*U,(z+9)*U]
   c.fillStyle='#0b0c12';c.fillRect(0,0,1024,1536)
   const pad=(x,z,w,d,r=26)=>{c.fillStyle='#47494c';c.beginPath();c.roundRect(...at(x,z),w*U,d*U,r);c.fill()}
   const seam=(...v)=>{c.strokeStyle='#17181d';c.lineWidth=3;c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(...at(v[i],v[i+1]));c.stroke()}
   for(const s of [-1,1]){
    c.save();c.beginPath();c.rect(...at(s*14.4-9.5,-6),19*U,13.6*U);c.clip();c.fillStyle='#0b0c12'
    for(let i=0;i<13;i++)for(let j=0;j<12;j++){
     const [x,y]=at(s*14.4-10+i*1.7+(j%2)*.8,-6+j*1.25);c.save();c.translate(x,y);c.rotate(i%2?.5:-.5);c.fillStyle='#595b5e';c.fillRect(-13,-7,24,13);c.fillRect(2,-3,12,14);c.restore()
    }
    c.restore()
    pad(s*14.4-8.6,8.4,17.2,17)
    for(const x of [-4,0,4])seam(s*14.4+x,8.4,s*14.4+x,21)
    seam(s*14.4-8,21,s*14.4+8,21);pad(s*24.6-3,32,6,28,8)
   }
   pad(-19.4,38,38.8,20);seam(-19.4,46,19.4,46);for(const x of [-15.6,15.6])seam(x,38,x,58)
   c.fillStyle='#47494c';c.fillRect(...at(-28,61),56*U,18*U)
   for(let x=-26;x<28;x+=4.2){seam(x,61,x,78);seam(x+.7,61,x+.7,78)}
   c.globalAlpha=.25;for(let i=0;i<9000;i++){c.fillStyle=i%2?'#a9abad':'#000';c.fillRect((i*7919)%1024,(i*104729)%1536,2,2)}
  })}),
  gauges:mat(0xffffff,.05,.3,{map:texture(1024,320,c=>{
   c.fillStyle='#0a0b10';c.fillRect(0,0,1024,320);c.strokeStyle=c.fillStyle='#b9c4cf'
   for(const [x,y,r] of [[90,110,46],[500,150,118],[730,96,44],[868,96,44]]){
    c.lineWidth=5;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
    for(let i=0;i<11;i++){const a=2.4+i*.44;c.beginPath();c.moveTo(x+r*.72*cos(a),y+r*.72*sin(a));c.lineTo(x+r*.9*cos(a),y+r*.9*sin(a));c.stroke()}
    c.strokeStyle='#d8462c';c.beginPath();c.moveTo(x,y);c.lineTo(x-r*.6,y-r*.2);c.stroke();c.strokeStyle='#b9c4cf'
   }
   c.lineWidth=4;c.strokeRect(690,190,210,64);c.strokeStyle='#4f8fd6';c.strokeRect(730,206,130,32)
   for(let i=0;i<4;i++){c.strokeStyle='#8a939c';c.beginPath();c.arc(220+(i%2)*70,100+(i>>1)*90,16,0,tau);c.stroke()}
  })})
 }
}
function bolts(p,s,x,list,r=.26){for(const [z,y] of list)disc(p,armor,s*x,y,z,r,.3,8).rotation.set(0,0,PI/2)}

function tub(p,paint,lamp){
 const art=decals()
 for(const s of [-1,1]){
  // Painted tub with its door opening, then the armor bolted over it.
  sheet(p,paint,s,SKIN,1.6,[[77,33],[77.8,51.4,.8],[28.4,51.4,1.6],[26.6,45,8],[24.6,38,5],[19,34.9,4],[-5,34.9,3],[-8.2,38.6,3],[-8.2,57.2,.8],[-20.6,57,1],[-20.8,46.4],[-20.8,30],[27,30],[29.4,34.4],[33.4,40.6,3],[40.4,44.2,4],[48.6,44.8,5],[57,43.4,4],[63.6,39.6,3],[67,33]],.3)
  mesh(p,new T.CapsuleGeometry(.85,47,4,12),paint,s*28.7,51,53).rotation.x=PI/2
  sheet(p,armor,s,SKIN+.6,.7,[[77.4,31.4,.6],[78.2,49.9,.6],[29.8,49.9,.7],[28.2,43.4,8],[26.2,37.2,5],[22.4,33.7,1],[30.9,33.7],...ARCH.slice(0,-2).toReversed()],.12)
  sheet(p,armor,s,SKIN+.6,.7,[[31.2,33.5],[28.4,26.6,.6],[-24.6,26.6,.6],[-26.2,33.5,.4]],.12)
  // Front corner guard slants forward into the fender.
  sheet(p,armor,s,SKIN+.6,.7,[[-20.9,33.7],[-20.9,46.6],[-36,46.6],[-35.4,44.4],[-31.4,41.6,1],[-27.6,36.4,1],[-26.4,33.7]],.12)
  bolts(p,s,SKIN+.62,[[74,48.4],[64.6,48.4],[55.2,48.4],[45.8,48.4],[36.4,48.4],[30.8,48],[29.4,41.4],[76.4,41],[75.6,33.4],[25.4,32.3],[17,32.3],[8.6,32.3],[.2,32.3],[-8.2,32.3],[-16.6,32.3],[-24.4,32.3],[28.6,30]])
  // Half door, cut down toward the seat.
  sheet(p,armor,s,SKIN+.8,1.6,[[27.4,50.9,1.2],[25.6,42.6,7],[23.8,36.6,4],[18.6,35.8,2],[-4.4,35.8,2.6],[-7.6,38.8,3],[-7.6,57.8,1],[-3,57.8,1.2],[8.6,50.9,1.6]],.24)
  badge(p,art.door,s,SKIN+.84,50.6,-2.3,6.6,6.6)
  // Paddle latch, set in a recessed frame.
  for(const [y,z,h,w] of [[49.4,23.9,.18,4],[47.2,23.9,.18,4],[48.3,25.8,2.2,.18],[48.3,24.8,2.2,.18],[48.3,21.9,2.2,.18]])box(p,dark,s*(SKIN+.78),y,z,.18,h,w,.05)
  for(const y of [41,55.4])box(p,satin,s*(SKIN+.5),y,-8.2,1,1.5,.9,.25)
  badge(p,art.scale,s,SKIN+.06,45,-16.6,8.1,2.17)
  badge(p,art.jeep,s,SKIN+.06,36.5,-13.2,6.9,2.95)
  // Rock slider: a step tube that stands off the sill.
  tube(p,satin,.8,[[s*29.6,28,24.4],[s*31,28,21.4],[s*33,27.9,17.6],[s*33.2,27.9,14],[s*33.2,27.9,-12],[s*33,27.9,-15.6],[s*31,28,-18.6],[s*29.6,28,-21]])
  box(p,satin,s*31.6,28.2,1,3.2,.7,14,.25)
  // Painted inner arch above the tire.
  box(p,paint,s*17.2,38,46,.6,10,20,.2);box(p,dark,s*17,37.6,48,.5,11,36,.2)
  for(let i=1;i<ARCH.length;i++){
   const [z0,y0]=ARCH[i-1],[z1,y1]=ARCH[i],a=box(p,dark,s*23,(y0+y1)/2+.05,(z0+z1)/2,12.4,.4,hypot(z1-z0,y1-y0)+.7)
   a.rotation.x=-Math.atan2(y1-y0,z1-z0)
  }
  box(p,paint,s*28.4,46.6,-9,1.6,11,3.4,.3)
 }
 // One-piece floor above the chassis, with its printed sheet.
 box(p,pan,0,43.9,34.4,56.6,.6,85,.1)
 const sheetMetal=mesh(p,new T.PlaneGeometry(56,84),art.floor,0,44.24,33);sheetMetal.rotation.x=-PI/2;sheetMetal.castShadow=false
 // Tail: recessed tailgate, folded corner guards, round lamps and fuel filler.
 front(p,paint,76.4,1.4,mirror([[29.4,31.4,.8],[29.4,51.4,1.2]]),.3)
 front(p,paint,77.6,.5,mirror([[18.6,31.6,.5],[18.6,50.8,.6]]),.2,[mirror([[17,38.4,.9],[17,48.8,1.2]])])
 for(const s of [-1,1]){
  front(p,armor,77.6,.7,[[s*30.2,31.4,.8],[s*30.2,49.9,.8],[s*18.9,49.9,.7],[s*18.9,31.4,.7]],.12)
  box(p,paint,s*14.2,36.2,78.1,2.7,3.4,.7,.3);box(p,paint,s*14.2,37.8,78.2,3,1,.9,.3)
  disc(p,armor,s*24.6,43.8,78.3,3.3,.5,32);ring(p,armor,s*24.6,43.8,78.5,2.3,.42,28)
  const glow=mesh(p,new T.SphereGeometry(1.95,24,12),lamp,s*24.6,43.8,78.4);glow.scale.z=.45
  for(const [x,y] of [[27.6,48.5],[20.6,48.5],[27.6,32.8],[20.6,32.8],[20.6,40.6]])disc(p,armor,s*x,y,78.35,.26,.3,8)
 }
 box(p,dark,24.6,37.1,78.3,4.6,5.4,.5,.6);disc(p,satin,24.6,37.1,78.6,1.6,.6,24);box(p,hardware,24.6,37.1,78.95,1.9,.6,.4,.15)
 const name=mesh(p,new T.PlaneGeometry(14.4,6.2),art.jeep,0,43,77.84);name.castShadow=false
}

function nose(p,paint){
 const art=decals()
 hoodSkin(p,paint,0)
 const skin=hoodSkin(p,art.hood,.05);skin.castShadow=false;skin.renderOrder=1
 // Hinges, seam, lower lip and T-handle latches.
 const seam=[];for(let i=-20;i<=20;i++)seam.push(hood(i/20*(span(SEAM)-.4),SEAM,.02))
 tube(p,mat(0x5e0806,0,.7),.09,seam)
 for(const s of [-1,1]){
  tube(p,paint,.35,Array.from({length:9},(_,i)=>{const z=mix(NOSE+.4,COWL,i/8);return [s*(halfWidth(z)-.1),EDGE+.25,z]}))
  const y=hood(17,SEAM)[1]
  box(p,paint,s*17,y+.2,SEAM-.2,3,.9,2.2,.35);box(p,paint,s*17,y+.05,SEAM-3,2.2,.7,4,.3)
  const w=halfWidth(-60.4)
  tube(p,satin,.42,[[s*(w+.4),47,-60.4],[s*(w+.3),49.6,-60.4]]);tube(p,satin,.4,[[s*(w-.1),50.2,-62],[s*(w+.3),50.4,-60.4],[s*(w+.4),50.2,-58.8]])
 }
 // Grille panel, molded black, with seven open slots.
 const slots=Array.from({length:7},(_,i)=>{const x=(i-3)*2.62;return [[x-.88,35.4,.85],[x+.88,35.4,.85],[x+.88,50.4,.85],[x-.88,50.4,.85]]})
 front(p,satin,NOSE-.3,2,mirror([[14.8,31,1],[17.2,38.6,3],[19.2,43.4,3],[19.6,46.6,3],[18.6,50.4,3.4],[13.6,52,4]]),.4,slots)
 box(p,dark,0,43,NOSE+2.4,20,18,.4)
 for(let i=0;i<13;i++)box(p,hardware,0,35.4+i*1.25,NOSE+2.1,18.6,.13,.2)
 const lens=mat(0x858b90,.3,.14,{emissive:0x1b1d1f})
 for(const s of [-1,1]){
  const x=s*13.3,face=NOSE-.3
  ring(p,satin,x,45.6,face-.1,3.9,.42);disc(p,dark,x,45.6,face,3.8,.4,40)
  const dome=mesh(p,new T.SphereGeometry(3.45,32,16),lens,x,45.6,face-.1);dome.scale.z=.3
  for(let i=-3;i<=3;i++){const h=sqrt(11.4-i*i);box(p,bright,x+i*.96,45.6,face-.55-.24*(h/3.4),.07,1.75*h,.1)}
  for(let i=-2;i<=2;i++){const h=sqrt(11.4-i*i*1.6);box(p,bright,x,45.6+i*1.26,face-.55-.24*(h/3.4),1.75*h,.06,.1)}
  ring(p,satin,s*12.7,37.9,face-.1,2.65,.25);disc(p,dark,s*12.7,37.9,face,2.6,.4,32)
  const turn=mesh(p,new T.SphereGeometry(2.4,28,12),amber,s*12.7,37.9,face-.1);turn.scale.z=.34
  for(let i=-3;i<=3;i++)box(p,amber,s*12.7+i*.6,37.9,face-.78,.12,2*sqrt(4.6-i*i*.36),.2,.04)
 }
 // Flat-topped tube fenders that taper forward, then sweep down to the grille.
 for(const s of [-1,1]){
  const edge=[[30.2,-34],[30.1,-41],[29.4,-48],[28,-54],[26,-59.6],[23.4,-64.2]]
  const plan=outline([[s*27.6,20.9],...edge.map(([x,z],i)=>[s*x,-z,i&&i<5?3:.5]),[s*18.4,64.6],[s*18.4,58],[s*22,46],[s*24.6,34]])
  const top=mesh(p,extrude(plan,.8,.15),satin);top.rotation.x=-PI/2;top.position.y=45.9
  tube(p,satin,1.05,[...edge.slice(0,-1).map(([x,z])=>[s*(x-.6),45.4,z]),[s*23.4,45.2,-63.6],[s*21,42.8,-65],[s*18.6,38.4,-65.3],[s*16.6,32.6,-65.2]])
  front(p,satin,NOSE-.2,.9,[[s*18,46],[s*23.4,46,1],[s*20.4,41.4,3],[s*18,36.6,3],[s*16,32],[s*14.6,32]],.12)
  sheet(p,dark,s,19.4,.5,[[-21,30],[-21,46],[-63,46],[-63,40],[-55,39.4,3],[-43,39.4,3],[-36,33,3],[-30,30]],0)
  box(p,dark,s*24.6,36.6,-22,9.6,17.4,.8);box(p,dark,s*24.6,44.9,-28.6,9.6,.5,13)
 }
 box(p,dark,0,42,-21,40,14,.6)
}

function bumpers(p){
 // Stubby plate bumper: flat face, folded wings, hoop leaning forward.
 sheet(p,satin,1,13.7,27.4,[[-64,29.6,.4],[-64,34.6,.4],[-68.6,34.6,.5],[-70.2,33,.4],[-69,29.6,.5]],.25)
 for(const s of [-1,1]){
  const wing=mesh(p,extrude(outline([[s*13.4,63.6],[s*13.4,69.2],[s*17.4,66.2,.4],[s*18,63.6,.4]]),4.4,.3),satin);wing.rotation.x=-PI/2;wing.position.y=30
  box(p,satin,s*13.9,32,-69.2,.5,4.4,1,.15)
  sheet(p,satin,s,10,1.3,[[-60,26.6],[-60,33],[-65,33],[-65,26.6,1]],.15)
  disc(p,bright,s*12.7,34.8,-68.2,.42,.5,6).rotation.x=0
 }
 tube(p,satin,1.05,[[12.2,34.4,-66.4],[10.6,39.6,-68],[8.2,47,-70.4],[6.7,50.8,-71.6],[4.4,53.2,-72.3],[0,54,-72.6],[-4.4,53.2,-72.3],[-6.7,50.8,-71.6],[-8.2,47,-70.4],[-10.6,39.6,-68],[-12.2,34.4,-66.4]])
 // Rear plate bumper tucked under the tub, with the license plate.
 front(p,satin,73.6,4.4,mirror([[22.6,27,.5],[28,31.2,.4]]),.25)
 for(const s of [-1,1]){
  box(p,satin,s*18.6,29.2,78.1,1.1,4,.8,.2)
  for(const [x,y] of [[24.4,30],[24.4,28.4],[22.8,30],[14.8,30],[14.8,28.4]])disc(p,hardware,s*x,y,78.1,.28,.35,8)
 }
 box(p,satin,0,30.4,78.2,12,7.4,.8,.4)
 const plate=mesh(p,new T.PlaneGeometry(10.8,6.3),decals().plate,0,30.8,78.63);plate.castShadow=false
 for(const x of [-4.6,4.6])disc(p,hardware,x,27.2,78.6,.55,.5,10)
}

function windshield(p,paint){
 const art=decals(),w=group(p,0,56.8,-11.6);w.rotation.x=.525
 // Hinged frame with the banner across the top of the glass.
 front(w,paint,-1.1,2.4,mirror([[28.4,-.6,.6],[28,24.6,1.8]]),.4,[mirror([[25.5,5.2,1.6],[25.2,22.4,1.6]])])
 front(w,bright,-.5,.8,mirror([[25.6,5.1,1.6],[25.3,22.5,1.6]]),.05,[mirror([[25.2,5.5,1.4],[24.9,22.1,1.4]])])
 const pane=mesh(w,new T.PlaneGeometry(50.6,17),lensGlass,0,13.8,-.1);pane.castShadow=false
 const sign=mesh(w,new T.PlaneGeometry(47,4.1),art.banner,0,19.9,-.4);sign.rotation.y=PI;sign.castShadow=false
 for(const y of [.9,1.8,2.7,3.6])box(w,paint,0,y,-1.45,47,.3,.35,.14)
 // Both wipers park to the passenger side.
 for(const [x,y] of [[16.6,6.4],[-4.2,6]]){
  const arm=group(w,x,y,-1.7);arm.rotation.z=.27
  box(arm,satin,.6,.5,0,15.4,.5,.5,.2);box(arm,dark,.6,.1,.4,15.8,.4,.35,.12)
  tube(arm,satin,.52,[[-8,-.7,-.2],[-4,.1,-.3],[1.4,.5,0]]);disc(arm,satin,-8,-.7,.1,.95,1.3,14)
 }
 // Scuttle, fresh-air vent, hinges and mirrors on bent wire.
 box(p,paint,0,55.6,-10.4,57,3,4,.8);box(p,paint,0,49,-9.2,57,13,1.8,.4)
 const lid=crown(-15);box(p,satin,0,lid+.25,-15.2,17.6,.8,4.8,.3)
 for(let i=-10;i<=10;i++)for(const z of [-17.2,-13.2])box(p,dark,i*.8,lid+.66,z,.35,.1,.4)
 for(const s of [-1,1]){
  box(p,paint,s*27.6,58.6,-11.8,2.4,4.6,1.4,.4);box(p,paint,s*29,57.2,-12.6,2.2,1.2,2,.35)
  for(const y of [57.6,59.8])disc(p,paint,s*27.6,y,-12.6,.35,.4,8)
  tube(p,bright,.3,[[s*28.6,57.4,-13.2],[s*30.6,58,-13.4],[s*32,60.4,-13.2],[s*32.2,63,-12.6]])
  const mirrorHead=group(p,s*32.2,66,-11.8);mirrorHead.rotation.y=-s*.16
  box(mirrorHead,satin,0,0,0,6.2,6.8,1.1,.5)
  const back=mesh(mirrorHead,new T.ConeGeometry(3.7,1.3,4,1),satin,0,0,-1);back.rotation.set(-PI/2,PI/4,0)
  box(mirrorHead,bright,0,0,.58,5.2,5.8,.08,.04)
 }
}

function cage(p){
 const R=1.02,bar=(...points)=>tube(p,satin,R,points),thin=(r,...points)=>tube(p,satin,r,points)
 const screw=(s,x,y,z)=>{disc(p,satin,s*x,y,z,1.35,1.5,16).rotation.set(0,0,PI/2);disc(p,dark,s*(x+.72),y,z,.75,.12,6).rotation.set(0,0,PI/2)}
 for(const s of [-1,1]){
  // Side rail, tail bend, and a rear leg that kinks halfway down.
  bar([s*25,76.2,2.6],[s*25,76.5,20],[s*25,76.8,36],[s*25,76.5,56],[s*25,76.2,63],[s*25,75.2,66.8],[s*25,72.6,68.6],[s*25.2,67,70],[s*25.4,62.4,71.2],[s*25.4,60.4,71.4],[s*25.6,52,71])
  bar([s*25.6,51.9,72],[s*25.7,51.9,52],[s*25.7,51.9,31.4])
  // Front leg and its corner loop, center post and its two gussets.
  bar([s*25,76.4,2.8],[s*25.4,67.4,-1],[s*25.9,58,-5])
  thin(.62,[s*25,75.6,7.4],[s*25.1,73,6.6],[s*25.2,71.2,4.4],[s*25.2,70.6,.6])
  bar([s*25,76.6,36],[s*25.3,64,33.6],[s*25.7,51.4,31.2])
  for(const [z,k] of [[40,1],[31.6,-1]])thin(.62,[s*25,76.2,z],[s*25.1,71.6,35.1+k*.4])
  thin(.85,[s*25.7,56.8,32.2],[s*25.6,56.8,38.6],[s*25.6,56,41.4],[s*25.6,52.6,46.6])
  // Roof tubes: raised over the seats, spreading and dropping to the tail.
  bar([s*6.8,76.2,2.6],[s*6.8,77.8,6.4],[s*6.8,78.1,10],[s*6.8,78.1,35])
  bar([s*6.8,78.1,35.4],[s*11.6,78,52],[s*13,77.6,57],[s*14.4,75.6,64],[s*15.2,73.4,68])
  thin(.85,[s*15,73.4,68.2],[s*19.6,63.6,70.4],[s*20.6,62,70.8],[s*22,61.6,71],[s*25.2,61.4,71.2])
  screw(s,25,76.8,36);screw(s,25,75.4,3);screw(s,25,73.8,68);screw(s,25.4,61.6,71.3)
  box(p,satin,s*25.7,51.7,31.2,2.6,1,3,.3);box(p,satin,s*25.6,51.6,71.4,2.6,1,3,.3);box(p,satin,s*26,57.4,-5.4,2.4,1.4,2.4,.3)
 }
 bar([-24.8,76.4,36],[-20.6,76.6,36],[-18.6,77.9,36],[18.6,77.9,36],[20.6,76.6,36],[24.8,76.4,36])
 bar([-25,76.2,2.8],[25,76.2,2.8]);bar([-25,73.4,68.2],[25,73.4,68.2])
}

function cabin(p,b,paint,unit){
 const art=decals()
 // High-back seat shells standing on the printed floor.
 for(const s of [-1,1]){
  const back=group(p,s*13.6,44.4,23);back.rotation.x=.36
  const shell=outline(mirror([[7.4,0,2],[7.8,12.6,3.4],[5.2,17.6,2.4],[4.6,24.8,3]]))
  mesh(back,extrude(shell,3,1.15,4),seatBlack,0,0,-1.5)
  for(const k of [-1,1])mesh(back,new T.CapsuleGeometry(1.3,10,4,10),seatBlack,k*6.4,7,-1.4)
 }
 // Rear bench back, console with armrest and cups, and the heater box.
 box(p,seatBlack,0,49.4,55.4,39,11,3.6,1.3).rotation.x=.12
 box(p,grain,0,46.8,17,9,5.6,17,.7);box(p,grain,0,50.4,17.4,9.6,1.7,16.4,.6);box(p,grain,0,45.6,5.4,8.6,2.8,8,.6)
 mesh(p,new T.CylinderGeometry(1.75,1.5,5.6,20),dark,-2.4,49.4,5.6);mesh(p,new T.CylinderGeometry(1.35,1.3,1.6,20),grain,2.6,47.6,6)
 mesh(p,new T.CylinderGeometry(1.9,1.8,.5,20),grain,-2.4,52.3,5.6)
 box(p,mat(0x0c0d13,.1,.24),13.6,48.2,.4,13.4,7.4,8.4,.6)
 // Dash pad over a painted panel, with the printed gauges in the middle.
 box(p,grain,0,58.4,-8,51,3,5,.8);box(p,grain,-17,57.2,-6,15,4,3.4,.7);box(p,grain,17,57.2,-6,15,4,3.4,.7)
 box(p,paint,0,53,-8.2,51,8,1,.2)
 const strip=mesh(p,new T.PlaneGeometry(20,6.2),art.gauges,0,53.2,-7.5);strip.rotation.x=-.25
 for(const [x,z,h] of [[-1.6,-3.4,7.6],[.4,-4,5.2],[3.4,-3,4.8]]){
  tube(p,hardware,.3,[[x,45,z],[x,45+h*.7,z+.5],[x,45+h,z+1.4]]);mesh(p,new T.SphereGeometry(.75,14,10),dark,x,45.2+h,z+1.5)
  mesh(p,new T.CylinderGeometry(.4,1.1,1.2,12),dark,x,45.2,z)
 }
 tube(p,satin,.85,[[-13.6,53,-7],[-13.6,55.4,-1.8]])
 // The wheel stays live, so it is not merged into the body.
 const column=group(b,-13.6*unit,(55.8-SIT)*unit,-1*unit);column.scale.setScalar(unit);column.rotation.x=-.52
 const wheel=group(column);wheel.name='handwheel'
 mesh(wheel,new T.TorusGeometry(5.2,.44,10,44),satin);disc(wheel,satin,0,0,0,1.5,1,24);disc(wheel,grain,0,0,.45,1.05,.4,24)
 for(let i=0;i<3;i++){
  const a=group(wheel);a.rotation.z=i*tau/3+PI
  box(a,satin,0,3.1,0,1.5,3.8,.34,.12);box(a,dark,0,3.3,.17,.5,2.5,.06)
 }
 bake(wheel);column.removeFromParent()
 return column
}

export function buildJeep(b,model,paint,lamp){
 paint.side=T.DoubleSide;paint.metalness=0
 const p=group(b,0,-SIT*model.mm,0);p.scale.setScalar(model.mm)
 tub(p,paint,lamp);nose(p,paint);bumpers(p);windshield(p,paint);cage(p)
 return cabin(p,b,paint,model.mm)
}

// ---- Wheel ------------------------------------------------------------------
// Mickey Thompson Baja Boss tire on a black Raceline wheel with ten windows
// and a red beadlock ring. Local +Z faces out. Radius 19.3, width 15.
export function bajaWheel(){
 const w=new T.Group()
 const lathe=(m,profile,n=72)=>{const a=mesh(w,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n),m);a.rotation.x=PI/2;return a}
 lathe(tireRubber,[[8.4,-6],[9.4,-7],[11.4,-7.5],[13.6,-7.45],[15.6,-6.7],[17.1,-5.4],[17.8,-3.6],[18.05,0],[17.8,3.6],[17.1,5.4],[15.6,6.7],[13.6,7.45],[11.4,7.5],[9.8,7],[9.3,6.2]])
 // Lug outline in [around, across], raised from the carcass and bent over its
 // rounded shoulder.
 const lug=(points,r1,holes=[])=>{
  const shape=outline(points);for(const h of holes)shape.holes.push(outline(h,T.Path))
  return extrude(shape,2.4,.14,1).rotateX(-PI/2).translate(0,r1-2.4,0)
 }
 const blocks=[]
 const place=(g,a,turn)=>{
  const k=turn?g.clone().rotateY(PI):g.clone(),at=k.attributes.position
  for(let i=0;i<at.count;i++){
   const z=at.getZ(i),over=max(0,abs(z)-3.4),drop=over*over*.085
   at.setY(i,at.getY(i)-drop)
  }
  k.computeVertexNormals();blocks.push((k.index?k.toNonIndexed():k).applyMatrix4(new T.Matrix4().makeRotationZ(a)))
 }
 // Two staggered center rows, and shoulder lugs in pairs: a long sculpted one
 // with a U-shaped sipe, then a shorter one, with open voids between.
 const N=30
 const hook=lug([[-1,-.2],[.5,-.5],[1.5,.7],[1.2,2.5],[.1,2.2],[-.2,1.2],[-1.3,1.2]],19.2)
 const slim=lug([[-1.1,.4],[.3,-.1],[1.1,1.1],[.7,2.8],[-.5,2.9],[-.9,1.8]],19.1)
 const long=lug([[-1.25,3.3],[1.1,3],[1.5,5],[1.2,8.1],[-1.2,8.1],[-1.5,5]],19.2,[[[-.5,4.6],[.5,4.6],[.45,6.8],[-.45,6.8]]])
 const short=lug([[-1,3.5],[.9,3.2],[1.2,5],[1,7.3],[-1,7.3],[-1.2,5]],19.1)
 for(let i=0;i<N;i++)for(const half of [0,1]){
  const a=(i+half*.5)*tau/N
  place(i%2?slim:hook,a,half);place(i%2?long:short,a+tau/N*.45,half)
 }
 mesh(w,mergeGeometries(blocks),lugRubber)
 // Side biters step down the sidewall under every second lug.
 for(let i=0;i<N;i+=2)for(const s of [-1,1]){
  const t=group(w);t.rotation.z=(i+(s<0?.5:0))*tau/N+tau/N*.45
  box(t,lugRubber,0,15.2,s*7,1.9,1.5,.7,.2);box(t,lugRubber,tau/N*15,15.6,s*6.8,1.5,.9,.6,.2)
 }
 for(const r of [10.3,10.9,14.2])for(const s of [-1,1])ring(w,tireRubber,0,0,s*(r>14?7.28:7.4),r,.13,64)
 // Raised name on the sidewall: black on black, as moulded.
 const name=mat(0xffffff,0,.7,{transparent:true,depthWrite:false,map:texture(1024,1024,c=>{
  c.translate(512,512);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#292a2c'
  for(const text of ['MICKEY  THOMPSON','BAJA  BOSS  M/T']){
   c.font='900 62px '+FACE
   for(let i=0;i<text.length;i++){c.save();c.rotate((i-(text.length-1)/2)*.115);c.fillText(text[i],0,-416);c.restore()}
   c.rotate(PI)
  }
 })})
 mesh(w,new T.RingGeometry(10.9,14.6,72,1),name,0,0,7.6).castShadow=false
 // Barrel, dished face with open windows, hub and lug nuts.
 lathe(hardware,[[9.1,-6.2],[8.6,-5.6],[7.7,-5],[7.5,4],[7.2,6]]).material=satin
 const face=new T.Shape();face.absarc(0,0,7.6,0,tau,false)
 for(let i=0;i<10;i++){
  const a=i*tau/10,turn=(r,t)=>[r*cos(a+t),r*sin(a+t)]
  face.holes.push(outline([[...turn(4.15,-.15),.5],[...turn(6.5,-.19),.8],[...turn(6.5,.19),.8],[...turn(4.15,.15),.5]],T.Path))
 }
 const dish=extrude(face,1.3,.22),at=dish.attributes.position
 for(let i=0;i<at.count;i++){const r=hypot(at.getX(i),at.getY(i));at.setZ(i,at.getZ(i)+4.7-1.2*smooth(3.4,7,r))}
 dish.computeVertexNormals();mesh(w,dish,satin)
 disc(w,satin,0,0,5.5,3.3,1.6,36);disc(w,satin,0,0,6.9,1.75,1.4,28);ring(w,satin,0,0,6.35,2.95,.2,36);disc(w,hardware,0,0,7.9,1.05,.9,6);disc(w,hardware,0,0,8.7,.5,1,12)
 for(let i=0;i<6;i++){const a=i*tau/6;disc(w,hardware,2.4*cos(a),2.4*sin(a),6.55,.42,.7,6)}
 // Beadlock ring with its bolts.
 const flat=new T.Shape();flat.absarc(0,0,9.75,0,tau,false);flat.holes.push(new T.Path().absarc(0,0,7.35,0,tau,true))
 mesh(w,new T.ExtrudeGeometry(flat,{depth:.7,bevelThickness:.25,bevelSize:.25,bevelOffset:-.25,bevelSegments:2,curveSegments:64}),beadlock,0,0,6.6)
 lathe(beadlock,[[7.4,6.7],[7.35,5]])
 for(let i=0;i<32;i++){const a=i*tau/32;disc(w,beadlock,8.55*cos(a),8.55*sin(a),7.62,.27,.3,8)}
 return bake(w)
}
