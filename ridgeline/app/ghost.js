// Time trial HUD, start line and ghost car. Rules and storage are in trials.js.
import * as T from './node_modules/three/build/three.module.js'
import {circuits,Lap,loadBest,loadFastest,saveBest,ghostAt,clock,gap,RATE} from './trials.js'
const $=id=>document.getElementById(id)
const shell=()=>new T.MeshLambertMaterial({color:0x7fdcff,emissive:0x1c7fb8,transparent:true,opacity:.34})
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
export function createTrials({storage,vehicles,dt,build,fit,pose,start}){
 const hud=$('trial'),label=document.querySelector('header .center small'),free=label.textContent
 const position=new T.Vector3(),rotation=new T.Quaternion(),forward=new T.Vector3(),spin=[0,0,0,0]
 // One ghost per vehicle, kept between attempts so a retry is instant.
 const ghosts=new Map()
 let lap=null,course=0,best=null,car=null,ghost=null,material=null,flash=0
 // Free roam: the quickest lap on this course drives round and round.
 let fastest=null,world=null,clockTime=0
 const line=checker()
 line.receiveShadow=true
 function say(text,tone='',seconds=0){
   $('trialNote').textContent=text
   $('trialNote').dataset.tone=tone
   flash=seconds
 }
 function idle(){
   if(!lap.running)say('Cross the line to start')
   else if(lap.missed)say('Missed a checkpoint. Go back or retry','bad')
   else say('')
 }
 function record(){
   $('trialBest').textContent=best?'BEST '+clock(best.time):'NO BEST YET'
 }
 function removeGhost(){
   ghost?.p.removeFromParent()
   ghost=null
 }
 // The ghost wears the parts that set the lap, in one translucent material.
 function dress(scene,id,best){
   removeGhost()
   if(!best?.rows)return
   ghost=ghosts.get(id)
   if(!ghost){
     const rig=build(scene,id,best.build)
     ghost={rig,p:rig.p,build:best.build}
     ghosts.set(id,ghost)
   }else if(ghost.build.some((n,i)=>n!==best.build[i])){
     fit(ghost.rig,id,best.build)
     ghost.build=best.build
   }
   material??=shell()
   ghost.p.traverse(o=>{
     if(!o.isMesh)return
     o.material=material
     o.castShadow=o.receiveShadow=false
   })
   ghost.p.visible=false
   scene.add(ghost.p)
 }
 function begin(index,sim,scene){
   exit(false)
   course=index;car=sim
   lap=new Lap(circuits[index],dt)
   best=loadBest(localStorage,storage,course,sim.model.id)
   dress(scene,sim.model.id,best)
   hud.hidden=false
   label.textContent='TIME TRIAL'
   record();idle()
   start(lap.circuit.start)
 }
 function exit(resume=true){
   if(!lap)return
   lap=null
   removeGhost()
   hud.hidden=true
   label.textContent=free
   if(resume)refresh()
 }
 function refresh(){
   if(lap||!world)return
   const {time}=fastest??{}
   fastest=loadFastest(localStorage,world.index,vehicles)
   if(fastest?.time!==time)clockTime=0
   dress(world.scene,fastest?.vehicle,fastest)
 }
 // Call once a course is on screen.
 function roam(index,scene,ground){
   exit(false)
   world={index,scene}
   line.removeFromParent()
   // Playroom already has a painted start line.
   if(index===1){
     const gate=circuits[index].gates[0]
     line.scale.set(7.4,1,.8)
     line.rotation.y=Math.atan2(-gate.dx,-gate.dz)
     line.position.set(gate.x,ground(gate.x,gate.z)+.015,gate.z)
     scene.add(line)
   }
   refresh()
 }
 // The other split-screen seat, or another tab, saved a lap.
 addEventListener('storage',e=>{if(e.key?.includes('trial:'))refresh()})
 // Any teleport other than a recovery ends the lap.
 function moved(recovered){
   if(!lap)return
   if(recovered)lap.jump()
   else{lap.void();lap.jump();idle()}
 }
 function step(sim,cable,scene){
   if(!lap)return
   if(cable){
     if(lap.running){lap.void();say('Lap cancelled: cable attached','bad',3)}
     lap.jump()
     return
   }
   const event=lap.step(sim)
   if(event==='start'){spin.fill(0);say('')}
   else if(event==='missed')idle()
   else if(event==='split'){
     const i=lap.splits.length-1
     if(best){
       const delta=lap.splits[i]-best.splits[i]
       say(gap(delta),delta<0?'good':'bad',2.5)
     }else idle()
   }else if(event==='finish'){
     spin.fill(0)
     const {finished}=lap,old=best
     if(!old||finished.time<old.time){
       best={...finished,build:[...sim.model.settings]}
       const kept=saveBest(localStorage,storage,course,sim.model.id,best)
       say((old?'New best '+clock(best.time)+' ('+gap(best.time-old.time)+')':'First lap '+clock(best.time))+(kept?'':' · not saved, browser storage is full'),'good',6)
       record();dress(scene,sim.model.id,best)
     }else say('Lap '+clock(finished.time)+' ('+gap(finished.time-old.time)+')','bad',6)
   }
 }
 function draw(sim,elapsed,eye){
   if(lap){
     $('trialTime').textContent=clock(lap.time)
     if(flash>0&&(flash-=elapsed)<=0)idle()
   }
   if(!ghost)return
   if(!lap)clockTime=(clockTime+elapsed)%fastest.time
   const row=!lap?ghostAt(fastest.rows,Math.min(clockTime,(fastest.rows.length-1.01)/RATE)):lap.running?ghostAt(best.rows,lap.time):null
   ghost.p.visible=!!row
   if(!row)return
   position.set(row[0],row[1],row[2])
   rotation.set(row[3],row[4],row[5],row[6])
   const travel=forward.set(0,0,-1).applyQuaternion(rotation).dot(ghost.p.position.sub(position))
   if(Math.abs(travel)<3)spin.fill((spin[0]+travel/ghost.rig.model.radius)%(2*Math.PI))
   pose(ghost.rig,position,rotation,row[7],spin,row.slice(8))
   // Fade when it would cover the player's car or fill the camera.
   const clear=Math.min((position.distanceTo(sim.p)-.6)/3,(position.distanceTo(eye)-4.5)/3)
   material.opacity=.42*Math.min(1,clear)
   ghost.p.visible=clear>.05
 }
 return {begin,exit,moved,step,draw,roam,
   get ghost(){return ghost?.p.visible?ghost.p.position:null},get fastest(){return fastest},
   best:(index,vehicle)=>loadBest(localStorage,storage,index,vehicle),
   get active(){return !!lap},get next(){return lap?.running?lap.circuit.gates[lap.next%lap.circuit.gates.length]:null}}
}
