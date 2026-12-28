// The thread that drives the computer cars of every race room. See crew.js.
import {parentPort} from 'node:worker_threads'
import {STEP} from './physics.js'
import {createField,ground} from './bots.js'
import {stamp} from './clock.js'
import {createSquad,warmSky} from './pilots.js'
const {floor,max,min}=Math
// Share of one processor core that all computer drivers together may use. A slow
// server gets smaller fields instead of slow motion.
const SHARE=.5
const fields=new Map()
// Tries the race out for a moment, and keeps as many drivers as fit.
const open=race=>race.air?createSquad(race):createField(race)
function afford(race){
 const {bots}=race
 const trial=open(race);trial.go()
 for(let i=0;i<270;i++)trial.step()
 const start=performance.now()
 for(let i=0;i<90;i++)trial.step()
 const cost=(performance.now()-start)/1000/90/STEP/bots.length
 const busy=[...fields.values()].reduce((n,f)=>n+f.field.field.length,0)
 const seats=max(0,min(bots.length,floor(SHARE/cost)-busy)),n=bots.length
 return bots.filter((_,i)=>floor((i+1)*seats/n)>floor(i*seats/n))
}
parentPort.on('message',m=>{
 if(m.warm!==undefined)(m.air?warmSky:ground)(m.warm)
 else if(m.load){
   fields.delete(m.room)
   const bots=afford(m.load),field=open({...m.load,bots})
   for(let i=0;i<120;i++)field.step()
   fields.set(m.room,{run:m.run,field,last:Date.now(),at:null})
   parentPort.postMessage({room:m.room,run:m.run,ready:bots.map(b=>b.id),rows:field.rows(stamp(Date.now()))})
 }else if(m.stop)fields.delete(m.room)
 else{
   const f=fields.get(m.room)
   if(!f)return
   if(m.go)f.at=m.go
   else if(m.drop)f.field.drop(m.drop)
   else if(m.fx)f.field.items(m.fx,m.drops,m.giants,m.cogs,m.roam)
   else f.field.hear(m.cars,m.gates,Date.now())
 }
})
setInterval(()=>{
 const now=Date.now()
 for(const [room,f] of fields){
   // After a hiccup, catch up over a few rounds.
   let steps=min(70,floor((now-f.last)/1000/STEP))
   if(now-f.last>2000)f.last=now-steps*STEP*1000
   for(;steps>0;steps--){
     f.last+=STEP*1000
     if(f.at!==null&&f.last>=f.at){f.at=null;f.field.go()}
     f.field.step()
   }
   parentPort.postMessage({room,run:f.run,rows:f.field.rows(stamp(f.last)),looks:f.field.looks?.(),gates:f.field.news()})
 }
},33)
