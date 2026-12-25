// The loose things in the Backyard: RC gear, drinks, balls and garden odds and
// ends. Contact shapes for them are in yard.js.
import {duckShape,flamingoShape,boneShape,radioShape} from './sculpt.js'
const {sin,cos,PI,abs,max,min,hypot,sqrt,floor,acos,atan2}=Math
export function finds({T,add,box,cylinder,ball,tube,rod,turn,mat,grain,paint,bumps,rand,looks,rubber,screw,steel,galvanised,clay,bark,RoundedBoxGeometry}){
 const black=mat(0x17181b,{roughness:.55}),red=mat(0xb3241c,{roughness:.45}),blue=mat(0x1d5d9e,{roughness:.4}),orange=mat(0xd9561a,{roughness:.5}),white=mat(0xe9e5da,{roughness:.5}),brass=mat(0xc79a45,{metalness:.85,roughness:.3}),handle=looks.board[0],pine=looks.board[1]
 const barcode=(c,x,y,w,h)=>{c.fillStyle='#fff';c.fillRect(x-5,y-5,w+10,h+16);c.fillStyle='#111';for(let u=0;u<w;){const t=1+rand()*3;c.fillRect(x+u,y,t,h);u+=t+1+rand()*3};c.font='9px sans-serif';c.textAlign='left';c.fillText('0 48172 60391 5',x,y+h+9)}
 const lines=(c,x,y,w,n,gap,color)=>{c.fillStyle=color;for(let i=0;i<n;i++)c.fillRect(x,y+i*gap,w*(.6+rand()*.4),gap*.38)}
 const scuff=(c,w,h,n,color)=>{for(let i=0;i<n;i++){c.strokeStyle=color+floor(20+rand()*60).toString(16);c.lineWidth=.6+rand()*1.6;c.beginPath();const x=rand()*w,y=rand()*h;c.moveTo(x,y);c.lineTo(x+(rand()-.5)*46,y+(rand()-.5)*18);c.stroke()}}

 // ---- Cans --------------------------------------------------------------------------
 const drinks=[['#b3171d','#6d0a10','CHERRY','#ffd9d2'],['#e8710f','#a84204','CITRUS','#ffe9b8'],['#04747a','#023e48','LIME','#dcf7c4']].map(([color,deep,flavor,pale])=>mat(0xffffff,{metalness:.55,roughness:.27,map:paint(1024,512,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,color);g.addColorStop(1,deep);c.fillStyle=g;c.fillRect(0,0,w,h)
   for(const x of [256,768]){
     // A splash behind the name, then the name itself.
     c.save();c.translate(x,215);c.rotate(-.13)
     c.fillStyle=pale+'';c.beginPath();for(let i=0;i<=40;i++){const a=i/40*2*PI,r=1+.09*sin(a*7)+.05*sin(a*13+1);c.lineTo(cos(a)*182*r,sin(a)*78*r)}c.fill()
     c.fillStyle=deep;c.beginPath();c.ellipse(0,0,168,66,0,0,7);c.fill()
     c.textAlign='center';c.font='italic 900 128px Georgia, serif';c.lineWidth=12;c.strokeStyle=deep;c.strokeText('Fizz',0,38);c.fillStyle='#fffaf0';c.fillText('Fizz',0,38)
     c.restore();c.textAlign='center';c.fillStyle=pale;c.font='800 32px sans-serif';c.fillText(flavor+' SODA',x,344);c.font='600 17px sans-serif';c.fillText('NATURALLY FLAVORED · 12 FL OZ (355 mL)',x,376)
     for(let i=0;i<34;i++){const a=rand()*7,r=100+rand()*110;c.strokeStyle='#ffffff55';c.lineWidth=2;c.beginPath();c.arc(x+cos(a)*r,215+sin(a)*r*.8,2+rand()*8,0,7);c.stroke()}
   }
   for(const x of [462,974]){
     c.fillStyle='#f4f2ea';c.fillRect(x,120,96,190);c.fillStyle='#111';c.textAlign='left';c.font='900 15px sans-serif';c.fillText('Nutrition Facts',x+4,138,88);c.fillRect(x+4,143,88,5);c.fillRect(x+4,170,88,3)
     c.font='700 13px sans-serif';c.fillText('Calories  140',x+4,164,88);lines(c,x+5,180,84,13,9.4,'#333')
   }
   barcode(c,470,342,80,44);scuff(c,w,h,26,'#ffffff');c.fillStyle='#c9ccd0';c.fillRect(0,0,w,16);c.fillRect(0,h-14,w,14)
 })}))
 function soda({tint,r,h}){
   turn(steel,0,0,0,[[0,.13],[r*.55,.1],[r*.66,.02],[r*.74,0],[r*.8,.05]],36)
   turn(drinks[tint],0,0,0,[[r*.8,.05],[r*.93,.16],[r,.3],[r,h-.42],[r*.96,h-.31],[r*.83,h-.1]],36)
   turn(steel,0,0,0,[[r*.83,h-.1],[r*.86,h-.05],[r*.86,h],[r*.82,h+.01],[r*.79,h-.03],[r*.77,h-.13],[0,h-.13]],36)
   // Pull tab and the scored mouth.
   const tab=new T.Shape();tab.absellipse(0,0,.15,.23,0,2*PI);const hole=new T.Path();hole.absellipse(0,.08,.075,.075,0,2*PI);tab.holes.push(hole)
   add(new T.ExtrudeGeometry(tab,{depth:.025,bevelEnabled:false,curveSegments:14}),steel,0,h-.11,-.12,-PI/2+.06)
   cylinder(steel,0,h-.11,.02,.05,.05,10);add(new T.TorusGeometry(.2,.012,5,24).scale(1,1.15,1),black,0,h-.125,.29,PI/2)
 }

 // ---- Pit gear ----------------------------------------------------------------------
 const wrap=mat(0xffffff,{roughness:.32,map:paint(1024,384,(c,w,h)=>{
   c.fillStyle='#121316';c.fillRect(0,0,w,h)
   const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#f5a400');g.addColorStop(1,'#d23c08');c.fillStyle=g
   c.beginPath();c.moveTo(0,0);c.lineTo(330,0);c.lineTo(210,h);c.lineTo(0,h);c.fill();c.fillStyle='#ffffff18';for(let i=0;i<9;i++){c.beginPath();c.moveTo(360+i*20,0);c.lineTo(368+i*20,0);c.lineTo(248+i*20,h);c.lineTo(240+i*20,h);c.fill()}
   c.fillStyle='#121316';c.textAlign='left';c.font='italic 900 150px sans-serif';c.fillText('3S',26,178);c.font='800 34px sans-serif';c.fillText('LiPo PACK',30,228,170)
   c.fillStyle='#fff';c.font='italic 900 92px sans-serif';c.fillText('RIDGE CELL',390,120,590);c.font='800 50px sans-serif';c.fillStyle='#ffb21a';c.fillText('5000mAh',392,192);c.fillStyle='#fff';c.fillText('11.1V  50C',650,192)
   c.font='600 21px sans-serif';c.fillStyle='#c9ccd2';c.fillText('55.5 Wh · Hard wired · T-style connector',392,234)
   c.fillStyle='#ffd21f';c.beginPath();c.moveTo(430,262);c.lineTo(478,346);c.lineTo(382,346);c.fill();c.fillStyle='#111';c.font='900 58px sans-serif';c.fillText('!',421,338)
   c.fillStyle='#ddd';c.font='700 17px sans-serif';c.fillText('WARNING: CHARGE WITH A BALANCE CHARGER. NEVER LEAVE UNATTENDED.',496,284,500);lines(c,496,298,330,4,13,'#8b9099');barcode(c,862,300,110,48);scuff(c,w,h,44,'#ffffff')
 })})
 const wrapSide=mat(0xffffff,{roughness:.32,map:paint(1024,160,(c,w,h)=>{c.fillStyle='#141518';c.fillRect(0,0,w,h);c.fillStyle='#ef8a06';c.fillRect(0,0,w,14);c.fillRect(0,h-14,w,14);c.fillStyle='#fff';c.font='italic 900 78px sans-serif';c.fillText('RIDGE CELL',60,108);c.font='800 44px sans-serif';c.fillStyle='#ffb21a';c.fillText('3S 5000 50C',620,98);scuff(c,w,h,24,'#ffffff')})})
 function battery(){
   box(black,0,0,0,3.18,.7,1.18,.09);add(new T.PlaneGeometry(3.04,1.04),wrap,0,.353,0,-PI/2);add(new T.PlaneGeometry(3.04,1.04),wrap,0,-.353,0,PI/2)
   for(const s of [-1,1])add(new T.PlaneGeometry(3.02,.54),wrapSide,0,0,s*.593,0,s>0?0:PI)
   // Heat-shrink folds at the ends, then the leads.
   for(const s of [-1,1])for(const u of [-1,1])box(black,s*1.592,0,u*.2,.02,.6,.03)
   tube(red,[[1.55,.12,.22],[1.95,.16,.28],[2.3,-.05,.42],[2.55,-.2,.72]],.075,18,10);tube(black,[[1.55,.12,-.02],[2,.24,.05],[2.45,.02,.25],[2.78,-.2,.68]],.075,18,10)
   box(mat(0xe0a312,{roughness:.45}),2.67,-.2,1,.46,.26,.42,.05);box(mat(0xe0a312,{roughness:.45}),2.67,-.2,1.24,.38,.2,.14,.04);for(const s of [-1,1])cylinder(brass,2.67+s*.1,-.2,1.3,.05,.12,10)
   ;[red,white,blue,black].forEach((m,i)=>tube(m,[[1.55,-.12,-.3-i*.05],[1.95,-.1-i*.02,-.45-i*.05],[2.25,-.24,-.72-i*.02]],.026,12,6));box(white,2.32,-.25,-.8,.2,.13,.36,.02)
 }
 const moulded=grain(mat(0xffffff,{vertexColors:true,roughness:.52}),{scale:5,tone:.07,bump:.006,gloss:.2}),glossy=grain(mat(0xffffff,{vertexColors:true,roughness:.27}),{scale:2.6,tone:.09,bump:.004,gloss:.3})
 const shapes={},shape=(name,make)=>shapes[name]??=make()
 const lcd=paint(384,256,(c,w,h)=>{
   c.fillStyle='#9fb7a0';c.fillRect(0,0,w,h);c.fillStyle='#16211a';c.textAlign='left';c.font='800 34px monospace';c.fillText('RIDGELINE',16,42);c.fillRect(0,56,w,3);c.fillText('TX 7.4V',16,98);c.fillText('RX 11.8',16,136)
   for(const [i,v] of [.5,.72,.3].entries()){c.strokeStyle='#16211a';c.lineWidth=3;c.strokeRect(196,74+i*28,168,18);c.fillRect(196,74+i*28,168*v,18)}
   c.font='800 64px monospace';c.fillText('01:47',118,222);c.fillRect(16,170,78,56);c.fillStyle='#9fb7a0';c.font='800 40px monospace';c.fillText('4L',28,212)
 })
 const screen=mat(0xffffff,{map:lcd,emissive:0xffffff,emissiveMap:lcd,emissiveIntensity:.35,roughness:.12}),foam=grain(mat(0x1d1e20,{roughness:1}),{scale:9,tone:.35,bump:.02})
 function radio(){
   add(shape('radio',radioShape).clone(),moulded,0,0,0)
   add(new T.PlaneGeometry(1.32,.86),screen,0,3.522,.85,-PI/2)
   // Steering wheel: foam tyre on a spoked rim.
   const wheel=[1.34,2.8,-.1]
   add(new T.CylinderGeometry(.82,.82,.52,40,1,true),foam,...wheel,0,0,PI/2);for(const s of [-1,1])add(new T.RingGeometry(.56,.82,40),foam,wheel[0]+s*.26,wheel[1],wheel[2],0,s*PI/2)
   add(new T.CylinderGeometry(.57,.57,.5,32,1,true),steel,...wheel,0,0,PI/2);add(new T.CylinderGeometry(.16,.16,.56,18),steel,...wheel,0,0,PI/2)
   for(let i=0;i<5;i++)add(new T.BoxGeometry(.12,.5,.1).translate(0,.34,0),steel,wheel[0]+.14,wheel[1],wheel[2],i*2*PI/5)
   tube(black,[[-.7,3.3,1.2],[-.72,3.9,1.28],[-.72,5,1.34]],.085,10,10);cylinder(black,-.7,3.42,1.2,.15,.24,14)
   for(const s of [0,1]){cylinder(steel,.42+s*.3,3.55,-.55,.1,.16,18);cylinder(black,-.4+s*.3,3.53,-.7,.09,.1,16)}
   add(new T.PlaneGeometry(1.2,.3),mat(0xffffff,{roughness:.5,map:paint(256,64,(c,w,h)=>{c.fillStyle='#d8520f';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.textAlign='center';c.font='italic 900 40px sans-serif';c.fillText('RIDGELINE',w/2,46,236)})}),0,3.3,-1.107,0,PI)
 }
 function driver({h}){
   add(new T.CylinderGeometry(.095,.095,h*.56,6),steel,0,h*.21,0);add(new T.CylinderGeometry(.075,.095,.24,4).scale(1.3,1,.35),steel,0,h*.5,0)
   // Fluted grip in clear red over black rubber.
   const g=new T.CylinderGeometry(1,1,1,48,16),p=g.attributes.position
   for(let i=0;i<p.count;i++){const v=p.getY(i)+.5,a=atan2(p.getZ(i),p.getX(i)),r=hypot(p.getX(i),p.getZ(i)),wide=(.17+.07*sin(min(1,v*1.25)*PI)**.6)*(1-.09*max(0,cos(a*6))*(v>.12&&v<.8?1:0));p.setXYZ(i,cos(a)*r*wide,(v-.98)*h*.46-.05,sin(a)*r*wide)}
   g.computeVertexNormals();add(g,red,0,0,0);cylinder(black,0,-h*.47,0,.17,.22,24,.21);cylinder(steel,0,-.08,0,.14,.12,20)
 }
 // ---- Balls --------------------------------------------------------------------------
 const sphere=(r,w=40,h=26)=>new T.SphereGeometry(r,w,h)
 // Tennis felt: fibers combed over the whole sphere, drawn once for color and
 // once for height. Stacked shells keep only what stands taller than they do,
 // and none of them cover the seam, so it lies sunken between the panels.
 const FELT=[1024,512],[feltSkin,feltFur]=(()=>{
   const [w,h]=FELT,sheet=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
   const tone=sheet(),tall=sheet()
   // The pole lies along y; one turn around it spans the width.
   const spot=(x,y,z)=>[((1-atan2(z,x)/PI)/2%1+1)%1*w,acos(max(-1,min(1,y)))/PI*h]
   const blot=(c,[x,y],r)=>{const wide=min(w/2,r/max(.03,sin(y/h*PI)));for(const o of [-w,0,w])if(x+o>-wide&&x+o<w+wide){c.beginPath();c.ellipse(x+o,y,wide,r,0,0,7);c.fill()}}
   const anywhere=()=>{const y=1-2*rand(),a=rand()*2*PI,b=sqrt(1-y*y);return [cos(a)*b,y,sin(a)*b]}
   const seam=Array.from({length:1400},(_,i)=>{const t=i/700*PI;return spot(.72*cos(t)+.28*cos(3*t),.898*sin(2*t),.72*sin(t)-.28*sin(3*t))})
   tone.fillStyle='#c3cb41';tone.fillRect(0,0,w,h);tall.fillStyle='#3c3c3c';tall.fillRect(0,0,w,h)
   // Matted clumps and a little garden dirt.
   for(let i=0;i<900;i++){const at=spot(...anywhere()),r=4+rand()*12;tall.fillStyle=i%2?'#ffffff0d':'#0000000d';tone.fillStyle=i%2?'#e6ea7c12':'#8d962812';blot(tall,at,r);blot(tone,at,r)}
   for(let i=0;i<26;i++){const at=spot(...anywhere());tone.fillStyle='#6b4a2a0d';for(let k=0;k<5;k++)blot(tone,at,6+k*5+rand()*8)}
   const comb=(n,print)=>{
     for(let i=0;i<n;i++){
       let [x,y,z]=anywhere(),a=rand()*2*PI,last=spot(x,y,z)
       const bend=(rand()-.5)*1.1,steps=5+floor(rand()*6),pale=rand(),path=[last]
       for(let k=0;k<steps;k++){
         // Step along the surface in a slowly turning direction.
         const flat=max(.04,hypot(x,z)),e=[-z/flat,0,x/flat],n=[-x*y/flat,flat,-z*y/flat],c=cos(a)*.021,q=sin(a)*.021
         x+=e[0]*c+n[0]*q;y+=n[1]*q;z+=e[2]*c+n[2]*q;const l=hypot(x,y,z);x/=l;y/=l;z/=l;a+=bend
         path.push(spot(x,y,z))
       }
       const draw=(c,style,width)=>{c.strokeStyle=style;c.lineWidth=width;c.beginPath();path.forEach(([u,v],k)=>k&&abs(u-path[k-1][0])<60?c.lineTo(u,v):c.moveTo(u,v));c.stroke()}
       const high=floor(70+185*rand()),dark=pale<.3
       draw(tone,dark?'#929b2a55':pale<.75?'#dde35f70':'#f4f5a880',.8+rand()*.5)
       if(!print)draw(tall,'rgba('+[high,high,high]+',.62)',.8+rand()*.5)
     }
   }
   comb(15000)
   // The stamp soaks into the nap; later fibers break up its edges.
   tone.fillStyle='#20241fd8';tone.textAlign='center';tone.font='900 44px Arial, sans-serif';tone.fillText('COURT',w*.125,h*.5);tone.font='900 50px Arial, sans-serif';tone.fillText('2',w*.125,h*.6)
   comb(3500,true)
   tone.fillStyle='#7c822c2e';for(const at of seam)blot(tone,at,11.5)
   for(const at of seam){tall.fillStyle='#000';blot(tall,at,8+1.3*rand())}
   const fur=sheet(),a=tone.getImageData(0,0,w,h),b=tall.getImageData(0,0,w,h).data
   for(let i=0;i<b.length;i+=4)a.data[i+3]=26+b[i]*.9
   fur.putImageData(a,0,0)
   for(const [i,at] of seam.entries()){tone.fillStyle=i%2?'#d9d6c6':'#cfccbb';blot(tone,at,10)}
   return [tone,fur].map(c=>{const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;return t})
 })()
 const feltBase=mat(0xffffff,{roughness:.95,map:feltSkin}),nap=mat(0xffffff,{roughness:1,map:feltFur,alphaTest:.5,vertexColors:true})
 function tennis({r}){
   const shade=(g,v,a)=>g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},()=>[v,v,v,a]).flat(),4))
   add(sphere(r*.965,44,28),feltBase,0,0,0)
   const SHELLS=8
   for(let k=0;k<SHELLS;k++){
     const t=k/(SHELLS-1),g=sphere(r*(.972+.053*t),44,28)
     // Alpha above one lets nearly every fiber through the lowest shell.
     shade(g,.74+.34*t,.5/(.1+.9*(.2+.68*t)));add(g,nap,0,0,0)
   }
 }
 const dimples=bumps(1024,512,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<336;i++){const v=1-2*(i+.5)/336,lat=acos(v),x=(i*2.39996%(2*PI))/(2*PI)*w,y=lat/PI*h;for(const wrap of [-w,0,w]){c.save();c.translate(x+wrap,y);c.scale(min(8,1/max(.06,sin(lat))),1);const g=c.createRadialGradient(0,0,2,0,0,14);g.addColorStop(0,'#303030');g.addColorStop(.75,'#909090');g.addColorStop(1,'#fff');c.fillStyle=g;c.beginPath();c.arc(0,0,14,0,7);c.fill();c.restore()}}})
 const golfMat=mat(0xffffff,{roughness:.2,bumpMap:dimples,bumpScale:1.6,map:paint(512,256,(c,w,h)=>{c.fillStyle='#f4f3ee';c.fillRect(0,0,w,h);c.fillStyle='#b01c1c';c.textAlign='center';c.font='900 30px Georgia';c.fillText('3',w*.25,h*.62);c.fillStyle='#1b2a55';c.font='italic 800 24px sans-serif';c.fillText('BIRDIE',w*.25,h*.5);for(let i=0;i<16;i++){c.fillStyle='#5b7a2e18';c.beginPath();c.arc(rand()*w,rand()*h,5+rand()*18,0,7);c.fill()}})})
 const golden=(1+sqrt(5))/2,centres=[]
 for(const a of [-1,1])for(const b of [-golden,golden])for(const v of [[0,a,b],[a,b,0],[b,0,a]])centres.push({v:v.map(q=>q/hypot(1,golden)),d:.9393,dark:true})
 for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){
   const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],[a,b,c]=[i,j,k].map(n=>centres[n].v)
   if(dot(a,b)>.4&&dot(b,c)>.4&&dot(a,c)>.4){const m=[0,1,2].map(n=>a[n]+b[n]+c[n]),l=hypot(...m);centres.push({v:m.map(q=>q/l),d:.9149})}
 }
 // Stitched panels: which face of a truncated icosahedron each point falls on.
 const leather=[]
 {
   const W=1024,H=512,dark=new Uint8Array(W*H),seam=new Float32Array(W*H)
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const t=(y+.5)/H*PI,f=(x+.5)/W*2*PI,X=-cos(f)*sin(t),Y=cos(t),Z=sin(f)*sin(t);let one=-9,two=-9,hit
     for(const c of centres){const q=(X*c.v[0]+Y*c.v[1]+Z*c.v[2])/c.d;if(q>one){two=one;one=q;hit=c}else if(q>two)two=q}
     dark[y*W+x]=hit.dark?1:0;seam[y*W+x]=min(1,(one-two)/.035)
   }
   const draw=(make,pixel)=>make(W,H,c=>{const data=c.createImageData(W,H);for(let i=0;i<W*H;i++){const v=pixel(i);data.data.set([v[0],v[1],v[2],255],i*4)}c.putImageData(data,0,0);if(make===paint){scuff(c,W,H,160,'#6b4a2c');for(let i=0;i<26;i++){c.fillStyle='#6b482418';c.beginPath();c.arc(rand()*W,rand()*H,10+rand()*50,0,7);c.fill()}}})
   const relief=draw(bumps,i=>{const v=255*sqrt(seam[i]);return [v,v,v]})
   for(const pale of [[236,234,226],[236,170,40]])leather.push(mat(0xffffff,{roughness:.42,bumpMap:relief,bumpScale:3,map:draw(paint,i=>{const k=.35+.65*min(1,seam[i]*2.4)-rand()*.05;return dark[i]?[26*k,27*k,31*k]:pale.map(v=>v*k)})}))
 }

 // ---- Garden odds and ends ---------------------------------------------------------------
 const bored=(()=>{
   const s=new T.Shape(),w=2.44,d=1.14,r=.08;s.moveTo(-w+r,-d);s.lineTo(w-r,-d);s.lineTo(w,-d+r);s.lineTo(w,d-r);s.lineTo(w-r,d);s.lineTo(-w+r,d);s.lineTo(-w,d-r);s.lineTo(-w,-d+r);s.closePath()
   for(const x of [-1.5,0,1.5]){const h=new T.Path();h.absarc(x,0,.4,0,2*PI,true);s.holes.push(h)}
   return new T.ExtrudeGeometry(s,{depth:1.48,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:16}).translate(0,0,-.74).rotateX(PI/2)
 })()
 const nursery=mat(0x1f2123,{roughness:.62}),lime=grain(mat(0xc9a98c,{roughness:1}),{scale:2,tone:.4,bump:.02})
 function pot({tint}){
   if(tint){turn(nursery,0,0,0,[[0,0],[.84,0],[.86,.05],[1.16,1.95],[1.27,1.97],[1.3,2.02],[1.3,2.2],[1.25,2.2],[1.24,2.06],[1.12,2.02],[.8,.12],[0,.12]],40);for(let i=0;i<20;i++)add(new T.BoxGeometry(.05,1.3,.05).rotateX(.16).translate(0,.9,.99),nursery,0,0,0,0,i*PI/10);return}
   turn(clay,0,0,0,[[0,0],[.82,0],[.87,.05],[1.12,1.4],[1.13,1.46],[1.29,1.47],[1.33,1.52],[1.34,2.12],[1.3,2.2],[1.2,2.2],[1.16,2.14],[1.1,1.5],[.78,.18],[0,.18]],48)
   turn(lime,0,0,0,[[.883,.09],[.93,.36],[.937,.36],[.888,.085]],48);cylinder(nursery,0,.185,0,.16,.01,16)
 }
 const enamels=[['#c9591a','#7f3209','SUNSET ORANGE'],['#23639c','#103a63','HARBOR BLUE']].map(([color,deep,name])=>[mat(new T.Color(color),{roughness:.28}),mat(0xffffff,{roughness:.55,map:paint(1024,384,(c,w,h)=>{
   c.fillStyle='#efe9db';c.fillRect(0,0,w,h);c.fillStyle=color;c.fillRect(0,0,w,96);c.fillStyle=deep;c.fillRect(0,96,w,9)
   for(const x of [170,680]){c.textAlign='left';c.fillStyle='#fff';c.font='900 62px sans-serif';c.fillText('YARD & DECK',x,70,400);c.fillStyle='#23262a';c.font='800 38px sans-serif';c.fillText('Exterior Gloss Enamel',x,156,400);c.fillStyle=color;c.fillRect(x,178,190,110);c.fillStyle='#23262a';c.font='800 24px sans-serif';c.fillText(name,x+204,208,190);c.font='600 18px sans-serif';c.fillText('One quart · 946 mL',x+204,238);lines(c,x+204,254,180,3,13,'#8a867c');lines(c,x,306,390,5,13,'#8a867c')}
   barcode(c,30,270,100,56);c.fillStyle=color;for(const [x,l,t] of [[420,250,26],[452,120,14],[930,300,22],[640,90,12]]){c.beginPath();c.roundRect(x,-10,t,l,t/2);c.fill()}scuff(c,w,h,40,'#6b5a42')
 })})])
 function paintTin({r,h,tint}){
   const [wet,label]=enamels[tint]
   turn(galvanised,0,0,0,[[0,.06],[r*.95,.06],[r*.96,0],[r,0],[r,.12],[r*.975,.14],[r*.975,h-.16],[r,h-.13],[r,h-.03],[r*.97,h],[r*.9,h],[r*.9,h-.1],[r*.82,h-.1],[r*.8,h-.03],[0,h-.03]],56)
   add(new T.CylinderGeometry(r*.985,r*.985,h*.74,56,1,true),label,0,h*.49,0)
   turn(wet,0,0,0,[[r*.9,h-.085],[r*.82,h-.085]],40);for(const [a,l] of [[.6,.7],[.85,.4],[2.4,.9],[4.4,.5]])add(new T.CapsuleGeometry(.1,l*h*.6,4,8).scale(1,1,.4),wet,sin(a)*r*1.0,h-.08-l*h*.3,cos(a)*r*1.0,0,a)
   for(const s of [-1,1])add(new T.CylinderGeometry(.16,.2,.12,16),steel,s*r,h*.8,0,0,0,PI/2);tube(steel,[[-r*1.04,h*.8,0],[-r*1.02,h*.5,r*.62],[0,h*.24,r*1.12],[r*1.02,h*.5,r*.62],[r*1.04,h*.8,0]],.045,36,6)
 }
 const clear=mat(0xd6ecf2,{roughness:.06,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}),sip=mat(0x9ccbd8,{roughness:.05,transparent:true,opacity:.45,depthWrite:false})
 const spring=mat(0xffffff,{roughness:.4,map:paint(1024,192,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0d5fa6');g.addColorStop(1,'#073a73');c.fillStyle=g;c.fillRect(0,0,w,h);for(const x of [0,512]){c.fillStyle='#e9f3f8';c.beginPath();c.moveTo(x+60,h);for(let i=0;i<9;i++)c.lineTo(x+60+i*45,h-(i%2?88:42)-rand()*26);c.lineTo(x+440,h);c.fill();c.fillStyle='#fff';c.textAlign='center';c.font='italic 900 64px Georgia';c.fillText('Ridge Spring',x+250,78,380);c.font='700 18px sans-serif';c.fillText('NATURAL SPRING WATER · 16.9 FL OZ',x+250,112,340)}barcode(c,450,126,56,34)})})
 function bottle({r,h}){
   const rows=[[0,.16],[r*.35,.14],[r*.6,.02],[r*.86,0],[r*.97,.16],[r,.4]]
   for(let i=0;i<5;i++)rows.push([r*.95,.5+i*.22],[r,.61+i*.22])
   rows.push([r*.96,h*.39],[r*.96,h*.62],[r,h*.65],[r*.94,h*.72],[r*.72,h*.8],[r*.42,h*.87],[r*.33,h*.9],[r*.33,h*.96])
   turn(clear,0,0,0,rows,32,9);turn(sip,0,0,0,[[0,.18],[r*.8,.1],[r*.92,.4],[r*.9,h*.3],[0,h*.3]],28)
   add(new T.CylinderGeometry(r*.968,r*.968,h*.22,36,1,true),spring,0,h*.505,0)
   turn(blue,0,0,0,[[r*.43,h*.905],[r*.43,h*.93],[r*.4,h*.935],[r*.4,h*.995],[r*.37,h],[0,h]],28);for(let i=0;i<24;i++)add(new T.BoxGeometry(.02,h*.055,.03).translate(0,h*.965,r*.4),blue,0,0,0,0,i*PI/12)
 }
 const pvc=mat(0xffffff,{roughness:.34,map:paint(256,1024,(c,w,h)=>{c.fillStyle='#e9e7df';c.fillRect(0,0,w,h);c.save();c.translate(150,h/2);c.rotate(-PI/2);c.fillStyle='#4a5a78';c.textAlign='center';c.font='700 30px monospace';c.fillText('1-1/2" SCH 40 PVC  ASTM D1785  330 PSI @ 73F',0,0,h-60);c.restore();scuff(c,w,h,60,'#7a5c3a');for(const y of [0,h-70]){const g=c.createLinearGradient(0,y,0,y+70);g.addColorStop(y?1:0,'#7a552e70');g.addColorStop(y?0:1,'#7a552e00');c.fillStyle=g;c.fillRect(0,y,w,70)}})})
 function pipe({r,h}){add(new T.CylinderGeometry(r,r,h,32,1,true),pvc,0,0,0);add(new T.CylinderGeometry(r*.84,r*.84,h,32,1,true).scale(-1,1,1),pvc,0,0,0);for(const s of [-1,1])add(new T.RingGeometry(r*.84,r,32),pvc,0,s*h/2,0,-s*PI/2)}
 function stick({r,h}){
   const path=[];for(let i=0;i<8;i++)path.push([.13*sin(i*1.9),(i/7-.5)*h,.11*cos(i*2.3)-.05])
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),36,1,10),p=g.attributes.position,q=g.parameters.path
   for(let i=0;i<p.count;i++){const v=floor(i/11)/36,c=q.getPointAt(v),k=r*(1.05-.5*v)*(1+.3*Math.exp(-(((v-.32)/.03)**2))+.25*Math.exp(-(((v-.66)/.03)**2))+.12*sin(i%11*2.6+v*30));p.setXYZ(i,c.x+(p.getX(i)-c.x)*k,c.y+(p.getY(i)-c.y)*k,c.z+(p.getZ(i)-c.z)*k)}
   for(let i=0,uv=g.attributes.uv;i<p.count;i++)uv.setXY(i,uv.getY(i)*.5,uv.getX(i)*h/7)
   g.computeVertexNormals();add(g,bark,0,0,0);rod(bark,[.05,-h*.17,0],[.5,h*.02,.22],r*.6,r*.25,8);rod(bark,[-.02,h*.16,0],[-.34,h*.34,-.12],r*.5,r*.18,8)
   cylinder(looks.board[0],path[0][0],-h/2-.002,path[0][2],r*.98,.02,10)
 }
 const foot=(k,rise)=>{const s=new T.Shape(),pts=[[-.62,3.1],[-1,2.5],[-.98,1.4],[-.78,.2],[-.95,-1],[-1.22,-2],[-1.02,-2.85],[-.35,-3.2],[.5,-3.12],[1.12,-2.5],[1.28,-1.5],[1.12,-.3],[1.02,1.2],[1.05,2.4],[.66,3.1],[0,3.24]].map(([x,z])=>new T.Vector2(x*k,-z*k));s.setFromPoints(new T.SplineCurve([...pts,pts[0]]).getPoints(60));return new T.ExtrudeGeometry(s,{depth:rise-.08,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2}).translate(0,0,-rise/2+.04).rotateX(-PI/2)}
 const soles=[0x23807c,0xb8465a].map(c=>grain(mat(c,{roughness:.95}),{scale:6,tone:.2,bump:.03})),midsole=grain(mat(0xe7e0d2,{roughness:.9}),{scale:5,tone:.24,bump:.02})
 function sandal({tint}){
   add(foot(1,.26),midsole,0,-.16,0);add(foot(.985,.24),soles[tint],0,.09,0)
   for(let i=0;i<13;i++)add(new T.BoxGeometry(1.5-abs(i-6)*.05,.03,.05),soles[tint],0,.22,-2.4+i*.42)
   // Flat webbing from the toe post to both sides.
   for(const s of [-1,1]){
     const curve=new T.CatmullRomCurve3([[0,.2,-1.75],[s*.32,.78,-1.35],[s*.86,.86,-.4],[s*1.08,.16,.75]].map(v=>new T.Vector3(...v))),g=new T.TubeGeometry(curve,28,1,8),p=g.attributes.position
     for(let i=0;i<p.count;i++){const v=floor(i/9)/28,c=curve.getPointAt(v),f=.09+.16*sin(v*PI*.62+.3);p.setXYZ(i,c.x+(p.getX(i)-c.x)*f*.7,c.y+(p.getY(i)-c.y)*.06,c.z+(p.getZ(i)-c.z)*f)}
     g.computeVertexNormals();add(g,black,0,0,0)
   }
   cylinder(black,0,.3,-1.75,.07,.3,12)
 }
 const cloths=[0xc9441a,0xd6a015].map(c=>grain(mat(c,{side:T.DoubleSide,roughness:.85}),{scale:9,tone:.12,bump:.01}))
 function flag({tint,h}){
   cylinder(steel,0,h/2,0,.04,h,8);const g=new T.PlaneGeometry(1,1,12,8),p=g.attributes.position
   for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getY(i);p.setXYZ(i,u*1.75,-.55+v*1.1*(1-u*.94)+.04*sin(u*8),.13*sin(u*6.2+v*1.4)*u)}
   g.computeVertexNormals();add(g,cloths[tint],.03,h-.04,0);cylinder(cloths[tint],0,h-.59,0,.065,1.1,10)
 }
 const coneMat=grain(mat(0xe04a12,{roughness:.5}),{scale:3,tone:.14,bump:.008}),reflective=mat(0xe8e8e2,{roughness:.3,metalness:.2})
 function cone(){
   const s=1.15,base=new T.Shape(),w=.43*s,c=.1;base.moveTo(-w+c,-w);base.lineTo(w-c,-w);base.lineTo(w,-w+c);base.lineTo(w,w-c);base.lineTo(w-c,w);base.lineTo(-w+c,w);base.lineTo(-w,w-c);base.lineTo(-w,-w+c);base.closePath()
   add(new T.ExtrudeGeometry(base,{depth:.07,bevelEnabled:true,bevelSize:.015,bevelThickness:.02,bevelSegments:1}).rotateX(-PI/2),black,0,.02,0)
   turn(coneMat,0,0,0,[[.35*s,.1],[.325*s,.17],[.3*s,.2],[.082*s,1.33*s],[.07*s,1.39*s],[.045*s,1.39*s],[.04*s,1.3*s]],28)
   turn(reflective,0,0,0,[[.247*s,.56*s],[.193*s,.82*s]],28);turn(reflective,0,0,0,[[.158*s,.99*s],[.128*s,1.14*s]],28)
 }
 return {
   cone,soda,battery,radio,driver,tennis,pot,paint:paintTin,bottle,pipe,stick,sandal,flag,
   golf:({r})=>add(sphere(r),golfMat,0,0,0),soccer:({r,tint})=>add(sphere(r,56,36),leather[tint],0,0,0),
   duck:({tint})=>add(shape('duck'+tint,()=>duckShape(!!tint)).clone(),glossy,0,0,0),
   bone:()=>add(shape('bone',boneShape).clone(),moulded,0,0,0),
   brick:({tint})=>add(bored.clone(),looks.brick[tint],0,0,0),
   flamingo(){add(shape('flamingo',flamingoShape).clone(),glossy,0,0,0);for(const s of [-1,1])tube(steel,[[s*.22,0,0],[s*.23,2.4,.02],[s*.25,4.1,.05]],.055,10,8)}
 }
}
