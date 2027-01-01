// The rules of the Victory Hop, from ridgeline-unreal, scripts/roam/hop-test.cpp.
import test from 'node:test'
import assert from 'node:assert/strict'
import {HOP,createTry,jumpOf,stopOf,nearer,marksOf,spread,table} from '../ridgeline/app/roamhoprules.js'
// Drives from the run-up at `speed`, in the air from the band for `length` metres, then brakes to stand `gap` from the target.
function drive({speed=20,length=13,gap=1,across=0,dt=1/60,brake=true}={}){
 const t=createTry(),out=[],goal=HOP.lip-HOP.goal[0];let x=-20,v=speed
 for(let n=0;n<3000;n++){
   const air=x>0&&x<length;if(!air&&x>length&&brake){const left=goal-gap-x;v=left>0?Math.max(.05,Math.min(v,Math.sqrt(2*9*left))):0}
   x+=v*dt;const e=t.step({along:x,across,touch:x-1,speed:v<.06?0:v,way:v,gap:Math.abs(goal-x),air},dt);if(e)out.push(e)
   if(out.length>1||x>90)break
 }
 return {t,out}
}
for(const dt of [1/30,1/60,1/144])test('A jump and a stop on the gold, '+Math.round(1/dt)+' pictures a second',()=>{
 const {t,out}=drive({dt});assert.deepEqual(out,['lands','stops']);assert.ok(Math.abs(t.jump-12.3)<1);assert.ok(t.gap<HOP.gold)
})
test('Short, beside, late and beside the target',()=>{
 assert.deepEqual(drive({length:2}).out,[]);assert.deepEqual(drive({across:6.4}).out,['lands','stops']);assert.deepEqual(drive({gap:9}).out,['lands','passes'])
 assert.deepEqual(drive({brake:false,speed:7}).out,['lands','late']);assert.deepEqual(drive({speed:5}).out,[])
})
test('Marks: what is kept, sent and refused',()=>{
 assert.equal(jumpOf(12.345),1235);assert.equal(stopOf(0),1);assert.ok(nearer(5,0)&&nearer(5,9)&&!nearer(0,9))
 assert.deepEqual(marksOf([[1500,20],[0,0],[800,0]]),[[1500,20],[0,0],[800,0]])
 for(const bad of [null,[[1,2]],[[1.5,0],[0,0],[0,0]],[[0,5],[0,0],[0,0]],[[1e9,0],[0,0],[0,0]],[[5,700],[0,0],[0,0]]])assert.equal(marksOf(bad),null)
})
test('Pins keep apart, and the board shows the own row',()=>{
 assert.deepEqual(spread([5,5.1,9]),[5,5.66,9])
 const rows=Array.from({length:8},(_,i)=>({id:i+1,kind:0,jump:2000-i*100,stop:i?i*10:0}));rows.push({id:2,kind:2,jump:700,stop:0})
 const t=table(rows,0,8,3);assert.deepEqual(t.map(r=>r.head??r.id),[0,1,2,8,2,2]);assert.ok(t[1].lead&&t[2].near)
})
