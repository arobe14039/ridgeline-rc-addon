import test from 'node:test'
import assert from 'node:assert/strict'
import {fleet} from '../ridgeline/app/models.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {tune,options,stats,clean,KIT} from '../ridgeline/app/tuning.js'

for(const base of fleet){
 test(base.id+' every part fits and alters stats unless cosmetic',()=>{
   const baseline=stats(tune(base,[]))
   for(const [i,list] of options.entries())for(let k=1;k<list.length;k++){
     const choices=clean([]);choices[i]=k
     const m=tune(base,choices),c=new Crawler(()=>0,m)
     // Race parts are looks too, but a truck pays for the winch and the tow gear.
     const kit=[5,16,17].includes(i)&&k>=KIT&&(i===5||base.road||k!==KIT+1)
     if(kit||[0,1,2,20,21].includes(i))assert.deepEqual(stats(m),baseline)
     else assert.notDeepEqual(stats(m),baseline)
     assert.ok(c.wheels.every(w=>w.load>0))
   }
 })
 for(const low of [true,false])test(base.id+' measures '+(low?'4L':'4H')+' top speeds and brakes',()=>{
   for(const level of [0,1,2]){
    const spec=tune(base,options.map(()=>level))
    const c=new Crawler(()=>0,spec)
    for(let i=0;i<2400;i++)c.step(1,0,false,low)
    const kmh=c.v.length()*3.6
    const expected=stats(spec)['Top speed · '+(low?'4L':'4H')][0]
    assert.ok(Math.abs(kmh-expected)<.06,kmh+' vs '+expected)
    if(!level)assert.ok(kmh>(low?8.6:26))
    const start=c.p.z
    for(let i=0;i<540;i++)c.step(0,0,true,low)
    assert.ok(c.v.length()<.1)
    if(!level&&!low)assert.ok(start-c.p.z<2.7)
   }
 })
}
