// Free-roam pins over the start of every race, offroad and ring trial. They are
// drawn as page elements, so names stay sharp at any graphics level.
import {distanceText,DISPLAY} from './units.js'
import {tintOf} from './talk.js'
const {hypot,min,max}=Math
// Closer than this the start-line prompt takes over.
const CLOSE=10
// Signs stand on the screen up to 100 ft away, as the game shows distances. Farther ones are on the map (map.js).
const REACH=100*.3048/DISPLAY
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
const HUD='#towMark:not([hidden]),.tl,.tr>button,#rail button,#dash,#map,#raceItem,#itemName,#hints,#joinLocal,#challenge,#cableStatus,#soundHint,#steeringWheel,#wheelHelp,.pedals button,#perfHud,#talk,.rgBoard,.rgCard,.rgSay'
const kinds={race:'flag',offroad:'peak',ring:'plane',job:'box',dare:'flag'}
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
   // For the map: every place the vehicle can use, however far it is.
   get marks(){return pins.filter(pin=>pin.now?pin.now():pin.usable()).map(pin=>pin.now?{...pin,...pin.now()}:pin)},
   update(p,cam,width,height,dt,allowed,reserved=[]){
     layer.hidden=!allowed||!pins.length
     if(layer.hidden){clock=Infinity;return}
     cam.updateMatrixWorld()
     const spots=[]
     // The one that comes and goes. While it is the only one that counts, the others wait.
     let only=false
     for(const pin of pins)if(pin.now){const t=pin.now();pin.there=!!t;if(t){only=t.only;if(pin.name!==t.name){pin.name=pin.label.firstChild.textContent=t.name;clock=Infinity}Object.assign(pin,{x:t.x,y:t.y,z:t.z})}}
     for(const pin of pins){
       pin.d=hypot(pin.x-p.x,pin.y-p.y,pin.z-p.z)
       pin.open=pin.shown&&pin.named
       pin.shown=false
       if(pin.now?!pin.there||pin.d<5:only||!pin.usable()||pin.d<CLOSE)continue
       // The mark of a dare being driven is where to go.
       if(pin.d>REACH&&!(pin.now&&only))continue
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
     for(const spot of arrange(spots.map(pin=>({pin,x:pin.sx,y:pin.sy,d:pin.d,width:pin.width,open:pin.open})),width,height,blocked.concat(reserved),min(width,height)<500?2:Infinity))Object.assign(spot.pin,{shown:spot.shown,named:spot.named,lift:spot.lift})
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

// Reserve the closest drivers' labels before placing event pins.
export function placeDriver(x,y,w,width,occupied){
 if(x<0||x>width||w>width-8)return null
 const l=max(4,min(width-w-4,x-w/2))
 for(let lift=0;lift<=128;lift+=32){
   const b=y-lift,box={l,r:l+w,t:b-26,b}
   if(box.t<4)break
   if(!occupied.some(other=>overlaps(box,other,3))){
     occupied.push(box)
     return box
   }
 }
 return null
}

export function createDrivers(point){
 const layer=document.getElementById('driverPlates'),tags=new Map()
 let clock=Infinity,hud=[]
 // talk: what the players say, in free roam. Sets `seen` on who shows on the screen.
 return (others,names,racing,p,cam,width,height,dt,allowed,talk)=>{
   layer.hidden=!allowed||!others.size
   for(const [id,tag] of tags)if(!others.has(id)){tag.root.remove();tags.delete(id)}
   if(layer.hidden){clock=Infinity;return []}
   cam.updateMatrixWorld()
   const list=[]
   for(const [id,rig] of others){
     rig.seen=false
     const driver=racing?.driver(id)
     const name=racing?.hides?.(id)?'':names[id]||driver?.name
     let tag=tags.get(id)
     if(!tag){
       const root=document.createElement('div'),label=document.createElement('b'),detail=document.createElement('span')
       root.className='driverTag'
       const speech=document.createElement('q')
       speech.hidden=true
       root.append(label,detail,speech);layer.append(root)
       if(talk)root.style.setProperty('--accent',tintOf(id))
       tags.set(id,tag={root,label,detail,speech})
     }
     const said=talk?.bubbles.get(id)
     tag.root.classList.toggle('honks',said?.text==='')
     tag.speech.hidden=!said?.text
     if(said?.text&&tag.speech.textContent!==said.text)tag.speech.textContent=said.text
     tag.rig=rig
     // A team's color, and room for what it carries over its roof.
     const team=racing?.team?.(id)??'';if(team!==(tag.team??'')){tag.team=team;tag.root.style.setProperty('--accent',team||tintOf(id))}
     const pos=rig.p.position
     point.copy(pos);point.y+=(rig.fly?1.45:1.12)+(racing?.lift?.(id)??0)
     point.applyMatrix4(cam.matrixWorldInverse)
     if(tag.bot!==!!driver?.bot){
       tag.bot=!!driver?.bot
       tag.root.classList.toggle('cpu',tag.bot)
     }
     if(!name||point.z>-.5){tag.root.style.visibility='hidden';continue}
     point.applyMatrix4(cam.projectionMatrix)
     tag.x=(1+point.x)*width/2
     tag.y=(1-point.y)*height/2-9
     tag.d=p.distanceTo(pos)
     if(tag.d>25)tag.y=max(68,tag.y)
     if(!tag.width)clock=Infinity
     if(tag.label.textContent!==name){
       tag.label.textContent=name;clock=Infinity
     }
     list.push(tag)
   }
   if((clock+=dt)>.25){
     clock=0
     hud=[...document.querySelectorAll(HUD+',#race,#raceOrder,#raceCall')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')
       .map(el=>{const {left:l,right:r,top:t,bottom:b}=el.getBoundingClientRect();return {l,r,t,b}})
     for(const tag of list){
       tag.detail.textContent=tag.bot?'CPU':racing&&!racing.plain?'':distanceText(tag.d)
     }
     for(const tag of list)tag.width=tag.root.offsetWidth
   }
   const occupied=hud.slice()
   for(const tag of list.sort((a,b)=>a.bot-b.bot||a.d-b.d)){
     const {root,x,y}=tag
     const box=y<=height?placeDriver(x,y,tag.width,width,occupied):null
     root.style.visibility=box?'visible':'hidden'
     if(!box)continue
     tag.rig.seen=true
     root.style.transform='translate('+Math.round(box.l)+'px,'+Math.round(box.t)+'px)'
     root.style.setProperty('--tip',max(5,min(tag.width-5,x-box.l))+'px')
     root.style.setProperty('--stem',y-box.b+7+'px')
   }
   return occupied.slice(hud.length)
 }
}
