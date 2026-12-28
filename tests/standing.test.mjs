// The big toys are solid in the shape that is drawn: a vehicle reaches the feet
// of a dinosaur, passes between its legs and drives through the castle.
import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {Crawler,STEP} from '../ridgeline/app/physics.js'
import {vehicles} from '../ridgeline/app/models.js'
import {giants,playHeight} from '../ridgeline/app/playroom.js'
import {solids,solidField,outline} from '../ridgeline/app/props.js'
import {placed,castlePlan,castleHeight} from '../ridgeline/app/standing.js'
import {solidShapes} from '../ridgeline/app/toysolids.js'
import {things} from '../ridgeline/app/clutter.js'
const three=new URL('../ridgeline/app/node_modules/three/build/three.module.js',import.meta.url).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
const {toyShape}=await import('../ridgeline/app/toybox.js')
const {hypot,sin,cos,atan2,abs,min,max,PI}=Math
const field=solidField(solids(2,playHeight)),trucks=vehicles.filter(m=>m.radius&&!m.bike&&!['plane','heli'].includes(m.body))
const giant=name=>giants.find(([id])=>id===name)
// A place given in the toy's own shape.
const spot=(name,u,w)=>{const [,x,z,a,k]=giant(name),c=cos(a)*k,s=sin(a)*k;return [x+u*c+w*s,z-u*s+w*c]}
// Drives from one place toward another. Returns how close it came.
function drive(model,from,to,{gas=.35,seconds=14,touch}={}){
 const car=new Crawler(playHeight,model),aim=()=>atan2(-(to[0]-car.p.x),-(to[1]-car.p.z))
 car.reset(...from,aim());let best=1e9,hits=0
 for(let i=0;i<seconds/STEP;i++){
   let off=aim()-car.yaw;off=atan2(sin(off),cos(off))
   car.step(gas,max(-1,min(1,off*3)));if(field.bump(car)){hits++;if(touch?.(car))break}
   best=min(best,hypot(car.p.x-to[0],car.p.z-to[1]));if(best<.4)break
 }
 return {best,hits,car}
}
const drawn=id=>{const g=toyShape(id);return {p:g.attributes.position.array,box:(g.computeBoundingBox(),g.boundingBox)}}

test('every disc stays inside the toy that is drawn, and fills it',()=>{
 for(const id in solidShapes){
   const {p,box}=drawn(id)
   for(const [x,z,r,y0,y1] of solidShapes[id]){
     assert.ok(x-r>box.min.x-.08&&x+r<box.max.x+.08&&z-r>box.min.z-.08&&z+r<box.max.z+.08&&y0>box.min.y-.03&&y1<box.max.y+.1,id)
   }
   // Hardly a corner of the mesh sticks out of the discs by more than a little.
   const list=solidShapes[id],size=max(box.max.x-box.min.x,box.max.z-box.min.z);let far=0,n=0
   for(let i=0;i<p.length;i+=9){n++;if(!list.some(([x,z,r,y0,y1])=>p[i+1]>y0-.12&&p[i+1]<y1+.12&&hypot(p[i]-x,p[i+2]-z)<r+size*.06))far++}
   assert.ok(far/n<.08,id+' sticks out: '+(far/n).toFixed(3))
 }
})
test('the castle is as high as it is drawn, wherever it reaches the floor',()=>{
 const {p}=drawn('castle');let wrong=0,n=0
 for(let i=0;i<p.length;i+=3)if(p[i+1]<.4&&p[i+1]>.1){
   n++;let near=false;for(const [a,b] of [[0,0],[.12,0],[-.12,0],[0,.12],[0,-.12]])near||=castleHeight(p[i]+a,p[i+2]+b)>.4
   // The open doors are thin and stand against the towers.
   if(!near&&!(p[i+2]>2.55&&abs(p[i])<1.2))wrong++
 }
 assert.ok(n>300&&wrong/n<.03,wrong+' of '+n)
})
test('every vehicle touches the feet of the dinosaurs',()=>{
 for(const [id,u,w] of [['trex',-.34,.78],['trex',.44,-.78],['triceratops',-.42,.42],['triceratops',.54,.42]])for(const model of trucks){
   const b=outline(model),[,x0,z0,turn,k]=giant(id),discs=placed(id,x0,0,z0,turn,k);let gap=1e9
   const measure=car=>{
     const c=cos(car.yaw),s=sin(car.yaw),near=discs.filter(o=>o.y1>.2&&o.y0<(id==='trex'?.8:car.p.y+b.high))
     gap=min(gap,...near.map(o=>{const a=(o.x-car.p.x)*c-(o.z-car.p.z)*s,q=(o.x-car.p.x)*s+(o.z-car.p.z)*c;return hypot(a-max(-b.w,min(b.w,a)),q-max(-b.front,min(b.rear,q)))-o.r}));return gap<.1
   }
   const {hits}=drive(model,spot(id,u+(id==='trex'?-3.2:0),w+(id==='trex'?0:3.4)),spot(id,u,w),{seconds:9,touch:measure})
   // A tall truck meets the belly of the triceratops first.
   assert.ok(hits&&gap<.25,`${model.id} stops ${gap.toFixed(2)} from the foot of the ${id}`)
 }
})
test('every vehicle touches the bowling pins, their ball and the wheels of the digger',()=>{
 // [toy, a disc near this place, where the vehicle comes from].
 for(const [id,u,w,du,dw] of [['bowling',.8,1.1,0,5],['bowling',-2.9,2.2,-4,2],['excavator',-1,.85,-3.4,0],['trainset',-1.2,.5,-3.6,0]])for(const model of trucks){
   const b=outline(model),[,x0,z0,turn,k]=giant(id),low=placed(id,x0,0,z0,turn,k).filter(o=>o.y0<1.2&&o.y1>.3)
   let gap=1e9
   const measure=car=>{
     const c=cos(car.yaw),s=sin(car.yaw)
     gap=min(gap,...low.map(o=>{const a=(o.x-car.p.x)*c-(o.z-car.p.z)*s,q=(o.x-car.p.x)*s+(o.z-car.p.z)*c;return hypot(a-max(-b.w,min(b.w,a)),q-max(-b.front,min(b.rear,q)))-o.r}));return gap<.1
   }
   drive(model,spot(id,u+du,w+dw),spot(id,u,w),{seconds:9,touch:measure})
   assert.ok(gap<.25,`${model.id} stops ${gap.toFixed(2)} from the ${id}`)
 }
})
test('there is room under the belly of the T-rex, and a way through the castle',()=>{
 const small=trucks.filter(m=>outline(m).w<1.05);assert.ok(small.length>5)
 for(const model of trucks){
   const from=spot('castle',0,6),to=spot('castle',0,-3.4),{best}=drive(model,from,to,{gas:.3,seconds:16})
   assert.ok(best<2.2,model.id+' stops in the castle, '+best.toFixed(1)+' short')
 }
 assert.ok(castlePlan.way.half*giant('castle')[4]>1.5)
 let through=0
 for(const model of small){const {best}=drive(model,spot('trex',-3.4,-.1),spot('trex',3.2,.1),{gas:.3,seconds:14});if(best<1.2)through++}
 assert.ok(through>=small.length*.6,through+' of '+small.length+' pass between the legs')
})
test('nothing stops a vehicle where nothing is drawn',()=>{
 for(const [id,u,w] of [['trex',-2.6,-.9],['trex',2.6,.8],['trex',-1.9,0],['triceratops',0,1.6],['triceratops',1.9,-.9],['castle',0,0],['castle',2.4,.6]]){
   const [x,z]=spot(id,u,w);assert.equal(playHeight(x,z,.5),0,id+' '+u+' '+w)
   for(const o of field.near(x,z)??[])assert.ok(hypot(o.x-x,o.z-z)>o.r||o.y0>1.2||o.y1<.1,id+' '+u+' '+w)
 }
})
test('loose toys roll in the size they are drawn in',()=>{
 for(const id in solidShapes)if(things[id]){
   const {box}=drawn(id),lo=[9,9,9],hi=[-9,-9,-9]
   for(const [type,s,at] of things[id][2]){const h=type==='box'?s:[s[1],s[0],s[1]];for(let k=0;k<3;k++){lo[k]=min(lo[k],at[k]-h[k]);hi[k]=max(hi[k],at[k]+h[k])}}
   const slack=id==='trex'||id==='triceratops'?.95:.13
   for(const [k,axis] of ['x','y','z'].entries())assert.ok(lo[k]>=box.min[axis]-.03&&hi[k]<=box.max[axis]+.03&&lo[k]-box.min[axis]<slack&&box.max[axis]-hi[k]<slack,id+' '+axis)
 }
})
