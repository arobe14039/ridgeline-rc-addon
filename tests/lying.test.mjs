// Fallen trees, branches, boulders and the stones round the fire are ground for
// wheels on Red Rock Pass, the rest stops a vehicle, all in the shape that is
// drawn, and nothing stands in the air.
import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {Euler,Matrix4,Quaternion,Vector3} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {layField,lies} from '../ridgeline/app/lying.js'
import {buildWorld} from '../ridgeline/app/world.js'
import {camp} from '../ridgeline/app/wild.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {desertPlaced} from '../ridgeline/app/standing.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {fleet,vehicles} from '../ridgeline/app/models.js'
const {hypot,sin,cos,PI,min,max}=Math
const {height,wild}=buildWorld(),ground=height.ground
const flat=()=>0

const three=new URL('../ridgeline/app/node_modules/three/build/three.module.js',import.meta.url).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
const {kitShape,made}=await import('../ridgeline/app/desertkit.js')
const drawn=['log','branch','branchB','block','lump','pillars','fire']
const inside=o=>max(Math.abs(o.x),Math.abs(o.z))<98
// The corners of a shape as the page draws it.
function corners(o){
 const pose=new Matrix4().compose(new Vector3(o.x,o.y,o.z),new Quaternion().setFromEuler(new Euler(o.rx,o.a,o.rz,'YXZ')),new Vector3(o.s,o.s,o.s)),list=[]
 const p=kitShape(o.scan).attributes.position;for(let i=0;i<p.count;i++)list.push(new Vector3().fromBufferAttribute(p,i).applyMatrix4(pose))
 return list
}
test('wheels meet the surface that is drawn',()=>{
 for(const scan of drawn){
   assert.ok(lies(scan),scan)
   const all=wild.things.filter(o=>o.scan===scan&&inside(o));assert.ok(all.length>(scan==='fire'?0:4),scan)
   for(const o of all.slice(0,5)){
     const list=corners(o),off=[]
     for(const c of list){
       const h=height(c.x,c.z)
       // Nothing drawn sticks out of what is solid by more than a tire gives.
       off.push(c.y-h)
     }
     off.sort((a,b)=>a-b)
     assert.ok(off[Math.floor(off.length*.97)]<.3,scan+' sticks out '+off[Math.floor(off.length*.97)].toFixed(2))
     // And nothing is solid above it.
     for(let k=0;k<60;k++){
       const c=list[Math.floor(k*list.length/60)],h=height(c.x,c.z);if(h<=ground(c.x,c.z)+.05)continue
       const top=list.reduce((m,q)=>hypot(q.x-c.x,q.z-c.z)<.6?max(m,q.y):m,-Infinity)
       assert.ok(h<max(top,ground(c.x,c.z)+.1)+.12,scan+' is solid '+(h-top).toFixed(2)+' above what is drawn')
     }
   }
 }
})
test('beside them the ground stays as it is',()=>{
 const field=layField([{scan:'log',x:0,y:-.1,z:0,s:5,a:0}],flat)
 assert.equal(field(0,3),-Infinity);assert.equal(field(20,20),-Infinity)
 assert.ok(max(...Array.from({length:40},(_,i)=>field(0,-1+i*.05)))>.6)
 for(let z=-2;z<2;z+=.05)for(let x=-4;x<4;x+=.1)assert.ok(field(x,z)<1.4)
})
for(const model of fleet)test(model.id+' climbs over a fallen tree',()=>{
 let over=0,tries=0
 const level=new Crawler(flat,model);level.reset(0,0,0);for(let i=0;i<2/STEP;i++)level.step(0,0,false,true)
 for(const s of [4.6,5.6,6.6])for(const a of [0,PI])for(const along of [-.25,0,.25]){
   const field=layField([{scan:'log',x:0,y:-s*.1,z:0,s,a}],flat),lift=(x,z)=>max(0,field(x,z)),sim=new Crawler(lift,model)
   sim.reset(along*s,4,0)
   let top=0;for(let i=0;i<12/STEP&&sim.p.z>-4;i++){sim.step(1,0,false,true);if(sim.p.z<1.5)top=max(top,sim.p.y)}
   assert.ok(top>level.p.y+.1,'it is felt');tries++;if(sim.p.z<=-4)over++
 }
 assert.ok(over>=tries*.6,over+' of '+tries)
})
test('fast cars are stopped or lifted by a fallen tree, not thrown about',()=>{
 for(const model of vehicles.filter(v=>!['heli','plane'].includes(v.body)))for(const s of [4.6,7]){
   const field=layField([{scan:'log',x:0,y:-s*.1,z:0,s,a:0}],flat),sim=new (driverOf(model))((x,z)=>max(0,field(x,z)),model)
   sim.reset(0,16,0);let high=0
   for(let i=0;i<5/STEP;i++){sim.step(1,0);high=max(high,sim.p.y)}
   assert.ok(high<7&&Number.isFinite(sim.p.y),model.id+' flew '+high.toFixed(1))
 }
})
test('nothing stands in the air',()=>{
 const foot={fire:.42,stool:.36,jerrycan:.29,crate:.45,barrel:.27,quiverA:.07,quiverB:.08}
 let stacked=0
 for(const o of wild.things){
   const r=foot[o.scan]*o.s;if(!r)continue
   let low=ground(o.x,o.z);for(let k=0;k<12;k++)low=min(low,ground(o.x+r*cos(k*PI/6),o.z+r*sin(k*PI/6)))
   if(o.scan==='crate'&&wild.things.some(q=>q!==o&&q.scan==='crate'&&q.x===o.x&&q.z===o.z&&q.y<o.y)){stacked++;continue}
   assert.ok(o.y<low+.03,`${o.scan} at ${o.x.toFixed(1)}, ${o.z.toFixed(1)} hangs ${(o.y-low).toFixed(2)}`)
 }
 assert.ok(stacked>=5)
 for(let k=0;k<24;k++)for(const r of [1,2.5,4])assert.ok(Math.abs(ground(camp.x+r*cos(k),camp.z+r*sin(k))-camp.y)<.03,'the sand round the fire is level')
})
test('the stones round the fire, the branches and the cans rest on the sand',()=>{
 const ring=wild.things.find(o=>o.scan==='fire'),stones=corners(ring).filter(c=>hypot(c.x-ring.x,c.z-ring.z)>.36*ring.s)
 for(let k=0;k<12;k++){
   const under=min(...stones.filter(c=>Math.floor((Math.atan2(c.z-ring.z,c.x-ring.x)+PI)/PI*6)===k).map(c=>c.y-ground(c.x,c.z)))
   assert.ok(under<.02&&under>-.4,'stones on side '+k+' '+under.toFixed(2))
 }
 // Branches touch the sand, also on a slope.
 for(const o of wild.things.filter(o=>o.scan.startsWith('branch'))){const off=corners(o).map(c=>c.y-ground(c.x,c.z));assert.ok(min(...off)<.02&&max(...off)<.62*o.s+.3,o.scan+' '+max(...off).toFixed(2))}
 for(const o of wild.things.filter(o=>o.scan==='oldcan')){const low=min(...corners(o).map(c=>c.y));assert.ok(low<ground(o.x,o.z)+.03&&low>ground(o.x,o.z)-.6,'can '+(low-ground(o.x,o.z)).toFixed(2))}
})
// Points all over the shape, not only its corners.
function surface(o){
 const p=corners(o),index=kitShape(o.scan).index.array,list=[]
 for(let i=0;i<index.length;i+=3){
   const [a,b,c]=[0,1,2].map(k=>p[index[i+k]]),n=1+Math.floor(max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/(.07*o.s))
   for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++)list.push(new Vector3().addScaledVector(a,(n-u-v)/n).addScaledVector(b,u/n).addScaledVector(c,v/n))
 }
 return list
}
test('whatever is drawn is solid, and nothing else is',()=>{
 for(const scan of [...new Set(wild.things.map(o=>o.scan))].filter(name=>made(name)&&!name.startsWith('branch'))){
   const o=wild.things.find(o=>o.scan===scan),list=desertPlaced(o),p=surface(o),low=min(...p.map(q=>q.y)),high=max(...p.map(q=>q.y))
   assert.ok(list.length,scan)
   // No disc reaches further out than what is drawn beside it.
   for(const d of list)for(let k=0;k<8;k++){
     const x=d.x+d.r*cos(k*PI/4),z=d.z+d.r*sin(k*PI/4);assert.ok(d.y0>low-.06*o.s&&d.y1<high+.06*o.s,scan)
     assert.ok(p.some(q=>hypot(q.x-x,q.z-z)<.12*o.s&&q.y>d.y0-.35*o.s&&q.y<d.y1+.35*o.s)||hypot(x-o.x,z-o.z)<.35*o.s,`${scan} is solid beside its shape`)
   }
   // And all of it is felt, but for thin tips.
   const out=p.filter(q=>!list.some(d=>q.y>d.y0-.05*o.s&&q.y<d.y1+.05*o.s&&hypot(q.x-d.x,q.z-d.z)<d.r+.05*o.s))
   if(!scan.startsWith('quiver'))assert.ok(out.length<p.length*.08,`${scan} can be driven into: ${(out.length/p.length).toFixed(2)}`)
 }
})
