// Trial HUD, start line and ghost cars. Rules and storage are in trials.js.
import * as T from './node_modules/three/build/three.module.js'
import {events,eligible,Lap,Watch,restart,FAULT,medalOf,goalOf,paceOf,loadBest,saveBest,outdated,ghostAt,clock,gap,RATE} from './trials.js'
import {createGates} from './gates.js'
import {createCheckpoints} from './checkpoints.js'
import {view as ownView} from './split.js'
import {byCourse} from './stages.js'
import {onRamp} from './megaramp.js'
import {offTable} from './tabletop.js'
import {counts} from './tuning.js'
import {createHoops} from './airfield.js'
import {Rush} from './airrace.js'
import {facts,stub} from './cards.js'
import {outline} from './props.js'
const $=id=>document.getElementById(id)
// Blue is your own best run. Gold is the fastest anyone has driven.
const shell=gold=>new T.MeshLambertMaterial({color:gold?0xffd060:0x7fdcff,emissive:gold?0xb06a10:0x1c7fb8,transparent:true,opacity:.34})
function checker(){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=32
 const c=canvas.getContext('2d')
 for(let i=0;i<16;i++)for(let j=0;j<2;j++){
   c.fillStyle=(i+j)%2?'#111820':'#fff6e6'
   c.fillRect(i*16,j*16,16,16)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
   new T.MeshStandardMaterial({map,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
}
// Ghosts further away than this are not drawn.
const RANGE=60
// Key of your own ghost. The record ghosts use their event's id.
const OWN='own'
const FAULTS={rolled:'Rolled over',fell:'Fell off',left:'Off the course',reset:'Back to the checkpoint'}
const faultsOf=n=>n===1?'1 fault':n+' faults'
// What the finish says about a new best, by where it ended up.
const REFUSED='Saved here, but the leaderboard refused it. Reload the page before the next run'
const SAVED={shared:'Time saved',slower:'Time saved. You are faster in another vehicle, and that one is on the leaderboard',device:'Time saved on this device',later:['Saved here. The server does not answer, so the leaderboard gets it later',true],refused:[REFUSED,true]}
const LOST={...SAVED,shared:['On the leaderboard, but this browser is full and could not keep it',true],...Object.fromEntries(['slower','device','later','refused'].map(k=>[k,['Not saved: the storage of this browser is full',true]]))}
export function createTrials({storage,times,dt,build,fit,pose,start,applause,finished:told=()=>{}}){
 const hud=$('trial'),label=$('mode'),free=label.textContent
 const position=new T.Vector3(),rotation=new T.Quaternion(),forward=new T.Vector3()
 // Rigs are kept per event and vehicle, so a retry is instant.
 const rigs=new Map(),gates=createGates(),signs=createCheckpoints(),hoops=createHoops()
 let rings=null,flown=1,rush=null
 let lap=null,event=null,best=null,watch=null,flash=0
 // Free roam: the quickest run of each event on this course, on repeat.
 let world=null
 // What to try after this one: the next trial here still short of Gold.
 let offer=null
 const fastest=new Map(),ghosts=new Map()
 const line=checker()
 line.receiveShadow=true
 function say(text,tone='',seconds=0){
   $('trialNote').textContent=text
   $('trialNote').dataset.tone=tone
   flash=seconds
 }
 function idle(){
   if(lap.done)say(offer?'':'Retry to go again')
   else if(!lap.running)say(event.ring?'Take off to start':event.offroad?'Drive through the flags to start':'Cross the line to start')
   else if(lap.missed)say((event.ring?'Missed a ring. ':'Missed a checkpoint. ')+resetKey()+' to go back to the last one','bad')
   else say('')
 }
 // The button that returns to the last checkpoint, for this seat's controls.
 function resetKey(){
   const {classList}=document.body
   return classList.contains('controller')?'Press B':classList.contains('touch')?'Tap the round arrow':'Press '+(classList.contains('keyed')?'Backspace':storage?'B':'R')
 }
 let vehicleId=''
 // Under the medal: whether the time was kept, and where.
 function saved(text=''){
   const [line,bad]=[].concat(text),box=$('medalSaved')
   if(event.offroad){box.textContent=line;box.dataset.tone=bad?'bad':''}
   else if(bad)say(line,'bad',8)
 }
 function record(){
   const old=!best&&outdated(localStorage,storage,event.id,vehicleId),known=[best?'Best '+clock(best.time):old?'New layout, old best '+clock(old):'No best yet'],last=event.gates.length-1
   if(best&&event.offroad)known.push(medalOf(event,best))
   const lead=times.lead(event.id);if(lead)known.push(lead)
   // Lined up at the start, the medal to go for.
   const goal=event.offroad&&!lap.running&&!lap.done&&goalOf(event,best)
   if(goal)known.push(goal[0]+' '+Math.floor(goal[1]/60)+':'+String(goal[1]%60).padStart(2,'0'))
   if(lap.running)known.push(Math.min(lap.next-1,last)+'/'+last)
   if(event.offroad&&(lap.running||lap.done))known.push(faultsOf(lap.faults))
   facts($('trialBest'),known)
 }
 const goalText=goal=>goal?goal[0]+' is '+Math.floor(goal[1]/60)+':'+String(goal[1]%60).padStart(2,'0')+(goal[0]==='Platinum'?' without a fault':''):'Nothing left to win here'
 function award(medal,{id:vehicle,body}){
   const here=events.filter(e=>e.offroad&&e.course===event.course&&eligible(e,body)),i=here.indexOf(event)
   offer=[...here.slice(i+1),...here.slice(0,i)].find(e=>{const run=loadBest(localStorage,storage,e.id,vehicle);return !run||!['Gold','Platinum'].includes(medalOf(e,run))})??null
   $('trialMedal').dataset.medal=medal.toLowerCase();stub($('medalStub'),medal.toLowerCase());$('trialMedal').hidden=false
   $('medalName').textContent=medal;$('medalGoal').textContent=goalText(goalOf(event,best))
   $('trialNext').hidden=!offer;$('trialNextKey').textContent=document.body.classList.contains('keyed')?'/':'X';$('trialNextName').textContent=offer?.name??''
 }
 function removeGhost(id){
   ghosts.get(id)?.p?.removeFromParent()
   ghosts.delete(id)
 }
 function dress(id,vehicle,run){
   removeGhost(id)
   if(run?.rows)ghosts.set(id,{vehicle,build:run.build,rows:run.rows,best:run.time,time:0})
 }
 // A ghost wears the parts that set the run, in one translucent material. Its
 // model is built when it first comes near, because a course can hold many.
 function appear(id,run){
   const {vehicle}=run,key=(id===OWN?OWN+event.id:id)+':'+vehicle
   let ghost=rigs.get(key)
   if(!ghost){
     const rig=build(world.scene,vehicle,run.build)
     ghost={rig,p:rig.p,material:shell(id!==OWN),spin:[0,0,0,0]}
     rigs.set(key,ghost)
   }else if(ghost.build.some((n,i)=>n!==run.build[i]))fit(ghost.rig,vehicle,run.build)
   ghost.build=run.build
   Object.assign(run,{rig:ghost.rig,p:ghost.p,material:ghost.material,spin:ghost.spin})
   ghost.p.traverse(o=>{
     if(!o.isMesh)return
     o.material=ghost.material
     o.castShadow=o.receiveShadow=false
   })
   world.scene.add(ghost.p)
 }
 function begin(next,sim){
   exit()
   event=next
   lap=new Lap(event,dt,{ground:world?.ground,box:car=>outline(car.model)});watch=event.offroad?new Watch(event):null;byCourse[event.course]?.reset();rush=event.ring?new Rush(event):null
   best=loadBest(localStorage,storage,event.id,sim.model.id)
   vehicleId=sim.model.id
   dress(OWN,sim.model.id,best)
   hud.hidden=false
   label.textContent=event.offroad?(event.name+' · '+event.grade).toUpperCase():event.ring?'RING TRIAL':'TIME TRIAL'
   record();idle()
   start(event)
 }
 function exit(){
   if(!lap)return
   lap=event=rush=watch=offer=null;$('trialMedal').hidden=true
   gates.rest();signs.hide()
   removeGhost(OWN)
   hud.hidden=true;occupy(false)
   label.textContent=free
 }
 async function refresh(id){
   const run=times.fastest(id)
   fastest.set(id,run)
   // Someone saved a slower run. Leave the ghost driving.
   if(run&&ghosts.get(id)?.best===run.time)return
   const rows=run&&await times.rows(id,run)
   if(fastest.get(id)===run)dress(id,run?.vehicle,run&&{...run,rows})
 }
 // The boards changed, here or on the server.
 function update(){
   for(const id of fastest.keys())refresh(id)
   if(lap)record()
 }
 // While a run is timed or its result shows, an update of the page waits.
 function occupy(on){
   if((hud.dataset.busy==='1')===on)return
   hud.dataset.busy=on?'1':''
   if(!on)window.checkBuild?.()
 }
 // Call once a course is on screen. A race has the start line but no ghosts.
 function roam(course,scene,ground,racing=false){
   exit()
   for(const id of [...ghosts.keys()])removeGhost(id)
   world={scene,ground}
   if(applause){applause.clear();scene.add(applause.object)}
   const here=events.filter(e=>e.course===course)
   rings=here.find(e=>e.ring);hoops.show(scene,null)
   signs.show(scene,ground);gates.roam(racing?[]:here.filter(e=>e.offroad),scene,ground)
   line.removeFromParent()
   // Playroom already has a painted start line.
   if(course<2||course===4){
     const gate=here[0].gates[0]
     line.scale.set(course?7.4:10,1,.8)
     line.rotation.y=Math.atan2(-gate.dx,-gate.dz)
     line.position.set(gate.x,ground(gate.x,gate.z)+(course?.015:.03),gate.z)
     scene.add(line)
   }
   fastest.clear()
   if(!racing)for(const {id} of here)refresh(id)
 }
 // The other split-screen seat, or another tab, saved a run.
 addEventListener('storage',e=>{
   const id=e.key?.match(/^(?:p[2-4]:)?trial:([^:]+):/)?.[1]
   if(id)for(const known of fastest.keys())if(String(known)===id)refresh(known)
 })
 // Any teleport other than a recovery ends the run.
 function moved(recovered){
   if(!lap)return
   if(!recovered&&!lap.done){lap.void();idle()}
   // A plane flies on from before the ring it missed, and the next miss is told again.
   if(recovered&&event.ring&&lap.missed){lap.missed=false;idle()}
   lap.jump();rush?.clear()
 }
 // Where the last checkpoint puts a driver back, or null outside a trial run.
 // In an offroad trial it costs a fault, on a lap only the time it takes. The boards
 // on pivots go back to where they rest.
 function respawn(why='reset'){
   // Planes fly on from their last ring: resume() in rings.js.
   if(!lap||event.ring||lap.done)return null
   if(!lap.running)return event.start
   const i=lap.next-1,spot=restart(event,i,lap.level)
   lap.missed=false
   if(watch){
     lap.fault();applause?.fault();watch.from(i)
     byCourse[event.course].reset(event.id,event.gates[i].at)
     say(FAULTS[why]+', +'+FAULT+' s','bad',2.5)
   }else say(i?'Back to checkpoint '+i:'Back to the start line','bad',2.5)
   record()
   return {...spot,y:spot.y+.8}
 }
 // Laps in the Kitchen: only a real fall counts, down to the floor beside the course.
 const fallen=({id,fell},{x,y,z})=>id==='big-dipper'?y<-4&&!onRamp(x,z,y):fell!==undefined?y<fell:!event.tall&&y<-4&&offTable(x,z)
 // Returns where to put the driver after a fault.
 function step(sim,cable){
   if(!lap)return
   if(rush){
     const hit=rush.step(sim,dt)
     if(hit>=0){hoops.boost(hit);if(lap.running)say('Boost','good',1)}
   }
   // No winching, towing or carrying through a run.
   if(cable){
     if(lap.running){lap.void();record();say('Run cancelled: cable attached','bad',3)}
     lap.jump()
     return
   }
   const news=lap.step(sim)
   if(news&&news!=='missed')lap.passed=true
   if(news==='start'){watch?.from(0);record();say('')}
   else if(news==='missed')idle()
   else if(news==='split'){
     record()
     const i=lap.splits.length-1
     applause?.split(event.gates[i+1],i/event.gates.length)
     // Until you have a time of your own, the record is the one to chase.
     const rival=best??fastest.get(event.id)
     if(rival){
       const delta=lap.splits[i]-rival.splits[i]
       say(gap(delta),delta<0?'good':'bad',2.5)
     }else idle()
   }else if(news==='finish'){
     told(event,lap.finished)
     const {finished}=lap,old=best
     let tell=old&&event.offroad?'Your best stays '+clock(old.time):''
     const clean=event.offroad?(finished.faults?faultsOf(finished.faults):'No faults')+' · ':'',once=event.offroad||event.ring||event.once,first=once?'First run ':'First lap '
     // Laps with one of the wild garage motors are for fun only.
     if(!counts(event,sim.model.settings))say(clean+(once?'Run ':'Lap ')+clock(finished.time)+', not saved with this motor','good',6)
     else if(!old||finished.time<old.time){
       best={...finished,build:[...sim.model.settings]}
       const kept=saveBest(localStorage,storage,event.id,sim.model.id,best)
       say(clean+(old?'New best '+clock(best.time)+' ('+gap(best.time-old.time)+')':first+clock(best.time))+(kept?'':', not saved, browser storage is full'),'good',6)
       dress(OWN,sim.model.id,best)
       const run=lap,told=kept?SAVED:LOST
       tell='Saving your time'
       times.finish(event.id,{...best,vehicle:sim.model.id}).then(where=>{if(lap===run&&run.finished===finished)saved(told[where])})
     }else say(clean+(once?'Run ':'Lap ')+clock(finished.time)+' ('+gap(finished.time-old.time)+')','bad',6)
     if(event.offroad)award(medalOf(event,finished),sim.model);saved(tell)
     applause?.finish(event.gates.at(once?-1:0),event.offroad&&medalOf(event,finished),best!==old)
     record()
     return
   }
   const why=lap.running&&(watch?watch.step(sim,lap.next,dt):event.course===1&&!event.ring&&fallen(event,sim.p)&&'fell')
   if(why)return respawn(why)
 }
 // At most one new model a frame, to spread the work.
 let built=false
 function drawGhost(id,ghost,row,sim,eye){
   if(ghost.p)ghost.p.visible=false
   if(!row)return
   position.set(row[0],row[1],row[2])
   const near=position.distanceTo(sim.p)
   if(!ghost.p){
     if(near>RANGE||built)return
     built=true;appear(id,ghost)
     ghost.p.position.copy(position)
   }
   if(near>RANGE){ghost.p.position.copy(position);return}
   rotation.set(row[3],row[4],row[5],row[6])
   const travel=forward.set(0,0,-1).applyQuaternion(rotation).dot(ghost.p.position.sub(position))
   if(Math.abs(travel)<3)ghost.spin.fill((ghost.spin[0]+travel/ghost.rig.model.radius)%(2*Math.PI))
   pose(ghost.rig,position,rotation,row[7],ghost.spin,row.slice(8))
   // Fade when it would cover the player's car or fill the camera.
   const clear=Math.min((near-.6)/3,(position.distanceTo(eye)-4.5)/3)
   ghost.material.opacity=.42*Math.min(1,clear)
   ghost.p.visible=clear>.05
 }
 // Hoops show while a plane is on the course, so they can be practised freely.
 // `race` holds the hoops of a flight race in place of the trial's.
 function drawHoops(sim,elapsed,cam,race){
   if(race){
     const {track,passed,last,done,hit,own}=race
     if(track!==hoops.event){hoops.show(world.scene,track);flown=passed}
     if(passed===flown+1)hoops.pass(flown%track.gates.length)
     flown=passed
     if(hit>=0)hoops.boost(hit)
     hoops.update(elapsed,passed,own?sim:null,cam,done?0:last+1-passed)
     return
   }
   const show=rings&&sim.model.body==='plane'?rings:null
   if(show!==hoops.event)hoops.show(world.scene,show)
   if(!show)return
   const at=lap?.running?lap.next:lap?.done?Infinity:1
   if(at===flown+1||at===Infinity&&flown<Infinity)hoops.pass(at===Infinity?show.gates.length-1:flown)
   flown=at
   hoops.update(elapsed,at,lap?sim:null,cam)
 }
 // While a run is on, the medal it can still earn drains away under the clock.
 let paced=''
 function pace(){
   const box=$('trialPace'),on=!!event.offroad&&lap.running
   if(box.hidden===on)box.hidden=!on
   if(!on)return
   const {medal,left,share}=paceOf(event,lap),text=medal==='Bronze'?'Bronze at the finish':medal+', '+Math.ceil(left)+' s left'
   box.querySelector('i').style.transform='scaleX('+share.toFixed(3)+')'
   if(text===paced)return
   paced=text;box.dataset.medal=medal.toLowerCase();$('paceText').textContent=text
 }
 function draw(sim,elapsed,cam,race){
   const eye=cam.position
   drawHoops(sim,elapsed,cam,race)
   if(lap){
     occupy(lap.running)
     $('trialTime').textContent=clock(lap.total);pace()
     if(flash>0&&(flash-=elapsed)<=0)idle()
     if(event.offroad)gates.update(event,lap,elapsed)
     signs.update(event,lap,sim,cam,elapsed,ownView().width,ownView().height)
   }
   built=false;applause?.update(elapsed)
   for(const [id,ghost] of ghosts){
     // Both drive with you in a trial, unless the record is your own best.
     if(id===OWN||id===event?.id){
       const run=lap.running&&!(id!==OWN&&ghost.best===best?.time)
       drawGhost(id,ghost,run?ghostAt(ghost.rows,lap.time):null,sim,eye);continue
     }
     ghost.time=(ghost.time+elapsed)%((ghost.rows.length-1.01)/RATE)
     drawGhost(id,ghost,ghostAt(ghost.rows,ghost.time),sim,eye)
   }
 }
 // Hoops, gate pointers and ghosts first show in the middle of a drive.
 const samples=()=>[...hoops.samples(),...signs.samples(),new T.Mesh(line.geometry,shell(false))]
 return {samples,begin,exit,update,moved,respawn,step,draw,roam,bend(movers,dt){gates.bend(movers,dt);signs.bend(movers,dt)},
   best:(id,vehicle)=>loadBest(localStorage,storage,id,vehicle),outdated:(id,vehicle)=>outdated(localStorage,storage,id,vehicle),fastest:id=>fastest.get(id),
   get ghosts(){return [...ghosts.values()].filter(g=>g.p?.visible).map(g=>g.p.position)},
   get flown(){return lap?.running?lap.next:0},get event(){return event},get active(){return !!lap},
   // An offroad trial, in the trail gears.
   get rough(){return !!lap&&!!event.offroad},
   // Where the driver may go on to from the finish.
   get offer(){return lap?.done?offer:null},
   // For the map: every checkpoint, and which comes next.
   get way(){return lap&&!lap.done?{gates:event.gates,next:(lap.running?lap.next:event.ring?Math.max(1,lap.next):lap.next)%event.gates.length}:null},
   get next(){
     if(!lap||lap.done||!lap.running&&!event.offroad&&!event.ring&&!event.once)return null
     return event.gates[(lap.running?lap.next:event.ring?1:0)%event.gates.length]
   }}
}
