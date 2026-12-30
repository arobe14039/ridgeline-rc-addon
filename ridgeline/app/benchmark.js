import {cupPath} from './tabletop.js'
import {pilot,dropStart} from './playroom.js'

// The route follower advances at 180 Hz, independent of display refresh.
// `from`: how far round the lap it starts, 0 to 1.
export function driver(name,from=0){
 let index=Math.floor(cupPath.length*from)
 const point=cupPath[index]
 const start=name==='ridge'?{x:48,z:0,a:0}:name==='loop'?dropStart:
   name==='flight'?{x:0,z:32,a:0}:{x:point.x,z:point.z,a:Math.atan2(-point.dx,-point.dz)}
 function steer(rig,yaw,gain){
   return Math.max(-1,Math.min(1,gain*Math.sin(yaw-rig.yaw)))
 }
 function controls(rig,tick){
   if(name==='loop')return pilot(rig)
   if(name==='flight')return {gas:.68,steering:.16,lift:tick<360?1:0}
   const {x,z}=rig.p
   if(name==='ridge'){
     const target=z-3
     return {gas:1,steering:steer(rig,Math.atan2(x-48+6*Math.sin(target*.115),3),2.5)}
   }
   let p=cupPath[index]
   for(let i=0;i<12&&Math.hypot(p.x-x,p.z-z)<2.6;i++){
     index=(index+2)%cupPath.length
     p=cupPath[index]
   }
   return {gas:.56,steering:steer(rig,Math.atan2(x-p.x,z-p.z),2.2)}
 }
 return {start,controls}
}
