// The free-roam garage. It is the race build screen with its own reels: what is on
// them is in garagebuilds.js, the stage and the controls are in builder.js.
import {clean,tune} from './tuning.js'
import {reelsFor,partsOf,buildOf,figures} from './garagebuilds.js'
import {fitKit} from './racekit.js'
import {fitVehicle} from './vehicle.js'

const SLOTS=3
export function createGarage(builder,names,apply,prefix='',finds=()=>Infinity,tell=()=>{}){
 let openNow=false
 function read(key){
  try{const build=JSON.parse(localStorage.getItem(prefix+key));if(Array.isArray(build))return clean(build)}catch{}
  return null
 }
 // Builds from the garage before 1.86.0: the three slots, and the one in use.
 function old(id,current){
  const mine='garage:old:'+id,list=[]
  if(!read(mine)&&reelsFor(current.base,[['',current.settings]]).some(r=>r.cards.some(c=>c.old)))
   try{localStorage.setItem(prefix+mine,JSON.stringify(current.settings))}catch{}
  const last=read(mine)
  if(last)list.push(['My old',last])
  for(let i=0;i<SLOTS;i++){const build=read('garage:v1:'+id+':'+i);if(build)list.push(['Saved '+(i+1),build])}
  // Even without storage, the build in use is always on the reels.
  list.push(['My old',current.settings])
  return list
 }
 function open(model){
  if(openNow)return
  openNow=true;document.body.classList.add('editing')
  const {base}=model,reels=reelsFor(base,old(base.id,model),finds()),worn=partsOf(reels,model.settings),build=parts=>buildOf(reels,parts)
  const close=()=>{openNow=false;document.body.classList.remove('editing')}
  builder.open({model,parts:worn.slice(),title:names[base.id]??base.id,
   plan:{heading:'Garage',stamp:"Let's drive",back:'Cancel',other:'Reset',go:'Drive',start:0,zoom:1.08,reels,
    tune:parts=>tune(base,build(parts)),
    fit(rig,tuned){fitVehicle(rig,tuned);fitKit(rig)},
    figures:parts=>figures(base,build(parts)),
    remix:()=>reels.map(()=>0)},
   back:close,
   done(parts){
    const kept=parts.map((part,r)=>reels[r].cards[part].locked&&part!==worn[r]?worn[r]:part),shut=parts.findIndex((part,r)=>part!==kept[r])
    close();apply(build(kept));if(shut>=0){const {name,note}=reels[shut].cards[parts[shut]];tell(name+': '+note[0].toLowerCase()+note.slice(1))}}})
 }
 return {get openNow(){return openNow},open,render:builder.render,key:builder.key,look:builder.look}
}
