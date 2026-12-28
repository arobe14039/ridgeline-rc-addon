// Open space below bridges, ramps and boards is open. What holds them up is not.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,Quaternion as Q} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {surface,paperHeight,terrainPatches,bumpProps,kitchenSlabs,kitchenCovers} from '../ridgeline/app/tabletop.js'
import {playHeight,playCovers,playSlabs,guard} from '../ridgeline/app/playroom.js'
import {buildYard,yardCovers,yardSlabs} from '../ridgeline/app/yard.js'
import {solids,solidField,outline} from '../ridgeline/app/props.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {fly} from '../ridgeline/app/flight.js'
import {soar,launch} from '../ridgeline/app/wings.js'
import {airGround} from '../ridgeline/app/rings.js'
import {clearDistance} from '../ridgeline/app/camera.js'
import {createDebris} from '../ridgeline/app/debris.js'
const {PI,abs,max,min,hypot}=Math
const heights=[null,surface(paperHeight),playHeight,null,buildYard()]
const posts=heights.map((h,i)=>h&&solidField(solids(i,h)))
const cars=vehicles.filter(v=>v.body!=='heli'&&v.body!=='plane'),tall=v=>outline(tune(v,[])).high

// Steer along a straight line from a to b. Returns the vehicle, and how high it got.
function cross(car,course,[ax,az],[bx,bz],{gas=.6,seconds=9,low=0}={}){
 const height=heights[course],yaw=Math.atan2(ax-bx,az-bz),model=tune(car,[]),sim=new (driverOf(model))(height,model)
 sim.reset(ax,az,yaw)
 if(low){sim.p.y=low+.8;for(let i=0;i<200;i++)sim.step(0,0,true)}
 const length=hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length
 let top=sim.p.y,gone=0
 for(let i=0;i<seconds*180&&gone<length;i++){
   const off=(sim.p.x-ax)*-dz+(sim.p.z-az)*dx,turn=Math.atan2(Math.sin(yaw-sim.yaw),Math.cos(yaw-sim.yaw))
   sim.step(gas,max(-1,min(1,turn*2+off*.5)),false,false)
   if(course===1)bumpProps(sim);else if(course===2)guard(sim,1/180)
   posts[course].bump(sim)
   assert.ok(Number.isFinite(sim.p.lengthSq()))
   top=max(top,sim.p.y);gone=(sim.p.x-ax)*dx+(sim.p.z-az)*dz
 }
 return {sim,top,through:gone>=length}
}
const passes=(name,course,a,b,fits=()=>true,floor=0)=>{
 for(const car of cars.filter(fits))for(const gas of [.35,1])test(car.id+' drives under '+name+(gas<1?'':' flat out'),()=>{
   const {sim,top,through}=cross(car,course,a,b,{gas})
   assert.ok(through,'gets through, stopped at '+sim.p.toArray().map(n=>n.toFixed(2)))
   assert.ok(top<floor+1.6,'stays below the deck: '+top)
 })
}
passes('the can bridge',1,[3.7,-11],[-3.4,-11])
passes('Pantry Pass',1,[0,-32.6],[0,-39])
passes('the Pantry Pass ramp',1,[18,-44],[18,-32])
passes('the skateboard',2,[-38,66],[-38,50])
passes('Block Party',2,[69.6,-80],[69.6,-92])
// A little to the side of the banner's pole.
passes('Shelf Life',2,[61.4,78.8],[71.8,72.8])
passes('The Widowmaker',4,[-6,-45.44],[6,-45.44])

test('the deck still carries traffic, and its supports are still solid',()=>{
 for(const car of cars){
   const {top,through}=cross(car,1,[0,0],[0,-21],{gas:.77})
   assert.ok(through&&top>3.4,car.id+' over the can bridge')
   const high=cross(car,1,[-28,-37],[14,-37],{gas:.77,seconds:12})
   assert.ok(high.through&&high.top>6.7,car.id+' over Pantry Pass '+high.top+' '+high.sim.p.toArray())
   assert.ok(!cross(car,1,[4,-44.6],[4,-31],{seconds:4}).through,car.id+' stops at a carton')
   assert.ok(!cross(car,1,[7,-8.6],[-5,-8.6],{seconds:4}).through,car.id+' stops at a can')
 }
})
test('driving up under a ramp stops where it gets too low',()=>{
 for(const car of cars){
   const {sim,top,through}=cross(car,1,[0,-11],[0,-1],{low:.01,gas:1,seconds:4})
   assert.ok(!through&&sim.p.z< -3.8,car.id+' at '+sim.p.z)
   assert.ok(top<2.2,car.id+' stays below, got to '+top)
   for(let i=0;i<360;i++)sim.step(i<90?0:-.6,0)
   assert.ok(sim.p.y<.9&&sim.p.z< -5,car.id+' backs out, at '+sim.p.toArray())
 }
})
test('a bounce below a deck hits it instead of coming out on top',()=>{
 for(const car of cars)for(const x of [0,1.5]){
   const model=tune(car,[]),sim=new (driverOf(model))(heights[1],model)
   sim.reset(-5,-11,0);sim.p.set(x,.7,-11);sim.v.set(0,14,0)
   let top=0
   for(let i=0;i<400;i++){sim.step(0,0,true);top=max(top,sim.p.y)}
   assert.ok(top<2.2,car.id+' at '+x+' reached '+top)
 }
})
test('the helicopter hovers below a deck and lands on it',()=>{
 const model=vehicles.find(v=>v.body==='heli'),craft=y=>({p:new V(0,y,-37),v:new V(),q:new Q(),yaw:0,height:heights[1],model})
 const below=craft(2);for(let i=0;i<500;i++)fly(below,1/180,0,0,1,0,false)
 assert.ok(below.p.y>4.5&&below.p.y<5.2,'held at '+below.p.y)
 const above=craft(9);for(let i=0;i<900;i++)fly(above,1/180,0,0,-1,0,false)
 assert.ok(abs(above.p.y-7.45)<.05,'landed at '+above.p.y)
})
test('planes fly under Pantry Pass and break on its deck',()=>{
 for(const model of vehicles.filter(v=>v.body==='plane')){
   const go=y=>{
     const s={p:new V(),v:new V(),q:new Q(),omega:new V(),height:airGround(1,heights[1]),model,steer:0,wheels:Array(4).fill({length:.3})}
     launch(s,{x:0,y,z:-42,a:PI});let hit=false
     for(let i=0;i<150&&!hit;i++){soar(s,1/180,{gas:.4});s.p.y=y;s.v.y=0;hit=s.wreck>0}
     return hit
   }
   assert.equal(go(3.2),false,model.id+' passes below')
   // The railing reaches 8.9.
   assert.equal(go(10.4),false,model.id+' passes above')
   assert.equal(go(6.4),true,model.id+' hits the deck')
 }
})
test('the camera stays on the driver’s side of a deck',()=>{
 const under=new V(0,.8,-11),deck=(x,y,z)=>kitchenCovers.inside(x,y,z,.16)
 assert.ok(abs(clearDistance(under,new V(-5,1.9,-11),deck)-under.distanceTo(new V(-5,1.9,-11)))<1e-9,'low lens has a clear view')
 const lens=new V(-3,5,-11),d=clearDistance(under,lens,deck),y=.8+4.2*d/under.distanceTo(lens)
 assert.ok(y<2.9,'high lens is held below: '+y)
 const over=new V(0,4,-11);assert.ok(abs(clearDistance(over,new V(0,6,-6),deck)-over.distanceTo(new V(0,6,-6)))<1e-9)
})
test('rigid slabs match the decks they stand for',()=>{
 for(const [slabs,covers] of [[kitchenSlabs,kitchenCovers],[playSlabs,playCovers],[yardSlabs,yardCovers]])for(const {x,y,z,half,turn,pitch} of slabs.filter(o=>!o.wall)){
   const q=new Q().setFromAxisAngle(new V(0,1,0),turn).multiply(new Q().setFromAxisAngle(new V(1,0,0),pitch))
   for(const v of [-.8,0,.8]){
     const p=new V(0,half[1],half[2]*v).applyQuaternion(q).add(new V(x,y,z))
     assert.ok(abs(covers.top(p.x,p.z)-p.y)<.12,JSON.stringify([x,z,v,covers.top(p.x,p.z),p.y]))
   }
 }
})
test('a loose can rolls under the bridge',async()=>{
 const spec={kind:'can',x:-5,z:-11,lift:1,pitch:PI/2,mass:.1,core:0,friction:.4,shapes:[['cylinder',[.8,.8],[0,0,0]]]}
 const world=await createDebris([{spec}],{ground:(x,z)=>heights[1](x,z,-Infinity),posts:posts[1].list,slabs:kitchenSlabs})
 try{
   const model=tune(cars[0],[]),mover={id:1,own:true,model,p:new V(-9,.64,-11),q:new Q().setFromAxisAngle(new V(0,1,0),-PI/2),yaw:-PI/2,v:new V(6,0,0),omega:new V()}
   for(let i=0;i<150;i++){if(mover.p.x<-3)mover.p.x+=6/90;else mover.v.set(0,0,0);world.update(1/90,[mover])}
   const p=world.items[0].p
   assert.ok(p.x>-1&&p.y<1.2,'can at '+p.toArray())
 }finally{world.dispose()}
})
