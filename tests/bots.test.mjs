import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {createField} from '../ridgeline/app/bots.js'
import {createCrew,recruit} from '../ridgeline/app/crew.js'
import {createRace,TIMES} from '../ridgeline/app/raceroom.js'
import {cups,tracks,finishOf,grid,standings,POINTS} from '../ridgeline/app/race.js'
import {STEP} from '../ridgeline/app/physics.js'
import {vehicles} from '../ridgeline/app/models.js'
// The race cars and the trucks of the Race Circuit, apart.
const fields=[true,false].map(road=>({name:road?'race cars':'trucks',cars:cups[0].cars.filter(i=>!!vehicles[i].road===road)}))
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const team=(count,cars,seed=5)=>recruit(count,cars,{names:[],cars:[]},seeded(seed)).map((b,i)=>({...b,id:i+1,slot:i}))

test('computer drivers get their own name and color, and fill up on unused cars',()=>{
 for(const {cars} of cups){
   const list=recruit(7,cars,{names:['Pinion'],cars:[cars[0]]},seeded(3))
   assert.equal(new Set(list.map(b=>b.name)).size,7);assert.ok(!list.some(b=>b.name==='Pinion'))
   assert.equal(new Set(list.map(b=>b.settings[0])).size,7)
   for(const car of cars)assert.ok(Math.abs(list.filter(b=>b.car===car).length+(car===cars[0])-8/cars.length)<1)
 }
})
for(const [cup,course,laps] of [[0,1,1],[0,4,1],[0,0,1],[0,2,1],[1,1,1],[1,4,1],[1,0,1]])
test('a full grid races '+tracks[course].name+' with '+fields[cup].name,()=>{
 const f=createField({course,laps,bots:team(8,fields[cup].cars)}),news=[]
 for(let i=0;i<60;i++)f.step()
 assert.ok(f.field.every(c=>c.passed===0),'they wait for the start');f.go()
 for(let i=0;i<190/STEP&&f.field.some(c=>c.time===null);i++){f.step();news.push(...f.news())}
 const {gates}=tracks[course]
 for(const c of f.field){
   assert.ok(c.time!==null,c.name+' finished')
   // The cups no longer visit the Speedway and its loop.
   assert.ok(c.recoveries<=(course===2?3:2),c.name+' recovered '+c.recoveries+' times')
   assert.deepEqual(news.filter(n=>n[0]===c.id).map(n=>n[1]),Array.from({length:laps*gates.length+1},(_,i)=>i+1))
 }
 assert.equal(f.rows()[0].length,55);assert.ok(f.rows().flat().every(Number.isFinite))
})
test('they push when a player is ahead, ease off when far in front, and can be shoved',()=>{
 const run=gates=>{
   const f=createField({course:1,laps:3,bots:team(1,[7])}),row=createField({course:1,laps:3,bots:[{...team(1,[7])[0],id:9}]}).rows()[0]
   f.go()
   for(let i=0;i<12/STEP;i++){if(i%6===0)f.hear([row],{9:gates});f.step()}
   return f.field[0].pace
 }
 assert.ok(run(20)>run(0)+.1)
 const f=createField({course:1,laps:1,bots:team(1,[7])}),[bot]=f.field
 for(let i=0;i<60;i++)f.step()
 const before=bot.sim.p.clone(),other=createField({course:1,laps:1,bots:[{...team(1,[7])[0],id:9}]}).rows()[0]
 const dx=-Math.sin(bot.sim.yaw),dz=-Math.cos(bot.sim.yaw)
 other[1]=before.x-dx*2;other[2]=before.z-dz*2;other[5]=dx*6;other[6]=dz*6
 f.hear([other]);for(let i=0;i<20;i++)f.step()
 assert.ok((bot.sim.p.x-before.x)*dx+(bot.sim.p.z-before.z)*dz>.15)
})

// ---- Race control ------------------------------------------------------------------
function room(){
 let time=1e6,ids=100,on
 const sent=[],r={course:1,drivers:new Set()}
 const crew=h=>{on=h;return Object.fromEntries(['warm','load','go','hear','items','drop','stop','close'].map(k=>[k,(...a)=>{if(k!=='hear'&&k!=='items')sent.push([k,...a])}]))}
 const race=createRace(r,{now:()=>time,move:c=>{r.course=c},crew,hire:()=>++ids})
 return {r,race,sent,get on(){return on},
   join(id){const s={id,name:'D'+id,state:null,lastUpdate:0};r.drivers.add(s);race.join(s,'seat-token-'+id);return s},
   leave(s){r.drivers.delete(s);race.leave(s)},
   wait(ms){time+=ms;return race.tick()},
   get rows(){return race.snapshot().drivers},get bots(){return race.snapshot().drivers.filter(d=>d.bot)}}
}
const finish=(t,ids,at)=>{const {cup,round}=t.race.snapshot();for(const id of ids)for(let g=t.rows.find(d=>d.id===id).gates+1;g<=finishOf(cups[cup].races[round]);g++)t.on.gates([[id,g,at]])}
const drive=(t,s,at)=>{const {cup,round}=t.race.snapshot();for(let g=t.rows.find(d=>d.id===s.id).gates+1;g<=finishOf(cups[cup].races[round]);g++)t.race.message(s,{gate:g,at})}
function begin(t,people){
 const load=t.sent.findLast(m=>m[0]==='load')[1]
 for(const s of people)t.race.message(s,{loaded:true})
 t.wait(30);assert.equal(t.race.phase,'load','waits for the computer drivers')
 t.on.ready(load.bots.map(b=>b.id));t.wait(30);assert.equal(t.race.phase,'count')
 t.wait(TIMES.count);assert.equal(t.race.phase,'race')
 return load
}
test('empty places are filled, and only players hold up or end a race',()=>{
 const t=room(),a=t.join(1),b=t.join(2)
 assert.equal(t.bots.length,0);assert.equal(t.race.snapshot().extra,7)
 for(const s of [a,b])t.race.message(s,{setup:[0,0,0,0],ready:true})
 const load=begin(t,[a,b])
 assert.equal(load.bots.length,6);assert.equal(new Set(t.rows.map(d=>d.slot)).size,8)
 assert.equal(t.sent.at(-1)[0],'go')
 t.wait(60000);const [first,...rest]=load.bots.map(x=>x.id)
 finish(t,[first],60000)
 t.wait(TIMES.closing+1000);assert.equal(t.race.phase,'race','a computer driver starts no countdown')
 for(const id of rest)t.on.gates([[id,1,2000]])
 drive(t,a,106000);drive(t,b,106500)
 t.wait(10);t.wait(TIMES.flag);assert.equal(t.race.phase,'results')
 assert.deepEqual([first,1,2].map(id=>t.rows.find(d=>d.id===id).place),[1,2,3])
 assert.ok(t.bots.every(d=>d.time>=60&&d.gain>0),'everyone gets a time and points')
 // Both players move on without the computer drivers saying so.
 for(const s of [a,b])t.race.message(s,{setup:[0,0,0,0],ready:true})
 assert.equal(t.race.phase,'load')
})
test('a player who joins during the cup replaces the last computer driver',()=>{
 const t=room(),a=t.join(1)
 t.race.message(a,{setup:[0,0,0,0],ready:true});const ids=begin(t,[a]).bots.map(b=>b.id)
 t.wait(60000);ids.forEach((id,i)=>finish(t,[id],40000+i*1000));drive(t,a,60000)
 const late=t.join(2);t.wait(10);t.wait(TIMES.flag)
 const last=standings(t.bots).at(-1).id
 for(const s of [a,late])t.race.message(s,{setup:[0,0,0,0],ready:true})
 assert.equal(t.bots.length,6);assert.ok(!t.bots.some(d=>d.id===last));assert.equal(t.rows.length,8)
 assert.equal(t.sent.findLast(m=>m[0]==='load')[1].bots.length,6)
})
test('a player who arrives during a race drives on for the last computer driver',()=>{
 const t=room(),a=t.join(1)
 t.race.message(a,{setup:[0,0,0,0],ready:true});const ids=begin(t,[a]).bots.map(b=>b.id)
 t.wait(20000);ids.forEach((id,i)=>{if(i<6)t.on.gates([[id,1,9000+i],[id,2,15000]])});t.on.gates([[ids[6],1,16000]])
 const last=t.rows.find(d=>d.id===ids[6]),late=t.join(2)
 assert.equal(t.rows.find(d=>d.id===2).racing,false,'not before the course is ready')
 t.race.message(late,{drive:true})
 const row=t.rows.find(d=>d.id===2)
 assert.deepEqual([row.racing,row.gates,row.slot,row.car,row.took],[true,1,last.slot,last.car,last.name])
 assert.deepEqual(row.setup,last.setup)
 assert.equal(t.rows.length,8);assert.ok(!t.bots.some(d=>d.id===last.id));assert.deepEqual(t.sent.at(-1),['drop',last.id])
 t.race.message(late,{gate:2,at:20000});assert.equal(t.rows.find(d=>d.id===2).gates,2)
 // Too late for the next one: the race is nearly over.
 ids.slice(0,6).forEach(id=>finish(t,[id],50000));const third=t.join(3);t.race.message(third,{drive:true})
 assert.equal(t.rows.find(d=>d.id===3).racing,false)
})
test('the host can race without them, and a race goes on when they fail or cannot all run',()=>{
 const t=room(),a=t.join(1),b=t.join(2)
 t.race.message(b,{extra:0,level:2});assert.deepEqual([t.race.snapshot().extra,t.race.snapshot().level],[7,1])
 for(const bad of [8,-1,1.5,'3',null])t.race.message(a,{extra:bad,level:bad})
 assert.deepEqual([t.race.snapshot().extra,t.race.snapshot().level],[7,1])
 t.race.message(a,{extra:0});assert.equal(t.race.snapshot().extra,0)
 t.race.message(b,{setup:[0,0,0,0]});t.race.message(a,{setup:[0,0,0,0],start:true});assert.equal(t.bots.length,0)
 for(const s of [a,b])t.race.message(s,{loaded:true})
 t.wait(30);assert.equal(t.race.phase,'count')
 const u=room(),c=u.join(1)
 u.race.message(c,{setup:[0,0,0,0],ready:true});const some=u.bots.slice(0,3).map(d=>d.id)
 u.on.ready(some);assert.deepEqual(u.bots.map(d=>d.id),some)
 u.on.fail();assert.equal(u.bots.length,0)
 u.race.message(c,{loaded:true});u.wait(30);assert.equal(u.race.phase,'count')
 const v=room(),d=v.join(1)
 v.race.message(d,{setup:[0,0,0,0],ready:true});v.race.message(d,{loaded:true});v.wait(TIMES.load)
 assert.equal(v.race.phase,'count');assert.equal(v.bots.length,0,'nobody waits for a slow server')
 assert.equal(POINTS.length,8)
})
test('the host picks how many and how good, and players still come first',()=>{
 const t=room(),a=t.join(1)
 t.race.message(a,{extra:3,level:2});t.race.message(a,{setup:[0,0,0,0],ready:true})
 const load=begin(t,[a]);assert.equal(load.bots.length,3);assert.equal(load.level,2)
 const u=room(),people=[1,2,3,4,5,6].map(i=>u.join(i))
 for(const s of people)u.race.message(s,{setup:[0,0,0,0]})
 u.race.message(people[0],{extra:5});u.race.message(people[0],{start:true});assert.equal(u.bots.length,2)
})
test('the drivers run in their own thread, start on the signal and stop when told',{timeout:60000},async()=>{
 const seen={},crew=createCrew({ready:ids=>seen.ready=ids,rows:r=>seen.rows=r,gates:g=>(seen.gates??=[]).push(...g),fail:()=>seen.failed=true})
 const until=async f=>{for(let i=0;i<400&&!f();i++)await sleep(50);assert.ok(f())}
 try{
   crew.load({course:1,laps:3,bots:team(3,[7,3])})
   await until(()=>seen.ready);assert.deepEqual(seen.ready,[1,2,3])
   const start=grid(tracks[1],0);await sleep(200)
   assert.ok(Math.hypot(seen.rows[0][1]-start.x,seen.rows[0][2]-start.z)<.5)
   crew.go(Date.now()+200);await until(()=>seen.gates?.length)
   crew.stop();await sleep(100);seen.rows=null;await sleep(150);assert.equal(seen.rows,null)
   assert.equal(seen.failed,undefined)
 }finally{crew.close()}
})
test('on every level computer drivers slide, do stunts and gain real speed from boosts',()=>{
 for(const level of [0,1,2]){
   const bots=Array.from({length:4},(_,i)=>({id:i+1,car:[7,3][i%2],settings:Array(26).fill(0),skill:.5,slot:i,name:'B'+i}))
   const f=createField({course:4,laps:1,level,bots});f.go()
   let slides=0,stunts=0,boosted=0,steps=0
   const gains=[],from=f.field.map(()=>null)
   for(let i=0;i<60/STEP&&f.field.some(c=>c.time===null);i++){f.step();const looks=f.looks()
     f.field.forEach((c,k)=>{if(c.time!==null)return;steps++;const [spark,boost,stunt]=looks[c.id],v=c.sim.v,pace=Math.hypot(v.x,v.z),slip=Math.atan2(-v.x,-v.z)-c.sim.yaw
       if(spark&&pace>4&&Math.abs(Math.atan2(Math.sin(slip),Math.cos(slip)))>.25)slides++;if(stunt)stunts++;if(boost)boosted++
       for(const n of c.kart.news())if(n[0]==='boost'&&n[1]==='pad')from[k]={v:pace,max:pace,t:0}
       const g=from[k];if(g){g.max=Math.max(g.max,pace);if((g.t+=STEP)>1){gains.push(Math.max(g.max/g.v-1,g.max/c.sim.model.drive.high-1));from[k]=null}}})}
   assert.ok(slides/steps>.06,'level '+level+' slides '+slides/steps);assert.ok(stunts>0,'level '+level+' stunts');assert.ok(boosted/steps>.1,'level '+level+' boosts '+boosted/steps)
   // Either clearly faster than before the strip, or well past the car's own top speed.
   assert.ok(gains.length&&gains.reduce((a,b)=>a+b)/gains.length>.05,'level '+level+' gains '+gains)
 }
})

test('a car that a player takes over leaves the road',()=>{
 const f=createField({course:1,laps:1,bots:team(3,[7])});f.go()
 for(let i=0;i<90;i++)f.step()
 f.drop(2);f.drop(99);for(let i=0;i<90;i++)f.step()
 assert.deepEqual(f.rows().map(r=>r[0]),[1,3])
})
