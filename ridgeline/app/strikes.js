// When something on the road touches a car. The browser of the driver who is hit
// looks first, so that a hit shows the moment it is seen, and the room server uses the
// same rules for computer drivers and to check. No renderer, DOM or physics imports.
import {vehicles} from './models.js'
const {hypot,sin,cos,min,max,abs,ceil}=Math
// How far each thing reaches beyond the bodywork, a little less than it looks, so
// that a near miss stays a miss.
export const REACHES={peel:.75,marbles:1.35,cushion:.8,band:.75,mouse:.8,vacuum:1.1}
// What crosses the road by itself says how near the middle of a car may come.
export const wildReach=h=>max(.4,h.radius-.7)
// Half the length and width of a car, seen from above.
const bodies=vehicles.map(m=>({long:m.halfLength??1.6,wide:m.halfWidth??(max(m.track,m.rearTrack??m.track)+m.width)/2}))
export const bodyOf=index=>bodies[index]??bodies[0]
// The smallest gap between a car that went from `a` to `b` and a thing that went from
// `from` to `to` in the same time, both at any speed. 0 when they overlap.
export function gapOf(a,b,yaw,body,from,to=from){
 const x0=from.x-a.x,z0=from.z-a.z,dx=to.x-b.x-x0,dz=to.z-b.z-z0,n=min(24,ceil(hypot(dx,dz)/.25)),s=sin(yaw),c=cos(yaw)
 let least=Infinity
 for(let i=0;i<=n;i++){
   const t=n?i/n:1,x=x0+dx*t,z=z0+dz*t
   least=min(least,hypot(max(0,abs(x*s+z*c)-body.long),max(0,abs(x*c-z*s)-body.wide)))
 }
 return least
}
// How far apart they may be for the server when a browser says that it was hit: the
// news is as old as the connection is slow.
export const slack=(speed,other=0)=>5+.4*(speed+other)
