// Draws the games room: a green card table of a floor with a painted board game to
// race round, and shelves of games along the walls. Places and solid shapes come from
// gamesroom.js; what stands on the floor is drawn by gameprops.js.
import * as T from './node_modules/three/build/three.module.js'
import {picture,isLean} from './pictures.js'
import {grain,planks,pools} from './surface.js'
import {windows} from './lighting.js'
import {festoon,halos} from './evening.js'
import {furniture,GAP,TOP} from './nursery.js'
import {roomKit,PLAIN,UPRIGHT,LYING,LAMP,CARD,CLOTH,METAL,honey,walnut,teal,cream,terracotta,copper,iron} from './roomkit.js'
import {trackKit} from './trackkit.js'
import {layout,sections,hall,doorway,chessboard,flags,draughts,ramps} from './gamesroom.js'
import {gameProps} from './gameprops.js'
const {abs,min,max,sin,cos,PI,floor,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const {length,path}=layout
// The room's own walls: the furniture fills the strip up to where cars can be.
const X0=hall.x0-GAP,X1=hall.x1+GAP,Z0=hall.z0-GAP,Z1=hall.z1+GAP,MID=(X0+X1)/2
const plum=0x7a5380,mustard=0xe0a02e,coral=0xc94a34,navy=0x2f4a7c,baize=0x1f6a55,mint=0x7fae94,sofa=0x3f6f8c
export const inks=['#c8432f','#2f5f9c','#e2a02c','#3f8a5c','#8a4a7a']
// Green enamel lamps over the table, and the lights along the walls.
export const lamps=[[212,-96],[320,-96],[402,-57],[322,-57],[232,8],[285,70],[360,58],[401,30],[209,84],[180,-40],[176,20]]
const lampPools=lamps.map(([x,z],i)=>[x,z,i>8?21:27])

// ---- The walls and all along them ----------------------------------------------------
function walls(scene,moving){
 const kit=roomKit({x0:X0,x1:X1,z0:Z0,z1:Z1,FLOOR:0,TOP,wallColor:plum,wallKind:PLAIN,curtains:[coral,mustard],seed:91})
 const {box,rod,turned,lamp,panes,side,middle,finish,books,plant,frame,plain,windowAt,put,rand,toyCar,spot}=kit
 const colors=[coral,navy,mustard,teal,mint,plum],{knob,cubes,drawers,seat,shelf}=furniture(kit,[teal,mustard,coral,navy,mint,0x8a4a6b])
 const D=hall.z1,W=(X1-X0)/2,A=W-GAP,wide=Z1-Z0
 // Boards up to shoulder height, with a rail: [from, to] along the wall.
 const panels=(a,b)=>{
   const n=max(1,round((b-a)/7)),s=(b-a)/n
   for(let i=0;i<n;i++){box(walnut,UPRIGHT,a+(i+.5)*s,17,.35,s-.35,34,.9,.2);if(i%2)box(0x8f5a30,UPRIGHT,a+(i+.5)*s,18,.9,s-2.4,24,.5,.2)}
   box(honey,LYING,(a+b)/2,34.6,.9,b-a,1.6,2.4,.4)
 }
 // One low base under everything along a wall. Cars stop against its front.
 const base=(a,b)=>{box(walnut,LYING,(a+b)/2,1.7,GAP/2,b-a,3.4,GAP,.12);box(honey,LYING,(a+b)/2,3.5,GAP/2-.1,b-a,.5,GAP,.2)}
 // A box of a board game, seen from its end: a lid, a band and a mark on it.
 const names=5
 function game(u,y,w,a,h,c=colors[floor(rand()*5)],turn=0){
   const d=colors[(colors.indexOf(c)+2)%5]
   box(c,PLAIN,u,y+h/2,w,a,h,6.6,.22,0,turn);box(cream,PLAIN,u,y+h*.5,w+.06,a*.62,h*.56,6.6,.1,0,turn)
   const k=floor(rand()*names),m=min(a*.2,h*.19)
   if(k===0)for(const i of [-1,0,1])box(d,PLAIN,u+i*m*2.1,y+h/2,w+.12,m*1.5,m*1.5,6.62,.1,0,turn)
   else if(k===1)put(new T.CylinderGeometry(m*1.3,m*1.3,6.8,20).rotateX(PI/2),d,PLAIN,u,y+h/2,w,0,turn)
   else if(k===2)box(d,PLAIN,u,y+h/2,w+.12,a*.44,h*.2,6.62,.05,0,turn)
   else if(k===3)for(const i of [-1,1])put(new T.CylinderGeometry(m,m,6.8,4).rotateX(PI/2),d,PLAIN,u+i*m*1.4,y+h/2,w,0,turn)
   else put(new T.TorusGeometry(m*1.1,m*.4,6,18),d,PLAIN,u,y+h/2,w+3.35,0,turn)
   return y+h
 }
 const pile=(u,y,w,list)=>{for(const [a,h,c,t=0] of list)y=game(u+(rand()-.5)*.7,y,w,a,h,colors[c],t);return y}
 // A tall case for games, filled from top to bottom.
 function library(a,b,rows,h=11.5){
   const n=max(1,round((b-a)/17)),s=(b-a)/n,H=rows*h+2.4
   box(0x3a2320,PLAIN,(a+b)/2,H/2,.6,b-a,H,1);box(walnut,PLAIN,(a+b)/2,.8,GAP/2,b-a-.6,1.6,GAP-1)
   for(let i=0;i<=n;i++)box(walnut,UPRIGHT,a+i*s,H/2+.5,GAP/2,1.1,H-1,GAP-.2,.25)
   for(let r=0;r<=rows;r++)box(r===rows?honey:walnut,LYING,(a+b)/2,1.6+r*h,GAP/2+(r===rows?.25:0),b-a+(r===rows?1.6:0),r===rows?1.6:1,GAP+(r===rows?.6:-.4),.3)
   for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
     const u=a+(i+.5)*s,y=1.6+r*h+.5,k=(i*3+r*2+floor(abs(a)))%4,q=s-3
     if(k===0)pile(u,y,5,[[q,2.9,r%5],[q*.96,2.5,(r+2)%5],[q*.9,3,(r+i+1)%5]])
     else if(k===1){books(u-s/2+1.2,u+s*.05,y,4.8,h*.8);pile(u+s*.27,y,5,[[q*.42,3.4,(r+3)%5],[q*.4,3,(i+r)%5]])}
     else if(k===2){for(let j=0,v=u-q/2;v<u+q/2-1.8;j++){const t=2+rand()*1.5;box(colors[(j+i+r)%5],PLAIN,v+t/2,y+4.5,5,t-.14,9-(j%3)*.5,6.6,.2);box(cream,PLAIN,v+t/2,y+4.5,5.06,t*.6,4.2,6.6,.1);v+=t}}
     else{pile(u-q*.18,y,5,[[q*.62,3.6,(r+1)%5],[q*.58,2.4,(r+4)%5]]);turned(cream,METAL,[[0,0],[1.7,0],[1.7,.7],[.8,1.4],[.6,4],[1.2,4.4],[.7,5],[1.2,6],[0,7.2]],u+q*.33,y,5.4,14)}
   }
   return H+.8
 }
 // A picture on the wall: pieces of a game on a plain ground.
 const suits=(kind,c,u,v,w,k)=>{
   const s=new T.Shape()
   if(kind===0){s.moveTo(0,-1.1);s.bezierCurveTo(-1.6,.1,-1.05,1.2,0,.55);s.bezierCurveTo(1.05,1.2,1.6,.1,0,-1.1)}
   else if(kind===1){s.moveTo(0,-1.2);s.lineTo(.85,0);s.lineTo(0,1.2);s.lineTo(-.85,0)}
   else if(kind===2){s.moveTo(0,1.2);s.bezierCurveTo(-1.7,0,-.95,-1,-.18,-.35);s.lineTo(-.45,-1.1);s.lineTo(.45,-1.1);s.lineTo(.18,-.35);s.bezierCurveTo(.95,-1,1.7,0,0,1.2)}
   else{for(const [x,y] of [[0,.5],[-.55,-.25],[.55,-.25]]){const q=new T.Shape();q.absarc(x,y,.55,0,2*PI);const g=new T.ShapeGeometry(q,14).scale(k,k,1);put(g,c,PLAIN,u,v,w)}s.moveTo(-.4,-1.1);s.lineTo(.4,-1.1);s.lineTo(.12,0);s.lineTo(-.12,0)}
   put(new T.ShapeGeometry(s,10).scale(k,k,1),c,PLAIN,u,v,w)
 }
 const poster=(u,y,a,b,back,kind,c)=>frame(u,y,1,a,b,(x,yy,w)=>{box(back,PLAIN,x,yy,w,a-1.6,b-1.6,.1);suits(kind,c,x,yy,w+.12,min(a,b)*.3);for(const s of [-1,1])suits(kind,c,x+s*(a*.34),yy+s*b*.36,w+.12,min(a,b)*.07)})
 // A green enamel lamp on a rod.
 function shade(x,z,y=43){
   turned(0x1d5a4a,METAL,[[0,4.6],[1.2,4.6],[1.5,3.4],[4.4,1.6],[7.2,-1.6],[7.5,-1.7],[7.2,-2],[4.2,1],[1,2.6],[0,2.7]],x,y,z,28);turned(copper,METAL,[[0,7],[.7,7],[.9,5.6],[1.4,5],[1.4,4.4],[0,4.4]],x,y,z,16)
   turned(0xffe0a4,LAMP,[[0,-1.8],[1.6,-1.2],[2,.2],[1.4,1.6],[0,2]],x,y,z,16);rod(iron,PLAIN,x,(TOP+y+6)/2,z,.2,TOP-y-6)
 }
 let hands=null,bird=null,swing=null
 // ---- North: two windows, and the cuckoo clock over a cabinet between them
 side(MID,Z0,0,()=>{
   const holes=[[-78,43,60,38],[78,43,60,38]];plain(X1-X0,holes);base(-A-.5,A+.5)
   for(const [u,y,a,b] of holes){windowAt(u,y,a,b);panes.push([u+MID,y,a/2,b/2]);const h=seat(u-33,u+33);pile(u+20,h+.3,4.6,[[13,2.6,0,.12],[11,2.2,3,-.1]])}
   const h=library(-36,36,3)
   turned(0xc9ced8,METAL,[[0,0],[3,0],[3,1.4],[.9,2.4],[.9,5],[3.6,8],[4,12],[3.4,12],[0,7]],-26,h,4.6,24);turned(mustard,METAL,[[0,0],[2.6,0],[2.6,1.2],[.8,2],[.8,4.2],[3,6.6],[3.3,10],[2.8,10],[0,6]],-15,h,4.6,24);plant(24,h,4.6,.95,{spread:1.3})
   // The clock: a small house of dark wood.
   const y=58;box(walnut,UPRIGHT,0,y,2.6,13,15,5,.4);for(const s of [-1,1])box(0x5c3420,UPRIGHT,s*4.9,y+10.4,3.2,14.4,1.4,8,.4,0,0,-s*.72);box(honey,LYING,0,y-8,3.2,15,1.4,6.6,.4)
   put(new T.CylinderGeometry(4.6,4.6,.8,32).rotateX(PI/2),cream,PLAIN,0,y-.6,5.3);put(new T.TorusGeometry(4.7,.5,8,32),copper,METAL,0,y-.6,5.6)
   for(let i=0;i<12;i++)box(iron,PLAIN,3.8*sin(i*PI/6),y-.6+3.8*cos(i*PI/6),5.74,.34,i%3?.7:1.2,.1,0,0,0,-i*PI/6)
   box(0x24161a,PLAIN,0,y+7.4,4.4,4,4.4,2.2,.3);for(const s of [-1,1]){turned(copper,METAL,[[0,0],[.8,.2],[1,2.6],[.8,5],[0,5.2]],s*3.4,y-24-s*1.5,3.4,12);rod(iron,PLAIN,s*3.4,y-13.6-s*.7,3.4,.12,11)}
   swing=spot(0,y-8,3.4);bird=spot(0,y+7.2,5.2);hands=spot(0,y-.6,5.9)
   for(const s of [-1,1]){const c=s*(A-16),q=library(c-15.5,c+15.5,2);panels(s>0?112:-A-2,s>0?A+2:-112);toyCar(c-6,q,4.8,s>0?coral:teal,1.25,.3);pile(c+7,q,4.8,[[12,3,s>0?1:2],[10,2.4,0]]);poster(c,52,17,24,s>0?navy:cream,s>0?0:2,s>0?coral:navy)}
 })
 // ---- East: a wall of games, and a dartboard with its scores
 side(X1,0,-PI/2,()=>{
   plain(wide);panels(-D,D);base(-D-.5,D+.5);const h=library(-44,44,4)
   box(honey,LYING,0,h+.1,GAP/2+.3,90,1.2,GAP+1,.4);for(const u of [-30,0,30]){rod(0xffd9a0,LAMP,u,h-1.4,GAP-.8,1,.5);lamp(u,h-6,GAP+4,0xffa850,1)}
   // On top: a giant's set of draughts, dice, a globe and a train of boxes.
   for(const [u,c] of [[-34,coral],[-27,cream]])for(let i=0;i<(c===cream?3:2);i++)turned(c,PLAIN,[[0,0],[2.9,0],[3.1,.3],[3.1,1.2],[2.9,1.5],[2.2,1.5],[2,1.2],[0,1.2]],u,h+.7+i*1.5,5,28)
   for(const [u,s,c,t] of [[-14,6,mustard,.3],[-7,5,navy,-.4]]){box(c,PLAIN,u,h+.7+s/2,5,s,s,s,.8,0,t);for(const [a,b] of [[-1,-1],[1,1],[0,0]])put(new T.SphereGeometry(s*.09,10,8),cream,PLAIN,u+sin(t)*s*.5+cos(t)*a*s*.26,h+.7+s/2+b*s*.26,5+cos(t)*s*.5-sin(t)*a*s*.26)}
   turned(copper,METAL,[[0,0],[3,0],[3,.7],[.6,1.4],[.5,3],[0,3]],10,h+.7,5,20);put(new T.SphereGeometry(5,28,20),0x3f86a0,METAL,10,h+8.4,5);for(const [a,b,r] of [[.4,.3,2],[1.1,-.2,1.6],[-.6,.1,2.2],[2.2,.4,2],[3.4,0,2.3]]){const g=new T.SphereGeometry(5.08,10,8,0,r*.42,1,r*.36).rotateY(a).rotateX(b*.4);put(g,0x6f9a4e,PLAIN,10,h+8.4,5)}put(new T.TorusGeometry(5.8,.3,8,36),copper,METAL,10,h+8.4,5,0,.5)
   pile(28,h+.7,5,[[15,3.4,1,.1],[13,3,0,-.08],[11,2.8,2,.2]])
   for(const s of [-1,1]){
     const a=s>0?48:-D+2,b=s>0?D-2:-48,y=drawers(a,b,2,6.8,s>0?teal:navy,s>0?0x1f5c5c:0x1c2d52)
     if(s<0){
       // Dartboard: rings of wedges, wires, three darts.
       const u=-84,v=47;put(new T.CylinderGeometry(15,15,1.4,48).rotateX(PI/2),iron,PLAIN,u,v,1.6)
       for(let i=0;i<20;i++)for(const [r0,r1,c] of [[2.6,7,i%2?cream:0x2c2430],[7,8.2,i%2?baize:coral],[8.2,11.6,i%2?cream:0x2c2430],[11.6,12.8,i%2?baize:coral]])put(new T.RingGeometry(r0,r1,3,1,i*PI/10-PI/20,PI/10),c,PLAIN,u,v,2.4)
       put(new T.CircleGeometry(2.6,20),baize,PLAIN,u,v,2.42);put(new T.CircleGeometry(1.2,16),coral,PLAIN,u,v,2.48);for(let i=0;i<20;i++)box(cream,PLAIN,u+13.8*sin(i*PI/10),v+13.8*cos(i*PI/10),2.4,.5,1,.1,0,0,0,-i*PI/10)
       for(const [i,[x,yy]] of [[1.6,8.4],[-4.4,-2],[.4,-.6]].entries()){rod(copper,METAL,u+x,v+yy,4.6,.34,4,PI/2);for(const q of [0,1])box(colors[i],PLAIN,u+x,v+yy,7.4,q?.12:2.2,q?2.2:.12,2.6)}
       box(iron,PLAIN,u+27,v,1.2,18,24,1,.3);box(honey,UPRIGHT,u+27,v+12.4,1.3,20,1.6,1.8,.4);for(let i=0;i<5;i++)for(const s of [-1,1])box(cream,PLAIN,u+27+s*4.4,v+7-i*3.6,1.8,4+(i*7%3),.8,.1,0,0,0,(i%2?.04:-.03));box(cream,PLAIN,u+27,v-1,1.8,.3,19,.1)
       lamp(u,v+6,16,0xffa850,1.4);pile(-116,y,5,[[13,3.4,2],[12,2.8,0,.1]]);plant(-62,y,5,1,{spread:1.3});toyCar(-100,y,5,mustard,1.4,.3)
     }else{
       for(const [u,k,back,c] of [[66,1,cream,coral],[88,2,mustard,navy],[110,3,cream,baize]])poster(u,49,17,25,back,k,c)
       books(52,68,y,5,11);turned(mint,METAL,[[0,0],[2,0],[3.4,2.6],[3,6],[1.4,8],[1.8,9.4],[0,9]],76,y,5,20);pile(94,y,5,[[15,3.6,0,.06],[13,3,4,-.05],[10,2.6,2,.15]]);plant(116,y,5,1,{spread:1.2})
     }
   }
 })
 // ---- South: a long sofa under lamps, between two cases
 side(MID,Z1,PI,()=>{
   plain(X1-X0);panels(-A-2,A+2);base(-A-.5,A+.5)
   const L=58
   box(sofa,CLOTH,0,24,2.6,L*2+4,30,5,2);box(0x2f566e,CLOTH,0,5.4,GAP/2,L*2,8,GAP-1.4,.8)
   for(let i=0;i<4;i++){const u=(i-1.5)*L/2;box(sofa,CLOTH,u,12.4,GAP/2+.5,L/2-.5,6.6,GAP-.4,1.9);box(0x4a7f9e,CLOTH,u,27,3.9,L/2-1.6,20,4,1.8);for(const [a,b] of [[-.26,4],[.26,4],[0,-3]])put(new T.SphereGeometry(.7,10,8),0x2f566e,CLOTH,u+a*L/2,27+b,5.9)}
   for(const s of [-1,1]){box(sofa,CLOTH,s*(L+3.6),12.4,GAP/2,7.4,23,GAP-.2,2.8);put(new T.CylinderGeometry(4.3,4.3,GAP-.6,24).rotateX(PI/2),0x4a7f9e,CLOTH,s*(L+3.8),23.6,GAP/2);for(const k of [-1,1])rod(walnut,PLAIN,s*(L-2),.9,GAP/2+k*3,.9,1.8)}
   for(const [u,c,t] of [[-48,mustard,.2],[-38,coral,-.24],[40,mint,.16],[49,mustard,-.2]])box(c,CLOTH,u,22,6.6,12,11,3.4,1.6,-.24,0,t)
   box(0xe5d3ab,CLOTH,6,28,6.3,17,15,.8,.3,-.1);for(let i=0;i<4;i++)box(coral,CLOTH,6,22.6+i*3.6,6.72,17.1,1.1,.8,.2,-.1)
   for(const s of [-1,1]){
     const a=s>0?84:-A+2,b=s>0?A-2:-84,h=library(min(a,b),max(a,b),2)
     // Lamps on the cases.
     const u=s*92;turned(teal,METAL,[[0,0],[2.6,0],[2.8,.6],[1,1.4],[2.4,4.4],[2.6,7],[.8,9.6],[.5,12],[0,12]],u,h,5,22);turned(0xffcf8a,LAMP,[[2.8,18.6],[3,18.6],[5.4,11.4],[5.2,11.4]],u,h,5,26);lamp(u,h+12,9,0xffa850,1.6)
     pile(s*106,h,5,[[14,3.2,3,.08],[12.4,2.8,1,-.1]]);plant(s*122,h,5,.95,{spread:1.2})
     poster(s*108,54,24,18,s>0?teal:coral,s>0?1:3,cream)
   }
   for(const [u,k,back,c] of [[-30,0,cream,coral],[0,2,navy,cream],[30,1,cream,navy]])poster(u,58,19,24,back,k,c)
 })
 // ---- West: the doorway back to the Playroom, and an arcade cabinet
 side(X0,0,PI/2,()=>{
   // Along this wall `u` runs against z.
   const door=[-doorway.z1,-doorway.z0],m=(door[0]+door[1])/2,H=doorway.high
   plain(wide,[[m,H/2,door[1]-door[0],H]],[[door[0]-3,door[1]+3]]);panels(-D,door[0]-3);panels(door[1]+3,D);base(-D-.5,door[0]-2.8);base(door[1]+2.8,D+.5)
   {const h=library(door[1]+5,door[1]+56,3);pile(8,h,5,[[14,3.4,0],[12,3,3,.1]]);plant(28,h,5,1,{spread:1.3});turned(mustard,METAL,[[0,0],[2.4,0],[2.4,1],[.8,1.8],[.8,4],[3,6.4],[3.2,10],[2.8,10],[0,6]],42,h,5,22)
     for(const [u,k,back,c] of [[12,3,mustard,plum],[36,0,cream,coral]])poster(u,55,17,22,back,k,c)}
   {const y=drawers(58,D-2,2,6.8,coral,0x8f3220);books(62,78,y,5,11);pile(88,y,5,[[15,3.4,1],[13,3,2,.1],[11,2.6,4,-.1]]);toyCar(104,y,5,navy,1.4,-.3);poster(90,48,40,22,cream,1,navy)}
   // The cabinet: a glowing screen, two sticks and a row of buttons.
   {const u=-52;box(navy,PLAIN,u,28,GAP/2-.6,22,56,GAP-1.4,.6);for(const s of [-1,1])box(coral,PLAIN,u+s*11,29,GAP/2,1.6,58,GAP-.2,.5);box(0x17131f,PLAIN,u,35,GAP-1.4,18.4,16,.8,.5)
     box(0x2a6f9c,LAMP,u,35,GAP-.95,15.4,13,.3,.4);for(const [a,b,w,h,c] of [[0,-4.4,15,.5,0xffb43a],[-4,-3.4,2,1.4,0xff5a3a],[3,-1,2.4,.7,0x7fe08a],[5.6,1.4,2.4,.7,0x7fe08a],[-2.6,1.2,3,.7,0x7fe08a],[-5,4,1.2,1.2,0xffe07a],[1,4.6,1.2,1.2,0xffe07a]])box(c,LAMP,u+a,35+b,GAP-.75,w,h,.2)
     box(mustard,LAMP,u,51,GAP-.9,19,7,.5,.4);for(let i=0;i<5;i++)box(i%2?coral:navy,PLAIN,u-6.4+i*3.2,51,GAP-.6,2.2,3.6,.2,.3,0,0,.3)
     box(0x24161a,PLAIN,u,23.6,GAP-1.6,19.6,2,3.2,.6,.3);for(const s of [-1,1]){rod(iron,METAL,u+s*6,26,GAP-1.8,.3,3);put(new T.SphereGeometry(.9,14,10),coral,METAL,u+s*6,27.8,GAP-1.8);for(let i=0;i<2;i++)rod(i?mustard:mint,LAMP,u+s*(2.6-i*1.7),24.9,GAP-1.5,.6,.5)}
     box(0x24161a,PLAIN,u,11,GAP-.8,9,9,.5,.4);for(const s of [-1,1])box(copper,METAL,u+s*2,12,GAP-.5,.6,2.6,.3);lamp(u,36,GAP+6,0x6fb8ff,.9);lamp(u,50,GAP+5,0xffb050,.7)}
   {const h=library(-D+2,-68,2);for(const [i,k] of [coral,cream,navy].entries())turned(k,PLAIN,[[0,0],[2.4,0],[2.4,.6],[1.2,1.4],[.8,4.6],[1.5,5],[1,5.6],[1.8,7],[1.4,8.6],[0,9]],-114+i*7,h,5,20);pile(-84,h,5,[[15,3.4,2,.1],[13,3,1,-.06]]);poster(-96,50,30,20,plum,2,cream)}
   // Over the doorway: a board with the name of the room.
   box(honey,LYING,m,H+9,2.2,33,11,2.2,.8);box(navy,PLAIN,m,H+9,3.4,30.6,8.6,.5,.4);for(let i=0;i<4;i++)suits(i,i%2?cream:mustard,m-10.5+i*7,H+9,3.8,2.6)
 })
 middle(face=>{
   const c=(doorway.x0+doorway.x1)/2,w=doorway.x1-doorway.x0
   // The way through: posts and a beam as deep as both walls.
   for(const [z,s] of [[doorway.z0,-1],[doorway.z1,1]]){box(walnut,UPRIGHT,c,doorway.high/2,z+s*1.2,w,doorway.high,3,.1);for(const x of [doorway.x0+1.2,doorway.x1-1.2])box(honey,UPRIGHT,x,doorway.high/2,z+s*1.3,3,doorway.high,3.6,.5)}
   box(walnut,LYING,c,doorway.high+1.2,(doorway.z0+doorway.z1)/2,w,3,doorway.z1-doorway.z0+6,.4);for(const x of [doorway.x0+1.2,doorway.x1-1.2])box(honey,LYING,x,doorway.high+1.7,(doorway.z0+doorway.z1)/2,3,3.6,doorway.z1-doorway.z0+7.4,.5)
   // A sill over the joint of the two floors.
   box(walnut,LYING,c,.02,21,9,.12,doorway.z1-doorway.z0,.05);for(const s of [-1,1])box(copper,METAL,c+s*4.6,.03,21,.4,.14,doorway.z1-doorway.z0,.06)
   for(const x of [c-6,c+6]){turned(0xffd9a0,LAMP,[[0,-2],[1.4,-1.4],[1.8,0],[0,.6]],x,doorway.high-.4,21,16);lamp(x,doorway.high-3,21,0xffa850,.8)}
   box(0xcdb8a8,PLAIN,MID,TOP+.6,0,X1-X0+4,1.2,Z1-Z0+4);for(let i=0;i<7;i++)box(walnut,UPRIGHT,X0+(i+.5)*(X1-X0)/7,TOP-1.8,0,5,4,Z1-Z0,.4)
   for(const [x,z] of lamps)shade(x,z);for(const [x,z] of [lamps[1],lamps[2],lamps[4],lamps[5],lamps[6],lamps[8]])lamp(x,40,z,0xffb668,1.5)
 })
 // What moves: the clock's pendulum, hands and bird, and the fan under the ceiling.
 const pendulum=kit.loose(()=>{rod(copper,METAL,0,-6,0,.22,12);turned(copper,METAL,[[0,-.5],[2.2,-.3],[2.2,.3],[0,.5]],0,-12.4,0,24,PI/2)}),long=kit.loose(()=>{box(iron,PLAIN,0,1.6,0,.5,4,.2,.1);rod(copper,METAL,0,0,.1,.5,.4,PI/2)}),short=kit.loose(()=>box(iron,PLAIN,0,1,.02,.7,2.6,.2,.1))
 const cuckoo=kit.loose(()=>{put(new T.SphereGeometry(1.2,14,10).scale(1,1,1.4),mustard,PLAIN,0,0,0);put(new T.SphereGeometry(.85,14,10),mustard,PLAIN,0,1.1,1.1);put(new T.ConeGeometry(.36,1,8).rotateX(PI/2),coral,PLAIN,0,1,2.2);for(const s of [-1,1]){put(new T.SphereGeometry(.16,8,6),iron,PLAIN,s*.55,1.4,1.7);box(coral,PLAIN,s*1.2,.1,-.3,.3,1.1,1.9,.15)}box(walnut,PLAIN,0,-.9,-2,.5,.3,5)})
 const fan=kit.loose(()=>{turned(copper,METAL,[[0,3],[2.4,3],[3.4,1.6],[3.4,-.8],[2,-2],[0,-2]],0,0,0,28);turned(0xffe0b0,LAMP,[[0,-6],[2.6,-5],[3.4,-3.4],[2.8,-2],[0,-2]],0,0,0,24);for(let i=0;i<5;i++){const a=i*2*PI/5,g=new T.BoxGeometry(20,.5,5.6,4,1,1),p=g.attributes.position;for(let k=0;k<p.count;k++){const t=(p.getX(k)+10)/20;p.setZ(k,p.getZ(k)*(.62+.5*t));p.setY(k,p.getY(k)+p.getZ(k)*.16)}g.computeVertexNormals();put(g.translate(14.4,0,0).rotateY(a),honey,LYING,0,0,0);put(new T.BoxGeometry(5,.5,1.4).translate(4.6,0,0).rotateY(a),copper,METAL,0,0,0)}})
 const update=finish(scene,{sun:[.3,.16,-1],windows:['z',Z0],low:0x9a7a86,high:0x8f90c8})
 const part=(g,x,y,z)=>{const o=new T.Mesh(g,update.material);o.position.set(x,y,z);scene.add(o);return o}
 const parts=[part(pendulum,...swing),part(long,...hands),part(short,...hands),part(cuckoo,...bird),part(fan,MID,TOP-12,8)]
 rodUp(scene,update.material,kit,MID,TOP-9,TOP,8)
 moving.push(t=>{
   parts[0].rotation.z=.34*sin(t*2.6);parts[1].rotation.z=-t*.21;parts[2].rotation.z=-t*.0175
   const c=t%20,out=c<4?ease(min(c*4,(4-c)*4)):0;parts[3].position.z=bird.z-3+out*(5.6+.7*sin(t*14));parts[3].visible=out>.02
   parts[4].rotation.y=t*1.5
 })
 return update
}
function rodUp(scene,material,kit,x,y0,y1,z){const o=new T.Mesh(kit.loose(()=>kit.rod(copper,METAL,0,0,0,.6,y1-y0)),material);o.position.set(x,(y0+y1)/2,z);scene.add(o)}

// ---- The room ----------------------------------------------------------------------------
// Everything goes into one group, which is drawn only while somebody can see it.
// `larder` keeps the toys of both rooms, so that their pictures are loaded once.
export function* gamesRoom(world,{blob,larder}){
 const scene=new T.Group(),moving=[],clock={value:0};world.add(scene)
 windows(scene,{width:286,depth:300,height:29,pane:[23,31],wall:14,x:298})
 const updateRoom=walls(scene,moving);yield
 const kit=trackKit(scene,layout,{seed:307,margin:2}),{rand,paint,mat,add,box,strip,show,road,flush}=kit
 // A picture drawn at w by h and kept at `k` of that, to spare graphics memory.
 const small=(size,w,h,draw)=>{const k=size*(isLean()?.68:1);return paint(round(w*k),round(h*k),c=>{c.scale(k,k);draw(c,w,h)})}
 const oakwood=picture('oak.jpg')
 const shade=(x,z,w,d,y=.05)=>add(new T.PlaneGeometry(w,d),blob,x,y,z,-PI/2)
 const lamplit=m=>pools(m,lampPools)
 // ---- Floor: oak boards round a green cloth with a woven edge
 {
   const oak=lamplit(planks(grain(mat(0xe8b684,{map:oakwood,roughness:.45}),{scale:1.1,tone:.04,bump:.002,gloss:.2}),{width:5.6,long:52}))
   const x0=doorway.x0+GAP,w=X1-x0,d=Z1-Z0,g=new T.PlaneGeometry(w,d,8,8).rotateX(-PI/2).translate((x0+X1)/2,0,0),uv=g.attributes.uv,P=g.attributes.position
   for(let i=0;i<uv.count;i++)uv.setXY(i,P.getX(i)/34,P.getZ(i)/70)
   show(g,oak,{cut:false})
 }
 const rug={x0:167,x1:431,z0:-123,z1:123}
 const felt=lamplit(grain(mat(0xffffff,{roughness:.96,map:small(.5,1024,1024,(c,w,h)=>{
   c.fillStyle='#1f6a55';c.fillRect(0,0,w,h);const n=4,q=w/n
   for(let i=0;i<=n*2;i++)for(let j=0;j<=n*2;j++)if((i+j)%2){c.save();c.translate(i*q/2,j*q/2);c.fillStyle='#256f5a';c.beginPath();c.moveTo(0,-q*.44);c.lineTo(q*.44,0);c.lineTo(0,q*.44);c.lineTo(-q*.44,0);c.fill();c.strokeStyle='#3a866e70';c.lineWidth=5;c.beginPath();c.moveTo(0,-q*.33);c.lineTo(q*.33,0);c.lineTo(0,q*.33);c.lineTo(-q*.33,0);c.closePath();c.stroke();c.fillStyle='#d8a84a70';c.beginPath();c.arc(0,0,q*.045,0,7);c.fill();c.restore()}
   for(let y=0;y<h;y+=8){c.fillStyle='#ffffff08';c.fillRect(0,y,w,4)}
 })}),{scale:3,tone:.07,bump:.012,gloss:.02})),FELT=52
 {
   const w=rug.x1-rug.x0,d=rug.z1-rug.z0,g=new T.PlaneGeometry(w,d,4,4).rotateX(-PI/2).translate((rug.x0+rug.x1)/2,.03,0),uv=g.attributes.uv,P=g.attributes.position
   for(let i=0;i<uv.count;i++)uv.setXY(i,P.getX(i)/FELT,-P.getZ(i)/FELT)
   show(g,felt,{cut:false})
   const gold=mat(0xd8a84a,{roughness:.9}),wine=mat(0x7a2f3a,{roughness:.95}),cx=(rug.x0+rug.x1)/2
   for(const [inset,wide,m,y] of [[0,2.6,wine,.07],[2.9,.7,gold,.062]]){
     for(const s of [-1,1]){box(m,cx,y/2+.01,s*(rug.z1-inset-wide/2),w-inset*2,y,wide);box(m,s>0?rug.x1-inset-wide/2:rug.x0+inset+wide/2,y/2+.01,0,wide,y,d-inset*2-wide*2)}
   }
 }
 // The cloth runs up to the banks of the road.
 const rim=(p,s)=>s>0?p.right:p.left
 for(const s of [-1,1])show(strip(0,length,6,(p,t)=>{
   const k=s>0?t:1-t,o=k*8.5,lvl=road(p,s*rim(p,s)),share=1-ease((o-1.2)/7)
   return [s*(rim(p,s)+o),.035+(lvl-.02)*share]
 },(o,d,t,p)=>[(p.x-p.dz*o)/FELT,-(p.z+p.dx*o)/FELT],{step:2}),felt)
 yield

 // ---- The road: a printed board, one square after the other --------------------------------
 const S=8,worn=(c,w,h,n=700)=>{for(let i=0;i<n;i++){c.fillStyle=i%2?'#fff6e01a':'#5a321414';const r=2+rand()*9;c.beginPath();c.ellipse(rand()*w,rand()*h,r*2,r,rand()*3,0,7);c.fill()}}
 const spade=(c,x,y,k)=>{c.beginPath();c.moveTo(x,y-k);c.bezierCurveTo(x-k*1.5,y+k*.1,x-k*.8,y+k*.95,x-k*.12,y+k*.35);c.lineTo(x-k*.4,y+k);c.lineTo(x+k*.4,y+k);c.lineTo(x+k*.12,y+k*.35);c.bezierCurveTo(x+k*.8,y+k*.95,x+k*1.5,y+k*.1,x,y-k);c.fill()}
 const heart=(c,x,y,k)=>{c.beginPath();c.moveTo(x,y+k);c.bezierCurveTo(x-k*1.6,y-k*.1,x-k,y-k*1.15,x,y-k*.45);c.bezierCurveTo(x+k,y-k*1.15,x+k*1.6,y-k*.1,x,y+k);c.fill()}
 const starry=(c,x,y,k,n=5)=>{c.beginPath();for(let i=0;i<n*2;i++){const r=i%2?k*.46:k,a=i*PI/n;c.lineTo(x+r*sin(a),y-r*cos(a))}c.fill()}
 const chevron=(c,x,y,k)=>{c.beginPath();c.moveTo(x-k,y+k*.5);c.lineTo(x,y-k*.5);c.lineTo(x+k,y+k*.5);c.lineTo(x+k,y+k);c.lineTo(x,y);c.lineTo(x-k,y+k);c.fill()}
 const words=(c,text,x,y,size)=>{c.font='800 '+size+'px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+size*.05)}
 // Eight squares, painted twice over with other marks so that they do not repeat soon.
 const board=set=>mat(0xffffff,{roughness:.62,map:small(.75,1024,2048,(c,w,h)=>{
   const q=h/8,plan=[['#e8d6ac','star'],['#c8432f','up'],['#e8d6ac','?'],['#2f5f9c','spade'],['#e8d6ac','+2'],['#e2a02c','up'],['#e8d6ac','heart'],['#3f8a5c','pips']],alt=[['#2f5f9c','up'],['#e8d6ac','crown'],['#e2a02c','spade'],['#e8d6ac','!'],['#3f8a5c','up'],['#e8d6ac','pips'],['#c8432f','star'],['#e8d6ac','x2']]
   for(const [i,[back,mark]] of (set?alt:plan).entries()){
     const y=h-(i+1)*q,light=back==='#e8d6ac',ink=light?inks[(i+set)%5]:'#f6e8c6';c.fillStyle=back;c.fillRect(0,y,w,q)
     c.fillStyle=light?'#ffffff30':'#ffffff14';c.fillRect(0,y,w,q*.5);c.strokeStyle=light?ink:'#f6e8c6';c.globalAlpha=.75;c.lineWidth=9;c.strokeRect(30,y+22,w-60,q-44);c.globalAlpha=1
     c.fillStyle='#4a2c1e';c.fillRect(0,y-5,w,10);c.fillStyle=ink;const X=w/2,Y=y+q/2
     if(mark==='star')for(const u of [-1,0,1])starry(c,X+u*230,Y,u?44:76)
     else if(mark==='up')for(const u of [-1,1])for(const v of [-.34,.34])chevron(c,X+u*210,Y+v*q*.5,66)
     else if(mark==='spade'||mark==='heart')for(const u of [-1,1])(mark==='heart'?heart:spade)(c,X+u*200,Y,64)
     else if(mark==='pips')for(const [u,v] of [[-1,-1],[1,1],[0,0],[-1,1],[1,-1]]){c.beginPath();c.arc(X+u*120,Y+v*56,24,0,7);c.fill()}
     else if(mark==='crown'){c.beginPath();for(const [u,v] of [[-1,.6],[-1.2,-.5],[-.5,0],[0,-.8],[.5,0],[1.2,-.5],[1,.6]])c.lineTo(X+u*110,Y+v*92);c.fill()}
     else words(c,mark,X,Y,170)
   }
   worn(c,w,h)
 })}),boards=[board(0),board(1)]
 const kinds={
   chess:[mat(0xffffff,{roughness:.5,map:small(.5,1024,1024,(c,w,h)=>{const n=4;for(let i=0;i<n;i++)for(let j=0;j<n;j++){c.fillStyle=(i+j)%2?'#4a3040':'#ecdcb8';c.fillRect(i*w/n,j*h/n,w/n,h/n);c.strokeStyle=(i+j)%2?'#7a566080':'#c9a97090';c.lineWidth=8;c.strokeRect(i*w/n+18,j*h/n+18,w/n-36,h/n-36)}worn(c,w,h)})}),12.4],
   cards:[mat(0xffffff,{roughness:.5,map:small(.6,1024,2048,(c,w,h)=>{
     // The backs of cards, laid like tiles.
     for(let j=0;j<4;j++)for(let i=0;i<2;i++){const x=i*w/2,y=j*h/4,W=w/2,H=h/4,red=(i+j)%2;c.fillStyle='#f4ead2';c.fillRect(x,y,W,H);c.fillStyle=red?'#b8392f':'#2c5590';c.beginPath();c.roundRect(x+26,y+26,W-52,H-52,34);c.fill();c.save();c.clip();c.strokeStyle='#f4ead2';c.lineWidth=7;c.globalAlpha=.5;for(let k=-12;k<24;k++){c.beginPath();c.moveTo(x+k*46,y);c.lineTo(x+k*46+H,y+H);c.moveTo(x+k*46+H,y);c.lineTo(x+k*46,y+H);c.stroke()}c.restore();c.fillStyle='#f4ead2';c.beginPath();c.arc(x+W/2,y+H/2,84,0,7);c.fill();c.fillStyle=red?'#b8392f':'#2c5590';red?heart(c,x+W/2,y+H/2,46):spade(c,x+W/2,y+H/2,46);c.strokeStyle='#8a6a4a70';c.lineWidth=5;c.strokeRect(x,y,W,H)}
     worn(c,w,h,400)
   })}),24],
   pinball:[mat(0xffffff,{roughness:.34,map:small(.6,1024,2048,(c,w,h)=>{
     c.fillStyle='#263f7a';c.fillRect(0,0,w,h);for(let i=0;i<4;i++){const g=c.createRadialGradient(w/2,(i+.5)*h/4,10,w/2,(i+.5)*h/4,460);g.addColorStop(0,'#5a6ab890');g.addColorStop(1,'#263f7a00');c.fillStyle=g;c.fillRect(0,i*h/4,w,h/4)}
     for(const u of [-1,1]){c.strokeStyle='#f0b43c';c.lineWidth=20;c.beginPath();for(let y=0;y<=h;y+=16)c.lineTo(w/2+u*(330+60*sin(y/h*4*PI)),y);c.stroke();c.strokeStyle='#e25a3c';c.lineWidth=9;c.beginPath();for(let y=0;y<=h;y+=16)c.lineTo(w/2+u*(382+60*sin(y/h*4*PI)),y);c.stroke()}
     for(let i=0;i<4;i++){const y=(i+.5)*h/4;c.fillStyle=['#f0b43c','#e25a3c'][i%2];i%2?chevron(c,w/2,y,120):starry(c,w/2,y,130);c.fillStyle='#f6e8c6';for(let k=0;k<8;k++){c.beginPath();c.arc(w/2+190*cos(k*PI/4),y+190*sin(k*PI/4),13,0,7);c.fill()}}
     worn(c,w,h,200)
   })}),40],
   checkers:[mat(0xffffff,{roughness:.55,map:small(.5,1024,1024,(c,w,h)=>{const n=4;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const d=(i+j)%2;c.fillStyle=d?'#a8382c':'#e8cf9e';c.fillRect(i*w/n,j*h/n,w/n,h/n);if(d){c.strokeStyle='#d8644c70';c.lineWidth=7;c.beginPath();c.arc((i+.5)*w/n,(j+.5)*h/n,w/n*.36,0,7);c.stroke()}}worn(c,w,h)})}),12.4],
   snake:[mat(0xffffff,{roughness:.6,map:small(.5,1024,2048,(c,w,h)=>{
     // Scales of two greens, a yellow back.
     c.fillStyle='#4f9a56';c.fillRect(0,0,w,h);const n=8,r=w/n;for(let j=-1;j<=h/(r*.6);j++)for(let i=-1;i<=n;i++){const x=(i+(j%2?.5:0)+.5)*r,y=h-j*r*.6;c.fillStyle=j%4<2?'#4f9a56':'#3f8449';c.beginPath();c.arc(x,y,r*.52,0,7);c.fill();c.strokeStyle='#2c643a70';c.lineWidth=5;c.stroke()}
     for(let i=0;i<4;i++){const y=(i+.5)*h/4;c.fillStyle='#ecc452';c.beginPath();c.moveTo(w/2,y-190);c.lineTo(w/2+210,y);c.lineTo(w/2,y+190);c.lineTo(w/2-210,y);c.fill();c.fillStyle='#d8683c';c.beginPath();c.moveTo(w/2,y-100);c.lineTo(w/2+110,y);c.lineTo(w/2,y+100);c.lineTo(w/2-110,y);c.fill()}
     worn(c,w,h,300)
   })}),40],
   ladder:[mat(0xffffff,{roughness:.6,map:small(.5,1024,1024,(c,w,h)=>{c.fillStyle='#e8d6ac';c.fillRect(0,0,w,h);c.fillStyle='#2f5f9c';c.fillRect(0,0,w,h*.03);for(const y of [.25,.75]){c.fillStyle='#8a5028';c.fillRect(0,h*y-74,w,148);c.fillStyle='#c88a4a';c.fillRect(0,h*y-66,w,122);c.fillStyle='#e0a868';c.fillRect(0,h*y-60,w,36)}for(const x of [60,w-150]){c.fillStyle='#8a5028';c.fillRect(x-8,0,106,h);c.fillStyle='#d89a56';c.fillRect(x,0,90,h);c.fillStyle='#e8b474';c.fillRect(x+8,0,24,h)}worn(c,w,h)})}),12]
 }
 const ends=sections.map((s,i)=>[s[0],sections[i+1]?.[0]??length,s[3]]);let half=0
 const lay=(d0,d1,m,uv,over=.02)=>show(strip(d0,d1,10,(p,t)=>{const o=(t*2-1)*(p.half+.05);return [o,road(p,o,over)]},uv),m)
 for(const [d0,d1,kind] of ends){
   if(kind!=='path'){const [m,long]=kinds[kind];lay(d0,d1,m,(o,d,t)=>[t,(d-d0)/long]);continue}
   // Whole squares only, so that no square is cut where the road changes.
   const n=max(1,round((d1-d0)/S)),s=(d1-d0)/n
   for(let k=0;k<n;k+=8,half++)lay(d0+k*s,d0+min(n,k+8)*s,boards[half%2],(o,d,t)=>[t,(d-d0-k*s)/s/8])
 }
 // GO: the square everybody starts from.
 {
   const go=mat(0xffffff,{roughness:.6,map:small(.6,1024,1024,(c,w,h)=>{c.fillStyle='#c8432f';c.fillRect(0,0,w,h);c.strokeStyle='#f6e8c6';c.lineWidth=26;c.strokeRect(40,40,w-80,h-80);c.fillStyle='#f6e8c6';words(c,'GO!',w/2,h*.46,430);for(const u of [-1,0,1])chevron(c,w/2+u*230,h*.15,80);for(let i=0;i<16;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#f6e8c6':'#2a1c22';c.fillRect(i*64,h-128+j*64,64,64)}worn(c,w,h)})})
   lay(0,12,go,(o,d,t)=>[t,d/12],.05)
 }
 // The edge of the board: a rounded rail of walnut with a gold line on it.
 const rail=grain(mat(0x7a4a2c,{map:oakwood,roughness:.45}),{scale:1.2,tone:.05,bump:.003,gloss:.25}),line=mat(0xe0b04e,{roughness:.4,metalness:.35})
 for(const s of [-1,1]){
   show(strip(0,length,5,(p,t)=>{const k=s>0?t:1-t,w=rim(p,s)-p.half+1.2,o=p.half+.02+k*w;return [s*o,road(p,s*min(o,rim(p,s)),.01+.16*sin(PI*min(1,.06+k*.94))**.6-(k===1?.2:0))]},(o,d)=>[d/40,o/6]),rail)
   show(strip(0,length,1,(p,t)=>{const o=s*(p.half+.34)+(t-.5)*.3;return [o,road(p,o,.14)]},(o,d,t)=>[t,d/4]),line,{cut:true})
 }
 // Sheets of plywood over the jumps.
 const sheets=kit.plywood({sheets:3})
 for(const [from,lip] of ramps)show(strip(from-1,lip,14,(p,t)=>{const o=(t*2-1)*(p.half-.5);return [o,road(p,o,.06)]},(o,d,t)=>[t,(d-from+1)/(lip-from+1)]),sheets,{cut:false})
 // Draughts and rungs under the humps: drawn on the road, raised with it.
 {
   const disc=[['#3a2434','#5a3a4e','#251620'],['#f3e6c4','#fff6dc','#c9ad7c']].map(([a,b,e])=>mat(0xffffff,{roughness:.4,map:small(.5,512,512,(c,w)=>{
     // A draught from above: light on its ribs, shade between them.
     const m=w/2;for(const [r,q] of [[1,e],[.95,a],[.86,b],[.8,a],[.74,e],[.7,a],[.52,b],[.48,a],[.42,e],[.39,a]]){c.fillStyle=q;c.beginPath();c.arc(m,m,m*r,0,7);c.fill()}c.fillStyle='#e0ae48';starry(c,m,m,w*.15)
   })}))
   // The height between two points of the lap, so that a draught is round and not in steps.
   const rise=(D,o)=>{const u=D/length*path.length,i=floor(u),k=u-i,at=j=>layout.level(path[(j+path.length)%path.length],o,0,true);return at(i)*(1-k)+at(i+1)*k}
   for(const [i,[d]] of draughts.entries())for(const u of [-3.3,3.3]){
     const mid=layout.beside(d).p
     const R=2.9,at=(r,a)=>[d+r*cos(a),u+r*sin(a)],g=new T.RingGeometry(0,R,40,9).rotateX(-PI/2),P=g.attributes.position
     for(let k=0;k<P.count;k++){const r=Math.hypot(P.getX(k),P.getZ(k)),[D,o]=at(r,Math.atan2(P.getZ(k),P.getX(k))),rib=r>R*.84?.03:.05;P.setXYZ(k,mid.x+mid.dx*(D-mid.distance)-mid.dz*o,rise(D,o)+.07+rib-(r>R*.99?.06:0),mid.z+mid.dz*(D-mid.distance)+mid.dx*o)}
     g.computeVertexNormals();if(g.attributes.normal.getY(8)<0){const I=g.index;for(let k=0;k<I.count;k+=3){const a=I.getX(k);I.setX(k,I.getX(k+1));I.setX(k+1,a)}g.computeVertexNormals()}
     kit.put(g,disc[(i+(u>0))%2])
   }
 }
 yield
 // ---- The chessboard beside the road
 {
   const {x0,x1,z0,z1,square}=chessboard,m=lamplit(grain(mat(0xffffff,{roughness:.55,map:paint(512,512,(c,w)=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#6a4234':'#e6cd9c';c.fillRect(i*w/2,j*w/2,w/2,w/2);c.strokeStyle='#3a201830';c.lineWidth=6;c.strokeRect(i*w/2+3,j*w/2+3,w/2-6,w/2-6)}})}),{scale:1.2,tone:.05,bump:.002,gloss:.2}))
   const g=new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-PI/2).translate((x0+x1)/2,.085,(z0+z1)/2),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*(x1-x0)/square/2,uv.getY(i)*(z1-z0)/square/2);show(g,m,{cut:false})
   for(const s of [-1,1]){box(rail,(x0+x1)/2,.08,s>0?z1+.5:z0-.5,x1-x0+2,.16,1,.06);box(rail,s>0?x1+.5:x0-.5,.08,(z0+z1)/2,1,.16,z1-z0,.06)}
 }
 const props=gameProps({world,scene,kit,small,oakwood,larder,shade,moving,clock,lamplit,heart,spade,starry,chevron,words,rail});yield
 flush()
 // String lights over the start and the home straight.
 {
   const string=mat(0xe8dcc0,{roughness:.9})
   kit.pennants(flags,{colors:inks,time:clock,string,post:(v,h)=>{kit.rod(rail,[v.x,-.1,v.z],[v.x,h+.3,v.z],.32,.28,14);add(new T.SphereGeometry(.42,14,10),line,v.x,h+.4,v.z)}})
   const y=74;festoon(scene,[[X0+3,Z0+3],[X1-3,Z0+3],[X1-3,Z1-3],[X0+3,Z1-3],[X0+3,Z0+3]].slice(0,-1).map((p,i,all)=>{const q=all[(i+1)%4];return Array.from({length:6},(_,k)=>[p[0]+(q[0]-p[0])*k/5,y,p[1]+(q[1]-p[1])*k/5])}),{gap:9,bulb:1,glow:8})
   halos(scene,lamps.map(([x,z])=>[x,42,z,1]),{size:26,strength:.28})
 }
 flush();yield
 return {scene,props,update(t,dt,x,z){clock.value=t;updateRoom(t);for(const move of moving)move(t,dt,x,z)}}
}
