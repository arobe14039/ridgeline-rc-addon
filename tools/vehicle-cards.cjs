// Renders the menu picture of each vehicle from its real model.
// Start the game server, then: node tools/vehicle-cards.cjs [vehicle-id ...]
// Writes ridgeline/app/card-<id>.webp. Run it again when a model changes.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const url=process.env.GAME_URL||'http://localhost:3000'
const wanted=process.argv.slice(2)
const page=`<!doctype html><style>@font-face{font-family:A;font-weight:700;src:url(/node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff2)}@font-face{font-family:B;src:url(/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2)}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as T from 'three'
import {buildVehicle,pose} from '/vehicle.js'
import {aircraft} from '/helicopter.js'
import {airplane} from '/airplane.js'
import {biplane} from '/biplane.js'
import {paperplane} from '/paperplane.js'
import {vehicles} from '/models.js'
import {tune} from '/tuning.js'
import {light} from '/lighting.js'
import '/render.js'
// Bodies that are not wheeled vehicles: a builder that returns {p}.
const flying={heli:aircraft,plane:airplane}
const W=560,H=350,SCALE=3
const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
gl.setSize(W*SCALE,H*SCALE);gl.toneMapping=T.CustomToneMapping;gl.toneMappingExposure=1.25
window.ids=vehicles.filter(m=>!m.retired).map(m=>m.id)
window.shoot=id=>{
 const model=tune(vehicles.find(m=>m.id===id),[]),scene=new T.Scene()
 // Same studio reflections as the garage, with more fill for small sizes.
 scene.environmentIntensity=1.1
 scene.userData.studio={sky:0x2a3a4c,ground:0x10151b,ambient:.8,panels:[[2.4,.85,3,9,0xfff3e2,13],[-.9,.5,2,8,0xa9d2ff,11],[.5,1.4,7,3,0xffffff,7],[-2.6,.25,9,1,0xffa56a,6]]}
 light(gl,scene)
 scene.add(new T.HemisphereLight(0xf7fbff,0x9baabd,.8))
 for(const [x,y,z,c,i] of [[4,6,-4,0xfff2d8,2.8],[-4,2,3,0x85bfff,3.1],[1,2,4,0xffac6b,1.28]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 const fly={'balsa-biplane':biplane,'paper-plane':paperplane}[id]??flying[model.body],rig=(fly??buildVehicle)(scene,model)
 if(!fly){
   const ride=model.droop-9.81/(model.spring*4)
   pose(rig,new T.Vector3(0,ride+model.radius,0),new T.Quaternion(),-.35,0,Array(4).fill(ride))
 }
 scene.updateMatrixWorld(true)
 // Fit what is visible to the frame. The thin antenna may leave the top.
 const cam=new T.PerspectiveCamera(24,W/H,.1,80),angle=id==='paper-plane'?-2.45:2.28,pitch=id==='balsa-biplane'?.52:id==='paper-plane'?-.28:fly?.2:.24
 const point=new T.Vector3(),middle=new T.Vector3(0,.8,0)
 let distance=14
 for(let pass=0;pass<8;pass++){
   cam.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance).add(middle)
   cam.lookAt(middle);cam.updateMatrixWorld()
   let l=1e9,r=-1e9,b=1e9,t=-1e9
   rig.p.traverse(o=>{
     if(!o.isMesh||o.isInstancedMesh||!o.visible||rig.whip&&(o===rig.whip||hangs(o,rig.whip)))return
     const at=o.geometry.attributes.position,step=Math.max(1,Math.floor(at.count/400))
     for(let i=0;i<at.count;i+=step){point.fromBufferAttribute(at,i).applyMatrix4(o.matrixWorld).project(cam);l=Math.min(l,point.x);r=Math.max(r,point.x);b=Math.min(b,point.y);t=Math.max(t,point.y)}
   })
   distance*=Math.max(r-l,t-b)/2/.9
   middle.copy(point.set((l+r)/2,(b+t)/2,new T.Vector3().copy(middle).project(cam).z).unproject(cam))
 }
 gl.setClearColor(0,0);gl.render(scene,cam)
 const out=document.createElement('canvas');out.width=W;out.height=H
 const c=out.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(gl.domElement,0,0,W,H)
 return out.toDataURL('image/webp',.88)
}
const hangs=(o,root)=>{for(let p=o.parent;p;p=p.parent)if(p===root)return true;return false}
await Promise.all([document.fonts.load('100px B'),document.fonts.load('700 100px A')])
window.ready=true
</script>`
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const tab=await browser.newPage()
   tab.on('pageerror',e=>{throw e})
   await tab.route('**/cards',r=>r.fulfill({contentType:'text/html',body:page}))
   await tab.goto(url+'/cards')
   await tab.waitForFunction(()=>window.ready)
   for(const id of await tab.evaluate(()=>ids)){
     if(wanted.length&&!wanted.includes(id))continue
     const data=Buffer.from((await tab.evaluate(id=>shoot(id),id)).split(',')[1],'base64')
     fs.writeFileSync(path.join(__dirname,'../ridgeline/app/card-'+id+'.webp'),data)
     console.log('card-'+id+'.webp',Math.round(data.length/1024)+' KB')
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
