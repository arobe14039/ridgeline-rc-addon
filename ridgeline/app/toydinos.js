// The dinosaurs of toybox.js: painted toys with clean shapes. Heads look toward -x.
import * as T from './node_modules/three/build/three.module.js'
import {loft} from './loft.js'
const {PI,sin,cos}=Math
const pair=f=>{f(-1);f(1)}

// ---- Hides, painted by hand: across is along the body, down is from back to belly --------
let seed=5
const rand=()=>(seed=seed*16807%2147483647)/2147483647
function coat(c,w,h,{back,side,belly,mark,edge=.7,marks=[],speckle}){
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,back);g.addColorStop(edge*.75,side);c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<46;i++){c.fillStyle=speckle;c.globalAlpha=.35;c.beginPath();c.ellipse(rand()*w,rand()*h*edge*.9,3+rand()*5,2+rand()*4,0,0,7);c.fill()}
 c.globalAlpha=1;c.fillStyle=mark
 // Stripes come down from the back to a soft point.
 for(const [u,deep,wide,bend=0] of marks){const x=u*w,d=deep*h,a=wide*w/2;c.beginPath();c.moveTo(x-a,-2);c.bezierCurveTo(x-a*.9,d*.5,x+bend*w-a*.4,d*.8,x+bend*w,d);c.bezierCurveTo(x+bend*w+a*.5,d*.8,x+a*1.1,d*.5,x+a,-2);c.fill()}
 if(belly){c.fillStyle=belly;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=8)c.lineTo(x,h*edge+4*sin(x*.05));c.lineTo(w,h);c.fill()
   c.strokeStyle='#00000018';c.lineWidth=3;for(let x=10;x<w;x+=17){c.beginPath();c.moveTo(x,h*edge+8);c.lineTo(x+3,h);c.stroke()}}
}
const green={back:'#2c6e5c',side:'#4f9c6c',belly:'#ead9a0',mark:'#1f4f4b',speckle:'#2f7a61'},rust={back:'#b94f2c',side:'#dd7f45',belly:'#f0dcae',mark:'#8a3524',speckle:'#c3623a'}
export const skins={
 trex:(c,w,h)=>coat(c,w,h,{...green,edge:.7,marks:[.1,.17,.24,.31,.38,.46,.54,.62,.7,.78,.86].map((u,i)=>[u,.36+.13*(i%2),.03,.012])}),
 trexlimb:(c,w,h)=>coat(c,w,h,{...green,belly:null,marks:[[.12,.8,.06],[.26,.65,.05],[.4,.5,.045]]}),
 tri:(c,w,h)=>coat(c,w,h,{...rust,edge:.74,marks:[.14,.25,.36,.47,.58,.69,.8].map((u,i)=>[u,.34+.12*(i%2),.045])}),
 trilimb:(c,w,h)=>coat(c,w,h,{...rust,belly:null,marks:[]}),
 // A fan: across goes round it, down goes from the rim to the head.
 frill(c,w,h){c.fillStyle='#dd7f45';c.fillRect(0,0,w,h);c.fillStyle='#2f8f8a';c.fillRect(0,h*.1,w,h*.16);c.fillStyle='#f0dcae';for(let i=0;i<7;i++){c.beginPath();c.ellipse((i+.5)*w/7,h*.48,w*.043,h*.13,0,0,7);c.fill()}}
}
const cone=(k,paint,x,y,z,r,h,rx,rz,n=10)=>k.add(new T.ConeGeometry(r,h,n).translate(0,h/2,0),paint,x,y,z,rx,0,rz)
// An eye with a dark pupil and a light in it, under a heavy lid.
function eye(k,x,y,z,r,s,hide){
 k.add(new T.SphereGeometry(r,16,12),'sun',x,y,z);k.add(new T.SphereGeometry(r*.62,12,10),'black',x-r*.28,y,z+s*r*.52);k.add(new T.SphereGeometry(r*.17,8,6),'white',x-r*.5,y+r*.4,z+s*r*.95)
 k.add(loft([[x+r*2.4,y+r*.9,z-s*r*.2,r*.3,r*.2],[x+r*.6,y+r*1.05,z+s*r*.1,r*.72,r*.36],[x-r*1.3,y+r*.72,z+s*r*.1,r*.5,r*.26]],{n:10,rings:4}),hide)
}
function foot(k,hide,x,z,{r,toes,long,claw,back}){
 for(const a of toes){
   const c=cos(a),s=sin(a),at=d=>[x-c*d,z+s*d]
   const [x1,z1]=at(long*.5),[x2,z2]=at(long)
   k.add(loft([[x,r*1.05,z,r*.62,r*.7],[x1,r*.72,z1,r*.46,r*.5],[x2,r*.42,z2,r*.34,r*.36]],{n:10,rings:4,side:[s,0,c]}),hide)
   const g=new T.ConeGeometry(r*.24,claw,9).translate(0,claw/2,0).rotateZ(PI/2+.3).rotateY(a);k.add(g,'cream',at(long*1.02)[0],r*.42,at(long*1.02)[1])
 }
 if(back)cone(k,'cream',x+r*.7,r*.9,z,r*.2,claw*.8,0,-PI/2-.5)
}
export function trex(k){
 // Tail, body and neck in one piece.
 k.add(loft([[4.12,2.62,.1,.02,.02],[3.5,2.4,.12,.1,.11],[2.7,2.2,.1,.22,.25],[1.8,2.08,.04,.38,.44],[.9,2.08,0,.58,.68],[.1,2.12,0,.72,.84],[-.75,2.2,0,.68,.8],[-1.4,2.44,0,.52,.64],[-1.95,2.82,0,.4,.52],[-2.4,3.12,0,.38,.42]],{n:28,rings:6}),'trex')
 // Skull: a deep cheek and a square snout, then the jaw below it.
 k.add(loft([[-1.98,3.2,0,.2,.24],[-2.2,3.22,0,.42,.42,2.4],[-2.6,3.24,0,.5,.42,2.8],[-3,3.2,0,.41,.33,3],[-3.5,3.14,0,.35,.29,3],[-3.9,3.1,0,.3,.24,3],[-4.08,3.06,0,.16,.12,2.4]],{n:24,rings:5}),'trexlimb')
 k.add(loft([[-2.12,2.96,0,.3,.24],[-2.45,2.78,0,.38,.2,2.6],[-2.95,2.62,0,.31,.14,2.8],[-3.45,2.54,0,.26,.12,2.8],[-3.76,2.52,0,.13,.08]],{n:20,rings:5}),'trexlimb')
 k.add(loft([[-2.3,2.93,0,.3,.1],[-2.9,2.87,0,.26,.1],[-3.1,2.88,0,.2,.06]],{n:12,rings:4}),'rose');k.add(loft([[-2.5,2.84,0,.16,.05],[-3.1,2.72,0,.15,.05],[-3.5,2.72,0,.08,.03]],{n:10,rings:4}),'red')
 pair(s=>{
   for(let i=0;i<8;i++){const u=i/7,x=-2.95-u*.98;cone(k,'cream',x,2.96-.02*i*.3,s*(.36-.1*u),.045,.13+.05*(i%2),PI,0,7)}
   for(let i=0;i<6;i++){const u=i/5;cone(k,'cream',-2.98-u*.62,2.68-.05*u,s*(.27-.08*u),.036,.12,0,0,7)}
   eye(k,-2.72,3.42,s*.4,.12,s,'trexlimb');k.add(new T.SphereGeometry(.045,8,6),'night',-3.9,3.22,s*.2)
   // Legs in mid-step.
   const d=s>0?-.42:.36,z=s*.78
   k.add(loft([[.42,2.2,s*.46,.3,.34],[.22+d*.2,1.85,s*.64,.34,.52],[-.12+d*.6,1.42,z,.25,.36],[-.24+d*.9,1.16,z,.2,.25],[.12+d,.86,z,.15,.18],[.36+d,.56,z,.13,.15],[.2+d,.3,z,.15,.16],[.06+d,.16,z,.17,.14]],{n:18,rings:4}),'trexlimb')
   foot(k,'trexlimb',.08+d,z,{r:.2,toes:[-.5,0,.5],long:.52,claw:.2,back:true})
   k.add(loft([[-1.28,2.2,s*.42,.14,.18],[-1.2,1.94,s*.58,.12,.14],[-1.16,1.76,s*.6,.09,.1],[-1.42,1.6,s*.58,.075,.08],[-1.56,1.56,s*.57,.07,.07]],{n:12,rings:4}),'trexlimb')
   for(const b of [-1,1])k.add(new T.ConeGeometry(.035,.17,7).translate(0,.085,0).rotateZ(PI/2+.5),'cream',-1.58,1.55,s*.57+b*.045)
 })
 // Plates along the back, largest over the hips.
 const spine=[[-1.85,3.28],[-1.45,3.03],[-1.02,2.95],[-.55,2.97],[-.05,2.95],[.45,2.85],[.95,2.72],[1.45,2.6],[1.95,2.48],[2.42,2.42],[2.86,2.42],[3.26,2.45]]
 spine.forEach(([x,y],i)=>{const r=.1+.11*sin((i+1)/13*PI);k.add(new T.CylinderGeometry(.02,r,r*1.7,4,1).scale(1,1,.38).translate(0,r*.62,0),'mustard',x,y,.02+.008*i,0,0,-.35)})
 return 1
}
export function triceratops(k){
 k.add(loft([[1.98,.7,0,.02,.02],[1.6,.82,0,.1,.12],[1.15,1.05,0,.26,.3],[.6,1.22,0,.52,.55],[0,1.26,0,.64,.62],[-.55,1.24,0,.55,.56],[-.95,1.3,0,.4,.42],[-1.2,1.36,0,.34,.34]],{n:26,rings:6}),'tri')
 // Head low, with a beak.
 k.add(loft([[-.95,1.42,0,.28,.3],[-1.25,1.38,0,.4,.38],[-1.55,1.26,0,.34,.32],[-1.85,1.1,0,.22,.24],[-2.05,.96,0,.12,.17]],{n:20,rings:5}),'trilimb')
 k.add(loft([[-1.9,1.12,0,.17,.17],[-2.12,.98,0,.11,.14],[-2.22,.8,0,.03,.05]],{n:14,rings:4}),'cream')
 k.add(loft([[-1.4,1.0,0,.22,.12],[-1.8,.86,0,.15,.09],[-2.04,.78,0,.06,.05]],{n:14,rings:4}),'trilimb')
 // The frill: a thick curved fan with studs round its rim.
 const at=(a,q)=>{const r=.3+q*.66;return [-1.08+q*.34-.1*cos(a)*q,1.42+cos(a)*r*.98,sin(a)*r]},N=30,A=2.05,pos=[],uv=[],index=[]
 for(const back of [0,1])for(let i=0;i<=N;i++)for(let j=0;j<=5;j++){const a=-A+2*A*i/N,q=j/5,[x,y,z]=at(a,q);pos.push(x+(back?.09-.05*q:0),y,z);uv.push(i/N,q)}
 const R=6,S=(N+1)*R,f=(a,b,c)=>index.push(a,b,c)
 for(let i=0;i<N;i++){for(let j=0;j<5;j++){const p=i*R+j;f(p,p+1,p+R);f(p+1,p+R+1,p+R);f(S+p,S+p+R,S+p+1);f(S+p+1,S+p+R,S+p+R+1)}const p=i*R+5;f(p,S+p,p+R);f(S+p,S+p+R,p+R)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();k.add(g,'frill')
 for(let i=0;i<13;i++){const a=-A+.08+(2*A-.16)*i/12,[x,y,z]=at(a,1);k.add(new T.ConeGeometry(.085,.2,9).translate(0,.06,0).rotateX(a),'cream',x+.03,y,z)}
 pair(s=>{
   // Horns bend forward and up.
   k.add(loft([[-1.42,1.52,s*.2,.1,.1],[-1.66,1.78,s*.27,.078,.078],[-1.98,1.96,s*.31,.05,.05],[-2.3,2.04,s*.32,.008,.008]],{n:12,rings:4}),'cream')
   eye(k,-1.52,1.38,s*.31,.072,s,'trilimb');k.add(new T.SphereGeometry(.03,8,6),'night',-1.98,1.1,s*.13)
   for(const [x,y,r,step] of [[-.52,1.1,.25,s*.1],[.66,1.12,.3,-s*.12]]){
     const z=s*.42
     k.add(loft([[x,y+.1,s*.3,r*.8,r*1.1],[x+step*.4,y-.28,z,r*.78,r*.98],[x+step,.46,z,r*.6,r*.68],[x+step,.2,z,r*.66,r*.72],[x+step,.02,z,r*.72,r*.8]],{n:16,rings:4}),'trilimb')
     for(const a of [-.55,0,.55])k.add(new T.SphereGeometry(.07,10,8).scale(1,.9,1),'cream',x+step-cos(a)*r*.74,.07,z+sin(a)*r*.7)
   }
 })
 cone(k,'cream',-1.86,1.24,0,.075,.26,0,.45,10)
 return 1.0
}
