// The games room behind the Playroom, and its race track.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'
import {hall,doorway,layout,tourPath,tourStart,laneHalf,gate,decks,loose,things,inRoad} from '../ridgeline/app/gamesroom.js'
import {playHeight,offRoom,playItems,segments} from '../ridgeline/app/playroom.js'
import {tours,Lap} from '../ridgeline/app/trials.js'
import {solids,solidField,border} from '../ridgeline/app/props.js'
import {stages} from '../ridgeline/app/stages.js'
const {hypot,atan2,sin,cos,min,max,abs,sqrt,round}=Math
const byId=id=>vehicles.find(v=>v.id===id)
const path=layout.path,n=path.length

test('Board Game Boulevard is one closed lap, slightly longer than Playroom Speedway',()=>{
 const speedway=segments.reduce((sum,s)=>sum+s.len,0)
 assert.ok(layout.length>speedway&&layout.length<speedway*1.15,layout.length+' against '+speedway)
 tourPath.forEach((p,i)=>{const q=tourPath[(i+1)%n];assert.ok(hypot(q.x-p.x,q.z-p.z)<.8,'a hole at '+p.distance)})
 for(const p of path){assert.ok(p.x>hall.x0+laneHalf&&p.x<hall.x1-laneHalf&&abs(p.z)<hall.z1-laneHalf,'inside the room at '+p.distance)
  // Bends, not corners.
  assert.ok(abs(p.turn)<1/9,'a corner at '+p.distance)}
})
test('the doorway joins both rooms and the wall beside it holds',()=>{
 const mid=(doorway.z0+doorway.z1)/2,field=solidField(solids(2,(x,z)=>playHeight(x,z,-1))),car=roamTune(tune(byId('tall-order'),[]))
 for(let x=doorway.x0-6;x<doorway.x1+6;x+=.5){assert.ok(!offRoom(x,mid,1));assert.ok(playHeight(x,mid,1)<.7)}
 for(const z of [doorway.z0-8,doorway.z1+8])assert.ok(offRoom((doorway.x0+doorway.x1)/2,z,1))
 const drive=z=>{const sim=new Crawler(playHeight,car);sim.reset(doorway.x0-12,z,-Math.PI/2)
  for(let k=0;k<6/STEP;k++){sim.step(.7,0);field.bump(sim);border(sim,2)}return sim.p.x}
 assert.ok(drive(mid)>doorway.x1,'a truck drives through')
 assert.ok(drive(-40)<doorway.x0+1,'and not through the wall')
})
test('nothing stands or lies on the road, and trials keep off it',()=>{
 for(const p of path)for(const off of [-laneHalf,0,laneHalf])assert.ok(things(p.x-p.dz*off,p.z+p.dx*off)<=.5,'on the road at '+p.distance)
 for(const o of loose)assert.ok(!inRoad(o.x,o.z,.5),`${o.kind} at ${o.x}, ${o.z}`)
 for(const id of ['marble-run','off-the-record'])for(const p of stages.find(s=>s.id===id).path)assert.ok(!inRoad(p.x,p.z,1.5),`${id} at ${p.x}, ${p.z}`)
 for(const post of gate.posts)assert.ok(!inRoad(post.x,post.z,.5))
 assert.ok(decks.every(d=>d.h>8),'the card bridge is high enough for a jump')
 assert.ok(playItems.every(o=>o.x<150),'the toys the server keeps are in the first room')
})
for(const id of ['tall-order','apex-27'])test('a clean lap in free roam: '+id,()=>{
 const field=solidField(solids(2,(x,z)=>playHeight(x,z,-1))),car=new Crawler(playHeight,roamTune(tune(byId(id),[]))),lap=new Lap(tours.find(t=>t.id==='play-tour')??tours[0],STEP)
 car.reset(tourStart.x,tourStart.z,tourStart.a)
 let i=0,time,off=0
 for(let k=0;k<180/STEP&&!time;k++){
  let best=1e9,b=i
  for(let j=-20;j<120;j++){const q=path[(i+j+n)%n],d=(q.x-car.p.x)**2+(q.z-car.p.z)**2;if(d<best){best=d;b=(i+j+n)%n}}
  i=b
  const v=hypot(car.v.x,car.v.z),q=path[(i+round((4+v*.38)*2))%n],turn=atan2(-(q.x-car.p.x),-(q.z-car.p.z))-car.yaw
  let limit=99
  for(let d=0;d<v*1.6+10;d+=4){const t=abs(path[(i+round(d*2))%n].turn);if(t>.01)limit=min(limit,sqrt(13/t+16*max(0,d-4)))}
  const pitch=2*(car.q.w*car.q.x-car.q.y*car.q.z),flying=!car.wheels.some(w=>w.load>0)
  car.step(v>limit?0:1,max(-1,min(1,atan2(sin(turn),cos(turn))*2.2)),v>limit+2,false,undefined,flying?max(-1,min(1,-pitch*3)):0,0)
  assert.ok(max(field.bump(car),border(car,2))<=1,'hit something at '+path[i].distance.toFixed(0))
  if(best>7.6**2)off+=STEP
  if(lap.step(car)==='finish')time=lap.finished.time
 }
 assert.ok(time>60&&time<130,'lap '+time);assert.ok(off<1,'off the road for '+off)
})
