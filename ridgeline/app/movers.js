// Everything in the Kitchen that moves or lives by itself, as in the Unreal version: the people and their crowds, eggs and
// gingerbread, the cat, the train on its shelf. This file says where each is at a moment and what of it is solid;
// moverpack.js draws it. No renderer imports: tests read it in Node. Web axes, metres, y up.
import {joints,folk,rampFolk,tunnelFolk,larderFolk,things,camp,den,larder,train,hulls} from './moverdata.js'
import {airClock} from './clutter.js'
import {overlap,strike} from './props.js'
import {addPart,horns} from './roomparts.js'
import {kinds as lyingKinds,places as lyingPlaces} from './loosedata.js'
import {moving as pieces,placeOf,pictureParts,places} from './moverparts.js'
const {sin,cos,abs,min,max,PI,hypot,floor,atan2,asin,exp,sqrt,pow}=Math,TAU=2*PI
const frac=v=>v-floor(v),wrap=(v,m)=>v-floor(v/m)*m,smooth=(a,b,v)=>{v=max(0,min(1,(v-a)/(b-a)));return v*v*(3-2*v)},ease=v=>smooth(0,1,v),toward=(v,to,dt,k)=>v+(to-v)*min(1,dt*k)
// ---- Places: sixteen numbers, column by column, as three.js wants them -----------------
export const place=(m,x,y,z,ry=0,rz=0,rx=0,sx=1,sy=sx,sz=sx)=>{
 // Turned about y, then z, then x, as seen from outside.
 const a=cos(ry),b=sin(ry),c=cos(rz),d=sin(rz),e=cos(rx),f=sin(rx)
 m[0]=a*c*sx;m[1]=d*sx;m[2]=-b*c*sx;m[3]=0
 m[4]=(-a*d*e+b*f)*sy;m[5]=c*e*sy;m[6]=(b*d*e+a*f)*sy;m[7]=0
 m[8]=(a*d*f+b*e)*sz;m[9]=-c*f*sz;m[10]=(-b*d*f+a*e)*sz;m[11]=0
 m[12]=x;m[13]=y;m[14]=z;m[15]=1;return m
}
export const times=(o,a,b)=>{for(let j=0;j<4;j++){const x=b[j*4],y=b[j*4+1],z=b[j*4+2],w=b[j*4+3];for(let i=0;i<4;i++)o[j*4+i]=a[i]*x+a[4+i]*y+a[8+i]*z+a[12+i]*w}return o}
// From a unit quaternion.
export const lay=(m,X,Y,Z,x,y,z,w)=>{
 m[0]=1-2*(y*y+z*z);m[1]=2*(x*y+w*z);m[2]=2*(x*z-w*y);m[4]=2*(x*y-w*z);m[5]=1-2*(x*x+z*z);m[6]=2*(y*z+w*x);m[8]=2*(x*z+w*y);m[9]=2*(y*z-w*x);m[10]=1-2*(x*x+y*y)
 m[3]=m[7]=m[11]=0;m[12]=X;m[13]=Y;m[14]=Z;m[15]=1;return m
}
const Q=new Float64Array(16)
// ---- What is drawn: one entry a thing. `m`: its place, `pose`: head's turn, left arm, right arm, and who (0 people, 1 egg) ----
export const slots=[]
export const slot=(n,more)=>{const s={n,m:new Float64Array(16),pose:[0,0,0,0],shown:true,far:0,...more};slots.push(s);return s}
// ---- What lies loose (props.js, debris.js): small things are not drawn from far away ----
const lyingNames=Object.keys(lyingKinds)
export const lying=lyingPlaces.map(([k,x,y,z,quat,,reach])=>{const s=slot('loose_'+lyingNames[k],{far:min(230,60+reach*50)});lay(s.m,x,y,z,...quat);return s})
// The nursery block on the table, where a puzzle cube of colored squares stood.
export const toyBlock=slot('loose_block',{far:110})
// ---- People ----------------------------------------------------------------------------
const NEAR=42,SIGHT=90,EARSHOT=80,ASLEEP=175
// The three mice of the den cheer as the people do.
const mice=den.find(e=>e.move==='cheer'),dwellers=[...places.camp?tunnelFolk:[],...places.den?mice.at.map(q=>[mice.n,...q]):[],...places.larder?larderFolk:[]]
// On the planks beside The Grater Escape (roamgrater.js): who, side and way in metres from its first gate. The lane runs toward +x.
const graterFolk=[[0,5.35,3],[1,5.35,6.3],[2,5.35,9.1],[3,-5.35,2.9],[4,-5.35,5.6],[5,-5.35,9],[6,5.35,14.8],[7,5.35,18.1],[4,5.35,20.8],[1,-5.35,15.2],[0,-5.35,18],[2,-5.35,21.2],[3,5.35,26.6],[5,5.35,29.6],[7,-5.35,26.4],[6,-5.35,29.5]]
 .map(([who,side,way],i)=>['peg'+who,162.6+way,-26.75,-62.5-side,side>0?-.35:PI+.35,.82*(1+.04*(i%3)),i*.37%1])
const crowd=[...folk,...rampFolk,...graterFolk,...dwellers].map(([n,x,y,z,turn,size,phase])=>({s:slot(n,{far:170}),n,x,y,z,turn,size,phase:phase*TAU,own:phase,joy:0,look:0,armed:!!joints[n]?.[1],still:n==='angler'}))
for(const o of crowd){place(o.s.m,o.x,o.y,o.z,o.turn,0,0,o.size);o.s.pose[3]=o.n==='egg0'?1:/^fan/.test(o.n)?2:0}
// Whoever hears a horn cheers.
const hears=(x,y,z)=>horns.some(h=>hypot(h[0]-x,h[1]-y,h[2]-z)<EARSHOT)
function people(t,dt,cars,eyes){
 for(const o of crowd){
  let gone=1e9;for(const e of eyes)gone=min(gone,hypot(e.x-o.x,e.y-o.y,e.z-o.z))
  if(gone>ASLEEP)continue
  const {m,pose}=o.s;let close=1e9,near=SIGHT,want=.4*sin(t*.37+o.phase)*sin(t*.23+o.phase*2)
  for(const c of cars){const dx=c.x-o.x,dz=c.z-o.z,d=hypot(dx,c.y-o.y,dz);close=min(close,d);if(d<near){const a=wrap(atan2(dx,dz)-o.turn+PI,TAU)-PI;if(abs(a)<2.3){near=d;want=max(-1.05,min(1.05,a))}}}
  o.look=toward(o.look,want,dt,5);pose[0]=o.look
  if(o.still){const b=.01*sin(t*.3*TAU);place(m,o.x,o.y,o.z,o.turn,0,0,o.size*(1+.4*b),o.size*(1+b));continue}
  const glad=hears(o.x,o.y,o.z)?1:max(0,min(1,1.6*(1-close/NEAR)));o.joy=toward(o.joy,glad,dt,glad>o.joy?5:1.2)
  const {joy,phase,own}=o,beat=t*(6.2+1.6*own)+phase,hop=abs(sin(beat)),give=.07*joy*(1-hop)**2,wide=o.size*(1+.5*give)
  place(m,o.x,o.y+hop*joy*(.22+.2*frac(own*7)),o.z,o.turn,-.1*joy,.035*sin(t*1.3+phase)+.13*joy*sin(beat),wide,o.size*(1-give),wide)
  if(o.armed){const up=2*ease(joy);for(const side of [-1,1]){const idle=.05*sin(t*1.1+phase+side),wave=.24*sin(t*(8.5+2*own)+phase+side);pose[side<0?1:2]=max(up+idle+(wave-idle)*joy,-.04)}}
 }
}
// ---- Single things, each with its own way to move ---------------------------------------
const single=[...things,...places.camp?camp:[],...places.den?den.filter(e=>e!==mice):[],...places.larder?larder:[]].flatMap(({n,move,at})=>at.map(([x,y,z,turn,size,phase,rate,r])=>({s:slot(n,{far:/balloon|^cat$/.test(n)?600:/hour|minute|pendulum|cuckoo/.test(n)?420:220}),move,x,y,z,turn,size,own:phase,phase:phase*TAU,rate,r,joy:0})))
let sewn=0,press=0
const tread=single.find(o=>o.move==='tread')
const MOVES={
 orbit(m,o,t){const a=o.phase+t*o.rate,way=o.rate<0?1:-1;place(m,o.x+cos(a)*o.r,o.y+.9*sin(t*.7+o.phase*2),o.z+sin(a)*o.r,-a+way*PI/2,0,-way*(.38+.08*sin(t*1.9+o.phase)),o.size)},
 drift(m,o,t){const a=o.phase+t*o.rate;place(m,o.x+cos(a)*o.r,o.y+1.1*sin(t*.23+o.phase*2),o.z+sin(a)*o.r,o.turn+o.phase+.6*sin(t*.11+o.phase),0,.04*sin(t*.8+o.phase),o.size)},
 swing(m,o,t){place(m,o.x,o.y,o.z,o.turn,0,o.r*sin(t*o.rate+o.phase),o.size)},
 // The cuckoo: now and then out of its door, three bows, and in again.
 peek(m,o,t){const T=frac(t*o.rate+o.own)/o.rate,out=smooth(0,.35,T)*(1-smooth(3.3,3.8,T));place(m,o.x+cos(o.turn)*out*o.r,o.y,o.z-sin(o.turn)*out*o.r,o.turn,-.38*out*sin(T*PI)**2,0,o.size)},
 hour(m,o){const d=new Date();place(m,o.x,o.y,o.z,o.turn,0,-TAU*frac((d.getHours()+d.getMinutes()/60)/12),o.size)},
 minute(m,o){const d=new Date();place(m,o.x,o.y,o.z,o.turn,0,-TAU*(d.getMinutes()+d.getSeconds()/60)/60,o.size)},
 breathe(m,o,t){const b=o.r*sin(t*o.rate*TAU);place(m,o.x,o.y,o.z,o.turn,0,0,o.size*(1+.4*b),o.size*(1+b))},
 // The end of its tail, or an ear: now and then a few quick turns.
 flick(m,o,t){const T=frac(t*o.rate+o.own)/o.rate;place(m,o.x,o.y,o.z,o.turn+o.r*sin(T*8)*smooth(0,.2,T)*(1-smooth(1.2,1.9,T)),0,0,o.size)},
 // A fish that jumps along its nose. Between leaps it stays under the water.
 leap(m,o,t){const T=min(1,frac(t*o.rate+o.own)/o.rate/.95),k=2*T-1;place(m,o.x+cos(o.turn)*k*o.r,o.y+(T<1?(1-k*k)*o.r*1.2-.4:-1.2),o.z-sin(o.turn)*k*o.r,o.turn,-Math.atan(2.4*k),0,o.size)},
 // An eye that opens, or a mouse that comes out, when a car is near.
 wake(m,o,t,dt,cars){let far=1e9;for(const c of cars)far=min(far,hypot(c.x-o.x,c.y-o.y,c.z-o.z));const want=far<o.rate||hears(o.x,o.y,o.z)?1:0;o.joy=toward(o.joy,want,dt,want>o.joy?4:.8);place(m,o.x+cos(o.turn)*o.joy*o.r,o.y,o.z-sin(o.turn)*o.joy*o.r,o.turn,0,0,o.size)},
 stitch(m,o){place(m,o.x,o.y+o.r*.5*(1-cos(sewn*o.rate+o.phase)),o.z,o.turn,0,0,o.size)},
 whirl(m,o){place(m,o.x,o.y,o.z,o.turn,0,o.phase+sewn*o.rate,o.size)},
 reel(m,o){place(m,o.x,o.y,o.z,o.turn+o.phase+sewn*o.rate,0,0,o.size)},
 tread(m,o){place(m,o.x,o.y,o.z,o.turn,0,o.r*(1-2*min(1,1.4*press)),o.size)},
 // The Biscuit Ball: couples round the cake, turning once in two bars of the tune and rising on each, and its band.
 waltz(m,o,t){const a=o.phase+wrap(t*o.rate,TAU),b=wrap(t,2.4)/1.2*PI;place(m,o.x+cos(a)*o.r,o.y+.07*sin(b)**2,o.z-sin(a)*o.r,o.turn-b+o.phase*3,0,.05*sin(b),o.size)},
 sway(m,o,t){place(m,o.x,o.y,o.z,o.turn+.12*sin(wrap(t,4.8)/4.8*TAU+o.phase),0,o.r*sin(wrap(t,2.4)/2.4*TAU+o.phase),o.size)},
 round(m,o,t){place(m,o.x,o.y,o.z,o.turn+o.phase+wrap(t*o.rate,TAU),0,0,o.size)},
 // The biscuit animals on the pantry's carousel: each up and down at its own time. The carousel itself is in moverparts.js.
 gallop(m,o,t){const a=o.phase+wrap(t*o.rate,TAU);place(m,o.x+cos(a)*o.r,o.y+.45*sin(t*1.9+o.phase*3),o.z-sin(a)*o.r,a,0,0,o.size)},
 spin(m,o,t){place(m,o.x,o.y,o.z,o.turn,0,o.phase+wrap(t*o.rate,TAU),o.size)}
}
function sew(dt,cars){
 // The sewing machine runs fast while a car stands on its pedal, and on for a few seconds.
 const c0=cos(tread.turn),s0=sin(tread.turn),down=cars.some(c=>{const x=c.x-tread.x,z=c.z-tread.z;return abs(x*c0-z*s0)<3&&abs(x*s0+z*c0)<2.4&&abs(c.y-tread.y)<2.5})
 press=toward(press,down?1:0,dt,down?3:.35);sewn=wrap(sewn+dt*(2.4+10.6*press),200*PI)
}
// ---- Parts of courses, solid ones: moverparts.js moves them ---------------------------------
const parts=pieces.map(o=>({o,s:slot(o.n,{shown:!o.hidden,far:{chill:170,susan:420,bowl:420}[o.course]??260})}))
// ---- The train beside The High Line -------------------------------------------------------
const R=train.way[2],SPEED=train.way[3],RAIL=train.way[0]+train.way[1],LEGS=[];for(let i=0;i<train.legs.length;i+=4)LEGS.push(train.legs.slice(i,i+4))
const ARC=PI*R/2,LAP=LEGS.reduce((s,l)=>s+l[3]+ARC,0),GEAR=train.gear
// A place on the rails, `s` metres along. Fills `o` with x and z.
export function railAt(s,o={}){
 s=wrap(s,LAP)
 for(const [x,z,a,long] of LEGS){const dx=cos(a),dz=-sin(a)
  if(s<long){o.x=x+dx*s;o.z=z+dz*s;return o}
  s-=long;if(s<ARC){const u=long+R*sin(s/R),v=R*(1-cos(s/R));o.x=x+dx*u-dz*v;o.z=z+dz*u+dx*v;return o}
  s-=ARC}
 o.x=LEGS[0][0];o.z=LEGS[0][1];return o
}
const A={},B={}
// Each wagon rests on the rails at two points.
const carAt=(m,front,i)=>{railAt(front-train.behind[i]+train.pivot[i],A);railAt(front-train.behind[i]-train.pivot[i],B);return place(m,(A.x+B.x)/2,RAIL,(A.z+B.z)/2,atan2(B.z-A.z,A.x-B.x))}
const rolled=(front,r)=>-wrap(front,TAU*r)/r
const TF={far:420},cars9=train.cars.map(n=>slot('train_'+n,TF)),on=(n,i,more)=>slot('train_'+n,{far:120,on:i,...more})
const axles=[];for(let i=0;i<train.axles.length;i+=2)axles.push({s:on('axle',train.axles[i]),u:train.axles[i+1]});axles.push({s:on('axle',0),u:train.small[1]})
const drivers=train.drivers.map(u=>({s:on('driver',0,{far:200}),u})),rods=[1,-1].map(side=>({side,couple:on('couple',0),main:on('main',0),cross:on('cross',0)}))
const at=n=>train.cars.indexOf(n),carousel=on('carousel',at('cakes'),{far:300}),flag=on('flag0',at('pit')),bell=on('bell',0),kernels=Array.from({length:12},()=>on('kernel',at('popcorn'),{far:60}))
const crew=[];for(let i=0;i<train.crew.length;i+=8)crew.push({s:slot('crew'+i/8,{far:130}),c:train.crew.slice(i,i+8),face:0,near:0})
// What stands: rails, bends, the tunnel's mouths, signals.
for(const [n,list,y] of [['link',train.links,train.way[0]],['bend',train.bends,train.way[0]],['portal',train.portals,train.way[0]],['mast',train.signals,train.way[0]]])for(let i=0;i<list.length;i+=4){const [x,z,a,s]=list.slice(i,i+4),o=slot('train_'+n,{far:n==='portal'?500:260});place(o.m,x,y,z,a,0,0,n==='link'?s:1,1,1)}
const signals=[];for(let i=0;i<train.signals.length;i+=4)signals.push({x:train.signals[i],z:train.signals[i+1],a:train.signals[i+2],mark:train.marks[i/4],arm:slot('train_arm',{far:160}),stop:slot('train_stop',{far:200}),go:slot('train_go',{far:200})})
const noise=n=>frac(sin(n*12.9898)*43758.5453),PARTY=4.2
const state={party:-1e6,hoot:-1e6,quiet:0,ringing:0,thrill:0,was:null,beside:false}
const down=ahead=>{const passed=LAP-ahead,up=ease((passed-6)/9);if(passed<40)return 1-up;return 1-ease((ahead-128)/12)+(ahead<128&&ahead>110?.1*sin((128-ahead)*1.6)*(ahead-110)/18:0)}
// Puffs of steam, as [x, y, z, width, how thick, roll].
export const puffs=Array.from({length:28+9+7},()=>[0,0,0,0,0,0])
const paper=[];for(const hue of [0,1,2,3])for(let i=0;i<40;i++)paper.push({s:slot('train_bit'+hue,{far:140,shown:false}),seed:hue*40+i})
let boom={x:0,y:0,z:0,gx:0,gz:0}
export const trainFront=()=>airClock()*SPEED
function rail(t,dt,vehicles,eyes){
 const front=t*SPEED,since=t-state.party,blown=t-state.hoot,party=since>=0&&since<PARTY
 cars9.forEach((s,i)=>carAt(s.m,front,i))
 // Whoever drives beside it is greeted with its whistle, and with paper on overtaking the engine.
 const e=cars9[0].m;let want=0
 for(const c of vehicles.slice(0,1)){
  const dx=c.x-e[12],dz=c.z-e[14],ahead=dx*e[0]+dz*e[2],side=hypot(dx,dz);if(abs(c.y-RAIL)>10||side>95){state.was=null;continue}
  if(side<34&&t>state.quiet){state.hoot=t;state.quiet=t+24}
  if(ahead<0&&ahead>-75)want=1+ahead/75
  if(state.was!==null&&state.was<2&&state.was>-6&&ahead>=2&&ahead<12&&side<26&&t>state.party+9){state.party=state.hoot=t;state.quiet=t+16;const k=1.2*SPEED+12;boom={x:e[12]+e[0]*4,y:RAIL+3,z:e[14]+e[2]*4,gx:c.x+(e[0]*k),gz:c.z+(e[2]*k)}}
  state.was=ahead}
 if(state.hoot>t+1||state.party>t+1)state.hoot=state.party=-1e6
 if(state.quiet>t+60)state.quiet=0
 state.thrill=toward(state.thrill,want,dt,4)
 let gone=1e9;for(const v of eyes)gone=min(gone,hypot(v.x-e[12],v.y-RAIL,v.z-e[14]))
 const show=gone<420
 if(show){
  const w=rolled(front,train.small[0]),T0=rolled(front,GEAR[0])
  for(const {s,u} of axles)times(s.m,cars9[s.on].m,place(Q,u,train.small[0],0,0,w))
  for(const {s,u} of drivers)times(s.m,e,place(Q,u,GEAR[0],0,0,T0))
  for(const r of rods){const T=T0+(r.side>0?0:PI/2),x=GEAR[2]+GEAR[1]*cos(T),y=GEAR[0]+GEAR[1]*sin(T),q=asin((GEAR[3]-y)/GEAR[4])
   times(r.couple.m,e,place(Q,x,y,r.side*1.36));times(r.main.m,e,place(Q,x,y,r.side*1.43,0,q));times(r.cross.m,e,place(Q,x+GEAR[4]*cos(q),GEAR[3],r.side*1.36))}
  times(carousel.m,cars9[carousel.on].m,place(Q,0,0,0,wrap(t*.8,TAU)))
  times(flag.m,cars9[flag.on].m,place(Q,...train.flag,.12*sin(t*5),.05*sin(t*7)))
  kernels.forEach((s,i)=>{const long=.62+.5*noise(i+60),T=t/long+noise(i),n=floor(T),f=T-n,k=wrap(n,997)*17+i*131,x=-2.3+4.6*noise(k),z=(noise(k+1)-.5)*1.2,heap=2.5+.78*(1-(x/3.1)**2)*(1-(z/1.4)**2);times(s.m,cars9[s.on].m,place(Q,x+(noise(k+3)-.5)*.5*f,heap-.12+4*(.3+.42*noise(k+2))*f*(1-f),z,0,9*f+wrap(n,7),7*f))})
  const ring=party||state.thrill>.6;state.ringing=toward(state.ringing,ring?1:0,dt,ring?7:1.6);times(bell.m,e,place(Q,...train.bell,0,(.07+.75*state.ringing)*sin(wrap(t*8.5,TAU))))
  // The crew look about, turn to the nearest car, wave when it whistles and cheer for whoever overtakes.
  const cheer=(age,long)=>age<0||age>long?0:ease(age/.35)*ease((long-age)/.6)
  crew.forEach(({s,c},i)=>{const o=crew[i],m=cars9[c[0]].m;let close=34,yaw=0
   for(const v of vehicles){const x=v.x-m[12],y=v.y-m[13]-c[2],z=v.z-m[14],u=x*m[0]+z*m[2]-c[1],w=x*m[8]+z*m[10]-c[3],d=hypot(u,y,w);if(d<close){close=d;yaw=wrap(atan2(u,w)-c[4]+PI,TAU)-PI}}
   const mind=close<34?1:0;o.near=toward(o.near,mind,dt,5);if(mind)o.face=toward(o.face,yaw,dt,8)
   const joy=cheer(since,PARTY),wave=cheer(blown,3.4),beat=sin(wrap(t*9+i*1.7,TAU)),nod=.3*sin(wrap(t*.7+i*2.1,TAU)),both=max(joy,o.near*min(state.thrill*3,1)),arm=max(both,wave,o.near),turn=o.near*max(-1.1,min(1.1,.7*c[6]*o.face)),head=max(-1.2,min(1.2,o.face-turn)),k=2.1*c[6]*(.86+.14*beat)
   times(s.m,m,place(Q,c[1],c[2]+.07*both*abs(beat),c[3],c[4]+turn,0,0,c[5]));s.pose[0]=c[7]+nod*(1-joy)*(1-o.near)+(head-c[7])*o.near;s.pose[1]=k*both;s.pose[2]=k*arm})
 }
 for(const s of [...cars9,carousel,flag,bell,...kernels])s.shown=show
 for(const o of signals){const d=down(wrap(o.mark-front,LAP));place(o.arm.m,o.x,train.way[0]+5.65,o.z,o.a,0,-.7*d);o.stop.m.set(o.arm.m);o.go.m.set(o.arm.m);o.stop.shown=d<.5;o.go.shown=d>=.5}
 // Paper from the engine, over the lane before the car.
 for(const {s,seed} of paper){s.shown=party;if(!party)continue
  const n=noise(seed*5+1),q=noise(seed*5+2),d=noise(seed*5+3),g=noise(seed*5+4),h=noise(seed*5+5),f=1-exp(-4.5*since),x=boom.gx+(n-.5)*20,z=boom.gz+(q-.5)*12,y=RAIL+1.2+5*d
  place(s.m,boom.x+(x-boom.x)*f+.3*sin(since*(2.6+3*g)+6*h),max(boom.y+(y-boom.y)*f+5*f*(1-f)-1.05*(since-f/4.5),train.way[0]+.06),boom.z+(z-boom.z)*f+.3*sin(since*(2.2+3*h)+6*g),since*(3+5*d),0,since*(5+6*g)+6*h,1.6*ease((PARTY-since)/.5))}
 if(!show){for(const p of puffs)p[4]=0;return}
 // ---- Steam: chimney, whistle, hot cocoa
 let k=0
 const M=Q,puff=(m,x,y,z,wide,thick,roll)=>{const p=puffs[k++];p[0]=m[0]*x+m[4]*y+m[8]*z+m[12];p[1]=m[1]*x+m[5]*y+m[9]*z+m[13];p[2]=m[2]*x+m[6]*y+m[10]*z+m[14];p[3]=wide;p[4]=p[2]<-180&&p[0]>train.tunnel[0]-1.5&&p[0]<train.tunnel[1]+1.5?0:thick;p[5]=roll}
 const beat=TAU*GEAR[0]/4,hard=max(party?1-since/PARTY:0,.6*state.thrill)
 for(let i=0;i<28;i++){const out=floor(front/beat)*beat-i*beat,age=(front-out)/SPEED,seed=wrap(floor(front/beat)-i,4096),n=noise(seed),q=noise(seed+977)
  if(age>2.5){puffs[k++][4]=0;continue}
  carAt(M,out,0);puff(M,train.chimney[0]+SPEED*.45*(1-exp(-2.4*age))/2.4,train.chimney[1]+1.9*(1-exp(-1.1*age))/1.1*(.85+.3*n),train.chimney[2]+(q-.5)*.9*age,(.62+1.55*(1-exp(-1.5*age)))*(.85+.3*q),min(1,age*9)*pow(1-age/2.5,1.4)*(.42+.3*hard),n*6.28+(q-.5)*1.4*age)}
 const blow=(open,shut,count,life,car,from,up,wide,thick)=>{for(let i=0;i<count;i++){const T=open/life+i/count,age=frac(T)*life,born=open-age;if(born<0||born>shut){puffs[k++][4]=0;continue}
  const seed=i*31+wrap(floor(T),512);carAt(M,front-age*SPEED*.55,car);puff(M,from[0],from[1]+up*(1-exp(-2.2*age))/2.2+.5*age*age,from[2]+(noise(seed)-.5)*.5*age,wide*(.35+1.5*age/life),min(1,age*14)*pow(1-age/life,1.3)*thick,noise(seed+5)*6.28)}}
 blow(blown,party?1.9:.8,9,.8,0,train.whistle,3.6,.8,.75)
 blow(100+t,1e9,7,1.7,at('cocoa'),train.hatch,.9,.75,.3)
}
// ---- Solid ----------------------------------------------------------------------------------
const CELL=8,cell=(x,z)=>(floor(x/CELL)+64)*256+floor(z/CELL)+64,grid=new Map()
const post=o=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=cell(o.x+i*CELL,o.z+j*CELL);grid.has(k)?grid.get(k).push(o):grid.set(k,[o])}}
export const posts=crowd.map(o=>{const s=/mouse/.test(o.n)?[.95,3.3,0]:/ginger/.test(o.n)?[1.3,4.4,0]:/egg/.test(o.n)?[1.35,2.6,-2]:[.62,3.4,0];return {x:o.x,z:o.z,r:s[0]*o.size,y0:o.y+s[2]*o.size,y1:o.y+s[1]*o.size}})
posts.forEach(post)
// The train as rows of posts, under its true hulls: how long each is and where its floor and roof are.
const long=train.cars.map(n=>[min(...hulls[n].map(h=>h[0])),max(...hulls[n].map(h=>h[1])),max(...hulls[n].map(h=>h[3]))]),moving={x:0,z:0,r:1.46,y0:RAIL,y1:RAIL+4.5}
let last=1e9
export const watch=[] // Every vehicle in the room, renewed at each step of the physics.
function hold(rig){
 let hard=0;const hit=o=>{const h=overlap(rig,o.x,o.z,o.r,o.y0,o.y1);if(!h)return;rig.p.x+=h.nx*h.depth;rig.p.z+=h.nz*h.depth;hard=max(hard,strike(rig,h))}
 grid.get(cell(rig.p.x,rig.p.z))?.forEach(hit)
 if(abs(rig.p.y-RAIL)<7){const front=airClock()*SPEED;for(let i=0;i<long.length;i++){const m=carAt(Q,front,i),dx=rig.p.x-m[12],dz=rig.p.z-m[14];if(dx*dx+dz*dz>100)continue
   const [a,b,top]=long[i],n=5;moving.y1=RAIL+top;for(let k=0;k<n;k++){const u=a+1.46+(b-a-2.92)*k/(n-1);moving.x=m[12]+m[0]*u;moving.z=m[14]+m[2]*u;hit(moving)}}}
 // The animals on the carousel: two posts each, along their way.
 const fair=rides[0];if(fair&&abs(rig.p.y-fair.y)<7&&hypot(rig.p.x-fair.x,rig.p.z-fair.z)<11){const t=airClock();for(const o of rides){MOVES.gallop(Q,o,t);for(const k of [-1,1]){const m=animal;m.x=Q[12]+Q[8]*k*1.5*o.size;m.z=Q[14]+Q[10]*k*1.5*o.size;m.y0=Q[13]-1;m.y1=Q[13]+2.6;hit(m)}}}
 // The couples that dance round the cake, its band and the bride on top.
 if(hypot(rig.p.x-299,rig.p.z+125)<12)for(const o of dancers){MOVES[o.move](Q,o,airClock());const m=animal;m.x=Q[12];m.z=Q[14];m.y0=Q[13];m.y1=Q[13]+3.3*o.size;m.r=1.15*o.size;hit(m);m.r=1.15}
 return hard
}
const dancers=single.filter(o=>/^(waltz|band|bride)/.test(o.s.n))
const rides=single.filter(o=>o.move==='gallop'),animal={x:0,z:0,r:1.15,y0:0,y1:0}
let added=false
// Puts everything solid into the room. Once is enough: it stays with the course.
export function open(){if(added)return;added=true;addPart({box:{x0:-142,x1:353,z0:-197,z1:181},hold,move(dt,rigs){watch.length=0;for(const r of rigs)watch.push(r.p)}})}
// What the games of free roam ask: do the lazy Susan and the mixing bowl stand in the room?
export const stands={susan:true,bowl:true}
// Once a picture. `eyes`: where players look from, or their vehicles.
export function live(dt,eyes){
 const t=airClock();dt=min(dt,.1);for(let i=horns.length;i--;)if(horns[i][3]<Date.now()/1000)horns.splice(i,1)
 const cars=watch.length?watch:eyes
 people(t,dt,cars,eyes);sew(dt,cars);for(const o of single)MOVES[o.move](o.s.m,o,t,dt,cars);rail(t,dt,cars,eyes)
 pictureParts();for(const {o,s} of parts)placeOf(o,place,s.m)
}
