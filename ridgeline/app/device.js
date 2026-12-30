// What this device can take: the graphics level it starts on, how it steps down
// when frames run slow, and what is remembered after a crash. Tested by
// tests/device.test.mjs.
export const order=['low','medium','high','ultra']
const tv=/\b(xbox|smart-?tv|tizen|web0s|webos|hbbtv|netcast|viera|bravia|crkey|google ?tv|android ?tv|apple ?tv|roku|aft[a-z]{1,4})\b|\btv\b/i
// `about` comes from describe(). kind: tv, phone, tablet or computer.
export function kindOf({agent='',touchPoints=0,mobile=false,short=Infinity}){
 if(tv.test(agent))return 'tv'
 if(/iphone|ipod/i.test(agent))return 'phone'
 // iPads say they are Macs, but no Mac has a touch screen.
 if(/ipad/i.test(agent)||/macintosh/i.test(agent)&&touchPoints>1)return 'tablet'
 if(/android/i.test(agent)||mobile)return /mobile/i.test(agent)||short<600?'phone':'tablet'
 return 'computer'
}
// A missing hardware signal is common in privacy-restricted browsers. Start
// conservatively because the frame governor cannot help during course loading.
export function suggest(about={}){
 const kind=kindOf(about),{gpu,memory,cores}=about
 if(!Number.isFinite(memory)||memory<=0||!Number.isInteger(cores)||cores<=0)return 'low'
 if(typeof gpu!=='string'||!/nvidia|geforce|quadro|radeon|\bvega\b|\barc\b|apple (gpu|m\d)|intel|adreno|mali/i.test(gpu))return 'low'
 if(/swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpu))return 'low'
 if(kind==='tv')return 'low'
 if(kind!=='computer'){
   if(memory<=3||cores<=4&&kind==='phone'&&!/iphone/i.test(about.agent)||/adreno.*\b[2-5]\d\d\b|mali-(4|t|g31|g5[127]\b)|powervr|videocore/i.test(gpu))return 'low'
   return 'medium'
 }
 if(memory<=2||cores<=2)return 'low'
 if(/nvidia|geforce|quadro|radeon (rx|pro)|\barc\b|apple m\d/i.test(gpu))return 'high'
 return 'medium'
}
// Small devices share one pool of memory between the page and the graphics
// chip, and the browser closes a page that takes too much of it.
export const isTight=about=>kindOf(about)!=='computer'||about.memory<=4||suggest(about)==='low'
export function describe(gl){
 let gpu=''
 try{
   const info=gl?.getExtension('WEBGL_debug_renderer_info')
   if(info)gpu=gl.getParameter(info.UNMASKED_RENDERER_WEBGL)||''
 }catch{} // Renderer information can be blocked.
 return {agent:navigator.userAgent,touchPoints:navigator.maxTouchPoints,mobile:!!navigator.userAgentData?.mobile,short:Math.min(screen.width,screen.height),
  memory:navigator.deviceMemory,cores:navigator.hardwareConcurrency,gpu}
}
export const below=level=>order[Math.max(0,order.indexOf(level)-1)]

// Watches the frame rate in windows of a few seconds. It lowers the resolution
// first. `strained` says that this was not enough and the level is too high.
// A display or a power saving mode that stops at 30 FPS looks like a slow
// device, but fewer pixels do not help it, so those steps are taken back.
const DOWN=40,UP=49,STEP=.125
export function createGovernor(){
 let scale=1,before=null,ceiling=1,settled=false,slow=0,good=0,patience=6
 function raise(){
   if(scale>=ceiling&&ceiling<1&&++good>=patience){good=0;patience*=2;ceiling=Math.min(1,ceiling+STEP)}
   scale=Math.min(ceiling,scale+STEP)
 }
 return {
   get scale(){return scale},
   // A new course or level starts over.
   reset(full=true){before=null;settled=false;slow=good=0;ceiling=1;patience=6;if(full)scale=1},
   // `busy`: several views keep the processor busy. Fewer pixels cannot help then, a
   // lower level can, because it draws fewer things.
   sample(fps,floor,busy=false){
     const was=scale
     if(busy){before=null;raise();slow=fps<45?slow+1:0;return {changed:was!==scale,strained:slow>=3}}
     if(before){
       const gained=fps/before.fps
       // Two steps down for nothing: something else sets the pace.
       if(before.steps>=2&&gained<1.08){scale=before.scale;settled=true;before=null}
     }
     if(fps<DOWN&&!settled&&floor){
       if(scale>floor){
         before??={fps,scale,steps:0};before.steps++
         // Do not climb straight back to a scale that was too slow. The slow
         // moment may pass though, so try again later, and then later still.
         good=0
         ceiling=Math.min(ceiling,Math.max(floor,scale-STEP))
         scale=Math.max(floor,scale-STEP)
       }
     }else if(fps>UP){
       before=null
       raise()
     }
     // Too slow with nothing left to try, three windows in a row. 28 leaves
     // displays that run at 30 alone.
     const spent=settled||!floor||scale<=floor
     slow=fps<28&&spent&&was===scale?slow+1:0
     return {changed:was!==scale,strained:slow>=3}
   }}
}

// Remembers that a page was open and in view. A page that the browser killed
// never says goodbye, so the next one finds the note and starts lighter.
const NOTE='ridgeline.open',RECENT=15*60e3
export function createSentinel(store,now=Date.now){
 const read=()=>{try{return JSON.parse(store.getItem(NOTE))}catch{return null}}
 const write=v=>{try{v?store.setItem(NOTE,JSON.stringify(v)):store.removeItem(NOTE)}catch{}}
 const left=read()
 const crashed=!!left&&now()-left.at<RECENT&&now()>=left.at
 // `split`: several players were on it, which takes more than one does.
 return {crashed,level:crashed?left.level:null,split:crashed&&!!left.split,
   mark(level,split=false){write({level,at:now(),...split&&{split}})},
   clear(){write(null)}}
}
