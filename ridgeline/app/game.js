import {reconcile,advancePeer,corrections} from './network.js'
const network=corrections()
let epoch=0,networkLead=0
import {buildLab,stations,Recorder} from './lab.js'
import {clearDistance} from './camera.js'
const recorder=new Recorder()
let boom=Infinity,reverse=0,heading=0
import {diagnostics,routes as benchmarks} from './metrics.js'
import {driver} from './benchmark.js'
import {guest,localPlayers} from './split.js'
import {createRescue} from './rescue.js'
import {diffNames} from './drivetrain.js'
import {createSound} from './audio.js'
import {buildKitchen} from './kitchen.js'
import {playroomSteps} from './bedroom.js'
import {items} from './shared.js'
import {playPlaces,playRegion,offRoom,guard,pilot,roomWidth,roomDepth,marks,dropStart,chartColor,loop,lane} from './playroom.js'
import {createStunts} from './stunts.js'
import {tablePlaces,tableCenter,tableDepth,cupStart,cupStarts,offTable,bumpProps,tableRegion,raceLine} from './tabletop.js'
import {createGarage} from './garage.js'
import {tune,clean} from './tuning.js'
import {worldSteps,tiles,places as rockPlaces,region as rockRegion,wash,extent as rockExtent,cells} from './world.js'
import {createWeather,mesaGeometry,sandstone,bladeGeometry,grassMaterial,saguaro} from './weather.js'
import {buildVehicle,fitVehicle,pose,contactShadows} from './vehicle.js'
import {vehicles as fleet} from './models.js'
import {aircraft} from './helicopter.js'
import {fly} from './flight.js'
import {createHome} from './home.js'
import {createTrials} from './ghost.js'
import {createChallenge} from './challenge.js'
import {events,eligible,clock} from './trials.js'
import {createTouchWheel} from './touch.js'
function makeRig(scene,model){
 return model.body==='heli'?aircraft(scene,model):buildVehicle(scene,model)
}
import {Crawler,STEP,collideRigs,supportOnRigs} from './physics.js'
import * as T from './node_modules/three/build/three.module.js'
const $=id=>document.getElementById(id),desert=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.05,350),gl=new T.WebGLRenderer({antialias:true,alpha:true})
let scene=desert,course=0,revision=-1,host=null,places,extent,unit,mapZ
const courses=['Red Rock Pass','Kitchen Workshop','Playroom Speedway','Proving Ground']
function region(x,z){
 return course===3?stations.find(([,u,v])=>abs(u-x)<5&&z<v+5)??['Test Division']:course===2?playRegion(x,z):course?tableRegion(x,z):rockRegion(x,z)
}
document.body.append(gl.domElement)
// Keep physics and UI at native timing and size. Only the 3D buffer scales.
const graphicsKey='ridgeline.graphics'
let laptop=false,scale=1,sampleStart=0,frames=0
try{laptop=localStorage.getItem(graphicsKey)==='laptop'}catch{}
function resize(){
 const split=guest||document.body.classList.contains('duo')
 const width=split&&!guest?Math.floor(innerWidth/2):innerWidth
 // Both split views share the same pixel budget.
 const area=(guest?2:1)*innerWidth*innerHeight
 const ratio=laptop?Math.min(devicePixelRatio,.9,Math.sqrt(1280*720/area))*scale
   :Math.min(devicePixelRatio,split?1.2:1.6)
 gl.setPixelRatio(ratio)
 gl.setSize(width,innerHeight)
 cam.aspect=width/innerHeight
 cam.updateProjectionMatrix()
 frames=sampleStart=0
}
function adaptResolution(now){
 if(!laptop||document.hidden){sampleStart=0;return}
 if(!sampleStart){sampleStart=now;frames=0;return}
 frames++
 const elapsed=now-sampleStart
 if(elapsed<2500)return
 const fps=frames*1000/elapsed
 sampleStart=now;frames=0
 // Leave a wide gap between thresholds so the buffer doesn't constantly resize.
 const next=fps<32?Math.max(.65,scale-.125):fps>52?Math.min(1,scale+.125):scale
 if(next!==scale){scale=next;resize()}
}
onresize=resize;resize()
gl.shadowMap.enabled=!laptop;gl.shadowMap.type=T.PCFShadowMap
function graphicsLabel(button){
 button.textContent=laptop?'Graphics · Laptop':'Graphics · High'
 button.setAttribute('aria-pressed',String(laptop))
 button.title='Toggle laptop mode (F8) · Lower resolution, no dynamic shadows or lens effects'
}
function applyGraphics(enabled){
 laptop=enabled;scale=1
 gl.shadowMap.enabled=!laptop
 if(laptop)trailTarget.setSize(1,1)
 if(!garage.openNow)resize()
 document.querySelectorAll('[data-graphics]').forEach(graphicsLabel)
}
function toggleGraphics(){
 applyGraphics(!laptop)
 try{localStorage.setItem(graphicsKey,laptop?'laptop':'high')}catch{}
}
const graphicsButton=$('graphics')
graphicsLabel(graphicsButton)
graphicsButton.onclick=toggleGraphics
addEventListener('storage',e=>{
 if(e.key===graphicsKey)applyGraphics(e.newValue==='laptop')
})
addEventListener('keydown',e=>{
 if(!run&&e.key==='F8'&&!e.repeat&&!garage.openNow){e.preventDefault();toggleGraphics()}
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
const terrainHeight=(x,z,y=level)=>course?rescue.height(x,z,y):rockHeight(x,z)
terrainHeight.grip=(x,z)=>course?stages[course].height.grip(x,z):rockHeight.grip(x,z)
let rockHeight,sun,weather,kitchen,playroom
const details=[]
function* desertSteps(){
 const scene=desert
 scene.fog=new T.FogExp2(0xffc29a,.014)
 sun=new T.DirectionalLight(0xffdfaf,3.1)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,far:85})
 sun.shadow.normalBias=.007
 const ambient=new T.HemisphereLight(0xfff3ef,0xbf948b,1.65)
 scene.add(sun,sun.target,ambient)
 weather=createWeather(scene,sun,ambient)
 const {terrain,height}=yield* worldSteps()
 rockHeight=height
 const data=document.createElement('canvas');data.width=data.height=1024
 let ctx=data.getContext('2d')
 ctx.fillStyle='#eee';ctx.fillRect(0,0,1024,1024)
 for(let i=0;i<210000;i++){if(i%1024===0)yield;ctx.fillStyle='rgba(35,16,8,'+rand()*.46+')';ctx.fillRect(rand()*1024,rand()*1024,rand()*4,rand()*3)}
 let tex=new T.CanvasTexture(data);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(27,27);tex.anisotropy=2
 const rockMaterial=sandstone(tex)
 for(const tile of tiles(terrain))mesh(tile,rockMaterial,0,0,0,scene).castShadow=false
 // Layered sandstone towers
 const stone=new T.IcosahedronGeometry(1,0),mesa=mesaGeometry(),cactus=saguaro(),grass=bladeGeometry()
 const cobble=new T.IcosahedronGeometry(1,1)
 const vertices=cobble.attributes.position
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
  const r=.94+.123*sin(7*x+3*y)*cos(8*z)+.075*cos(4*x+3*z)
  vertices.setXYZ(i,x*r,min(.68,y*r)+x*.15,z*r)
 }
 cobble.computeVertexNormals()
 let batches=new Map()
 function instance(g,c,x,y,z,w,h,d,rot=0,tilt=0){
  const tile=g===mesa?'outer':floor(x/30)+','+floor(z/30)
  if(!batches.has(g))batches.set(g,new Map())
  if(!batches.get(g).has(tile))batches.get(g).set(tile,[])
  let a=new T.Object3D();a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(tilt,rot,0);a.updateMatrix()
  batches.get(g).get(tile).push([a.matrix,new T.Color(c)])
 }
 for(let i=0;i<85;i++){
  let t=i*2.4,r=(123+rand()*23)/max(abs(sin(t)),abs(cos(t))),x=r*sin(t),z=r*cos(t),h=24+rand()*31,w=3+rand()*10

  instance(mesa,[0x9e4634,0xa94c35,0xbb6040,0x8c4736][i%4],x,-7,z,w,h,w*.78,t)
 }
 for(let i=0;i<25500;i++){
  if(i%512===0)yield
  let x=rand()*200-100,z=rand()*200-100,d=wash(x,z),y=rockHeight(x,z),r=(.025+rand()**5*.23)*(d<2?.22:1)
  instance(r>.175?cobble:stone,[0xa05439,0xce8256,0x904635,0xe8ae78][i%4],x,y,z,r,r*.72,r*.8,i)
  if(d>2.4&&i%11===0)for(let j=0;j<15;j++)instance(grass,j%3?0x938446:0xe2bb65,x+.07*sin(j),y-.05,z+.07*cos(j),.052,.26+rand()*.56,.42,j,rand()*.48)
  if(d>3&&i%171===0){
  let h=1.3+rand()*2
  if(hypot(x,z)<10||abs(rockHeight(x+1,z)-y)>.4)continue
  instance(cactus,0x727e41,x,y,z,h,h,h,i*.7)
  }
 }

 for(let [geo,groups] of batches){
  const material=geo===grass?grassMaterial():new T.MeshStandardMaterial({flatShading:geo!==mesa&&geo!==cactus,vertexColors:geo===mesa||geo===cactus})
  for(const items of groups.values()){
   yield
  let a=new T.InstancedMesh(geo,material,items.length)
  items.forEach(([m,c],i)=>{a.setMatrixAt(i,m);a.setColorAt(i,c)})
  a.castShadow=geo!==mesa;a.receiveShadow=true;scene.add(a)
  if(geo!==mesa){a.computeBoundingSphere();details.push(a)}
  }
 }
}
const stages=[null,null,null],stunts=createStunts()
// Background steps and a foreground course change consume the same job.
const jobs=[desertSteps(),null,playroomSteps()]
function prepareCourse(index,budget=Infinity){
 const start=performance.now()
 if(index===3&&!stages[3])stages[3]=buildLab()
 if(index===1&&!kitchen)stages[1]=kitchen=Object.assign(buildKitchen(),{items})
 while(jobs[index]){
   const step=jobs[index].next()
   if(step.done){
     if(index===2)stages[2]=playroom=step.value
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
})
function loadCourse(index){
 prepareCourse(index)
 course=index
 scene=course?stages[course].scene:desert
 level=Infinity
 rescue.course(scene,index,course?stages[course].solid:rockHeight)
 places=[rockPlaces,tablePlaces,playPlaces,stations][course]
 mapZ=index===1?tableCenter:0
 extent=[rockExtent,tableDepth/2+4,roomWidth/2+3,64][course]
 unit=extent/360
 document.title='Ridgeline RC • '+courses[course]
 for(const el of document.querySelectorAll('header section:first-child small,#atlas strong'))el.textContent=courses[course].toUpperCase()
}
const boot=window.boot
const params=new URLSearchParams(location.search)
const requested=params.get('benchmark')
const run=params.get('room')?.startsWith('test-')&&Object.hasOwn(benchmarks,requested)&&benchmarks[requested][1]===boot.initial?requested:null
const autoDriver=run?driver(run,guest):null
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
loadCourse(boot.initial)
performance.measure('rc.course','course-start')
boot.done('terrain','Fitting vehicle and suspension')
await paintLoading()
const storage=guest?'p2:':''
let selection=0
try{selection=Math.max(0,fleet.findIndex(m=>m.id===localStorage.getItem(storage+'rig')))}catch{}

if(run)selection=benchmarks[run][2]
const builds=fleet.map(model=>{
 let saved
 try{saved=JSON.parse(localStorage.getItem(storage+'build:'+model.id))}catch{}
 return tune(model,run?[]:saved)
})
function createTruck(model){
 const truck=new Crawler(terrainHeight,model)

 try{
   const saved=JSON.parse(localStorage.getItem(storage+'diffs:'+model.id))
   if(!run&&Array.isArray(saved)&&saved.length===2&&saved.every(n=>[0,1,2].includes(n)))truck.diffs=saved
 }catch{}
 return truck
}
let sim=createTruck(builds[selection])
const sound=createSound()
let low=run==='ridge',accumulator=0
function shift(){
 if(selection===2)return rescueMenu()
 low=!low
 $('gear').textContent=low?'4L':'4H'
}
$('gear').onclick=shift
let car=makeRig(scene,sim.model),x=0,z=0,a=0,speed=0,view=0,keys={},orbit=.48,drag=null
const rigs=new Map()
function shadows(rig){
 const root=group(scene)
 const shade=rig.fly?()=>{}:contactShadows(root,rig,terrainHeight)
 return {root,shade,rig}
}
rigs.set(selection,shadows(car))
boot.done('vehicle','Charting '+courses[course])
await paintLoading()
function choose(index){
 if(index===selection)return
 const slot=stable()?{x,z,a,y:sim.p.y}:safe.at(-1)
 car.p.visible=rigs.get(selection).root.visible=false
 rescue.release()
 selection=index
 if(selection===3)low=false
 flightUI()
 sim=createTruck(builds[index])
 if(!rigs.has(index))rigs.set(index,shadows(makeRig(scene,sim.model)))
 car=rigs.get(index).rig
 car.p.visible=rigs.get(index).root.visible=true
 try{localStorage.setItem(storage+'rig',sim.model.id)}catch{}
 teleport(slot)
 if(trials.active)startTrial()
}
const camp={x:0,z:0,a:0}
let safe=[camp]
function stable(){
 if(selection===2)return false
 return (course===3?max(abs(x),abs(z))<60:course===2?!offRoom(x,z,2):course===1?!offTable(x,z,2):Math.abs(x)<96&&Math.abs(z)<96)&&sim.wheels.every(w=>w.load>.06)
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
 if(selection===2){
   sim.rotor=.6
   sim.p.set(point.x,terrainHeight(point.x,point.z)+4.7,point.z)
   sim.yaw=point.a;sim.q.setFromAxisAngle(new V(0,1,0),point.a)
   sim.v.setScalar(0);sim.omega.setScalar(0)
   sim.wheels.forEach(w=>w.load=w.spin=0)
 }
 x=sim.p.x;z=sim.p.z;a=sim.yaw
 recorder.reset();$('labHud').textContent='';boom=Infinity;reverse=0;heading=a;stuntView=0
 level=cameraHeight=sim.p.y;speed=accumulator=orbit=0
}
function recover(reset=false){
 if(reset)safe=[camp]
 else if(safe.length>1&&hypot(x-safe.at(-1).x,z-safe.at(-1).z)<1.5)safe.pop()
 teleport(freeSpot(safe.at(-1)),!reset)
}
function remember(){
 if(stable()&&hypot(x-safe.at(-1).x,z-safe.at(-1).z)>3){
  safe.push({x,z,a,y:sim.p.y})
  if(safe.length>64)safe.shift()
 }
}
const garage=createGarage(gl,resize,settings=>{
 const slot=stable()?{x,z,a,y:sim.p.y}:safe.at(-1)
 const model=tune(fleet[selection],settings)
 builds[selection]=model
 try{localStorage.setItem(storage+'build:'+model.id,JSON.stringify(model.settings))}catch{}
 sim=createTruck(model)
 fitVehicle(car,model)
 teleport(slot)
 if(trials.active)startTrial()
})
const trials=createTrials({storage,dt:STEP,pose,vehicles:fleet.map(m=>m.id),
 build:(scene,id,settings)=>makeRig(scene,tune(fleet.find(m=>m.id===id),settings)),
 fit:(rig,id,settings)=>fitVehicle(rig,tune(fleet.find(m=>m.id===id),settings)),
 start({start:point,crawl}){
   if(low!==!!crawl)shift()
   // Queue behind the line when other drivers are waiting on it.
   let spot=point
   for(let back=0;back<20;back+=4){
     const X=point.x+back*sin(point.a),Z=point.z+back*cos(point.a)
     if([...others.values()].some(o=>hypot(o.X-X,o.Z-Z)<3.4))continue
     spot={...point,x:X,z:Z};break
   }
   teleport(spot);safe=[spot]
 }
})
// Retry the current event, or start another.
function startTrial(event=trials.event){
 if(!event||event.course!==course||!eligible(event,sim.model.body)||selection===2){trials.exit();return}
 trials.begin(event,sim)
}
const eventName=event=>event.name+(event.crawl?' crawl':' time trial')
const rigNames={'summit-01':'Summit 01','cj5-1976':'Jeep CJ-5','apex-27':'Apex 27','scx30-k10':'Chevrolet K10'}
const challenge=createChallenge(guest)
// Ghost traffic and the start-line prompt for the course on screen.
function openCourse(){
 if(run)return
 trials.roam(course,scene,terrainHeight)
 challenge.set(events.filter(e=>e.course===course).map(event=>({...event.gates[0],title:eventName(event),
   accept:()=>startTrial(event),open:()=>selection!==2&&eligible(event,sim.model.body),
   detail:()=>{
     const best=trials.fastest(event.id)
     return (event.grade?event.grade+' · ':'')+(best?'Fastest '+clock(best.time)+' · '+rigNames[best.vehicle]:'No time set yet')
   }})))
}
$('trialRetry').onclick=()=>startTrial()
function endTrial(){trials.exit();challenge.rest(sim.p)}
$('trialExit').onclick=endTrial
function openGarage(){
 if(selection===2)return show('FLIGHT CONTROLS')
 rescue.release()
 keys={};drag=null
 panel.close();atlas.close()
 garage.open(sim.model)
}
$('garageBtn').onclick=openGarage
function key(e){
 if(home.active||run||$('performancePanel').open)return
 let k=e.key.toLowerCase()
 if(k===' '&&!panel.open&&!atlas.open&&!garage.openNow)e.preventDefault()
 if(garage.openNow){
   if(e.type==='keydown'){if(k.startsWith('arrow')||k==='enter')e.preventDefault();garage.key(k)}
   return
 }
 if(e.type==='keydown'&&!e.repeat){
 if(k==='e')return openGarage()
 if(k==='m')toggleMap()
 if(atlas.open||panel.open)return
 if(k==='t')rescueMenu()
 if(k==='g')shift()
 if(k==='r')recover()
 if(k==='b'&&trials.active)startTrial()
 if(k==='x'&&challenge.accept())return
 if(k==='c')view=(view+1)%3
 }
 keys[k]=e.type==='keydown'
}
const touchWheel=createTouchWheel($('steeringWheel'))
onkeydown=onkeyup=key;onblur=()=>keys={}
document.addEventListener('visibilitychange',()=>{if(document.hidden)keys={}})
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true}
 b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=false
 b.onlostpointercapture=()=>keys[b.dataset.key]=false
}
gl.domElement.onpointerdown=e=>drag=e.clientX
onpointermove=e=>{if(drag!==null){orbit-=(e.clientX-drag)*.008;drag=e.clientX}}
onpointerup=()=>drag=null
let socket,id,others=new Map(),states=[],sequence=0,joining=true
setInterval(()=>{
 if(socket?.readyState===1&&revision>=0&&!document.hidden&&!socket.bufferedAmount)
   socket.send(JSON.stringify({revision,ping:performance.now()}))
},1500)
function freeSpot(point){
 for(let row=0;row<8;row++)for(const column of [0,1,-1,2,-2,3,-3]){
   const X=point.x+column*2.65,Z=point.z+row*4
   if(course===2?offRoom(X,Z,3):course===1?offTable(X,Z,2):max(abs(X),abs(Z))>extent-4)continue
   if(![...others.values()].some(o=>abs(o.X-X)<2.6&&abs(o.Z-Z)<3.9))return {...point,x:X,z:Z}
 }
 return point
}
function clearPeers(){
 network.reset();networkLead=0
 for(const o of others.values())scene.remove(o.p)
 others.clear()
 states=[]
}
function switchCourse(index){
 trials.exit(false)
 clearPeers()
 loadCourse(index)
 for(const {rig,root} of rigs.values())scene.add(rig.p,root)
 if(escort)scene.add(escort.p)
 chartTerrain()
}
function roomUpdate(msg){
 host=msg.host
 const firstJoin=revision===-1
 const changed=course!==msg.course
 revision=msg.revision
 if(changed){
   switchCourse(msg.course)
 }
 if(changed||firstJoin){
   openCourse()
   safe=[camp]
   joining=true
   const lane=[0,1,-1,2,-2,3,-3][msg.slot%7]
   teleport({x:lane*2.65,z:Math.floor(msg.slot/7)%3*3.9,a:0})
   if(course)orbit=.32
   keys={}
   if(changed)panel.close()
 }
 if(panel.open)courseMenu()
}
function connect(){
 socket=new WebSocket(location.origin.replace('http','ws')+'/play'+query)
 socket.onopen=()=>window.checkBuild?.()
 socket.onmessage=e=>{
 let msg=JSON.parse(e.data)
 if(typeof msg==='number'){id=msg;return}
 if(Number.isFinite(msg.pong)){const rtt=performance.now()-msg.pong;stats.pong(rtt);networkLead=Math.min(.15,rtt/1000);return}
 if(msg.notice){rescue.notify(msg.notice);return}
 if(msg.world){if(msg.revision===revision)rescue.receive(msg,id);return}
 if(!Array.isArray(msg)){roomUpdate(msg);return}
 states=msg
 $('players').textContent=max(1,msg.length)+' ONLINE';$('dot').style.background='#99f7ab'
 for(let [uid,X,Z,A,S,N,F,...body] of msg){
 if(uid===id)continue
 const base=fleet[body[11]]||fleet[0]
 const settings=clean(body.slice(12))
 const other=others.get(uid)
 if(other?.model.base!==base){
   if(other)scene.remove(other.p)
   others.set(uid,makeRig(scene,tune(base,settings)))
 }else if(settings.some((n,i)=>n!==other.model.settings[i])){
   fitVehicle(other,tune(base,settings))
 }
 const rig=others.get(uid)
 const [height,qx,qy,qz,qw]=body
 const [turn=0,parked=0,seq]=body.slice(38)
 if(seq===undefined||rig.seq!==seq){
   const proxy={model:rig.model,p:new V(X,height,Z),q:new T.Quaternion(qx,qy,qz,qw).normalize(),
     epoch:body[45],yaw:A,v:new V(N,body[46]??0,F).clampLength(0,36),omega:new V(0,T.MathUtils.clamp(turn,-8,8),0),parked:!!parked,age:0}
   const old=rig.proxy
   if(!old||old.epoch!==proxy.epoch||old.p.distanceToSquared(proxy.p)>16)rig.ready=false
   Object.assign(rig,{X,Z,body,proxy:reconcile(old,proxy,networkLead,network.record),seq})
 }
 }
 for(let [k,o] of others)if(!msg.some(v=>v[0]===k)){scene.remove(o.p);others.delete(k)}
 if(joining){
   joining=false
   const spot=freeSpot({x,z,a})
   if(spot.x!==x||spot.z!==z)teleport(spot)
 }
 }
 socket.onclose=e=>{
   rescue.clear();clearPeers();host=null
   if(e.code===4008){
     if(guest){
       parent.document.getElementById('players').textContent='ROOM FULL'
       parent.localSeat.leave()
     }else{
       $('players').textContent='ROOM FULL'
       $('dot').style.background='orange'
       if(!panel.open)show('ROOM FULL')
       $('info').textContent='All eight seats are taken. Return home to choose a lobby or start a private room.'
     }
     return
   }
   if(panel.open)courseMenu()
   $('players').textContent='OFFLINE';$('dot').style.background='orange';setTimeout(connect,2000)
 }
}
// Home screen. Until a lobby is chosen the player's own rig drives a demo
// lap with real physics and nothing is sent to the server.
let query=location.search,escort=null,tourClock=0,idle=0
const routes=[
 {x:0,z:14,a:-PI/2,line:(u,v)=>hypot(u,v)-14},
 {...cupStart,line:raceLine},
 // Trucks cannot hold the loop: they join after the jump.
 {...dropStart,pilot:true,truck:{x:10,z:-20.6,a:PI/2}}
]
const home=createHome({enter(lobby){
 const q=new URLSearchParams({room:lobby.room})
 history.replaceState(null,'','?'+q)
 if(lobby.create){
   q.set('name',lobby.name);q.set('course',lobby.course)
   if(lobby.listed)q.set('listed','1')
 }
 query='?'+q
 if(escort)escort.p.visible=false
 view=0;keys={};drag=null
 connect()
}})
function tourStart(){
 idle=0
 const start=selection!==3&&routes[course].truck||routes[course]
 safe=[start]
 teleport(start)
}
function tour(dt,now){
 tourClock+=dt
 if(tourClock>34){tourClock=0;home.fade(()=>{switchCourse((course+1)%3);tourStart()})}
 const up=new V(0,1,0).applyQuaternion(sim.q).y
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
 return {gas:selection===3?.42:.6,steering:max(-1,min(1,turn*1.6))}
}
setInterval(()=>{if(!joining&&socket.readyState===1&&!socket.bufferedAmount)socket.send(JSON.stringify({revision,state:[x,z,a,speed,garage.openNow?0:sim.v.x,garage.openNow?0:sim.v.z,sim.p.y,...sim.q.toArray(),sim.steer,sim.spin,...sim.wheels.map(w=>w.length),selection,...sim.model.settings,garage.openNow?0:sim.omega.y,+garage.openNow,sequence=(sequence+1)%10000,...sim.wheels.map(w=>w.spin),epoch,sim.v.y].map(v=>+v.toFixed(5))}))},33)
const panel=$('panel')
$('close').onclick=()=>panel.close()
function courseMenu(){
 const picker=$('courses')
 const canChoose=host!=null&&host===id
 picker.querySelector('small').textContent='COURSE · '+(canChoose?'YOU HOST':host==null?'CONNECTING':'DRIVER '+host+' HOSTS')
 courses.forEach((name,i)=>{
   const b=picker.querySelectorAll('button')[i]
   b.disabled=!canChoose
   b.setAttribute('aria-pressed',i===course)
   b.onclick=()=>{
     if(canChoose&&socket.readyState===1)socket.send(JSON.stringify({revision,course:i}))
     panel.close()
   }
 })
}
function updateDiffs(){
 for(const [i,name] of ['Front','Rear'].entries()){
   $('diff'+i).textContent=name+' diff · '+diffNames[sim.diffs[i]]
 }
}
function rescueMenu(){
 if(selection===2)return rescue.magnet()
 if(rescue.attached){rescue.release();return}
 show('RESCUE')
}
$('rescue').onclick=rescueMenu
function show(title){
 const compact=title==='RESCUE'
 panel.classList.toggle('compact',compact)
 if(compact){
   $('title').textContent='RESCUE'
   $('info').textContent='Recover or right your vehicle, attach a winch or offer a tow. Hold Q / F or D-pad up / down to reel in / pay out; T detaches.'
   $('actions').replaceChildren()
   for(const [label,fn] of Object.entries({Recover:()=>recover(),'Return to camp':()=>recover(true),Garage:openGarage,Camera:()=>view=(view+1)%3})){
     const b=document.createElement('button')
     b.textContent=label;b.onclick=()=>{fn();panel.close()};$('actions').append(b)
   }
   rescue.menu($('actions'),sim,states,course,host===id,true)
   panel.showModal()
   $('tools').querySelector('button')?.focus()
   return
 }
 courseMenu()
 $('title').textContent=title
 $('info').innerHTML=(course===2?'Launch from the bed down the Mega Drop, hold the throttle through the loop and line up early for the Gap Jump. Crawlers can climb Blanket Mountain to reach the start.':course?'Take 4L up the Flour Alps or over Pantry Pass. Head south in 4H for the Kitchen Cup circuit.':'Explore in any direction. Use 4L for rock climbs and 4H for open ground. Recover returns you to stable terrain.')+'<hr>'+states.map(([uid,X,Z])=>(uid===id?'You':'Driver '+uid)+' · '+region(X,Z)[0]).join('<br>')
 const help=document.createElement('p')
 help.textContent=activePad===null?'M opens the map · R recovers · G shifts range · C changes view. In air: Down and Up tilt the nose, Left and Right tilt the car sideways; phone: drag the wheel the same ways.':'Xbox · LS steer / tilt the car any way in the air · RT drive · LT reverse · A brake · LB precision · X shift · B recover · Y camera · RB garage · RS orbit · View opens map. D-pad to navigate, A to select, B to close.'
 $('info').prepend(help)
 $('actions').replaceChildren()
 for(let [label,fn] of Object.entries({'Return to camp':()=>recover(true),Garage:openGarage,'World map':toggleMap,Recover:()=>recover(),Camera:()=>view=(view+1)%3,'Leave to home screen':()=>location.href=location.pathname,'New private room':()=>location.search='?room='+Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),'Copy room link':async()=>{try{await navigator.clipboard.writeText(location.href)}catch{prompt('Room URL',location.href)}}})){
 if(guest&&['New private room','Leave to home screen'].includes(label))continue
 if(selection===2&&label==='Garage')continue
 let b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();panel.close()};$('actions').append(b)
 }
 if(document.body.classList.contains('duo')){
   const end=document.createElement('button')
   end.textContent='End split screen'
   end.onclick=()=>{panel.close();seats.leave()}
   $('actions').append(end)
 }
 const quality=document.createElement('button')
 quality.dataset.graphics=''
 graphicsLabel(quality)
 quality.onclick=toggleGraphics
 const performanceButton=document.createElement('button')
 performanceButton.textContent='Performance · F9'
 performanceButton.onclick=()=>{panel.close();keys={};stats.open()}
 $('actions').prepend(performanceButton,quality)
 const chooser=document.createElement('div')
 chooser.id='vehicles'
 chooser.innerHTML='<small>VEHICLE · FREE ROAM</small>'
 ;['Summit 01','1976 Jeep CJ-5','Kestrel H1 · RC helicopter','Apex 27 · RC drift racer','SCX30 · Chevrolet K10'].forEach((name,index)=>{
   const button=document.createElement('button')
   button.textContent=name
   button.setAttribute('aria-pressed',index===selection)
   button.onclick=()=>{choose(index);panel.close()}
   chooser.append(button)
 })
 $('actions').prepend(chooser)
 for(const i of [1,0]){
   const diff=document.createElement('button')
   diff.id='diff'+i
   diff.onclick=()=>{
     sim.diffs[i]=(sim.diffs[i]+1)%diffNames.length
     try{localStorage.setItem(storage+'diffs:'+sim.model.id,JSON.stringify(sim.diffs))}catch{}
     updateDiffs()
   }
   $('actions').insertBefore(diff,chooser.nextSibling)
 }
 updateDiffs()
 sound.menu($('actions'))
 if(!course)weather.menu($('actions'))
 rescue.menu($('actions'),sim,states,course,host===id)
 if(selection===3&&title!=='RESCUE'){
   $('info').textContent='Apex 27 · Hold throttle, steer and tap Space or Xbox A to slide. Keep the throttle and steering on to hold the drift. Straighten or lift off to regain grip.'
   if(course===1){
     $('info').textContent='Kitchen Cup · Follow the cream arrows. Feather the throttle over the jumps and tap Space or Xbox A as you turn to drift.'
     for(const [name,spot] of [...cupStarts].reverse()){
       const grid=document.createElement('button')
       grid.textContent=name
       grid.onclick=()=>{
         if(low)shift()
         const start=freeSpot(spot)
         teleport(start);safe.push(start);panel.close()
       }
       chooser.after(grid)
     }
   }
 }
 if(course===3){
   $('info').textContent='Select a start. Performance → Export saves up to 90 seconds of wheel and landing data since your last reset.'
   for(const [name,x,z] of stations.slice().reverse()){
     const b=document.createElement('button')
     b.textContent=name
     b.onclick=()=>{
       const start=freeSpot({x,z,a:0})
       teleport(start);safe.push(start);panel.close()
     }
     chooser.after(b)
   }
 }
 if(course===2&&selection!==2&&title!=='RESCUE'){
   const gate=document.createElement('button')
   gate.textContent='Mega Drop start'
   gate.onclick=()=>{
     if(low)shift()
     teleport(dropStart);safe.push(dropStart);panel.close()
   }
   chooser.after(gate)
   const shortcuts=[['Whoop Alley','whoops'],['Double & triple','sprint'],['Vortex climb','climb'],['Big Air','north']]
   for(const [label,key] of shortcuts){
     const b=document.createElement('button')
     b.textContent=label
     b.onclick=()=>{
       if(low)shift()
       const {x,z,dx,dz}=marks[key]
       // Queue on the approach in the direction of travel.
       const start={x:x-5*dx,z:z-5*dz,a:Math.atan2(-dx,-dz)}
       if([...others.values()].some(o=>hypot(o.X-start.x,o.Z-start.z)<3)){
         rescue.notify('Start occupied · try again shortly')
       }else{
         teleport(start);safe.push(start)
       }
       panel.close()
     }
     gate.before(b)
   }
 }
 if(selection!==2)for(const event of trials.active?[null]:events.filter(e=>e.course===course&&eligible(e,sim.model.body)).reverse()){
   const best=event&&trials.best(event.id,sim.model.id)
   const trial=document.createElement('button')
   trial.className='trialStart'
   trial.textContent=event?(event.crawl?'Crawl · ':'Time trial · ')+event.name+(best?' · best '+clock(best.time):''):'Exit trial'
   trial.onclick=()=>{event?startTrial(event):endTrial();panel.close()}
   chooser.after(trial)
 }
 if(title==='RESCUE'){
   $('info').textContent='Select an orange anchor or offer a tow. Hold Q / F or D-pad up / down to reel in or pay out. T or D-pad right detaches. The winch bumper increases pulling force.'
 }
 if(selection===2){
   $('info').textContent='Hover above a truck. Lower the magnet near its roof and switch it on to pick up automatically. Switch off to drop. Release flight controls to hover. '+flightHelp()
   for(const name of ['diff0','diff1'])$(name).hidden=true
 }
 panel.showModal()
 if(title==='RESCUE')$('tools').querySelector('button')?.focus()
}
$('menu').onclick=()=>show('TRAIL MENU');$('online').onclick=()=>show('MULTIPLAYER')
const m=$('map').getContext('2d'),atlas=$('atlas'),large=$('relief').getContext('2d')
const chart=document.createElement('canvas')
chart.width=chart.height=cells
const paper=chart.getContext('2d'),image=paper.createImageData(cells,cells)
performance.mark('map-start')
chartTerrain()
performance.measure('rc.map','map-start')
boot.done('map','Compiling shaders')
function chartTerrain(){
 // Reuse the host's unmarked terrain bitmap. Driver markers are drawn separately.
 if(guest&&parent.terrainChart?.course===course){
   paper.drawImage(parent.terrainChart.canvas,0,0)
   return
 }
 const chartHeight=course?stages[course].height:rockHeight
const row=new Float64Array(cells+1)
for(let j=0;j<cells;j++){
 const v=j*unit-extent+mapZ
 let east=chartHeight(-extent,v)
 for(let i=0;i<cells;i++){
 const u=i*unit-extent,h=east,north=j?row[i]:chartHeight(u,v-unit)
 row[i]=h
 east=chartHeight((i+1)*unit-extent,v)
 const light=max(.34,min(1.35,.84+1.1*(east-north)))
 const contour=floor(h/2)!==floor(east/2)||floor(h/2)!==floor(north/2)
 const shade=(contour?.71:1)*light
 const value=min(1,max(0,course===2?h/16:course?h/7:(h+2)/19))
 const ink=(i+j*cells)*4
 image.data[ink]=(112+130*value)*shade
 image.data[ink+1]=(72+120*value)*shade
 image.data[ink+2]=(52+98*value)*shade
 if(course===2){
   const rgb=chartColor(u,v)
   if(rgb)for(let c=0;c<3;c++)image.data[ink+c]=(rgb[c]*.8+value*50)*min(1.1,shade)
 }else if(course===3){
   image.data.set([55+value*150,88+value*80,106+value*40],ink)
 }else if(course){
   let rgb
   if(abs(raceLine(u,v))<4.8)rgb=[216,136,58]
   else if(abs(u)<24&&abs(v-32)<5)rgb=[48,86,107]
   else if(abs(v+37)<3.2&&abs(u)<26)rgb=[182,135,61]
   else if(u< -23&&v< -3&&h>.04)rgb=[183,175,158]
   else if(u>26&&v< -6&&h>.03)rgb=u<42?[95,160,156]:[178,81,68]
   if(rgb)for(let c=0;c<3;c++)image.data[ink+c]=(rgb[c]+value*68)*shade
 }
 image.data[ink+3]=(course===2?offRoom(u,v):course===1&&offTable(u,v,0))?0:255
}
}
paper.putImageData(image,0,0)
if(!guest)window.terrainChart={course,canvas:chart}
}
function marker(ctx,u,v,color,size){
 ctx.beginPath();ctx.arc(u,v,size,0,7);ctx.fillStyle=color;ctx.fill()
 ctx.lineWidth=size*.25;ctx.strokeStyle='#151210';ctx.stroke()
}
function vehicleArrow(ctx,u,v,angle){
 ctx.save();ctx.translate(u,v);ctx.rotate(angle)
 const arrow=new Path2D('M0 -20L13 14L0 8L-13 14Z')
 ctx.strokeStyle='#322215';ctx.lineWidth=5;ctx.stroke(arrow)
 ctx.fillStyle='#fff';ctx.fill(arrow);ctx.restore()
}
const mapOffsets={'Pit Plaza':[30,-24],'Block City':[0,-12],Chicane:[-7,-16],'Bed Top':[-6,-23],'Bean Bag Hill':[-20,-10],'Blanket Mountain':[16,-18]}
function drawMap(){
 large.clearRect(0,0,720,720);large.drawImage(chart,0,0)
 large.textAlign='center';large.lineJoin='round';large.strokeStyle='#1b1512';large.lineWidth=5
 for(const [i,[name,u,v,feature]] of places.entries()){
  if(course===1&&i>0&&i<6)continue
  const compact=course===2&&mapOffsets[name]
  const px=max(58,min(662,360+u/unit)),py=360+(v-mapZ)/unit+(course?18:0)
  if(compact){
    const [ox,oy]=mapOffsets[name]
    large.font='14px B'
    large.strokeText(name,px+ox,py+oy);large.fillText(name,px+ox,py+oy)
    continue
  }
  for(const [line,label] of [name,feature].entries()){
   large.font=course===2?(line?'11px A':'16px B'):course?(line?'14px A':'19px B'):(line?'17px A':'27px B')
   large.fillStyle=line?'#ffce92':'white'
   large.strokeText(label,px,py-32+line*21)
   large.fillText(label,px,py-32+line*21)
  }
 }
 for(const o of others.values())marker(large,360+o.X/unit,360+(o.Z-mapZ)/unit,'#52e2ff',7)
 for(const {course:c,gates:[g]} of events)if(c===course)marker(large,360+g.x/unit,360+(g.z-mapZ)/unit,'#ff893e',6)
 vehicleArrow(large,360+x/unit,360+(z-mapZ)/unit,-a)
}
function toggleMap(){
 if(atlas.open){atlas.close();return}
 panel.close();drawMap();atlas.showModal()
}
$('map').onclick=toggleMap
$('fold').onclick=toggleMap
function hud(){
 $('speed').textContent=(abs(speed)*3.6).toFixed(1)
 $('region').textContent=region(x,z)[0].toUpperCase()
 const up=new V(0,1,0).applyQuaternion(sim.q)
 $('tilt').textContent=Math.round(Math.acos(max(-1,min(1,up.y)))*180/PI)+'°'
 m.clearRect(0,0,320,320);m.save();m.translate(160,160);m.rotate(a);m.scale(course?4:5,course?4:5);m.translate(-x,-z)
 m.drawImage(chart,-extent,mapZ-extent,extent*2,extent*2)
 marker(m,0,0,'#ff9a36',course?.68:1.32)
 for(const o of others.values())marker(m,o.X,o.Z,'#52e2ff',1.12)
 for(const ghost of trials.ghosts)marker(m,ghost.x,ghost.z,'#a9e8ff',1)
 if(!trials.active)for(const {course:c,gates:[g]} of events)if(c===course)marker(m,g.x,g.z,'#ff893e',1)
 if(trials.next)marker(m,trials.next.x,trials.next.z,'#fff6e6',1.4)
 m.restore();vehicleArrow(m,160,160,0)
 m.font='bold 21px sans-serif';m.fillText('N',152+sin(a)*130,167-cos(a)*130)
 if(atlas.open)drawMap()
}

const lookTarget=new V(),stuntSpot=new V()
let stuntView=0
let lastHud=-Infinity,last=performance.now(),cameraHeight=sim.p.y
const hints=document.querySelector('nav'),keyboardHints=hints.innerHTML
let activePad=null,previous=[],menuStick=0
function flightHelp(){
 return activePad===null?'W/S fly · A/D turn · Z/X strafe · Space/Shift altitude · Q/F winch · T magnet · C view':'LS fly · RS turn · RT/LT altitude · D-pad ↑↓ winch · X magnet · Y view'
}
function flightUI(){
 const air=selection===2
 $('collective').hidden=!air
 $('drift').hidden=selection!==3
 $('garageBtn').textContent=air?'Flight':'Garage'
 $('gear').textContent=air?'H1':low?'4L':'4H'
 $('gear').title=air?'Toggle magnet':'Shift range (G)'
 if(selection===3)hints.textContent='APEX 27  ·  Steer + brake to drift  ·  Space / Xbox A  ·  Hold throttle to carry it'
 else if(air)hints.textContent=flightHelp()
 else hints.innerHTML=activePad===null?keyboardHints:'RT / LT drive · A brake · X shift · Y camera · B recover'
}
flightUI()
function axis(value,dead=.13){
 return Math.sign(value)*max(0,(abs(value)-dead)/(1-dead))
}
const seats=localPlayers(resize,()=>revision>=0&&!home.active&&!garage.openNow&&!panel.open&&!atlas.open&&!$('performancePanel').open,key,()=>{keys={}},()=>selection===2||challenge.visible)
function controller(dt){
 let pads=[]
 try{pads=Array.from(navigator.getGamepads?.()||[]).filter(g=>g?.connected!==false&&g?.mapping==='standard')}
 catch{/* Browsers may deny access in an embedded preview. */}
 const pad=seats.select(pads,activePad)
 if((pad?.index??null)!==activePad){
   activePad=pad?.index??null
   previous=guest&&pad?pad.buttons.map(b=>b.pressed):[];menuStick=0
   hints.innerHTML=pad?'<kbd>RT / LT</kbd> Drive <kbd>A</kbd> Brake <kbd>X</kbd> Shift <kbd>Y</kbd> Camera <kbd>B</kbd> Recover <kbd>☰</kbd> Menu':keyboardHints
   if(selection>=2)flightUI()
   document.body.classList.toggle('controller',!!pad)
 }
 if(!pad||!seats.focused())return {}
 const down=pad.buttons.map(b=>b.pressed)
 const hit=i=>down[i]&&!previous[i]
 if(down.some((pressed,i)=>pressed&&!previous[i]))sound.unlock()
 const stick=abs(pad.axes[1])>.65?Math.sign(pad.axes[1]):0
 const move=hit(13)||hit(15)?1:hit(12)||hit(14)?-1:stick!==menuStick?stick:0
 menuStick=stick
 let result={}
 if($('performancePanel').open){
   const choices=Array.from($('performancePanel').querySelectorAll('button,select')).filter(b=>b.getClientRects().length)
   const active=document.activeElement
   if(hit(1)||hit(9))$('performancePanel').close()
   else if(active===$('perfRoute')&&(hit(14)||hit(15))){
     active.selectedIndex=(active.selectedIndex+(hit(14)?-1:1)+active.length)%active.length
   }else if(move)choices[(choices.indexOf(active)+move+choices.length)%choices.length].focus()
   else if(hit(0)&&choices.includes(active))active.click()
 }else if(home.active)home.pad(hit,move)
 else if(garage.openNow)garage.pad(hit,pad.axes,dt)
 else if(atlas.open){
   if(hit(1)||hit(8)||hit(9)||hit(0))atlas.close()
 }else if(hit(8))toggleMap()
 else if(panel.open){
   const choices=Array.from(panel.querySelectorAll('button:enabled:not([hidden])')).filter(b=>b.getClientRects().length)
   if(hit(1)||hit(9))panel.close()
   else if(move){
     const index=choices.indexOf(document.activeElement)
     choices[(index+move+choices.length)%choices.length].focus()
   }else if(hit(0)&&choices.includes(document.activeElement))document.activeElement.click()
 }else if(hit(9))show('TRAIL MENU')
 else if(hit(5))openGarage()
 else{
   if(hit(15))rescueMenu()
   if(hit(2)&&!challenge.accept())shift()
   if(hit(3))view=(view+1)%3
   if(hit(1))recover()
   if(hit(11))orbit=0
   if(hit(14)&&trials.active)startTrial()
   const look=axis(pad.axes[2]||0,.17)
   orbit-=look*dt*3
   const throttle=axis(pad.buttons[7].value-pad.buttons[6].value,.035)
   if(selection===2)result={lift:throttle,gas:axis(-pad.axes[1]),strafe:axis(pad.axes[0]),steering:-look,reel:Number(!!down[13])-Number(!!down[12])}
   else result={reel:Number(!!down[13])-Number(!!down[12]),gas:throttle*(down[4]?.35:1),steering:axis(-pad.axes[0]),pitch:axis(pad.axes[1]||0),brake:down[0],look}
 }
 previous=down
 return result
}
// Close-focus trail camera. Reuse multisampled depth for soft contact shading.
const trailTarget=new T.WebGLRenderTarget(1,1,{
   samples:Math.min(4,gl.capabilities.maxSamples),depthTexture:new T.DepthTexture(1,1),
   colorSpace:T.SRGBColorSpace
 })
const trailCamera=(()=>{
 const size=new T.Vector2()
 const target=trailTarget
 const uniforms={photo:{value:target.texture},depthMap:{value:target.depthTexture},size:{value:size},
  focus:{value:4},aperture:{value:0},nearFar:{value:new T.Vector2(cam.near,cam.far)}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 tex;
   uniform sampler2D photo,depthMap;
   uniform vec2 size,nearFar;
   uniform float focus,aperture;
   float depthAt(vec2 uv){
     float z=texture2D(depthMap,uv).r;
     return nearFar.x*nearFar.y/mix(nearFar.y,nearFar.x,z);
   }
   float horizon(float dz,float r){
     return clamp(dz/r,-1.,1.)*(1.-smoothstep(.16,.55,abs(dz)));
   }
   void main(){
     float depth=depthAt(tex);
     vec3 color=texture2D(photo,tex).rgb;
     float coc=smoothstep(1.7,8.,depth-focus)*aperture;
     float occ=0.;
     vec2 ray=vec2(.885,.465);
     for(int i=0;i<10;i++){
       ray=mat2(-.737,.676,-.676,-.737)*ray;
       float t=(float(i)+.5)/10.;
       if(depth<focus+3.){
         float r=.014+.22*t*t;
         vec2 off=ray*r*size.y/(size*depth);
         float a=horizon(depth-depthAt(tex+off),r);
         float b=horizon(depth-depthAt(tex-off),r);
         occ+=max(0.,a+b-.085);
       }
       if(coc>.01){
         vec2 uv=tex+ray*sqrt(t)*coc/size;
         color+=texture2D(photo,uv).rgb;
       }
     }
     if(coc>.01)color/=11.;
     color*=1.-min(.68,occ*.086);
     color*=1.0-.23*dot(tex-.5,tex-.5);
     color=pow(color,vec3(1.065))*1.045;
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`
 }))
 const camera=new T.Camera()
 quad.frustumCulled=false
 function render(distance,close){
  if(laptop){gl.render(scene,cam);return}
  gl.getDrawingBufferSize(size)
  target.setSize(size.x,size.y)
  uniforms.focus.value=distance
  uniforms.aperture.value=(close?6.5:course?1.7:.8)*size.y/800
  gl.setRenderTarget(target)
  gl.render(scene,cam)
  gl.setRenderTarget(null)
  gl.render(quad,camera)
 }
 render.compile=()=>gl.compileAsync(quad,camera)
 return render
})()
function keepCameraInside(){
 if(course!==2)return
 const w=roomWidth/2-1.4,d=roomDepth/2-1.4
 cam.position.x=max(-w,min(w,cam.position.x))
 cam.position.z=max(-d,min(d,cam.position.z))
}
let stats
const groundPeers=[]
function beginRun(){
 if(joining||revision<0)return false
 if(run==='split'){
   if(!guest&&!window.localSeat.active){seats.join(null);return false}
   if(others.size===0)return false
   if(guest&&!parent.benchmarkStarted)return false
   if(!guest)window.benchmarkStarted=true
 }
 teleport(autoDriver.start)
 running=true;stats.reset()
 return true
}
function frame(now){
 // Garage frames return before driving. Keep scheduling input and renders
 // even when the preview is clean or the garage closes between frames.
 requestAnimationFrame(frame)
 let dt=min(.1,(now-last)/1000);last=now
 let gas=+(keys.w||keys.arrowup||false)-(keys.s||keys.arrowdown||false)
 let steering=+(keys.a||keys.arrowleft||false)-(keys.d||keys.arrowright||false)
 if(finished)return
 if(run&&(document.hidden||joining||!running&&!beginRun())){stats.pause();return}
 if($('performancePanel').open){keys={};stats.pause()}
 const input=run?{}:controller(dt)
 if(garage.openNow){
   sound.update(sim,low,course,dt,0,true)
   stats.pause();garage.render();return
 }
 adaptResolution(now)
 if(selection!==2&&keys.shift)gas*=.35
 gas=gas||input.gas||0
 steering=steering||touchWheel.value||input.steering||0
 // Pull back (LS down / Down arrow / wheel down) raises the nose in air.
 let airPitch=panel.open||atlas.open||home.active?0:
   Number(!!keys.arrowdown)-Number(!!keys.arrowup)||touchWheel.pitch||input.pitch||0
 // Left and right on the same stick tilt the car sideways in air.
 const airRoll=run||panel.open||atlas.open||home.active?0:steering
 let brake=keys[' ']||input.brake
 if(panel.open||atlas.open||$('performancePanel').open)gas=0
 const touring=home.active
 if(touring){
   const auto=tour(dt,now)
   airPitch=auto.airPitch||0;gas=auto.gas;steering=auto.steering;brake=!!auto.brake
   view=2
 }

 rescue.update(scene,sim,dt,panel.open||atlas.open?0:input.reel||Number(!!keys.f)-Number(!!keys.q))
 groundPeers.length=0
 if(!joining)for(const peer of others.values())if(!peer.fly)groundPeers.push(peer)
 const stepStart=performance.now()
 let impact=0
 accumulator+=dt
 while(accumulator+1e-10>=STEP){
   accumulator-=STEP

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
   if(selection===2){
     const paused=panel.open||atlas.open
     const lift=Number(!!keys[' '])-Number(!!keys.shift)||input.lift||0
     const strafe=Number(!!keys.x)-Number(!!keys.z)||input.strafe||0
     fly(sim,STEP,gas,paused?0:steering,paused?0:lift,paused?0:strafe,rescue.loaded)
     sim.steer=terrainHeight(sim.p.x,sim.p.z)
   }else if(course===2&&stunts.step(sim,panel.open||atlas.open?0:gas,STEP)){
     // The loop rail carries the car this step.
   }else{
   supportOnRigs(sim,groundPeers)
   rescue.pull(sim,STEP)
   sim.freewheel=rescue.towed&&!gas&&!brake

   sim.step(gas,steering,brake||panel.open||atlas.open,low,undefined,airPitch,airRoll)
   if(!Number.isFinite(sim.p.lengthSq()+sim.v.lengthSq()+sim.q.lengthSq()+sim.omega.lengthSq())){
     recover();break
   }
   if(course===3){
     const display=recorder.step(sim)
     if(display)$('labHud').textContent=display
   }
   if(course===1)bumpProps(sim,rescue.live)
   else if(course===2)guard(sim,STEP)
   }
   level=sim.p.y
   for(const [uid,o] of others){
     const b=o.proxy
     advancePeer(b,STEP)
     if(!joining&&!o.fly&&selection!==2&&collideRigs(sim,b,id<uid?1:-1)&&!b.guard)b.guard=networkLead+.04
   }
   impact=max(impact,hypot(vx-sim.v.x,vz-sim.v.z)-.16)
   for(const w of sim.wheels)impact=max(impact,(w.load-9)*.10)
   x=sim.p.x;z=sim.p.z;a=sim.yaw;speed=sim.v.length()
   trials.step(sim,rescue.attached&&(rescue.towed?'towed':'own'))
   if(run&&ticks>=90*180)break
   if(course===2?offRoom(x,z,.6):course===1?offTable(x,z,.55):max(abs(x),abs(z))>extent-3){recover();break}
 }
 const physicsMs=performance.now()-stepStart
 sound.update(sim,low,course,dt,impact,panel.open||atlas.open||touring)
 remember()
 trials.draw(sim,dt,cam.position)
 challenge.update(sim.p,!run&&!touring&&!joining&&!trials.active&&selection!==2&&!rescue.attached&&!panel.open&&!atlas.open)
 $('labHud').hidden=course!==3||selection===2||panel.open||atlas.open
 if(car.fly)car.fly(sim.p,sim.q,1,dt,sim.rotor)
 else{
 car.lamp.color.set(brake?0xff8062:0xff240d)
 pose(car,sim.p,sim.q,sim.steer,sim.wheels.map(w=>w.spin),sim.wheels.map(w=>w.length))
 rigs.get(selection).shade()
 }
 for(let o of others.values()){
 const [,,,,,steer,spin,...lengths]=o.body
 const b=o.proxy
 const near=b.p.distanceToSquared(sim.p)<25
 if(o.fly)o.fly(b.p,b.q,o.ready?min(1,dt*18):1,dt)
 else pose(o,b.p,b.q,steer,o.body.length>=45?o.body.slice(41,45):spin,lengths,o.ready&&!near?min(1,dt*14):1)
 o.ready=true
 }
 if(!input.look&&drag===null&&abs(speed)>.1)orbit*=Math.exp(-dt*3)
 if(touring)orbit=2.45+.95*sin(now*.00012)
 const inverted=sim.q.x**2+sim.q.z**2>.46
 const delta=a-heading
 if(!inverted)heading+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*17))
 const backing=sim.v.x*sin(a)+sim.v.z*cos(a)
 reverse+=(max(0,min(1,backing*.55))-reverse)*(1-Math.exp(-dt*5))
 cameraHeight+=(sim.p.y-cameraHeight)*(1-Math.exp(-dt*(sim.v.y< -2?14:9)))
 let y=cameraHeight+(selection?0:.08),dist=(selection?[5.1,8,3.88]:[5.8,8,4.42])[view]*max(1,1/cam.aspect*.83),t=heading+orbit
 if(selection===3)dist=[4.55,7.6,3.3][view]*max(1,.83/cam.aspect)
 const close=selection===1&&view===2
 const fov=close?39:55
 if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
 if(close)dist*=1.32
 if(course)dist*=1.13
 if(touring)dist*=1.3
 if(selection!==2)dist+=reverse*1.7
 cam.position.set(x+dist*sin(t),y+(close?1.49:[1.9,5,1.18][view]),z+dist*cos(t))
 keepCameraInside()
 if(course!==2){
   cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+.55)
   // Lift the chase camera over ridgelines between the lens and truck.
   for(let f=.2;f<1;f+=.1){
    const obstruction=terrainHeight(x+dist*sin(t)*f,z+dist*cos(t)*f)
    cam.position.y=max(cam.position.y,y+.25+(obstruction-y+.12)/f)
   }
 }
 const lead=close?0:2-3.2*reverse
 lookTarget.set(x-lead*sin(t),y+(close?.26:view===2?.16:selection===3?.28:course?.83:.48),z-lead*cos(t))
 // Side-on stunt camera while the loop rail carries the car.
 stuntView+=((course===2&&stunts.riding?1:0)-stuntView)*(1-Math.exp(-dt*7))
 if(stuntView>.01){
   const mid=loop.z+loop.shift/2
   cam.position.lerp(stuntSpot.set(loop.x-2,loop.y+loop.radius*.8,mid+lane+loop.radius*2.1),stuntView)
   lookTarget.lerp(stuntSpot.set(loop.x,loop.y+loop.radius*.95,mid),stuntView)
 }
 if(selection===2){
   const line=rescue.length
   const distance=[9+line*.42,4.5,13][view]
   cam.position.set(x+distance*sin(t),y+[4,9,2.5][view],z+distance*cos(t))
   keepCameraInside()
   if(course!==2)cam.position.y=max(cam.position.y,terrainHeight(cam.position.x,cam.position.z)+1)
   lookTarget.set(x,y-min(line+.7,y-terrainHeight(x,z))*.48,z)
 }
 if(course===2&&stuntView<.1){
   const pivot=stuntSpot.set(x,sim.p.y+.46,z)
   const clear=clearDistance(pivot,cam.position)
   boom=clear<boom?clear:boom+(clear-boom)*(1-Math.exp(-dt*5))
   cam.position.lerp(pivot,1-boom/max(.001,pivot.distanceTo(cam.position)))
   lookTarget.lerp(pivot,max(0,1-boom/3))
 }
 cam.lookAt(lookTarget)
 if(course)stages[course].update(dt,x,z)
 else {sun.target.position.set(x,y,z);weather.update(dt,cam,car,sim,gl.domElement.height)
 for(const batch of details){
  const {center,radius}=batch.boundingSphere
  batch.visible=center.distanceToSquared(sim.p)<(radius+(laptop?28:52))**2
 }
 }
 if(run){
   const round=v=>+v.toFixed(4)
   stats.trace.push([ticks,segment,gas,steering,+!!brake,airPitch,input.lift||0,x,sim.p.y,z,...cam.position.toArray(),...cam.quaternion.toArray()].map(round))
 }
 gl.info.reset()
 if(now-lastHud>=50||now<lastHud){hud();lastHud=now}
 if(selection||course)trailCamera(cam.position.distanceTo(sim.p),view===2);else gl.render(scene,cam)
 if(home.active||!joining)stats.ready()
 if(!home.active&&!joining&&!$('performancePanel').open){
   stats.sample(now,physicsMs,run?ticks*STEP:null)
   if(run&&ticks>=90*180){
     finished=true
     if(guest){parent.secondaryReport=stats.report();if(parent.benchmarkResult)parent.benchmarkResult.secondPlayer=parent.secondaryReport}
     stats.finish()
   }
 }else stats.pause()
}
// Compile with the actual lighting and selected vehicle before allowing input.
if(home.active)tourStart()
await paintLoading()
performance.mark('shader-start')
const shaderJobs=[gl.compileAsync(scene,cam)]
if(!laptop&&(selection||course))shaderJobs.push(trailCamera.compile())
await Promise.all(shaderJobs)
performance.measure('rc.shaders','shader-start')
gl.info.autoReset=false
stats=diagnostics(gl,()=>({network:network.report(),lab:course===3?recorder.rows:undefined,vehicle:sim.model.id,course:courses[course],preset:laptop?'Laptop':'High',
 split:guest||window.localSeat.active,viewport:[innerWidth,innerHeight,devicePixelRatio]}),run,guest)
boot.done('shaders','Ready')
boot.finish()
if(!home.active)connect()
last=performance.now()
requestAnimationFrame(frame)
if(home.active)requestAnimationFrame(()=>home.ready())

// Never speculate on geometry during a live session or in the second viewport.
const waiting=[2,0].filter(i=>jobs[i])
function prepareNext(deadline){
 if(!home.active||!waiting.length)return
 if(!document.hidden){
   const budget=deadline?Math.min(5,deadline.timeRemaining()):4
   if(budget>1&&prepareCourse(waiting[0],budget))waiting.shift()
 }
 if(waiting.length)setTimeout(scheduleNext,document.hidden?1000:16)
}
function scheduleNext(){
 if(window.requestIdleCallback)requestIdleCallback(prepareNext,{timeout:500})
 else prepareNext()
}
if(home.active)setTimeout(scheduleNext,2500)
