// Building blocks for the offroad trials: a pen that lays decks, ledges, logs,
// rails, seesaws and boulders one after another, and the contact surface of
// what it laid. No renderer imports: the browser physics, the room server and
// the tests share this file. stages.js holds the layouts, stagescape.js draws.
import {createCovers} from './covers.js'
import {boulder,rockAt} from './boulders.js'
const {sin,cos,abs,min,max,hypot,sqrt,tan,floor,ceil,PI,sign,atan2}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const NONE=-Infinity,GAUGE=.69

// Local axes of a piece: u to the right of travel, t along it.
export const across=(o,x,z)=>(x-o.x)*o.c-(z-o.z)*o.s
export const along=(o,x,z)=>-(x-o.x)*o.s-(z-o.z)*o.c
export const spot=(o,u,t)=>[o.x+u*o.c-t*o.s,o.z-u*o.s-t*o.c]

// ---- Forms -----------------------------------------------------------------------
// Height over a sheet's own level. u runs across it and t along it, from the
// middle. Every form starts and ends level with the boards around it.
const forms={
 wave:(o,u,s)=>o.h*(1-cos(2*PI*(o.n*s+o.flip)))/2,
 hump:(o,u,s)=>o.h*sin(PI*s)**2,
 sag:(o,u,s)=>-o.h*4*s*(1-s),
 // Sides that curve up, and the other way round: a ridge down the middle.
 gutter:(o,u)=>o.h*(2*u/o.w)**2,
 ridge:(o,u)=>o.h*(1-min(1,abs(2*u/o.w)*1.15)),
 // Pleats across the lane, like a folded paper fan.
 fan:(o,u,s)=>o.h*abs(((o.n*s)%1)*2-1),
 // Banks to one side, then the other.
 ribbon:(o,u,s)=>o.h*u/o.w*sin(2*PI*s*o.n),
 // Humps under the left and the right wheels in turn.
 moguls:(o,u,s)=>o.h*abs(sin(PI*o.n*s))*clamp(.5+(floor(o.n*s)%2?1:-1)*u/.8),
 // Bumps all over, like an egg tray.
 eggs:(o,u,s)=>o.h*(sin(PI*o.n*s)*cos(PI*u*(o.across??3)/o.w))**2
}
export function formAt(o,u,t){
 const s=clamp(t/o.d+.5),ends=clamp(min(s,1-s)*o.d/1.3)
 return forms[o.form](o,u,s)*ends*ends*(3-2*ends)
}
export const domeAt=(o,d)=>{
 if(o.hole){const m=(o.r+o.hole)/2,k=(d-m)/(o.r-m);return o.h*sqrt(max(0,1-k*k))}
 return o.h*max(0,1-(d/o.r)**o.edge)**(1/(o.edge>2?2.5:2))
}
// A bend's own axes: u to the right of travel, q from 0 to 1 along it.
export function ringAt(o,x,z){
 const X=x-o.x,Z=z-o.z,d=hypot(X,Z)||1e-6
 let q=o.side*(o.a-atan2(o.side*Z/d,-o.side*X/d))%(2*PI)
 if(q<-.2)q+=2*PI;if(q>2*PI-.2)q-=2*PI
 return [o.side*(o.r-d),q/o.sweep]
}
// Banking fades in and out, so both ends meet a level board.
const lean=(o,u,q)=>{const e=clamp(min(q,1-q)*o.d/3);return o.bank*(.5-o.side*u/o.w)*e*e*(3-2*e)}
export const bendAt=(o,q,u=0)=>{const a=o.a-o.side*q*o.sweep,c=cos(a),s=sin(a),k=o.side*o.r-u;return {x:o.x-k*c,z:o.z+k*s,y:o.y+o.rise*q+lean(o,u,q),a,c,s}}

// ---- Surfaces --------------------------------------------------------------------
// Each piece answers with its top and its underside at a point.
const shapes={
 deck:o=>({reach:hypot(o.w,o.d)/2,
   top:(x,z)=>{const u=across(o,x,z),t=along(o,x,z);return abs(u)<=o.w/2&&abs(t)<=o.d/2?o.y+o.rise*t/o.d+o.bank*u/o.w:NONE},
   low:(x,z)=>o.y+o.rise*along(o,x,z)/o.d+o.bank*across(o,x,z)/o.w-o.thick}),
 // A round bar. `lengthwise` lies along the lane, the others across it.
 bar:o=>({reach:hypot(o.r,o.length/2),
   top:(x,z)=>{const u=across(o,x,z),t=along(o,x,z),[q,l]=o.lengthwise?[u,t]:[t,u];return abs(l)<=o.length/2&&abs(q)<o.r?o.y+sqrt(o.r*o.r-q*q):NONE},
   low:()=>o.y-o.r}),
 rock:o=>({reach:o.r*1.25,
   top:(x,z)=>{const u=x-o.x,v=z-o.z;if(u*u+v*v>o.r*o.r*1.6)return NONE;const f=rockAt(o,u,v);return f>-.2*o.h?o.base+f:NONE},
   // One that lies on boards leaves the way under them open.
   low:()=>o.base>o.floor+1?o.base-.2*o.h:NONE}),
 // A ring segment around x, z.
 arc:o=>({reach:o.r+o.w/2,
   top:(x,z)=>{const [u,q]=ringAt(o,x,z);return abs(u)<=o.w/2&&q>-1e-6&&q<1+1e-6?o.y+o.rise*q+lean(o,u,q):NONE},
   low:(x,z)=>{const [u,q]=ringAt(o,x,z);return o.y+o.rise*q+lean(o,u,q)-o.thick}}),
 sheet:o=>({reach:hypot(o.w,o.d)/2,
   top:(x,z)=>{const u=across(o,x,z),t=along(o,x,z);return abs(u)<=o.w/2&&abs(t)<o.d/2+1e-6?o.y+formAt(o,u,t):NONE},
   low:(x,z)=>o.y+formAt(o,across(o,x,z),along(o,x,z))-o.thick}),
 dome:o=>({reach:o.r,
   top:(x,z)=>{const d=hypot(x-o.x,z-o.z);return d<o.r&&d>=o.hole?o.y+domeAt(o,d):NONE},
   low:()=>o.y>o.floor+1?o.y-.1:NONE}),
 // A board on a pivot. It tips along the lane, or sideways when `rolls`.
 tip:o=>({reach:hypot(o.w,o.d)/2+.1,
   top:(x,z)=>{const u=across(o,x,z),t=along(o,x,z);return abs(u)<=o.w/2&&abs(t)<=o.d/2?o.y+(o.rolls?u:t)*tan(o.angle):NONE},
   low:(x,z)=>o.y+(o.rolls?across(o,x,z):along(o,x,z))*tan(o.angle)-o.thick}),
 // A level board that rises, sinks or drops. `home` is where it rests. One that
 // travels is looked for everywhere between its ends.
 lift:o=>({...o.roam&&{x:o.roam.x,z:o.roam.z},reach:hypot(o.w,o.d)/2+(o.roam?.reach??0),
   top:(x,z)=>abs(across(o,x,z))<=o.w/2&&abs(along(o,x,z))<=o.d/2?o.y:NONE,
   low:()=>o.y-o.thick}),
 // A round table that turns.
 disc:o=>({reach:o.r,top:(x,z)=>hypot(x-o.x,z-o.z)<=o.r?o.y:NONE,low:()=>o.y-o.thick})
}
export const cover=o=>({x:o.x,z:o.z,...shapes[o.type](o)})

// ---- The pen ---------------------------------------------------------------------
// `skin` names what a part is made of on this course. Heights are the top of
// the lane. `floor` is the ground below it, where the supports stand.
export function pen({x,z,a=0,y=0,floor:ground=0,w=3.4,skin,seed=1}){
 const pieces=[],path=[],gates=[],props=[],swings=[]
 let random=seed*7919%2147483647
 const rand=()=>(random=random*16807%2147483647)/2147483647
 let tint=0,fresh=true,pace=3
 const frame=()=>({x,z,a,c:cos(a),s:sin(a)})
 const put=(type,u,t,o)=>{
   const f=frame(),[X,Z]=spot(f,u,t)
   const piece={type,...f,x:X,z:Z,floor:ground,at:path.length,tint:tint++,...o}
   if(o.turn){piece.a=a+o.turn;piece.c=cos(piece.a);piece.s=sin(piece.a)}
   pieces.push(piece)
   return piece
 }
 const mark=(half,extra)=>path.push({x,z,y,half,a,pace,floor:ground,...extra})
 // Advance along the lane, sampling the line a driver follows.
 function go(L,{rise=0,half=w/2,shape=t=>t,...extra}={}){
   const y0=y,n=max(1,ceil(L/.5)),{x:X,z:Z}={x,z},s=sin(a),c=cos(a)
   for(let i=1;i<=n;i++){const t=i/n;x=X-s*L*t;z=Z-c*L*t;y=y0+rise*shape(t);mark(half,extra)}
 }
 const deck=(u,t,W,D,{look=skin.deck,y:Y=y,rise=0,bank=0,thick=.24,solid=false,legs=true,...rest}={})=>
   put('deck',u,t,{look,w:W,d:D,y:Y,rise,bank,thick:solid?max(thick,Y-abs(rise)/2-ground+.3):thick,solid,legs:legs&&!solid&&!EARTH[look],near:fresh,...rest})
 // `bed`: the top of the deck a bar is nailed to, at its middle, and how that
 // deck climbs. The bar is flat below, so that it lies on the deck and not in it.
 const pin=(t,r,Y,{look=skin.bar,length=w,u=0,...rest}={})=>put('bar',u,t,{look,r,y:Y,length,...rest})
 const api={
   get at(){return {x,z,a,y}},
   // Speed a scripted driver aims for from here on.
   pace(v){pace=v;return api},
   ground(v){ground=v;return api},
   width(v){w=v;return api},
   move(dx,dz,dy=0){x+=dx;z+=dz;y+=dy;fresh=true;return api},
   // Bare ground between obstacles.
   soil(L,opts={}){fresh=true;go(L,{soil:true,...opts});return api},
   run(L,{rise=0,w:W=w,...o}={}){
     const D=hypot(L,0)
     deck(0,L/2,W,D,{y:y+rise/2,rise,...o});fresh=false
     go(L,{rise,half:W/2});return api
   },
   // Up or down a ledge, onto a block.
   step(h,L=2.4,{look=skin.step,w:W=w,...o}={}){
     y+=h;deck(0,L/2,W,L,{look,thick:max(.3,h+.24),...o});fresh=false;go(L,{half:W/2});return api
   },
   stairs(n,h,L=2,o={}){for(let i=0;i<n;i++)api.step(h,L,o);return api},
   gap(L,{rise=0}={}){go(L,{rise,half:w/2});fresh=true;return api},
   // Two narrow tracks, one for each side's wheels. A bike takes the left one.
   rails(L,{rise=0,wide=.74,gauge=GAUGE,look=skin.beam,...o}={}){
     for(const s of [-1,1])deck(s*gauge,L/2,wide,L,{y:y+rise/2,rise,look,rail:true,side:s,...o})
     fresh=false;go(L,{rise,half:gauge+wide/2,rail:gauge});return api
   },
   // Logs across a deck. `h` is how far each stands proud of it.
   logs(n,{h=.4,r=h*1.3,space=2.2,skew=0,look=skin.bar,...o}={}){
     const L=(n+.5)*space;deck(0,L/2,w,L,o);fresh=false
     for(let i=0;i<n;i++)pin((i+.75)*space,r,y+h-r,{look,length:w/cos(skew),turn:skew*(i%2?1:-1),legs:false,solid:true,bed:y})
     go(L);return api
   },
   // Drums with nothing between them.
   // With `spin` their tops run that fast, forward or, below zero, back at you.
   drums(n,{r=1.1,space=r*2+.08,look=skin.drum??skin.bar,rise=0,spin=0}={}){
     for(let i=0;i<n;i++)pin((i+.5)*space,r,y-r+rise*(i+1),{look,legs:true,...spin&&{speed:spin}})
     go(n*space,{rise:rise*n});fresh=true;return api
   },
   // Blocks under one side at a time.
   twist(n,{h=.6,space=2.3,d=1.1,look=skin.step,round=false}={}){
     const L=(n+.4)*space;deck(0,L/2,w,L);fresh=false
     for(let i=0;i<n;i++){
       const u=(i%2?1:-1)*w*.27,t=(i+.7)*space
       if(round)pin(t,h*1.25,y+h-h*1.25,{u,length:w*.46,legs:false,solid:true,bed:y})
       else deck(u,t,w*.46,d,{look,y:y+h,thick:h+.1,legs:false})
     }
     go(L);return api
   },
   // A lane that leans to one side. Positive lifts the right.
   lean(L,bank,{rise=0,...o}={}){deck(0,L/2,w,L,{y:y+rise/2,rise,bank,...o});fresh=false;go(L,{rise});return api},
   // Up and straight down again. The crest catches bellies.
   crest(h,L=4,o={}){api.run(L/2,{rise:h,...o});return api.run(L/2,{rise:-h,...o})},
   // Straight up or down at an angle, in degrees. `land` goes all the way down.
   climb(h,deg=40,o={}){return api.run(abs(h)/tan(deg*PI/180),{rise:h,...o})},
   land(deg=35,o={}){return api.climb(ground+.02-y,deg,o)},
   // A take-off, then nothing. `lip` is how far the take-off rises, `drop` how
   // much lower the landing is.
   jump(L,{lip=.6,up=2.4,drop=0}={}){api.run(up,{rise:lip});return api.gap(L,{rise:-lip-drop})},
   // The near end rests low, so it takes weight past the pivot to tip it.
   seesaw(L=7,{tilt=.2,w:W=w,look=skin.tip??skin.deck,rise=0}={}){
     put('tip',0,L/2,{look,w:W,d:L,y:y+tan(tilt)*L/2-.02,thick:.2,angle:tilt,rate:0,limit:tilt,rest:1,idle:9})
     fresh=true;go(L,{half:W/2});return api
   },
   // A board on a ridge that rolls to whichever side carries more.
   wobble(L=5,{tilt=.2,w:W=w,look=skin.tip??skin.deck}={}){
     put('tip',0,L/2,{look,w:W,d:L,y,thick:.2,angle:0,rate:0,limit:tilt,rest:0,idle:9,rolls:true})
     fresh=true;go(L,{half:W/2});return api
   },
   // Boards that move up and down. `ways` says how, see createStage().
   lift(L,ways,{u=0,t=L/2,w:W=w,thick=.3,look,...o}={}){
     return put('lift',u,t,{look,w:W,d:L-.03,y,home:y,thick,rate:0,load:0,idle:0,legs:false,...ways,...o})
   },
   // What the boards above rest on, out of reach of the tires.
   cradle(L,below,{look=skin.deck,...o}={}){
     const Y=max(y-below,ground+.2);deck(0,L/2,o.w??w-.3,L,{look,y:Y,thick:.2,...o});return api
   },
   // Piano keys: each one dips and plays.
   keys(n,{each=1.24,dip=.24}={}){
     const L=n*each;api.cradle(L,.75,{look:'case',w:w+.3})
     for(let i=0;i<n;i++)api.lift(each,{mode:'sink',depth:dip,speed:2.6,note:i},{t:(i+.5)*each,thick:.45,look:'key'})
     fresh=true;go(L);return api
   },
   // They hold for a moment. Stop on one and it takes you under.
   sponges(n,{each=1.6,depth=1.7,speed=.5}={}){
     const L=n*each;api.cradle(L,depth+.9,{look:skin.tray})
     for(let i=0;i<n;i++)api.lift(each-.12,{mode:'sink',depth,speed},{t:(i+.5)*each,thick:.85,look:'sponge',tint:i})
     fresh=true;go(L);return api
   },
   // A weighing scale. The pan goes down, so there is a ledge to climb out.
   scale(L=4.2,{depth=.45,speed=1.1}={}){
     put('deck',0,L/2,{look:'scale',w:w*.72,d:L*.72,y:y-depth-.24,rise:0,bank:0,thick:max(.3,y-depth-.24-ground),legs:false})
     api.lift(L,{mode:'sink',depth,speed},{thick:.2,look:'pan'});fresh=true;go(L);return api
   },
   // A platform that carries a driver up to the next deck. The wall at its far
   // end keeps noses out from under that deck.
   ride(L=5.4,{rise=3,speed=1.5,look='cage'}={}){
     api.lift(L,{mode:'ride',rise,speed},{thick:.24,look});const lift=pieces.at(-1)
     deck(0,L+.2,w,.4,{look:look==='toast'?'chrome':skin.step,y:y+rise,thick:y+rise-ground+.3,legs:false});fresh=true
     // What it runs in: the sides of the toaster, or four corner posts, with
     // the beam high enough for the camera behind the vehicle.
     const side=(t,d)=>{for(const k of [-1,1])deck(k*(w/2+(look==='toast'?.4:.35)),t,look==='toast'?.6:.32,d,{look:look==='toast'?'cheek':'post',y:y+rise+(look==='toast'?.35:5.3),thick:y+rise-ground+(look==='toast'?.35:5.3),legs:false,length:L,side:k})}
     if(look==='toast')side(L/2+.2,L);else{side(.25,.32);side(L-.1,.32)}
     go(L,{rise,lift,shape:t=>t<.86?0:(t-.86)/.14});go(.4);return api
   },
   // A belt that carries tires along, or below zero runs against them.
   belt(L=6,speed=1,{look='belt',...o}={}){deck(0,L/2,w,L,{look,speed,thick:.5,...o});fresh=false;go(L);return api},
   // A round table that turns with a driver on it. `turn` is in radians a second.
   turntable(r=3.4,turn=.6,{look='turntable'}={}){
     put('disc',0,r,{look,r,y,turn:0,spin:turn,thick:.3,legs:false})
     put('deck',0,r,{look:'none',w:1.2,d:1.2,y:y-.3,rise:0,bank:0,thick:.2,legs:true,near:true})
     fresh=true;go(r*2,{half:r});return api
   },
   // A platform that waits for a driver, takes them `far` ahead to the next deck
   // and comes back for the next one. `below` is how deep its track lies.
   ferry(L=5,far=8,{speed=2.2,look=skin.deck,below=1.5,track=skin.deck}={}){
     api.cradle(L+far,below,{look:track})
     const f=frame(),[X,Z]=spot(f,0,(L+far)/2),lift=api.lift(L,{mode:'ferry',far,speed,sail:0},{look,thick:.3})
     Object.assign(lift,{hx:lift.x,hz:lift.z,vx:0,vz:0,roam:{x:X,z:Z,reach:far/2}})
     fresh=true;go(L+far,{ferry:lift});return api
   },
   // Plates that keep sliding from side to side, one against the other.
   shakers(n,{each=2.4,swing=.35,period=1.6,wave=.5,look=skin.step}={}){
     const L=n*each;api.cradle(L,1.1)
     for(let i=0;i<n;i++){
       const lift=api.lift(each,{mode:'shake',swing,period,phase:i*wave},{t:(i+.5)*each,thick:.4,look,tint:i})
       Object.assign(lift,{hx:lift.x,hz:lift.z,vx:0,vz:0,roam:{x:lift.x,z:lift.z,reach:swing}})
     }
     fresh=true;go(L);return api
   },
   // Boards that nod along the lane by themselves, like the beam of a pump.
   nod(L=6,{tilt=.2,period=4,phase=0,w:W=w,look=skin.tip??skin.deck}={}){
     put('tip',0,L/2,{look,w:W,d:L,y,thick:.2,angle:0,rate:0,limit:tilt,rest:0,idle:9,sway:period,phase})
     fresh=true;go(L,{half:W/2});return api
   },
   // Loose boards between two bearers. Each drops soon after it is touched.
   rotten(n,{each=1,hold=.6,look=skin.beam,rise=0}={}){
     const L=n*each,y0=y
     for(const k of [-1,1])deck(k*(w/2-.1),L/2,.2,L,{look:'bearer',y:y-.1+rise/2,rise,thick:.34})
     for(let i=0;i<n;i++){y=y0+rise*(i+.5)/n;api.lift(each,{mode:'fall',hold},{t:(i+.5)*each,w:w-.5,thick:.3,look:look===skin.beam?'rotten':look})}
     y=y0;fresh=true;go(L,{rise,half:w/2-.2});return api
   },
   // Blocks that keep going up and down, one after the other.
   stamps(n,{each=1.7,swing=.3,period=3.2,wave=.22,look='stamp'}={}){
     const L=n*each;api.cradle(L,swing+1.3)
     for(let i=0;i<n;i++)api.lift(each,{mode:'bob',swing,period,phase:i*wave},{t:(i+.5)*each,thick:1.1,look,tint:i})
     fresh=true;go(L);return api
   },
   // The same, but the two sides take turns, so the frame is always twisting.
   pumps(n,{each=2,swing=.3,period=3.4,look='pump'}={}){
     const L=n*each;api.cradle(L,swing+1.2)
     for(let i=0;i<n;i++)for(const k of [-1,1])api.lift(each,{mode:'bob',swing,period,phase:(k>0?.5:0)+i*.5},{u:k*w/4,w:w/2-.03,t:(i+.5)*each,thick:.2,look,tint:i})
     fresh=true;go(L);return api
   },
   // A woodpile: up the logs one by one and down the other side.
   pile(n,{r=.55,h=.36,each=1.1,look=skin.bar}={}){
     const L=(2*n+.2)*each;deck(0,L/2,w-1,L)
     fresh=false
     for(let i=0;i<2*n-1;i++){
       const k=min(i,2*n-2-i)
       for(let y1=y+(k+1)*h-r;y1>y-r;y1-=r*1.5)pin((i+1.1)*each,r,y1,{look,length:w+rand()*.5,legs:false,solid:true})
     }
     go(L,{rise:n*h,shape:t=>1-abs(2*t-1)});return api
   },
   // A steep board with logs nailed across it.
   ladder(h,L,{r=.3,proud=.17,each=1.05,look=skin.bar}={}){
     deck(0,L/2,w,L,{y:y+h/2,rise:h});fresh=false
     const n=floor((L-.3)/each)
     for(let i=0;i<n;i++){const t=(i+.7)*each;pin(t,r,y+h*t/L+proud-r,{look,length:w+.3,legs:false,solid:true,bed:y+h*t/L,grade:h/L})}
     go(L,{rise:h});return api
   },
   // Boulders on a tray, or on the ground, with no flat line through them.
   rocks(L,{n=round(L*1.5),h=[.35,.65],r=[.75,1.3],tray=true,look=skin.rock}={}){
     if(tray){deck(0,L/2,w+.5,L,{look:skin.tray??skin.deck});fresh=false}
     for(let i=0;i<n;i++){
       const t=(i+.5)/n*L+(rand()-.5)*.5,u=((i*.618+.2)%1-.5)*(w-.4),R=r[0]+rand()*(r[1]-r[0]),H=h[0]+rand()*(h[1]-h[0])
       const [X,Z]=spot(frame(),u,clamp(t,R*.8,L-R*.8))
       pieces.push({type:'rock',look,x:X,z:Z,r:R,h:H,base:y-.1*H,floor:ground,tint:tint++,...boulder(rand)})
     }
     go(L);return api
   },
   // One big boulder to climb over.
   boulder(R,H,{look=skin.rock,sink=.12}={}){
     const [X,Z]=spot(frame(),0,R);pieces.push({type:'rock',look,x:X,z:Z,r:R*1.2,h:H,base:y-sink*H,floor:ground,tint:tint++,c:cos(a),s:sin(a),wild:y>ground,...boulder(rand,{lean:.1})})
     go(R*2);return api
   },
   // A wide bend, 1 to the right and -1 to the left. The outside is banked up.
   bend(side,deg,{r=10,rise=0,bank=.55,w:W=w,look=skin.bend??skin.deck,thick=.24}={}){
     const sweep=deg*PI/180,f=frame(),R=r,a0=a,y0=y,cx=x+side*R*f.c,cz=z-side*R*f.s,L=R*sweep
     pieces.push({type:'arc',look,x:cx,z:cz,a,c:f.c,s:f.s,side,r:R,sweep,w:W,d:L,y,rise,bank,thick,legs:true,floor:ground,tint:tint++,at:path.length,near:fresh})
     fresh=false
     const n=ceil(L/.5)
     for(let i=1;i<=n;i++){const q=i/n*sweep;a=a0-side*q;x=cx-side*R*cos(a);z=cz+side*R*sin(a);y=y0+rise*i/n;mark(W/2)}
     return api
   },
   // A surface that is not flat: `form` names one of the forms above.
   sheet(L,form,h,{look=skin.deck,n=3,u=0,w:W=w,thick=.2,flip=0,...o}={}){
     put('sheet',u,L/2,{look,w:W,d:L,y,form,h,n,flip,thick,rise:0,bank:0,legs:!EARTH[look],near:fresh,...o})
     if(!o.stay){fresh=false;go(L,{half:min(w,W)/2})}return api
   },
   // The same on two narrow tracks, one for each side's wheels.
   hopper(L,h,{n=3,wide=.95,look=skin.beam}={}){
     for(const k of [-1,1])api.sheet(L,'wave',h,{look,n,u:k*GAUGE,w:wide,flip:k>0?.5:0,rail:true,side:k,stay:true})
     fresh=false;go(L,{half:GAUGE+wide/2,rail:GAUGE});return api
   },
   // Round things to climb over or balance on, laid out as [u, t, r, h] and
   // standing on a deck. `edge` 2 is a dome, more is flatter with a steeper side.
   domes(L,list,{look,edge=2,hole=0,deck:board=true}={}){
     if(board){deck(0,L/2,w,L);fresh=false}
     for(const [u,t,r,h] of list)put('dome',u,t,{look,r,h,edge,hole,y,thick:h+.1,legs:false})
     if(!board)fresh=true
     go(L);return api
   },
   // Bars across with nothing in between.
   rungs(n,{space=.8,r=.12,look=skin.bar,flat=0}={}){
     const L=n*space
     for(const k of [-1,1])deck(k*(w/2-.1),L/2,.2,L,{look:'bearer',y:flat?y-.2:y-2*r,thick:.3})
     for(let i=0;i<n;i++){
       if(flat)deck(0,(i+.5)*space,w-.1,flat,{look,thick:.2,legs:false})
       else pin((i+.5)*space,r,y-r,{look,length:w,legs:false})
     }
     fresh=true;go(L);return api
   },
   // Two round beams along the lane.
   pipes(L,{r=.42,look=skin.bar,rise=0}={}){
     for(const k of [-1,1])put('deck',k*GAUGE,L/2,{look:'none',w:.1,d:L,y:y-.1+rise/2,rise,bank:0,thick:2*r-.1,legs:true,rail:true,side:k,near:fresh}),put('bar',k*GAUGE,L/2,{look,r,y:y-r,length:L,lengthwise:true,legs:false})
     fresh=false;go(L,{rail:GAUGE,half:GAUGE+r});return api
   },
   // Blocks at different heights for the left and the right wheels.
   pillars(heights,{each=1.5,look=skin.step,thick=.5}={}){
     const L=heights.length*each
     heights.forEach((pair,i)=>pair.forEach((h,k)=>deck((k?1:-1)*w/4,(i+.5)*each,w/2-.04,each-.05,{look,y:y+h,thick,legs:true})))
     fresh=true;go(L);return api
   },
   // Overlapping boards, each with its far end up, like the shingles of a roof.
   shingles(n,{each=1.7,h=.34,rise=0,look=skin.deck}={}){
     const y0=y
     for(let i=0;i<n;i++)deck(0,(i+.5)*each,w,each,{y:y0+rise*i/n+h/2,rise:h,look,thick:h+.24,legs:i%2===0})
     fresh=false;go(n*each,{rise});return api
   },
   // Boards on ropes that keep rolling from side to side by themselves.
   sway(n,{each=2.3,tilt=.16,period=3.4,wave=.18,look=skin.tip??skin.deck}={}){
     for(let i=0;i<n;i++)put('tip',0,(i+.5)*each,{look,w,d:each-.05,y,thick:.2,angle:0,rate:0,limit:tilt,rest:0,idle:9,rolls:true,sway:period,phase:i*wave})
     fresh=true;go(n*each);return api
   },
   // Skins that give way and throw a vehicle back up.
   trampolines(n,{each=2.6,depth=.55,look='skin'}={}){
     const L=n*each;api.cradle(L,depth+1.3)
     for(let i=0;i<n;i++)api.lift(each-.1,{mode:'sink',depth,speed:2.2,back:4},{t:(i+.5)*each,thick:.9,look,tint:i})
     fresh=true;go(L);return api
   },
   // Something heavy on a rope swings across a board of length L, `t` along it.
   // Its post stands to one side, tall enough for the camera to pass below.
   swing(L,{look,t=L/2,rise=0,period=5.6,phase=0,side=1,r=.55}={}){
     const f=frame(),[X,Z]=spot(f,0,t),[px,pz]=spot(f,side*POST,t),o={...f,x:X,z:Z,y:y+rise*t/L,slope:rise/L,look,period,phase,side,r,floor:ground,post:{x:px,z:pz}}
     const from=path.length;swings.push(o);api.run(L,{rise})
     for(const p of path.slice(from))p.swing=o
     return api
   },
   // Drivers start again from here. Give it a flat run-up.
   gate(half=w/2+.25){
     gates.push({x,z,y,dx:-sin(a),dz:-cos(a),half,at:path.length});return api
   },
   // Anything else on this course: piece(type, u, t, options).
   piece(type,u,t,o){put(type,u,t,{legs:false,...o});return api},
   prop(kind,u,t,o={}){const [X,Z]=spot(frame(),u,t);props.push({kind,x:X,z:Z,y,a,...o});return api},
   done(){return {pieces,path,gates,props,swings}}
 }
 const {round}=Math
 mark(w/2,{soil:true})
 return api
}

// ---- Swinging things ---------------------------------------------------------------
// Where the rope hangs from, how long it is and how far out it swings.
export const HANG=6.1,ROPE=4.95,OUT=3.3,POST=4.5
// Across the lane at a time, and up from its lowest point.
export const swingAt=(o,time)=>OUT*sin(2*PI*(time/o.period-o.phase))
export const swingUp=u=>ROPE-sqrt(ROPE*ROPE-u*u)
// ---- Ground ----------------------------------------------------------------------
// Level the ground where a trial starts and ends on it, and dig it out from
// under the decks, so a course's own hills never poke through. Returns the new
// height for a point whose ground was at h.
const BANK=1.1,REACH=16
// Dirt, turf and boulders without a tray are part of the ground: it comes up to
// them as a mound, this far below their top.
export const EARTH={spoil:.12,rubble:.12,turf:.12,sandbed:.06,pallet:.015}
const mounds=stages=>stages.flatMap(s=>s.pieces).flatMap(o=>{
 const sheet=EARTH[o.look],top=sheet?o.y-sheet:o.wild?o.base+.02:null
 if(top===null)return []
 const w=sheet?o.w/2+.35:0,d=sheet?o.d/2+(o.look==='pallet'?.3:-.05):0,round=sheet?0:o.r*.9
 return [{o,w,d,round,top,sheet,wide:max(2,(top-o.floor)/1.05+3)}]
})
export function groundwork(stages){
 const heaps=mounds(stages)
 // The slope of a heap: steep at the top, wide at the foot, never quite even.
 const heaped=(x,z)=>{
   let h=-Infinity
   for(const {o,w,d,round,top,sheet,wide} of heaps){
     const u=(x-o.x)*o.c-(z-o.z)*o.s,t=(x-o.x)*o.s+(z-o.z)*o.c,away=max(0,hypot(max(0,abs(u)-w),max(0,abs(t)-d))-round)
     if(away>wide)continue
     const uneven=1+.16*sin(x*.83+z*.41)+.12*sin(z*1.27-x*.62),out=away/uneven
     h=max(h,top+(o.form?formAt(o,clamp(u,-o.w/2,o.w/2),clamp(t,-d,d)):0)-1.45*out+.028*out*out-.12*min(1,out))
   }
   return h
 }
 const bins=new Map(),CELL=8,key=(i,j)=>(i+64)*256+j+64
 const add=p=>{
   for(let i=floor((p.x-REACH)/CELL);i<=floor((p.x+REACH)/CELL);i++)for(let j=floor((p.z-REACH)/CELL);j<=floor((p.z+REACH)/CELL);j++){
     const k=key(i,j);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(p)
   }
 }
 for(const {path} of stages){
   path.forEach((p,i)=>{if(i%2===0||p.soil)add(p)})
   // Room to queue behind the start, and to stop past the finish.
   for(const [p,s] of [[path[0],-1],[path.at(-1),1]])for(let t=1;t<6;t++)add({...p,x:p.x-sin(p.a)*t*s,z:p.z-cos(p.a)*t*s,soil:true})
 }
 return (x,z,h)=>{
   const near=bins.get(key(floor(x/CELL),floor(z/CELL)))
   if(!near)return max(h,heaped(x,z))
   let limit=Infinity,flat=0,level=0
   for(const p of near){
     const d=hypot(p.x-x,p.z-z)-p.half
     if(d>REACH)continue
     if(p.soil){const f=1-clamp((d-.8)/5);if(f>flat){flat=f;level=p.y}}
     else limit=min(limit,p.y-min(1.6,max(.4,(p.y-p.floor)*.5))+max(0,d-1)*BANK)
   }
   h=min(h,limit)
   flat=flat*flat*(3-2*flat)
   return max(min(h+(level-h)*flat,limit),heaped(x,z))
 }
}

// ---- Supports --------------------------------------------------------------------
// How far a pair of legs stands to each side. A narrow board has one in its middle.
export const reachOf=o=>o.rail?GAUGE:o.wide<2.3?0:o.wide/2-.48
// Half the width of a leg on each course: timber, tins and cartons, toy blocks.
const legOf=[.2,.7,.5,.2,.2]
// How much further down a deck is drawn than its `thick` says. Below zero: less.
const belly={cake:.18,board:.05,emmental:.24,gouda:.22,parmesan:.17,peel:.1,plank:.05,spanner:.07,beech:.09,cracker:-.07,traybake:-.1,chopping:-.24,creeper:-.27,blade:-.09,level:.3}
// What stands on a leg may reach this far below the height it was planned for.
const REST=.75
// Where decks need holding up: [x, z, foot, along, wide] and its legs, each with
// a place across the lane and a top of its own. Drawn and solid. A leg ends under
// the lowest thing that lies on it, and steps aside for a piece in its way.
export function supports(pieces,course=1,taken=[]){
 const list=[],R=legOf[course]??.2,near=new Map(),covers=pieces.filter(o=>o.look!=='none'||o.rail).map(o=>({o,c:cover(o.look==='chrome'?{...o,w:o.w+1.3,d:o.d+.6}:o)}))   // the toaster's front is wider than its wall
 const around=(x,z)=>{
   const key=(x/4|0)*999+(z/4|0)
   if(!near.has(key))near.set(key,covers.filter(({c})=>hypot(c.x-x,c.z-z)<c.reach+8))
   return near.get(key)
 }
 // The top of a leg at a point, or nothing when a piece is in the way of it.
 const rise=(x,z,foot,want)=>{
   let top=want
   const inside=[]
   for(const {o,c} of around(x,z)){
     if(hypot(c.x-x,c.z-z)>c.reach+R)continue
     for(let i=0;i<37;i++){
       const r=[1,.8,.48][i%3]*(i<36?R:0),X=x+r*cos(i*PI/18),Z=z+r*sin(i*PI/18),t=c.top(X,Z)
       if(t===NONE)continue
       const l=max(foot,o.type==='dome'?o.y-.1:o.type==='rock'?o.base:c.low(X,Z)-(o.legs?belly[o.look]??0:0))-(o.type==='tip'&&o.d?o.limit*(o.rolls?o.w:0)/2:0)
       if(l>=want)continue
       if(l>want-REST)top=min(top,l);else inside.push([r,l,t])
     }
   }
   // The pole of a tall leg is slimmer than the tin it stands in.
   const tall=course===1&&top-foot>poleOver
   return top-foot<.2||inside.some(([r,l,t])=>t>foot+.03&&l<top&&!(tall&&r>.36&&l>foot+2))?null:top
 }
 const add=(o,t,top,wide,room=0)=>{
   if(top-o.floor<.35)return
   const side=o.rail?-(o.side??0)*GAUGE:0,reach=reachOf({rail:o.rail,wide}),pair=reach?[-reach,reach]:[0]
   const [cx,cz]=spot(o,side,t)
   if(list.some(p=>hypot(p.x-cx,p.z-cz)<1.1))return
   let best=null
   // Two legs, or one in the middle where two have no room.
   for(const us of pair[1]?[pair,[0]]:[pair])for(let k=0;k<=ceil(room/.2)&&!best;k++)for(const s of k?[-1,1]:[1]){
     const [x,z]=spot(o,side,t+s*k*.2)
     const legs=us.map(u=>{
       const X=x+u*o.c,Z=z-u*o.s,y1=rise(X,Z,o.floor,top+(o.rise??0)*s*k*.2/(o.d||1)-min(0,belly[o.look]??0)+.02)
       return y1===null||taken.some(p=>hypot(p.x-X,p.z-Z)<2*R-.02)?null:{u,x:X,z:Z,y1}
     }).filter(Boolean)
     if(legs.length===us.length){best={x,z,legs};break}
   }
   if(!best)return
   taken.push(...best.legs)
   list.push({...best,y0:o.floor,y1:min(...best.legs.map(l=>l.y1)),a:o.a,c:o.c,s:o.s,wide,look:o.look,rail:!!o.rail})
 }
 for(const o of pieces){
   if(o.type==='tip')add(o,0,o.y-o.thick,o.w)
   else if(o.type==='arc'){
     const n=ceil(o.d/6);for(let i=o.near?0:1;i<=n;i++){const q=min(max(i/n,.5/o.d),1-.5/o.d),p=bendAt(o,q);add({...o,...p,rise:0},0,p.y-o.thick,o.w)}
   }
   else if(!o.legs)continue
   else if(o.type==='bar')add(o,0,o.y-o.r,o.length)
   else{
     const e=o.d/2-.55,at=t=>o.y+(o.type==='sheet'?formAt(o,0,t):o.rise*t/o.d)-o.thick
     if(o.d<2.6)add(o,0,at(0),o.w,o.d/2)
     else{
       if(o.near)add(o,-e,at(-e),o.w,1.6)
       const n=ceil((e*2)/7);for(let i=1;i<=n;i++){const t=-e+i*2*e/n;add(o,t,at(t),o.w,1.6)}
     }
   }
 }
 return list
}

// Which leg a tall lane gets, by its height H: a carton, a tin, or a pole in a tin.
export const isCarton=(H,i,o)=>H<1.9&&(i+(o.y1*7|0)+(o.x|0))%3===0
export const poleOver=3
// What a post is made of on this course, as upright discs [x, z, r, foot, top].
// stagescape.js draws the same.
export function postShape(course,p,y){
 const discs=[],disc=(u,v,r,from,to)=>{
   const a=p.leg?.a??0,c=cos(a),s=sin(a);if(min(to,p.clear)>from+.05)discs.push([p.x+u*c+v*s,p.z-u*s+v*c,r,from,min(to,p.clear)])
 }
 const block=(half,from,to)=>{disc(0,0,half,from,to);const r=half*.3,e=half-r;for(const u of [-1,1]){for(const v of [-1,1])disc(u*e,v*e,r,from,to);disc(u*half*.55,0,half*.45,from,to);disc(0,u*half*.55,half*.45,from,to)}}
 const H=p.y1-y,foot=y-.3,indoors=course===1||course===2
 if(p.swing){disc(0,0,indoors?.2:.2,foot,p.y1);if(indoors)disc(0,0,.8,foot,y+.15)}
 else if(!p.leg)disc(0,0,[.12,.13,.15,.09,.09][course],foot,p.y1)
 else if(course===2)block(.46,foot,p.y1)
 else if(course!==1)disc(0,0,.17,foot,p.y1)
 else if(isCarton(H,p.leg.i,{x:p.leg.x,y1:p.y1}))block(.7,foot,p.y1)
 else if(H>poleOver){disc(0,0,.67,foot,y+2);disc(0,0,p.leg.rail?.24:.3,y+2,p.y1)}
 else disc(0,0,.67,foot,p.y1)
 return discs
}

// A banner over the first and the last gate, on a pole at each side.
export const BANNER=4.9
const archesOf=stages=>stages.filter(s=>s.gates?.length).flatMap(({gates})=>[gates[0],gates.at(-1)].map((g,i)=>{
 const reach=g.half+.5
 return {...g,finish:!!i,reach,poles:[-1,1].map(s=>({x:g.x-g.dz*reach*s,z:g.z+g.dx*reach*s,y1:g.y+BANNER,clear:g.y+BANNER}))}
}))

// ---- One course's trials -----------------------------------------------------------
// The lowest a driver on the boards can be near a leg, less the sag of a body.
const clearOf=(stages,o)=>{
 let low=Infinity
 for(const s of stages)for(const p of s.path)if(abs(p.x-o.x)<2.6&&abs(p.z-o.z)<2.6&&p.y>o.y1-3)low=min(low,p.y)
 return low-.9
}
export function createStage(stages,gripOf=()=>1.04){
 const pieces=stages.flatMap(s=>s.pieces.map(o=>Object.assign(o,{trial:s.id}))),covers=createCovers(pieces.map(o=>Object.assign(cover(o),{piece:o})))
 const tips=pieces.filter(o=>o.type==='tip'),lifts=pieces.filter(o=>o.type==='lift'),struck=[]
 const swings=stages.flatMap(s=>s.swings??[]),balls=swings.map(o=>({x:o.x,z:o.z,r:o.r,y0:0,y1:0,vx:0,vz:0,mass:3}))
 const place=()=>swings.forEach((o,i)=>{
   const u=swingAt(o,clock),y=o.y+HANG-ROPE+swingUp(u),v=(swingAt(o,clock+.01)-u)*100
   Object.assign(balls[i],{x:o.x+u*o.c,z:o.z-u*o.s,y0:y-o.r,y1:y+o.r,vx:v*o.c,vz:-v*o.s})
 })
 const tops=new Map(covers.list.map(o=>[o.piece,o.top]))
 let clock=0
 for(const o of swings)o.ahead=t=>swingAt(o,clock+t)
 place()
 const arches=archesOf(stages),taken=[],held=stages.flatMap(s=>supports(s.pieces,s.course,taken))
 // Most of a course has no trial on it. One byte per cell answers that.
 const CELL=2,SIZE=512,HALF=SIZE/2,busy=new Uint8Array(SIZE*SIZE)
 for(const {x,z,reach} of covers.list)for(let i=floor((x-reach)/CELL);i<=floor((x+reach)/CELL);i++)for(let j=floor((z-reach)/CELL);j<=floor((z+reach)/CELL);j++)
   busy[(i+HALF)*SIZE+j+HALF]=1
 // Floors that move under the tires: how fast, and which way.
 const running=pieces.filter(o=>o.speed&&o.type!=='lift'||o.spin||o.roam)
 let away=false
 const near=(x,z)=>!away&&busy[(floor(x/CELL)+HALF)*SIZE+floor(z/CELL)+HALF]
 function flow(x,z,y=Infinity){
   if(!near(x,z))return
   for(const o of running){
     const top=tops.get(o)(x,z)
     if(top===NONE||top>y||top<y-1.8||top<covers.top(x,z,y)-.01)continue
     if(o.spin)return [o.spin*(z-o.z),-o.spin*(x-o.x)]
     return o.roam?[o.vx,o.vz]:[-o.s*o.speed,-o.c*o.speed]
   }
 }
 return {pieces,movers:[...tips,...lifts,...swings],swings,balls,get clock(){return clock},struck,covers,bed:groundwork(stages),posts:held.flatMap(o=>o.legs.map(l=>({x:l.x,z:l.z,y1:l.y1,leg:{i:l.u>0?1:0,a:o.a,x:o.x,rail:o.rail}}))).map(p=>({...p,clear:min(p.y1,clearOf(stages,p))})).concat(arches.flatMap(o=>o.poles),swings.map(o=>({...o.post,y1:o.y+HANG,clear:o.y+HANG,swing:true}))),arches,supports:held,
   top:(x,z,y,head)=>near(x,z)?covers.top(x,z,y,head):NONE,
   roof:(x,z,y,head)=>near(x,z)?covers.roof(x,z,y,head):Infinity,
   on(x,z){
     let best=NONE,hit=null
     if(near(x,z))for(const o of covers.list){if(hypot(o.x-x,o.z-z)>o.reach)continue;const h=o.top(x,z);if(h>best){best=h;hit=o.piece}}
     return hit
   },
   // Ask about a course as if its trials were not there.
   without(ask){away=true;try{return ask()}finally{away=false}},
   grip:(x,z)=>near(x,z)&&covers.top(x,z)>NONE?gripOf(x,z):0,
   // Lay a course's trials over its own ground.
   over(height){
     const h=(x,z,y,head)=>{const g=height(x,z,y,head);return near(x,z)?max(g,covers.top(x,z,y,head)):g}
     h.grip=(x,z)=>near(x,z)&&covers.top(x,z)>=height(x,z)?gripOf(x,z):height.grip(x,z)
     h.roof=(x,z,y,head)=>{const g=height.roof?.(x,z,y,head)??Infinity;return near(x,z)?min(g,covers.roof(x,z,y,head)):g}
     if(running.length||height.flow)h.flow=(x,z,y)=>flow(x,z,y)??height.flow?.(x,z,y)
     return h
   },
   // The speed of the floor under a point, as [x, z], or nothing. `y` is the
   // height of the chassis, so that nothing below a deck gets moved.
   flow:running.length?flow:undefined,
   // Boards on pivots follow the weight on them, and lifts their own ways:
   // sink: goes down `depth` under load and comes back. ride: takes a driver up
   // by `rise` and waits. fall: drops `hold` seconds after the first touch.
   // bob: never stops. `struck` lists what was touched for the first time,
   // and the weights about to swing past.
   move(rigs,dt){
     clock+=dt;struck.length=0
     // Air rushes a moment before a weight comes over the lane.
     for(const o of swings)if(swingAt(o,clock+.24)*swingAt(o,clock+.24-dt)<0)struck.push(o)
     place()
     for(const o of lifts){
       if(o.mode==='shake'){
         const a=2*PI*(clock/o.period-o.phase),u=o.swing*sin(a),v=o.swing*2*PI/o.period*cos(a)
         o.x=o.hx+u*o.c;o.z=o.hz-u*o.s;o.vx=v*o.c;o.vz=-v*o.s;continue
       }
       if(o.mode==='bob'){o.y=o.home+o.swing*sin(2*PI*(clock/o.period-o.phase));continue}
       // A ride leaves once the driver is well aboard.
       const waits=o.mode==='ride'||o.mode==='ferry',edge=waits?o.d/2-1.35:o.d/2+.45
       let on=false
       for(const {p} of rigs)if(abs(across(o,p.x,p.z))<o.w/2+.2&&abs(along(o,p.x,p.z))<edge+(o.load?1:0)*(waits?2.2:0)&&p.y>o.y&&p.y<o.y+1.6)on=true
       if(on&&!o.load)struck.push(o)
       o.idle=on?0:o.idle+dt
       if(o.mode==='fall'){
         o.load=on||o.load?o.load+dt:0
         if(o.load>o.hold){
           o.rate-=14*dt;o.y=max(o.floor+o.thick,o.y+o.rate*dt)
           if(o.idle>6)Object.assign(o,{y:o.home,rate:0,load:0})
         }else o.y=o.home-(o.load?.012*(1+sin(clock*70)):0)
         continue
       }
       if(o.mode==='ferry'){
         o.load=on||o.load&&o.idle<.8?o.load+dt:0
         const to=o.load>.35?o.far:0
         o.rate+=(clamp((to-o.sail)*2,-o.speed,o.speed)-o.rate)*min(1,dt*4);o.sail+=o.rate*dt
         o.x=o.hx-o.s*o.sail;o.z=o.hz-o.c*o.sail;o.vx=-o.s*o.rate;o.vz=-o.c*o.rate
         continue
       }
       if(o.mode==='ride'){
         o.load=on||o.load&&o.idle<.8?o.load+dt:0
         const to=o.load>.35?o.home+o.rise:o.home
         // Gentle at both ends.
         o.rate+=(clamp((to-o.y)*3,-o.speed,o.speed)-o.rate)*min(1,dt*9);o.y+=o.rate*dt
         continue
       }
       o.load=on?1:0
       o.y=on?max(o.home-o.depth,o.y-o.speed*dt):min(o.home,o.y+(o.back??o.speed*.8)*dt)
     }
     for(const o of tips){
       if(o.sway){o.angle=o.limit*sin(2*PI*(clock/o.sway-o.phase));continue}
       let push=0
       o.idle+=dt
       for(const {p,model} of rigs){
         const u=across(o,p.x,p.z),t=along(o,p.x,p.z)
         if(abs(u)>o.w/2+.4||abs(t)>o.d/2+.3)continue
         const over=p.y-o.y-(o.rolls?u:t)*tan(o.angle)
         if(over<0||over>1.5)continue
         o.idle=0
         push-=(o.rolls?u:t)*(o.rolls?5:2.6)*clamp((model?.mass??3)/3,.5,1.4)
       }
       // Unloaded, a wobble board levels. A seesaw stays down for a while on the
       // side it was left, out of the way of the camera, then falls back.
       const home=o.rest?(o.angle<0&&o.idle<6?-1:1)*o.rest*1.5:-o.angle*9
       o.rate+=(push+home-o.rate*(o.rolls?5:2.4))*dt
       o.angle+=o.rate*dt
       if(abs(o.angle)>o.limit){o.angle=sign(o.angle)*o.limit;o.rate*=-.12}
     }
   },
   // Back to rest. In the named trial, seesaws before point `at` of its path
   // stay the way a driver leaves them.
   reset(id,at=0){
     clock=0;place()
     for(const o of tips){const done=id&&o.rest&&o.at<at&&o.trial===id;o.angle=(done?-1:1)*o.rest*o.limit;o.rate=0;o.idle=done?0:9}
     for(const o of lifts)Object.assign(o,{y:o.home,rate:0,load:0,idle:0},o.roam&&{x:o.hx,z:o.hz,vx:0,vz:0},o.far&&{sail:0})
   }
 }
}
