// The second view is a regular same-origin room client with its own Jolt world.
// Only input ownership and the viewport lifecycle cross the frame boundary.
// Some tests load this file without a page.
const own=globalThis.window&&window!==parent?Number(window.frameElement?.dataset.seat)||1:1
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
// `space`: the room has a place left.
export function localPlayers(resize,{canJoin,open,space=()=>true,key,release,flying}){
 const body=document.body,button=document.getElementById('joinLocal')
 // One entry a player, in the order of the views: {seat, pad, typed, frame, cover}.
 // pad: the controller's index, kept while it is unplugged. gone: it is unplugged now.
 // typed: when the keyboard last drove it. Player one also has `touched`, the same for the controller.
 const me={seat:own,pad:null,gone:false,typed:-Infinity,touched:-Infinity}
 // held: controllers with X down. known: all that were there a frame ago.
 let mates=[],held=new Set(),known=new Set(),used=null
 const free=document.createElement('button')
 free.id='freeSeat';free.type='button';free.hidden=true
 const local={key,release,leave,join,
   get active(){return mates.length>0},get count(){return mates.length+1},get full(){return mates.length+1>=PLAYERS},
   get next(){return vacant()},padOf:seat=>mates.find(m=>m.seat===seat)?.pad??null,keyboard}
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
 const focused=()=>(guest?parent:window).document.hasFocus()
 const busy=page=>!!page.querySelector('dialog[open]')||page.body.classList.contains('editing')
 const writes=e=>!!e.target?.matches?.('input,textarea')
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
   else button.innerHTML='Press <b>X</b> on another controller to join'
   release();resize()
 }
 // Where the other views load from: the room that this page is in.
 function address(){
   const params=new URLSearchParams(location.search),ask={room:params.get('room')??'public'}
   if(['split','split4'].includes(params.get('benchmark')))ask.benchmark=params.get('benchmark')
   return location.pathname+'?'+new URLSearchParams(ask)
 }
 // Player one changed the room: everybody on this screen comes along.
 function follow(){if(!guest)for(const m of mates){const to=address();if(new URL(to,location.href).search!==new URL(m.frame.src).search)m.frame.src=to}}
 const vacant=()=>[2,3,4].find(n=>!mates.some(m=>m.seat===n))
 function join(index){
   if(guest)return host.join(index)
   if(host.full||!(mates.length?open():canJoin()))return
   if(!space()){window.notice?.('No room for another player: every place is taken.');return}
   // A controller that lies there while player one drives with the keys is free for others.
   if(!mates.length&&me.typed>me.touched)me.pad=null
   const seat=vacant()
   const frame=document.createElement('iframe'),cover=document.createElement('div')
   // Always player two's, whoever sits where.
   frame.id=seat===2?'copilot':'copilot'+seat
   frame.className='seatView';cover.className='seatCover'
   frame.dataset.seat=cover.dataset.seat=seat
   frame.title='Player '+seat
   frame.allow='gamepad'
   cover.textContent='P'+seat+'  /  Loading vehicle…'
   frame.onload=()=>{cover.remove();frame.contentDocument?.body?.classList.toggle('quad',mates.length>1)}
   frame.src=address()
   mates.push({seat,frame,cover,pad:index,gone:false,typed:-Infinity})
   mates.sort((a,b)=>a.seat-b.seat)
   // Moving a frame in the page would load it again, so only its place changes.
   document.documentElement.append(frame,cover)
   layout()
   if(mates.length===1&&!new URLSearchParams(location.search).has('benchmark'))window.notice?.('Players 3 and 4 can join too: press X on another controller.')
   return seat
 }
 // One player, or everybody but player one.
 function leave(seat){
   // Not from inside the frame that goes: the rest of its code would run without a page.
   if(guest){parent.queueMicrotask(()=>host.leave(seat??own));return}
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
 // Has no controller that works right now.
 const bare=s=>s.pad===null||s.gone
 // The right half of the keyboard belongs to one of the other players: who joined
 // with it, else the first without a controller, else the first.
 function keyboard(){return (mates.find(m=>bare(m)&&m.typed>-Infinity)??mates.find(bare)??mates[0])?.seat??null}
 const bindings={arrowup:'arrowup',arrowdown:'arrowdown',arrowleft:'arrowleft',arrowright:'arrowright',enter:' ',backspace:'r',k:'m','.':'c',',':'g','/':'x'}
 window.addEventListener('keydown',route,true)
 window.addEventListener('keyup',route,true)
 function route(e){
   if(shortcut(e)){if(e.metaKey)letGo();return}
   const k=keyName(e)
   if(!host.active){
     if(e.type!=='keydown'||guest)return
     if(['w','a','s','d'].includes(k)&&!writes(e))me.typed=performance.now()
     if(k==='x'&&!flying()&&!e.repeat&&canJoin()){
       e.preventDefault();e.stopImmediatePropagation()
       const seat=join(null),mate=mates.find(m=>m.seat===seat)
       if(mate)mate.typed=performance.now()
     }
     return
   }
   // The right Shift key is player two's.
   const right=e.code==='ShiftRight',mapped=right||Object.hasOwn(bindings,k)
   const press={key:mapped&&!right?bindings[k]:k,type:e.type,repeat:e.repeat,preventDefault(){}}
   if(host.pass(own,mapped,k,press)){e.preventDefault();e.stopImmediatePropagation();return}
   // A guest's menu leaves the driving keys to player one.
   if(e.type==='keydown'&&busy(document)&&(!guest||writes(e)||!['w','a','s','d'].includes(k)))return
   if(!mapped&&!['w','a','s','d',' ','g','c','r','e','f','h','q','t','shift'].includes(k))return
   e.preventDefault();e.stopImmediatePropagation()
   host.press(mapped,press)
 }
 // Player one gets the left half of the keyboard, `keyboard()` the right half.
 local.press=(right,e)=>{
   const seat=right?mates.find(m=>m.seat===keyboard()):me
   if(!seat)return
   if(e.type==='keydown'&&(seat===me||bare(seat)))seat.typed=performance.now()
   if(seat===me)key(e);else seat.frame.contentWindow?.localSeat?.key(e)
 }
 // A menu opened with a controller takes the focus of the browser along. The keys
 // still go to whoever sits at the keyboard, and the focus goes back there.
 local.pass=(from,right,k,e)=>{
   const here=all().find(s=>s.seat===from)
   if(!here||bare(here))return false
   const mate=right&&mates.find(m=>m.seat===keyboard()&&bare(m)),to=right?mate||(busy(document)?me:null):me
   if(!to||!bare(to))return false
   const page=to===me?window:to.frame.contentWindow
   if(!page?.localSeat)return false
   if(e.type==='keydown'){page.focus();to.typed=performance.now()}
   page.localSeat.key(busy(page.document)?{...e,key:k}:e)
   return true
 }
 local.letGo=()=>{release();for(const m of mates)m.frame.contentWindow?.localSeat?.release()}
 // Another player's view may have taken the focus. Then the keys are still held.
 window.addEventListener('blur',()=>setTimeout(()=>{if(!host.active||!focused())letGo()}))
 function letGo(){host.letGo();release()}
 const pressed=g=>g.buttons[2]?.pressed
 const touched=g=>g.buttons.some((b,i)=>i!==2&&(b.pressed||b.value>.3))
 const driven=g=>touched(g)||Math.abs(g.axes[0])>.25
 // Who holds which controller. Called on every frame of player one's page.
 function seatPads(pads){
   const now=performance.now(),spares=()=>pads.filter(g=>!all().some(s=>s.pad===g.index))
   const asks=g=>pressed(g)&&!held.has(g.index)
   const take=(s,g)=>{s.pad=g.index;s.gone=false;s.typed=-Infinity;if(s===me)me.touched=now;else s.frame.contentWindow?.localSeat?.release()}
   for(const s of all())s.gone=s.pad!==null&&!pads.some(g=>g.index===s.pad)
   if(!me.gone&&pads.some(g=>g.index===me.pad&&driven(g)))me.touched=now
   for(const s of all())if(bare(s)){
     // A player on the keyboard keeps it until they have let go of it for a while.
     const list=spares(),idle=now-s.typed>10000
     // Unplugged: the next controller that turns up is theirs, without a button. So is
     // a single spare one for a player who never had any. Else the first that is used.
     // X counts too, but for player one and at the keyboard it means another player.
     const g=(s.gone?list.find(g=>!known.has(g.index)):s.typed===-Infinity&&list.length===1?list[0]:null)??
       (idle?list.find(g=>touched(g)||s.typed===-Infinity&&(s!==me||s.gone)&&asks(g)):null)
     if(g)take(s,g)
   }
   // X on a controller that nobody holds adds a player. So does X on the one of
   // player one, who drives with the keys.
   if(open()&&focused())for(const g of pads)if(asks(g)&&!host.full){
     if(g.index===me.pad){if(!(me.typed>me.touched))continue;me.pad=null}
     else if(all().some(s=>s.pad===g.index))continue
     join(g.index)
   }
 }
 // Which controls this view explains: the half of the keyboard, or that there are none yet.
 function tell(pad){
   const {classList}=body,keyed=!pad&&host.keyboard()===own
   classList.toggle('keyed',keyed);classList.toggle('unmanned',!pad&&!keyed&&!classList.contains('touch'))
 }
 function select(pads,active){
   if(guest){const pad=pads.find(g=>g.index===host.padOf(own));tell(pad);return pad}
   if(!mates.length){
     const primary=pads.find(g=>g.index===active)||pads[0]
     me.pad=primary?.index??null;me.gone=false
     if(primary&&driven(primary))me.touched=performance.now()
     if(canJoin()&&focused()){
       // A pad already driving P1 keeps X for shifting. An unused pad can join.
       const joining=pads.find(g=>pressed(g)&&!held.has(g.index)&&
         (g!==primary||!flying()&&(me.typed>me.touched||pads.length===1&&used!==g.index)))
       if(joining){const was=me.pad;if(joining===primary)me.pad=null;if(!join(joining.index))me.pad=was}
       if(primary&&(primary.buttons[7]?.value>.05||primary.buttons[6]?.value>.05||Math.abs(primary.axes[0])>.25))used=primary.index
     }
   }
   if(mates.length)seatPads(pads)
   held=new Set(pads.filter(pressed).map(g=>g.index));known=new Set(pads.map(g=>g.index))
   return pads.find(g=>g.index===me.pad)
 }
 return {select,join,leave,focused,follow,
   get active(){return host.active},get full(){return host.full},get count(){return host.count},
   // The number of the player who joins next.
   get next(){return host.next}}
}
