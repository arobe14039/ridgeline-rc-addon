// Toys that are built here instead of scanned: die-cast cars, dinosaurs and the castle.
// larder.js hands them out under the same names as its scans. One picture holds
// their paints and lettering, so a whole shelf of them is still one mesh.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries,mergeVertices,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {castle} from './toycastle.js'
import {trex,triceratops,skins} from './toydinos.js'
import {chest,carve} from './toychest.js'
const {PI,sin,cos,abs,min,max,floor,hypot}=Math

// ---- Paints: color, roughness, metal ------------------------------------------------
const paints={
 cream:[0xf3e7cb,.42,0],white:[0xf4f0e6,.34,0],navy:[0x2b4778,.34,.1],red:[0xc8372b,.3,.12],teal:[0x2f8f8a,.32,.1],mustard:[0xe9a52c,.32,.1],sun:[0xf2b01e,.32,.08],
 orange:[0xe2702a,.32,.08],glass:[0x1d2838,.08,.35],chrome:[0xd9dce0,.16,.9],steel:[0x8d949d,.34,.75],rubber:[0x24242a,.82,0],black:[0x1b1d23,.5,0],lens:[0xfff0c4,.14,0],
 amber:[0xf59a22,.2,0],lamp:[0xb01e1c,.2,0],blue:[0x2f6fd0,.2,.05],wood:[0xb8783e,.6,0],pale:[0xd9a565,.62,0],leather:[0x9a5a34,.6,0],
 // The castle.
 stone:[0xf8e3c0,.72,0],shade:[0xdcb98f,.76,0],roof:[0x3a66a8,.42,0],ridge:[0x5684c4,.42,0],gold:[0xe9b23c,.26,.65],rose:[0xd9645c,.5,0],night:[0x2c2f4c,.4,0],glow:[0xffcf6e,.3,0],door:[0x8a4f2a,.6,0],leaf:[0x5f9a46,.7,0],
 // For toychest.js, whose colors are in the corners of the shape.
 satin:[0xffffff,.4,0],moat:[0x4aa3c4,.16,.1],lilac:[0x9b7fc0,.5,0]
}
const names=Object.keys(paints),SIZE=1024,CELL=32,ROW=SIZE/CELL
// Lettering, below the paints: x, y, width, height in the picture.
const decals={
 taxi:[0,128,128,40],police:[0,176,128,40],seven:[136,128,88,88],check:[232,128,128,40],star:[232,176,72,72],plate:[312,176,96,40],bus:[0,224,192,40],wood:[200,256,128,64],grain:[0,336,512,160],stop:[416,128,72,72],
 // Hides, unrolled: along the body, and round it from the back to the belly.
 trex:[0,512,512,256],trexlimb:[512,512,256,256],tri:[0,768,512,256],trilimb:[512,768,256,256],frill:[768,768,256,256]
}
const hex=c=>'#'+c.toString(16).padStart(6,'0')
function pictures(){
 const page=draw=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;draw(canvas.getContext('2d'));const map=new T.CanvasTexture(canvas);map.anisotropy=4;map.flipY=false;return map}
 const map=page(c=>{
   names.forEach((n,i)=>{c.fillStyle=hex(paints[n][0]);c.fillRect(i%ROW*CELL,floor(i/ROW)*CELL,CELL,CELL)})
   const on=(id,back,draw)=>{const [x,y,w,h]=decals[id];c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);c.fillStyle=back;c.fillRect(0,0,w,h);draw(w,h);c.restore()}
   const word=(text,color,size)=>(w,h)=>{c.fillStyle=color;c.font=`900 ${size}px "Arial Black",Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2+2,w-12)}
   on('taxi',hex(paints.cream[0]),word('TAXI','#23252c',32));on('police',hex(paints.navy[0]),word('POLICE','#f4f0e6',27));on('bus',hex(paints.sun[0]),word('SCHOOL BUS','#23252c',28))
   on('plate','#f4f0e6',word('RC 42','#2b4778',26))
   on('seven',hex(paints.red[0]),(w,h)=>{c.fillStyle='#f4f0e6';c.beginPath();c.arc(w/2,h/2,w*.45,0,7);c.fill();c.fillStyle='#23252c';c.font='900 58px "Arial Black",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('7',w/2,h/2+4)})
   on('check','#f4f0e6',(w,h)=>{c.fillStyle='#23252c';for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)%2)c.fillRect(i*w/8,j*h/2,w/8,h/2)})
   on('star',hex(paints.white[0]),(w,h)=>{c.fillStyle='#e9a52c';c.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2,r=w*(i%2?.2:.46);c.lineTo(w/2+r*cos(a),h/2+r*sin(a))}c.fill()})
   on('stop','#c8372b',(w,h)=>{c.fillStyle='#f4f0e6';c.font='900 24px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('STOP',w/2,h/2+1)})
   // Long quiet grain for wooden panels.
   on('wood','#c08546',(w,h)=>{for(let i=0;i<9;i++){c.strokeStyle=i%2?'#a56c35':'#cf9857';c.lineWidth=2.5;c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,i*7.5+3+2*sin(x*.05+i));c.stroke()}})
   on('grain','#fff',(w,h)=>{for(let i=0;i<26;i++){c.strokeStyle=i%3?'#e9dccb':'#d8c4ab';c.lineWidth=i%3?1.5:3;c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,i*h/26+3+3*sin(x*.02+i*.6)+1.4*sin(x*.05+i*1.7));c.stroke()}})
   for(const id in skins)on(id,'#000',(w,h)=>skins[id](c,w,h))
 })
 map.colorSpace=T.SRGBColorSpace
 // Green is roughness, blue is metal.
 const finish=page(c=>{c.fillStyle='rgb(0,100,0)';c.fillRect(0,0,SIZE,SIZE);names.forEach((n,i)=>{const [,r,m]=paints[n];c.fillStyle=`rgb(0,${Math.round(r*255)},${Math.round(m*255)})`;c.fillRect(i%ROW*CELL,floor(i/ROW)*CELL,CELL,CELL)})})
 return {map,finish}
}
export function toyMaterial(){
 const {map,finish}=pictures()
 return new T.MeshStandardMaterial({map,roughnessMap:finish,metalnessMap:finish,roughness:1,metalness:1,vertexColors:true})
}

// ---- Builder ----------------------------------------------------------------------------
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),ONE=new T.Vector3(1,1,1)
// A box with soft edges in 44 triangles: every corner has a point on each of its
// three sides, and light runs smoothly from one side to the next.
const softIndex=(()=>{
 const I=[],at=(sx,sy,sz,k)=>((sx>0?4:0)+(sy>0?2:0)+(sz>0?1:0))*3+k,sign=[-1,1],put=(k,a,b)=>{const s=[0,0,0];s[k]=a[0];s[(k+1)%3]=a[1];s[(k+2)%3]=a[2];return at(...s,b)}
 const quad=(a,b,c,d,out)=>out?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)
 for(let k=0;k<3;k++)for(const s of sign){
   quad(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>put(k,[s,a,b],k)),s>0)
   // The edge along k between the sides k+1 and k+2.
   for(const t of sign)quad(put(k,[-1,s,t],(k+1)%3),put(k,[1,s,t],(k+1)%3),put(k,[1,s,t],(k+2)%3),put(k,[-1,s,t],(k+2)%3),s*t<0)
 }
 for(const x of sign)for(const y of sign)for(const z of sign)x*y*z>0?I.push(at(x,y,z,0),at(x,y,z,1),at(x,y,z,2)):I.push(at(x,y,z,0),at(x,y,z,2),at(x,y,z,1))
 return I
})()
export function soft(w,h,d,r){
 const pos=[],normal=[],half=[w/2,h/2,d/2]
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])for(let k=0;k<3;k++){const s=[x,y,z];pos.push(...s.map((v,i)=>v*(half[i]-(i===k?0:r))));normal.push(...s.map((v,i)=>i===k?v:0))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(48),2));g.setIndex(softIndex);return g
}
export function builder(){
 const list=[]
 // Everything ends up unindexed, with the paint's place in the picture.
 function add(g,paint,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   g=g.index?g.toNonIndexed():g
   g.applyMatrix4(M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),ONE))
   const n=g.attributes.position.count
   if(decals[paint]){
     // A flat piece: its own uv spans the lettering.
     const [X,Y,W,H]=decals[paint],uv=g.attributes.uv
     for(let i=0;i<n;i++)uv.setXY(i,(X+1+uv.getX(i)*(W-2))/SIZE,(Y+1+(1-uv.getY(i))*(H-2))/SIZE)
   }else{
     const k=names.indexOf(paint);if(k<0)throw Error('No paint '+paint)
     const uv=new Float32Array(n*2);for(let i=0;i<n;i++){uv[i*2]=(k%ROW+.5)*CELL/SIZE;uv[i*2+1]=(floor(k/ROW)+.5)*CELL/SIZE}
     g.setAttribute('uv',new T.BufferAttribute(uv,2))
   }
   for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name)
   list.push(g);return g
 }
 const box=(paint,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>add(r&&min(w,h,d)>.035?soft(w,h,d,min(r,w/2.2,h/2.2,d/2.2)):new T.BoxGeometry(w,h,d),paint,x,y,z,rx,ry,rz)
 const turned=(paint,points,x,y,z,n=20,rx=0,ry=0,rz=0)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),paint,x,y,z,rx,ry,rz)
 const rod=(paint,x,y,z,r,h,rx=0,rz=0,top=r,n=12)=>add(new T.CylinderGeometry(top,r,h,n),paint,x,y,z,rx,0,rz)
 // A flat piece of lettering that looks along +z before it is turned.
 const label=(id,x,y,z,w,h,ry=0,rx=0)=>add(new T.PlaneGeometry(w,h),id,x,y,z,rx,ry)
 // One geometry, darker toward the ground and underneath. size: factor.
 function finish(size=1,shade=.5){
   const g=mergeGeometries(list);g.scale(size,size,size)
   const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){const v=min(1,.72+p.getY(i)/size*shade)*(n.getY(i)<-.5?.6:1);c.fill(v,i*3,i*3+3)}
   g.setAttribute('color',new T.BufferAttribute(c,3))
   return mergeVertices(g,1e-4)
 }
 return {add,box,turned,rod,label,finish}
}

// ---- Cars. Four units long while they are built, nose toward +z ---------------------------
// A closed line through [z, y, how round the corner is].
function line(points){
 const s=new T.Shape(),n=points.length
 points.forEach(([x,y,r=0],i)=>{
   if(points[i].arc)return s.absarc(x,y,points[i].arc,...points[i].span,false)
   const [a,b]=points[(i+n-1)%n],[c,d]=points[(i+1)%n],la=hypot(a-x,b-y),lc=hypot(c-x,d-y),k=min(r,la*.48,lc*.48)
   if(!k)return i?s.lineTo(x,y):s.moveTo(x,y)
   const from=[x+(a-x)*k/la,y+(b-y)*k/la];i?s.lineTo(...from):s.moveTo(...from)
   s.quadraticCurveTo(x,y,x+(c-x)*k/lc,y+(d-y)*k/lc)
 })
 return s
}
const arch=(z,y,r,low)=>{const a=Math.asin((low-y)/r);return Object.assign([z,y],{arc:r,span:[a,PI-a]})}
// The line drawn out across the car, with round edges.
function across(shape,wide,round,{steps=2,curve=3}={}){
 const g=new T.ExtrudeGeometry(shape,{depth:max(.001,wide-2*round),bevelEnabled:round>0,bevelSize:round,bevelThickness:round,bevelOffset:-round,bevelSegments:steps,curveSegments:curve})
 g.translate(0,0,-max(.001,wide-2*round)/2).rotateY(-PI/2)
 return toCreasedNormals(g,.7)
}
// Narrower toward the top, from `from` to `to`; and toward nose and tail.
function lean(g,from,to,k,ends=0,half=2){
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){const y=p.getY(i),z=abs(p.getZ(i)),t=min(1,max(0,(y-from)/(to-from)));p.setX(i,p.getX(i)*(1-k*t)*(1-ends*max(0,z/half-.62)/.38))}
 return toCreasedNormals(g,.7)
}
const AXLE=1.2,LOW=.24
function wheels({box,turned,rod,add},{r=.38,wide=.3,track=.82,front=AXLE,rear=-AXLE,rim='chrome',face='cream',bumps=true}={}){
 for(const z of [front,rear])for(const s of [-1,1]){
   const turn=s>0?-PI/2:PI/2,at=(paint,points,n=16)=>turned(paint,points,s*track,r,z,n,0,0,turn),w=wide/2
   at('rubber',[[r*.6,-w*.9],[r*.9,-w],[r,-w*.6],[r,w*.6],[r*.9,w],[r*.64,w]])
   at(rim,[[r*.66,w*.98],[r*.62,w*1.02],[r*.56,w*.62],[r*.5,w*.5]],16)
   at(face,[[r*.58,w*.5],[r*.3,w*.72],[r*.26,w*.9],[r*.12,w*1.02],[0,w*1.02]],16)
   if(bumps)for(let i=0;i<5;i++){const a=i*PI*2/5+.3;add(new T.CylinderGeometry(r*.075,r*.075,.02,5).rotateZ(PI/2),'black',s*(track+w*.66),r+r*.42*cos(a),z+r*.42*sin(a))}
 }
 for(const z of [front,rear])rod('steel',0,r,z,.06,track*2-.1,0,PI/2,.06,8)
}
// Lower body from its outline. Returns the outline for stripes on top of it.
function shell({add,box},paint,top,{wide=1.76,round=.1,r=.47,wy=.38,front=AXLE,rear=-AXLE,ends=.12}={}){
 const body=line([[-1.9,LOW,.08],...top,[1.9,LOW,.08],arch(front,wy,r,LOW),arch(rear,wy,r,LOW)])
 add(lean(across(body,wide,round),.6,1.05,.06,ends),paint)
 // The floor and the dark behind the wheels.
 box('black',0,.42,0,wide*.62,.34,3.5,.05);box('black',0,.6,0,wide*.8,.4,3.3,.08)
 return top
}
// Seats' room: dark glass inside, a painted frame round it and the roof.
function cabin({add,box},paint,{glass,frame,holes,roof,wide=1.5,top,from,taper=.16,depth=.07,round=.06}){
 const inside=lean(across(line(glass),wide-.07,.03,{steps:1}),from,top,taper);add(inside,'glass')
 const side=line(frame);side.holes=holes.map(h=>line(h))
 for(const s of [-1,1])add(lean(across(side,depth,.02,{steps:1,curve:4}).translate(s*(wide-depth)/2,0,0),from,top,taper),paint)
 add(lean(across(line(roof),wide,round),from,top,taper),paint)
}
// A thin band that follows the top of the body, from one height line to another.
function band({add},paint,points,wide,x=0,thick=.012){
 const up=points.map(([z,y])=>[z,y+thick]),down=points.map(([z,y])=>[z,y-.03]).reverse()
 add(across(line([...up,...down]),wide,0),paint,x)
}
const pair=f=>{f(-1);f(1)}
function trimmings(k,{paint,nose,tail,wide=1.76,light=.13,lightY=.66,doors=[],handle=.84,grille=true,bumper='chrome',mirror=[.72,1.02],plate=true,sill=.34}){
 const {box,add,label,turned}=k,w=wide/2
 box(bumper,0,.4,nose+.02,wide*.94,.13,.13,.05);box(bumper,0,.4,-tail-.02,wide*.94,.13,.13,.05)
 pair(s=>{
   if(bumper==='chrome'){box('rubber',s*wide*.24,.41,nose+.085,.07,.17,.05,.02);box('rubber',s*wide*.24,.41,-tail-.085,.07,.17,.05,.02)}
   turned('chrome',[[light*1.18,-.06],[light*1.18,.02],[light*.98,.045]],s*wide*.335,lightY,nose-.03,18,PI/2)
   turned('lens',[[light,.02],[light*.8,.05],[light*.4,.068],[0,.072]],s*wide*.335,lightY,nose-.03,18,PI/2)
   box('amber',s*wide*.335,lightY-light-.075,nose-.01,.16,.055,.05,.02)
   box('lamp',s*wide*.36,lightY+.02,-tail+.005,.2,.15,.06,.03);box('lens',s*wide*.23,lightY+.02,-tail+.005,.08,.12,.05,.02)
   // Seams, handles, sills and mirrors.
   for(const z of doors)box('black',s*(w-.012),.62,z,.03,.5,.018)
   for(const z of doors.slice(1))box('chrome',s*(w+.005),handle,z+.16,.04,.04,.17,.015)
   box('black',s*(w-.02),sill,0,.05,.05,1.44,.02)
   if(mirror){box(paint,s*(w-.02),mirror[1],mirror[0],.16,.11,.09,.035);box('glass',s*(w-.02),mirror[1],mirror[0]-.047,.12,.075,.01)}
 })
 if(grille){box('black',0,lightY-.03,nose-.01,wide*.4,.2,.05,.03);for(let i=0;i<4;i++)box('chrome',0,lightY-.1+i*.05,nose+.018,wide*.38,.016,.02);box('chrome',0,lightY-.03,nose+.018,.03,.2,.026)}
 if(plate){label('plate',0,.41,-tail-.092,.32,.12,PI)}
}
const sedanTop=[[-1.98,.42,.06],[-1.99,.8,.14],[-1.88,.92,.1],[-1.1,.97],[.78,.98],[1.7,.88,.2],[1.97,.76,.12],[2,.42,.06]]
const sedanCabin={from:.95,top:1.5,wide:1.56,
 glass:[[-1.2,.9],[-.86,1.44],[.3,1.44],[.82,.9]],
 frame:[[-1.3,.92],[-.9,1.47,.06],[.34,1.47,.06],[.9,.92]],
 holes:[[[-1.02,1,.05],[-.8,1.37,.06],[-.34,1.37,.03],[-.34,1,.03]],[[-.25,1,.03],[-.25,1.37,.03],[.24,1.37,.05],[.6,1,.05]]],
 roof:[[-1,1.4],[-.86,1.52,.1],[.26,1.53,.1],[.42,1.4]]}
function sedan(k,paint){
 shell(k,paint,sedanTop);cabin(k,paint,sedanCabin);wheels(k)
 trimmings(k,{paint,nose:1.99,tail:1.98,doors:[-1.02,-.3,.7]})
 // Seams of the hood and the trunk, wipers and a chrome line along the side.
 k.box('black',0,.955,.98,1.28,.014,.018);k.box('black',0,.96,-1.24,1.28,.014,.018)
 pair(s=>{k.box('chrome',s*.885,.72,0,.02,.03,1.5);k.box('black',s*.3,1.0,.86,.5,.02,.025,0,0,s*.12);k.box('black',s*.6,.93,1.36,.016,.012,.74,0,.09)})
}
export const cars={
 taxi(k){
   sedan(k,'mustard')
   pair(s=>{k.label('check',s*.888,.62,.2,.96,.13,s*PI/2);k.label('check',s*.888,.62,-.67,.7,.13,s*PI/2)})
   k.box('cream',0,1.65,-.28,.78,.24,.26,.06);k.box('chrome',0,1.535,-.28,.84,.04,.32,.015);k.label('taxi',0,1.65,-.148,.68,.2);k.label('taxi',0,1.65,-.412,.68,.2,PI)
   return .43
 },
 police(k){
   sedan(k,'white')
   // Dark doors with the name on them, and stars.
   pair(s=>{
     k.box('navy',s*.872,.62,.2,.024,.46,.96,.01);k.box('navy',s*.872,.62,-.66,.024,.46,.68,.01)
     k.label('police',s*.889,.65,.2,.84,.26,s*PI/2);k.box('chrome',s*.886,.84,.46,.03,.04,.17,.01);k.box('chrome',s*.886,.84,-.42,.03,.04,.17,.01)
   })
   k.add(new T.PlaneGeometry(.46,.46).rotateX(-PI/2),'star',0,.95,1.34,.11);k.add(new T.CircleGeometry(.24,5),'star',0,.7,-1.997,0,PI)
   // The light bar.
   k.box('chrome',0,1.545,-.28,1.06,.05,.24,.02);pair(s=>k.box(s>0?'lamp':'blue',s*.31,1.64,-.28,.42,.16,.24,.06));k.box('white',0,1.62,-.28,.18,.12,.22,.03)
   k.rod('steel',.5,1.2,-1.5,.012,.62,0,0,.008,6)
   return .43
 },
 // A little coupe with stripes and a number, ready for the rug.
 carred(k){
   const top=[[-1.96,.42,.06],[-1.98,.76,.16],[-1.8,.96,.2],[-1,1],[.7,.97],[1.55,.86,.3],[1.96,.66,.16],[2,.42,.06]]
   shell(k,'red',top,{wide:1.84,round:.13,ends:.16})
   cabin(k,'red',{from:.95,top:1.44,wide:1.58,taper:.2,round:.08,
     glass:[[-1.42,.9],[-.72,1.38],[.1,1.38],[.74,.9]],frame:[[-1.6,.93],[-.8,1.41,.12],[.12,1.41,.08],[.82,.93]],
     holes:[[[-1.12,1,.05],[-.72,1.3,.06],[-.6,1.3,.03],[-.6,1,.03]],[[-.5,1,.03],[-.5,1.31,.04],[.04,1.31,.05],[.48,1,.06]]],roof:[[-1,1.3],[-.72,1.45,.14],[.06,1.46,.12],[.26,1.33]]})
   wheels(k,{r:.4,wide:.34,track:.84,face:'chrome'})
   trimmings(k,{paint:'red',nose:1.98,tail:1.96,wide:1.84,light:.15,lightY:.68,doors:[-.62,.62],mirror:[.6,1.02],grille:false})
   k.box('black',0,.55,1.97,.8,.16,.06,.04);for(const x of [-.2,.2])k.rod('amber',x,.56,2.02,.07,.05,PI/2)
   // Two stripes from nose to tail.
   pair(s=>{const x=s*.2;band(k,'cream',[[.78,.965],[1.52,.858],[1.72,.81]],.24,x);band(k,'cream',[[-.72,1.45],[-.4,1.458],[.02,1.462]],.24,x);band(k,'cream',[[-1.74,.965],[-1.58,.975],[-1.44,.98]],.24,x)
     k.add(new T.CircleGeometry(.23,24),'seven',s*.925,.7,-.0,0,s*PI/2)
     k.rod('chrome',s*.42,.33,-2,.07,.2,PI/2)})
   // A small wing on two feet.
   k.box('red',0,1.2,-1.8,1.5,.05,.3,.02,.12);pair(s=>k.box('red',s*.52,1.07,-1.78,.05,.24,.2,.02))
   return .37
 },
 // A pickup with a wooden bed and its load.
 cargreen(k){
   const top=[[-1.98,.42,.05],[-1.98,.6,.02],[-.42,.6],[-.42,.98],[.92,1],[1.62,.94,.24],[1.92,.76,.12],[1.98,.42,.06]]
   shell(k,'teal',top,{wide:1.8,round:.1,ends:.1})
   cabin(k,'teal',{from:.96,top:1.66,wide:1.58,taper:.12,round:.09,
     glass:[[-.36,.9],[-.32,1.6],[.42,1.6],[.82,.9]],frame:[[-.44,.93],[-.38,1.63,.06],[.46,1.63,.08],[.92,.93]],
     holes:[[[-.24,1.02,.05],[-.22,1.52,.06],[.36,1.52,.07],[.64,1.02,.06]]],roof:[[-.46,1.54],[-.4,1.7,.1],[.4,1.72,.12],[.58,1.54]]})
   wheels(k,{r:.41,wide:.32,track:.83,front:1.22,rear:-1.22,rim:'cream'})
   trimmings(k,{paint:'teal',nose:1.95,tail:1.98,wide:1.8,light:.15,lightY:.72,doors:[-.3,.72],mirror:[.74,1.08]})
   // Bed: boards, stakes, round fenders and a tailgate.
   k.box('pale',0,.66,-1.2,1.5,.06,1.52)
   for(const y of [.8,.97])pair(s=>k.box('wood',s*.8,y,-1.2,.07,.13,1.54,.02))
   pair(s=>{for(const z of [-1.92,-1.2,-.5])k.box('steel',s*.845,.86,z,.03,.44,.08,.01);k.add(across(line([[-.56,0,.02],[-.5,.3,.2],[0,.46,.26],[.5,.3,.2],[.56,0,.02]]),.26,.06),'teal',s*.86,.5,-1.22)})
   for(const y of [.8,.97])k.box('wood',0,y,-1.96,1.5,.13,.07,.02);for(const y of [.8,.97])k.box('wood',0,y,-.46,1.5,.13,.06,.02)
   k.box('pale',-.32,.94,-.86,.62,.5,.56,.03,0,.12);for(const y of [.84,1.05])k.box('wood',-.32,y,-.86,.65,.07,.59,.02,0,.12)
   turnedTire(k,.36,.8,-1.42);pair(s=>k.box('chrome',s*.35,.955,1.3,.03,.02,.5,.01,.08))
   return .363
 },
 // A family wagon with wooden sides, off to the beach.
 caryellow(k){
   const top=[[-1.97,.42,.06],[-1.98,.98,.06],[.8,1],[1.6,.92,.24],[1.95,.76,.12],[1.99,.42,.06]]
   shell(k,'sun',top,{wide:1.78,ends:.1})
   cabin(k,'sun',{from:.96,top:1.56,wide:1.58,taper:.14,round:.08,
     glass:[[-1.92,.9],[-1.78,1.5],[.3,1.5],[.84,.9]],frame:[[-1.97,.93],[-1.84,1.53,.08],[.34,1.53,.07],[.92,.93]],
     holes:[[[-1.76,1.02,.05],[-1.68,1.43,.06],[-1.08,1.43,.03],[-1.08,1.02,.03]],[[-.98,1.02,.03],[-.98,1.43,.03],[-.3,1.43,.03],[-.3,1.02,.03]],[[-.2,1.02,.03],[-.2,1.43,.03],[.24,1.43,.05],[.6,1.02,.05]]],
     roof:[[-1.88,1.44],[-1.8,1.59,.08],[.28,1.6,.12],[.46,1.44]]})
   wheels(k,{face:'sun',rim:'chrome'})
   trimmings(k,{paint:'sun',nose:1.98,tail:1.97,wide:1.78,light:.14,lightY:.68,doors:[-1.03,-.25,.72]})
   pair(s=>{for(const [z,w] of [[.23,.88],[-.64,.7]]){k.label('wood',s*.888,.66,z,w,.28,s*PI/2);for(const y of [.51,.81])k.box('pale',s*.892,y,z,.02,.045,w,.005)}
     // Roof rack.
     k.box('chrome',s*.52,1.68,-.72,.04,.04,1.7,.015);for(const z of [-1.46,-.72,.02])k.box('chrome',s*.52,1.63,z,.04,.1,.04)})
   for(const z of [-1.3,-.72,-.14])k.box('chrome',0,1.68,z,1.06,.03,.05,.01)
   // A board and a suitcase on top.
   k.add(across(line([[-1.15,0,.03],[-1.05,.06,.05],[.9,.06,.05],[1.24,.16,.02],[1.05,0,.05]]),.42,.03),'cream',-.24,1.7,-.62);k.box('red',-.24,1.768,-.7,.07,.012,1.9)
   k.box('leather',.26,1.82,-.86,.4,.24,.74,.05);for(const z of [-1.08,-.64])k.box('pale',.26,1.82,z,.415,.255,.05,.01)
   return .35
 },
 bus(k){
   const body=line([[-1.97,LOW,.05],[-1.98,1.62,.18],[.98,1.62,.14],[1.12,.98,.05],[1.8,.92,.16],[1.96,.78,.08],[1.98,.42,.05],[1.9,LOW,.05],arch(1.42,.3,.35,LOW),arch(-1.15,.3,.35,LOW)])
   k.add(across(body,1.28,.09),'sun');k.box('black',0,.42,0,.9,.36,3.6,.05)
   wheels(k,{r:.29,wide:.22,track:.57,front:1.42,rear:-1.15,bumps:false})
   pair(s=>{
     for(let i=0;i<6;i++){k.box('black',s*.63,1.24,-1.66+i*.42,.03,.38,.35,.012);k.box('glass',s*.637,1.24,-1.66+i*.42,.03,.32,.29,.01)}
     for(const y of [.62,.92])k.box('black',s*.637,y,-.46,.02,.045,2.96)
     k.label('bus',s*.647,.775,-.5,1.3,.2,s*PI/2)
     k.box('glass',s*.637,1.18,.94,.03,.34,.16,.01)
     turnedLight(k,s*.42,.66,1.96,.095);k.box('lamp',s*.48,.66,-1.99,.14,.12,.04,.02);k.box('amber',s*.46,1.52,-1.985,.12,.08,.04,.02);k.box('amber',s*.46,1.55,1.0,.12,.08,.06,.02)
     k.box('black',s*.72,1.1,1.16,.05,.2,.12,.02);k.box('steel',s*.68,1.02,1.12,.1,.02,.02)
   })
   k.box('glass',0,1.26,1.045,1.06,.42,.05,.02,-.2);k.box('sun',0,1.26,1.06,.04,.44,.06,0,-.2);k.box('glass',0,1.24,-1.985,.74,.4,.03,.02)
   k.box('black',0,.62,1.965,.5,.24,.05,.02);for(let i=0;i<4;i++)k.box('chrome',0,.54+i*.055,1.995,.46,.018,.02)
   k.box('black',0,.36,2,1.24,.14,.1,.03);k.box('black',0,.36,-2,1.24,.14,.1,.03);k.label('plate',0,.5,-1.986,.28,.1,PI)
   // The stop sign, a door seam and the ribs of the roof.
   k.add(new T.CylinderGeometry(.13,.13,.02,8).rotateY(PI/8).rotateX(PI/2),'red',-.78,.98,.5);k.box('steel',-.69,.98,.49,.12,.03,.02);k.label('stop',-.78,.98,.514,.17,.17);k.label('stop',-.78,.98,.486,.17,.17,PI)
   for(const z of [-1.4,-.7,0,.6])k.box('sun',0,1.625,z,1.06,.03,.05,.012);k.box('cream',0,1.63,-1.05,.4,.05,.3,.02)
   return .69
 }
}
function turnedTire(k,x,y,z){k.turned('rubber',[[.17,-.1],[.28,-.12],[.34,-.06],[.34,.06],[.28,.12],[.17,.1],[.17,-.1]],x,y,z,18);k.turned('cream',[[.17,.06],[.1,.02],[0,.03]],x,y,z,14)}
function turnedLight(k,x,y,z,r){k.turned('chrome',[[r*1.2,-.03],[r*1.2,.03],[r,.05]],x,y,z,16,PI/2);k.turned('lens',[[r,.03],[r*.6,.06],[0,.07]],x,y,z,16,PI/2)}

// The same kind of car in few triangles, for shelves far away: [geometry, part].
// It lies along x, about 4 units long.
export function shelfCar(){
 const w=1.8,out=[],put=(g,part)=>out.push([g.rotateY(PI/2),part]),round=(shape,wide,r)=>across(shape,wide,r,{steps:1,curve:3})
 put(lean(round(line([[-1.9,LOW,.08],[-1.98,.42,.06],[-1.98,.78,.16],[-1.8,.97,.2],[-1,1],[.7,.98],[1.6,.86,.3],[1.96,.68,.16],[1.96,LOW,.06],arch(1.2,.38,.47,LOW),arch(-1.2,.38,.47,LOW)]),w,.1),.6,1.05,.06,.14),'body')
 put(lean(round(line([[-1.42,.9],[-.8,1.4,.1],[.16,1.4,.1],[.8,.9]]),1.5,.03),.95,1.45,.18),'glass')
 put(lean(round(line([[-1.02,1.36],[-.8,1.47,.12],[.14,1.47,.1],[.32,1.36]]),1.58,.05),.95,1.45,.18),'body')
 for(const s of [-1,1])for(const [a,b] of [[-1.5,-.86],[.88,.24],[-.42,-.42]]){const g=new T.BoxGeometry(.06,hypot(b-a,.5),.1).rotateX(Math.atan2(b-a,.5)).translate(s*.7,1.17,(a+b)/2);put(g,'body')}
 put(soft(w*.6,.34,3.4,.04).translate(0,.44,0),'dark')
 for(const z of [-1.2,1.2])for(const s of [-1,1]){
   put(new T.LatheGeometry([[.2,-.14],[.36,-.15],[.39,-.08],[.39,.08],[.36,.15],[.24,.15]].map(p=>new T.Vector2(...p)),14).rotateZ(s>0?-PI/2:PI/2).translate(s*.84,.39,z),'dark')
   put(new T.LatheGeometry([[.25,.12],[.2,.08],[.08,.16],[0,.17]].map(p=>new T.Vector2(...p)),12).rotateZ(s>0?-PI/2:PI/2).translate(s*.84,.39,z),'trim')
 }
 for(const s of [-1,1]){put(new T.CylinderGeometry(.13,.15,.08,12).rotateX(PI/2).translate(s*.58,.69,1.95),'trim');put(soft(.26,.13,.06,.02).translate(s*.6,.74,-1.95),'lamp');put(new T.BoxGeometry(.22,.012,.7).translate(s*.18,1.475,-.33),'trim')}
 for(const z of [-1.99,1.99])put(soft(w*.92,.13,.12,.04).translate(0,.42,z),'trim')
 return out
}

// ---- All of it, by the names larder.js knows ----------------------------------------------
const builds={...Object.fromEntries(Object.entries(cars).map(([id,make])=>[id,()=>{const k=builder(),size=make(k);return k.finish(size,.6)}])),castle:()=>{const k=builder(),size=castle(k);return k.finish(size,.12)},
 trex:()=>{const k=builder(),size=trex(k);return k.finish(size,.16)},triceratops:()=>{const k=builder(),size=triceratops(k);return k.finish(size,.24)},
 ...Object.fromEntries(chest.map(id=>[id,()=>{const k=names.indexOf('satin'),[x,y,w,h]=decals.grain;return carve(id,[(k%ROW+.5)*CELL/SIZE,(floor(k/ROW)+.5)*CELL/SIZE],[x+2,y+2,w-4,h-4].map(v=>v/SIZE))}]))}
export const built=id=>id in builds
// Many of them as one geometry: a list of {id, matrix}.
export function gatherToys(list){
 const parts=list.map(({id,matrix})=>toyShape(id).clone().applyMatrix4(matrix))
 return parts.length?mergeGeometries(parts):new T.BufferGeometry()
}
const made=new Map()
// Built once: every course that shows a toy shares its shape.
export function toyShape(id){
 if(!made.has(id))made.set(id,builds[id]())
 return made.get(id)
}
