import test from 'node:test'
import {HAZARDS,hazards,hazardAt,nearest,MOVES} from '../ridgeline/app/hazards.js'
import assert from 'node:assert/strict'
import {createItems,draw,boxes,cogs,ITEMS,KINDS,OPEN,RETURN,COGS,THROW,safeZone,ALONE,alone} from '../ridgeline/app/items.js'
import {gapOf,bodyOf,REACHES} from '../ridgeline/app/strikes.js'
import {createEffects,tumble,LAST} from '../ridgeline/app/effects.js'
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
 hand(i,kind,uses=ITEMS[kind].uses??1){t.step();Object.assign(items.cars.get(cars[i]),{item:kind,uses,ready:0,safe:0,plan:Infinity,trail:false})},
 use(i,way){const ok=items.use(cars[i],now,way);t.step();return ok},
 hold(i){const ok=items.hold(cars[i],now);t.step();return ok},
 fx:i=>items.cars.get(cars[i]).fx,of:i=>items.cars.get(cars[i])}
 for(let i=0;i<count;i++)t.put(i,60-i*12)
 t.step()
 return t
}
test('the leader gets defence, the back of the field gets help, and nobody gets what they cannot use',()=>{
 const tally=(share,options)=>{const n={},random=seeded(4);for(let i=0;i<4000;i++){const k=draw(share,{random,...options});n[k]=(n[k]??0)+1}return n}
 const first=tally(0,{leading:true}),last=tally(1)
 for(const k of KINDS)if(ITEMS[k].ahead)assert.equal(first[k],undefined,k)
 assert.ok(first.peel+first.marbles+first.cushion+first.wrap+first.horn>2800)
 assert.ok(last.monster+last.nitro+last.lipo+last.rocket+last.vacuum+last.zapper>2400);assert.ok(last.wrap<300)
 assert.equal(tally(1,{far:false}).rocket,undefined);assert.equal(tally(.5,{not:'band'}).band,undefined)
 assert.equal(tally(1,{rare:false}).vacuum,undefined);assert.equal(KINDS.length,14)
 assert.deepEqual(new Set(Object.keys({...first,...last})).size,14)
})
test('boxes stand on the road, clear of posts, the grid and the stunts',()=>{
 for(const course of [0,1,2,4,5]){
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
test('cogs lie on the road and count up to ten',()=>{
 for(const course of [0,1,2,4,5]){
   const track=tracks[course],height=course===2?(x,z)=>playHeight(x,z,-1):ground(course),posts=solids(course,height)
   for(const b of cogs[course]){
     const y=course===2?playHeight(b.x,b.z,b.y+.6):height(b.x,b.z),t=new Tracker(track),p=t.find({x:b.x,z:b.z,y:y+.5})
     assert.ok(t.off<(p.half??track.gates[0].half-3),track.name)
     if(b.y!==null)assert.ok(Math.abs(y-b.y)<.35,track.name+' cog at '+b.y+' over '+y)
     assert.ok(!posts.some(o=>Math.hypot(o.x-b.x,o.z-b.z)<o.r+.5&&o.y0<y+1&&o.y1>y),track.name+' post')
   }
 }
 const t=road(1);for(const c of cogs[1].slice(0,14)){Object.assign(t.cars[0].state,{1:c.x,2:c.z});t.cars[0].state[52]++;t.step()}
 assert.equal(t.of(0).cogs,COGS);assert.ok(t.last.cogs.length>=COGS)
})
test('a box gives one item, a second waits behind it, and the box comes back',()=>{
 const t=road(2),[b]=boxes[1],c=t.of(1)
 const visit=()=>{t.put(1,60);t.step(RETURN+100);assert.deepEqual(t.last.gone,[]);t.cars[1].state[52]++;Object.assign(t.cars[1].state,{1:b.x,2:b.z});t.step();assert.deepEqual(t.last.gone,[0])}
 visit();assert.ok(ITEMS[c.item]);assert.equal(c.spare,null)
 assert.equal(t.items.use(t.cars[1],1e6+66),false,'still opening')
 const had=c.item;visit();assert.equal(c.item,had);assert.ok(ITEMS[c.spare]);assert.notEqual(c.spare,had)
 const next=c.spare;visit();assert.deepEqual([c.item,c.spare],[had,next],'two are enough')
 c.item='peel';c.uses=1;c.ready=0;assert.ok(t.use(1));assert.deepEqual([c.item,c.spare],[next,null])
})
test('traps lie behind the car and catch whoever comes next',()=>{
 for(const [kind,effect,left] of [['peel','spin',0],['marbles','spin',1],['cushion','toss',1]]){
   const t=road(2);t.hand(0,kind);assert.ok(t.use(0));assert.equal(t.last.drops.length,1)
   assert.deepEqual(t.fx(0),{},'not the one who dropped it')
   t.of(1).cogs=5;t.put(0,100);t.step(1000)
   // At 20 units a second, on either side of the updates.
   for(let d=50;d<66;d+=.66){t.put(1,d,0,20);t.step()}
   assert.ok(t.fx(1)[effect],kind);assert.equal(t.last.drops.length,left);assert.ok(t.of(1).cogs<=5)
   assert.ok(t.news.some(n=>n[0]==='hit'&&n[1]===2&&n[2]===kind&&n[3]===1&&n[4]===3))
 }
})
test('a trap thrown ahead flies over the car in front and then lies there',()=>{
 const t=road(2);t.hand(1,'peel');assert.ok(t.use(1,1));const [d]=t.last.drops
 assert.equal(d[6],2);assert.ok(Math.hypot(d[2]-t.cars[1].state[1],d[4]-t.cars[1].state[2])>8)
 Object.assign(t.cars[0].state,{1:d[2],2:d[4]});t.cars[0].state[52]++;t.of(0).safe=0;t.step(330);assert.equal(t.fx(0).spin,undefined,'still in the air')
 t.of(0).safe=0;t.step(THROW);assert.ok(t.fx(0).spin)
})
test('something held behind the car takes the hit from there',()=>{
 const t=road(2);t.hand(0,'peel');assert.ok(t.hold(0));assert.equal(t.last.cars[1].trail,true)
 t.hand(1,'mouse');t.use(1);t.step(2500)
 assert.deepEqual(t.fx(0),{});assert.equal(t.of(0).item,null);assert.ok(t.news.some(n=>n[0]==='guard'&&n[1]===1&&n[2]==='mouse'&&n[3]===2))
 // Driving into it hurts.
 const u=road(2);u.hand(0,'cushion');u.hold(0);u.put(1,57.7);u.step();assert.ok(u.fx(1).toss);assert.equal(u.of(0).item,null)
 const w=road(1);w.hand(0,'lipo');assert.equal(w.hold(0),false,'only some can be held')
})
test('bubble wrap takes one hit and pops into a boost, monster tires take them all',()=>{
 const t=road(2);t.hand(1,'wrap');t.use(1);t.hand(0,'peel');t.use(0);t.put(0,100);t.step(1000)
 for(let d=50;d<59;d+=.66){t.put(1,d);t.step()}
 assert.equal(t.fx(1).spin,undefined);assert.equal(t.fx(1).wrap,undefined);assert.ok(t.fx(1).nitro);assert.equal(t.last.drops.length,0)
 assert.ok(t.news.some(n=>n[0]==='block'))
 const m=road(3);m.hand(2,'monster');m.use(2)
 m.put(2,46.5);m.step();assert.ok(m.fx(1).flat,'squashed');assert.equal(m.fx(2).flat,undefined)
 m.hand(0,'marbles');m.use(0);m.put(0,100);m.put(1,120);m.step(1000)
 for(let d=50;d<66;d+=.66){m.put(2,d);m.step()}
 assert.deepEqual([m.fx(2).spin,m.last.drops.length],[undefined,0])
})
test('the mouse and the vacuum run round the lap to their target, whatever is on the way',()=>{
 const t=road(4);t.put(0,300);t.put(1,12);t.put(2,200);t.hand(3,'mouse');assert.ok(t.use(3))
 t.step(8000);assert.ok(t.news.some(n=>n[0]==='hit'&&n[1]===3&&n[2]==='mouse'));assert.equal(t.last.movers.length,0)
 assert.ok(!t.news.some(n=>n[0]==='hit'&&n[1]!==3))
 const v=road(4);v.put(0,300);v.put(1,200);v.hand(3,'vacuum');v.use(3)
 for(let i=0;i<500&&!v.fx(0).held;i++)v.step()
 assert.ok(v.fx(0).held,'reached the leader');assert.ok(!v.news.some(n=>n[0]==='hit'&&n[1]!==1))
 v.step(1000);assert.equal(v.last.movers.length,0);assert.ok(v.fx(0).toss,'spat out again');assert.ok(v.news.some(n=>n[0]==='spit'&&n[1]===1))
 // Round the whole Playroom, over the loop and the jump.
 const p=road(3,{course:2});for(const [i,d] of [[0,1200],[1,40],[2,20]]){p.put(i,d);const s=roadSpot(tracks[2],d);p.cars[i].state[7]=s.y-.5}
 p.hand(2,'vacuum');p.use(2);for(let i=0;i<1060&&!p.fx(0).held;i++)p.step()
 assert.ok(p.fx(0).held,'and in the Playroom')
})
test('rubber bands stay on the road, bounce off its edges and come three at a time',()=>{
 const t=road(2);t.put(0,20);t.hand(1,'band');t.cars[1].state[3]+=.5
 assert.ok(t.use(1,1));const tracker=new Tracker(tracks[1])
 let bounced=0
 for(let i=0;i<60;i++){t.step();for(const m of t.last.movers){tracker.find({x:m[2],z:m[4],y:0});assert.ok(tracker.off<7.4,'off by '+tracker.off)}bounced=t.news.filter(n=>n[0]==='bounce').length}
 assert.ok(bounced>=2);assert.equal(t.of(1).uses,2);assert.equal(t.of(1).item,'band')
 const s=road(2);s.hand(1,'band');const from=s.cars[1].state;s.cars[0].state[1]=from[1]-6*Math.sin(from[3]);s.cars[0].state[2]=from[2]-6*Math.cos(from[3]);s.use(1);s.step(400);assert.ok(s.fx(0).bump)
 // And backwards.
 const b=road(2);b.hand(0,'band');const at=b.cars[0].state;b.cars[1].state[1]=at[1]+6*Math.sin(at[3]);b.cars[1].state[2]=at[2]+6*Math.cos(at[3]);b.use(0,-1);b.step(400);assert.ok(b.fx(1).bump)
})
test('the zapper shrinks everyone ahead, longest for the leader, and they lose their items',()=>{
 const t=road(4);t.hand(0,'peel');t.hand(3,'wrap');t.hand(2,'zapper');t.use(2)
 assert.ok(t.fx(0).tiny>t.fx(1).tiny);assert.equal(t.fx(3).tiny,undefined);assert.equal(t.fx(2).tiny,undefined);assert.equal(t.of(0).item,null)
 // Small cars get squashed by the others.
 t.put(3,48.5,0,15);t.step();assert.ok(t.fx(1).flat)
})
test('the magnet pulls in and steals an item and cogs',()=>{
 const m=road(2);m.hand(0,'lipo');m.of(0).cogs=4;m.hand(1,'magnet');assert.ok(m.use(1));assert.ok(m.fx(1).pull);assert.equal(m.last.cars[2].to,1)
 m.put(1,57);m.step();assert.equal(m.of(0).item,null);assert.equal(m.of(1).item,'lipo');assert.equal(m.fx(1).pull,undefined);assert.equal(m.of(0).cogs,1)
 const far=road(2);far.put(0,200);far.hand(1,'magnet');assert.ok(far.use(1));assert.equal(far.fx(1).pull,undefined);assert.ok(far.fx(1).nitro,'a boost instead');assert.equal(far.of(1).item,null)
})
test('the air horn clears everything around, even the vacuum',()=>{
 const t=road(3);t.put(0,60);t.put(1,57);t.put(2,20);t.hand(0,'peel');t.use(0);t.hand(0,'horn');t.of(1).safe=0;t.use(0)
 assert.ok(t.fx(1).spin);assert.equal(t.fx(2).spin,undefined);assert.equal(t.last.drops.length,0)
 const v=road(3);v.hand(2,'vacuum');v.use(2);v.hand(0,'horn')
 for(let i=0;i<200;i++){const [m]=v.last.movers;if(Math.hypot(m[2]-v.cars[0].state[1],m[4]-v.cars[0].state[2])<9)break;v.step()}
 v.use(0);v.step();assert.equal(v.last.movers.length,0);assert.equal(v.fx(0).held,undefined);assert.ok(v.news.some(n=>n[0]==='blast'))
})
test('the rocket knocks cars aside and lets go in the lead',()=>{
 const t=road(3);t.put(0,150);t.hand(2,'rocket');assert.ok(t.use(2));t.put(2,47);t.step();assert.ok(t.fx(1).spin);assert.equal(t.fx(2).spin,undefined)
 t.step(1400);assert.ok(t.fx(2).rocket);t.put(2,160);t.step(66);assert.equal(t.fx(2).rocket,undefined)
})
test('only the last car gets a boost for an item with nobody near',()=>{
 for(const kind of KINDS){
   // Second of three, with nobody anywhere near.
   const t=road(3);t.put(0,200);t.put(1,110);t.put(2,20);t.step();t.hand(1,kind);const done=t.use(1)
   assert.ok(!t.news.some(n=>n[0]==='alone'),kind+' gives no boost');if(!['nitro'].includes(kind))assert.ok(!t.fx(1).nitro,kind)
   if(kind==='magnet'){assert.ok(!done);assert.equal(t.of(1).item,kind,'it waits for somebody');assert.ok(t.news.some(n=>n[0]==='keep'))}
   else assert.ok(done,kind+' is used')
 }
 // The leader with something that needs a car ahead: it stays, and the other item comes to the front.
 const l=road(3);l.put(0,200);l.put(1,110);l.put(2,20);l.step();l.hand(0,'zapper');Object.assign(l.of(0),{spare:'peel',spareReady:0});assert.ok(!l.use(0));assert.equal(l.of(0).item,'peel');assert.equal(l.of(0).spare,'zapper')
 l.step(400);assert.ok(l.use(0));assert.equal(l.of(0).item,'zapper')
})
test('every item does something with nobody near, and brings back most who is furthest behind',()=>{
 const left=(kind,at,from)=>{const t=road(2);t.put(0,at);t.put(1,from);t.hand(1,kind);assert.ok(t.use(1),kind);return {t,fx:t.fx(1)}}
 for(const kind of KINDS){
   const {t,fx}=left(kind,200,20),chase=t.last.movers?.length||t.news.some(n=>n[0]==='hit')
   assert.ok(Object.keys(fx).length||chase,kind+' does something');assert.ok(!t.items.drops.length,kind+' is not left lying where nobody comes')
   if(ALONE[kind]&&!chase){assert.ok(fx.nitro);assert.ok(t.news.some(n=>n[0]==='alone'&&n[1]===2&&n[2]===kind))}
 }
 assert.ok(alone('magnet',150,18)>alone('magnet',40,18)*1.2)
 // Close to somebody they do what they are for.
 for(const kind of Object.keys(ALONE).filter(k=>ITEMS[k])){const t=road(3);t.put(0,66);t.put(1,60);t.put(2,56);t.hand(1,kind);t.use(1);assert.ok(!t.news.some(n=>n[0]==='alone'),kind)}
 // The leader shoots at whoever follows.
 const b=road(2);b.hand(0,'band');const at=b.cars[0].state;b.cars[1].state[1]=at[1]+6*Math.sin(at[3]);b.cars[1].state[2]=at[2]+6*Math.cos(at[3]);b.step();b.use(0);b.step(400);assert.ok(b.fx(1).bump)
})
test('no hits before a stunt, after the flag, or twice in a row',()=>{
 assert.ok(safeZone(2,60));assert.ok(!safeZone(2,120))
 const t=road(2);t.hand(0,'zapper');assert.ok(!t.use(0),'nobody is ahead');assert.equal(t.fx(1).tiny,undefined);assert.ok(!t.fx(0).nitro)
 t.hand(1,'zapper');t.cars[0].done=true;t.step();assert.ok(t.use(1));assert.equal(t.of(0).fx.tiny,undefined);assert.ok(t.fx(1).nitro,'the last one on the road')
 const u=road(2);u.hand(1,'mouse');u.use(1);u.step(3000);const hits=()=>u.news.filter(n=>n[0]==='hit').length;assert.equal(hits(),1)
 u.hand(1,'mouse');u.of(0).safe=Infinity;u.use(1);u.step(1500);assert.equal(hits(),1)
})

test('a car that was hit again and again gets a longer rest each time, until it is forgotten',()=>{
 const t=road(2),rests=[]
 const hit=()=>{t.of(0).safe=0;t.items.cars.get(t.cars[0]).fx={};const n=t.news.length;t.hand(1,'horn');t.put(1,56);t.step();t.use(1);t.step();assert.ok(t.news.slice(n).some(e=>e[0]==='hit'));return t.of(0).safe}
 for(let i=0;i<4;i++){const before=t.of(0).struck,safe=hit();rests.push(safe-t.of(0).struck);assert.ok(t.of(0).struck>before)}
 assert.ok(rests[1]>rests[0]+1000&&rests[2]>rests[1]+1000&&rests[3]>=rests[2]);assert.ok(rests[3]<rests[0]+6100)
 t.step(70000);const later=hit();assert.ok(Math.abs(later-t.of(0).struck-rests[0])<100)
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
 const boost=pad(index);boost.run(6);boost.effects.set({lipo:1600});const fast=boost.run(1.5);assert.ok(fast>top*1.22&&fast<top*1.65,'boost '+fast/top);assert.ok(boost.run(4)<top*1.1)
 for(const [name,most] of [['spin',.75],['bump',.85],['toss',.75],['held',.6],['flat',.7],['tiny',1.02]]){
   const t=pad(index);t.run(6);t.effects.set({[name]:LAST[name]*1000});const slow=t.run(LAST[name]-.1),x=t.sim.p.x
   assert.ok(slow<top*most,name+' leaves '+(slow/top).toFixed(2)+' of the speed')
   // The spin is only drawn: the car keeps its line and the driver the view.
   assert.ok(Math.abs(Math.atan2(Math.sin(t.sim.yaw),Math.cos(t.sim.yaw)))<.2,name+' turns it round');assert.ok(Math.abs(x)<2)
   t.run(2.5);assert.ok(upright(t),name+' tips it over')
 }
})
test('nothing changes without an effect',()=>{
 const a=pad(7),b=pad(7);a.run(2);for(let i=0;i<2/STEP;i++)b.sim.step(1,0,false,false,undefined,0,0)
 assert.deepEqual(a.sim.p.toArray(),b.sim.p.toArray())
})

test('hits are drawn as whole turns that end where they began',()=>{
 for(const name of ['spin','bump','toss','flat','tiny','held'])for(let left=LAST[name]*.999;left>0;left-=.01){
   const t=tumble({[name]:left});for(const k in t)assert.ok(Number.isFinite(t[k]),name+' '+k)
   assert.ok(t.wide>0&&t.high>0&&t.long>0&&t.lift>=-.01,name)
 }
 for(const name of ['spin','bump','toss']){const t=tumble({[name]:.004});for(const k of ['yaw','pitch','roll'])assert.ok(Math.abs(Math.sin(t[k]))<.1&&Math.cos(t[k])>.9,name+' '+k+' '+t[k]);assert.ok(t.lift<.3)}
 assert.deepEqual(tumble({}),{yaw:0,pitch:0,roll:0,lift:0,wide:1,high:1,long:1})
 // A driver in front shrinks for a shorter time, yet never in one step.
 assert.equal(tumble({tiny:2.5},false,0).wide,1);assert.ok(tumble({tiny:2.5},false,1).wide<.7)
})
test('a rocket follows the road by itself on every track',()=>{
 for(const course of [0,1,2,4,5]){
   const track=tracks[course],height=course===2?(x,z,y)=>playHeight(x,z,y):ground(course),model=raceTune(tune(vehicles[7],[])),sim=new (driverOf(model))(height,model),effects=createEffects(),s=roadSpot(track,20),tracker=new Tracker(track)
   sim.reset(s.x,s.z,s.a);if(s.y!==undefined)sim.p.y=s.y-.5
   effects.set({rocket:4200});let far=0,last=tracker.find(sim.p).distance
   for(let i=0;i<4.1/STEP;i++){assert.ok(effects.flying);effects.fly(sim,STEP,track,height);effects.after(sim,STEP)
     const p=tracker.find(sim.p);far+=((p.distance-last+track.length*1.5)%track.length)-track.length/2;last=p.distance
     assert.ok(tracker.off<3,track.name+' '+tracker.off);assert.ok(sim.p.y>height(sim.p.x,sim.p.z,sim.p.y+.5)-.1,track.name+' under the road')}
   assert.ok(far>90,track.name+' '+far)
 }
})

// ---- What crosses the race tracks by itself ----------------------------------------------------
for(const [course,list] of hazards.entries())if(list)test('what crosses '+tracks[course].name+' leaves a way past and stays clear of boxes, pads and jumps',()=>{
 const {layout,pads,length}=tracks[course],apart=(a,b)=>Math.abs(((a-b)%length+length*1.5)%length-length/2)
 for(const h of list.filter(h=>!h.cut)){
   for(const b of tracks[course].boxes)assert.ok(apart(h.distance,b[0])>8,h.kind+' '+h.distance+' box '+b[0])
   for(const p of pads)assert.ok(apart(h.distance,p[0])>6,h.kind+' '+h.distance+' pad '+p[0])
   assert.ok(apart(h.distance,0)>60,'clear of the start');assert.ok(!safeZone(course,h.distance))
   // Level for a while: seen in time, and nobody flies over it.
   for(let d=-12;d<8;d+=2){const p=layout.beside(h.distance+d).p,q=layout.beside(h.distance+d+2).p;assert.ok(Math.abs(q.lift-p.lift)<.75,h.kind+' '+h.distance)}
 }
 let free=0,n=0,last=null
 for(let t=0;t<120;t+=.05){
   for(const h of list){
     const at=hazardAt(h,t,{})
     // A train may come from far beyond the barrier, out of a tunnel.
     if(!h.long||at.side>-h.p.left&&at.side<h.p.right)assert.ok(Math.abs(at.y-layout.ground(at.x,at.z))<(at.up?9:.6),h.kind+' stands on the road')
     if(at.here&&!['blow','pass'].includes(h.move))assert.ok(at.side>-h.p.left&&at.side<h.p.right)
     // A car's width and more is open on one side, always.
     // On a second road it may fill the way: the lap itself goes past.
     if(h.cut)continue
     // A train closes the road, so it has to leave gaps in time instead.
     if(h.long){let open=0;for(let u=0;u<1;u+=.02)if(!hazardAt(h,t+u*h.every,{}).here)open++;assert.ok(open>=18,h.kind+' leaves no gap');continue}
     n++;if(!at.here||at.side-h.radius+h.p.half>2.6||h.p.half-at.side-h.radius>2.6)free++
   }
   last=t
 }
 assert.equal(free,n)
})
test('hazards move in every way, and the length of a train counts',()=>{
 const {layout}=tracks[5],p=layout.path[60],base={id:0,kind:'x',radius:1,long:0,high:1.5,every:10,from:0,p,level:layout.level,path:layout.path,length:layout.length}
 const seen=(move,more={})=>{const h={...base,move,...more};return Array.from({length:201},(_,i)=>({...hazardAt(h,i*.05,{})}))}
 assert.deepEqual(Object.keys(MOVES),['cross','blow','pass','along','swing','burst'])
 // Where it says it goes is where it is a moment later.
 for(const [move,more] of [['cross'],['pass',{way:-1,long:5}],['along',{run:50}],['along',{run:-60,once:true}],['swing',{rope:10,wide:7}]]){
   const list=seen(move,more)
   for(let i=0;i<199;i++){const a=list[i],b=list[i+1];if(!a.here||!b.here||a.pace<1)continue
     const gone=Math.hypot(b.x-a.x,b.z-a.z);assert.ok(Math.abs(gone-a.pace*.05)<.12,move+' '+gone+' '+a.pace*.05)
     assert.ok(((b.x-a.x)*a.dx+(b.z-a.z)*a.dz)/gone>.9,move+' faces its way')}
 }
 const burst=seen('burst',{warn:1,last:1.5})
 assert.ok(Math.abs(burst.filter(a=>a.here).length-30.5)<1);assert.ok(burst[160].warn>0&&!burst[160].here);assert.equal(burst[100].warn,0)
 const h={...base,move:'pass',long:6},at=hazardAt(h,2.5,{}),q=nearest(h,at,at.x+at.dx*5,at.z+at.dz*5)
 assert.ok(Math.hypot(q.x-at.x-at.dx*5,q.z-at.z-at.dz*5)<1e-6);assert.ok(Math.abs(Math.hypot(nearest(h,at,at.x+at.dx*50,at.z+at.dz*50).x-at.x,nearest(h,at,at.x+at.dx*50,at.z+at.dz*50).z-at.z)-6)<1e-6)
})
test('a throw into the air goes up once, high enough for a stunt and not over the barriers',()=>{
 const fx=createEffects(),sim={v:{x:0,y:0,z:-15}}
 fx.set({launch:1300});fx.before(sim);const up=sim.v.y;assert.ok(up**2/19.62>2.4&&up**2/19.62<3.2)
 sim.v.y=2;fx.set({launch:1200});fx.before(sim);assert.equal(sim.v.y,2);assert.equal(fx.lost,false)
})
test('an orange spins whoever it meets, bubble wrap takes it, and without items there is none',()=>{
 const course=hazards.findIndex(list=>list?.some(h=>h.kind==='orange')),h=hazards[course].find(h=>h.kind==='orange'),t=road(2,{course});t.put(0,20);t.put(1,30);t.step()
 // Wait where it comes by.
 const side=hazardAt(h,h.every*(.25-h.from+1),{}).side
 t.put(0,h.distance,side);t.step(h.every*1000)
 const hit=t.news.filter(n=>n[0]==='hit');assert.ok(hit.length===1||hit.length===2,'there and back');assert.deepEqual(hit[0].slice(1,4),[1,'orange',0])
 t.items.cars.get(t.cars[0]).fx.wrap=Infinity;t.items.cars.get(t.cars[0]).safe=0;t.news.length=0;t.step(h.every*1000);assert.ok(t.news.some(n=>n[0]==='block'&&n[2]==='orange'))
 const off=createItems({course,pace:18,open:false});off.step(t.cars,5,.03);assert.equal(off.roam(9000),null);assert.equal(off.report(9000).roam,undefined)
 assert.deepEqual(t.items.report(t.items.now??0,true).roam.length,2)
})

// ---- Whole races --------------------------------------------------------------------------
// The race cars and the trucks of the Race Circuit, apart.
const fields=[true,false].map(road=>({name:road?'race cars':'trucks',cars:cups[0].cars.filter(i=>!!vehicles[i].road===road)}))
for(const [n,[cup,course,level]] of [[0,5,2],[0,4,1],[0,0,2],[0,2,1],[1,5,2],[1,4,1],[1,0,0]].entries())if(!only||only.includes(n))
test('computer drivers race '+tracks[course].name+' with '+fields[cup].name+' and items',()=>{
 const bots=recruit(8,fields[cup].cars,{names:[],cars:[]},seeded(5)).map((b,i)=>({...b,id:i+1,slot:i}))
 const f=createField({course,laps:1,level,bots}),items=createItems({course,level,pace:18,random:seeded(8)}),cars=bots.map(b=>({id:b.id,bot:true,passed:0,done:false}))
 const count={},hits={};let now=1e6
 f.go()
 for(let i=0;i<210/STEP&&f.field.some(c=>c.time===null);i++){
   if(i%6===0){
     const rows=f.rows();now+=1000/30
     cars.forEach((c,k)=>Object.assign(c,{state:rows[k],passed:f.field[k].passed,done:f.field[k].time!==null}))
     items.step(cars,now,1/30)
     const r=items.report(now)
     for(const e of r?.news??[]){if(e[0]==='use')count[e[2]]=(count[e[2]]??0)+1;if(e[0]==='hit')hits[e[2]]=(hits[e[2]]??0)+1}
     if(r?.cars)f.items(Object.fromEntries(cars.map(c=>[c.id,r.cars[c.id]?.fx??{}])),items.drops.map(d=>[d.id,d.kind,d.x,d.level,d.z]),cars.filter(c=>items.cars.get(c)?.fx.monster).map(c=>c.id),Object.fromEntries(cars.map(c=>[c.id,r.cars[c.id]?.cogs??0])),items.roam(now))
   }
   f.step()
 }
 console.log(tracks[course].name,'used',JSON.stringify(count),'hits',JSON.stringify(hits),'times',f.field.map(c=>c.time?.toFixed(0)+(c.recoveries?'r'+c.recoveries:'')).join(' '))
 for(const c of f.field){assert.ok(c.time!==null,c.name+' finished');assert.ok(c.recoveries<=(course===2?8:5),c.name+' recovered '+c.recoveries+' times')}
 assert.ok(Object.values(count).reduce((a,b)=>a+b,0)>=8,'items get used')
})

// ---- The room --------------------------------------------------------------------------------
test('the host can switch items off, and a race with them tells everyone',()=>{
 let time=1e6;const on=cups[0].races[0].course,r={course:on,drivers:new Set()},race=createRace(r,{now:()=>time,move:c=>{r.course=c}})
 const join=id=>{const s={id,name:'D'+id,state:null,lastUpdate:0};r.drivers.add(s);race.join(s,'seat-token-'+id);return s},a=join(1),b=join(2)
 race.message(b,{items:false});assert.equal(race.snapshot().items,true)
 const start=()=>{for(const s of [a,b])race.message(s,{setup:[0,0,0,0],ready:true});for(const s of [a,b])race.message(s,{loaded:true});time+=30;race.tick();time+=TIMES.count;race.tick();assert.equal(race.phase,'race')}
 start();const spot=boxes[on][1],state=Array(54).fill(0);state[1]=spot.x;state[2]=spot.z;a.state=state
 time+=33;const news=race.things();assert.deepEqual(news.gone,[1]);assert.ok(news.cars[1].item)
 race.message(a,{use:true});assert.ok(race.allThings.cars[1].item,'not before the parcel is open')
 // Purple sparks reach the others, nonsense does not.
 race.message(a,{look:[4,1,1]});race.message(a,{look:[9,0,0]});time+=33;race.things();assert.deepEqual(race.allThings.cars[1].look,[4,1,1])
 const c=join(3);race.message(c,{use:true});assert.ok(race.allThings.gone.length)
 const off=createRace({course:on,drivers:new Set([a])},{now:()=>time,move(){}});off.join(a,'seat-token-9');off.message(a,{items:false,setup:[0,0,0,0],ready:true})
 assert.equal(off.snapshot().items,false);
 off.message(a,{loaded:true});time+=30;off.tick();time+=TIMES.count;off.tick();assert.equal(off.phase,'race')
 // Cogs stay, boxes do not.
 const wheel=cogs[on][0];a.state=Object.assign(Array(54).fill(0),{1:boxes[on][1].x,2:boxes[on][1].z});time+=33;assert.deepEqual(off.things().gone,[])
 a.state=Object.assign(Array(54).fill(0),{1:wheel.x,2:wheel.z,52:1});time+=33;const rest=off.things();assert.deepEqual(rest.cogs,[0]);assert.equal(rest.cars[1].cogs,1);assert.equal(rest.cars[1].item,undefined)
})

// ---- Hits at the moment of touch ---------------------------------------------------
test('a hit counts at the bodywork, for every speed and whichever way the car points',()=>{
 const body={long:1.6,wide:.7},o={x:0,z:0}
 for(const yaw of [0,.7,2,-1.4]){
   const nose={x:-Math.sin(yaw)*3,z:-Math.cos(yaw)*3},side={x:Math.cos(yaw)*3,z:-Math.sin(yaw)*3}
   assert.ok(Math.abs(gapOf(o,o,yaw,body,nose)-1.4)<1e-9);assert.ok(Math.abs(gapOf(o,o,yaw,body,side)-2.3)<1e-9)
 }
 // A shot that is in front at one look and behind at the next went through the car.
 assert.equal(gapOf(o,o,0,body,{x:0,z:-9},{x:0,z:9}),0)
 // So did a car that drove over a trap, or met a shot half way.
 assert.equal(gapOf({x:0,z:5},{x:0,z:-5},0,body,o),0);assert.equal(gapOf({x:0,z:4},o,0,body,{x:0,z:-4},o),0)
 assert.ok(gapOf({x:0,z:5},{x:0,z:-5},0,body,{x:3,z:0})>2.2)
 for(const v of vehicles.keys()){const b=bodyOf(v);assert.ok(b.long>.8&&b.long<2.2&&b.wide>.1&&b.wide<1.4,vehicles[v].id)}
})
test('a trap gets a car at its nose, not at its middle',()=>{
 const t=road(2);t.put(0,60);t.put(1,40);t.hand(0,'peel');t.use(0);const d=t.items.drops[0];t.put(0,120);t.step(1000)
 const at=tracks[1].path.reduce((a,p)=>Math.hypot(p.x-d.x,p.z-d.z)<Math.hypot(a.x-d.x,a.z-d.z)?p:a).distance
 const far=bodyOf(0).long+REACHES.peel;t.of(1).safe=0
 t.put(1,at-far-.8);t.step();assert.equal(t.fx(1).spin,undefined);t.put(1,at-far+.5);t.step();assert.ok(t.fx(1).spin)
})
test('a browser that watches decides about its own car, and only near what it names',()=>{
 const t=road(2),clock=()=>t.of(1).now;t.put(0,60);t.put(1,40);t.hand(0,'peel');t.use(0);t.put(0,120);t.step(1000)
 const d=t.items.drops[0],car=t.cars[1];t.of(1).safe=0;car.sees=Infinity
 Object.assign(car.state,{1:d.x,2:d.z});t.step(99);assert.equal(t.fx(1).spin,undefined,'the server waits for the browser')
 assert.ok(t.items.touch(car,'drop',d.id,clock()))
 t.step();assert.ok(t.fx(1).spin);assert.equal(t.items.drops.length,0);assert.ok(t.last.cars[2].rest>1000)
 for(const [what,id] of [['drop',d.id],['mover',999],['wild',0],['trail',1],['trail',2],['no',1]])assert.equal(t.items.touch(car,what,id,clock()),false,what)
 // Asleep: the server looks again.
 car.sees=0;t.hand(0,'peel');t.put(0,60);t.step();t.use(0);const e=t.items.drops.at(-1);t.put(0,130);t.step(1000);t.of(1).safe=0;Object.assign(car.state,{1:e.x,2:e.z});t.step();assert.ok(t.fx(1).spin)
 // Too far away to be true.
 t.hand(0,'peel');t.put(0,60);t.step();t.use(0);const f=t.items.drops.at(-1);t.put(1,250);t.step();t.of(1).safe=0;assert.equal(t.items.touch(car,'drop',f.id,clock()),false)
})
test('a hit that this browser saw first is not started again by the server',()=>{
 const fx=createEffects(),sim={v:{length:()=>0},p:{},air:false};fx.begin('nitro');fx.knock('spin');assert.ok(fx.on('spin')&&!fx.on('nitro'))
 for(let i=0;i<18;i++)fx.soar(sim,1/180)
 const left=fx.left.spin
 // Old news first: it knows nothing of the hit yet.
 fx.set({nitro:400});assert.ok(fx.on('spin')&&!fx.on('nitro'))
 fx.set({spin:LAST.spin*1000});assert.ok(Math.abs(fx.left.spin-left)<1e-9)
 fx.set({wrap:9000});fx.pop();fx.set({wrap:8000});assert.ok(!fx.on('wrap')&&fx.on('nitro'))
})
