import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {tiles} from '../ridgeline/app/world.js'
import {simplifyFar} from '../ridgeline/app/distance.js'
const wide=120,terrain=new T.PlaneGeometry(36,36,wide,wide).rotateX(-Math.PI/2),P=terrain.attributes.position
for(let i=0;i<P.count;i++)P.setY(i,Math.sin(P.getX(i))*Math.cos(P.getZ(i)*.7))
const list=tiles(terrain,wide)
const flat=(i)=>[P.getX(i),P.getZ(i)]
test('every version of a tile covers it once, facing up, with the same rim',()=>{
 assert.equal(list.length,4)
 for(const g of list){
   const rim=shape=>{
     const edges=new Map(),a=shape.index.array
     let area=0
     for(let i=0;i<a.length;i+=3){
       const t=[a[i],a[i+1],a[i+2]],[p,q,r]=t.map(flat),size=((q[1]-p[1])*(r[0]-p[0])-(q[0]-p[0])*(r[1]-p[1]))/2
       assert.ok(size>1e-6,'faces up');area+=size
       t.forEach((u,k)=>{const v=t[(k+1)%3],key=u<v?u+','+v:v+','+u;edges.set(key,(edges.get(key)??0)+1)})
     }
     assert.ok(Math.abs(area-324)<.01,'area '+area)
     assert.ok([...edges.values()].every(n=>n<3))
     return [...edges].filter(([,n])=>n===1).map(([key])=>key).sort()
   }
   const full=rim(g)
   assert.equal(full.length,240)
   for(const c of g.userData.coarser)assert.deepEqual(rim(c),full)
   assert.ok(g.userData.coarser[0].index.count<g.index.count*.35&&g.userData.coarser[1].index.count<g.index.count*.14)
   for(const i of g.index.array)assert.ok(g.boundingSphere.distanceToPoint(new T.Vector3().fromBufferAttribute(P,i))<1e-4)
 }
})
test('far tiles are coarse and come back when near',()=>{
 const scene=new T.Scene();for(const g of list)scene.add(new T.Mesh(g,new T.MeshBasicMaterial()))
 const eye=new T.Vector3(-9,0,-9),count=()=>scene.children.reduce((n,m)=>n+m.geometry.index.count/3,0)
 simplifyFar(scene,eye,[1e9,1e9]);assert.equal(count(),28800)
 simplifyFar(scene,eye,[1,1e9]);const some=count();assert.ok(some<28800&&some>=7200)
 simplifyFar(scene,eye.set(500,0,0),[1,50]);assert.ok(count()<4000)
 simplifyFar(scene,eye.set(0,0,0),[1,50]);assert.equal(count(),28800)
})
