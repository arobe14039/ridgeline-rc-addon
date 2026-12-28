import test from 'node:test'
import assert from 'node:assert/strict'
import {createSquad} from '../ridgeline/app/pilots.js'
import {recruit} from '../ridgeline/app/crew.js'
import {cups,finishOf,grid,progress,trackOf,levels} from '../ridgeline/app/race.js'
import {flights,rings,runways,zones,airGround,RUNWAY} from '../ridgeline/app/rings.js'

import {ground,postsOn} from '../ridgeline/app/bots.js'
import {airSpot,racePilot} from '../ridgeline/app/airrace.js'
import {launch,soar} from '../ridgeline/app/wings.js'
import {crossing} from '../ridgeline/app/trials.js'
import {raceTune} from '../ridgeline/app/race.js'
import {tune} from '../ridgeline/app/tuning.js'
import {Vector3,Quaternion} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {STEP} from '../ridgeline/app/physics.js'
import {vehicles} from '../ridgeline/app/models.js'
const cup=cups.find(c=>c.air),seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const team=(count,cars=cup.cars,seed=5)=>recruit(count,cars,{names:[],cars:[]},seeded(seed)).map((b,i)=>({...b,id:i+1,slot:i}))
const log=process.env.LOG?console.log:()=>{}

test('the Flight Cup has a race on every course, for planes only',()=>{
 assert.deepEqual(cup.races.map(r=>r.course).sort(),[0,1,2,3,4])
 assert.ok(cup.cars.length>1&&cup.cars.every(i=>vehicles[i].body==='plane'))
 assert.ok(cups.every(c=>c.air||c.cars.every(i=>vehicles[i].body!=='plane')))
 for(const r of cup.races)assert.equal(trackOf(r),flights[r.course])
})
for(const track of flights){
 const {course,laps,gates}=track,race={course,laps,air:true}
 test(track.name+' keeps its line clear of the ground, posts and the edge',()=>{
   const height=airGround(course,ground(course)),posts=postsOn(course),zone=zones[course]
   for(const [i,[x,y,z]] of track.path.entries()){
     const [X,,Z]=track.path[(i+1)%track.path.length],far=Math.hypot(X-x,Z-z)
     for(const side of [-1.7,0,1.7]){
       const u=x-(Z-z)/far*side,w=z+(X-x)/far*side
       assert.ok(y-1-height(u,w,y-1)>0&&!zone.solid?.(u,y,w),'point '+i+' at '+[x,y,z].map(Math.round))
       for(const o of posts.list)assert.ok(Math.hypot(o.x-u,o.z-w)>o.r+.15||y-.8>o.y1||y+.8<o.y0,'post at '+[o.x,o.z].map(Math.round))
     }
     assert.ok(x>zone.x0&&x<zone.x1&&z>zone.z0&&z<zone.z1&&y<zone.ceiling-6)
   }
 })
 test(track.name+' grid stands on the runway without touching',()=>{
   const spots=Array.from({length:8},(_,i)=>grid(track,i)),strip=runways[course].find(r=>r===track.strip)
   spots.forEach((s,i)=>{
     const dx=s.x-strip.x,dz=s.z-strip.z,across=Math.abs(dx*Math.cos(s.a)-dz*Math.sin(s.a))
     assert.ok(across<RUNWAY.width/2-1)
     for(const o of spots.slice(0,i))assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>2.9)
   })
   // Furthest ahead first.
   const first=spots.map(s=>progress(track,0,s));assert.ok(first[0]>first[7])
 })
 for(const [level,name] of levels.entries())test('a full grid races '+track.name+' on '+name,()=>{
   const f=createSquad({...race,bots:team(8),level}),news=[]
   for(let i=0;i<60;i++)f.step()
   assert.ok(f.field.every(c=>!c.sim.air&&c.passed===0),'they wait for the start');f.go()
   for(let i=0;i<170/STEP&&f.field.some(c=>c.time===null);i++){f.step();news.push(...f.news())}
   log(track.name,name,f.field.map(c=>vehicles[c.car].id[0]+(c.time?.toFixed(1)??'-')+'/'+c.recoveries).join(' '))
   for(const c of f.field){
     assert.ok(c.time!==null,c.name+' finished')
     assert.ok(c.recoveries<=2,c.name+' recovered '+c.recoveries+' times')
     assert.deepEqual(news.filter(r=>r[0]===c.id).map(r=>r[1]),Array.from({length:laps*gates.length+1},(_,i)=>i+1))
   }
   assert.equal(f.rows()[0].length,55);assert.ok(f.rows().flat().every(Number.isFinite))
 })
}
test('all planes lap within four percent of each other',()=>{
 for(const {course,laps,name} of flights){
   const times=cup.cars.map(car=>{
     const f=createSquad({course,laps,level:2,bots:[{...team(1,[car])[0],skill:1}]});f.go()
     while(f.field[0].time===null&&f.time<150)f.step()
     return f.field[0].time
   })
   log(name,...times)
   assert.ok(Math.max(...times)/Math.min(...times)<1.04,name+' '+times)
 }
})
// Otherwise a bend right after a hoop can send a plane past the next one again and again.
test('every plane makes the next hoop from where it starts again',()=>{
 for(const track of flights){
   const height=airGround(track.course,ground(track.course)),n=track.gates.length
   for(const car of cup.cars)for(const tries of [1,2])for(let passed=tries>1?0:1;passed<=n;passed++){
     const model=raceTune(tune(vehicles[car],[0,0,0])),sim={p:new Vector3(),v:new Vector3(),q:new Quaternion(),omega:new Vector3(),height,model,yaw:0,steer:0}
     launch(sim,airSpot(track,passed,0,tries))
     const nav={lost:true};let made=false
     for(let t=0;t<(tries>1?3:6)&&!made&&!sim.crashed;t+=STEP){
       const a=sim.p.clone();soar(sim,STEP,racePilot(sim,track,nav,{gas:.9}),zones[track.course])
       made=crossing(track.gates[passed%n],a,sim.p)>=0
     }
     assert.ok(made,track.name+' hoop '+passed+' '+model.id+' try '+tries)
   }
 }
})
