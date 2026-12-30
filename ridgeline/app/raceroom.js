// Race control for one room, on the server. Drivers report their own gate
// crossings; this decides phases, places and points. `move` puts the room on
// another course, `crew` runs the computer drivers and `hire` gives each an id.
import {recruit} from './crew.js'
import {validSetup,cups,levels,trackOf,finishOf,progress,order,standings,POINTS} from './race.js'
import {createItems} from './items.js'
import {createSkyItems} from './skyitems.js'
import {vehicles} from './models.js'
export const TIMES={load:25000,share:12000,count:4500,closing:45000,flag:3000,results:14000,final:60000,limit:720000,back:15000,pause:5000,pick:45000}
const SEATS=8
const text=v=>typeof v==='string'&&/^[\w-]{8,64}$/.test(v)?v:null
export function createRace(room,{move,now=Date.now,crew:createCrew,hire,may=()=>true,shown=()=>true}){
 let phase='lobby',cup=0,round=0,since=now(),until=Infinity,closing=null,freed=null,dirty=true,serial=0
 // How many computer drivers to add, as far as there is room, and how good.
 let extra=SEATS-1,level=1,crewed=false
 // Mystery boxes: whether the host wants them, and this race's.
 let boxes=true,items=null,itemsAt=0
 const entries=new Map()
 // The first vehicle of the cup that this driver may use.
 const firstCar=s=>cups[cup].cars.find(car=>s&&may(s,car))??cups[cup].cars.find(shown)
 const race=()=>cups[cup].races[round],elapsed=()=>now()-since
 const all=()=>[...entries.values()],here=()=>all().filter(e=>e.socket&&!e.bot),bots=()=>all().filter(e=>e.bot),field=()=>all().filter(e=>e.racing)
 // The host is whoever has been here longest. A lost connection does not cost the
 // role, whoever returns first; leaving does.
 const arrivals=new Map()
 const host=()=>here().reduce((a,e)=>a&&arrivals.get(a.key)<=arrivals.get(e.key)?a:e,null)?.socket
 const crew=createCrew?.({
   ready(ids){
     // A slow server takes fewer.
     for(const [key,e] of entries)if(e.bot&&!ids.includes(e.socket.id))entries.delete(key)
     for(const e of bots())e.loaded=true
     dirty=true
   },
   rows(rows,looks={}){for(const row of rows){const e=bots().find(e=>e.socket.id===row[0]);if(e){e.socket.state=row;e.look=looks[row[0]]??null}}},
   gates(list){
     if(phase!=='race')return
     for(const [id,gate,at] of list){const e=bots().find(e=>e.socket.id===id);if(e?.gates===gate-1&&e.time===null)pass(e,at)}
   },
   fail:dismiss
 })
 function dismiss(){
   for(const [key,e] of entries)if(e.bot){entries.delete(key);dirty=true}
   crewed=false
 }
 function enter(next,ms=Infinity){phase=next;since=now();until=since+ms;dirty=true}
 // `page` is the same for as long as a browser keeps the game open, so a new
 // connection from it replaces the old one at once.
 function join(s,seat,page=null){
   let key=text(seat)??'seat-'+s.id,entry=entries.get(key)
   // Two tabs can carry the same seat. A dropped connection hands it over.
   if(entry?.socket&&!(page&&entry.page===page)&&now()-(entry.socket.lastUpdate??0)<3000){key='seat-'+s.id;entry=null}
   if(!entry)entries.set(key,entry={slot:serial++,car:firstCar(s),ready:false,racing:false,loaded:false,gates:0,at:0,time:null,points:0,gain:0,place:null,places:[]})
   if(!arrivals.has(key))arrivals.set(key,s.id)
   entry.key=key;entry.page=page;entry.asked=now()
   entry.socket=s;entry.gone=null;entry.name=s.name;s.entry=entry
   if(entries.size===1&&extra)crew?.warm(race().course,race().air)
   dirty=true
 }
 // `left` when the driver chose to go, and will not be waited for.
 function leave(s,left=false){
   const {entry}=s
   if(entry?.socket===s){entry.socket=null;entry.ready=false;entry.gone=left?null:now();if(left)arrivals.delete(entry.key)}
   if(phase==='lobby')tidy()
   // The rest may have been waiting for this driver only. A lost connection gets a moment to return.
   freed=now()+(left?0:TIMES.pause)
   dirty=true
 }
 function tidy(){for(const [key,e] of entries)if(!e.socket)entries.delete(key)}
 function lobby(){
   dismiss();crew?.stop();tidy();items=null
   for(const e of entries.values())Object.assign(e,{setup:null,asked:now(),ready:false,racing:false,took:null,points:0,gain:0,place:null,places:[],gates:0,time:null})
   round=0
   enter('lobby')
   if(room.course!==race().course)move(race().course)
 }
 function load(next){
   round=next;closing=null
   if(!next&&crew)staff()
   else if(next)relieve()
   // A player who joined during the cup takes the place of the last one.
   const spare=standings(bots())
   while(spare.length&&here().length+spare.length>SEATS)for(const [key,e] of entries)if(e===spare.at(-1)){entries.delete(key);spare.pop();break}
   // Leaders start at the back.
   const grid=round?standings(all()).reverse():all()
   let slot=0
   for(const e of grid)Object.assign(e,{look:null,took:null,racing:!!e.socket,ready:false,loaded:false,gates:0,at:0,time:null,gain:0,place:null,slot:e.socket?slot++:e.slot})
   for(const e of bots())e.socket.state=null
   enter('load',TIMES.load)
   move(race().course)
   items=cups[cup].air?createSkyItems({course:race().course,level,open:boxes}):createItems({course:race().course,pace:Math.max(...cups[cup].cars.map(car=>vehicles[car].road?18:13)),level,open:boxes})
   crewed=spare.length>0
   if(crewed)crew.load({...race(),level,bots:bots().map(e=>({id:e.socket.id,car:e.car,settings:e.settings,skill:e.skill,slot:e.slot}))})
   else crew?.stop()
 }
 // Three or four players on one computer load the course all at once, so each
 // beyond the second gives them more time, as long as one of them is not there yet.
 function patience(){
   const drivers=here(),sharing=e=>drivers.filter(x=>x.socket.party&&x.socket.party===e.socket.party).length
   return Math.max(0,...drivers.filter(e=>e.racing&&!e.loaded).map(e=>sharing(e)-2))*TIMES.share
 }
 function staff(){
   const people=here()
   for(const bot of recruit(Math.min(extra,SEATS-people.length),cups[cup].cars.filter(shown),{names:people.map(e=>e.name),cars:people.map(e=>e.car)})){
     const id=hire()
     entries.set('bot-'+id,{...bot,bot:true,socket:{id,name:bot.name,state:null},points:0,places:[],slot:serial++})
   }
 }
 // Between races: a computer driver goes on for somebody who left the cup, in the
 // same car and with the same points, so the field stays full. It hands the seat
 // back when that player returns.
 function relieve(){
   for(const e of here())for(const [key,b] of entries)if(b.stead===e.key&&b!==e){
     if(!e.places.length)Object.assign(e,{points:b.points,places:b.places})
     entries.delete(key)
   }
   if(!crew||!extra)return
   for(const [key,e] of [...entries]){
     if(e.socket||!e.places.length||e.gone&&now()-e.gone<TIMES.back||here().length+bots().length>=SEATS||!shown(e.car))continue
     const [bot]=recruit(1,[e.car],{names:all().map(x=>x.name),cars:[]}),id=hire()
     entries.delete(key)
     entries.set('bot-'+id,{...bot,setup:e.setup??bot.setup,bot:true,socket:{id,name:bot.name,state:null},points:e.points,places:e.places,slot:e.slot,stead:key})
   }
 }
 // Someone who arrives during a race drives at once, in the place of the computer
 // driver who is last, as long as there is enough of the race left.
 function takeOver(e){
   if(e.racing||!['load','count','race'].includes(phase))return
   const total=finishOf(race()),early=phase!=='race'||elapsed()<8000
   const free=order(field().filter(b=>b.bot&&b.time===null&&b.gates<total*.7).map(b=>Object.assign(b,{far:b.gates}))),bot=free.find(b=>b.stead===e.key)??free.at(-1)
   if(!bot&&(!early||field().length>=SEATS))return
   const taken=field().filter(x=>x!==bot).map(x=>x.slot)
   e.slot=bot?.slot??[...Array(SEATS).keys()].find(i=>!taken.includes(i))
   Object.assign(e,{racing:true,loaded:true,gates:0,at:0,time:null,place:null,gain:0,took:null})
   if(bot){
     Object.assign(e,{gates:bot.gates,at:bot.at,took:bot.name})
     if(!e.places.length)Object.assign(e,{points:bot.points,places:bot.places})
     if(may(e.socket,bot.car)){e.car=bot.car;e.setup=bot.setup}
     for(const [key,b] of entries)if(b===bot)entries.delete(key)
     crew?.drop(bot.socket.id)
   }
   dirty=true
 }
 function pass(e,reported){
   // The car's own clock, within what a slow connection can explain.
   const at=Math.max(e.at,Math.min(elapsed()+300,Math.max(elapsed()-2500,reported)))
   e.gates++;e.at=at;dirty=true
   if(e.gates===finishOf(race())){
     e.time=Math.round(at)/1000
     // Computer drivers never put the players under time pressure.
     if(!e.bot)closing??=now()+TIMES.closing
   }
 }
 function finish(){
   const track=trackOf(race()),list=field()
   for(const e of list){
     const p=e.socket?.state
     e.far=e.socket?p?progress(track,e.gates,{x:p[1],z:p[2],y:p[7]}):e.gates:-1
   }
   // With every player home, work out when the rest would have been.
   if(list.every(e=>e.bot||e.time!==null))for(const e of list)
     if(e.time===null&&e.gates&&e.far>0)e.time=Math.round(elapsed()*Math.max(1,finishOf(race())/e.far))/1000
   order(list).forEach((e,i)=>{
     e.place=i+1
     // Nothing for a car that never left the grid or a driver who left.
     e.gain=e.time!==null||e.socket&&e.gates?POINTS[i]??0:0
     e.points+=e.gain;e.places.push(e.place)
   })
   for(const e of all())e.ready=false
   items=null
   if(round+1<cups[cup].races.length){
     enter('results',TIMES.results)
     if(crewed){const next=cups[cup].races[round+1];crew.warm(next.course,next.air)}
   }
   else enter('final',TIMES.final)
 }
 // After the results screen, or as soon as everyone has seen it.
 function next(){phase==='final'?lobby():load(round+1)}
 function message(s,packet){
   const e=s.entry
   if(!e||!packet||typeof packet!=='object')return
   if(phase==='lobby'){
     if(cups[packet.cup]&&s===host()&&packet.cup!==cup){
       cup=packet.cup
       for(const x of all()){x.ready=false;x.setup=null;x.asked=now();if(!cups[cup].cars.includes(x.car))x.car=firstCar(x.socket)}
       dirty=true
     }
     if(s===host()){
       if(Number.isInteger(packet.extra)&&packet.extra>=0&&packet.extra<SEATS){extra=packet.extra;dirty=true}
       if(Number.isInteger(packet.level)&&levels[packet.level]){level=packet.level;dirty=true}
       if(typeof packet.items==='boolean'){boxes=packet.items;dirty=true}
     }
     if(cups[cup].cars.includes(packet.car)&&may(s,packet.car)){e.car=packet.car;e.setup=null;e.asked=now();e.ready=false;dirty=true}
     if(validSetup(packet.setup)&&may(s,e.car)){e.setup=packet.setup.slice();e.ready=false;dirty=true}
     if(typeof packet.ready==='boolean'){e.ready=packet.ready&&!!e.setup;dirty=true}
     const set=here().every(x=>x.setup)
     if(set&&here().every(x=>x.ready))load(0)
     else if(packet.start===true&&s===host()&&e.setup&&here().every(x=>x.setup||x.slow)){
       // Whoever walked away before picking gets a factory car.
       for(const x of here())x.setup??=[0,0,0,0]
       load(0)
     }
     return
   }
   if(packet.drive===true)takeOver(e)
   if(packet.loaded===true&&phase==='load'){e.loaded=true;dirty=true}
   if(phase==='race'&&e.racing&&e.time===null&&packet.gate===e.gates+1&&Number.isFinite(packet.at)){
     pass(e,packet.at)
   }
   if(phase==='race'&&e.racing&&items){
     // Pressing the item button holds it behind the car, letting go uses it.
     if(packet.hold===true)items.hold(e,now())
     // Its browser watches for hits, for the next seconds. It says when something touched it.
     if(packet.sees===true)e.sees=now()+5000
     if(Array.isArray(packet.touch)&&Number.isInteger(packet.touch[1]))items.touch?.(e,packet.touch[0],packet.touch[1],now())
     if(packet.use===true)items.use(e,now(),Math.sign(packet.way)||0)
     // Sparks, boosts and tricks, for the others to see.
     if(Array.isArray(packet.look)&&packet.look.length===3&&packet.look.every(n=>Number.isInteger(n)&&n>=0&&n<6))e.look=packet.look
   }
   if((phase==='results'||phase==='final')&&packet.ready===true){
     e.ready=true;dirty=true
     if(here().every(x=>x.ready))next()
   }
 }
 let said=null
 function tick(){
   if(freed!==null&&now()>=freed){
     freed=null
     const left=here()
     if(left.length&&left.every(e=>e.ready)){
       // Someone who is alone in the lobby now starts when they like.
       if(phase==='lobby'){if(left.length>1&&left.every(e=>e.setup))load(0)}
       else if(phase==='results'||phase==='final')next()
     }
   }
   if(phase==='lobby')for(const e of here()){
     const slow=!e.setup&&now()-e.asked>TIMES.pick
     if(slow!==!!e.slow){e.slow=slow;dirty=true}
   }
   const racing=field().filter(e=>e.socket),people=racing.filter(e=>!e.bot)
   if(crewed&&phase==='race'){
     // Computer drivers watch the players for contact and to keep up with them.
     const cars=people.filter(e=>e.socket.state&&!e.socket.state[46])
     crew.hear(cars.map(e=>e.socket.state),Object.fromEntries(cars.filter(e=>e.time===null).map(e=>[e.socket.id,e.gates])))
   }
   if(phase==='load'&&!racing.every(e=>e.loaded)&&now()<until+patience()){/* Still waiting. */}
   else if(phase==='load'){
     // Nobody waits for a computer.
     if(!bots().every(e=>e.loaded)){dismiss();crew.stop()}
     enter('count',TIMES.count)
     if(crewed)crew.go(until)
   }
   else if(phase==='count'&&now()>=until){const go=until;enter('race',TIMES.limit);since=go}
   else if(phase==='count'){
     // Said again while it runs: a phone that was busy when it began would start late.
     const step=Math.floor((until-now())/600)
     if(step!==said){said=step;dirty=true}
   }
   else if(phase==='race'){
     // A moment to enjoy the flag once the last car is in.
     // Someone who lost the connection a moment ago may be back.
     const awaited=field().some(e=>e.time===null&&!e.socket&&e.gone&&now()-e.gone<TIMES.back)
     if(!awaited&&people.every(e=>e.time!==null))closing=Math.min(closing??Infinity,now()+(people.length?TIMES.flag:0))
     if(now()>=Math.min(until,closing??Infinity))finish()
   }else if(now()>=until)next()
   if(!dirty)return null
   dirty=false
   return snapshot()
 }
 function snapshot(){
   const clock=phase==='count'?now()-until:phase==='race'?elapsed():Number.isFinite(until)?until-now():null
   return {phase,cup,round,extra:crew?extra:0,level,items:boxes,clock:clock===null?null:Math.round(clock),closing:closing!==null&&phase==='race'?Math.max(0,Math.round(closing-now())):null,
     drivers:all().map(e=>({id:e.socket?.id??0,name:e.name,...e.bot&&{bot:true},...e.took&&{took:e.took},...e.slow&&phase==='lobby'&&{slow:true},car:e.car,setup:e.setup,ready:e.ready,racing:e.racing,loaded:e.loaded,gates:e.gates,time:e.time,place:e.place,gain:e.gain,points:e.points,places:e.places,slot:e.slot}))}
 }
 // The road as the items see it. An entry carries its gates as `gates`.
 function things(){
   if(!items)return null
   const t=now()
   if(phase==='race'){
     const list=field().filter(e=>e.socket)
     for(const e of list)Object.assign(e,{id:e.socket.id,state:e.socket.state,passed:e.gates,done:e.time!==null})
     items.step(list,t,Math.min(.2,(t-itemsAt)/1000))
   }
   itemsAt=t
   const news=items.report(t)
   // The computer drivers need to know what hit them and what is in the way.
   if(crewed&&news?.cars)crew.items(Object.fromEntries(bots().map(e=>[e.socket.id,news.cars[e.socket.id]?.fx??{}])),items.drops.map(d=>[d.id,d.kind,d.x,d.level??d.y,d.z]),
     [...items.cars].filter(([,c])=>c.fx.monster>t||c.fx.rocket>t).map(([e])=>e.id),Object.fromEntries(bots().map(e=>[e.socket.id,news.cars[e.socket.id]?.cogs??0])),items.roam?.(t)??null)
   return news
 }
 return {join,leave,message,tick,snapshot,things,
   // Whether this browser has a place in the cup.
   knows:seat=>entries.has(text(seat)),
   // Everything on the road, for someone who has just arrived.
   get host(){return host()},
   get allThings(){return items?.report(now(),true)??null},
   renamed(s){if(s.entry){s.entry.name=s.name;dirty=true}},
   // Only cars in the race, or waiting in the lobby, are on the course.
   drives:s=>phase==='lobby'||!!s.entry?.racing,
   // Computer drivers on the course, each with an id and a state like a player.
   get cars(){return bots().map(e=>e.socket)},
   close(){crew?.close()},
   get phase(){return phase}}
}
