// What stands about in the Backyard: fence, house, tools, toys and the loose
// things trucks can push. Positions and sizes come from yard.js.
import {density} from './weather.js'
import {fence,trees,steps,hoops,hoopHalf,bannerPosts,sprinkler,gnomes,scenery,
 relief,soil,stackAt,hill,patio,pool} from './yard.js'
import {drawDebris} from './debris.js'
import {finds} from './finds.js'
import {whenScanned,stand,loose,leafy} from './scans.js'
const {sin,cos,PI,abs,max,min,hypot,sqrt,floor}=Math
export function plant({T,scene,put,add,box,cylinder,ball,tube,turn,mat,grain,paint,bumps,rand,piece,wooden,saw,barkPhoto,photo,image,looks,rubber,screw,hose,RoundedBoxGeometry,mergeGeometries,clock,specs}){
 const white=mat(0xe9e5da,{roughness:.5}),orange=mat(0xd9561a,{roughness:.5}),steel=mat(0xaeb4b8,{metalness:.85,roughness:.34}),handle=wooden(0xb98a52,.6)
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
   for(const y of [7,34])for(const s of [-1,1]){
     box(rail,s*(fence+1),y,0,1,3,208,.1)
     // The house stands in the south side.
     if(s<0)box(rail,0,y,-fence-1,208,3,1,.1);else for(const k of [-1,1])box(rail,k*75,y,fence+1,58,3,1,.1)
   }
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
 // Rope for the tire swing on the big one.
 const swing={x:trees[0].x-13,y:16,z:trees[0].z+6}
 rod(handle,[swing.x,swing.y+4,swing.z],[swing.x+1,62,swing.z-1],.26)
 // Real flowers in the beds, dandelions and weeds on the lawn, ferns under the
 // trees. Listed shuffled, so a lower density thins them evenly.
 const beds={gazaniaA:[],gazaniaC:[],periwinkleB:[],ursinia:[],fernA:[]},wild={dandelion:[],weed:[],sorrel:[]}
 for(let i=0;i<900;i++){
   const x=rand()*196-98,z=rand()*196-98,edge=max(abs(x),abs(z)),bed=edge>91.5
   if(!bed&&(i%3||soil(x,z)>.05||hypot(x,z)<16||max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2)<1||hypot(x-pool.x,z-pool.z)<16)||stackAt(x,z)>-9||bed&&z>64&&abs(x)<37)continue
   if(trees.some(t=>hypot(t.x-x,t.z-z)<t.r*1.8)||scenery.some(o=>o.r&&hypot(o.x-x,o.z-z)<o.r+1))continue
   const y=relief(x,z)-.06,a=rand()*7,shade=trees.some(t=>hypot(t.x-x,t.z-z)<24)
   if(bed){
     const [name,s]=shade&&i%2?['fernA',9]:[['gazaniaA',6.4],['gazaniaC',4.6],['periwinkleB',4.6],['ursinia',5.2]][floor((x+z+200)/14+rand()*1.3)%4]
     beds[name].push({x,y,z,a,s:s*(.8+rand()*.4)})
   }else{const [name,s]=[['dandelion',2.6],['weed',2.9],['sorrel',2.1]][i%9<4?0:i%9<7?1:2];wild[name].push({x,y,z,a,s:s*(.8+rand()*.5)})}
 }
 const flora=[],{x:sx,z:sz}=sprinkler,arm=new T.Group()
 arm.position.set(sx,relief(sx,sz)+1.45,sz);scene.add(arm)
 // The king of the hill waves the flag you are climbing for.
 {const [x,z]=gnomes[0],y=relief(x,z);rod(white,[x+1.6,y,z],[x+1.6,y+7.5,z],.08);const g=new T.PlaneGeometry(2.6,1.5,8,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.2*sin(p.getX(i)*2.4));g.computeVertexNormals();const cloth=orange.clone();cloth.side=T.DoubleSide;add(g,cloth,x+2.95,y+6.6,z)}
 whenScanned(()=>{
   for(const [name,list] of [...Object.entries(beds),...Object.entries(wild)])if(list.length)for(const mesh of stand(scene,name,list))flora.push([mesh,list.length])
   // Everything that stands still, from yard.js.
   const groups=Object.groupBy(scenery,o=>o.scan)
   for(const [name,list] of Object.entries(groups))stand(scene,name,list.map(o=>({...o,y:o.y??relief(o.x,o.z)-(o.sink??.04)})))
   stand(scene,'tyre',[{x:swing.x,y:swing.y,z:swing.z,s:11.6,a:.6}])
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

 // ---- Butterflies ----------------------------------------------------------------------------------------------
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.1,.75,0,-.65,.85,0,.05, 0,0,-.1,.85,0,.05,.5,0,.6, 0,0,-.1,.5,0,.6,0,0,.35],3));wing.computeVertexNormals()
 const flies=[[-24,2,0xffa632],[27,-24,0xffffff],[-40,52,0x6fb7ff],[84,30,0xffe05a],[-80,-30,0xffa632]].map(([x,z,c],i)=>{
   const group=new T.Group(),m=mat(c,{side:T.DoubleSide,roughness:.7}),pair=[1,-1].map(s=>{const w=new T.Mesh(wing,m);w.scale.x=s;group.add(w);return w})
   scene.add(group);return {group,pair,x,z,i}
 })

 // ---- Loose objects ------------------------------------------------------------------------------------------------
 const pine=looks.board[1]
 const models={...finds({T,add,box,cylinder,ball,tube,rod,turn,mat,grain,paint,bumps,rand,looks,saw,rubber,screw,steel,RoundedBoxGeometry}),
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
   soccer:({r})=>loose('soccer',r*2),
   duck:()=>loose('duck',1.75,{ry:PI,y:.22}),
   pot:()=>loose('pot',2.75),
   tin:({h})=>loose('tin',h),
   polish:({h})=>loose('polish',h),
   trowel:({d})=>loose('trowel',d*2),
   gloves:({d})=>loose('gloves',d*2),
   tape:({d})=>loose('tape',d*2),
   branch:({d,tint})=>loose(tint?'branchC':'branchB',d*2)
 }
 // Pieces remember where they are until the shapes arrive.
 const props=specs.map(spec=>({spec,p:new T.Vector3(),q:new T.Quaternion(),draw(p,q){this.p.copy(p);this.q.copy(q);this.real?.draw(p,q)}}))
 whenScanned(()=>drawDebris(scene,specs,spec=>scanned[spec.kind]?.(spec)??piece(()=>models[spec.kind](spec))).forEach((real,i)=>{props[i].real=real;real.draw(props[i].p,props[i].q)}))
 return {props,update(dt,time,x,z){
   crown.count=Math.floor(leafage.length*min(1,.3+density.value*.7))
   for(const [mesh,full] of flora)mesh.count=Math.ceil(full*min(1,.3+density.value*.7))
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
