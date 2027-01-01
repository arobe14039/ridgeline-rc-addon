// The Specials: a card with three small goals for free roam, and a new card once all three are done. No calendar, no hurry.
// Rules from ridgeline-unreal, Roam/RidgeSpecialRules.h and RidgeSpecials.cpp.
const {min,max,round,floor,hypot,abs}=Math
const about=['far','tow','rides','fly'],skill=['drift','air','fast'],things=['trial','candies','first','orders']
// [least, most, step]: harder for the first dozen cards, then it stays.
const sizes={far:[1000,3000,250],rides:[2,4,1],fly:[500,1500,250],tow:[30,100,10],drift:[50,200,10],air:[1,1.6,.1],fast:[20,25,1],orders:[1,4,1],candies:[10,20,1],trial:[1,1,1],first:[1,1,1]}
// Always the same goals for a number, and never one twice in a row.
export function card(n){
 const hard=min(1,n/12),one=kind=>{const [a,b,step]=sizes[kind];return {kind,most:round(round((a+(b-a)*hard)/step)*step*10)/10}}
 return [one(about[n%4]),one(skill[n%3]),one(things[(n+floor(n/4))%4])]
}
const adds=new Set(['far','fly','tow','drift','rides','trial','first'])
// Progress after `value` came in, and whether it is done with this.
export function take(goal,done,value){
 if(done>=goal.most||!(value>0))return [done,false]
 const now=adds.has(goal.kind)?done+value:max(done,value);return now>=goal.most-1e-4?[goal.most,true]:[now,false]
}
const HOW={far:'Any vehicle, anywhere',rides:'Swap them on the Vehicle page',fly:'In an airplane or the helicopter',tow:'With the tow line, a friend counts too',drift:'All your slides together',
 air:'One jump, on wheels',fast:'On wheels',trial:'Against the clock, offroad or in the air',orders:'In one game of Order Up!',candies:'In one game, alone or together',first:'Against friends or the computer'}
const RIDDEN=100
// `units`: {distance(m), speed(m/s)} as text. kept, keep, say as in roamlooks.js.
export function createSpecials(o){
 const {kept}=o;if(!kept.card||!Array.isArray(kept.card.done))kept.card={n:0,done:[0,0,0],rides:[],cards:0}
 const c=kept.card;let dirty=0,ride='',metres=0,up=0,last=null
 const title=({kind,most})=>({far:'Drive '+o.units.distance(most),rides:'Drive '+most+' different vehicles',fly:'Fly '+o.units.distance(most),tow:'Tow something for '+o.units.distance(most),drift:'Drift for '+o.units.distance(most),
   air:'Stay in the air for '+most.toFixed(1)+' s',fast:'Reach '+o.units.speed(most),trial:'Finish a trial',orders:'Fill '+most+(most===1?' order':' orders'),candies:'Score '+most+' in Spill!',first:'Win a small game'})[kind]
 const fresh=()=>{c.n++;c.done=[0,0,0];c.rides=[]}
 function add(kind,value){
   const goals=card(c.n),i=goals.findIndex(g=>g.kind===kind);if(i<0)return
   const [now,done]=take(goals[i],c.done[i],value);if(now===c.done[i])return
   c.done[i]=now;dirty||=1e-6;if(!done)return
   const ready=goals.filter((g,k)=>c.done[k]>=g.most-1e-4).length
   if(ready===3){c.cards++;fresh();o.say('All three Specials done, card '+c.cards+'! That counts as a find. A new card is in the menu','good',6)}
   else o.say('Special done: '+title(goals[i])+'. '+ready+' of 3','good',4)
   o.sound(ready===3?'win':'done',.7);dirty=0;o.keep()
 }
 return {add,
   // How many cards this player has filled.
   get cards(){return c.cards},
   get lines(){return card(c.n).map((g,i)=>{const d=c.done[i],m=['far','fly','tow','drift'].includes(g.kind)
     return {title:title(g),how:HOW[g.kind],done:d>=g.most-1e-4,value:d>=g.most-1e-4?'Done':!d?'Not yet':m?o.units.distance(d)+' so far':g.kind==='air'?'Best '+d.toFixed(1)+' s':g.kind==='fast'?'Best '+o.units.speed(d):floor(d)+' of '+g.most}})},
   another(){fresh();o.keep()},
   // A small game is over: `own` points, whether nobody else had as many, and whether it was played alone.
   over(kind,own,first,alone){if(kind==='order')add('orders',own);else if(first&&!alone)add('first',1);if(kind==='spill')add('candies',own)},
   // s: {id, p, v, up: its up axis' y, slip, air: seconds in the air, flies, tows, on: driving in free roam}
   update(dt,s){
     if(dirty&&(dirty+=dt)>20){dirty=0;o.keep()}
     const moved=last?hypot(s.p.x-last[0],s.p.y-last[1],s.p.z-last[2]):0,speed=hypot(s.v.x,s.v.z);last=[s.p.x,s.p.y,s.p.z]
     // Being put somewhere else is neither a way nor a jump.
     if(!s.on||moved>5||moved>(hypot(speed,s.v.y)+3)*dt*3+.5){up=0;return}
     const way=speed>1?speed*min(dt,.1):0
     if(ride!==s.id){ride=s.id;metres=0;up=0}
     metres+=way;if(metres>=RIDDEN&&!c.rides.includes(s.id)){c.rides.push(s.id);add('rides',1)}
     add(s.flies?'fly':'far',s.flies&&!s.air?0:way);if(s.flies)return
     if(!s.air&&s.up>.7){if(abs(s.slip)>.22&&speed>4)add('drift',way);add('fast',speed);if(up)add('air',up)}
     if(s.tows)add('tow',way)
     up=s.air||0
   }}
}
