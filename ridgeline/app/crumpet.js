import * as T from 'three'
import {inch,crumpet as spec} from './models.js'
import {palette,glint} from './tuning.js'
import {mat,group,mesh,box,disc,ring,bake,tube,panel,texture,rcAntenna,lensGlass} from './vehicle.js'
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign,exp}=Math
// The Crumpet, our own small British roadster, drawn in inches: 80 in wheelbase, y = 0 on the ground
// at ride height, z = 0 midway between the axles and the nose toward -z.
// Stripe edges from the centerline: red gap, wide band, red gap, pinstripe.
export const STRIPE=[1.5,7.4,8,8.55]
const NOSE=-61.5,TAIL=70,HUB=11.4,ARCH=13,RISE=10,AXLE=40
const COCKPIT=[-7.5,32]
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// Monotone-looking spline through [z,value] pairs.
function curve(points){
 return z=>{
   let i=0
   while(i<points.length-2&&z>points[i+1][0])i++
   const at=k=>points[min(points.length-1,max(0,k))]
   const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],h=c[0]-b[0],t=min(1,max(0,(z-b[0])/h))
   const m=(c[1]-a[1])/(c[0]-a[0])*h,n=(d[1]-b[1])/(d[0]-b[0])*h
   return (2*t**3-3*t*t+1)*b[1]+(t**3-2*t*t+t)*m+(3*t*t-2*t**3)*c[1]+(t**3-t*t)*n
 }
}
const wide=curve([[-61.5,25.3],[-54,26.1],[-40,26.8],[-20,26.7],[5,26.6],[30,26.9],[42,27],[55,26.4],[70,24.6]])
const crest=curve([[-61.5,28.9],[-54,29.2],[-40,29.2],[-24,29.4],[-9,29.7],[6,29.4],[20,29.3],[34,29.6],[45,29.5],[56,28.6],[70,26.8]])
const spine=curve([[-61.5,25.3],[-54,27],[-40,29.3],[-24,31.1],[-8,32.3],[32,30.4],[44,30.3],[56,29],[70,26.4]])
// Rounded ends: 0 along the body, 1 at the nose or tail.
const round=(z,reach,end)=>{const s=max(0,1-abs(z-end)/reach);return 1-sqrt(1-min(1,s)**2)}
const nose=z=>z<0?round(z,4,NOSE):0,tail=z=>z>0?round(z,4,TAIL):0
const crestAt=z=>crest(z)-1.2*tail(z)
const wideAt=z=>wide(z)-2*tail(z)
// Toward the nose the wing section turns into the round headlamp rim.
const LAMP=[21,24.65,4.25]
const eye=z=>smooth(-41,-61,z)
const shoulder=z=>[5.1-.85*eye(z),7.2-2.95*eye(z)]
const rail=z=>wideAt(z)-shoulder(z)[0]
function floorLine(z){
 const d=min(abs(z+AXLE),abs(z-AXLE))
 const sill=z<-AXLE?10.5+smooth(-46,-60,z)*1.5:z>AXLE?10.5+smooth(48,66,z)*2.5:5.6
 return max(sill,d<ARCH?RISE+sqrt(ARCH*ARCH-d*d):0)+1.6*nose(z)+1.5*tail(z)
}
// Height of the bonnet, scuttle, deck and boot at x.
function topAt(x,z){
 const u=min(abs(x),rail(z)),r=rail(z)
 const c=spine(z)-1.5*nose(z)-1.2*tail(z)
 const crown=c-(1.3+.5*smooth(-30,-58,z))*(u/16)**2
 const fender=crestAt(z)-.35*((r-u)/5)**2
 const plain=crown+(fender-crown)*smooth(12.5,r-.6,u),k=eye(z)
 if(!k)return plain
 const arc=crestAt(z)-LAMP[2]+sqrt(max(0,LAMP[2]**2-(r-u)**2)),gap=arc-crown
 return plain+((crown+arc+hypot(gap,.7))/2-plain)*k
}
function sideAt(y,z){
 const s=crestAt(z),w=wideAt(z),[a,b]=shoulder(z),t=y-(s-b)
 let x=t>0?w-a+a*sqrt(max(0,1-(t/b)**2)):w-1.7*(-t/16)**2
 // Rolled wheel arch lips.
 for(const axle of [-AXLE,AXLE])x+=.55*exp(-(((hypot(z-axle,y-RISE)-ARCH)/1.5)**2))*(y>RISE-4)
 return x-3*nose(z)*smooth(22,17.5,y)
}
// The nose and tail bow in plan, and the tail panel leans forward at the top.
function bend(x,y,z){
 return [x,y,z+.0062*min(17.5,abs(x))**2*smooth(-44,NOSE,z)-(.0045*x*x+(y>15?.5:-.35)*(y-15))*smooth(48,TAIL,z)]
}
const top=(x,z,lift=0)=>bend(x,topAt(x,z)+lift,z)
const flank=(s,y,z,lift=0)=>bend(s*(sideAt(y,z)+lift),y,z)
const MOUTH=[15.8,19.9,3.5]
const FLANK=15,FENDER=7
function shell(p,paint,white){
 const stations=new Set([NOSE,TAIL,...COCKPIT])
 for(let z=NOSE+7;z<TAIL-5;z+=2.6)if(min(abs(abs(z)-AXLE))>ARCH-.6&&COCKPIT.every(c=>abs(c-z)>.6))stations.add(z)
 for(let i=0;i<=9;i++){stations.add(NOSE+5*(1-sin(i*PI/18)));stations.add(TAIL-4.6*(1-sin(i*PI/18)))}
 for(const axle of [-AXLE,AXLE])for(let i=0;i<=30;i++)stations.add(axle+ARCH*cos(i*PI/30))
 for(const axle of [-AXLE,AXLE])for(const s of [-1,1])for(const out of [.06,.9,1.9,3,4.6])stations.add(axle+s*(ARCH+out))
 const zs=[...stations].sort((a,b)=>a-b).filter((z,i,all)=>!i||z-all[i-1]>.02)
 const xyz=[],uv=[],body=[],band=[]
 const add=(x,y,z)=>{xyz.push(x,y,z);uv.push(0,0);return xyz.length/3-1}
 // Half a section from sill to centerline. Columns follow the stripe edges.
 const half=z=>{
   const b=floorLine(z),s=crestAt(z),r=rail(z),row=[]
   for(let j=0;j<FLANK;j++){const y=b+(s-b)*sin(PI/2*j/FLANK)**.9;row.push([sideAt(y,z),y])}
   for(let j=0;j<=FENDER;j++){const x=r+(STRIPE[3]-r)*j/FENDER;row.push([x,topAt(x,z)])}
   for(const x of [STRIPE[2],STRIPE[1],4.5,STRIPE[0],0])row.push([x,topAt(x,z)])
   return row
 }
 const n=FLANK+FENDER+6,cols=2*n-1
 const rows=zs.map(z=>{
   const h=half(z)
   return [...h.map(([x,y])=>[-x,y]),...h.slice(0,-1).reverse()].map(([x,y])=>add(...bend(x,y,z)))
 })
 // Left half column j lies between point j and j+1. Columns past the pinstripe
 // edge alternate pinstripe, gap, band, band, gap.
 const striped=j=>{const k=min(j,cols-2-j)-(FLANK+FENDER);return k===0||k===2||k===3}
 const face=(to,a,b,c,d)=>to.push(a,c,b,b,c,d)
 for(let i=1;i<rows.length;i++)for(let j=0;j<cols-1;j++){
   const middle=(zs[i]+zs[i-1])/2
   if(middle>COCKPIT[0]&&middle<COCKPIT[1]&&j>=FLANK&&j<cols-1-FLANK)continue
   face(striped(j)?band:body,rows[i-1][j],rows[i-1][j+1],rows[i][j],rows[i][j+1])
 }
 // Close each end with rings that run into the grille mouth or the tail panel.
 const mouth=[]
 function close(row,z,front){
   const loop=[...row],b=floorLine(z),w=sideAt(b,z)
   for(let i=1;i<24;i++)loop.push(add(...bend(w-2*w*i/24,b,z)))
   const [mw,my,mh]=front?MOUTH:[12,17.5,2]
   const goal=loop.map(k=>{
     const x=xyz[3*k]
     // The headlamp pods run to the sides of the mouth. Aimed at its top edge,
     // the panel would cut across the dip and stand above the bonnet.
     const y=(xyz[3*k+1]-my)*(front&&xyz[3*k+1]>my?1-.9*smooth(12.5,18.5,abs(x)):1),a=Math.atan2(y/(y>0?front?5:7:front?8:5),x/w),c=cos(a),s=sin(a),q=(abs(c)**5+abs(s)**5)**-.2
     return [mw*c*q,my+mh*s*q]
   })
   let last=loop
   for(let ringNo=1;ringNo<=7;ringNo++){
     const t=ringNo/7
     const next=loop.map((k,i)=>{
       const x=xyz[3*k]+(goal[i][0]-xyz[3*k])*t,y=xyz[3*k+1]+(goal[i][1]-xyz[3*k+1])*t
       const puff=front?-.75*sin(PI*min(1,t*1.15)/1.15)*smooth(24,17,y):.35*sin(PI*t/2)
       return add(...bend(x,y,z).map((v,j)=>j===2?v+puff:v))
     })
     loop.forEach((_,i)=>{
       const k=(i+1)%loop.length
       face(body,...(front?[next[i],next[k],last[i],last[k]]:[last[i],last[k],next[i],next[k]]))
     })
     last=next
   }
   if(front)last.forEach(k=>mouth.push([xyz[3*k],xyz[3*k+1],xyz[3*k+2]]))
   else{
     const c=add(...bend(0,my,z+.35))
     last.forEach((k,i)=>body.push(last[(i+1)%last.length],k,c))
   }
 }
 close(rows[0],NOSE,true);close(rows.at(-1),TAIL,false)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex([...body,...band]);g.computeVertexNormals()
 // The mesh is dense around the arches. Normals from the surface itself keep
 // reflections smooth there; the closed ends keep the averaged ones.
 const e=.03,u=new T.Vector3(),v=new T.Vector3()
 rows.forEach((row,i)=>{
   const z=zs[i]
   if(z<NOSE+.05||z>TAIL-7)return
   row.forEach((k,j)=>{
     const x=xyz[3*k],y=xyz[3*k+1],side=min(j,cols-1-j)<FLANK,s=sign(x)||1
     const at=(a,b)=>side?flank(s,y+a,z+b):top(x+a,z+b)
     u.set(...at(e,0)).sub(v.set(...at(-e,0)));const w=new T.Vector3(...at(0,e)).sub(v.set(...at(0,-e)))
     u.cross(w)
     if(side?u.x*s<0:u.y<0)u.negate()
     g.attributes.normal.setXYZ(k,...u.normalize().toArray())
   })
 })
 for(const [index,m] of [[body,paint],[band,white]]){const part=g.clone();part.setIndex(index);mesh(p,part,m)}
 return mouth
}
// A smooth sheet through rows of points.
function sheet(p,m,rows){
 const n=rows[0].length,xyz=rows.flat(2),uv=[],index=[]
 rows.forEach((row,i)=>row.forEach((_,j)=>{
   uv.push(j/(n-1),i/(rows.length-1))
   const k=i*n+j
   if(i&&j)index.push(k-n-1,k-n,k,k-n-1,k,k-1)
 }))
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 return mesh(p,g,m)
}
const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
// Chrome blade bumper: a half-round section swept along [x,z] points.
function blade(p,m,path,y,height,depth,out){
 return sheet(p,m,range(-PI/2,PI/2,10).map(a=>path.map(([x,z])=>[x,y+height/2*sin(a),z+out*depth*cos(a)**.6])))
}
const roundel=r=>new T.Shape(range(0,39,39).map(i=>new T.Vector2(r*cos(i*PI/20),r*sin(i*PI/20))))
let kit
function materials(){
 return kit??={
  chrome:mat(0xd9dde0,.96,.12),bright:mat(0xc9ced2,.88,.24),black:mat(0x101113,.08,.55),satin:mat(0x17181a,.2,.4),
  dark:mat(0x08090a,0,.85),rubber:mat(0x151517,0,.74),tread:mat(0x1d1d1f,0,.9),steel:mat(0x8d9296,.85,.32),
  gap:mat(0x1b0507,0,.8),amber:mat(0xf07a10,.1,.16,{emissive:0x552200}),clear:mat(0xf3f6f8,.25,.1,{emissive:0x55534a}),
  red:mat(0xa80d10,.12,.15,{emissive:0x2c0000}),vinyl:mat(0x0a0a0c,.1,.24),void:mat(0x0b0b0d,.1,.5,{side:T.DoubleSide}),maker:mat(0x1b3f86,.2,.3),cloth:mat(0x141416,0,.82),
  // Stand-ins, swapped for each car's own material.
  paint:mat(0xffffff),white:mat(0xfffffe),seat:mat(0x1b1b1d,.05,.5),lamp:mat(0xff0000),rim:mat(0xc9cdd0,.8,.3),glass:lensGlass.clone(),
  mesh:mat(0xffffff,0,.85,{map:texture(512,128,(c,w,h)=>{
   c.fillStyle='#040506';c.fillRect(0,0,w,h)
   for(let x=0;x<w;x+=8){c.fillStyle='#34383b';c.fillRect(x,0,3,h)}
   for(let y=0;y<h;y+=16){c.fillStyle='#26292c';c.fillRect(0,y,w,3)}
  })}),
  badge:mat(0xffffff,.25,.3,{map:texture(256,256,c=>{
   const plate=(r,color)=>{c.beginPath();c.arc(128,128,r,0,2*PI);c.fillStyle=color;c.fill()}
   c.fillStyle='#c9ced2';c.fillRect(0,0,256,256);plate(126,'#e9edf0');plate(110,'#1d2c5c')
   c.fillStyle='#f3ead2';c.translate(128,132);c.scale(108,108);emblem(c)
  })}),
  gauge:mat(0xffffff,0,.5,{map:texture(256,256,c=>{
   c.fillStyle='#0a0a0b';c.fillRect(0,0,256,256);c.translate(128,128);c.fillStyle='#f1f0e6';c.rotate(-2.3)
   for(let i=0;i<=23;i++){c.fillRect(-2,-112,i%4?3:6,i%4?12:24);c.rotate(.2)}
   c.rotate(1.1);c.fillStyle='#ff5a20';c.fillRect(-3,-88,6,100)
  })})
 }
}
function lettering(p,text,w,h,color='#dfe3e6',spacing='',lean=false){
 const map=texture(512,Math.round(512*h/w),(c,W,H)=>{
   c.fillStyle=color;c.font=(lean?'italic 900 ':'700 ')+Math.round(H*.98)+'px Arial,sans-serif';c.textAlign='center'
   c.fillText([...text].join(spacing),W/2,H*.86,W-8)
 })
 const m=mesh(p,new T.PlaneGeometry(w,h),mat(0xffffff,.55,.3,{map,alphaTest:.4}))
 m.castShadow=false
 return m
}
// 13 in eight-spoke alloy, like the owner's car, on white-letter tires.
function alloyWheel(m){
 const w=new T.Group()
 const lathe=(material,points)=>{mesh(w,new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),56),material).rotation.x=PI/2}
 lathe(m.rubber,[[6.7,-2.5],[7.2,-2.85],[8.6,-3.05],[10,-2.85],[10.9,-2.45],[11.3,-2],[11.4,-1.4],[11.4,1.4],[11.3,2],[10.9,2.45],[10,2.85],[8.6,3.05],[7.2,2.85],[6.7,2.5]])
 for(let i=0;i<60;i++){
   const lug=group(w);lug.rotation.z=i*PI/30
   for(const s of [-1,1])box(lug,m.tread,0,11.16,s*2.15,.72,.44,.95).rotation.x=s*.5
 }
 for(const x of [-1.35,-.45,.45,1.35])ring(w,m.tread,0,0,x,11.38,.13,56)
 for(const r of [7.7,9.7])ring(w,m.rubber,0,0,2.88,r,.08)
 // Raised white letters, then the deep polished lip and barrel.
 const words=mesh(w,new T.PlaneGeometry(22.8,22.8),m.sidewall??=mat(0xffffff,0,.8,{transparent:true,depthWrite:false,map:texture(1024,1024,c=>{
  c.translate(512,512);c.fillStyle='#ebe8dc';c.font='italic 900 74px Arial,sans-serif';c.textAlign='center'
  for(const [word,step] of [['Radial G/T',.127],['Tumble Tires',.118]]){
   for(let i=0;i<word.length;i++){c.save();c.rotate((i-(word.length-1)/2)*step);c.fillText(word[i],0,-376);c.restore()}
   c.rotate(PI)
  }
 })}),0,0,3.1);words.castShadow=false
 lathe(m.dark,[[6.6,-2.6],[5.9,-1.8],[5.9,.6],[0,.6]])
 lathe(m.rim,[[7.1,2.6],[7.05,2.95],[6.8,3.05],[6.55,2.9],[6.4,2.2],[6.1,1.6],[5.85,.7]])
 // Eight tapered, ridged spokes in cast alloy.
 for(let i=0;i<8;i++){
  const spoke=group(w);spoke.rotation.z=i*PI/4
  const blade=new T.Shape()
  blade.moveTo(-.78,1.5);blade.lineTo(-.62,3.4);blade.quadraticCurveTo(-.72,4.9,-1.05,5.95);blade.lineTo(1.05,5.95);blade.quadraticCurveTo(.72,4.9,.62,3.4);blade.lineTo(.78,1.5);blade.closePath()
  const arm=panel(spoke,m.rim,blade,.55,.14);arm.position.z=1.05;arm.rotation.x=.05
  const ridge=box(spoke,m.rim,0,3.7,1.78,.46,4.2,.42,.18);ridge.rotation.x=.05
 }
 disc(w,m.rim,0,0,1.55,2.35,.7,40)
 for(let i=0;i<4;i++){const a=(i+.5)*PI/2;disc(w,m.chrome,1.62*cos(a),1.62*sin(a),2.1,.36,.7,6)}
 disc(w,m.rim,0,0,2.1,.95,.8,32);disc(w,m.chrome,0,0,2.52,.72,.12,32)
 return bake(w)
}
function build(){
 const m=materials(),p=new T.Group()
 const line=(material,r,points)=>tube(p,material,r,points)
 const mouth=shell(p,m.paint,m.white)
 // Shut lines sit in the paint, so they stay dark and thin.
 const seam=points=>line(m.gap,.085,points)
 for(const s of [-1,1]){
  seam(range(-61,-9.5,16).map(z=>top(s*(13.7+1.4*smooth(-60,-14,z)),z,-.015)))
  seam(range(28.2,11,7).map(y=>flank(s,y,-6.8,-.01)))
  seam(range(28.2,11,7).map(y=>flank(s,y,-11.8,-.01)))
  seam(range(28,11,7).map(y=>flank(s,y,15+4.4*smooth(11,26,y),-.01)))
  seam(range(-26.6,15,10).map(z=>flank(s,10.75,z,-.01)))
  seam(range(0,1,8).map(t=>flank(s,16.4-5.2*Math.sqrt(t),-27.4+15.4*t,-.01)))
 }
 seam(range(-15,15,14).map(x=>top(x,-9.6,-.015)))
 // Boot lid: across the deck, over the edge and down to the plate.
 const panelAt=(x,y,out=.4)=>{const [X,Y,z]=bend(x,y,TAIL);return [X,Y,z+out]}
 const lidSide=s=>[top(s*12,45.6,0),top(s*15.6,46.8,0),top(s*17,49.5,0),...range(53,69.6,7).map(z=>top(s*(17+.3*smooth(53,69,z)),z,0)),panelAt(s*17,24),panelAt(s*16.4,22.2),panelAt(s*14.6,21),panelAt(s*11,20.6)]
 line(m.gap,.11,[...lidSide(-1),panelAt(0,20.5),...lidSide(1).reverse(),top(0,45.2,0),top(-12,45.6,0)])
 for(const s of [-1,1]){
  sideDecals(p,m,s)
  // Chrome trim along the door tops, push-button handle, key lock, mirror.
  line(m.chrome,.17,range(-7,31,12).map(z=>[s*(rail(z)+.3),topAt(26,z)+.12,z]))
  const handle=group(p,...flank(s,26.6,14.6,.1));handle.rotation.set(0,s*PI/2,0)
  for(const x of [-2,2])disc(handle,m.chrome,x,0,.35,.62,.8,18)
  box(handle,m.chrome,0,0,.95,5.6,.85,.42,.2);disc(handle,m.steel,s*-2,0,1.2,.36,.2,16)
  disc(handle,m.chrome,s*-2.2,-2.1,.12,.42,.2,16)
  const mirror=group(p,s*25,29.4,1.5)
  tube(mirror,m.chrome,.3,[[0,-.6,0],[s*1.2,1.2,-.3],[s*2.9,2.4,-.5]])
  const back=mesh(mirror,new T.SphereGeometry(1,28,18,0,2*PI,0,PI/2),m.chrome,s*3.8,3,-.5);back.scale.set(2.6,1.5,1.75);back.rotation.x=-PI/2;back.scale.set(2.7,1.5,1.75)
  disc(mirror,m.steel,s*3.8,3,-.47,1,.08,28).scale.set(2.45,1,1.3)
  // US side markers on the rear wings.
  for(const [z,y,lens] of [[58,20,m.red]]){
   const mark=group(p,...flank(s,y,z,.02));mark.rotation.y=s*(PI/2+(z<0?.16:-.2))
   box(mark,m.chrome,0,0,.05,4,1.7,.35,.15);box(mark,lens,0,0,.22,3.5,1.25,.4,.17)
  }
  // Wheel wells and the visible brake drums.
  for(const z of [-AXLE,AXLE]){
   const well=mesh(p,new T.CylinderGeometry(ARCH+.35,ARCH+.35,11.5,30,1,true,0,PI),m.liner??=mat(0x070708,0,.95,{side:T.DoubleSide}),s*20.3,HUB,z)
   well.rotation.set(0,0,PI/2);well.rotation.order='YXZ'
   box(p,m.liner,s*14.5,17.6,z,.4,14,2*ARCH)
  }
 }
 // Underbody, sump, exhaust.
 box(p,m.dark,0,7.2,0,46,2,52);box(p,m.dark,0,15,-43,28,8,28);box(p,m.dark,0,15.5,46,28,8,30)
 box(p,m.dark,0,13.4,-55,40,.6,6);box(p,m.dark,0,14,60,38,.6,8)
 line(m.steel,.8,[[12,7.8,20],[12,8.4,48],[15,10.6,62],[15.4,10.6,74]]);disc(p,m.steel,12,8,45,2,14,20)
 for(const z of [-AXLE,AXLE]){const axle=disc(p,m.satin,0,HUB-.6,z,1.5,38,14);axle.rotation.set(0,0,PI/2)}
 // Recessed black grille with a bright surround and the roundel in the middle.
 const inner=mouth.map(([x,y,z])=>[x*.985,MOUTH[1]+(y-MOUTH[1])*.94,z+3.4])
 sheet(p,m.black,[mouth,inner].map(r=>[...r,r[0]])).material=m.lip??=mat(0x060607,0,.95,{side:T.DoubleSide})
 const edge=[...mouth,mouth[0]]
 line(m.chrome,.33,edge.filter((_,i)=>i%2===0||i===edge.length-1).map(([x,y,z])=>[x*.99,MOUTH[1]+(y-MOUTH[1])*.98,z-.05]))
 // Egg-crate bars, the bright inner frame and the roundel.
 const grid=(x,y,back)=>{const [X,Y,z]=bend(x,y,NOSE);return [X,Y,z+back]}
 const inside=x=>MOUTH[2]*(1-abs(x/MOUTH[0])**5)**.2-.15
 sheet(p,m.dark,[[15.8,.9],[16,3],[24,3]].map(([y,back])=>range(16.4,-16.4,14).map(x=>grid(x,y,back))))
 for(let i=-3;i<=3;i++)line(m.satin,.13,range(-15.3,15.3,14).map(x=>grid(x,MOUTH[1]+i*.95*min(1,inside(x)/2.9),.75)))
 for(let i=-13;i<=13;i++){const x=i*1.15,h=inside(x);box(p,m.satin,...grid(x,MOUTH[1],1.1),.16,2*h,.7)}
 const frame=range(0,2*PI,44).map(a=>{const c=cos(a),d=sin(a),q=(abs(c)**5+abs(d)**5)**-.2;return grid(13.9*c*q,MOUTH[1]+.1+1.95*d*q,.35)})
 line(m.chrome,.2,frame)
 const crestBadge=group(p,...grid(0,MOUTH[1]+.1,.3));crestBadge.rotation.y=PI
 panel(crestBadge,m.chrome,roundel(1.35),.35,.1);const face=mesh(crestBadge,new T.ShapeGeometry(roundel(1.28)),m.badge,0,0,.47)
 fit(face,1.28)
 // Lower intake slot in the valance.
 const slot=new T.Shape();slot.moveTo(-9,-.7);slot.lineTo(9,-.7);slot.absarc(9,0,.7,-PI/2,PI/2,false);slot.lineTo(-9,.7);slot.absarc(-9,0,.7,PI/2,3*PI/2,false)
 for(const s of [-1,1]){
  // Headlamp: painted wing pod, chrome bezel, fluted sealed beam.
  const [cx,y]=LAMP,x=s*cx,z=bend(cx,y,NOSE)[2]-1.1
  const pod=mesh(p,new T.LatheGeometry([[3.95,0],[4.15,.2],[4.23,.8],[4.25,1.6]].map(v=>new T.Vector2(...v)),48),m.paint,x,y,z);pod.rotation.x=PI/2
  const lamp=group(p,x,y,z);lamp.rotation.y=PI;lamp.scale.setScalar(.93)
  mesh(lamp,new T.LatheGeometry([[4.42,-.2],[4.4,.35],[4.1,.8],[3.6,.95],[3.45,.6],[3.4,0]].map(v=>new T.Vector2(...v)),48),m.chrome).rotation.x=PI/2
  disc(lamp,m.steel,0,0,.1,3.5,.1,40)
  const bowl=mesh(lamp,new T.SphereGeometry(3.42,36,16),m.clear,0,0,.42);bowl.scale.z=.23
  for(let i=-6;i<=6;i++){const h=sqrt(11-(i*.5)**2);box(lamp,m.bright,i*.5,0,.4+.22*h,.05,1.55*h,.06)}
  disc(lamp,m.bright,0,0,1.21,.75,.06,20)
  // Amber turn lamp under each headlight.
  const turn=group(p,...bend(s*20.6,17.6,NOSE));turn.position.z+=.1;turn.rotation.y=PI-s*.26
  box(turn,m.chrome,0,0,0,5.9,2.8,.9,.4);box(turn,m.amber,0,0,.4,5.2,2.1,.9,.4)
  for(let i=-6;i<=6;i++)box(turn,m.amber,i*.36,0,.88,.08,1.6,.06)
  // Overriders with rubber faces.
  for(const [at,out] of [[NOSE-3,-1],[TAIL+1.7,1]]){
   const guard=group(p,s*(out<0?12.4:10.4),out<0?14.4:15.6,at+out*.9)
   box(guard,m.chrome,0,0,0,1.7,5.8,2.4,.8);box(guard,m.rubber,0,0,out*1.15,.8,4.6,.5,.22)
  }
  // Split rear bumper.
  blade(p,m.shine,(s>0?range(8.2,26.2,16):range(-26.2,-8.2,16)).map(x=>[x,TAIL+1.3-.0052*x*x-(abs(x)>22.5?(abs(x)-22.5)**2*.5:0)]),14.7,3,1.5,1)
  tailLamp(p,m,s,line)
  // Reverse lamps outboard of the plate.
  const back=group(p,...panelAt(s*12.6,18.3,.1));back.rotation.x=-.46
  box(back,m.chrome,0,0,.15,2.6,2.4,.7,.3);box(back,m.clear,0,0,.45,2,1.8,.5,.2)
  // Windscreen washer jets.
  disc(p,m.chrome,...top(s*5,-14.5,.15),.32,.4,12).rotation.x=0
 }
 const intake=mesh(p,new T.ShapeGeometry(slot,8),m.dark,0,13.9,NOSE-.62);intake.rotation.y=PI
 blade(p,m.shine,range(26,-26,30).map(x=>[x,NOSE-2.4+.0058*x*x+(abs(x)>22.5?(abs(x)-22.5)**2*.32:0)]),14.2,2.9,1.5,-1)
 for(const s of [-1,1])for(const z of [NOSE-1.2,TAIL+1])box(p,m.satin,s*10.6,14.5,z,1.4,1.4,3.5)
 // Boot: badge, name, T-handle, plate and fuel cap.
 const lid=group(p,...top(0,58,.1));lid.rotation.x=-PI/2+.16
 fit(mesh(lid,new T.ShapeGeometry(roundel(1.6)),m.badge,0,0,.12),1.6);panel(lid,m.chrome,roundel(1.65),.02,.08)
 const script=lettering(p,'CRUMPET',7,1.1,'#e8ecee','',true);
 {// Laid along the lid, which falls away to the side and the back.
  const V=(x,z)=>new T.Vector3(...top(x,z,.16)),X=V(15,65.5).sub(V(9.4,65.5)).normalize(),N=V(12.2,65).sub(V(12.2,66)).cross(X).negate().normalize()
  script.position.copy(V(12.2,65.5));script.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,N.clone().cross(X),N))
 }
 const handle=group(p,...panelAt(0,22.3,.1));handle.rotation.x=-.46
 disc(handle,m.chrome,0,0,.4,.85,.9,24);box(handle,m.chrome,0,.1,1,3.4,.8,.7,.32)
 const plate=group(p,...panelAt(0,15.6,1));plate.rotation.x=-.12
 box(plate,m.satin,0,0,-.1,12.4,6.4,.3,.1)
 mesh(plate,new T.PlaneGeometry(11.9,5.9),mat(0xffffff,.1,.5,{map:texture(512,256,c=>{
  c.fillStyle='#f4f2e8';c.fillRect(0,0,512,256);c.strokeStyle='#1c2c5c';c.lineWidth=8;c.strokeRect(10,10,492,236)
  c.fillStyle='#1c2c5c';c.textAlign='center';c.font='900 138px Arial,sans-serif';c.fillText('T4 TWO',256,180,440);c.font='700 34px Arial,sans-serif';c.fillText('RIDGELINE',256,62)
 })}),0,0,.1)
 const cap=group(p,...panelAt(16.9,19.6,0));cap.rotation.x=-.46;disc(cap,m.black,0,0,.2,1.75,.5,28);mesh(cap,new T.SphereGeometry(1.45,28,14),m.chrome,0,0,.45).scale.z=.5
 // The stripes run on over the edge of the boot lid.
 for(const x of [4.45,-4.45,8.275,-8.275])sheet(p,m.white,range(20.9,24.6,6).map(y=>range(-1,1,4).map(u=>panelAt(x+u*(abs(x)>5?.275:2.95),y,.38))))
 cockpit(p,m,line)
 return bake(p)
}
// Tall tapered lamp set into the corner: red, amber and red lenses that stand
// proud at the bottom and run to a rounded point at the top, in a bright frame.
function tailLamp(p,m,s,line){
 const at=(t,side)=>{
  const w=1.95*sqrt(1-t**3.2),x=s*(20.5-.5*t)+side*w,[X,Y,z]=bend(x,17.6+9.2*t,TAIL)
  return [X,Y,z-.25]
 }
 const row=t=>{
  const deep=.45+1.9*(t<.2?.72+1.4*t:1-(t-.2)*1.15),[l,rr]=[at(t,-1),at(t,1)]
  const mix=(k,d)=>[l[0]+(rr[0]-l[0])*k,l[1]+d*.25,l[2]+(rr[2]-l[2])*k+d]
  return [mix(0,0),mix(.05,deep*.7),mix(.2,deep),mix(.5,deep*1.05),mix(.8,deep),mix(.95,deep*.7),mix(1,0)]
 }
 for(const [from,to,lens] of [[0,.27,m.lamp],[.27,.64,m.amber],[.64,1,m.red]])sheet(p,lens,range(from,to,7).map(row))
 const base=row(0),mid=[0,1,2].map(i=>(base[0][i]+base[6][i])/2);sheet(p,m.lamp,[base.map(()=>mid),base])
 line(m.chrome,.2,[...range(0,1,14).map(t=>at(t,-1.08)),...range(1,0,14).slice(1).map(t=>at(t,1.08)),at(0,-1.08)])
}
// Lettering outlines from Mr Dafoe (SIL Open Font License), 1000 units per em.
const SCRIPT=[['M-51 -371Q-51 -402 -27 -431Q-3 -460 26 -487Q55 -514 112 -552Q168 -589 232 -618Q296 -648 389 -669Q482 -690 581 -690Q667 -690 752 -657Q795 -640 822 -608Q850 -575 850 -532Q850 -465 769 -398Q688 -331 486 -249Q466 -244 466 -235Q466 -232 470 -228Q612 -64 704 1Q715 10 715 19Q715 41 650 41Q585 41 542 -1Q360 -194 313 -259Q312 -263 310 -263Q307 -263 304 -259Q142 -60 117 2Q117 18 112 18Q106 18 94 12Q82 6 69 -11Q56 -28 56 -52Q56 -77 76 -113Q218 -319 376 -459Q443 -518 502 -551Q511 -559 518 -559Q526 -559 536 -552Q547 -545 547 -536Q547 -526 539 -519Q408 -387 359 -322Q346 -308 346 -303Q346 -298 351 -298H355Q475 -331 549 -364Q706 -435 787 -514Q804 -530 804 -545Q804 -568 766 -580Q727 -592 644 -592Q560 -592 439 -567Q318 -542 198 -486Q78 -431 20 -358Q12 -349 12 -346Q12 -342 23 -342Q34 -342 92 -367Q149 -392 190 -416Q254 -459 270 -459Q276 -459 276 -456Q276 -454 264 -439Q251 -424 228 -401Q206 -378 173 -350Q98 -285 35 -285Q1 -285 -20 -306Q-42 -328 -46 -350ZM960 -302Q934 -302 872 -248Q810 -195 810 -183Q810 -181 813 -181Q835 -181 900 -230Q966 -279 966 -297Q966 -302 960 -302ZM747 18Q670 18 670 -76Q670 -135 722 -202Q773 -268 843 -310Q913 -353 967 -353Q991 -353 1012 -334Q1032 -315 1032 -297Q1032 -264 985 -222Q938 -181 886 -156Q835 -130 818 -130Q802 -130 794 -145Q790 -148 783 -148Q776 -148 760 -122Q744 -95 744 -78Q744 -62 756 -58Q832 -58 921 -102Q1010 -147 1167 -259Q1178 -267 1200 -283Q1223 -299 1227 -302Q1236 -295 1236 -285Q1236 -275 1227 -267Q1177 -217 1098 -155Q1018 -93 915 -38Q812 18 747 18ZM1250 -271Q1250 -278 1240 -278Q1229 -278 1215 -267L1084 -166Q1070 -158 1052 -158Q1034 -158 1034 -171Q1034 -180 1036 -183Q1039 -186 1051 -193Q1125 -244 1253 -359Q1268 -379 1280 -379Q1292 -379 1320 -372Q1348 -364 1348 -354Q1348 -294 1337 -245Q1326 -196 1314 -170Q1303 -145 1303 -143Q1303 -141 1305 -141Q1307 -141 1313 -144Q1388 -182 1504 -268L1528 -286Q1537 -279 1537 -269Q1537 -259 1528 -251Q1526 -251 1476 -209Q1427 -167 1366 -118Q1306 -68 1237 -27Q1168 14 1130 14Q1036 14 1036 -99Q1036 -108 1044 -116Q1051 -123 1063 -123Q1063 -118 1068 -108Q1074 -97 1080 -90Q1098 -73 1132 -73Q1167 -73 1196 -116Q1226 -158 1238 -202Q1250 -245 1250 -271ZM1782 -309Q1781 -273 1738 -238Q1694 -203 1632 -203Q1606 -203 1606 -218Q1606 -224 1615 -227Q1675 -262 1691 -284Q1693 -288 1693 -293Q1693 -298 1688 -298Q1603 -286 1526 -205Q1449 -124 1449 -79Q1449 -58 1465 -58Q1539 -58 1621 -101Q1703 -144 1865 -259Q1876 -267 1898 -283Q1921 -299 1925 -302Q1934 -295 1934 -285Q1934 -275 1925 -267Q1875 -217 1796 -155Q1716 -93 1613 -38Q1510 18 1445 18Q1368 18 1368 -64Q1368 -121 1406 -176Q1444 -230 1499 -267Q1554 -304 1614 -326Q1674 -349 1710 -349Q1747 -349 1763 -339Q1779 -329 1780 -319ZM2007 -89Q2156 -169 2335 -302Q2344 -295 2344 -285Q2344 -275 2334 -266Q2324 -257 2306 -240Q2287 -223 2235 -179Q2183 -135 2138 -99Q2020 -4 1964 13Q1946 18 1925 18Q1891 18 1891 -35Q1891 -46 1900 -68Q1910 -90 1912 -94Q1913 -97 1914 -99Q1915 -101 1916 -102Q1917 -104 1917 -106Q1917 -108 1911 -108Q1906 -108 1878 -82Q1850 -55 1832 -39Q1813 -23 1790 -9Q1766 5 1751 5Q1711 5 1711 -32Q1711 -54 1726 -86Q1761 -160 1831 -234Q1901 -308 1931 -309Q1942 -309 1951 -301Q1960 -293 1960 -283Q1960 -273 1940 -253Q1920 -233 1890 -202Q1859 -170 1846 -149Q1834 -128 1834 -121Q1834 -114 1842 -114Q1850 -114 1871 -127Q1928 -166 2002 -223Q2075 -280 2096 -306Q2101 -324 2126 -324Q2174 -324 2174 -307Q2174 -300 2127 -255Q1986 -120 1986 -88Q1986 -83 1990 -83Q1995 -83 2007 -89ZM2457 -302Q2431 -302 2369 -248Q2307 -195 2307 -183Q2307 -181 2310 -181Q2332 -181 2398 -230Q2463 -279 2463 -297Q2463 -302 2457 -302ZM2244 18Q2167 18 2167 -76Q2167 -135 2218 -202Q2270 -268 2340 -310Q2410 -353 2464 -353Q2488 -353 2508 -334Q2529 -315 2529 -297Q2529 -264 2482 -222Q2435 -181 2384 -156Q2332 -130 2316 -130Q2299 -130 2291 -145Q2287 -148 2280 -148Q2273 -148 2257 -122Q2241 -95 2241 -78Q2241 -62 2253 -58Q2329 -58 2418 -102Q2507 -147 2664 -259Q2675 -267 2698 -283Q2720 -299 2724 -302Q2733 -295 2733 -285Q2733 -275 2724 -267Q2674 -217 2594 -155Q2515 -93 2412 -38Q2309 18 2244 18ZM2747 -271Q2747 -278 2736 -278Q2726 -278 2712 -267L2581 -166Q2567 -158 2549 -158Q2531 -158 2531 -171Q2531 -180 2534 -183Q2536 -186 2548 -193Q2622 -244 2750 -359Q2765 -379 2777 -379Q2789 -379 2817 -372Q2845 -364 2845 -354Q2845 -294 2834 -245Q2823 -196 2812 -170Q2800 -145 2800 -143Q2800 -141 2802 -141Q2804 -141 2810 -144Q2885 -182 3001 -268L3025 -286Q3034 -279 3034 -269Q3034 -259 3025 -251Q3023 -251 2974 -209Q2924 -167 2864 -118Q2803 -68 2734 -27Q2665 14 2627 14Q2533 14 2533 -99Q2533 -108 2540 -116Q2548 -123 2560 -123Q2560 -118 2566 -108Q2571 -97 2577 -90Q2595 -73 2630 -73Q2664 -73 2694 -116Q2723 -158 2735 -202Q2747 -245 2747 -271Z',2859],['M16 -514Q16 -529 36 -540L153 -586Q157 -588 164 -588Q172 -588 178 -581Q184 -574 191 -574Q198 -574 220 -580Q243 -585 281 -594Q319 -602 366 -610Q476 -629 595 -629Q736 -629 797 -608Q821 -599 838 -584Q854 -568 854 -546Q854 -533 836 -533Q586 -526 427 -501Q411 -499 411 -490Q411 -487 412 -484Q412 -482 404 -473L291 -352Q284 -345 284 -342Q284 -338 286 -338Q289 -338 299 -340Q364 -344 419 -344Q474 -344 482 -338Q526 -305 534 -295Q541 -285 541 -279Q541 -266 519 -263Q255 -237 234 -238Q213 -238 207 -238Q191 -238 171 -213L49 -51Q44 -43 44 -40Q44 -36 48 -36Q52 -36 60 -40Q154 -55 236 -55Q317 -55 357 -50Q412 -50 475 31Q480 38 480 44Q480 50 465 50Q216 50 86 60Q81 61 73 61Q30 61 14 41Q11 35 4 35Q-3 35 -8 42Q-14 49 -17 49Q-20 49 -29 43Q-38 37 -48 22Q-57 8 -57 -8Q-57 -25 -50 -39Q-44 -53 -34 -75Q-23 -97 14 -150Q50 -204 90 -242Q95 -247 95 -252Q95 -256 84 -256Q74 -256 64 -264Q53 -271 53 -284Q53 -298 88 -307L142 -321Q143 -321 143 -321Q159 -321 175 -342Q291 -455 317 -468Q326 -474 326 -478Q326 -481 320 -481Q314 -481 310 -480Q217 -465 162 -465Q107 -465 82 -470Q57 -475 45 -482Q19 -499 17 -509ZM572 -84Q584 -84 646 -133Q707 -182 763 -231L818 -280Q822 -284 822 -286Q822 -287 819 -287Q781 -287 720 -244Q659 -200 614 -152Q570 -103 570 -86Q570 -84 572 -84ZM745 -69Q745 -66 752 -66Q758 -66 810 -96Q946 -173 1130 -302Q1139 -295 1139 -285Q1139 -275 1129 -266Q1119 -257 1100 -240Q1082 -223 1030 -179Q978 -135 933 -99Q815 -4 759 13Q741 18 720 18Q700 15 684 3Q667 -9 667 -25Q667 -41 674 -72Q682 -104 682 -106Q682 -109 680 -109Q679 -109 675 -105Q662 -91 642 -70Q622 -50 574 -16Q525 19 495 19Q490 18 482 16Q475 13 463 -1Q451 -15 451 -41Q451 -67 490 -120Q529 -174 585 -226Q641 -277 708 -315Q775 -353 825 -353Q843 -353 855 -326Q854 -333 920 -416Q986 -500 1076 -584Q1167 -669 1217 -669Q1234 -669 1234 -653Q1234 -628 1200 -585Q1167 -542 1128 -505Q1090 -468 1029 -412Q888 -284 816 -194Q745 -104 745 -69ZM1291 -495Q1301 -495 1304 -491Q1318 -474 1318 -464Q1318 -453 1312 -446Q1306 -438 1298 -428Q1289 -419 1264 -402Q1238 -386 1214 -386Q1196 -389 1196 -408Q1196 -438 1232 -466Q1268 -495 1291 -495ZM1051 -101Q1043 -87 1043 -76Q1043 -65 1055 -65Q1062 -65 1079 -71Q1266 -169 1445 -302Q1454 -295 1454 -285Q1454 -275 1444 -266Q1434 -257 1416 -240Q1397 -223 1345 -179Q1293 -135 1248 -99Q1130 -4 1074 13Q1056 18 1035 18Q958 18 958 -64Q958 -96 993 -156Q1028 -215 1065 -260Q1102 -306 1114 -311Q1132 -322 1153 -322Q1174 -322 1193 -314Q1199 -311 1199 -306Q1199 -301 1190 -291Q1180 -281 1160 -260Q1141 -239 1102 -188Q1064 -136 1051 -101ZM1699 -462 1750 -463Q1849 -463 1894 -435Q1916 -428 1916 -417Q1916 -409 1896 -406Q1877 -403 1762 -390Q1646 -378 1603 -376Q1584 -375 1516 -310Q1447 -245 1385 -167Q1323 -89 1323 -58Q1323 -53 1328 -50Q1333 -46 1340 -46Q1348 -46 1364 -52Q1554 -164 1733 -297Q1742 -290 1742 -280Q1742 -270 1732 -260Q1722 -251 1702 -233Q1683 -215 1630 -168Q1577 -121 1530 -84Q1404 18 1354 34Q1336 39 1312 39Q1287 39 1266 14Q1246 -11 1246 -54Q1246 -97 1302 -178Q1357 -259 1453 -344Q1462 -351 1462 -357Q1462 -363 1441 -363L1378 -361Q1245 -361 1241 -391Q1210 -397 1210 -409Q1210 -413 1214 -414Q1218 -414 1221 -414Q1224 -415 1231 -416Q1238 -417 1342 -432Q1445 -447 1577 -457L1646 -549Q1652 -561 1688 -561Q1724 -561 1724 -546Q1724 -541 1716 -528L1691 -493Q1686 -477 1685 -469Q1685 -462 1699 -462ZM1904 -495Q1914 -495 1917 -491Q1931 -474 1931 -464Q1931 -453 1925 -446Q1919 -438 1910 -428Q1902 -419 1876 -402Q1851 -386 1827 -386Q1809 -389 1809 -408Q1809 -438 1845 -466Q1881 -495 1904 -495ZM1664 -101Q1656 -87 1656 -76Q1656 -65 1668 -65Q1675 -65 1692 -71Q1879 -169 2058 -302Q2067 -295 2067 -285Q2067 -275 2057 -266Q2047 -257 2028 -240Q2010 -223 1958 -179Q1906 -135 1861 -99Q1743 -4 1687 13Q1669 18 1648 18Q1571 18 1571 -64Q1571 -96 1606 -156Q1641 -215 1678 -260Q1715 -306 1727 -311Q1745 -322 1766 -322Q1787 -322 1806 -314Q1812 -311 1812 -306Q1812 -301 1802 -291Q1793 -281 1774 -260Q1754 -239 1716 -188Q1677 -136 1664 -101ZM1910 -44Q1942 -44 1989 -86Q2036 -128 2038 -144Q2026 -154 2012 -180Q1999 -207 1998 -207Q1967 -178 1943 -140Q1905 -76 1905 -52Q1905 -44 1910 -44ZM2126 -289Q2116 -289 2084 -258Q2053 -227 2053 -215Q2053 -212 2059 -203Q2065 -194 2068 -194Q2085 -194 2106 -235Q2128 -276 2128 -282Q2128 -289 2126 -289ZM2128 -160Q2156 -160 2216 -194Q2275 -228 2320 -262L2365 -297Q2374 -290 2374 -280Q2374 -270 2365 -262Q2200 -109 2115 -109Q2109 -109 2097 -111Q1984 20 1903 20Q1849 12 1835 -18Q1827 -33 1827 -56Q1827 -122 1903 -214Q1979 -305 2094 -348Q2104 -348 2109 -344Q2114 -339 2118 -338Q2122 -338 2128 -342Q2135 -347 2146 -348Q2157 -348 2169 -335Q2185 -322 2185 -303Q2185 -247 2128 -160ZM2400 -331Q2408 -331 2426 -323Q2445 -315 2445 -305Q2445 -298 2440 -291L2365 -187Q2352 -171 2352 -169Q2352 -167 2353 -167L2358 -170Q2474 -251 2549 -312Q2563 -322 2572 -322Q2582 -322 2585 -320L2613 -312Q2623 -307 2623 -299Q2623 -291 2619 -286Q2600 -265 2576 -238Q2551 -212 2539 -198Q2527 -185 2512 -168Q2497 -151 2490 -142Q2484 -133 2476 -122Q2468 -110 2465 -102Q2459 -79 2459 -62Q2459 -53 2470 -53Q2482 -53 2512 -67Q2543 -81 2586 -110Q2628 -139 2698 -192Q2769 -246 2822 -283Q2831 -276 2831 -266Q2831 -256 2822 -248Q2790 -217 2741 -170Q2692 -124 2592 -46Q2491 32 2451 32Q2374 32 2374 -50Q2374 -81 2398 -115L2441 -174Q2447 -183 2447 -184Q2447 -186 2441 -181Q2267 -36 2219 -11Q2211 -6 2199 -6Q2166 -6 2166 -36Q2166 -46 2171 -54Q2245 -122 2275 -165Q2299 -189 2326 -232Q2352 -275 2370 -303Q2389 -331 2400 -331Z',2641]]
// The marque in a 2-unit circle, y down: a steaming teacup on its saucer.
function emblem(c){
 c.save();c.strokeStyle=c.fillStyle;c.lineCap='round'
 c.beginPath();c.moveTo(-.58,-.16);c.lineTo(.36,-.16);c.bezierCurveTo(.36,.22,.16,.44,-.11,.44);c.bezierCurveTo(-.38,.44,-.58,.22,-.58,-.16);c.fill()
 c.lineWidth=.12;c.beginPath();c.arc(.4,.06,.19,-1.7,1.9);c.stroke();c.beginPath();c.moveTo(-.56,.6);c.lineTo(.34,.6);c.stroke()
 c.lineWidth=.1;for(const x of [-.3,.08]){c.beginPath();c.moveTo(x,-.32);c.bezierCurveTo(x-.16,-.44,x+.16,-.54,x,-.7);c.stroke()}
 c.restore()
}
// One side of the car as seen from outside, in inches: x runs to the viewer's
// right and y up. Band behind the front wheel, white line rising into the
// roundel, and the team name ahead of the rear wheel.
const DECAL={x:27.2,low:5.7,high:16.9,line:9.6,at:18.2,r:4.75}
function sideDecals(p,m,s){
 const {x:end,low,high,line,at,r}=DECAL,W=4096,k=W/(2*end),H=Math.round((high-low)*k)
 // The band wraps from the sill over the wing to the bonnet.
 const z0=-18.2,z1=-12.3,wrap=z=>[...range(0,.985,26).map(t=>flank(s,5.6+(crestAt(z)-5.6)*sin(PI/2*t),z,.04)),...range(0,1,7).map(t=>top(s*(rail(z)+(15.3-rail(z))*t),z,.04+.12*sin(PI*min(1,2*t)/2)))]
 const strips=range(z0,z1,5).map(wrap)
 sheet(p,m.vinyl,strips[0].map((_,i)=>(s>0?[...strips].reverse():strips).map(q=>q[i])))
 const map=texture(W,H,c=>{
  c.scale(k,k);c.translate(end,high);c.scale(1,-1)
  c.strokeStyle=c.fillStyle='#f4f3ee';c.lineWidth=.95;c.lineJoin='miter'
  // The front of the car is on the viewer's left on the left side.
  const cx=s*at,cy=line+.36*r,foot=Math.asin(-.36)
  c.beginPath();c.moveTo(-end-1,line);c.arc(cx,cy,r,PI-foot,foot,true);c.lineTo(end+1,line);c.stroke()
  c.save();c.translate(cx,cy-.1);c.scale(r*.98,-r*.98);emblem(c);c.restore()
  // "Rescues Edition": script either side of a small roundel.
  const size=2.55/1000,gap=1.05,total=(SCRIPT[0][1]+SCRIPT[1][1])*size+2*gap
  let x=(s>0?-17.4:17.4)-total/2
  c.translate(0,6.85)
  SCRIPT.forEach(([d,w],i)=>{
   c.save();c.translate(x,0);c.scale(size,-size);c.fill(new Path2D(d));c.restore()
   x+=w*size
   if(!i){
    c.save();c.translate(x+gap,.62);c.scale(.95,-.95);c.lineWidth=.13;c.beginPath()
    c.arc(0,0,1,0,2*PI);c.stroke();c.scale(.92,.92);emblem(c);c.restore()
    x+=2*gap
   }
  })
 })
 const vinyl=mat(0xffffff,.05,.3,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 sheet(p,vinyl,range(low,high,16).map(y=>range(-end,end,56).map(x=>flank(s,y,-s*x,.075)))).castShadow=false
}
// Map a flat shape's texture over -r..r.
function fit(o,r){
 const at=o.geometry.attributes
 for(let i=0;i<at.uv.count;i++)at.uv.setXY(i,.5+at.position.getX(i)/(2*r),.5+at.position.getY(i)/(2*r))
}
// Windscreen: base and top edge as x runs from -1 to 1.
const screenBase=u=>[23.3*u,31.9-1.9*u*u-.25*u**8,-10.2+3.6*u*u]
const screenTop=u=>[19.8*u,43.4-.4*u*u,3.4+2.2*u*u]
function cockpit(p,m,line){
 const between=(u,v)=>screenBase(u).map((a,i)=>a+(screenTop(u)[i]-a)*v)
 const us=range(-1,1,18)
 sheet(p,m.glass,range(.03,.98,3).map(v=>us.map(u=>between(u*.985,v)))).castShadow=false
 for(const f of [screenBase,screenTop])line(m.bright,f===screenBase?.5:.58,us.map(u=>f(u)))
 line(m.dark,.42,us.map(u=>{const [x,y,z]=screenBase(u);return [x,y-.55,z-.15]}))
 for(const s of [-1,1])line(m.bright,.68,[screenBase(s),between(s,.5),screenTop(s)])
 for(const s of [-1,1])mesh(p,new T.SphereGeometry(.68,14,10),m.bright,...screenTop(s))
 // Center tie rod, mirror and two wipers.
 line(m.chrome,.13,[between(0,.02),between(0,.98)])
 const view=group(p,0,40.8,2.6);box(view,m.satin,0,0,0,6.6,1.9,.8,.38);box(view,m.steel,0,0,.4,6,1.4,.06)
 for(const x of [-10.5,7]){
  const [,y,z]=screenBase(x/23.3);disc(p,m.chrome,x,y+.1,z-1.5,.55,1,16).rotation.x=.3
  line(m.chrome,.14,[[x,y+.6,z-1.7],[x+3,y+1.2,z-1],[x+6.5,y+1.5,z-.5]]);const [,Y,Z]=between((x+5)/23.3,.09)
  line(m.black,.17,[[x-.5,Y-.1,Z-.45],[x+4.5,Y+.15,Z-.45],[x+10,Y+.35,Z-.4]])
 }
 // Quarterlights behind the screen pillars.
 for(const s of [-1,1]){
  const foot=[s*23,29.8,-4.6],peak=[s*20.2,41.6,5.4],post=[s*23,29.6,4],tip=[s*20.5,41.2,8.2]
  line(m.chrome,.28,[foot,[s*21.7,35.9,.4],peak,tip]);line(m.chrome,.32,[tip,post]);line(m.chrome,.24,[post,foot])
  sheet(p,m.glass,[[foot,post],[peak,tip]]).castShadow=false
  box(p,m.chrome,s*22.4,32,4.3,.5,1.6,.7,.2)
 }
 // Tub, trim panels, tunnel and carpets.
 box(p,m.cloth,0,8.6,12,46,1,40);box(p,m.cloth,0,13,11,7.5,8,40,1.8);box(p,m.cloth,0,19,-13,42,18,1)
 box(p,m.cloth,0,19,31.6,44,20,1);box(p,m.cloth,0,19,27.5,43,1,9)
 for(const s of [-1,1]){
  box(p,m.seat,s*22.4,19.5,11,1.2,17,40,.5)
  for(const y of [16,20,24])box(p,m.black,s*21.7,y,7.5,.25,.25,27)
  disc(p,m.chrome,s*21.6,23,0,.9,.5,16).rotation.set(0,0,PI/2);box(p,m.chrome,s*21.3,22.2,.9,.35,.6,3,.15)
  // Rolled edge where the door tops meet the cabin.
  line(m.seat,.75,range(-6.5,31,10).map(z=>[s*(rail(z)-.25),topAt(26,z)-.45,z]))
 }
 // Folded hood under its black cover, held down with press studs.
 sheet(p,m.cloth,range(30.6,43.6,10).map(z=>range(-1,1,24).map(u=>{
  const x=u*(21.6+.6*smooth(30,43,z)),t=(z-30.6)/13,lump=2.1*sqrt(max(0,sin(PI*(.12+.88*t))))*(1-u**8)+.08
  return top(x,z,lump+.16*sin(z*2.1+u*3)*(1-t)*t*4)
 })).reverse())
 for(const s of [-1,1])for(const x of [3,9,15,20.5])disc(p,m.chrome,...top(s*x,43,.4),.34,.25,12).rotation.x=0
 const d=group(p,0,-1.8,1)
 // Crackle-black dash: rev counter and speedometer ahead of the driver.
 box(d,m.seat,0,32.1,-7.3,43,1.9,4.6,.9);box(d,m.black,0,27.9,-6.4,43.5,7.6,1.4,.5)
 for(const [x,y,r] of [[-15.6,28.6,2.2],[-6.4,28.6,2.2],[-1.9,29.2,1.15],[1.3,29.2,1.15]]){
  ring(d,m.chrome,x,y,-5.62,r,.16,32)
  const dial=mesh(d,new T.CircleGeometry(r,28),m.gauge,x,y,-5.6);dial.castShadow=false
 }
 for(const x of [-2.8,-1,.8,2.6])box(d,m.satin,x,25.6,-5.4,.7,1.2,.6,.15)
 box(d,m.satin,13,27.4,-5.55,11,4.6,.3,.12);disc(d,m.chrome,13,28.8,-5.3,.4,.3,12)
 lettering(d,'C72',2.4,1).position.set(18,30.2,-5.35)
 line(m.chrome,.22,[[1.2,18,1.5],[1,23.5,2.6]]);mesh(p,new T.SphereGeometry(.85,16,12),m.black,1,24,2.7)
 line(m.black,.5,[[1.4,18,1.2],[1.3,19.4,1.5]]);line(m.chrome,.3,[[2.6,18.5,12],[2.6,20.5,6]]);line(m.black,.45,[[2.6,20.4,6.4],[2.6,21,4.6]])
 for(const x of [-15,-11.5,-8])box(p,m.satin,x,14.5,-10.5,1.8,2.2,.5,.2)
 for(const s of [-1,1]){
  // Pleated black seats with head restraints.
  const seat=group(p,s*11.4,-3.2,14)
  box(seat,m.black,0,12.5,0,16,3,16,1);box(seat,m.seat,0,15.6,-.5,17.4,4.6,17.5,2)
  for(let i=0;i<7;i++)box(seat,m.seat,0,17.6,-6.6+i*1.9,11.4,1.1,1.86,.5)
  for(const e of [-1,1])box(seat,m.seat,e*7.2,17,-.5,2.9,3,16.6,1.3)
  const back=group(seat,0,16.5,8.3);back.rotation.x=.24
  box(back,m.seat,0,8.2,0,17,18,4,1.9)
  for(let i=0;i<7;i++)box(back,m.seat,0,3.2+i*1.8,-1.75,10.6,1.76,1,.46)
  for(const e of [-1,1])box(back,m.seat,e*6.8,8.4,-1.5,2.9,16,2.8,1.3)
  for(const e of [-1.7,1.7])box(back,m.chrome,e,18,0,.35,3,.35,.1)
  box(back,m.seat,0,20.6,-.2,9.6,5.6,3.2,1.5)
  line(m.black,.4,[[s*20.5,14,22],[s*20.4,23,26],[s*19.6,27.4,30]])
 }
}
// Three drilled alloy spokes, black rim and the badge in the horn button.
function steering(m){
 const column=group(new T.Group(),-11.4*inch,24.4*inch,.8*inch)
 column.scale.setScalar(inch);column.rotation.x=-.42
 const stalk=group(column);tube(stalk,m.satin,.75,[[0,0,-7],[0,0,-.6]]);bake(stalk)
 const wheel=group(column);wheel.name='handwheel'
 ring(wheel,m.seat,0,0,0,7.1,.5,48);disc(wheel,m.satin,0,0,-.1,1.7,1.1,28)
 fit(mesh(wheel,new T.ShapeGeometry(roundel(1)),m.badge,0,0,.48),1)
 for(let i=0;i<3;i++){
  const spoke=group(wheel);spoke.rotation.z=PI+i*2*PI/3
  box(spoke,m.bright,0,4.2,-.1,1.25,5.6,.2,.08)
  for(let k=0;k<4;k++)disc(spoke,m.dark,0,2.7+k*1.05,-.1,.34,.23,14)
 }
 bake(wheel);column.removeFromParent()
 return column
}
let parts
export function buildCrumpet(scene,model){
 if(!parts){
  const m=materials()
  m.shine=mat(0xd9dde0,.96,.12,{side:T.DoubleSide});m.glass.side=T.DoubleSide;m.glass.onBeforeCompile=lensGlass.onBeforeCompile
  parts={body:build(),wheel:alloyWheel(m),column:steering(m)}
  // Course effects such as mud sample the mesh in world units.
  for(const part of [parts.body,parts.wheel])for(const o of part.children)o.geometry.scale(inch,inch,inch)
 }
 const m=materials(),p=group(scene),ground=-(spec.ride+spec.radius)
 const coat=color=>new T.MeshPhysicalMaterial({color,metalness:.12,roughness:.3,clearcoat:1,clearcoatRoughness:.045})
 const paint=coat(spec.color),white=coat(0xeef0ec),seat=m.seat.clone(),rim=m.rim.clone(),tint=m.glass.clone()
 tint.onBeforeCompile=m.glass.onBeforeCompile
 const lamp=new T.MeshBasicMaterial({color:0xff240d})
 const own=new Map([[m.paint,paint],[m.white,white],[m.seat,seat],[m.rim,rim],[m.glass,tint],[m.lamp,lamp]])
 const dress=o=>{o.traverse(c=>{if(own.has(c.material))c.material=own.get(c.material)});return o}
 const cabin=group(p,0,ground,0)
 cabin.add(dress(parts.body.clone()),dress(parts.column.clone()))
 const at=[-21.6,topAt(21.6,49),49].map(v=>v*inch)
 const whip=rcAntenna(p,at[0],at[1]+ground-.005,at[2],paint);whip.scale.setScalar(.82)
 const wheels=model.corners.map(([x,z])=>{
  const mount=group(p,x,-spec.ride,z),tire=group(mount),w=dress(parts.wheel.clone())
  w.rotation.y=sign(x)*PI/2;tire.add(w)
  return {mount,tire}
 })
 const rig={p,wheels,lamp,whip,handwheel:cabin.getObjectByName('handwheel'),fit(next){
  rig.model=next
  const k=next.pick
  paint.color.setHex(palette[k?.paint]??spec.color)
  for(const c of [paint,white]){c.roughness=[.3,.68,.14][k?.finish??0];c.clearcoat=k?.finish===1?.1:1};glint(paint,k)
  rim.color.setHex([0xc9cdd0,0x4a4e55,0xb99357,0xf6ffff][k?.wheel??0])
  seat.color.setHex([0x1b1b1d,0x9a6136,0x778088][k?.trim??0])
  tint.color.setHex([lensGlass.color.getHex(),0x18191b,0x2281bd][k?.glass??0])
  wheels.forEach(({mount,tire},i)=>{
   const [x,z]=next.corners[i];mount.position.x=x;mount.position.z=z
   tire.scale.set(next.width/spec.width,next.radius/spec.radius,next.radius/spec.radius)
  })
 }}
 rig.fit(model)
 return rig
}
