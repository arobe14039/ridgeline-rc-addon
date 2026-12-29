// The screen that covers a change of course, and the last loading steps behind
// it. game.js runs the change itself (`travel`).
import * as T from './node_modules/three/build/three.module.js'
import {sendTexture} from './quality.js'
const pictures=['red-rock','workshop','playroom','proving','backyard','grandprix','gardenprix','canyonprix','playprix']
const tips=[
 ['Shift into 4L for rock climbs, and back to 4H for open ground.','The rally track is south, through the pass behind Dry Lake.','Look for the pins in the sky. Each one marks a challenge.','Follow the east wash through the stone arch. Geyser Basin and the Copperhead track lie behind it.','A geyser that starts to splutter is about to blow. Park on it.'],
 ['The Flour Alps are easier in 4L with a steady throttle.','The Spud Quarry, the sink and the Chopping Block lie past Pantry Pass.','In the air, tilt the car to match the landing.'],
 ['Hold the throttle all the way through the loop.','Line up early for the Gap Jump.','Launch from the bed down the Mega Drop.'],
 ['Each lane tests one part of the handling.','Try the same lane in 4H and in 4L.'],
 ['Keep your momentum up in the Hog Wallow.','The paddling pool washes off the mud.','Shift to 4L for the hill, the rocks and the planks.'],
 ['Hold a drift all the way round the sink for the longest boost.','Pass the toaster on the right for a boost pad, on the left for item boxes.','Sugar slows you down, unless you are boosting.'],
 ['Turn left by the lightning sign into the vegetable patch, but only with a boost. The mud is slow without one.','Take the Mound at full speed to fly over the duck pool. Press Drift in the air for a stunt.','Drive over a mole as he pops up and he throws you into the air.','The tire swings over the Sandbox in a steady rhythm. Go when it has just passed.','Pass the stump on the left for item boxes, on the right for a boost pad.','Skim the tops of the Whoops. Slow cars roll through them.','Ride high on the berms and hold your drift.'],
 ['Take the pad before River Leap and press Drift in the air for a stunt.','In the mine, boxes are on the left of the pillar and a boost pad and ramp on the right.','Hold one drift all the way round Geyser Basin.','The banks of the Slickrock are steepest on the outside, where the boost pad is.'],
 ['Take the pad on the Bed Top before Pillow Leap and press Drift in the air for a stunt.','In the Cardboard Fort, boxes are on the left of the ring tower and a boost pad and ramp on the right.','Ride high on the Orange Curve and hold one drift all the way round.','Skim the tops of the rolls under the Puzzle Mat.']
]
const wait=ms=>new Promise(r=>setTimeout(r,ms))
// Gives up waiting after `ms`, so nothing can hold a player on the screen.
export const within=(job,ms)=>Promise.race([job,wait(ms)])
const MINIMUM=900
export function createArrival(){
 const root=document.getElementById('arrival'),find=s=>root.querySelector(s)
 const art=find('img'),bar=find('progress'),status=find('[role=status]'),percent=find('b'),again=find('button')
 let shown=0,value=0,visit=0
 art.onload=()=>art.classList.add('ready')
 again.onclick=()=>location.reload()
 return {
   get failed(){return !again.hidden},
   show(index,name){
     const wasHidden=root.hidden||root.classList.contains('leaving')
     if(wasHidden)shown=performance.now()
     value=0;visit++
     root.classList.remove('leaving');again.hidden=true
     art.classList.remove('ready')
     // Upright phones have their own picture, or the vehicles would be cut off.
     art.src=boot.url('arrive-'+pictures[index]+(innerHeight>innerWidth?'-tall':'')+'.webp')
     find('h2').textContent=name
     const list=tips[index]
     find('p').textContent=list[Math.floor(Math.random()*list.length)]
     root.hidden=false
     document.activeElement?.blur?.()
     this.progress(0,'Downloading the course')
   },
   // The bar never runs backwards.
   progress(part,label){
     value=Math.max(value,part)
     const n=Math.round(100*value)
     bar.value=n;percent.textContent=n+'%'
     if(label&&status.textContent!==label)status.textContent=label
   },
   // A course from memory is ready at once. Do not flash the screen.
   settled(){return wait(Math.max(0,MINIMUM-performance.now()+shown))},
   hide(){
     const turn=visit
     root.classList.add('leaving')
     setTimeout(()=>{if(turn===visit){root.hidden=true;root.classList.remove('leaving')}},400)
   },
   // The graphics chip was reset, which phones do when memory runs short. The
   // same screen covers the wait, and offers a reload if it does not end.
   lost(index,name){
     this.show(index,name)
     find('p').textContent='The device needed its graphics memory for a moment.'
     this.progress(.5,'Restoring graphics')
   },
   fail(message='Could not open this course',advice='Reload to join the room again.'){
     status.textContent=message
     find('p').textContent=advice
     again.hidden=false;again.focus()
   }}
}
// Draws everything that a race may show on screen, once, under the loading screen.
// Chrome builds what it needs for a kind of drawing (the rush lines, a glow, a
// plate in another color) when it first meets it, and the whole game stood still
// for 0.1 to 0.2 seconds then: at the first boost, for one.
let rehearsed=''
export async function rehearse(pictures,frame){
 const size=innerWidth+'x'+innerHeight+devicePixelRatio
 if(rehearsed===size)return
 rehearsed=size
 const root=document.getElementById('arrival'),stage=document.createElement('div')
 stage.id='rehearsal';stage.inert=true;stage.setAttribute('aria-hidden','true')
 const take=(id,edit)=>{
   const o=document.getElementById(id).cloneNode(true)
   for(const e of [o,...o.querySelectorAll('[hidden]')])e.hidden=false
   edit?.(o,s=>o.querySelector(s));stage.append(o)
 }
 const pips='<i></i><i></i>',words='1st 2nd 3rd LAP 2 / 3 0:123.45',item=(name,on)=>take('itemSlot',(o,find)=>{
   find('#raceItem').className=name;find('#raceItem').disabled=!on
   find('#itemPicture').src=find('#nextPicture').src=pictures[0]
   find('#itemUses').innerHTML=pips;find('#itemKey').textContent='X'
   find('#itemName').innerHTML='<b>Item</b>'+words
 })
 item('full',true);item('holding',true);item('opening',false);item('',false)
 for(const [tone,place] of [['bad',1],['good',2],['',3]]){
   take('race',(o,find)=>{
     find('#raceNews').dataset.tone=find('#raceNote').dataset.tone=tone
     find('#raceNews').textContent=find('#raceNote').textContent=words
     find('#racePlace').dataset.place=place;find('.rpos').classList.add(place===1?'up':'down')
     find('#raceTow').className=tone==='bad'?'near':tone?'lost':'';find('#towFill').style.transform='scaleX(.6)'
     find('#raceCogs').classList.add('bump')
   })
   take('raceCall',o=>{o.dataset.tone=tone==='bad'?'hot':tone;o.innerHTML='FINAL LAP 321 GO! <small>'+words+'</small>'})
 }
 take('raceOrder',o=>{o.innerHTML='<li class="mine"><i>1</i><b>'+words+'</b><span>+1</span></li><li class="gone"><i>2</i><b>'+words+'</b></li>'})
 take('raceRush',o=>{o.style.opacity=.3})
 take('raceFlash',o=>{o.style.animation='none';o.style.opacity=.2})
 for(const src of pictures){const o=new Image();o.src=src;stage.append(o)}
 document.body.append(stage)
 // What an opaque screen covers whole, Chrome does not draw.
 root.classList.add('rehearsing')
 try{
   await within(Promise.all([...stage.querySelectorAll('img')].map(o=>o.decode().catch(()=>{}))),1500)
   for(let i=0;i<12;i++)await frame()
 }finally{stage.remove();root.classList.remove('rehearsing')}
}
// Sends every picture in the scene to the graphics card, a few per frame.
export async function upload(gl,scene,{pause,going,progress}){
 const list=new Set()
 scene.traverse(o=>{
   for(const m of o.material?[o.material].flat():[])
     for(const v of Object.values(m))if(v?.isTexture&&!v.isRenderTargetTexture&&v.version>0)list.add(v)
 })
 let done=0,start=performance.now()
 for(const map of list){
   const {image}=map
   done++
   if(!image||image.complete===false)continue
   sendTexture(gl,map)
   if(performance.now()-start<12)continue
   progress(done/list.size)
   await pause()
   if(!going())return
   start=performance.now()
 }
}
// Shows a scene whole for one picture, with samples of what can join it later.
// What is out of view, far off, hidden or not there yet would otherwise load when
// it first appears. Returns how to put it back. Lights stay as they are, because every shader depends on how many there are.
export function showAll(scene,samples=[]){
 if(samples.length)scene.add(...samples)
 const culled=[],hidden=[],roomy=[]
 const lit=o=>{let found=false;o.traverse(c=>{found||=!!c.isLight});return found}
 ;(function walk(o){
   if(!o.visible){
     if(lit(o))return
     o.visible=true;hidden.push(o)
   }
   if(o.frustumCulled){o.frustumCulled=false;culled.push(o)}
   // A course that hides its own rooms out of view waits with that.
   if(o.userData.whole===false){o.userData.whole=true;roomy.push(o)}
   for(const child of o.children)walk(child)
 })(scene)
 return ()=>{if(samples.length)scene.remove(...samples);for(const o of culled)o.frustumCulled=true;for(const o of hidden)o.visible=false;for(const o of roomy)o.userData.whole=false}
}
