// The Physics Lab's numbers, which the Unreal version is tuned to, still belong to this game.
// If this fails after a change to the handling, the numbers are old: run
//   node tools/physics-lab/run.mjs all
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {run,fleet,modelOf,fits} from '../tools/physics-lab/drive.mjs'
import {measure,expand,sums} from '../tools/physics-lab/signals.mjs'
import {fieldOf,stations,version} from '../tools/physics-lab/field.mjs'

const root=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL(p,root)))
const {tests}=read('tools/physics-lab/tests.json')

test('every test has a station, known sums and its own name',()=>{
 assert.equal(new Set(tests.map(t=>t.id)).size,tests.length)
 for(const t of tests){
   assert.ok(stations[t.station],t.id)
   for(const m of t.measures)assert.ok(sums[m.sum],t.id+' '+m.id)
 }
})
test('every vehicle has numbers for every test that fits it, on the present layout',()=>{
 for(const id of fleet){
   const web=read('docs/physics-lab/'+id+'.json')
   assert.equal(web.layout,version,id)
   assert.deepEqual(Object.keys(web.tests),tests.filter(t=>fits(t,modelOf(id))).map(t=>t.id),id)
 }
})
test('signs: left is positive, nose up is positive',()=>{
 const q=(x,y,z,a)=>[x,y,z].map(n=>n*Math.sin(a/2)).concat(Math.cos(a/2))
 const pose=([qx,qy,qz,qw])=>expand({heading:0,columns:['t','qx','qy','qz','qw',...['x','y','z','vx','vy','vz','wx','wy','wz','load_lf','load_lr','load_rf','load_rr','spin_lf','spin_lr','spin_rf','spin_rr']],rows:[0,1].map(t=>[t/60,...t?[qx,qy,qz,qw]:[0,0,0,1],...Array(17).fill(0)])})
 assert.ok(pose(q(0,1,0,.2)).yaw[1]>.19);assert.ok(pose(q(1,0,0,.2)).pitch[1]>.19);assert.ok(pose(q(0,0,1,.2)).roll[1]>.19)
})
for(const [id,names] of [['whirligust-88',['launch','turn-8','drift-tap','kicker-20-at-12']],['tall-order',['brake-top','step-35-at-3']],['nettlewasp-200',['turn-full']],['swift-a1',['plane-loop']],['kestrel-h1',['heli-forward']]])
 test(id+' still drives as written down',async()=>{
   const web=read('docs/physics-lab/'+id+'.json')
   for(const name of names){
     const t=tests.find(t=>t.id===name),v=measure(await run(t,id,fieldOf(t.station)),t.measures)
     for(const k in v)assert.ok(v[k]===web.tests[name].values[k]||Math.abs(v[k]-web.tests[name].values[k])<=web.tests[name].goal[k]/2,`${name} ${k}: ${v[k]}, written down ${web.tests[name].values[k]}`)
   }
 })
