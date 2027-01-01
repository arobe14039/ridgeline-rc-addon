// The Crumb Bowl, the football ground for cars on the Kitchen's floor: one ball, two goals, first to five. Red plays toward +x. The
// room's server moves the ball and counts. From ridgeline-unreal, Kitchen/RidgeFootball.cpp and scripts/kitchen/export/room/bowlway.mjs.
// Web axes, metres. No renderer or DOM imports.
const {min,max,abs,hypot,sin,cos,sqrt,atan2,ceil,PI}=Math
// Since 56 there the ground is 60.4 x 39.2 m, with round corners: north, south-east, south-west.
export const PITCH={x:185.2,y:-28,z:111.8,long:30.2,wide:19.6,corners:{n:11.5,se:9,sw:2.6},foot:2.4,wall:4,goal:7.5,high:5.4,deep:4.1},FIRST=5
export const ball={kind:'fruit',r:1.1,mass:1.2,x:PITCH.x,y:PITCH.y+1.1,z:PITCH.z,bounce:.12,friction:.9,drag:[.01,.03],inertia:1}
export const SCORE={x:201.5,z:89.3,y:[-12.4,-15.8],half:7.6,r:1}
const {x:cx,y:F,z:cz,long:A,wide:B,corners:{n:RN,se:RE,sw:RW}}=PITCH,X0=cx-A,X1=cx+A,Z0=cz-B,Z1=cz+B,G=PITCH.goal
// A hump for cars in the gate, in the south-west, so that the ball stays inside.
const GATE={half:10.5,z0:cz+G+1.9,z1:cz+G+7.9,top:2.3}
// The boards' inner edge, two runs: from goal to goal along the north, and from the gate to the east goal. Outward is to the right.
const arc=(x,z,a,r)=>{const n=ceil(PI/2/min(.14,1.2/r));return Array.from({length:n+1},(_,i)=>{const t=a-PI/2*i/n;return [x+r*cos(t),z+r*sin(t)]})}
const g=G+.35,RUNS=[[[X1,cz-g],...arc(X1-RN,Z0+RN,0,RN),...arc(X0+RN,Z0+RN,-PI/2,RN),[X0,cz-g]],[[X0,GATE.z1+1.3],...arc(X0+RW,Z1-RW,PI,RW),...arc(X1-RE,Z1-RE,PI/2,RE),[X1,cz+g]]]
const pieces=RUNS.flatMap(run=>run.slice(1).map((b,i)=>[run[i],b])).filter(([a,b])=>hypot(b[0]-a[0],b[1]-a[1])>.01)
const slope=(t,e)=>{t=max(0,min(1,t));const k=1/(1-e);return t<e?k*t*t/(2*e):t>1-e?1-k*(1-t)**2/(2*e):k*(t-e/2)}
const gate=(x,z)=>abs(x-X0)<GATE.half&&z>GATE.z0&&z<GATE.z1?GATE.top*slope(1-abs(x-X0)/GATE.half,.4):0
// The floor and the boards' round feet.
export function floorAt(x,z){
 let d=99;for(const [[ax,az],[bx,bz]] of pieces){const ux=bx-ax,uz=bz-az,t=max(0,min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz)));d=min(d,hypot(x-ax-t*ux,z-az-t*uz))}
 const f=PITCH.foot,foot=d<f?f-sqrt(max(0,f*f-(f-d)**2)):0
 return F+max(foot,gate(x,z))
}
const box=(x,y,z,w,h,d,turn=0)=>({x,y:F+y,z,half:[w,h,d],turn,pitch:0})
// ---- The dome: nobody and no ball gets out over the boards. Never drawn. Straight up from the boards' rim to 8 m, then in to a flat top.
export const DOME={rim:PITCH.wall-.25,up:8,top:14.3,in:.42,gate:7.3}
const BAR=PITCH.high+.3
// For the ball: faces that look inward, as {P,I}, behind the strings of both goals too.
export function dome(){
 const P=[],I=[],D=DOME,ring=[],N=9,quad=(a,b,c,d)=>{const o=P.length/3;P.push(...a,...b,...c,...d);I.push(o,o+1,o+2,o,o+2,o+3)},out=(p,s,y)=>[p[0]+(cx-p[0])*s,F+y,p[1]+(cz-p[1])*s]
 const go=(pts,y)=>{for(const p of pts){const l=ring.at(-1);if(l&&hypot(l[0][0]-p[0],l[0][1]-p[1])<.01)l[1]=y;else ring.push([p,y])}}
 go(RUNS[0],D.rim);go([[X0,cz-g],[X0,cz+g]],BAR);go([[X0,cz+g],[X0,GATE.z0-.05]],0);go([[X0,GATE.z0-.05],[X0,GATE.z1+.25]],D.gate);go([[X0,GATE.z1+.25],[X0,GATE.z1+1.3]],0);go(RUNS[1],D.rim);go([[X1,cz+g],[X1,cz-g]],BAR)
 const prof=Array.from({length:N+1},(_,i)=>{const a=i/N*PI/2;return [D.in*(1-cos(a)),D.up+(D.top-D.up)*sin(a)]})
 for(let i=0;i<ring.length-1;i++){const [p,y]=ring[i],[q]=ring[i+1];if(hypot(p[0]-q[0],p[1]-q[1])<.005)continue
  quad(out(p,0,y),out(p,0,D.up),out(q,0,D.up),out(q,0,y));for(let k=0;k<N;k++)quad(out(p,...prof[k]),out(p,...prof[k+1]),out(q,...prof[k+1]),out(q,...prof[k]))
  const o=P.length/3;P.push(...out(p,D.in,D.top),cx,F+D.top,cz,...out(q,D.in,D.top));I.push(o,o+1,o+2)}
 for(const s of [-1,1]){const x=cx+s*A,b=x+s*(PITCH.deep-.15),z0=cz-g+.15,z1=cz+g-.15,low=3.5,w=(...q)=>quad(...(s>0?q:[q[0],q[3],q[2],q[1]]))
  w([b,F,z0],[b,F,z1],[b,F+low,z1],[b,F+low,z0]);w([x,F+BAR-.1,z0],[b,F+low,z0],[b,F+low,z1],[x,F+BAR-.1,z1]);w([x,F,z0],[b,F,z0],[b,F+low,z0],[x,F+BAR-.1,z0]);w([x,F,z1],[x,F+BAR-.1,z1],[b,F+low,z1],[b,F,z1])}
 return {P,I}
}
// For a car: how far a point is beyond the dome, negative inside, if it may not pass there. `net`: the car itself is in a goal.
const DEEP=PITCH.deep-.15,inNet=p=>abs(p.x-cx)>=A&&abs(p.x-cx)<A+DEEP&&abs(p.z-cz)<g&&p.y<F+BAR
function beyond(x,y,z,net){
 const u=y-F,dx=x-cx,dz=z-cz,past=abs(dx)-A
 if(net&&past>0)return max(past-DEEP,abs(dz)-g+.15,u-BAR+.1+(BAR-3.6)*past/DEEP)
 if(u<DOME.rim||abs(dx)>A-2&&(abs(dz)<g&&u<BAR||dx<0&&z>GATE.z0&&z<GATE.z1+.25&&u<DOME.gate))return -1
 const k=max(0,min(.999,(u-DOME.up)/(DOME.top-DOME.up))),s=1-DOME.in*(1-sqrt(1-k*k)),r=dz<0?RN:dx<0?RW:RE
 const a=abs(dx)/s-A+r,b=abs(dz)/s-B+r
 return max((hypot(max(a,0),max(b,0))+min(max(a,b),0)-r)*s,u-DOME.top)
}
const inside=new WeakMap(),tip={x:0,y:0,z:0}
// Keeps a car in that is in, and lets in whoever comes from outside or falls from above. Smooth, a little springy. Planes and helicopters never feel it.
export function holdUnder(rig,b){
 const {p,v,q,model}=rig;if(model.body==='plane'||model.body==='heli')return 0
 const net=inNet(p),here=net||p.y<F+DOME.top&&abs(p.x-cx)<A&&abs(p.z-cz)<B&&(p.y<F+DOME.rim||beyond(p.x,p.y,p.z,net)<0)
 if(!here){const w=inside.get(rig);if(!w||p.y<F+BAR||hypot(p.x-w[0],p.y-w[1],p.z-w[2])>2){inside.delete(rig);return 0}}
 let hard=0,out=0
 for(const sx of [-b.w,b.w])for(const sy of [b.low,b.high])for(const sz of [-b.front,b.rear]){
  const tx=2*(q.y*sz-q.z*sy),ty=2*(q.z*sx-q.x*sz),tz=2*(q.x*sy-q.y*sx)
  tip.x=p.x+sx+q.w*tx+q.y*tz-q.z*ty;tip.y=p.y+sy+q.w*ty+q.z*tx-q.x*tz;tip.z=p.z+sz+q.w*tz+q.x*ty-q.y*tx
  const d=beyond(tip.x,tip.y,tip.z,net);if(d<=0)continue
  out=max(out,d);if(!inside.has(rig))continue
  const e=.05;let nx=beyond(tip.x+e,tip.y,tip.z,net)-d,ny=beyond(tip.x,tip.y+e,tip.z,net)-d,nz=beyond(tip.x,tip.y,tip.z+e,net)-d;const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
  const far=min(d*e/l,d,.6);p.x-=nx*far;p.y-=ny*far;p.z-=nz*far
  const into=v.x*nx+v.y*ny+v.z*nz;if(into>0){hard=max(hard,into);const k=into*1.15;v.x-=nx*k;v.y-=ny*k;v.z-=nz*k}
 }
 // Under it as a whole for the first time: from now on it stays.
 const w=inside.get(rig);if(w){w[0]=p.x;w[1]=p.y;w[2]=p.z}else if(!out)inside.set(rig,[p.x,p.y,p.z])
 return hard
}
export const boards=[...pieces.map(([[ax,az],[bx,bz]])=>{const l=hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l;return box((ax+bx)/2+nx*.4,2.2,(az+bz)/2+nz*.4,l/2+.05,2.2,.4,atan2(-(bz-az),bx-ax))}),
 // Posts, sides, back and roof of the goals, and the pane in the gate, for the ball alone.
 ...[-1,1].flatMap(s=>{const x=cx+s*(A+PITCH.deep/2),w=PITCH.deep/2;return [...[-1,1].map(k=>box(x,2.7,cz+k*(G+.25),w,2.7,.25)),box(cx+s*(A+PITCH.deep+.25),2.7,cz,.25,2.7,G+.5),box(x,PITCH.high+.2,cz,w+.2,.2,G+.5)]}),
 box(X0-1.3,3.8,(GATE.z0+GATE.z1)/2,.1,4,(GATE.z1-GATE.z0)/2+.2)]
// Two oven gloves that slide before the goals, by the clock all players share (moverdata.js).
const GLOVES=[[X0+6,0],[X1-6,.37]]
export const GLOVE=[.55,1.46,1.04]
export const gloveAt=(i,t)=>[GLOVES[i][0],F+.05+GLOVE[1],cz+(i?.3:-.3)+4*sin(2*PI*(t/5.6-GLOVES[i][1]))]
// ---- Goals: 2.8 s from one to the next kick-off, twice that after the fifth ---------------------
export function createScore(){
 const goals=[0,0];let scored=false,won=false,wait=0,out=0,alone=0
 return {goals,get won(){return won},
   // Returns 'goal', 'win', 'home' (the ball goes back to the middle) or ''.
   step([x,y,z],near,dt){
     const dx=x-cx,dz=z-cz,inside=abs(dx)<A+1&&abs(dz)<B+.6
     alone=near?0:alone+dt;if(alone>60){goals.fill(0);won=false}
     if(scored){if((wait-=dt)>0)return '';if(won){goals.fill(0);won=false}scored=false;return 'home'}
     if(abs(dx)>A+1.3&&abs(dx)<A+7&&abs(dz)<G&&y-F<PITCH.high){
       const side=dx>0?0:1;goals[side]++;scored=true;won=goals[side]>=FIRST;wait=won?5.6:2.8;out=0;return won?'win':'goal'}
     if(inside)out=0;else if((out+=dt)>3){out=0;return 'home'}
     return ''
   }}
}
export const words=(goals,win)=>win?(goals[0]>goals[1]?'Red':'Blue')+' wins '+max(...goals)+' : '+min(...goals)+'!':'Goal! Red '+goals[0]+' : '+goals[1]+' Blue'
// ---- What the server keeps --------------------------------------------------------------------
export function createBowl({who,cars,news,world,clock=()=>Date.now()/1000%43200}){
 const score=createScore();let physics=null,making=false,empty=0,row=[ball.x,ball.y,ball.z,0,0,0,1],push=[0,0,0]
 const far=s=>hypot(s.state[1]-cx,s.state[7]-F,s.state[2]-cz)
 return {
   get row(){return row},get goals(){return score.goals},get real(){return !!physics},push(x,y,z){push[0]+=x;push[1]+=y;push[2]+=z},
   tick(dt){
     const there=who().filter(s=>far(s)<90)
     if(there.length){empty=0;if(!physics&&!making){making=true;world().then(w=>{making=false;physics=w},e=>{console.error('No physics for the ball',e)})}}
     else if(physics&&(empty+=dt)>20){physics.dispose();physics=null;row=[ball.x,ball.y,ball.z,0,0,0,1]}
     if(physics){
       if(push.some(Boolean))physics.push(0,...push)
       try{for(const i of [0,1])physics.gate(i,...gloveAt(i,clock()+dt),dt);physics.step(new Set(cars().filter(s=>far(s)<45)),dt);row=physics.snapshot()[0]}
       catch(e){console.error('The ball stopped',e);physics.dispose();physics=null}
     }
     push=[0,0,0]
     const what=score.step(row,there.length>0,dt)
     if(what==='home')physics?.home(0)
     else if(what)news(what,there.map(s=>s.id))
   },
   dispose(){physics?.dispose();physics=null}
 }
}
