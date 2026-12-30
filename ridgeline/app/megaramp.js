// The Big Dipper, the Kitchen's mega ramp: a lap of the room beside the counter, down from a tower, over two
// huge gaps and home onto the dinner table. This file is what wheels, falls and the trial need of it. No renderer
// imports: the browser, the room server and the tests share it. megarampscape.js draws it. The layout itself is
// copied from the Unreal version, see tools/sync-mega-ramp.mjs.
import {FLOOR} from './rampcourse.js'
import {height,locate,surface,LENGTH,banks,molds,openings,home,wall,wings,WALLS,upPoint,upLength,UP,DECK,TOP,HALF} from './ramplayout.js'
import {trial,ways} from './ramptrial.js'
import {boxes} from './wallcounters.js'
const {abs,min,max,sin,cos,hypot,floor,sign}=Math
// Without the ramp: for the export to Unreal, which has its own. In the browser add ?noramp to the address, in
// Node set NORAMP=1.
export const RAMP=!(typeof location==='object'&&new URLSearchParams(location.search??'').has('noramp')||typeof process==='object'&&process.env?.NORAMP)
export {FLOOR as ROOM_FLOOR}
const NONE=-Infinity,CELL=4,SIZE=256,cellOf=(x,z)=>(floor(x/CELL)+SIZE/2)*SIZE+floor(z/CELL)+SIZE/2
// How thick the lanes are with the timbers right under them.
export const THICK=1.3
const CURB=.48

// ---- Surfaces ------------------------------------------------------------------
// The way up as a net of its own, since it crosses over the lane: nearest point by cell.
const STEP=.5,climb=RAMP?Array.from({length:floor(upLength/STEP)+1},(_,i)=>({...upPoint(i*STEP,0),u:i*STEP})):[],climbs=new Map()
for(const p of climb)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
 const x=p.x+i*CELL,z=p.z+j*CELL,k=cellOf(x,z),X=floor(x/CELL)*CELL,Z=floor(z/CELL)*CELL
 if(hypot(max(X-p.x,0,p.x-X-CELL),max(Z-p.z,0,p.z-Z-CELL))>UP.half+1)continue
 climbs.has(k)?climbs.get(k).push(p):climbs.set(k,[p])
}
function onClimb(x,z){
 const list=climbs.get(cellOf(x,z));if(!list)return NONE
 let best=1e9,hit=null
 for(const p of list){const d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;hit=p}}
 // Forward is (-cos a, -sin a), as in ramplayout.js.
 const dx=x-hit.x,dz=z-hit.z,along=-(dx*cos(hit.a)+dz*sin(hit.a)),side=dx*sin(hit.a)-dz*cos(hit.a)
 if(abs(side)>UP.half||abs(along)>STEP)return NONE
 return upPoint(max(0,min(upLength,hit.u+along)),0).y
}
const onDeck=(x,z)=>x>=DECK.x0&&x<=DECK.x1&&z>=DECK.z0&&z<=DECK.z1||x>=UP.top-.1&&x<=DECK.x1&&abs(z-UP.z)<=UP.half?TOP:NONE
// The worktops along the window and the stove, and what is flat on top of the things on them. In the picture they reach
// a little further than where the wood of the lane joins them.
const worktops=WALLS.map(([a,b,c,d])=>a<-130?[a,b+1.1,c,d]:[a,b,c,d+1.1])
// A run of cardboard over the toaster, for driving: x, height of its middle, true where the toaster carries it.
export const cardRun=[[92,-.4],[118,6],[134,12.8,true],[156,12.8],[184,-.4]]
const RUN={z:-181,half:4,over:.55}
const runTop=(x,z)=>{if(abs(z-RUN.z)>RUN.half||x<=cardRun[0][0]||x>=cardRun.at(-1)[0])return NONE;const i=cardRun.findIndex(p=>p[0]>x),[a,p]=cardRun[i-1],[b,q]=cardRun[i];return p+(q-p)*(x-a)/(b-a)+RUN.over}
const onWall=(x,z)=>worktops.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)?0:NONE
const onBox=(x,z)=>{let h=NONE;if(x<-119||z<-170)for(const [a,b,c,d,,top] of boxes)if(top>h&&x>=a&&x<=b&&z>=c&&z<=d)h=top;return h}
// The lane and the worktop that rolls down to it. Their cells are found once, on the first question.
let laid=null
function survey(){
 laid=new Uint8Array(SIZE*SIZE)
 for(const [x,,z,half] of ways){const r=half+3;for(let X=x-r;X<x+r+CELL;X+=CELL)for(let Z=z-r;Z<z+r+CELL;Z+=CELL)laid[cellOf(X,Z)]=1}
 for(const m of molds)for(let s=m.a;s<=m.b;s+=1)for(let t=0,n=Math.ceil(m.wide(s)/2);t<=n;t++){const [x,,z]=m.at(s,t/n);for(const i of [-1,0,1])for(const j of [-1,0,1])laid[cellOf(x+i*2,z+j*2)]=1}
 for(const g of wings)for(let s=g.a-g.flare;s<=g.b+g.flare;s+=1)for(let t=0;t<=1;t+=.1){const [x,,z]=g.at(s,t);for(const i of [-1,0,1])for(const j of [-1,0,1])laid[cellOf(x+i*2,z+j*2)]=1}
 for(const [a,b,c,d] of [...worktops,...boxes])for(let x=a;x<b+CELL;x+=CELL)for(let z=c;z<d+CELL;z+=CELL)laid[cellOf(min(x,b),min(z,d))]=1
 for(let s=home.a;s<=LENGTH;s+=1)for(const k of [-1,1])for(let d=0;d<=home.reach(s,k)+1;d+=1){const [x,,z]=home.at(s,k,d);for(const i of [-1,0,1])for(const j of [-1,0,1])laid[cellOf(x+i*2,z+j*2)]=1}
}
const walled=s=>banks.some(b=>s>b.a-b.fore&&s<b.b+b.aft),open=s=>openings.some(([a,b])=>s>a-.2&&s<b+.2)
const onLane=(x,z)=>{
 const h=height(x,z);if(h>FLOOR&&h!==0)return h
 // The curbs: just outside the lane and as high as they are drawn.
 const q=locate(x,z);if(!q||q.s<.5||q.s>home.a-.2||abs(q.w)>HALF+CURB||abs(q.w)<HALF)return NONE
 if(q.w>0?open(q.s):walled(q.s))return NONE
 const y=surface(q.s,sign(q.w)*HALF);return y===null?NONE:y+.42
}
// Highest part of the ramp that is a floor or a wall for a chassis at height y, or -Infinity. As in covers.js.
export function rampTop(x,z,y=Infinity,head=1.2){
 if(!RAMP||!(abs(x)<500&&abs(z)<500))return NONE
 if(!laid)survey()
 if(!laid[cellOf(x,z)])return NONE
 let h=NONE
 for(const f of [onClimb,onDeck,onLane,onWall,runTop,onBox]){const t=f(x,z);if(t>h&&t-THICK<=y+head)h=t}
 return h
}
// The underside of what is above it, or Infinity.
export function rampRoof(x,z,y,head=1.2){
 if(!RAMP||!(abs(x)<500&&abs(z)<500))return Infinity
 if(!laid)survey()
 if(!laid[cellOf(x,z)])return Infinity
 let h=Infinity
 // From -Infinity it asks what is over the lane itself.
 for(const f of y===NONE?[onClimb,onDeck]:[onClimb,onDeck,onLane,onWall,runTop]){const t=f(x,z);if(t>NONE&&t-THICK>y+head)h=min(h,t-THICK)}
 return h
}

// ---- On the map or not -------------------------------------------------------------
// Alex, 2026-12-30: be generous here, a wide landing is part of the fun. A vehicle may be this far beside the lane,
// on the banks or in the air, and this far below it, before it counts as fallen.
// The Unreal version has the same numbers.
const BESIDE=14,BELOW=4
const kept=new Map()
if(RAMP)for(const w of ways){const r=w[3]+BESIDE;for(let i=floor((w[0]-r)/CELL);i<=floor((w[0]+r)/CELL);i++)for(let j=floor((w[2]-r)/CELL);j<=floor((w[2]+r)/CELL);j++){const k=cellOf((i+.5)*CELL,(j+.5)*CELL);kept.has(k)?kept.get(k).push(w):kept.set(k,[w])}}
// Is a vehicle at height y on the ramp or in the air over it? Past the edge of the lane it has time to come back.
// `calm`: only the places from which every vehicle gets on again, for coming back after a fall.
export function onRamp(x,z,y=Infinity,calm=false){
 if(y<FLOOR+2.5)return false
 for(const [X,low,Z,half,good] of kept.get(cellOf(x,z))??[]){
   if(calm&&!good||y<low-(calm?1.3:BELOW))continue
   if((X-x)**2+(Z-z)**2<(calm?half-3:half+BESIDE)**2)return true
 }
 return calm&&worktops.some(([a,b,c,d])=>x>a+3&&x<b-3&&z>c+3&&z<d-3)&&onBox(x,z)===NONE&&runTop(x,z)===NONE&&abs(y)<3
}

// ---- What holds a vehicle on it: the leaning walls outside the banks and the fences -----------------
// Short straight pieces: ends, height of the foot and of the top.
export const guards=[]
{
 const line=(points,high)=>{for(let i=1;i<points.length;i++){const [a,b]=[points[i-1],points[i]],l=hypot(b.x-a.x,b.z-a.z);if(l<.01)continue
   guards.push({x:a.x,z:a.z,l,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,y0:min(a.y,b.y)-.9,y1:max(a.y+high(i-1),b.y+high(i))})}}
 const range=(a,b,d)=>{const n=max(1,Math.ceil((b-a)/d));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)}
 if(RAMP){
   for(const b of banks){const S=range(b.a-b.fore,b.b+b.aft,1.5),foot=S.map(s=>wall(s,0)),top=S.map(s=>wall(s,1));line(foot,i=>top[i].y-foot[i].y)}
   for(const k of [-1,1])line(range(2.2,upLength,1.5).map(u=>upPoint(u,k*(UP.half+.2))),()=>2.2)
   const y=TOP,{x0,x1,z0,z1}=DECK,edge=UP.z-UP.half
   line([{x:x0+.3,y,z:z0+.2},{x:x1-.2,y,z:z0+.2},{x:x1-.2,y,z:z1-.2},{x:UP.top,y,z:z1+.2}],()=>2.2)
   line([{x:x0+.2,y,z:141+HALF+.4},{x:x0+.2,y,z:edge}],()=>2.2)
   // The walls of the room, the cupboards under the worktops along them, and the big things on top.
   const stand=(points,y0,y1)=>{for(let i=1;i<points.length;i++){const [a,b]=points[i-1],[c,d]=points[i],l=hypot(c-a,d-b);guards.push({x:a,z:b,l,dx:(c-a)/l,dz:(d-b)/l,y0,y1})}}
   stand([[-141.4,181],[-141.4,-196.3],[242,-196.3],[242,181],[-141.4,181]],FLOOR,74)
   for(const [a,b,c,d] of worktops)stand([[a,c],[b,c],[b,d],[a,d],[a,c]],FLOOR,-2.2)
   for(const [a,b,c,d,y0,y1] of boxes)stand([[a,c],[b,c],[b,d],[a,d],[a,c]],y0,y1-.2)
 }
}
const fenced=new Map()
for(const g of guards)for(let t=0;t<=g.l+2;t+=2)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const m=min(t,g.l),k=cellOf(g.x+g.dx*m+i*CELL,g.z+g.dz*m+j*CELL),l=fenced.get(k)??[];if(!l.includes(g))l.push(g);fenced.set(k,l)}
// Slides a vehicle along them. `box`: its outline (props.js). Returns the hardest hit.
export function holdOnRamp(rig,box){
 const {p,v}=rig,near=fenced.get(cellOf(p.x,p.z));if(!near)return 0
 const c=cos(rig.yaw),s=sin(rig.yaw),up=rig.q.x**2+rig.q.z**2<.5,low=p.y+(up?box.low:-box.high)+.15,high=p.y+(up?box.high:-box.low);let hard=0
 for(const g of near){
   if(low>g.y1||high<g.y0)continue
   const ax=p.x-g.x,az=p.z-g.z,along=ax*g.dx+az*g.dz;if(along<-.1||along>g.l+.1)continue
   let nx=-g.dz,nz=g.dx,d=ax*nx+az*nz;if(d<0){nx=-nx;nz=-nz;d=-d}
   // The corner that reaches furthest toward it.
   const reach=abs(c*nx-s*nz)*box.w+max((s*nx+c*nz)*box.front,-(s*nx+c*nz)*box.rear),over=reach+.12-d
   if(over<=0||over>2.4)continue
   p.x+=nx*over;p.z+=nz*over
   const into=-(v.x*nx+v.z*nz);if(into<=0)continue
   v.x+=nx*into;v.z+=nz*into
   const k=1-min(.1,into*.01);v.x*=k;v.z*=k
   // Its nose turns along the wall, and nothing rolls.
   if(rig.omega&&rig.model?.wheelbase){const way=sign(v.x*g.dx+v.z*g.dz)||1;let turn=Math.atan2(-g.dx*way,-g.dz*way)-rig.yaw;turn=Math.atan2(sin(turn),cos(turn));if(abs(turn)<1.4)rig.omega.y+=(turn*5-rig.omega.y)*.06}
   hard=max(hard,into*.6)
 }
 return hard
}

// ---- The time trial --------------------------------------------------------------------
// A checkpoint also counts for who passes it on the banks beside the lane, `wide` metres from its middle. Only the
// start is as wide as its line.
// Restarts are given, since a car needs a run-up for the next jump.
export const bigDipper=RAMP?{id:'big-dipper',course:1,name:trial.name,once:true,tall:true,start:trial.start,gates:trial.gates.map(({ground,posts,wide,...g})=>({...g,y:ground,posts,...wide&&{reach:wide}})),spots:trial.restarts}:null
// Pins, map and menus.
export const rampPlaces=RAMP?[['The Big Dipper',213,141,'Mega ramp'],['Dipper Climb',90,UP.z,'Way up to the mega ramp']]:[]
