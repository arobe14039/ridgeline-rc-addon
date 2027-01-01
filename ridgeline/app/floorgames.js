// The games on the Kitchen's floor that are always open, as in the Unreal version: bubble wrap to pop, a xylophone for
// wheels, the Toadstool Patch, the clockwork mouse, the secret Biscuit Ball, and everything that stands in rows to be
// knocked down. Each game looks at the vehicles it shows, and what runs by itself runs by the clock all players share, so
// nothing has to be sent. moverpack.js draws it. No renderer imports: tests read it in Node. Web axes, metres, y up.
import {slot,place,times} from './movers.js'
import {chimes,pops,patch,mouse,ball,crane} from './floordata.js'
import {airClock} from './clutter.js'
import {outline} from './props.js'
const {floor,ceil,min,max,abs,sin,cos,exp,hypot,atan2,PI,sign,random}=Math
const unit=v=>max(0,min(1,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=unit((v-a)/(b-a));return v*v*(3-2*v)},frac=v=>v-floor(v)
const GONE=1e-4,pace=m=>hypot(m.v.x,m.v.y,m.v.z)
// A point of the vehicle in the world, and a point of the world as the vehicle has it.
const turned=(q,x,y,z,s=1)=>{const a=q.x*s,b=q.y*s,c=q.z*s,w=q.w,u=2*(b*z-c*y),v=2*(c*x-a*z),t=2*(a*y-b*x);return [x+w*u+b*t-c*v,y+w*v+c*u-a*t,z+w*t+a*v-b*u]}
const world=(m,x,y,z)=>{const r=turned(m.q,x,y,z);return [r[0]+m.p.x,r[1]+m.p.y,r[2]+m.p.z]}
const inside=(m,[x,y,z],pad)=>{const b=outline(m.model),r=turned(m.q,x-m.p.x,y-m.p.y,z-m.p.z,-1);return abs(r[0])<b.w+pad&&r[1]>b.low-pad&&r[1]<b.high+pad&&r[2]>-b.front-pad&&r[2]<b.rear+pad}

// ---- Bubble wrap: every bubble bursts where a wheel rolls over it, and they fill again in a wave ----
function bubbles(){
 const NEAR=.5,STEP=.24,JUMP=4,REST=3,ALONE=25,WAVE=9,SWELL=.35,n=pops.spots.length,reach=(pops.r*.95)**2
 const xs=pops.spots.map(s=>s[0]),zs=pops.spots.map(s=>s[1]),x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs),pad=pops.r*2
 const full=pops.spots.map(()=>slot('pop_full',{far:70})),flat=pops.spots.map(()=>slot('pop_flat',{far:70,shown:false})),whole=new Uint8Array(n).fill(1)
 const show=(i,size)=>{const [x,z]=pops.spots[i],wide=.8+.2*size;full[i].shown=size>0;flat[i].shown=size<=0;if(size>0)place(full[i].m,x,pops.y,z,i*2.4,0,0,wide,max(GONE,size),wide)}
 pops.spots.forEach(([x,z],i)=>{place(flat[i].m,x,pops.y,z,i*2.4);show(i,1)})
 const on=([x,y,z])=>x>x0-pad&&x<x1+pad&&z>z0-pad&&z<z1+pad&&abs(y-pops.y)<NEAR
 const seen=new Map();let left=n,quiet=0,began=0,ended=0,filling=-1,clock=0
 return {get left(){return left},step(dt,cars,answer){
  clock+=dt;quiet+=dt;let loud=0
  for(const id of seen.keys())if(!cars.some(m=>m.id===id))seen.delete(id)
  for(const m of cars){
   const {model}=m;if(!model.corners||!model.radius||hypot(m.p.x-(x0+x1)/2,m.p.z-(z0+z1)/2)>26||abs(m.p.y-pops.y)>6){const s=seen.get(m.id);if(s)s.last=null;continue}
   let s=seen.get(m.id);if(!s)seen.set(m.id,s={mine:0,last:null})
   const sag=model.spring?model.droop-9.81/(4*model.spring):0,now=model.corners.map(([x,z])=>world(m,x,-sag-model.radius,z)),was=s.last??now;s.last=now
   now.forEach((b,w)=>{
    const a=was[w];if(on(b))quiet=0
    const far=hypot(b[0]-a[0],b[2]-a[2]),k=far>JUMP?0:ceil(far/STEP)
    for(let j=k?1:0;j<=k;j++){const t=k?j/k:1,p=[0,1,2].map(e=>mix(a[e],b[e],t));if(!on(p))continue
     for(let i=0;i<n;i++){if(!whole[i]||(xs[i]-p[0])**2+(zs[i]-p[2])**2>reach)continue
      if(left===n)began=clock
      whole[i]=0;left--;s.mine++;show(i,0)
      if(loud++<3)answer.play('bubbles',mix(.45,.85,unit((pace(m)-.5)/11.5)),{x:xs[i],y:pops.y,z:zs[i]},.86+random()*.3)
      if(!left&&filling<0){
       ended=clock;const hands=[...seen].filter(([,o])=>o.mine),most=max(...hands.map(([,o])=>o.mine)),own=cars.find(c=>c.own),mine=own&&seen.get(own.id)?.mine
       if(mine)answer.say(hands.length<2?`All ${n} bubbles popped in ${(clock-began).toFixed(0)} seconds!`:mine===most?`You popped ${mine} of ${n} bubbles, the most of all!`:`You popped ${mine} of ${n} bubbles`,mine===most)
       for(const o of seen.values())o.mine=0
      }}}
   })
  }
  if(filling<0&&left<n&&(left?quiet>ALONE:clock-ended>REST)){filling=0;for(const o of seen.values())o.mine=0}
  if(filling<0)return
  const was=filling;filling+=dt;let over=true
  for(let i=0;i<n;i++){const due=(xs[i]-x0)/WAVE,t=(filling-due)/SWELL;if(t<1)over=false
   if(t<=0||(was-due)/SWELL>=1)continue
   if(!whole[i]){if(was>due)continue;whole[i]=1;left++}
   show(i,t>=1?1:t*(1+1.1*(1-t)))}
  if(over){filling=-1;quiet=0;began=clock}
 }}
}

// ---- The xylophone: the bar a wheel comes on to sounds and shivers ----
function xylophone(){
 const AXLE=1.1,ABOVE=2.2,SLOWEST=.4,RING=.6,DIP=.035,{at:[X,Y,Z],pitch,wide,count}=chimes,half=pitch*count/2
 const bars=Array.from({length:count},(_,i)=>{const s=slot('chime_'+String(i).padStart(2,'0'),{far:150});place(s.m,X,Y,Z+(i+.5)*pitch-half);return s}),since=new Float32Array(count).fill(-1),seen=new Map()
 let clock=0,best=0
 const barAt=([x,y,z])=>{const dz=z-Z,dy=y-Y;return abs(dz)>=half||dy<-.6||dy>ABOVE||abs(x-X)>mix(wide[0],wide[1],(dz+half)/(2*half))/2+.6?-1:max(0,min(count-1,floor((dz+half)/pitch)))}
 return {step(dt,cars,answer){
  clock+=dt
  const strike=(i,v)=>{since[i]=0;answer.play('chime'+i,mix(.35,.9,unit((v-1)/14)),{x:X,y:Y,z:Z+(i+.5)*pitch-half},1)}
  for(const id of seen.keys())if(!cars.some(m=>m.id===id))seen.delete(id)
  for(const m of cars){
   if(hypot(m.p.x-X,m.p.y-Y,m.p.z-Z)>30){seen.delete(m.id);continue}
   let w=seen.get(m.id);if(!w)seen.set(m.id,w={on:[-1,-1],from:-1,began:0})
   const v=pace(m)
   for(const e of [0,1]){
    const now=barAt(world(m,0,0,e?AXLE:-AXLE)),was=w.on[e];w.on[e]=now
    if(!e&&now!==was){
     if(now>=0&&w.from>=0&&now===count-1-w.from){
      const took=clock-w.began,fast=best>0&&took<best;if(!best||fast)best=took
      w.from=-1;if(m.own)answer.say(`Two octaves in ${took.toFixed(1)} seconds${fast?', the fastest yet!':''}`,fast)}
     if(now<0)w.from=-1;else if(now===0||now===count-1){w.from=now;w.began=clock}}
    if(now<0||now===was||v<SLOWEST)continue
    const way=was<0?0:sign(now-was);if(way&&abs(now-was)<=3)for(let b=was+way;b!==now;b+=way)strike(b,v)
    strike(now,v)}
  }
  for(let i=0;i<count;i++)if(since[i]>=0){const t=since[i]+=dt,over=t>RING;bars[i].m[13]=Y-(over?0:DIP*exp(-7*t)*sin(36*t));if(over)since[i]=-1}
 }}
}

// ---- The Toadstool Patch: stuffed toadstools stand up for a moment and are driven flat ----
// The places in an order of this round: the same on every screen.
function shuffled(n,seed){let s=(seed*2654435761)>>>0||1;const next=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296},a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=floor(next()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function beats(round,time){
 // For every place: when the one that stands or stood there last came up, and whether it is golden.
 const n=patch.spots.length,out=Array(n).fill(null);if(time<0)return out
 const order=shuffled(n,round*7919+17),now=floor(min(time,patch.round)/patch.beat)
 for(let b=now;b>=0&&(now-b)*patch.each<n+patch.each;b--)for(let i=0;i<patch.each;i++){
  const k=b*patch.each+i,which=order[k%n],start=b*patch.beat+i*.14
  if(out[which]||start>time||start>patch.round-patch.stay[1])continue
  out[which]={b,start,gold:k%patch.gold===patch.gold-1}}
 return out
}
function toadstools(){
 const FLAT=.035,SPRING=420,DAMPING=15,WIDE=1.12,BITE=.55,LOW=.3,n=patch.spots.length,[X,Z]=patch.spots[0],far=max(...patch.spots.map(([x,z])=>hypot(x-X,z-Z)))+patch.r
 const red=patch.spots.map(()=>slot('patch_red',{far:150})),gold=patch.spots.map(()=>slot('patch_gold',{far:150,shown:false})),dial=slot('patch_dial',{far:150}),caps=patch.spots.map(()=>({tall:FLAT,speed:0,gold:false,rose:-1,hit:-1})),[dx,dz,dy]=patch.timer,points=new Map()
 const show=i=>{const c=caps[i],side=c.tall<1?mix(WIDE,1,unit(c.tall)):max(.85,1-(c.tall-1)*.35),[x,z]=patch.spots[i];red[i].shown=!c.gold;gold[i].shown=c.gold;place((c.gold?gold:red)[i].m,x,patch.y,z,i*1.17,0,0,side,c.tall,side)}
 caps.forEach((_,i)=>show(i));let last=-1,played=true
 return {caps,step(dt,cars,answer,now){
  const whole=patch.round+patch.rest,round=floor(now/whole),time=now-round*whole,play=time<patch.round
  if(round!==last){last=round;played=!play;points.clear()}
  const here=cars.filter(m=>hypot(m.p.x-X,m.p.z-Z)<far+6&&abs(m.p.y-patch.y)<12),own=cars.find(m=>m.own)
  if(!play&&!played){
   played=true;const hands=[...points.values()].filter(Boolean),most=max(0,...hands),mine=own&&points.get(own.id)
   if(hands.length)answer.play('timer',.9,{x:dx,y:dy,z:dz},1)
   if(mine)answer.say(hands.length<2?`Ding! ${mine} points in the Toadstool Patch`:mine===most?`Ding! ${mine} points, nobody had more!`:`Ding! ${mine} points, the best had ${most}`,hands.length>1&&mine===most)
  }
  place(dial.m,dx,dy,dz,300/180*PI*(play?1-time/patch.round:smooth(.35,.95,(time-patch.round)/patch.rest)))
  const up=beats(round,time);let heard=0
  caps.forEach((c,i)=>{
   const e=up[i],stamp=e?round*10000+e.b:-2,stands=play&&e&&c.hit!==stamp&&time-e.start<mix(patch.stay[0],patch.stay[1],unit(e.start/patch.round)),[x,z]=patch.spots[i]
   if(stands&&c.rose!==stamp){c.rose=stamp;c.gold=e.gold;if(here.length&&heard++<2)answer.play('rise',.45,{x,y:patch.y,z},.9+random()*.22)}
   const goal=stands?1:FLAT
   if(c.tall!==goal||c.speed){
    for(let left=min(dt,.1);left>0;left-=1/240){const d=min(left,1/240);c.speed+=(SPRING*(goal-c.tall)-DAMPING*c.speed)*d;c.tall+=c.speed*d;if(c.tall<FLAT){c.tall=FLAT;c.speed=0}}
    if(abs(c.tall-goal)<.002&&abs(c.speed)<.02){c.tall=goal;c.speed=0}
    show(i)}
   if(!stands||c.tall<LOW)return
   for(const m of here){
    if(![.1,.4,.75].some(h=>inside(m,[x,patch.y+patch.high*h*min(c.tall,1),z],patch.r*BITE)))continue
    c.hit=stamp;c.tall=FLAT;c.speed=0;const sum=(points.get(m.id)??0)+(c.gold?3:1);points.set(m.id,sum)
    answer.play('flat',c.gold?1:.8,{x,y:patch.y,z},.9+random()*.22)
    if(m.own){if(c.gold)answer.say('A golden one! It counts three',true);else if(sum===1)answer.say('Toadstool Patch: flatten all you can before the bell!')}
    show(i);break}
  })
 }}
}

// ---- The clockwork mouse: wound up at home, then once round the whole floor; whoever touches it has caught it ----
function clockwork(ground){
 const LEAP=1.15,HIGH=4.2,CALM=.6,MARGIN=.25,TURNING=3,WINDING=5,SOON=.8,{way,step:STEP,rest,key,wheel,tail,half}=mouse,long=STEP*(way.length-1)
 const body=slot('windup_body',{far:170}),knob=slot('windup_key',{far:120}),wheels=[-1,1].map(()=>slot('windup_wheel',{far:120})),whip=slot('windup_tail',{far:120}),A=new Float64Array(16),B=new Float64Array(16),C=new Float64Array(16)
 const run={x:way[0][0],z:way[0][1],sound:'clockwork',reach:56,level:0}
 // A smooth line through all points.
 const at=t=>{const s=max(0,min(way.length-1,t/STEP)),i=min(floor(s),way.length-2),f=s-i,[a,b,c,d]=[way[max(0,i-1)],way[i],way[i+1],way[min(way.length-1,i+2)]];return [0,1].map(e=>.5*(2*b[e]+(c[e]-a[e])*f+(2*a[e]-5*b[e]+4*c[e]-d[e])*f*f+(3*b[e]-a[e]-3*c[e]+d[e])*f*f*f))}
 const facing=(x,z)=>atan2(-x,-z),hunters=new Map();let lap=-1,leapt=-99,y=mouse.y,rolled=0,twist=0,clock=0,wound=false
 return {run,at,get place(){return [body.m[12],y,body.m[14]]},step(dt,cars,answer,now){
  clock+=dt;const whole=long+rest,round=floor(now/whole),t=now-round*whole,home=t<rest;if(round!==lap){lap=round;hunters.clear()}
  const on=max(0,t-rest),here=at(on),t0=max(0,on-.12),t1=min(long,on+.12),a=at(t0),b=at(t1),wx=b[0]-a[0],wz=b[1]-a[1],v=home?0:hypot(wx,wz)/(t1-t0)
  let yaw=facing(wx,wz)
  // It came home the way it goes out: it turns round on the spot, a few steps at a time as clockwork does.
  if(home){const part=unit((t-1)/TURNING)*9;yaw=facing(way[1][0]-way[0][0],way[1][1]-way[0][1])+PI*(1-(floor(part)+smooth(.3,1,frac(part)))/9)}
  const winds=(t-(rest-SOON-WINDING))/WINDING,winding=home&&winds>0&&winds<1,air=(clock-leapt)/LEAP,leaps=air>=0&&air<1,gait=v/12
  y=mix(y,max(mouse.y,min(mouse.y+.7,ground(here[0],here[1],mouse.y))),min(1,dt*14))
  const over=leaps?2*PI*smooth(.08,.92,air):0,shake=(winding?sin(clock*62)*.8:sin(clock*31)*1.5*gait)*PI/180,hop=leaps?4*HIGH*air*(1-air):abs(sin(clock*15.5))*.04*gait
  // Round its middle, not round its feet.
  place(A,here[0],y+hop+half[1],here[1],yaw,0,0);place(B,0,0,0,0,shake,over+1.2*sin(clock*15.5)*gait*PI/180);times(C,A,B);place(B,0,-half[1],0);times(body.m,C,B)
  rolled=(rolled+v*dt/wheel[3])%(2*PI);twist=winding?0:(twist-150/180*PI*gait*dt)%(2*PI)
  const strokes=winds*10
  const put=(s,x,h,z,ry,rx)=>{place(B,x,h,z,ry,0,rx);times(s.m,body.m,B)}
  put(knob,...key,-(twist+(winding?PI*(floor(strokes)+smooth(0,.7,frac(strokes))):0)),0)
  put(wheels[0],-wheel[0],wheel[1],wheel[2],0,-rolled);put(wheels[1],wheel[0],wheel[1],wheel[2],0,-rolled)
  put(whip,...tail,-sin(clock*(4+9*gait))*(8+12*gait)*PI/180,0)
  const own=cars.find(m=>m.own),spot={x:here[0],y,z:here[1]}
  run.x=here[0];run.z=here[1];run.level=v>.4&&own?.5*max(.2,min(1,gait))*unit(1-abs(own.p.y-y)/24):0
  if(winding&&!wound&&winds<.1)answer.play('wound',.6,spot,1)
  wound=winding
  if(home||clock-leapt<LEAP+CALM)return
  const c=cos(yaw),s=sin(yaw),n=v/(hypot(wx,wz)||1)
  for(const m of cars){
   if(hypot(m.p.x-spot.x,m.p.y-y,m.p.z-spot.z)>9)continue
   // Points along the mouse against the vehicle, now and a moment ahead, so that it is up before they meet.
   const cx=m.v.x-wx*n,cz=m.v.z-wz*n;let touch=false
   for(const i of [-1,-.5,0,.5,1])for(const e of [-.8,.8])for(const ahead of [0,.06,.12]){const u=half[0]*e,w=half[2]*i;touch||=inside(m,[spot.x+c*u+s*w-cx*ahead,y+half[1]-m.v.y*ahead,spot.z-s*u+c*w-cz*ahead],MARGIN)}
   if(!touch)continue
   leapt=clock;const times=(hunters.get(m.id)??0)+1;hunters.set(m.id,times);answer.play('squeak',1,spot,.92+random()*.18)
   if(m.own)answer.say(times===1?'You caught the clockwork mouse!':`Caught it ${times} times on this run!`,true)
   break}
 }}
}

// ---- The Biscuit Ball: a few far notes come out of the tin, and the waltz plays out loud once somebody drives in ----
function ballroom(){
 const [X,Y,Z]=ball.at,waltz={x:X,z:Z,sound:'waltz',reach:60,level:0};let awake=0,been=false
 return {waltz,get awake(){return awake},step(dt,cars,answer){
  let within=false;for(const m of cars){const dy=m.p.y-Y;if(dy<-.5||dy>ball.high||hypot(m.p.x-X,m.p.z-Z)>ball.radius)continue;within=true;if(m.own&&!been){been=true;answer.say('You found the Biscuit Ball!',true)}}
  awake+=((within?1:0)-awake)*min(1,dt*(within?2.2:.7))
  const own=cars.find(m=>m.own);waltz.level=own?.55*mix(.35,1,awake)*unit(1.4-abs(own.p.y-Y)/24):0
 }}
}

// ---- What stands to be knocked down: counted once nothing falls any more, and set up again when the way is clear ----
const ROWS=[['skittle','skittles','Strike! All ten!'],['domino','dominoes','',true],['cup','cups','Crash! All 15 cups!'],['larder_can','tins','Crash! All 15 tins!'],['marsh','marshmallows','Poof! All 38 marshmallows!']]
export function rows(){
 const HEARING=70,CLEAR=9,SETTLE=1.8,LONG=3.5,PAUSE=2.5,list=ROWS.map(([kind,word,all,row])=>({kind,word,all,row,seen:0,quiet:0,took:0,told:false}));let of=null
 const down=(o,row)=>1-2*(o.q.x*o.q.x+o.q.z*o.q.z)<.766||o.p.distanceTo(o.home.p)>(row?.25:.8)
 return function play(dt,loose,cars,say){
  if(of!==loose.items){of=loose.items;for(const r of list)Object.assign(r,{pins:of.filter(o=>o.spec.quat&&o.spec.kind.startsWith(r.kind)),seen:0,quiet:0,took:0,told:false})}
  const own=cars.find(m=>m.own);if(!own)return
  for(const r of list){
   if(!r.pins.some(o=>o.moved)){r.seen=r.quiet=r.took=0;r.told=false;continue}
   const fell=r.pins.filter(o=>down(o,r.row)).length;if(!fell){r.seen=r.quiet=r.took=0;r.told=false;continue}
   const gap=m=>min(...r.pins.map(o=>m.p.distanceTo(o.home.p))),near=gap(own),all=fell>=r.pins.length
   r.took+=dt;if(fell>r.seen){r.seen=fell;r.quiet=0;if(!r.told)continue}
   r.quiet+=dt
   if(!r.told&&r.quiet>(r.row?LONG:SETTLE)){
    r.told=true;r.took-=r.quiet;r.quiet=0
    if(near<HEARING&&!(r.row&&fell<3))say(r.row&&all?`All ${fell} dominoes in ${r.took.toFixed(1)} seconds!`:all?r.all:`${fell} of ${r.pins.length} ${r.word}`,all)
   }else if(r.told&&r.quiet>PAUSE&&near>CLEAR&&cars.every(m=>m.own||gap(m)>=near))for(const o of r.pins)if(o.moved)loose.send(o)
  }
 }
}
// ---- The Cookie Crane: six cutters of tin belong in the open biscuit tin; the helicopter's magnet lifts them ----
export function cookieCrane(){
 const HEARING=60,CLEAR=15,SETTLE=.6,PAUSE=6;let of=null,pins=[],seen=0,told=0,steady=0,full=0
 return function play(dt,loose,cars,say){
  if(of!==loose.items){of=loose.items;pins=of.filter(o=>o.spec.kind?.startsWith('tin_cutter'));seen=told=steady=full=0}
  if(!pins.length)return
  // One that only swings through on the magnet does not count.
  const inside=pins.filter(({p})=>p.y>crane.y-.2&&p.y<crane.y+crane.h&&hypot(p.x-crane.x,p.z-crane.z)<crane.r).length
  if(inside!==seen){seen=inside;steady=0;return}
  if((steady+=dt)<SETTLE)return
  const far=m=>hypot(m.p.x-crane.x,m.p.y-crane.y,m.p.z-crane.z),all=inside>=pins.length,own=cars.find(m=>m.own)
  if(inside>told&&own&&far(own)<HEARING)say(all?`All ${inside} cutters are in the tin!`:`${inside} of ${pins.length} cutters in the tin`,all)
  told=inside
  if(!all)return full=0
  if((full+=dt)>PAUSE&&cars.every(m=>far(m)>CLEAR)){full=0;for(const o of pins)loose.send(o)}
 }
}
// ground(x, z, y): the floor there. touch and play are what game.js calls once a frame.
export function floorGames(ground){
 const pop=bubbles(),bars=xylophone(),caps=toadstools(),rat=clockwork(ground),dance=ballroom(),stood=rows(),crate=cookieCrane();let cars=[]
 return {pop,bars,caps,rat,dance,spots:[rat.run,dance.waltz],touch(dt,movers,answer){if(!(dt>0))return;cars=movers.filter(m=>m.model);const now=airClock();for(const g of [pop,bars,caps,rat,dance])g.step(min(dt,.1),cars,answer,now)},play(dt,loose,at,say){stood(dt,loose,cars,say);crate(dt,loose,cars,say)}}
}
