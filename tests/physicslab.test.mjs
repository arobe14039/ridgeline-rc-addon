// The Physics Lab: the layout that Unreal copies is up to date, the ground is what is
// drawn, and every land vehicle can be driven at every station without getting lost.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {files,version} from '../tools/build-physics-lab.mjs'
import {layout,labTests,hallHeight,hallGrip,hallNets,hall,gate,find} from '../ridgeline/app/physicslab.js'
import {labHeight,labRegion,offLab} from '../ridgeline/app/lab.js'
import {solids,solidField,border,debris} from '../ridgeline/app/props.js'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {Motorbike} from '../ridgeline/app/motorbike.js'
import {vehicles} from '../ridgeline/app/models.js'
import {tune,roamTune} from '../ridgeline/app/tuning.js'
const {abs,hypot,PI,tan}=Math,near=(a,b,e=.01)=>assert.ok(abs(a-b)<e,a+' is not '+b)

test('both layout files are what the builder writes',()=>{
 for(const [name,text] of Object.entries(files))assert.equal(readFileSync(new URL('../'+name,import.meta.url),'utf8'),text,name+': run tools/build-physics-lab.mjs')
 assert.equal(layout.version,version)
 assert.deepEqual(JSON.parse(files['ridgeline/app/data/physics-lab.json']),layout)
})
test('the solids are closed, and every station has its own',()=>{
 const ids=new Set(layout.solids.map(s=>s.id));assert.equal(ids.size,layout.solids.length)
 assert.equal(new Set(labTests.map(s=>s.id)).size,labTests.length)
 for(const s of labTests)for(const id of s.solids)assert.ok(ids.has(id))
 for(const s of layout.solids.filter(s=>s.form==='mesh')){
   // Points in the same place count as one. Each edge is used once in each direction.
   const at=i=>s.vertices[i].join(),edges=new Map();let volume=0
   for(let i=0;i<s.indices.length;i+=3){
     const t=s.indices.slice(i,i+3),[a,b,c]=t.map(k=>s.vertices[k])
     volume+=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0])
     for(let k=0;k<3;k++){const p=at(t[k]),q=at(t[(k+1)%3]);if(p===q)continue;edges.set(p+'>'+q,(edges.get(p+'>'+q)??0)+1);edges.set(q+'>'+p,(edges.get(q+'>'+p)??0)-1)}
   }
   assert.ok(volume>0,s.id+' is inside out');assert.ok([...edges.values()].every(n=>n===0),s.id+' is open')
 }
})
test('heights and grip are the ones the layout names',()=>{
 for(const a of [15,25,35,45]){const {x}=labTests.find(s=>s.id==='grade-'+a).start;near((hallHeight(x,120)-hallHeight(x,121)),tan(a*PI/180))
   const s=labTests.find(s=>s.id==='side-'+a),h=u=>hallHeight(s.start.x+u,103);near(abs(h(1)-h(-1))/2,tan(a*PI/180))}
 for(const h of [10,20,35,50,80]){const [x,,z]=find('step-'+h).center;near(hallHeight(x,z),h/100);assert.equal(hallHeight(x,z+3.1),0)}
 for(const h of [100,250,500]){const {start,edge}=labTests.find(s=>s.id==='drop-'+h);near(hallHeight(start.x,edge+.1),h/100);assert.equal(hallHeight(start.x,edge-.1),0)}
 near(hallHeight(-42+18-.001,85),8*tan(PI/6));near(hallHeight(-42+14,85),4*tan(PI/6));near(hallHeight(30,126),.3)
 assert.deepEqual([[62,100],[58,100],[66,100],[75,100],[88,100],[0,160]].map(([x,z])=>hallGrip(x-.1,z)),[.3,.3,1,.6,.3,1])
 const {min:[x0,z0],max:[x1,z1]}=layout.field;for(let x=x0;x<=x1;x+=1.7)for(let z=z0;z<=z1;z+=1.3)assert.equal(labHeight(x,z)+hallGrip(x,z)-1,0)
 // Under the slab there is room, on it is a floor.
 assert.equal(labHeight(20,87,.6),0);near(labHeight(20,87),2.6);near(labHeight.roof(20,87,.6),2.3)
})
const posts=solids(3,labHeight)
test('starts are free, on level ground and named on the map',()=>{
 for(const {id,start:{x,z},runup} of labTests){
   for(let u=-1;u<=1;u++)for(let v=-1.7;v<=1.7;v+=.4)assert.equal(labHeight(x+u,z+v),0,id)
   assert.ok(!offLab(x,z,4),id);for(const p of posts)assert.ok(hypot(p.x-x,p.z-z)>p.r+2.5,id)
   for(const o of debris[3])if(o.id!==id)assert.ok(hypot(o.x-x,o.z-z)>2.4,id+' by '+o.kind)
   if(runup)for(let v=0;v<=runup;v++)assert.equal(labHeight(x,z+v),0,id+' run-up')
   assert.ok(labRegion(x,z)[0].length>1)
 }
 assert.equal(hallNets.length,3);assert.ok(gate.x1-gate.x0>12)
})
const every=process.env.ALL,ids=['summit-01','apex-27','tall-order','nettlewasp-200']
const land=vehicles.filter(m=>!['heli','plane'].includes(m.body)&&(every?m.id===every||every==='1':ids.includes(m.id)))
const field=solidField(posts)
test('vehicles drive every station and stay in the hall',()=>{
 for(const model of land)for(const {id,start,clear} of labTests.filter(s=>!['flat','runway'].includes(s.id)))for(const low of model.road?[false]:[false,true]){
   const car=new (model.bike?Motorbike:Crawler)(labHeight,roamTune(tune(model,[]))),name=model.id+' at '+id+(low?' in 4L':'')
   car.reset(start.x,start.z,start.yaw)
   for(let i=0;i<7/STEP&&(id==='quarter'?car.p.z<clear.max[2]-2:car.p.z>clear.min[2]);i++){
     car.step(1,0,false,low);field.bump(car);border(car,3,false)
     assert.ok(Number.isFinite(car.p.lengthSq()+car.v.lengthSq()),name)
     assert.ok(car.p.y>labHeight(car.p.x,car.p.z,car.p.y,1)-.6,name+' is under the ground')
     assert.ok(car.p.y<30&&car.v.length()<50,name+' was thrown')
     assert.ok(car.p.x>hall.x0-.1&&car.p.x<hall.x1+.1&&car.p.z<hall.z1+.1,name+' left the hall')
   }
   const gone=abs(car.p.z-start.z)
   // Whatever is not meant to stop them must be passed. In 4H trucks may stall on what needs 4L.
   if(!/wall|post|quarter|step-[3580]|twist|grade|side|cross|bend/.test(id))assert.ok(gone>12||gone>start.z-clear.min[2]-1,name+' got only '+gone.toFixed(1)+' far')
   if(id==='wall'||id==='wall-angled')assert.ok(car.p.z>103,name+' went through the wall')
 }
})
test('a car that drives straight into the wall is not turned',()=>{
 const {start}=labTests.find(s=>s.id==='wall'),car=new Crawler(labHeight,tune(vehicles.find(m=>m.id==='apex-27'),[]))
 car.reset(start.x,start.z,0);let fast=0
 for(let i=0;i<4/STEP;i++){fast=Math.max(fast,-car.v.z);car.step(1,0);border(car,3,false)}
 assert.ok(fast>6);assert.ok(abs(car.yaw)<.02,String(car.yaw))
})
test('nobody drives up the sheer side of a ramp, and nobody on a ramp feels the walls in it',()=>{
 for(const id of ids)for(const [x,z,yaw,most] of [[190,108,PI/2,6],[-14,85,PI/2,5],[200,190,-PI/2,5]]){
   const m=vehicles.find(v=>v.id===id),car=new (m.bike?Motorbike:Crawler)(labHeight,roamTune(tune(m,[])));car.reset(x,z,yaw);let high=0
   for(let i=0;i<4/STEP;i++){car.step(1,0);field.bump(car);border(car,3,false);high=Math.max(high,car.p.y)}
   assert.ok(high<most,id+' got '+high.toFixed(1)+' high beside '+x+', '+z)
 }
 // Along both edges. Two side slopes share a ridge, where the higher one is a real wall.
 for(const s of labTests.filter(s=>/grade|side|drop|bend/.test(s.id)))for(const u of s.group==='sides'?[-2.7,0,2.7]:[-3.2,0,3.2]){
   const car=new Crawler(labHeight,tune(vehicles.find(m=>m.id==='summit-01'),[])),z=s.id==='bend'?90:s.start.z-20
   car.reset(s.start.x+u,z,0)
   for(let i=0;i<1.5/STEP;i++){assert.equal(field.bump(car),0,s.id);assert.equal(border(car,3,false),0,s.id+' at '+u);car.step(1,0,false,true)}
 }
})
