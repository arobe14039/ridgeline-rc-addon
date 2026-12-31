// The control room's pages. Everything shown comes from admin.cjs.
const $=id=>document.getElementById(id)
const main=$('main'),box=$('box')
function el(tag,props={},...kids){
 const e=document.createElement(tag)
 for(const [key,value] of Object.entries(props)){
   if(value===undefined||value===null||value===false)continue
   if(key==='class')e.className=value
   else if(key.startsWith('on')||key in e&&!key.startsWith('aria')&&key!=='list')e[key]=value
   else e.setAttribute(key,value===true?'':value)
 }
 e.append(...kids.flat(9).filter(k=>k!==null&&k!==undefined&&k!==false))
 return e
}
const money=(amount,currency)=>new Intl.NumberFormat(undefined,{style:'currency',currency:currency.toUpperCase()}).format(amount/100)
const date=at=>new Date(at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})
const time=at=>new Date(at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
const lap=s=>Math.floor(s/60)+':'+(s%60).toFixed(3).padStart(6,'0')
const plural=(n,one,many=one+'s')=>n.toLocaleString()+' '+(n===1?one:many)
let sayTimer
function say(text){clearTimeout(sayTimer);$('say').textContent=text;sayTimer=setTimeout(()=>$('say').textContent='',6000)}
async function call(path,options){
 let response
 try{response=await fetch('api/'+path,options)}catch{throw Error('The game server does not answer. It may be restarting.')}
 const data=await response.json().catch(()=>({error:'That did not work.'}))
 if(!response.ok)throw Error(data.error)
 return data
}
const load=(name,query={})=>call(name+'?'+new URLSearchParams(query))
// Runs a change, says what happened and shows the page again.
async function act(name,body={},{stay=false}={}){
 try{
   const out=await call(name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   if(!stay)await show(tab)
   say(out.done)
   return out
 }catch(e){say(e.message);return null}
}
const button=(label,onclick,props={})=>el('button',{type:'button',onclick,...props},label)
const card=(title,...kids)=>el('section',{class:'card stack'},title&&el('h2',{},title),...kids)
const field=(label,input,hint)=>el('label',{},label,input,hint&&el('span',{class:'dim small'},hint))
const tick=(label,checked,name,hint)=>el('label',{class:'tick'},el('input',{type:'checkbox',checked,name}),el('span',{},label,hint&&el('span',{class:'dim small',style:'display:block'},hint)))
function open(title,...kids){
 box.replaceChildren(el('div',{class:'stack'},el('div',{class:'head'},el('h2',{},title),button('Close',()=>box.close())),...kids))
 if(!box.open)box.showModal()
 box.scrollTop=0
}
// Resolves to true only when the person agrees.
function ask(title,text,label,risky=true){
 return new Promise(done=>{
   const again=box.open?[...box.childNodes]:null
   let answer=false
   const finish=()=>{box.removeEventListener('cancel',cancel);if(again){box.replaceChildren(...again)}else box.close();done(answer)}
   const cancel=e=>{e.preventDefault();finish()}
   box.addEventListener('cancel',cancel)
   box.replaceChildren(el('div',{class:'stack'},el('h2',{},title),el('p',{},text),el('div',{class:'row'},button('Cancel',finish),button(label,()=>{answer=true;finish()},{class:risky?'risk right':'main right'}))))
   if(!box.open)box.showModal()
 })
}
const table=(heads,rows,empty)=>rows.length?el('div',{class:'scroll'},el('table',{},el('thead',{},el('tr',{},heads.map(h=>el('th',{class:h.startsWith('#')?'num':''},h.replace('#',''))))),el('tbody',{},rows.map(r=>el('tr',{},r.map((c,i)=>el('td',{class:heads[i].startsWith('#')?'num':heads[i]==='What'?'long':''},c))))))):el('p',{class:'dim'},empty)
const pager=(data,page,go)=>data.total>data.size&&el('div',{class:'row'},button('Newer',()=>go(page-1),{disabled:!page}),el('span',{class:'dim'},'Page '+(page+1)+' of '+Math.ceil(data.total/data.size)),button('Older',()=>go(page+1),{disabled:(page+1)*data.size>=data.total}))
const statusNames={paid:'Paid',refunded:'Refunded',disputed:'Disputed',pending:'Not finished',cancelled:'Not finished'}

function chart(title,rows,one,many){
 const top=Math.max(1,...rows.map(r=>r[1])),total=rows.reduce((n,r)=>n+r[1],0),short=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short'})
 const tip=el('span',{class:'tip',hidden:true})
 const plot=el('div',{class:'chart',role:'img','aria-label':title+', '+plural(total,one,many)+' in 30 days'},rows.map(([d,n],i)=>el('div',{onpointerenter(){
   tip.textContent=short(d)+': '+plural(n,one,many);tip.hidden=false;tip.style.left=Math.min(88,Math.max(12,(i+.5)/rows.length*100))+'%'
 }},el('i',{style:'height:'+n/top*100+'%'}))),tip)
 plot.onpointerleave=()=>{tip.hidden=true}
 return el('section',{class:'card'},el('h2',{},title),el('p',{class:'dim'},plural(total,one,many)+' in 30 days'),plot,el('div',{class:'ends dim small'},el('span',{},short(rows[0][0])),el('span',{},'Today')),
   el('details',{},el('summary',{class:'small'},'Show the numbers'),table(['Day','#Number'],rows.filter(r=>r[1]).reverse().map(([d,n])=>[short(d),n]),'Nothing yet.')))
}

const pages={
 overview:['Overview',async()=>{
   const d=await load('overview'),left=d.checklist.filter(c=>!c.done)
   return [
     card('Locks and payments',el('p',{class:'dim'},'Items you marked For sale leave the vehicle and course lists of players who do not own them. They find them in the game’s Shop.'),el('div',{class:'switch'},[['off','Off','Everything is free for everyone.'],['test','Testers only','Only accounts you mark as testers see the Shop. For everyone else all is free.'],['on','On for everyone','Players buy what is For sale. Needs every step below.']].map(([mode,name,note])=>
       button([el('b',{},name),el('span',{},note)],async()=>{
         if(mode===d.mode)return
         if(mode==='on'&&!await ask('Start selling?','Everyone will need to buy what you marked For sale. What is free stays free.','Turn on',false))return
         if(mode==='off'&&!await ask('Make everything free?','All locks open for everyone. What people bought stays theirs.','Turn off',false))return
         act('mode',{mode})
       },{'aria-pressed':String(d.mode===mode)})))),
     card('See it as a guest',el('p',{class:'dim'},d.mode==='test'?'Open this address in a private browser window. It shows the game to a new player the way it will be with locks on. To stop, close the window or use Settings in the game.':'Choose Testers only first. Then you can see the game as a new player will, before anyone else does.'),d.mode==='test'&&el('p',{},el('code',{style:'overflow-wrap:anywhere;user-select:all'},gameAt(d.address)+'?preview=guest'))),
     card(left.length?'Before you can sell: '+(d.checklist.length-left.length)+' of '+d.checklist.length+' done':'Ready to sell',el('ol',{class:'steps'},d.checklist.map(c=>el('li',{},el('i',{class:c.done?'good':'dim','aria-label':c.done?'Done':'To do'},c.done?'✓':'○'),el('div',{},el('b',{},c.title),el('p',{class:'dim small'},c.detail)),!c.done&&button('Open',()=>show(c.where)))))),
     el('div',{class:'tiles'},[[d.playing,'playing now'],[d.members,'members, '+d.fresh+' new this week'],[money(d.month.total,d.currency),plural(d.month.n,'sale')+' in 30 days'],[money(d.total.total,d.currency),plural(d.total.n,'sale')+' in all']].map(([n,t])=>el('div',{class:'card tile'},el('b',{},String(n)),el('span',{class:'dim'},t)))),
     el('p',{class:'dim small'},'Sales are without tax and before Stripe’s fees. Practice payments do not count.'),
     el('div',{class:'two'},chart('Visits',d.visits,'visit'),chart('New members',d.joined,'member')),
     ...['vehicle','course'].map(kind=>{
       const list=d.plays.filter(p=>p.kind===kind),top=Math.max(1,...list.map(p=>p.n))
       return el('section',{class:'card'},el('h2',{},kind==='vehicle'?'Most used vehicles':'Most used courses'),el('p',{class:'dim'},'Times picked in 30 days'),el('div',{class:'bars'},list.map(p=>el('div',{},el('span',{},p.name),el('i',{style:'width:'+p.n/top*100+'%'}),el('b',{},p.n.toLocaleString())))))
     })]
 }],
 members:['Members',async(state={q:'',page:0,only:''})=>{
   const d=await load('members',state),go=change=>show('members',{...state,page:0,...change})
   const search=el('input',{type:'search',value:state.q,placeholder:'Email or player name','aria-label':'Search members'})
   return [card('Members',el('form',{class:'row',onsubmit(e){e.preventDefault();go({q:search.value})}},el('div',{style:'flex:1 1 14rem'},search),el('button',{},'Search'),
       el('select',{style:'width:auto','aria-label':'Show',onchange(e){go({only:e.target.value})}},[['','Everyone'],['buyers','People who bought'],['testers','Testers'],['blocked','Blocked']].map(([v,t])=>el('option',{value:v,selected:v===state.only},t))),el('a',{class:'button',href:'api/members.csv',download:'members.csv'},'Download list')),
     table(['Email','Player name','Joined','Last here',''],d.list.map(m=>[button(m.email,()=>person(m.id),{class:'linkish'}),m.name,date(m.created),date(m.seen),
       el('span',{class:'row'},!m.verified&&el('span',{class:'tag dim'},'Email not confirmed'),m.tester&&el('span',{class:'tag good'},'Tester'),m.blocked&&el('span',{class:'tag bad'},'Blocked'))]),state.q||state.only?'Nobody matches.':'No accounts yet. Players make one in the game, under Settings.'),
     pager(d,state.page,page=>go({page})))]
 }],
 content:['Content',async()=>{
   const d=await load('content')
   const section=(kind,title)=>[el('h2',{},title),el('div',{class:'items'},d.items.filter(i=>i.kind===kind).map(i=>el('section',{class:'card item'},el('img',{class:kind==='course'?'photo':'',src:'pictures/'+i.picture,alt:'',loading:'lazy'}),
     el('div',{},el('h3',{},i.name),el('p',{class:'dim small'},'Picked '+plural(i.plays,'time')+' in 30 days'),i.state==='paid'&&el('p',{class:i.packs.length?'dim small':'bad small'},i.packs.length?'In '+i.packs.join(', '):'Not in a pack on sale yet')),
     el('div',{class:'wide'},i.fixed?el('p',{class:'dim'},'Always free. The game starts with this one.'):el('div',{class:'pick',role:'group','aria-label':i.name},[['free','Free'],['member','Members'],['paid','For sale'],kind==='vehicle'&&['hidden','Hidden']].filter(Boolean).map(([state,name])=>button(name,async()=>{
       if(state===i.state)return
       if(state==='hidden'&&!await ask('Hide '+i.name+'?','Nobody can drive it until you show it again, not even people who bought it.','Hide'))return
       act('content',{key:i.key,state})
     },{'aria-pressed':String(state===i.state)})))),
     el('p',{class:'wide small'},el('span',{class:'tag '+({ask:'bad',own:'good'}[i.rights[0]]??'dim')},i.rights[1]),' ',i.rights[2]))))]
   const s=await load('settings')
   return [card('What costs money',el('p',{class:'dim'},d.mode==='off'?'Locks are off, so everything is free for now. Your choices here count once you turn locks on in Overview.':'Changes count right away.'),el('p',{class:'dim'},'Races still visit a course that is For sale, so everyone gets a taste of it. Otherwise it is only in the Shop until a player buys it.'),el('p',{class:'dim'},'Members means free for everyone who is signed in. Guests are told that a free account opens it.')),
     card('The suggested split',el('p',{class:'dim'},'Sets everything below at once. Real-brand vehicles stay as they are.'),el('ul',{class:'small'},[['free','Free for everyone'],['member','Members'],['paid','For sale']].map(([state,name])=>el('li',{},el('b',{},name+': '),d.plan[state].join(', ')))),
       el('div',{},button('Use the suggested split',async()=>{if(await ask('Use the suggested split?','This changes the vehicles and courses listed here. You can still change each one after.','Use it',false))act('plan')}))),
     ...section('vehicle','Vehicles'),...section('course','Courses'),
     card('Brand rights',el('p',{},'The notes above are a first look, not legal advice. Take them to a lawyer before you charge money.'),el('div',{},button(s.rightsReviewed?'Checked on '+s.rightsReviewed+'. Undo':'A lawyer has checked these',()=>act('settings',{rightsReviewed:!s.rightsReviewed}))))]
 }],
 packs:['Packs and prices',async()=>{
   const d=await load('packs')
   return [card('Packs',el('p',{class:'dim'},'Drafts say Not on sale. Open one with Edit to put it on sale. Players buy packs. A pack can hold one item or many, and is paid once. If you add something to a pack later, people who bought it get that too.'),el('div',{},button('New pack',()=>pack(d),{class:'main'}))),
     el('div',{class:'items'},d.packs.map(p=>el('section',{class:'card stack'},el('div',{class:'row'},el('h2',{},p.name),el('span',{class:'tag right '+(p.active?'good':'dim')},p.active?'On sale':'Not on sale')),el('p',{},el('b',{},money(p.price,d.currency)),' · '+plural(p.sold,'sale')),p.about&&el('p',{class:'dim'},p.about),
       el('p',{class:'small'},p.items.map(key=>d.items.find(i=>i.key===key)?.name).join(', ')),el('div',{class:'row'},button('Edit',()=>pack(d,p)),button('Remove',async()=>{if(await ask('Remove '+p.name+'?','Nobody can buy it any more. People who bought it keep what was in it.','Remove'))act('removePack',{id:p.id})},{class:'risk right'}))))) ]
 }],
 sales:['Sales',async(state={page:0})=>{
   const d=await load('sales',state)
   return [card('Sales',el('div',{},el('a',{class:'button',href:'api/sales.csv',download:'sales.csv'},'Download list')),table(['Date','Pack','Member','#Paid','Status',''],d.list.map(p=>[time(p.paid??p.created),p.pack,p.who==='Deleted account'?p.who:button(p.who,()=>person(p.member),{class:'linkish'}),money(p.amount,p.currency),el('span',{class:'row'},statusNames[p.status],!p.live&&el('span',{class:'tag dim'},'Practice')),
     p.status==='paid'&&button('Refund',async()=>{if(await ask('Refund '+money(p.amount,p.currency)+'?','The money goes back to '+p.who+' and '+p.pack+' is locked for them again.','Refund'))act('refund',{id:p.id})},{class:'risk'})]),'No sales yet.'),pager(d,state.page,page=>show('sales',{page})))]
 }],
 live:['Playing now',async()=>{
   const d=await load('live')
   return [d.rooms.length?null:card('Playing now',el('p',{class:'dim'},'Nobody is playing right now.')),...d.rooms.map(r=>card(r.name,el('p',{class:'dim'},[r.race?'Race':'Free roam',r.course,r.open?'open to all':'private',r.code&&'code '+r.code].filter(Boolean).join(' · ')),
     table(['Driver','Vehicle','Account'],r.drivers.map(p=>[p.name,p.vehicle,p.member?button('Open',()=>person(p.member),{class:'linkish'}):'Guest']),'')))]
 }],
 reports:['Reports',async()=>{
   const d=await load('reports')
   return [card('Reports from players',el('p',{class:'dim'},'Whoever reports a player stops hearing them and is kept apart from them right away. You decide whether that is enough. Reports are deleted after 90 days.'),
     table(['Player','What','#Reported by','Last time','Lobby',''],d.players.map(p=>[p.member?button(p.name,()=>person(p.member),{class:'linkish'}):p.name,p.why.map(([what,n])=>what+(n>1?' ('+n+')':'')).join(', '),plural(p.by,'player'),time(p.at),p.room,
       el('span',{class:'row'},button('Keep out',async()=>{if(await ask('Keep '+p.name+' out?','They cannot join public lobbies or Quick play any more. They can still drive alone and in private lobbies with a code. You can undo this here at any time.','Keep out'))act('keepOut',{print:p.print})},{class:'risk'}),
         button('Clear',()=>act('clearReports',{print:p.print})))]),'No reports. Players can report somebody in the Online tab of the game menu.')),
     card('Kept out of public lobbies',el('p',{class:'dim'},'This works per browser. Somebody who clears their browser or uses another device can come back, so use Block on the Members page too if they have an account.'),
       table(['Player','Since',''],d.kept.map(k=>[k.name,time(k.at),button('Let back in',()=>act('letIn',{print:k.print}))]),'Nobody.'))]
 }],
 times:['Best times',async()=>{
   const d=await load('times')
   return [card('Best times',el('p',{class:'dim'},'Take off a time with a rude name or one that cannot be real.'),table(['Trial','Course','Driver','Vehicle','#Time','Date',''],d.list.map(t=>[t.title,t.course,t.name,t.vehicle,lap(t.time),date(t.at),button('Remove',async()=>{if(await ask('Remove this time?',t.name+', '+lap(t.time)+' on '+t.title+'. This cannot be undone.','Remove'))act('removeTime',{event:t.event,player:t.player})},{class:'risk'})]),'No times yet.'))]
 }],
 settings:['Settings',async()=>{
   const s=await load('settings'),input=(name,props={})=>el('input',{name,value:s[name],...props})
   // Saves the fields of one form.
   const form=(title,intro,...kids)=>{
     const f=el('form',{class:'card stack',onsubmit(e){
       e.preventDefault()
       const body={}
       for(const i of f.querySelectorAll('[name]'))body[i.name]=i.type==='checkbox'?i.checked:i.value
       act('settings',body)
     }},el('h2',{},title),intro&&el('p',{class:'dim'},intro),...kids,el('div',{},el('button',{class:'main'},'Save')))
     return f
   }
   const where='Home Assistant: Settings, Add-ons, Ridgeline RC, Configuration. Save there and restart the add-on.'
   const wording=name=>field({terms:'Terms',privacy:'Privacy text'}[name],el('textarea',{name,rows:12,value:s[name]||s.drafts[name]}),'Lines that start with ## are headings. {owner}, {contact}, {minAge} and {law} are filled in for you.')
   const terms=el('form',{class:'card stack',onsubmit(e){
     e.preventDefault()
     const same=name=>terms.elements[name].value===s.drafts[name]?'':terms.elements[name].value
     act('settings',{privacy:same('privacy'),terms:same('terms'),law:terms.elements.law.value})
   }},el('h2',{},'Terms and privacy'),el('p',{class:'dim'},'Players find these in the game’s settings. The drafts describe what the game really does, but have a lawyer read them before you sell.'),
     field('Which law applies',input('law',{placeholder:'The laws of the State of New York apply.'})),el('details',{},el('summary',{},'Edit the terms'),wording('terms')),el('details',{},el('summary',{},'Edit the privacy text'),wording('privacy')),
     el('div',{class:'row'},el('button',{class:'main'},'Save'),button(s.termsReviewed?'Checked on '+s.termsReviewed+'. Undo':'A lawyer has checked these',()=>act('settings',{termsReviewed:!s.termsReviewed}))))
   return [
     form('The game','',field('Web address',input('address',{placeholder:'https://play.example.com',inputMode:'url'}),'Where players open the game. Real payments need https.'),field('Who runs it',input('owner',{placeholder:'Your name or company'})),field('Contact email',input('contact',{type:'email'}),'Players see this in the terms and when they need help.')),
     form('Accounts','',tick('Players can make new accounts',s.signups==='1','signups','Turning this off does not affect existing accounts.'),field('Lowest age for an account',input('minAge',{type:'number',min:13,max:18}),'Younger players can still play without an account.')),
     form('Payments','Players pay on Stripe’s own page. Card numbers never reach your server.',
       el('p',{},el('b',{},'Stripe key: '),{live:'live, real money',test:'practice, no real money',wrong:'this does not look like a Stripe secret key',none:'not set'}[s.payments]),s.payments==='none'||s.payments==='wrong'?el('p',{class:'dim small'},'To add it, open '+where):el('div',{},button('Check the key',()=>act('testPayments',{},{stay:true}))),
       field('Currency',el('select',{name:'currency',disabled:s.sold},s.currencies.map(c=>el('option',{value:c,selected:c===s.currency},c.toUpperCase()))),s.sold?'Fixed, because you already have sales.':'Prices keep their number when you change this.'),
       tick('Let Stripe handle sales tax',s.managed==='1','managed','Stripe Managed Payments sells on your behalf, works out and pays sales tax worldwide, and handles disputes. It costs extra per sale and has to be switched on in your Stripe account.')),
     card('Email',el('p',{},el('b',{},'Sender: '),s.mail??'not set'),s.mail?el('div',{},button('Send a test',()=>act('testMail',{},{stay:true}))):el('p',{class:'dim small'},'Until this is set, you can make a reset code for a member who forgot their password. To add it, open '+where)),
     terms,
     card('Who may open this page',el('p',{class:'dim'},'People with a login to your Home Assistant can ask to get in. You decide.'),table(['Name','Access',''],s.staff.map(p=>[p.name,{owner:'Owner',helper:'Allowed',waiting:'Not allowed'}[p.role],p.role!=='owner'&&button(p.role==='helper'?'Remove access':'Allow',()=>act('staff',{id:p.id,allow:p.role==='waiting'}))]),'')),
     card('Backups',el('p',{},s.backups.length?'The newest copy of all accounts and sales is from '+s.backups[0].slice(7,17)+'. The game keeps seven days.':'The first copy is made today.'),el('p',{class:'dim'},'These copies are on the same computer. Home Assistant’s own backups include them, so keep one of those somewhere else.'))
   ]
 }],
 log:['Activity',async()=>{
   const d=await load('log')
   return [card('What changed',table(['When','Who','What'],d.list.map(l=>[time(l.at),l.who,l.what]),'Nothing yet.'))]
 }]
}

async function person(id){
 let m,d
 try{[m,d]=await Promise.all([load('member',{id}),load('packs')])}catch(e){say(e.message);return}
 const redo=async(name,body)=>{const out=await act(name,body);if(out)await person(id);return out}
 const form=el('form',{class:'stack',onsubmit(e){
   e.preventDefault()
   const f=form.elements
   redo('edit',{id,email:f.email.value,name:f.name.value,note:f.note.value,verified:f.verified.checked,tester:f.tester.checked,blocked:f.blocked.checked})
 }},el('div',{class:'two'},field('Email',el('input',{name:'email',type:'email',value:m.email})),field('Player name',el('input',{name:'name',value:m.name,maxLength:16}))),field('Your note',el('textarea',{name:'note',value:m.note}),'Only shown here.'),
   el('div',{class:'checks'},tick('Email confirmed',m.verified,'verified'),tick('Tester',m.tester,'tester','Sees the Shop before others.'),tick('Blocked',m.blocked,'blocked','Cannot sign in.')),el('div',{},el('button',{class:'main'},'Save')))
 const what=el('select',{'aria-label':'What to give',style:'flex:1 1 12rem;width:auto'},el('optgroup',{label:'Packs'},d.packs.map(p=>el('option',{value:'pack|'+p.id},p.name))),el('optgroup',{label:'Single items'},d.items.map(i=>el('option',{value:'item|'+i.key},i.name))))
 open(m.email,el('p',{class:'dim'},'Joined '+date(m.created)+', last here '+date(m.seen)+', signed in on '+plural(m.devices,'device')+'.'),form,
   el('h3',{},'Unlocked'),table(['What','How',''],m.owns.map(g=>[g.name,g.bought?g.practice?'Practice purchase':'Bought '+date(g.created):'Gift '+date(g.created),button('Take back',async()=>{if(await ask('Take back '+g.name+'?',g.bought?'This does not refund the payment. To give the money back, use Refund under Sales.':'It is locked for them again.','Take back'))redo('takeBack',{id,grant:g.id})},{class:'risk'})]),'Nothing yet.'),
   el('div',{class:'row'},what,button('Give for free',()=>{const [kind,value]=what.value.split('|');redo('give',{id,[kind]:value})})),
   el('h3',{},'Purchases'),table(['Date','Pack','#Paid','Status'],m.purchases.map(p=>[date(p.paid??p.created),p.pack,money(p.amount,p.currency),statusNames[p.status]+(p.live?'':', practice')]),'None.'),
   el('h3',{},'Help'),el('div',{class:'row'},button('Make a password reset code',async()=>{
     const out=await act('resetCode',{id})
     if(out)open('Reset code for '+m.email,el('p',{class:'code'},out.code),el('p',{},'Send this to them yourself. In the game they open Settings, Account, Sign in, Forgot password, and type it with a new password. It works once, for 24 hours. Make sure it is really them.'),el('div',{},button('Back',()=>person(id))))
   }),button('Sign out everywhere',()=>redo('signOut',{id})),button('Delete account',async()=>{if(await ask('Delete this account?','This cannot be undone. Their unlocks are lost. Sales stay in the books without their name.','Delete')){box.close();act('remove',{id})}},{class:'risk right'})))
}

function pack(d,p={name:'',about:'',price:499,items:[],active:true}){
 const list=kind=>d.items.filter(i=>i.kind===kind).map(i=>tick(i.name,p.items.includes(i.key),i.key,i.state==='free'?'Free now, so nobody needs to buy it':i.state==='hidden'?'Hidden':null))
 const form=el('form',{class:'stack',async onsubmit(e){
   e.preventDefault()
   const f=form.elements,price=Math.round(parseFloat(f.price.value.replace(',','.'))*100)
   if(await act('pack',{id:p.id,name:f.name.value,about:f.about.value,price,active:f.active.checked,items:[...form.querySelectorAll('.checks input:checked')].map(i=>i.name)}))box.close()
 }},field('Name',el('input',{name:'name',value:p.name,maxLength:60,required:true,placeholder:'Trail pack'})),field('What players read about it',el('input',{name:'about',value:p.about,maxLength:300})),field('Price in '+d.currency.toUpperCase(),el('input',{name:'price',value:(p.price/100).toFixed(2),inputMode:'decimal',required:true}),'Paid once.'),
   el('h3',{},'Vehicles'),el('div',{class:'checks'},list('vehicle')),el('h3',{},'Courses'),el('div',{class:'checks'},list('course')),tick('On sale',p.active,'active','Turn off to keep the pack but stop selling it.'),el('div',{},el('button',{class:'main'},'Save')))
 open(p.id?'Edit '+p.name:'New pack',form)
}

let tab='overview',last,turn=0
async function show(name,state){
 if(name===tab&&state===undefined)state=last
 const mine=++turn,moved=name!==tab
 try{
   const page=await pages[name][1](state)
   if(mine!==turn)return
   tab=name;last=state
   main.replaceChildren(...page.filter(Boolean))
   for(const b of $('tabs').children)b.toggleAttribute('aria-current',false),b.dataset.tab===name&&(b.setAttribute('aria-current','page'),moved&&b.scrollIntoView({block:'nearest',inline:'center'}))
   if(moved)scrollTo(0,0)
 }catch(e){if(mine===turn){tab=name;main.replaceChildren(el('section',{class:'card stack'},el('p',{},e.message),el('div',{},button('Try again',()=>show(name,state)))))}}
 head()
}
const gameAt=address=>address?address+'/':'http://'+location.hostname+':3188/'
async function head(){
 try{
   const s=await load('settings')
   $('mode').hidden=false;$('mode').textContent={off:'Everything is free',test:'Locks for testers',on:'Selling'}[s.mode]
   $('play').href=gameAt(s.address)
 }catch{}
}
$('tabs').append(...Object.entries(pages).map(([name,[title]])=>button(title,()=>show(name),{'data-tab':name})))
// Who is playing changes by itself. Leave the page alone while something is open.
setInterval(()=>{if(tab==='live'&&!box.open&&!document.hidden)show('live')},5000)
show('overview')
