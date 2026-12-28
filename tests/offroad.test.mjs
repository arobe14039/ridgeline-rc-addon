// The Kitchen's offroad end: joins the old counter, stays climbable, and its
// scans, posts and loose fruit sit where the drawing puts them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {items,scenery,topAt,offroadHeight,offroadSurface,offroadRegion,offroadPlaces,basin,rim,basinAt,looseFruit,south,north} from '../ridgeline/app/offroad.js'
import {surface,paperHeight,offTable,tableRegion,terrainPatches} from '../ridgeline/app/tabletop.js'
import {kitchenSolids} from '../ridgeline/app/kitchensolids.js'
import {tops} from '../ridgeline/app/tops.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {driverOf} from '../ridgeline/app/motorbike.js'
import {vehicles,fleet} from '../ridgeline/app/models.js'
import {anchors} from '../ridgeline/app/shared.js'
const app=new URL('../ridgeline/app/',import.meta.url)
const height=surface(paperHeight),live=surface(paperHeight,terrainPatches(),true)
test('the new worktop meets the old one without a step',()=>{
 for(let x=-59;x<60;x+=.5){
   assert.equal(offroadHeight(x,south-.01),0)
   assert.ok(Math.abs(height(x,south+.01)-height(x,south-.01))<.05,'x '+x)
 }
 assert.equal(offTable(0,north+1),false)
 // Browser and room server agree.
 for(let z=north;z<south;z+=1.7)for(let x=-60;x<60;x+=1.7)assert.equal(height(x,z),live(x,z))
})
test('every scan has a shape in the pack, and driven ones a top',()=>{
 const file=readFileSync(new URL('scans-kitchen.bin',app)),pack=JSON.parse(file.subarray(4,4+file.readUInt32LE(0)))
 for(const o of [...items,...scenery])assert.ok(pack[o.id],o.id)
 for(const o of items)assert.ok(tops[o.id],o.id)
 for(const [kind] of looseFruit)assert.ok(pack[kind],kind)
 for(const [id,[cols,rows,pitch,high]] of Object.entries(tops)){
   const {size}=pack[id]
   assert.ok(Math.abs(high-size[1])<1e-3&&cols*pitch>=size[0]*2&&rows*pitch>=size[2]*2,id)
 }
})
test('the surface is finite and never below the drawn bed',()=>{
 for(let z=north;z<south;z+=.37)for(let x=-60;x<60;x+=.37){
   const h=offroadHeight(x,z)
   assert.ok(Number.isFinite(h)&&h>=(rim(x,z)<0?basinAt(x,z):0)&&h<9,`${x},${z} ${h}`)
   assert.ok(['wood','stone','water','carpet','dirt'].includes(offroadSurface(x,z)))
 }
 const board=items.find(o=>o.id==='board')
 assert.ok(topAt(board,board.x,board.z)>-Infinity)
 assert.equal(topAt(board,board.x+20,board.z),-Infinity)
})
test('map regions name the four sections',()=>{
 for(const place of offroadPlaces){
   assert.equal(offroadRegion(place[1],place[2]),place)
   assert.equal(tableRegion(place[1],place[2]),place)
 }
})
test('nothing solid blocks a loose fruit or a winch point',()=>{
 const points=[...looseFruit.map(([,x,z])=>[x,z,1.3]),...anchors[1].filter(([,z])=>z<south).map(([x,z])=>[x,z,.3])]
 for(const [x,z,r] of points){
   assert.ok(!offTable(x,z,1),`${x},${z}`)
   for(const {x:u,z:v,r:s,y0} of kitchenSolids)if(y0<2)assert.ok(Math.hypot(u-x,v-z)>r+s-.05,`${x},${z} in ${u},${v}`)
 }
})
for(const model of vehicles.filter(m=>m.wheelbase&&m.body!=='heli'&&m.body!=='plane'))test(model.id+' drops into the sink and lands on its wheels',()=>{
 const rig=new (driverOf(model))(height,model)
 rig.reset(basin.x-2,-96,0)
 for(let i=0;i<2/STEP;i++)rig.step(0,0,true)
 assert.ok(rig.q.x**2+rig.q.z**2<.1&&rig.v.length()<.3&&rig.p.y< -2)
})
for(const model of fleet)test(model.id+' can turn round and climb out of the sink',()=>{
 const rig=new Crawler(height,model),aim=[[4.7,-80],[4.7,-65]]
 rig.reset(4.7,-85,Math.PI)
 let n=0
 for(let i=0;i<60/STEP&&n<2;i++){
   const [x,z]=aim[n],yaw=Math.atan2(rig.p.x-x,rig.p.z-z)
   rig.step(.6,Math.max(-1,Math.min(1,2.5*Math.sin(yaw-rig.yaw))),false,true)
   if(rig.p.z>z)n++
 }
 assert.equal(n,2,JSON.stringify(rig.p))
})
