import test from 'node:test'
import assert from 'node:assert/strict'
import {Crawler,collideRigs} from '../ridgeline/app/physics.js'
import {summit,thistlejack} from '../ridgeline/app/models.js'
import {tune} from '../ridgeline/app/tuning.js'

const rig=(base=summit)=>new Crawler(()=>0,tune(base,[]))
test('mixed rigs exchange momentum and separate',()=>{
 const a=rig(),b=rig(thistlejack)
 b.p.z=3
 a.v.z=7
 b.v.z=0
 assert.ok(collideRigs(a,b))
 assert.ok(b.v.z>a.v.z&&a.v.z<7)
 assert.ok(Math.abs((7-a.v.z)*a.model.mass-b.v.z*b.model.mass)<1e-8)
 assert.ok(b.p.z-a.p.z>=3.1)
})
test('offset side strike turns the other vehicle',()=>{
 const a=rig(),b=rig(thistlejack)
 a.reset(2.1,.7,Math.PI/2)
 a.v.x=-5
 assert.ok(collideRigs(a,b))
 assert.ok(b.v.x<0&&b.omega.y<0)
})
test('vehicles on different ledges and separated trucks miss',()=>{
 const a=rig(),b=rig()
 b.p.y+=2.5
 assert.equal(collideRigs(a,b),false)
 b.p.copy(a.p);b.p.x+=2.2
 assert.equal(collideRigs(a,b),false)
})

test('truck landing from above rests on another rig and drops after it leaves',async()=>{
 const {supportOnRigs}=await import('../ridgeline/app/physics.js')
 const a=rig(thistlejack),b=rig()
 a.p.y+=2.3
 for(let i=0;i<400;i++){
  supportOnRigs(a,[{proxy:b}])
  a.step(0,0,true,false)
  assert.equal(collideRigs(a,b),false)
 }
 assert.ok(a.p.y>b.p.y+1.4)
 supportOnRigs(a,[])
 for(let i=0;i<400;i++)a.step(0,0,true,false)
 assert.ok(a.p.y<1)
})
// ---- In races
const {Vector3}=await import('../ridgeline/app/node_modules/three/build/three.module.js')
const steps=(a,b,n,each=()=>{})=>{let touching=0;for(let i=0;i<n;i++){each(i);for(const r of [a,b])r.p.addScaledVector(r.v,1/180);if(collideRigs(a,b,1,true))touching++}return touching}
test('karts side by side bump once and part, and keep their speed',()=>{
 const a=rig(),b=rig();b.p.x=1.9
 for(const r of [a,b])r.v.set(0,0,-15);a.v.x=1.5
 const n=steps(a,b,180)
 assert.ok(n>0&&n<40,n+' steps together')
 assert.ok(b.v.x-a.v.x>=2,'they part')
 for(const r of [a,b])assert.ok(Math.abs(r.v.z+15)<.2&&Math.abs(r.omega.y)<1)
})
test('two drivers who steer into each other do not stick together',()=>{
 const a=rig(),b=rig();b.p.x=1.9
 for(const r of [a,b])r.v.set(0,0,-15)
 // The tires take sideways speed away and each driver pulls towards the other.
 const n=steps(a,b,540,()=>{for(const [r,s] of [[a,1],[b,-1]])r.v.x+=(s*1.2-r.v.x)*5/180})
 assert.ok(n<300,n+' of 540 steps together')
})
test('a late report that puts one kart inside another is taken back over some steps',()=>{
 const a=rig(),b=rig();b.p.x=1.2;const x=a.p.x
 let most=0,last=x
 steps(a,b,40,()=>{most=Math.max(most,Math.abs(a.p.x-last));last=a.p.x})
 assert.ok(most<.05,'a jump of '+most);assert.ok(b.p.x-a.p.x>1.8,'apart after all')
 assert.ok(new Vector3().subVectors(a.v,b.v).length()<8)
})
