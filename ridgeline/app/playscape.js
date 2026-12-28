// Draws the Toybox Grand Prix in the Playroom's own room: a race track somebody built on
// the floor from a rug, books, bedding, an orange stunt curve, cartons, bricks and
// foam tiles. The road, its edges and what is solid come from playprix.js.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {follow,windows} from './lighting.js'
import {picture} from './pictures.js'
import {grain,planks,pools} from './surface.js'
import {nursery,lampPools,GAP} from './nursery.js'
import {festoon,halos} from './evening.js'
import {density} from './weather.js'
import {drawDebris} from './debris.js'
import {openLarder} from './larder.js'
import {airClock} from './clutter.js'
import {trafficCone} from './pantry.js'
import {trackKit,curve} from './trackkit.js'
import {roomWidth,roomDepth} from './playroom.js'
import {jackBox,brickCrane,carousel} from './playprops.js'
import {pianoRun,space,party,chalk,crossing,GATE} from './playshow.js'
import {layout,sections,tower,fort,books,stunt,bed} from './playprix.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round,atan2,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const {path,length,near,level,beside}=layout,n=path.length
const tints=['#d2452f','#2c62b4','#e6a52a','#3f8f52','#e07a2c','#7a4a8c']

export function* toyboxSteps(loose){
 const scene=new T.Scene(),clock={value:0},moving=[]
 // ---- Light: the same room and the same late sun as the Playroom ---------------------------
 scene.background=new T.Color(0x3a2c30)
 scene.fog=new T.FogExp2(0xb98f86,.0012)
 const pano=picture('kitchen.jpg',{repeat:false})
 pano.mapping=T.EquirectangularReflectionMapping
 // The photo is only seen in reflections. The room itself is built.
 scene.environment=pano
 scene.environmentRotation.y=1.9
 scene.environmentIntensity=.42
 scene.userData.studio={pano,panels:[[2.7,.7,8,5,0xfff0d4,7],[-1,.9,2,9,0xcfe4ff,4],[.6,1.35,3,3,0xfff4e2,4]]}
 const sun=new T.DirectionalLight(0xffc07c,5.5)
 sun.castShadow=true;sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-32,right:32,bottom:-32,top:32,near:.5,far:130})
 sun.shadow.bias=-.0004;sun.shadow.normalBias=.045;sun.shadow.radius=2
 scene.add(sun,sun.target,new T.HemisphereLight(0x99a2ee,0xc08a55,.85))
 windows(scene,{width:300,depth:300,height:29,pane:[23,31],wall:14})
 const fill=new T.DirectionalLight(0xa9b4ff,.4);fill.position.set(-12,14,16);scene.add(fill)

 const kit=trackKit(scene,layout,{seed:613,margin:2.2})
 const {rand,paint,mat,add,put,wooden,box,cylinder,lathe,rod,tube,piece,flush,strip,show,many,road,claim,free,carton}=kit
 const C=(...a)=>new T.Color(...a),tone=C(),dummy=new T.Object3D();dummy.rotation.order='YXZ'
 let allPlaced;const placed=new Promise(r=>{allPlaced=r})
 const soft=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#2a140699');g.addColorStop(.6,'#2e180a40');g.addColorStop(1,'#34200e00');c.fillStyle=g;c.fillRect(0,0,128,128)
 })}),shade=(x,z,w,d,y=.03)=>add(new T.PlaneGeometry(w,d),soft,x,y,z,-PI/2)
 const ground=layout.land
 // ---- Floor and room ---------------------------------------------------------------------------
 const lamplit=m=>pools(m,lampPools)
 {
   const wood=picture('oak.jpg'),oak=lamplit(planks(grain(mat(0xffdcae,{map:wood,roughness:.42}),{scale:1.1,tone:.04,bump:.002,gloss:.2}),{width:5.6,long:52}))
   const w=roomWidth+2*GAP,d=roomDepth+2*GAP,g=new T.PlaneGeometry(w,d,8,8).rotateX(-PI/2),uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/34,uv.getY(i)*d/70)
   show(g,oak,{cut:false})
 }
 const larder=openLarder(scene,soft,placed,'toys'),room=nursery(scene)
 for(const [id,x,y,z,turn,k,tilt] of room.tops)larder.stand(id,x,y,z,turn,[k,k,k],tilt)
 yield

 // ---- Pictures of what the road is made of: two or three tones, one large pattern each -----------
 const cloth=(c,w,h,step=8,a=.06)=>{for(let y=0;y<h;y+=step){c.fillStyle='rgba(255,240,220,'+a+')';c.fillRect(0,y,w,step/2);c.fillStyle='rgba(20,10,30,'+a*1.3+')';c.fillRect(0,y+step/2,w,step/2)}}
 const rugRoad=mat(0xffffff,{roughness:.95,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#4b5270';c.fillRect(0,0,w,h)
   for(let i=0;i<26;i++){const x=rand()*w,y=rand()*h,r=70+rand()*120;for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h]){const g=c.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,i%2?'#5b628238':'#3c42603c');g.addColorStop(1,'#4b527000');c.fillStyle=g;c.fillRect(X-r,Y-r,2*r,2*r)}}
   cloth(c,w,h,16,.045)
 })})
 const painted=mat(0xffffff,{roughness:.6,map:paint(1024,1024,(c,w,h)=>{
   // Floorboards somebody was allowed to paint: across the road, two blues, worn edges.
   for(let i=0;i<8;i++){
     const y=i*h/8,b=h/8,k=rand()*7;c.save();c.beginPath();c.rect(0,y,w,b);c.clip();c.fillStyle=['#b98a54','#ad7d48','#c29560','#a57643'][i%4];c.fillRect(0,y,w,b)
     for(let j=0;j<6;j++){const v=y+(j+.5)*b/6;c.strokeStyle=j%2?'#8a5a2a30':'#fff0d038';c.lineWidth=4+rand()*6;c.beginPath();for(let x=-8;x<=w+8;x+=12)c.lineTo(x,v+7*sin(x*2*PI/w+k+j*.4));c.stroke()}
     c.restore();c.fillStyle='#7a4c2490';c.fillRect(0,y-3,w,6)
   }
 })})
 const covers=[['#c2452f','#f3dfb4'],['#2f5f9c','#f0c04a'],['#3f8458','#f3dfb4'],['#d99a2e','#7a2f22'],['#6a4684','#f0c04a'],['#d9703a','#2f3f5c']]
 const words=['THE FAST SNAIL','GOODNIGHT GEARS','TEN LITTLE TIRES','UP, UP AND OVER','THE BUMPY ROAD','MUD PIE MONDAY']
 const cover=covers.map(([a,b],k)=>mat(0xffffff,{roughness:.6,map:paint(1024,512,(c,w,h)=>{
   c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle='#00000018';for(let y=0;y<h;y+=32)c.fillRect(0,y,w,14)
   c.strokeStyle=b;c.lineWidth=12;c.strokeRect(34,34,w-68,h-68);c.lineWidth=4;c.strokeRect(56,56,w-112,h-112)
   c.fillStyle=b;c.font='800 118px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(words[k],w/2,h/2+6,w-190)
 })}))
 const quilt=mat(0xffffff,{roughness:.95,map:paint(1024,1024,(c,w,h)=>{
   const pair=['#33568f','#3f6aa6','#2f4d80','#4a77b0'];const q=w/4
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const x=i*q,y=j*q;c.fillStyle=pair[(i+j*3)%4];c.fillRect(x,y,q,q)
     const g=c.createRadialGradient(x+q*.4,y+q*.4,10,x+q/2,y+q/2,q*.75);g.addColorStop(0,'#ffffff20');g.addColorStop(1,'#0a103038');c.fillStyle=g;c.fillRect(x,y,q,q)
     if((i+j)%2){c.fillStyle=(i*3+j)%4===1?'#f0a23a':'#efdfba';c.beginPath();for(let k=0;k<10;k++){const a=k*PI/5+.2*(i-j),r=k%2?30:66;c.lineTo(x+q/2+r*sin(a),y+q/2-r*cos(a))}c.fill()}
     c.strokeStyle='#dfe8ff80';c.lineWidth=5;c.setLineDash([16,12]);c.strokeRect(x+15,y+15,q-30,q-30);c.setLineDash([])
   }
 })})
 const plastic=mat(0xffffff,{roughness:.6,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#ea7a22';c.fillRect(0,0,w,h)
   for(const [x,b,color] of [[0,90,'#d9641c'],[w-90,90,'#d9641c'],[w/2-120,240,'#f28c30']]){c.fillStyle=color;c.fillRect(x,0,b,h)}
   for(const x of [90,w-98,w/2-124,w/2+116]){c.fillStyle='#ffb07a70';c.fillRect(x,0,8,h);c.fillStyle='#8f441050';c.fillRect(x+8,0,6,h)}
   for(let j=0;j<2;j++){c.strokeStyle='#ffd9b0a0';c.lineWidth=26;c.lineJoin='round';c.beginPath();const y=j*h/2+h*.2;c.moveTo(w/2-70,y+60);c.lineTo(w/2,y);c.lineTo(w/2+70,y+60);c.stroke()}
   c.fillStyle='#8f441048';c.fillRect(0,h-6,w,6);c.fillRect(0,h/2-3,w,6)
 })})
 const kraft=mat(0xffffff,{roughness:.9,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#c8955c';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){c.fillStyle='#7c4a2018';c.fillRect(0,y,w,16)}
   for(let i=0;i<22;i++){c.fillStyle=i%2?'#ffe6b814':'#6a3c1814';c.beginPath();c.ellipse(rand()*w,rand()*h,80+rand()*160,20+rand()*50,rand(),0,7);c.fill()}
   c.fillStyle='#dcae74';c.fillRect(0,h*.47,w,h*.06);c.fillStyle='#a8743c60';c.fillRect(0,h*.465,w,5);c.fillRect(0,h*.53,w,5)
   c.fillStyle='#8a5228a0';c.font='800 92px B, sans-serif';c.textAlign='center';c.fillText('THIS WAY UP',w*.3,h*.3,420);for(const x of [.68,.78]){c.beginPath();c.moveTo(w*x,h*.16);c.lineTo(w*x+44,h*.24);c.lineTo(w*x+15,h*.24);c.lineTo(w*x+15,h*.33);c.lineTo(w*x-15,h*.33);c.lineTo(w*x-15,h*.24);c.lineTo(w*x-44,h*.24);c.fill()}
 })})
 const plate=mat(0xffffff,{roughness:.42,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#4b9a5a';c.fillRect(0,0,w,h);const q=w/8
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){const x=(i+.5)*q,y=(j+.5)*q;c.fillStyle='#1f573058';c.beginPath();c.arc(x+7,y+9,q*.32,0,7);c.fill();c.fillStyle='#58ab66';c.beginPath();c.arc(x,y,q*.3,0,7);c.fill();c.fillStyle='#74c07c70';c.beginPath();c.arc(x-3,y-4,q*.22,0,7);c.fill()}
   c.fillStyle='#24603650';c.fillRect(0,0,w,5);c.fillRect(0,0,5,h)
 })})
 // Outer space, in poster paint, for the road through the fort.
 const cosmos=mat(0xffffff,{roughness:.85,map:paint(1024,1024,(c,w,h)=>{
   c.fillStyle='#5264b4';c.fillRect(0,0,w,h)
   for(let i=0;i<18;i++){const x=rand()*w,y=rand()*h,r=110+rand()*190,k=['#6677c8','#6f55b0','#43539c','#4f8fbc'][i%4];for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h]){const g=c.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,k+'90');g.addColorStop(1,k+'00');c.fillStyle=g;c.fillRect(X-r,Y-r,2*r,2*r)}}
   for(let i=0;i<16;i++){const x=50+rand()*(w-100),y=50+rand()*(h-100),r=10+rand()*20,a=rand()*7;c.fillStyle=['#f6e6a8','#dfe8ff','#f4c27a'][i%3];c.beginPath();for(let k=0;k<10;k++){const q=a+k*PI/5,s=k%2?r*.45:r;c.lineTo(x+s*sin(q),y-s*cos(q))}c.fill()}
 })})
 const surfaces={rug:rugRoad,planks:painted,quilt,orange:plastic,card:cosmos,brick:plate}
 const uvs={rug:(o,d)=>[o/16,d/16],planks:(o,d)=>[o/30,d/22],quilt:(o,d)=>[o/26,d/26],orange:(o,d,t)=>[t,d/16],card:(o,d)=>[o/29,d/29],brick:(o,d)=>[o/10,d/10]}
 const ends=sections.map((s,i)=>[s[0],sections[i+1]?.[0]??length,s[3]])
 for(const [d0,d1,kind] of ends)if(kind!=='books'&&kind!=='piano')show(strip(d0,d1,16,(p,t)=>{const o=(t*2-1)*(p.half+.1);return [o,road(p,o,.016)]},uvs[kind]),surfaces[kind])
 // The stairway: big flat books, each lying a little over the one before.
 {
   const [a,b]=[sections[2][0],sections[3][0]],count=round((b-a)/11.6),long=(b-a)/count
   for(let k=0;k<count;k++){const d0=a+k*long,d1=d0+long;show(strip(d0,d1,12,(p,t,d)=>{const o=(t*2-1)*(p.half+.1);return [o,road(p,o,.016+.07*(1-(d-d0)/long))]},(o,d,t)=>[t,(d-d0)/long]),cover[k%6],{cut:false})}
 }
 yield

 // ---- What is under the road: books, a frame of blue struts, blocks; and the verge beside it ------------------
 const sheet=mat(0xf0e2c0,{roughness:.9,side:T.DoubleSide,map:paint(256,512,(c,w,h)=>{
   // Page blocks of a pile of books, between their covers.
   for(let i=0;i<8;i++){const y=i*h/8,q=h/8;c.fillStyle='#f3e4c0';c.fillRect(0,y,w,q);for(let k=2;k<8;k++){c.fillStyle='#a8845440';c.fillRect(0,y+k*q/9,w,2)}c.fillStyle=covers[(i*5+1)%6][0];c.fillRect(0,y,w,q*.17);c.fillRect(0,y+q*.83,w,q*.17)}
 })}),blue=mat(0x2560b8,{roughness:.4,side:T.DoubleSide}),blueDark=mat(0x1c478c,{roughness:.45}),timber=[0xa8693a,0x8a5228,0xc48a50].map(c=>wooden(c)),honey=wooden(0xd9a05c,.7)
 const wallOf=(p,s)=>s>0?p.right:p.left
 for(const s of [-1,1]){
   for(const [d0,d1,m] of [[books.from,books.to-3,sheet],[438,470,sheet],[stunt.from-2,stunt.to+2,blue]])show(strip(d0,d1,3,(p,t)=>{const o=s*(wallOf(p,s)+1.25),y=road(p,s*wallOf(p,s))+.05,foot=max(-.1,ground(p.x-p.dz*o,p.z+p.dx*o)-.4);return [o,y+(min(foot,y)-y)*(s>0?t:1-t)]},(o,d,t,p)=>[d/9,(1-(s>0?t:1-t))*road(p,s*wallOf(p,s))/9]),m,{cast:true})
   // Bands beside the road: green felt on the rug, plain wood elsewhere.
 }
 const felt=mat(0xffffff,{roughness:.95,map:paint(512,512,(c,w,h)=>{c.fillStyle='#6f9a4e';c.fillRect(0,0,w,h);for(let i=0;i<30;i++){c.fillStyle=i%2?'#7fab5838':'#5c86423a';c.beginPath();c.ellipse(rand()*w,rand()*h,40+rand()*70,20+rand()*40,rand()*3,0,7);c.fill()}cloth(c,w,h,16,.05)})})
 const verge={rug:felt,planks:lamplit(grain(mat(0xb87a48,{map:picture('oak.jpg'),roughness:.5}))),books:mat(0x9a4632,{roughness:.8}),quilt:mat(0x4a6ea6,{roughness:.95}),orange:mat(0xd9641c,{roughness:.36}),card:kraft,brick:mat(0x2f6fb4,{roughness:.4}),piano:mat(0xb23a2c,{roughness:.4})}
 for(const [d0,d1,kind] of ends)for(const s of [-1,1])show(strip(d0,d1,3,(p,t)=>{const k=s>0?t:1-t,o=s*(p.half+.05+k*(wallOf(p,s)-p.half+1.2));return [o,road(p,clamp(o,-p.left,p.right),.02+.14*sin(PI*min(1,k*1.4)))]},(o,d)=>[o/16,d/16]),verge[kind])
 // Edge lines: a white cord, stitched down.
 {
   const line=mat(0xffffff,{roughness:.8,map:paint(64,256,(c,w,h)=>{c.fillStyle='#f6ecd6';c.fillRect(0,0,w,h);c.fillStyle='#c9b48c70';for(let y=0;y<h;y+=32){c.beginPath();c.moveTo(0,y+22);c.lineTo(w,y+4);c.lineTo(w,y+12);c.lineTo(0,y+30);c.fill()}})})
   for(const s of [-1,1])show(strip(0,length,2,(p,t)=>{const o=s*(p.half-.3)+(t-.5)*.6;return [o,road(p,o,.05)]},(o,d,t)=>[t,d/4]),line)
   // Dashes down the middle of the rug, and two lanes at the start.
   const dash=mat(0xf4c23a,{roughness:.9})
   for(const [a,b] of [[8,54],[82,92],[884,length-24]])for(let d=a;d<b-3;d+=7)kit.put(strip(d,d+3.4,1,(p,t)=>{const o=(t-.5)*.55;return [o,road(p,o,.034)]},(o,d,t)=>[t,d]),dash)
   kit.grid({chalk:mat(0xf6ecd6,{roughness:.9})})
 }
 // A ramp of cardboard with tape on it, wherever the road jumps.
 for(const [from,lip,,lo,hi] of layout.kickers)show(strip(from,lip+1,18,(p,t)=>{const o=lo-.5+t*(hi-lo+1);return [o,road(p,o,.03)+level(p,o)-road(p,o)]},(o,d,t)=>[t,(d-from)/(lip-from)]),kit.plywood({sheets:1}),{cast:true,cut:false})
 for(const [from,lip] of layout.ramps){const half=beside(lip-3).p.half;show(strip(from-1,lip,16,(p,t)=>{const o=(t*2-1)*(half-.6);return [o,road(p,o,.1)]},(o,d,t)=>[t,(d-from+1)/(lip-from+1)]),kit.plywood({sheets:3}),{cut:false})}
 {
   // Tire marks on the quick line.
   const lean=Array.from({length:n},(_,i)=>{let t=0;for(let k=-46;k<=46;k+=2)t+=path[(i+k+n)%n].turn;return clamp(t/47*120,-1,1)}),quick=p=>clamp(lean[p.i]*(p.half-3.4),p.lo+2.6,p.hi-2.6)
   const marks=mat(0xffffff,{transparent:true,opacity:.42,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-1,map:paint(256,1024,(c,w,h)=>{c.clearRect(0,0,w,h);for(let i=0;i<9;i++){const x=24+rand()*(w-92),a=.07+rand()*.1,k=rand()*7;c.strokeStyle='rgba(28,16,24,'+a+')';c.lineWidth=13;for(const u of [7,43]){c.beginPath();for(let y=-16;y<=h+16;y+=16)c.lineTo(x+u+9*sin(y/h*2*PI+k),y);c.stroke()}}})})
   show(strip(0,length,6,(p,t)=>{const o=quick(p)+(t-.5)*7;return [o,road(p,o,.042)]},(o,d,t)=>[t,d/30]),marks,{order:1})
 }
 yield

 // ---- Barrier: building bricks in the bends, crayons on the straights, cushions on the bed --------------------------
 {
   const brick=mergeGeometries([new RoundedBoxGeometry(1.4,1.42,2.88,1,.09).translate(0,.71,0),...[-.36,.36].flatMap(x=>[-1.08,-.36,.36,1.08].map(z=>new T.CylinderGeometry(.23,.23,.2,10).toNonIndexed().translate(x,1.5,z)))].map(g=>g.index?g.toNonIndexed():g))
   const wax=paint(1024,128,(c,w,h)=>{
     // Point, paper sleeve, two dark rings, blunt end.
     c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#ffffff';c.fillRect(0,0,w,h);c.fillStyle='#00000022';c.fillRect(150,0,740,h);c.fillStyle='#1c1420c0';for(const x of [190,216,826,852])c.fillRect(x,0,14,h)
     c.fillStyle='#1c1420b0';c.font='800 62px B, sans-serif';c.textBaseline='middle';c.textAlign='center';for(const y of [h*.25,h*.75])c.fillText('SCRIBBLE',w/2,y)
   }),lay=new T.LatheGeometry([[0,-2.92],[.72,-2.92],[.74,-2.8],[.74,2.05],[.62,2.12],[.26,2.86],[0,2.92]].map(p=>new T.Vector2(...p)),14),P=lay.attributes.position,uv=lay.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,1-(P.getY(i)+2.92)/5.84,uv.getX(i)*2)
   lay.rotateX(PI/2)
   const cushion=mat(0xffffff,{roughness:.95,map:paint(256,256,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<4;i++){c.fillStyle='#ffffff';c.fillRect(i*64,0,64,h);c.fillStyle='#d8506030';c.fillRect(i*64,0,30,h)}cloth(c,w,h,16,.05)})})
   const roll=new T.CapsuleGeometry(.86,1.36,6,14).rotateX(PI/2),sets={brick:[[],[]],crayon:[[],[]],roll:[[],[]]}
   const colors={brick:tints.slice(0,4),crayon:['#d2452f','#2c62b4','#e6a52a','#3f8f52','#e07a2c','#7a4a8c'],roll:['#efdfba','#e0a040','#7fae94']}
   const kindAt=(d,p)=>d>books.to-4&&d<440?'roll':abs(p.turn)>.012||d>length-24||d<14||d>stunt.from&&d<fort.to+2||abs(d-GATE.at)<20?'brick':'crayon'
   for(const s of [-1,1]){
     let k=0,fit=1
     for(let d=1.5;d<length-1;){
       // The bricks end exactly at the gate posts of the railway, and go on behind them.
       const left=GATE.at-GATE.half-d
       if(left<1&&left>-3){d=GATE.at+GATE.half+1.51;fit=1}else if(left>0&&left<20&&fit===1){const n=round((left+1.51)/3.02);fit=(left+1.51)/n/3.02;d+=1.51*(fit-1)}
       const {p}=beside(d),kind=kindAt(d,p),long=kind==='crayon'?5.95:3.02*fit,mid=beside(d+(long-3.02)/2).p,wall=s*wallOf(mid,s),q=beside(d+(long-3.02)/2,wall+s*.74),y=level(mid,wall),pitch=atan2(level(beside(d+long/2+1).p,s*wallOf(beside(d+long/2+1).p,s))-level(beside(d-1).p,s*wallOf(beside(d-1).p,s)),long/2+2)
       const [list,shades]=sets[kind];k++
       dummy.position.set(q.x,y+(kind==='brick'?-.05:kind==='roll'?.72:.68),q.z);const turned=kind==='crayon'&&s>0;dummy.rotation.set(turned?-pitch:pitch,q.turn+(kind==='crayon'?.012*sin(d)+(turned?PI:0):.03*sin(d*7)),0);dummy.scale.set(1,1,fit);dummy.updateMatrix();list.push(dummy.matrix.clone());shades.push(C(colors[kind][(kind==='roll'?floor(k/2):k)%colors[kind].length]))
       if(kind==='brick'&&k%4===1&&!(d>fort.from&&d<fort.to)){dummy.position.y+=1.42;dummy.updateMatrix();list.push(dummy.matrix.clone());shades.push(C(colors.brick[(k+2)%4]))}
       d+=long/max(.4,1-s*p.turn*(wallOf(p,s)+.7))
     }
   }
   many(brick,mat(0xffffff,{roughness:.36}),sets.brick[0],{colors:sets.brick[1],cell:80});many(lay,mat(0xffffff,{map:wax,roughness:.55}),sets.crayon[0],{colors:sets.crayon[1],cell:80});many(roll,cushion,sets.roll[0],{colors:sets.roll[1],cell:80})
 }

 // ---- The bed: a thick quilt that hangs down to the floor all round ----------------------------------------------------
 {
   const CELL=1.45,nx=round((bed.x1-bed.x0)/CELL),nz=round((bed.z1-bed.z0)/CELL),g=new T.PlaneGeometry(1,1,nx,nz),P=g.attributes.position,uv=g.attributes.uv
   for(let j=0,i=0;j<=nz;j++)for(let k=0;k<=nx;k++,i++){
     const x=bed.x0+(bed.x1-bed.x0)*k/nx,z=bed.z0+(bed.z1-bed.z0)*j/nz,s=near(x,z);let y=ground(x,z),over=9
     if(s){over=abs(s.off)-(s.off>0?s.p.right:s.p.left)
       if(over<1.6)y=min(y,level(s.p,clamp(s.off,-s.p.left,s.p.right))-.6)}
     // Soft between the seams.
     P.setXYZ(i,x,y+.55*ease((over-1.6)/5)*ease((y-6)/3)*abs(sin(x*.24)*sin(z*.24))**.5,z);uv.setXY(i,x/26,(z+y*1.1)/26)
   }
   g.computeVertexNormals();if(g.attributes.normal.getY(floor(P.count/2))<0){const I=g.index;for(let i=0;i<I.count;i+=3){const a=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,a)}g.computeVertexNormals()}
   show(g,quilt,{cast:true})
   shade((bed.x0+bed.x1)/2,bed.z1+2,bed.x1-bed.x0+8,9);shade(bed.x0-2,(bed.z0+bed.z1)/2,9,bed.z1-bed.z0+8)
 }
 flush()
 yield
 const {signal,keys,show:fun,rail}=toys({scene,kit,timber,honey,blue,blueDark,kraft,quilt,plastic,moving,clock,larder,ground,shade,soft})
 flush()
 yield
 const cone=trafficCone({add,mat,paint,rand}),props=drawDebris(scene,loose,()=>piece(cone))
 allPlaced()
 const height=(x,z)=>layout.ground(x,z)
 height.grip=()=>1.06
 // What answers when a car drives over it: [id, place round the lap].
 const touch=(dt,cars,answer)=>{
   for(const {id,own,p,model} of cars){
     if(!model)continue
     const s=near(p.x,p.z);if(!s)continue
     const d=s.p.distance+s.along;fun.drive(id,d,!!own,answer)
     if(p.y<s.p.lift+2)keys.drive(id,d+model.wheelbase/2,p.x,p.z,!!own,answer)
   }
   keys.update(dt);fun.update(dt);rail.update();rail.hear(dt,cars.find(c=>c.own)?.p,answer)
 }
 return {scene,height,solid:height,props,touch,signal(go){signal(go);fun.go(!!go)},items:[],loose:[],movers:[],update(dt,x=0,z=0){
   const t=airClock()%3600
   clock.value=t
   follow(sun,x,z,18,34,-44)
   room.update(t)
   for(const move of moving)move(t,dt,x,z)
 }}
}

// ---- Toys: one landmark for every part of the lap -------------------------------------------------------------------------
function toys({scene,kit,timber,honey,blue,blueDark,kraft,quilt,plastic,moving,clock,larder,ground,shade}){
 const {paint,mat,add,put,box,cylinder,lathe,rod,tube,claim,free,carton,show,strip,many,rand,road,saw}=kit
 const dark=mat(0x2a2632,{roughness:.6}),string=mat(0xe8dcc0,{roughness:.9}),cream=mat(0xf3e2bd,{roughness:.6}),teal=mat(0x2f8a86,{roughness:.55}),coral=mat(0xd9583a,{roughness:.5}),mustard=mat(0xe0a02e,{roughness:.55}),brass=mat(0xd9a050,{metalness:.6,roughness:.35})
 const gloss=tints.map(c=>mat(c,{roughness:.36})),painted=tints.map(c=>mat(c,{roughness:.6})),lights=[]
 const stand=(id,x,z,k,turn=0,tilt=0,y=ground(x,z))=>larder.stand(id,x,y,z,turn,[k,k,k],tilt)
 // Beside the road, only where there is room.
 const by=(d,s,out,r,build)=>{const {p}=beside(d),v=beside(d,s*((s>0?p.right:p.left)+out));if(free(v.x,v.z)<r)return false;claim(v.x,v.z,r+.6);build(v.x,ground(v.x,v.z),v.z,v.turn-s*PI/2,v);return true}
 const keys=pianoRun({kit:{...kit,by},scene,moving,shade,timber,honey,brass}),fun=party({kit,scene,moving,tints}),rail=crossing({kit,scene,moving,shade,timber,honey,fx:fun.fx})
 chalk({kit})
 // ---- Landmarks outside the wide bends, seen over the hood all the way round
 by(130,1,14,9,(x,y,z,a)=>jackBox({kit,scene,larder,x,y,z,turn:a,moving,tints}))
 by(738,1,12.5,7,(x,y,z,a)=>brickCrane({scene,x,y,z,turn:a,moving,shade}))
 by(906,1,13,9,(x,y,z)=>carousel({kit,scene,larder,x,y,z,moving,tints,shade}))
 // ---- Letter blocks
 const glyphs=[...'RACETOYS'],letters=glyphs.map((l,i)=>mat(0xffffff,{roughness:.55,map:paint(256,256,(c,w,h)=>{
   c.fillStyle='#e0b272';c.fillRect(0,0,w,h);c.strokeStyle='#96642840';c.lineWidth=5;for(let k=0;k<9;k++){c.beginPath();c.moveTo(0,k*32+8);c.bezierCurveTo(80,k*32-6,170,k*32+26,w,k*32+8);c.stroke()}
   c.fillStyle='#60341470';c.beginPath();c.roundRect(19,17,218,218,30);c.fill();c.fillStyle=tints[i%6];c.beginPath();c.roundRect(24,24,208,208,24);c.fill();c.strokeStyle='#fff0d28c';c.lineWidth=6;c.beginPath();c.roundRect(38,38,180,180,14);c.stroke()
   c.fillStyle='#fff7e6';c.textAlign='center';c.textBaseline='middle';c.font='800 170px B, sans-serif';c.fillText(l,128,140)
 })}))
 const face=g=>{const P=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,b=new T.Box3().setFromBufferAttribute(P),s=b.max.x-b.min.x;for(let i=0;i<uv.count;i++){const x=N.getX(i),y=N.getY(i),z=N.getZ(i),X=P.getX(i)/s+.5,Y=P.getY(i)/s+.5,Z=P.getZ(i)/s+.5;abs(z)>.6?uv.setXY(i,z>0?X:1-X,Y):abs(x)>.6?uv.setXY(i,x>0?1-Z:Z,Y):uv.setXY(i,X,y>0?1-Z:Z)}return g}
 const block=(k,x,y,z,s,turn=0)=>add(face(new RoundedBoxGeometry(s-.08,s-.06,s-.08,2,s*.06)),letters[k%8],x,y+s/2,z,0,turn)
 // ---- Start: two towers of letter blocks with a beam and a banner
 const q=beside(0),y0=q.p.lift,side=layout.path[0].right+3.4,high=y0+15
 for(const s of [-1,1]){const a=beside(0,s*side);claim(a.x,a.z,3);for(let k=0;k<4;k++)block(s>0?k:4+k,a.x,y0-.2+(3-k)*3.8,a.z,3.8,a.turn+.08*sin(k*5+s)+(s>0?0:0));shade(a.x,a.z,7,7)}
 box(honey,q.x,high+.55,q.z,side*2+5,1.3,3,.2,0,q.turn)
 const cloth=mat(0xffffff,{roughness:.8,map:paint(2048,256,(c,w,h)=>{
   c.fillStyle='#2c4f88';c.fillRect(0,0,w,h);for(let i=0;i<52;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#f6e6c4':'#1f2536';c.fillRect(i*w/52,h-36+j*18,w/52,18)}
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fbeccb';c.font='italic 800 160px B, sans-serif';c.fillText('TOYBOX GRAND PRIX',w/2,114,w-260)
 })})
 for(const s of [-1,1])add(new T.PlaneGeometry(side*2-5,3.2),cloth,q.x+q.dx*s*.12,high-1.8,q.z+q.dz*s*.12,0,q.turn+(s>0?PI:0))
 box(timber[1],q.x,high-3.7,q.z,side*2-3.6,.6,.7,.1,0,q.turn)
 const signal=kit.lamps({x:q.x,y:high-4.9,z:q.z,turn:q.turn,body:dark})

 // ---- The small town on the rug: houses, shops and turned trees
 {
   const roofs=[coral,painted[1],mustard,teal],glass=mat(0xffd98a,{emissive:0xffb24a,emissiveIntensity:.8,roughness:.3})
   const house=(x,z,w,h,turn,k)=>{const y=ground(x,z),at=(u,v,g,m,Y,rx=0,ry=0,rz=0)=>add(g,m,x+cos(turn)*u+sin(turn)*v,y+Y,z-sin(turn)*u+cos(turn)*v,rx,turn+ry,rz)
     at(0,0,new RoundedBoxGeometry(w,h,w*.8,2,.25),[cream,painted[2],cream,painted[3],cream,painted[4]][k%6],h/2)
     const s=new T.Shape([new T.Vector2(-w*.62,0),new T.Vector2(w*.62,0),new T.Vector2(0,w*.46)]);at(0,0,new T.ExtrudeGeometry(s,{depth:w*.9,bevelEnabled:true,bevelSize:.15,bevelThickness:.15,bevelSegments:2}).translate(0,0,-w*.45),roofs[k%4],h)
     at(w*.26,0,new RoundedBoxGeometry(w*.14,w*.44,w*.14,1,.1),timber[0],h+w*.34)
     for(const v of [-1,1]){at(0,v*w*.4,new RoundedBoxGeometry(w*.22,h*.5,.2,1,.08),timber[1],h*.25);for(const u of [-1,1])at(u*w*.29,v*w*.4,new RoundedBoxGeometry(w*.2,h*.26,.2,1,.06),glass,h*.55)}
     shade(x,z,w*1.6,w*1.5)}
   const leaf=mat(0x3c8a4c,{roughness:.65}),moss=mat(0x63a548,{roughness:.65}),tree=(x,z,k)=>{const y=ground(x,z);lathe(timber[2],[[0,0],[1.15*k,0],[1.15*k,.22*k],[.42*k,.44*k],[.36*k,1.9*k]],x,y,z,18);for(const [Y,q,m] of [[1.6,1.5,leaf],[2.75,1.2,moss],[3.8,.86,leaf]])lathe(m,[[0,0],[q*.86*k,0],[q*k,.1*k],[q*.97*k,.24*k],[q*.42*k,1.25*k],[0,1.34*k]],x,y+Y*k,z,22);shade(x,z,4.4*k,4.4*k)}
   for(const [i,[d,s,out,w,h]] of [[-56,1,6,7,6],[-44,1,7,6,9],[-31,1,6,8,6],[-20,1,8,6,8],[14,1,6,8,6],[26,1,8,6,9],[37,1,6,7,6],[50,1,7,7,8],[70,1,7,8,6],[-50,-1,7,7,7],[20,-1,6,6,7],[36,-1,6,7,6]].entries())by(d,s,out,w*.6,(x,y,z,a)=>house(x,z,w,h,a,i))
   for(const [d,s,out,k] of [[-62,1,5,1.7],[-38,1,4,1.4],[-26,1,4,1.6],[8,1,4,1.5],[20,1,13,1.7],[32,1,4,1.3],[44,1,4,1.7],[58,1,4,1.5],[64,1,5,1.3],[82,1,5,1.8],[92,1,6,1.5],[14,-1,4,1.4],[28,-1,4,1.6],[-40,-1,4,1.5],[-58,-1,5,1.7],[900,1,5,1.6],[886,1,6,1.4],[912,1,5,1.8]])by(d,s,out,k*1.2,(x,y,z)=>tree(x,z,k))
 }
 // ---- Block towers and big toys where there is floor to stand on
 for(const [d,s,out,rows] of [[106,1,7,[3,2,1]],[170,1,7,[2,1]],[238,-1,6,[3,2,1]],[512,-1,7,[2,1]],[566,-1,8,[3,2,1]],[690,1,7,[3,2,1]],[752,1,7,[2,1]],[836,1,7,[3,2,1]],[866,-1,6,[2,1]]])by(d,s,out,4.4,(x,y,z,a)=>{rows.forEach((c,r)=>{for(let i=0;i<c;i++){const u=(i-(c-1)/2)*4;block(floor(d/7)+i+r*3,x+cos(a)*u,y+r*3.9,z-sin(a)*u,3.9,a+.1*sin(i*3+r+d))}});shade(x,z,14,7)})
 for(const [d,s,out,id,k,turn,r] of [[118,1,9,'castle',2.6,0,10],[150,1,9,'fireengine',2.8,.3,7],[196,1,8,'robot',2.2,0,8],[246,1,7,'rings',2.4,0,5],[330,1,10,'bear',3.6,0,7],[352,1,10,'castle',2.2,.2,9],[372,1,9,'triceratops',4,.5,7],[402,-1,9,'bear',2.8,.3,6],[400,1,10,'xylophone',2.2,PI/2,8],
   [478,-1,8,'excavator',3,.5,7],[494,1,8,'trex',2.6,.4,7],[584,-1,8,'roadworks',3.2,.2,7],[668,1,8,'mushrooms',2.6,0,7],[720,1,9,'bowling',2,0,9],[738,1,9,'speedboat',4,.6,8],[774,1,8,'teaset',2.4,0,8],[806,-1,8,'hammerbox',2.2,.2,8],[856,1,8,'sticks',2.4,0,7],[822,1,9,'bus',5,1.3,7]])by(d,s,out,r*.6,(x,y,z,a)=>{stand(id,x,z,k,a+turn,0,y);if(y<1)shade(x,z,r*2.1,r*2.1)})
 // Pillows and a night lamp on the bed.
 {
   const slip=[mat(0xf3e6cc,{roughness:.95}),mat(0xe0a040,{roughness:.95}),mat(0xd9694a,{roughness:.95})]
   for(const [x,z,w,t,k] of [[128,-112,26,.2,0],[128,-80,24,-.15,1],[50,-116,30,PI/2,2],[82,-116,26,PI/2+.1,0],[20,-117,22,PI/2-.1,1],[54,-62,22,.6,0]]){if(free(x,z,true)<3)continue;claim(x,z,8);const g=new T.SphereGeometry(1,26,18),P=g.attributes.position;for(let i=0;i<P.count;i++){const u=P.getX(i),y=P.getY(i),v=P.getZ(i),p=v=>Math.sign(v)*abs(v)**.55;P.setXYZ(i,p(u)*7,y*3.6*(1-.35*max(abs(u),abs(v))**4),p(v)*w/2)}g.computeVertexNormals();add(g,slip[k],x,ground(x,z)+2.4,z,0,t,.08)}
 }

 // ---- The orange loop: small cars go round and round in it, and the road runs through
 {
   const d=496,c=beside(d),R=17.5,Y=11.6,W=4.6,ux=-c.dz,uz=c.dx,K=72,pos=[],uv=[],idx=[],edge=[[],[]]
   for(let i=0;i<=K;i++){const a=i/K*2*PI,r=R,drift=0;for(const [j,[o,k]] of [[-W/2-.3,.9],[-W/2,.9],[-W/2,0],[W/2,0],[W/2,.9],[W/2+.3,.9]].entries()){const q=r-k;pos.push(c.x+ux*cos(a)*q+c.dx*(o+drift),Y+sin(a)*q,c.z+uz*cos(a)*q+c.dz*(o+drift));uv.push(j/5,i/K*9)}}
   for(let i=0;i<K;i++)for(let j=0;j<5;j++){const a=i*6+j;idx.push(a,a+1,a+7,a,a+7,a+6)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=plastic.clone();m.side=T.DoubleSide;show(g,m,{cast:true,cut:false})
   for(const s of [-1,1])for(const k of [-1,1]){const x=c.x+ux*s*(R+2),z=c.z+uz*s*(R+2);rod(blue,[x+c.dx*k*5,-.2,z+c.dz*k*5],[c.x+ux*s*(R+.2)+c.dx*k*2.4,Y+2,c.z+uz*s*(R+.2)+c.dz*k*2.4],.6,.5,10);claim(x,z,5)}
   for(const s of [-1,1])rod(blueDark,[c.x+ux*s*(R+1.7)-c.dx*4,3.4,c.z+uz*s*(R+1.7)-c.dz*4],[c.x+ux*s*(R+1.7)+c.dx*4,3.4,c.z+uz*s*(R+1.7)+c.dz*4],.36,.36,8)
   const cars=['taxi','police','carred','caryellow'].map(id=>{const o=new T.Group();o.add(larder.model(id,new T.Matrix4().makeScale(2.4,2.4,2.4)));scene.add(o);return o}),X=new T.Vector3(),U=new T.Vector3(),F=new T.Vector3(),M=new T.Matrix4()
   moving.push(t=>cars.forEach((o,i)=>{
     // Faster at the bottom than at the top.
     const a0=t*1.15+i*PI/2,a=a0+.32*cos(a0);U.set(-ux*cos(a),-sin(a),-uz*cos(a));F.set(-ux*sin(a),cos(a),-uz*sin(a));X.crossVectors(U,F);M.makeBasis(X,U,F);o.quaternion.setFromRotationMatrix(M);o.position.set(c.x+ux*cos(a)*(R-.1),Y+sin(a)*(R-.1),c.z+uz*cos(a)*(R-.1))
   }))
 }

 // ---- The fort: cartons with windows cut in them, a roof, flags, fairy lights and ring towers
 {
   const wide=(p)=>max(p.left,p.right)+2,H=13.5,at=(d,o,y)=>{const v=beside(d,o);return [v.x,y,v.z]}
   const windowOf=k=>{const shape=new T.Shape([[-4.8,0],[4.8,0],[4.8,H],[-4.8,H]].map(p=>new T.Vector2(...p))),hole=new T.Path();if(k%2)hole.absarc(0,7.6,2.3,0,2*PI);else{for(const [x,y] of [[-2,5.8],[2,5.8],[2,10],[-2,10]])hole.lineTo(x,y);hole.closePath()}shape.holes.push(hole);return shape}
   space({kit,scene,moving,wide,H,windowOf})
   for(let d=fort.from,k=0;d<fort.to-1;d+=9.7,k++){
     const a=beside(d+4.85),w=wide(a.p),turn=a.turn
     for(const s of [-1,1]){
       // A wall with a window, seen from both sides, and flaps left open.
       const v=beside(d+4.85,s*w);const g=new T.ExtrudeGeometry(windowOf(k),{depth:.5,bevelEnabled:false,curveSegments:20}).translate(0,0,-.25),uv=g.attributes.uv,P=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,P.getX(i)/20+k*.31,P.getY(i)/20+.1);add(g,kraft,v.x,-.1,v.z,0,turn+PI/2);claim(v.x,v.z,5.4)
       if(k%2===0){const f=beside(d+4.85,s*(w+1.1));box(kraft,f.x,9.6,f.z,.3,3,4,0,0,turn,s*.9)}
       const e=beside(d,s*w);box(blue,e.x,H/2,e.z,.72,H,.9,0,0,turn)
     }
     const g=new T.BoxGeometry(2*w+1.4,.5,9.6),uv=g.attributes.uv,P=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,P.getX(i)/24+k*.27,P.getZ(i)/24);add(g,kraft,a.x,H+.1+.1*(k%2),a.z,0,turn)
     box(blue,...at(d,0,H+.42),2*w+1.5,.06,1,0,0,turn)
     // Battlements and a flag on every second one.
     for(const s of [-1,1]){for(const u of [-3,.2,3.4]){const e=beside(d+4.85+u,s*(w+.3));box(kraft,e.x,H+1.4,e.z,.5,2.2,2,0,0,turn)}}
   }
   const front=beside(fort.from-.6),w=wide(front.p),name=mat(0xffffff,{roughness:.85,map:paint(1024,256,(c,W,h)=>{c.fillStyle='#c8955c';c.fillRect(0,0,W,h);c.strokeStyle='#2a6fd0';c.lineWidth=22;c.strokeRect(14,14,W-28,h-28);c.fillStyle='#8a2f22';c.textAlign='center';c.textBaseline='middle';c.font='800 170px B, sans-serif';c.save();c.translate(W/2,h/2+8);c.rotate(-.015);c.fillText('SPACE FORT',0,0,W-110);c.restore()})})
   add(new T.PlaneGeometry(20,5),name,front.x,H+2.2,front.z,0,front.turn);box(kraft,front.x+front.dx*.2,H+2.2,front.z+front.dz*.2,20.4,5.4,.3,0,0,front.turn)
   // Two towers at the way in, with pointed paper hats.
   for(const [d,k] of [[fort.from-1,0],[fort.to+.6,1]])for(const s of [-1,1]){const v=beside(d,s*(wide(beside(d).p)+1.6));cylinder(kraft,v.x,9,v.z,2.6,18.2,22);for(const y of [4,12.4])cylinder(blue,v.x,y,v.z,2.66,.8,22);lathe(painted[(k*2+(s>0))%4],[[3.4,0],[3.2,.2],[0,6.4]],v.x,18,v.z,24);claim(v.x,v.z,4);lights.push([v.x+v.dx*(k?1:-1)*3,8.6,v.z+v.dz*(k?1:-1)*3,1])}
   const run=s=>Array.from({length:5},(_,i)=>{const d=fort.from+3+i*(fort.to-fort.from-6)/4;return at(d,s*(wide(beside(d).p)-1.4),H-.9)});festoon(scene,[run(-1),run(1)],{gap:2.6,bulb:.42,glow:3.6})
   // Ring towers hold up the roof.
   for(const [i,t] of [0,.5,1].entries()){const v=beside(tower.from+(tower.to-tower.from)*t),big=i===1?3.9:3.1;let y=v.p.lift;cylinder(cream,v.x,y+H/2,v.z,1,H,18);lathe(painted[1],[[0,0],[big+.2,0],[big+.2,.5],[big+.12,.7],[big-.2,.9],[0,.9]],v.x,y,v.z,56);y+=.9
     for(let k=0;y<v.p.lift+H-.5;k++){const r=big*max(.52,1-.075*k),q=min(1.15,r*.3);add(new T.TorusGeometry(r-q,q,20,56).rotateX(PI/2).scale(1,.95,1),gloss[(k+i*2)%6],v.x,y+q,v.z);y+=q*1.84}}
   const arrow=k=>paint(256,256,(c,w,h)=>{c.fillStyle='#ffc21a';c.fillRect(0,0,w,h);c.fillStyle='#17191c';c.translate(128,128);c.rotate(k*.8);c.translate(-128,-128);c.beginPath();c.moveTo(128,34);c.lineTo(214,136);c.lineTo(158,136);c.lineTo(158,222);c.lineTo(98,222);c.lineTo(98,136);c.lineTo(42,136);c.fill()})
   for(const k of [-1,1]){const v=beside(tower.from-5.2,k*1.7),y=level(v.p,0),m=mat(0xffffff,{map:arrow(k),roughness:.6,emissive:0xffffff,emissiveIntensity:.12});box(timber[0],v.x,y+1.2,v.z,.24,2.5,.24);box(honey,v.x,y+3.2,v.z,2.7,2.7,.2,.06,0,v.turn);add(new T.PlaneGeometry(2.45,2.45),m,v.x+sin(v.turn)*.13,y+3.2,v.z+cos(v.turn)*.13,0,v.turn)}
 }

 // ---- A wooden railway on the floor inside the first bends
 {
   const cx=48,cz=57,RX=24,RZ=9,N=72,rail=new T.CatmullRomCurve3(Array.from({length:N},(_,i)=>{const a=i/N*2*PI;return new T.Vector3(cx+RX*cos(a),.5,cz+RZ*sin(a))}),true),P=new T.Vector3(),D=new T.Vector3(),long=rail.getLength(),pos=[],uv=[],idx=[]
   // Beech track: a flat ribbon with two grooves.
   const rib=mat(0xffffff,{roughness:.6,map:paint(256,256,(c,w,h)=>{c.fillStyle='#dcae70';c.fillRect(0,0,w,h);for(let i=0;i<9;i++){c.strokeStyle='#a8743c40';c.lineWidth=5;c.beginPath();const x=(i+.5)*w/9;for(let y=0;y<=h;y+=16)c.lineTo(x+5*sin(y/h*2*PI+i),y);c.stroke()}c.fillStyle='#7a4a24a0';for(const x of [.24,.7])c.fillRect(w*x,0,w*.07,h);c.fillStyle='#5a341890';c.fillRect(0,0,w,4)})})
   for(let i=0;i<=N*2;i++){const t=(i/(N*2))%1;rail.getPointAt(t,P);rail.getTangentAt(t,D);for(const [o,y] of [[-1.7,0],[-1.6,.5],[1.6,.5],[1.7,0]]){pos.push(P.x-D.z*o,y,P.z+D.x*o);uv.push((o+1.7)/3.4,i/6)}}
   for(let i=0;i<N*2;i++)for(let k=0;k<3;k++){const a=i*4+k;idx.push(a,a+4,a+1,a+1,a+4,a+5)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();if(g.attributes.normal.getY(1)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals()}show(g,rib,{cast:true,cut:false})
   for(let a=0;a<6.28;a+=.25)claim(cx+RX*cos(a),cz+RZ*sin(a),2.4)
   // A bridge of blocks over it, a pond and a station.
   for(const s of [-1,1]){box(gloss[1],cx+s*4.4,3.2,cz-RZ,2.4,6.4,2.4,.2);box(gloss[2],cx+s*4.4,7,cz-RZ,3,1.2,3,.2)}
   {const shape=new T.Shape([[-6.4,0],[6.4,0],[6.4,3],[0,5.4],[-6.4,3]].map(p=>new T.Vector2(...p)));add(new T.ExtrudeGeometry(shape,{depth:2.6,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2}).translate(0,0,-1.3),gloss[0],cx,7.6,cz-RZ)}
   stand('castle',cx-9,cz,1.5,.2);stand('teaset',cx+9,cz,1.2,.6);claim(cx,cz,14)
   const train=[0,1,2,3].map(i=>{
     const o=new T.Group(),lump=(g,m,x,y,z)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=true;o.add(q)}
     lump(new RoundedBoxGeometry(2.6,.6,5,2,.2),honey,0,1.2,0)
     for(const x of [-1.25,1.25])for(const z of [-1.5,1.5])lump(new T.CylinderGeometry(.72,.72,.4,18).rotateZ(PI/2),i?gloss[(i+1)%6]:brass,x,.75,z)
     if(!i){lump(new T.CylinderGeometry(1.05,1.05,3.2,20).rotateX(PI/2),gloss[1],0,2.5,.8);lump(new RoundedBoxGeometry(2.4,2.8,1.7,2,.2),gloss[0],0,2.8,-1.5);lump(new RoundedBoxGeometry(2.9,.35,2.3,2,.15),gloss[1],0,4.35,-1.5);lump(new T.LatheGeometry([[0,0],[.36,0],[.32,.9],[.62,1.4],[.62,1.6],[0,1.6]].map(p=>new T.Vector2(...p)),16),brass,0,3.4,1.7);lump(new T.SphereGeometry(.42,14,10),brass,0,3.6,.3)}
     else if(i===2)for(const [x,y,z] of [[-.55,1.95,0],[.55,1.95,0],[0,2.8,0]])lump(new T.CylinderGeometry(.5,.5,4.4,14).rotateX(PI/2),timber[0],x,y,z)
     else{for(const s of [-1,1])lump(new RoundedBoxGeometry(.25,1.5,4.8,1,.08),gloss[(i*2)%6],s*1.15,2.1,0);for(const z of [-1.4,0,1.4])lump(new T.SphereGeometry(.75,16,12),gloss[(i+2+round(z))%6],0,2.3,z)}
     scene.add(o);return o})
   moving.push(t=>{const run=t*5.4;train.forEach((o,i)=>{const u=(((run-i*5.7)/long)%1+1)%1;rail.getPointAt(u,P);rail.getTangentAt(u,D);o.position.set(P.x,.48+.02*sin(t*11+i*2),P.z);o.rotation.y=atan2(D.x,D.z)})})
 }

 // ---- Dominoes that fall one after the other beside the puzzle mat, and stand up again
 {
   const at=[],m=mat(0xffffff,{roughness:.4,map:paint(128,256,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#262030';c.fillRect(12,h/2-3,w-24,6);for(const [x,y] of [[.3,.12],[.7,.38],[.5,.25],[.3,.62],[.7,.62],[.3,.88],[.7,.88]]){c.beginPath();c.arc(x*w,y*h,13,0,7);c.fill()}})})
   for(let d=782;d<868;d+=1.9){const {p}=beside(d),v=beside(d,-(p.left+4.4+1.2*sin(d*.12)));at.push(v);claim(v.x,v.z,1.6)}
   const g=new RoundedBoxGeometry(1.9,3.6,.5,1,.08).translate(0,1.8,.25),o=new T.InstancedMesh(g,m,at.length),e=new T.Object3D();o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);at.forEach((_,i)=>o.setColorAt(i,new T.Color(['#fff2d8','#e6a52a','#d2694a','#7fae94'][floor(i/6)%4])))
   e.rotation.order='YXZ'
   const pose=(t,dt,px,pz)=>{if(px!==undefined&&hypot(px+86,pz)>110)return
     const c=t%24;at.forEach((v,i)=>{const down=ease((c-1-i*.14)/.34),up=ease((c-15-i*.12)/.7);e.position.set(v.x,0,v.z);e.rotation.set(-1.12*down*(1-up),v.turn,0);e.updateMatrix();o.setMatrixAt(i,e.matrix)});o.instanceMatrix.needsUpdate=true}
   pose(0);moving.push(pose)
 }

 // ---- In the air: a toy plane, balloons on strings, planets over the bed
 {
   const plane=new T.Group();plane.add(larder.model('redplane',new T.Matrix4().makeScale(1.8,1.8,1.8)));scene.add(plane)
   const line=new T.CatmullRomCurve3([[-90,34,60],[-40,28,10],[-60,36,-60],[10,32,-30],[70,38,-90],[110,34,-10],[60,28,50],[0,34,100]].map(p=>new T.Vector3(...p)),true),P=new T.Vector3(),D=new T.Vector3(),L=line.getLength()
   moving.push(t=>{const u=(t*13/L)%1;line.getPointAt(u,P);line.getTangentAt(u,D);const a=atan2(D.x,D.z);line.getTangentAt((u+.02)%1,D);let bank=atan2(D.x,D.z)-a;bank=atan2(sin(bank),cos(bank));plane.position.copy(P);plane.rotation.set(-.12*sin(t*.7),a,-2.2*bank,'YXZ')})
   const bag=new T.LatheGeometry([[0,-3.9],[.35,-3.9],[.2,-3.5],[1.3,-2.6],[2.5,-.6],[2.8,1],[2.3,2.5],[1.2,3.4],[0,3.7]].map(p=>new T.Vector2(...p)),24),groups=[]
   for(const [d,s,out] of [[-8,-1,7],[-8,1,8],[214,1,7],[466,-1,6],[590,1,6],[760,-1,6],[880,-1,7]])by(d,s,out,1.6,(x,y,z)=>{box(gloss[floor(abs(d))%6],x,y+.8,z,2,1.6,2,.2);groups.push([x,y+1.6,z])})
   const total=groups.length*3,bags=new T.InstancedMesh(bag,mat(0xffffff,{roughness:.28}),total),cords=new T.InstancedMesh(new T.CylinderGeometry(.05,.05,1,5).translate(0,.5,0),string,total),e=new T.Object3D(),A=new T.Vector3(),B=new T.Vector3(),up=new T.Vector3(0,1,0)
   for(const o of [bags,cords]){o.frustumCulled=false;scene.add(o)}bags.castShadow=true;for(let i=0;i<total;i++)bags.setColorAt(i,new T.Color(tints[(i*5+floor(i/3))%6]))
   moving.push(t=>{groups.forEach(([x,y,z],g)=>{for(let k=0;k<3;k++){const i=g*3+k,a=k*2.1+g;A.set(x,y,z);B.set(x+2.6*cos(a)+.8*sin(t*.7+i),y+11+k*2.4+.4*sin(t*.9+i*2),z+2.6*sin(a)+.8*cos(t*.6+i));e.position.copy(B);e.position.y+=3.8;e.quaternion.identity();e.rotation.set(.08*sin(t*.8+i),0,.08*cos(t*.7+i));e.scale.setScalar(1);e.updateMatrix();bags.setMatrixAt(i,e.matrix);D.subVectors(B,A);const l=D.length();e.position.copy(A);e.quaternion.setFromUnitVectors(up,D.normalize());e.scale.set(1,l,1);e.updateMatrix();cords.setMatrixAt(i,e.matrix)}});bags.instanceMatrix.needsUpdate=cords.instanceMatrix.needsUpdate=true})
   const mobile=new T.Group(),X=56,Z=-84;mobile.position.set(X,46,Z);scene.add(mobile)
   const hang=(g,m,x,y,z)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=true;mobile.add(q)}
   for(let i=0;i<3;i++)hang(new T.CylinderGeometry(.22,.22,34,8).rotateZ(PI/2).rotateY(i*PI/3),honey,0,0,0);hang(new T.CylinderGeometry(.12,.12,32,6).translate(0,16,0),string,0,0,0);hang(new T.SphereGeometry(4.4,28,20),mat(0xffc25a,{emissive:0xffa030,emissiveIntensity:.9,roughness:.5}),0,-7,0)
   for(let i=0;i<6;i++){const a=i*PI/3,l=6+i%3*3,r=[2.4,1.7,3,2,2.7,1.5][i];hang(new T.CylinderGeometry(.06,.06,l,5).translate(0,-l/2,0),string,16.6*cos(a),0,16.6*sin(a));hang(new T.SphereGeometry(r,22,16),gloss[i],16.6*cos(a),-l-r,16.6*sin(a));if(i===2)hang(new T.TorusGeometry(r*1.7,.4,6,30).rotateX(1.2).scale(1,.5,1),mustard,16.6*cos(a),-l-r,16.6*sin(a))}
   moving.push(t=>{mobile.rotation.y=t*.16;mobile.rotation.z=.02*sin(t*.5)})
 }

 // ---- Spinning tops and a rolling ball
 {
   const shape=new T.LatheGeometry([[0,0],[.25,.5],[1.6,1.7],[2.2,2.5],[2.1,2.9],[1.3,3.5],[.3,3.8],[.26,5],[.5,5.1],[.5,5.5],[0,5.6]].map(p=>new T.Vector2(...p)),28),tops=[]
   const wrap=[0,1,2].map(i=>mat(0xffffff,{roughness:.3,map:paint(256,64,(c,w,h)=>{for(let k=0;k<8;k++){c.fillStyle=[tints[i],'#f6e6c4',tints[i+2],'#f6e6c4'][k%4];c.fillRect(k*w/8,0,w/8,h)}})}))
   for(const [i,[d,s,out]] of [[186,1,8],[222,1,8],[540,-1,7],[700,1,14],[790,1,7],[846,1,12]].entries())by(d,s,out,2.6,(x,y,z)=>{const o=new T.Mesh(shape,wrap[i%3]);o.castShadow=true;scene.add(o);tops.push([o,x,y,z,i]);shade(x,z,6,6)})
   moving.push(t=>{for(const [o,x,y,z,i] of tops){const a=t*.7+i*2,w=.1+.07*sin(t*.31+i);o.position.set(x+.7*cos(a),y,z+.7*sin(a));o.rotation.set(w*sin(a*3.1),t*(9+i),w*cos(a*3.1),'XZY')}})
 }

 // ---- The crowd: bears, dinosaurs and robots on benches of rulers and planks
 kit.crowd({larder,ground,moving,density,kinds:[['bear',.52],['triceratops',.92],['robot',.62]],benches:[teal,honey,coral],leg:timber[1],stands:[[-26,-1,24],[6,-1,14],[56,-1,18],[140,1,18,2],[208,-1,14,2],[300,1,14,2],[416,-1,14,2],[528,-1,20,3],[556,-1,16,3],[676,1,14,2],[730,1,18,2],[808,1,14,2],[862,1,13,2]]})
 // ---- Pennants, arrows, windmills, parts boxes, string lights
 {
   const pole=(d,o,h)=>{const v=beside(d,o),y=ground(v.x,v.z)-.2,top=level(v.p,0)+h;rod(timber[0],[v.x,y,v.z],[v.x,top+.3,v.z],.36,.28,10);lathe(gloss[floor(abs(d))%6],[[0,0],[.7,.2],[.8,.8],[.5,1.4],[0,1.5]],v.x,top+.2,v.z,14);return [v.x,top,v.z]},run=[]
   for(let d=16,s=1;d<=84;d+=17,s=-s)run.push(pole(d,s*13.6,13));festoon(scene,[run],{gap:3.4,bulb:.5,glow:4.4})
   kit.pennants([[924,15],[92,16],[200,15],[308,15],[372,14],[474,15],[590,15],[770,15],[872,15]],{colors:tints,time:clock,string,post:(v,h)=>rod(timber[0],[v.x,ground(v.x,v.z)-.3,v.z],[v.x,h+.3,v.z],.32,.24,8)})
   kit.chevrons({ink:'#1f2224',paper:'#f4b92e',back:honey})
   for(const [k,[d,s,out]] of [[100,-1,5],[190,-1,5],[256,-1,6],[450,1,6],[462,-1,7],[602,-1,7],[664,1,6],[764,1,6],[880,1,7]].entries())by(d,s,out,2.6,(x,y,z,a)=>{const top=carton(x,y,z,5.2,3.8,4.4,a+.2,{print:k});carton(x+.4,top,z-.2,3.6,2.8,3.4,a+.5,{print:k+1,open:k%2===0})})
   const spots=[];for(const [d,s] of [[98,1],[162,1],[230,1],[344,1],[426,-1],[506,1],[588,1],[712,1],[798,1],[894,-1]])for(const k of [0,2.6]){const {p}=beside(d),v=beside(d+k,s*((s>0?p.right:p.left)+2.8+k*.4));spots.push([v.x,ground(v.x,v.z),v.z,1.5+(k?.35:0),v.turn+.2*s])}
   kit.pinwheels(spots,{colors:[0xe06a24,0xf2dfb8,0x3a7f86,0xf4b92e],moving})
 }
 for(const [x,y,z,s] of lights)lathe(mat(0xffc46a,{emissive:0xffa53a,emissiveIntensity:2.2,roughness:.4}),[[0,-.8],[.5,-.7],[.6,0],[.5,.6],[0,.7]],x,y,z,12)
 halos(scene,lights,{size:6,strength:.55})
 return {signal,keys,show:fun,rail}
}
