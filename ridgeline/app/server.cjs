const fs=require('fs'), {WebSocketServer}=require('ws')
const {createHash}=require('node:crypto')
const zlib=require('node:zlib')
// One build revision detects updates. Each resource has its own immutable URL.
const files=[
 'pizzeria.js','pizzasolids.js','pizzascape.js','pastalooks.js','trattoria.js','bells.js','bellscape.js','floorpiano.js','pianoscape.js','treasure.js','treasurescape.js','playthings.js','playthingscape.js','landmarks.js','landmarkscape.js','labscape.js','testgear.js','shed.js','outpost.js','nursery.js','gamesroom.js','gamescape.js','gameprops.js','indexed.js','scans-toys.bin','roomkit.js',
  'distance.js','pictures.js','vendor/basis_transcoder.js','vendor/basis_transcoder.wasm','vendor/BASIS-LICENSE.txt',
  'simmer.js','kitchenroom.js','kitchenpack.js','roompack.js','foodkit.js','lighter.js','loosepaper.js','roomsurface.js','loosedata.js','floordata.js','floorgames.js','lanepaint.js','trattoriawear.js','trialgear.js','news.js','cheesewedge.js','cheeseblocks.js','cheesecolor.js','roomshade.js','meshopt.js','kitchen-room.bin','kitchen-room-fine.bin','kitchen-ways.bin','kitchen-ways-fine.bin','kitchen-larder.bin','kitchen-larder-fine.bin','scan-way-pantryart-color.webp','scan-way-signs-color.webp','scan-way-paper-color.webp','scan-way-mouseseventies-color.webp','scan-way-mousearcade-color.webp','scan-way-mousepaper-color.webp','scan-way-mouseart-color.webp','roomsolid.js','kitchen-solid.bin','room-tiles.webp','papercraft.js','toaster.js','shelftrain.js','bubblewrap.js','muck.js','flour.js','cereal.js','kitchensolids.js',
 'wings.js','rings.js','airplane.js','biplane.js','paperplane.js','airfield.js','render.js','quality.js','device.js','memory.js','cull.js','crowd.js','bundle.js','glide.js','sway.js','lighting.js','surface.js',
 'network.js','talk.js','photo.js','dusk.js','lamplight.js','lampdata.js','headlights.js','blocked.js','moments.js','strikes.js','clock.js','wire.js','flight.js','hoist.js','lab.js','bay.js','physicslab.js','physicslabdata.js','physicslabscape.js','physicslabfloor.js','bayscape.js','camera.js','metrics.js','benchmark.js','showcase-cragjack.jpg','showcase-apex.jpg','showcase-skitter.jpg','split.js','height.js','covers.js','helicopter.js','shared.js','spawn.js','props.js','debris.js','loosesolids.js','rescue.js','trials.js','ghost.js','times.js','driver.js','touch.js','menu.js','units.js','challenge.js','pins.js','stages.js','trialkit.js','rocktrials.js','kitchentrials.js','playtrials.js','labtrials.js','yardtrials.js','stagekit.js','boulders.js','homemade.js','applause.js','stagescape.js','gates.js','checkpoints.js','rally.js','rallyscape.js','race.js','airrace.js','racing.js','raceparts.js','racekit.js','builder.js','arrival.js','items.js','kart.js','racefx.js','kickup.js','music.js','effects.js','itemmodels.js','raceitems.js','podium.js','skyitems.js','hazards.js', 'basin.js', 'basinsolids.js', 'basinkit.js', 'basinscape.js',
 'pad.js',
 'roamrules.js','roamwords.js','roamgames.js','roamhud.js','roammodels.js','roamrivals.js','roamwork.js','roamgrater.js','roambowl.js','roamfootball.js','roamjobs.js','roamsolid.js','roamtow.js','roamhook.js','roamtwine.js','roamtwinerules.js','roamlooks.js','roamrun.js','roamdare.js','roamdarerules.js','roamtask.js','roamhop.js','roamhoprules.js','roamspecials.js','roam-models.bin','roam-kitchen.bin',
 'jolt.js','vendor/jolt-1.1.2.js','vendor/JOLT-LICENSE.txt',
 'kitchen.js','megaramp.js','megarampscape.js','megarampsolids.js','rampcourse.js','ramplayout.js','rampmodels.js','ramptrial.js','roomtrials.js','roomparts.js','moverparts.js','movers.js','moverdata.js','moverpack.js','kitchen-room-movers.bin','racetrack.js','racecourses.js','raceislands.js','gardenprix.js','allotment.js','allotmentscape.js','beanstalk.js','gardensolids.js','crops.js','glasshouse.js','henhouse.js','gardenlife.js','gardenscape.js','gardenprops.js','gardenpests.js','treehouse.js','gardenpool.js','gardentable.js','gardenband.js','gardenpots.js','gardenpatch.js','gardencompost.js','canyonprix.js','canyonscape.js','canyonprops.js','canyonfloor.js','canyonmarvels.js','playprix.js','playscape.js','playprops.js','playshow.js','playyard.js','playnap.js','playfloor.js','playtune.js','trackkit.js','grandprix.js','grandprixscape.js','grandprixprops.js','offroad.js','offroadscape.js','tops.js','workshop.js','tabletop.js','playroom.js','yard.js','backyard.js','garden.js','insects.js','washday.js','cableway.js','pumpkins.js','evening.js','desert.js','wild.js','lying.js','deserttops.js','finds.js','scans.js','scans.bin','scans-desert.bin','scans-kitchen.bin','pantry.js','larder.js','toybox.js','toychest.js','toycastle.js','toydinos.js','loft.js','standing.js','toysolids.js','yardsolids.js','desertsolids.js','desertkit.js','gardenkit.js','clutter.js','airshow.js','bakes.js','life.js','scans-larder.bin','scans-hob.bin','scans-pantry.bin','scan-pantry-color.webp','scan-pantry-relief.webp','scan-pantry-gloss.webp','stunts.js','bedroom.js','toys.js','kitchen.jpg','oak.jpg','red-rock.jpg','workshop.jpg','training.jpg','grandprix.jpg','gardenprix.jpg','canyonprix.jpg','playprix.jpg','playroom.jpg','backyard.jpg','game.js','home.js','audio.js','rumble.js','ground.js','garage.js','garagebuilds.js','tuning.js','physics.js','drivetrain.js','driveline.js','vehicle.js','crumpet.js','thistlejack.js','brackenback.js','whirligust.js','tussock.js','livery.js','nettlewasp.js','rigkit.js','tallorder.js','skitter.js','claycomet.js','cragjack.js','dustbaron.js','fernowl.js','motorbike.js','models.js','weather.js','world.js','catalog.js','account.js','saves.js','renamed.js','sync.js','tirehump.js','soccer.js','skittles.js','rockery.js','tanktrap.js','campfire.js','grandprixshow.js','grandprixgiants.js','floor.js',
 'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js',
 'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js',
 'node_modules/three/build/three.module.js','node_modules/three/build/three.core.js',
 'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2',
 'node_modules/@fontsource/barlow/files/barlow-latin-500-normal.woff2',
 'node_modules/@fontsource/barlow/files/barlow-latin-700-normal.woff2'
]
// Menu pictures, one per vehicle. See tools/vehicle-cards.cjs.
files.push(...fs.readdirSync(__dirname).filter(name=>/^(card|photo|scan|arrive)-[\w-]+\.webp$/.test(name)))
// Compressed copies of pictures, except where the picture has changed since. See
// tools/pack-textures.mjs.
for(const [name,sha] of Object.entries(JSON.parse(fs.readFileSync(__dirname+'/packed.json','utf8')))){
 const copy='packed/'+name.replace(/\.\w+$/,'.ktx2')
 if(fs.existsSync(__dirname+'/'+copy)&&fs.existsSync(__dirname+'/'+name)&&createHash('sha256').update(fs.readFileSync(__dirname+'/'+name)).digest('hex').startsWith(sha))files.push(copy)
 else console.warn('Compressed picture out of date, using the original: '+name)
}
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
// Every module the game imports, so the browser asks for all of them at once and
// not one level of imports after another. The entry comes first.
function modules(){
 const list=[prefix+'/game.js'],seen=new Set(['/game.js'])
 const walk=path=>{
   const text=assets.get(path).toString()
   for(const [,from] of text.matchAll(/(?:^|[\s;}])(?:import|export)\s*(?:[\w$*{}\s,]*?from\s*)?['"]([^'"]+)['"]/g)){
     const next=from==='three'?'/node_modules/three/build/three.module.js':require('node:path').posix.resolve(require('node:path').posix.dirname(path),from)
     if(seen.has(next)||!assets.has(next))continue
     seen.add(next);list.push(urls[next.slice(1)]);walk(next)
   }
 }
 walk('/game.js')
 return list
}
const html=template.replaceAll('__ASSET_ROOT__/', '/')
 .replace(/url\(['"]?\/([^'")]+)['"]?\)/g,(match,file)=>urls[file]?'url("'+urls[file]+'")':match)
 .replace('__PRELOADS__',()=>modules().map(url=>'<link rel="modulepreload" href="'+url+'">').join('\n'))
 .replace('__IMPORTS__',JSON.stringify({imports}))
 .replace('__IMAGES__',JSON.stringify(Object.fromEntries(Object.entries(urls).filter(([name])=>/\.(jpg|webp|bin|ktx2)$|basis_transcoder/.test(name)))))
 .replace('__SOUNDS__',JSON.stringify(Object.fromEntries(Object.entries(urls).filter(([name])=>name.endsWith('.mp3')))))
 .replace('__ENTRY__',prefix+'/game.js').replaceAll('__BUILD_ID__',build)
// Compressed copies, made one at a time after the server is up, so a small
// computer starts as fast as before. Until one is ready the plain file is sent.
// Browsers only take Brotli over https, which a proxy in front may provide.
const packed=new Map()
const deflate=(data,kind)=>new Promise((done,fail)=>{
 const end=(error,out)=>error?fail(error):done(out)
 if(kind==='br')zlib.brotliCompress(data,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:9,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:data.length}},end)
 else zlib.gzip(data,{level:9},end)
})
async function compress(){
 for(const kind of ['gzip','br'])for(const [path,data] of assets){
   if(!/\.(js|bin|txt)$/.test(path)||data.length<1024)continue
   const out=await deflate(data,kind)
   if(out.length<data.length*.95)packed.set(data,{...packed.get(data),[kind]:out})
 }
}
// The page differs only in the course it opens on. From 5 on they are for races only.
const pages=Array.from({length:9},(_,course)=>{
 const data=Buffer.from(html.replace('__COURSE__',course))
 packed.set(data,{gzip:zlib.gzipSync(data)})
 return data
})
function send(req,res,data,headers){
 const wanted=String(req.headers['accept-encoding']??''),copies=packed.get(data)
 const kind=copies?.br&&/\bbr\b/.test(wanted)?'br':copies?.gzip&&/\bgzip\b/.test(wanted)?'gzip':null
 const body=kind?copies[kind]:data
 res.writeHead(200,{'X-Content-Type-Options':'nosniff',Vary:'Accept-Encoding',...headers,'Content-Length':body.length,...kind&&{'Content-Encoding':kind}})
 res.end(req.method==='HEAD'?undefined:body)
}
const {createTimes,openStore,dropRoot,driverName,MAX_BODY}=require('./times.cjs')
const {createMembers}=require('./members.cjs'),{createAccounts}=require('./account.cjs'),{createPayments}=require('./payments.cjs'),{createMail}=require('./mail.cjs'),{openAdmin}=require('./admin.cjs')
const {catalog,itemOf,keyOf}=require('./catalog.js')
const DATA=process.env.RC_DATA??'/data'
const times=createTimes(openStore(DATA))
const memberStore=openStore(DATA,'members','Accounts')
// Keys and passwords from the Configuration tab in Home Assistant, readable only
// before the server gives up root. A server elsewhere sets them in its environment.
const secrets=(()=>{
 let saved={}
 try{saved=JSON.parse(fs.readFileSync(DATA+'/options.json','utf8'))}catch{}
 return name=>String(process.env['RC_'+name.toUpperCase()]??saved[name]??'')
})()
dropRoot()
const members=createMembers(memberStore)
const payments=createPayments({key:secrets('stripe_key'),webhook:secrets('stripe_webhook_secret')})
const mail=createMail({host:secrets('mail_host'),port:secrets('mail_port')||587,user:secrets('mail_user'),password:secrets('mail_password'),from:secrets('mail_from')})
const accounts=createAccounts({members,mail,payments,adopt(was,player){if(times.adopt(was,player))newTimes()}})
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
   if(changed)newTimes()
 })
}
// A vehicle taken out of the game leaves the boards too, but its times are kept.
function shownTimes(course){
 const list=times.list(course)
 for(const [id,rows] of Object.entries(list.boards))list.boards[id]=rows.filter(row=>members.stateOf('vehicle:'+row.vehicle)!=='hidden')
 return list
}
const {printOf,isPrint,readBlocks,rude,createManners,MAX_BLOCKS}=require('./manners.cjs')
const manners=createManners(members)
// Who asks for a lobby: sent along by home.js, so nobody lands with somebody they blocked.
const printFrom=player=>/^[a-f0-9]{32}$/.test(player??'')?printOf(player):null
function asking(req){
 const print=printFrom(req.headers['x-driver'])
 return {print,blocks:new Set(readBlocks(String(req.headers['x-blocks']??'').split(','))),kept:manners.kept(print)}
}
const newTimes=()=>{for(const s of hub.clients)if(s.readyState===1)s.send('{"times":true}')}
// Nothing that one visitor sends may stop the game for the others.
const server=require('http').createServer((req,res)=>{
 try{answer(req,res)}
 catch(e){
   console.error('A page could not be served',e)
   if(res.headersSent)res.destroy();else res.writeHead(500).end()
 }
})
function answer(req,res){
 const path=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 if(path==='/'||path==='/index.html'){
   const params=new URL(req.url,'http://local').searchParams
   const key=params.get('room'),preview=params.get('preview')
   // The owner's look at the game as a new player would see it with locks on.
   if(preview)res.setHeader('Set-Cookie','rc_preview='+(preview==='guest'?'1; Path=/':'; Path=/; Max-Age=0')+'; HttpOnly; SameSite=Lax')
   const initial=key?(rooms.get(key)??createRoom(key,params)).course:1
   return send(req,res,pages[initial],{'Content-Type':'text/html; charset=utf-8'})
 }
 if(path==='/lobbies.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(listLobbies(rooms,asking(req))))
 if(path==='/room-code.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({code:newCode(rooms)}))
 if(path==='/quick.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(quickPlay(rooms,{who:asking(req),seat:new URL(req.url,'http://local').searchParams.get('seat')?.slice(0,64)})))
 if(path==='/room.json')return res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(findRoom(rooms,new URL(req.url,'http://local').searchParams.get('code'))))
 if(path==='/times.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({...shownTimes(+new URL(req.url,'http://local').searchParams.get('course')),closed:accounts.boardClosed(req)}))
 // A guest cannot race under a member's name.
 const named=body=>typeof body?.name==='string'&&typeof body.player==='string'?{...body,name:accounts.nameFor(accounts.who(req)?.id,driverName(body.name),body.player.slice(0,3))}:body
 if(path==='/times'||path==='/driver'){
   if(accounts.boardClosed(req)){req.resume();return res.writeHead(403).end()}
   return receive(req,res,path==='/driver'?body=>times.rename(body.player,named(body).name):body=>accounts.barred(req).has('vehicle:'+currentId(String(body?.vehicle)))?null:times.submit(named(body)))
 }
 if(path.startsWith('/ghosts/')){
   const ghost=times.ghost(path.slice(8))
   if(!ghost)return res.writeHead(404).end()
   return res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'public, max-age=31536000, immutable'}).end(ghost)
 }
 if(accounts.serve(req,res,path))return
 if(path==='/build.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({build}))
 const versioned=path.startsWith(prefix+'/')
 const data=immutable.get(req.url)??assets.get(versioned?path.slice(prefix.length):path)
 if(!data)return res.writeHead(404).end()
 if(versioned||immutable.has(req.url))res.setHeader('Cache-Control','public, max-age=31536000, immutable')
 send(req,res,data,{'Content-Type':path.endsWith('.js')?'text/javascript':path.endsWith('.jpg')?'image/jpeg':path.endsWith('.webp')?'image/webp':/\.(bin|ktx2)$/.test(path)?'application/octet-stream':path.endsWith('.wasm')?'application/wasm':path.endsWith('.mp3')?'audio/mpeg':path.endsWith('.txt')?'text/plain':'font/woff2'})
}
const {sharedRoom,updateTruck,kitchenWorld}=require('./room.js')
const {createRoam}=require('./roamroom.js'),{marksOf}=require('./roamhoprules.js')
const {createRoom,listLobbies,newCode,codeOf,findRoom,seatsOf,quickPlay,setListed,OPEN}=require('./lobby.cjs')
const {createRace}=require('./raceroom.js')
const {createWire}=require('./wire.js')
const {createPace,readSay}=require('./talk.js')
const {createCrew}=require('./crew.js')
const {vehicles}=require('./models.js')
const {currentId}=require('./renamed.js')
let id=0
const rooms=new Map()
const hub=new WebSocketServer({server,maxPayload:1024})
// A phone that loses its connection never says so. Without an answer to two
// checks in a row its seat is given back.
const BEAT=+process.env.RC_BEAT||15000
setInterval(()=>{
 for(const s of hub.clients){
   if(s.quiet>=2){s.terminate();continue}
   s.quiet=(s.quiet??0)+1;s.ping()
 }
},BEAT).unref()
function announce(room){
 if(!room.drivers.size)return
 const host=(room.race?.host??room.drivers.values().next().value).id
 const names=Object.fromEntries([...room.drivers].map(s=>[s.id,s.name])),tops=Object.fromEntries([...room.drivers].filter(s=>s.top).map(s=>[s.id,s.top])),hops=Object.fromEntries([...room.drivers].filter(s=>s.hop).map(s=>[s.id,s.hop]))
 let slot=0
 for(const driver of room.drivers){
   if(driver.readyState===1)driver.send(JSON.stringify({host,code:room.code,course:room.course,revision:room.revision,slot,names,...Object.keys(tops).length&&{tops},...Object.keys(hops).length&&{hops},...room.mode&&{mode:room.mode},...!room.standing&&!room.mode&&{listed:room.listed},...room.evening&&{evening:true}}))
   slot++
 }
}
// Returns whether the name changed.
function callName(s,wanted){
 const old=s.name
 s.wanted=driverName(wanted)||'Driver '+s.id
 s.name=accounts.nameFor(s.member,s.wanted,s.id%1000)
 // Strangers do not get to see a rude one. Friends in a private lobby call each other what they like.
 if(s.room?.listed&&rude(s.name)){
   s.name='Driver '+s.id
   if(s.name!==old&&s.readyState===1)s.send(JSON.stringify({notice:'That name is not for public lobbies. Others see you as '+s.name+'.'}))
   return s.name!==old
 }
 if(s.name!==s.wanted&&s.name!==old&&s.readyState===1)s.send(JSON.stringify({notice:'A member has the name '+s.wanted+'. Others see you as '+s.name+'.'}))
 return s.name!==old
}
// Tells each driver whom in this room they blocked, so their menu says so.
function hush(room){
 for(const s of room.drivers)if(s.blocks.size||s.hushed){
   const quiet=[...room.drivers].filter(d=>s.blocks.has(d.print)).map(d=>d.id),text=quiet.join()
   if(text===(s.hushed??''))continue
   s.hushed=text
   if(s.readyState===1)s.send(JSON.stringify({quiet}))
 }
}
// Out of the room and not back in while it lasts, with everyone on the same screen.
function sendAway(room,gone){
 room.removed??=new Set()
 for(const d of [...room.drivers])if(d===gone||gone.party&&d.party===gone.party){if(d.seat)room.removed.add(d.seat);d.close(REMOVED,'Removed')}
}
function moveRoom(room,course){
 room.course=course
 room.revision++
 room.shared.reset()
 room.roam?.reset()
 for(const driver of room.drivers){driver.state=null;driver.trial=false}
 announce(room)
}
// The locks a connection has to respect changed: its own, or everyone's.
members.onChange(member=>{
 for(const s of hub.clients)if(member===null||s.member===member){
   accounts.refresh(s)
   if(s.readyState===1)s.send('{"account":true}')
 }
})
// The code a browser closes with when its driver picks Leave, and how long an
// empty race waits for the others.
const LEFT=4001,REMOVED=4003,KEEP=+process.env.RC_KEEP||20000
function shut(key,room){
 if(rooms.get(key)!==room)return
 room.race?.close();room.shared?.reset(true);room.roam?.dispose();rooms.delete(key)
}
hub.on('connection',(s,r)=>{
 // First of all: junk from a connection that is turned away counts too.
 s.on('error',()=>s.terminate())
 // Not new URL: that throws on an address no browser would send.
 const params=new URLSearchParams(r.url.split('?').slice(1).join('?'))
 const key=params.get('room')||'public'
 accounts.greet(s,r)
 // The same browser again: its old connection is dead, or soon will be.
 const page=params.get('page')?.slice(0,64)||null
 if(page)for(const old of rooms.get(key)?.drivers??[])if(old.page===page){old.away=true;rooms.get(key).drivers.delete(old);rooms.get(key).shared?.release(old);old.terminate()}
 // A race that everybody left is only kept for them.
 const kept=rooms.get(key)
 if(kept&&!kept.drivers.size&&kept.race){
   clearTimeout(kept.idle)
   if(!kept.race.knows(params.get('seat')))shut(key,kept)
 }
 if(!rooms.has(key)){
   const made=createRoom(key,params)
   // Whoever opens a room can only open it on a course they may use.
   if(!accounts.may(s,'course',made.course))made.course=1
   rooms.set(key,made)
 }
 const room=rooms.get(key)
 room.code??=codeOf(rooms,key)
 room.standing=key===OPEN.room
 const print=printFrom(params.get('player'))??printOf(params.get('seat')||String(Math.random()))
 // The owner keeps this browser out of public lobbies. Its private ones still work.
 if(manners.kept(print)&&room.listed){
   if(!room.standing&&!room.drivers.size&&key!=='race')room.listed=false
   else{s.close(REMOVED,'Kept out');if(!room.drivers.size)shut(key,room);return}
 }
 if(room.drivers.size&&room.drivers.values().next().value.blocks.has(print)){s.close(REMOVED,'Blocked');return}
 // The host sent this browser away, for as long as the room lasts.
 if(room.removed?.has(params.get('seat')?.slice(0,64))){s.close(REMOVED,'Removed');return}
 if(room.drivers.size>=seatsOf(room)){s.close(4008,'Room full');return}
 room.shared??=sharedRoom(room)
 room.wire??=createWire()
 if(room.mode!=='race')room.roam??=createRoam(room,{hire:()=>++id,world:kind=>kitchenWorld(kind)})
 if(room.mode==='race')room.race??=createRace(room,{move:course=>moveRoom(room,course),crew:createCrew,hire:()=>++id,may:(s,car)=>accounts.may(s,'vehicle',car),shown:car=>members.stateOf(keyOf('vehicle',car))!=='hidden'})
 s.full=true
 s.on('pong',()=>{s.quiet=0})
 s.page=page
 s.party=params.get('party')?.slice(0,64)||null
 s.seat=params.get('seat')?.slice(0,64)||null
 s.may=createPace(performance.now())
 s.id=++id
 s.print=print;s.blocks=new Set();s.room=room
 callName(s,params.get('driver')||'Driver '+s.id)
 room.drivers.add(s)
 members.count('visit')
 if(keyOf('course',room.course))members.count('course',keyOf('course',room.course))
 s.send(JSON.stringify(s.id))
 room.race?.join(s,params.get('seat'),page)
 announce(room)
 if(room.race){
   s.send(JSON.stringify({race:room.race.snapshot()}))
   const things=room.race.allThings
   if(things)s.send(JSON.stringify({items:things}))
 }
 room.shared.welcome(s)
 if(room.roam)s.send(room.roam.hello())
 s.on('close',code=>{
   if(!s.away)room.shared.release(s)
   room.drivers.delete(s)
   room.race?.leave(s,code===LEFT)
   if(room.drivers.size)announce(room)
   // Someone who lost the connection finds the race still going.
   else if(!s.away&&code!==LEFT&&room.race&&['load','count','race','results'].includes(room.race.phase)){clearTimeout(room.idle);room.idle=setTimeout(()=>{if(!room.drivers.size)shut(key,room)},KEEP)}
   else if(!s.away)shut(key,room)
 })
 s.on('message',data=>{
   try{
     const packet=JSON.parse(data)
     if(packet&&'pass' in packet){accounts.present(s,packet.pass);if(callName(s,s.wanted)){room.race?.renamed(s);announce(room)};return}
     // The players this browser blocked, in parts, as soon as it is here.
     if(packet&&Array.isArray(packet.blocks)){for(const p of readBlocks(packet.blocks))if(s.blocks.size<MAX_BLOCKS)s.blocks.add(p);hush(room);return}
     if(isPrint(packet?.unblock)){s.blocks.delete(packet.unblock);hush(room);return}
     // Blocked: not heard, and not in a lobby together if it can be helped. A report does that too.
     if(Number.isInteger(packet?.block)){
       const other=[...room.drivers].find(d=>d.id===packet.block)
       if(!other||other===s||other.print===s.print||other.party&&other.party===s.party)return
       const told=packet.why!==undefined&&manners.report(s,other,packet.why,room.listed?room.name:'Private lobby')
       if(s.blocks.size>=MAX_BLOCKS)s.blocks.delete(s.blocks.values().next().value)
       s.blocks.add(other.print)
       s.send(JSON.stringify({blocked:{print:other.print,name:other.name,...packet.why!==undefined&&{told}}}))
       hush(room)
       if(!room.race&&room.drivers.values().next().value===s)sendAway(room,other)
       return
     }
     if(packet?.revision!==room.revision)return
     if(Number.isFinite(packet.ping)){s.send(JSON.stringify({pong:packet.ping}));return}
     if(driverName(packet.name)){callName(s,packet.name);room.race?.renamed(s);announce(room);return}
     if(room.race){
       if(packet.race){room.race.message(s,packet.race);return}
       // Race control picks the course, and nobody tows or resets a race.
       if('course' in packet||packet.action||packet.state&&!room.race.drives(s))return
     }
     if([0,1,2,3,4].includes(packet.course)&&packet.course!==room.course&&room.drivers.values().next().value===s){
       if(!accounts.may(s,'course',packet.course)){s.send(JSON.stringify({notice:itemOf(keyOf('course',packet.course)).name+' is locked.'}));return}
       members.count('course',keyOf('course',packet.course),room.drivers.size)
       moveRoom(room,packet.course)
       return
     }
     // A golden nut by its number or a Kitchen job, done for the first time: the others read it.
     if(packet.deed!==undefined){const w=packet.deed;if(room.race||!(Number.isInteger(w)&&w>=0&&w<100||typeof w==='string'&&/^[a-z]{2,12}$/.test(w))||!s.may(performance.now()))return;for(const other of room.drivers)if(other!==s&&other.readyState===1&&!other.blocks.has(s.print))other.send(JSON.stringify({deed:[s.id,w]}));return}
    // What a driver wears on the antenna, one of roamlooks.js.
     if(packet.roam?.do==='wear'){const {top}=packet.roam;if(Number.isInteger(top)&&top>=0&&top<20&&top!==(s.top??0)){s.top=top;announce(room)}return}
     // The longest jumps and best stops at the Victory Hop.
     if(packet.roam?.do==='hop'){const marks=marksOf(packet.roam.marks);if(marks&&JSON.stringify(marks)!==JSON.stringify(s.hop??null)){s.hop=marks;announce(room)}return}
     if(packet.roam){room.roam?.message(s,packet.roam);return}
     // Horns and greetings go to everybody else. No text is ever passed on.
     if('say' in packet){
       const said=room.race?null:readSay(packet)
       if(!said||!s.may(performance.now()))return
       for(const other of room.drivers)if(other!==s&&other.readyState===1&&!other.blocks.has(s.print))other.send(JSON.stringify({said:[s.id,said.say,...said.at?[said.at]:[]],...s.party&&s.party===other.party&&{near:true}}))
       return
     }
     if(typeof packet.listed==='boolean'){if(room.drivers.values().next().value===s&&!(packet.listed&&manners.kept(s.print))&&setListed(key,room,packet.listed,s.name)){for(const d of room.drivers)callName(d,d.wanted);announce(room)};return}
     // The host turns the evening on and off for everybody.
     if(typeof packet.evening==='boolean'){
       if(room.race||room.evening===packet.evening||room.drivers.values().next().value!==s||!s.may(performance.now()))return
       room.evening=packet.evening;announce(room);return
     }
     // The host sends somebody away, with everyone on the same screen.
     if(Number.isInteger(packet.remove)){
       if(room.race||room.drivers.values().next().value!==s)return
       const gone=[...room.drivers].find(d=>d.id===packet.remove)
       if(!gone||gone===s||gone.party&&gone.party===s.party)return
       sendAway(room,gone)
       return
     }
     if(packet.action){
       if(room.shared.action(s,packet)===true){room.roam?.reset();announce(room)}
       return
     }
     if(typeof packet.trial==='boolean'){if(!room.race)room.shared.trial(s,packet.trial);return}
     if(packet.props){room.shared.settle(s,packet.props);return}
     const a=packet.state
     if(Array.isArray(a)&&(a.length===47||a.length===51||a.length===53||a.length===54)&&vehicles[a[17]]&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)){if(!accounts.may(s,'vehicle',a[17]))return;if(s.driving!==a[17]){s.driving=a[17];members.count('vehicle',keyOf('vehicle',a[17]))}if(s.state&&(s.state[18]!==a[17]||s.state[52]!==a[51]))room.shared.release(s);updateTruck(s,a)}
   }catch{}
 })
})
// Opt-in container diagnostics. No player identifiers or positions are logged.
const profile=process.env.RC_PROFILE==='1'
let cpu=process.cpuUsage(),start=performance.now(),samples=[],worldMs=0
let tick=0
setInterval(()=>{
 tick=(tick+1)%1e6
 const begin=profile?performance.now():0
 for(const room of rooms.values()){
   const {drivers,shared,race}=room
   try{
     const news=race?.tick(),things=race?.things()
     if(news){const text=JSON.stringify({race:news});for(const s of drivers)if(s.readyState===1)s.send(text)}
     if(things){const text=JSON.stringify({items:things});for(const s of drivers)if(s.readyState===1)s.send(text)}
     room.roam?.tick(.033)
     for(const told of [room.roam?.text(),room.roam?.progress()])if(told)for(const s of drivers)if(s.readyState===1)s.send(told)
     const stepStart=profile?performance.now():0
     shared.advance(1/30)
     if(profile)worldMs+=performance.now()-stepStart
     shared.broadcast()
     const {wire}=room,text=wire.pack([...drivers,...race?.cars??[],...room.roam?.cars??[]].map(s=>s.state).filter(Boolean)),fits=wire.fresh&&JSON.stringify({fits:wire.fresh})
     for(const s of drivers)if(s.readyState===1){
       // Parts always go out, before the first car that has them.
       if(!s.fitted){s.fitted=true;s.send(JSON.stringify({fits:wire.all}))}
       else if(fits)s.send(fits)
       if(!s.bufferedAmount){
         // Everything once, then the far ones less often. In a race everybody is near.
         s.send(text(s.id,s.told&&!race&&drivers.size>8?tick:-1));s.told=true
       }
     }
   }catch(e){
     // Somebody may have missed new parts: everyone gets them all again.
     room.wire=createWire();for(const s of drivers)s.fitted=false
     // One room in trouble must not stop the others.
     if(!room.failed)console.error('A room could not be updated',e)
     room.failed=true
   }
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
// Housekeeping: usage counts, a daily copy of the member file, unpaid purchases.
if(members.ok){
 const tidy=()=>{try{members.tidy()}catch(e){console.error('The member file could not be tidied: '+e.message)}}
 tidy()
 setInterval(()=>{try{members.flush()}catch(e){console.error('Usage was not saved: '+e.message)}},60000).unref()
 setInterval(tidy,3600000).unref()
 setInterval(accounts.sweep,300000).unref();accounts.sweep()
}
// The owner's control room has its own port, which only Home Assistant can reach.
openAdmin({manners,keepOut(print){for(const room of rooms.values())if(room.listed)for(const d of [...room.drivers])if(d.print===print)d.close(REMOVED,'Kept out')},members,payments,mail,times,newTimes,rooms,hub,pictures:name=>assets.get('/'+name),reset:secrets('reset_control_room')==='true'})
// Update or restart: hang up properly, so browsers reconnect at once.
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{
 try{members.close()}catch(e){console.error(e)}
 for(const s of hub.clients)s.close(1012,'Restarting')
 server.close(()=>process.exit(0));server.closeIdleConnections?.()
 setTimeout(()=>process.exit(0),1500).unref()
})
compress().catch(e=>console.error('Compression unavailable',e))
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Ridgeline RC listening on port '+server.address().port))
