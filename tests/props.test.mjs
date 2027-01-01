import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {fleet,summit,racer,vehicles} from '../ridgeline/app/models.js'
import {debris,looseName,solids,solidField,overlap,fence,outline,strike,openGround,border,wall} from '../ridgeline/app/props.js'
import {createDebris,bend} from '../ridgeline/app/debris.js'
import {segments,floorAt,playHeight,playPlaces} from '../ridgeline/app/playroom.js'
import {cupPath,cupStarts,tablePlaces,surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {runways,RUNWAY} from '../ridgeline/app/rings.js'
import {rallyPath} from '../ridgeline/app/rally.js'
import {events} from '../ridgeline/app/trials.js'
import {byCourse} from '../ridgeline/app/stages.js'
import {places} from '../ridgeline/app/world.js'
import {buildYard,liquidAt,yardPlaces,scramble,laneHalf} from '../ridgeline/app/yard.js'
import {tune} from '../ridgeline/app/tuning.js'
import {anchors} from '../ridgeline/app/shared.js'
import {sharedRoom} from '../ridgeline/app/room.js'
const {hypot,abs,cos,sin,max,min}=Math
const trials=events.filter(e=>e.offroad)
const flat=()=>0
flat.grip=()=>1
const grounds=[flat,surface(paperHeight),floorAt,flat,buildYard()]
const posts=grounds.map((g,i)=>solids(i,g))
const legs=grounds.map((_,i)=>new Set(byCourse[i].posts.map(p=>p.x+','+p.z)))
const mover=(sim,id='self')=>({id,own:id==='self',model:sim.model,p:sim.p,q:sim.q,yaw:sim.yaw,v:sim.v,omega:sim.omega})
const frame=6*STEP
// Drive a rig at full throttle, with the loose objects stepped once a frame.
function drive(sim,seconds,{world,field,gas=1,each}={}){
 for(let t=0;t<seconds;t+=frame){
   for(let i=0;i<6;i++){sim.step(gas,0);field?.bump(sim)}
   world?.update(frame,[mover(sim)])
   each?.()
 }
}

test('fixed posts leave every racing line, trial, runway and start clear',()=>{
 // The mega ramp has its own timbers below it: mega-ramp-trial.test.mjs drives the whole lap among them.
 // Arches stand over the road, the feet of the start arch close beside it.
 for(const o of posts[1])if(o.y0<2.3)assert.ok(cupPath.every(p=>hypot(p.x-o.x,p.z-o.z)>(hypot(o.x+9,o.z-44)<6?3.6:4.9)+o.r),`Kitchen Cup ${o.x},${o.z}`)
 for(const o of posts[2])for(const s of segments){
   const t=(o.x-s.x)*s.dx+(o.z-s.z)*s.dz
   if(t< -.3||t>s.len+.3||o.y1<s.y+.1||o.y0>s.y+1.4)continue
   assert.ok(abs((o.z-s.z)*s.dx-(o.x-s.x)*s.dz)>s.half+o.r,`Speedway ${o.x},${o.z}`)
 }
 // The beam of the start gate spans the road, high above every roof.
 for(const o of [...posts[0],...debris[0]])assert.ok(rallyPath.every(p=>o.y0>p.y+2.5||hypot(p.x-o.x,p.z-o.z)>5.4+(o.r??0)),`Rally ${o.x},${o.z}`)
 for(const o of posts[4])if(o.y0<2)assert.ok(scramble.every(p=>hypot(p.x-o.x,p.z-o.z)>laneHalf+o.r),`Scramble ${o.x},${o.z}`)
 // Scripted routes: the ridge run and the lap of camp on the home screen.
 for(const o of posts[0]){
   for(let z=0;z>-60;z--)assert.ok(hypot(48-6*sin(z*.115)-o.x,z-o.z)>2.5,`ridge ${o.x},${o.z}`)
   assert.ok(abs(hypot(o.x,o.z)-14)>1.8,`camp ${o.x},${o.z}`)
 }
 posts.forEach((list,course)=>{
   for(const o of list){
     for(const r of runways[course]){
       const u=o.x-r.x,v=o.z-r.z
       assert.ok(abs(u*cos(r.a)-v*sin(r.a))>RUNWAY.width/2+o.r||abs(u*sin(r.a)+v*cos(r.a))>RUNWAY.length/2)
     }
     if(!legs[course].has(o.x+','+o.z))for(const e of trials)if(e.course===course)for(const p of e.path)if(o.y1>p.y+.35&&o.y0<p.y+1.5)assert.ok(hypot(p.x-o.x,p.z-o.z)>p.half+o.r-.1,`${e.id} ${o.x},${o.z}`)
     const spots=[places.map(p=>p.slice(1,3)),[...tablePlaces.map(p=>p.slice(1,3)),...cupStarts.map(s=>[s[1].x,s[1].z])],playPlaces.map(p=>p.slice(1,3)),[],yardPlaces.map(p=>p.slice(1,3))][course]
     for(const [x,z] of [[0,0],...spots])if(o.y0<1)assert.ok(hypot(o.x-x,o.z-z)>1.9+o.r,`start ${x},${z}`)
   }
 })
 assert.ok(!openGround(trials[0].gates[0].x+1,trials[0].gates[0].z))
})

for(const model of [...fleet,racer])test(model.id+' cannot drive through a winch point',()=>{
 for(const side of [0,.35,.7]){
   const field=solidField([{x:side,z:-9,r:.14,y0:-.3,y1:1.02}])
   const sim=new Crawler(flat,model)
   sim.reset(0,0,0)
   let hit=0
   for(let i=0;i<4/STEP;i++){sim.step(1,0);hit=max(hit,field.bump(sim));assert.ok(!overlap(sim,side,-9,.05,-.3,1.02))}
   assert.ok(hit>1)
   assert.ok(sim.q.x**2+sim.q.z**2<.2,'stays on its wheels')
   if(!side)assert.ok(sim.p.z>-9,'is still in front of the post')
 }
})

test('aircraft stop at posts at any height the post reaches',()=>{
 for(const i of [2,5]){
   const rig={model:tune(vehicles[i],[]),p:new V(0,.9,0),q:new Q(),yaw:0,v:new V(0,0,-8),omega:new V()}
   const field=solidField([{x:.1,z:-1.4,r:.1,y0:0,y1:1.02}])
   assert.ok(field.bump(rig)>6);assert.ok(rig.v.z>=0)
   rig.p.set(0,3,0);assert.equal(field.bump(rig),0)
 }
})

test('a cone is knocked away at once and costs little speed',async()=>{
 const spec={...debris[1].find(d=>d.kind==='cone'),x:.2,z:-12}
 const world=await createDebris([{spec}],{ground:flat}),[cone]=world.items
 try{
  const sim=new Crawler(flat,racer);sim.reset(0,0,0)
  const free=new Crawler(flat,racer);free.reset(0,0,0)
  let reached=0
  for(let t=0;t<2.2;t+=frame){
    drive(sim,frame/2,{world});drive(free,frame/2)
    if(!reached&&sim.p.z-1.17< -11.6)reached=cone.p.z
    // Never inside the car: the bumper stays behind the cone's stem.
    assert.ok(!overlap(sim,cone.p.x,cone.p.z,.05,cone.p.y+.1,cone.p.y+.3)||cone.p.y>.2||1-2*(cone.q.x**2+cone.q.z**2)<.9)
  }
  assert.ok(cone.p.distanceTo(cone.home.p)>1.5,'moved '+cone.p.distanceTo(cone.home.p))
  assert.ok(sim.v.length()>.85*free.v.length()&&sim.v.length()<free.v.length()+.01)
  sim.p.set(60,1,0)
  for(let i=0;i<400;i++)world.update(frame,[mover(sim)])
  assert.equal(world.active,0)
  const [row]=world.report()
  assert.equal(row[0],0)
  assert.ok(cone.p.y>-.05&&cone.p.y<.6)
  world.reset();assert.ok(cone.p.distanceTo(cone.home.p)<1e-6)
  world.place([row]);assert.ok(abs(cone.p.x-row[1])<1e-6)
 }finally{world.dispose()}
})

test('a block tower stands until it is hit, then falls and slows the truck',async()=>{
 const specs=debris[2].filter(d=>d.kind==='block').slice(0,4).map((d,k)=>({...d,x:0,z:-14,lift:1.2+2.4*k}))
 const world=await createDebris(specs.map(spec=>({spec})),{ground:flat})
 try{
  const sim=new Crawler(flat,summit);sim.reset(0,-6,0)
  for(let i=0;i<60;i++)world.update(frame,[mover(sim)])
  assert.ok(world.items.every(o=>o.p.distanceTo(o.home.p)<.05),'stands by itself')
  const free=new Crawler(flat,summit);free.reset(0,-6,0)
  drive(sim,2.5,{world});drive(free,2.5)
  assert.ok(world.items.some(o=>o.p.y<o.home.p.y-1),'topples')
  assert.ok(free.p.z<sim.p.z-.3,'weight is felt')
  assert.ok(Number.isFinite(sim.p.lengthSq())&&sim.p.y<2)
 }finally{world.dispose()}
})

test('every loose object rests where it is drawn',async()=>{
 for(const course of [1,2,4]){
   const base=grounds[course],ground=course===4?(x,z)=>max(base(x,z,1),liquidAt(x,z)):course===2?(x,z)=>playHeight(x,z,1.5):surface(paperHeight,undefined,true)
   const world=await createDebris(debris[course].map(spec=>({spec})),{ground,posts:posts[course]})
   try{
    const rig={model:tune(summit,[]),p:new V(),q:new Q(),yaw:0,v:new V(),omega:new V()}
    const drift=[]
    for(const item of world.items){
      if(!item.home)continue
      const {x,z}=item.home.p
      // Look from close by without touching, then disturb gently.
      rig.p.set(x+4.5,base(x+4.5,z)+30,z)
      rig.p.y=13.05
      world.update(frame,[mover(rig)])
      const d=item.p.distanceTo(item.home.p)
      if(d>.2)drift.push(item.spec.kind+' '+x.toFixed(1)+','+z.toFixed(1)+' '+d.toFixed(2))
    }
    assert.deepEqual(drift,[])
   }finally{world.dispose()}
 }
})

test('a wedged toy car stops the truck instead of vanishing inside it',async()=>{
 const spec={...debris[2].find(d=>d.kind==='car'),x:0,z:-8,turn:Math.PI/2}
 const wall=(x,z)=>z< -10.5?20:0
 const world=await createDebris([{spec}],{ground:wall})
 try{
  const sim=new Crawler(flat,summit);sim.reset(0,0,0)
  // Pushed long enough, the car tips up on end or squirts out sideways. When
  // that happens varies. Until then the truck must stay behind it.
  let held=0
  drive(sim,2.5,{world,each(){
    if(world.items[0].p.y<.25){held++;assert.ok(sim.p.z>-7.8,'truck at '+sim.p.z)}
    assert.ok(sim.p.z>-9,'truck through the wall at '+sim.p.z)
  }})
  assert.ok(sim.p.z<-7&&held>50,'held '+held)
 }finally{world.dispose()}
})

test('flexible markers bend away and spring back',()=>{
 const s={x:.3,z:-6,y:0,h:1.7,r:.09},q=new Q(),sim=new Crawler(flat,summit)
 sim.reset(0,0,0)
 let most=0
 for(let t=0;t<4;t+=frame){for(let i=0;i<6;i++)sim.step(1,0);bend(s,[mover(sim)],frame,false,q);most=max(most,hypot(s.lx,s.lz))}
 assert.ok(most>1);assert.ok(hypot(s.lx,s.lz)<.05)
 for(let i=0;i<200;i++)bend(s,[],frame,true,q)
 assert.ok(hypot(s.lx,s.lz)>1.3)
})

test('stones are dug out by a tire, not by a truck passing nearby',async()=>{
 const stone=x=>({spec:{kind:'stone',kick:true,size:.11,x,z:-5,y:0,turn:1,mass:.05,core:0,friction:.9,shapes:[['box',[.17,.1,.13],[0,0,0]]]}})
 const world=await createDebris([stone(.8),stone(2.2)],{ground:flat})
 try{
  const sim=new Crawler(flat,summit);sim.reset(0,0,0)
  drive(sim,3,{world})
  assert.ok(world.items[0].moved);assert.ok(!world.items[1].moved)
 }finally{world.dispose()}
})

test('momentum is shared between a vehicle and what it hits',()=>{
 const rig={model:{...tune(summit,[])},p:new V(),q:new Q(),yaw:0,v:new V(0,0,-10),omega:new V()}
 const m=rig.model.mass,bump=strike(rig,overlap(rig,0,-1.7,.4,-.5,.5),m,0)
 assert.ok(abs(rig.v.z+5)<1e-6);assert.ok(abs(bump-5)<1e-6)
})

test('rooms relay resting places, reject bad rows and brief late drivers',()=>{
 const client=id=>({id,readyState:1,bufferedAmount:0,sent:[],send(d){this.sent.push(JSON.parse(d))}})
 const a=client(1),b=client(2),room={course:0,drivers:new Set([a,b]),revision:4},shared=sharedRoom(room)
 const row=[3,1,2,3,0,0,0,1]
 shared.settle(a,[row])
 assert.deepEqual(b.sent,[{props:[row],revision:4}]);assert.equal(a.sent.length,0)
 for(const bad of [null,{},[[3,1,2]],[[-1,1,2,3,0,0,0,1]],[[3,1e6,2,3,0,0,0,1]],[[3,1,2,3,0,0,0,9]],Array(9).fill(row),[[3,1,'2',3,0,0,0,1]]])shared.settle(a,bad)
 assert.equal(b.sent.length,1)
 const c=client(3);shared.welcome(c);assert.deepEqual(c.sent[0].props,[row])
 shared.reset(true);const d=client(4);shared.welcome(d);assert.equal(d.sent.length,0)
})
test('winch points are listed once per course as solid posts',()=>{
 posts.forEach((list,i)=>assert.equal(list.filter(o=>o.anchor).length,anchors[i].length))
})
test('a thick post is found from every place a vehicle can touch it',()=>{
 for(const r of [.2,3,4.2,7])for(const x of [0,3.9,7.9]){
   const post={x,z:x/2,r,y0:0,y1:3},field=solidField([post])
   for(const model of vehicles)for(let a=0;a<6.28;a+=.2)for(let d=.2;d<r+3;d+=.2){
     const rig={model,p:{x:post.x+d*Math.cos(a),y:1,z:post.z+d*Math.sin(a)},q:{x:0,z:0},yaw:a}
     if(overlap(rig,post.x,post.z,r,0,3))assert.ok(field.near(rig.p.x,rig.p.z)?.includes(post),`${model.id} r ${r} at ${d.toFixed(1)}`)
   }
 }
})
test('the barrier round a square course holds a vehicle at any angle',()=>{
 for(const model of vehicles.map(m=>({...tune(m,[])})))for(let yaw=0;yaw<6.28;yaw+=.3)for(const [vx,vz] of [[9,0],[-9,2],[3,8],[0,-9]]){
   const b=outline(model),rig={model,yaw,p:new V(Math.sign(vx)*62.2,1,Math.sign(vz)*62.2),q:{x:0,z:0},v:new V(vx,0,vz),omega:new V()}
   const hit=fence(rig,3,62.3)
   assert.ok(hit>0)
   for(const u of [-b.w,b.w])for(const w of [-b.front,b.rear]){
     const x=rig.p.x+u*Math.cos(yaw)+w*Math.sin(yaw),z=rig.p.z+w*Math.cos(yaw)-u*Math.sin(yaw)
     assert.ok(Math.max(Math.abs(x),Math.abs(z))<62.31,`${model.id} ${yaw.toFixed(1)} ${x} ${z}`)
   }
   rig.p.set(62,9,0);assert.equal(fence(rig,1.4,62.3),0)
   // A course that is not built round 0, 0: the same wall, 50 further on.
   rig.p.set(62,0,0);assert.equal(fence(rig,3,62.3,62.3,50),0);rig.p.set(112.2,0,0);rig.v.set(9,0,0);rig.omega.set(0,0,0);assert.ok(fence(rig,3,62.3,62.3,50)>0)
 }
})
test('a wall inside a course holds from both sides and lets vehicles through its gap',()=>{
 const o={x0:-1,x1:1,z0:-50,z1:-6,top:30}
 for(const m of vehicles)for(let yaw=0;yaw<6.28;yaw+=.4){
   const model=tune(m,[]),b=outline(model),reach=Math.hypot(b.w,Math.max(b.front,b.rear)),at=(x,z,vx,vz)=>({model,yaw,p:new V(x,1,z),q:{x:0,z:0},v:new V(vx,0,vz),omega:new V()})
   for(const s of [-1,1]){const rig=at(s*1.1,-20,-s*9,0);if(b.w+b.front<2.4){assert.ok(wall(rig,o)>0,m.id+yaw);assert.ok(rig.p.x*s>1.1)}}
   const beside=at(0,-6+reach+.1,3,0);assert.equal(wall(beside,o),0)
   const end=at(0,-5.9,0,-6);if(b.w+b.front<2.4){assert.ok(wall(end,o)>0);assert.ok(end.p.z>-5.9)}
   const over=at(0,-20,3,0);over.p.y=33;assert.equal(wall(over,o),0)
 }
})
test('the net behind the quarter pipe stops cars in the air, and planes pass above the barrier',()=>{
 const model=tune(vehicles[14],[]),at=x=>({model,yaw:Math.PI,p:new V(x,9,62),q:{x:0,z:0},v:new V(0,0,9),omega:new V()})
 const car=at(31);assert.ok(border(car,3,false)>0);assert.ok(car.v.z<1&&car.p.z<61.5)
 assert.equal(border(at(31),3,true),0);assert.equal(border(at(-30),3,false),0)
})
// The ground under loose things is built in squares, and a thick post stands in several.
test('a ball does not roll into a thick post from the square beside it',async()=>{
 const spec={kind:'ball',x:3.9,z:3,lift:.6,mass:.05,core:0,friction:.6,shapes:[['sphere',[.6],[0,0,0]]]}
 const world=await createDebris([{spec}],{ground:flat,posts:[{x:-.9,z:3,r:3.4,y0:-1,y1:5}]}),[ball]=world.items
 try{
   const truck={id:'self',own:true,model:summit,p:new V(9,.9,3),q:new Q(),yaw:0,v:new V(-3,0,0),omega:new V()}
   let least=9
   for(let k=0;k<60;k++){if(truck.p.x>5.3)truck.p.x-=.1;world.update(1/30,[truck]);least=Math.min(least,Math.hypot(ball.p.x+.9,ball.p.z-3))}
   assert.ok(ball.p.distanceTo(ball.home.p)>.2,'it was pushed')
   assert.ok(least>3.85,'came within '+least.toFixed(2))
 }finally{world.dispose()}
})
// Their solid shape is cut from the model (tools/find-loose.cjs), so it can stand differently.
test('things with a shape cut from their model stay where they are put, and move when hit',async()=>{
 const kinds=new Map(debris.flatMap(list=>list??[]).filter(o=>o.solid).map(o=>[looseName(o),o]))
 assert.ok(kinds.size>20)
 for(const [name,o] of kinds){
   // What lies anywhere in the room is placed by its middle: as high as its shape reaches down.
   const turn=o.quat&&new Q(...o.quat),y=turn?-Math.min(...o.solid.flatMap(h=>h.length%3?[]:Array.from({length:h.length/3},(_,i)=>new V(...h.slice(i*3,i*3+3)).applyQuaternion(turn).y))):0
   const world=await createDebris([{spec:{...o,x:0,y,z:0}}],{ground:flat}),[item]=world.items
   try{
     const m=fleet[0],ride=m.droop-9.81/(4*m.spring)+m.radius,truck={id:'self',own:true,model:m,p:new V(0,ride,8),q:new Q(),yaw:0,v:new V(),omega:new V()}
     for(let k=0;k<75;k++)world.update(1/30,[truck])
     assert.ok(item.p.distanceTo(item.home.p)<.45,`${name} moves ${item.p.distanceTo(item.home.p).toFixed(2)} by itself`)
     assert.ok(item.q.angleTo(item.home.q)<.4,`${name} tips over by ${item.q.angleTo(item.home.q).toFixed(2)}`)
     // Once over the middle, once with a wheel: small things fit under the truck.
     for(const x of [0,.5,.8,1.1])if(item.p.distanceTo(item.home.p)<=.1){truck.p.set(x,ride,8);truck.v.z=-4;for(let k=0;k<75;k++){truck.p.z-=4/30;world.update(1/30,[truck])}}
     assert.ok(item.p.distanceTo(item.home.p)>.1,name+' does not move')
   }finally{world.dispose()}
 }
})
