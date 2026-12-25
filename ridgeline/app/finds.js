// The loose things in the Backyard: RC gear, drinks, balls and garden odds and
// ends. Contact shapes for them are in yard.js.
const {sin,cos,PI,abs,max,min,hypot,sqrt,floor,acos,atan2}=Math
export function finds({T,add,box,cylinder,ball,tube,rod,turn,mat,grain,paint,bumps,rand,looks,saw,rubber,screw,steel,RoundedBoxGeometry}){
 const black=mat(0x17181b,{roughness:.55}),red=mat(0xb3241c,{roughness:.45}),blue=mat(0x1d5d9e,{roughness:.4}),white=mat(0xe9e5da,{roughness:.5}),brass=mat(0xc79a45,{metalness:.85,roughness:.3})
 const barcode=(c,x,y,w,h)=>{c.fillStyle='#fff';c.fillRect(x-5,y-5,w+10,h+16);c.fillStyle='#111';for(let u=0;u<w;){const t=1+rand()*3;c.fillRect(x+u,y,t,h);u+=t+1+rand()*3};c.font='9px sans-serif';c.textAlign='left';c.fillText('0 48172 60391 5',x,y+h+9)}
 const lines=(c,x,y,w,n,gap,color)=>{c.fillStyle=color;for(let i=0;i<n;i++)c.fillRect(x,y+i*gap,w*(.6+rand()*.4),gap*.38)}
 const scuff=(c,w,h,n,color)=>{for(let i=0;i<n;i++){c.strokeStyle=color+floor(20+rand()*60).toString(16);c.lineWidth=.6+rand()*1.6;c.beginPath();const x=rand()*w,y=rand()*h;c.moveTo(x,y);c.lineTo(x+(rand()-.5)*46,y+(rand()-.5)*18);c.stroke()}}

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
 // ---- Garden odds and ends ---------------------------------------------------------------
 const bored=(()=>{
   const s=new T.Shape(),w=2.44,d=1.14,r=.08;s.moveTo(-w+r,-d);s.lineTo(w-r,-d);s.lineTo(w,-d+r);s.lineTo(w,d-r);s.lineTo(w-r,d);s.lineTo(-w+r,d);s.lineTo(-w,d-r);s.lineTo(-w,-d+r);s.closePath()
   for(const x of [-1.5,0,1.5]){const h=new T.Path();h.absarc(x,0,.4,0,2*PI,true);s.holes.push(h)}
   return new T.ExtrudeGeometry(s,{depth:1.48,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:16}).translate(0,0,-.74).rotateX(PI/2)
 })()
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
 return {cone,battery,tennis,flag,brick:({tint})=>add(saw(bored.clone(),5,1.6,2.4,floor(rand()*8),5.2),looks.brick[tint],0,0,0)}
}
