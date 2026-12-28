// The tracks built only for race mode: room to race, nothing in the way, walls
// that hold a car without stopping it, and free roam left alone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cups,tracks,grid,respawnAt,racingLine,aside,Tracker,raceTune} from '../ridgeline/app/race.js'
import {COURSE,kitchen,toaster,pads,boxes,cogs,posts,loose,life,sections,regionAt,beside} from '../ridgeline/app/grandprix.js'
import {ground,createField} from '../ridgeline/app/bots.js'
import {solids,debris} from '../ridgeline/app/props.js'
import {catalog} from '../ridgeline/app/catalog.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {createKart} from '../ridgeline/app/kart.js'
import {STEP} from '../ridgeline/app/physics.js'
const {min,max,abs,hypot,sin,cos}=Math
const {path,length}=kitchen,track=tracks[COURSE],height=ground(COURSE)

test('races use the new track and free roam does not list it',()=>{
 const road=cups.filter(c=>!c.air)
 for(const cup of road){assert.equal(cup.races[0].course,COURSE);assert.ok(cup.races.every(r=>r.course!==1))}
 assert.ok(!catalog.some(c=>c.kind==='course'&&c.index===COURSE))
})

test('the road is wide all the way and never crosses itself',()=>{
 for(const p of path){
   assert.ok(p.half>=8&&p.left>=p.half+1&&p.right>=p.half+1,'narrow at '+p.distance)
   assert.ok(abs(p.turn)<1/12,'bend too sharp at '+p.distance)
   assert.ok(p.x>kitchen.bounds.x0+6&&p.x<kitchen.bounds.x1-6&&p.z>kitchen.bounds.z0+6&&p.z<kitchen.bounds.z1-6,'near the edge at '+p.distance)
 }
 for(let i=0;i<path.length;i+=4)for(let j=i+4;j<path.length;j+=4){
   const a=path[i],b=path[j],along=min(b.distance-a.distance,length-b.distance+a.distance)
   if(along>75)assert.ok(hypot(a.x-b.x,a.z-b.z)>max(a.left,a.right)+max(b.left,b.right)+1,`${a.distance|0} meets ${b.distance|0}`)
 }
})

test('boosts, boxes and cogs are on the road and clear of what stands on it',()=>{
 const spots=[...pads.map(p=>[...p,1.6]),...cogs.map(p=>[...p,.6]),...boxes.flatMap(([d,from,to,n])=>Array.from({length:n},(_,i)=>[d,from+(to-from)*i/(n-1),1]))]
 for(const [d,side,r] of spots){
   const {x,z,p}=beside(d,side)
   assert.ok(abs(side)+r<=p.half+.2,`${d},${side} hangs off the road`)
   for(const o of posts)assert.ok(hypot(o[0]-x,o[1]-z)>o[2]+r,`${d},${side} in a post`)
   for(const o of loose)assert.ok(hypot(o.x-x,o.z-z)>(o.wide??.5)+r*.6,`${d},${side} in ${o.id??o.kind}`)
 }
 // Cars line up on the road without touching.
 const slots=Array.from({length:8},(_,i)=>grid(track,i))
 slots.forEach((a,i)=>{assert.ok(abs(kitchen.near(a.x,a.z).off)<path[0].half-1);for(const b of slots.slice(0,i))assert.ok(hypot(a.x-b.x,a.z-b.z)>2.2)})
})

test('both ways round the toaster are open, and a rescue never lands in front of it',()=>{
 for(const p of path)if(p.distance>toaster.from-4&&p.distance<toaster.to+4){
   assert.ok(p.half-toaster.half>3.5,'gap at '+p.distance)
   for(const s of [-1,1])for(let o=toaster.half+1.2;o<p.half;o+=.4)for(const q of posts)assert.ok(hypot(q[0]-(p.x-p.dz*o*s),q[1]-(p.z+p.dx*o*s))>q[2]+.6,'post in the lane')
 }
 for(let k=0;k<track.gates.length*2;k++){
   const at=respawnAt(track,k)%track.length
   assert.ok(at<toaster.from-20||at>toaster.from+2,'back at '+at)
 }
})

test('whatever steers down the middle goes round the toaster',()=>{
 for(let d=0,side=0;d<length;d+=1){
   side+=max(-8/34,min(8/34,aside(track,d,0,1)-side))
   if(d>toaster.from-1&&d<toaster.to)assert.ok(abs(side)>toaster.half+.5,'the mouse hits it at '+d)
 }
 // A car that has finished is driven on by the game.
 for(const id of ['gymkhana-sti','summit-01']){
   const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),tracker=new Tracker(track),spot=beside(100)
   car.reset(spot.x,spot.z,spot.turn);let past=false
   for(let i=0;i<40/STEP&&!past;i++){const c=racingLine(track,car,tracker,.6);car.step(c.gas,c.steering,c.brake,false);kitchen.rails(car,STEP)
     for(const [x,z,r] of posts)assert.ok(hypot(car.p.x-x,car.p.z-z)>r+.8,id+' hits the toaster')
     past=track.path[tracker.at].distance>200}
   assert.ok(past,id+' gets past')
 }
})

test('every car jumps off the board into the sink and lands on the road, slow or boosted',()=>{
 const [from,lip]=kitchen.ramps[0],side=2
 for(const [id,pace] of [['apex-27',12],['apex-27',24],['gymkhana-sti',18],['summit-01',11],['kdx200-1987',16],['skitter-8',19],['clay-comet',18],['tall-order',12],['cragjack',12],['dust-baron',12]]){
   const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),spot=beside(from-6,side),kart=createKart()
   kart.set(COURSE,true);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*pace,0,-cos(spot.turn)*pace)
   let air=0,most=0,top=0
   for(let i=0;i<2.4/STEP;i++){
     const n=kitchen.near(car.p.x,car.p.z),goal=beside(n.p.distance+9,n.p.distance<205?side:0),a=Math.atan2(car.p.x-goal.x,car.p.z-goal.z)-car.yaw
     car.power=car.hold=1;kart.before(car);car.step(1,max(-1,min(1,2*Math.atan2(sin(a),cos(a)))),false,false);kitchen.rails(car,STEP);kart.after(car,STEP,{c:{gas:1}})
     if(car.wheels.some(w=>w.load>0))air=0;else most=max(most,air+=STEP)
     top=max(top,car.p.y-height(car.p.x,car.p.z))
     assert.ok(1-2*(car.q.x**2+car.q.z**2)>.35,`${id} at ${pace} rolls over`)
   }
   const n=kitchen.near(car.p.x,car.p.z)
   if(process.env.SHOW)console.log(id,pace,'air',most.toFixed(2),'height',top.toFixed(1),'ends at',n.p.distance|0,n.off.toFixed(1),'pace',car.v.length().toFixed(1))
   assert.ok(most>.35&&most<1.6,`${id} at ${pace}: ${most.toFixed(2)} s in the air`)
   assert.ok(n.p.distance>lip+10&&abs(n.off)<n.p.right,`${id} at ${pace} ends off the road`)
 }
})

test('the way across the hob is open, joins the lap at both ends and counts as part of it',()=>{
 const [cut]=kitchen.cuts,ride=(id,{boost=false,pace=17,player=false}={})=>{
   const vehicle=vehicles.find(v=>v.id===id),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart(),spot=beside(cut.from-14,-2),tracker=new Tracker(track)
   kart.set(COURSE,!player);car.reset(spot.x,spot.z,spot.turn);car.v.set(-sin(spot.turn)*pace,0,-cos(spot.turn)*pace)
   let t=0,last=0,back=0,used=false
   for(;t<14;t+=STEP){
     let near=0,best=1e9;cut.path.forEach((p,i)=>{const d=hypot(p.x-car.p.x,p.z-car.p.z);if(d<best){best=d;near=i}})
     const p=tracker.find(car.p),end=near>cut.path.length-10,q=end?beside(p.distance+9,-3):cut.path[min(cut.path.length-1,near+16)],a=Math.atan2(car.p.x-q.x,car.p.z-q.z)-car.yaw
     if(boost&&!used&&p.distance>cut.from-6){used=true;kart.boost(1.6,1)}
     const c=kart.controls(car,{gas:1,steering:max(-1,min(1,2.2*Math.atan2(sin(a),cos(a))))},false)
     car.power=car.hold=1;kart.before(car);car.step(c.gas,c.steering,false,false);kitchen.rails(car,STEP);kart.after(car,STEP,{c})
     back=max(back,last-p.distance);last=p.distance
     assert.ok(tracker.off<max(p.left,p.right)+1.5,id+' counts as off the road at '+p.distance)
     if(p.distance>cut.to+6)break
   }
   assert.ok(back<8,id+' falls back by '+back);assert.ok(t<13,id+' gets through');return t
 }
 for(const id of ['gymkhana-sti','apex-27','summit-01','cragjack','skitter-8']){const slow=ride(id),quick=ride(id,{boost:true});assert.ok(slow>quick+1,`${id}: ${slow} without a boost, ${quick} with one`)}
 // The help at the edge of the road lets a player in, and does not push about on it.
 for(const boost of [false,true])for(const id of ['gymkhana-sti','summit-01']){const own=ride(id,{boost,player:true}),other=ride(id,{boost});assert.ok(abs(own-other)<.45,`${id}: a player needs ${own}, a computer driver ${other}`)}
 // Smooth from the lap onto it, everywhere.
 for(const p of cut.path)for(const o of [-2.5,0,2.5]){const h=d=>height(p.x-p.dz*o+p.dx*d,p.z+p.dx*o+p.dz*d);assert.ok(abs(h(.8)-h(0))<.4,'step at '+p.s)}
 // Every gate it runs past can be crossed on it, and the barrier is left out only there.
 for(const p of cut.path){const m=kitchen.main({x:p.x,y:0,z:p.z}),n=kitchen.near(m.x,m.z);assert.ok(n.p.cut===undefined&&abs(n.off)<=max(n.p.left,n.p.right))}
 for(const s of [-1,1])for(const p of path)if(kitchen.open(p,s))assert.ok(s<0&&p.distance>cut.from-12&&p.distance<cut.to+12,'gap at '+p.distance)
})

test('the camera stays out of the toaster',()=>{
 let last=0
 for(let d=toaster.from-16;d<toaster.to+12;d+=.5){
   const p=beside(d,-3.4);kitchen.aside(p);const n=kitchen.near(p.x,p.z)
   if(d>toaster.from-1&&d<toaster.to+1)assert.ok(abs(n.off)>toaster.half+.8,'inside at '+d)
   assert.ok(!last||abs(n.off-last)<.6,'jumps at '+d);last=n.off
 }
})

test('every part of the lap has a name',()=>{
 for(const [d,name] of sections)assert.equal(regionAt(beside(d+3).x,beside(d+3).z)[0],name)
})

test('the walls turn a car back along the road at any speed, all the way round',()=>{
 const vehicle=vehicles.find(v=>v.id==='apex-27'),car=new (driverOf(vehicle))(height,raceTune(tune(vehicle,[]))),kart=createKart()
 for(let d=8;d<length;d+=31)for(const side of [-1,1]){
   if(d>toaster.from-30&&d<toaster.to+8)continue
   const {x,z,p}=beside(d),a=Math.atan2(-p.dx,-p.dz)-side*.7
   kart.set(-1,true);car.reset(x,z,a);car.v.set(-sin(a)*18,0,-cos(a)*18)
   for(let i=0;i<1.6/STEP;i++){car.step(1,0,false,false);kitchen.rails(car,STEP)
     const s=kitchen.near(car.p.x,car.p.z);assert.ok(s&&s.off<s.p.right+.4&&-s.off<s.p.left+.4,`through the wall at ${d} ${side}`)}
   assert.ok(Number.isFinite(car.p.y)&&car.p.y<height(car.p.x,car.p.z)+4,`thrown up at ${d}`)
 }
})

test('nothing in the air comes down on the road, and the train keeps off it',()=>{
 for(const [id,flight] of Object.entries(life.flights))for(let t=0,last=null;t<300;t+=.1){
   const at=flight(t),{x0,x1,z0,z1}=kitchen.bounds
   // Between two darts there is nothing in the air.
   if(!at){assert.equal(id,'dart');last=null;continue}
   const [x,y,z]=at
   if(x>x0&&x<x1&&z>z0&&z<z1)assert.ok(y>height(x,z)+5,`${id} at ${t}`)
   if(last)assert.ok(hypot(x-last[0],y-last[1],z-last[2])<3,id+' jumps')
   last=at
 }
 for(let t=0;t<43200;t+=.7){
   const at=Object.values(life.flights).map(flight=>flight(t))
   for(const [a,b] of [[0,1],[0,2],[1,2]])if(at[a]&&at[b])assert.ok(hypot(...at[a].map((v,k)=>v-at[b][k]))>6,`${a} and ${b} meet at ${t}`)
 }
 for(let s=0;s<life.railLength;s+=.5){const {x,z}=life.railAt(s),n=kitchen.near(x,z);if(n)assert.ok(n.off>n.p.right+1||-n.off>n.p.left+1,'train on the road at '+s)}
})

test('loose things start on the ground, off the racing line',()=>{
 assert.equal(debris[COURSE],loose);assert.ok(solids(COURSE,height).length>=posts.length)
 for(const o of loose){const n=kitchen.near(o.x,o.z);assert.ok(n,'off the track');assert.ok(abs(n.off)<max(n.p.left,n.p.right),'in the wall')}
})

test('eight cars of each level finish a lap without getting stuck',()=>{
 for(const level of [0,1,2])for(const cup of cups.filter(c=>!c.air)){
   const bots=Array.from({length:8},(_,i)=>({id:'b'+i,car:cup.cars[i%cup.cars.length],settings:[],skill:i/7,slot:i}))
   const f=createField({course:COURSE,laps:1,bots,level});for(let i=0;i<20;i++)f.step();f.go()
   for(let i=0;i<130/STEP&&!f.field.every(c=>c.time!==null);i++){f.step();f.news()}
   for(const c of f.field){assert.ok(c.time!==null,`${cup.name} level ${level}: car ${c.car} never finished`);assert.ok(c.recoveries<=1,`${cup.name} level ${level}: car ${c.car} recovered ${c.recoveries} times`)}
 }
})
