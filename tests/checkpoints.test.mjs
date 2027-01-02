import test from 'node:test'
import assert from 'node:assert/strict'
import {events,restart,Lap} from '../ridgeline/app/trials.js'
import {ahead,edge} from '../ridgeline/app/checkpoints.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {racer} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
const {hypot,sin,cos}=Math,laps=events.filter(e=>!e.offroad&&!e.ring&&!e.once),run=events.find(e=>e.once),ring=events.find(e=>e.ring),trial=events.find(e=>e.offroad)
const car=(x,y,z)=>({p:{x,y,z},q:{x:0,y:0,z:0,w:1},steer:0,wheels:[]})
// Carries a car through gate i, from just before it to just behind it.
function cross(lap,g,y=0){for(const s of [-.3,.3])lap.step(car(g.x+g.dx*s,g.y??y,g.z+g.dz*s))}
test('the next two checkpoints of a lap, a ring run and a trial',()=>{
 const n=laps[0].gates.length,lap=(running,next,done=false)=>({running,next,done})
 assert.deepEqual(ahead(laps[0],lap(false,0)),[0,1])
 assert.deepEqual(ahead(laps[0],lap(true,1)),[1,2])
 assert.deepEqual(ahead(laps[0],lap(true,n-1)),[n-1,0])
 assert.deepEqual(ahead(laps[0],lap(true,n)),[0,1],'back to the line')
 assert.deepEqual(ahead(ring,lap(false,0)),[1,2])
 assert.deepEqual(ahead(run,lap(false,0)),[0,1])
 assert.deepEqual(ahead(run,lap(true,run.gates.length-1)),[run.gates.length-1,-1],'not round again')
 const last=trial.gates.length-1
 assert.deepEqual(ahead(trial,lap(true,last)),[last,-1])
 assert.deepEqual(ahead(trial,lap(false,last+1,true)),[-1,-1])
})
test('the tag sits on the checkpoint, or at the edge on its side',()=>{
 const box={l:70,r:70,t:150,b:200},at=(x,y,behind=false)=>edge(x,y,behind,1000,600,box)
 assert.deepEqual(at(0,0),{x:500,y:300,out:false,turn:0})
 assert.equal(at(.2,1.2).out,false,'just above the picture is straight on')
 const right=at(3,0),left=at(-3,0),back=at(-.5,0,true)
 assert.ok(right.out&&right.x>900&&right.turn>1&&right.turn<2)
 assert.ok(left.out&&left.x<100&&left.turn<-1&&left.turn>-2)
 assert.ok(back.out&&back.x>500,'behind the eye the sides swap')
 for(let x=-6;x<=6;x+=.5)for(let y=-6;y<=6;y+=.5)for(const behind of [false,true]){
   const p=at(x,y,behind)
   assert.ok(p.x>=69.9&&p.x<=930.1&&p.y>=149.9&&p.y<=400.1,JSON.stringify([x,y,behind,p]))
 }
})
for(const event of laps)test(event.name+': a reset keeps the lap and faces the next checkpoint',()=>{
 const {gates}=event,n=gates.length,lap=new Lap(event,STEP)
 for(let turn=0;turn<2;turn++)for(let i=0;i<n;i++){
   cross(lap,gates[i])
   assert.equal(lap.next,i+1)
   const time=lap.time,spot=restart(event,i,lap.level),dx=-sin(spot.a),dz=-cos(spot.a),to=gates[(i+1)%n]
   assert.ok(Number.isFinite(spot.x+spot.y+spot.z),'checkpoint '+i)
   // Never past the next one, and never far from the last.
   assert.ok((to.x-spot.x)*to.dx+(to.z-spot.z)*to.dz>1||hypot(to.x-spot.x,(to.y??0)-(spot.y??0),to.z-spot.z)>6,'checkpoint '+i)
   assert.ok(event.restarts?.[i]||event.spots?.[i]||hypot(spot.x-gates[i].x,spot.z-gates[i].z)<2)
   assert.ok(event.restarts?.[i]||dx*gates[i].dx+dz*gates[i].dz>.999,'faces the way of the lap')
   // Driving on from there never starts the clock again.
   lap.jump()
   for(let s=0;s<=2;s+=.2)lap.step(car(spot.x+dx*s,spot.y,spot.z+dz*s))
   assert.equal(lap.next,i+1);assert.ok(lap.time>time)
   lap.jump()
 }
 assert.ok(lap.finished.time>0)
})
test('a missed checkpoint: the reset goes to the last one passed',()=>{
 const event=laps[0],lap=new Lap(event,STEP),{gates}=event
 cross(lap,gates[0]);cross(lap,gates[1]);lap.jump()
 cross(lap,gates[3],gates[3].y)
 assert.equal(lap.missed,true)
 const spot=restart(event,lap.next-1,lap.level)
 assert.ok(hypot(spot.x-gates[1].x,spot.z-gates[1].z)<2)
})
test('where the road runs under itself a reset stays on the lane it left',()=>{
 const event=events.find(e=>e.id==='pizza-run'),height=surface(paperHeight),i=13,g=event.gates[i]
 for(const level of [height(g.x,g.z,.5)+.3,height(g.x,g.z,Infinity)+.3]){
   const spot=restart(event,i,level),c=new Crawler(height,tune(racer,[]))
   c.reset(spot.x,spot.z,spot.a,undefined,spot.y+.8)
   assert.ok(Math.abs(height(spot.x,spot.z,spot.y+.8)+.3-level)<1.2,`${level} ${spot.y}`)
 }
})
