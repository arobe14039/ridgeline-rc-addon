// The second view is a regular same-origin room client with its own Jolt world.
// Only input ownership and the viewport lifecycle cross the frame boundary.
const own=window!==parent?Number(window.frameElement?.dataset.seat)||1:1
// 1 is the page itself. Players two to four each have a frame.
export const seatNumber=own
export const guest=own>1
// What a seat saves is kept apart from what player one saves.
export const prefix=guest?'p'+own+':':''
export const PLAYERS=4
// The part of the page that belongs to this player. Frames fill theirs. Player
// one's page is the whole window, so it takes a half or a quarter of it.
export function view(){
 const {classList}=document.body
 return {width:!guest&&classList.contains('duo')?Math.floor(innerWidth/2):innerWidth,
  height:!guest&&classList.contains('quad')?Math.floor(innerHeight/2):innerHeight}
}
// What a key is called in the game. Other alphabets go by the place of the key,
// and so do the three keys beside player two's Shift, which changes what they type.
// Autofill sends keys without a name.
const beside={Comma:',',Period:'.',Slash:'/'}
export function keyName({key='',code='',shiftKey}){
 if(shiftKey&&Object.hasOwn(beside,code))return beside[code]
 return key.length===1&&key>'\x7f'&&/^Key[A-Z]$/.test(code)?code[3].toLowerCase():key.toLowerCase()
}
// Shortcuts of the browser are not for the game. A Mac never says that the other
// key of a shortcut was let go.
export const shortcut=e=>e.type==='keydown'&&!!(e.metaKey||e.ctrlKey&&e.key!=='Control')
// `canJoin`: player one's screen is free for X. `open`: the room is ready for more players.
export function localPlayers(resize,{canJoin,open,key,release,flying,racing=()=>false}){
 const body=document.body,button=document.getElementById('joinLocal')
 // One entry a player, in the order of the views: {seat, pad, typed, frame, cover}.
 // pad: the controller's index, kept while it is unplugged. typed: when the keyboard last drove it.
 const me={seat:own,pad:null,typed:-Infinity}
 let mates=[],held=new Set(),used=null
 const free=document.createElement('button')
 free.id='freeSeat';free.type='button';free.hidden=true
 const local={key,release,leave,join,
   get active(){return mates.length>0},get count(){return mates.length+1},get full(){return mates.length+1>=PLAYERS},get next(){return vacant()},
   padOf:seat=>mates.find(m=>m.seat===seat)?.pad??null,keyboard}
 window.localSeat=local
 const host=guest?parent.localSeat:local
 if(guest){
   body.classList.add('duo','guest')
   // The next view may have come or gone while this one was loading.
   body.classList.toggle('quad',host.count>2)
   button.textContent='P'+own+' · Leave'
   button.onclick=()=>host.leave(own)
 }else{
   document.documentElement.append(free)
   button.onclick=()=>mates.length?leave():join(null)
   free.onclick=()=>join(null)
 }
 const all=()=>[me,...mates]
 // Two players sit side by side. From three on, everybody has a quarter.
 function layout(){
   const quad=mates.length>1
   body.classList.toggle('duo',mates.length>0);body.classList.toggle('quad',quad)
   mates.forEach((m,i)=>{
     m.frame.dataset.place=m.cover.dataset.place=quad?i+2:'side'
     m.frame.contentDocument?.body?.classList.toggle('quad',quad)
   })
   free.hidden=mates.length!==2
   const next=vacant()
   if(next)free.innerHTML='<span>Player '+next+'</span><span>Press <b>X</b> on another controller</span>'
   if(mates.length)button.textContent='P1 · End split'
   else button.innerHTML='Press <b>X</b> to join'
   release();resize()
 }
 const vacant=()=>[2,3,4].find(n=>!mates.some(m=>m.seat===n))
 function join(index){
   if(guest)return host.join(index)
   if(host.full||!(mates.length?open():canJoin()))return
   const seat=vacant(),params=new URLSearchParams(location.search)
   const frame=document.createElement('iframe'),cover=document.createElement('div')
   // Always player two's, whoever sits where.
   frame.id=seat===2?'copilot':'copilot'+seat
   frame.className='seatView';cover.className='seatCover'
   frame.dataset.seat=cover.dataset.seat=seat
   frame.title='Player '+seat
   frame.allow='gamepad'
   cover.textContent='P'+seat+'  /  Loading vehicle…'
   frame.onload=()=>{cover.remove();frame.contentDocument?.body?.classList.toggle('quad',mates.length>1)}
   const ask={room:params.get('room')??'public'}
   // A room that everybody lost at once is opened again by whoever is back first.
   if(params.get('mode'))ask.mode=params.get('mode')
   if(['split','split4'].includes(params.get('benchmark')))ask.benchmark=params.get('benchmark')
   frame.src=location.pathname+'?'+new URLSearchParams(ask)
   mates.push({seat,frame,cover,pad:index,typed:-Infinity})
   mates.sort((a,b)=>a.seat-b.seat)
   // Moving a frame in the page would load it again, so only its place changes.
   document.documentElement.append(frame,cover)
   layout()
   return seat
 }
 // One player, or everybody but player one.
 function leave(seat){
   if(guest)return host.leave(seat??own)
   const going=mates.filter(m=>seat===undefined||m.seat===seat)
   if(!going.length)return
   for(const {frame,cover} of going){
     frame.contentWindow?.localSound?.leave?.()
     frame.remove();cover.remove()
   }
   mates=mates.filter(m=>!going.includes(m))
   if(!mates.length)me.pad=null
   layout();window.focus()
 }
 // The right half of the keyboard belongs to one of the other players: who joined
 // with it, else the first without a controller, else the first.
 function keyboard(){return (mates.find(m=>m.typed>-Infinity)??mates.find(m=>m.pad===null)??mates[0])?.seat??null}
 const bindings={arrowup:'arrowup',arrowdown:'arrowdown',arrowleft:'arrowleft',arrowright:'arrowright',enter:' ',backspace:'r','.':'c',',':'g','/':'x'}
 window.addEventListener('keydown',route,true)
 window.addEventListener('keyup',route,true)
 function route(e){
   if(shortcut(e)){if(e.metaKey)letGo();return}
   const k=keyName(e)
   if(!host.active){
     if(e.type!=='keydown'||guest)return
     if(['w','a','s','d'].includes(k))me.typed=performance.now()
     if(k==='x'&&!flying()&&!e.repeat&&canJoin()){
       e.preventDefault();e.stopImmediatePropagation()
       const seat=join(null),mate=mates.find(m=>m.seat===seat)
       if(mate)mate.typed=performance.now()
     }
     return
   }
   if(e.type==='keydown'&&(document.querySelector('dialog[open]')||body.classList.contains('editing')))return
   // The right Shift key is player two's.
   const right=e.code==='ShiftRight',mapped=right||Object.hasOwn(bindings,k)
   if(!mapped&&!['w','a','s','d',' ','g','c','r','shift'].includes(k)&&!('eq'.includes(k)&&racing()))return
   e.preventDefault();e.stopImmediatePropagation()
   host.press(mapped,{key:mapped&&!right?bindings[k]:k,type:e.type,repeat:e.repeat,preventDefault(){}})
 }
 // Player one gets the left half of the keyboard, `keyboard()` the right half.
 local.press=(right,e)=>{
   const seat=right?mates.find(m=>m.seat===keyboard()):me
   if(!seat)return
   if(e.type==='keydown'&&(seat===me||seat.pad===null))seat.typed=performance.now()
   if(seat===me)key(e);else seat.frame.contentWindow?.localSeat?.key(e)
 }
 local.letGo=()=>{release();for(const m of mates)m.frame.contentWindow?.localSeat?.release()}
 window.addEventListener('blur',letGo)
 function letGo(){host.letGo();release()}
 const pressed=g=>g.buttons[2]?.pressed
 const touched=g=>g.buttons.some((b,i)=>i!==2&&(b.pressed||b.value>.3))
 // Who holds which controller. Called on every frame of player one's page.
 function seatPads(pads){
   const present=i=>pads.some(g=>g.index===i)
   const spares=()=>pads.filter(g=>!all().some(s=>s.pad===g.index))
   // Unplugged: the next controller that turns up is theirs, without a button.
   for(const s of all())if(s.pad!==null&&!present(s.pad)){const g=spares()[0];if(g)s.pad=g.index}
   // Never had one. A single spare one is clearly meant for them. With more to
   // pick from, the first that is used. A player on the keyboard keeps it until
   // they have let go of it for a while and pick a controller up.
   for(const s of all())if(s.pad===null){
     const list=spares(),idle=performance.now()-s.typed>10000
     const g=s.typed===-Infinity&&list.length===1?list[0]:idle?list.find(touched):null
     if(g)s.pad=g.index
   }
   // X on a controller that nobody holds adds a player.
   if(!host.full&&open()&&document.hasFocus()){
     const g=spares().find(g=>pressed(g)&&!held.has(g.index))
     if(g)join(g.index)
   }
 }
 function select(pads,active){
   if(guest){const mine=host.padOf(own);return pads.find(g=>g.index===mine)}
   if(mates.length){
     seatPads(pads)
     held=new Set(pads.filter(pressed).map(g=>g.index))
     return pads.find(g=>g.index===me.pad)
   }
   const primary=pads.find(g=>g.index===active)||pads[0]
   me.pad=primary?.index??null
   if(canJoin()&&document.hasFocus()){
     // A pad already driving P1 keeps X for shifting. An unused pad can join.
     const joining=pads.find(g=>pressed(g)&&!held.has(g.index)&&
       (g!==primary||pads.length===1&&!flying()&&used!==g.index))
     if(joining){if(joining===primary)me.pad=null;join(joining.index)}
     if(primary&&(primary.buttons[7]?.value>.05||primary.buttons[6]?.value>.05||Math.abs(primary.axes[0])>.25))used=primary.index
   }
   held=new Set(pads.filter(pressed).map(g=>g.index))
   return pads.find(g=>g.index===me.pad)
 }
 return {select,join,leave,focused:()=>guest?parent.document.hasFocus():document.hasFocus(),
   get active(){return host.active},get full(){return host.full},get count(){return host.count},
   // The number of the player who would join now.
   get next(){return host.next},
   // This view's player has the right half of the keyboard.
   get keyed(){return guest&&host.keyboard()===own}}
}
