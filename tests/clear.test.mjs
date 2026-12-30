// Nothing fixed stands on a ramp, where it begins or ends, or on a road. Alex met a
// lantern in the middle of one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {solids,debris} from '../ridgeline/app/props.js'
import {buildWorld,cartonJumps as desertJumps} from '../ridgeline/app/world.js'
import {plan} from '../ridgeline/app/wild.js'
import {surface,paperHeight,jumps as kitchenJumps,cupPath} from '../ridgeline/app/tabletop.js'
import {tourPath,ROAD} from '../ridgeline/app/pizzeria.js'
import {playHeight,track} from '../ridgeline/app/playroom.js'
import {labHeight,cartonJumps as labJumps} from '../ridgeline/app/lab.js'
import {buildYard,pieces,scramble,laneHalf} from '../ridgeline/app/yard.js'
import {rallyPath,rallyHalf} from '../ridgeline/app/rally.js'
import {layout as gamesTrack} from '../ridgeline/app/gamesroom.js'
import {stages} from '../ridgeline/app/stages.js'
import {ground} from '../ridgeline/app/bots.js'
import {raceCourses} from '../ridgeline/app/racecourses.js'
const {sin,cos,abs,max,hypot,PI}=Math
const world=buildWorld().height,heights=[world.ground,surface(paperHeight),(x,z)=>playHeight(x,z,-1),labHeight,buildYard(),...raceCourses.slice(5).map(c=>ground(c.COURSE))]
const fixed=heights.map((h,i)=>solids(i,h,i?[]:plan(h).solid)),loose=debris.map(list=>list.filter(o=>!o.flex))
// Homemade jumps start at x, z and run along `turn`. Boards slope along their heading.
const jump=({x,z,w,line,turn=0})=>{const d=line.at(-1)[0];return {x:x+cos(turn)*d/2,z:z-sin(turn)*d/2,a:turn+PI/2,w,d}}
const ramps=[desertJumps.map(jump),kitchenJumps.map(jump),[],labJumps.map(jump),pieces.filter(o=>o.type==='box'&&abs(o.y2-o.y1)>.3)]
// How far a round thing is outside a strip with `run` of open ground at both ends.
export const outside=(o,ramp,run)=>{
 const dx=o.x-ramp.x,dz=o.z-ramp.z,u=dx*cos(ramp.a)-dz*sin(ramp.a),v=dx*sin(ramp.a)+dz*cos(ramp.a)
 return hypot(max(0,abs(u)-ramp.w/2),max(0,abs(v)-ramp.d/2-run))
}
const names=['Red Rock Pass','Kitchen','Playroom','Proving Ground','Backyard',...raceCourses.slice(5).map((c,i)=>'race track '+(i+5))]
ramps.forEach((list,course)=>test('ramps are clear: '+names[course],()=>{
 const found=[]
 // The Kitchen's lamps hang from the ceiling, far above every ramp.
 for(const ramp of list){
   const own=stages.some(s=>s.course===course&&s.path.some(p=>hypot(p.x-ramp.x,p.z-ramp.z)<3))
   if(own)continue
   for(const o of fixed[course])if(!(course===1&&o.y0>40)&&outside(o,ramp,6)<o.r+.3)found.push(`post ${o.x.toFixed(1)}, ${o.z.toFixed(1)} r ${o.r} at the ramp ${ramp.x.toFixed(1)}, ${ramp.z.toFixed(1)}`)
   // No step in the ground either: a can, a box, a stone.
   const at=(u,v)=>heights[course](ramp.x+u*cos(ramp.a)+v*sin(ramp.a),ramp.z-u*sin(ramp.a)+v*cos(ramp.a))
   for(const e of [-1,1])for(let u=.2-ramp.w/2;u<ramp.w/2;u+=.4)for(let v=ramp.d/2+.3;v<ramp.d/2+5;v+=.2){
     const step=at(u,e*(v+.2))-at(u,e*v)
     if(step>.6){found.push(`a step of ${step.toFixed(1)}, ${v.toFixed(1)} from the middle of the ramp ${ramp.x.toFixed(1)}, ${ramp.z.toFixed(1)}, end ${e}`);break}
   }
   for(const o of loose[course])if(outside(o,ramp,4)<.3)found.push(`${o.kind} ${o.x.toFixed(1)}, ${o.z.toFixed(1)} at the ramp ${ramp.x.toFixed(1)}, ${ramp.z.toFixed(1)}`)
 }
 assert.deepEqual(found,[])
}))
// Roads: [points, half width that has to be free].
const roads=[[rallyPath,()=>rallyHalf-.6],[cupPath,p=>(p.half??3)-.3],[gamesTrack.path,p=>p.half-.3],null,[scramble,()=>laneHalf-.4],...raceCourses.slice(5).map(c=>[c.layout.path,p=>p.half-.3])]
const more=[[1,tourPath,()=>ROAD.half,'Pizza Run']]
;[...roads.map((r,i)=>r&&[i,...r,names[i]]),...more].forEach(road=>{if(road)test('the road is clear: '+road[3],()=>{
 const [course,path,half]=road,found=new Set()
 for(const p of path){
   const y=p.y??p.lift
   // What spans the rally's road high up is not in the way.
   // A thing the track splits round is meant to be there.
   if(raceCourses[course]?.layout.islands.some(([a,b])=>p.distance>a-18&&p.distance<b+18))continue
   for(const o of fixed[course])if(hypot(o.x-p.x,o.z-p.z)<o.r+half(p)&&!(course===0&&o.y0>p.y+2.5)&&!(course===1&&o.y0>=3.5)&&(y===undefined||course<5&&course!==2||o.y1>y+.3&&o.y0<y+(course===2?5:1.6)))found.add(`post ${o.x.toFixed(1)}, ${o.z.toFixed(1)} r ${o.r}`)
 }
 assert.deepEqual([...found],[])
})})
