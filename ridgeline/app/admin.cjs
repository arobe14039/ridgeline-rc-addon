// The owner's control room, for Home Assistant's sidebar. It has its own port that
// is not opened to the network: only Home Assistant's gate can reach it, and it
// says who is asking. The first person to open it owns it and lets others in.
const http=require('http'),fs=require('fs')
const {catalog,itemOf,ALWAYS_FREE}=require('./catalog.js')
const {cups}=require('./race.js')
const {cleanEmail,currencies,modes,DAY}=require('./members.cjs')
const {rights,levels}=require('./rights.cjs')
const {drafts}=require('./legal.cjs')
const {suggested}=require('./plan.cjs')
const GATE=process.env.RC_ADMIN_FROM||'172.30.32.2'
const PAGE=50
// The race-only tracks are not for sale, so the catalog does not list them.
const courseName=index=>catalog.find(i=>i.kind==='course'&&i.index===index)?.name??cups.flatMap(c=>c.races).find(r=>r.course===index)?.name??'Another course'
const plain=text=>Object.assign(Error(text),{plain:true})
const day=at=>new Date(at).toISOString().slice(0,10)
// Text that a spreadsheet would run as a formula is made harmless.
const csv=rows=>rows.map(row=>row.map(v=>{const text=String(v??'');return '"'+(/^[=+\-@\t\r]/.test(text)?"'":'')+text.replaceAll('"','""')+'"'}).join(',')).join('\r\n')
function openAdmin({manners,keepOut,members,payments,mail,times,newTimes,rooms,hub,pictures,reset}){
 const port=process.env.RC_ADMIN_PORT||(fs.existsSync((process.env.RC_DATA??'/data')+'/options.json')?8099:null)
 if(!port)return null
 const files={'':['admin.html','text/html; charset=utf-8'],'admin.js':['admin.js','text/javascript']}
 for(const name of Object.keys(files))files[name][0]=fs.readFileSync(__dirname+'/'+files[name][0])
 if(reset&&members.ok){members.run('DELETE FROM staff');members.log('Home Assistant','Reset who may open the control room')}
 const {settings}=members

 // ---- Who is asking ----
 function staff(req){
   const id=String(req.headers['x-remote-user-id']??'').slice(0,64)
   if(!id)return null
   let name=String(req.headers['x-remote-user-display-name']||req.headers['x-remote-user-name']||'Someone')
   // Header bytes arrive one by one. Names can have accents.
   try{name=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.from(name,'latin1'))}catch{}
   name=name.slice(0,60)
   const t=Date.now(),known=members.get('SELECT * FROM staff WHERE id=?',id)
   if(known){
     if(known.seen<t-60000||known.name!==name)members.run('UPDATE staff SET name=?,seen=? WHERE id=?',name,t,id)
     return {...known,name}
   }
   const role=members.get("SELECT id FROM staff WHERE role='owner'")?'waiting':'owner'
   members.run('INSERT INTO staff(id,name,role,seen) VALUES(?,?,?,?)',id,name,role,t)
   if(role==='owner')members.log(name,'Opened the control room first and owns it now')
   return {id,name,role,seen:t}
 }

 // ---- What has to be in place before selling ----
 function checklist(){
   const paid=catalog.filter(i=>members.stateOf(i.key)==='paid'),active=members.packs.filter(p=>p.active),loose=paid.filter(i=>!active.some(p=>p.items.includes(i.key)))
   const list=[
     ['content','Choose what costs money',paid.length>0,paid.length?paid.length+(paid.length===1?' item is':' items are')+' marked For sale.':'Mark at least one vehicle or course For sale.','content',true],
     ['packs','Put it in a pack with a price',paid.length>0&&!loose.length,loose.length?'Not in any pack on sale: '+loose.map(i=>i.name).join(', ')+'.':paid.length?'Everything For sale is in a pack.':'Do this after the first step.','packs',true],
     ['address','Set the game’s web address',/^https:\/\//.test(settings.address),settings.address?/^https:/.test(settings.address)?settings.address:'Real payments need an address that starts with https.':'Players come back here after paying.','settings'],
     ['payments','Connect Stripe',payments.live,payments.live?'A live key is set.':payments.kind==='test'?'A practice key is set. Real sales need the live key.':payments.kind==='wrong'?'The key does not look like a Stripe secret key.':'Add your key in Home Assistant, on the add-on’s Configuration tab.','settings'],
     ['mail','Connect email',mail.ready,mail.ready?'Codes are sent from '+mail.from+'.':'Players need it to confirm their address and reset a password.','settings'],
     ['owner','Say who runs the game',!!(settings.owner&&settings.contact),settings.owner&&settings.contact?settings.owner+', '+settings.contact:'Your name or company and a contact address appear in the terms.','settings'],
     ['terms','Have the terms and privacy text checked',!!settings.termsReviewed,settings.termsReviewed?'Marked as checked on '+settings.termsReviewed+'.':'The drafts are a start. A lawyer should read them first.','settings'],
     ['rights','Have the brand rights checked',!!settings.rightsReviewed,settings.rightsReviewed?'Marked as checked on '+settings.rightsReviewed+'.':'See the notes on each vehicle under Content.','content']
   ]
   return list.map(([key,title,done,detail,where,early])=>({key,title,done,detail,where,early:!!early}))
 }
 const series=(rows,days)=>{
   const found=new Map(rows.map(r=>[r.day,r.n])),t=Date.now()
   return Array.from({length:days},(_,i)=>{const d=day(t-(days-1-i)*DAY);return [d,found.get(d)??0]})
 }
 const counted=(kind,days)=>series(members.all('SELECT day,SUM(n) AS n FROM counts WHERE kind=? AND day>? GROUP BY day',kind,day(Date.now()-days*DAY)),days)
 const plays=()=>Object.fromEntries(members.all("SELECT id,SUM(n) AS n FROM counts WHERE kind IN ('vehicle','course') AND day>? GROUP BY kind,id",day(Date.now()-30*DAY)).map(r=>[r.id,r.n]))
 const income=since=>members.get("SELECT COUNT(*) AS n,COALESCE(SUM(amount-tax),0) AS total FROM purchases WHERE live=1 AND status='paid' AND currency=? AND paid>?",settings.currency,since)
 const live=()=>[...rooms].filter(([,r])=>r.drivers.size).map(([key,r])=>({name:r.mode==='race'?r.name==='Unnamed lobby'?'Race':r.name:r.name,code:r.code,open:!!r.listed,race:r.mode==='race',course:courseName(r.course),
   drivers:[...r.drivers].map(s=>({name:s.name,member:s.member??null,vehicle:catalog.find(i=>i.kind==='vehicle'&&i.index===s.driving)?.name??''}))})).sort((a,b)=>b.drivers.length-a.drivers.length)
 const row=m=>({id:m.id,email:m.email,name:m.name,verified:!!m.verified,tester:!!m.tester,blocked:!!m.blocked,created:m.created,seen:m.seen})
 const saleRow=p=>({id:p.id,member:p.member,who:p.email??'Deleted account',pack:p.pack_name,amount:p.amount,tax:p.tax,currency:p.currency,live:!!p.live,status:p.status,created:p.created,paid:p.paid})
 const sales="SELECT p.*,m.email FROM purchases p LEFT JOIN members m ON m.id=p.member WHERE p.status NOT IN ('pending','cancelled')"

 const views={
   overview(){
     members.flush()
     const t=Date.now()
     return {address:settings.address,members:members.get('SELECT COUNT(*) AS n FROM members WHERE deleted IS NULL').n,fresh:members.get('SELECT COUNT(*) AS n FROM members WHERE deleted IS NULL AND created>?',t-7*DAY).n,
       playing:live().reduce((n,r)=>n+r.drivers.length,0),month:income(t-30*DAY),total:income(0),currency:settings.currency,checklist:checklist(),
       visits:counted('visit',30),joined:series(members.all("SELECT strftime('%Y-%m-%d',created/1000,'unixepoch') AS day,COUNT(*) AS n FROM members WHERE created>? GROUP BY day",t-30*DAY),30),
       plays:(n=>catalog.map(i=>({name:i.name,kind:i.kind,n:n[i.key]??0})))(plays()).sort((a,b)=>b.n-a.n)}
   },
   members({q='',page=0,only=''}){
     const text='%'+String(q).trim().replace(/[\\%_]/g,'\\$&')+'%',where="deleted IS NULL AND (email LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\')"+({buyers:" AND id IN (SELECT member FROM purchases WHERE status='paid' AND live=1)",testers:' AND tester=1',blocked:' AND blocked=1'}[only]??'')
     return {total:members.get('SELECT COUNT(*) AS n FROM members WHERE '+where,text,text).n,size:PAGE,list:members.all('SELECT * FROM members WHERE '+where+' ORDER BY created DESC LIMIT ? OFFSET ?',text,text,PAGE,Math.max(0,+page||0)*PAGE).map(row)}
   },
   member({id}){
     const m=members.member(id)
     if(!m)throw plain('That account is gone.')
     return {...row(m),note:m.note,devices:members.get('SELECT COUNT(*) AS n FROM sessions WHERE member=?',m.id).n,owns:members.grantsOf(m.id),purchases:members.purchasesOf(m.id).filter(p=>p.status!=='cancelled').map(p=>({...p,live:!!p.live}))}
   },
   content(){
     members.flush()
     const n=plays()
     return {plan:Object.fromEntries(Object.entries(suggested).map(([state,keys])=>[state,keys.map(key=>itemOf(key)?.name).filter(Boolean)])),items:catalog.map(i=>({key:i.key,kind:i.kind,name:i.name,picture:i.picture,state:members.stateOf(i.key),fixed:ALWAYS_FREE.includes(i.key),plays:n[i.key]??0,packs:members.packs.filter(p=>p.active&&p.items.includes(i.key)).map(p=>p.name),
       rights:[rights[i.key]?.[0]??'check',levels[rights[i.key]?.[0]??'check'],rights[i.key]?.[1]??'Not looked at yet.']}))}
   },
   packs(){
     const sold=Object.fromEntries(members.all("SELECT pack,COUNT(*) AS n FROM purchases WHERE status='paid' AND live=1 GROUP BY pack").map(r=>[r.pack,r.n]))
     return {packs:members.packs.map(p=>({...p,sold:sold[p.id]??0})),items:catalog.map(i=>({key:i.key,name:i.name,kind:i.kind,picture:i.picture,state:members.stateOf(i.key)})),currency:settings.currency}
   },
   sales:({page=0})=>({total:members.get("SELECT COUNT(*) AS n FROM purchases WHERE status NOT IN ('pending','cancelled')").n,size:PAGE,kind:payments.kind,list:members.all(sales+' ORDER BY p.paid DESC LIMIT ? OFFSET ?',PAGE,Math.max(0,+page||0)*PAGE).map(saleRow)}),
   live:()=>({rooms:live()}),
   reports:()=>manners.list(),
   times:()=>({list:times.all().map(e=>({...e,vehicle:itemOf('vehicle:'+e.vehicle)?.name??e.vehicle,course:courseName(e.course)}))}),
   settings:(q,me)=>({...settings,currencies,drafts,payments:payments.kind,hears:payments.hears,mail:mail.ready?mail.from:null,backups:members.backups(),me:me.id,
     sold:!!members.get("SELECT id FROM purchases WHERE status NOT IN ('pending','cancelled') LIMIT 1"),staff:members.all('SELECT * FROM staff ORDER BY role DESC,name')}),
   log:()=>({list:members.all('SELECT at,who,what FROM log ORDER BY id DESC LIMIT 200')})
 }
 const need=id=>members.member(id)??(()=>{throw plain('That account is gone.')})()
 const text=(value,most)=>typeof value==='string'?value.trim().slice(0,most):''
 // Each returns what goes in the activity list, or nothing.
 const actions={
   async mode({mode}){
     if(!modes.includes(mode))throw plain('Unknown choice.')
     const open=checklist().filter(c=>!c.done&&(mode==='on'||mode==='test'&&c.early))
     if(open.length)throw plain('First finish: '+open.map(c=>c.title.toLowerCase()).join(', ')+'.')
     members.set('mode',mode)
     return {off:'Turned locks off. Everything is free',test:'Turned locks on for testers only',on:'Turned locks on for everyone'}[mode]
   },
   async content({key,state}){
     const problem=members.setState(key,state)
     if(problem)throw plain(problem)
     return itemOf(key).name+' is now '+{free:'free',member:'free with an account',paid:'for sale',hidden:'hidden'}[state]
   },
   async plan(){
     const left=members.usePlan()
     return 'Used the suggested split'+(left.length?'. Not changed: '+left.join(', '):'')
   },
   async pack(body){
     const problem=members.savePack(body)
     if(problem)throw plain(problem)
     return (body.id?'Changed':'Made')+' the pack '+text(body.name,60)
   },
   async removePack({id}){const p=members.packs.find(p=>p.id===id);if(!p)throw plain('That pack is gone.');members.removePack(id);return 'Removed the pack '+p.name},
   async give({id,pack,item}){
     const m=need(id)
     if(!members.give(id,{pack,item}))throw plain('Pick what to give.')
     return 'Gave '+m.email+' '+(members.packs.find(p=>p.id===pack)?.name??itemOf(item)?.name)
   },
   async takeBack({id,grant}){
     const m=need(id),g=members.grantsOf(id).find(g=>g.id===grant)
     if(!g)throw plain('That is gone already.')
     members.takeBack(id,grant)
     return 'Took '+g.name+' back from '+m.email
   },
   async edit({id,email,name,note,verified,tester,blocked}){
     const m=need(id),address=cleanEmail(email)
     if(!address)throw plain('Check the email address.')
     if(members.get('SELECT id FROM members WHERE email=? AND id<>?',address,id))throw plain('Another account uses that email address.')
     if(!members.rename(id,name))throw plain('Type a player name.')
     members.run('UPDATE members SET email=?,note=?,verified=?,tester=?,blocked=? WHERE id=?',address,text(note,1000),+(address===m.email&&!!verified),+!!tester,+!!blocked,id)
     // A changed address or a block ends every sign-in. This also updates the game.
     if(address!==m.email||blocked)members.run('DELETE FROM codes WHERE member=?',id),members.endSessions(id)
     else members.changed(id)
     const did=[address!==m.email&&'email',!!tester!==!!m.tester&&(tester?'now a tester':'no longer a tester'),!!blocked!==!!m.blocked&&(blocked?'blocked':'unblocked')].filter(Boolean)
     return 'Changed '+address+(did.length?': '+did.join(', '):'')
   },
   async resetCode({id}){
     const m=need(id)
     return {say:'Made a password reset code for '+m.email,code:members.newCode(id,'help',{minutes:1440,long:true})}
   },
   async signOut({id}){const m=need(id);members.endSessions(id);return 'Signed '+m.email+' out everywhere'},
   async remove({id}){const m=need(id);members.remove(id);return 'Deleted the account '+m.email.replace(/^(.).*(@.*)$/,'$1…$2')},
   async refund({id}){
     const p=members.purchase(id)
     if(!p||p.status!=='paid')throw plain('This cannot be refunded.')
     if(payments.live!==!!p.live||!payments.ready)throw plain('The payment key does not match this sale.')
     await payments.refund(p).catch(e=>{throw plain(e.message)})
     members.closePurchase(id,'refunded')
     return 'Refunded '+p.pack_name+' to '+(members.member(p.member)?.email??'a deleted account')
   },
   async keepOut({print}){
     const name=manners.nameOf(print)
     if(!name)throw plain('That report is gone already.')
     manners.keepOut(print,name);keepOut(print)
     return 'Keeps '+name+' out of public lobbies'
   },
   async letIn({print}){
     const name=manners.nameOf(print)
     if(!name)throw plain('That player is let in already.')
     manners.letIn(print)
     return 'Lets '+name+' into public lobbies again'
   },
   async clearReports({print}){
     const name=manners.nameOf(print)
     manners.clear(print)
     return 'Cleared the reports about '+(name??'a player')
   },
   async removeTime({event,player}){if(!times.remove(event,player))throw plain('That time is gone already.');newTimes();return 'Removed a best time'},
   async settings(body){
     const next={}
     if('address' in body){
       let url=null
       const given=text(body.address,200)
       if(given)try{url=new URL(given)}catch{}
       if(given&&!/^https?:$/.test(url?.protocol))throw plain('The web address has to start with https:// or http://.')
       next.address=url?.origin??''
     }
     for(const [key,most] of [['owner',120],['law',600],['privacy',20000],['terms',20000]])if(key in body)next[key]=text(body[key],most)
     if('contact' in body){if(body.contact&&!cleanEmail(body.contact))throw plain('Check the contact address.');next.contact=body.contact?cleanEmail(body.contact):''}
     for(const key of ['signups','managed'])if(key in body)next[key]=body[key]?'1':'0'
     for(const key of ['termsReviewed','rightsReviewed'])if(key in body)next[key]=body[key]?day(Date.now()):''
     // New wording has to be read again.
     if(['privacy','terms'].some(key=>key in next&&next[key]!==settings[key])&&!('termsReviewed' in body))next.termsReviewed=''
     if('currency' in body){
       if(!currencies.includes(body.currency))throw plain('Unknown currency.')
       next.currency=body.currency
     }
     if('minAge' in body){const age=+body.minAge;if(!Number.isInteger(age)||age<13||age>18)throw plain('The lowest age can be 13 to 18.');next.minAge=age}
     for(const [key,value] of Object.entries(next))if(settings[key]!==String(value))members.set(key,value)
     return 'Changed settings'
   },
   async testMail(){
     if(!mail.ready)throw plain('Email is not set up yet.')
     if(!settings.contact)throw plain('Save a contact address first. The test goes there.')
     await mail.send(settings.contact,'Ridgeline RC test email','Email from your game works.\n').catch(e=>{throw plain('It could not be sent: '+e.message)})
     return 'Sent a test email to '+settings.contact
   },
   async testPayments(){
     if(!payments.ready)throw plain('No Stripe key is set yet.')
     await payments.test().catch(e=>{throw plain(e.message)})
     return 'Checked the Stripe key. It works'
   },
   async staff({id,allow},me){
     const who=members.get('SELECT * FROM staff WHERE id=?',id)
     if(me.role!=='owner')throw plain('Only the owner can do this.')
     if(!who||who.role==='owner')throw plain('This cannot be changed.')
     members.run('UPDATE staff SET role=? WHERE id=?',allow?'helper':'waiting',id)
     return (allow?'Let ':'No longer lets ')+who.name+' into the control room'
   }
 }
 const answer=(res,status,body)=>res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(body))
 const table=(res,name,rows)=>res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="'+name+'.csv"'}).end('\ufeff'+csv(rows))
 const when=at=>at?new Date(at).toISOString():''
 async function serve(req,res){
   res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')
   if((req.socket.remoteAddress??'').replace(/^::ffff:/,'')!==GATE)return res.writeHead(403).end()
   const url=new URL(req.url,'http://local'),path=url.pathname.replace(/^\/+/,''),query=Object.fromEntries(url.searchParams)
   if(Object.hasOwn(files,path)){
     const [data,type]=files[path]
     return res.writeHead(200,{'Content-Type':type,'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:"}).end(data)
   }
   if(path.startsWith('pictures/')){
     const data=/\.(webp|jpg)$/.test(path)&&pictures(path.slice(9))
     return data?res.writeHead(200,{'Content-Type':path.endsWith('.jpg')?'image/jpeg':'image/webp','Cache-Control':'max-age=3600'}).end(data):res.writeHead(404).end()
   }
   if(!path.startsWith('api/'))return res.writeHead(404).end()
   if(!members.ok)return answer(res,503,{error:'Accounts are off: '+members.failed})
   const me=staff(req),name=path.slice(4)
   if(!me)return answer(res,403,{error:'Home Assistant did not say who you are. Update Home Assistant, then open this page again.'})
   if(me.role==='waiting')return answer(res,403,{error:'Ask '+members.get("SELECT name FROM staff WHERE role='owner'").name+' to let you in, under Settings.'})
   if(req.method==='GET'){
     if(name==='members.csv'){
       members.log(me.name,'Downloaded the list of members')
       return table(res,'members',[['Email','Player name','Confirmed','Joined','Last here','Tester','Blocked'],...members.all('SELECT * FROM members WHERE deleted IS NULL ORDER BY created').map(m=>[m.email,m.name,m.verified?'yes':'no',when(m.created),when(m.seen),m.tester?'yes':'no',m.blocked?'yes':'no'])])
     }
     if(name==='sales.csv')return table(res,'sales',[['Date','Pack','Email','Paid','Tax in it','Currency','Status','Real money','Stripe payment'],...members.all(sales+' ORDER BY p.paid').map(p=>[when(p.paid),p.pack_name,p.email,(p.amount/100).toFixed(2),(p.tax/100).toFixed(2),p.currency.toUpperCase(),p.status,p.live?'yes':'no',p.payment])])
     if(!Object.hasOwn(views,name))return res.writeHead(404).end()
     return answer(res,200,{...views[name](query,me),mode:settings.mode,practice:payments.kind==='test'})
   }
   if(req.method!=='POST'||!/^application\/json\b/.test(req.headers['content-type']??'')||!Object.hasOwn(actions,name))return res.writeHead(405).end()
   const parts=[];let size=0
   for await(const part of req){size+=part.length;if(size>65536)return res.writeHead(413).end();parts.push(part)}
   const out=await actions[name](JSON.parse(Buffer.concat(parts)),me),say=out?.say??out
   members.log(me.name,say)
   answer(res,200,{done:say+'.',...out?.code&&{code:out.code}})
 }
 const server=http.createServer((req,res)=>serve(req,res).catch(e=>{
   if(!e.plain)console.error('Control room: '+e.stack)
   if(!res.headersSent)answer(res,400,{error:e.plain?e.message:'That did not work.'})
 }))
 server.on('error',e=>console.error('The control room could not open: '+e.message))
 server.listen(port,'0.0.0.0',()=>console.log('Control room ready for Home Assistant'))
 return server
}
module.exports={openAdmin,csv}
