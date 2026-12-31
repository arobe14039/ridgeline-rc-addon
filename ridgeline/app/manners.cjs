// Who does not want to meet whom, and what players tell the owner about others.
// A browser's own id stays secret, because it can save times. Others only ever get this
// short print of it, and only for somebody they blocked.
const {createHash}=require('node:crypto')
const printOf=text=>createHash('sha256').update('print:'+text).digest('hex').slice(0,16)
const isPrint=text=>typeof text==='string'&&/^[a-f0-9]{16}$/.test(text)
const MAX_BLOCKS=100,WHY={name:'Rude name',driving:'Bad driving'},HOUR=3600000
const readBlocks=list=>Array.isArray(list)?list.filter(isPrint).slice(0,MAX_BLOCKS):[]
// Names that strangers must not see. Kept turned by 13 letters, so nobody has to read them here.
const BAD='shpx phag avttre avttn snttbg snt juber fyhg encvfg encr anmv uvgyre crqb qvpx cravf chffl ovgpu fuvg cbea ergneq genaal xvxr fcvp puvax wvmm phz gvgf nahf nffubyr onfgneq fcrez intvan'.split(' ')
const ANYWHERE=new Set(['shpx','phag','fuvg','anmv'])
const GOOD=/gurencvfg|fphagubecr/g
function rude(name){
 const text=String(name).normalize('NFKD').toLowerCase().replace(/[^a-z]/g,'').replace(/[a-z]/g,c=>String.fromCharCode((c.charCodeAt(0)-84)%26+97)).replace(GOOD,'')
 // Short ones are also parts of good words, so those count only as the whole name.
 return BAD.some(word=>word.length<=4&&!ANYWHERE.has(word)?text===word||text===word+'f':text.includes(word))
}
// Whether a list or Quick play should pass over a lobby for this visitor. any: also
// when somebody they blocked only drives there, and does not host.
function apart(room,who,any=false){
 const drivers=[...room.drivers]
 if(!drivers.length||!who)return false
 return !!drivers[0].blocks?.has(who.print)||(any?drivers:drivers.slice(0,1)).some(d=>who.blocks?.has(d.print))
}
function createManners(members,now=Date.now){
 const lately=new Map()
 let kept=new Set()
 const refresh=()=>{kept=new Set(members.ok?members.all('SELECT print FROM kept').map(r=>r.print):[])}
 refresh()
 return {
   kept:print=>kept.has(print),
   // One report for each player and reason, and not more than ten an hour from one browser.
   // Returns whether the owner gets it.
   report(by,about,why,room){
     if(!members.ok||!Object.hasOwn(WHY,why))return false
     const recent=(lately.get(by.print)??[]).filter(at=>at>now()-HOUR)
     if(recent.length>=10)return false
     lately.set(by.print,[...recent,now()])
     if(lately.size>5000)lately.clear()
     members.run('DELETE FROM reports WHERE print=? AND by_print=? AND why=?',about.print,by.print,why)
     members.run('INSERT INTO reports(at,print,name,member,why,by_print,by_name,room) VALUES(?,?,?,?,?,?,?,?)',now(),about.print,about.wanted??about.name,about.member??null,why,by.print,by.name,room)
     members.run('DELETE FROM reports WHERE id NOT IN (SELECT id FROM reports ORDER BY id DESC LIMIT 2000)')
     return true
   },
   // For the control room: one row for each reported player.
   list(){
     if(!members.ok)return {players:[],kept:[]}
     const found=new Map()
     for(const r of members.all('SELECT * FROM reports ORDER BY at DESC')){
       const p=found.get(r.print)??found.set(r.print,{print:r.print,name:r.name,member:r.member,at:r.at,by:new Set(),why:{},room:r.room}).get(r.print)
       p.by.add(r.by_print);p.why[WHY[r.why]]=(p.why[WHY[r.why]]??0)+1
     }
     return {players:[...found.values()].filter(p=>!kept.has(p.print)).map(p=>({...p,by:p.by.size,why:Object.entries(p.why)})).sort((a,b)=>b.by-a.by||b.at-a.at),
       kept:members.all('SELECT print,name,at FROM kept ORDER BY at DESC')}
   },
   nameOf:print=>members.get('SELECT name FROM reports WHERE print=? ORDER BY at DESC LIMIT 1',print)?.name??members.get('SELECT name FROM kept WHERE print=?',print)?.name,
   clear(print){members.run('DELETE FROM reports WHERE print=?',print)},
   keepOut(print,name){members.run('INSERT OR REPLACE INTO kept(print,name,at) VALUES(?,?,?)',print,name,now());refresh()},
   letIn(print){members.run('DELETE FROM kept WHERE print=?',print);members.run('DELETE FROM reports WHERE print=?',print);refresh()}
 }
}
module.exports={printOf,isPrint,readBlocks,rude,apart,createManners,WHY,MAX_BLOCKS}
