// What stands about in the Backyard: fence, house, tools, toys and the loose
// things trucks can push. Positions and sizes come from yard.js.
import {cableway} from './cableway.js'
import {doormat,badge} from './tirehump.js'
import {patch,pumpkin,peel} from './pumpkins.js'
import {density} from './weather.js'
import {fence,trees,steps,hoops,hoopHalf,bannerPosts,sprinkler,gnomes,scenery,shrubs,creepers,
 relief,soil,stackAt,hill,patio,pool,windmills,washPost,block,splits,tank,rootAt,barkAt,splitY,pumpkins,pumpkinVines,pumpkinLeaves} from './yard.js'
import {drawDebris,foldAway} from './debris.js'
import {gaps,inGap} from './allotment.js'
import {finds} from './finds.js'
import {whenScanned,stand,parts,loose,leafy,peak,breeze} from './scans.js'
import {insects,airClock} from './clutter.js'
import {flutter} from './insects.js'
import {campfire,treats} from './campfire.js'
import {soccer,leatherBall} from './soccer.js'
import {skittles,skittleModels} from './skittles.js'
import {rockery,markerModel} from './rockery.js'
import {toyTank,hedgehogModel} from './tanktrap.js'
import {washing,windmills as mills,chalk} from './washday.js'
const {sin,cos,PI,abs,max,min,hypot,sqrt,floor}=Math
export function plant({T,scene,put,add,box,cylinder,ball,tube,turn,mat,grain,paint,bumps,rand,piece,wooden,saw,barkPhoto,rockPhoto,photo,image,looks,rubber,screw,hose,RoundedBoxGeometry,mergeGeometries,clock,specs}){
 const white=mat(0xe9e5da,{roughness:.5}),orange=mat(0xd9561a,{roughness:.5}),steel=mat(0xaeb4b8,{metalness:.85,roughness:.34}),handle=wooden(0xb98a52,.6)
 const bark=photo(mat(0x7d6a55,{roughness:1}),{map:barkPhoto,uv:true,depth:.11})
 // Turn an offset by a heading about (x, z).
 const turned=(x,z,a)=>(u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
 // Bar between two points.
 const up=new T.Vector3(0,1,0),A=new T.Vector3(),B=new T.Vector3(),spin=new T.Quaternion(),one=new T.Vector3(1,1,1)
 function rod(m,a,b,r,top=r,sides=12){
   A.set(...a);B.set(...b);const length=A.distanceTo(B)
   spin.setFromUnitVectors(up,B.clone().sub(A).normalize())
   const g=new T.CylinderGeometry(top,r,length,sides)
   if(m.userData.wood||m===bark){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,m===bark?uv.getX(i):(3.04+.92*uv.getX(i))/8,uv.getY(i)*length/(m===bark?7:24))}
   put(g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),spin,one)),m,a[0],a[2])
 }

 // ---- Fence and house -----------------------------------------------------------------------
 const cedar=wooden(0xffffff,.92),pickets=[],dummy=new T.Object3D()
 for(let side=0;side<4;side++)for(let u=-104;u<104;u+=3.55){
   if(side===2&&abs(u)<46)continue
   const [x,z]=[[u,-fence-1.6],[fence+1.6,u],[u,fence+1.6],[-fence-1.6,u]][side]
   dummy.position.set(x,20.6+rand()*.5,z);dummy.rotation.set(0,side*PI/2,(rand()-.5)*.012)
   dummy.updateMatrix()
   const tone=new T.Color().setHSL(.062+rand()*.022,.52+rand()*.12,.33+rand()*.1)
   // Boards are missing: the way to the vegetables, and room behind the trials' starts.
   if(side!==1||!inGap(u))pickets.push([dummy.matrix.clone(),tone])
 }
 {
   const board=new T.Shape();[[-1.7,-21.5],[1.7,-21.5],[1.7,20.6],[.9,21.5],[-.9,21.5],[-1.7,20.6]].forEach(([u,v],i)=>i?board.lineTo(u,v):board.moveTo(u,v));board.closePath()
   // Eight different boards, so neighbours rarely repeat.
   for(let k=0;k<8;k++){
     const g=new T.ExtrudeGeometry(board,{depth:.62,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:1}).translate(0,0,-.31),list=pickets.filter((_,i)=>(i*7+(i>>2)*3+(i>>4))%8===k)
     
     const wall=new T.InstancedMesh(g,cedar,list.length)
     saw(g,3.5,43,.8,k)
     list.forEach(([m,c],i)=>{wall.setMatrixAt(i,m);wall.setColorAt(i,c)})
     wall.castShadow=wall.receiveShadow=true;scene.add(wall)
   }
   const nail=new T.InstancedMesh(new T.CircleGeometry(.13,8),mat(0x3a3029,{roughness:.8}),pickets.length*4)
   pickets.forEach(([m],i)=>[[-.9,-13.6],[.9,-13.6],[-.9,13.4],[.9,13.4]].forEach(([u,v],j)=>{dummy.position.set(u,v,.4);dummy.rotation.set(0,0,0);dummy.updateMatrix();nail.setMatrixAt(i*4+j,dummy.matrix.premultiply(m));}))
   scene.add(nail)
   const rail=wooden(0x9a5f34)
   for(const y of [7,34])for(const s of [-1,1]){
     if(s<0)box(rail,s*(fence+1),y,0,1,3,208,.1);else box(rail,fence+1,y,(gaps[0].to+gaps[1].from)/2,1,3,gaps[1].from-gaps[0].to,.1)
     // The house stands in the south side.
     if(s<0)box(rail,0,y,-fence-1,208,3,1,.1);else for(const k of [-1,1])box(rail,k*75,y,fence+1,58,3,1,.1)
   }
 }
 const siding=grain(mat(0x5d8f93,{roughness:.7}),{scale:.6,tone:.05,bump:.003}),trim=mat(0xf6e8cf,{roughness:.5})
 // Glass with a lamplit room behind it: curtains, a sill and the sky's shine.
 const glass=seed=>{const map=paint(256,512,(c,w,h)=>{
   const room=c.createLinearGradient(0,0,0,h);room.addColorStop(0,'#a8622a');room.addColorStop(.35,'#f0a848');room.addColorStop(.75,'#c8792f');room.addColorStop(1,'#7c4420');c.fillStyle=room;c.fillRect(0,0,w,h)
   c.fillStyle='#5a3218';c.fillRect(0,h*.8,w,h*.2);{const x=w*(.6-.2*seed),y=h*.34,g=c.createRadialGradient(x,y,6,x,y,150);g.addColorStop(0,'#fff3c8');g.addColorStop(.25,'#ffd98acc');g.addColorStop(1,'#ffc86000');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff0c0';c.beginPath();c.moveTo(x-20,y-26);c.lineTo(x+20,y-26);c.lineTo(x+34,y+20);c.lineTo(x-34,y+20);c.fill();c.fillStyle='#6b3f22';c.fillRect(x-2,y-90,4,64)}
   // Folds of a curtain, gathered at the outer side.
   const wide=w*(.3+.14*seed);for(let x=0;x<wide;x++){const fold=.66+.13*sin(x*.19+2.2*sin(x*.043+seed*3))+.07*sin(x*.41+1.4*sin(x*.09))+.02*sin(x*1.7);c.fillStyle=`rgb(${236*fold|0},${176*fold|0},${112*fold|0})`;c.fillRect(seed>.5?w-1-x:x,0,1,h)}
   c.save();c.globalAlpha=.2;c.fillStyle='#cfe4f5';c.beginPath();c.moveTo(w*.15,h);c.lineTo(w*.62,0);c.lineTo(w*.9,0);c.lineTo(w*.43,h);c.fill();c.restore()
 });return mat(0x666666,{roughness:.06,metalness:.12,map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.95})}
 const panes=[glass(0),glass(1)],lead=mat(0xc9ccc8,{metalness:.35,roughness:.42}),roof=mat(0x4a4e52,{roughness:.95,map:paint(512,512,(c,w,h)=>{
   for(let j=0;j<8;j++)for(let i=-1;i<9;i++){const v=150+rand()*80|0;c.fillStyle=`rgb(${v},${v},${v+4})`;c.fillRect(i*64+(j%2)*32,j*64,62,64);c.fillStyle='#0007';c.fillRect(i*64+(j%2)*32,j*64+58,64,6)}
 })})
 for(let i=0;i<20;i++)box(siding,0,1.7+i*3.4,fence+2.2,92,3.55,1.2,.06,.1)
 // A patch of footing shows under the boards.
 box(mat(0x9a9a92,{roughness:1}),0,.6,fence+1.7,91.6,1.6,1.6,.1)
 box(trim,steps.x,24,fence+1.1,23,45,1.2,.2)
 for(const s of [-1,1]){
   box(trim,steps.x+s*5.2,24.4,fence+.5,10.2,42,.7,.12)
   box(panes[s<0?0:1],steps.x+s*5.2,25.4,fence+.2,7.7,36.6,.5);box(trim,steps.x+s*5.2,21,fence-.05,7.7,.7,.4,.05)
   box(steel,steps.x+s*.95,22,fence-.05,.42,4.6,.5,.12);rod(steel,[steps.x+s*.95,20.6,fence-.2],[steps.x+s*.95,20.6,fence-1.1],.16);rod(steel,[steps.x+s*.95,20.6,fence-1.1],[steps.x+s*3,20.6,fence-1.1],.18)
 }
 for(const x of [-29,33]){
   box(trim,x,34,fence+1.2,18,22,1.1,.2);box(trim,x,22.4,fence+.2,19.6,1.1,2.6,.15)
   for(const s of [-1,1]){box(panes[s<0?0:1],x+s*4.1,34,fence+.6,7.2,19,.4);box(trim,x+s*4.1,34.6,fence+.4,7.2,.55,.4,.05);box(trim,x+s*4.1,34,fence+.42,.4,19,.36,.05)}
 }
 // Eaves: soffit, fascia, gutter, a strip of shingles and the downpipe.
 box(trim,0,68.4,fence-1.6,98,.7,8.6,.1);box(trim,0,70,fence-5.6,98,3.4,.7,.1)
 {
   const g=new T.CylinderGeometry(1.75,1.75,99,14,1,true,-PI/2,PI).rotateX(PI).rotateZ(PI/2),m=lead.clone();m.side=T.DoubleSide;add(g,m,0,71.6,fence-7.8)
   for(let x=-48;x<=48;x+=12)box(lead,x,70.4,fence-7.7,.5,2.6,3.7,.1)
   const tiles=new T.PlaneGeometry(99,46);tiles.attributes.uv.array.forEach((v,i,a)=>{a[i]=v*(i%2?2:4.5)});add(tiles,roof,0,86,fence+13.5,-PI/2+.72)
 }
 box(trim,-45,34,fence+1,2.4,70,2.4,.3);box(trim,45,34,fence+1,2.4,70,2.4,.3)
 rod(lead,[-43,70,fence-7.6],[-43,64,fence-.6],1);rod(lead,[-43,64.4,fence-.6],[-43,3,fence-.6],1);rod(lead,[-43,3.4,fence-.6],[-43,1,fence-3.4],1)
 for(const y of [12,36,58])cylinder(lead,-43,y,fence-.6,1.25,.8,16)
 // Door mat.
 box(mat(0x6c5236,{roughness:1}),steps.x,.09,91.2,11,.16,3.4,.05);{const o=doormat({paint,mat,w:10.9,d:3.3,rand});o.position.set(steps.x,.18,91.2);o.receiveShadow=true;scene.add(o)}


 // ---- Trees, beds and flowers ------------------------------------------------------------------
 for(const {x,z,r} of trees){
   const g=new T.CylinderGeometry(1,1,1,120,64,true),p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++){
     // Rows crowd towards the roots, which run out along the ground.
     const v=(p.getY(i)+.5)**2,y=v*62-1,a=Math.atan2(p.getZ(i),p.getX(i)),down=Math.exp(-max(0,y)/2.6)
     const spread=rootAt(x,a),R=barkAt({x,r},y,a)
     p.setXYZ(i,cos(a)*R,y,sin(a)*R);uv.setXY(i,i%121/120*6,(y-down*r*spread)/7.4)
   }
   // The bark closes without a seam.
   g.computeVertexNormals();for(let i=0;i<p.count;i+=121){const N=g.attributes.normal,m=k=>(N.getComponent(i,k)+N.getComponent(i+120,k))/2,n=[m(0),m(1),m(2)];N.setXYZ(i,...n);N.setXYZ(i+120,...n)}
   add(g,bark,x,relief(x,z),z)
 }
 // Crowns: solid clumps with loose leaves around them.
 const clumps=[],leafage=[],crownLeaf=leafy(mat(0xffffff,{map:image('scan-sprig.webp'),alphaTest:.45,roughness:.7,envMapIntensity:.5,side:T.DoubleSide}),.8),spot=new T.Vector3()
 for(const {x,z,r} of trees)for(let i=0;i<24;i++){
   const a=i*2.4,d=i?sqrt(i/24)*r*4.6:0,size=r*(1.35+rand()*.6),X=x+cos(a)*d,Y=63+(1-(d/(r*4.6))**2)*17+rand()*5-(i%3)*7,Z=z+sin(a)*d
   if(i<9)rod(bark,[x,46+i%3*4,z],[X,Y,Z],r*.3,r*.1,8)
   dummy.position.set(X,Y,Z);dummy.rotation.set(rand()*3,rand()*3,0);dummy.scale.setScalar(size*.86);dummy.updateMatrix()
   clumps.push(dummy.matrix.clone())
   for(let j=0;j<130;j++){
     const v=1-2*(j+.5)/130,b=j*2.4,h=sqrt(1-v*v),far=size*(.86+rand()*.3)
     spot.set(cos(b)*h,v,sin(b)*h)
     dummy.position.set(X,Y,Z).addScaledVector(spot,far)
     dummy.rotation.set(rand()*7,rand()*7,rand()*7);dummy.scale.setScalar(4.4+rand()*2.2);dummy.updateMatrix()
     leafage.push([dummy.matrix.clone(),new T.Color().setHSL(.25+rand()*.05,.6+rand()*.15,.42+max(0,v+.4)*.16+rand()*.1)])
   }
 }
 dummy.scale.setScalar(1);dummy.rotation.set(0,0,0)
 const inner=new T.IcosahedronGeometry(1,2),tile=image('scan-sprig.webp');tile.wrapS=tile.wrapT=T.RepeatWrapping
 inner.attributes.uv.array.forEach((v,i,a)=>{a[i]=v*(i%2?4:8)})
 const heart=new T.InstancedMesh(inner,leafy(mat(0x8c9a6a,{map:tile,roughness:1,envMapIntensity:.5}),1.4),clumps.length)
 clumps.forEach((m,i)=>heart.setMatrixAt(i,m));scene.add(heart)
 for(let i=leafage.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[leafage[i],leafage[j]]=[leafage[j],leafage[i]]}
 const crown=new T.InstancedMesh(new T.PlaneGeometry(1,1),crownLeaf,leafage.length)
 leafage.forEach(([m,c],i)=>{crown.setMatrixAt(i,m);crown.setColorAt(i,c)})
 scene.add(crown)
 const foliage=[]
 // Rope for the tire swing on the big one.
 const swing={x:trees[0].x-13,y:16,z:trees[0].z+6}
 const hung=new T.Group();hung.position.set(swing.x,62,swing.z);scene.add(hung)
 {const rope=new T.Mesh(new T.CylinderGeometry(.26,.26,42,10).translate(0,-21,0),handle);rope.castShadow=true;hung.add(rope)}
 // Shrubs and creepers: heaps of photographed sprigs round a dark heart, with
 // real branches showing. Leaves nearer the light are paler.
 {
   const hearts=[],leaves=[],stems=[],light=new T.Color(),leaf=(x,y,z,s,tone,rx=rand()*7,ry=rand()*7,rz=rand()*7)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.setScalar(s);dummy.updateMatrix();leaves.push([dummy.matrix.clone(),light.clone().setHSL(...tone)])}
   shrubs.forEach(([x,z,h],k)=>{
     const y=relief(x,z),hue=[.24,.28,.21,.31][k%4],n=3+(h>13)*2
     for(let i=0;i<n;i++){
       const a=i*2.4+k,d=i?h*.27:0,r=h*(i?.25+rand()*.08:.34),X=x+cos(a)*d*1.2,Z=z+sin(a)*d*.8,Y=y+(i?h*(.26+rand()*.2):h*.62)
       dummy.position.set(X,Y,Z);dummy.rotation.set(rand()*3,rand()*3,0);dummy.scale.set(r*.7,r*.74,r*.7);dummy.updateMatrix();hearts.push(dummy.matrix.clone())
       const count=70+r*16|0
       for(let j=0;j<count;j++){const v=1-1.75*(j+.5)/count,b=j*2.4,q=sqrt(max(0,1-v*v)),far=r*(.8+rand()*.36);leaf(X+cos(b)*q*far,max(y+.3,Y+v*far),Z+sin(b)*q*far,1.7+h*.05+rand()*.9,[hue+rand()*.03,.5+rand()*.18,.42+max(0,v+.5)*.2+rand()*.12])}
     }
   })
   const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(64,64,c=>{const g=c.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'#2a1a20b0');g.addColorStop(.6,'#2a1a2070');g.addColorStop(1,'#2a1a2000');c.fillStyle=g;c.fillRect(0,0,64,64)})})
   for(const [side,u,w,h] of creepers){
     const place=(U,out)=>[[U,-fence-.9+out],[fence+.9-out,U],[U,fence+.9-out],[-fence-.9+out,U]][side],face=side%2?PI/2:0
     // The dark they throw on the boards.
     {const [X,Z]=place(u,.36);add(new T.PlaneGeometry(w*1.5,h*1.25),shadow,X,h*.5,Z,0,[0,-PI/2,PI,PI/2][side])}
     // Stems climb from one root and fan out.
     for(let i=0;i<7;i++){
       let U=u+(i-3)*.7,Y=.4;const lean=(i-3)/3*w*.46
       while(Y<h*(.72+.28*cos(i-3))){const nu=u+(i-3)*.7+lean*(Y/h)**.8+1.2*sin(Y*.5+i),ny=Y+2.6,[ax,az]=place(U,.45),[bx,bz]=place(nu,.45);stems.push([[ax,Y,az],[bx,ny,bz]]);U=nu;Y=ny
         for(let j=0;j<7+h*.2;j++){const across=U+(rand()-.5)*w*.3,deep=rand()**.7,[X,Z]=place(across,.5+deep*3.4*max(.15,1-((across-u)/w/.6)**2)*(1.1-.5*Y/h));if(abs(across)<fence-1.5)leaf(X,Y+(rand()-.5)*4,Z,1.8+rand()*1.3,[.26+rand()*.05,.5+rand()*.18,.26+deep*.42],(rand()-.5)*1.1,face+(rand()-.5)*1.3,rand()*7)}
       }
     }
   }
   for(const [a,b] of stems)rod(bark,a,b,.17,.13,5)
   const core=new T.InstancedMesh(heart.geometry,foldAway(mat(0x64753f,{map:tile,roughness:1,envMapIntensity:.4}),1),hearts.length);hearts.forEach((m,i)=>core.setMatrixAt(i,m));core.castShadow=core.receiveShadow=true;scene.add(core)
   // One mesh a quarter, so half of them are out of view.
   const own=leafy(mat(0xffffff,{map:image('scan-sprig.webp'),alphaTest:.45,roughness:.6,envMapIntensity:.5,side:T.DoubleSide}),.5)
   const quarters=[[],[],[],[]];for(const l of leaves){const e=l[0].elements;quarters[(abs(e[12])>abs(e[14])?1:0)*2+(e[abs(e[12])>abs(e[14])?12:14]>0?1:0)].push(l)}
   for(const list of quarters){
     for(let i=list.length-1;i>0;i--){const j=floor(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
     const m=new T.InstancedMesh(crown.geometry,own,list.length);list.forEach(([t,c],i)=>{m.setMatrixAt(i,t);m.setColorAt(i,c)});m.receiveShadow=true;scene.add(m);foliage.push([m,list.length])
   }
 }
 // The chopping block: bark that flares at the foot, pale rings on top.
 {
   const {x,z,r,h}=block,y=relief(x,z),g=new T.CylinderGeometry(1,1,h+1,72,14,true),p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++){const a=uv.getX(i)*2*PI,v=p.getY(i)/(h+1)+.5,R=r*(1+.16*(1-v)**3*(1+.8*cos(a*4+1)))+.16*abs(sin(a*17+sin(v*4+a*3)))-.12*(v>.95);p.setX(i,sin(a)*R);p.setZ(i,cos(a)*R);uv.setXY(i,uv.getX(i)*4,v*h/7.4)}
   g.computeVertexNormals();add(g,bark,x,y+h/2-.5,z)
   const top=new T.CircleGeometry(r+.02,48).rotateX(-PI/2);add(top,looks.cut,x,y+h,z,0,1)
   // Split logs lie beside it.
   for(const [u,v,a,l,tip] of splits){
     const Y=splitY(u,v,tip),lay=(g,m)=>add(g,m,x+u,Y,z+v,tip,a)
     const q=new T.CylinderGeometry(1.25,1.25,l,18,1,true,0,PI),uv=q.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*l/7.4)
     lay(q.rotateZ(PI/2),bark);lay(saw(new T.PlaneGeometry(l,2.5).rotateX(PI/2),l,.01,2.5),handle)
     for(const e of [-1,1])lay(new T.CircleGeometry(1.25,18,0,PI).rotateY(e*PI/2).translate(e*l/2,0,0),looks.cut)
   }
 }
 // Leaves off the trees: most lie about, a few are on their way down.
 const fallen=(()=>{
   const face=paint(128,256,(c,w,h)=>{
     c.clearRect(0,0,w,h)
     const p=new Path2D('M64 246 C60 226 62 214 60 200 C14 176 2 118 24 72 C36 44 54 24 64 6 C76 26 94 46 105 74 C126 120 114 176 68 200 C66 214 68 228 70 246 Z'),g=c.createLinearGradient(0,0,w,h)
     g.addColorStop(0,'#fff');g.addColorStop(.5,'#d8c8a8');g.addColorStop(1,'#a88a62');c.fillStyle=g;c.fill(p)
     c.save();c.clip(p);c.strokeStyle='#6b523a66';c.lineWidth=2.6;c.beginPath();c.moveTo(65,250);c.lineTo(64,14);c.stroke()
     c.lineWidth=1.1;for(let y=52;y<196;y+=20)for(const s of [-1,1]){c.beginPath();c.moveTo(64,y);c.quadraticCurveTo(64+s*24,y-8,64+s*54,y-32);c.stroke()}
     for(let i=0;i<70;i++){c.fillStyle='rgba(74,48,26,'+rand()*.4+')';c.beginPath();c.arc(rand()*w,rand()*h,rand()*4.5,0,7);c.fill()}
     c.restore()
   });face.wrapS=face.wrapT=T.ClampToEdgeWrapping
   const g=new T.PlaneGeometry(1,2,2,4).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,.16*abs(p.getX(i))*2+.1*p.getZ(i)**2);g.computeVertexNormals()
   const own=leafy(mat(0xffffff,{map:face,alphaTest:.5,roughness:.75,side:T.DoubleSide}),.6),spots=[]
   for(let i=0;i<900&&spots.length<340;i++){
     const t=trees[i%2],far=i%5===4,a=rand()*7,d=t.r+2+rand()**1.4*46,x=far?rand()*190-95:t.x+cos(a)*d,z=far?rand()*190-95:t.z+sin(a)*d
     if(max(abs(x),abs(z))>98||stackAt(x,z)>-9||hypot(x-pool.x,z-pool.z)<15)continue
     dummy.position.set(x,relief(x,z)+.1,z);dummy.rotation.set((rand()-.5)*.6,rand()*7,(rand()-.5)*.6);dummy.scale.setScalar(.5+rand()*.45);dummy.updateMatrix();spots.push(dummy.matrix.clone())
   }
   const colour=()=>new T.Color().setHSL(.055+rand()*.085,.45+rand()*.3,.3+rand()*.2)
   const lie=new T.InstancedMesh(g,own,spots.length);spots.forEach((m,i)=>{lie.setMatrixAt(i,m);lie.setColorAt(i,colour())});lie.castShadow=lie.receiveShadow=true;scene.add(lie);foliage.push([lie,spots.length])
   const fall=new T.InstancedMesh(g,own,16);for(let i=0;i<16;i++)fall.setColorAt(i,colour());fall.frustumCulled=false;fall.castShadow=true;scene.add(fall)
   return fall
 })()
 // Birds high over the garden.
 const birds=(()=>{
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-.5,1,0,-.1,0,0,.35, 1,0,-.1,2.1,0,.35,.75,0,.32, 1,0,-.1,.75,0,.32,0,0,.35],3));g.computeVertexNormals()
   const ink=new T.MeshBasicMaterial({color:0x2a3036,side:T.DoubleSide}),flock=[1,-1].map(()=>{const m=new T.InstancedMesh(g,ink,9);m.frustumCulled=false;scene.add(m);return m})
   const body=new T.InstancedMesh(new T.SphereGeometry(1,8,6).scale(.17,.15,.75),ink,9);body.frustumCulled=false;scene.add(body)
   return [...flock,body]
 })()
 // Real flowers in the beds, dandelions and weeds on the lawn, ferns under the
 // trees. Listed shuffled, so a lower density thins them evenly.
 const beds={gazaniaA:[],gazaniaC:[],periwinkleB:[],ursinia:[],fernA:[],empodium:[],empodiumB:[],nettle:[],celandine:[]},wild={dandelion:[],weed:[],sorrel:[],celandineB:[]}
 for(let i=0;i<900;i++){
   const x=rand()*196-98,z=rand()*196-98,edge=max(abs(x),abs(z)),bed=edge>91.5
   if(!bed&&(i%3||soil(x,z)>.05||hypot(x,z)<16||max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2)<1||hypot(x-pool.x,z-pool.z)<16)||stackAt(x,z)>-9||bed&&z>64&&abs(x)<37)continue
   if(trees.some(t=>hypot(t.x-x,t.z-z)<t.r*1.8)||scenery.some(o=>o.r&&hypot(o.x-x,o.z-z)<o.r+1))continue
   // The way through the fence stays open.
   if(x>70&&abs(z+22.3)<7.5)continue
   const y=relief(x,z)-.06,a=rand()*7,shade=trees.some(t=>hypot(t.x-x,t.z-z)<24)
   if(bed){
     const [name,s]=shade&&i%2?['fernA',9]:[['gazaniaA',6.4],['gazaniaC',4.6],['periwinkleB',4.6],['ursinia',5.2]][floor((x+z+200)/14+rand()*1.3)%4]
     beds[name].push({x,y,z,a,s:s*(.8+rand()*.4)})
     // Something taller or lower beside it, so the beds fill up.
     const [other,t]=[['empodium',7.4],['celandine',5.6],['nettle',8.6],['empodiumB',6.2],['celandine',4.8]][i%5],X=x+3*sin(a),Z=z+3*cos(a)
     if(max(abs(X),abs(Z))>92&&max(abs(X),abs(Z))<98.5&&!(X>70&&abs(Z+22.3)<7.5))beds[other].push({x:X,y:relief(X,Z)-.06,z:Z,a:a*3,s:t*(.8+rand()*.4)})
   }else{const [name,s]=[['dandelion',2.6],['weed',2.9],['sorrel',2.1]][i%9<4?0:i%9<7?1:2];wild[name].push({x,y,z,a,s:s*(.8+rand()*.5)})}
 }
 let critters=null
 const flora=[],{x:sx,z:sz}=sprinkler,arm=new T.Group()
 arm.position.set(sx,relief(sx,sz)+1.45,sz);scene.add(arm)
 // The king of the hill waves the flag you are climbing for.
 {const [x,z]=gnomes[0],y=relief(x,z);rod(white,[x+1.6,y,z],[x+1.6,y+7.5,z],.08);
   const art=paint(512,300,(c,w,h)=>{
     c.fillStyle='#e8662a';c.fillRect(0,0,w,h);c.fillStyle='#f6efe0';c.fillRect(0,0,w,22);c.fillRect(0,h-22,w,22)
     // A crown over the name of the hill.
     c.beginPath();c.moveTo(196,132);c.lineTo(182,58);c.lineTo(222,92);c.lineTo(256,44);c.lineTo(290,92);c.lineTo(330,58);c.lineTo(316,132);c.closePath();c.fillStyle='#ffd24a';c.fill()
     c.fillStyle='#f6efe0';c.font='900 62px "Arial Black",Arial,sans-serif';c.textAlign='center';c.fillText('KING',w/2,196);c.font='900 40px "Arial Black",Arial,sans-serif';c.fillText('OF THE HILL',w/2,244)
   }),g=new T.PlaneGeometry(3.4,2,14,3).translate(1.7,0,0),cloth=mat(0xffffff,{map:art,roughness:.85,side:T.DoubleSide})
   cloth.onBeforeCompile=s=>{
     s.uniforms.clock=clock
     s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','float loose=position.x/3.4,beat=position.x*2.6-clock*4.6+position.y*.5;vec3 objectNormal=normalize(vec3(-.68*loose*cos(beat)-.08*sin(beat),0.,1.));')
       .replace('#include <begin_vertex>','vec3 transformed=position+vec3(0.,-.16*loose*loose,.26*loose*sin(beat));')
   }
   cloth.customProgramCacheKey=()=>'hilltop'
   ball(orange,x+1.6,y+7.6,z,.17)
   add(g,cloth,x+1.68,y+6.4,z)}
 whenScanned(()=>{
   for(const [name,list] of [...Object.entries(beds),...Object.entries(wild)])if(list.length)for(const mesh of stand(scene,name,list))flora.push([mesh,mesh.count])
   // Everything that stands still, from yard.js.
   const groups=Object.groupBy(scenery,o=>o.scan)
   // Where the toolbox's front is, height y above its foot.
   const face=(s,y)=>{const hits=new T.Raycaster(new T.Vector3(-.1/s,y/s,2),new T.Vector3(0,0,-1)).intersectObjects(parts('toolbox').map(({geometry})=>new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}))));return (hits[0]?.point.z??0)*s}
   for(const [name,list] of Object.entries(groups))stand(scene,name,list.map(o=>({...o,y:o.y??relief(o.x,o.z)-(o.sink??.04)})))
   for(const o of groups.toolbox){
     const label=badge({paint,mat,r:.86}),[X,Z]=turned(o.x,o.z,o.a)(-.1,face(o.s,1.9)+.02);label.position.set(X,relief(o.x,o.z)+1.9,Z);label.rotation.y=o.a;label.receiveShadow=true;scene.add(label)
   }
   stand(hung,'tyre',[{x:0,y:swing.y-62,z:0,s:11.6,a:.6}])
   // Shrubs with real branches between the leafy ones.
   for(const mesh of stand(scene,'sumac',shrubs.filter(([,,h],i)=>i%3===0).map(([x,z,h],i)=>({x:x*.985,y:relief(x,z)-.3,z:z*.985,a:i*2.1,s:h*1.15}))))flora.push([mesh,mesh.count])
   // Planters full of flowers. The soil is a little under the rim.
   const grown={gazaniaA:[],periwinkle:[],ursinia:[],fernB:[]},kinds=Object.keys(grown)
   for(const {scan,x,z,s,a} of scenery.filter(o=>/^planter/.test(o.scan))){
     const y=relief(x,z)+s*(scan==='planter'?.31:.8),half=s*(scan==='planter'?.4:.33),at=turned(x,z,a)
     for(let i=0;i<9;i++){const [X,Z]=at((i/8*2-1)*half,(i%2-.5)*s*.1);grown[kinds[i%4]].push({x:X,y,z:Z,a:i*2,s:6+i%3})}
   }
   for(const name of kinds)stand(scene,name,grown[name])
   // Butterflies settle on whatever stands highest nearby.
   const tops=(...names)=>scenery.filter(o=>names.includes(o.scan)).map(o=>peak(o.scan,{...o,y:o.y??relief(o.x,o.z)-(o.sink??.04)}))
   const south=tops('toolbox','plant','crate').filter(p=>p[1]<14),west=tops('can','bucket','gnome').filter(p=>p[0]<-30),east=tops('stump','gnome','bench').filter(p=>p[0]>60)
   const life=insects({rounds:[south,west,east],hives:[...beds.gazaniaA,...beds.empodium].filter((_,i)=>i%9===0).slice(0,12).map(o=>[o.x,o.y+o.s*.6+1,o.z])})
   critters=flutter({scene,mat,paint,rand,life})
   stand(arm,'sprinklerArm',[{x:0,y:0,z:0,s:4.2}])
 })
 // A small flame in every lantern.
 const flame=mat(0xffd98a,{emissive:0xffb04a,emissiveIntensity:2.2})
 for(const o of scenery)if(o.scan==='lantern')add(new T.SphereGeometry(.16,10,8).scale(.8,1.5,.8),flame,o.x,relief(o.x,o.z)+o.s*.42,o.z)
 // Croquet hoops make natural gates.
 for(const [x,z,a] of hoops){
   const at=turned(x,z,a),points=[]
   for(let i=0;i<=14;i++){const t=i/14*PI,[X,Z]=at(-hoopHalf*cos(t),0);points.push([X,relief(X,Z)+(i&&i<14?3.4:0)+(i&&i<14?sin(t)*1:0),Z])}
   for(let i=0;i<14;i++)rod(white,points[i],points[i+1],.11,.11,8)
 }
 // Start banner on two paint poles.
 {
   const [[x,za],[,zb]]=bannerPosts
   for(const z of [za,zb]){const y=relief(x,z);cylinder(white,x,y+3.6,z,.3,7.6,16);cylinder(orange,x,y+.35,z,.62,.7,16);cylinder(orange,x,y+7.5,z,.36,.3,16)}
   const face=paint(1024,256,(c,w,h)=>{
     c.fillStyle='#f26a21';c.fillRect(0,0,w,h);c.fillStyle='#1c1d20';c.fillRect(0,h-34,w,34);c.fillRect(0,0,w,18)
     for(let i=0;i<26;i++){c.fillStyle=i%2?'#fff6e2':'#1c1d20';c.fillRect(i*w/26,h-34,w/26,17);c.fillStyle=i%2?'#1c1d20':'#fff6e2';c.fillRect(i*w/26,h-17,w/26,17)}
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff6e2';c.font='italic 800 136px B, sans-serif';c.fillText('BACKYARD BOG',w/2,118,940)
     for(let i=0;i<240;i++){c.fillStyle='rgba(62,34,16,'+rand()*.6+')';c.beginPath();c.arc(rand()*w,h-rand()**2*150,1+rand()*6,0,7);c.fill()}
   })
   const y=relief(x,25)+6,length=abs(zb-za)
   for(const s of [-1,1])add(new T.PlaneGeometry(length-.6,2.6),mat(0xffffff,{map:face,roughness:.7}),x+s*.03,y,25,0,s*PI/2)
 }
 const DROPS=260,wetness=new Float32Array(DROPS*3),mist=new T.BufferAttribute(wetness,3),jet=new T.BufferGeometry();jet.setAttribute('position',mist)
 const drop=new T.PointsMaterial({color:0xe8f6ff,size:.06,transparent:true,opacity:.6,depthWrite:false})
 drop.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=smoothstep(.5,.2,length(gl_PointCoord-.5));')}
 const rain=new T.Points(jet,drop)
 const sy=arm.position.y;rain.frustumCulled=false;scene.add(rain)

 // ---- Loose objects ------------------------------------------------------------------------------------------------
 const pine=looks.board[1]
 const alley=skittleModels({mat,turn,wood:handle})
 const models={marker:markerModel({mat,paint,cylinder,add,steel}),skittle:alley.skittle,...treats({add,mat,paint,box,RoundedBoxGeometry}),...finds({T,add,box,cylinder,ball,tube,rod,turn,mat,grain,paint,bumps,rand,looks,saw,rubber,screw,steel,RoundedBoxGeometry}),
   sign({heading,caption}){
     const face=paint(768,384,(c,w,h)=>{
       // Two photographed fence boards, lying on their side.
       c.fillStyle='#e8b57c';c.fillRect(0,0,w,h);c.globalCompositeOperation='multiply'
       const planks=globalThis.boot.texture('photo-boards.webp')
       if(planks.naturalWidth)for(let i=0;i<2;i++){c.save();c.translate(0,h/2*(i+1));c.rotate(-PI/2);c.drawImage(planks,((heading.length+i*3)%8)*128+3,rand()*250,122,740,0,0,h/2-3,w);c.restore()}
       c.globalCompositeOperation='source-over'
       c.textAlign='center';c.fillStyle='#fff8e6';c.font='800 118px B, sans-serif';c.fillText(heading,384,190,690)
       c.fillStyle='#8f2413';c.font='700 64px sans-serif';c.fillText(caption,384,296,640)
     })
     const m=mat(0xffffff,{map:face,emissive:0xffffff,emissiveMap:face,emissiveIntensity:.12})
     // Lettered on both sides, so the posts stop under the board.
     box(pine,0,2.5,0,4.2,2.1,.14,.03);add(new T.PlaneGeometry(4.16,2.06),m,0,2.5,.08);add(new T.PlaneGeometry(4.16,2.06),m,0,2.5,-.08,0,PI)
     for(const s of [-1,1]){box(pine,s*1.5,.73,0,.2,1.46,.12,.02);box(pine,s*1.5,.05,0,.4,.1,1.4,.02)}
   }
 }
 // Scanned pieces: name, longest side and how they lie.
 const scanned={
   spray:({tint})=>loose(['sprayA','sprayB','sprayC'][tint],[5.3,5.2,3.9][tint]),
   driver:({h})=>loose('driver',h),
   baseball:({r})=>loose('baseball',r*2),
   soccer:({r})=>leatherBall(mat,r),croquet:({r})=>alley.croquet(r),hedgehog:hedgehogModel({mat}),
   pumpkin:({r,tint})=>pumpkin(mat,r*1.12,peel[tint]),
   duck:()=>loose('duck',1.75,{ry:PI,y:.22}),
   pot:()=>loose('pot',2.75),
   tin:({h})=>loose('tin',h),
   polish:({h})=>loose('polish',h),
   trowel:({d})=>loose('trowel',d*2),
   gloves:({d})=>loose('gloves',d*2),
   tape:({d})=>loose('tape',d*2),
   lifeboat:()=>loose('lifeboat',2.9,{ry:PI,y:-.55}),shark:()=>loose('shark',4.1,{y:0}),spino:()=>loose('spino',6.3),mallet:()=>loose('mallet',7),torch:()=>loose('torch',5.4),clamp:()=>loose('clamp',4.8),
   branch:({d,tint})=>loose(tint?'branchC':'branchB',d*2)
 }
 // Washing on the line, paper windmills in the beds, chalk on the slabs.
 {
   const {x,z}=washPost,y=relief(x,z)
   box(handle,x,y+18.5,z,1.5,40,1.5,.12);box(handle,x,y+36.2,z,9,1.3,1.3,.12);for(const s of [-1,1])rod(handle,[x+s*3.6,y+36,z],[x,y+31,z],.42)
   washing({scene,paint,mat,peg:mat(0xd2a05c,{roughness:.8}),a:[x,y+37,trees[0].z+4],b:[x,y+37,z]})
   chalk({scene,paint,mat,rand,x:patio.x,y:.03,z:patio.z,w:patio.w,d:patio.d})
 }
 const spinning=mills({scene,mat,rod,stick:handle,places:windmills.map(([x,z])=>[x,relief(x,z),z,Math.atan2(-x,-z)])})
 patch({scene,mat,pumpkins,vines:pumpkinVines,leaves:pumpkinLeaves,ground:relief})
 campfire({scene,mat,add,rod,barkPhoto,rockPhoto,photo,wood:handle,ground:relief,clock})
 const pitch=soccer({scene,mat,paint,rod,ball,box,wood:handle,cardboard:mat(0xb98a55,{roughness:.95}),ground:relief})
 const bowl=skittles({scene,mat,paint,box,cylinder,wood:handle,plank:[...looks.board,...looks.ply],screw,party:pitch.party})
 toyTank({scene,mat,paint,at:{...tank,y:relief(tank.x,tank.z)-.5,pitch:.24,roll:-.08}})
 const crawl=rockery({scene,mat,ground:relief})
 const riding=cableway({scene,mat,wood:handle,box,rod,from:-76,to:76,y:33,z:-88.5,wall:-fence+.4})
 // Pieces remember where they are until the shapes arrive.
 const props=specs.map(spec=>({spec,p:new T.Vector3(),q:new T.Quaternion(),draw(p,q){this.p.copy(p);this.q.copy(q);this.real?.draw(p,q)}}))
 whenScanned(()=>drawDebris(scene,specs,spec=>scanned[spec.kind]?.(spec)??piece(()=>models[spec.kind](spec))).forEach((real,i)=>{props[i].real=real;real.draw(props[i].p,props[i].q)}))
 return {props,play(...now){pitch.play(...now);bowl(...now);crawl(...now)},train:riding.solid,update(dt,time,x,z){
   crown.count=Math.floor(leafage.length*min(1,.3+density.value*.7))
   for(const [mesh,full] of flora)mesh.count=Math.ceil(full*min(1,.3+density.value*.7))
   for(const [mesh,full] of foliage)mesh.count=Math.ceil(full*min(1,.35+density.value*.65))
   arm.rotation.y=-time*5
   const near=hypot(x-sprinkler.x,z-sprinkler.z)<60
   rain.visible=near
   if(near){
     for(let i=0;i<DROPS;i++){
       const t=(time*.9+i/DROPS*7)%1,jetAngle=(time-t*1.1)*5+(i%2)*PI,reach=(2.5+(i*7%13)/13*5)*t
       wetness[i*3]=sprinkler.x+cos(jetAngle)*(1+reach);wetness[i*3+1]=sy+t*4.4-4.9*t*t-.25*t;wetness[i*3+2]=sprinkler.z-sin(jetAngle)*(1+reach)
     }
     mist.needsUpdate=true
   }
   breeze.value=time
   // By the clock, so every driver sees the same leaf come down.
   const now=airClock()
   critters?.update(now,dt);spinning(now);riding.update(now)
   hung.rotation.set(.05*sin(now*.83)+.012*sin(now*2.1),.12*sin(now*.31),.07*sin(now*.71+1))
   for(let i=0;i<fallen.count;i++){
     const life=17+i%5*2.3,clockwork=now/life+i*.377,n=floor(clockwork),f=clockwork-n,t=trees[i%2],a=n*2.4+i*1.7,d=t.r+4+(n*7+i*5)%19,X=t.x+cos(a)*d+f*9,Z=t.z+sin(a)*d+f*5
     const low=relief(X,Z)+.15,y=max(low,58-f*1.25*(58-low)),air=y>low?1:0
     dummy.position.set(X+air*2.6*sin(f*19+i),y,Z+air*2*cos(f*15+i));dummy.rotation.set(air*(.9*sin(f*31+i)),a+air*f*22,air*(.8*cos(f*27+i)));dummy.scale.setScalar(.85);dummy.updateMatrix();fallen.setMatrixAt(i,dummy.matrix)
   }
   fallen.instanceMatrix.needsUpdate=true
   for(let i=0;i<9;i++){
     const a=now*.085+i*.13+(i%3)*.05,R=150+i%4*9,flap=.5*sin(now*(6.4+i*.31)+i*2)*(sin(now*.4+i)>-.3?1:.12)+.12
     dummy.position.set(cos(a)*R+30,112+i%5*5+4*sin(now*.3+i),sin(a)*R-20);dummy.scale.setScalar(2.1)
     dummy.rotation.set(0,-a+PI,.18,'YXZ');dummy.updateMatrix();birds[2].setMatrixAt(i,dummy.matrix)
     for(const s of [0,1]){dummy.scale.x=s?-2.1:2.1;dummy.rotation.set(0,-a+PI,(s?-1:1)*flap+.18,'YXZ');dummy.updateMatrix();birds[s].setMatrixAt(i,dummy.matrix)}
   }
   dummy.rotation.order='XYZ'
   for(const m of birds)m.instanceMatrix.needsUpdate=true
 }}
}
