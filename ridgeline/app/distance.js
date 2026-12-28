// Scenery with less detail far away. A shape lists coarser versions of itself in
// geometry.userData.coarser, finest first, and quality.js says from how far each
// is used. Tested by tests/distance.test.mjs.
import * as T from './node_modules/three/build/three.module.js'
const near=new T.Vector3()
function survey(scene){
 const list=[]
 scene.traverse(mesh=>{
   const steps=mesh.isMesh&&mesh.geometry.userData.coarser
   if(!steps)return
   mesh.updateWorldMatrix(true,false)
   const ball=mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld)
   list.push({mesh,shapes:[mesh.geometry,...steps],ball,step:0})
 })
 return list
}
// `ground`: the distances from the nearest edge at which each version starts.
export function simplifyFar(scene,eye,ground){
 const list=scene.userData.far??=survey(scene)
 for(const item of list){
   const away=near.copy(item.ball.center).distanceTo(eye)-item.ball.radius
   // A little slack, so that a tile at the limit does not go back and forth.
   let step=0
   while(step<item.shapes.length-1&&away>ground[step]*(item.step>step?.94:1))step++
   if(step!==item.step){item.step=step;item.mesh.geometry=item.shapes[step]}
 }
}
// One of each coarser version, for the loading screen to send to the graphics card.
export const farSamples=(scene,ground)=>(scene.userData.far??=survey(scene)).flatMap(({mesh,shapes})=>shapes.filter((g,i)=>g!==mesh.geometry&&(!i||ground[i-1]<1e3)).map(g=>{
 const m=new T.Mesh(g,mesh.material);m.matrixAutoUpdate=false;m.matrix.copy(mesh.matrixWorld);m.receiveShadow=mesh.receiveShadow;return m}))
