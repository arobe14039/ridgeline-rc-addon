// Who is driving: a name shown to others, and a private id that ties this
// seat's times to it. The name is asked once, before the first game.
import {arrows,aim} from './menu.js'
import {form} from './pad.js'
const MAX=16
const first=['Rowdy','Dusty','Muddy','Turbo','Lucky','Rusty','Sideways','Midnight','Gravel','Full-Send']
const last=['Badger','Coyote','Otter','Lizard','Goat','Beetle','Falcon','Gecko','Moose','Fox']
const pick=list=>list[Math.floor(Math.random()*list.length)]
// "Sideways Falcon" would be cut short, so draw again until it fits.
export function suggest(){
 let name
 do name=pick(first)+' '+pick(last);while(name.length>MAX)
 return name
}
export const tidy=text=>Array.from(String(text??'').replace(/\s+/g,' ').trim()).slice(0,MAX).join('').trim()
const read=key=>{try{return localStorage.getItem(key)}catch{return null}}
const keep=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}

export function createDriver(seatNumber,changed){
 const $=id=>document.getElementById(id),guest=seatNumber>1,prefix=guest?'p'+seatNumber+':':''
 const dialog=$('driver'),input=$('driverName')
 let name=tidy(read(prefix+'driverName')),done=null
 // Players two to four join at the press of a button, so each starts with a name that says
 // whose screen it is. Settings can change it.
 if(guest&&!name)name=tidy(tidy(read('driverName')||'Player').slice(0,MAX-3)+' P'+seatNumber)
 // Read each time, because an account brings its own to a new device.
 let player=null
 function seat(){
   const saved=read(prefix+'driverId')
   if(/^[a-f0-9]{32}$/.test(saved))return player=saved
   player??=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
   keep(prefix+'driverId',player)
   return player
 }
 seat()
 // A member's name is theirs alone. Without an answer the name is let through,
 // and the server changes it for others if it has to.
 const free=async next=>{try{return (await (await fetch('/name.json?name='+encodeURIComponent(next),{cache:'no-store',signal:AbortSignal.timeout(4000)})).json()).free!==false}catch{return true}}
 let asking=false
 function ask(run=null){
   done=run
   $('driverTitle').textContent=name?'Change your name':'What’s your name?'
   $('driverSave').textContent=run?'Drive':'Save'
   $('driverError').textContent=''
   input.value=name||suggest()
   dialog.showModal()
   if(document.body.classList.contains('controller'))aim(input)
   else if(!matchMedia('(pointer:coarse)').matches){input.focus();input.select()}
   else $('driverSave').focus()
 }
 async function save(){
   const next=tidy(input.value)
   if(!next){$('driverError').textContent='Type a name first.';input.focus();return}
   if(asking)return
   if(next!==name){
     asking=true
     const open=await free(next)
     asking=false
     if(!dialog.open)return
     if(!open){$('driverError').textContent='A member has this name. Pick another one, or sign in if it is yours.';input.focus();return}
   }
   const old=name,run=done
   name=next;done=null
   keep(prefix+'driverName',name)
   dialog.close()
   if(name!==old)changed(name)
   run?.()
 }
 $('driverForm').onsubmit=e=>{e.preventDefault();save()}
 $('driverCancel').onclick=()=>dialog.close()
 $('driverRandom').onclick=()=>{input.value=suggest();$('driverError').textContent=''}
 arrows(dialog)
 // Typing must not steer, shift or join split screen.
 for(const type of ['keydown','keyup'])dialog.addEventListener(type,e=>e.stopPropagation())
 // The name kept with an account. Nobody has to press Save for it.
 function take(value){
   const next=tidy(value)
   if(!next||next===name)return
   name=next;keep(prefix+'driverName',name);changed(name,true)
 }
 // One for everybody at this screen, so whoever blocks one of them blocks them all.
 return {prefix,get player(){return seat()},get screen(){return read('driverId')||seat()},free,ask,take,get name(){return name},get open(){return dialog.open},
   // Run once there is a name to show.
   ready(run){name?run():ask(run)},
   // A link straight into a room has nothing to go back to.
   required(on){$('driverCancel').hidden=on;dialog.oncancel=on?e=>e.preventDefault():null},
   pad(hit,dx,dy){form(dialog,hit,dx,dy,{back(){if(!$('driverCancel').hidden)dialog.close()}})}}
}
