// The Kitchen's offroad end: potatoes spilled over a sack, a sink full of
// dishes, a gas hob and a chopping block. Layout, surfaces and contact only.
// offroadscape.js draws it. No renderer imports: the browser physics, the room
// server and the tests share this file. One unit is about 3.5 cm.
import {heightField} from './height.js'
import {tops} from './tops.js'
import {createCovers} from './covers.js'
const {abs,min,max,sin,cos,hypot,floor,round,PI,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
let seed=2718
const rand=()=>(seed=seed*16807%2147483647)/2147483647
// Everything here lies north of the original counter, which ends at `south`.
export const south=-55,north=-115
export const offroadPlaces=[
 ['Spud Quarry',-42,-84,'Potato crawl'],['The Sink',-7,-86,'Dirty dishes'],
 ['Burner Row',32,-99,'Cast-iron grates'],['Chopping Block',35,-70,'Cookbook ledges']
]
export function offroadRegion(x,z){
 if(x< -25)return offroadPlaces[0]
 if(x<11)return offroadPlaces[1]
 return offroadPlaces[z< -85.5?2:3]
}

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
export const quarryLine=z=>-42+5.5*sin((z+60)*.125)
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
 sackData[k++]=x;sackData[k++]=max(0,cloth(x,z));sackData[k++]=z
}
const sackField=heightField(sackData,sackCols,sackRows,0,0)
const onSack=(x,z)=>abs(x-sack.x)<sack.w/2&&abs(z-sack.z)<sack.d/2
const sackAt=(x,z)=>onSack(x,z)?sackField((x-sack.x+sack.w/2)*.3/sack.step,(z-sack.z+sack.d/2)*.3/sack.step):0
{
 // Half buried in the trail, larger beside it.
 const bury=(id,x,z,size,show)=>{
   const s=[0,1,2].map(()=>size*(.88+rand()*.24)),high=maps[id].high*s[1]
   place(id,x,z,{a:rand()*2*PI,s,y:min(sackAt(x,z),sackAt(x+.7,z),sackAt(x-.7,z),sackAt(x,z+.7),sackAt(x,z-.7))-high*(1-show)})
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
 for(const [x,z,a,s] of [[-52,-71,.4,.62],[-32.5,-80,2.7,.6],[-51,-97,1.1,.7],[-31.5,-101,.2,.58]])
   place('ginger',x,z,{a,s,y:sackAt(x,z)-.9})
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
 // Chopping boards make the way in, on the left, and the way out, on the right.
 const ramp=(x,z0,z1,y0,y1,w)=>{
   const m=maps.board,long=12.85,wide=7.04,d=abs(z1-z0)
   place('board',x,(z0+z1)/2,{a:PI/2,s:[d/long,.5,w/wide],roll:(y0-y1)/(z0-z1)*-1,y:(y0+y1)/2-m.high*.5})
 }
 ramp(-16,-69.2,-81.4,.1,-4,5.6)
 ramp(2,-92.2,-102.8,-4,.1,5.6)
 // Plates slid over each other, cutlery and tins on the way across.
 const dish=(x,z,s,y,tilt,roll)=>place('plate',x,z,{s:[s,s*.8,s],y:floorOf+y,tilt,roll,a:rand()*6})
 for(const [x,z,s,y,t,r] of [[-17.2,-85,1.15,0,0,0],[-13.2,-87.6,1.2,.1,.05,.04],[-10.6,-84.6,1.1,0,0,0],[-9.4,-88.2,1.2,.2,-.08,.04],[-6.2,-86.2,1.15,.12,.05,-.05],
   [-4.4,-89.2,1.2,.18,.06,.06],[-1.6,-87,1.1,.1,-.06,0],[1.4,-89.4,1.15,0,0,0],[-19,-93,1.3,0,0,0],[-18.7,-93.2,1.3,.42,0,0],[-18.9,-92.8,1.3,.84,0,0],[4.3,-82.2,1.2,0,0,0],[4.1,-82,1.2,.4,.02,0]])dish(x,z,s,y,t,r)
 place('spoon',-11.6,-86,{a:1.1,s:1.1,y:floorOf});place('spoon',-3,-85.2,{a:2.3,s:1.1,y:floorOf+.3})
 place('sardines',-13,-82,{a:.5,y:floorOf});place('sardines',-.2,-90.6,{a:1.9,y:floorOf})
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
 const d=abs(x1-x0),m=maps.board
 place('board',(x0+x1)/2,z,{s:[d/12.85,.36,4.4/7.04],roll:(y1-y0)/(x1-x0),y:(y0+y1)/2-m.high*.36})
}
smallRamp(9.6,15.4,-104.5,.06,.98);smallRamp(49,55.4,-93.5,.98,.06)

// ---- Chopping Block -------------------------------------------------------------------
{
 const step=.5,z=-65
 // Cookbooks stacked into steps.
 for(let k=0;k<3;k++)for(let i=0;i<=k;i++)
   place(i%2?'book1':'book2',20+k*4.3,z,{a:PI/2+(rand()-.5)*.12,s:[1.06,step/maps[i%2?'book1':'book2'].high,1],y:i*step})
 // A wooden game board bridges the gap, cups up.
 place('sungka',38.9,z-.86,{s:[.67,.66,1.15],y:1.18})
 for(const x of [34.2,45.4])for(let i=0;i<2;i++)place('book2',x,z,{a:PI/2,s:[.8,.59/maps.book2.high,.7],y:i*.59})
 for(let i=0;i<3;i++)place('book1',48.6,z,{a:PI/2,s:[1.06,step/maps.book1.high,1],y:i*step})
 // Two boards on stacked books make the landing.
 for(let i=0;i<3;i++)place('book2',52.2,-66,{a:0,s:[1.1,step/maps.book2.high,1.5],y:i*step})
 for(let i=0;i<3;i++)place('book1',52.2,-77.6,{a:0,s:[1.1,step/maps.book1.high,1.5],y:i*step})
 place('board',52.2,-68.4,{a:PI/2,s:[1,.42,1.08],y:1.5})
 place('board',52.2,-77,{a:PI/2+.03,s:[1,.42,1.08],y:1.98})
 // Down again over two books.
 for(let k=0;k<2;k++)for(let i=0;i<=1-k;i++)place(i?'book1':'book2',46+-k*4.4,-78,{a:PI/2,s:[1.06,.62/maps[i?'book1':'book2'].high,1],y:i*.62})
 // Breakfast on a bread board.
 place('board',28.5,-78,{s:[1.62,.36,1.42],y:0})
 const deck=maps.board.high*.36-.03
 for(const [id,x,z,a,s,sink] of [['croissant',36.4,-77,.3,1,.7],['bun',34,-79.3,1,.95,.85],['roll',31.4,-77,2,1,.8],['croissant',29,-79.2,1.9,1,.75],['bun',26.4,-76.8,.4,.9,.8],['roll',24.2,-79,2.6,.95,.75],['croissant',21.6,-77.3,1.2,1,.8],
   ['croissant',33,-82,.2,1.15,.3],['bun',27,-82,2,1.1,.2],['roll',36.8,-82,1,1.1,.2],['bun',30,-74,1.4,1.1,.2],['croissant',23.4,-74,2.9,1.1,.3]])
   place(id,x,z,{a,s:[s,s*.62,s],y:deck-sink*.35})
}

// ---- Upright things: posts for props.js, [x, z, radius, height] -----------------------
export const tap={x:-7,z:-108.4}
// Scans nobody drives on.
export const scenery=[],offroadPosts=[[tap.x,tap.z,1.25,12],...knobs.map(([x,z,r,h])=>[x,z,r,h])]
// parts: posts under it, [along its x, along its z, radius].
const stand=(id,x,z,h,parts,{y=0,a=0,s=1}={})=>{
 place(id,x,z,{y,a,s},scenery)
 for(const [u,v,r] of parts)offroadPosts.push([x+u*cos(a)+v*sin(a),z+v*cos(a)-u*sin(a),r,h])
}
stand('pot',23,-92.6,7.4,[[0,0,4.2]],{y:hob.top,a:.6})
stand('casserole',41,-105.4,3,[[0,0,4.2],[-4.4,0,.6],[4.4,0,.6]],{y:hob.top,a:.25})
stand('kettle',55,-106.4,8.4,[[0,0,3.6],[3.6,0,.8]],{a:2.2})
stand('jug',11.4,-94.6,6,[[0,0,2.2]],{a:1.9})
stand('teapot',12.4,-73,4.6,[[0,0,2.2],[0,2.6,.8]],{a:.5});stand('cup',14.6,-69.6,1.9,[[0,0,1.45]],{a:2})
stand('bananas',56.6,-87.6,3.4,[[0,0,2.2]],{a:.3})
stand('milk',57.6,-58.4,6.6,[[-.6,0,1],[.6,0,1]],{a:.4});stand('tomatoes',27.6,-58.4,3.3,[[0,0,1.6]],{a:.7});stand('beans',23.4,-58.2,4.2,[[0,0,1.25]],{a:-.5})
stand('cheesebox',-30,-57.2,1.8,[[-2.3,0,1.2],[0,0,1.4],[2.3,0,1.2]],{a:.2})
stand('soap',-18.6,-108.8,6.5,[[0,0,1.25]],{a:.5});stand('cleaner',-14.4,-109.6,9,[[-.8,0,1.5],[.8,0,1.5]],{a:-.3})
stand('duck',.6,-74.9,7.6,[[0,.9,2.7],[0,-1.8,2.2]],{y:floorOf,a:2.5,s:.9});stand('bowl',-8.1,-75.1,2.6,[[0,0,3.9]],{y:floorOf,a:1,s:.92})
stand('basket',-3.4,-60.4,3.3,[[-3.3,-2,2],[-3.3,2,2],[0,-2,2],[0,2,2],[3.3,-2,2],[3.3,2,2]],{a:.12})
for(const [id,x,z,y,a] of [['onion',-6.2,-61.4,.6,1],['potato',-3.9,-61.8,.6,2.2],['onion',-1.2,-61.4,.7,4],['potato',-5.6,-58.9,.8,.4],['lemon',-2.8,-59.3,.7,1],['onion',-.6,-58.8,.6,2.6],['potato',-3.6,-60.4,1.9,1.2],['lemon',-1.6,-60.2,1.9,.3],['onion',-5.2,-60.3,1.9,3]])
 place(id,x,z,{y,a},scenery)
// Loose fruit for props.js: [kind, x, z].
export const looseFruit=[['lime',30.6,-57.6],['lime',19.4,-57.4],['lime',10.6,-88.4],['lime',-23.8,-59.4],['lemon',34.4,-58.2],['lemon',9.8,-58.6],['lemon',-24.2,-112],['apple',45.4,-58],['apple',5.4,-58.8],['apple',12.4,-111.4]]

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
