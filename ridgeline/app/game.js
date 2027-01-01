import {reconcile,advancePeer,touched,passing,easeParts,corrections} from './network.js'
import {createDelay,createPing,stamp} from './clock.js'
import {createReader} from './wire.js'
const reader=createReader()
const network=corrections()
const quickest=createPing()
// `truth` is when the car was last where it says it is.
let epoch=0,networkLead=0,truth=0,told=-1
import {landmarks} from './landmarkscape.js'
import {springGap} from './landmarks.js'
import {stations,labHeight,labSlabs,labRegion,labChart,offLab,Recorder} from './lab.js'
import {bay} from './bay.js'
import {labTests,hallPlaces,hall as testHall} from './physicslab.js'
import {buildLab} from './labscape.js'
import {blocked,createCrane,createChase,createNudge} from './camera.js'
const recorder=new Recorder()
let reverse=0
import {diagnostics,routes as benchmarks,crews} from './metrics.js'
import {driver as testDriver} from './benchmark.js'
import {guest,seatNumber,prefix as storage,view as ownView,localPlayers,keyName,shortcut} from './split.js'
import {createRescue} from './rescue.js'
import {outline,solids,solidField,border,insideWalls,edges as borders} from './props.js'
import {createDebris,lens} from './debris.js'
import {diffNames} from './drivetrain.js'
import {createSound} from './audio.js'
import {createRumble} from './rumble.js'
import {buildKitchen} from './kitchen.js'
import {playroomSteps} from './bedroom.js'
import {backyardSteps} from './backyard.js'
import {washTruck} from './muck.js'
import {plot} from './allotment.js'
import {fence,yardPlaces,yardRegion,offYard,yardChart,scrambleLine,wade,yardSlabs} from './yard.js'
import {debris as looseThings} from './props.js'
import {items} from './shared.js'
import {hall,doorway} from './gamesroom.js'
import {playPlaces,playRegion,offRoom,playMiddle,playReach,guard,pilot,roomWidth,roomDepth,marks,dropStart,chartColor,loop,lane,playSlabs} from './playroom.js'
import {createStunts} from './stunts.js'
import {holdOnRamp} from './megaramp.js'
import {holdInRoom,roomTop,roomBlocks,ROOM,LARDER} from './roomsolid.js'
import {parts,holdParts,moveParts,honk} from './roomparts.js'
import {anchors} from './shared.js'
import {stands} from './movers.js'
import {createJobs} from './roamjobs.js'
import {createTow} from './roamtow.js'
import {createHop} from './roamhop.js'
import {MATS} from './roamrules.js'
import {tablePlaces,roomPlaces,larderPlace,tableCenter,tableDepth,cupStart,cupStarts,offTable,offKitchen,bumpProps,tableRegion,raceLine,kitchenSlabs} from './tabletop.js'
import {createLooks} from './roamlooks.js'
import {createSpecials} from './roamspecials.js'
import {roamModel} from './roammodels.js'
import {offroadChart,south as worktopEnd} from './offroad.js'
import {table as dinnerTable,tableChart,tourStarts} from './pizzeria.js'
import {createGarage} from './garage.js'
import {tune,clean,roamTune,fastTune,fastCourse} from './tuning.js'
import {worldSteps,tiles,places as rockPlaces,region as rockRegion,wash,extent as rockExtent,south,offWorld,cells,jumpGap} from './world.js'
import {createWeather,mesaGeometry,sandstone,grassMaterial} from './weather.js'
import {dressDesert,desertLife,pebbleShapes,tuftGeometry} from './desert.js'
import {kitMaterial} from './desertkit.js'
import {outpost} from './outpost.js'
import {wildSounds} from './wild.js'
import {rallyGap,rallyHalf,rallyLine,rallyStart} from './rally.js'
import {buildRally} from './rallyscape.js'
import {basin,bridgeDeck,copperStart,copperGap,copperHalf,copperLine,prismGap,geysers,geyserLift,pads} from './basin.js'
import {geyserBasin} from './basinscape.js'
import {buildVehicle,fitVehicle,pose,contactShadows} from './vehicle.js'
import {vehicles as fleet,START} from './models.js'
import {moveSaved} from './renamed.js'
import {createAccount} from './account.js'
import {aircraft} from './helicopter.js'
import {fly} from './flight.js'
import {createHome,roomCode} from './home.js'
import {createTrials} from './ghost.js'
import {createTimes,drawBoard} from './times.js'
import {createDriver} from './driver.js'
import {createChallenge} from './challenge.js'
import {createPins,createDrivers} from './pins.js'
import {createMoments,moments} from './moments.js'
import {createPhoto} from './photo.js'
import {createBlocked} from './blocked.js'
import {createTalk,hornOf,tintOf,EARSHOT} from './talk.js'
import {createRacing} from './racing.js'
import {createBuilder} from './builder.js'
import {fitRace,fitKit} from './racekit.js'
import {createArrival,within,upload,showAll,rehearse} from './arrival.js'
import {raceTune,tracks} from './race.js'
import {raceCourses} from './racecourses.js'
import {grandprixSteps} from './grandprixscape.js'
import {gardenSteps} from './gardenscape.js'
import {canyonSteps} from './canyonscape.js'
import {toyboxSteps} from './playscape.js'
import {createRaceItems} from './raceitems.js'
import {ITEMS} from './items.js'
import {createKart} from './kart.js'
import {createPodium} from './podium.js'
import {createRoamGames,roamPodium} from './roamgames.js'
import {events,eligible,clock,medalOf} from './trials.js'
import {createApplause} from './applause.js'
import {createTreasure} from './treasurescape.js'
import {summitBells} from './bellscape.js'
import {byCourse} from './stages.js'
import {bigDipper,rampTop,ROOM_FLOOR} from './megaramp.js'
import {dressTrials} from './stagescape.js'
import {createTouchWheel,createPedals} from './touch.js'
import {createMenu,createSteps,mark,button,choice,columns,section,setChoice,turning} from './menu.js'
import {assign,form,legend,keyLegend,press as pressOn,pressShortcut,paper as legal,symbols,typing} from './pad.js'
import {distanceText,lengthText,fineText,speedText,speedUnit,toggleSpeedUnit,onSpeedUnit} from './units.js'
const HELI=2,BIPLANE=10,PAPER=12,ROADSTER=6,RALLY=7,QUAD=8,BIKE=9,TALL=13,SKITTER=14,COMET=15,CRAG=16,BARON=17,FORMULA=18
// Low road cars: high range, handbrake drifts and the race circuits.
const sporty=()=>!!fleet[selection].road
const winged=()=>fleet[selection].body==='plane'
// Everything on wheels drifts. In 4L a truck's brake is only a brake.
const drifts=()=>selection!==HELI&&!winged()&&(race||!low)
function makeRig(scene,model){
 if(model.body==='plane')return ({'balsa-biplane':biplane,'paper-plane':paperplane}[model.id]??airplane)(scene,model)
 if(model.body==='heli')return aircraft(scene,model)
 const rig=buildVehicle(scene,model)
 fitKit(rig);return rig
}
import {airplane,airEffects} from './airplane.js'
import {biplane} from './biplane.js'
import {paperplane} from './paperplane.js'
import {createGlide} from './glide.js'
import {createSway,settle} from './sway.js'
import {soar,park,launch,altitude,flightOf,crash} from './wings.js'
import {atStart,place,LANE} from './spawn.js'
import {runways,threshold,zones,airGround,resume,flightPath,navigate,RUNWAY} from './rings.js'
import {buildAirfield} from './airfield.js'
import {createPipeline} from './render.js'
import {light,bake,relight} from './lighting.js'
import {tireEffects} from './weather.js'
import {scansFor} from './scans.js'
import {levels,order,parse,pixelRatio,applyScene,applyGlobals,limitTextures,share} from './quality.js'
import {supportPacked,usePacked,isPacked,loadPacked,picture as scenery} from './pictures.js'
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
const $=id=>document.getElementById(id),desert=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.05,350),gl=new T.WebGLRenderer({antialias:!quality.simple,alpha:true,powerPreference:'high-performance'})
gl.toneMapping=T.CustomToneMapping
const pipeline=createPipeline(gl,cam),sunTint=new T.Color(1,.72,.42)
let scene=desert,course=0,revision=-1,host=null,places,extent,unit,mapX,mapZ
const courses=['Red Rock Pass','Kitchen Workshop','Playroom Speedway','Proving Ground','The Backyard',...raceCourses.slice(5).map(c=>c.title)]
function region(x,z){
 return course>4?raceCourses[course].regionAt(x,z):course===4?yardRegion(x,z):course===3?labRegion(x,z):course===2?playRegion(x,z):course?tableRegion(x,z,sim?.p.y):rockRegion(x,z)
}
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
 // Not in the middle of a race: a new level compiles its shaders first.
 if(picked!=='auto'||run||race&&racing.live||trials.active)return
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
// The garage, once it exists: the level can change in another tab while this page loads.
let bench=null
function changeLevel(next){
 preset=next;quality=share(levels[next],players);governor.reset()
 sentinel.mark(preset,players>1)
 applyGlobals(gl,quality)
 limitTextures(gl,textureLimit(),bench?[scene,builder.scene]:[scene]);choosePictures()
 if(quality.taps)pipeline.sampling(quality.taps)
 else pipeline.release()
 applyScene(scene,quality)
 if(!bench?.openNow)resize()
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
 if(bench&&!run&&e.key==='F8'&&!e.repeat&&!garage.openNow){e.preventDefault();nextGraphics();rescue.notify('Graphics · '+(picked==='auto'?'Auto, '+quality.name:quality.name))}
})
const {sin,cos,PI,abs,atan2,hypot,min,max,floor}=Math,V=T.Vector3
let seed=432
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function mesh(g,m,x=0,y=0,z=0,p=scene){
 const a=new T.Mesh(g,m.isMaterial?m:new T.MeshStandardMaterial({color:m}))
 a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a
}
const cube=new T.BoxGeometry()
function box(p,m,x,y,z,w,h,d){let a=mesh(cube,m,x,y,z,p);a.scale.set(w,h,d);return a}
function group(p,x=0,y=0,z=0){let a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
let rescue
// `level` is the chassis height: on layered courses it picks the deck the
// driver is on, so the camera and shadows ignore bridges overhead.
let level=Infinity
const terrainHeight=(x,z,y=level,head)=>course?rescue.height(x,z,y,head):rockHeight(x,z,y,head)
terrainHeight.roof=(x,z,y,head)=>(course?stages[course]?.height:rockHeight)?.roof?.(x,z,y,head)??Infinity
terrainHeight.grip=(x,z)=>course?stages[course].height.grip(x,z):rockHeight.grip(x,z)
terrainHeight.flow=(x,z,y)=>(course?stages[course]?.height:rockHeight)?.flow?.(x,z,y)
let ringBells,rockHeight,rockFloor,trialScene,enliven,sun,weather,kitchen,playroom,rally
const details=[]
// The plane also lands on the desk, and falls off the kitchen counter.
const airGrounds=zones.map((_,i)=>airGround(i,terrainHeight))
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
function* desertSteps(){
 const scene=desert
 scene.fog=new T.FogExp2(0xc88f88,.0078)
 sun=new T.DirectionalLight(0xffdfaf,3.1)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,far:85})
 sun.shadow.normalBias=.007
 const ambient=new T.HemisphereLight(0xfff3ef,0xbf948b,1.65)
 scene.add(sun,sun.target,ambient)
 weather=createWeather(scene,sun,ambient)
 const {terrain,land,height,wild}=yield* worldSteps()
 rockHeight=height;rockFloor=height.ground
 const picture=file=>scenery(file,{sharp:quality.simple?1:quality.post?4:2})
 const rockMaterial=sandstone(picture('photo-cliff.webp'),picture('photo-gravel.webp'))
 for(const tile of [...tiles(terrain),...tiles(land,basin.cols)])mesh(tile,rockMaterial,0,0,0,scene).castShadow=false
 rally=buildRally(scene,terrain,land,rockFloor)
 yield
 trialScene=dressTrials(scene,0,rockFloor,rockMaterial)
 yield
 // Layered sandstone towers
 // Real stones replace these shapes once their scans are here.
 const pebbles=pebbleShapes(),mesa=mesaGeometry(),grass=tuftGeometry()
 let batches=new Map()
 function instance(g,c,x,y,z,w,h,d,rot=0,tilt=0){
  // The far rim surrounds the course, so it is cut like a cake.
  const tile=g===mesa?'rim'+(x>108)+floor(atan2(z-20,x>108?x-180:x)*4/PI):floor(x/30)+','+floor(z/30)
  if(!batches.has(g))batches.set(g,new Map())
  if(!batches.get(g).has(tile))batches.get(g).set(tile,[])
  let a=new T.Object3D();a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(tilt,rot,0);a.updateMatrix()
  const entry=[a.matrix,new T.Color(c)]
  batches.get(g).get(tile).push(entry)
  return entry
 }
 function tuft(x,y,z,random){
  const h=.4+random()*.75
  instance(grass,random()<.3?0x9a9a58:random()<.5?0xe0bd72:0xc9a55c,x,y-.03,z,h,h,h,random()*7)
 }
 for(let i=0;i<85;i++){
  let t=i*2.4,r=(123+rand()*23)/max(abs(sin(t)),abs(cos(t))),x=r*sin(t),z=r*cos(t),h=24+rand()*31,w=3+rand()*10

  // The far rim stands south of the rally valley, and east of Geyser Basin.
  if(z>100)z+=south-rockExtent
  if(x>108&&z>-112&&z<136)x+=basin.x1-basin.x0
  instance(mesa,[0xffffff,0xf2dcd6,0xfff0dc,0xe6d0d4][i%4],x,-7,z,w,h,w*.78,t)
 }
 // A separate sequence for the valley keeps the older scenery as it was.
 let next=5081
 const more=()=> (next=next*16807%2147483647)/2147483647
 for(let i=0;i<18;i++){
  const w=3+more()*10,x=(i%2?1:-1)*(123+more()*23),z=102+(i>>1)*11+more()*6,h=24+more()*31
  // The first ones in the east would stand in Geyser Basin.
  instance(mesa,[0xffffff,0xf2dcd6,0xfff0dc,0xe6d0d4][i%4],x>0&&z<140?x+basin.x1-basin.x0:x,-7,z,w,h,w*.78,i*2.4)
 }
 // Round Geyser Basin, north and south of it.
 let east=6029
 const cast=()=> (east=east*16807%2147483647)/2147483647
 for(let i=0;i<34;i++)instance(mesa,[0xffffff,0xf2dcd6,0xfff0dc,0xe6d0d4][i%4],i<30?118+(i>>1)*9.4+cast()*6:262+cast()*14,-7,i<30?(i%2?-111-cast()*22:135+cast()*22):-90+(i-30)*70,3+cast()*10,24+cast()*31,3+cast()*7,i*2.4)
 for(let i=0;i<11500;i++){
  if(i%512===0)yield
  const x=112+cast()*132,z=-88+cast()*200,size=cast(),room=copperGap(x,z)
  if(room<copperHalf+.7||prismGap(x,z)<1||geysers.some(g=>hypot(g.x-x,g.z-z)<g.r*1.6)||pads.some(o=>abs(x-o.x)<o.w/2&&abs(z-o.z)<o.d/2&&i%5)||byCourse[0].top(x,z)>-Infinity)continue
  const y=rockFloor(x,z),r=.025+size**5*.23
  const rock=instance(pebbles[i%4+(r<.1?8:r<.17?4:0)],[0xa05439,0xce8256,0x904635,0xe8ae78][i%4],x,y,z,r,r*.72,r*.8,i)
  if(r>.175&&!offWorld(x,z,9))stones.push({rock,x,y,z,r,turn:i})
  if(room>7.6&&i%7===0)tuft(x,y,z,cast)
 }
 for(let i=0;i<10500;i++){
  if(i%512===0)yield
  const x=more()*200-100,z=100+more()*90,size=more(),room=rallyGap(x,z)
  if(room<rallyHalf+.7)continue
  const y=rockFloor(x,z),r=.025+size**5*.23
  const rock=instance(pebbles[i%4+(r<.1?8:r<.17?4:0)],[0xa05439,0xce8256,0x904635,0xe8ae78][i%4],x,y,z,r,r*.72,r*.8,i)
  if(r>.175&&!offWorld(x,z,9))stones.push({rock,x,y,z,r,turn:i})
  if(room>6.6&&i%7===0)tuft(x,y,z,more)
 }
 for(let i=0;i<25500;i++){
  if(i%512===0)yield
  let x=rand()*200-100,z=rand()*200-100
  if(onStrip(0,x,z,3.5)||jumpGap(x,z)<.6||byCourse[0].top(x,z)>-Infinity)continue
  let d=wash(x,z),y=rockFloor(x,z),r=(.025+rand()**5*.23)*(d<2?.22:1)
  const rock=instance(pebbles[i%4+(r<.1?8:r<.17?4:0)],[0xa05439,0xce8256,0x904635,0xe8ae78][i%4],x,y,z,r,r*.72,r*.8,i)
  // Fist-sized stones lie loose. Smaller ones are grit.
  if(r>.175&&max(abs(x),abs(z))<99)stones.push({rock,x,y,z,r,turn:i})
  if(d>2.4&&i%7===0)tuft(x,y,z,rand)
 }
 cacti.push(...wild.solid)
 dressDesert(scene,wild.things,details,rockMaterial)
 {const life=desertLife(scene,rockFloor),spin=outpost(scene,rockFloor),drift=landmarks(scene,rockFloor,rockMaterial);ringBells=summitBells(scene,rockFloor);const east=geyserBasin(scene,land,rockFloor);enliven=(seconds,dt,...rest)=>{life(seconds,dt,...rest);spin(seconds%3600);drift(seconds%3600,dt,sim);east(seconds%3600,dt,sim,rest.at(-1))}}
 yield
 for(let [geo,groups] of batches){
  const material=geo===grass?grassMaterial():geo===mesa?new T.MeshStandardMaterial({vertexColors:true}):kitMaterial()
  for(const items of groups.values()){
   yield
  let a=new T.InstancedMesh(geo,material,items.length)
  items.forEach((entry,i)=>{a.setMatrixAt(i,entry[0]);a.setColorAt(i,entry[1]);entry.push(a,i)})
  a.castShadow=geo!==mesa&&pebbles.indexOf(geo)<8;a.receiveShadow=true;scene.add(a)
  if(geo!==mesa){a.computeBoundingSphere();details.push(a)}
  }
 }
}
const cacti=[],stones=[]
// Loose stones share the scenery's instanced meshes.
function stoneItems(){
 const m=new T.Matrix4()
 return stones.map(({rock,x,y,z,r,turn})=>{
   const [original,,mesh,index]=rock,scale=new V(r,r*.72,r*.8)
   return {spec:{kind:'stone',kick:true,size:r*.5,x,y,z,turn,mass:.05,core:0,friction:.9,shapes:[['box',[r*.78,r*.44,r*.62],[0,0,0]]]},
     draw(p,q,home){mesh.setMatrixAt(index,home?original:m.compose(p,q,scale));mesh.instanceMatrix.needsUpdate=true}}
 })
}
// Posts, poles and trunks that stop a vehicle, and the loose objects.
let fixed=null,debris=null,visit=0,propsReady=null
function loadProps(index){
 // The ground below any deck. The decks themselves are slabs.
 const ground=index===2?(x,z)=>stages[2].solid(x,z,1.5,-Infinity):index===1?(x,z,low)=>low?kitchen.solid(x,z,ROOM.floor,1.2):offTable(x,z)?-30:kitchen.solid(x,z,-Infinity):index===3?(x,z)=>labHeight(x,z,-Infinity,0):index?stages[index].floor??stages[index].solid:rockFloor
 const posts=solids(index,index===2?(x,z)=>stages[2].solid(x,z,-1):ground,index?[]:cacti)
 // Wheels climb over the low ones: they are part of the ground.
 fixed=solidField(posts.filter(p=>!p.low))
 debris?.reset();debris?.dispose();debris=null
 const turn=++visit
 propsReady=createDebris(index?stages[index].props??[]:[...stoneItems(),...rally.props],{ground,posts,slabs:[[bridgeDeck.box],kitchenSlabs,playSlabs,labSlabs,yardSlabs][index]??[],clear:(x,z,r)=>atStart(index,x,z,r)}).then(next=>{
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
const stages=courses.map(()=>null),stunts=createStunts()
// Courses are built when first needed, and again after retire() let them go.
const makers=[desertSteps,null,playroomSteps,null,()=>backyardSteps(looseThings[4]),...[grandprixSteps,gardenSteps,canyonSteps,toyboxSteps].map((steps,i)=>()=>steps(looseThings[5+i]))],jobs=courses.map(()=>null)
const built=index=>index?!!stages[index]:!!rockHeight&&!jobs[0]
function prepareCourse(index,budget=Infinity){
 const start=performance.now()
 if(index===3&&!stages[3])stages[3]=buildLab()
 if(index===1&&!stages[1])stages[1]=kitchen=Object.assign(buildKitchen(),{items})
 if(makers[index]&&!built(index))jobs[index]??=makers[index]()
 while(jobs[index]){
   const step=jobs[index].next()
   if(step.done){
     if(index===2)stages[2]=playroom=step.value
     if(index>3)stages[index]=step.value
     jobs[index]=null
   }else if(performance.now()-start>=budget)return false
 }
 return true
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
 const live=()=>[scene,builder.scene,...visited.filter(i=>i!==course).map(i=>i?stages[i].scene:desert),...[...rigs.values()].map(r=>r.rig.p)]
 for(const index of visited.splice(tight?1:2)){
   const old=index?stages[index].scene:desert
   // A course that starts with nothing left of the last visit.
   if(index)stages[index]=null
   else{weather.dispose();rockHeight=rockFloor=trialScene=sun=weather=rally=enliven=ringBells=null;details.length=stones.length=cacti.length=0;seed=432}
   if(index===1)kitchen=null
   if(index===2)playroom=null
   fields[index]=null
   rescue.forget(index)
   free([old],live(),gl)
   old.userData.baked?.dispose()
   old.clear();old.environment=old.background=null;old.userData={}
 }
 free(discarded.splice(0),live(),gl)
 // The renderer keeps a list of what it last drew in every scene, with the shapes
 // and pictures. Red Rock Pass uses the same scene again, so its list never went.
 gl.renderLists.dispose()
}
// Vehicles that left. What they alone used goes at the next good moment.
const discarded=[]
function discard(rig){
 scene.remove(rig.p);discarded.push(rig.p)
}
function loadCourse(index){
 prepareCourse(index)
 course=index
 scene=course?stages[course].scene:desert
 // Red Rock Pass is built in tiles.
 if(course&&!scene.userData.split){scene.userData.split=true;splitLarge(scene,course>4?40:24)}
 light(gl,scene)
 applyScene(scene,quality)
 // The Kitchen's far walls are further off since the dinner table stands in it.
 cam.far=course===1?520:350;cam.updateProjectionMatrix()
 gl.toneMappingExposure=[1.36,1.16,1.08,1.1,1.12,1.16,1.12,1.06,1.08][course]
 level=Infinity
 rescue.course(scene,index,course?stages[course].solid:rockHeight)
 if(runways[index].length)fields[index]??=buildAirfield(scene,index,course?stages[course].height:rockHeight)
 loadProps(index)
 places=[rockPlaces,[...tablePlaces,...roomPlaces.slice(0,-1),larderPlace],playPlaces,[...stations,...hallPlaces],yardPlaces][course]??raceCourses[course].places
 // The middle of the course, for the ones that are not built round 0, 0.
 mapX=[(basin.x1-rockExtent)/2,(dinnerTable.x1-60)/2,playMiddle,(bay.x1-64)/2,(plot.x1-fence)/2][index]??raceCourses[index].layout.chart.x??0
 mapZ=index>4?raceCourses[index].layout.chart.z:index===1?tableCenter:index===3?(testHall.z1-64)/2:index?0:(south-rockExtent)/2
 extent=[(basin.x1+rockExtent)/2,max(tableDepth,dinnerTable.x1+60)/2+4,playReach+3,(bay.x1+66)/2,(plot.x1+fence)/2+4][course]??raceCourses[course].layout.chart.extent
 // The whole room round the counter and the dinner table, and the pantry.
 if(index===1&&bigDipper){mapX=(ROOM.x0+LARDER.x1)/2;mapZ=(ROOM.z0+ROOM.z1)/2;extent=(LARDER.x1-ROOM.x0)/2+4}
 unit=extent/360
 document.title='Ridgeline RC • '+courses[course]
 for(const name of ['course','atlasTitle'])$(name).textContent=courses[course].toUpperCase()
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
const builds=fleet.map(model=>{
 let saved
 try{saved=JSON.parse(localStorage.getItem(storage+'build:'+model.id))}catch{}
 return tune(model,run?[]:saved)
})
let racing,race=false
// Drifts, boosts and tricks of race mode, for this player's car.
const kart=createKart(),slips=[]
function createTruck(model){
 if(racing?.on)model=raceTune(model,racing.setup)
 const truck=new (driverOf(model))(model.body==='plane'?planeHeight:terrainHeight,model)
 truck.gears={trail:model,roam:racing?.on||run?model:roamTune(model),fast:racing?.on||run?model:fastTune(model)}

 try{
   const saved=JSON.parse(localStorage.getItem(storage+'diffs:'+model.id))
   if(!run&&!racing?.on&&Array.isArray(saved)&&saved.length===2&&saved.every(n=>[0,1,2].includes(n)))truck.diffs=saved
 }catch{}
 return truck
}
let sim=createTruck(builds[selection])
visited.push(course)
// Both seats play through one audio output. iPads stop the first when a second opens.
const sound=(guest&&parent.localSound?.join(window))||createSound()
window.localSound=sound
const rumble=createRumble(storage+'rumble')
let low=run==='ridge',accumulator=0
function shift(){
 if(selection===HELI)return rescueMenu()
 if(winged()||selection===BIKE)return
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
 return (course>4?!raceCourses[course].layout.outside(x,z):course===4?!offYard(x,z,2):course===3?!offLab(x,z,4):course===2?!offRoom(x,z,2):course===1?!offKitchen(x,z,sim.p.y,2):!offWorld(x,z,12))&&sim.wheels.every(w=>w.load>.06)
  &&sim.omega.length()<1.1&&sim.q.x**2+sim.q.z**2<.052
}
function teleport(point,recovered=false){
 trials.moved(recovered)
 epoch=(epoch+1)%10000
 rescue.release()
 stunts.reset()
 sim.supportHeight=null
 level=point.y??Infinity
 sim.reset(point.x,point.z,point.a)
 if(winged()){
   if(point.fly)launch(sim,point)
   else{
     // Always set down at the end of a runway, ready to go. The back of a race
     // grid stands up to 6.5 behind it.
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
 recorder.reset();$('labHud').textContent='';crane.reset();chase.reset(sim.p,a);reverse=0;stuntView=0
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
 if(racing.recover())return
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
const rigNames={'summit-01':'Summit 01','thistlejack':'Mud Newt','apex-27':'Apex 27','furrowby':'Hay Bale','swift-a1':'Swift A1','balsa-biplane':'Balsa Biplane','paper-plane':'Paper Plane','brackenback':'Rock Toad','crumpet':'Crumpet','whirligust-88':'Gravel Hare 88','tussock-500':'Bog Badger 500','nettlewasp-200':'Dirt Cricket 200','tall-order':'Tall Order','skitter-8':'Skitter 8','clay-comet':'Clay Comet 14','cragjack':'Cragjack 4','dust-baron':'Dust Baron 52','fernowl-71':'Quick Finch 71'}
const builder=createBuilder({gl,sound})
const garage=createGarage(builder,rigNames,settings=>{
 const slot=stable()?{x,z,a,y:sim.p.y}:safe.at(-1)
 const model=tune(fleet[selection],settings)
 builds[selection]=model
 try{localStorage.setItem(storage+'build:'+model.id,JSON.stringify(model.settings))}catch{}
 sim=createTruck(model)
 fitVehicle(car,model);fitKit(car)
 teleport(slot)
 if(trials.active)startTrial()
 setTimeout(()=>{if(!arrival&&!race)account.invite('garage')},900)
},storage,()=>looks.finds(),text=>rescue.notify(text))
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
bench=garage
gl.domElement.addEventListener('webglcontextrestored',()=>{
 clearTimeout(lostTimer);lostTimer=null
 if(lostCover){lostCover=false;cover.progress(1);cover.hide()}
 // Once can be chance. Twice is a device short of memory.
 if(losses>1&&picked==='auto'&&preset!=='low')stepDown()
 weather?.stale()
 relight(gl,[builder.scene,...stages.filter(Boolean).map(s=>s.scene)])
})
const driver=createDriver(seatNumber,(name,fromAccount)=>{
 driverLabels()
 if(!fromAccount)account.renamed()
 if(socket?.readyState!==1)return
 socket.send(JSON.stringify({revision,name:driver.name}))
 times.load()
})
// Runs of a vehicle that is gone are driven by one of about the same size.
const ghostRig=id=>{const model=fleet.find(m=>m.id===id);return model.retired?fleet[START]:model}
const times=createTimes({driver,vehicles:fleet.map(m=>m.id),changed(){
 trials.update();challenge.refresh();fillBoards()
},podium(){setTimeout(()=>{if(!arrival&&!race)account.invite('board')},1800)}})
const trials=createTrials({storage,times,dt:STEP,applause:createApplause({sound,pulse:rumble.pulse,ground:(x,z,y)=>terrainHeight(x,z,y)}),
 finished:(event,{faults=0})=>{specials.add('trial',1);games.ran(event.id,faults)},
 pose:(rig,p,q,...rest)=>rig.fly?rig.fly(p,q,1,1/60):pose(rig,p,q,...rest),
 build:(scene,id,settings)=>makeRig(scene,tune(ghostRig(id),settings)),
 fit:(rig,id,settings)=>{if(!rig.fly){fitVehicle(rig,tune(ghostRig(id),settings));fitKit(rig)}},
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
const chatty=()=>!race&&!trials.active&&!run&&!home.active&&!arrival&&!joining&&!games.offers
// Photo mode: one player on the screen, and nothing going on that needs a driver.
const photoMay=()=>chatty()&&!guest&&onScreen()===1&&!games.playing&&!games.podium
const photoFree=()=>photoMay()&&!panel.open&&!atlas.open&&!garage.openNow&&!driver.open&&!account.open&&!$('performancePanel').open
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
const deed=what=>{if(socket?.readyState===1&&revision>=0&&!race)socket.send(JSON.stringify({revision,deed:what}))}
function heardDeed([uid,what]){
 if(race||hushed.has(uid))return
 const nut=Number.isInteger(what),name=nameOf(uid),p=others.get(uid)?.proxy?.p
 // Whoever was close by has found the nut too.
 if(nut&&p&&!trials.active&&p.distanceTo(sim.p)<40&&treasure.together(what,name))return
 const job=nut?null:jobsHere().find(j=>j.id===what)?.name
 if((nut||job)&&!trials.active&&!panel.open&&!atlas.open&&!home.active)games.say(nut?name+' found a golden nut':name+' has done '+job,'',4)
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
function openGarage(){
 if(atlas.open)atlas.close()
 if(racing.on)return
 if(car.fly)return show('settings')
 rescue.release()
 keys={};drag=null
 washTruck()
 panel.close();atlas.close()
 garage.open(builds[selection])
}
$('garageBtn').onclick=openGarage
function key(e){
 // Whatever is on the screen by now, a key that is let go is no longer held.
 if(e.type==='keyup')keys[keyName(e)]=false
 if(home.active&&!panel.open||run||$('performancePanel').open)return
 if(driver.open||account.open||arrival)return
 rumble.away()
 if(shortcut(e)){if(e.metaKey)keys={};return}
 let k=keyName(e)
 if(k===' '&&!panel.open&&!atlas.open&&!garage.openNow)e.preventDefault()
 if(photo.on){if(!e.repeat){if(k!=='tab')e.preventDefault();photo.key(k,e.type==='keydown')}return}
 if(garage.openNow){
   if(e.type==='keydown'){if(k.startsWith('arrow')||[' ','enter','escape','backspace'].includes(k))e.preventDefault();if(!e.repeat||k.startsWith('arrow'))garage.key(k)}
   return
 }
 if(racing.staged&&!panel.open&&!atlas.open&&(k!=='escape'||builder.on)){
   if(builder.on&&(k==='backspace'||k==='escape'))e.preventDefault()
   if(e.type==='keydown'){if(k.startsWith('arrow')||k==='enter')e.preventDefault();if(!e.repeat||!['enter',' ','r','escape','backspace'].includes(k))racing.press(k)}
   return
 }
 if(e.type==='keydown'&&panel.open&&k.startsWith('arrow')){
   e.preventDefault()
   menu.move((k==='arrowright')-(k==='arrowleft'),(k==='arrowdown')-(k==='arrowup'))
   return
 }
 if(home.active)return
 if(e.type==='keydown'&&!e.repeat){
 // Prevent the same press from closing the dialog it just opened.
 if(k==='escape'&&!panel.open&&!atlas.open){e.preventDefault();return show('drive')}
 if(k==='e'&&!race)return openGarage()
 if(k==='m')toggleMap()
 if(atlas.open||panel.open)return
 if(chatty()&&talk.key(k))return
 if(k==='p')return openPhoto()
 if(k==='t'&&!racing.on&&!tow.press())rescueMenu()
 if(k==='g'&&!racing.on)shift()
 if(k==='r')recover()
 if(k==='b'&&trials.active&&!games.offers)startTrial()
 if((k==='x'||k==='e')&&race){things.press();return}
 // Up the road instead of behind the car, or the other way round.
 if((k==='q'||k==='g')&&race){things.use(things.other);return}
 if(games.key(k))return
 if(k==='x'&&(challenge.accept()||startNext()))return
 if(k==='c')nextView()
 }
 if(e.type==='keyup'&&race&&(k==='x'||k==='e'))things.release()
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
const outside=(X,Z,margin,y)=>course>4?raceCourses[course].layout.outside(X,Z):course===4?offYard(X,Z,margin):course===2?offRoom(X,Z,min(margin,3)):course===1?offKitchen(X,Z,y,min(margin,2)):course?offLab(X,Z,margin):offWorld(X,Z,margin)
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
 const movers=race&&racing.watching!==null?[]:[Object.assign(self,{id:'self',own:true,model:sim.model,p:sim.p,q:sim.q,yaw:sim.yaw,v:sim.v,omega:sim.omega,air:/heli|plane/.test(sim.model.body)?undefined:!sim.wheels.some(w=>w.load)})]
 if(!joining&&!trials.active)for(const [uid,o] of others)if(o.proxy)movers.push({id:uid,model:o.proxy.model,p:o.proxy.p,q:o.proxy.q,yaw:o.proxy.yaw,v:o.proxy.v,omega:o.proxy.omega})
 trials.bend(movers,dt)
 const touch=course?stages[course]?.touch:ringBells
 touch?.(dt,movers,answer)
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
 // A bell carries across the valley, a piano key across the room.
 key(key,loud,at,bell){const dx=at.x-sim.p.x,dz=at.z-sim.p.z,d=hypot(dx,dz),e=cam.matrixWorld.elements;sound.pling?.(key,loud*max(0,1-d/(bell?260:90))**1.5,.7*(dx*e[0]+dz*e[2])/max(8,d),bell)},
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
 const on=(!!trials.active||games.daring)&&!race
 rescue.seclude(on)
 for(const [uid,o] of others)passing(o,on||trying.includes(uid),sim.p)
 if(!on&&later.size&&debris){debris.place([...later.values()]);later.clear()}
 if(race||joining||socket?.readyState!==1||revision<0||toldTrial===revision+':'+on)return
 toldTrial=revision+':'+on
 socket.send(JSON.stringify({revision,trial:on}))
}
const passes=o=>o.through||race&&(racing.phantom||o.fresh>performance.now()||things.mighty(id)||things.mighty(o.uid))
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
 things.clear();things.reset()
 loadCourse(index)
 for(const {rig,root} of rigs.values())scene.add(rig.p,root)
 if(escort)scene.add(escort.p)
 retire()
 governor.reset(false)
 chartTerrain()
}
// A new course loads behind the loading screen. The old one stays until the new
// one can be built, and messages from the room wait until then. Nobody else in
// the room waits: this driver is just not on the course yet.
const DOWNLOAD=20000
async function travel(room,queue=[]){
 const trip=arrival={index:room.course,room,queue,states:null,here:false,warm:false,frames:0}
 const going=()=>arrival===trip
 let missing=[]
 keys={};drag=null
 for(const dialog of [panel,atlas,$('performancePanel')])if(dialog.open)dialog.close()
 cover.show(trip.index,courses[trip.index])
 try{
   missing=await boot.load(trip.index,part=>{if(going())cover.progress(.45*part)},DOWNLOAD)
   if(!going())return
   await within(scansFor(trip.index),4000)
   if(!going())return
   let built=.45
   cover.progress(built,'Building the course')
   await paintLoading()
   while(going()&&!prepareCourse(trip.index,40)){
     built+=(.65-built)*.05
     cover.progress(built)
     await paintLoading()
   }
   if(!going())return
   trip.here=true
   roomUpdate(trip.room)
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
   while(going()&&(trip.frames<2||crowd.busy)&&!document.hidden&&!garage.openNow&&performance.now()<limit)await paintLoading()
   if(!going())return
   if(racing.on)await rehearse(Object.keys(ITEMS).map(k=>boot.card('item-'+k)),paintLoading)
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
 // What lies on the road counts, but not the sounds and news of getting there.
 else if(msg.items)arrival.queue.push({items:{...msg.items,news:[]}})
 else if(msg.race||msg.props||msg.world||msg.roam||msg.work)arrival.queue.push(msg)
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
 if(!run&&!race&&account.barred('vehicle',selection)){choose(START);window.notice('That vehicle is not unlocked')}
 lockCourses()
 racing.redraw()
 const tab=panel.open&&!panel.classList.contains('compact')&&document.querySelector('#mtabs [aria-selected=true]')
 if(tab)show(home.active?'settings':tab.dataset.tab)
}
// Builds and best times came in from the account, on a device that did not have them.
function restore(keys){
 fleet.forEach((model,i)=>{
   if(!keys.has('build:'+model.id)||garage.openNow)return
   let saved
   try{saved=JSON.parse(localStorage.getItem(storage+'build:'+model.id))}catch{}
   builds[i]=tune(model,saved)
   if(i!==selection||race)return
   const slot=stable()?{x,z,a,y:sim.p.y}:safe.at(-1)
   sim=createTruck(builds[i])
   if(!car.fly){fitVehicle(car,sim.model);fitKit(car)}
   teleport(slot)
 })
 times.renew()
 treasure.load()
}
// The home screen says who is signed in, or how to join.
function homeAccount(){
 const card=$('haccount'),m=account.member,[name,detail]=card.querySelectorAll('b,span')
 card.hidden=!account.offered
 card.classList.toggle('in',!!m)
 name.textContent=m?m.name:'You are not signed in'
 detail.textContent=m?'Signed in':account.joinable?'Save your builds and times on every device':'Sign in to get your builds and times'
 $('hjoin').hidden=!!m||!account.joinable;$('hsignin').hidden=!!m;$('hme').hidden=!m
 // A member's name is on the card.
 $('homeName').hidden=!!m||!driver.name
}
// The home screen: the way to the shop, and the courses for a new lobby.
function lockCourses(){
 homeAccount()
 $('homeShop').hidden=!account.shop
 document.body.classList.toggle('shop',account.shop)
 const list=[...$('hcourse').children]
 for(const b of list)b.hidden=account.barred('course',+b.dataset.value)
 // A picked course that went away leaves the Kitchen, which is always free.
 if(list.some(b=>b.hidden&&b.getAttribute('aria-pressed')==='true'))list[1].click()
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
 if(msg.mode==='race'&&!race){race=true;flightUI()}
 stages[course]?.dusk?.set(evening,changed||firstJoin||home.active)
 // A room starts in the light its host drove in last.
 if(firstJoin&&host===id&&!guest&&!race&&msg.mode!=='race'&&Object.keys(names).length===1&&likesEvening()!==evening)setTimeout(askLight,300,likesEvening())
 if(race){
   // Race control puts everyone on the grid.
   if(changed||firstJoin){trials.roam(course,scene,terrainHeight,true);joining=true;orbit=0;keys={}}
 }else if(changed||firstJoin){
   // Whoever comes later starts beside the host, if that is far from the start.
   besideHost=firstJoin&&host!==id
   openCourse()
   safe=[camp]
   joining=true
   teleport(place(msg.slot))
   if(course)orbit=.32
   keys={}
   if(changed)panel.close()
 }
 if(panel.open)courseMenu()
}
// Holds this seat's place in a race through a reload or a lost connection.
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
 if(msg.quiet){hushed=new Set(msg.quiet);redrawOnline();return}
 if(msg.blocked){
   const {name,told}=msg.blocked
   blockList.add(msg.blocked)
   rescue.notify(told?name+' is reported and blocked. Thank you.':told===false?name+' is blocked. The report could not be sent.':name+' is blocked')
   return
 }
 if(msg.said){if(chatty())talk.receive(msg.said,msg.near,uid=>others.get(uid)?.seen);return}
 if(arrival&&!arrival.here){hold(msg);return}
 if(msg.race){racing.receive(msg.race,id,networkLead,host===id);return}
 if(msg.items){if(racing.road||racing.skies)things.receive(msg.items);return}
 if(msg.roam||msg.work){if(msg.revision===revision){if(msg.roam)games.receive(msg.roam);if(msg.work)chores.receive(msg.work,!!msg.roam)}return}
 if(msg.props){receiveProps(msg);return}
 if(msg.world){if(msg.revision===revision){trying=msg.trials??[];rescue.receive(msg,id)}return}
 if(!Array.isArray(msg)){msg.course===course?roomUpdate(msg):travel(msg);return}
 states=msg
 // Computer drivers in a race have no name in the room.
 $('players').textContent=max(1,msg.filter(([uid])=>race?names[uid]:!games.bot(uid)).length)+(slow>3?' · SLOW':' ONLINE');$('dot').style.background=slow>3?'#ffc24a':'#99f7ab'
 for(let [uid,X,Z,A,S,N,F,...body] of msg){
 if(uid===id)continue
 const base=fleet[body[11]]||fleet[START]
 const settings=clean(body.slice(12))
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
   // Just put back on the road: drive through it for a moment, as it does.
   if(old&&old.epoch!==proxy.epoch&&racing.live)rig.fresh=now+2000
   // News of a computer driver only comes one way, from the server.
   const lead=(race&&racing.driver(uid)?.bot?networkLead/2+.015:networkLead)+(rig.delay??=createDelay())(proxy.stamp,now)
   if(!old||old.epoch!==proxy.epoch||old.p.distanceToSquared(proxy.p)>100)rig.ready=false
   Object.assign(rig,{X,Z,body,proxy:reconcile(old,proxy,lead,network.record),seq})
 }
 }
 for(const [uid,o] of others)o.uid=uid
 for(let [k,o] of others)if(!msg.some(v=>v[0]===k)){discard(o);others.delete(k)}
 if(joining&&!arrival){
   joining=false
   if(crashNews){crashNews=false;rescue.notify('The game closed unexpectedly. Graphics are on '+quality.name+' now.')}
   if(race)return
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
const lastCourse=()=>revision>=0&&!race&&course<=4?'&on='+course:''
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
     show('online')
     const full=document.createElement('p')
     full.id='info'
     full.textContent='Every seat is taken. Leave to the home screen to choose a lobby, or start a private room.'
     menu.panes.online.prepend(full)
   }
   return
 }
 if(panel.open)courseMenu()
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
// Home screen. Until a lobby is chosen the player's own rig drives a demo
// lap with real physics and nothing is sent to the server.
let query=location.search,escort=null,tourClock=0,idle=0
const routes=[
 {x:0,z:14,a:-PI/2,line:(u,v)=>hypot(u,v)-14},
 {...cupStart,line:raceLine},
 // Trucks cannot hold the loop: they join after the jump.
 {...dropStart,pilot:true,truck:{x:10,z:-20.6,a:PI/2}},
 ['Summit 01'],
 {...events.find(e=>e.id===4).start,line:scrambleLine}
]
try{const why=sessionStorage.getItem('removed');if(why){sessionStorage.removeItem('removed');setTimeout(()=>window.notice(why==='Kept out'?'You cannot play in public lobbies for now. Private lobbies still work.':why==='Blocked'?'You cannot join that lobby.':'The host sent you out of that lobby.'),1500)}}catch{}
const home=createHome({seat,headers:()=>blockList.headers(driver.screen),ready:next=>driver.ready(next),enter(lobby){
 sound.leaveHome()
 const q=new URLSearchParams({room:lobby.room})
 // Kept in the link, so a race room is one again after everyone has left.
 if(lobby.mode==='race'&&lobby.room!=='race')q.set('mode','race')
 moved('?'+q)
 if(lobby.create){
   q.set('name',lobby.name);q.set('course',lobby.course)
   if(lobby.listed)q.set('listed','1')
 }
 query='?'+q
 if(escort)escort.p.visible=false
 view=0;keys={};drag=null
 connect()
}})
let tourFlight=null
function tourStart(){
 idle=0;tourFlight=null
 const start=winged()?{...events.find(e=>e.ring&&e.course===course).start,strip:true}:!sporty()&&routes[course].truck||routes[course]
 safe=[start]
 teleport(start)
}
let tourStops=0
// Build the next place a few milliseconds at a time behind the menu.
async function tourOn(next){
 await boot.load(next,()=>{},DOWNLOAD)
 while(home.active&&!prepareCourse(next,5))await new Promise(r=>setTimeout(r,document.hidden?1000:16))
 if(home.active)home.fade(()=>{switchCourse(next);tourStart()})
}
function tour(dt,now){
 tourClock+=dt
 // Small devices stay in one place, and nobody tours all night.
 if(tourClock>34&&!tight&&tourStops<8){
   tourClock=0;tourStops++
   tourOn([1,2,4,0,0][course])
 }
 const up=new V(0,1,0).applyQuaternion(sim.q).y
 if(winged()){
   tourFlight??={path:flightPath(events.find(e=>e.ring&&e.course===course)),at:0}
   if(sim.wreck||tourFlight.at>=tourFlight.path.length-3)tourStart()
   else return navigate(sim,tourFlight.path,tourFlight)
   return {gas:0,steering:0}
 }
 idle=speed<.35||(selection!==2&&up<.35)?idle+dt:0
 if(idle>5)tourStart()
 if(selection!==2){
   escort??=aircraft(scene,builds[2])
   const t=now*.00033
   const px=x+7.5*sin(t),pz=z+7.5*cos(t)
   const py=max(sim.p.y,terrainHeight(px,pz))+4.2+.35*sin(now*.0011)
   escort.fly(new V(px,py,pz),new T.Quaternion().setFromEuler(new T.Euler(-.13,t-PI/2,.22,'YXZ')),min(1,dt*4))
 }
 if(selection===2)return {gas:.55,steering:.28}
 if(routes[course].pilot)return pilot(sim)
 const {line}=routes[course],e=.2,d=line(x,z)
 const gx=(line(x+e,z)-line(x-e,z))/(2*e),gz=(line(x,z+e)-line(x,z-e))/(2*e)
 if(!Number.isFinite(gx+gz+d)){tourStart();return {gas:0,steering:0}}
 const pull=max(-1,min(1,d*.35))
 let turn=atan2(-(gz-pull*gx),gx+pull*gz)-a
 turn=atan2(sin(turn),cos(turn))
 return {gas:sporty()?.42:.6,steering:max(-1,min(1,turn*1.6))}
}
setInterval(()=>{
 if(joining||arrival||race&&!racing.drives||socket.readyState!==1||socket.bufferedAmount)return
 const now=performance.now(),still=garage.openNow||now-truth>400
 // Nothing new since last time, unless the game stands still, as in a hidden tab.
 if(truth===told&&!still)return
 told=truth
 socket.send(JSON.stringify({revision,state:[x,z,a,speed,still?0:sim.v.x,still?0:sim.v.z,sim.p.y,...sim.q.toArray(),sim.steer,sim.spin,...sim.wheels.map(w=>w.length),selection,...sim.model.settings,still?0:sim.omega.y,+garage.openNow,sequence=(sequence+1)%10000,...sim.wheels.map(w=>w.spin),epoch,still?0:sim.v.y,stamp(still?now:truth)].map(v=>+v.toFixed(5))}))
},33)
const panel=$('panel'),menu=createMenu()
$('close').onclick=()=>panel.close()
function courseMenu(){
 const picker=$('courses')
 const canChoose=host!=null&&host===id
 picker.querySelector('small').textContent=canChoose?'You host this room. Picking a course moves everyone.':host==null?'Connecting…':nameOf(host)+' hosts this room and picks the course.'
 courses.forEach((name,i)=>{
   const b=picker.querySelectorAll('button')[i]
   // Tracks made for racing are not in free roam.
   if(!b)return
   b.disabled=!canChoose
   b.setAttribute('aria-pressed',i===course)
   b.onclick=()=>{
     if(canChoose&&socket.readyState===1)socket.send(JSON.stringify({revision,course:i}))
     panel.close()
   }
   b.hidden=i!==course&&account.barred('course',i)
 })
 picker.dataset.shown=courses.filter((name,i)=>i===course||!account.barred('course',i)).length
 $('courseShop').replaceChildren(...[account.perkRow('course'),account.shopRow('course')].filter(Boolean))
}
function updateDiffs(){
 if(!$('diff0'))return
 for(const i of [0,1]){
   setChoice($('diff'+i),diffNames[sim.diffs[i]])
 }
}
function rescueMenu(){
 if(winged())return
 if(selection===2)return rescue.magnet()
 if(rescue.attached){rescue.release();return}
 show('rescue')
}
$('rescue').onclick=rescueMenu
// Actions that leave the menu close it first.
const act=run=>()=>{panel.close();run()}
// Indexed like `fleet`: title, spoken name, what it is for. The first is retired.
const fleetNotes=[
 ['Summit 01'],
 ['Mud Newt','Mud Newt · open trail crawler','Open-top crawler on big soft tires. Turns tightly on narrow trails.'],
 ['Kestrel H1','Kestrel H1 · RC helicopter','Flies, and lifts other trucks with a magnet.'],
 ['Apex 27','Apex 27 · RC drift racer','Low and fast. Built for the race circuits.'],
 ['Hay Bale','Hay Bale · classic pickup','Classic pickup crawler with a soft suspension.'],
 ['Swift A1','Swift A1 · RC stunt plane','Short take-offs, loops and rolls. Flies the ring trials.'],
 ['Crumpet','Crumpet · vintage roadster','British roadster with racing stripes. Quick on roads, happy to slide.'],
 ['Gravel Hare 88','Gravel Hare 88 · rally car','All-wheel drive and a wing to match. Made for the Red Rock Rally.'],
 ['Bog Badger 500','Bog Badger 500 · four-wheeler','Farm quad on big soft tires. Quicker than the trucks, with a cushy ride on rough ground.'],
 ['Dirt Cricket 200','Dirt Cricket 200 · dirt bike','Two wheels. Leans into turns, wheelies and soaks up big jumps.'],
 ['Balsa Biplane','Balsa Biplane · rubber-band flyer','Slow, light and easy to turn. Flies the ring trials.'],
 ['Rock Toad','Rock Toad · four-door trail crawler','Four-door crawler with a loaded roof rack. Steady climber with a planted ride.'],
 ['Paper Plane','Paper Plane · DIY twin-propeller kit','A folded sheet of A4 with two tiny motors. The slowest and gentlest to fly.'],
 ['Tall Order','Tall Order · monster truck','Pops wheelies, holds them as long as you like and flips fast in the air.'],
 ['Skitter 8','Skitter 8 · race buggy','Light, quick and planted. Loves jumps and rough ground.'],
 ['Clay Comet 14','Clay Comet 14 · winged sprint car','Full throttle and some steering swing the tail out. Steer it with the pedal.'],
 ['Cragjack 4','Cragjack 4 · rock bouncer','Steers with all four wheels and climbs what stops the others.'],
 ['Dust Baron 52','Dust Baron 52 · desert race truck','Long, soft suspension. Floats over ruts and slides wide out of corners.'],
 ['Quick Finch 71','Quick Finch 71 · grand prix car','The fastest car in the game. The faster it goes, the harder it grips.']
]
const fleetGroups=[['Dirt and big air',[13,14,17,16,15]],['Trails and rocks',[1,11,4,8,9]],['Racing',[18,7,3,6]],['In the air',[5,10,12,2]]]
// A player of a split screen without controls yet reads about the controller.
const onPad=()=>activePad!==null||document.body.classList.contains('unmanned')
// The other half of a shared keyboard, and what that leaves player one.
function guestControls(){
 const always=[['Recover','Backspace'],['Camera','.']]
 if(winged())return [['Throttle','Right Shift'],['Slow down, flaps and brakes','Enter'],['Roll left or right','← →'],['Climb','↓'],['Dive, or take off','↑'],['Turn','Roll, then pull back'],['Back to the runway','Backspace'],['Camera','.']]
 if(selection===HELI)return [['Fly','↑ / ↓'],['Turn','← / →'],['Up / down','Enter / Right Shift'],['Magnet','/'],...always]
 return [['Drive and steer','Arrow keys'],...race?[['Drift, or trick in the air','Enter'],['Use item, hold to keep it behind you','/'],['Throw it the other way',','],['Look behind','.']]:[[drifts()?'Brake and drift':'Brake','Enter'],['Shift 4H / 4L',','],['Start a trial','/']],['Slow, precise throttle','Right Shift'],...always]
}
function planeControls(){
 const fly=[['Turn','Roll, then pull back']]
 if(onPad())return [['Throttle','RT'],['Slow down, flaps and brakes','LT'],['Roll left or right','Left stick'],['Climb','Pull the stick back'],['Rudder','LB / RB'],...fly,['Rolls and loops','Keep holding the stick'],['Look around, up and down','Right stick'],['Back to the runway','B'],['Camera','Y'],['Horn','D-pad right'],['Greetings','D-pad left'],['Retry trial','D-pad left'],['Exit trial','D-pad right'],['Map','View'],['Menu','☰']]
 if(document.body.classList.contains('touch'))return [['Roll left or right','Slide sideways'],['Climb','Slide down'],['Dive','Slide up'],...fly,['Rolls and loops','Keep holding'],['Throttle','Hold Throttle'],['Slow down and land','Hold Slow'],['Map','Tap the small map']]
 const duo=document.body.classList.contains('duo')
 return [['Throttle','W'],['Slow down, flaps and brakes','S'],...duo?[['Roll left or right','A / D'],['Climb','Numpad 5'],['Dive','Numpad 8']]:[['Roll left or right','← → or numpad 4 / 6'],['Climb','↓ or numpad 5'],['Dive','↑ or numpad 8'],['Rudder','A / D']],...fly,['Rolls and loops','Keep holding'],['Back to the runway','R'],['Camera','C'],['Horn','H'],['Greetings','V'],['Photo mode','P'],['Retry trial','B'],['Map','M'],['Menu','Esc']]
}
// The bike has no low range.
const controlList=()=>controlRows().filter(([name])=>selection!==BIKE&&!race||!name.startsWith('Shift')).filter(([name])=>!race||!['Garage','Tow line, to what the ring marks','Rescue','Winch in / out','Detach cable','Retry trial','Exit trial','Horn','Greetings','Photo mode'].includes(name))
function controlRows(){
 const {classList}=document.body
 if(guest&&!onPad()&&!classList.contains('touch'))return guestControls()
 if(winged())return planeControls()
 const air=selection===2,wheelie=how=>selection===BIKE||selection===TALL?[['Wheelie',how+' with the throttle on']]:[]
 if(onPad())return air
  ?[['Fly','Left stick'],['Turn','Right stick left / right'],['Look up / down','Right stick up / down'],['Up / down','RT / LT'],['Magnet','X'],['Winch','D-pad up / down'],['Horn','D-pad right'],['Greetings','D-pad left'],['Camera','Y'],['Menu','☰']]
  :[['Drive / reverse','RT / LT'],['Steer, or tilt in the air','Left stick'],['Look around, up and down','Right stick'],...race?[['Drift, or trick in the air','A'],['Use item, hold to keep it behind you','X'],['Throw it ahead or back','Left stick with X'],['Look behind','Hold LS in']]:[[drifts()?'Brake and drift':'Brake','A']],...wheelie('Left stick down'),['Slow, precise throttle','LB'],['Shift 4H / 4L','X'],['Recover','B'],['Camera','Y'],['Garage','RB'],['Tow line, to what the ring marks','D-pad down'],['Rescue','D-pad up'],['Winch in / out','D-pad up / down'],['Detach cable','RB'],['Horn','D-pad right'],['Greetings','D-pad left'],['Retry trial','D-pad left'],['Exit trial','D-pad right'],['Map','View'],['Menu','☰']]
 if(document.body.classList.contains('touch'))return air
  ?[['Turn','Slide on the left side'],['Fly','Forward / Back'],['Height','Rise / Lower']]
  :[['Steer','Slide on the left side'],['Tilt in the air','Slide any way'],...wheelie('Slide down'),['Drive','Hold Throttle'],...drifts()&&!race?[['Drift','Tap Drift while you steer']]:[],...race?[['Drift, or trick in the air','Hold Drift while you steer'],['Use item, hold to keep it behind you','Tap the item'],['Throw it ahead or back','Swipe the item up or down']]:[],['Brake, then reverse','Hold Brake'],['Swap pedals','Slide your thumb across'],['Look around','Drag the scenery'],['Horn','Tap the middle of the wheel'],['Shift 4H / 4L','Tap the gear'],['Map','Tap the small map']]
 return air
  ?[['Fly','W / S'],['Turn','A / D'],['Strafe','Z / X'],['Up / down','Space / Shift'],['Magnet','T'],['Winch','Q / F'],['Horn','H'],['Greetings','V'],['Photo mode','P'],['Camera','C'],['Menu','Esc']]
  :[['Drive and steer','W A S D'],...race?[['Drift, or trick in the air','Space'],['Use item, hold to keep it behind you','E'],['Throw it the other way','Q'],['Look behind','V']]:[[drifts()?'Brake and drift':'Brake','Space']],['Slow, precise throttle','Shift'],...classList.contains('duo')?[]:[['Tilt in the air','Arrow keys'],...wheelie('Down arrow')],['Shift 4H / 4L','G'],['Recover','R'],['Camera','C'],['Garage','E'],['Tow line, to what the ring marks','T'],['Rescue','T'],['Winch in / out','Q / F'],['Horn','H'],['Greetings','V'],['Photo mode','P'],['Retry trial','B'],['Map','M'],['Menu','Esc']]
}
// What each of the game's own designs is best at.
const back=()=>onPad()?'left stick down':document.body.classList.contains('touch')?'slide down on the left side':'hold the Down arrow'
const ways={
 [TALL]:()=>'From a stop, full throttle pops the nose up. Pull back to ride on two wheels ('+back()+') and push forward to drop it. In the air, the same move flips it quickly.',
 [SKITTER]:()=>'Hit the jumps flat out and level it in the air: '+back()+' raises the nose. To slide, hold the drift button a little longer than in other cars.',
 [COMET]:()=>'More than half steering at full throttle swings the tail out by itself. Ease off the throttle and it grips again. The wing presses it down the faster you go.',
 [FORMULA]:()=>'The wings press it down, so it grips harder the faster you go. Ease off well before a tight bend, turn in, and get back on the throttle early.',
 [CRAG]:()=>'All four wheels steer, most at full lock, so it turns on the spot at low speed. For rocks and hills, shift to 4L and keep a steady throttle.',
 [BARON]:()=>'Let the suspension work: keep the throttle on over ruts and rollers. Hold full throttle and full steering and it slides by itself. Ease off and it grips again.'
}
const rampTip=bigDipper?' For the mega ramp, drive up at the counter’s south-west corner, or pick The Big Dipper in this menu.':''
function tip(){
 if(race&&!winged())return 'Hold drift while you steer, wait for the sparks to change color and let go for a boost. Press the throttle just after the 2 for a rocket start. Tap drift as you leave a jump for another boost.'
 if(winged())return 'Hold the throttle and pull back to take off. To turn, roll to one side, then pull back gently. Let go and the plane levels out. With some height, keep holding for rolls and loops. To land, line up with a runway and hold '+(onPad()?'LT.':document.body.classList.contains('touch')?'Slow.':guest?'Enter.':'S.')
 if(selection===2)return 'Hover above a truck, lower the magnet near its roof and switch it on to pick it up. Release the controls to hover.'
 if(selection===BIKE)return 'Steer and the bike leans in. Tap the brake as you steer to slide the rear wheel. Pull back with the throttle on for a wheelie: '+(onPad()?'left stick down.':document.body.classList.contains('touch')?'slide down on the left side.':'hold the Down arrow with W.')+' In the air, tilt it to match the landing. After a fall, the throttle picks it up.'
 if(ways[selection])return ways[selection]()
 if(course===4)return sporty()?'The Backyard Scramble suits the '+(selection===ROADSTER?'Crumpet':selection===RALLY?'Gravel Hare':'Apex')+'. Ease off for the rollers and use the berms.':'Keep your momentum up in the Hog Wallow. For the hill, rocks and planks, shift to 4L. The paddling pool washes off the mud. Through the gap in the east fence lie the vegetable garden, the Harvest Run and two more trials.'
 if(course===3)return 'Pick a start for each handling test, or drive east under the camper van for the Garage Circuit and two offroad trials. South through the gateway lies the Physics Lab, with a lane for every part of the handling. Performance in Settings exports the last 90 seconds of wheel data.'
 if(sporty())return course===1?'Follow the cream arrows. Ease off over the jumps, and tap the brake as you turn in to drift.'+rampTip:'Hold the throttle, steer in and tap the brake to slide. Ease the steering back to straighten out.'
 if(course===2)return 'Launch from the bed down the Mega Drop, hold the throttle through the loop and line up early for the Gap Jump.'
 return course===1?'Take 4L up the Flour Alps or over Pantry Pass. Past them lie the Spud Quarry, the sink, the hob and the Chopping Block. The Kitchen Cup circuit is south, in 4H. On the dinner table to the east waits the Pizza Run, with two more trials north of it.'+rampTip:'Use 4L for rock climbs and 4H for open ground. In 4H, tap the brake as you turn to drift. The rally track is south, through the pass behind Dry Lake.'
}
function startPoints(){
 if(winged())return runways[course].map(r=>button(r.name,act(()=>{if(trials.active)trials.exit();teleport({...threshold(r),strip:true});challenge.renew()})))
 // Line up on a named start in high range.
 const go=(spot,shiftUp=true)=>act(()=>{
   if(shiftUp&&low)shift()
   const start=spot()
   teleport(start);safe.push(start)
 })
 if(course===3)return [...stations.map(([name,x,z,,a=0])=>button(name,go(()=>freeSpot({x,z,a}),false))),...events.filter(e=>e.course===3&&!e.ring&&eligible(e,sim.model.body)).map(e=>button(e.name,go(()=>freeSpot(e.start))))]
 if(course===1&&sporty())return [...cupStarts,...tourStarts,...bigDipper?[[bigDipper.name,bigDipper.start]]:[]].map(([name,spot])=>button(name,go(()=>freeSpot(spot))))
 if(!course&&selection!==2)return [button('Rally start line',go(()=>freeSpot(rallyStart))),button('Copperhead start line',go(()=>freeSpot(copperStart)))]
 if((course===4||course===1)&&selection!==2)return events.filter(e=>e.course===course&&!e.ring&&eligible(e,sim.model.body)).map(e=>button(e.name,go(()=>freeSpot(e.start))))
 if(course!==2||selection===2)return []
 return [button('Mega Drop start',go(()=>dropStart)),
  ...[['Whoop Alley','whoops'],['Double & triple','sprint'],['Vortex climb','climb'],['Big Air','north']].map(([label,key])=>button(label,act(()=>{
   if(low)shift()
   const {x,z,dx,dz}=marks[key]
   // Queue on the approach in the direction of travel.
   const start={x:x-5*dx,z:z-5*dz,a:Math.atan2(-dx,-dz)}
   if([...others.values()].some(o=>hypot(o.X-start.x,o.Z-start.z)<3))rescue.notify('Start occupied · try again shortly')
   else{teleport(start);safe.push(start)}
  })))]
}
// The code to read out, or null before the room answers.
const shortCode=()=>lobbyCode
async function copyRoomLink(e){
 const b=e.currentTarget
 try{await navigator.clipboard.writeText(location.href);b.lastChild.textContent='Link copied'}
 catch{
   // Browsers only allow the clipboard on https. Copy the older way.
   const field=document.createElement('textarea')
   field.value=location.href;b.after(field);field.select()
   const copied=document.execCommand('copy')
   field.remove();b.focus()
   if(copied)b.lastChild.textContent='Link copied'
   // A controller could not close the browser's prompt.
   else if(activePad!==null)b.lastChild.textContent='Share the lobby code'
   else{panel.close();prompt('Room URL',location.href)}
 }
}
// The big button of the pause menu, on the Menu button of a controller as well.
function resumeButton(){
 const b=button('Resume',()=>panel.close(),{icon:'play',lead:true,detail:'Back to the wheel'})
 b.className='go'
 return assign(b,'menu','Resume')
}
// During a race the menu keeps to what helps in one.
function racePane(pane){
 section(pane,'',[resumeButton()],'lead')
 section(pane,shortCode()?'Room code '+shortCode():'',[
  assign(button('Recover',act(()=>recover()),{icon:'recover'}),'x'),
  assign(button('Camera',act(nextView),{icon:'camera'}),'y'),
  assign(button('Map',toggleMap,{icon:'map'}),'view'),
  ...guest?[]:[button('Leave race',leaveRoom,{icon:'home'})]
 ])
}
async function newPrivateRoom(){
 let code
 try{code=(await (await fetch('/room-code.json',{cache:'no-store'})).json()).code}catch{}
 location.search='?room='+(code||roomCode())
}
const leaveRoom=()=>{socket?.close(4001);location.href=location.pathname}
// Every offroad trial at a glance: the medals this vehicle has, map by map.
function medalCase(){
 const box=document.createElement('div'),title=document.createElement('strong'),maps=document.createElement('div')
 let golds=0,count=0
 for(const place of [0,1,2,3,4]){
   const here=events.filter(e=>e.offroad&&e.course===place)
   if(!here.length)continue
   const group=document.createElement('span'),name=document.createElement('small')
   name.textContent=['Red Rock','Kitchen','Playroom','Proving','Backyard'][place];group.append(name)
   for(const event of here){
     const best=trials.best(event.id,sim.model.id),medal=best?medalOf(event,best):'',disc=document.createElement('i')
     count++;if(medal==='Gold'||medal==='Platinum')golds++
     disc.dataset.medal=medal.toLowerCase();disc.title=event.name+' · '+(medal||'no medal yet')
     disc.setAttribute('role','img');disc.setAttribute('aria-label',disc.title);group.append(disc)
   }
   maps.append(group)
 }
 box.id='medalCase';title.textContent='Medals in this vehicle · '+golds+' of '+count+' Gold'
 box.append(title,maps)
 return box
}
function drivePane(pane){
 if(racing.on)return racePane(pane)
 const lead=[],[now,things]=columns(pane)
 const open=events.filter(e=>e.course===course&&eligible(e,sim.model.body))
 const entry=event=>{
   const best=trials.best(event.id,sim.model.id),[top]=times.board(event.id)
   return (event.grade?event.grade+', ':'')+(best?(event.offroad?medalOf(event,best)+', ':'')+'best '+clock(best.time):trials.outdated(event.id,sim.model.id)?'new layout, no run yet':event.offroad||event.ring||event.once?'no run yet':'set a first lap')+(top?', record '+clock(top.time)+' by '+top.name:'')
 }
 if(!trials.active)for(const event of open.filter(e=>!e.offroad))lead.push(button(event.name,act(()=>enter(event)),{icon:'flag',lead:true,id:lead.length?undefined:'trialStart',detail:(event.ring?'Ring trial, ':'Time trial, ')+entry(event)}))

 // On the left what a driver opens the menu for in a hurry, on the right things to do.
 section(now,'',[resumeButton()],'lead')
 if(trials.active)section(now,'Current run',[
  assign(button('Start again',act(()=>startTrial()),{icon:'retry',lead:true,detail:trials.event.name}),'y'),
  button(trials.event.offroad?'Exit trial':trials.event.ring?'Exit ring trial':'Exit time trial',act(endTrial),{icon:'flag',lead:true,id:'trialStart',detail:'Go back to free roam'})
 ],'lead')
 const rescues=winged()||selection===HELI?[]:[button('Rescue',()=>rescue.attached?act(rescueMenu)():show('rescue'),{icon:'rescue'})]
 if(rescues.length&&!trials.active)assign(rescues[0],'y')
 section(now,'',[
  assign(button('Recover',act(()=>recover()),{icon:'recover'}),'x'),
  ...rescues,
  assign(button('Map',toggleMap,{icon:'map'}),'view'),
  button(winged()?'Main runway':'Back to camp',act(()=>recover(true)),{icon:'camp'}),
  button('Camera',act(nextView),{icon:'camera'}),
  ...photoMay()?[button('Photo mode',act(openPhoto),{icon:'photo',id:'photoMode'})]:[]
 ],'grid quick')
 const info=document.createElement('p')
 info.id='info';info.textContent=tip()
 now.append(info)
 if(!trials.active){games.menu(section,button,act,things);games.dares(section,button,act,things)}
 if(!trials.active&&!games.on&&course<5)goalList(section(things,'Specials',[button('Another card',act(()=>{specials.another();show('drive')}),{icon:'recover',lead:true,detail:'All three done count as a find'})],'lead'))
 if(course===1&&!trials.active&&!games.on)section(things,'Kitchen jobs',jobsHere().map(({id:job,name,what,start})=>button(name,act(()=>{if(winged()||selection===HELI)choose(landRig);const spot=freeSpot(start);teleport(spot);safe.push(spot)}),{icon:'box',lead:true,detail:(games.done(job)?'Done. ':'')+what})),'lead').id='jobs'
 if(lead.length)section(things,'Race the clock',lead,'lead')
 const climbs=trials.active?[]:open.filter(e=>e.offroad)
 if(climbs.length)section(things,'Offroad trials',climbs.map(event=>button(event.name,act(()=>enter(event)),{icon:'peak',lead:true,detail:entry(event)})),'lead').id='climbs'
 if(climbs.length)things.append(medalCase())
 if(selection===HELI)rescue.menu(things,sim,states,course)
 const starts=startPoints()
 if(starts.length)section(things,'Go to a start point',starts)
 // One start for every test of the Physics Lab.
 if(course===3&&!winged()&&!trials.active)section(things,'Physics Lab',labTests.filter(s=>s.id!=='runway').map(({name,start:{x,z,yaw}})=>button(name,act(()=>{const start=freeSpot({x,z,a:yaw});teleport(start);safe.push(start)})))).id='physicsLab'
}
// The card of three goals, and a new one for whoever does not like it.
function goalList(under){
 under.id='specials'
 const list=document.createElement('ul');list.className='goals'
 for(const {title,how,value,done} of specials.lines){
   const row=document.createElement('li'),name=document.createElement('strong'),line=document.createElement('span'),now=document.createElement('b')
   name.textContent=title;line.textContent=how;now.textContent=value;if(done)row.className='done'
   row.append(name,line,now);list.append(row)
 }
 under.before(list)
}
function vehiclePane(pane){
 const [mine,all]=columns(pane),[name,,about]=fleetNotes[selection],own=document.createElement('div'),words=document.createElement('div'),title=document.createElement('strong'),line=document.createElement('p'),tools=document.createElement('div')
 own.id='ride';tools.className='grid'
 title.textContent=name;line.textContent=about
 words.append(title,line,tools)
 const portrait=boot.card(fleet[selection].id)
 if(portrait)own.append(picture(portrait))
 own.append(words);mine.append(own)
 if(!car.fly)tools.append(assign(button('Open garage',openGarage,{icon:'garage',id:'openGarage'}),'x'))
 if(!car.fly&&!sim.model.bike)tools.append(...[0,1].map(i=>choice(['Front diff','Rear diff'][i],'',by=>{
   sim.diffs[i]=(sim.diffs[i]+by+diffNames.length)%diffNames.length
   try{localStorage.setItem(storage+'diffs:'+sim.model.id,JSON.stringify(sim.diffs))}catch{}
   updateDiffs()
 },{id:'diff'+i,turns:true})))
 if(car.whip){const top=choice('Topper',looks.name,by=>setChoice(top,looks.turn(by)),{id:'topper',turns:true});tools.append(top)}
 const count=document.createElement('p');count.id='finds';count.textContent=looks.line;tools.append(count)
 updateDiffs()
 const card=index=>{
   const [title,label,note]=fleetNotes[index]
   const b=button(title,act(()=>choose(index)),{lead:true,detail:note,pressed:index===selection})
   b.setAttribute('aria-label',label)
   const src=boot.card(fleet[index].id)
   if(src)b.prepend(picture(src))
   return b
 }
 const more=[account.perkRow('vehicle'),account.shopRow('vehicle')].filter(Boolean)
 if(more.length)section(mine,'',more,'lead')
 const chooser=section(all,'Change vehicle',fleetGroups.map(([heading,list])=>[heading,list.filter(i=>i===selection||!account.barred('vehicle',i))]).filter(([,list])=>list.length).flatMap(([heading,list])=>{
   const h=document.createElement('h4')
   h.textContent=heading
   return [h,...list.map(card)]
 }),'')
 chooser.id='vehicles'
}
function picture(src){
 const shot=document.createElement('span'),image=new Image()
 shot.className='shot';image.alt='';image.src=src
 shot.append(image)
 return shot
}
// Somebody was blocked or unblocked while the page is open. The controller stays on it.
function redrawOnline(asked){
 const pane=menu.panes.online
 if(!panel.open||home.active||!pane.firstChild)return
 const here=asked||pane.contains(document.activeElement),top=$('mbody').scrollTop
 pane.replaceChildren();onlinePane(pane);$('mbody').scrollTop=top
 if(here)(pane.querySelector('#drivers button')??pane.querySelector('button'))?.focus({preventScroll:true})
}
function onlinePane(pane){
 const [here,rest]=columns(pane),room=[assign(button('Copy room link',copyRoomLink,{icon:'link'}),'x')]
 if(!guest)room.push(button('New private room',newPrivateRoom,{icon:'lock'}))
 if(!seats.full&&!document.body.classList.contains('touch'))room.push(assign(button(seats.active?'Add player '+seats.next:'Split screen',act(()=>seats.join(null)),{icon:'split',detail:seats.active?'Or press X on another controller':'Up to four players'}),'y'))
 if(seats.active)room.push(button(guest?'Leave split screen':'End split screen',act(()=>seats.leave(guest?seatNumber:undefined)),{icon:'split'}))
 if(!guest)room.push(button('Leave to home screen',leaveRoom,{icon:'home'}))
 const rows=section(here,'Room',room)
 // Everybody sees who can come in, the host decides.
 if(open!==null&&!race){
   const who=choice('Who can join',open?'Everyone':'Code only',()=>{
     if(host!==id||socket?.readyState!==1)return
     open=!open;setChoice(who,open?'Everyone':'Code only')
     socket.send(JSON.stringify({revision,listed:open}))
   },{id:'whoJoins',detail:host===id?'Everyone also means Quick play and the lobby list':'The host decides'})
   who.disabled=host!==id
   rows.after(who);who.style.marginTop='.625rem'
 }
 if(shortCode()){
   const code=document.createElement('div'),letters=document.createElement('b')
   letters.textContent=shortCode()
   code.id='lobbyCode';code.append('Lobby code',letters)
   rows.before(code)
 }
 const cards=events.filter(e=>e.course===course).map(event=>{
   const card=document.createElement('div'),title=document.createElement('b'),rows=document.createElement('ol')
   title.textContent=event.name;rows.className='board';rows.dataset.event=event.id
   // Lets a controller scroll through the boards.
   card.tabIndex=0;card.dataset.focus=''
   card.append(title,rows)
   return card
 })
 if(cards.length){
   const boards=section(rest,'Best times on this course',cards,''),none=document.createElement('p')
   boards.id='boards';none.id='noTimes';boards.after(none)
 }
 fillBoards()
 if(times.closed&&!guest)section(rest,'',[button('Join the leaderboard',()=>account.show('signin'),{icon:'flag',lead:true,detail:'Times here are shared by players with a free account'})],'lead')
 // Everyone in the room, also who is still loading. Not the computer drivers of a race.
 const present=Object.keys(names).map(Number)
 const list=section(here,present.length<2?'Drivers in this room':present.length+' drivers in this room',[],'')
 const people=document.createElement('ul')
 people.id='drivers'
 for(const uid of present){
   const row=document.createElement('li'),where=document.createElement('span'),[,X,Z]=states.find(([n])=>n===uid)??[]
   where.textContent=X===undefined?'':region(X,Z)[0]
   const who=document.createElement('b')
   who.textContent=uid===id?driver.name+' (you)':nameOf(uid)
   if(!race)who.style.setProperty('--accent',uid===id?'#ff9a36':tintOf(uid))
   row.append(who,where)
   if(uid!==id&&hushed.has(uid)){where.textContent='Blocked';people.append(row);continue}
   if(uid!==id){
     const tools=document.createElement('div')
     if(!race&&X!==undefined&&!winged()&&!trials.active)tools.append(button('Go there',act(()=>goTo(uid)),{icon:'route'}))
     const mute=button(talk.quiet(uid)?'Unmute':'Mute',()=>{talk.mute(uid);mute.lastChild.textContent=talk.quiet(uid)?'Unmute':'Mute'})
     if(!race)tools.append(mute)
     if(!race&&host===id&&!guest){
       // Twice, so nobody is sent away by accident.
       const away=button('Remove',()=>{
         if(away.dataset.sure){socket?.send(JSON.stringify({revision,remove:uid}));row.remove();return}
         away.dataset.sure='1';away.lastChild.textContent='Really remove?'
       })
       tools.append(away)
     }
     if(!guest)tools.append(button('Block or report',()=>{
       const all=[...tools.childNodes],text=document.createElement('p'),send=why=>()=>{socket?.send(JSON.stringify({block:uid,...why&&{why}}));tools.replaceChildren()}
       text.textContent='You do not hear a blocked player any more and are kept out of each other’s lobbies. A report also goes to the maker of the game. Bad driving means spoiling it for others on purpose.'
       tools.replaceChildren(text,button('Block',send()),button('Report rude name',send('name')),button('Report bad driving',send('driving')),button('Cancel',()=>{tools.replaceChildren(...all);all.at(-1).focus()}))
       tools.querySelector('button').focus()
     }))
     row.append(tools)
   }
   people.append(row)
 }
 list.append(people)
 const away=guest?[]:blockList.list
 if(away.length){
   const names=section(here,away.length===1?'1 blocked player':away.length+' blocked players',[],''),rows=document.createElement('ul')
   rows.id='blocked'
   for(const {print,name} of away){
     const row=document.createElement('li'),who=document.createElement('b');who.textContent=name
     row.append(who,button('Unblock',()=>{blockList.remove(print);socket?.send(JSON.stringify({unblock:print}));redrawOnline(true)}));rows.append(row)
   }
   names.append(rows)
 }
 if(race)return
 const kept=section(here,'Moments with friends, '+together.found.length+' of '+moments.length,[],''),deeds=document.createElement('ul')
 deeds.id='moments'
 for(const {id:what,name,how} of moments){
   const row=document.createElement('li'),title=document.createElement('b'),note=document.createElement('span')
   title.textContent=name;note.textContent=how
   if(together.found.includes(what)){row.className='done';row.insertAdjacentHTML('beforeend','<svg class="ic" role="img" aria-label="Done"><use href="#i-check"/></svg>')}
   row.prepend(title,note);deeds.append(row)
 }
 kept.append(deeds)
}
function fillBoards(){
 const open=[]
 for(const rows of document.querySelectorAll('#boards ol')){
   drawBoard(rows,times.board(events.find(e=>String(e.id)===rows.dataset.event).id),rigNames)
   rows.parentNode.hidden=rows.hidden
   if(rows.hidden)open.push(rows.previousSibling.textContent)
 }
 // One line for the events nobody has finished, not a card each.
 const none=$('noTimes')
 if(none){none.hidden=!open.length;none.textContent=(open.length===document.querySelectorAll('#boards ol').length?'No times yet. Be the first on ':'Still open: ')+open.join(', ')+'.'}
}
function driverLabels(){
 const b=$('nameSwitch')
 if(b)setChoice(b,driver.name)
 $('homeName').lastChild.textContent=driver.name
 homeAccount()
}
driverLabels()
$('homeName').onclick=()=>driver.ask()
$('homeSettings').onclick=()=>show('settings')
function speedUnitLabel(){
 $('speedUnit').textContent=speedUnit()
 const b=$('unitSwitch')
 if(b)setChoice(b,speedUnit())
}
onSpeedUnit(speedUnitLabel)
function settingsPane(pane){
  section(pane,'Driver',[assign(choice('Name',driver.name,()=>driver.ask(),{id:'nameSwitch',detail:'Shown to others and beside your best times'}),'x','Change name'),...[guest?null:account.row(),guest?null:account.previewRow()].filter(Boolean)],'rows')
  const choices=section(pane,'Graphics',['auto',...order].map(name=>{
    const b=button(levels[name]?.name??'Auto',()=>setGraphics(name))
   b.dataset.graphics=name;graphicsLabel(b)
   return b
 }),'levels')
 const note=document.createElement('p')
 note.id='graphicsNote';note.textContent=noteOf(picked)
 note.setAttribute('role','status')
 choices.after(note)
 const display=section(pane,'Display',[],'rows')
 display.append(choice('Speed',speedUnit(),toggleSpeedUnit,{id:'unitSwitch'}))
 const size=choice('Text size',fitMenus(0),by=>setChoice(size,fitMenus(by)),{id:'textSize',detail:'For every menu',turns:true})
 display.append(size)
 if(!guest){
   const full=choice('Fullscreen','',()=>{})
   full.dataset.fullscreen=''
   display.append(full)
 }
 sound.menu(section(pane,'Sound',[],'rows'))
 if(activePad!==null){
   const pads=section(pane,'Controller',[],'rows'),b=choice('Rumble','',by=>{rumble.next(by);label()},{id:'rumble',turns:true})
   const label=()=>setChoice(b,b.disabled?'Unavailable':rumble.name)
   b.disabled=!rumble.available(navigator.getGamepads()[activePad]);label();pads.append(b)
   if(b.disabled){
     const why=document.createElement('p')
     why.className='note';why.textContent='This browser cannot make this controller rumble. Chrome and Edge on Windows can.'
     pads.after(why)
   }
 }
 const about=document.createElement('p')
 about.id='about'
 for(const [href,text] of [['/credits','Credits'],['/terms','Terms'],['/privacy','Privacy']]){
   const a=document.createElement('a')
   a.href=href;a.target='_blank';a.rel='noopener';a.textContent=text;a.dataset.focus='';about.append(a)
 }
 if(home.active){pane.append(about);return}
 const performanceButtons=section(pane,'Performance',[],'rows')
 stats.menu(performanceButtons)
 performanceButtons.append(choice('Performance test',null,act(()=>{keys={};stats.open()}),{id:'perfOpen',detail:'A report, and a 90-second automated drive'}))
 const controls=section(pane,'Controls',[],''),keysList=document.createElement('dl')
 if(race&&document.body.classList.contains('touch')){
   const b=choice('Auto throttle','',()=>{autoGas=!autoGas;try{localStorage.setItem(storage+'autoGas',autoGas?'on':'off')}catch{}setChoice(b,autoGas?'On':'Off')},{id:'autoGas',detail:'Races only. Brake still slows you down'})
   setChoice(b,autoGas?'On':'Off');controls.append(b)
 }
 if(race){
   const b=choice('Edge help','',()=>{kart.edge=!kart.edge;try{localStorage.setItem(storage+'edgeHelp',kart.edge?'on':'off')}catch{}setChoice(b,kart.edge?'On':'Off')},{id:'edgeHelp',detail:'Races only. Bends your line a little before you run off the road'})
   setChoice(b,kart.edge?'On':'Off');controls.append(b)
 }
 keysList.id='keys'
 for(const [action,key] of controlList()){
   const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
   dt.textContent=action;dd.append(onPad()?symbols(key):key)
   row.append(dt,dd);keysList.append(row)
 }
 controls.append(keysList);pane.append(about)
}
function rescuePane(pane){
 const info=document.createElement('p')
 info.id='info'
 info.textContent=onPad()?'Hold D-pad up or down to reel in or pay out. RB detaches.'
  :document.body.classList.contains('touch')?'Pick an orange anchor or offer a tow. Tap Detach when you are free.'
  :guest?'Pick an orange anchor or offer a tow. Buttons on your side reel in, pay out and let go.'
  :'Pick an orange anchor or offer a tow. Hold Q or F to reel in or pay out. T detaches.'
 section(pane,'',[assign(button('Recover',act(()=>recover()),{icon:'recover'}),'x'),assign(button('Back to camp',act(()=>recover(true)),{icon:'camp'}),'y')])
 rescue.menu(pane,sim,states,course)
 pane.append(info)
}
function show(tab){
 const compact=tab==='rescue',solo=home.active,{panes}=menu
 panel.classList.toggle('compact',compact);panel.classList.toggle('solo',solo)
 for(const name of ['drive','vehicle','online','settings','rescue'])panes[name].replaceChildren()
 if(compact)rescuePane(panes.rescue)
 else if(solo)settingsPane(panes.settings)
 else{
   drivePane(panes.drive);vehiclePane(panes.vehicle);onlinePane(panes.online);settingsPane(panes.settings)
   courseMenu()
   $('sky').replaceChildren()
   if(stages[course]?.dusk&&!race){
     const b=choice('Light',evening?'Evening':'Day',()=>{
       if(host!==id)return window.notice('The host of this room chooses the light')
       askLight(!evening);try{localStorage.setItem('rc.light',evening?'day':'evening')}catch{}
       setChoice(b,evening?'Day':'Evening')
     },{id:'light',detail:host===id?'The same for everybody in the room':'The host of this room chooses it'})
     section($('sky'),'Light',[b],'rows')
   }
   if(!course)weather.menu(section($('sky'),'Weather',[],'rows'))
   if(course&&course!==3&&host===id)section($('sky'),'Loose objects',[choice('Put everything back',null,act(()=>rescue.reset()),{id:'resetProps',detail:'Moves the cans, cones and toys back to where they started'})],'rows')
 }
 $('title').textContent=compact?'Rescue':solo?'Settings':courses[course]
 $('subtitle').textContent=compact||solo?'':fleetNotes[selection][0]+' at '+region(x,z)[0]
 menu.select(tab)
 window.syncFullscreen?.()
 if(!panel.open)panel.showModal()
 menu.enter()
}
$('menu').onclick=()=>show('drive');$('online').onclick=()=>show('online')
const m=$('map').getContext('2d'),atlas=$('atlas'),large=$('relief').getContext('2d')
const chart=document.createElement('canvas')
let edges=null
chart.width=chart.height=cells
const paper=chart.getContext('2d'),image=paper.createImageData(cells,cells)
performance.mark('map-start')
chartTerrain()
performance.measure('rc.map','map-start')
boot.done('map','Compiling shaders')
function chartTerrain(){
 edges=null
 // Reuse the host's unmarked terrain bitmap. Driver markers are drawn separately.
 if(guest&&parent.terrainChart?.course===course){
   paper.drawImage(parent.terrainChart.canvas,0,0)
   return
 }
 const chartHeight=course?stages[course].height:rockHeight
 // Beside the counter lies the whole room: floor, worktops, shelves and the ramps, all lighter the higher they are.
 const ramp=course===1&&bigDipper?new Uint8Array(cells*cells):null
const row=new Float64Array(cells+1)
for(let j=0;j<cells;j++){
 const v=j*unit-extent+mapZ
 let east=chartHeight(mapX-extent,v)
 for(let i=0;i<cells;i++){
 const u=i*unit-extent+mapX,h=east,north=j?row[i]:chartHeight(u,v-unit)
 row[i]=h
 east=chartHeight((i+1)*unit-extent+mapX,v)
 const light=max(.34,min(1.35,.84+1.1*(east-north)))
 const contour=floor(h/2)!==floor(east/2)||floor(h/2)!==floor(north/2)
 const shade=(contour?.71:1)*light
 const value=min(1,max(0,course===2||course===4?h/16:course?h/7:(h+2)/19))
 const ink=(i+j*cells)*4
 image.data[ink]=(112+130*value)*shade
 image.data[ink+1]=(72+120*value)*shade
 image.data[ink+2]=(52+98*value)*shade
 if(course===2){
   const rgb=chartColor(u,v)
   if(rgb)for(let c=0;c<3;c++)image.data[ink+c]=(rgb[c]*.8+value*50)*min(1.1,shade)
 }else if(course===4){
   const rgb=yardChart(u,v)??[92,132,64]
   for(let c=0;c<3;c++)image.data[ink+c]=min(255,(rgb[c]+value*46)*min(1.25,shade))
 }else if(course>4){
   const rgb=raceCourses[course].layout.colorAt(u,v)
   if(rgb)for(let c=0;c<3;c++)image.data[ink+c]=min(255,rgb[c]*min(1.25,shade))
 }else if(course===3){
   const rgb=labChart(u,v)
   for(let c=0;c<3;c++)image.data[ink+c]=min(255,(rgb[c]+value*40)*min(1.25,shade))
 }else if(!course){
   if(abs(rallyLine(u,v))<rallyHalf||abs(copperLine(u,v))<copperHalf)image.data.set([244*light,206*light,150*light],ink)
   else if(springGap(u,v)<.3||prismGap(u,v)<.2)image.data.set([64,158,156],ink)
 }else{
   let rgb
   if(byCourse[1].on(u,v))rgb=[214,158,98]
   else if(u>dinnerTable.x0)rgb=offTable(u,v)?null:tableChart(u,v)
   else if(v<worktopEnd)rgb=offroadChart(u,v)
   else if(abs(raceLine(u,v))<4.8)rgb=[216,136,58]
   else if(abs(u)<24&&abs(v-32)<5)rgb=[48,86,107]
   else if(abs(v+37)<3.2&&abs(u)<26)rgb=[182,135,61]
   else if(u< -23&&v< -3&&h>.04)rgb=[183,175,158]
   else if(u>26&&v< -6&&h>.03)rgb=u<42?[95,160,156]:[178,81,68]
   if(rgb)for(let c=0;c<3;c++)image.data[ink+c]=(rgb[c]+value*68)*shade
 }
 if(ramp&&offTable(u,v)&&!(rampTop(u,v)>-Infinity)){
   const y=roomTop(u,v,40,0)
   if(y===-Infinity)continue
   const k=(y<-27.5?.62:y<-3?.8:y<3?1.2:1.34)*light
   image.data.set(y<-27.5?[104*k,92*k,82*k,255]:[158*k,122*k,88*k,255],ink);continue
 }
 if(ramp&&h>ROOM_FLOOR&&rampTop(u,v)>-Infinity){
   // Lighter the higher it is.
   const k=.8+h/220
   ramp[ink/4]=1;image.data.set([246*k,156*k,64*k,255],ink);continue
 }
 image.data[ink+3]=(course>4?!raceCourses[course].layout.colorAt(u,v):course===4?offYard(u,v):course===2?offRoom(u,v):course===1&&offTable(u,v,0)||!course&&offWorld(u,v))?0:255
}
}
// A dark line where the ramp ends.
ramp?.forEach((on,i)=>{if(on&&!(ramp[i-3]&&ramp[i+3]&&ramp[i-3*cells]&&ramp[i+3*cells]))for(let c=0;c<3;c++)image.data[i*4+c]*=.65})
paper.putImageData(image,0,0)
if(!guest)window.terrainChart={course,canvas:chart}
}
function marker(ctx,u,v,color,size){
 ctx.beginPath();ctx.arc(u,v,size,0,7);ctx.fillStyle=color;ctx.fill()
 ctx.lineWidth=size*.25;ctx.strokeStyle='#151210';ctx.stroke()
}
function vehicleArrow(ctx,u,v,angle,size=1){
 ctx.save();ctx.translate(u,v);ctx.rotate(angle);ctx.scale(size,size)
 const arrow=new Path2D('M0 -20L13 14L0 8L-13 14Z')
 ctx.strokeStyle='#322215';ctx.lineWidth=5;ctx.stroke(arrow)
 ctx.fillStyle='#fff';ctx.fill(arrow);ctx.restore()
}
// The part of the chart with ground on it, in its own 720 units.
function chartEdges(){
 const {data}=paper.getImageData(0,0,cells,cells),edge=[cells,cells,0,0]
 for(let v=0;v<cells;v+=4)for(let u=0;u<cells;u+=4)if(data[4*(u+v*cells)+3]){edge[0]=min(edge[0],u);edge[1]=min(edge[1],v);edge[2]=max(edge[2],u+4);edge[3]=max(edge[3],v+4)}
 return edge.map(n=>n*720/cells)
}
function drawMap(){
 // As large as the screen allows, with the key beside it or under it.
 const canvas=large.canvas,{classList}=document.body,rem=parseFloat(getComputedStyle(document.documentElement).fontSize),upright=classList.contains('upright')
 const {width:screen,height:screenHeight}=ownView()
 edges??=chartEdges()
 const [left,top,right,bottom]=edges,wide=right-left,tall=bottom-top
 const room=upright?screenHeight*.92-9.5*rem:classList.contains('touch')&&!classList.contains('controller')?screenHeight*.92-3*rem:screenHeight*.94-5.75*rem
 const fit=min((screen*.94-(upright?2.5:18)*rem)/wide,min(room,(parseFloat(getComputedStyle(atlas).maxHeight)||Infinity)-(upright?9.5:3)*rem)/tall),dense=min(2,devicePixelRatio)
 const width=Math.round(wide*fit*dense),height=Math.round(tall*fit*dense)
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;canvas.style.width=width/dense+'px';canvas.style.height=height/dense+'px'}
 large.setTransform(1,0,0,1,0,0);large.clearRect(0,0,width,height)
 large.setTransform(fit*dense,0,0,fit*dense,-left*fit*dense,-top*fit*dense)
 large.drawImage(chart,0,0,720,720)
 // Names keep the size of the menu text at any map size. Each takes the first
 // free spot round its place, and the small second line goes when it is tight.
 const pixel=1/fit,small=classList.contains('short')?.8:1,title=.98*small*rem*pixel,sub=.8*small*rem*pixel,taken=[]
 large.textAlign='center';large.lineJoin='round';large.strokeStyle='#1b1512';large.lineWidth=4*pixel
 for(const {course:c,gates:[g]} of events)if(c===course){const u=360+(g.x-mapX)/unit,v=360+(g.z-mapZ)/unit,r=5*pixel;taken.push([u-r,v-r,u+r,v+r])}
 // Nor does a name hide under your own arrow.
 {const u=360+(x-mapX)/unit,v=360+(z-mapZ)/unit,r=17*pixel;taken.push([u-r,v-r,u+r,v+r])}
 for(const [name,u,v,feature] of places){
  const px=360+(u-mapX)/unit,py=360+(v-mapZ)/unit
  large.font=title+'px B';const w=large.measureText(name).width
  large.font=sub+'px A';const w2=large.measureText(feature).width
  let best=null
  for(const lines of [2,1]){
   const half=max(w,lines>1?w2:0)/2+2*pixel,h=title+(lines>1?sub*1.15:0)
   for(const [ox,oy] of [[0,0],[0,-1],[0,1],[.6,0],[-.6,0],[.6,-1],[-.6,-1],[.6,1],[-.6,1],[0,-2],[0,2]]){
    const cx=max(left+half,min(right-half,px+ox*half)),y=max(top+2*pixel,min(bottom-h-3*pixel,py-h/2+oy*h*.8)),box=[cx-half,y,cx+half,y+h]
    if(!taken.some(b=>b[0]<box[2]&&b[2]>box[0]&&b[1]<box[3]&&b[3]>box[1])){best={cx,y,lines,box};break}
   }
   if(best)break
  }
  if(!best)continue
  taken.push(best.box)
  for(const [text,font,color,y] of [[name,title+'px B','white',best.y+title*.86],[feature,sub+'px A','#ffce92',best.y+title+sub*.9]].slice(0,best.lines)){
   large.font=font;large.fillStyle=color
   large.strokeText(text,best.cx,y);large.fillText(text,best.cx,y)
  }
 }
 const dot=pixel*1.15
 for(const [uid,o] of others)if(!games.hidden(uid))marker(large,360+(o.X-mapX)/unit,360+(o.Z-mapZ)/unit,race?'#52e2ff':tintOf(o.uid),7*dot)
 large.fillStyle='#ffffffd0'
 for(const r of runways[course]){large.save();large.translate(360+(r.x-mapX)/unit,360+(r.z-mapZ)/unit);large.rotate(-r.a);large.fillRect(-RUNWAY.width/4/unit,-RUNWAY.length/2/unit,RUNWAY.width/2/unit,RUNWAY.length/unit);large.restore()}
 for(const {course:c,gates:[g]} of events)if(c===course)marker(large,360+(g.x-mapX)/unit,360+(g.z-mapZ)/unit,'#ff893e',5*dot)
 for(const nut of treasure.marks){
  const u=360+(nut.x-mapX)/unit,v=360+(nut.z-mapZ)/unit
  large.beginPath()
  if(nut.found){
   for(const [r,way] of [[7,1],[2.8,-1]]){for(let k=0;k<6;k++)large[k?'lineTo':'moveTo'](u+r*dot*sin(k*way*PI/3),v+r*dot*cos(k*way*PI/3));large.closePath()}
   large.lineWidth=2*dot;large.strokeStyle='#2a1c04';large.stroke();large.fillStyle='#ffc933';large.fill()
  }else{large.arc(u,v,7*dot,0,7);large.lineWidth=2.4*dot;large.strokeStyle='#ffc933';large.setLineDash([3.4*dot,2.6*dot]);large.stroke();large.setLineDash([])}
 }
 $('nutCount').textContent=treasure.count+' of '+treasure.total
 $('nutKey').hidden=!treasure.total
 vehicleArrow(large,360+(x-mapX)/unit,360+(z-mapZ)/unit,-a,dot)
}
function toggleMap(){
 if(atlas.open){atlas.close();return}
 panel.close();drawMap();atlas.showModal()
}
$('map').onclick=toggleMap
$('fold').onclick=toggleMap
function hud(){
 $('speed').textContent=speedText(speed)
 $('region').textContent=region(x,z)[0].toUpperCase()
 const up=new V(0,1,0).applyQuaternion(sim.q)
 const lean=Math.round(Math.acos(max(-1,min(1,up.y)))*180/PI)
 if(winged()){
   const high=max(0,altitude(sim))
   $('leanLabel').textContent='ALT'
   $('tilt').textContent=lengthText(high)+(sim.air&&high>flightOf(sim.model).rollHeight?' · stunt height':'')
 }else{$('leanLabel').textContent='TILT';$('tilt').textContent=lean+'°'}
 $('lean').classList.toggle('warn',lean>=22&&!car.fly)
 m.clearRect(0,0,320,320);m.save();m.translate(160,160);m.rotate(a);m.scale(course?4:5,course?4:5);m.translate(-x,-z)
 m.drawImage(chart,mapX-extent,mapZ-extent,extent*2,extent*2)
 marker(m,0,0,'#ff9a36',course?.68:1.32)
 for(const [uid,o] of others)if(!games.hidden(uid))marker(m,o.X,o.Z,race?'#52e2ff':tintOf(o.uid),1.12)
 m.fillStyle='#ffffffd0'
 for(const r of runways[course]){m.save();m.translate(r.x,r.z);m.rotate(-r.a);m.fillRect(-RUNWAY.width/4,-RUNWAY.length/2,RUNWAY.width/2,RUNWAY.length);m.restore()}
 for(const ghost of trials.ghosts)marker(m,ghost.x,ghost.z,'#a9e8ff',1)
 if(!trials.active)for(const {course:c,gates:[g]} of events)if(c===course)marker(m,g.x,g.z,'#ff893e',1)
 if(race)for(const h of things.crossing)marker(m,h.x,h.z,'#ff4d3d',1.7)
 const hoop=race&&racing.next
 if(hoop)marker(m,hoop.x,hoop.z,'#fff6e6',1.4)
 if(trials.next)marker(m,trials.next.x,trials.next.z,'#fff6e6',1.4)
 m.restore();vehicleArrow(m,160,160,0)
 m.font='bold 21px sans-serif';m.fillText('N',152+sin(a)*130,167-cos(a)*130)
 if(atlas.open)drawMap()
}

const lookTarget=new V(),stuntSpot=new V(),crane=createCrane(),chase=createChase(),nudge=createNudge(),filmed=new V()
// Is a point inside the ground, a deck, a thick post or a loose object?
const hidden=(x,y,z)=>(course===2?blocked(x,y,z):terrainHeight(x,z,y,.15)>y-.15)||!!debris?.hides(x,y,z)||
 !!fixed?.near(x,z)?.some(o=>o.r>=.3&&y>o.y0&&y<o.y1&&(x-o.x)**2+(z-o.z)**2<(o.r+.1)**2)
// Is a point inside something fixed? The room's ceiling and what hangs high above it do not count.
const barred=(x,y,z,height)=>course===1&&(y<-3.2||offTable(x,z))?roomBlocks(x,z,y-.05,y+.05):height(x,z,min(terrainHeight.roof(x,z,y,.05)-.1,y+7.9),0)>y+.05||
 !!fixed?.near(x,z)?.some(o=>hypot(o.x-x,o.z-z)<o.r&&y>o.y0&&y<o.y1)
let stuntView=0,rushing=0
let lastHud=-Infinity,last=performance.now()
const hints=$('hints')
// Seconds of driving since the key reminders last changed.
let driven=0
// The tow line changes the row of keys: what winds it and lets go or, nearly standing beside something, how to hook on. For a controller and for the keyboard.
let lined=''
const ropes={next:[[['D-pad down','Take the next one'],['RB','Unhook']],[['T','Take the next one'],['Q','Wind in']]],on:[[['D-pad up','Wind in'],['D-pad down','Let out'],['RB','Unhook']],[['Q','Wind in'],['F','Let out'],['T','Unhook']]],
 led:[[['RB','Unhook']],[['T','Unhook']]],near:[[['D-pad down','Hook on']],[['T','Hook on']]]}
function roped(){
 const now=race||winged()||selection===HELI?'':rescue.attached?rescue.towed?'led':tow.more?'next':'on':tow.aim&&(driven>=12||lined)?'near':''
 if(now===lined)return
 const was=driven;lined=now;remind();driven=was;document.body.classList.toggle('settled',!now&&was>=12)
}
function remind(){
 const list=winged()?activePad!==null?[['LS','Roll and climb'],['LB RB','Rudder'],['RT / LT','Throttle / slow'],['B',race?'Back to hoop':'Runway']]
   :[['W S','Throttle / slow'],['← →','Roll'],['↓ ↑','Climb / dive'],['A D','Rudder'],['R',race?'Back to hoop':'Runway']]
  :activePad!==null?selection===2?[['LS','Fly'],['RS','Turn'],['RT / LT','Up / down'],['X','Magnet'],['Y','Camera']]
   :ropes[lined]?ropes[lined][0]:[['RT / LT','Drive'],['A',drifts()?'Drift':'Brake'],['X',race?'Use item':'Shift'],['Y','Camera'],['B','Recover'],...race?[]:[['D-pad right','Horn']],['☰','Menu']]
  :selection===2?[['W S','Fly'],['A D','Turn'],['Space','Rise'],['Shift','Lower'],['T','Magnet'],['Esc','Menu']]
   :ropes[lined]?ropes[lined][1]:[['W A S D','Drive'],['Space',drifts()?'Drift':'Brake'],...race?[['E','Use item']]:[],['R','Recover'],['C','Camera'],...race?[]:[['H','Horn']],['G','Shift'],['M','Map'],['Esc','Menu']]
 hints.replaceChildren(...list.filter(([,action])=>selection!==BIKE&&!race||action!=='Shift').flatMap(([key,action],i)=>{
   const k=activePad!==null?symbols(key):document.createElement('kbd'),label=document.createElement('span')
   if(activePad===null)k.textContent=key
   label.textContent=action
   if(['G','M'].includes(key))k.className=label.className='extra'
   return [k,label]
 }))
 driven=0
 document.body.classList.remove('settled')
}
// This player's controller, while its window has the focus.
let seatPad=null
let activePad=null,previous=[],steps=createSteps()
racing=createRacing({guest,builder,account,model:index=>builds[index],send:packet=>{if(socket?.readyState===1)socket.send(JSON.stringify({revision,race:packet}))},
 names:fleetNotes.map(([title])=>title),notes:fleetNotes.map(([,,note])=>note),
 card:index=>boot.card(fleet[index].id),thumb:index=>index===3?boot.card('training'):boot.texture(['red-rock','workshop','playroom',,'backyard','grandprix','gardenprix','canyonprix','playprix'][index]+'.jpg').src,
 choose(index,refit){if(index!==selection)choose(index);else if(refit){sim=createTruck(builds[index]);if(!car.fly)fitVehicle(car,sim.model)}},
 place(spot,roll=0){
   if(low)shift()
   teleport(spot);safe=[spot];kart.clear()
   // Rolling again after a recovery.
   if(roll&&!winged()){sim.v.set(-sin(sim.yaw),0,-cos(sim.yaw)).multiplyScalar(roll*sim.model.drive.high);sim.drive=roll*sim.model.drive.high;kart.placed()}
 },kart,linked:()=>socket?.readyState===1&&performance.now()-heard<2000,cheer(place){sound.item?.(place&&place<4?'win':'done',.8,0);if(place<4)things.show.confetti(sim.p,44,6)},
 // The start lights, laps and the flag are felt as well as heard.
 sound:{...sound,tone(pitch,length){sound.tone(pitch,length);rumble.pulse(length>.3?.8:.25,length>.3?.6:.4,min(.45,length+.05))}},open:show,leave:leaveRoom,selection:()=>selection,
 storage,local:()=>seats,
 copyLink:copyRoomLink,code:shortCode,change(phase){
   // A throttle held for the start stays down.
   if(phase!=='count'&&phase!=='race')keys={}
   if(['load','count','race'].includes(phase))account.hush()
   else if(!guest&&['results','final'].includes(phase)&&racing.driver(id)?.racing){
     let done=0
     try{done=(+localStorage.getItem('racesDone')||0)+1;localStorage.setItem('racesDone',done)}catch{}
     if(done>2)setTimeout(()=>{if(racing.staged)account.invite('races')},2500)
   }
   if(phase==='final'){const {spot,title}=racing.prize;teleport(spot);podium.show(scene,spot,title,(x,z)=>terrainHeight(x,z,spot.y??Infinity));sound.item?.('win',.8,0)}
   else if(podium.on){podium.hide();for(const o of others.values())o.shown=false}
   if(!racing.road&&!racing.skies)things.clear();else if(!racing.live)things.warm(gl,cam,scene);if(panel.open)panel.close();if(atlas.open)atlas.close()}})
const podium=createPodium()
// The podium that stands right now, of a cup or of a party.
const standing=()=>podium.on?podium:roamPodium.on?roamPodium:null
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
   for(const d of [panel,atlas])if(d.open)d.close();if(garage.openNow)garage.key('escape')
   startTrial(event);return !!trials.active
 },
 close(){for(const d of [panel,atlas])if(d.open)d.close();if(garage.openNow)garage.key('escape')},
 teleport(spot){keys={};drag=null;teleport(spot);safe.push({x:sim.p.x,z:sim.p.z,a:sim.yaw,y:sim.p.y})},
 height:(x,z,y,head)=>terrainHeight(x,z,y,head),
 // Room for something `pad` wide that stands on the ground at y.
 open:(x,y,z,pad)=>!outside(x,z,1+pad,y)&&!(terrainHeight.roof(x,z,y,1)<y+2)&&!fixed.near(x,z)?.some(o=>hypot(o.x-x,o.z-z)<o.r+pad&&y+1.6>o.y0&&y+.3<o.y1)&&!(pad>1&&rescue.near(x,z,pad,pad)),
 // Whether something solid is there, for the view of who seeks.
 blocked:(x,y,z)=>barred(x,y,z,terrainHeight)||y<terrainHeight(x,z,y,0)+1.3&&!!rescue.near(x,z,.15,.15),
 send:packet=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,roam:packet}))},
 notify:text=>rescue.notify(text),sound:(name,power)=>sound.item?.(name,power,0),rumble:(a,b,c)=>rumble.pulse?.(a,b,c),
 extent:rig=>things.extent(rig),podium:roamPodium,shade(on){rigs.get(selection).root.visible=car.p.visible=on},
 // The pantry is another room behind the Kitchen's: there is no game where it is not.
 stands:()=>({...stands,scale:chores.here,larder:course===1&&MATS.every(({x,y,z})=>!outside(x,z,3,y+.6)&&Math.abs(terrainHeight(x,z,y+1)-y)<.3)}),plate:()=>Math.round(chores.plate),
 // The computer's drivers take land vehicles that forgive a bump, one of each kind, and not the player's.
 rides:()=>['tall-order','skitter-8','furrowby','dust-baron','brackenback','whirligust-88'].map(name=>fleet.findIndex(m=>m.id===name)).filter(i=>i>=0&&i!==selection),
 make(index,height){
   Object.assign(height,{roof:terrainHeight.roof,grip:terrainHeight.grip,flow:terrainHeight.flow})
   const model=tune(fleet[index]),rig=new (driverOf(model))(height,model);rig.gear=fastCourse(course)?fastTune(model):roamTune(model);return rig
 },
 hold(rig,dt){
   if(course===1){const box=outline(rig.model);holdOnRamp(rig,box);holdInRoom(rig,box);if(parts.length)holdParts(rig,box)}
   else if(course===2)guard(rig,dt)
   else if(course===4)wade(rig,dt)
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
 free:()=>!race&&!games.playing&&!games.daring&&!games.setting&&!trials.active&&!winged()&&selection!==HELI&&!joining&&!arrival&&!panel.open&&!atlas.open,
 length:fineText,say:games.say,play:(name,power)=>sound.item?.(name,power,0),done:games.done,finish:()=>chores.complete('hop'),
 send:packet=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,roam:packet}))},
 teleport(spot){keys={};drag=null;teleport(spot);safe.push({x:sim.p.x,z:sim.p.z,a:sim.yaw,y:sim.p.y})}})
const jobsHere=()=>course===1?[...chores.JOBS,...hop.there()?[hop.job]:[]]:[]
const tow=createTow({cam,canvas:gl.domElement,point:new V(),sim:()=>sim,kind:()=>selection,hooks:()=>course===1?chores.hooks():[],loose:()=>rescue.loose,
 friends:()=>[...others].filter(([uid,o])=>o.proxy&&!o.fly&&!trying.includes(uid)&&!games.bot(uid)).map(([uid,o])=>[uid,o.proxy.p]),
 may:()=>!race&&!trials.active&&!run&&!home.active&&!joining&&!arrival&&!winged()&&selection!==HELI&&games.tows&&!games.daring&&!games.podium&&!photo.on,
 attached:()=>rescue.attached,sound:(name,power)=>sound.item?.(name,power,0),say:text=>games.say(text,''),
 wall:(x,y,z)=>barred(x,y,z,course?stages[course].solid:rockHeight),
 send:packet=>{if(socket?.readyState===1&&revision>=0)socket.send(JSON.stringify({revision,...packet}))},
 how:()=>onPad()?'D-pad down':document.body.classList.contains('touch')?'tap':'T'})
let towed=false
const things=createRaceItems({ownIndex:()=>selection,sound,lead:()=>networkLead,kart,card:boot.card,me:()=>id,
 send:packet=>{if(socket?.readyState===1)socket.send(JSON.stringify({revision,race:packet}))},
 height:(x,z,y=Infinity)=>terrainHeight(x,z,y),name:uid=>names[uid]??racing.driver(uid)?.name??'Someone',
 keys:()=>onPad()?{use:'X',hint:'Hold X to keep it behind you. '+(winged()?'Right stick':'Stick')+' up and let go to throw it'}
  :document.body.classList.contains('touch')?{use:'',hint:'Hold to keep it behind you. Swipe up to throw it'}
  :guest?{use:'/',hint:'Hold / to keep it behind you. Press , to send it the other way'}:{use:'E',hint:'Hold E to keep it behind you. Press Q to send it the other way'}})
things.feel(rumble.pulse)
// Phones hold the throttle by themselves in races, unless switched off.
let autoGas=true,padBehind=false,stickAt=0
try{autoGas=localStorage.getItem(storage+'autoGas')!=='off'}catch{}
try{kart.edge=localStorage.getItem(storage+'edgeHelp')!=='off'}catch{}
// What the kart layer has just done: sounds, sparks and a word on the screen.
let popAt=0,crunchAt=0   // bubble wrap and cereal
let hinted=0,bumpAt=0,parade=0,turnTo=0,counting=null,sentLook='0,0,0'
// On the podium a car is parked, whatever it still does on the road: straight front
// wheels that stand still, an upright body and springs under its own weight.
function standStill(rig,body,spin){
 // A copy: the wheels of other cars go on turning in their list, see easeParts.
 rig.halt??=Array.isArray(spin)?spin.slice():spin
 const {droop,spring}=rig.model;pose(rig,body.p,body.q,0,rig.halt,Array(4).fill(droop-9.81/(4*spring)))
 settle(rig,{roll:0,whip:[0,0]})
}
// The best three of a cup stand on the podium, and nobody else is about.
function award(){
 const best=racing.prize?.best??[],mine=best.indexOf(id)
 for(const [uid,o] of others){
   const k=best.indexOf(uid);o.p.visible=o.shown=k>=0
   if(k>=0)podium.place(o,k,things.extent(o).low)
 }
 rigs.get(selection).root.visible=car.p.visible=mine>=0
 if(mine>=0)podium.place(car,mine,things.extent(car).low)
 const p=podium.party();if(p)things.show.confetti(p,20,5)
}
function kartNews(){
 // Smoke starts behind the car, so it never hides it.
 const tail=stuntSpot.set(sim.p.x+1.5*sin(a),sim.p.y,sim.p.z+1.5*cos(a))
 for(const [what,n] of kart.news()){
   if(what==='boost'){
     sound.item?.(n==='draft'?'draft':'boost',n==='start'?.5:.8,0);rumble.pulse(.5,.7,.25)
     things.show.puffs(tail,n==='pad'?3:6,{size:.4,force:1.3,alpha:.35})
     if(n==='rocket')racing.shout('Rocket start!')
     else if(n==='draft')racing.shout('Slipstream!',.8)
     else if(n==='back'){hinted=2;racing.shout('Comeback!',.8)}
   }else if(what==='spark'){sound.item?.('spark'+n,.6,0);rumble.pulse(.1*n,.25+.1*n,.1)}
   else if(what==='slide'){things.show.puffs(tail,4,{size:.55,force:1.6,alpha:.4});rumble.pulse(.25,.35,.12)}
   else if(what==='leap'){sound.item?.('trick',.55,0);things.show.puffs(tail,4,{size:.55,force:2});rumble.pulse(.2,.4,.1)}
   else if(what==='trick'){sound.item?.('trick',.7,0);rumble.pulse(.1,.5,.1)}
   // Says how, the first two times.
   else if(what==='missed'){if(hinted++<2)racing.shout(`Tap ${racing.button()} as you recover for a boost`,2.2)}
   else if(what==='stall'){sound.item?.('stall',.9,0);things.show.puffs(tail,8,{tint:0x55555a,size:.8});racing.shout('Too early!',.9)}
   else if(what==='land'&&n>.3)things.show.puffs(tail,5,{size:.6,force:2.4})
   else if(what==='flip'){sound.item?.('flip',.7,0);things.show.puffs(tail,3)}
 }
}
function sendLook(on){
 const look=on?kart.look:[0,0,0],text=look.join()
 if(text===sentLook||socket?.readyState!==1)return
 sentLook=text;socket.send(JSON.stringify({revision,race:{look}}))
}
function flightUI(){
 const air=selection===HELI,wing=winged()
 document.body.classList.toggle('winged',wing)
 $('collective').hidden=!air
 $('gear').hidden=selection===BIKE
 $('drift').hidden=!drifts()
 document.body.classList.toggle('flying',air)
 document.body.classList.toggle('drifting',!$('drift').hidden)
 $('garageLabel').textContent=air||wing?'Controls':'Garage'
 $('garageBtn').setAttribute('aria-label',air||wing?'Flight controls':'Garage')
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
const seats=localPlayers(resize,{space:()=>Object.keys(names).length<(race?8:16),canJoin:()=>roomOpen()&&!photo.on&&!garage.openNow&&!panel.open&&!atlas.open&&!$('performancePanel').open&&!driver.open&&!account.open,open:roomOpen,
 key,release:()=>{keys={}},flying:()=>selection===2||challenge.visible||trials.offer||race&&!racing.staged,racing:()=>race})
// The build screen of races and the garage.
function buildPad(pad,hit,dx,dy,dt){
 if(dx||dy)builder.key(dx?dx>0?'arrowright':'arrowleft':dy>0?'arrowdown':'arrowup')
 else if(hit(0))builder.key('enter')
 else if(hit(1))builder.key('escape')
 else if(hit(3))builder.key('y')
 builder.look(axis(pad.axes[2]||0,.17),axis(pad.axes[3]||0,.17),dt)
}
// The screen in front, and what the bar at its foot says about it.
function front(){
 return typing.on?[typing.root,{back:'Cancel',extra:[[['lb','rb'],'Move cursor']]}]:legal.on?[legal.root,{only:[[['up','down'],'Scroll'],[['lt','rt'],'Page'],['b','Close']],keys:[[['↑','↓'],'Scroll'],['Esc','Close']]}]:driver.open?[$('driver'),{back:$('driverCancel').hidden?'':'Cancel'}]:account.open?[$('account'),{}]
  :$('performancePanel').open?[$('performancePanel'),{back:$('perfClose').hidden?'':'Back'}]:atlas.open?[atlas,{back:'Close map'}]
  :panel.open?[panel,{back:panel.matches('.solo,.compact')?'Back':'Close menu',tabs:panel.matches('.solo,.compact')?'':'Switch tab',jumps:menu.jumps}]
  :home.active?[home.deep?$('hpanel'):$('home'),{back:home.deep?'Back':''}]:photo.on?photo.clean?null:[$('photo'),photo.legend()]:builder.on?[$('builder'),builderLegend()]:racing.staged?[$('raceStage'),{back:'Leave',tabs:racing.panels?'Next panel':''}]:null
}
// The reels have their own way of moving.
function builderLegend(){
 const [back,mix,go]=['back','mix','confirm'].map(key=>$('builder').querySelector('[data-key='+key+']').textContent)
 return {only:[[['left','right'],'Part'],[['up','down'],'Change'],['a',go],['b',back],['y',mix],['rs','Look around']],keys:[[['←','→'],'Part'],[['↑','↓'],'Change'],['Enter',go],['Esc',back]]}
}
function showLegend(){
 const now=arrival?null:front()
 mark(!!now&&!builder.on&&!photo.on)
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
 const screen=typing.on?'typing':legal.on?'legal':driver.open?'driver':account.open?'account':$('performancePanel').open?'performance':home.active&&!panel.open?'home':garage.openNow?'garage':atlas.open?'map':panel.open?'menu':photo.on?'photo':builder.on?'build':racing.staged?'race':''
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
 else if(garage.openNow)buildPad(pad,hit,dx,dy,dt)
 else if(atlas.open){
   if(hit(1)||hit(8)||hit(9)||hit(0))atlas.close()
 }else if(panel.open){
   if(turning(hit,dx,dy)){/* The open row took it. */}
   else if(hit(1)||hit(9))panel.close()
   else if(hit(4)||hit(5))menu.step(hit(5)?1:-1)
   else if(hit(6)||hit(7))menu.jump(hit(7)?1:-1)
   else if(pressShortcut(menu.pane(),hit)){/* The button with that symbol. */}
   else if(move)menu.walk(dx,dy)
   else if(hit(0)){const el=menu.pick;if(el)pressOn(el)}
 }else if(photo.on)photo.pad(pad,hit,dt)
 else if(builder.on)buildPad(pad,hit,dx,dy,dt)
 else if(racing.staged){
   racing.pad(hit,dx,dy)
 }else if(hit(8))toggleMap()
 else if(hit(9))show('drive')
 // On a cable, D-pad up reels in and RB lets go instead of opening the garage.
 else if(hit(5)&&rescue.attached&&selection!==HELI)rescue.release()
 else if(hit(5)&&!winged()&&!race)openGarage()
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
   if(hit(12)&&!race&&!rescue.attached&&selection!==HELI)rescueMenu()
   if(race){
     // The stick says which way it goes when the button comes up.
     // A pilot's left stick flies the plane.
     const stick=pad.axes[winged()?3:1]||0,way=stick<-.6?1:stick>.6?-1:0
     if(hit(2))things.press()
     else if(previous[2]&&!down[2])things.release(way)
   }else if(hit(2)&&!challenge.accept()&&!startNext())shift()
   if(hit(3))nextView()
   // The left stick pressed in, for a moment, so a hard turn does not do it by accident.
   stickAt=down[10]?stickAt||performance.now():0
   padBehind=race&&stickAt>0&&performance.now()-stickAt>110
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
   if(selection===2)result={lift:throttle,gas:axis(-pad.axes[1]),strafe:axis(pad.axes[0]),steering:-look,nod,reel:Number(!!down[13])-Number(!!down[12])}
   // The bumpers are the rudder, so they never open the garage in the air.
   else if(winged())result={gas:throttle,steering:axis(-pad.axes[0]),pitch:axis(pad.axes[1]||0),rudder:Number(!!down[4])-Number(!!down[5]),look:look||nod}
   else result={reel:Number(!!down[13])-Number(!!down[12]),gas:throttle*(down[4]?.35:1),steering:axis(-pad.axes[0]),pitch:axis(pad.axes[1]||0),brake:down[0],look:look||nod}
 }
 showLegend()
 previous=down
 return result
}
// Trail camera: rack focus on the truck, softer in close views.
const trailTarget=pipeline.target
function trailCamera(distance,close){
 if(!quality.post){gl.render(scene,cam);return}
 const storm=course?0:weather.storm
 pipeline.render(scene,{distance,blur:photo.on?photo.blur:winged()?.7:close?8:course?2.4:2.2,sun:course?null:weather.direction,rays:.9*(1-storm),tint:sunTint})
}
trailCamera.compile=()=>pipeline.compile(scene)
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
 keepCameraInside(dt)
 if(course!==2)cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+.6)
 else cam.position.y=max(.5,cam.position.y)
 lookTarget.set(x-3.2*sin(t),sim.p.y+.5+flightClimb*2.2,z-3.2*cos(t))
}
function keepCameraInside(dt){
 const road=raceCourses[course]?.layout
 if(road)nudge.place(cam.position,sim.p,road.near(x,z)?.off??0,road.aside,dt)
 if(course!==2)return
 const d=roomDepth/2-1.4,c=cam.position
 c.x=max(1.4-roomWidth/2,min(hall.x1-1.4,c.x))
 c.z=max(-d,min(d,c.z))
 // Between the two rooms it stays in the doorway, or on the side the vehicle is on.
 const x0=doorway.x0-1.4,x1=doorway.x1+1.4,z0=doorway.z0+1.4,z1=doorway.z1-1.4
 if(c.x>x0&&c.x<x1){
   const z=max(z0,min(z1,c.z)),side=x<x0?x0:x>x1?x1:null
   if(side===null||abs(z-c.z)<abs(side-c.x))c.z=z
   else c.x=side
   if(c.z===z)c.y=min(c.y,doorway.high-.8)
 }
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
let revving=0
// The gas pedal itself, for the sound of the motor before the start.
let pedal=0
function sit(rig,body,steer,spin,lengths,blend,dt,rev=0){
 if(standing())return standStill(rig,body,spin)
 rig.halt=null
 if(run)return pose(rig,body.p,body.q,steer,spin,lengths,blend)
 // The garage may have changed its wheels and springs.
 if(rig.sway?.model!==rig.model)rig.sway=createSway(rig.model)
 const s=rig.sway.step(body,lengths.slice(0,4),dt,rev,!race)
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
const lightSky=()=>weather.reflect(probe=>bake(gl,probe,600))
function frame(now){
 // Garage frames return before driving. Keep scheduling input and renders
 // even when the preview is clean or the garage closes between frames.
 requestAnimationFrame(frame)
 const started=performance.now()
 let dt=min(.1,(now-last)/1000);last=now
 let gas=+(keys.w||keys.arrowup||false)-(keys.s||keys.arrowdown||false)
 let steering=+(keys.a||keys.arrowleft||false)-(keys.d||keys.arrowright||false)
 // On the bike the arrows also shift the rider's weight, so W with the Down
 // arrow is a wheelie and not two pedals at once.
 if((selection===BIKE||selection===TALL)&&(keys.w||keys.s))gas=+!!keys.w-+!!keys.s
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
 if(garage.openNow){
   sound.update(sim,{dt},true)
   rumble.clear();rumble.update(dt,seatPad)
   stats.pause();garage.render(dt);return
 }
 if(arrival)sampleStart=0;else adaptResolution(now)
 if(!car.fly&&keys.shift)gas*=.35
 gas=gas||input.gas||0
 steering=steering||touchWheel.value||input.steering||0
 // Pull back (LS down / Down arrow / wheel down) raises the nose in air.
 let rudder=0,airPitch=panel.open||atlas.open||home.active?0:
   Number(!!keys.arrowdown)-Number(!!keys.arrowup)||touchWheel.pitch||input.pitch||0
 // Left and right on the same stick tilt the car sideways in air.
 if(winged()&&!home.active){
   // Same keys as other flying games: A and D are the rudder, the arrows or the
   // number pad are the stick. Two players sharing a keyboard only have one
   // pair of keys each for this, so there it rolls the plane.
   const paused=panel.open||atlas.open,up=!!(keys.arrowup||keys['8']),shared=guest||document.body.classList.contains('duo')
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
 let airRoll=run||panel.open||atlas.open||home.active?0:steering
 let brake=keys[' ']||input.brake
 if(panel.open||atlas.open||$('performancePanel').open)gas=0
 if(race&&racing.on){
   if(racing.road)kart.set(course)
   // The rocket start listens to the pedal, not to the automatic throttle.
   const push=gas,auto=autoGas&&!winged()&&activePad===null&&document.body.classList.contains('touch')&&!panel.open&&!atlas.open
   if(auto&&!gas&&!keys.s)gas=1
   revving=max(0,gas);pedal=max(0,push)
   ;({gas,steering,brake,airPitch,airRoll,rudder}=racing.controls(sim,{gas,steering,brake,airPitch,airRoll,rudder},push))
   if(racing.live&&!winged()){
     if(racing.driving)({gas,steering,brake,airPitch,airRoll}=kart.controls(sim,{gas,steering,brake,airPitch,airRoll},things.effects.lost))
     ;({gas,steering,brake,airPitch,airRoll}=things.effects.controls({gas,steering,brake,airPitch,airRoll}))
   }else if(racing.live&&!racing.over)gas=things.effects.flight({gas}).gas
 }
 const karting=race&&racing.driving&&!winged()
 const touring=home.active,showing=touring||racing.touring
 if(touring){
   const auto=tour(dt,now)
   airPitch=auto.airPitch||auto.pitch||0;gas=auto.gas;steering=auto.steering;brake=!!auto.brake
   view=2
 }

 // Whoever counts in Hide and Seek waits, and so does everybody on the podium.
 if(games.held){gas=steering=0;brake=true;airPitch=airRoll=0}
 const reel=panel.open||atlas.open?0:input.reel||Number(!!keys.f)-Number(!!keys.q)
 rescue.update(scene,sim,dt,reel)
 seclude()
 groundPeers.length=0
 if(!joining)for(const peer of others.values())if(!peer.fly&&!passes(peer))groundPeers.push(peer)
 const rivals=race&&winged()?[...others.values()].filter(o=>o.proxy&&!passes(o)).map(o=>o.proxy):[]
 slips.length=0
 if(karting)for(const peer of others.values())if(peer.proxy&&!peer.fly)slips.push(peer.proxy)
 const stepStart=performance.now()
 let impact=0
 struck=0
 accumulator+=dt
 while(accumulator+1e-10>=STEP){
   accumulator-=STEP
   glide.note(sim)
   for(const o of others.values())glide.note(o.proxy,o)

   if(run){
     if(run==='ridge'&&sim.p.z<=-57){
       const carry=accumulator
       teleport(autoDriver.start);accumulator=carry;segment++
     }
     const command=autoDriver.controls(sim,ticks)
     gas=command.gas;steering=command.steering;brake=!!command.brake
     airPitch=command.airPitch||0;input.lift=command.lift||0
     stats.inputs.push([gas,steering,+brake,airPitch,input.lift])
     ticks++
   }
   const vx=sim.v.x,vz=sim.v.z
   const lead=race&&others.get(racing.watching)?.proxy
   if(race){things.effects.before(sim);if(karting)kart.before(sim)}
   if(race&&racing.watching!==null){
     // Ride along with the leader.
     if(lead){sim.p.copy(lead.p);sim.q.copy(lead.q);sim.yaw=lead.yaw;sim.v.copy(lead.v)}
   }else if(winged()){
     if(!race&&!trials.active)sim.rush=0
     soar(sim,STEP,{gas,steering,pitch:airPitch,rudder},zones[course])
     if(sim.trick||sim.touch||sim.crashed)flightNews()
     if(sim.crashed&&!home.active){recover();break}
   }else if(selection===HELI){
     const paused=panel.open||atlas.open
     const lift=Number(!!keys[' '])-Number(!!keys.shift)||input.lift||0
     const strafe=Number(!!keys.x)-Number(!!keys.z)||input.strafe||0
     fly(sim,STEP,gas,paused?0:steering,paused?0:lift,paused?0:strafe,rescue.loaded)
     sim.steer=terrainHeight(sim.p.x,sim.p.z)
   }else if(karting&&things.effects.flying){
     // Strapped to a rocket that follows the road.
     if(stunts.riding)stunts.reset()
     things.effects.fly(sim,STEP,tracks[course],terrainHeight)
   }else if(course===2&&stunts.step(sim,panel.open||atlas.open?0:gas,STEP)){
     // The loop rail carries the car this step.
   }else{
   supportOnRigs(sim,groundPeers)
   rescue.pull(sim,STEP)
   sim.freewheel=rescue.towed&&!gas&&!brake
   if(!race)sim.power=games.power

   // Offroad trials are tuned to the trail gears, free roam has twice the speed,
   // the Kitchen and the Proving Ground still more.
   sim.model=trials.rough?sim.gears.trail:fastCourse(course)?sim.gears.fast:sim.gears.roam
   sim.step(gas,steering,brake||panel.open||atlas.open,low,undefined,airPitch,airRoll)
   if(!Number.isFinite(sim.p.lengthSq()+sim.v.lengthSq()+sim.q.lengthSq()+sim.omega.lengthSq())){
     recover();break
   }
   if(course===3){
     const display=recorder.step(sim)
     if(display)$('labHud').textContent=display
   }
   if(course===1){bumpProps(sim,rescue.live);struck=max(struck,holdOnRamp(sim,outline(sim.model)),holdInRoom(sim,outline(sim.model)));if(parts.length)struck=max(struck,holdParts(sim,outline(sim.model)))}
   else if(course===2)guard(sim,STEP)
   else if(course===4)wade(sim,STEP)
   else if(course>4){const bump=raceCourses[course].layout.rails(sim,STEP);if(bump>1.5)struck=max(struck,bump)}
   }
   if(!course&&!car.fly&&!trials.active&&!run&&geyserLift(sim,Date.now()/1000%3600,STEP)>.5)struck=max(struck,.6)
   if(race&&!lead){
     if(winged())things.effects.soar(sim,STEP,things.aim)
     else things.effects.after(sim,STEP,stunts.riding,things.aim)
     if(karting&&!things.effects.flying)kart.after(sim,STEP,{riding:stunts.riding,lost:things.effects.lost,others:slips,c:{gas,steering,airPitch,airRoll},height:terrainHeight})
   }
   if(!stunts.riding&&!lead&&!(karting&&things.effects.flying)){
     const hit=max(fixed.bump(sim,stages[course]?.train),fixed.bump(sim,byCourse[course]?.balls),borders[course]&&(course===3||!car.fly)?border(sim,course,!!car.fly):insideWalls(sim,course),course===3||course===1&&!rescue.live?0:rescue.shove(sim,STEP))
     struck=max(struck,hit)
     // A plane breaks on a post at speed and stops against it while taxiing.
     if(hit&&winged()&&!sim.wreck){if(hit>4)crash(sim);else if(!sim.air&&hit>.2)sim.pace=0}
   }
   level=sim.p.y
   for(const [uid,o] of others){
     const b=o.proxy
     advancePeer(b,STEP)
     const bump=!joining&&!o.fly&&!car.fly&&!lead&&!passes(o)&&collideRigs(sim,b,id<uid?1:-1,race)
     if(bump){
       touched(b,networkLead)
       if(karting&&bump===true&&now>bumpAt){bumpAt=now+450;things.show.sparks(sim.p.clone().lerp(b.p,.5),5,{force:2.6});sound.item?.('hit',.35,0,1.35);rumble.pulse(.4,.4,.1)}
     }
   }
   // Fixed 90 Hz, so a hit costs the same speed at any frame rate.
   if(++propTick%2===0)moveProps(STEP*2)
   impact=max(impact,hypot(vx-sim.v.x,vz-sim.v.z)-.16)
   for(const w of sim.wheels)impact=max(impact,(w.load-9)*.10)
   x=sim.p.x;z=sim.p.z;a=sim.yaw;speed=sim.v.length()
   if(race)racing.step(sim,performance.now()-accumulator*1000,STEP,rivals)
   // Seesaws and wobble boards answer to everyone on them.
   if(byCourse[course]?.movers.length){riders.length=0;if(!car.fly)riders.push(sim);if(!trials.active)for(const o of others.values())if(o.proxy&&!o.fly)riders.push(o.proxy);byCourse[course].move(riders,STEP);for(const o of byCourse[course].struck)strikeBoard(o)}
   if(course===1&&parts.length){riders.length=0;riders.push(sim);for(const o of others.values())if(o.proxy)riders.push(o.proxy);moveParts(STEP,riders,Date.now()/1000%3600)}
   const back=trials.step(sim,rescue.attached)
   if(back){teleport(back,true);break}
   if(run&&ticks>=90*180)break
   if(!lead&&!winged()&&(course>4?raceCourses[course].layout.outside(x,z):course===4?offYard(x,z):course===2?offRoom(x,z):course===1?offKitchen(x,z,sim.p.y,.55):course?offLab(x,z):offWorld(x,z,3))){backOff();recover();break}
 }
 const physicsMs=performance.now()-stepStart
 truth=stepStart-accumulator*1000
 sound.update(sim,{low,course,dt,cam,spots:race&&things.crossing.length?[...stages[course]?.spots??[],...things.crossing]:course?stages[course]?.spots:wildSounds,impact,hit:struck,loaded:rescue.loaded,attached:rescue.attached,rev:race&&racing.holds&&racing.until>0?pedal:0},panel.open||atlas.open||touring||!!arrival||still)
 const parked=!!arrival||photo.on||panel.open||atlas.open||touring||driver.open||account.open||$('performancePanel').open||race&&(racing.staged||racing.watching!==null)
 if(!home.active&&(race&&!racing.staged||!parked&&(abs(gas)>.05||sim.v.length()>1)))window.driving()
 rumble.update(dt,seatPad,parked?null:sim,{low,course,impact,hit:struck,brake,reel,loaded:rescue.loaded,attached:rescue.attached,fx:race?things.effects.left:undefined})
 if(race){
   if(racing.watch(sim,dt,things.effects.flying))recover()
   if(!winged()){
     kartNews();sendLook(karting)
     if(!karting)kart.catchup=0
   }
   car.p.visible=racing.drives&&!(racing.phantom&&floor(now/110)%2)
   rigs.get(selection).root.visible=car.p.visible
   if(!arrival)racing.update(uid=>uid===id?sim.p:others.get(uid)?.proxy?.p)
 }else{remember();overturned(dt);if(!run&&!home.active)meet(dt)}
 // From here to restore() every body is where it is at the time of this frame.
 {
   const part=max(0,min(1,accumulator/STEP))
   glide.show(sim,part)
   for(const o of others.values())glide.show(o.proxy,part,o)
   x=sim.p.x;z=sim.p.z;a=sim.yaw
 }
 roped()
 if(driven<12&&speed>1&&!touring&&!panel.open&&(driven+=dt)>=12&&!lined)document.body.classList.add('settled')
 trials.draw(sim,dt,cam,race?racing.hoops:null)
 treasure.update(dt,sim.p,!run&&!race&&!touring&&!joining&&!home.active&&!trials.active,car.fly?.7:0)
 challenge.update(sim.p,!run&&!race&&!touring&&!joining&&!trials.active&&!games.on&&selection!==HELI&&!rescue.attached&&!panel.open&&!atlas.open&&!games.daring&&!games.setting,games.dareOffer)
 $('labHud').hidden=course!==3||car.fly||panel.open||atlas.open
 // Set, not eased: easing can never leave a position that is not a number, and
 // the model would stay invisible for good.
 things.undress(car)
 car.p.position.copy(sim.p);car.p.quaternion.copy(sim.q)
 if(car.fly){
   standing()?car.fly(sim.p,sim.q,1,0,0):car.fly(sim.p,sim.q,1,dt,sim.rotor,sim)
   if(winged())rigs.get(selection).shade(sim,dt,cam.position)
   if(race&&car.p.visible)things.dress(car,id,dt)
 }
 else{
 if(race)fitRace(car,racing.setup);else fitKit(car)
 car.lamp.color.set(brake?0xff8062:0xff240d)
 sit(car,sim,sim.steer,sim.wheels.map(w=>w.spin),sim.wheels.map(w=>w.length),1,dt,race&&racing.until>0?revving:0)
 if(race&&car.p.visible)things.dress(car,id,dt)
 rigs.get(selection).shade(car.p.scale.x)
 }
 for(const [uid,o] of others){
 // Its place is already smooth, see network.js. Easing it here once more kept cars a
 // length behind where they are, and made them leap when they came close.
 const b=o.proxy
 things.undress(o)
 if(o.fly)standing()?o.fly(b.p,b.q,1,0,0):o.fly(b.p,b.q,1,dt)
 else{const w=easeParts(o,dt);sit(o,b,w.steer,w.spins,w.lengths,1,dt)}
 o.ready=true
  // Everyone sees the parts each driver chose.
  if(!o.fly)race?fitRace(o,racing.driver(uid)?.setup):fitKit(o)
 // One that drives through this car, or through the camera, hides nothing in a trial.
 if(!race)o.p.visible=!(trials.active&&(b.p.distanceToSquared(sim.p)<4||b.p.distanceToSquared(cam.position)<9))
 if(race){o.p.visible=!(o.fresh>performance.now()&&floor(now/110)%2)&&!(o.fly&&!showing&&b.p.distanceToSquared(cam.position)<13);things.dress(o,o.uid,dt)}
 }
 if(podium.on)award()
 else if(!race&&!arrival&&!home.active)games.award()
 if(race)things.update({party:podium.on,last:racing.last,dt,scene,index:course,cam,sim,car,others,rushing:karting||racing.skies&&!racing.watching?rushing:0,near:quality.simple?55:quality.post?130:90,on:racing.road||racing.skies,sky:racing.skies,watching:racing.driving&&!(racing.phantom||0),boxes:racing.boxed,show:racing.holds&&!panel.open&&!atlas.open})
 if(race&&racing.on)sound.arm?.()
 sound.music?.(race&&racing.on&&!racing.staged&&!arrival,course,race&&racing.last)
 rescue.draw(scene,sim,dt,others)
 if(!input.look&&drag===null&&abs(speed)>.1){orbit*=Math.exp(-dt*3);if(!input.nod)tilt*=Math.exp(-dt*3)}
 // The browser says the time a little early or late in each frame, which showed as a
 // shiver. So the count runs with the picture and is only corrected slowly.
 const until=race?racing.until:null
 counting=!(until>0)?null:counting===null||abs(counting-dt-until)>.15?until:counting-dt+(until-counting+dt)*min(1,dt*3)
 if(showing){
   const side=2.45+.95*sin(now*.00012)
   // From the lap of honour on to the results in one move.
   if(parade)turnTo=atan2(sin(parade-side),cos(parade-side))
   turnTo*=Math.exp(-dt*1.8);orbit=side+turnTo;tilt=0
 }
 else if(race&&!winged()&&counting!==null){
   // Swings round to behind the car while the lights count down.
   const k=max(0,min(1,(counting-1.2)/3.1));orbit=2.8*k*k*(3-2*k)
 }
 // A lap of honour, seen from all sides.
 if(race&&racing.over&&!showing&&!winged()&&racing.watching===null)orbit=(parade+=dt*min(.6,parade*.8+.1));else{parade=0;if(!showing)turnTo=0}
 const inverted=sim.q.x**2+sim.q.z**2>.46
 // The camera floats behind the vehicle. In the air it keeps its direction, so
 // a flip or spin plays out in view.
 chase.follow(sim.p,a,dt,{hold:inverted||selection!==HELI&&!winged()&&sim.airTime>.12,hurry:karting?1.2:selection===HELI?1.4:1})
 const backing=sim.v.x*sin(a)+sim.v.z*cos(a)
 reverse+=(max(0,min(1,backing*.55))-reverse)*(1-Math.exp(-dt*5))
 let y=chase.level,dist=[5.1,8,3.88][view]*max(1,1/cam.aspect*.83),t=chase.heading+orbit
 // A look over the shoulder, for as long as the button is down.
 if(race&&racing.driving&&(guest?keys['.']:keys.v||activePad!==null&&padBehind)&&!showing)t+=Math.PI
 if(selection===3)dist=[4.55,7.6,3.3][view]*max(1,.83/cam.aspect)
 if(selection===ROADSTER)dist=[5,7.8,3.7][view]*max(1,.83/cam.aspect)
 if(selection===RALLY)dist=[5.4,8.1,4][view]*max(1,.83/cam.aspect)
 if(selection===QUAD)dist=[4.7,7.5,3.6][view]*max(1,.83/cam.aspect)
 if(selection===BIKE)dist=[4,7,3][view]*max(1,.83/cam.aspect)
 const far={[TALL]:[6.4,9.2,4.9],[SKITTER]:[4.4,7.4,3.3],[COMET]:[5,8,3.8],[CRAG]:[5.4,8.2,4.1],[BARON]:[6.2,9,4.7],[FORMULA]:[5.2,8.2,3.9]}[selection]
 if(far)dist=far[view]*max(1,.83/cam.aspect)
 const close=selection===1&&view===2
 const wide=race?max(things.rush(),racing.pushed?1:0):0
 rushing+=(wide-rushing)*(1-Math.exp(-dt*(wide?9:3)))
 const fov=close?39:winged()?Math.round(550+120*min(1,max(0,(speed-12)/9)))/10:55+9*rushing+(touring?0:4*min(1,chase.pace/16)**2)
 if(abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
 if(close)dist*=1.32
 if(course)dist*=1.13
 if(touring)dist*=1.3
 if(race)dist*=things.back(car)
 if(selection!==2)dist+=reverse*1.7
 // Close up there is less room to float.
 const loose=view===2?.6:1
 cam.position.set(x+dist*sin(t)+chase.drift.x*loose,y+(close?1.49:[trials.rough?3.2:1.9,5,1.18][view]),z+dist*cos(t)+chase.drift.z*loose)
 if(!winged()&&selection!==HELI)tiltCamera(.05)
 keepCameraInside(dt)
 if(course!==2){
   // On the drops of the mega ramp the lane behind the car is far above it.
   cam.position.y=chase.above(cam.position.x,cam.position.y,cam.position.z,dt,course===1&&offTable(x,z)?(X,Z)=>terrainHeight(X,Z,max(level,cam.position.y),.6):terrainHeight)
 }
 const lead=close?0:2-3.2*reverse
 const into=t+chase.lean
 lookTarget.set(x-lead*sin(into)+chase.drift.x*loose*.45,y+(close?.26:view===2?.16:selection===3?.28:selection===ROADSTER?.36:selection===RALLY?.42:selection===QUAD?.4:selection===BIKE?.45:selection===TALL?.8:far?.5:course?.83:.48),z-lead*cos(into)+chase.drift.z*loose*.45)
 // Side-on stunt camera while the loop rail carries the car.
 stuntView+=((course===2&&stunts.riding?1:0)-stuntView)*(1-Math.exp(-dt*7))
 if(stuntView>.01){
   const mid=loop.z+loop.shift/2
   cam.position.lerp(stuntSpot.set(loop.x-2,loop.y+loop.radius*.8,mid+lane+loop.radius*2.1),stuntView)
   lookTarget.lerp(stuntSpot.set(loop.x,loop.y+loop.radius*.95,mid),stuntView)
 }
 if(winged())flightCamera(dt,touring)
 // From high above, aim at the vehicle instead of the road ahead.
 if(tilt>0&&selection!==HELI){
   const k=min(1,tilt)*.8*(1-stuntView)
   lookTarget.x+=(x-lookTarget.x)*k;lookTarget.z+=(z-lookTarget.z)*k
 }
 if(selection===HELI){
   const line=rescue.length
   const distance=[9+line*.42,4.5,13][view]
   cam.position.set(x+distance*sin(t),y+[4,9,2.5][view],z+distance*cos(t))
   tiltCamera(-.7)
   keepCameraInside(dt)
   if(course!==2)cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+1)
   lookTarget.set(x,y-min(line+.7,y-terrainHeight(x,z))*.48,z)
 }
 cameraGrounded=cam.position.y>wantedHeight+.001
 if(stuntView<.1){
   // Nothing may stand between the lens and the vehicle.
   const pivot=stuntSpot.set(x,sim.p.y+.46,z),length=pivot.distanceTo(cam.position)
   if(hypot(x-filmed.x,z-filmed.z)>3)crane.reset()
   filmed.copy(sim.p)
   const kept=crane.place(pivot,cam.position,sim.v,dt,hidden,!trials.rough)*length
   // Aim closer to the vehicle from high above or close by.
   lookTarget.lerp(pivot,max(0,1-kept/3,min(.75,abs(crane.up)*.9)))
 }else crane.reset()
 lens.value=stuntView<.1&&!standing()?.62*cam.position.distanceTo(sim.p):0
 standing()?.film(cam,lookTarget,dt,podium.on?undefined:0)
 cam.lookAt(lookTarget)
 if(karting||race&&winged()){const j=things.shake(dt);if(j)cam.rotateZ(j*.09*sin(now*.055)).rotateX(j*.07*sin(now*.043))}
 // Lean a little with the plane.
 if(winged())cam.rotateZ(flightBank*.2)
 if(photo.on){lens.value=0;filmGap=photo.film(cam,{x,y:sim.p.y+.46,z},real)}
 const reserved=driverTags(others,names,race?racing:games.tags,sim.p,cam,gl.domElement.clientWidth,gl.domElement.clientHeight,dt,!run&&!showing&&!joining&&!panel.open&&!atlas.open&&!standing(),race?null:talk)
 const roams=!run&&!race&&!touring&&!joining&&!arrival&&!panel.open&&!atlas.open&&!garage.openNow
 games.update(dt,roams);chores.update(dt,roams&&!trials.active);hop.update(dt);tow.update(dt,roams);if(id&&!race)strive(dt,roams)
 talk.update(sim.p,cam,gl.domElement.clientWidth,gl.domElement.clientHeight,chatty()&&!panel.open&&!atlas.open)
 pins.update(sim.p,cam,gl.domElement.clientWidth,gl.domElement.clientHeight,dt,!run&&!touring&&!joining&&!race&&!trials.active&&!games.playing,reserved)
 fields[course]?.update(dt)
 if(!course)trialScene.update()
 if(course){
   stages[course].update(dt,x,z,sim.p.y)
   if(stages[course].dusk)headlights(stages[course].dusk)
   stages[course].signal?.(!race||racing.live)
   if(stages[course].stir){
     const rigs=car.fly?[]:[{rig:car,sim,own:true}]
     for(const o of others.values())if(!o.fly&&o.proxy)rigs.push({rig:o,sim:o.proxy})
     const {pops=0,crunch=0}=stages[course].stir(dt,rigs,gl.domElement.height)??{}
     if(pops&&now>popAt){popAt=now+55;sound.item?.('bubble',min(.6,.3+pops*.06),Math.random()*.5-.25,.92+Math.random()*.2);rumble.pulse?.(.05,.22,.05)}
     if(crunch&&now>crunchAt){crunchAt=now+70;sound.knock('cereal',min(3,.8+crunch*.3),1);rumble.pulse?.(.03,.12,.04)}
   }
   const fx=stages[course].effects??=tireEffects(scene,course)
   fx(dt,car.fly||course===2&&stunts.riding?null:car,sim,gl.domElement.height)
 }
 else {sun.target.position.set(x,y,z);weather.update(dt,cam,car,sim,gl.domElement.height);enliven(Date.now()/1000,dt,sim,gl.domElement.height);lightSky()
 // Each track with all that is loose beside it.
 rally.root.visible=z>-10&&x<150;rally.copper.visible=x>58
 for(const batch of details){
  const {center,radius}=batch.boundingSphere
  batch.visible=center.distanceToSquared(sim.p)<(radius+quality.range*(batch.userData.reach??1))**2
 }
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
 if(builder.on&&!arrival)builder.render(dt)
 else{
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
// The sky's reflection is part of every shader on Red Rock Pass.
if(!course)lightSky()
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
