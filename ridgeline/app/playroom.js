// Playroom Speedway. A bedroom floor at die-cast scale with an oversized
// orange stunt track. No renderer imports: the browser physics, the room
// server and the tests all read the same layout.
import {createCovers,plank,HEAD} from './covers.js'
import {byCourse} from './stages.js'
import {castleHeight} from './standing.js'
import {hall,doorway,gameHeight,gameColor,gameSurface,inRoad,places as gamePlaces,landmarks} from './gamesroom.js'
import {thingCovers,thingSlabs,thingPosts,lift,fort,garage,piano} from './playthings.js'
const {abs,min,max,sin,cos,hypot,PI,floor,ceil,atan2,sqrt,sign,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const roomWidth=276,roomDepth=252,wallHeight=70
// Drivable width, side rail, deck thickness, mattress height.
export const lane=5.2,rail=.2,deck=.16,bedTop=14
// A deck more than this far above the chassis is a bridge to pass under.
export const TOL=2
// Two rooms: this one and the games room (gamesroom.js), joined by a doorway through
// both walls.
export const inGames=x=>x>(doorway.x0+doorway.x1)/2
export const offRoom=(x,z,pad=0)=>abs(z)>roomDepth/2-pad||x<pad-roomWidth/2||x>hall.x1-pad||
 x>doorway.x0-pad&&x<doorway.x1+pad&&(z<doorway.z0+pad||z>doorway.z1-pad)
// The middle of both rooms and half of how far they reach, for the drawn map.
export const playMiddle=(hall.x1-roomWidth/2)/2,playReach=(hall.x1+roomWidth/2)/2
export const playPlaces=[
 ['Whoop Alley',-122,49,'Seven rollers'],['Twin Peaks',-52,112,'Double'],['Triple Threat',61,112,'Triple'],
 ['Vortex',105,50,'Spiral climb'],['Sky Dive',118,6,'High plunge'],['Big Air',40,-108,'Super double'],
 ['Snake Run',-39,-91,'Banked esses'],['Pit Plaza',2,4,'City rug'],['Mega Drop',0,-50,'Bed launch'],['The Loop',32,-47,'Full loop'],
 ['Wall Ride',62,-32,'Banked hairpin'],['Gap Jump',28,-20.6,'Launch ramp'],['Block City',36,17,'Play mat'],
 ['Chicane',-17,5,'S-bends'],['Turbo Straight',-42,33,'Booster'],['Sky Helix',-59,-21.5,'Two-turn climb'],
 ['Blanket Mountain',-33,-27,'Crawler climb'],['Bed Top',-45,-52,'Start gate'],['Toy Chest',-63,52,'Corner'],
 ['Desk Cave',55,56,'Under the desk'],['Skate Park',-38,57,'Board and ramp'],['Bean Bag Hill',-44,6,'Soft climb'],
 ['Pit Tent',-92,31,'Drive through'],['Garage',83,96,'Ramp to the roof'],['Marble Run',18,80,'Always rolling'],['Floor Piano',74.5,-52.2,'Play with your wheels'],
 ...landmarks,...gamePlaces
]
export function playRegion(x,z){
 return playPlaces.reduce((a,b)=>hypot(a[1]-x,a[2]-z)<hypot(b[1]-x,b[2]-z)?a:b)
}
// The loop is a rail, not a height field: stunts.js carries a car around it.
export const loop={x:32,z:-50,shift:5.4,radius:5.5,y:deck}
export const dropStart={x:-52,z:-50,a:-PI/2}

// ---- Track -------------------------------------------------------------
const SPACING=.5
// The drop follows the flight of a car leaving the bed at 18 m/s, so
// anything slower stays on the deck. A wide flare then meets the floor.
const dropLength=25.5+22*sin(.6283)
const dropTable=(()=>{
 const n=400,table=new Float32Array(n+1)
 for(let i=1;i<=n;i++){
   const s=(i-.5)/n*dropLength
   const slope=s<24?.03028*s:s<25.5?.7267:Math.tan(Math.asin(max(0,sin(.6283)-(s-25.5)/22)))
   table[i]=table[i-1]+slope
 }
 return table.map(v=>v/table[n])
})()
const dropProfile=t=>{
 const u=clamp(t)*400,i=min(399,floor(u))
 return dropTable[i]+(dropTable[i+1]-dropTable[i])*(u-i)
}
function plan(){
 const pieces=[],marks={},jumps=[]
 let x,z,dir,y,cur,lean=0
 // Named spots for gates, signs and boosters.
 const mark=name=>marks[name]={x,z,y,dx:cos(dir),dz:sin(dir)}
 const put=(bank=0,lift=0,boost=false,half=lane/2)=>cur.push({x,z,y:y+lift,bank,boost,half})
 function begin(X,Z,D,Y){x=X;z=Z;dir=D;y=Y;cur=[];pieces.push(cur);put()}
 // turn>0 steers right. A banked turn eases its tilt in and out and lifts
 // the centre line so the inside rail stays at the entry height.
 // `bank` is a lasting cross slope eased in along this run (right side up).
 function run(length,{turn=0,dy=0,tilt=0,bank=lean,profile=smooth,bump=0,boost=false,flare=0,flareEnd=0}={}){
   const n=ceil(length/SPACING),step=length/n,d0=dir,y0=y,b0=lean
   for(let i=1;i<=n;i++){
     const t=i/n
     dir=d0+turn*(t-.5/n);x+=step*cos(dir);z+=step*sin(dir);dir=d0+turn*t
     y=y0+dy*profile(t)
     const b=tilt*smooth(min(t,1-t)*5)
     lean=b0+(bank-b0)*smooth(t)
     put(lean-sign(turn)*b,(abs(lean)+b)*lane/2+bump*sin(PI*t)**2,boost,lane/2+flare+(flareEnd-flare)*smooth(t))
   }
 }
 const toX=target=>run(abs(target-x))
 const toZ=target=>run(abs(target-z))
 const east=0,west=PI
 // Loop exit, banked hairpin and the launch ramp. Banks ease in on the
 // straights: a quick change of cross slope would act as a kicker.
 begin(loop.x-4,loop.z+loop.shift,east,deck)
 toX(44);mark('hairpin');run(12,{bank:-.7})
 run(PI*12,{turn:PI})
 run(12,{bank:0})
 run(6);mark('launch')
 run(6,{dy:1,profile:t=>t*t})
 // Landing ramp, chicane, turbo straight, helix, bed and the drop.
 // The landing pad starts wide and funnels back to one lane.
 begin(25,-20.6,west,deck+1.2)
 cur[0].half=lane/2+2.6
 run(14,{dy:-1.2,profile:t=>1-(1-t)**2,flare:2.6,flareEnd:1.8})
 run(8,{flare:1.8})
 toX(3);run(8,{bank:.18})
 run(PI/2*10,{turn:-PI/2})
 run(8,{bank:0})
 mark('chicane')
 run(.5*9,{turn:.5});run(4.5,{turn:-.5});mark('apex');run(4.5,{turn:-.5});run(.5*9,{turn:.5})
 toZ(15);mark('city');run(8,{bank:-.18})
 run(PI/2*10,{turn:PI/2})
 run(8,{bank:0})
 toX(-34);mark('turbo');run(3,{boost:true});toX(-50);run(8,{bank:-.18})
 run(PI/2*10,{turn:PI/2})
 run(8,{bank:0})
 // The outer circuit runs clockwise around the original play set. Two
 // parallel lanes at the west end lead out and back to the Sky Helix.
 mark('hump')
 const bend=(radius,angle,tilt=.32)=>run(radius*abs(angle),{turn:angle,tilt})
 const left=-PI/2
 toZ(11);bend(12,left,.21)
 toX(-102);bend(20,left)
 // Fanned raceway sections give the driver room to choose a landing line.
 function rhythm(name,count,length,height){
   mark(name)
   run(10,{flareEnd:1.6})
   for(let i=0;i<count;i++){
     jumps.push({x:x+cos(dir)*length/2,z:z+sin(dir)*length/2,y:y+height,dx:cos(dir),dz:sin(dir),length,name,i})
     run(length,{bump:height,flare:1.6,flareEnd:1.6})
   }
   run(16,{flare:1.6})
 }
 toZ(24);rhythm('whoops',7,5,.22)
 toZ(90);bend(22,left,.45)
 toX(-91);mark('sprint');run(3,{boost:true})
 toX(-75);rhythm('double',2,14,.75)
 // A pair of opposing, banked S turns returns to the same tangent.
 toX(-14)
 for(const a of [-.7,.7,.7,-.7])bend(20,a,.16)
 toX(36);rhythm('triple',3,10,.54)
 toX(96);bend(22,left,.45)
 toZ(78);mark('climb');run(3,{boost:true})
 toZ(50);mark('vortex')
 run(2*PI*13,{turn:-2*PI,dy:10,profile:t=>t,tilt:.36})
 // Raised straight into a long, concave runout.
 toZ(33);mark('plunge')
 run(55,{dy:-10,profile:t=>(1-cos(PI*t))/2})
 toZ(-38);rhythm('rollers',4,6,.27)
 toZ(-86);bend(22,left,.45)
 toX(85);mark('north');run(3,{boost:true})
 toX(68);rhythm('bigAir',2,18,1.13)
 toX(-4);mark('switch')
 for(const a of [-.9,.9,.9,-.9])bend(22,a,.24)
 toX(-102);bend(20,left,.4)
 toZ(-25);bend(16,left,.24)
 toX(-84);bend(16,left,.24)
 mark('helix')
 run(4*PI*9,{turn:4*PI,dy:bedTop,profile:t=>t,tilt:.12})
 toZ(-42)
 run(PI/2*8,{turn:PI/2})
 toX(-48);mark('start');toX(-18);mark('drop')
 run(dropLength,{dy:-bedTop,profile:dropProfile})
 run(1.5);mark('boost');run(3,{boost:true});toX(loop.x+4)
 return {pieces,marks,jumps}
}
export const {pieces:track,marks,jumps}=plan()
const CELL=4
const cells=new Map()
const cellKey=(i,j)=>(i+64)*256+j+64
export const segments=[]
track.forEach((points,piece)=>{
 for(let i=0;i+1<points.length;i++){
   const a=points[i],b=points[i+1],len=hypot(b.x-a.x,b.z-a.z)
   segments.push({x:a.x,z:a.z,y:a.y,rise:b.y-a.y,bank:a.bank,roll:b.bank-a.bank,
     dx:(b.x-a.x)/len,dz:(b.z-a.z)/len,len,boost:a.boost,half:a.half,flare:b.half-a.half,piece,index:segments.length,
     last:i+2===points.length,first:i===0})
 }
})
for(const s of segments){
 const pad=s.half+rail+.6
 const x0=min(s.x,s.x+s.dx*s.len)-pad,x1=max(s.x,s.x+s.dx*s.len)+pad
 const z0=min(s.z,s.z+s.dz*s.len)-pad,z1=max(s.z,s.z+s.dz*s.len)+pad
 for(let i=floor(x0/CELL);i<=floor(x1/CELL);i++)for(let j=floor(z0/CELL);j<=floor(z1/CELL);j++){
   const k=cellKey(i,j)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(s)
 }
}
// The side rails stop low cars from both sides, so there are gates: short
// stretches of straight track without rails, with a small ramp up to the deck
// on either side. [x, z, half length] on the centre line.
export const WAY={ramp:1.6}
export const ways=[[40,-44.6,4],[-43.75,33],[-82,112],[-17.75,112,3.75],[118,84.5],[118,69.2],[118,-28.5],[91,-112],[2.25,-112,4.25],[-88,-112],[-122,-75],[-122,-42]].map(([x,z,half=4.5])=>{
 const s=segments.reduce((a,b)=>b.y<1&&hypot(b.x-x,b.z-z)<hypot(a.x-x,a.z-z)?b:a)
 return {x,z,half,dx:s.dx,dz:s.dz}
})
const alongWay=(g,x,z)=>abs((x-g.x)*g.dx+(z-g.z)*g.dz)
export const inWay=(x,z,pad=0)=>ways.some(g=>alongWay(g,x,z)<g.half+pad&&abs((z-g.z)*g.dx-(x-g.x)*g.dz)<lane/2+rail+WAY.ramp)
for(const s of segments)s.way=s.y<1&&inWay(s.x+s.dx*s.len/2,s.z+s.dz*s.len/2)
// Highest deck at or below y+TOL. With `head`, the room a vehicle needs above y,
// a deck that leaves that much is a bridge, however low. A steep one never is: it
// is the way up. The result is left in `hit` so the physics hot path allocates nothing.
export const hit={seg:null,lat:0,t:0,h:0}
const STEEP=.45,passes=(s,h,y,head)=>h-deck>y+head&&abs(s.rise)<STEEP*s.len
export function deckAt(x,z,y=Infinity,reach=rail,head=Infinity){
 const list=cells.get(cellKey(floor(x/CELL),floor(z/CELL)))
 hit.seg=null
 if(!list)return -Infinity
 let top=-Infinity
 const limit=y+TOL
 for(let k=0;k<list.length;k++){
   const s=list[k],ux=x-s.x,uz=z-s.z
   const t=(ux*s.dx+uz*s.dz)/s.len
   if(t< -.45||t>1.45)continue
   const lat=uz*s.dx-ux*s.dz
   const c=t<0?0:t>1?1:t,half=s.half+s.flare*c+reach
   if(lat>half||lat< -half)continue
   const h=s.y+s.rise*c+(s.bank+s.roll*c)*lat
   if(h<=limit&&h>top&&!passes(s,h,y,head)){top=h;hit.seg=s;hit.lat=lat;hit.t=c}
 }
 hit.h=top
 return top
}

// Underside of the lowest deck there is room below, or Infinity.
function deckRoof(x,z,y,head=HEAD){
 const list=cells.get(cellKey(floor(x/CELL),floor(z/CELL)));let low=Infinity
 if(list)for(const s of list){
   const ux=x-s.x,uz=z-s.z,t=(ux*s.dx+uz*s.dz)/s.len,lat=uz*s.dx-ux*s.dz
   if(t<0||t>1||abs(lat)>s.half+s.flare*t)continue
   const h=s.y+s.rise*t+(s.bank+s.roll*t)*lat
   // One far above is out of reach, one on the floor has nothing below it.
   if(h-deck<low&&h-deck>.3&&!(h-deck>y+TOL+1&&y>-Infinity)&&passes(s,h,y,head))low=h-deck
 }
 return low
}

// ---- Room, furniture and toys -------------------------------------------
export const rug={x:26,z:17,w:64,d:58}
export const bed={x:-46.5,z:-51.5,w:57,d:27,h:bedTop}
export const headboard={x:bed.x-bed.w/2-1.2,z:bed.z,w:2.4,d:bed.d+2,h:24}
export const chest={x:-65,z:55,w:19,d:19,h:12}
export const shelf={x:71,z:16,w:8,d:44,h:52}
export const desk={x:55,z:56.5,w:34,d:15,h:21}
export const beanBag={x:-44,z:6,r:9.5,h:6.5}
export const board={x:-38,z:57,length:28,width:7.6,h:2.3}
export const blanket={x:-33,z:-26,w:24,d:24}
export const pillow={x:-62,z:-59.5,w:15,d:9,h:2.6}
export const pond={x:13,z:29.5,r:5.5}
export function blanketHeight(u,v){
 const side=smooth((12-abs(u))/4.5),t=(v+12)/24
 const drape=bedTop*clamp(1.02-t*1.07)
 const folds=.42*sin(u*.8+v*.35)*sin(v*.52)+.2*cos(u*1.7+.6*sin(v))+.07*sin(u*4.1)*cos(v*3.3)
 return max(0,side*(drape+min(1,drape/2.2)*folds))
}
// Stacked storybooks: x, z, width, depth, top.
export const storybooks=Array.from({length:6},(_,i)=>[22+.6*sin(i*1.3),57.5,17-i*2.4,13-i*.9,1.15*(i+1)])
// Alphabet blocks are 2.4 cubes. [x, z, levels, colour index].
let seed=91
const rand=()=>(seed=seed*16807%2147483647)/2147483647
export const BLOCK=2.4
// `blocks` are fixed: houses and the gate towers that hold up bunting. `towers`
// are loose stacks and topple; they are not part of the ground.
export const blocks=[],towers=[]
function tower(x,z,levels,list=towers){list.push([x,z,levels,floor(rand()*6)])}
// Downtown towers, a row of houses and the fire station lot on the rug.
for(const [x,z,n] of [[33,-3],[36,-3,4],[39,-3,2],[43,-3.5,4],[46,-3,3],[49.5,-3,2],[33,2,2],[37,2.5,3],[44,2,5],[47,2,2],[49.5,2.5,3],[33,11,1],[49.5,11,2]])tower(x,z,n||3)
export const roof={half:1.55,long:2.9,high:1.5}
export const houses=[[33,23],[38,23],[43,23],[48,23],[33,36],[38.5,36],[44,36],[49,36]]
for(const [x,z] of houses)tower(x,z,1,blocks)
// The eaves stand out past the blocks, with room to pass below them: [x, z, radius, bottom, top].
export const eaves=houses.flatMap(([x,z])=>{
 const turned=blocks.find(b=>b[0]===x&&b[1]===z)[3]%2
 return [-1,1].flatMap(s=>Array.from({length:10},(_,i)=>[s*(roof.half-.15),(i-4.5)*.3]).map(([u,v])=>[x+(turned?v:u),z+(turned?u:v),.17,BLOCK-.1,BLOCK+.32]))
})
for(const [x,z,n] of [[13,-3,2],[15.4,-3,2],[17.8,-3,2],[20.2,-3,1],[13,-.6,1],[20.2,-.6,1],[23,-3,3]])tower(x,z,n)
// Gate posts either side of the deck at named spots.
export const gates=['chicane','apex','city','turbo','hump'].map(name=>{
 const m=marks[name],side=lane/2+rail+BLOCK/2+.35
 return [-1,1].map(k=>[m.x-m.dz*side*k,m.z+m.dx*side*k])
})
for(const pair of gates)for(const [x,z] of pair)tower(x,z,3,blocks)
// Parked die-cast cars: x, z, quarter turns, colour index. Loose, like the
// bricks, crayons, marbles and cones below. See props.js for their physics.
export const parked=[
 [36,18.6,0,0],[47,18.6,0,1],[29.6,3,1,2],[29.6,9,1,3],[10,-9.6,0,4],[20,-9.6,0,5],[44,-9.6,0,1],[55.6,6,1,2],[55.6,30,1,0],
 [12,43.6,0,3],[40,43.6,0,5],[61,-2,1,1],[62,44,0,2],[-8,40,1,4],[-3,46,0,3],[5,-33,0,5],[-2,-36,1,2],[30,-33,0,0],[26,-36,0,4],[-56,14,1,1],[-30,-6,0,3],
 [-29,10,0,5],[-52,22,1,0],[-20,60,0,1],[2,58,1,5],[-58,40,0,4],[10,-58,0,2],[30,-58,0,1]
]
// Building bricks left on the floor: x, z, width, depth, height.
export const bricks=[[-50,46],[-12,-33],[62,46],[10,52],[-28,-8]].flatMap(([cx,cz])=>Array.from({length:8},()=>{
 const [w,d]=[[1.6,.8],[.8,.8],[3.2,.8],[1.6,1.6],[.8,1.6]][floor(rand()*5)]
 return [cx+round(rand()*10-5)*.8,cz+round(rand()*8-4)*.8,w,d,rand()<.25?1:.5,floor(rand()*6)]
}))
// Toy grandstands along the jump straights, outside the wide landing rails.
for(const {x,z,dx,dz,i,name} of jumps){
 const side=name==='bigAir'||name==='triple'?1:-1
 const u=x-dz*side*8,v=z+dx*side*8
 towers.push([u,v,2+i%3,i%6])
 parked.push([u+dx*2.5,v+dz*2.5,dx?1:0,(i+2)%6])
}
for(const [x,z] of [[-106,80],[-92,94],[94,79],[94,-83],[-91,-82],[-100,-54],[105,50]]){
 for(let i=-2;i<=2;i++)towers.push([x+i*2.6,z,1+2*(2-abs(i)),i+2])
}
// Homemade jumps of folded cartons, as in the Kitchen: where they start, width
// and outline [along, height]. They run along z. See papercraft.js.
export const cartonJumps=[
 {x:99.5,z:-52,w:5.4,turn:-PI/2,line:[[0,0],[4.6,1.5],[7.6,1.5],[12.2,0]]},
 {x:99.5,z:-31,w:5.4,turn:-PI/2,line:[[0,0],[3,.95],[3.7,.95],[6.4,.12],[7,.12],[9.7,.95],[10.4,.95],[13.4,0]]},
 {x:-97,z:-36,w:5.4,turn:-PI/2,line:[[0,0],[5.2,1.9],[9,1.9],[14.2,0]]},
 {x:-6,z:63,w:5.4,turn:-PI/2,line:[[0,0],[4.6,1.5],[7.6,1.5],[12.2,0]]}
]
// Large toys that stand still, in groups: scan, x, z, turn, how much larger than
// the scan, and what is solid: half width, half depth (0: round) and height.
// Those in `drawnSolid`, all that come from the toy box, are solid as drawn, by standing.js: for
// them it is the room they take up.
export const giants=[
 // A building site for the diggers.
 ['excavator',-101,-68,.5,2.1,4.4,0,9.6],['roller',-88,-74,-.4,2.1,3.6,0,5.6],['roadworks',-96,-81,PI/2,1.6,3.7,3.2,2.4],
 // Dinosaurs in front of their castle.
 ['castle',104,6,-PI/2,1.9,5.7,8.4,16],['trex',88,15,-.7,1.9,6.6,5.8,7],['triceratops',88,-3,.5,2,4.4,3.2,5],
 // Skittles, rings and a xylophone.
 ['rings',-30,93,0,2,2.2,0,10.4],['bowling',-26,81,2.9,1.5,6.6,4.6,7.2],['xylophone',-17,94,PI/2-.1,1.5,6,4.4,2.6],
 // Fire station.
 ['fireengine',-85,83,PI/2,0,7,3,7.4],['bus',-70,86,1.2,3,3.8,0,3.2],
 // Trains by the bed.
 ['trainset',-62,-78,PI/2+.15,1.7,5.6,2.4,6.4],['bear',-45,-76,.2,1.8,2.7,0,8.8],['mushrooms',-30,-79,.3,1.6,3.8,4.8,4.2]
]
export const drawnSolid=new Set(giants.flatMap(([id,,,,k])=>k||id==='fireengine'?[id]:[]))
// The fire engine, which playthingscape.js draws from soft boxes: [x, z, r, bottom, top].
export const engineSpans=(()=>{
 const X=-85,Z=83,list=[]
 // A box with round corners: small discs along its edge, large ones inside.
 const slab=(u,wide,deep,y0,y1,r)=>{
   const a=wide/2-r,b=deep/2-r,n=Math.ceil(a*2/.55),m=Math.ceil(b*2/.55),big=min(wide,deep)/2
   for(const s of [-1,1]){for(let i=0;i<=n;i++)list.push([X+u-a+i*2*a/n,Z+s*b,r,y0,y1]);for(let i=1;i<m;i++)list.push([X+u+s*a,Z-b+i*2*b/m,r,y0,y1])}
   if(big>r*1.5)for(let i=0,k=Math.ceil((wide-big*2)/(big*.8));i<=k;i++)list.push([X+u+(k?(i/k-.5)*(wide-big*2):0),Z,big,y0,y1])
 }
 slab(0,12.6,4.4,1.05,1.95,.6);slab(7,.6,5.8,1.1,1.9,.28)
 for(const u of [-4.2,-2,4.4])for(const s of [-1,1])for(const [half,y0,y1] of [[1.25,.9,1.6],[1.05,.55,1.95],[.75,.25,2.25],[.4,.04,2.46]])for(let v=-half+.42;v<half-.4+.01;v+=max(.3,(half*2-.84)/3))list.push([X+u+v,Z+s*2.45,.42,y0,y1])
 slab(-1.9,8.8,5.68,1.75,5.05,.55);slab(4.7,4.22,5.66,1.7,5.55,.7);slab(5,1,4.6,5.5,6.1,.45)
 for(const s of [-1,1])list.push([X+5.9,Z+s*3.12,.22,4.15,5.05])
 // The turntable, and the ladder in steps because it slopes.
 list.push([X-4.2,Z,1.5,5.05,5.55],[X-4.2,Z,1.1,5.5,6.45])
 for(let u=-4.8;u<=5.7;u+=.5)for(const s of [-1,1])list.push([X+u,Z+s*.75,.13,6.4+u*.045,6.84+u*.045])
 slab(5.6,1.3,2.1,6.95,7.5,.2)
 return list
})()
// Upright posts with solid sides: x, z, radius, height.
export const posts=[
 ...[-1,1].flatMap(sx=>[-1,1].map(sz=>[desk.x+sx*(desk.w/2-1.4),desk.z+sz*(desk.d/2-1.4),1.1,desk.h])),
 ...[-1,1].flatMap(sx=>[-1,1].map(sz=>[52+sx*5.2,41+sz*5.2,.8,12])),
 [70,-8,2.2,40],[66,60,3,9],
 ...[[14,8],[21,10.5],[3,21.5],[23,21.5],[3,37.6],[23,37.6],[40,12]].map(([x,z])=>[x,z,1.5,5.2])
]
export const cones=[[27,-27.2],[31,-27.2],[27,-14],[31,-14]]
// Crayons: x, z, turn, colour. Marbles: x, z, colour.
export const crayons=[[-10,50],[8,-29],[60,-12],[-60,34],[-23,-9]].flatMap(([cx,cz])=>
 Array.from({length:5},(_,i)=>[cx+rand()*7-3.5,cz+rand()*6-3,rand()*PI,i]))
export const marbles=Array.from({length:14},(_,i)=>[-66+rand()*130,44+rand()*18,i%4])
// Loose toys simulated by the room server. Same kinds as the kitchen.
export const playItems=[
 ...[0,1,2].flatMap(i=>[0,1].map(j=>({kind:'book',x:43,y:.9+j*1.8,z:14.6+i*2.4,w:.9,h:.9,d:.9,mass:.16}))),
 ...[[28,31],[27.1,32.6],[28.9,32.6],[26.2,34.2],[28,34.2],[29.8,34.2]].map(([x,z])=>({kind:'can',x,y:1.25,z,r:.5,h:1.25,mass:.12})),
 {kind:'fruit',x:-30,y:2.8,z:18,r:2.8,mass:.42},
 {kind:'fruit',x:-26,y:.85,z:-4,r:.85,mass:.1},
 {kind:'fruit',x:4,y:.85,z:-30,r:.85,mass:.1},
 {kind:'fruit',x:-12,y:1.5,z:52,r:1.5,mass:.2}
]
export const playAnchors=[[-112,50],[-70,104.5],[70,101],[108,23],[108,-68],[47,-98],[-65,-98],[-111,-47],[-2,-6],[-28.5,-9],[-37,-46],[-50,42],[30,-30],[46,44],[-18,48],[62,-12],[8,24],[-55.5,-25],[66,-58],[-8,-58]]

// The skateboard and its ruler ramp stand clear of the floor between the axles.
// The ends bend up softly, then run on straight.
export const boardRise=u=>{const end=max(0,abs(u)-board.length/2+4);return end<1.35?end*end*.1333:end*.36-.243}
export const boardHalf=u=>board.width/2*sqrt(max(.05,1-(max(0,abs(u)-board.length/2+4)/4.2)**2))
const curl=(x,z)=>abs(x-board.x)<=board.length/2&&abs(z-board.z)<=boardHalf(x-board.x)?board.h+boardRise(x-board.x):-Infinity
const leaning=(x,z)=>abs(x-board.x-board.length/2-4.5)<=4.5&&abs(z-board.z)<=2.2?max(0,board.h+.9-(x-board.x-board.length/2)*.36):-Infinity
const lintel=(x,z)=>x>doorway.x0&&x<doorway.x1&&z>doorway.z0&&z<doorway.z1
export const playCovers=createCovers([
 // The wall above the doorway.
 {x:(doorway.x0+doorway.x1)/2,z:(doorway.z0+doorway.z1)/2,reach:14,top:(x,z)=>lintel(x,z)?wallHeight:-Infinity,low:()=>doorway.high},
 {x:board.x,z:board.z,reach:14.6,top:curl,low:(x,z)=>curl(x,z)-.32},
 {x:board.x+board.length/2+4.5,z:board.z,reach:5.1,top:leaning,low:(x,z)=>leaning(x,z)-.2},
 ...thingCovers])
export const playSlabs=[
 plank({x:board.x,z:board.z,w:20,d:board.width,from:board.h,thick:.3}),
 // Each end in two pieces: the bend and the straight part.
 ...[-1,1].flatMap(s=>[[10,11.35,1],[11.35,14,.8]].map(([a,b,part])=>{
  const near=board.h+boardRise(a),far=board.h+boardRise(b)
  return plank({x:board.x+s*(a+b)/2,z:board.z,w:board.width*part,d:b-a,from:s<0?far:near,to:s<0?near:far,thick:.3,a:PI/2})
 })),
 plank({x:board.x+board.length/2+4.5,z:board.z,w:4.4,d:9,from:board.h+.9,to:0,thick:.18,a:PI/2})
].map(o=>o.box).concat(thingSlabs)
const bins=new Map()
function zone(x,z,w,d,fn){
 for(let i=floor((x-w/2)/6);i<=floor((x+w/2)/6);i++)for(let j=floor((z-d/2)/6);j<=floor((z+d/2)/6);j++){
   const id=cellKey(i,j)
   if(!bins.has(id))bins.set(id,[])
   bins.get(id).push((X,Z)=>abs(X-x)<=w/2&&abs(Z-z)<=d/2?fn(X-x,Z-z):0)
 }
}
const slab=({x,z,w,d,h})=>zone(x,z,w,d,()=>h)
slab(bed)
// Boards between two posts, and the mattress up to them.
{
 const {x,z,w,d,h}=headboard
 slab({x,z,w:w*.55,d:d-2,h:h-.2});for(const s of [-1,1])slab({x,z:z+s*(d/2-.9),w,d:1.8,h})
 slab({x:bed.x-bed.w/2-.3,z:bed.z,w:.7,d:bed.d-2,h:bed.h})
}
slab(chest);slab(shelf)
zone(blanket.x,blanket.z,blanket.w,blanket.d,blanketHeight)
zone(beanBag.x,beanBag.z,beanBag.r*2,beanBag.r*2,(u,v)=>beanBag.h*sqrt(max(0,1-(u*u+v*v)/beanBag.r**2)))
// Skateboard deck with a ruler leaning on its east end.
// Its axles and wheels, up to the underside.
for(const s of [-1,1])zone(board.x+s*8.6,board.z,1.9,board.width,()=>board.h-.3)
zone(pillow.x,pillow.z,pillow.w,pillow.d,(u,v)=>bedTop+pillow.h*sqrt(max(0,1-(2*u/pillow.w)**2-(2*v/pillow.d)**2)))
for(const [x,z,w,d,h] of storybooks)zone(x,z,w,d,()=>h)
for(const [x,z,n,tint] of blocks){
 zone(x,z,BLOCK,BLOCK,()=>n*BLOCK)
 // A house has a roof on it, the ridge along x or z by its color.
 if(houses.some(h=>h[0]===x&&h[1]===z))zone(x,z,BLOCK,BLOCK,(u,v)=>BLOCK+roof.high*(1-abs(tint%2?v:u)/roof.half))
}
for(const {x,z,w,line} of cartonJumps){
 const long=line.at(-1)[0]
 zone(x,z+long/2,w,long,(u,v)=>{const s=v+long/2,i=max(1,line.findIndex(([a])=>a>=s)),[a,p]=line[i-1],[b,q]=line[i];return p+(q-p)*(s-a)/(b-a)})
}
for(const [id,x,z,turn,k,w,d,h] of giants)if(!drawnSolid.has(id))d?zone(x,z,w*2,d*2,()=>h):zone(x,z,w*2,w*2,(u,v)=>u*u+v*v<=w*w?h:0)
for(const [id,x,z,turn,k] of giants)if(id==='castle'){const c=cos(turn),s=sin(turn);zone(x,z,11.8,17,(u,v)=>castleHeight(u*c-v*s,u*s+v*c,k))}
slab({...lift,w:lift.half*2,d:lift.half*2})
for(const g of ways)for(const s of [-1,1]){
 const K=lane/2+rail,m=s*(K+WAY.ramp/2),long=g.half*2
 zone(g.x-g.dz*m,g.z+g.dx*m,abs(g.dx)*long+abs(g.dz)*WAY.ramp,abs(g.dz)*long+abs(g.dx)*WAY.ramp,(u,v)=>deck*clamp(.5-s*(v*g.dx-u*g.dz)/WAY.ramp))
}
for(const [x,z,r,h] of [...posts,...thingPosts])zone(x,z,r*2,r*2,(u,v)=>u*u+v*v<=r*r?h:0)
export function floorAt(x,z,y,head){
 if(offRoom(x,z))return wallHeight
 const entries=bins.get(cellKey(floor(x/6),floor(z/6)))
 let h=max(0,playCovers.top(x,z,y,head),byCourse[2].top(x,z,y,head))
 if(x>hall.x0)return max(h,gameHeight(x,z))
 if(entries)for(const sample of entries)h=max(h,sample(x,z))
 return h
}
export function playGrip(x,z){
 if(byCourse[2].top(x,z)>0)return 1.04
 if(x>hall.x0)return inRoad(x,z)?1.06:1
 if(deckAt(x,z)>-1)return 1.04
 if(abs(x-blanket.x)<12&&abs(z-blanket.z)<12||abs(x-bed.x)<bed.w/2&&abs(z-bed.z)<bed.d/2)return 1.14
 if(abs(x-rug.x)<rug.w/2&&abs(z-rug.z)<rug.d/2)return 1.08
 return .97
}
// Third argument: chassis height, so a bridge overhead is not a floor.
export function playHeight(x,z,y=Infinity,head){
 return max(floorAt(x,z,y,head),deckAt(x,z,y,rail,head))
}
playHeight.grip=playGrip;playHeight.flow=byCourse[2].flow;playHeight.roof=(x,z,y,head)=>min(playCovers.roof(x,z,y,head),byCourse[2].roof(x,z,y,head),deckRoof(x,z,y,head))

// ---- Rails, boosters and the demo driver ----------------------------------
// Side rails stop the low racers, on the deck and beside it. Trucks climb over them.
const besides=new Map()
for(const s of segments){
 const pad=s.half+max(0,s.flare)+rail+2,ex=s.x+s.dx*s.len,ez=s.z+s.dz*s.len
 for(let i=floor((min(s.x,ex)-pad)/CELL);i<=floor((max(s.x,ex)+pad)/CELL);i++)for(let j=floor((min(s.z,ez)-pad)/CELL);j<=floor((max(s.z,ez)+pad)/CELL);j++){
   const k=cellKey(i,j)
   if(!besides.has(k))besides.set(k,[])
   besides.get(k).push(s)
 }
}
// As drawn: low, and tall on the outside of a bank.
export const railHeight=(bank,side)=>.34+(bank*side>0?max(0,abs(bank)-.25)*3:0)
// Half extent of a car's footprint across the lane.
const across=(rig,s)=>{
 const fx=-sin(rig.yaw),fz=-cos(rig.yaw)
 return (rig.model.track+rig.model.width)/2*abs(fx*s.dx+fz*s.dz)+abs(fx*s.dz-fz*s.dx)*(rig.model.halfLength??1.2)
}
// Hold a car back by `over` on the side (nx, nz) points away from.
function railPush(rig,s,nx,nz,over,dt){
 const {p,v}=rig
 // Whoever comes out of a gate askew is moved clear gently.
 over=min(over,max(.15,24*dt))
 p.x-=nx*over;p.z-=nz*over
 const out=v.x*nx+v.z*nz
 if(out>0){
   v.x-=nx*out*1.1;v.z-=nz*out*1.1
   const scrub=min(.15,out*.012)
   v.x*=1-scrub;v.z*=1-scrub
 }
 // A rail pushes at axle height: it steers the nose along the track
 // and does not trip the car into a roll.
 const fx=-sin(rig.yaw),fz=-cos(rig.yaw),along=v.x*s.dx+v.z*s.dz
 let turn=atan2(-s.dx*sign(along||1),-s.dz*sign(along||1))-rig.yaw
 turn=atan2(sin(turn),cos(turn))
 if(abs(turn)<1.2)rig.omega.y+=(turn*7-rig.omega.y)*min(1,dt*14)
 const roll=rig.omega.x*fx+rig.omega.z*fz
 rig.omega.x-=fx*roll*min(1,dt*20);rig.omega.z-=fz*roll*min(1,dt*20)
}
export function guard(rig,dt){
 const {p,v,model}=rig
 deckAt(p.x,p.z,p.y,rail)
 const s=hit.seg
 if(!s||p.y-hit.h>1.5||p.y<hit.h-.2){if(model.road)outside(rig,dt);return null}
 // A leaning bike's tires run beside its body, so the rail meets them there.
 const {x:qx,y:qy,z:qz,w:qw}=rig.q??{},foot=model.bike?-.5:0
 const lat=hit.lat+(foot&&foot*(2*(qy*qz+qw*qx)*s.dx-2*(qx*qy-qw*qz)*s.dz))
 if(s.boost){
   const along=v.x*s.dx+v.z*s.dz
   if(along>1&&along<21){
     const push=min(46*dt,21-along)
     v.x+=s.dx*push;v.z+=s.dz*push
   }
 }
 if(model.road&&!s.way){
   const over=abs(lat)-(s.half+s.flare*hit.t-across(rig,s)),side=sign(lat)
   if(over>0)railPush(rig,s,-s.dz*side,s.dx*side,over,dt)
 }
 return s
}
// A car whose middle is beside the track meets the rail's outer face.
function outside(rig,dt){
 const {p}=rig,list=besides.get(cellKey(floor(p.x/CELL),floor(p.z/CELL)))
 if(list)for(const s of list){
   if(s.way)continue
   const ux=p.x-s.x,uz=p.z-s.z,t=(ux*s.dx+uz*s.dz)/s.len
   // On the outside of a bend the pieces fan apart: each covers the gap to the next.
   if(t<(s.first?0:-.6)||t>(s.last?1:1.6))continue
   const lat=uz*s.dx-ux*s.dz,side=sign(lat),K=s.half+s.flare*t+rail,over=K+across(rig,s)-abs(lat)
   if(over<=0||abs(lat)<K)continue
   // Below a raised deck there is room, and a car in the air passes over.
   const bank=s.bank+s.roll*t,h=s.y+s.rise*t+bank*side*K,feet=p.y-.3
   if(feet>h+railHeight(bank,side)||h-deck>feet+HEAD)continue
   railPush(rig,s,s.dz*side,-s.dx*side,over,dt)
 }
}
// Follow the centre line a little ahead of the car. Returns stick inputs.
// `push` scales the speed taken into a bend.
export function pilot(rig,push=1){
 deckAt(rig.p.x,rig.p.z,rig.p.y)
 let s=hit.seg
 if(!s||rig.p.y-hit.h>3)return {gas:rig.p.y-(s?hit.h:0)>3?.5:0,steering:0}
 const lat=hit.lat,pace=hypot(rig.v.x,rig.v.z)
 const here=s
 for(let n=round(pace*.3);n>0&&!s.last;n--)s=segments[s.index+1]
 const outer=abs(rig.p.x)>85||abs(rig.p.z)>75
 const correction=outer?lat*.125+(rig.v.z*here.dx-rig.v.x*here.dz)*.058-rig.omega.y*.15:lat*.3
 let turn=atan2(-s.dx,-s.dz)+clamp(correction,-.55,.55)-rig.yaw
 turn=atan2(sin(turn),cos(turn))
 // Lift for a bend: compare headings over the next few metres.
 let far=here
 for(let n=22;n>0&&!far.last;n--)far=segments[far.index+1]
 const bend=abs(far.dx*here.dz-far.dz*here.dx)/(1+3*abs(far.bank))
 const limit=bend>.25?(8.5+3/bend)*push:99
 const q=rig.q,pitch=2*(q.w*q.x-q.y*q.z),rate=rig.omega.x*cos(rig.yaw)-rig.omega.z*sin(rig.yaw)
 const airPitch=outer?clamp(-pitch*3-rate*.65,-1,1):0
 return {airPitch,gas:pace>limit?0:.85,brake:pace>limit+2.5,steering:clamp(turn*1.9/(1+pace*.03),-1,1)}
}
// Atlas tint for one map cell, or null for the bare floor.
export function chartColor(x,z){
 if(x>doorway.x0)return x<hall.x0?[120,78,48]:byCourse[2].top(x,z)>0?[232,150,60]:gameColor(x,z)
 if(deckAt(x,z)>-1){
   if(hit.seg.boost)return [60,150,235]
   if(hit.seg.half>3.5)return hit.h>.48?[255,248,181]:[255,189,31]
   return [244,112,28]
 }
 const h=floorAt(x,z)
 if(abs(x-blanket.x)<12&&abs(z-blanket.z)<12&&h>.05)return [86,128,196]
 if(abs(x-fort.x)<fort.half&&abs(z-fort.z)<fort.long/2)return floor((abs(x-fort.x)+1)/3)%2?[52,146,140]:[240,226,196]
 if(hypot(x-garage.x,z-garage.z)<30&&h>1&&h<=garage.h+1)return [104,114,150]
 if(h>0)return h>9?[214,196,170]:[226,84,70]
 if(abs(x-piano.x)<piano.long/2+1&&abs(z-piano.z)<piano.deep/2+1)return z<piano.z&&floor((x-piano.x+17.6)/1.1)%2?[44,44,60]:[243,234,214]
 if(abs(x-rug.x)<rug.w/2&&abs(z-rug.z)<rug.d/2)return [108,160,104]
 return null
}
