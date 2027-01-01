import assert from 'node:assert/strict'
import {TwineLine,BENDS,FINE,NONE,THICK} from '../ridgeline/app/roamtwinerules.js'
// The drawn tow line over a floor with a book and an edge, and round cans, at uneven frame rates. After scripts/roam/twine-test.cpp of the Unreal game.
let seed=7;const rand=()=>(seed=seed*16807%2147483647)/2147483647,{max,min,hypot,abs,sin,cos,PI}=Math
const ground=x=>x>3&&x<4.6?.45:x>9?-2:0,floor=(from,x)=>ground(x),nothing=()=>null
for(const slow of [1,4]){
 const l=new TwineLine();let under=0,beneath=0,jerk=0,longest=0,t=0,high=.25,was=null
 while(t<15){
   const dt=slow*(.004+.0125*rand());t+=dt;const bx=7+3.4*sin(t*.6),to=ground(bx)+.25;high+=min(5*dt,max(-5*dt,to-high))
   l.step([1+.6*sin(t*.8),.5*sin(t*.5),.35],[bx,1.5*sin(t*.33),high],9,dt,floor,nothing);let long=0,q=l.point(0)
   for(let k=1;k<BENDS*FINE;k++){const p=l.point(k);long+=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);q=p;if(k%FINE===0){const deep=ground(p[0])-p[2];if(p[0]<8)under=max(under,deep);if(deep>.03)beneath+=dt/(BENDS-1)}}
   if(was)for(let i=1;i<BENDS;i++)jerk=max(jerk,hypot(...l.at[i].map((v,e)=>v-was[i][e]))/dt)
   longest=max(longest,long);was=l.at.map(p=>[...p])
 }
 assert.ok(beneath/t<.005&&under<.5,'over the book '+beneath/t+' '+under);assert.ok(jerk<13,'jumps '+jerk);assert.ok(longest<12)
}
{ // Slack it lies still in a bow, tight it is straight, over nothing it hangs.
 const l=new TwineLine(),a=[0,0,.35],b=[2.9,0,.2];for(let i=0;i<300;i++)l.step(a,b,6,1/90,floor,nothing);const was=l.at.map(p=>[...p]);for(let i=0;i<90;i++)l.step(a,b,6,1/90,floor,nothing)
 assert.ok(l.at.every((p,i)=>hypot(...p.map((v,e)=>v-was[i][e]))<.002));assert.ok(min(...l.at.map(p=>p[2]))>=THICK/2-1e-9&&max(...l.at.map(p=>abs(p[1])))>.1)
 for(let i=0;i<30;i++)l.step(a,b,2.8,1/90,floor,nothing);assert.ok(l.at.every((p,i)=>hypot(p[1],p[2]-(.35-.15*i/BENDS))<.05))
 const h=new TwineLine();for(let i=0;i<300;i++)h.step([0,0,5],[4,0,5],5,1/60,()=>NONE,nothing);assert.ok(h.at[6][2]<4.2&&h.at[6][2]>3)
}
{ // Round a can, at once and without moving on.
 const C=[5,.1,.8],l=new TwineLine(),hit=(p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],u=min(1,max(0,((C[0]-p[0])*dx+(C[1]-p[1])*dy)/(dx*dx+dy*dy)));return C[2]-hypot(p[0]+dx*u-C[0],p[1]+dy*u-C[1])}
 const flat=(last,x,y)=>{if(hit(last,[x,y])>0)l.meet('can');return 0},shape=()=>Array.from({length:8},(_,k)=>[C[0]+C[2]/cos(PI/8)*cos(PI/4*(k+.5)),C[1]+C[2]/cos(PI/8)*sin(PI/4*(k+.5))])
 const deep=()=>max(...Array.from({length:BENDS*FINE},(_,k)=>hit(l.point(k),l.point(k+1))))
 l.step([1,0,.35],[11,0,.3],11,1/60,flat,shape);assert.ok(deep()<.03,'goes round at once '+deep())
 for(let i=0;i<300;i++)l.step([1,0,.35],[11,0,.3],11,1/90,flat,shape);const was=l.at.map(p=>[...p]);for(let i=0;i<200;i++)l.step([1,0,.35],[11,0,.3],11,1/90,flat,shape)
 assert.ok(l.at.every((p,i)=>hypot(p[0]-was[i][0],p[1]-was[i][1])<.002)&&deep()<.03&&abs(l.at[5][1])>.6)
}
console.log('roam twine: all fine')
