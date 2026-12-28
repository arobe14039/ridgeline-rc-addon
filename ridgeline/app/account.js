// The player's account in the browser: signing in, what is locked, and buying.
// Everything works without one. The server decides what is unlocked; this file
// only shows it, and nothing is locked while the server cannot be asked. What a
// player has not bought is only in the shop, not in the lists of the game.
import {arrows,button,choice} from './menu.js'
import {assign,form} from './pad.js'
import {catalog,itemOf,keyOf,price} from './catalog.js'
import {createSync} from './sync.js'
const open={accounts:false,signups:false,member:null,locked:[],hidden:[],perks:[],store:false}
// The three moments that invite a guest to join, each once per browser.
const invites={
 board:['You made the top 3!','Make a free account and this time goes on the leaderboard.'],
 races:['Three races done!','Make a free account to keep your cars, builds and best times on every device.'],
 garage:['Nice build!','Make a free account and it is waiting for you on every device.']
}
const ask=()=>fetch('/account.json',{cache:'no-store',signal:AbortSignal.timeout(6000)}).then(r=>r.ok?r.json():null).catch(()=>null)
// Asked while the game loads, so that the first vehicle is the right one.
const first=ask()

// Made early, because the locks decide the first vehicle. `start` connects it to
// the rest of the game once that exists.
export function createAccount(guest,picture){
 let driver=null,changed=()=>{},typing=()=>{}
 const notify=text=>window.notice(text)
 const dialog=document.getElementById('account'),body=dialog.querySelector('form'),title=document.getElementById('accountTitle')
 let state=open,view='',about=null,email='',ticket='',busy=false,restored=()=>{},failed=0,synced=null
 // Other tabs and the second half of a split screen share the sign-in.
 const others=typeof BroadcastChannel==='function'?new BroadcastChannel('ridgeline-account'):null
 if(others)others.onmessage=({data})=>data==='out'?location.reload():reload()
 function take(next,tell=false){
   if(!next?.locked)return
   const old=state
   state=next
   if(tell)others?.postMessage('')
   // One name everywhere: this device's own if it has none yet.
   if(!driver)return
   if(state.member&&!guest&&old.member?.email!==state.member.email&&driver.name!==state.member.name)driver.take(state.member.name)
   changed(state,old)
   if(dialog.open&&['manage','shop','verify'].includes(view)&&!busy&&!body.querySelector('[role=alert]').textContent&&!body.contains(document.activeElement?.closest('input')))show(view,about)
 }
 async function reload(){take(await ask());await sync().catch(()=>{})}
 // ---- The same builds, times and settings on every device ----
 const saves=createSync({post:(...rest)=>post(...rest)})
 async function sync(){
   if(guest||!state.member)return
   const {id}=state.member,got=await saves.run(id)
   if(got.size||id!==synced)restored(got)
   synced=id
 }
 if(!guest){
   const push=()=>{if(state.member&&saves.changed()&&Date.now()>failed+60000)sync().catch(()=>{failed=Date.now()})}
   setInterval(push,15000)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)push()})
 }
 // Leaves the device as a new player would find it, once all of it is safe.
 async function signOut(action){
   if(saves.changed())await sync().catch(()=>{throw Error('Your latest builds and times could not be saved. Check the connection and try again.')})
   const next=await post(action)
   saves.forget()
   try{localStorage.removeItem('driverName')}catch{}
   others?.postMessage('out')
   take(next)
   location.reload()
 }
 async function post(action,fields={}){
   const response=await fetch('/account/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields),signal:AbortSignal.timeout(30000),keepalive:document.hidden}).catch(()=>null)
   const data=await response?.json().catch(()=>null)
   if(!response?.ok)throw Error(data?.error??'The game server does not answer. Try again.')
   return data
 }

 // ---- The dialog: one question at a time ----
 const make=(tag,text,props={})=>Object.assign(document.createElement(tag),text?{textContent:text}:{},props)
 const line=(text,name='')=>make('p',text,{className:name})
 const field=(label,name,props)=>{const l=make('label',label),i=make('input','',{name,autocapitalize:'none',spellcheck:false,required:true,...props});l.append(i);return l}
 const mail=()=>field('Email','email',{type:'email',autocomplete:'username',value:email,maxLength:254})
 const secret=(label,name,fresh)=>field(label,name,{type:'password',autocomplete:fresh?'new-password':'current-password',maxLength:200})
 const code=()=>{const l=field('Code','code',{autocomplete:'one-time-code',maxLength:14});if(state.mail)l.lastChild.dataset.keys='digits';return l}
 const called=()=>{const l=field('Player name','name',{autocomplete:'nickname',maxLength:16,value:driver?.name??''});l.lastChild.dataset.words='';return l}
 const born=()=>[field('Year you were born','year',{inputMode:'numeric',autocomplete:'bday-year',maxLength:4}),line('Only used to check your age. It is not kept.','small')]
 // What an account opens for free, with pictures.
 const gifts=()=>{
   const list=make('ul','',{className:'gifts'})
   list.append(...(state.perks??[]).map(itemOf).filter(Boolean).map(item=>{const li=make('li','',{className:item.kind});li.append(make('img','',{src:picture(item.picture),alt:'',loading:'lazy'}),item.name);return li}))
   return list.children.length?[line('It also opens these, for free:'),list]:[]
 }
 // Signed in, whichever way. The device's own builds and times come along.
 async function welcomeIn(next){take(next,true);await sync().catch(()=>notify('Your builds and times will be saved a little later'))}
 const link=(text,to)=>button(text,()=>show(to,about))
 const legal=()=>{
   const p=line('','legal')
   for(const [href,text] of [['/terms','Terms'],['/privacy','Privacy']])p.append(make('a',text,{href,target:'_blank',rel:'noopener'}),' ')
   for(const a of p.children)a.dataset.focus=''
   return p
 }
 const views={
   invite:()=>{
     const [heading,text]=invites[about]
     return [heading,[line(text),...gifts()],'Make a free account',async()=>show(state.mail?'signin':'signup'),[button('Not now',()=>dialog.close())]]
   },
   signin:()=>state.mail?['Sign in or join',[line(about==='shop'?'What you buy is kept in your account, for every device.':state.live?'A free account keeps your builds and best times on every device, and puts you on the leaderboard.':'A free account keeps your name, builds and best times on every device. You do not need one to play.'),...gifts(),
       mail(),line('We send you a code. You do not need a password.','small'),legal()],'Send me a code',async f=>{email=f.email;await post('enter',f);show('code',about)},[link('Use my password','login')]]:views.login(),
   code:()=>['Check your email',[line('We sent a six-digit code to '+email+'. It works for 15 minutes.'),code()],'Continue',async f=>{
       const out=await post('redeem',{...f,email})
       if(out.ticket){ticket=out.ticket;return show('join',about)}
       await welcomeIn(out);after()
     },[button('Send a new code',()=>attempt(async()=>{await post('enter',{email});say('A new code is on its way.')})),link('Back','signin')]],
   join:()=>['Almost there',[line('Pick the name other players see. Nobody else can use it.'),called(),...born()],'Make account',async f=>{await welcomeIn(await post('join',{...f,year:+f.year,email,ticket}));after()},[button('Cancel',()=>dialog.close())]],
   login:()=>['Sign in',[mail(),secret('Password','password')],'Sign in',async f=>{await welcomeIn(await post('login',f));after()},
     [link('Forgot password','forgot'),state.mail?link('Send me a code','signin'):state.signups&&link('Make an account','signup')]],
   signup:()=>['Make an account',[line(about==='shop'?'What you buy is kept in your account, for every device.':'Keeps your name, builds and best times on every device. You do not need one to play.'),...gifts(),called(),mail(),secret('Password, at least 10 characters','password',true),
       ...born(),legal()],
     'Make account',async f=>{await welcomeIn(await post('signup',{...f,year:+f.year}));state.mail&&!state.member.verified?show('verify',about):after()},[link('I have an account','signin')]],
   verify:()=>['Check your email',[line('We sent a six-digit code to '+state.member.email+'. It works for 15 minutes.'),code()],'Confirm',async f=>{take(await post('verify',f),true);after()},
     [button('Send a new code',()=>attempt(async()=>{await post('resend');say('A new code is on its way.')})),button('Later',()=>dialog.close())]],
   forgot:()=>state.mail?['Forgot password',[line('We send a code to your email.'),mail()],'Send code',async f=>{await post('forgot',f);show('reset',about)},[link('I have a code','reset'),link('Back','signin')]]
     :['Forgot password',[line(state.contact?'Write to '+state.contact+' for a reset code.':'Ask whoever runs this game for a reset code.')],'I have a code',async()=>show('reset',about),[link('Back','signin')]],
   reset:()=>['New password',[state.mail&&line('If that address has an account, a code is on its way to it.'),mail(),code(),secret('New password, at least 10 characters','password',true)],'Save password',async f=>{await welcomeIn(await post('reset',f));after()},[link('Back','signin')]],
   password:()=>['Change password',[secret('Current password','old'),secret('New password, at least 10 characters','password',true),line('Your other devices are signed out.','small')],'Save password',async f=>{take(await post('password',f),true);show('manage')},[link('Back','manage')]],
   remove:()=>['Delete account',[line('This cannot be undone. Your account and everything you unlocked are lost. Times on the leaderboards stay under your player name.'),state.member.password?secret('Password','old'):code()],'Delete my account',async f=>{const next=await post('delete',f);saves.leave();take(next,true);dialog.close();notify('Your account is deleted')},[link('Keep it','manage')]],
   manage(){
     const m=state.member
     if(!m)return views.signin()
     const owned=m.owned.map(key=>itemOf(key)?.name).filter(Boolean)
     return ['Your account',[line(m.email),!m.verified&&state.mail&&line('Your email is not confirmed yet.','warn'),line(owned.length?'Unlocked: '+owned.join(', '):'Everything you unlock is kept here.'),
       line('Your builds, best times and settings are saved here and follow you to every device. Graphics and volume stay with each device.','small'),
       button('Change player name',()=>{dialog.close();driver.ask()}),m.password&&button('Change password',()=>show('password')),button('Download my data',()=>{location.href='/account/export'}),button('Sign out on all devices',()=>attempt(()=>signOut('everywhere'))),button('Delete account',()=>attempt(async()=>{if(!m.password)await post('sure');show('remove')}))],
       !m.verified&&state.mail?'Confirm email':'Sign out',async()=>{
         if(!m.verified&&state.mail){await post('resend');show('verify');return}
         await signOut('logout')
       },[button('Close',()=>dialog.close())]]
   },
   shop(){
     const {store,member}=state,packs=(store&&store.packs||[]).filter(p=>p.items.length)
     // What can still be bought comes first.
     const cards=[...packs.filter(p=>!p.owned),...packs.filter(p=>p.owned)].map(p=>{
       const card=make('section','',{className:'pack'}),head=make('div'),goods=make('ul')
       head.append(make('b',p.name),p.owned?make('em','Yours'):make('strong',price(p.price,store.currency)))
       goods.append(...p.items.map(itemOf).filter(Boolean).map(item=>{
         const li=make('li','',{className:item.kind})
         li.append(make('img','',{src:picture(item.picture),alt:'',loading:'lazy'}),item.name)
         return li
       }))
       card.append(head,p.about?line(p.about):'',goods)
       if(!p.owned&&store.open)card.append(button('Buy '+p.name,()=>attempt(async()=>{
         if(!state.member)return show(state.signups&&!state.mail?'signup':'signin','shop')
         if(state.mail&&!state.member.verified){await post('resend');return show('verify','shop')}
         const {url}=await post('buy',{pack:p.id})
         say('Opening the payment page…')
         location.href=url
       }),{icon:'shop'}))
       return card
     })
     const left=packs.some(p=>!p.owned)
     return ['Shop',[line(!packs.length?'Nothing is for sale right now.':left?'Pay once and keep it, on every device where you sign in. There is no subscription.':'You have everything in the shop.'),
       left&&!store.open&&line(member?.tester?'Buying is not set up yet. It needs a Stripe key and the game’s web address. The control room shows how.':'Buying is closed right now. Come back later.','warn'),
       left&&store.open&&document.body.classList.contains('controller')&&line('The payment page belongs to Stripe and needs a keyboard or a phone. Everything before it works with the controller.','small'),
       left&&store.open&&store.practice&&line('Practice mode: use card 4242 4242 4242 4242. No money moves.','warn'),...cards,left&&store.open&&legal()],null,null,
       [!member&&state.accounts&&button('I already bought something. Sign in',()=>show('signin','shop')),button('Close',()=>dialog.close())]]
   }
 }
 // Nothing to say it in once the window is closed.
 const say=text=>{const line=body.querySelector('[role=alert]');if(line)line.textContent=text}
 // After signing in, go back to what the player wanted.
 function after(){
   if(about==='shop'&&state.store)show('shop')
   else{dialog.close();notify('Signed in as '+state.member.name)}
 }
 let left=false
 const visit=(name,key)=>{left=false;show(name,key)}
 async function attempt(run){
   if(busy)return
   busy=true;say('');body.classList.add('busy')
   try{await run()}catch(e){say(e.message)}
   finally{busy=left=false;body.classList.remove('busy')}
 }
 function show(name,key=null){
   // Closed while the server was still answering: do not open again by itself.
   if(left)return
   view=name;about=key
   dialog.classList.toggle('shop',name==='shop')
   const typed=body.querySelector('[name=email]')?.value
   if(typed)email=typed
   const [heading,parts,label,run,rest]=views[name]()
   title.textContent=heading
   // Signing out is not the main thing to do here, so it takes walking to it.
   const quiet=label==='Sign out',go=label&&make('button',label,{className:quiet?'':'go'}),foot=make('div','',{className:'foot'})
   if(go&&!quiet)assign(go,'menu')
   foot.append(...rest.filter(Boolean))
   const error=line('');error.setAttribute('role','alert')
   body.replaceChildren(...parts.filter(Boolean),error,...go?[go]:[],foot)
   // Only the button in front sends the form.
   for(const b of body.querySelectorAll('button'))if(b!==go)b.type='button'
   body.onsubmit=e=>{
     e.preventDefault()
     attempt(()=>run(Object.fromEntries(new FormData(body))))
   }
   if(!dialog.open){typing();dialog.showModal()}
   dialog.scrollTop=0
   const inputs=[...body.querySelectorAll('input')],target=document.body.matches('.controller')?inputs.find(i=>!i.value)??(quiet?null:go)??body.querySelector('button'):matchMedia('(pointer:coarse)').matches?body.querySelector('button'):inputs.find(i=>!i.value)??body.querySelector('button')
   target?.focus({preventScroll:true})
 }
 body.noValidate=true
 document.getElementById('accountClose').onclick=()=>dialog.close()
 dialog.addEventListener('close',()=>{left=busy;body.replaceChildren();email=''})
 arrows(dialog)
 for(const type of ['keydown','keyup'])dialog.addEventListener(type,e=>e.stopPropagation())

 // Back from the payment page.
 async function welcome(){
   const params=new URLSearchParams(location.search),bought=params.get('bought')
   if(!bought)return
   params.delete('bought')
   history.replaceState(null,'',location.pathname+(params.size?'?'+params:''))
   if(bought==='no')return notify('Nothing was bought')
   notify('Checking your payment…')
   for(let i=0;i<8;i++){
     try{
       const {status,name}=await post('confirm',{purchase:bought})
       if(status==='paid'){await reload();others?.postMessage('');return notify(name+' is unlocked. Have fun!')}
       if(status!=='pending')break
     }catch(e){return notify(e.message)}
     await new Promise(r=>setTimeout(r,2500))
   }
   notify('The payment is not confirmed yet. It unlocks by itself once it is.')
 }
 return {
   ready:Promise.race([first.then(async next=>{take(next);await sync().catch(()=>{})}),new Promise(r=>setTimeout(r,2500))]),reload,show:visit,
   start(hooks){
     ({driver,changed,typing,restored}=hooks)
     if(state.member&&!guest)driver.take(state.member.name)
     if(!guest)welcome()
   },
   get open(){return dialog.open},get pass(){return state.pass??null},get member(){return state.member},
   // For the home screen: whether there are accounts at all, and whether new ones are welcome.
   get offered(){return !guest&&state.accounts},get joinable(){return state.signups},join:()=>visit(state.mail?'signin':'signup'),
   locked:(kind,index)=>state.locked.includes(keyOf(kind,index)),
   hidden:(kind,index)=>state.hidden.includes(keyOf(kind,index)),
   barred(kind,index){return !!itemOf(keyOf(kind,index))?.retired||this.locked(kind,index)||this.hidden(kind,index)},
   // Whether this player has a shop: something is for sale, or was bought there.
   get shop(){return !guest&&!!state.store&&state.store.packs.length>0},
   // A way into the shop from a list, naming what is not in it yet.
   shopRow(kind){
     const packs=this.shop?state.store.packs:[],names=catalog.filter(i=>i.kind===kind&&state.locked.includes(i.key)&&packs.some(p=>p.items.includes(i.key))).map(i=>i.name)
     return names.length?button('Shop',()=>visit('shop'),{icon:'shop',lead:true,detail:'More to unlock: '+names.join(', ')}):null
   },
   // The way to what a free account opens.
   perkRow(kind){
     const names=(state.perks??[]).map(itemOf).filter(i=>i?.kind===kind).map(i=>i.name)
     return names.length&&!guest?button('Free with an account',()=>visit(state.mail?'signin':'signup'),{icon:'lock',lead:true,detail:names.join(', ')}):null
   },
   // A guest just did something worth keeping. Asks once for each kind.
   invite(kind){
     if(guest||state.member||!state.live||!state.signups||dialog.open)return
     try{if(localStorage.getItem('invited:'+kind))return;localStorage.setItem('invited:'+kind,'1')}catch{return}
     visit('invite',kind)
   },
   // A race is about to start.
   hush(){if(dialog.open&&view==='invite')dialog.close()},
   get live(){return !!state.live},
   renamed(){
     if(state.member&&!guest)post('name',{name:driver.name}).then(take,e=>{notify(e.message);driver.take(state.member.name)})
   },
   row(){
     if(!state.accounts)return null
     const m=state.member,b=choice('Account',m?m.email:'Sign in',()=>visit(m?'manage':'signin'),{id:'accountRow',detail:m?'Saves your builds, times and unlocks':'Optional. Keeps your name, builds and times on every device'})
     b.turn=null
     return b
   },
   // The owner is looking at the game as a new player.
   previewRow(){return state.preview?choice('Guest preview','End',()=>{location.href='/?preview=off'},{detail:'Shows the game as it will be with locks on'}):null},
   pad(hit,dx,dy){form(dialog,hit,dx,dy,{back:()=>dialog.close()})}}
}
