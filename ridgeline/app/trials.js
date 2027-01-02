// Time trial rules: gates, lap clock, saved laps and ghost playback. No
// renderer or DOM imports, so the tests drive the same code as the browser.
import {cupPath,cupLength} from './tabletop.js'
import {tourPath,tourLength,tourStart} from './pizzeria.js'
import {loop as garageLoop,loopLength as garageLength,HALF as GARAGE} from './bay.js'
import {stages} from './stages.js'
import {rings,pass} from './rings.js'
import {LAP_FLAGS,bodyAt,overLine,checkpoint,wentPast} from './passing.js'
import {bigDipper} from './megaramp.js'
import {roomTrials} from './roomtrials.js'
const {abs,hypot,floor,round,max,min,sqrt}=Math
// Raise this when a handling change makes older laps unfair to chase. The Kitchen and the Proving Ground got
// faster cars (`fastTune`), so their circuits count one more.
const RULES=3,FASTER=4,SHAPED=5
// Ghosts store 15 poses a second. Laps over ten minutes keep only the time.
export const RATE=15,LIMIT=RATE*600
const FIELDS=12
// Seconds added for each fault in an offroad trial. The clock never stops.
export const FAULT=5

// A gate is a line across the lane between two flags. passing.js says when it counts. `over` is how far above the floor it
// still does: 5 where another lane may run above, 8 elsewhere.
// Laps set on an older layout do not match and are ignored.
function fingerprint(points,rules=RULES){
 let hash=rules
 for(const {x,z,y=0} of points)for(const v of [x,z,y])hash=(Math.imul(hash,31)+round(v*20))|0
 return hash>>>0
}
// `course` is only needed for a second circuit, whose id is a name.
function circuit(id,name,points,length,half,spacing,start,course=id){
 const count=round(length/spacing),gates=[]
 let k=0
 for(let i=0;i<count;i++){
   while(k+1<points.length&&points[k].distance<i*length/count)k++
   const {x,z,y,dx,dz}=points[k]
   gates.push({x,z,y,dx,dz,half:points[k].half??half})
 }
 return {id,course,name,gates,start,length,path:points,version:fingerprint(points,course===1?SHAPED:course===3?FASTER:RULES)}
}
function kitchen(){
 const first=cupPath.findIndex(p=>p.x>=-9.8)
 const points=[...cupPath.slice(first),...cupPath.slice(0,first)]
   .map(p=>({...p,distance:(p.distance-cupPath[first].distance+cupLength)%cupLength}))
 return circuit(1,'Kitchen Cup',points,cupLength,5.6,24,{x:-12,z:44,a:-Math.PI/2})
}
// Indexed by course. The Proving Ground has no circuit.
export const circuits=[null,kitchen(),null,null]
// More circuits on the same courses, for time trials in free roam. One line each:
// circuit('name-of-it','Title',points,length,half,spacing,start,course). Points
// carry x, z, the way dx, dz and the distance from the line, as cupPath does.
export const tours=[
 circuit('pizza-run','Pizza Run',tourPath,tourLength,6.6,24,tourStart,1),
 circuit('garage-circuit','Garage Circuit',garageLoop,garageLength,GARAGE+.4,26,{x:96,z:28,a:-Math.PI/2},3),
 // The mega ramp: once from the tower to the dinner table instead of round and round.
 ...bigDipper?[{...bigDipper,gates:bigDipper.gates.map(g=>({...g,over:8})),version:fingerprint(bigDipper.gates,FASTER)}]:[]
]
// Everything a driver can start. Circuits are laps, but one with `once` ends at its last gate. Offroad trials run once from
// the first gate to the last, from checkpoint to checkpoint, for anything with
// ground clearance. Ring courses run once, for the plane.
export const events=[...circuits.filter(Boolean),...tours,...stages.map(({pieces,props,...s})=>({...s,offroad:true,version:fingerprint(s.path)})),...rings,
 // Round the Kitchen's own room.
 ...roomTrials.map(e=>({...e,...e.path&&{offroad:true},version:fingerprint(e.path??e.gates)}))]
const find=id=>events.find(e=>e.id===id)
export const eligible=(event,body)=>event.ring?body==='plane':body!=='heli'&&body!=='plane'&&!(event.offroad&&['racer','crumpet','whirligust','buggy','sprint','formula'].includes(body))
const single=event=>!!(event.offroad||event.ring||event.once)
// What a finished trial earns. Platinum takes a run without a fault.
export function medalOf({medals},{time,faults=0}){
 const [platinum,gold,silver]=medals
 return !faults&&time<=platinum?'Platinum':time<=gold?'Gold':time<=silver?'Silver':'Bronze'
}

// The best medal a run can still earn: its name, the seconds left for it and
// what share of its band that is. Bronze waits for everyone.
export function paceOf({medals:[platinum,gold,silver]},{total,faults=0}){
 const band=!faults&&total<=platinum?['Platinum',platinum,0]:total<=gold?['Gold',gold,faults?0:platinum]:total<=silver?['Silver',silver,gold]:null
 return band?{medal:band[0],left:band[1]-total,share:(band[1]-total)/(band[1]-band[2])}:{medal:'Bronze',left:0,share:0}
}

// The next medal up from a best run, as a name and its time. Gold comes first.
export function goalOf(event,best){
 const have=best?medalOf(event,best):'',[platinum,gold]=event.medals
 return have==='Platinum'?null:have==='Gold'?['Platinum',platinum]:['Gold',gold]
}

// Gate i as passing.js wants it. `ground(x,z,y)` gives the height of the floor; without it a gate that has no height of
// its own counts at any.
export function flagsOf(event,i,ground){
 const g=event.gates[i],{x,z,dx,dz,half,y}=g,at=(x,z)=>y!==undefined&&event.offroad?y:ground?ground(x,z,y===undefined?2:y+1):y
 const floor=g.ground??y??at(x,z)
 return {x,z,dx,dz,half,floor,top:max(floor,y??floor),post:g.posts??posts(g).map(([x,z])=>at(x,z)),over:g.over??(y===undefined?8:5),size:event.offroad||event.ring?1:LAP_FLAGS}
}
// Share of the step from a to b at which gate i counts, or -1. Starts and finishes are timed at the line.
function passes(event,i,flags,a,b,slack=0){
 const gate=event.gates[i]
 if(gate.radius){
   const hit=pass(gate,a,b)
   return hit&&hit.off<=gate.radius?hit.t:-1
 }
 return (i===0||i===event.gates.length-1&&single(event)?overLine:checkpoint)(flags,a,b,slack)
}
// Until 1.301.0 a checkpoint also counted several metres beside its flags. Follows a run from then along its ghost: did it
// miss one? The ghost has 15 poses a second, and between them the way is taken as straight.
export function cut(event,rows,{ground,box}={}){
 if(event.ring||!(rows?.length>1))return false
 const SLACK=.35,{gates}=event,last=gates.length-(single(event)?1:0),body=([x,y,z,qx,qy,qz,qw])=>bodyAt({x,y,z},{x:qx,y:qy,z:qz,w:qw},box)
 let next=1,a=body(rows[0]),flags=flagsOf(event,1,ground)
 for(let i=1;i<rows.length&&next<last;i++){
   const b=body(rows[i])
   if(checkpoint(flags,a,b,SLACK)>=0&&++next<last)flags=flagsOf(event,next,ground)
   a=b
 }
 if(next<last)return true
 // The last pose stands on the finish itself, which on a lap is the start. Go on a little, from before it to behind it.
 const end=body(rows.at(-1)),g=flagsOf(event,last%gates.length,ground)
 return overLine(g,{...end,x:end.x-g.dx,z:end.z-g.dz},{...end,x:end.x+g.dx,z:end.z+g.dz},SLACK)<0
}

// Marker posts at each end of a gate.
export const posts=({x,z,dx,dz,half})=>[-1,1].map(s=>[x-dz*half*s,z+dx*half*s])
// Where a driver goes on from checkpoint i. In an offroad trial that is a little
// behind the flags, so that long vehicles don't stand with their front wheels in
// what comes next. On a lap it is just past the start line, which would start the
// clock again. `y` is where the driver crossed it: a lane may run under another.
const BACK=.8
export function restart(event,i,y){
 // The mega ramp says itself where there is room for a run-up.
 if(event.spots?.[i])return event.spots[i]
 const [from,ahead]=event.offroad?[i,i?-BACK:0]:event.restarts?.[i]??[i,i?-1.5:1.5],g=event.gates[from]
 return {x:g.x+g.dx*ahead,z:g.z+g.dz*ahead,y:g.y??y,a:Math.atan2(-g.dx,-g.dz)}
}
// Watches a driver between two checkpoints of an offroad trial. A fault is
// lying on the roof or a side, dropping off the course, or wandering away.
const LOW=1.3,AWAY=2.6
export class Watch{
 constructor(event){this.event=event;this.from(0)}
 // Start again at gate i.
 from(i){this.gate=i;this.at=this.event.gates[i].at-1;this.over=this.lost=0}
 step(car,next,dt){
   const {path,gates}=this.event,{p,q}=car
   // A gate cleared moves the window on.
   if(next-1>this.gate)this.gate=next-1
   const last=min(path.length-1,(gates[next]?.at??path.length)+7)
   let best=Infinity
   for(let i=max(0,this.at-8);i<=min(last,this.at+14);i++){
     const d=hypot(path[i].x-p.x,path[i].z-p.z)
     if(d<best){best=d;this.at=i}
   }
   const {at}=this,up=1-2*(q.x*q.x+q.z*q.z)
   this.over=up<.3?this.over+dt*(up<-.3?1.6:1):0
   if(this.over>1)return 'rolled'
   let low=Infinity
   for(let i=max(0,at-3);i<=min(path.length-1,at+3);i++)low=min(low,path[i].y)
   this.lost=p.y<low-.1&&best>path[at].half?this.lost+dt:0
   if(p.y<low-LOW+(car.model.radius??.4)||this.lost>1.5)return 'fell'
   return best>path[at].half+AWAY?'left':null
 }
}
// Runs on physics steps, so slow frames never cost or gain time.
export class Lap{
 // `ground` is the height of the floor, `box` gives a car's outline.
 constructor(circuit,dt,{ground,box}={}){
   this.circuit=circuit;this.dt=dt;this.ground=ground;this.box=box;this.flags=[]
   this.last=null;this.void()
 }
 void(){
   this.running=false;this.missed=false;this.time=0;this.next=0;this.level=undefined
   this.splits=[];this.rows=[]
   this.faults=0;this.done=false
 }
 fault(){if(this.running&&this.circuit.offroad)this.faults++}
 get total(){return this.time+this.faults*FAULT}
 // A recovery keeps the lap but must not count as crossing a gate.
 jump(){this.last=null}
 begin(offset,car){
   this.void()
   this.running=true;this.time=offset;this.next=1;this.level=car.p.y
   this.sample(car)
 }
 sample(car){
   if(this.rows.length>=LIMIT)return
   const {p,q}=car
   this.rows.push([p.x,p.y,p.z,q.x,q.y,q.z,q.w,car.steer,...car.wheels.map(w=>w.length)])
 }
 flagsAt(i){return this.flags[i]??=flagsOf(this.circuit,i,this.ground)}
 // Returns an event name, or null. A finished lap starts the next one.
 step(car){
   const {gates}=this.circuit,{dt}=this
   const a=this.last,b=car.p
   this.last={x:b.x,y:b.y,z:b.z}
   if(this.running)this.time+=dt
   let event=null
   if(a){
     const to=bodyAt(b,car.q,this.box?.(car)),from={...to,x:a.x,y:a.y,z:a.z},counts=i=>passes(this.circuit,i,this.flagsAt(i),from,to)
     // Flying back over the runway does not restart a ring run, and a trial
     // under way is only restarted by the driver.
     const line=this.circuit.ring&&car.air||this.circuit.offroad&&this.running?-1:counts(0)
     if(line>=0){
       const over=(1-line)*dt
       if(this.running&&this.next===gates.length){
         this.time-=over
         this.sample(car)
         this.finished={time:this.time,splits:this.splits,rows:this.rows.length<LIMIT?this.rows:null}
         this.begin(over,car)
         return 'finish'
       }
       this.begin(over,car)
       return 'start'
     }
     if(this.running&&this.next<gates.length){
       const t=counts(this.next)
       if(t>=0&&single(this.circuit)&&this.next===gates.length-1){
         this.time-=(1-t)*dt
         this.sample(car)
         this.finished={time:this.total,faults:this.faults,splits:this.splits,rows:this.rows.length<LIMIT?this.rows:null}
         this.running=false;this.done=true;this.next++
         return 'finish'
       }
       if(t>=0){
         this.splits.push(this.total-(1-t)*dt)
         this.next++;this.missed=false;this.level=b.y
         event='split'
       }else if(this.circuit.ring){
         const near=this.missed?null:pass(gates[this.next],a,b)
         if(near&&near.off<gates[this.next].radius*4){this.missed=true;event='missed'}
       }else if(!this.missed){
         this.missed=wentPast(this.flagsAt(this.next),from,to)
         for(let i=this.next+1;i<min(gates.length,this.next+4)&&!this.missed;i++)this.missed=counts(i)>=0
         if(this.missed)event='missed'
       }
     // The finish of a lap is its start line.
     }else if(this.running&&!this.missed&&!single(this.circuit)&&wentPast(this.flagsAt(0),from,to)){this.missed=true;event='missed'}
   }
   if(this.running&&this.time*RATE>=this.rows.length)this.sample(car)
   return event
 }
}

// ---- Saved laps -----------------------------------------------------------
// Poses pack into 16-bit integers: about 50 KB for a Playroom lap.
const scale=[200,1000,200,32000,32000,32000,32000,16000,8000,8000,8000,8000]
// Planes climb past the 32 units that fit at the usual height precision.
const tall=scale.map((s,i)=>i===1?400:s)
// The rally valley lies past the 160 units that fit at the usual precision.
const far=scale.map((s,i)=>i===2?160:s)
// Newer events may lie anywhere on a larger map: a little coarser then, up to 409 units.
const wide=scale.map((s,i)=>i===0||i===2?80:s)
// The games room reaches further still.
const widest=scale.map((s,i)=>i===0||i===2?72:s)
// The mega ramp starts 48 up and reaches 221 to the side.
const high=wide.map((s,i)=>i===1?400:s)
const reaches=({path=[]})=>path.some(p=>abs(p.x)>155||abs(p.z)>155)
export const scaleOf=event=>event.ring?tall:event.tall?high:event.id===0?far:(event.wide??=reaches(event))?(event.widest??=event.path.some(p=>max(abs(p.x),abs(p.z))>400))?widest:wide:scale
export function pack(rows,scales=scale){
 const data=new DataView(new ArrayBuffer(rows.length*FIELDS*2))
 rows.forEach((row,i)=>row.forEach((v,j)=>
   data.setInt16((i*FIELDS+j)*2,max(-32767,min(32767,round(v*scales[j])||0)),true)))
 const bytes=new Uint8Array(data.buffer)
 let text=''
 for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(text)
}
export function unpack(text,scales=scale){
 const raw=atob(text),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),data=new DataView(bytes.buffer)
 return Array.from({length:floor(bytes.length/2/FIELDS)},(_,i)=>
   scales.map((s,j)=>data.getInt16((i*FIELDS+j)*2,true)/s))
}
export const packed=(id,rows)=>pack(rows,scaleOf(find(id)))
export const unpacked=(id,text)=>unpack(text,scaleOf(find(id)))
// Circuits use their course number as id, trials a name.
const key=(prefix,id,vehicle)=>prefix+'trial:'+id+':'+vehicle
export function loadBest(store,prefix,id,vehicle){
 try{
   const saved=JSON.parse(store.getItem(key(prefix,id,vehicle)))
   const event=find(id),{version,gates}=event
   if(saved?.version!==version||saved.fair<0||!(saved.time>0)||!Array.isArray(saved.build))return null
   if(saved.splits?.length!==gates.length-(single(event)?2:1)||!saved.splits.every(Number.isFinite))return null
   let rows=null
   try{rows=saved.path?unpack(saved.path,scaleOf(event)):null}catch{}
   return {time:saved.time,faults:saved.faults??0,splits:saved.splits,build:saved.build,rows:rows?.length>1?rows:null}
 }catch{return null}
}
// Looks through the saved runs of an event once: those that went past a checkpoint beside its flags start over, all others stay.
export function checkSaved(store,prefix,id,vehicle,kit){
 const name=key(prefix,id,vehicle)
 try{
   const saved=JSON.parse(store.getItem(name)),event=find(id)
   if(!saved||saved.fair||saved.version!==event.version||!saved.path)return false
   saved.fair=cut(event,unpack(saved.path,scaleOf(event)),kit)?-1:1
   store.setItem(name,JSON.stringify(saved))
   return saved.fair<0
 }catch{return false}
}
// The time of a run on a layout that has changed since, or null.
export function outdated(store,prefix,id,vehicle){
 try{
   const saved=JSON.parse(store.getItem(key(prefix,id,vehicle)))
   return saved.time>0&&saved.version!==find(id).version?saved.time:null
 }catch{return null}
}
// The quickest saved run of an event across vehicles and split-screen seats.
export function loadFastest(store,id,vehicles,prefixes=['','p2:','p3:','p4:']){
 let fastest=null
 for(const prefix of prefixes)for(const vehicle of vehicles){
   const best=loadBest(store,prefix,id,vehicle)
   if(best&&!(best.time>=fastest?.time))fastest={...best,vehicle}
 }
 return fastest
}
// Returns false if the browser refused to keep the lap.
export function saveBest(store,prefix,event,vehicle,{time,faults,splits,rows,build}){
 const record={version:find(event).version,fair:1,time,faults,splits,build}
 const id=key(prefix,event,vehicle)
 try{store.setItem(id,JSON.stringify({...record,path:rows&&packed(event,rows)}));return true}catch{}
 // Storage full: the time matters more than the ghost.
 try{store.setItem(id,JSON.stringify(record));return true}catch{return false}
}

// Interpolated ghost pose, or null once the lap is over.
export function ghostAt(rows,time){
 const u=time*RATE,i=floor(u)
 if(!rows||i<0||i+1>=rows.length)return null
 const a=rows[i],b=rows[i+1],t=u-i
 const flip=a[3]*b[3]+a[4]*b[4]+a[5]*b[5]+a[6]*b[6]<0?-1:1
 const pose=a.map((v,j)=>v+((j>2&&j<7?flip:1)*b[j]-v)*t)
 const n=sqrt(pose[3]**2+pose[4]**2+pose[5]**2+pose[6]**2)||1
 for(let j=3;j<7;j++)pose[j]/=n
 return pose
}
export function clock(time){
 const ms=round(time*1000),minutes=floor(ms/60000)
 return minutes+':'+(ms%60000/1000).toFixed(3).padStart(6,'0')
}
export function gap(delta){
 return (delta<0?'−':'+')+abs(delta).toFixed(3)
}
