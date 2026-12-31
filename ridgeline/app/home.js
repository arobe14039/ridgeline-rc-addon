// Home screen: find, start or join a lobby before any connection is made.
// The pure helpers at the top are shared with the tests.
import {nextInRows,regain,selected,aim} from './menu.js'
import {assign,form} from './pad.js'
export const courseNames=['Red Rock Pass','Kitchen Workshop','Playroom Speedway','Proving Ground','The Backyard','Kitchen Grand Prix','Backyard Supercross','Red Rock Canyon Run','Toybox Grand Prix']
export function roomCode(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
}
// Accepts a pasted room link or a bare code.
export function parseCode(text){
 let code=String(text??'').trim()
 if(code.includes('room=')){
   try{code=new URL(code.includes('?')?code.slice(code.indexOf('?')):'?'+code,'http://local').searchParams.get('room')||''}catch{code=''}
 }
 return code&&code.length<=64&&!/\s/.test(code)?code:null
}
// The short code of a room, as typed: any case, spaces and dashes ignored.
export const typedCode=text=>String(text??'').toUpperCase().replace(/[^A-Z]/g,'')
export const isRaceCode=code=>/^[A-Z]{4}$/.test(code??'')
export function filterLobbies(list,query){
 const words=String(query??'').toLowerCase().split(/\s+/).filter(Boolean)
 return list.filter(l=>{
   const text=(l.name+' '+(l.mode==='race'?'race cup ':'')+courseNames[l.course]).toLowerCase()
   return words.every(w=>text.includes(w))
 })
}
export function readLobbies(data){
 if(!Array.isArray(data))return []
 return data.filter(l=>l&&typeof l.room==='string'&&typeof l.name==='string').map(l=>({
   room:l.room,name:l.name,...l.mode==='race'&&{mode:'race'},course:[0,2,3,4,5].includes(l.course)?l.course:1,drivers:Number.isInteger(l.drivers)&&l.drivers>0?l.drivers:0
 }))
}

export const seatsOf=lobby=>lobby.mode==='race'?8:16
export function createHome({enter,ready:named,seat,headers=()=>({})}){
 const $=id=>document.getElementById(id)
 const root=$('home')
 let active=document.body.classList.contains('home'),fading=false,view=null,lobbies=[],timer=null,failed=false,drawn=''
 if(!active)return {active:false,busy:false,ready(){},fade(){},pad(){}}
 const panel=$('hpanel'),menu=$('hmenu'),list=$('hlist'),search=$('hsearch'),status=$('hstatus')
 const nameInput=$('hname'),raceInput=$('hracecode'),raceError=$('hraceError')
 let course=1,listed=true,raceListed=false,asking=false,from=null
 try{nameInput.value=localStorage.getItem('lobbyName')||''}catch{}

 // Ask for a name first if this browser has none.
 const go=lobby=>{if(active)named(()=>start(lobby))}
 function start(lobby){
   if(!active)return
   active=false
   clearInterval(timer)
   cancelAnimationFrame(motes.frame)
   document.body.classList.remove('home','loading')
   document.activeElement?.blur?.()
   enter(lobby)
 }
 function draw(){
   const shown=filterLobbies(lobbies,search.value)
   const focused=document.activeElement?.dataset?.room,rows=JSON.stringify(shown)
   // New rows under a finger would swallow the press.
   if(rows!==drawn){drawn=rows;list.replaceChildren();shown.forEach(row)}
   status.textContent=failed?'Can’t reach the lobby list. Retrying…':shown.length?shown.length+(shown.length===1?' lobby':' lobbies')+' open':lobbies.length?'No lobby matches “'+search.value.trim()+'”.':'Looking for lobbies…'
   function row(lobby){
     const row=document.createElement('button')
     row.className='hrow'
     row.dataset.room=lobby.room
     const title=document.createElement('b'),meta=document.createElement('span'),count=document.createElement('span')
     title.textContent=lobby.name
     meta.textContent=lobby.mode==='race'?'Race cup':courseNames[lobby.course]
     count.className='hcount'
     count.textContent=lobby.drivers===1?'1 driver':lobby.drivers+' drivers'
     const seats=seatsOf(lobby)
     if(lobby.drivers>=seats){row.disabled=true;count.textContent='Full · '+seats+'/'+seats}
     if(lobby.drivers)count.classList.add('live')
     row.append(title,meta,count)
     row.onclick=()=>go({room:lobby.room,mode:lobby.mode})
     list.append(row)
     if(lobby.room===focused)row.focus()
   }
 }
 async function refresh(){
   try{
     const response=await fetch('/lobbies.json',{cache:'no-store',headers:headers(),signal:AbortSignal.timeout(6000)})
     if(!response.ok)throw new Error(response.status)
     lobbies=readLobbies(await response.json())
     failed=false
   }catch{failed=true}
   const waiting=active&&view==='find'&&!list.firstChild&&document.activeElement===search&&!search.value&&document.body.classList.contains('controller')
   if(active&&view==='find')draw()
   // A controller waits on the search field only until there is a lobby to pick.
   if(waiting)list.querySelector('button:enabled')?.focus()
 }
 function open(name){
   view=name
   clearInterval(timer)
   root.classList.toggle('paneled',!!name)
   $('hpaneltitle').textContent={find:'Find a lobby',create:'Start a lobby',code:'Join with a code',race:'Race',racecode:'Join a race'}[name]||''
   panel.hidden=!name
   for(const part of panel.querySelectorAll('[data-pane]'))part.hidden=part.dataset.pane!==(name==='code'?'racecode':name)
   for(const b of menu.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.view===name||b.id==='hrace'&&/^race/.test(name))
   const padded=document.body.classList.contains('controller')
   if(name==='find'){draw();refresh();timer=setInterval(refresh,3000);if(padded)(list.querySelector('button:enabled')??search).focus();else if(!coarse())search.focus()}
   if(name==='create'){if(padded)$('hcourse').querySelector('[aria-pressed=true]').focus();else if(!coarse())nameInput.focus()}
   if(name==='race'){$('hraceStatus').textContent='';$('hracenew').focus()}
   if(name==='racecode'||name==='code'){
     raceInput.value=raceError.textContent='';offerLast()
     if(padded)keypad.firstChild.focus()
     else raceInput.focus()
   }
   if(!name)(from??menu.querySelector('button')).focus()
   from=name&&(from??menu.querySelector('[aria-pressed=true]'))
 }
 const coarse=()=>matchMedia('(pointer:coarse)').matches
 for(const b of menu.querySelectorAll('button[data-view]'))b.onclick=()=>open(view===b.dataset.view?null:b.dataset.view)
 // The fullest public lobby with a free seat. The open session when the server is slow to say.
 $('hquick').onclick=()=>{if(active)named(async()=>{
   const best=await ask('/quick.json?seat='+encodeURIComponent(seat??''))
   if(best!==undefined)start(best??{room:'public'})
 })}
 // Back to the lobby this browser was in last, while somebody is still there.
 const again=$('hagain')
 async function offerLast(){
   again.hidden=true
   let code=null
   try{code=localStorage.getItem('lastLobby')}catch{}
   if(!isRaceCode(code))return
   const answer=await ask('/room.json?code='+code)
   if(view!=='code'&&view!=='racecode'||!answer?.found||answer.full)return
   again.querySelector('b').textContent='Join '+code+' again'
   again.onclick=()=>go({room:answer.room,mode:answer.mode});again.hidden=false
 }
 $('hrace').onclick=()=>open(/^race/.test(view)?null:'race')
 const back=()=>open(view==='racecode'?'race':null)
 $('hback').onclick=back
 // One question to the server at a time. Null when it cannot be reached.
 async function ask(path){
   if(asking)return
   asking=true
   try{
     const response=await fetch(path,{cache:'no-store',headers:headers(),signal:AbortSignal.timeout(6000)})
     if(!response.ok)throw new Error(response.status)
     return await response.json()
   }catch{return null}
   finally{asking=false}
 }
 const offline='Can’t reach the game server. Try again.'
 async function host(status,options){
   status.textContent=''
   const answer=await ask('/room-code.json')
   if(answer)go({...options,room:answer.code,create:true})
   else if(answer===null)status.textContent=offline
 }
 async function join(code,status,input){
   status.textContent=''
   const answer=await ask('/room.json?code='+code)
   if(answer===undefined)return
   if(answer?.found&&!answer.full){go({room:answer.room,mode:answer.mode});return}
   status.textContent=!answer?offline:answer.full?'That lobby is full. All '+seatsOf(answer)+' seats are taken.':'No lobby has the code '+code+'. Check it with the host.'
   if(!document.body.classList.contains('controller'))input.select()
 }
 $('hracenew').onclick=()=>host($('hraceStatus'),{name:'Race',course:1,listed:raceListed,mode:'race'})
 $('hracejoin').onclick=()=>open('racecode')
 const linkOrKey=text=>/[=/]/.test(text)||/^\s*[0-9a-f]{32}\s*$/i.test(text)
 function submitRace(){
   // A pasted link works here too, and so does the long key of an older room.
   const pasted=linkOrKey(raceInput.value)?parseCode(raceInput.value):null
   if(pasted){go({room:pasted,mode:/[?&]mode=race\b/.test(raceInput.value)?'race':undefined});return}
   const code=typedCode(raceInput.value)
   if(isRaceCode(code))join(code,raceError,raceInput)
   else{raceError.textContent='A code has four letters.';raceInput.focus()}
 }
 function typed(){
   raceError.textContent=''
   if(linkOrKey(raceInput.value))return
   raceInput.value=typedCode(raceInput.value).slice(0,4)
   if(isRaceCode(raceInput.value))submitRace()
 }
 raceInput.oninput=typed
 $('hracego').onsubmit=e=>{e.preventDefault();submitRace()}
 // Letters for a controller, which cannot type.
 const keypad=$('hkeys')
 for(const letter of 'BCDFGHJKLMNPQRSTVWXZ⌫'){
   const key=document.createElement('button')
   key.type='button';key.textContent=letter
   if(letter==='⌫'){key.setAttribute('aria-label','Delete');assign(key,'x','Delete')}
   key.onclick=()=>{
     // A full code was refused, so the next letter starts a new one.
     raceInput.value=letter==='⌫'?raceInput.value.slice(0,-1):(raceInput.value.length<4?raceInput.value:'')+letter
     typed()
   }
   keypad.append(key)
 }
 search.oninput=draw
 function choices(group,value,set){
   for(const b of group.querySelectorAll('button')){
     b.setAttribute('aria-pressed',b.dataset.value===String(value))
     b.onclick=()=>{set(b.dataset.value);choices(group,b.dataset.value,set)}
   }
 }
 choices($('hcourse'),course,v=>course=+v)
 choices($('hraceListed'),'0',v=>raceListed=v==='1')
 choices($('hvisible'),'1',v=>listed=v==='1')
 $('hcreate').onsubmit=e=>{
   e.preventDefault()
   const name=nameInput.value.trim()
   try{localStorage.setItem('lobbyName',name)}catch{}
   host($('hcreateError'),{name,course,listed,mode:'roam'})
 }

 // The open panel, or the menu with the row of buttons under it.
 const layer=()=>Array.from(view?panel.querySelectorAll('button,input'):root.querySelectorAll('#haccount button,#hmenu button,.hfoot button')).filter(el=>el.offsetParent&&!el.disabled)
 function step(list,dx,dy){
   if(!list.length||regain(list))return
   const at=list.indexOf(selected()),to=nextInRows(list.map(b=>b.getBoundingClientRect()),at,dx,dy)
   // The menu is one list, so it joins up at the ends.
   const next=list[to===at&&dy&&!view?dy>0?0:list.length-1:to]
   next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})
 }
 addEventListener('keydown',e=>{
   if(!active||document.querySelector('dialog[open]'))return
   if(e.key==='Escape'&&view){back();return}
   const typing=document.activeElement?.tagName==='INPUT'
   const dx=typing?0:(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=(e.key==='ArrowDown')-(e.key==='ArrowUp')
   if(dx||dy){e.preventDefault();step(layer(),dx,dy)}
 })

 // Drifting dust in front of the scene.
 const motes={canvas:$('hmotes'),frame:0,dots:Array.from({length:46},()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*2.2,s:.012+Math.random()*.03,p:Math.random()*7}))}
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 function drift(now){
   motes.frame=requestAnimationFrame(drift)
   const c=motes.canvas,w=c.clientWidth,h=c.clientHeight
   if(c.width!==w||c.height!==h){c.width=w;c.height=h}
   const g=c.getContext('2d')
   g.clearRect(0,0,w,h)
   for(const d of motes.dots){
     const t=now/1000
     const x=((d.x+t*d.s)%1)*w,y=((d.y+Math.sin(t*.4+d.p)*.02-t*d.s*.35)%1+1)%1*h
     g.globalAlpha=.1+.22*(.5+.5*Math.sin(t*1.3+d.p))
     g.fillStyle='#ffd9b0'
     g.beginPath();g.arc(x,y,d.r,0,7);g.fill()
   }
 }
 if(!calm)motes.frame=requestAnimationFrame(drift)

 return {
   get active(){return active},
   get busy(){return fading},
   // The world has rendered: reveal it and unlock the menu.
   ready(){
     document.body.classList.remove('loading')
     if(!coarse())menu.querySelector('button').focus()
   },
   // Cover a course change with a dip to black.
   fade(change){
     if(fading||!active)return
     fading=true
     root.classList.add('dip')
     setTimeout(()=>{
       if(active)change()
       root.classList.remove('dip')
       setTimeout(()=>fading=false,900)
     },750)
   },
   get deep(){return !!view},
   pad(hit,dx,dy){
     const all=layer().filter(el=>el!==raceInput)
     // The menu joins up at its ends, a panel does not.
     if(view)form(panel,hit,dx,dy,{back,list:all})
     else if(dx||dy)step(all,dx,dy)
     else form(root,hit,0,0,{list:all})
   }
 }
}
