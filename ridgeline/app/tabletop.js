import {heightField} from './height.js'
import {createCovers,createTops,plank} from './covers.js'
import {kitchenSolids} from './kitchensolids.js'
import {offroadHeight,offroadGrip,offroadCovers,offroadPlaces,offroadRegion,south,north} from './offroad.js'
import {noseOf,tailOf} from './tuning.js'
import {byCourse} from './stages.js'
import {rampTop,rampRoof,onRamp,rampPlaces,RAMP,ROOM_FLOOR} from './megaramp.js'
import {roomTop,roomRoof,roomIsOpen,hidden,inLarder,ROOM} from './roomsolid.js'
import {parts,partTop,partRoof,partFlow} from './roomparts.js'
import {inFlour,table,onTable,tableHeight,tableCovers,tableSlabs,tableGrip,dinnerPlaces,dinnerRegion} from './pizzeria.js'

// All measurements are in the same game units as the original 40 x 33 board.
export const tableWidth=120,tableDepth=99-north,tableCenter=(99+north)/2
export const tablePlaces=[
 ['Pit Lane',0,1,'Tabletop'],['Paper Peaks',-11,-10,'Papier-mâché'],
 ['Tin Can Crossing',0,-11,'Stick bridge'],['The Library',11,-11,'Book steps'],
 ['Pencil Flats',-10,7,'Rollers'],['Soda Slalom',12,7,'Tin cans'],
 ['Pantry Pass',0,-37,'High bridge'],['Flour Alps',-39,-27,'Baking slopes'],
 ['Dish Stack',40,-27,'Porcelain steps'],['Chopsticks',-39,6,'Log crawl'],
 ['Citrus Grove',39,5,'Fruit slalom'],['The Mixer',-45,29,'Banked turn'],
 ['Kitchen Cup',0,44,'Rhythm jumps'],['Toast Bend',38,31,'Banked turn'],
 ['Pit Paddock',0,32,'RC service'],['Whisk Alley',-50,53,'Slalom'],
 ['Batter Bend',-42,81,'Drift turn'],['Waffle Run',-15,84,'Triple'],
 ['Cocoa Curve',26,74,'Hairpin'],['Sugar Rush',-4,64,'Double'],['Caramel Hook',-32,54,'Reverse bank'],...offroadPlaces,...dinnerPlaces,...rampPlaces
]
// Round the counter: name, x, z, what it is, and how high it lies.
// Behind the red door.
export const larderPlace=['The Pantry',299,-125,'Larder Run',-28]
export const roomPlaces=[
 ['Countertop Cruise',-128.6,40,'Window worktop',0],['Stove Street',60,-184,'Along the stove',0],['Bakery Row',237,40,'Cake and cards',0],
 ['The High Line',225,-20,'Track under the ceiling',62],['Helter-Skelter',-108,150,'Slide to the floor',-15],['Noodle Canyon',-85,-66,'Offroad trial',-24],
 ['Kitchen floor',20,140,'Down below',-28]
]
// What stands down there: name, x, z, what it is, how high, and how far round it the name holds.
const floorPlaces=[['The Crumb Bowl',185.2,111.8,'Football for cars',-28,34],['Scrub-a-Dub',-85,102,'Car wash',-28,20],['The Rumpled Runner',-62,-5,'A rug with waves',-28,26],
 ['Parcel Post',-36,184,'Kitchen job',-28,16],['The Grater Escape',172,-62.5,'Kitchen job',-28,26],['Cookie Crane',219.6,-118,'For the magnet',-28,22],['Toadstool Patch',139,-16,'Three at a time',-28,14],
 ['Skittle Alley',84,105,'Ten pins',-28,16],['Domino Run',-10,138,'Tip the first one',-28,26]]
// The dinner table stands flush against the counter, so nothing ends where they meet.
export const offTable=(x,z,pad=0)=>(Math.abs(x)>tableWidth/2-pad||Math.abs(z-tableCenter)>tableDepth/2-pad)&&!onTable(max(x,x>0?table.x0+.001:x),z,pad)
// The same with the mega ramp and the worktops round the room, for a vehicle at height y: only a real fall counts.
// `pad` over 1 asks for a good place to come back to.
// Since the whole room is solid ground, a vehicle is only lost outside of its walls or under its floor.
export const offKitchen=(x,z,y,pad=0)=>roomIsOpen()?(!(x>ROOM.x0+pad&&x<ROOM.x1-pad&&z>ROOM.z0+pad&&z<ROOM.z1-pad)||y<ROOM.floor-2)&&!hidden(x,z,y)&&!hidden(x+(x<50?-1:1)*(pad+.3),z,y):offTable(x,z,pad)&&!(RAMP&&pad<=1&&y>-4)&&!onRamp(x,z,y,pad>1)
const {min,max,abs,sin,cos,hypot,PI}=Math
export function tableRegion(x,z,y=0){
 if(inLarder(x,z))return larderPlace
 if(y<-20)return roomPlaces.slice(5).find(p=>hypot(p[1]-x,p[2]-z)<26)??floorPlaces.find(p=>hypot(p[1]-x,p[2]-z)<p[5])??roomPlaces[6]
 if(offTable(x,z)&&!onRamp(x,z,y)){
   if(y>50)return roomPlaces[3]
   const far=p=>hypot(p[1]-x,p[2]-z),near=roomPlaces.filter(p=>abs(p[4]-y)<12).reduce((a,b)=>!a||far(b)<far(a)?b:a,null)
   // In the air over the floor, far from anything that high.
   return near&&(y>-3||far(near)<110)?near:roomPlaces[6]
 }
 if(offTable(x,z)&&onRamp(x,z))return rampPlaces[z>149&&x<200?1:0]
 if(x>table.x0)return dinnerRegion(x,z)
 if(z<south)return offroadRegion(x,z)
 if(z< -33&&z> -41&&abs(x)<27)return tablePlaces[6]
 if(x>24&&z< -6)return tablePlaces[8]
 if(x< -23&&z< -3)return tablePlaces[7]
 if(z>14&&z<49&&abs(x)<48){
   if(abs(x)>29)return tablePlaces[x<0?11:13]
   if(abs(z-32)>6)return tablePlaces[12]
   return tablePlaces[14]
 }
 const distance=p=>hypot(p[1]-x,p[2]-z)
 return tablePlaces.reduce((a,b)=>distance(a)<distance(b)?a:b)
}
// Homemade jumps of cut-up cartons, in line on the open worktop before the hob:
// first a table, then two folds. [distance along x from the start, height]
export const jumps=[{x:14,z:-69,w:5.4,line:[[0,0],[4.6,1.5],[7.6,1.5],[12.2,0]]},{x:31.4,z:-69,w:5.4,line:[[0,0],[3,.95],[3.7,.95],[6.4,.12],[7,.12],[9.7,.95],[10.4,.95],[13.4,0]]}]
export function jumpHeight(x,z){
 for(const o of jumps){
   const u=x-o.x
   if(abs(z-o.z)>o.w/2||u<0||u>o.line.at(-1)[0])continue
   const i=o.line.findIndex(p=>p[0]>=u),[b,q]=o.line[max(1,i)],[a,p]=o.line[max(1,i)-1]
   return p+(q-p)*(u-a)/(b-a)
 }
 return 0
}
// Paper windmills on skewers, each in a wine cork: [x, z]
export const windmills=[[12,-73.6],[29,-73.6],[-21,-112],[52,-112],[-56,-58],[56,-44],[-20,-31],[17,-11],[56,2],[-19,9],[24,29],[-57,32],[-19,51],[40,62],[-56,72]]
// Bubble wrap out of the parcels, to drive over: middle, size and turn.
export const bubbleSheets=[{x:.6,z:6.5,w:8,d:5.6,a:.06},{x:50.4,z:14,w:7,d:5.6,a:-.32}]
// Cereal spilled beside its boxes: [x, z, radius, pieces].
export const spills=[[-14,-24,2.7,120],[-13,-43.8,2.6,110]]
// Where wheels turn up flour: the hills, but not their bare corner, and the heap on the table.
export const flourAt=(x,z)=>x> -54.7&&x< -23.3&&z> -46.7&&z< -3.3||inFlour(x,z)
// A flour scoop left in the hills: its nose and the end of its handle.
export const scoop={nose:[-47,-11.6],end:[-55.4,-5.2]}
// The toaster between the flour and the potatoes. Its long side runs along z.
export const toaster={x:-40.2,z:-50.2,turn:.2}
const clamp=x=>max(0,min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const peak=(x,z,w,d)=>Math.exp(-((x/w)**2+(z/d)**2))
export function paperHeight(x,z){
 const u=x+11,v=z+10
 const edge=smooth(min(7-abs(u),8-abs(v))*.65)
 const seam=abs(sin(x*1.08+sin(z*1.6)))*.16+abs(sin(z*2.72+x*1.3))*.09
 return edge*(.18+seam+3.5*peak(u+2,v-1,3.2,3.8)+4.1*peak(u-2,v+3,2.7,3)+
  1.2*peak(u-3,v-3,2.3,2.5)+.36*sin(1.7*x+.7*z)*sin(.85*z)+.07*sin(x*6)*cos(z*5))
}
export const books=Array.from({length:9},(_,i)=>[10+sin(i*.77)*.64,-10+i*.09,8.7-i*.36,16-i*1.61,.235*(i+1)])
export const cans=[[-2.66,-8.6],[2.66,-8.6],[-2.66,-13.4],[2.66,-13.4],[16.5,8.5],[11,6],[16,2],[-17,3]]
export const rollers=Array.from({length:9},(_,i)=>[-15+i*1.27,.12+(i%3)*.026])
export const deck=z=>max(0,min(3.22,(-z-3)*.575,(z+19)*.575))
// The stick bridge and the high road carry traffic on top and let it through
// below. Cans and cartons hold them up, and stay solid.
const bridgeTop=(x,z)=>abs(x)<1.91&&z< -3&&z> -19?deck(z)+.024*cos(z*PI*5):-Infinity
const roadTop=(x,z)=>abs(x)<=26&&abs(z+37)<=3.2?highRoad(x):-Infinity
export const cartons=[-10,-4,4,10].map(x=>[x,-37,4,5.9,6.34])
export const kitchenCovers=createCovers([
 {x:0,z:-11,reach:8.3,top:bridgeTop,low:(x,z)=>deck(z)-(abs(z+11)<2.75?.33:.24)},
 {x:0,z:-37,reach:26.2,top:roadTop,low:x=>highRoad(x)-.28},...offroadCovers,...tableCovers])
// The same decks as rigid slabs, for objects that roll underneath.
export const kitchenSlabs=[
 plank({x:0,z:-11,w:3.82,d:4.8,from:3.22,thick:.3}),
 ...[-1,1].map(s=>plank({x:0,z:-11+s*5.2,w:3.82,d:5.6,from:s<0?0:3.22,to:s<0?3.22:0,thick:.2})),
 plank({x:0,z:-37,w:25.6,d:6.4,from:6.6,thick:.27}),
 ...[-1,1].map(s=>plank({x:s*19.4,z:-37,w:6.4,d:13.2,from:s<0?0:6.6,to:s<0?6.6:0,thick:.24,a:PI/2}))
].map(o=>o.box).concat(tableSlabs)
const tops=createTops(kitchenSolids)
// Not `standing`: without the things on it, for whoever puts them there.
export function surface(paper,patches=terrainPatches(),live=false,standing=true){
 const counterTop=byCourse[1].over(counter(paper,patches,live,standing))
 return standing?withRamp(counterTop):counterTop
}
// The mega ramp beside and above it. Off the counter the next thing down is the floor of the room.
const UNDER=-3.2
function withRamp(below){
 const h=(x,z,y,head,wheels)=>parts.length?max(still(x,z,y,head,wheels),partTop(x,z,y,head)):still(x,z,y,head,wheels)
 const still=(x,z,y,head,wheels)=>{
   const ramp=rampTop(x,z,y,head),off=offTable(x,z),deep=y<UNDER&&y>-Infinity
   // The room round it (roomsolid.js), and what is under the table for who drives down there. -Infinity asks for the bare worktop.
   if(off||deep){const room=roomTop(x,z,y,head,wheels);if(room>-Infinity)return off&&!deep&&ramp===-Infinity&&!offTable(x,z,-.05)?max(room,below(x,z,y,head)):max(ramp,room)}
   // Where the worktop itself rolls down, it does so from its very edge.
   const top=max(ramp,RAMP&&off&&(ramp>-Infinity||offTable(x,z,-.05))?ROOM_FLOOR:below(x,z,y,head))
   // Crumbtown Express begins and ends on the dinner table, on cloth and boards of its own. The Victory Hop's towel lies on it too.
   return x>116&&x<table.x1&&z>12&&z<62||x>42&&x<124&&z>-45.5&&z<-27?max(top,roomTop(x,z,y,head,wheels)):top
 }
 h.grip=(x,z)=>offTable(x,z)?1:below.grip(x,z)
 h.roof=(x,z,y,head)=>min(y<UNDER&&y>-Infinity&&!offTable(x,z)?-1.4:below.roof(x,z,y,head),rampRoof(x,z,y,head),roomRoof(x,z,y,head),partRoof(x,z,y,head))
 h.flow=(x,z,y)=>partFlow(x,z,y)??below.flow?.(x,z,y)
 return h
}
function counter(paper,patches,live,standing){
 const outside=outerSurface(patches,live)
 const bare=(x,z,y,head)=>{
  if(x>table.x0)return max(tableHeight(x,z),kitchenCovers.top(x,z,y,head))
  if(z<south)return max(offroadHeight(x,z,y,head),jumpHeight(x,z)||-Infinity)   // the sink goes below 0
  if(abs(x)>20||z< -22||z>11)return max(outside(x,z),kitchenCovers.top(x,z,y,head))
  let h=x< -4&&x> -18&&z< -2&&z> -18?max(0,paper(x,z)):0
  if(abs(x)<1.91&&z< -3&&z> -19)h=max(h,kitchenCovers.top(x,z,y,head))
  if(!live&&x>4&&z<0)for(const [u,v,w,d,y] of books)if(abs(x-u)<w/2&&abs(z-v)<d/2)h=y
  if(!live&&x< -3&&abs(z-6)<3.1)for(const [u,r] of rollers)if(abs(x-u)<r)h=r+Math.sqrt(r*r-(x-u)**2)
  if(!live)for(const [u,v] of looseCans)if(abs(x-u)<1.04&&abs(z-v)<1.04&&hypot(x-u,z-v)<1.04)h=3.15
  return h
 }
 // What stands on the counter can be landed on, in the shape it is drawn in.
 const height=standing?(x,z,y,head)=>tops(x,z,bare(x,z,y,head),y):bare
 height.grip=kitchenGrip;height.roof=kitchenCovers.roof
 return height
}
// Same triangle interpolation as the desert, scaled to a 10 cm paper grid.
export function heightFieldGrid(positions){
 const sample=heightField(positions,140,160,0,0)
 return (x,z)=>sample((x+18)*3,(z+18)*3)
}

// Sample the same triangles for the flour drifts, raised raceway and towel
// that are sent to the renderer. Flat border vertices blend into the counter.
function terrainGrid(x,z,w,d,step,fn){
 const cols=Math.round(w/step),rows=Math.round(d/step)
 const data=new Float32Array((cols+1)*(rows+1)*3)
 let k=0
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i*w/cols-w/2,v=j*d/rows-d/2
   data[k++]=x+u;data[k++]=max(0,fn(u,v));data[k++]=z+v
 }
 const sample=heightField(data,cols,rows,0,0)
 return {x,z,w,d,cols,rows,data,at:(u,v)=>sample((u+w/2)*.3*cols/w,(v+d/2)*.3*rows/d)}
}
// One continuous path for the printed raceway, height mesh, grip and map.
// Positive offset is to the driver's right. Positive banking raises that edge.
export const cupBounds={x:-4,z:52,w:112,d:80}
export const cupStart={x:-12,z:44,a:-PI/2}
export const cupStarts=[["Kitchen Cup start",cupStart],["Waffle Run triple",{x:-27,z:84,a:-PI/2}],["Sugar Rush double",{x:7,z:64,a:PI/2}]]
// Rhythm sections: a ramp to a lip, a level top, a long way down, and again (d: metres along, n of them). [lip in degrees, height, top, slope, rest, radius of the foot]
const cupHops=(d,n,[lip,high,top,slope,rest,foot])=>{const t=Math.tan(lip*PI/180),f=foot*t,ramp=f+(high-f*t/2)/t,beat=ramp+top+slope+rest,e=.18,g=x=>(x<e?x*x/(2*e):x>1-e?1-e-(1-x)**2/(2*e):x-e/2)/(1-e);if(d<=0||d>=n*beat)return 0;d%=beat
 return d<f?d*d/2/foot:d<ramp?f*t/2+(d-f)*t:d<ramp+top?high:d<ramp+top+slope?high*(1-g((d-ramp-top)/slope)):0}
export const cupPath=[]
const cupBins=new Map()
function section(length,point){
 const n=Math.ceil(length/.4)
 for(let i=0;i<n;i++){
   const [x,z,bank,jump=0]=point(i/n)
   cupPath.push({x,z,bank,jump})
 }
}
function bend(x,z,r,angle,turn,height){
 section(r*abs(turn),t=>{
   const a=angle+turn*t
   return [x+r*cos(a),z+r*sin(a),-Math.sign(turn)*height]
 })
}
const eastBank=u=>smooth((u-26)/6)*2.25
section(52,t=>{
 const x=-23+52*t
 const bank=eastBank(x)-2.1*smooth((-x-16)/7)
 return [x,44,bank,cupHops(x+8,2,[9,1,2,7.4,.4,9])]
})
// Match the original Toast Bend camber through the straight transitions.
section(12*PI,t=>{
 const a=PI/2-PI*t,x=29+12*cos(a)
 return [x,32+12*sin(a),eastBank(x)]
})
section(63,t=>{
 const x=29-63*t
 return [x,20,eastBank(x)+2.25*smooth((-x-27)/7),cupHops(24-x,2,[6,.7,3.6,11,.5,14])]
})
bend(-34,32,12,-PI/2,-PI/2,2.25)
section(40,t=>{
 const wave=sin(PI*t)**2
 return [-46-4*wave,32+40*t,2.25*cos(2*PI*t)]
})
bend(-34,72,12,PI,-PI/2,2.25)
section(50,t=>{
 const x=-34+50*t
 const rollers=cupHops(x+27,2,[9,1,2,7.4,.4,9])
 return [x,84,2.25*smooth((-x-27)/7)+2.45*smooth((x-8)/8),rollers]
})
bend(16,74,10,PI/2,-PI,2.45)
section(39,t=>{
 const x=16-39*t
 return [x,64,2.45*smooth((x-8)/8)-2.1*smooth((-x-16)/7),cupHops(8.5-x,2,[8,.6,1.2,5.6,.3,7])]
})
bend(-23,54,10,PI/2,PI,2.1)
let distance=0
for(const [i,p] of cupPath.entries()){
 const q=cupPath[(i+1)%cupPath.length],dx=q.x-p.x,dz=q.z-p.z
 const length=hypot(dx,dz)
 Object.assign(p,{i,dx:dx/length,dz:dz/length,length,distance})
 distance+=length
 for(let a=Math.floor((p.x-7)/4);a<=Math.floor((p.x+7)/4);a++)
 for(let b=Math.floor((p.z-7)/4);b<=Math.floor((p.z+7)/4);b++){
   const key=a*128+b
   if(!cupBins.has(key))cupBins.set(key,[])
   cupBins.get(key).push(p)
 }
}
export const cupLength=distance
// Precompute the nearest lane sample. The tire hot path reads the terrain
// grid directly and only queries this index for the surface material.
function nearest(x,z){
 const bin=cupBins.get(Math.floor(x/4)*128+Math.floor(z/4))
 let best=Infinity,hit=null
 if(bin)for(const p of bin){
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<best){best=d;hit=p}
 }
 return hit
}
export function raceLine(x,z){
 const p=nearest(x,z)
 if(!p)return Infinity
 return (z-p.z)*p.dx-(x-p.x)*p.dz
}
function cupHeight(x,z){
 const p=nearest(x,z)
 if(!p)return 0
 const d=hypot(x-p.x,z-p.z)
 if(d>=6)return 0
 const offset=(z-p.z)*p.dx-(x-p.x)*p.dz
 const along=(x-p.x)*p.dx+(z-p.z)*p.dz
 const q=cupPath[(p.i+(along<0?-1:1)+cupPath.length)%cupPath.length]
 const f=clamp(abs(along)/(along<0?q.length:p.length))
 const slope=p.bank+(q.bank-p.bank)*f
 const bank=abs(slope)*smooth((Math.sign(slope)*offset+3)/7)
 return smooth((6-d)/2.5)*(.08+bank+p.jump+(q.jump-p.jump)*f)
}
export function terrainPatches(){
 return [
 terrainGrid(-39,-25,32,44,.2,(u,v)=>{
   const edge=smooth(min(16-abs(u),22-abs(v))*.4)
   const ridge=5.7*peak(u+6,v-7,6.6,8)+6.6*peak(u-5,v+6,6.9,8.2)
    +4.6*peak(u+7,v+14,5.6,6)+3.4*peak(u-8,v-12,4.5,6)
   const folds=.36*sin(u*1.1+v*.54)*sin(v*.72)+.15*cos(v*2.1+sin(u))
   const rampClearance=smooth((13-u+min(3,max(-5,v+5)))*.33)
   return edge*rampClearance*(.33+ridge+folds+.056*cos(4*u)*sin(3*v))
 }),
 terrainGrid(cupBounds.x,cupBounds.z,cupBounds.w,cupBounds.d,.25,(u,v)=>cupHeight(u+cupBounds.x,v+cupBounds.z)),
 terrainGrid(49,-23,12,36,.15,(u,v)=>{
   const edge=smooth(min(6-abs(u),18-abs(v))*.6)
   const k=smooth((v+10)/3);return edge*(k*(.29+.22*sin(v*1.16+.4*cos(u))+.043*cos(v*2.32+.44*cos(u))+.018*cos(6*u)*sin(6*v))+(1-k)*(.035+.012*sin(v*1.1+.3*u)))
 })]
}
export const highRoad=x=>max(0,min(6.6,(26-abs(x))*.5))
export const dishes=Array.from({length:16},(_,i)=>[32+.85*sin(i*.52),-23,9.2-i*.31,34-i*1.95,.235*(i+1)])
export const pins=Array.from({length:12},(_,i)=>[-52+i*2.26,5+.8*sin(i),.102+(i%4)*.009])
export const fruit=[[26,-1],[31,6],[36,-3],[40,4],[44,-1],[48,8],[52,1],[54,-7],[-56.5,40],[-25,-5]]
export const bowls=[[-47,-50.6,4.5,4.8],[-30,-48,3.8,4],[-54,19,4.5,4.8],[53,-49,4.5,4.8],[53,27,4,4.2]]
export const jars=[[-20,-27],[-15,-29],[-10.4,-27],[10.8,-28],[16,-29],[21,-27],[-25,13],[25,13],[-21,54],[25,51],[-38,44],[-39,65],[-48,89],[18,74],[36,63],[36,77],[10,54]]
export const towers=[[-19,-47,0],[-8,-48,1],[4,-47,2],[16,-48,0],[-5,-29,2],[5,-29,1],[-12,94,0],[3,94,2],[18,94,1],[44,54,0],[44,86,2]]
export const cookies=[[-30,74,3],[-2,74,4],[12,74,2],[-29,94,5],[-42,51,3],[33,52,4],[34,87,4],[-53.3,76.3,2]]
export const waffles=[[-18,74],[46,69]]
export const arches=[[-28,84,6.6],[28,58,4.7]]
const looseCans=cans.slice(4)
const looseFruit=fruit.map(([x,z])=>[x,z,1.65,3.24])
// Small spatial bins keep tire probes independent of total course size.
function outerSurface(patches,live){
 const bins=new Map()
 const key=(i,j)=>i*64+j
 function zone(x,z,w,d,fn){
   for(let i=Math.floor((x-w/2)/6);i<=Math.floor((x+w/2)/6);i++)
   for(let j=Math.floor((z-d/2)/6);j<=Math.floor((z+d/2)/6);j++){
     const id=key(i,j)
     if(!bins.has(id))bins.set(id,[])
     bins.get(id).push((X,Z)=>abs(X-x)<=w/2&&abs(Z-z)<=d/2?fn(X-x,Z-z):0)
   }
 }
 for(const g of patches)zone(g.x,g.z,g.w,g.d,g.at)
 for(const x of [38.5,41.5])zone(x,-27,.22,29,()=>.19)
 for(const [x,z,w,d,y] of dishes)zone(x,z,w,d,()=>y)
 for(const [x,z,r] of pins)zone(x,z,2*r,9.6,u=>r+Math.sqrt(max(0,r*r-u*u)))
 if(!live)for(const [x,z,r,h] of looseFruit)zone(x,z,r*2,r*2,(u,v)=>u*u+v*v<=r*r?h:0)
 return (x,z)=>{
   const entries=bins.get(key(Math.floor(x/6),Math.floor(z/6)))
   let h=0
   if(entries)for(const sample of entries)h=max(h,sample(x,z))
   return h
 }
}

// Holds a vehicle out of what stands on the counter, for whoever has no solidField()
// of its own: the planner of the computer drivers and the tests. Not `live`: oranges
// and cans are where they started.
const nearby=new Map()
for(const o of [...looseFruit.map(([x,z,r,h])=>({x,z,r,y0:-1,y1:h})),...looseCans.map(([x,z])=>({x,z,r:1,y0:-1,y1:3.15})),...kitchenSolids])
 for(let i=Math.floor((o.x-o.r-2)/4);i<=Math.floor((o.x+o.r+2)/4);i++)for(let j=Math.floor((o.z-o.r-2)/4);j<=Math.floor((o.z+o.r+2)/4);j++){const k=(i+64)*256+j+64;nearby.has(k)?nearby.get(k).push(o):nearby.set(k,[o])}
export function bumpProps(rig,live=false){
 // What stands up here does not reach down into the cupboards.
 if(live||rig.p.y<-6)return
 const {p,v,model,yaw}=rig,c=cos(yaw),s=sin(yaw)
 const width=(model.track+model.width)/2
 for(const {x,z,r,y0,y1:h} of nearby.get((Math.floor(p.x/4)+64)*256+Math.floor(p.z/4)+64)??[]){
   if(p.y>h+.12||p.y+1<y0||abs(p.x-x)>r+2||abs(p.z-z)>r+2)continue
   const dx=(p.x-x)*c-(p.z-z)*s,dz=(p.x-x)*s+(p.z-z)*c
   const u=dx-max(-width,min(width,dx)),w=dz-max(-tailOf(model),min(noseOf(model),dz))
   const d=hypot(u,w)
   if(d>=r||d<1e-6)continue
   const nx=(u*c+w*s)/d,nz=(w*c-u*s)/d
   p.x+=nx*(r-d);p.z+=nz*(r-d)
   const approach=min(0,v.x*nx+v.z*nz)
   v.x-=nx*approach;v.z-=nz*approach
 }
}

// Grip multipliers for the RC tires. Keep the exposed worktop neutral.
export function kitchenGrip(x,z){
 if(x>table.x0)return tableGrip(x,z)
 if(z<south)return offroadGrip(x,z)
 if(z< -3&&z> -47&&x> -55&&x< -23&&!(z< -33&&z> -41&&x> -26))return .9
 if(z< -6&&z> -40&&Math.abs(x-32)<4.6)return .84
 if(z< -5&&z> -41&&Math.abs(x-49)<6)return 1.12
 if(Math.abs(raceLine(x,z))<4.8)return 1.06
 if(Math.abs(x)<1.91&&z< -3&&z> -19)return 1.05
 return 1
}

// A pyramid of sugar cubes where the stick bridge comes down, to crash through:
// [x, z, height above the worktop, turn]. No two lie quite straight.
export const SUGAR=.82
export const sugar=Array.from({length:7},(_,row)=>Array.from({length:7-row},(_,i)=>[-.6+(i-(6-row)/2)*(SUGAR+.03),-24.7+.03*sin(i*5+row*3),row*SUGAR,.05*sin(i*3.1+row*2.3)])).flat()
// A run of toy dominoes beside the paddock strip: [x, z, height, turn]. Each is a
// little taller than the last, so a tap on the first brings down the biggest.
export const dominoes=[]
for(let i=0,x=2.6,h=1.4;i<20;i++){
 const z=36.3+.55*sin(i*.5),slope=.55*.5*cos(i*.5)/(h*.46)
 dominoes.push([x,z,h,PI/2-Math.atan2(slope,1)])
 x+=h*.46;h*=1.045
}
