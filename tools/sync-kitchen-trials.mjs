// The trials of the Kitchen's own room (Countertop Cruise, Bakery Row, The High Line ...) were laid out in the Unreal
// version, on the same shapes. This copies them here:
//   node tools/sync-kitchen-trials.mjs <folder with the Unreal version's counters-Kitchen.json, tunnel-, mousehole- and pantry-Kitchen.json> <its commit>
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const [from,commit='unknown']=process.argv.slice(2),read=k=>JSON.parse(readFileSync(join(from,k+'-Kitchen.json'),'utf8')),r=(v,n=3)=>typeof v==='number'?+v.toFixed(n):v
const round=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Array.isArray(v)?v.map(n=>r(n)):r(v,'dxdzdy'.includes(k)?5:3)]))
// Not in the web version yet: what they need besides the room (moving parts, the tunnel) is not there.
const LATER=[]
// A lap that falls further than this goes back to its last checkpoint. The others never leave their level.
const FELL={'countertop-cruise':-5,'bakery-row':-5,'high-line':45}
const events=[]
for(const kind of ['counters','tunnel','mousehole','pantry']){
 const {trials}=read(kind)
 for(const {id,name,kind:type,once,course,start,gates,restarts,grade,medals,path,boosts} of trials){
   if(LATER.includes(id))continue
   const e={id,course,name,tall:true,...once&&{once},...id in FELL&&{fell:FELL[id]},...grade&&{grade,medals},...type==='ring'&&{ring:true},start:round(start)}
   e.gates=gates.map(({ground,y,wide,...g})=>round({...g,y:y??ground,...y===undefined?{over:8}:type!=='ring'&&Math.abs(y-ground)>.01&&{ground},...type==='ring'&&wide&&{reach:wide}}))
   if(boosts)e.boosts=boosts.map(round)
   if(restarts)e.spots=restarts.map(round)
   if(path)e.path=path.map(([x,y,z,half])=>[r(x),r(y),r(z),r(half,2)])
   events.push(e)
 }
}
const out=`// Copied by tools/sync-kitchen-trials.mjs from ridgeline-unreal, RidgelineUE/Content/Play, ${commit}. Change it there.
const line=points=>points.map(([x,y,z,half],i)=>{const [a,,b]=points[Math.max(0,i-1)],[c,,d]=points[Math.min(points.length-1,i+1)];return {x,y,z,half,a:Math.atan2(a-c,b-d),floor:y}})
export const roomTrials=[
${events.map(e=>' '+JSON.stringify(e).replace(/"path":(\[\[.*?\]\])/,'"path":line($1)')).join(',\n')}
]
`
writeFileSync(new URL('../ridgeline/app/roomtrials.js',import.meta.url),out);console.log(events.map(e=>e.id).join(' '),out.length)
