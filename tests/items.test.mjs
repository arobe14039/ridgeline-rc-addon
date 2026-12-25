import test from 'node:test'
import assert from 'node:assert/strict'
import {createItems,draw,boxes,ITEMS,KINDS,OPEN,RETURN,safeZone} from '../ridgeline/app/items.js'
import {createEffects} from '../ridgeline/app/effects.js'
import {createField,ground} from '../ridgeline/app/bots.js'
import {recruit} from '../ridgeline/app/crew.js'
import {createRace,TIMES} from '../ridgeline/app/raceroom.js'
import {cups,tracks,roadSpot,raceTune,Tracker,racingLine,grid} from '../ridgeline/app/race.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {STEP} from '../ridgeline/app/physics.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {playHeight} from '../ridgeline/app/playroom.js'
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const only=process.env.ONLY?.split(',').map(Number)

// ---- Rules -------------------------------------------------------------------------
// Cars that sit where they are put. d is the distance round the lap.
function road(count,{course=1,level=1,random=seeded(9),pace=18}={}){
 const track=tracks[course],items=createItems({course,pace,level,random}),cars=[]
 let now=1e6
 const t={items,cars,news:[],put(i,d,side=0,v=0){
   const s=roadSpot(track,d,side),state=Array(54).fill(0)
   Object.assign(state,{0:i+1,1:s.x,2:s.z,3:s.a,5:-Math.sin(s.a)*v,6:-Math.cos(s.a)*v,7:.4,11:1,52:1})
   cars[i]=Object.assign(cars[i]??{id:i+1,done:false},{state,passed:Math.floor(d/track.length*track.gates.length)+1})
 },
 step(ms=33){for(let left=ms;left>0;left-=33){now+=33;items.step(cars,now,.033);t.last=items.report(now)??t.last;t.news.push(...t.last?.news??[]);if(t.last)delete t.last.news}},
 hand(i,kind,uses=ITEMS[kind].uses??1){t.step();Object.assign(items.cars.get(cars[i]),{item:kind,uses,ready:0,safe:0,plan:Infinity})},
 use(i){const ok=items.use(cars[i],now);t.step();return ok},
 fx:i=>items.cars.get(cars[i]).fx,of:i=>items.cars.get(cars[i])}
 for(let i=0;i<count;i++)t.put(i,60-i*12)
 t.step()
 return t
}
test('the leader gets defence, the back of the field gets help, and nobody gets what they cannot use',()=>{
 const tally=(share,options)=>{const n={},random=seeded(4);for(let i=0;i<4000;i++){const k=draw(share,{random,...options});n[k]=(n[k]??0)+1}return n}
 const first=tally(0,{leading:true}),last=tally(1)
 for(const k of KINDS)if(ITEMS[k].ahead)assert.equal(first[k],undefined,k)
 assert.ok(first.peel+first.marbles+first.tape+first.wrap>2800)
 assert.ok(last.monster+last.nitro+last.lipo+last.vacuum>2000);assert.ok(last.wrap<300)
 assert.equal(tally(1,{rare:false}).vacuum,undefined);assert.equal(KINDS.length,12)
 assert.deepEqual(new Set(Object.keys({...first,...last})).size,12)
})
test('boxes stand on the road, clear of posts, the grid and the stunts',()=>{
 for(const course of [0,1,2,4]){
   const track=tracks[course],height=course===2?(x,z)=>playHeight(x,z,-1):ground(course),posts=solids(course,height)
   assert.ok(boxes[course].length>=12)
   for(const b of boxes[course]){
     const t=new Tracker(track),y=course===2?playHeight(b.x,b.z,b.y+.6):height(b.x,b.z),p=t.find({x:b.x,z:b.z,y:y+.5})
     assert.ok(t.off<(p.half??track.gates[0].half-3),track.name);assert.ok(!safeZone(course,p.distance))
     if(b.y!==null)assert.ok(Math.abs(y-b.y)<.35,track.name+' box at '+b.y+' over '+y)
     assert.ok(!posts.some(o=>Math.hypot(o.x-b.x,o.z-b.z)<o.r+.8&&o.y0<y+1.4&&o.y1>y),track.name+' post')
     for(let i=0;i<8;i++){const s=grid(track,i);assert.ok(Math.hypot(s.x-b.x,s.z-b.z)>8)}
   }
 }
})
test('a box gives one item, stays shut for a moment and comes back',()=>{
 const t=road(2),[b]=boxes[1]
 t.put(1,84,0);const s=t.cars[1].state;s[1]=b.x;s[2]=b.z;t.step()
 const c=t.of(1);assert.ok(ITEMS[c.item]);assert.deepEqual(t.last.gone,[0])
 assert.equal(t.items.use(t.cars[1],1e6+66),false,'still opening')
 const had=c.item;t.put(1,60);t.step(RETURN+100);assert.deepEqual(t.last.gone,[])
 s[1]=b.x;t.cars[1].state=s;t.step();assert.equal(c.item,had,'one item at a time');assert.deepEqual(t.last.gone,[0])
 assert.ok(OPEN<RETURN)
})
test('traps lie behind the car and catch whoever comes next',()=>{
 for(const [kind,effect,left] of [['peel','slide',0],['marbles','skid',1],['tape','stuck',1]]){
   const t=road(2);t.hand(0,kind);assert.ok(t.use(0));assert.equal(t.last.drops.length,1)
   assert.deepEqual(t.fx(0),{},'not the one who dropped it')
   t.put(0,100);t.step(1000)
   // At 20 units a second, on either side of the updates.
   for(let d=50;d<66;d+=.66){t.put(1,d,0,20);t.step()}
   assert.ok(t.fx(1)[effect],kind);assert.equal(t.last.drops.length,left)
   assert.ok(t.news.some(n=>n[0]==='hit'&&n[1]===2&&n[2]===kind&&n[3]===1))
 }
})
test('bubble wrap takes one hit, monster tires take them all',()=>{
 const t=road(2);t.hand(1,'wrap');t.use(1);t.hand(0,'peel');t.use(0);t.put(0,100);t.step(1000)
 for(let d=50;d<66;d+=.66){t.put(1,d);t.step()}
 assert.equal(t.fx(1).slide,undefined);assert.equal(t.fx(1).wrap,undefined);assert.equal(t.last.drops.length,0)
 assert.ok(t.news.some(n=>n[0]==='block'))
 const m=road(3);m.hand(2,'monster');m.use(2)
 m.put(2,46.5);m.step();assert.ok(m.fx(1).spin,'squashed');assert.equal(m.fx(2).spin,undefined)
 m.hand(0,'marbles');m.use(0);m.put(0,100);m.put(1,120);m.step(1000)
 for(let d=50;d<66;d+=.66){m.put(2,d);m.step()}
 assert.deepEqual([m.fx(2).skid,m.last.drops.length],[undefined,0])
})
test('the mouse and the vacuum run round the lap to their target, whatever is on the way',()=>{
 const t=road(4);t.put(0,300);t.put(1,12);t.put(2,200);t.hand(3,'mouse');assert.ok(t.use(3))
 t.step(8000);assert.ok(t.fx(2).spin||t.news.some(n=>n[0]==='hit'&&n[1]===3&&n[2]==='mouse'));assert.equal(t.last.movers.length,0)
 assert.ok(!t.news.some(n=>n[0]==='hit'&&n[1]!==3))
 const v=road(4);v.put(0,300);v.put(1,200);v.hand(3,'vacuum');v.use(3)
 for(let i=0;i<500&&!v.fx(0).held;i++)v.step()
 assert.ok(v.fx(0).held,'reached the leader');assert.ok(!v.news.some(n=>n[0]==='hit'&&n[1]!==1))
 v.step(1300);assert.equal(v.last.movers.length,0)
 // Round the whole Playroom, over the loop and the jump.
 const p=road(3,{course:2});for(const [i,d] of [[0,1200],[1,40],[2,20]]){p.put(i,d);const s=roadSpot(tracks[2],d);p.cars[i].state[7]=s.y-.5}
 p.hand(2,'vacuum');p.use(2);for(let i=0;i<1060&&!p.fx(0).held;i++)p.step()
 assert.ok(p.fx(0).held,'and in the Playroom')
})
test('rubber bands stay on the road, bounce off its edges and come three at a time',()=>{
 const t=road(2);t.put(0,300);t.hand(1,'band');t.cars[1].state[3]+=.5
 assert.ok(t.use(1));const tracker=new Tracker(tracks[1])
 let bounced=0
 for(let i=0;i<60;i++){t.step();for(const m of t.last.movers){tracker.find({x:m[2],z:m[4],y:0});assert.ok(tracker.off<7.4,'off by '+tracker.off)}bounced=t.news.filter(n=>n[0]==='bounce').length}
 assert.ok(bounced>=2);assert.equal(t.of(1).uses,2);assert.equal(t.of(1).item,'band')
 const s=road(2);s.hand(1,'band');const from=s.cars[1].state;s.cars[0].state[1]=from[1]-6*Math.sin(from[3]);s.cars[0].state[2]=from[2]-6*Math.cos(from[3]);s.use(1);s.step(500);assert.ok(s.fx(0).bump)
})
test('the jammer reaches everyone ahead, and the magnet pulls in and steals',()=>{
 const t=road(4);t.hand(2,'jammer');t.use(2);assert.ok(t.fx(0).jam&&t.fx(1).jam);assert.equal(t.fx(3).jam,undefined)
 const m=road(2);m.hand(0,'lipo');m.hand(1,'magnet');assert.ok(m.use(1));assert.ok(m.fx(1).pull);assert.equal(m.last.cars[2].to,1)
 m.put(1,57);m.step();assert.equal(m.of(0).item,null);assert.equal(m.of(1).item,'lipo');assert.equal(m.fx(1).pull,undefined)
 const far=road(2);far.put(0,200);far.hand(1,'magnet');assert.equal(far.use(1),false);assert.equal(far.of(1).item,'magnet')
})
test('no hits before a stunt, after the flag, or twice in a row',()=>{
 assert.ok(safeZone(2,60));assert.ok(!safeZone(2,120))
 const t=road(2);t.hand(0,'jammer');assert.equal(t.use(0),false,'nobody is ahead')
 t.hand(1,'jammer');t.cars[0].done=true;t.step();assert.equal(t.use(1),false)
 const u=road(2);u.hand(1,'mouse');u.use(1);u.step(3000);const hits=()=>u.news.filter(n=>n[0]==='hit').length;assert.equal(hits(),1)
 u.hand(1,'mouse');u.of(0).safe=Infinity;u.use(1);u.step(1500);assert.equal(hits(),1)
})

// ---- What it does to a car -------------------------------------------------------------
const flat=()=>0;flat.grip=()=>1
function pad(index){
 const model=raceTune(tune(vehicles[index],[])),sim=new (driverOf(model))(flat,model),effects=createEffects(seeded(3))
 sim.reset(0,0,0)
 return {sim,effects,run(seconds,input={gas:1,steering:0,brake:false}){
   for(let i=0;i<seconds/STEP;i++){const c=effects.controls(input);effects.before(sim);sim.step(c.gas,c.steering,!!c.brake,false,undefined,0,0);effects.after(sim,STEP)}
   assert.ok(Number.isFinite(sim.p.lengthSq()+sim.q.lengthSq()));return Math.hypot(sim.v.x,sim.v.z)}}
}
for(const cup of cups)for(const index of cup.cars)test('every effect works on the '+vehicles[index].id+' and leaves it on its wheels',()=>{
 const upright=t=>1-2*(t.sim.q.x**2+t.sim.q.z**2)>.8
 const top=pad(index).run(6)
 const boost=pad(index);boost.run(6);boost.effects.set({lipo:1500});const fast=boost.run(1.5);assert.ok(fast>top*1.22&&fast<top*1.6,'boost '+fast/top);assert.ok(boost.run(4)<top*1.08)
 for(const [name,ms,most] of [['spin',1150,.6],['bump',750,.8],['held',1100,.6],['slide',1100,1],['skid',1200,1.02],['stuck',1800,.55],['jam',2000,1.1]]){
   const t=pad(index);t.run(6);t.effects.set({[name]:ms});const slow=t.run(ms/1000-.05)
   assert.ok(slow<top*most,name+' leaves '+(slow/top).toFixed(2)+' of the speed')
   const yaw=Math.abs(Math.atan2(Math.sin(t.sim.yaw),Math.cos(t.sim.yaw)))
   if(name==='spin'||name==='bump')assert.ok(yaw<.5,name+' ends pointing '+yaw.toFixed(2)+' off')
   t.run(2.5);assert.ok(upright(t),name+' tips it over')
 }
})
test('nothing changes without an effect',()=>{
 const a=pad(7),b=pad(7);a.run(2);for(let i=0;i<2/STEP;i++)b.sim.step(1,0,false,false,undefined,0,0)
 assert.deepEqual(a.sim.p.toArray(),b.sim.p.toArray())
})

// ---- Whole races --------------------------------------------------------------------------
for(const [n,[cup,course,level]] of [[0,1,2],[0,4,1],[0,0,2],[0,2,1],[1,1,2],[1,4,1],[1,0,0]].entries())if(!only||only.includes(n))
test('computer drivers race '+tracks[course].name+' in the '+cups[cup].name+' with items',()=>{
 const bots=recruit(8,cups[cup].cars,{names:[],cars:[]},seeded(5)).map((b,i)=>({...b,id:i+1,slot:i}))
 const f=createField({course,laps:1,level,bots}),items=createItems({course,level,pace:cup?7.7:18,random:seeded(8)}),cars=bots.map(b=>({id:b.id,bot:true,passed:0,done:false}))
 const count={},hits={};let now=1e6
 f.go()
 for(let i=0;i<210/STEP&&f.field.some(c=>c.time===null);i++){
   if(i%6===0){
     const rows=f.rows();now+=1000/30
     cars.forEach((c,k)=>Object.assign(c,{state:rows[k],passed:f.field[k].passed,done:f.field[k].time!==null}))
     items.step(cars,now,1/30)
     const r=items.report(now)
     for(const e of r?.news??[]){if(e[0]==='use')count[e[2]]=(count[e[2]]??0)+1;if(e[0]==='hit')hits[e[2]]=(hits[e[2]]??0)+1}
     if(r?.cars)f.items(Object.fromEntries(cars.map(c=>[c.id,r.cars[c.id]?.fx??{}])),items.drops.map(d=>[d.id,d.kind,d.x,d.level,d.z]),cars.filter(c=>items.cars.get(c)?.fx.monster).map(c=>c.id))
   }
   f.step()
 }
 console.log(tracks[course].name,'used',JSON.stringify(count),'hits',JSON.stringify(hits),'times',f.field.map(c=>c.time?.toFixed(0)+(c.recoveries?'r'+c.recoveries:'')).join(' '))
 for(const c of f.field){assert.ok(c.time!==null,c.name+' finished');assert.ok(c.recoveries<=5,c.name+' recovered '+c.recoveries+' times')}
 assert.ok(Object.values(count).reduce((a,b)=>a+b,0)>=8,'items get used')
})

// ---- The room --------------------------------------------------------------------------------
test('the host can switch items off, and a race with them tells everyone',()=>{
 let time=1e6;const r={course:1,drivers:new Set()},race=createRace(r,{now:()=>time,move:c=>{r.course=c}})
 const join=id=>{const s={id,name:'D'+id,state:null,lastUpdate:0};r.drivers.add(s);race.join(s,'seat-token-'+id);return s},a=join(1),b=join(2)
 race.message(b,{items:false});assert.equal(race.snapshot().items,true)
 const start=()=>{for(const s of [a,b])race.message(s,{setup:[0,0,0,0],ready:true});for(const s of [a,b])race.message(s,{loaded:true});time+=30;race.tick();time+=TIMES.count;race.tick();assert.equal(race.phase,'race')}
 start();const spot=boxes[1][1],state=Array(54).fill(0);state[1]=spot.x;state[2]=spot.z;a.state=state
 time+=33;const news=race.things();assert.deepEqual(news.gone,[1]);assert.ok(news.cars[1].item)
 race.message(a,{use:true});assert.ok(race.allThings.cars[1].item,'not before the parcel is open')
 const c=join(3);race.message(c,{use:true});assert.ok(race.allThings.gone.length)
 const off=createRace({course:1,drivers:new Set([a])},{now:()=>time,move(){}});off.join(a,'seat-token-9');off.message(a,{items:false,setup:[0,0,0,0],ready:true})
 assert.equal(off.snapshot().items,false);assert.equal(off.things(),null);assert.equal(off.allThings,null)
})
