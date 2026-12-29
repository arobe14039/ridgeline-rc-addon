// The garage round the Proving Ground: a workbench under a window, pegboard with
// tools, a rack full of boxes, a tool chest and the big door. The furniture fills
// the strip between the barrier and the wall. In the south the Physics Lab's hall
// opens, with instruments and spare parts along its walls. Shapes and light: roomkit.js.
import * as T from './node_modules/three/build/three.module.js'
import {roomKit,PLAIN,UPRIGHT,LYING,LAMP,GLASS,CARD,CLOTH,METAL,honey,walnut,teal,cream,terracotta,copper,iron,tape,orange} from './roomkit.js'
import {bay} from './bay.js'
import {hall} from './physicslab.js'
const {PI,sin,cos,abs,min,max,round,floor,hypot,atan2}=Math
export const HALF=64,GAP=14,TOP=62
const S=HALF+GAP
// The second bay lies behind a beam in the east.
const EAST=bay.x1+GAP,WING=EAST-S,MID=(EAST+S)/2
// The hall reaches from the old corner of the room, where a header beam lies, to
// the wall with the big doors.
const SOUTH=hall.z1+GAP+1,LONG=SOUTH-S,HALL=(SOUTH+S)/2,HEAD=S+1.5
const navy=0x2f4a7c,mustard=0xe0a02e,coral=0xd9583a,mint=0x7fae94,steel=0xb9bcc6,rust=0x8f3220,pine=0x1f5c5c
// Shop lamps over the mat: x, z. They hang in rows, long side along x.
const shop=[[-40,-34],[0,-34],[40,-34],[-40,22],[0,22],[40,22],[104,-42],[186,-42],[104,42],[186,42]]
// Over the hall they are twice as long.
const long=[-20,84,188].flatMap(x=>[[x,100],[x,166]])
export const lampPools=[...shop.map(([x,z])=>[x,z,25]),...long.map(([x,z])=>[x,z,32])]

const ring=(r,t,k=40)=>new T.TorusGeometry(r,t,14,k)
export function shed(scene){
 const {rand,pick,panes,put,box,rod,turned,lamp,side,middle,finish,books,plant,frame,plain,windowAt,jar,toyCar}=roomKit({x0:-S,x1:EAST,z0:-S,z1:SOUTH,FLOOR:-.4,TOP,wallColor:0xa9b7a4,curtains:[mustard,coral],seed:4711})
 const paints=[teal,mustard,coral,navy,mint,cream]
 // ---- Things that stand about -----------------------------------------------------------
 // A tin of paint with a band of its color, a wire handle and a drip.
 function tin(u,y,w,c=pick(paints),k=1){
   turned(steel,METAL,[[0,0],[2.5*k,0],[2.6*k,.2*k],[2.5*k,.4*k],[2.5*k,5.2*k],[2.7*k,5.4*k],[2.6*k,5.7*k],[2.2*k,5.6*k],[2.1*k,5.3*k],[0,5.3*k]],u,y,w,20)
   rod(c,PLAIN,u,y+2.8*k,w,2.56*k,3.6*k);rod(cream,PLAIN,u,y+2.8*k,w,2.6*k,1.5*k)
   const a=rand()*1.4-.7;box(c,PLAIN,u+2.6*k*sin(a),y+4.6*k,w+2.6*k*cos(a),.7*k,1.8*k,.2,.1,0,a)
 }
 function spray(u,y,w,c=pick(paints)){rod(c,METAL,u,y+2.7,w,1.15,5.4);rod(cream,PLAIN,u,y+2.6,w,1.18,1.8);rod(steel,METAL,u,y+5.7,w,1.1,.7,0,0,0,.55);rod(iron,PLAIN,u,y+6.4,w,.5,.9)}
 // Tires in a pile, with a colored rim.
 function tires(u,y,w,n,r=4){for(let i=0;i<n;i++){const x=u+.5*sin(i*2.3),z=w+.35*cos(i*1.7);put(ring(r*.72,r*.29),0x35333d,PLAIN,x,y+r*.29+i*r*.57,z,PI/2);rod(i%2?cream:orange,METAL,x,y+r*.29+i*r*.57,z,r*.46,r*.3)}}
 const tapeRoll=(u,y,w,c=tape,k=1,rx=PI/2)=>{put(ring(1.5*k,.62*k),c,PLAIN,u,y,w,rx);put(ring(1.05*k,.2*k),0xc99555,CARD,u,y,w,rx)}
 // A cardboard box with its flaps taped down and a painted label.
 function carton(u,y,w,a,b,c,turn=0,label=pick(paints)){
   box(pick([0xc99555,0xb98448,0xd0a062]),CARD,u,y+b/2,w,a,b,c,.25,0,turn)
   box(tape,PLAIN,u,y+b+.02,w,a*.2,.12,c+.12,0,0,turn);box(tape,PLAIN,u,y+b-1,w,a*.2,2,c+.14,0,0,turn)
   const s=c/2+.06;box(label,PLAIN,u+s*sin(turn)-a*.22*cos(turn),y+b*.36,w+s*cos(turn)+a*.22*sin(turn),a*.34,b*.34,.1,0,0,turn)
 }
 function jerry(u,y,w,c=coral,k=1){
   box(c,METAL,u,y+4.4*k,w,6.4*k,8.8*k,3.2*k,.9*k);for(const s of [-1,1])box(c,METAL,u,y+4.4*k,w+1.5*k,7.6*k,1,.5,.2,0,0,s*.9)
   for(const s of [-1,0,1])box(c,METAL,u-.9*k,y+9.7*k,w+s*.9*k,3*k,.7*k,.6*k,.2);rod(iron,METAL,u+2.4*k,y+9.5*k,w,.9*k,1.6*k,0,0,-.5)
 }
 // A folding crate with slots.
 function crate(u,y,w,a,b,c){
   for(const s of [-1,1])for(let i=0;i<3;i++){box(c,PLAIN,u,y+b*(.17+i*.33),w+s*3,a,b*.24,.7,.15);box(c,PLAIN,u+s*(a/2-.3),y+b*(.17+i*.33),w,.6,b*.24,6,.15)}
   for(const s of [-1,1])for(const t of [-1,1])box(c,PLAIN,u+s*(a/2-.5),y+b/2,w+t*2.8,1,b,1,.2)
   for(let i=0;i<4;i++){const v=u-a*.33+i*a*.22;i%2?tapeRoll(v,y+b*.96,w,pick(paints),.9,.5):rod(pick(paints),PLAIN,v,y+b*.9,w,.7,b*.9,.2,0,.2)}
 }
 // Smooth drawers on wheels, a thin bright handle on each.
 function chest(a,b,y,rows,c,shade,wheels=true,d=GAP-2.2){
   const H=rows.reduce((s,h)=>s+h,0)+1.6,W=b-a;let v=y+(wheels?2.6:.2)
   if(wheels)for(const s of [-1,1])for(const t of [2.6,d-1.6]){rod(iron,PLAIN,s*(W/2-2.4)+(a+b)/2,1.1,t,1.2,1.2,0,0,PI/2);box(steel,METAL,s*(W/2-2.4)+(a+b)/2,2.1,t,2.2,1,2,.2)}
   box(shade,METAL,(a+b)/2,v+H/2,d/2+.3,W,H,d,.5)
   let q=v+.8;for(const h of rows){box(c,METAL,(a+b)/2,q+h/2,d+.35,W-1.8,h-.5,.9,.3);box(cream,METAL,(a+b)/2,q+h-1.15,d+1.05,W-4.4,.55,.7,.2);q+=h}
   box(c,METAL,(a+b)/2,v+H,d/2+.4,W+.6,.9,d+1,.4)
   return v+H+.45
 }
 // The bench: a thick top, sturdy legs, a shelf below with things on it.
 function bench(a,b,y=22,fill=[]){
   const n=max(1,round((b-a)/24)),s=(b-a)/n,d=GAP-1
   box(0x3b2b25,PLAIN,(a+b)/2,y/2,.5,b-a,y,1)
   box(honey,LYING,(a+b)/2,y-1,d/2+.6,b-a+1,2,d+1.2,.4);box(walnut,LYING,(a+b)/2,y-3.1,d-.6,b-a-1,2.2,1,.2)
   box(honey,LYING,(a+b)/2,5.2,d/2,b-a-1,1.1,d-1.4,.2)
   for(let i=0;i<=n;i++)for(const t of [1.6,d-1])box(walnut,UPRIGHT,a+min(b-a-1.2,max(1.2,i*s)),(y-2)/2,t,2.2,y-2,2.2,.3)
   for(let i=0;i<n;i++)fill[i]?.(a+(i+.5)*s,5.8,6.4)
   return y
 }
 const shelf=(a,b,y,d=9)=>{box(honey,LYING,(a+b)/2,y-.7,d/2,b-a,1.4,d,.3);for(const k of [-1,1]){const u=(a+b)/2+k*(b-a)*.38;box(iron,METAL,u,y-3.2,.6,1,4.6,.8,.2);box(iron,METAL,u,y-2.8,d*.38,.8,.8,d*.8,.2,.5)}return y}
 // ---- Tools on the wall ----------------------------------------------------------------------
 function peg(u,y,a,b){
   box(0xcfa468,CARD,u,y,.9,a,b,1.2,.3);for(const k of [-1,1]){box(honey,LYING,u,y+k*b/2,1.2,a+2,1.6,2.2,.4);box(honey,UPRIGHT,u+k*a/2,y,1.2,1.6,b,2.2,.4)}
   for(let i=2;i<a-1;i+=4)for(let j=2;j<b-1;j+=4)rod(0x8a5f2e,PLAIN,u-a/2+i,y-b/2+j,1.52,.32,.1,PI/2)
 }
 const hook=(u,y)=>rod(steel,METAL,u,y,2.2,.2,2.2,PI/2)
 const driver=(u,y,c,k=1)=>{hook(u,y+3.4*k);rod(c,PLAIN,u,y+2.4*k,2.5,1.05*k,5*k);rod(cream,PLAIN,u,y+.2*k,2.5,1.1*k,.6*k);rod(steel,METAL,u,y-3.4*k,2.5,.34*k,7*k)}
 function spanner(u,y,l){rod(steel,METAL,u,y,2.3,.75,l-3,0,0,0,.6);for(const s of [-1,1]){put(new T.TorusGeometry(1.1,.55,6,14,4.4),steel,METAL,u,y+s*(l/2-.4),2.3,0,0,s>0?2.5:-.65)}}
 function hammer(u,y){box(honey,UPRIGHT,u,y-1,2.5,1.2,12,1,.4);box(coral,PLAIN,u,y-5.4,2.5,1.5,4.4,1.3,.5);box(iron,METAL,u-.4,y+5.4,2.6,5.6,2.1,2,.4);rod(iron,METAL,u+2.8,y+5.4,2.6,1.25,1.2,0,0,PI/2);hook(u-1.6,y+3.8);hook(u+1.6,y+3.8)}
 function saw(u,y){
   const g=new T.Shape([[-9,-2.6],[8,.4],[8,2.8],[-9,2.8]].map(p=>new T.Vector2(...p)));put(new T.ExtrudeGeometry(g,{depth:.25,bevelEnabled:false}),steel,METAL,u,y,2.1)
   for(let i=0;i<13;i++)put(new T.ConeGeometry(.5,.8,4),steel,METAL,u-8+i*1.24,y-2.7+i*.22,2.2,0,0,PI)
   put(ring(2.6,.9),coral,PLAIN,u-10.4,y+.4,2.4);hook(u+5,y+3)
 }
 function pliers(u,y,c){for(const s of [-1,1]){box(c,PLAIN,u+s*1.1,y-2.6,2.4,.95,6.4,1,.4,0,0,s*.16);box(steel,METAL,u+s*.45,y+2.5,2.4,.95,4,.9,.3,0,0,-s*.1)}rod(iron,METAL,u,y+.5,2.7,.8,1,PI/2);hook(u,y-.6)}
 function clamp(u,y,h){rod(steel,METAL,u,y,2.2,.45,h);box(orange,METAL,u+1.4,y+h/2-.8,2.2,4.2,1.5,1.4,.4);box(orange,METAL,u+1.4,y-h*.18,2.2,4.2,1.5,1.4,.4);rod(walnut,UPRIGHT,u+2.8,y-h*.18-3,2.2,.7,4)}
 function radio(u,y,w){box(teal,PLAIN,u,y+4,w,13,8,5.4,1);box(cream,PLAIN,u,y+4,w+2.7,11.8,6.6,.2,.1);for(const k of [-1,1]){rod(iron,PLAIN,u+k*3.4,y+4,w+2.8,2.3,.4,PI/2);rod(copper,METAL,u+k*3.4,y+4,w+3,1,.4,PI/2)}box(0xffc27a,LAMP,u,y+6.2,w+2.9,2.6,1,.2);rod(steel,METAL,u+5,y+12,w-1,.2,9,0,0,-.4)}
 function deskLamp(u,y,w,c=orange){turned(iron,METAL,[[0,0],[3,0],[3,.6],[.8,1.2],[0,1.2]],u,y,w,18);rod(iron,METAL,u+1.8,y+5,w,.36,9,0,0,-.42);rod(iron,METAL,u,y+12,w,.36,9,0,0,.86);turned(c,METAL,[[0,2.8],[3.4,0],[3.8,0],[1.4,3.6],[1,3.8]],u-4.6,y+12,w+.8,20,.15,0,-.3);rod(0xffd9a0,LAMP,u-4.4,y+12.3,w+.8,2.2,.5);lamp(u-4.6,y+9.6,w+3,0xffa850,1.3)}
 function vise(u,y,w){rod(teal,METAL,u,y+.6,w,2.8,1.2);box(teal,METAL,u,y+2.6,w,4,3.4,5,.6);for(const s of [-1,1]){box(teal,METAL,u,y+5.6,w+s*2.2+(s>0?1:0),6.4,3.6,1.7,.4);box(steel,METAL,u,y+6.6,w+s*1.3+(s>0?1:0),6,1.5,.4)}rod(steel,METAL,u,y+4,w+5.4,.6,5,PI/2);rod(steel,METAL,u,y+4,w+7.2,.35,7,0,0,1.2)}
 function brushes(u,y,w){jar(u,y,w,mint,5.4,mint);for(const [i,c] of [coral,navy,mustard,cream].entries()){const a=i*1.6;rod(honey,UPRIGHT,u+sin(a)*1.1,y+8.6,w+cos(a)*.8,.42,6.4,0,0,-sin(a)*.2);box(c,PLAIN,u+sin(a)*1.9,y+12.6,w+cos(a)*.8,2.2,3,1,.3,0,0,-sin(a)*.2)}}

 // ---- North: workbench below two windows, pegboard in the middle -----------------------------------
 side(0,-S,0,()=>{
   const a=36,b=24,y=41,holes=[[-47,y,a,b],[47,y,a,b]]
   plain(2*S,holes)
   for(const [u] of holes){windowAt(u,y,a,b,{curtain:false,sill:3.2});panes.push([u,y,a/2,b/2]);box(mustard,CLOTH,u,y+b/2+.6,2.6,a+7,6.4,2.4,.8);for(let i=0;i<7;i++)box(i%2?coral:mustard,CLOTH,u-(a+7)/2+(i+.5)*(a+7)/7,y+b/2-3.2,2.7,(a+7)/7-.1,2.6,2.2,.8)}
   // It ends before the post under the beam.
   const t=bench(-S+2,S-11,22,[
     (u,v,w)=>{tires(u-4.9,v,w,3,4);tires(u+4.9,v,w,2,4)},(u,v,w)=>{carton(u-4,v,w,12,8,8);carton(u+6.4,v,w,7,5.6,7,.1)},
     (u,v,w)=>{for(let i=0;i<3;i++)tin(u-6.4+i*6.2,v,w);tin(u-3,v+5.7,w-1);},(u,v,w)=>{crate(u-4,v,w,11,7,mustard);jerry(u+7,v,w,coral,.95)},
     (u,v,w)=>{carton(u,v,w,16,9,8.4,0,coral)},(u,v,w)=>{crate(u+3,v,w,12,7,teal);spray(u-6,v,w);spray(u-8.8,v,w-1.4)}])
   peg(0,43,50,28)
   for(const [i,c] of [coral,mustard,teal,navy].entries())driver(-20+i*4.4,50-i*.2,c,1-.08*i)
   for(let i=0;i<5;i++)spanner(1+i*3.5,48.6-i*.3,12-i*1.4)
   hammer(21,49.2);saw(-10,36);pliers(6,36,coral);pliers(12,36,navy);clamp(20,36.95,9)
   // On the bench.
   vise(-26,t,8);radio(27,t,6);toyCar(-6,t+2.4,8,coral,1.5,.3);box(walnut,LYING,-6,t+1.2,8,14,2.2,8,.4);deskLamp(12,t,8.5,mustard);tapeRoll(17.7,t+.7,10.4);tapeRoll(17.9,t+1.9,10.2,mustard,.9);
   brushes(-38,t,5);for(let i=0;i<3;i++)tin(-49-i*6.2,t,6.4+(i%2)*2);spray(-44,t,8.6,teal);spray(-69,t,5,coral);spray(-72,t,6.6,mustard)
   plant(40.4,t,7.4,1,{spread:1.2});toyCar(53,t,8.2,teal,1.5,-.3);books(61,66.6,t,6.6,9);box(cream,PLAIN,-17,t+.15,9.4,9,.2,7,0,0,.3);box(tape,PLAIN,-17,t+.3,9.4,5,.1,.8,0,0,.3)
 })

 // ---- East: the tool chest, a rack for car bodies and a wall of trophies ------------------------------
 side(EAST,0,-PI/2,()=>{
   plain(2*S)
   // The big chest in two parts.
   const y=chest(-22,22,0,[4,4,5,6,8],coral,rust),q=chest(-21,21,y-.2,[3,3.4,4],coral,rust,false)
   box(coral,METAL,0,q+5,1.6,42,9.6,1.4,.5,-.1);box(cream,METAL,0,q+4.9,2.6,30,4.4,.3,.2,-.1);for(let i=0;i<5;i++)box([teal,mustard,navy,coral,mint][i],PLAIN,-11+i*5.5,q+4.9,2.9,4,2.6,.2,.2,-.1)
   tapeRoll(-15,q+.8,8);toyCar(4,q+.2,7,mustard,1.35,.25);jar(15,q,7,teal,5)
   // Bodies on a board, left. They wait for their coat of paint.
   peg(-48,42,40,24);for(let i=0;i<6;i++){const u=-61+(i%3)*13,v=47-floor(i/3)*11;hook(u-3,v-.6);hook(u+3,v-.6);toyCar(u,v,4.2,[teal,coral,mustard,navy,mint,orange][i],1.25)}
   const t=bench(-62,-26,19,[(u,v,w)=>{crate(u,v,w,12,7,coral)},(u,v,w)=>{tires(u-3,v,w,3,3.6);spray(u+5,v,w)}])
   for(const [i,c] of [teal,mustard,navy].entries()){box(c,PLAIN,-57+i*8.8,t+2.6,6.6,8,5.2,7,.5);box(cream,PLAIN,-57+i*8.8,t+2.8,10.2,4.4,1.8,.2)}
   deskLamp(-31,t,6,teal);tin(-57,t+5.2,6,coral,.8);tin(-39.4,t+5.2,6.4,teal,.8)
   // Trophies and a framed picture of the course, right.
   shelf(28,74,44);for(const [i,u] of [33,43,53,63].entries()){const k=[1.1,1.5,1.2,1][i];turned([copper,mustard,0xc9ced8,mustard][i],METAL,[[0,0],[2.2*k,0],[2.2*k,1.6*k],[.6*k,2.2*k],[.6*k,4*k],[2.8*k,6.4*k],[3*k,9*k],[2.6*k,9*k],[0,5*k]],u,44,5,18);for(const s of [-1,1])put(ring(1.5*k,.32*k,14),mustard,METAL,u+s*3.1*k,44+6.9*k,5)}
   frame(37,31,.6,15,11,(x,v,w)=>{box(teal,PLAIN,x,v-3,w,14,4,.1);box(orange,PLAIN,x+3.6,v+2,w,3,3,.1,0,0,0,.7);toyCar(x-1,v-3,w,coral,1)})
   frame(62,31,.6,18,12,(x,v,w)=>{for(let i=0;i<9;i++)for(let j=0;j<6;j++)if((i+j)%2)box(iron,PLAIN,x-8+i*2,v-5+j*2,w,2,2,.1)})
   // Compressor and a second bench.
   const r=bench(26,76,19,[(u,v,w)=>{rod(coral,METAL,u,v+4,w+.6,3.8,16,0,0,PI/2);rod(iron,METAL,u-4,v+9,w,2,3);box(mustard,METAL,u+3,v+9,w,6,3,4,.6);rod(cream,METAL,u+8.2,v+4,w+.6,1.4,.5,0,0,PI/2)},(u,v,w)=>{carton(u,v,w,15,8.6,8,0,teal)}])
   for(let i=0;i<4;i++)spray(30+i*2.8,r,5+(i%2)*2.4);tires(45,r,6,2,3.6);carton(56,r,6.4,9,7,7,.1,mustard);plant(68.4,r,7,.8,{spread:1.2,color:[0x6d9a3c,0x86ab48,0x4d7f38]})
 })

 // ---- West: a tall rack with boxes, a bicycle on the wall and a ladder -----------------------------------
 side(-S,0,PI/2,()=>{
   plain(2*S)
   const rack=(a,b,levels)=>{
     const top=levels.at(-1)
     for(const u of [a,(a+b)/2,b])for(const w of [1.4,GAP-1.6]){box(navy,METAL,u,(top+3)/2,w,1.3,top+3,1.3,.2)}
     for(const v of levels){box(steel,METAL,(a+b)/2,v-.6,GAP/2,b-a,1.2,GAP-2,.2);box(orange,METAL,(a+b)/2,v-.7,GAP-1.4,b-a,1.8,.7,.2)}
   }
   rack(-76,-8,[4,18,33]);rack(26,62,[4,18])
   carton(-68,4,6.6,13,11,9);jerry(-54,4,7,coral,1.05);jerry(-46,4,7,teal,1.05);tires(-36.2,4,7,4,4.4);tires(-25.2,4,7,3,4.4);crate(-14,4,7,11,8,mustard)
   carton(-66,18,6.6,16,9,9,.05,teal);for(let i=0;i<4;i++)tin(-52+i*6,18,7,[coral,mustard,teal,navy][i]);tin(-49,23.7,6.6,cream);tin(-43,23.7,6.8,coral);carton(-20,18,6.6,18,10,9,0,coral)
   carton(-67,33,6.6,15,10,9,-.06,mustard);carton(-50,33,6.6,12,8,9,.08);toyCar(-32,33,7,mustard,2,.25);box(teal,PLAIN,-15,37,6.6,12,8,8,.6);box(cream,PLAIN,-15,37.4,10.7,7,2.6,.2)
   // Shelves on the right hold the small things.
   crate(34,4,7,12,9,teal);tires(50,4,7,3,4.4);carton(58,4,6.6,5.6,8,8,0,navy)
   for(let i=0;i<4;i++){const u=31+i*8.8,c=[coral,teal,mustard,navy][i];box(c,PLAIN,u,22.2,6.8,8.6,8,8,.6);box(cream,PLAIN,u,22.4,10.9,4.6,2,.2)}
   books(30,46,26.4,6,8);toyCar(53.6,26.4,7,coral,1.6,-.25)
   // The bicycle: two wheels, a frame of tubes, on two hooks.
   {
     const y=46,w=4.4,C=teal,bar=(x0,y0,x1,y1,r=.62,c=C)=>{const l=Math.hypot(x1-x0,y1-y0);rod(c,METAL,(x0+x1)/2,(y0+y1)/2,w,r,l,0,0,Math.atan2(x0-x1,y1-y0))}
     for(const u of [37,63]){put(ring(9.4,.75,40),0x35333d,PLAIN,u,y,w);put(ring(8.6,.3,40),cream,METAL,u,y,w);rod(copper,METAL,u,y,w,1,2,PI/2);for(let i=0;i<9;i++)rod(steel,METAL,u,y,w,.1,17,0,0,i*PI/9)}
     bar(37,y,48.6,y-1);bar(37,y,46,y+11);bar(48.6,y-1,45.6,y+13);bar(46.2,y+10,59,y+11.5);bar(48.6,y-1,59.4,y+9.6);bar(63,y,58.6,y+14,.6,cream)
     rod(iron,METAL,48.6,y-1,w+1,2.3,.6,PI/2);bar(48.6,y-1,52,y-4.6,.4,iron);box(walnut,PLAIN,45,y+13.6,w,6.4,1.3,2.6,.6);bar(58.6,y+14,61,y+14.8,.5,iron);rod(walnut,PLAIN,61,y+14.8,w+1,.7,6,PI/2)
     for(const u of [41,60])rod(iron,METAL,u,y+11.3,2,.5,4,PI/2)
   }
   // A ladder leaning in the gap between the racks.
   for(const s of [-1,1])box(mustard,PLAIN,10+s*6.6,27,5.6,1.5,56,2.4,.3,-.12);for(let i=0;i<9;i++)rod(cream,METAL,10,4+i*5.9,8.4-i*.7,.7,13,0,0,PI/2)
   carton(21.3,0,8,6,6,7,.1)
   frame(-42,52,.6,40,8,(x,v,w)=>{box(teal,PLAIN,x,v,w,40,8,.1);for(let i=0;i<5;i++)toyCar(x-15+i*7.5,v-2.6,w-.6,[coral,cream,mustard,orange,cream][i],.75)})
 })

 // ---- South: the big door with its row of windows -------------------------------------------------------
 const door=()=>{
   const W=88,H=44,row=H/4
   box(pine,PLAIN,0,H/2,1.2,W+7,H+4,2.6,.4);box(cream,PLAIN,0,H+2.6,2.6,W+10,4,4,.8);for(const s of [-1,1])box(cream,PLAIN,s*(W/2+3),H/2,2.6,4,H,4,.6)
   for(let r=0;r<4;r++)for(let i=0;i<6;i++){
     const u=(i-2.5)*W/6,y=(r+.5)*row,glazed=r===2
     box(cream,PLAIN,u,y,3.2,W/6+.02,row-.5,2,.3);box(glazed?honey:0xd98a3c,PLAIN,u,y,4.2,W/6-3,row-3.4,.6,.4)
     if(glazed){put(new T.PlaneGeometry(W/6-4.6,row-5),0xffffff,GLASS,u,y,4.56);box(cream,PLAIN,u,y,4.7,.6,row-5,.3)}else box(0xf0a850,PLAIN,u,y,4.6,W/6-5,row-5.4,.4,.3)
   }
   for(const s of [-1,1]){rod(steel,METAL,s*(W/2-1),H/2,5,.6,H);box(iron,METAL,s*4,5.6,5,5,1.4,1.6,.4)}
   // Rails for it under the ceiling.
 }
 side(0,SOUTH,PI,()=>{
   plain(2*S);door()
   // Left: bins and brooms. Right: a stack of tires and a door to the house.
   for(const [u,c] of [[-61.6,mint]]){turned(c,PLAIN,[[0,0],[4.6,0],[5.4,14],[5.8,14],[5.8,15],[0,15]],u,0,7,20);turned(iron,PLAIN,[[5.9,0],[5.9,.8],[3,2.4],[.8,2.8],[0,2.8]],u,15,7,20)}
   rod(honey,UPRIGHT,-51.6,21,5,.55,36,-.08);box(orange,PLAIN,-51.6,3,7,6.4,4,2.6,.4);box(mustard,PLAIN,-51.6,1,7,6.8,2,3.2,.2)
   shelf(-68,-53.4,34);tin(-64.6,34,5,mustard);tin(-59,34,5,teal);spray(-55.1,34,5,coral)
   tires(56,0,7,5,5.4);tires(69,0,7,4,5.4);carton(69,12.4,7,10,7,8,.2)
   shelf(52,76,34);carton(57.7,34,5,10,7,7,0,navy);jar(65.2,34,5,mustard,6);plant(72,34,5.4,.56)
   frame(0,55,.6,60,6,(x,v,w)=>{for(let i=0;i<30;i++)for(let j=0;j<3;j++)if((i+j)%2)box(iron,PLAIN,x-29+i*2,v-2+j*2,w,2,2,.1)})
 })

 // ---- The second bay: north, below two more windows ------------------------------------------------------
 side(MID,-S,0,()=>{
   const a=36,b=24,y=41,holes=[[-47,y,a,b],[47,y,a,b]]
   plain(WING,holes)
   for(const [u] of holes){windowAt(u,y,a,b,{curtain:false,sill:3.2});panes.push([MID+u,y,a/2,b/2]);box(teal,CLOTH,u,y+b/2+.6,2.6,a+7,6.4,2.4,.8);for(let i=0;i<7;i++)box(i%2?mustard:teal,CLOTH,u-(a+7)/2+(i+.5)*(a+7)/7,y+b/2-3.2,2.8,(a+7)/7-.5,2.6,2.2,.9)}
   // Hubcaps from cars long gone, round a big clock.
   for(let i=0;i<8;i++){const t=i*PI/4+.2,u=17*cos(t),v=43+11*sin(t),c=pick([teal,coral,mustard,cream,navy]);turned(steel,METAL,[[4.2,0],[4,.2],[3.2,.8],[1.6,.9],[1.2,1.5],[0,1.6]],u,v,.4,34,PI/2);turned(c,METAL,[[3,.7],[2.9,1],[1.7,1.1]],u,v,.4,34,PI/2)}
   turned(cream,PLAIN,[[7.2,0],[7.2,.8],[6.8,1.3],[6.2,1],[0,1]],0,43,.3,48,PI/2);put(ring(6.9,.5,48),coral,METAL,0,43,1.5);for(let i=0;i<12;i++)box(iron,PLAIN,5.4*sin(i*PI/6),43+5.4*cos(i*PI/6),1.45,.4,i%3?1:1.8,.1,0,0,0,-i*PI/6)
   box(iron,PLAIN,1.1,44.4,1.7,.6,4,.2,.1,0,0,-.7);box(iron,PLAIN,-1.6,42.3,1.8,.45,5,.2,.1,0,0,1.2);rod(coral,METAL,0,43,1.7,.6,.5,PI/2)
   // Benches with a sink, tins, tires and boxes.
   const t=bench(-80,-26,22,[(u,v,w)=>{tires(u-6,v,w,3,4.6);tires(u+5,v,w,3,4.6)},(u,v,w)=>{for(let i=0;i<4;i++)tin(u-9.5+i*5.8,v,w)}]),q=bench(26,80,22,[(u,v,w)=>{crate(u-5,v,w,12,8,coral);jerry(u+7,v,w,mustard,.95)},(u,v,w)=>{carton(u-6,v,w,12,9,8,0,teal);tires(u+6.2,v,w,2,4.1)}])
   for(let i=0;i<4;i++)tin(-74+i*6.2,t,6.4+(i%2)*2);toyCar(-38,t,7,mustard,1.5,.3);brushes(-28.8,t,6);plant(-48.2,t,7,.8,{spread:1.2})
   toyCar(34,q,7,coral,1.6,-.2);vise(47,q,8);spray(56,q,6,teal);spray(59,q,7.4,coral);books(66,76,q,6.6,9)
   const c=chest(-20,20,0,[5,5,6,7],teal,pine);jerry(-10,c,7,coral,1);tapeRoll(2,c+.65,8);tapeRoll(2.2,c+1.85,7.8,mustard,.9);jar(12,c,7,mint,6)
 })
 // ---- South: the second door, with a wall of road signs beside it ---------------------------------------
 side(MID,SOUTH,PI,()=>{
   plain(WING);door()
   tires(-60,0,7,5,5.4);tires(-73,0,7,3,5.4);shelf(-79,-53,34);for(let i=0;i<4;i++)tin(-75+i*6,34,5)
   rod(navy,PLAIN,62,9,7,5.4,18);rod(cream,PLAIN,62,11,7,5.46,3);rod(navy,PLAIN,75,9,7,5.4,18);rod(orange,PLAIN,75,11,7,5.46,3);shelf(53,79,34);toyCar(61,34,5,teal,1.5,.2);carton(73,34,5,9,7,7,0,coral)
   for(const [u,v,c] of [[-64,50,mustard],[66,50,coral]]){box(c,METAL,u,v,.8,11,11,.7,1,0,0,PI/4);box(cream,METAL,u,v,1.1,8.6,8.6,.4,.6,0,0,PI/4);for(const s of [-1,1])box(iron,PLAIN,u+s*1.1,v+.6,1.5,1.2,4,.2,.2,0,0,s*.6)}
   frame(0,55,.6,50,6,(x,v,w)=>{box(coral,PLAIN,x,v,w,50,6,.1);for(let i=0;i<7;i++)toyCar(x-18+i*6,v-2,w-.6,pick([cream,mustard,teal]),.62)})
 })

 // ---- The hall's side walls: what a testing laboratory needs --------------------------------------------
 // A line of thin rods from point to point, on something flat.
 const curve=(points,w,c,r=.3,stuff=PLAIN)=>{for(let i=1;i<points.length;i++){const [a,b]=points[i-1],[p,q]=points[i];rod(c,stuff,(a+p)/2,(b+q)/2,w,r,hypot(p-a,q-b)+r,0,0,atan2(a-p,q-b))}}
 const steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 function clipboard(u,y,c){
   rod(steel,METAL,u,y+7.2,.6,.3,1.2,PI/2);box(walnut,UPRIGHT,u,y,.7,8.4,12,.8,.35);box(cream,PLAIN,u,y-.6,1.14,7,9.6,.16,.05);box(steel,METAL,u,y+5.3,1.4,4.2,1.5,.9,.3);rod(iron,METAL,u,y+6.2,1.4,.8,.5,PI/2)
   for(let i=0;i<4;i++){box(c,PLAIN,u-2.4,y+2.6-i*1.7,1.28,.9,.9,.12);box(0x9a8f86,PLAIN,u+.8,y+2.6-i*1.7,1.26,i%2?3.2:4.2,.35,.08)}
 }
 // Coil spring standing on its end.
 function spring(u,y,w,r,h,n,c){
   const wire=.36*r**.5;class Coil extends T.Curve{getPoint(t,p=new T.Vector3()){const a=t*n*2*PI,s=min(1,max(0,(t*n-.8)/(n-1.6)));return p.set(r*cos(a),wire+s*(h-2*wire),r*sin(a))}}
   put(new T.TubeGeometry(new Coil(),n*18,wire,7),c,METAL,u,y,w)
 }
 // An instrument with a round-cornered screen, a green trace on it, and knobs.
 function scope(u,y,w,c,wave){
   box(c,METAL,u,y+4.9,w,14,8.6,8,.8);for(const s of [-1,1])box(iron,PLAIN,u+s*5,y+.35,w,1.8,.7,6,.2)
   box(cream,METAL,u,y+4.9,w+4,12.8,7.4,.4,.15);box(0x173038,METAL,u-2.2,y+5,w+4.25,7.4,5.8,.3,.12)
   curve(steps(30,x=>[u-5.4+6.4*x,y+5+wave(x)*2.1]),w+4.4,0x74e0a0,.13,LAMP)
   for(let i=0;i<4;i++)rod([coral,mustard,navy,iron][i],PLAIN,u+(i%2?4.9:3),y+6.7-floor(i/2)*2.6,w+4.5,.72,.7,PI/2)
   box(orange,LAMP,u+4,y+2,w+4.25,1.6,.5,.2,.08);put(new T.TorusGeometry(2.4,.34,8,18,PI),iron,PLAIN,u,y+9.1,w)
 }
 // Brass weights in a row, each smaller than the one before.
 const weights=(u,y,w,n,k=1)=>{for(let i=0;i<n;i++){const s=k*(1-.15*i);turned(mustard,METAL,[[0,0],[1.8*s,0],[1.9*s,.2*s],[1.9*s,3*s],[1.6*s,3.4*s],[.6*s,3.6*s],[.5*s,4.3*s],[.9*s,4.7*s],[.8*s,5.3*s],[0,5.5*s]],u,y,w,20);u+=4*s}}
 // Five balls on threads. The first is about to fall.
 function cradle(u,y,w){
   box(walnut,LYING,u,y+.6,w,13,1.2,7,.3)
   for(const t of [-1,1]){for(const s of [-1,1])rod(steel,METAL,u+s*5.6,y+5.6,w+t*2.6,.26,9);rod(steel,METAL,u,y+10.1,w+t*2.6,.28,11.6,0,0,PI/2);for(const s of [-1,1])put(new T.SphereGeometry(.3,10,8),steel,METAL,u+s*5.7,y+10.1,w+t*2.6)}
   for(let i=0;i<5;i++){
     const top=u-3.6+i*1.8,a=i?0:.62,x=top-7*sin(a),v=y+10.1-7*cos(a);put(new T.SphereGeometry(.9,18,14),steel,METAL,x,v,w)
     for(const t of [-1,1])rod(cream,PLAIN,(top+x)/2,(y+10.1+v)/2,w+t*1.3,.06,hypot(7,2.6),t*.3557,0,-a)
   }
 }
 // Balance with a dial: a round face over a flat pan.
 function balance(u,y,w,c){
   box(c,METAL,u,y+1.4,w,9,2.8,7.4,.6);rod(c,METAL,u,y+4.4,w-1.6,1.2,4);turned(c,METAL,[[0,0],[4.2,0],[4.2,2],[0,2]],u,y+8.6,w-2.4,30,PI/2);rod(cream,PLAIN,u,y+8.6,w-.35,3.6,.2,PI/2)
   for(let i=0;i<9;i++){const a=-2.2+i*.55;box(iron,PLAIN,u+2.9*sin(a),y+8.6+2.9*cos(a),w-.2,.22,.8,.1,0,0,0,-a)}box(coral,PLAIN,u+.8,y+9.4,w-.12,.36,3.2,.1,0,0,0,-.8);rod(iron,METAL,u,y+8.6,w-.1,.5,.3,PI/2)
   turned(steel,METAL,[[0,0],[2.6,0],[3.6,.7],[3.5,.8],[2.5,.25],[0,.25]],u,y+2.9,w+1.5,24)
 }
 const DIGIT={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcfgd'}
 // Tall figures made of seven lit bars, the dark ones still to be seen.
 function figures(text,u,y,w,h=7){
   const a=h*.5,places={a:[0,h/2,1],g:[0,0,1],d:[0,-h/2,1],f:[-a/2,h/4],b:[a/2,h/4],e:[-a/2,-h/4],c:[a/2,-h/4]};u-=(text.length-1)*h*.4
   for(const t of text){
     if(t===':')for(const s of [-1,1])box(orange,LAMP,u,y+s*h*.2,w,h*.12,h*.12,.2,.05)
     else for(const [k,[x,v,flat]] of Object.entries(places)){const on=DIGIT[t].includes(k);box(on?orange:0x3a3034,on?LAMP:PLAIN,u+x,y+v,w,flat?a*.78:h*.12,flat?h*.12:h*.38,.2,.05)}
     u+=h*.8
   }
 }
 // West: lockers, the instrument bench under a giant stopwatch, and the tire rack.
 side(-S,HALL,PI/2,()=>{
   plain(LONG)
   {
     const a=33,n=4,s=6.2,h=39,d=9.4;box(pine,METAL,a+n*s/2,h/2+.8,d/2+.2,n*s+.6,h,d,.4);box(iron,PLAIN,a+n*s/2,.6,d/2,n*s-.6,1.8,d-1.4,.2)
     for(let i=0;i<n;i++){
       const u=a+(i+.5)*s;box(i===2?mustard:teal,METAL,u,h/2+1,d+.3,s-.5,h-1.8,.8,.25)
       for(const v of [h-4,7])for(let k=0;k<4;k++)box(iron,PLAIN,u,v-k*1.1,d+.72,3.2,.4,.12,.05)
       box(cream,PLAIN,u,h-9.6,d+.75,2.8,1.8,.16,.06);box(steel,METAL,u+1.9,h/2+1,d+1,.7,3.4,.8,.25);if(i!==1){put(new T.TorusGeometry(.5,.14,6,14,PI),steel,METAL,u+1.9,h/2-1.2,d+1.2);box(mustard,METAL,u+1.9,h/2-2,d+1.2,1.4,1.3,.7,.2)}
     }
     carton(a+7,h+1.3,5,11,6.4,7.4,.06,coral);tapeRoll(a+17,h+2,5.4,tape,1.2);tapeRoll(a+17.2,h+3.5,5.2,mustard,1.1);jar(a+22,h+1.3,5,mint,5)
   }
   const t=bench(-20,30,20,[(u,v,w)=>{carton(u-4,v,w,11,8,8,0,mustard);jerry(u+7,v,w,teal,.9)},(u,v,w)=>{crate(u-5,v,w,12,7,navy);tires(u+5.6,v,w,2,3.6)}])
   scope(-11.5,t,5,teal,x=>sin(x*14)*(1-.75*x));cradle(4.7,t,6.6);balance(16.5,t,6.4,coral);weights(22.8,t,9.6,2,.8);deskLamp(27,t,4.4,mustard)
   clipboard(-14.6,42,coral);clipboard(-4.4,42,teal);clipboard(26,45,mustard)
   // The stopwatch: a crown, two buttons and a hand that stopped at twelve seconds.
   {
     const u=11.5,y=44.4;turned(copper,METAL,[[8.6,0],[8.9,.6],[8.9,1.6],[8.2,2.3],[7.5,2],[7.4,1.2],[0,1.2]],u,y,.2,52,PI/2);rod(cream,PLAIN,u,y,1.5,7.45,.3,PI/2)
     rod(copper,METAL,u,y+9.4,1.4,1.1,1.6);rod(copper,METAL,u,y+10.8,1.4,1.7,1.6);for(const s of [-1,1])rod(coral,METAL,u+s*6.7,y+6.7,1.4,.9,2,0,0,-s*PI/4)
     for(let i=0;i<60;i++){const a=i*PI/30,l=i%5?.6:1.5;box(i%5?0x8a7f78:iron,PLAIN,u+(6.9-l/2)*sin(a),y+(6.9-l/2)*cos(a),1.72,i%5?.14:.36,l,.12,0,0,0,-a)}
     rod(0xd8c49a,PLAIN,u,y-3,1.7,1.7,.12,PI/2);box(iron,PLAIN,u,y-2.4,1.82,.24,1.3,.1);const a=1.26;box(coral,METAL,u+2.2*sin(a),y+2.2*cos(a),2,.5,7.4,.24,.1,0,0,-a);rod(iron,METAL,u,y,2.1,.7,.5,PI/2)
   }
   // Tires stand in rows between two rails.
   {
     const a=-47.5,b=-22.9,rows=[3,18.5,34]
     for(const u of [a,b])for(const w of [1.6,11.4])box(orange,METAL,u,22.6,w,1.4,46,1.4,.25);for(const u of [a,b])box(orange,METAL,u,45.4,6.5,1.4,1.4,11,.25)
     for(const [j,v] of rows.entries()){
       for(const w of [3.2,9.8])rod(steel,METAL,(a+b)/2,v,w,.6,b-a,0,0,PI/2)
       for(let i=0;i<5;i++){if(j===2&&i===2)continue;const r=j===1?4.9:5.6,u=a+3.4+i*4.45,y=v+((r+.6)**2-10.9)**.5;put(ring(r*.74,r*.27),0x35333d,PLAIN,u,y,6.5,0,PI/2);rod([cream,orange,teal,mustard][(i>>1)+j&3],METAL,u,y,6.5,r*.5,r*.36,0,0,PI/2);rod(iron,METAL,u,y,6.5,r*.16,r*.42,0,0,PI/2)}
       box(cream,PLAIN,(a+b)/2,v-1.6,11.6,8,2.4,.4,.15);box([coral,teal,mustard][j],PLAIN,(a+b)/2-2.4,v-1.6,11.85,1.6,1.4,.12,.05)
     }
   }
 })
 // East: a ball on a slope, springs under the timer board, and gas bottles.
 side(EAST,HALL,-PI/2,()=>{
   plain(LONG)
   {
     // The slope lies on three brackets. A quarter circle at its foot tells the angle.
     const p=[-55,47.5],q=[-23,27.5],l=hypot(q[0]-p[0],q[1]-p[1]),a=atan2(q[1]-p[1],q[0]-p[0]),at=(t,up=0)=>[p[0]+(q[0]-p[0])*t-sin(a)*up,p[1]+(q[1]-p[1])*t+cos(a)*up]
     box(honey,LYING,(p[0]+q[0])/2,(p[1]+q[1])/2,4.4,l,1.3,6.4,.3,0,0,a);for(const w of [1.5,7.3])box(walnut,LYING,...at(.5,.9),w,l,1,.6,.2,0,0,a);box(coral,PLAIN,...at(.992,1.4),4.4,.8,3,6,.25,0,0,a)
     for(let i=1;i<12;i++)box(i%3?cream:coral,PLAIN,...at(i/12,.7),4.4,.36,.12,i%3?3:5,0,0,0,a)
     for(const t of [.1,.5,.9]){const [u,y]=at(t,-.6);box(iron,METAL,u,y-2.4,.6,1.1,5.4,.8,.2);box(iron,METAL,u,y-.5,3.8,1.1,.7,6.6,.2)}
     const [u,y]=at(.24,2.75);put(new T.SphereGeometry(2.1,28,20),steel,METAL,u,y,4.4)
     const [x,v]=[q[0]+1,q[1]-1.6],g=new T.Shape();g.moveTo(0,0);g.absarc(0,0,12,PI/2,PI);g.lineTo(0,0)
     put(new T.ExtrudeGeometry(g,{depth:.5,bevelSize:.15,bevelThickness:.15,bevelSegments:2,curveSegments:24}),cream,PLAIN,x,v,.15);for(let i=0;i<=9;i++){const b=PI/2+i*PI/18,k=i%3?1.2:2.2;box(i%3?navy:coral,PLAIN,x+(11.4-k/2)*cos(b),v+(11.4-k/2)*sin(b),.85,k,.3,.12,0,0,0,b)}
     const y2=chest(-53,-28,0,[5,6,7],teal,pine,true,GAP-3.8);jar(-48,y2,7,coral,4.4);tapeRoll(-41,y2+.7,8);tapeRoll(-40.8,y2+2,7.8,mustard,.9)
   }
   // Springs from soft to stiff.
   const t=bench(-18,24,19,[(u,v,w)=>{for(let i=0;i<3;i++)tin(u-6+i*6,v,w)},(u,v,w)=>{carton(u,v,w,14,8.4,8,0,coral)}])
   for(const [i,[r,h,n,c]] of [[2.7,11,6,coral],[2.4,9.6,7,mustard],[2.1,8.2,8,teal],[1.8,6.8,8,navy],[1.5,5.4,8,orange]].entries()){const u=[-14,-7.2,-1,4.6,9.6][i];rod(walnut,UPRIGHT,u,t+.4,7,r+.8,.8);spring(u,t+.8,7,r,h,n,c)}
   weights(14.6,t,7,3,.95)
   box(iron,PLAIN,3,50,1.3,36,11.6,2.2,.6);box(mustard,METAL,3,50,1,38,13.6,1.4,.7);figures('12:48',3,50,2.45,7.6);for(const s of [-1,1])rod(s<0?coral:mint,LAMP,3+s*15.4,50,2.4,.8,.3,PI/2)
   // Two graphs: speed over time, and a spring's swing dying away.
   for(const [u,c,f] of [[-7,coral,x=>1-Math.exp(-3.2*x)],[13,teal,x=>.5+.5*cos(x*17)*Math.exp(-2.6*x)]])frame(u,36.4,.6,15,8.6,(x,v,w)=>{
     for(let i=1;i<7;i++)box(0xd8c8a4,PLAIN,x-6.6+i*2,v,w,.12,7.4,.1);for(let i=1;i<4;i++)box(0xd8c8a4,PLAIN,x,v-3.6+i*2,w+.01,13.4,.12,.1)
     curve([[x-6.4,v+3.5],[x-6.4,v-3.5],[x+6.5,v-3.5]],w+.08,iron,.16);curve(steps(26,k=>[x-6.4+12.4*k,v-3.3+6*f(k)]),w+.14,c,.24)
   })
   // Gas bottles, held by a chain to a rail, and manuals above.
   for(const [i,c] of [teal,coral,mustard].entries()){const u=31.5+i*7;turned(c,METAL,[[0,0],[2.8,0],[3,.4],[3,21],[2.6,23],[1.4,24.6],[1.1,25.2],[1.1,26.4],[0,26.4]],u,0,4.6,24);rod(cream,PLAIN,u,16,4.6,3.05,2.4);rod(steel,METAL,u,27.2,4.6,.7,2);rod(iron,METAL,u,28.4,4.6,1.5,.7)}
   box(navy,METAL,38.5,12,1,23,2,1.4,.4);box(navy,METAL,38.5,12,7.9,23,.9,.4,.15);for(const s of [-1,1])box(navy,METAL,38.5+s*11.2,12,4.4,.6,.9,7.2,.15)
   shelf(28,50,36);books(29.4,38.6,36,5,9);toyCar(45,36,5,coral,1.35,.2)
 })


 // ---- Floor round the mat, ceiling, shop lamps ----------------------------------------------------------
 middle(()=>{
   const X=(EAST-S)/2,W=EAST+S,DEEP=SOUTH+S,Z=(SOUTH-S)/2
   // The concrete shows round the painted floors only: under them it would flicker from afar.
   {const x0=-62,x1=bay.x1-1,z0=-61,z1=hall.z1-1,m=(z0+z1)/2;box(0xb0a197,PLAIN,X,-.9,(z0-S-1)/2,W+2,1,z0+S+1);box(0xb0a197,PLAIN,X,-.9,(z1+SOUTH+1)/2,W+2,1,SOUTH+1-z1);box(0xb0a197,PLAIN,(x0-S-1)/2,-.9,m,x0+S+1,1,z1-z0);box(0xb0a197,PLAIN,(x1+EAST+1)/2,-.9,m,EAST+1-x1,1,z1-z0)}
   box(0xc9b9a4,PLAIN,X,TOP+.6,Z,W+4,1.2,DEEP+4)
   // Up to the underside of its beam.
   const post=(x,z,h=TOP-10.3)=>{box(walnut,UPRIGHT,x,h/2,z,5,h,5,.5);box(orange,PLAIN,x,5,z,5.5,1.6,5.5,.3);box(cream,PLAIN,x,7.4,z,5.5,1.6,5.5,.3)}
   // The beam between the bays, on a post at each wall.
   box(walnut,LYING,S-7,TOP-6,Z,5,7,DEEP,.5);post(S-7,5-S,TOP-9.5);post(S-7,SOUTH-5,TOP-9.5)
   // The header where the hall begins, across that beam. Irons hold both to the ceiling.
   box(walnut,LYING,X,TOP-6.6,HEAD,W,7.4,4.6,.5);post(4-S,HEAD);post(EAST-4,HEAD)
   for(const [x,s] of [[4-S,1],[EAST-4,-1]])box(walnut,UPRIGHT,x+s*6.2,TOP-14,HEAD,2.8,15,2.8,.4,0,0,-s*.8)
   for(const x of [-S/2,0,S-7,MID-20,MID+30]){box(iron,METAL,x,TOP-5,HEAD,2.2,11.4,5.2,.3);for(const s of [-1,1])for(const y of [-9,-4])rod(steel,METAL,x,TOP+y,HEAD+s*2.7,.45,.4,PI/2)}
   for(let i=0;i<13;i++)box(honey,LYING,X,TOP-2,-S+(i+.5)*2*S/7,W,4.4,3,.3)
   for(const [x,z] of shop){
     const y=TOP-15
     for(const s of [-1,1])rod(iron,PLAIN,x+s*8,(TOP+y)/2,z,.18,TOP-y)
     box(pine,METAL,x,y,z,23,1.4,3,.5);for(const s of [-1,1])box(pine,METAL,x,y-1.2,z+s*2.5,23,.5,4,.2,s*.55);box(0xffe2ae,LAMP,x,y-1.5,z,21,1,1.5,.4)
     lamp(x,y-4,z,0xffb868,1.15)
   }
   for(const [x,z] of long){
     const y=TOP-12.5
     for(const s of [-1,1])for(const t of [-8,8])rod(iron,PLAIN,x+s*12.5+t,(TOP+y)/2,z,.18,TOP-y)
     box(iron,METAL,x,y+.7,z,46,.7,1.2,.2)
     for(const s of [-1,1]){const u=x+s*12.5;box(pine,METAL,u,y,z,23,1.4,3,.5);for(const t of [-1,1])box(pine,METAL,u,y-1.2,z+t*2.5,23,.5,4,.2,t*.55);box(0xffe2ae,LAMP,u,y-1.5,z,21,1,1.5,.4)}
     lamp(x,y-4,z,0xffb868,1.75)
   }
 })
 return finish(scene,{sun:[.3,.34,-1],windows:['z',-S],low:0xa48a84,high:0x9a9cc8})
}
