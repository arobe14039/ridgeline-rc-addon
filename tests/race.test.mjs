import test from 'node:test'
import assert from 'node:assert/strict'
import {cups,tracks,finishOf,grid,roadSpot,respawnAt,gateAt,Tracker,progress,order,standings,nth,racingLine,raceTune,validSetup,POINTS} from '../ridgeline/app/race.js'
import {namesFor,raceBias,WORTH,ZEST} from '../ridgeline/app/raceparts.js'
import {createRace,TIMES} from '../ridgeline/app/raceroom.js'
import {Lap,crossing} from '../ridgeline/app/trials.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,slots} from '../ridgeline/app/tuning.js'
import {bumpProps,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight,guard,pilot} from '../ridgeline/app/playroom.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {yardHeight,wade} from '../ridgeline/app/yard.js'
import {createStunts} from '../ridgeline/app/stunts.js'
import {solids,solidField} from '../ridgeline/app/props.js'
const heights=[buildWorld().height,surface(paperHeight),playHeight,null,yardHeight]

test('each vehicle on wheels is in exactly one cup',()=>{
 const cars=cups.filter(c=>!c.air).flatMap(c=>c.cars)
 assert.deepEqual([...cars].sort((a,b)=>a-b),[1,3,4,6,7,8,9,11,13,14,15,16,17,18])
 for(const c of cups.filter(c=>!c.air))for(const r of c.races)assert.ok(tracks[r.course]&&r.name)
})
test('the grid is behind the line, on the road, facing it, without overlaps or posts',()=>{
 for(const course of [0,1,2,4]){
   const track=tracks[course],line=track.gates[0],posts=solidField(solids(course,heights[course]))
   const spots=POINTS.map((_,i)=>grid(track,i))
   spots.forEach((s,i)=>{
     const tracker=new Tracker(track),p=tracker.find({x:s.x,z:s.z,y:s.y??0})
     assert.ok(tracker.off<1.5,track.name+' slot '+i)
     assert.ok(-Math.sin(s.a)*p.dx-Math.cos(s.a)*p.dz>.95)
     assert.ok(crossing(line,s,{x:s.x-Math.sin(s.a),y:s.y,z:s.z-Math.cos(s.a)})<0,'not over the line yet')
     for(const o of spots.slice(0,i))assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>2.5)
     const car=new Crawler(heights[course],raceTune(tune(vehicles[cups.find(c=>c.races.some(r=>r.course===course)).cars[0]],[])))
     car.reset(s.x,s.z,s.a)
     assert.equal(posts.bump(car),0,track.name+' slot '+i+' touches a post')
   })
 }
})
test('garage performance upgrades stay out of the cup',()=>{
 const parts=slots.map(([name])=>({motor:2,battery:2,gear:2,tire:1,paint:4})[name]??0)
 const fast=raceTune(tune(vehicles[7],parts))
 assert.deepEqual(fast.drive,raceTune(tune(vehicles[7],[])).drive)
 assert.equal(fast.settings[0],4)
 assert.equal(fast.settings[3],0)
 // Trucks and the quad race at the pace of the cars, and only there.
 const top=index=>raceTune(tune(vehicles[index],[])).drive.high,cars=cups[0].cars.filter(i=>vehicles[i].road).map(top)
 for(const index of cups[0].cars.filter(i=>!vehicles[i].road)){
   assert.ok(top(index)>=Math.min(...cars)&&top(index)<=Math.max(...cars),vehicles[index].id+' '+top(index))
   assert.ok(tune(vehicles[index],[]).drive.high<12)
 }
})
// Slow and steady from the last grid slot, as after the flag.
for(const [course,index,laps] of [[0,7,1],[1,3,1],[4,6,1],[0,8,1],[1,0,1],[4,4,1],[2,7,1]])
test('the '+vehicles[index].id+' drives itself round '+tracks[course].name,()=>{
 const track=tracks[course],model=raceTune(tune(vehicles[index],[])),car=new (driverOf(model))(heights[course],model)
 const spot=grid(track,7),lap=new Lap(track,STEP),tracker=new Tracker(track),stunts=createStunts()
 car.reset(spot.x,spot.z,spot.a)
 let done=0,wide=0
 for(let i=0;i<200/STEP&&done<laps;i++){
   const c=course===2?pilot(car):racingLine(track,car,tracker,.7)
   if(course!==2||!stunts.step(car,c.gas,STEP)){
     car.step(c.gas,c.steering,!!c.brake,false,undefined,c.airPitch)
     if(course===2)guard(car,STEP);else if(course===1)bumpProps(car);else if(course===4)wade(car,STEP)
   }
   const event=lap.step(car)
   assert.notEqual(event,'missed')
   if(course!==2)wide=Math.max(wide,tracker.off)
   if(event==='finish')done++
 }
 assert.equal(done,laps);assert.ok(wide<4)
})
test('a recovered car goes back behind its next gate and past any leap',()=>{
 const play=tracks[2],loop=play.path.findIndex((p,i)=>i&&Math.hypot(p.x-play.path[i-1].x,p.z-play.path[i-1].z)>2.5),leap=play.path[loop].distance
 const passed=1+Math.floor((leap-8)/(play.length/play.gates.length))
 assert.ok(respawnAt(play,passed,leap-8)>leap)
 for(const course of [0,1,2,4]){
   const t=tracks[course]
   for(let n=1;n<=t.gates.length;n++){
     // A place from somewhere else on the lap is not used.
     const at=respawnAt(t,n,gateAt(t,n-1)-30)
     assert.ok(at>=gateAt(t,n-1)-.01&&at<gateAt(t,n-1)+34)
     const s=roadSpot(t,at),tracker=new Tracker(t);tracker.find({x:s.x,z:s.z,y:s.y??0})
     assert.ok(tracker.off<1.2)
   }
 }
})
test('places go by finish time, then distance, and points break ties by results',()=>{
 const t=tracks[1],[a,b]=t.gates
 assert.ok(progress(t,1,{x:a.x+5,z:a.z})<progress(t,1,{x:b.x,z:b.z-.1})&&Math.abs(progress(t,1,b)-2)<.1)
 // A gate heard of before the car is seen there does not move it ahead.
 const gate=t.gates[3],short={x:gate.x-gate.dx*3,z:gate.z-gate.dz*3}
 assert.ok(Math.abs(progress(t,4,short)-progress(t,3,short))<.02)
 const rows=[{n:1,time:null,far:9,slot:0},{n:2,time:80,far:1,slot:1},{n:3,time:null,far:12,slot:2},{n:4,time:70,far:1,slot:3}]
 assert.deepEqual(order(rows).map(r=>r.n),[4,2,3,1])
 const total=[{n:1,points:18,places:[2,2],slot:0},{n:2,points:18,places:[1,3],slot:1},{n:3,points:20,places:[1,2],slot:2}]
 assert.deepEqual(standings(total).map(r=>r.n),[3,2,1])
 assert.deepEqual([1,2,3,4,8,11,21].map(nth),['1st','2nd','3rd','4th','8th','11th','21st'])
})

test('distance raced grows evenly along the road, on every line through a bend',()=>{
 for(const course of [0,1,4,5,6]){
   const t=tracks[course],{path,length}=t,n=t.gates.length,room=length/n
   for(const side of [-2.5,0,2.5])for(let i=8;i<path.length-8;i+=5){
     const q=path[i],b=path[i+1],l=Math.hypot(b.x-q.x,b.z-q.z),passed=1+Math.floor(q.distance/room)
     const far=progress(t,passed,{x:q.x+(b.z-q.z)/l*side,z:q.z-(b.x-q.x)/l*side})
     assert.ok(Math.abs(far-1-q.distance/room)*room<2.5,t.name+' at '+q.distance.toFixed(0)+' side '+side+': '+((far-1)*room).toFixed(1))
   }
   const spots=POINTS.map((_,i)=>progress(t,0,grid(t,i)))
   assert.ok(spots.every((v,i)=>v>0&&v<1&&(!i||v<spots[i-1])),'the grid stands in order')
 }
})

// ---- Race control --------------------------------------------------------------
function room(options={}){
 let time=1e6
 const r={course:1,drivers:new Set()},moves=[]
 const race=createRace(r,{now:()=>time,move:course=>{r.course=course;moves.push(course)},...options})
 return {r,race,moves,
   join(id,seat='seat-token-'+id,page=null){const s={id,name:'D'+id,state:null,lastUpdate:0};r.drivers.add(s);race.join(s,seat,page);return s},
   leave(s,left=false){r.drivers.delete(s);race.leave(s,left)},
   get now(){return time},
   wait(ms){time+=ms;return race.tick()},
   row:id=>race.snapshot().drivers.find(d=>d.id===id)}
}
function start(t,drivers){
 for(const s of drivers)t.race.message(s,{setup:[0,0,0,0],ready:true})
 go(t,drivers)
}
function go(t,drivers){
 assert.equal(t.race.phase,'load')
 for(const s of drivers)t.race.message(s,{loaded:true})
 t.wait(30);assert.equal(t.race.phase,'count')
 t.wait(TIMES.count);assert.equal(t.race.phase,'race')
}
// Pass every gate, with the flag at `at` ms.
function run(t,s,at,gates=finishOf(cups[t.race.snapshot().cup].races[t.race.snapshot().round])){
 for(let g=t.row(s.id).gates+1;g<=gates;g++)t.race.message(s,{gate:g,at})
}
test('a full cup: ready, load, count, race, points, final and back to the lobby',()=>{
 const t=room(),a=t.join(1),b=t.join(2),late=[]
 t.race.message(a,{setup:[0,0,0,0],ready:true});assert.equal(t.race.phase,'lobby')
 t.race.message(b,{setup:[0,0,0,0],ready:true})
 cups[0].races.forEach((r,i)=>{
   assert.equal(t.r.course,r.course)
   go(t,[a,b])
   const slots=[t.row(1).slot,t.row(2).slot]
   if(i)assert.ok(slots[0]>slots[1],'the leader starts behind')
   t.wait(60000)
   run(t,a,60000)
   assert.equal(t.row(1).time,60)
   t.wait(1000);run(t,b,61000)
   t.wait(10);t.wait(TIMES.flag)
   assert.equal(t.race.phase,i===3?'final':'results')
   assert.deepEqual([t.row(1).place,t.row(2).place,t.row(1).gain,t.row(2).gain],[1,2,POINTS[0],POINTS[1]])
   if(i===0)late.push(t.join(3))
   if(i<3){for(const s of [a,b,...late])t.race.message(s,{setup:[0,0,0,0],ready:true});if(late.length)t.race.message(late[0],{loaded:true})}
   if(i===0){assert.equal(t.row(3).racing,true);t.leave(late.pop())}
 })
 assert.deepEqual([t.row(1).points,t.row(2).points],[40,32])
 t.wait(TIMES.final)
 assert.equal(t.race.phase,'lobby');assert.equal(t.row(1).points,0);assert.equal(t.r.course,cups[0].races[0].course)
 assert.equal(t.race.snapshot().drivers.length,2)
})
test('the countdown is said again while it runs, so a busy phone does not start late',()=>{
 const t=room(),a=t.join(1);t.race.message(a,{setup:[0,0,0,0],ready:true});t.race.message(a,{loaded:true});t.wait(30)
 const clocks=[]
 while(t.race.phase==='count'){const news=t.wait(100);if(news?.clock<0)clocks.push(news.clock)}
 assert.ok(clocks.length>=5);assert.ok(clocks.every((c,i)=>!i||c>clocks[i-1]))
})
test('gates must come in order and the clock cannot be bent far',()=>{
 const t=room(),a=t.join(1)
 start(t,[a]);t.wait(50000)
 t.race.message(a,{gate:2,at:1});assert.equal(t.row(1).gates,0)
 t.race.message(a,{gate:1,at:1});assert.equal(t.row(1).gates,1)
 t.race.message(a,{gate:1,at:1});assert.equal(t.row(1).gates,1)
 run(t,a,5);assert.equal(t.row(1).time,47.5)
 for(const bad of [null,{},{gate:NaN},{ready:'yes'},{cup:9},{car:2}])t.race.message(a,bad)
})
test('the race closes on stragglers, who are placed by distance',()=>{
 const t=room(),[a,b,c]=[1,2,3].map(i=>t.join(i))
 start(t,[a,b,c]);t.wait(60000)
 run(t,a,60000);run(t,b,59000,4)
 t.wait(TIMES.closing-10);assert.equal(t.race.phase,'race')
 t.wait(20);assert.equal(t.race.phase,'results')
 assert.deepEqual([1,2,3].map(i=>[t.row(i).place,t.row(i).gain]),[[1,10],[2,8],[3,0]])
})
test('three or four players on one computer get longer to load, and nobody waits longer for anybody else',()=>{
 const begin=(seats,lone)=>{
   const t=room(),all=Array.from({length:seats+lone},(_,i)=>t.join(i+1))
   all.forEach((s,i)=>s.party=i<seats?'one-screen':'own-'+i)
   for(const s of all)t.race.message(s,{setup:[0,0,0,0],ready:true})
   assert.equal(t.race.phase,'load');return [t,all]
 }
 for(const [seats,extra] of [[2,0],[3,1],[4,2]]){
   const [t,all]=begin(seats,1)
   for(const s of all.slice(1))t.race.message(s,{loaded:true})
   t.wait(TIMES.load+extra*TIMES.share-1);assert.equal(t.race.phase,'load',seats+' on one screen')
   t.wait(2);assert.equal(t.race.phase,'count');assert.ok(all.every(s=>t.row(s.id).racing),'nobody is dropped')
 }
 // The four are ready, somebody else is not.
 const [t,all]=begin(4,1);for(const s of all.slice(0,4))t.race.message(s,{loaded:true})
 t.wait(TIMES.load);assert.equal(t.race.phase,'count')
})
test('a driver who never loads does not hold up the rest, and a dropped one gets the seat back',()=>{
 const t=room(),a=t.join(1),b=t.join(2)
 t.race.message(b,{setup:[0,0,0,0]});t.race.message(a,{setup:[0,0,0,0],start:true});assert.equal(t.race.phase,'load')
 t.race.message(a,{loaded:true});t.wait(100);assert.equal(t.race.phase,'load')
 t.wait(TIMES.load);assert.equal(t.race.phase,'count');t.wait(TIMES.count)
 t.wait(30000);run(t,b,30000,5)
 t.leave(b)
 const back=t.join(7,'seat-token-2')
 assert.equal(t.row(7).gates,5);assert.equal(t.row(7).racing,true)
 // A newcomer watches, and cannot send a car onto the track.
 const c=t.join(8)
 assert.equal(t.race.drives(c),false);assert.equal(t.race.drives(back),true)
 // Everyone gone from the race: the newcomer is not left waiting.
 t.leave(a,true);t.leave(back,true);t.wait(10)
 assert.equal(t.race.phase,'results')
})
test('a lost connection is waited for, a driver who chose to leave is not',()=>{
 const t=room(),a=t.join(1),b=t.join(2)
 start(t,[a,b]);t.wait(60000);t.leave(b);run(t,a,60000)
 t.wait(TIMES.flag+100);assert.equal(t.race.phase,'race');assert.ok(t.race.knows('seat-token-2')&&!t.race.knows('seat-token-9'))
 const c=t.join(3,'seat-token-2');run(t,c,64000);t.wait(10);t.wait(TIMES.flag);assert.equal(t.race.phase,'results')
 assert.equal(t.row(3).place,2)
 const u=room(),d=u.join(1),e=u.join(2)
 start(u,[d,e]);u.wait(60000);u.leave(e,true);run(u,d,60000);u.wait(10);u.wait(TIMES.flag);assert.equal(u.race.phase,'results')
 const v=room(),f=v.join(1),g=v.join(2)
 start(v,[f,g]);v.wait(60000);v.leave(g);run(v,f,60000);v.wait(TIMES.back);v.wait(TIMES.flag);assert.equal(v.race.phase,'results','not for ever')
})
test('a computer driver goes on for somebody who left the cup, and gives the seat back',()=>{
 let id=100
 const quiet=()=>{},crew=hooks=>({warm:quiet,load:r=>hooks.ready(r.bots.map(b=>b.id)),go:quiet,items:quiet,drop:quiet,stop:quiet,hear:quiet,close:quiet})
 const t=room({crew,hire:()=>++id}),a=t.join(1),b=t.join(2),c=t.join(3),drivers=()=>t.race.snapshot().drivers
 t.race.message(a,{extra:POINTS.length-1});start(t,[a,b,c]);assert.equal(drivers().length,POINTS.length)
 const finish=()=>{t.wait(60000);[...t.r.drivers].forEach((s,i)=>t.row(s.id).racing&&run(t,s,60000+i*100));t.wait(10);t.wait(TIMES.limit);assert.equal(t.race.phase,'results')}
 finish()
 const {points,car}=t.row(2)
 assert.ok(points>0);t.leave(b,true);t.leave(c);t.wait(TIMES.back+100)
 t.race.message(a,{ready:true});t.wait(TIMES.results);go(t,[a])
 const field=drivers();assert.equal(field.length,POINTS.length,'nobody is missing')
 assert.ok(field.every(d=>d.id&&d.racing)&&field.filter(d=>!d.bot).length===1)
 assert.ok(field.some(d=>d.bot&&d.points===points&&d.car===car),'the points stay in the cup')
 assert.equal(new Set(field.map(d=>d.name)).size,POINTS.length)
 // Back during the race: the same seat, with its points.
 const back=t.join(9,'seat-token-2');t.race.message(back,{drive:true})
 assert.equal(t.row(9).racing,true);assert.equal(t.row(9).points,points);assert.equal(t.row(9).car,car)
 finish()
 // Back between two races.
 const other=t.join(10,'seat-token-3');assert.ok(!t.row(10).points)
 t.race.message(a,{ready:true});t.race.message(back,{ready:true});t.race.message(other,{ready:true});t.wait(TIMES.results);go(t,[a,back,other])
 assert.ok(t.row(10).points>0&&t.row(10).racing);assert.equal(drivers().length,POINTS.length)
})
test('the same page takes its seat back at once, another tab does not',()=>{
 const t=room(),a=t.join(1,'seat-token-1','page-one');a.lastUpdate=t.now
 start(t,[a]);t.wait(5000);run(t,a,5000,2);a.lastUpdate=t.now
 t.join(2,'seat-token-1','page-two');assert.equal(t.row(2).gates,0)
 t.join(3,'seat-token-1','page-one');assert.equal(t.row(3).gates,2)
 t.race.leave(a);assert.equal(t.row(3).racing,true,'the old connection closing changes nothing')
})
test('without computer drivers someone who arrives at the start drives too',()=>{
 const t=room(),a=t.join(1)
 start(t,[a]);const b=t.join(2);t.race.message(b,{drive:true});assert.equal(t.row(2).racing,true);assert.notEqual(t.row(2).slot,t.row(1).slot)
 t.wait(9000);const c=t.join(3);t.race.message(c,{drive:true});assert.equal(t.row(3).racing,false)
})
test('someone who walks away before picking a car does not hold up the lobby',()=>{
 const t=room(),a=t.join(1),b=t.join(2),setup=[0,0,0,0]
 t.race.message(a,{setup,ready:true,start:true});assert.equal(t.race.phase,'lobby')
 t.wait(TIMES.pick-1000);assert.ok(!t.row(2).slow)
 // Looking at another car counts as being there.
 t.race.message(b,{car:cups[0].cars[1]});t.wait(2000);assert.ok(!t.row(2).slow)
 t.wait(TIMES.pick);assert.ok(t.row(2).slow&&!t.row(1).slow)
 t.race.message(b,{start:true});assert.equal(t.race.phase,'lobby','only for the host')
 t.race.message(a,{start:true});assert.equal(t.race.phase,'load')
 assert.deepEqual(t.row(2).setup,setup);assert.ok(t.row(2).racing&&!t.row(2).slow)
})
test('a lost connection does not cost the host the room, leaving does',()=>{
 const t=room(),a=t.join(1),b=t.join(2);assert.equal(t.race.host,a)
 // Everybody is cut off, and the guest is back first.
 t.leave(a);t.leave(b)
 const guest=t.join(3,'seat-token-2');assert.equal(t.race.host,guest)
 const back=t.join(4,'seat-token-1');assert.equal(t.race.host,back)
 t.race.message(guest,{items:false});assert.equal(t.race.snapshot().items,true)
 t.race.message(back,{items:false});assert.equal(t.race.snapshot().items,false)
 t.leave(back,true);assert.equal(t.race.host,guest)
 t.join(5,'seat-token-1');assert.equal(t.race.host,guest)
})
test('only the host picks the cup or starts without the others',()=>{
 const t=room(),a=t.join(1),b=t.join(2)
 t.race.message(b,{cup:1});t.race.message(b,{start:true})
 assert.equal(t.race.phase,'lobby');assert.equal(t.race.snapshot().cup,0)
 t.race.message(b,{car:6});t.race.message(b,{setup:[0,0,0,0],ready:true})
 t.race.message(a,{cup:1})
 assert.equal(t.row(2).car,cups[1].cars[0]);assert.equal(t.row(2).ready,false)
 t.race.message(b,{car:6});assert.equal(t.row(2).car,cups[1].cars[0])
 t.race.message(b,{car:12});assert.equal(t.row(2).car,12)
 // A page from before the cups were joined may ask for one that is gone.
 t.race.message(a,{cup:2});assert.equal(t.race.snapshot().cup,1)
})
test('the last one to get ready leaves, and the others carry on',()=>{
 const set={setup:[0,0,0,0],ready:true}
 const t=room(),[a,b,c]=[1,2,3].map(id=>t.join(id))
 t.race.message(a,set);t.race.message(b,set);t.wait(30)
 t.leave(c);t.wait(1000);assert.equal(t.race.phase,'lobby','a lost connection may come back')
 t.wait(TIMES.pause);assert.equal(t.race.phase,'load')
 const u=room(),[d,e]=[1,2].map(id=>u.join(id))
 u.race.message(d,set);u.leave(e,true);u.wait(30)
 assert.equal(u.race.phase,'lobby','nobody is thrown into a race alone')
 const v=room(),f=v.join(1),g=v.join(2)
 start(v,[f,g]);run(v,f,60000);run(v,g,60000);v.wait(10);v.wait(TIMES.flag);assert.equal(v.race.phase,'results')
 v.race.message(f,{ready:true});v.leave(g,true);v.wait(30);assert.equal(v.race.phase,'load')
})
test('incomplete setups block ready and host start',()=>{
 const t=room(),a=t.join(1)
 for(const setup of [null,[0,0,0],[0,6,1,0],[9,0,0,0],[0,.5,1,0],[0,-1,0,0]]){
   t.race.message(a,{setup,ready:true,start:true})
   assert.equal(t.race.phase,'lobby')
   assert.equal(t.row(1).ready,false)
 }
 t.race.message(a,{setup:[4,1,2,0]})
 t.race.message(a,{car:6,ready:true})
 assert.equal(t.race.phase,'lobby')
})
test('a race color replaces the garage paint and changes nothing else',()=>{
 const model=tune(vehicles[3],slots.map(([name])=>name==='paint'?2:0))
 assert.equal(raceTune(model,[0,0,0,0]).settings[0],2);assert.equal(raceTune(model,[5,0,0,0]).settings[0],5)
 assert.deepEqual(raceTune(model,[5,0,0,0]).drive,raceTune(model,[0,0,0,0]).drive)
})
test('every build trades point for point, and a point can be felt',()=>{
 for(const i of cups.flatMap(c=>c.cars)){
   if(vehicles[i].body==='plane')continue
   const model=tune(vehicles[i],[]),base=raceTune(model).drive
   assert.equal(new Set(namesFor(vehicles[i]).flat()).size,namesFor(vehicles[i]).flat().length-2,'only Factory repeats')
   for(let j=0;j<216;j++){
     const build=[j%9,j%6,Math.floor(j/6)%6,Math.floor(j/36)]
     assert.ok(validSetup(build))
     const d=raceTune(model,build).drive,points=raceBias(build,vehicles[i])
     assert.ok(points.every(v=>Math.abs(v)<=2))
     assert.equal(points.reduce((a,b)=>a+b),0)
     // What the builder shows is what the car gets.
     ;['high','thrust','turn'].forEach((k,n)=>assert.ok(Math.abs(d[k]/base[k]-1-points[n]*WORTH[n]/100)<1e-9))
     assert.ok(Math.abs(d.zest/base.zest-1-points[1]*ZEST/100)<1e-9)
     assert.equal(d.grip,base.grip)
   }
 }
})
