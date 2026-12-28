// The road that plays a tune: the keys of the Piano Run on the Toybox Grand Prix lie
// across the road, one for each note, as long as the note lasts. Whoever drives over
// them at racing speed plays the song. Rules only: playshow.js draws it.
const {floor}=Math
// Half tones above the lowest C of the piano, and beats. Written for this game.
export const tune=[[0,.5],[4,.5],[7,1],[7,.5],[9,.5],[7,1], [5,.5],[9,.5],[12,1],[12,.5],[14,.5],[12,1], [11,.5],[7,.5],[14,1],[11,.5],[7,.5],[16,1], [12,.5],[7,.5],[4,.5],[7,.5],[12,2]]
export const run={from:776,to:872}
const beats=tune.reduce((n,[,b])=>n+b,0),beat=(run.to-run.from)/beats
// [from, to, note] of every key along the lap.
export const keys=[]
{let at=run.from;for(const [note,b] of tune){keys.push([at,at+b*beat,note]);at+=b*beat}}
export const keyAt=d=>d<run.from||d>=run.to?-1:keys.findIndex(k=>d<k[1])
// Tells which keys a car came onto between two moments. A car that was put
// somewhere else plays nothing.
export function createTune(){
 const last=new Map()
 return (id,distance)=>{
   const before=last.get(id),key=keyAt(distance);last.set(id,distance)
   if(before===undefined||key<0||distance<before||distance-before>9)return []
   const from=before<run.from?-1:keyAt(before)
   return Array.from({length:key-from},(_,i)=>from+1+i)
 }
}
// 0 to 4, for one of the five colors of a toy piano.
export const hueOf=note=>[0,0,1,1,2,3,3,4,4,0,0,1][note%12]??floor(note)%5
