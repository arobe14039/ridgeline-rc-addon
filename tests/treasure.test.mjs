// Golden nuts: every one can be driven to, and what was found is never lost.
import test from 'node:test'
import assert from 'node:assert/strict'
import {countOf,FLOAT,KEY,REACH,caught,hidden,joined,nutsOn,pack,parse} from '../ridgeline/app/treasure.js'
import {merge,savable} from '../ridgeline/app/saves.js'
import {buildWorld,offWorld} from '../ridgeline/app/world.js'
import {surface,paperHeight,offTable} from '../ridgeline/app/tabletop.js'
import {playHeight,offRoom} from '../ridgeline/app/playroom.js'
import {labHeight} from '../ridgeline/app/lab.js'
import {buildYard,offYard} from '../ridgeline/app/yard.js'
import {debris,edges,solids} from '../ridgeline/app/props.js'
import {events} from '../ridgeline/app/trials.js'
const {hypot,abs,max,min,floor,round}=Math
const names=['Red Rock Pass','The Kitchen','The Playroom','The Proving Ground','The Backyard']
const heights=[buildWorld().height,surface(paperHeight),playHeight,labHeight,buildYard()]
const off=[(x,z)=>offWorld(x,z,3),(x,z)=>offTable(x,z,1),(x,z)=>offRoom(x,z,1),(x,z)=>max(abs(x),abs(z))>edges[3][1]-.6,(x,z)=>offYard(x,z,1)]
const STEP=.5,id=(i,j)=>i*4096+j

// Where a truck gets from the start in small steps: none higher than a slope of
// 50 degrees, any distance down, and never through something solid.
function reached(course){
 const height=heights[course],near=new Map(),seen=new Map(),queue=[]
 for(const o of solids(course,height))for(let i=floor((o.x-o.r-1)/4);i<=(o.x+o.r+1)/4;i++)for(let j=floor((o.z-o.r-1)/4);j<=(o.z+o.r+1)/4;j++){
   const k=id(i,j);near.has(k)?near.get(k).push(o):near.set(k,[o])
 }
 const stops=(x,z,y)=>near.get(id(floor(x/4),floor(z/4)))?.some(o=>hypot(o.x-x,o.z-z)<o.r+.75&&o.y0<y+1&&o.y1>y+.35)
 const visit=(i,j,y)=>{
   const at=seen.get(id(i,j))
   if(at?.some(v=>abs(v-y)<.5))return
   at?at.push(y):seen.set(id(i,j),[y])
   queue.push([i,j,y])
 }
 const [i,j]=[0,course===2?8:0];visit(i,j,height(i*STEP,j*STEP,Infinity))
 for(let n=0;n<queue.length;n++){
   const [i,j,y]=queue[n]
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const x=(i+a)*STEP,z=(j+b)*STEP
     if(off[course](x,z))continue
     const next=height(x,z,y)
     if(next-y<.6&&!stops(x,z,next))visit(i+a,j+b,next)
   }
 }
 return seen
}

for(const [course,name] of names.entries())test(name+' hides its nuts where a vehicle gets',()=>{
 const height=heights[course],list=nutsOn(course,height),ways=reached(course),posts=solids(course,height)
 assert.equal(list.length,course===1?31:10)
 // The Kitchen's later ones stand on courses, ramps and jumps, which this simple walk cannot climb.
 for(const [n,o] of list.entries())if(n>=10)for(const p of list)assert.ok(p===o||hypot(p.x-o.x,p.y-o.y,p.z-o.z)>5,`${n} has another one beside it`)
 for(const [n,o] of list.slice(0,10).entries()){
   const y=o.y-FLOAT,label=`${name} ${n}: ${o.x},${o.z}`
   const ys=[-1,0,1].flatMap(i=>[-1,0,1].flatMap(j=>ways.get(id(round(o.x/STEP)+i,round(o.z/STEP)+j))??[]))
   assert.ok(ys.some(v=>abs(v-y)<.7),label+' is out of reach')
   for(const p of posts)if(p.y0<o.y+.7&&p.y1>y)assert.ok(hypot(p.x-o.x,p.z-o.z)>p.r+1.4,label+' is too close to something solid')
   for(const d of debris[course]??[])assert.ok(hypot(d.x-o.x,d.z-o.z)>1.9,label+' is inside a loose '+d.kind)
   for(const p of list.slice(0,10))if(p!==o)assert.ok(hypot(p.x-o.x,p.z-o.z)>12,label+' has another one beside it')
   for(const e of events)if(e.course===course&&e.offroad)assert.ok(e.path.every(p=>abs(p.y-y)>4||hypot(p.x-o.x,p.z-o.z)>p.half+1),label+' is in the way of '+e.name)
 }
})

test('a nut is caught by driving through it, not past or under it',()=>{
 const nut={x:10,y:5,z:-4}
 assert.ok(caught(nut,{x:10.8,y:4.5,z:-3.4}))
 assert.ok(!caught(nut,{x:10+REACH+.1,y:5,z:-4}))
 assert.ok(!caught(nut,{x:10,y:5-REACH-.1,z:-4}))
 assert.ok(caught(nut,{x:10+REACH+.1,y:5,z:-4},.7),'an aircraft reaches further')
})

test('what was found survives anything odd in storage',()=>{
 assert.deepEqual(parse(null),hidden.map(()=>[]))
 for(const text of ['','{','[]','7','null','{"0":"x"}'])assert.deepEqual(parse(text),hidden.map(()=>[]),text)
 assert.deepEqual(parse('{"0":[3,1,3,-1,10,1.5,"2"],"9":[1]}')[0],[1,3])
 const found=hidden.map((_,c)=>[c,c+3])
 assert.deepEqual(parse(pack(found)),found)
 const all=pack(hidden.map((_,c)=>Array.from({length:countOf(c)},(_,i)=>i)))
 assert.ok(savable(KEY,all))
})

test('two devices add up in the account',()=>{
 assert.deepEqual(parse(joined('{"0":[1,4]}','{"0":[4,2],"3":[9]}')).map(l=>l.join()),['1,2,4','','','9',''])
 for(const fresh of [true,false])assert.equal(merge(KEY,'{"1":[5]}','{"1":[2]}',fresh),'{"1":[2,5]}')
})
