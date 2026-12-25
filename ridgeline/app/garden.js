// What stands about in the Backyard: fence, house, tools, toys and the loose
// things trucks can push. Positions and sizes come from yard.js.
import {density} from './weather.js'
import {fence,trees,planters,lights,gnomes,chairs,table,grill,barrow,spade,can,feeder,cooler,steps,hoops,hoopHalf,bannerPosts,sprinkler,
 relief,soil,stackAt,hill,patio,pool} from './yard.js'
import {drawDebris} from './debris.js'
import {finds} from './finds.js'
import {gnomeShape,recoat} from './sculpt.js'
const {sin,cos,PI,abs,max,min,hypot,sqrt,floor}=Math
export function plant({T,scene,put,add,box,cylinder,ball,tube,turn,mat,grain,paint,bumps,rand,piece,wooden,saw,barkPhoto,photo,looks,rubber,screw,hose,RoundedBoxGeometry,mergeGeometries,clock,specs}){
 const white=mat(0xe9e5da,{roughness:.5}),dark=mat(0x1f2225,{roughness:.55}),red=grain(mat(0xad241b,{roughness:.42}),{scale:2.4,tone:.1,bump:.005}),yellow=mat(0xdc9a14,{roughness:.45})
 const orange=mat(0xd9561a,{roughness:.5}),steel=mat(0xaeb4b8,{metalness:.85,roughness:.34}),galvanised=grain(mat(0xa7b0b3,{metalness:.7,roughness:.5}),{scale:.8,tone:.24,bump:.006})
 const clay=grain(mat(0xb9643c,{roughness:.92}),{scale:1.4,tone:.24,bump:.02}),stem=grain(mat(0x56702f,{roughness:.8}),{scale:5,tone:.25,bump:.01})
 const handle=wooden(0xb98a52,.6)
 const bark=photo(mat(0x7d6a55,{roughness:1}),{map:barkPhoto,uv:true,depth:.34})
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
   dummy.updateMatrix();pickets.push([dummy.matrix.clone(),new T.Color().setHSL(.07+rand()*.025,.3+rand()*.12,.4+rand()*.13)])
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
   const rail=wooden(0xa87d55)
   for(const y of [7,34])for(const s of [-1,1]){box(rail,0,y,s*(fence+1),208,3,1,.1);box(rail,s*(fence+1),y,0,1,3,208,.1)}
 }
 const siding=grain(mat(0xdfe3da,{roughness:.75}),{scale:.6,tone:.08,bump:.006}),trim=mat(0xffffff,{roughness:.5}),pane=mat(0x33485a,{roughness:.05,metalness:.35})
 for(let i=0;i<20;i++)box(siding,0,1.7+i*3.4,fence+2.2,92,3.55,1.2,.06,.1)
 box(trim,steps.x,24,fence+1.1,23,45,1.2,.2)
 for(const s of [-1,1]){box(pane,steps.x+s*5.2,24.6,fence+.55,9.4,40,.4);box(steel,steps.x+s*.9,22,fence+.1,.4,5,.6,.15)}
 for(const x of [-29,33]){box(trim,x,34,fence+1.2,18,22,1.1,.2);for(const s of [-1,1])box(pane,x+s*4.1,34,fence+.7,7.4,19,.4)}
 box(trim,-45,34,fence+1,2.4,70,2.4,.3);rod(trim,[45,0,fence+.2],[45,70,fence+.2],1.1)
 // Door mat.
 box(mat(0x6c5236,{roughness:1}),steps.x,.09,91.2,11,.16,3.4,.05)

 const soiled=grain(mat(0x3a2718,{roughness:1}),{scale:3.2,tone:.6,bump:.08})

 // ---- Trees, beds and flowers ------------------------------------------------------------------
 for(const {x,z,r} of trees){
   const g=new T.CylinderGeometry(1,1,1,120,64,true),p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++){
     // Rows crowd towards the roots, which run out along the ground.
     const v=(p.getY(i)+.5)**2,y=v*62-1,a=Math.atan2(p.getZ(i),p.getX(i)),down=Math.exp(-max(0,y)/2.6)
     const root=max(0,cos(a*5+x+.5*sin(a*2)))**3,ridge=abs(sin(a*21+1.6*sin(y*.42+a*3)+.7*sin(y*1.3)))
     const R=r*(1-.2*v)*(1+.05*sin(a*3+y*.16))+down*r*(.16+1.25*root)+.34*ridge*(1-.6*down)-.1+.1*sin(a*47+y*2.3)
     p.setXYZ(i,cos(a)*R,y,sin(a)*R);uv.setXY(i,i%121/120*4,y/11)
   }
   g.computeVertexNormals();add(g,bark,x,relief(x,z),z)
 }
 // ---- Leaves and petals, painted once and cut out by their outline ----
 const blade=(c,x,y,l,w,a,color,vein)=>{
   c.save();c.translate(x,y);c.rotate(a);const g=c.createLinearGradient(-w,0,w,0);g.addColorStop(0,color[0]);g.addColorStop(.5,color[1]);g.addColorStop(1,color[2]);c.fillStyle=g
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(w*1.2,-l*.2,w,-l*.7,0,-l);c.bezierCurveTo(-w,-l*.7,-w*1.2,-l*.2,0,0);c.fill()
   c.strokeStyle=vein;c.lineWidth=max(1,w*.07);c.beginPath();c.moveTo(0,0);c.lineTo(0,-l*.94);for(let k=1;k<6;k++)for(const s of [-1,1]){c.moveTo(0,-l*k*.15);c.lineTo(s*w*.66*sin(k*.55+.4),-l*(k*.15+.13))}c.stroke();c.restore()
 }
 const sprig=paint(256,256,c=>{
   c.strokeStyle='#8c7a55';c.lineWidth=4;c.beginPath();c.moveTo(128,256);c.quadraticCurveTo(120,140,130,60);c.stroke()
   for(const [x,y,l,a] of [[126,190,96,-1.15],[124,196,98,1.1],[123,140,96,-.95],[124,146,98,1],[126,96,86,-.6],[127,98,86,.65],[129,82,80,.02]])blade(c,x,y,l,30,a,['#8fae6c','#b9d18f','#9cbb77'],'#dfeab8a0')
 })
 const petalMap=paint(256,256,(c,w)=>{
   for(let ring=0;ring<2;ring++)for(let i=0;i<13;i++)blade(c,128,128,ring?98:124,17,(i+ring*.5)*2*PI/13,ring?['#e9e9e9','#ffffff','#f0f0f0']:['#bdbdbd','#dadada','#c4c4c4'],'#8f8f8f80')
   const g=c.createRadialGradient(128,128,10,128,128,60);g.addColorStop(0,'#00000090');g.addColorStop(1,'#00000000');c.fillStyle=g;c.beginPath();c.arc(128,128,60,0,7);c.fill()
 })
 const leafMap=paint(128,256,c=>blade(c,64,254,250,50,0,['#3f6b2a','#5d8f3d','#4a7a30'],'#a9c77fb0'))
 const roundLeaf=paint(256,256,c=>{
   const edge=k=>{c.beginPath();for(let i=0;i<=120;i++){const a=i/120*2*PI,r=k*(112+7*sin(a*9)+4*sin(a*23))*(1-.62*Math.exp(-(((a>PI?a-2*PI:a)/.2)**2)));c.lineTo(128+sin(a)*r,128+cos(a)*r)}}
   const g=c.createRadialGradient(128,140,8,128,128,118);g.addColorStop(0,'#6fa048');g.addColorStop(.5,'#477c30');g.addColorStop(1,'#6b9a47');edge(1);c.fillStyle=g;c.fill()
   c.strokeStyle='#2c4a22b0';c.lineWidth=15;edge(.62);c.stroke();c.strokeStyle='#a8c880a0';c.lineWidth=2.5;c.beginPath();for(let k=-4;k<=4;k++){c.moveTo(128,150);c.lineTo(128+sin(PI+k*.6)*98,132+cos(PI+k*.6)*98)}c.stroke()
 })
 const bloomMap=paint(128,128,c=>{for(let i=0;i<5;i++){const a=i*1.2566;c.save();c.translate(64,64);c.rotate(a);const g=c.createLinearGradient(0,0,0,-60);g.addColorStop(0,'#8a8a8a');g.addColorStop(.4,'#f2f2f2');g.addColorStop(1,'#ffffff');c.fillStyle=g;c.beginPath();c.ellipse(0,-34,20,29,0,0,7);c.fill();c.strokeStyle='#8d8d8d70';c.lineWidth=1.5;for(const u of [-7,0,7]){c.beginPath();c.moveTo(0,-6);c.lineTo(u,-52);c.stroke()}c.restore()}c.fillStyle='#fff3b0';c.beginPath();c.arc(64,64,7,0,7);c.fill()})
 const cutout=(map,color=0xffffff,opts={})=>mat(color,{map,alphaTest:.45,side:T.DoubleSide,roughness:.72,...opts})
 // A leaf card that droops along its length, rooted at the origin.
 const card=(w,l,droop,rows=3)=>{const g=new T.PlaneGeometry(w,l,2,rows).translate(0,l/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=p.getY(i)/l;p.setZ(i,droop*v*v+abs(p.getX(i))*.25);p.setY(i,p.getY(i)*(1-.18*droop*v))}g.computeVertexNormals();return g}
 // Crowns: solid clumps with loose leaves around them.
 const clumps=[],leafage=[],crownLeaf=mat(0xffffff,{map:sprig,alphaTest:.45,roughness:.85,envMapIntensity:.35,side:T.DoubleSide}),spot=new T.Vector3()
 for(const {x,z,r} of trees)for(let i=0;i<24;i++){
   const a=i*2.4,d=i?sqrt(i/24)*r*4.6:0,size=r*(1.35+rand()*.6),X=x+cos(a)*d,Y=72+(1-(d/(r*4.6))**2)*17+rand()*5-(i%3)*7,Z=z+sin(a)*d
   if(i<9)rod(bark,[x,50+i%3*4,z],[X,Y,Z],r*.3,r*.1,8)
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
 const heart=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),mat(0x274715,{roughness:1,envMapIntensity:.3}),clumps.length)
 clumps.forEach((m,i)=>heart.setMatrixAt(i,m));scene.add(heart)
 for(let i=leafage.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[leafage[i],leafage[j]]=[leafage[j],leafage[i]]}
 const crown=new T.InstancedMesh(new T.PlaneGeometry(1,1),crownLeaf,leafage.length)
 leafage.forEach(([m,c],i)=>{crown.setMatrixAt(i,m);crown.setColorAt(i,c)})
 scene.add(crown)
 // A tyre swing on the big one.
 {
   const [x,z]=[trees[0].x-13,trees[0].z+6],y=16
   add(new T.TorusGeometry(4.4,1.7,16,48),rubber,x,y,z,0,.6);rod(handle,[x,y+5.6,z],[x+1,62,z-1],.26)
 }
 const petals=[0xff9d1e,0xffd23f,0xf2574d,0xf6f2ff,0xc86ae0],heads=petals.map(()=>[]),stalks=[]
 for(let i=0;i<900;i++){
   const x=rand()*196-98,z=rand()*196-98,edge=max(abs(x),abs(z)),bed=edge>92
   if(!bed&&(i%4||soil(x,z)>.05||hypot(x,z)<16||max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2)<1||hypot(x-pool.x,z-pool.z)<16)||stackAt(x,z)>-9||bed&&z>64&&abs(x)<37)continue
   if(trees.some(t=>hypot(t.x-x,t.z-z)<t.r*2))continue
   const y=relief(x,z),h=bed?1.8+rand()*2.6:.9+rand()*.5,k=bed?floor((x+z+200)/11)%5:i%8?1:3
   dummy.position.set(x,y,z);dummy.rotation.set((rand()-.5)*.3,rand()*7,(rand()-.5)*.3);dummy.scale.set(1,h,1);dummy.updateMatrix();stalks.push(dummy.matrix.clone())
   dummy.position.y=0;dummy.translateY(h);dummy.position.y+=y;const s=bed?.55+rand()*.35:.32;dummy.scale.set(s,s,s);dummy.updateMatrix();heads[k].push(dummy.matrix.clone())
 }
 const dish=(r,lift)=>{const g=new T.CircleGeometry(r,14).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const d=hypot(p.getX(i),p.getZ(i))/r;p.setY(i,lift*d*d+(i%2?.05:-.05)*d)}g.computeVertexNormals();return g}
 const flower=mergeGeometries([dish(1.12,.05),dish(.92,.34).rotateY(.24).translate(0,.04,0)]),heart2=new T.SphereGeometry(.27,12,7).scale(1,.55,1).translate(0,.09,0)
 const stalk=new T.CylinderGeometry(.045,.07,1,6).translate(0,.5,0),foliage=mergeGeometries(Array.from({length:7},(_,i)=>card(.5,1.5+i%3*.3,.5).rotateX(.5+i%2*.35).rotateY(i*2.4).scale(1,.42,1).translate(0,i<4?0:.1*i-.2,0)))
 function crowd(g,m,list){const o=new T.InstancedMesh(g,m,list.length);list.forEach((v,i)=>o.setMatrixAt(i,v));o.castShadow=o.receiveShadow=true;scene.add(o)}
 const pollen=grain(mat(0xb07a1c,{roughness:1}),{scale:12,tone:.5,bump:.03})
 heads.forEach((list,i)=>list.length&&crowd(flower,cutout(petalMap,petals[i]),list));crowd(heart2,pollen,heads.flat());crowd(stalk,stem,stalks);crowd(foliage,cutout(leafMap),stalks)
 // Toadstools under the trees, pumpkins along the west bed.
 const cap=grain(mat(0xa91f14,{roughness:.3}),{scale:2.5,tone:.2,bump:.01}),gill=grain(mat(0xe6dcc6,{roughness:.9}),{scale:3,tone:.16,bump:.015}),vine=grain(mat(0x6d6a3a,{roughness:.9}),{scale:4,tone:.4,bump:.03})
 for(let i=0;i<12;i++){
   const t=trees[i%2],a=rand()*7,d=t.r*2.4+rand()*4,x=t.x+cos(a)*d,z=t.z+sin(a)*d
   if(max(abs(x),abs(z))>98)continue
   const y=relief(x,z),s=.5+rand()*.6
   turn(gill,x,y-.1,z,[[.34*s,0],[.3*s,.25*s],[.2*s,.8*s],[.19*s,1.5*s]],16);turn(gill,x,y,z,[[.2*s,1.05*s],[.4*s,.92*s],[.36*s,.9*s]],16)
   turn(cap,x,y+1.3*s,z,[[.94*s,.02*s],[.99*s,.09*s],[.9*s,.32*s],[.66*s,.56*s],[.34*s,.7*s],[0,.75*s]],26);turn(gill,x,y+1.3*s,z,[[.94*s,.02*s],[.5*s,.14*s],[.18*s,.2*s]],26)
   for(let k=0;k<13;k++){const u=.25+.62*sqrt(k/13),b=k*2.4+i,h=.76*(1-u**2.4);add(new T.DodecahedronGeometry((.05+rand()*.06)*s).scale(1,.5,1),gill,x+cos(b)*u*s,y+(1.3+h)*s,z+sin(b)*u*s,rand(),rand(),0)}
 }
 const pumpkin=grain(mat(0xffffff,{vertexColors:true,roughness:.58}),{scale:1.6,tone:.22,bump:.014,gloss:.3}),rind=new T.Color(0xdc6f14),groove=new T.Color(0x7d2f06),pale=new T.Color(0xd99a3e),ink=new T.Color()
 for(const [x,z,r] of [[-93.5,60,3],[-94,53,2.3],[-93,48,2.7],[94,70,3.1],[94.5,77,2.2]]){
   const g=new T.SphereGeometry(1,110,40),p=g.attributes.position,rgb=[],ribs=11+floor(rand()*4),lean=rand()*7
   for(let i=0;i<p.count;i++){
     const v=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),out=hypot(p.getX(i),p.getZ(i)),rib=abs(cos(a*ribs/2+.25*sin(a*3))),dip=1-.17*(1-rib)**2.2,w=r*out*dip*(1+.05*sin(a*2+lean))
     p.setXYZ(i,cos(a)*w,r*(.76*Math.sign(v)*abs(v)**.86-(out<.5?Math.sign(v)*.22*(1-out/.5)**2:0))*(.9+.1*rib),sin(a)*w)
     ink.copy(groove).lerp(rind,min(1,rib*1.5));if(v<-.45&&sin(a+lean)>.2)ink.lerp(pale,.5*(-.45-v)*2);ink.multiplyScalar(.9+.14*sin(a*31+v*9)*sin(v*17)).toArray(rgb,i*3)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();const y=relief(x,z);add(g,pumpkin,x,y+r*.68,z)
   const path=new T.CatmullRomCurve3([[0,r*1.12,0],[.05*r,r*1.38,0],[.2*r,r*1.62,.08*r],[.42*r,r*1.72,.16*r]].map(q=>new T.Vector3(...q))),h=new T.TubeGeometry(path,14,1,30),q=h.attributes.position
   for(let i=0;i<q.count;i++){const k=floor(i/31)/14,c=path.getPointAt(k),w=r*(.2-.11*Math.min(1,k*1.6)+.03*(k>.9?1:0))*(1+.2*cos(i%31/30*2*PI*5));q.setXYZ(i,c.x+(q.getX(i)-c.x)*w,c.y+(q.getY(i)-c.y)*w,c.z+(q.getZ(i)-c.z)*w)}
   h.computeVertexNormals();add(h,vine,x,y,z);cylinder(handle,x+.42*r,y+r*1.72,z+.16*r,r*.1,.06,10)
 }

 // ---- Pots, lamps, gnomes ------------------------------------------------------------------------
 const potting=soiled
 const lime=grain(mat(0xc9a98c,{roughness:1}),{scale:1.2,tone:.5,bump:.02}),geranium=cutout(roundLeaf),blooms=[0xc4161c,0xf0a51e].map(c=>cutout(bloomMap,c))
 function pot(m,x,y,z,r,h){
   turn(m,x,y,z,[[0,0],[r*.66,0],[r*.7,h*.02],[r*.91,h*.72],[r*.92,h*.755],[r*.99,h*.76],[r*1.015,h*.785],[r*1.02,h*.97],[r*.99,h],[r*.9,h],[r*.87,h*.975],[r*.83,h*.8]],56)
   turn(lime,x,y,z,[[r*.712,h*.035],[r*.755,h*.16],[r*.76,h*.158],[r*.716,h*.032]],56);turn(clay,x,y,z,[[0,-.02],[r*.98,-.02],[r*1.08,h*.09],[r*1.02,h*.09],[r*.94,h*.03],[r*.7,h*.03]],56)
   const g=new T.CircleGeometry(r*.85,22,0,7).rotateX(-PI/2);add(g,potting,x,y+h*.86,z);for(let i=0;i<40;i++){const a=rand()*7,d=sqrt(rand())*r*.8;add(new T.DodecahedronGeometry(.07+rand()*.13),i%6?potting:gill,x+cos(a)*d,y+h*.87,z+sin(a)*d,rand()*3,rand()*3,0)}
 }
 planters.forEach(([x,z,r],i)=>{
   const y=relief(x,z),h=r*2
   pot(clay,x,y,z,r,h)
   // A dome of scalloped leaves with flower heads standing above it.
   const top=y+h*.86
   for(let k=0;k<92;k++){
     const v=(k+.5)/92,a=k*2.4+rand()*.3,reach=r*(.25+1.12*sqrt(v)),X=x+cos(a)*reach,Z=z+sin(a)*reach,Y=top+r*(1.18*(1-v*v)+.12)+rand()*.3,size=r*(.5+rand()*.26)
     add(card(size,size,.35,2).translate(0,-size/2,0).rotateX(-PI/2+.25+v*.75+(rand()-.5)*.5),geranium,X,Y,Z,0,PI/2-a+(rand()-.5)*.8)
     if(k%2)rod(stem,[x+cos(a)*reach*.25,top,z+sin(a)*reach*.25],[X,Y-.05,Z],.05,.035,5)
   }
   for(let k=0;k<11;k++){
     const a=k*2.4+.6,d=r*1.02*sqrt((k+.4)/11),X=x+cos(a)*d*1.1,Z=z+sin(a)*d*1.1,Y=top+r*(2.05-.6*(d/r)**2)+rand()*.5
     rod(stem,[x+cos(a)*d*.4,top,z+sin(a)*d*.4],[X,Y,Z],.06,.045,6)
     for(let j=0;j<17;j++){const u=1-1.35*j/17,b=j*2.4,o=sqrt(1-u*u),n=[cos(b)*o,u,sin(b)*o],R=.2*r;add(new T.PlaneGeometry(.27*r,.27*r).rotateX(-PI/2).applyQuaternion(spin.setFromUnitVectors(up,A.set(...n))),blooms[i%2],X+n[0]*R,Y+n[1]*R,Z+n[2]*R)}
   }
 })
 const glow=mat(0xfff2c4,{emissive:0xffcf70,emissiveIntensity:.8,roughness:.3})
 for(const [x,z] of lights){
   const y=relief(x,z)
   cylinder(dark,x,y+1.5,z,.12,3.2,14);cylinder(dark,x,y+.06,z,.3,.12,16,.14)
   turn(dark,x,y,z,[[0,3.02],[.36,3.02],[.44,3.08],[.44,3.16],[.4,3.18]],28);turn(glow,x,y,z,[[.35,3.18],[.35,4.02]],28);for(let i=0;i<8;i++)rod(dark,[x+.41*cos(i*PI/4),y+3.14,z+.41*sin(i*PI/4)],[x+.41*cos(i*PI/4),y+4.06,z+.41*sin(i*PI/4)],.022,.022,5)
   turn(dark,x,y,z,[[.4,4.02],[.74,4.02],[.76,4.07],[.5,4.24],[.47,4.34],[0,4.34]],28);box(pane,x,y+4.35,z,.56,.03,.56);for(const u of [-.09,.09])box(steel,x+u,y+4.366,z,.015,.012,.56)
 }
 // Painted plaster, weathered.
 const plaster=grain(mat(0xffffff,{vertexColors:true,roughness:.62}),{scale:3.4,tone:.16,bump:.014,gloss:.3}),figure=gnomeShape(0x24508c),other=recoat(figure,0x24508c,0x3a6b33)
 for(const [x,z,s] of gnomes){
   const y=relief(x,z)-.05,a=x||z+76?Math.atan2(-x,-z)+(hypot(x,z)>90?0:PI):0
   add((s<1||x<0?figure:other).clone().scale(s,s,s),plaster,x,y,z,0,a)
 }
 // The king of the hill waves the flag you are climbing for.
 {const [x,z]=gnomes[0],y=relief(x,z);rod(white,[x+1.3,y,z],[x+1.3,y+7.5,z],.08);const g=new T.PlaneGeometry(2.6,1.5,8,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.2*sin(p.getX(i)*2.4));g.computeVertexNormals();const cloth=orange.clone();cloth.side=T.DoubleSide;add(g,cloth,x+2.65,y+6.6,z)}

 // ---- Patio furniture --------------------------------------------------------------------------------
 const teak=wooden(0x3f6a62,.7)
 // Back slats with a rounded top.
 const slat=(()=>{const s=new T.Shape();s.moveTo(-.72,-6.5);s.lineTo(.72,-6.5);s.lineTo(.72,5.8);s.absarc(0,5.8,.72,0,PI);s.closePath();return new T.ExtrudeGeometry(s,{depth:.36,bevelEnabled:true,bevelSize:.05,bevelThickness:.06,bevelSegments:2,curveSegments:10}).translate(0,0,-.18)})()
 saw(slat,1.5,13,.4)
 for(const [x,z,a] of chairs){
   const at=turned(x,z,a+PI)
   for(const u of [-4.6,4.6])for(const v of [-4.2,4.2]){const [X,Z]=at(u,v);box(teak,X,4.7,Z,1.1,9.4,.7,.06,0,a)}
   for(let i=0;i<6;i++){const [X,Z]=at(0,4-i*1.75);box(teak,X,5.6-i*.42,Z,9.4,.5,1.55,.06,0,a)}
   for(let i=0;i<6;i++){const [X,Z]=at(-4+i*1.6,-5.6);add(slat.clone().translate(0,-abs(i-2.5)*.55,0),teak,X,10.6,Z,-.3,a+PI);for(const v of [-3.6,3.4])add(new T.CylinderGeometry(.13,.13,.05,10).rotateX(PI/2).translate(0,v,.27).rotateX(-.3).rotateY(a+PI),screw,X,10.6,Z)}
   for(const u of [-5.4,5.4]){const [X,Z]=at(u,0);box(teak,X,9.6,Z,2.2,.6,11,.1,0,a)}
 }
 {
   const {x,z,w,d,h}=table,wood=looks.slat[1]
   for(const i of [-1,1])for(const j of [-1,1])box(wood,x+i*(w/2-1),h/2,z+j*(d/2-1),.95,h,.95,.06)
   for(let i=0;i<5;i++)box(wood,x,h+.3,z-d/2+.9+i*1.8,w,.6,1.66,.06)
   box(red,x-3,h+1.9,z,6,2.6,3.4,.2);box(steel,x-3,h+3.5,z,3,.4,.5,.15);cylinder(white,x+4,h+2.2,z+1,.9,3.2)
   rod(steel,[x,0,z+d/2+2],[x,34,z+d/2+2],.4)
   const brolly=mat(0xffffff,{side:T.DoubleSide,roughness:.8,map:paint(512,32,(c,W,H)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?'#fff4df':'#e4502f';c.fillRect(i*W/8,0,W/8,H)}})})
   add(new T.ConeGeometry(17,7,8,1,true),brolly,x,33,z+2)
 }
 {
   const {x,z,h}=grill,enamel=mat(0x17191c,{roughness:.16,metalness:.3})
   for(let i=0;i<3;i++){const a=i*2.094;rod(steel,[x+3.4*sin(a),i?1:.1,z+3.4*cos(a)],[x+2.6*sin(a),10,z+2.6*cos(a)],.24,.24,16);i?(add(new T.CylinderGeometry(1,1,.42,28),dark,x+3.5*sin(a),1,z+3.4*cos(a),0,0,PI/2),cylinder(steel,x+3.5*sin(a),1,z+3.4*cos(a),.3,.5)):cylinder(dark,x,.18,z+3.4,.36,.36,16)}
   // Wire shelf, ash pan, kettle and lid.
   for(let i=-4;i<=4;i++){const w=sqrt(2.75**2-(i*.62)**2);rod(steel,[x+i*.62,4.4,z-w],[x+i*.62,4.4,z+w],.06,.06,6)}add(new T.TorusGeometry(2.8,.1,8,40),steel,x,4.4,z,PI/2)
   turn(steel,x,0,z,[[.3,8.9],[.3,8.2],[2.1,7.6],[2.2,7.75],[.5,8.4]],32)
   const curve=(R,H,y,s)=>Array.from({length:15},(_,i)=>{const t=i/14*PI/2;return [R*cos(t),y+s*H*sin(t)]})
   turn(enamel,x,0,z,curve(5.6,4.8,13.4,-1).reverse(),56);turn(enamel,x,0,z,[[5.62,13.4],[5.8,13.42],[5.8,13.62],[5.68,13.68]],56);turn(enamel,x,0,z,[...curve(5.68,4.5,13.68,1)],56)
   turn(steel,x,0,z,[[5.81,13.44],[5.84,13.46],[5.84,13.58],[5.81,13.6]],56)
   {const n=new T.Vector3(.55,.78,.3).normalize(),v=[x+3.05,13.68+3.7,z+1.65];add(new T.CylinderGeometry(1.05,1.05,.12,28).applyQuaternion(spin.setFromUnitVectors(up,n)),steel,...v);for(let i=0;i<4;i++){const q=new T.CylinderGeometry(.2,.2,.05,12).translate(.58*cos(i*PI/2),.075,.58*sin(i*PI/2)).applyQuaternion(spin);add(q,dark,...v)}add(new T.BoxGeometry(.2,.4,.5).translate(0,.25,0).applyQuaternion(spin),steel,...v)}
   for(const s of [-1,1]){rod(steel,[x+s*1.25,h-1.3,z],[x+s*1.25,h-.1,z],.13);rod(steel,[x+s*5.6,12.8,z-1],[x+s*6.7,12.8,z-1],.12);rod(steel,[x+s*5.6,12.8,z+1],[x+s*6.7,12.8,z+1],.12);rod(handle,[x+s*6.7,12.8,z-1.4],[x+s*6.7,12.8,z+1.4],.3)}
   rod(handle,[x-1.7,h-.05,z],[x+1.7,h-.05,z],.34,.34,18)
 }
 {
   const {x,z,w,d,h}=cooler
   box(red,x,h*.42,z,w,h*.72,d,.22);box(white,x,h*.05,z,w-.3,h*.1,d-.3,.12);box(white,x,h*.81,z,w+.12,h*.07,d+.12,.1);box(white,x,h*.9,z,w+.26,h*.1,d+.26,.16);box(red,x,h*.955,z,w-1.1,h*.03,d-1.1,.1)
   for(const s of [-1,1]){for(const v of [-3.4,3.4])box(red,x+s*(w/2+.05),h*.4,z+v,.22,h*.6,.7,.08);box(white,x,h*.62,z+s*(d/2+.14),3.2,.5,.42,.12);for(const u of [-1.45,1.45])box(white,x+u,h*.68,z+s*(d/2+.08),.5,1.3,.3,.08)}
   for(const v of [-2.6,2.6])box(steel,x-w/2-.16,h*.84,z+v,.16,1.1,1.3,.04);box(steel,x+w/2+.2,h*.82,z,.16,1.5,1.1,.05)
   const badge=mat(0xffffff,{roughness:.4,map:paint(512,192,(c,W,H)=>{c.fillStyle='#f2efe6';c.fillRect(0,0,W,H);c.fillStyle='#14406e';c.fillRect(10,10,W-20,H-20);c.fillStyle='#fff';c.textAlign='center';c.font='italic 900 92px Georgia';c.fillText('Polar King',W/2,112,450);c.font='800 26px sans-serif';c.fillText('48 QUART · KEEPS ICE 5 DAYS',W/2,154,440)})})
   add(new T.PlaneGeometry(4.8,1.8),badge,x+w/2+.03,h*.42,z,0,PI/2);cylinder(white,x+w/2-.7,h*.1,z+d/2,.35,.3)
 }

 // ---- Tools -------------------------------------------------------------------------------------------------
 {
   // Wheelbarrow tipped back after building the hill.
   const {x,z,a}=barrow,at=turned(x,z,a),y=relief(x,z),P=(u,h,v)=>{const [X,Z]=at(u,v);return [X,y+h,Z]}
   const paintwork=grain(mat(0x24573a,{roughness:.42,metalness:.25}),{scale:1.1,tone:.34,bump:.012,gloss:.5})
   // Pressed steel tray: rounded, flared, with a rolled lip and a real inside.
   const N=48,rows=[[2.2,0,2.9,0],[3.1,.08,4.2,0],[3.45,.5,4.7,0],[5.4,4.9,7,-.3],[5.62,5,7.2,-.3],[5.7,5.16,7.3,-.3],[5.58,5.3,7.18,-.3],[5.36,5.2,6.95,-.3],[3.35,.62,4.6,0],[2.9,.2,4,0],[0,.18,0,0]],xyz=[],ix=[]
   for(const [w,y,d,o] of rows)for(let i=0;i<N;i++){const t=i/N*2*PI,k=(Math.abs(cos(t))**5+Math.abs(sin(t))**5)**-.2;xyz.push(w*cos(t)*k,y,d*sin(t)*k+o)}
   for(let j=0;j+1<rows.length;j++)for(let i=0;i<N;i++){const p=j*N+i,q=j*N+(i+1)%N;ix.push(p,p+N,q,q,p+N,q+N)}
   const tray=new T.BufferGeometry();tray.setAttribute('position',new T.Float32BufferAttribute(xyz,3));tray.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));tray.setIndex(ix);tray.computeVertexNormals()
   const [X,Z]=at(0,-1);add(tray,paintwork,X,y+5.5,Z,0,a)
   {const g=new T.SphereGeometry(1,46,20,0,2*PI,0,PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getZ(i),n=.16*sin(u*9+v*4)*sin(v*11)+.1*sin(u*23+v*17);p.setXYZ(i,u*5,p.getY(i)*2.3*(1+n)+n*.5,v*6.5)}g.computeVertexNormals();add(g,soiled,X,y+9.6,Z,0,a);for(let i=0;i<60;i++){const b=rand()*7,d=sqrt(rand()),[u,v]=at(cos(b)*d*4.4,-1+sin(b)*d*5.6);add(new T.DodecahedronGeometry(.12+rand()*.28),soiled,u,y+9.7+2.2*sqrt(1-d*d),v,rand()*3,rand()*3)}}
   const [wx,wz]=at(0,-9.5),tread=g=>add(g,rubber,wx,y+3.4,wz,0,a+PI/2)
   tread(new T.TorusGeometry(2.8,.86,18,56).scale(1,1,1.05));for(let i=0;i<34;i++)for(const s of [-1,1])tread(new T.BoxGeometry(.24,.2,.8).rotateY(s*.45).translate(0,3.62,s*.4).rotateZ(i*2*PI/34+(s>0?.09:0)))
   const hub=(profile,m)=>add(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),36).rotateZ(PI/2),m,wx,y+3.4,wz,0,a)
   hub([[2.2,-.62],[2.05,-.5],[1.95,-.2],[.9,-.12],[.5,-.5],[.24,-.52],[.24,.52],[.5,.5],[.9,.12],[1.95,.2],[2.05,.5],[2.2,.62]],yellow);add(new T.CylinderGeometry(.17,.17,3.4,14).rotateZ(PI/2),steel,wx,y+3.4,wz,0,a)
   for(const s of [-1,1]){
     tube(dark,[P(s*1.55,3.4,-9.5),P(s*1.9,4.2,-6.5),P(s*3.1,5.3,0),P(s*4,6.2,6),P(s*4.6,8.4,11)],.3,36,12);rod(rubber,P(s*4.55,8.2,10.6),P(s*4.8,9.3,14.2),.42,.42,18)
     tube(dark,[P(s*2.8,5.2,.5),P(s*3.1,2.4,2.4),P(s*3.1,.2,4),P(s*3.1,.12,5.4),P(s*3.4,2.6,5.8),P(s*3.9,6.1,6)],.24,36,10)
     for(const v of [-3.4,3]){const [u,w]=at(s*2.2,v);cylinder(steel,u,y+5.75,w,.24,.12,6)}
   }
 }
 {
   // The shovel that dug it all.
   const worn=grain(mat(0x8b8d8c,{metalness:.7,roughness:.46,side:T.DoubleSide}),{scale:1.4,tone:.5,bump:.02,gloss:.6})
   const {x,z}=spade,y=relief(x,z)
   rod(handle,[x,y-1,z],[x-2.2,y+21,z-1.4],.55);rod(red,[x-2.2,y+21,z-1.4],[x-2.4,y+23,z-1.5],.6);rod(red,[x-4,y+23,z-1.7],[x-.8,y+23,z-1.2],.5)
   const g=new T.PlaneGeometry(5.6,8.4,20,24),p=g.attributes.position
   for(let i=0;i<p.count;i++){const v=p.getY(i)/8.4+.5,w=(v>.86?1-.12*((v-.86)/.14)**2:v<.4?sqrt(1-((.4-v)/.4)**2*.97):1),u=p.getX(i)*w;p.setXYZ(i,u,p.getY(i),-.09*u*u+.9*Math.exp(-((u/.5)**2))*max(0,v-.55)*1.6-(v-.5)*.6)}
   g.computeVertexNormals();add(g,worn,x+.15,y+2,z+.2,.06,.3,-.1);rod(worn,[x+.05,y+3.4,z],[x-.55,y+8.6,z-.35],.62,.6,18);for(const s of [-1,1])box(worn,x-.2+s*1.7,y+6.1,z+.05,1.7,.16,.5,.05,0,.3,-.1)
 }
 {
   const {x,z,r,h}=can,y=relief(x,z)
   const R=r*.92,hoop=v=>[[R,v-.14],[R+.13,v-.06],[R+.13,v+.06],[R,v+.14]]
   turn(galvanised,x,y,z,[[0,.2],[R-.1,.2],[R-.1,0],[R+.08,0],[R+.08,.24],[R,.3],...hoop(h*.2),...hoop(h*.72),[R,h*.9],[R+.12,h*.92],[R+.12,h*.97],[R-.04,h*.98],[R-.1,h*.9],[R-.12,h*.4],[0,h*.4]],64)
   // Half cover, spout with its brace, and a perforated rose.
   add(new T.CircleGeometry(R,30,-PI/2,PI).rotateX(-PI/2),galvanised,x,y+h*.93,z)
   const from=[x+R*.94,y+1.5,z],to=[x+r*2.5,y+h*1.08,z];rod(galvanised,from,to,.74,.36,24);rod(galvanised,from,[from[0]+.3,from[1]+.4,z],.98,.8,24);rod(galvanised,[x+R,y+h*.9,z],[x+r*1.95,y+h*.76,z],.12,.12,10)
   const n=new T.Vector3(to[0]-from[0],to[1]-from[1],0).normalize(),face=mat(0xffffff,{metalness:.5,roughness:.45,map:paint(128,128,c=>{c.fillStyle='#a8adae';c.fillRect(0,0,128,128);c.fillStyle='#15181a';for(let i=0;i<70;i++){c.beginPath();c.arc(64+cos(i*2.4)*sqrt(i)*6.6,64+sin(i*2.4)*sqrt(i)*6.6,2.6,0,7);c.fill()}})})
   const tip=q=>[to[0]+n.x*q,to[1]+n.y*q,z];rod(galvanised,tip(-.1),tip(1.1),.42,1.25,30);rod(galvanised,tip(1.1),tip(1.3),1.3,1.3,30);add(new T.CircleGeometry(1.24,30).applyQuaternion(spin.setFromUnitVectors(new T.Vector3(0,0,1),n)),face,...tip(1.31))
   for(const s of [-.32,.32])tube(galvanised,[[x-R,y+1.4,z+s],[x-r*1.75,y+h*.45,z+s],[x-r*1.7,y+h*.95,z+s],[x-R*.9,y+h*1.36,z+s],[x,y+h*1.44,z+s],[x+R*.55,y+h*1.2,z+s],[x+R*.8,y+h*.96,z+s]],.17,48,10);for(const [u,v] of [[-r*1.74,h*.7],[0,h*1.44],[-r*1.3,h*1.2]])rod(galvanised,[x+u,y+v,z-.34],[x+u,y+v,z+.34],.2,.2,10)
 }
 {
   const {x,z}=feeder,y=relief(x,z)
   const seed=mat(0xffffff,{roughness:.95,map:paint(256,256,c=>{c.fillStyle='#6b5434';c.fillRect(0,0,256,256);for(let i=0;i<2600;i++){c.save();c.translate(rand()*256,rand()*256);c.rotate(rand()*7);c.fillStyle=['#2b2622','#d9c08a','#a07b45','#e9ddbd','#54402a'][i%5];c.beginPath();c.ellipse(0,0,5,2.4,0,0,7);c.fill();c.restore()}})}),acrylic=mat(0xdff0f2,{roughness:.05,transparent:true,opacity:.24,depthWrite:false})
   rod(dark,[x,y,z],[x,y+30,z],.4,.4,16);turn(dark,x,y,z,[[1.5,0],[1.2,.3],[.5,.5]],20);cylinder(dark,x,y+29.6,z,.8,.5)
   turn(galvanised,x,y,z,[[.6,29.9],[3.9,29.9],[4.1,30.5],[3.95,30.5],[3.8,30.1],[2.3,30.1]],44);cylinder(seed,x,y+32.4,z,2,4.6,32);add(new T.CylinderGeometry(2.2,2.2,6.2,36,1,true),acrylic,x,y+33.2,z)
   turn(galvanised,x,y,z,[[4.7,36],[4.6,36.15],[1,38.5],[.7,38.7],[.7,39],[0,39.05]],44);add(new T.TorusGeometry(.6,.09,8,24),steel,x,y+39.6,z)
   for(let i=0;i<4;i++){const a=i*PI/2+.4,c=cos(a),s=sin(a);rod(handle,[x+c*2,y+31.4,z+s*2],[x+c*4,y+31.4,z+s*4],.15);add(new T.TorusGeometry(.44,.12,8,20),dark,x+c*2.2,y+32.3,z+s*2.2,0,PI/2-a)}
 }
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
 // Lawn sprinkler.
 {const {x,z}=sprinkler,y=relief(x,z);cylinder(yellow,x,y+.35,z,.85,.5,24,.6);cylinder(dark,x,y+.8,z,.22,.6,12)}
 const DROPS=260,wetness=new Float32Array(DROPS*3),mist=new T.BufferAttribute(wetness,3),jet=new T.BufferGeometry();jet.setAttribute('position',mist)
 const arm=new T.Mesh(new T.BoxGeometry(2,.16,.2),yellow),rain=new T.Points(jet,new T.PointsMaterial({color:0xe8f6ff,size:.09,transparent:true,opacity:.75,depthWrite:false}))
 const sy=relief(sprinkler.x,sprinkler.z)+1.15;arm.position.set(sprinkler.x,sy,sprinkler.z);rain.frustumCulled=false;scene.add(arm,rain)

 // ---- Butterflies ----------------------------------------------------------------------------------------------
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.1,.75,0,-.65,.85,0,.05, 0,0,-.1,.85,0,.05,.5,0,.6, 0,0,-.1,.5,0,.6,0,0,.35],3));wing.computeVertexNormals()
 const flies=[[-24,2,0xffa632],[27,-24,0xffffff],[-40,52,0x6fb7ff],[84,30,0xffe05a],[-80,-30,0xffa632]].map(([x,z,c],i)=>{
   const group=new T.Group(),m=mat(c,{side:T.DoubleSide,roughness:.7}),pair=[1,-1].map(s=>{const w=new T.Mesh(wing,m);w.scale.x=s;group.add(w);return w})
   scene.add(group);return {group,pair,x,z,i}
 })

 // ---- Loose objects ------------------------------------------------------------------------------------------------
 const pine=looks.board[1]
 const models={...finds({T,add,box,cylinder,ball,tube,rod,turn,mat,grain,paint,bumps,rand,looks,rubber,screw,steel,galvanised,clay,bark,RoundedBoxGeometry}),
   sign({heading,caption}){
     const face=paint(768,384,(c,w,h)=>{
       c.fillStyle='#c99a63';c.fillRect(0,0,w,h)
       for(let i=0;i<900;i++){c.fillStyle=i%2?'#7a4f2830':'#f2cf9a30';c.fillRect(0,rand()*h,w,1+rand()*2)}
       c.textAlign='center';c.fillStyle='#fff8e6';c.font='800 118px B, sans-serif';c.fillText(heading,384,190,690)
       c.fillStyle='#8f2413';c.font='700 64px sans-serif';c.fillText(caption,384,296,640)
     })
     const m=mat(0xffffff,{map:face,emissive:0xffffff,emissiveMap:face,emissiveIntensity:.22})
     // Lettered on both sides, so the posts stop under the board.
     box(pine,0,2.5,0,4.2,2.1,.14,.03);add(new T.PlaneGeometry(4.16,2.06),m,0,2.5,.08);add(new T.PlaneGeometry(4.16,2.06),m,0,2.5,-.08,0,PI)
     for(const s of [-1,1]){box(pine,s*1.5,.73,0,.2,1.46,.12,.02);box(pine,s*1.5,.05,0,.4,.1,1.4,.02)}
   }
 }
 const props=drawDebris(scene,specs,spec=>piece(()=>models[spec.kind](spec)))
 return {props,update(dt,time,x,z){
   crown.count=Math.floor(leafage.length*min(1,.3+density.value*.7))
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
   for(const {group,pair,x:X,z:Z,i} of flies){
     const t=time*.5+i*9,px=X+7*sin(t)+2*sin(t*2.7),pz=Z+6*cos(t*.8)
     group.rotation.y=Math.atan2(group.position.x-px,group.position.z-pz)
     group.position.set(px,relief(px,pz)+2.6+1.1*sin(t*3.1),pz)
     const flap=.9*sin(time*17+i);pair[0].rotation.z=.25+flap;pair[1].rotation.z=-.25-flap
   }
 }}
}
