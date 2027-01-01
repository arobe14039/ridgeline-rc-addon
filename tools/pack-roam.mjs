// Packs the models of the free roam games and Kitchen jobs for the game. They are made in ridgeline-unreal, scripts/roam/models.mjs.
//   npm install --no-save meshoptimizer          (in a folder; MODULES=that folder)
//   MODULES=/tmp/m node tools/pack-roam.mjs <folder with the .glb files> <colors.json> [out]
// Writes roam-models.bin, two versions of each by distance. roammodels.js reads it. A corner is 16 bytes: place 3 x 16 bit and what it is made
// of (surface and gloss as in roompack.js, or roughness), normal 3 x 8 and 1 for plain paint or 2 for metal, color 3 x 8 and the size of the surface.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
const find=createRequire(path.join(path.resolve(process.env.MODULES??'.'),'x.js'))
const {MeshoptSimplifier:S,MeshoptEncoder:E}=await import(pathToFileURL(find.resolve('meshoptimizer')).href)
await S.ready;await E.ready;S.useExperimentalFeatures=true
const {round,max,min,sqrt,hypot,abs}=Math,[,,FROM,COLORS,OUT=path.join(path.dirname(fileURLToPath(import.meta.url)),'../ridgeline/app/roam-models.bin')]=process.argv
const paint=JSON.parse(fs.readFileSync(COLORS)),here=(process.env.ONLY?.split(',')??fs.readdirSync(FROM).filter(f=>f.endsWith('.glb')).map(f=>f.slice(3,-4)))
// How far the two versions may be from the real shape, metres. Small things are seen from close by.
const FINE={LoadFlour:.003,LoadRice:.003,RevealCake:.003,Thimble:.002,Podium:.008,Jam:.005,Scale:.008,SpiceChest:.008,SpiceLeaf:.008,RevealFrame:.012,RevealDome:.006,Napkin:.014,Doily:.004,GraterDress:.014,GraterLane:.01,GraterGate:.012,MatMint:.014,MatCherry:.014,HopTarget:.004,DareStart:.004,DareEnd:.004,GoldenCheese:.004,Biscuit:.003}
const clip=(v,m)=>max(0,min(m,round(v))),parts=[],list=[];let at=0
const put=b=>{const o=[at,b.length];parts.push(Buffer.from(b));at+=b.length;while(at%4){parts.push(Buffer.alloc(1));at++}return o}
for(const whole of here.flatMap(n=>[n,n+'~']))one(whole)
// A name with ~ is the part of a model that is printed: its picture place takes the room of the color.
function one(whole){
 const print=whole.endsWith('~'),name=whole.replace('~','');
 const b=fs.readFileSync(`${FROM}/SM_${name}.glb`),jl=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jl)),bin=b.subarray(28+jl)
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],w={SCALAR:1,VEC2:2,VEC3:3}[a.type],K=a.componentType===5125?Uint32Array:Float32Array,o=bin.byteOffset+v.byteOffset;return new K(bin.buffer.slice(o,o+a.count*w*4))}
 const P=[],A=[],I=[]
 for(const p of j.meshes[0].primitives){
   if((j.materials[p.material].name==='Label')!==print)continue
   const t=p.attributes,pos=read(t.POSITION),nor=read(t.NORMAL),ix=read(p.indices),mat=j.materials[p.material].name,kit=mat==='Food'||mat==='Craft',c=paint[mat],base=P.length/3
   if(print){const uv=read(t.TEXCOORD_0);for(let i=0;i<pos.length/3;i++){P.push(pos[i*3],pos[i*3+1],pos[i*3+2]);A.push(nor[i*3],nor[i*3+1],nor[i*3+2],uv[i*2],uv[i*2+1],0,0,0,3)}for(const i of ix)I.push(i+base);continue}
   if(!kit&&!c)throw Error(name+': no color for '+mat)
   const a=kit&&read(t.TEXCOORD_1),d=kit&&read(t.TEXCOORD_2),f=kit&&read(t.TEXCOORD_3)
   for(let i=0;i<pos.length/3;i++){P.push(pos[i*3],pos[i*3+1],pos[i*3+2]);A.push(nor[i*3],nor[i*3+1],nor[i*3+2],...kit?[a[i*2],a[i*2+1],d[i*2],f[i*2]+(mat==='Craft'?16:0),f[i*2+1],0]:[c[0],c[1],c[2],c[3],0,c[4]?2:1])}
   for(const i of ix)I.push(i+base)
 }
 if(!I.length)return
 const n=P.length/3,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<n;i++)for(let e=0;e<3;e++){lo[e]=min(lo[e],P[i*3+e]);hi[e]=max(hi[e],P[i*3+e])}
 // Corners that agree become one.
 const ids=new Map(),first=[],idx=new Uint32Array(I.length)
 const of=new Uint32Array(n);for(let i=0;i<n;i++){const k=[0,1,2].map(e=>round(P[i*3+e]*20000)).concat([0,1,2].map(e=>round(A[i*9+e]*60)),[3,4,5].map(e=>round(A[i*9+e]*(print?4000:200))),round(A[i*9+6]*4000),round(A[i*9+7]*50),A[i*9+8]).join();let q=ids.get(k);if(q===undefined){q=first.length;ids.set(k,q);first.push(i)}of[i]=q}
 I.forEach((v,i)=>idx[i]=of[v])
 const V=first.length,PP=new Float32Array(V*3),T=new Float32Array(V*9);first.forEach((i,j)=>{for(let e=0;e<3;e++)PP[j*3+e]=P[i*3+e];for(let e=0;e<9;e++)T[j*9+e]=A[i*9+e]})
 const steps=65000/max(...hi.map((v,e)=>v-lo[e])),levels=[];let cur=idx
 const long=max(...hi.map((v,e)=>v-lo[e]))
 // Checked cloth: where squares of several colors meet stays, or the squares turn into triangles.
 const keep=new Uint8Array(V);if(name==='GraterDress'){const met=new Map(),key=j=>[0,1,2].map(e=>round(PP[j*3+e]*2000)).join(),flat=j=>PP[j*3+1]<.03&&T[j*9+1]>.9;for(let j=0;j<V;j++)if(flat(j))met.set(key(j),(met.get(key(j))??0)+1);for(let j=0;j<V;j++)if(flat(j)&&(met.get(key(j))>2||abs(PP[j*3])>3.42||[1.1,10.9,13.1,22.9,25.1,31.6].some(z=>abs(PP[j*3+2]-z)<.01)))keep[j]=1}
 for(const err of [FINE[name]??.0012,min(.05,max(.008,long*.012))]){
   const w=.4*err;[cur]=S.simplifyWithAttributes(cur,PP,3,T,9,[.6*w,.6*w,.6*w,...print?[6*w,6*w,0]:[2*w,2*w,2*w],4*w,0,w*4],keep,0,err,['ErrorAbsolute','Prune','Permissive'])
   if(!cur.length)throw Error(name+': nothing is left')
   const own=new Uint32Array(cur),[map,u]=E.reorderMesh(own,true,true),B=new DataView(new ArrayBuffer(u*16))
   for(let j=0;j<V;j++){const k=map[j];if(k===0xffffffff)continue;const b=k*16,t=j*9,kind=T[t+8],l=hypot(T[t],T[t+1],T[t+2])||1
     for(let e=0;e<3;e++){B.setUint16(b+e*2,clip((PP[j*3+e]-lo[e])*steps,65535),true);B.setInt8(b+8+e,round(T[t+e]/l*127));if(!print)B.setUint8(b+12+e,clip(sqrt(max(0,T[t+3+e]))*255,255))}
     if(print){B.setUint16(b+6,clip(T[t+3]*65535,65535),true);B.setInt8(b+11,3);B.setUint16(b+12,clip(T[t+4]*65535,65535),true);continue}
     B.setUint16(b+6,clip(kind?T[t+6]*65535:T[t+6]*2048,65535),true);B.setInt8(b+11,kind);B.setUint8(b+15,kind?0:clip(sqrt(T[t+7])*32,255))}
   if(u>65535)throw Error(name+': too many corners')
   levels.push({n:u,i:own.length,v:put(E.encodeGltfBuffer(new Uint8Array(B.buffer),u,16,'ATTRIBUTES',0)),x:put(E.encodeGltfBuffer(new Uint8Array(Uint16Array.from(own).buffer),own.length,2,'TRIANGLES'))})
 }
 console.log(whole,I.length/3,'->',levels.map(l=>l.i/3).join(', '))
 list.push({name:whole,o:lo.map(v=>+v.toFixed(5)),k:steps,b:hi.map(v=>+v.toFixed(4)),l:levels})
}
const text=JSON.stringify({models:list}),head=Buffer.from(text+' '.repeat((4-Buffer.byteLength(text)%4)%4)),size=Buffer.alloc(4);size.writeUInt32LE(head.length)
const all=Buffer.concat([size,head,...parts]);fs.writeFileSync(OUT,all);console.log((all.length/1048576).toFixed(2),'MB')
