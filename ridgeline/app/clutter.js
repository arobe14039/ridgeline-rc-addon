import {circuit,glide} from './airshow.js'
// Loose groceries and toys on the Kitchen counter, the wooden railway and the
// paths of everything that flies. Data and path maths only: larder.js draws
// the scans, life.js the rest. Real sizes, one unit is 3.5 cm.
const {sin,cos,PI,hypot,atan2}=Math

// ---- Loose objects ----------------------------------------------------------------
// id: [sound, mass, shapes]. Shapes as in props.js, origin on the counter.
const box=(w,h,d,y=h/2,x=0,z=0)=>['box',[w/2,h/2,d/2],[x,y,z]]
const tin=(r,h,y=h/2,x=0,z=0)=>['cylinder',[h/2,r],[x,y,z]]
const ball=(r,y=r,x=0,z=0)=>['sphere',[r],[x,y,z]]
export const things={
 cupcakes:['carton',.2,[box(8.5,4.9,1.55)]],donutsticks:['carton',.14,[box(8.9,3.15,1.05)]],raisins:['carton',.07,[box(4.6,2.33,.6)]],
 cocoa:['carton',.2,[box(4.28,2.8,2.85)]],tea:['carton',.24,[box(4.26,4.2,2.85)]],sugar:['carton',.3,[box(1.4,5,2.66)]],gelatin:['carton',.08,[box(2.5,.84,2.85)]],
 cola:['carton',.9,[box(11.5,3.95,3.6)]],soda:['carton',.9,[box(11.5,3.65,3.9)]],crayons:['carton',.1,[box(2.05,2.9,.8)]],
 cocoamix:['plastic',.24,[box(1.7,4.05,2.95)]],instant:['jar',.26,[box(2.4,5.25,1.95)]],sprinkles:['plastic',.1,[tin(.64,3.82)]],
 sauce:['jar',.24,[tin(.88,3.6),tin(.45,2,4.6)]],mustard:['plastic',.2,[box(2.5,3.7,1.6),tin(.55,1.7,4.55)]],
 meat:['tin',.24,[box(2.8,2.36,1.65)]],tuna:['tin',.12,[tin(1.21,.95)]],
 cup:['mug',.22,[tin(1.75,2.66,1.33,-.55),box(.9,1.6,.4,1.4,1.75)]],butterdish:['mug',.3,[box(3.2,.3,3.2),box(2.3,1.6,2.3,1.1)]],ramekin:['mug',.18,[tin(1.27,1.24)]],
 plate:['mug',.34,[tin(2.6,.3),tin(3.8,.3,.4)]],blueplate:['mug',.26,[tin(2.1,.3),tin(3.05,.3,.35)]],tealbowl:['mug',.24,[tin(1.3,.7),tin(2.1,1.6,1.55)]],
 carrotcake:['soft',.5,[tin(3.1,2.6)]],
 dipper:['wood',.03,[tin(.28,3.12)]],spatula:['plastic',.08,[box(6.8,.4,.9)]],squeezer:['tin',.2,[box(9.4,.9,1.4)]],
 redcloth:['cloth',.2,[box(4.7,.68,6.5)]],bluecloth:['cloth',.2,[box(4.7,.72,6.5)]],greencloth:['cloth',.2,[box(4.7,.9,6.4)]],sponge:['cloth',.03,[box(1.9,.5,3.5)]],
 bee:['toy',.24,[box(3,2.4,2.4,1.6,-.7),tin(.8,.5,.8,-1)]],bus:['block',.12,[box(1,.9,2.76,.68),box(1.02,.24,2.1,.14)]],
 taxi:['block',.07,[box(.8,.34,1.74,.27),box(.78,.12,1.36,.08),box(.62,.24,.8,.55)]],police:['block',.07,[box(.8,.34,1.74,.27),box(.78,.12,1.36,.08),box(.62,.24,.8,.55)]],
 cargreen:['block',.06,[box(.7,.3,1.46,.28),box(.68,.14,1.2,.09),box(.58,.24,.56,.5,0,.11)]],carred:['block',.06,[box(.7,.3,1.48,.23),box(.68,.14,1.2,.09),box(.56,.2,.7,.44,0,-.09)]],caryellow:['block',.06,[box(.62,.26,1.38,.24),box(.62,.12,1.1,.08),box(.52,.26,.94,.5,0,-.14)]],
 bunny:['block',.14,[box(2.4,1,2.3),ball(.85,1.9)]],chicken:['block',.14,[box(2.4,1,2.3),ball(.85,1.8)]],
 mouseteal:['toy',.05,[box(1.2,.9,1.5)]],mousepink:['toy',.05,[box(1.9,.9,1,.45,.5)]],mouseyellow:['toy',.05,[box(1.3,.9,1.3)]],
 dog:['toy',.05,[box(.9,.5,1.2),box(.7,.9,.7,.95)]],clock:['tin',.3,[['cylinder',[.62,1.45],[0,1.9,0],1,'z'],box(2,.3,1.2)]],
 pencilcase:['cloth',.2,[box(6,2.3,2.1)]],gaffer:['plastic',.24,[tin(2.18,1.44)]],greentape:['plastic',.12,[tin(1.57,.75)]],
 trex:['toy',.3,[box(2.6,1.3,1.2,2.1,-.2),box(1.1,1.2,.36,.6,-.5,.8),box(1.1,1.2,.36,.6,.25,-.8),box(2.8,.4,.4,2.25,2.5),box(1.9,.8,.8,3,-3)]],triceratops:['toy',.3,[box(2.2,.95,1.1,1.25,0),...[-.4,-.65,.55,.78].map((x,i)=>tin(.23,1,.5,x,i%2?-.42:.42)),box(.5,1.5,1.6,1.65,-1),box(1.1,.7,.6,1.15,-1.6)]],horse:['toy',.24,[box(3,2.1,1.1),box(3.6,1.4,1,2.7)]],
 soup:['tin',.22,[tin(.95,2.9)]],cube:['plastic',.08,[box(1.64,1.62,1.64)]],
 kiwi:['soft',.08,[ball(.97,.97,0,.3),ball(.97,.97,0,-.3)]],pomegranate:['soft',.26,[ball(1.58,1.58)]],avocado:['soft',.16,[ball(1.33,1.34,0,-.7),ball(.86,1.34,0,1.15)]]
}
// Longer fruit lie on their side: half their thickness.
export const lying={kiwi:.98,avocado:1.34}
const D=1.6   // letter blocks, 5.6 cm
for(let k=0;k<6;k++)things['block'+k]=['block',.1,[box(D-.03,D-.02,D-.03)]]
export const blockScale=D/.88
// [id, x, z, turn, height above the counter, how far it is tipped over]
const letters=(x,z,turn,rows)=>rows.flatMap((row,y)=>row.map(([u,k],i)=>['block'+k,x+cos(turn)*u*D,z-sin(turn)*u*D,turn+.09*sin(i*5+y*3+x),y*D]))
const picnic=[
 ['plate',49.4,-27,.3,.04],['carrotcake',49.4,-27,1,.4],['cup',46,-20.4,2.2,.05],['cup',53,-33.4,-.4,.11],['ramekin',53.2,-19.4,0,.33],['greencloth',46.6,-35.2,.35,.42],
 ['blueplate',49.2,-14,0,0.42],['kiwi',47.7,-14.3,0.6,0.82],['kiwi',49.4,-12.2,2.2,0.57],['pomegranate',50.2,-14.9,0,0.66],['sauce',52.8,-9.4,.6,.1],['donutsticks',51.6,-39.8,.2,.3]
]
export const clutter=[
 // Behind Pantry Pass, along the back of the old counter.
 ['soda',29,-49.4,.12],['cola',42,-49.2,-.1],['soup',-2,-49.5,.4],['soup',-.2,-51.2,2.1],['tuna',-3.6,-52,1],['tuna',-3.6,-52,2.2,.96],
 ['cocoamix',10,-49,.5],['meat',10.4,-52,.2],['mustard',-14,-51.6,2.7],['sugar',-24.4,-51,.8],
 // Between the pantry shelves and the paper hills.
 ['instant',-9.6,-21.2,.5],['sprinkles',-6.4,-22.4,.2],['pencilcase',23.4,-14.6,1.3],['cup',10.4,-22.6,2.4],['dipper',12.8,-21.6,1.2,0,1],
 ['mouseteal',22.6,-9.6,.8],['mousepink',21.6,-5.6,2.3],['mouseyellow',24.6,-6.6,4],['tea',-20.6,-13,1.35],
 // Around the starting tape, Soda Slalom and Citrus Grove.
 ['bunny',22,5,2.5],['chicken',25.4,8,3.3],['kiwi',27.4,2.8,.5],['kiwi',34.6,9.2,2],['pomegranate',35.4,1,1.1],['avocado',43,10,.4],['pomegranate',54.6,5.6,3],['kiwi',49.4,-3.6,4],['raisins',56.6,-2.4,1.4],
 ['mustard',-57.8,30,1],
 // Pit paddock: dinosaurs at one end, a tool corner at the other.
 ['trex',-31.4,29.6,.35],['triceratops',-29.8,34.6,3.4],['gaffer',-24.6,31.6,0],['greentape',-24.6,31.6,1,1.46],
 ['clock',30.2,29.4,-.9],['squeezer',29.4,33.4,.5],
 // Infield of the Caramel Hook.
 ...letters(-5,55.8,.18,[[[-1.5,0],[-.5,1],[.5,2],[1.5,3]],[[-1,4],[0,5],[1,0]],[[-.5,2],[.5,1]]]),
 ['crayons',-13.6,54.4,.4],['dog',.2,55.6,2.6],['bee',4.6,54,2.6],['horse',16.6,54.4,.4],['block3',20.4,53.4,.6],['block5',21,55.6,1.7],
 // Infield of the Waffle Run.
 ['cupcakes',23,97.3,.06],['ramekin',-24.8,73.2,0],['gelatin',-25.6,75.8,.7],['carred',4.2,72.8,.9],['cargreen',6.6,75.4,2.4],['caryellow',3,75.8,4],['cup',-35.6,72.6,3.4],
 // East corner, round the railway.
 ['bus',54.2,46,.1],['taxi',53.2,51.4,.2],['police',55,55.6,3.2],...letters(54,41.4,.3,[[[-.5,1],[.5,4]],[[0,3]]]),
 ['greencloth',44.6,60.6,1.4],['butterdish',37.6,58.8,.3],['meat',31.6,57.4,1],['mousepink',44.6,46.6,.7],
 // Along the front and side edges.
 ['bluecloth',-21,94.6,1.45],['sauce',-25.2,96.2,.3],['soup',10.2,95.4,1],['soup',11.8,96.2,2],['tuna',10.6,93.6,0],['cocoa',27.4,95.2,.2],['gelatin',31,95.6,.4],['redcloth',39.2,94.6,1.3],['pomegranate',45,94.2,0],['avocado',34.4,95,2],
 ['bunny',-37.4,95.6,.6],['triceratops',-44.5,95,.5],['kiwi',-58,58,1],['sponge',-58,47,.1],['cocoamix',-58,36.4,1.5],['dipper',-57.53,26.93,.4,0,1],
 // Tea on the checked tablecloth. It lies in folds, so everything there is
 // lifted onto the highest one under it.
 ...picnic,
 // The baker's end, along the flour, and the strips beside the sun bowl and the runway.
 ['sugar',-57.6,-28.4,.1],['tealbowl',-57.4,-21.6,0],['butterdish',-57.4,-14.6,.2],['sprinkles',-57.8,-10.4,2],
 ['cocoa',57,15.4,1.5],['cube',56.4,19.6,.5],['gelatin',57.4,22.2,1.2],['trex',47.4,79.6,1.4],['bunny',49.4,74.4,-1],['crayons',49.8,84.6,.7]
]
// Loose things for props.js. The ones on their side start on their round part.
export const loose=clutter.map(([id,x,z,turn,lift=0,tipped])=>{
 const [kind,mass,shapes]=things[id],wide=Math.max(...shapes.map(([type,size,at])=>hypot(at[0],at[2])+(type==='box'?hypot(size[0],size[2]):type==='sphere'?size[0]:size[1])))
 return {kind,id,larder:true,x,z,turn,lift:tipped?.29:lift,pitch:tipped?PI/2:0,mass,core:id==='kiwi'?.25:mass>.15&&wide<2.6?.5:0,friction:kind==='cloth'?.95:.55,wide,shapes}
})

// Eggs beside the flour: [x, z, turn, shade]. Built in kitchen.js, since an egg
// is an easy shape to get right. They lie down, and roll in a curve like real ones.
export const eggs=[[-57.4,-44.6,.4,0],[-56.6,-42.4,2,1],[-58.1,-41.8,3.6,2],[-57.2,-38.9,5,1],[-57.7,-34.6,1.2,0]].map(([x,z,turn,tint])=>({kind:'egg',x,z,turn,tint,lift:.62,pitch:PI/2,mass:.06,core:0,friction:.4,
 shapes:[['sphere',[.62],[0,0,0]],['sphere',[.5],[0,.32,0]]]}))

// ---- What moves by itself -----------------------------------------------------------
// Everyone in a room sees the same, because every path only depends on the clock.
// `rails`: an oval of wooden track. `flights`: from airshow.js. `rounds`: the
// tops of things that butterflies visit, near each other, as [x, y, z]. A 1
// after that marks what can roll or slide away, so life.js finds out where it
// is. The rest must be exact, or feet hang in the air. `hives`: what bees circle.
// `steam`: [x, y, z] of hot things. `ants`: the way from the edge of the
// counter to the crumbs, as [x, z]; it climbs up the edge at the first point.
export const airClock=()=>Date.now()/1000%43200
// id, distance behind the front, length. Turned so that they run along +z.
export const carriages=[['engine',0,3.36,-PI/2],['tender',2.62,1.77,-PI/2],['wagonred',4.72,2.1,PI],['wagonblue',7,2.2,PI]]
const ease=x=>x*x*(3-2*x),REST=.45
export function insects({rounds,hives}){
 return {
   butterflies:[0,1,2,3,4,5,6],
   butterflyAt(time,i){
     const stops=rounds[i%rounds.length],span=13+i%4%3,clock=time/span+i*.37,n=Math.floor(clock),f=clock-n
     const pick=k=>stops[(((i>>2)+k)%stops.length+stops.length)%stops.length],a=pick(n),b=pick(n+1)
     // Sits for the first part, then flutters over.
     const go=Math.max(0,(f-REST)/(1-REST)),e=ease(go),up=sin(PI*go),far=hypot(b[0]-a[0],b[2]-a[2])
     const away=Math.min(1,go*6,(1-go)*6)
     // It arrives facing one way and shuffles round before it leaves for the next.
     const was=pick(n-1),to=atan2(b[0]-a[0],b[2]-a[2]),from=atan2(a[0]-was[0],a[2]-was[2]),shuffle=ease(Math.min(1,Math.max(0,(f/REST-.45)/.35)))
     const heading=to-(1-shuffle)*atan2(sin(to-from),cos(to-from))
     return {x:a[0]+(b[0]-a[0])*e+away*(1.3*sin(time*1.7+i)+.5*sin(time*4.1+i*2)),y:a[1]+(b[1]-a[1])*e+up*(1.6+far*.07)+away*.5*sin(time*5.3+i),
       z:a[2]+(b[2]-a[2])*e+away*(1.3*cos(time*1.3+i*3)+.5*cos(time*3.7+i)),rest:go===0,
       // Where it sits or is about to, and how near that is: 1 while it sits.
       stop:go<.5?a:b,land:ease(Math.max(0,1-Math.min(go,1-go)*9)),turn:heading+away*.7*sin(time*1.9+i*2)}
   },
   bees:hives.map((_,i)=>i),
   beeAt(time,i){
     const [x,y,z]=hives[i],a=time*(1.5+.17*i)+i*2,r=1.9+.7*sin(time*.7+i*3)
     return {x:x+r*cos(a)+.25*sin(time*9+i),y:y+.5*sin(time*2.3+i*2)+.12*sin(time*11+i),z:z+r*sin(a)+.25*cos(time*8+i),turn:-a}
   }
 }
}
export function wildlife({rails,flights,rounds,hives,steam,ants=null}){
 const run=rails.z1-rails.z0,arc=PI*rails.r,railLength=2*(run+arc)
 // `s` is the distance along the track.
 function railAt(s){
   s=(s%railLength+railLength)%railLength
   const {x,r,z0,z1}=rails
   if(s<run)return {x:x+r,z:z0+s,turn:0}
   s-=run
   if(s<arc){const a=s/r;return {x:x+r*cos(a),z:z1+r*sin(a),turn:-a}}
   s-=arc
   if(s<run)return {x:x-r,z:z1-s,turn:PI}
   const a=PI+(s-run)/r
   return {x:x+r*cos(a),z:z0+r*sin(a),turn:-a}
 }
 const carriageAt=(time,i)=>railAt(time*2.1-carriages[i][1]*1.1)
 return {rails,flights,steam,ants,railLength,railAt,carriageAt,
   // Two posts for each carriage, so its long sides stop a truck too.
   trainPosts:()=>carriages.flatMap(()=>[-1,1].map(()=>({x:0,z:0,r:.55,y0:0,y1:1.5}))),
   moveTrain(posts,time){
     for(let i=0;i<posts.length;i++){
       const c=i>>1,{x,z,turn}=carriageAt(time,c),u=(i%2?1:-1)*(carriages[c][2]*.55-.5)
       posts[i].x=x+sin(turn)*u;posts[i].z=z+cos(turn)*u
     }
   },
   ...insects({rounds,hives})
 }
}
// The toaster, drawn by toaster.js.
export const ROUND=24,DOWN=6,UP=17   // seconds: a round, when the lever goes down, when it pops
export const easing=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
// 0 up, 1 down.
export function leverAt(time){const t=time%ROUND;return t<UP?easing((t-DOWN)/.7):Math.max(0,1-(t-UP)/.09)}
// Height of the bread over where it rests, and how far it has turned over.
export function breadAt(time,i=0){
 const t=time%ROUND-UP-i*.05
 if(t<0)return {y:-1.75*leverAt(time-i*.05),tilt:0}
 // Off the springs, up in the air and back, then a small bounce.
 const air=.95,f=t/air
 if(f<1)return {y:1.75*(f-1)+12*f*(1-f),tilt:.5*sin(f*PI)*(i?-1:1)}
 return {y:.4*Math.exp(-(t-air)*4)*Math.abs(sin((t-air)*9)),tilt:0}
}
// None of the flyers stop a vehicle.
export const workshopLife=wildlife({
 rails:{x:54.1,r:3.5,z0:38,z1:61},
 flights:{
  // A figure of eight over the whole counter, low where it crosses the middle.
  redplane:circuit({speed:15,laps:1252,rolls:[.02],points:[[0,11.5,2],[32,13,-22],[46,17,-54],[22,23,-88],[-22,22,-88],[-46,15,-54],[-32,12,-22],[0,11.5,2],[32,13,30],[48,17,56],[24,23,90],[-24,22,90],[-48,15,56],[-32,12,30]]}),
  woodplane:circuit({speed:10.5,laps:1878,late:20.1,seed:1,points:[[-40,13,-30],[-28,15,-58],[-2,17,-64],[14,17,-46],[28,16,-28],[44,14,-10],[34,12,14],[8,12,16],[-6,13,-2],[-24,14,8],[-44,14,-4]]}),
  // Someone in the room keeps folding them.
  dart:glide({gap:43200/1878,late:11.3,throws:[
    {from:[-74,20,43],heading:1,speed:12,bends:[[1,-.06],[5,.1],[9,-.04]],drop:15},
    {from:[72,19,-24],heading:-1.3,speed:12.5,bends:[[1.5,-.1],[6,.08]],drop:15},
    {from:[-66,20.7,16],heading:.8,speed:12,bends:[[1,-.06],[5,.1],[9,-.04]],drop:17}
  ]})
 },
 // Fruit, cakes, books and doughnuts.
 rounds:[[[26,3.4,-1,1],[31,3.42,6,1],[36,3.39,-3,1],[40,3.31,4,1],[44,3.41,-1,1],[52,3.4,1,1]],[[-30,1.71,74.8],[-34,7.76,84],[-18,1.6,74],[-29,1.83,94]],
 [[10,2.1,-9,1],[4,6.6,-37],[13,1.4,-8.2,1],[10,6.6,-37.4]],[[11,7.75,64],[46,1.6,69],[12,1.25,75.5]]],
 hives:[[-30,3,74],[-30,3,74],[33,3.6,52],[33,3.6,52],[-42,3,51],[40,4.2,4],[31,4.2,6],[-2,3.6,74],[-2,3.6,74],[150.5,8,42.6],[150.5,8,42.6]],
 steam:[[18,4,-15],[41,3.2,-105.4],[23.4,8.1,-91.6],[57.8,6.2,-103.4],[122.5,1.7,3],[130.5,1.7,10],[92.5,4.4,12.5],[97.6,5.6,-75.6]],
 ants:[[60,-8.6],[58.4,-9.6],[57.2,-12.6],[56.6,-16],[57.4,-19.4],[56.2,-22.4],[54.8,-24.4],[54.2,-26]]
})

// The way round a room for the toy train on its shelf (shelftrain.js): a rectangle
// with round corners. at(s): place and heading.
export function loop(x0,x1,z0,z1,r){
 const a=x1-x0-2*r,b=z1-z0-2*r,arc=PI*r/2,legs=[[x0+r,z0,0,a],[x1,z0+r,-PI/2,b],[x1-r,z1,-PI,a],[x0,z1-r,-PI*1.5,b]],length=2*(a+b)+4*arc
 return {length,legs,at(s){
   s=((s%length)+length)%length
   for(const [x,z,turn,long] of legs){
     const dx=cos(turn),dz=-sin(turn)
     if(s<long)return {x:x+dx*s,z:z+dz*s,turn}
     s-=long
     if(s<arc){const t=s/r;return {x:x+dx*(long+r*sin(t))-dz*r*(1-cos(t)),z:z+dz*(long+r*sin(t))+dx*r*(1-cos(t)),turn:turn-t}}
     s-=arc
   }
 }}
}
