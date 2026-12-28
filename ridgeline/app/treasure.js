// Ten golden nuts lie hidden on every free roam course. Where they are, when a
// vehicle has one, and what a player has found so far. treasurescape.js draws them.
const {hypot,abs}=Math
// x, z, and for those on or under something raised, the height to look from.
export const hidden=[
 // Red Rock Pass: under the arch, on the mesas, behind the camper, out on the rally.
 [[24,5.6],[8,-86],[-24,84],[-43,12],[62,57],[-62,50],[-46,-62],[50,-66],[2,35],[34,150]],
 // The Kitchen: the stick bridge, the flour, on the plates, the race, the sack, the sink.
 [[0,-11],[-39,-30],[32.6,-23],[-53,52],[33,81],[-50,-90],[-7,-86],[32,-99],[0,-37],[-22,48]],
 // The Playroom: in the fort, up the garage, behind the marble run, on the bed.
 [[-92,29,1],[83,102],[28,89],[-44,-52],[-78,40],[62,60],[112,-42],[118,20],[-33,-27],[-97,-29]],
 // The Proving Ground: in the tunnel, up the quarter pipe, between the tins.
 [[56,42,1],[20,55.4],[-50,58],[47,-42],[-19,-32],[37,-20],[8,-51],[-12,24.5],[-60,-40],[58,58]],
 // The Backyard: the bog, the hilltop, the rocks, the canyon, behind the firewood.
 [[-60,20],[0,-78],[61,-14],[64,-80],[-90,-74],[80,71],[-80,50],[-22,97.8],[88,-22],[-86,-22]]
]
export const COUNT=10
// How high a nut floats, and how near a vehicle has to come.
export const FLOAT=1,REACH=1.75
export const nutsOn=(course,height)=>(hidden[course]??[]).map(([x,z,from])=>({x,z,y:height(x,z,from??Infinity)+FLOAT}))
export const caught=(nut,p,wide=0)=>hypot(nut.x-p.x,nut.z-p.z)<REACH+wide&&abs(nut.y-p.y)<REACH+wide

// ---- What was found ---------------------------------------------------------------
export const KEY='ridgeline.nuts'
// {"0":[1,4]}: course and the nuts found there. Anything odd is left out.
export function parse(text){
 let raw=null
 try{raw=JSON.parse(text)}catch{}
 return hidden.map((_,c)=>{const list=raw?.[c];return Array.isArray(list)?[...new Set(list)].filter(i=>Number.isInteger(i)&&i>=0&&i<COUNT).sort((a,b)=>a-b):[]})
}
export const pack=found=>JSON.stringify(Object.fromEntries(found.map((l,c)=>[c,l]).filter(([,l])=>l.length)))
// What was found on either of two devices is found.
export const joined=(a,b)=>{const p=parse(a),q=parse(b);return pack(p.map((l,c)=>[...new Set([...l,...q[c]])].sort((i,j)=>i-j)))}
