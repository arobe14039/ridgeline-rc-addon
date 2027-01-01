// The Crumb Bowl, the football ground for cars on the Kitchen's floor: one ball, two goals, first to five. Red plays toward +x. The
// room's server moves the ball and counts. From ridgeline-unreal, Kitchen/RidgeFootball.cpp and scripts/kitchen/export/room/bowlway.mjs.
// Web axes, metres. No renderer or DOM imports.
const {min,max,abs,hypot,sin,cos,sqrt,atan2,PI}=Math
export const PITCH={x:186,y:-28,z:111.5,long:28,wide:13,corner:7,foot:2.4,wall:4,goal:5.5,high:5.4,deep:4.6},FIRST=5
export const ball={kind:'fruit',r:1.3,mass:.6,x:PITCH.x,y:PITCH.y+1.3,z:PITCH.z,bounce:.42,friction:.6,drag:[.05,.12],inertia:1.6}
export const SCORE={x:186,z:127.1,y:[-12.4,-15.8],half:7.6,r:1}
const {x:cx,y:F,z:cz,long:A,wide:B,corner:R}=PITCH,X0=cx-A,X1=cx+A,Z0=cz-B,Z1=cz+B,G=PITCH.goal
// The boards, two runs of them: from goal to goal along the north, and from the gate in the south-west corner to the east goal.
const arc=(x,z,a)=>Array.from({length:9},(_,i)=>a-i*PI/16).map(t=>[x+R*cos(t),z+R*sin(t)])
const RUNS=[[[X1,cz-G-.35],...arc(X1-R,Z0+R,0),...arc(X0+R,Z0+R,-PI/2),[X0,cz-G-.35]],[[X0+1,Z1],...arc(X1-R,Z1-R,PI/2),[X1,cz+G+.35]]]
const pieces=RUNS.flatMap(run=>run.slice(1).map((b,i)=>[run[i],b])).filter(([a,b])=>hypot(b[0]-a[0],b[1]-a[1])>.01)
// A hump for cars, so that the ball stays inside.
const slope=(t,e)=>{t=max(0,min(1,t));const k=1/(1-e);return t<e?k*t*t/(2*e):t>1-e?1-k*(1-t)**2/(2*e):k*(t-e/2)}
const gate=(x,z)=>abs(x-X0)<11.5&&z>cz+G+.75&&z<Z1+.8?2.3*slope(1-abs(x-X0)/11.5,.4):0
// The floor and the boards' round feet.
export function floorAt(x,z){
 let d=99;for(const [[ax,az],[bx,bz]] of pieces){const ux=bx-ax,uz=bz-az,t=max(0,min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz)));d=min(d,hypot(x-ax-t*ux,z-az-t*uz))}
 const f=PITCH.foot,foot=d<f?f-sqrt(max(0,f*f-(f-d)**2)):0
 return F+max(foot,gate(x,z))
}
const box=(x,y,z,w,h,d,turn=0)=>({x,y:F+y,z,half:[w,h,d],turn,pitch:0})
export const boards=[...pieces.map(([[ax,az],[bx,bz]])=>{const l=hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l;return box((ax+bx)/2+nx*.4,2.2,(az+bz)/2+nz*.4,l/2+.05,2.2,.4,atan2(-(bz-az),bx-ax))}),
 // Posts, sides, back and roof of the goals.
 ...[-1,1].flatMap(s=>{const x=cx+s*(A+PITCH.deep/2),w=PITCH.deep/2;return [...[-1,1].map(k=>box(x,2.7,cz+k*(G+.25),w,2.7,.25)),box(cx+s*(A+PITCH.deep+.25),2.7,cz,.25,2.7,G+.5),box(x,PITCH.high+.2,cz,w+.2,.2,G+.5)]})]
// Two oven gloves that slide before the goals, by the clock all players share (moverdata.js).
const GLOVES=[[X0+6,0],[X1-6,.37]]
export const GLOVE=[.72,1.86,1.6]
export const gloveAt=(i,t)=>[GLOVES[i][0],F+.05+GLOVE[1],cz+(i?.45:-.45)+2.4*sin(2*PI*(t/5.6-GLOVES[i][1]))]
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
