// The second view is a regular same-origin room client with its own Jolt world.
// Only input ownership and the viewport lifecycle cross the frame boundary.
export const guest=window!==parent && window.frameElement?.id==='copilot'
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
export function localPlayers(resize,canJoin,key,release,flying,racing=()=>false){
 const body=document.body,button=document.getElementById('joinLocal')
 let first=null
 let frame=null,second=null,held=new Set(),used=null
 const local={key,release,get second(){return second},get active(){return !!frame},leave}
 window.localSeat=local
 const host=guest?parent.localSeat:local
 if(guest){
   body.classList.add('duo','guest')
   button.textContent='P2 · Leave split'
   button.onclick=host.leave
 }else button.onclick=()=>frame?leave():join(null)
 function join(index){
   if(guest||frame||!canJoin())return
   release()
   second=index
   frame=document.createElement('iframe')
   frame.id='copilot'
   frame.title='Player 2'
   frame.allow='gamepad'
   body.classList.add('joiningLocal')
   frame.onload=()=>body.classList.remove('joiningLocal')
   frame.src=location.pathname+'?'+new URLSearchParams({room:new URLSearchParams(location.search).get('room')??'public'})
   if(new URLSearchParams(location.search).get('benchmark')==='split')frame.src+='&benchmark=split'
   button.textContent='P1 · End split'
   body.classList.add('duo')
   body.append(frame)
   resize()
 }
 function leave(){
   if(!frame)return
   frame.contentWindow?.localSound?.leave?.()
   frame.remove()
   frame=null;second=null;first=null
   body.classList.remove('duo','joiningLocal')
   button.innerHTML='Press <b>X</b> to join'
   release();resize();window.focus()
 }
 const bindings={arrowup:'arrowup',arrowdown:'arrowdown',arrowleft:'arrowleft',arrowright:'arrowright',enter:' ',backspace:'r','.':'c',',':'g','/':'x'}
 window.addEventListener('keydown',route,true)
 window.addEventListener('keyup',route,true)
 function route(e){
   if(shortcut(e)){if(e.metaKey)letGo();return}
   const k=keyName(e)
   if(!host.active){
     if(!guest&&k==='x'&&!flying()&&e.type==='keydown'&&!e.repeat&&canJoin()){
       e.preventDefault();e.stopImmediatePropagation();join(null)
     }
     return
   }
   if(e.type==='keydown'&&(document.querySelector('dialog[open]')||body.classList.contains('editing')))return
   // The right Shift key is player two's.
   const right=e.code==='ShiftRight',mapped=right||Object.hasOwn(bindings,k)
   if(!mapped&&!['w','a','s','d',' ','g','c','r','shift'].includes(k)&&!('eq'.includes(k)&&racing()))return
   e.preventDefault();e.stopImmediatePropagation()
   const target=mapped?(guest?local:frame?.contentWindow.localSeat):host
   target?.key({key:mapped&&!right?bindings[k]:k,type:e.type,repeat:e.repeat,preventDefault(){}})
 }
 window.addEventListener('blur',letGo)
 function letGo(){host.release();frame?.contentWindow.localSeat?.release();release()}
 const pressed=g=>g.buttons[2]?.pressed
 function select(pads,active){
   if(guest)return pads.find(g=>g.index===host.second)
   // Reserve a disconnected seat for its pad. An unassigned replacement
   // can claim the vacant seat without taking the other player's controls.
   if(frame){
     if(first===null&&second===null&&pads.length)first=pads[0].index
     if(!pads.some(g=>g.index===second)){
       const spare=pads.find(g=>g.index!==first)
       if(spare)second=spare.index
     }
     const p1=pads.find(g=>g.index===first)||pads.find(g=>g.index!==second)
     if(p1)first=p1.index
     return p1
   }
   const primary=pads.find(g=>g.index===active)||pads[0]
   first=primary?.index??null
   if(!frame&&canJoin()&&document.hasFocus()){
     // A pad already driving P1 keeps X for shifting. An unused pad can join.
     const joining=pads.find(g=>pressed(g)&&!held.has(g.index)&&
       (g!==primary||pads.length===1&&!flying()&&used!==g.index))
     if(joining)join(joining.index)
     if(primary&&(primary.buttons[7]?.value>.05||primary.buttons[6]?.value>.05||Math.abs(primary.axes[0])>.25))used=primary.index
   }
   held=new Set(pads.filter(pressed).map(g=>g.index))
   if(frame&&first===second)first=null
   return pads.find(g=>g.index===active&&g.index!==second)||pads.find(g=>g.index!==second)
 }
 return {select,join,focused:()=>guest?parent.document.hasFocus():document.hasFocus(),leave:host.leave}
}
