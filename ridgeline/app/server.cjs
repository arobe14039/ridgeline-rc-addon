const fs=require('fs'), {WebSocketServer}=require('ws')
const {createHash}=require('node:crypto')
// Snapshot exactly the public files. One changed dependency rotates the
// entire module graph, including the import map and font URLs.
const files=[
 'split.js','height.js','helicopter.js','shared.js','rescue.js','touch.js',
 'jolt.js','vendor/jolt-1.1.2.js','vendor/JOLT-LICENSE.txt',
 'kitchen.js','workshop.js','tabletop.js','playroom.js','stunts.js','bedroom.js','toys.js','kitchen.jpg','oak.jpg','red-rock.jpg','workshop.jpg','playroom.jpg','game.js','home.js','audio.js','garage.js','tuning.js','physics.js','drivetrain.js','vehicle.js','models.js','weather.js','world.js',
 'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js',
 'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
 'node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',
 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2',
 'node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff2'
]
const template=fs.readFileSync(__dirname+'/index.html','utf8')
const hash=createHash('sha256').update(template).update(fs.readFileSync(__filename))
const assets=new Map()
for(const file of files){
 const data=fs.readFileSync(__dirname+'/'+file)
 hash.update(file).update(data)
 assets.set('/'+file,data)
}
const build=hash.digest('hex').slice(0,20)
const prefix='/assets/'+build
const html=template.replaceAll('__ASSET_ROOT__',prefix).replaceAll('/node_modules/',prefix+'/node_modules/')
 .replace('src="/game.js"','src="'+prefix+'/game.js"').replace('__BUILD_ID__',build)
const server=require('http').createServer((req,res)=>{
 const path=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 if(path==='/'||path==='/index.html')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
 if(path==='/lobbies.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(listLobbies(rooms)))
 if(path==='/build.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({build}))
 const versioned=path.startsWith(prefix+'/')
 const data=assets.get(versioned?path.slice(prefix.length):path)
 if(!data)return res.writeHead(404).end()
 if(versioned)res.setHeader('Cache-Control','public, max-age=31536000, immutable')
 res.writeHead(200,{'Content-Type':path.endsWith('.js')?'text/javascript':path.endsWith('.jpg')?'image/jpeg':path.endsWith('.txt')?'text/plain':'font/woff2'}).end(data)
})
const {sharedRoom,updateTruck}=require('./room.js')
const {createRoom,listLobbies}=require('./lobby.cjs')
let id=0
const rooms=new Map()
const hub=new WebSocketServer({server,maxPayload:1024})
function announce(room){
 const host=room.drivers.values().next().value.id
 let slot=0
 for(const driver of room.drivers){
   if(driver.readyState===1)driver.send(JSON.stringify({host,course:room.course,revision:room.revision,slot}))
   slot++
 }
}
hub.on('connection',(s,r)=>{
 const params=new URL(r.url,'http://local').searchParams
 const key=params.get('room')||'public'
 if(!rooms.has(key))rooms.set(key,createRoom(key,params))
 const room=rooms.get(key)
 room.shared??=sharedRoom(room)
 s.full=true
 s.id=++id
 room.drivers.add(s)
 s.send(JSON.stringify(s.id))
 announce(room)
 s.on('close',()=>{
   room.shared.release(s)
   room.drivers.delete(s)
   if(room.drivers.size)announce(room)
   else {room.shared.reset(true);rooms.delete(key)}
 })
 s.on('error',()=>s.terminate())
 s.on('message',data=>{
   try{
     const packet=JSON.parse(data)
     if(packet?.revision!==room.revision)return
     if([0,1,2].includes(packet.course)&&packet.course!==room.course&&room.drivers.values().next().value===s){
       room.course=packet.course
       room.revision++
       room.shared.reset()
       for(const driver of room.drivers)driver.state=null
       announce(room)
       return
     }
     if(packet.action){
       if(room.shared.action(s,packet)===true)announce(room)
       return
     }
     const a=packet.state
     if(Array.isArray(a)&&(a.length===47||a.length===51)&&[0,1,2,3,4].includes(a[17])&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)){if(s.state&&s.state[18]!==a[17])room.shared.release(s);updateTruck(s,a)}
   }catch{}
 })
})
setInterval(()=>{
 for(const {drivers,shared} of rooms.values()){
   shared.advance(1/30)
   shared.broadcast()
   const states=JSON.stringify([...drivers].map(s=>s.state).filter(Boolean))
   for(const s of drivers)if(s.readyState===1&&!s.bufferedAmount)s.send(states)
 }
},33)
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Ridgeline RC listening on port '+server.address().port))
