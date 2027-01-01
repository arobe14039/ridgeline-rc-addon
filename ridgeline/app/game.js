import {reconcile,advancePeer,touched,passing,easeParts,corrections} from './network.js'
import {createDelay,createPing,stamp} from './clock.js'
import {createReader} from './wire.js'
const reader=createReader()
const network=corrections()
const quickest=createPing()
// `truth` is when the car was last where it says it is.
let epoch=0,networkLead=0,truth=0,told=-1
import {labTests} from './physicslab.js'
import {buildLab} from './labscape.js'
const recorder=new Recorder()
let reverse=0
import {diagnostics,routes as benchmarks,crews} from './metrics.js'
import {driver as testDriver} from './benchmark.js'
import {guest,seatNumber,prefix as storage,view as ownView,localPlayers,keyName,shortcut} from './split.js'
import {createRescue} from './rescue.js'
import {createDebris,lens} from './debris.js'
import {stations,labHeight,labSlabs,offLab,Recorder} from './lab.js'
import {createCrane,createChase} from './camera.js'
import {outline,solids,solidField,border,insideWalls,edges as borders} from './props.js'
import {offTable,offKitchen,bumpProps,kitchenSlabs} from './tabletop.js'
import {tune,clean,fastTune,EARNED,earned as earnedPaints} from './tuning.js'
import {createArrival,within,upload,showAll} from './arrival.js'
import {extent} from './extent.js'
import {createSound} from './audio.js'
import {createRumble} from './rumble.js'
import {buildKitchen} from './kitchen.js'
import {items} from './shared.js'
import {holdOnRamp} from './megaramp.js'
import {holdInRoom,roomBlocks,ROOM} from './roomsolid.js'
import {parts,holdParts,moveParts,honk} from './roomparts.js'
import {anchors} from './shared.js'
import {stands} from './movers.js'
import {createJobs} from './roamjobs.js'
import {createTow} from './roamtow.js'
import {createHop} from './roamhop.js'
import {MATS} from './roamrules.js'
import {createLooks,toppers} from './roamlooks.js'
import {createSpecials} from './roamspecials.js'
import {roamModel} from './roammodels.js'
import {buildVehicle,fitVehicle,pose,contactShadows} from './vehicle.js'
import {vehicles as fleet,START} from './models.js'
import {moveSaved} from './renamed.js'
import {createAccount} from './account.js'
import {aircraft} from './helicopter.js'
import {fly} from './flight.js'
import {createHome,roomCode,parseCode,readLobbies} from './home.js'
import {createTrials} from './ghost.js'
import {createTimes} from './times.js'
import {createDriver} from './driver.js'
import {createChallenge} from './challenge.js'
import {createPins,createDrivers} from './pins.js'
import {createMoments,moments} from './moments.js'
import {createPhoto} from './photo.js'
import {createBlocked} from './blocked.js'
import {createTalk,hornOf,tintOf,EARSHOT} from './talk.js'
import {createRoamGames,roamPodium} from './roamgames.js'
import {events,eligible,clock,medalOf} from './trials.js'
import {createApplause} from './applause.js'
import {createTreasure} from './treasurescape.js'
import {byCourse} from './stages.js'
import {createTouchWheel,createPedals} from './touch.js'
import {createMenu,createSteps,mark,button,tile,toggle,choice,columns,section,setChoice,turning,selected,hold as keepAim} from './menu.js'
import {assign,form,legend,keyLegend,press as pressOn,pressShortcut,paper as legal,symbols,typing} from './pad.js'
import {distanceText,lengthText,fineText,speedText,speedUnit,toggleSpeedUnit,onSpeedUnit} from './units.js'
const HELI=2,BIPLANE=10,PAPER=12,ROADSTER=6,RALLY=7,QUAD=8,TALL=13,SKITTER=14,COMET=15,CRAG=16,BARON=17,FORMULA=18
// Low road cars: high range and handbrake drifts.
const sporty=()=>!!fleet[selection].road
const winged=()=>fleet[selection].body==='plane'
// Everything on wheels drifts. In 4L a truck's brake is only a brake.
const drifts=()=>selection!==HELI&&!winged()&&!low
function makeRig(scene,model){
 if(model.body==='plane')return ({'balsa-biplane':biplane,'paper-plane':paperplane}[model.id]??airplane)(scene,model)
 if(model.body==='heli')return aircraft(scene,model)
 return buildVehicle(scene,model)
}
import {airplane,airEffects} from './airplane.js'
import {biplane} from './biplane.js'
import {paperplane} from './paperplane.js'
import {createGlide} from './glide.js'
import {createSway,settle} from './sway.js'
import {soar,park,launch,altitude,flightOf,crash} from './wings.js'
import {atStart,place,LANE} from './spawn.js'
import {runways,threshold,zones,airGround,resume,RUNWAY} from './rings.js'
import {buildAirfield} from './airfield.js'
import {createPipeline} from './render.js'
import {light,relight} from './lighting.js'
import {tireEffects} from './weather.js'
import {scansFor} from './scans.js'
import {levels,order,parse,pixelRatio,applyScene,applyGlobals,limitTextures,share} from './quality.js'
import {supportPacked,usePacked,isPacked,loadPacked} from './pictures.js'
import {describe,suggest,isTight,below,createGovernor,createSentinel} from './device.js'
import {free} from './memory.js'
import {splitLarge} from './cull.js'
import {simplifyFar,farSamples} from './distance.js'
import {createCrowd} from './crowd.js'
import {bundleSamples} from './bundle.js'
import {driverOf} from './motorbike.js'
import {STEP,collideRigs,supportOnRigs} from './physics.js'
import * as T from './node_modules/three/build/three.module.js'
// Levels picked before 1.85.0 were under ridgeline.graphics. They are dropped
// once, at Alex's request, so every device opens on Auto.
const graphicsKey='ridgeline.level'
try{localStorage.removeItem('ridgeline.graphics')}catch{}
// Auto starts on the level that suits the device and remembers when it had to
// step down. A level picked by hand is kept.
const autoKey='ridgeline.auto'
const about=(()=>{
 // Asked of a throwaway context, because antialiasing is fixed when the real one is made.
 const c=document.createElement('canvas').getContext('webgl2'),found=describe(c)
 c?.getExtension('WEBGL_lose_context')?.loseContext()
 return found
})()
const tight=isTight(about)
let picked='auto',autoLevel=suggest(about)
try{
 const saved=localStorage.getItem(graphicsKey)
 if(saved&&saved!=='auto')picked=parse(saved)
 // Only ever a step down, and a new graphics card starts over.
 const [level,gpu]=JSON.parse(localStorage.getItem(autoKey)??'[]')
 if(gpu===about.gpu&&order.includes(level)&&order.indexOf(level)<order.indexOf(autoLevel))autoLevel=level
}catch{}
// Notes that survive a page the browser had to kill. The second seat shares them.
const sentinel=createSentinel(guest?{getItem:()=>null,setItem(){},removeItem(){}}:sessionStorage)
if(sentinel.crashed){
 const lower=below(sentinel.level)
 if(picked==='auto'){if(order.indexOf(lower)<order.indexOf(autoLevel)){autoLevel=lower;if(!sentinel.split)rememberAuto()}}
 // This visit only: the choice in Settings stays.
 else picked=lower
}
function rememberAuto(){try{localStorage.setItem(autoKey,JSON.stringify([autoLevel,about.gpu]))}catch{}}
// How many play on this screen. Player one's page knows.
const onScreen=()=>(guest?parent:window).localSeat?.count??1
// The level that Auto lends a split screen that is too slow. Player one's page keeps
// it for all views, and it goes when the split ends.
const thread=guest?parent:window
const lent=()=>onScreen()>1&&thread.lentLevel&&order.indexOf(thread.lentLevel)<order.indexOf(autoLevel)?thread.lentLevel:null
const autoNow=()=>lent()??autoLevel
let preset=picked==='auto'?autoNow():picked
let players=onScreen(),quality=share(levels[preset],players)
// One of three or four from the start.
const extra=guest&&players>2
sentinel.mark(preset,players>1)
// Leaving or hiding the page is not a crash: phones close pages out of view.
addEventListener('pagehide',()=>sentinel.clear())
addEventListener('pageshow',()=>sentinel.mark(preset,players>1))
document.addEventListener('visibilitychange',()=>document.hidden?sentinel.clear():sentinel.mark(preset,players>1))
setInterval(()=>{if(!document.hidden)sentinel.mark(preset,players>1)},60000)
const $=id=>document.getElementById(id),cam=new T.PerspectiveCamera(55,1,.05,350),gl=new T.WebGLRenderer({antialias:!quality.simple,alpha:true,powerPreference:'high-performance'})
gl.toneMapping=T.CustomToneMapping
const pipeline=createPipeline(gl,cam)
// The Kitchen is 1 and the Proving Ground 3: these numbers are in links, saved times and packets.
let scene=new T.Scene(),course=1,revision=-1,host=null
const courses=[,'Kitchen',,'Proving Ground'],maps=[1,3]
document.body.append(gl.domElement)
// Keep physics and UI at native timing and size. Only the 3D buffer scales.
const governor=createGovernor()
let sampleStart=0,frames=0
function resize(){
 const {width,height}=ownView(),split=onScreen()
 if(split!==players)partyChanged(split)
 // All views share the pixel budget of one.
 const area=(split>2?4:split)*width*height
 gl.setPixelRatio(pixelRatio(quality,devicePixelRatio,area,split>1)*governor.scale)
 gl.setSize(width,height)
 cam.aspect=width/height
 cam.updateProjectionMatrix()
 frames=sampleStart=0
}
// Somebody joined or left. Without new shaders, so nobody waits for it.
function partyChanged(n){
 const alone=n===1&&!guest&&thread.lentLevel
 players=n;quality=share(levels[preset],n);governor.reset();sentinel.mark(preset,n>1)
 applyGlobals(gl,quality)
 if(alone){thread.lentLevel=null;if(picked==='auto')applyGraphics(autoLevel)}
}
// Script time of all views together, which share one thread. Each adds its own.
thread.scriptTime??=0
let scriptStart=0
function adaptResolution(now){
 if(document.hidden){sampleStart=0;return}
 if(!sampleStart){sampleStart=now;frames=0;scriptStart=thread.scriptTime;return}
 frames++
 const elapsed=now-sampleStart
 if(elapsed<2500)return
 const fps=frames*1000/elapsed
 // Fewer pixels do not help while the scripts of several views fill the time.
 const busy=players>1&&(thread.scriptTime-scriptStart)/elapsed>.7
 sampleStart=now;frames=0;scriptStart=thread.scriptTime
 const {changed,strained}=governor.sample(fps,run?0:quality.adaptive,busy)
 if(changed)resize()
 // Not in the middle of a trial: a new level compiles its shaders first.
 if(picked!=='auto'||run||trials.active)return
 if(strained&&preset!=='low')stepDown()
 // Another view found it too slow. All of them slow each other down.
 else if(order.indexOf(autoNow())<order.indexOf(preset))applyGraphics(autoNow())
}
function stepDown(){
 // More views are more work. That says nothing about this device for one player.
 if(players>1)thread.lentLevel=below(preset)
 else{autoLevel=below(preset);rememberAuto()}
 applyGraphics(autoNow())
 if(!home.active)rescue.notify('Graphics set to '+quality.name+' for smoother driving')
}
onresize=resize;resize()
applyGlobals(gl,quality)
// Two views on a small device share the memory of one.
// The third and fourth have a quarter each and never see more than Medium's pictures.
const textureLimit=()=>Math.min(quality.texture,guest&&tight?1024:extra?2048:Infinity)
limitTextures(gl,textureLimit())
// Courses already built keep the pictures they have.
const choosePictures=()=>usePacked(preset==='low'||preset==='medium'||extra,textureLimit())
supportPacked(gl);choosePictures()
globalThis.boot.choose(file=>isPacked(file)&&loadPacked(file))
gl.shadowMap.type=T.PCFShadowMap
if(quality.taps)pipeline.sampling(quality.taps)
const noteOf=name=>name==='auto'?'Picks the level for this device, and lowers it if frames run slow. Now on '+levels[autoNow()].name+'.':levels[name].note
function graphicsLabel(button){
 button.setAttribute('aria-pressed',String(button.dataset.graphics===picked))
 button.title=noteOf(button.dataset.graphics)
}
function applyGraphics(next){
 if(next!==preset)changeLevel(next)
 document.querySelectorAll('[data-graphics]').forEach(graphicsLabel)
 const note=$('graphicsNote')
 if(note)note.textContent=noteOf(picked)
}
let ready=false
function changeLevel(next){
 preset=next;quality=share(levels[next],players);governor.reset()
 sentinel.mark(preset,players>1)
 applyGlobals(gl,quality)
 limitTextures(gl,textureLimit(),[scene]);choosePictures()
 if(quality.taps)pipeline.sampling(quality.taps)
 else pipeline.release()
 applyScene(scene,quality)
 resize()
}
function setGraphics(next){
 picked=next;thread.lentLevel=null
 applyGraphics(picked==='auto'?autoNow():picked)
 try{localStorage.setItem(graphicsKey,next)}catch{}
}
const nextGraphics=()=>setGraphics(['auto',...order][(order.indexOf(picked)+2)%(order.length+1)])
addEventListener('storage',e=>{
 if(e.key!==graphicsKey)return
 picked=!e.newValue||e.newValue==='auto'?'auto':parse(e.newValue)
 applyGraphics(picked==='auto'?autoNow():picked)
})
addEventListener('keydown',e=>{
 if(ready&&!run&&e.key==='F8'&&!e.repeat){e.preventDefault();nextGraphics();rescue.notify('Graphics · '+(picked==='auto'?'Auto, '+quality.name:quality.name))}
})
const {sin,cos,PI,abs,atan2,hypot,min,max,floor}=Math,V=T.Vector3
function group(p){const a=new T.Group();p.add(a);return a}
let rescue
// `level` is the chassis height: on layered courses it picks the deck the
// driver is on, so the camera and shadows ignore bridges overhead.
let level=Infinity
const terrainHeight=(x,z,y=level,head)=>rescue.height(x,z,y,head)
terrainHeight.roof=(x,z,y,head)=>stages[course]?.height?.roof?.(x,z,y,head)??Infinity
terrainHeight.grip=(x,z)=>stages[course].height.grip(x,z)
terrainHeight.flow=(x,z,y)=>stages[course]?.height?.flow?.(x,z,y)
let kitchen
const airGrounds=zones.map((zone,i)=>zone&&airGround(i,terrainHeight))
const planeHeight=(x,z,y,head)=>airGrounds[course](x,z,y,head)
planeHeight.grip=terrainHeight.grip
const fields=[]
function onStrip(index,x,z,pad=0){
 return runways[index].find(r=>{
   const u=x-r.x,v=z-r.z,c=cos(r.a),s=sin(r.a)
   return abs(u*c-v*s)<RUNWAY.width/2+pad&&abs(u*s+v*c)<RUNWAY.length/2+pad
 })
}
const nearestRunway=(x,z)=>runways[course].reduce((p,q)=>hypot(q.x-x,q.z-z)<hypot(p.x-x,p.z-z)?q:p)
// Posts, poles and trunks that stop a vehicle, and the loose objects.
let fixed=null,debris=null,visit=0,propsReady=null
function loadProps(index){
 // The ground below any deck. The decks themselves are slabs.
 const ground=index===1?(x,z,low)=>low?kitchen.solid(x,z,ROOM.floor,1.2):offTable(x,z)?-30:kitchen.solid(x,z,-Infinity):(x,z)=>labHeight(x,z,-Infinity,0)
 const posts=solids(index,ground,[])
 // Wheels climb over the low ones: they are part of the ground.
 fixed=solidField(posts.filter(p=>!p.low))
 debris?.reset();debris?.dispose();debris=null
 const turn=++visit
 propsReady=createDebris(stages[index].props??[],{ground,posts,slabs:index===1?kitchenSlabs:labSlabs,clear:(x,z,r)=>atStart(index,x,z,r)}).then(next=>{
   if(turn!==visit){next.dispose();return}
   debris=next
   if(settled?.revision===revision)next.place(settled.rows)
   settled=null
 }).catch(e=>console.error('Loose objects unavailable',e))
}
// Rows that arrive before the course has loaded.
let settled=null
// What others knocked over during a trial run waits until the run is over.
const later=new Map()
function receiveProps({props,revision:r}){
 if(r!==revision)return
 if(trials.active){for(const row of props)later.set(row[0],row);return}
 if(debris)debris.place(props)
 else settled={revision:r,rows:[...(settled?.revision===r?settled.rows:[]),...props]}
}
const stages=[]
// Courses are built when first needed, and again after retire() let them go.
function prepareCourse(index){
 if(index===3&&!stages[3])stages[3]=buildLab()
 if(index===1&&!stages[1])stages[1]=kitchen=Object.assign(buildKitchen(),{items})
}
rescue=createRescue(stages,packet=>{
 if(packet.action==='right'){
   rescue.release()
   teleport({x,z,a},true)
   return
 }
 if(socket?.readyState===1)socket.send(JSON.stringify({revision,...packet}))
},uid=>nameOf(uid),(x,z)=>fixed?.near(x,z))
// Every course costs up to 400 MB, so only the last ones visited are kept: two on
// a computer, one on phones, tablets and TVs.
const visited=[]
function retire(){
 visited.splice(0,visited.length,course,...visited.filter(i=>i!==course))
 const live=()=>[scene,...visited.filter(i=>i!==course).map(i=>stages[i].scene),...[...rigs.values()].map(r=>r.rig.p)]
 for(const index of visited.splice(tight?1:2)){
   const old=stages[index].scene
   stages[index]=null
   if(index===1)kitchen=null
   fields[index]=null
   rescue.forget(index)
   free([old],live(),gl)
   old.userData.baked?.dispose()
   old.clear();old.environment=old.background=null;old.userData={}
 }
 free(discarded.splice(0),live(),gl)
 // The renderer keeps a list of what it last drew in every scene, with the shapes
 // and pictures.
 gl.renderLists.dispose()
}
// Vehicles that left. What they alone used goes at the next good moment.
const discarded=[]
function discard(rig){
 scene.remove(rig.p);discarded.push(rig.p)
}
// Top left: the map, or the player on a shared screen, and what is being driven here.
let whereSaid=''
function whereText(){
 const event=trials.active&&trials.event,title=seats.active?'Player '+seatNumber:courses[course]
 const mode=!event?'Free roam':event.offroad?event.name+(event.grade?' · '+event.grade:''):event.ring?'Ring trial':event.name+' · Time trial'
 const room=seatNumber===1&&!home.active&&!alone()&&lobbyCode,here=room?friendIds().length+1:0,now=[title,mode,room,here].join()
 if(now===whereSaid)return
 whereSaid=now
 $('region').textContent=title;$('mode').textContent=mode
 $('roomPlate').hidden=!room;$('roomPlate').querySelector('b').textContent=room||'';$('roomPlate').querySelector('span').textContent=here+' here'
 document.body.classList.toggle('together',!!room)
 remind()
}
function loadCourse(index){
 prepareCourse(index)
 course=index
 scene=stages[course].scene
 if(!scene.userData.split){scene.userData.split=true;splitLarge(scene,24)}
 light(gl,scene)
 applyScene(scene,quality)
 // The Kitchen's far walls are further off since the dinner table stands in it.
 cam.far=course===1?520:350;cam.updateProjectionMatrix()
 gl.toneMappingExposure=course===1?1.16:1.1
 level=Infinity
 rescue.course(scene,index,stages[course].solid)
 if(runways[index].length)fields[index]??=buildAirfield(scene,index,stages[course].height)
 loadProps(index)
 document.title='Ridgeline RC • '+courses[course]
}
const boot=window.boot
const params=new URLSearchParams(location.search)
const requested=params.get('benchmark')
const run=params.get('room')?.startsWith('test-')&&Object.hasOwn(benchmarks,requested)&&benchmarks[requested][1]===boot.initial?requested:null
const autoDriver=run?testDriver(run,(seatNumber-1)/(crews[run]??1)):null
if(run){
 document.body.classList.add('testing')
 gl.domElement.style.pointerEvents='none'
}
let ticks=0,running=false,finished=false,segment=0
performance.mark('course-start')
boot.done('modules','Preparing '+courses[boot.initial])
await boot.ready
const paintLoading=()=>new Promise(resolve=>{
 // A background multiplayer tab may not receive animation frames.
 const fallback=setTimeout(resolve,60)
 requestAnimationFrame(()=>{clearTimeout(fallback);setTimeout(resolve,0)})
})
await paintLoading()
await within(scansFor(boot.initial),4000)
loadCourse(boot.initial)
performance.measure('rc.course','course-start')
boot.done('terrain','Fitting vehicle and suspension')
await paintLoading()
// Before anything looks up a build, a time or the last vehicle.
try{moveSaved(localStorage)}catch{}
const cover=createArrival()
// The course on its way in, while the loading screen is up. See travel().
let arrival=null
let selection=START
try{const last=fleet.findIndex(m=>m.id===localStorage.getItem(storage+'rig'));if(last>=0)selection=last}catch{}

// What this player may use. Only the picks of a private test run are not checked.
const account=createAccount(guest,file=>boot.url(file))
await account.ready
// START is always free, and stands in for a vehicle that is gone.
if(account.barred('vehicle',selection))selection=START
if(run)selection=benchmarks[run][2]
// Each vehicle keeps its paint. One earned before 1.283.0 is still in the build of the old garage.
const paintOf=model=>{
 let paint=null
 try{paint=JSON.parse(localStorage.getItem(storage+'paint:'+model.id))??JSON.parse(localStorage.getItem(storage+'build:'+model.id))?.[0]}catch{}
 return paint>=EARNED?[paint]:[]
}
const builds=fleet.map(model=>tune(model,run?[]:paintOf(model)))
function createTruck(model){
 const truck=new (driverOf(model))(model.body==='plane'?planeHeight:terrainHeight,model)
 truck.gears={trail:model,fast:run?model:fastTune(model)}
 return truck
}
let sim=createTruck(builds[selection])
visited.push(course)
// Both seats play through one audio output. iPads stop the first when a second opens.
const sound=(guest&&parent.localSound?.join(window))||createSound()
window.localSound=sound
const rumble=createRumble(storage+'rumble')
let low=false,accumulator=0
function shift(){
 if(selection===HELI)return rescue.magnet()
 if(winged())return
 low=!low
 flightUI()
}
$('gear').onclick=shift
let car=makeRig(scene,sim.model),x=0,z=0,a=0,speed=0,view=0,keys={},orbit=.48,tilt=0,drag=null
const rigs=new Map()
function shadows(rig){
 const root=group(scene)
 const shade=rig.model.body==='plane'?airEffects(root,rig,planeHeight):rig.fly?()=>{}:contactShadows(root,rig,terrainHeight)
 return {root,shade,rig}
}
rigs.set(selection,shadows(car))
boot.done('vehicle','Charting '+courses[course])
await paintLoading()
let swapped=0
function choose(index){
 if(index===selection)return
 if(account.barred('vehicle',index)&&!run)return
 const slot=stable()?{x,z,a,y:sim.p.y}:safe.at(-1)
 swapped=performance.now()
 car.p.visible=rigs.get(selection).root.visible=false
 rescue.release()
 selection=index
 if(sporty())low=false
 if(!winged()&&index!==HELI)landRig=index
 flightUI()
 sim=createTruck(builds[index])
 if(!rigs.has(index))rigs.set(index,shadows(makeRig(scene,sim.model)))
 car=rigs.get(index).rig
 car.p.visible=rigs.get(index).root.visible=true
 // Keep the last few vehicles for a quick change back.
 const kept=rigs.get(index);rigs.delete(index);rigs.set(index,kept)
 for(const [i,{rig,root}] of rigs){
   if(rigs.size<=(tight?2:4))break
   rigs.delete(i);root.removeFromParent();discard(rig);discarded.push(root)
 }
 try{localStorage.setItem(storage+'rig',sim.model.id)}catch{}
 teleport(slot)
 if(trials.active)startTrial()
}
const camp={x:0,z:0,a:0}
let safe=[camp]
function stable(){
 if(selection===HELI||winged())return false
 return (course===3?!offLab(x,z,4):!offKitchen(x,z,sim.p.y,2))&&sim.wheels.every(w=>w.load>.06)
  &&sim.omega.length()<1.1&&sim.q.x**2+sim.q.z**2<.052
}
function teleport(point,recovered=false){
 trials.moved(recovered)
 epoch=(epoch+1)%10000
 rescue.release()
 sim.supportHeight=null
 level=point.y??Infinity
 sim.reset(point.x,point.z,point.a)
 if(winged()){
   if(point.fly)launch(sim,point)
   else{
     // Always set down at the end of a runway, ready to go.
     const strip=onStrip(course,point.x,point.z,7)&&point.a!==undefined&&point.strip?point:threshold(nearestRunway(point.x,point.z))
     park(sim,strip)
   }
   sim.wheels.forEach(w=>w.load=w.spin=0)
   flightHeading=sim.yaw;flightClimb=flightBank=0;upHeld=true
   rigs.get(selection).shade.clear()
 }
 if(selection===HELI){
   sim.rotor=.6
   sim.p.set(point.x,terrainHeight(point.x,point.z)+4.7,point.z)
   sim.yaw=point.a;sim.q.setFromAxisAngle(new V(0,1,0),point.a)
   sim.v.setScalar(0);sim.omega.setScalar(0)
   sim.wheels.forEach(w=>w.load=w.spin=0)
 }
 x=sim.p.x;z=sim.p.z;a=sim.yaw
 recorder.reset();crane.reset();chase.reset(sim.p,a);reverse=0
 level=sim.p.y;speed=accumulator=orbit=tilt=0
}
// After a crash: back in the air at the last ring of a run, or to the runway.
let flightHeading=0,flightClimb=0,flightBank=0,upHeld=false,keyRoll=0,keyPitch=0,tricks=null
function recoverPlane(reset){
 if(!reset&&trials.active){
   const spot=resume(trials.event,trials.flown)
   if(spot)return teleport({...spot,fly:true},true)
   return startTrial()
 }
 teleport(reset?runways[course][0]:sim.p);challenge.renew()
}
// What a moving trial board says when a driver gets on it: a key plays its
// note, loose boards crack, a lift clanks.
const WHITE=[0,2,4,5,7,9,11]
function strikeBoard(o){
 const near=1-hypot(o.x-sim.p.x,o.z-sim.p.z)/26
 if(near<=0)return
 if(o.period&&o.post)sound.rush?.(.9*near*near)
 else if(o.note!==undefined)sound.note?.(60+12*Math.floor(o.note/7)+WHITE[o.note%7],.2*near)
 else if(o.mode!=='bob'&&!['sponge','skin'].includes(o.look))sound.knock(o.mode==='fall'?'wood':'metal',4*near)
}
// Over the edge: go back far enough to brake or turn before it.
function backOff(){
 while(safe.length>1&&hypot(x-safe.at(-1).x,z-safe.at(-1).z)<9)safe.pop()
}
function recover(reset=false){
 const spot=!reset&&trials.respawn()
 if(spot)return teleport(spot,true)
 if(winged())return recoverPlane(reset)
 if(reset)safe=[camp]
 else if(safe.length>1&&hypot(x-safe.at(-1).x,z-safe.at(-1).z)<1.5)safe.pop()
 // Not onto a can that rolled there since.
 while(safe.length>1&&rescue.near(safe.at(-1).x,safe.at(-1).z,1.15,1.85))safe.pop()
 teleport(freeSpot(safe.at(-1),safe.length===1),!reset)
}
// Says how to get going again after two seconds on the roof or the side.
let upsideDown=0
function overturned(dt){
 const lying=selection!==HELI&&!winged()&&!arrival&&!home.active&&!rescue.attached&&1-2*(sim.q.x**2+sim.q.z**2)<.35&&speed<1
 const was=upsideDown;upsideDown=lying?was+dt:0
 if(was<2&&upsideDown>=2){
   const {classList}=document.body
   rescue.notify(classList.contains('controller')?'Upside down? Press B to recover':classList.contains('touch')?'Upside down? Tap the round arrow':`Upside down? Press ${classList.contains('keyed')?'Backspace':guest?'B':'R'} to recover`)
 }
}
function remember(){
 if(stable()&&hypot(x-safe.at(-1).x,z-safe.at(-1).z)>3){
  safe.push({x,z,a,y:sim.p.y})
  if(safe.length>64)safe.shift()
 }
}
// A paint that was found. Free roam sees it right away.
function paint(pick){
 const model=tune(fleet[selection],[pick])
 builds[selection]=model
 try{localStorage.setItem(storage+'paint:'+model.id,pick)}catch{}
 const slot=stable()?{x,z,a,y:sim.p.y}:safe.at(-1)
 sim=createTruck(model)
 fitVehicle(car,model)
 teleport(slot)
 if(trials.active)startTrial()
}
// An iPad may drop the graphics context when a second view needs the memory.
// Most resets are over at once, so the screen waits a moment before it shows.
let lostTimer=null,lostCover=false,losses=0
gl.domElement.addEventListener('webglcontextlost',()=>{
 losses++
 lostTimer??=setTimeout(()=>{
   if(!arrival){lostCover=true;cover.lost(course,courses[course])}
   lostTimer=setTimeout(()=>{
     if(!arrival&&!lostCover)cover.show(course,courses[course])
     cover.fail('The graphics stopped working','Reload to carry on. Closing other tabs and apps frees memory.')
   },10000)
 },400)
})
ready=true
gl.domElement.addEventListener('webglcontextrestored',()=>{
 clearTimeout(lostTimer);lostTimer=null
 if(lostCover){lostCover=false;cover.progress(1);cover.hide()}
 // Once can be chance. Twice is a device short of memory.
 if(losses>1&&picked==='auto'&&preset!=='low')stepDown()
 relight(gl,[...stages.filter(Boolean).map(s=>s.scene)])
})
const driver=createDriver(seatNumber,(name,fromAccount)=>{
 driverLabels()
 if(!fromAccount)account.renamed()
 if(socket?.readyState!==1)return
 socket.send(JSON.stringify({revision,name:driver.name}))
 times.load()
})
// Runs of a vehicle that is gone are driven by one of about the same size.
const ghostRig=(id,settings)=>{const model=fleet.find(m=>m.id===id);return tune(model.retired?fleet[START]:model,settings?.slice(0,1))}
const times=createTimes({driver,vehicles:fleet.map(m=>m.id),changed(){
 trials.update();challenge.refresh();fillBoards()
},podium(){setTimeout(()=>{if(!arrival)account.invite('board')},1800)}})
const trials=createTrials({storage,times,dt:STEP,applause:createApplause({sound,pulse:rumble.pulse,ground:(x,z,y)=>terrainHeight(x,z,y)}),
 finished:(event,{faults=0})=>{specials.add('trial',1);games.ran(event.id,faults)},
 pose:(rig,p,q,...rest)=>rig.fly?rig.fly(p,q,1,1/60):pose(rig,p,q,...rest),
 build:(scene,id,settings)=>makeRig(scene,ghostRig(id,settings)),
 fit:(rig,id,settings)=>{if(!rig.fly){fitVehicle(rig,ghostRig(id,settings))}},
 start({start:point,ring,offroad,once}){
   if(ring)return teleport({...point,strip:true})
   if(low)shift()
   // Queue behind the line when other drivers are waiting on it.
   let spot=point
   for(let back=0;back<20;back+=4){
     const X=point.x+back*sin(point.a),Z=point.z+back*cos(point.a)
     if([...others.values()].some(o=>hypot(o.X-X,o.Z-Z)<3.4))continue
     // The level ground behind a trial is short.
     if((offroad||once)&&(back>(once?8:4)||abs(terrainHeight(X,Z,point.y??Infinity)-terrainHeight(point.x,point.z,point.y??Infinity))>.3))break
     spot={...point,x:X,z:Z};break
   }
   teleport(spot);safe=[spot]
 }
})
// Retry the current event, or start another.
function startTrial(event=trials.event){
 if(!event||event.course!==course||!eligible(event,sim.model.body)){trials.exit();return}
 debris?.reset()
 trials.begin(event,sim)
}
// From the menu or a start line: with others in the room, it is offered to them first.
const enter=event=>{if(!games.together(event.id))startTrial(event)}
const earned=event=>{const best=trials.best(event.id,sim.model.id);return best&&medalOf(event,best)}
const eventName=event=>event.name+(event.offroad||event.ring?'':' time trial')
const challenge=createChallenge(),pins=createPins(new V()),driverTags=createDrivers(new V())
// Horns and greetings, only in free roam and not during a trial.
const chatty=()=>!trials.active&&!run&&!home.active&&!arrival&&!joining&&!games.offers
// Photo mode: one player on the screen, and nothing going on that needs a driver.
const photoMay=()=>chatty()&&!guest&&onScreen()===1&&!games.playing&&!games.podium
const photoFree=()=>photoMay()&&!panel.open&&!driver.open&&!account.open&&!$('performancePanel').open
const bodyBox=new T.Box3(),lensSpot=new V(),turnBack=new T.Quaternion()
const photo=createPhoto({
 // Neither inside something solid nor inside the vehicle.
 solid:(...at)=>hidden(...at),body:(X,Y,Z)=>bodyBox.containsPoint(lensSpot.set(X,Y,Z).sub(sim.p).applyQuaternion(turnBack)),
 capture(){const c=document.createElement('canvas'),from=gl.domElement;c.width=from.width;c.height=from.height;c.getContext('2d').drawImage(from,0,0);return c},
 blurry:()=>quality.post,opened:()=>{keys={};rumble.clear()},notice:text=>window.notice(text)})
// The room's evening is lit by headlights too. The own beam as a real light needs new shaders for every
// material, so they are made before it is switched on, not in the middle of the drive.
let beamReady=null
function headlights(dusk){
 const {lamp}=dusk
 if(!dusk.coming)lamp.visible=false
 else if(!lamp.visible&&!beamReady){
   if(joining||arrival)lamp.visible=true
   else{
     lamp.visible=true
     const made=gl.compileAsync(scene,cam)
     lamp.visible=false;beamReady=made
     made.catch(()=>{}).then(()=>{lamp.visible=true;beamReady=null})
   }
 }
 if(!dusk.value&&!lamp.visible&&!dusk.coming&&!headlights.on)return
 headlights.on=dusk.value>0
 dusk.lights(car.p.visible?{model:car.model??model(),p:car.p.position,q:car.p.quaternion,fly:!!car.fly}:null,[...others.values()].filter(o=>o.p.visible&&o.proxy).map(o=>({model:o.model,p:o.p.position,q:o.p.quaternion,fly:!!o.fly})))
}
function openPhoto(){
 if(!photoFree())return
 // The body without its antenna, in its own axes.
 const {position:p,quaternion:q}=car.p,at=p.clone(),way=q.clone()
 p.set(0,0,0);q.identity();car.p.updateMatrixWorld(true);bodyBox.setFromObject(car.p).expandByScalar(.12)
 p.copy(at);q.copy(way);car.p.updateMatrixWorld(true)
 bodyBox.max.y=min(bodyBox.max.y,1.3)
 photo.open(cam,{x,y:sim.p.y+.46,z})
}
// The saved picture is drawn once at the size of a photo, whatever the screen has.
function enlarge(){
 const {width,height}=ownView(),long=!quality.post?1920:document.body.classList.contains('touch')?2048:3840
 gl.setPixelRatio(max(gl.getPixelRatio(),long/max(width,height)))
}
const talk=createTalk({point:new V(),distance:distanceText,name:uid=>nameOf(uid),notify:text=>rescue.notify(text),
 send(packet){if(!chatty())return false;if(socket?.readyState===1)socket.send(JSON.stringify({revision,...packet}));return true},
 horn(uid,own){
   const at=own?sim.p:others.get(uid)?.p.position,[name,pitch]=hornOf((own?sim:others.get(uid))?.model?.id)
   if(!at)return
   const dx=at.x-sim.p.x,dz=at.z-sim.p.z,d=hypot(dx,dz),e=cam.matrixWorld.elements
   if(course===1)honk(at.x,at.y,at.z)
   if(d<EARSHOT)sound.honk?.('horn-'+name,pitch,.8*(1-d/EARSHOT)**1.4,own?0:.75*(dx*e[0]+dz*e[2])/max(6,d))
 },
 // The place in the middle of the picture, or where this vehicle is.
 aimed(){
   const way=cam.getWorldDirection(new V()),spot=cam.position.clone()
   for(let d=0;d<120;d+=.4){
     spot.addScaledVector(way,.4)
     if(d<3)continue
     if(outside(spot.x,spot.z,0,spot.y))break
     const ground=terrainHeight(spot.x,spot.z,spot.y+.3)
     if(spot.y<=ground+.05)return [spot.x,ground,spot.z]
   }
   return [sim.p.x,sim.p.y-.4,sim.p.z]
 }})
$('talkBtn').onclick=()=>talk.toggle()
// What a player has found or done for the first time, for the friends in the room.
const deed=what=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,deed:what}))}
function heardDeed([uid,what]){
 if(hushed.has(uid))return
 const nut=Number.isInteger(what),name=nameOf(uid),p=others.get(uid)?.proxy?.p
 // Whoever was close by has found the nut too.
 if(nut&&p&&!trials.active&&p.distanceTo(sim.p)<40&&treasure.together(what,name))return
 const job=nut?null:jobsHere().find(j=>j.id===what)?.name
 if((nut||job)&&!trials.active&&!panel.open&&!home.active)games.say(nut?name+' found a golden nut':name+' has done '+job,'',4)
}
const treasure=createTreasure({tell:deed,sound,pulse:rumble.pulse,notify:text=>rescue.notify(text),ground:(x,z,y)=>terrainHeight(x,z,y)})
// Ghost traffic, start-line prompts and pins for the course on screen.
let boardsReady=null
function openCourse(){
 if(run)return
 boardsReady=times.load(course)
 trials.roam(course,scene,terrainHeight)
 treasure.open(course,scene,terrainHeight)
 challenge.set(events.filter(e=>e.course===course).map(event=>({...event.gates[0],title:eventName(event),
   accept:()=>enter(event),open:()=>eligible(event,sim.model.body)&&!sim.air,
   board:()=>times.board(event.id),
   detail:rows=>[event.offroad&&event.grade+' offroad trial',event.offroad&&earned(event),!rows.length&&'No time set yet'].filter(Boolean).join(' · ')})))
 // Pins mark what this vehicle can enter. From the helicopter, all but the rings.
 pins.set(events.filter(e=>e.course===course).map(event=>{
   const {x,z,y=terrainHeight(x,z,Infinity)}=event.gates[0]
   return {x,y:y+3.4,z,name:event.name,kind:event.offroad?'offroad':event.ring?'ring':'race',
     usable:()=>selection===HELI?!event.ring:eligible(event,sim.model.body)}
 }).concat(course===1?[...chores.JOBS,hop.job].map(({id:job,name,sign:[x,y,z]})=>({x,y,z,name,kind:'job',usable:()=>!winged()&&selection!==HELI&&!games.done(job)&&(job!=='hop'||hop.there())&&chores.task?.job!==job})):[]).concat(course===1?[{x:0,y:0,z:0,name:'',kind:'dare',now:()=>games.darePin}]:[]))
}
$('trialRetry').onclick=()=>startTrial()
// From the finish of one trial straight to another.
function startNext(){
 const event=trials.offer
 if(event)startTrial(event)
 return !!event
}
$('trialNext').onclick=startNext
function endTrial(){trials.exit();challenge.rest(sim.p)}
$('trialExit').onclick=endTrial
const nextView=()=>{
 // A new view starts clean, without the last one's way round an obstacle.
 crane.reset()
 view=(view+1)%3
}
$('recover').onclick=()=>recover()
$('camera').onclick=nextView
function key(e){
 // Whatever is on the screen by now, a key that is let go is no longer held.
 if(e.type==='keyup')keys[keyName(e)]=false
 if(home.active&&!panel.open||run||$('performancePanel').open)return
 if(driver.open||account.open||arrival)return
 rumble.away()
 if(shortcut(e)){if(e.metaKey)keys={};return}
 let k=keyName(e)
 if(k===' '&&!panel.open)e.preventDefault()
 if(photo.on){if(!e.repeat){if(k!=='tab')e.preventDefault();photo.key(k,e.type==='keydown')}return}
 if(e.type==='keydown'&&panel.open&&k.startsWith('arrow')){
   e.preventDefault()
   menu.move((k==='arrowright')-(k==='arrowleft'),(k==='arrowdown')-(k==='arrowup'))
   return
 }
 if(home.active)return
 if(e.type==='keydown'&&!e.repeat){
 // Prevent the same press from closing the dialog it just opened.
 if((k==='escape'||k==='m')&&!panel.open){e.preventDefault();return show('drive')}
 if(panel.open)return
 if(k==='h'&&!trials.active)return recover(true)
 if(chatty()&&talk.key(k))return
 if(k==='p')return openPhoto()
 if(k==='t'&&selection===HELI)return rescue.magnet()
 if(k==='t'&&!tow.press()&&rescue.attached)return rescue.release()
 if(k==='g')shift()
 if(k==='r')recover()
 if(k==='b'&&trials.active&&!games.offers)startTrial()
 if(k==='n'&&trials.active&&!games.offers)return endTrial()
 if(games.key(k))return
 if(k==='x'&&(challenge.accept()||startNext()))return
 if(k==='c')nextView()
 }
 // Player two has one key for this in every vehicle.
 if(guest&&k==='x'&&selection===HELI){if(e.type==='keydown'&&!e.repeat)rescue.magnet();return}
 keys[k]=e.type==='keydown'
}
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')rumble.away()},true)
const touchWheel=createTouchWheel($('steeringWheel'),$('steerZone'),()=>talk.speak(0))
// In split screen the focus may just have gone to another view: split.js looks after that.
onkeydown=onkeyup=key;onblur=()=>{photo.rest();if(!document.body.classList.contains('duo'))keys={}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)keys={}})
createPedals($('pedals'),(key,down)=>{keys[key]=down})
// One finger looks around while others steer and drive.
let looking=null
gl.domElement.onpointerdown=e=>{talk.close();if(drag===null||e.pointerId===looking){drag=e.clientX;looking=e.pointerId}}
onpointermove=e=>{
 if(drag===null||e.pointerId!==looking)return
 // Let go outside the window.
 if(e.pointerType==='mouse'&&!e.buttons){drag=null;return}
 orbit-=(e.clientX-drag)*.008;drag=e.clientX
}
onpointerup=onpointercancel=e=>{if(e.pointerId===looking)drag=null}
let names={},tops={},hops={}
const nameOf=uid=>names[uid]??'Driver '+uid
// What friends do together, by itself.
const together=createMoments({tell:text=>rescue.notify(text),name:nameOf}),company=new Map()
function bodyOf(kept,model,p,q,v,yaw,lengths,placed,fly){
 const {droop,halfWidth,track,rearTrack=0,width}=model,pace=v.length(),up=(kept.up??=new V()).set(0,1,0).applyQuaternion(q)
 return Object.assign(kept,{p:kept.p?.copy?kept.p.copy(p):new V().copy(p),v,placed,fly:!!fly,wide:halfWidth??(max(track,rearTrack)+width)/2,
   air:!!fly||lengths.every(l=>l>droop-.02),slip:pace>.5?Math.asin(max(-1,min(1,(v.x*cos(yaw)-v.z*sin(yaw))/pace))):0,up})
}
const ownBody={}
function meet(dt){
 for(const uid of company.keys())if(!others.has(uid))company.delete(uid)
 for(const [uid,o] of others){
   if(games.bot(uid)){company.delete(uid);continue}
   const kept=company.get(uid)??{};company.set(uid,kept)
   if(o.proxy&&!trying.includes(uid))bodyOf(kept,o.model,o.proxy.p,o.proxy.q,o.proxy.v,o.proxy.yaw,o.body.slice(7,11),o.proxy.epoch,o.fly);else kept.up=null
 }
 together.update(chatty()&&!games.playing&&!photo.on?bodyOf(ownBody,sim.model,sim.p,sim.q,sim.v,sim.yaw,sim.wheels.map(w=>w.length),epoch,car.fly):null,company,dt)
}
let socket,id,others=new Map(),states=[],sequence=0,joining=true
setInterval(()=>{
 if(socket?.readyState===1&&revision>=0&&!document.hidden&&!socket.bufferedAmount)
   socket.send(JSON.stringify({revision,ping:performance.now()}))
},1500)
// Something loose here would throw the vehicle off as it arrives.
const littered=({x,z})=>rescue.near(x,z,1.15,1.85)||!!debris?.near(x,z,1.15,1.85)||
 !debris&&!!settled?.rows.some(([,X,,Z])=>abs(X-x)<2&&abs(Z-z)<2.7)
const outside=(X,Z,margin,y)=>course===1?offKitchen(X,Z,y,min(margin,2)):offLab(X,Z,margin)
// A free place on the same floor beside a friend, in plain sight of them, or null.
function beside(p){
 const ground=terrainHeight(p.x,p.z,p.y+.3)
 for(const r of [4.5,6,8,11])for(let i=0;i<12;i++){
   const turn=i*PI/6+r,X=p.x+r*sin(turn),Z=p.z+r*cos(turn)
   if(outside(X,Z,2,p.y)||[...others.values()].some(o=>hypot(o.X-X,o.Z-Z)<3)||littered({x:X,z:Z}))continue
   let clear=true
   for(const [dx,dz] of [[0,0],[1.1,0],[-1.1,0],[0,1.1],[0,-1.1]])if(abs(terrainHeight(X+dx,Z+dz,ground+1)-ground)>.45||hidden(X+dx,ground+.75,Z+dz))clear=false
   for(let k=1;clear&&k<r*2;k++){const s=k/(r*2);if(hidden(p.x+(X-p.x)*s,ground+1,p.z+(Z-p.z)*s))clear=false}
   if(clear)return {x:X,z:Z,a:turn,y:ground+.6}
 }
 return null
}
function goTo(uid){
 const friend=others.get(uid)?.proxy,spot=friend&&beside(friend.p)
 if(!spot){rescue.notify('No free place beside '+nameOf(uid)+' right now');return}
 teleport(spot);safe.push(spot)
 rescue.notify('Here is '+nameOf(uid))
}
function freeSpot(point,tidy=true){
 for(let row=0;row<8;row++)for(const column of [0,1,-1,2,-2,3,-3]){
   const X=point.x+column*LANE,Z=point.z+row*4
   if(outside(X,Z,4,point.y)||course===1&&point.y!==undefined&&abs(terrainHeight(X,Z,point.y)-point.y)>.8)continue
   if(![...others.values()].some(o=>abs(o.X-X)<2.6&&abs(o.Z-Z)<3.9)&&!(tidy&&littered({x:X,z:Z})))return {...point,x:X,z:Z}
 }
 return point
}
function moveProps(dt){
 const movers=[Object.assign(self,{id:'self',own:true,model:sim.model,p:sim.p,q:sim.q,yaw:sim.yaw,v:sim.v,omega:sim.omega,air:/heli|plane/.test(sim.model.body)?undefined:!sim.wheels.some(w=>w.load)})]
 if(!joining&&!trials.active)for(const [uid,o] of others)if(o.proxy)movers.push({id:uid,model:o.proxy.model,p:o.proxy.p,q:o.proxy.q,yaw:o.proxy.yaw,v:o.proxy.v,omega:o.proxy.omega})
 trials.bend(movers,dt)
 stages[course]?.touch?.(dt,movers,answer)
 if(!debris)return
 const pace=hypot(sim.v.x,sim.v.z)
 rescue.has(!!debris.lift(rescue.face,dt))
 const hit=debris.update(dt,[...movers,...rescue.toys,...stages[course]?.movers??[]])
 struck=max(struck,hit)
 stages[course]?.play?.(dt,debris,sim.p,(text,best)=>{if(trials.active)return;rescue.notify(text);sound.item?.(best?'win':'done',.8);rumble.pulse?.(.5,.6,.25)})
 for(const {kind,power,p} of debris.knocks.splice(0)){
   rumble.knock(power,p.distanceTo(sim.p))
   // Left and right as the camera sees it.
   const dx=p.x-cam.position.x,dz=p.z-cam.position.z,e=cam.matrixWorld.elements
   sound.knock(kind,power,p.distanceTo(sim.p),.8*(dx*e[0]+dz*e[2])/max(1,hypot(dx,dz)))
 }
 // A taxiing plane keeps its speed in one number.
 if(hit&&winged()&&!sim.air&&pace>.1)sim.pace*=min(1,hypot(sim.v.x,sim.v.z)/pace)
 if(!home.active&&!joining&&socket?.readyState===1){
   const rows=debris.report()
   for(const [index] of rows)later.delete(index)
   if(rows.length)socket.send(JSON.stringify({revision,props:rows}))
 }
}
const self={}
// What a course can do when somebody drives over something that answers.
const answer={
 play(name,loud,at,pitch){const dx=at.x-sim.p.x,dz=at.z-sim.p.z,d=hypot(dx,dz,(at.y??sim.p.y)-sim.p.y),e=cam.matrixWorld.elements;if(d<70)sound.item?.(name,loud*(1-d/70),.7*(dx*e[0]+dz*e[2])/max(8,d),pitch)},
 // In a run against the clock nobody wants to read about bubbles.
 say(text,best){if(trials.active)return;rescue.notify(text);if(best)rumble.pulse?.(.4,.5,.25)},
 notify(text,at){if(hypot(sim.p.x-at.x,sim.p.z-at.z)<45)rescue.notify(text)},
 cheer(at){if(hypot(sim.p.x-at.x,sim.p.z-at.z)<45)rumble.pulse?.(.4,.5,.25)}
}
// Drivers in a time trial or an offroad challenge, as the server names them, and what
// it was last told about this one.
let trying=[],toldTrial=null
function seclude(){
 const on=!!trials.active||games.daring
 rescue.seclude(on)
 for(const [uid,o] of others)passing(o,on||trying.includes(uid),sim.p)
 if(!on&&later.size&&debris){debris.place([...later.values()]);later.clear()}
 if(joining||socket?.readyState!==1||revision<0||toldTrial===revision+':'+on)return
 toldTrial=revision+':'+on
 socket.send(JSON.stringify({revision,trial:on}))
}
const passes=o=>o.through
let propTick=0
// Hardest hit of this frame against something upright, for the sound of it.
let struck=0
function clearPeers(){
 talk.clear()
 network.reset()
 for(const o of others.values())discard(o)
 others.clear()
 states=[]
}
function switchCourse(index){
 trials.exit();games.clear();chores.clear();hop.clear();tow.clear()
 clearPeers();later.clear()
 loadCourse(index)
 for(const {rig,root} of rigs.values())scene.add(rig.p,root)
 retire()
 governor.reset(false)
}
// A new course loads behind the loading screen. The old one stays until the new
// one can be built, and messages from the room wait until then. Nobody else in
// the room waits: this driver is just not on the course yet.
const DOWNLOAD=20000
// Without a room it is the home screen that moves to another map.
async function travel(room,queue=[],index=room.course){
 const trip=arrival={index,room,queue,states:null,here:false,warm:false,frames:0}
 const going=()=>arrival===trip
 let missing=[]
 keys={};drag=null
 for(const dialog of [panel,$('performancePanel')])if(dialog.open)dialog.close()
 cover.show(trip.index,courses[trip.index])
 try{
   missing=await boot.load(trip.index,part=>{if(going())cover.progress(.45*part)},DOWNLOAD)
   if(!going())return
   await within(scansFor(trip.index),4000)
   if(!going())return
   let built=.45
   cover.progress(built,'Building the course')
   await paintLoading()
   prepareCourse(trip.index)
   await paintLoading()
   if(!going())return
   trip.here=true
   trip.room?roomUpdate(trip.room):(switchCourse(trip.index),tourStart())
   queue.forEach(receive)
   if(trip.states)receive(trip.states)
   cover.progress(.68,'Placing objects')
   await paintLoading()
   await within(Promise.all([propsReady,boardsReady]),5000)
   if(!going())return
   cover.progress(.72,'Compiling shaders')
   await paintLoading()
   await within(quality.post?trailCamera.compile():gl.compileAsync(scene,cam),20000)
   if(!going())return
   cover.progress(.85,'Loading textures')
   await upload(gl,scene,{pause:paintLoading,going,progress:part=>cover.progress(.85+.1*part)})
   if(!going())return
   // Two frames of the whole course, still covered, and the simpler shapes of the vehicles. A hidden tab draws none.
   cover.progress(.96,'Ready to drive')
   trip.warm=true
   const limit=performance.now()+8000
   while(going()&&(trip.frames<2||crowd.busy)&&!document.hidden&&performance.now()<limit)await paintLoading()
   if(!going())return
   cover.progress(1)
   await cover.settled()
   if(!going())return
   arrival=null;keys={};last=performance.now()
   cover.hide()
   if(missing.length)rescue.notify('Some scenery is still downloading')
 }catch(e){
   console.error(e)
   if(going())cover.fail()
 }
}
// Messages that belong to the course that is still loading.
function hold(msg){
 if(Array.isArray(msg))arrival.states=msg
 else if(msg.props||msg.world||msg.roam||msg.work)arrival.queue.push(msg)
 else if(msg.course===arrival.index)arrival.room=msg
 else if(msg.course===course){
   // The host changed their mind: this course never left.
   const {queue,states}=arrival
   arrival=null;cover.hide()
   roomUpdate(msg);queue.forEach(receive)
   if(states)receive(states)
 }else travel(msg,arrival.queue)
}
// Signed in or out, bought something, or the owner changed what is locked.
function locksChanged({member},old){
 if(socket?.readyState===1&&(member||old.member))socket.send(JSON.stringify({pass:account.pass}))
 if(!run&&account.barred('vehicle',selection)){choose(START);window.notice('That vehicle is not unlocked')}
 lockCourses()
 const tab=panel.open&&!panel.classList.contains('compact')&&document.querySelector('#mtabs [aria-selected=true]')
 if(tab)show(tab.dataset.tab)
}
// Paints and best times came in from the account, on a device that did not have them.
function restore(keys){
 fleet.forEach((model,i)=>{
   if(!keys.has('paint:'+model.id))return
   builds[i]=tune(model,paintOf(model))
   if(i===selection)paint(builds[i].settings[0])
 })
 times.renew()
 treasure.load()
}
// The home screen says who is signed in, or how to join.
function homeAccount(){
 const card=$('haccount'),m=account.member,[name,detail]=card.querySelectorAll('p b,p span')
 card.hidden=!account.offered
 card.classList.toggle('in',!!m)
 name.textContent=m?m.name:'You are not signed in'
 detail.textContent=m?'Signed in':account.joinable?'Save your times and finds on every device':'Sign in to get your times and finds'
 $('hjoin').hidden=!!m||!account.joinable;$('hsignin').hidden=!!m;$('hme').hidden=!m
}
// The home screen: who is signed in, and the way to the shop.
function lockCourses(){
 homeAccount()
 $('homeShop').hidden=!account.shop
 document.body.classList.toggle('shop',account.shop)
}
$('homeShop').onclick=()=>account.show('shop')
$('hjoin').onclick=()=>account.join()
$('hsignin').onclick=()=>account.show('signin')
$('hme').onclick=()=>account.show('manage')
// open: whether everybody finds this lobby. null for the open session, which always is.
// evening: the light on this course, the same for everybody in the room.
let evening=false
const likesEvening=()=>{try{return localStorage.getItem('rc.light')==='evening'}catch{return false}}
function askLight(on){
 if(socket?.readyState===1)socket.send(JSON.stringify({revision,evening:on}))
}
// Whom this browser blocked, and who of them is in this room.
const blockList=createBlocked()
let hushed=new Set()
let lobbyCode=null,open=null,besideHost=false,crashNews=sentinel.crashed
function roomUpdate(msg){
 host=msg.host;names=msg.names??{};tops=msg.tops??{};hops=msg.hops??{};talk.keep(new Set(Object.keys(names).map(Number)));lobbyCode=msg.code??null;open=msg.listed??null
 if(open!==null&&lobbyCode&&!guest)try{localStorage.setItem('lastLobby',lobbyCode)}catch{}
 const firstJoin=revision===-1
 evening=!!msg.evening
 const changed=course!==msg.course
 if(revision!==msg.revision){debris?.reset();later.clear()}
 revision=msg.revision
 if(changed){
   switchCourse(msg.course)
 }
 stages[course]?.dusk?.set(evening,changed||firstJoin||home.active)
 // A room starts in the light its host drove in last.
 if(firstJoin&&host===id&&!guest&&Object.keys(names).length===1&&likesEvening()!==evening)setTimeout(askLight,300,likesEvening())
 if(changed||firstJoin){
   // Whoever comes later starts beside the host, if that is far from the start.
   besideHost=firstJoin&&host!==id
   openCourse()
   safe=[camp]
   joining=true
   teleport(place(msg.slot))
   orbit=.32
   keys={}
   if(changed)panel.close()
 }
 if(panel.open)redraw()
}
// Holds this seat's place through a reload or a lost connection.
let seat=null
try{seat=sessionStorage.getItem(storage+'seat')}catch{}
seat??=roomCode()
try{sessionStorage.setItem(storage+'seat',seat)}catch{}
function receive(msg){
 if(typeof msg==='number'){id=msg;return}
 if(Number.isFinite(msg.pong)){const rtt=performance.now()-msg.pong;stats.pong(rtt);slow=rtt>180?min(6,slow+1):max(0,slow-1);networkLead=Math.min(.25,quickest.hear(rtt)/1000);return}
 if(msg.account){account.reload();return}
 if(msg.times){if(!run)times.load();return}
 if(msg.fits){reader.learn(msg.fits);return}
 if(Array.isArray(msg))msg=reader.read(msg)
 if(msg.notice){if(msg.notice==='The twine snapped')games.say(msg.notice,'bad');else rescue.notify(msg.notice);return}
 if(msg.deed){heardDeed(msg.deed);return}
 if(msg.quiet){hushed=new Set(msg.quiet);redraw();return}
 if(msg.blocked){
   const {name,told}=msg.blocked
   blockList.add(msg.blocked)
   rescue.notify(told?name+' is reported and blocked. Thank you.':told===false?name+' is blocked. The report could not be sent.':name+' is blocked')
   return
 }
 if(msg.said){if(chatty())talk.receive(msg.said,msg.near,uid=>others.get(uid)?.seen);return}
 if(arrival&&!arrival.here){hold(msg);return}
 if(msg.roam||msg.work){if(msg.revision===revision){if(msg.roam)games.receive(msg.roam);if(msg.work)chores.receive(msg.work,!!msg.roam)}return}
 if(msg.props){receiveProps(msg);return}
 if(msg.world){if(msg.revision===revision){trying=msg.trials??[];rescue.receive(msg,id)}return}
 if(!Array.isArray(msg)){msg.course===course?roomUpdate(msg):travel(msg);return}
 states=msg
 $('players').textContent=max(1,msg.filter(([uid])=>!games.bot(uid)).length)+(slow>3?' · SLOW':' ONLINE');$('dot').style.background=slow>3?'#ffc24a':'#99f7ab'
 for(let [uid,X,Z,A,S,N,F,...body] of msg){
 if(uid===id)continue
 const base=fleet[body[11]]||fleet[START]
 const settings=clean(body.slice(12,13))
 const other=others.get(uid)
 if(other?.model.base!==base){
   if(other)discard(other)
   others.set(uid,makeRig(scene,tune(base,settings)))
 }else if(settings.some((n,i)=>n!==other.model.settings[i])){
   const model=tune(base,settings)
   if(other.fly)other.model=model;else fitVehicle(other,model)
 }
 const rig=others.get(uid)
 const [height,qx,qy,qz,qw]=body
 const [turn=0,parked=0,seq]=body.slice(38)
 if(seq===undefined||rig.seq!==seq){
   const proxy={model:rig.model,p:new V(X,height,Z),q:new T.Quaternion(qx,qy,qz,qw).normalize(),
     epoch:body[45],yaw:A,v:new V(N,body[46]??0,F).clampLength(0,36),omega:new V(0,T.MathUtils.clamp(turn,-8,8),0),parked:!!parked,age:0,stamp:body[47]}
   const old=rig.proxy,now=performance.now()
   const lead=networkLead+(rig.delay??=createDelay())(proxy.stamp,now)
   if(!old||old.epoch!==proxy.epoch||old.p.distanceToSquared(proxy.p)>100)rig.ready=false
   Object.assign(rig,{X,Z,body,proxy:reconcile(old,proxy,lead,network.record),seq})
 }
 }
 for(const [uid,o] of others)o.uid=uid
 for(let [k,o] of others)if(!msg.some(v=>v[0]===k)){discard(o);others.delete(k)}
 if(joining&&!arrival){
   joining=false
   if(crashNews){crashNews=false;rescue.notify('The game closed unexpectedly. Graphics are on '+quality.name+' now.')}
   const lead=besideHost&&others.get(host)
   besideHost=false
   if(lead?.proxy&&!lead.fly&&!winged()&&selection!==HELI&&!run&&!trying.includes(host)&&hypot(lead.X-x,lead.Z-z)>50){
     const spot=beside(lead.proxy.p)
     if(spot){teleport(spot);safe=[camp,spot];return}
   }
   // The own place, or else the first free one from the middle of the start.
   let spot=freeSpot({x,z,a})
   if(abs(spot.x-x)+abs(spot.z-z)>.01)spot=freeSpot(camp)
   if(spot.x!==x||spot.z!==z)teleport(spot)
 }
}
// An update or a restart of the server forgets its rooms. Whoever is back first
// opens this one again on the course it was on.
const lastCourse=()=>revision>=0?'&on='+course:''
window.carryOn=()=>location.pathname+location.search+(home.active?'':lastCourse())
// This page, for as long as it is open.
const page=roomCode()
// The players on one screen share the first one's.
const party=guest?parent.roomParty:window.roomParty=page
// A split view that closes has left on purpose, so nobody waits for it.
if(guest)addEventListener('pagehide',()=>socket?.close(4001))
let heard=0,quiet=0,tries=0,slow=0
function connect(){
 if(revision>=0)query=query.replace(/&on=\d/g,'')+lastCourse()
 // Only for this visit: it does not belong in a link for others.
 else if(params.has('on'))moved(location.pathname+location.search.replace(/&on=\d/g,''))
 socket=new WebSocket(location.origin.replace('http','ws')+'/play'+(query||'?')+'&seat='+seat+'&page='+page+'&party='+party+'&player='+driver.screen+'&driver='+encodeURIComponent(driver.name))
 socket.onopen=()=>{
   toldTrial=null
   tries=0
   for(const part of blockList.parts())socket.send(JSON.stringify({blocks:part}))
   window.checkBuild?.()
   // Back after a lost connection.
   if(revision>=0&&!run)times.load()
 }
 socket.onmessage=e=>{heard=performance.now();receive(JSON.parse(e.data))}
 socket.onclose=lost
}
function lost(e){
 if(arrival&&!arrival.here){arrival=null;cover.hide()}
 rescue.clear();games.clear();chores.clear();hop.clear();tow.clear();clearPeers();quickest.reset();networkLead=0;host=null
 // The host sent this player away.
 if(e.code===4003){
   if(!guest){try{sessionStorage.setItem('removed',e.reason||'Removed')}catch{}location.href=location.pathname}
   return
 }
 if(e.code===4008){
   if(guest){
     parent.notice?.('No room for player '+seatNumber+': every place is taken.')
     seats.leave(seatNumber)
   }else{
     $('players').textContent='ROOM FULL'
     $('dot').style.background='orange'
     show('friends')
     const full=document.createElement('p')
     full.id='info'
     full.textContent='Every seat is taken. Go to the main menu to find another drive, or host your own.'
     menu.panes.friends.prepend(full)
   }
   return
 }
 $('players').textContent='OFFLINE';$('dot').style.background='orange';setTimeout(connect,min(5000,300*2**tries++))
}
// A connection can die without a word, for one when a phone changes networks. The
// room is never silent this long.
setInterval(()=>{
 quiet=socket&&revision>=0&&socket.readyState<2&&performance.now()-heard>4000?quiet+1:0
 if(quiet<2)return
 quiet=0;heard=performance.now()
 socket.onopen=socket.onmessage=socket.onclose=null
 socket.close();lost({})
},1000)
// Home screen. Until a drive is chosen the own vehicle stands beside the menu and nothing is sent to the server.
let query=location.search
try{const why=sessionStorage.getItem('removed');if(why){sessionStorage.removeItem('removed');setTimeout(()=>window.notice(why==='Kept out'?'You cannot play in public drives for now. Private ones still work.':why==='Blocked'?'You cannot join that drive.':'The host sent you out of that drive.'),1500)}}catch{}
const home=createHome({roam:()=>roam(),quick:()=>driver.ready(quickPlay),show:tab=>show(tab),shown:()=>({title:fleetNotes[selection][0],kind:fleetNotes[selection][1]+' · '+courses[course],map:courses[course]})})
function tourStart(){
 const start=winged()?{...threshold(runways[course][0]),strip:true}:camp
 safe=[start]
 teleport(start)
}
setInterval(()=>{
 if(joining||arrival||socket.readyState!==1||socket.bufferedAmount)return
 const now=performance.now(),still=now-truth>400
 // Nothing new since last time, unless the game stands still, as in a hidden tab.
 if(truth===told&&!still)return
 told=truth
 socket.send(JSON.stringify({revision,state:[x,z,a,speed,still?0:sim.v.x,still?0:sim.v.z,sim.p.y,...sim.q.toArray(),sim.steer,sim.spin,...sim.wheels.map(w=>w.length),selection,...sim.model.settings,still?0:sim.omega.y,0,sequence=(sequence+1)%10000,...sim.wheels.map(w=>w.spin),epoch,still?0:sim.v.y,stamp(still?now:truth)].map(v=>+v.toFixed(5))}))
},33)
// ---- The menu: Drive, Map, Vehicle, Friends, Tests and Settings, page by page as in the Unreal version ----
const panel=$('panel'),menu=createMenu(tab=>{if(panel.open)draw(tab)})
$('close').onclick=()=>panel.close()
// Actions that leave the menu close it first.
const act=run=>()=>{panel.close();run()}
// Indexed like `fleet`: title, kind and what it is for. Null: no longer in the game.
const fleetNotes=[
 null,
 ['Mud Newt','Trails and rocks','Open-top crawler on big soft tires. Turns tightly on narrow trails.'],
 ['Kestrel H1','In the air','Flies, and lifts things with a magnet.'],
 ['Apex 27','Racing','Low and fast. Built for the race circuits.'],
 ['Hay Bale','Trails and rocks','Classic pickup crawler with a soft suspension.'],
 ['Swift A1','In the air','Short take-offs, loops and rolls. Flies the ring trials.'],
 ['Crumpet','Racing','British roadster with racing stripes. Quick on roads, happy to slide.'],
 ['Gravel Hare 88','Racing','All-wheel drive and a wing to match. Happiest sideways.'],
 ['Bog Badger 500','Trails and rocks','Farm quad on big soft tires. Quicker than the trucks, with a cushy ride on rough ground.'],
 null,
 ['Balsa Biplane','In the air','Slow, light and easy to turn. Flies the ring trials.'],
 ['Rock Toad','Trails and rocks','Four-door crawler with a loaded roof rack. Steady climber with a planted ride.'],
 ['Paper Plane','In the air','A folded sheet of A4 with two tiny motors. The slowest and gentlest to fly.'],
 ['Tall Order','Dirt and big air','Pops wheelies, holds them as long as you like and flips fast in the air.'],
 ['Skitter 8','Dirt and big air','Light, quick and planted. Loves jumps and rough ground.'],
 ['Clay Comet 14','Dirt and big air','Full throttle and some steering swing the tail out. Steer it with the pedal.'],
 ['Cragjack 4','Dirt and big air','Steers with all four wheels and climbs what stops the others.'],
 ['Dust Baron 52','Dirt and big air','Long, soft suspension. Floats over ruts and slides wide out of corners.'],
 ['Quick Finch 71','Racing','The fastest car here. Its wings press it down harder the faster it goes.']
]
const fleetGroups=[['Racing',[7,3,18,6]],['Trails and rocks',[4,1,11,8]],['Dirt and big air',[13,14,17,16,15]],['In the air',[5,10,12,2]]]
const LOW_GEAR=[1,4,8,11,13,16,17]
const mapNotes={1:['Laps on the worktop, trials over food and dishes','card-map-kitchen.webp'],3:['Ramps, bumps and slopes to test every vehicle','card-map-proving.webp']}
const count=(n,what)=>n+' '+what+(n===1?'':'s')
// How many trials of each kind a map has, or what one vehicle can enter there.
function tally(index,body){
 const list=events.filter(e=>e.course===index&&(body===undefined||eligible(e,body))),of=is=>list.filter(is).length
 return [[of(e=>!e.offroad&&!e.ring),'time trial'],[of(e=>e.offroad),'offroad trial'],[of(e=>e.ring),'ring trial']].filter(([n])=>n)
}
const chips=list=>{const box=document.createElement('div');box.className='chips';for(const text of list){const s=document.createElement('span');s.textContent=text;box.append(s)}return box}
const words=(text,className='say')=>{const p=document.createElement('p');p.className=className;p.textContent=text;return p}
// A heading with a word at its right end.
const aside=(grid,text)=>{const s=document.createElement('small');s.textContent=text;grid.parentNode.querySelector('h3').append(s);return grid}
// A press that asks first: the second one within a few seconds does it.
function sure(b,ask,run){
 const title=b.querySelector('.ttl')??b.lastChild,small=b.querySelector('.dtl'),was=title.textContent,note=small?.textContent
 let timer=0
 b.onclick=()=>{
   if(timer){clearTimeout(timer);timer=0;run();return}
   title.textContent=ask;if(small)small.textContent='Press again'
   timer=setTimeout(()=>{timer=0;title.textContent=was;if(small)small.textContent=note},4000)
 }
 return b
}
// A player of a split screen without controls yet reads about the controller.
const onPad=()=>activePad!==null||document.body.classList.contains('unmanned')
const byTouch=()=>document.body.classList.contains('touch')&&!onPad()

// ---- What to press
// The other half of a shared keyboard, and what that leaves player one.
function guestControls(){
 const always=[['Recover','Backspace'],['Camera','.']]
 if(winged())return [['Throttle','Right Shift'],['Slow down, flaps and brakes','Enter'],['Roll left or right','← →'],['Climb','↓'],['Dive','↑'],['Back to the runway','Backspace'],['Camera','.']]
 if(selection===HELI)return [['Fly','↑ / ↓'],['Turn','← / →'],['Up / down','Enter / Right Shift'],['Magnet','/'],...always]
 return [['Drive and steer','Arrow keys'],['Brake and drift','Enter'],...LOW_GEAR.includes(selection)?[['Shift 4H / 4L',',']]:[],['Start a trial at its line','/'],['Slow, precise throttle','Right Shift'],...always]
}
function controlRows(){
 const pad=onPad(),air=selection===HELI,plane=winged(),shared=document.body.classList.contains('duo')
 if(guest&&!pad&&!byTouch())return guestControls()
 if(byTouch()){
   if(plane)return [['Roll left or right','Slide sideways'],['Climb','Slide down'],['Dive','Slide up'],['Throttle','Hold Throttle'],['Slow down and land','Hold Slow'],['Look around','Drag the scenery']]
   if(air)return [['Turn','Slide on the left side'],['Fly','Forward / Back'],['Height','Rise / Lower'],['Magnet','Tap H1']]
   return [['Steer, or tilt in the air','Slide on the left side'],['Drive','Hold Throttle'],['Brake, then reverse','Hold Brake'],['Brake and drift','Tap Drift while you steer'],...LOW_GEAR.includes(selection)?[['Shift 4H / 4L','Tap the gear']]:[],['Hook the twine on','Tap the ring'],['Look around','Drag the scenery'],['Horn','Tap the middle of the wheel'],['Menu','Tap Menu']]
 }
 const rows=pad?air?[['Fly','Left stick'],['Turn, look up and down','Right stick'],['Up / down','RT / LT'],['Magnet','X'],['Winch','D-pad up / down'],['Recover','B']]
   :plane?[['Throttle','RT'],['Slow down, flaps and brakes','LT'],['Roll, climb and dive','Left stick'],['Rudder','LB / RB'],['Look around, up and down','Right stick'],['Back to the runway','B']]
   :[['Drive / reverse','RT / LT'],['Steer, or tilt in the air','Left stick'],['Look around, up and down','Right stick'],['Brake and drift','A'],['Slow, precise throttle','LB'],['Recover','B']]
  :air?[['Fly','W / S'],['Turn','A / D'],...shared?[]:[['Strafe','Z / X']],['Up / down','Space / Shift'],['Magnet','T'],...shared?[]:[['Winch','Q / F']],['Recover','R']]
   :plane?[['Throttle','W'],['Slow down, flaps and brakes','S'],...shared?[['Roll left or right','A / D'],['Climb','Numpad 5'],['Dive','Numpad 8']]:[['Roll left or right','← →'],['Climb','↓'],['Dive','↑'],['Rudder','A / D']],['Back to the runway','R']]
   :[['Drive and steer','W A S D'],...shared?[]:[['Tilt in the air','Arrow keys']],['Brake and drift','Space'],['Slow, precise throttle','Shift'],['Recover','R']]
 if(LOW_GEAR.includes(selection))rows.push(['Shift 4H / 4L',pad?'X':'G'])
 if(!air&&!plane)rows.push(['Hook the twine on',pad?'D-pad down':'T'],['Hooked: wind in, let out',pad?'D-pad up / down':'Q / F'],...pad?[['Hooked: unhook','RB']]:[],['Back to camp',pad?'D-pad up':'H'])
 if(!air)rows.push(['Start a trial at its line',pad?'X':'X'])
 rows.push(['Camera',pad?'Y':'C'])
 if(!air)rows.push(['Retry trial',pad?'D-pad left':'B'],['Exit trial',pad?'D-pad right':'N'])
 if(!pad&&!shared)rows.push(['Photo mode','P'])
 rows.push(['Horn',pad?'D-pad right':'E'],['Greet friends',pad?'D-pad left':'V'],['Menu',pad?'☰':'Esc'])
 return rows
}
// What each of the game's own designs is best at.
const back=()=>onPad()?'left stick down':byTouch()?'slide down on the left side':'hold the Down arrow'
const ways={
 [TALL]:()=>'From a stop, full throttle pops the nose up. Pull back to ride on two wheels ('+back()+') and push forward to drop it. In the air, the same move flips it quickly.',
 [SKITTER]:()=>'Hit the jumps flat out and level it in the air: '+back()+' raises the nose. To slide, hold the drift button a little longer than in other cars.',
 [COMET]:()=>'More than half steering at full throttle swings the tail out by itself. Ease off the throttle and it grips again. The wing presses it down the faster you go.',
 [FORMULA]:()=>'The wings press it down, so it grips harder the faster you go. Ease off well before a tight bend, turn in, and get back on the throttle early.',
 [CRAG]:()=>'All four wheels steer, most at full lock, so it turns on the spot at low speed. For rocks and hills, shift to 4L and keep a steady throttle.',
 [BARON]:()=>'Let the suspension work: keep the throttle on over ruts and rollers. Hold full throttle and full steering and it slides by itself. Ease off and it grips again.'
}
function tip(index=selection){
 if(fleet[index].body==='plane')return 'Hold the throttle and pull back to take off. To turn, roll to one side, then pull back gently. Let go and the plane levels out. With some height, keep holding for rolls and loops. To land, line up with a runway and hold '+(onPad()?'LT.':byTouch()?'Slow.':guest?'Enter.':'S.')
 if(index===HELI)return 'Hover above something loose, lower the magnet near its top and switch it on to pick it up. Release the controls to hover.'
 if(ways[index])return ways[index]()
 if(course===3)return 'Pick a start for each handling test, or drive east under the camper van for the Garage Circuit and two offroad trials.'
 if(fleet[index].road)return 'Follow the cream arrows. Ease off over the jumps, and tap the brake as you turn in to drift.'
 return 'Take 4L up the Flour Alps or over Pantry Pass. Past them lie the Spud Quarry, the sink, the hob and the Chopping Block. The Kitchen Cup circuit is south, in 4H. On the dinner table to the east waits the Pizza Run, with two more trials north of it.'
}

// ---- Drive
// Lines up on a start without starting anything.
const line=(spot,level=course!==3)=>act(()=>{
 if(trials.active)trials.exit()
 if(level&&low)shift()
 const start=freeSpot(spot)
 teleport(start);safe.push(start);challenge.renew()
})
function drivePane(pane){
 const [now,things]=columns(pane),run=trials.active,open=events.filter(e=>e.course===course&&eligible(e,sim.model.body))
 pane.firstChild.classList.add('drive')
 const resume=assign(tile('Resume',()=>panel.close(),{icon:'play',detail:'Back to the wheel'}),'menu','Resume');resume.classList.add('hot')
 section(now,'',[resume],'tiles one')
 if(run)section(now,'Current run',[
  assign(tile('Start again',act(()=>startTrial()),{icon:'retry',detail:trials.event.name}),'y','Start again'),
  tile(trials.event.offroad?'Exit trial':trials.event.ring?'Exit ring trial':'Exit time trial',act(endTrial),{icon:'flag',id:'trialStart',detail:'Go back to free roam'})
 ],'tiles one')
 const quick=[
  assign(button('Recover',act(()=>recover()),{icon:'recover'}),'x','Recover'),
  button(winged()?'Main runway':'Back to camp',act(()=>recover(true)),{icon:'camp'}),
  ...guest?[]:[button('Main menu',leaveRoom,{icon:'home'})],
  ...photoMay()?[button('Photo mode',act(openPhoto),{icon:'photo',id:'photoMode'})]:[]
 ]
 if(!seats.full&&!document.body.classList.contains('touch'))quick.push(button('Add player',act(()=>seats.join(null)),{icon:'split',id:'addPlayer'}))
 if(seats.active){const b=button(guest?'Leave':'End split',null,{icon:'close'});quick.push(sure(b,'Press again',act(()=>seats.leave(guest?seatNumber:undefined))))}
 section(now,'',quick,'grid quick')
 const info=words(tip());info.id='info';now.append(info)
 if(run){section(things,'Specials',[],'');things.lastChild.remove();return}
 games.menu(section,tile,act,things);games.dares(section,tile,act,things)
 if(!games.on){
   const goals=specials.lines.map(({title,how,value,done})=>{const t=tile(title,null,{icon:done?'check':'route',detail:how,value});t.classList.add('still');t.classList.toggle('done',done);return t})
   const another=sure(tile('Another card',null,{icon:'next',detail:'Three other goals instead'}),'Really another one?',()=>{specials.another();redraw()})
   another.querySelector('.dtl').dataset.sure='This card is gone then'
   aside(section(things,'Specials',[...goals,another],'tiles'),specials.lines.filter(l=>l.done).length+' of 3 done, '+count(specials.cards,'card')+' filled').id='specials'
 }
 if(course===1&&!games.on){
   const jobs=jobsHere().map(({id:job,name,what,start})=>tile(name,act(()=>{if(winged()||selection===HELI)choose(landRig);const spot=freeSpot(start);teleport(spot);safe.push(spot)}),{icon:games.done(job)?'check':'box',detail:what,value:games.done(job)?'Done':'Not done yet'}))
   aside(section(things,'Kitchen jobs, go there',jobs,'tiles'),jobsHere().filter(j=>games.done(j.id)).length+" of "+jobsHere().length+' done').id='jobs'
 }
 const friends=friendIds().filter(uid=>states.some(([n])=>n===uid))
 if(friends.length){
   section(things,'With a friend, anywhere',moments.map(({id:what,name,how})=>{const t=tile(name,null,{icon:together.found.includes(what)?'check':'users',detail:how,value:together.found.includes(what)?'Done':'Not yet'});t.classList.add('still');return t}),'tiles').id='moments'
   if(!winged())section(things,'Go to a friend',friends.map(uid=>button(nameOf(uid),act(()=>goTo(uid)),{icon:'route'})),'grid quick')
 }
 const clocked=open.filter(e=>!e.offroad),climbs=open.filter(e=>e.offroad)
 const value=event=>{const best=trials.best(event.id,sim.model.id);return best?clock(best.time):trials.outdated(event.id,sim.model.id)?'New layout':'No time yet'}
 const record=event=>{const [top]=times.board(event.id);return top?'. Record '+clock(top.time)+' by '+top.name:''}
 if(clocked.length)section(things,'Race the clock',clocked.map((event,i)=>tile(event.name,act(()=>enter(event)),{icon:event.ring?'plane':'flag',id:i?undefined:'trialStart',detail:(event.ring?'Ring trial':'Time trial')+record(event),value:value(event)})),'tiles')
 if(climbs.length){
   const medals=climbs.map(event=>{const best=trials.best(event.id,sim.model.id);return best?medalOf(event,best):''})
   aside(section(things,'Offroad trials',climbs.map((event,i)=>{const t=tile(event.name,act(()=>enter(event)),{icon:'peak',detail:event.grade+record(event),value:medals[i]?medals[i]+', '+value(event):value(event)});if(medals[i])t.dataset.medal=medals[i].toLowerCase();return t}),'tiles'),medals.filter(m=>m==='Gold'||m==='Platinum').length+' of '+climbs.length+' Gold in this vehicle').id='climbs'
 }
 if(open.length)section(things,'Only drive to a start',open.map(event=>button(event.name,winged()?act(()=>{const r=nearestRunway(event.gates[0].x,event.gates[0].z);teleport({...threshold(r),strip:true});challenge.renew()}):line(event.start??{x:event.gates[0].x,z:event.gates[0].z,a:event.gates[0].a??0}))),'grid quick').id='starts'
 else things.append(words('Nothing to win here with this vehicle','lone'),words('Explore, or pick another vehicle for time trials, offroad trials and ring trials.'))
}

// ---- Map
function mapPane(pane){
 pane.append(Object.assign(document.createElement('h3'),{textContent:home.active?'Pick a map':'Pick a map. '+(onScreen()>1?'Everybody comes along.':'Your vehicle comes along.')}))
 const mayPick=home.active||host===id,cards=maps.filter(i=>i===course||!account.barred('course',i)).map(i=>{
   const b=document.createElement('button'),title=document.createElement('strong'),about=document.createElement('span')
   b.className='mapCard';b.style.backgroundImage='url('+boot.url(mapNotes[i][1])+')'
   title.textContent=courses[i];about.textContent=mapNotes[i][0]
   b.append(title,about,chips(tally(i).map(([n,what])=>count(n,what))))
   b.setAttribute('aria-pressed',String(i===course))
   if(i===course){const here=document.createElement('em');here.textContent='You are here';b.append(here)}
   b.disabled=!mayPick&&i!==course
   b.onclick=()=>{
     panel.close()
     if(i===course)return
     if(home.active)travel(null,[],i)
     else if(socket?.readyState===1)socket.send(JSON.stringify({revision,course:i}))
   }
   return b
 })
 const grid=document.createElement('div');grid.id='courses';grid.className='maps';grid.append(...cards);pane.append(grid)
 if(!mayPick)pane.append(words(host==null?'Connecting…':nameOf(host)+' hosts this drive and picks the map.'))
 pane.append(...[account.perkRow('course'),account.shopRow('course')].filter(Boolean))
}

// ---- Vehicle
const cardOf=index=>boot.card(fleet[index].id)
function pickTile(title,run,{image,swatch,on,locked}={}){
 const b=document.createElement('button'),shot=document.createElement('span'),name=document.createElement('b')
 b.className='pick';shot.className='shot';name.textContent=title
 if(image){const i=new Image();i.alt='';i.src=image;shot.append(i)}
 if(swatch!==undefined){const i=document.createElement('i');i.style.background='#'+swatch.toString(16).padStart(6,'0');shot.append(i)}
 b.append(shot,name);b.setAttribute('aria-pressed',String(!!on));b.onclick=run
 if(locked){b.classList.add('locked');b.onclick=()=>{};b.setAttribute('aria-disabled','true')}
 return b
}
function vehiclePane(pane){
 const [mine,all]=columns(pane),hero=document.createElement('div')
 pane.firstChild.classList.add('garage');hero.id='ride';mine.append(hero)
 let shown=-1
 function introduce(index){
   if(index===shown)return
   shown=index
   const [name,kind,about]=fleetNotes[index],image=new Image(),box=document.createElement('div'),title=document.createElement('strong'),model=fleet[index],here=tally(course,model.body)
   image.alt='';image.src=cardOf(index);title.textContent=name
   const medals=events.filter(e=>e.course===course&&e.offroad&&eligible(e,model.body)&&trials.best(e.id,model.id)).length
   box.append(title,words(kind,'kind'),words(about),chips([...here.map(([n,what])=>count(n,what)+' here'),...medals?[count(medals,'medal')+' won']:[],...LOW_GEAR.includes(index)?['4H and 4L gears']:[],...index===HELI?['Magnet and winch']:[]]),document.createElement('hr'),words(tip(index)))
   hero.replaceChildren(image,box)
 }
 introduce(selection)
 const shop=[account.perkRow('vehicle'),account.shopRow('vehicle')].filter(Boolean)
 if(shop.length)section(mine,'',shop,'lead')
 const follow=(b,index)=>{b.addEventListener('focus',()=>introduce(index));b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')introduce(index)});return b}
 all.id='vehicles'
 for(const [kind,list] of fleetGroups){
   const free=list.filter(i=>i===selection||!account.barred('vehicle',i))
   if(free.length)section(all,kind,free.map(index=>follow(pickTile(fleetNotes[index][0],act(()=>choose(index)),{image:cardOf(index),on:index===selection}),index)),'picks')
 }
 const finds=looks.finds(),worn=builds[selection].settings[0],more=at=>at-finds+' more to find'
 const paints=[pickTile('Factory',()=>{paint(0);redraw()},{image:cardOf(selection),on:worn<EARNED}),...earnedPaints.map(([name,color,at],i)=>finds<at?pickTile(more(at),null,{swatch:color,locked:true}):pickTile(name,()=>{paint(EARNED+i);redraw()},{swatch:color,on:worn===EARNED+i}))]
 aside(section(all,'Paint',paints.map(b=>follow(b,selection)),'picks small'),finds+' found: golden nuts, Kitchen jobs, cards of Specials').id='paints'
 section(all,'On the antenna',toppers.map(([name,file,at],i)=>{const image=file?boot.card(file.toLowerCase()):undefined
   return follow(finds<at?pickTile(more(at),null,{image,locked:true}):pickTile(name,()=>{looks.pick(i);redraw()},{image,on:looks.mine()===i}),selection)}),'picks small').id='toppers'
}

// ---- Friends
// A drive of one's own counts as alone until somebody else comes or the player opens it.
let hosting=false,typedRoom='',listing=null,friend=null,asking=''
const friendIds=()=>Object.keys(names).map(Number).filter(uid=>uid!==id)
const alone=()=>home.active||!open&&!hosting&&friendIds().length<onScreen()
const letters=text=>{const box=document.createElement('div');box.className='letters';for(let i=0;i<4;i++){const s=document.createElement('b');s.textContent=text[i]??'';s.classList.toggle('on',i===text.length);box.append(s)}return box}
const leaveRoom=()=>{socket?.close(4001);location.href=location.pathname}
const ask=async path=>{try{const r=await fetch(path,{cache:'no-store',headers:blockList.headers(driver.screen),signal:AbortSignal.timeout(6000)});return r.ok?await r.json():null}catch{return null}}
// Goes to another room without loading the page again. Split screens follow.
function enterRoom(q){
 if(guest){location.replace(location.pathname+'?room='+encodeURIComponent(q.get('room')));return}
 const again=socket
 if(again){again.onclose=again.onmessage=again.onopen=null;again.close(4001)}
 trials.exit();rescue.clear();games.clear();chores.clear();tow.clear();clearPeers();quickest.reset()
 names={};states=[];networkLead=0;host=null;id=undefined;revision=-1;joining=true;params.delete('on')
 hosting=q.has('hosting');q.delete('hosting');listing=friend=null
 moved('?room='+encodeURIComponent(q.get('room')));query='?'+q
 view=0;keys={};drag=null
 panel.close();home.leave();connect()
 seats.follow?.()
}
const ownRoom=async extra=>{const made=await ask('/room-code.json');return new URLSearchParams({room:made?.code??roomCode(),name:'Free roam',course,...extra})}
// The ways into free roam, from the home screen and from Friends. A name is asked for first if this browser has none.
const roam=()=>driver.ready(async()=>enterRoom(await ownRoom()))
async function quickPlay(){
 const best=await ask('/quick.json?seat='+encodeURIComponent(seat))
 if(best?.room&&!best.create)return enterRoom(new URLSearchParams({room:best.room}))
 enterRoom(best?.room?new URLSearchParams({room:best.room,name:'Free roam',course,listed:'1'}):await ownRoom({listed:'1'}))
}
function hostDrive(everybody){
 driver.ready(async()=>{
   if(home.active||revision<0)return enterRoom(await ownRoom({hosting:'1',...everybody&&{listed:'1'}}))
   hosting=true
   if(everybody&&socket?.readyState===1)socket.send(JSON.stringify({revision,listed:true}))
   redraw()
 })
}
async function joinRoom(code){
 asking='Looking for '+code+'…';redraw()
 const answer=await ask('/room.json?code='+code)
 asking=!answer?'Can’t reach the game server. Try again.':!answer.found?'No drive has the code '+code+'. Check it with the host.':answer.full?'That drive is full. All 16 places are taken.':''
 if(asking){typedRoom='';return redraw()}
 typedRoom='';driver.ready(()=>enterRoom(new URLSearchParams({room:answer.room})))
}
function typeCode(letter){
 asking=''
 typedRoom=letter==='erase'?typedRoom.slice(0,-1):(typedRoom+letter).replace(/[^A-Z]/gi,'').toUpperCase().slice(0,4)
 redraw()
}
async function showList(){
 listing=[];redraw()
 const found=await ask('/lobbies.json')
 if(listing){listing=readLobbies(found).filter(l=>l.drivers);listing.failed=!found;redraw()}
}
// Said on the page of somebody: what to do about them.
const reports=[['name','Bad name'],['driving','Bad driving']]
function friendsPane(pane){
 const nameRow=()=>{const b=button(driver.name?'Your name: '+driver.name:'Choose your name',()=>driver.ask(),{icon:'user',id:'nameSwitch'});return b}
 const away=guest?[]:blockList.list
 const unblock=()=>sure(button('Blocked players: '+away.length,null,{icon:'lock',id:'blocked'}),'Unblock all? Press again',()=>{for(const {print} of away){blockList.remove(print);socket?.readyState===1&&socket.send(JSON.stringify({unblock:print}))}redraw()})
 const [left,right]=columns(pane)
 pane.firstChild.classList.add('friends')
 if(alone()&&!guest){
   const first=tile('Host for friends',()=>hostDrive(false),{icon:'play',detail:'Opens this map to your friends and gives you a room code',id:'hostFriends'});first.classList.add('hot')
   section(left,'Start a drive',[first,
     tile('Host for everybody',()=>hostDrive(true),{icon:'users',detail:'Anybody can come in, friends also with the code',id:'hostAll'}),
     tile('Public drives',showList,{icon:'route',detail:'Choose one that is open to everybody',id:'publicDrives'})],'tiles one')
   const plain=section(left,'',[nameRow(),...away.length?[unblock()]:[]],'grid stack')
   let last=null
   try{last=localStorage.getItem('lastLobby')}catch{}
   if(/^[A-Z]{4}$/.test(last??'')&&last!==lobbyCode)ask('/room.json?code='+last).then(r=>{if(r?.found&&!r.full&&plain.isConnected)plain.prepend(button('Join '+last+' again',()=>joinRoom(last),{icon:'users',id:'joinAgain'}))})
   left.append(words('Up to 16 can drive together, up to 4 of them at one screen. You see each other’s vehicles and can bump into them.'),words('Works over the internet. Everybody needs the same version of the game.'))
   if(listing){
     section(right,'Public drives',[...listing.map(l=>{const t=tile(l.name,()=>driver.ready(()=>enterRoom(new URLSearchParams({room:l.room}))),{icon:'users',detail:courses[l.course]??courses[1],value:l.drivers+' of 16'});t.dataset.room=l.room;t.disabled=l.drivers>=16;return t}),
       button('Look again',showList,{icon:'recover'}),button('Enter a code instead',()=>{listing=null;redraw()},{icon:'back'})],'tiles one').id='drives'
     if(!listing.length)right.prepend(words(listing.failed?'Can’t reach the game server. Try again.':'Nobody has an open drive right now. Host one for everybody, or use Quick play.'))
     return
   }
   const join=section(right,'Join a friend',[],''),keysBox=document.createElement('div')
   join.append(letters(typedRoom),words(asking||'Enter the room code the host sees on this page.'));join.lastChild.setAttribute('role','status')
   keysBox.className='letterPad'
   for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){const b=button(letter,()=>typeCode(letter));b.dataset.key=letter;keysBox.append(b)}
   const erase=assign(button('Erase',()=>typeCode('erase'),{icon:'back'}),'x','Erase'),go=assign(button('Join',()=>{if(typedRoom.length===4)joinRoom(typedRoom);else{asking='A code has four letters.';redraw()}},{icon:'play',id:'joinCode'}),'y','Join')
   erase.dataset.key='erase';go.classList.add('lit')
   const two=document.createElement('div');two.className='two';two.append(erase,go);join.append(keysBox,two)
   return
 }
 const code=section(left,'Room code',[],'');if(lobbyCode){const box=letters(lobbyCode);box.id='lobbyCode';box.classList.add('big');code.append(box)}
 code.append(words(open?'This drive is open to everybody. Friends can also come in with this code.':'Your friends open Friends in their menu, wherever they are, and enter this code.'))
 const copy=button('Copy an invitation',copyRoomLink,{icon:'users',id:'copyInvite'});copy.classList.add('hot')
 const rows=[copy]
 if(open!==null){
   const who=button('Who can join: '+(open?'everybody':'only with the code'),()=>{if(host===id&&socket?.readyState===1)socket.send(JSON.stringify({revision,listed:!open}))},{icon:open?'users':'lock',id:'whoJoins'})
   who.disabled=host!==id;rows.push(who)
 }
 section(left,'',rows,'grid stack')
 if(!guest)section(left,'',[sure(tile('Leave the drive',null,{icon:'close',detail:friendIds().length?'The others drive on, one of them becomes the host':'Back to driving alone',id:'leaveDrive'}),'Really leave?',()=>roam())],'tiles one')
 section(left,'',[nameRow(),...away.length?[unblock()]:[]],'grid stack')
 const here=Object.keys(names).map(Number).filter(uid=>!games.bot(uid)),seatRow=uid=>{
   const body=uid===id?selection:states.find(([n])=>n===uid)?.[18],mine=uid===id,index=fleetNotes[body]?body:START
   const b=document.createElement('button'),image=new Image(),box=document.createElement('span'),name=document.createElement('strong'),line=document.createElement('small')
   b.className='seat';image.alt='';image.src=cardOf(index);name.textContent=(mine?driver.name:nameOf(uid))+(mine?' (you)':'')
   line.textContent=hushed.has(uid)?'Blocked':body===undefined?'Still loading':fleetNotes[index][0]+(talk.quiet(uid)&&!mine?', muted':'')
   name.style.setProperty('--tint',mine?'#ff9a36':tintOf(uid));box.append(name,line);b.append(image,box);b.dataset.uid=uid
   b.setAttribute('aria-pressed',String(mine||friend?.uid===uid));b.disabled=mine
   b.onclick=()=>{friend=friend?.uid===uid?null:{uid};redraw()}
   return b
 }
 if(friend&&!here.includes(friend.uid))friend=null
 const list=section(right,'Here now · '+here.length+' of 16',here.map(seatRow),'seats');list.id='drivers'
 if(here.length<16){const wait=words('Waiting for friends','empty');list.append(wait)}
 if(!friend){right.append(words(here.length>1?'Pick a friend to go to them or to mute them.':''));return}
 const {uid,report}=friend,name=nameOf(uid),send=why=>{socket?.send(JSON.stringify({block:uid,...why&&{why}}));friend=null;redraw()}
 if(report){
   section(right,name,[...reports.map(([why,label])=>button(label,()=>send(why),{icon:'flag'})),button('Back',()=>{friend={uid};redraw()},{icon:'back'})],'grid quick').id='friend'
   right.append(words('What do you report? The makers of the game get it, and this player is blocked for you. Bad driving: they spoil it for others on purpose.'));return
 }
 const tools=[]
 if(!hushed.has(uid)){
   if(!winged()&&!trials.active&&states.some(([n])=>n===uid))tools.push(button('Go there',act(()=>goTo(uid)),{icon:'route'}))
   tools.push(button(talk.quiet(uid)?'Hear again':'Mute',()=>{talk.mute(uid);redraw()},{icon:'talk'}))
   if(host===id&&!guest)tools.push(sure(button('Remove',null,{icon:'close'}),'Press again',()=>{socket?.send(JSON.stringify({revision,remove:uid}));friend=null;redraw()}))
   if(!guest)tools.push(sure(button('Block',null,{icon:'lock'}),'Press again',()=>send()),button('Report',()=>{friend={uid,report:true};redraw()},{icon:'flag'}))
 }
 section(right,name,tools,'grid quick').id='friend'
 right.append(words('Mute: no horn and no greetings from them at this screen.'+(host===id&&!guest?' Remove: everybody at their screen leaves, for the rest of this drive.':'')+(guest?'':' Block: you never hear them, never see their drives in the list, and they can’t come into yours.')))
}
async function copyRoomLink(e){
 const b=e.currentTarget,text=location.href,done=()=>b.lastChild.textContent='Copied. Paste it to a friend'
 try{await navigator.clipboard.writeText(text);done()}
 catch{
   // Browsers only allow the clipboard on https. Copy the older way.
   const field=document.createElement('textarea')
   field.value=text;b.after(field);field.select()
   const copied=document.execCommand('copy')
   field.remove();b.focus()
   if(copied)done();else b.lastChild.textContent='Tell your friend the room code'
 }
}

// ---- Tests, on the Proving Ground
function testsPane(pane){
 if(winged()||selection===HELI){pane.append(words('The tests are for vehicles on wheels.'));return}
 section(pane,'Handling tests',stations.map(([name,X,Z,what,A=0])=>tile(name,line({x:X,z:Z,a:A},false),{icon:'box',detail:what})),'tiles many').id='stations'
 section(pane,'Physics Lab',labTests.filter(s=>s.id!=='runway').map(({name,start:{x:X,z:Z,yaw}})=>tile(name,line({x:X,z:Z,a:yaw},false),{icon:'box'})),'tiles many').id='physicsLab'
}

// ---- Settings: the parts on the left, and what the picked part holds on the right
let part='Picture'
const settingParts={
 Picture(pane){
   const levelsBox=section(pane,'Picture quality',['auto',...order].map(name=>{
     const b=button(levels[name]?.name??'Auto',()=>setGraphics(name))
     b.dataset.graphics=name;graphicsLabel(b);return b
   }),'levels'),note=words(noteOf(picked))
   note.id='graphicsNote';note.setAttribute('role','status');levelsBox.after(note)
   if(course===1){
     const mine=home.active||host===id,b=choice('Kitchen light',evening?'Evening':'Day',()=>{
       const to=!evening
       try{localStorage.setItem('rc.light',to?'evening':'day')}catch{}
       if(home.active){evening=to;stages[course]?.dusk?.set(to,true)}else askLight(to)
       setChoice(b,to?'Evening':'Day');b.querySelector('small').textContent=mood(to)
     },{id:'light',detail:mine?mood(evening):'The host of this drive chooses it for everybody'})
     b.disabled=!mine;section(pane,'Time of day',[b],'rows')
   }
   const effects=[['motion','Motion blur','Streaks on what rushes past'],['focus','Background blur','Soft focus far behind your vehicle'],['glow','Glow','Halo around lamps and bright windows'],['beams','Sunbeams','Shafts of light, on High and Epic']]
   section(pane,'Effects',effects.map(([key,name,detail])=>toggle(name,()=>fx[key],on=>{fx[key]=on;keepFx()},{id:'fx-'+key,detail:detail+(quality.post||key==='beams'?'':', on High and Epic')})),'rows')
 },
 Display(pane){
   const rows=section(pane,'Display',[],'rows')
   if(!guest){const full=choice('Fullscreen','',()=>{});full.dataset.fullscreen='';rows.append(full)}
   const size=choice('Text size',fitMenus(0),by=>setChoice(size,fitMenus(by)),{id:'textSize',detail:'For every menu',turns:true});rows.append(size)
 },
 Sound(pane){sound.menu(section(pane,'Sound',[],'rows'),{choice,toggle,friends:{get:()=>talk.horns,set:on=>{talk.horns=on}}})},
 'Game and controller'(pane){
   const rows=section(pane,'While you drive',[choice('Speed',speedUnit(),()=>toggleSpeedUnit(),{id:'unitSwitch'})],'rows')
   stats.menu(rows)
   const pads=section(pane,'Controller',[],'rows'),b=choice('Rumble','',by=>{rumble.next(by);label()},{id:'rumble',turns:true}),label=()=>setChoice(b,b.disabled?'Unavailable':rumble.name)
   b.disabled=activePad===null||!rumble.available(navigator.getGamepads()[activePad]);label();pads.append(b)
   if(activePad===null)pads.after(words('Connect a controller to set this.'));else if(b.disabled)pads.after(words('This browser cannot make this controller rumble. Chrome and Edge on Windows can.'))
   const who=[guest?null:account.row(),guest?null:account.previewRow()].filter(Boolean)
   section(pane,'Driver',[choice('Name',driver.name,()=>driver.ask(),{id:'nameRow',detail:'Shown to others and beside your best times'}),...who],'rows')
 },
 Controls(pane){
   const list=document.createElement('dl');list.id='keys'
   for(const [action,key] of controlRows()){
     const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
     dt.textContent=action;dd.append(...onPad()?[symbols(key)]:byTouch()?[key]:key.split(' ').map(k=>k==='/'?k:Object.assign(document.createElement('kbd'),{textContent:k})));row.append(dt,dd);list.append(row)
   }
   list.tabIndex=-1;section(pane,'Controls · '+fleetNotes[selection][0],[list],'')
 },
 'What’s new'(pane){
   const box=section(pane,'What’s new',[],'news')
   fetch('/news.json').then(r=>r.json()).then(list=>{for(const {version,lines} of list){const h=document.createElement('h4'),ul=document.createElement('ul');h.textContent='Version '+version;for(const text of lines){const li=document.createElement('li');li.textContent=text;ul.append(li)}box.append(h,ul)}}).catch(()=>box.append(words('Could not load the list.')))
 },
 Credits(pane){
   section(pane,'Credits',[['/credits','Credits and licenses'],['/terms','Terms'],['/privacy','Privacy']].map(([href,text])=>{const a=document.createElement('a');a.className='choice action';a.href=href;a.target='_blank';a.rel='noopener';a.textContent=text;a.dataset.focus='';return a}),'rows').id='about'
   pane.append(words('An independent game. Its vehicles, brands and sponsors are made up. It is not made, sponsored or approved by any vehicle maker.'))
 }
}
const mood=on=>on?'Blue dusk outside, lamps and headlights inside':'Low sun through the windows'
function settingsPane(pane){
 const [list,holds]=columns(pane)
 pane.firstChild.classList.add('settings')
 section(list,'',Object.keys(settingParts).map(name=>{
   const b=button(name,()=>{part=name;redraw()});b.className='part';b.dataset.part=name;b.setAttribute('aria-pressed',String(name===part))
   return b
 }),'parts')
 settingParts[part](holds)
 window.syncFullscreen?.()
}
// The switches for effects, remembered by this browser.
const fx={motion:true,focus:true,glow:true,beams:true}
try{Object.assign(fx,JSON.parse(localStorage.getItem('rc.effects')))}catch{}
const keepFx=()=>{pipeline.fx=fx;try{localStorage.setItem('rc.effects',JSON.stringify(fx))}catch{}}
pipeline.fx=fx

// ---- The page that is open
const pages={drive:drivePane,map:mapPane,vehicle:vehiclePane,friends:friendsPane,tests:testsPane,settings:settingsPane}
let tabNow='drive'
function draw(tab){
 tabNow=tab
 for(const [name,pane] of Object.entries(menu.panes))if(name!==tab)pane.replaceChildren()
 menu.panes[tab].replaceChildren();pages[tab](menu.panes[tab])
}
// Draws the open page again and keeps the place, and the selection, in it.
function redraw(){
 if(!panel.open)return
 const pane=menu.panes[tabNow],body=$('mbody'),top=body.scrollTop,was=selected(),inside=pane.contains(was),list=()=>[...pane.querySelectorAll('button,[data-focus]')]
 const at=inside?list().indexOf(was):-1,key=inside&&(was.id||was.dataset.key&&'[data-key="'+was.dataset.key+'"]'||was.dataset.part&&'[data-part="'+was.dataset.part+'"]')
 draw(tabNow);body.scrollTop=top
 if(!inside)return
 const next=key&&(key[0]==='['?pane.querySelector(key):document.getElementById(key))||list()[min(at,list().length-1)]
 if(next)keepAim(next)
}
function show(tab){
 if(home.active&&tab==='drive')tab='map'
 if(tab==='tests'&&course!==3)tab='drive'
 panel.classList.toggle('solo',home.active);panel.classList.toggle('tests',course===3)
 listing=friend=null;asking=typedRoom=''
 $('title').textContent=courses[course];$('subtitle').textContent=fleetNotes[selection][0]
 draw(tab);menu.select(tab)
 if(!panel.open)panel.showModal()
 menu.enter()
}
// B goes back one step, and out of the menu from the top.
function backOut(){
 if(tabNow==='friends'&&friend){friend=friend.report?{uid:friend.uid}:null;return redraw()}
 if(tabNow==='friends'&&listing){listing=null;return redraw()}
 panel.close()
}
// A code can be typed on a keyboard or pasted as a link.
panel.addEventListener('keydown',e=>{
 if(tabNow!=='friends'||!alone()||listing||guest||e.ctrlKey||e.metaKey||e.altKey)return
 if(/^[a-z]$/i.test(e.key)){e.preventDefault();typeCode(e.key);if(typedRoom.length===4)joinRoom(typedRoom)}
 else if(e.key==='Backspace'){e.preventDefault();typeCode('erase')}
})
panel.addEventListener('paste',e=>{
 if(tabNow!=='friends'||!alone()||guest)return
 const room=parseCode(e.clipboardData?.getData('text'))
 if(!room)return
 e.preventDefault();/^[a-z]{4}$/i.test(room)?joinRoom(room.toUpperCase()):driver.ready(()=>enterRoom(new URLSearchParams({room})))
})
$('menu').onclick=()=>show('drive')
// Times or the own name changed while the page is open.
const fillBoards=()=>{if(panel.open&&tabNow==='drive')redraw()}
function driverLabels(){
 homeAccount()
 if(panel.open&&(tabNow==='friends'||tabNow==='settings'))redraw()
}
driverLabels()
function speedUnitLabel(){
 $('speedUnit').textContent=speedUnit()
 const b=$('unitSwitch')
 if(b)setChoice(b,speedUnit())
}
onSpeedUnit(speedUnitLabel)
boot.done('map','Compiling shaders')
function hud(){
 whereText()
 $('speed').textContent=speedText(speed)
 const up=new V(0,1,0).applyQuaternion(sim.q)
 const lean=Math.round(Math.acos(max(-1,min(1,up.y)))*180/PI)
 if(winged()){
   const high=max(0,altitude(sim))
   $('leanLabel').textContent='ALT'
   $('tilt').textContent=lengthText(high)+(sim.air&&high>flightOf(sim.model).rollHeight?' · stunt height':'')
 }else{$('leanLabel').textContent='TILT';$('tilt').textContent=lean+'°'}
 $('lean').classList.toggle('warn',lean>=22&&!car.fly)
}
// The home screen: the own vehicle from the front, beside the list, in a slow sway.
function stand(now){
 const c=gl.domElement,w=c.clientWidth,h=c.clientHeight,wide=w>h*1.15
 const t=a+PI+.56+.16*sin(now*.00017),far=(winged()?6.2:selection===HELI?6:selection===TALL?6.2:5.2)*(wide?1:max(1.15,.95*h/w*.8))
 if(abs(cam.fov-36)>.01||cam.view?.fullWidth!==w||cam.view?.fullHeight!==h){
   cam.fov=36;cam.setViewOffset(w,h,wide?-w*.17:0,wide?0:h*.17,w,h)
 }
 cam.position.set(x+far*sin(t),sim.p.y+1.25,z+far*cos(t))
 cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+.3)
 lookTarget.set(x,sim.p.y+.3,z)
}

const lookTarget=new V(),pivot=new V(),crane=createCrane(),chase=createChase(),filmed=new V()
// Is a point inside the ground, a deck, a thick post or a loose object?
const hidden=(x,y,z)=>terrainHeight(x,z,y,.15)>y-.15||!!debris?.hides(x,y,z)||
 !!fixed?.near(x,z)?.some(o=>o.r>=.3&&y>o.y0&&y<o.y1&&(x-o.x)**2+(z-o.z)**2<(o.r+.1)**2)
// Is a point inside something fixed? The room's ceiling and what hangs high above it do not count.
const barred=(x,y,z,height)=>course===1&&(y<-3.2||offTable(x,z))?roomBlocks(x,z,y-.05,y+.05):height(x,z,min(terrainHeight.roof(x,z,y,.05)-.1,y+7.9),0)>y+.05||
 !!fixed?.near(x,z)?.some(o=>hypot(o.x-x,o.z-z)<o.r&&y>o.y0&&y<o.y1)
let lastHud=-Infinity,last=performance.now()
const hints=$('hints')
// Seconds of driving since the key reminders last changed.
let driven=0
// The tow line changes the row of keys: what winds it and lets go or, nearly standing beside something, how to hook on. For a controller and for the keyboard.
let lined=''
const ropes={next:[[['D-pad down','Take the next one'],['RB','Unhook']],[['T','Take the next one'],['Q','Wind in']]],on:[[['D-pad up','Wind in'],['D-pad down','Let out'],['RB','Unhook']],[['Q','Wind in'],['F','Let out'],['T','Unhook']]],
 led:[[['RB','Unhook']],[['T','Unhook']]],near:[[['D-pad down','Hook on']],[['T','Hook on']]]}
function roped(){
 const now=winged()||selection===HELI?'':rescue.attached?rescue.towed?'led':tow.more?'next':'on':tow.aim&&(driven>=12||lined)?'near':''
 if(now===lined)return
 const was=driven;lined=now;remind();driven=was;document.body.classList.toggle('settled',!now&&was>=12)
}
function remind(){
 const air=selection===HELI
 const list=activePad!==null?winged()?[['LS','Roll and climb'],['LB RB','Rudder'],['RT / LT','Throttle / slow'],['B','Runway'],['☰','Menu']]
   :air?[['LS','Fly'],['LB RB','Turn'],['RT / LT','Up / down'],['X','Magnet'],['Y','Camera'],['☰','Menu']]
   :ropes[lined]?ropes[lined][0]:[['RT / LT','Drive'],['A',drifts()?'Drift':'Brake'],['X','Shift'],['B','Recover'],['Y','Camera'],['☰','Menu']]
  :winged()?[['W S','Throttle / slow'],['← →','Roll'],['↓ ↑','Climb / dive'],['A D','Rudder'],['R','Runway'],['Esc','Menu']]
  :air?[['W S','Fly'],['A D','Turn'],['Space','Rise'],['Shift','Lower'],['T','Magnet'],['Esc','Menu']]
   :ropes[lined]?ropes[lined][1]:[['W A S D','Drive'],['Space',drifts()?'Drift':'Brake'],['R','Recover'],['C','Camera'],['G','Shift'],['Esc','Menu']]
 // With company the last place is for the horn and greetings.
 if(!ropes[lined]&&!$('roomPlate').hidden&&friendIds().length)list.splice(-1,1,...activePad!==null?[['D-pad left','Greet'],['D-pad right','Horn']]:[['V','Greet'],['E','Horn']])
 hints.replaceChildren(...list.flatMap(([key,action],i)=>{
   const k=activePad!==null?symbols(key):document.createElement('kbd'),label=document.createElement('span')
   if(activePad===null)k.textContent=key
   label.textContent=action
   if(key==='G')k.className=label.className='extra'
   return [k,label]
 }))
 driven=0
 document.body.classList.remove('settled')
}
// This player's controller, while its window has the focus.
let seatPad=null
let bumperTurn=0,bumpedAt=0
let activePad=null,previous=[],steps=createSteps()
const standing=()=>roamPodium.on?roamPodium:null
// The free roam games. What they need to know about the ground, the walls and the own vehicle.
let landRig=START
const games=createRoamGames({hop:()=>hop,task:()=>chores.task,hooks:()=>rescue.attached?rescue.release():tow.press(),storage,cam,others:null,canvas:gl.domElement,
 scene:()=>scene,course:()=>course,me:()=>id,car:()=>car,sim:()=>sim,name:nameOf,onPad:()=>activePad!==null,touch:()=>document.body.classList.contains('touch'),keyed:()=>document.body.classList.contains('keyed'),
 flying:()=>winged()||selection===HELI,over:(...l)=>specials.over(...l),land:()=>landRig,choose,settling:()=>performance.now()-swapped<600,trial:()=>!!trials.active,leaveTrial:()=>endTrial(),busy:uid=>trying.includes(uid),clock,
 trialName:key=>{const e=events.find(e=>String(e.id)===key);return e&&eventName(e)},gate:()=>trials.flown,fits:key=>{const e=events.find(e=>String(e.id)===key);return !e||eligible(e,sim.model.body)},
 moves:(x,z,y)=>!!terrainHeight.flow(x,z,y)||!!rescue.near(x,z,.3,.3),
 onTrial:key=>!!trials.active&&String(trials.event.id)===key,
 // Sets down for a trial somebody else may have chosen, in a vehicle that may drive it.
 startTrial(key){
   const event=events.find(e=>String(e.id)===String(key)&&e.course===course);if(!event)return false
   if(!eligible(event,sim.model.body)){const fit=[landRig,...builds.keys()].find(i=>eligible(event,builds[i].body)&&!account.barred('vehicle',i));if(fit===undefined)return false;choose(fit)}
   if(panel.open)panel.close()
   startTrial(event);return !!trials.active
 },
 close(){if(panel.open)panel.close()},
 teleport(spot){keys={};drag=null;teleport(spot);safe.push({x:sim.p.x,z:sim.p.z,a:sim.yaw,y:sim.p.y})},
 height:(x,z,y,head)=>terrainHeight(x,z,y,head),
 // Room for something `pad` wide that stands on the ground at y.
 open:(x,y,z,pad)=>!outside(x,z,1+pad,y)&&!(terrainHeight.roof(x,z,y,1)<y+2)&&!fixed.near(x,z)?.some(o=>hypot(o.x-x,o.z-z)<o.r+pad&&y+1.6>o.y0&&y+.3<o.y1)&&!(pad>1&&rescue.near(x,z,pad,pad)),
 // Whether something solid is there, for the view of who seeks.
 blocked:(x,y,z)=>barred(x,y,z,terrainHeight)||y<terrainHeight(x,z,y,0)+1.3&&!!rescue.near(x,z,.15,.15),
 send:packet=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,roam:packet}))},
 notify:text=>rescue.notify(text),sound:(name,power)=>sound.item?.(name,power,0),rumble:(a,b,c)=>rumble.pulse?.(a,b,c),
 extent,podium:roamPodium,shade(on){rigs.get(selection).root.visible=car.p.visible=on},
 stands:()=>({...stands,scale:chores.here,larder:course===1&&MATS.every(({x,y,z})=>!outside(x,z,3,y+.6)&&Math.abs(terrainHeight(x,z,y+1)-y)<.3)}),plate:()=>Math.round(chores.plate),
 // The computer's drivers take land vehicles that forgive a bump, one of each kind, and not the player's.
 rides:()=>['tall-order','skitter-8','furrowby','dust-baron','brackenback','whirligust-88'].map(name=>fleet.findIndex(m=>m.id===name)).filter(i=>i>=0&&i!==selection),
 make(index,height){
   Object.assign(height,{roof:terrainHeight.roof,grip:terrainHeight.grip,flow:terrainHeight.flow})
   const model=tune(fleet[index]),rig=new (driverOf(model))(height,model);rig.gear=fastTune(model);return rig
 },
 hold(rig,dt){
   if(course===1){const box=outline(rig.model);holdOnRamp(rig,box);holdInRoom(rig,box);if(parts.length)holdParts(rig,box)}
   fixed.bump(rig,stages[course]?.train);fixed.bump(rig,byCourse[course]?.balls)
   borders[course]?border(rig,course,false):insideWalls(rig,course)
 }})
Object.defineProperty(games.bridge,'others',{get:()=>others})
// Paints and antenna toppers for what is found, and the card of three goals.
const mind={kept:games.kept,keep:games.keep,say:games.say,sound:(name,power)=>sound.item?.(name,power,0)}
const specials=createSpecials({...mind,units:{distance:distanceText,speed:v=>speedText(v)+' '+speedUnit()}})
const looks=createLooks({...mind,nuts:()=>treasure.all,model:roamModel,tops:()=>tops,me:()=>id,send:packet=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,roam:packet}))}})
const own={p:null,v:null}
function strive(dt,roams){
 const flies=winged()||selection===HELI,b=ownBody.up?ownBody:null
 specials.update(dt,Object.assign(own,{id:fleet[selection].id,p:sim.p,v:sim.v,up:b?.up.y??1,slip:b?.slip??0,flies,on:roams,air:flies?+(sim.p.y-terrainHeight(sim.p.x,sim.p.z,sim.p.y)>1.2):sim.airTime,tows:rescue.attached}))
 if(looks.update(dt,car,others,!roams||games.on||trials.active))sound.item?.('win',.6,0)
}
const chores=createJobs({holds:k=>rescue.holds(k),attached:()=>rescue.attached,reach:()=>!!tow.aim,
 // Whoever the card may guide: not in a game, on a dare, in the air, or beside the start of a trial that asks.
 guides:()=>!games.on&&!games.daring&&!games.setting&&!trials.active&&!winged()&&selection!==HELI&&!document.body.classList.contains('challenged'),
 about:([x,y,z],far)=>1+[...others.values()].filter(o=>o.proxy&&Math.hypot(o.proxy.p.x-x,o.proxy.p.y-y,o.proxy.p.z-z)<far).length,
 cam,scene:()=>scene,course:()=>course,me:()=>id,sim:()=>sim,done:games.done,finish:games.finish,tell:deed,want:()=>games.want,
 say:games.say,sound:(name,power)=>sound.item?.(name,power,0),shove:(rig,list)=>rescue.shove(rig,STEP,list,true),height:(x,z,y)=>terrainHeight(x,z,y),
 // Whoever plays a game or flies is not told about the jobs.
 idle:()=>!games.playing&&!trials.active&&!winged(),cheer(){games.cheer();rumble.pulse?.(.4,.5,.2)}})
// The Victory Hop: a contest that is always open.
const hop=createHop({cam,scene:()=>scene,course:()=>course,me:()=>id,sim:()=>sim,height:(x,z,y)=>terrainHeight(x,z,y),kept:games.kept,keep:games.keep,marks:()=>hops,name:nameOf,tint:uid=>uid===id?'#ff9a36':tintOf(uid),
 ids:()=>Object.keys(names).map(Number).sort((a,b)=>a-b),bodies:()=>[...others.values()].flatMap(o=>o.proxy?[o.proxy.p]:[]),
 kind:()=>fleetGroups[2][1].includes(selection)?0:fleetGroups[1][1].includes(selection)?2:1,
 free:()=>!games.playing&&!games.daring&&!games.setting&&!trials.active&&!winged()&&selection!==HELI&&!joining&&!arrival&&!panel.open,
 length:fineText,say:games.say,play:(name,power)=>sound.item?.(name,power,0),done:games.done,finish:()=>chores.complete('hop'),
 send:packet=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,roam:packet}))},
 teleport(spot){keys={};drag=null;teleport(spot);safe.push({x:sim.p.x,z:sim.p.z,a:sim.yaw,y:sim.p.y})}})
const jobsHere=()=>course===1?[...chores.JOBS,...hop.there()?[hop.job]:[]]:[]
const tow=createTow({cam,canvas:gl.domElement,point:new V(),sim:()=>sim,kind:()=>selection,hooks:()=>course===1?chores.hooks():[],loose:()=>rescue.loose,
 friends:()=>[...others].filter(([uid,o])=>o.proxy&&!o.fly&&!trying.includes(uid)&&!games.bot(uid)).map(([uid,o])=>[uid,o.proxy.p]),
 may:()=>!trials.active&&!run&&!home.active&&!joining&&!arrival&&!winged()&&selection!==HELI&&games.tows&&!games.daring&&!games.podium&&!photo.on,
 attached:()=>rescue.attached,sound:(name,power)=>sound.item?.(name,power,0),say:text=>games.say(text,''),
 wall:(x,y,z)=>barred(x,y,z,stages[course].solid),
 send:packet=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,...packet}))},
 how:()=>onPad()?'D-pad down':document.body.classList.contains('touch')?'tap':'T'})
let towed=false
let popAt=0,crunchAt=0   // bubble wrap and cereal
// On the podium a car is parked, whatever it still does on the road: straight front
// wheels that stand still, an upright body and springs under its own weight.
function standStill(rig,body,spin){
 // A copy: the wheels of other cars go on turning in their list, see easeParts.
 rig.halt??=Array.isArray(spin)?spin.slice():spin
 const {droop,spring}=rig.model;pose(rig,body.p,body.q,0,rig.halt,Array(4).fill(droop-9.81/(4*spring)))
 settle(rig,{roll:0,whip:[0,0]})
}
function flightUI(){
 const air=selection===HELI,wing=winged()
 document.body.classList.toggle('winged',wing)
 $('collective').hidden=!air
 $('gear').hidden=false
 $('drift').hidden=!drifts()
 document.body.classList.toggle('flying',air)
 document.body.classList.toggle('drifting',!$('drift').hidden)
 $('wheelHelp').textContent=wing?'Slide sideways to roll into a turn, down to climb. Let go to level out.':air?'Slide here to turn.':'Slide here to steer. In the air, slide to tilt.'
 $('goLabel').textContent=air?'Forward':'Throttle'
 $('backLabel').textContent=wing?'Slow':air?'Back':'Brake / reverse'
 $('gear').textContent=wing?selection===BIPLANE?'BI':selection===PAPER?'A4':'A1':air?'H1':low?'4L':'4H'
 $('gear').title=air?'Toggle magnet':'Shift range (G)'
 remind()
}
flightUI()
function axis(value,dead=.13){
 return Math.sign(value)*max(0,(abs(value)-dead)/(1-dead))
}
const roomOpen=()=>revision>=0&&!arrival&&!home.active
const seats=localPlayers(resize,{space:()=>Object.keys(names).length<16,canJoin:()=>roomOpen()&&!photo.on&&!panel.open&&!$('performancePanel').open&&!driver.open&&!account.open,open:roomOpen,
 key,release:()=>{keys={}},flying:()=>selection===2||challenge.visible||trials.offer})
// The screen in front, and what the bar at its foot says about it.
function front(){
 return typing.on?[typing.root,{back:'Cancel',extra:[[['lb','rb'],'Move cursor']]}]:legal.on?[legal.root,{only:[[['up','down'],'Scroll'],[['lt','rt'],'Page'],['b','Close']],keys:[[['↑','↓'],'Scroll'],['Esc','Close']]}]:driver.open?[$('driver'),{back:$('driverCancel').hidden?'':'Cancel'}]:account.open?[$('account'),{}]
  :$('performancePanel').open?[$('performancePanel'),{back:$('perfClose').hidden?'':'Back'}]
  :panel.open?[panel,{back:home.active?'Back':'Close menu',tabs:'Switch tab',jumps:menu.jumps}]
  :home.active?[$('home'),{back:''}]:photo.on?photo.clean?null:[$('photo'),photo.legend()]:null
}
function showLegend(){
 const now=arrival?null:front()
 mark(!!now&&!photo.on)
 now?legend(...now):legend(null)
}
let oddPad=false,crossed=false
function controller(dt){
 let pads=[]
 seatPad=null
 try{
   const all=Array.from(navigator.getGamepads?.()||[]).filter(g=>g&&g.connected!==false)
   pads=all.filter(g=>g.mapping==='standard')
   // Say so, instead of doing nothing, when the browser has no names for the buttons.
   if(!oddPad&&!guest&&!pads.length&&all.some(g=>g.buttons.some(b=>b.pressed))){oddPad=true;window.notice('This browser does not know the buttons of this controller. Try Chrome or Edge.')}
 }
 catch{/* Browsers may deny access in an embedded preview. */}
 const pad=seats.select(pads,activePad)
 if((pad?.index??null)!==activePad){
   activePad=pad?.index??null
   previous=seats.active&&pad?pad.buttons.map(b=>b.pressed):[]
   remind()
   document.body.classList.toggle('controller',!!pad)
 }
 if(!pad){
   mark(false)
   // Without a controller the bar is for a keyboard.
   const now=arrival||document.body.classList.contains('touch')?null:front()
   keyLegend(now?.[0],now?.[1])
 }
 if(!pad||!seats.focused())return {}
 seatPad=pad
 const down=pad.buttons.map(b=>b.pressed)
 const hit=i=>down[i]&&!previous[i]
 if(arrival){
   if(cover.failed&&hit(0))location.reload()
   previous=down
   return {}
 }
 if(down.some((pressed,i)=>pressed&&!previous[i]))sound.unlock({type:'pad'})
 const screen=typing.on?'typing':legal.on?'legal':driver.open?'driver':account.open?'account':$('performancePanel').open?'performance':home.active&&!panel.open?'home':panel.open?'menu':photo.on?'photo':''
 const {dx,dy}=steps(pad,screen,dt),move=dx||dy
 let result={}
 if(typing.on)typing.pad(hit,dx,dy)
 else if(legal.on)legal.pad(hit,dx,dy)
 else if(driver.open)driver.pad(hit,dx,dy)
 else if(account.open)account.pad(hit,dx,dy)
 else if($('performancePanel').open){
   const route=$('perfRoute')
   route.turn=by=>{route.selectedIndex=(route.selectedIndex+by+route.length)%route.length}
   form($('performancePanel'),hit,dx,dy,{back:()=>{if(!$('perfClose').hidden)$('performancePanel').close()}})
 }else if(home.active&&!panel.open)home.pad(hit,dx,dy)
 else if(panel.open){
   if(turning(hit,dx,dy)){/* The open row took it. */}
   else if(hit(1)||hit(9)||hit(8))hit(1)?backOut():panel.close()
   else if(hit(4)||hit(5))menu.step(hit(5)?1:-1)
   else if(hit(6)||hit(7))menu.jump(hit(7)?1:-1)
   else if(pressShortcut(menu.pane(),hit)){/* The button with that symbol. */}
   else if(move)menu.walk(dx,dy)
   else if(hit(0)){const el=menu.pick;if(el)pressOn(el)}
 }else if(photo.on)photo.pad(pad,hit,dt)
 else if(hit(8)||hit(9))show('drive')
 // On a cable, D-pad up reels in and RB lets go.
 else if(hit(5)&&rescue.attached&&selection!==HELI)rescue.release()
 else{
   // Left and right on the D-pad are greetings and the horn. While the cross is open
   // it also has up and down, until they are let go.
   const closing=talk.open&&hit(1)
   if(closing)talk.close()
   if(chatty()&&talk.pad(hit))crossed=true
   else if(!down[12]&&!down[13])crossed=false
   if(crossed)down[12]=down[13]=false
   // Down hooks the tow line on. Until it is let go it does not pay out line as well.
   if(hit(13)&&tow.press())towed=true;else if(!down[13])towed=false
   if(towed)down[13]=false
   if(hit(12)&&!rescue.attached&&selection!==HELI)recover(true)
   if(hit(2)&&!challenge.accept()&&!startNext())shift()
   if(hit(3))nextView()
   if(hit(1)&&!closing)recover()
   if(hit(11))orbit=tilt=0
   // Every vehicle keeps D-pad left and right free for these two.
   // While a question of the free roam games is on the screen they answer it.
   if(games.offers){if(hit(14)||hit(15))games.press(hit(15))}
   else if(trials.active){if(hit(14))startTrial();else if(hit(15))endTrial()}
   const look=axis(pad.axes[2]||0,.17)
   orbit-=look*dt*3
   // Up looks up, which lowers the camera. Stop at the ground, not beyond it.
   const nod=axis(pad.axes[3]||0,.17)
   if(nod>0||!cameraGrounded)tilt+=nod*dt*2
   const throttle=axis(pad.buttons[7].value-pad.buttons[6].value,.035)
   // The bumpers turn the helicopter too. They have no travel, so the turn eases in over a fifth of a second.
   const bumpers=Number(!!down[5])-Number(!!down[4])
   bumperTurn=!bumpers||bumpers*bumperTurn<0?0:max(-1,min(1,bumperTurn+bumpers*min(.1,(performance.now()-bumpedAt)/1000)*5));bumpedAt=performance.now()
   if(selection===2)result={lift:throttle,gas:axis(-pad.axes[1]),strafe:axis(pad.axes[0]),steering:bumpers?-bumperTurn:-look,nod,reel:Number(!!down[13])-Number(!!down[12])}
   // The bumpers are the rudder.
   else if(winged())result={gas:throttle,steering:axis(-pad.axes[0]),pitch:axis(pad.axes[1]||0),rudder:Number(!!down[4])-Number(!!down[5]),look:look||nod}
   else result={reel:Number(!!down[13])-Number(!!down[12]),gas:throttle*(down[4]?.35:1),steering:axis(-pad.axes[0]),pitch:axis(pad.axes[1]||0),brake:down[0],look:look||nod}
 }
 showLegend()
 previous=down
 return result
}
// What moves with the vehicle, measured once in its own axes: it stays sharp while the rest streaks by.
const boxes=new WeakMap()
function boxOf({p}){
 if(!boxes.has(p)){
  const all=new T.Box3(),back=p.matrixWorld.clone().invert(),one=new T.Box3()
  p.traverse(o=>{if(!o.isMesh||!o.visible||o.isInstancedMesh)return;o.geometry.boundingBox??o.geometry.computeBoundingBox();all.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld.clone().premultiply(back)))})
  boxes.set(p,all.expandByScalar(.06))
 }
 return boxes.get(p)
}
// Trail camera: rack focus on the truck, softer in close views.
function trailCamera(distance,close){
 if(!quality.post){gl.render(scene,cam);return}
 pipeline.render(scene,{distance,blur:photo.on?photo.blur:winged()?.7:close?8:2.4,car:photo.on||!car.p.visible?null:{p:car.p,box:boxOf(car)},beams:{course,day:1-(stages[course]?.dusk?.value??0)}})
}
trailCamera.compile=()=>pipeline.compile(scene,course)
const trickNames={roll:'Barrel roll',loop:'Loop'}
function flightNews(){
 if(sim.trick){
   const now=performance.now(),again=tricks?.name===sim.trick&&now-tricks.at<3000
   tricks={name:sim.trick,count:again?tricks.count+1:1,at:now}
   rescue.notify(trickNames[sim.trick]+(tricks.count>1?' ×'+tricks.count:''))
 }else if(sim.crashed)rescue.notify('Crashed')
 else if(onStrip(course,sim.p.x,sim.p.z))rescue.notify(sim.touch<.7?'Perfect landing':'Landed')
 sim.touch=0
}
// Swing the camera over or under the vehicle at the same distance. lowest is
// the smallest angle above level, in radians.
let cameraGrounded=false,wantedHeight=0
function tiltCamera(lowest){
 if(tilt){
   const dx=cam.position.x-x,dy=cam.position.y-sim.p.y-.46,dz=cam.position.z-z
   const flat=hypot(dx,dz),reach=hypot(flat,dy),angle=atan2(dy,flat)
   tilt=max(min(0,lowest-angle),min(max(0,1.4-angle),tilt))
   const k=reach*cos(angle+tilt)/flat
   cam.position.set(x+dx*k,sim.p.y+.46+reach*sin(angle+tilt),z+dz*k)
 }
 wantedHeight=cam.position.y
}
// Follow the flight path rather than the nose, so a loop plays out in view.
function flightCamera(dt,touring){
 const flat=hypot(sim.v.x,sim.v.z),ease=k=>1-Math.exp(-dt*k)
 const goal=sim.air&&flat>2?atan2(-sim.v.x,-sim.v.z):sim.yaw,turn=goal-flightHeading
 if(!sim.stunt?.includes('loop')&&!sim.wreck)flightHeading+=atan2(sin(turn),cos(turn))*ease(4.2)
 const climb=sim.air&&!sim.stunt?.includes('loop')?sim.v.y/max(4,speed):0
 flightClimb+=(climb-flightClimb)*ease(3)
 const side=new V(1,0,0).applyQuaternion(sim.q),up=new V(0,1,0).applyQuaternion(sim.q)
 flightBank+=((sim.air&&!sim.stunt&&!sim.wreck?atan2(side.y,up.y):0)-flightBank)*ease(4)
 const t=flightHeading+orbit,dist=[5.8,9.6,4.2][view]*max(1,.83/cam.aspect)*(touring?1.3:1)
 cam.position.set(x+dist*sin(t),sim.p.y+[1.9,3.3,1][view]-flightClimb*dist*.6,z+dist*cos(t))
 tiltCamera(-.7)
 cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+.6)
 lookTarget.set(x-3.2*sin(t),sim.p.y+.5+flightClimb*2.2,z-3.2*cos(t))
}
let stats
// An automated drive ignores the controls, but B stops it, and the report at the
// end can be left with a controller too.
if(run&&!guest)setInterval(()=>{
 let pads=[]
 try{pads=Array.from(navigator.getGamepads?.()||[]).filter(g=>g?.mapping==='standard')}catch{}
 document.body.classList.toggle('controller',pads.length>0)
 const held=i=>pads.some(g=>g.buttons[i].pressed)
 if(!$('perfCancel').hidden?held(1):$('performancePanel').open&&(held(0)||held(1)||held(9)))$('perfExit').click()
},100)
// The body leans, squats and dips over its wheels: see sway.js. Benchmarks go without.
function sit(rig,body,steer,spin,lengths,blend,dt,rev=0){
 if(standing())return standStill(rig,body,spin)
 rig.halt=null
 if(run)return pose(rig,body.p,body.q,steer,spin,lengths,blend)
 if(rig.sway?.model!==rig.model)rig.sway=createSway(rig.model)
 const s=rig.sway.step(body,lengths.slice(0,4),dt,rev,true)
 pose(rig,s.p,s.q,steer,spin,s.lengths,blend);settle(rig,s)
}
const groundPeers=[],riders=[],crowd=createCrowd(),glide=createGlide()
function beginRun(){
 if(joining||revision<0)return false
 if(crews[run]){
   // One after another, and off together once everybody sees everybody.
   if(others.size<(guest?crews[run]:seats.count)-1)return false
   if(guest){
     (parent.guestsReady??=new Set()).add(seatNumber)
     if(!parent.benchmarkStarted)return false
   }else{
     if(seats.count<crews[run]){seats.join(null);return false}
     if((window.guestsReady?.size??0)<crews[run]-1)return false
     window.benchmarkStarted=true
   }
 }
 teleport(autoDriver.start)
 running=true;stats.reset()
 return true
}
let filmGap=5
function drawCourse(){
 if(quality.post)trailCamera(photo.on?filmGap:cam.position.distanceTo(car.p.position),view===2);else gl.render(scene,cam)
}
function frame(now){
 requestAnimationFrame(frame)
 const started=performance.now()
 let dt=min(.1,(now-last)/1000);last=now
 let gas=+(keys.w||keys.arrowup||false)-(keys.s||keys.arrowdown||false)
 let steering=+(keys.a||keys.arrowleft||false)-(keys.d||keys.arrowright||false)
 // W with the Down arrow is a wheelie and not two pedals at once.
 if(selection===TALL&&(keys.w||keys.s))gas=+!!keys.w-+!!keys.s
 if(finished)return
 if(run&&(document.hidden||joining||!running&&!beginRun())){stats.pause();return}
 if($('performancePanel').open){keys={};stats.pause()}
 const input=run?{}:controller(dt),real=dt
 if(photo.on&&!photoFree())photo.close()
 // Alone, the game stands still for the photo. Others would not wait.
 const still=photo.on&&!others.size,shot=photo.on&&photo.wanted
 if(still)dt=1e-6
 if(shot)enlarge()
 if(arrival&&!arrival.warm){
   sampleStart=0
   sound.update(sim,{dt},true)
   rumble.clear();rumble.update(dt,seatPad)
   stats.pause();return
 }
 if(arrival)sampleStart=0;else adaptResolution(now)
 if(!car.fly&&keys.shift)gas*=.35
 gas=gas||input.gas||0
 steering=steering||touchWheel.value||input.steering||0
 // Pull back (LS down / Down arrow / wheel down) raises the nose in air.
 let rudder=0,airPitch=panel.open||home.active?0:
   Number(!!keys.arrowdown)-Number(!!keys.arrowup)||touchWheel.pitch||input.pitch||0
 // Left and right on the same stick tilt the car sideways in air.
 if(winged()&&!home.active){
   // Same keys as other flying games: A and D are the rudder, the arrows or the
   // number pad are the stick. Two players sharing a keyboard only have one
   // pair of keys each for this, so there it rolls the plane.
   const paused=panel.open,up=!!(keys.arrowup||keys['8']),shared=guest||document.body.classList.contains('duo')
   const yaw=+!!keys.a-+!!keys.d,roll=(keys.arrowleft||keys['4']?1:0)-(keys.arrowright||keys['6']?1:0)+(shared?yaw:0)
   if(!up)upHeld=false
   else if(!sim.air)upHeld=true
   gas=paused?0:+!!(keys.w||guest&&keys.shift)-+!!(keys.s||guest&&keys[' '])||(!sim.air||upHeld?+up:0)||input.gas||0
   // Keys have no travel, so the stick eases over while one is held.
   const lean=(now,to)=>!to?0:now*to>0?to*min(1,abs(now)+dt*2.2):to*.3
   keyRoll=lean(keyRoll,paused?0:max(-1,min(1,roll)))
   keyPitch=lean(keyPitch,paused?0:+!!(keys.arrowdown||keys['5']||keys['2'])-(up&&!upHeld))
   steering=paused?0:keyRoll||touchWheel.value||input.steering||0
   airPitch=paused?0:keyPitch||touchWheel.pitch||input.pitch||0
   rudder=paused?0:(shared?0:yaw)||input.rudder||0
 }
 let airRoll=run||panel.open||home.active?0:steering
 let brake=keys[' ']||input.brake
 if(panel.open||$('performancePanel').open)gas=0
 const touring=home.active
 if(!touring&&cam.view?.enabled){cam.clearViewOffset();cam.fov=0}
 if(touring){gas=steering=airPitch=airRoll=rudder=0;brake=!winged()}

 // Whoever counts in Hide and Seek waits, and so does everybody on the podium.
 if(games.held){gas=steering=0;brake=true;airPitch=airRoll=0}
 const reel=panel.open?0:input.reel||Number(!!keys.f)-Number(!!keys.q)
 rescue.update(scene,sim,dt,reel)
 seclude()
 groundPeers.length=0
 if(!joining)for(const peer of others.values())if(!peer.fly&&!passes(peer))groundPeers.push(peer)
 const stepStart=performance.now()
 let impact=0
 struck=0
 accumulator+=dt
 while(accumulator+1e-10>=STEP){
   accumulator-=STEP
   glide.note(sim)
   for(const o of others.values())glide.note(o.proxy,o)

   if(run){
     const command=autoDriver.controls(sim,ticks)
     gas=command.gas;steering=command.steering;brake=!!command.brake
     airPitch=command.airPitch||0;input.lift=command.lift||0
     stats.inputs.push([gas,steering,+brake,airPitch,input.lift])
     ticks++
   }
   const vx=sim.v.x,vz=sim.v.z
   if(winged()){
     if(!trials.active)sim.rush=0
     soar(sim,STEP,{gas,steering,pitch:airPitch,rudder},zones[course])
     if(sim.trick||sim.touch||sim.crashed)flightNews()
     if(sim.crashed&&!home.active){recover();break}
   }else if(selection===HELI){
     const paused=panel.open
     const lift=Number(!!keys[' '])-Number(!!keys.shift)||input.lift||0
     const strafe=Number(!!keys.x)-Number(!!keys.z)||input.strafe||0
     fly(sim,STEP,gas,paused?0:steering,paused?0:lift,paused?0:strafe,rescue.loaded)
     sim.steer=terrainHeight(sim.p.x,sim.p.z)
   }else{
   supportOnRigs(sim,groundPeers)
   rescue.pull(sim,STEP)
   sim.freewheel=rescue.towed&&!gas&&!brake
   sim.power=games.power
   // Offroad trials are tuned to the trail gears.
   sim.model=trials.rough?sim.gears.trail:sim.gears.fast
   sim.step(gas,steering,brake||panel.open,low,undefined,airPitch,airRoll)
   if(!Number.isFinite(sim.p.lengthSq()+sim.v.lengthSq()+sim.q.lengthSq()+sim.omega.lengthSq())){
     recover();break
   }
   if(course===3)recorder.step(sim)
   if(course===1){bumpProps(sim,rescue.live);struck=max(struck,holdOnRamp(sim,outline(sim.model)),holdInRoom(sim,outline(sim.model)));if(parts.length)struck=max(struck,holdParts(sim,outline(sim.model)))}
   }
   {
     const hit=max(fixed.bump(sim,stages[course]?.train),fixed.bump(sim,byCourse[course]?.balls),borders[course]&&(course===3||!car.fly)?border(sim,course,!!car.fly):insideWalls(sim,course),course===3||course===1&&!rescue.live?0:rescue.shove(sim,STEP))
     struck=max(struck,hit)
     // A plane breaks on a post at speed and stops against it while taxiing.
     if(hit&&winged()&&!sim.wreck){if(hit>4)crash(sim);else if(!sim.air&&hit>.2)sim.pace=0}
   }
   level=sim.p.y
   for(const [uid,o] of others){
     const b=o.proxy
     advancePeer(b,STEP)
     const bump=!joining&&!o.fly&&!car.fly&&!passes(o)&&collideRigs(sim,b,id<uid?1:-1,false)
     if(bump)touched(b,networkLead)
   }
   // Fixed 90 Hz, so a hit costs the same speed at any frame rate.
   if(++propTick%2===0)moveProps(STEP*2)
   impact=max(impact,hypot(vx-sim.v.x,vz-sim.v.z)-.16)
   for(const w of sim.wheels)impact=max(impact,(w.load-9)*.10)
   x=sim.p.x;z=sim.p.z;a=sim.yaw;speed=sim.v.length()
   // Seesaws and wobble boards answer to everyone on them.
   if(byCourse[course]?.movers.length){riders.length=0;if(!car.fly)riders.push(sim);if(!trials.active)for(const o of others.values())if(o.proxy&&!o.fly)riders.push(o.proxy);byCourse[course].move(riders,STEP);for(const o of byCourse[course].struck)strikeBoard(o)}
   if(course===1&&parts.length){riders.length=0;riders.push(sim);for(const o of others.values())if(o.proxy)riders.push(o.proxy);moveParts(STEP,riders,Date.now()/1000%3600)}
   const back=trials.step(sim,rescue.attached)
   if(back){teleport(back,true);break}
   if(run&&ticks>=90*180)break
   if(!winged()&&(course===1?offKitchen(x,z,sim.p.y,.55):offLab(x,z))){backOff();recover();break}
 }
 const physicsMs=performance.now()-stepStart
 truth=stepStart-accumulator*1000
 sound.update(sim,{low,course,dt,cam,spots:stages[course]?.spots,impact,hit:struck,loaded:rescue.loaded,attached:rescue.attached,rev:0},panel.open||touring||!!arrival||still)
 const parked=!!arrival||photo.on||panel.open||touring||driver.open||account.open||$('performancePanel').open
 if(!home.active&&!parked&&(abs(gas)>.05||sim.v.length()>1))window.driving()
 rumble.update(dt,seatPad,parked?null:sim,{low,course,impact,hit:struck,brake,reel,loaded:rescue.loaded,attached:rescue.attached})
 remember();overturned(dt);if(!run&&!home.active)meet(dt)
 // From here to restore() every body is where it is at the time of this frame.
 {
   const part=max(0,min(1,accumulator/STEP))
   glide.show(sim,part)
   for(const o of others.values())glide.show(o.proxy,part,o)
   x=sim.p.x;z=sim.p.z;a=sim.yaw
 }
 roped()
 if(driven<12&&speed>1&&!touring&&!panel.open&&(driven+=dt)>=12&&!lined)document.body.classList.add('settled')
 trials.draw(sim,dt,cam,null)
 treasure.update(dt,sim.p,!run&&!touring&&!joining&&!home.active&&!trials.active,car.fly?.7:0)
 challenge.update(sim.p,!run&&!touring&&!joining&&!trials.active&&!games.on&&selection!==HELI&&!rescue.attached&&!panel.open&&!games.daring&&!games.setting,games.dareOffer)
 // Set, not eased: easing can never leave a position that is not a number, and
 // the model would stay invisible for good.
 car.p.position.copy(sim.p);car.p.quaternion.copy(sim.q)
 if(car.fly){
   standing()?car.fly(sim.p,sim.q,1,0,0):car.fly(sim.p,sim.q,1,dt,sim.rotor,sim)
   if(winged())rigs.get(selection).shade(sim,dt,cam.position)
 }
 else{
 car.lamp.color.set(brake?0xff8062:0xff240d)
 sit(car,sim,sim.steer,sim.wheels.map(w=>w.spin),sim.wheels.map(w=>w.length),1,dt)
 rigs.get(selection).shade(car.p.scale.x)
 }
 for(const [uid,o] of others){
 // Its place is already smooth, see network.js. Easing it here once more kept cars a
 // length behind where they are, and made them leap when they came close.
 const b=o.proxy
 if(o.fly)standing()?o.fly(b.p,b.q,1,0,0):o.fly(b.p,b.q,1,dt)
 else{const w=easeParts(o,dt);sit(o,b,w.steer,w.spins,w.lengths,1,dt)}
 o.ready=true
  // Everyone sees the parts each driver chose.
 // One that drives through this car, or through the camera, hides nothing in a trial.
 o.p.visible=!(trials.active&&(b.p.distanceToSquared(sim.p)<4||b.p.distanceToSquared(cam.position)<9))
 }
 if(!arrival&&!home.active)games.award()
 rescue.draw(scene,sim,dt,others)
 if(!input.look&&drag===null&&abs(speed)>.1){orbit*=Math.exp(-dt*3);if(!input.nod)tilt*=Math.exp(-dt*3)}
 const inverted=sim.q.x**2+sim.q.z**2>.46
 // The camera floats behind the vehicle. In the air it keeps its direction, so
 // a flip or spin plays out in view.
 chase.follow(sim.p,a,dt,{hold:inverted||selection!==HELI&&!winged()&&sim.airTime>.12,hurry:selection===HELI?1.4:1})
 const backing=sim.v.x*sin(a)+sim.v.z*cos(a)
 reverse+=(max(0,min(1,backing*.55))-reverse)*(1-Math.exp(-dt*5))
 let y=chase.level,dist=[5.1,8,3.88][view]*max(1,1/cam.aspect*.83),t=chase.heading+orbit
 if(selection===3)dist=[4.55,7.6,3.3][view]*max(1,.83/cam.aspect)
 if(selection===ROADSTER)dist=[5,7.8,3.7][view]*max(1,.83/cam.aspect)
 if(selection===RALLY)dist=[5.4,8.1,4][view]*max(1,.83/cam.aspect)
 if(selection===QUAD)dist=[4.7,7.5,3.6][view]*max(1,.83/cam.aspect)
 const far={[TALL]:[6.4,9.2,4.9],[SKITTER]:[4.4,7.4,3.3],[COMET]:[5,8,3.8],[CRAG]:[5.4,8.2,4.1],[BARON]:[6.2,9,4.7],[FORMULA]:[5.2,8.2,3.9]}[selection]
 if(far)dist=far[view]*max(1,.83/cam.aspect)
 const close=selection===1&&view===2
 const fov=close?39:winged()?Math.round(550+120*min(1,max(0,(speed-12)/9)))/10:55+4*min(1,chase.pace/16)**2
 if(abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 if(close)dist*=1.32
 dist*=1.13
 if(selection!==2)dist+=reverse*1.7
 // Close up there is less room to float.
 const loose=view===2?.6:1
 cam.position.set(x+dist*sin(t)+chase.drift.x*loose,y+(close?1.49:[trials.rough?3.2:1.9,5,1.18][view]),z+dist*cos(t)+chase.drift.z*loose)
 if(!winged()&&selection!==HELI)tiltCamera(.05)
 {
   // On the drops of the mega ramp the lane behind the car is far above it.
   cam.position.y=chase.above(cam.position.x,cam.position.y,cam.position.z,dt,course===1&&offTable(x,z)?(X,Z)=>terrainHeight(X,Z,max(level,cam.position.y),.6):terrainHeight)
 }
 const lead=close?0:2-3.2*reverse
 const into=t+chase.lean
 lookTarget.set(x-lead*sin(into)+chase.drift.x*loose*.45,y+(close?.26:view===2?.16:selection===3?.28:selection===ROADSTER?.36:selection===RALLY?.42:selection===QUAD?.4:selection===TALL?.8:far?.5:.83),z-lead*cos(into)+chase.drift.z*loose*.45)
 if(winged())flightCamera(dt,touring)
 // From high above, aim at the vehicle instead of the road ahead.
 if(tilt>0&&selection!==HELI){
   const k=min(1,tilt)*.8
   lookTarget.x+=(x-lookTarget.x)*k;lookTarget.z+=(z-lookTarget.z)*k
 }
 if(selection===HELI){
   const line=rescue.length
   const distance=[9+line*.42,4.5,13][view]
   cam.position.set(x+distance*sin(t),y+[4,9,2.5][view],z+distance*cos(t))
   tiltCamera(-.7)
   cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+1)
   lookTarget.set(x,y-min(line+.7,y-terrainHeight(x,z))*.48,z)
 }
 cameraGrounded=cam.position.y>wantedHeight+.001
 if(touring)stand(now)
 else{
   // Nothing may stand between the lens and the vehicle.
   const length=pivot.set(x,sim.p.y+.46,z).distanceTo(cam.position)
   if(hypot(x-filmed.x,z-filmed.z)>3)crane.reset()
   filmed.copy(sim.p)
   const kept=crane.place(pivot,cam.position,sim.v,dt,hidden,!trials.rough)*length
   // Aim closer to the vehicle from high above or close by.
   lookTarget.lerp(pivot,max(0,1-kept/3,min(.75,abs(crane.up)*.9)))
 }
 lens.value=!standing()?.62*cam.position.distanceTo(sim.p):0
 standing()?.film(cam,lookTarget,dt,0)
 cam.lookAt(lookTarget)
 // Lean a little with the plane.
 if(winged())cam.rotateZ(flightBank*.2)
 if(photo.on){lens.value=0;filmGap=photo.film(cam,{x,y:sim.p.y+.46,z},real)}
 const reserved=driverTags(others,names,games.tags,sim.p,cam,gl.domElement.clientWidth,gl.domElement.clientHeight,dt,!run&&!touring&&!joining&&!panel.open&&!standing(),talk)
 const roams=!run&&!touring&&!joining&&!arrival&&!panel.open
 games.update(dt,roams);chores.update(dt,roams&&!trials.active);hop.update(dt);tow.update(dt,roams);if(id)strive(dt,roams)
 talk.update(sim.p,cam,gl.domElement.clientWidth,gl.domElement.clientHeight,chatty()&&!panel.open)
 pins.update(sim.p,cam,gl.domElement.clientWidth,gl.domElement.clientHeight,dt,!run&&!touring&&!joining&&!trials.active&&!games.playing,reserved)
 fields[course]?.update(dt)
 {
   stages[course].update(dt,x,z,sim.p.y)
   if(stages[course].dusk)headlights(stages[course].dusk)
   stages[course].signal?.(true)
   if(stages[course].stir){
     const rigs=car.fly?[]:[{rig:car,sim,own:true}]
     for(const o of others.values())if(!o.fly&&o.proxy)rigs.push({rig:o,sim:o.proxy})
     const {pops=0,crunch=0}=stages[course].stir(dt,rigs,gl.domElement.height)??{}
     if(pops&&now>popAt){popAt=now+55;sound.item?.('bubble',min(.6,.3+pops*.06),Math.random()*.5-.25,.92+Math.random()*.2);rumble.pulse?.(.05,.22,.05)}
     if(crunch&&now>crunchAt){crunchAt=now+70;sound.knock('cereal',min(3,.8+crunch*.3),1);rumble.pulse?.(.03,.12,.04)}
   }
   const fx=stages[course].effects??=tireEffects(scene,course)
   fx(dt,car.fly?null:car,sim,gl.domElement.height)
 }
 glide.restore()
 x=sim.p.x;z=sim.p.z;a=sim.yaw
 if(run){
   const round=v=>+v.toFixed(4)
   stats.trace.push([ticks,segment,gas,steering,+!!brake,airPitch,input.lift||0,x,sim.p.y,z,...cam.position.toArray(),...cam.quaternion.toArray()].map(round))
 }
 crowd.update(others.values(),cam.position,quality.crowd,car,arrival?120:3)
 simplifyFar(scene,cam.position,quality.ground)
 gl.info.reset()
 if(now-lastHud>=50||now<lastHud){hud();lastHud=now}
 // A course that is loading has to be drawn, so it goes first.
 {
   const settle=arrival&&showAll(scene,[...trials.samples(),...games.samples(),...bundleSamples(),...farSamples(scene,quality.ground)])
   drawCourse()
   if(shot){photo.save();resize();drawCourse()}
   if(arrival){settle();arrival.frames++}
 }
 thread.scriptTime+=performance.now()-started
 if(home.active||!joining)stats.ready()
 if(!home.active&&!joining&&!arrival&&!$('performancePanel').open){
   stats.sample(now,physicsMs,started,run?ticks*STEP:null)
   if(run&&ticks>=90*180){
     finished=true
     if(guest)(parent.guestReports??={})[seatNumber]=stats.report()
     stats.finish()
   }
 }else stats.pause()
}
// Compile with the actual lighting and selected vehicle before allowing input.
if(home.active)tourStart()
// Frames run before the room answers, and a plane has no state until it is parked.
else teleport(camp)
await paintLoading()
performance.mark('shader-start')
await within(quality.post?trailCamera.compile():gl.compileAsync(scene,cam),30000)
boot.done('shaders','Loading textures')
await upload(gl,scene,{pause:paintLoading,going:()=>true,progress(){}})
performance.measure('rc.shaders','shader-start')
// The whole course once, still covered. Otherwise each part would go to the
// graphics chip when it first comes into view, which jerks at speed.
{
 const settle=showAll(scene,[...trials.samples(),...games.samples(),...bundleSamples(),...farSamples(scene,quality.ground)])
 drawCourse();settle()
}
gl.info.autoReset=false
stats=diagnostics(gl,()=>({network:network.report(),lab:course===3?recorder.rows:undefined,vehicle:sim.model.id,course:courses[course],preset:quality.name,
 split:guest||window.localSeat.active,players:seats.count,viewport:[innerWidth,innerHeight,devicePixelRatio]}),()=>({course:courses[course],preset:quality.name}),run,guest)
boot.done('textures','Ready')
boot.finish()
if(run)connect()
else if(!home.active){
 driver.required(true)
 driver.ready(()=>{driver.required(false);connect()})
}
last=performance.now()
requestAnimationFrame(frame)
account.start({driver,changed:locksChanged,restored:restore,typing(){keys={};drag=null}})
lockCourses()
if(home.active)requestAnimationFrame(()=>home.ready())
