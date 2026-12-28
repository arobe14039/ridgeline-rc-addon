// What the wheels throw up on race tracks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {KICKS,floorOf,createKicks} from '../ridgeline/app/kickup.js'
import {raceCourses} from '../ridgeline/app/racecourses.js'
test('every floor of every race track has something to throw up',()=>{
 for(const [course,place] of raceCourses.entries())if(place){
   for(const [,name,,surface] of place.sections)assert.ok(surface==='brick'||KICKS[surface],name+' is made of '+surface)
   const seen=new Set()
   for(const p of place.layout.path)for(const side of [0,(p.right??p.half)-.3,-(p.left??p.half)+.3]){const f=floorOf(course,place,p.x-p.dz*side,p.z+p.dx*side);assert.ok(KICKS[f],course+' '+f);seen.add(f)}
   assert.ok(seen.size>=4,[...seen].join())
 }
})
const roll=(seconds,{fps=60,y=()=>0,...o}={})=>{
 const out=[],show={off:()=>0,add:(kind,p)=>out.push([kind,...p])},up=createKicks(show),rig={},ground=()=>0
 for(let i=0;i<seconds*fps;i++){const z=-16*i/fps;up(rig,[{x:-.4,y:y(i/fps),z},{x:.4,y:y(i/fps),z}],{x:0,z,vx:0,vz:-16,dt:1/fps,nose:{x:0,y:0,z:-1},ground,floor:'clay',...o})}
 return out
}
test('it depends on the way driven, not on the frame rate, and stops in the air and at rest',()=>{
 const a=roll(2,{fps:30}).length,b=roll(2,{fps:120}).length
 assert.ok(a>60&&Math.abs(a-b)<a*.05,a+' '+b)
 assert.equal(roll(2,{y:()=>1}).length,0);assert.equal(roll(1,{vz:0}).length,0)
 assert.ok(roll(2,{far:60}).length<a*.25,'less far away');assert.ok(roll(2,{hard:1}).length>a*1.2,'more in a drift')
 const jump=roll(1.02,{y:t=>t<1?1:0});assert.ok(jump.length>=8,'a burst on landing')
})
