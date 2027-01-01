// The Grater Escape: a lane with three cheese graters as gates. Somebody stands on the plate before a gate and holds it up while
// the other drives through, to the next plate. Alone, a box of sugar holds it. From ridgeline-unreal, Roam/RidgeGraterRules.h and
// RidgeGrater.cpp. Metres; `way`: along the lane from its first gate on, `side`: off its middle line. No renderer or DOM imports.
const {abs,hypot,min,max}=Math
// The first gate stands at this place, the lane runs toward +x.
export const LANE={x:162.6,y:-28,z:-62.5,gates:3,room:12,last:8,half:4.2,plate:3.2,wide:2.7,long:1.7,cheese:28.4,at:3.2,open:3.45,up:3,down:7,
 dwell:.35,nearby:45,free:25,again:6,back:4.5,sinks:.03,end:32,wall:2.14,thick:.36,post:4.85}
export const plateAt=i=>LANE.plate+(i-1)*LANE.room,gateAt=i=>i*LANE.room
export const spotAt=(side,way,up=0)=>[LANE.x+way,LANE.y+up,LANE.z-side]
export const inLane=(x,y,z)=>({side:LANE.z-z,way:x-LANE.x,up:y-LANE.y})
export const onPlate=(i,side,way)=>abs(side)<LANE.wide&&abs(way-plateAt(i))<LANE.long
// Somebody in the room behind gate i who wants out. Not while standing on a plate, which has its own say.
export const behind=(i,side,way)=>abs(side)<LANE.half&&way>gateAt(i)+.3&&way<gateAt(i)+LANE.back&&!(i+1<LANE.gates&&onPlate(i+1,side,way))
export const middle=spotAt(0,LANE.end/2)
// Something heavy for whoever comes alone. The line reaches it from one plate to the next.
export const SUGAR_REACH=15
const [sx,,sz]=spotAt(4.8,plateAt(0))
export const sugar={name:'LoadSugar',kind:'book',w:.63,h:.975,d:.48,off:0,mass:2,x:sx,y:LANE.y+.99,z:sz}
// What is fixed, as boxes for the sugar: {x,y,z,half}. And the gates, which move.
export const walls=[...[1,-1].flatMap(s=>[0,1,2].map(k=>{const a=k*LANE.room+.55,b=k===2?LANE.end:(k+1)*LANE.room-.55;return [s*(LANE.half+LANE.thick/2),(a+b)/2,LANE.wall/2,(b-a)/2,LANE.wall/2,LANE.thick/2]})),
 [0,LANE.end+LANE.thick/2,LANE.wall/2,LANE.thick/2,LANE.wall/2,LANE.half+LANE.thick],...[1,-1].flatMap(s=>[0,1,2].map(k=>[s*(LANE.post+.12),gateAt(k),1.6,.75,1.6,.65])),
 ...[1,-1].flatMap(s=>[[1.1,10.9],[13.1,22.9],[25.1,31.6]].map(([a,b])=>[s*5.35,(a+b)/2,.62,(b-a)/2,.62,.63]))]
 .map(([side,way,up,...half])=>{const [x,y,z]=spotAt(side,way,up);return {x,y,z,half,turn:0,pitch:0}})
export const GATE=[.12,1.85,LANE.half+.05]
// The lane itself. held: something stands on the plate. out: somebody wants back out. most: how far down each gate may come, over
// whatever is below it.
export function createLane(){
 const high=[0,0,0],stood=[0,0,0];let won=0,empty=0,taken=false
 return {high,get taken(){return taken},
   step(held,out,most,inside,dt){
     won=max(0,won-dt);empty=inside?0:empty+dt
     if(taken&&won<=0&&empty>LANE.again)taken=false
     for(let i=0;i<3;i++)stood[i]=held[i]?stood[i]+dt:0
     for(let i=0;i<3;i++){
       // A plate opens the gate before it and keeps the one behind it open, so that the friend who held that one can follow.
       const up=taken||out[i]||stood[i]>LANE.dwell||i<2&&stood[i+1]>LANE.dwell
       high[i]=up?min(LANE.open,high[i]+LANE.up*dt):max(0,high[i]-LANE.down*dt,min(high[i],most[i]))
     }
   },
   take(){if(taken)return false;taken=true;won=LANE.free;empty=0;return true}}
}
// What comes next, [what, which gate]. sugar: the plate the box lies on, or -1. mine: it hangs on this player's line.
export function gates(side,way,high,held,alone,lies,mine){
 let g=0;while(g<3&&way>gateAt(g)+.5)g++
 if(g>=3)return ['gateCheese',g]
 if(alone)return [lies===g?mine?'gateFree':'gateGo':mine?'gateBring':g?'gateAgain':'gateSugar',g]
 if(onPlate(g,side,way))return [g<2&&held[g+1]?'gateGo':'gateHold',g]
 return [high[g]>2.4?'gateGo':'gateStand',g]
}
// ---- What the server keeps --------------------------------------------------------------------
// who(): everybody who drives, as server sockets. news(what, ids). world(): a promise of the physics for the sugar.
export function createGrater({who,cars,news,world}){
 const lane=createLane(),held=[false,false,false],out=[false,false,false],most=[0,0,0];let look=0,inside=false,helpers=0,physics=null,making=false,empty=0
 let row=[sugar.x,sugar.y,sugar.z,0,0,0,1],push=[0,0,0]
 const far=s=>hypot(s.state[1]-middle[0],s.state[7]-middle[1],s.state[2]-middle[2])
 function see(){
   held.fill(false);out.fill(false);most.fill(0);inside=false;helpers=0;let there=false
   const add=(p,long,tall,drives)=>{
     const {side,way,up}=p;if(up<-.5||up>4)return
     for(let i=0;i<3;i++){held[i]||=onPlate(i,side,way);out[i]||=drives&&behind(i,side,way);if(abs(side)<LANE.half&&abs(way-gateAt(i))<long)most[i]=max(most[i],up+tall+.05)}
     inside||=drives&&abs(side)<LANE.half&&way>0&&way<LANE.end
   }
   for(const s of who()){
     if(far(s)>LANE.nearby)continue
     helpers++;const p=inLane(s.state[1],s.state[7],s.state[2]);add(p,2.1,1.3,true)
     there||=abs(p.side)<LANE.half&&abs(p.way-LANE.cheese)<LANE.at&&p.up<3
   }
   if(physics)add(inLane(...row),.95,.98,false)
   if(there&&lane.take())news('grater',who().filter(s=>far(s)<LANE.nearby).map(s=>s.id))
 }
 return {
   get high(){return lane.high},get held(){return held},get taken(){return lane.taken},get alone(){return helpers<2},
   get row(){return row},get real(){return !!physics},push(x,y,z){push[0]+=x;push[1]+=y;push[2]+=z},
   tick(dt){
     if((look-=dt)<=0){see();look=helpers?.05:.5}
     lane.step(held,out,most,inside,dt)
     if(who().some(s=>far(s)<60)){empty=0;if(!physics&&!making){making=true;world().then(w=>{making=false;physics=w},e=>{console.error('No physics for the sugar',e)})}}
     else if(physics&&(empty+=dt)>20){physics.dispose();physics=null}
     if(physics){
       if(push.some(Boolean))physics.push(0,...push)
       try{lane.high.forEach((h,i)=>physics.gate(i,...spotAt(0,gateAt(i),.03+h+GATE[1]),dt));physics.step(new Set(cars().filter(s=>far(s)<40)),dt);row=physics.snapshot()[0]}
       catch(e){console.error('The sugar stopped',e);physics.dispose();physics=null}
     }
     push=[0,0,0]
   },
   dispose(){physics?.dispose();physics=null}
 }
}
