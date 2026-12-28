import {solidShapes} from './toysolids.js'
import {desertSolids} from './desertsolids.js'
// Toys that stand still are solid in the shape that is drawn. Data and maths
// only, shared with the server.
const {PI,sin,cos,abs,hypot,max}=Math

// Upright discs that fill a toy, {x,z,r,y0,y1}, for solidField and debris.
// tools/build-solids.mjs cuts them from the drawn model at its own size.
export const placed=(id,...place)=>shaped(solidShapes[id],...place)
// The same for a list of discs from another file.
export function shaped(discs,x,y,z,turn=0,k=1){
 const c=cos(turn)*k,s=sin(turn)*k
 return discs.map(([u,w,r,y0,y1])=>({x:x+u*c+w*s,z:z-u*s+w*c,r:r*k,y0:y+y0*k,y1:y+y1*k}))
}

// The same for what stands on Red Rock Pass, by the plan of wild.js. Something
// that leans has its discs moved along. `low`: wheels roll over it (lying.js).
export function desertPlaced({scan,x,y,z,s,a=0,rx=0,rz=0},low){
 const ca=cos(a),sa=sin(a),cx=cos(rx),sx=sin(rx),cz=cos(rz),sz=sin(rz)
 return (desertSolids[scan]??[]).map(([u,w,r,y0,y1])=>{
   const m=(y0+y1)/2,X=u*cz-m*sz,Y=u*sz+m*cz,Z=Y*sx+w*cx,up=Y*cx-w*sx,half=(y1-y0)/2
   return {x:x+(X*ca+Z*sa)*s,z:z+(Z*ca-X*sa)*s,r:r*s,y0:y+(up-half)*s,y1:y+(up+half)*s,...low&&{low:true}}
 })
}

// The castle of toycastle.js. Its gate looks toward +z, and the way leads through
// the gate, the yard and the keep. Everything that reaches the floor is part of
// the ground's height, so a roof can be landed on: walls [x, z, half width, half
// depth, height] and towers [x, z, radius, height, height of the roof].
const way={half:.84,high:1.6},pair=f=>[-1,1].flatMap(f)
export const castlePlan={way,
 walls:pair(s=>[[s*2.45,2.3,1.27,.17,1.5],[s*2.4,-2.3,1.32,.17,1.5],[s*3.72,0,.17,2.3,1.5],[s*1.045,2.3,.205,.31,2.32],[s*1.32,-1,.48,.95,3]]),
 towers:[...pair(s=>[[s*3.72,2.3,.6,2.35,1.75],[s*3.72,-2.3,.6,2.75,1.85],[s*1.36,2.42,.38,2.95,1.5]]),[-1.5,-.38,.38,3.9,1.6],[1.5,-.38,.38,3.5,1.5],[1.46,-1.66,.42,4.5,1.8],[-1.46,-1.66,.38,3.6,1.5]]}
// What spans the way: the arches and the great tower over them.
const over=[...[-.6,-.2,.2,.6].map(x=>[x,2.3,.3,way.high,2.32]),...[-1.65,-1.2,-.8,-.35].flatMap(z=>[-.6,-.2,.2,.6].map(x=>[x,z,.29,way.high,3])),
 ...pair(s=>[2.05,2.3,2.55,-1.8,-1.4,-1,-.6,-.2].flatMap(z=>[[s*.79,z,.1,1.05,way.high],[s*.62,z,.1,1.34,way.high]])),
 [0,-1.1,.64,3,4.2],[0,-1.1,.94,4.2,4.62],[0,-1.1,.7,4.62,5.5],[0,-1.1,.72,5.5,6],[0,-1.1,.45,6,6.7],[0,-1.1,.2,6.7,7.6],[.62,-.68,.26,4.2,5.5]]
export const castleOver=(x,y,z,turn=0,k=1)=>{const c=cos(turn)*k,s=sin(turn)*k;return over.map(([u,w,r,y0,y1])=>({x:x+u*c+w*s,z:z-u*s+w*c,r:r*k,y0:y+y0*k,y1:y+y1*k}))}
export function castleHeight(u,w,k=1){
 const x=u/k,z=w/k;let h=0
 if(abs(x)>4.4||abs(z)>3)return 0
 for(const [a,b,wide,deep,top] of castlePlan.walls)if(abs(x-a)<=wide&&abs(z-b)<=deep)h=max(h,top)
 for(const [a,b,r,top,roof] of castlePlan.towers){const d=hypot(x-a,z-b);if(d<=r)h=max(h,top+roof*max(0,1-(d/(r*1.2))**.85))}
 return h*k
}
