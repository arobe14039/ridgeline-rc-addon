// Home screen: find, start or join a lobby before any connection is made.
// The pure helpers at the top are shared with the tests.
export const courseNames=['Red Rock Pass','Kitchen Workshop','Playroom Speedway','Proving Ground','The Backyard']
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
   room:l.room,name:l.name,...l.mode==='race'&&{mode:'race'},course:[0,2,3,4].includes(l.course)?l.course:1,drivers:Number.isInteger(l.drivers)&&l.drivers>0?l.drivers:0
 }))
}

export function createHome({enter,ready:named}){
 const $=id=>document.getElementById(id)
 const root=$('home')
 let active=document.body.classList.contains('home'),fading=false,view=null,lobbies=[],timer=null,failed=false
 if(!active)return {active:false,busy:false,ready(){},fade(){},pad(){}}
 const panel=$('hpanel'),menu=$('hmenu'),list=$('hlist'),search=$('hsearch'),status=$('hstatus')
 const nameInput=$('hname'),codeInput=$('hcode')
 let course=1,listed=true,mode='roam'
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
   const focused=document.activeElement?.dataset?.room
   list.replaceChildren()
   for(const lobby of shown){
     const row=document.createElement('button')
     row.className='hrow'
     row.dataset.room=lobby.room
     const title=document.createElement('b'),meta=document.createElement('span'),count=document.createElement('span')
     title.textContent=lobby.name
     meta.textContent=lobby.mode==='race'?'Race cup':courseNames[lobby.course]
     count.className='hcount'
     count.textContent=lobby.drivers===1?'1 driver':lobby.drivers+' drivers'
     if(lobby.drivers>=8){row.disabled=true;count.textContent='Full · 8/8'}
     if(lobby.drivers)count.classList.add('live')
     row.append(title,meta,count)
     row.onclick=()=>go({room:lobby.room,mode:lobby.mode})
     list.append(row)
     if(lobby.room===focused)row.focus()
   }
   status.textContent=failed?'Can’t reach the lobby list. Retrying…':shown.length?shown.length+(shown.length===1?' lobby':' lobbies')+' open':lobbies.length?'No lobby matches “'+search.value.trim()+'”.':'Looking for lobbies…'
 }
 async function refresh(){
   try{
     const response=await fetch('/lobbies.json',{cache:'no-store',signal:AbortSignal.timeout(6000)})
     if(!response.ok)throw new Error(response.status)
     lobbies=readLobbies(await response.json())
     failed=false
   }catch{failed=true}
   if(active&&view==='find')draw()
 }
 function open(name){
   view=name
   clearInterval(timer)
   root.classList.toggle('paneled',!!name)
   $('hpaneltitle').textContent={find:'Lobbies',create:'New lobby',code:'Join by code'}[name]||''
   panel.hidden=!name
   for(const part of panel.querySelectorAll('[data-pane]'))part.hidden=part.dataset.pane!==name
   for(const b of menu.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.view===name)
   if(name==='find'){draw();refresh();timer=setInterval(refresh,3000);if(!coarse())search.focus()}
   if(name==='create'&&!coarse())nameInput.focus()
   if(name==='code'&&!coarse())codeInput.focus()
   if(!name)menu.querySelector('button').focus()
 }
 const coarse=()=>matchMedia('(pointer:coarse)').matches
 for(const b of menu.querySelectorAll('button[data-view]'))b.onclick=()=>open(view===b.dataset.view?null:b.dataset.view)
 $('hquick').onclick=()=>go({room:'public'})
 $('hrace').onclick=()=>go({room:'race',mode:'race'})
 $('hback').onclick=()=>open(null)
 search.oninput=draw
 function choices(group,value,set){
   for(const b of group.querySelectorAll('button')){
     b.setAttribute('aria-pressed',b.dataset.value===String(value))
     b.onclick=()=>{set(b.dataset.value);choices(group,b.dataset.value,set)}
   }
 }
 choices($('hcourse'),course,v=>course=+v)
 choices($('hmode'),mode,v=>{mode=v;$('hcourse').parentElement.hidden=v==='race'})
 choices($('hvisible'),'1',v=>listed=v==='1')
 $('hcreate').onsubmit=e=>{
   e.preventDefault()
   const name=nameInput.value.trim()
   try{localStorage.setItem('lobbyName',name)}catch{}
   go({room:roomCode(),create:true,name,course,listed,mode})
 }
 $('hjoin').onsubmit=e=>{
   e.preventDefault()
   const code=parseCode(codeInput.value)
   if(!code){$('hcodeError').textContent='That doesn’t look like a room link or code.';codeInput.focus();return}
   go({room:code,mode:/[?&]mode=race\b/.test(codeInput.value)?'race':undefined})
 }
 codeInput.oninput=()=>$('hcodeError').textContent=''

 const layer=()=>Array.from((view?panel:menu).querySelectorAll('button,input')).filter(el=>el.offsetParent&&!el.disabled)
 function step(move){
   const items=layer()
   if(!items.length)return
   const index=items.indexOf(document.activeElement)
   items[index<0?(move>0?0:items.length-1):(index+move+items.length)%items.length].focus()
 }
 addEventListener('keydown',e=>{
   if(!active||document.querySelector('dialog[open]'))return
   if(e.key==='Escape'&&view){open(null);return}
   const typing=document.activeElement?.tagName==='INPUT'
   if(e.key==='ArrowDown'||(!typing&&e.key==='ArrowRight')){e.preventDefault();step(1)}
   if(e.key==='ArrowUp'||(!typing&&e.key==='ArrowLeft')){e.preventDefault();step(-1)}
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
   pad(hit,move){
     if(move)step(move)
     else if(hit(0)){
       const el=document.activeElement
       if(el?.tagName==='BUTTON'&&root.contains(el))el.click()
       else step(1)
     }else if(hit(1)&&view)open(null)
   }
 }
}
