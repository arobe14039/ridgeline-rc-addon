// The race build: which parts each kind of vehicle can fit and what they trade.
// No renderer or DOM imports, because the room server checks builds too.
// A build is one number per reel: [color, wheels, rear, front].
export const reels=['Color','Wheels','Rear','Front']
export const colors=['My paint','Glacier','Obsidian','Lagoon','Rally red','Saffron','Juniper','Cobalt','Copper']
export const FACTORY=[0,0,0,0]
// Every part moves one point from one figure to another, so no build is ahead.
// Reel by reel: [gains with 1, gains with -1] as indexes into speed, launch, grip.
const trades=[null,[2,0],[1,2],[0,1]]
// [name, trade]. Each list has the same length for every kind of vehicle.
const kits={
 car:[
  [['Factory',0],['Gold mesh slicks',1],['Dish mini pins',1],['Chrome five-star',-1],['Carbon aero discs',-1],['White rally blocks',1]],
  [['Factory',0],['Swan neck GT',-1],['Molded buggy wing',-1],['Ducktail',1],['Twin deck',-1],['Wheelie bar',1]],
  [['Factory',0],['Carbon splitter',1],['Rally lamps',1],['Foam bumper',-1],['Brushless motor',-1],['Nudge bar',1]]
 ],
 truck:[
  [['Factory',0],['Beadlock claws',1],['Dish step pins',1],['Chrome five-star',-1],['Steel road runners',-1],['Sand paddles',1]],
  [['Factory',0],['Molded truggy wing',-1],['Trail load',-1],['Whip flags',1],['Twin deck',-1],['Wheelie bar',1]],
  [['Factory',0],['Bull bar',1],['Winch bumper',-1],['Foam bumper',-1],['Brushless motor',-1],['Rally lamps',1]]
 ],
 bike:[
  [['Factory',0],['Supermoto slicks',1],['Trials pins',1],['Cast five-spoke',-1],['Carbon aero discs',-1],['Sand paddles',1]],
  [['Factory',0],['Race number plates',1],['Rack and tool roll',-1],['Tail winglets',-1],['Race flag',1],['Wheelie bar',1]],
  [['Factory',0],['Hand guards',-1],['Number board',1],['Rally lamps',-1],['Fly screen',1],['Crash bars',-1]]
 ]
}
export const kindOf=base=>base.bike?'bike':base.road?'car':'truck'
export const partsFor=base=>kits[kindOf(base)]
export const namesFor=base=>[colors,...partsFor(base).map(list=>list.map(([name])=>name))]
const sizes=[colors.length,...kits.car.map(list=>list.length)]
export const validSetup=parts=>Array.isArray(parts)&&parts.length===sizes.length&&parts.every((n,i)=>Number.isInteger(n)&&n>=0&&n<sizes[i])
// What one point is worth, in percent: one of top speed is worth as much on the
// road as this much pull off the line, or this much tighter a bend.
export const WORTH=[1,10,4]
// How much longer boosts last for each point of launch, in percent.
export const ZEST=8
// Points on top speed, launch and grip. They always add up to zero.
export function raceBias(parts,base={road:true}){
 const bias=[0,0,0]
 if(validSetup(parts))partsFor(base).forEach((list,i)=>{
   const by=list[parts[i+1]][1],[up,down]=trades[i+1]
   bias[up]+=by;bias[down]-=by
 })
 return bias
}
export const randomSetup=(random=Math.random)=>sizes.map(n=>Math.floor(random()*n))

// What each vehicle is good at in a race: points on top speed, launch and grip, that
// add up to zero like the parts, and a word for it. Weight speaks for itself in contact.
export const CHARACTER={
 'gymkhana-sti':['Corner carver',-1,0,1],'apex-27':['Top speed',2,-1,-1],'mg-midget-1972':['Light and nimble',-2,1,1],
 'kdx200-1987':['Quick off the line',0,1,-1],'skitter-8':['Quick off the line',0,1,-1],'clay-comet':['Drift king',0,-1,1],
 'cj5-1976':['Keen and light',-1,1,0],'scx30-k10':['Good at everything',0,0,0],
 'sportsman-570':['Quick and nimble',-2,1,1],'scx30-rubicon':['Sure-footed',0,-1,1],'tall-order':['Heavy and fast',1,-1,0],
 'cragjack':['Quick heavyweight',-1,1,0],'dust-baron':['Fast in the open',2,-1,-1],'red-bull-rb22':['Fast and planted',1,-1,0]
}
export const character=base=>CHARACTER[base.id]??['',0,0,0]
