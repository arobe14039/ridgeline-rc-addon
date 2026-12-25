// What stands about in the Backyard: fence, house, tools, toys and the loose
// things trucks can push. Positions and sizes come from yard.js.
import {density} from './weather.js'
import {fence,trees,planters,lights,gnomes,chairs,table,grill,barrow,spade,can,feeder,cooler,steps,hoops,hoopHalf,bannerPosts,sprinkler,
 relief,soil,stackAt,hill,patio,pool} from './yard.js'
import {drawDebris} from './debris.js'
const {sin,cos,PI,abs,max,min,hypot,sqrt,floor}=Math
export function plant({T,scene,put,add,box,cylinder,ball,tube,mat,grain,paint,rand,piece,oak,looks,rubber,screw,hose,RoundedBoxGeometry,mergeGeometries,clock,specs}){
 const white=mat(0xf4f1e8,{roughness:.5}),dark=mat(0x24272b,{roughness:.6}),red=mat(0xd8382a,{roughness:.42}),blue=mat(0x2473c4,{roughness:.42}),yellow=mat(0xffc02a,{roughness:.45})
 const green=mat(0x3f8f45,{roughness:.55}),orange=mat(0xff6a1a,{roughness:.5}),steel=mat(0xaeb4b8,{metalness:.85,roughness:.34}),galvanised=grain(mat(0xa7b0b3,{metalness:.7,roughness:.5}),{scale:.8,tone:.24,bump:.006})
 const clay=grain(mat(0xb9643c,{roughness:.92}),{scale:1.4,tone:.24,bump:.02}),leaf=mat(0x4f7f34,{roughness:.7,side:T.DoubleSide}),leafy=mat(0x3c6b2a,{roughness:.8}),stem=mat(0x5d7a35)
 const handle=mat(0xc89a5e,{map:oak,roughness:.6}),skin=mat(0xf0b48e,{roughness:.6}),beard=mat(0xf7f5ef,{roughness:.9})
 // Turn an offset by a heading about (x, z).
 const turned=(x,z,a)=>(u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
 const lathe=(m,x,y,z,profile,sides=40)=>add(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),sides),m,x,y,z)
 // Bar between two points.
 const up=new T.Vector3(0,1,0),A=new T.Vector3(),B=new T.Vector3(),turn=new T.Quaternion(),one=new T.Vector3(1,1,1)
 function rod(m,a,b,r,top=r,sides=12){
   A.set(...a);B.set(...b);const length=A.distanceTo(B)
   turn.setFromUnitVectors(up,B.clone().sub(A).normalize())
   put(new T.CylinderGeometry(top,r,length,sides).applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),turn,one)),m,a[0],a[2])
 }

 // ---- Fence and house -----------------------------------------------------------------------
 const cedar=grain(mat(0xffffff,{map:oak,roughness:.92,emissive:0x2c1a0c}),{scale:1.1,tone:.3,bump:.02}),pickets=[],dummy=new T.Object3D()
 for(let side=0;side<4;side++)for(let u=-104;u<104;u+=3.55){
   if(side===2&&abs(u)<46)continue
   const [x,z]=[[u,-fence-1.6],[fence+1.6,u],[u,fence+1.6],[-fence-1.6,u]][side]
   dummy.position.set(x,20.6+rand()*.5,z);dummy.rotation.set(0,side*PI/2,(rand()-.5)*.012)
   dummy.updateMatrix();pickets.push([dummy.matrix.clone(),new T.Color().setHSL(.075+rand()*.02,.36+rand()*.12,.62+rand()*.16)])
 }
 {
   const g=new RoundedBoxGeometry(3.4,43,.8,1,.12),uv=g.attributes.uv,p=g.attributes.position
   for(let i=0;i<uv.count;i++)uv.setXY(i,p.getY(i)/30,p.getX(i)/9)
   const wall=new T.InstancedMesh(g,cedar,pickets.length)
   pickets.forEach(([m,c],i)=>{wall.setMatrixAt(i,m);wall.setColorAt(i,c)})
   wall.castShadow=wall.receiveShadow=true;scene.add(wall)
   const rail=mat(0xd0a273,{map:oak})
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

 // ---- Trees, beds and flowers ------------------------------------------------------------------
 const bark=grain(mat(0x6b5440,{roughness:1}),{scale:.7,tone:.6,bump:.12})
 for(const {x,z,r} of trees){
   const g=new T.CylinderGeometry(r*.8,r,62,40,30,true),p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const y=p.getY(i)+31,a=Math.atan2(p.getZ(i),p.getX(i)),flare=1+.5*Math.exp(-y/3)*(1+.5*sin(a*5+x))+.045*sin(a*17+sin(y*.3)*2)+.03*sin(a*9+y*.5)
     p.setXYZ(i,p.getX(i)*flare,p.getY(i),p.getZ(i)*flare)
   }
   g.computeVertexNormals();add(g,bark,x,relief(x,z)+30,z)
   for(let i=0;i<5;i++){
     const a=i*1.257+.5,X=x+cos(a)*r*2.6,Z=z+sin(a)*r*2.6
     rod(bark,[x+cos(a)*r*.7,relief(x,z)+1.8,z+sin(a)*r*.7],[X,relief(X,Z)-.5,Z],1.5,.4)
   }
 }
 // Crowns: solid clumps with loose leaves around them.
 const clumps=[],leafage=[],crownLeaf=mat(0xffffff,{roughness:1,envMapIntensity:.35,side:T.DoubleSide}),spot=new T.Vector3()
 for(const {x,z,r} of trees)for(let i=0;i<24;i++){
   const a=i*2.4,d=i?sqrt(i/24)*r*4.6:0,size=r*(1.35+rand()*.6),X=x+cos(a)*d,Y=72+(1-(d/(r*4.6))**2)*17+rand()*5-(i%3)*7,Z=z+sin(a)*d
   if(i<9)rod(bark,[x,50+i%3*4,z],[X,Y,Z],r*.3,r*.1,8)
   dummy.position.set(X,Y,Z);dummy.rotation.set(rand()*3,rand()*3,0);dummy.scale.setScalar(size*.86);dummy.updateMatrix()
   clumps.push(dummy.matrix.clone())
   for(let j=0;j<150;j++){
     const v=1-2*(j+.5)/150,b=j*2.4,h=sqrt(1-v*v),far=size*(.86+rand()*.3)
     spot.set(cos(b)*h,v,sin(b)*h)
     dummy.position.set(X,Y,Z).addScaledVector(spot,far)
     dummy.rotation.set(rand()*7,rand()*7,rand()*7);dummy.scale.setScalar(1.3+rand()*1.2);dummy.updateMatrix()
     leafage.push([dummy.matrix.clone(),new T.Color().setHSL(.25+rand()*.05,.6+rand()*.15,.2+max(0,v+.4)*.1+rand()*.07)])
   }
 }
 dummy.scale.setScalar(1);dummy.rotation.set(0,0,0)
 const heart=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),mat(0x274715,{roughness:1,envMapIntensity:.3}),clumps.length)
 clumps.forEach((m,i)=>heart.setMatrixAt(i,m));scene.add(heart)
 for(let i=leafage.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[leafage[i],leafage[j]]=[leafage[j],leafage[i]]}
 const crown=new T.InstancedMesh(new T.CircleGeometry(1,5).scale(.62,1,1),crownLeaf,leafage.length)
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
 const flower=mergeGeometries([...Array.from({length:9},(_,i)=>new T.SphereGeometry(.5,7,5).scale(1,.22,.45).translate(.62,0,0).rotateZ(.25).rotateY(i*2*PI/9)),new T.SphereGeometry(.4,8,6).scale(1,.6,1)].map(g=>g.toNonIndexed()))
 const stalk=mergeGeometries([new T.CylinderGeometry(.05,.07,1,5).translate(0,.5,0),new T.SphereGeometry(.5,6,4).scale(1,.06,.3).translate(.5,.3,0),new T.SphereGeometry(.5,6,4).scale(1,.06,.3).translate(-.5,.45,0)].map(g=>g.toNonIndexed()))
 function crowd(g,m,list){const o=new T.InstancedMesh(g,m,list.length);list.forEach((v,i)=>o.setMatrixAt(i,v));o.castShadow=o.receiveShadow=true;scene.add(o)}
 heads.forEach((list,i)=>list.length&&crowd(flower,mat(petals[i],{roughness:.6}),list));crowd(stalk,stem,stalks)
 // Toadstools under the trees, pumpkins along the west bed.
 const cap=mat(0xc9372c,{roughness:.35})
 for(let i=0;i<12;i++){
   const t=trees[i%2],a=rand()*7,d=t.r*2.4+rand()*4,x=t.x+cos(a)*d,z=t.z+sin(a)*d
   if(max(abs(x),abs(z))>98)continue
   const y=relief(x,z),s=.5+rand()*.6
   cylinder(beard,x,y+.7*s,z,.28*s,1.5*s,12,.2*s);add(new T.SphereGeometry(s,18,8,0,7,0,PI/2).scale(1,.75,1),cap,x,y+1.35*s,z)
 }
 const pumpkin=grain(mat(0xe8761c,{roughness:.5}),{scale:.8,tone:.18,bump:.01})
 for(const [x,z,r] of [[-93.5,60,3],[-94,53,2.3],[-93,48,2.7],[94,70,3.1],[94.5,77,2.2]]){
   for(let i=0;i<10;i++)ball(pumpkin,x+cos(i*PI/5)*r*.45,relief(x,z)+r*.62,z+sin(i*PI/5)*r*.45,r*.55,1,1.15,1)
   rod(stem,[x,relief(x,z)+r*1.1,z],[x+.5,relief(x,z)+r*1.6,z+.2],.3,.18)
 }

 // ---- Pots, lamps, gnomes ------------------------------------------------------------------------
 const potting=mat(0x3a2718,{roughness:1})
 function pot(m,x,y,z,r,h){lathe(m,x,y,z,[[0,0],[r*.68,0],[r*.94,h*.76],[r,h*.76],[r,h],[r*.86,h],[r*.82,h*.8],[0,h*.8]]);cylinder(potting,x,y+h*.83,z,r*.84,.1)}
 planters.forEach(([x,z,r],i)=>{
   const y=relief(x,z),h=r*2
   pot(clay,x,y,z,r,h)
   for(let k=0;k<26;k++){
     const a=k*2.4,d=sqrt(k/26)*r*.8,tall=r*(1+rand()*1.3)
     rod(stem,[x+cos(a)*d*.6,y+h*.8,z+sin(a)*d*.6],[x+cos(a)*d*1.5,y+h+tall,z+sin(a)*d*1.5],.07,.04,5)
     const bloom=k%3===0
     if(bloom)for(let j=0;j<6;j++)ball(i%2?red:yellow,x+cos(a)*d*1.5+cos(j*1.05)*.3,y+h+tall+(j%2)*.14,z+sin(a)*d*1.5+sin(j*1.05)*.3,.27,1,.8,1,6)
     for(let j=0;j<(bloom?1:3);j++){
       const b=a+j*2.1+rand(),up=bloom?.35:.45+j*.24
       ball(leafy,x+cos(a)*d*(.6+.9*up)+cos(b)*.35,y+h*.9+tall*up,z+sin(a)*d*(.6+.9*up)+sin(b)*.35,.5,1,.22,.8,6)
     }
   }
 })
 const glow=mat(0xfff2c4,{emissive:0xffcf70,emissiveIntensity:1.3})
 for(const [x,z] of lights){
   const y=relief(x,z)
   cylinder(dark,x,y+1.5,z,.13,3.2,10);cylinder(glow,x,y+3.55,z,.42,1.1,16);cylinder(dark,x,y+4.2,z,.72,.28,20,.5);cylinder(blue,x,y+4.36,z,.38,.06,4)
 }
 for(const [x,z,s] of gnomes){
   const y=relief(x,z)-.05,a=Math.atan2(-x,-z)+(hypot(x,z)>90?0:PI),at=turned(x,z,x||z+76?a:0),coatOf=s<1?blue:x>0?green:blue
   for(const k of [-1,1]){const [u,v]=at(k*.52*s,.35*s);ball(dark,u,y+.35*s,v,.5*s,1,.75,1.4)}
   lathe(coatOf,x,y+.5*s,z,[[0,0],[1.15*s,0],[1.3*s,.7*s],[1.05*s,2*s],[.6*s,2.9*s],[0,3*s]])
   add(new T.TorusGeometry(1.24*s,.13*s,8,30),dark,x,y+1.35*s,z,PI/2)
   ball(skin,x,y+3.8*s,z,.86*s)
   {const [u,v]=at(0,.5*s);ball(beard,u,y+3*s,v,.8*s,1,1.5,.62)}
   {const [u,v]=at(0,.95*s);ball(skin,u,y+3.85*s,v,.24*s)}
   for(const k of [-1,1]){let [u,v]=at(k*.3*s,.76*s);ball(dark,u,y+4.12*s,v,.1*s);[u,v]=at(k*1.15*s,.45*s);ball(coatOf,u,y+2.3*s,v,.42*s,1,1.7,1);[u,v]=at(k*1.12*s,.95*s);ball(skin,u,y+1.75*s,v,.28*s)}
   add(new T.ConeGeometry(.98*s,2.9*s,28),red,x,y+5.65*s,z,-.06)
 }
 // The king of the hill waves the flag you are climbing for.
 {const [x,z]=gnomes[0],y=relief(x,z);rod(white,[x+1.3,y,z],[x+1.3,y+7.5,z],.08);const g=new T.PlaneGeometry(2.6,1.5,8,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.2*sin(p.getX(i)*2.4));g.computeVertexNormals();const cloth=orange.clone();cloth.side=T.DoubleSide;add(g,cloth,x+2.65,y+6.6,z)}

 // ---- Patio furniture --------------------------------------------------------------------------------
 const teak=mat(0x5fa0a8,{map:oak,roughness:.6})
 for(const [x,z,a] of chairs){
   const at=turned(x,z,a+PI)
   for(const u of [-4.6,4.6])for(const v of [-4.2,4.2]){const [X,Z]=at(u,v);box(teak,X,4.7,Z,1.1,9.4,.7,.06,0,a)}
   for(let i=0;i<6;i++){const [X,Z]=at(0,4-i*1.75);box(teak,X,5.6-i*.42,Z,9.4,.5,1.55,.06,0,a)}
   for(let i=0;i<6;i++){const [X,Z]=at(-4+i*1.6,-5.6);box(teak,X,10.6-abs(i-2.5)*.5,Z,1.45,13,.5,.08,-.3,a+PI)}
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
   for(let i=0;i<3;i++)rod(steel,[x+3.4*sin(i*2.094),0,z+3.4*cos(i*2.094)],[x+2.6*sin(i*2.094),10,z+2.6*cos(i*2.094)],.28)
   add(new T.SphereGeometry(5.6,40,20,0,7,PI/2,PI/2).scale(1,.86,1),enamel,x,13.5,z);add(new T.SphereGeometry(5.7,40,20,0,7,0,PI/2).scale(1,.8,1),enamel,x,13.7,z)
   add(new T.TorusGeometry(5.65,.16,8,48),steel,x,13.6,z,PI/2);box(handle,x,h-.2,z,2.6,.5,.7,.2);for(const s of [-1,1])rod(steel,[x+s,h-1.4,z],[x+s,h-.2,z],.12)
 }
 {
   const {x,z,w,d,h}=cooler
   box(red,x,h*.4,z,w,h*.8,d,.4);box(white,x,h*.86,z,w+.3,h*.16,d+.3,.35);box(white,x+w/2+.1,h*.45,z,.2,2.2,5.6,.1);rod(steel,[x,h*.95,z-3],[x,h+1.2,z-3],.16);rod(steel,[x,h+1.2,z-3],[x,h+1.2,z+3],.16);rod(steel,[x,h*.95,z+3],[x,h+1.2,z+3],.16)
 }

 // ---- Tools -------------------------------------------------------------------------------------------------
 {
   // Wheelbarrow tipped back after building the hill.
   const {x,z,a}=barrow,at=turned(x,z,a),y=relief(x,z),P=(u,h,v)=>{const [X,Z]=at(u,v);return [X,y+h,Z]}
   const tray=new T.BoxGeometry(11,5,14,1,1,1),p=tray.attributes.position
   for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setXYZ(i,p.getX(i)*.62,p.getY(i),p.getZ(i)*.66)
   tray.computeVertexNormals();const paintwork=grain(mat(0x2f8a57,{roughness:.45,metalness:.2}),{scale:.9,tone:.2,bump:.006})
   const [X,Z]=at(0,-1);add(tray,paintwork,X,y+8,Z,0,a);{const [u,v]=at(0,-1);add(new T.SphereGeometry(5,24,10,0,7,0,PI/2).scale(1,.42,1.25),potting,u,y+10.4,v)}
   const [wx,wz]=at(0,-9.5);add(new T.TorusGeometry(2.9,1,14,36),rubber,wx,y+3.4,wz,0,a+PI/2);add(new T.CylinderGeometry(2,2,.5,24),yellow,wx,y+3.4,wz,0,a,PI/2)
   for(const s of [-1,1]){rod(handle,P(s*1.4,3.4,-10.5),P(s*4.6,8.6,14),.42);rod(steel,P(s*3,6,3),P(s*3,.1,5),.3)}
 }
 {
   // The shovel that dug it all.
   const {x,z}=spade,y=relief(x,z)
   rod(handle,[x,y-1,z],[x-2.2,y+21,z-1.4],.55);rod(red,[x-2.2,y+21,z-1.4],[x-2.4,y+23,z-1.5],.6);rod(red,[x-4,y+23,z-1.7],[x-.8,y+23,z-1.2],.5)
   const blade=new T.SphereGeometry(3.4,20,12).scale(1,1.5,.16);add(blade,steel,x+.25,y+.6,z+.2,.06,0,-.1)
 }
 {
   const {x,z,r,h}=can,y=relief(x,z)
   lathe(galvanised,x,y,z,[[0,0],[r,0],[r,.3],[r*.9,.5],[r*.9,h*.86],[r,h*.9],[r,h],[r*.5,h],[r*.5,h*.92],[0,h*.92]])
   rod(galvanised,[x+r*.8,y+1.4,z],[x+r*2.4,y+h*1.05,z],.62,.4);rod(galvanised,[x+r*2.35,y+h*1.02,z],[x+r*2.75,y+h*1.2,z],.4,1.15)
   tube(galvanised,[[x-r*.8,y+1.6,z],[x-r*2,y+h*.7,z],[x-r*1.2,y+h*1.35,z],[x,y+h*1.4,z],[x+r*.4,y+h*.98,z]],.26)
 }
 {
   const {x,z}=feeder,y=relief(x,z)
   rod(steel,[x,y,z],[x,y+30,z],.7);cylinder(handle,x,y+30,z,4,.5);cylinder(white,x,y+33,z,2.2,5.6,24);add(new T.ConeGeometry(4.6,3,28),green,x,y+37.2,z)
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
 const coneMat=mat(0xff5a14,{roughness:.55}),pine=looks.board[1],gold=mat(0xd8ac52,{metalness:.8,roughness:.3})
 const drinks=[['#cf2321','CHERRY'],['#f68121','CITRUS'],['#007880','LIME']].map(([color,flavor])=>mat(0xffffff,{metalness:.3,roughness:.3,map:paint(512,256,(c,w,h)=>{
   c.fillStyle=color;c.fillRect(0,0,w,h);c.fillStyle='#fff0ce';c.textAlign='center'
   for(const x of [128,384]){c.font='italic bold 84px Georgia';c.fillText('Fizz',x,132);c.font='bold 24px sans-serif';c.fillText(flavor,x,182)}
 })}))
 const pack=mat(0xffffff,{roughness:.4,map:paint(512,128,(c,w,h)=>{c.fillStyle='#17191d';c.fillRect(0,0,w,h);c.fillStyle='#ffc02a';c.fillRect(0,0,70,h);c.font='italic 800 62px sans-serif';c.fillText('LiPo 3S',96,84);c.fillStyle='#fff';c.font='24px sans-serif';c.fillText('5000 mAh  50C',330,78)})})
 const felt=grain(mat(0xcfe245,{roughness:1}),{scale:6,tone:.3,bump:.02}),dimpled=mat(0xffffff,{roughness:.25})
 const panels=[0xffffff,0xffb13a].map(color=>mat(color,{roughness:.45,map:paint(512,256,(c)=>{
   c.fillStyle='#f8f8f4';c.fillRect(0,0,512,256);c.fillStyle='#1b1d21'
   for(let j=0;j<4;j++)for(let i=0;i<8;i++){c.beginPath();for(let k=0;k<5;k++)c.lineTo(i*64+(j%2)*32+20*cos(k*1.2566),j*64+32+20*sin(k*1.2566));c.fill()}
 })}))
 const bottleMat=mat(0xbfe3f2,{roughness:.1,transparent:true,opacity:.55}),pvc=mat(0xf3f2ec,{roughness:.35}),pink=mat(0xff6f9c,{roughness:.45}),boneMat=mat(0xf0dfbd,{roughness:.8}),duckMat=[0xffd023,0x2b2d33].map(c=>mat(c,{roughness:.3})),sole=[0x2aa5a0,0xe85a72].map(c=>mat(c,{roughness:.85}))
 const cloths=[orange,yellow].map(m=>{const c=m.clone();c.side=T.DoubleSide;return c})
 const at=(r,h)=>new T.SphereGeometry(r,28,18)
 const models={
   cone(){const s=1.15;box(coneMat,0,.063*s,0,.86*s,.12*s,.86*s,.055);add(new T.ConeGeometry(.36*s,1.27*s,20),coneMat,0,.75*s,0);cylinder(white,0,.75*s,0,.215*s,.2*s,20,.16*s)},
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
   },
   soda({tint,r,h}){lathe(drinks[tint],0,0,0,[[r*.84,.06],[r,.24],[r,h-.3],[r*.84,h]],32);cylinder(steel,0,h-.02,0,r*.82,.05);cylinder(steel,0,.05,0,r*.82,.08);add(new T.TorusGeometry(r*.84,.045,8,32),steel,0,h,0,PI/2)},
   battery(){box(pack,0,0,0,3.2,.72,1.2,.08);tube(red,[[1.6,.1,.2],[2.1,.3,.3],[2.5,-.1,.9]],.08,12);tube(dark,[[1.6,.1,-.2],[2.2,.2,-.3],[2.6,-.15,.4]],.08,12);box(yellow,2.6,-.12,.75,.42,.36,.6,.04)},
   radio(){box(dark,0,.55,.3,3.4,1.1,3,.3);box(dark,0,1.6,1.1,1.5,2.6,1.4,.4);box(orange,0,2.9,.7,2,.7,2.2,.25);add(new T.TorusGeometry(.8,.3,12,32),rubber,1.7,1.2,-.2,0,PI/2);cylinder(steel,0,3.2,.7,.14,.16);box(glow,0,1.14,-.4,1.8,.08,1,.02);cylinder(dark,-1.1,2.4,1.5,.1,2.8,10)},
   driver({h}){cylinder(steel,0,.9,0,.1,h*.62,10);cylinder(red,0,-h*.26,0,.24,h*.46,10);cylinder(dark,0,-h*.46,0,.25,.3,10)},
   tennis({r}){add(at(r),felt,0,0,0);const seam=[];for(let i=0;i<=40;i++){const t=i/40*2*PI,a=.44*PI/2*sin(2*t);seam.push([r*1.005*cos(t)*cos(a),r*1.005*sin(a)*1.1,r*1.005*sin(t)*cos(a)])}tube(white,seam,.035,80,6)},
   golf:({r})=>add(at(r),dimpled,0,0,0),soccer:({r,tint})=>add(at(r),panels[tint],0,0,0),
   duck({tint}){const m=duckMat[tint];ball(m,0,0,.1,.62,1,.8,1.25);ball(m,0,.8,-.34,.42);ball(m,0,.3,.85,.26,1,.8,1.2);ball(orange,0,.74,-.76,.19,1.2,.45,1);for(const s of [-1,1])ball(tint?white:dark,s*.2,.92,-.68,.07)},
   brick({tint}){box(looks.brick[tint],0,0,0,5,1.6,2.4,.1);for(const x of [-1.5,0,1.5])cylinder(dark,x,.795,0,.4,.03,18)},
   pot({tint}){const m=tint?dark:clay;lathe(m,0,0,0,[[0,0],[.86,0],[1.16,1.5],[1.32,1.5],[1.32,2.2],[1.16,2.2],[1.1,1.6],[.8,.2],[0,.2]],32)},
   paint({r,h,tint}){cylinder(galvanised,0,h/2,0,r,h,40);cylinder([orange,blue][tint],0,h*.5,0,r+.02,h*.62,40);add(new T.TorusGeometry(r,.1,8,40),steel,0,h,0,PI/2);cylinder([orange,blue][tint],0,h-.08,0,r*.88,.1,32)},
   bottle({r,h}){lathe(bottleMat,0,0,0,[[0,.05],[r*.9,.05],[r,.3],[r,h*.32],[r*.92,h*.36],[r,h*.4],[r,h*.68],[r*.32,h*.9],[r*.32,h]],24);cylinder(blue,0,h*.96,0,r*.38,h*.09,16);cylinder(white,0,h*.5,0,r+.02,h*.2,24)},
   pipe({r,h}){add(new T.CylinderGeometry(r,r,h,24,1,true),pvc,0,0,0);add(new T.CylinderGeometry(r*.86,r*.86,h,24,1,true).scale(-1,1,1),pvc,0,0,0);for(const s of [-1,1])add(new T.RingGeometry(r*.86,r,24),pvc,0,s*h/2,0,-s*PI/2)},
   stick({r,h}){cylinder(bark,0,0,0,r,h,8,r*.6);rod(bark,[0,h*.1,0],[.5,h*.3,.2],.09,.04,6)},
   bone(){add(new T.CylinderGeometry(.3,.3,3.4,16),boneMat,0,0,0,0,0,PI/2);for(const s of [-1,1])for(const t of [-1,1])ball(boneMat,s*1.7,0,t*.36,.45)},
   sandal({tint}){box(sole[tint],0,0,0,2.6,.6,6.4,.28);for(const s of [-1,1])tube(white,[[0,.4,-1.7],[s*.75,1,-.6],[s*1.12,.3,.7]],.15,14)},
   flag({tint,h}){cylinder(handle,0,h/2,0,.055,h,8);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,-1.1,0,1.7,-.5,.16],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,0,0,1,.5],2));g.computeVertexNormals();add(g,cloths[tint],0,h-.05,0)},
   flamingo(){for(const s of [-1,1])rod(steel,[s*.25,0,0],[s*.25,4,0],.07);ball(pink,0,4.6,.2,1.05,.75,.8,1.4);ball(pink,0,4.9,1.5,.5,.6,.5,1.6);tube(pink,[[0,4.9,-1],[0,5.9,-1.7],[0,6.7,-1.2],[0,7,-1.5]],.25,20);ball(pink,0,7,-1.6,.38);add(new T.ConeGeometry(.17,.7,10),dark,0,6.8,-2.05,-2)}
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
