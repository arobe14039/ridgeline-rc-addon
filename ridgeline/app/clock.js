// How late news from another computer is, without knowing its clock. No imports, so
// the room server and the browsers can both use it.
const {min,max}=Math
// News says when it was true, on the clock of whoever sends it, in milliseconds
// that start over at CLOCK.
export const CLOCK=10000
export const stamp=ms=>ms%CLOCK
// A connection holds news up now and then, and then delivers it all at once. The
// quickest delivery of the last seconds shows how late this one is, in seconds.
export function createDelay(){
 let first=null,best=[Infinity,Infinity],since=0
 return (at,now)=>{
   if(!Number.isFinite(at))return 0
   first??=now-at
   const late=((now-at-first)%CLOCK+1.5*CLOCK)%CLOCK-CLOCK/2
   if(!(now-since<4000)){best=[late,now-since<8000?best[0]:late];since=now}
   best[0]=min(best[0],late)
   return max(0,min(.5,(late-min(...best))/1000))
 }
}
// The best of the last few answers, so one slow answer does not count.
export function createPing(){
 const list=[]
 return {hear(ms){list.push(ms);if(list.length>6)list.shift();return min(...list)},reset(){list.length=0}}
}
