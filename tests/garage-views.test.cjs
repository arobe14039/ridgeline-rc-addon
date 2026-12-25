// Exercise each garage rig with real models, bypassing only the GPU draw.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await browser.newPage()
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:`
     import * as T from 'three'
     import {vehicles} from './models.js'
     import {tune} from './tuning.js'
     import {createGarage} from './garage.js'
     const gl=new T.WebGLRenderer()
     const game=createGarage(gl,()=>{},()=>{})
     const byId=id=>document.getElementById(id)
     window.exercise=()=>{
       const covered=[]
       const press=i=>game.pad(j=>j===i,[0,0,0,0],.016)
       for(const vehicle of vehicles){
         if(['plane','heli'].includes(vehicle.body))continue
         game.open(tune(vehicle,[]))
         const render=gl.render
         let frames=0
         gl.render=(scene,camera)=>{
           frames++
           scene.updateMatrixWorld()
           scene.traverseVisible(o=>{
             if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(vehicle.id+' invalid pose')
           })
         }
         const selected=()=>Array.from(byId('gchoices').children).findIndex(b=>b.getAttribute('aria-pressed')==='true')
         press(15)
         press(10)
         press(3)
         press(11)
         if(selected()!==1)throw Error('load')
         press(4)
         if(byId('gname').textContent!=='FACTORY PREVIEW')throw Error('stock preview')
         press(15)
         if(selected()!==1)throw Error('edit from stock preview')
         for(let i=0;i<6;i++){press(5);game.render()}
         if(byId('gview').textContent!=='Motion')throw Error(vehicle.id+' motion')
         game.render()
         if(frames!==7)throw Error(vehicle.id+' animation')
         press(1)
         gl.render=render
         covered.push(vehicle.id)
       }
       return covered
     }
   `}))
   await p.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=garage-inspection')
   await p.waitForFunction(()=>window.exercise,null,{timeout:90000})
   const vehicles=await p.evaluate(()=>exercise())
   console.log('Inspected',vehicles)
   assert.ok(vehicles.length>=8)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
