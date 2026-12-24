// Toys for Playroom Speedway: the city rug, block towers, parked cars,
// loose props, signs and the wooden train.
import {rug,blocks,houses,BLOCK,parked,posts,bricks,gates,pond,playItems,marks,lane,rail} from './playroom.js'
const {sin,cos,PI,hypot,atan2,floor}=Math
export function stock({T,scene,put,add,box,faceUV,cylinder,ball,mat,paint,shade,part,endPart,rand,plateText,RoundedBoxGeometry,
 white,cream,dark,red,blue,yellow,green,steel,spine,wood,joiner,strut}){
 // ---- City rug: 32 px per unit, drawn in rug coordinates ----------------------
 const map=paint(2048,1856,(c,w,h)=>{
   c.scale(32,32)
   const W=rug.w,H=rug.d
   c.fillStyle='#76b562';c.fillRect(0,0,W,H)
   const pad=(x,y,pw,ph,color,r=.8)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,pw,ph,r);c.fill()}
   // Lots.
   pad(6.6,6.6,25,19.6,'#84c06c',1.2);pad(36.6,6.6,21,19.6,'#cfc7b6',1.2)
   pad(6.6,31.6,25,19.8,'#8cc871',1.2);pad(36.6,31.6,21,19.8,'#9ccf7c',1.2)
   pad(6.8,8,9.2,14,'#8d949b',.6)
   c.strokeStyle='#fff';c.lineWidth=.12
   for(let i=0;i<=3;i++){const x=6+1.325+i*2.65;c.beginPath();c.moveTo(x,8.4);c.lineTo(x,13);c.moveTo(x,17);c.lineTo(x,21.6);c.stroke()}
   c.fillStyle='#ffffffd0';c.font='800 1.6px B, sans-serif';c.textAlign='center';c.fillText('PIT',11.4,15.6)
   pad(17.6,7.6,13,6.6,'#e3745c',.6);pad(18,14.6,12.6,1,'#d9d2c2',.2)
   for(const [x,y] of houses)pad(x+6-2.6,y+12-2.4,5.2,5.6,['#f3d27a','#f2a3a0','#a8d3ef','#c7e59b'][floor(x+y)%4],.5)
   // Helipad and pond.
   c.fillStyle='#8d949b';c.beginPath();c.arc(47,22.5,3.2,0,7);c.fill()
   c.strokeStyle='#ffe14d';c.lineWidth=.3;c.beginPath();c.arc(47,22.5,2.6,0,7);c.stroke()
   c.fillStyle='#ffe14d';c.font='800 3px B, sans-serif';c.fillText('H',47,23.6)
   const px=pond.x-rug.x+W/2,py=pond.z-rug.z+H/2
   c.fillStyle='#e8d9a6';c.beginPath();c.ellipse(px,py,pond.r+.9,pond.r+.5,.3,0,7);c.fill()
   c.fillStyle='#4aa9e0';c.beginPath();c.ellipse(px,py,pond.r,pond.r-.5,.3,0,7);c.fill()
   c.fillStyle='#8fd0f2';c.beginPath();c.ellipse(px-1,py-.8,pond.r*.5,pond.r*.3,.3,0,7);c.fill()
   // Flowers and bushes.
   for(let i=0;i<90;i++){
     const x=6+rand()*52,y=6+rand()*46
     if(x<17&&y>7&&y<23)continue
     c.fillStyle=['#fff','#ffd84a','#ff8fa8','#5f9e4c'][i%4]
     c.beginPath();c.arc(x,y,i%4===3?.5:.16,0,7);c.fill()
   }
   // Roads: ring, avenue, street and roundabout.
   const roads=()=>{
     c.beginPath();c.roundRect(4,4,W-8,H-8,6);c.moveTo(34,4);c.lineTo(34,H-4);c.moveTo(4,29);c.lineTo(W-4,29)
   }
   for(const [width,color,dash] of [[5,'#e9e2cf',[]],[4.4,'#59606a',[]],[.14,'#ffd84a',[1,.9]]]){
     c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);roads();c.stroke()
   }
   c.setLineDash([])
   c.fillStyle='#59606a';c.beginPath();c.arc(34,29,5.6,0,7);c.fill()
   c.fillStyle='#7fbf66';c.beginPath();c.arc(34,29,2.4,0,7);c.fill()
   c.fillStyle='#ff8fa8';for(let i=0;i<8;i++){c.beginPath();c.arc(34+1.3*cos(i*PI/4),29+1.3*sin(i*PI/4),.35,0,7);c.fill()}
   // Zebra crossings.
   c.fillStyle='#fff'
   for(const [x,y,v] of [[34,12,0],[34,46,0],[18,29,1],[50,29,1]])for(let i=-3;i<=3;i++)v?c.fillRect(x-.5,y+i*.56-.15,1,.3):c.fillRect(x+i*.56-.15,y-.5,.3,1)
   // Binding and woven grain.
   c.lineWidth=1.1;c.strokeStyle='#2f4a6d';c.strokeRect(.55,.55,W-1.1,H-1.1)
   c.setTransform(1,0,0,1,0,0)
   for(let i=0;i<120000;i++){c.fillStyle=rand()<.5?'#ffffff12':'#1a260f14';c.fillRect(rand()*w,rand()*h,2,5)}
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 add(new T.PlaneGeometry(rug.w,rug.d),mat(0xffffff,{map,bumpMap:map,bumpScale:.012,roughness:1}),rug.x,.035,rug.z,-PI/2)
 shade(rug.x,rug.z,rug.w+3,rug.d+3,.012)

 // ---- Alphabet blocks ---------------------------------------------------------
 const tints=['#e0372b','#1f6fd0','#ffc21a','#3fa652','#f08a2c','#e9cfa0']
 const letters=tints.map((color,i)=>mat(0xffffff,{roughness:.55,map:paint(256,256,(c,w,h)=>{
   c.fillStyle='#e9cfa0';c.fillRect(0,0,w,h)
   c.fillStyle=color;c.beginPath();c.roundRect(22,22,212,212,26);c.fill()
   c.fillStyle=i===5?'#8a5a2c':'#fff7e6';c.textAlign='center';c.textBaseline='middle'
   c.font='800 170px B, sans-serif';c.fillText('RACING'[i],128,140)
 })}))
 const roof=new T.Shape([new T.Vector2(-1.5,0),new T.Vector2(1.5,0),new T.Vector2(0,1.5)])
 for(const [x,z,levels,tint] of blocks){
   for(let k=0;k<levels;k++)add(faceUV(new RoundedBoxGeometry(BLOCK-.06,BLOCK-.04,BLOCK-.06,2,.16)),letters[(tint+k)%6],x,k*BLOCK+BLOCK/2,z,0,(rand()-.5)*.14)
   if(houses.some(h=>h[0]===x&&h[1]===z))add(new T.ExtrudeGeometry(roof,{depth:2.7,bevelEnabled:false}).translate(0,0,-1.35),[red,blue,green][tint%3],x,BLOCK,z,0,tint%2?PI/2:0)
   shade(x,z,BLOCK+1.6,BLOCK+1.6,.05)
 }
 // Bunting strung between the gate towers.
 const flagMats=[red,yellow,blue,green,white].map(m=>{const f=m.clone();f.side=T.DoubleSide;return f})
 for(const [[ax,az],[bx,bz]] of gates){
   const y=3*BLOCK+.2,points=[]
   for(let i=0;i<=16;i++){
     const t=i/16
     points.push(new T.Vector3(ax+(bx-ax)*t,y-4*t*(1-t)*.8,az+(bz-az)*t))
   }
   put(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.04,5),cream)
   const turn=atan2(-(bz-az),bx-ax)
   for(let i=1;i<16;i+=2){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute([-.42,0,0,.42,0,0,0,-.95,0],3))
     g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,.5,0],2))
     g.computeVertexNormals()
     add(g,flagMats[(i>>1)%5],points[i].x,points[i].y-.03,points[i].z,0,turn)
   }
 }

 // ---- Die-cast cars, cones, trees, bricks ---------------------------------------
 const paints=[0xd42a2a,0x1d74d8,0xf2b705,0x2aa85a,0x7b3fc4,0xf4f4f0].map(c=>mat(c,{metalness:.55,roughness:.28}))
 const glass=mat(0x16202c,{metalness:.6,roughness:.12}),tyre=mat(0x17181a,{roughness:.9})
 for(const [x,z,quarter,tint] of parked){
   const turn=quarter?PI/2:0,c=cos(turn),s=sin(turn)
   const at=(dx,dz)=>[x+dx*c+dz*s,z-dx*s+dz*c]
   add(new RoundedBoxGeometry(2.5,.4,1.16,2,.13),paints[tint],x,.4,z,0,turn)
   const [cx,cz]=at(-.12,0)
   add(new RoundedBoxGeometry(1.3,.34,.98,2,.13),glass,cx,.7,cz,0,turn)
   add(new RoundedBoxGeometry(1.05,.08,.9,1,.03),paints[tint],cx,.875,cz,0,turn)
   for(const dx of [-.78,.78])for(const dz of [-.56,.56]){
     const [wx,wz]=at(dx,dz)
     add(new T.CylinderGeometry(.25,.25,.18,18),tyre,wx,.25,wz,PI/2,turn)
     add(new T.CylinderGeometry(.13,.13,.2,12),steel,wx,.25,wz,PI/2,turn)
   }
   shade(x,z,quarter?2:3.4,quarter?3.4:2,.05)
 }
 const cone=mat(0xff6a13,{roughness:.6}),leaf=mat(0x2f9e4f,{roughness:.8}),bark=mat(0x9b6a3c,{roughness:.8})
 for(const [x,z,r,h] of posts){
   if(h===1.9){
     add(new T.ConeGeometry(.6,1.8,24),cone,x,.95,z);box(cone,x,.07,z,1.4,.14,1.4,.04)
     add(new T.CylinderGeometry(.34,.44,.3,24),white,x,.95,z)
   }else if(h===5.2){
     cylinder(bark,x,.9,z,.4,1.8,12);cylinder(bark,x,.1,z,1.1,.2,24)
     for(const [y,q] of [[2.3,1.5],[3.4,1.15],[4.4,.8]])add(new T.ConeGeometry(q,1.6,20),leaf,x,y,z)
     shade(x,z,4,4,.05)
   }
 }
 const stud=tints.map(c=>mat(c,{roughness:.3}))
 for(const [x,z,w,d,h,tint] of bricks){
   box(stud[tint],x,h/2,z,w-.03,h,d-.03,.04)
   for(let i=0;i<w/.8;i++)for(let j=0;j<d/.8;j++)cylinder(stud[tint],x-w/2+.4+i*.8,h+.07,z-d/2+.4+j*.8,.24,.14,14)
 }
 // Crayons and marbles: too small to stop a wheel.
 const wax=[0xe0372b,0x1f6fd0,0xffc21a,0x3fa652,0x8a4fb8,0xf08a2c].map(c=>mat(c,{roughness:.7}))
 for(const [cx,cz] of [[-10,50],[8,-29],[60,-12],[-60,34],[-34,-10]])for(let i=0;i<5;i++){
   const x=cx+rand()*7-3.5,z=cz+rand()*6-3,turn=rand()*PI
   add(new T.CylinderGeometry(.17,.17,2.3,10),wax[(i+floor(cx))%6+0]||wax[i],x,.17,z,PI/2,turn)
   add(new T.ConeGeometry(.17,.5,10),wax[(i+3)%6],x+1.4*sin(turn),.17,z+1.4*cos(turn),PI/2,turn)
 }
 const marble=[0x35c8ff,0xff5fa2,0x9be564,0xffffff].map(c=>mat(c,{metalness:.2,roughness:.05}))
 for(let i=0;i<14;i++)ball(marble[i%4],-66+rand()*130,.3,44+rand()*18,.3)

 // ---- Loose toys driven by the room server ----------------------------------------
 const soccer=mat(0xffffff,{roughness:.5,map:paint(512,256,(c,w,h)=>{
   c.fillStyle='#f6f6f2';c.fillRect(0,0,w,h);c.fillStyle='#1b1d21'
   for(let j=0;j<4;j++)for(let i=0;i<8;i++){
     c.beginPath()
     for(let k=0;k<5;k++)c.lineTo(i*64+(j%2)*32+20*cos(k*1.2566),j*64+32+20*sin(k*1.2566))
     c.fill()
   }
 })})
 const felt=mat(0xd4e84a,{roughness:1}),rubber=mat(0xe0372b,{roughness:.35})
 const pinPaint=mat(0xffffff,{roughness:.3,map:paint(64,256,(c,w,h)=>{
   c.fillStyle='#fbfaf4';c.fillRect(0,0,w,h);c.fillStyle='#e0372b';c.fillRect(0,56,w,12);c.fillRect(0,76,w,7)
 })})
 playItems.forEach((item,i)=>{
   part(i)
   const {x,y,z}=item
   if(item.kind==='book')add(faceUV(new RoundedBoxGeometry(1.78,1.78,1.78,2,.14)),letters[i%6],x,y,z)
   else if(item.kind==='can'){
     const profile=[[0,-1.25],[.42,-1.25],[.5,-1.05],[.5,-.3],[.3,.35],[.22,.62],[.3,.95],[.26,1.15],[0,1.25]]
     add(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),24),pinPaint,x,y,z)
   }else add(new T.SphereGeometry(item.r,40,24),item.r>2?soccer:item.r>1?rubber:felt,x,y,z)
   endPart()
 })

 // ---- Signs ------------------------------------------------------------------------
 function sign(x,z,turn,text,sub,back,ink,pole=2.4){
   const face=plateText(text,6,3,back,ink,sub)
   box(joiner,x,pole+1.5,z,6.3,3.3,.2,.08,0,turn)
   for(const s of [-1,1])add(new T.PlaneGeometry(6,3).rotateY(s>0?0:PI),face,x+s*.11*sin(turn),pole+1.5,z+s*.11*cos(turn),0,turn)
   cylinder(strut,x,(pole+1)/2,z,.16,pole+1,10);cylinder(joiner,x,.1,z,.9,.2,20)
 }
 sign(-59,-25,0,'SKY HELIX','TWO TURNS UP','#1859c9','#ffffff',16)
 sign(-27,-11.5,PI,'BLANKET MTN','CRAWLERS ONLY','#3fa652','#ffffff')
 sign(-5,-13,0,'PIT PLAZA','SLOW ZONE','#ffd21f','#1b2430')
 sign(marks.turbo.x+9,marks.turbo.z-5.6,PI/2,'TURBO','HOLD ON','#15191e','#5fd8ff')

 // ---- Wooden train circling the pond ------------------------------------------------
 add(new T.RingGeometry(pond.r+1.6,pond.r+2.9,72),mat(0xe9c48c,{map:wood,roughness:.6}),pond.x,.07,pond.z,-PI/2)
 const cars=[[red,1.9],[blue,1.5],[green,1.5]].map(([m,length],i)=>{
   const g=new T.Group()
   const body=new T.Mesh(new RoundedBoxGeometry(length,.9,1.1,2,.14),m);body.position.y=.75
   g.add(body)
   if(!i){
     const boiler=new T.Mesh(new T.CylinderGeometry(.42,.42,1,16).rotateZ(PI/2),dark);boiler.position.set(.45,1.25,0)
     const stack=new T.Mesh(new T.CylinderGeometry(.16,.22,.6,12),yellow);stack.position.set(.65,1.85,0)
     const cab=new T.Mesh(new RoundedBoxGeometry(.8,.9,1.05,2,.1),yellow);cab.position.set(-.5,1.5,0)
     g.add(boiler,stack,cab)
   }else{
     const load=new T.Mesh(new RoundedBoxGeometry(length-.4,.5,.8,2,.1),i>1?yellow:cream);load.position.y=1.35
     g.add(load)
   }
   for(const dx of [-.5,.5])for(const dz of [-.6,.6]){
     const w=new T.Mesh(new T.CylinderGeometry(.3,.3,.14,14).rotateX(PI/2),dark);w.position.set(dx*length*.7,.3,dz)
     g.add(w)
   }
   g.traverse(o=>{o.castShadow=true})
   scene.add(g)
   return g
 })
 const radius=pond.r+2.25
 return time=>cars.forEach((g,i)=>{
   const a=time*.42-i*.31
   g.position.set(pond.x+radius*cos(a),.1,pond.z+radius*sin(a))
   g.rotation.y=-a-PI/2
 })
}
