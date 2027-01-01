// Packs the Kitchen's room for the game. capture.cjs has written its shapes, 17 million triangles as they were made for
// Unreal, to a folder; here they are cut into squares, thinned to four versions by distance and packed.
//   npm install --no-save meshoptimizer sharp      (in a folder on NODE_PATH or here)
//   node tools/kitchen-room/pack.mjs <folder of capture.cjs> [ridgeline/app]
// Writes kitchen-room.bin (three versions, for every device), kitchen-room-fine.bin (the finest one, High and Ultra only),
// room-tiles.webp (32 surfaces) and scan-room-color.webp (everything printed). roompack.js reads them.
//   node tools/kitchen-room/pack.mjs ways kitchen-ways tunnel=<folder of ways.cjs> hole=<another>
//   node tools/kitchen-room/pack.mjs ways kitchen-larder pantry=<folder of ways.cjs>
// do the same with Crumbtown Express and the mouse hole, and with the pantry: <name>.bin, <name>-fine.bin and their pictures.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
const find=createRequire(process.env.MODULES?path.join(process.env.MODULES,'x.js'):import.meta.url)
const {MeshoptSimplifier:S,MeshoptEncoder:E}=await import(pathToFileURL(find.resolve('meshoptimizer')).href)
const {round,floor,ceil,min,max,hypot,sqrt,abs}=Math
export const CELL=48
// How far a version may be from the real shape, metres. The first is the fine file.
const ERRORS=process.argv[2]==='ways'?[.02,.06,.18,.45]:[.02,.05,.15,.45]
// Fine ridges side by side fray at that: these boxes are cells of their own with less. [x0, x1, z0, z1, below y]
// The second: the pantry's tower of biscuit tins, where the printed bands lie close on the tin.
// From the third on: cloth and signs whose pattern is the color of their corners. Their shape may be as far off as all else, but not their colors.
const PAINTED=[[91,124.5,-45,-29,3],[42,46,-44,-27,4],[-93,-77,86,118,-20],[-91,-67,116,141,-24],[-66,-56,-52,70,-22],[-56,-16,174,181.5,-4],[152,220,96,130,-8],[127,151,-28,-5,-27.2],[149,187,-152,-119,-7]]
const FINE=[[-102,-77,-72,-28,-15],[286,312,-138,-112,51],...PAINTED],CARE=[[.008,.016,.06,.25],[.01,.02,.03,.04],...PAINTED.map((_,i)=>i===2?[.01,.02,.1,.45]:[.02,.05,.15,.45])]
const fineOf=(x,y,z)=>FINE.findIndex(b=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]&&y<b[4])
// What lies about by the thousand: how far its shape may be off, and how much of it stays.
const THIN=[[/^moss/,.03,.7],[/^grass/,.02,.8],[/^crumb/,.03,.6],[/^grains_3/,.03],[/^grains/,.07],[/^tree/,.03],[/^(cork|hazelnut)/,.02],[/^(bulb|glow)/,.02],[/^(garlic|lemon|onion|potato|apple|basket|chilli|herbs|sack|jam|cheese|braid)/,.025],[/^tube_(pixel|record|button|star)/,.02]]
const KINDS={Uint32Array,Uint16Array,Float32Array,Uint8Array}
// Walls, beams and floors, triangles over 60 metres, are a square of their own (0), so that the steps of the others stay small.
// Families: what is drawn with one material. 11 numbers a corner: place 3, normal 3, color 3 (or picture place 2), two more.
export const family=o=>o.name==='train'||o.kind.startsWith('mover')?null:o.kind==='room'?'room':o.kind==='Food'||o.kind==='Craft'?'food':o.kind==='FoodGlass'?'glass':/^(food labels|prints [ABCE])$/.test(o.name)?'print':o.name==='prints G'?'crown':null
const SHEET={'food labels':[0,0,.5,.5],'prints A':[.5,0,.5,.5],'prints B':[0,.5,.5,.5],'prints C':[.5,.5,.5,.25],'prints E':[.5,.75,.5,.25],'prints G':[0,0,1,1]}
// The ways of ways.cjs: their pictures, and which of them repeat.
const PICTURES={crown:0,signs:0,paper:0,cloth:1,'pic-mouseseventies':1,'pic-mousearcade':1,'pic-mousepaper':1,'pic-mouseart':0,'pic-pantryart':0}
const pictured=f=>f==='print'||f in PICTURES
// A thing that stands in many places, once for each of them.
export function* placed(A,o){
 if(!o.at){yield A;return}
 for(const m of o.at){const P=new Float32Array(A.position.length),N=new Float32Array(P.length),k=hypot(m[0],m[1],m[2])**2,l=hypot(m[4],m[5],m[6])**2,q=hypot(m[8],m[9],m[10])**2
  for(let i=0;i<P.length;i+=3){const [x,y,z]=A.position.subarray(i,i+3),[a,b,c]=A.normal.subarray(i,i+3);for(let e=0;e<3;e++){P[i+e]=m[e]*x+m[4+e]*y+m[8+e]*z+m[12+e];N[i+e]=m[e]*a/k+m[4+e]*b/l+m[8+e]*c/q}}
  yield {...A,position:P,normal:N}}}
export function read(RAW,o){
 const b=fs.readFileSync(`${RAW}/${o.id}.bin`),arr=a=>new KINDS[a.t](b.buffer.slice(b.byteOffset+a.at,b.byteOffset+a.at+a.n*KINDS[a.t].BYTES_PER_ELEMENT)),A=Object.fromEntries(Object.entries(o.attr).map(([k,v])=>[k,arr(v)]))
 A.index=o.index?arr(o.index):Uint32Array.from({length:A.position.length/3},(_,i)=>i);return A}
if(isMainThread&&process.argv[1]===fileURLToPath(import.meta.url)){
 const WAYS=process.argv[2]==='ways',NAME=process.argv[3],DIRS=WAYS?process.argv.slice(4).map(a=>a.split('=').reverse()):[],RAW=WAYS?DIRS[0][0]:process.argv[2],APP=process.env.APP??(WAYS?undefined:process.argv[3])??path.join(path.dirname(fileURLToPath(import.meta.url)),'../../ridgeline/app'),meta=JSON.parse(fs.readFileSync(RAW+'/meta.json'))
 const cells=new Map()
 await S.ready
 // Everything of one drawing, and for the ways each model that stands in many places thinned a little first.
 function* sources(){
  if(!WAYS){for(const o of meta.list){if(!family(o))continue;if(o.M.some((v,i)=>abs(v-(i%5?0:1))>1e-9))throw Error(o.name+' does not stand at the origin');yield [RAW,'',o,read(RAW,o)]}return}
  for(const [dir,tag] of DIRS)for(const o of JSON.parse(fs.readFileSync(dir+'/meta.json')).list){const A=read(dir,o)
   if(o.at){const [,error,keep=1]=THIN.find(([n])=>n.test(o.name))??[0,.02];o.at=o.at.filter((_,i)=>i*keep%1<keep-1e-9||keep===1);A.index=S.simplify(weld(A),A.position,3,0,error,['ErrorAbsolute','Sparse','Prune'])[0];if(process.env.LOG)console.log(o.name,o.at.length,A.index.length/3)}
   yield [dir,tag,o,A]}}
 // Corners at one place count as one while a model is thinned.
 function weld({position:P,index:I}){const m=new Map(),J=new Uint32Array(I.length);for(let i=0;i<I.length;i++){const k=I[i]*3,s=round(P[k]*2e3)+','+round(P[k+1]*2e3)+','+round(P[k+2]*2e3);let j=m.get(s);if(j===undefined)m.set(s,j=I[i]);J[i]=j}return J}
 const wayFamily=o=>o.under?null:o.kind==='room'?'room':o.kind==='Food'||o.kind==='Craft'?'food':o.kind==='FoodGlass'?'glass':o.kind==='pic-mousescreen'?'pic-mouseart':o.kind
 const lamps=()=>Object.fromEntries(DIRS.map(([d,k])=>[k,JSON.parse(fs.readFileSync(d+'/meta.json')).lamps.map(l=>[...l.at,l.candela,l.reach,...l.color].map(v=>+v.toFixed(2)))]))
 for(const [dir,tag,o,A0] of sources()){const fam=WAYS?wayFamily(o):family(o);if(!fam)continue
 for(const {position:P,normal:N,color:C,stuff,finish:F,uv:U,index:I} of placed(A0,o)){const add=o.kind==='Craft'?16:0,sheet=SHEET[o.name],of=new Map(),again=PICTURES[fam];let u0=0,v0=0;if(again){u0=v0=1e9;for(let i=0;i<U.length;i+=2){u0=min(u0,floor(U[i]));v0=min(v0,floor(1-U[i+1]))}}
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,c=I[t+1]*3,d=I[t+2]*3,wide=[0,1,2].some(e=>max(P[a+e],P[c+e],P[d+e])-min(P[a+e],P[c+e],P[d+e])>60),care=wide||!/^(food|pic-pantryart)$/.test(fam)?-1:fineOf(P[a],P[a+1],P[a+2]),k=wide?0:care>=0?1e6+care:(floor((P[a]+P[c]+P[d])/3/CELL)+64)*256+floor((P[a+2]+P[c+2]+P[d+2])/3/CELL)+64;let l=of.get(k);if(!l)of.set(k,l=[]);l.push(t)}
  for(const [k,l] of of){const key=fam+'_'+k+(tag?'_'+tag:'');let c=cells.get(key);if(!c)cells.set(key,c=[]);const A=new Float32Array(l.length*33);let q=0
   for(const t of l)for(let j=0;j<3;j++){const i=I[t+j];for(let e=0;e<3;e++)A[q++]=P[i*3+e];for(let e=0;e<3;e++)A[q++]=N[i*3+e]
    if(WAYS&&pictured(fam)){const k=again?1/64:1,u=(U[i*2]-u0)*k,v=(1-U[i*2+1]-v0)*k;if(u<-.01||v<-.01||u>1.01||v>1.01)throw Error(o.name+' has too much picture');A[q++]=u;A[q++]=v;A[q++]=0}else if(sheet&&!WAYS){A[q++]=sheet[0]+U[i*2]*sheet[2];A[q++]=sheet[1]+(1-U[i*2+1])*sheet[3];A[q++]=0}else for(let e=0;e<3;e++)A[q++]=C[i*3+e]
    A[q++]=fam==='room'?stuff[i]:fam==='food'?F[i*2]+add:0;A[q++]=fam==='food'?F[i*2+1]:0}
   c.push(A)}}}
 const jobs=[...cells].map(([key,l])=>({key,l,n:l.reduce((s,a)=>s+a.length,0)})).sort((a,b)=>b.n-a.n),done=[]
 await Promise.all(Array.from({length:4},()=>new Promise((ok,bad)=>{const w=new Worker(new URL(import.meta.url),{env:process.env,argv:process.argv.slice(2)}),next=()=>{const j=jobs.shift();if(!j)return w.terminate().then(ok);const a=new Float32Array(j.n);let at=0;for(const x of j.l){a.set(x,at);at+=x.length}j.l=null;w.postMessage({key:j.key,a},[a.buffer])};w.on('message',m=>{if(m.key)done.push(m);next()});w.on('error',bad)})))
 done.sort((a,b)=>a.key<b.key?-1:1)
 const tops=o=>{const {position:P,normal:N,uv:U}=read(RAW,o),out=[];for(let i=0;i<P.length/3;i++)out.push(...[P[i*3],P[i*3+1],P[i*3+2],N[i*3],N[i*3+1],N[i*3+2],U[i*2],U[i*2+1]].map(v=>+v.toFixed(3)));return out}
 const sum={},write=(file,levels)=>{const parts=[],list=[];let at=0,put=b=>{const o=[at,b.length];parts.push(Buffer.from(b));at+=b.length;return o}
  for(const d of done){const l=levels.map(i=>d.levels[i]).map(v=>v&&({n:v.n,i:v.i,v:put(v.vb),x:put(v.ib)}));if(l.some(Boolean))list.push({f:d.key.split('_')[0],...d.key.split('_')[2]&&{g:d.key.split('_')[2]},o:d.o,k:d.k,s:d.s,l})
   for(const i of levels){const v=d.levels[i];if(v){const q=sum[d.key.split('_')[0]+i]??={triangles:0,corners:0};q.triangles+=v.i/3;q.corners+=v.n}}}
  const u=meta,head=Buffer.from(JSON.stringify({cells:list,...WAYS?file===NAME+'.bin'?{lamps:lamps()}:{}:file==='kitchen-room.bin'?{lamps:u.lampAt.map((p,i)=>[...p,...u.lampColor[i]].map(v=>+v.toFixed(4))),panes:u.pane,oak:tops(meta.list.find(o=>o.name==='wall worktops')),low:u.low,high:u.high,sun:u.sun}:{}})),size=Buffer.alloc(4),pad=Buffer.alloc((4-head.length%4)%4,32)
  size.writeUInt32LE(head.length+pad.length);const all=Buffer.concat([size,head,pad,...parts]);fs.writeFileSync(path.join(APP,file),all);console.log(file,(all.length/1048576).toFixed(1),'MB')}
 if(WAYS){write(NAME+'.bin',[1,2,3]);write(NAME+'-fine.bin',[0]);console.table(sum)
  if(!process.env.NOPICS){const sharp=find('sharp');for(const [k,again] of Object.entries(PICTURES)){const f=DIRS.map(([d])=>`${d}/${k}.png`).find(f=>fs.existsSync(f));if(f)await sharp(f).webp({quality:84}).toFile(path.join(APP,`scan-way-${k.replace('pic-','')}-color.webp`))}}
  process.exit()}
 write('kitchen-room.bin',[1,2,3]);write('kitchen-room-fine.bin',[0]);console.table(sum)
 const T=f=>fs.readFileSync((process.env.PICS??RAW)+'/'+f,'utf8'),frag=T('room.frag').replace('#define Dusk 0.\n','uniform float Dusk;')
 fs.writeFileSync(path.join(APP,'roomshade.js'),`// The light in the Kitchen's room, worked out in the shader. Made by tools/kitchen-room/pack.mjs, do not edit.\nexport default ${JSON.stringify(frag).replaceAll('\\n','\\n\\\n')}\n`)
 if(!process.env.NOPICS){const sharp=find('sharp'),pic=n=>path.join(process.env.PICS??RAW,n+'.png')
  await sharp({create:{width:4096,height:4096,channels:3,background:'#efe3c8'}}).composite([{input:await sharp(pic('FoodLabels-map')).resize(2048,2048).toBuffer(),left:0,top:0},{input:pic('printsA-map'),left:2048,top:0},{input:pic('printsB-map'),left:0,top:2048},{input:await sharp(pic('printsC-map')).resize(2048,1024).toBuffer(),left:2048,top:2048},{input:await sharp(pic('printsE-map')).resize(2048,1024).toBuffer(),left:2048,top:3072}]).webp({quality:84}).toFile(path.join(APP,'scan-room-color.webp'))
  await sharp(pic('printsG-map')).webp({quality:84}).toFile(path.join(APP,'scan-room-crown.webp')) // Top Crumb's corner
  const tiles=[];for(const [k,kind] of ['map','bump'].entries())for(const [w,set] of ['Food','Craft'].entries())for(let t=0;t<16;t++)tiles.push({input:await sharp(pic(set+'-'+kind)).extract({left:t%4*512+16,top:(t>>2)*512+16,width:480,height:480}).resize(256,256,{kernel:'mitchell'}).removeAlpha().toBuffer(),left:(w*16+t)%8*256,top:k*1024+((w*16+t)>>3)*256})
  await sharp({create:{width:2048,height:2048,channels:3,background:'#808080'}}).composite(tiles).webp({quality:90,smartSubsample:true}).toFile(path.join(APP,'room-tiles.webp'))}
}else if(!isMainThread){
 await S.ready;await E.ready;S.useExperimentalFeatures=true
 parentPort.on('message',({key,a:A})=>{
  const n=A.length/11,fam=key.split('_')[0],print=pictured(fam)
  // Corners that agree become one.
  const idx=new Uint32Array(n),size=1<<ceil(Math.log2(n*1.6)),table=new Int32Array(size).fill(-1),first=[],Q=new Int32Array(11),R=new Int32Array(11),W=[4000,4000,4000,60,60,60,...print?[8192,8192,1]:[200,200,200],4000,50],look=(i,q)=>{for(let e=0;e<11;e++)q[e]=round(A[i*11+e]*W[e])}
  for(let i=0;i<n;i++){look(i,Q);let h=17;for(let e=0;e<11;e++){h=Math.imul(h^Q[e],0x9E3779B1);h^=h>>>15}h&=size-1;let j;for(;;h=(h+1)&(size-1)){j=table[h];if(j<0)break;look(first[j],R);let s=true;for(let e=0;e<11;e++)if(Q[e]!==R[e]){s=false;break}if(s)break}if(j<0){j=table[h]=first.length;first.push(i)}idx[i]=j}
  const V=first.length,P=new Float32Array(V*3),T=new Float32Array(V*7),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
  for(let j=0;j<V;j++){const o=first[j]*11;for(let e=0;e<3;e++){const v=P[j*3+e]=A[o+e];lo[e]=min(lo[e],v);hi[e]=max(hi[e],v)}for(let e=0;e<7;e++)T[j*7+e]=A[o+3+e]}
  const mid=lo.map((v,e)=>(v+hi[e])/2);let r=0;for(let j=0;j<V;j++)r=max(r,hypot(P[j*3]-mid[0],P[j*3+1]-mid[1],P[j*3+2]-mid[2]))
  let cur=idx;const levels=[],o=lo.map(v=>floor(v)),long=max(...hi.map((v,e)=>v-o[e])),steps=long>255?128:long>127?256:512;if(long>511)throw Error(key+' is too long')
  const care=CARE[+key.split('_')[1]-1e6];(care??(key.startsWith('crown')?[.003,.004,.006,.01]:ERRORS)).forEach((err,i)=>{
   const w=.4*err,painted=+key.split('_')[1]-1e6>1,[n_,k_]=process.argv[2]==='ways'?[1,4]:painted?[.6,i<2?20:8]:[.6,2],[q]=S.simplifyWithAttributes(cur,P,3,T,7,(print?[w,w,w,40*err,40*err,0,0]:[n_*w,n_*w,n_*w,k_*w,k_*w,k_*w,4*w]),null,0,err,['ErrorAbsolute','Prune','Sparse',...print||care?[]:['Permissive']])
   cur=q;if(!q.length){levels.push(null);return}
   const own=new Uint32Array(q),[map,u]=E.reorderMesh(own,true,true),VB=new DataView(new ArrayBuffer(u*16)),clip=(v,m)=>max(0,min(m,round(v)))
   for(let j=0;j<map.length;j++){const k=map[j];if(k===0xffffffff)continue;const s=first[j]*11,b=k*16;for(let e=0;e<3;e++)VB.setUint16(b+e*2,clip((A[s+e]-o[e])*steps,65535),true)
    VB.setUint16(b+6,clip(fam==='food'?A[s+9]*2048:A[s+9]*256,65535),true)
    const l=hypot(A[s+3],A[s+4],A[s+5])||1;for(let e=0;e<3;e++)VB.setInt8(b+8+e,round(A[s+3+e]/l*127));VB.setInt8(b+11,0)
    if(print){VB.setUint16(b+12,clip(A[s+6]*65535,65535),true);VB.setUint16(b+14,clip(A[s+7]*65535,65535),true)}
    else{for(let e=0;e<3;e++)VB.setUint8(b+12+e,clip(sqrt(max(0,A[s+6+e]))*255,255));VB.setUint8(b+15,fam==='food'?clip(sqrt(A[s+10])*32,255):255)}}
   const wide=u>65535,I=wide?own:Uint16Array.from(own);levels.push({n:u,i:own.length,vb:E.encodeGltfBuffer(new Uint8Array(VB.buffer),u,16,'ATTRIBUTES',0),ib:E.encodeGltfBuffer(new Uint8Array(I.buffer),own.length,wide?4:2,'TRIANGLES')})})
  parentPort.postMessage({key,o,k:steps,s:[...mid,r].map(v=>+v.toFixed(2)),levels})})
 parentPort.postMessage({})
}
