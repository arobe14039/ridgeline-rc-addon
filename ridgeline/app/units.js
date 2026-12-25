// One speed unit for every readout. Physics and stats stay metric.
// The world is built with a 2.3 unit long Apex, far larger than a real RC car,
// so showing one unit as a meter reads twice as fast as it looks. Display only.
export const DISPLAY=.5
const KEY='ridgeline.speedUnit',MILE=1.609344
const units={mph:{label:'MPH',perKmh:1/MILE},kmh:{label:'KM/H',perKmh:1}}
const watchers=new Set()
let current='mph'
const read=value=>Object.hasOwn(units,value)?value:'mph'
try{current=read(localStorage.getItem(KEY))}catch{}
const notify=()=>{for(const run of watchers)run()}
export const speedUnit=()=>units[current].label
export const fromKmh=kmh=>kmh*DISPLAY*units[current].perKmh
// Physics units per second to display text. One decimal only while crawling.
export function speedText(metres){
 const value=fromKmh(Math.abs(metres)*3.6)
 return value<9.95?value.toFixed(1):value.toFixed(0)
}
// World units to display text, on the same scale as the speeds. Feet go with MPH.
export function distanceText(units){
 return current==='mph'?Math.round(units*DISPLAY/.3048/5)*5+' ft':Math.round(units*DISPLAY)+' m'
}
export function toggleSpeedUnit(){
 current=current==='mph'?'kmh':'mph'
 try{localStorage.setItem(KEY,current)}catch{}
 notify()
}
export function onSpeedUnit(run){watchers.add(run);run()}
// Vehicle stats with their speeds, and the bar scale, in the chosen unit.
export const localStats=stats=>Object.fromEntries(Object.entries(stats).map(([name,[value,unit,places,full,...rest]])=>
 [name,unit==='km/h'?[fromKmh(value),speedUnit().toLowerCase(),places,fromKmh(full),...rest]:[value,unit,places,full,...rest]]))
// The other split-screen player, or another tab, changed it.
if(typeof window!=='undefined')window.addEventListener('storage',e=>{
 if(e.key===KEY||e.key===null){current=read(e.newValue);notify()}
})
