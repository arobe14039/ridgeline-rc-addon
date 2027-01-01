// Home screen: the vehicle on its map, and where to go from here. Plus what the
// Friends page and the tests share about rooms.
import {nextInRows,regain,selected} from './menu.js'
import {form} from './pad.js'
// By course number. The others were taken out, see docs/unreal-match.md.
export const courseNames={1:'Kitchen',3:'Proving Ground'}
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
export const isRoomCode=code=>/^[A-Z]{4}$/.test(code??'')
export function filterLobbies(list,query){
 const words=String(query??'').toLowerCase().split(/\s+/).filter(Boolean)
 return list.filter(l=>{
   const text=(l.name+' '+courseNames[l.course]).toLowerCase()
   return words.every(w=>text.includes(w))
 })
}
export function readLobbies(data){
 if(!Array.isArray(data))return []
 return data.filter(l=>l&&typeof l.room==='string'&&typeof l.name==='string').map(l=>({
   room:l.room,name:l.name,course:l.course===3?3:1,drivers:Number.isInteger(l.drivers)&&l.drivers>0?l.drivers:0
 }))
}
export const seatsOf=()=>16

// `shown` says what stands on the screen: {title, kind, map}.
export function createHome({roam,quick,show,shown}){
 const $=id=>document.getElementById(id),body=document.body
 const root=$('home'),menu=$('hmenu')
 let active=body.classList.contains('home'),text=''
 if(!active)return {active:false,ready(){},leave(){},pad(){},refresh(){}}
 const jobs={hroam:roam,hquick:quick,hfriends:()=>show('friends'),hsettings:()=>show('settings')}
 for(const [id,run] of Object.entries(jobs))$(id).onclick=()=>{if(active&&!body.classList.contains('loading'))run()}
 const list=()=>[...menu.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.disabled)
 function step(all,dx,dy){
   if(!all.length||regain(all))return
   const at=all.indexOf(selected()),to=nextInRows(all.map(b=>b.getBoundingClientRect()),at,dx,dy)
   // One list, so it joins up at the ends.
   all[to===at&&dy?dy>0?0:all.length-1:to].focus({preventScroll:true})
 }
 addEventListener('keydown',e=>{
   if(!active||document.querySelector('dialog[open]'))return
   const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=(e.key==='ArrowDown')-(e.key==='ArrowUp')
   if(dx||dy){e.preventDefault();step(list(),dx,dy)}
 })
 function refresh(){
   const {title,kind,map}=shown(),now=title+kind+map
   if(!active||now===text)return
   text=now
   root.querySelector('#hride strong').textContent=title
   root.querySelector('#hride span').textContent=kind
   $('hroam').querySelector('span').textContent='Drive '+(map==='Kitchen'?'in the ':'on the ')+map
 }
 return {
   get active(){return active},
   refresh,
   // The world has rendered: reveal it and unlock the list.
   ready(){
     refresh();body.classList.remove('loading')
     if(!matchMedia('(pointer:coarse)').matches)$('hroam').focus({preventScroll:true})
   },
   leave(){active=false;body.classList.remove('home','loading');document.activeElement?.blur?.()},
   pad(hit,dx,dy){
     const all=list()
     if(dx||dy)step(all,dx,dy)
     else form(root,hit,0,0,{list:all})
   }
 }
}
