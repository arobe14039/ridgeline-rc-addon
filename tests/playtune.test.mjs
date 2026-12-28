import test from 'node:test'
import assert from 'node:assert/strict'
import {keys,run,keyAt,createTune,tune} from '../ridgeline/app/playtune.js'
import {layout,sections} from '../ridgeline/app/playprix.js'

test('the keys lie one after the other over the whole Piano Run',()=>{
 assert.equal(keys.length,tune.length);assert.equal(keys[0][0],run.from);assert.ok(Math.abs(keys.at(-1)[1]-run.to)<1e-6)
 keys.forEach(([a,b],i)=>{assert.ok(b-a>2);if(i)assert.ok(Math.abs(a-keys[i-1][1])<1e-9)})
 assert.ok(run.to<layout.length);assert.ok(sections.some(s=>s[0]===run.from&&s[3]==='piano'))
 assert.equal(keyAt(run.from-1),-1);assert.equal(keyAt(run.to+1),-1)
})
test('a car that drives over them plays every note once, at any frame rate',()=>{
 for(const step of [.05,.31,1.4,4.9]){
   const play=createTune(),heard=[]
   for(let d=run.from-20;d<run.to+20;d+=step)heard.push(...play('a',d))
   assert.deepEqual(heard,keys.map((_,i)=>i),'step '+step)
 }
})
test('a car that stands, goes back or is put elsewhere plays nothing',()=>{
 const play=createTune()
 assert.deepEqual(play('a',800),[]);assert.deepEqual(play('a',800),[]);assert.deepEqual(play('a',790),[]);assert.deepEqual(play('a',840),[])
 assert.deepEqual(play('b',800),[],'each car has its own place')
})
