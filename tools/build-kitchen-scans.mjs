// Packs Poly Haven scans (CC0) for the Kitchen's offroad end into one mesh
// file, three shared pictures and the top surfaces the trucks drive on.
//   npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
//   node tools/build-kitchen-scans.mjs <cache folder>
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
// One unit is 3.5 cm. id: [asset, part, turn in degrees, triangles, driven on]
const UNIT=.035,D=Math.PI/180
const list={
 potato:['sweet_potato',/./,[0,0,90],520,1],onion:['yellow_onion',/./,[0,0,68],600,1],ginger:['food_ginger_01',/./,[90,0,0],1700,1],
 board:['wooden_cutting_board',/./,[0,0,0],500,1],book1:['book_encyclopedia_set_01',/book01$/,[0,0,90],420,1],book2:['book_encyclopedia_set_01',/book04$/,[0,0,90],420,1],
 croissant:['croissant',/./,[0,0,0],900,1],bun:['hamburger_buns',/_01$/,[0,0,0],560,1],roll:['hamburger_buns',/_03$/,[0,0,0],560,1],
 spoon:['wooden_spoon',/./,[0,0,0],800,1],sungka:['sungka_board_02',/02$/,[0,0,0],2600,1],plate:['tea_set_01',/plate_large_circular_03/,[0,0,0],640,1],sardines:['long_life_food',/sardines/,[0,0,0],500,1],
 teapot:['tea_set_01',/teapot_01/,[0,0,0],3000],cup:['tea_set_01',/cup_small_01/,[0,0,0],1300],
 lemon:['lemon',/./,[0,0,84],560],lime:['food_lime_01',/./,[0,0,0],560],apple:['food_apple_01',/./,[0,0,0],700],
 basket:['wicker_basket_01',/./,[0,0,0],7000],bowl:['wooden_bowl_01',/./,[0,0,0],1800],cheesebox:['CheeseBox_01',/./,[0,0,0],884],
 milk:['long_life_food',/milk/,[0,0,0],200],tomatoes:['long_life_food',/tomatoes/,[0,0,0],700],beans:['long_life_food',/beans/,[0,0,0],700],
 kettle:['vintage_electric_kettle',/./,[0,0,0],4600],soap:['multi_cleaner_bottle',/./,[0,0,0],1700],cleaner:['all_purpose_cleaner',/./,[0,0,0],1500],
 duck:['rubber_duck_toy',/./,[0,0,0],1500],bananas:['bananas',/bunch/,[0,0,90],3200],jug:['jug_01',/./,[0,0,0],1800],
 pot:['brass_pot_01',/./,[0,0,0],1800],casserole:['brass_pot_02',/./,[0,0,0],1700]
}
const get=async url=>Buffer.from(await(await fetch(url)).arrayBuffer())
async function download(asset){
 const dir=cache+'/'+asset,file=dir+'/'+asset+'.gltf'
 if(fs.existsSync(file))return file
 const spec=JSON.parse(await get('https://api.polyhaven.com/files/'+asset)).gltf['1k'].gltf
 fs.mkdirSync(dir,{recursive:true})
 for(const [path,{url}] of Object.entries(spec.include)){
   fs.mkdirSync(dir+'/'+path.split('/').slice(0,-1).join('/'),{recursive:true});fs.writeFileSync(dir+'/'+path,await get(url))
 }
 fs.writeFileSync(file,await get(spec.url))
 return file
}
await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS)
const TILE=512,WIDE=4096,HIGH=2048,taken=new Set(),tiles=new Map(),big=new Set(['wooden_cutting_board'])
// First free square of the picture, in tiles.
function tile(name,maps){
 if(tiles.has(name))return tiles.get(name)
 const n=big.has(name)?2:1
 for(let y=0;y+n<=HIGH/TILE;y++)for(let x=0;x+n<=WIDE/TILE;x++){
   const cells=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++)cells.push(x+i+','+(y+j))
   if(cells.some(c=>taken.has(c)))continue
   cells.forEach(c=>taken.add(c))
   const spot={x:x*TILE,y:y*TILE,size:n*TILE,maps};tiles.set(name,spot);return spot
 }
 throw Error('Picture is full')
}
const meshes={},tops=[],blobs=[];let offset=0
const put=array=>{const at=offset,b=Buffer.from(array.buffer,array.byteOffset,array.byteLength);blobs.push(b);offset+=b.length;if(offset%4){const pad=Buffer.alloc(4-offset%4);blobs.push(pad);offset+=pad.length}return at}
for(const [id,[asset,part,turn,triangles,driven]] of Object.entries(list)){
 const doc=await io.read(await download(asset)),root=doc.getRoot()
 for(const n of root.listNodes())if(n.getMesh()&&!part.test(n.getName()))n.dispose()
 for(const m of root.listMeshes())for(const p of m.listPrimitives())if(p.getMaterial().getAlphaMode()==='BLEND')p.dispose()
 await doc.transform(prune({keepSolidTextures:true}),flatten(),weld(),join(),weld())
 let count=0
 for(const m of root.listMeshes())for(const p of m.listPrimitives())count+=p.getIndices().getCount()/3
 await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,triangles/count),error:.05}))
 const R=new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn.map(v=>v*D))),box=new T.Box3(),v=new T.Vector3()
 const nodes=root.listNodes().filter(n=>n.getMesh()).map(n=>[n,R.clone().multiply(new T.Matrix4().fromArray(n.getMatrix()))])
 for(const [n,M] of nodes)for(const p of n.getMesh().listPrimitives()){const a=p.getAttribute('POSITION');for(let i=0;i<a.getCount();i++)box.expandByPoint(v.fromArray(a.getElement(i,[])).applyMatrix4(M))}
 const c=box.getCenter(new T.Vector3()),S=new T.Matrix4().makeScale(1/UNIT,1/UNIT,1/UNIT).multiply(new T.Matrix4().makeTranslation(-c.x,-box.min.y,-c.z))
 const pos=[],nor=[],uv=[],idx=[]
 for(const [n,M] of nodes){
   transformMesh(n.getMesh(),S.clone().multiply(M).toArray())
   for(const p of n.getMesh().listPrimitives()){
     const m=p.getMaterial(),spot=tile(m.getName(),[m.getBaseColorTexture(),m.getNormalTexture(),m.getMetallicRoughnessTexture()].map(t=>Buffer.from(t.getImage()))),base=pos.length/3
     const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),I=p.getIndices()
     for(let i=0;i<P.getCount();i++){
       pos.push(...P.getElement(i,[]));nor.push(...N.getElement(i,[]))
       const t=U.getElement(i,[]).map(q=>Math.max(.002,Math.min(.998,q<-.01||q>1.01?q-Math.floor(q):q)))
       uv.push((spot.x+t[0]*spot.size)/WIDE,(spot.y+t[1]*spot.size)/HIGH)
     }
     for(let i=0;i<I.getCount();i++)idx.push(base+I.getScalar(i))
   }
 }
 const size=[0,1,2].map(k=>pos.reduce((m,q,i)=>i%3===k?Math.max(m,Math.abs(q)):m,0))
 meshes[id]={size:size.map(n=>+n.toFixed(5)),vertices:pos.length/3,indices:idx.length,
   p:put(Int16Array.from(pos,(q,i)=>Math.round(q/size[i%3]*32767))),n:put(Int8Array.from(nor,q=>Math.round(q*127))),u:put(Uint16Array.from(uv,q=>Math.round(q*65535))),i:put(Uint16Array.from(idx))}
 console.log(id,size.map((n,k)=>(k===1?n:2*n).toFixed(2)).join(' x '),count,'->',idx.length/3)
 if(!driven)continue
 // Height of the top, sampled on a grid centred on the object.
 const [w,h,d]=[size[0]*2,size[1],size[2]*2],pitch=Math.max(w,d)>9?.16:.1,cols=Math.ceil(w/pitch)+2,rows=Math.ceil(d/pitch)+2,grid=new Float64Array(cols*rows)
 const at=i=>[0,1,2].map(k=>pos[idx[i]*3+k])
 for(let t=0;t<idx.length;t+=3){
   const A=at(t),B=at(t+1),C=at(t+2),den=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2])
   if(Math.abs(den)<1e-12)continue
   const lo=(k,n)=>Math.max(0,Math.ceil(Math.min(A[k],B[k],C[k])/pitch+(n-1)/2)),hi=(k,n)=>Math.min(n-1,Math.floor(Math.max(A[k],B[k],C[k])/pitch+(n-1)/2))
   for(let j=lo(2,rows);j<=hi(2,rows);j++)for(let i=lo(0,cols);i<=hi(0,cols);i++){
     const x=(i-(cols-1)/2)*pitch,z=(j-(rows-1)/2)*pitch
     const a=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/den,b=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/den,e=1-a-b
     if(Math.min(a,b,e)>=-1e-9)grid[j*cols+i]=Math.max(grid[j*cols+i],a*A[1]+b*B[1]+e*C[1])
   }
 }
 tops.push(` ${id}:[${cols},${rows},${pitch},${h.toFixed(4)},'${Buffer.from(Array.from(grid,q=>Math.round(q/h*255))).toString('base64')}']`)
}
fs.writeFileSync(new URL('tops.js',app),`// Top surface of each scanned object the trucks climb, so tires roll on the
// same shape that is drawn. Written by tools/build-kitchen-scans.mjs.
// id: [columns, rows, spacing, height, one byte per sample].
export const tops={
${tops.join(',\n')}
}
`)
const head=Buffer.from(JSON.stringify(meshes)),size=Buffer.alloc(4),pad=Buffer.alloc((4-head.length%4)%4,32)
size.writeUInt32LE(head.length+pad.length)
fs.writeFileSync(new URL('scans-kitchen.bin',app),Buffer.concat([size,head,pad,...blobs]))
// Colour, relief, and gloss with metal. The last two can be smaller.
for(const [k,name,share,quality,blank] of [[0,'color',1,82,'#777'],[1,'relief',.5,80,'#8080ff'],[2,'gloss',.25,80,'#ff8000']]){
 const parts=await Promise.all([...tiles.values()].map(async s=>({input:await sharp(s.maps[k]).resize(s.size*share,s.size*share).removeAlpha().png().toBuffer(),left:s.x*share,top:s.y*share})))
 await sharp({create:{width:WIDE*share,height:HIGH*share,channels:3,background:blank}}).composite(parts).webp({quality,effort:6}).toFile(new URL('scans-kitchen-'+name+'.webp',app).pathname)
}
