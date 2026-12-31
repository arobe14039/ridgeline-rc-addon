import test from 'node:test'
import assert from 'node:assert/strict'
import {cans,cupStarts,cupPath,cupLength,offTable,tableWidth,tableDepth,tableRegion,raceLine,surface,paperHeight,heightFieldGrid,bumpProps} from '../ridgeline/app/tabletop.js'
import {Crawler} from '../ridgeline/app/physics.js'
import {tune} from '../ridgeline/app/tuning.js'
import {fleet,racer} from '../ridgeline/app/models.js'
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
 rig.reset(cans[4][0],cans[4][1]+6,0)
 for(let i=0;i<450;i++){
   rig.step(1,0,false,false)
   bumpProps(rig)
   assert.ok(rig.p.z>=cans[4][1]+2.53)
 }
 assert.ok(rig.p.z<cans[4][1]+2.6&&rig.p.y<1)
})

test('extended kitchen counter with room for the original spawn lanes',()=>{
 assert.ok(tableWidth*tableDepth>120*110)
 for(const s of [-1,1]){
   assert.equal(offTable(59*s,54*s,.55),false)
   assert.equal(offTable(s<0?-60:160,0,.55),true)
   assert.equal(offTable(0,s>0?99:-115,.55),true)
 }
 for(let i=-3;i<=3;i++)assert.equal(height(i*2.65,0),0)
 assert.equal(tableRegion(-21,-37)[0],'Pantry Pass')
 assert.equal(tableRegion(32,-11)[0],'Dish Stack')
})
for(const base of fleet)for(const [name,x,z,yaw,length,minimum] of [
 ['pantry',-28,-37,-Math.PI/2,55,7],['flour',-45,-2,0,42,6],
 ['trays',32,-3,0,39,4],['rolling pins',-55,5,-Math.PI/2,31,.72],
 ['circuit straight',-25,44,-Math.PI/2,50,1.5],['towel',49,-2,0,40,.85]
]){
 test(base.id+' crosses '+name,()=>{
  const rig=new Crawler(height,tune(base,[]))
  rig.reset(x,z,yaw)
  let top=0,travel=0
  for(let i=0;i<length*165&&travel<length;i++){
    // Hold the lane. Hands-off, small bumps decide which side a rig slides down.
    const off=(rig.p.x-x)*Math.cos(yaw)-(rig.p.z-z)*Math.sin(yaw)
    const turn=name==='flour'?Math.max(-1,Math.min(1,off*.3-(rig.yaw-yaw)*1.7)):0
    rig.step(.85,turn,false,true)
    bumpProps(rig)
    top=Math.max(top,rig.p.y)
    travel=(x-rig.p.x)*Math.sin(yaw)+(z-rig.p.z)*Math.cos(yaw)
  }
  assert.ok(top>=minimum&&travel>=length,JSON.stringify({top,travel,pos:rig.p}))
  assert.ok(rig.q.x**2+rig.q.z**2<.5)
 })
}

const path=cupPath.filter((p,i)=>i%2===0).map(p=>[p.x,p.z])
test('cup doubles the original stadium lap and stays on the counter',()=>{
 assert.ok(Math.abs(cupLength/(116+24*Math.PI)-2)<.01)
 for(const {x,z} of cupPath)assert.ok(!offTable(x,z,6))
})
for(const m of [...fleet,racer])test(m.id+' follows the Kitchen Cup loop in high range',()=>{
 const rig=new Crawler(height,tune(m,[]))
 rig.reset(-23,44,-Math.PI/2)
 let i=0,maxDev=0
 for(let k=0;k<26000&&i<path.length;k++){
   const [x,z]=path[i],dx=x-rig.p.x,dz=z-rig.p.z
   const e=Math.atan2(-dx,-dz)-rig.yaw
   rig.step(.56,Math.max(-1,Math.min(1,2.2*Math.sin(e))),false,false);bumpProps(rig)
   maxDev=Math.max(maxDev,Math.abs(raceLine(rig.p.x,rig.p.z)))
   if(Math.hypot(dx,dz)<2.6)i++
 }
 assert.equal(i,path.length,JSON.stringify({i,p:rig.p,maxDev}))
 assert.ok(maxDev<2,String(maxDev))
})

for(const [name,{x,z,a}] of cupStarts)test(name+' launches the Apex straight and upright',()=>{
 const end={44:25,84:13,64:-19}[z]
 for(const gas of [.56,.75,.85,1]){
   const rig=new Crawler(height,racer)
   rig.reset(x,z,a)
   let air=0,longest=0
   const remaining=()=>Math.sign(end-x)*(end-rig.p.x)
   for(let i=0;i<1800&&remaining()>0;i++){
     rig.step(gas,0)
     bumpProps(rig)
     assert.ok(1-2*(rig.q.x**2+rig.q.z**2)>.5,'tilted at '+gas)
     air=rig.wheels.every(w=>!w.load)?air+1:0
     longest=Math.max(longest,air)
   }
   assert.ok(remaining()<=0&&Math.abs(rig.p.z-z)<1&&(gas<.8||longest>15),'launch at '+gas+' '+longest+' '+rig.p.z)
 }
})
