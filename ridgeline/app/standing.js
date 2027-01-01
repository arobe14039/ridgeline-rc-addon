// Toys that stand still are solid in the shape that is drawn. Data and maths
// only, shared with the server.
const {sin,cos}=Math

// A list of upright discs, [x, z, r, y0, y1], put in place as {x,z,r,y0,y1}, for solidField and debris.
export function shaped(discs,x,y,z,turn=0,k=1){
 const c=cos(turn)*k,s=sin(turn)*k
 return discs.map(([u,w,r,y0,y1])=>({x:x+u*c+w*s,z:z-u*s+w*c,r:r*k,y0:y+y0*k,y1:y+y1*k}))
}

// The castle of toycastle.js. Its gate looks toward +z, and the way leads through
// the gate, the yard and the keep. Everything that reaches the floor is part of
// the ground's height, so a roof can be landed on: walls [x, z, half width, half
// depth, height] and towers [x, z, radius, height, height of the roof].
const way={half:.84,high:1.6},pair=f=>[-1,1].flatMap(f)
export const castlePlan={way,
 walls:pair(s=>[[s*2.45,2.3,1.27,.17,1.5],[s*2.4,-2.3,1.32,.17,1.5],[s*3.72,0,.17,2.3,1.5],[s*1.045,2.3,.205,.31,2.32],[s*1.32,-1,.48,.95,3]]),
 towers:[...pair(s=>[[s*3.72,2.3,.6,2.35,1.75],[s*3.72,-2.3,.6,2.75,1.85],[s*1.36,2.42,.38,2.95,1.5]]),[-1.5,-.38,.38,3.9,1.6],[1.5,-.38,.38,3.5,1.5],[1.46,-1.66,.42,4.5,1.8],[-1.46,-1.66,.38,3.6,1.5]]}
