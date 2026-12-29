// The Kitchen's offroad end: potatoes spilled over a sack, a sink full of
// dishes and a gas hob, with trials built over them. Layout, surfaces and contact only.
// offroadscape.js draws it. No renderer imports: the browser physics, the room
// server and the tests share this file. One unit is about 3.5 cm.
import {heightField} from './height.js'
import {tops} from './tops.js'
import {createCovers} from './covers.js'
import {byCourse,beside} from './stages.js'
const {abs,min,max,sin,cos,hypot,floor,round,sign,sqrt,PI,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
let seed=2718
const rand=()=>(seed=seed*16807%2147483647)/2147483647
// Everything here lies north of the original counter, which ends at `south`.
export const south=-55,north=-115
export const offroadPlaces=[
 ['Spud Quarry',-42,-84,'Tower of Books'],['The Sink',5.5,-88,'Sink or Swim'],
 ['Burner Row',32,-99,'Cast-iron grates'],['Chopping Block',35,-70,'Offroad trial']
]
export function offroadRegion(x,z){
 if(x< -25)return offroadPlaces[0]
 if(x<11)return offroadPlaces[1]
 return offroadPlaces[z< -85.5?2:3]
}

// The trials run over all this. Highest that anything may reach below them.
const ceiling=(x,z)=>byCourse[1].bed(x,z,99)
const fits=(x,z,r,top)=>beside(1,x,z)>r||[0,1,2,3,4].every(i=>top<ceiling(x+(i&&r*cos(i*PI/2)),z+(i&&r*sin(i*PI/2))))
// ---- Scanned objects ---------------------------------------------------------
// {id, x, z, y, a, s, tilt, roll}: y is the underside, a the heading, s the size
// [x, y, z] against the scan, tilt and roll the rise per unit along its own
// z and x. Leaning is a shear, so the drawn object and the surface agree.
const maps=Object.fromEntries(Object.entries(tops).map(([id,[cols,rows,pitch,high,text]])=>
 [id,{cols,rows,pitch,high,data:Uint8Array.from(atob(text),c=>c.charCodeAt(0))}]))
export const items=[]
function place(id,x,z,{y=0,a=0,s=1,tilt=0,roll=0}={},list=items){
 const size=Array.isArray(s)?s:[s,s,s]
 const o={id,x,z,y,a,s:size,tilt,roll,c:cos(a),n:sin(a)}
 list.push(o)
}
// Height of an object's top at a point, or -Infinity beside it.
export function topAt(o,x,z){
 const m=maps[o.id],u=x-o.x,v=z-o.z
 const p=u*o.c-v*o.n,q=u*o.n+v*o.c
 const i=p/o.s[0]/m.pitch+(m.cols-1)/2,j=q/o.s[2]/m.pitch+(m.rows-1)/2
 if(i<0||j<0||i>=m.cols-1||j>=m.rows-1)return -Infinity
 const I=floor(i),J=floor(j),f=i-I,g=j-J,k=J*m.cols+I,d=m.data
 const h=(d[k]*(1-f)+d[k+1]*f)*(1-g)+(d[k+m.cols]*(1-f)+d[k+m.cols+1]*f)*g
 return h<2?-Infinity:o.y+h/255*m.high*o.s[1]+o.tilt*q+o.roll*p
}
const reach=o=>{const m=maps[o.id];return hypot(m.cols*o.s[0],m.rows*o.s[2])*m.pitch/2}

// ---- Spud Quarry: a hessian sack in deep folds ----------------------------------
export const sack={x:-42,z:-84,w:32,d:54,step:.25}
const quarryLine=z=>-42+5.5*sin((z+60)*.125)
const peak=(x,z,w,d)=>exp(-((x/w)**2+(z/d)**2))
function cloth(x,z){
 const u=x-sack.x,v=z-sack.z,edge=ease(min(sack.w/2-abs(u),sack.d/2-abs(v))/3.4)
 const off=x-quarryLine(z),lane=1-ease((abs(off)-1.6)/4)
 // Tall heaps beside the trail and one climb across it.
 const heaps=4.1*peak(u+9,v-13,6,8)+3.6*peak(u-9,v-5,5.4,7)+4.4*peak(u+8,v+13,6.4,8)+3.4*peak(u-10,v+19,5,6)+2.6*peak(u-7,v-21,5,4)
 const climb=2.7*peak(0,v+4,40,4.6)
 const folds=.42*abs(sin(u*.52+v*.31+.6*sin(v*.4)))+.24*abs(sin(v*.83-u*.36))+.07*sin(u*2.1+v*1.3)*sin(v*1.7)
 const twist=.42*sin(v*1.02)*clamp(off/1.1,-1,1)*lane
 return edge*(.16+heaps*(1-.82*lane)+climb+folds+twist)
}
export const sackCols=round(sack.w/sack.step),sackRows=round(sack.d/sack.step)
export const sackData=new Float32Array((sackCols+1)*(sackRows+1)*3)
for(let j=0,k=0;j<=sackRows;j++)for(let i=0;i<=sackCols;i++){
 const x=sack.x-sack.w/2+i*sack.step,z=sack.z-sack.d/2+j*sack.step
 sackData[k++]=x;sackData[k++]=max(0,byCourse[1].bed(x,z,cloth(x,z)));sackData[k++]=z
}
const sackField=heightField(sackData,sackCols,sackRows,0,0)
const onSack=(x,z)=>abs(x-sack.x)<sack.w/2&&abs(z-sack.z)<sack.d/2
const sackAt=(x,z)=>onSack(x,z)?sackField((x-sack.x+sack.w/2)*.3/sack.step,(z-sack.z+sack.d/2)*.3/sack.step):0
{
 // Two of these in the same place? They are as round below as above. Of the
 // ginger only the top is known, so nothing goes under it.
 const under=(o,top)=>o.id==='ginger'?-Infinity:2*o.y+maps[o.id].high*o.s[1]-top
 const meets=o=>{
   const r=reach(o),near=items.filter(p=>hypot(p.x-o.x,p.z-o.z)<r+reach(p)),legs=byCourse[1].posts.filter(p=>hypot(p.x-o.x,p.z-o.z)<r+.75)
   if(near.length||legs.length)for(let x=o.x-r;x<=o.x+r;x+=.12)for(let z=o.z-r;z<=o.z+r;z+=.12){
     const top=topAt(o,x,z)
     if(top===-Infinity)continue
     if(legs.some(p=>hypot(p.x-x,p.z-z)<.75))return true
     for(const p of near){const t=topAt(p,x,z);if(t>-Infinity&&min(t,top)>max(under(p,t),under(o,top))-.03)return true}
   }
   return false
 }
 for(const [x,z,a,s] of [[-52,-71,.4,.62],[-32.5,-80,2.7,.6],[-51,-97,1.1,.7],[-31.5,-101,.2,.58]])
   if(fits(x,z,3*s,sackAt(x,z)+maps.ginger.high*s-.9))place('ginger',x,z,{a,s,y:sackAt(x,z)-.9})
 // Half buried in the trail, larger beside it. One that would lie inside another
 // rolls to the nearest free spot.
 const bury=(id,x0,z0,size,show)=>{
   const s=[0,1,2].map(()=>size*(.88+rand()*.24)),high=maps[id].high*s[1],a=rand()*2*PI
   for(let k=0;k<90;k++){
     const r=.26*sqrt(k),x=x0+r*cos(k*2.4),z=z0+r*sin(k*2.4)
     const y=min(sackAt(x,z),sackAt(x+.7,z),sackAt(x-.7,z),sackAt(x,z+.7),sackAt(x,z-.7))-high*(1-show),spot=[]
     if(!onSack(x+1,z)||!onSack(x-1,z)||!fits(x,z,1.4*size,y+high))continue
     place(id,x,z,{a,s,y},spot)
     if(!meets(spot[0])){items.push(spot[0]);return}
   }
 }
 for(let z=-62,i=0;z>-107;z-=1.55,i++){
   const side=i%2?1:-1
   bury(i%5===3?'onion':'potato',quarryLine(z)+side*(.35+rand()*1.1),z,.62+rand()*.2,.34+rand()*.17)
 }
 for(let i=0;i<74;i++){
   const z=-60.5-rand()*47,side=i%2?1:-1,d=3+rand()*8.5,x=quarryLine(z)+side*d
   if(!onSack(x+1,z)||!onSack(x-1,z))continue
   bury(['potato','potato','onion','potato'][i%4],x,z,1.05+rand()*.6,.62+rand()*.2)
 }
}

// ---- The Sink --------------------------------------------------------------------
export const basin={x:-7,z:-86,w:30,d:32,deep:4.2,wall:1,corner:3.4,water:-4.02}
// Signed distance to the rounded rim, negative inside.
export function rim(x,z){
 const u=abs(x-basin.x)-basin.w/2+basin.corner,v=abs(z-basin.z)-basin.d/2+basin.corner
 return hypot(max(0,u),max(0,v))+min(0,max(u,v))-basin.corner
}
export const drain={x:-7,z:-86,r:1.5}
export function basinAt(x,z){
 const d=-rim(x,z)
 if(d<=0)return 0
 const fall=ease(d/basin.wall)
 return -basin.deep*fall-.05*clamp((d-1)/8)-.07*(1-ease((hypot(x-drain.x,z-drain.z)-1.2)/.4))
}
const floorOf=-basin.deep-.03
{
 // Two chopping boards lead out again, on the right, clear of Sink or Swim.
 // Each stands on the floor and leans on the steel edge, a hand's breadth past it.
 const ramp=(x,z0,z1,w)=>{
   const long=12.85,wide=7.04,edge=basin.z+sign(z1-z0)*(basin.d/2-.03),lift=.11
   const at=z=>floorOf-.01+(lift-floorOf)*(z-z0)/(edge-z0)
   place('board',x,(z0+z1)/2,{a:PI/2,s:[abs(z1-z0)/long,.2,w/wide],roll:-(lift-floorOf)/(edge-z0),y:at((z0+z1)/2)})
 }
 ramp(4.7,-82,-69.6,4.4)
 ramp(4.7,-91.4,-102.4,4.4)
 // Plates stacked on each other, one that leans on a stack, cutlery laid on them
 // and tins between, clear of the trial's legs. Heights are where each touches
 // what is below it, so none passes through another: [id, x, z, size, y, tilt, roll, a].
 for(const [id,x,z,s,y,tilt,roll,a] of [
   ['plate',-12.2,-84.6,1.2,-4.238,0,0,4.83],['plate',-12.2,-84.6,1.2,-4.071,0,0,4.85],['plate',-12.2,-84.6,1.2,-3.904,0,0,3.09],
   ['plate',-17.7,-79.9,1.2,-4.204,0,0,1.71],['plate',-17.7,-79.9,1.2,-4.037,0,0,0.32],['plate',-7.7,-84.2,1.1,-3.789,-0.168,0.179,2.3],
   ['plate',-6,-90.4,1.15,-4.245,0,0,2.45],['plate',-6,-90.4,1.15,-4.084,0,0,0.27],['plate',-6.2,-97,1,-4.21,0,0,0.29],
   ['plate',-6.2,-97,1,-4.07,0,0,6],['spoon',-6,-90.4,0.8,-3.8,0,0,0.35],['spoon',-13.6,-90.2,1,-3.881,0.16,-0.042,0.5],
   ['sardines',1.95,-85.6,1,-4.221,0,0,1.5],['sardines',-18.2,-88.6,1,-4.203,0,0,0.3]])place(id,x,z,{s:id==='plate'?[s,s*.8,s]:s,y,tilt,roll,a})
}

// ---- Burner Row --------------------------------------------------------------------
// Boxes: [x, z, width, depth, underside, top].
export const hob={x:32,z:-99,w:36,d:24,apron:1.6,y:.56,top:.92,grates:[23.3,40.7]}
export const burners=[[23,-93.5,2.1],[23,-104.5,1.7],[41,-93.5,1.7],[41,-104.5,2.1]]
export const bars=[]
const bar=(x,z,w,d,top=hob.top)=>bars.push([x,z,w,d,top-.3,top])
// [x, z, radius, height over the plate]
export const knobs=[25,29,35,39].map(x=>[x,-86.55,.62,.8])
{
 const b=.36
 for(const cx of hob.grates){
   // Frame of one grate, with a rail down each side of a burner.
   for(const s of [-1,1]){bar(cx+s*8.3,hob.z,b,21.4);bar(cx,hob.z+s*10.5,16.6,b)}
   bar(cx,hob.z,16.6,b)
   for(let k=1;k<20;k++){
     const x=cx-8.3+k*16.6/20
     // Fingers stop short, first on one side of the lane and then the other.
     for(const [z,sign] of [[-93.5,1],[-104.5,-1]]){
       const open=k%6===3?1:k%6===0?-1:0
       if(!open)bar(x,z,b,10.2)
       else bar(x,z+sign*open*2.9,b,4.4)
     }
   }
 }
}
const smallRamp=(x0,x1,z,y0,y1)=>{
 const d=abs(x1-x0)
 place('board',(x0+x1)/2,z,{s:[d/12.85,.14,4.4/7.04],roll:(y1-y0)/(x1-x0),y:(y0+y1)/2})
}
// A thin board from the worktop onto the edge of the hob. Heights of its underside.
{const k=.127;smallRamp(9.6,14.76,-104.5,.005,.005+k*5.16);smallRamp(49.24,54.4,-93.5,.005+k*5.16,.005)}

// ---- Upright things: posts for props.js, [x, z, radius, height] -----------------------
export const tap={x:-7,z:-108.4}
// Scans nobody drives on.
// kitchensolids.js makes them solid.
export const scenery=[]
place('pot',23,-92.6,{y:hob.top,a:.6},scenery)
place('casserole',41,-105.4,{y:hob.top,a:.25},scenery)
place('kettle',55,-106.4,{a:2.2},scenery)
place('jug',11.4,-94.6,{a:1.9},scenery)
place('teapot',11.4,-81,{a:.5},scenery);place('cup',15.4,-80.6,{a:2},scenery)
place('bananas',56.6,-87.6,{a:.3},scenery)
place('milk',57.6,-58.4,{a:.4},scenery);place('tomatoes',27.6,-58.4,{a:.7},scenery);place('beans',23.4,-58.2,{a:-.5},scenery)
place('cheesebox',-30,-55.2,{a:.2},scenery)
place('soap',-18.6,-108.8,{a:.5},scenery);place('cleaner',-14.4,-109.6,{a:-.3},scenery)
place('duck',-12.2,-96,{y:floorOf,a:.9,s:.9},scenery);place('bowl',-8.1,-75.1,{y:floorOf,a:1,s:.92},scenery)
place('basket',-9.5,-60.4,{a:.12},scenery)
// Each one lies where it touches what is under it.
for(const [id,x,z,y,a] of [['potato',-9.5,-60.4,0.2,0.5],['onion',-7.61,-59.72,0.2,1.4],['potato',-11.88,-60.11,0.2,4.8],['onion',-7.56,-61.84,0.2,3.5],['potato',-10.01,-62.15,0.2,0.6],['lemon',-9.25,-58.32,0.2,2.6],['onion',-11.3,-57.77,0.2,2.9],['lemon',-13.03,-62.09,0.3,1],['onion',-5.89,-60.53,0.2,4.4],['potato',-6.23,-58.38,0.82,0.7],['lemon',-12.93,-58.78,1.01,2.3],['onion',-6.14,-62.62,1.2,3.1],['potato',-11.1,-61.11,1.53,2.6],['lemon',-8.33,-63.26,1.33,3.5]])
 place(id,x,z,{y,a},scenery)
// Loose fruit for props.js: [kind, x, z].
export const looseFruit=[['lime',30.6,-57.6],['lime',19.4,-57.4],['lime',10.6,-88.4],['lime',-21.7,-57.6],['lemon',34.4,-58.2],['lemon',9.8,-58.6],['lemon',-24.2,-112],['apple',45.4,-58],['apple',5.4,-58.8],['apple',12.4,-111.4]]

// ---- Surface under the tires -------------------------------------------------------------
const SPAN=4,bins=new Map(),key=(i,j)=>(i+64)*256+j+64
function zone(x,z,rx,rz,fn){
 for(let i=floor((x-rx)/SPAN);i<=floor((x+rx)/SPAN);i++)for(let j=floor((z-rz)/SPAN);j<=floor((z+rz)/SPAN);j++){
   const k=key(i,j)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(fn)
 }
}
// Boards held up at an end, or at both, are open underneath.
const raised=items.filter(o=>o.id==='sungka'||o.id==='board'&&(o.y>1||abs(o.roll)>.3))
const undersideOf=(o,x,z)=>o.y+o.tilt*((x-o.x)*o.n+(z-o.z)*o.c)+o.roll*((x-o.x)*o.c-(z-o.z)*o.n)
export const offroadCovers=raised.map(o=>({x:o.x,z:o.z,reach:reach(o),top:(x,z)=>topAt(o,x,z),low:(x,z)=>undersideOf(o,x,z)}))
const covers=createCovers(offroadCovers)
for(const o of items)if(!raised.includes(o)){const r=reach(o);zone(o.x,o.z,r,r,(x,z)=>topAt(o,x,z))}
const block=([x,z,w,d,,top])=>zone(x,z,w/2,d/2,(u,v)=>abs(u-x)<=w/2&&abs(v-z)<=d/2?top:-Infinity)
block([hob.x,hob.z+hob.apron/2,hob.w,hob.d+hob.apron,0,hob.y]);bars.forEach(block)
for(const [x,z,r] of burners)zone(x,z,r,r,(u,v)=>hypot(u-x,v-z)<r?hob.top-.16:-Infinity)
// The bare worktop, sack or basin.
export const bedAt=(x,z)=>onSack(x,z)?sackAt(x,z):rim(x,z)<0?basinAt(x,z):0
export function offroadHeight(x,z,y,head){
 let h=max(bedAt(x,z),covers.top(x,z,y,head))
 const list=bins.get(key(floor(x/SPAN),floor(z/SPAN)))
 if(list)for(const top of list)h=max(h,top(x,z))
 return h
}
export function offroadGrip(x,z){
 if(onSack(x,z))return 1.08
 if(rim(x,z)<0)return .94
 if(abs(x-hob.x)<hob.w/2&&abs(z-hob.z)<hob.d/2)return .98
 return 1
}
// What the tires sound like here.
export function offroadSurface(x,z,y){
 if(onSack(x,z))return offroadHeight(x,z,y)>sackAt(x,z)+.05?'dirt':'carpet'
 if(rim(x,z)<0)return offroadHeight(x,z,y)>basinAt(x,z)+.05?'stone':'water'
 if(abs(x-hob.x)<hob.w/2&&z<hob.z+hob.d/2+hob.apron)return 'stone'
 return 'wood'
}
export function offroadChart(x,z){
 if(onSack(x,z))return offroadHeight(x,z)>sackAt(x,z)+.05?[150,84,70]:[176,146,98]
 if(rim(x,z)<0)return offroadHeight(x,z)>basinAt(x,z)+.3?[206,190,160]:[118,134,146]
 if(abs(x-hob.x)<hob.w/2&&abs(z-hob.z)<hob.d/2)return offroadHeight(x,z)>.8?[104,108,116]:[44,47,54]
 return offroadHeight(x,z)>.1?[188,120,62]:null
}
