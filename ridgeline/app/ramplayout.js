// Copied by tools/sync-mega-ramp.mjs from ridgeline-unreal, scripts/kitchen-ramp, 1e1ada03. Change it there.
// All numbers of the Big Dipper, the Kitchen's mega ramp. Change them here only, then run drive.mjs.
// One lap of the room: s = metres along the line from the edge of the start deck, w = metres to the right of its middle.
// South aisle: the drop and two mega gaps. West: rhythm up to the counter, a leap. North: rollers, up to the counter, islands. East: up and onto the table.
import {plan,profile,FLOOR} from './rampcourse.js'
const {sin,cos,tan,abs,min,max,hypot,PI,atan2,floor,ceil,round}=Math
export const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const TOP=48,HALF=7,START={x:206,z:141},LOW=-13.5,DECKY=.25
const WEST=-94,NORTH=-148,EAST=204,END=-36,R=[32,34,34,26]
// The room's flat places that the lane meets at their own height: [x0,x1,z0,z1], and the side of the lane it lies on.
export const HOMEX=148
export const COUNTER={x0:-60,x1:160,z0:-115,z1:98.94}
const L1=START.x-(WEST+R[0]),L2=START.z-R[0]-(NORTH+R[1]),L3=EAST-R[2]-(WEST+R[1]),L4=END-R[3]-(NORTH+R[2]),L5=EAST-R[3]-HOMEX
export const line=plan(START.x,START.z,0,[['straight',L1],['turn',90,R[0]],['straight',L2],['turn',90,R[1]],['straight',L3],['turn',90,R[2]],['straight',L4],['turn',90,R[3]],['straight',L5]])
export const LENGTH=line.length
const turns=line.parts.filter(p=>p.R)
export const banks=turns.map((p,i)=>({a:p.s0,b:p.s1,k:[1,1,1,.8][i],fore:14,aft:[12,12,12,6][i]}))
const B=banks.map(b=>[b.a-b.fore,b.b+b.aft])
const trap=(t,r=.2)=>{t=max(0,min(1,t));const k=1/(1-r);return t<r?k*t*t/2/r:t>1-r?1-k*(1-t)**2/2/r:k*(t-r/2)}
// Molds: here the worktop itself goes on past its edge, rolls down and becomes the lane, in one piece of the same wood.
// From s a to b everything between the lane and the worktop's edge (RIM) is filled. t: 0 at the lane's right edge, 1 at the worktop.
const RIM=COUNTER
// Jumps and a bowl molded into the wide wood beside the lane, in places of the room. Their height is added to the mold's.
// table: starts at x, z toward dir, u: [ramp, top, landing] in metres, h high, half wide. bowl: r to its edge, flat bottom, deep.
export const hits=[
 {kind:'table',x:-73.5,z:35.3,dir:[0,-1],u:[6.5,5,7.5],h:1.7,half:4},{kind:'table',x:-73.5,z:9.3,dir:[0,-1],u:[6.5,6,7.5],h:1.9,half:4},
 {kind:'table',x:-73.5,z:-14.7,dir:[0,-1],u:[7,2,7],h:1.2,half:4},{kind:'table',x:37.5,z:-128,dir:[1,0],u:[6.5,5,7.5],h:1.7,half:4},
 {kind:'bowl',x:173,z:-113,r:10.5,flat:3.5,deep:2.8,ring:2.5}]
export const hitUV=(h,x,z)=>[(x-h.x)*h.dir[0]+(z-h.z)*h.dir[1],-(x-h.x)*h.dir[1]+(z-h.z)*h.dir[0]]
export function hitAt(x,z){let y=0;for(const h of hits){
 if(h.kind==='bowl'){const d=hypot(x-h.x,z-h.z);if(d<h.r+h.ring)y+=d<h.flat?-h.deep:d<h.r?-h.deep*(1-((d-h.flat)/(h.r-h.flat))**1.8):.35*sin(PI*(d-h.r)/h.ring)**2;continue}
 const [u,v]=hitUV(h,x,z),[a,b,c]=h.u;if(u<=0||u>=a+b+c||abs(v)>h.half+3.5)continue
 y+=h.h*(u<a?(u/a)**1.6:u<a+b?1:(1-(u-a-b)/c)**1.6)*(1-smooth(h.half,h.half+3.5,abs(v)))}return y}
// The mold's own waves rest there.
const still=(x,z)=>{let k=1;for(const h of hits){if(h.kind==='bowl')k*=smooth(h.r,h.r+4,hypot(x-h.x,z-h.z));else{const [u,v]=hitUV(h,x,z),n=h.u[0]+h.u[1]+h.u[2];k*=1-smooth(-7,-1,u)*(1-smooth(n+1,n+7,u))*(1-smooth(h.half,h.half+5,abs(v)))}}return k}
export const molds=[{id:'counter',a:172,b:730,roll:[13,.8]},{id:'corner',a:803,b:914,roll:[13,.5]}]
const clampTo=(v,a,b)=>max(a,min(b,v))
for(const m of molds){
 // The lane's edge at s, also beside a gap, and the place on the worktop's edge that belongs to it.
 m.edge=s=>{const p=line.at(s),w=half(s),g=gaps.find(g=>s>g.d0&&s<=g.d1);const y=g?g.h0+(g.h1-g.h0)*(s-g.d0)/(g.d1-g.d0):surface(s,HALF);return [p.x+sin(p.a)*w,y,p.z-cos(p.a)*w]}
 m.rim=e=>[clampTo(e[0],RIM.x0,RIM.x1),clampTo(e[2],RIM.z0,RIM.z1)]
 // Away from the lane its steps and lips soften: heights averaged over 14 m.
 let soft=null;const calm=s=>{if(!soft){soft=[];for(let i=0,n=ceil((m.b-m.a)/.5);i<=n;i++){let v=0,k=0;for(let d=-7;d<=7;d+=.5){const q=1-abs(d)/7.5;v+=q*m.edge(clampTo(m.a+i*.5+d,m.a,m.b))[1];k+=q}soft.push(v/k)}}
  const u=clampTo((s-m.a)*2,0,soft.length-1.001),i=floor(u);return soft[i]+(soft[i+1]-soft[i])*(u-i)}
 m.y=(s,t,y0,k=1)=>{const q=smooth(0,.4,t);y0+=(calm(s)-y0)*q;const [l,h]=m.roll,e=sin(PI*clampTo(t,0,1))**2*smooth(m.a,m.a+10,s)*smooth(m.b,m.b-10,s)*k;return y0*(1-trap(t,.24))+h*e*(1-cos((s-m.a)/l*2*PI))/2}
 m.at=(s,t)=>{const e=m.edge(s),[x,z]=m.rim(e);const X=e[0]+(x-e[0])*t,Z=e[2]+(z-e[2])*t;return [X,m.y(s,t,e[1],still(X,Z))+hitAt(X,Z),Z]}
 m.wide=s=>{const e=m.edge(s),[x,z]=m.rim(e);return hypot(x-e[0],z-e[2])}
 // Back from a place in the room: straight across to the lane, or in the corners along the ray from the worktop's corner.
 m.find=(x,z)=>{const [kx,kz]=m.rim([x,0,z]),d=hypot(x-kx,z-kz);if(d<1e-6||d>48)return null;const ux=(x-kx)/d,uz=(z-kz)/d
  for(const p of line.parts){if(p.s1<m.a||p.s0>m.b)continue;const o=p.at(p.s0);let s,k
   if(!p.R){const nx=sin(o.a),nz=-cos(o.a),v=ux*nx+uz*nz;if(v>-1e-6)continue;k=(HALF-((kx-o.x)*nx+(kz-o.z)*nz))/v;s=p.s0-((kx+ux*k-o.x)*cos(o.a)+(kz+uz*k-o.z)*sin(o.a))}
   else{const cx=o.x+sin(o.a)*p.R,cz=o.z-cos(o.a)*p.R,fx=kx-cx,fz=kz-cz,b=fx*ux+fz*uz,q=b*b-(fx*fx+fz*fz-(p.R-HALF)**2);if(q<0)continue
    k=-b+Math.sqrt(q);const ex=kx+ux*k,ez=kz+uz*k;let a=atan2(cx-ex,ez-cz)-o.a;a=atan2(sin(a),cos(a));s=p.s0+a*p.R}
   if(k<d||s<max(m.a,p.s0)-1e-6||s>min(m.b,p.s1)+1e-6)continue
   return m.y(s,1-d/k,m.edge(s)[1],still(x,z))+hitAt(x,z)}return null}}
// Wings: on the lane's other side the wood goes on to the worktops along the walls, where the lane runs at their height.
// s from a to b, wider by `flare` at both ends of the way; far: where the wall's worktop is flat (x or z). t: 0 at the lane's left edge, 1 there.
export const wings=[{id:'west',a:386,b:434,flare:6,far:-120.8},{id:'north',a:696,b:723,flare:4.5,far:-175.8},{id:'east',a:899,b:909,flare:3.5,far:220.8}]
for(const g of wings){const p=line.at(g.a);g.long=abs(sin(p.a)*(g.far-p.x)-cos(p.a)*(g.far-p.z))-HALF
 // Both ends are cut in a round: a quarter circle out of the lane's edge and another into the worktop's.
 const round=d=>{const q=max(0,g.flare-d);return g.flare-Math.sqrt(g.flare**2-min(g.flare,q)**2)}
 g.end=(t,k)=>k*(round(t*g.long)+round((1-t)*g.long))+(k<0?g.a:g.b)
 let soft=null;const calm=s=>{if(!soft){soft=[];for(let i=0;i<=(g.b-g.a+2*g.flare)*2+2;i++){let v=0,k=0;for(let d=-6;d<=6;d+=.5){const q=1-abs(d)/6.5;v+=q*surface(g.a-g.flare+i*.5+d,-HALF);k+=q}soft.push(v/k)}}const u=max(0,min(soft.length-1.001,(s-g.a+g.flare)*2)),i=floor(u);return soft[i]+(soft[i+1]-soft[i])*(u-i)}
 g.y=(s,t)=>{const y=surface(s,-HALF);return (y+(calm(s)-y)*smooth(0,.4,t))*(1-trap(t,.3))}
 g.at=(s,t)=>{const p=line.at(s),w=-HALF-t*g.long;return [p.x+sin(p.a)*w,g.y(s,t),p.z-cos(p.a)*w]}
 g.find=(x,z)=>{const s=g.a-((x-p.x)*cos(p.a)+(z-p.z)*sin(p.a)),t=(-((x-p.x)*sin(p.a)-(z-p.z)*cos(p.a))-HALF)/g.long;return t>=0&&t<=1&&s>=g.end(t,-1)&&s<=g.end(t,1)?g.y(s,t):null}}
export const inWing=s=>max(0,...wings.map(g=>smooth(g.a-g.flare-7,g.a-g.flare-1,s)*smooth(g.b+g.flare+7,g.b+g.flare+1,s)))
// The worktops along the walls, flat at height 0: [x0,x1,z0,z1]. The stove stands between the second and the third; the last is Bakery Row in the east.
// Doorways through the cabinets under the molds, open from the floor to `top`, in places of the room (The Helter-Skelter runs through).
export const doors=[{x0:-65.2,x1:-54,z0:141,z1:149,top:-17},{x0:-36,x1:-24,z0:-158,z1:-152,top:-17}] // south, north
export const WALLS=[[-142,-120.8,-195,179],[-119,-9.4,-197,-175.8],[32.6,197,-197,-175.8],[220.8,242,-98,130]]
const inMold=s=>max(0,...molds.map(m=>smooth(m.a-7,m.a-1,s)*smooth(m.b+7,m.b+1,s)))
// Home: the dinner table itself rises toward the lane, on both sides of it, and reaches out past its edge at x1. Each side has its own width.
const homeA=LENGTH-(EAST-R[3]-6-HOMEX)
export const home={a:homeA,b:LENGTH,wide:w=>w>0?8:5}
export const inHome=s=>smooth(homeA,homeA+7,s)
// How far it reaches beside the lane, in metres: all of it on the table, and in a curve to nothing where it begins.
home.reach=(s,k)=>{const x=line.at(s).x,u=min(1,max(0,(x-COUNTER.x1)/(line.at(homeA).x-COUNTER.x1)));return home.wide(k)*(k>0?.72+.28*smooth(COUNTER.x1,COUNTER.x1-6,x):1)*(1-u)**1.7}
// d metres beside the lane's edge, on side k: the height falls softly to the table's.
home.y=(s,k,d)=>max(0,surface(s,k*HALF))*(1-smooth(0,1,d/home.wide(k)))
home.at=(s,k,d)=>{const p=line.at(s),w=k*(half(s)+d);return [p.x+sin(p.a)*w,home.y(s,k,d),p.z-cos(p.a)*w]}
// Where the lane is open on its right side: [from s, to s].
export const openings=molds.map(m=>[m.a,m.b])
const table=(run,up,flat,R=8)=>[['bend',up,R],['run',run],['bend',0,3],['flat',flat],['bend',-up,3],['run',run],['bend',0,R]]
// A step of a climbing rhythm, for fast cars: up by `rise` at `up` degrees, then level. The crest is round (radius C) and ends in a flat lip of k degrees, so that they float on to the level part.
// The foot is round too: under a radius of 20 m the low F1 car loses 3 to 5 m/s there at once.
const float=(rise,up,flat,R,C,k)=>{const c=a=>cos(a*PI/180),h=R*(1-c(up))+C*(c(k)-c(up))+3*(1-c(k));return [['bend',up,R],['run',(rise-h)/sin(up*PI/180)],['bend',k,C],['bend',0,3],['flat',flat]]}
export const MIDR=-5
// Searched with all 13 land vehicles at their speeds of version 29 (rhythm.mjs): each jump of a rhythm is 13 to 17 m long and ends on a level part or a slope down.
export const shape=[
 ['flat',4],['bend',-40,16],['run',9],['bend',0,28],['bend',4.3,28],['run',6.3],
 ['gap',11.5,-1,-27],['run',41.7],['bend',0,44],['until',116.4],['bend',7.1,34],['run',7.5],
 ['gap',13.5,-1.6,-25.7],['to',-17,46],['flat',2],['ease',26,LOW+17],['until',B[0][1]+3],
 // West: three steps up to the counter, over the edge again and the leap.
 ...float(4.583,13.7,8.3,23,40.7,3.2),...float(4.583,13.7,8.3,23,40.7,3.2),...float(4.583,13.7,8.3,23,40.7,3.2),['until',432.3],
 ['bend',-13.6,24],['run',7.4],['bend',3.9,30],['run',3],['gap',5.5,-1.5,-13.5],['to',LOW,60],['until',B[1][1]+1],
 // North: two long whoops, one climb to the counter, two islands down.
 ['hops',2,{lip:7.6,high:.95,top:7.4,slope:11.2,rest:3,foot:20}],...float(-LOW+.25,20.5,4,24,47,5.9),['until',729.7],
 ['bend',-5,24],['run',1],['bend',6.5,24],['run',1.5],['gap',5,-.8,0],['flat',8],['bend',-10.4,24],['run',.5],['bend',1,24],['run',1.5],['gap',5,-.8,-9.3],['to',MIDR,40],['until',B[2][1]],
 // East: up beside the dresser, through the last bank and home onto the table.
 ['ease',B[3][0]-B[2][1],2.4-MIDR],['until',B[3][1]],['ease',21,.012-2.4],['until',LENGTH]]
// The two mega gaps have two lengths side by side, as on a real mega ramp: the left side and the middle begin earlier,
// with a level shelf for slow cars. Whoever keeps to the middle or the left makes it with every car.
// split: the left side ends here. long: the right side starts this much further on. shelf: [metres after the lip, height against the lip].
export const SPLIT=2
shape.gaps=[{split:SPLIT,long:9,shelf:[7,-1.6]},{split:SPLIT,long:8,shelf:[7.4,-2.3]}]
const J=profile(0,TOP,0,shape)
export const pieces=J.pieces,gaps=pieces.filter(p=>p.gap)
// Middle height at s, or null over a gap. w picks the side at the mega gaps.
export function mid(s,w=9){
 if(s<0)return TOP
 let lo=0,hi=pieces.length-1;while(lo<hi){const m=(lo+hi)>>1;if(s<=pieces[m].d1)hi=m;else lo=m+1}
 const p=pieces[lo],g=p.gap?p:pieces[lo-1];if(s>p.d1+1e-6)return null
 if(g?.split){const t=tan(g.a1*PI/180);if(w>g.split)return p.gap||s<p.d0+g.long?null:p.at(s)
  if(s<g.d0+g.shelf[0])return null
  // Shelf and hill, with a rounded edge between them.
  const a=g.h0+g.shelf[1],b=g.h1+(s-g.d1)*t,q=max(0,1-abs(a-b)/2.4);return p.gap||s<g.d1+20?min(a,b)-q*q*.6:p.at(s)}
 return p.gap?null:p.at(s)
}
// The banks: hollow walls that rise to the outside, w from -7 (outside) to 7.
export const steep=s=>max(...banks.map(b=>smooth(b.a-b.fore,b.a+5,s)*smooth(b.b+b.aft,b.b-5,s)*b.k))
export const bankRise=(s,w)=>{const k=steep(s);if(!k)return 0;const t=max(0,(HALF-w)/(2*HALF));return k*(1.2*t+8.8*t**3.1)}
// The lane is a shallow trough: its sides lead a car back to the middle. It is level where it meets the counter and the table.
export const level=s=>smooth(LENGTH-12,LENGTH-4,s)
export const dish=(s,w)=>.62*max(0,(min(HALF,abs(w))-2.6)/4.4)**2*(1-steep(s))*smooth(0,7,s)*(1-inHome(s))*(1-(w>0?inMold(s):inWing(s)))
export const surface=(s,w)=>{const y=mid(s,w);return y===null?null:y+bankRise(s,w)+dish(s,w)}
// The lane narrows before the table, so that the table can rise beside it: w is stretched to fit.
export const half=s=>HALF-1.25*smooth(LENGTH-23,LENGTH-13,s)
export const point=(s,W)=>{const p=line.at(s),y=surface(s,W),w=W*half(s)/HALF;return {x:p.x+sin(p.a)*w,y,z:p.z-cos(p.a)*w,a:p.a}}
// Outside of every bank a wall goes on from the lane's edge, steeper and then leaning in, so that a car that steers late comes back.
// At the ends of the bank it is as low as a curb. t from 0 (the lane's edge) to 1 (its top).
export const wallHigh=s=>.55+4*smooth(.25,.9,steep(s))
export const wall=(s,t,out=0)=>{const k=min(1,steep(s)),p=point(s,-HALF),h=wallHigh(s),a0=80-18*k,a1=90+38*k,n=12;let x=0,y=0;for(let i=0;i<n;i++){const a=(a0+(a1-a0)*t*(i+.5)/n)*PI/180;x+=cos(a)*h*t/n;y+=sin(a)*h*t/n}
 const a=(a0+(a1-a0)*t)*PI/180;x+=sin(a)*out;y-=cos(a)*out;return {x:p.x-sin(p.a)*x,y:p.y+y,z:p.z+cos(p.a)*x,a:p.a}}
// Back from a place in the room to s and w: only for the test drives.
const N=ceil(LENGTH/.5),P=Array.from({length:N+1},(_,i)=>line.at(i*.5))
const cells=new Map();for(const [i,p] of P.entries())for(let X=floor(p.x/8)-2;X<=floor(p.x/8)+2;X++)for(let Z=floor(p.z/8)-2;Z<=floor(p.z/8)+2;Z++){const k=X*1e4+Z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i)}
export function locate(x,z){
 const l=cells.get(floor(x/8)*1e4+floor(z/8));if(!l)return null
 let b=-1,d=1e9;for(const i of l){const q=(P[i].x-x)**2+(P[i].z-z)**2;if(q<d){d=q;b=i}}
 const p=P[b],dx=x-p.x,dz=z-p.z;let s=b*.5-(dx*cos(p.a)+dz*sin(p.a)),w=dx*sin(p.a)-dz*cos(p.a)
 const c=line.parts.find(q=>s<=q.s1&&s>=q.s0);if(c?.R){const q=line.at(s);w=(x-q.x)*sin(q.a)-(z-q.z)*cos(q.a)}
 return {s,w:w*HALF/half(s)}
}
// The way up: a bridge from the counter's corner over the lane, then a climbing rhythm along the south wall to the deck.
export const UP={x:-54,z:153.4,R:15,half:3.4,from:99,top:199}
const upLine=plan(UP.x,UP.from-.6,270,[['straight',UP.z-UP.from-UP.R+.6],['left',90,UP.R],['straight',UP.top-UP.x-UP.R]])
export const upLength=upLine.length
// Seven steps, all alike: fast cars fly from each lip on to the next level part, 15 to 17 m.
const st=float(TOP/7,20.5,1,23,44,5.6).slice(0,4),climbs=profile(0,0,0,st).d,rest=['flat',(upLength-65.5-7*climbs)/6]
export const upShape=[['flat',62],...Array(7).fill([...st,rest]).flat().slice(0,-1),['until',upLength]]
const Up=profile(0,0,0,upShape)
export const upHeight=u=>u<=0?0:u>=upLength?TOP:Up.pieces.find(p=>u<=p.d1).at(u)
export const upPoint=(u,w)=>{const p=upLine.at(u);return {x:p.x+sin(p.a)*w,y:upHeight(u),z:p.z-cos(p.a)*w,a:p.a}}
export const DECK={x0:206,x1:221.5,z0:134,z1:UP.z+UP.half}
export const height=(x,z)=>{
 const q=locate(x,z);if(q&&abs(q.w)<=HALF+.01&&q.s<=LENGTH&&q.s>=-14)return surface(q.s,q.w)??FLOOR
 if(q&&q.s>=home.a&&q.s<=LENGTH){const k=q.w>0?1:-1,d=abs(q.w)*half(q.s)/HALF-half(q.s);if(d<=home.reach(q.s,k))return home.y(q.s,k,d)}
 for(const m of [...molds,...wings]){const y=m.find(x,z);if(y!==null)return y}
 if(WALLS.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d))return 0
 if(x>=COUNTER.x0&&x<=COUNTER.x1&&z>=COUNTER.z0&&z<=COUNTER.z1)return 0
 return FLOOR
}
