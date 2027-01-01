// What the free-roam garage offers: up to five reels of cards. One card sets
// every slot of its group in tuning.js, so a build is still one list of slots and
// saves, ghosts and network packets are as before. No renderer or DOM imports.
import {slots,clean,palette,earned,EARNED,tune,stats,KIT} from './tuning.js'
import {colors,partsFor,kindOf} from './raceparts.js'
const groups={
 color:['paint','finish'],
 wheels:['wheel','tire','size','rim'],
 body:['front','rear','rails','lights','trim','glass','cargo','skid'],
 motor:['motor'],
 setup:['axle','gear','battery','esc','brake','servo','lift','spring','shock','ballast','response']
}
const at=Object.fromEntries(slots.map(([key],i)=>[key,i]))
const pickOf=(kind,build)=>groups[kind].map(key=>build[at[key]])
// The race wheels, each with what its tires do outside a race.
const treads=[{},{tire:1},{tire:2}]
function wheels(base){
 return partsFor(base)[0].map(([name,trade],i)=>{
  if(!i)return {name:'Factory',note:'Good everywhere',set:{}}
  if(name==='Sand paddles')return {name,note:'Taller, clears more',set:{rim:KIT+i-1,size:1}}
  return {name,note:trade>0?'More grip':'Rolls faster, slides more',set:{rim:KIT+i-1,...treads[trade>0?1:2]}}
 })
}
// [name, note, front, rear], as numbers in the race lists of the same kind.
const kits={
 truck:[['Trail','Bull bar and flags',1,3],['Rescue','Winch and tow pull harder',2,2],['Desert','Rally lamps and a wing',5,1],['Basher','Foam bumper and wheelie bar',3,5],['Showoff','Open motor and twin decks',4,4]],
 car:[['Track','Splitter and tall wing',1,1],['Rally','Lamps and a ducktail',2,3],['Basher','Foam bumper and buggy wing',3,2],['Drag','Open motor and wheelie bar',4,5],['Street','Nudge bar and twin decks',5,4]],
 bike:[['Trail','Hand guards and tool roll',1,2],['Motocross','Number boards',2,1],['Rally','Lamp tower and flag',3,4],['Street','Fly screen and winglets',4,3],['Stunt','Crash bars and wheelie bar',5,5]]
}
const body=base=>[{name:'Factory',note:'As it came',set:{},look:[0,0]},
 ...kits[kindOf(base)].map(([name,note,front,rear])=>({name,note,set:{front:KIT+front-1,rear:KIT+rear-1},look:[rear,front]}))]
const setups={
 truck:[['Climber','Crawls up anything, slowly','pull',{gear:1,lift:1,spring:1,shock:1,servo:1}],['Low','Steady at speed','low',{lift:2,spring:2}],['Jumper','Tall, with soft landings','travel',{battery:2,lift:1,shock:1}]],
 car:[['Low','Steady at speed','low',{lift:2}],['Sharp','Throttle answers at once','pull',{esc:2}],['Dirt','Tall and soft for bumps','travel',{lift:1,spring:1,shock:1}]],
 bike:[['Low','Steady at speed','low',{lift:2}],['Jumper','Tall, with soft landings','travel',{lift:1,shock:1}]]
}
// How far each is over the top is in tuning.js.
const motors=[['Factory','The one it came with'],['Torque','Pulls hard, slower'],['Brushless','Faster'],['Modified','Very fast, laps not saved'],['Insane','Hold on! Laps not saved']]
 .map(([name,note],i)=>({name,note,set:{motor:i},look:'motor'+i}))
const setup=base=>[{name:'All-round',note:'Good at everything',set:{},look:'stock'},...setups[kindOf(base)].map(([name,note,look,set])=>({name,note,look,set}))]
// Paints that finds in free roam open can be tried on before, but not driven.
const paints=finds=>[...colors.map((name,i)=>({name:i?name:'Factory',note:'Looks only',set:{paint:i},look:palette[i]})),
 ...earned.map(([name,look,takes],i)=>({name,note:finds<takes?'Opens at '+takes+' finds, you have '+finds:'Looks only',set:{paint:EARNED+i},look,locked:finds<takes}))]

// `old` holds builds from the earlier garage as [label, build]. What the cards
// cannot make is kept as a card of its own, so nothing a player saved is lost.
export function reelsFor(base,old=[],finds=Infinity){
 const reels=[['color','Color',paints(finds)],['wheels','Wheels',wheels(base)],['body','Body',body(base)],['motor','Motor',motors],['setup','Setup',setup(base)]]
  // A full livery covers the body of the Gravel Hare and the Quick Finch.
  .filter(([kind])=>kind!=='color'||!['whirligust','formula'].includes(base.body))
  .map(([kind,name,cards])=>({kind,name,cards:cards.map(card=>({...card,values:groups[kind].map(key=>card.set[key]??0)}))}))
 for(const [label,build] of old)for(const reel of reels){
  const values=pickOf(reel.kind,clean(build))
  if(cardOf(reel,values)<0)reel.cards.push({name:label+' '+reel.name.toLowerCase(),note:'From your old garage',values,old:true,look:reel.kind==='color'?palette[values[0]]:null})
 }
 return reels
}
const cardOf=(reel,values)=>reel.cards.findIndex(card=>card.values.every((v,i)=>v===values[i]))
// Which card of each reel a build has on.
export const partsOf=(reels,build)=>reels.map(reel=>Math.max(0,cardOf(reel,pickOf(reel.kind,clean(build)))))
export function buildOf(reels,parts){
 const build=clean([])
 reels.forEach((reel,r)=>groups[reel.kind].forEach((key,i)=>build[at[key]]=reel.cards[parts[r]].values[i]))
 return build
}
// Speed, power and grip against the factory vehicle: percent, and bars out of five.
export function figures(base,build){
 const read=model=>[stats(model)['Top speed · 4H'][0],model.drive.thrust,model.drive.grip]
 const stock=read(tune(base,[])),now=read(tune(base,build))
 return ['Top speed','Power','Grip'].map((name,i)=>{
  const change=Math.round((now[i]/stock[i]-1)*100),size=Math.abs(change)
  return {name,change,lit:3+Math.sign(change)*(size>=(i===2?14:15)?2:size>=3?1:0)}
 })
}
