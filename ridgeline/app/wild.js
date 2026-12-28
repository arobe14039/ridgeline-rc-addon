// Where Red Rock Pass's boulders, trees, bushes and camp stand. Plan only:
// desert.js draws it, props.js makes the hard ones solid, tests check it.
import {wash,openLane,offWest,jumpGap,places} from './world.js'
import {archAt,spring,springGap,camper,camperAt,camperPosts} from './landmarks.js'
import {bellPosts,bellBeams,summits} from './bells.js'
import {anchors} from './shared.js'
import {beside as offTrial} from './stages.js'
import {rallyGap,rallyHalf,rallyPosts} from './rally.js'
import {prism,basinRoom,standsSolid} from './basin.js'
import {runways,RUNWAY,flights} from './rings.js'
import {lies} from './lying.js'
import {desertPlaced} from './standing.js'
const {hypot,abs,sin,cos,floor,max,min,PI}=Math
// How much free ground lies around a spot: washes, climbs, the rally road,
// trials, winch points, runways and the lap around camp all count.
export function roomAt(x,z){
 if(offWest(x,z,8))return -1
 let room=min(jumpGap(x,z)-2.5,z>104?rallyGap(x,z)-rallyHalf-1.4:rallyGap(x,z)-rallyHalf,z>104?9:openLane(x,z)-1.6,z>104?9:wash(x,z)-2.6)
 room=min(room,springGap(x,z)-1.6)
 room=min(room,hypot(x,z)-7,abs(hypot(x,z)-14)-2.4)
 // The pass between the halves.
 if(z>88&&z<118)room=min(room,abs(x-4)-9)
 for(const [u,v,r] of rallyPosts)room=min(room,hypot(u-x,v-z)-r-3)
 for(const s of runways[0]){
   const u=x-s.x,v=z-s.z,c=cos(s.a),k=sin(s.a)
   // The way in and out of a strip stays open too.
   room=min(room,max(abs(u*c-v*k)-RUNWAY.width/2-2.5,abs(u*k+v*c)-RUNWAY.length/2-14))
 }
 for(const [u,v] of anchors[0])room=min(room,hypot(u-x,v-z)-2)
 return room>0?min(room,offTrial(0,x,z)-1):room
}

// [scan, longest side, half width of its solid middle, height of it, sink]
const kinds={
 quiverA:{s:[8.4,11.5],r:.062,h:.8,sink:.02},quiverB:{s:[5.4,7.6],r:.075,h:.6,sink:.03},
 pillars:{s:[5,8.5],r:.2,h:.3,sink:.06},block:{s:[3.4,7],r:.4,h:.7,sink:.12},lump:{s:[3,5.6],r:.24,h:.48,sink:.1}
}
// Camp: what stands around the fire. [scan, along, across, size, turn, solid radius, height]
// `level` is how far from the fire the sand is raked flat, at height y.
export const camp={x:-20.5,z:17,turn:.5,y:.5,level:6}
const gear=[
 ['fire',0,0,4.6,0,1.9,.9],['log',1,4.7,7,.1,0,0],['stool',-3.8,-1.7,2.5,.7,.9,2.1],['hat',-3.8,-1.7,1.6,2.1,0,0,1.9],
 ['jerrycan',3.9,-3.1,2.5,-.5,.75,2.5],['crate',4.9,-.3,3,-1.35,1.45,1.6],['lamp',4.9,-.3,1.9,.3,0,0,.97],['barrel',-4.6,2.9,4,1,1.25,4],
 ['oldcan',1.6,2.35,.75,.4,0,0],['oldcan',2.1,2.5,.7,2.4,0,0],['oldcan',-2.3,1.9,.75,4,0,0]
]
export const fire={x:camp.x,z:camp.z}
// What can be heard where it stands: water at the spring, the fire, insects in the heat.
export const wildSounds=[
 {x:spring.x,z:spring.z,sound:'creek',reach:30,level:.45},{x:fire.x,z:fire.z,sound:'fire',reach:30,level:.45},
 {x:58,z:40,sound:'cicadas',reach:52,level:.16},{x:-58,z:-22,sound:'cicadas',reach:52,level:.16},{x:30,z:168,sound:'cicadas',reach:56,level:.16},
 {x:prism.x,z:prism.z,sound:'creek',reach:26,level:.4},{x:205,z:56,sound:'cicadas',reach:46,level:.14},{x:212,z:-10,sound:'cicadas',reach:46,level:.14}
]
// Poles for the string lights, the signpost by the start and paper windmills
// beside the jumps, all [x, z, radius, height]. Drawn by outpost.js.
export const poles=[[-17,23.5,.17,5.4],[-22.7,24.1,.17,6],[-27,20.5,.17,6.6],[-27.6,14.8,.17,6.8],[-24,10.5,.17,7],[-18.3,9.9,.17,6.8]]
export const signpost=[-2.2,-9.3,.2,5]
// Its boards point at the other places, the first one at the top: name, heading, lean.
export const signBoards=()=>places.slice(1,8).map(([name,x,z],i)=>({name,a:Math.atan2(signpost[1]-z,x-signpost[0]),lean:[.012,-.01,.014,-.012,.008,-.014,.01][i],y:signpost[3]-.35-i*.68}))
const signs=ground=>signBoards().flatMap(({a,lean,y})=>Array.from({length:10},(_,i)=>{const u=i*.36-.75,x=signpost[0]+u*cos(a),z=signpost[1]-u*sin(a),h=ground(signpost[0],signpost[1])+y+(u-.75)*lean;return {x,z,r:.28,y0:h-.31,y1:h+.31}}))
export const pinwheels=[[7.7,30,.1,3.8],[7.7,40,.1,3.8],[-6,-41,.1,3.8],[-6,-31,.1,3.8],[-11.4,57,.1,3.8],[-11.4,67,.1,3.8]]
// Beside the timing tent.
// How deep some of it sits in the sand.
const sunk={fire:.1,log:.25,oldcan:.03}
const service=[['generator',-10.6,113.2,4,.4,1.35,2.7],['jerrycan',-10.4,110.6,2.4,1.9,.7,2.4],['chest',-4,113.4,3.1,-.14,1.2,2.9],['pump',-5.6,113.9,2.7,.3,.45,2.6],['barrel',-11.6,108.6,4,2,1.2,4]]
const gates=flights.filter(f=>f.course===0).flatMap(f=>f.gates)
// Where the planes fly from hoop to hoop. Nothing may reach up into it: who
// starts again after a crash has no time to go round.
const lanes=flights.filter(f=>f.course===0).flatMap(f=>f.path)
export const inTheWay=(x,z,r,top)=>lanes.some(([u,y,v])=>y-1.8<top&&hypot(u-x,v-z)<r+3.2)
// The two parts of the desert, each with its own dice and how much grows there.
const oldArea={seed:9137,old:true,roomAt,box:[-92,184,-92,278],boulders:78,trees:64,bushes:190,patches:22,logs:12,gear:9}
export const basinArea={seed:7723,roomAt:(x,z)=>{const room=basinRoom(x,z);return room>0?min(room,offTrial(0,x,z)-1):room},box:[116,126,-86,196],boulders:46,trees:44,bushes:120,patches:12,logs:7,gear:5}
// Everything that stands on a ground from worldSteps().
export const plan=ground=>ground.planned
export function scatter(ground,where=oldArea){
 const {roomAt,box,old}=where
 let seed=where.seed
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const things=[],posts=[],taken=[]
 // `posts` keep the ways open: round, and roughly as large as each thing.
 const slope=(x,z,e)=>max(abs(ground(x+e,z)-ground(x-e,z)),abs(ground(x,z+e)-ground(x,z-e)))/(2*e)
 // Planes come in low through the rings, whatever stands below.
 const free=(x,z,r)=>taken.every(([u,v,q])=>hypot(u-x,v-z)>r+q)&&(r<1||gates.every(g=>hypot(g.x-x,g.z-z)>r*.6+4||(g.y??0)-ground(x,z)>13))
 const put=(scan,x,z,s,a,{y=ground(x,z),rx=0,rz=0,tint}={})=>things.push({scan,x,y,z,s,a,rx,rz,tint})
 // The lowest sand under a round foot. What stands there goes down to it, so
 // that no edge hangs in the air.
 const foot=(x,z,r)=>{let low=ground(x,z);for(let i=0;i<16;i++)for(const q of [.5,1])low=min(low,ground(x+r*q*cos(i*PI/8),z+r*q*sin(i*PI/8)));return low}
 // On a ridge it would sink too deep: left out.
 const steep=(x,z,r,most)=>ground(x,z)-foot(x,z,r)>most
 // Standing on a slope, half way between upright and square to it.
 const settle=(x,z,e,k=.5)=>({rx:Math.atan((ground(x,z+e)-ground(x,z-e))/(2*e))*-k*-1,rz:Math.atan((ground(x+e,z)-ground(x-e,z))/(2*e))*k})
 // A fallen tree lies where the sand is straight under it from end to end: the
 // best of the spots and turns near by. Returns what it lies like.
 const bed=(x,z,s,reach)=>{
   let best={off:Infinity}
   for(let i=0;i<=16;i++)for(let j=0;j<12;j++){
     const d=i&&reach*(i>8?1:.5),u=x+d*cos(i*PI/4),v=z+d*sin(i*PI/4),a=j*PI/6,c=cos(a),k=sin(a),g=[-.45,-.3,-.15,0,.15,.3,.45].map(t=>ground(u+c*t*s,v-k*t*s))
     const lean=(g[6]+g[5]-g[0]-g[1])/(1.5*s),y=(g[0]+g[1]+g[5]+g[6])/4,gap=g.map((h,n)=>h-y-lean*(n-3)*.15*s),off=max(...gap)-min(...gap)+abs(lean)*.4
     if(off<best.off)best={off,x:u,z:v,a,rz:Math.atan(lean),y:y+min(...gap)}
   }
   return best
 }
 if(old){
   const c=cos(camp.turn),k=sin(camp.turn)
   for(const [scan,u,v,s,a,r,h,up=0] of gear){
     const x=camp.x+u*c+v*k,z=camp.z+v*c-u*k
     put(scan,x,z,s,a+camp.turn,{y:(up?ground(x,z)+up:foot(x,z,r||s*.3))-(sunk[scan]??.05),tint:scan==='barrel'?0x3f918a:undefined})
     if(r)posts.push([x,z,r,h])
   }
   taken.push([camp.x,camp.z,8.5])
   for(const [scan,x,z,s,a,r,h] of service){put(scan,x,z,s,a,{y:foot(x,z,r)-.05,tint:scan==='barrel'?0xd9662e:undefined});posts.push([x,z,r,h]);taken.push([x,z,r+2])}
 }
 if(old)for(const [x,z,r,h] of [...poles,signpost,...pinwheels]){posts.push([x,z,r,h]);taken.push([x,z,1.6])}
 // The landmarks, and nothing in front of the camper's door.
 if(old)posts.push(...camperPosts,...bellPosts)
 for(const {x,z} of summits)taken.push([x,z,4.4])
 for(const u of [-4,0,4])for(const v of [0,5])taken.push([...camperAt(u,v),4])
 for(let t=0;t<=1;t+=.05){const p=archAt(t);if(p.y<7)taken.push([p.x,p.z,p.r+1.2])}
 const pick=list=>list[floor(rand()*list.length)]
 const area=()=>[rand()*box[1]+box[0],rand()*box[3]+box[2]]
 // Green round the spring, thicker on the side away from the trail.
 if(old)for(let i=0;i<46;i++){
   const a=i*2.4,d=spring.r*1.02+.7+rand()*2.6,x=spring.x+cos(a)*d,z=spring.z+sin(a)*d
   if(springGap(x,z)<.35||sin(a-2.4)>.72)continue
   const [name,lo,hi]=pick([['heliophila',2,2.9],['othonna',2.6,3.8],['iceplant',1.7,2.4],['succulentB',1.8,2.6],['scrubA',3.4,4.6],['gazaniaA',2.1,2.8]])
   put(name,x,z,lo+rand()*(hi-lo),rand()*7,{y:foot(x,z,.35)-.06})
 }
 if(old)for(const [a,s] of [[-.5,8.6],[.35,6.8],[-1.5,7.4]]){const x=spring.x+cos(a)*8.6,z=spring.z+sin(a)*8.6;put('quiverB',x,z,s,a*3,{y:foot(x,z,.08*s)-.03*s});posts.push([x,z,.075*s,.6*s]);taken.push([x,z,1.6])}
 // Boulders first: they lie where rock would fall, at the foot of a slope.
 for(let i=0,n=0;i<3000&&n<where.boulders;i++){
   const [x,z]=area(),name=pick(['pillars','block','block','lump','lump']),k=kinds[name],s=k.s[0]+rand()*(k.s[1]-k.s[0]),r=k.r*s
   if(roomAt(x,z)<r+2||!free(x,z,s*.6+1.5)||slope(x,z,s*.4)>.42)continue
   const a=rand()*7
   // Left out after the dice are thrown, so that everything else keeps its place.
   const skip=inTheWay(x,z,name==='pillars'?s*.47:r,ground(x,z)+k.h*s)||steep(x,z,s*.4,old?s*.22:s*.16)
   if(!skip)put(name,x,z,s,a,{y:(ground(x,z)+foot(x,z,s*.4))/2-k.sink*s,...settle(x,z,s*.4)})
   // The pillars stand in a row, so they need more than one post.
   if(skip);else if(name==='pillars')for(const t of [-1,0,1])posts.push([x+cos(a)*t*s*.3,z-sin(a)*t*s*.3,.17*s,k.h*s])
   // This one is twice as long as wide.
   else if(name==='lump')for(const t of [-1,1])posts.push([x+sin(a)*t*s*.23,z+cos(a)*t*s*.23,.25*s,k.h*s])
   else posts.push([x,z,r,k.h*s])
   taken.push([x,z,s*.5]);n++
   // Bushes and pebbles gather in its lee.
   for(let j=0;j<3;j++){const b=rand()*7,d=s*.5+.5+rand()*1.4;bush(x+cos(b)*d,z+sin(b)*d)}
 }
 for(let i=0,n=0;i<4000&&n<where.trees;i++){
   const [x,z]=area(),name=rand()<.52?'quiverA':'quiverB',k=kinds[name],s=k.s[0]+rand()*(k.s[1]-k.s[0])
   if(roomAt(x,z)<(name==='quiverB'?4.5:2.4)||!free(x,z,5)||slope(x,z,1)>.38)continue
   const a=rand()*7
   if(!inTheWay(x,z,k.r*s,ground(x,z)+k.h*s)&&!steep(x,z,.1*s,.6)){put(name,x,z,s,a,{y:foot(x,z,.1*s)-k.sink*s});posts.push([x,z,k.r*s,k.h*s])}
   taken.push([x,z,1.4]);n++
   for(let j=0;j<2;j++){const b=rand()*7,d=1.6+rand()*2.4,u=x+cos(b)*d,v=z+sin(b)*d;const name=rand()<.5?'branch':'branchB',s=1.6+rand()*1.2,turn=rand()*7;rand();rand();if(!steep(u,v,s*.4,.7))put(name,u,v,s,turn,{y:foot(u,v,s*.3)-.015*s})}
 }
 function bush(x,z){
   if(old&&offWest(x,z,9)||roomAt(x,z)<.6||slope(x,z,.6)>.75||!free(x,z,.3))return
   const [name,lo,hi]=pick([['rooibosA',2.6,3.9],['rooibosB',1.8,2.8],['rooibosC',1.1,1.7],['rooibosC',1.1,1.7],['succulentA',1.2,1.9],['succulentB',1.6,2.3],['scrubA',3.6,5],['scrubB',3.6,5.2],['heliophila',1.7,2.5],['othonna',2.8,4.4]])
   put(name,x,z,lo+rand()*(hi-lo),rand()*7,{y:foot(x,z,.35)-.05})
 }
 // Low plants in loose groups. Bare ground between them reads as desert.
 for(let i=0;i<where.bushes;i++){
   const [x,z]=area(),n=2+floor(rand()*5),wide=1.6+rand()*3.4
   for(let j=0;j<n;j++){const b=rand()*7,d=wide*Math.sqrt(rand());bush(x+cos(b)*d,z+sin(b)*d)}
 }
 // Gazanias and iceplant after rain, a few big patches rather than sprinkles.
 for(let i=0,n=0;i<900&&n<where.patches;i++){
   const [x,z]=area()
   if(roomAt(x,z)<3||!free(x,z,3)||slope(x,z,2)>.4)continue
   for(let j=0,m=8+floor(rand()*9);j<m;j++){const b=j*2.4,d=Math.sqrt(j)*.95,u=x+cos(b)*d,v=z+sin(b)*d;if(roomAt(u,v)>.6&&free(u,v,.4)){const flower=j%4;put(flower===3?'iceplant':flower?'gazaniaC':'gazaniaA',u,v,flower===3?1.7+rand()*.6:flower?1.3+rand()*.7:2+rand()*.8,rand()*7,{y:foot(u,v,.2)-.05})}}
   taken.push([x,z,2.5]);n++
 }
 // Fallen trees.
 for(let i=0,n=0;i<2500&&n<where.logs;i++){
   const [x,z]=area(),s=7+rand()*4
   if(roomAt(x,z)<s*.5+1.4||!free(x,z,s*.5+1)||slope(x,z,s*.4)>.2)continue
   rand()
   // Partly buried and no thicker than a truck can climb. Loose things meet the posts.
   const q=s*.65,{x:u,z:v,y,a,rz}=bed(x,z,q,s*.17+1)
   put('log',u,v,q,a,{y:y-q*.1,rz})
   taken.push([x,z,s*.5]);n++
 }
 // Gear left beside the trails: crates and a drum in the club's colors.
 for(let i=0,n=0;i<3000&&n<where.gear;i++){
   const [x,z]=area(),a=rand()*7,c=cos(a),k=sin(a),at=(u,v)=>[x+u*c+v*k,z+v*c-u*k]
   if(roomAt(x,z)<4.4||!free(x,z,4)||slope(x,z,2)>.16||steep(x,z,3.4,.7))continue
   const [colorA,colorB,drum]=pick([[0x7fc4bd,0xf2ddb0,0xd9662e],[0xf0a070,0x7fc4bd,0xf0e2c0],[0xf2ddb0,0xf0a070,0x3f918a]])
   const [p,q]=at(-1.3,0),[r,s]=at(1.9,.5),[u,v]=at(.4,-2.3),[g,h]=at(-.4,2.2)
   const under=foot(p,q,1.5);put('crate',p,q,3,a,{tint:colorA,y:under-.08});put('crate',p,q,2.6,a+.35,{tint:colorB,y:under+.93});posts.push([p,q,1.45,1.8])
   put('barrel',r,s,4,a,{tint:drum,y:foot(r,s,1.1)-.05});posts.push([r,s,1.25,4])
   put('jerrycan',u,v,2.4,a+1.2,{y:foot(u,v,.7)-.05});posts.push([u,v,.72,2.4]);
   // On a steep slope a can would stand buried to its rim.
   if(ground(g,h)-foot(g,h,.3)<.5)put('oldcan',g,h,.75,a,{y:foot(g,h,.3)-sunk.oldcan})
   taken.push([x,z,4.5]);n++
 }
 return {things,posts}
}
// What is really solid: the shapes that are drawn, and the poles that are round anyway.
export function stand(ground,{things,posts}){
 const solid=[...poles,signpost,...pinwheels,...bellPosts,...signs(ground),...bellBeams(ground),...standsSolid(ground),...desertPlaced({scan:'camper',...camper,s:1}),...things.flatMap(o=>desertPlaced(o,lies(o.scan)))]
 return {things,posts,solid}
}
