// Checkpoint flags for the offroad trials. Free roam shows only each start gate. A run
// shows them all, with a floating pointer over the next one.
import * as T from './node_modules/three/build/three.module.js'
import {posts} from './trials.js'
import {bend} from './debris.js'
const paint=(color,glow=0)=>new T.MeshStandardMaterial({color,roughness:.5,emissive:color,emissiveIntensity:glow,side:T.DoubleSide})
export function createGates(){
 const stem=new T.CylinderGeometry(.055,.075,1.5,10).translate(0,.75,0),ball=new T.SphereGeometry(.15,14,10).translate(0,1.55,0)
 // A pennant that flies away from the lane, with a wave in it.
 const pennant=new T.PlaneGeometry(.78,.42,8,1).translate(.42,1.27,0),cloth=pennant.attributes.position
 for(let i=0;i<cloth.count;i++){const x=cloth.getX(i),k=(x-.03)/.78;cloth.setXYZ(i,x,1.27+(cloth.getY(i)-1.27)*(1-k*.85),.06*Math.sin(k*5.5)*k)}
 pennant.computeVertexNormals()
 const foot=new T.CylinderGeometry(.24,.28,.07,16)
 const waiting=paint(0xff6a24,.12),target=paint(0x5cf08a,.75),passed=paint(0x5f8f8c),dark=paint(0x9a6a3c)
 const pointer=new T.Mesh(new T.ConeGeometry(.26,.55,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:0x5cf08a,transparent:true,opacity:.85,depthTest:false}))
 pointer.renderOrder=5
 const sets=new Map()
 let clock=0
 function build(event,ground){
   const group=new T.Group()
   const gates=event.gates.map(gate=>posts(gate).map(([x,z],side)=>{
     const post=new T.Group(),lean=new T.Group()
     post.position.set(x,gate.y??ground(x,z),z)
       const flag=[new T.Mesh(stem,waiting),new T.Mesh(ball,waiting),new T.Mesh(pennant,waiting)]
     flag[2].rotation.y=Math.atan2(-(z-gate.z),x-gate.x)
     for(const mesh of flag)mesh.castShadow=true
     lean.add(...flag);post.add(lean,new T.Mesh(foot,dark));group.add(post)
     return {post,lean,flag,x,y:post.position.y,z,h:1.7,r:.09,dx:-gate.dz*(side?1:-1),dz:gate.dx*(side?1:-1)}
   }))
   return {group,gates}
 }
 function paintPost(post,material){for(const mesh of post.flag)mesh.material=material}
 return {
   samples:()=>[new T.Mesh(pointer.geometry,pointer.material)],
   // Draw the start gates of every trial on a course.
   roam(events,scene,ground){
     for(const {group} of sets.values())group.removeFromParent()
     sets.clear();pointer.removeFromParent()
     for(const event of events){
       const set=build(event,ground)
       sets.set(event.id,set);scene.add(set.group)
     }
     this.rest()
   },
   rest(){
     pointer.visible=false
     for(const {gates} of sets.values())gates.forEach((pair,i)=>{
       for(const p of pair){p.post.visible=i===0;paintPost(p,waiting)}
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
     clock+=dt
     const next=lap.running?lap.next:lap.done?Infinity:0
     // A checkpoint jumps for joy as it is passed.
     if(next!==set.next){if(next>0&&set.next!==undefined)set.pop=.45;set.next=next}
     set.pop=Math.max(0,(set.pop??0)-dt)
     const last=next===Infinity?set.gates.length-1:next-1
     set.gates.forEach((pair,i)=>pair.forEach(p=>{
       p.lean.scale.setScalar(i===last?1+.55*Math.sin(set.pop/.45*Math.PI):1)
       p.post.visible=true
       paintPost(p,i===next?target:i<next?passed:waiting)
     }))
     const pair=set.gates[next]
     pointer.visible=!!pair
     if(!pair)return
     if(pointer.parent!==set.group)set.group.add(pointer)
     const [a,b]=pair.map(p=>p.post.position)
     pointer.position.addVectors(a,b).multiplyScalar(.5)
     pointer.position.y=Math.max(a.y,b.y)+2+.12*Math.sin(clock*4)
     pointer.rotation.y=clock*1.5
   }
 }
}
