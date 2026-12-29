import * as T from 'three'
import {mergeGeometries,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {mat,group,mesh,box,disc,ring,bake,texture} from './vehicle.js'
import {smooth,mix,tube,outline,extrude,sheet,front,mirror,decal,FACE,lettering,badge} from './thistlejack.js'
// The Brackenback, our own four-door expedition wagon with a loaded roof.
// In millimeters: y = 0 on the ground at ride
// height, z = 0 midway between the axles, nose toward -z.
const {PI,sin,cos,abs,min,max,sqrt,hypot,sign}=Math,tau=2*PI
const both={side:T.DoubleSide}
const satin=mat(0x151617,.04,.56,both),grain=mat(0x191a1c,0,.76,both),dark=mat(0x08090a,0,.85,both),hardware=mat(0x25272b,.45,.42)
const silver=mat(0x858c93,.3,.42),tool=mat(0x7d858e,.2,.46),orange=mat(0xe2280f,0,.42),white=mat(0xe9ebeb,0,.45)
const lens=mat(0xffffff,0,.12,{transparent:true,opacity:.42,depthWrite:false,color:0xc9d2d8}),redLens=mat(0xb50f0c,.05,.16)
const tireRubber=mat(0x191a1b,0,.86,both),lugRubber=mat(0x1b1c1d,0,.9)
export const rimGray=mat(0x868d94,.32,.42)
// Tinted windows over an unlit cabin, as on the hard plastic body.
export const smoke=mat(0x15181a,.35,.07,{transparent:true,opacity:.9})

// Surface through rows of points. The two ends of a row stay open.
function loft(p,m,rows,crease=0){
 const n=rows[0].length,xyz=[],uv=[],index=[]
 rows.forEach((row,j)=>row.forEach((v,i)=>{
  xyz.push(...v);uv.push(i/(n-1),j/(rows.length-1))
  const k=j*n+i
  if(i<n-1&&j<rows.length-1)index.push(k,k+n,k+1,k+1,k+n,k+n+1)
 }))
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 if(crease)g=toCreasedNormals(g,crease)
 return mesh(p,g,m)
}
// Smooth path through [z, y] points.
function sweep(points,n){
 const c=new T.CatmullRomCurve3(points.map(([z,y])=>new T.Vector3(0,y,z)),false,'centripetal')
 return Array.from({length:n+1},(_,i)=>{const p=c.getPointAt(i/n),t=c.getTangentAt(i/n);return {z:p.z,y:p.y,nz:-t.y,ny:t.z}})
}
// Moves every vertex of a finished group, for parts that follow a curved face.
function bend(g,f){
 bake(g)
 for(const o of g.children){
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++)a.setXYZ(i,...f(a.getX(i),a.getY(i),a.getZ(i)))
 }
}
const strip=(p,m,r,points)=>{const o=tube(p,m,r,points);o.castShadow=false;return o}

// ---- Artwork ----------------------------------------------------------------
// The Brackenback's mark: a fern frond that curls over. Unit size, drawn with the
// current fill.
function emblem(c){
 c.save();c.strokeStyle=c.fillStyle;c.lineCap='round';c.lineWidth=.12
 c.beginPath();c.moveTo(-.1,.92);c.quadraticCurveTo(-.2,.1,.1,-.5);c.quadraticCurveTo(.3,-.95,.58,-.66);c.quadraticCurveTo(.72,-.42,.46,-.36);c.stroke()
 for(let i=0;i<6;i++){
  const y=.62-i*.2,x=-.15+.03*i*i*.4,l=.62-i*.07
  for(const s of [-1,1]){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*l*.5,y-.3,x+s*l,y-.2);c.quadraticCurveTo(x+s*l*.5,y-.06,x,y);c.fill()}
 }
 c.restore()
}
const strokes={
 K:[[0,0,0,1],[1,0,.1,.5,1,1]],A:[[0,1,0,0,1,0,1,1],[0,.58,1,.58]],M:[[0,1,0,0,.5,.6,1,0,1,1]],L:[[0,0,0,1,1,1]],E:[[1,0,0,0,0,1,1,1],[0,.5,.9,.5]],4:[[.72,1.1,.72,0,0,.68,1.08,.68]],
 R:[[0,1,0,0,1,0,1,.52,.1,.52],[.5,.52,1,1]],U:[[0,0,0,1,1,1,1,0]],B:[[0,0,1,0,1,1,0,1,0,0],[0,.5,1,.5]],I:[[.5,0,.5,1]],
 C:[[1,0,0,0,0,1,1,1]],O:[[0,0,1,0,1,1,0,1,0,0,.2,0]],N:[[0,1,0,0,1,1,1,0]],
 S:[[1,0,0,0,0,.5,1,.5,1,1,0,1]],X:[[0,0,1,1],[1,0,0,1]],3:[[0,0,1,0,1,1,0,1],[.25,.5,1,.5]],0:[[0,0,1,0,1,1,0,1,0,0,.2,0]]
}
function write(c,text,x,y,w,h,gap,passes){
 for(const [color,width] of passes){
  c.strokeStyle=color;c.lineWidth=width;c.lineJoin=c.lineCap='miter';c.lineCap='butt'
  let at=x
  for(const k of text){
   const wide=k==='I'?w*.3:w
   for(const line of strokes[k]){c.beginPath();for(let i=0;i<line.length;i+=2)c.lineTo(at+line[i]*wide,y+line[i+1]*h);c.stroke()}
   at+=wide+gap
  }
 }
}
// Raised lettering of the molded parts: light from above, shade below.
function molded(c,draw){
 for(const [color,d] of [['rgba(150,154,160,.55)',-3],['rgba(0,0,0,.9)',3],['#232427',0]]){c.save();c.translate(0,d);c.strokeStyle=c.fillStyle=color;draw(c);c.restore()}
}
function wordmark(c){
 c.save();c.translate(62,78);c.scale(50,50);emblem(c);c.restore()
 const done=lettering(c,'BRACKENBACK',132,48,374,56,900);c.fillText('BRACKENBACK',0,0);done()
}
let art
function artwork(){
 return art??={
  name:decal(texture(1200,120,c=>{
   c.transform(1,0,-.32,1,30,0)
   write(c,'BRACKENBACK',44,30,64,60,36,[['#f0e8d4',17]])
  }),{roughness:.35,metalness:.2,side:T.BackSide}),
  mark:decal(texture(256,256,c=>{
   c.fillStyle='#0d0f0f';c.beginPath();c.roundRect(2,2,252,252,14);c.fill()
   c.fillStyle='#e6e7ec';c.translate(128,126);c.scale(96,96);emblem(c)
  })),
  side:decal(texture(512,320,c=>{
   const done=lettering(c,'LONG',44,60,424,96,800);c.fillStyle='#f0e8d4';c.fillText('LONG',0,0);done()
   const small=lettering(c,'WAY ROUND',44,196,424,60,800);c.fillStyle='#e39a3b';c.fillText('WAY ROUND',0,0);small()
  })),
  trail:decal(texture(96,96,c=>{
   c.fillStyle='#17100f';c.beginPath();c.arc(48,48,46,0,tau);c.fill();c.fillStyle='#2f5136';c.beginPath();c.arc(48,48,38,0,tau);c.fill()
   c.fillStyle='#f0e8d4';c.translate(48,48);c.scale(28,28);emblem(c)
  })),
  scale:decal(texture(560,150,c=>{
   c.fillStyle='#e4e5e6';c.beginPath();c.roundRect(2,2,556,146,34);c.fill();c.fillStyle='#0d0e0f';c.beginPath();c.roundRect(14,14,532,122,26);c.fill()
   write(c,'4X4',96,42,82,66,60,[['#eceded',17]])
  }),both),
  maker:decal(texture(520,150,c=>molded(c,wordmark))),
  blades:decal(texture(256,256,c=>molded(c,()=>{c.translate(128,128);c.scale(110,110);emblem(c)}))),
  pressed:decal(texture(128,128,c=>{c.translate(64,64);c.scale(56,56);c.fillStyle='rgba(20,6,4,.3)';emblem(c)})),
  shield:decal(texture(256,300,c=>molded(c,()=>{
   c.lineWidth=14;c.beginPath();c.arc(128,150,112,0,tau);c.stroke();c.translate(128,152);c.scale(84,84);emblem(c)
  }))),
  // Lit projector headlight, and the ribbed lens of one roof lamp.
  head:new T.MeshBasicMaterial({map:texture(256,256,c=>{
   const g=c.createRadialGradient(128,132,8,128,128,126);g.addColorStop(0,'#ffffff');g.addColorStop(.36,'#eaf3ff');g.addColorStop(.6,'#8ea9c8');g.addColorStop(.82,'#38495e');g.addColorStop(1,'#12171d')
   c.fillStyle=g;c.fillRect(0,0,256,256);c.strokeStyle='#f4f9ff';c.lineWidth=5;c.strokeRect(46,94,164,72)
   c.strokeStyle='#22303f99';c.lineWidth=4;c.beginPath();c.moveTo(46,166);c.lineTo(210,166);c.stroke()
   for(let i=0;i<10;i++){const a=i*tau/10;c.beginPath();c.arc(128+104*cos(a),128+104*sin(a),7,0,tau);c.stroke()}
  })}),
  spot:mat(0xffffff,.25,.2,{map:texture(128,128,c=>{
   const g=c.createRadialGradient(64,58,4,64,64,64);g.addColorStop(0,'#a4aab1');g.addColorStop(.6,'#6d747c');g.addColorStop(1,'#26292d')
   c.fillStyle=g;c.fillRect(0,0,128,128)
   for(let i=8;i<128;i+=12){c.fillStyle='#d5dade99';c.fillRect(i,0,3,128);c.fillStyle='#2a2f35aa';c.fillRect(i+5,0,3,128)}
   c.fillStyle='#4b515899';c.fillRect(48,74,32,30)
  })}),
  tire:mat(0xffffff,0,.76,{transparent:true,depthWrite:false,map:texture(1024,1024,c=>{
   c.translate(512,512);c.textAlign='center';c.textBaseline='middle'
   const arc=(text,size,middle,step,radius)=>{
    c.font='italic 900 '+size+'px '+FACE
    for(let i=0;i<text.length;i++){
     c.save();c.rotate(middle+(i-(text.length-1)/2)*step)
     c.fillStyle='#0c0d0d';c.fillText(text[i],2,-radius+3);c.fillStyle='#34363a';c.fillText(text[i],0,-radius);c.restore()
    }
   }
   arc('THORNPROOF X/T',66,-.35,.115,398);arc('TUMBLE TIRES',66,PI-.2,.115,398);arc('34 x 12.5 x 16mm',28,1.75,.062,398)
  })})
 }
}

// ---- Hood -------------------------------------------------------------------
const NOSE=-64.6,COWL=-26.4,SEAM=-35
const halfWidth=z=>25.5-2.6*max(0,1-(z-NOSE)/3)**2
const crown=z=>48.6+1.7*(1-(1-min(1,(z-NOSE)/36))**2)-1.9*max(0,1-(z-NOSE)/3.4)**2
// Height of the hood at x: two long swells, one ahead of each seat.
function top(x,z){
 const a=abs(x),w=halfWidth(z)
 return crown(z)-1.2*(a/w)**3+1.15*Math.exp(-(((a-11)/3.6)**2))*smooth(-62,-54,z)*(1-smooth(-39,-33.5,z)*.8)
}
const SHOULDER=2.8,EDGE=41
// Point s along the skin: over the shoulder, then down a flank that leans out.
function hood(s,z,lift=0){
 const w=halfWidth(z),a=abs(s),k=sign(s)||1,flat=w-SHOULDER
 if(a<=flat)return [k*a,top(a,z)+lift,z]
 const y=top(flat,z)-SHOULDER*.92,arc=SHOULDER*1.5,t=min(1,(a-flat)/arc)*PI/2
 if(a<=flat+arc)return [k*(flat+(SHOULDER+lift)*sin(t)),y+(SHOULDER*.92+lift)*cos(t),z]
 return [k*(w+lift+.05*(a-flat-arc)),y-(a-flat-arc),z]
}
const span=z=>{const f=halfWidth(z)-SHOULDER;return f+SHOULDER*1.5+max(.2,top(f,z)-SHOULDER*.92-EDGE)}
function bonnet(p,paint,art){
 const rows=[]
 for(let j=0;j<=58;j++){
  const z=NOSE+(COWL-NOSE)*(j/58)**1.35,l=span(z)
  rows.push(Array.from({length:121},(_,i)=>hood((i/60-1)*l,z)))
 }
 loft(p,paint,rows)
 const groove=mat(0x14242e,0,.8)
 strip(p,groove,.09,Array.from({length:41},(_,i)=>hood((i/20-1)*(span(SEAM)-.3),SEAM,.01)))
 for(const s of [-1,1]){
  strip(p,groove,.08,Array.from({length:10},(_,i)=>{const z=mix(-63,SEAM,i/9);return hood(s*(span(z)-1.6),z,.01)}))
  // The name follows the flank and reads from the outside on both sides.
  const rows=[]
  for(let j=0;j<=10;j++){
   const z=mix(-58.8,-35.6,s<0?j/10:1-j/10),w=halfWidth(z)-SHOULDER
   rows.push(Array.from({length:7},(_,i)=>hood(s*(w+SHOULDER*1.22+i*.4),z,.06)))
  }
  const name=loft(p,art.name,rows),uv=name.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),1-uv.getX(i))
  name.castShadow=false
}
 // Cowl panel with its intake ribs.
 box(p,paint,0,top(0,-31)-.25,-30.6,37,.7,5.4,.3)
 for(let i=-4;i<=4;i++)box(p,paint,i*1.6,top(0,-31)+.2,-30.6,.5,.35,4.4,.15)
}

// ---- Face -------------------------------------------------------------------
function grille(p,paint){
 // A flat painted face as wide as the hood, drilled with rows of round holes, and
 // two square lamps, one above the other, in each corner.
 front(p,paint,-66,2.6,mirror([[14.4,28.4,2],[15.6,37.6,2],[24.6,38.6,2],[25.4,46.4,2.4],[21.6,49,2]]),.5)
 box(p,dark,0,38,-63.2,30,16,.4)
 for(const [y,n] of [[45.4,5],[42.5,4],[39.6,5]])for(let i=-n;i<=n;i++){const x=(n===4?i+(i<0?.5:-.5):i)*2.75;if(n===4&&!i)continue;disc(p,dark,x,y,-66,1.02,.12,20);ring(p,satin,x,y,-66.05,1.06,.12,20)}
 box(p,dark,0,33.6,-66,20,4.4,.3,.12);for(let i=-9;i<=9;i++)box(p,satin,i*1.05,33.6,-66.2,.28,4,.3)
 for(const s of [-1,1]){
  const x=s*20.2
  box(p,satin,x,43.5,-66.9,6.2,9.8,1.2,.3)
  for(const y of [45.8,41.2]){
   box(p,silver,x,y,-67.4,4.9,4,.5,.2)
   const bulb=mesh(p,new T.PlaneGeometry(4.2,3.3),artwork().head,x,y,-67.72);bulb.rotation.y=PI;bulb.castShadow=false
  }
  box(p,orange,x,37.4,-66.5,5,1.1,.5,.2)
 }
}

// ---- Fenders ----------------------------------------------------------------
// Round wheel openings, from the tail end forward.
const opening=(z,a,b,r=19.4,n=16)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return [z+r*cos(t),22.6+r*sin(t)]})
const REAR=opening(49.5,.42,PI-.03),FRONT=opening(-49.5,.03,PI-.62)
// Molded flare: a flat top with a soft fold and a lip that hangs over the arch.
function flare(p,s,path,inner,outer,n){
 const rows=sweep(path,n).map(({z,y,nz,ny},j)=>{
  const a=inner(z,j/n),b=max(a+.4,outer(z,j/n))
  return [[a,0],[mix(a,b,.5),.25],[b-1.3,.1],[b-.35,-.35],[b,-1.1],[b,-2.3],[b-.7,-2.3],[b-.8,-1.3],[a,-1]].map(([x,d])=>[s*x,y+ny*d,z+nz*d])
 })
 loft(p,grain,rows,.7)
 // Closed ends.
 for(const row of [rows[0],rows.at(-1)])loft(p,grain,[row.slice(0,4),[row[8],row[7],row[6],row[5]]])
}
function fenders(p,paint){
 for(const s of [-1,1]){
  // Painted side below the hood, and a narrow even lip round each opening.
  sheet(p,paint,s,25.7,1.3,[[-30.2,23],[-30.2,42.6],[-64.6,42.6,.4],[-65.4,34.4,.4],...FRONT.toReversed()],.12)
  for(const path of [FRONT,REAR]){
   flare(p,s,path.toReversed(),()=>25.2,()=>29.6,44)
   loft(p,dark,path.toReversed().map(([z,y],i,l)=>{const a=l[max(0,i-1)],b=l[min(l.length-1,i+1)],k=hypot(b[0]-a[0],b[1]-a[1]);return [25.7,22,18.4].map(x=>[s*x,y+(a[0]-b[0])/k*.6,z+(b[1]-a[1])/k*.6])}))
  }
  box(p,dark,s*18.7,38,46.5,.4,17,36)
  sheet(p,dark,s,19.4,.4,[[-27,28],[-27,44],[-60.4,44],[-60.4,38],[-56,40.4,2],[-42,40.4,2],[-34,34,2],[-32,28]],0)
 }
 box(p,dark,0,44,-45,38,.4,36)
}

// ---- Cabin ------------------------------------------------------------------
const WAIST=45.8,LEAN=.163,SIDE=25.9
// Lower edge of the greenhouse. Its walls lean in toward the roof.
const wall=(p,s)=>{const g=group(p,s*SIDE,WAIST,0);g.rotation.z=s*LEAN;return g}
const lower=points=>points.map(([z,y,r])=>[z,y-WAIST,r])
const WINDOWS=[[[-15.6,48.4,1.6],[-11.4,60.6,2.4],[6.8,60.6,2.4],[6.8,48.4,1.6]],
 [[13.4,48.4,1.6],[13.4,60.6,2.4],[32.6,60.6,2.4],[32.6,48.4,1.6]],Array.from({length:20},(_,i)=>[50.4+6*cos(i*PI/10),54.6+6*sin(i*PI/10)])]
function shellBody(p,paint,lamp,art){
 const groove=mat(0x14242e,0,.8)
 for(const s of [-1,1]){
  sheet(p,paint,s,SIDE,1.4,[[-30.4,WAIST+.1],[-30.4,40],[-28.4,31.5,2],[-24.3,22.2],[30.2,22.2],...REAR.toReversed(),[65.2,WAIST+.1]],.12)
  // Rolled sill.
  tube(p,paint,.7,[[s*25.2,22.6,-24],[s*25.2,22.6,28.8]])
  const g=wall(p,s)
  sheet(g,paint,s,0,1.4,lower([[-26.4,WAIST-.1],[-15,64.2,.5],[63.4,64.2,.5],[65.6,WAIST-.1]]),.12,WINDOWS.map(lower))
  WINDOWS.forEach(w=>{
   sheet(g,smoke,s,-.35,.4,lower(w).map(([z,y,r])=>[z,y,r]),0)
   strip(g,dark,.22,[...outline(lower(w).map(([z,y,r])=>[z,y,r])).getSpacedPoints(44)].map(v=>[s*-.12,v.y,v.x]))
   if(w.length>9)tube(g,satin,.55,[...w,w[0]].map(([z,y])=>[s*.1,y-WAIST,z]))
  })
  // Shoulder line under the windows, and the seams of the two doors.
  tube(p,paint,.38,[[s*(SIDE-.1),WAIST,-26],[s*(SIDE-.1),WAIST,65]])
  const seam=(...v)=>strip(p,groove,.09,v.map(([z,y])=>[s*(SIDE-.01),y,z])),high=(...v)=>strip(g,groove,.09,v.map(([z,y])=>[s*-.01,y-WAIST,z]))
  seam([-21.7,WAIST],[-21.7,30.6],[-21.2,28.4],[-19.4,27.4],[8.4,27.4],[10,28.2],[10.8,30],[10.8,WAIST])
  seam([10.8,30],[11.2,28.2],[12.8,27.4],[27,27.4],[28.6,28.4],[32.2,35],[35.4,42],[35.6,WAIST])
  high([10.8,WAIST],[10.8,63.6]);high([35.6,WAIST],[35.6,63.6]);high([-16.2,62.6],[-13,63.4],[34.8,63.4])
  for(const z of [.6,26.4]){
   tube(p,satin,.45,[[s*(SIDE+.1),42.1,z],[s*(SIDE+.85),42.1,z+.7],[s*(SIDE+.95),42.1,z+3.8],[s*(SIDE+.85),42.1,z+7]])
   box(p,satin,s*(SIDE+.55),42.1,z+.7,1.1,1.5,1.5,.35);box(p,satin,s*(SIDE+.55),42.1,z+6.7,1.1,1.6,1.7,.35)
  }
  badge(p,art.mark,s,SIDE+.05,41.2,-13.9,4.9,4.9)
  badge(p,art.side,s,SIDE+.05,32.2,-25.4,4.9,3.06)
  badge(p,art.trail,s,SIDE+.05,40.7,-24.4,1.8,1.8)
  // Rounded rear corner, upright below the waist and leaning in above it.
  const R=2.8,rows=[]
  for(const [y,w,z] of [[30.2,SIDE,67.7],[34,SIDE,67.8],[45.4,SIDE,67.8],[46,SIDE-.05,67.8],[64.2,SIDE-3.02,65]])
   rows.push(Array.from({length:9},(_,i)=>{const a=i/8*PI/2;return [s*(w-R+R*cos(a)),y,z-R+R*sin(a)]}))
  loft(p,paint,rows)
  // Slim upright tail lamps in the flat of the back.
  box(p,satin,s*22.4,38.4,68,3.4,13.6,.9,.4);box(p,lamp,s*22.4,41,68.4,2.3,7.4,.7,.3);box(p,orange,s*22.4,34.6,68.4,2.3,3.6,.7,.3)
 }
 // Tailgate, rear screen in the leaning panel, and the hardtop.
 front(p,paint,66.4,1.4,mirror([[23.2,30.2],[23.2,46]]),.05)
 const back=group(p,0,46,66.4);back.rotation.x=-.153
 front(back,paint,0,1.4,mirror([[23.1,-.2],[20.2,18.6]]),.05,[mirror([[21,1.5,1.7],[18.9,16.8,2]])])
 front(back,smoke,.7,.4,mirror([[21,1.5,1.7],[18.9,16.8,2]]),0)
 strip(back,dark,.25,outline(mirror([[21,1.5,1.7],[18.9,16.8,2]])).getSpacedPoints(60).map(v=>[v.x,v.y,1.3]))
 const tag=mesh(back,new T.PlaneGeometry(8.2,2.2),art.scale,-15.8,3.2,1.2);tag.castShadow=false
 for(const s of [-1,1])strip(p,groove,.09,[[s*19.2,30.6,67.81],[s*19.2,45.6,67.81]])
 strip(p,groove,.09,[[-22.8,45.9,67.8],[22.8,45.9,67.8]])
 for(const y of [34,42]){box(p,paint,17.6,y,68.3,5,2.1,1.1,.4);box(p,paint,14.6,y,68.4,2,1.4,1,.3)}
 const roof=[],profile=[[22.95,62.8],[22.8,63.9],[22.2,64.8],[21,65.3],[16,65.7],[8,65.95],[0,66]]
 for(const [z,d] of [[-17.8,2.6],[-17.3,1.4],[-16.3,.5],[-14.6,.08],[-12,0],[24,0],[61,0],[62.4,.1],[63.4,.3],[64.2,.65],[64.8,1.1],[65.1,1.6],[65.25,2.3]])
  roof.push([...profile.map(([x,y])=>[-x,y,z]),...profile.slice(0,-1).toReversed().map(([x,y])=>[x,y,z])].map(([x,y,z])=>{const w=20.15+sqrt(max(0,2.8**2-max(0,z-62.4)**2));return [max(-w,min(w,x)),y-d*(y-60)/6,z]}))
 loft(p,paint,roof)
 for(const x of [-12.4,-8.2,-4,0,4,8.2,12.4])box(p,paint,x,65.95-(x/22)**2*.5,-2,1.9,.5,22,.2)
 box(p,paint,0,66.1,39,3.4,.8,44,.35)
 // Dark cabin floor hides the chassis electronics from above.
 box(p,dark,0,45,19,48,.4,92);box(p,dark,0,44,63.5,46,28,.4)
}

function screen(p,paint){
 // Raked windshield and its frame.
 const w=group(p,0,48.4,-27.2);w.rotation.x=.59
 const hole=mirror([[22.7,1.4,1.4],[21.2,17.6,1.6]])
 front(w,paint,-.6,1.8,mirror([[24.6,-1.2,.4],[22.5,19.6,1.2]]),.3,[hole])
 front(w,smoke,-.3,.4,hole,0)
 strip(w,dark,.28,outline(hole).getSpacedPoints(60).map(v=>[v.x,v.y,-.55]))
 for(const x of [14.2,-3.6]){
  const arm=group(w,x,2.3,-1.2)
  tube(arm,satin,.42,[[0,-1.6,-.9],[-2.8,.1,-.6],[-8.6,1.5,-.2]]);disc(arm,satin,0,-1.6,-.8,.75,1.1,12)
  const blade=group(arm,-9,1.7,.1);blade.rotation.z=.03
  box(blade,satin,0,0,0,16.6,.55,.6,.2);box(blade,dark,0,-.1,.35,16.8,.3,.4,.1)
 }
 for(const s of [-1,1]){
  // Square mirror on its folding arm.
  sheet(p,satin,s,SIDE+1.9,2.4,[[-18.8,46.6,.6],[-15.6,46.6,.4],[-14.2,48,.5],[-14.6,49.2,.4],[-17.6,48,.5]],.3)
  box(p,satin,s*27.4,48.9,-16.4,1.4,2,1.6,.5)
  const head=group(p,s*28.6,52,-16.4);head.rotation.y=-s*.24
  const case_=extrude(outline([[-2.7,-3.1,1],[2.7,-3.1,1],[2.7,3.1,1],[-2.7,3.1,1]]),3.6,1.1,3);mesh(head,case_,satin,0,0,-1.8)
  box(head,hardware,0,0,1.75,4.4,5.2,.2,.08)
 }
}

// ---- Roof -------------------------------------------------------------------
// One slim light bar under the front edge of the rack.
function lamps(p){
 box(p,satin,0,65.2,-19,40,2.6,2.6,.5);for(let i=-15;i<=15;i++)box(p,silver,i*1.22,65.2,-20.3,1,1.7,.3,.1)
 box(p,lens,0,65.2,-20.5,38.6,2,.3,.1);for(const s of [-1,1])box(p,satin,s*20.6,65,-17.8,1.4,3.4,4,.4)
}
// Loop handle on the outside of a rack rail.
const handle=(p,s,x,y,z)=>{tube(p,satin,.42,[[s*x,y,z-3.6],[s*(x+1.4),y,z-2.7],[s*(x+1.5),y,z],[s*(x+1.4),y,z+2.7],[s*x,y,z+3.6]]);for(const k of [-1,1])box(p,satin,s*(x+.2),y,z+k*3.6,.9,1.3,1.4,.3)}
function rail(p,x0,z0,z1,y0,y1){
 for(const s of [-1,1])box(p,grain,s*x0,(y0+y1)/2,(z0+z1)/2,1,y1-y0,z1-z0,.2)
}
function racks(p,art){
 // Front rack: a sloping wind deflector with the maker's name.
 rail(p,21.7,-13.6,8,65,68.2);box(p,grain,0,66.8,7.6,43.4,2.8,1,.2)
 const nose=group(p,0,65,-16.4);nose.rotation.x=.46
 front(nose,grain,0,1,mirror([[22.3,0,.2],[21.8,3.7,.2]]),.15)
 const name=mesh(nose,new T.PlaneGeometry(14,4),art.maker,13.6,1.8,-.05);name.rotation.y=PI;name.castShadow=false
 for(const s of [-1,1]){
  sheet(p,grain,s,22.2,1,[[-16.4,65],[-14.7,68.2],[-12.8,68.2],[-12.8,65]],.1)
  box(p,satin,s*16.7,66.7,-3,2.6,.9,20.8,.2);handle(p,s,22.2,66.4,-3.6)
  for(const z of [-9.8,2.4])box(p,satin,s*21.7,68.4,z,1.1,.6,2.4,.2)
 }
 // Two bedrolls strapped across the front rack.
 const canvas=mat(0xb98d4f,0,.9),wool=mat(0x7a2f28,0,.92),strap=mat(0x2c1d14,0,.7)
 for(const [z,r,m] of [[-8.6,3.1,canvas],[-1.6,3.5,wool]]){
  const roll=mesh(p,new T.CylinderGeometry(r,r,33,28),m,0,68+r,z);roll.rotation.z=PI/2
  for(const s of [-1,1]){
   ring(p,m,s*16.5,68+r,z,r*.62,.3,24).rotation.y=PI/2;ring(p,m,s*16.5,68+r,z,r*.3,.3,20).rotation.y=PI/2
   ring(p,strap,s*9,68+r,z,r+.08,.34,28).rotation.y=PI/2;box(p,silver,s*9,68+2*r+.2,z,1.3,.4,1.6,.12)
  }
 }
 // Rear rack with four slats, two rods and two long cases.
 rail(p,21.7,9.8,62,65.6,69);for(const z of [10.3,61.5])box(p,grain,0,67.2,z,44,3,1,.2)
 for(const z of [19.2,29.4,39.4,49.6])box(p,satin,0,67.4,z,43.4,.8,1.9,.2)
 for(const z of [43.4,56])tube(p,satin,.5,[[-21.4,67.6,z],[21.4,67.6,z]])
 for(const s of [-1,1]){
  for(const z of [19.4,53.4])handle(p,s,22.2,67.4,z)
  for(const z of [26,36,44])box(p,satin,s*21.7,69.1,z,1.1,.6,2,.2)
 }
 // A slatted wooden crate, and a flat metal chest behind it.
 const wood=mat(0xa9743c,0,.8),pale=mat(0xc08b4e,0,.8)
 box(p,dark,0,71,25,30,5,22,.2)
 for(let i=0;i<3;i++)for(const z of [13.6,36.4])box(p,i%2?wood:pale,0,69.3+i*2.3,z,32,2,.9,.15)
 for(let i=0;i<3;i++)for(const s of [-1,1])box(p,i%2?pale:wood,s*15.8,69.3+i*2.3,25,.9,2,22,.15)
 for(let i=0;i<7;i++)box(p,i%2?wood:pale,0,74.6,15.8+i*3.1,31.4,.8,2.8,.15)
 for(const s of [-1,1])for(const z of [13,37])box(p,wood,s*14.6,71.7,z,1.8,6.6,.7,.12)
 box(p,silver,0,71,49.6,34,5.6,18,.9);box(p,satin,0,73.6,49.6,34.6,.7,18.6,.3)
 for(const s of [-1,1]){box(p,satin,s*10,72.4,58.8,3,2.6,.7,.2);box(p,satin,s*17.1,71,49.6,.6,1,6,.2)}
}
// Ladder to the roof on the driver's side of the tail.
function ladder(p){
 const at=(z,y)=>[-(SIDE+1.9-LEAN*max(0,y-WAIST)),y,z]
 for(const z of [60.6,65.2])tube(p,satin,.5,[at(z,33),at(z,45),at(z,57),at(z,67),[-(SIDE-4.6),69.4,z]])
 for(const y of [36,41,46,51,56,61])tube(p,satin,.42,[at(60.6,y),at(65.2,y)])
 for(const y of [35,58])for(const z of [60.6,65.2])box(p,satin,-(SIDE+.8-LEAN*max(0,y-WAIST)),y,z,1.8,.9,.9,.2)
}

// ---- Bumpers ----------------------------------------------------------------
function bumpers(p,art){
 const f=group(p)
 sheet(f,grain,1,16.4,32.8,[[-65.6,24.2,.2],[-65.6,31,.2],[-71.4,31,.3],[-72.8,29.7,.3],[-72.3,26.5,.3],[-70.2,23.9,.3]],.2)
 bend(f,(x,y,z)=>[x*mix(.8,1,smooth(23.9,29.8,y)),y,z+max(0,abs(x)-11)*.34])
 for(let i=-2;i<=2;i++){const o=box(p,dark,i*4.15,25.15,-71.42,2.5,1.05,.5,.24);o.rotation.x=-.68}
 for(const s of [-1,1]){
  disc(p,hardware,s*4.4,28.3,-72.7,1.3,1,24);ring(p,satin,s*4.4,28.3,-73.1,1.2,.16,24)
  box(p,satin,s*10.4,30.6,-71.6,.5,1.6,1,.15)
  ring(p,satin,s*11.6,27.4,-71.8,.8,.3,16).rotation.y=PI/2
 }
 // A low straight push bar.
 tube(p,grain,.95,[[13.6,30,-69.6],[13.6,34.4,-72.4],[12.6,35.4,-73],[-12.6,35.4,-73],[-13.6,34.4,-72.4],[-13.6,30,-69.6]])
 const badge=mesh(p,new T.PlaneGeometry(2.7,3.2),art.shield,0,28.2,-72.72);badge.rotation.set(.16,PI,0);badge.castShadow=false
 // Rear: a folded plate that tapers up to the corners.
 const shape=mirror([[17,23.4,.3],[25.9,28.6,.3],[25.9,30.4,.3]])
 front(p,grain,63.6,5.6,shape,.25);front(p,grain,68.8,1.1,mirror([[16.2,24,.2],[22.6,27.8,.3],[18.6,28.6,.3]]),.3)
 for(const s of [-1,1])box(p,satin,s*13.4,28.4,69.6,.5,1.8,1,.15)
 box(p,satin,0,24.4,69.4,6.6,1.8,1.6,.3);box(p,satin,0,26,69.6,1,2.4,1.4,.2)
 const plate=mesh(p,new T.PlaneGeometry(2.7,3.2),art.shield,-10.2,26,69.96);plate.castShadow=false
}

export function buildBrackenback(b,model,paint,lamp){
 paint.side=T.DoubleSide;paint.metalness=0
 const art=artwork(),p=group(b);p.scale.setScalar(model.mm)
 shellBody(p,paint,lamp,art);bonnet(p,paint,art);grille(p,paint);fenders(p,paint);screen(p,paint)
 lamps(p);racks(p,art);ladder(p);bumpers(p,art)
 // Full-size spare on the tailgate.
 box(p,satin,0,43,69.4,9,9,3.6,.8)
 const spare=trailWheel();spare.position.set(0,43.4,76.4);spare.rotation.z=.2;p.add(spare)
 disc(p,dark,0,43.4,75,7.6,1,40)
 disc(p,hardware,0,43.4,81.6,1.5,.7,20);box(p,dark,0,43.4,82,1.7,.35,.1);box(p,dark,0,43.4,82,.35,1.7,.1)
}

// ---- Wheel ------------------------------------------------------------------
// Trail tire, 34 x 12.5 x 16 mm, on a gray wheel with slots.
// Local +Z faces out.
export function trailWheel(){
 const w=new T.Group()
 const lathe=(m,profile,n=64)=>{const a=mesh(w,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n),m);a.rotation.x=PI/2;return a}
 lathe(tireRubber,[[8,-4.8],[8.8,-5.5],[10.6,-5.95],[12.6,-5.9],[14.2,-5.2],[15.3,-3.9],[15.75,-2.2],[15.85,0],[15.75,2.2],[15.3,3.9],[14.2,5.2],[12.6,5.9],[10.6,5.95],[8.8,5.5],[8.2,5]])
 const N=24,blocks=[]
 // Chamfered rubber block with no underside, standing on the carcass.
 const block=(points,depth=1.7,edge=.22)=>{
  const {shape}=outline(points).extractPoints(1),n=shape.length
  if(T.ShapeUtils.isClockWise(shape))shape.reverse()
  const inset=shape.map((v,i)=>{
   const a=shape[(i+n-1)%n],b=shape[(i+1)%n],x=b.y-a.y,y=a.x-b.x,l=hypot(x,y)||1
   return new T.Vector2(v.x-x/l*edge,v.y-y/l*edge)
  })
  const xyz=[],put=(v,z)=>xyz.push(v.x,v.y,z)
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(inset,[]))for(const i of [a,b,c])put(inset[i],0)
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   for(const [A,za,B,zb] of [[shape,-edge,inset,0],[shape,-depth,shape,-edge]]){put(A[i],za);put(A[j],za);put(B[j],zb);put(A[i],za);put(B[j],zb);put(B[i],zb)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2))
  g.computeVertexNormals();return g
 }
 const place=(g,a,turn)=>blocks.push((turn?g.clone().rotateY(PI):g.clone()).rotateZ(a))
 // Two hooked center blocks and a split shoulder block per pitch and side.
 const twist=points=>points.map(([x,z])=>[-x,z,.35]),knob=points=>points.map(([x,z])=>[x,z,.35])
 const one=[[-1.3,.2],[.1,-.6],[1.3,.1],[.9,1.05],[1.45,1.9],[.4,2.95],[-1.1,2.6],[-.7,1.5],[-1.45,1.05]]
 const two=[[-1.3,.2],[-.1,-.1],[1.2,.3],[1.35,1.5],[1.15,3.3],[-1.15,3.3],[-1.4,1.6]]
 // Shape y runs outward across the tread; the shoulder row leans over the edge.
 const lay=(g,lean,z,r)=>g.rotateX(PI/2).scale(1,-1,1).rotateX(lean).translate(0,r,z)
 const flip=g=>{const a=g.attributes.position;for(let i=0;i<a.count;i+=3){const v=[a.getX(i+1),a.getY(i+1),a.getZ(i+1)];a.setXYZ(i+1,a.getX(i+2),a.getY(i+2),a.getZ(i+2));a.setXYZ(i+2,...v)}g.computeVertexNormals();return g}
 const inner=[knob(one),twist(one)].map(v=>flip(lay(block(v),.05,0,17))),outer=[knob(two),twist(two)].map(v=>flip(lay(block(v),.36,2.75,16.85)))
 for(let i=0;i<N;i++)for(const half of [0,1]){
  const a=(i+half*.5)*tau/N
  place(inner[i%2],a+.03*(i%2),half);place(outer[i%2],a+tau/N*.36,half)
 }
 // Curved talons run from the shoulder blocks down the sidewall, in pairs.
 const talon=k=>block([[-1.1,1.7],[1.1,1.7],[k*1.1,.2],[k*1.05,-1.1],[k*.75,-2],[-k*.25,-1.3,.5],[-k*1.1,.2,.4]],.9,.2)
 const pair=[talon(1),talon(-1)]
 for(let i=0;i<N;i++)for(const s of [-1,1]){
  const g=pair[i%2].clone().translate(0,0,.6).rotateX(-.62).translate(0,14.35,5.1)
  if(s<0)g.rotateY(PI)
  g.rotateZ((i+(s<0?.5:0)+.36)*tau/N)
  blocks.push(g)
 }
 mesh(w,mergeGeometries(blocks),lugRubber)
 mesh(w,new T.RingGeometry(9.2,12.2,64,1),artwork().tire,0,0,6.02).castShadow=false
 // Barrel, slotted face, bolt ring and the flanged lock nut.
 lathe(satin,[[8.1,-5],[7.7,-4.5],[6.9,-4],[6.8,4]],48)
 const face=new T.Shape();face.absarc(0,0,6.75,0,tau,false)
 for(let i=0;i<8;i++){
  const a=i*tau/8,q=(t,r)=>[(5.3+r)*cos(a)-t*sin(a),(5.3+r)*sin(a)+t*cos(a)]
  face.holes.push(outline([[...q(-1.25,-.62),.55],[...q(1.25,-.62),.55],[...q(1.25,.62),.55],[...q(-1.25,.62),.55]],T.Path))
 }
 mesh(w,new T.ExtrudeGeometry(face,{depth:.6,bevelThickness:.15,bevelSize:.15,bevelOffset:-.15,bevelSegments:1,curveSegments:40}),rimGray,0,0,4.7)
 lathe(rimGray,[[8.85,5.3],[8.8,6.05],[8.55,6.3],[8.1,6.15],[7.9,5.75],[6.35,5.5],[6.2,4.6]])
 lathe(rimGray,[[4.45,5.3],[4.3,5.7],[3.6,5.75],[3.45,5.55],[3.05,5.55],[2.95,5.85],[2.3,5.85],[2.15,5.3],[2.1,3.4]],48)
 disc(w,dark,0,0,3.6,2.2,.3,24)
 const domed=new T.SphereGeometry(.3,8,4,0,tau,0,PI/2).rotateX(PI/2)
 for(let i=0;i<18;i++){const a=(i+.5)*tau/18;mesh(w,domed,rimGray,7.12*cos(a),7.12*sin(a),5.6)}
 for(let i=0;i<8;i++){const a=(i+.5)*tau/8;mesh(w,domed,rimGray,3.9*cos(a),3.9*sin(a),5.66).scale.setScalar(.7)}
 disc(w,hardware,0,0,4.6,1.95,.5,24);disc(w,hardware,0,0,5.6,1.45,2,6);disc(w,hardware,0,0,6.6,.6,.6,12)
 return bake(w)
}
