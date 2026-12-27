import {kitchenCovers} from './tabletop.js'
import {yardCovers,yardScreen} from './yard.js'
import {deckAt,TOL,desk,posts,floorAt,offRoom} from './playroom.js'

export function blocked(x,y,z){
 if(offRoom(x,z,.35)||floorAt(x,z,y,.22)>y-.22)return true
 if(Math.abs(x-desk.x)<desk.w/2+.25&&Math.abs(z-desk.z)<desk.d/2+.25&&y>desk.h-1.3&&y<desk.h+.3)return true
 for(const [u,v,r,h] of posts)if(y<h+.25&&(u-x)**2+(v-z)**2<(r+.24)**2)return true
 return deckAt(x,z,y+.46-TOL,.4)>y-.25
}

// Only what vehicles can pass under. The lens rises over everything else.
export const overhead={1:(x,y,z)=>kitchenCovers.inside(x,y,z,.16),4:(x,y,z)=>yardCovers.inside(x,y,z,.12)}

// Sweep from the roof so a bridge above the entire boom stays overhead.
// `loose` answers for objects that are not part of the course, such as blocks.
export function clearDistance(pivot,lens,loose,solid=blocked){
 const length=pivot.distanceTo(lens),steps=Math.ceil(length/.17)
 for(let i=1;i<=steps;i++){
   const f=i/steps
   const x=pivot.x+(lens.x-pivot.x)*f,y=pivot.y+(lens.y-pivot.y)*f,z=pivot.z+(lens.z-pivot.z)*f
   if(solid(x,y,z)||loose?.(x,y,z))
     return Math.max(.18,(i-1)*length/steps)
 }
 return length
}
// With a planter, a bin or a tree behind the vehicle the lens stays on this
// side of it and climbs, so it looks down on the vehicle from close by.
let room=1
export function lookOver(pivot,lens,dt,solid=yardScreen){
 const length=pivot.distanceTo(lens),near=clearDistance(pivot,lens,null,solid)/length
 room=near<room?near:room+(near-room)*(1-Math.exp(-dt*4))
 if(room>.999)return
 const clear=length*room
 lens.lerp(pivot,1-room)
 if(clear<4)lens.y+=Math.sqrt(16-clear*clear)*.8
}
