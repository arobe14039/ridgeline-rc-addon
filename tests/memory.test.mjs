import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
import {free} from '../ridgeline/app/memory.js'
const picture=gone=>{const t=new T.Texture();t.addEventListener('dispose',()=>gone.push(t));return t}
// The renderer keeps the uniforms of each compiled material.
const compiled=new Map(),gl={properties:{get:m=>({uniforms:compiled.get(m)})}}
function course(map,own,pano){
 const scene=new T.Scene(),m=new T.MeshStandardMaterial({map})
 compiled.set(m,{photo:{value:own},scale:{value:2}})
 scene.add(new T.Mesh(new T.BufferGeometry(),m));scene.userData.lit={pano};return scene
}
test('a course that is left gives back every picture, also those only its shaders know',()=>{
 const gone=[],[map,own,pano,sky]=[0,0,0,0].map(()=>picture(gone)),scene=course(map,own,pano);scene.background=sky
 free([scene],[],gl)
 assert.deepEqual(new Set(gone),new Set([map,own,pano,sky]))
})
test('what another course still uses stays',()=>{
 const gone=[],[a,b,shared]=[0,0,0].map(()=>picture(gone))
 free([course(a,shared,shared)],[course(b,shared,null)],gl)
 assert.deepEqual(gone,[a])
})
test('a shape for near by that was let go already does not stop the rest',()=>{
 const gone=[],map=picture(gone),scene=course(map,null,null);scene.userData.far=[{shapes:[null,new T.BufferGeometry()]}]
 free([scene],[],gl)
 assert.deepEqual(gone,[map])
})
