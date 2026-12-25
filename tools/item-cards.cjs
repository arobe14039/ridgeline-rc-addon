// Renders the button picture of each race item from its real model.
// Start the game server, then: node tools/item-cards.cjs [kind ...]
// Writes ridgeline/app/card-item-<kind>.webp. Run it again when a model changes.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const url=process.env.GAME_URL||'http://localhost:3000',wanted=process.argv.slice(2),out=process.env.OUT||path.join(__dirname,'../ridgeline/app')
// Turn, height of the camera, and how much closer to go.
const angles={lipo:[2.75,.5],nitro:[2.6,.3],mouse:[2.2,.32],band:[.5,.95],jammer:[-.45,.25],vacuum:[2.7,.5],peel:[.6,.5],marbles:[.4,.6,1.9],tape:[.6,.55],wrap:[.6,.35],magnet:[.35,.15],monster:[.75,.25]}
const images=Object.fromEntries(fs.readdirSync(path.join(__dirname,'../ridgeline/app')).filter(n=>/^scans?-items/.test(n)).map(n=>[n,'/'+n]))
const page=`<!doctype html><style>@font-face{font-family:A;font-weight:700;src:url(/node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff2)}@font-face{font-family:B;src:url(/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2)}</style><script>
const files=${JSON.stringify(images)}
window.boot={done(){},texture(f){const i=new Image();i.src=files[f];return i},data:f=>fetch(files[f]).then(r=>r.arrayBuffer())}
</script><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as T from 'three'
import '/render.js'
import {light} from '/lighting.js'
const S=256,SCALE=3,angles=${JSON.stringify(angles)}
await Promise.all([document.fonts.load('100px B'),document.fonts.load('700 100px A')])
const {pictures,scansReady}=await import('/itemmodels.js')
const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
gl.setSize(S*SCALE,S*SCALE);gl.toneMapping=T.CustomToneMapping;gl.toneMappingExposure=1.25
await scansReady()
window.kinds=Object.keys(pictures)
window.shoot=async kind=>{
 const scene=new T.Scene();scene.environmentIntensity=1.15
 scene.userData.studio={sky:0x2a3a4c,ground:0x10151b,ambient:.8,panels:[[2.4,.85,3,9,0xfff3e2,13],[-.9,.5,2,8,0xa9d2ff,11],[.5,1.4,7,3,0xffffff,7],[-2.6,.25,9,1,0xffa56a,6]]}
 light(gl,scene)
 scene.add(new T.HemisphereLight(0xf7fbff,0x9baabd,.8))
 for(const [x,y,z,c,i] of [[4,6,-4,0xfff2d8,2.8],[-4,2,3,0x85bfff,2.4],[1,4,5,0xfff0e0,2.2]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 const p=pictures[kind](scene),waits=[];p.traverse(o=>o.userData.ready&&waits.push(o.userData.ready));await Promise.all(waits)
 for(const i of [...new Set(Object.keys(files))])if(i.endsWith('webp')){const im=new Image();im.src=files[i];await im.decode()}
 await new Promise(r=>setTimeout(r,60))
 scene.updateMatrixWorld(true)
 const [angle,pitch,near=1]=angles[kind],cam=new T.PerspectiveCamera(24,1,.1,60),point=new T.Vector3(),middle=new T.Vector3(0,.4,0)
 let distance=8
 for(let pass=0;pass<8;pass++){
   cam.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance).add(middle);cam.lookAt(middle);cam.updateMatrixWorld()
   let l=1e9,r=-1e9,b=1e9,t=-1e9
   p.traverse(o=>{if(!o.isMesh||!o.visible)return;const at=o.geometry.attributes.position;for(let i=0;i<at.count;i+=2){point.fromBufferAttribute(at,i).applyMatrix4(o.matrixWorld).project(cam);l=Math.min(l,point.x);r=Math.max(r,point.x);b=Math.min(b,point.y);t=Math.max(t,point.y)}})
   distance*=Math.max(r-l,t-b)/2/.93/(pass===7?near:1)
   middle.copy(point.set((l+r)/2,(b+t)/2,new T.Vector3().copy(middle).project(cam).z).unproject(cam))
 }
 cam.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance).add(middle);cam.lookAt(middle)
 gl.setClearColor(0,0);gl.render(scene,cam)
 const out=document.createElement('canvas');out.width=out.height=S
 const c=out.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(gl.domElement,0,0,S,S)
 return out.toDataURL('image/webp',.88)
}
window.ready=true
</script>`
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const tab=await browser.newPage()
   tab.on('pageerror',e=>{throw e});tab.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text()))
   await tab.route('**/cards',r=>r.fulfill({contentType:'text/html',body:page}))
   await tab.goto(url+'/cards')
   await tab.waitForFunction(()=>window.ready)
   for(const kind of await tab.evaluate(()=>kinds)){
     if(wanted.length&&!wanted.includes(kind))continue
     const data=Buffer.from((await tab.evaluate(k=>shoot(k),kind)).split(',')[1],'base64')
     fs.writeFileSync(path.join(out,'card-item-'+kind+'.webp'),data)
     console.log('card-item-'+kind+'.webp',Math.round(data.length/1024)+' KB')
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
