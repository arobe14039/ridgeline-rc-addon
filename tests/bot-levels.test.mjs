import test from 'node:test'
import assert from 'node:assert/strict'
import {createField} from '../ridgeline/app/bots.js'
import {recruit} from '../ridgeline/app/crew.js'
import {cups,levels,tracks} from '../ridgeline/app/race.js'
import {STEP} from '../ridgeline/app/physics.js'
import {vehicles} from '../ridgeline/app/models.js'
// The race cars and the trucks of the Race Circuit, apart.
const fields=[true,false].map(road=>({name:road?'race cars':'trucks',cars:cups[0].cars.filter(i=>!!vehicles[i].road===road)}))
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
function race(course,level,bots,seconds=190){
 const f=createField({course,laps:1,level,bots});f.go()
 for(let i=0;i<seconds/STEP&&f.field.some(c=>c.time===null);i++)f.step()
 return f.field
}
for(const [cup,course] of [[0,1],[0,4],[0,0],[0,2],[1,1],[1,4],[1,0]])
test('a full grid on Hard gets round '+tracks[course].name+' with '+fields[cup].name,()=>{
 const bots=recruit(8,fields[cup].cars,{names:[],cars:[]},seeded(5)).map((b,i)=>({...b,id:i+1,slot:i}))
 for(const c of race(course,2,bots)){
   assert.ok(c.time!==null,c.name+' finished')
   assert.ok(c.recoveries<=3,c.name+' recovered '+c.recoveries+' times')
 }
})
test('each level is clearly quicker than the one before',()=>{
 for(const [car,course,step] of [[7,1,.05],[7,0,.05],[7,4,.05],[0,1,.05],[7,2,.01]]){
   const times=levels.map((_,level)=>race(course,level,[{id:1,car,skill:.5,slot:0,name:'A',settings:Array(26).fill(0)}])[0].time)
   console.log(tracks[course].name,times.map(t=>t.toFixed(1)).join(' '))
   for(const i of [1,2])assert.ok(times[i]<times[i-1]*(1-step),tracks[course].name+' '+levels[i])
 }
})

test('no car of a cup is a wrong choice: the same driver is about as fast in each',()=>{
 for(const [cup,course] of [[0,5],[0,7]]){
   const times=cups[cup].cars.map(car=>{
     const [bot]=recruit(1,[car],{names:[],cars:[]},()=>.4),f=createField({course,laps:2,level:2,bots:[{...bot,id:1,slot:0,car,skill:1}]});f.go()
     for(let i=0;i<300/STEP&&f.field[0].time===null;i++)f.step()
     return f.field[0].time??Infinity
   })
   // The computer rides the bike less well than a player does.
   const bike=cups[cup].cars.indexOf(9),fair=times.map((t,i)=>i===bike?t/1.035:t),slow=Math.max(...fair),quick=Math.min(...times)
   assert.ok(slow/quick<1.035,cups[cup].name+' on course '+course+': '+times.map(t=>t.toFixed(1)).join(' '))
 }
})
