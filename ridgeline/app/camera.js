import {deckAt,TOL,desk,posts,floorAt,offRoom} from './playroom.js'
const {sin,cos,atan2,asin,hypot,max,min,abs,exp,tanh,PI}=Math

export function blocked(x,y,z){
 if(offRoom(x,z,.35)||floorAt(x,z,y,.22)>y-.22)return true
 if(Math.abs(x-desk.x)<desk.w/2+.25&&Math.abs(z-desk.z)<desk.d/2+.25&&y>desk.h-1.3&&y<desk.h+.3)return true
 for(const [u,v,r,h] of posts)if(y<h+.25&&(u-x)**2+(v-z)**2<(r+.24)**2)return true
 return deckAt(x,z,y+.46-TOL,.4)>y-.25
}

// How far a straight line gets from the vehicle towards the lens before it
// meets something solid.
export function clearDistance(pivot,lens,solid=blocked){
 const x=lens.x-pivot.x,y=lens.y-pivot.y,z=lens.z-pivot.z,length=hypot(x,y,z),steps=Math.ceil(length/.18)
 for(let i=1;i<=steps;i++){const f=i/steps;if(solid(pivot.x+x*f,pivot.y+y*f,pivot.z+z*f))return max(.18,(i-1)*length/steps)}
 return length
}

// ---- Keeping the vehicle in view ---------------------------------------------------
// A steep way down puts the ramp a vehicle came from between it and the lens.
// The crane swings the lens over whatever is in the way, or under or past it
// where that is nearer, at the same distance from the vehicle.
// Away from the offroad trials the crane is `calm`: most of what crosses the
// line of sight is a bump or a post that is gone in a moment, and dodging all
// of it made the picture nod. There it waits, moves slowly and stays put.
const KEEN={wait:0,ahead:true,out:8,rush:16,back:2.2,hold:.35},CALM={wait:.3,ahead:false,out:3.2,rush:3.2,back:1.3,hold:1.1}
const DEG=PI/180,TOP=80*DEG,LOW=7*DEG
// Every place the lens may go, nearest first: [up, round, cost], in radians.
const moves=[]
for(let up=-28;up<=80;up+=4)for(const round of [0,-9,9,-18,18,-30,30,-45,45])moves.push([up*DEG,round*DEG,abs(up)*(up<0?1.15:1)+abs(round)*1.25])
moves.sort((a,b)=>a[2]-b[2])
export function createCrane(){
 let up=0,round=0,boom=Infinity,wait=0,soon=null,count=0,shut=0,climb={v:0},swing={v:0}
 const lens={x:0,y:0,z:0}
 function clear(pivot,length,pitch,turn,hides){
   const c=cos(pitch)*length
   lens.x=pivot.x+sin(turn)*c;lens.y=pivot.y+sin(pitch)*length;lens.z=pivot.z+cos(turn)*c
   const free=clearDistance(pivot,lens,hides)
   return free>length-1e-6?length:free
 }
 function find(pivot,length,pitch,turn,hides){
   for(const m of moves){
     const e=pitch+m[0]
     if(m[0]&&(e>max(TOP,pitch)||e<min(LOW,pitch)))continue
     if(clear(pivot,length,e,turn+m[1],hides)===length)return m
   }
   return null
 }
 return {
   get up(){return up},get round(){return round},
   reset(){up=round=wait=count=shut=climb.v=swing.v=0;boom=Infinity;soon=null},
   // `pivot` is the vehicle, `at` the place the lens would like. Moves `at`.
   // `hides(x,y,z)` tells whether a point is inside something solid.
   place(pivot,at,velocity,dt,hides,calm=false){
     const pace=calm?CALM:KEEN
     const dx=at.x-pivot.x,dy=at.y-pivot.y,dz=at.z-pivot.z,length=hypot(dx,dy,dz)
     if(length<.3)return 0
     const pitch=asin(dy/length),turn=atan2(dx,dz)
     let now=find(pivot,length,pitch,turn,hides)
     // Look a third of a second ahead, so the lens is up before a drop begins.
     // Every other frame will do.
     const s=.34
     if(!pace.ahead)soon=null
     else if(count++%2===0)soon=find({x:pivot.x+velocity.x*s,y:pivot.y+min(0,velocity.y)*s,z:pivot.z+velocity.z*s},length,pitch,turn,hides)
     const lost=!now
     now??=[0,0,0]
     shut=now[2]?shut+dt:0
     let toUp=now[0],toRound=now[1]
     // Not blocked for long enough yet: stay as it is.
     if(toUp||toRound){if(shut<pace.wait){toUp=up;toRound=round}}
     if(soon&&soon[2]>now[2]&&!lost){toUp=soon[0];toRound=soon[1]}
     // Go at once, come back at leisure.
     const more=abs(toUp)>abs(up)+.01||toUp*up<0,wide=abs(toRound)>abs(round)+.01
     wait=more||wide?pace.hold:max(0,wait-dt)
     const free=clear(pivot,length,min(max(TOP,pitch),pitch+up),turn+round,hides)===length
     const rush=!free&&!lost?pace.rush:0
     if(calm){
       // Springs start and stop softly.
       up=settle(climb,up,more||!wait?toUp:up,more?pace.out:pace.back,dt)
       round=settle(swing,round,wide||!wait?toRound:round,wide?pace.out:pace.back,dt)
     }else{
       const rate=rush||(more?pace.out:wait?0:pace.back),turning=rush||(wide?pace.out:wait?0:pace.back)
       up+=(toUp-up)*(1-exp(-dt*rate));round+=(toRound-round)*(1-exp(-dt*turning))
     }
     const e=min(max(TOP,pitch),pitch+up),a=turn+round
     // Nothing is clear, or the crane is still on its way: come closer instead.
     const room=clear(pivot,length,e,a,hides)
     if(calm){
       // Something passing between is let by. Only a lens inside something solid
       // moves in, to the near side of it.
       const inside=room<length&&hides(lens.x,lens.y,lens.z),to=inside?max(.9,room):length
       boom=min(length,boom);boom+=(to-boom)*(1-exp(-dt*(inside?12:2.5)))
     }else boom=room<length?min(boom,max(.9,room)):min(length,(boom<length?boom:length)+(length-min(boom,length))*(1-exp(-dt*5)))
     const c=cos(e)*boom
     at.x=pivot.x+sin(a)*c;at.y=pivot.y+sin(e)*boom;at.z=pivot.z+cos(a)*c
     return boom/length
   }
 }
}

// ---- Past what stands in the road -----------------------------------------------
// On the race tracks the lens goes round an island on the car's side. `aside(p,way)`
// moves a point clear of it. The lens eases over instead of being pushed.
export function createNudge(){
 const push={x:{v:0},z:{v:0}},want={x:0,y:0,z:0},last={x:0,z:0}
 let x=0,z=0,way=0,beside=false
 return {
   // `off` is how far right of the middle the car is. While the lens is beside an island
   // it stays on its side, even if the car has crossed over behind it.
   place(at,car,off,aside,dt){
     if(!beside&&abs(off)>.5||!way)way=off<0?-1:1
     want.x=at.x;want.y=at.y;want.z=at.z;beside=!!aside(want,way)
     // The far side is a long way over, so it takes its time.
     const u=want.x-at.x,w=want.z-at.z,rate=12-7*min(1,hypot(u-x,w-z)/3)
     if(!(hypot(car.x-last.x,car.z-last.z)<3)){way=off<0?-1:1;x=u;z=w;push.x.v=push.z.v=0}
     else{x=settle(push.x,x,u,rate,dt);z=settle(push.z,z,w,rate,dt)}
     last.x=car.x;last.z=car.z
     at.x+=x;at.z+=z
   }}
}

// ---- Following ----------------------------------------------------------------------
// The lens floats behind the vehicle on springs, the way big open-world driving
// games do it: it swings wide in a turn, falls back under power, closes up under
// braking, and lets the vehicle bounce in the picture instead of bouncing along.
// All springs are critically damped, so nothing swings past, and solved exactly,
// so they feel the same at 30 and at 175 frames a second.

// One spring step toward a place that stands still. `s.v` is its speed.
export function settle(s,x,to,w,dt){
 const d=x-to,k=(s.v+w*d)*dt,e=exp(-w*dt)
 s.v=(s.v-w*k)*e
 return to+(d+k)*e
}
const wrap=a=>atan2(sin(a),cos(a)),smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const FLOAT={
 turn:5.2,swing:.5,   // how fast it comes round, and the angle past which it hurries
 slide:.65,           // share of the way the vehicle travels over the way it points
 body:4.6,reach:1.15, // hold on the vehicle's place, and how far it may drift from it
 rise:5.5,drop:.9,    // hold on its height, and the distance past which it hurries
 floor:.55
}
export function createChase(){
 const turning={v:0},rising={v:0},sloping={v:0},lifting={v:0},pacing={v:0}
 let heading=0,goal=0,level=0,slope=0,lift=0,pace=0,fresh=true
 const last={x:0,y:0,z:0},off={x:0,z:0,vx:0,vz:0},old={x:0,z:0},drift={x:0,z:0},lens={x:0,z:0}
 return {
   get heading(){return heading},get level(){return level},get pace(){return pace},
   // How far the lens is from its place behind the vehicle.
   drift,
   // Look a little into the turn.
   get lean(){return .32*tanh(turning.v*.16)},
   reset(p,yaw){
     heading=goal=yaw;level=p.y;slope=lift=pace=0;fresh=true
     turning.v=rising.v=sloping.v=lifting.v=pacing.v=off.x=off.z=off.vx=off.vz=drift.x=drift.z=0
     last.x=p.x;last.y=p.y;last.z=p.z
   },
   // `hold`: keep looking the same way, for a vehicle in the air or on its roof.
   follow(p,yaw,dt,{hold=false,hurry=1}={}){
     if(!(dt>0))return
     if(!(hypot(p.x-last.x,p.y-last.y,p.z-last.z)<3))this.reset(p,yaw)
     const vx=(p.x-last.x)/dt,vy=(p.y-last.y)/dt,vz=(p.z-last.z)/dt,speed=hypot(vx,vz)
     last.x=p.x;last.y=p.y;last.z=p.z
     // Place: the lens has weight, so a change of speed leaves it behind.
     if(fresh){old.x=vx;old.z=vz;slope=vy;fresh=false}
     const w=FLOAT.body*hurry
     off.vx-=vx-old.x;off.vz-=vz-old.z;old.x=vx;old.z=vz
     for(const [x,v] of [['x','vx'],['z','vz']]){
       const k=(off[v]+w*off[x])*dt,e=exp(-w*dt)
       off[x]=(off[x]+k)*e;off[v]=(off[v]-w*k)*e
     }
     const far=hypot(off.x,off.z),keep=far>1e-6?FLOAT.reach*tanh(far/FLOAT.reach)/far:1
     drift.x=off.x*keep;drift.z=off.z*keep
     pace=settle(pacing,pace,speed,2.2,dt)
     // Direction: between where it points and where it goes, so that a slide
     // shows the side of the car and does not throw the picture round.
     if(!hold){
       const slide=speed>.01?wrap(atan2(-vx,-vz)-yaw):0
       goal=yaw+FLOAT.slide*smooth(1.5,5,speed)*smooth(-.1,.55,cos(slide))*slide
     }
     const behind=wrap(goal-heading)
     heading=wrap(settle(turning,heading,heading+behind,(FLOAT.turn+4.5*(behind/FLOAT.swing)**2/(1+(behind/FLOAT.swing)**2))*hurry,dt))
     // Height: slow for bumps, and a long climb or fall does not run away.
     slope=settle(sloping,slope,vy,4,dt)
     const w2=FLOAT.rise,to=p.y+slope*1.6/w2,gap=abs(p.y-level)/FLOAT.drop
     level=settle(rising,level,to,w2+7*gap*gap/(1+gap*gap),dt)
   },
   // Keeps the lens at `y` off the ground: it glides over what lies under it.
   // `height(x,z)` is sampled all round and ahead of the lens, so that it is up
   // before the ground is.
   above(x,y,z,dt,height){
     let floor=height(x,z)
     const hard=floor+.24,known=dt>0&&hypot(x-lens.x,z-lens.z)<3
     const u=known?(x-lens.x)/dt:0,v=known?(z-lens.z)/dt:0
     lens.x=x;lens.z=z
     for(const [i,j] of [[.8,0],[-.8,0],[0,.8],[0,-.8],[u*.14,v*.14],[u*.28,v*.28]])floor=max(floor,height(x+i,z+j))
     const need=max(0,floor+FLOAT.floor-y)
     lift=max(0,settle(lifting,lift,need,need>lift?11:2.6,dt))
     if(y+lift<hard){lift=hard-y;lifting.v=max(0,lifting.v)}
     return y+lift
   }
 }
}
