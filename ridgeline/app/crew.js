// Computer drivers for race rooms, on the server. Picks who drives, and talks to
// the one thread that drives for every room (botthread.js), so their physics
// never holds up the players' connections.
import {Worker} from 'node:worker_threads'
import {clean,slots,options} from './tuning.js'
import {randomSetup} from './raceparts.js'

export const NAMES=['Pinion','Servo','Dusty','Spur','Gizmo','Rusty','Sprocket','Turbo','Biscuit','Fender','Ziptie','Pogo','Marble','Bodge','Clutch','Noodle']
const PAINT=slots.findIndex(([key])=>key==='paint'),PAINTS=options[PAINT].length
// Cars that nobody in the room uses come first, each in its own color.
export function recruit(count,cars,taken,random=Math.random){
 const shuffle=list=>list.map(v=>[random(),v]).sort((a,b)=>a[0]-b[0]).map(r=>r[1])
 const names=shuffle(NAMES.filter(n=>!taken.names.includes(n))),paints=shuffle([...Array(PAINTS).keys()])
 const use=new Map(shuffle(cars).map(car=>[car,taken.cars.filter(c=>c===car).length]))
 return Array.from({length:count},(_,i)=>{
   const car=[...use].sort((a,b)=>a[1]-b[1])[0][0]
   use.set(car,use.get(car)+1)
   // Spread from the slowest to the quickest, so there is always somebody near.
   const paint=paints[i%PAINTS]
   // Parts on a computer driver are for show. It drives the stock car its lines were made for.
   return {name:names[i],car,skill:count>1?i/(count-1):.5,settings:clean(slots.map((_,k)=>k===PAINT?paint:0)),setup:[paint,...randomSetup(random).slice(1)]}
 })
}

// ---- The thread --------------------------------------------------------------------
let worker=null
const rooms=new Map()
function hire(){
 if(worker)return worker
 const mine=worker=new Worker(new URL('./botthread.js',import.meta.url))
 const lost=e=>{
   if(worker!==mine)return
   if(e instanceof Error)console.error('Computer drivers stopped',e)
   worker=null
   for(const on of rooms.values())on.fail()
 }
 mine.on('message',({room,...news})=>rooms.get(room)?.hear(news))
 mine.on('error',lost);mine.on('exit',lost)
 return mine
}
let serial=0
// `on` gets ready(ids), rows(rows), gates([[id,gate,ms]]) and fail().
export function createCrew(on){
 const room=++serial
 let run=0
 const tell=packet=>hire().postMessage({room,run,...packet})
 rooms.set(room,{fail:on.fail,hear(news){
   if(news.run!==run)return
   if(news.ready)on.ready(news.ready)
   if(news.rows)on.rows(news.rows,news.looks)
   if(news.gates?.length)on.gates(news.gates)
 }})
 return {
   // Builds a course ahead of time.
   warm:(course,air=false)=>tell({warm:course,air}),
   load(race){run++;tell({load:race})},
   go:at=>tell({go:at}),
   // Effects of race items by driver, what lies on the road, who is huge, cogs, and
   // how long whatever crosses the road by itself has been on its way.
   items:(fx,drops,giants,cogs,roam)=>tell({fx,drops,giants,cogs,roam}),
   hear:(rows,gates)=>tell({cars:rows,gates}),
   // A player takes this one's place.
   drop:id=>tell({drop:id}),
   stop(){run++;if(worker)tell({stop:true})},
   close(){
     rooms.delete(room)
     if(!rooms.size&&worker){const old=worker;worker=null;old.terminate()}
     else worker?.postMessage({room,stop:true})
   }}
}
