// Golden nuts lie hidden on every free roam course, ten on most and 31 in the Kitchen, as in the Unreal version. Where they are, when a
// vehicle has one, and what a player has found so far. treasurescape.js draws them.
const {hypot,abs}=Math
// x, z, for those on or under something raised the height to look from, and for some their own height. Players' saves hold the numbers:
// only add at the end.
export const hidden=[
 // Red Rock Pass: under the arch, on the mesas, behind the camper, out on the rally.
 [[24,5.6],[8,-86],[-24,84],[-43,12],[62,57],[-62,50],[-46,-62],[50,-66],[2,35],[34,150]],
 // The Kitchen: the stick bridge, the flour, on the plates, the race, the sack, the sink.
 [[0,-11],[-39,-30],[32.6,-23],[-53,52],[33,81],[-50,-90],[-7,-86],[32,-99],[0,-37],[-22,48],
  // In its own room: window sill, stove, bakery, The High Line and its jumps, the fridge, the Crumb Bowl's goal, the Helter-Skelter.
  [-129,-113,,4.07],[-129.5,155,,2.48],[-97.5,-190.6,,1],[171,-185.5,,1],[-14,-179,,2.37],[171,163.8,,1],[231,164,,1.89],
  [227,34,,1],[-125.3,41,,62.37],[79.25,164.3,,67],[153.25,-180.3,,67],[217.5,44,,64.4],[238.2,-33.6,,30.95],[229.11,-134,,44.44],
  [231,-181,,49],[216.4,111.5,,-27],[77,105.2,,-26.9],[54,170.4,,-27],[95,163.5,,-27],[-103.17,173.37,,-13.6],[204.2,-177.2,,15.5]],
 // The Playroom: in the fort, up the garage, behind the marble run, on the bed.
 [[-92,29,1],[83,102],[28,89],[-44,-52],[-78,40],[62,60],[112,-42],[118,20],[-33,-27],[-97,-29]],
 // The Proving Ground: in the tunnel, up the quarter pipe, between the tins.
 [[56,42,1],[20,55.4],[-50,58],[47,-42],[-19,-32],[37,-20],[8,-51],[-12,24.5],[-60,-40],[58,58]],
 // The Backyard: the bog, the hilltop, the rocks, the canyon, behind the firewood.
 [[-60,20],[0,-78],[61,-14],[64,-80],[-90,-74],[80,71],[-80,50],[-22,97.8],[88,-22],[-86,-22]]
]
export const countOf=course=>hidden[course]?.length??0,MOST=Math.max(...hidden.map(l=>l.length))
// How high a nut floats, and how near a vehicle has to come.
export const FLOAT=1,REACH=1.75
export const nutsOn=(course,height)=>(hidden[course]??[]).map(([x,z,from,y])=>({x,z,y:y??height(x,z,from??Infinity)+FLOAT}))
export const caught=(nut,p,wide=0)=>hypot(nut.x-p.x,nut.z-p.z)<REACH+wide&&abs(nut.y-p.y)<REACH+wide

// ---- What was found ---------------------------------------------------------------
export const KEY='ridgeline.nuts'
// {"0":[1,4]}: course and the nuts found there. Anything odd is left out.
export function parse(text){
 let raw=null
 try{raw=JSON.parse(text)}catch{}
 return hidden.map((_,c)=>{const list=raw?.[c];return Array.isArray(list)?[...new Set(list)].filter(i=>Number.isInteger(i)&&i>=0&&i<countOf(c)).sort((a,b)=>a-b):[]})
}
export const pack=found=>JSON.stringify(Object.fromEntries(found.map((l,c)=>[c,l]).filter(([,l])=>l.length)))
// What was found on either of two devices is found.
export const joined=(a,b)=>{const p=parse(a),q=parse(b);return pack(p.map((l,c)=>[...new Set([...l,...q[c]])].sort((i,j)=>i-j)))}
