// Summit bells: a truck can climb to each, fits under it and rings it once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {fleet} from '../ridgeline/app/models.js'
import {GATE,bellPosts,createBells,summits} from '../ridgeline/app/bells.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {solidField} from '../ridgeline/app/props.js'
import {rallyGap,rallyHalf} from '../ridgeline/app/rally.js'
import {events} from '../ridgeline/app/trials.js'
import {hidden} from '../ridgeline/app/treasure.js'
import {anchors} from '../ridgeline/app/shared.js'
const {hypot,sin,cos,abs}=Math
const {height}=buildWorld(),field=solidField(bellPosts.map(([x,z,r,h])=>({x,z,r,y0:height(x,z)-.3,y1:height(x,z)+h})))

test('the bells stand on high ground, clear of roads, trials, nuts and winch points',()=>{
 assert.equal(summits.length,5)
 for(const {x,z} of summits){
   const y=height(x,z),label=x+','+z
   const round=Array.from({length:16},(_,k)=>height(x+14*cos(k*Math.PI/8),z+14*sin(k*Math.PI/8)))
   assert.ok(y>round.reduce((a,b)=>a+b)/16+.8,label+' is no summit')
   assert.ok(rallyGap(x,z)>rallyHalf+4,label)
   for(const e of events)if(e.course===0&&e.path&&e.offroad)assert.ok(e.path.every(p=>hypot(p.x-x,p.z-z)>p.half+3.4),label+' '+e.name)
   for(const [u,v] of hidden[0])assert.ok(hypot(u-x,v-z)>5,label+' hides a nut')
   for(const [u,v] of anchors[0])assert.ok(hypot(u-x,v-z)>4,label)
 }
})

for(const model of fleet)test(model.id+' climbs to every bell',()=>{
 for(const b of summits){
   const close=[1,-1].map(side=>{
     const sim=new Crawler(height,model),X=b.x+side*4.5*sin(b.turn),Z=b.z+side*4.5*cos(b.turn),yaw=Math.atan2(X-b.x,Z-b.z)
     sim.reset(X,Z,yaw)
     let near=9
     for(let i=0;i<9/STEP&&near>1.2;i++){
       const off=(sim.p.x-b.x)*cos(yaw)-(sim.p.z-b.z)*sin(yaw)
       sim.step(.5,Math.max(-1,Math.min(1,off*.8)),false,true);field.bump(sim);near=Math.min(near,hypot(sim.p.x-b.x,sim.p.z-b.z))
     }
     return near
   })
   assert.ok(Math.min(...close)<1.5,b.x+','+b.z+' '+close.map(v=>v.toFixed(2)))
 }
})

test('each bell counts once, all five play together and then start over',()=>{
 const rung=[],counts=[];let done=0
 const game=createBells({height,ring:b=>rung.push(b.note),rang:(n,b)=>{assert.ok(b.x!==undefined,'says which bell');counts.push(n)},all:b=>{assert.ok(b.x!==undefined);done++}})
 const at=b=>[{p:{x:b.x,y:b.y+.6,z:b.z}}],away=[{p:{x:0,y:0,z:0}}],wait=(s,m)=>{for(let t=0;t<s;t+=1/60)game.update(1/60,m)}
 for(const b of game.bells.slice(0,4)){wait(1,at(b));wait(1,away)}
 assert.deepEqual(counts,[1,2,3,4]);assert.equal(rung.length,4,'no second ring while standing there')
 wait(.5,at(game.bells[0]));assert.equal(rung.length,5,'a bell rings again');assert.deepEqual(counts,[1,2,3,4],'but counts once')
 wait(.5,away);wait(.2,at(game.bells[4]));assert.equal(done,1);assert.equal(game.count,5)
 wait(9,away);assert.equal(rung.length,6+12);assert.equal(game.count,0)
 assert.ok(!game.bells.some(b=>b.swing>.2))
 wait(.1,[{p:{x:game.bells[0].x,y:game.bells[0].y+9,z:game.bells[0].z}}]);assert.equal(game.count,0,'flying over does not ring')
 assert.ok(GATE.half>2&&GATE.mouth>1.9)
})
