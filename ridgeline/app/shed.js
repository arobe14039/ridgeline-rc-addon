// The garage round the Proving Ground: a workbench under a window, pegboard with
// tools, a rack full of boxes, a tool chest and the big door. The furniture fills
// the strip between the barrier and the wall. Shapes and light: roomkit.js.
import * as T from './node_modules/three/build/three.module.js'
import {roomKit,PLAIN,UPRIGHT,LYING,LAMP,GLASS,CARD,CLOTH,METAL,honey,walnut,teal,cream,terracotta,copper,iron,tape,orange} from './roomkit.js'
import {bay} from './bay.js'
const {PI,sin,cos,abs,min,max,round,floor}=Math
export const HALF=64,GAP=14,TOP=62
const S=HALF+GAP
// The second bay lies behind a beam in the east.
const EAST=bay.x1+GAP,WING=EAST-S,MID=(EAST+S)/2
const navy=0x2f4a7c,mustard=0xe0a02e,coral=0xd9583a,mint=0x7fae94,steel=0xb9bcc6,rust=0x8f3220,pine=0x1f5c5c
// Shop lamps over the mat: x, z. They hang in rows, long side along x.
const shop=[[-40,-34],[0,-34],[40,-34],[-40,22],[0,22],[40,22],[104,-42],[186,-42],[104,42],[186,42]]
export const lampPools=shop.map(([x,z])=>[x,z,25])

const ring=(r,t,k=40)=>new T.TorusGeometry(r,t,14,k)
export function shed(scene){
 const {rand,pick,panes,put,box,rod,turned,lamp,side,middle,finish,books,plant,frame,plain,windowAt,jar,toyCar}=roomKit({x0:-S,x1:EAST,z0:-S,z1:S,FLOOR:-.4,TOP,wallColor:0xa9b7a4,curtains:[mustard,coral],seed:4711})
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
 function chest(a,b,y,rows,c,shade,wheels=true){
   const H=rows.reduce((s,h)=>s+h,0)+1.6,W=b-a,d=GAP-2.2;let v=y+(wheels?2.6:.2)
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
   const a=36,b=24,y=41,holes=[[-49,y,a,b],[49,y,a,b]]
   plain(2*S,holes)
   for(const [u] of holes){windowAt(u,y,a,b,{curtain:false});panes.push([u,y,a/2,b/2]);box(mustard,CLOTH,u,y+b/2+.6,2.6,a+7,6.4,2.4,.8);for(let i=0;i<7;i++)box(i%2?coral:mustard,CLOTH,u-(a+7)/2+(i+.5)*(a+7)/7,y+b/2-3.2,2.7,(a+7)/7-.1,2.6,2.2,.8)}
   const t=bench(-S+2,S-2,22,[
     (u,v,w)=>{tires(u-5,v,w,3,4.6);tires(u+5,v,w,2,4.4)},(u,v,w)=>{carton(u-4,v,w,12,8,8);carton(u+7,v,w,7,5.6,7,.1)},
     (u,v,w)=>{for(let i=0;i<3;i++)tin(u-6.4+i*6.2,v,w);tin(u-3,v+5.7,w-1);},(u,v,w)=>{crate(u-4,v,w,11,7,mustard);jerry(u+7,v,w,coral,.95)},
     (u,v,w)=>{carton(u,v,w,16,9,8.4,0,coral)},(u,v,w)=>{crate(u+3,v,w,12,7,teal);spray(u-6,v,w);spray(u-8.8,v,w-1.4)}])
   peg(0,43,50,28)
   for(const [i,c] of [coral,mustard,teal,navy].entries())driver(-20+i*4.4,50-i*.2,c,1-.08*i)
   for(let i=0;i<5;i++)spanner(1+i*3.5,49.4-i*.7,14-i*1.6)
   hammer(21,47.6);saw(-10,36);pliers(6,36,coral);pliers(12,36,navy);clamp(20,35,11)
   // On the bench.
   vise(-26,t,8);radio(27,t,6);toyCar(-6,t+2.4,8,coral,1.5,.3);box(walnut,LYING,-6,t+1.2,8,14,2.2,8,.4);deskLamp(12,t,5,mustard);tapeRoll(19,t+.7,9.4);tapeRoll(19.3,t+1.9,9.2,mustard,.9);
   brushes(-38,t,5);for(let i=0;i<3;i++)tin(-49-i*6.2,t,6+(i%2)*2);spray(-44,t,8.6,teal);spray(-69,t,5,coral);spray(-72,t,6.6,mustard)
   plant(43,t,5,1,{spread:1.2});toyCar(56,t,7.6,teal,1.5,-.3);books(64,74,t,5,9);box(cream,PLAIN,-17,t+.15,9.4,9,.2,7,0,0,.3);box(tape,PLAIN,-17,t+.3,9.4,5,.1,.8,0,0,.3)
 })

 // ---- East: the tool chest, a rack for car bodies and a wall of trophies ------------------------------
 side(EAST,0,-PI/2,()=>{
   plain(2*S)
   // The big chest in two parts.
   const y=chest(-22,22,0,[4,4,5,6,8],coral,rust),q=chest(-21,21,y-.4,[3,3.4,4],coral,rust,false)
   box(coral,METAL,0,q+4.6,1.6,42,9.6,1.4,.5,-.1);box(cream,METAL,0,q+4.9,2.6,30,4.4,.3,.2,-.1);for(let i=0;i<5;i++)box([teal,mustard,navy,coral,mint][i],PLAIN,-11+i*5.5,q+4.9,2.9,4,2.6,.2,.2,-.1)
   spanner(-12,q+.7,1);tapeRoll(-15,q+.8,8);toyCar(4,q+.2,7,mustard,1.35,.25);jar(15,q,7,teal,5)
   // Bodies on a board, left. They wait for their coat of paint.
   peg(-48,42,40,24);for(let i=0;i<6;i++){const u=-61+(i%3)*13,v=47-floor(i/3)*11;hook(u-3,v-.6);hook(u+3,v-.6);toyCar(u,v,4.2,[teal,coral,mustard,navy,mint,orange][i],1.25)}
   const t=bench(-76,-26,19,[(u,v,w)=>{crate(u,v,w,14,7,coral)},(u,v,w)=>{tires(u-3,v,w,3,3.6);spray(u+6,v,w)}])
   for(const [i,c] of [teal,mustard,navy,coral].entries()){box(c,PLAIN,-70+i*9,t+2.6,6.6,8,5.2,7,.5);box(cream,PLAIN,-70+i*9,t+2.8,10.2,4.4,1.8,.2)}
   deskLamp(-31,t,6,teal);tin(-70,t+5.2,6,coral,.8);tin(-52,t+5.2,6.4,teal,.8)
   // Trophies and a framed picture of the course, right.
   shelf(28,74,44);for(const [i,u] of [33,43,53,63].entries()){const k=[1.1,1.5,1.2,1][i];turned([copper,mustard,0xc9ced8,mustard][i],METAL,[[0,0],[2.2*k,0],[2.2*k,1.6*k],[.6*k,2.2*k],[.6*k,4*k],[2.8*k,6.4*k],[3*k,9*k],[2.6*k,9*k],[0,5*k]],u,44,5,18);for(const s of [-1,1])put(ring(1.5*k,.32*k,14),mustard,METAL,u+s*3.1*k,44+6.9*k,5)}
   frame(37,32,.6,15,11,(x,v,w)=>{box(teal,PLAIN,x,v-3,w,14,4,.1);box(orange,PLAIN,x+3.6,v+2,w,3,3,.1,0,0,0,.7);toyCar(x-1,v-3,w,coral,1)})
   frame(62,32,.6,18,12,(x,v,w)=>{for(let i=0;i<9;i++)for(let j=0;j<6;j++)if((i+j)%2)box(iron,PLAIN,x-8+i*2,v-5+j*2,w,2,2,.1)})
   // Compressor and a second bench.
   const r=bench(26,76,19,[(u,v,w)=>{rod(coral,METAL,u,v+4,w+.6,3.8,16,0,0,PI/2);rod(iron,METAL,u-4,v+9,w,2,3);box(mustard,METAL,u+3,v+9,w,6,3,4,.6);rod(cream,METAL,u+8.2,v+4,w+.6,1.4,.5,0,0,PI/2)},(u,v,w)=>{carton(u,v,w,15,8.6,8,0,teal)}])
   for(let i=0;i<4;i++)spray(31+i*3.2,r,5+(i%2)*2.4);tires(50,r,6,2,3.6);carton(62,r,6,10,7,7,.1,mustard);plant(72,r,5,.9,{spread:1.2,color:[0x6d9a3c,0x86ab48,0x4d7f38]})
 })

 // ---- West: a tall rack with boxes, a bicycle on the wall and a ladder -----------------------------------
 side(-S,0,PI/2,()=>{
   plain(2*S)
   const rack=(a,b,levels)=>{
     const top=levels.at(-1)
     for(const u of [a,(a+b)/2,b])for(const w of [1.4,GAP-1.6]){box(navy,METAL,u,(top+3)/2,w,1.3,top+3,1.3,.2)}
     for(const v of levels){box(steel,METAL,(a+b)/2,v-.6,GAP/2,b-a,1.2,GAP-2,.2);box(orange,METAL,(a+b)/2,v-.7,GAP-1.4,b-a,1.8,.7,.2)}
   }
   rack(-76,-8,[4,18,33]);rack(26,76,[4,18])
   carton(-68,4,6.6,13,11,9);jerry(-54,4,7,coral,1.05);jerry(-46,4,7,teal,1.05);tires(-35,4,7,4,4.7);tires(-24,4,7,3,4.7);crate(-14,4,7,11,8,mustard)
   carton(-66,18,6.6,16,9,9,.05,teal);for(let i=0;i<4;i++)tin(-52+i*6,18,7,[coral,mustard,teal,navy][i]);tin(-49,23.7,6.6,cream);tin(-43,23.7,6.8,coral);carton(-20,18,6.6,18,10,9,0,coral)
   carton(-67,33,6.6,15,10,9,-.06,mustard);carton(-50,33,6.6,12,8,9,.08);toyCar(-32,33,7,mustard,2,.25);box(teal,PLAIN,-15,37,6.6,12,8,8,.6);box(cream,PLAIN,-15,37.4,10.7,7,2.6,.2)
   // Shelves on the right hold the small things.
   crate(34,4,7,13,9,teal);tires(51,4,7,3,5);carton(67,4,6.6,14,10,9,0,navy)
   for(let i=0;i<5;i++){const u=31+i*9.4,c=[coral,teal,mustard,navy,mint][i];box(c,PLAIN,u,22.2,6.8,8.6,8,8,.6);box(cream,PLAIN,u,22.4,10.9,4.6,2,.2)}
   books(30,46,26.4,6,8);toyCar(58,26.4,7,coral,1.6,-.25)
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
   carton(18.4,0,8,7,6,8,.15)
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
 side(0,S,PI,()=>{
   plain(2*S);door()
   // Left: bins and brooms. Right: a stack of tires and a door to the house.
   for(const [u,c] of [[-70,mint],[-58,coral]]){turned(c,PLAIN,[[0,0],[4.6,0],[5.4,14],[5.8,14],[5.8,15],[0,15]],u,0,7,20);turned(iron,PLAIN,[[5.9,0],[5.9,.8],[3,2.4],[.8,2.8],[0,2.8]],u,15,7,20)}
   rod(honey,UPRIGHT,-50,21,5,.55,36,-.08);box(orange,PLAIN,-50,3,7,8,4,2.6,.4);box(mustard,PLAIN,-50,1,7,8.4,2,3.2,.2)
   shelf(-76,-52,34);tin(-71,34,5,mustard);tin(-64,34,5,teal);spray(-58,34,5,coral)
   tires(56,0,7,5,5.4);tires(69,0,7,4,5.4);carton(69,12.4,7,10,7,8,.2)
   shelf(52,76,34);carton(58,34,5,10,7,7,0,navy);jar(67,34,5,mustard,6);plant(73,34,5,.7)
   frame(0,55,.6,60,6,(x,v,w)=>{for(let i=0;i<30;i++)for(let j=0;j<3;j++)if((i+j)%2)box(iron,PLAIN,x-29+i*2,v-2+j*2,w,2,2,.1)})
 })

 // ---- The second bay: north, below two more windows ------------------------------------------------------
 side(MID,-S,0,()=>{
   const a=36,b=24,y=41,holes=[[-47,y,a,b],[47,y,a,b]]
   plain(WING,holes)
   for(const [u] of holes){windowAt(u,y,a,b,{curtain:false});panes.push([MID+u,y,a/2,b/2]);box(teal,CLOTH,u,y+b/2+.6,2.6,a+7,6.4,2.4,.8);for(let i=0;i<7;i++)box(i%2?mustard:teal,CLOTH,u-(a+7)/2+(i+.5)*(a+7)/7,y+b/2-3.2,2.8,(a+7)/7-.5,2.6,2.2,.9)}
   // Hubcaps from cars long gone, round a big clock.
   for(let i=0;i<8;i++){const t=i*PI/4+.2,u=17*cos(t),v=43+11*sin(t),c=pick([teal,coral,mustard,cream,navy]);turned(steel,METAL,[[4.2,0],[4,.2],[3.2,.8],[1.6,.9],[1.2,1.5],[0,1.6]],u,v,.4,34,PI/2);turned(c,METAL,[[3,.7],[2.9,1],[1.7,1.1]],u,v,.4,34,PI/2)}
   turned(cream,PLAIN,[[7.2,0],[7.2,.8],[6.8,1.3],[6.2,1],[0,1]],0,43,.3,48,PI/2);put(ring(6.9,.5,48),coral,METAL,0,43,1.5);for(let i=0;i<12;i++)box(iron,PLAIN,5.4*sin(i*PI/6),43+5.4*cos(i*PI/6),1.45,.4,i%3?1:1.8,.1,0,0,0,-i*PI/6)
   box(iron,PLAIN,1.1,44.4,1.7,.6,4,.2,.1,0,0,-.7);box(iron,PLAIN,-1.6,42.3,1.8,.45,5,.2,.1,0,0,1.2);rod(coral,METAL,0,43,1.7,.6,.5,PI/2)
   // Benches with a sink, tins, tires and boxes.
   const t=bench(-80,-26,22,[(u,v,w)=>{tires(u-6,v,w,3,4.6);tires(u+5,v,w,3,4.6)},(u,v,w)=>{for(let i=0;i<4;i++)tin(u-8+i*5.8,v,w)}]),q=bench(26,80,22,[(u,v,w)=>{crate(u-5,v,w,12,8,coral);jerry(u+7,v,w,mustard,.95)},(u,v,w)=>{carton(u-4,v,w,13,9,8,0,teal);tires(u+8,v,w,2,4.2)}])
   for(let i=0;i<4;i++)tin(-72+i*6.4,t,6+(i%2)*2);toyCar(-38,t,7,mustard,1.5,.3);brushes(-30,t,6);plant(-47,t,5,.9,{spread:1.2})
   toyCar(34,q,7,coral,1.6,-.2);vise(47,q,8);spray(56,q,6,teal);spray(59,q,7.4,coral);books(66,76,q,5,9)
   chest(-20,20,0,[5,5,6,7],teal,pine);jerry(-10,26.2,7,coral,1);tapeRoll(2,27.4,8);tapeRoll(2.2,28.7,7.8,mustard,.9);jar(12,26.1,7,mint,6)
 })
 // ---- South: the second door, with a wall of road signs beside it ---------------------------------------
 side(MID,S,PI,()=>{
   plain(WING);door()
   tires(-60,0,7,5,5.4);tires(-73,0,7,3,5.4);shelf(-79,-53,34);for(let i=0;i<4;i++)tin(-75+i*6,34,5)
   rod(navy,PLAIN,62,9,7,5.4,18);rod(cream,PLAIN,62,11,7,5.46,3);rod(navy,PLAIN,75,9,7,5.4,18);rod(orange,PLAIN,75,11,7,5.46,3);shelf(53,79,34);toyCar(61,34,5,teal,1.5,.2);carton(73,34,5,9,7,7,0,coral)
   for(const [u,v,c] of [[-64,50,mustard],[66,50,coral]]){box(c,METAL,u,v,.8,11,11,.7,1,0,0,PI/4);box(cream,METAL,u,v,1.1,8.6,8.6,.4,.6,0,0,PI/4);for(const s of [-1,1])box(iron,PLAIN,u+s*1.1,v+.6,1.5,1.2,4,.2,.2,0,0,s*.6)}
   frame(0,55,.6,50,6,(x,v,w)=>{box(coral,PLAIN,x,v,w,50,6,.1);for(let i=0;i<7;i++)toyCar(x-18+i*6,v-2,w-.6,pick([cream,mustard,teal]),.62)})
 })

 // ---- Floor round the mat, ceiling, shop lamps ----------------------------------------------------------
 middle(()=>{
   const X=(EAST-S)/2,W=EAST+S
   // The concrete shows round the painted floors only: under them it would flicker from afar.
   {const x0=-62,x1=bay.x1-1,z=61;for(const s of [-1,1])box(0xb0a197,PLAIN,X,-.9,s*(S+1+z)/2,W+2,1,S+1-z);box(0xb0a197,PLAIN,(x0-S-1)/2,-.9,0,x0+S+1,1,2*z);box(0xb0a197,PLAIN,(x1+EAST+1)/2,-.9,0,EAST+1-x1,1,2*z)}
   box(0xc9b9a4,PLAIN,X,TOP+.6,0,W+4,1.2,2*S+4)
   // The beam between the bays, on a post at each wall.
   box(walnut,LYING,S-7,TOP-6,0,5,7,2*S,.5);for(const s of [-1,1]){box(walnut,UPRIGHT,S-7,TOP/2-3,s*(S-5),5,TOP-6,5,.5);box(orange,PLAIN,S-7,5,s*(S-5),5.5,1.6,5.5,.3);box(cream,PLAIN,S-7,7.4,s*(S-5),5.5,1.6,5.5,.3)}
   for(let i=0;i<7;i++)box(honey,LYING,X,TOP-2,-S+(i+.5)*2*S/7,W,4.4,3,.3)
   for(const [x,z] of shop){
     const y=TOP-15
     for(const s of [-1,1])rod(iron,PLAIN,x+s*8,(TOP+y)/2,z,.18,TOP-y)
     box(pine,METAL,x,y,z,23,1.4,3,.5);for(const s of [-1,1])box(pine,METAL,x,y-1.2,z+s*2.5,23,.5,4,.2,s*.55);box(0xffe2ae,LAMP,x,y-1.5,z,21,1,1.5,.4)
     lamp(x,y-4,z,0xffb868,1.15)
   }
 })
 return finish(scene,{sun:[.3,.34,-1],windows:['z',-S],low:0xa48a84,high:0x9a9cc8})
}
