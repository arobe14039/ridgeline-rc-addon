import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {racer} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {tableWidth,tableDepth} from '../ridgeline/app/tabletop.js'
import {roomWidth,roomDepth,track,segments,loop,lane,deck,bedTop,floorAt,playHeight,deckAt,guard,pilot,
 dropStart,cartonJumps,giants,drawnSolid,playRegion,marks,playItems,playAnchors,offRoom} from '../ridgeline/app/playroom.js'
import {createStunts} from '../ridgeline/app/stunts.js'
import {kitchenWorld} from '../ridgeline/app/room.js'
import {anchors} from '../ridgeline/app/shared.js'
const {hypot,PI}=Math
const apex=()=>new Crawler(playHeight,tune(racer,[]))
const up=car=>1-2*(car.q.x**2+car.q.z**2)

test('Playroom Speedway is at least as big as the kitchen',()=>{
 assert.ok(roomWidth>=tableWidth&&roomDepth>=tableDepth)
 assert.ok(roomWidth*roomDepth>tableWidth*tableDepth)
})

test('the track is one lap that joins at the loop and nothing blocks it',()=>{
 const [exit,rest]=track
 assert.equal(track.length,2)
 // Both pieces overlap the loop by a short stub on their own lane.
 assert.ok(hypot(rest.at(-1).x-loop.x-4,rest.at(-1).z-loop.z)<.01)
 assert.ok(hypot(exit[0].x-loop.x+4,exit[0].z-loop.z-loop.shift)<.01)
 for(const s of segments)assert.ok(s.len>.2&&s.len<.6)
 let length=0
 for(const s of segments)length+=s.len
 assert.ok(length>1550&&length<1600, 'deck length '+length)
 for(const s of segments)for(const lat of [-lane/2,0,lane/2]){
  const ground=floorAt(s.x-s.dz*lat,s.z+s.dx*lat),top=s.y+s.bank*lat
  assert.ok(ground<=top+.01||ground===bedTop,'prop on the deck near '+s.x.toFixed(1)+', '+s.z.toFixed(1))
 }
 for(const [x,z] of playAnchors)assert.ok(!offRoom(x,z,2))
 assert.equal(anchors[2],playAnchors)
})

test('a deck overhead is a bridge, a deck underfoot is a floor',()=>{
 // Under the Mega Drop the floor is open; from above the ramp is solid.
 assert.equal(playHeight(-8,-50,.5),0)
 assert.ok(playHeight(-8,-50)>8)
 // The helix stacks two decks over the same spot.
 const x=-59+9,z=-25
 const low=deckAt(x,z,3),high=deckAt(x,z)
 assert.ok(low>deck&&low<6&&high-low>6)
 assert.equal(playHeight(x,z,low+.5),low)
 // The bed is solid from every height.
 assert.equal(playHeight(-40,-60,.5),bedTop)
})

test('the Apex drives a full lap: drop, loop, hairpin, jump, helix and back',()=>{
 const car=apex(),stunts=createStunts(),seen=new Set()
 car.reset(dropStart.x,dropStart.z,dropStart.a)
 assert.ok(car.p.y>bedTop)
 let looped=false,lap=false,left=false
 for(let i=0;i<160/STEP&&!lap;i++){
  const {gas,steering,brake,airPitch}=pilot(car)
  const riding=stunts.riding
  if(!stunts.step(car,gas,STEP)){car.step(gas,steering,brake,false,undefined,airPitch,steering);guard(car,STEP)}
  if(riding&&!stunts.riding)looped=car.p.x>loop.x&&Math.abs(car.p.z-loop.z-loop.shift)<1&&car.v.x>8
  seen.add(playRegion(car.p.x,car.p.z)[0])
  if(car.p.y<2)left=true
  lap=left&&looped&&car.p.y>bedTop&&car.p.x>marks.start.x
 }
 assert.ok(looped,'loop')
 assert.ok(lap,'returned to the start gate')
 assert.ok(up(car)>.9)
 for(const place of ['Mega Drop','The Loop','Wall Ride','Gap Jump','Chicane','Turbo Straight','Sky Helix','Bed Top','Whoop Alley','Twin Peaks','Triple Threat','Vortex','Sky Dive','Big Air','Snake Run'])assert.ok(seen.has(place),place)
})

test('the loop needs speed',()=>{
 function enter(speed){
  const car=apex(),stunts=createStunts()
  car.reset(loop.x-3,loop.z,-PI/2)
  car.v.set(speed,0,0);car.drive=speed
  let peak=0,exit=null
  for(let i=0;i<6/STEP;i++){
   const riding=stunts.riding
   if(!stunts.step(car,0,STEP))car.step(0,0)
   peak=Math.max(peak,car.p.y)
   if(riding&&!stunts.riding&&!exit)exit=car.p.clone()
  }
  return {peak,exit}
 }
 const fast=enter(19),slow=enter(9)
 assert.ok(fast.peak>2*loop.radius-1)
 assert.ok(Math.abs(fast.exit.z-loop.z-loop.shift)<.5&&fast.exit.x>loop.x)
 // Too slow: it rolls back out the way it came, or drops off the ceiling.
 assert.ok(slow.peak<2*loop.radius-1)
 assert.ok(!(slow.exit.x>loop.x&&Math.abs(slow.exit.z-loop.z-loop.shift)<.5))
})

test('a booster flings a rolling car and the rails hold the racer',()=>{
 const car=apex(),m=marks.turbo
 car.reset(m.x-m.dx*4,m.z-m.dz*4,Math.atan2(-m.dx,-m.dz))
 for(let i=0;i<1.2/STEP;i++){car.step(.5,0);guard(car,STEP)}
 assert.ok(car.v.length()>15)
 // Full lock on the banked hairpin: the car stays between the rails.
 const wall=apex(),h=marks.hairpin
 wall.reset(h.x,h.z,-PI/2)
 for(let i=0;i<5/STEP;i++){
  wall.step(1,-1);guard(wall,STEP)
  deckAt(wall.p.x,wall.p.z,wall.p.y)
 }
 assert.ok(deckAt(wall.p.x,wall.p.z,wall.p.y)>-1,'still on the deck')
 assert.ok(up(wall)>.5)
})

test('the room server simulates the playroom toys',async()=>{
 const world=await kitchenWorld(2)
 try{
  for(let i=0;i<60;i++)world.step(new Set(),1/30)
  const rows=world.snapshot()
  assert.equal(rows.length,playItems.length)
  rows.forEach((row,i)=>{
   assert.ok(hypot(row[0]-playItems[i].x,row[2]-playItems[i].z)<1.5,'toy '+i+' stays put')
   assert.ok(row[1]>0&&row[1]<playItems[i].y+.5)
  })
 }finally{world.dispose()}
})


test('Apex clears each jump lane in 4H without air correction',()=>{
 for(const [name,length] of Object.entries({whoops:58,double:52,triple:54,rollers:48,bigAir:58})){
  const m=marks[name],car=apex()
  car.reset(m.x,m.z,Math.atan2(-m.dx,-m.dz))
  car.drive=17
  car.v.set(17*m.dx,0,17*m.dz)
  let travel=0,flight=0,longest=0
  for(let i=0;i<6/STEP&&travel<length;i++){
    car.step(1,0);guard(car,STEP)
    travel=(car.p.x-m.x)*m.dx+(car.p.z-m.z)*m.dz
    flight=car.wheels.every(w=>!w.load)?flight+STEP:0
    longest=Math.max(longest,flight)
    assert.ok(up(car)>.5,name+' stays upright')
  }
  assert.ok(travel>=length&&longest>.25,name+' gets airborne and clears the lane')
  assert.ok(car.wheels.some(w=>w.load>0),name+' lands on the runout')
 }
})

test('cardboard jumps can be driven and the big toys are solid, all clear of the track',()=>{
 for(const {x,z,w,line} of cartonJumps){
  for(const [v,h] of line)if(h)assert.ok(Math.abs(floorAt(x,z+v)-h)<.02,'jump at '+x+', '+(z+v))
  for(let v=-4;v<=line.at(-1)[0]+4;v+=.5)for(const u of [-w/2,0,w/2])assert.equal(deckAt(x+u,z+v),-Infinity)
  const car=new Crawler(playHeight,tune(racer,[]))
  car.reset(x,z-9,PI)
  let least=1
  for(let i=0;i<8/STEP&&car.p.z<z+line.at(-1)[0]+6;i++){car.step(.6,0);least=Math.min(least,up(car))}
  assert.ok(car.p.z>z+line.at(-1)[0]+6&&least>.5,'stuck on the jump at '+x+', '+z)
 }
 for(const [id,x,z,,,w,d,h] of giants){
  if(!drawnSolid.has(id))assert.ok(floorAt(x,z)===h,id)
  for(let u=-w;u<=w;u+=1)for(let v=-(d||w);v<=(d||w);v+=1)assert.equal(deckAt(x+u,z+v),-Infinity,id+' stands on the track')
  for(const [X,Z] of playAnchors)assert.ok(hypot(X-x,Z-z)>w+1,id+' covers a parking spot')
 }
})
