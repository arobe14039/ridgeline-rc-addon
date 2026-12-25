import * as T from 'three'
import {bikeInch as inch,kdx as spec} from './models.js'
import {palette} from './tuning.js'
import {mat,group,mesh,box,disc,ring,bake,tube,texture,rcAntenna,lensGlass} from './vehicle.js'
import {curve,within,facet,sheet,rope,decal,smooth,range} from './gymkhana.js'
const {PI,sin,cos,tan,abs,min,max,sqrt,hypot,asin,round}=Math
// 1987 Kawasaki KDX200, model C2. Drawn in inches from photos of a restored
// bike: y = 0 on the ground at ride height, z = 0 midway between the axles, the
// front wheel toward -z and the rider's left at -x.
const AXLE=28,FRONT=13.7,REAR=13.05,RAKE=.471
// The fork legs, and the steering axis just behind them. The axle leads the legs.
const legZ=y=>-26.7+(y-FRONT)*tan(RAKE)
const HEAD=[39,legZ(39)+1.9]
const PIVOT=[13.7,7.4]
const X=new T.Vector3(1,0,0)
let kit
function materials(){
 return kit??={
  frame:mat(0xa3a8ac,.55,.42),alloy:mat(0xb9bdc0,.82,.33),chrome:mat(0xd5d8da,.96,.13),steel:mat(0x8d9296,.85,.34),
  engine:mat(0x131315,.35,.36,{side:T.DoubleSide}),fins:mat(0x18181a,.3,.5),pipe:mat(0x1d1c1c,.42,.46,{side:T.DoubleSide}),black:mat(0x111113,.05,.52,{side:T.DoubleSide}),
  rubber:mat(0x18181a,0,.78),knob:mat(0x1b1b1c,0,.88),cable:mat(0x0d0d0f,0,.5),grip:mat(0x6f7374,0,.8),
  boot:mat(0x1717bd,.02,.42),vinyl:mat(0x0f2f86,.02,.44,{side:T.DoubleSide}),piping:mat(0x111d6c,0,.6),spring:mat(0x2430c0,.2,.35),
  gold:mat(0xb8a477,.8,.35),flap:mat(0xd9d5bf,0,.6,{side:T.DoubleSide}),gauge:mat(0x9aa3a5,.1,.5),white:mat(0xe9ebea,.05,.4),dark:mat(0x070708,0,.9,{side:T.DoubleSide}),
  red:new T.MeshPhysicalMaterial({color:0xb5101a,roughness:.14,clearcoat:1,clearcoatRoughness:.05,emissive:0x3a0205}),
  mirror:mat(0xf6f5ee,.8,.16,{side:T.DoubleSide,emissive:0xfff3d6,emissiveIntensity:.28}),
  // Stand-ins, swapped for each bike's own material.
  paint:mat(0xffffff,0,.4,{side:T.DoubleSide}),rim:mat(0xffffff),lamp:mat(0xff0000),
  // Knitted wire grille below the headlight.
  mesh:mat(0xffffff,.3,.6,{side:T.DoubleSide,transparent:true,alphaTest:.4,map:texture(256,128,(c,w,h)=>{
   c.strokeStyle='#3b3d3f';c.lineWidth=3.4
   for(let i=-16;i<34;i++){c.beginPath();c.moveTo(i*12,0);c.lineTo(i*12+h,h);c.moveTo(i*12,h);c.lineTo(i*12+h,0);c.stroke()}
  })})
 }
}
// Rounded polygon through its corners, for the edges of molded plastic.
const soft=(poly,r=.35,n=5)=>poly.flatMap((b,i)=>{
 const a=poly.at(i-1),c=poly[(i+1)%poly.length],q=b[2]??r
 const to=p=>{const d=hypot(p[0]-b[0],p[1]-b[1]),k=min(.48,q/d);return [b[0]+(p[0]-b[0])*k,b[1]+(p[1]-b[1])*k]}
 const u=to(a),v=to(c)
 return range(0,1,n).map(t=>[0,1].map(k=>(1-t)**2*u[k]+2*t*(1-t)*b[k]+t*t*v[k]))
})
const bounds=poly=>[0,1].flatMap(k=>[min(...poly.map(p=>p[k])),max(...poly.map(p=>p[k]))])
// A molded panel: a curved surface cut to an outline, with a rolled edge.
// place(a, b, sink) returns the point; sink moves it in behind the face.
function molded(p,m,outline,place,{roll=.5,step=.3,holes=[],thick=.35}={}){
 const edge=soft(outline),[a0,a1,b0,b1]=bounds(edge)
 const field=(a,b)=>min(within(edge,a,b),...holes.map(h=>-within(h,a,b)))
 const sink=(a,b)=>{const d=max(0,within(edge,a,b));return d<roll?thick*(1-sqrt(max(0,1-(1-d/roll)**2))):0}
 const n=q=>max(6,round(q/step))
 const g=facet((a,b)=>place(a,b,sink(a,b)),range(a0-.01,a1+.01,n(a1-a0)),range(b0-.01,b1+.01,n(b1-b0)),{keep:field})
 const o=mesh(p,g,m)
 // Vertex normals from the triangles, whichever side they face.
 g.computeVertexNormals()
 return o
}
// Round tube whose radius changes along the way: [x, y, z, radius].
function flute(p,m,points,sides=28,steps=points.length*9){
 const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'centripetal'),last=points.length-1
 const radius=curve(points.map((q,i)=>[i/last,q[3]])),frame=path.computeFrenetFrames(steps)
 const rows=range(0,1,steps).map((t,i)=>{
  const c=path.getPointAt(t),r=radius(path.getUtoTmapping(t))
  return range(0,2*PI,sides).map(a=>c.clone().addScaledVector(frame.normals[i],r*cos(a)).addScaledVector(frame.binormals[i],r*sin(a)).toArray())
 })
 return sheet(p,m,rows)
}
const bar=(p,m,r,...q)=>rope(p,m,r,q,12)
// Round part on an axis across the bike.
const across=(p,m,x,y,z,r,w,n=32)=>{const o=disc(p,m,x,y,z,r,w,n);o.rotation.set(0,0,PI/2);return o}
const bolt=(p,m,x,y,z,r=.3)=>{const s=Math.sign(x)||1;across(p,m,x,y,z,r,.28,6);across(p,m,x-s*.1,y,z,r*1.5,.12,16)}

// ---- Lettering, drawn as strokes on a grid with y up -----------------------------
const glyphs={
 K:[1.15,[[.2,0],[.2,1.42]],[[1.02,1.42],[.32,.66]],[[.5,.82],[1.06,0]]],
 a:[1.08,[[.14,.82],['q',.2,1.02,.52,1.02],['q',.9,1.02,.9,.7],[.9,0]],[[.9,.6],[.44,.6],['q',.14,.58,.14,.3],['q',.14,.02,.44,.02],['q',.78,.04,.9,.3]]],
 w:[1.46,[[.1,1.04],[.4,.06],[.74,.98],[1.08,.06],[1.38,1.04]]],
 s:[.96,[[.84,.84],['q',.72,1.02,.46,1.02],['q',.14,1,.16,.76],['q',.18,.58,.5,.54],['q',.84,.48,.84,.27],['q',.82,.02,.46,.02],['q',.16,.02,.1,.24]]],
 k:[1,[[.2,0],[.2,1.42]],[[.86,1.04],[.3,.5]],[[.46,.62],[.92,0]]],
 i:[.42,[[.2,0],[.2,1.04]],[[.2,1.2],[.2,1.42]]],
 u:[1.04,[[.18,1.04],[.18,.34],['q',.2,.02,.5,.02],['q',.84,.04,.84,.4]],[[.84,1.04],[.84,0]]],
 n:[1.04,[[.18,0],[.18,1.04]],[[.18,.62],['q',.2,1.02,.54,1.02],['q',.84,1,.84,.68],[.84,0]]],
 t:[.7,[[.3,1.36],[.3,.3],['q',.3,.03,.62,.05]],[[.04,.98],[.62,.98]]],
 r:[.7,[[.18,0],[.18,1.04]],[[.18,.58],['q',.22,1,.64,.98]]],
 '-':[.62,[[.08,.52],[.52,.52]]],
 2:[1.06,[[.12,1.02],[.12,1.2],['q',.14,1.4,.36,1.4],[.7,1.4],['q',.92,1.4,.92,1.18],[.92,.92],['q',.92,.76,.7,.74],[.34,.7],['q',.12,.66,.12,.44],[.12,.02],[.96,.02]]],
 0:[1.06,[[.12,.24],[.12,1.18],['q',.12,1.4,.34,1.4],[.7,1.4],['q',.92,1.4,.92,1.18],[.92,.24],['q',.92,.02,.7,.02],[.34,.02],['q',.12,.02,.12,.24],[.12,.6]]]
}
function script(c,text,x,y,w,size,strokes,lean=0){
 const total=[...text].reduce((n,k)=>n+glyphs[k][0],0),k=w/total
 for(const [color,weight] of strokes){
  c.strokeStyle=color;c.lineWidth=weight;c.lineCap='butt';c.lineJoin=weight>.36?'round':'miter'
  if(weight>.36)c.lineCap='square'
  let at=0
  for(const l of text){
   const [step,...lines]=glyphs[l]
   c.save();c.translate(x+at*k,y);c.transform(1,0,lean,1,0,0);c.scale(k,size)
   for(const line of lines){c.beginPath();line.forEach((q,i)=>q[0]==='q'?c.quadraticCurveTo(...q.slice(1)):i?c.lineTo(...q):c.moveTo(...q));c.stroke()}
   c.restore();at+=step
  }
 }
}
// The KDX logo on the seat: heavy slanted capitals split by a thin line.
function logo(c){
 const fill=(...polys)=>{c.fillStyle='#eef0f2';for(const q of polys){c.beginPath();q.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill('evenodd')}}
 c.save();c.transform(1,0,.13,1,0,0)
 fill([[0,0],[.86,0],[.86,1.02],[1.55,0],[2.62,0],[1.6,1.5],[2.6,3],[1.56,3],[.86,1.95],[.86,3],[0,3]])
 fill([[2.85,0],[4.7,0],[5.45,.62],[5.45,2.4],[4.72,3],[2.85,3]])
 fill([[5.5,0],[6.5,0],[7,.86],[7.55,0],[8.6,0],[7.56,1.52],[8.5,3],[7.5,3],[7.05,2.2],[6.55,3],[5.52,3],[6.5,1.5]])
 c.globalCompositeOperation='destination-out';c.fillStyle='#000'
 c.beginPath();c.moveTo(3.72,.72);c.lineTo(4.36,.72);c.lineTo(4.6,.94);c.lineTo(4.6,2.1);c.lineTo(4.36,2.3);c.lineTo(3.72,2.3);c.closePath();c.fill()
 c.fillRect(-.2,1.84,2.2,.1);c.fillRect(2.7,1.84,1.1,.1)
 c.restore()
}

// ---- Bodywork ----------------------------------------------------------------------
// Half sections run from the top centre round the side to the bottom centre, as
// fractions of the width and height of each station.
const sectionOf=points=>{const last=points.length-1,u=curve(points.map((q,i)=>[i/last,q[0]])),v=curve(points.map((q,i)=>[i/last,q[1]]));return t=>[u(t),v(t)]}
const tankTop=curve([[-13.6,41],[-12.8,42.2],[-11.4,42.9],[-8,43.3],[-4.4,43],[-3.4,42.6],[-2.6,41.6],[-.4,38],[.4,36.6],[2,33.4],[4,30.2],[6,28.4]])
const tankLow=curve([[-13.6,30.3],[-12.6,28.4],[-11,27.2],[-8,26.7],[0,26.8],[6,27.2]])
const tankWide=curve([[-13.6,5.2],[-12,6.9],[-9.5,8.1],[-6,8.35],[-2,7.4],[1.5,5.9],[6,5.1]])
const tankShape=sectionOf([[0,1],[.2,1.002],[.38,.985],[.44,.95],[.58,.77],[.72,.6],[.87,.45],[.97,.31],[1,.2],[.985,.115],[.93,.09],[.9,.05],[.78,.005],[.45,-.02],[0,-.02]])
const slant=(z,y)=>.36*(y-30)*min(1,max(0,(-4.2-z)/9.4))
function tankAt(z,t,e=1,lift=0){
 const [u,v]=tankShape(t),a=tankTop(z),b=tankLow(z),w=tankWide(z),y=b+(a-b)*v
 return [e*(u*w+lift*min(1,u*1.4)),y+lift*(u<.5?1:.35),z+slant(z,y)]
}
// The place on the tank's flank seen from the side at z and y.
function tankSide(z,y,e,lift){
 let t=.5,s=z
 for(let i=0;i<6;i++){
  let a=.12,b=.72
  for(let k=0;k<16;k++){t=(a+b)/2;const q=tankAt(s,t);q[1]>y?a=t:b=t}
  s+=z-tankAt(s,t)[2]
 }
 return tankAt(s,t,e,lift)
}
function tank(p,m){
 const ts=range(0,1,56),zs=[-13.6,-13.4,-13,...range(-12.4,6,40)]
 for(const e of [-1,1]){
  const rows=zs.map(z=>ts.map(t=>tankAt(z,t,e)))
  // Rounded nose behind the steering head.
  const nose=rows[0],mid=[0,35,-11.4]
  rows.unshift(...[.55,.86,.96].map((k,i)=>nose.map(q=>q.map((v,j)=>mid[j]+(v-mid[j])*k-(j===2?[.42,.3,.12][i]:0)))))
  sheet(p,m.paint,rows)
  // Mould line above the lower lip.
  rope(p,m.dark,.05,range(-12.8,3.4,40).map(z=>tankAt(z,.705,e,.01)),5)
  decal(p,(x,y)=>tankSide(e<0?-10.6+x*.94:-.45-x*.94,31.5+y-(e<0?x:10.8-x)*.06,e,.07),10.8,5.4,c=>{
   script(c,'Kawasaki',.4,2.3,10,1.18,[['#f3f4f6',.56],['#1f1f8c',.32]])
   script(c,'200',3.7,.5,3.5,.88,[['#f3f4f6',.66],['#5a2f86',.36]])
  },{px:60,n:24,k:12})
 }
 // Cap with its ribbed rim and the breather hose to the steering head.
 const cap=group(p,0,43.2,-6);cap.rotation.x=.06
 const flat=(m,y,r,h,n=36)=>mesh(cap,new T.CylinderGeometry(r,r*1.02,h,n),m,0,y,0)
 flat(m.black,.25,1.55,.5);flat(m.black,.75,1.72,.75);flat(m.black,1.2,1.4,.25)
 for(let i=0;i<28;i++){const a=i*PI/14;box(cap,m.black,1.74*cos(a),.75,1.74*sin(a),.16,.66,.16,.05).rotation.y=-a}
 tube(p,m.cable,.17,[[0,44.5,-6],[0,46,-6.5],[.4,46.2,-8],[.7,44.4,-9.6],[.6,42,-10.6]])
 // Air scoop that hangs from the tank on the left.
 molded(p,m.paint,[[-14.1,31.6],[-10.6,27.3],[-8.4,26.9],[-8.2,21.2],[-9.6,21],[-11.7,25.6],[-13.6,28.4]],(z,y,s)=>[-(6.5-.22*(z+11)**2*.12+.05*(y-26)-s),y,z],{step:.4,thick:.5})
 for(const [z,y] of [[-12.7,30.2],[-9.2,26.3]])bolt(p,m.steel,-6.75,y,z,.22)
}
const seatTop=curve([[-.8,37.6],[1,38],[4,37.4],[9,36.5],[14,36.4],[20,37.4],[25,38.6],[26.6,38.2]])
const seatLow=curve([[-.8,36.6],[1,34],[3,30.8],[5.2,28.2],[6.4,27.7],[12,28.6],[20,30.1],[23,31.4],[25.2,33.4],[26.6,35.2]])
const seatWide=curve([[-.8,3.7],[1,4.6],[4,5.6],[9,6],[16,5.9],[22,5.5],[26.6,4.8]])
const seatShape=sectionOf([[0,1],[.3,1.004],[.52,.99],[.68,.94],[.77,.85],[.82,.7],[.88,.45],[.95,.18],[1,.03],[.97,-.01],[.8,-.01],[0,.02]])
function seatAt(z,t,e=1,lift=0){
 const [u,v]=seatShape(t),a=seatTop(z),b=seatLow(z)
 return [e*(u*seatWide(z)+lift*(t>.3?1:0)),b+(a-b)*v+lift*(t<.45?1:0),z]
}
function seatSide(z,y,e,lift){let a=.3,b=.75,t=.5;for(let i=0;i<20;i++){t=(a+b)/2;seatAt(z,t)[1]>y?a=t:b=t}return seatAt(z,t,e,lift)}
function seat(p,m){
 const ts=range(0,1,52),zs=range(-.8,26.6,64)
 for(const e of [-1,1]){
  const rows=zs.map(z=>ts.map(t=>seatAt(z,t,e)))
  for(const [end,mid,push] of [[0,[0,37,0],-1],[1,[0,36,25],1]]){
   const edge=end?rows.at(-1):rows[0],more=[.96,.8,.4].map((k,i)=>edge.map(q=>q.map((v,j)=>mid[j]+(v-mid[j])*k+(j===2?push*[.18,.38,.5][i]:0))))
   end?rows.push(...more):rows.unshift(...more.reverse())
  }
  sheet(p,m.vinyl,rows)
  // Stitched seam where the top cover meets the sides, and the bottom welt.
  rope(p,m.piping,.09,zs.slice(1).map(z=>seatAt(z,.375,e,.02)),6);rope(p,m.piping,.12,zs.slice(3).map(z=>seatAt(z,.72,e,.02)),6)
  decal(p,(x,y)=>{const z=e<0?11.6+x:21.2-x;return seatSide(z,29.9+y+(z-11.6)*.14,e,.06)},9.6,3.6,c=>{c.translate(.35,.3);logo(c)},{px:64,n:22,k:12})
 }
 // Blue tool bag on the rear fender.
 const bag=group(p,0,38.1,30.5);bag.rotation.x=-.03
 const shell=(y0,y1,grow)=>{
  const outline=t=>{const c=cos(t),s=sin(t),k=(abs(c)**5+abs(s)**5)**-.2;return [c*k,s*k]}
  const rows=[[y0,.9],[y0+.12,.98],[y0+.35,1],[y1-.55,1],[y1-.16,.97],[y1,.88],[y1+.12,.5],[y1+.15,.02]].map(([y,k])=>range(0,2*PI,64).map(t=>{const [a,b]=outline(t);return [a*(4.35+grow)*k,y+.12*cos(a*1.4),b*(4.2+grow)*k]}))
  sheet(bag,m.vinyl,rows)
 }
 shell(-2.5,2.2,0);shell(.7,2.36,.09)
 rope(bag,m.piping,.1,range(0,2*PI,64).map(t=>{const c=cos(t),s=sin(t),k=(abs(c)**5+abs(s)**5)**-.2;return [c*k*4.48,.66,s*k*4.34]}),6)
 for(const x of [-2.4,2.4]){box(bag,m.vinyl,x,-.4,4.36,.95,3.4,.14,.05);box(bag,m.chrome,x,-1,4.46,1.1,.5,.12,.04)}
}
const SIDE=[[2.6,26.9,.3],[6,28.5],[21.4,31.2],[23.8,31.1,1],[26.2,29,1.6],[27.1,24.6,2],[25.9,21.2,1.6],[18.2,19.7,1.2],[15.4,21.6,1.6],[11.6,24.1,2],[2.8,26,.2]]
const COVER=[[-1.4,26.4],[4.2,26.5],[12.2,23.6,.5],[9.2,17.5,.6],[1.3,16.3,.6]]
function sides(p,m){
 for(const e of [-1,1]){
  // Bulges over the airbox, then tucks in toward the tail.
  const x=(z,y)=>5.5+1.5*smooth(2,14,z)-.9*smooth(20,28,z)+.45*sin((y-20)*.3)-.02*max(0,24-y)**2
  molded(p,m.paint,SIDE,(z,y,s)=>[e*(x(z,y)-s),y,z],{thick:.6,roll:.7})
  // Joint between the front and rear parts of the panel.
  rope(p,m.dark,.05,range(0,1,8).map(t=>{const z=14.2+1.6*t,y=22.7+7*t;return [e*(x(z,y)+.02),y,z]}),5)
  for(const [z,y] of [[8,27],[12.6,25],[21,30.2],[21.6,24.6]])across(p,m.black,e*(x(z,y)+.02),y,z,.34,.16,18)
 }
 molded(p,m.black,COVER,(z,y,s)=>[-(5.5-s+.04*(z-1)),y,z],{thick:.5})
 for(const [z,y] of [[-.4,25.4],[10.9,23.1],[8.6,18.4],[2,17.4]])bolt(p,m.chrome,-5.7-.04*z,y,z,.2)
 // Airbox and electrics fill the middle, dark behind the panels.
 box(p,m.dark,0,25,11,8.6,6.6,12,1);box(p,m.dark,0,29,16,8,4,16,.8);box(p,m.dark,-1.6,21,5,6.4,8,6,.8)
}
const fenderTop=curve([[23,34.9],[27,35.3],[31,35.7],[34.4,35.7],[36,34.9],[38,32.9],[39.8,31.1],[41.6,30.1],[44.6,29.2]])
const fenderWide=curve([[23,4.9],[28,5],[33,4.9],[37,4.6],[41,4.5],[43.6,4.2],[44.6,3.4]])
const fenderDrop=curve([[23,2.6],[26,3.4],[29,4.4],[31,4.2],[34,3.4],[37,2.4],[41,1.3],[44.6,.7]])
function tail(p,m){
 const at=(z,u)=>{
  const a=abs(u),w=fenderWide(z),d=fenderDrop(z),k=smooth(.55,1,a)
  return [Math.sign(u)*w*(a<.72?a/.72*.93:.93+.07*sin((a-.72)/.28*PI/2)),fenderTop(z)-.25*(a/.72)**2*min(1,a/.72)-(a>.66?d*((a-.66)/.34)**1.35:0)-.02*k,z]
 }
 const us=range(-1,1,44),zs=range(23,44.6,52)
 sheet(p,m.paint,zs.map(z=>us.map(u=>at(z,u))))
 rope(p,m.paint,.13,[...zs.map(z=>at(z,-1)),...us.map(u=>at(44.6,u)),...zs.slice().reverse().map(z=>at(z,1))],7)
 // Tail lamp down the slope of the fender.
 const lamp=group(p,0,34.25,37.6);lamp.rotation.x=.8
 box(lamp,m.black,0,.05,.1,5,.5,5.4,.2);box(lamp,m.red,0,.95,.1,4.5,1.6,4.9,.55);box(lamp,m.lamp,0,1.3,.1,2.2,.98,2.6,.3)
 for(let i=-4;i<=4;i++)box(lamp,m.red,0,1.76,.1+i*.45,3.9,.05,.1,.02)
}
// Front fender, sprung with the bars.
const mudTop=curve([[-45.4,24.9],[-43,28],[-40,31.2],[-36,34.4],[-31,36.6],[-26,37.1],[-21,36.1],[-17,34.3],[-13.6,31.8]])
const mudWide=curve([[-45.4,3],[-44.6,3.7],[-42,4.1],[-36,4.7],[-30,4.9],[-25,4.6],[-21,3.2],[-17,2.9],[-13.6,2.6]])
function mudguard(p,m){
 const slope=z=>{const d=(mudTop(z+.1)-mudTop(z-.1))/.2,l=hypot(1,d);return [1/l,-d/l]}
 const at=(z,u)=>{
  const a=abs(u),w=mudWide(z),[ny,nz]=slope(z),rib=.42*(1-smooth(.3,.46,a))*smooth(-45,-40,z)*smooth(-18,-24,z)
  const down=.35*a*a+(a>.8?1.35*((a-.8)/.2)**1.5*smooth(-45.4,-41,z):0)-rib
  return [Math.sign(u)*w*(a<.8?a*1.2:.96+.04*sin((a-.8)/.2*PI/2)),mudTop(z)-down*ny,z-down*nz]
 }
 const us=range(-1,1,56),zs=range(-45.4,-13.6,72)
 sheet(p,m.paint,zs.map(z=>us.map(u=>at(z,u))))
 rope(p,m.paint,.12,[...zs.slice().reverse().map(z=>at(z,-1)),...us.map(u=>at(-45.4,u)),...zs.map(z=>at(z,1))],7)
 for(const x of [-1.5,1.5])for(const z of [-19.6,-17.4])mesh(p,new T.CylinderGeometry(.34,.34,.3,6),m.steel,x,mudTop(z)+.1,z)
}
// Headlight shell: visor, lamp, and the grille opening in its chin.
const maskZ=curve([[36.4,-19.4],[38,-19.9],[40.4,-20.6],[42,-22],[42.8,-22.6],[46.6,-22.3],[47.6,-21.3],[49.4,-18.5],[51.6,-15],[53,-12.7]])
const maskWide=curve([[36.4,3.5],[37,4.1],[39,4.3],[41,4.6],[43,5],[46,5.3],[48.4,5.8],[50.4,6.1],[52,5.9],[52.7,5.3],[53,4.5]])
const maskDeep=curve([[36.4,3],[40,4.4],[43,7],[46,7.6],[49,6],[51.5,3.8],[53,2.2]])
const LENS=[[-3.15,42.7],[3.15,42.7],[3.35,46.7],[-3.35,46.7]],GRILLE=[[-2.75,38.3],[2.75,38.3],[2.95,41.2],[-2.95,41.2]]
function maskAt(u,y,lift=0){
 const a=abs(u),w=maskWide(y),t=max(0,(a-.62)/.38),face=.74*a/.62
 const x=t?.74+.26*sin(t*PI/2):face
 return [Math.sign(u)*(x*w+lift*t),y+lift*.2,maskZ(y)+.5*min(1,a/.62)**3+maskDeep(y)*t**1.9-lift*(1-t)]
}
function mask(p,m){
 const flat=(x,y)=>x/(maskWide(y)*.74)*.62
 const lens=soft(LENS,.5),grille=soft(GRILLE,.45)
 const place=(u,y)=>maskAt(u,y)
 const field=(u,y,[x,,z])=>{
  if(abs(u)>.7)return 1
  return min(-within(lens,x,y),-within(grille,x,y))
 }
 const g=facet(place,range(-1,1,120),range(36.4,53,96),{keep:field});g.computeVertexNormals();mesh(p,g,m.paint)
 const loop=(l,k=0)=>[...l,l[0]].map(([x,y])=>maskAt(flat(x,y),y,k))
 for(const [l,depth] of [[lens,1.1],[grille,.8]]){sheet(p,m.paint,[0,depth].map(d=>loop(l).map(([x,y,z])=>[x*(1-d*.03),y,z+d])));rope(p,m.paint,.1,loop(l),6)}
 rope(p,m.paint,.12,[...range(36.4,53,40).map(y=>maskAt(-1,y)),...range(-1,1,40).map(u=>maskAt(u,53)),...range(53,36.4,40).map(y=>maskAt(1,y))],7)
 // Reflector, bulb and fluted glass.
 const back=mesh(p,new T.SphereGeometry(5.4,32,16,0,2*PI,0,.72),m.mirror,0,44.7,-24.8);back.rotation.x=PI/2;back.scale.z=.7
 box(p,m.mirror,0,44.7,-20.6,6.5,4.1,.1);mesh(p,new T.SphereGeometry(.42,16,12),lensGlass,0,44.7,-21.2)
 const glass=sheet(p,lensGlass,range(42.7,46.7,6).map(y=>range(-3.2,3.2,14).map(x=>[x,y,maskZ(y)+.35-.25*(1-(x/3.2)**2)])));glass.castShadow=false
 for(let i=-6;i<=6;i++)box(p,lensGlass,i*.46,43.6,-22.35,.06,1.6,.08).castShadow=false
 const net=sheet(p,m.mesh,range(38.2,41.3,2).map(y=>range(-2.95,2.95,4).map(x=>[x,y,maskZ(y)+.7])));net.castShadow=false
 for(const x of [-2,2])for(const [y,big] of [[37.4,1]]){const o=disc(p,m.white,x*.9,y,maskZ(y)-.12,.42*big,.3,20);o.rotation.x=PI/2-.15;const q=disc(p,m.steel,x*.9,y,maskZ(y)-.3,.17,.12,6);q.rotation.x=PI/2}
 for(const [x,y] of [[-.9,48.4],[.9,48.4],[-1.3,51.3],[1.3,51.3],[3.7,40.8],[-3.7,40.8]]){const [a,b,c]=maskAt(flat(x,y),y,.04);mesh(p,new T.SphereGeometry(.17,12,8),m.steel,a,b,c)}
 // Dark back of the lamp, and the odometer behind the visor.
 mesh(p,new T.CylinderGeometry(2.9,2.1,4.2,24),m.black,0,44.6,-18).rotation.x=PI/2
 const dial=group(p,0,48.3,-14.4);dial.rotation.x=-.85
 box(dial,m.black,0,0,.1,4.6,2.1,3.7,.3)
 const face=mesh(dial,new T.PlaneGeometry(4.1,3.2),mat(0xffffff,.05,.45,{map:texture(512,400,(c,w,h)=>{
  c.fillStyle='#8f9a9c';c.fillRect(0,0,w,h);c.strokeStyle='#c5cccd';c.lineWidth=8;c.strokeRect(10,10,w-20,h-20)
  c.fillStyle='#101214';for(let i=0;i<4;i++)c.fillRect(56+i*62,54,46,60)
  c.fillStyle='#e6e8e6';for(let i=0;i<4;i++){c.fillRect(74+i*62,68,8,32)}
  c.fillStyle='#16191b';c.fillRect(56,150,250,54);c.fillStyle='#e6e8e6';for(let i=0;i<5;i++)c.fillRect(76+i*48,160,8,34)
  c.fillStyle='#2d3436';c.font='700 34px sans-serif';c.fillText('TRIP',330,100);c.fillText('ODO',330,190)
  c.fillStyle='#4b5557';for(let i=0;i<4;i++)c.fillRect(56,250+i*30,i%2?260:380,8)
 })}),0,1.1,.1);face.rotation.x=-PI/2;box(dial,m.black,2.5,.3,1,.6,.6,.6,.15)
}

// ---- Fork, bars and controls -----------------------------------------------------------
const LEG=3.95
const onLeg=(e,y,out=0)=>[e*(LEG+out),y,legZ(y)]
function along(p,m,e,y0,y1,r0,r1=r0,n=28,out=0){
 const a=new T.Vector3(...onLeg(e,y0,out)),b=new T.Vector3(...onLeg(e,y1,out)),o=mesh(p,new T.CylinderGeometry(r1,r0,a.distanceTo(b),n),m)
 o.position.copy(a.add(b).multiplyScalar(.5));o.rotation.x=RAKE;return o
}
function upper(p,m){
 for(const e of [-1,1]){
  along(p,m.chrome,e,31,43.4,.85);along(p,m.alloy,e,43.2,44.1,.95,.8);along(p,m.black,e,44.1,44.4,.42)
  along(p,m.alloy,e,31.7,33.2,1.3);along(p,m.alloy,e,41.5,42.8,1.28)
  for(const y of [32,33.1,41.8])for(const z of [1.2]){const [x,,c]=onLeg(e,y);bolt(p,m.steel,x+e*.6,y+.55,c+z,.24)}
 }
 // Triple clamps and the stem.
 for(const [y,d] of [[32.5,1.3],[42.1,1.2]]){
  const o=group(p,0,y,legZ(y)+1.15);o.rotation.x=RAKE
  box(o,m.alloy,0,0,0,7.4,d,2.5,.35);box(o,m.alloy,0,0,1,3.2,d,2.4,.5)
  if(y>40)disc(o,m.chrome,0,d/2+.2,.8,.75,.5,6).rotation.x=0
 }
 // Bars: black, swept back, on two clamps, with a crossbar.
 const middle=[0,45.3,legZ(44)+.7],z=middle[2]
 for(const x of [-1.6,1.6]){box(p,m.alloy,x,44.4,z+.1,1.3,2.3,1.7,.3);box(p,m.alloy,x,45.7,z,1.3,.8,1.7,.25);for(const d of [-.55,.55])mesh(p,new T.CylinderGeometry(.18,.18,.4,8),m.steel,x,46.2,z+d)}
 const path=[[-15.8,48.4,z+4.4],[-9.4,48,z+2.1],[-7.6,47.6,z+1.5],[-4.4,45.7,z+.1],[-2.6,45.3,z],[2.6,45.3,z],[4.4,45.7,z+.1],[7.6,47.6,z+1.5],[9.4,48,z+2.1],[15.8,48.4,z+4.4]]
 tube(p,m.black,.44,path);bar(p,m.black,.3,[-6.4,47,z+.9],[6.4,47,z+.9])
 for(const e of [-1,1]){
  const at=x=>{const t=(x-9.4)/6.4;return [e*x,48+.4*t,z+2.1+2.3*t]},dir=new T.Vector3(e*6.4,.4,2.3).normalize(),turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir)
  const on=(material,x,r,l,n=24)=>{const o=mesh(p,new T.CylinderGeometry(r,r,l,n),material,...at(x));o.quaternion.copy(turn);return o}
  on(m.grip,13.5,.66,4.6);on(m.grip,11.3,1.12,.3);on(m.grip,15.8,.78,.3);for(let i=0;i<13;i++)on(m.grip,11.8+i*.3,.7,.1,20)
  // Perch, lever and handguard.
  on(m.black,9.7,.78,1.3);if(e>0){on(m.black,10.7,.95,1);box(p,m.black,e*8.9,49.1,z+1.2,2.5,1.5,1.7,.25);box(p,m.black,e*8.9,49.95,z+1.2,2.6,.25,1.8,.1)}else on(m.black,10.6,.82,.9)
  tube(p,m.alloy,.24,[[e*9.6,47.9,z+.8],[e*11,47.8,z+.3],[e*13.4,47.7,z+1],[e*16,47.8,z+2.1]]);mesh(p,new T.SphereGeometry(.38,12,10),m.alloy,e*16,47.8,z+2.1)
  const front=(x,y)=>{const d=x-13.4;return z-1.3+.055*d*d*(d>0?1.6:.7)+.03*(y-47)**2+.36*max(0,10.6-x)}
  const guard=[[8,48.9,.4],[10.2,49.1,.6],[12,50.6,1.2],[16.6,50.4,1.6],[18.2,48,1.6],[17.6,44.3,1.5],[13.8,43.1,1.5],[11.6,45.7,1.5],[10,47.6,.8],[8,47.6,.4]]
  molded(p,m.paint,guard,(x,y,s)=>[e*x,y,front(x,y)+s],{step:.24,thick:.45,roll:.6})
  const screw=disc(p,m.steel,e*9.2,48.2,front(9.2,48.2)-.05,.3,.24,12);screw.rotation.x=PI/2;tube(p,m.steel,.22,[[e*9.2,48.2,front(9.2,48.2)],[e*9.4,48,z+1.8]])
 }
 // Cables: throttle, clutch, front brake hose, speedometer.
 tube(p,m.cable,.19,[[10.2,49,z+2],[8,51,z+.6],[4,50.6,z-2.4],[1.6,46.6,z-3.4],[1.2,41,z-.6],[1.5,37,z+3.6]])
 tube(p,m.cable,.19,[[-9.6,47.9,z+.6],[-7.4,49.6,z-1.6],[-3.6,48.6,z-3.4],[-1.8,44,z-3],[-1.6,38,z+1.6]])
 tube(p,m.cable,.2,[[8.9,48.6,z+.2],[7.4,47.4,z-1.8],[3,45.4,z-3],[-2.6,42,z-3.6],[-4.6,37,legZ(37)-1.7],[-5.2,33,legZ(33)-1.4]])
 box(p,m.black,-10.4,49,z+2.6,1.3,1.1,1.2,.2);mesh(p,new T.CylinderGeometry(.24,.24,.3,12),m.red,-10.4,49.7,z+2.6)
}
function boot(m,p){
 // Pleated gaiter: local y runs down from the clamp, one unit long.
 const n=21,profile=[[.9,0],[1.42,0],[1.5,-.02]]
 for(let i=0;i<n;i++){const y=-.03-i*.93/n;profile.push([1.2,y-.01],[1.53,y-.026])}
 profile.push([1.46,-.965],[1.5,-.975],[1.5,-1],[.9,-1])
 return mesh(p,new T.LatheGeometry(profile.reverse().map(q=>new T.Vector2(...q)),30),m.boot)
}
function lower(p,m){
 for(const e of [-1,1]){
  along(p,m.alloy,e,19.2,20,1.4);along(p,m.alloy,e,12.4,19.4,1.12,1.24);along(p,m.alloy,e,10.7,12.5,.95,1.12);along(p,m.steel,e,10.4,10.8,.55)
  along(p,m.chrome,e,18,32,.85)
  // Leading axle lug.
  const [x,y,z]=onLeg(e,FRONT);box(p,m.alloy,x,y,z-.75,1.7,2.4,2.4,.5);across(p,m.steel,x+e*.95,y,-AXLE,.62,.5,6)
 }
 across(p,m.steel,0,FRONT,-AXLE,.4,8.4,16)
 // Caliper behind the left leg, its hose, and the speedometer drive on the right.
 const c=group(p,-2.75,FRONT+1.6,-AXLE+4.5);c.rotation.x=-.4
 box(c,m.black,0,0,0,1.9,3.3,1.9,.4);box(c,m.alloy,-.95,0,0,.5,2.7,1.5,.2);across(c,m.steel,-1.2,.6,0,.5,.4,20);across(c,m.steel,-1.2,-.7,0,.5,.4,20)
 box(p,m.alloy,-3.3,FRONT+1,-AXLE+3,.4,1.6,3.6,.15)
 tube(p,m.cable,.2,[[-3,FRONT+3.2,-AXLE+4.7],[-3.2,18,legZ(18)+1.8],[-5.2,21,legZ(21)+.6]])
 across(p,m.alloy,2.45,FRONT,-AXLE,1.5,.9,28);tube(p,m.cable,.17,[[2.7,FRONT+1.2,-AXLE+1],[3,17,-AXLE+3.4],[5.3,21,legZ(21)+.9]])
}

// ---- Wheels ------------------------------------------------------------------------------
// Drawn on an axis along x. Knobs stand on a round carcass.
function wheel(m,{radius,rim,half,count,front}){
 const w=new T.Group(),lathe=(material,points,n=72)=>{const o=mesh(w,new T.LatheGeometry(points.map(([r,x])=>new T.Vector2(r,x)),n),material);o.rotation.z=-PI/2;return o}
 const tall=radius-.55-rim,carcass=range(-1,1,18).map(t=>{const a=t*2.05;return [rim+tall-(1-cos(a))*tall*.62,half*.93*sin(a)*(abs(a)>PI/2?.93+.07*sin(abs(a)):1)]})
 lathe(m.rubber,[[rim-.1,-half*.62],...carcass,[rim-.1,half*.62]])
 for(const s of [-1,1])for(const r of [.35,.75]){const o=ring(w,m.rubber,0,0,0,rim+r,.06,72);o.rotation.y=PI/2;o.position.x=s*(half*.86+.02)}
 // Tapered block: base on the carcass, facing outward along angle a.
 const block=(x,a,l,b,h)=>{
  const g=new T.CylinderGeometry(.82*Math.SQRT1_2,Math.SQRT1_2,1,4,1);g.rotateY(PI/4);const o=new T.Mesh(g,m.knob);o.castShadow=o.receiveShadow=true;o.scale.set(b,h,l);return o
 }
 for(let i=0;i<count;i++){
  const turn=group(w);turn.rotation.x=i*2*PI/count
  const put=(lean,l,b,h,shift=0)=>{
   const y=rim+tall-(1-cos(lean))*tall*.62,x=half*.93*sin(lean),o=block(0,0,l,b,h)
   const at=group(turn);at.rotation.x=shift*2*PI/count;o.position.set(x+sin(lean)*h*.38,y+cos(lean)*h*.38,0);o.rotation.z=-lean;at.add(o)
  }
  const pitch=2*PI*radius/count
  if(front){put(i%2?-.2:.2,pitch*.52,.78,.85);put(i%2?.62:-.62,pitch*.5,.7,.82);for(const s of [-1,1])put(s*1.05,pitch*.55,.62,.72,.5)}
  else{
   if(i%2)for(const s of [-1,1])put(s*.24,pitch*.5,.92,.95);else{put(0,pitch*.5,1.1,.95);for(const s of [-1,1])put(s*.6,pitch*.52,.8,.92)}
   for(const s of [-1,1])put(s*1.02,pitch*.56,.8,.85,i%2?0:.02)
  }
 }
 // Polished rim, hub, crossed spokes and their nipples.
 const wide=half*.62
 lathe(m.rim,[[rim-.15,-wide],[rim+.25,-wide-.12],[rim+.3,-wide+.1],[rim-.35,-wide+.3],[rim-.75,-wide*.45],[rim-.85,0],[rim-.75,wide*.45],[rim-.35,wide-.3],[rim+.3,wide-.1],[rim+.25,wide+.12],[rim-.15,wide],[rim-.6,wide*.5],[rim-.62,0],[rim-.6,-wide*.5],[rim-.15,-wide]],90)
 const flange=front?1.5:2.7,hx=front?1.35:1.75
 lathe(m.alloy,front?[[.5,-2.2],[1,-2.2],[1.05,-1.7],[flange+.3,-1.55],[flange+.3,-1.25],[1.05,-1],[.95,0],[1.05,1],[flange+.3,1.25],[flange+.3,1.55],[1.05,1.75],[1,2.1],[.5,2.1]]
  :[[.5,-2.3],[1.4,-2.3],[1.6,-1.9],[flange+.3,-1.8],[flange+.3,-1.5],[2.5,-1.3],[2.5,1.2],[flange+.3,1.5],[flange+.3,2],[2.6,2.2],[.6,2.4]],48)
 const from=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0),n=front?36:32
 for(let i=0;i<n;i++){
  const s=i%2?1:-1,a=i*2*PI/n,b=a+(i%4<2?1:-1)*(front?.95:.72)
  from.set(s*hx,(flange+.1)*cos(b),(flange+.1)*sin(b));to.set(s*.22,(rim-.75)*cos(a),(rim-.75)*sin(a))
  const l=from.distanceTo(to),o=mesh(w,new T.CylinderGeometry(.062,.062,l,5),m.chrome);o.quaternion.setFromUnitVectors(up,to.clone().sub(from).normalize());o.position.copy(from).add(to).multiplyScalar(.5)
  const q=mesh(w,new T.CylinderGeometry(.11,.11,.7,6),m.chrome);q.quaternion.copy(o.quaternion);q.position.copy(to)
 }
 const plate=(x,thick,outer,inner,teeth,holes,material)=>{
  const s=new T.Shape(),steps=teeth?teeth*4:96
  for(let i=0;i<steps;i++){const a=i*2*PI/steps,r=outer+(teeth?[-.24,.02,.1,.02][i%4]:0);i?s.lineTo(r*cos(a),r*sin(a)):s.moveTo(r*cos(a),r*sin(a))}
  s.closePath()
  const cut=(cx,cy,r)=>{const h=new T.Path();h.absarc(cx,cy,r,0,2*PI,true);s.holes.push(h)}
  cut(0,0,inner);for(const [q,a,r] of holes)cut(q*cos(a),q*sin(a),r)
  const o=mesh(w,new T.ExtrudeGeometry(s,{depth:thick,bevelEnabled:false,curveSegments:10}),material);o.rotation.y=PI/2;o.position.x=x
 }
 if(front){
  // 220 mm drilled disc on the left.
  plate(-2.75,.16,4.33,2.5,0,range(0,29,29).flatMap(i=>[[i%3===0?3.95:i%3===1?3.45:2.95,i*PI/15,.17]]),m.steel)
  for(let i=0;i<6;i++){const a=i*PI/3,q=group(w);q.rotation.x=a;box(q,m.alloy,-2.55,2.1,0,.3,1.6,.7,.1);across(q,m.steel,-2.9,2.75,0,.2,.25,6)}
 }else{
  // 48 teeth on the left, drum brake plate on the right.
  plate(-2.75,.26,4.85,2.35,48,[...range(0,11,11).map(i=>[4,i*PI/6,.33]),...range(0,5,5).map(i=>[3.1,i*PI/3+.26,.3])],m.alloy)
  for(let i=0;i<6;i++){const a=i*PI/3;across(w,m.steel,-2.95,2.75*cos(a),2.75*sin(a),.24,.3,6)}
 }
 return bake(w)
}

// ---- Rear end --------------------------------------------------------------------------------
const AX=[REAR,AXLE]
function swingarm(p,m){
 const [py,pz]=PIVOT
 for(const e of [-1,1]){
  // Boxed alloy arm, deepest ahead of the wheel.
  const outline=[[pz-1,py+1.1,.6],[pz+7,py+1.35,2],[AXLE-2.5,REAR+1.15,.6],[AXLE+2.1,REAR+1,.7],[AXLE+2.1,REAR-1,.7],[AXLE-3,REAR-1.2,.8],[pz+6,py-1.2,2],[pz-1,py-1,.6]]
  const shape=new T.Shape(soft(outline).map(([z,y])=>new T.Vector2(-z,y)))
  const g=new T.ExtrudeGeometry(shape,{depth:1.25,bevelThickness:.14,bevelSize:.14,bevelSegments:2,curveSegments:8});g.translate(0,0,-.62);g.rotateY(PI/2)
  mesh(p,g,m.alloy,e*4.55,0,0)
  across(p,m.alloy,e*4.5,py,pz,1.45,1.9,28);across(p,m.steel,e*5.55,py,pz,.65,.4,6)
  // Snail adjuster, axle and nut.
  box(p,m.steel,e*5.35,REAR,AXLE,.24,1.5,3.4,.2);across(p,m.steel,e*5.6,REAR,AXLE,.75,.5,6);across(p,m.chrome,e*5.9,REAR,AXLE,.4,.5,14)
  decal(p,(x,y)=>[e*5.36,13-.62+y,e<0?11.6+x:22-x],10.4,1.9,c=>script(c,'uni-trak',.3,.28,9.7,.98,[['#2b2ba0',.74],['#f6f7f8',.36]],.12),{px:80,n:2,k:2})
 }
 across(p,m.steel,0,REAR,AXLE,.42,10.6,16);across(p,m.alloy,0,py,pz,.95,8.4,24)
 box(p,m.alloy,0,13.5,11.6,8,2,1.8,.4)
 // Guard over the front of the tire.
 sheet(p,m.frame,[[14.2,14.2],[17.4,14.6],[20.2,16],[21.6,17.4]].map(([y,z])=>range(-2.9,2.9,8).map(x=>[x,y,z-.03*x*x])))
 // Chain, guide, brake arm and the drum's backing plate.
 const spin=[],R=4.72,r=1.45,front=[py-.1,pz-2.6]
 const top=[[front[0]+r,front[1]],[REAR+R,AXLE]],low=[[REAR-R,AXLE],[front[0]-r,front[1]]]
 spin.push(...range(0,1,38).map(t=>[top[0][0]+(top[1][0]-top[0][0])*t-.35*sin(PI*t),top[0][1]+(top[1][1]-top[0][1])*t]))
 spin.push(...range(.05,PI-.05,22).map(a=>[REAR+R*cos(a),AXLE+R*sin(a)]))
 spin.push(...range(0,1,38).map(t=>[low[0][0]+(low[1][0]-low[0][0])*t-.3*sin(PI*t),low[0][1]+(low[1][1]-low[0][1])*t]))
 spin.push(...range(.1,PI-.1,8).map(a=>[front[0]-r*cos(a),front[1]-r*sin(a)]))
 // Even links along the loop.
 let gap=0
 for(let i=1;i<spin.length;i++){
  const [y0,z0]=spin[i-1],[y1,z1]=spin[i],l=hypot(y1-y0,z1-z0);let at=.625-gap
  while(at<=l){
   const k=at/l,o=group(p,-2.62,y0+(y1-y0)*k,z0+(z1-z0)*k);o.rotation.x=-Math.atan2(y1-y0,z1-z0)
   box(o,m.steel,-.24,0,0,.09,.46,.7,.0);box(o,m.steel,.24,0,0,.09,.46,.7,.0);across(o,m.engine,0,0,.3,.2,.5,8);at+=.625
  }
  gap=(gap+l)%.625
 }
 box(p,m.black,-2.9,10.6,17,1.1,2.6,2.6,.3);box(p,m.black,-2.7,15.7,13.6,1.2,.5,7,.2)
 across(p,m.alloy,2.5,REAR,AXLE,2.75,.7,40);across(p,m.alloy,2.95,REAR,AXLE,1.4,.5,24);bar(p,m.steel,.24,[3.2,REAR-2.2,AXLE-1],[3.8,11.2,15],[4.6,10.6,6]);box(p,m.steel,3.2,REAR-1.5,AXLE-.8,.35,2.4,.8,.12)
}
// ---- Frame, engine and exhaust ------------------------------------------------------------------
function chassis(p,m){
 const s=m.frame,down=y=>-6.9-(y-9.5)*.155
 // Steering head, backbone, boxed down tube and its gussets.
 const head=group(p,0,37.4,HEAD[1]-(39-37.4)*tan(RAKE));head.rotation.x=RAKE;mesh(head,new T.CylinderGeometry(1.35,1.35,7.4,24),s);for(const y of [-3.8,3.8])mesh(head,new T.CylinderGeometry(1.6,1.6,.5,24),m.steel,0,y,0)
 bar(p,s,1.05,[0,38.4,-11],[0,30,3],[0,28,7])
 const post=group(p,0,22.5,down(22.5));post.rotation.x=-Math.atan(.155);box(post,s,0,0,0,1.7,26,2,.4)
 for(const e of [-1,1]){
  const plate=new T.Shape([[-8,33],[-9.6,36],[-12.6,34],[-10.6,24],[-8.8,24]].map(([z,y])=>new T.Vector2(-z,y)));for(const [z,y,r] of [[-10.6,32.6,.6],[-10.2,29.6,.5],[-9.9,26.8,.42]]){const h=new T.Path();h.absarc(-z,y,r,0,2*PI,true);plate.holes.push(h)}
  const g=new T.ExtrudeGeometry(plate,{depth:.16,bevelEnabled:false});g.rotateY(PI/2);mesh(p,g,s,e*1.05-.08,0,0)
  // Cradle, pivot casting, seat rail and the subframe behind the panels.
  tube(p,s,.58,[[e*.9,10.6,-7.2],[e*2.6,9.3,-5.2],[e*3.6,8.8,-1],[e*4,9,3],[e*4.5,10.6,5.8],[e*4.8,13.6,7.3]])
  bar(p,s,.8,[e*4.9,10.8,5.9],[e*5,13.7,7.4],[e*4.9,19,10],[e*4.6,23.8,12.4],[e*4.3,30,14.4])
  bar(p,s,.55,[e*2.4,29.6,3],[e*4,30.2,10],[e*4.6,31.4,20],[e*4.9,32.4,27]);bar(p,s,.5,[e*4.6,23.6,12.4],[e*4.9,28.6,21],[e*4.7,31,26])
  bar(p,s,.42,[e*5.5,30.8,22.8],[e*5.45,32.6,31.8],[e*5.5,32.7,23]);across(p,m.steel,e*5.6,32.4,31.2,.42,.5,12)
  across(p,m.steel,e*5.8,13.7,7.4,.95,.5,28);across(p,m.steel,e*5.6,23.2,12,.6,.4,6)
  // Folding footpeg with its teeth.
  const peg=group(p,e*5.3,9.7,5.6);peg.rotation.z=e*.05;box(peg,m.alloy,e*.5,0,0,1.6,1.5,1.4,.3)
  for(const d of [-.65,.65])box(peg,m.alloy,e*3.1,.1,d,4,.75,.22,.05);for(let i=0;i<6;i++){box(peg,m.alloy,e*(1.4+i*.7),.25,0,.2,.6,1.4,.04);for(const d of [-.65,.65])box(peg,m.alloy,e*(1.4+i*.7),.62,d,.22,.35,.22)}
 }
 for(const y of [31,33])bar(p,s,.45,[-4.7,y,y>32?27:15],[4.7,y,y>32?27:15])
 // Uni-Trak: rocker on top, two links up from the arm, coil-over with reservoir.
 box(p,m.alloy,0,24.6,14,5.4,1.5,4.8,.4)
 for(const e of [-1,1])bar(p,m.alloy,.5,[e*3.3,14.4,13.6],[e*3.3,24.6,15.4])
 const from=new T.Vector3(.6,13,7.6),to=new T.Vector3(.6,24.4,12.4),l=from.distanceTo(to),shock=group(p,...from);shock.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.clone().sub(from).normalize())
 mesh(shock,new T.CylinderGeometry(.5,.5,l,16),m.chrome,0,l/2,0);mesh(shock,new T.CylinderGeometry(1.05,1.05,l*.45,24),m.black,0,l*.74,0)
 tube(shock,m.spring,.27,range(0,1,90).map(t=>[1.55*cos(t*8*2*PI),1.6+t*(l-3.4),1.55*sin(t*8*2*PI)]))
 const can=group(p,4.5,21.4,9.4);can.rotation.x=-.32;mesh(can,new T.CylinderGeometry(1.05,1.05,5.2,28),m.chrome);for(const y of [-2.7,2.7])mesh(can,new T.CylinderGeometry(1.12,1.12,.35,28),m.steel,0,y,0)
 tube(p,m.cable,.2,[[4.5,18.9,8.6],[3.6,18.2,8.2],[1.6,20,9.4]])
 // Mud flap ahead of the rear tire.
 sheet(p,m.flap,[[27,17.4],[23,16.9],[19,15.9],[16.6,15.2]].map(([y,z])=>range(-3.4,3.4,6).map(x=>[x,y,z-.04*x*x])))
 // Brake pedal and shifter.
 tube(p,m.steel,.32,[[4.9,9.8,5.4],[5.7,9.2,1],[5.6,9.7,-3.4],[5.2,10.2,-4.8]]);box(p,m.steel,5.5,10.5,-5,1.7,.35,1.5,.1)
 tube(p,m.black,.3,[[-4,11.4,.8],[-5.2,10.8,-1.4],[-5.3,11,-4.4]]);bar(p,m.black,.36,[-5,11,-4.4],[-6.9,11,-4.4])
}
function engine(p,m){
 const e=m.engine
 // Cases: crank at the front, gearbox behind, round covers on both sides.
 const cz=-2.6,cy=14.3
 across(p,e,0,cy,cz,4.3,6.6,56);across(p,e,0,13.6,2.7,3.5,6.4,48);box(p,e,0,14.8,.4,6.3,6.6,7,1);box(p,e,0,17.6,-2.2,5.8,2.6,6.4,.6);box(p,e,0,10.7,.4,6.4,2,8,.7)
 // Right: clutch cover with raised rim. Left: flywheel cover and sprocket guard.
 const lid=(x,y,z,r,d,s)=>{const o=mesh(p,new T.LatheGeometry([[0,d],[r*.72,d],[r*.86,d*.86],[r*.93,d*.55],[r,d*.3],[r*1.02,0]].map(q=>new T.Vector2(...q)),48),e,x,y,z);o.rotation.z=-s*PI/2;return o}
 lid(3.3,cy-.2,cz+.8,4.35,1.5,1);lid(3.3,14.2,3.2,2.9,1,1);lid(-3.3,cy+.1,cz,3.55,1.6,-1);lid(-3.3,13.6,3.6,2.5,.8,-1)
 for(let i=0;i<9;i++){const a=i*2*PI/9+.2;across(p,m.steel,3.55,cy-.2+4.25*cos(a),cz+.8+4.25*sin(a),.24,.5,6)}
 for(let i=0;i<5;i++){const a=i*2*PI/5;across(p,m.steel,-3.75,cy+.1+3.4*cos(a),cz+3.4*sin(a),.2,.45,6)}
 const badge=mesh(p,new T.PlaneGeometry(4.6,1),mat(0xffffff,.4,.45,{transparent:true,depthWrite:false,map:texture(512,112,c=>{c.setTransform(100,0,0,-100,10,96);script(c,'Kawasaki',.1,.14,4.6,.5,[['#8b8f92',.2]])})}),4.84,cy-.1,cz+.7);badge.rotation.y=PI/2
 // Finned barrel and head, leaning forward a little.
 const top=group(p,0,18.4,-3.2);top.rotation.x=-.09
 mesh(top,new T.CylinderGeometry(2.45,2.6,7.4,32),e,0,3.7,0)
 const fin=(y,w,d,h=.17)=>{const s=new T.Shape(soft([[-w,-d],[w,-d],[w,d],[-w,d]],1.3).map(q=>new T.Vector2(...q))),g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);mesh(top,g,m.fins,0,y,0)}
 for(let i=0;i<7;i++)fin(.9+i*.68,3.55+.1*i,3.7+.09*i);for(let i=0;i<4;i++)fin(5.9+i*.62,4.2-.16*i,4.3-.2*i,.2)
 for(let i=-4;i<=4;i++)box(top,m.fins,i*.72,8.2,0,.16,1.1,6.4-abs(i)*.35,.05)
 for(const a of [-1,1])for(const b of [-1,1]){mesh(top,new T.CylinderGeometry(.36,.36,.5,6),m.steel,a*2.3,7.9,b*2.4)}
 mesh(top,new T.CylinderGeometry(.42,.42,1.1,6),m.white,0,8.9,0);mesh(top,new T.CylinderGeometry(.5,.42,1.4,16),m.black,0,9.6,.1)
 tube(p,m.cable,.2,[[0,28.4,-4],[-.8,29,-5.6],[-1.6,28,-8.4]]);box(p,m.black,-1.7,27.6,-9.4,1.5,2,1.9,.3)
 // KIPS power valve housing across the front of the barrel.
 box(top,e,0,2.6,-3.7,5.8,1.5,1.4,.35);for(const x of [-2.6,2.6])across(top,m.steel,x*1.12,2.6,-3.7,.5,.4,16)
 // Mikuni carburetor behind the barrel, with its boot to the airbox.
 across(p,m.black,0,0,0,.01,.01,3)
 const carb=group(p,1.1,21.2,3.4);carb.rotation.x=-.1
 const lying=(m2,z,r,l)=>disc(carb,m2,0,0,z,r,l,28);lying(m.black,-2.1,1.35,1.8);lying(m.alloy,0,1.25,2.8);lying(m.black,2.4,1.55,2.4)
 mesh(carb,new T.CylinderGeometry(1.05,1.05,3,24),m.alloy,0,1.4,0);mesh(carb,new T.CylinderGeometry(1.2,1.2,.8,24),m.black,0,3,0);box(carb,m.alloy,0,-1.6,0,2.2,1.7,2.3,.35);mesh(carb,new T.CylinderGeometry(.5,.5,.6,6),m.gold,0,-2.7,0)
 across(carb,m.gold,1.35,.2,.3,.28,.5,12);across(carb,m.gold,1.3,-.5,-.6,.2,.4,12);tube(p,m.cable,.18,[[1.1,24.6,3.4],[1.4,27.4,2],[1.6,29,-3]])
 tube(p,m.cable,.17,[[2.2,20.4,3.4],[3.4,22,1.6],[3,25.4,.6]])
 // Kick starter, folded against the clutch cover.
 across(p,m.gold,5.1,16.4,5.2,.75,1.2,20);tube(p,m.gold,.36,[[5.5,16.4,5.2],[5.9,18.6,4.6],[6.1,20.8,2.6],[6.1,22,.8]]);bar(p,m.gold,.42,[6,22,.8],[7.6,22.1,.4],[8.4,22.1,-.2])
 // Expansion chamber: out of the port, round the left of the down tube, under
 // the engine and up the right side, then back to the silencer.
 const line=[[0,20.6,-6.6,.95],[-.6,20.7,-8.6,1],[-2.2,19.6,-11.4,1.06],[-3.1,16.8,-12.9,1.12],[-3,13.4,-13,1.22],[-1.5,10.6,-12.2,1.4],[1.4,9.3,-11.2,1.68],[4.3,10,-10.1,2.05],[6,12.8,-9.2,2.4],[6.7,16.4,-8.5,2.62],[6.8,20,-7.6,2.68],[6.7,23,-5.4,2.45],[6.4,24.6,-2.2,2.02],[6,25.2,1.4,1.5],[5.5,25.6,5.4,1.05],[4.9,26.6,11,.82],[4.8,28.2,18,.8],[4.9,29,24,.8]]
 flute(p,m.pipe,line,32,170)
 const seam=(i,r)=>{const q=line[i],n=line[min(line.length-1,i+1)],b=line[i-1],o=mesh(p,new T.TorusGeometry(r,.07,6,36),m.steel===0?m.steel:m.pipe,q[0],q[1],q[2]);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(n[0]-b[0],n[1]-b[1],n[2]-b[2]).normalize())}
 for(const [i,r] of [[2,1.1],[5,1.43],[7,2.08],[9,2.65],[11,2.48],[13,1.53]])seam(i,r)
 for(let i=0;i<3;i++)tube(p,m.steel,.07,range(0,1,8).map(t=>[-.5+1.9*(i-1),20.7+cos(t*PI*2)*1.1*0+.9-i*.2,-7.4-t*1.4]))
 const muffler=group(p,5,29.5,28.6);muffler.rotation.x=-.05
 disc(muffler,m.black,0,0,0,1.55,9.6,36);disc(muffler,m.black,0,0,-5,1.2,.8,30);disc(muffler,m.black,0,0,4.95,1.25,.5,30);disc(muffler,m.pipe,0,-.2,5.4,.62,1.2,20);disc(muffler,m.dark,0,-.2,6.02,.48,.03,18)
 for(const z of [-3.8,3.6])ring(muffler,m.steel,0,0,z,1.57,.09,36)
}

// Move parts drawn in bike coordinates into the frame of the steering axis.
const headFrame=new T.Matrix4().compose(new T.Vector3(0,HEAD[0],HEAD[1]),new T.Quaternion().setFromAxisAngle(X,RAKE),new T.Vector3(1,1,1))
const toHead=headFrame.clone().invert()
const scaled=(root,shift)=>{for(const o of root.children){if(shift)o.geometry.applyMatrix4(shift);o.geometry.scale(inch,inch,inch)}return root}
const assemble=(make,m)=>{const g=new T.Group();make(g,m);return bake(g)}
let parts
export function buildKdx(scene,model){
 const m=materials()
 if(!parts){
  const about=new T.Matrix4().makeTranslation(0,-PIVOT[0],-PIVOT[1])
  parts={
   body:scaled(assemble((p,m)=>{chassis(p,m);engine(p,m);tank(p,m);seat(p,m);sides(p,m);tail(p,m)},m)),
   bars:scaled(assemble((p,m)=>{upper(p,m);mudguard(p,m);mask(p,m)},m),toHead),
   legs:scaled(assemble(lower,m),toHead),boot:scaled(assemble((p,m)=>boot(m,p),m)),
   arm:scaled(assemble(swingarm,m),about),
   front:scaled(wheel(m,{radius:FRONT,rim:10.7,half:1.66,count:34,front:true})),rear:scaled(wheel(m,{radius:REAR,rim:9.2,half:2.1,count:30}))
  }
 }
 const p=group(scene),ground=-(spec.ride+spec.radius)
 const paint=new T.MeshPhysicalMaterial({color:model.color,side:T.DoubleSide,metalness:0,roughness:.36,clearcoat:.45,clearcoatRoughness:.24}),rim=mat(0xc9cccd,.9,.24),lamp=new T.MeshBasicMaterial({color:0xff240d})
 const own=new Map([[m.paint,paint],[m.rim,rim],[m.lamp,lamp]])
 const dress=o=>{o=o.clone();o.traverse(c=>{if(own.has(c.material))c.material=own.get(c.material)});return o}
 const frame=group(p,0,ground,0);frame.add(dress(parts.body))
 const whip=rcAntenna(p,-3.5*inch,35.1*inch+ground,35.7*inch,paint);whip.scale.setScalar(.56)
 // Steering head, then everything that turns, then what slides on the legs.
 const head=group(frame,0,HEAD[0]*inch,HEAD[1]*inch);head.rotation.x=RAKE
 const bars=group(head);bars.add(dress(parts.bars))
 const legs=group(bars);legs.add(dress(parts.legs))
 const point=(y,z)=>new T.Vector3(0,y,z).applyMatrix4(toHead).multiplyScalar(inch)
 const clamp=point(31.6,legZ(31.6)),cuff=point(19.6,legZ(19.6)),reach=clamp.y-cuff.y
 const boots=[-1,1].map(e=>{const b=dress(parts.boot);b.position.set(e*LEG*inch,clamp.y,clamp.z);bars.add(b);return b})
 const hub=point(FRONT,-AXLE),front=group(legs,0,hub.y,hub.z),tireF=group(front);front.rotation.x=-RAKE;tireF.add(dress(parts.front))
 const arm=group(frame,0,PIVOT[0]*inch,PIVOT[1]*inch);arm.add(dress(parts.arm))
 const rear=group(arm,0,(REAR-PIVOT[0])*inch,(AXLE-PIVOT[1])*inch),tireR=group(rear);tireR.add(dress(parts.rear))
 // Where the leaning tire meets the ground, for dust, tracks and shadows.
 const lean=new T.Vector3()
 for(const o of [front,rear])o.getWorldPosition=v=>{
  o.updateWorldMatrix(true,false);lean.setFromMatrixColumn(p.matrixWorld,1).normalize();v.setFromMatrixPosition(o.matrixWorld)
  v.x-=lean.x*spec.radius;v.z-=lean.z*spec.radius;return v
 }
 const f={mount:front,tire:tireF},r={mount:rear,tire:tireR},span=(AXLE-PIVOT[1])*inch
 const roll=(tire,angle,blend)=>{tire.rotation.x+=Math.atan2(sin(angle-tire.rotation.x),cos(angle-tire.rotation.x))*blend}
 const now=[spec.ride,spec.ride]
 const rig={p,lamp,whip,wheels:[f,r,f,r],
  // Suspension and steering, from the same numbers the cars use.
  ride(steer,spin,lengths,blend){
   for(const i of [0,1])now[i]+=(lengths[i]-now[i])*blend
   bars.rotation.y=steer
   const up=(spec.ride-now[0])/cos(RAKE)
   legs.position.y=up
   for(const b of boots)b.scale.y=(reach-up)/inch
   arm.rotation.x=-asin(max(-.9,min(.9,(spec.ride-now[1])/span)))
   roll(tireF,Array.isArray(spin)?spin[0]:spin,blend);roll(tireR,Array.isArray(spin)?spin[1]:spin,blend)
  },
  fit(next){
   rig.model=next;const k=next.pick,s=k?.finish??0
   paint.color.setHex(palette[k?.paint??0]??next.color);paint.roughness=[.36,.7,.16][s];paint.clearcoat=[.45,.04,1][s];paint.clearcoatRoughness=[.24,.6,.04][s]
   rim.color.setHex([0xc9cccd,0x33363a,0xb58f4a,0xf4f7f8][k?.wheel??0])
   const size=next.radius/spec.radius,width=next.width/spec.width;for(const t of [tireF,tireR])t.scale.set(width,size,size)
  }}
 rig.fit(model);rig.ride(0,0,[spec.ride,spec.ride,spec.ride,spec.ride],1)
 return rig
}
