// The screen that covers a change of course, and the last loading steps behind
// it. game.js runs the change itself (`travel`).
import * as T from './node_modules/three/build/three.module.js'
import {sendTexture} from './quality.js'
const pictures={1:'workshop',3:'proving'}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
// Gives up waiting after `ms`, so nothing can hold a player on the screen.
export const within=(job,ms)=>Promise.race([job,wait(ms)])
const MINIMUM=900
export function createArrival(){
 const root=document.getElementById('arrival'),find=s=>root.querySelector(s)
 const art=find('img'),bar=find('progress'),status=find('[role=status]'),percent=find('.status b'),again=find('button')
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
     art.src=boot.url('arrive-'+pictures[index]+'.webp')
     find('h2').textContent=name
     find('p').textContent=''
     root.hidden=false
     document.activeElement?.blur?.()
     status.textContent='Loading';this.progress(0,'Downloading the map')
   },
   // The bar never runs backwards.
   progress(part,label){
     value=Math.max(value,part)
     const n=Math.round(100*value)
     bar.value=n;percent.textContent=n+'%'
     // What it waits for, for whoever looks into a screen that hangs.
     if(label)root.dataset.step=label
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
   fail(message='Could not open this map',advice='Reload to join the room again.'){
     status.textContent=message
     find('p').textContent=advice
     again.hidden=false;again.focus()
   }}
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
