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
export function createTouchWheel(element){
 const state=new WheelInput()
 const paint=()=>{
   element.style.setProperty('--turn',`${-state.value*110}deg`)
   element.setAttribute('aria-valuenow',String(Math.round(-state.value*100)))
   element.setAttribute('aria-valuetext',state.value===0?'Centered':`${Math.round(Math.abs(state.value)*100)}% ${state.value>0?'left':'right'}`)
   element.dataset.airPitch=state.pitch.toFixed(2)
 }
 element.addEventListener('pointerdown',e=>{
   if(!state.begin(e.pointerId,e.clientX,e.clientY))return
   e.preventDefault();element.setPointerCapture(e.pointerId);element.classList.add('turning')
 })
 element.addEventListener('pointermove',e=>{state.move(e.pointerId,e.clientX,element.clientWidth*.65,e.clientY);paint()})
 const release=e=>{state.end(e.pointerId);if(state.pointer===null)element.classList.remove('turning');paint()}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(name,release)
 const reset=()=>{state.reset();element.classList.remove('turning');paint()}
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
 // Dialogs, garage and a connected controller never inherit held touch input.
 const observer=new MutationObserver(()=>{if(document.body.classList.contains('controller')||document.body.classList.contains('editing')||document.body.classList.contains('home')||document.querySelector('dialog[open]'))reset()})
 observer.observe(document.body,{attributes:true,attributeFilter:['class']})
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']})
 paint()
 return state
}