// The dinner table that stands against the Kitchen counter, laid for pizza: the
// table's size, the Pizza Run track and everything wheels can touch on it.
// pizzascape.js draws it. No renderer imports: the browser physics, the room
// server and the tests share this file. One unit is about 3.5 cm.
import {createCovers} from './covers.js'
import {pizzaSolids} from './pizzasolids.js'
import {shaped} from './standing.js'
const {abs,min,max,sin,cos,hypot,floor,ceil,round,sign,sqrt,atan2,tan,acos,exp,PI}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
// Its top is level with the worktop, and it touches the counter along x0.
export const table={x0:60,x1:160,z0:-115,z1:99}
export const onTable=(x,z,pad=0)=>x>table.x0&&x<=table.x1-pad&&z>=table.z0+pad&&z<=table.z1-pad

// ---- Pizza Run ---------------------------------------------------------------
// Corners of the lap in driving order: [x, z, radius]. The road runs straight
// between them and is laid as one ribbon: `half` is the blackboard with its curbs,
// `skirt` where the edge has come down to the cloth.
const corners=[[71,86,13],[71,-15,16],[151.4,-17,23],[151,38,20],[86,22,10.5],[89,59,11],[151,53,12.5],[149.5,88.5,12.5],[121,89,24],[107,80,24],[92,86.5,30]]
export const ROAD={half:6,skirt:7.8}
const STEP=.4
export const tourPath=[]
{
 const n=corners.length,raw=[]
 const legs=corners.map(([x,z,r],i)=>{
   const [a,b]=corners[(i+n-1)%n],[c,d]=corners[(i+1)%n],p=hypot(x-a,z-b),q=hypot(c-x,d-z)
   const ux=(x-a)/p,uz=(z-b)/p,vx=(c-x)/q,vz=(d-z)/q,turn=sign(ux*vz-uz*vx),angle=acos(clamp(ux*vx+uz*vz,-1,1)),cut=r*tan(angle/2)
   return {r,turn,angle,from:[x-ux*cut,z-uz*cut],to:[x+vx*cut,z+vz*cut],cx:x-ux*cut-uz*turn*r,cz:z-uz*cut+ux*turn*r}
 })
 legs.forEach(({r,turn,angle,from,cx,cz,to},i)=>{
   const start=atan2(from[1]-cz,from[0]-cx),m=ceil(angle*r/.1)
   for(let k=0;k<m;k++){const a=start+turn*angle*k/m;raw.push([cx+r*cos(a),cz+r*sin(a)])}
   const next=legs[(i+1)%n].from,far=hypot(next[0]-to[0],next[1]-to[1]),c=ceil(far/.1)
   for(let k=0;k<c;k++)raw.push([to[0]+(next[0]-to[0])*k/c,to[1]+(next[1]-to[1])*k/c])
 })
 // A sliding mean takes the kink out of where a straight becomes a bend.
 const N=raw.length,W=35,soft=raw.map((_,i)=>{let x=0,z=0;for(let k=-W;k<=W;k++){const p=raw[(i+k+N)%N];x+=p[0];z+=p[1]}return [x/(2*W+1),z/(2*W+1)]})
 const far=[0];for(let i=0;i<N;i++){const a=soft[i],b=soft[(i+1)%N];far.push(far[i]+hypot(b[0]-a[0],b[1]-a[1]))}
 // Start of the lap: the line on the first straight.
 const line=66,count=round(far[N]/STEP);let first=0,best=1e9
 soft.forEach(([x,z],i)=>{const d=abs(x-71)+abs(z-line);if(d<best){best=d;first=i}})
 for(let i=0,k=0;i<count;i++){
   const want=(far[first]+i*far[N]/count)%far[N];if(want<far[k])k=0
   while(far[k+1]<want)k++
   const a=soft[k%N],b=soft[(k+1)%N],t=(want-far[k])/(far[k+1]-far[k]);tourPath.push({i,x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,distance:i*far[N]/count})
 }
 const M=tourPath.length,at=i=>tourPath[(i+M)%M]
 for(const p of tourPath){const q=at(p.i+1),l=hypot(q.x-p.x,q.z-p.z);p.dx=(q.x-p.x)/l;p.dz=(q.z-p.z)/l;p.length=l}
 for(const p of tourPath){const a=at(p.i-4),b=at(p.i+4);p.curve=(a.dx*b.dz-a.dz*b.dx)/(8*STEP)}
 // The outside of a bend is raised, the more the tighter it is.
 for(const p of tourPath){let sum=0;for(let k=-10;k<=10;k++)sum+=at(p.i+k).curve/21;p.bank=-sign(sum)*2.3*ease((abs(sum)-.018)/.05)}
}
export const tourLength=tourPath.at(-1).distance+tourPath.at(-1).length
const bins=new Map(),SPAN=4,binOf=(i,j)=>(i+64)*256+j+64
for(const p of tourPath)for(let i=floor((p.x-8)/SPAN);i<=floor((p.x+8)/SPAN);i++)for(let j=floor((p.z-8)/SPAN);j<=floor((p.z+8)/SPAN);j++){
 const k=binOf(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(p)
}
const nearest=(x,z)=>{
 let hit=null,best=Infinity
 for(const p of bins.get(binOf(floor(x/SPAN),floor(z/SPAN)))??[]){const d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;hit=p}}
 return hit
}
// How far along the lap and how far to the driver's right a point is.
export function tourAt(x,z){
 const p=nearest(x,z)
 return p?{p,along:p.distance+(x-p.x)*p.dx+(z-p.z)*p.dz,off:(z-p.z)*p.dx-(x-p.x)*p.dz}:null
}
// Distance to the middle of the road, for whatever must stand clear of it.
export const tourGap=(x,z)=>tourPath.reduce((d,p)=>min(d,hypot(p.x-x,p.z-z)),Infinity)
export const beside=(at,off=0)=>{const p=tourPath[((round(at/tourLength*tourPath.length)%tourPath.length)+tourPath.length)%tourPath.length];return {x:p.x-p.dz*off,z:p.z+p.dx*off,dx:p.dx,dz:p.dz,turn:atan2(-p.dx,-p.dz)}}

// What makes the lap, by distance from the line.
// A wedge of cheese to fly off: [along, height] from where it begins.
const hop=([lip,high,top,slope,rest,foot])=>{const t=Math.tan(lip*PI/180),f=foot*t,ramp=f+(high-f*t/2)/t,beat=ramp+top+slope+rest,e=.18,g=x=>(x<e?x*x/(2*e):x>1-e?1-e-(1-x)**2/(2*e):x-e/2)/(1-e)
 return {ramp,top,slope,beat,at:d=>d<=0||d>=beat?0:d<f?d*d/2/foot:d<ramp?f*t/2+(d-f)*t:d<ramp+top?high:d<ramp+top+slope?high*(1-g((d-ramp-top)/slope)):0}}
const slab=hop([13,2.3,6,20,0,20])
export const cheese={at:12,half:5.7,lips:[slab.ramp,slab.ramp+slab.top],line:(()=>{const l=[[0,0]];for(let v=.25;v<slab.beat-.1;v+=.25)l.push([v,slab.at(v)]);l.push([slab.beat,0]);return l})()}
// Two hops each: [where the first begins, shape].
const beats=[[91,hop([9,1,2,7.4,.4,9])],[205,hop([9,1,2,7.4,.4,9])]],beatAt=d=>{let h=0;for(const [a,o] of beats)if(d>a&&d<a+2*o.beat)h+=o.at((d-a)%o.beat);return h},lipOf=(i,k)=>beats[i][0]+k*beats[i][1].beat+beats[i][1].ramp
// Rolling pins and piles of lasagne lie under the road and lift it.
export const rollers=[0,1].flatMap(k=>[.5,1.5].map(d=>lipOf(0,k)+d)).map(at=>({at,r:.45,body:8.5,end:10.6}))
export const piles=[0,1].map(k=>({at:lipOf(1,k)+1,half:1.55,out:9.4,high:.8}))
// A box grater on its side: a tunnel that narrows a little. Half its width at the
// way in and at the way out, the height of its roof and how thick the steel is.
export const grater={from:292,to:311,wide:[7.9,7.1],high:8.2,thick:.24}
{
 const a=beside(grater.from),b=beside(grater.to),l=hypot(b.x-a.x,b.z-a.z)
 Object.assign(grater,{x:(a.x+b.x)/2,z:(a.z+b.z)/2,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,long:l})
 grater.turn=atan2(-grater.dx,-grater.dz)
}
// The hand mill rolls one long sheet of pasta. It comes up from the table over a rack,
// across the rollers and down again on the other side, so it is a bridge for wheels.
// In the model's own size: half its width, half its length, thickness, and its top
// at w along it.
export const mill={x:127.5,z:-57.2,turn:-1.5,k:.8,half:3.4,long:11.6,thick:.14}
export function sheetTop(w){
 const t=clamp((abs(w)-.8)/(mill.long-1.4)),s=.6*t+.4*t*t*(3-2*t)
 return 4.9-4.78*s
}
const inMill=(x,z)=>{const c=cos(mill.turn)/mill.k,s=sin(mill.turn)/mill.k,u=x-mill.x,w=z-mill.z;return [u*c-w*s,u*s+w*c]}
export const onSheet=(x,z)=>{const [u,w]=inMill(x,z);return abs(u)<mill.half&&abs(w)<mill.long}
export const sheetNear=(x,z,pad=0)=>{const [u,w]=inMill(x,z);return abs(u)<mill.half+pad/mill.k&&abs(w)<mill.long+pad/mill.k}
// A heap of flour with a hollow for two eggs, in its own size too. trattoria.js
// draws it from the same numbers.
export const mound={x:78.3,z:-58,turn:0,k:.8,reach:6.6}
const heap=[[0,.92],[.7,.93],[1.3,1],[1.9,1.2],[2.35,1.39],[2.75,1.43],[3.2,1.28],[3.9,.84],[4.6,.42],[5.3,.13],[6,0]]
export const moundRings=heap.flatMap(([r],i)=>i?[(r+heap[i-1][0])/2,r]:[r])
export const moundWave=(a,r)=>1+(.05*sin(a*3+1)+.035*sin(a*7))*min(1,r/2)
export function moundTop(a,r){
 const i=heap.findIndex(p=>p[0]>=r);if(i<0)return 0
 if(!i)return heap[0][1]*(1+.12*sin(a*5+r))
 // Smooth through the points.
 const at=k=>heap[clamp(k,0,heap.length-1)],[r0,h0]=at(i-1),[r1,h1]=at(i),t=(r-r0)/(r1-r0),slope=k=>{const [a0,b0]=at(k-1),[a1,b1]=at(k+1);return k?(b1-b0)/(a1-a0):0},m0=slope(i-1)*(r1-r0),m1=i===heap.length-1?0:slope(i)*(r1-r0)
 return max(0,(2*t**3-3*t*t+1)*h0+(t**3-2*t*t+t)*m0+(3*t*t-2*t**3)*h1+(t**3-t*t)*m1)*(1+.12*sin(a*5+r))
}
// The white and the yolks: [x, y, z, radius, flatness].
export const eggs=[[.05,.93,0,1.5,.12],[-.25,1.04,.15,.72,.42],[.75,1.02,-.45,.6,.42]]
function moundHeight(x,z){
 const u=(x-mound.x)/mound.k,w=(z-mound.z)/mound.k,R=hypot(u,w);if(R>mound.reach)return 0
 const a=atan2(w,u);let r=R;for(let i=0;i<3;i++)r=R/moundWave(a,r)
 let h=moundTop(a,r)
 if(R<1.7)for(const [ex,y,ez,k,flat] of eggs){const d=k*k-(u-ex)**2-(w-ez)**2;if(d>0)h=max(h,y+flat*sqrt(d))}
 return h*mound.k
}
export const inFlour=(x,z)=>{const d=hypot(x-mound.x,z-mound.z);return d<mound.reach*mound.k&&d>1.3&&moundHeight(x,z)>.03}
const inGrater=(x,z)=>{const u=x-grater.x,w=z-grater.z;return [u*grater.dx+w*grater.dz,w*grater.dx-u*grater.dz]}
const graterHalf=v=>grater.wide[0]+(grater.wide[1]-grater.wide[0])*(v/grater.long+.5)
export const tableCovers=[{x:grater.x,z:grater.z,reach:13,
 top:(x,z)=>{const [v,u]=inGrater(x,z);return abs(v)<=grater.long/2&&abs(u)<=graterHalf(v)?grater.high:-Infinity},low:()=>grater.high-grater.thick},
 {x:mill.x,z:mill.z,reach:mill.long*mill.k+1,top:(x,z)=>{const [u,w]=inMill(x,z);return abs(u)<mill.half&&abs(w)<mill.long?sheetTop(w)*mill.k:-Infinity},low:(x,z)=>(sheetTop(inMill(x,z)[1])-mill.thick)*mill.k}]
export const tableSlabs=[{x:grater.x,y:grater.high-grater.thick/2,z:grater.z,half:[grater.wide[1],grater.thick/2,grater.long/2],turn:grater.turn,pitch:0},
 ...Array.from({length:19},(_,i)=>{
   const at=k=>(k/19*2-1)*mill.long,a=at(i),b=at(i+1),w=(a+b)/2,rise=sheetTop(b)-sheetTop(a),long=hypot(rise,b-a),{k}=mill,y=((sheetTop(a)+sheetTop(b))/2-mill.thick/2)*k
   return {x:mill.x+sin(mill.turn)*w*k,y,z:mill.z+cos(mill.turn)*w*k,half:[mill.half*k,mill.thick*k/2,long*k/2],turn:mill.turn,pitch:-atan2(rise,b-a)}
 })]

// ---- The road's surface --------------------------------------------------------
function ribbon(x,z){
 const o=tourAt(x,z);if(!o||abs(o.off)>=ROAD.skirt)return 0
 const {p,off,along}=o,f=(along-p.distance)/p.length,q=tourPath[(p.i+(f<0?-1:1)+tourPath.length)%tourPath.length],bank=p.bank+(q.bank-p.bank)*min(1,abs(f))
 let h=.07+abs(bank)*ease((sign(bank)*off+3.6)/9.4)
 h+=beatAt(along)
 return h*ease((ROAD.skirt-abs(off))/1.9)
}
// Once on a fine net, for wheels, the drawing and the server alike.
const net={x:62,z:-26,step:.25,cols:392,rows:492},field=new Float32Array((net.cols+1)*(net.rows+1))
for(let j=0,k=0;j<=net.rows;j++)for(let i=0;i<=net.cols;i++)field[k++]=ribbon(net.x+i*net.step,net.z+j*net.step)
export function roadHeight(x,z){
 const u=(x-net.x)/net.step,v=(z-net.z)/net.step;if(u<0||v<0||u>=net.cols||v>=net.rows)return 0
 const i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*(net.cols+1)+i,r=k+net.cols+1
 return a+b<=1?field[k]*(1-a-b)+field[k+1]*a+field[r]*b:field[r+1]*(a+b-1)+field[k+1]*(1-b)+field[r]*(1-a)
}

// ---- Things to drive over --------------------------------------------------------
// The pizza lies on its peel. One slice is gone, so there is a way in.
export const pizza={x:126.4,z:7,r:12.2,board:13.7,lift:.45,base:.34,gap:[2.62,3.36],handle:{turn:PI,long:9,wide:2.1}}
export const toppings=[]
{
 let seed=99;const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const free=(u,w,r)=>{const d=hypot(u,w),a=(atan2(w,u)+2*PI)%(2*PI),m=(r+.25)/max(d,.1);return d+r<pizza.r-1.9&&(a<pizza.gap[0]-m||a>pizza.gap[1]+m)&&toppings.every(o=>hypot(o.u-u,o.w-w)>o.r+r+.2)}
 for(const [kind,count,r,high] of [['salami',15,1.15,.13],['mushroom',11,.85,.2],['olive',24,.46,.24],['basil',11,.8,.1]])for(let n=0,k=0;n<count&&k<900;k++){
   const a=rand()*2*PI,d=sqrt(rand())*pizza.r,u=d*cos(a),w=d*sin(a);if(free(u,w,r)){toppings.push({kind,u,w,r,high,turn:rand()*7});n++}
 }
}
function pizzaHeight(x,z){
 const u=x-pizza.x,w=z-pizza.z,d=hypot(u,w)
 if(d>pizza.board)return u<0&&-u<pizza.board+pizza.handle.long&&abs(w)<pizza.handle.wide*(d>pizza.board+pizza.handle.long-1?.8:1)?pizza.lift:0
 const a=(atan2(w,u)+2*PI)%(2*PI)
 if(d>pizza.r||a>pizza.gap[0]&&a<pizza.gap[1])return pizza.lift
 let h=pizza.lift+pizza.base
 const c=(d-pizza.r+.95)/.95
 if(abs(c)<1)h+=.72*sqrt(1-c*c)
 else for(const o of toppings)if((o.u-u)**2+(o.w-w)**2<o.r*o.r)return h+o.high
 return h
}
const spots=[
 [mound.x,mound.z,mound.reach*mound.k,moundHeight],
 [pizza.x-4,pizza.z,pizza.board+pizza.handle.long,pizzaHeight],
 [...Object.values(beside(cheese.at+cheese.line.at(-1)[0]/2)).slice(0,2),23,(x,z)=>{
   const o=tourAt(x,z);if(!o||abs(o.off)>cheese.half)return 0
   const v=o.along-cheese.at,{line}=cheese;if(v<0||v>line.at(-1)[0])return 0
   const i=max(1,line.findIndex(p=>p[0]>=v)),[a,p]=line[i-1],[b,q]=line[i];return p+(q-p)*(v-a)/(b-a)
 }],
 ...rollers.map(o=>{const {x,z,dx,dz}=beside(o.at);return [x,z,11,(X,Z)=>{
   const v=abs((X-x)*dx+(Z-z)*dz),u=abs((Z-z)*dx-(X-x)*dz),r=u<o.body?o.r:u<o.end?.34:0;return v<r?o.r+sqrt(r*r-v*v):0}]}),
 ...piles.map(o=>{const {x,z,dx,dz}=beside(o.at);return [x,z,10,(X,Z)=>abs((X-x)*dx+(Z-z)*dz)<o.half&&abs((Z-z)*dx-(X-x)*dz)<o.out?o.high:0]})
]
const lows=new Map()
for(const [x,z,r,top] of spots)for(let i=floor((x-r)/SPAN);i<=floor((x+r)/SPAN);i++)for(let j=floor((z-r)/SPAN);j<=floor((z+r)/SPAN);j++){
 const k=binOf(i,j);if(!lows.has(k))lows.set(k,[]);lows.get(k).push(top)
}
export function tableHeight(x,z){
 let h=roadHeight(x,z)
 for(const top of lows.get(binOf(floor(x/SPAN),floor(z/SPAN)))??[])h=max(h,top(x,z))
 return h
}

// ---- What stands on it -------------------------------------------------------------
// [model of trattoria.js, x, z, turn, size]
export const standing=[
 ['candle',88,1,.4,1],['cook',103.5,2,.35,1],['pasta',92.5,12.5,.5,1],['basil',140,5,.2,1],['tomatoes',113,42.6,.3,1],['mozzarella',120,42.9,0,.85],['cruet',118,18,.8,1],
 ['mill',133.5,70.6,0,1],['salt',126.4,72.6,.6,1],['bread',110.5,69.6,.12,1],['parmesan',97,70.2,.4,1],['garlic',89.5,69.4,1,1],['garlic',86.6,71.8,2.6,.8],
 ['napkin',84.5,-27.6,0,1],['napkin',120,-28,0,1],['tomatoes',157.4,-21.4,1.2,.72],['garlic',101.8,40.8,.4,.9],['salt',156.4,94.8,0,.8],
 // Where the pasta is made: round the two trials at the north end.
 ['wheel',151,-74,3.56,1],['colander',97.6,-75.6,1.1,.85],['flour',mound.x,mound.z,mound.turn,mound.k],['pastamaker',mill.x,mill.z,mill.turn,mill.k],['pastasheet',mill.x,mill.z,mill.turn,mill.k],['tomatoes',94,-57,.9,.9],['basil',112,-57,1.3,1],
 ['cutter',153.6,-56.6,.12,.9],['grapes',88,-75.4,.4,1],['cruet',107,-75,2.2,1],['garlic',121,-74.6,0,1],['parmesan',131.5,-74,1,1],['candle',122,-94,2,.8],['mozzarella',100,-94,.4,.8],['mill',151,-101,0,1],['grapes',140,-110.5,2,.8]
]
export const chairs=[[92,-130,0],[136,-130,0],[177,-62,-PI/2],[88,114,PI],[132,114,PI]]
// Two forks hold up the banner over the line.
export const gantry={x:tourPath[0].x,z:tourPath[0].z,out:9.1,high:9.6}
export const tablePosts=[]
for(const s of [-1,1])tablePosts.push({x:gantry.x+s*gantry.out,z:gantry.z,r:.34,y0:0,y1:gantry.high+2},{x:gantry.x+s*gantry.out,z:gantry.z,r:1.55,y0:-.3,y1:1.25})
// Racks and rollers just under the sheet are no obstacle: its underside is.
const bareMill=pizzaSolids.pastamaker.filter(([u,w,r,,y1])=>abs(u)-r>mill.half||y1<2.9&&y1<sheetTop(w)-mill.thick-.5)
for(const [id,x,z,turn,k] of standing)tablePosts.push(...shaped(id==='pastamaker'?bareMill:pizzaSolids[id]??[],x,0,z,turn,k))
for(const [x,z,turn] of chairs)tablePosts.push(...shaped(pizzaSolids.chair??[],x,0,z,turn))
for(const s of [-1,1])for(let v=-grater.long/2;v<=grater.long/2+.01;v+=.4){
 const u=s*(graterHalf(v)-grater.thick/2);tablePosts.push({x:grater.x+v*grater.dx-u*grater.dz,z:grater.z+v*grater.dz+u*grater.dx,r:grater.thick/2+.06,y0:-.3,y1:grater.high})
}

// ---- Names, grip and sounds ------------------------------------------------------------
export const tourStart={x:tourPath[0].x,z:tourPath[0].z+3,a:0}
export const tourStarts=[['Pizza Run start',tourStart],...[['Rolling Pins',84],['Lasagne Leap',203],['Grater Tunnel',278]].map(([name,at])=>{const {x,z,turn}=beside(at);return [name,{x,z,a:turn}]})]
export const dinnerPlaces=[
 ['Pizza Run',71,56,'Dinner table'],['Cheese Drop',...['x','z'].map(k=>beside(31)[k]),'Jump'],['Rolling Pins',108,-16,'Rhythm'],['The Big Pizza',pizza.x,pizza.z,'Drift turn'],
 ['Lasagne Leap',...['x','z'].map(k=>beside(220)[k]),'Double'],['Grater Tunnel',grater.x,grater.z,'Narrow'],['Menu Bend',149,84,'Banked turn'],['Candle Corner',82,7,'Landmark'],['Pasta Corner',142,-42,'Hard trial'],['Cheese Heights',141,-64,'Extreme trial']
].map(p=>[p[0],round(p[1]*10)/10,round(p[2]*10)/10,p[3]])
export const dinnerRegion=(x,z)=>dinnerPlaces.reduce((a,b)=>hypot(a[1]-x,a[2]-z)<hypot(b[1]-x,b[2]-z)?a:b)
const onRoad=(x,z)=>abs(tourAt(x,z)?.off??99)<ROAD.half
export const tableGrip=(x,z)=>onRoad(x,z)?1.06:1
export function tableSurface(x,z){
 const d=hypot(x-pizza.x,z-pizza.z)
 if(d<pizza.board)return d<pizza.r&&pizzaHeight(x,z)>pizza.lift?'dirt':'wood'
 if(onSheet(x,z))return 'carpet'
 if(inFlour(x,z))return 'paper'
 return onRoad(x,z)?'stone':x>table.x0+2.6&&z>table.z0+9?'carpet':'wood'
}
// Where the cloth begins, and flour that has been spilled: [x, z, radius].
export const cloth={x0:62.8,z0:-24.6}
const dusted=[[79,-58,10],[127,-57,9],[104,-57,7],[143,-76,7.5],[96,-75,6.5]]
// What stands on the table, as the map shows it: [x, z, radius, color].
const tints={wheel:[5.6,[232,168,48]],colander:[5.4,[60,150,138]],candle:[3.6,[206,168,96]],cook:[2.4,[240,232,216]],pasta:[6,[240,222,170]],basil:[3,[96,150,62]],tomatoes:[3.6,[206,56,36]],mozzarella:[4.6,[232,234,238]],cruet:[2,[238,190,60]],mill:[1.9,[112,66,42]],salt:[1.4,[230,230,226]],bread:[5.4,[206,146,72]],parmesan:[2.2,[244,212,120]],garlic:[1.8,[240,228,214]],napkin:[2.6,[214,62,44]],grapes:[2.8,[122,66,126]],cutter:[2.4,[206,212,216]]}
const served=standing.flatMap(([id,x,z,,k])=>tints[id]?[[x,z,tints[id][0]*k,tints[id][1]]]:[])
export function tableChart(x,z){
 const o=tourAt(x,z)
 if(o&&abs(o.off)<ROAD.half){const v=o.along;return v>cheese.at&&v<cheese.at+cheese.line.at(-1)[0]?[232,184,60]:v>grater.from&&v<grater.to?[150,158,170]:[62,74,84]}
 const d=hypot(x-pizza.x,z-pizza.z)
 if(d<pizza.r)return pizzaHeight(x,z)>pizza.lift?(d>pizza.r-1.9?[196,128,60]:[214,86,48]):[190,140,84]
 if(onSheet(x,z))return [236,184,84]
 if(inFlour(x,z)||hypot(x-mound.x,z-mound.z)<1.3)return hypot(x-mound.x,z-mound.z)<.9?[238,160,52]:[226,216,200]
 for(const [X,Z,r,color] of served)if((x-X)**2+(z-Z)**2<r*r)return color
 if(x>cloth.x0&&z>cloth.z0){
   // Red gingham, as on the table: two bands of stripes, darkest where they cross.
   if(x<cloth.x0+.7||z<cloth.z0+.7)return [238,214,176]
   const k=(((x/2)%4+4)%4<2)+(((z/2)%4+4)%4<2)
   return [[206,132,104],[186,88,66],[164,56,44]][k]
 }
 // Boards painted petrol blue, with their joints, and flour where dough was rolled.
 const joint=((x-table.x0)/7.15)%1*7.15<.4,streak=.5+.5*sin(floor((x-table.x0)/7.15)*2.4+1)
 const base=joint?[26,62,70]:[42+8*streak,98+14*streak,108+12*streak]
 let white=0;for(const [X,Z,r] of dusted){const d=hypot(x-X,z-Z)/r;if(d<1)white=max(white,(1-d*d)*(.5+.5*sin(x*2.3+sin(z*1.7)*2)*sin(z*2.9+sin(x*1.3)*2)))}
 return base.map((c,i)=>c+([228,220,206][i]-c)*min(.75,white))
}
