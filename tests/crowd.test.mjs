import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {thin,createCrowd} from '../ridgeline/app/crowd.js'
import {divide,splitLarge,trimShadow} from '../ridgeline/app/cull.js'
import {coat} from '../ridgeline/app/muck.js'
import {levels,share,applyScene} from '../ridgeline/app/quality.js'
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
 const drawn=o=>!!o.layers.mask||p.children.some(b=>b.userData.bundle&&b.visible)
 at(3);assert.ok(body.geometry===whole,'whole');assert.ok(drawn(bolt)&&body.castShadow)
 const middle=at(14),far=at(40)
 assert.ok(middle<triangles(whole)&&far<middle,[triangles(whole),middle,far].join())
 assert.ok(!bolt.layers.mask&&body.castShadow)
 // Someone fits another body while the car is far away.
 const other=body.geometry=new T.BoxGeometry(1,1,1,20,20,20)
 at(40,60);at(3)
 assert.ok(body.geometry===other,'new body');assert.ok(drawn(bolt)&&body.castShadow)
})
test('further away the plain parts of a vehicle are drawn as one, and look the same',()=>{
 const p=new T.Group(),wheel=new T.Group(),paint=(c,o={})=>new T.MeshStandardMaterial({color:c,...o}),add=(to,m,x=0)=>{const o=new T.Mesh(new T.BoxGeometry(),m);o.position.x=x;o.castShadow=true;to.add(o);return o}
 const red=paint(0xff0000,{roughness:.2,metalness:.7}),blue=paint(0x0000ff),lamp=paint(0x222222)
 const parts=[add(p,red),add(p,blue,1),add(p,lamp,2),add(p,red,3),add(wheel,blue),add(wheel,red,1)],decal=add(p,paint(0xffffff,{map:new T.Texture()}),4),lid=parts[3]
 wheel.position.z=2;p.add(wheel);p.position.x=14
 const crowd=createCrowd(),rig={p},eye=new T.Vector3(),frames=(n=1,level='medium')=>{for(let i=0;i<n;i++){p.updateMatrixWorld(true);crowd.update([rig],eye,levels[level].crowd)}}
 const bundles=()=>{const l=[];p.traverse(o=>{if(o.userData.bundle&&o.visible)l.push(o)});return l},alone=()=>parts.filter(o=>o.layers.mask).length
 frames(3)
 assert.deepEqual(bundles().map(b=>b.parent).sort((a,b)=>a.id-b.id),[p,wheel]);assert.equal(alone(),0);assert.ok(decal.layers.mask)
 const b=bundles().find(o=>o.parent===p).geometry.attributes
 assert.equal(b.position.count,24*4);assert.deepEqual([...b.color.array.slice(0,3)],[65535,0,0]);assert.deepEqual([b.color.array[3]>>8,b.color.array[3]&255].map(n=>+(n/255).toFixed(1)),[.2,.7])
 // A turning wheel takes its own along.
 wheel.rotation.z=1;frames();assert.equal(alone(),0)
 // What moves on its own, or lights up, is drawn by itself from then on.
 lid.rotation.x=.5;frames(3);assert.deepEqual(parts.map(o=>!!o.layers.mask),[0,0,0,1,0,0].map(Boolean))
 lamp.emissive.set(0xff0000);frames(3);lamp.emissive.set(0);frames(3)
 assert.deepEqual(parts.map(o=>!!o.layers.mask),[0,0,1,1,0,0].map(Boolean))
 // New paint shows.
 blue.color.set(0x00ff00);frames(3)
 assert.ok(bundles().some(o=>{const c=o.geometry.attributes.color.array;for(let i=0;i<c.length;i+=4)if(c[i+1]===65535)return true}))
 // Close up every part is drawn by itself again.
 p.position.x=3;frames(2);assert.equal(bundles().length,0);assert.equal(alone(),6)
 // Further off and back, all from the same corners and with nothing to prepare.
 const corners=new Set()
 for(const x of [14,40,14]){p.position.x=x;frames();assert.ok(!crowd.busy&&bundles().length);for(const b of bundles())corners.add(b.geometry.attributes.position)}
 assert.equal(corners.size,2)
})
test('repeated parts, mirrored parts and stickers',()=>{
 const p=new T.Group(),m=new T.MeshStandardMaterial(),bolts=new T.InstancedMesh(new T.BoxGeometry(),m,3),other=new T.Mesh(new T.BoxGeometry(),m),sticker=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial({map:new T.Texture(),transparent:true}))
 for(let i=0;i<3;i++)bolts.setMatrixAt(i,new T.Matrix4().makeTranslation(i*2,0,0))
 other.scale.x=-1;other.position.x=9;other.castShadow=bolts.castShadow=sticker.castShadow=true;p.add(bolts,other,sticker)
 const crowd=createCrowd(),rig={p},frames=n=>{for(let i=0;i<n;i++)crowd.update([rig],new T.Vector3(25,0,0),levels.high.crowd)}
 frames(4)
 const joined=()=>p.children.filter(o=>o.userData.bundle&&o.visible),[g]=joined().map(o=>o.geometry)
 assert.equal(joined().length,1);assert.equal(triangles(g),48);assert.ok(!bolts.layers.mask&&sticker.layers.mask&&!sticker.castShadow)
 // Every triangle still faces out.
 const at=i=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i))
 for(let i=0;i<g.index.count;i+=3){
   const a=at(i),face=at(i+1).sub(a).cross(at(i+2).sub(a)),n=new T.Vector3().fromBufferAttribute(g.attributes.normal,g.index.getX(i))
   assert.ok(face.dot(n)>0,'triangle '+i/3)
 }
 // A bolt comes off.
 bolts.count=2;frames(4)
 assert.equal(triangles(joined()[0].geometry),36)
})
test('parts that keep changing do not make the rest start over',()=>{
 const p=new T.Group(),m=new T.MeshStandardMaterial(),chain=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),2),lamp=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial()),body=new T.Mesh(new T.BoxGeometry(),m)
 p.add(body,chain,lamp)
 const crowd=createCrowd(),rig={p},seen=new Set()
 for(let i=0;i<60;i++){
   chain.setMatrixAt(0,new T.Matrix4().makeTranslation(i,0,0));chain.instanceMatrix.needsUpdate=true;lamp.material.color.setScalar(i/60)
   crowd.update([rig],new T.Vector3(25,0,0),levels.high.crowd)
   for(const o of p.children)if(o.userData.bundle)seen.add(o.uuid)
 }
 assert.ok(!body.layers.mask,'the body is joined');assert.ok(chain.layers.mask&&lamp.layers.mask,'what changes is not')
 assert.ok(seen.size<12,seen.size+' times joined')
})
test('what far vehicles need is prepared while they are near, behind the loading screen',()=>{
 const p=new T.Group();for(let i=0;i<4;i++){const o=new T.Mesh(new T.SphereGeometry(.5,60,40),new T.MeshStandardMaterial());o.position.x=i;p.add(o)}
 const crowd=createCrowd(),rig={p};let n=0
 do crowd.update([rig],new T.Vector3(),levels.high.crowd,null,120);while(crowd.busy&&++n<20)
 assert.ok(n<20,'comes to an end');assert.equal(p.children.filter(o=>o.visible&&o.userData.bundle).length,0,'whole while near')
 for(const x of [25,70]){p.position.x=x;crowd.update([rig],new T.Vector3(),levels.high.crowd,null,0);assert.equal(p.children.filter(o=>o.layers.mask&&o.visible).length,1,'at once at '+x)}
})
test('mud on the vehicle stays on when its parts are joined',()=>{
 const p=new T.Group(),m=new T.MeshStandardMaterial(),a=new T.Mesh(new T.BoxGeometry(),m);p.add(a)
 const crowd=createCrowd(),rig={p},frames=n=>{for(let i=0;i<n;i++)crowd.update([rig],new T.Vector3(25,0,0),levels.high.crowd)},key=()=>p.children.find(o=>o.userData.bundle&&o.visible)?.material.customProgramCacheKey()
 frames(4);assert.equal(key(),'bundle')
 coat({p});frames(4);assert.equal(key(),'bundlemuck');assert.ok(!a.layers.mask)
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
test('with three or four players even the own vehicle is joined, whole, and comes apart again',()=>{
 const p=new T.Group(),m=new T.MeshStandardMaterial(),body=new T.Mesh(new T.SphereGeometry(1,60,40),m),bolt=new T.Mesh(new T.SphereGeometry(.02,6,4),new T.MeshStandardMaterial({color:0xff0000}))
 body.castShadow=bolt.castShadow=true;p.add(body,bolt)
 const rig={p},crowd=createCrowd(),eye=new T.Vector3(),quad=share(levels.high,4).crowd,joined=()=>p.children.filter(o=>o.userData.bundle&&o.visible)
 let n=0
 do crowd.update([],eye,quad,rig);while(crowd.busy&&++n<200)
 assert.equal(joined().length,1);assert.ok(!body.layers.mask&&!bolt.layers.mask&&joined()[0].castShadow)
 assert.equal(triangles(joined()[0].geometry),triangles(body.geometry)+triangles(bolt.geometry),'nothing thinned or left out')
 crowd.update([],eye,levels.high.crowd,rig)
 assert.equal(p.children.length,2);assert.ok(body.layers.mask&&bolt.layers.mask)
 // Another car: whole and joined close by, thinner further off.
 const at=d=>{let i=0;p.position.x=d;do crowd.update([rig],eye,quad,null,50);while(crowd.busy&&++i<200);return joined().reduce((n,o)=>n+triangles(o.geometry),0)}
 const close=at(3),middle=at(12),far=at(40)
 assert.equal(close,triangles(new T.SphereGeometry(1,60,40))+triangles(bolt.geometry));assert.ok(middle<close&&far<middle)
})
test('fewer players get the level as it is',()=>{
 for(const q of Object.values(levels)){
   assert.equal(share(q,1),q);assert.equal(share(q,2),q);assert.equal(share(q,3),share(q,4))
   for(const key of ['post','simple','shadow','texture','name','relief'])assert.equal(share(q,4)[key],q[key],key+' would need new shaders or pictures')
 }
})
test('a shadow is only left out when no part of it can be in view',()=>{
 const scene=new T.Scene(),sun=new T.DirectionalLight(),lens=new T.PerspectiveCamera(55,1.8,.05,300),{shadow}=sun
 sun.castShadow=true;Object.assign(shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:.5,far:90});shadow.camera.updateProjectionMatrix()
 sun.position.set(-19,22,-20);scene.add(sun,sun.target);scene.updateMatrixWorld();trimShadow(sun)
 lens.position.set(0,2,6);lens.lookAt(0,0,0);lens.updateMatrixWorld()
 shadow.updateMatrices(sun,lens)
 const lit=shadow.getFrustum(),dir=new T.Vector3(19,-22,20).normalize(),view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)),spot=new T.Vector3(),ball=new T.Sphere(undefined,.5)
 let out=0,all=0
 for(let x=-28;x<=28;x+=4)for(let z=-28;z<=28;z+=4)for(const y of [0,3]){
   ball.center.set(x,y,z)
   if(!shadow._frustum.intersectsSphere(ball))continue
   all++
   if(lit.intersectsSphere(ball))continue
   out++
   for(let d=0;d<90;d+=.25)assert.ok(!view.containsPoint(spot.copy(ball.center).addScaledVector(dir,d)))
 }
 assert.ok(out>all*.2,out+' of '+all)
})
test('a repeated mesh gets a twin of a shared material that follows it',()=>{
 const scene=new T.Scene(),m=new T.MeshStandardMaterial(),one=new T.Mesh(new T.BoxGeometry(),m),many=new T.InstancedMesh(one.geometry,m,2)
 m.onBeforeCompile=()=>{};scene.add(one,many);applyScene(scene,levels.high)
 assert.ok(one.material===m&&many.material!==m&&many.material.id!==m.id&&many.material.isMeshStandardMaterial)
 m.color.set(0xff0000);m.roughness=.3;m.needsUpdate=true
 assert.deepEqual([many.material.color.r,many.material.roughness,many.material.version,many.material.onBeforeCompile===m.onBeforeCompile],[1,.3,1,true])
 let gone=0;many.material.addEventListener('dispose',()=>gone++);m.dispose();assert.equal(gone,1)
 applyScene(scene,levels.low);assert.ok(many.material.isMeshLambertMaterial&&many.material.onBeforeCompile===m.onBeforeCompile)
 applyScene(scene,levels.high);assert.ok(one.material===m&&many.material!==m)
})
