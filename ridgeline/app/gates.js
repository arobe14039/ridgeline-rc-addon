// Marker posts for crawl trials. Free roam shows only each start gate. A run
// shows them all, with a floating pointer over the next one.
import * as T from './node_modules/three/build/three.module.js'
import {posts} from './trials.js'
import {bend} from './debris.js'
const paint=(color,glow=0)=>new T.MeshStandardMaterial({color,roughness:.5,emissive:color,emissiveIntensity:glow})
export function createGates(){
 const stem=new T.CylinderGeometry(.055,.075,1.5,10).translate(0,.75,0),ball=new T.SphereGeometry(.15,14,10).translate(0,1.55,0)
 const foot=new T.CylinderGeometry(.24,.28,.07,16)
 const waiting=paint(0xff6a24,.12),target=paint(0x5cf08a,.75),passed=paint(0x7d8790),hit=paint(0xe2352b,.35),dark=paint(0x1b222b)
 const pointer=new T.Mesh(new T.ConeGeometry(.26,.55,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:0x5cf08a,transparent:true,opacity:.85,depthTest:false}))
 pointer.renderOrder=5
 const sets=new Map()
 let clock=0
 function build(event,ground){
   const group=new T.Group()
   const gates=event.gates.map(gate=>posts(gate).map(([x,z],side)=>{
     const post=new T.Group(),lean=new T.Group()
     post.position.set(x,ground(x,z),z)
       const flag=[new T.Mesh(stem,waiting),new T.Mesh(ball,waiting)]
     for(const mesh of flag)mesh.castShadow=true
     lean.add(...flag);post.add(lean,new T.Mesh(foot,dark));group.add(post)
     return {post,lean,flag,x,y:post.position.y,z,h:1.7,r:.09,down:false,dx:-gate.dz*(side?1:-1),dz:gate.dx*(side?1:-1)}
   }))
   return {group,gates}
 }
 function paintPost(post,material,down){
   for(const mesh of post.flag)mesh.material=material
   post.down=down
 }
 return {
   samples:()=>[new T.Mesh(pointer.geometry,pointer.material)],
   // Draw the start gates of every crawl on a course.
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
       for(const p of pair){p.post.visible=i===0;paintPost(p,waiting,false)}
     })
   },
   // Flexible stems: vehicles knock them over and they spring back up. A
   // marker touched during a run stays down.
   bend(movers,dt){
     for(const {gates} of sets.values())for(const pair of gates)for(const p of pair)
       if(p.post.visible)bend(p,movers,dt,p.down,p.lean.quaternion)
   },
   update(event,lap,dt){
     const set=sets.get(event.id)
     if(!set)return
     clock+=dt
     const next=lap.running?lap.next:lap.done?Infinity:0
     set.gates.forEach((pair,i)=>pair.forEach((p,side)=>{
       const down=lap.touched.has(i*2+side)
       p.post.visible=true
       paintPost(p,down?hit:i===next?target:i<next?passed:waiting,down)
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
