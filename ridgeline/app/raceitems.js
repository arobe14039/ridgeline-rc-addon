// Race items in the browser: boxes, cogs, boost pads, traps and everything that
// moves on the road, what they do to the cars on screen, and the button that uses
// them. The room server decides all of it, see items.js. What this driver does
// shows at once, without waiting for the answer.
import * as T from 'three'
import {KINDS,OPEN,THROW,TRAIL,LAST,traps,safeZone,boxes,cogs} from './items.js'
import {REACHES,wildReach,bodyOf,gapOf} from './strikes.js'
import {tracks,Tracker} from './race.js'
import {raceCourse} from './racecourses.js'
import {AIR_KINDS,airBoxes,itemOf} from './skyitems.js'
import {createEffects,tumble} from './effects.js'
import {HAZARDS,hazards,hazardAt,nearest} from './hazards.js'
import {pads,PAD} from './kart.js'
import {crate,cog,peel,marbles,spring,mouse,vacuum,band,shell,breathe,jet,pictures,boostPad,dart,balloons,lifter,orange,mower,tumbleweed,robot,warning} from './itemmodels.js'
import {CLOCK,createDelay} from './clock.js'
import {createRaceFx,SPARKS,SMOKE,DUST} from './racefx.js'
import {createKicks,floorOf} from './kickup.js'
const {sin,cos,min,max,abs,hypot,exp,floor,random,PI,atan2}=Math,V=T.Vector3
const $=id=>document.getElementById(id)
const ease=(dt,k)=>1-exp(-dt*k),clamp=(x,l,h)=>max(l,min(h,x))
const drops={peel,marbles,cushion:spring,balloons},movers={mouse,vacuum,band,dart}
// What crosses the race tracks by itself. A track adds its own in
// `scene.userData.roamers={kind:group=>model}`: made for a place at the origin, facing
// -z the way it goes, with `go(time,side,speed,at)` to move its parts, `at` as in
// hazardAt. Its `hazardKinds` hold the sound and the picture on the board.
const roamers={orange,mower,tumbleweed,robot}
// What each one sounds like: a running sound, how fast it is played, how loud and how far.
const voices={orange:['roll-wood',.62,.5,34],mower:['brushed',.55,.34,44],tumbleweed:['roll-grass',1.25,.5,30],robot:['clockwork',.8,.55,38]}
// These have no sound of their own.
const voice={dart:'throw',balloons:'throw'}
// The sound of a car that this hits.
const hits={peel:'slip',marbles:'marbles',cushion:'spring',mouse:'hit',band:'twang',zapper:'zapper',vacuum:'gulp',monster:'squash',squash:'squash',rocket:'hit',horn:'hit',dart:'hit',balloons:'pop',orange:'hit',mower:'hit',tumbleweed:'hit',robot:'hit'}
const self=['lipo','nitro','wrap','monster','rocket']
// Each cog in a row rings a little higher.
const scale=[0,2,4,5,7,9,11,12,14,16]
// `me` and `name` say who is who, `height` finds the ground, `keys` names the
// buttons, `kart` is how this player's car drives.
export function createRaceItems({send,lead,sound,height,card,me,name,keys,kart,ownIndex}){
 const root=new T.Group(),fx=createEffects(),show=createRaceFx(height),throwUp=createKicks(show),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new V(),n=new V(),up=new V(0,1,0),size=new V(),hue=new T.Color()
 let state={gone:[],cogs:[],cars:{}},course=-1,air=false,spots=[],wheels=[],box=null,strips=null,clock=0,laid=new Map(),moving=new Map(),delay=createDelay(),pools={}
 let held=null,spare=null,openUntil=0,spareUntil=0,spentUntil=0,pressed=null,shownAt=0,lineUntil=0,hunter='',beep=0,range=90,taught=false
 root.name='race-items';root.add(show.object)

 // ---- Boxes, cogs and boost pads ------------------------------------------------------
 function crates(){
   if(box)return
   const many=(g,mat,count,cast=true)=>{const o=new T.InstancedMesh(g,mat,count);o.count=0;o.frustumCulled=false;o.castShadow=cast;o.receiveShadow=false;root.add(o);return o}
   const spot=document.createElement('canvas');spot.width=spot.height=64
   const c=spot.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(10,8,6,.62)');g.addColorStop(1,'rgba(10,8,6,0)');c.fillStyle=g;c.fillRect(0,0,64,64)
   const a=crate(),w=cog(),BOXES=64,COGS=96
   show.ready()
   box={body:many(a.body,a.skin,BOXES),
     // A soft patch below shows how high it floats, also without shadows.
     patch:many(new T.PlaneGeometry(1.7,1.7).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(spot),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),BOXES,false),
     cog:many(w.shape,w.gold,COGS),
     lift:many(lifter(),new T.MeshStandardMaterial({roughness:.22,envMapIntensity:.9}),BOXES)}
   box.body.instanceColor=new T.InstancedBufferAttribute(new Float32Array(BOXES*3).fill(1),3)
 }
 function place(next,scene){
   course=next
   spots=((air?airBoxes:boxes)[course]??[]).map((b,i)=>({...b,y:b.y??height(b.x,b.z),turn:i*2.4,grown:1,until:0}))
   wheels=(air?[]:cogs[course]??[]).map((b,i)=>({...b,y:b.y??height(b.x,b.z),turn:i*.35,grown:1,until:0}))
   if(wild)root.remove(wild.group)
   wild=null
   if(!air&&hazards[course]?.length){
     const group=new T.Group(),list=hazards[course].map(h=>{const [loop,rate,loud,reach]=voices[h.kind]??h.voice??['roll-wood',.8,0,30];return {h,o:(roamers[h.kind]??scene.userData.roamers[h.kind])(group),at:{},puff:0,loud,voice:{x:h.p.x,z:h.p.z,loop,rate,reach,level:0}}}),seen=[]
     root.add(group)
     for(const {h} of list){
       if(h.board===false||seen.some(d=>abs(d-h.distance)<30))continue
       seen.push(h.distance)
       // A board on each side, early enough to choose a line.
       for(const s of [-1,1]){const g=boardPlace(h,s),o=warning(group,h.kind,h.sign);o.position.set(g.x,max(height(g.x,g.z),g.y)-.2,g.z);o.rotation.y=g.a}
     }
     wild={group,list,from:null,time:0}
   }
   if(strips){root.remove(strips);for(const o of strips.children)o.geometry.dispose()}
   strips=new T.Group();root.add(strips)
   for(const p of air?[]:pads[course]??[]){
     const y=p.y===undefined?height(p.x,p.z):p.y-1,c=cos(p.a),s=sin(p.a)
     const o=boostPad(strips,PAD.wide*2,PAD.long*2,(u,w)=>clamp(height(p.x+u*c+w*s,p.z-u*s+w*c,y+.8)-y,-.5,.5))
     o.position.set(p.x,y+.035,p.z);o.rotation.y=p.a
   }
 }
 const cards=[0xe8662a,0xe0b23a,0x2f7f95,0xc23b2e,0x4a6f9e]
 function opened(b){
   b.grown=0
   const p=v.set(b.x,b.y+.9,b.z)
   show.puffs(p,4,{size:.6,force:1.6,alpha:.4});show.sparks(p,5,{force:3,nuts:3})
 }
 function gathered(w){w.grown=0;show.add('glow',v.set(w.x,w.y+.9,w.z),{size:.9,life:.18,tint:0xffd98a,glow:.8,alpha:.7});show.sparks(v,3,{force:2.2,tint:0xffd070})}
 // The car touches it here first, and the server agrees a moment later.
 function touch(){
   if(!own)return
   for(const [list,reach] of [[boxed?spots:[],1.5],[wheels,1.3]])for(const b of list){
     if(b.grown<1||b.until>clock||(air?hypot(b.x-own.x,b.y-own.y,b.z-own.z)>1.75:abs(b.x-own.x)>reach||abs(b.y+.5-own.y)>1.6||hypot(b.x-own.x,b.z-own.z)>reach))continue
     b.until=clock+.7;b.mine=clock
     if(list===spots){opened(b);sound.item?.('box',.9,0);kick(.35,.6,.12)}else{gathered(b);ring()}
   }
 }
 let rung=0,rungAt=0
 function ring(){
   if(clock-rungAt>1.3)rung=min(6,kart.cogs)
   rungAt=clock;sound.item?.('cog',.5,0,2**(scale[min(scale.length-1,rung++)]/12))
   const el=$('raceCogs');el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')
 }
 let boxed=true,kick=()=>{}
 function drawBoxes(dt,eye){
   const gone=new Set(state.gone)
   let count=0
   if(boxed)spots.forEach((b,i)=>{
     if(gone.has(i)||b.until>clock)b.grown=0
     else b.grown=min(1,b.grown+dt*4.5)
     if(!b.grown||hypot(b.x-eye.x,b.z-eye.z)>(air?range*1.5:range))return
     // In the air its place is the middle of the box, which hangs from a balloon.
     const g=b.grown,s=g*(2-g),y=b.y+(air?.16*sin(clock*1.3+b.turn)-.77:.18+.07*sin(clock*2+b.turn))
     m.compose(v.set(b.x,y,b.z),q.setFromAxisAngle(up,clock*.9+b.turn),size.setScalar(s))
     box.body.setMatrixAt(count,m)
     box.body.setColorAt(count,hue.setHex(cards[(i+floor(i/5))%cards.length]))
     if(air){box.lift.setMatrixAt(count,m);box.lift.setColorAt(count++,hue);return}
     m.makeTranslation(b.x,b.y+.04,b.z);box.patch.setMatrixAt(count++,m)
   })
   ;(air?box.patch:box.lift).visible=false
   for(const o of [box.body,air?box.lift:box.patch]){o.count=count;o.visible=count>0;o.instanceMatrix.needsUpdate=true}
   box.body.instanceColor.needsUpdate=true;if(box.lift.instanceColor)box.lift.instanceColor.needsUpdate=true
   const away=new Set(state.cogs);count=0
   wheels.forEach((w,i)=>{
     if(away.has(i)||w.until>clock)w.grown=0
     else w.grown=min(1,w.grown+dt*4)
     if(!w.grown||hypot(w.x-eye.x,w.z-eye.z)>range*.9||count>=96)return
     m.compose(v.set(w.x,w.y+.06*sin(clock*3+w.turn),w.z),q.setFromAxisAngle(up,clock*2.2+w.turn),size.setScalar(w.grown))
     box.cog.setMatrixAt(count++,m)
   })
   box.cog.count=count;box.cog.visible=count>0;box.cog.instanceMatrix.needsUpdate=true
 }

 // ---- Things on the road ----------------------------------------------------------
 const take=(kind,make)=>{const o=pools[kind]?.pop()??make(root);o.visible=true;return o}
 const give=(kind,o)=>{o.visible=false;(pools[kind]??=[]).push(o)}
 // Which way is up at this place, over about the size of the thing.
 function slope(x,z,y,a){
   const d=.6,f=(u,w)=>height(x+u,z+w,y+.8)
   n.set(f(-d,0)-f(d,0),2*d,f(0,-d)-f(0,d))
   if(n.y<max(abs(n.x),abs(n.z)))n.set(0,1,0)
   return q.setFromUnitVectors(up,n.normalize()).multiply(new T.Quaternion().setFromAxisAngle(up,a))
 }
 function lay([id,kind,x,y,z,a,from,by]){
   const ground=y??height(x,z),c=cos(a),s=sin(a)
   // A post or a ledge beside the road must not lift one end of it.
   const under=(u,w)=>clamp(height(x+u*c+w*s,z-u*s+w*c,ground+.8)-ground,-.6,.6)
   const o=take(kind,drops[kind])
   if(kind==='balloons')o.rotation.set(0,a,0)
   else if(kind==='marbles'){o.rotation.set(0,a,0);o.settle(under)}
   else o.quaternion.copy(slope(x,z,ground,a))
   const thrower=from&&where(from)
   laid.set(id,{o,kind,by,age:0,x,y:ground,z,turn:o.quaternion.clone(),span:thrower?THROW/1000:.35,from:thrower?thrower.clone():null})
   o.position.set(x,ground,z)
   if(!thrower)show.puffs(o.position,3,{size:.45,force:1.2,life:.35})
 }
 function lift(id){const d=laid.get(id);laid.delete(id);d.o.visible=true;d.o.scale.setScalar(1);give(d.kind,d.o)}
 function drive(dt){
   for(const d of laid.values()){
     d.o.visible=!(d.until>clock)
     d.o.tick?.(clock+d.x)
     // Balloons turn and bob in the air.
     if(d.kind==='balloons'&&d.age>=d.span){d.o.rotation.y+=dt*.5;d.o.position.y=d.y+.2*sin(clock*1.6+d.x)}
     if(d.age>=d.span)continue
     d.age+=dt
     const t=min(1,d.age/d.span)
     d.o.scale.setScalar(.4+.6*min(1,t*1.6))
     if(d.from){
       // Tumbles through the air to where it lands.
       d.o.position.set(d.from.x+(d.x-d.from.x)*t,d.from.y+(d.y-d.from.y)*t+9*t*(1-t),d.from.z+(d.z-d.from.z)*t)
       d.o.quaternion.copy(d.turn).multiply(q.setFromAxisAngle(n.set(1,0,0),-(1-t)*2*PI))
       if(t===1)show.puffs(d.o.position,3,{size:.5,force:1.6})
     }else d.o.position.y=d.y+1.5*t*(1-t)
   }
   for(const [id,k] of moving){
     const [,kind,x,y,z,a,prey]=k.row,o=k.o,ground=y??height(x,z)
     const go=k.fresh?1:ease(dt,16),was=v.copy(o.position)
     o.visible=!(k.until>clock);k.old+=dt
     ;(k.was??=new V()).copy(k.fresh?k.o.position.set(x+k.vx*k.age,ground,z+k.vz*k.age):was)
     // On at its own speed, and only what it is off by is smoothed: a fast shot would trail.
     if(!k.fresh){o.position.x+=k.vx*dt;o.position.z+=k.vz*dt}
     k.age=min(.4,k.age+dt)
     o.position.x+=(x+k.vx*k.age-o.position.x)*go;o.position.z+=(z+k.vz*k.age-o.position.z)*go;o.position.y+=(ground-o.position.y)*(k.fresh?1:ease(dt,20))
     if(kind==='dart'){
       // Nose along its way, rocking a little on its wings.
       o.rotation.set(clamp((o.position.y-was.y)/max(.1,hypot(o.position.x-was.x,o.position.z-was.z)),-.6,.6),a,.22*sin(clock*7),'YXZ')
     }else if(kind==='band')o.rotation.y=a
     else o.quaternion.slerp(slope(o.position.x,o.position.z,ground,a),k.fresh?1:ease(dt,12))
     k.speed=was.distanceTo(o.position)/max(.001,dt);k.fresh=false
     o.move?.(dt,k.speed,prey>0)
     if((k.puff=(k.puff??0)-dt)<0){
       k.puff=.09
       show.add('puff',o.position.clone().setY(o.position.y+.15),{size:kind==='vacuum'?.6:kind==='dart'?.22:.35,grow:1,life:.45,alpha:.35,tint:kind==='dart'?0xf4f6f8:DUST,v:[0,.3,0],turn:random()*6})
     }
   }
 }

 // ---- What crosses the road by itself ----------------------------------------------
 // Its place follows from the time alone. The server says how long it has been.
 let wild=null
 function roam(dt){
   if(!wild)return
   wild.group.visible=boxed
   if(!boxed)return
   if(wild.from!==null){const t=performance.now()/1000-wild.from,off=t-wild.time;wild.time+=abs(off)>.5?off:dt+(off-dt)*ease(dt,3)}
   // So that the scenery can warn of what is on its way.
   if(root.parent)root.parent.userData.roam=wild.time
   for(const w of wild.list){
     const {h,o}=w,at=hazardAt(h,wild.time,w.at),far=hypot(at.x-eyes.position.x,at.z-eyes.position.z)-h.long,still=h.move==='burst'
     o.visible=(at.here||still)&&far<range*1.6
     // Loudest at full speed, silent while it turns round or waits for the wind.
     w.voice.x=at.x;w.voice.z=at.z;w.voice.level=at.here?w.loud*(still?1:min(1,at.pace/6))*(1-min(.7,at.up*.4)):0
     if(!o.visible){w.seen=false;continue}
     o.position.set(at.x,at.y+at.up,at.z)
     // An orange rolls back the way it came. The others turn round at the edge.
     const fixed=still||h.move==='swing'||h.turns===false,way=fixed?1:Math.sign(at.speed||1),a=fixed?atan2(at.p.dz,-at.p.dx):atan2(-at.dx,-at.dz)
     const turned=slope(at.x,at.z,at.y,a)
     w.seen?o.quaternion.slerp(turned,ease(dt,6)):o.quaternion.copy(turned);w.seen=true
     o.go(wild.time,at.side*way,at.pace,at)
     if((w.puff-=dt)<0&&at.pace>1&&far<70&&h.dusty!==false){
       w.puff=h.kind==='tumbleweed'?.12:.16
       if(at.up<.3)show.add('puff',v.set(at.x-at.dx*.8,at.y+.15,at.z-at.dz*.8),{size:.45,grow:1.3,life:.5,alpha:.3,tint:h.kind==='mower'?0x7fae5a:DUST,v:[0,.4,0],turn:random()*6})
     }
   }
 }
 // On the last lap the stands throw paper over the road as you come past, once each.
 const thrown=new Map()
 function applaud(stands,last,dt){
   if(!last||!stands){thrown.clear();return}
   for(const s of stands){
     let left=thrown.get(s)
     if(left===undefined){if(hypot(s.x-own.x,s.z-own.z)>40)continue;thrown.set(s,left=1.4)}
     if(left<=0)continue
     // A handful at a time, from anywhere along the bench, for a second.
     const now=left-dt;thrown.set(s,now)
     if(floor(left*9)===floor(now*9))continue
     const u=(random()-.5)*s.w
     show.toss(v.set(s.x+cos(s.yaw)*u,s.y,s.z-sin(s.yaw)*u),sin(s.yaw),cos(s.yaw),range<60?4:9)
   }
 }
 function boardPlace(h,s){
   const track=h.path,p=track[(h.p.i-68+track.length)%track.length],side=s*((s>0?p.right:p.left)+2.6)
   return {x:p.x-p.dz*side,z:p.z+p.dx*side,y:h.level(p,s*(s>0?p.right:p.left)),a:atan2(-p.dx,-p.dz)}
 }

 // ---- Hits ------------------------------------------------------------------------
 // What the driver sees counts: the moment something touches the bodywork on this
 // screen, the car reacts, and the server hears of it. What touches another car bursts
 // at once as well, and that car follows as soon as the server has said so.
 let rest=0,sure=0,telling=0,foretold=[],lastOwn=null,sector=null
 const facing=new V()
 const yawOf=q=>{facing.set(0,0,-1).applyQuaternion(q);return atan2(-facing.x,-facing.z)}
 const foretell=(what,id,kind)=>foretold.push({what,id,kind,until:clock+1.2})
 // True once for news that has been on the screen already.
 function heard(what,id,kind){
   foretold=foretold.filter(f=>f.until>clock)
   const i=foretold.findIndex(f=>f.what===what&&f.id===id&&f.kind===kind)
   if(i>=0)foretold.splice(i,1)
   return i>=0
 }
 function blow(effect,kind,by,...news){
   if(sector?.course!==course)sector={course,path:new Tracker(tracks[course])}
   if(safeZone(course,sector.path.find(own).distance))return false
   send({touch:news})
   if(fx.on('monster')||fx.on('rocket'))return true
   sure=clock+1
   if(effect==='launch'){if(fx.on('launch'))return true;fx.knock(effect);rest=LAST.launch+.4;event(['launch',me(),kind]);foretell('launch',me(),kind)}
   else if(fx.on('wrap')){fx.pop();rest=.9;event(['block',me(),kind,by]);foretell('block',me(),kind)}
   else{fx.knock(effect);rest=LAST[effect]+2.7;event(['hit',me(),kind,by,0]);foretell('hit',me(),kind)}
   return true
 }
 function meet(sim,dt){
   const row=state.cars[me()],at={x:own.x,y:own.y,z:own.z},before=lastOwn&&hypot(at.x-lastOwn.x,at.z-lastOwn.z)<3?lastOwn:at
   lastOwn=at
   if(clock>telling){telling=clock+1.5;send({sees:true})}
   rest=max(0,rest-dt)
   for(const c of Object.values(state.cars))if(c.rest>0)c.rest-=dt
   const body=bodyOf(ownIndex()),yaw=sim.yaw,gap=(from,to=from)=>gapOf(before,at,yaw,body,from,to)
   // Nobody is hit twice, and whoever does a stunt is above it all.
   const free=!(sure>clock&&rest>0)&&!((row?.rest??0)>0),above=!!kart.look[2]
   const others=[]
   for(const [id,o] of peers){
     const c=state.cars[id],p=o.p.position
     if(!o.p.visible||p.distanceToSquared(own)>2500||(c?.rest??0)>0||c?.look?.[2]||(c?.fx?.monster??0)>0||(c?.fx?.rocket??0)>0)continue
     others.push({id,p,yaw:yawOf(o.p.quaternion),body:bodyOf(o.body?.[17])})
   }
   let done=!free
   for(const [id,d] of laid){
     if(d.until>clock||d.from&&d.age<d.span||!(d.kind in REACHES))continue
     const reach=REACHES[d.kind]
     if(!done&&!above&&!(d.by===me()&&d.age<.9)&&abs(own.y-d.y-.5)<1.7&&gap(d)<=reach&&blow(traps[d.kind].effect,d.kind,d.by,'drop',id)){
       done=true;if(traps[d.kind].hits<2||fx.on('monster')||fx.on('rocket'))d.until=clock+.8
       continue
     }
     if(traps[d.kind].hits<2)for(const o of others)if(!(d.by===o.id&&d.age<.9)&&abs(o.p.y-d.y-.5)<1.7&&gapOf(o.p,o.p,o.yaw,o.body,d)<=reach){strikeOther(o,d,d.kind);break}
   }
   for(const [id,k] of moving){
     const [,kind,,,,,hunts,by]=k.row,p=k.o.position
     if(k.until>clock||hunts>0||!(kind in REACHES))continue
     const reach=REACHES[kind],level=q=>abs(q.y-p.y-.4)<1.8
     if(!done&&level(own)&&(by!==me()||kind==='band'&&k.old>.5)&&(kind!=='vacuum'||hunts===-me())&&gap(k.was,p)<=reach){
       // Something held behind the car takes a hit that comes from there.
       if(row?.trail&&kind!=='vacuum'&&(k.was.x-own.x)*sin(yaw)+(k.was.z-own.z)*cos(yaw)>=0){
         send({touch:['mover',id]});sure=clock+.5;rest=.5;done=true;k.until=clock+.8
         event(['guard',me(),kind,by]);foretell('guard',me(),kind);continue
       }
       if(blow({vacuum:'held',mouse:'spin',band:'bump'}[kind],kind,by,'mover',id)){done=true;if(kind!=='vacuum')k.until=clock+.8;continue}
     }
     if(kind!=='vacuum')for(const o of others)if(o.id!==by&&level(o.p)&&gapOf(o.p,o.p,o.yaw,o.body,k.was,p)<=reach){strikeOther(o,k,kind);break}
   }
   if(!done&&wild&&boxed&&wild.from!==null)for(const {h,at:w} of wild.list){
     if(!w.here||abs(own.y-w.y-.5-w.up)>=h.high||abs(own.x-w.x)>9+h.long||abs(own.z-w.z)>9+h.long||gap(nearest(h,w,own.x,own.z))>=wildReach(h))continue
     if(blow(h.effect,h.kind,0,'wild',h.id)){done=true;break}
   }
   if(!done)for(const [id,c] of Object.entries(state.cars)){
     const o=c.trail&&peers.get(+id)
     if(!o||!c.item||abs(o.p.position.y-own.y)>=1.5)continue
     const a=yawOf(o.p.quaternion),p=o.p.position
     if(gap({x:p.x+2.3*sin(a),z:p.z+2.3*cos(a)})<TRAIL&&blow(traps[c.item]?.effect??'bump',c.item,+id,'trail',+id))break
   }
 }
 // Gone from the road for as long as the news takes. Back again if it was a miss.
 function strikeOther(o,thing,kind){
   thing.until=clock+.45
   const p=v.copy(o.p)
   play(hits[kind]??'hit',p);show.puffs(p,7,{size:.75,force:2.6});show.sparks(p,10,{tint:0xffc46a,nuts:3});foretell('burst',o.id,kind)
 }

 // ---- On the cars -------------------------------------------------------------------
 // How far a body reaches, without its antenna.
 const sizes=new WeakMap()
 function extent(rig){
   if(sizes.has(rig))return sizes.get(rig)
   const b=new T.Box3(),inverse=new T.Matrix4()
   rig.p.updateMatrixWorld(true);inverse.copy(rig.p.matrixWorld).invert()
   const thin=o=>{for(let p=o;p&&p!==rig.p;p=p.parent)if(p===rig.whip||p.userData.item)return true;return false}
   rig.p.traverse(o=>{
     if(!o.isMesh||o.isInstancedMesh||!o.visible||thin(o))return
     const at=o.geometry.attributes.position,step=max(1,floor(at.count/150))
     m.multiplyMatrices(inverse,o.matrixWorld)
     for(let i=0;i<at.count;i+=step)b.expandByPoint(v.fromBufferAttribute(at,i).applyMatrix4(m))
   })
   const s={long:max(-b.min.z,b.max.z),front:b.min.z,back:b.max.z,wide:max(-b.min.x,b.max.x),low:b.min.y,high:min(b.max.y,b.min.y+2)}
   sizes.set(rig,s);return s
 }
 function attach(rig,part,make){
   const parts=rig.items??={}
   if(!parts[part]){parts[part]=make(extent(rig));parts[part].userData.item=true}
   return parts[part]
 }
 // Before the car is posed, take off what the last frame added.
 function undress(rig){
   const g=rig.grown
   if(!g)return
   rig.p.position.copy(g.position);rig.p.quaternion.copy(g.quaternion);rig.p.scale.setScalar(1)
   if(g.hub)for(const {mount} of new Set(rig.wheels)){mount.position.y+=g.hub;mount.scale.setScalar(1)}
   rig.grown=null
 }
 const still=new V(),mid=new V(),spin=new T.Quaternion(),turned=new T.Quaternion()
 function dress(rig,id,dt){
   const mine=id===me(),row=state.cars[id],left=mine?fx.left:row?.fx??{},look=mine?kart.look:row?.look??[0,0,0],on=k=>(left[k]??0)>0
   const g=rig.grow??={monster:0,speed:0,small:0,flip:0,did:0,spark:0}
   if(look[2]&&look[2]<5&&!g.did){g.flip=.45;g.stunt=look[2]}
   g.did=look[2];g.flip=max(0,g.flip-dt)
   // A firm spring brings the tires up to size.
   g.speed+=((on('monster')?1:0)-g.monster)*150*dt-g.speed*min(1,21*dt)
   g.monster+=g.speed*dt
   if(abs(g.monster)<.004&&!on('monster'))g.monster=g.speed=0
   g.small+=((on('tiny')?1:0)-g.small)*ease(dt,8)
   const s=extent(rig),t=tumble(left,!!rig.fly,g.small),k=1+(rig.ride?.45:.3)*g.monster,flip=g.flip?1-g.flip/.45:0
   if(g.monster||g.flip||t.yaw||t.pitch||t.roll||t.lift||t.wide!==1||t.high!==1){
     const hub=!rig.ride&&rig.wheels&&g.monster?.42*g.monster*rig.model.radius:0
     rig.grown={hub,position:rig.p.position.clone(),quaternion:rig.p.quaternion.clone()}
     // The wheels grow more than the body and carry it higher.
     if(hub)for(const {mount} of new Set(rig.wheels)){mount.position.y-=hub;mount.scale.setScalar(1+.5*g.monster)}
     // Scaled from where the tires stand, turned about the middle.
     size.set(k*t.wide,k*t.high,k*t.long)
     const middle=(s.low+min(s.high,s.low+1.4))/2*size.y
     const turn=flip?2*PI*flip*flip*(3-2*flip):0,kind=g.stunt
     spin.setFromEuler(e.set(t.pitch-(kind===3?turn:0),t.yaw+(kind===4?turn:0),t.roll+(kind===2?turn:kind<3?-turn:0),'YXZ'))
     still.set(0,s.low-s.low*size.y+hub*k*1.9,0)
     mid.set(0,middle,0)
     still.sub(mid).applyQuaternion(spin).add(mid)
     rig.p.position.add(still.applyQuaternion(rig.p.quaternion));rig.p.position.y+=t.lift
     rig.p.quaternion.multiply(spin);rig.p.scale.copy(size)
   }
   const at=(x,y,z)=>v.set(x,y,z).applyMatrix4(m.compose(rig.p.position,rig.p.quaternion,rig.p.scale))
   const tier=clamp(look[0]-1,0,3),strong=on('lipo')||on('rocket')||on('monster'),boost=on('lipo')||on('nitro')||on('rocket')||on('pull')||look[1]>0
   if(boost||rig.items?.jets){
     const jets=attach(rig,'jets',s=>{const p=new T.Group();for(const x of [-.24,.24]){const j=jet(p);j.position.set(x*min(1.2,s.wide*1.4),0,0)}rig.p.add(p);return p})
     jets.visible=boost
     jets.position.set(0,on('rocket')?s.low-.22:s.low+.4*(s.high-s.low),on('rocket')?s.back+.55:s.back-.06)
     if(boost)jets.children.forEach((j,i)=>j.burn(clock+i*.7,on('rocket')?2.2:on('nitro')?1.6:strong?1.4:1,on('nitro')?0x3f8cff:0xff6a1a))
   }
   const wear=(part,on,make)=>{if(on||rig.items?.[part])attach(rig,part,make).visible=on}
   wear('wrap',on('wrap'),s=>shell(rig.p,{long:s.long+.12,wide:s.wide+.1,low:s.low+.12,high:min(s.high,s.low+1.7)+.1}))
   wear('lipo',on('lipo'),s=>{const o=pictures.lipo(rig.p);o.position.set(0,min(s.high,s.low+1.5)-.04,.15);o.rotation.y=PI/2;o.scale.setScalar(.8);return o})
   wear('magnet',on('pull'),s=>{const o=pictures.magnet(rig.p);o.position.set(0,s.low+.45,s.front-.72);o.rotation.x=PI/2;o.scale.setScalar(1.05);return o})
   wear('rocket',on('rocket'),s=>{const o=pictures.rocket(rig.p);o.position.set(0,s.low-.62,.1);o.scale.set(1,1,max(1,s.long*.75));return o})
   wear('horn',(rig.honk??0)>clock,s=>{const o=pictures.horn(rig.p);o.position.set(0,min(s.high,s.low+1.4)-.05,.1);o.scale.setScalar(.65);return o})
   // What it holds behind it.
   const trail=row?.trail?row.item:mine&&pressed?.trail?held:null
   if(rig.fly)for(const kind of ['dart','balloons'])wear('trail-'+kind,kind===trail,s=>{const o=pictures[kind](rig.p);o.position.set(0,(s.low+s.high)/2+(kind==='balloons'?.3:0),s.back+(kind==='balloons'?1.5:1.1));o.scale.setScalar(kind==='balloons'?.55:.75);return o})
   else for(const kind of ['peel','marbles','cushion','mouse','band'])wear('trail-'+kind,kind===trail,s=>{const o=movers[kind]?.(rig.p)??drops[kind](rig.p);o.position.set(0,s.low+.03,s.back+(kind==='marbles'?1.1:1));o.scale.setScalar(kind==='marbles'?.62:kind==='cushion'?.6:.8);return o})
   if(trail)rig.items['trail-'+trail].move?.(dt*.6,4,false)
   // ---- What the wheels throw up
   const place=!rig.fly&&raceCourse(course)
   if(place){
     const {x,y,z}=rig.p.position,was=g.was??={x,y,z,vx:0,vz:0},far=eyes?.position.distanceTo(rig.p.position)??0,f=dt>0?ease(dt,18):0
     if(dt>0&&hypot(x-was.x,z-was.z)<3){was.vx+=((x-was.x)/dt-was.vx)*f;was.vz+=((z-was.z)/dt-was.vz)*f}else was.vx=was.vz=0
     was.x=x;was.z=z
     if(far<80&&dt>0){
       const deep=s.back-.18,sides=rig.ride&&s.wide<.35?[0]:[-s.wide*.82,s.wide*.82],rear=sides.map(w=>at(w,s.low,deep).clone()),nose=still.set(0,0,-1).applyQuaternion(rig.p.quaternion)
       throwUp(rig,rear,{x,z,vx:was.vx,vz:was.vz,dt,nose,ground:height,far,simple:range<60,hard:min(1,(look[0]?.7:0)+(boost?.6:0)),floor:floorOf(course,place,rear[0].x,rear[0].z)})
     }
   }
   // ---- Sparks and smoke
   g.spark-=dt
   if(g.spark>0||rig.p.position.distanceToSquared(eyes?.position??rig.p.position)>3600)return
   g.spark=range<60?.055:.028
   const back=s.back-.15,low=s.low+.1,wide=s.wide*.9,puff=(x,y,z,o)=>show.add('smoke',at(x,y,z),{size:.35,grow:1.7,life:.45,v:[show.off(.4),.35,show.off(.4)],spin:show.off(1),turn:random()*6,alpha:.32,tint:SMOKE,...o})
   if(look[0])for(const x of [-wide,wide]){
     const p=at(x,low,back)
     // Thick smoke off both rear tires.
     puff(x,low,back,{size:.5,grow:2.4,life:.6,alpha:.42})
     if(tier){
       // The color says how strong the boost will be.
       const tint=SPARKS[tier]
       show.add('glow',p,{size:.4+.12*tier+random()*.12,life:.08,tint,glow:.9,alpha:.8})
       show.sparks(p,tier,{force:2.4+.4*tier,tint})
     }
   }
   if(boost){
     if(random()<.4)show.sparks(at(show.off(wide),low+random()*.4,back),1,{force:1.6,tint:on('nitro')?0x9fcaff:0xffc46a})
     if(on('rocket')||on('lipo'))puff(show.off(.2),low,back+1.2,{size:.6,grow:2.2,life:.6})
   }
   if(g.monster>.5)puff(show.off(wide),low,back,{size:.6,tint:DUST})
   if(on('pull')&&random()<.4)show.add('arc',at(show.off(.4),s.low+.5,s.front-1.1),{size:.5,life:.1,tint:0xa9d4ff,glow:.8,turn:random()*6})
   // Radio trouble: small sparks where the aerial stands.
   if(on('tiny')&&random()<.12)show.sparks(at(show.off(.2),s.high,show.off(.4)),2,{force:1.6,tint:0x9fd8ff})
   if(['spin','bump'].some(on))for(const x of [-wide,wide])puff(x,low,back)
 }

 // ---- News from the server -------------------------------------------------------------
 function tell(text,tone='',seconds=2.3){
   lineUntil=clock+seconds
   const el=$('raceNews');el.textContent=text;el.dataset.tone=tone;el.hidden=false
   el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')
 }
 const where=id=>id===me()?own:peers.get(id)?.p.position
 let own=null,peers=new Map(),eyes=null,shake=0
 // Loudness and side for something at p, as the camera hears it.
 function play(clip,p,power=1){
   if(!p||!own)return sound.item?.(clip,power,0)
   const d=p.distanceTo(own),c=eyes?.matrixWorld.elements,x=p.x-(eyes?.position.x??0),z=p.z-(eyes?.position.z??0)
   if(d<75)sound.item?.(clip,power/(1+d*.11),c?.75*(x*c[0]+z*c[2])/max(1,hypot(x,z)):0)
 }
 function flash(kind){const el=$('raceFlash');el.dataset.kind=kind;el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}
 const title=kind=>itemOf(kind)?.name??'tires'
 function event([what,a,b,c,d]){
   const mine=a===me()
   if(what==='box'){
     const s=spots[b];if(!s||mine&&clock-(s.mine??-9)<1.5)return
     opened(s);play('box',v.set(s.x,s.y,s.z),mine?.9:.55)
   }else if(what==='cog'){
     const w=wheels[b];if(!w||mine&&clock-(w.mine??-9)<1.5)return
     gathered(w);if(mine)ring()
   }else if(what==='use'){
     const p=where(a);if(!p)return
     if(!mine||b!==stolen)play(voice[b]??b,p,mine?1:.85)
     else stolen=null
     if(b==='horn'){honk(a,p)}
     else if(b==='zapper'){flash('zap');show.add('arc',[p.x,p.y+1.7,p.z],{size:1.8,life:.16,tint:0x9fd8ff,glow:.8});show.sparks(p,6,{tint:0x9fd8ff})}
     else if(b==='wrap')show.ring(p,3,0xe6f4fa,.3)
     else if(b==='monster')show.puffs(p,7,{size:.8,force:2.6})
   }else if(what==='launch'){
     const p=where(a);play(HAZARDS[b]?.throws??'spring',p)
     if(p)show.puffs(p,6,{size:.7,force:2.2})
     if(mine)shake=max(shake,.12)
   }else if(what==='hit'){
     const p=where(a),clip=hits[b]??'hit',by=c===me()&&!mine,shown=!mine&&heard('burst',a,b)
     if(!shown)play(clip,p);if(p){
       if(!shown)show.puffs(p,mine?5:7,{size:.75,force:2.6})
       if(!shown)show.sparks(p,mine?8:10,{tint:b==='zapper'?0x9fd8ff:0xffc46a,nuts:b==='zapper'?0:3})
       if(b==='zapper')show.add('arc',[p.x,p.y+.8,p.z],{size:1.3,life:.14,tint:0x9fd8ff,glow:.8,turn:show.off(.6)})
       spill(p,d)
     }
     if(mine&&HAZARDS[b]){shake=.35;tell('Watch out for the '+HAZARDS[b].name+'!','bad')}
     else if(mine){shake=.35;tell(!c||c===me()?'You ran into your own '+title(b):b==='squash'||b==='monster'?name(c)+' squashed you':name(c)+'’s '+title(b)+' got you','bad')}
     else if(by){tell(b==='squash'||b==='monster'?'You squashed '+name(a):'Your '+title(b)+' got '+name(a),'good');sound.item?.('ready',.45,0,1.5)}
   }else if(what==='block'){
     const p=where(a);if(p){show.ring(p,3.6,0xe6f4fa);for(let i=0;i<6;i++)show.add('ring',p,{size:.16+random()*.2,life:.45,tint:0xe6f4fa,alpha:.6,v:[show.off(3),1+random()*2,show.off(3)],drag:2})}
     play('pop',p)
     if(mine)tell('Bubble Wrap took the hit','good');else if(c===me())tell(name(a)+'’s Bubble Wrap blocked it')
   }else if(what==='guard'){
     const p=where(a);if(p){show.puffs(p,4,{size:.6});show.sparks(p,8,{nuts:1})}
     play('guard',p)
     if(mine)tell('Blocked the '+title(b),'good')
   }else if(what==='steal'){
     const p=where(a);play('magnet',p,.8);if(p)show.sparks(p,6,{tint:0xa9d4ff})
     const loot=b==='cogs'?'cogs':title(b)
     if(mine)tell('You took '+name(c)+'’s '+loot,'good');else if(c===me()){tell(name(a)+' took your '+loot,'bad');shake=.3}
   }else if(what==='alone'){
     // Nobody to use it on, so it gives a push instead.
     const p=where(a);if(p){play('nitro',p,mine?1:.8);show.puffs(p,4,{size:.6})}
     if(mine){shake=max(shake,.15);tell('Nobody near: boost!','good')}
   }else if(what==='keep'){
     if(mine){sound.item?.('tick',.5,0);tell('Nobody ahead to use it on yet','',1.4)}
   }else if(what==='bounce'){const k=moving.get(a);if(k){play('twang',k.o.position,.6);show.puffs(k.o.position,2,{size:.4})}}
   else if(what==='snag'){const k=moving.get(a);if(k){play('hit',k.o.position,.5);show.puffs(k.o.position,4,{size:.6})}}
   else if(what==='blast'){const k=moving.get(a);if(k){show.puffs(k.o.position,6);show.sparks(k.o.position,10,{nuts:4});play('hit',k.o.position)}}
   else if(what==='gone'){const k=moving.get(a);if(k)show.puffs(k.o.position.clone().setY(k.o.position.y+.4),7,{size:.7})}
   else if(what==='spit'){const p=where(a);play('spit',p);if(p)show.puffs(p,9,{size:.9,force:3.2});if(mine)shake=.35}
 }
 // The cogs that a hit costs.
 function spill(p,n=0){if(p)for(let i=0;i<n;i++)show.add('nut',p,{size:.2,life:1,tint:0xf0b43a,v:[show.off(3),3.5+random()*2,show.off(3)],fall:12,spin:show.off(9),ground:true})}
 let stolen=null
 function honk(id,p){
   const rig=id===me()?ownRig:peers.get(id);if(rig)rig.honk=clock+.8
   show.ring(p,15,0xf4efe4,.4,.3);show.ring(p,10,0xf4efe4,.5,.22);show.puffs(p,8,{size:.6,force:5,alpha:.35})
   if(own&&p.distanceTo(own)<14)shake=max(shake,.25)
 }
 let ownRig=null
 function receive(packet){
   if(packet.gone)state.gone=packet.gone
   if(packet.cogs)state.cogs=packet.cogs
   if(packet.cars){
     const mine=packet.cars[me()],was=state.cars[me()]
     // The box is being opened: shuffle through the pictures first.
     if(mine?.item&&mine.wait>OPEN*.6&&!was?.item)openUntil=clock+mine.wait/1000
     if(mine?.spare&&mine.open>OPEN*.6&&!was?.spare)spareUntil=clock+mine.open/1000
     // It moved up before it had opened.
     if(mine?.item&&!mine.spare&&was?.spare&&spareUntil>clock){openUntil=spareUntil;spareUntil=0}
     state.cars=packet.cars
     for(const c of Object.values(state.cars)){c.rest=(c.rest??0)/1000;for(const k in c.fx)c.fx[k]/=1000}
     fx.set(Object.fromEntries(Object.entries(mine?.fx??{}).map(([k,t])=>[k,t*1000])))
     kart.cogs=mine?.cogs??0
   }
   for(const row of packet.news??[]){
     if(row[1]===me()&&['hit','block','launch','guard'].includes(row[0])&&heard(row[0],row[1],row[2])){if(row[0]==='hit')spill(own,row[4]);continue}
     event(row)
   }
   if(packet.drops){
     const now=new Set(packet.drops.map(d=>d[0]))
     for(const id of [...laid.keys()])if(!now.has(id))lift(id)
     for(const d of packet.drops)if(!laid.has(d[0]))lay(d)
   }
   if(packet.roam&&wild){
     const [ms,on]=packet.roam,from=performance.now()/1000-ms/1000-lead()*.7-(packet.at===undefined?0:delay(packet.at,performance.now()))
     if(!on){wild.from=null;wild.time=0}else wild.from=wild.from===null?from:wild.from+(from-wild.from)*.25
   }
   if(packet.movers){
     // A little ahead of the news, as the cars are: where it will be when what it
     // does to a car is heard of.
     const age=lead()*.7+delay(packet.at,performance.now())
     const now=new Set(packet.movers.map(d=>d[0]))
     for(const [id,k] of moving)if(!now.has(id)){moving.delete(id);give(k.row[1],k.o)}
     for(const row of packet.movers){
       const k=moving.get(row[0]),at=packet.at
       if(!k){const o=take(row[1],movers[row[1]]);moving.set(row[0],{o,row,at,vx:0,vz:0,age,old:0,fresh:true,speed:0});continue}
       const t=((at-k.at+CLOCK)%CLOCK||33)/1000,part=k.speedy?.5:1
       k.vx+=((row[2]-k.row[2])/t-k.vx)*part;k.vz+=((row[4]-k.row[4])/t-k.vz)*part
       Object.assign(k,{row,at,age,speedy:true})
     }
   }
 }
 function clear(){
   for(const id of [...laid.keys()])lift(id)
   for(const [id,k] of moving){moving.delete(id);give(k.row[1],k.o)}
   state={gone:[],cogs:[],cars:{}};fx.clear();rest=sure=0;foretold=[];held=spare=pressed=stolen=null;openUntil=spareUntil=spentUntil=0;hunter='';lineUntil=0;shake=0;kart.cogs=0
   for(const b of [...spots,...wheels])b.until=0
   show.clear();show.update(0)
   $('raceNews').hidden=$('raceItem').hidden=$('itemNext').hidden=true;$('raceRush').style.opacity=0;sound.chase?.(0,0)
 }

 // ---- The button ------------------------------------------------------------------------
 const button=$('raceItem'),picture=$('itemPicture'),pips=$('itemUses'),label=$('itemName'),next=$('itemNext'),nextPicture=$('nextPicture')
 let shown=null,shownNext=null
 const reel=(kind,until)=>kind&&clock<until?(list=>list[floor(clock*14)%list.length])(air?AIR_KINDS:KINDS):kind
 // How near the slipstream is to its boost.
 const tow=$('raceTow'),fill=$('towFill')
 let towAt=0,wake=0
 function drawTow(on){
   // On a phone the news takes its place, and the streaks at the edges say the same.
   const charge=kart.drafting,room=$('raceNews').hidden||!document.body.classList.contains('touch'),seen=on&&room&&(kart.towed&&charge>.03||charge>.2)
   tow.hidden=!seen
   if(!seen){towAt=0;return}
   fill.style.transform='scaleX('+charge.toFixed(3)+')';tow.classList.toggle('near',charge>.7);tow.classList.toggle('lost',!kart.towed)
   // A light tap in the hands for each third.
   const third=floor(charge*3);if(third>towAt)kick(.05,.12+.1*third,.08);towAt=third
 }
 function draw(on){
   const mine=state.cars[me()],item=on?mine?.item??null:null,opening=item&&clock<openUntil
   button.hidden=!on
   if(!on){$('raceNews').hidden=next.hidden=true;return}
   const kind=reel(item,openUntil),second=reel(mine?.spare??null,spareUntil)
   if(kind!==shown){
     shown=kind;picture.hidden=!kind
     if(kind)picture.src=card('item-'+kind)
     if(opening)sound.item?.('tick',.35,0)
   }
   next.hidden=!second
   if(second!==shownNext){shownNext=second;if(second)nextPicture.src=card('item-'+second)}
   next.classList.toggle('opening',clock<spareUntil)
   if(item&&!opening&&held!==item){
     held=item;shownAt=clock;sound.item?.('ready',.6,0);pressed=null
     label.replaceChildren(Object.assign(document.createElement('b'),{textContent:itemOf(item).name}),itemOf(item).note)
     button.setAttribute('aria-label','Use '+title(item))
   }else if(!item&&held){held=null;button.setAttribute('aria-label','No item')}
   button.classList.toggle('full',!!item&&!opening);button.classList.toggle('opening',!!opening);button.classList.toggle('holding',!!mine?.trail)
   button.disabled=!item||opening
   label.hidden=!(item&&!opening&&clock-shownAt<3)
   // How to hold it comes after its name, so that nobody has to read two things at once.
   if(!taught&&item&&!opening&&itemOf(item).trail&&clock-shownAt>=3&&clock>=lineUntil){taught=true;tell(keys().hint,'',4)}
   const uses=item&&!opening?mine.uses??1:0
   if(pips.childElementCount!==(uses>1?uses:0))pips.replaceChildren(...Array.from({length:uses>1?uses:0},()=>document.createElement('i')))
   if($('itemKey').textContent!==keys().use)$('itemKey').textContent=keys().use
   // Something is after this car.
   let coming='',near=110
   for(const {row,o} of moving.values())if(row[6]===-me()&&own){const d=o.position.distanceTo(own);if(d<near){near=d;coming=title(row[1])+' behind you!'}}
   if(coming&&clock>beep){beep=clock+(near<25?.22:near<45?.4:.65);sound.item?.('warn',.7,0)}
   if(coming!==hunter)hunter=coming
   const el=$('raceNews')
   if(clock<lineUntil)return
   if(el.textContent!==coming){el.textContent=coming;el.dataset.tone='bad'}
   el.hidden=!coming
 }
 // Down on the button: a trap or a missile goes behind the car, the rest is used.
 function press(way=0){
   if(!held||clock<openUntil||clock<spentUntil||fx.lost||fx.flying)return false
   pressed={item:held,trail:itemOf(held).trail,way}
   button.classList.remove('press');void button.offsetWidth;button.classList.add('press')
   if(pressed.trail&&!way)send({hold:true})
   else release(way)
   return true
 }
 // Up again: off it goes. `way` is 1 for ahead and -1 for behind.
 function release(way=0){
   if(!pressed)return false
   const {item}=pressed;pressed=null
   // It went another way in the meantime.
   if(item!==held||state.cars[me()]?.item!==item)return false
   send({use:true,way:way});spentUntil=clock+.3
   if(way>0&&item in drops)sound.item?.('throw',.7,0)
   if(self.includes(item)){fx.begin(item);sound.item?.(item,1,0);stolen=item}
   if(item==='nitro'||item==='lipo'||item==='rocket')shake=max(shake,.15)
   return true
 }
 let finger=null
 button.onpointerdown=e=>{if(e.button)return;e.preventDefault();finger=e.clientY;try{button.setPointerCapture(e.pointerId)}catch{}press()}
 button.onpointerup=e=>{if(finger===null)return;const d=e.clientY-finger;finger=null;release(abs(d)<26?0:d<0?1:-1)}
 button.onpointercancel=()=>{if(finger!==null){finger=null;release()}}
 // Without a pointer, such as a screen reader's click.
 button.onclick=e=>{if(!e.detail&&finger===null&&press())release()}
 // What crosses the road now, for the map and the ears.
 const crossing=[]
 return {get crossing(){crossing.length=0;if(wild&&boxed&&wild.from!==null)for(const w of wild.list)if(w.at.here)crossing.push(w.voice);return crossing},
   receive,clear,extent,press,release,undress,dress,effects:fx,show,
   use(way=0){return press(way)&&(release(way)||true)},
   get holding(){return !!held},
   // The way this item does not usually go.
   get other(){return held==='band'?-1:1},
   // Where a magnet pulls to.
   get aim(){const to=state.cars[me()]?.to;return to?peers.get(to)?.proxy?.p??null:null},
   // Too big, or too fast, to bump into.
   mighty:id=>{const f=id===me()?fx.left:state.cars[id]?.fx;return (f?.monster??0)>0||(f?.rocket??0)>0||(f?.held??0)>0},
   // How much further back the camera should be, and how much wider.
   back:rig=>1+.22*max(0,rig.grow?.monster??0)-.14*(rig.grow?.small??0),
   rush:()=>fx.on('rocket')?1.5:fx.on('lipo')||fx.on('nitro')||fx.on('pull')||kart.boosting?1:0,
   jolt(power){shake=max(shake,power)},
   // Shakes the camera for a moment after a hit.
   shake(dt){shake=max(0,shake-dt*1.1);return shake*shake*1.2},
   feel(run){kick=run},
   // Shows everything once out of sight, so that the first use never stutters.
   warm(gl,cam,scene){
     crates();sound.item?.('tick',0,0)
     for(const [kind,make] of Object.entries({...drops,...movers}))if(!pools[kind])give(kind,make(root))
     if(!pools.warm){pools.warm=[]
       const o=new T.Group();root.add(o)
       for(const kind of ['lipo','magnet','rocket','horn'])pictures[kind](o)
       shell(o,{long:1.5,wide:.8,low:0,high:1});jet(o)
       if(scene!==root.parent)scene.add(root)
       gl.compileAsync(root,cam,scene).catch(()=>{}).then(()=>root.remove(o))
     }
   },
   // Once a frame, after the cars are in place. `rushing` is 0 to 1.5.
   update({dt,scene,index,cam,sim,car,others,on,party=false,last=false,sky=false,boxes:open,show:hud,watching=false,rushing=0,near=90}){
     clock+=dt;range=near;boxed=open;ownRig=car
     own=sim.p;peers=others;eyes=cam
     root.visible=on||party
     if(party){
       // Only the confetti of a prize-giving.
       crates();if(root.parent!==scene)scene.add(root)
       for(const o of [...Object.values(box),strips])if(o)o.visible=false
       for(const w of wild?.list??[])w.o.visible=false
       show.simple=near<60;show.update(dt)
     }
     if(!on){if(!button.hidden)draw(false);drawTow(false);$('raceRush').style.opacity=0;return}
     crates()
     if(root.parent!==scene)scene.add(root)
     if(strips)strips.visible=true
     if(course!==index||air!==sky){air=sky;place(index,scene)}
     show.simple=near<60
     for(const [id,c] of Object.entries(state.cars))if(+id!==me())for(const k in c.fx)c.fx[k]=max(0,c.fx[k]-dt)
     breathe(clock)
     if(hud||held)touch()
     drawBoxes(dt,cam.position);drive(dt);roam(dt);if(watching&&!sky)meet(sim,dt);else lastOwn=null;applaud(scene.userData.stands,last&&hud,dt)
     for(const o of strips.children)o.material.map.offset.y=-(clock*1.6%1)
     let humming=0,ticking=0
     for(const {o,row} of moving.values()){
       const near=1/(1+(o.position.distanceTo(own)*.09)**2)
       if(row[1]==='vacuum')humming=max(humming,near);else if(row[1]==='mouse')ticking=max(ticking,near)
     }
     sound.chase?.(humming,ticking)
     // The streaks of a boost at the edges of the screen. In a slipstream they come
     // up as it charges, so they lead into the boost.
     wake+=((hud&&!sky&&kart.towed?.2+.4*kart.drafting:0)-wake)*ease(dt,6)
     const streaks=max(clamp(rushing,0,1.5)/1.5*.45,wake);$('raceRush').style.opacity=streaks<.02?0:streaks.toFixed(2)
     show.update(dt)
     draw(hud&&open);drawTow(hud&&!sky)
   },
   reset(){course=-1}}
}
