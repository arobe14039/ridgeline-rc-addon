import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {createFeel,createRumble} from '../ridgeline/app/rumble.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {Motorbike} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {park,launch,soar,crash} from '../ridgeline/app/wings.js'
import {LAST} from '../ridgeline/app/items.js'
import {fly} from '../ridgeline/app/flight.js'

const byId=id=>tune(vehicles.find(v=>v.id===id),[])
// Three physics steps a frame, as in the browser. Returns the peak levels.
function drive(sim,feel,seconds,move,state={}){
 const peak={strong:0,weak:0,left:0,right:0}
 for(let t=0;t<seconds;t+=STEP*3){
   let impact=0
   for(let k=0;k<3;k++){
     const {x,z}=sim.v
     move(sim)
     impact=Math.max(impact,Math.hypot(x-sim.v.x,z-sim.v.z)-.16,...sim.wheels.map(w=>(w.load-9)*.1))
   }
   const out=feel.update(STEP*3,sim,{course:1,low:false,impact,hit:0,...state})
   for(const key in peak){assert.ok(out[key]>=0&&out[key]<=1,key+' '+out[key]);peak[key]=Math.max(peak[key],out[key])}
 }
 return peak
}
const ground=['cj5-1976','apex-27','scx30-k10','scx30-rubicon','mg-midget-1972','gymkhana-sti','sportsman-570','kdx200-1987','tall-order','skitter-8','clay-comet','cragjack','dust-baron','red-bull-rb22']
for(const id of ground)test(id+' is still when parked and thumps after a drop',()=>{
 const model=byId(id),car=new (model.bike?Motorbike:Crawler)(()=>0,model),feel=createFeel()
 const parked=drive(car,feel,1.5,s=>s.step(0,0))
 assert.ok(parked.strong<.03&&parked.weak<.03,'parked '+JSON.stringify(parked))
 const rolling=drive(car,feel,3,s=>s.step(1,0))
 assert.ok(rolling.weak>.03&&rolling.strong<.45,'driving '+JSON.stringify(rolling))
 car.p.y+=1.6
 // Moving the car by hand is taken for a recovery, so let that settle.
 const fall=drive(car,feel,1.2,s=>s.step(0,0))
 assert.ok(fall.strong>.3,'landing '+JSON.stringify(fall))
})
test('harder crashes are stronger, and a recovery is not a crash',()=>{
 const car=new Crawler(()=>0,byId('summit-01')),peak=hit=>{
   const feel=createFeel()
   drive(car,feel,.5,s=>s.step(0,0))
   return drive(car,feel,.02,s=>s.step(0,0),{hit}).strong
 }
 assert.ok(peak(2)>.35);assert.ok(peak(6)>peak(2)+.2);assert.equal(peak(.2)<.03,true)
 const feel=createFeel()
 drive(car,feel,.5,s=>s.step(0,0))
 car.reset(30,30,1);car.p.y+=.4
 assert.ok(drive(car,feel,.25,s=>s.step(0,0)).strong<.05)
})
test('the brake slides the left trigger, wheelspin the right',()=>{
 const car=new Crawler(()=>0,byId('apex-27')),feel=createFeel(),state={}
 drive(car,feel,3,s=>s.step(1,0))
 const drift=drive(car,feel,.6,s=>s.step(1,1,true),{brake:true})
 assert.ok(drift.left>.05,JSON.stringify(drift))
})
for(const id of ['swift-a1','balsa-biplane','paper-plane'])test(id+' hums, strains in turns, lands and crashes',()=>{
 const plane=new Crawler(()=>0,byId(id)),feel=createFeel()
 park(plane,{x:0,z:0,a:0})
 const idle=drive(plane,feel,1,s=>soar(s,STEP,{}))
 assert.ok(idle.weak<.1,'idle '+JSON.stringify(idle))
 launch(plane,{x:0,y:25,z:0,a:0})
 const level=drive(plane,feel,1.5,s=>soar(s,STEP,{gas:.5}))
 const hard=drive(plane,feel,1,s=>soar(s,STEP,{gas:1,steering:1,pitch:1}))
 assert.ok(level.weak>.04&&hard.strong>level.strong+.1,JSON.stringify([level,hard]))
 crash(plane)
 assert.ok(drive(plane,feel,.1,s=>soar(s,STEP,{})).strong>.8)
})
test('the helicopter throbs with the collective and clangs on a pickup',()=>{
 const heli=new Crawler(()=>0,byId('kestrel-h1')),feel=createFeel()
 heli.p.set(0,6,0);heli.v.set(0,0,0);heli.rotor=1
 const hover=drive(heli,feel,1,s=>fly(s,STEP,0,0,0,0,false)),climb=drive(heli,feel,1,s=>fly(s,STEP,0,0,1,0,false))
 assert.ok(hover.strong>0&&climb.strong>hover.strong+.05,JSON.stringify([hover,climb]))
 assert.ok(drive(heli,feel,.05,s=>fly(s,STEP,0,0,0,0,true),{loaded:true}).strong>.6)
})
test('race items kick, shake while they last, and wrap pops',()=>{
 const car=new Crawler(()=>0,byId('apex-27')),feel=createFeel(),go=(seconds,fx)=>drive(car,feel,seconds,s=>s.step(0,0),{fx})
 assert.ok(go(.5).strong<.05)
 for(const name of Object.keys(LAST)){
   assert.ok(go(.03,{[name]:LAST[name]}).weak>.15,name+' is felt')
   go(.6,{[name]:LAST[name]-.1});go(.6)
 }
 go(.03,{nitro:.8});go(.5,{nitro:.3})
 assert.ok(go(.03,{nitro:.8}).weak>.7,'the second can kicks too')
 go(.6);go(.6,{wrap:20});assert.ok(go(.03).weak>.7,'a blocked hit')
 go(.6);assert.ok(go(.2).weak<.05,'still afterwards')
})
test('broken numbers never reach a motor',()=>{
 const car=new Crawler(()=>0,byId('summit-01')),feel=createFeel()
 car.drive=NaN;car.v=new V(NaN,0,0)
 for(const v of Object.values(feel.update(1/60,car,{course:1,impact:NaN,hit:NaN})))assert.ok(Number.isFinite(v))
 car.reset(0,0,0);car.p.y+=1.6
 assert.ok(drive(car,feel,1.5,s=>s.step(0,0)).strong>.3,'works again after a recovery')
})

// ---- Commands to the controller ----------------------------------------------
function pad(effects){
 const log=[]
 return {log,buttons:[{pressed:false,value:0}],axes:[0,0],vibrationActuator:{effects,playEffect:(type,p)=>{log.push([type,p]);return Promise.reject(Error('gone'))},reset(){log.push(['reset']);return Promise.resolve()}}}
}
test('commands are short, limited in rate, and end with a reset',()=>{
 let t=0
 const rumble=createRumble('x',()=>t),p=pad(['dual-rumble'])
 const frames=n=>{for(let i=0;i<n;i++){t+=1000/60;rumble.update(1/60,p)}}
 rumble.pulse(1,1,.5);frames(3)
 assert.equal(p.log.length,0,'an untouched controller stays still')
 p.buttons[0].pressed=true;rumble.pulse(1,1,1);frames(60)
 const plays=p.log.filter(([type])=>type==='dual-rumble')
 assert.ok(plays.length>5&&plays.length<=21,'sent '+plays.length)
 assert.ok(plays.every(([,e])=>e.duration<=250&&!('leftTrigger' in e)))
 frames(5)
 assert.deepEqual(p.log.at(-1),['reset'])
 const count=p.log.length
 frames(60);assert.equal(p.log.length,count,'nothing more once still')
 p.buttons[0].pressed=false;rumble.away();rumble.pulse(1,1,.3);frames(10)
 assert.equal(p.log.length,count,'quiet after the keyboard takes over')
})
test('strength steps through full, low and off',()=>{
 let t=0
 const rumble=createRumble('x',()=>t),p=pad(['dual-rumble','trigger-rumble'])
 p.buttons[0].pressed=true
 const strongest=()=>{p.log.length=0;for(let i=0;i<10;i++){t+=17;rumble.pulse(.8,.8,.2);rumble.update(1/60,p)}return Math.max(0,...p.log.filter(l=>l[1]).map(l=>l[1].strongMagnitude))}
 assert.equal(rumble.name,'Full')
 const full=strongest()
 assert.equal(p.log[0][0],'trigger-rumble');assert.ok('rightTrigger' in p.log[0][1])
 rumble.next();assert.equal(rumble.name,'Low')
 assert.ok(Math.abs(strongest()-full/2)<.05)
 rumble.next();assert.equal(rumble.name,'Off');assert.equal(strongest(),0)
 assert.equal(rumble.available({}),false);assert.equal(rumble.available(null),false)
 rumble.update(1/60,{buttons:[],axes:[]})
})
