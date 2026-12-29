// The vegetable garden behind the Backyard's east fence: its ground, the Harvest
// Run, the beds and what stands in them. Layout and contact only, like yard.js,
// which joins it to the yard. allotmentscape.js draws it.
import {shaped} from './standing.js'
import {plank} from './covers.js'
import {gardenShapes} from './gardensolids.js'
import {byCourse,beside as offTrial} from './stages.js'
const {abs,min,max,sin,cos,hypot,PI,floor,ceil,sqrt,exp,sign}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const plateau=(d,w,f)=>1-smooth(d,w,w+f)
// Numbers of its own, so that nothing in the yard moves.
let seed=20817
const rand=()=>(seed=seed*16807%2147483647)/2147483647

// From the back of the yard's fence to the inner face of the outer one.
export const plot={x0:102.4,x1:220,z:100}
// Three boards are missing here: from z, to z.
export const gap={from:-27.7,to:-17}
// The fence also ends behind the starts of both trials, up to the corners, so that
// the camera has room there.
export const gaps=[{from:-104,to:-77.3},gap,{from:75.2,to:104}]
export const inGap=(z,pad=0)=>gaps.some(o=>z>o.from+pad&&z<o.to-pad)
export const inPlot=x=>x>plot.x0
export const offPlot=(x,z,pad=0)=>x>plot.x1-pad||abs(z)>plot.z-pad
// The ground's grid, coarser than the yard's because nothing here is as fine as a rut.
export const mesh={x0:108,z0:-105,cell:.5,cols:240,rows:420}

// ---- The Harvest Run --------------------------------------------------------------
export const runHalf=4.4
const corners=[[122,52],[138,52],[156,52],[172,51],[184,46],[188.5,34],[188,18],[188,0],[188,-20],[188,-38],[185,-51],[174,-57],[158,-57],[142,-57],[126,-56],[115.5,-49],
 [113.5,-38],[118,-27],[118.5,-16],[115.4,-6.5],[119.6,2],[129,5],[140,2],[151,4],[156,14],[150,24],[139,26.6],[126,25.5],[114.5,29],[111.6,40],[114,49]]
export const run=[]
{
 const n=corners.length
 for(let i=0;i<n;i++){
   const [a,b,c,d]=[n-1,0,1,2].map(k=>corners[(i+k)%n]),steps=ceil(hypot(c[0]-b[0],c[1]-b[1])/.4)
   for(let j=0;j<steps;j++){
     const t=j/steps,[x,z]=[0,1].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))))
     run.push({x,z})
   }
 }
}
export let runLength=0
const bins=new Map(),key=(i,j)=>(i+64)*256+j+64
run.forEach((p,i)=>{
 const q=run[(i+1)%run.length],length=hypot(q.x-p.x,q.z-p.z)
 Object.assign(p,{i,dx:(q.x-p.x)/length,dz:(q.z-p.z)/length,length,distance:runLength})
 runLength+=length
 for(let a=floor((p.x-10)/4);a<=floor((p.x+10)/4);a++)for(let b=floor((p.z-10)/4);b<=floor((p.z+10)/4);b++){
   const k=key(a,b)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(p)
 }
})
run.forEach((p,i)=>{
 const n=run.length,a=run[(i+n-11)%n],b=run[(i+11)%n]
 p.bend=clamp((a.dx*b.dz-a.dz*b.dx)/8.8*10,-1,1)
})
// Distance along the lane and offset from its middle, positive to the driver's right.
const spot={off:Infinity,s:0,bend:0}
export function lapOf(x,z){
 spot.off=Infinity
 const list=x>99&&bins.get(key(floor(x/4),floor(z/4)))
 if(!list)return spot
 let best=Infinity,hit=null
 for(const p of list){const d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;hit=p}}
 spot.off=(z-hit.z)*hit.dx-(x-hit.x)*hit.dz
 spot.s=hit.distance+(x-hit.x)*hit.dx+(z-hit.z)*hit.dz
 spot.bend=hit.bend
 return spot
}
const fromLane=(x,z)=>abs(lapOf(x,z).off)
// The place on the lane nearest to a point, for things measured from it.
export const laneAt=(x,z)=>run.reduce((a,b)=>hypot(a.x-x,a.z-z)<hypot(b.x-x,b.z-z)?a:b).distance
const hump=(s,at,length,height)=>abs(s-at)<length/2?height*cos((s-at)/length*PI)**2:0
// Potato ridges on the first straight, a heap of compost to fly from, and a double
// in front of the scarecrow's last look.
export const potatoes=laneAt(147,52),heap=laneAt(163,-57),double=laneAt(138,26.6)
const jumps=s=>{
 let h=0
 for(let i=0;i<5;i++)h=max(h,hump(s,potatoes+(i-2)*6.4,6.4,.62))
 h=max(h,1.35*min(smooth(s,heap-10,heap-2.4),1-smooth(s,heap+2.4,heap+11)))
 return max(h,hump(s,double-5.4,9.6,1.05),hump(s,double+5.4,9.6,1.05))
}

// ---- What stands where --------------------------------------------------------------
// x, z, heading. Shapes and sizes are in the files that draw them.
export const house={x:188,z:-12,w:46,d:66,eaves:30,ridge:46,door:18}
export const coop={x:197,z:-84,a:-.18}
export const scarecrow={x:143.6,z:14,a:-2.5}
export const wheel={x:135,z:-24,a:PI}
export const bridge={x:135,z:-42.6,a:PI/2,half:6.5,reach:13}
// The rill: spring water from the wheel, through the ford and out under the hedge.
export const rill={x:135,from:-65,to:-30,half:3.5,level:-.42,deep:.5}
export const tractorRound={x:198.5,z:79,r:11.5}
export const standing=[
 {model:'coop',...coop},{model:'waterwheel',...wheel},{model:'footbridge',...bridge},{model:'scarecrow',...scarecrow},{model:'glasshouse',x:house.x,z:house.z,a:0,y:0},
 {model:'beanstalk',x:150,z:84,a:.4},
 {model:'barrow',x:206,z:63.5,a:2.2},{model:'butt',x:190,z:-69,a:-.4},{model:'coldframe',x:168.9,z:33,a:0},
 {model:'feeder',x:172.6,z:-74,a:.4},{model:'drinker',x:214,z:-64,a:1},{model:'rake',x:104.6,z:6,a:PI/2,rx:0},{model:'fork',x:127.4,z:-38.7,a:.7,sink:3.4},
 {model:'hill',x:176.5,z:-89.5,a:.4},{model:'hill',x:209,z:93,a:2},{model:'hill',x:127.6,z:-9,a:1.3}
]
// Straw bales: along the lane where a car would run into something harder.
export const bales=[[201.5,45.5,.75,0],[205.4,35,1.45,0],[207,44.2,1.2,0],[204,40.4,1.1,7],[104.9,-60,1.5,0],[199.8,-55,-.7,0],[172.8,14.5,1.57,0],[107.2,61,2.3,0]].map(([x,z,a,y])=>({x,z,a,y}))
// Seed trays, waiting to be planted out.
export const seedlings=[[182.6,62.6,.2],[189.6,63.4,1.4],[158.6,43.2,.1],[214.8,28,1.6]].map(([x,z,a])=>({x,z,a}))
// The start arch: two poles on each side of the line, leaning together.
export const arch=run.find(p=>p.x>=128)
// Beds of rows: middle, size, the kind and spacing of plants. Rows run along `d`
// unless `turn`.
export const beds=[
 {x:152.4,z:-28,w:14.4,d:42,kinds:['cabbage','redcabbage'],row:7,step:6.9},
 {x:126.4,z:-30.6,w:6,d:12,kinds:['lettuce'],row:5.4,step:5.4},{x:145,z:-10.6,w:18,d:8,kinds:['lettuce','carrot'],row:3.8,step:4.6,turn:true},
 {x:142,z:39.2,w:46,d:14,kinds:['redcabbage','melon'],row:6.8,step:7,turn:true},{x:176,z:41,w:13,d:8,kinds:['chard','strawberry'],row:4.4,step:4.2,turn:true},
 {x:143.6,z:14,w:13,d:9,kinds:['marigold'],row:4.2,step:4.2},
 {x:211.6,z:41,w:13,d:32,kinds:['corn'],row:5.6,step:5.6},{x:216.6,z:-12,w:4,d:66,kinds:['corn'],row:6,step:5.6},{x:209,z:-52,w:15,d:11,kinds:['corn'],row:5.4,step:5.4},
 {x:144,z:61.8,w:66,d:3.6,kinds:['corn'],row:6,step:5,turn:true},
 {x:105.7,z:6,w:4,d:34,kinds:['tomato'],row:9,step:7.4},{x:178,z:61.6,w:0,d:0,kinds:['tomato'],row:9,step:7},{x:175,z:31.4,w:0,d:0,kinds:['tomato'],row:9,step:7},
 {x:105.4,z:-46,w:5,d:30,kinds:['carrot','onion'],row:2.6,step:3.4},{x:105.4,z:66,w:5,d:26,kinds:['onion','carrot'],row:2.6,step:3.2},
 {x:168,z:-65.4,w:46,d:3.4,kinds:['marigold','chard'],row:3,step:4.2,turn:true,mix:true},{x:122,z:-65.4,w:30,d:3.4,kinds:['chard','marigold'],row:3,step:4.2,turn:true,mix:true},
 {x:tractorRound.x,z:tractorRound.z,w:13,d:13,kinds:['carrot','chard','lettuce'],row:3.6,step:3.8,round:true},
 {x:216.4,z:80,w:4,d:34,kinds:['tomato'],row:9,step:7.4}
].filter(o=>o.w)
export const wigwams=[[208.6,61.5],[167.4,43.9],[108.8,-63.2]]
const bedAt=(o,x,z)=>o.round?hypot(x-o.x,z-o.z)-o.w/2:max(abs(x-o.x)-o.w/2,abs(z-o.z)-o.d/2)

// ---- Ground ------------------------------------------------------------------------
export function plotGround(x,z){
 const lawn=.22*sin(x*.067+.7)*cos(z*.071)+.1*sin(x*.19+z*.13)
 let h=lawn
 const flat=max(plateau(max(abs(x-house.x)-house.w/2-2,abs(z-house.z)-house.d/2-2),1,5),plateau(max(abs(x-coop.x)-24,abs(z-coop.z)-17),0,4),plateau(hypot(x-tractorRound.x,z-tractorRound.z),16,6),
   // Where the two trials start and end.
   plateau(max(abs(x-113)-10,abs(abs(z+.6)-83)-12.5),0,5))
 h*=1-flat
 // Earth drawn up along the rows.
 for(const o of beds){
   const out=bedAt(o,x,z)
   if(out<1.4){const v=o.turn?z-o.z:x-o.x,k=plateau(out,-.6,2);h+=k*(.16+.2*cos(v/o.row*2*PI+(o.rows%2?0:PI)))}
 }
 // The rill, cut into the ground.
 if(abs(x-rill.x)<9&&z>rill.from-4&&z<rill.to+5){
   const u=abs(x-rill.x-.7*sin(z*.21)),end=max(rill.from-z,z-rill.to),k=plateau(hypot(u,max(0,end+3)),rill.half-1.5,3.4)
   h+=(rill.level-rill.deep-.08*sin(z*1.3)-h)*k
 }
 // Earth thrown up against both ends of the footbridge.
 {
   const v=abs(x-bridge.x),w=abs(z-bridge.z)
   if(v>7.6&&v<14&&w<9)h=max(h,bridgeTop(v)-.1-1.5*max(0,9.4-v)-.8*max(0,w-bridge.half+.2))
 }
 // The lane: smooth, banked in the bends, with a low lip of thrown earth.
 const {off,s,bend}=lapOf(x,z),d=abs(off)
 if(d<9){
   const wet=plateau(max(abs(x-rill.x)-rill.half,0),0,5)*(z<-40?1:0)
   const cut=1-smooth(d,runHalf+.5,runHalf+3.6),bank=abs(bend)*1.7*smooth(-sign(bend)*off,-1.6,runHalf+1.6)
   let lane=lawn*.4*(1-flat)+jumps(s)*(1-smooth(d,runHalf-.2,runHalf+1.7))+bank*(1-smooth(d,runHalf+1.8,runHalf+4))
   for(const r of [-.86,.86])lane-=.05*exp(-(((off-r-.5*sin(s*.17))/.42)**2))
   lane+=.22*exp(-(((d-runHalf-1)/.6)**2))*(1-abs(bend))*(1-flat)
   lane+=(rill.level-rill.deep*.62-lane)*wet
   h+=(lane-h)*cut
 }
 h+=.018*sin(x*3.7+z*1.9)*cos(z*3.3-x)*(1-flat)
 // Banked up against the fences.
 return h+smooth(max(x-plot.x1,abs(z)-plot.z),-3,2)*1.1
}
// Bare earth, 0 to 1, as `soil` in yard.js.
export function plotSoil(x,z){
 const edge=.8*sin(x*.83+z*.37)*sin(z*.71-x*.31)+.45*sin(x*2.3+1)*cos(z*1.7),d=(v,w,f=2)=>plateau(v+edge*.7,w,f)
 let k=max(d(fromLane(x,z),runHalf+1.3,1.7),d(max(abs(x-house.x)-house.w/2-2,abs(z-house.z)-house.d/2-3),0,2),d(max(abs(x-coop.x)-25,abs(z-coop.z)-17),3,5),
   // Trodden by trucks between the gap and the lane.
   d(max(abs(z-(gap.from+gap.to)/2)-4.6,abs(x-108)-9),0,1.6),d(abs(hypot(x-tractorRound.x,z-tractorRound.z)-tractorRound.r),4.4,1.6),
   d(max(abs(x-rill.x)-rill.half,rill.from-z,z-rill.to),.8,1.6),d(min(plot.x1-x,plot.z-abs(z),x-plot.x0+1),2.6,1.6))
 for(const o of beds)k=max(k,d(bedAt(o,x,z),.6,1.2))
 return k
}
export const rillAt=(x,z)=>x>rill.x-9&&x<rill.x+9&&z>rill.from-2&&z<rill.to+3?rill.level:-Infinity

// ---- Plants --------------------------------------------------------------------------
// {kind: [{x, z, s, a}]} for crops.js. Nothing grows on the lane or in a trial.
export const plants={}
const solidIn=standing.map(o=>({x:o.x,z:o.z,r:{coop:26,waterwheel:6.5,footbridge:9,scarecrow:3.4,barrow:16,butt:8,coldframe:14,glasshouse:0,feeder:6,drinker:6}[o.model]??3}))
const free=(x,z,r)=>fromLane(x,z)>runHalf+1.5+r&&offTrial(4,x,z)>r+.8&&!offPlot(x,z,r*.6)&&x>plot.x0+r*.6&&!solidIn.some(o=>hypot(o.x-x,o.z-z)<o.r+r*.5)&&!bales.some(o=>hypot(o.x-x,o.z-z)<6+r)
 &&max(abs(x-house.x)-house.w/2-2,abs(z-house.z)-house.d/2-3)>r&&!(z>gap.from-1&&z<gap.to+1&&x<130)
const size={cabbage:3.2,redcabbage:3.2,lettuce:2.6,carrot:1.6,corn:1.2,tomato:1.6,beans:7,strawberry:2.3,melon:3.2,chard:2,onion:1,marigold:1.8}
// Tall corn stays clear of the sign over the start line.
const grow=(kind,x,z,s,a)=>{if(!(kind==='corn'&&hypot(x-arch.x,z-arch.z)<15)&&free(x,z,size[kind]*s))(plants[kind]??=[]).push({x,z,s,a})}
for(const o of beds){
 const [across,along]=o.turn?[o.d,o.w]:[o.w,o.d],rows=max(1,floor(across/o.row)),n=max(1,floor(along/o.step));o.rows=rows
 for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
   const u=(i-(rows-1)/2)*o.row+(rand()-.5)*.5,v=(j-(n-1)/2)*o.step+(rand()-.5)*.7,[x,z]=o.turn?[o.x+v,o.z+u]:[o.x+u,o.z+v]
   if(o.round&&hypot(x-o.x,z-o.z)>o.w/2)continue
   grow(o.kinds[(o.mix?j:i)%o.kinds.length],x,z,.88+rand()*.24,rand()*2*PI)
 }
}
for(const [x,z] of wigwams)grow('beans',x,z,1,rand()*2)

// ---- Contact -------------------------------------------------------------------------
// The footbridge's deck: short straight pieces along the drawn curve.
export const bridgeTop=v=>abs(v)>=bridge.reach?0:5.5*(.5+.5*cos(v/bridge.reach*PI))
// What stops a vehicle: {x, z, r, y0, y1}.
export function plotStanding(ground){
 const list=[]
 for(const o of standing)if(gardenShapes[o.model])list.push(...shaped(gardenShapes[o.model],o.x,(o.y??ground(o.x,o.z))-(o.sink??0),o.z,o.a??0))
 for(const o of bales)list.push(...shaped(gardenShapes.bale,o.x,ground(o.x,o.z)+o.y,o.z,o.a))
 for(const o of seedlings)list.push(...shaped(gardenShapes.tray??[],o.x,ground(o.x,o.z),o.z,o.a))
 for(const s of [-1,1])for(const k of [-1,1])for(let y=0;y<12;y+=2){const u=s*(runHalf+2+k*.55+k*.1*(y-5.3)),v=k*(.3+.05*(y-5.3));list.push({x:arch.x-arch.dz*u-arch.dx*v,z:arch.z+arch.dx*u-arch.dz*v,r:.33,y0:ground(arch.x,arch.z)+y-.6,y1:ground(arch.x,arch.z)+y+1.4})}
 for(const [kind,all] of Object.entries(plants))if(gardenShapes[kind])for(const o of all)list.push(...shaped(gardenShapes[kind],o.x,ground(o.x,o.z),o.z,o.a,o.s))
 return list
}
// The deck of the footbridge, in planks that follow its curve.
const PLANKS=13
export const bridgePlanks=Array.from({length:PLANKS},(_,i)=>{
 const reach=bridge.reach-1.1,L=reach*2/PLANKS,v0=-reach+i*L,v1=v0+L,base=0,m=(v0+v1)/2
 return plank({x:bridge.x+sin(bridge.a)*m,z:bridge.z+cos(bridge.a)*m,w:bridge.half*2-.3,d:L+.02,from:bridgeTop(v0)+base,to:bridgeTop(v1)+base,thick:.5,a:bridge.a})
})
// Upright walls: the fence between yard and garden, open at the gaps, and the
// glasshouse, open at both doors. {x0,x1,z0,z1,top}, for props.js.
const {x:hx,z:hz,w:hw,d:hd,eaves,door}=house
export const plotWalls=[
 ...gaps.slice(1).map((o,i)=>({x0:99.9,x1:102.4,z0:gaps[i].to,z1:o.from,top:42})),
 ...[-1,1].map(s=>({x0:hx+s*(hw/2-.6)-.8,x1:hx+s*(hw/2-.6)+.8,z0:hz-hd/2,z1:hz+hd/2,top:eaves})),
 ...[-1,1].flatMap(s=>[-1,1].map(e=>({x0:min(hx+s*door/2,hx+s*hw/2),x1:max(hx+s*door/2,hx+s*hw/2),z0:hz+e*(hd/2-.6)-.8,z1:hz+e*(hd/2-.6)+.8,top:eaves})))
]
// The same for loose things, which are rigid bodies.
export const plotSlabs=[...bridgePlanks.map(o=>o.box),...plotWalls.map(({x0,x1,z0,z1,top})=>({x:(x0+x1)/2,y:top/2-1,z:(z0+z1)/2,half:[(x1-x0)/2,top/2+1,(z1-z0)/2],turn:0,pitch:0,wall:true}))]
// The glasshouse's roof and gables, for whoever flies.
export const roofDiscs=[]
{
 const rise=(house.ridge-eaves)/(hw/2)
 for(let u=1.6;u<hw/2+1.5;u+=3)for(let v=-hd/2+1.5;v<=hd/2-1.4;v+=3)for(const s of [-1,1]){const y=house.ridge-u*rise;roofDiscs.push({x:hx+s*u,z:hz+v,r:2.05,y0:y-1.3,y1:y+1.1})}
 for(const e of [-1,1])for(let u=.6;u<hw/2;u+=1.2)for(const s of [-1,1])roofDiscs.push({x:hx+s*u,z:hz+e*(hd/2-.6),r:.85,y0:28.4,y1:house.ridge-u*rise})
}
