// What the room server tells everybody about the cars, thirty times a second, in as
// few characters as the eye needs. What a car is made of hardly ever changes, so it
// is sent once under a number, and the driver's own car comes back only as a place and a vehicle.
// No imports: the server and the browsers use the same file.
const FROM=19,TO=45
// Decimals for each value of a state, the parts left out.
// How often others hear of a car, in ticks: the nearest six within 60 m always, the rest
// there every second time, up to 150 m every third, beyond that every sixth.
export function due(place,distance,tick,id){
 const every=distance>150?6:distance>60?3:place<6?1:2
 return (tick+id)%every===0
}
const digits=[0,3,3,4,2,3,3,3,4,4,4,4,3,2,3,3,3,3,0,0,3,0,0,2,2,2,2,0,3,1]
const scale=digits.map(n=>10**n)
export function createWire(){
 const known=new Map()
 let serial=0,fresh=null
 return {
   // `states` as the server keeps them. Returns the text for each driver.
   pack(states){
     fresh=null
     const rows=states.map(s=>{
       let fit=known.get(s[0])
       if(!fit||!same(fit.state,s)){
         fit={key:++serial,parts:s.slice(FROM,TO),state:s}
         known.set(s[0],fit);(fresh??={})[s[0]]=[fit.key,...fit.parts]
       }
       fit.state=s
       let text='['+s[0]
       for(let i=1,k=1;i<s.length;i++){
         if(i===FROM){text+=','+fit.key;i=TO-1;k++;continue}
         text+=','+Math.round(s[i]*(scale[k]??1000))/(scale[k]??1000);k++
       }
       return [s[0],text+']',s]
     })
     if(known.size>states.length)for(const id of known.keys())if(!states.some(s=>s[0]===id))known.delete(id)
     const all='['+rows.map(r=>r[1]).join()+']'
     // With a tick, a car that is not due is only named: it is still there.
     return (id,tick=-1)=>{
       const own=rows.find(r=>r[0]===id)
       if(own&&tick>=0){
         const far=rows.filter(r=>r!==own).map(r=>[r,Math.hypot(r[2][1]-own[2][1],r[2][2]-own[2][2])]).sort((a,b)=>a[1]-b[1])
         const rest=new Set(far.filter(([r,d],i)=>!due(i,d,tick,r[0])).map(([r])=>r))
         return '['+rows.map(r=>r===own?'['+id+','+Math.round(own[2][1])+','+Math.round(own[2][2])+','+own[2][18]+']':rest.has(r)?'['+r[0]+']':r[1]).join()+']'
       }
       return own?'['+rows.map(r=>r===own?'['+id+','+Math.round(own[2][1])+','+Math.round(own[2][2])+','+own[2][18]+']':r[1]).join()+']':all
     }
   },
   // Parts that are new since the last time, and all of them for a new driver.
   get fresh(){return fresh},
   get all(){return Object.fromEntries([...known].map(([id,fit])=>[id,[fit.key,...fit.parts]]))}
 }
}
function same(a,b){
 if(a===b)return true
 for(let i=FROM;i<TO;i++)if(a[i]!==b[i])return false
 return true
}
// In the browser. Rows of cars whose parts are not known yet are left out.
export function createReader(){
 const fits=new Map(),last=new Map()
 return {
   learn(list){for(const [id,[key,...parts]] of Object.entries(list))fits.set(+id,{key,parts})},
   read:rows=>rows.flatMap(row=>{
     // Only named: as it was. Its number has not changed, so nobody takes it for news.
     if(row.length===1)return last.has(row[0])?[last.get(row[0])]:[]
     // A place, or a row that has been read before.
     if(row.length<5||row.length>40)return [row]
     const fit=fits.get(row[0])
     if(fit?.key!==row[FROM])return []
     const whole=[...row.slice(0,FROM),...fit.parts,...row.slice(FROM+1)]
     last.set(row[0],whole)
     return [whole]
   }),
   forget(){fits.clear();last.clear()}
 }
}
