// After big air every land vehicle lands once: one dip, no second hop, soon calm.
// Races have their own landings in kart.js, see tests/kart.test.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../ridgeline/app/models.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'

const {sin,cos,max,abs}=Math
// Drops a rolling vehicle and returns how it lands. `nose` and `side` in radians.
function land(model,drop,speed,nose=0,side=0){
 const c=new (driverOf(model))(()=>0,model)
 for(let i=0;i<200;i++)c.step(0,0)
 const ride=c.p.y
 c.p.y+=drop;c.v.set(0,0,-speed);c.drive=speed
 c.q.set(sin(nose/2)*cos(side/2),-sin(nose/2)*sin(side/2),cos(nose/2)*sin(side/2),cos(nose/2)*cos(side/2))
 let down=false,air=0,back=0,busy=0
 for(let i=0,since=0;i<540;i++){
   c.step(.5,0)
   const on=c.wheels.some(w=>w.load>0)
   if(!down){down=on;continue}
   since++
   if(!on)air++
   if(since>30)back=max(back,c.p.y-ride)
   if(abs(c.p.y-ride)>.06||abs(c.v.y)>.25)busy=since
 }
 return {air:air/180,back,busy:busy/180}
}
for(const base of vehicles.filter(m=>!['plane','heli'].includes(m.body)))test(base.id+' lands once and settles',()=>{
 const stock=tune(base,[])
 for(const model of [stock,roamTune(stock)])for(const [drop,speed,nose,side] of [[1.5,8],[4,12],[7,14],[4,12,.25],[4,12,-.25],[4,12,.1,.25]]){
   const {air,back,busy}=land(model,drop,speed,nose,side),name=`from ${drop}, nose ${nose??0}, side ${side??0}: `
   assert.ok(air<.06,name+'in the air again for '+air)
   assert.ok(back<.3,name+'comes back up '+back)
   assert.ok(busy<.8,name+'settles after '+busy)
 }
})
test('weight makes no difference to a landing',()=>{
 for(const base of [vehicles[0],vehicles[3]]){const m=tune(base,[]);assert.deepEqual(land({...m,mass:m.mass*2},5,12).back.toFixed(2),land(m,5,12).back.toFixed(2))}
})
