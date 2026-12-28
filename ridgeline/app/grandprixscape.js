// Draws the Kitchen Grand Prix. The road, its edges and what is solid come from
// grandprix.js. Everything here stands behind the barrier and is only scenery.
import {mote} from './weather.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {follow,windows} from './lighting.js'
import {picture as load} from './pictures.js'
import {grain,photo,planks,pools} from './surface.js'
import {kitchenRoom,pendants} from './kitchenroom.js'
import {scanSet,gather} from './scans.js'
import {split} from './cull.js'
import {drawDebris} from './debris.js'
import {openLarder} from './larder.js'
import {bakery} from './bakes.js'
import {trafficCone} from './pantry.js'
import {trackKit} from './trackkit.js'
import {festoon} from './evening.js'
import {bringToLife} from './life.js'
import {airClock} from './clutter.js'
import {kitchen,sections,beside,life} from './grandprix.js'
import {dive,shortcut,showKinds} from './grandprixshow.js'
import {relief,block,stud,groove,swell,wrapped,lucky} from './floor.js'
import {mixer,teatime,racks,sieve,wet,hot,giantKinds} from './grandprixgiants.js'
import {startLine,toastIsland,sink,breakfast,tunnel,hob,bakerCorner,infield,edges,chevrons,bunting,crowd,club as clubThings} from './grandprixprops.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const {path,length,bounds}=kitchen,n=path.length

export function* grandprixSteps(loose){
 const scene=new T.Scene(),time={value:0}
 const image=file=>load(file,{repeat:false})
 // ---- Light: the same room and the same late sun as the Kitchen
 scene.fog=new T.FogExp2(0xb98f86,.0016)
 const pano=image('kitchen.jpg')
 pano.mapping=T.EquirectangularReflectionMapping
 // The photo is only seen in reflections. The room itself is built.
 scene.environment=pano
 scene.background=new T.Color(0x3a2c30)
 scene.environmentRotation.y=-.98
 scene.environmentIntensity=.42
 scene.userData.studio={pano,panels:[[-.6,.75,7,4,0xffe2b8,9],[2.2,.9,2,9,0xcfe6ff,5],[1.1,1.35,3,3,0xfff4e2,5]]}
 const sun=new T.DirectionalLight(0xffc07c,5.5)
 sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-32,right:32,bottom:-31,top:31,near:.5,far:95})
 sun.shadow.bias=-.00013;sun.shadow.normalBias=.026;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0x99a2ee,0xc08a55,.85))
 windows(scene,{width:290,depth:230,height:24,x:-3,z:-5,wall:11})
 const bounce=new T.DirectionalLight(0xa9b4ff,.4)
 bounce.position.set(9,7,9);scene.add(bounce)
 const room=kitchenRoom(scene,bounds),lamplit=m=>pools(m,pendants(bounds))

 let seed=97
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 function paint(w,h,draw){
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   draw(canvas.getContext('2d'),w,h)
   const tex=new T.CanvasTexture(canvas)
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   return tex
 }
 const mat=(color,props={})=>new T.MeshStandardMaterial({color,...props})
 // One mesh per material.
 const batches=new Map()
 let target=null
 function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z))
   if(target){target.push({geometry:g,material:m});return}
   if(!batches.has(m))batches.set(m,[])
   batches.get(m).push(g.index?g.toNonIndexed():g)
 }
 const box=(m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>add(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz)
 const cylinder=(m,x,y,z,r,h,k=32)=>add(new T.CylinderGeometry(r,r,h,k),m,x,y,z)
 const ring=(m,x,y,z,r,t)=>add(new T.TorusGeometry(r,t,8,48),m,x,y,z,PI/2)
 const lathe=(m,points,x,y,z,k=36)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k),m,x,y,z)
 const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,2,64,64,64)
   g.addColorStop(0,'#351502bd');g.addColorStop(.6,'#3b170854');g.addColorStop(1,'#431e0900')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })})
 const shade=(x,z,w,d,y=.012)=>add(new T.PlaneGeometry(w,d),shadow,x,y,z,-PI/2)
 const wood=image('oak.jpg')
 wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.anisotropy=8
 const tile=name=>{const t=image('photo-'+name+'.webp');t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}

 // ---- Counter: oak, with the sink cut out of it ------------------------------------
 const oak=lamplit(planks(grain(mat(0xffe0b4,{map:wood,roughness:.42}),{scale:1.1,tone:.04,bump:.002,gloss:.2})))
 {
   // Along the sink the squares get small enough to hide under its rim.
   const pos=[],uv=[],put=(x,z,s)=>{for(const [u,v] of [[0,0],[0,s],[s,s],[0,0],[s,s],[s,0]]){pos.push(x+u,0,z+v);uv.push((x+u)/40,-(z+v)/51)}}
   const sunk=(x,z,pad)=>{const s=kitchen.near(x,z);if(!s)return false;const {p,off}=s,wall=off>0?p.right:p.left;return p.lift<.1&&abs(off)<wall+pad+(kitchen.level(p,off>0?p.right:-p.left)<-.02?1.9:1.1)}
   for(let x=bounds.x0;x<bounds.x1;x+=2)for(let z=bounds.z0;z<bounds.z1;z+=2){
     if(!sunk(x+1,z+1,2)){put(x,z,2);continue}
     for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(!sunk(x+i*.5+.25,z+j*.5+.25,0))put(x+i*.5,z+j*.5,.5)
   }
   const g=new T.BufferGeometry(),up=new Float32Array(pos.length)
   for(let i=1;i<up.length;i+=3)up[i]=1
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(up,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   const top=new T.Mesh(g,oak);top.receiveShadow=true;scene.add(top);split(top,32)
   const w=bounds.x1-bounds.x0,d=bounds.z1-bounds.z0,x=(bounds.x0+bounds.x1)/2,z=(bounds.z0+bounds.z1)/2
   // The edge in short lengths: one long thin box bled through the road in dots.
   const side=(long,u,v,turn)=>{const k=Math.ceil(long/16);for(let i=0;i<k;i++){const o=(i+.5)*long/k-long/2;add(new T.PlaneGeometry(long/k,1.4),oak,u+o*cos(turn),-.7,v-o*sin(turn),0,turn)}}
   side(w,x,z+d/2,0);side(w,x,z-d/2,PI);side(d,x+w/2,z,PI/2);side(d,x-w/2,z,-PI/2)
 }
 yield

 const club=trackKit(scene,kitchen,{seed:41})
 // ---- Surfaces of the road ------------------------------------------------------------
 // Pictures are 18 units square.
 const S=1024
 // Drawn, not photographed: two or three tones and one large pattern each, so the
 // road stays calm at speed. `wrap` repeats a shape across the edges.
 const wrap=(c,draw)=>{for(const u of [-S,0,S])for(const v of [-S,0,S]){c.save();c.translate(u,v);draw();c.restore()}}
 const blots=(c,count,colors,from=30,to=140)=>{for(let i=0;i<count;i++){
   const x=rand()*S,y=rand()*S,r=from+rand()*(to-from),color=colors[i%colors.length]
   wrap(c,()=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)})
 }}
 // A line drawn with a stick of chalk: soft, a little broken, never quite straight.
 const chalk=(c,points,width=9,color='#efe9d8')=>{
   c.lineCap=c.lineJoin='round'
   for(const [k,a] of [[1,'a8'],[.55,'d0']]){c.strokeStyle=color+a;c.lineWidth=width*k;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x+(rand()-.5)*2,y+(rand()-.5)*2):c.moveTo(x,y));c.stroke()}
 }
 // Long grain with an eye here and there, in a darker tone of the same wood.
 const flame=(c,x,y,w,h,ink)=>{
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle=ink
   const eye=rand()<.45?y+h*(.25+rand()*.5):null,at=x+w*(.3+rand()*.4),sway=rand()*6
   for(let i=0;i<9;i++){const u=x+(i+.3+rand()*.4)*w/9;c.lineWidth=2+rand()*5;c.beginPath();for(let v=y-10;v<=y+h+10;v+=10){const pull=eye===null?0:Math.exp(-(((v-eye)/60)**2))*(u<at?-1:1)*w*.13;c.lineTo(u+pull+4*sin(v*.012+sway+i*.3),v)}c.stroke()}
   if(eye!==null)for(const k of [1,.45]){c.lineWidth=4;c.beginPath();c.ellipse(at,eye,w*.07*k,34*k,0,0,7);c.stroke()}
   c.restore()
 }
 const surfaces={
   // The school board: green-black slate with the doodles of whoever raced last.
   slate:mat(0xffffff,{roughness:.74,map:paint(S,S,c=>{
     c.fillStyle='#3f6a70';c.fillRect(0,0,S,S);blots(c,26,['#2c4c5860','#6f9a9040'],90,240)
     c.strokeStyle='#dfe6da12';c.lineWidth=46;for(let i=0;i<9;i++){const x=rand()*S,y=rand()*S;wrap(c,()=>{c.beginPath();c.arc(x,y,120+i*14,i,i+1.5);c.stroke()})}
     for(const y of [S*.12,S*.62])chalk(c,[[S/2,y],[S/2,y+90],[S/2,y+180]],15)
     // An arrow, a star, a race car, a cup and a flag.
     for(const x of [S*.24,S*.76])chalk(c,[[x-58,S*.46],[x,S*.4],[x+58,S*.46]],15,'#f0bd4a')
     chalk(c,Array.from({length:11},(_,i)=>{const a=i*PI*.4-.3,r=i%2?20:46;return [S*.14+cos(i*PI/5)*(i%2?18:44),S*.8+sin(i*PI/5)*(i%2?18:44)]}),6)
     {const x=S*.66,y=S*.86;chalk(c,[[x,y],[x+10,y-34],[x+52,y-40],[x+80,y-70],[x+124,y-68],[x+140,y-38],[x+176,y-30],[x+178,y],[x,y]],7);for(const u of [40,136])chalk(c,Array.from({length:13},(_,i)=>[x+u+cos(i*PI/6)*20,y+4+sin(i*PI/6)*20]),7)}
     {const x=S*.8,y=S*.16;chalk(c,[[x,y],[x,y+92]],7);for(let i=0;i<3;i++)for(let k=0;k<4;k++)if((i+k)%2){c.fillStyle='#efe9d8a0';c.fillRect(x+4+k*20,y+i*18,20,18)}chalk(c,[[x,y],[x+84,y],[x+84,y+54],[x,y+54]],5)}
     {const x=S*.16,y=S*.2;chalk(c,[[x-34,y],[x+34,y],[x+26,y+44],[x,y+58],[x-26,y+44],[x-34,y]],6);chalk(c,[[x,y+58],[x,y+82]],6);chalk(c,[[x-26,y+84],[x+26,y+84]],8)}
   })}),
   // Bread boards side by side, oiled dark honey.
   board:mat(0xffffff,{roughness:.5,map:paint(S,S,c=>{
     const tones=['#a56b35','#965d2c','#b17a41','#8d5629','#ab7239'],w=S/6
     for(let i=0;i<6;i++)for(let y=-((i*317)%340),k=0;y<S;k++){
       const h=(k+i)%3===2?340:512;c.fillStyle=tones[(i*3+k*2)%5];c.fillRect(i*w,y,w,h);flame(c,i*w,y,w,h,'#5f351638')
       c.fillStyle='#3d210e80';c.fillRect(i*w-1,y,3,h);c.fillRect(i*w,y,w,3);c.fillStyle='#ffdca430';c.fillRect(i*w+2,y+3,w-4,3);y+=h
     }
   })}),
   // The sink: enamel steel in cool teal, with raised dots for the tires.
   steel:mat(0xffffff,{metalness:.1,roughness:.5,map:paint(S,S,c=>{
     c.fillStyle='#54808a';c.fillRect(0,0,S,S);blots(c,18,['#2f5a6640','#8fb9bc38'],120,280)
     for(let i=0;i<8;i++)for(let j=0;j<8;j++){const x=(i+.25+(j%2)*.5)*S/8,y=(j+.5)*S/8;c.fillStyle='#2b515c70';c.beginPath();c.ellipse(x+3,y+5,21,17,0,0,7);c.fill();c.fillStyle='#7ba5aa';c.beginPath();c.ellipse(x,y,19,15,0,0,7);c.fill();c.fillStyle='#c5dcd8b0';c.beginPath();c.ellipse(x-5,y-5,8,5,-.5,0,7);c.fill()}
   })}),
   // A checked tablecloth, pulled tight, with creases.
   cloth:mat(0xffffff,{roughness:.9,map:paint(S,S,c=>{
     c.fillStyle='#ecdcbc';c.fillRect(0,0,S,S);const w=S/8
     for(let i=0;i<4;i++){c.fillStyle='#b23a2a90';c.fillRect(i*2*w,0,w,S);c.fillRect(0,i*2*w,S,w)}
     for(let i=0;i<4;i++){c.fillStyle='#7d231c50';for(const u of [6,w-14]){c.fillRect(i*2*w+u,0,8,S);c.fillRect(0,i*2*w+u,S,8)}}
     blots(c,12,['#6a2a1424','#fff2d42a'],120,240)
   })}),
   // The griddle: cast iron with broad ribs, warm where the flames lick it.
   iron:mat(0xffffff,{roughness:.55,metalness:.2,map:paint(S,S,c=>{
     c.fillStyle='#3d3b42';c.fillRect(0,0,S,S);blots(c,16,['#25242c60','#7a4a3440'],120,260)
     for(let j=0;j<10;j++){const y=j*S/10,h=S/10;c.fillStyle='#201f2680';c.fillRect(0,y,S,h*.24);c.fillStyle='#8a7f8430';c.fillRect(0,y+h*.24,S,h*.1);c.fillStyle='#e0762c22';c.fillRect(0,y+h*.06,S,h*.1)}
     for(const y of [S*.12,S*.62])chalk(c,[[S/2,y],[S/2,y+90],[S/2,y+180]],15,'#f0c36a')
   })}),
   // Flour on the bread boards, swept aside by a hand.
   flour:mat(0xffffff,{roughness:.94,map:paint(S,S,c=>{
     const tones=['#a56b35','#965d2c','#b17a41'],w=S/4
     for(let i=0;i<4;i++){c.fillStyle=tones[i%3];c.fillRect(i*w,0,w,S);flame(c,i*w,0,w,S,'#5f351638');c.fillStyle='#3d210e70';c.fillRect(i*w-1,0,3,S)}
     blots(c,34,['#f0e2c8c0','#e8d6b6a0'],70,190)
     for(let i=0;i<7;i++){const x=rand()*S,y=rand()*S,a=rand()*7;for(let k=0;k<4;k++)wrap(c,()=>{c.strokeStyle='#a87a4a44';c.lineWidth=11;c.lineCap='round';c.beginPath();c.arc(x,y,70+k*22,a,a+1.3);c.stroke()})}
     for(let i=0;i<60;i++){const x=rand()*S,y=rand()*S,r=3+rand()*7;wrap(c,()=>{c.fillStyle='#f5ead4c0';c.beginPath();c.arc(x,y,r,0,7);c.fill()})}
   })})
 }
 // How high it all is. White is the top, see floor.js.
 {
   const luck=lucky(77),deep={
     // Large slates with worn edges, no two quite level.
     slate:[(c,s)=>{
       c.fillStyle='#000';c.fillRect(0,0,s,s);const h=s/4
       for(let j=0;j<4;j++)for(let i=-1;i<4;i++){const x=(i+(j%2)*.5)*s/3,t=.86+.14*(((i+3)%3*5+j*3)%7)/6;for(const u of i<0||i>1?[0,s,-s]:[0])block(c,x+u+1.5,j*h+1.5,s/3-3,h-3,t,8,9)}
       swell(c,s,luck,16,.07)
     },{deep:.24}],
     // Bread boards: gaps between them, joints across, and the grain cut in a little.
     board:[(c,s)=>{
       c.fillStyle='#000';c.fillRect(0,0,s,s);const w=s/6,k=s/S
       for(let i=0;i<6;i++)for(let y=-((i*317)%340),n=0;y<S;n++){const h=(n+i)%3===2?340:512,t=.84+.16*((i*5+n*3)%4)/3;block(c,i*w+1.2,y*k+1.2,w-2.4,h*k-2.4,t,7,6)
         // Wooden plugs over the screws at both ends.
         for(const v of [26,h-26])for(const u of [.24,.76]){c.fillStyle='rgba(0,0,0,.42)';c.beginPath();c.arc((i+u)*w,(y+v)*k,7,0,7);c.fill();c.fillStyle='#e4e4e4';c.beginPath();c.arc((i+u)*w,(y+v)*k,5,0,7);c.fill()}
         for(let q=1;q<5;q++)groove(c,Array.from({length:14},(_,m)=>[(i+q/5)*w+2.4*Math.sin(m*.9+q*2+i),(y+20+(h-40)*m/13)*k]),1.6,.55,1)
         y+=h}
     },{deep:.22}],
     // Studs that stand up from the steel.
     steel:[(c,s)=>{c.fillStyle='#464646';c.fillRect(0,0,s,s);swell(c,s,luck,12,.1);for(let i=0;i<8;i++)for(let j=0;j<8;j++)stud(c,(i+.25+(j%2)*.5)*s/8,(j+.5)*s/8,s*.022,.28,1)},{deep:.2,shade:.32}],
     // A quilted cloth: each check a cushion, with the seams pulled in.
     cloth:[(c,s)=>{
       const w=s/8,d=c.createImageData(s,s);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const u=(x/w)%1*2-1,v=(y/w)%1*2-1,puff=(1-u**6)*(1-v**6),weave=.05*Math.sin(x*1.57)*Math.sin(y*1.57),n=(y*s+x)*4;d.data[n]=d.data[n+1]=d.data[n+2]=255*max(0,min(1,.12+.8*puff**.6+weave));d.data[n+3]=255}
       c.putImageData(d,0,0);swell(c,s,luck,18,.16,.05,.12)
     },{deep:.26,shade:.42}],
     // The ribs of a griddle.
     iron:[(c,s)=>{
       c.fillStyle='#1c1c1c';c.fillRect(0,0,s,s);const h=s/10
       for(let j=0;j<10;j++)for(let i=-1;i<2;i++){const x=(i*.5+(j%2)*.25)*s;for(const u of i<0?[0,s]:[0])block(c,x+u+3,j*h+h*.17,s/2-6,h*.83,1,6,8)}
     },{deep:.2}],
     // Flour over boards, combed by a hand and by the wind.
     flour:[(c,s)=>{
       const d=c.createImageData(s,s);for(let y=0;y<s;y++)for(let x=0;x<s;x++){const a=2*PI/s,v=.6+.26*Math.sin(y*a*17+2.1*Math.sin(x*a*2)+.8*Math.sin(x*a*5+y*a*2))*(.65+.35*Math.sin(x*a*2+1)*Math.sin(y*a*3))+.1*Math.sin(x*a*3+y*a)*Math.sin(y*a*2),n=(y*s+x)*4;d.data[n]=d.data[n+1]=d.data[n+2]=255*v;d.data[n+3]=255}
       c.putImageData(d,0,0);swell(c,s,luck,26,.22,.05,.14)
       // Tracks of the cars before, side by side.
       for(const u of [.2,.27,.66,.73])wrapped(c,s,()=>groove(c,Array.from({length:33},(_,m)=>[(u+.035*Math.sin(m/32*2*PI+u*9))*s,m/32*s]),9,.36,5))
     },{deep:.24,shade:.4}]
   }
   const dry=surfaces.steel.clone();surfaces.dry=dry;surfaces.steel=wet(surfaces.steel,time);surfaces.iron=hot(surfaces.iron,time)
   for(const k in deep)relief(surfaces[k],...deep[k])
 }
 yield
 // A strip along the lap, from distance d0 to d1. `at(p, t)` is the place across
 // the road and the height over it, for t from 0 (left) to 1.
 const strip=(d0,d1,cols,at,uv,step=1)=>ribbon(path,floor(d0/length*n),min(n,round(d1/length*n)),cols,at,uv,step)
 // The same from one point of a road to another, for a second road too.
 function ribbon(list,i0,i1,cols,at,uv,step=1){
   const pos=[],tex=[],idx=[],W=cols+1
   let rows=0
   for(let i=i0;;i=min(i1,i+step)){
     const p=list===path?path[i%n]:list[i],d=list===path?p.distance+(i>=n?length:0):p.s
     for(let k=0;k<=cols;k++){const [off,y]=at(p,k/cols);pos.push(p.x-p.dz*off,y,p.z+p.dx*off);tex.push(...uv(off,d,k/cols,p))}
     rows++
     if(i>=i1)break
   }
   for(let r=0;r+1<rows;r++)for(let k=0;k<cols;k++){const a=r*W+k;idx.push(a,a+W+1,a+1,a,a+W,a+W+1)}
   // Seen from above, right is clockwise from ahead.
   for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]]
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);g.computeVertexNormals()
   return g
 }
 const show=(g,m,{cast=false,order=0,cut=true}={})=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=cast;o.renderOrder=order;scene.add(o);if(cut)split(o,40);return o}
 const road=(p,off,over=0)=>kitchen.level(p,off,0,true)+over
 const ends=sections.map((s,i)=>[s[0],sections[i+1]?.[0]??length,s])
 for(const [d0,d1,[,,,kind]] of ends)show(strip(d0,d1,12,(p,t)=>{const o=(t*2-1)*p.half;return [o,road(p,o,.016)]},(o,d)=>[o/18+.5,d/18]),surfaces[kind])

 // ---- Along both edges: a painted curb, then sugar ------------------------------------------
 const curb=grain(mat(0xffffff,{roughness:.6,map:paint(64,256,(c,w,h)=>{
   c.fillStyle='#ecdcbc';c.fillRect(0,0,w,h);c.fillStyle='#b8432f';c.fillRect(0,0,w,h/2);c.fillStyle='#5a201850';c.fillRect(0,h/2-5,w,5);c.fillRect(0,h-5,w,5)
 })}),{scale:3,tone:.05,bump:.003})
 // Rounded blocks, one red and one white, with a gap to rattle over.
 relief(curb,(c,s)=>{c.fillStyle='#000';c.fillRect(0,0,s,s);for(const y of [0,s/2])block(c,3,y+4,s-6,s/2-8,1,16,14)},{deep:.13,size:128,shade:.4})
 const crystals=paint(512,512,(c,w,h)=>{
   // Sugar in soft heaps, with a few large crystals.
   c.fillStyle='#f2d6a4';c.fillRect(0,0,w,h)
   for(let i=0;i<60;i++){const x=rand()*w,y=rand()*h,r=24+rand()*46;for(const u of [-w,0,w])for(const v of [-h,0,h]){const g=c.createRadialGradient(x+u-r*.2,y+v-r*.2,0,x+u,y+v,r);g.addColorStop(0,i%2?'#fff0cc90':'#d9a96a50');g.addColorStop(1,i%2?'#fff0cc00':'#d9a96a00');c.fillStyle=g;c.fillRect(x+u-r,y+v-r,2*r,2*r)}}
   for(let i=0;i<260;i++){const s=5+rand()*8;c.save();c.translate(rand()*w,rand()*h);c.rotate(rand()*3);c.fillStyle='#c9924e70';c.fillRect(1.5,2,s,s);c.fillStyle='#fff6e2';c.fillRect(0,0,s,s);c.restore()}
 })
 const sugar=mat(0xffffff,{map:crystals,roughness:.7})
 // Heaps with lumps in them.
 {const luck=lucky(5);relief(sugar,(c,s)=>{c.fillStyle='#777';c.fillRect(0,0,s,s);swell(c,s,luck,30,.5,.08,.2);for(let i=0;i<70;i++){const x=luck()*s,y=luck()*s,r=5+luck()*9,a=luck()*3;wrapped(c,s,()=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(-r/2-1,-r/2-1,r+2,r+2);c.fillStyle='#fff';c.fillRect(-r/2,-r/2,r,r);c.restore()})}},{deep:.12,size:256,shade:.3})}
 const suds=paint(512,512,(c,w,h)=>{
   c.fillStyle='#dfeef2';c.fillRect(0,0,w,h)
   for(let i=0;i<2600;i++){const x=rand()*w,y=rand()*h,r=2+rand()**3*24,g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r);g.addColorStop(0,'#ffffffd0');g.addColorStop(.75,'#e4f3f780');g.addColorStop(.93,'#9fc3cf90');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 })
 const foam=grain(mat(0xffffff,{map:suds,roughness:.22}),{scale:3,tone:.1,bump:.05,gloss:.3})
 for(const s of [-1,1]){
   show(strip(0,length,4,(p,t)=>{const o=s*(p.half-.5+(s>0?t:1-t));return [o,road(p,o,.02+.075*sin(PI*t)**.6)]},(o,d,t)=>[t,d/2.5]),curb)
   const wet=p=>p.distance>216&&p.distance<290
   for(const [d0,d1,m] of [[0,216,sugar],[216,290,foam],[290,length,sugar]])show(strip(d0,d1,3,(p,t)=>{const k=s>0?t:1-t,w=(s>0?p.right:p.left)-p.half+.5,o=s*(p.half+.4+k*w);return [o,road(p,min(abs(o),s>0?p.right:p.left)*s,.02+.2*k*k+.05*sin(o*3+p.distance*.8)*k)]},(o,d)=>[o/7,d/7]),m)
 }
 // Rubber laid down on the quick line, and the marks of drifts.
 {
   const marks=paint(256,1024,(c,w,h)=>{
     c.clearRect(0,0,w,h)
     const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#1a141000');g.addColorStop(.3,'#1a141034');g.addColorStop(.7,'#1a141034');g.addColorStop(1,'#1a141000');c.fillStyle=g;c.fillRect(0,0,w,h)
     for(let i=0;i<26;i++){const x=20+rand()*(w-40);c.strokeStyle='rgba(18,14,12,'+(.05+rand()*.16)+')';c.lineWidth=5+rand()*5;for(const u of [0,36]){c.beginPath();for(let y=-20;y<=h+20;y+=16)c.lineTo(x+u+12*sin(y/h*2*PI+i),y);c.stroke()}}
   })
   const lay=Array.from({length:n},(_,i)=>{let t=0;for(let k=-46;k<=46;k+=2)t+=path[(i+k+n)%n].turn;return clamp(t/47*120,-1,1)})
   const rubber=mat(0xffffff,{map:marks,transparent:true,opacity:.6,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1})
   for(const [d0,d1] of [[0,156],[171,length]])show(strip(d0,d1,6,(p,t)=>{const o=clamp(lay[p.i]*(p.half-3.4),p.lo+2.6,p.hi-2.6)+(t*2-1)*2.7;return [o,road(p,o,.03)]},(o,d,t)=>[t,d/26]),rubber,{order:1})
 }
 // The ramp: a sheet of plywood with tape and arrows, as on the Backyard's track.
 for(const [from,lip,,lo,hi] of kitchen.kickers)show(strip(from,lip+1,18,(p,t)=>{const o=lo-.5+t*(hi-lo+1);return [o,road(p,o,.03)+kitchen.level(p,o)-road(p,o)]},(o,d,t)=>[t,(d-from)/(lip-from)]),club.plywood(),{cast:true,cut:false})
 // Where one surface ends and the next begins: a strip of brass.
 const brass=mat(0xd0ab62,{metalness:.9,roughness:.34})
 for(const [d] of ends.slice(1,-1))show(strip(d-.5,d+.5,8,(p,t)=>{const o=(t*2-1)*p.half;return [o,road(p,o,.034)]},(o,d,t)=>[t,d]),brass,{cut:false})
 yield

 // ---- Barrier: paper straws on corks, and metal pipes at the sink and the hob ------------------
 const straw=(a,b)=>mat(0xffffff,{roughness:.58,map:paint(128,128,(c,w,h)=>{
   c.fillStyle=b;c.fillRect(0,0,w,h);c.fillStyle=a
   for(const x of [-w,0,w]){c.beginPath();c.moveTo(x,0);c.lineTo(x+w*.5,0);c.lineTo(x+w*1.5,h);c.lineTo(x+w,h);c.fill()}
 })})
 const chrome=mat(0xe9edf0,{metalness:1,roughness:.1}),copper=mat(0xc9794a,{metalness:.95,roughness:.28}),steel=surfaces.dry
 const straws={red:straw('#c0452f','#f0e2c6'),teal:straw('#2f7d7c','#f0e2c6'),yellow:straw('#dd9a2c','#f0e2c6'),navy:straw('#5f7a3c','#f0e2c6')}
 const rail=[['red',0],['yellow',98],['chrome',203],['yellow',296],['navy',328],['red',411],['copper',455],['yellow',529],['teal',582],['red',663]].map(([m,d],i,all)=>[d,all[i+1]?.[1]??length,straws[m]??{chrome,copper}[m]])
 // The stretches of a barrier that stand: none where the way over the hob leaves.
 const stand=(s,d0,d1)=>kitchen.closed(path,s,.4).map(([a,b])=>[max(d0,path[a].distance),min(d1,b>=n-1?length:path[b].distance)]).filter(([a,b])=>b-a>1)
 const cork=grain(mat(0xb98752,{roughness:.92}),{scale:5,tone:.18,bump:.01})
 const corks=[]
 for(const s of [-1,1]){
   for(const [from,to,m] of rail)for(const [d0,d1] of stand(s,from,to))for(const [r,h] of [[.36,.42],[.32,1.08]]){
     const g=strip(d0,d1,8,(p,t)=>{const a=-t*2*PI,wall=s>0?p.right:p.left,o=s*(wall+.46)+r*cos(a);return [o,road(p,s*wall,h+r*sin(a))]},(o,d,t)=>[t*2,d/2.6],2)
     show(g,m,{cast:true})
   }
   for(let d=4;d<length;d+=8.3){const {p}=beside(d);if(kitchen.open(p,s,.4))continue;const wall=s>0?p.right:p.left,o=s*(wall+1.02);corks.push([p.x-p.dz*o,road(p,s*wall),p.z+p.dx*o,d])}
 }
 {
   const g=new T.CylinderGeometry(.5,.46,1.75,14),o=new T.Object3D(),mesh=new T.InstancedMesh(g,cork,corks.length)
   corks.forEach(([x,y,z,d],i)=>{o.position.set(x,y+.82,z);o.rotation.set(.06*sin(d),d,.06*cos(d*3));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)})
   mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
 // Under the edge: boards down to the worktop, or the wall of the sink up to it.
 const ply=photo(mat(0xc99a62,{roughness:.8,side:T.DoubleSide}),{map:tile('boards'),scale:.14,depth:.05}),wall=mat(0xb9c1c6,{metalness:.9,roughness:.3,side:T.DoubleSide})
 for(const s of [-1,1]){
   const rim=p=>road(p,s*(s>0?p.right:p.left)),wide=p=>s>0?p.right:p.left,runs=[]
   let from=0,kind=null
   const of=p=>{const y=rim(p);return y<-.02?'sink':y>.05?'ply':null}
   for(let i=0;i<=n;i++){const k=i<n?of(path[i]):null;if(k!==kind){if(kind)runs.push([kind,path[from].distance,i<n?path[i].distance:length]);kind=k;from=i}}
   for(const [k,d0,d1] of runs){
     if(d1-d0<1)continue
     const flip=s>0?t=>t:t=>1-t
     if(k==='ply')show(strip(d0,d1,3,(p,t)=>{const u=flip(t),y=rim(p),o=wide(p)+[.1,1.5,1.62,1.7][round(u*3)];return [s*o,[y,y-.02,y-.2,-.02][round(u*3)]]},(o,d,t)=>[t,d/8],2),ply,{cast:true})
     else show(strip(d0,d1,6,(p,t)=>{const i=round(flip(t)*6),y=rim(p),o=wide(p)+[.1,.7,1.1,1.6,1.8,3,3.1][i];return [s*o,[y,y+.05,y*.7,y*.06,.07,.07,-.02][i]]},(o,d,t)=>[t,d/8],2),wall,{cast:true})
   }
 }
 yield

 // ---- Scans, placed clear of the road and of each other ----------------------------------------
 // The scans are often here first, so nothing is packed until it all has its place.
 let allPlaced;const placed=new Promise(resolve=>{allPlaced=resolve})
 const larder=openLarder(scene,shadow,placed),bakes=bakery({add,mat,paint,rand,box,ring,cylinder}),taken=[]
 const shelf=name=>{
   const scans=scanSet(name,{relief:name!=='hob'}),list=[],mesh=new T.Mesh(new T.BufferGeometry(),scans.material)
   mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh)
   Promise.all([scans.ready,placed]).then(([shapes])=>{mesh.geometry=gather(shapes,list);mesh.visible=true;split(mesh,32)}).catch(e=>console.error('Scans unavailable',e))
   return (id,x,y,z,turn=0,size=[1,1,1],tilt=0)=>list.push({id,matrix:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(tilt,turn,0,'YXZ')),new T.Vector3(...size))})
 }
 const sets={l:larder.stand,k:shelf('kitchen'),p:shelf('pantry'),h:shelf('hob')}
 // How far a spot is from the nearest barrier and the edge of the counter.
 const free=(x,z)=>{
   const s=kitchen.near(x,z);let d=min(x-bounds.x0,bounds.x1-x,z-bounds.z0,bounds.z1-z)
   if(s)d=min(d,s.off>0?s.off-s.p.right-1.7:-s.off-s.p.left-1.7)
   for(const [u,v,r] of taken)d=min(d,hypot(u-x,v-z)-r)
   return d
 }
 // id in a set, size, how much room it needs across.
 function put(name,x,z,turn=0,k=1,r=0,y=0){
   if(r&&free(x,z)<.2)return
   const [set,id]=name.split(':')
   sets[set](id,x,y,z,turn,[k,k,k])
   if(r){taken.push([x,z,r]);if(!y)shade(x,z,r*2.7,r*2.7)}
 }
 const claim=(x,z,r)=>taken.push([x,z,r])
 const kit={scene,time,rand,paint,mat,add,box,cylinder,ring,lathe,shade,put,claim,free,sets,larder,bakes,strip,ribbon,show,sugar,road,chrome,brass,copper,steel,ply,cork,straws,wood,surfaces,image,tile,club,festoon}
 const moving=[]
 for(const part of [startLine,dive,shortcut,mixer,teatime,racks,sieve,crowd,clubThings,toastIsland,sink,breakfast,tunnel,hob,bakerCorner,infield,edges,chevrons,bunting]){part(kit,moving);yield}
 club.flush()
 const things=bringToLife({scene,larder,add,mat,paint,rand,shadow,life})
 for(const [m,parts] of batches){
   const o=new T.Mesh(mergeGeometries(parts),m)
   o.castShadow=o.receiveShadow=m!==shadow&&!m.transparent
   scene.add(o)
 }
 yield
 // ---- Loose things
 const cone=trafficCone({add,mat,paint,rand}),cubeSkin=mat(0xffffff,{map:crystals,roughness:.75,emissive:0xe8b872,emissiveIntensity:.3})
 const piece=draw=>{target=[];draw();const parts=target;target=null;return parts}
 const props=drawDebris(scene,loose,spec=>piece(spec.kind==='cone'?cone:()=>add(new RoundedBoxGeometry(.84,.84,.84,2,.07),cubeSkin)))
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1500},()=>[(rand()-.5)*250,rand()*15,(rand()-.5)*190-5]).flat(),3))
 const flecks=new T.Points(motes,mote(new T.PointsMaterial({size:.035,color:0xffeabd,transparent:true,opacity:.5,depthWrite:false})));scene.add(flecks)
 const height=(x,z)=>kitchen.ground(x,z)
 height.grip=()=>1.06
 allPlaced()
 scene.userData.roamers={...showKinds(kit),...giantKinds(kit)}
 return {scene,height,solid:height,props,signal:kit.signal,items:[],loose:[],movers:things.movers,update(dt,x=0,z=0,y=0){
   follow(sun,x,z,-19,22,-20)
   time.value=airClock()%3600
   things.update(dt,x,z);room(time.value)
   for(const move of moving)move(time.value,dt,x,z,y)
   flecks.position.set(.55*sin(time.value*.43),.28*sin(time.value*.65),.24*cos(time.value*.61))
 }}
}
