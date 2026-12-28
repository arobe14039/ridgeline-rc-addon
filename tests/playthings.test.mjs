import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {playHeight,floorAt,deckAt,playAnchors,offRoom} from '../ridgeline/app/playroom.js'
import {fort,hem,garage,ramp,columns,lift,run,runPosts,runSpans,drawings,mobile,marbleAt,marblesOn,ROLL,RISE,SCREW,chutes,thingPosts} from '../ridgeline/app/playthings.js'
import {debris,solids} from '../ridgeline/app/props.js'
import {beside} from '../ridgeline/app/stages.js'
import {flights} from '../ridgeline/app/rings.js'
const {hypot,PI,max,min,abs}=Math
const up=car=>1-2*(car.q.x**2+car.q.z**2)
const land=vehicles.filter(m=>!m.bike&&!['heli','plane'].includes(m.body))

test('fort, garage and marble run stand clear of everything else',()=>{
 const flat=(x,z,why)=>{assert.equal(deckAt(x,z),-Infinity,why+' on the track at '+x+', '+z);assert.ok(!offRoom(x,z,1),why);assert.ok(beside(2,x,z)>1,why+' on a trial')}
 const areas=[['fort',fort.x-fort.half-1.4,fort.x+fort.half+1.4,fort.z-fort.long/2-2,fort.z+fort.long/2+2,fort.ridge+3],['garage',garage.x-garage.w/2,garage.x+garage.w/2,garage.z-garage.d/2,garage.z+garage.d/2,garage.h+3],
  ['ramp',ramp.x-ramp.w/2,ramp.x+ramp.w/2,ramp.from-ramp.long-4,ramp.from,garage.h],['lift',lift.x-lift.half,lift.x+lift.half,lift.z-lift.half,lift.z+lift.half,lift.h+4],['marble run',run.x-run.r,run.x+run.r,run.z-run.r,run.z+run.r,run.top+5]]
 for(const [why,x0,x1,z0,z1,h] of areas){
  for(let x=x0;x<=x1+.1;x+=1)for(let z=z0;z<=z1+.1;z+=1)flat(x,z,why)
  const away=(x,z)=>hypot(max(0,x0-x,x-x1),max(0,z0-z,z-z1))
  for(const [x,z] of playAnchors)assert.ok(away(x,z)>2,why+' at a parking spot')
  for(const o of debris[2])assert.ok(away(o.x,o.z)>.9,why+' touches a loose '+o.kind+' at '+o.x+', '+o.z)
  for(const f of flights.filter(f=>f.course===2))for(const [x,y,z] of f.path)assert.ok(hypot(away(x,z),max(0,y-h))>2.5,why+' in the way of '+f.name)
 }
 for(const [x,z] of drawings)for(const a of [-1,1])for(const b of [-1,1])assert.equal(playHeight(x+a*3,z+b*2.4),0,'drawing at '+x+', '+z)
 for(const f of flights.filter(f=>f.course===2))for(const [x,y,z] of f.path)assert.ok(hypot(max(0,hypot(x-mobile.x,z-mobile.z)-mobile.r),max(0,mobile.y-13-y))>3,'mobile')
})
test('every land vehicle drives through the fort and under the garage',()=>{
 for(const model of land)for(const [x,z,to] of [[fort.x,fort.z-fort.long/2-8,fort.z+fort.long/2+6],[garage.x+4,garage.z+garage.d/2+1.5,null]]){
  if(to===null)continue
  const car=new Crawler(playHeight,tune(model,[]));car.reset(x,z,PI)
  let least=1
  for(let i=0;i<14/STEP&&car.p.z<to;i++){car.step(.5,0);least=min(least,up(car));assert.ok(car.p.y<4,model.id+' was thrown up at '+car.p.z)}
  assert.ok(car.p.z>=to&&least>.6,model.id+' stuck in the fort at '+car.p.z)
 }
 // Room above the ground floor, and a deck from above.
 assert.equal(playHeight(garage.x+3,garage.z,.6),0);assert.equal(playHeight(garage.x+3,garage.z,garage.h+.6),garage.h)
 assert.equal(playHeight(fort.x,fort.z,.6),0);assert.ok(playHeight(fort.x,fort.z,20)>fort.ridge-1)
})
test('every land vehicle climbs the ramp to the roof of the garage and comes down on its wheels',()=>{
 for(const model of land){
  const car=new Crawler(playHeight,tune(model,[]));car.reset(ramp.x,ramp.from-ramp.long-6,PI)
  let high=0
  for(let i=0;i<20/STEP&&car.p.z<garage.z-1;i++){car.step(car.v.length()>7?0:.8,0);high=max(high,car.p.y)}
  assert.ok(car.p.z>=garage.z-1&&car.p.y>garage.h&&up(car)>.8,(model.id)+' did not reach the roof: '+car.p.x.toFixed(1)+', '+car.p.y.toFixed(1)+', '+car.p.z.toFixed(1))
 }
})
test('columns, books and posts stop a car, and the open air between them does not',()=>{
 for(const [x,z,r,h] of thingPosts)assert.ok(abs(floorAt(x,z,.5)-max(h,floorAt(x,z,.5)))<.01,'post at '+x+', '+z)
 for(const [x,z] of columns)assert.ok(floorAt(x,z,.5)>4)
 const list=solids(2,(x,z)=>playHeight(x,z,-1))
 for(const [x,z,r,a,b] of runSpans)assert.ok(list.some(p=>p.x===x&&p.z===z&&p.y0===a&&p.y1===b))
})
test('marbles go round without a jump and ride on the screw',()=>{
 const was=marbleAt(0,0,[]).slice(),span=ROLL+RISE
 let last=was
 for(let t=0;t<span;t+=1/60){
  const at=marbleAt(t,0,[]);assert.ok(hypot(at[0]-last[0],at[1]-last[1],at[2]-last[2])<.6,'jump at '+t);last=at
  if(t<ROLL-1.2&&t>.1)assert.ok(marbleAt(t+.1,0,[])[1]<at[1]+.01,'uphill at '+t)
 }
 // One marble to the next: a whole number of turns.
 const gap=SCREW.speed*span/marblesOn/SCREW.pitch
 assert.ok(abs(gap-Math.round(gap))<1e-6)
 for(const [x,,z] of chutes)for(const [px,pz] of runPosts)assert.ok(hypot(run.x+x-px,run.z+z-pz)>.7,'a chute runs through a post')
})
