// Things on the courses that are not part of the ground: posts that stop a
// vehicle, markers that bend, and loose objects that get knocked about.
// Data and contact maths only. debris.js moves and draws the loose ones.
import {plot,plotWalls} from './allotment.js'
import {bay,bayPosts} from './bay.js'
import {hall as testHall,gate,hallPosts,hallLoose,crashWalls,sideWalls,byNet} from './physicslab.js'
import {giants as workbench,cones as slalom,labPosts,deckPosts,net} from './lab.js'
import {placed,castleOver} from './standing.js'
import {runSpans,pianoPanel,lodgers,garage} from './playthings.js'
import {archPosts} from './landmarks.js'
import {hall,doorway,loose as gameToys,posts as gamePosts,crowd as onlookers} from './gamesroom.js'
import {noseOf,tailOf} from './tuning.js'
import {anchors} from './shared.js'
import {cupPath,jars,cookies,dominoes,sugar,SUGAR} from './tabletop.js'
import {mound,sheetNear,tourPath,tourGap,tableHeight,tablePosts,pizza,beside as tourSide} from './pizzeria.js'
import {runways,RUNWAY} from './rings.js'
import {byCourse,beside as offTrial} from './stages.js'
import {postShape} from './stagekit.js'
import {copperPath,copperPosts,copperSpans,copperFree} from './basin.js'
import {rallyPath,rallyPosts,rallySpans,rallyGap,beside as lateral} from './rally.js'
import {looseSolids} from './loosesolids.js'
import {yardDebris,yardPosts,yardStanding,fence as yardFence} from './yard.js'
import {looseFruit} from './offroad.js'
import {kitchenSolids} from './kitchensolids.js'
import {rampSolids} from './megarampsolids.js'
import {loose as larder,eggs} from './clutter.js'
import {kinds as lyingKinds,places as lyingPlaces} from './loosedata.js'
import {raceCourses} from './racecourses.js'
import {ways,bedTop,eaves,giants,engineSpans,drawnSolid,playReach,playMiddle,roomDepth,wallHeight,track,marks,jumps,loop,lane,rail,deck,pond,floorAt,deckAt,BLOCK,towers,parked,bricks,cones,crayons,marbles} from './playroom.js'
const {abs,min,max,hypot,sin,cos,PI,floor,atan2}=Math
const clamp=(x,l,h)=>max(l,min(h,x))

// ---- Loose objects ----------------------------------------------------------
// Shapes are [type, size, centre, density] in body space, with the origin on
// the ground unless `lift` says otherwise. The room server owns the heavier
// toys in shared.js and playroom.js; these are the light ones.
const cone=(x,z,s,kind)=>({kind,x,z,mass:.07*s,core:.2*s,friction:.7,shapes:[
 ['box',[.43*s,.06*s,.43*s],[0,.06*s,0],5],['cylinder',[.31*s,.25*s],[0,.43*s,0]],['cylinder',[.3*s,.12*s],[0,1.04*s,0]]]})
const placards=[
 [-17.5,-18.9,'PAPER PEAKS','TRAIL   01',.48],[6,-20,'THE LIBRARY','TRAIL   03',-.27],
 [-40,91,'WAFFLE RUN','03   /   JUMPS',2.2],[33,74,'COCOA','DRIFT   180',-PI/2],[-15,58,'CARAMEL','HAIRPIN',1.1],
 [-57,43,'WHISK','S   BEND',2.9],[8,58,'SUGAR RUSH','DOUBLE',1.2],[-32,-2,'FLOUR ALPS','04   /   CLIMB',.18],
 [-17,-33,'PANTRY PASS','05   /   HIGH ROAD',.15],[28,-3,'DISH STACK','06   /   STEPS',-.36],
 [9,13,'KITCHEN CUP','07   /   CIRCUIT',PI],[-49,13,'CHOPSTICKS','08   /   CRAWL',-.26],
 [-49.5,-55.9,'SPUD QUARRY','09   /   TRIAL',.3],[-21.8,-60.6,'THE SINK','10   /   DISHES',.35],
 [10.4,-109,'BURNER ROW','11   /   GRATES',1.2],[12,-57.4,'CHOPPING BLOCK','12   /   TRIAL',.5]
]
const placard=([x,z,heading,caption,turn])=>({kind:'placard',x,z,turn,heading,caption,mass:.16,core:0,friction:.6,shapes:[
 ['box',[1.58,.79,.05],[0,1.78,0]],...[-1,1].flatMap(s=>[['box',[.05,1.23,.05],[s*1.14,1.23,-.095]],['box',[.17,.04,.43],[s*1.14,.04,-.095],8]])]})
// Skewer flags stand in the counter, so they bend over and spring back.
const flag=(x,z,tint)=>({kind:'flag',flex:true,x,z,tint,h:2.16,r:.05})
const fruitSize={lime:1.02,lemon:.97,apple:1.22}
// Some corners run right past a can or a cake. No cone inside those.
const offCrockery=(x,z)=>[...jars.map(([u,v])=>[u,v,1.48]),...cookies.map(([u,v])=>[u,v,2.15])].every(([u,v,r])=>hypot(u-x,v-z)>r+.6)
const kitchen=[
 ...placards.map(placard),
 ...[[-14,-9],[-8,-13],[7,-7],[13,-15],[-45,-18],[-34,-31],[-46,-39],[-31,-13]].map(([x,z])=>flag(x,z,0)),
 ...cupPath.flatMap((p,i)=>{
   if(i%11)return []
   if(abs(p.bank)>1.85){
     const d=6.65*Math.sign(p.bank),x=p.x-p.dz*d,z=p.z+p.dx*d
     return offCrockery(x,z)?[cone(x,z,1,'cone')]:[]
   }
   return abs(p.bank)<.1&&i%2===0?[flag(p.x-p.dz*6.5,p.z+p.dx*6.5,i%4?0:1)]:[]
 }),
 // Last, so the other objects keep their numbers. `size` is the half height.
 ...looseFruit.map(([kind,x,z],i)=>({kind,scan:true,x,z,turn:i*1.7,size:fruitSize[kind],lift:fruitSize[kind],mass:.12,core:0,friction:.6,shapes:[['sphere',[fruitSize[kind]],[0,0,0]]]})),
 ...larder,...eggs,
 // They stand up again by themselves, `again` seconds after everybody has left.
 ...dominoes.map(([x,z,h,turn],i)=>({kind:'domino',x,z,turn,tint:i%5,h,w:h*.52,d:h*.17,again:20,mass:.03*h**3*.35,core:0,friction:.25,shapes:[['box',[h*.26,h/2,h*.085],[0,h/2,0]]]})),
 ...sugar.map(([x,z,lift,turn])=>({kind:'sugar',x,z,lift,turn,again:20,mass:.045,core:0,friction:.55,shapes:[['box',[SUGAR/2-.01,SUGAR/2-.005,SUGAR/2-.01],[0,SUGAR/2,0]]]})),
 ...dinnerThings()
]
// Along the Pizza Run: cones and flags as on the Cup, menu cards at the tight bends
// and what rolled off the plates. Last, as all numbers before them must stay.
function dinnerThings(){
 const list=[],free=(x,z,r)=>x>62&&x<158&&!sheetNear(x,z,r+1.2)&&z>-30&&z<97&&tourGap(x,z)>8.2+r&&tableHeight(x,z)<.01&&tablePosts.every(o=>o.y0>1||hypot(o.x-x,o.z-z)>o.r+r+.25)&&list.every(o=>hypot(o.x-x,o.z-z)>r+(o.kind==='placard'?1.8:.75))
 for(const [at,side,heading,caption] of [[60,-1,'ROLLING PINS','RHYTHM'],[205,-1,'LASAGNE','DOUBLE'],[272,-1,'GRATER','LIGHTS ON'],[436,-1,'PIZZA RUN','LAST BEND']]){
   const {x,z,turn}=tourSide(at,side*10);if(free(x,z,1.7))list.push(placard([x,z,heading,caption,turn]))
 }
 for(const p of tourPath)if(p.i%16===0){
   const d=8.5*Math.sign(p.bank||1),x=p.x-p.dz*d,z=p.z+p.dx*d
   if(abs(p.bank)>1.2){if(x>61&&x<159.2&&z<98.2&&free(clamp(x,63,157.9),clamp(z,-29,96.9),.3))list.push(cone(x,z,1,'cone'))}
   else if(p.i%48===0)for(const s of [-1,1]){const u=p.x-p.dz*s*8.4,w=p.z+p.dx*s*8.4;if(free(u,w,.2))list.push(flag(u,w,s>0?1:0))}
 }
 let seed=4711;const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const strew=(kind,n,size,make)=>{for(let k=0,m=0;m<n&&k<4000;k++){const x=62+rand()*96,z=-30+rand()*127;if(free(x,z,size)){list.push(make(x,z,m));m++}}}
 const round=(kind,r,mass)=>(x,z,i)=>({kind,x,z,lift:r,turn:i*1.9,pitch:i%3-1,tint:i%2,mass,core:0,friction:.5,shapes:[['sphere',[r],[0,0,0]]]})
 const rigatone=(x,z,i)=>({kind:'rigatoni',x,z,lift:.55,pitch:PI/2,turn:i*2.4,mass:.05,core:0,friction:.5,shapes:[['cylinder',[1.2,.55],[0,0,0]]]})
 strew('rigatoni',34,1.3,rigatone)
 strew('olive',26,.6,round('olive',.54,.04));strew('cherry',18,.8,round('cherry',.7,.05))
 // At the north end, between the trials.
 // The mega ramp comes in along z -36 and needs room to slow down.
 const north=(x,z,r)=>offTrial(1,x,z)>r+1.4&&!(x>66&&abs(z+36)<8+r)&&hypot(x-mound.x,z-mound.z)>mound.reach*mound.k+r&&!sheetNear(x,z,r+1.2)&&tablePosts.every(o=>o.y0>1||hypot(o.x-x,o.z-z)>o.r+r+.25)&&list.every(o=>hypot(o.x-x,o.z-z)>r+1)
 for(const [kind,n,size,make] of [['rigatoni',16,1.3,rigatone],['cherry',9,.8,round('cherry',.7,.05)],['olive',8,.6,round('olive',.54,.04)]])for(let k=0,m=0;m<n&&k<4000;k++){const x=63+rand()*94,z=-112+rand()*80;if(north(x,z,size)){list.push(make(x,z,m));m++}}
 // Out of the way of whoever comes off the mega ramp, as in the Unreal version.
 for(const [kind,x,z,X,Z] of [['rigatoni',123.44,-29.46,130.5,-26.9],['olive',116.69,-29.53,113.6,-28.4],['rigatoni',68.18,-96.25,76,-96],['rigatoni',68.52,-101.43,78.3,-97.2],['cherry',69.76,-98.98,80,-92],['cherry',64.41,-101.22,83,-93],['olive',68.73,-94.58,82,-98],['olive',64.35,-92.98,86,-90.5]]){const o=list.find(o=>o.kind===kind&&hypot(o.x-x,o.z-z)<.1);if(o)Object.assign(o,{x:X,z:Z})}
 return list
}
const playroom=[
 ...cones.map(([x,z])=>cone(x,z,1,'cone')),
 ...parked.map(([x,z,quarter,tint])=>({kind:'car',x,z,turn:quarter?PI/2:0,tint,mass:.4,core:.55,friction:.3,shapes:[
   ['box',[1.24,.2,.57],[0,.42,0],3],['box',[.62,.24,.47],[-.12,.76,0]],
   ...[-.78,.78].flatMap(u=>[-.5,.5].map(w=>['sphere',[.25],[u,.25,w]]))]})),
 ...bricks.map(([x,z,w,d,h,tint])=>({kind:'brick',x,z,w,d,h,tint,mass:.03*w*d*h+.015,core:0,friction:.5,shapes:[['box',[w/2-.015,h/2,d/2-.015],[0,h/2,0]]]})),
 ...towers.flatMap(([x,z,levels,tint])=>Array.from({length:levels},(_,k)=>({kind:'block',x,z,lift:k*BLOCK+BLOCK/2,tint:(tint+k)%6,
   turn:((x*7+z*3+k*5)%1)*.12,mass:.24,core:1.05,friction:.6,shapes:[['box',[BLOCK/2-.03,BLOCK/2-.01,BLOCK/2-.03],[0,0,0]]]}))),
 ...crayons.map(([x,z,turn,tint])=>({kind:'crayon',x,z,lift:.17,pitch:PI/2,turn,tint,mass:.02,core:0,friction:.4,shapes:[['cylinder',[1.15,.17],[0,0,0]]]})),
 ...marbles.map(([x,z,tint])=>({kind:'marble',x,z,lift:.3,tint,mass:.035,core:0,friction:.3,shapes:[['sphere',[.3],[0,0,0]]]})),
 // Last, so the other objects keep their numbers.
 ...gameToys
]
// Rally furniture. Corners get bales, tires and arrow boards outside and cones
// inside. Bendy reflector stakes line the straights.
const rally=[]
// free(x, z): is this off every road and structure? `wide` moves it all out on a wider road.
function furnish(rallyPath,free,wide=0){
 const n=rallyPath.length,turnOf=p=>atan2(p.dx,p.dz)
 const put=(p,lat,make)=>{
   const [x,z]=lateral(p,lat+Math.sign(lat)*wide)
   // Never on another part of the road, or in the gantry.
   if(free(x,z)&&hypot(x-rallyPath[0].x,z-rallyPath[0].z)>8.5)rally.push(...make(x,z,p))
 }
 const bale=(x,z,p)=>[{kind:'bale',x,z,turn:turnOf(p)+PI/2,mass:.3,core:.45,friction:.9,shapes:[['box',[.85,.42,.45],[0,.42,0]]]}]
 const tires=(x,z,p)=>[0,1,2].map(k=>({kind:'tire',x,z,lift:.165+k*.33,tint:k===1?1:0,turn:k,mass:.09,core:0,friction:.9,shapes:[['cylinder',[.16,.5],[0,0,0]]]}))
 const board=tint=>(x,z,p)=>[{kind:'chevron',x,z,tint,turn:atan2(-p.dx,-p.dz),mass:.16,core:0,friction:.6,shapes:[['box',[1.15,.43,.05],[0,1.05,.07]],...[-1,1].flatMap(s=>[['box',[.05,.7,.05],[s*.8,.7,0]],['box',[.06,.035,.45],[s*.8,.035,0],8]])]}]
 let since=0
 for(let i=0;i<n;i++){
   const p=rallyPath[i],before=rallyPath[(i+n-1)%n].curve
   if(!p.curve){
     if(++since%22===0)for(const side of [-1,1])put(p,side*5.75,(x,z)=>[{kind:'stake',flex:true,x,z,tint:side>0?1:0,h:1.35,r:.045}])
     continue
   }
   since=0
   if(before)continue
   let last=i
   while(rallyPath[(last+1)%n].curve)last=(last+1)%n
   const count=last-i,side=Math.sign(p.curve),at=t=>rallyPath[min(last,i+floor(count*t))]
   // The arrow boards face drivers as they arrive.
   put(at(.3),-side*7.1,(x,z)=>board(side>0?0:1)(x,z,p))
   put(at(.62),-side*7.1,(x,z)=>board(side>0?0:1)(x,z,at(.4)))
   for(const t of [.4,.45,.5,.72,.77])put(at(t),-side*6.7,bale)
   for(const t of [.12,.2,.88])put(at(t),-side*6.5,tires)
   for(const t of [.2,.5,.8])put(at(t),side*5.7,(x,z)=>[cone(x,z,1,'cone')])
 }
}
furnish(rallyPath,(x,z)=>rallyGap(x,z)>5.4)
furnish(copperPath,copperFree,1)
// The Proving Ground: cones to weave through, stacks of tires, a pyramid of small
// paint pots, a pile of foam blocks and three balls.
const bench=[
 ...slalom.map(([x,z])=>cone(x,z,1,'cone')),
 ...[[-57,-56.5],[-56.6,54],[-52.8,55.6],[10.6,56],[50.4,56.8],[57.4,-57]].flatMap(([x,z],s)=>Array.from({length:4-s%2},(_,k)=>({kind:'slick',x,z,lift:.46+k*.92,tint:(s+k)%4?0:1,turn:k*1.3,mass:.2,core:.9,friction:.9,shapes:[['cylinder',[.45,1.25],[0,0,0]]]}))),
 ...[3,2,1].flatMap((n,k)=>Array.from({length:n},(_,i)=>({kind:'pot',x:43.6+(i-(n-1)/2)*1.72,z:0,lift:k*1.42,tint:(i+k*2)%4,turn:i+k,mass:.14,core:.5,friction:.6,shapes:[['cylinder',[.7,.8],[0,.71,0]]]}))),
 ...[3,2,1].flatMap((n,k)=>Array.from({length:n},(_,i)=>({kind:'foam',x:-35+(i-(n-1)/2)*2.3,z:20,lift:1.05+k*2.1,tint:(i*2+k)%4,turn:(i-k)*.06,mass:.1,core:.9,friction:.9,shapes:[['box',[1.05,1.05,1.05],[0,0,0]]]}))),
 ...[[-1.6,24],[.8,27.4],[-4,29]].map(([x,z],i)=>({kind:'ball',x,z,lift:1,tint:i,mass:.1,core:.6,friction:.5,shapes:[['sphere',[1],[0,0,0]]]})),
 // The Physics Lab's, last, so the others keep their numbers.
 ...hallLoose
]
// Things that are neither box nor ball get their solid shape from their model:
// `solid` is a list of convex pieces, written by tools/find-loose.cjs.
export const looseName=o=>[o.kind,o.kind==='car'?undefined:o.id,...({car:[o.tint],spray:[o.tint],branch:[o.d,o.tint],pumpkin:[o.shapes?.[0][1][0]]})[o.kind]??[]].filter(n=>n!==undefined).join(' ')
// Crumbtown Express leaves the dinner table and comes back to it: nothing lies in its lane there.
const LANE=[[144,46,163,46],[164,17,160.8,23.2],[160.8,23.2,154.1,30.6],[154.1,30.6,143,37]]
export const onExpress=(x,z)=>LANE.some(([a,b,c,d])=>{const u=c-a,v=d-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));return hypot(a+u*t-x,b+v*t-z)<6.6})
// What lies on the Kitchen's floor, in its pantry and in the marshmallow wall. movers.js draws it: `lies` is its number there.
const lying=lyingPlaces.map(([k,x,y,z,quat,again,reach],lies)=>{const [name,o]=Object.entries(lyingKinds)[k],{sound,mass,drag,bounce,grip}=o
 return {kind:name,sound,lies,x,y,z,quat,again,mass,drag,bounce,friction:grip,core:0,wide:reach,shapes:[['sphere',[o.ball??reach],[0,0,0]]],...o.hulls?{solid:o.hulls}:{}}})
export const debris=[rally,[...kitchen.filter(o=>!onExpress(o.x,o.z)),...lying],playroom,bench,yardDebris,...raceCourses.slice(5).map(c=>c.loose)]
for(const list of debris)for(const o of list??[]){const solid=looseSolids[looseName(o)];if(solid)o.solid=solid}

// ---- Fixed posts --------------------------------------------------------------
// Trestle legs under one run of track: every tenth frame, both sides, wherever
// the deck is off the ground and no other deck passes below.
export const legs=track.map(points=>{
 const list=[]
 for(let i=5;i<points.length;i+=10){
   const p=points[i],q=points[min(points.length-1,i+1)],o=points[i-1]
   const span=hypot(q.x-o.x,q.z-o.z),dx=(q.x-o.x)/span,dz=(q.z-o.z)/span,K=p.half+rail
   for(const s of [-1,1]){
     const x=p.x-dz*s*(K+.38),z=p.z+dx*s*(K+.38),top=p.y+p.bank*s*K-deck,ground=floorAt(x,z)
     if(top-ground<.9||ground>20||deckAt(x,z,top-2.2,1.2)>-Infinity)continue
     list.push({i,x,z,top,ground})
   }
 }
 return list
})
export const signs=[[-59,-25,16],[-27,-11.5,2.4],[-5,-13,2.4],[marks.turbo.x+9,marks.turbo.z-5.6,2.4]]
export const poles=[[93,-37,-19],[93,23,36],[54,-15,4],[74,-24,-9]]
export const archHeights={whoops:5.7,double:5.7,triple:5.7,plunge:5.7,rollers:5.7,bigAir:5.7,switch:5.7,start:5.4,drop:5,launch:4.8,hairpin:4.8}
const shift={start:0,drop:-2.5,launch:1,hairpin:2}
export const archShift=name=>shift[name]??-1
export const boosters=['boost','turbo','sprint','north','climb']
export const sockAt=({x,z,a})=>{
 const u=-RUNWAY.width/2-1.1,v=RUNWAY.length/2-3.4
 return [x+u*cos(a)+v*sin(a),z+v*cos(a)-u*sin(a)]
}
const beside=(m,along,lat)=>[m.x+m.dx*along-m.dz*lat,m.z+m.dz*along+m.dx*lat]
// {x, z, r, y0, y1}. `ground` samples the course. `extra` adds more of them, or posts [x, z, r, height].
export function solids(course,ground,extra=[]){
 const list=[]
 const stand=(x,z,r,h,low)=>{const y=ground(x,z);list.push({x,z,r,y0:y-.3,y1:y+h,...low&&{low:true}})}
 const span=(x,z,r,y0,y1)=>list.push({x,z,r,y0,y1})
 for(const [x,z] of anchors[course]){stand(x,z,.14,1.02);list.at(-1).anchor=true}
 for(const strip of runways[course])stand(...sockAt(strip),.06,2.4)
 for(const post of extra)Array.isArray(post)?stand(...post):list.push(post)
 // Legs under the trials' decks.
 // The legs of a trial stop who drives underneath. They end well below the
 // boards around them, so nobody up there is held by one.
 for(const post of byCourse[course]?.posts??[]){
   const y=byCourse[course].without(()=>ground(post.x,post.z))
   if(post.clear>y+.3)for(const disc of postShape(course,post,y))span(...disc)
 }
 if(course===0){for(const post of rallyPosts)stand(...post);for(const post of rallySpans(ground))span(...post);for(const post of copperPosts)stand(...post);for(const post of copperSpans)span(...post)}
 if(course===0)for(const post of archPosts)span(...post)
 if(course===4){for(const post of yardPosts)stand(...post);list.push(...yardStanding)}
 if(course===3){for(const [,x,z,r,h] of workbench)stand(x,z,r,h);for(const post of [...labPosts,...deckPosts])stand(...post);for(const [x,z,r,h,foot] of bayPosts)span(x,z,r,foot,foot+h);for(const post of hallPosts)span(...post)}
 if(course===1){
   list.push(...kitchenSolids,...tablePosts,...rampSolids)
 }
 for(const post of raceCourses[course]?.posts??[])span(...post)
 if(course===2){
   for(const post of gamePosts())span(...post)
   for(const {id,x,y,z,turn,k} of onlookers)list.push(...placed(id,x,y,z,turn,k))
   for(const post of [...runSpans,...pianoPanel(),...eaves])span(...post)
   for(const [i,[x,z,turn]] of lodgers.entries())list.push(...placed(['taxi','cargreen'][i],x,garage.h,z,turn,1.75))
   list.push(...placed('bear',-24,bedTop,-60,.4,1.18))
   for(const [id,x,z,turn,k] of giants)if(drawnSolid.has(id))list.push(...(id==='castle'?castleOver(x,0,z,turn,k):id==='fireengine'?engineSpans.map(([x,z,r,y0,y1])=>({x,z,r,y0,y1})):placed(id,x,0,z,turn,k)))
   for(const run of legs)for(const p of run)span(p.x,p.z,.3,p.ground-.3,p.top)
   for(const [x,z,pole] of signs)stand(x,z,.17,pole+3)
   const K=lane/2+rail
   for(const [name,h] of Object.entries(archHeights))for(const s of [-1,1]){
     const m=marks[name];span(...beside(m,archShift(name),s*(K+.55)),.38,m.y-deck,m.y+h)
   }
   for(const g of ways)for(const s of [-1,1])for(const e of [-1,1])span(...beside(g,e*(g.half+.2),s*(lane/2+rail/2)),.09,0,deck+2.44)
   for(const name of boosters)for(const s of [-1,1])for(const u of [.7,1.5,2.3]){
     const m=marks[name];span(...beside(m,u,s*(K+1.3)),.95,m.y-deck,m.y+2.2)
   }
   for(const j of jumps)if(j.length>=10)for(const s of [-1,1])span(...beside(j,0,s*5.1),.5,-.3,j.y+1.6)
   span(loop.x,loop.z-lane/2-1.2,.62,-.3,12)
 }
 return list
}
// The wooden train circles the pond. One entry per car.
const orbit=pond.r+2.25
export function trainAt(time,i){
 const a=time*.42-i*.31
 return {x:pond.x+orbit*cos(a),z:pond.z+orbit*sin(a),turn:-a-PI/2}
}

// ---- Contact --------------------------------------------------------------------
// Horizontal outline and height range of a vehicle, relative to its origin.
const boxes=new WeakMap()
// Bumpers, wings and spare wheels that reach further than the model's own length:
// [front, rear], measured on the drawn vehicle.
const bumpers={'tall-order':[1.4,1.36],'cragjack':[1.4,1.4],'skitter-8':[1.17,1.36],'crumpet':[1.55,1.65],'whirligust-88':[1.66,1.75]}
// A wall in the Kitchen's grid begins up to a cell early. Tires that reach it before the bumper does would climb it and turn the
// vehicle over, so its nose and tail are held off that far (ahead, behind).
const WALL=.3
export function outline(model){
 let b=boxes.get(model)
 if(!b){
   const m=model
   b=m.body==='heli'?{w:.66,front:1.42,rear:1.5,low:-.84,high:1.1}:
     m.id==='balsa-biplane'?{w:1.69,front:1.15,rear:1.45,low:-.85,high:.72}:
     m.id==='paper-plane'?{w:1.18,front:1.24,rear:1.6,low:-1.26,high:.5}:
     m.body==='plane'?{w:1.6,front:1.42,rear:1.6,low:-.6,high:.35}:
     {w:m.halfWidth??(max(m.track,m.rearTrack??m.track)+m.width)/2,front:bumpers[m.id]?.[0]??noseOf(m),rear:bumpers[m.id]?.[1]??tailOf(m),
       low:-(m.radius+m.droop),climbs:m.radius>.3,ahead:max(bumpers[m.id]?.[0]??noseOf(m),m.wheelbase/2+m.radius+WALL),behind:max(bumpers[m.id]?.[1]??tailOf(m),m.wheelbase/2+m.radius+WALL),high:m.roof??(m.body==='thistlejack'?1:1.17)}
   boxes.set(model,b)
 }
 return b
}
// Overlap of a vehicle with an upright post: {nx, nz, depth, rx, rz}, with the
// normal pointing from the post to the vehicle, or null.
export function overlap(rig,x,z,r,y0,y1){
 const b=outline(rig.model),{p}=rig
 const reach=r+b.w+max(b.front,b.rear)
 if(abs(p.x-x)>reach||abs(p.z-z)>reach)return null
 // A step this low is the tires' business. Rolled over, the roof is the floor.
 const flip=rig.q.x**2+rig.q.z**2>.5
 if(p.y+(flip?-b.high:b.low)>y1-.12||p.y+(flip?-b.low:b.high)<y0)return null
 const c=cos(rig.yaw),s=sin(rig.yaw)
 // Post centre in the vehicle's frame: u to its right, w behind it.
 const u=(x-p.x)*c-(z-p.z)*s,w=(x-p.x)*s+(z-p.z)*c
 const qu=clamp(u,-b.w,b.w),qw=clamp(w,-b.front,b.rear)
 let du=qu-u,dw=qw-w,d=hypot(du,dw),depth=r-d
 if(depth<=0)return null
 if(d<1e-6){
   // Centre inside the outline: leave by the nearest side.
   const sides=[[b.w-u,-1,0],[u+b.w,1,0],[b.rear-w,0,-1],[w+b.front,0,1]].sort((a,b)=>a[0]-b[0])[0]
   depth=r+sides[0];du=sides[1];dw=sides[2];d=1
 }
 du/=d;dw/=d
 return {nx:du*c+dw*s,nz:dw*c-du*s,depth,rx:qu*c+qw*s,rz:qw*c-qu*s}
}
// Take a hit from something of the given mass moving at (vx, vz). Returns the
// closing speed. A post in the ground has infinite mass.
export function strike(rig,hit,mass=Infinity,bounce=.18,vx=0,vz=0){
 const {v,omega,model}=rig,{nx,nz,rx,rz}=hit
 const lever=rz*nx-rx*nz
 const turn=omega?omega.y:0
 const closing=-((v.x+turn*rz-vx)*nx+(v.z-turn*rx-vz)*nz)
 if(closing<=0)return 0
 // Aircraft steer their own heading, so a hit only stops them.
 const spin=model.wheelbase&&model.body!=='heli'&&model.body!=='plane'?1/(model.mass*model.inertia[1]):0
 const share=1/(1/model.mass+lever*lever*spin+(mass===Infinity?0:1/mass))
 const j=closing*(1+(mass===Infinity&&closing>1?bounce:0))*share
 v.x+=nx*j/model.mass;v.z+=nz*j/model.mass
 if(spin)omega.y+=lever*j*spin
 return closing*share/model.mass
}
// What a course ends at, `halfX` and `halfZ` from its middle `x0`, `z0` to its inner face.
// It holds every corner of a vehicle that is not above it. Returns the hit.
export function fence(rig,top,halfX,halfZ=halfX,x0=0,z0=0){
 const b=outline(rig.model),{p}=rig,c=cos(rig.yaw),s=sin(rig.yaw)
 const flip=rig.q.x**2+rig.q.z**2>.5
 if(p.y+(flip?-b.high:b.low)>top-.12)return 0
 let hard=0
 for(const [nx,nz] of [[-1,0],[1,0],[0,-1],[0,1]]){
   let depth=0,rx=0,rz=0
   for(const u of [-b.w,b.w])for(const w of [-b.front,b.rear]){
     const x=u*c+w*s,z=w*c-u*s,over=-(p.x+x-x0)*nx-(p.z+z-z0)*nz-(nx?halfX:halfZ)
     // Two corners at once are a flat side: the hit goes through its middle.
     if(over>depth+.02){depth=over;rx=x;rz=z}
     else if(depth&&over>depth-.02){rx=(rx+x)/2;rz=(rz+z)/2}
   }
   // Whoever landed outside is not pulled through.
   if(depth<=0||depth>2.5)continue
   p.x+=nx*depth;p.z+=nz*depth
   hard=max(hard,strike(rig,{nx,nz,depth,rx,rz}))
 }
 return hard
}
// A wall inside a course: a solid box {x0,x1,z0,z1,top}. Vehicles are held on the side
// their middle is on, and pass through the gaps beside it. Returns the hit.
export function wall(rig,o){
 const b=outline(rig.model),{p}=rig
 if(p.x+4<o.x0||p.x-4>o.x1||p.z+4<o.z0||p.z-4>o.z1)return 0
 const flip=rig.q.x**2+rig.q.z**2>.5
 if(p.y+(flip?-b.high:b.low)>o.top-.12)return 0
 const c=cos(rig.yaw),s=sin(rig.yaw),lies=o.x1-o.x0>o.z1-o.z0,within=!lies&&p.z>o.z0&&p.z<o.z1
 // Straight on, or against the end of the wall from within a gap.
 const [nx,nz]=within?[p.x<(o.x0+o.x1)/2?-1:1,0]:p.x>o.x0&&p.x<o.x1?[0,p.z<o.z0?-1:1]:abs(p.x-(o.x0+o.x1)/2)-(o.x1-o.x0)/2>max(o.z0-p.z,p.z-o.z1)?[p.x<o.x0?-1:1,0]:[0,p.z<o.z0?-1:1]
 // A flat side that hits all at once goes through the middle of what touches, so that
 // a vehicle driving straight into the wall is not turned.
 let depth=0,rx=0,rz=0,ends=null
 const touch=(x,z)=>{
   const over=nx?(nx<0?p.x+x-o.x0:o.x1-p.x-x):nz<0?p.z+z-o.z0:o.z1-p.z-z
   if(over>depth+.02){depth=over;ends=[x,x,z,z]}
   else if(depth&&over>depth-.02)ends=[min(ends[0],x),max(ends[1],x),min(ends[2],z),max(ends[3],z)]
   if(ends){rx=(ends[0]+ends[1])/2;rz=(ends[2]+ends[3])/2}
 }
 // Every corner and points along the sides, as the end of a wall is narrow.
 for(let i=0;i<=8;i++)for(const [u,w] of [[-b.w,-b.front+(b.front+b.rear)*i/8],[b.w,-b.front+(b.front+b.rear)*i/8],[-b.w+b.w*i/4,-b.front],[-b.w+b.w*i/4,b.rear]]){
   const x=u*c+w*s,z=w*c-u*s,X=p.x+x,Z=p.z+z
   if(X>o.x0&&X<o.x1&&Z>o.z0&&Z<o.z1)touch(x,z)
 }
 if(depth<=0||depth>2.5)return 0
 p.x+=nx*depth;p.z+=nz*depth
 return strike(rig,{nx,nz,depth,rx,rz})
}
const CELL=8
// The same with the nets on the Proving Ground, which stop everything but aircraft.
export const border=(rig,course,flies)=>{
 const [top,...sides]=edges[course],{x,z}=rig.p
 let hard=fence(rig,course===3&&!flies&&byNet(x,z)?net.top:top,...sides)
 return max(hard,insideWalls(rig,course,flies))
}
// Only the walls inside a course. They hold aircraft too.
export const insideWalls=(rig,course,flies)=>{let hard=0;for(const o of inner[course]??[])if(!flies||!o.net)hard=max(hard,wall(rig,o));return hard}
// The barrier, the fence and the walls of the courses that have one: top, sizes and,
// if it is not 0, 0, the middle.
export const edges=[null,null,[wallHeight,playReach-.7,roomDepth/2-.7,playMiddle],[1.4,(bay.x1+62.3)/2,(testHall.z1+62.3)/2,(bay.x1-62.3)/2,(testHall.z1-62.3)/2],[38,(plot.x1+yardFence)/2-.3,yardFence-.3,(plot.x1-yardFence)/2,0]]
// Walls inside a course, with gaps to drive through: {x0,x1,z0,z1,top}, by course.
export const inner=[,,
 // Both walls between the Playroom and the games room, beside the doorway.
 [[-roomDepth,doorway.z0+.7],[doorway.z1-.7,roomDepth]].map(([z0,z1])=>({x0:doorway.x0-.7,x1:doorway.x1+.7,z0,z1,top:wallHeight})),
 // The barrier between the Proving Ground's mat and the Physics Lab, beside the way in, and the crash wall.
 [...[[-66,gate.x0,1.4],[gate.x1,net.x0,1.4],[net.x0,net.x1,net.top,true],[net.x1,bay.x1+4,1.4]].map(([x0,x1,top,net])=>({x0,x1,z0:62.3,z1:63.7,top,net})),...crashWalls,...sideWalls],
  plotWalls]
export function solidField(list){
 const bins=new Map(),key=(i,j)=>(i+64)*256+j+64
 // A vehicle can touch a thick post with its center well outside it.
 for(const o of list)for(let r=max(4,o.r+2.6),i=floor((o.x-r)/CELL);i<=floor((o.x+r)/CELL);i++)for(let j=floor((o.z-r)/CELL);j<=floor((o.z+r)/CELL);j++){
   const k=key(i,j)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(o)
 }
 const near=(x,z)=>bins.get(key(floor(x/CELL),floor(z/CELL)))
 // Push a vehicle out of every post it touches. Returns the hardest hit.
 function bump(rig,moving){
   let hard=0
   const test=o=>{
     const hit=overlap(rig,o.x,o.z,o.r,o.y0,o.y1)
     if(!hit)return
     rig.p.x+=hit.nx*hit.depth;rig.p.z+=hit.nz*hit.depth
     hard=max(hard,strike(rig,hit,o.mass,.18,o.vx,o.vz))
   }
   near(rig.p.x,rig.p.z)?.forEach(test)
   moving?.forEach(test)
   return hard
 }
 return {list,near,bump}
}
// Where cacti may stand: clear of the trials, winch points and runways.
const clearOf=anchors[0].map(([x,z])=>({x,z}))
export const openGround=(x,z,pad=4.5)=>clearOf.every(p=>hypot(p.x-x,p.z-z)>pad)&&offTrial(0,x,z)>2
