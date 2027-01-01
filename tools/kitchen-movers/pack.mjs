// Packs what moves in the Kitchen (people, animals, the train, parts on the courses) for the game, from the models of the
// Unreal version. Each becomes up to three shapes by distance, sixteen bytes a corner, all drawn with one material.
//   npm install --no-save meshoptimizer sharp      (in a folder, MODULES=<that folder>)
//   MODULES=<folder> UNREAL=<ridgeline-unreal> node tools/kitchen-movers/pack.mjs [ridgeline/app]
// ONLY=<a pattern> packs just the models whose name fits and keeps the others as they are in the file (fewer models to load).
// Writes kitchen-room-movers.bin, scan-train.webp and moverdata.js. moverpack.js reads them.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {MODELS,data} from './list.mjs'
const find=createRequire(process.env.MODULES?path.join(process.env.MODULES,'x.js'):import.meta.url)
const {MeshoptSimplifier:S,MeshoptEncoder:E}=await import(pathToFileURL(find.resolve('meshoptimizer')).href)
const {round,floor,ceil,min,max,hypot,sqrt}=Math
const UNREAL=process.env.UNREAL,APP=process.argv[2]??path.join(path.dirname(fileURLToPath(import.meta.url)),'../../ridgeline/app')
await S.ready;await E.ready;S.useExperimentalFeatures=true
// Surfaces 0 to 31 are the pictures of room-tiles.webp. From 32 on it is a plain color; moverpack.js has their gloss, metal and glow.
export const PLAIN={matte:32,gloss:33,glow:34,brass:35,satin:36,paint:37,iron:38,metal:39,ember:40,lamp:41,food:42,red:43,green:44,flame:45}
const WOOD=24,CORK=25
// What a corner is made of: [surface, size of the picture in metres, color or null for its own, tint].
function made(name,F){
 if(name.startsWith('M_Food_'))return [F[0],F[1]]
 if(name.startsWith('M_Craft_'))return [F[0]+16,F[1]]
 if(name.startsWith('M_shader_'))return [F[0]>8.5&&F[0]<9.5?PLAIN.gloss:F[0]>4.5&&F[0]<5.5?PLAIN.glow:PLAIN.matte,1]
 if(name.startsWith('M_grain_156'))return [PLAIN.brass,1]
 if(name.startsWith('M_grain_a1z'))return [PLAIN.matte,1]
 if(name.startsWith('M_grain_'))return [PLAIN.satin,1]
 if(name.startsWith('M_tunnelflame'))return [PLAIN.flame,1] // its red is how high up in the flame
 if(name.startsWith('M_clockhand'))return [PLAIN.satin,1,[.033,.021,.042]]
 if(name.startsWith('M_clockpin'))return [PLAIN.brass,1,[.687,.352,.06]]
 const t=/^M_Train_([a-z]+)_/.exec(name)?.[1]
 if(t==='wood')return [WOOD+.49,3,null,[.69,.63,.55]]
 if(t==='cork')return [CORK+.49,4,[.48,.26,.1]]
 if(t==='satin')return [PLAIN.satin,1]
 if(t==='glow')return [PLAIN.lamp,1,[1,.76,.39]]
 if(t==='fire')return [PLAIN.ember,1,[1,.32,.05]]
 if(t==='red')return [PLAIN.red,1,[1,.1,.05]]
 if(t==='green')return [PLAIN.green,1,[.2,.62,.33]]
 if(t in PLAIN)return [PLAIN[t],1]
 return [PLAIN.satin,1]
}
const KINDS={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},WIDE={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
const unknown=new Set()
export function readGlb(file){
 const b=fs.readFileSync(file);if(b.readUInt32LE(0)!==0x46546c67)throw Error(file+' is not here: git lfs pull -I it')
 const n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),at=28+n
 const get=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],K=KINDS[a.componentType],w=WIDE[a.type],o=at+(v.byteOffset??0)+(a.byteOffset??0),step=v.byteStride??w*K.BYTES_PER_ELEMENT,out=new K(a.count*w),d=new DataView(b.buffer,b.byteOffset)
  if(step===w*K.BYTES_PER_ELEMENT)return new K(b.buffer.slice(b.byteOffset+o,b.byteOffset+o+out.byteLength))
  for(let k=0;k<a.count;k++)for(let e=0;e<w;e++)out[k*w+e]=K===Float32Array?d.getFloat32(o+k*step+e*4,true):K===Uint16Array?d.getUint16(o+k*step+e*2,true):d.getUint8(o+k*step+e);return out}
 return j.meshes.flatMap(m=>m.primitives.map(p=>({name:j.materials?.[p.material]?.name??'',color:j.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor,index:p.indices===undefined?null:get(p.indices),...Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,get(v)]))})))
}
// Twelve numbers a corner: place, normal, color (or picture place and 0), surface, size, part.
function corners(model){
 const fam={solid:[],print:[]}
 model.files.forEach(({file,part=0,shift},n)=>{for(const p of readGlb(path.join(UNREAL,'export',file+'.glb'))){
  const print=/^M_Train_print/.test(p.name),{POSITION:P,NORMAL:N,TEXCOORD_0:U,TEXCOORD_1:A,TEXCOORD_2:B,TEXCOORD_3:F}=p,I=p.index??Uint32Array.from({length:P.length/3},(_,i)=>i),out=fam[print?'print':'solid']
  if(!A&&!print&&!made(p.name,[0,1])[2])unknown.add(model.name+' '+p.name)
  for(const i of I){const m=print?[0,1]:made(p.name,F?[F[i*2],F[i*2+1]]:[0,1]),c=print?[U[i*2],U[i*2+1],0]:m[2]??(A?[A[i*2],A[i*2+1],B[i*2]]:[.8,.8,.8])
    if(m[3])for(const e of [0,1,2])c[e]*=m[3][e]
   out.push(P[i*3]+(shift?.[0]??0),P[i*3+1]+(shift?.[1]??0),P[i*3+2]+(shift?.[2]??0),N[i*3],N[i*3+1],N[i*3+2],...c,m[0],m[1],part)}}})
 return Object.entries(fam).filter(([,a])=>a.length).map(([f,a])=>({f,a:Float32Array.from(a)}))
}
const K=12
function pack({f,a:A},errors,hue=2,lock=false){
 const n=A.length/K,print=f==='print',W=[4000,4000,4000,60,60,60,...print?[8192,8192,1]:[200,200,200],1000,50,1]
 const key=i=>{let s='';for(let e=0;e<K;e++)s+=round(A[i*K+e]*W[e])+',';return s}
 const idx=new Uint32Array(n),table=new Map(),first=[];for(let i=0;i<n;i++){const k=key(i);let j=table.get(k);if(j===undefined){table.set(k,j=first.length);first.push(i)}idx[i]=j}
 const V=first.length,P=new Float32Array(V*3),T=new Float32Array(V*9),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 for(let j=0;j<V;j++){const o=first[j]*K;for(let e=0;e<3;e++){const v=P[j*3+e]=A[o+e];lo[e]=min(lo[e],v);hi[e]=max(hi[e],v)}for(let e=0;e<9;e++)T[j*9+e]=A[o+3+e]}
 const steps=min(4096,floor(65000/max(...hi.map((v,e)=>v-lo[e]))));let cur=idx,before=1e9;const levels=[]
 errors.forEach(err=>{
  const w=.4*err,[q]=S.simplifyWithAttributes(cur,P,3,T,9,print?[w,w,w,40*err,40*err,0,0,0,0]:[.6*w,.6*w,.6*w,hue*w,hue*w,hue*w,4*w,0,30*err],null,0,err,['ErrorAbsolute',lock?'LockBorder':'Prune',...print||lock?[]:['Permissive']])
  cur=q;if(!q.length||q.length>before*.82){levels.push(null);return}
  before=q.length
  const own=new Uint32Array(q),[map,u]=E.reorderMesh(own,true,true),VB=new DataView(new ArrayBuffer(u*16)),clip=(v,m)=>max(0,min(m,round(v)))
  for(let j=0;j<map.length;j++){const k=map[j];if(k===0xffffffff)continue;const s=first[j]*K,b=k*16
   for(let e=0;e<3;e++)VB.setUint16(b+e*2,clip((A[s+e]-lo[e])*steps,65535),true)
   VB.setUint16(b+6,clip(A[s+9]*1024,65535),true)
   const l=hypot(A[s+3],A[s+4],A[s+5])||1;for(let e=0;e<3;e++)VB.setInt8(b+8+e,round(A[s+3+e]/l*127));VB.setInt8(b+11,A[s+11]*32)
   if(print){VB.setUint16(b+12,clip(A[s+6]*65535,65535),true);VB.setUint16(b+14,clip(A[s+7]*65535,65535),true)}
   else{for(let e=0;e<3;e++)VB.setUint8(b+12+e,clip(sqrt(max(0,A[s+6+e]))*255,255));VB.setUint8(b+15,clip(sqrt(A[s+10])*32,255))}}
  const wide=u>65535,I=wide?own:Uint16Array.from(own);levels.push({n:u,i:own.length,vb:E.encodeGltfBuffer(new Uint8Array(VB.buffer),u,16,'ATTRIBUTES',0),ib:E.encodeGltfBuffer(new Uint8Array(I.buffer),own.length,wide?4:2,'TRIANGLES')})})
 return {f,o:lo.map(v=>+v.toFixed(5)),k:steps,b:hi.map(v=>+v.toFixed(3)),levels}
}
// Its solid shape: highest and lowest point of every cell, in centimetres, seen from above. -32768: nothing there.
function heights(file,step,cut=1e9){
 const P=[];for(const p of readGlb(path.join(UNREAL,'export',file+'.glb'))){const A=p.POSITION,I=p.index??A.keys();for(const i of I)P.push(A[i*3],A[i*3+1],A[i*3+2])}
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.length;i+=3){x0=min(x0,P[i]);x1=max(x1,P[i]);z0=min(z0,P[i+2]);z1=max(z1,P[i+2])}
 const w=ceil((x1-x0)/step),d=ceil((z1-z0)/step),T=new Int16Array(w*d).fill(-32768),L=new Int16Array(w*d).fill(32767)
 for(let t=0;t<P.length;t+=9){if(min(P[t+1],P[t+4],P[t+7])>cut)continue;const [ax,ay,az,bx,by,bz,cx,cy,cz]=P.slice(t,t+9).map((v,i)=>i%3===1?min(v,cut):v),D=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz),i0=floor((min(ax,bx,cx)-x0)/step),i1=floor((max(ax,bx,cx)-x0)/step),j0=floor((min(az,bz,cz)-z0)/step),j1=floor((max(az,bz,cz)-z0)/step)
  const mark=(i,j,y)=>{if(i<0||j<0||i>=w||j>=d)return;const k=j*w+i,v=round(y*100);T[k]=max(T[k],v);L[k]=min(L[k],v)}
  if(Math.abs(D)>1e-9)for(let j=max(0,j0);j<=min(d-1,j1);j++)for(let i=max(0,i0);i<=min(w-1,i1);i++){const x=x0+(i+.5)*step-cx,z=z0+(j+.5)*step-cz,u=((bz-cz)*x+(cx-bx)*z)/D,v=((cz-az)*x+(ax-cx)*z)/D;if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)mark(i,j,u*ay+v*by+(1-u-v)*cy)}
 }
 return {x0:+x0.toFixed(4),z0:+z0.toFixed(4),step,w,d,bytes:new Uint8Array(Int16Array.from([...T,...L]).buffer)}
}
const parts=[],list=[];let at=0;const put=b=>{const o=[at,b.length];parts.push(Buffer.from(b));at+=b.length;return o},table=[]
const ONLY=process.env.ONLY&&new RegExp(process.env.ONLY)
if(ONLY){const b=fs.readFileSync(path.join(APP,'kitchen-room-movers.bin')),n=b.readUInt32LE(0),{models}=JSON.parse(b.subarray(4,4+n)),from=4+n
 for(const m of models){if(ONLY.test(m.n))continue;const keep=o=>{while(at%4)put(Buffer.alloc(1));const [a,l]=o,r=put(b.subarray(from+a,from+a+l));o[0]=r[0]}
  for(const g of m.g)for(const l of g.l)if(l){keep(l.v);keep(l.x)};if(m.h){const o=[m.h.at,m.h.w*m.h.d*4];keep(o);m.h.at=o[0]}list.push(m)}}
for(const m of MODELS){if(ONLY&&!ONLY.test(m.name))continue;const groups=corners(m).map(g=>pack(g,m.errors,m.hue,m.lock)),was=at
 list.push({n:m.name,g:groups.map(g=>({f:g.f,o:g.o,k:g.k,b:g.b,l:g.levels.map(l=>l&&{n:l.n,i:l.i,v:put(l.vb),x:put(l.ib)})}))})
 if(m.solid){const {bytes,...h}=heights(m.files[0].file,m.solid,m.cut);if(at%2)put(Buffer.alloc(1));list.at(-1).h={...h,at};put(bytes)}
 table.push([m.name,groups.map(g=>g.levels.map(l=>l?round(l.i/3):'-').join('/')).join('  '),round((at-was)/1024)+' KB'].join('\t'))}
console.log(table.join('\n'))
const head=Buffer.from(JSON.stringify({models:list})),pad=Buffer.alloc((4-head.length%4)%4,32),size=Buffer.alloc(4);size.writeUInt32LE(head.length+pad.length)
const all=Buffer.concat([size,head,pad,...parts]);fs.writeFileSync(path.join(APP,'kitchen-room-movers.bin'),all);console.log('kitchen-room-movers.bin',(all.length/1048576).toFixed(2),'MB');if(unknown.size)console.log('no color:',[...unknown].join(', '))
fs.writeFileSync(path.join(APP,'moverdata.js'),'// Where everything that moves in the Kitchen stands, and its numbers. Made by tools/kitchen-movers/pack.mjs, do not edit.\n'+Object.entries(data(UNREAL)).map(([k,v])=>`export const ${k}=${JSON.stringify(v)}\n`).join(''))
if(!process.env.NOPICS){const sharp=find('sharp'),tex=path.join(UNREAL,'export/kitchen/tex'),f=fs.readdirSync(tex).find(f=>f.includes('iq8dr31vx'));await sharp(path.join(tex,f)).resize(1024,1024).webp({quality:86}).toFile(path.join(APP,'scan-train.webp'))}
