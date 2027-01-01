// How far a vehicle's body reaches, without its antenna. The small games and the podium ask it.
import * as T from './node_modules/three/build/three.module.js'
const sizes=new WeakMap(),v=new T.Vector3(),m=new T.Matrix4(),{max,min,floor}=Math
export function extent(rig){
 if(sizes.has(rig))return sizes.get(rig)
 const b=new T.Box3(),inverse=new T.Matrix4()
 rig.p.updateMatrixWorld(true);inverse.copy(rig.p.matrixWorld).invert()
 const thin=o=>{for(let p=o;p&&p!==rig.p;p=p.parent)if(p===rig.whip||p.userData.item)return true;return false}
 rig.p.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!o.visible||thin(o))return
   const at=o.geometry.attributes.position,step=max(1,floor(at.count/150))
   m.multiplyMatrices(inverse,o.matrixWorld)
   for(let i=0;i<at.count;i+=step)b.expandByPoint(v.fromBufferAttribute(at,i).applyMatrix4(m))
 })
 const s={long:max(-b.min.z,b.max.z),front:b.min.z,back:b.max.z,wide:max(-b.min.x,b.max.x),low:b.min.y,high:min(b.max.y,b.min.y+2)}
 sizes.set(rig,s);return s
}
