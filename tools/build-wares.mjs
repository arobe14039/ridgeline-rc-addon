// Builds the Kitchen's groceries, crockery, food and toys from the formulas in
// tools/wares/ and puts them in the packs that larder.js, pantry.js and
// offroadscape.js load, under the same names and in the same sizes as before.
//   npm install --no-save sharp playwright meshoptimizer
//   node tools/build-wares.mjs [name ...]      with names, only the meshes of those
// Afterwards: node tools/pack-textures.mjs scan-larder (and scan-kitchen, scan-pantry),
// and node tools/build-kitchen-solids.mjs, which makes them solid in the same shape.
import {createRequire,registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root=new URL('../',import.meta.url),app=new URL('ridgeline/app/',root),three=new URL('node_modules/three/',app).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three+'build/three.module.js',shortCircuit:true}:name.startsWith('three/addons/')?{url:three+'examples/jsm/'+name.slice(13),shortCircuit:true}:next(name,context)})
const {join,skins}=await import('./wares/kit.mjs'),{crockery}=await import('./wares/crockery.mjs'),{food}=await import('./wares/food.mjs'),{goods}=await import('./wares/goods.mjs'),{toys}=await import('./wares/toys.mjs'),{hob}=await import('./wares/hob.mjs'),{shelf}=await import('./wares/shelf.mjs'),{sizes,gone,shades,careful,middles}=await import('./wares/sizes.mjs')
const all={...crockery,...food,...goods,...toys,...hob,...shelf},only=process.argv.slice(2)
const from=createRequire(process.cwd()+'/x.js'),sharp=from('sharp'),{MeshoptSimplifier}=await import(pathToFileURL(from.resolve('meshoptimizer')).href),{max,min,round,ceil,abs}=Math
const file=n=>new URL(n,app).pathname
// Drops the triangles nobody would miss: flat parts need few, outlines keep theirs.
// Two corners become one only where shape, light and color stay the same.
await MeshoptSimplifier.ready
function lean(m,care=1){
 const n=m.pos.length/3,A=new Float32Array(n*8),P=Float32Array.from(m.pos),plain=m.own.map(s=>s.art?1:0)
 for(let i=0;i<n;i++){A.set([m.nor[i*3],m.nor[i*3+1],m.nor[i*3+2],Math.sqrt(m.col[i*3]),Math.sqrt(m.col[i*3+1]),Math.sqrt(m.col[i*3+2]),plain[i]*m.uv[i*2],plain[i]*m.uv[i*2+1]],i*8)}
 const [idx]=MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(m.idx),P,3,A,8,[.012,.012,.012,.03,.03,.03,.2,.2].map((v,i)=>i>2&&i<6?v*Math.sqrt(care):v),null,0,ERROR/care)
 const seen=new Map(),out={pos:[],nor:[],uv:[],col:[],idx:[],own:[],stretch:m.stretch}
 for(const i of idx){let k=seen.get(i);if(k===undefined){seen.set(i,k=out.own.length);out.own.push(m.own[i]);for(const [key,w] of [['pos',3],['nor',3],['col',3],['uv',2]])for(let j=0;j<w;j++)out[key].push(m[key][i*w+j])}out.idx.push(k)}
 return out
}
const ERROR=+(process.env.ERROR??.0022)
// ---- Drawings, once for all packs ------------------------------------------------------------
const wraps={soup:[6.1,2.57,.4],tuna:[7.4,.68,.4],meat:[6.9,2.06,.4],cocoamix:[7.9,3.26,.42],instant:[7.6,2.94,.42],sprinkles:[3.9,1.56,.45],sauce:[5.56,3.14,.45],mustard:[7.4,2.8,.42]},PIXELS=150
async function draw(){
 const {chromium}=from('playwright'),server=http.createServer((q,r)=>{const f=path.join(root.pathname,decodeURIComponent(new URL(q.url,'http://x').pathname));if(q.url==='/'){r.setHeader('content-type','text/html');return r.end('<script type="importmap">{"imports":{"three":"/ridgeline/app/node_modules/three/build/three.module.js","three/addons/":"/ridgeline/app/node_modules/three/examples/jsm/"}}</script>')}
   if(!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',/\.m?js$/.test(f)?'text/javascript':'application/octet-stream');r.end(fs.readFileSync(f))}).listen(0)
 const b=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']}),page=await b.newPage();page.setDefaultTimeout(240000);page.on('pageerror',e=>console.log(e.message));await page.goto('http://localhost:'+server.address().port+'/')
 const out=await page.evaluate(async([wraps,PIXELS])=>{
   const {art}=await import('/tools/wares/art.js'),{drawLabels}=await import('/tools/label-art.js'),list={}
   for(const f of ['900 20px "Inter Display"','800 20px Inter','italic 700 20px Caladea'])await document.fonts.load(f)
   for(const [id,{w,h,rough,draw}] of Object.entries(art)){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);list[id]={w,h,rough,png:c.toDataURL()}}
   const names=Object.keys(wraps),png=await drawLabels(names.map(id=>({kind:'wrap',id,w:wraps[id][0],h:wraps[id][1],scale:PIXELS})))
   names.forEach((id,i)=>{list[id]={rough:wraps[id][2],png:png[i],under:id==='mustard'?'#eab321':null}})
   return list},[wraps,PIXELS])
 await b.close();server.close()
 for(const a of Object.values(out)){let s=sharp(Buffer.from(a.png.split(',')[1],'base64'));s=s.flatten({background:a.under??'#ffffff'});const {data,info}=await s.removeAlpha().raw().toBuffer({resolveWithObject:true});a.data=data;a.w=info.width;a.h=info.height}
 return out
}
let drawings=null
for(const set of ['larder','kitchen','pantry']){
 const bin=fs.readFileSync(file(`scans-${set}.bin`)),n=bin.readUInt32LE(0),head=JSON.parse(bin.subarray(4,4+n)),start=4+n
 const mine=Object.keys(sizes[set]),built=new Map()
 for(const id of mine)built.set(id,lean(join((set==='kitchen'&&{plate:all.sinkplate,cup:all.teacup}[id]||all[id])(),{fit:sizes[set][id],shade:shades[id]??.28,middle:middles.includes(id)}),careful[id]))
 const {width:W,height:H}=await sharp(file(`scan-${set}-color.webp`)).metadata()
 // ---- Which parts of the picture are still in use ----
 const G=16,gw=ceil(W/G),gh=ceil(H/G),used=new Uint8Array(gw*gh)
 for(const [id,o] of Object.entries(head)){
   if(mine.includes(id)||gone.includes(id))continue
   for(let i=0;i<o.indices;i+=3){let a=1,b=1,c=0,d=0;for(let k=0;k<3;k++){const j=bin.readUInt16LE(start+o.i+(i+k)*2),u=bin.readUInt16LE(start+o.u+j*4)/65535,v=bin.readUInt16LE(start+o.u+j*4+2)/65535;a=min(a,u);b=min(b,v);c=max(c,u);d=max(d,v)}
     for(let y=max(0,(b*H-12)/G|0);y<=min(gh-1,(d*H+12)/G|0);y++)for(let x=max(0,(a*W-12)/G|0);x<=min(gw-1,(c*W+12)/G|0);x++)used[y*gw+x]=1}
 }
 const need=new Set([...built.values()].flatMap(m=>m.own.map(s=>s.art).filter(Boolean)))
 drawings??=await draw()
 const PAD=8,rects=[...need].map(id=>({id,...drawings[id]})).sort((a,b)=>b.h*b.w-a.h*a.w),CELL=64,plain=Object.keys(skins);rects.unshift({id:'skins',w:CELL*plain.length,h:CELL})
 for(const r of rects){const w=ceil((r.w+2*PAD)/G),h=ceil((r.h+2*PAD)/G);let at=null
   for(let y=0;y<=gh-h&&!at;y++)for(let x=0;x<=gw-w;x++){let ok=true;for(let j=0;j<h&&ok;j++)for(let i=0;i<w;i++)if(used[(y+j)*gw+x+i]){ok=false;x+=i;break}if(ok){at=[x,y];break}}
   if(!at)throw Error(`No room for ${r.id} in ${set}`)
   r.x=at[0]*G+PAD;r.y=at[1]*G+PAD;for(let j=0;j<h;j++)for(let i=0;i<w;i++)used[(at[1]+j)*gw+at[0]+i]=1}
 const place=Object.fromEntries(rects.map(r=>[r.id,r]))
 // ---- Meshes ----
 const blobs=[],meshes={};let offset=0;const put=b=>{const at=offset;blobs.push(b);offset+=b.length;if(offset%4){const p=Buffer.alloc(4-offset%4);blobs.push(p);offset+=p.length}return at},bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 let total=0
 for(const [id,o] of Object.entries(head)){
   const m=built.get(id)
   if(gone.includes(id))continue
   if(!m||only.length&&!only.includes(id)){const cut=(at,len)=>Buffer.from(bin.subarray(start+at,start+at+len));meshes[id]={...o,p:put(cut(o.p,o.vertices*6)),n:put(cut(o.n,o.vertices*3)),u:put(cut(o.u,o.vertices*4)),...o.c!==undefined&&{c:put(cut(o.c,o.vertices*3))},i:put(cut(o.i,o.indices*2))};total+=o.indices/3;continue}
   const count=m.pos.length/3;if(count>65535)throw Error(id+' has too many corners')
   const size=[0,1,2].map(k=>m.pos.reduce((s,v,i)=>i%3===k?max(s,abs(v)):s,0)),uv=new Uint16Array(count*2)
   m.own.forEach((s,i)=>{const r=place[s.art??'skins'],[u,v]=s.art?[m.uv[i*2]*r.w,m.uv[i*2+1]*r.h]:[(plain.indexOf(s)+.5)*CELL,CELL/2];if(!s.art&&!plain.includes(s))throw Error(id+': no skin '+s);uv[i*2]=max(0,min(1,(r.x+u)/W))*65535;uv[i*2+1]=max(0,min(1,(r.y+v)/H))*65535})
   meshes[id]={size:size.map(v=>+v.toFixed(5)),vertices:count,indices:m.idx.length,p:put(bytes(Int16Array.from(m.pos,(v,i)=>round(v/size[i%3]*32767)))),n:put(bytes(Int8Array.from(m.nor,v=>round(v*127)))),u:put(bytes(uv)),
     // Square roots keep the dark colors apart.
     c:put(bytes(Uint8Array.from(m.col,v=>round(Math.sqrt(min(1,v))*255)))),i:put(bytes(Uint16Array.from(m.idx)))}
   total+=m.idx.length/3;console.log(set,id,head[id].indices/3,'->',m.idx.length/3,'stretched',m.stretch.map(v=>v.toFixed(2)).join(' '))
 }
 const text=Buffer.from(JSON.stringify(meshes)),pad=Buffer.alloc((4-text.length%4)%4,32),long=Buffer.alloc(4);long.writeUInt32LE(text.length+pad.length)
 fs.writeFileSync(file(`scans-${set}.bin`),Buffer.concat([long,text,pad,...blobs]));console.log(set,total,'triangles')
 if(only.length)continue
 // ---- Pictures ----
 for(const kind of ['color','gloss','relief']){
   const name=file(`scan-${set}-${kind}.webp`);if(!fs.existsSync(name))continue
   const {data,info}=await sharp(name).removeAlpha().raw().toBuffer({resolveWithObject:true}),k=info.width/W
   for(const r of rects)for(let y=round((r.y-PAD)*k);y<round((r.y+r.h+PAD)*k);y++)for(let x=round((r.x-PAD)*k);x<round((r.x+r.w+PAD)*k);x++){
     const X=max(0,min(r.w-1,x/k-r.x|0)),Y=max(0,min(r.h-1,y/k-r.y|0)),i=(y*info.width+x)*3,skin=r.id==='skins'?skins[plain[min(plain.length-1,X/CELL|0)]]:[r.rough,0]
     const c=kind==='relief'?[128,128,255]:kind==='gloss'?[255,skin[0]*255,skin[1]*255]:r.data?[0,1,2].map(j=>r.data[(Y*r.w+X)*3+j]):[255,255,255]
     data[i]=c[0];data[i+1]=c[1];data[i+2]=c[2]}
   await sharp(data,{raw:{width:info.width,height:info.height,channels:3}}).webp({quality:kind==='color'?88:92,effort:5,smartSubsample:kind!=='relief'}).toFile(name)
 }
}
