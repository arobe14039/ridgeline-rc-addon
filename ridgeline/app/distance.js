// Scenery with less detail far away. A shape lists coarser versions of itself in
// geometry.userData.coarser, finest first, and quality.js says from how far each
// is used. Tested by tests/distance.test.mjs.
import * as T from './node_modules/three/build/three.module.js'
const near=new T.Vector3()
// The room of the Kitchen (roompack.js) has a list of its own in mesh.userData.steps: {shapes, from}. Its finest shape is
// null until it has been downloaded, and `from` are the distances on High.
function survey(scene){
 const list=[]
 scene.traverse(mesh=>{
   const own=mesh.isMesh&&mesh.userData.steps,steps=mesh.isMesh&&mesh.geometry.userData.coarser
   if(!own&&!steps)return
   mesh.updateWorldMatrix(true,false)
   const ball=mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld)
   list.push(own?{mesh,...own,ball,box:mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld),step:own.shapes.indexOf(mesh.geometry)}:{mesh,shapes:[mesh.geometry,...steps],ball,step:0})
 })
 return list
}
const HIGH=55
// `ground`: the distances from the nearest edge at which each version starts.
export function simplifyFar(scene,eye,ground){
 const list=scene.userData.far??=survey(scene),k=Math.min(2,ground[0]/HIGH)
 for(const item of list){
   const away=item.box?item.box.distanceToPoint(eye):near.copy(item.ball.center).distanceTo(eye)-item.ball.radius
   // A little slack, so that a tile at the limit does not go back and forth.
   let step=0
   while(step<item.shapes.length-1&&away>(item.from?item.from[step]*k:ground[step])*(item.step>step?.94:1))step++
   // The next coarser one that is here. Nothing at all where the thing is too small to be seen from there.
   if(item.from)while(step<item.shapes.length&&item.shapes[step]===null)step++
   if(step!==item.step){item.step=step;const g=item.shapes[step];if(item.from)item.mesh.visible=!!g;if(g)item.mesh.geometry=g}
 }
}
// One of each coarser version, for the loading screen to send to the graphics card.
export const farSamples=(scene,ground)=>(scene.userData.far??=survey(scene)).flatMap(({mesh,shapes,from})=>shapes.filter((g,i)=>g&&g!==mesh.geometry&&(from||!i||ground[i-1]<1e3)).map(g=>{
 const m=new T.Mesh(g,mesh.material);m.matrixAutoUpdate=false;m.matrix.copy(mesh.matrixWorld);m.receiveShadow=mesh.receiveShadow;return m}))
