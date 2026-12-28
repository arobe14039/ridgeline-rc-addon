// The Playroom's walls and everything along them: painted hills, windows with a
// low sun, toy cupboards, a workbench and paper lanterns. The furniture is as
// deep as the strip between the wall and the edge of the course, so a car always
// stops against something. Shapes and light come from roomkit.js.
import * as T from './node_modules/three/build/three.module.js'
import {roomKit,PLAIN,UPRIGHT,LYING,LAMP,CARD,CLOTH,METAL,MURAL,honey,walnut,teal,cream,terracotta,copper,iron,tape,orange} from './roomkit.js'
import {roomWidth,roomDepth} from './playroom.js'
const {PI,sin,cos,abs,min,max,round,floor}=Math
export const GAP=9.4,TOP=80
const W=roomWidth/2,D=roomDepth/2,x0=-W-GAP,x1=W+GAP,z0=-D-GAP,z1=D+GAP
const navy=0x2f4a7c,mustard=0xe0a02e,coral=0xd9583a,mint=0x7fae94,plum=0x8a4a6b
// Paper lanterns: x, z, size, and the lamps that stand on the floor.
export const lanterns=[[-94,-84,1.1],[4,-88,.9],[96,-84,1.1],[-96,8,.9],[98,10,.9],[-92,86,1.1],[2,84,1],[94,88,1.1]]
export const lampPools=[...lanterns.map(([x,z,k])=>[x,z,30*k]),[66,-6,20],[55,60,17],[-44,-52,24]]

const ring=(r,t)=>new T.TorusGeometry(r,t,8,20)
const handle=k=>new T.TorusGeometry(1.5*k,.32*k,6,14)
const disc=r=>new T.CircleGeometry(r,24)

// How much larger than life the toys are, so that they read from the floor.
const big={castle:1.15,trex:1.5,bear:1.6,robot:1.25,bowling:1.2,mushrooms:1.5,hammerbox:1.3,trainset:1.5,rings:2,xylophone:1.3,fireengine:1.8,excavator:1.8,roadworks:1.8,sticks:1.35,roller:1.9,speedboat:1.9,teaset:1.3,triceratops:1.4,basket:1.1}
// Cupboards, drawers and shelves along a wall, as deep as the strip beside the course.
export function furniture({rand,pick,box,turned,books,toyCar},bins=[teal,mustard,coral,navy,mint,plum]){
 const knob=(u,y,w,c=copper,k=1)=>turned(c,METAL,[[0,0],[.5*k,0],[.45*k,.6*k],[1*k,1*k],[.95*k,1.6*k],[.85*k,1.78*k],[.5*k,1.88*k],[0,1.9*k]],u,y,w,28,PI/2)
 // A fabric bin with a stitched rim and a handle.
 function bin(u,y,w,a,b,c=pick(bins)){
   box(c,CLOTH,u,y+b/2,w,a,b,6.4,.9);box(cream,PLAIN,u,y+b-.7,w+.12,a+.1,1,6.4,.4)
   box(walnut,PLAIN,u,y+b*.52,w+3.3,a*.26,1.1,.5,.2)
 }
 // Open cubes with a thick top. `fill`: what goes in each, left to right, top to bottom.
 function cubes(a,b,rows,{h=9,color=honey,back=0x6b4426,kind=UPRIGHT,fill}={}){
   const n=max(1,round((b-a)/12)),s=(b-a)/n,H=rows*h+2.4
   box(back,PLAIN,(a+b)/2,H/2,.6,b-a,H,1);box(walnut,PLAIN,(a+b)/2,.8,GAP/2,b-a-.6,1.6,GAP-1)
   for(let i=0;i<=n;i++)box(color,kind,a+i*s,H/2+.5,GAP/2,1,H-1,GAP-.2,.25)
   for(let r=0;r<=rows;r++)box(color,kind===UPRIGHT?LYING:PLAIN,(a+b)/2,1.6+r*h,GAP/2+(r===rows?.25:0),b-a+(r===rows?1.4:0),r===rows?1.5:1,GAP+(r===rows?.5:-.4),.3)
   for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
     const u=a+(i+.5)*s,y=1.6+(rows-1-r)*h+.5,what=fill?.[r]?.[i]??floor(rand()*5),room=h-1.4
     if(what===0||what===4)bin(u,y,4.8,s-2,room*.86,bins[(i*2+r*3+round(abs(a)))%6])
     else if(what===1)books(u-s/2+1,u+s/2-1.6,y,4.6,room*.95)
     else if(what===2)toyCar(u,y,4.8,pick([coral,teal,mustard,navy]),min(1,(s-2.4)/8.4),.35)
     else{for(const k of [-1,0,1])box(bins[(k+7+r+i)%6],PLAIN,u+k*3.1,y+1.4,5,2.7,2.7,2.7,.35,0,k*.2);box(bins[(r+i+3)%6],PLAIN,u+.4,y+4.1,5,2.7,2.7,2.7,.35,0,.4)}
   }
   return H
 }
 // A row of drawers, painted.
 function drawers(a,b,rows,h,color,shade){
   const n=max(1,round((b-a)/17)),s=(b-a)/n,H=rows*h+2
   box(shade,PLAIN,(a+b)/2,H/2,GAP/2-.5,b-a,H,GAP-1.2);box(walnut,PLAIN,(a+b)/2,.8,GAP/2-.3,b-a-.6,1.6,GAP-1)
   for(let i=0;i<n;i++)for(let r=0;r<rows;r++){
     const u=a+(i+.5)*s,y=1.8+(r+.5)*h
     box(color,PLAIN,u,y,GAP-1.1,s-.8,h-.7,1.2,.4);box(shade,PLAIN,u,y,GAP-.45,s-3,h-2.7,.3);box(color,PLAIN,u,y,GAP-.35,s-3.7,h-3.4,.4,.2)
     for(const k of s>13?[-1,1]:[0])knob(u+k*s*.24,y,GAP-.2,honey,1)
   }
   box(honey,LYING,(a+b)/2,H+.6,GAP/2+.2,b-a+1.2,1.6,GAP+.6,.4)
   return H+1.4
 }
 // A window seat: drawers, a long cushion, pillows.
 function seat(a,b){
   const y=drawers(a,b,1,7.4,teal,0x1f5c5c),n=3,s=(b-a)/n
   for(let i=0;i<n;i++)box(navy,CLOTH,a+(i+.5)*s,y+1.1,GAP/2+.2,s-.3,2.3,GAP-.6,1)
   for(const [t,c] of [[.09,mustard],[.2,coral],[.9,mint]])box(c,CLOTH,a+t*(b-a),y+6,2.8,9,8.4,2.8,1.3,-.22,0,(t-.5)*.16)
   return y+2.2
 }
 function shelf(a,b,y,depth=7.4){
   box(honey,LYING,(a+b)/2,y-.7,depth/2,b-a,1.4,depth,.3)
   for(const k of [-1,1]){const u=(a+b)/2+k*(b-a)*.38;box(walnut,UPRIGHT,u,y-3.4,.7,1,4.4,1.2,.2);box(walnut,UPRIGHT,u,y-2.7,depth*.36,.9,1,depth*.72,.2,.5)}
   return y
 }
 return {knob,bin,cubes,drawers,seat,shelf}
}
// Returns {update, tops}: places on the furniture for `toys` to stand on.
export function nursery(scene,{door=null}={}){
 const kit=roomKit({x0,x1,z0,z1,FLOOR:0,TOP,wallColor:0x7c93b8,wallKind:MURAL,curtains:[mustard,coral]})
 const {rand,pick,panes,put,box,rod,turned,lamp,side,middle,finish,books,plant,frame,plain,windowAt,track,jar,toyCar}=kit
 const bins=[teal,mustard,coral,navy,mint,plum],tops=[]
 let place=null
 const stand=(id,u,y,w,turn=0,k=1,tilt=0)=>{const [x,z,a]=place;tops.push([id,x+u*cos(a)+w*sin(a),y,z-u*sin(a)+w*cos(a),a+turn,k*(big[id]??1),tilt])}
 const on=(x,z,a,build)=>side(x,z,a,()=>{place=[x,z,a];build()})
 // ---- Furniture ----------------------------------------------------------------------
 const {knob,bin,cubes,drawers,seat,shelf}=furniture(kit,bins)
 // A paper lantern: ribs, a warm skin and the cord up to the ceiling.
 function lantern(x,z,k){
   const r=7.4*k,y=TOP-9-r,points=[]
   for(let i=0;i<=22;i++){const a=-PI/2+PI*(.09+.82*i/22);points.push([r*cos(a)*(1+(i%2)*.035),r*.92*sin(a)])}
   turned(0xffc27a,LAMP,points,x,y,z,28);rod(walnut,PLAIN,x,y+r*.9,z,2.1*k,.6);rod(walnut,PLAIN,x,y-r*.9,z,2.1*k,.6)
   rod(iron,PLAIN,x,(TOP+y+r)/2,z,.16,TOP-y-r+.6);rod(cream,PLAIN,x,TOP-.5,z,2,1)
   lamp(x,y-3,z,0xffa850,1.55*k)
 }

 // ---- North: two windows with seats, and a tower of cubes between them --------------------
 on(0,z0,0,()=>{
   const a=58,b=38,y=43,holes=[[-62,y,a,b],[62,y,a,b]]
   plain(x1-x0,holes)
   for(const [u] of holes){windowAt(u,y,a,b);panes.push([u,y,a/2,b/2]);seat(u-32,u+32)}
   const h=cubes(-29,29,3,{h:9.4,fill:[[1,2,0,1,3],[0,1,2,0,0],[0,0,1,3,0]]})
   stand('castle',-13,h+.4,5,.15);stand('trex',7,h+.4,5,-.5,.9);stand('bear',20,h+.4,5,.1)
   shelf(-22,22,55);books(-20,-6,55,4,9);toyCar(2,55,4.2,coral,1,.3);plant(14,55,4,.75,{spread:1.2})
   for(const s of [-1,1]){
     const c=s*(W-23),q=cubes(c-22,c+22,2,{color:s>0?mustard:mint,back:s>0?0x8a5a18:0x3f6a58,kind:PLAIN})
     stand(s>0?'robot':'bowling',c-8,q+.4,5,.1);stand(s>0?'mushrooms':'hammerbox',c+12,q+.4,5,s*.2)
     shelf(c-15,c+15,42);books(c-13,c-2,42,4,9);plant(c+8,42,4,.8,{spread:1.3})
   }
   plant(-62-a*.28,y-b/2-1.7,4.4,.7);plant(62+a*.3,y-b/2-1.7,4.4,.7,{color:[0x6d9a3c,0x86ab48,0x4d7f38]});toyCar(62-a*.24,y-b/2-1.7,4.2,mustard,.9,.2)
 })

 // ---- East: the big bookcase and a cardboard run off the shelves -----------------------------
 on(x1,0,-PI/2,()=>{
   // `door`: [from, to, height] of the way into the next room.
   if(door)plain(z1-z0,[[(door[0]+door[1])/2,door[2]/2,door[1]-door[0],door[2]]],[[door[0]-3,door[1]+3]])
   else plain(z1-z0)
   const end=door?door[0]-3:34,after=door?door[1]+3:36,mid=(end-34)/2
   const h=cubes(-34,end,5,{h:10,fill:[[1,1,3,1,2,1],[2,1,1,0,1,1],[1,1,2,1,1,3],[1,3,1,1,1,1],[0,0,1,0,0,0]]})
   box(honey,LYING,mid,h+1.4,GAP/2+.4,door?end+34.6:72,1.6,GAP+1.6,.5);for(const u of door?[-24,-5]:[-24,0,24]){rod(0xffd9a0,LAMP,u,h-1.6,GAP-1.6,1,.5);lamp(u,h-5,GAP+3,0xffa850,.9)}
   stand('basket',-22,h+2.2,5,.1,1.15);stand('triceratops',door?-10:-4,h+2.2,5,.4,door?1.2:1.5);plant(door?1:20,h+2.2,5,.95,{spread:1.3})
   // Low drawers left and right of it.
   for(const s of [-1,1]){
     const a=s>0?after:-D+2,b=s>0?D-2:-36,y=drawers(a,b,2,6.6,s>0?coral:navy,s>0?0x8f3220:0x1c2d52)
     if(s<0){
       stand('trainset',-104,y,5,PI/2);stand('rings',-90,y,5);stand('xylophone',-76,y,5,PI/2-.2);jar(-62,y,5,mustard,6,honey);books(-56,-42,y,5,10)
       for(const [u,w,h,c] of [[-98,20,15,mustard],[-72,17,22,coral],[-50,18,13,mint]])frame(u,40+(w-18),1,w,h,(x,yy,ww)=>{box(c,PLAIN,x,yy,ww,w-2,h-2,.1);toyCar(x,yy-3,ww-.8,c===mustard?navy:cream,.95)})
     }else{
       // From the bookcase down over a tower of boxes.
       track([[after+1,h-9],[54,h-9],[78,30],[96,30],[114,y+.8]],5.2,7)
       box(0xc99555,CARD,door?49:46,y+6,5,13,12,8.4,.3);box(tape,PLAIN,door?49:46,y+12.1,5,2.4,.3,8.6);box(0xb98448,CARD,88,y+4.6,5,15,9,8.4,.3,0,.04);box(tape,PLAIN,88,y+9.2,5,2.4,.3,8.6)
       stand('fireengine',66,y,5,PI/2)
     }
   }
 })

 // ---- West: a workbench for the cars under a pegboard, and a dresser ---------------------------
 on(x0,0,PI/2,()=>{
   plain(z1-z0)
   const y=drawers(-40,40,2,7,teal,0x1f5c5c)
   box(0xb98a52,CARD,0,37,.9,78,30,1.4,.4);for(const k of [-1,1]){box(honey,LYING,0,37+k*15.4,1.2,80,1.6,2.2,.4);box(honey,UPRIGHT,k*39.4,37,1.2,1.6,32,2.2,.4)}
   for(let i=0;i<19;i++)for(let j=0;j<7;j++)rod(0x7a5428,PLAIN,-36+i*4,25+j*4,1.62,.34,.1,PI/2,0,0)
   // Bodies on hooks, tires on pegs, tools in a row.
   for(const [i,c] of [coral,teal,mustard].entries()){const u=-29+i*13;toyCar(u,41,4,c,1.15);for(const k of [-1,1])rod(iron,METAL,u+k*3,41.6,2.6,.22,3.4,PI/2)}
   for(let i=0;i<6;i++){const u=-32+i*6.4;put(ring(1.75,.85),iron,PLAIN,u,30,2.7);rod(i%2?orange:cream,METAL,u,30,2.6,1.15,1.7,PI/2)}
   for(const [i,c] of [coral,mustard,teal,navy].entries()){const u=16+i*5;rod(c,PLAIN,u,45,2.6,1-.1*i,5.4);rod(0xb9bcc6,METAL,u,38.6,2.6,.34,8);rod(iron,PLAIN,u,41.9,2.6,.6,.7)}
   box(cream,PLAIN,25,28,1.8,18,9,.2,0,0,0,-.03);for(let i=0;i<3;i++)box(i?iron:tape,PLAIN,24-i,30-i*2,2,12-i*3,.6,.1,0,0,0,-.03)
   // On the bench: a radio, a car on a stand, boxes of parts.
   box(iron,PLAIN,-26,y+4.4,5,12,8,5.6,1);for(const k of [-1,1]){rod(orange,METAL,-26+k*3.2,y+5,8,1.5,.6,PI/2);rod(cream,METAL,-26+k*3.2,y+5,8.6,.5,1.6,PI/2)}rod(0xb9bcc6,METAL,-22,y+13,4,.24,11);box(mint,LAMP,-26,y+7.2,7.9,4,1.4,.1)
   box(walnut,LYING,-4,y+.9,5,11,1.8,6,.4);box(walnut,UPRIGHT,-4,y+3,5,4,3,4,.4);toyCar(-4,y+4,5,orange,1.25,.12)
   for(const [i,c] of [coral,mustard,navy].entries()){box(c,PLAIN,13+i*8.4,y+2.3,5.4,7.4,4.6,6,.5);box(cream,PLAIN,13+i*8.4,y+2.4,8.5,4,1.6,.2)}
   rod(iron,METAL,37,y+7,3,.5,14);rod(iron,METAL,33,y+15.6,4.6,.4,10,0,0,PI/2.5);turned(orange,METAL,[[1,4],[1.5,3.8],[4,0],[3.6,0],[0,3]],28.6,y+13,5.4,20,0,0,.2);rod(0xffd9a0,LAMP,28.6,y+13.2,5.4,2.4,.5);lamp(28,y+10,8,0xffa850,1.5)
   box(0xffd9a0,LAMP,0,55,5,60,.7,1);box(honey,LYING,0,56.2,4,64,1.6,7,.4);lamp(-18,52,8,0xffa850,1.1);lamp(18,52,8,0xffa850,1.1)
   // Trophies on the top.
   for(const [i,u] of [-24,-8,10,26].entries()){const k=1-.1*(i%3);turned([mustard,0xc9ced8,copper,mustard][i],METAL,[[0,0],[2.2*k,0],[2.2*k,1.6*k],[.6*k,2.2*k],[.6*k,4*k],[2.8*k,6.4*k],[3*k,9*k],[2.6*k,9*k],[0,5*k]],u,57,4,18);for(const s of [-1,1])put(handle(k),[mustard,0xc9ced8,copper,mustard][i],METAL,u+s*3*k,64.2*1-(1-k)*7,4)}
   // Dresser with toys left, cubes right.
   {const q=drawers(-D+2,-42,3,6.4,mustard,0x9a6a18);stand('castle',-104,q,5,.1);stand('teaset',-86,q,5,.1);for(let i=0;i<6;i++)stand('block'+i,-73.5+(i<3?i*2.9:i<5?1.3+(i-3)*2.9:2.8),q+(i<3?0:i<5?2.7:5.4),5,.2*sin(i*2),3);stand('excavator',-54,q,5,.6)}
   {const q=cubes(42,D-2,2,{fill:[[1,0,2,1,0,3,1]]});stand('roadworks',54,q+.4,5,PI/2-.2);stand('sticks',68,q+.4,5);stand('roller',80,q+.4,5,.7);stand('speedboat',94,q+.4,5,PI/2);plant(110,q+.4,5,1,{spread:1.3})}
   for(const s of [-1,1]){const c=s*82;shelf(c-26,c+26,44);books(c-24,c-9,44,4,10);toyCar(c,44,4.4,s>0?teal:coral,1.1,.25);plant(c+12,44,4,.8,{spread:1.3});box(0xc99555,CARD,c+21,48,4.2,9,8,6.6,.3);box(tape,PLAIN,c+21,52.1,4.2,2,.3,6.8)}
 })

 // ---- South: the door and a stage for drawings -----------------------------------------------
 on(0,z1,PI,()=>{
   plain(x1-x0)
   // The door stands in a deep frame, level with the cupboards beside it.
   const d=10
   for(const s of [-1,1])box(cream,PLAIN,d+s*15,30,GAP/2,3.4,60,GAP+.6,.5);box(cream,PLAIN,d,61,GAP/2,34,4,GAP+1.4,.7);box(coral,PLAIN,d,29.6,GAP-1.6,26.8,59,1.6)
   for(const [y,h] of [[45,22],[16,24]])for(const s of [-1,1]){box(0x8f3220,PLAIN,d+s*6.2,y,GAP-.6,10.4,h,.4);box(coral,PLAIN,d+s*6.2,y,GAP-.4,8.8,h-1.8,.6,.3)}
   knob(d-10.6,28,GAP-.8,copper,1.5);box(cream,PLAIN,d,55,GAP-.5,15,3.4,.3,0,0,0,.02);for(let i=0;i<6;i++)box(i%2?tape:orange,PLAIN,d-5.4+i*2.2,55,GAP-.2,1.2,1.6+(i%3)*.4,.2)
   const y=drawers(28,W-2,2,6.8,navy,0x1c2d52)
   stand('bus',38,y,5,PI/2+.2,2.2);stand('hammerbox',56,y,5);stand('castle',78,y,5,.1);stand('rings',94,y,5);books(102,124,y,5,11)
   const q=cubes(-W+2,-9,2,{color:mint,back:0x3f6a58,kind:PLAIN})
   stand('bowling',-20,q+.4,5);stand('fireengine',-36,q+.4,5,PI/2+.3);stand('robot',-54,q+.4,5);stand('trainset',-74,q+.4,5,PI/2);stand('xylophone',-92,q+.4,5,PI/2);stand('mushrooms',-110,q+.4,5,.2)
   // Drawings on a string, held by pegs.
   rod(iron,PLAIN,-68,53,1.4,.14,104,0,0,PI/2)
   const art=[[coral,cream],[teal,mustard],[navy,orange],[mustard,navy],[mint,coral],[plum,cream]]
   for(const [i,[a,b]] of art.entries()){
     const u=-112+i*17.6,w=13,h=i%2?10:15,v=52-h/2
     box(cream,PLAIN,u,v,1.6,w,h,.14,0,0,0,(i%3-1)*.03);box(a,PLAIN,u,v-h*.2,1.75,w-1.6,h*.45,.1);put(disc(h*.17),b,PLAIN,u+(i%2?2.4:-2),v+h*.18,1.8)
     toyCar(u-(i%2?1:0),v-h*.12,1.2,b,.62);for(const s of [-1,1])box(honey,UPRIGHT,u+s*w*.36,52.6,1.9,.7,2.6,.7,.1)
   }
   for(const y of [40]){shelf(40,112,y);books(43,62,y,4,10);toyCar(70,y,4.4,mustard,1.2,.2);jar(80,y,4,teal,6);plant(89,y,4,.9,{spread:1.4});toyCar(102,y,4.4,teal,1.2,-.2)}
   frame(76,62,1,44,14,(x,yy,w)=>{for(let i=0;i<22;i++)for(let j=0;j<7;j++)if((i+j)%2)box(iron,PLAIN,x-21+i*2,yy-6+j*2,w,2,2,.1);box(orange,PLAIN,x,yy,w+.2,34,7,.2)})
 })

 // ---- Ceiling, lanterns, and the lamps of the furniture in the room ----------------------------
 middle(()=>{
   box(0xd8c6b4,PLAIN,0,TOP+.6,0,x1-x0+4,1.2,z1-z0+4)
   for(let i=0;i<6;i++)box(walnut,LYING,0,TOP-1.8,z0+(i+.5)*(z1-z0)/6,x1-x0,4,5,.4)
   for(const l of lanterns)lantern(...l)
 })
 return {tops,update:finish(scene,{sun:[.3,.16,-1],windows:['z',z0],hills:42,low:0xa88084,high:0x9a9cd0})}
}
