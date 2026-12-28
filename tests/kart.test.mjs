// Race handling: drifts, boosts, starts, tricks, slipstreams and boost pads.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createKart,TIERS,ROCKET,DRAFT,pads,COGS} from '../ridgeline/app/kart.js'
import {createField} from '../ridgeline/app/bots.js'
import {cups,tracks,raceTune,raceBias,Tracker,roadSpot} from '../ridgeline/app/race.js'
import {safeZone} from '../ridgeline/app/items.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {STEP} from '../ridgeline/app/physics.js'
const flat=()=>0,wheeled=cups.filter(c=>!c.air).flatMap(c=>c.cars)
function drive(index,parts){
 const model=raceTune(tune(vehicles[index],[]),parts),sim=new (driverOf(model))(flat,model),kart=createKart()
 sim.reset(0,0,0)
 const t={sim,kart,news:[],up:1,turned:0,speed:()=>Math.hypot(sim.v.x,sim.v.z),run(seconds,input={},rest={}){
   const c={gas:1,steering:0,brake:false,...input}
   for(let i=0;i<seconds/STEP;i++){
     t.turned+=sim.omega.y*STEP
     const d=kart.controls(sim,c);sim.power=sim.hold=1;kart.before(sim);sim.step(d.gas,d.steering,d.brake,false,undefined,d.airPitch??0,d.airRoll??0);kart.after(sim,STEP,{c,height:flat,...rest})
     t.up=Math.min(t.up,1-2*(sim.q.x**2+sim.q.z**2));t.news.push(...kart.news())
   }
   assert.ok(Number.isFinite(sim.p.lengthSq()+sim.q.lengthSq()+sim.v.lengthSq()));return t.speed()}}
 return t
}
for(const index of wheeled)test('the '+vehicles[index].id+' drifts, charges three boosts and stays on its wheels',()=>{
 const t=drive(index),top=t.run(6)
 t.run(.4,{steering:1,brake:true});assert.ok(t.kart.drifting);assert.equal(t.kart.tier,0)
 t.turned=0;t.run(2.6,{steering:1,brake:true});assert.equal(t.kart.tier,3);assert.ok(t.turned>2,'turns');assert.ok(t.speed()>top*.7,'keeps its speed '+t.speed()/top)
 assert.deepEqual(t.news.filter(n=>n[0]==='spark').map(n=>n[1]),[1,2,3])
 t.run(.8);assert.ok(t.news.some(n=>n[0]==='boost'&&n[1]==='drift3'));assert.ok(t.speed()>top*1.15,'boost '+t.speed()/top)
 // Out of the slide, straight ahead.
 const way=Math.atan2(-t.sim.v.x,-t.sim.v.z);assert.ok(Math.abs(Math.atan2(Math.sin(way-t.sim.yaw),Math.cos(way-t.sim.yaw)))<.15)
 t.run(3);assert.ok(t.speed()<top*1.1);t.run(1.5,{steering:-1});assert.ok(t.up>(t.sim.model.bike?.3:.6),'leans to '+t.up)
})
test('after a drift every car and truck goes straight as soon as the wheel is straight',()=>{
 for(const index of wheeled.filter(i=>!vehicles[i].bike))for(const [first,then] of [[1.4,-1],[1.2,1]]){
   const t=drive(index);t.run(5);t.run(first,{steering:1,brake:true});t.run(.5,{steering:then})
   t.run(.6);t.turned=0;t.run(2);assert.ok(Math.abs(t.turned)<.35,vehicles[index].id+' went on turning by '+t.turned);assert.ok(Math.abs(t.sim.omega.y)<.2)
 }
})
test('after big air every car dips once and stays down, but the next ramp still throws it',()=>{
 for(const index of wheeled)for(const up of [6,10]){
   const t=drive(index);t.run(4);const ride=t.sim.p.y;t.sim.v.y=up;let down=0
   for(let i=0;i<500;i++){t.run(STEP);const on=t.sim.wheels.some(w=>w.load>0);if(i>90&&on)down||=i;if(down&&i>down+30){assert.ok(t.sim.p.y-ride<.12,vehicles[index].id+' hops '+(t.sim.p.y-ride))}}
 }
 // Down on a ramp's foot: up it goes and off.
 const t=drive(3),hill=(x,z)=>{const d=-z-from;return d<0||d>9?0:d*.35};let from=1e9,top=0
 t.run(4);t.sim.v.y=5;t.run(.6);from=-t.sim.p.z+8;t.sim.height=hill
 for(let i=0;i<400;i++){t.run(STEP,{},{height:hill});top=Math.max(top,t.sim.p.y)}
 assert.ok(top>3.4,'flies off the ramp '+top)
})
test('a short drift gives nothing, and the drift button never brakes',()=>{
 const t=drive(7),top=t.run(6);t.run(.4,{steering:1,brake:true});t.run(.1);assert.ok(!t.news.some(n=>n[0]==='boost'))
 assert.ok(t.run(1,{brake:true})>top*.95)
})
test('the start: right on time, too late and too early',()=>{
 const start=(press,release=-1)=>{const k=createKart();for(let left=4;left>0;left-=.01)k.ready(left<press&&left>release?1:0,left);k.go();return k}
 const good=start((ROCKET[0]+ROCKET[1])/2);assert.deepEqual(good.news()[0].slice(0,2),['boost','rocket']);assert.ok(good.boosting)
 assert.equal(start(.6).news()[0][1],'start');assert.deepEqual(start(2.6).news(),[['stall']]);assert.ok(start(2.6).stalled)
 assert.deepEqual(start(1.5,.5).news(),[],'let go again');assert.deepEqual(start(0).news(),[])
 const t=drive(3),plain=drive(3);t.kart.ready(1,1.5);t.kart.go();t.run(1);plain.run(1);assert.ok(t.speed()>plain.speed()*1.15)
})
test('a trick in the air boosts on landing, and the car lands level',()=>{
 const t=drive(6);t.run(5);t.sim.v.y=7;t.run(.15);t.run(.02,{brake:true});assert.ok([3,4].includes(t.kart.look[2]));t.run(.3,{airPitch:1,airRoll:1});assert.ok(1-2*(t.sim.q.x**2+t.sim.q.z**2)<.97,'the stick tilts it')
 t.run(1.2,{airPitch:1,airRoll:1});assert.ok(t.news.some(n=>n[0]==='land'));assert.ok(t.news.some(n=>n[0]==='boost'&&n[1]==='trick'));t.run(1);assert.ok(1-2*(t.sim.q.x**2+t.sim.q.z**2)>.9)
})
test('a jump can be steered a little in the air',()=>{
 for(const index of [7,9,6])for(const steering of [-1,0,1]){
   const t=drive(index);t.run(5);t.sim.v.y=6;t.run(.05);const from=Math.atan2(-t.sim.v.x,-t.sim.v.z);t.run(.8,{steering})
   const by=Math.atan2(-t.sim.v.x,-t.sim.v.z)-from;assert.ok(!t.sim.wheels.some(w=>w.load>0));assert.ok(steering?by*steering>.2&&by*steering<.5:Math.abs(by)<.03,vehicles[index].id+' '+steering+': '+by)
 }
})
test('the stick picks the stunt',()=>{
 for(const [steering,kind] of [[1,2],[-1,1]]){const t=drive(7);t.run(5);t.sim.v.y=7;t.run(.15);t.run(.02,{brake:true,steering});assert.equal(t.kart.look[2],kind)}
})
test('no car stays stuck on its belly in the Backyard mud',()=>{
 for(const car of [6,...cups[0].cars.slice(-2)]){
   const f=createField({course:4,laps:1,level:1,bots:[{id:1,car,skill:.5,slot:0,name:'A',settings:Array(26).fill(0)}]}),c=f.field[0];f.go();for(let i=0;i<90;i++)f.step()
   for(const d of [188,194,200]){const s=roadSpot(tracks[4],d);c.sim.reset(s.x,s.z,s.a);c.kart.clear();c.tracker.lost=true;const from=c.sim.p.clone();for(let i=0;i<4/STEP&&c.sim.p.distanceTo(from)<9;i++)f.step();assert.ok(c.sim.p.distanceTo(from)>=9,vehicles[car].id+' at '+d)}
 }
})
test('low over a bump the button gets a drift ready instead of a stunt',()=>{
 // A bump throws the car up a little: no stunt, and it lands sliding.
 for(const up of [1.5,2.5,3.5]){
   const t=drive(7);t.run(5);t.sim.v.y=up;t.run(.05);assert.ok(!t.sim.wheels.some(w=>w.load>0),'in the air')
   t.run(.6,{brake:true,steering:1});assert.ok(!t.news.some(n=>n[0]==='trick'),'no stunt at '+up);assert.ok(t.kart.drifting,'drifts at '+up)
 }
 // A real jump: a stunt at the top, and a drift ready just before the landing.
 const t=drive(7);t.run(5);t.sim.v.y=6;t.run(.3);assert.ok(t.kart.airborne)
 t.run(.75);assert.ok(!t.kart.airborne&&!t.sim.wheels.some(w=>w.load>0));t.run(.4,{brake:true,steering:-1});assert.ok(!t.news.some(n=>n[0]==='trick'));assert.ok(t.kart.drifting)
})
test('a slide follows the stick: tight, wide or nearly straight, at full speed',()=>{
 for(const index of wheeled){
   const turn=stick=>{const t=drive(index),top=t.run(5);t.run(.3,{steering:1,brake:true});const way=()=>Math.atan2(-t.sim.v.x,-t.sim.v.z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));let last=way(),sum=0,slip=0
     for(let i=0;i<12;i++){t.run(.1,{steering:stick,brake:true});const now=way();sum+=wrap(now-last);last=now;slip=wrap(t.sim.yaw-now)}
     assert.ok(t.speed()>top*.95,vehicles[index].id+' keeps its speed');assert.ok(slip>.2,vehicles[index].id+' hangs its tail out '+slip);return sum}
   const [out,middle,into]=[-1,0,1].map(turn)
   assert.ok(out>0&&middle>out*1.4&&into>middle*1.5,vehicles[index].id+' '+[out,middle,into])
 }
})
test('a drift starts on the line the car is on, even with the stick held over',()=>{
 for(const index of wheeled){
   const turn=(seconds,brake)=>{const t=drive(index);t.run(5);const x=t.sim.p.x;t.run(seconds,{steering:1,brake});return [Math.abs(Math.atan2(-t.sim.v.x,-t.sim.v.z)),Math.abs(t.sim.p.x-x),t]}
   const name=vehicles[index].id,[early,aside,t]=turn(.5,true)
   assert.ok(t.kart.drifting);assert.ok(early>.15&&early<.65,name+' turns '+early+' at first');assert.ok(aside<2.5,name+' goes '+aside+' sideways')
   // Held, it gets tight after all.
   assert.ok(turn(2,true)[0]>1.9||turn(1.5,true)[0]>1.3,name+' tightens')
 }
})
test('a car on its roof is back on its wheels within a second',()=>{
 for(const index of wheeled){const t=drive(index);t.sim.q.setFromAxisAngle({x:0,y:0,z:1},Math.PI);t.sim.p.y=1.2;t.run(1);assert.ok(1-2*(t.sim.q.x**2+t.sim.q.z**2)>.85,vehicles[index].id)}
})
test('close behind another car, a slipstream builds up',()=>{
 const t=drive(3);t.run(5);const o={p:t.sim.p.clone(),v:t.sim.v};const follow=(seconds,gap=6)=>{for(let i=0;i<seconds*10-.5;i++){o.p.copy(t.sim.p);o.p.z-=gap;t.run(.1,{},{others:[o]})}},boosts=()=>t.news.filter(n=>n[0]==='boost'&&n[1]==='draft').length
 follow(2);assert.ok(t.kart.towed);assert.equal(boosts(),0,'not yet after two seconds');assert.ok(t.kart.drafting>.6)
 // A short slip out of line costs nothing, a long one does.
 const before=t.kart.drafting;t.run(.2);assert.equal(t.kart.drafting,before)
 follow(1);assert.equal(boosts(),1);assert.ok(t.kart.boosting)
 follow(.8);assert.equal(t.kart.drafting,0,'waits for the boost to end');t.run(2)
 follow(1.5);t.run(DRAFT.grace+DRAFT.fade);assert.equal(t.kart.drafting,0);assert.ok(!t.kart.towed)
 follow(3,DRAFT.far+2);assert.equal(t.kart.drafting,0,'too far back');assert.equal(boosts(),1)
})
test('cogs and being far behind raise the top speed a little',()=>{
 const a=drive(7),b=drive(7);b.kart.cogs=COGS;b.kart.catchup=.08;const x=a.run(8),y=b.run(8);assert.ok(y>x*1.06&&y<x*1.25,'by '+y/x)
})
test('a cog gives a little push at once',()=>{
 const t=drive(3);t.run(6);const v=t.speed();t.kart.cogs=1;t.run(.03);assert.ok(t.speed()>v+.3&&t.speed()<v*1.08,`${v} to ${t.speed()}`)
})
test('boost pads lie on the road, clear of stunts',()=>{
 for(const [course,list] of pads.entries())for(const p of list??[]){
   const t=new Tracker(tracks[course]);t.find({x:p.x,z:p.z,y:p.y??0});assert.ok(t.off<(tracks[course].layout?tracks[course].path[t.at].half-1:2.5),tracks[course].name);if(course!==2)assert.ok(!safeZone(course,p.d))
 }
})
for(const index of wheeled)test('the '+vehicles[index].id+' keeps its speed over a big drop',()=>{
 const t=drive(index);t.run(6);t.sim.p.y+=9;t.run(1.2);const before=t.speed()
 let least=before;for(let i=0;i<20;i++){t.run(.05);if(t.sim.wheels.some(w=>w.load>0))least=Math.min(least,t.speed())}
 assert.ok(t.speed()>before*.88,`${before} to ${t.speed()}`);assert.ok(least>before*.5,`down to ${least}`)
})
test('hitting the brake on landing still brakes',()=>{
 const t=drive(3);t.run(6);t.sim.p.y+=9;t.run(1.2);const before=t.speed();t.run(1.2,{gas:-1});assert.ok(t.speed()<before*.7)
})
// Seconds from a stop to 90% of top speed.
function climb(index,parts,start){
 const top=drive(index,parts).run(8),t=drive(index,parts);t.run(.05);if(start)t.kart.boost(start)
 for(let at=.05;at<4;at+=.05){if(t.speed()>top*.9)return at;t.run(.05)}
 return 4
}
test('every car and truck takes its time to top speed, and a boost cuts it short',()=>{
 for(const index of wheeled){
   const time=climb(index);assert.ok(time>1.4&&time<2,vehicles[index].id+' in '+time)
   const quick=climb(index,null,1.5);assert.ok(quick<.75,vehicles[index].id+' with a boost in '+quick)
 }
})
test('launch parts shorten the climb and lengthen boosts',()=>{
 // Two reels that add launch, against two that take it away.
 for(const index of [3,13])for(let j=0;j<216;j++){
   const build=[0,j%6,Math.floor(j/6)%6,Math.floor(j/36)],points=raceBias(build,vehicles[index])[1]
   if(points!==2)continue
   const plain=climb(index),quick=climb(index,build);assert.ok(plain-quick>.15,`${plain} to ${quick}`)
   const last=parts=>{const t=drive(index,parts);t.run(1);t.kart.boost(1);let n=0;while(t.kart.boosting){t.run(STEP);n++}return n*STEP}
   assert.ok(last(build)>last()*1.1);break
 }
})
test('every car and truck takes the same bend at full steering, and a tighter one in a slide',()=>{
 for(const index of wheeled){
   const bend=input=>{const t=drive(index);t.run(6);if(input.brake)t.run(1.4,input);else t.run(1,input);let way=0,turn=0,last=null
     for(let i=0;i<180;i++){t.run(STEP,input);way+=t.speed()*STEP;const a=Math.atan2(-t.sim.v.x,-t.sim.v.z);if(last!==null)turn+=Math.abs(Math.atan2(Math.sin(a-last),Math.cos(a-last)));last=a}
     return way/turn}
   const plain=bend({steering:1}),slide=bend({steering:1,brake:true})
   assert.ok(plain>9.5&&plain<15.5,vehicles[index].id+' turns in '+plain);assert.ok(slide<plain,vehicles[index].id+' slides in '+slide)
 }
})
test('the drift button held on a straight winds up a leap with a boost',()=>{
 for(const index of wheeled){
   const t=drive(index);t.run(5);const ride=t.sim.p.y;t.run(1.3,{brake:true});assert.equal(t.kart.look[0],2);assert.ok(!t.kart.drifting)
   let high=0;for(let i=0;i<80;i++){t.run(STEP);high=Math.max(high,t.sim.p.y-ride);assert.equal(t.kart.look[2],5)}
   assert.ok(high>.4&&high<1.2,vehicles[index].id+' leaps '+high);t.run(1)
   assert.ok(t.news.some(n=>n[0]==='boost'&&n[1]==='leap'));assert.equal(t.kart.look[2],0)
 }
 // A short press is only a hop, and steering makes it a slide that keeps the charge.
 const t=drive(3);t.run(5);t.run(.5,{brake:true});t.run(1);assert.ok(!t.news.some(n=>n[0]==='leap'))
 t.run(1.8,{brake:true});t.run(.1,{brake:true,steering:1});assert.ok(t.kart.drifting);assert.equal(t.kart.tier,1)
})
test('loose ground slows a car, but not during a boost from an item',()=>{
 const course=tracks.findIndex(t=>t?.layout?.rough),{path,layout}=tracks[course]
 let spot=null;for(const p of path)for(const side of [-1,1])for(let d=3;d<16&&!spot;d+=.5){const x=p.x-p.dz*side*d,z=p.z+p.dx*side*d;if(layout.rough(x,z))spot={x,z}}
 const pace=power=>{const t=drive(3);t.kart.set(course);t.run(5);for(let i=0;i<60;i++){t.sim.p.x=spot.x;t.sim.p.z=spot.z;const c={gas:1,steering:0,brake:false},d=t.kart.controls(t.sim,c);t.sim.power=power;t.sim.hold=1;t.kart.before(t.sim);t.sim.step(d.gas,0,false,false);t.kart.after(t.sim,STEP,{c,height:flat})}return t.speed()}
 assert.ok(pace(1)<13);assert.ok(pace(1.45)>16)
})
test('edge help bends a player back onto the road, but not out of a short cut',()=>{
 const course=5,{layout}=tracks[course],{path}=layout,n=path.length
 // The middle of a straight: hardly any bend for the next 40 units.
 const at=path.findIndex((p,i)=>{const q=path[(i+Math.round(40*n/layout.length))%n];return p.dx*q.dx+p.dz*q.dz>.9995}),p=path[at]
 const run=(edge,{bot=false,boost=0,steering=0}={})=>{
   const t=drive(3);t.run(5);t.kart.set(course,bot);t.kart.edge=edge
   const yaw=Math.atan2(-p.dx,-p.dz)+.4,v=t.speed();t.sim.reset(p.x,p.z,yaw);t.sim.v.set(-Math.sin(yaw)*v,0,-Math.cos(yaw)*v);t.sim.drive=v
   if(boost)t.kart.boost(boost);let off=false
   for(let i=0;i<330;i++){t.run(STEP,{steering});off||=layout.rough(t.sim.p.x,t.sim.p.z)}
   return off
 }
 assert.ok(run(false),'runs off without it');assert.ok(!run(true),'stays on with it')
 assert.ok(run(true,{bot:true}),'computer drivers get none');assert.ok(run(true,{boost:2,steering:.35}),'a boost may cut the corner')
})
test('a tap as the car gets over a hit is a comeback, hammering the button is not',()=>{
 const run=(presses,placed=false)=>{
   const t=drive(3);t.run(3);const {kart,sim}=t,c={gas:1,steering:0,brake:false};kart.news()
   if(placed)kart.placed()
   for(let i=0;i<1.6/STEP;i++){const s=i*STEP;kart.controls(sim,{...c,brake:presses.some(a=>s>=a&&s<a+.08)},!placed&&s<.95)}
   return kart.news().filter(([k])=>['boost','missed','hop'].includes(k)).map(n=>n[1]??n[0]).join()
 }
 assert.equal(run([.8]),'back','just before the end');assert.equal(run([1.1]),'back','just after it')
 assert.equal(run([]),'missed');assert.equal(run([.4,.6,.8]),'missed','the first tap counts')
 assert.equal(run([.1,.85]),'back','a tap at the hit itself does not count')
 assert.equal(run([.4],true),'back','back on the road');assert.equal(run([.9],true).split(',')[0],'missed')
})
