const fs=require('fs'), {WebSocketServer}=require('ws')
const server=require('http').createServer((req,res)=>{
 let p=req.url.split('?')[0]
 if(p==='/')p='/index.html'
 if(!/^\/(index\.html|game\.js|garage\.js|tuning\.js|physics\.js|vehicle\.js|models\.js|weather\.js|world\.js|node_modules\/three\/examples\/jsm\/(geometries\/RoundedBoxGeometry|utils\/BufferGeometryUtils)\.js|node_modules\/(three\/build\/three\.(module|core).js|@fontsource\/barlow(-condensed)?\/files\/[\w-]+.woff2))$/.test(p))return res.writeHead(404).end()
 fs.readFile('.'+p,(err,data)=>res.writeHead(err?404:200,{'Content-Type':p.endsWith('js')?'text/javascript':p.endsWith('woff2')?'font/woff2':'text/html'}).end(data))
})
let id=0
const hub=new WebSocketServer({server,maxPayload:512})
hub.on('connection',(s,r)=>{
 s.room=new URL(r.url,'http://local').searchParams.get('room')||'public'
 s.id=++id
 s.send(JSON.stringify(s.id))
 s.on('error',()=>s.terminate())
 s.on('message',data=>{
 try{
 let a=JSON.parse(data)
 if(Array.isArray(a)&&(a.length===17||(a.length===18||a.length===44||a.length===47)&&[0,1].includes(a[17]))&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<10000))s.state=[s.id,...a]
 }catch{}
 })
})
setInterval(()=>{
 const rooms=new Map()
 for(const s of hub.clients)if(s.state){
 if(!rooms.has(s.room))rooms.set(s.room,[])
 rooms.get(s.room).push(s.state)
 }
 for(const s of hub.clients)if(!s.bufferedAmount)s.send(JSON.stringify(rooms.get(s.room)||[]))
},33)
server.listen(3000,'0.0.0.0',()=>console.log('Ridgeline RC listening on port 3000'))
