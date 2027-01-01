// The computer's drivers of the free roam games, Crumbs, Pepper and Biscuit, for whoever plays alone. The first half is what they
// want and how they get there with gas and steering alone, as a player would (from ridgeline-unreal, Roam/RidgeRivalRules.h);
// it has no imports of its own beside the rules. The second half drives them: with the same physics as everybody, in the browser
// of the one who plays. The server passes their places on like any other driver's.
import {SEATS,CROWN,LOAD,RESULT,TRAIL} from './roamrules.js'
import {STEP,collideRigs} from './physics.js'
import {stamp} from './clock.js'
const {sin,cos,atan2,hypot,min,max,abs,sqrt,random,floor,PI}=Math
const clamp=(x,l,h)=>max(l,min(h,x)),turned=a=>atan2(sin(a),cos(a)),flat=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const CREW=['Crumbs','Pepper','Biscuit']
const SKILL=[.85,1,.92]
export const ANGLES=[0,.35,-.35,.8,-.8,1.4,-1.4],REACH=17
const FAST=15,SLOW=5,LEASH=32,STUCK=1.1,BACK=1.1,LANE=6.6,ROUND=4.7
// Away from the nearest of those who hunt: the best of twelve places around, not into a corner far from the middle.
function flee(me,from,middle,heading){
 let best=middle,most=-1e9
 for(let k=0;k<12;k++){
   const a=heading+k*PI/6,p={x:me.x+14*cos(a),z:me.z+14*sin(a)},near=min(40,...from.map(f=>flat(p,f)))
   const good=near-1.5*max(0,flat(p,middle)-LEASH)-2.2*abs(turned(a-heading))
   if(good>most){most=good;best=p}
 }
 return best
}
// They play so that it stays close: whoever is far ahead of the best player dares less, whoever is far behind a little more.
export function ease(points,players,mine){
 const best=max(-1,...players.map(id=>points.get(id)??-1))
 if(best<0)return 1
 const ahead=(mine-best)/max(mine,best,15)
 return ahead>0?1-.22*ahead:1-.06*ahead
}
// Pantry Raid: along the lane toward the goal, straight there once it is near. How far along the lane a place is, and the other way round.
export function along(p){
 let sum=0,found=0,least=1e9
 for(let k=1;k<TRAIL.length;k++){
   const a=TRAIL[k-1],x=TRAIL[k].x-a.x,z=TRAIL[k].z-a.z,l=hypot(x,z),t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(l*l),0,1),d=hypot(a.x+x*t-p.x,a.z+z*t-p.z)
   if(d<least){least=d;found=sum+t*l}
   sum+=l
 }
 return found
}
export function laneAt(s){
 for(let k=1;;k++){const a=TRAIL[k-1],b=TRAIL[k],l=flat(a,b);if(s<=l||k===TRAIL.length-1){const t=clamp(s/l,0,1);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}s-=l}
}
// right: metres beside the lane, so that those who come the other way do not all meet head on.
export function route(from,to,right=0){
 const a=along(from),b=along(to);if(flat(from,to)<11||abs(a-b)<9)return to
 const way=b>a?1:-1,p=laneAt(a+9*way),q=laneAt(a+10*way),l=max(flat(p,q),1e-6)
 return {x:p.x-(q.z-p.z)/l*right,z:p.z+(q.x-p.x)/l*right}
}
// What driver `i` wants. `g`: {kind,stage,left,middle,spots,gone,holder}; `all`: [{id,x,z,h: heading,purse,bot}], those who play.
export function wish(g,all,i){
 const me=all[i],out={go:false,ram:false,pace:99}
 if(g.stage!=='on'||!me)return out
 const others=all.filter(d=>d!==me),nearest=may=>others.filter(may).sort((a,b)=>flat(a,me)-flat(b,me))[0]
 const closer=prey=>others.filter(d=>d!==prey&&d.bot&&(g.kind!=='jam'||d.purse)&&flat(prey,d)<flat(prey,me)).length
 const to=(p,o={})=>Object.assign(out,{go:true,to:p},o)
 if(g.kind==='butter'){
   if(g.holder===me.id)return to(flee(me,others,g.middle,me.h))
   const has=all.find(d=>d.id===g.holder)
   // Two hunt it, a third only follows.
   return has?to(has,{ram:true,pace:closer(has)>=2?8:99}):out
 }
 if(g.kind==='jam'){
   if(!me.purse){const from=others.filter(d=>d.purse);return to(flee(me,from,g.middle,me.h))}
   // Each rather one that no other of them is after.
   const prey=others.filter(d=>!d.purse).map(d=>[flat(d,me)+12*closer(d),d]).sort((a,b)=>a[0]-b[0])[0]
   return prey?to(prey[1],{ram:true}):out
 }
 if(g.kind==='top'){
   // Up on the crown, and there against whoever else is on it. Alone on its middle it stays.
   const k=nearest(d=>flat(d,g.middle)<CROWN+1.5),d=flat(me,g.middle)
   to(k&&d<CROWN+3?k:g.middle,{ram:!!k});out.go=!!k||d>1.2
   return out
 }
 if(g.kind==='bowl'){
   if(me.purse)return out
   const k=nearest(d=>!d.purse)
   if(k&&(floor(g.left/3)+i)%4===0&&flat(k,me)<7)return to(k,{ram:true,pace:8})
   // Round the bowl with the outer paddle, clear of the inner one, which comes the other way.
   const a=atan2(me.z-g.middle.z,me.x-g.middle.x)+.7
   return to({x:g.middle.x+LANE*cos(a),z:g.middle.z+LANE*sin(a)},{pace:ROUND})
 }
 if(g.kind==='raid'&&g.spots.length===2){
   const home=g.spots[me.side];if(me.purse)return to(route(me,home,1.3))
   // One of a team stays at home, in turns. Whoever is near a thief goes after it.
   const team=all.filter(d=>d.side===me.side),guard=team.length>1&&(floor(g.left/24)+team.indexOf(me))%team.length===0,thief=nearest(d=>d.side!==me.side&&d.purse>0)
   if(thief&&(guard||flat(thief,me)<16))return to(route(me,thief),{ram:flat(me,thief)<11})
   if(guard){const post=laneAt(me.side?along(home)-9:9);to(route(me,post));out.go=flat(me,post)>4;return out}
   return to(route(me,g.spots[1-me.side],1.3))
 }
 if(g.kind==='spill'){
   let best=null,least=1e9
   if(me.purse<LOAD)g.spots.forEach((p,s)=>{
     if(g.gone>>s&1)return
     // The nearest, but rather one it needs no turn for, and not all of them the same one.
     const d=flat(p,me)+4*abs(turned(atan2(p.z-me.z,p.x-me.x)-me.h))+(s%3===i%3?0:3)
     if(d<least){least=d;best=p}
   })
   if(me.purse&&(!best||g.left<12||me.purse>=3&&flat(me,g.middle)<least))return to(g.middle)
   return best?to(best):out
 }
 return out
}
// The hands of one of them. `free`: how far it is free along ANGLES, as a share of REACH. Steering is right positive.
export function createHands(skill=1){
 const o={gas:0,steer:0,skill,lost:false,wait:0,idle:0,reverse:0}
 let side=1,tries=0,since=0
 o.rest=()=>{o.idle=o.reverse=o.gas=o.steer=0}
 o.step=(me,speed,w,free,dt)=>{
   o.gas=o.steer=0;o.lost=false
   if((since+=dt)>12){since=0;tries=0}
   if(!w.go){o.idle=o.reverse=0;return}
   if(o.wait>0){o.wait-=dt;o.idle=0;return}
   const to=turned(atan2(w.to.z-me.z,w.to.x-me.x)-me.h),d=flat(w.to,me)
   if(o.reverse>0){o.reverse-=dt;o.gas=-.7;o.steer=-side;return}
   o.idle=abs(speed)<1?o.idle+dt:max(0,o.idle-2*dt)
   if(o.idle>STUCK){
     // Farther back each time.
     o.idle=0;o.reverse=BACK*(1+.35*tries);since=0
     const r=free[1]+free[3],l=free[2]+free[4];side=r>l?1:r<l?-1:to<0?-1:1
     if(tries%2)side=-side
     if(++tries>4){tries=0;o.reverse=0;o.lost=true}
     return
   }
   // The way that is free and leads there best. What it wants to hit is no obstacle, and nothing behind the goal either.
   let best=0,most=-1e9,open=1
   ANGLES.forEach((a,r)=>{const way=min(free[r]/clamp(d/REACH,.15,1),1),good=1.6*way-.55*abs(turned(to-a))-(way<.35?1.5:0);if(good>most){most=good;best=r;open=way}})
   const clear=min(free[0]*REACH,REACH)>=min(d,REACH)-.5||free[0]>=1
   const turn=abs(to)<.5&&clear?to:abs(to-ANGLES[best])<.25&&free[best]>=1?to:ANGLES[best]
   o.steer=clamp(turn*1.9,-1,1)
   let pace=o.skill*(FAST+(SLOW-FAST)*min(abs(turn)/.9,1))*(.35+.65*open)
   if(!(w.ram&&clear))pace=min(pace,2.5+sqrt(9*max(0,free[0]*REACH-2)))
   if(!w.ram)pace=min(pace,5+1.1*d)
   pace=min(pace,w.pace)
   o.gas=speed>pace+3?-1:speed>pace+1.5?-.4:speed>pace?0:.85
 }
 return o
}

// ---- Behind the wheel ----------------------------------------------------------------------
// `o`: make(vehicle number, height) a truck with this course's gears, height(x,z,y) the ground, hold(rig) walls and posts,
// open(x,y,z) whether a car has room there, send(id,state), rides(): numbers of vehicles they may take.
export function createRivals(o){
 let crew=[],carry=0,look=0,told=0,stage='',count=0
 const heading=a=>atan2(-cos(a),-sin(a))
 function set(list,at){
   if(list.length===crew.length&&list.every(([id],i)=>crew[i].id===id))return
   const rides=o.rides()
   crew=list.map(([id,k])=>{
     const index=rides.splice(floor(random()*rides.length),1)[0],r={id,k,index,level:Infinity,epoch:0,seq:0,hands:createHands(SKILL[k]),free:Array(7).fill(1),over:0,purse:0,held:false}
     r.rig=o.make(index,(x,z,y=r.level,head,wheels)=>o.height(x,z,y,head,wheels))
     put(r,at(id)??{...at(0),x:at(0).x+4*(k+1)})
     return r
   })
 }
 function put(r,p){
   r.level=p.y??Infinity;r.rig.supportHeight=null;r.rig.reset(p.x,p.z,p.a);r.level=r.rig.p.y;r.epoch=(r.epoch+1)%10000
   r.hands.rest();r.over=0
 }
 // Whether a car could go there: no wall, no post, no edge.
 function rays(r){
   const {p,yaw}=r.rig,h=heading(yaw)
   ANGLES.forEach((a,i)=>{
     let y=p.y-.3,far=REACH
     for(let d=1.5;d<=REACH;d+=1.5){
       const x=p.x+cos(h+a)*d,z=p.z+sin(h+a)*d,g=o.height(x,z,y+.9)
       if(!(abs(g-y)<1.1+(d<2)*.5)||!o.open(x,g,z)){far=max(0,d-1.5);break}
       y=g
     }
     r.free[i]=far/REACH
   })
 }
 return {
   get on(){return crew.length>0},ids:()=>crew.map(r=>r.id),set,
   place(id,p){const r=crew.find(r=>r.id===id);if(r&&p)put(r,p)},
   clear(){crew=[];stage=''},
   // `g` the game as wish() reads it, `drivers` everybody else who plays, `me` this browser's own vehicle. `again(id)`: where to set one down that is lost.
   update(dt,g,drivers,me,again){
     if(!crew.length)return
     const playing=g?new Set(g.rows.map(([id])=>id)):new Set(),purse=new Map(g?.rows.map(([id,,n])=>[id,n])??[]),side=new Map(g?.rows.map(([id,,,s])=>[id,s])??[]),points=new Map(g?.rows.map(([id,n])=>[id,n])??[])
     const mine=crew.map(r=>({id:r.id,x:r.rig.p.x,z:r.rig.p.z,h:heading(r.rig.yaw),purse:purse.get(r.id)??0,side:side.get(r.id),bot:true}))
     const all=[...mine.filter(d=>playing.has(d.id)),...drivers.filter(d=>playing.has(d.id)).map(d=>({...d,h:0,purse:purse.get(d.id)??0,side:side.get(d.id),bot:false}))]
     const now=g?.stage??'',starts=now==='on'&&stage!=='on';stage=now
     const top=max(0,...points.values()),scan=(look+=dt)>.09;if(scan)look=0
     for(const r of crew){
       const {rig,hands}=r,has=purse.get(r.id)??0,held=g?.holder===r.id
       // Each needs a while to see that the jam or the butter has changed hands.
       if(starts)hands.wait=.1+random()*.5
       else if(now==='on'&&(g.kind==='jam'&&has!==r.purse||g.kind==='butter'&&held!==r.held))hands.wait=.35+random()*.45
       r.purse=has;r.held=held;r.gas=r.steer=0
       hands.skill=SKILL[r.k]*ease(points,drivers.map(d=>d.id),points.get(r.id)??0)
       // Whoever has won turns a circle.
       if(now==='over'&&top>0&&points.get(r.id)===top&&!['bowl','top'].includes(g.kind)&&g.left>RESULT-3.5){r.gas=.55;r.steer=-1;continue}
       const w=g&&playing.has(r.id)?wish(g,all,all.findIndex(d=>d.id===r.id)):{go:false}
       if(!w.go){hands.rest();continue}
       if(scan)rays(r)
       r.over=1-2*(rig.q.x**2+rig.q.z**2)<.3?r.over+dt:0
       if(g.kind!=='bowl'&&(r.over>2.5||rig.p.y<g.middle.y-4||hypot(rig.p.x-g.middle.x,rig.p.z-g.middle.z)>75||hands.lost)){const p=again(r.id);if(p)put(r,p);hands.lost=false;continue}
       const s=sin(rig.yaw),c=cos(rig.yaw)
       hands.step(mine.find(d=>d.id===r.id),-rig.v.x*s-rig.v.z*c,w,r.free,dt)
       r.gas=hands.gas;r.steer=-hands.steer
     }
     // This browser's own car as it is now; what they do to it, it works out itself when their news arrives.
     const own=me&&{model:me.model,p:me.p.clone(),q:me.q.clone(),v:me.v.clone(),omega:me.omega.clone(),yaw:me.yaw}
     carry=min(.1,carry+dt)
     while(carry>=STEP){
       carry-=STEP
       for(const r of crew){
         const {rig}=r,before=rig.model
         rig.model=rig.gear
         const slow=g?.kind==='butter'&&g.stage==='on'&&r.held&&!g.alone?.88:1
         rig.power=slow;rig.step(r.gas*slow,r.steer,!r.gas&&stage!=='on')
         rig.model=before;o.hold(rig,STEP);r.level=rig.p.y
         if(!Number.isFinite(rig.p.lengthSq()+rig.v.lengthSq())){put(r,again(r.id)??{x:own?.p.x+5,z:own?.p.z,a:0});continue}
         if(own)collideRigs(rig,own,-1)
       }
       for(let i=0;i<crew.length;i++)for(let j=i+1;j<crew.length;j++)collideRigs(crew[i].rig,crew[j].rig,1)
       if(own)own.p.addScaledVector(own.v,STEP)
     }
     if((told+=dt)<.033)return
     told=0
     const at=stamp(performance.now())
     for(const {id,index,rig,epoch,...r} of crew){
       const c=crew.find(x=>x.id===id);c.seq=(c.seq+1)%10000
       o.send(id,[rig.p.x,rig.p.z,rig.yaw,rig.v.length(),rig.v.x,rig.v.z,rig.p.y,...rig.q.toArray(),rig.steer,rig.spin,...rig.wheels.map(w=>w.length),index,...rig.model.settings,rig.omega.y,0,c.seq,...rig.wheels.map(w=>w.spin),epoch,rig.v.y,at].map(v=>+v.toFixed(4)))
     }
   }}
}
