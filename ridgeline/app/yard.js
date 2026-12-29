// The Backyard: a muddy proving ground dug, stacked and nailed together from
// what lies about a garden. One unit is about 4 cm, so a brick is five long.
// Layout, surfaces and contact only. backyard.js draws it. No renderer
// imports: the browser physics, the room server and the tests share this file.
import {shaped} from './standing.js'
import {yardShapes} from './yardsolids.js'
import {heightField} from './height.js'
import {createCovers,plank} from './covers.js'
import {byCourse,beside as offTrial} from './stages.js'
import {rockAt} from './boulders.js'
import {plot,gap,gaps,inGap,mesh,run,runHalf,lapOf,plotGround,plotSoil,plotStanding,rillAt,bridgePlanks,plotSlabs,roofDiscs,house,coop,tractorRound,wheel} from './allotment.js'
const {abs,min,max,sin,cos,hypot,PI,floor,ceil,atan2,sqrt,exp}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const smooth=(x,a,b)=>ease((x-a)/(b-a))
// 1 inside w, fading to 0 over the next f.
const plateau=(d,w,f)=>1-smooth(d,w,w+f)
let seed=4177
const rand=()=>(seed=seed*16807%2147483647)/2147483647
export const yardExtent=108,yardCells=720
// Inner face of the fence.
export const fence=100
// The garden lies behind the east fence, where some boards are missing.
export const offYard=(x,z,pad=0)=>abs(z)>fence-pad||x< -fence+pad||x>plot.x1-pad||x>fence-pad&&x<plot.x0+pad&&!inGap(z,pad)

export const yardPlaces=[
 ['Paver Pits',0,0,'Start pad'],['Hog Wallow',-58,8,'Mud bog'],['The Widowmaker',0,-74,'Hill climb'],
 ['The Rockery',60,-4,'Rock garden'],['Tank Trap',64,-70,'Mud canyon'],['Frame Twister',-60,-64,'Logs and holes'],
 ['Lumber Yard',71.5,62,'Planks and blocks'],['Splash Zone',-64,72,'Paddling pool'],['The Patio',0,84,'Runway'],
 ['Backyard Scramble',0,30,'Dirt circuit'],['Skittle Alley',-78,46,'Lawn game'],
 ['Harvest Run',128,52,'Garden race track'],['The Glasshouse',188,8,'Drive through'],['Hen Yard',106,-82,'Mind the hens'],['Bean Rows',106,85,'Behind the corn']
]
export function yardRegion(x,z){
 if(x>fence){
   if(abs(x-house.x)<house.w/2&&abs(z-house.z)<house.d/2)return yardPlaces[12]
   return yardPlaces[abs(lapOf(x,z).off)<6||abs(z)<60?11:z<0?13:14]
 }
 if(hypot(x,z)<13)return yardPlaces[0]
 if(abs(x-alley.x)<6&&z>alley.to-3&&z<50)return yardPlaces[10]
 if(abs(lap(x,z).off)<5)return yardPlaces[9]
 if(z>65&&abs(x)<34)return yardPlaces[8]
 return yardPlaces.slice(1,8).reduce((a,b)=>hypot(a[1]-x,a[2]-z)<hypot(b[1]-x,b[2]-z)?a:b)
}

// ---- Dirt circuit ---------------------------------------------------------------
export const laneHalf=3.4
const corners=[[-14,25],[4,25],[21,24],[32,14],[32,-4],[29,-20],[17,-31],[0,-28],[-16,-33],[-31,-28],[-35,-10],[-32,8],
 [-35,26],[-37,46],[-24,57],[-6,52],[10,57],[25,55],[29,43],[16,38],[0,40],[-15,39],[-23,32]]
export const scramble=[]
{
 const n=corners.length
 for(let i=0;i<n;i++){
   const [a,b,c,d]=[n-1,0,1,2].map(k=>corners[(i+k)%n]),steps=ceil(hypot(c[0]-b[0],c[1]-b[1])/.4)
   for(let j=0;j<steps;j++){
     const t=j/steps,[x,z]=[0,1].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))))
     scramble.push({x,z})
   }
 }
}
export let scrambleLength=0
const laneBins=new Map(),binKey=(i,j)=>(i+64)*256+j+64
scramble.forEach((p,i)=>{
 const q=scramble[(i+1)%scramble.length],length=hypot(q.x-p.x,q.z-p.z)
 Object.assign(p,{i,dx:(q.x-p.x)/length,dz:(q.z-p.z)/length,length,distance:scrambleLength})
 scrambleLength+=length
 for(let a=floor((p.x-8)/4);a<=floor((p.x+8)/4);a++)for(let b=floor((p.z-8)/4);b<=floor((p.z+8)/4);b++){
   const k=binKey(a,b)
   if(!laneBins.has(k))laneBins.set(k,[])
   laneBins.get(k).push(p)
 }
})
// Berms rise on the outside of a bend. Turn rate is averaged over a few units.
scramble.forEach((p,i)=>{
 const n=scramble.length,a=scramble[(i+n-9)%n],b=scramble[(i+9)%n]
 p.bend=clamp((a.dx*b.dz-a.dz*b.dx)/7.2*9,-1,1)
})
// Distance along the lane and signed offset, positive to the driver's right.
const spot={off:Infinity,s:0,bend:0}
export function lap(x,z){
 const list=laneBins.get(binKey(floor(x/4),floor(z/4)))
 let best=Infinity,hit=null
 if(list)for(const p of list){
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<best){best=d;hit=p}
 }
 spot.off=Infinity
 if(!hit)return spot
 spot.off=(z-hit.z)*hit.dx-(x-hit.x)*hit.dz
 if(abs(spot.off)<sqrt(best)-1)spot.off=Infinity
 spot.s=hit.distance+(x-hit.x)*hit.dx+(z-hit.z)*hit.dz
 spot.bend=hit.bend
 return spot
}
export const scrambleLine=(x,z)=>lap(x,z).off
const hump=(s,at,length,height)=>abs(s-at)<length/2?height*cos((s-at)/length*PI)**2:0
// Rollers, a tabletop, a mud splash, a double and a washboard.
export const splash={from:206,to:219}
const jumps=s=>{
 let h=0
 for(let i=0;i<5;i++)h=max(h,hump(s,64+i*5,5,.5))
 h=max(h,1.15*min(smooth(s,172,179),1-smooth(s,186,195)))
 h=max(h,hump(s,276,9,1.05),hump(s,287,9,1.05))
 if(s>326&&s<350)h=max(h,.13*(1-cos((s-326)*PI/1.5)))
 return h
}
const rutted=s=>max(smooth(s,104,110)*(1-smooth(s,146,152)),smooth(s,196,202)*(1-smooth(s,224,230)))

// ---- Ground ----------------------------------------------------------------------
export const hill={x:0,z:-76,h:16,top:5.5}
export const bog={x:-58,z:8,w:11.5,l:31,level:-.3}
export const canyon=z=>64+7*sin((z+46)*.14)
export const pool={x:-64,z:74,r:12.5,tube:1.05,level:.62}
export const patio={x:0,z:83,w:68,d:34}
// Skittles on boards, rolled north from `ball` over the white `line`. Pins stand
// as [x, z], the first one nearest.
export const alley={x:-78,half:3.4,from:36,to:-8,line:17,ball:29,top:.12,rail:.95,pins:[]}
for(let k=0;k<4;k++)for(let i=0;i<=k;i++)alley.pins.push([alley.x+(i-k/2)*1.55,.5-k*1.35])
export const alleyBoard={x:-84.6,z:20,a:.42}
const twister={x:-60,from:-38,to:-94}
// Still water and mud: [x, z, radius x, radius z, level].
// One sheet of water fills the canyon floor from end to end, up to the banks.
export const flood={from:-44,to:-92.5,half:5.4,level:-.1}
export const puddles=[
 [-60,-52,5.2,2.8,-.12],[-60,-73,5.4,3,-.12],[canyon(-58),-58,2.9,4,-.1],[canyon(-78),-78,3,4.4,-.1]
]
export function lawnHeight(x,z){
 return .3*sin(x*.071+1.3)*cos(z*.063)+.16*sin(x*.17+z*.11)+.1*cos(z*.23-x*.09)
}
const mound=(x,z)=>{
 const u=x-hill.x,v=z-hill.z,d=hypot(u,v)
 if(d>40)return 0
 // Steep on the right, walkable on the left, cut short by the fence behind.
 const a=atan2(u,v),foot=30-8*sin(a)-(9-8*sin(a))*smooth(abs(a),1.6,2.4)
 const t=clamp((foot-d)/(foot-hill.top))
 const over=max(0,t-.92)
 const h=hill.h*(t<.1?t*t*5:t-.05-over*over/.16)
 let dug=0
 const face=ease(t*5)*ease((1-t)*6)
 if(v>0){
   // Lanes up the front: twin ruts, a washed-out gully and root ledges.
   for(const [lane,deep] of [[-11,.2],[0,.22],[9,.24]]){
     const across=u-lane*(d/20)
     for(const s of [-.8,.8])dug-=face*deep*exp(-(((across-s)/.36)**2))
   }
   const right=plateau(abs(u-9*(d/20)),2.6,1.4)
   dug+=face*right*(.5*(ease(((d*1.02+.3*sin(u*2))%4.4)/1.1)-.5))
 }
 return h+dug+face*(.24*sin(u*.9+v*.5)*sin(v*.8)+.1*sin(u*2.7)*cos(v*2.3+u))
}
export const relief=(x,z)=>byCourse[4].bed(x,z,natural(x,z))
function natural(x,z){
 // Under the fence the yard's ground turns into the garden's.
 if(x>=103)return plotGround(x,z)
 const own=yardGround(x,z)
 return x>98?own+(plotGround(x,z)-own)*smooth(x,98,103):own
}
function yardGround(x,z){
 const lawn=lawnHeight(x,z)
 let h=lawn
 const flat=max(plateau(hypot(x,z),14,8),plateau(max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2),1,5),
   plateau(max(abs(x-62)-24,abs(z-62)-24),0,7),plateau(hypot(x-pool.x,z-pool.z),23,7),
   plateau(max(abs(x-alley.x)-alley.half-1.4,abs(z-14)-24),0,3))
 h*=1-flat
 // Rock garden bed: gravel in a shallow bowl, with a bank to climb out of.
 const bed=plateau(max(abs(x-60)-17,abs(z+4)-27),0,6)
 if(bed)h+=bed*(.35*sin(x*.31+1)*cos(z*.27)+.22*sin(x*.8+z*.5)+.55*sin((z+4)*.11)-.2)
 h+=mound(x,z)
 // Mud canyon: two spoil banks from the trench between them.
 if(x>38&&z< -42){
   const along=plateau(abs(z+69)-20.5,0,5),lateral=x-canyon(z),d=abs(lateral)
   const bank=smooth(d,2.6,6.2)*(1-smooth(d,8,15))
   h+=along*(5.4+.9*sin(z*.5+lateral*.2))*bank
   const floorOf=along*plateau(d,3,2.2)
   h+=floorOf*(.36*sin(z*.72)*clamp(lateral/1.2,-1,1)+.2*sin(z*1.7+1)-.42)
   // A sill at the far end holds the water in.
   h+=.5*exp(-(((z-flood.to)/1.6)**2))*plateau(d,6,3)
 }
 // Frame twister: humps under one side at a time, with holes between.
 const across=x-twister.x
 if(abs(across)<12&&z<twister.from+6&&z>twister.to-6){
   const lane=plateau(abs(across),3.6,2.6)*smooth(-z,-twister.from-2,-twister.from+4)*(1-smooth(-z,-twister.to-4,-twister.to+2))
   const wave=sin((z+38)*PI/5.2),half=clamp(across/1.1,-1,1)
   h+=lane*(.62*max(0,wave*half)-.2*max(0,-wave*half))
 }
 for(const [px,pz,rx,rz,level] of puddles){
   const d=hypot((x-px)/rx,(z-pz)/rz)
   if(d<1.5)h+=(level-.42-h)*plateau(d,.45,.75)
 }
 // The bog: dug out, deeper on the right as you drive north, and churned.
 const u=x-bog.x,v=z-bog.z,inside=min(bog.w-abs(u),(bog.l-abs(v))*.42)
 if(inside>-3){
   const pit=smooth(inside,-1.6,3.2)
   const depth=.5+.26*smooth(u,-6,9)+.1*sin(v*.42+u*.2)+.07*sin(u*1.1+v*.8)
   let base=bog.level-depth
   for(const [lane,deep] of [[-6,.13],[0,.2],[6.2,.3]])for(const s of [-.8,.8])
     base-=deep*exp(-(((u-lane-s-.7*sin(v*.12+lane))/.42)**2))
   // Spoil heaped along the sides.
   h+=.75*exp(-(((inside+1.4)/1.1)**2))*(abs(v)<bog.l-3?1:.12)
   h+=(base-h)*pit
 }
 // The circuit cuts through everything it crosses.
 const {off,s,bend}=lap(x,z),d=abs(off)
 if(d<8){
   const cut=1-smooth(d,laneHalf+.4,7)
   const bank=abs(bend)*1.5*smooth(-Math.sign(bend)*off,-1.2,5.4)
   let lane=lawn*.45+jumps(s)*(1-smooth(d,laneHalf-.2,laneHalf+1.6))+bank*(1-smooth(d,5.2,7.4))
   const deep=rutted(s)
   for(const r of [-.82,.82])lane-=(.05+.17*deep)*exp(-(((off-r-.35*sin(s*.21))/.38)**2))
   lane+=.16*deep*exp(-(((off-.35*sin(s*.21))/.3)**2))+.28*exp(-(((d-laneHalf-.9)/.6)**2))*(1-abs(bend))
   if(s>splash.from&&s<splash.to)lane-=.52*sin((s-splash.from)/(splash.to-splash.from)*PI)**.6*(1-smooth(d,2.4,laneHalf+.5))
   h+=(lane-h)*cut
 }
 // Clods and pebbles, less on the pads.
 h+=.022*sin(x*4.1+z*1.7)*cos(z*3.6-x)*(1-flat)
 // Beds against the fence.
 return h+smooth(max(abs(x),abs(z)),99,104)*1.2*(1-plateau(abs(x),36,3)*(z>0?1:0))*(x>90?1-max(...gaps.map(o=>plateau(abs(z-(o.from+o.to)/2),(o.to-o.from)/2+1.15,4))):1)
}

// ---- Rocks --------------------------------------------------------------------
// Each rock is a few flat faces with softened edges, so the drawn stone and the
// surface under the tires are the same function.
export const rocks=[]
function rock(x,z,r,h,{round=.1,faces=7,lean=.22,sink=.12}={}){
 const start=rand()*PI,planes=Array.from({length:faces},(_,i)=>{
   const a=start+(i+rand()*.6)*2*PI/faces,d=.66+rand()*.3,k=1.5+rand()*2.1
   return [cos(a)*k/d,sin(a)*k/d,k]
 })
 planes.push([(rand()-.5)*lean*2,(rand()-.5)*lean*2,1],[(rand()-.5)*lean*5,(rand()-.5)*lean*5,1.12])
 const base=min(relief(x,z),...[0,1,2,3].map(i=>relief(x+r*.6*cos(i*PI/2),z+r*.6*sin(i*PI/2))))-sink*h
 const tone=rand()
 // Nothing may stick up through a trial.
 if(offTrial(4,x,z)>r||base+h<byCourse[4].bed(x,z,99))rocks.push({x,z,r,h,base,planes,round,tone,kind:round>.2?1:0})
}
export {rockAt}
// The line through the garden stays driveable; big stones crowd it.
export const rockeryLine=z=>59+6*sin((z+30)*.115)
for(let i=0;i<240;i++){
 const x=42+rand()*36,z=-33+rand()*57,d=abs(x-rockeryLine(z))
 if(lap(x,z).off<7&&lap(x,z).off>-7)continue
 if(d<3.4)rock(x,z,1.1+rand()*1.5,.34+rand()*.5)
 else if(d<8)rock(x,z,1.2+rand()*1.9,.6+rand()*1.3)
 else if(i%2)rock(x,z,1.4+rand()*2.6,.9+rand()*2.2)
}
for(const [x,z,r,h] of [[70,-22,6.4,5.6],[48,-13,5,4.2],[73,2,7,6.2],[49,14,4.6,3.6],[70,20,4.4,3.8],[44,-29,4,3]])rock(x,z,r,h,{lean:.34})
// River stones: smooth, half buried, along a dry creek.
for(let i=0;i<110;i++){
 const z=-34+rand()*58,x=rockeryLine(z)+(rand()-.5)*7
 rock(x,z,.5+rand()*.65,.22+rand()*.26,{round:.5,faces:8})
}
// Stones and roots in the canyon, on the hill's hard line and round the beds.
for(let i=0;i<34;i++){const z=-50-rand()*37;const s=i%2?1:-1;rock(canyon(z)+s*(.9+rand()*2.2),z,.6+rand()*.8,.22+rand()*.42)}
for(let i=0;i<26;i++){const d=9+rand()*13,x=9*(d/20)+(rand()-.5)*5;rock(x,hill.z+sqrt(d*d-x*x),.6+rand(),.4+rand()*.5,{sink:.3})}
for(let i=0;i<46;i++){
 const a=rand()*2*PI,r=88+rand()*9,x=r*(abs(cos(a))>abs(sin(a))?Math.sign(cos(a)):cos(a)*1.38),z=r*(abs(cos(a))>abs(sin(a))?sin(a)*1.38:Math.sign(sin(a)))
 if(z>60&&abs(x)<40||x>34&&z>36||abs(x-pool.x)<20&&z>50||abs(x)<30&&z< -50)continue
 if(max(abs(x),abs(z))<97)rock(x,z,1.2+rand()*2,.8+rand()*1.6)
}

// Boulders in the corners of the beds, each with smaller ones at its foot. They
// draw on numbers of their own, so that nothing after them moves.
{
 const keep=seed
 seed=90210
 for(const [x,z,r,h] of [[-89.5,-89,6.4,7],[-82,-92.5,3,2.7],[-92.5,-80.5,2.3,1.7],[91.5,26,4.8,5.2],[87,31,2,1.4],[90.5,-90,6,6.2],[83.6,-93,2.8,2.4],[93,-81.5,2.4,1.8]])rock(x,z,r,h,{lean:.3})
 seed=keep
}
// The pumpkin patch: [x, z, radius, color, heading], see pumpkins.js.
export const pumpkins=[[79.5,55,3.3,0,.4],[85.6,50.4,2.6,1,2],[75.4,49.4,2.1,2,3.3],[79,62.6,2.5,1,5],[86.6,61.8,2,3,1.1],[81.4,46.6,1.6,4,4],[74.6,58.4,1.5,0,2.6]].map(([x,z,r,tone,a])=>({x,z,r,tone,a}))
export const pumpkinVines=[[[74,45],[77,47],[78.4,50.6],[82.6,51.6],[84,55],[82.8,59.2],[85.4,64.6]],[[72.4,54],[75.6,54.4],[76.6,59.6],[75.6,63.4],[78,67]],[[82.6,51.6],[86.4,46.6],[89.6,47]]]
export const pumpkinLeaves=pumpkinVines.flatMap((line,k)=>line.slice(1).flatMap(([x,z],i)=>[0,1,2].map(j=>{
 const n=(k*31+i*7+j*3)*1.7,t=j/3,[X,Z]=line[i]
 return {x:X+(x-X)*t+1.1*sin(n*3.1),z:Z+(z-Z)*t+1.1*cos(n*2.3),s:2.7+1.3*abs(sin(n*5)),a:n*2.4}
}))).filter(o=>pumpkins.every(p=>hypot(p.x-o.x,p.z-o.z)>p.r+.5))

// ---- Timber, blocks and other things to climb -----------------------------------
// box: x, z, w across, d along, y0 underside, y1 top at the near (+along) end,
// y2 top at the far end, a heading. `under` lets a truck drive beneath.
// log: a round bar of radius r lying along heading a, its axis at height y.
export const pieces=[]
const box=(look,x,z,w,d,y0,y1,{y2=y1,a=0,under=false,tint=0,thick=0,mark=''}={})=>pieces.push({type:'box',look,x,z,w,d,y0,y1,y2,a,under,tint,thick,mark})
const log=(look,x,z,r,length,{a=0,y=relief(x,z)+r*.62,tint=0,y2=y}={})=>pieces.push({type:'log',look,x,z,r,length,a,y,y2,tint})
// Landscape timbers hold the mud in.
for(const s of [-1,1])for(let i=0;i<4;i++)box('timber',bog.x+s*(bog.w+1.7),bog.z-21+i*14,2.1,13.7,-.8,1.15,{tint:i%3})
// Half-sunk logs on the bog's deep side.
log('log',bog.x+7.6,bog.z-10,.55,7,{a:1.2,y:-.62});log('log',bog.x+7,bog.z+12,.5,6.4,{a:1.9,y:-.62})
// Twister logs, laid at a slant so one wheel meets them first.
;[[-44.5,.34,1.3],[-59.5,.34,1.86],[-66,.38,1.32],[-81,.34,1.8],[-88,.34,1.34]].forEach(([z,r,a],i)=>log('log',-60,z,r,9.4,{a,y:relief(-60,z)+r*.08,tint:i%2}))
// Firewood stack beside the lane, out of the way and too big to climb.
for(let k=0;k<4;k++)for(let i=0;i<6-k;i++)log('log',-94+i*2.5+k*1.25,-64,1.22,9,{y:lawnHeight(-87,-64)+1.1+k*2.12,tint:(i+k)%2})
// Paddling pool ramps: up one side and down the next.
export const poolRamps=[{x:pool.x,z:pool.z-pool.r,a:0},{x:pool.x+pool.r,z:pool.z,a:-PI/2}]
for(const {x,z,a} of poolRamps){
 const place=v=>[x+sin(a)*v,z+cos(a)*v],h=pool.tube*2+.12
 box('ply',...place(-5.2),5.4,9.2,0,.05,{y2:h,a:a+PI,thick:.26});box('ply',...place(3.7),5.4,6.2,0,.12,{y2:h,a,thick:.26})
 box('ply',x,z,5.4,1.6,h-.26,h,{a,under:false,thick:.26})
}
// Kerb logs by the pits and a balance beam across the lawn.
box('timber',-14,-9,2,9,-.3,.85,{a:.5});box('timber',14.5,-9,2,9,-.3,.85,{a:-.5,tint:1})
// A homemade jump: cardboard ramps taped to a packing box, and more boxes by it.
// `mark` is what somebody painted on: an arrow or a word.
export const cartons=[{x:-21,z:-46,a:1.1,h:2.1},{x:20,z:-44,a:-1.3,h:1.5}]
for(const {x,z,a,h} of cartons){
 const place=v=>[x+sin(a)*v,z+cos(a)*v],g=relief(x,z),end=v=>relief(...place(v))+.04
 box('card',x,z,7,5.4,g-.6,g+h,{a});box('card',...place(6.6),6.4,8.2,0,end(10.6),{y2:g+h+.02,a,thick:.2,mark:'arrow'});box('card',...place(-6.6),6.4,8.2,0,end(-10.6),{y2:g+h+.02,a:a+PI,thick:.2,mark:'arrow',tint:1})
}
for(const [x,z,w,d,h,a,up] of [[-27,-41,4.6,3.6,3.2,.5,0],[-26.6,-41.2,3.2,2.8,2.1,1.1,3.2],[-22.4,-39.8,3.4,3,2.4,-.4,0],[27,-38,4.4,3.4,3,-.3,0]]){const g=relief(x,z);box('card',x,z,w,d,g+up-(up?0:.4),g+up+h,{a,mark:up?'up':'box'})}
// Split logs by the chopping block: across, along, heading, length and how far
// each has rolled over. garden.js draws them.
export const block={x:90.6,z:71.5,r:4.3,h:5.2}
export const splits=[[-6.6,1.2,.5,5.6,2.5],[-7.6,4.4,.9,5,.1],[-5.4,6.8,2.4,5.4,2.1]]
export const splitY=(u,v,tip)=>relief(block.x+u,block.z+v)+(tip>1?.75:.02)
// The skittle lane and the timbers along it. skittles.js draws both.
box('lane',alley.x,(alley.from+alley.to)/2,alley.half*2,alley.from-alley.to,-.2,alley.top)
for(const s of [-1,1])box('lane',alley.x+s*(alley.half+alley.rail/2),(alley.line+alley.to)/2,alley.rail,alley.line-alley.to,-.4,1.14)
// Tractor tyre, half buried: the hump by the circuit's infield.
export const tyre={x:6,z:47,r:6.2,w:4.4,sink:4.1}
// Garden hose across the lawn. Drawn as one tube, felt as short bars.
// A hose lies in bends, never in corners.
const bent=line=>line.flatMap((b,i)=>{
 if(i===line.length-1)return [b]
 const a=line[i-1]??b,c=line[i+1],d=line[i+2]??c
 return [0,.25,.5,.75].map(t=>[0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3)))
})
export const hoses=[[[25,70],[24,63],[14,64],[3,62],[-8,65],[-20,63],[-31,66],[-41,60]],[[38,33],[35,26],[37,18],[36,8],[38,-1]]].map(bent)
export const hoseRadius=.3

// ---- Upright and bulky things ---------------------------------------------------
// What stands about, as scans: s is the longest side, r and h the post that
// stops a truck, `at` further posts from the middle.
export const trees=[{x:88,z:-8,r:6.5},{x:-88,z:-46,r:5.4}]
// How far the bark reaches at a height, in the direction a. garden.js draws it.
export const TRUNK=3,rootAt=(x,a)=>.16+.75*max(0,cos(a*5+x+.5*sin(a*2)))**3
export function barkAt({x,r},y,a){
 const v=sqrt(max(0,y+1)/62),down=exp(-max(0,y)/2.6),ridge=abs(sin(a*21+1.6*sin(y*.42+a*3)+.7*sin(y*1.3)))
 return r*(1-.2*v)*(1+.05*sin(a*3+y*.16))+down*r*rootAt(x,a)+.34*ridge*(1-.6*down)-.1+.1*sin(a*47+y*2.3)
}
export const gnomes=[[6.5,-77,.62],[-79,-20,1],[82,-36,1],[40,92,1],[-42,96,1]]
const lanterns=[[-13,14],[13,14],[-13.5,-3],[13.5,-3],[-38,64],[38,66],[-38,99],[38,99],[38.5,31.5],[-44,40],[-44,-24],[29,-53],[-32,-44]]
const legs=(u,v)=>[[-u,-v],[u,-v],[-u,v],[u,v]]
export const scenery=[
 ...gnomes.map(([x,z,s])=>({scan:'gnome',x,z,s:6.8*s,r:1.35*s,h:6.8*s,a:s<1?0:atan2(-x,-z)})),
 ...lanterns.map(([x,z],i)=>({scan:'lantern',x,z,s:4.6,r:.75,h:3.4,a:i})),
 ...[[-28,69,2.6],[28,69,2.6],[-17,-14,1.9],[18,-13,1.9]].map(([x,z,r],i)=>({scan:'plant',x,z,s:r*3.9,r:r*.97,h:r*2,a:i*1.7,at:[[r*.27,r*.46]]})),
 ...[[-28,96,2.9],[43,93,2.9]].map(([x,z,r],i)=>({scan:'ivy',x,z,s:r*7,r:r*.95,h:r*3,a:i*2})),
 // Patio: two chairs, a table, a gas bottle and a tool chest.
 ...[[-20,88,.5],[-9,91,-.3]].map(([x,z,a])=>({scan:'chair',x,z,y:0,s:20.4,a:a+PI,at:legs(5.6,6),r:.4,h:9.5})),
 {scan:'table',x:22,z:92.3,y:0,s:16,a:0,at:legs(6.3,6.3),r:.4,h:16},
 {scan:'propane',x:35.2,z:92.5,y:0,s:13,r:3.9,h:13},{scan:'crate',x:-33,z:87,y:0,s:13,a:1.4,at:[[-4,0],[0,0],[4,0]],r:3,h:5.4},
 // Tools and garden odds and ends.
 {scan:'compost',x:29,z:-72,s:20,a:2.5,sink:.35,at:[[0,-6],[0,0],[0,6]],r:6.4,h:4},{scan:'compostUp',x:22,z:-86,s:16.5,a:.4,at:[[-4,0],[0,0],[4,0]],r:4,h:16},
 {scan:'spade',x:-13,z:-88,s:26,a:.4,rz:.09,sink:4.5,r:.55,h:21},{scan:'can',x:-87,z:43,s:13.5,a:1.1,r:3.2,h:5.6},
 {scan:'toolbox',x:-22,z:-5,s:9.5,a:.9,at:[[-2.6,0],[0,0],[2.6,0]],r:2.9,h:6.8},
 {scan:'bin',x:-90.6,z:12,s:20,a:.12,sink:.3,r:7,h:20},{scan:'basket',x:-90.5,z:33,s:9.5,a:1.1},
 {scan:'bucket',x:-93,z:55,s:13,a:.5,r:4.3,h:8.4},
 {scan:'hose',x:-20,z:98.6,y:14,s:13.5,a:PI},{scan:'aircon',x:-36,z:97.4,y:9.5,s:19,a:PI},{scan:'walllamp',x:-10,z:99,y:33,s:9.5,a:PI},
 // Left against the house and the fence.
 {scan:'broom',x:-14.5,z:97.3,y:0,s:33,a:PI,rx:-.07,r:.4,h:30,at:[[-3,0],[0,0],[3,0]]},{scan:'boots',x:-10.6,z:96.4,y:0,s:8.8,a:PI+.3,r:1.6,h:8,at:[[-1.9,0],[1.9,0]]},
 {scan:'dogbowl',x:32.4,z:79,y:0,s:8.2,a:.4,r:2.3,h:2,at:[[-1.9,0],[1.9,0]]},
 {scan:'bench',x:93.8,z:-54,s:27.6,a:-PI/2,at:[[-12.5,-3],[-12.5,3],[12.5,-3],[12.5,3]],r:1.4,h:20},{scan:'felthat',x:93.4,z:-48,y:12.2,s:8.4,a:.7},
 {scan:'ladder',x:-93.5,z:-20,s:31,a:1.25,at:legs(10,4.5),r:.8,h:26},{scan:'handtruck',x:-91.6,z:-2,s:33,a:PI/2,at:[[-5,0],[0,0],[5,0]],r:3,h:32},
 {scan:'planter',x:-66,z:94.2,s:29.8,a:PI,at:[[-11,0],[-5.5,0],[0,0],[5.5,0],[11,0]],r:5.5,h:10.5},{scan:'planter',x:94.2,z:47,s:29.8,a:-PI/2,at:[[-11,0],[-5.5,0],[0,0],[5.5,0],[11,0]],r:5.5,h:10.5},
 {scan:'planterTall',x:66,z:91.8,s:21.7,a:PI,at:legs(9,6.2),r:1.4,h:20},
 {scan:'hatchet',x:90,z:70.4,y:7.4,s:7.4,a:.6,rz:2.5},{scan:'handsaw',x:88.2,z:75.6,s:15,a:2.2,rx:-.95,sink:-5.2},{scan:'campstool',x:80,z:91,s:13,a:.5,at:legs(4,4),r:1.6,h:10},

 {scan:'sprinklerBody',x:22,z:-7,s:3.6,a:.4,r:1.3,h:1.6}
]
// Copies share the discs in yardsolids.js, except for things that lean or are sunk.
export const solidKey=o=>o.scan+(o.rx||o.rz||o.sink>1?'@'+Math.round(o.x)+','+Math.round(o.z):'')
// Shrubs in the beds and creepers up the fence: [x, z, height] and
// [side, along, width, height], sides as in garden.js. Soft, so not solid.
export const shrubs=[],creepers=[[0,-62,34,30],[0,14,22,24],[0,84,26,35],[1,-60,28,27],[1,34,20,33],[1,58,24,22],[2,-84,28,33],[2,70,40,25],[3,-88,26,25],[3,-6,30,34],[3,74,34,28]]
{
 const noise=(n,k)=>abs(sin(n*12.9898+k*78.233)*43758.5453)%1
 for(let side=0;side<4;side++)for(let i=0;i<24;i++){
   const n=side*24+i,u=-94+i*8.2+noise(n,1)*4,v=95.4+noise(n,2)*2.6,[x,z]=[[u,-v],[v,u],[u,v],[-v,u]][side],h=8+15*noise(n,3)**1.6
   if(side===2&&abs(x)<52||noise(n,4)<.24)continue
   if(scenery.some(o=>o.r&&hypot(o.x-x,o.z-z)<o.r+(o.at?9:3)+h*.3)||trees.some(t=>hypot(t.x-x,t.z-z)<t.r*2.4)||rocks.some(o=>o.r>4&&hypot(o.x-x,o.z-z)<o.r+3+h*.3))continue
   if(side===1&&abs(z+22.3)<9+h*.45||x>88&&gaps.some(o=>o!==gap&&z>o.from-3-h*.45&&z<o.to+3+h*.45))continue
   shrubs.push([x,z,h])
 }
}
export const steps={x:4,z:97,w:22}
export const sprinkler={x:22,z:-7}
// Croquet hoops over the lawn paths.
export const hoops=[[-20,8,.5],[-19,-19,-.6],[19,6,-.4],[20,-19,.7],[-48,56,.9]]
export const hoopHalf=2.5
// Paper windmills on sticks, facing the lawn: [x, z]. The washing hangs between the
// big tree and a post by the east fence.
export const windmills=[[-38,67],[38,66.5],[-80,86],[-82,-70],[14,-92],[92,-32],[-92,38],[52,93]]
export const washPost={x:91.5,z:64}
const beside=(x,z,a,u,v=0)=>[x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v]
export const bannerPosts=[-1,1].map(s=>[4,25+s*(laneHalf+1.8)])
// Two steps up to the back door.
box('step',steps.x,steps.z+.6,steps.w,6.8,-.2,1.7);box('step',steps.x,steps.z+1.9,steps.w-4,4.2,-.2,3.4)
// [x, z, radius, height]: posts for props.js. These have sides, never tops.
// The soccer goal opens towards the start. Its net is a row of thin posts to a ball.
export const goal={x:42,z:-80,half:6.6,h:7.2,depth:4.4},goalBoard={x:52,z:-81,a:-.28}
const netPosts=[]
{
 const {x,z,half,h,depth}=goal,low=h*.42
 for(const s of [-1,1]){netPosts.push([x+s*half,z,.24,h]);for(const t of [.35,.68])netPosts.push([x+s*half,z-depth*t,.1,h+(low-h)*t])}
 for(let i=0;i<=8;i++)netPosts.push([x-half+i*half/4,z-depth,.12,low])
 for(const s of [-1,1])netPosts.push([...beside(goalBoard.x,goalBoard.z,goalBoard.a,s*1.9,-.2),.2,5.7])
}
// A campfire on the grass between the pool and the house. Sticks: angle, how far
// out they stand, and how well done the marshmallow is.
export const fire={x:-47.5,z:87.5,r:3.3,sticks:[[-2.2,6.4,0],[-.95,6.1,1],[.75,6.3,2]]}
// What can be heard where it stands.
export const yardSounds=[
 {x:fire.x,z:fire.z,sound:'fire',reach:34,level:.6},{x:pool.x,z:pool.z,sound:'pool',reach:30,level:.3},
 {x:sprinkler.x,z:sprinkler.z,sound:'sprinkler',reach:26,level:.3},
 {x:76,z:84,sound:'crickets',reach:46,level:.4},{x:-84,z:-78,sound:'crickets',reach:46,level:.4},
 {x:wheel.x,z:wheel.z,sound:'creek',reach:40,level:.42},{x:coop.x-22,z:coop.z+4,sound:'hens',reach:48,level:.4},{x:204,z:88,sound:'crickets',reach:46,level:.4}
]
// The toy tank on the canyon's bank, nose over the edge.
export const tank={x:canyon(-66)+7.9,z:-66,a:-1.9,size:1}
// Thin things that lie or lean along a line, as a row of posts.
const row=(ax,az,bx,bz,r,h)=>{const n=ceil(hypot(bx-ax,bz-az)/(r*1.6));return Array.from({length:n+1},(_,i)=>[ax+(bx-ax)*i/n,az+(bz-az)*i/n,r,h])}
export const yardPosts=[
 // The drainpipe.
 [-43,97,1.2,60],
 ...netPosts,
 ...hoops.flatMap(([x,z,a])=>[-1,1].map(s=>[...beside(x,z,a,s*hoopHalf),.1,4.4])),
 ...bannerPosts.map(([x,z])=>[x,z,.32,7.4]),
 ...windmills.map(([x,z])=>[x,z,.17,8]),[washPost.x,washPost.z,.9,38],
 ...pumpkins.map(({x,z,r})=>[x,z,r*.92,r*1.4])
]
// Things built in code whose solid shape is read off the drawing, see
// tools/build-yard-solids.mjs: all that is drawn within `reach` and below `top`,
// or in a strip `wide` to each side along heading `a`. `from`: only above this height.
const site=(name,x,z,reach,top,wide,a=0,from=-1)=>({name,x,z,y:relief(x,z),reach,top,wide,a,from})
export const yardSites=[
 site('fire',fire.x,fire.z,7.4,6),site('tank',tank.x,tank.z,6.5,8),site('stump',block.x,block.z,5.6,6.5),
 site('pins',alley.x,alley.to-.6,.7,4,6),site('chalkboard',alleyBoard.x,alleyBoard.z,1.6,8,3.4,alleyBoard.a),
 ...trees.map((t,i)=>site('trunk'+i,t.x,t.z,t.r*1.8,40,0,0,TRUNK-.4))
]
// The scans, solid as they are drawn: {x, z, r, y0, y1}.
export const yardStanding=[...plotStanding(relief),...roofDiscs,...yardSites.flatMap(o=>shaped(yardShapes[o.name]??[],o.x,o.y,o.z)),...scenery.flatMap(o=>{
 const discs=yardShapes[solidKey(o)]
 return discs?shaped(discs,o.x,o.y??relief(o.x,o.z),o.z,o.a,o.s):[]
})]

// ---- Surface under the tires ------------------------------------------------------
const bins=new Map(),SPAN=6
function zone(x,z,reach,fn){
 for(let i=floor((x-reach)/SPAN);i<=floor((x+reach)/SPAN);i++)for(let j=floor((z-reach)/SPAN);j<=floor((z+reach)/SPAN);j++){
   const k=binKey(i,j)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(fn)
 }
}
const NONE=-100
for(const o of rocks)zone(o.x,o.z,o.r*1.25,(x,z)=>{
 const u=x-o.x,v=z-o.z
 if(u*u+v*v>o.r*o.r*1.6)return NONE
 const f=rockAt(o,u,v)
 return f>-.2*o.h?o.base+f:NONE
})
// Plywood ramps with nothing under them but the ground they lean over.
const leaning=o=>o.type==='box'&&o.thick&&o.y1!==o.y2&&max(o.y1,o.y2)>1.3
const ramps=pieces.filter(leaning).map(({x,z,w,d,y1,y2,thick,a})=>plank({x,z,w,d,from:y2,to:y1,thick,a}))
export const yardCovers=createCovers([...ramps,...bridgePlanks])
export const yardSlabs=[...ramps.map(o=>o.box),...plotSlabs]
for(const o of pieces)if(!leaning(o)){
 const c=cos(o.a),s=sin(o.a),half=(o.type==='box'?o.d:o.length)/2,side=o.type==='box'?o.w/2:o.r
 zone(o.x,o.z,hypot(half,side),o.type==='box'?(x,z,y)=>{
   const X=x-o.x,Z=z-o.z,u=X*c-Z*s,v=X*s+Z*c
   if(abs(u)>side||abs(v)>half)return NONE
   const top=o.y1+(o.y2-o.y1)*(.5-v/o.d)
   return o.under&&y<top-1?NONE:top
 }:(x,z)=>{
   const X=x-o.x,Z=z-o.z,u=X*c-Z*s,v=X*s+Z*c
   return abs(u)>=side||abs(v)>half?NONE:o.y+sqrt(side*side-u*u)
 })
}
// Roots run out from the foot of a tree. Up to TRUNK they are ground to climb on,
// above it the trunk is a post.
for(const t of trees)zone(t.x,t.z,t.r*2,(x,z)=>{
 const u=x-t.x,v=z-t.z,d=hypot(u,v),a=atan2(v,u),low=relief(t.x,t.z)
 if(d>=barkAt(t,0,a))return NONE
 let y=0,top=TRUNK
 if(d<barkAt(t,top,a))return low+top
 for(let i=0;i<9;i++){const m=(y+top)/2;if(barkAt(t,m,a)>d)y=m;else top=m}
 return low+y
})
// The foot plate of the hand truck lies in the grass, its front corners round.
zone(-86,-1.7,6,(x,z)=>x<-88||x>-83.9||hypot(max(0,x+85.9),max(0,abs(z+1.7)-2.7))>2?NONE:.5)
// Split logs: half a round, rolled over by `tip`.
for(const [p,q,a,l,tip] of splits){
 const X=block.x+p,Z=block.z+q,y=splitY(p,q,tip),R=1.25,ny=cos(tip),nw=sin(tip)
 zone(X,Z,l/2+R,(x,z)=>{
   const u=x-X,v=z-Z,w=u*sin(a)+v*cos(a)
   if(abs(u*cos(a)-v*sin(a))>l/2||abs(w)>=R)return NONE
   const c=sqrt(R*R-w*w)
   if(w*nw+c*ny>=0)return y+c
   const flat=-w*nw/ny
   return ny<0&&flat>-c?y+flat:NONE
 })
}
// Inflated ring round the pool, flat floor inside.
zone(pool.x,pool.z,pool.r+pool.tube,(x,z)=>{
 const d=hypot(x-pool.x,z-pool.z)-pool.r
 return abs(d)<pool.tube?pool.tube+sqrt(pool.tube**2-d*d):NONE
})
zone(tyre.x,tyre.z,tyre.r,(x,z)=>{
 const u=x-tyre.x,v=z-tyre.z
 return abs(v)>tyre.w/2||abs(u)>tyre.r?NONE:sqrt(max(0,tyre.r**2-u*u))-tyre.sink-.3*smooth(abs(v),tyre.w/2-.9,tyre.w/2)
})
for(const line of hoses)for(let i=0;i+1<line.length;i++){
 const [ax,az]=line[i],[bx,bz]=line[i+1],length=hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length

 zone((ax+bx)/2,(az+bz)/2,length/2+1,(x,z)=>{
   const v=(x-ax)*dx+(z-az)*dz,u=(z-az)*dx-(x-ax)*dz
   return v<0||v>length||abs(u)>=hoseRadius?NONE:relief(x,z)+sqrt(hoseRadius**2-u*u)+.04
 })
}
// Everything stacked on the ground, without the ground. `y` is the chassis
// height, so a plank overhead is not a floor.
export function stackAt(x,z,y=Infinity,head){
 const list=bins.get(binKey(floor(x/SPAN),floor(z/SPAN)))
 let h=max(NONE,yardCovers.top(x,z,y,head),byCourse[4].top(x,z,y,head))
 if(list)for(const f of list)h=max(h,f(x,z,y))
 return h
}
// Six gates through the Rockery, driven north. Posts stand on open soil, as far
// out as the nearest stone allows.
export const rockGates=[20,10.5,1,-8.5,-18,-28].map(z=>{
 const x=rockeryLine(z),n=hypot(rockeryLine(z-.5)-rockeryLine(z+.5),1),dx=(rockeryLine(z-.5)-rockeryLine(z+.5))/n,dz=-1/n,open=(x,z)=>stackAt(x,z)<-9
 const post=s=>{for(let d=1.9;d<3.6;d+=.1)for(const v of [0,.4,-.4,.8,-.8]){const X=x-s*d*dz+v*dx,Z=z+s*d*dx+v*dz;if(open(X,Z)&&open(X+.12,Z)&&open(X-.12,Z)&&open(X,Z+.12)&&open(X,Z-.12))return [X,Z]}return [x-s*2.6*dz,z+s*2.6*dx]}
 return {x,z,dx,dz,half:3.4,posts:[post(-1),post(1)]}
})
// Houseleeks in the cracks between the stones, off the line.
export const rosettes=[]
for(let i=0;i<900&&rosettes.length<110;i++){
 const n=k=>abs(sin(i*12.9898+k*78.233)*43758.5453)%1,x=42+n(1)*36,z=-32+n(2)*55
 if(abs(x-rockeryLine(z))<3.6||stackAt(x,z)>-9||abs(lap(x,z).off)<6)continue
 // Beside a stone, and never two in one place.
 if(![0,1,2,3,4,5].some(k=>stackAt(x+.9*cos(k),z+.9*sin(k))>-9)||rosettes.some(o=>hypot(o.x-x,o.z-z)<1.1)||rockGates.some(g=>g.posts.some(p=>hypot(p[0]-x,p[1]-z)<1)))continue
 rosettes.push({x,z,s:1.1+n(3)*1.3,a:n(4)*7,tone:n(5)})
}
const roof=(x,z,y,head)=>min(yardCovers.roof(x,z,y,head),byCourse[4].roof(x,z,y,head))
// Bake the ground the renderer draws. `rows` vertices, y in every third slot.
// `more` is the same for the garden behind the fence.
export function* yardSteps(data,more){
 const n=yardCells+1,grid=data??new Float32Array(n*n*3)
 for(let j=0;j<n;j++){
   if(j%12===0)yield
   for(let i=0;i<n;i++)grid[3*(j*n+i)+1]=relief(i*.3-yardExtent,j*.3-yardExtent)
 }
 const {cols,rows,cell,x0,z0}=mesh,far=more??new Float32Array((cols+1)*(rows+1)*3)
 for(let j=0;j<=rows;j++){
   if(j%16===0)yield
   for(let i=0;i<=cols;i++)far[3*(j*(cols+1)+i)+1]=relief(x0+i*cell,z0+j*cell)
 }
 const near=heightField(grid,yardCells,yardCells,-yardExtent,-yardExtent),beyond=heightField(far,cols,rows,x0,z0,cell)
 const ground=(x,z)=>x<yardExtent?near(x,z):beyond(x,z)
 const height=(x,z,y,head)=>max(ground(x,z),stackAt(x,z,y,head))
 height.grip=yardGrip;height.roof=roof;height.flow=byCourse[4].flow
 height.ground=ground
 return {height,grid}
}
export function buildYard(){
 const job=yardSteps()
 let step
 do step=job.next();while(!step.done)
 return step.value.height
}
// For the room server, which only needs a handful of points.
export const yardHeight=(x,z)=>max(relief(x,z),stackAt(x,z))
yardHeight.grip=yardGrip;yardHeight.roof=roof

// ---- Mud and water ------------------------------------------------------------------
// Level of the liquid at a point, or -Infinity. `wet.mud` tells mud from water.
export const wet={mud:0}
export function liquidAt(x,z){
 if(x>fence){wet.mud=0;return rillAt(x,z)}
 const u=x-bog.x,v=z-bog.z
 if(abs(u)<bog.w+1&&abs(v)<bog.l+1){wet.mud=1;return bog.level}
 const p=(x-pool.x)**2+(z-pool.z)**2
 if(p<(pool.r-.6)**2){wet.mud=0;return pool.level}
 if(z<flood.from&&z>flood.to&&abs(x-canyon(z))<flood.half){wet.mud=1;return flood.level}
 for(const [px,pz,rx,rz,level] of puddles)if(((x-px)/rx)**2+((z-pz)/rz)**2<1.3){wet.mud=1;return level}
 const {off,s}=lap(x,z)
 if(abs(off)<laneHalf&&s>splash.from&&s<splash.to){wet.mud=1;return splashLevel}
 return -Infinity
}
export const splashLevel=(()=>{
 const p=scramble.find(p=>p.distance>(splash.from+splash.to)/2)
 return relief(p.x,p.z)+.3
})()
export function yardGrip(x,z){
 const level=liquidAt(x,z)
 if(level>-9){
   const depth=level-relief(x,z)
   if(depth>.02)return wet.mud?.8-.12*min(1,depth):.86
 }
 const d=x>fence?abs(lapOf(x,z).off)-runHalf+laneHalf:abs(lap(x,z).off)
 if(d<laneHalf+1)return 1.04
 if(hypot(x,z)<14||max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2)<0)return 1.08
 if(stackAt(x,z)>-9)return 1.06
 return .98
}
// Thick mud holds a tire back and lets go slowly, so momentum matters. Water
// only drags. Writes how deep each wheel is, for the splashes.
export function wade(rig,dt,out){
 const {p,v,model,yaw}=rig,c=cos(yaw),s=sin(yaw)
 let hold=0,deep=0,mud=0
 rig.wheels.forEach((w,i)=>{
   const x=p.x+w.x*c+w.z*s,z=p.z+w.z*c-w.x*s,level=liquidAt(x,z)
   const depth=level>-9?clamp(level-(p.y-w.length-model.radius),0,1.2):0
   if(out)out[i]=depth
   if(!depth)return
   hold+=depth*(wet.mud?.62:.34);deep=max(deep,depth);mud=max(mud,wet.mud*depth)
 })
 if(hold){
   const keep=exp(-hold*dt)
   v.x*=keep;v.z*=keep
   // Suction damps bouncing and rolling as well.
   rig.omega.multiplyScalar(exp(-hold*.5*dt))
 }
 rig.depth=deep;rig.mud=mud
 return deep
}
// Atlas tint for one map cell, or null for grass.
export function yardChart(x,z){
 const level=liquidAt(x,z)
 if(level>relief(x,z))return wet.mud?[86,56,34]:[70,170,226]
 if(abs(lap(x,z).off)<laneHalf+.6||abs(lapOf(x,z).off)<runHalf+.4)return [196,138,84]
 // The glasshouse and the hen house, by their roofs.
 if(x>fence){if(abs(x-house.x)<house.w/2&&abs(z-house.z)<house.d/2)return [214,236,232];if(max(abs(x-coop.x)-21,abs(z-coop.z)-15)<0)return [176,66,48]}
 const top=stackAt(x,z)
 if(top>relief(x,z)+.05)return hypot(x-pool.x,z-pool.z)<16?[240,120,90]:x>38&&z>36?[214,170,104]:abs(x-60)<20&&z<26?[168,164,156]:[176,140,100]
 if(hypot(x,z)<14||max(abs(x-patio.x)-patio.w/2,abs(z-patio.z)-patio.d/2)<0)return [186,180,170]
 if(soil(x,z)>.5)return [150,104,66]
 return null
}
// Bare earth, 0 to 1. Drives the paint on the ground and where grass grows.
export function soil(x,z){
 if(x>fence+1)return plotSoil(x,z)
 const edge=.9*sin(x*.9+z*.4)*sin(z*.7-x*.3)+.5*sin(x*2.1+1)*cos(z*1.9)
 const d=(v,w,f=2)=>plateau(v+edge*.7,w,f)
 return max(d(abs(lap(x,z).off),laneHalf+1.2,1.6),
   d(hypot(x-hill.x,(z-hill.z)*1.05),33-4*sin(atan2(x-hill.x,z-hill.z)),3),
   // The rockery's gravel ends in bays, not in a straight line.
   d(hypot(max(abs(x-60)-9,0),max(abs(z+4)-19,0))-10.5+2.2*sin(x*.21+1)*sin(z*.17+.5)+1.2*sin(z*.43-x*.26),0,2.5),
   d(max(abs(x-bog.x)-bog.w-4,abs(z-bog.z)-bog.l-6),0,3),
   x>38&&z< -40?d(max(abs(x-canyon(z))-14,abs(z+69)-25),0,3):0,
   d(max(abs(x+60)-6.5,abs(z+66)-31),0,2),
   d(hypot(max(abs(x-64)-17,0),max(abs(z-61)-16,0))-9+2*sin(x*.19-z*.08)*cos(z*.21)+sin(z*.47+x*.2),0,2.5),
   d(hypot(x-pool.x,z-pool.z),15,3),
   d(hypot(x+47.5,z-87.5),4.3,1.3),
   d(fence-max(abs(x),abs(z)),6,2.5),
   // Tire tracks to the gap in the fence.
   x>70?d(abs(z-(gap.from+gap.to)/2-2.4*sin((x-100)*.12))-3.4-max(0,x-92)*.12,0,2)*smooth(x,78,90):0)
}

// ---- Loose things and winch points ----------------------------------------------------
export const yardAnchors=[[-17,-24],[-44,-28],[-42,34],[-75.5,-36],[-37,-60],[-22,-52],[5.5,-73],[24,-55],[44,-44],[80,-60],[81,-22],[41,6],[42,36],[56,86],[84,56],[-41.5,80],[-80,58],[40,72],[-8,46],[12,-20]]
const cone=(x,z,s=1)=>({kind:'cone',x,z,mass:.07*s,core:.2*s,friction:.7,shapes:[
 ['box',[.43*s,.06*s,.43*s],[0,.06*s,0],5],['cylinder',[.31*s,.25*s],[0,.43*s,0]],['cylinder',[.3*s,.12*s],[0,1.04*s,0]]]})
const ball=(kind,x,z,r,mass,tint=0)=>({kind,x,z,r,h:r,lift:r,tint,mass,core:r>1?r*.8:0,friction:.5,shapes:[['sphere',[r],[0,0,0]]]})
const upright=(kind,x,z,r,half,mass,tint=0,turn=0)=>({kind,x,z,r,h:half*2,tint,turn,mass,core:r*.8,friction:.6,shapes:[['cylinder',[half,r],[0,half,0]]]})
const lying=(kind,x,z,r,half,mass,turn=0,tint=0)=>({kind,x,z,r,h:half*2,tint,turn,pitch:PI/2,lift:r,mass,core:0,friction:.5,shapes:[['cylinder',[half,r],[0,0,0]]]})
const brick=(x,z,turn=0,lift=0,tint=0)=>({kind:'brick',x,z,turn,lift:lift+.8,tint,mass:1.1,core:.7,friction:.8,shapes:[['box',[2.5,.8,1.2],[0,0,0]]]})
const flag=(x,z,tint=0)=>({kind:'flag',flex:true,x,z,tint,h:3.4,r:.06})
const board=(x,z,turn,heading,caption)=>({kind:'sign',x,z,turn,heading,caption,mass:.2,core:0,friction:.6,shapes:[
 ['box',[2.1,1.05,.07],[0,2.5,0]],...[-1,1].flatMap(s=>[['box',[.1,.73,.06],[s*1.5,.73,0]],['box',[.2,.05,.7],[s*1.5,.05,0],8]])]})
// Cones line the outside of the bends.
const markers=scramble.flatMap((p,i)=>abs(p.bend)>.5&&i%13===0?[cone(p.x-p.dz*-Math.sign(p.bend)*6.6,p.z+p.dx*-Math.sign(p.bend)*6.6,1.15)]:[])
export const yardDebris=[
 ...markers,
 // Signs painted on fence offcuts.
 ...[[-50,46.5,.3,'HOG WALLOW','MUD BOG'],[-5,-33.5,.2,'WIDOWMAKER','HOLD ON'],[51,31.5,-.2,'THE ROCKERY','ROCK GARDEN'],
   [73,-42,-.35,'TANK TRAP','BRING A WINCH'],[-66,-30.5,-.2,'FRAME TWISTER','ONE WHEEL UP'],[42,41,.5,'TIMBER YARD','MIND THE GAP'],
   [-49,63,-.9,'SPLASH ZONE','TRUCK WASH'],[13,19,-.35,'SCRAMBLE','FULL SEND'],
   [80,-29.5,-1.25,'VEG PATCH','THROUGH THE GAP'],[111.5,-14.5,-1.4,'HARVEST RUN','MIND THE MELONS'],[101,-79.6,.3,'HEN HOUSE','NO HONKING'],[102.5,81,2.95,'BEANSTALK','LOOK UP']].map(a=>board(...a)),
 // Pit crew: paint, batteries, tools.
 ...[[-8.6,-10.5],[-6.4,-11.6],[-9.9,-12.9]].map(([x,z],i)=>upright('spray',x,z,.8,[2.65,2.6,1.95][i],.09,i,i*1.3)),
 ...[[9.6,-9.2],[12,-11.2],[9.2,-12.6]].map(([x,z],i)=>({kind:'battery',x,z,turn:.4+i*.5,lift:.36,mass:.3,core:.4,friction:.6,shapes:[['box',[1.6,.36,.6],[0,0,0]]]})),
 {kind:'tape',x:-11.6,z:2.6,turn:1.1,d:2.1,mass:.2,core:.4,friction:.7,shapes:[['box',[.5,.85,1],[0,.85,-1]],['box',[.3,.1,1],[0,.1,1]]]},
 lying('driver',-12,8,.36,3.1,.14,.7),
 // Balls the dog left behind.
 ...[[-21,16],[24,1],[-46,-8],[37,-36],[-25,-24],[14,63]].map(([x,z])=>ball('tennis',x,z,.8,.06)),
 ...[[8,-22],[-10,20],[40,28],[-30,44],[46,-40]].map(([x,z])=>ball('baseball',x,z,.88,.14)),
 ball('soccer',-24,46,2.6,.38),ball('soccer',39.5,-54,2.6,.38),
 ...[[-60,70],[-67,77],[-62,79],[-69,71]].map(([x,z],i)=>({kind:'duck',x,z,turn:i*1.7,lift:.62,mass:.05,core:.5,friction:.4,shapes:[['cylinder',[.52,.62],[0,-.1,.08]],['sphere',[.4],[0,.68,-.2]]]})),
 // Toys and tools somebody will come looking for.
 {kind:'lifeboat',x:-72,z:75,turn:2.2,lift:.62,mass:.08,core:.6,friction:.4,shapes:[['box',[.9,.55,1.35],[0,.05,0]],['sphere',[.5],[0,1.1,0]]]},
 {kind:'shark',x:-70,z:77,turn:.6,lift:.45,mass:.08,core:.6,friction:.4,shapes:[['box',[.5,.45,1.7],[0,0,0]]]},
 {kind:'spino',x:41,z:7,turn:2.4,lift:0,mass:.3,core:.8,friction:.7,shapes:[['box',[.6,.9,1.5],[0,.9,0]],['box',[.3,.5,.9],[0,2.2,.2]]]},
 {kind:'mallet',x:38,z:70,turn:.8,lift:.84,mass:.6,core:.5,friction:.7,shapes:[['box',[2.6,.35,.35],[-.8,0,0]],['cylinder',[1.15,.72],[2.7,0,0]]]},
 lying('torch',-13.5,-7.5,.9,2.7,.3,1.1),
 {kind:'clamp',x:36,z:56.5,turn:.4,lift:.32,mass:.5,core:.4,friction:.7,shapes:[['box',[2.4,.3,2],[0,0,0]]]},
 // Bricks to shove, a wall to knock down.
 ...[0,1,2].flatMap(k=>[0,1,2].slice(k?1:0,k===2?2:3).map(i=>brick(29.4+i*5.15-(k%2)*2.57,64,0,k*1.62,(i+k)%3))),
 brick(38,58,.7),brick(-31,-37,1.9,0,1),brick(80,41,.4,0,2),
 // Empty pots, tins, branches and forgotten tools.
 ...[[-23.5,68],[-20.6,69.6],[18.5,65.5],[-37,-40]].map(([x,z])=>({kind:'pot',x,z,mass:.4,core:.9,friction:.6,shapes:[['cylinder',[.75,1.05],[0,.75,0]],['cylinder',[.35,1.3],[0,1.85,0]]]})),
 upright('tin',41,52,1.35,2.1,.35),upright('tin',41.4,56.8,1.35,2.1,.35,0,2),
 ...[[-24,20],[33,37],[-31,-57]].map(([x,z],i)=>upright('polish',x,z,.8,2,.08,0,i*2)),
 ...[[-46,-34,.4],[33.5,-54.5,1.4],[-26,30,2.2],[40,-6,.2],[-48,-46,1.1],[-70,48,2.8]].map(([x,z,turn],i)=>{const d=2.2+(i%3)*.5;return {kind:'branch',x,z,turn,d,tint:i%2,lift:.32,mass:.06,core:0,friction:.6,shapes:[['box',[.24,.24,d*.95],[0,0,0]]]}}),
 ...[[-39,-45,1],[-15,64,.2]].map(([x,z,turn])=>({kind:'trowel',x,z,turn,d:3.9,lift:1.15,mass:.2,core:0,friction:.6,shapes:[['box',[.9,.3,2],[0,-.83,1.9]],['cylinder',[.4,.4],[0,.4,-2.6]]]})),
 ...[[-4.5,70,.5,.83],[17,71,2.3,.7]].map(([x,z,turn,lift])=>({kind:'gloves',x,z,turn,d:3.4,lift,mass:.12,core:0,friction:.9,shapes:[['box',[2.4,.7,3.1],[0,0,0]]]})),
 // Everything for s'mores, beside the campfire.
 ...[[-41.6,86.2,0],[-40.3,86.8,1],[-41.2,87.7,0],[-39.9,85.5,0],[-42.4,85,1],[-43,92.6,0]].map(([x,z,tint],i)=>({kind:'mallow',x,z,tint,lift:.5,turn:i,mass:.04,core:0,friction:.8,shapes:[['cylinder',[.49,.55],[0,0,0]]]})),
 ...[0,1,2].map(k=>({kind:'cracker',x:-42.4,z:89.4,turn:.3+k*.22,lift:.1+k*.21,mass:.06,core:0,friction:.8,shapes:[['box',[1.14,.1,1.14],[0,0,0]]]})),
 {kind:'chocolate',x:-40,z:90,turn:2.6,lift:.16,mass:.12,core:0,friction:.6,shapes:[['box',[1.75,.15,.76],[-.1,0,0]]]},
 // Markers of the crawling gates, and barriers of ice lolly sticks round the canyon.
 ...rockGates.flatMap(({posts},i)=>posts.map(([x,z],k)=>({kind:'marker',flex:true,x,z,tint:i*2+k,h:2.5,r:.06}))),
 ...[[54.6,-40.4,.4],[51,-42.6,1.9],[76.4,-45,2.6],[79.4,-47.6,.9],[82,-51.6,3.3],[49.4,-46.6,1.4]].map(([x,z,turn])=>({kind:'hedgehog',x,z,turn,pitch:-.6155,roll:PI/4,lift:1.02,mass:.09,core:0,friction:.8,shapes:[['box',[1.6,.22,.06],[0,0,.08]],['box',[.06,1.6,.22],[0,0,-.08]],['box',[.22,.06,1.6],[0,.08,0]]]})),
 // Skittles and their ball.
 ...alley.pins.map(([x,z])=>({kind:'skittle',x,z,y:alley.top,turn:0,mass:.095,core:0,friction:.4,again:25,shapes:[['cylinder',[.15,.28],[0,.15,0]],['cylinder',[.42,.5],[0,.9,0]],['cylinder',[.75,.29],[0,2.1,0],.6]]})),
 {...ball('croquet',alley.x,alley.ball,.95,.95),y:alley.top},
 // Small pumpkins that got away from the patch.
 ...[[71,63],[57,50],[60.5,66]].map(([x,z],i)=>ball('pumpkin',x,z,[1.15,1.3,1][i],.3,i)),
 // Flags lean over and spring back.
 ...[-1,1].flatMap(s=>[-20,-7,7,20].map(v=>flag(bog.x+s*(bog.w+4),bog.z+v,s>0?1:0))),
 ...[[-7,-41],[7,-45],[canyon(-46)-5.5,-45],[canyon(-46)+5.5,-45],[-65.5,-36],[-54.5,-36],[42.4,43],[60,43]].map(([x,z],i)=>flag(x,z,i%2))
]
