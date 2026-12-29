// Whoever joins a room gets a clear place on every course, also when somebody has
// just pushed a can there.
const {chromium}=require('playwright')
const WebSocket=require('../ridgeline/app/node_modules/ws')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
// Another driver, who only says where the car is.
async function other(room,course){
 const s=new WebSocket(url.replace('http','ws')+`/play?room=${room}&course=${course}&driver=Pusher`)
 let revision=0;const toys=[]
 s.on('message',data=>{const m=JSON.parse(data);if(m.revision!==undefined)revision=m.revision;if(m.world)for(const [i,...row] of m.objects)toys[i]=row})
 await new Promise((ok,bad)=>{s.on('open',ok);s.on('error',bad)})
 const go=(x,z)=>{const a=Array(51).fill(0);a[0]=x;a[1]=z;a[6]=.9;a[10]=1;a[17]=1;s.send(JSON.stringify({revision,state:a}))}
 return {s,go,toys}
}
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
   await Promise.all([[1,0],[1,1],[1,2,true]].map(async([course,index,lying])=>{
     const room=`spawn${index}${Date.now()}`,pusher=await other(room,course)
     for(let i=0;i<100&&!pusher.toys[index];i++)await wait(100)
     assert.ok(pusher.toys[index],'the toys are there')
     // Push it onto the second place of the start, slower towards the end, until it lies there.
     const goal=[2.65,0],off=()=>Math.hypot(goal[0]-pusher.toys[index][0],goal[1]-pusher.toys[index][2])
     for(let tries=0;tries<6&&off()>1;tries++){
       const [x,,z]=pusher.toys[index],far=off(),dx=(goal[0]-x)/far,dz=(goal[1]-z)/far
       pusher.go(x-dx*4,z-dz*4);await wait(100)
       for(let k=0,at=-4;k<400;k++){
         const t=pusher.toys[index],left=(goal[0]-t[0])*dx+(goal[1]-t[2])*dz
         if(left<.15)break
         at+=left>2?.12:.03;pusher.go(x+dx*at,z+dz*at);await wait(33)
       }
       const t=pusher.toys[index];pusher.go(t[0]-dx*6,t[2]-dz*6);await wait(300)
     }
     pusher.go(-30,10)
     const lies=pusher.toys[index].slice(0,3)
     const page=await b.newPage({viewport:{width:480,height:270}}),errors=[]
     page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.stack))
     const keep=setInterval(()=>pusher.go(-30,10),300)
     await page.route('**/game.js',async r=>{
       const response=await r.fetch()
       await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')+`
gl.render=()=>{};window.tick=(n=1)=>{for(let i=0;i<n;i++)frame(last+1000/60)}
// A can on its side is ground to the wheels.
if(${!!lying}){const hear=rescue.receive;rescue.receive=(m,id)=>{m.objects=m.objects.filter(o=>o[0]!==${index});m.objects.push([${index},2.65,1,0,Math.SQRT1_2,0,0,Math.SQRT1_2]);hear(m,id)}}
window.ready=()=>{tick();return !joining&&!arrival}
window.seen={top:0,fast:0,tilt:0}
window.look=()=>{for(let i=0;i<6;i++){tick();seen.top=Math.max(seen.top,sim.p.y);seen.fast=Math.max(seen.fast,Math.hypot(sim.v.x,sim.v.z));seen.tilt=Math.max(seen.tilt,sim.q.x**2+sim.q.z**2)}return {...seen,at:[x,z],toy:rescue.toys.map(t=>[t.p.x-x,t.p.y,t.p.z-z]).sort((a,b)=>Math.hypot(a[0],a[2])-Math.hypot(b[0],b[2]))[0]}}`})
     })
     await page.goto(`${url}/?room=${room}&course=${course}`)
     await page.waitForFunction(()=>window.ready?.())
     let seen;for(let i=0;i<30;i++){seen=await page.evaluate(()=>look());await wait(30)}
     clearInterval(keep)
     console.log('course',course,'toy',index,'lay at',lies.map(n=>n.toFixed(1)).join(),lying?'on its side':'',JSON.stringify(seen),'now',pusher.toys[index].slice(0,3).join())
     if(!process.env.LOOK){
       assert.deepEqual(errors,[])
       assert.ok(seen.top<1.6&&seen.fast<1.5&&seen.tilt<.05,'a calm start '+JSON.stringify(seen))
     }
     // It does not stay there either.
     if(!process.env.LOOK&&!lying){for(let i=0;i<50&&off()<10;i++)await wait(100);assert.ok(off()>10,'the can went home')}
     pusher.s.close();await page.close()
   }))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
