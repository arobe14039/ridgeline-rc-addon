// The Kitchen's jobs: The Spice Chest, The Weigh-In, Toast Launch, The Big Reveal and, with roamgrater.js, The Grater Escape. Places, how the parts move, and the
// state of them all that the room's server keeps (createWork). roamjobs.js draws them. From ridgeline-unreal, Roam/RidgeJobs.cpp,
// RidgeToastRules.h and RidgeRevealRules.h, whose masses are a hundred times those here. No renderer or DOM imports.
import {createGrater,sugar,SUGAR_REACH} from './roamgrater.js'
import {createBowl,ball} from './roambowl.js'
const {min,max,abs,hypot,sin,cos,asin,sqrt,exp,tan,PI,round,floor}=Math,RAD=PI/180
const clamp=(v,a,b)=>min(b,max(a,v)),ease=t=>t*t*(3-2*t)
export const JOBS=[
 {id:'chest',name:'The Spice Chest',what:'Pull the flap down, get on top',start:{x:-107,z:-157.5,y:-27,a:0},sign:[-107,-18.6,-171]},
 {id:'weigh',name:'The Weigh-In',what:'Three recipes on the scale',start:{x:47,z:106,y:-27,a:PI},sign:[47,-21.2,115]},
 {id:'toast',name:'Toast Launch',what:'Pull the lever, catch the toast',start:{x:132.6,z:-187.6,y:1,a:PI/2},sign:[105.6,14.8,-190.4]},
 {id:'reveal',name:'The Big Reveal',what:'Lift the silver dome',start:{x:160.3,z:55,y:-27,a:0},sign:[160,-20.2,37]},
 {id:'grater',name:'The Grater Escape',what:'One holds the gate, one drives on',start:{x:153.8,z:-62.5,y:-27,a:-PI/2},sign:[162.6,-19.2,-62.5]}]

// ---- The Spice Chest: a leaf on a hinge, `up` radians its tip above level ------------------
export const LEAF={x:-107,y:-25,z:-168.9,long:8.4,half:2.3,up:98*RAD,down:-20.9*RAD,mass:3.5,out:2.8,under:.75}
export const THIMBLE=[-107,-25,-172.2]
export const handle=up=>{const s=sin(up),c=cos(up);return [LEAF.x,LEAF.y+LEAF.out*s-LEAF.under*c,LEAF.z+LEAF.out*c+LEAF.under*s]}
// ---- The Weigh-In --------------------------------------------------------------------------
export const SCALE={x:47,y:-28,z:116,plate:.8,half:2.8,rim:3.9,high:.14,dial:[0,3.35,-3.96],full:1000,round:330*RAD}
export const RECIPES=[350,500,650]
// What lies there: half sizes, how far the middle of that box is below the model's own, and kg. A hundred grams are a tenth of a car.
// The heavy bags slide easily and pull like lighter ones (see items), so that the lightest car can tow them up onto the plate, as in
// the Unreal version. The scale reads the mass given here.
export const GOODS=[
 {name:'LoadSalt',kind:'can',r:.535,h:.84,off:0,at:[-6.1,.84,1.5],mass:1},
 {name:'LoadButter',kind:'book',w:.87,h:.46,d:.485,off:0,at:[-5.9,.47,5.6],mass:1.5},
 {name:'LoadSugar',kind:'book',w:.63,h:.975,d:.48,off:0,at:[0,.99,6.9],mass:2},
 {name:'LoadFlour',kind:'book',w:.86,h:.85,d:.68,off:.3,at:[5.9,1.16,5.6],mass:3,friction:.1},
 {name:'LoadRice',kind:'book',w:1.07,h:.93,d:.87,off:.32,at:[6.2,1.26,1.3],mass:4,friction:.06}]
export const items=GOODS.map(g=>({...g,mass:min(g.mass,1.6+g.mass*.3),x:SCALE.x+g.at[0],y:SCALE.y+g.at[1]-g.off,z:SCALE.z+g.at[2]}))
// ---- Toast Launch --------------------------------------------------------------------------
export const TOAST={knob:[115.2,8.4,-187.9],toggle:[.76,-3.95,0],slot:[[105.6,11.5,-192.4],[105.6,11.5,-188.55]],napkin:[128.1,0,-187.6],lands:[125.2,.6,-187.6],ring:[132.6,0,-187.6],
 down:2.85,slips:.7,travel:3,bakes:6,sinks:2.3,clear:3.4,fast:11,wide:3.6,deep:2.35,near:6,again:15}
const G=9.81
export const riseTime=(TOAST.clear+TOAST.sinks)/TOAST.fast+.06
export const flight=(TOAST.fast+sqrt(TOAST.fast**2+2*G*(TOAST.slot[1][1]+TOAST.clear-TOAST.lands[1])))/G
const rise=age=>(age<.12?TOAST.fast*age*age/.24:TOAST.fast*(age-.06))-TOAST.sinks
const hop=age=>{const up=-TOAST.sinks+8.6*age-G*age*age/2;return age>.876&&up<0?0:up}
export const off=(x,z)=>hypot(max(abs(x)-TOAST.wide,0),max(abs(z)-TOAST.deep,0))
export const caught=(x,z)=>x>TOAST.wide&&off(x,z)<TOAST.near
export const cordSwing=age=>age>6?0:26*RAD*exp(-.8*age)*abs(sin(1.69*age))
export const STAGES=['ready','hot','flying','cold']
// Where slice `i` is at an age of a stage: {p, turn}. Slice 1 flies, three quarters round, and comes down flat on the cloth.
export function slice(i,stage,age){
 const [x,y,z]=TOAST.slot[i],at=up=>({p:[x,y+up,z],turn:0})
 if(stage==='ready')return at(i?-TOAST.sinks*(1-ease(clamp(age/.8,0,1))):0)
 if(stage==='hot')return at(-TOAST.sinks*ease(clamp(age/.4,0,1)))
 if(!i)return at(stage==='flying'?hop(age):0)
 if(stage==='flying'){
   if(age<riseTime)return at(rise(age))
   const t=min(age-riseTime,flight),[X,,Z]=TOAST.lands
   return {p:[x+(X-x)*t/flight,y+TOAST.clear+TOAST.fast*t-G*t*t/2,z+(Z-z)*t/flight],turn:1.5*PI*t/flight}
 }
 return {p:TOAST.lands,turn:1.5*PI}
}
// ---- The Big Reveal: two sledges that pull a dome up -----------------------------------------
export const DOME={x:160,y:-28,z:37,up:4.4,eye:3.62,foot:6.15,out:28*RAD,slope:2*RAD,home:2.05,mass:2.5,slides:1.15,holds:45,tips:.9,tipsAlone:2,nearby:45,below:5.8,at:2.8,again:10}
export const sledWay=i=>{const s=i?-1:1,c=cos(DOME.slope);return [s*sin(DOME.out)*c,sin(DOME.slope),cos(DOME.out)*c]}
// The middle of a sledge that was pulled `way` metres.
export function sled(i,way){
 const s=i?-1:1,d=sledWay(i),y=.07+(DOME.home-.2)*tan(DOME.slope)
 return [DOME.x+s*DOME.foot+s*sin(DOME.out)*DOME.home+d[0]*way,DOME.y+y+d[1]*way,DOME.z+cos(DOME.out)*DOME.home+d[2]*way]
}
export const sledRing=(i,way)=>sled(i,way+1.26).map((v,k)=>k===1?v+.36:v)
export const domeHigh=(a,b)=>(a+b)/2
export const domeTip=(a,b)=>asin(clamp((a-b)/(2*DOME.eye),-.9,.9))

// ---- What the server keeps --------------------------------------------------------------------
// Things for the tow line: 0 to 4 the goods, 5 the flap, 6 the toaster's lever, 7 and 8 the sledges, 9 the sugar of The Grater Escape, 10 the ball of the Crumb Bowl.
export const THINGS=GOODS.length+6,FLAP=5,LEVER=6,SLED=7,SUGAR=9,BALL=10,reachOf=k=>k===SUGAR?SUGAR_REACH:9
const NEAR=15,CLOSE=60,STEADY=1.2
const far=(s,p)=>hypot(s.state[1]-p[0],s.state[7]-p[1],s.state[2]-p[2])
export function createWork(room,{world,heldBy=()=>false,masses=s=>s.mass}){
 let leaf=LEAF.up,leafV=0,idle=0,drop=0,dropV=0,stage=0,age=5,pulled=false,on=0,bits=0,steady=0,recipe=0,rest=0,look=0,physics=null,making=false,empty=0,sent='',ago=0,clock=0,taken=false,since=99,did=[]
 const pull=[0,0],pullV=[0,0],push=Array.from({length:THINGS},()=>[0,0,0])
 const home=()=>items.map(g=>[g.x,g.y,g.z,0,0,0,1])
 let rows=home(),prev=[]
 const all={who:()=>[...room.drivers].filter(s=>s.state&&!s.trial),cars:()=>[...room.drivers,...room.roam?.cars??[]].filter(s=>!s.trial&&s.state),news:(what,l)=>did.push([what,l])}
 const grater=createGrater({...all,world:()=>world('lane')}),bowl=createBowl({...all,world:()=>world('bowl')})
 const extra=k=>k===SUGAR?[grater,sugar]:k===BALL?[bowl,ball]:null
 const near=(p,d)=>[...room.drivers].filter(s=>s.state&&!s.trial&&far(s,p)<d)
 const who=l=>l.map(s=>s.id)
 const over=[SCALE.x,SCALE.y,SCALE.z]
 // The goods are bodies only while somebody is about.
 function goods(dt){
   if(near(over,CLOSE).length){
     empty=0
     if(!physics&&!making){making=true;world('scale').then(w=>{making=false;physics=w},e=>{console.error('No physics for the scale',e)})}
   }else if(physics&&(empty+=dt)>20){physics.dispose();physics=null}
   if(!physics)return
   for(let i=0;i<GOODS.length;i++)if(push[i].some(Boolean))physics.push(i,...push[i])
   try{physics.step(new Set([...room.drivers,...room.roam?.cars??[]].filter(s=>!s.trial&&s.state&&far(s,over)<34)),dt)}
   catch(e){console.error('The scale stopped',e);physics.dispose();physics=null;return}
   rows=physics.snapshot()
 }
 function weigh(dt){
   const lies=(x,y,z,wide,high)=>abs(x-SCALE.x)<wide&&abs(z-SCALE.z-SCALE.plate)<wide&&y>SCALE.y&&y<SCALE.y+high
   let sum=0;bits=0
   rows.forEach(([x,y,z],i)=>{if(lies(x,y,z,SCALE.rim,4.2)){sum+=GOODS[i].mass*100;bits|=1<<i}})
   for(const s of [...room.drivers,...room.roam?.cars??[]])if(s.state&&!s.trial&&lies(s.state[1],s.state[7],s.state[2],SCALE.half,1.8))sum+=round(masses(s)*100)
   steady=abs(sum-on)<1&&!room.roam?.orders?steady+dt:0;on=sum
   if(recipe<RECIPES.length&&steady>STEADY&&abs(on-RECIPES[recipe])<=15){
     recipe++;steady=0;const l=who(near(over,NEAR));did.push([recipe<RECIPES.length?'recipe':'weigh',l])
   }
   if(recipe>=RECIPES.length&&(rest=near(over,NEAR*2).length?0:rest+dt)>20){recipe=0;rest=0}
 }
 function flap(dt){
   const [,fy,fz]=push[FLAP],s=sin(leaf),c=cos(leaf),y=LEAF.out*s-LEAF.under*c,z=LEAF.out*c+LEAF.under*s,I=LEAF.mass*LEAF.long**2/3
   // It comes down slowly, as a flap with a damper does. Up is the way from +z to +y.
   leafV+=((fy*z-fz*y)-LEAF.mass*G*LEAF.long/2*c)/I*dt;leafV*=exp(-4*dt);leaf+=leafV*dt
   if(leaf>=LEAF.up||leaf<=LEAF.down){leaf=clamp(leaf,LEAF.down,LEAF.up);leafV=0}
   // Left alone it stands up again.
   if(leaf<LEAF.up-.1&&!near(THIMBLE,20).length&&!heldBy(FLAP)){if((idle+=dt)>45)leafV=0,leaf=min(LEAF.up,leaf+dt*.5)}else idle=0
 }
 function toaster(dt){
   const name=STAGES[stage],next=k=>{stage=k;age=0};age+=dt
   const sinks=name==='hot'||name==='ready'&&drop>TOAST.slips
   if(drop>TOAST.slips){if(!pulled){pulled=true;did.push(['latch',who(near(TOAST.napkin,30))])}}else if(drop<.2)pulled=false
   dropV+=(-push[LEVER][1]/.4+(sinks?G:name==='ready'&&!push[LEVER][1]?-1.2:0))*dt;dropV*=exp(-dt*(push[LEVER][1]?4:1))
   if(name==='flying'&&age<dt*1.5)dropV=-9
   drop+=dropV*dt;if(drop<=0||drop>=TOAST.travel){drop=clamp(drop,0,TOAST.travel);dropV=0}
   if(name==='ready'&&drop>=TOAST.down&&age>1){next(1);did.push(['hot',who(near(TOAST.napkin,30))])}
   else if(name==='hot'&&age>=TOAST.bakes){next(2);did.push(['pop',who(near(TOAST.napkin,40))])}
   else if(name==='flying'&&age>=riseTime+flight){
     next(3);const l=[...room.drivers].filter(s=>s.state&&!s.trial&&abs(s.state[7])<3&&caught(s.state[1]-TOAST.lands[0],s.state[2]-TOAST.lands[2]))
     did.push(['land',who(near(TOAST.napkin,40))]);if(l.length)did.push(['toast',who(l)])
   }else if(name==='cold'&&age>TOAST.again)next(0)
 }
 let helpers=0,below=false
 function reveal(dt){
   since+=dt
   if(look<=0){
     helpers=0;below=false;let there=false
     for(const s of [...room.drivers])if(s.state&&!s.trial){const x=s.state[1]-DOME.x,y=s.state[7]-DOME.y,z=s.state[2]-DOME.z,l=hypot(x,z);helpers+=hypot(l,y)<DOME.nearby;below||=l<DOME.below&&y<6;there||=l<DOME.at&&y<3}
     if(!taken&&there&&domeHigh(...pull)>1){taken=true;since=0;did.push(['reveal',who(near([DOME.x,DOME.y,DOME.z],DOME.nearby))])}
     if(taken&&since>DOME.again&&max(...pull)<.15)taken=false
   }
   const alone=helpers<2
   for(const i of [0,1]){
     const held=heldBy(SLED+i),d=sledWay(i),f=push[SLED+i],most=max(min(DOME.up,max(pull[1-i],0)+(alone?DOME.tipsAlone:DOME.tips)),pull[i])
     const calm=below||alone&&!held&&!taken?DOME.holds:DOME.slides
     pullV[i]+=((f[0]*d[0]+f[1]*d[1]+f[2]*d[2])/DOME.mass-G*sin(DOME.slope))*dt;pullV[i]*=exp(-calm*dt)
     pull[i]+=pullV[i]*dt;if(pull[i]<=0||pull[i]>=most){pull[i]=clamp(pull[i],0,most);pullV[i]=0}
   }
 }
 return {
   // Where the line hangs on thing `k`, or null when it cannot. `off`: a place on goods, in their own axes.
   spot(k,at){
     if(k<GOODS.length){if(!physics)return null;const r=rows[k],o=turned(at??[0,0,0],r.slice(3));return [r[0]+o[0],r[1]+o[1],r[2]+o[2]]}
     if(extra(k)){const [e]=extra(k);if(!e.real)return null;const r=e.row,o=turned(at??[0,0,0],r.slice(3));return [r[0]+o[0],r[1]+o[1],r[2]+o[2]]}
     if(k===FLAP)return handle(leaf)
     if(k===LEVER)return stage||drop>TOAST.slips?null:TOAST.knob.map((v,e)=>v+TOAST.toggle[e]-(e===1?drop:0))
     return k===SLED||k===SLED+1?sledRing(k-SLED,pull[k-SLED]):null
   },
   // The side of thing `k` that faces a place, for `at` above.
   side(k,p){
     if(k>=GOODS.length&&!extra(k))return null
     const g=GOODS[k]??extra(k)[1],r=rows[k]??extra(k)[0].row,w=g.w??g.r,d=g.d??g.r,[x,,z]=turned([p[0]-r[0],0,p[2]-r[2]],[-r[3],-r[4],-r[5],r[6]]),t=1/max(abs(x)/w,abs(z)/d,.01)
     return [x*t,0,z*t]
   },
   push(k,x,y,z){if(extra(k))return extra(k)[0].push(x,y,z);push[k][0]+=x;push[k][1]+=y;push[k][2]+=z},
   get goods(){return {plate:on,on:bits}},
   get scale(){return !!physics},
   // Everything back to its place around the scale, as an order begins.
   lay(){physics?.dispose();physics=null;rows=home()},
   tick(dt){
     if(!room.drivers.size)return
     clock+=dt;look-=dt
     goods(dt);weigh(dt);flap(dt);toaster(dt);reveal(dt);grater.tick(dt);bowl.tick(dt);if(look<=0)look=.1
     for(const p of push)p.fill(0)
   },
   // What changed, as text for everybody. `full`: all of it, for who arrives.
   state(full){
     const r=n=>round(n*1000)/1000,s={leaf:r(leaf),drop:r(drop),pull:pull.map(r),stage,recipe,on,taken,alone:helpers<2,gates:{high:grater.high.map(r),held:[...grater.held],taken:grater.taken,alone:grater.alone},goals:[...bowl.goals]},flat=JSON.stringify(s),things=[]
     ;[...rows.entries(),[SUGAR,grater.row],[BALL,bowl.row]].forEach(([i,row])=>{const t=row.map(r);if(full||!prev[i]||t.some((n,k)=>n!==prev[i][k]))things.push([i,...t]);if(!full)prev[i]=t})
     if(!full&&flat===sent&&!things.length&&!did.length)return null
     if(!full)sent=flat
     const out={...s,age:r(age)};if(things.length)out.things=things;if(!full&&did.length){out.did=did;did=[]}
     return out
   },
   dispose(){physics?.dispose();physics=null;grater.dispose();bowl.dispose()}
 }
}
export function turned([x,y,z],[a,b,c,w]){
 const u=2*(b*z-c*y),v=2*(c*x-a*z),t=2*(a*y-b*x)
 return [x+w*u+b*t-c*v,y+w*v+c*u-a*t,z+w*t+a*v-b*u]
}
