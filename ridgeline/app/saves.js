// What an account keeps from a device: builds, best times and a few settings.
// Graphics, volume and text size belong to the device and stay there. Shared by
// the browser and the server. No DOM imports.
import {events} from './trials.js'
import {KEY as nuts,joined} from './treasure.js'
export const MAX_SAVES=600,MAX_VALUE=4096,MAX_SAVE=600000
const single=['driverId','rig','ridgeline.speedUnit','autoGas','edgeHelp','rumble','raceMusic','raceBots','weather','lightning',nuts]
export const kept=key=>single.includes(key)||/^(paint|build|diffs|race|trial|garage:old|garage:v1):[\w:-]{1,60}$/.test(key)
const read=text=>{try{return JSON.parse(text)}catch{return null}}
const current=run=>run?.time>0&&run.version
export function savable(key,value){
 if(!kept(key)||typeof value!=='string'||value.length>MAX_VALUE)return false
 if(key==='driverId')return /^[a-f0-9]{32}$/.test(value)
 return !key.startsWith('trial:')||!!current(read(value))
}
// The better of two values for one key. `fresh` is a device new to the account.
export function merge(key,old,next,fresh){
 // Golden nuts found on either device stay found.
 if(key===nuts)return joined(old,next)
 if(!key.startsWith('trial:'))return fresh||key==='driverId'?old:next
 const a=read(old),b=read(next),version=events.find(e=>String(e.id)===key.split(':')[1])?.version
 // A time from an older layout of the track counts for nothing.
 if(a?.version!==b?.version)return a?.version===version?old:next
 return b.time<a.time?next:old
}
// A best time without the path it took, which would be a hundred times larger.
export function slim(key,value){
 if(!key.startsWith('trial:'))return value
 const run=read(value)
 if(!run)return null
 delete run.path
 return JSON.stringify(run)
}
