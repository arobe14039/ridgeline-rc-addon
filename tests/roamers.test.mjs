import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {hazards,hazardAt} from '../ridgeline/app/hazards.js'
const three=new URL('../ridgeline/app/node_modules/three/build/three.module.js',import.meta.url).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
const T=await import(three),{giantKinds}=await import('../ridgeline/app/grandprixgiants.js')
// raceitems.js turns each model along its way. A model that sets its own rotation in go()
// loses that turn: the rubber duck swam back upside down.
test('what crosses the Kitchen Grand Prix stays the right way up, both ways',()=>{
 const kinds=giantKinds({mat:(color,more)=>new T.MeshStandardMaterial({color,...more})}),up=new T.Vector3()
 for(const kind in kinds){
   const h=hazards[5].find(h=>h.kind===kind),o=kinds[kind](new T.Group()),turn=new T.Quaternion()
   assert(h,kind)
   for(let t=0;t<h.every*2;t+=.05){
     const at=hazardAt(h,t),way=Math.sign(at.speed||1)
     o.quaternion.copy(turn.setFromAxisAngle(up.set(0,1,0),Math.atan2(-at.dx,-at.dz)));o.go(t,at.side*way,at.pace,at)
     assert(up.set(0,1,0).applyQuaternion(o.quaternion).y>.99,`${kind} tips over at ${t.toFixed(2)} s`)
     assert(o.quaternion.angleTo(turn)<1e-6,`${kind} turns itself at ${t.toFixed(2)} s`)
   }
 }
})
