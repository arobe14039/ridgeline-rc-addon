import test from 'node:test'
import assert from 'node:assert/strict'
import {surface,paperHeight,heightFieldGrid,bumpProps} from '../ridgeline/app/tabletop.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {tune} from '../ridgeline/app/tuning.js'
import {fleet} from '../ridgeline/app/models.js'
const points=[]
for(let j=0;j<=160;j++)for(let i=0;i<=140;i++){
 const x=i*.1-18,z=j*.1-18
 points.push(x,.01+Math.max(0,paperHeight(x,z)),z)
}
const height=surface(heightFieldGrid(points))
for(const model of fleet)for(const [lane,X,high,end] of [['bridge',0,3.4,-18],['books',10,2.3,-18],['paper',-11,2.7,-10]]){
 test(model.id+' climbs '+lane,()=>{
   const rig=new Crawler(height,tune(model,[]))
   rig.reset(X,0,0)
   let top=0
   for(let i=0;i<2300&&rig.p.z>end;i++){
     rig.step(.77,0,false,true);bumpProps(rig)
     top=Math.max(top,rig.p.y)
   }
   assert.ok(top>high&&rig.p.z<=end,JSON.stringify({top,pos:rig.p}))
   assert.ok(rig.q.x**2+rig.q.z**2<.5)
 })
}
for(const base of fleet)test(base.id+' stops at the side of a can',()=>{
 const rig=new Crawler(height,tune(base,[]))
 rig.reset(6,9,0)
 for(let i=0;i<450;i++){
   rig.step(1,0,false,false)
   bumpProps(rig)
   assert.ok(rig.p.z>=5.53)
 }
 assert.ok(rig.p.z<5.6&&rig.p.y<1)
})
