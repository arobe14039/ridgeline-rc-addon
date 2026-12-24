import {deckAt,TOL,desk,posts,floorAt,offRoom} from './playroom.js'

export function blocked(x,y,z){
 if(offRoom(x,z,.35)||floorAt(x,z)>y-.22)return true
 if(Math.abs(x-desk.x)<desk.w/2+.25&&Math.abs(z-desk.z)<desk.d/2+.25&&y>desk.h-1.3&&y<desk.h+.3)return true
 for(const [u,v,r,h] of posts)if(y<h+.25&&(u-x)**2+(v-z)**2<(r+.24)**2)return true
 return deckAt(x,z,y+.46-TOL,.4)>y-.25
}

// Sweep from the roof so a bridge above the entire boom stays overhead.
export function clearDistance(pivot,lens){
 const length=pivot.distanceTo(lens),steps=Math.ceil(length/.17)
 for(let i=1;i<=steps;i++){
   const f=i/steps
   if(blocked(pivot.x+(lens.x-pivot.x)*f,pivot.y+(lens.y-pivot.y)*f,pivot.z+(lens.z-pivot.z)*f))
     return Math.max(.18,(i-1)*length/steps)
 }
 return length
}
