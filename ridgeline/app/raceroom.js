// Race control for one room, on the server. Drivers report their own gate
// crossings; this decides phases, places and points. `move` puts the room on
// another course.
import {cups,tracks,finishOf,progress,order,standings,POINTS} from './race.js'
export const TIMES={load:25000,count:4500,closing:45000,flag:3000,results:14000,final:60000,limit:720000}
const text=v=>typeof v==='string'&&/^[\w-]{8,64}$/.test(v)?v:null
export function createRace(room,{move,now=Date.now}){
 let phase='lobby',cup=0,round=0,since=now(),until=Infinity,closing=null,dirty=true,serial=0
 const entries=new Map()
 const race=()=>cups[cup].races[round],elapsed=()=>now()-since
 const all=()=>[...entries.values()],here=()=>all().filter(e=>e.socket),field=()=>all().filter(e=>e.racing)
 const host=()=>room.drivers.values().next().value
 function enter(next,ms=Infinity){phase=next;since=now();until=since+ms;dirty=true}
 function join(s,seat){
   let key=text(seat)??'seat-'+s.id,entry=entries.get(key)
   // Two tabs can carry the same seat. A dropped connection hands it over.
   if(entry?.socket&&now()-(entry.socket.lastUpdate??0)<3000){key='seat-'+s.id;entry=null}
   if(!entry)entries.set(key,entry={slot:serial++,car:cups[cup].cars[0],ready:false,racing:false,loaded:false,gates:0,at:0,time:null,points:0,gain:0,place:null,places:[]})
   entry.socket=s;entry.name=s.name;s.entry=entry
   dirty=true
 }
 function leave(s){
   const {entry}=s
   if(entry?.socket===s){entry.socket=null;entry.ready=false}
   if(phase==='lobby')tidy()
   dirty=true
 }
 function tidy(){for(const [key,e] of entries)if(!e.socket)entries.delete(key)}
 function lobby(){
   tidy()
   for(const e of entries.values())Object.assign(e,{ready:false,racing:false,points:0,gain:0,place:null,places:[],gates:0,time:null})
   round=0
   enter('lobby')
   if(room.course!==race().course)move(race().course)
 }
 function load(next){
   round=next;closing=null
   // Leaders start at the back.
   const grid=round?standings(all()).reverse():all()
   let slot=0
   for(const e of grid)Object.assign(e,{racing:!!e.socket,ready:false,loaded:false,gates:0,at:0,time:null,gain:0,place:null,slot:e.socket?slot++:e.slot})
   enter('load',TIMES.load)
   move(race().course)
 }
 function finish(){
   const track=tracks[race().course],list=field()
   for(const e of list){
     const p=e.socket?.state
     e.far=e.socket?p?progress(track,e.gates,{x:p[1],z:p[2]}):e.gates:-1
   }
   order(list).forEach((e,i)=>{
     e.place=i+1
     // Nothing for a car that never left the grid or a driver who left.
     e.gain=e.time!==null||e.socket&&e.gates?POINTS[i]??0:0
     e.points+=e.gain;e.places.push(e.place)
   })
   for(const e of all())e.ready=false
   if(round+1<cups[cup].races.length)enter('results',TIMES.results)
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
       for(const x of all()){x.ready=false;if(!cups[cup].cars.includes(x.car))x.car=cups[cup].cars[0]}
       dirty=true
     }
     if(cups[cup].cars.includes(packet.car)){e.car=packet.car;dirty=true}
     if(typeof packet.ready==='boolean'){e.ready=packet.ready;dirty=true}
     if(here().every(x=>x.ready)||packet.start===true&&s===host())load(0)
     return
   }
   if(packet.loaded===true&&phase==='load'){e.loaded=true;dirty=true}
   if(phase==='race'&&e.racing&&e.time===null&&packet.gate===e.gates+1&&Number.isFinite(packet.at)){
     // The car's own clock, within what a slow connection can explain.
     const at=Math.max(e.at,Math.min(elapsed()+300,Math.max(elapsed()-2500,packet.at)))
     e.gates++;e.at=at;dirty=true
     if(e.gates===finishOf(race())){
       e.time=Math.round(at)/1000
       closing??=now()+TIMES.closing
     }
   }
   if((phase==='results'||phase==='final')&&packet.ready===true){
     e.ready=true;dirty=true
     if(here().every(x=>x.ready))next()
   }
 }
 function tick(){
   const racing=field().filter(e=>e.socket)
   if(phase==='load'&&(racing.every(e=>e.loaded)||now()>=until))enter('count',TIMES.count)
   else if(phase==='count'&&now()>=until){const go=until;enter('race',TIMES.limit);since=go}
   else if(phase==='race'){
     // A moment to enjoy the flag once the last car is in.
     if(racing.every(e=>e.time!==null))closing=Math.min(closing??Infinity,now()+(racing.length?TIMES.flag:0))
     if(now()>=Math.min(until,closing??Infinity))finish()
   }else if(now()>=until)next()
   if(!dirty)return null
   dirty=false
   return snapshot()
 }
 function snapshot(){
   const clock=phase==='count'?now()-until:phase==='race'?elapsed():Number.isFinite(until)?until-now():null
   return {phase,cup,round,clock:clock===null?null:Math.round(clock),closing:closing!==null&&phase==='race'?Math.max(0,Math.round(closing-now())):null,
     drivers:all().map(e=>({id:e.socket?.id??0,name:e.name,car:e.car,ready:e.ready,racing:e.racing,loaded:e.loaded,gates:e.gates,time:e.time,place:e.place,gain:e.gain,points:e.points,places:e.places,slot:e.slot}))}
 }
 return {join,leave,message,tick,snapshot,
   renamed(s){if(s.entry){s.entry.name=s.name;dirty=true}},
   // Only cars in the race, or waiting in the lobby, are on the course.
   drives:s=>phase==='lobby'||!!s.entry?.racing,
   get phase(){return phase}}
}
