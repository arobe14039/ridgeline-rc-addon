// All dares of this server, for every lobby: who set each, its best time and who holds it. The server keeps them in a file, so they
// outlive a drive. Who is who goes by the seat's print, which never leaves the server; browsers get the driver's number or 0.
import {fair,tried,hundredths} from './roamdarerules.js'
export const PAGE=24
const text=(s,most)=>typeof s==='string'?s.slice(0,most):'',spot=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<1000)
const good=d=>Number.isInteger(d?.n)&&d.n>0&&spot(d.start)&&spot(d.end)&&Number.isFinite(d.yaw)&&typeof d.by==='string'&&typeof d.best==='string'&&
 d.time>0&&d.time<=600&&fair(Math.max(3,Math.min(180,d.time)),...[d.start,d.end].map(([x,y,z])=>({x,y,z})))
export const whoIs=s=>s.print??'seat '+s.id
export function createDareBook({saved=[],save=()=>{},clock=Date.now}={}){
 const list=(Array.isArray(saved)?saved:[]).filter(good).slice(0,PAGE).map(d=>({...d,name:text(d.name,40)||'Driver',bestName:text(d.bestName,40)||'Driver',rig:text(d.rig,40),tries:Number.isInteger(d.tries)?d.tries:0,at:d.at>0?d.at:0}))
 let last=Math.max(0,...list.map(d=>d.n)),rev=1
 const changed=()=>{rev++;save(list)}
 return {
   get rev(){return rev},get list(){return list},
   find:n=>list.find(d=>d.n===n)??null,
   add(s,{time,start,end,yaw,name,rig}){
     const by=whoIs(s),d={n:++last,by,name,best:by,bestName:name,rig,time,start,end,yaw,tries:0,at:clock()}
     // Full: the one nobody has driven for longest goes.
     if(list.length>=PAGE)list.splice(list.indexOf(list.reduce((a,b)=>b.at<a.at?b:a)),1)
     list.push(d);changed();return d
   },
   // Somebody got to its mark. True for a new best time.
   ran(d,s,{time,name,rig}){
     d.tries++;d.at=clock();const beats=time<d.time
     if(beats)Object.assign(d,{time:hundredths(time),best:whoIs(s),bestName:name,rig})
     changed();return beats
   },
   possible:(d,time)=>tried(time,...[d.start,d.end].map(([x,y,z])=>({x,y,z}))),
   // As the browsers in a lobby see one of them.
   shown(d,people){
     const id=who=>people.find(s=>whoIs(s)===who)?.id??0,{n,name,bestName,rig,time,start,end,yaw,tries}=d
     return {n,by:id(d.by),name,best:id(d.best),bestName,rig,time,start,end,yaw,tries}
   }
 }
}
