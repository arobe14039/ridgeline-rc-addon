// Checkpoint flags for the offroad trials. Free roam shows only each start gate. A run
// shows them all. checkpoints.js marks the next one.
import * as T from './node_modules/three/build/three.module.js'
import {posts} from './trials.js'
import {POLE,TALL} from './passing.js'
import {bend} from './debris.js'
const paint=(color,glow=0)=>new T.MeshStandardMaterial({color,roughness:.5,emissive:color,emissiveIntensity:glow,side:T.DoubleSide})
export const WAITING=paint(0xff6a24,.12),TARGET=paint(0x5cf08a,.75)
const passed=paint(0x5f8f8c),dark=paint(0x9a6a3c)
const stem=new T.CylinderGeometry(.055,.075,1.5,10).translate(0,.75,0),ball=new T.SphereGeometry(.15,14,10).translate(0,1.55,0)
// A pennant that flies away from the lane, with a wave in it.
const pennant=new T.PlaneGeometry(.78,.42,8,1).translate(.42,1.27,0),cloth=pennant.attributes.position
for(let i=0;i<cloth.count;i++){const x=cloth.getX(i),k=(x-.03)/.78;cloth.setXYZ(i,x,1.27+(cloth.getY(i)-1.27)*(1-k*.85),.06*Math.sin(k*5.5)*k)}
pennant.computeVertexNormals()
const foot=new T.CylinderGeometry(.24,.28,.07,16)
// The two flags of a gate. `ground` gives the height at a flag, side 0 is the
// left one, `size` 1 is a trial's.
export function flags(gate,ground,size=1){
 return posts(gate).map(([x,z],side)=>{
   const post=new T.Group(),lean=new T.Group()
   post.position.set(x,ground(x,z,side),z);post.scale.setScalar(size)
   const flag=[new T.Mesh(stem,WAITING),new T.Mesh(ball,WAITING),new T.Mesh(pennant,WAITING)]
   flag[2].rotation.y=Math.atan2(-(z-gate.z),x-gate.x)
   for(const mesh of flag)mesh.castShadow=true
   lean.add(...flag);post.add(lean,new T.Mesh(foot,dark))
   return {post,lean,flag,x,y:post.position.y,z,h:TALL*size+.12,r:POLE*size,dx:-gate.dz*(side?1:-1),dz:gate.dx*(side?1:-1)}
 })
}
export function paintPost(post,material){for(const mesh of post.flag)mesh.material=material}
export function createGates(){
 const sets=new Map()
 function build(event,ground){
   const group=new T.Group()
   const gates=event.gates.map(gate=>flags(gate,(x,z)=>gate.y??ground(x,z)))
   for(const p of gates.flat())group.add(p.post)
   return {group,gates}
 }
 return {
   // Draw the start gates of every trial on a course.
   roam(events,scene,ground){
     for(const {group} of sets.values())group.removeFromParent()
     sets.clear()
     for(const event of events){
       const set=build(event,ground)
       sets.set(event.id,set);scene.add(set.group)
     }
     this.rest()
   },
   rest(){
     for(const {gates} of sets.values())gates.forEach((pair,i)=>{
       for(const p of pair){p.post.visible=i===0;paintPost(p,WAITING)}
     })
   },
   // Flexible stems: vehicles knock them over and they spring back up.
   bend(movers,dt){
     for(const {gates} of sets.values())for(const pair of gates)for(const p of pair)
       if(p.post.visible)bend(p,movers,dt,false,p.lean.quaternion)
   },
   update(event,lap,dt){
     const set=sets.get(event.id)
     if(!set)return
     const next=lap.running?lap.next:lap.done?Infinity:0
     // A checkpoint jumps for joy as it is passed.
     if(next!==set.next){if(next>0&&set.next!==undefined)set.pop=.45;set.next=next}
     set.pop=Math.max(0,(set.pop??0)-dt)
     const last=next===Infinity?set.gates.length-1:next-1
     set.gates.forEach((pair,i)=>pair.forEach(p=>{
       p.lean.scale.setScalar(i===last?1+.55*Math.sin(set.pop/.45*Math.PI):1)
       p.post.visible=true
       paintPost(p,i===next?TARGET:i<next?passed:WAITING)
     }))
   }
 }
}
