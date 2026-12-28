// Keeps this device and the player's account in step: builds, best times and a
// few settings. What is kept, and which of two values wins, is in saves.js.
import {events} from './trials.js'
import {MAX_SAVE,kept,savable,slim} from './saves.js'
const NOTE='ridgeline.account'
// Enough to see a change. Times are long, but start with what matters.
function mark(text){
 let hash=text.length
 for(let i=0;i<text.length&&i<400;i++)hash=Math.imul(hash,31)+text.charCodeAt(i)|0
 return hash
}
export function createSync({post,store=localStorage}){
 let busy=null
 const note=()=>{try{const n=JSON.parse(store.getItem(NOTE));if(n?.owner)return n}catch{}return null}
 const keep=n=>{try{store.setItem(NOTE,JSON.stringify(n))}catch{}}
 const mine=()=>Array.from({length:store.length},(_,i)=>store.key(i)).filter(kept)
 // The path of a best time stays on the device that drove it.
 function put(key,value){
   if(key.startsWith('trial:'))try{
     const run=JSON.parse(value),here=JSON.parse(store.getItem(key))
     if(here?.path&&here.time===run.time&&here.version===run.version)return
     // Nor does one from another layout ever replace a time that counts here.
     const now=events.find(e=>String(e.id)===key.split(':')[1])?.version
     if(here?.version===now&&run.version!==now)return
   }catch{}
   try{store.setItem(key,value)}catch{}
 }
 function forget(){
   for(const key of mine())store.removeItem(key)
   for(const key of ['timesSent',NOTE])store.removeItem(key)
 }
 async function round(owner){
   let n=note()
   // Someone else's account was here. What is on the device is theirs.
   if(n&&n.owner!==owner)forget(),n=null
   n??={owner,rev:0,seen:{}}
   const got=new Set(),fresh=n.rev===0,was=store.getItem('driverId')
   for(let more=true;more;){
     more=false
     const items={},sent={}
     let size=0
     for(const key of mine()){
       const text=store.getItem(key),now=mark(text)
       if(n.seen[key]===now)continue
       const value=slim(key,text)
       if(value===null||!savable(key,value)){n.seen[key]=now;continue}
       if(size+value.length*1.2>MAX_SAVE/4){more=true;break}
       size+=value.length*1.2+key.length+20;items[key]=value;sent[key]=now
     }
     if(!Object.keys(items).length&&!fresh&&n.asked)break
     // Everything in one go counts as the first visit, however many parts it takes.
     const {saved}=await post('save',{since:fresh?0:n.rev,items,...fresh&&was&&{was}})
     Object.assign(n.seen,sent)
     for(const [key,value] of Object.entries(saved.items)){
       // Changed here while the answer was on its way. The next round sends it.
       const text=store.getItem(key)
       if(!kept(key)||text!==null&&sent[key]!==mark(text)&&n.seen[key]!==mark(text))continue
       put(key,value);got.add(key);n.seen[key]=mark(store.getItem(key)??'')
     }
     n.rev=saved.rev;n.asked=true
     keep({owner:n.owner,rev:n.rev,seen:n.seen})
   }
   // A device with a new seat number has to send its times again under it.
   if(was!==store.getItem('driverId'))store.removeItem('timesSent')
   return got
 }
 return {
   get owner(){return note()?.owner??null},forget,
   leave(){store.removeItem(NOTE)},
   // One at a time. Resolves to the keys that changed here.
   run(owner){return busy??=round(owner).finally(()=>{busy=null})},
   changed(){const seen=note()?.seen??{};return mine().some(key=>seen[key]!==mark(store.getItem(key)))}}
}
