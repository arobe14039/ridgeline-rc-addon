// Best times and ghosts shared by everyone on this server. Times live in one
// JSON file and each ghost in its own, so a new record rewrites little.
const fs=require('fs'),path=require('path')
const {randomBytes}=require('node:crypto')
const {cleanName}=require('./lobby.cjs')
const {events,LIMIT,cut,unpacked}=require('./trials.js')
const {outline}=require('./props.js')
const {vehicles}=require('./models.js')
const {clean,counts,tune}=require('./tuning.js')
const {currentId}=require('./renamed.js')
const TOP=3,MAX_DRIVER=16,MAX_DRIVERS=100
// A ghost row is 24 bytes, as base64.
const MAX_PATH=LIMIT*32,MAX_BODY=MAX_PATH+4096
const driverName=value=>cleanName(value,MAX_DRIVER)
const find=id=>events.find(e=>String(e.id)===String(id))
const isPlayer=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
// The add-on starts as root, because Home Assistant owns /data. Hand one
// folder in it to the user that owns the game files, then become that user.
function openStore(root,folder='times',what='Best times'){
 if(!root||!fs.existsSync(root))return null
 const dir=path.join(root,folder)
 try{
   fs.mkdirSync(dir,{recursive:true})
   const {uid,gid}=fs.statSync(__filename)
   if(process.getuid?.()===0&&uid!==0){
     for(const file of [dir,...fs.readdirSync(dir).map(f=>path.join(dir,f))])fs.chownSync(file,uid,gid)
     // Let that user pass through /data, without listing it.
     fs.chmodSync(root,fs.statSync(root).mode&0o7777|0o001)
   }
   return dir
 }catch(e){console.error(what+' cannot be saved: '+e.message);return null}
}
function dropRoot(){
 const {uid,gid}=fs.statSync(__filename)
 if(process.getuid?.()!==0||uid===0)return
 process.setgroups([gid]);process.setgid(gid);process.setuid(uid)
}
function validRun(body){
 const event=find(body?.event)
 if(!event||!vehicles.some(v=>v.id===body.vehicle)||!isPlayer(body.player)||!driverName(body.name))return null
 const {time,splits,path:rows}=body
 if(!Number.isFinite(time)||time<=0||time>86400)return null
 if(!Array.isArray(splits)||splits.length!==event.gates.length-(event.offroad||event.ring||event.once?2:1))return null
 if(!splits.every((s,i)=>Number.isFinite(s)&&s>(splits[i-1]??0))||splits.at(-1)>=time)return null
 if(rows!=null&&(typeof rows!=='string'||rows.length>MAX_PATH||!/^[A-Za-z0-9+/]+={0,2}$/.test(rows)))return null
 // Laps of a circuit with the garage's wild motors are for fun only.
 if(!counts(event,clean(body.build)))return null
 return event
}
function createTimes(dir){
 const file=dir&&path.join(dir,'times.json'),memory=new Map()
 let store=randomBytes(8).toString('hex'),entries=[],others=[]
 if(file&&fs.existsSync(file))try{
   const saved=JSON.parse(fs.readFileSync(file,'utf8'))
   store=saved.store
   // A changed layout or handling starts a fresh board.
   // Times of trials that are no longer in the game stay in the file, unseen: the maps may come back.
   others=saved.entries.filter(e=>!find(e.event))
   entries=saved.entries.filter(e=>find(e.event)?.version===e.version).map(e=>({...e,vehicle:currentId(e.vehicle)}))
 }catch(e){
   console.error('Best times could not be read, starting again: '+e.message)
   try{fs.renameSync(file,file+'.bad')}catch{}
 }
 const ghostFile=id=>path.join(dir,id+'.ghost')
 // Until 1.301.0 a checkpoint also counted beside its flags. A time whose ghost went past one leaves the board, but stays
 // in the file. `fair` says it was looked at.
 const unfair=e=>{
   if(e.fair||!e.ghost)return false
   try{
     const model=vehicles.find(v=>v.id===e.vehicle)
     e.fair=cut(find(e.event),unpacked(find(e.event).id,fs.readFileSync(ghostFile(e.ghost),'utf8')),{box:model&&outline(tune(model))})?-1:1
   }catch{return false}
   return e.fair<0
 }
 for(const e of entries.filter(e=>e.fair<0||unfair(e))){entries=entries.filter(o=>o!==e);others.push(e)}
 function save(){
   if(!dir)return
   try{
     fs.writeFileSync(file+'.new',JSON.stringify({store,entries:[...entries,...others]}))
     fs.renameSync(file+'.new',file)
     const used=new Set([...entries,...others].map(e=>e.ghost&&e.ghost+'.ghost'))
     for(const name of fs.readdirSync(dir))if(name.endsWith('.ghost')&&!used.has(name))fs.unlinkSync(path.join(dir,name))
   }catch(e){console.error('Best times were not saved: '+e.message)}
 }
 function ranked(event){
   return entries.filter(e=>String(e.event)===String(event)).sort((a,b)=>a.time-b.time||a.at-b.at)
 }
 // One row per name, so a driver's phone and computer count as one.
 function top(event){
   const names=new Set()
   return ranked(event).filter(e=>{
     const name=e.name.toLowerCase()
     return !names.has(name)&&names.add(name)
   }).slice(0,TOP)
 }
 function tidy(event){
   const extra=new Set(ranked(event).slice(MAX_DRIVERS)),best=top(event)
   entries=entries.filter(e=>!extra.has(e))
   for(const e of entries)if(String(e.event)===String(event)&&e.ghost&&!best.includes(e)){memory.delete(e.ghost);e.ghost=null}
 }
 return {
   // Player ids stay on the server: whoever knows one can rename its times.
   list(course){
     const boards={}
     for(const {id} of events.filter(e=>e.course===course))
       boards[id]=top(id).map(({name,vehicle,time,build,splits,ghost})=>({name,vehicle,time,build,splits,ghost}))
     return {store,boards}
   },
   ghost(id){
     if(!/^[a-f0-9]{16}$/.test(id)||!entries.some(e=>e.ghost===id))return null
     if(memory.has(id))return memory.get(id)
     try{return dir&&fs.readFileSync(ghostFile(id),'utf8')}catch{return null}
   },
   // Returns null for a bad run, else whether the boards may have changed.
   submit(body){
     // A page opened before an update still sends the old id.
   if(typeof body?.vehicle==='string')body={...body,vehicle:currentId(body.vehicle)}
   const event=validRun(body)
     if(!event||body.version!==event.version)return null
     const old=entries.find(e=>e.event===event.id&&e.player===body.player)
     if(old&&old.time<=body.time)return false
     const entry={event:event.id,version:event.version,player:body.player,name:driverName(body.name),vehicle:body.vehicle,
       time:body.time,splits:body.splits,build:clean(body.build),at:Date.now(),ghost:null,fair:1}
     entries=entries.filter(e=>e!==old)
     entries.push(entry)
     if(body.path&&top(event.id).includes(entry)){
       const id=randomBytes(8).toString('hex')
       try{
         if(dir)fs.writeFileSync(ghostFile(id),body.path)
         else memory.set(id,body.path)
         entry.ghost=id
       }catch(e){console.error('A ghost was not saved: '+e.message)}
     }
     tidy(event.id);save()
     return true
   },
   // Everything on the boards, and a way to take one off, for the owner.
   all:()=>events.flatMap(({id,name,course})=>ranked(id).slice(0,20).map(({player,name:driver,vehicle,time,at})=>({event:String(id),title:name,course,player,name:driver,vehicle,time,at}))),
   remove(event,player){
     const before=entries.length
     entries=entries.filter(e=>String(e.event)!==String(event)||e.player!==player)
     if(entries.length===before)return false
     tidy(event);save()
     return true
   },
   // One player on two devices: the faster time of each event stays.
   adopt(from,to){
     if(!isPlayer(from)||!isPlayer(to)||from===to)return false
     const moved=entries.filter(e=>e.player===from)
     for(const e of moved){
       const other=entries.find(o=>o.player===to&&o.event===e.event)
       if(other&&other.time<=e.time){entries=entries.filter(o=>o!==e);continue}
       if(other)entries=entries.filter(o=>o!==other)
       e.player=to
       if(other)e.name=other.name
     }
     for(const id of new Set(moved.map(e=>e.event)))tidy(id)
     if(moved.length)save()
     return moved.length>0
   },
   rename(player,value){
     const name=driverName(value)
     if(!isPlayer(player)||!name)return null
     const mine=entries.filter(e=>e.player===player&&e.name!==name)
     if(!mine.length)return false
     for(const e of mine)e.name=name
     for(const id of new Set(mine.map(e=>e.event)))tidy(id)
     save()
     return true
   }
 }
}
module.exports={createTimes,openStore,dropRoot,driverName,MAX_BODY,MAX_DRIVER}
