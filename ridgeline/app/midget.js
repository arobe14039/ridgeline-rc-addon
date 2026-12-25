import * as T from 'three'
import {inch,midget as spec} from './models.js'
import {palette} from './tuning.js'
import {mat,group,mesh,box,disc,ring,bake,tube,panel,texture,rcAntenna,lensGlass} from './vehicle.js'
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign,exp}=Math
// 1972 MG Midget Mk III, drawn in inches: 80 in wheelbase, y = 0 on the ground
// at ride height, z = 0 midway between the axles and the nose toward -z.
// Stripe edges from the centerline: red gap, wide band, red gap, pinstripe.
export const STRIPE=[1.5,7.4,8,8.55]
const NOSE=-63,TAIL=68,HUB=11.4,ARCH=13.1,AXLE=40
const COCKPIT=[-9,25]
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
const wide=curve([[-63,25.7],[-54,26.3],[-40,26.8],[-20,26.7],[5,26.6],[30,26.9],[42,27],[55,26.1],[68,24]])
const crest=curve([[-63,30],[-54,30.5],[-40,30.9],[-24,30.9],[-9,30.5],[6,29.9],[20,30],[34,31],[45,30.8],[56,29.4],[68,26.4]])
const spine=curve([[-63,26.4],[-54,29],[-40,31.6],[-24,33.3],[-9,34.2],[25,31.8],[36,31.9],[50,30.8],[60,28.6],[68,25.6]])
// Rounded ends: 0 along the body, 1 at the nose or tail.
const round=(z,reach,end)=>{const s=max(0,1-abs(z-end)/reach);return 1-sqrt(1-min(1,s)**2)}
const nose=z=>z<0?round(z,4,NOSE):0,tail=z=>z>0?round(z,5,TAIL):0
const crestAt=z=>crest(z)-1.6*tail(z)
const wideAt=z=>wide(z)-2*tail(z)
// Toward the nose the wing section turns into the round headlamp rim.
const LAMP=[21,25.3,4.7]
const eye=z=>smooth(-41,-61,z)
const shoulder=z=>[5.1-.4*eye(z),7.2-2.5*eye(z)]
const rail=z=>wideAt(z)-shoulder(z)[0]
function floorLine(z){
 const d=min(abs(z+AXLE),abs(z-AXLE))
 const sill=z<-AXLE?10.5+smooth(-46,-60,z)*2:z>AXLE?10.5+smooth(48,66,z)*2.5:7.6
 return max(sill,d<ARCH?HUB+sqrt(ARCH*ARCH-d*d):0)+1.6*nose(z)+1.5*tail(z)
}
// Height of the bonnet, scuttle, deck and boot at x.
function topAt(x,z){
 const u=min(abs(x),rail(z)),r=rail(z)
 const c=spine(z)-1.5*nose(z)-1.6*tail(z)
 const crown=c-(1.3+.5*smooth(-30,-60,z))*(u/16)**2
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
 for(const axle of [-AXLE,AXLE])x+=.55*exp(-(((hypot(z-axle,y-HUB)-ARCH)/1.5)**2))*(y>HUB-4)
 return x-3*nose(z)*smooth(22,17.5,y)
}
// The nose and tail bow in plan, and the tail panel leans forward at the top.
function bend(x,y,z){
 return [x,y,z+.0062*min(17.5,abs(x))**2*smooth(-44,NOSE,z)-(.0045*x*x+.13*(y-14))*smooth(50,TAIL,z)]
}
const top=(x,z,lift=0)=>bend(x,topAt(x,z)+lift,z)
const flank=(s,y,z,lift=0)=>bend(s*(sideAt(y,z)+lift),y,z)
const MOUTH=[16.2,20.6,3.25]
const FLANK=15,FENDER=7
function shell(p,paint,white){
 const stations=new Set([NOSE,TAIL,...COCKPIT])
 for(let z=NOSE+7;z<TAIL-5;z+=2.6)if(min(abs(abs(z)-AXLE))>ARCH-.6&&COCKPIT.every(c=>abs(c-z)>.6))stations.add(z)
 for(let i=0;i<=9;i++){stations.add(NOSE+5*(1-sin(i*PI/18)));stations.add(TAIL-5.5*(1-sin(i*PI/18)))}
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
   const [mw,my,mh]=front?MOUTH:[12,19,2]
   const goal=loop.map(k=>{
     const x=xyz[3*k],y=xyz[3*k+1]-my,a=Math.atan2(y/(y>0?front?5:7:front?8:5),x/w),c=cos(a),s=sin(a),q=(abs(c)**5+abs(s)**5)**-.2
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
   if(z<NOSE+6||z>TAIL-7)return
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
const octagon=r=>new T.Shape(range(0,7,7).map(i=>new T.Vector2(r*cos((i+.5)*PI/4),r*sin((i+.5)*PI/4))))
let kit
function materials(){
 return kit??={
  chrome:mat(0xd9dde0,.96,.12),bright:mat(0xc9ced2,.88,.24),black:mat(0x101113,.08,.55),satin:mat(0x17181a,.2,.4),
  dark:mat(0x08090a,0,.85),rubber:mat(0x151517,0,.74),tread:mat(0x1d1d1f,0,.9),steel:mat(0x8d9296,.85,.32),
  gap:mat(0x1b0507,0,.8),amber:mat(0xf07a10,.1,.16,{emissive:0x552200}),clear:mat(0xf3f6f8,.25,.1,{emissive:0x55534a}),
  red:mat(0xa80d10,.12,.15,{emissive:0x2c0000}),maker:mat(0x1b3f86,.2,.3),cloth:mat(0x141416,0,.82),
  // Stand-ins, swapped for each car's own material.
  paint:mat(0xffffff),white:mat(0xfffffe),seat:mat(0x1b1b1d,.05,.5),lamp:mat(0xff0000),rim:mat(0xc4c9cd,.82,.27),glass:lensGlass.clone(),
  mesh:mat(0xffffff,0,.85,{map:texture(512,128,(c,w,h)=>{
   c.fillStyle='#040506';c.fillRect(0,0,w,h)
   for(let x=0;x<w;x+=8){c.fillStyle='#34383b';c.fillRect(x,0,3,h)}
   for(let y=0;y<h;y+=16){c.fillStyle='#26292c';c.fillRect(0,y,w,3)}
  })}),
  badge:mat(0xffffff,.25,.3,{map:texture(256,256,c=>{
   const eight=(r,color)=>{c.beginPath();for(let i=0;i<8;i++)c.lineTo(128+r*cos((i+.5)*PI/4),128+r*sin((i+.5)*PI/4));c.closePath();c.fillStyle=color;c.fill()}
   c.fillStyle='#c9ced2';c.fillRect(0,0,256,256);eight(124,'#e9edf0');eight(108,'#a5121b');eight(98,'#e9edf0');eight(90,'#a5121b')
   c.fillStyle='#f3f5f6';c.font='900 96px Arial,sans-serif';c.textAlign='center';c.fillText('MG',128,163,132)
  })}),
  gauge:mat(0xffffff,0,.5,{map:texture(256,256,c=>{
   c.fillStyle='#0a0a0b';c.fillRect(0,0,256,256);c.translate(128,128);c.fillStyle='#f1f0e6';c.rotate(-2.3)
   for(let i=0;i<=23;i++){c.fillRect(-2,-112,i%4?3:6,i%4?12:24);c.rotate(.2)}
   c.rotate(1.1);c.fillStyle='#ff5a20';c.fillRect(-3,-88,6,100)
  })})
 }
}
function lettering(p,text,w,h,color='#dfe3e6',spacing=''){
 const map=texture(512,Math.round(512*h/w),(c,W,H)=>{
   c.fillStyle=color;c.font='700 '+Math.round(H*.98)+'px Arial,sans-serif';c.textAlign='center'
   c.fillText([...text].join(spacing),W/2,H*.86,W-8)
 })
 const m=mesh(p,new T.PlaneGeometry(w,h),mat(0xffffff,.55,.3,{map,alphaTest:.4}))
 m.castShadow=false
 return m
}
// 13 in Rostyle: pressed silver spokes with black painted recesses, four nuts.
function rostyle(m){
 const w=new T.Group()
 const lathe=(material,points)=>{mesh(w,new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),56),material).rotation.x=PI/2}
 lathe(m.rubber,[[6.7,-2.5],[7.2,-2.85],[8.6,-3.05],[10,-2.85],[10.9,-2.45],[11.3,-2],[11.4,-1.4],[11.4,1.4],[11.3,2],[10.9,2.45],[10,2.85],[8.6,3.05],[7.2,2.85],[6.7,2.5]])
 for(let i=0;i<60;i++){
   const lug=group(w);lug.rotation.z=i*PI/30
   for(const s of [-1,1])box(lug,m.tread,0,11.16,s*2.15,.72,.44,.95).rotation.x=s*.5
 }
 for(const x of [-1.35,-.45,.45,1.35])ring(w,m.tread,0,0,x,11.38,.13,56)
 for(const r of [7.7,9.7])ring(w,m.rubber,0,0,2.88,r,.08)
 // Rim barrel, bright outer lip and the dished center.
 lathe(m.dark,[[6.6,-2.6],[5.9,-1.8],[5.9,1]])
 lathe(m.chrome,[[7.05,2.62],[7,2.9],[6.75,3],[6.55,2.86],[6.4,2.3],[6.1,1.75]])
 lathe(m.rim,[[6.2,1.8],[5.7,1.65],[4.9,1.9],[3.2,2.25],[2.3,2.3],[0,2.3]])
 for(let i=0;i<4;i++){
   const spot=group(w,0,0,0);spot.rotation.z=i*PI/2
   const open=new T.Shape()
   open.moveTo(-1.05,3.15);open.lineTo(1.05,3.15);open.lineTo(2,5.15);open.quadraticCurveTo(0,6.05,-2,5.15);open.closePath()
   const recess=panel(spot,m.satin,open,.05,.1);recess.position.z=1.98;recess.rotation.x=.12;recess.position.y=.1
   box(spot,m.dark,0,4.95,2.13,1.5,.5,.16,.07)
   const slim=group(spot);slim.rotation.z=PI/4
   const slot=new T.Shape()
   slot.moveTo(-.3,3.4);slot.lineTo(.3,3.4);slot.lineTo(.72,5.1);slot.quadraticCurveTo(0,5.5,-.72,5.1);slot.closePath()
   const cut=panel(slim,m.satin,slot,.05,.08);cut.position.z=1.98;cut.rotation.x=.12;cut.position.y=.1
   disc(slim,m.chrome,0,2.25,2.5,.42,.75,6);disc(slim,m.chrome,0,2.25,2.9,.27,.2,10)
 }
 ring(w,m.chrome,0,0,2.4,1.45,.14,32)
 mesh(w,new T.SphereGeometry(1.42,28,14),m.chrome,0,0,2.35).scale.z=.55
 disc(w,m.red,0,0,3.13,.5,.05,8)
 return bake(w)
}
function build(){
 const m=materials(),p=new T.Group()
 const line=(material,r,points)=>tube(p,material,r,points)
 const mouth=shell(p,m.paint,m.white)
 // Shut lines sit in the paint, so they stay dark and thin.
 const seam=points=>line(m.gap,.085,points)
 for(const s of [-1,1]){
  seam(range(-61.8,-12,16).map(z=>top(s*(14.6+4.2*smooth(-60,-14,z)),z,-.015)))
  seam(range(38,65,9).map(z=>top(s*17.5,z,-.015)))
  seam([...range(28.6,11.6,7).map(y=>flank(s,y,-9.5,-.01)),flank(s,10.2,-8.4,-.01),...range(-6,18,6).map(z=>flank(s,9.9,z,-.01)),flank(s,10.6,20.6,-.01),...range(12.5,29,7).map(y=>flank(s,y,21.8,-.01))])
 }
 seam(range(-18.8,18.8,14).map(x=>top(x,-12,-.015)))
 seam(range(-17.5,17.5,12).map(x=>top(x,37.6,-.015)))
 seam(range(-17.5,17.5,12).map(x=>top(x,65.4,-.015)))
 // Black sills with the model name, bright strip above.
 for(const s of [-1,1]){
  sheet(p,m.satin,range(7.4,11,5).map(y=>range(-26.6,26.6,20).map(z=>flank(s,y,z,.09))).map(r=>s>0?r.reverse():r))
  line(m.chrome,.2,range(-26.4,26.4,20).map(z=>flank(s,11.4,z,.12)))
  const name=lettering(p,'MIDGET',7.5,1.25,'#e6eaec',' ');name.position.set(...flank(s,9.4,-18,.16));name.rotation.y=s*PI/2
  // Chrome trim along the door tops, push-button handle, key lock, mirror.
  line(m.chrome,.17,range(-8.5,22,10).map(z=>[s*(rail(z)+.3),topAt(26,z)+.12,z]))
  const handle=group(p,...flank(s,25.6,15.5,.1));handle.rotation.set(0,s*PI/2,0)
  for(const x of [-2,2])disc(handle,m.chrome,x,0,.35,.62,.8,18)
  box(handle,m.chrome,0,0,.95,5.6,.85,.42,.2);disc(handle,m.steel,s*-2,0,1.2,.36,.2,16)
  disc(handle,m.chrome,s*-2.2,-2.1,.12,.42,.2,16)
  const mirror=group(p,s*25.4,30,-3)
  tube(mirror,m.chrome,.3,[[0,-.6,0],[s*1.2,1.2,-.3],[s*2.9,2.4,-.5]])
  const back=mesh(mirror,new T.SphereGeometry(1,28,18,0,2*PI,0,PI/2),m.chrome,s*3.8,3,-.5);back.scale.set(2.6,1.5,1.75);back.rotation.x=-PI/2;back.scale.set(2.7,1.5,1.75)
  disc(mirror,m.steel,s*3.8,3,-.47,1,.08,28).scale.set(2.45,1,1.3)
  // Small maker's badge on the passenger-side wing.
  if(s>0){const maker=group(p,...flank(s,17.5,-24.2,.06));maker.rotation.y=PI/2;disc(maker,m.chrome,0,0,0,.8,.12,24);disc(maker,m.maker,0,0,.06,.6,.1,24)}
  // US side markers on both wings.
  for(const [z,y,lens] of [[-57,20.8,m.amber],[58,20.8,m.red]]){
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
 box(p,m.dark,0,8.8,0,46,2,53);box(p,m.dark,0,15,-43,28,8,28);box(p,m.dark,0,15.5,46,28,8,30)
 box(p,m.dark,0,14,-56,40,.6,6);box(p,m.dark,0,14.6,60,38,.6,8)
 line(m.steel,.8,[[-12,8.4,20],[-12,8.6,48],[-14,9.6,62],[-14.4,9.6,70]]);disc(p,m.steel,-12.5,8.2,47,2,14,20)
 for(const z of [-AXLE,AXLE]){const axle=disc(p,m.satin,0,HUB-.6,z,1.5,38,14);axle.rotation.set(0,0,PI/2)}
 // Recessed black grille with a bright surround and the octagon in the middle.
 const inner=mouth.map(([x,y,z])=>[x*.985,20.6+(y-20.6)*.94,z+3.4])
 sheet(p,m.black,[mouth,inner].map(r=>[...r,r[0]])).material=m.lip??=mat(0x0c0c0d,.1,.5,{side:T.DoubleSide})
 const edge=[...mouth,mouth[0]]
 line(m.chrome,.33,edge.filter((_,i)=>i%2===0||i===edge.length-1).map(([x,y,z])=>[x*.99,20.6+(y-20.6)*.98,z-.05]))
 sheet(p,m.mesh,range(24,17.2,3).map(y=>range(16.4,-16.4,14).map(x=>{const [X,Y,z]=bend(x,y,NOSE);return [X,Y,z+2.3]})))
 for(const x of [-10.7,-5.35,5.35,10.7])box(p,m.satin,x,20.6,bend(x,20,NOSE)[2]+2,.32,6,.5,.1)
 box(p,m.chrome,0,20.6,NOSE+1.7,.55,6.2,.5,.2)
 const crestBadge=group(p,0,20.7,NOSE+.75);crestBadge.rotation.y=PI
 panel(crestBadge,m.chrome,octagon(2.15),.5,.12);const face=mesh(crestBadge,new T.ShapeGeometry(octagon(2)),m.badge,0,0,.66)
 fit(face,2)
 // Lower intake slot in the valance.
 const slot=new T.Shape();slot.moveTo(-9,-.7);slot.lineTo(9,-.7);slot.absarc(9,0,.7,-PI/2,PI/2,false);slot.lineTo(-9,.7);slot.absarc(-9,0,.7,PI/2,3*PI/2,false)
 for(const s of [-1,1]){
  // Headlamp: painted wing pod, chrome bezel, fluted sealed beam.
  const [cx,y]=LAMP,x=s*cx,z=bend(cx,y,NOSE)[2]-1.1
  const pod=mesh(p,new T.LatheGeometry([[4.35,0],[4.6,.2],[4.68,.8],[4.7,3.4]].map(v=>new T.Vector2(...v)),48),m.paint,x,y,z);pod.rotation.x=PI/2
  const lamp=group(p,x,y,z);lamp.rotation.y=PI
  mesh(lamp,new T.LatheGeometry([[4.42,-.2],[4.4,.35],[4.1,.8],[3.6,.95],[3.45,.6],[3.4,0]].map(v=>new T.Vector2(...v)),48),m.chrome).rotation.x=PI/2
  disc(lamp,m.steel,0,0,.1,3.5,.1,40)
  const bowl=mesh(lamp,new T.SphereGeometry(3.42,36,16),m.clear,0,0,.42);bowl.scale.z=.23
  for(let i=-6;i<=6;i++){const h=sqrt(11-(i*.5)**2);box(lamp,m.bright,i*.5,0,.4+.22*h,.05,1.55*h,.06)}
  disc(lamp,m.bright,0,0,1.21,.75,.06,20)
  // Amber turn lamp under each headlight.
  const turn=group(p,...bend(s*20.2,18.9,NOSE));turn.position.z-=.35;turn.rotation.y=PI-s*.22
  disc(turn,m.chrome,0,0,0,1.75,.5,32);mesh(turn,new T.SphereGeometry(1.5,24,14),m.amber,0,0,.2).scale.z=.5
  // Overriders with rubber faces.
  for(const [at,out] of [[NOSE-3.4,-1],[TAIL+2.6,1]]){
   const guard=group(p,s*(out<0?12.4:13.6),out<0?16.2:17.4,at+out*.9)
   box(guard,m.chrome,0,0,0,1.9,7.4,2.6,.9);box(guard,m.rubber,0,0,out*1.25,.85,5.8,.5,.22)
  }
  // Split rear bumper.
  blade(p,m.chrome,(s>0?range(9.4,26.4,14):range(-26.4,-9.4,14)).map(x=>[x,TAIL+1.9-.0052*x*x-(abs(x)>23?(abs(x)-23)**2*.55:0)]),17.3,3.2,1.5,1).material=m.shine
  // Tail lamps: chrome base, amber turn over red stop, small reflector.
  const [lx,ly,lz]=bend(s*20.2,20.9,TAIL),lampAt=group(p,lx,ly,lz-.15);lampAt.rotation.set(-.13,s*.2,0,'YXZ')
  box(lampAt,m.chrome,0,0,0,4.1,7.2,1.5,.5);box(lampAt,m.amber,0,2.05,.65,3.3,2.5,1,.4);box(lampAt,m.lamp,0,-1.05,.65,3.3,3.5,1,.4)
  for(let i=-3;i<=3;i++)box(lampAt,m.red,i*.42,-1.05,1.16,.07,3,.05)
  // Reverse lamps beside the plate.
  const back=group(p,...bend(s*9.6,20.6,TAIL));back.rotation.x=-.13
  box(back,m.chrome,0,0,.45,3.4,1.9,.7,.3);box(back,m.clear,0,0,.75,2.8,1.35,.5,.2)
  // Windscreen washer jets.
  disc(p,m.chrome,...top(s*5,-14.5,.15),.32,.4,12).rotation.x=0
 }
 const intake=mesh(p,new T.ShapeGeometry(slot,8),m.dark,0,14.6,NOSE-.62);intake.rotation.y=PI
 blade(p,m.shine,range(26,-26,30).map(x=>[x,NOSE-2.7+.0058*x*x+(abs(x)>22.5?(abs(x)-22.5)**2*.32:0)]),16.4,3.1,1.5,-1)
 for(const s of [-1,1])for(const z of [NOSE-1.2,TAIL+1])box(p,m.satin,s*12.4,16.6,z,1.4,1.4,3.5)
 // Boot: badge, name, lock, hinge, plate and fuel cap.
 const lid=group(p,...top(0,61,.12));lid.rotation.x=-PI/2+.42
 fit(mesh(lid,new T.ShapeGeometry(octagon(1.7)),m.badge,0,0,.12),1.7);panel(lid,m.chrome,octagon(1.75),.02,.08)
 const script=lettering(p,'MIDGET',6.4,1.1,'#e8ecee',' ');script.position.set(...top(13,61.6,.35));script.rotation.set(-PI/2+.55,0,-.06)
 const plate=group(p,...bend(0,18.6,TAIL));plate.position.z+=.75;plate.rotation.x=-.1
 box(plate,m.satin,0,0,-.1,12.6,6.6,.3,.1)
 mesh(plate,new T.PlaneGeometry(12,6),mat(0xffffff,.1,.5,{map:texture(512,256,c=>{
  c.fillStyle='#f4f2e8';c.fillRect(0,0,512,256);c.strokeStyle='#1c2c5c';c.lineWidth=8;c.strokeRect(10,10,492,236)
  c.fillStyle='#1c2c5c';c.textAlign='center';c.font='900 138px Arial,sans-serif';c.fillText('MG 1972',256,180,440);c.font='700 34px Arial,sans-serif';c.fillText('RIDGELINE',256,62)
 })}),0,0,.1)
 for(const s of [-1,1])box(plate,m.chrome,s*3.4,3.7,.4,1.7,.8,1.1,.3)
 const cap=group(p,...bend(15.7,22.6,TAIL));cap.rotation.x=-.13;disc(cap,m.chrome,0,0,.4,1.5,.9,28);disc(cap,m.chrome,0,0,.9,1.15,.3,28)
 cockpit(p,m,line)
 return bake(p)
}
// Map a flat shape's texture over -r..r.
function fit(o,r){
 const at=o.geometry.attributes
 for(let i=0;i<at.uv.count;i++)at.uv.setXY(i,.5+at.position.getX(i)/(2*r),.5+at.position.getY(i)/(2*r))
}
// Windscreen: base and top edge as x runs from -1 to 1.
const screenBase=u=>[23.4*u,32.9-1.6*u*u-.25*u**8,-11.3+4.4*u*u]
const screenTop=u=>[19.6*u,45.4-.5*u*u,-1.6+2.2*u*u]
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
 const view=group(p,0,42.6,-2);box(view,m.satin,0,0,0,6.6,1.9,.8,.38);box(view,m.steel,0,0,.4,6,1.4,.06)
 for(const x of [-10.5,7]){
  const [,y,z]=screenBase(x/23.4);disc(p,m.chrome,x,y+.1,z-1.5,.55,1,16).rotation.x=.3
  line(m.chrome,.14,[[x,y+.6,z-1.7],[x+3,y+1.2,z-1],[x+6.5,y+1.5,z-.5]]);const [,Y,Z]=between((x+5)/23.4,.09)
  line(m.black,.17,[[x-.5,Y-.1,Z-.45],[x+4.5,Y+.15,Z-.45],[x+10,Y+.35,Z-.4]])
 }
 // Quarterlights behind the screen pillars.
 for(const s of [-1,1]){
  const foot=[s*23,30.9,-5.7],peak=[s*20,43.6,.7],post=[s*22.9,30.6,4.4],tip=[s*20.2,42.9,3.1]
  line(m.chrome,.28,[foot,[s*21.6,37.2,-2.5],peak,tip]);line(m.chrome,.32,[tip,post]);line(m.chrome,.24,[post,foot])
  sheet(p,m.glass,[[foot,post],[peak,tip]]).castShadow=false
  box(p,m.chrome,s*22,33,3.6,.5,1.6,.7,.2)
 }
 // Tub, trim panels, tunnel and carpets.
 box(p,m.cloth,0,10.2,8,46,1,34);box(p,m.cloth,0,14.5,7,7.5,8,34,1.8);box(p,m.cloth,0,19,-13,42,18,1)
 box(p,m.cloth,0,20,24.8,44,20,1);box(p,m.cloth,0,25,29.5,43,1,10)
 for(const s of [-1,1]){
  box(p,m.seat,s*22.4,20.5,7,1.2,17,33,.5)
  for(const y of [16,20,24])box(p,m.black,s*21.7,y,7,.25,.25,29)
  disc(p,m.chrome,s*21.6,23,0,.9,.5,16).rotation.set(0,0,PI/2);box(p,m.chrome,s*21.3,22.2,.9,.35,.6,3,.15)
  // Rolled edge where the door tops meet the cabin.
  line(m.seat,.75,range(-8,24,8).map(z=>[s*(rail(z)-.25),topAt(26,z)-.45,z]))
 }
 // Folded hood behind the seats, under its black cover.
 for(const [y,z,r] of [[32.3,28,1.9],[33,30.6,1.7],[31.9,25.8,1.5]])line(m.cloth,r,[[-20.5,y-1.2,z-1.6],[-18.6,y-.2,z],[-9,y+.2,z+.6],[0,y+.3,z+.8],[9,y+.2,z+.6],[18.6,y-.2,z],[20.5,y-1.2,z-1.6]])
 for(const s of [-1,1])for(const x of [6,12,18])disc(p,m.chrome,...top(s*x,34.6,.12),.36,.25,12).rotation.x=0
 // Crackle-black dash: rev counter and speedometer ahead of the driver.
 box(p,m.seat,0,32.1,-7.3,43,1.9,4.6,.9);box(p,m.black,0,27.9,-6.4,43.5,7.6,1.4,.5)
 for(const [x,y,r] of [[-15.6,28.6,2.2],[-6.4,28.6,2.2],[-1.9,29.2,1.15],[1.3,29.2,1.15]]){
  ring(p,m.chrome,x,y,-5.62,r,.16,32)
  const dial=mesh(p,new T.CircleGeometry(r,28),m.gauge,x,y,-5.6);dial.castShadow=false
 }
 for(const x of [-2.8,-1,.8,2.6])box(p,m.satin,x,25.6,-5.4,.7,1.2,.6,.15)
 box(p,m.satin,13,27.4,-5.55,11,4.6,.3,.12);disc(p,m.chrome,13,28.8,-5.3,.4,.3,12)
 lettering(p,'MG',2,1).position.set(18,30.2,-5.35)
 line(m.chrome,.22,[[1.2,18,1.5],[1,23.5,2.6]]);mesh(p,new T.SphereGeometry(.85,16,12),m.black,1,24,2.7)
 line(m.black,.5,[[1.4,18,1.2],[1.3,19.4,1.5]]);line(m.chrome,.3,[[2.6,18.5,12],[2.6,20.5,6]]);line(m.black,.45,[[2.6,20.4,6.4],[2.6,21,4.6]])
 for(const x of [-15,-11.5,-8])box(p,m.satin,x,14.5,-10.5,1.8,2.2,.5,.2)
 for(const s of [-1,1]){
  // Pleated black seats with head restraints.
  const seat=group(p,s*11.4,0,10)
  box(seat,m.black,0,12.5,0,16,3,16,1);box(seat,m.seat,0,15.6,-.5,17.4,4.6,17.5,2)
  for(let i=0;i<7;i++)box(seat,m.seat,0,17.6,-6.6+i*1.9,11.4,1.1,1.86,.5)
  for(const e of [-1,1])box(seat,m.seat,e*7.2,17,-.5,2.9,3,16.6,1.3)
  const back=group(seat,0,16.5,8.3);back.rotation.x=.24
  box(back,m.seat,0,8.2,0,17,18,4,1.9)
  for(let i=0;i<7;i++)box(back,m.seat,0,3.2+i*1.8,-1.75,10.6,1.76,1,.46)
  for(const e of [-1,1])box(back,m.seat,e*6.8,8.4,-1.5,2.9,16,2.8,1.3)
  for(const e of [-1.7,1.7])box(back,m.chrome,e,18,0,.35,3,.35,.1)
  box(back,m.seat,0,20.6,-.2,9.6,5.6,3.2,1.5)
  line(m.black,.4,[[s*20.5,17,16],[s*20.4,26,20.5],[s*19.6,29.6,24]])
 }
}
// Three drilled alloy spokes, black rim and the octagon in the horn button.
function steering(m){
 const column=group(new T.Group(),-11.4*inch,26.2*inch,-.2*inch)
 column.scale.setScalar(inch);column.rotation.x=-.42
 const stalk=group(column);tube(stalk,m.satin,.75,[[0,0,-7],[0,0,-.6]]);bake(stalk)
 const wheel=group(column);wheel.name='handwheel'
 ring(wheel,m.seat,0,0,0,7.1,.5,48);disc(wheel,m.satin,0,0,-.1,1.7,1.1,28)
 fit(mesh(wheel,new T.ShapeGeometry(octagon(1)),m.badge,0,0,.48),1)
 for(let i=0;i<3;i++){
  const spoke=group(wheel);spoke.rotation.z=PI+i*2*PI/3
  box(spoke,m.bright,0,4.2,-.1,1.25,5.6,.2,.08)
  for(let k=0;k<4;k++)disc(spoke,m.dark,0,2.7+k*1.05,-.1,.34,.23,14)
 }
 bake(wheel);column.removeFromParent()
 return column
}
let parts
export function buildMidget(scene,model){
 if(!parts){
  const m=materials()
  m.shine=mat(0xd9dde0,.96,.12,{side:T.DoubleSide});m.glass.side=T.DoubleSide;m.glass.onBeforeCompile=lensGlass.onBeforeCompile
  parts={body:build(),wheel:rostyle(m),column:steering(m)}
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
 const at=[-21.6,topAt(21.6,47),47].map(v=>v*inch)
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
  for(const c of [paint,white]){c.roughness=[.3,.68,.14][k?.finish??0];c.clearcoat=k?.finish===1?.1:1}
  rim.color.setHex([0xc4c9cd,0x4a4e55,0xb99357,0xf6ffff][k?.wheel??0])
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
