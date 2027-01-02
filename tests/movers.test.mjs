// What moves by itself in the Kitchen: people, animals and the train beside The High Line.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {slots,posts,live,open,railAt,trainFront,watch} from '../ridgeline/app/movers.js'
import {parts,honk} from '../ridgeline/app/roomparts.js'
import {events} from '../ridgeline/app/trials.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'
import {outline} from '../ridgeline/app/props.js'
const file=n=>{const b=fs.readFileSync(new URL('../ridgeline/app/'+n,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
const model=tune(vehicles.find(m=>m.id==='tall-order'),[]),rig=(x,y,z)=>({p:{x,y,z},v:{x:0,y:0,z:0},q:{x:0,y:0,z:0,w:1},omega:{x:0,y:0,z:0},yaw:0,model})
open()
test('every thing that moves has a model, and a real place',()=>{
 const b=file('kitchen-room-movers.bin'),n=new DataView(b).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),names=new Set(head.models.map(m=>m.n))
 for(const near of [{x:0,y:1,z:0},{x:0,y:64,z:-180},{x:150,y:-27,z:-140}]){for(let i=0;i<30;i++)live(1/30,[near]);for(const s of slots){assert(names.has(s.n),s.n);if(s.shown)assert([...s.m,...s.pose].every(Number.isFinite),s.n)}}
})
test('nobody stands on the way of a trial',()=>{
 for(const e of events)if(e.course===1)for(const g of [...e.gates,...e.spots??[],...e.path??[]])for(const o of posts)assert(Math.hypot(o.x-g.x,o.z-g.z)>o.r+1||Math.abs((g.y??0)-o.y0)>3,e.id+' '+[g.x,g.z])
})
test('people and train are solid',()=>{
 const hold=parts.at(-1).hold,o=posts[0],b=outline(model),r=rig(o.x+o.r+.8,o.y0-b.low+.05,o.z);r.v.x=-8
 assert(hold(r)>0);assert(Math.hypot(r.p.x-o.x,r.p.z-o.z)>o.r)
 const at=railAt(trainFront()-28),q=rig(at.x+.1,64.6,at.z+1);assert.doesNotThrow(()=>hold(q));assert(Math.hypot(q.p.x-at.x,q.p.z-at.z)>1.4)
})
test('they cheer for a car and for a horn',()=>{
 const s=slots.find(s=>s.n==='peg0'),x=s.m[12],y=s.m[13],z=s.m[14];watch.length=0
 for(let i=0;i<40;i++)live(1/30,[{x:x+60,y,z}]);const quiet=s.pose[2]
 honk(x+60,y,z);for(let i=0;i<40;i++)live(1/30,[{x:x+60,y,z}]);assert(quiet<.2&&s.pose[2]>1.4)
})
test('the couples round the cake and its band are solid',()=>{
 const hold=parts.at(-1).hold;for(const n of ['waltz0','band0','bride']){const s=slots.find(s=>s.n===n);live(1/30,[{x:299,y:-26,z:-125}]);const b=outline(model),[x,y,z]=[s.m[12],s.m[13],s.m[14]],q=rig(x+.3,y-b.low+.05,z+.2);hold(q);assert(Math.hypot(q.p.x-x,q.p.z-z)>.8,n)}
})
