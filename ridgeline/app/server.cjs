const fs=require('fs'), {WebSocketServer}=require('ws')
const {createHash}=require('node:crypto')
// Snapshot exactly the public files. One changed dependency rotates the
// entire module graph, including the import map and font URLs.
const files=[
 'game.js','garage.js','tuning.js','physics.js','vehicle.js','models.js','weather.js','world.js',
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
const html=template.replaceAll('/node_modules/',prefix+'/node_modules/')
 .replace('src="/game.js"','src="'+prefix+'/game.js"').replace('__BUILD_ID__',build)
const server=require('http').createServer((req,res)=>{
 const path=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 if(path==='/'||path==='/index.html')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
 if(path==='/build.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({build}))
 const versioned=path.startsWith(prefix+'/')
 const data=assets.get(versioned?path.slice(prefix.length):path)
 if(!data)return res.writeHead(404).end()
 if(versioned)res.setHeader('Cache-Control','public, max-age=31536000, immutable')
 res.writeHead(200,{'Content-Type':path.endsWith('.js')?'text/javascript':'font/woff2'}).end(data)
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
