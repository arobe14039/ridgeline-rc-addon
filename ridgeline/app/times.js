// The shared boards: fetches the best times and ghosts from the server, and
// sends this seat's. Local storage keeps working when the server is away.
import {events,loadFastest,packed,unpacked,clock} from './trials.js'
const TOP=3
const same=(a,b)=>a.toLowerCase()===b.toLowerCase()
// One row per name, fastest first. The server ranks the same way.
export function rank(rows){
 const best=[]
 for(const row of [...rows].sort((a,b)=>a.time-b.time))if(!best.some(r=>same(r.name,row.name)))best.push(row)
 return best.slice(0,TOP)
}
export function createTimes({driver,vehicles,changed,podium=()=>{},store=localStorage}){
 // `closed` is a guest on a server where only members share their times.
 let boards={},server=null,course=null,going=null,again=false,closed=false
 const ghosts=new Map(),own=new Map(),sentKey=driver.prefix+'timesSent'
 const mine=id=>{
   if(!own.has(id))own.set(id,loadFastest(store,id,vehicles,[driver.prefix]))
   return own.get(id)
 }
 function sent(){
   try{const saved=JSON.parse(store.getItem(sentKey));if(saved.store===server)return {of:{},...saved}}catch{}
   return {store:server,times:{},of:{}}
 }
 // What the server has seen counts for one layout of a trial. After a change,
 // a time that is slower than an old one there is still news.
 const version=id=>events.find(e=>e.id===id).version
 const seen=(id,run)=>{const {times,of}=sent();return of[id]===version(id)&&times[id]<=run.time}
 const refused=new Map()
 const post=(path,body)=>fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({player:driver.player,name:driver.name,...body}),signal:AbortSignal.timeout(20000)})
 async function send(id,run){
   try{
     const {status}=await post('/times',{event:id,version:version(id),vehicle:run.vehicle,time:run.time,splits:run.splits,build:run.build,path:run.rows&&packed(id,run.rows)})
     // A refused time would be refused again. Anything else is tried later.
     if(status!==204&&status!==400)return false
     refused.set(id,status===400&&run.time)
   }catch{return false}
   note(record=>{record.times[id]=run.time;record.of[id]=version(id)})
   return true
 }
 function note(change){
   const record=sent()
   change(record)
   try{store.setItem(sentKey,JSON.stringify(record))}catch{}
 }
 // Sends whatever the server has not seen: a new name, a new best, and times
 // set before sharing existed or while the server was away.
 async function flush(){
   const {name}=driver
   if(sent().name!==name){
     const {ok}=await post('/driver',{})
     if(!ok)return
     note(record=>record.name=name)
   }
   for(const {id} of events){
     const run=mine(id)
     if(run&&!seen(id,run)&&!await send(id,run))return
   }
 }
 async function sync(){
   if(!server||closed)return
   again=true
   going??=(async()=>{
     try{while(again){again=false;await flush()}}catch{}
     going=null
   })()
   return going
 }
 async function load(next=course){
   if(next===null)return
   if(next!==course){course=next;boards={}}
   try{
     const response=await fetch('/times.json?course='+next,{cache:'no-store',signal:AbortSignal.timeout(8000)})
     if(!response.ok)return
     const data=await response.json()
     if(next!==course)return
     boards=data.boards;server=data.store;closed=!!data.closed
   }catch{return}
   changed()
   sync()
 }
 function board(id){
   const run=mine(id)
   return rank([...boards[id]??[],...run?[{...run,name:driver.name}]:[]]).map(row=>{const mine=same(row.name,driver.name);return {...row,mine,local:closed&&mine&&row.time===run?.time}})
 }
 return {load,board,get closed(){return closed},
   // Signed in, or best times came in from the account.
   renew(){own.clear();load()},
   // The time to beat, from anyone. `rows` is only there when saved here.
   fastest(id){
     const [top]=boards[id]??[],local=loadFastest(store,id,vehicles)
     if(top&&!(local?.time<top.time))return {...top,rows:local?.time===top.time?local.rows:null}
     return local
   },
   async rows(id,run){
     if(run.rows||!run.ghost)return run.rows
     if(!ghosts.has(run.ghost))ghosts.set(run.ghost,fetch('/ghosts/'+run.ghost).then(async r=>r.ok?unpacked(id,await r.text()):null))
     try{return await ghosts.get(run.ghost)}catch{ghosts.delete(run.ghost);return null}
   },
   // A new personal best. Kept in memory too, in case the browser is full.
   // Resolves to where it went: 'shared', 'slower' than this driver's time in
   // another vehicle, 'device' for a guest, 'later' or 'refused'.
   async finish(id,run){
     if(!(mine(id)?.time<run.time))own.set(id,run)
     const best=mine(id),done=sync()
     changed()
     if(closed&&board(id).some(row=>row.mine))podium(id)
     await done
     return closed?'device':!seen(id,best)?'later':refused.get(id)===best.time?'refused':best.time<run.time?'slower':'shared'
   }
 }
}
// Fills a list with the rows of a board.
export function drawBoard(list,rows,vehicleNames){
 list.replaceChildren(...rows.map((row,i)=>{
   const li=document.createElement('li')
   if(row.mine)li.className='mine'
   for(const [tag,text] of [['i',i+1],['b',row.name],['span',clock(row.time)],...vehicleNames?[['small',vehicleNames[row.vehicle]??'']]:[]]){
     const part=document.createElement(tag)
     part.textContent=text;li.append(part)
   }
   if(row.local)li.append(Object.assign(document.createElement('small'),{textContent:'Only on this device'}))
   return li
 }))
 list.hidden=!rows.length
}
