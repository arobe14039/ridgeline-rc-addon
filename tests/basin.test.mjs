// Geyser Basin on Red Rock Pass: the land, the Copperhead, its bridge and the geysers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {buildWorld,offWorld,extent,tiles} from '../ridgeline/app/world.js'
import {basin,bridge,copperPath,copperLength,copperHalf,copperStart,copperLine,beside,ways,wayAt,stands,geysers,geyserAt,geyserLift} from '../ridgeline/app/basin.js'
import {rallyLength} from '../ridgeline/app/rally.js'
import {solids,solidField} from '../ridgeline/app/props.js'
import {tours} from '../ridgeline/app/trials.js'
import {Lap} from '../ridgeline/app/trials.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'
import {fleet} from '../ridgeline/app/models.js'
const {hypot,abs,sin,cos,atan2,max,min}=Math
const {terrain,land,height,wild}=buildWorld(),ground=height.ground

test('the new land joins the old one without a step or a gap',()=>{
 const A=terrain.attributes.position,B=land.attributes.position,line=basin.cols+1
 for(let j=0;j<=basin.rows;j++){
   const a=j*line,b=(j+40)*721+720
   for(const k of ['getX','getY','getZ'])assert.equal(B[k](a),A[k](b))
 }
 for(let z=basin.z0+1;z<basin.z1;z+=1.7)assert.ok(abs(ground(extent-.01,z)-ground(extent+.01,z))<.12,'at '+z)
 assert.equal(tiles(land,basin.cols).reduce((n,g)=>n+g.index.count,0),land.index.count)
 assert.ok(!offWorld(180,0,12)&&!offWorld(108,3,12)&&offWorld(180,130)&&offWorld(255,0))
})
test('the road lies where the lap says, a little longer than the rally',()=>{
 assert.ok(copperLength>rallyLength*1.1&&copperLength<rallyLength*1.3)
 for(const p of copperPath){
   if(p.over){assert.ok(abs(height(p.x,p.z,p.y+1)-p.y)<.02);continue}
   assert.ok(abs(ground(p.x,p.z)-p.y)<.3,`${p.x}, ${p.z}`)
   for(const s of [-1,1]){const [x,z]=beside(p,s*(copperHalf-.5));if(hypot(p.x-bridge.x,p.z-bridge.z)>22)assert.ok(abs(copperLine(x,z))<copperHalf+.3)}
 }
})
test('there is room for everything under the bridge, and a floor on it',()=>{
 for(let u=-copperHalf;u<=copperHalf;u+=1)for(let v=-7;v<=7;v+=1){
   const x=bridge.x+u,z=bridge.z+v,low=ground(x,z)
   assert.ok(height(x,z,low+.6,1.6)<low+.05,'below, at '+x+', '+z);assert.ok(bridge.y-bridge.thick-low>4.6)
   assert.ok(abs(height(x,z,bridge.y+.6)-bridge.y)<.01,'on it');assert.ok(abs(height.roof(x,z,low+.6)-bridge.y+bridge.thick)<.01)
 }
})
test('nothing solid stands on the track, on the ways in or beyond the land',()=>{
 for(const o of solids(0,ground,wild.solid)){
   if(o.x<108||o.low)continue
   for(const p of copperPath)if(hypot(p.x-o.x,p.z-o.z)<copperHalf+o.r){
     // The gantry's beam, the rails and legs of the bridge are above or below the driver here.
     assert.ok(o.y0>p.y+2.4||o.y1<p.y-.3,`${o.x}, ${o.z} from ${o.y0} to ${o.y1}, road at ${p.y}`)
   }
   const way=wayAt(o.x,o.z);if(way&&o.y1>ground(o.x,o.z)+.3)assert.ok(way.d>way.way.half*.7+o.r||o.x>126,'way in at '+o.x+', '+o.z)
 }
 for(const [name,x,z] of stands)assert.ok(abs(ground(x+1.5,z)-ground(x-1.5,z))<.12&&abs(ground(x,z+1.5)-ground(x,z-1.5))<.12,name+' stands level')
})
const field=solidField(solids(0,ground,wild.solid).filter(o=>!o.low))
function drive(car,path,{pace,seconds,step=()=>{},loop}){
 let at=path.reduce((b,p,i)=>hypot(p.x-car.p.x,p.z-car.p.z)<hypot(path[b].x-car.p.x,path[b].z-car.p.z)?i:b,0),wide=0,done=0
 for(let t=0;t<seconds;t+=1/120){
   for(let k=0;k<20;k++){const n=loop?(at+1)%path.length:min(at+1,path.length-1);if(n===at||hypot(path[n].x-car.p.x,path[n].z-car.p.z)>hypot(path[at].x-car.p.x,path[at].z-car.p.z))break;at=n;done++}
   const v=hypot(car.v.x,car.v.z),aim=path[loop?(at+Math.round((2.6+v*.32)/.4))%path.length:min(path.length-1,at+Math.round((2.6+v*.32)/.4))],yaw=atan2(car.p.x-aim.x,car.p.z-aim.z)
   car.step(v<pace?1:0,max(-1,min(1,sin(yaw-car.yaw)*2.5)),v>pace*1.15,false);field.bump(car);wide=max(wide,hypot(path[at].x-car.p.x,path[at].z-car.p.z))
   if(step(t)||!loop&&at>=path.length-5)break
 }
 return {wide,done}
}
for(const model of fleet)test(model.id+' drives a counted lap of the Copperhead and both ways in',()=>{
 const tuned=roamTune(tune(model,[])),event=tours.find(e=>e.id==='copperhead'),lap=new Lap(event,1/120),car=new Crawler(height,tuned);let time=0
 car.reset(copperStart.x,copperStart.z,copperStart.a)
 const {wide}=drive(car,copperPath,{pace:13,seconds:90,loop:true,step:()=>{lap.step(car);return time=!!lap.finished}})
 assert.ok(wide<copperHalf,'stays on the road');assert.ok(time,'the lap counts')
 for(const {line} of ways)for(const l of [line,[...line].reverse()]){
   const path=[];for(let i=0;i+1<l.length;i++){const [a,b]=l[i],[u,v]=l[i+1],n=Math.ceil(hypot(u-a,v-b)/.4);for(let k=0;k<n;k++)path.push({x:a+(u-a)*k/n,z:b+(v-b)*k/n})}
   const rig=new Crawler(height,tuned);rig.reset(path[0].x,path[0].z,atan2(path[0].x-path[9].x,path[0].z-path[9].z))
   drive(rig,path,{pace:8,seconds:22});const end=path.at(-1);assert.ok(hypot(end.x-rig.p.x,end.z-rig.p.z)<6,'gets through')
   assert.ok(rig.q.x**2+rig.q.z**2<.5,'on its wheels')
 }
})
test('a geyser lifts a truck that waits on it, and lets it down on its wheels',()=>{
 for(const g of geysers){
   const car=new Crawler(height,roamTune(tune(fleet[0],[])));car.reset(g.x,g.z,0);let top=0,seen=0
   const from=(g.every-g.at)%g.every-1
   for(let t=0;t<12;t+=1/120){car.step(0,0,true,false);if(geyserLift(car,from+t,1/120))seen++;top=max(top,car.p.y-g.y)}
   assert.ok(seen>60&&top>2&&top<g.blow,`goes up ${top}`);assert.ok(car.q.x**2+car.q.z**2<.5&&Number.isFinite(car.p.y))
 }
 // Quiet most of the time, and never with a jump in its strength.
 for(const g of geysers){let last=geyserAt(g,0)[0];for(let t=0;t<g.every;t+=.02){const p=geyserAt(g,t)[0];assert.ok(p>=0&&p<=1&&(abs(p-last)<.2));last=p}}
})
