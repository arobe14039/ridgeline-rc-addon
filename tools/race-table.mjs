// Every vehicle of the wheeled cup side by side, driven by the same script on flat
// ground with its race tuning: node tools/race-table.mjs [car,car]
import {createKart} from '../ridgeline/app/kart.js'
import {createEffects} from '../ridgeline/app/effects.js'
import {cups,raceTune} from '../ridgeline/app/race.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {STEP,collideRigs} from '../ridgeline/app/physics.js'
const {hypot,abs,max,min,PI}=Math
const only=process.argv[2]?.split(',').map(Number)
function ride(index){
 const model=raceTune(tune(vehicles[index],[])),sim=new (driverOf(model))(()=>0,model),kart=createKart(),effects=createEffects()
 sim.reset(0,0,0)
 const t={sim,kart,effects,turned:0,speed:()=>hypot(sim.v.x,sim.v.z),step(input={}){
   const c={gas:1,steering:0,brake:false,...input},d=effects.controls(kart.controls(sim,c,effects.lost))
   effects.before(sim);kart.before(sim)
   sim.step(d.gas,d.steering,!!d.brake,false,undefined,d.airPitch??0,d.airRoll??0)
   effects.after(sim,STEP);kart.after(sim,STEP,{c:d,lost:effects.lost,height:()=>0})
   const way=Math.atan2(-sim.v.x,-sim.v.z),turn=way-(t.way??way);t.turned+=Math.atan2(Math.sin(turn),Math.cos(turn));t.way=way
 },run(seconds,input){for(let i=0;i<seconds/STEP;i++)t.step(input);return t},
 // Seconds until `done`.
 until(done,input,most=6){let n=0;while(!done()&&n*STEP<most){t.step(input);n++}return n*STEP}}
 return t
}
const rows=[]
for(const index of cups.filter(c=>!c.air).flatMap(c=>c.cars)){
 if(only&&!only.includes(index))continue
 const row={car:vehicles[index].id},put=(k,v)=>row[k]=+v.toFixed(2)
 let t=ride(index);t.run(8);const top=t.speed();put('top',top)
 t=ride(index);put('to 90%',t.until(()=>t.speed()>top*.9))
 // A turn at full speed: how fast it bites, how tight it gets, what it costs.
 t=ride(index).run(6);let peak=0;put('bite',t.until(()=>t.sim.omega.y>.9,{steering:1},2))
 t.run(1,{steering:1});t.turned=0;let way=0;for(let i=0;i<180;i++){t.step({steering:1});way+=t.speed()*STEP}
 put('radius',way/abs(t.turned));put('turn keeps',t.speed()/top)
 // Letting go of the wheel, and of the throttle.
 put('straight',t.until(()=>abs(t.sim.omega.y)<.1))
 t=ride(index).run(6);t.run(1,{gas:0});put('coast 1s',t.speed()/top)
 t=ride(index).run(6);put('stop',t.until(()=>t.speed()<1,{gas:-1}))
 // The power slide.
 for(const [name,stick] of [['slide in',1],['slide free',0]]){
   t=ride(index).run(6);t.run(.3,{steering:1,brake:true});t.run(1.3,{steering:stick,brake:true});t.turned=0;way=0
   for(let i=0;i<150;i++){t.step({steering:stick,brake:true});way+=t.speed()*STEP}
   put(name,way/abs(t.turned));if(stick)put('slide keeps',t.speed()/top)
 }
 t=ride(index).run(6);t.kart.boost(1);let most=0;t.until(()=>{most=max(most,t.speed());return false},{},1.2);put('boost top',most/top)
 // A drop of about 5 units, and how long until it lies still.
 t=ride(index).run(6);const rest=t.sim.p.y;t.sim.v.y=9;let n=0,air=0,still=0,seen=0
 for(let i=0;i<4/STEP;i++){t.step();const on=t.sim.wheels.some(w=>w.load>0);if(!on&&!seen)air=i;else if(on&&i>30)seen||=i;if(seen&&abs(t.sim.p.y-rest)>.05)still=i-seen}
 put('air',air*STEP);put('settles',still*STEP);put('land keeps',t.speed()/top)
 // A spin from an item, until it is back at nine tenths.
 for(const kind of ['spin','toss']){t=ride(index).run(6);t.effects.begin(kind);t.run(.2);put(kind,.2+t.until(()=>t.speed()>top*.9))}
 // Hit in the side by the Homestead at a closing speed of 5: how far it is pushed.
 t=ride(index);const o=ride(8);t.run(.5,{gas:0});o.run(.5,{gas:0});o.sim.p.set(-2.6,o.sim.p.y,t.sim.p.z);o.sim.v.set(5,0,0)
 for(let i=0;i<60&&!collideRigs(t.sim,o.sim,1,true);i++)o.sim.p.x+=5*STEP
 put('shoved',t.sim.v.x)
 rows.push(row)
}
const keys=Object.keys(rows[0]),wide=k=>k==='car'?15:Math.max(5,k.length)
for(const row of [Object.fromEntries(keys.map(k=>[k,k])),...rows])console.log(keys.map(k=>String(row[k]).padEnd(wide(k))).join(' '))
