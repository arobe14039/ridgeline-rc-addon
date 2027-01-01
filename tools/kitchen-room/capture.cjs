// Builds the Kitchen's room alone in a browser and writes its shapes to raw/: node capture.cjs [app folder] [out]
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright')
const APP=process.argv[2]??'/tmp/proto/app',OUT=process.argv[3]??'/tmp/proto/raw'
fs.mkdirSync(OUT,{recursive:true})
const mime={js:'text/javascript',html:'text/html',png:'image/png',jpg:'image/jpeg',webp:'image/webp',json:'application/json',wasm:'application/wasm'}
const page0=`<!doctype html><script type=importmap>{"imports":{"three":"./node_modules/three/build/three.module.js"}}</script><script type=module>
import * as T from './node_modules/three/build/three.module.js'
import {kitchenRoom} from './kitchenroom.js'
import {dinnerLamps} from './pizzascape.js'
import {table} from './pizzeria.js'
const send=(n,b)=>fetch('/put?n='+n,{method:'POST',body:b})
const put=async(kind,name,g,M,extra)=>{const a=g.attributes,info={kind,name,...extra,attr:{},index:null},parts=[];let at=0
 const add=q=>{const u=new Uint8Array(q.buffer,q.byteOffset,q.byteLength);parts.push(u);const o={at,n:q.length,t:q.constructor.name};at+=u.length;while(at%4){parts.push(new Uint8Array(1));at++}return o}
 for(const [k,v] of Object.entries(a))info.attr[k]={size:v.itemSize,...add(v.isInterleavedBufferAttribute?new Float32Array(Array.from({length:v.count*v.itemSize},(_,i)=>v.getComponent(i/v.itemSize|0,i%v.itemSize))):v.array)}
 if(g.index)info.index=add(g.index.array);info.M=M
 const id=list.length;info.id=id;list.push(info);await send(id+'.bin',new Blob(parts))}
const list=[]
window.go=async()=>{const t=performance.now(),scene=new T.Scene(),oak=new T.MeshStandardMaterial();oak.name='oak'
 const counter={x0:-60,x1:60,z0:-115,z1:99}
 const C=JSON.parse(new URLSearchParams(location.search).get('counter')||'null')??counter
 const up=kitchenRoom(scene,C,{east:table.x1,lamps:dinnerLamps,oak});up?.(0);scene.updateMatrixWorld(true)
 window.S=scene
 const built=performance.now()-t,U=[];let mat=null
 const meshes=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
 for(const o of meshes){const m=[o.material].flat()[0];if(m.isShaderMaterial&&m.uniforms.lampAt&&!mat)mat=m}
 await send('room.frag',mat.fragmentShader);await send('room.vert',mat.vertexShader)
 for(const [n,f] of [['pictures',null]]){for(const o of meshes){const m=[o.material].flat()[0];const key=(m.name||o.name).replace(/ /g,'');if(!m.map||done.has(key)||key==='oak')continue;done.add(key);for(const [k,t] of [['map',m.map],['bump',m.bumpMap]])if(t?.image?.toBlob){await send(key+'-'+k+'.png',await new Promise(r=>t.image.toBlob(r)))}}}
 if(location.hash==='#pics')return
 for(const o of meshes){const m=[o.material].flat()[0]
  await put(m.isShaderMaterial?'room':m.name||m.type,o.name,o.geometry,o.matrixWorld.toArray(),{count:o.isInstancedMesh?o.count:undefined,inst:o.isInstancedMesh?Array.from(o.instanceMatrix.array.slice(0,o.count*16)):undefined,parent:o.parent===scene?null:(o.parent.name||'group'),auto:o.matrixAutoUpdate,soft:m.userData.soft,color:m.color?.getHex(),transparent:m.transparent,opacity:m.opacity,rough:m.roughness,moverish:!!o.userData.move});o.geometry.dispose();o.geometry=new T.BufferGeometry()}
 const V=scene.userData.movers??{}
 const flat=(x,n)=>{if(!x)return [];if(x.isBufferGeometry)return [[n,x]];if(Array.isArray(x))return x.flatMap((y,i)=>flat(y,y?.name??n+'.'+i));if(typeof x==='object')return Object.entries(x).flatMap(([k,y])=>y?.isBufferGeometry?[[x.name??n+'.'+k,y,x]]:[]);return []}
 for(const k of ['tins','desk','list','extra'])for(const [n,g,src] of flat(V[k],k)){const plain=src?JSON.parse(JSON.stringify(src,(kk,v)=>v?.isBufferGeometry||v?.isMaterial||typeof v==='function'||v?.length>300&&typeof v!=='string'||v?.isBufferAttribute?undefined:v)):null;await put('mover:'+k,n,g,null,{src:plain})}
 const u=mat.uniforms;await send('meta.json',JSON.stringify({built,list,lampAt:u.lampAt.value.map(v=>v.toArray()),lampColor:u.lampColor.value.map(v=>v.toArray()),pane:u.pane.value.map(v=>v.toArray()),low:u.low.value.toArray(),high:u.high.value.toArray(),sun:u.sun.value.toArray(),movers:Object.keys(V)}))
 return {built,n:list.length}}
const done=new Set()
window.ready=1
</script>`
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');if(q.method==='POST'){const f=fs.createWriteStream(path.join(OUT,path.basename(u.searchParams.get('n'))));q.pipe(f);f.on('finish',()=>r.end('ok'));return}
 if(u.pathname==='/bake.html'){r.setHeader('content-type','text/html');return r.end(page0)}
 const f=path.join(APP,decodeURIComponent(u.pathname));fs.readFile(f,(e,b)=>{if(e){console.log('404',u.pathname);r.statusCode=404;return r.end()}r.setHeader('content-type',mime[f.split('.').pop()]??'application/octet-stream');r.end(b)})})
srv.listen(0,async()=>{const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--js-flags=--max-old-space-size=8192']})
 try{const p=await b.newPage();p.setDefaultTimeout(300000);p.on('pageerror',e=>console.log('ERR',e.message,(e.stack+'').slice(0,600)));p.on('console',m=>m.type()==='error'&&console.log('CON',m.text().slice(0,300)))
 await p.goto(`http://localhost:${srv.address().port}/bake.html?counter=${encodeURIComponent(process.env.COUNTER??'')}`);await p.waitForFunction(()=>window.ready,null,{timeout:25000})
 console.log(JSON.stringify(await p.evaluate(()=>go())))}catch(e){console.log(e.message.slice(0,800))}finally{await b.close();srv.close()}})
