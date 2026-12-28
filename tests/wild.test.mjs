import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,roomAt,camp} from '../ridgeline/app/wild.js'
import {buildWorld,openLane,cartonJumps,jumpGap} from '../ridgeline/app/world.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {tune} from '../ridgeline/app/tuning.js'
import {fleet} from '../ridgeline/app/models.js'
import {rallyPath} from '../ridgeline/app/rally.js'
import {copperPath,copperHalf,wayAt} from '../ridgeline/app/basin.js'
import {runways,RUNWAY,flights} from '../ridgeline/app/rings.js'
import {anchors} from '../ridgeline/app/shared.js'
import {events} from '../ridgeline/app/trials.js'
const {hypot,abs,sin,cos}=Math
const {height}=buildWorld(),ground=height.ground,{things,posts}=plan(ground)

test('boulders, trees and camp leave every way through the desert open',()=>{
 for(const [x,z,r,h] of posts){
   const at=`${x.toFixed(1)},${z.toFixed(1)}`
   if(z<100&&x<108)assert.ok(openLane(x,z)>r+1.4,'trail '+at)
   // Geyser Basin has a track of its own, and two ways in.
   assert.ok(copperPath.every(p=>hypot(p.x-x,p.z-z)>copperHalf+r),'Copperhead '+at)
   const way=wayAt(x,z);if(way&&x>84)assert.ok(way.d>way.way.half*.75+r,'way into the basin '+at)
   assert.ok(rallyPath.every(p=>hypot(p.x-x,p.z-z)>5.4+r),'rally '+at)
   assert.ok(abs(hypot(x,z)-14)>r+1,'lap of camp '+at)
   assert.ok(hypot(x,z)>r+3,'start '+at)
   for(const [u,v] of anchors[0])assert.ok(hypot(u-x,v-z)>r+1.5,'winch point '+at)
   for(const s of runways[0]){
     const u=x-s.x,v=z-s.z
     assert.ok(abs(u*cos(s.a)-v*sin(s.a))>RUNWAY.width/2+r+.6||abs(u*sin(s.a)+v*cos(s.a))>RUNWAY.length/2+8,'runway '+at)
   }
   for(const e of events)if(e.offroad&&e.course===0)for(const p of e.path)assert.ok(hypot(p.x-x,p.z-z)>p.half+r+.3,e.id+' '+at)
   // Nothing solid reaches into a ring.
   const top=ground(x,z)+h
   for(const f of flights)if(f.course===0)for(const g of f.gates)assert.ok(hypot(g.x-x,g.z-z)>r+3.5||(g.y??0)-3.5>top,f.id+' ring '+at)
   // Nor into the way between them.
   for(const f of flights)if(f.course===0)for(const [u,y,v] of f.path)assert.ok(hypot(u-x,v-z)>r+2||y-1.2>top,f.id+' at '+at)
 }
})
test('the plan is the same for everyone and stands on the ground',()=>{
 assert.deepEqual(plan(ground).posts,posts)
 for(const o of things)assert.ok(o.y-ground(o.x,o.z)<4&&o.y-ground(o.x,o.z)>-2,o.scan)
 assert.ok(roomAt(camp.x,camp.z)>3)
 assert.ok(things.length>600)
})
test('cardboard jumps stand level on the sand, can be driven and are clear of everything',()=>{
 for(const {x,z,w,line} of cartonJumps){
   const long=line.at(-1)[0],base=ground(x,z+long/2)
   for(const [v,h] of line)if(h)assert.ok(abs(height(x,z+v)-base-h)<.02,'jump at '+x+', '+(z+v))
   for(let v=0;v<=long;v+=.5)for(const u of [-w/2,0,w/2])assert.ok(abs(ground(x+u,z+v)-base)<.03,'the sand is level at '+(x+u)+', '+(z+v))
   for(const e of events)if(e.course===0&&e.path)for(const p of e.path)assert.ok(jumpGap(p.x,p.z)>(p.half??3)+1,e.id)
   for(const [X,Z,r] of posts)assert.ok(jumpGap(X,Z)>r+1.4,'post at '+X+', '+Z)
   for(const [turn,from] of [[Math.PI,z-5],[0,z+long+5]]){
     const car=new Crawler(height,tune(fleet[0],[])),end=z+long/2+(turn?1:-1)*(long/2+3)
     car.reset(x,from,turn);let least=1
     for(let i=0;i<14*120&&(turn?car.p.z<end:car.p.z>end);i++){car.step(.7,0);least=Math.min(least,1-2*(car.q.x**2+car.q.z**2))}
     assert.ok((turn?car.p.z>=end:car.p.z<=end)&&least>.5,'stuck on the jump at '+x+', '+z)
   }
 }
})
