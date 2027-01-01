// What the card at a Kitchen job says, and whether doing just that leads to the prize.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chest,scale,fits,toast,dome,line,button,steps} from '../ridgeline/app/roamtask.js'
import {DOME,domeHigh,GOODS,RECIPES} from '../ridgeline/app/roamwork.js'
test('The Spice Chest goes from hooking on to the climb',()=>{
 assert.deepEqual([chest(1.7,false,false),chest(1.7,true,false),chest(1.7,false,true),chest(.5,true,false),chest(-.36,true,false),chest(-.36,false,false)],['chestHook','chestPull','chestFalls','chestFalls','chestFree','chestClimb'])
})
test('The Weigh-In: following the arrow fills every recipe',()=>{
 const mass=GOODS.map(g=>g.mass*100),far=[5,4,3,2,1];let on=0
 for(const want of RECIPES){
   let n=0
   for(;;n++){
     assert.ok(n<8,'recipe '+want+' ends');const lies=mass.reduce((s,m,i)=>s+(on>>i&1?m:0),0),what=scale(want,lies,15,false,false)
     if(what==='scaleWait')break
     const i=fits(want-lies,mass,far,on,0,15);assert.ok(i>=0);assert.equal(!!(on>>i&1),what==='scaleLess');on^=1<<i
   }
 }
 assert.equal(scale(350,500,15,false,true),'scaleSelf');assert.equal(scale(350,0,15,true,false),'scaleBring')
})
test('Toast Launch',()=>assert.deepEqual([toast(false,false,false),toast(false,true,false),toast(true,false,false),toast(true,false,true)],['toastHook','toastPull','toastGo','toastStay']))
for(const helpers of [1,2])test('The Big Reveal with '+helpers+' ends under the dome by what the card says',()=>{
 const pull=[0,0],on=Array(helpers).fill(-1);let won=false
 for(let n=0;n<60&&!won;n++)for(let p=0;p<helpers&&!won;p++){
   const held=[0,1].map(i=>on.includes(i)),[what,side]=dome(pull,on[p],held,helpers,p)
   assert.ok(line({what}),what)
   if(what==='domeHook'||what==='domeOther'){assert.ok(!on.includes(side));on[p]=side}
   else if(what==='domePull')pull[on[p]]=Math.min(DOME.up,pull[1-on[p]]+(helpers<2?DOME.tipsAlone:DOME.tips),pull[on[p]]+.5)
   else if(what==='domeFree'||what==='domeOne')on[p]=-1
   else if(what==='domeDrive')won=domeHigh(...pull)>1
 }
 assert.ok(won)
})
test('Every step has words, and no button that would do nothing',()=>{
 for(const what of steps())assert.ok(line({what,grams:50,at:true}))
 assert.equal(button('chestHook',false,false),0);assert.equal(button('chestHook',false,true),1);assert.equal(button('chestHook',true,true),-1);assert.equal(button('scaleLess',true,true),0);assert.equal(button('domeFree',true,false),-1)
})
