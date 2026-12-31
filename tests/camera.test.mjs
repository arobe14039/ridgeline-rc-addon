// The chase camera on every offroad trial: nothing may come between the lens
// and the vehicle, above all on the steep ways down.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createCrane,createChase,clearDistance,blocked} from '../ridgeline/app/camera.js'
import {events} from '../ridgeline/app/trials.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight} from '../ridgeline/app/playroom.js'
import {buildYard} from '../ridgeline/app/yard.js'
import {run} from './trial-driver.mjs'
const {sin,cos,abs,max,min,hypot,PI}=Math
const grounds=[()=>buildWorld().height,()=>surface(paperHeight),()=>playHeight,null,buildYard]
const DT=1/60
function film(event,model,height,[dist,high],see){
 const crane=createCrane(),chase=createChase(),field=solidField(solids(event.course,height).filter(o=>o.r>=.3))
 const hides=(x,y,z)=>(event.course===2?blocked(x,y,z):height(x,z,y,.15)>y-.15)||!!field.near(x,z)?.some(o=>y>o.y0&&y<o.y1&&hypot(x-o.x,z-o.z)<o.r+.1)
 let tick=0
 return run(event,model,height,{spy:(car,_,placed)=>{
   if(++tick%3)return
   if(placed||tick===3){chase.reset(car.p,car.yaw);crane.reset()}
   chase.follow(car.p,car.yaw,DT,{hold:car.airTime>.12||car.q.x**2+car.q.z**2>.46})
   const pivot={x:car.p.x,y:car.p.y+.46,z:car.p.z},lens={x:car.p.x+dist*sin(chase.heading)+chase.drift.x,y:chase.level+high,z:car.p.z+dist*cos(chase.heading)+chase.drift.z}
   if(event.course!==2)lens.y=chase.above(lens.x,lens.y,lens.z,DT,(x,z)=>height(x,z,car.p.y))
   const plain={...lens},kept=crane.place(pivot,lens,car.v,DT,hides)
   see(pivot,lens,plain,kept)
 }})
}
for(const course of [0,1,2,4]){
 const height=grounds[course]()
 for(const [i,event] of events.filter(e=>e.offroad&&e.course===course&&!e.spots).entries())test('the vehicle stays in view on '+event.name,()=>{
   for(const [id,view] of [[['furrowby','summit-01','thistlejack'][i%3],[6.5,3.28]],['nettlewasp-200',[4,2.56]]]){
     const strict=(x,y,z)=>height(x,z,y,.02)>y-.02
     let frames=0,hidden=0,close=0
     const r=film(event,tune(vehicles.find(v=>v.id===id),[]),height,view,(pivot,lens,plain,kept)=>{
       const free=to=>clearDistance(pivot,to,strict)>=hypot(to.x-pivot.x,to.y-pivot.y,to.z-pivot.z)-1e-6
       frames++;hidden+=!free(lens);close+=kept<.5
     })
     assert.ok(r.done)
     assert.ok(hidden<=frames*.002,`${id} hidden in ${hidden} of ${frames} frames`)
     assert.ok(close<=frames*.02,`${id} too close in ${close} of ${frames} frames`)
   }
 })
}
test('the crane rises over a wall behind, goes past a post, and comes back',()=>{
 const drive=(solid,frames,crane=createCrane())=>{let lens;for(let i=0;i<frames;i++){lens={x:0,y:2.4,z:6.5};crane.place({x:0,y:1,z:0},lens,{x:0,y:0,z:0},DT,solid)}return {lens,crane}}
 const wall=(x,y,z)=>z>2&&z<2.6&&y<4
 const over=drive(wall,90)
 assert.ok(over.crane.up>.6&&Math.abs(over.crane.round)<.05)
 assert.ok(Math.abs(hypot(over.lens.x,over.lens.y-1,over.lens.z)-hypot(1.4,6.5))<.05,'at the same distance')
 const back=drive(()=>false,300,over.crane)
 assert.ok(back.crane.up<.01&&Math.abs(back.lens.y-2.4)<.05)
 const post=drive((x,y,z)=>hypot(x,z-3)<.4,90)
 assert.ok(Math.abs(post.crane.round)>.1&&post.crane.up<.2,'round a post, not over it')
 // Shut in on every side, it comes close instead of looking through a wall.
 const box=drive((x,y,z)=>hypot(x,y-1,z)>2,90)
 assert.ok(hypot(box.lens.x,box.lens.y-1,box.lens.z)<2.01)
})
// ---- The float of the chase camera ----
// Drives along `path(t)`, which gives [x, y, z, yaw], and returns what the lens did.
function chaseAlong(path,seconds,frame){
 const chase=createChase(),out=[]
 const at=t=>{const [x,y,z,yaw]=path(t);return [{x,y,z},yaw]}
 chase.reset(...at(0))
 for(let t=0,i=0;t<seconds-1e-9;i++){
   const dt=min(frame(i),seconds-t);t+=dt
   chase.follow(...at(t),dt)
   out.push({t,heading:chase.heading,level:chase.level,x:chase.drift.x,z:chase.drift.z})
 }
 return out
}
const last=list=>list.at(-1),straight=t=>[0,0,-12*t,0]
test('the camera swings wide in a turn, comes round after it, and never past it',()=>{
 // Full speed ahead, then a quarter turn in half a second.
 const turn=t=>{const a=PI/2*max(0,min(1,(t-1)*2));return [0,0,0,a]},run=chaseAlong(turn,5,()=>DT)
 const mid=run.find(f=>f.t>=1.5)
 assert.ok(PI/2-mid.heading>.35,'it lags behind the car')
 assert.ok(abs(last(run).heading-PI/2)<.01,'it comes back behind the car')
 assert.ok(run.every(f=>f.heading<PI/2+.005),'without swinging past')
})
test('the camera falls back when the car pulls away, closes up when it stops, within reach',()=>{
 const go=t=>[0,0,t<1?0:t<3?-12*(t-1):-24,0],run=chaseAlong(go,6,()=>DT)
 const z=run.map(f=>f.z)
 assert.ok(max(...z)>.5&&max(...z)<1.2,'back by '+max(...z))
 assert.ok(min(...z)<-.5&&min(...z)>-1.2,'closer by '+min(...z))
 assert.ok(abs(last(z))<.01)
})
test('bumps move the car in the picture, not the picture',()=>{
 const ruts=t=>[0,.12*sin(t*2*PI*4),-8*t,.05*sin(t*2*PI*6)],run=chaseAlong(ruts,4,()=>DT).slice(120)
 const swing=k=>max(...run.map(f=>f[k]))-min(...run.map(f=>f[k]))
 assert.ok(swing('level')<.24*.4,'level moves '+swing('level'))
 assert.ok(swing('heading')<.1*.3,'heading moves '+swing('heading'))
 const climb=chaseAlong(t=>[0,5*t,-9*t,0],4,()=>DT)
 assert.ok(abs(last(climb).level-20)<.9,'it keeps up on a long climb')
})
test('the float is the same at every frame rate, also an uneven one',()=>{
 const path=t=>[4*sin(t),.3*sin(t*3),-9*t,.7*sin(t*1.4)]
 const runs=[()=>1/30,()=>1/60,()=>1/175,i=>[1/60,1/40,1/90,1/55][i%4]].map(f=>last(chaseAlong(path,5,f)))
 for(const r of runs)for(const k of ['heading','level','x','z'])assert.ok(abs(r[k]-runs[2][k])<.07,k+' differs by '+abs(r[k]-runs[2][k]))
})
test('a slide does not throw the picture round',()=>{
 const slide=chaseAlong(t=>[0,0,-12*t,t<1?0:.6],4,()=>DT)
 assert.ok(last(slide).heading>.1&&last(slide).heading<.3,'heading '+last(slide).heading)
})
test('in ordinary driving a post that flashes past does not move the crane, a wall does, gently',()=>{
 const crane=createCrane();let lens,before,jump=0
 const drive=(solid,frames)=>{for(let i=0;i<frames;i++){
   lens={x:0,y:2.4,z:6.5};crane.place({x:0,y:1,z:0},lens,{x:0,y:0,z:0},DT,solid,true)
   if(before)jump=max(jump,hypot(lens.x-before.x,lens.y-before.y,lens.z-before.z))
   before={...lens}
 }}
 drive(()=>false,5);drive((x,y,z)=>z>2&&z<2.6,10);drive(()=>false,30)
 assert.equal(crane.up,0);assert.equal(crane.round,0)
 drive((x,y,z)=>z>2&&z<2.6&&y<4,200)
 assert.ok(crane.up>.6,'up over the wall')
 assert.ok(jump<.14,'largest move in one frame '+jump)
})
test('the lens glides over rough ground without touching it',()=>{
 const chase=createChase(),ground=(x,z)=>z<-10&&z>-14?1.4:0
 chase.reset({x:0,y:0,z:0},0)
 let y=.8,worst=0
 for(let i=0;i<300;i++){
   const z=-i*8/60,next=chase.above(0,.8,z,DT,ground)
   if(i){worst=max(worst,abs(next-y))}
   y=next
   assert.ok(y>=ground(0,z)+.2,'clear of the ground at '+z)
 }
 assert.ok(worst<.2,'largest move in one frame '+worst)
 assert.ok(y<.85,'and comes back down')
})
