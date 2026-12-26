const fs=require('fs'), {WebSocketServer}=require('ws')
const {createHash}=require('node:crypto')
// One build revision detects updates. Each resource has its own immutable URL.
const files=[
 'wings.js','rings.js','airplane.js','biplane.js','airfield.js','render.js','quality.js','lighting.js','surface.js',
 'network.js','flight.js','hoist.js','lab.js','camera.js','metrics.js','benchmark.js','showcase-k10.jpg','showcase-apex.jpg','showcase-cup.jpg','split.js','height.js','covers.js','helicopter.js','shared.js','props.js','debris.js','rescue.js','trials.js','ghost.js','times.js','driver.js','touch.js','menu.js','units.js','challenge.js','pins.js','crawls.js','gates.js','rally.js','rallyscape.js','race.js','airrace.js','racing.js','raceparts.js','racekit.js','builder.js','arrival.js','items.js','effects.js','itemmodels.js','raceitems.js',
 'jolt.js','vendor/jolt-1.1.2.js','vendor/JOLT-LICENSE.txt',
 'kitchen.js','offroad.js','offroadscape.js','tops.js','workshop.js','tabletop.js','playroom.js','yard.js','backyard.js','garden.js','finds.js','scans.js','scans.bin','scans-kitchen.bin','pantry.js','larder.js','clutter.js','bakes.js','life.js','scans-larder.bin','scans-pantry.bin','scan-pantry-color.webp','scan-pantry-relief.webp','scan-pantry-gloss.webp','stunts.js','bedroom.js','toys.js','kitchen.jpg','oak.jpg','red-rock.jpg','workshop.jpg','playroom.jpg','backyard.jpg','game.js','home.js','audio.js','rumble.js','ground.js','garage.js','garagebuilds.js','tuning.js','physics.js','drivetrain.js','driveline.js','vehicle.js','midget.js','jeep.js','wrangler.js','gymkhana.js','sportsman.js','livery.js','kdx.js','motorbike.js','models.js','weather.js','world.js','scans-items.bin',
 'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js',
 'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
 'node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',
 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2',
 'node_modules/@fontsource/barlow/files/barlow-latin-500-normal.woff2',
 'node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff2'
]
// Menu pictures, one per vehicle. See tools/vehicle-cards.cjs.
files.push(...fs.readdirSync(__dirname).filter(name=>/^(card|photo|scan|arrive)-[\w-]+\.webp$/.test(name)))
// Recordings and loops. See tools/build-sounds.py.
files.push(...fs.readdirSync(__dirname+'/sounds').map(name=>'sounds/'+name))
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
const urls={},imports={},immutable=new Map()
for(const [path,data] of assets){
 const url='/content'+path+'?v='+createHash('sha256').update(data).digest('hex').slice(0,20)
 immutable.set(url,data)
 urls[path.slice(1)]=url
 // Both the versioned entry and cached child modules use relative imports.
 if(path.endsWith('.js')&&path!=='/game.js'){
   imports[prefix+path]=url
   imports['/content'+path]=url
 }
}
imports.three=urls['node_modules/three/build/three.module.js']
const html=template.replaceAll('__ASSET_ROOT__/', '/')
 .replace(/url\(['"]?\/([^'")]+)['"]?\)/g,(match,file)=>urls[file]?'url("'+urls[file]+'")':match)
 .replace('__IMPORTS__',JSON.stringify({imports}))
 .replace('__IMAGES__',JSON.stringify(Object.fromEntries(Object.entries(urls).filter(([name])=>/\.(jpg|webp|bin)$/.test(name)))))
 .replace('__SOUNDS__',JSON.stringify(Object.fromEntries(Object.entries(urls).filter(([name])=>name.endsWith('.mp3')))))
 .replace('__ENTRY__',prefix+'/game.js').replaceAll('__BUILD_ID__',build)
const {createTimes,openStore,dropRoot,driverName,MAX_BODY}=require('./times.cjs')
const times=createTimes(openStore(process.env.RC_DATA??'/data'))
dropRoot()
// Small JSON posts from the game itself. The content type keeps other sites
// from posting through a visitor's browser.
function receive(req,res,run){
 if(req.method!=='POST'||!/^application\/json\b/.test(req.headers['content-type']||''))return res.writeHead(405).end()
 const parts=[]
 let size=0
 req.on('data',part=>{
   size+=part.length
   if(size<=MAX_BODY)parts.push(part)
   else if(!res.headersSent){res.writeHead(413,{Connection:'close'}).end();parts.length=0}
 })
 req.on('end',()=>{
   if(res.headersSent)return
   let changed=null
   try{changed=run(JSON.parse(Buffer.concat(parts)))}catch{}
   if(changed===null)return res.writeHead(400).end()
   res.writeHead(204).end()
   if(changed)for(const s of hub.clients)if(s.readyState===1)s.send('{"times":true}')
 })
}
const server=require('http').createServer((req,res)=>{
 const path=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 if(path==='/'||path==='/index.html'){
   const params=new URL(req.url,'http://local').searchParams
   const key=params.get('room')
   const initial=key?(rooms.get(key)??createRoom(key,params)).course:1
   return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html.replace('__COURSE__',initial))
 }
 if(path==='/lobbies.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(listLobbies(rooms)))
 if(path==='/room-code.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({code:newCode(rooms)}))
 if(path==='/room.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(findRoom(rooms,new URL(req.url,'http://local').searchParams.get('code'))))
 if(path==='/times.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(times.list(+new URL(req.url,'http://local').searchParams.get('course'))))
 if(path==='/times')return receive(req,res,body=>times.submit(body))
 if(path==='/driver')return receive(req,res,body=>times.rename(body.player,body.name))
 if(path.startsWith('/ghosts/')){
   const ghost=times.ghost(path.slice(8))
   if(!ghost)return res.writeHead(404).end()
   return res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'public, max-age=31536000, immutable'}).end(ghost)
 }
 if(path==='/build.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({build}))
 const versioned=path.startsWith(prefix+'/')
 const data=immutable.get(req.url)??assets.get(versioned?path.slice(prefix.length):path)
 if(!data)return res.writeHead(404).end()
 if(versioned||immutable.has(req.url))res.setHeader('Cache-Control','public, max-age=31536000, immutable')
 res.writeHead(200,{'Content-Type':path.endsWith('.js')?'text/javascript':path.endsWith('.jpg')?'image/jpeg':path.endsWith('.webp')?'image/webp':path.endsWith('.bin')?'application/octet-stream':path.endsWith('.mp3')?'audio/mpeg':path.endsWith('.txt')?'text/plain':'font/woff2'}).end(data)
})
const {sharedRoom,updateTruck}=require('./room.js')
const {createRoom,listLobbies,newCode,codeOf,findRoom}=require('./lobby.cjs')
const {createRace}=require('./raceroom.js')
const {createCrew}=require('./crew.js')
let id=0
const rooms=new Map()
const hub=new WebSocketServer({server,maxPayload:1024})
function announce(room){
 const host=room.drivers.values().next().value.id
 const names=Object.fromEntries([...room.drivers].map(s=>[s.id,s.name]))
 let slot=0
 for(const driver of room.drivers){
   if(driver.readyState===1)driver.send(JSON.stringify({host,code:room.code,course:room.course,revision:room.revision,slot,names,...room.mode&&{mode:room.mode}}))
   slot++
 }
}
function moveRoom(room,course){
 room.course=course
 room.revision++
 room.shared.reset()
 for(const driver of room.drivers)driver.state=null
 announce(room)
}
hub.on('connection',(s,r)=>{
 const params=new URL(r.url,'http://local').searchParams
 const key=params.get('room')||'public'
 if(!rooms.has(key))rooms.set(key,createRoom(key,params))
 const room=rooms.get(key)
 room.code??=codeOf(rooms,key)
 if(room.drivers.size>=8){s.close(4008,'Room full');return}
 room.shared??=sharedRoom(room)
 if(room.mode==='race')room.race??=createRace(room,{move:course=>moveRoom(room,course),crew:createCrew,hire:()=>++id})
 s.full=true
 s.id=++id
 s.name=driverName(params.get('driver'))||'Driver '+s.id
 room.drivers.add(s)
 s.send(JSON.stringify(s.id))
 room.race?.join(s,params.get('seat'))
 announce(room)
 if(room.race){
   s.send(JSON.stringify({race:room.race.snapshot()}))
   const things=room.race.allThings
   if(things)s.send(JSON.stringify({items:things}))
 }
 room.shared.welcome(s)
 s.on('close',()=>{
   room.shared.release(s)
   room.drivers.delete(s)
   room.race?.leave(s)
   if(room.drivers.size)announce(room)
   else {room.race?.close();room.shared.reset(true);rooms.delete(key)}
 })
 s.on('error',()=>s.terminate())
 s.on('message',data=>{
   try{
     const packet=JSON.parse(data)
     if(packet?.revision!==room.revision)return
     if(Number.isFinite(packet.ping)){s.send(JSON.stringify({pong:packet.ping}));return}
     if(driverName(packet.name)){s.name=driverName(packet.name);room.race?.renamed(s);announce(room);return}
     if(room.race){
       if(packet.race){room.race.message(s,packet.race);return}
       // Race control picks the course, and nobody tows or resets a race.
       if('course' in packet||packet.action||packet.state&&!room.race.drives(s))return
     }
     if([0,1,2,3,4].includes(packet.course)&&packet.course!==room.course&&room.drivers.values().next().value===s){
       moveRoom(room,packet.course)
       return
     }
     if(packet.action){
       if(room.shared.action(s,packet)===true)announce(room)
       return
     }
     if(packet.props){room.shared.settle(s,packet.props);return}
     const a=packet.state
     if(Array.isArray(a)&&(a.length===47||a.length===51||a.length===53)&&[0,1,2,3,4,5,6,7,8,9,10,11].includes(a[17])&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)){if(s.state&&(s.state[18]!==a[17]||s.state[52]!==a[51]))room.shared.release(s);updateTruck(s,a)}
   }catch{}
 })
})
// Opt-in container diagnostics. No player identifiers or positions are logged.
const profile=process.env.RC_PROFILE==='1'
let cpu=process.cpuUsage(),start=performance.now(),samples=[],worldMs=0
setInterval(()=>{
 const begin=profile?performance.now():0
 for(const {drivers,shared,race} of rooms.values()){
   const news=race?.tick(),things=race?.things()
   if(news){const text=JSON.stringify({race:news});for(const s of drivers)if(s.readyState===1)s.send(text)}
   if(things){const text=JSON.stringify({items:things});for(const s of drivers)if(s.readyState===1)s.send(text)}
   const stepStart=profile?performance.now():0
   shared.advance(1/30)
   if(profile)worldMs+=performance.now()-stepStart
   shared.broadcast()
   const states=JSON.stringify([...drivers,...race?.cars??[]].map(s=>s.state).filter(Boolean))
   for(const s of drivers)if(s.readyState===1&&!s.bufferedAmount)s.send(states)
 }
 if(profile){
   samples.push(performance.now()-begin)
   if(samples.length===150){
     const elapsed=performance.now()-start,usage=process.cpuUsage(cpu)
     samples.sort((a,b)=>a-b)
     console.log(JSON.stringify({drivers:hub.clients.size,cpuPct:(usage.user+usage.system)/10/elapsed,
       rssMiB:process.memoryUsage().rss/1048576,worldMs:worldMs/150,tickP95:samples[142],hz:150000/elapsed}))
     samples=[];worldMs=0;cpu=process.cpuUsage();start=performance.now()
   }
 }
},33)
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Ridgeline RC listening on port '+server.address().port))
