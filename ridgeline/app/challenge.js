import {drawBoard} from './times.js'
// Start-line prompt. Any activity can offer one: pass a spot on the course,
// a title, a detail line, whether it is open to this vehicle and what to do
// when the driver accepts.
const NEAR=9,FAR=12
// The offer in range, or null. An offer already showing holds a little longer
// so it does not flicker at the edge.
export function inRange(offers,p,current=null){
 let found=null,closest=Infinity
 for(const offer of offers){
   const d=Math.hypot(offer.x-p.x,offer.z-p.z)
   if(d<(current===true||offer===current?FAR:NEAR)&&Math.abs(p.y-(offer.y??p.y))<4&&d<closest){found=offer;closest=d}
 }
 return found
}
export function createChallenge(){
 const $=id=>document.getElementById(id)
 let offers=[],shown=null,declined=null
 function display(offer){
   if(offer===shown)return
   shown=offer
   $('challenge').hidden=!offer
   document.body.classList.toggle('challenged',!!offer)
   if(!offer)return
   $('challengeTitle').textContent=offer.title
   $('challenge').firstElementChild.textContent=offer.small??'CHALLENGE'
   refresh()
 }
 // Call when the best times change.
 function refresh(){
   if(!shown)return
   const rows=shown.board?.()??[]
   $('challengeDetail').textContent=shown.detail(rows)
   drawBoard($('challengeBoard'),rows)
 }
 // Returns true if there was a prompt to accept.
 function accept(){
   if(!shown)return false
   const offer=shown
   display(null)
   offer.accept()
   return true
 }
 $('challengeAccept').onclick=accept
 return {accept,refresh,get visible(){return !!shown},
   set(list){offers=list;declined=null;display(null)},
   // Offer again without driving away first.
   renew(){declined=null},
   // After leaving an activity, wait until the driver comes back to the line.
   rest(p){declined=inRange(offers,p,true)},
   // `extra`: one more that comes and goes, or null.
   update(p,allowed,extra){
     const open=offers.filter(o=>o.open());if(extra)open.push(extra)
     const offer=inRange(open,p,shown??declined)
     if(offer!==declined)declined=null
     // The right half of a shared keyboard has no X.
     $('challengeKey').textContent=document.body.classList.contains('keyed')?'/':'X'
     display(allowed&&offer!==declined?offer:null)
   }}
}
