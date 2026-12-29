import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,clean,options,pullOf,isWild,KIT} from '../ridgeline/app/tuning.js'
import {reelsFor,partsOf,buildOf,figures} from '../ridgeline/app/garagebuilds.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {surface,paperHeight} from '../ridgeline/app/tabletop.js'
import {raceTune} from '../ridgeline/app/race.js'
import {FACTORY} from '../ridgeline/app/raceparts.js'

const drivable=vehicles.filter(m=>!['heli','plane'].includes(m.body))
for(const base of drivable){
 test(base.id+': every card makes one build and is found again',()=>{
  const reels=reelsFor(base)
  assert.equal(reels.length,['whirligust','formula'].includes(base.body)?4:5)
  for(const [r,reel] of reels.entries())for(const [i,card] of reel.cards.entries()){
   const parts=reels.map(()=>0);parts[r]=i
   const build=buildOf(reels,parts)
   assert.deepEqual(clean(build),build,'only numbers the slots know')
   assert.deepEqual(partsOf(reels,build),parts,card.name)
   assert.ok(card.name.length<=18&&card.note.length<=30&&card.note,card.name+' has a short line')
   assert.ok(figures(base,build).every(f=>f.lit>=1&&f.lit<=5))
   if(reel.kind==='color'||reel.kind==='body'&&card.name!=='Rescue')assert.deepEqual(figures(base,build).map(f=>f.change),[0,0,0],card.name+' is looks only')
  }
  assert.deepEqual(buildOf(reels,reels.map(()=>0)),clean([]))
 })
 test(base.id+': names keep their promises',()=>{
  const reels=reelsFor(base),setup=reels.at(-1),wheels=reels.find(r=>r.kind==='wheels')
  const of=(reel,name)=>figures(base,buildOf(reels,reels.map(r=>r===reel?r.cards.findIndex(c=>c.name===name):0))).map(f=>f.change)
  const motor=reels.find(r=>r.kind==='motor'),[torque,brushless,modified,insane]=motor.cards.slice(1).map(c=>of(motor,c.name))
  assert.ok(torque[0]<0&&torque[1]>20)
  assert.ok(brushless[0]>20&&modified[0]>brushless[0]+20&&insane[0]>modified[0]+20)
  for(const c of motor.cards)assert.equal(isWild(buildOf(reels,reels.map(r=>r===motor?r.cards.indexOf(c):0))),c.note.includes('not saved'))
  for(const c of setup.cards)assert.ok(of(setup,c.name)[0]<20,'speed comes from the motor')
  if(!base.road)assert.ok(of(setup,'Climber')[1]>20)
  for(const c of wheels.cards){
   const [top,,grip]=of(wheels,c.name)
   if(c.note==='More grip')assert.ok(grip>5)
   if(c.note.startsWith('Rolls'))assert.ok(top>0&&grip<0)
  }
 })
 test(base.id+': builds from the old garage come back unchanged',()=>{
  const build=options.map((list,i)=>i%2+1)
  if(['whirligust','formula'].includes(base.body))build[0]=build[1]=0
  const other=clean([]);other[at('gear')]=2
  const reels=reelsFor(base,[['My old',build],['Saved 1',other],['Saved 2',build]])
  assert.deepEqual(buildOf(reels,partsOf(reels,build)),build)
  assert.deepEqual(buildOf(reels,partsOf(reels,other)),other)
  // The same parts twice are one card, and what a card makes needs none.
  assert.equal(reels.at(-1).cards.filter(c=>c.old).length,2)
  assert.ok(!reelsFor(base,[['My old',clean([])]]).some(r=>r.cards.some(c=>c.old)))
 })
 test(base.id+': garage parts stay out of races',()=>{
  const model=tune(base,options.map(list=>list.length-1)),raced=raceTune(model,FACTORY)
  assert.deepEqual([raced.pick.rim,raced.pick.front,raced.pick.rear],[0,0,0])
 })
}
const at=key=>({gear:8,motor:7})[key]
// The fastest car and truck, flat out over real ground.
for(const id of ['apex-27','summit-01','tussock-500','nettlewasp-200'])test(id+' stays in the world with the insane motor',()=>{
 const base=vehicles.find(m=>m.id===id),build=clean([]);build[at('motor')]=4
 const height=surface(paperHeight)
 for(let k=0;k<6;k++){
  const c=new (driverOf(base))(height,tune(base,build));c.reset(0,30,k)
  let far=0
  for(let i=0;i<120*6;i++){
   c.step(1,k%2?.3*Math.sin(i*.01):0,false,false);far=Math.max(far,c.v.length())
   assert.ok([c.p.x,c.p.y,c.p.z,c.q.w].every(Number.isFinite));assert.ok(c.p.y>-3&&c.p.y<25,'at '+c.p.y)
  }
  assert.ok(far>8)
 }
})
test('only trucks pull harder with the winch',()=>{
 const truck=vehicles[0],car=vehicles.find(m=>m.road)
 assert.deepEqual([0,1,2,KIT,KIT+1,KIT+2].map(v=>pullOf(truck,v)),[46,46,68,46,68,46])
 assert.equal(pullOf(car,KIT+1),46)
})
