// The games room behind the Playroom's east wall: a giant board game to race round,
// with chess pieces, dominoes, dice, cards, a bowling lane and a record player.
// Layout, surfaces and contact; gamescape.js draws it. No renderer imports: the
// browser physics, the room server and the tests share this file.
import {layTrack} from './racetrack.js'
const {abs,max,min,floor,round,hypot,sin,cos,PI}=Math
// Where cars can be in the new room, and the way in through both walls.
export const hall={x0:161,x1:436,z0:-126,z1:126}
export const doorway={x0:138,x1:161,z0:8,z1:34,high:26}
// Draughts lying in the road, then the rungs of a ladder: [distance, height, half its length].
const humps=[...[882,894,906,918].map(d=>[d,.5,3]),...[1152,1158,1164,1170].map(d=>[d,.26,1.5])]
export const draughts=humps.slice(0,4),ramps=[[270,282,1.9,304],[453,462,1.1,486],[575,587,1.8,606],[615,626,1.5,644],[1462,1474,1.7,1496]]
export const layout=layTrack({
 bounds:hall,skirt:7,start:[232,-114],
 corners:[[425,-114,18.5],[425,-77,18.5],[272,-77,19.5],[272,-38,19.5],[425,-38,20],[425,117,22],[378,117,21],[378,4,18],[342,4,18],[342,117,18],[304,117,18],[298,84,40],[310,56,40],[303,28,30],[303,2,18],[266,2,18],[266,68,20],[240,84,20],[240,117,17],[177,117,20],[177,58,24],[199,38,22],[199,2,22],[177,-20,24],[177,-114,22]],
 wide:[[0,6.2]],left:[[0,1.4]],right:[[0,1.4]],
 lift:[[0,.12],[412,.12],[436,3.2],[462,3.2],[488,.12]],
 // Banked bends: higher on the right in a left turn, on the left in a right turn.
 bank:[[0,0],[158,0],[178,-2.6],[226,-2.6],[244,0],[332,0],[350,2.6],[402,2.6],[416,0],[504,0],[522,-2.4],[548,-2.4],[564,0],[648,0],[668,-3],[728,-3],[746,0],[794,0],[812,2.4],[860,2.4],[876,0],[926,0],[944,-2.4],[990,-2.4],[1006,0],[1070,0],[1088,2.4],[1136,2.4],[1150,0],[1218,0],[1236,-1.8],[1308,-1.8],[1324,0],[1500,0],[1518,-2.2],[1546,-2.2],[1564,0]],
 ramps,
 humps
})
const {near,path,length,beside}=layout
export const laneHalf=6.2
export const tourStart=(({x,z,turn})=>({x,z,a:turn}))(beside(-5))
// Points for the time trial: from the line, with the height of the road.
export const tourPath=path.map(p=>({x:p.x,z:p.z,y:layout.level(p,0),dx:p.dx,dz:p.dz,distance:p.distance}))
export const tourLength=length
// [from, name, note, what the road is made of]
export const sections=[
 [0,'Start Square','Collect a fresh lap','path'],[44,'Chess Alley','Weave between the kings','chess'],[162,"Rook's Bend",'High on the bank','path'],[244,'Domino Run','One nudge is enough','path'],
 [334,"Queen's Bend",'Long way left','path'],[414,'Card Pass','Over the deck','cards'],[498,'Dice Canyon','Two doubles','path'],[650,'Pinball Bend','Light the bumpers','pinball'],
 [796,'Checkers Lane','Skim the draughts','checkers'],[996,'The Snake','Slither home','snake'],[1146,'Ladder Lane','Count the rungs','ladder'],[1206,'Spinner Bend','Round the big arrow','path'],
 [1440,'Home Stretch','One last jump','path']
]
export const {sectionAt,places,regionAt}=layout.name([...sections,[length,'','']],'The Games Room')

// ---- What stands in the room ------------------------------------------------------
// Turned shapes, [radius, height] from the floor up, at their own size. The same
// numbers draw them and stop a car.
const foot=[[2.5,0],[2.55,.5],[2.3,1],[2.35,1.3],[1.9,1.8],[1.35,2.6]]
export const chess={
 pawn:[...foot,[.95,4.4],[.85,5.8],[1.5,6.1],[1.45,6.5],[.8,6.8],[1.35,7.5],[1.6,8.4],[1.35,9.3],[.8,9.9],[0,10.1]],
 rook:[...foot,[1.3,4.4],[1.2,7.4],[1.8,7.8],[1.9,8.4],[1.9,10.6],[1.35,10.6],[1.35,9.8],[0,9.8]],
 bishop:[...foot,[1.05,4.6],[.85,7.8],[1.7,8.1],[1.65,8.6],[.95,8.9],[1.45,10.2],[1.4,11.4],[.85,12.8],[.35,13.4],[.5,13.8],[.3,14.3],[0,14.4]],
 queen:[...foot,[1.2,5],[.9,9.4],[1.85,9.8],[1.8,10.4],[1.1,10.7],[1.25,12],[2,13.8],[1.6,13.9],[1.1,14.6],[.45,15],[.6,15.5],[.35,16],[0,16.1]],
 king:[...foot,[1.25,5],[.95,10],[1.95,10.4],[1.9,11],[1.15,11.3],[1.3,12.6],[1.95,14.4],[1.7,14.7],[.6,15.4],[0,15.5]],
 knight:[...foot,[1.7,3.2],[1.7,3.8],[0,3.8]]
}
// kind, light or dark, x, z, turn.
const square=11.4,col=i=>262+i*square
export const chessboard={x0:col(-.5),x1:col(9.5),z0:-102.4-square/2,z1:-91+square/2-.3,square}
export const pieces=[
 ['rook',0,0,0,0],['bishop',1,2,0,.3],['queen',0,4,0,0],['king',0,6,0,0],['knight',1,8,0,-1.2],['pawn',1,9,0,0],
 ['pawn',0,1,1,0],['knight',0,3,1,1.9],['pawn',1,5,1,0],['king',1,7,1,0],['pawn',0,8.9,1,0]
].map(([kind,dark,i,j,turn])=>({kind,dark,x:col(i),z:-102.6+j*11.8,turn,k:1.05}))
// Boxes with a flat top, solid by their height: x, z, width, depth, height, turn.
export const dice=[
 [404,-20,7.4,.22,0],[395.5,-23,6,-.35,2],[407,-9.4,5.6,.5,3],[397.6,-12,4.6,.1,1],
 [256.5,-57,7,.4,4],[258,-49,4.6,-.3,5]
].map(([x,z,s,turn,face])=>({x,z,s,turn,face}))
// The start: a post of three dice on both sides and a beam across.
export const gate={high:12.6,posts:[-1,1].map(s=>{const {x,z}=beside(0,s*9.9);return {x,z,s:3.15}})}
// Pennants on poles beside the road: [distance, how far to the side].
export const flags=[[336,12],[500,12],[1000,12],[1204,12],[1440,12]]
export const poles=flags.flatMap(([d,w])=>{const y=layout.level(beside(d).p,0)+11.5;return [-1,1].map(s=>{const {x,z}=beside(d,s*w);return {x,z,top:y+.3}})})
// Decks of cards that hold up the arch before the pass.
export const decks=[-1,1].map(s=>{const {x,z,turn}=beside(424,s*11.6);return {x,z,w:3.4,d:8,h:11.6,turn}})
// Draughts in stacks: x, z, how many, first color. `R` and `H` of one.
export const draught={R:3.3,H:1.45}
export const stacks=[[356,30,4,0],[363.5,36,2,1],[361,54,6,1],[354.5,72,3,0],[362,78,1,0],[366,92,5,0],[357,97,2,1]]
// Pinball bumpers inside their bend.
export const bumpers=[[394,97],[409,97],[401.5,103.6]].map(([x,z])=>({x,z,r:2.9,h:3.6}))
// A cloth snake, asleep between two lanes: a line along the floor and how thick it is.
export const snake={thick:1.75,line:[[324,20],[329,27],[330,35],[325,42],[323,50],[327.5,58],[331,66],[328,74],[323.5,82],[325,90],[329,96]]}
export const hourglass={x:282,z:36,r:6.4,h:23}
export const houseOfCards={x:344,z:-56.5,wide:9,tall:12.6,lean:3.6,tents:3}
export const spinner={x:209,z:80,r:17.4,arrow:7.2}
export const bowling={x:232,z0:-16,z1:58,half:6.4}
// Benches of toys that watch, in rows: the bench tops are solid down to the floor.
export const stands=[[1485,-1,24,1.8],[153,1,15,2.4]].map(([d,s,w,out])=>{const {p}=beside(d),c=beside(d,s*((s>0?p.right:p.left)+out));return {x:c.x,z:c.z,turn:c.turn-s*PI/2,w,rows:2,base:1,rise:2,deep:3.4}})
export const benches=stands.flatMap(({x,z,turn,w,rows,base,rise,deep})=>Array.from({length:rows},(_,r)=>({x:x-sin(turn)*(r+.5)*deep,z:z-cos(turn)*(r+.5)*deep,w,d:deep,h:base+r*rise,turn})))
// The toys that watch from the benches; `beat` sets how each of them hops.
export const crowd=benches.flatMap(({x,z,w,h,turn},r)=>Array.from({length:floor(w/4.4)},(_,i)=>i).filter(i=>(i*5+r*3)%9!==4).map(i=>{
 const u=(i+.5)*w/floor(w/4.4)-w/2,roll=n=>(i*7.31+r*3.17+n)*1.618%1,beat=roll(1)*9,[id,size,side]=[['bear',.5,0],['trex',.5,.9],['triceratops',.8,1]][(i+r)%3]
 return {id,x:x+cos(turn)*u,y:h,z:z-sin(turn)*u,turn:turn+side+(roll(2)-.5)*.6,beat,k:size*(1+.16*(beat%1))}
}))
// Loose things, moved by debris.js. They set themselves up again.
const loosely=(kind,x,z,o)=>({kind,x,z,friction:.5,core:0,again:16,...o})
const pinShape=[['cylinder',[1.05,.62],[0,1.05,0],2],['cylinder',[1,.36],[0,3.05,0]],['sphere',[.42],[0,4.4,0]]]
const PIN=2.55
export const loose=[
 ...[0,1,2,3].flatMap(r=>Array.from({length:r+1},(_,i)=>loosely('pin',bowling.x+(i-r/2)*PIN,bowling.z0+12.6-r*PIN*.87,{mass:.16,shapes:pinShape}))),
 ...Array.from({length:26},(_,i)=>{const x=304+i*3.1,z=-65.4+1.6*sin(i*.36);return loosely('domino',x,z,{h:4.6,w:2.4,d:.8,tint:i%5,turn:PI/2-Math.atan2(1.6*.36/3.1*cos(i*.36)*-1,1),friction:.3,mass:.34,shapes:[['box',[1.2,2.3,.4],[0,2.3,0]]]})}),
 ...[[402,-.5,0],[405,3.5,1],[393,-3.6,2],[399.4,-15.4,3],[411,-26,4]].map(([x,z,tint])=>loosely('die',x,z,{lift:1,tint,turn:x,mass:.2,shapes:[['box',[.97,.97,.97],[0,0,0]]]})),
 ...[[355.4,44,0],[360,45,1],[365.6,62,0],[358,63.4,1],[356.6,86,1],[361.8,87,0]].map(([x,z,tint])=>loosely('draught',x,z,{tint,turn:x,mass:.3,friction:.6,shapes:[['cylinder',[.72,1.9],[0,.72,0]]]})),
 ...[[222,64.5,0],[226.6,63.8,1],[230.8,65,2],[235.4,64,3],[218,44,4],[248,20,5]].map(([x,z,tint])=>loosely('ball',x,z,{lift:1.7,tint,mass:.42,friction:.4,shapes:[['sphere',[1.7],[0,0,0]]]}))
]
export const landmarks=[
 ['Games Room',150,21,'Through the wall'],['Bowling Alley',232,50,'Ten pins'],['The Spinner',209,66,'Whose turn is it?'],['House of Cards',344,-62,'Do not breathe']
]

// ---- Ground -------------------------------------------------------------------------
const bins=new Map(),BIN=8,key=(i,j)=>i*4096+j
function zone(x,z,reach,top){for(let i=floor((x-reach)/BIN);i<=floor((x+reach)/BIN);i++)for(let j=floor((z-reach)/BIN);j<=floor((z+reach)/BIN);j++){const k=key(i,j);(bins.get(k)??bins.set(k,[]).get(k)).push(top)}}
const block=({x,z,w,d,h,turn=0})=>{const c=cos(turn),s=sin(turn);zone(x,z,hypot(w,d)/2,(X,Z)=>abs((X-x)*c-(Z-z)*s)<=w/2&&abs((X-x)*s+(Z-z)*c)<=d/2?h:0)}
const drum=(x,z,r,h)=>zone(x,z,r,(X,Z)=>(X-x)**2+(Z-z)**2<=r*r?h:0)
for(const {x,z,s,turn} of dice)block({x,z,w:s,d:s,h:s,turn})
for(const {x,z,s} of gate.posts)block({x,z,w:s,d:s,h:gate.high})
for(const o of decks)block(o)
for(const o of benches)block(o)
for(const [x,z,n] of stacks)drum(x,z,draught.R,n*draught.H)
for(const {x,z,r,h} of bumpers)drum(x,z,r,h)
// The dial is a low plate, and the lane a board with gutters beside it.
drum(spinner.x,spinner.z,spinner.r,.3);drum(spinner.x,spinner.z,1.5,spinner.arrow-.6)
{
 const {x,z0,z1,half}=bowling,long=z1-z0
 zone(x,(z0+z1)/2,long/2+3,(X,Z)=>{
   const u=abs(X-x);if(u>half+2.6||Z<z0||Z>z1)return 0
   // The bumper behind the pins, and a sill at the near end.
   if(Z<z0+2.6)return 12
   const sill=min(1,(z1-Z)/2.4)*.4
   return u<half?sill:u<half+1.9?max(0,sill-.36*sin(PI*(u-half)/1.9)):.9*min(1,(z1-Z)/2.4)
 })
}
export function things(x,z){
 const list=bins.get(key(floor(x/BIN),floor(z/BIN)));let h=0
 if(list)for(const top of list)h=max(h,top(x,z))
 return h
}
export const gameHeight=(x,z)=>max(layout.ground(x,z),things(x,z))
export const inRoad=(x,z,pad=0)=>{const s=near(x,z);return !!s&&s.off<s.p.right+pad&&-s.off<s.p.left+pad}

// ---- Solid parts that are not ground: [x, z, radius, from, to] -----------------------------
// A turned shape as a pile of discs, each as wide as the shape is there.
export function turnedDiscs(points,x,z,y=0,k=1,step=.8){
 const top=points.reduce((h,p)=>max(h,p[1]),0),out=[]
 for(let a=0;a<top-.05;a+=step){
   const b=min(top,a+step);let r=0
   for(let i=1;i<points.length;i++){
     const [p,q]=[points[i-1],points[i]],lo=min(p[1],q[1]),hi=max(p[1],q[1]);if(hi<a||lo>b)continue
     // Half way between the narrowest and the widest place of this layer.
     const at=h=>hi-lo<1e-6?max(p[0],q[0]):p[0]+(q[0]-p[0])*(min(hi,max(lo,h))-p[1])/(q[1]-p[1])
     r=max(r,(at(a)+at(b))/2)
   }
   const last=out.at(-1)
   if(r>.1)last&&abs(last[2]-r*k)<.05&&abs(last[4]-y-a*k)<1e-6?last[4]=y+b*k:out.push([x,z,r*k,y+a*k,y+b*k])
 }
 return out
}
// The knight's head, seen from its side: [along, radius, from, to].
export const mane=[[-.5,1.15,3.8,6.4],[.3,1.15,3.8,6],[-.6,1.05,6.4,8.4],[.25,1,6,8.6],[1.1,.8,7.3,9],[2,.65,7.2,8.7],[-.55,.95,8.4,10.4],[.1,.75,8.6,10.6]]
export const glassShape=[[5.2,2],[5,5],[3.6,8.4],[.9,11.5],[3.6,14.6],[5,18],[5.2,21]]
export const cardTents=()=>{
 // Every leaning card: its foot, its head and the storey.
 const {x,z,wide,tall,lean,tents}=houseOfCards,out=[]
 for(let s=0;s<tents;s++)for(let i=0;i<tents-s;i++){const mid=x+(i-(tents-1-s)/2)*lean*2.05;for(const k of [-1,1])out.push({foot:mid+k*lean,head:mid+k*.12,y:s*(tall+.35),z})}
 return out
}
export function posts(){
 const out=[]
 for(const {kind,x,z,turn,k} of pieces){
   out.push(...turnedDiscs(chess[kind],x,z,0,k))
   if(kind==='knight')for(const [u,r,a,b] of mane)out.push([x+sin(turn)*u*k,z+cos(turn)*u*k,r*k,a*k,b*k])
 }
 // The snake: discs along its line, thinner towards the tail.
 {const n=snakePoints.length;for(let i=0;i<n;i+=2){const [x,z,r]=snakePoints[i];out.push([x,z,r*(i>n-6?.76:.94),0,r*1.7])}
  const [x,z]=snakePoints[n-1];out.push([x+.4,z+2.2,2.2,0,4])}
 out.push([hourglass.x,hourglass.z,hourglass.r,0,2],[hourglass.x,hourglass.z,hourglass.r,21,hourglass.h],...turnedDiscs(glassShape,hourglass.x,hourglass.z).filter(p=>p[3]>=1.5))
 for(let i=0;i<4;i++){const a=PI/4+i*PI/2;out.push([hourglass.x+5.4*cos(a),hourglass.z+5.4*sin(a),.55,2,21])}
 // Leaning cards, low down in thin layers where cars meet them.
 const {wide,tall}=houseOfCards
 for(const {foot,head,y,z} of cardTents()){
   const layers=y?3:7,most=y?tall:4.2
   for(let l=0;l<layers;l++){const a=most*l/layers,b=most*(l+1)/layers,x=foot+(head-foot)*(a+b)/2/tall,r=y?.9:.36;for(let u=-wide/2+r;u<=wide/2-r+.01;u+=(wide-2*r)/round((wide-2*r)/(r*1.5)))out.push([x,z+u,r,y+a,y+b])}
   if(!y)for(let l=0;l<3;l++){const a=4.2+(tall-4.2)*l/3,b=4.2+(tall-4.2)*(l+1)/3,x=foot+(head-foot)*(a+b)/2/tall;for(const u of [-3.6,-1.8,0,1.8,3.6])out.push([x,z+u,.9,a,b])}
 }
 // The beam and the banner over the start, the card across the pass.
 {const a=beside(0),r=.9;for(let u=-11;u<=11;u+=1.4)out.push([a.x-a.dz*u,a.z+a.dx*u,r,gate.high,gate.high+3.6])}
 {const a=beside(424);for(let u=-12;u<=12;u+=2)for(const v of [-2,2])out.push([a.x-a.dz*u+a.dx*v,a.z+a.dx*u+a.dz*v,2,decks[0].h,decks[0].h+.4])}
 // The cards that lie between two storeys, and the poles of the pennants.
 {const {x,z,wide,tall,lean,tents}=houseOfCards;for(let s=1;s<tents;s++){const w=(tents-s)*lean*1.03+.6,y=s*(tall+.35);for(let u=-w+1;u<=w-1+.01;u+=(2*w-2)/round((2*w-2)/1.7))for(const v of [-wide/2+1,-wide/6,wide/6,wide/2-1])out.push([x+u,z+v,1,y-.35,y])}}
 for(const {x,z,top} of poles)out.push([x,z,.32,0,top])
 return out
}
const snakePoints=(()=>{
 const {line,thick}=snake,out=[],n=line.length,at=i=>line[max(0,min(n-1,i))]
 for(let i=0;i<n-1;i++)for(let j=0;j<10;j++){
   const t=j/10,[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],mix=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))
   out.push([mix(0),mix(1),thick*min(1,.3+(i+t)*.45)])
 }
 out.push([...line[n-1],thick]);return out
})()
export {snakePoints}

// ---- The drawn map --------------------------------------------------------------------------
const inks={path:[226,196,140],chess:[196,170,132],cards:[196,60,52],pinball:[60,84,150],checkers:[176,62,50],snake:[128,168,72],ladder:[214,160,84]}
export function gameColor(x,z){
 const s=near(x,z)
 if(s&&abs(s.off)<s.p.half){const kind=sectionAt(s.p.distance)[3],c=inks[kind];return floor(s.p.distance/8)%2?c:c.map(v=>v*.86)}
 const h=things(x,z)
 if(h>1)return h>5?[232,214,180]:[206,88,60]
 if(hypot(x-spinner.x,z-spinner.z)<spinner.r)return [230,176,70]
 if(abs(x-bowling.x)<bowling.half&&z>bowling.z0&&z<bowling.z1)return [222,176,112]
 return x<hall.x0+5||x>hall.x1-5||abs(z)>121?[150,98,60]:[42,98,82]
}
export const gameSurface=(x,z)=>{const s=near(x,z);return s&&abs(s.off)<s.p.half+1.4?'paper':x<hall.x0+5||x>hall.x1-5||abs(z)>121||abs(x-bowling.x)<bowling.half&&z>bowling.z0&&z<bowling.z1?'wood':'carpet'}
