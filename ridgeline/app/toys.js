// Toys for Playroom Speedway: the city rug, block towers, parked cars,
// loose props, signs and the wooden train.
import {trafficCone} from './pantry.js'
import {rug,blocks,houses,roof,BLOCK,posts,gates,pond,playItems} from './playroom.js'
import {signs,trainAt} from './props.js'
const {sin,cos,PI,hypot,atan2,floor}=Math
export function stock({T,scene,put,add,box,faceUV,cylinder,ball,mat,paint,shade,part,endPart,rand,plateText,RoundedBoxGeometry,
 white,cream,dark,red,blue,yellow,green,steel,wood,joiner,strut}){
 // ---- City rug: 32 px per unit, drawn in rug coordinates ----------------------
 const map=paint(2048,1856,(c,w,h)=>{
   c.scale(32,32)
   const W=rug.w,H=rug.d
   c.fillStyle='#5d9a4a';c.fillRect(0,0,W,H)
   const pad=(x,y,pw,ph,color,r=.8)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,pw,ph,r);c.fill()}
   // Lots.
   pad(6.6,6.6,25,19.6,'#6da655',1.2);pad(36.6,6.6,21,19.6,'#c9b28c',1.2)
   pad(6.6,31.6,25,19.8,'#76ad58',1.2);pad(36.6,31.6,21,19.8,'#83b862',1.2)
   pad(6.8,8,9.2,14,'#7d7f96',.6)
   c.strokeStyle='#fff';c.lineWidth=.12
   for(let i=0;i<=3;i++){const x=6+1.325+i*2.65;c.beginPath();c.moveTo(x,8.4);c.lineTo(x,13);c.moveTo(x,17);c.lineTo(x,21.6);c.stroke()}
   c.fillStyle='#ffffffd0';c.font='800 1.6px B, sans-serif';c.textAlign='center';c.fillText('PIT',11.4,15.6)
   pad(17.6,7.6,13,6.6,'#cf5f3f',.6);pad(18,14.6,12.6,1,'#d9d2c2',.2)
   for(const [x,y] of houses)pad(x+6-2.6,y+12-2.4,5.2,5.6,['#f3d27a','#f2a3a0','#a8d3ef','#c7e59b'][floor(x+y)%4],.5)
   // Helipad and pond.
   c.fillStyle='#7d7f96';c.beginPath();c.arc(47,22.5,3.2,0,7);c.fill()
   c.strokeStyle='#ffe14d';c.lineWidth=.3;c.beginPath();c.arc(47,22.5,2.6,0,7);c.stroke()
   c.fillStyle='#ffe14d';c.font='800 3px B, sans-serif';c.fillText('H',47,23.6)
   const px=pond.x-rug.x+W/2,py=pond.z-rug.z+H/2
   c.fillStyle='#e3c78a';c.beginPath();c.ellipse(px,py,pond.r+.9,pond.r+.5,.3,0,7);c.fill()
   c.fillStyle='#3a93c4';c.beginPath();c.ellipse(px,py,pond.r,pond.r-.5,.3,0,7);c.fill()
   c.fillStyle='#74bede';c.beginPath();c.ellipse(px-1,py-.8,pond.r*.5,pond.r*.3,.3,0,7);c.fill()
   // Flowers and bushes.
   for(let i=0;i<90;i++){
     const x=6+rand()*52,y=6+rand()*46
     if(x<17&&y>7&&y<23)continue
     c.fillStyle=['#fff','#f4b92e','#ff8fa8','#3f7f3c'][i%4]
     c.beginPath();c.arc(x,y,i%4===3?.5:.16,0,7);c.fill()
   }
   // Roads: ring, avenue, street and roundabout.
   const roads=()=>{
     c.beginPath();c.roundRect(4,4,W-8,H-8,6);c.moveTo(34,4);c.lineTo(34,H-4);c.moveTo(4,29);c.lineTo(W-4,29)
   }
   for(const [width,color,dash] of [[5,'#eed9ac',[]],[4.4,'#4d5068',[]],[.14,'#f4b92e',[1,.9]]]){
     c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);roads();c.stroke()
   }
   c.setLineDash([])
   c.fillStyle='#4d5068';c.beginPath();c.arc(34,29,5.6,0,7);c.fill()
   c.fillStyle='#6da655';c.beginPath();c.arc(34,29,2.4,0,7);c.fill()
   c.fillStyle='#ff8fa8';for(let i=0;i<8;i++){c.beginPath();c.arc(34+1.3*cos(i*PI/4),29+1.3*sin(i*PI/4),.35,0,7);c.fill()}
   // Zebra crossings.
   c.fillStyle='#fff'
   for(const [x,y,v] of [[34,12,0],[34,46,0],[18,29,1],[50,29,1]])for(let i=-3;i<=3;i++)v?c.fillRect(x-.5,y+i*.56-.15,1,.3):c.fillRect(x+i*.56-.15,y-.5,.3,1)
   // Binding and woven grain.
   c.lineWidth=1.1;c.strokeStyle='#27467c';c.strokeRect(.55,.55,W-1.1,H-1.1)
   c.setTransform(1,0,0,1,0,0)
   // Loops in rows, broad enough to see and never noisy.
   for(let y=0;y<h;y+=10){c.fillStyle='rgba(20,16,50,.07)';c.fillRect(0,y,w,4);c.fillStyle='rgba(255,236,200,.05)';c.fillRect(0,y+5,w,3)}
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 add(new T.PlaneGeometry(rug.w,rug.d),mat(0xffffff,{map,roughness:1}),rug.x,.035,rug.z,-PI/2)
 shade(rug.x,rug.z,rug.w+3,rug.d+3,.012)

 // ---- Alphabet blocks ---------------------------------------------------------
 // All faces are in one picture: letters, and between them a star, a wheel and a
 // truck. Every block shows six of them, so no two stacks look alike.
 const tints=['#d2452f','#2c62b4','#e6a52a','#3f8f52','#e07a2c','#edcf9a'],FACES='RCAINGSTUMP7WHEL2BOXDK*o='
 const lettered=mat(0xffffff,{roughness:.55,map:paint(1280,1280,(c,w)=>{
   for(let i=0;i<25;i++){
     c.save();c.translate(i%5*256,floor(i/5)*256);c.beginPath();c.rect(0,0,256,256);c.clip()
     c.fillStyle='#e0b272';c.fillRect(0,0,256,256)
     c.strokeStyle='rgba(150,92,40,.28)';c.lineWidth=5;for(let k=0;k<9;k++){c.beginPath();c.moveTo(0,k*32+8);c.bezierCurveTo(80,k*32-6,170,k*32+26,256,k*32+8);c.stroke()}
     c.fillStyle='rgba(96,52,20,.45)';c.beginPath();c.roundRect(19,17,218,218,30);c.fill()
     c.fillStyle=tints[i%6];c.beginPath();c.roundRect(24,24,208,208,24);c.fill()
     c.strokeStyle='rgba(255,240,210,.55)';c.lineWidth=6;c.beginPath();c.roundRect(38,38,180,180,14);c.stroke()
     c.fillStyle=i%6===5?'#8a5a2c':'#fff7e6';c.textAlign='center';c.textBaseline='middle'
     const sign=FACES[i]
     if(sign==='*'){c.beginPath();for(let k=0;k<10;k++){const a=k*PI/5,q=k%2?34:76;c.lineTo(128+q*sin(a),134-q*cos(a))}c.fill()}
     else if(sign==='o'){c.beginPath();c.arc(128,128,72,0,7);c.arc(128,128,44,0,7,true);c.fill();c.beginPath();c.arc(128,128,18,0,7);c.fill();for(let k=0;k<5;k++){c.save();c.translate(128,128);c.rotate(k*PI*.4);c.fillRect(-7,14,14,34);c.restore()}}
     else if(sign==='='){c.beginPath();c.roundRect(56,112,146,44,10);c.roundRect(86,76,74,44,12);c.fill();for(const x of [90,168]){c.beginPath();c.arc(x,164,24,0,7);c.fill()}}
     else{c.font='800 170px B, sans-serif';c.fillText(sign,128,140)}
     c.restore()
   }
 })})
 const cube=(size,tall,r,seed)=>{
   const g=faceUV(new RoundedBoxGeometry(size,tall,size,2,r)),n=g.attributes.normal,uv=g.attributes.uv
   for(let i=0;i<uv.count;i+=3){
     // The side a triangle belongs to, by the sum of its corners.
     const v=[0,1,2].map(k=>n.array[i*3+k]+n.array[i*3+3+k]+n.array[i*3+6+k]),a=v.map(Math.abs),k=a.indexOf(Math.max(...a)),cell=(seed*7+k*2*(1+seed%3)+(v[k]>0?0:11)+k)%25
     for(let j=i;j<i+3;j++)uv.setXY(j,(cell%5+.004+uv.getX(j)*.992)/5,1-(floor(cell/5)+1-(.004+uv.getY(j)*.992))/5)
   }
   return g
 }
 // A roof of overlapping boards on a painted gable, with a ridge and a chimney.
 const gable=new T.Shape([new T.Vector2(-1.32,0),new T.Vector2(1.32,0),new T.Vector2(0,1.28)])
 const house=(x,z,m,trim,turn)=>{
   const pitch=atan2(roof.high,roof.half),long=hypot(roof.high,roof.half),put=(g,m)=>add(g,m,x,BLOCK,z,0,turn)
   put(new T.ExtrudeGeometry(gable,{depth:2.36,bevelEnabled:false}).translate(0,0,-1.18),trim)
   for(const s of [-1,1])for(let i=0;i<4;i++)put(new RoundedBoxGeometry(long/4+.13,.12,roof.long,2,.045).rotateZ(.09).translate(-long/2+long*(i+.5)/4,.0,0).rotateZ(pitch).translate(-roof.half/2,roof.high/2-.03,0).rotateY(s>0?0:PI),m)
   put(new T.CylinderGeometry(.12,.12,roof.long+.08,16).rotateX(PI/2).translate(0,roof.high+.02,0),trim)
   put(new RoundedBoxGeometry(.46,.9,.46,2,.05).translate(.72,1.15,.6),dark);put(new RoundedBoxGeometry(.6,.14,.6,2,.05).translate(.72,1.62,.6),trim)
   for(const s of [-1,1])put(new T.CylinderGeometry(.24,.24,.05,24).rotateX(PI/2).translate(0,.5,s*1.19),yellow)
 }
 for(const [x,z,levels,tint] of blocks){
   for(let k=0;k<levels;k++)add(cube(BLOCK-.06,BLOCK-.04,.16,tint+k*5+floor(x+99)),lettered,x,k*BLOCK+BLOCK/2,z,0,(rand()-.5)*.14)
   if(houses.some(h=>h[0]===x&&h[1]===z))house(x,z,[red,blue,green][tint%3],cream,tint%2?PI/2:0)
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

 // ---- Cones, trees, bricks ---------------------------------------
 const models={}
 const leaf=mat(0x3c8a4c,{roughness:.65}),moss=mat(0x63a548,{roughness:.65}),bark=mat(0xc98a4c,{map:wood,roughness:.6})
 const turned=(m,points,x,y,z,n=24)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),m,x,y,z)
 models.cone=trafficCone({add,mat,paint,rand})
 models.block=({tint})=>add(cube(BLOCK-.06,BLOCK-.04,.16,tint),lettered,0,0,0)
 for(const [x,z,,h] of posts){
   if(h===5.2){
     // Turned from one stick of wood: a foot, a trunk and three painted skirts.
     turned(bark,[[0,0],[1.15,0],[1.15,.22],[.9,.34],[.42,.44],[.36,1.9],[0,1.9]],x,0,z)
     for(const [y,q,m] of [[1.6,1.5,leaf],[2.75,1.2,moss],[3.8,.86,leaf]])turned(m,[[0,0],[q*.86,0],[q,.1],[q*.97,.24],[q*.42,1.25],[q*.34,1.32],[0,1.34]],x,y,z,28)
     turned(yellow,[[0,0],[.2,.08],[.24,.26],[.14,.44],[0,.48]],x,5.08,z,14)
     shade(x,z,4,4,.05)
   }
 }
 const stud=tints.map(c=>mat(c,{roughness:.3}))
 models.brick=({w,d,h,tint})=>{
   const x=0,z=0
   box(stud[tint],x,h/2,z,w-.03,h,d-.03,.04)
   for(let i=0;i<w/.8;i++)for(let j=0;j<d/.8;j++)cylinder(stud[tint],x-w/2+.4+i*.8,h+.07,z-d/2+.4+j*.8,.24,.14,14)
 }
 const wax=[0xe0372b,0x1f6fd0,0xffc21a,0x3fa652,0x8a4fb8,0xf08a2c].map(c=>mat(c,{roughness:.7}))
 models.crayon=({tint})=>{
   // Wax with a paper sleeve, two dark bands and a tip that is worn round.
   const m=wax[tint],turned=(m,l,n=20)=>add(new T.LatheGeometry(l.map(p=>new T.Vector2(...p)),n),m,0,0,0)
   turned(m,[[0,-1.15],[.13,-1.15],[.155,-1.12],[.155,1.13],[.12,1.2],[.055,1.56],[.03,1.6],[0,1.61]]);turned(m,[[.155,-.95],[.17,-.95],[.17,.95],[.155,.95]])
   for(const y of [-.86,.74])turned(dark,[[.165,y],[.174,y],[.174,y+.09],[.165,y+.09]])
   turned(cream,[[.165,-.42],[.1735,-.42],[.1735,.42],[.165,.42]])
 }
 const marble=[0x35c8ff,0xff5fa2,0x9be564,0xffffff].map(c=>mat(c,{metalness:.2,roughness:.05}))
 models.marble=({tint})=>add(new T.SphereGeometry(.3,24,16),marble[tint],0,0,0)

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
   if(item.kind==='book')add(cube(1.78,1.78,.14,i+3),lettered,x,y,z)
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
   // The pole is thicker than the board, so it ends in a bracket underneath.
   cylinder(strut,x,(pole-.15)/2,z,.16,pole-.15,10);box(joiner,x,pole-.23,z,.7,.24,.46,.06,0,turn);cylinder(joiner,x,.1,z,.9,.2,20)
 }
 const at=i=>signs[i].slice(0,2)
 sign(...at(0),0,'SKY HELIX','TWO TURNS UP','#1859c9','#ffffff',signs[0][2])
 sign(...at(1),PI,'BLANKET MTN','CRAWLERS ONLY','#3fa652','#ffffff')
 sign(...at(2),0,'PIT PLAZA','SLOW ZONE','#ffd21f','#1b2430')
 sign(...at(3),PI/2,'TURBO','HOLD ON','#15191e','#5fd8ff')

 // ---- Wooden train circling the pond ------------------------------------------------
 add(new T.RingGeometry(pond.r+1.6,pond.r+2.9,72),mat(0xe9c48c,{map:wood,roughness:.6}),pond.x,.07,pond.z,-PI/2)
 const steamer=mat(0x2b3a5c,{roughness:.4}),gold=mat(0xe0a02e,{roughness:.4,metalness:.3}),timber=mat(0xd99a55,{map:wood,roughness:.55})
 const cars=[[red,1.9],[blue,1.5],[green,1.5]].map(([m,length],i)=>{
   const g=new T.Group(),lump=(geometry,material,x,y,z=0)=>{const o=new T.Mesh(geometry,material);o.position.set(x,y,z);g.add(o);return o}
   const lathe=(points,n=20)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
   lump(new RoundedBoxGeometry(length,.26,1.16,2,.08),timber,0,.5)
   if(!i){
     lump(lathe([[0,0],[.44,0],[.44,.1],[.4,.14],[.4,.86],[.44,.9],[.44,1.04],[.36,1.12],[0,1.12]]).rotateZ(-PI/2),steamer,-.2,1.04)
     for(const x of [.12,.52])lump(new T.TorusGeometry(.41,.035,8,28).rotateY(PI/2),gold,x,1.04)
     lump(lathe([[0,0],[.13,0],[.12,.4],[.25,.62],[.25,.7],[.17,.7],[.12,.5],[0,.5]]),gold,.62,1.4);lump(lathe([[0,0],[.17,0],[.17,.12],[.1,.24],[0,.28]]),gold,.18,1.4)
     lump(new RoundedBoxGeometry(.72,.62,1.06,2,.08),red,-.56,.94);for(const s of [-1,1])for(const x of [-.86,-.28])lump(new RoundedBoxGeometry(.1,.62,.1,1,.03),red,x,1.5,s*.46)
     lump(new RoundedBoxGeometry(1,.12,1.26,2,.05),steamer,-.57,1.86);lump(new RoundedBoxGeometry(.2,.34,1.1,2,.06),red,.98,.46)
     lump(lathe([[0,0],[.13,0],[.15,.1],[0,.12]]).rotateZ(-PI/2),new T.MeshBasicMaterial({color:new T.Color(0xffd28a).multiplyScalar(2)}),.94,1.12)
   }else{
     for(const s of [-1,1]){lump(new RoundedBoxGeometry(length,.52,.1,2,.04),m,0,.86,s*.52);lump(new RoundedBoxGeometry(length+.06,.1,.14,1,.04),timber,0,1.14,s*.52);lump(new RoundedBoxGeometry(.1,.52,1,2,.04),m,s*(length/2-.05),.86)}
     // Logs in one, building blocks in the other.
     if(i===1)for(const [y,z] of [[.86,-.28],[.86,.06],[.86,.38],[1.12,-.1],[1.12,.24]])lump(new T.CylinderGeometry(.17,.17,length-.24,12).rotateZ(PI/2),timber,0,y,z)
     else for(const [x,z,r,c] of [[-.42,-.2,.2,red],[.02,.16,.5,gold],[.45,-.16,.1,blue],[0,-.3,.8,cream]])lump(new RoundedBoxGeometry(.42,.42,.42,2,.06),c,x,.92+(c===gold?.16:0),z).rotation.y=r
   }
   for(const dx of [-.5,.5])for(const dz of [-.6,.6]){
     lump(lathe([[0,0],[.31,0],[.33,.05],[.33,.13],[.22,.16],[.2,.12],[.09,.12],[.07,.2],[0,.2]]).rotateX(dz>0?PI/2:-PI/2),i?m:gold,dx*length*.7,.33,dz-Math.sign(dz)*.02)
   }
   if(i)lump(new T.CylinderGeometry(.05,.05,.5,8).rotateZ(PI/2),steamer,length/2+.16,.5)
   g.traverse(o=>{o.castShadow=true})
   scene.add(g)
   return g
 })
 return {models,animate:time=>cars.forEach((g,i)=>{
   const {x,z,turn}=trainAt(time,i)
   g.position.set(x,.1,z)
   g.rotation.y=turn
 })}
}
