// Race parts that bolt onto every vehicle: wheels, rear and front. Drawn in world
// units above the ground at rest, from measured mounting points on each body.
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mat,texture,group,mesh,bake} from './vehicle.js'
import {palette,KIT} from './tuning.js'
import {kindOf} from './raceparts.js'
const {PI,sin,cos,sign,max,min,abs,hypot}=Math,tau=2*PI
const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)

// Mounting points: deck and hood are [height, z], tail and nose are [height, z, half width].
// load is where cargo sits, wing how high a truggy wing stands over its mount.
const mounts={
 'gymkhana-sti':{deck:[.735,1.36,.6],tail:[.27,1.6,.5],nose:[.13,-1.6,.7],face:[.4,-1.68],hood:[.655,-.98]},
 'apex-27':{deck:[.588,1.0,.52],tail:[.22,1.12,.4],nose:[.165,-1.13,.55],face:[.34,-1.21],hood:[.535,-.72]},
 'mg-midget-1972':{deck:[.655,1.24,.5],tail:[.24,1.4,.38],nose:[.2,-1.36,.56],face:[.42,-1.53],hood:[.672,-.82]},
 'summit-01':{deck:[1.88,1.12,.6,.3],load:[1.9,.42,.5],whips:[1.9,1.2,.5],tail:[.56,1.5,.5],nose:[.52,-1.66,.78],face:[.82,-1.72],hood:[1.255,-1.08]},
 'cj5-1976':{deck:[1.475,1.12,.46,.24],load:[1.49,.86,.42],whips:[.84,1.36,.52],tail:[.62,1.34,.4],nose:[.6,-1.32,.62],face:[.86,-1.34],hood:[1.05,-.8]},
 'scx30-rubicon':{deck:[1.31,1.12,.44,.24],load:[1.385,.66,.42],whips:[1.3,1.12,.43],tail:[.5,1.34,.42],nose:[.55,-1.39,.55],face:[.74,-1.45],hood:[.95,-.8]},
 'scx30-k10':{deck:[.86,1.22,.46,.62],load:[1.0,.86,.42],whips:[1.1,1.45,.5],tail:[.62,1.52,.45],nose:[.63,-1.46,.6],face:[.9,-1.5],hood:[1.085,-.9]},
 'sportsman-570':{deck:[1.2,.98,.4,.36],load:[1.2,.86,.36],whips:[1.12,1.1,.4],tail:[.62,1.12,.3],nose:[.55,-1.2,.4],face:[.82,-1.3],hood:[1.13,-.88]},
 'tall-order':{deck:[1.4,0.93,0.47,0.34],load:[1.4,0.84,0.41],whips:[1.4,1.15,0.47],tail:[0.93,1.34,0.42],nose:[0.93,-1.42,0.42],face:[1.15,-1.42],hood:[1.36,-1.12]},
 'skitter-8':{deck:[.62,.93,.3],tail:[.18,.93,.24],nose:[.17,-1.02,.3],face:[.32,-.98],hood:[.42,-.45]},
 'clay-comet':{deck:[.5,.95,.24],tail:[.28,1.18,.24],nose:[.25,-1.03,.28],face:[.36,-1.0],hood:[.56,-.5]},
 'cragjack':{deck:[1.21,1.06,.34,.3],load:[1.6,.05,.25],whips:[1.2,1.17,.22],tail:[.85,1.24,.22],nose:[.92,-1.28,.24],face:[1.04,-1.3],hood:[1.14,-.95]},
 'dust-baron':{deck:[1.3,1.42,.5,.3],load:[1.27,1.0,.4],whips:[1.28,1.5,.62],tail:[.78,1.72,.45],nose:[.68,-1.7,.55],face:[.92,-1.7],hood:[1.25,-1.0]},
 'kdx200-1987':{}
}

// ---- Finishes -------------------------------------------------------------------
let M
function materials(){
 if(M)return M
 const weave=texture(64,64,(c,w)=>{
  c.fillStyle='#0b0c0e';c.fillRect(0,0,w,w)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const warp=(i+j)%4<2,g=warp?c.createLinearGradient(i*16,0,i*16+16,0):c.createLinearGradient(0,j*16,0,j*16+16)
   g.addColorStop(0,'#15171a');g.addColorStop(.5,warp?'#474c53':'#2c3035');g.addColorStop(1,'#15171a')
   c.fillStyle=g;c.fillRect(i*16+.5,j*16+.5,15,15)
  }
 })
 weave.wrapS=weave.wrapT=T.RepeatWrapping
 const lamp=texture(128,128,(c,w)=>{
  const g=c.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'#fffdf2');g.addColorStop(.45,'#ffeeb8');g.addColorStop(1,'#d8b562')
  c.fillStyle=g;c.fillRect(0,0,w,w);c.strokeStyle='#a87c2a66';c.lineWidth=2
  for(let i=4;i<128;i+=9){c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.stroke()}
 })
 const flag=texture(256,160,(c,w,h)=>{for(let i=0;i<8;i++)for(let j=0;j<5;j++){c.fillStyle=(i+j)%2?'#f2f0ea':'#141518';c.fillRect(i*32,j*32,32,32)}})
 M={
  carbon:new T.MeshPhysicalMaterial({color:0xffffff,map:weave,metalness:.12,roughness:.5,clearcoat:.7,clearcoatRoughness:.16}),
  rubber:mat(0x1b1b1d,0,.86),tread:mat(0x242426,0,.93),shoulder:mat(0x111113,0,.7),
  gold:mat(0xcf9a3c,.88,.27),chrome:mat(0xe4e8ea,.97,.1),alloy:mat(0xa9afb4,.88,.3),dark:mat(0x303438,.8,.36),black:mat(0x131416,.25,.45),
  white:mat(0xefefea,.02,.4),nylon:mat(0xf3f1e8,0,.5),yellow:mat(0xf6d21f,0,.48),cream:mat(0xd9d2bb,.3,.42),
  red:mat(0xd22420,.72,.3),blue:mat(0x1e5fd0,.8,.28),purple:mat(0x6b3fc4,.8,.28),orange:mat(0xff6a1e,.55,.32),
  foam:mat(0x24262a,0,1),canvas:mat(0x5c6247,0,.95),strap:mat(0xc7541c,0,.8),wire:[mat(0x1c55c8,0,.45),mat(0xe0b414,0,.45),mat(0xd8d8d2,0,.45)],
  lens:new T.MeshBasicMaterial({map:lamp}),brake:new T.MeshBasicMaterial({color:0xff351a}),flag:mat(0xffffff,0,.8,{map:flag,side:T.DoubleSide}),
  paint:new T.MeshPhysicalMaterial({color:0xffffff,clearcoat:1,clearcoatRoughness:.05,roughness:.3,metalness:.2})
 }
 for(const [name,m] of Object.entries(M))if(m.isMaterial)m.name=name
 return M
}
// Carbon weave at one size on every face, whatever the part.
function weaveScale(root){
 for(const o of root.children){
  if(o.material!==M.carbon)continue
  const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i+=3){
   const a=[0,0,0]
   for(let k=0;k<3;k++){a[0]+=abs(n.getX(i+k));a[1]+=abs(n.getY(i+k));a[2]+=abs(n.getZ(i+k))}
   const axis=a.indexOf(max(...a))
   for(let k=i;k<i+3;k++){uv[k*2]=(axis?p.getX(k):p.getZ(k))/.055;uv[k*2+1]=(axis===1?p.getZ(k):p.getY(k))/.055}
  }
  o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
 return root
}

// ---- Small shapes ---------------------------------------------------------------
const box=(p,m,x,y,z,w,h,d,r=0)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,2,min(r,w/2.01,h/2.01,d/2.01)):new T.BoxGeometry(w,h,d),m,x,y,z)
// Cylinder along z.
const rod=(p,m,x,y,z,r,d,n=24,r2=r)=>{const o=mesh(p,new T.CylinderGeometry(r2,r,d,n),m,x,y,z);o.rotation.x=PI/2;return o}
const across=(p,m,x,y,z,r,d,n=20)=>{const o=mesh(p,new T.CylinderGeometry(r,r,d,n),m,x,y,z);o.rotation.z=PI/2;return o}
const hoop=(p,m,x,y,z,r,t,n=48)=>mesh(p,new T.TorusGeometry(r,t,8,n),m,x,y,z)
const pipe=(p,m,r,...pts)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)),false,'centripetal'),pts.length===2?1:pts.length*7,r,12),m)
const strut=(p,m,r,a,b)=>pipe(p,m,r,a,b)
const nut=(p,m,x,y,z,r,axis='z')=>{const o=mesh(p,new T.CylinderGeometry(r,r,r*1.1,6),m,x,y,z);if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2;return o}
// A flat plate from an outline of [a,b] points, with rounded corners and a fine bevel.
function plate(p,m,points,depth,{round=.02,bevel=.003,holes=[]}={}){
 const s=new T.Shape(),n=points.length
 points.forEach(([x,y],i)=>{
  const a=points[(i+n-1)%n],b=points[(i+1)%n],la=hypot(a[0]-x,a[1]-y),lb=hypot(b[0]-x,b[1]-y),r=min(round,la/2,lb/2)
  const from=[x+(a[0]-x)*r/la,y+(a[1]-y)*r/la],to=[x+(b[0]-x)*r/lb,y+(b[1]-y)*r/lb]
  i?s.lineTo(...from):s.moveTo(...from);s.quadraticCurveTo(x,y,...to)
 })
 s.closePath()
 for(const [x,y,r] of holes){const h=new T.Path();h.absarc(x,y,r,0,tau,true);s.holes.push(h)}
 return mesh(p,new T.ExtrudeGeometry(s,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:10}),m)
}
// Plate in the side view: points are [z, height], x is the middle of its thickness.
const side=(p,m,x,points,depth,options)=>{const o=plate(p,m,points.map(([z,y])=>[-z,y]),depth,options);o.rotation.y=PI/2;o.position.x=x-depth/2;return o}
// Wing section swept over the span. `shape(x)` may lift or move it along the way.
function foil(p,m,{span,y,z,chord,thick=.1,camber=.09,tilt=.1,shape=()=>({}),steps=24}){
 const n=26,pos=[],ix=[]
 for(let i=0;i<=steps;i++){
  const x=(i/steps-.5)*span,{up=0,back=0,twist=0,size=1}=shape(x/(span/2)),c=chord*size,t=tilt+twist
  for(let j=0;j<=n;j++){
   const a=j/n*tau,u=(1+cos(a))/2,h=(sign(sin(a))*thick*1.45*(1.03*Math.sqrt(u)-.44*u-1.2*u*u+.61*u**3)-camber*4*u*(1-u))*c,v=(u-.5)*c
   pos.push(x,y+up+h*cos(t)+v*sin(t),z+back+v*cos(t)-h*sin(t))
   if(i&&j){const k=i*(n+1)+j;ix.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}
  }
 }
 // Close both ends.
 for(const i of [0,steps]){
  const at=i*(n+1),c=pos.length/3
  let Y=0,Z=0;for(let j=0;j<n;j++){Y+=pos[(at+j)*3+1]/n;Z+=pos[(at+j)*3+2]/n}
  pos.push(pos[at*3],Y,Z)
  for(let j=0;j<n;j++)i?ix.push(c,at+j,at+j+1):ix.push(c,at+j+1,at+j)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix)
 const flat=g.toNonIndexed(),smooth=g.clone();smooth.computeVertexNormals()
 // Smooth over the surface, sharp at the ends.
 const cap=n*2*steps*3,nor=new Float32Array(flat.attributes.position.count*3)
 flat.computeVertexNormals()
 for(let i=0;i<ix.length;i++)for(let k=0;k<3;k++)nor[i*3+k]=i<cap?smooth.attributes.normal.array[ix[i]*3+k]:flat.attributes.normal.array[i*3+k]
 flat.setAttribute('normal',new T.BufferAttribute(nor,3));flat.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(ix.length*2),2))
 return mesh(p,flat,m)
}
// Words on a thin sheet, facing +z.
function words(p,text,w,h,color,background=null,font='italic 900'){
 const map=texture(512,Math.round(512*h/w),(c,W,H)=>{
  if(background){c.fillStyle=background;c.fillRect(0,0,W,H)}
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font=font+' '+H*.78+'px "Arial Narrow",Arial,sans-serif';c.fillText(text,W/2,H*.54,W*.92)
 })
 const o=mesh(p,new T.PlaneGeometry(w,h),mat(0xffffff,.02,.5,{map,transparent:!background,depthWrite:!!background,polygonOffset:true,polygonOffsetFactor:-1}));o.castShadow=false
 return o
}
// Threaded turnbuckle with ball ends, the way RC linkages look.
function turnbuckle(p,m,a,b,r=.008){
 strut(p,m.alloy,r,a,b)
 const at=k=>a.map((v,i)=>v+(b[i]-v)*k)
 strut(p,m.blue,r*1.7,at(.38),at(.62))
 for(const e of [a,b])mesh(p,new T.SphereGeometry(r*2.1,14,10),m.black,...e)
}

// ---- Wheels ---------------------------------------------------------------------
// Local +z faces outward. R is the tire radius, W its width, rim the rim radius.
const sidewalls=new Map()
function sidewall(w,text,color,R,rim,z){
 const key=text+color+(rim/R).toFixed(2)
 if(!sidewalls.has(key))sidewalls.set(key,mat(0xffffff,0,.75,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,map:texture(1024,1024,c=>{
  const mid=(R+rim)/2/R*512,size=(R-rim)/R*512*.42
  c.translate(512,512);c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px Arial,sans-serif'
  for(let k=0;k<2;k++){
   const step=size*.82/mid
   ;[...text].forEach((l,i)=>{c.save();c.rotate((i-(text.length-1)/2)*step);c.fillText(l,0,-mid);c.restore()})
   c.rotate(PI)
  }
 })}))
 const m=sidewalls.get(key)
 for(const s of [1,-1]){const o=mesh(w,new T.RingGeometry(rim*1.02,R*.985,72,1),m,0,0,s*z);if(s<0)o.rotation.y=PI;o.castShadow=false}
}
function carcass(w,m,R,W,rim,round=.3){
 const h=W/2,c=min(h*.9,(R-rim)*round*1.6),pts=[[rim*.97,-h*.8],[rim*1.02,-h*.92],[(R+rim)/2,-h],[R-c,-h*.98]]
 for(let i=1;i<=6;i++){const a=i/6*PI/2;pts.push([R-c+c*sin(a),-h*.98+c*(1-cos(a))])}
 const mirror=pts.slice().reverse().map(([r,z])=>[r,-z])
 mesh(w,new T.LatheGeometry([...pts,...mirror].map(q=>new T.Vector2(...q)),72),m.rubber).rotation.x=PI/2
 // Mold lines beside the bead and at the shoulder.
 for(const s of [-1,1]){hoop(w,m.shoulder,0,0,s*h*.95,rim*1.045,R*.008,64);hoop(w,m.shoulder,0,0,s*h*.985,R-c*1.08,R*.006,64)}
}
// Tread blocks with tapered sides: [angle steps, rows of {z, w, l, turn, shift}].
function lugs(w,m,R,count,rows,high,taper=.78){
 for(let i=0;i<count;i++)for(const {z,wide,long,turn=0,shift=0,drop=0,m:mm=m.tread} of rows){
  const a=group(w);a.rotation.z=(i+shift)*tau/count
  const g=new T.CylinderGeometry(Math.SQRT1_2*taper,Math.SQRT1_2,1,4,1).toNonIndexed();g.rotateY(PI/4);g.computeVertexNormals()
  const o=mesh(a,g,mm,0,R-drop-high*.1,z);o.scale.set(long,high*1.2,wide);o.rotation.set(drop?sign(z)*-.55:0,turn,0)
  o.rotation.order='YXZ'
 }
}
// Open barrel with a stepped lip, a drilled brake disc behind it and a center nut.
function barrel(w,m,face,rim,W,{lip=face,brake=true,nutColor=m.red}={}){
 const h=W/2
 mesh(w,new T.LatheGeometry([[rim*.98,h*.9],[rim*1.035,h*.96],[rim*1.03,h*1.02],[rim*.955,h*1.02],[rim*.93,h*.9],[rim*.92,h*.3],[rim*.84,h*.1],[rim*.84,-h*.7],[rim*.98,-h*.86]].map(q=>new T.Vector2(...q)),72),lip).rotation.x=PI/2
 rod(w,m.black,0,0,-h*.55,rim*.86,h*.1,48)
 if(brake){
  rod(w,m.alloy,0,0,-h*.18,rim*.66,h*.08,48)
  for(let i=0;i<20;i++)for(const r of [.5,.6])rod(w,m.black,rim*r*cos((i+r*8)*tau/20),rim*r*sin((i+r*8)*tau/20),-h*.13,rim*.018,h*.05,8)
  box(w,m.red,rim*.62,0,-h*.14,rim*.3,rim*.42,h*.3,rim*.05)
 }
 rod(w,m.dark,0,0,h*.2,rim*.2,h*.9,32)
 nut(w,nutColor,0,0,h*.78,rim*.13);rod(w,m.alloy,0,0,h*.92,rim*.055,h*.22,16)
}
const spoke=(w,m,points,depth,z,a,bevel)=>{const s=group(w);s.rotation.z=a;const o=plate(s,m,points,depth,{round:.012,bevel});o.position.z=z;return s}
function studs(w,m,count,r,z,size){for(let i=0;i<count;i++){const a=i*tau/count;nut(w,m,r*sin(a),r*cos(a),z,size)}}
const rims={
 // Two layers of thin spokes that cross, bolted to a polished lip.
 mesh(w,m,rim,W){
  barrel(w,m,m.gold,rim,W,{lip:m.chrome});const h=W/2
  for(let i=0;i<14;i++)for(const s of [-1,1]){
   const a=group(w);a.rotation.z=i*tau/14
   const o=box(a,m.gold,s*rim*.1,rim*.56,h*.55,rim*.055,rim*.78,h*.16,.004);o.rotation.z=s*.27;o.rotation.x=.12
  }
  rod(w,m.gold,0,0,h*.55,rim*.27,h*.24,40);hoop(w,m.gold,0,0,h*.62,rim*.9,rim*.035);studs(w,m.alloy,28,rim*.9,h*.7,rim*.022)
 },
 // Five concave spokes.
 five(w,m,rim,W,face=m.chrome){
  barrel(w,m,face,rim,W);const h=W/2
  for(let i=0;i<5;i++){
   const s=spoke(w,face,[[-rim*.12,rim*.1],[-rim*.1,rim*.5],[-rim*.2,rim*.95],[rim*.2,rim*.95],[rim*.1,rim*.5],[rim*.12,rim*.1]],h*.2,h*.42,i*tau/5,h*.05)
   s.children[0].rotation.x=.09
   box(s,m.dark,0,rim*.56,h*.64,rim*.05,rim*.5,h*.05,.004).rotation.x=.09
   rod(s,m.black,0,rim*.2,h*.74,rim*.035,h*.1,12)
  }
  rod(w,face,0,0,h*.52,rim*.27,h*.34,40)
 },
 // Ten twin spokes, rally white.
 ten(w,m,rim,W){
  barrel(w,m,m.white,rim,W);const h=W/2
  for(let i=0;i<10;i++)for(const s of [-1,1]){
   const a=group(w);a.rotation.z=i*tau/10
   const o=box(a,m.white,s*rim*.075,rim*.57,h*.56,rim*.07,rim*.76,h*.22,.006);o.rotation.z=-s*.07;o.rotation.x=.1
  }
  rod(w,m.white,0,0,h*.56,rim*.3,h*.3,40);studs(w,m.alloy,5,rim*.2,h*.76,rim*.04)
 },
 // One-piece molded race dish with a big anodized hex.
 dish(w,m,rim,W,face=m.yellow){
  const h=W/2
  mesh(w,new T.LatheGeometry([[0,h*.36],[rim*.24,h*.36],[rim*.3,h*.2],[rim*.52,h*.12],[rim*.76,h*.3],[rim*.92,h*.74],[rim*.97,h*1.0],[rim*1.04,h*1.0],[rim*1.02,h*.84],[rim*.98,-h*.86],[0,-h*.8]].map(q=>new T.Vector2(...q)),72),face).rotation.x=PI/2
  for(let i=0;i<3;i++){const a=i*tau/3;rod(w,m.black,rim*.66*sin(a),rim*.66*cos(a),h*.2,rim*.05,h*.1,16)}
  for(let i=0;i<12;i++){const a=group(w);a.rotation.z=i*tau/12;const o=box(a,face,0,rim*.42,h*.17,rim*.03,rim*.26,h*.1);o.rotation.x=.1}
  nut(w,m.blue,0,0,h*.62,rim*.24);rod(w,m.alloy,0,0,h*.8,rim*.09,h*.4,20)
 },
 // Flat carbon cover with five slots and a bolted ring.
 aero(w,m,rim,W){
  const h=W/2;barrel(w,m,m.dark,rim,W,{brake:false,nutColor:m.orange})
  const s=new T.Shape();s.absarc(0,0,rim*.93,0,tau)
  for(let i=0;i<5;i++){
   const a=i*tau/5,q=new T.Path(),r=rim*.74,d=.3;q.absarc(0,0,r+rim*.05,a-d,a+d,false);q.absarc(0,0,r-rim*.05,a+d,a-d,true);q.closePath();s.holes.push(q)
  }
  mesh(w,new T.ExtrudeGeometry(s,{depth:h*.1,bevelThickness:h*.03,bevelSize:h*.03,bevelSegments:2,curveSegments:48}),m.carbon,0,0,h*.72)
  hoop(w,m.orange,0,0,h*.86,rim*.93,rim*.02,64);studs(w,m.alloy,15,rim*.86,h*.88,rim*.03);rod(w,m.dark,0,0,h*.88,rim*.24,h*.12,40)
  nut(w,m.orange,0,0,h*1.0,rim*.14)
 },
 // Beadlock: a thick ring clamps the tire with a circle of bolts.
 lock(w,m,rim,W){
  const h=W/2;barrel(w,m,m.dark,rim,W,{nutColor:m.orange})
  for(let i=0;i<6;i++){
   const s=spoke(w,m.dark,[[-rim*.15,rim*.12],[-rim*.09,rim*.44],[-rim*.22,rim*.92],[rim*.22,rim*.92],[rim*.09,rim*.44],[rim*.15,rim*.12]],h*.18,h*.48,i*tau/6,h*.05)
   box(s,m.orange,0,rim*.62,h*.72,rim*.05,rim*.3,h*.05,.004)
  }
  const ring=new T.Shape();ring.absarc(0,0,rim*1.1,0,tau);const hole=new T.Path();hole.absarc(0,0,rim*.88,0,tau,true);ring.holes.push(hole)
  mesh(w,new T.ExtrudeGeometry(ring,{depth:h*.08,bevelThickness:h*.03,bevelSize:h*.03,bevelSegments:2,curveSegments:48}),m.orange,0,0,h*.98)
  studs(w,m.chrome,18,rim*.99,h*1.12,rim*.045);rod(w,m.dark,0,0,h*.54,rim*.28,h*.36,40)
 },
 // Pressed steel with a ring of round holes and a hub cap.
 steel(w,m,rim,W){
  const h=W/2,face=m.cream;barrel(w,m,face,rim,W,{brake:false})
  mesh(w,new T.LatheGeometry([[0,h*.72],[rim*.34,h*.72],[rim*.46,h*.44],[rim*.7,h*.5],[rim*.86,h*.24],[rim*.94,h*.3],[rim*.94,h*.1],[0,h*.1]].map(q=>new T.Vector2(...q)),72),face).rotation.x=PI/2
  for(let i=0;i<10;i++){const a=i*tau/10;rod(w,m.black,rim*.68*sin(a),rim*.68*cos(a),h*.48,rim*.075,h*.08,20);hoop(w,face,rim*.68*sin(a),rim*.68*cos(a),h*.52,rim*.082,rim*.013,20)}
  mesh(w,new T.SphereGeometry(rim*.27,32,12,0,tau,0,PI/2),m.chrome,0,0,h*.7).rotation.x=PI/2
  studs(w,m.alloy,5,rim*.4,h*.68,rim*.045);hoop(w,m.red,0,0,h*1.0,rim*.97,rim*.018,64)
 }
}
// Motorcycle rims are seen from both sides, so they are built symmetric about z.
function hoopRim(w,m,face,rim,W){
 const h=W*.36
 mesh(w,new T.LatheGeometry([[rim*1.03,-h],[rim*.99,-h*1.1],[rim*.95,-h*.5],[rim*.9,0],[rim*.95,h*.5],[rim*.99,h*1.1],[rim*1.03,h]].map(q=>new T.Vector2(...q)),72),face).rotation.x=PI/2
 rod(w,m.dark,0,0,0,rim*.16,W*1.1,28);for(const s of [-1,1])rod(w,face,0,0,s*W*.42,rim*.2,W*.1,32)
 // Brake disc on one side, sprocket on the other.
 for(const [s,r] of [[-1,.36],[1,.4]]){hoop(w,m.alloy,0,0,s*W*.52,rim*r,rim*.045,48).scale.z=.25;for(let i=0;i<5;i++){const a=group(w);a.rotation.z=i*tau/5;box(a,m.alloy,0,rim*(r+.16)/2,s*W*.52,rim*.05,rim*(r-.12),W*.05)}}
}
function wires(w,m,rim,W){
 for(let i=0;i<36;i++){
  const s=i%2?1:-1,a=i*tau/36,b=a+(i%4<2?1:-1)*.62
  strut(w,m.chrome,rim*.007,[rim*.17*cos(b),rim*.17*sin(b),s*W*.4],[rim*.93*cos(a),rim*.93*sin(a),0])
 }
}
const bikeRims={
 wire(w,m,rim,W,face){hoopRim(w,m,face,rim,W);wires(w,m,rim,W)},
 five(w,m,rim,W){
  hoopRim(w,m,m.white,rim,W)
  for(let i=0;i<5;i++)spoke(w,m.white,[[-rim*.12,rim*.1],[-rim*.04,rim*.55],[-rim*.12,rim*.96],[rim*.06,rim*.96],[rim*.07,rim*.5],[rim*.12,rim*.1]],W*.3,-W*.15,i*tau/5,W*.05)
 },
 aero(w,m,rim,W){
  hoopRim(w,m,m.dark,rim,W)
  for(const s of [-1,1]){mesh(w,new T.LatheGeometry([[0,s*W*.44],[rim*.24,s*W*.42],[rim*.94,s*W*.24]].map(q=>new T.Vector2(...q)),64),dual(m.carbon)).rotation.x=PI/2;hoop(w,m.orange,0,0,s*W*.27,rim*.9,rim*.012,64)}
 }
}
const twins=new Map()
function dual(m){if(!twins.has(m)){const c=m.clone();c.side=T.DoubleSide;twins.set(m,c)}return twins.get(m)}
function buildWheel(kind,index,R,W){
 const m=materials(),w=new T.Group(),bike=kind==='bike'
 let rim=R*(bike?.8:kind==='car'?.68:.56)
 const body=(round,scale=1)=>carcass(w,m,R*scale,W,rim,round)
 if(kind==='car'){
  if(index===1){W*=1.16;body(.32);rims.mesh(w,m,rim,W);sidewall(w,'RIDGELINE SLICK','#f4d23a',R,rim,W*.502);for(const z of [-.24,.24])hoop(w,m.shoulder,0,0,z*W,R*.998,R*.006,72)}
  if(index===2){rim=R*.64;body(.3,.95);lugs(w,m,R*.955,46,range(-2,2,4).map((k,i)=>({z:k*W*.19,wide:W*.085,long:R*.062,shift:i%2*.5})),R*.05);lugs(w,m,R*.93,46,[-1,1].map(s=>({z:s*W*.46,wide:W*.1,long:R*.07,drop:R*.02})),R*.05);rims.dish(w,m,rim,W);sidewall(w,'MINI PIN','#f3f1e8',R*.95,rim,W*.502)}
  if(index===3){rim=R*.8;W*=1.08;body(.5);rims.five(w,m,rim,W);for(const z of [-.27,-.09,.09,.27])hoop(w,m.shoulder,0,0,z*W,R*.998,R*.009,72)}
  if(index===4){rim=R*.76;W*=.94;body(.4);rims.aero(w,m,rim,W);for(const z of [-.2,0,.2])hoop(w,m.shoulder,0,0,z*W,R*.998,R*.009,72)}
  if(index===5){rim=R*.66;W*=1.04;body(.3,.93);lugs(w,m,R*.94,26,[{z:-W*.17,wide:W*.26,long:R*.15,turn:.18},{z:W*.17,wide:W*.26,long:R*.15,turn:-.18,shift:.5}],R*.07,.9);lugs(w,m,R*.9,26,[-1,1].map((s,i)=>({z:s*W*.45,wide:W*.16,long:R*.14,drop:R*.02,shift:i*.5})),R*.07,.9);rims.ten(w,m,rim,W);sidewall(w,'GRAVEL','#f3f1e8',R*.93,rim,W*.502)}
 }else if(!bike){
  if(index===1){W*=1.1;rim=R*.52;body(.36,.9);lugs(w,m,R*.92,20,[{z:-W*.14,wide:W*.3,long:R*.13,turn:.45},{z:W*.14,wide:W*.3,long:R*.13,turn:-.45,shift:.5}],R*.1,.84);lugs(w,m,R*.88,20,[-1,1].map((s,i)=>({z:s*W*.43,wide:W*.26,long:R*.17,drop:R*.02,shift:i*.5+.25})),R*.12,.86);rims.lock(w,m,rim,W)}
  if(index===2){rim=R*.62;body(.3,.94);lugs(w,m,R*.95,34,range(-2,2,4).map((k,i)=>({z:k*W*.19,wide:W*.11,long:R*.08,shift:i%2*.5})),R*.07);lugs(w,m,R*.92,34,[-1,1].map(s=>({z:s*W*.45,wide:W*.12,long:R*.09,drop:R*.02})),R*.07);rims.dish(w,m,rim,W,m.nylon);sidewall(w,'STEP PIN','#ff8a3c',R*.94,rim,W*.502)}
  if(index===3){rim=R*.7;W*=1.04;body(.4,.97);lugs(w,m,R*.965,48,[{z:-W*.32,wide:W*.16,long:R*.1,turn:.3},{z:-W*.11,wide:W*.17,long:R*.1,turn:-.3,shift:.5},{z:W*.11,wide:W*.17,long:R*.1,turn:.3},{z:W*.32,wide:W*.16,long:R*.1,turn:-.3,shift:.5}],R*.035,.94);rims.five(w,m,rim,W)}
  if(index===4){rim=R*.6;W*=.82;body(.4,.97);lugs(w,m,R*.965,42,[{z:-W*.28,wide:W*.2,long:R*.11,turn:.2},{z:0,wide:W*.2,long:R*.1,shift:.5},{z:W*.28,wide:W*.2,long:R*.11,turn:-.2}],R*.04,.92);rims.steel(w,m,rim,W);sidewall(w,'ROAD RUNNER','#f3f1e8',R*.97,rim,W*.502)}
 }else{
  if(index===1){W*=1.35;body(.75);bikeRims.wire(w,m,rim,W,m.orange);for(const z of [-.2,.2])hoop(w,m.shoulder,0,0,z*W,R*.985,R*.004,72)}
  if(index===2){W*=1.1;body(.6,.95);lugs(w,m,R*.95,54,range(-1,1,2).map((k,i)=>({z:k*W*.26,wide:W*.18,long:R*.055,shift:i%2*.5,m:m.rubber})),R*.045);lugs(w,m,R*.915,54,[-1,1].map(s=>({z:s*W*.45,wide:W*.16,long:R*.055,drop:R*.01})),R*.04);bikeRims.wire(w,m,rim,W,m.gold)}
  if(index===3){body(.7);bikeRims.five(w,m,rim,W);hoop(w,m.shoulder,0,0,0,R*.998,R*.005,72)}
  if(index===4){body(.7);bikeRims.aero(w,m,rim,W);hoop(w,m.shoulder,0,0,0,R*.998,R*.005,72)}
 }
 // Scoops across the tread, for loose sand.
 if(index===5&&kind!=='car'){
  if(!bike){W*=1.12;rim=R*.56}
  carcass(w,m,R*.9,W,rim,bike?.5:.24)
  const n=bike?20:14
  for(let i=0;i<n;i++){
   const a=group(w);a.rotation.z=i*tau/n
   for(const s of [-1,1]){const o=box(a,m.tread,0,R*.95,s*W*.235,R*.035,R*.12,W*.5,.004);o.rotation.y=s*.32;const q=box(a,m.tread,-R*.03,R*.91,s*W*.235,R*.05,R*.05,W*.48,.004);q.rotation.y=s*.32}
  }
  bike?bikeRims.wire(w,m,rim,W,m.blue):rims.five(w,m,rim,W,m.gold)
 }
 return weaveScale(bake(w))
}

// ---- Rear -----------------------------------------------------------------------
const rearParts={
 // Hung from above on two curved necks, so the underside stays clean.
 swan(p,m,{deck:[y,z,half]}){
  const Y=y+.29,Z=z+.2,span=half*2.36
  foil(p,m.carbon,{span,y:Y,z:Z,chord:.3,thick:.09,camber:.075,tilt:.1,shape:x=>({up:-.035*x**4,twist:-.07*abs(x)**3})})
  foil(p,m.carbon,{span,y:Y+.075,z:Z+.185,chord:.1,thick:.09,camber:.09,tilt:.52,shape:x=>({up:-.035*x**4})})
  for(const s of [-1,1]){
   side(p,m.carbon,s*half*.42,[[z-.17,y-.015],[z-.02,y-.015],[z+.02,y+.14],[Z-.06,Y+.13],[Z+.07,Y+.115],[Z+.09,Y+.015],[Z-.07,Y+.03],[Z-.08,Y+.06],[z-.05,y+.2]],.013,{round:.05})
   box(p,m.dark,s*half*.42,y+.004,z-.09,.07,.014,.2,.005);for(const d of [-.15,-.03])nut(p,m.gold,s*half*.42+s*.024,y+.016,z+d,.011,'y')
   for(const d of [-.04,.05])nut(p,m.gold,s*(half*.42+.012),Y+.075,Z+d,.012,'x')
   side(p,m.carbon,s*span/2,[[Z-.21,Y-.1],[Z+.25,Y-.11],[Z+.27,Y+.13],[Z+.12,Y+.12],[Z-.2,Y+.045]],.011,{round:.03})
   side(p,m.red,s*(span/2+.007),[[Z-.2,Y+.03],[Z+.25,Y+.1],[Z+.25,Y+.12],[Z+.12,Y+.105],[Z-.19,Y+.04]],.004,{round:.004,bevel:.001})
   const t=words(p,'RIDGELINE',.3,.055,'#f3f1ea');t.position.set(s*(span/2+.0135),Y-.05,Z+.03);t.rotation.y=s*PI/2
   for(const d of [-.13,.1])nut(p,m.gold,s*(span/2+.011),Y+.005,Z+d,.009,'x')
  }
 },
 // The molded nylon wing of a buggy: deep curve, ribs, tall side dams, two posts.
 buggy(p,m,{deck:[y,z,half,rise=.3]},truck){
  const Y=y+rise+.04,Z=z+(truck?.2:.16),span=half*(truck?2.5:2.2),c=truck?.42:.36,skin=truck?m.nylon:m.yellow
  foil(p,skin,{span,y:Y,z:Z,chord:c,thick:.05,camber:.13,tilt:.3})
  foil(p,skin,{span,y:Y+c*.23,z:Z+c*.52,chord:c*.34,thick:.08,camber:.1,tilt:.85})
  for(let i=-4;i<=4;i++)if(i)side(p,skin,i*span/10,[[Z-c*.42,Y-c*.2],[Z-c*.1,Y-c*.1],[Z+c*.3,Y-c*.02],[Z+c*.4,Y+c*.12],[Z+c*.1,Y-c*.02],[Z-c*.4,Y-c*.12]],.006,{round:.01,bevel:.001})
  for(const s of [-1,1]){
   side(p,skin,s*span/2,[[Z-c*.62,Y-c*.36],[Z+c*.45,Y-c*.3],[Z+c*.72,Y+c*.08],[Z+c*.72,Y+c*.46],[Z+c*.35,Y+c*.42],[Z-c*.55,Y+c*.02]],.014,{round:.04})
   for(let i=0;i<4;i++){const o=box(p,skin,s*(span/2+.01),Y-c*.12+i*c*.09,Z+c*(.02+i*.07),.008,.01,c*.66);o.rotation.x=-.34}
   strutPair(p,m,s*half*.36,[z-.1,y-.02],[Z-.03,Y-.05],truck)
  }
  const t=words(p,'RIDGELINE',span*.62,c*.2,'#17181a');t.position.set(0,Y+c*.25,Z+c*.68);t.rotation.set(-.55,0,0)
  for(const s of [-1,1])for(const d of [-.05,.06]){rod(p,m.black,s*half*.36,Y+.012+d*.1,Z+d,.024,.012,18).rotation.x=0;nut(p,m.alloy,s*half*.36,Y+.022+d*.1,Z+d,.012,'y')}
 },
 // A low lip in body color with a carbon edge.
 duck(p,m,{deck:[y,z,half]}){
  const Z=z+.14,span=half*2.06
  foil(p,m.paint,{span,y:y+.05,z:Z-.02,chord:.3,thick:.16,camber:-.02,tilt:.42,shape:x=>({up:-.05*x**4,back:-.09*x*x,size:1-.2*x*x})})
  foil(p,m.carbon,{span:span*.98,y:y+.125,z:Z+.12,chord:.07,thick:.12,camber:0,tilt:.62,shape:x=>({up:-.052*x**4,back:-.115*x*x})})
  box(p,m.black,0,y+.012,Z-.03,span*.7,.03,.2,.01)
  box(p,m.brake,0,y+.052,Z+.145,.24,.014,.01,.004)
 },
 // Two decks between full-height plates, time attack style.
 twin(p,m,{deck:[y,z,half,rise=.24]},truck){
  const Y=y+rise,Z=z+.2,span=half*(truck?2.3:2.24),c=truck?.34:.28
  foil(p,m.carbon,{span,y:Y,z:Z,chord:c,camber:.08,tilt:.12});foil(p,m.carbon,{span,y:Y+.22,z:Z+.08,chord:c*.92,camber:.09,tilt:.2})
  foil(p,m.orange,{span,y:Y+.29,z:Z+.08+c*.6,chord:c*.32,camber:.09,tilt:.6})
  for(const s of [-1,1]){
   side(p,m.carbon,s*span/2,[[Z-c*.7,Y-.08],[Z+c*.8,Y-.08],[Z+.09+c*.95,Y+.12],[Z+.1+c*.95,Y+.36],[Z+.02,Y+.3],[Z-c*.6,Y+.1]],.012,{round:.04})
   const t=words(p,'01',.13,.13,'#ff7428');t.position.set(s*(span/2+.0125),Y+.1,Z+.12);t.rotation.y=s*PI/2
   for(const [a,b] of [[-.1,0],[.12,0],[0,.22],[.2,.235]])nut(p,m.gold,s*(span/2+.012),Y+b,Z+a,.01,'x')
   strutPair(p,m,s*half*.42,[z-.08,y-.02],[Z-.02,Y-.02],truck)
   turnbuckle(p,m,[s*half*.42,y+.01,z-.24],[s*half*.42,Y-.01,Z-c*.36],.007)
  }
  box(p,m.carbon,0,Y+.11,Z+.05,.008,.2,c*.8)
 },
 // Two rails to a pair of small wheels just off the ground.
 wheelie(p,m,{tail:[y,z,half]}){
  const w=min(half,.36),Z=z+.62,Y=.075
  for(const s of [-1,1]){
   strut(p,m.chrome,.016,[s*w*.55,y+.1,z-.14],[s*w,Y+.02,Z]);strut(p,m.chrome,.013,[s*w*.7,y-.06,z-.12],[s*w*.92,Y+.02,Z-.08])
   for(const k of [.35,.68])strut(p,m.chrome,.009,[s*w*(.55+.45*k),y+.1+(Y-y-.08)*k,z-.14+.76*k],[s*w*(.7+.22*k),y-.06+(Y+.08-y)*k,z-.12+.66*k])
   const x=s*(w+.045);across(p,m.rubber,x,Y,Z,.062,.05,32);across(p,m.orange,x,Y,Z,.038,.054,24);across(p,m.alloy,x+s*.03,Y,Z,.012,.02,12)
   const ring=hoop(p,m.shoulder,x,Y,Z,.056,.012,32);ring.rotation.y=PI/2
   box(p,m.dark,s*w*.55,y+.1,z-.14,.05,.07,.06,.01);nut(p,m.gold,s*(w*.55+.03),y+.1,z-.14,.014,'x')
  }
  across(p,m.chrome,0,Y,Z,.011,w*2+.08);strut(p,m.chrome,.01,[-w*.78,(y+Y)/2+.05,z+.22],[w*.78,(y+Y)/2+.05,z+.22]);strut(p,m.chrome,.008,[-w*.8,(y+Y)/2+.03,z+.26],[w*.95,Y+.03,Z-.06]);strut(p,m.chrome,.008,[w*.8,(y+Y)/2+.03,z+.26],[-w*.95,Y+.03,Z-.06])
 },
 // A strapped-down crate, fuel can and rolled tarp.
 load(p,m,{load:[y,z,half]}){
  const w=half*2
  for(const s of [-1,1]){strut(p,m.alloy,.014,[s*half,y+.03,z-.32],[s*half,y+.03,z+.32]);strut(p,m.alloy,.012,[s*half,y+.12,z-.32],[s*half,y+.12,z+.32]);for(const d of [-.32,0,.32])strut(p,m.alloy,.01,[s*half,y,z+d],[s*half,y+.12,z+d])}
  for(const d of [-.32,.32])for(const h of [.03,.12])across(p,m.alloy,0,y+h,z+d,.012,w)
  for(let i=-3;i<=3;i++)box(p,m.dark,0,y+.024,z+i*.09,w,.012,.05,.004)
  // Aluminum case with corner caps, latches and ribs.
  const X=-half*.42,W=half*1.02
  box(p,m.alloy,X,y+.15,z+.02,W,.22,.44,.02);box(p,m.dark,X,y+.268,z+.02,W+.014,.024,.454,.01)
  for(let i=-2;i<=2;i++)box(p,m.alloy,X+i*W*.18,y+.14,z+.243,.02,.16,.012,.004)
  for(const s of [-1,1]){box(p,m.chrome,X+s*W*.27,y+.245,z+.25,.05,.06,.014,.004);for(const d of [-.2,.24])for(const h of [.05,.25])box(p,m.dark,X+s*W/2,y+h,z+d-.0,.034,.034,.034,.008)}
  // Fuel can.
  const c=half*.5;box(p,m.red,c,y+.17,z-.12,half*.52,.26,.15,.03);for(const r of [.7,-.7]){const o=box(p,m.red,c,y+.17,z-.04,.02,.24,.012,.003);o.rotation.z=r}
  for(const s of [-1,0,1])box(p,m.red,c+s*half*.13,y+.32,z-.12,.018,.05,.1,.006);rod(p,m.black,c-half*.18,y+.31,z-.12,.026,.05,18).rotation.x=0
  // Tarp roll.
  across(p,m.canvas,c,y+.11,z+.14,.082,half*.9,28);for(const s of [-1,1]){const r=hoop(p,m.canvas,c+s*half*.455,y+.11,z+.14,.045,.008,24);r.rotation.y=PI/2;const q=hoop(p,m.strap,c+s*half*.24,y+.11,z+.14,.084,.007,28);q.rotation.y=PI/2;q.scale.z=2.4}
  for(const d of [-.06,.12])pipe(p,m.strap,.008,[-half,y+.05,z+d],[X-W/2-.006,y+.24,z+d],[X,y+.292,z+d],[X+W/2+.006,y+.25,z+d],[X+W/2+.02,y+.05,z+d])
 },
 // Tall sprung whips with checkered flags.
 flags(p,m,{whips:[y,z,half],single}){
  for(const s of single?[1]:[-1,1]){
   const x=single?0:s*half,h=single?.95:1.25,tip=.12
   box(p,m.dark,x,y-.03,z,.07,.05,.07,.01);for(let i=0;i<7;i++)hoop(p,m.chrome,x,y+.01+i*.013,z,.02,.005,20).rotation.x=PI/2
   pipe(p,m.orange,.009,[x,y+.05,z],[x,y+h*.5,z+.03],[x,y+h,z+tip]);mesh(p,new T.SphereGeometry(.016,14,10),m.white,x,y+h+.01,z+tip)
   const g=new T.PlaneGeometry(.42,.24,20,6),q=g.attributes.position
   for(let i=0;i<q.count;i++){const u=(q.getX(i)+.21)/.42,v=q.getY(i)*(1-.55*u);q.setXYZ(i,.03*sin(u*7+s)*u*1.6,y+h-.15+v-.04*u*u,z+tip-.01+u*.42)}
   for(let i=0;i<q.count;i++)q.setX(i,q.getX(i)+x)
   g.computeVertexNormals();mesh(p,g,m.flag)
  }
 },
 // ---- Bike ----
 plates(p,m){
  for(const s of [-1,1]){
   const o=side(p,m.white,s*.175,[[.26,.62],[.62,.66],[.7,.86],[.36,.9],[.22,.8]],.012,{round:.07});o.rotation.y=PI/2+s*-.04
   const t=words(p,'01',.27,.22,'#131416',null,'900');t.position.set(s*.19,.765,.46);t.rotation.y=s*PI/2
   side(p,m.red,s*.182,[[.3,.655],[.6,.69],[.61,.67],[.3,.635]],.006,{round:.003,bevel:.001})
   for(const [z,y] of [[.3,.8],[.62,.83],[.55,.69]])nut(p,m.gold,s*.186,y,z,.011,'x')
  }
  const b=plate(p,m.white,[[-.1,-.1],[.1,-.1],[.12,.1],[-.12,.1]],.01,{round:.04});b.position.set(0,.93,1.0);b.rotation.x=-.25
  const t=words(p,'01',.17,.15,'#131416',null,'900');t.position.set(0,.93,1.016);t.rotation.x=-.25
 },
 rack(p,m){
  const y=1.09,z=.76
  for(const s of [-1,1]){pipe(p,m.black,.011,[s*.05,.98,.42],[s*.12,y,.5],[s*.13,y,.98],[0,y,1.06]);strut(p,m.black,.01,[s*.12,y,.86],[s*.08,.9,.7]);strut(p,m.black,.01,[s*.12,y,.6],[s*.08,.92,.56])}
  for(let i=0;i<5;i++)across(p,m.black,0,y,.56+i*.095,.008,.25)
  across(p,m.canvas,0,y+.105,z-.03,.095,.44,30);for(const s of [-1,1]){const r=hoop(p,m.canvas,s*.222,y+.105,z-.03,.05,.009,24);r.rotation.y=PI/2;const q=hoop(p,m.strap,s*.11,y+.105,z-.03,.097,.008,30);q.rotation.y=PI/2;q.scale.z=2.6;box(p,m.black,s*.11,y+.16,z+.055,.036,.03,.02,.005)}
  box(p,m.red,0,y+.06,z+.17,.24,.1,.12,.02);box(p,m.alloy,0,y+.115,z+.17,.1,.012,.03,.004)
 },
 winglets(p,m){
  const y=1.06,z=.86
  for(const s of [-1,1]){strut(p,m.black,.01,[s*.06,.97,.72],[s*.07,y+.02,z]);strut(p,m.black,.01,[s*.05,.92,.95],[s*.07,y+.05,z+.1])}
  foil(p,m.carbon,{span:.56,y:y+.05,z:z+.06,chord:.2,camber:.08,tilt:.16,shape:x=>({up:-.05*x*x,back:.05*abs(x)})})
  foil(p,m.carbon,{span:.44,y:y+.17,z:z+.13,chord:.13,camber:.09,tilt:.25,shape:x=>({up:-.03*x*x,back:.03*abs(x)})})
  for(const s of [-1,1]){const o=side(p,m.carbon,s*.27,[[z-.04,y-.07],[z+.2,y-.06],[z+.27,y+.09],[z+.2,y+.2],[z+.08,y+.17]],.009,{round:.03});side(p,m.red,s*.276,[[z+.12,y+.165],[z+.2,y+.19],[z+.25,y+.09],[z+.235,y+.08],[z+.18,y+.17]],.003,{round:.004,bevel:.001})}
  box(p,m.brake,0,y+.02,z+.165,.12,.014,.012,.004)
 }
}
function strutPair(p,m,x,[z,y],[Z,Y],truck){
 const w=truck?.06:.045
 side(p,m.dark,x,[[z-w,y],[z+w*1.3,y],[Z+w*1.1,Y],[Z-w*1.1,Y]],.02,{round:.012,holes:[]})
 for(const k of [.3,.55,.8])across(p,m.black,x,y+(Y-y)*k,z+(Z-z)*k,.013,.026,14)
 box(p,m.dark,x,y+.012,z,.075,.02,.16,.006);for(const d of [-.055,.055])nut(p,m.gold,x+.024,y+.026,z+d,.01,'y')
}

// ---- Front ----------------------------------------------------------------------
function spotlight(p,m,x,y,z,r){
 const g=group(p,x,y,z)
 mesh(g,new T.LatheGeometry([[0,.09],[r*.5,.085],[r*.86,.045],[r,0],[r*1.03,-.03],[r*.95,-.034]].map(([a,b])=>new T.Vector2(a,b*r/.075)),40),m.black).rotation.x=PI/2
 const face=mesh(g,new T.CircleGeometry(r*.94,40),m.lens,0,0,-.03*r/.075);face.rotation.y=PI
 hoop(g,m.chrome,0,0,-.032*r/.075,r*.98,r*.07,40)
 for(const a of [PI/6,PI/2,5*PI/6]){const b=box(g,m.black,0,0,-.038*r/.075,r*1.9,r*.045,.004);b.rotation.z=a}
 strut(g,m.black,.011,[0,-r,.01],[0,-r-.045,.02]);return g
}
const frontParts={
 splitter(p,m,{nose:[y,z,half]}){
  const Y=y-.055
  const o=plate(p,m.carbon,[[-half*1.02,-.42],[-half*1.08,-.08],[-half*.8,.13],[-half*.3,.2],[half*.3,.2],[half*.8,.13],[half*1.08,-.08],[half*1.02,-.42]],.016,{round:.07});o.rotation.x=-PI/2;o.position.set(0,Y,z)
  const e=plate(p,m.red,[[-half*.81,.128],[-half*.3,.203],[half*.3,.203],[half*.81,.128],[half*.8,.118],[half*.3,.19],[-half*.3,.19],[-half*.8,.118]],.01,{round:.004,bevel:.002});e.rotation.x=-PI/2;e.position.set(0,Y+.005,z)
  for(const s of [-1,1]){
   side(p,m.carbon,s*half*1.05,[[z+.36,Y],[z+.02,Y],[z-.0,Y+.05],[z+.1,Y+.16],[z+.36,Y+.13]],.01,{round:.03})
   turnbuckle(p,m,[s*half*.42,Y+.02,z-.13],[s*half*.36,Y+.2,z-.02],.008)
   for(const k of [.2,.62])nut(p,m.gold,s*half*k,Y+.022,z-.08,.011,'y')
   // Two dive planes up the corner of the bumper.
   for(let i=0;i<2;i++){const c=box(p,m.carbon,s*(half*.97+.03),y+.12+i*.085,z+.2+i*.03,.1,.007,.26,.003);c.rotation.set(.3,s*.32,s*.12)}
  }
 },
 lamps(p,m,{face:[y,z],nose:[,,half]},truck){
  const r=truck?.095:.076,Z=z-.1,w=half*.74,Y=y+(truck?.06:.02)
  across(p,m.black,0,Y-r-.045,Z+.02,.014,w*2+.1)
  for(const k of [-1,-.36,.36,1])spotlight(p,m,k*w,Y,Z,r)
  for(const s of [-1,1]){strut(p,m.black,.012,[s*w*.68,Y-r-.045,Z+.02],[s*w*.68,Y-r-.06,z+.12]);strut(p,m.black,.008,[s*w*.36,Y+r*.9,Z+.03],[s*w*.4,Y+r*.6,z+.14])}
 },
 foam(p,m,{nose:[y,z,half],face},truck){
  const h=truck?.17:.13,Y=truck?y:y+.07,w=half*.98,Z=min(z,face[1])
  const outline=[[-w,-.16],[-w*.97,.02],[-w*.6,.14],[-w*.2,.17],[w*.2,.17],[w*.6,.14],[w*.97,.02],[w,-.16]]
  const o=plate(p,m.foam,outline,h,{round:.06,bevel:.012});o.rotation.x=-PI/2;o.position.set(0,Y-h/2,Z)
  for(const [d,c] of [[h/2+.012,m.carbon],[-h/2-.024,m.blue]]){const q=plate(p,c,outline.map(([a,b])=>[a*.86,b*.72-.03]),.01,{round:.05,holes:[-.55,-.28,.28,.55].map(k=>[k*w,-.02,.022])});q.rotation.x=-PI/2;q.position.set(0,Y+d,Z)}
  for(const k of [-.4,0,.4]){rod(p,m.alloy,k*w,Y,Z-.05,.012,h+.06,12).rotation.x=0;nut(p,m.gold,k*w,Y+h/2+.034,Z-.05,.015,'y')}
  const t=words(p,'RIDGELINE',w*.8,h*.44,'#f0efe9');t.position.set(0,Y,Z-.186);t.rotation.y=PI
 },
 // An oversized outrunner on a plate, cooled by two fans.
 motor(p,m,{hood:[y,z],nose:[,,half]},truck){
  const k=truck?1.35:1,g=group(p,0,y,z);g.scale.setScalar(k)
  box(g,m.black,0,.006,0,.34,.018,.42,.02);box(g,m.alloy,0,.022,0,.28,.014,.36,.01)
  for(const a of [-1,1])for(const b of [-1,1])nut(g,m.gold,a*.12,.034,b*.155,.011,'y')
  // Can: fins, end bells, shaft and pinion.
  rod(g,m.purple,0,.125,-.01,.078,.2,48);for(let i=0;i<9;i++)rod(g,m.purple,0,.125,-.09+i*.02,.092,.008,48)
  rod(g,m.black,0,.125,-.125,.08,.03,48);rod(g,m.black,0,.125,.105,.08,.03,48)
  for(let i=0;i<6;i++){const a=i*tau/6;nut(g,m.alloy,.058*cos(a),.125+.058*sin(a),-.144,.009)}
  rod(g,m.chrome,0,.125,-.165,.011,.07,14);const gear=rod(g,m.gold,0,.125,-.172,.024,.026,16);for(let i=0;i<16;i++){const a=i*tau/16;box(g,m.gold,.027*cos(a),.125+.027*sin(a),-.172,.007,.007,.026).rotation.z=a}
  const band=words(g,'3300 KV',.13,.034,'#f4f2ec','#15161a');band.position.set(0,.2215,-.01);band.rotation.x=-PI/2
  for(const s of [-1,1])box(g,m.dark,s*.085,.07,-.01,.03,.09,.17,.008)
  // Fans.
  for(const s of [-1,1]){
   const f=group(g,s*.055,.232,.02);f.rotation.x=-PI/2;const frame=plate(f,m.black,[[-.05,-.05],[.05,-.05],[.05,.05],[-.05,.05]],.022,{round:.012,holes:[[0,0,.043]]});frame.position.z=-.01
   rod(f,m.black,0,0,.002,.015,.018,20);for(let i=0;i<7;i++){const a=group(f);a.rotation.z=i*tau/7;const b=box(a,m.red,0,.028,0,.018,.028,.002);b.rotation.y=.6}
   hoop(f,m.alloy,0,0,.014,.03,.002,24);hoop(f,m.alloy,0,0,.014,.042,.002,24);for(const a of [0,PI/2]){const b=box(f,m.alloy,0,0,.015,.086,.003,.003);b.rotation.z=a}
  }
  // Three phase wires with gold plugs.
  m.wire.forEach((c,i)=>{const x=(i-1)*.035;pipe(g,c,.0085,[x,.13,.118],[x*1.3,.15,.17],[x*1.7,.08,.2],[x*2,.02,.17]);rod(g,m.gold,x*1.35,.145,.175,.0115,.022,14)})
 },
 nudge(p,m,{face:[y,z],nose:[ny,,half]}){
  const w=half*.62,Z=z-.075,top=y+.1,low=ny+.0
  pipe(p,m.chrome,.017,[-w,low,Z+.13],[-w,low+.02,Z],[-w*.96,top-.04,Z-.0],[-w*.8,top,Z],[0,top+.012,Z-.01],[w*.8,top,Z],[w*.96,top-.04,Z],[w,low+.02,Z],[w,low,Z+.13])
  across(p,m.chrome,0,(top+low)/2,Z,.013,w*1.94)
  for(const s of [-1,1]){strut(p,m.chrome,.012,[s*w*.4,top,Z],[s*w*.4,low,Z+.06]);box(p,m.dark,s*w*.4,low,Z+.09,.04,.05,.09,.01);nut(p,m.gold,s*(w*.4+.024),low,Z+.09,.012,'x')}
  for(const s of [-1,1])spotlight(p,m,s*w*.42,(top+low)/2+.005,Z-.06,.06)
 },
 bull(p,m,{face:[y,z],nose:[ny,nz,half]}){
  const w=half*.86,Z=min(z,nz)-.1,top=y+.2,low=ny-.03
  for(const s of [-1,1]){
   pipe(p,m.black,.024,[s*w*.55,low-.02,Z+.2],[s*w*.58,low,Z+.02],[s*w*.56,(top+low)/2,Z-.02],[s*w*.5,top-.03,Z+.02],[s*w*.4,top,Z+.03],[0,top+.01,Z+.02])
   pipe(p,m.black,.02,[s*w*.56,top-.1,Z],[s*w*.86,top-.13,Z+.03],[s*w,top-.2,Z+.09],[s*w*1.02,low+.05,Z+.14],[s*w*.92,low,Z+.08],[s*w*.58,low,Z+.02])
   side(p,m.dark,s*w*.55,[[Z+.0,low-.05],[Z+.24,low-.05],[Z+.24,low+.05],[Z+.0,low+.1]],.022,{round:.02,holes:[]});for(const d of [.07,.17])nut(p,m.alloy,s*(w*.55+.016),low,Z+d,.016,'x')
   spotlight(p,m,s*w*.25,top+.11,Z+.02,.082)
  }
  across(p,m.black,0,(top+low)/2,Z-.02,.018,w*1.12);const t=plate(p,m.alloy,[[-w*.44,-.05],[w*.44,-.05],[w*.36,.07],[-w*.36,.07]],.012,{round:.02,holes:range(-3,3,6).map(k=>[k*w*.105,.01,.018])});t.position.set(0,low+.02,Z-.03);t.rotation.x=.25
 },
 winch(p,m,{nose:[y,z,half]}){
  const Z=z-.1,w=half*.98
  const o=plate(p,m.dark,[[-w,-.16],[-w,.0],[-w*.62,.12],[w*.62,.12],[w,.0],[w,-.16]],.05,{round:.02,bevel:.008});o.rotation.x=-PI/2;o.position.set(0,y-.07,Z)
  const f=plate(p,m.dark,[[-w*.62,-.07],[w*.62,-.07],[w*.56,.1],[-w*.56,.1]],.022,{round:.02,bevel:.006,holes:[[-w*.46,.0,.03],[w*.46,.0,.03]]});f.position.set(0,y,Z-.14)
  for(const s of [-1,1]){const q=box(p,m.dark,s*w*.81,y,Z-.055,w*.42,.13,.03,.01);q.rotation.y=s*-.28;for(const d of [.7,.9])nut(p,m.alloy,s*w*d,y+.03,Z-.1+(d-.7)*.4,.012);const b=hoop(p,m.red,s*w*.46,y-.05,Z-.16,.034,.011,24)}
  // Drum with wound rope, motor and gearbox.
  across(p,m.strap,0,y+.12,Z,.058,w*.58,28);for(let i=-9;i<=9;i++){const r=hoop(p,m.strap,i*w*.03,y+.12,Z,.058,.0085,28);r.rotation.y=PI/2}
  for(const s of [-1,1]){across(p,m.alloy,s*w*.31,y+.12,Z,.08,.016,32);across(p,m.black,s*w*.45,y+.12,Z,.066,w*.24,32);for(let i=0;i<5;i++)across(p,m.dark,s*w*(.37+i*.04),y+.12,Z,.07,.008,32)}
  box(p,m.black,0,y+.215,Z,.17,.05,.1,.012);for(const s of [-1,1])strut(p,m.alloy,.009,[-w*.31,y+.185,Z+s*.045],[w*.31,y+.185,Z+s*.045])
  box(p,m.alloy,0,y+.02,Z-.158,.17,.062,.016,.012);box(p,m.black,0,y+.02,Z-.168,.1,.024,.01,.01)
  strut(p,m.strap,.011,[0,y+.1,Z-.055],[0,y+.02,Z-.17]);const h=hoop(p,m.red,0,y-.035,Z-.185,.034,.01,24);box(p,m.red,0,y+.005,Z-.182,.032,.03,.022,.006)
 },
 // ---- Bike: these turn with the handlebar ----
 guards(p,m){
  for(const s of [-1,1]){
   const o=foil(p,m.white,{span:.2,y:0,z:0,chord:.15,thick:.09,camber:.16,tilt:-1.35,shape:x=>({size:1-.25*x*x,back:.05*x*x*1})});o.position.set(s*.3,1.13,-.42);o.rotation.y=s*-.28
   pipe(p,m.alloy,.011,[s*.13,1.12,-.33],[s*.18,1.12,-.42],[s*.36,1.13,-.4],[s*.425,1.15,-.27]);const q=words(p,'RIDGELINE',.13,.03,'#e8501c');q.position.set(s*.3,1.13,-.468);q.rotation.set(0,PI-s*.28,0)
   nut(p,m.gold,s*.22,1.128,-.425,.012);nut(p,m.gold,s*.38,1.132,-.39,.012)
  }
 },
 board(p,m){
  const g=group(p,0,1.0,-.6);g.rotation.set(-.3,PI,0)
  const o=plate(g,m.yellow,[[-.09,-.16],[.09,-.16],[.145,-.02],[.13,.14],[-.13,.14],[-.145,-.02]],.012,{round:.06,bevel:.004})
  hoop(g,m.black,0,0,0,.0001,.0001,3);const t=words(g,'01',.2,.18,'#131416',null,'900');t.position.set(0,-.005,.0175)
  for(const [x,y] of [[-.1,.1],[.1,.1],[0,-.13]])nut(g,m.gold,x,y,.02,.01);for(const s of [-1,1])strut(p,m.black,.008,[s*.07,1.08,-.57],[s*.07,1.12,-.42])
 },
 tower(p,m){
  for(const [x,y] of [[-.085,1.1],[.085,1.1]])spotlight(p,m,x,y,-.62,.074)
  const g=group(p,0,1.235,-.5);g.rotation.x=-.25;box(g,m.black,0,0,0,.2,.12,.03,.01);box(g,m.white,0,.0,.018,.17,.09,.004);const t=words(g,'KM 27  ↑',.15,.06,'#1a1b1e','#f1eee2','700');t.position.z=.022
  for(const s of [-1,1]){strut(p,m.carbon,.012,[s*.09,1.0,-.52],[s*.09,1.27,-.52]);strut(p,m.black,.009,[s*.09,1.05,-.52],[s*.05,1.08,-.38])}
  across(p,m.black,0,1.01,-.58,.012,.24)
 },
 screen(p,m){
  const g=new T.SphereGeometry(.2,28,14,PI*1.18,PI*.64,.28,1.15);const glass=new T.MeshPhysicalMaterial({color:0x2a3036,transparent:true,opacity:.62,roughness:.06,metalness:.3,side:T.DoubleSide,clearcoat:1})
  const o=mesh(p,g,glass,0,1.1,-.42);o.scale.set(1,1.35,1);o.castShadow=false
  const rimr=hoop(p,m.orange,0,1.11,-.52,.12,.0,8);rimr.visible=false
  for(const s of [-1,1]){strut(p,m.black,.008,[s*.1,1.14,-.36],[s*.115,1.17,-.56]);nut(p,m.orange,s*.115,1.17,-.575,.013);nut(p,m.orange,s*.12,1.09,-.58,.013)}
  foil(p,m.paint,{span:.26,y:1.01,z:-.62,chord:.16,thick:.12,camber:.05,tilt:.3,shape:x=>({back:.07*x*x,size:1-.3*x*x})})
 },
 crash(p,m){
  for(const s of [-1,1]){
   pipe(p,m.orange,.014,[s*.06,.84,-.22],[s*.2,.82,-.27],[s*.235,.66,-.27],[s*.2,.48,-.2],[s*.07,.38,-.12]);strut(p,m.orange,.011,[s*.23,.64,-.27],[s*.08,.64,-.18])
   across(p,m.black,s*.255,.7,-.27,.03,.05,20);across(p,m.alloy,s*.283,.7,-.27,.016,.01,16)
  }
  across(p,m.orange,0,.5,-.21,.011,.38)
 }
}

// ---- Fitting --------------------------------------------------------------------
const rears={car:['swan','buggy','duck','twin','wheelie'],truck:['buggy','load','flags','twin','wheelie'],bike:['plates','rack','winglets','flags','wheelie']}
const fronts={car:['splitter','lamps','foam','motor','nudge'],truck:['bull','winch','foam','motor','lamps'],bike:['guards','board','tower','screen','crash']}
const bikeMount={whips:[1.0,.9,0],single:true,tail:[.42,.66,.14]}
const cache=new Map()
export function part(base,reel,index){
 if(!index||!reel)return null
 const key=[base.id,reel,index].join(':')
 if(!cache.has(key)){
  const kind=kindOf(base),m=materials(),g=new T.Group()
  if(reel===1){
   // The front wheel of the bike is larger than the one behind it.
   cache.set(key,buildWheel(kind,index,base.radius,base.width))
  }else{
   const list=reel===2?rearParts:frontParts,name=(reel===2?rears:fronts)[kind][index-1]
   list[name](g,m,kind==='bike'?bikeMount:mounts[base.id],kind==='truck')
   cache.set(key,weaveScale(bake(g)))
  }
 }
 return cache.get(key)
}
// Height of the chassis origin above the ground at rest.
export const standing=base=>base.droop-9.81/(4*base.spring)+base.radius
const dress=(source,coat)=>{const o=source.clone();o.traverse(c=>{if(c.material===M.paint)c.material=coat});return o}
const none=[0,0,0,0]
// Puts a race build on a rig, or takes it off again. Color is part of the settings.
export function fitRace(rig,build){
 const parts=build??none
 if(!build&&!rig.race)return
 const base=rig.model.base??rig.model
 rig.race??={now:[...none],coat:null,holders:{}}
 const {race}=rig,{pick}=rig.model,color=palette[pick?.paint??0]??base.color
 if(!race.coat){materials();race.coat=M.paint.clone()}
 race.coat.color.setHex(color)
 if(race.now[1]!==parts[1])[...new Set(rig.wheels)].forEach(({mount,tire},i)=>{
  race.stock??=[];race.stock[i]??=tire.children.slice()
  race.wheels??=[];if(race.wheels[i])tire.remove(race.wheels[i])
  race.wheels[i]=null
  // Garage tires hide the factory wheel themselves; a race build has none.
  for(const o of race.stock[i])o.visible=!parts[1]
  // Tires from the old garage stand in for a truck's factory wheel.
  if(!parts[1]&&rig.wheels[i].parts&&pick?.tire)race.stock[i][0].visible=false
  if(!parts[1])return
  const w=dress(part(base,1,parts[1]),race.coat),s=base.bike?1:sign(mount.position.x)||1
  w.rotation.y=s*PI/2
  const k=base.bike&&rig.radii?rig.radii[i]/base.radius:1
  w.userData.size=k;w.scale.set(k,k,1);tire.add(w);race.wheels[i]=w
 })
 // Rigs that fit themselves scale the whole tire for a larger size.
 if(!rig.fit)for(const w of race.wheels??[])if(w){
  const k=w.userData.size*(rig.model.radius??base.radius)/base.radius
  w.scale.set(k,k,(rig.model.width??base.width)/base.width)
 }
 for(const [reel,parent] of [[2,rig.p],[3,base.bike&&parts[3]!==5?rig.bars:rig.p]]){
  if(race.now[reel]===parts[reel])continue
  race.holders[reel]?.removeFromParent();race.holders[reel]=null
  if(reel===2&&rig.wing)rig.wing.visible=!parts[2]||parts[2]===5
  const source=part(base,reel,parts[reel])
  if(!source)continue
  const o=group(parent);o.add(dress(source,race.coat))
  if(parent===rig.p)o.position.y=-standing(base)
  else{
   // Handlebar parts are drawn in place, so undo the bar's own position.
   const turn=parent.rotation.y;parent.rotation.y=0
   rig.p.updateWorldMatrix(true,true)
   const at=new T.Matrix4().copy(parent.matrixWorld).invert().multiply(rig.p.matrixWorld).multiply(new T.Matrix4().makeTranslation(0,-standing(base),0))
   at.decompose(o.position,o.quaternion,o.scale);parent.rotation.y=turn
  }
  race.holders[reel]=o
 }
 race.now=[...parts]
}

// The same parts in free roam, where they are part of the garage build.
export const kitOf=({rim=0,rear=0,front=0}={})=>rim<KIT&&rear<KIT&&front<KIT?null:[0,...[rim,rear,front].map(v=>max(0,v-KIT+1))]
export function fitKit(rig){if(rig.wheels)fitRace(rig,kitOf(rig.model?.pick))}

// ---- Setup pictures ---------------------------------------------------------------
function coilover(p,m,x,length,spring,body){
 const g=group(p,x,0,0),h=length
 rod(g,m.chrome,0,0,0,.016,h,16).rotation.x=0;rod(g,body,0,h*.2,0,.044,h*.52,28).rotation.x=0
 for(let i=0;i<5;i++)rod(g,m.black,0,h*.34+i*.02,0,.05,.008,28).rotation.x=0
 for(const y of [h*.4,-h*.4])rod(g,m.alloy,0,y,0,.083,.016,28).rotation.x=0
 const turns=7,points=range(0,1,turns*16).map(t=>new T.Vector3(.066*cos(t*turns*tau),h*(t-.5)*.77,.066*sin(t*turns*tau)))
 mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),turns*24,.0105,8),spring)
 for(const s of [-1,1]){hoop(g,m.black,0,s*(h/2+.03),0,.026,.013,24);rod(g,m.alloy,0,s*(h/2+.03),0,.015,.05,16)}
}
function cog(p,m,x,y,r,n,web){
 const g=group(p,x,y,0)
 rod(g,m,0,0,0,r,.07,64);for(let i=0;i<n;i++){const a=i*tau/n;box(g,m,(r+.012)*cos(a),(r+.012)*sin(a),0,.034,r*3.1/n,.07,.004).rotation.z=a}
 rod(g,web,0,0,.036,r*.72,.006,48);rod(g,m,0,0,.045,r*.3,.03,32);rod(g,web,0,0,.063,r*.13,.006,6)
}
function can(p,m,x,body,bell,{label,tag='#15161a',fins=0,fan=false,long=.22}){
 const g=group(p,x,0,0)
 rod(g,body,0,0,0,.08,long,48);rod(g,bell,0,0,long/2,.082,.03,48);rod(g,bell,0,0,-long/2,.082,.03,48)
 for(let i=0;i<fins;i++)rod(g,body,0,0,-long*.42+i*long*.84/(fins-1),.094,.008,48)
 rod(g,m.chrome,0,0,long/2+.05,.012,.09,14);cog(g,m.gold,0,0,.026,12,m.dark);g.children.at(-1).position.z=long/2+.06;g.children.at(-1).scale.z=.5
 for(let i=0;i<3;i++){const a=i*tau/3;nut(g,m.alloy,.05*cos(a),.05*sin(a),long/2+.018,.01)}
 const band=words(g,label,long*.75,.045,'#f4f2ec',tag);band.position.set(.0675,.0675,0);band.rotation.set(0,PI/2,0);band.rotation.order='ZYX';band.rotation.z=PI/4
 m.wire.forEach((c,i)=>pipe(g,c,.011,[(i-1)*.04,.03,-long/2],[(i-1)*.05,.04,-long/2-.07],[(i-1)*.06,-.04,-long/2-.13]))
 if(fan){
  const f=group(g,0,.125,0);f.rotation.x=-PI/2
  plate(f,m.black,[[-.07,-.07],[.07,-.07],[.07,.07],[-.07,.07]],.03,{round:.015,holes:[[0,0,.06]]}).position.z=-.015
  rod(f,m.black,0,0,0,.018,.03,18);for(let i=0;i<7;i++){const a=group(f);a.rotation.z=i*tau/7;box(a,m.white,0,.037,0,.022,.04,.003).rotation.y=.6}
 }
}
const setups={
 stock(p,m){coilover(p,m,0,.6,m.alloy,m.dark)},
 pull(p,m){cog(p,m.gold,-.07,.05,.2,34,m.dark);cog(p,m.alloy,.18,-.115,.072,13,m.dark)},
 low(p,m){coilover(p,m,0,.4,m.blue,m.dark)},
 motor0(p,m){can(p,m,0,m.alloy,m.dark,{label:'35T'})},
 motor1(p,m){can(p,m,0,m.black,m.dark,{label:'55T',tag:'#c23a22',long:.27})},
 motor2(p,m){can(p,m,0,m.blue,m.black,{label:'3300 KV',fins:9})},
 motor3(p,m){can(p,m,0,m.red,m.black,{label:'5700 KV',fins:11,fan:true})},
 // Two on one pinion shaft.
 motor4(p,m){for(const s of [-1,1])can(p,m,s*.1,m.gold,m.black,{label:'8000 KV',fins:11,fan:true})},
 travel(p,m){for(const s of [-1,1])coilover(p,m,s*.125,.72,m.orange,m.gold)}
}
const drawn=new Map()
export function setupModel(name){
 if(!drawn.has(name)){const g=new T.Group();setups[name](g,materials());drawn.set(name,bake(g))}
 return drawn.get(name)
}
