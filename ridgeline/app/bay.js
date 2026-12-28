// The second bay of the garage, east of the cutting mat: a camper van up on
// stands, a race track that runs round and under it, and two offroad trials
// (labtrials.js). Places and heights only: bayscape.js draws them.
const {PI,sin,cos,abs,min,max,hypot,floor}=Math
const clamp=(n,l=0,h=1)=>min(h,max(l,n))
// From the edge of the mat to the barrier in the east.
export const bay={x0:64,x1:230,z:62.3}

// ---- The race track ------------------------------------------------------------------
// Straights as a length, bends as [degrees, radius], left above zero. It starts
// eastward in the south, comes back in the north and ducks below the van.
const parts=[96,[90,14],28,[90,14],24,[90,11],20,[-180,11],20,[90,11],36,[90,14],28,[90,14],8]
export const HALF=5.2,LANE=HALF+.4
export const loop=[],marks=[]
{
 let x=100,z=28,a=-PI/2,distance=0
 const step=(l,turn)=>{loop.push({x,z,dx:-sin(a),dz:-cos(a),distance});a+=turn/2;x-=sin(a)*l;z-=cos(a)*l;a+=turn/2;distance+=l}
 for(const p of parts){
   marks.push(distance)
   const [deg,r]=Array.isArray(p)?p:[0,0],long=deg?abs(deg)*PI/180*r:p,n=Math.round(long)
   for(let i=0;i<n;i++)step(long/n,deg*PI/180/n)
 }
 marks.push(distance)
}
export const loopLength=marks.at(-1)
// Jumps and bumps on it, each [name, distance where it begins, half width, line].
const bumps=(n,h,each)=>Array.from({length:n*8+1},(_,i)=>[i*each/8,h*sin(i*PI/8)**2])
export const kickers=[
 {kind:'table',at:28,half:4.4,line:[[0,0],[5,1.45],[10.5,1.45],[16.5,0]]},
 {kind:'rollers',at:60,half:4.6,line:bumps(5,.5,4.4)},
 {kind:'cables',at:marks[6]+4,half:4.8,line:bumps(3,.28,3.4)},
 {kind:'bridge',at:marks[10]+7,half:3.9,line:[[0,0],[6.5,1.75],[9,2.05],[13,2.05],[15.5,1.75],[22,0]]}
]
const lift=(line,s)=>{
 if(s<=0||s>=line.at(-1)[0])return 0
 const i=line.findIndex(([a])=>a>=s),[a,p]=line[i-1],[b,q]=line[i]
 return p+(q-p)*(s-a)/(b-a)
}
// The bends in the east lean inward. Height of the outer edge along the way.
export const berm={from:marks[1]-5,to:marks[4]+5,half:HALF,high:2.3}
export const lean=s=>{const e=clamp(min(s-berm.from,berm.to-s)/11);return berm.high*e*e*(3-2*e)}
const grid=new Map(),CELL=8,key=(x,z)=>floor(x/CELL)*512+floor(z/CELL)
for(const p of loop)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=key(p.x+i*CELL,p.z+j*CELL);if(!grid.has(k))grid.set(k,new Set());grid.get(k).add(p)}
// Where a point is on the track: how far to the right of its middle, and how far
// along. Nothing when it is not near it.
export function onLoop(x,z){
 let best=null,d=(HALF+3)**2
 for(const p of grid.get(key(x,z))??[]){const e=(p.x-x)**2+(p.z-z)**2;if(e<d){d=e;best=p}}
 if(!best)return null
 const X=x-best.x,Z=z-best.z
 return {u:-X*best.dz+Z*best.dx,s:(best.distance+X*best.dx+Z*best.dz+loopLength)%loopLength}
}
export function bayHeight(x,z){
 if(x<bay.x0)return 0
 const at=onLoop(x,z);if(!at)return 0
 const {u,s}=at,side=abs(u)
 let h=0
 if(side<=berm.half&&s>berm.from&&s<berm.to){const t=(u+berm.half)/(2*berm.half);h=lean(s)*t*t}
 for(const k of kickers)if(side<=k.half)h=max(h,lift(k.line,s-k.at))
 return h
}

// ---- What stands there ---------------------------------------------------------------
// The van: its middle, half its length and width, its underside and its roof.
export const van={x:150,z:-2,long:46,wide:19,low:12.5,top:47}
export const stands=[[116,-17],[116,13],[184,-17],[184,13]]
// Under it: a creeper to lie on, a drip pan, a trolley jack, two wheels that came off.
export const pan={x:150,z:-12,r:3.6,h:.9}
export const bayThings=[
 ['creeper',122,-2,2.6,1.3,.3],['wheel',98,-9,6,2.1,0],['wheel',98.5,-8.6,6,4.2,1],['chest',94,6,4,7,.2],
 ['stack',88,-3,2.6,5.4,0],['stack',206,-46,2.6,4.2,0],['stack',222,42,2.8,5.6,0],['stack',224,-24,2.6,4.2,0],['bucket',194.5,3,3,5.4,0],['jug',176,-2,2.2,5.6,.5]
]
export const vacuum={x:223,z0:-14,z1:34,r:2.5,h:1.5}
// Square things are several posts, so that a corner is a corner. [across, along, r, height, foot]
const outline={
 bucket:h=>[[0,0,2.55,2.2],[0,0,3,h-2.2,2.2]],
 jug:h=>[-1,0,1].flatMap(u=>[-.35,.35].map(v=>[u,v,.85,h])),
 creeper:h=>[-1.65,-.55,.55,1.65].flatMap(v=>[-.7,.7].map(u=>[u,v,.85,h])),
 chest:h=>[-1.95,0,1.95].flatMap(v=>[-1.95,0,1.95].map(u=>[u*1.02,v*1.02,.95,h]))
}
// The solid parts as upright posts [x, z, r, height, foot].
export const bayPosts=[
 ...stands.flatMap(([x,z])=>[[x,z,2.3,2.4,0],[x,z,1.7,4.6,2.4],[x,z,.8,van.low-4.6,4.6]]),
 [pan.x,pan.z,pan.r,pan.h,0],
 ...bayThings.flatMap(([kind,x,z,r,h,turn])=>outline[kind]?.(h).map(([u,v,s,y,foot=0])=>[x+u*cos(turn)+v*sin(turn),z-u*sin(turn)+v*cos(turn),s,y,foot])??[[x,z,r,h,0]]),
 // The body of the van, for whatever flies.
 ...Array.from({length:11},(_,i)=>[-13,-4.5,4.5,13].map(w=>[van.x+(i-5)*8.1,van.z+w,5.8,van.top-3,van.low])).flat()
]
// Colors on the map.
export function bayChart(x,z){
 if(bayThings.some(([,u,v,r])=>(x-u)**2+(z-v)**2<r*r))return [240,214,160]
 const at=onLoop(x,z)
 if(at&&abs(at.u)<HALF){
   if(at.s<1||at.s>loopLength-1)return [250,246,232]
   const h=bayHeight(x,z)
   return kickers.some(k=>at.s>k.at&&at.s<k.at+k.line.at(-1)[0]&&abs(at.u)<k.half)?[226,166,98]:abs(at.u)>HALF-.7?[241,226,190]:h>.3?[84,92,140]:[58,64,104]
 }
 if(abs(x-van.x)<van.long&&abs(z-van.z)<van.wide)return [126,82,70]
 return [190,104,72]
}
