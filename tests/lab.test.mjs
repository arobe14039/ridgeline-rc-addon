// The Proving Ground's jumps and large things: solid where they are drawn, and
// out of the way of the lanes, the runway, the rings and the winch points.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {deckPosts,cartonJumps,giants,stations,labHeight,labRegion,washboard,quarter,quarterTop,tunnel,cones,createTrap,createJumps} from '../ridgeline/app/lab.js'
import {solids,debris} from '../ridgeline/app/props.js'
import {anchors} from '../ridgeline/app/shared.js'
import {flights,runways,RUNWAY} from '../ridgeline/app/rings.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {fleet,vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
const {abs,max,min,hypot}=Math
const posts=solids(3,labHeight),jumpGap=(j,x,z)=>max(abs(x-j.x)-j.w/2,z-j.z,j.z-j.line.at(-1)[0]-z)
const strip=runways[3][0],onStrip=(x,z,pad)=>abs(x-strip.x)<RUNWAY.length/2+pad&&abs(z-strip.z)<RUNWAY.width/2+pad

test('large things are solid and stand clear',()=>{
 for(const [kind,x,z,r,h] of giants){
   assert.ok(posts.some(p=>p.x===x&&p.z===z&&p.r===r&&p.y1>=h),kind+' is solid')
   assert.ok(max(abs(x),abs(z))+r<61,kind+' is on the mat');assert.equal(labHeight(x,z),0)
   for(const [,u] of stations.slice(0,6))assert.ok(abs(x-u)>r+6||z>30,kind+' leaves the lanes free')
   for(const [u,v] of anchors[3])assert.ok(hypot(x-u,z-v)>r+3,kind)
   for(const g of flights.filter(f=>f.course===3).flatMap(f=>f.gates))assert.ok(hypot(g.x-x,g.z-z)>r+3.5||g.y-3.5>h,kind+' leaves the rings free')
   assert.equal(labRegion(x,z)[0],'Paint shelf')
 }
 for(const [name,x,z] of stations)for(const p of posts)assert.ok(hypot(p.x-x,p.z-z)>p.r+2,name)
})
test('the cardboard jumps can be driven both ways and are clear of everything',()=>{
 for(const j of cartonJumps){
   const {x,z,line}=j,long=line.at(-1)[0]
   for(const [v,h] of line)if(h)assert.ok(abs(labHeight(x,z-v)-h)<1e-9)
   for(const p of posts)assert.ok(jumpGap(j,p.x,p.z)>p.r+1.4,'post at '+p.x+', '+p.z)
   for(let v=-5;v<=long+10;v++)for(const u of [-3,3])assert.ok(!onStrip(x+u,z-max(0,v),.5))
   for(const g of flights.filter(f=>f.course===3).flatMap(f=>f.gates))assert.ok(jumpGap(j,g.x,g.z)>3.5||g.y-3.4>max(...line.map(p=>p[1])))
   for(const model of [fleet[0],fleet.at(-1)])for(const [turn,from] of [[0,z+5],[Math.PI,z-long-5]]){
     const car=new Crawler(labHeight,tune(model,[])),end=turn?z+3:z-long-3
     car.reset(x,from,turn);let least=1
     for(let i=0;i<14*120&&(turn?car.p.z<end:car.p.z>end);i++){car.step(.7,0);least=min(least,1-2*(car.q.x**2+car.q.z**2))}
     assert.ok((turn?car.p.z>=end:car.p.z<=end)&&least>.5,model.id+' on the jump at '+x)
   }
 }
})

const land=vehicles.filter(m=>!m.bike&&!['heli','plane'].includes(m.body)),up=car=>1-2*(car.q.x**2+car.q.z**2)
test('every land vehicle crosses the washboard, drives through the carton and up the quarter pipe',()=>{
 for(const model of land){
   for(const [x,z,to] of [[washboard.x,washboard.z+5,washboard.z-washboard.count*washboard.step-3],[tunnel.x,tunnel.z+tunnel.long/2+6,tunnel.z-tunnel.long/2-3]]){
     const car=new Crawler(labHeight,tune(model,[]));car.reset(x,z,0);let least=1
     for(let i=0;i<30*180&&car.p.z>to;i++){car.step(.7,0);least=min(least,up(car));if(x===tunnel.x)assert.ok(car.p.y<3,model.id+' thrown on the lid')}
     assert.ok(car.p.z<=to&&least>.6,model.id+' stuck at '+car.p.x.toFixed(1)+', '+car.p.z.toFixed(1))
   }
   const car=new Crawler(labHeight,tune(model,[]));car.reset(31,quarter.z-14,Math.PI);let high=0
   for(let i=0;i<9*180&&high<2.5;i++){car.step(car.p.z>quarter.z+quarter.run?0:.9,0);high=max(high,car.p.y)}
   assert.ok(high>2,model.id+' got no higher than '+high)
 }
 assert.ok(quarterTop>4&&quarterTop<4.3)
 assert.equal(labHeight(tunnel.x,tunnel.z,.6),0);assert.equal(labHeight(tunnel.x,tunnel.z),tunnel.h);assert.ok(labHeight.roof(tunnel.x,tunnel.z,.6)<tunnel.h)
})
test('the test gear and the loose things leave each other, the strip, the rings and the winch points alone',()=>{
 const areas=[['washboard',washboard.x-4,washboard.x+4,washboard.z-32,washboard.z+1,1],['quarter pipe',quarter.x0,quarter.x1,quarter.z,quarter.back,quarterTop],['carton',tunnel.x-tunnel.half-1.4,tunnel.x+tunnel.half+1,tunnel.z-tunnel.long/2,tunnel.z+tunnel.long/2,tunnel.h+1.6]]
 const away=([,x0,x1,z0,z1],x,z)=>hypot(max(0,x0-x,x-x1),max(0,z0-z,z-z1))
 for(const a of areas){
   for(const [u,v] of anchors[3])assert.ok(away(a,u,v)>2,a[0]);for(const p of posts)if(!deckPosts.some(([x,z])=>x===p.x&&z===p.z))assert.ok(away(a,p.x,p.z)>p.r+.5,a[0]+' by a post at '+p.x+', '+p.z)
   for(const o of debris[3])assert.ok(away(a,o.x,o.z)>1.2,a[0]+' by a '+o.kind+' at '+o.x+', '+o.z)
   for(const f of flights.filter(f=>f.course===3))for(const [x,y,z] of f.path)assert.ok(hypot(away(a,x,z),max(0,y-a[5]))>2.4,a[0]+' under '+f.name)
   for(let x=a[1];x<=a[2];x+=1)for(let z=a[3];z<=a[4];z+=1)assert.ok(!onStrip(x,z,1),a[0]+' on the strip')
 }
 for(const o of debris[3].filter(o=>!o.kind.startsWith('lab-'))){
   assert.ok(max(abs(o.x),abs(o.z))<59.5);assert.ok(labHeight(o.x,o.z)===0&&!onStrip(o.x,o.z,1.5))
   for(const p of posts)assert.ok(hypot(p.x-o.x,p.z-o.z)>p.r+1.2,o.kind+' by a post');for(const [name,x,z] of stations)assert.ok(hypot(x-o.x,z-o.z)>3.4,o.kind+' at the start of '+name)
   for(const [,u] of stations.slice(0,6))assert.ok(abs(o.x-u)>5||o.z>(u===8?35:0)||o.z<-54,o.kind+' on a lane')
 }
 for(const [name,x,z] of stations)if(['Washboard','Quarter pipe','Box tunnel','Slalom'].includes(name))assert.equal(labRegion(x,z)[0],name)
 for(const [x,z] of cones)assert.equal(labRegion(x,z)[0],'Slalom')
})
test('the speed board reads the speed over the line and the way to a stop',()=>{
 const trap=createTrap(),dt=1/60;let z=20,v=9
 for(;z>-9.4;){z-=v*dt;trap.step(dt,8,z)}
 assert.equal(trap.shown.mode,'live');assert.ok(abs(trap.shown.speed-9)<.1)
 for(let i=0;i<600;i++){v=max(0,v-6*dt);z-=v*dt;trap.step(dt,8,z)}
 assert.equal(trap.shown.mode,'done');assert.ok(abs(trap.shown.speed-9)<.4);assert.ok(abs(trap.shown.stop-(-10-z))<1e-9&&trap.shown.stop>5&&trap.shown.stop<8)
 // A reset elsewhere leaves the result up; the next run replaces it.
 trap.step(dt,-40,40);assert.equal(trap.shown.mode,'done')
 trap.step(dt,8,20);for(z=20;z>0;z-=.1)trap.step(dt,8,z);assert.equal(trap.shown.mode,'live')
 for(z=0;z>-60;z-=.15)trap.step(dt,8,z);assert.equal(trap.shown.mode,'missed')
})

test("the crew's boxes stand at the back of the quarter pipe's deck",()=>{
 for(const [x,z,r] of deckPosts){
   assert.ok(x-r>quarter.x0&&x+r<quarter.x1&&z-r>quarter.z+quarter.run,x+','+z)
   assert.equal(labHeight(x,z),quarterTop)
 }
})

test('the jump board measures from the last wheel up to the first wheel down',()=>{
 const jumps=createJumps(),dt=1/60;let z=30
 const roll=(seconds,v,air)=>{for(let t=0;t<seconds;t+=dt){z-=v*dt;jumps.step(dt,-45,z,air)}}
 roll(1,8,false);assert.equal(jumps.shown.mode,'ready')
 roll(.1,8,true);assert.equal(jumps.shown.mode,'ready','a bump is no jump');roll(.2,8,false);assert.equal(jumps.shown.mode,'ready')
 roll(.6,8,true);assert.equal(jumps.shown.mode,'air');roll(.1,8,false)
 assert.equal(jumps.shown.mode,'done');assert.ok(jumps.shown.record&&abs(jumps.shown.far-4.9)<.25,String(jumps.shown.far))
 const first=jumps.shown.far
 roll(.4,8,true);roll(.1,8,false);assert.equal(jumps.shown.far,first,'the hop after landing does not count')
 roll(2,8,false);roll(.4,8,true);roll(.1,8,false);assert.ok(jumps.shown.far<first&&!jumps.shown.record&&jumps.shown.best===first)
 roll(2,8,false);roll(.4,8,true);z=40;jumps.step(dt,20,z,true);assert.equal(jumps.shown.mode,'ready','a reset in the air is no jump')
 jumps.step(dt,20,z,false);assert.equal(jumps.shown.best,first)
 roll(2,.1,false);roll(1,.5,true);roll(.1,0,false);assert.notEqual(jumps.shown.mode,'done','tumbling on the spot is no jump')
})
test('a racer flies far off the first carton, and a crawler gets a jump off the second',()=>{
 const leap=(id,x)=>{
   const sim=new Crawler(labHeight,tune(vehicles.find(v=>v.id===id))),jumps=createJumps();sim.reset(x,47,0)
   for(let i=0;i<6/STEP;i++){sim.step(1,0,false,false);if(i%3===0)jumps.step(3*STEP,sim.p.x,sim.p.z,!sim.wheels.some(w=>w.load))}
   return jumps.shown.best
 }
 const far=leap('apex-27',-45),near=leap('summit-01',-25)
 assert.ok(far>12&&far<30,String(far));assert.ok(near>1.5&&near<6,String(near))
})
