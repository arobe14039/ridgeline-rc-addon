// Race items: what they are, who gets which, and what happens to them on the
// road. The room server runs createItems. Cars only report where they are.
// No renderer or DOM imports, and nothing here may import physics.js.
import {tracks,roadSpot,roadHalf,aside,Tracker,progress} from './race.js'
import {LAST,knocks} from './effects.js'
import {CLOCK} from './clock.js'
import {hazards,hazardAt,nearest} from './hazards.js'
import {playHeight} from './playroom.js'
import {REACHES,wildReach,bodyOf,gapOf,slack} from './strikes.js'
export {LAST}
const {hypot,sin,cos,atan2,min,max,abs,PI}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
// The Playroom has roads above roads. The line of its road is only roughly at the
// surface, so look the surface up, unless there is a gap to jump.
const deck=({x,z,y})=>{const h=playHeight(x,z,y);return abs(h-y+1)<1.3?h:y-1}
// `odds` are for the leader, the middle and the back of the field. Who is far behind
// gets what brings them back: boosts, big tires and rockets, not traps.
// `ahead`: only for someone with a car to catch. `uses`: more than one go.
// `trail`: can be held behind the car, where it takes the first hit.
export const ITEMS={
 lipo:{name:'Turbo LiPo',note:'One huge boost',odds:[1,6,4]},
 nitro:{name:'Nitro Can',note:'Three boosts',odds:[0,3,7.5],uses:3},
 mouse:{name:'Wind-up Mouse',note:'Chases the car ahead',odds:[0,7,1.6],ahead:true,trail:true},
 band:{name:'Rubber Bands',note:'Three shots that bounce',odds:[3,5,.2],uses:3,trail:true},
 zapper:{name:'Shrink Zapper',note:'Shrinks everyone ahead',odds:[0,.3,2.6],ahead:true,rare:true},
 vacuum:{name:'Robot Vacuum',note:'Hunts down the leader',odds:[0,.8,1.4],ahead:true,rare:true},
 peel:{name:'Banana Peel',note:'Drop it or throw it ahead',odds:[8,3,0],trail:true},
 marbles:{name:'Giant Marbles',note:'A wide spill of trouble',odds:[5,3,0],trail:true},
 cushion:{name:'Shock Spring',note:'Flips whoever hits it',odds:[5,4,0],trail:true},
 wrap:{name:'Bubble Wrap',note:'Blocks one hit, then pops into a boost',odds:[5,2,.2]},
 magnet:{name:'Mega Magnet',note:'Pulls you in and steals an item',odds:[0,4,1.6],ahead:true},
 monster:{name:'Monster Tires',note:'Roll right over everybody',odds:[0,1,5.5]},
 rocket:{name:'Bottle Rocket',note:'Hold on tight',odds:[0,.2,6],ahead:true},
 horn:{name:'Air Horn',note:'Blasts everything near you',odds:[2.4,1.6,0]}
}
// For whoever is in last place, an item with nobody to use it on is never wasted: it
// turns into a boost of so many seconds, longer the further behind. For the others it
// just does what it does, and those in NEEDY, which can only be used on somebody, wait.
export const NEEDY=['magnet','zapper','vacuum','mouse','dart']
export const ALONE={mouse:1.3,vacuum:1.7,zapper:1.7,magnet:1.3,horn:1.1,band:.6,peel:1,marbles:1.2,cushion:1.2,dart:1.3,balloons:1}
export const alone=(kind,gap,pace)=>ALONE[kind]*(1+.6*min(1,gap/(pace*8)))
export const KINDS=Object.keys(ITEMS)
// How long a box takes to open, and to come back. Cogs take a little longer.
export const OPEN=900,RETURN=1000,COGS_BACK=7000
export const COGS=10
// Rows of boxes round each lap, in units from the start line: straight, level
// places clear of posts and of jumps that need speed.
const rows=[[34,162,332],[86,227,309],[22,188,353,512,653,772,940,1066,1222,1335,1535],null,[50,188,315]]
export const boxes=tracks.map((track,course)=>track?.boxes?track.boxes.flatMap(([d,from,to,n])=>Array.from({length:n},(_,i)=>{
 const {x,z,a}=roadSpot(track,d,from+(to-from)*i/(n-1))
 return {x,z,y:null,a}
})):rows[course]?.flatMap(d=>{
 const half=roadSpot(track,d)&&(track.path.find(p=>p.distance>=d)?.half??track.gates[0].half-3),n=half>5?5:3,gap=min(2.4,(2*half-1.6)/(n-1))
 return Array.from({length:n},(_,i)=>{
   const {x,z,y,a}=roadSpot(track,d,(i-(n-1)/2)*gap)
   // Null where the ground has one level and the browser can look it up.
   return {x,z,y:course===2?y-1:null,a}
 })
}))
// Single ones on a second road, see `cuts` in racetrack.js.
const lane=(track,list)=>(track?.layout?.cuts??[]).flatMap(cut=>(cut[list]??[]).map(([s,side])=>{const {x,z,turn}=track.layout.besideCut(cut.index,s,side);return {x,z,y:null,a:turn}}))
// Lines of four gold cogs, each on its own side of the road.
const lines=[[58,100,136,186,216,262,312],[48,104,140,206,268,286,344],[100,130,210,250,310,380,420,480,590,690,790,830,870,980,1120,1180,1260,1380,1450,1490,1550],null,[24,76,106,128,204,226,280,344]]
export const cogs=tracks.map((track,course)=>(track?.cogs??lines[course]?.map((d,k)=>[d,[0,1.7,-1.7][k%3]]))?.flatMap(([d,side])=>Array.from({length:4},(_,i)=>{
 const {x,z,y,a}=roadSpot(track,d+i*2.6,side)
 return {x,z,y:course===2?deck({x,z,y}):null,a}
})).concat(lane(track,'cogs')))
// How near a car may come to what another one holds behind it.
export const TRAIL=.7
const REACH=1.55,COG_REACH=1.35,DROPS=30,DROP_LIFE=60000
export const traps={peel:{hits:1,effect:'spin'},marbles:{hits:2,effect:'spin'},cushion:{hits:2,effect:'toss'}}
// A thrown trap is in the air for this long.
export const THROW=430
// How fast things that are fired go, in shares of a car's top speed. A rubber band
// gets this on top of the car's own speed, or this backward. What hunts somebody has
// a speed of its own, at least so many times that of its prey.
export const SHOT={band:1.5,back:1.6,mouse:2.2,vacuum:2.7,chase:1.8}
// From the middle of a car that drives past it.
export const trapRadius=kind=>REACHES[kind]+.75
// Places before a stunt that cannot be done from a standstill. No hits there.
const stunts=tracks.map(t=>t?.path.flatMap((p,i)=>{const q=t.path[i+1];return q&&hypot(q.x-p.x,q.z-p.z)>2.5?[q.distance]:[]}))
// The rest after a hit, in ms: longer for each recent one, and forgotten after a while.
// Planes meet fewer hits, so they need less of it.
export const REST={road:2700,air:2300,each:1800,most:6000,fade:14000}
export function safeAfter(c,effect,now,rest=REST.road){
 c.luck=max(0,c.luck-(now-c.struck)/REST.fade);c.struck=now
 return now+LAST[effect]*1000+rest+min(REST.most,c.luck++*REST.each)
}
export const safeZone=(course,at)=>stunts[course].some(d=>at>d-30&&at<d+4)
// Distance from a point to the stretch a car drove since the last look.
function near(a,b,p){
 const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
 return hypot(a.x+dx*t-p.x,a.z+dz*t-p.z)
}
// `share` is 0 for the leader and 1 for the last car.
// `not` is what this driver already holds, `table` what there is.
export function draw(share,{leading=false,rare=true,far=true,not=null,table=ITEMS,random=Math.random}={}){
 const list=Object.keys(table).filter(k=>k!==not&&!(leading&&table[k].ahead)&&(rare||!table[k].rare)&&(far||k!=='rocket')).map(k=>{
   const [a,b,c]=table[k].odds
   return [k,share<.5?a+(b-a)*share*2:b+(c-b)*(share*2-1)]
 })
 let at=random()*list.reduce((n,[,w])=>n+w,0)
 for(const [k,w] of list)if((at-=w)<0)return k
 return list.at(-1)[0]
}

// One race. `pace` is the top speed of the cars, which sets how fast things
// that chase them go. Every car is an object the caller keeps:
// {id, state, passed, done, bot, skill}, state as the browsers send it.
// Without `open` there are cogs but no boxes.
export function createItems({course,pace,level=0,open=true,random=Math.random}){
 const track=tracks[course],spots=open?boxes[course]:[],taken=spots.map(()=>0),L=track.length,flat=course!==2
 const wheels=cogs[course],gathered=wheels.map(()=>0)
 const cars=new Map(),drops=[],movers=[],news=[],roaming=open?hazards[course]??[]:[],spot={}
 let serial=0,dirty=true,moving=false,nextRare=0,began=null
 const say=(...row)=>{if(news.length<60)news.push(row)}
 const has=(c,name,now)=>(c.fx[name]??0)>now
 const wrapped=d=>((d+L/2)%L+L)%L-L/2
 function give(c,name,now,seconds=LAST[name]){c.fx[name]=now+seconds*1000;dirty=true}
 function known(car){
   let c=cars.get(car)
   if(!c)cars.set(car,c={car,fx:{},item:null,uses:0,ready:0,spare:null,spareReady:0,trail:false,cogs:0,look:null,since:0,safe:0,luck:0,struck:0,tracker:new Tracker(track),p:null,last:null,at:0,far:0,rank:0,to:null,epoch:null,plan:0,vx:0,vz:0,yaw:0})
   return c
 }
 const active=c=>c.p&&!c.car.done
 // A browser that is awake says itself when its car is touched, see `touch` below.
 // For it the picture on its own screen counts, not where the server believes it to be.
 const sees=(c,now)=>c.car.sees>now
 const space=(c,from,to=from)=>gapOf(c.last,c.p,c.yaw,c.body,from,to)
 const mighty=(c,now)=>has(c,'monster',now)||has(c,'rocket',now)
 const sideOf=c=>{const here=track.path[c.tracker.at];return -(c.p.x-here.x)*here.dz+(c.p.z-here.z)*here.dx}
 // The next item moves up when one is used.
 function spend(c,now){
   if(--c.uses>0)return
   c.item=c.spare;c.uses=c.item?ITEMS[c.item].uses??1:0;c.ready=max(now+250,c.spareReady);c.spare=null;c.trail=false;c.since=now
   if(c.item)c.plan=max(c.plan,c.ready)
 }
 function lose(c){c.item=c.spare=null;c.uses=0;c.trail=false}
 // Something reached a car. Returns true when it was used up.
 function strike(c,effect,kind,by,now){
   if(c.car.done||now<c.safe||safeZone(course,c.at))return false
   if(mighty(c,now))return true
   // Thrown up in the air is a chance for a stunt and costs nothing.
   if(effect==='launch'){if(!has(c,effect,now)){give(c,effect,now);c.safe=now+LAST.launch*1000+400;say('launch',c.car.id,kind)}return true}
   if(has(c,'wrap',now)){
     delete c.fx.wrap;c.safe=now+900;give(c,'nitro',now,.6)
     say('block',c.car.id,kind,by?.id??0);return true
   }
   for(const k of ['lipo','nitro','pull'])delete c.fx[k]
   give(c,effect,now)
   const lost=min(3,c.cogs)
   c.cogs-=lost;c.trail=false
   // Bad luck wears off slowly, and each hit soon after another is followed by a longer rest.
   c.safe=safeAfter(c,effect,now)
   say('hit',c.car.id,kind,by?.id??0,lost)
   return true
 }
 // Lays a trap behind the car, or throws it up the road.
 function drop(c,kind,ahead){
   let x,z,y=null,level=c.p.y,a=c.yaw
   if(ahead){
     const s=roadSpot(track,c.at+pace*.75+hypot(c.vx,c.vz)*.35,clamp(sideOf(c),-4,4))
     x=s.x;z=s.z;a=s.a;level=null;if(!flat){y=deck(s);level=y+.5}
   }else{const back=2.5;x=c.p.x+back*sin(c.yaw);z=c.p.z+back*cos(c.yaw);if(!flat)y=c.p.y-.5}
   drops.push({id:++serial,kind,x,z,y,level,a,by:c.car,from:ahead?c.car.id:0,born:c.now+(ahead?THROW:0),hits:traps[kind].hits})
   if(drops.length>DROPS)drops.shift()
 }
 const ahead=c=>[...cars.values()].filter(o=>o!==c&&active(o)&&o.rank<c.rank)
 const nextUp=c=>ahead(c).sort((a,b)=>b.rank-a.rank)[0]
 // Pulls only work on a car that is within a couple of seconds.
 const inRange=(c,o)=>o&&!!(o=wrapped(o.at-c.at))&&o>0&&o<pace*2.6
 const last=c=>(c.rank>0||[...cars.values()].some(o=>o.car.done))&&![...cars.values()].some(o=>active(o)&&o.rank>c.rank)
 // Nobody to use it on yet: it stays, and the other item comes to the front.
 function keep(c,now){
   c.trail=false;c.ready=now+350;say('keep',c.car.id,c.item);dirty=true
   if(c.spare&&c.uses===(ITEMS[c.item].uses??1)){
     const {item,ready}=c
     c.item=c.spare;c.uses=ITEMS[c.item].uses??1;c.ready=max(c.ready,c.spareReady);c.spare=item;c.spareReady=ready;c.since=now
   }
 }
 // Whether there is anybody, or anything, that this item would do something to.
 function lonely(c,kind,way,now){
   const target=nextUp(c),others=[...cars.values()].filter(o=>o!==c&&active(o)),gap=o=>wrapped(o.at-c.at),beside=(p,d)=>hypot(p.x-c.p.x,p.z-c.p.z)<d
   if(kind==='magnet')return !inRange(c,target)
   if(kind==='zapper'||kind==='vacuum')return !target
   // A mouse gives up after twelve seconds: can it get there by then?
   if(kind==='mouse'){const v=target?hypot(target.vx,target.vz):0;return !target||(target.far-c.far)*L/track.gates.length>10*(max(v*SHOT.chase,pace*SHOT.mouse)-v)}
   if(kind==='horn')return !others.some(o=>beside(o.p,8))&&!drops.some(d=>beside(d,8))&&!movers.some(m=>!m.prey&&beside(m,13))
   if(kind==='band')return !others.some(o=>abs(gap(o))<pace*2.2)
   // A trap needs somebody behind, or somebody to throw it at.
   if(traps[kind])return !others.some(o=>way>0?gap(o)>0&&gap(o)<pace*4:o.rank>c.rank)
   return false
 }
 const busy=(c,now)=>knocks.some(k=>has(c,k,now))||has(c,'rocket',now)
 // Holds an item behind the car until it is used.
 function hold(car,now){
   const c=cars.get(car)
   if(!c?.item||c.trail||now<c.ready||!ITEMS[c.item].trail||!active(c)||busy(c,now))return false
   c.trail=dirty=true;return true
 }
 // `way` is 1 to send it ahead and -1 to send it back. 0 is what is usual.
 function use(car,now,way=0){
   const c=cars.get(car)
   if(!c?.item||now<c.ready||!active(c)||busy(c,now))return false
   const kind=c.item,target=nextUp(c)
   c.now=now
   const none=lonely(c,kind,way,now)
   if(none&&!last(c)&&(!target||kind==='magnet')&&NEEDY.includes(kind)){keep(c,now);return false}
   if(none&&last(c)){
     c.trail=false;c.ready=now+280;spend(c,now)
     give(c,'nitro',now,max(alone(kind,c.gap,pace),((c.fx.nitro??0)-now)/1000))
     say('alone',car.id,kind);return true
   }
   // Nobody ahead to shoot at: the ones behind, then.
   if(kind==='band'&&!way&&![...cars.values()].some(o=>o!==c&&active(o)&&wrapped(o.at-c.at)>0&&wrapped(o.at-c.at)<pace*2.2))way=-1
   const forward={x:-sin(c.yaw),z:-cos(c.yaw)},speed=hypot(c.vx,c.vz)
   c.trail=false;c.ready=now+280;spend(c,now);dirty=true
   say('use',car.id,kind)
   if(['lipo','nitro','wrap','monster','rocket'].includes(kind)){give(c,kind,now);if(kind==='rocket')c.flown=now}
   else if(kind==='zapper'){
     const list=ahead(c),n=max(1,cars.size-1)
     nextRare=now+22000
     for(const o of list){
       if(now<o.safe-900||mighty(o,now)||safeZone(course,o.at))continue
       if(has(o,'wrap',now)){delete o.fx.wrap;say('block',o.car.id,kind,car.id);continue}
       lose(o);give(o,'tiny',now,LAST.tiny*(1-.45*o.rank/n));say('hit',o.car.id,kind,car.id,0)
     }
   }
   else if(kind==='horn'){
     for(let i=movers.length-1;i>=0;i--)if(!movers[i].prey&&hypot(movers[i].x-c.p.x,movers[i].z-c.p.z)<13){say('blast',movers[i].id);movers.splice(i,1)}
     for(let i=drops.length-1;i>=0;i--)if(hypot(drops[i].x-c.p.x,drops[i].z-c.p.z)<8)drops.splice(i,1)
     for(const o of cars.values())if(o!==c&&active(o)&&abs(o.p.y-c.p.y)<2&&hypot(o.p.x-c.p.x,o.p.z-c.p.z)<8)strike(o,'spin','horn',car,now)
   }
   else if(kind==='magnet'){c.to=target;give(c,'pull',now)}
   else if(traps[kind])drop(c,kind,way>0)
   else if(kind==='band'){
     const w=way<0?-1:1
     movers.push({id:++serial,kind,by:car,x:c.p.x+forward.x*1.9*w,z:c.p.z+forward.z*1.9*w,y:flat?null:c.p.y,level:c.p.y,dx:forward.x*w,dz:forward.z*w,
       speed:w<0?pace*SHOT.back:max(pace*.9,speed)+pace*SHOT.band,until:now+3200,own:now+500,bounces:0,tracker:new Tracker(track)})
   }else{
     movers.push({id:++serial,kind,by:car,at:c.at+2.2,side:sideOf(c),speed:max(speed,pace*.7)+pace*.5,to:kind==='mouse'?target:null,until:now+(kind==='mouse'?12000:35000),x:c.p.x,z:c.p.z,y:null,a:c.yaw})
     if(kind==='vacuum')nextRare=now+25000
   }
   return true
 }
 function look(list,now){
   for(const [car,c] of cars)if(!list.includes(car)){cars.delete(car);dirty=true}
   for(const car of list){
     const c=known(car),s=car.state
     c.now=now
     const seen=car.look??null
     if(String(seen)!==String(c.look)){c.look=seen;dirty=true}
     if(!s){c.p=c.last=null;continue}
     c.body=bodyOf(s[17]);c.last=c.p;c.p={x:s[1],y:s[7],z:s[2]};c.yaw=s[3];c.vx=s[5];c.vz=s[6]
     // Put back on the road: a moment to get going, and no line drawn to it.
     if(c.epoch!==null&&c.epoch!==s[52]){c.last=null;c.safe=max(c.safe,now+2500);dirty=true;for(const k of [...knocks,'flat'])if(c.fx[k]){delete c.fx[k];dirty=true}}
     c.epoch=s[52];c.last??=c.p
     c.at=c.tracker.find(c.p).distance;c.far=progress(track,car.passed,c.p)
     if(car.done&&(c.item||Object.keys(c.fx).length)){lose(c);c.fx={};dirty=true}
     for(const k in c.fx)if(c.fx[k]<=now){delete c.fx[k];dirty=true}
   }
   const order=[...cars.values()].filter(active).sort((a,b)=>b.far-a.far)
   order.forEach((c,i)=>{
     c.rank=i;c.gap=(order[0].far-c.far)*L/track.gates.length
     // The rocket lets go once there is nobody left to pass.
     if(!i&&has(c,'rocket',now)&&now-c.flown>1300&&!safeZone(course,c.at)){delete c.fx.rocket;c.safe=now+1500;dirty=true}
   })
   return order
 }
 function collect(order,now){
   for(const c of order){
     for(let i=0;i<spots.length;i++){
       const b=spots[i]
       if(taken[i]>now||b.y!==null&&abs(b.y+.5-c.p.y)>1.6||near(c.last,c.p,b)>REACH)continue
       taken[i]=now+RETURN;dirty=true
       say('box',c.car.id,i)
       if(c.item&&c.spare||has(c,'rocket',now))continue
       // Places count, and so does the distance to the leader: last by a yard
       // needs less help than last by half a lap.
       const share=order.length>1?min(1,.5*c.rank/(order.length-1)+c.gap/(pace*11)):.5
       const kind=draw(share,{leading:!c.rank,random,not:c.item,far:c.gap>pace*2.2,rare:now>nextRare&&now-began>20000&&order.length>2&&!movers.some(m=>m.kind==='vacuum')})
       if(c.item){c.spare=kind;c.spareReady=now+OPEN}
       else{c.item=kind;c.uses=ITEMS[kind].uses??1;c.ready=now+OPEN;c.since=now;c.plan=c.ready+[2500,1200,350][level]*(.4+random())}
     }
     for(let i=0;i<wheels.length;i++){
       const w=wheels[i]
       if(gathered[i]>now||abs(w.x-c.p.x)>4||w.y!==null&&abs(w.y+.5-c.p.y)>1.6||near(c.last,c.p,w)>COG_REACH)continue
       gathered[i]=now+COGS_BACK;dirty=true
       c.cogs=min(COGS,c.cogs+1);say('cog',c.car.id,i)
     }
   }
   for(const list of [taken,gathered])for(let i=0;i<list.length;i++)if(list[i]&&list[i]<=now){list[i]=0;dirty=true}
 }
 // A car touched it. Returns true when it is used up.
 function spring(d,c,now){
   if(!strike(c,traps[d.kind].effect,d.kind,d.by,now))return false
   dirty=true;return --d.hits<=0||mighty(c,now)
 }
 function trapped(order,now){
   for(let i=drops.length-1;i>=0;i--){
     const d=drops[i]
     let gone=now-d.born>DROP_LIFE
     if(now>=d.born)for(const c of order){
       if(gone)break
       if(sees(c,now))continue
       // Whoever leaps or does a stunt is above it.
       if(c.look?.[2])continue
       if(d.level!==null&&abs(c.p.y-d.level)>1.7||c.car===d.by&&now-d.born<900||space(c,d)>REACHES[d.kind])continue
       gone=spring(d,c,now)
     }
     if(gone){drops.splice(i,1);dirty=true}
   }
   // What somebody holds behind them is as good as a trap.
   for(const c of order)if(c.trail){
     const at={x:c.p.x+2.3*sin(c.yaw),z:c.p.z+2.3*cos(c.yaw)}
     for(const o of order)if(o!==c&&c.trail&&!sees(o,now)&&abs(o.p.y-c.p.y)<1.5&&gapOf(o.p,o.p,o.yaw,o.body,at)<TRAIL)towed(c,o,now)
   }
 }
 function towed(c,o,now){
   const kind=c.item
   if(strike(o,traps[kind]?.effect??'bump',kind,c.car,now)){spend(c,now);dirty=true}
 }
 // What crosses the road by itself.
 function crossed(order,now){
   for(const h of roaming){
     const at=hazardAt(h,(now-began)/1000,spot)
     if(at.here)for(const c of order)if(!sees(c,now)&&abs(c.p.x-at.x)<9+h.long&&abs(c.p.z-at.z)<9+h.long&&abs(c.p.y-at.y-.5-at.up)<h.high&&space(c,nearest(h,at,c.p.x,c.p.z))<wildReach(h))strike(c,h.effect,h.kind,null,now)
   }
 }
 // Something held behind the car takes a hit that comes from there.
 function guarded(c,m,now){
   if(!c.trail)return false
   const x=(m.was??m).x-c.p.x,z=(m.was??m).z-c.p.z
   if(x*sin(c.yaw)+z*cos(c.yaw)<0)return false
   say('guard',c.car.id,m.kind,m.by?.id??0);spend(c,now);dirty=true;return true
 }
 // Something on the road in the way of a mouse or a rubber band.
 function snag(m,now){
   const i=drops.findIndex(d=>now-d.born>300&&near(m.was,m,d)<1&&(flat||abs(m.level-d.level)<1.7))
   if(i<0)return false
   drops.splice(i,1);dirty=true;say('snag',m.id);return true
 }
 // It reached a car. Returns false when that is the end of it.
 function meet(m,c,order,now){
   if(m.kind!=='vacuum'&&guarded(c,m,now))return false
   if(!strike(c,{vacuum:'held',mouse:'spin',band:'bump'}[m.kind],m.kind,m.by,now))return true
   if(m.kind!=='vacuum'||!has(c,'held',now))return false
   m.prey=c;c.safe=now+4000
   // Anybody beside the leader is blown aside.
   for(const o of order)if(o!==c&&hypot(o.p.x-c.p.x,o.p.z-c.p.z)<4.5)strike(o,'spin','vacuum',m.by,now)
   return true
 }
 // The browser of `car` saw it being touched, by a trap, by something that moves, by what
 // crosses the road or by what another car holds behind it.
 function touch(car,what,id,now){
   const c=cars.get(car)
   if(!c||!active(c)||now<c.safe)return false
   const speed=hypot(c.vx,c.vz),far=(o,v=0)=>hypot(o.x-c.p.x,o.z-c.p.z)>slack(speed,v)
   if(what==='drop'){
     const i=drops.findIndex(d=>d.id===id),d=drops[i]
     if(!d||now<d.born-150||c.car===d.by&&now-d.born<700||far(d))return false
     if(spring(d,c,now))drops.splice(i,1)
   }else if(what==='mover'){
     const i=movers.findIndex(m=>m.id===id),m=movers[i]
     if(!m||m.prey||m.by===car&&(m.kind!=='band'||now<m.own-150)||far(m,m.speed)||m.kind==='vacuum'&&m.hunts!==car.id)return false
     if(!meet(m,c,[...cars.values()].filter(active),now)){say('gone',m.id);movers.splice(i,1)}
   }else if(what==='wild'){
     const h=roaming.find(h=>h.id===id)
     if(!h||began===null||far(nearest(h,hazardAt(h,(now-began)/1000,spot),c.p.x,c.p.z),h.pace??10))return false
     strike(c,h.effect,h.kind,null,now)
   }else if(what==='trail'){
     const o=[...cars.values()].find(o=>o.car.id===id)
     if(!o||o===c||!active(o)||!o.trail||far(o.p))return false
     towed(o,c,now)
   }else return false
   dirty=true;return true
 }
 function roll(m,order,now,dt){
   if(now>m.until)return false
   m.was={x:m.x,z:m.z}
   if(m.kind==='band'){
     m.x+=m.dx*m.speed*dt;m.z+=m.dz*m.speed*dt
     const p=m.tracker.find({x:m.x,z:m.z,y:m.level}),half=(p.right?min(p.left,p.right):roadHalf(track,p)+.5),off=-(m.x-p.x)*p.dz+(m.z-p.z)*p.dx,out=-m.dx*p.dz+m.dz*p.dx
     if(p.y!==undefined)m.level=p.y+.5
     if(!flat)m.y=p.y+.45
     if(abs(off)>half&&off*out>0){
       // Off the edge of the road and back.
       m.dx+=2*out*p.dz;m.dz-=2*out*p.dx
       m.x+=p.dz*(off-Math.sign(off)*half);m.z-=p.dx*(off-Math.sign(off)*half)
       say('bounce',m.id)
       if(++m.bounces>9)return false
     }
     // Nor through what stands in the road: back the way it came.
     const along=m.dx*p.dx+m.dz*p.dz
     if(track.layout?.islands.some(([from,to,wide])=>abs(off)<wide+.4&&(along>0?p.distance>=from-.4&&p.distance<from+4:p.distance<=to+.4&&p.distance>to-4))){
       m.dx-=2*along*p.dx;m.dz-=2*along*p.dz
       say('bounce',m.id)
       if(++m.bounces>9)return false
     }
     m.a=atan2(-m.dx,-m.dz)
     for(const c of order)if(!sees(c,now)&&(c.car!==m.by||now>m.own)&&abs(c.p.y-(flat?c.p.y:m.level))<1.7&&space(c,m.was,m)<REACHES.band&&!meet(m,c,order,now))return false
     return !snag(m,now)
   }
   if(m.prey){
     // The vacuum has somebody: stay with them until it spits them out.
     const {p,yaw}=m.prey
     if(p){m.x=p.x;m.z=p.z;m.y=flat?null:p.y-.4;m.a=yaw}
     if(has(m.prey,'held',now))return true
     if(active(m.prey)){give(m.prey,'toss',now);m.prey.safe=now+LAST.toss*1000+1900;say('spit',m.prey.car.id)}
     return false
   }
   const target=m.kind==='vacuum'?order[0]:active(m.to)&&cars.has(m.to.car)?m.to:null
   if(m.kind==='vacuum'&&!target)return false
   // Whoever it is after gets a warning.
   m.hunts=target?.car.id??0
   // Just past somebody: let them catch up. Anyone else is ahead, however far.
   let gap=target?((target.at-m.at)%L+L)%L:Infinity
   if(gap>L-pace*1.6&&target)gap-=L
   const wanted=gap<0?pace*.25:max(target?hypot(target.vx,target.vz)*SHOT.chase:0,pace*SHOT[m.kind])
   m.speed+=clamp(wanted-m.speed,-pace*5*dt,pace*5*dt)
   m.at=(m.at+m.speed*dt)%L
   const goal=target&&gap<pace*.7&&!track.layout?.islands.some(([from,to])=>m.at>from-30&&m.at<to)?sideOf(target):aside(track,m.at,0,1)
   m.side+=clamp(goal-m.side,-14*dt,14*dt)
   const {x,z,y,a}=roadSpot(track,m.at,m.side)
   Object.assign(m,{x,z,y:flat?null:deck({x,z,y}),level:y-.5,a})
   for(const c of order){
     if(c.car===m.by||m.kind==='vacuum'&&c!==target||!flat&&abs(c.p.y-m.level)>1.9)continue
     if(sees(c,now)||space(c,m.was,m)>REACHES[m.kind])continue
     if(!meet(m,c,order,now))return false
     if(m.prey)return true
   }
   return m.kind==='vacuum'||!snag(m,now)
 }
 function contact(order,now){
   for(const c of order){
     if(has(c,'pull',now)){
       const o=c.to
       if(!active(o)||wrapped(o.at-c.at)<-1){delete c.fx.pull;dirty=true}
       else if(hypot(o.p.x-c.p.x,o.p.z-c.p.z)<4.4){
         delete c.fx.pull;dirty=true
         if(has(o,'wrap',now)){delete o.fx.wrap;say('block',o.car.id,'magnet',c.car.id)}
         else{
           const n=min(3,o.cogs,COGS-c.cogs)
           o.cogs-=n;c.cogs+=n
           if(o.item&&now>=o.ready&&!(c.item&&c.spare)){
             const kind=o.item
             if(c.item){c.spare=kind;c.spareReady=now+400}
             else Object.assign(c,{item:kind,uses:o.uses,ready:now+500,since:now,plan:now+1500})
             o.uses=0;spend(o,now);say('steal',c.car.id,kind,o.car.id)
           }else if(n)say('steal',c.car.id,'cogs',o.car.id)
         }
       }
     }
     const big=has(c,'monster',now),fast=has(c,'rocket',now),small=has(c,'tiny',now)
     for(const o of order){
       if(o===c||mighty(o,now)||abs(o.p.y-c.p.y)>1.8)continue
       const d=hypot(o.p.x-c.p.x,o.p.z-c.p.z)
       if(big&&d<4&&gapOf(o.last,o.p,o.yaw,o.body,c.last,c.p)<1.6)strike(o,'flat','monster',c.car,now)
       else if(fast&&d<4&&gapOf(o.last,o.p,o.yaw,o.body,c.last,c.p)<1.4)strike(o,'spin','rocket',c.car,now)
       else if(!small&&d<1.9&&has(o,'tiny',now)&&!has(o,'flat',now)&&!busy(c,now)&&hypot(c.vx,c.vz)>pace*.35)strike(o,'flat','squash',c.car,now)
     }
   }
 }
 // ---- Computer drivers. Easy ones just press the button after a while.
 const bend=(at,far)=>{const n=track.path.length,i=Math.floor(at/L*n),p=track.path[i%n],q=track.path[(i+Math.round(far/L*n))%n];return abs(p.dx*q.dz-p.dz*q.dx)}
 function wise(c,order,now){
   const kind=c.item,behind=order.filter(o=>o.rank>c.rank).map(o=>wrapped(c.at-o.at)).filter(d=>d>0)
   const before=order.filter(o=>o.rank<c.rank).map(o=>[wrapped(o.at-c.at),o]).filter(([d])=>d>0)
   const chaser=behind.length?min(...behind):Infinity
   if(kind==='lipo'||kind==='nitro'||last(c)&&lonely(c,kind,0,now))return bend(c.at,pace*1.1)<.35&&!safeZone(course,c.at+8)
   if(kind==='mouse')return inRange(c,nextUp(c))||before.some(([d])=>d<pace*5)
   if(kind==='band')return before.some(([d,o])=>{
     if(d>pace*1.1)return false
     const x=o.p.x-c.p.x,z=o.p.z-c.p.z,n=hypot(x,z)||1
     return (-sin(c.yaw)*x-cos(c.yaw)*z)/n>.96
   })
   if(kind==='zapper')return before.length>=min(2,c.rank)
   if(kind==='magnet')return inRange(c,nextUp(c))&&(level<2||!!nextUp(c).item||wrapped(nextUp(c).at-c.at)>pace*.6)
   if(traps[kind])return chaser>2&&chaser<pace*(level>1?.8:1.6)
   if(kind==='wrap')return level<2||chaser<pace*2||movers.some(m=>m.kind==='vacuum'?!c.rank:m.to===c||m.kind==='band')
   if(kind==='monster')return before.some(([d])=>d<pace*1.6)||chaser<pace*.5
   if(kind==='rocket')return !safeZone(course,c.at)
   if(kind==='horn')return order.filter(o=>o!==c&&hypot(o.p.x-c.p.x,o.p.z-c.p.z)<7).length>(c.rank?0:1)||movers.some(m=>m.hunts===c.car.id&&hypot(m.x-c.p.x,m.z-c.p.z)<11)
   return true
 }
 function think(order,now){
   for(const c of order){
     if(!c.car.bot||!c.item||now<c.plan||now<c.ready)continue
     // Good drivers keep something behind them. Half of the others do too.
     if(level>1||level&&c.car.id%2)hold(c.car,now)
     // Nobody holds on to one for ever.
     const patience=[0,7000,11000][level]
     if(level&&now-c.since<patience&&!wise(c,order,now))continue
     if(use(c.car,now,traps[c.item]&&c.rank&&level&&random()<.35?1:0))c.plan=now+[1800,1200,900][level]*(.5+random())
     else c.plan=now+700
   }
 }
 return {use,hold,touch,
   // `list`: the cars in the race. Call it about thirty times a second.
   step(list,now,dt){
     if(began===null){began=now;dirty=true}
     const order=look(list,now)
     collect(order,now);trapped(order,now);crossed(order,now)
     for(let i=movers.length-1;i>=0;i--){const m=movers[i];if(!roll(m,order,now,dt)){say('gone',m.id);const at=movers.indexOf(m);if(at>=0)movers.splice(at,1)}}
     contact(order,now);think(order,now)
   },
   cars,drops,movers,taken,gathered,
   // Milliseconds since the start, for whatever roams the road. Null if nothing does.
   roam:now=>roaming.length&&began!==null?Math.round(now-began):null,
   // What the browsers need. Null when nothing changed.
   report(now,all=false){
     const full=dirty||all,out={},gone=list=>list.flatMap((t,i)=>t?[i]:[])
     if(full){
       out.gone=gone(taken);out.cogs=gone(gathered)
       if(roaming.length)out.roam=[Math.round(now-(began??now)),+(began!==null)]
       out.drops=drops.map(d=>[d.id,d.kind,d.x,d.y,d.z,d.a,d.from,d.by.id].map(short))
       out.cars=Object.fromEntries([...cars.values()].filter(c=>c.item||c.cogs||c.look?.some(Boolean)||c.safe>now||Object.keys(c.fx).length).map(c=>[c.car.id,{
         ...c.item&&{item:c.item,uses:c.uses,wait:max(0,Math.round(c.ready-now))},
         ...c.spare&&{spare:c.spare,open:max(0,Math.round(c.spareReady-now))},
         ...c.trail&&{trail:true},...c.cogs&&{cogs:c.cogs},...c.look?.some(Boolean)&&{look:c.look},
         ...c.fx.pull&&{to:c.to.car.id},...c.safe>now&&c.safe<Infinity&&{rest:Math.round(c.safe-now)},
         fx:Object.fromEntries(Object.entries(c.fx).map(([k,t])=>[k,Math.max(1,Math.round(t-now))]))}]))
     }
     // `at` tells the browsers how old the news is.
     if(full||moving||movers.length)out.at=now%CLOCK,out.movers=movers.map(m=>[m.id,m.kind,m.x,m.y,m.z,m.a??0,m.prey?m.prey.car.id:-(m.hunts??0),m.by.id].map(short))
     if(news.length&&!all)out.news=news.splice(0)
     if(!all){moving=movers.length>0;dirty=false}
     return Object.keys(out).length?out:null
   }}
}
const short=v=>typeof v==='number'?Math.round(v*1000)/1000:v
