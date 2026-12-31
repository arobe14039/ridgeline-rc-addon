// Positive physics steering turns left; clockwise wheel rotation turns right.
export class WheelInput{
 constructor(){this.reset()}
 reset(){this.pointer=null;this.start=0;this.startY=0;this.value=0;this.pitch=0}
 begin(id,x,y=0){if(this.pointer!==null)return false;this.pointer=id;this.start=x;this.startY=y;return true}
 move(id,x,travel,y=this.startY){
   if(id===this.pointer){
     this.value=Math.max(-1,Math.min(1,(this.start-x)/travel))
     this.pitch=Math.max(-1,Math.min(1,(y-this.startY)/travel))
   }
   return this.value
 }
 end(id){if(id===this.pointer)this.reset()}
}
// The whole zone steers. The wheel slides under the thumb, so nobody has to
// look down to find it.
// A quick tap on the hub, without steering, is the horn.
export function createTouchWheel(element,zone=element,tapped=null){
 const state=new WheelInput()
 let tap=null
 const paint=()=>{
   element.style.setProperty('--turn',`${-state.value*110}deg`)
   element.setAttribute('aria-valuenow',String(Math.round(-state.value*100)))
   element.setAttribute('aria-valuetext',state.value===0?'Centered':`${Math.round(Math.abs(state.value)*100)}% ${state.value>0?'left':'right'}`)
   element.dataset.airPitch=state.pitch.toFixed(2)
 }
 const place=(x=0,y=0)=>{
   element.style.setProperty('--dx',x+'px');element.style.setProperty('--dy',y+'px')
 }
 // Offsets are measured from the resting spot, which the CSS sets.
 function follow(e){
   const area=zone.getBoundingClientRect(),half=element.offsetWidth/2
   const restX=element.offsetLeft+half,restY=element.offsetTop+half
   const x=Math.max(half,Math.min(area.width-half,e.clientX-area.left))
   const y=Math.max(half,Math.min(area.height-half,e.clientY-area.top))
   place(x-restX,y-restY)
 }
 zone.addEventListener('pointerdown',e=>{
   if(!state.begin(e.pointerId,e.clientX,e.clientY))return
   e.preventDefault();zone.setPointerCapture(e.pointerId);element.classList.add('turning')
   const box=element.getBoundingClientRect()
   tap=tapped&&Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2)<box.width*.2?{id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()}:null
   if(zone!==element)follow(e)
 })
 zone.addEventListener('pointermove',e=>{if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>12)tap=null;state.move(e.pointerId,e.clientX,element.clientWidth*.65,e.clientY);paint()})
 const release=e=>{if(tap?.id===e.pointerId){if(e.type==='pointerup'&&performance.now()-tap.at<280)tapped();tap=null}state.end(e.pointerId);if(state.pointer===null){element.classList.remove('turning');place()}paint()}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(name,release)
 const reset=()=>{state.reset();element.classList.remove('turning');place();paint()}
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 // Dialogs, garage and a connected controller never inherit held touch input.
 const observer=new MutationObserver(()=>{if(document.body.classList.contains('controller')||document.body.classList.contains('editing')||document.body.classList.contains('home')||document.querySelector('dialog[open]'))reset()})
 observer.observe(document.body,{attributes:true,attributeFilter:['class']})
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']})
 paint()
 return state
}

// Pedal presses by finger. A thumb can slide between pedals without lifting,
// and sliding onto a button that names a companion key keeps that key down.
export class Pedals{
 constructor(set){this.set=set;this.held=new Map()}
 keys(){return new Set([...this.held.values()].flat())}
 change(run){
   const before=this.keys();run();const after=this.keys()
   for(const key of before)if(!after.has(key))this.set(key,false)
   for(const key of after)if(!before.has(key))this.set(key,true)
 }
 press(id,key,companion){
   const old=this.held.get(id)??[]
   if(old[0]===key)return false
   const keep=companion&&old.includes(companion)?[companion]:[]
   this.change(()=>this.held.set(id,[key,...keep]))
   return true
 }
 release(id){this.change(()=>this.held.delete(id))}
 reset(){this.change(()=>this.held.clear())}
}
export function createPedals(root,set){
 const pedals=new Pedals(set)
 const paint=()=>{const keys=pedals.keys();for(const b of root.querySelectorAll('[data-key]'))b.classList.toggle('held',keys.has(b.dataset.key))}
 const press=(e,b)=>{
   if(!b||!root.contains(b)||!pedals.press(e.pointerId,b.dataset.key,b.dataset.with))return
   try{navigator.vibrate?.(8)}catch{}
   paint()
 }
 root.addEventListener('pointerdown',e=>{
   const b=e.target.closest('[data-key]')
   if(!b)return
   e.preventDefault();root.setPointerCapture(e.pointerId);press(e,b)
 })
 root.addEventListener('pointermove',e=>{
   if(pedals.held.has(e.pointerId))press(e,document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]'))
 })
 const release=e=>{pedals.release(e.pointerId);paint()}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,release)
 const reset=()=>{pedals.reset();paint()}
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 return pedals
}
