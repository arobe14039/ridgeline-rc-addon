// The chase camera on every offroad trial: nothing may come between the lens
// and the vehicle, above all on the steep ways down.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createCrane,clearDistance,blocked} from '../ridgeline/app/camera.js'
import {events} from '../ridgeline/app/trials.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {playHeight} from '../ridgeline/app/playroom.js'
import {buildYard} from '../ridgeline/app/yard.js'
import {run} from './trial-driver.mjs'
const {sin,cos,atan2,exp,max,hypot}=Math
const grounds=[()=>buildWorld().height,()=>surface(paperHeight),()=>playHeight,null,buildYard]
const DT=1/60
function film(event,model,height,[dist,high],see){
 const crane=createCrane(),field=solidField(solids(event.course,height).filter(o=>o.r>=.3))
 const hides=(x,y,z)=>height(x,z,y,.15)>y-.15||event.course===2&&blocked(x,y,z)||!!field.near(x,z)?.some(o=>y>o.y0&&y<o.y1&&hypot(x-o.x,z-o.z)<o.r+.1)
 let heading=0,level=0,tick=0
 return run(event,model,height,{spy:(car,_,placed)=>{
   if(++tick%3)return
   if(placed||tick===3){heading=car.yaw;level=car.p.y;crane.reset()}
   heading+=atan2(sin(car.yaw-heading),cos(car.yaw-heading))*(1-exp(-DT*17));level+=(car.p.y-level)*(1-exp(-DT*(car.v.y<-2?14:9)))
   const pivot={x:car.p.x,y:car.p.y+.46,z:car.p.z},lens={x:car.p.x+dist*sin(heading),y:level+high,z:car.p.z+dist*cos(heading)}
   lens.y=max(lens.y,height(lens.x,lens.z,car.p.y)+.55)
   const plain={...lens},kept=crane.place(pivot,lens,car.v,DT,hides)
   see(pivot,lens,plain,kept)
 }})
}
for(const course of [0,1,2,4]){
 const height=grounds[course]()
 for(const [i,event] of events.filter(e=>e.offroad&&e.course===course).entries())test('the vehicle stays in view on '+event.name,()=>{
   for(const [id,view] of [[['scx30-k10','summit-01','cj5-1976'][i],[6.5,1.98]],['kdx200-1987',[4,1.26]]]){
     const strict=(x,y,z)=>height(x,z,y,.02)>y-.02
     let frames=0,hidden=0,before=0,close=0
     const r=film(event,tune(vehicles.find(v=>v.id===id),[]),height,view,(pivot,lens,plain,kept)=>{
       const free=to=>clearDistance(pivot,to,strict)>=hypot(to.x-pivot.x,to.y-pivot.y,to.z-pivot.z)-1e-6
       frames++;hidden+=!free(lens);before+=!free(plain);close+=kept<.5
     })
     assert.ok(r.done)
     assert.ok(hidden<=frames*.002,`${id} hidden in ${hidden} of ${frames} frames`)
     assert.ok(close<=frames*.02,`${id} too close in ${close} of ${frames} frames`)
     if(event.grade==='Extreme')assert.ok(before>frames*.03,'the steep ways down would hide it')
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
