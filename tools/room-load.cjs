// Run against a fresh local add-on with RC_PROFILE=1. Measure WS payload, excluding framing.
const assert=require('node:assert/strict')
const {once}=require('node:events')
const WS=require('../ridgeline/app/node_modules/ws')
const url='ws://127.0.0.1:'+(process.env.PORT||3000)+'/play?room=capacity'
const drivers=[]
let rx=0,tx=0,seq=0
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const timer=setInterval(()=>{
 seq=(seq+1)%10000
 drivers.forEach((ws,i)=>{
   const t=seq/90+i*Math.PI/8,a=Array(53).fill(0)
   const f=n=>+n.toFixed(5)
   a.splice(0,11,f(12*Math.cos(t)),f(12*Math.sin(t)),f(-t-Math.PI),4,f(-4*Math.sin(t)),f(4*Math.cos(t)),1,0,f(Math.cos(t/2)),0,f(-Math.sin(t/2)))
   a[17]=1;a[46]=0;a[52]=seq
   const packet=JSON.stringify({revision:0,state:a})
   if(ws.readyState===1){tx+=packet.length;ws.send(packet)}
 })
},33)
;(async()=>{
 try{
 for(const count of (process.env.COUNTS||'8,16').split(',').map(Number)){
   while(drivers.length<count){
     const ws=new WS(url)
     await once(ws,'open')
     ws.on('message',data=>{rx+=data.length})
     drivers.push(ws)
   }
   await wait(5500)
   rx=tx=0
   const start=performance.now()
   await wait(6000)
   const ms=performance.now()-start
   console.log({count,upKBs:tx/ms,downKBs:rx/ms})
   assert.ok(tx&&rx&&drivers.every(ws=>ws.readyState===1))
 }
 const extra=new WS(url)
 assert.equal((await once(extra,'close'))[0],4008)
 const leaving=drivers.pop()
 leaving.close()
 await once(leaving,'close')
 const replacement=new WS(url)
 drivers.push(replacement)
 // First message is the assigned seat ID.
 assert.equal(typeof JSON.parse((await once(replacement,'message'))[0]),'number')
 }finally{clearInterval(timer);drivers.forEach(ws=>ws.close())}
})()
