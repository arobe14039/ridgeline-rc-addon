// What a player's browser may ask about its account. Everyone can play without
// one. `members` holds the rules, this file who is asking and how often.
const {itemOf,keyOf}=require('./catalog.js')
const {pageOf}=require('./legal.cjs')
const {cleanEmail}=require('./members.cjs')
const {driverName}=require('./times.cjs')
const {MAX_SAVE}=require('./saves.js')
const MINUTE=60000
const plain=(text,status=400)=>Object.assign(Error(text),{status,plain:true})
// So many times per stretch of time, for each name.
function limiter(){
 const seen=new Map()
 setInterval(()=>{const t=Date.now();for(const [key,times] of seen)if(times.at(-1)<t-60*MINUTE)seen.delete(key)},10*MINUTE).unref()
 const recent=(key,minutes)=>(seen.get(key)??[]).filter(t=>t>Date.now()-minutes*MINUTE)
 return {
   full:(key,most,minutes)=>recent(key,minutes).length>=most,
   note(key){seen.set(key,[...recent(key,60).slice(-300),Date.now()])},
   clear:key=>seen.delete(key)
 }
}
const cookieOf=req=>/(?:^|;\s*)rc_session=([\w-]{43})(?:;|$)/.exec(req.headers.cookie??'')?.[1]
// Behind a proxy on this network the visitor is the last address it added.
function visitor(req){
 const near=(req.socket.remoteAddress??'').replace(/^::ffff:/,''),passed=String(req.headers['x-forwarded-for']??'').split(',').at(-1).trim()
 return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd])/.test(near)&&passed||near
}
const previews=req=>/(?:^|;\s*)rc_preview=1(?:;|$)/.test(req.headers.cookie??'')
function createAccounts({members,mail,payments,adopt=()=>{}}){
 const limit=limiter(),passes=new Map()
 const who=req=>members.session(cookieOf(req))
 const cookie=(req,res,token)=>res.setHeader('Set-Cookie','rc_session='+(token??'')+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(token?90*86400:0)+(req.headers['x-forwarded-proto']==='https'||req.socket.encrypted?'; Secure':''))
 function guard(key,most,minutes,text='Too many tries. Wait a few minutes.'){
   if(limit.full(key,most,minutes))throw plain(text,429)
   limit.note(key)
 }
 // Real money only from a live key. Practice cards only for testers.
 const canBuy=m=>payments.ready&&members.settings.address&&members.selling(m)&&(payments.live||!!m?.tester)
 function state(m,preview){
   const {settings}=members,{locked,hidden}=members.access(m,preview),mine=members.owned(m),selling=members.selling(m,preview)
   let pass
   if(m){
     // Ties an open game connection to this account.
     pass=require('node:crypto').randomBytes(18).toString('base64url')
     passes.set(pass,{member:m.id,until:Date.now()+2*MINUTE})
     // The oldest come first.
     for(const [key,{until}] of passes){if(until>Date.now()&&passes.size<5000)break;passes.delete(key)}
   }
   return {accounts:members.ok,signups:members.ok&&settings.signups==='1',mail:mail.ready,contact:settings.contact,minAge:+settings.minAge,pass,
     // Locks are on for this player, so accounts are worth pointing out.
     live:selling,preview:!!preview&&settings.mode==='test',perks:m?[]:locked.filter(key=>members.stateOf(key)==='member'),
     member:m&&{id:m.id,password:!!m.hash,name:m.name,email:m.email,verified:!!m.verified,tester:!!m.tester,owned:[...mine.keys].filter(itemOf)},
     locked,hidden,store:selling&&{open:!!canBuy(m),practice:payments.kind==='test',currency:settings.currency,
       packs:members.packs.filter(p=>p.active).map(({id,name,about,price,items})=>({id,name,about,price,items:items.filter(key=>members.stateOf(key)!=='hidden'),owned:mine.packs.has(id)||items.every(key=>mine.keys.has(key))}))}}
 }
 const letters={
   verify:['Your Ridgeline RC code','Your code to confirm this email address is '],
   reset:['Reset your Ridgeline RC password','Your code to choose a new password is '],
   enter:['Your Ridgeline RC code','Your code to sign in is '],
   leave:['Delete your Ridgeline RC account','Your code to delete your account is ']
 }
 // Codes for an address that may not have an account yet.
 const newcomer=value=>{const email=cleanEmail(value);if(!email)throw plain('Check the email address.');return {id:'email:'+email,email}}
 function oldEnough(year){
   const age=new Date().getFullYear()-year
   if(!Number.isInteger(year)||age<0||age>120)throw plain('Type the year you were born.')
   // The year alone, so count from the end of it. It is not kept.
   if(age-1<+members.settings.minAge)throw plain('You cannot make an account yet, but you can play everything without one.',403)
 }
 const blocked=()=>plain('This account is blocked.'+(members.settings.contact?' Write to '+members.settings.contact+'.':''),403)
 async function sendCode(m,kind){
   guard('mail:'+m.id,4,60,'Too many codes were sent. Try again in an hour.')
   const code=members.newCode(m.id,kind)
   const [title,words]=letters[kind]
   await mail.send(m.email,title,words+code+'.\n\nIt works for 15 minutes. If you did not ask for it, you can ignore this email.\n')
     .catch(e=>{console.error('An email was not sent: '+e.message);throw plain('The email could not be sent. Try again later.',502)})
 }
 const needMember=m=>{if(!m)throw plain('Sign in first.',401);return m}
 // Looks at an unpaid purchase and unlocks it when the money is there.
 async function check(p){
   if(p.status!=='pending'||!p.session||payments.live!==!!p.live)return p.status
   const seen=await payments.look(p)
   if(seen.state==='paid')members.settle(p.id,seen)
   else if(seen.state==='over')members.closePurchase(p.id,'cancelled')
   return members.purchase(p.id).status
 }
 async function review(p){
   if(!p.payment||payments.live!==!!p.live)return
   const now=await payments.after(p)
   members.marked(p.id)
   if(now!=='paid'&&members.closePurchase(p.id,now))members.log('Stripe',(now==='refunded'?'Refund':'Payment dispute')+' on '+p.pack_name+'. Access was taken back.')
 }
 // A home server may never hear from Stripe, so it asks. Refunds and disputes
 // are looked for daily for four months.
 let sweeping=false
 async function sweep(){
   if(!members.ok||!payments.ready||sweeping)return
   sweeping=true
   try{
     const t=Date.now()
     for(const p of members.all("SELECT * FROM purchases WHERE status='pending' AND live=? AND created>?",+payments.live,t-3*86400000))await check(p).catch(e=>{if(e.status!==404)throw e;members.closePurchase(p.id,'cancelled')})
     for(const p of members.all("SELECT * FROM purchases WHERE status='paid' AND live=? AND paid>? AND checked<? ORDER BY checked LIMIT 20",+payments.live,t-120*86400000,t-86400000))await review(p)
   }catch(e){console.error('Payments could not be checked: '+e.message)}
   sweeping=false
 }
 const actions={
   // One way in for old and new players: a code by email, then a name if they are new.
   // It never says whether the address has an account.
   async enter(req,res,body,m){
     guard('enter:'+visitor(req),12,60)
     if(!mail.ready)throw plain('Email is not set up yet.')
     await sendCode(newcomer(body.email),'enter')
     return m
   },
   async redeem(req,res,body){
     guard('redeem:'+visitor(req),30,60)
     const {id,email}=newcomer(body.email)
     guard('redeem='+id,15,60)
     if(!members.useCode(id,'enter',body.code))throw plain('That code is wrong or too old.')
     const m=members.byEmail(email)
     if(!m){
       if(members.settings.signups!=='1')throw plain('New accounts are closed right now.',403)
       return {ticket:members.newCode(id,'join',{minutes:30,long:true})}
     }
     if(m.blocked)throw blocked()
     if(!m.verified)members.verify(m.id)
     cookie(req,res,members.startSession(m.id))
     return members.member(m.id)
   },
   async join(req,res,body){
     guard('join:'+visitor(req),30,60)
     const {id,email}=newcomer(body.email)
     oldEnough(body.year)
     if(!driverName(body.name))throw plain('Type a name first.')
     if(members.nameTaken(body.name))throw plain('Another member has that name. Pick another one.',409)
     if(!members.useCode(id,'join',body.ticket))throw plain('That took too long. Start again with a new code.')
     const made=members.join({email,name:body.name})
     cookie(req,res,members.startSession(made.id))
     return made
   },
   // Builds, best times and settings, sent by the game as they change.
   async save(req,res,body,m){
     guard('save:'+needMember(m).id,240,60)
     const {since,items}=body
     if(!Number.isInteger(since)||since<0||!items||typeof items!=='object')throw plain('That did not work.')
     const out=members.save(m.id,{since,items})
     // Times this device set before it joined move to the account's own seat.
     if(typeof body.was==='string'&&out.items.driverId)adopt(body.was,out.items.driverId)
     return {saved:out}
   },
   async sure(req,res,body,m){
     if(!mail.ready)throw plain('Email is not set up yet.')
     await sendCode(needMember(m),'leave')
     return m
   },
   async signup(req,res,body,m){
     guard('signup:'+visitor(req),8,60)
     oldEnough(body.year)
     const made=await members.signUp(body)
     cookie(req,res,members.startSession(made.id))
     if(mail.ready)await sendCode(made,'verify').catch(()=>{})
     return made
   },
   async login(req,res,body){
     const name='login:'+String(body.email).trim().toLowerCase().slice(0,254),from='login@'+visitor(req)
     if(limit.full(name,10,15)||limit.full(from,60,15))throw plain('Too many tries. Wait 15 minutes, or reset your password.',429)
     let m
     try{m=await members.signIn(body)}catch(e){limit.note(name);limit.note(from);throw e}
     limit.clear(name)
     cookie(req,res,members.startSession(m.id))
     return m
   },
   async logout(req,res){members.endSession(cookieOf(req));cookie(req,res,null);return null},
   async everywhere(req,res,body,m){members.endSessions(needMember(m).id);cookie(req,res,null);return null},
   async resend(req,res,body,m){
     if(!mail.ready)throw plain('Email is not set up yet.')
     if(!needMember(m).verified)await sendCode(m,'verify')
     return m
   },
   async verify(req,res,body,m){
     guard('verify:'+needMember(m).id,15,60)
     if(!members.useCode(m.id,'verify',body.code))throw plain('That code is wrong or too old.')
     members.verify(m.id)
     return members.member(m.id)
   },
   // Never says whether the address has an account.
   async forgot(req,res,body,m){
     guard('forgot:'+visitor(req),8,60)
     const found=members.byEmail(body.email)
     if(!mail.ready)throw plain(members.settings.contact?'Write to '+members.settings.contact+' for a reset code.':'Ask whoever runs this game for a reset code.')
     if(found&&!found.blocked)sendCode(found,'reset').catch(()=>{})
     return m
   },
   async reset(req,res,body){
     guard('reset:'+visitor(req),20,60)
     const m=members.byEmail(body.email),kind=/^\s*\d/.test(body.code)?'reset':'help'
     if(m)guard('reset='+m.id,15,60)
     // Before the code is used up.
     const weak=require('./members.cjs').passwordProblem(body.password,m?.email??'')
     if(weak)throw plain(weak)
     if(!m||m.blocked||!members.useCode(m.id,kind,body.code))throw plain('That code is wrong or too old.')
     await members.setPassword(m.id,body.password)
     // An emailed code proves the address.
     if(kind==='reset')members.verify(m.id)
     limit.clear('login:'+m.email)
     cookie(req,res,members.startSession(m.id))
     return members.member(m.id)
   },
   async password(req,res,body,m){
     guard('password:'+needMember(m).id,10,15)
     if(!await members.samePassword(m,body.old))throw plain('The current password is wrong.')
     await members.setPassword(m.id,body.password)
     cookie(req,res,members.startSession(m.id))
     return m
   },
   async name(req,res,body,m){members.rename(needMember(m).id,body.name);return members.member(m.id)},
   async delete(req,res,body,m){
     guard('password:'+needMember(m).id,10,15)
     if(!(m.hash?await members.samePassword(m,body.old):members.useCode(m.id,'leave',body.code)))throw plain(m.hash?'The password is wrong.':'That code is wrong or too old.')
     members.remove(m.id);members.log('A player','Deleted their account')
     cookie(req,res,null)
     return null
   },
   async buy(req,res,body,m){
     guard('buy:'+needMember(m).id,15,60)
     const pack=members.packs.find(p=>p.id===body.pack&&p.active)
     if(!pack||!canBuy(m))throw plain('This is not on sale right now.')
     if(state(m).store.packs.find(p=>p.id===pack.id).owned)throw plain('You already have this.')
     if(mail.ready&&!m.verified)throw plain('Confirm your email address first.',403)
     const waiting=members.openPurchase(m,pack,payments.live)
     if(waiting)return {url:waiting.url}
     const p=members.newPurchase(m,pack,payments.live)
     try{
       const {session,url}=await payments.checkout({purchase:p,email:m.email,about:pack.about,address:members.settings.address,managed:members.settings.managed==='1'})
       members.attach(p.id,session,url)
       return {url}
     }catch(e){
       console.error('A checkout could not start: '+e.message)
       members.closePurchase(p.id,'cancelled')
       throw plain('The payment page could not be opened. You have not been charged.',502)
     }
   },
   async confirm(req,res,body,m){
     guard('confirm:'+visitor(req),60,10)
     const p=typeof body.purchase==='string'?members.purchase(body.purchase):null
     if(!p||p.member!==needMember(m).id)throw plain('That purchase was not found.',404)
     return {status:await check(p).catch(()=>p.status),name:p.pack_name}
   }
 }
 const reply=(res,status,body)=>res.writeHead(status,{'Content-Type':'application/json','X-Content-Type-Options':'nosniff'}).end(JSON.stringify(body))
 function read(req,most){
   return new Promise((done,fail)=>{
     const parts=[];let size=0
     req.on('data',part=>{size+=part.length;size<=most?parts.push(part):fail(plain('Too much data.',413))})
     req.on('end',()=>done(Buffer.concat(parts)));req.on('error',fail)
   })
 }
 async function hook(req,res){
   const event=payments.read(await read(req,1e6),req.headers['stripe-signature'])
   if(!event)return res.writeHead(400).end()
   const thing=event.data?.object??{}
   // Only a nudge: what counts is what Stripe says when asked.
   if(/^checkout\.session\./.test(event.type)){
     const p=members.get('SELECT * FROM purchases WHERE session=?',String(thing.id))
     if(p)await check(p)
   }else if(/^charge\.(refunded|dispute\.)/.test(event.type)&&typeof thing.payment_intent==='string'){
     const p=members.get("SELECT * FROM purchases WHERE payment=? AND status='paid'",thing.payment_intent)
     if(p)await review(p)
   }
   res.writeHead(200).end()
 }
 // Returns false for an address that is not about accounts.
 function serve(req,res,path){
   if(path==='/account.json'&&req.method==='GET'){reply(res,200,state(who(req),previews(req)));return true}
   if(path==='/name.json'&&req.method==='GET'){reply(res,200,{free:!members.ok||!members.nameTaken(new URL(req.url,'http://local').searchParams.get('name'),who(req)?.id)});return true}
   if(['/privacy','/terms','/credits'].includes(path)){
     res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}).end(pageOf(path.slice(1),members.settings));return true
   }
   if(path==='/account/export'&&req.method==='GET'){
     const m=who(req)
     if(!m)res.writeHead(401).end()
     else res.writeHead(200,{'Content-Type':'application/json','Content-Disposition':'attachment; filename="ridgeline-account.json"'}).end(JSON.stringify(members.everything(m),null,1))
     return true
   }
   const failed=e=>{
     if(!e.plain&&e.message!=='Busy')console.error('Accounts: '+e.stack)
     if(!res.headersSent)reply(res,e.status??503,{error:e.plain?e.message:'That did not work. Try again in a moment.'})
     if(e.status===413)req.destroy()
   }
   if(path==='/stripe/webhook'&&req.method==='POST'){members.ok?hook(req,res).catch(failed):res.writeHead(503).end();return true}
   const action=path.startsWith('/account/')&&Object.hasOwn(actions,path.slice(9))&&actions[path.slice(9)]
   if(!action)return false
   // Another site cannot send this type without asking first, and is never allowed to.
   if(req.method!=='POST'||!/^application\/json\b/.test(req.headers['content-type']??'')||!['same-origin','none',undefined].includes(req.headers['sec-fetch-site'])){res.writeHead(405).end();return true}
   if(!members.ok){reply(res,503,{error:'Accounts are not available right now.'});return true}
   read(req,path==='/account/save'?MAX_SAVE:4096).then(async raw=>{
     let body
     try{body=JSON.parse(raw)}catch{}
     if(!body||typeof body!=='object')throw plain('That did not work.')
     const out=await action(req,res,body,who(req))
     // Something about one purchase, or else the account as it is now.
     reply(res,200,out&&['url','status','ticket','saved'].some(key=>key in out)?out:state(out,previews(req)))
   }).catch(failed)
   return true
 }
 // ---- Game connections ----
 // Works out which vehicles and courses this connection may use.
 function refresh(s){
   const m=s.member?members.member(s.member):null,{locked,hidden}=members.access(m&&!m.blocked?m:null,s.preview)
   s.barred=new Set([...locked,...hidden])
 }
 return {serve,refresh,check,review,sweep,who,
   greet(s,req){s.preview=previews(req);s.member=who(req)?.id??null;refresh(s)},
   present(s,pass){
     const known=typeof pass==='string'?passes.get(pass):null
     passes.delete(pass)
     s.member=known&&known.until>Date.now()?known.member:null
     refresh(s)
   },
   may:(s,kind,index)=>!itemOf(keyOf(kind,index))?.retired&&(!s.barred?.size||!s.barred.has(keyOf(kind,index))),
   barred:req=>{const s={member:who(req)?.id??null,preview:previews(req)};refresh(s);return s.barred},
   // With locks on, the shared best times are for members.
   boardClosed(req){const m=who(req);return !m&&members.selling(m,previews(req))},
   // The name a player may use: their own, or a changed one when a member has it.
   nameFor(id,name,tail){
     if(!members.ok||!members.nameTaken(name,id))return name
     const end=' '+tail
     return Array.from(name).slice(0,16-end.length).join('').trimEnd()+end
   }}
}
module.exports={createAccounts,visitor}
