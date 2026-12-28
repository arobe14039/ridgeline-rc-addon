import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {thin,createCrowd} from '../ridgeline/app/crowd.js'
import {divide,splitLarge} from '../ridgeline/app/cull.js'
import {levels} from '../ridgeline/app/quality.js'
const triangles=g=>(g.index?.count??g.attributes.position.count)/3
test('a thinned part keeps its outline and shares its vertices',()=>{
 const g=new T.SphereGeometry(.4,96,64),lean=thin(g,.04,false)
 assert.ok(triangles(lean)<triangles(g)*.4,triangles(lean)+' of '+triangles(g))
 assert.ok(lean.attributes.position===g.attributes.position)
 const box=new T.Box3(),v=new T.Vector3()
 for(const i of lean.index.array)box.expandByPoint(v.fromBufferAttribute(g.attributes.position,i))
 assert.ok(box.getSize(v).toArray().every(n=>n>.76&&n<=.81),v.toArray().join())
 const small=new T.BoxGeometry(.01,.01,.01)
 assert.ok(thin(small,.04)===small,'a part smaller than the grid does not vanish')
 assert.ok(triangles(thin(new T.IcosahedronGeometry(.4,24),.04,false))<9000,'without an index')
})
test('vehicles are whole close up and get lighter with distance',()=>{
 const p=new T.Group(),body=new T.Mesh(new T.SphereGeometry(1,96,64),new T.MeshStandardMaterial()),bolt=new T.Mesh(new T.SphereGeometry(.02,6,4),body.material)
 body.castShadow=bolt.castShadow=true;p.add(body,bolt)
 const crowd=createCrowd(),eye=new T.Vector3(),whole=body.geometry,rig={p}
 const at=(d,frames=4)=>{p.position.set(d,0,0);for(let i=0;i<frames;i++)crowd.update([rig],eye,levels.medium.crowd);return triangles(body.geometry)}
 at(3);assert.ok(body.geometry===whole,'whole');assert.ok(bolt.layers.mask&&body.castShadow)
 const middle=at(14),far=at(40)
 assert.ok(middle<triangles(whole)&&far<middle,[triangles(whole),middle,far].join())
 assert.ok(!bolt.layers.mask&&body.layers.mask&&body.castShadow)
 // Someone fits another body while the car is far away.
 const other=body.geometry=new T.BoxGeometry(1,1,1,20,20,20)
 at(40,60);at(3)
 assert.ok(body.geometry===other,'new body');assert.ok(bolt.layers.mask&&body.castShadow)
})
test('the own vehicle stays whole, and only large parts of it cast shadows',()=>{
 const p=new T.Group(),body=new T.Mesh(new T.SphereGeometry(1,96,64),new T.MeshStandardMaterial()),bolt=new T.Mesh(new T.SphereGeometry(.02,6,4),body.material)
 body.castShadow=bolt.castShadow=true;p.add(body,bolt);p.position.x=99
 const whole=body.geometry,crowd=createCrowd()
 crowd.update([],new T.Vector3(),levels.medium.crowd,{p})
 assert.ok(body.geometry===whole&&bolt.layers.mask&&body.castShadow&&!bolt.castShadow)
})
test('cutting up a mesh keeps every triangle once, in view of its bounds',()=>{
 for(const g of [new T.PlaneGeometry(100,80,60,50).rotateX(-Math.PI/2),new T.PlaneGeometry(100,80,60,50).rotateX(-Math.PI/2).toNonIndexed()]){
   const pieces=divide(g,24),v=new T.Vector3()
   assert.ok(pieces.length>8)
   assert.equal(pieces.reduce((n,p)=>n+triangles(p),0),triangles(g))
   for(const p of pieces){
     assert.ok(p.attributes.position===g.attributes.position)
     for(const i of p.index.array)assert.ok(p.boundingSphere.containsPoint(v.fromBufferAttribute(g.attributes.position,i)))
   }
 }
})
test('pieces follow the graphics level of the scene',()=>{
 const scene=new T.Scene(),own=new T.MeshStandardMaterial(),simple=new T.MeshLambertMaterial()
 const floor=new T.Mesh(new T.PlaneGeometry(100,100,80,80).rotateX(-Math.PI/2),own),ball=new T.Mesh(new T.SphereGeometry(1),own)
 floor.receiveShadow=true;scene.add(floor,ball)
 scene.userData.scenery=[[floor,own],[ball,own]];floor.material=simple
 splitLarge(scene)
 assert.ok(scene.children.length>10)
 assert.equal(scene.userData.scenery.length,scene.children.length)
 for(const o of scene.children)if(o!==ball)assert.ok(o.material===simple&&o.receiveShadow)
})
test('pieces with few triangles stay together',()=>{
 const g=new T.PlaneGeometry(200,200,60,60).rotateX(-Math.PI/2),fine=divide(g,20),few=divide(g,20,1000)
 assert.ok(few.length<fine.length/2&&few.length>3,few.length+' of '+fine.length)
 assert.equal(few.reduce((n,p)=>n+triangles(p),0),triangles(g))
 assert.ok(few.every(p=>triangles(p)<=1000))
 // Where there are many, the squares stay small.
 assert.equal(divide(new T.PlaneGeometry(100,100,200,200).rotateX(-Math.PI/2),25,3000).length,16)
})
