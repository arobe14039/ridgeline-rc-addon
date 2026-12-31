// Accounts, what they own, packs, prices and sales, in one SQLite file. Nothing
// here talks to a browser: account.cjs serves players and admin.cjs the owner.
const fs=require('fs'),path=require('path')
const {randomBytes,randomInt,scrypt,createHash,timingSafeEqual}=require('node:crypto')
const {driverName}=require('./times.cjs')
const {catalog,itemOf,ALWAYS_FREE}=require('./catalog.js')
const {cups}=require('./race.js')
const {suggested,drafts}=require('./plan.cjs')
const {savable,merge,MAX_SAVES}=require('./saves.js')
const {renamed,currentKey,currentValue}=require('./renamed.js')
const DAY=86400000,SESSION=90*DAY,BACKUPS=7
const currencies=['usd','eur','gbp','cad','aud']
const modes=['off','test','on']
const defaults={mode:'off',signups:'1',currency:'usd',managed:'1',address:'',owner:'',contact:'',law:'',minAge:'13',termsReviewed:'',rightsReviewed:'',privacy:'',terms:'',drafts:''}

// ---- Passwords and codes ---------------------------------------------------------
// OWASP's scrypt setting for little memory: 16 MiB, five passes. Two at a time, so
// a burst of sign-ins cannot fill a small computer.
const COST={N:16384,r:8,p:5}
let working=0
const line=[]
function slowHash(password,salt,cost=COST){
 return new Promise((done,fail)=>{
   const start=()=>{
     working++
     scrypt(password.normalize('NFKC'),salt,32,cost,(error,key)=>{
       working--;line.shift()?.()
       error?fail(error):done(key)
     })
   }
   working<2?start():line.length<50?line.push(start):fail(Error('Busy'))
 })
}
async function hashPassword(password){
 const salt=randomBytes(16)
 return ['scrypt',COST.N,COST.r,COST.p,salt.toString('base64'),(await slowHash(password,salt)).toString('base64')].join('$')
}
async function checkPassword(password,stored){
 const [kind,N,r,p,salt,key]=stored.split('$')
 if(kind!=='scrypt')return false
 return timingSafeEqual(await slowHash(password,Buffer.from(salt,'base64'),{N:+N,r:+r,p:+p}),Buffer.from(key,'base64'))
}
// Unknown addresses take as long as known ones.
const nobody=hashPassword(randomBytes(12).toString('hex'))
const digest=text=>createHash('sha256').update(text).digest('hex')
const newId=()=>randomBytes(12).toString('hex')
const cleanEmail=value=>{
 const text=typeof value==='string'?value.trim().toLowerCase():''
 return text.length<=254&&/^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[^\s@<>"',;:()[\]\\.]{2,}$/.test(text)?text:null
}
const common=['password','passw0rd','1234567','qwerty','iloveyou','letmein','11111','00000','abcdef','ridgeline']
function passwordProblem(password,email=''){
 if(typeof password!=='string'||Array.from(password).length<10)return 'Use at least 10 characters. A few words in a row work well.'
 if(password.length>200)return 'That password is too long.'
 const low=password.toLowerCase(),rest=common.reduce((text,word)=>text.replaceAll(word,''),low.replaceAll(email.split('@')[0]||'\0',''))
 if(new Set(low).size<5||rest.replace(/[\d\W_]/g,'').length<3&&rest.length<6)return 'That password is easy to guess. Try a few words in a row.'
 return null
}

// ---- The file --------------------------------------------------------------------
const schema=`
CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT NOT NULL,hash TEXT,verified INTEGER NOT NULL DEFAULT 0,
 tester INTEGER NOT NULL DEFAULT 0,blocked INTEGER NOT NULL DEFAULT 0,note TEXT NOT NULL DEFAULT '',created INTEGER NOT NULL,seen INTEGER NOT NULL,deleted INTEGER);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,member TEXT NOT NULL,created INTEGER NOT NULL,seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_member ON sessions(member);
CREATE TABLE IF NOT EXISTS codes(member TEXT NOT NULL,kind TEXT NOT NULL,hash TEXT NOT NULL,tries INTEGER NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(member,kind));
CREATE TABLE IF NOT EXISTS content(item TEXT PRIMARY KEY,state TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS packs(id TEXT PRIMARY KEY,name TEXT NOT NULL,about TEXT NOT NULL,price INTEGER NOT NULL,items TEXT NOT NULL,active INTEGER NOT NULL,removed INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS purchases(id TEXT PRIMARY KEY,member TEXT NOT NULL,pack TEXT NOT NULL,pack_name TEXT NOT NULL,items TEXT NOT NULL,amount INTEGER NOT NULL,tax INTEGER NOT NULL DEFAULT 0,
 currency TEXT NOT NULL,live INTEGER NOT NULL,status TEXT NOT NULL,session TEXT,url TEXT,payment TEXT,created INTEGER NOT NULL,paid INTEGER,checked INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS purchases_member ON purchases(member);
CREATE TABLE IF NOT EXISTS grants(id TEXT PRIMARY KEY,member TEXT NOT NULL,pack TEXT,items TEXT NOT NULL,purchase TEXT UNIQUE,created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS grants_member ON grants(member);
CREATE TABLE IF NOT EXISTS saves(member TEXT NOT NULL,key TEXT NOT NULL,value TEXT NOT NULL,rev INTEGER NOT NULL,PRIMARY KEY(member,key));
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY,at INTEGER NOT NULL,print TEXT NOT NULL,name TEXT NOT NULL,member TEXT,why TEXT NOT NULL,by_print TEXT NOT NULL,by_name TEXT NOT NULL,room TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS kept(print TEXT PRIMARY KEY,name TEXT NOT NULL,at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS staff(id TEXT PRIMARY KEY,name TEXT NOT NULL,role TEXT NOT NULL,seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY,at INTEGER NOT NULL,who TEXT NOT NULL,what TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS counts(day TEXT NOT NULL,kind TEXT NOT NULL,id TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,kind,id));`
// Whatever is stored under a vehicle's old id moves to its new one, all or nothing.
function moveIds(db){
 const each=(text,...values)=>db.prepare(text).run(...values)
 db.exec('BEGIN IMMEDIATE')
 try{
   for(const [from,to] of Object.entries(renamed)){
     const [old,now]=['vehicle:'+from,'vehicle:'+to]
     each('UPDATE OR IGNORE content SET item=? WHERE item=?',now,old);each('DELETE FROM content WHERE item=?',old)
     for(const table of ['packs','purchases','grants'])each('UPDATE '+table+' SET items=replace(items,?,?) WHERE instr(items,?)>0',JSON.stringify(old),JSON.stringify(now),JSON.stringify(old))
     each("INSERT INTO counts(day,kind,id,n) SELECT day,kind,?,n FROM counts WHERE kind='vehicle' AND id=? ON CONFLICT(day,kind,id) DO UPDATE SET n=n+excluded.n",now,old)
     each("DELETE FROM counts WHERE kind='vehicle' AND id=?",old)
     each("UPDATE saves SET value=? WHERE key='rig' AND value=?",to,from)
   }
   for(const {member,key,value,rev} of db.prepare('SELECT member,key,value,rev FROM saves').all()){
     const next=currentKey(key)
     if(next===key)continue
     const here=db.prepare('SELECT value FROM saves WHERE member=? AND key=?').get(member,next)
     if(!here)each('UPDATE saves SET key=? WHERE member=? AND key=?',next,member,key)
     else{
       each('UPDATE saves SET value=?,rev=max(rev,?) WHERE member=? AND key=?',merge(next,here.value,value,true),rev,member,next)
       each('DELETE FROM saves WHERE member=? AND key=?',member,key)
     }
   }
   db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
}
function openFile(dir){
 // Quietens the notice that Node's own SQLite is still marked as new.
 const warn=process.emitWarning
 process.emitWarning=(text,...rest)=>/SQLite/.test(String(text))?undefined:warn.call(process,text,...rest)
 const {DatabaseSync}=require('node:sqlite')
 process.emitWarning=warn
 const file=path.join(dir,'members.db')
 const open=()=>{
   const db=new DatabaseSync(file)
   try{
     // A sale must survive a power cut, so every change reaches the disk.
     db.exec('PRAGMA journal_mode=DELETE;PRAGMA synchronous=FULL;PRAGMA busy_timeout=2000')
     if(db.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('The file is damaged')
     db.exec(schema)
     moveIds(db)
     fs.chmodSync(file,0o600)
     return db
   }catch(e){db.close();throw e}
 }
 try{return {db:open()}}catch(e){
   console.error('The member file could not be opened: '+e.message)
   const [backup]=backups(dir)
   if(fs.existsSync(file))fs.renameSync(file,file+'.damaged-'+Date.now())
   fs.rmSync(file+'-journal',{force:true})
   if(!backup)throw e
   fs.copyFileSync(path.join(dir,backup),file)
   return {db:open(),restored:backup}
 }
}
const backups=dir=>fs.readdirSync(dir).filter(name=>/^backup-\d{4}-\d\d-\d\d\.db$/.test(name)).sort().reverse()
const today=(at=Date.now())=>new Date(at).toISOString().slice(0,10)

// `dir` is null when the server has nowhere to keep things. The game then runs
// without accounts and with everything open.
function createMembers(dir,{now=Date.now}={}){
 let db=null,failed=null
 if(dir)try{
   const opened=openFile(dir)
   db=opened.db
   if(opened.restored)log('Ridgeline','The member file was damaged. It was put back from '+opened.restored)
 }catch(e){failed=e.message;db=null}
 else failed='There is no folder to keep accounts in.'
 const cache=new Map()
 const sql=text=>{if(!cache.has(text))cache.set(text,db.prepare(text));return cache.get(text)}
 const get=(text,...values)=>sql(text).get(...values),all=(text,...values)=>sql(text).all(...values),run=(text,...values)=>sql(text).run(...values)
 function together(work){
   db.exec('BEGIN IMMEDIATE')
   try{const out=work();db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}
 }
 function log(who,what){db?.prepare('INSERT INTO log(at,who,what) VALUES(?,?,?)').run(Date.now(),who,what)}
 // Told about any change to locks, prices or what a member owns. Null means everyone.
 let listener=()=>{}
 const changed=(member=null)=>listener(member)

 // ---- Settings ----
 const settings={...defaults}
 if(db)for(const {key,value} of db.prepare('SELECT key,value FROM settings').all())if(key in defaults)settings[key]=value
 function set(key,value){
   if(!(key in defaults))throw Error('Unknown setting')
   settings[key]=String(value)
   run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key,settings[key])
   changed()
 }

 // ---- Content and packs ----
 let states=new Map(),packs=[]
 function reload(){
   if(!db)return
   states=new Map(db.prepare('SELECT item,state FROM content').all().map(r=>[r.item,r.state]))
   packs=db.prepare('SELECT * FROM packs WHERE removed=0 ORDER BY created').all().map(p=>({...p,items:JSON.parse(p.items).filter(key=>!itemOf(key)?.retired),active:!!p.active}))
 }
 reload()
 // What has to stay free is free, even if it was marked otherwise before.
 const stateOf=key=>ALWAYS_FREE.includes(key)?'free':states.get(key)??'free'
 // Null when the change is fine, else why not.
 function stateProblem(key,state){
   const item=itemOf(key)
   if(!item||item.retired||!['free','member','paid','hidden'].includes(state))return 'Unknown item.'
   if(state==='free')return null
   if(ALWAYS_FREE.includes(key))return item.name+' has to stay free. The game starts with it.'
   if(item.kind==='course'&&state==='hidden')return 'Courses cannot be hidden, because the race cups run on them.'
   const cup=cups.find(c=>c.cars.includes(item.index)&&!c.cars.some(car=>car!==item.index&&stateOf(catalog.find(i=>i.kind==='vehicle'&&i.index===car).key)==='free'))
   if(cup)return 'The '+cup.name+' needs at least one free vehicle, and '+item.name+' is the last one.'
   return null
 }
 function setState(key,state){
   const problem=stateProblem(key,state)
   if(problem)return problem
   run('INSERT INTO content(item,state) VALUES(?,?) ON CONFLICT(item) DO UPDATE SET state=excluded.state',key,state)
   reload();changed()
   return null
 }
 function savePack({id,name,about,price,items,active}){
   name=typeof name==='string'?name.trim().slice(0,60):'';about=typeof about==='string'?about.trim().slice(0,300):''
   if(!name)return 'Give the pack a name.'
   if(!Number.isInteger(price)||price<100||price>50000)return 'Set a price from 1 to 500.'
   if(!Array.isArray(items)||!items.length||!items.every(itemOf))return 'Pick at least one vehicle or course.'
   items=[...new Set(items)]
   if(id){
     if(!packs.some(p=>p.id===id))return 'That pack is gone.'
     run('UPDATE packs SET name=?,about=?,price=?,items=?,active=? WHERE id=?',name,about,price,JSON.stringify(items),+!!active,id)
   }else run('INSERT INTO packs(id,name,about,price,items,active,created) VALUES(?,?,?,?,?,?,?)',newId(),name,about,price,JSON.stringify(items),+!!active,now())
   reload();changed()
   return null
 }
 // The packs from Alex's plan, once, for the owner to look at. Not on sale.
 if(db){
   // Those with vehicles that are not in the game yet wait for them.
   const made=settings.drafts.split(',').filter(Boolean)
   for(const {also,...pack} of drafts){
     if(made.includes(pack.name)||!pack.items.every(itemOf))continue
     if(!db.prepare('SELECT id FROM packs WHERE name=?').get(pack.name))savePack({...pack,active:false})
     // A big pack that nobody has touched yet grows with it.
     const big=also&&packs.find(p=>p.name===also.name&&!p.active&&p.price===also.was)
     if(big)savePack({...big,price:also.price,items:[...big.items,...pack.items]})
     made.push(pack.name)
   }
   if(made.join()!==settings.drafts)set('drafts',made.join())
 }
 // Marks everything the way the plan suggests. What the plan does not name stays as it is.
 function usePlan(){
   const left=[]
   for(const [state,keys] of Object.entries(suggested))for(const key of keys)if(itemOf(key)&&setState(key,state))left.push(itemOf(key).name)
   return left
 }
 function removePack(id){run('UPDATE packs SET removed=1,active=0 WHERE id=?',id);reload();changed()}

 // ---- What a member may use ----
 const member=id=>id?get('SELECT * FROM members WHERE id=? AND deleted IS NULL',id)??null:null
 // Practice purchases count only for testers.
 function owned(m){
   const keys=new Set(),owns=new Set()
   if(m)for(const g of all('SELECT g.pack,g.items,p.live FROM grants g LEFT JOIN purchases p ON p.id=g.purchase WHERE g.member=?',m.id)){
     if(g.live===0&&!m.tester)continue
     for(const key of JSON.parse(g.items))keys.add(key)
     if(g.pack){
       owns.add(g.pack)
       // Something added to a pack later belongs to those who bought it before.
       for(const key of packs.find(p=>p.id===g.pack)?.items??[])keys.add(key)
     }
   }
   return {keys,packs:owns}
 }
 // `preview` is a browser that asked to see the game as it is with locks on.
 const selling=(m,preview=false)=>settings.mode==='on'||settings.mode==='test'&&(!!m?.tester||preview)
 function access(m,preview){
   const {keys}=owned(m),locked=[],hidden=[]
   if(db)for(const {key} of catalog){
     const state=stateOf(key)
     if(state==='hidden')hidden.push(key)
     else if((state==='paid'&&!keys.has(key)||state==='member'&&!m)&&selling(m,preview))locked.push(key)
   }
   return {locked,hidden}
 }

 // ---- Accounts ----
 // Player names belong to one member each. Where older accounts share one, the first keeps it.
 const nameKey=name=>(driverName(name)??'').toLowerCase()
 const names=new Map()
 function readNames(){
   names.clear()
   for(const {id,name} of db.prepare('SELECT id,name FROM members WHERE deleted IS NULL ORDER BY created').all())if(!names.has(nameKey(name)))names.set(nameKey(name),id)
 }
 if(db)readNames()
 const nameTaken=(name,id=null)=>names.has(nameKey(name))&&names.get(nameKey(name))!==id
 const refuse=(message,status=400)=>Object.assign(Error(message),{status,plain:true})
 // An emailed code is enough to join. Those accounts have no password.
 function join({email,name}){
   const address=cleanEmail(email),shown=driverName(name)
   if(!address)throw refuse('Check the email address.')
   if(!shown)throw refuse('Type a name first.')
   if(settings.signups!=='1')throw refuse('New accounts are closed right now.',403)
   if(byEmail(address))throw refuse('This email already has an account. Sign in instead.',409)
   if(nameTaken(shown))throw refuse('Another member has that name. Pick another one.',409)
   const id=newId()
   run('INSERT INTO members(id,email,name,verified,created,seen) VALUES(?,?,?,1,?,?)',id,address,shown,now(),now())
   readNames()
   return member(id)
 }
 async function signUp({email,password,name}){
   const address=cleanEmail(email),shown=driverName(name)
   if(!address)throw refuse('Check the email address.')
   const weak=passwordProblem(password,address)
   if(weak)throw refuse(weak)
   if(!shown)throw refuse('Type a name first.')
   if(settings.signups!=='1')throw refuse('New accounts are closed right now.',403)
   const taken=()=>get('SELECT id FROM members WHERE email=?',address)
   if(taken())throw refuse('This email already has an account. Sign in instead.',409)
   if(nameTaken(shown))throw refuse('Another member has that name. Pick another one.',409)
   const hash=await hashPassword(password),id=newId()
   if(taken())throw refuse('This email already has an account. Sign in instead.',409)
   if(nameTaken(shown))throw refuse('Another member has that name. Pick another one.',409)
   run('INSERT INTO members(id,email,name,hash,created,seen) VALUES(?,?,?,?,?,?)',id,address,shown,hash,now(),now())
   readNames()
   return member(id)
 }
 async function signIn({email,password}){
   const address=cleanEmail(email),m=address&&get('SELECT * FROM members WHERE email=? AND deleted IS NULL',address)
   const right=await checkPassword(typeof password==='string'?password.slice(0,200):'',m?.hash??await nobody)
   if(!m||!right)throw refuse('That email and password do not match.',401)
   if(m.blocked)throw refuse('This account is blocked.'+(settings.contact?' Write to '+settings.contact+'.':''),403)
   return member(m.id)
 }
 async function samePassword(m,password){return !!m.hash&&checkPassword(typeof password==='string'?password.slice(0,200):'',m.hash)}
 async function setPassword(id,password){
   const m=member(id),weak=passwordProblem(password,m?.email??'')
   if(!m)throw refuse('That account is gone.')
   if(weak)throw refuse(weak)
   const hash=await hashPassword(password)
   // Whoever else was signed in is out, and an old code is no use.
   together(()=>{
     run('UPDATE members SET hash=? WHERE id=?',hash,id)
     run('DELETE FROM sessions WHERE member=?',id)
     run('DELETE FROM codes WHERE member=?',id)
   })
   changed(id)
 }
 function startSession(id){
   const token=randomBytes(32).toString('base64url')
   run('INSERT INTO sessions(token,member,created,seen) VALUES(?,?,?,?)',digest(token),id,now(),now())
   run('UPDATE members SET seen=? WHERE id=?',now(),id)
   return token
 }
 function session(token){
   if(!db||typeof token!=='string'||!/^[\w-]{43}$/.test(token))return null
   const key=digest(token),row=get('SELECT member,seen FROM sessions WHERE token=?',key)
   if(!row||row.seen<now()-SESSION)return null
   const m=member(row.member)
   if(!m||m.blocked)return null
   if(row.seen<now()-DAY/4){
     run('UPDATE sessions SET seen=? WHERE token=?',now(),key)
     run('UPDATE members SET seen=? WHERE id=?',now(),m.id)
   }
   return m
 }
 const endSession=token=>{if(typeof token==='string')run('DELETE FROM sessions WHERE token=?',digest(token))}
 function endSessions(id){run('DELETE FROM sessions WHERE member=?',id);changed(id)}
 // A code to type in, from an email or from the owner. Five tries.
 function newCode(id,kind,{minutes=15,long=false}={}){
   const letters='BCDFGHJKLMNPQRSTVWXZ'
   const code=long?Array.from({length:10},()=>letters[randomInt(letters.length)]).join(''):String(randomInt(1e6)).padStart(6,'0')
   run('INSERT INTO codes(member,kind,hash,tries,expires) VALUES(?,?,?,5,?) ON CONFLICT(member,kind) DO UPDATE SET hash=excluded.hash,tries=5,expires=excluded.expires',id,kind,digest(id+kind+code),now()+minutes*60000)
   return code
 }
 function useCode(id,kind,code){
   const row=get('SELECT * FROM codes WHERE member=? AND kind=?',id,kind)
   if(!row||row.expires<now()||row.tries<1)return false
   const typed=String(code??'').toUpperCase().replace(/[^A-Z0-9]/g,'')
   if(!timingSafeEqual(Buffer.from(digest(id+kind+typed)),Buffer.from(row.hash))){
     run('UPDATE codes SET tries=tries-1 WHERE member=? AND kind=?',id,kind)
     return false
   }
   run('DELETE FROM codes WHERE member=? AND kind=?',id,kind)
   return true
 }
 const verify=id=>{run('UPDATE members SET verified=1 WHERE id=?',id);changed(id)}
 const byEmail=email=>{const address=cleanEmail(email);return address?get('SELECT * FROM members WHERE email=? AND deleted IS NULL',address)??null:null}
 function rename(id,value){
   const name=driverName(value)
   if(!name)return false
   if(nameTaken(name,id))throw refuse('Another member has that name. Pick another one.',409)
   run('UPDATE members SET name=? WHERE id=?',name,id);readNames()
   return true
 }
 // Sales records have to be kept for the books, without who it was.
 function remove(id){
   together(()=>{
     run("UPDATE members SET email=NULL,name='Deleted account',hash=NULL,verified=0,tester=0,note='',deleted=? WHERE id=?",now(),id)
     for(const table of ['sessions','codes','grants','saves'])run('DELETE FROM '+table+' WHERE member=?',id)
     run('UPDATE reports SET member=NULL WHERE member=?',id)
     run("UPDATE purchases SET url=NULL WHERE member=?",id)
     run("UPDATE purchases SET status='cancelled' WHERE member=? AND status='pending'",id)
   })
   readNames();changed(id)
 }
 // ---- Builds, best times and settings of a member ----
 // Keeps what a device sends and answers with what it has not seen. A device
 // that is new to the account never overwrites what the account has.
 function save(id,{since=0,items={}}){
   items=Object.fromEntries(Object.entries(items).map(([key,value])=>[currentKey(key),currentValue(key,value)]))
   const stored=new Map(all('SELECT key,value,rev FROM saves WHERE member=?',id).map(r=>[r.key,r]))
   let rev=Math.max(0,...[...stored.values()].map(r=>r.rev))
   const changes=[]
   for(const [key,value] of Object.entries(items)){
     if(!savable(key,value)||!stored.has(key)&&stored.size>=MAX_SAVES)continue
     const old=stored.get(key),next=old?merge(key,old.value,value,!since):value
     if(old?.value===next)continue
     stored.set(key,{key,value:next,rev:++rev});changes.push(key)
   }
   if(changes.length)together(()=>{for(const key of changes){const r=stored.get(key);run('INSERT INTO saves(member,key,value,rev) VALUES(?,?,?,?) ON CONFLICT(member,key) DO UPDATE SET value=excluded.value,rev=excluded.rev',id,key,r.value,r.rev)}})
   return {rev,items:Object.fromEntries([...stored.values()].filter(r=>(r.rev>since||r.key in items)&&items[r.key]!==r.value).map(r=>[r.key,r.value]))}
 }
 const purchasesOf=id=>all('SELECT id,pack_name AS pack,amount,tax,currency,live,status,created,paid FROM purchases WHERE member=? ORDER BY created DESC',id)
 function everything(m){
   return {account:{email:m.email,name:m.name,emailConfirmed:!!m.verified,created:new Date(m.created).toISOString(),lastSeen:new Date(m.seen).toISOString()},
     signedInOn:all('SELECT created,seen FROM sessions WHERE member=?',m.id).map(s=>({since:new Date(s.created).toISOString(),lastUsed:new Date(s.seen).toISOString()})),
     saved:Object.fromEntries(all('SELECT key,value FROM saves WHERE member=?',m.id).map(r=>[r.key,r.value])),
     unlocked:[...owned(m).keys].map(key=>itemOf(key)?.name??key),
     purchases:purchasesOf(m.id).map(p=>({...p,live:!!p.live,created:new Date(p.created).toISOString(),paid:p.paid?new Date(p.paid).toISOString():null}))}
 }

 // ---- Sales ----
 const purchase=id=>get('SELECT * FROM purchases WHERE id=?',id)??null
 function newPurchase(m,pack,live){
   const id=newId()
   run("INSERT INTO purchases(id,member,pack,pack_name,items,amount,currency,live,status,created) VALUES(?,?,?,?,?,?,?,?,'pending',?)",
     id,m.id,pack.id,pack.name,JSON.stringify(pack.items),pack.price,settings.currency,+live,now())
   return purchase(id)
 }
 const openPurchase=(m,pack,live)=>get("SELECT * FROM purchases WHERE member=? AND pack=? AND live=? AND status='pending' AND amount=? AND currency=? AND url IS NOT NULL AND created>?",m.id,pack.id,+live,pack.price,settings.currency,now()-50*60000)??null
 const attach=(id,session,url)=>run('UPDATE purchases SET session=?,url=? WHERE id=?',session,url,id)
 // Paid is final once: a second notice about the same payment changes nothing.
 function settle(id,{payment,amount,tax=0}){
   const done=together(()=>{
     const p=purchase(id)
     if(!p||!['pending','cancelled'].includes(p.status))return null
     run("UPDATE purchases SET status='paid',paid=?,payment=?,amount=?,tax=?,url=NULL,checked=? WHERE id=?",now(),payment??null,amount??p.amount,tax,now(),id)
     run('INSERT INTO grants(id,member,pack,items,purchase,created) VALUES(?,?,?,?,?,?) ON CONFLICT(purchase) DO NOTHING',newId(),p.member,p.pack,p.items,id,now())
     return p
   })
   if(done)changed(done.member)
   return !!done
 }
 function closePurchase(id,status){
   const p=purchase(id)
   if(!p||p.status===status)return false
   together(()=>{
     run('UPDATE purchases SET status=?,url=NULL WHERE id=?',status,id)
     run('DELETE FROM grants WHERE purchase=?',id)
   })
   if(p.status==='paid')changed(p.member)
   return true
 }
 const marked=id=>run('UPDATE purchases SET checked=? WHERE id=?',now(),id)

 // ---- Gifts ----
 function give(id,{pack,item}){
   const p=pack&&packs.find(p=>p.id===pack)
   if(!member(id)||!p&&!itemOf(item))return false
   run('INSERT INTO grants(id,member,pack,items,created) VALUES(?,?,?,?,?)',newId(),id,p?.id??null,JSON.stringify(p?p.items:[item]),now())
   changed(id)
   return true
 }
 function takeBack(id,grant){
   run('DELETE FROM grants WHERE id=? AND member=?',grant,id);changed(id)
 }
 const grantsOf=id=>all('SELECT g.*,p.live,p.pack_name FROM grants g LEFT JOIN purchases p ON p.id=g.purchase WHERE g.member=? ORDER BY g.created',id)
   .map(g=>({id:g.id,created:g.created,bought:!!g.purchase,practice:g.live===0,name:g.pack?packs.find(p=>p.id===g.pack)?.name??g.pack_name??'A removed pack':JSON.parse(g.items).map(key=>itemOf(key)?.name??key).join(', ')}))

 // ---- Counting, without who ----
 let tally=new Map()
 function count(kind,id='all',n=1){
   if(!db)return
   const key=today(now())+'|'+kind+'|'+id
   tally.set(key,(tally.get(key)??0)+n)
 }
 function flush(){
   if(!db||!tally.size)return
   const list=tally
   tally=new Map()
   together(()=>{for(const [key,n] of list)run('INSERT INTO counts(day,kind,id,n) VALUES(?,?,?,?) ON CONFLICT(day,kind,id) DO UPDATE SET n=n+excluded.n',...key.split('|'),n)})
 }
 function tidy(){
   if(!db)return
   flush()
   run('DELETE FROM sessions WHERE seen<?',now()-SESSION)
   run('DELETE FROM codes WHERE expires<?',now())
   run('DELETE FROM reports WHERE at<?',now()-90*DAY)
   run('DELETE FROM log WHERE at<?',now()-2*365*DAY)
   run('DELETE FROM counts WHERE day<?',today(now()-2*365*DAY))
   const name='backup-'+today(now())+'.db',file=path.join(dir,name)
   if(!fs.existsSync(file)){
     db.prepare('VACUUM INTO ?').run(file+'.new')
     fs.renameSync(file+'.new',file)
   }
   for(const old of backups(dir).slice(BACKUPS))fs.unlinkSync(path.join(dir,old))
 }
 return {ok:!!db,failed,settings,set,log,get,all,run,together,flush,tidy,count,
   onChange(run){listener=run},changed,
   get packs(){return packs},stateOf,setState,stateProblem,savePack,removePack,
   member,owned,access,selling,signUp,signIn,samePassword,setPassword,startSession,session,endSession,endSessions,newCode,useCode,verify,byEmail,join,nameTaken,save,usePlan,rename,remove,everything,refuse,
   purchase,purchasesOf,newPurchase,openPurchase,attach,settle,closePurchase,marked,give,takeBack,grantsOf,
   backups:()=>dir?backups(dir):[],close(){flush();db?.close();db=null}}
}
module.exports={createMembers,cleanEmail,passwordProblem,currencies,modes,DAY}
