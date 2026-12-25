// Packs the Poly Haven scans (CC0) behind the race items into one mesh file and
// three shared pictures, in the format scanSet() in scans.js reads.
//   npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
//   node tools/build-item-scans.mjs <cache folder>
// Run it from a folder with those packages. It downloads what the cache lacks.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import * as T from '../ridgeline/app/node_modules/three/build/three.module.js'
const from=createRequire(process.cwd()+'/x.js'),load=name=>import(pathToFileURL(from.resolve(name)))
const {NodeIO}=await load('@gltf-transform/core'),{KHRONOS_EXTENSIONS}=await load('@gltf-transform/extensions')
const {weld,simplify,prune,flatten,join,transformMesh}=await load('@gltf-transform/functions')
const {MeshoptSimplifier}=await load('meshoptimizer'),sharp=from('sharp')
const cache=process.argv[2]||'scans',app=new URL('../ridgeline/app/',import.meta.url)
// id: [asset, parts, turn in degrees, longest side in game units, triangles, brighten]
// A row without a size only lends its picture: the peel is cut from the bananas.
const list={
 parcel:['cardboard_box_01',/./,[0,0,0],1.36,1100],
 mouse:['street_rat',/./,[0,180,0],3,2600,2],
 can:['metal_jerrycan',/./,[0,0,0],1.5,1500,1.25],
 radio:['vintage_radio_transceiver',/^vintage_radio_transceiver(_dial|_antenna)?$/,[0,0,0],1.5,3600,1.2],
 tire:['old_tyre',/./,[0,0,0],1.3,1500,1.3],
 tape:['medical_tape',/./,[0,0,0],1,500],
 peel:['bananas']
}
const get=async url=>Buffer.from(await(await fetch(url)).arrayBuffer())
async function download(asset){
 const dir=cache+'/'+asset,file=dir+'/scene.gltf'
 if(fs.existsSync(file))return file
 const spec=JSON.parse(await get('https://api.polyhaven.com/files/'+asset)).gltf['1k'].gltf
 for(const [path,{url}] of Object.entries(spec.include)){
   fs.mkdirSync(dir+'/'+path.split('/').slice(0,-1).join('/'),{recursive:true});fs.writeFileSync(dir+'/'+path,await get(url))
 }
 fs.writeFileSync(file,await get(spec.url))
 return file
}
await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS)
const TILE=512,WIDE=2048,HIGH=1024,tiles=new Map(),D=Math.PI/180
function tile(m,light=1){
 const name=m.getName()
 if(!tiles.has(name)){
   const n=tiles.size;if(n>=8)throw Error('Picture is full')
   tiles.set(name,{x:n%4*TILE,y:(n>>2)*TILE,light,maps:[m.getBaseColorTexture(),m.getNormalTexture(),m.getMetallicRoughnessTexture()].map(t=>Buffer.from(t.getImage()))})
 }
 return tiles.get(name)
}
const meshes={},blobs=[];let offset=0
const put=a=>{const at=offset,b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=Buffer.alloc((4-b.length%4)%4);blobs.push(b,pad);offset+=b.length+pad.length;return at}
for(const [id,[asset,part,turn,longest,triangles,light]] of Object.entries(list)){
 const doc=await io.read(await download(asset)),root=doc.getRoot()
 if(!part){tile(root.listMaterials()[0]);continue}
 for(const n of root.listNodes())if(n.getMesh()&&!part.test(n.getName()))n.dispose()
 await doc.transform(prune({keepSolidTextures:true}),flatten(),weld(),join(),weld())
 let count=0
 for(const m of root.listMeshes())for(const p of m.listPrimitives())count+=p.getIndices().getCount()/3
 await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,triangles/count),error:.05}))
 const R=new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn.map(v=>v*D))),box=new T.Box3(),v=new T.Vector3()
 const nodes=root.listNodes().filter(n=>n.getMesh()).map(n=>[n,R.clone().multiply(new T.Matrix4().fromArray(n.getMatrix()))])
 for(const [n,M] of nodes)for(const p of n.getMesh().listPrimitives()){const a=p.getAttribute('POSITION');for(let i=0;i<a.getCount();i++)box.expandByPoint(v.fromArray(a.getElement(i,[])).applyMatrix4(M))}
 const c=box.getCenter(new T.Vector3()),s=longest/Math.max(...box.getSize(new T.Vector3()).toArray()),S=new T.Matrix4().makeScale(s,s,s).multiply(new T.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z))
 const pos=[],nor=[],uv=[],idx=[]
 for(const [n,M] of nodes){
   transformMesh(n.getMesh(),S.clone().multiply(M).toArray())
   for(const p of n.getMesh().listPrimitives()){
     const spot=tile(p.getMaterial(),light),base=pos.length/3,P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),I=p.getIndices()
     for(let i=0;i<P.getCount();i++){
       pos.push(...P.getElement(i,[]));nor.push(...N.getElement(i,[]))
       const t=U.getElement(i,[]).map(q=>Math.max(.003,Math.min(.997,q<-.01||q>1.01?q-Math.floor(q):q)))
       uv.push((spot.x+t[0]*TILE)/WIDE,(spot.y+t[1]*TILE)/HIGH)
     }
     for(let i=0;i<I.getCount();i++)idx.push(base+I.getScalar(i))
   }
 }
 const size=[0,1,2].map(k=>pos.reduce((m,q,i)=>i%3===k?Math.max(m,Math.abs(q)):m,0))
 meshes[id]={size:size.map(q=>+q.toFixed(4)),vertices:pos.length/3,indices:idx.length,
   p:put(Int16Array.from(pos,(q,i)=>Math.round(q/size[i%3]*32767))),n:put(Int8Array.from(nor,q=>Math.round(q*127))),u:put(Uint16Array.from(uv,q=>Math.round(q*65535))),i:put(Uint16Array.from(idx))}
 console.log(id,size.map((n,k)=>(k===1?n:2*n).toFixed(2)).join(' x '),count,'->',idx.length/3)
}
const head=Buffer.from(JSON.stringify(meshes)),size=Buffer.alloc(4),pad=Buffer.alloc((4-head.length%4)%4,32)
size.writeUInt32LE(head.length+pad.length)
fs.writeFileSync(new URL('scans-items.bin',app),Buffer.concat([size,head,pad,...blobs]))
for(const [k,name,share,quality,blank] of [[0,'color',1,82,'#777'],[1,'relief',.5,80,'#8080ff'],[2,'gloss',.25,80,'#ff8000']]){
 const parts=await Promise.all([...tiles.values()].map(async s=>{
   let picture=sharp(s.maps[k]).resize(TILE*share,TILE*share).removeAlpha()
   if(!k&&s.light!==1)picture=picture.linear(s.light,0)
   return {input:await picture.png().toBuffer(),left:s.x*share,top:s.y*share}
 }))
 await sharp({create:{width:WIDE*share,height:HIGH*share,channels:3,background:blank}}).composite(parts).webp({quality,effort:6}).toFile(new URL('scan-items-'+name+'.webp',app).pathname)
}
console.log([...tiles.keys()].join())
