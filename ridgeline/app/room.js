import {createWorld} from './jolt.js'
import {items,anchors,span,ramp} from './shared.js'
import {hook} from './roamhook.js'
import {surface,paperHeight,offTable,deck,kitchenSlabs} from './tabletop.js'
import {playHeight,playItems,playSlabs,offRoom} from './playroom.js'
import {yardHeight} from './yard.js'
import {vehicles as fleet} from './models.js'
import {tune,pullOf} from './tuning.js'
import {outline} from './props.js'
import {createHoist,swing,carry} from './hoist.js'
import {atStart,LINGER} from './spawn.js'
import {items as goods,SCALE,turned,reachOf} from './roamwork.js'
import {sugar,walls,GATE,LANE} from './roamgrater.js'
import {ball,boards,floorAt,GLOVE,PITCH} from './roambowl.js'
const {min,max,hypot,sin,cos,abs}=Math
const clamp=(n,a,b)=>min(b,max(a,n))
const fixed=surface(paperHeight,undefined,true)
// Per course: loose props, the fixed ground and its sample grid.
const stages=[null,
 {items,sample:(x,z)=>fixed(x,z,-Infinity),slabs:kitchenSlabs,origin:-128,west:-64,pitch:.5,count:512,outside:offTable},
 {items:playItems,sample:(x,z)=>playHeight(x,z,1.5,-Infinity),slabs:playSlabs,origin:-153.6,pitch:.6,count:512,
  // These toys belong to the first room: the server knows no floor beyond the doorway.
  outside:(x,z)=>offRoom(x,z,.4)||x>150}
]
// Per runtime: its shapes cannot be used in another.
const surfaces=new WeakMap()
// Sampled from buildWorld to avoid blocking every room on first anchor use.
export const rockLevels=[-0.46786,0.50742,4.79518,1.7793,7.73685,7.63393,5.29875,5.10147,19.36692,-0.8224]
// The goods of The Weigh-In on the Kitchen's floor, a world of their own (roamwork.js): the steel plate, and the red ramp round it.
stages.scale={items:goods,sample:()=>SCALE.y,origin:SCALE.z-32,west:SCALE.x-32,pitch:1,count:64,low:SCALE.y-3,friction:.45,
 outside:(x,z)=>x<26||x>62||z<95||z>133,
 slabs:[{x:SCALE.x,y:SCALE.y+.07,z:SCALE.z+SCALE.plate,half:[2.8,.07,2.8],turn:0,pitch:0},{x:SCALE.x,y:SCALE.y+2.9,z:SCALE.z-4,half:[2.6,2.9,1],turn:0,pitch:0},
  ...[0,1,2,3].map(i=>({x:SCALE.x+sin(i*Math.PI/2)*3.35,y:SCALE.y+.012,z:SCALE.z+SCALE.plate+cos(i*Math.PI/2)*3.35,half:[3.2,.06,.57],turn:i*Math.PI/2,pitch:.122}))]}
// The sugar of The Grater Escape (roamgrater.js), between the lane's walls and three gates that move.
stages.lane={items:[sugar],sample:()=>LANE.y,origin:LANE.z-32,west:144,pitch:1,count:64,low:LANE.y-3,friction:.45,outside:(x,z)=>x<146||x>205||z<-92||z>-33,slabs:walls,gates:[GATE,GATE,GATE]}
// The Crumb Bowl (roambowl.js): its ball between the boards, and two gloves that move.
stages.bowl={items:[ball],sample:floorAt,origin:PITCH.z-36,west:PITCH.x-36,pitch:.5,count:144,low:PITCH.y-3,friction:.6,outside:(x,z)=>Math.abs(x-PITCH.x)>45||Math.abs(z-PITCH.z)>30,slabs:boards,gates:[GLOVE,GLOVE]}
const round=n=>Math.round(n*1000)/1000
const xyz=v=>[v.GetX(),v.GetY(),v.GetZ()]
const bodyPos=s=>[s.state[1],s.state[7],s.state[2]]
const distance=(a,b)=>hypot(...a.map((v,i)=>v-b[i]))
const hoist=s=>s?.state?.[18]===2
// How far off something may be for the tow line.
export const REACH=9
// Neither the helicopter nor the plane is towed, lifted or pushes props.
// Height of the contact box center above the chassis origin.
const lift=vehicle=>vehicle===3||vehicle===6?.13:vehicle===7?.2:vehicle===9?.06:.28
// Half the height of that box.
const tall=vehicle=>vehicle===3?.29:vehicle===6?.3:vehicle===7?.4:vehicle===9?.5:vehicle===4?.47:.49
const airborne=s=>hoist(s)||fleet[s?.state?.[18]]?.body==='plane'
// In a time trial or an offroad challenge nobody else tows, lifts or gets in the way.
const parked=s=>!s?.state||s.state[46]||Date.now()-s.lastUpdate>1500
// Resting places of light course objects, reported by the driver who hit them.
// Cosmetic: nothing in this file reads them back.
const validRow=r=>Array.isArray(r)&&r.length===8&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<4000&&
 r.every(n=>Number.isFinite(n)&&(n===r[0]||abs(n)<460))&&abs(hypot(...r.slice(4))-1)<.05
const send=(s,msg)=>{if(s.readyState===1)s.send(JSON.stringify(msg))}

// Jolt runs once per populated kitchen. Truck motion is a kinematic input.
// Fixed terrain samples are shared between rooms, but the bodies are not.
async function kitchenWorld(course=1){
 const stage=stages[course]
 const {J,world,bodies,pos,rot,leave}=await createWorld(true)
 if(!surfaces.has(J))surfaces.set(J,[])
 const grounds=surfaces.get(J)
 const all=new Set(),cars=new Map(),shapes=new WeakMap()
 const tmp=new J.Vec3()
 function create(shape,x,y,z,type,mass=1,angle=0,own={}){
   pos.Set(x,y,z);rot.Set(sin(angle/2),0,0,cos(angle/2))
   const cfg=new J.BodyCreationSettings(shape,pos,rot,type,0)
   cfg.mFriction=own.friction??stage.friction??.61
   cfg.mAngularDamping=own.drag?.[1]??.42
   cfg.mLinearDamping=own.drag?.[0]??.18
   // What bounces is fast as well: it never passes through a board.
   if(own.bounce){cfg.mRestitution=own.bounce;cfg.mMotionQuality=J.EMotionQuality_LinearCast}
   if(type===J.EMotionType_Dynamic){
     cfg.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia
     cfg.mMassPropertiesOverride.mMass=mass;if(own.inertia)cfg.mInertiaMultiplier=own.inertia
   }
   const b=bodies.CreateBody(cfg)
   J.destroy(cfg)
   bodies.AddBody(b.GetID(),type===J.EMotionType_Static?J.EActivation_DontActivate:J.EActivation_Activate)
   all.add(b)
   return b
 }
 function remove(b){
   const id=b.GetID()
   bodies.RemoveBody(id);bodies.DestroyBody(id);all.delete(b)
 }
 if(!grounds[course]){
   const cfg=new J.HeightFieldShapeSettings()
   const {count=256,origin,west=origin,pitch,sample}=stage
   cfg.mSampleCount=count
   cfg.mOffset.Set(west,0,origin);cfg.mScale.Set(pitch,1,pitch)
   const samples=cfg.mHeightSamples
   samples.reserve(count*count)
   for(let j=0;j<count;j++)for(let i=0;i<count;i++)samples.push_back(sample(i*pitch+west,j*pitch+origin))
   const result=cfg.Create()
   if(!result.IsValid())throw Error('Invalid course terrain')
   grounds[course]=result.Get();grounds[course].AddRef()
   result.Clear();J.destroy(cfg)
 }
 create(grounds[course],0,0,0,J.EMotionType_Static)
 // Decks with room below: the ground passes under them.
 for(const {x,y,z,half,turn,pitch} of stage.slabs){
   tmp.Set(...half)
   const b=create(new J.BoxShape(tmp,.02),x,y,z,J.EMotionType_Static),[s,c,u,v]=[sin(turn/2),cos(turn/2),sin(pitch/2),cos(pitch/2)]
   pos.Set(x,y,z);rot.Set(c*u,s*v,-s*u,c*v)
   bodies.SetPositionAndRotation(b.GetID(),pos,rot,J.EActivation_DontActivate)
 }
 const gates=(stage.gates??[]).map(half=>{tmp.Set(...half);return create(new J.BoxShape(tmp,.02),0,stage.low-40,0,J.EMotionType_Kinematic)})
 // Where gate i is after the next step.
 function gate(i,x,y,z,dt){const b=gates[i];pos.Set(x,y,z);rot.Set(0,0,0,1);if(distance(xyz(b.GetPosition()),[x,y,z])>3)bodies.SetPositionAndRotation(b.GetID(),pos,rot,J.EActivation_Activate);else bodies.MoveKinematic(b.GetID(),pos,rot,dt)}
 function spawn(o){
   let shape
   if(o.kind==='book'){
     tmp.Set(o.w,o.h,o.d);shape=new J.BoxShape(tmp,.025)
   }else if(o.kind==='fruit')shape=new J.SphereShape(o.r)
   else shape=new J.CylinderShape(o.h,o.r,.015)
   return create(shape,o.x,o.y,o.z,J.EMotionType_Dynamic,o.mass,o.kind==='pencil'?Math.PI/2:0,o)
 }
 const loose=stage.items.map(spawn),lain=stage.items.map(()=>0)
 const breadth=o=>o.w?hypot(o.w,o.d):o.r
 // Something that was left where drivers arrive goes home, once there is room for it.
 // Thin books lie in a pile and stay.
 function tidy(o,i,x,y,z,b,drivers,dt){
   if(o.kind==='book'&&o.h<.5||!atStart(course,x,z,breadth(o))||hypot(x-o.x,z-o.z)<1.2)return lain[i]=0
   const v=b.GetLinearVelocity()
   lain[i]=hypot(v.GetX(),v.GetY(),v.GetZ())<.4?lain[i]+dt:0
   if(lain[i]<LINGER)return
   for(const s of drivers)if(s.state&&hypot(s.state[1]-o.x,s.state[2]-o.z)<breadth(o)+3)return
   if(loose.some((c,k)=>k!==i&&distance(xyz(c.GetPosition()),[o.x,o.y,o.z])<(breadth(o)+breadth(stage.items[k]))*.7&&stage.items[k].h!==.1175))return
   lain[i]=0;remove(b);loose[i]=spawn(o)
 }
 function step(drivers,dt){
   for(const [s,b] of cars)if(!drivers.has(s)||airborne(s)||!s.state||shapes.get(s)!==s.state[18]){remove(b);cars.delete(s)}
   for(const s of drivers){
     if(airborne(s)||!s.state||(!cars.has(s)&&cars.size>=64))continue
     const a=s.state
     let b=cars.get(s)
     if(!b){
       // As wide and as long as the vehicle that the drivers see.
       const {w,front,rear}=outline(fleet[a[18]])
       tmp.Set(w,tall(a[18]),(front+rear)/2)
       b=create(new J.BoxShape(tmp,.09),a[1],a[7]+lift(a[18]),a[2],J.EMotionType_Kinematic)
       cars.set(s,b);shapes.set(s,a[18])
     }
     const q=a.slice(8,12),norm=hypot(...q)
     if(norm<.9||norm>1.1)continue
     rot.Set(...q.map(v=>v/norm))
     pos.Set(a[1],a[7]+lift(a[18]),a[2])
     const d=distance(xyz(b.GetPosition()),[a[1],a[7]+lift(a[18]),a[2]])
     if(d>1.5)bodies.SetPositionAndRotation(b.GetID(),pos,rot,J.EActivation_Activate)
     bodies.MoveKinematic(b.GetID(),pos,rot,max(dt,d/16))
   }
   world.Step(dt,2)
   loose.forEach((b,i)=>{
     const [x,y,z]=xyz(b.GetPosition())
     if(stage.outside(x,z)||y<(stage.low??-2)||y>(stage.low??0)+25||!Number.isFinite(x+y+z)){
       remove(b);loose[i]=spawn(stage.items[i]);lain[i]=0
     }else if(typeof course==='number')tidy(stage.items[i],i,x,y,z,b,drivers,dt)
   })
 }
 function snapshot(){
   return loose.map(b=>{
     const q=b.GetRotation()
     return [...xyz(b.GetPosition()),...xyz(q),q.GetW()].map(round)
   })
 }
 // A pull on a thing for the next step, newtons, where the line hangs.
 function push(i,x,y,z){const b=loose[i];tmp.Set(x,y,z);bodies.ActivateBody(b.GetID());b.AddForce(tmp)}
 return {step,snapshot,push,gate,home(i){remove(loose[i]);loose[i]=spawn(stage.items[i])},row:i=>{const b=loose[i],q=b?.GetRotation();return b&&[...xyz(b.GetPosition()),...xyz(q),q.GetW()]},items:stage.items,dispose(){
   for(const b of all)remove(b)
   for(const obj of [tmp,pos,rot,world])J.destroy(obj)
   leave()
 }}
}
export {kitchenWorld}

// One independent authority per room. Link endpoints are always server
// driver IDs or predefined anchors. A client cannot submit forces or poses
// for a prop or another driver.
export function sharedRoom(room){
 let physics=null,epoch=0,links=[],requests=[],tick=0,prev=[],sag=0,roll=0,v=0,w=0
 const drivers=room.drivers,settled=new Map()
 const driver=id=>[...drivers].find(s=>s.id===id)
 const involved=(l,s)=>l.a===s.id||l.b===s.id
 const busy=s=>links.some(l=>involved(l,s))
 const notice=(s,text)=>send(s,{notice:text})
 // A driver starts or ends a trial. Others are told with every broadcast.
 function trial(s,on){
   if(on&&!s.trial)release(s)
   s.trial=on
 }
 function release(s){
   links=links.filter(l=>!involved(l,s))
   requests=requests.filter(l=>!involved(l,s))
 }
 function reset(dispose=false){
   const generation=++epoch
   physics?.dispose();physics=null;links=[];requests=[];prev=[]
   sag=roll=v=w=tick=0;settled.clear()
   if(!dispose&&stages[room.course])kitchenWorld(room.course).then(next=>{
     if(epoch!==generation)next.dispose()
     else physics=next
   }).catch(e=>console.error('Course physics unavailable',e))
 }
 function anchor(index){
   const [x,z]=anchors[room.course][index]
   return [x,(room.course===4?yardHeight(x,z):room.course===3?0:room.course===2?playHeight(x,z):room.course?fixed(x,z):rockLevels[index])+.8,z]
 }
 function connect(s,b,index){
   // Between two vehicles it runs from the nearest end to the nearest end.
   const rear=!!b&&closer(s,bodyPos(b)),tail=!!b&&closer(b,hook(s.state,rear)),p=hook(s.state,rear),q=b?hook(b.state,tail):anchor(index)
   const length=distance(p,q)
   if(length>35||length<1)return notice(s,length<1?'Too close to the hook. Move back a little':'Too far from the hook. Move closer')
   release(s)
   if(b)release(b)
   links.push({a:s.id,b:b?.id||0,index,rear,tail,length,rate:0})
 }
 // ---- The tow line on things ---------------------------------------------------------------
 // A link to one has the index -10 less its number: from 0 the Kitchen's jobs (roamwork.js), from 100 the loose things of the course.
 const thing=l=>-10-l.index
 function spot(k,at){
   if(k<100)return room.roam?.work?.spot(k,at)??null
   const row=physics?.row(k-100);if(!row)return null
   const o=turned(at??[0,0,0],row.slice(3));return [row[0]+o[0],row[1]+o[1],row[2]+o[2]]
 }
 function side(k,p){
   if(k<100)return room.roam?.work?.side(k,p)??null
   const g=physics?.items[k-100],row=physics?.row(k-100);if(!g)return null
   const d=turned([p[0]-row[0],p[1]-row[1],p[2]-row[2]],[-row[3],-row[4],-row[5],row[6]]),t=min(1,1/max(abs(d[0])/(g.w??g.r),abs(d[1])/(g.h??g.r),abs(d[2])/(g.d??g.r),.01))
   return d.map(v=>v*t)
 }
 // The nose or the tail, whichever is nearer.
 const ends=s=>[hook(s.state),hook(s.state,true)],closer=(s,p)=>{const [a,b]=ends(s);return distance(b,p)<distance(a,p)}
 const SNAPS=4 // metres of stretch, as in Unreal for what another computer moves
 function hookOn(s,k){
   const middle=spot(k);if(!middle)return
   const rear=closer(s,middle),p=hook(s.state,rear),at=side(k,p),q=spot(k,at),length=distance(p,q)
   if(length>(k<100?reachOf(k):REACH)+1.5)return notice(s,'Too far from the hook. Move closer')
   if(links.some(l=>l.index===-10-k))return notice(s,'Somebody has that on the line')
   release(s);links.push({a:s.id,b:0,index:-10-k,at,rear,length:max(1,length),rate:0})
 }
 const holds=k=>links.some(l=>l.index===-10-k)
 function action(s,packet){
   const {action,target}=packet
   if(action==='reset'&&Date.now()-(room.lastReset||0)<2000)return
   if(action==='release')return release(s)
   if(action==='reset'&&s===drivers.values().next().value){
     room.lastReset=Date.now();reset();room.revision++
     for(const d of drivers)d.state=null
     return true
   }
   if(parked(s))return
   const link=links.find(l=>l.a===s.id)
   if(action==='reel'&&link&&[-1,0,1].includes(packet.rate)){
     link.rate=packet.rate;link.until=Date.now()+420
     return
   }
   if(airborne(s)){
     if(action==='magnet'&&link?.index===-2){
       link.on=!link.on
       if(!link.on)link.b=0
     }
     return
   }
   // Who has something on the line may take the next thing instead.
   if(busy(s)&&!(action==='hook'&&link))return
   if(action==='anchor'&&Number.isInteger(target)&&target>=0&&target<anchors[room.course].length)return connect(s,null,target)
   if(action==='hook'&&Number.isInteger(target)&&target<0&&!room.race)return hookOn(s,-1-target)
   const other=driver(target)
   if(airborne(other)||!other||s===other||parked(other)||busy(other))return
   if(other.trial){
     if(action==='ask')notice(s,(other.name||'Driver '+other.id)+' is in a trial. Try again after the run')
     return
   }
   // In free roam the line goes to a friend without asking. Whoever does not want it lets go.
   if(action==='hook'&&!room.race){if(distance(bodyPos(s),bodyPos(other))<REACH+4){connect(s,other);if(busy(s))notice(other,(s.name||'Driver '+s.id)+' has you on the line')}return}
   if(action==='ask'){
     if(distance(bodyPos(s),bodyPos(other))>32)return notice(s,'Move closer to that truck')
     if(requests.some(l=>involved(l,s)||involved(l,other)))return
     requests.push({a:s.id,b:target,until:Date.now()+20000})
     notice(other,(s.name||'Driver '+s.id)+' offers a tow · Open Rescue')
   }
   if(action==='accept'&&requests.some(l=>l.a===target&&l.b===s.id&&l.until>Date.now()))connect(other,s)
 }
 function advance(dt){
   if(physics){
     // Drivers in a trial have the toys to themselves, see rescue.js.
     try{physics.step(new Set([...drivers,...room.race?.cars??[]].filter(s=>!s.trial)),dt)}
     catch(e){console.error('Shared prop simulation stopped',e);physics.dispose();physics=null;tick=0}
   }
   let load=0,tilt=0
   if(room.course===1)for(const s of drivers){
     if(!s.state||airborne(s))continue
     const [x,y,z]=bodyPos(s)
     if(abs(x)>2||z< -19||z> -3||y>4.9||y<deck(z))continue
     const weight=s.mass/3.42*(span(z)+.34*ramp(z))
     load+=weight;tilt+=x*weight
   }
   v+=(min(.65,.33*load)-sag)*52*dt-v*6*dt
   w+=(clamp(tilt*.12,-.22,.22)-roll)*46*dt-w*5*dt
   sag+=v*dt;roll+=w*dt
   requests=requests.filter(l=>l.until>Date.now()&&!parked(driver(l.a))&&!parked(driver(l.b)))
   for(const s of drivers)if(hoist(s)&&!parked(s)&&!busy(s)){
     links.push({a:s.id,b:0,index:-2,length:2.5,rate:0,on:false,hoist:createHoist()})
   }
   links=links.filter(l=>{
     const a=driver(l.a),b=driver(l.b)
     if(parked(a))return false
     if(l.index===-2){
       if(!hoist(a))return false
       if(Date.now()>l.until)l.rate=0
       l.length=clamp(l.length+l.rate*3.2*dt,.75,12)
       const [x,y,z]=bodyPos(a),p=[x,y-.74,z]
       const motion=s=>[s.state[5],s.state[53]||0,s.state[6]]
       const roof=s=>[s.state[1],s.state[7]+(fleet[s.state[18]].roof??.86),s.state[2]]
       const h=l.hoist
       let target=b
       if(!target){
         const ground=(u,v,w)=>(room.course===1?fixed(x+u,z+w,p[1]+v+.5):room.course===2?playHeight(x+u,z+w,p[1]+v+.5):a.state[12])+.02-p[1]
         swing(h,motion(a),l.length,ground,dt)
       }
       const tip=p.map((n,i)=>n+h.r[i])
       if(l.on&&!target){
         let reach=1.3
         for(const s of drivers){
           if(parked(s)||s.trial||airborne(s)||busy(s)||p[1]<s.state[7]+1.15)continue
           const d=distance(tip,roof(s))
           if(d<reach){target=s;reach=d}
         }
         if(target){
           l.b=target.id
           requests=requests.filter(r=>!involved(r,target))
           notice(target,'Magnet attached · T or RB to detach')
         }
       }
       if(l.b&&(parked(target)||airborne(target)||distance(p,roof(target))>l.length+5)){
         l.b=0;l.on=false;target=null
       }
       if(target)carry(h,motion(a),roof(target).map((n,i)=>n-p[i]),motion(target),dt)
       const q=target?roof(target):tip
       l.data=[a.id,l.b,-2,l.length,...p,...q,0,0,0,0,+l.on,a.state[5],a.state[6]].map(round)
       return true
     }
     if(airborne(a)||(l.b&&(parked(b)||airborne(b))))return false
     const p=hook(a.state,!!l.rear),q=l.index<=-10?spot(thing(l),l.at):b?hook(b.state,l.tail):anchor(l.index)
     if(!q)return false
     const d=distance(p,q)
     if(d>40||d-l.length>9)return false
     // Run into the end of it at speed, and it snaps.
     l.over=d-l.length>SNAPS&&(b||l.index<=-10)?(l.over??0)+dt:0
     if(l.over>.12){for(const s of [a,b])if(s)notice(s,'The twine snapped');return false}
     if(Date.now()>l.until)l.rate=0
     l.length=clamp(l.length+l.rate*3.2*dt,1,b||l.index<=-10?max(18,l.length):35)
     const delta=q.map((n,i)=>(n-p[i])/max(.01,d))
     const rel=delta[0]*((b?.state[5]||0)-a.state[5])+delta[2]*((b?.state[6]||0)-a.state[6])
     // Twine on a thing is firmer than the winch: the cars are quick, and it should hold, not stretch.
     const on=l.index<=-10,force=d<=l.length?0:clamp((d-l.length)*(on?80:32)+rel*(on?11:6),0,on?110:pullOf(fleet[a.state[18]],a.state[b?36:35]))
     if(l.index<=-10&&force){const k=thing(l),f=delta.map(v=>-v*force);k<100?room.roam?.work?.push(k,...f):physics?.push(k-100,...f)}
     l.data=[l.a,l.b,l.index,l.length,...p,...q,force,...delta,+!!l.rear,+!!l.tail].map(round)
     return true
   })
 }
 function settle(s,rows){
   if(!Array.isArray(rows)||rows.length>8||!rows.every(validRow))return
   for(const row of rows)settled.set(row[0],row)
   for(const d of drivers)if(d!==s)send(d,{props:rows,revision:room.revision})
 }
 // A driver who joins late sees the course as the others left it.
 function welcome(s){
   if(settled.size)send(s,{props:[...settled.values()],revision:room.revision})
 }
 function broadcast(){
   const objects=physics?.snapshot()||[]
   const changed=[]
   objects.forEach((row,i)=>{
     if(!prev[i]||row.some((n,k)=>prev[i][k]!==n))changed.push([i,...row])
   })
   prev=objects
   const info={world:true,revision:room.revision,bridge:[round(sag),round(roll)],links:links.map(l=>l.data).filter(Boolean),requests:requests.map(l=>[l.a,l.b])}
   const trials=[...drivers].filter(s=>s.trial).map(s=>s.id)
   if(trials.length)info.trials=trials
   const delta=JSON.stringify({...info,objects:changed})
   for(const s of drivers){
     if(s.readyState!==1||s.bufferedAmount){s.full=true;continue}
     if(s.full||tick%120===0)send(s,{...info,full:true,objects:objects.map((row,i)=>[i,...row])})
     else s.send(delta)
     s.full=false
   }
   tick++
 }
 reset()
 return {release,trial,reset,action,advance,broadcast,settle,welcome,holds}
}
export function updateTruck(s,a){
 const key=a.slice(17,44).join(',')
 if(s.key!==key){
   s.key=key
   s.mass=a[17]===2?4:fleet[a[17]].body==='plane'?1.2:tune(fleet[a[17]],a.slice(18,44)).mass
 }
 s.lastUpdate=Date.now()
 s.state=[s.id,...a]
}
