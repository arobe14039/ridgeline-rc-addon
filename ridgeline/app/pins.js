// Free-roam pins over the start of every race, crawl and ring trial. They are
// drawn as page elements, so names stay sharp at any graphics level.
import {distanceText} from './units.js'
const {hypot,min,max}=Math
// Closer than this the start-line prompt takes over.
const CLOSE=10
// Size of a pin without its name, from the tip up, and the step used to stack.
export const ICON=34,TAIL=9,TALL=ICON+TAIL,STEP=TALL+3
const overlaps=(a,b,gap=0)=>a.l<b.r+gap&&a.r>b.l-gap&&a.t<b.b+gap&&a.b>b.t-gap
const rect=(x,y,width,lift)=>({l:x-width/2,r:x+width/2,t:y-lift-TALL,b:y-lift})
// Decide how each pin shows. `spots` have a tip x, y in pixels, a distance d,
// the full width with a name, and whether the name shows already (open).
// `blocked` holds the screen areas of buttons and gauges. The nearest pins
// choose first. Pins that would cover another lose their name, then move up.
export function arrange(spots,width,height,blocked=[],names=Infinity){
 const placed=[]
 for(const spot of [...spots].sort((a,b)=>a.d-b.d)){
   spot.shown=false;spot.named=false;spot.lift=0
   if(spot.x<ICON/2||spot.x>width-ICON/2||spot.y<TALL||spot.y>height)continue
   // A name that already shows needs less room, so it does not flicker.
   const full=rect(spot.x,spot.y,spot.width,0),gap=spot.open?3:14
   const clear=(r,gap)=>!blocked.some(b=>overlaps(r,b,gap))&&!placed.some(b=>overlaps(r,b,gap))
   if(names>0&&full.l>=6&&full.r<=width-6&&clear(full,gap)){
     names--;spot.shown=spot.named=true;placed.push(full)
     continue
   }
   for(let lift=0;lift<=STEP*3;lift+=STEP){
     const small=rect(spot.x,spot.y,ICON,lift)
     if(small.t<0)break
     if(!clear(small,1))continue
     spot.shown=true;spot.lift=lift;placed.push(small)
     break
   }
 }
 return spots
}
const HUD='.tl,.tr>button,#rail button,#dash,#map,#hints,#joinLocal,#challenge,#cableStatus,#soundHint,#steeringWheel,#wheelHelp,.pedals button'
const kinds={race:'flag',crawl:'peak',ring:'plane'}
export function createPins(point){
 const layer=document.getElementById('pins')
 let pins=[],blocked=[],clock=Infinity
 function measure(){
   clock=0
   blocked=[...document.querySelectorAll(HUD)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&(e.id!=='cableStatus'||e.textContent))
     .map(e=>{const {left:l,top:t,right:r,bottom:b}=e.getBoundingClientRect();return {l,t,r,b}})
   for(const pin of pins){
     const text=distanceText(pin.d)
     if(pin.far.textContent!==text)pin.far.textContent=text
     pin.width=ICON+pin.label.offsetWidth
   }
 }
 return {
   // Each place has x, y, z, a name, a kind and usable(), which says whether the
   // current vehicle can use it.
   set(places){
     layer.hidden=true;clock=Infinity
     pins=places.map(place=>{
       const root=document.createElement('div'),plate=document.createElement('div'),label=document.createElement('span'),far=document.createElement('i'),name=document.createElement('b')
       root.className='pin';root.dataset.kind=place.kind
       plate.innerHTML='<svg class="ic"><use href="#i-'+kinds[place.kind]+'"/></svg>'
       name.textContent=place.name
       label.append(name,far);plate.append(label);root.append(plate)
       return {...place,root,label,far,shown:false,named:false,d:0,width:0}
     })
     layer.replaceChildren(...pins.map(p=>p.root))
   },
   update(p,cam,width,height,dt,allowed){
     layer.hidden=!allowed||!pins.length
     if(layer.hidden){clock=Infinity;return}
     cam.updateMatrixWorld()
     const spots=[]
     for(const pin of pins){
       pin.d=hypot(pin.x-p.x,pin.y-p.y,pin.z-p.z)
       pin.open=pin.shown&&pin.named
       pin.shown=false
       if(!pin.usable()||pin.d<CLOSE)continue
       point.set(pin.x,pin.y,pin.z).applyMatrix4(cam.matrixWorldInverse)
       if(point.z>-1)continue
       point.applyMatrix4(cam.projectionMatrix)
       pin.sx=(point.x+1)*width/2;pin.sy=(1-point.y)*height/2
       // A camera that looks down, as from the helicopter, leaves far starts
       // above the picture. Keep those along the top, in the right direction.
       if(pin.d>25)pin.sy=max(pin.sy,112,height*.22)
       spots.push(pin)
     }
     if((clock+=dt)>.3)measure()
     // Phones have less room, so only the two nearest carry a name.
     for(const spot of arrange(spots.map(pin=>({pin,x:pin.sx,y:pin.sy,d:pin.d,width:pin.width,open:pin.open})),width,height,blocked,min(width,height)<500?2:Infinity))Object.assign(spot.pin,{shown:spot.shown,named:spot.named,lift:spot.lift})
     for(const pin of pins){
       pin.root.classList.toggle('shown',pin.shown)
       if(!pin.shown)continue
       pin.root.classList.toggle('named',pin.named)
       pin.root.style.transform='translate('+pin.sx.toFixed(1)+'px,'+pin.sy.toFixed(1)+'px)'
       pin.root.style.setProperty('--lift',pin.lift+'px')
       pin.root.style.setProperty('--size',max(.84,min(1,1.1-pin.d/500)).toFixed(3))
       pin.root.style.zIndex=1000-min(999,pin.d|0)
     }
   }}
}
