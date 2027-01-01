// The scenery's pictures. Low and Medium use compressed copies that the graphics
// chip reads as they are: 4 to 8 times less graphics memory, and nothing to unpack
// on the way there. tools/pack-textures.mjs makes them. High and Ultra, and
// graphics chips without either kind of compression, use the pictures themselves.
import * as T from './node_modules/three/build/three.module.js'
const kinds={
 s3tc:[[2,T.RGB_S3TC_DXT1_Format],[3,T.RGBA_S3TC_DXT5_Format]],
 etc:[[0,T.RGB_ETC2_Format],[1,T.RGBA_ETC2_EAC_Format]]
}
let kind=null,compact=false,limit=2048,lean=false
// Which compression this graphics chip has. Colors need the sRGB half of S3TC.
export function supportPacked(gl){
 const has=name=>gl.extensions.has(name)
 kind=has('WEBGL_compressed_texture_s3tc')&&has('WEBGL_compressed_texture_s3tc_srgb')?'s3tc':has('WEBGL_compressed_texture_etc')?'etc':null
}
// For courses built from now on. `largest` is the longest side of a picture.
export function usePacked(on,largest){compact=on&&!!kind;limit=largest;lean=on}
// Low and Medium: pictures that a course paints itself should be smaller there.
export const isLean=()=>lean
const copyOf=file=>'packed/'+file.replace(/\.\w+$/,'.ktx2')
export const isPacked=file=>compact&&!!globalThis.boot?.url(copyOf(file))

// Unpacking runs beside the game, in up to two workers that close when idle.
const source=`let ready
onmessage=async ({data:{id,script,wasm,file,formats}})=>{
 try{
  ready??=(importScripts(script),fetch(wasm).then(r=>{if(!r.ok)throw Error('Transcoder '+r.status);return r.arrayBuffer()}).then(wasmBinary=>BASIS({wasmBinary})).then(b=>(b.initializeBasis(),b)))
  const basis=await ready,k=new basis.KTX2File(new Uint8Array(file))
  try{
   if(!k.isValid()||!k.startTranscoding())throw Error('Not a packed picture')
   const alpha=k.getHasAlpha()?1:0,mips=[]
   for(let level=0;level<k.getLevels();level++){
    const {origWidth:width,origHeight:height}=k.getImageLevelInfo(level,0,0),data=new Uint8Array(k.getImageTranscodedSizeInBytes(level,0,0,formats[alpha]))
    if(!k.transcodeImage(data,level,0,0,formats[alpha],0,-1,-1))throw Error('Transcoding failed')
    mips.push({data,width,height})
   }
   postMessage({id,alpha,mips},mips.map(m=>m.data.buffer))
  }finally{k.close();k.delete()}
 }catch(error){ready=null;postMessage({id,error:String(error)})}
}`
const workers=[],waiting=new Map()
let count=0,idle
function hire(){
 const w=new Worker(URL.createObjectURL(new Blob([source],{type:'text/javascript'})))
 w.jobs=0
 w.onmessage=({data})=>finish(w,data.id,data)
 w.onerror=()=>{
   workers.splice(workers.indexOf(w),1);w.terminate()
   for(const [id,job] of [...waiting])if(job.w===w)finish(w,id,{error:'Worker stopped'})
 }
 workers.push(w)
 return w
}
function finish(w,id,data){
 const job=waiting.get(id)
 if(!job)return
 waiting.delete(id);w.jobs--
 data.error?job.fail(Error(data.error)):job.done(data)
 clearTimeout(idle)
 if(!waiting.size)idle=setTimeout(()=>{for(const w of workers.splice(0))w.terminate()},8000)
}
function unpack(file){
 const at=name=>new URL(globalThis.boot.url(name),location.href).href
 const w=workers.length<2&&(!workers.length||workers.every(w=>w.jobs))?hire():workers.reduce((a,b)=>b.jobs<a.jobs?b:a)
 return new Promise((done,fail)=>{
   const id=++count
   waiting.set(id,{w,done,fail});w.jobs++;clearTimeout(idle)
   w.postMessage({id,file,script:at('vendor/basis_transcoder.js'),wasm:at('vendor/basis_transcoder.wasm'),formats:kinds[kind].map(([n])=>n)},[file])
 })
}
const packed=new Map(),here=new Map(),asked=new Map()
let clock=0
// Downloads and unpacks one picture. A failure is forgotten, so that the next one
// to ask tries again.
export function loadPacked(file){
 asked.set(file,++clock)
 if(packed.has(file))return packed.get(file)
 const job=fetch(globalThis.boot.url(copyOf(file))).then(r=>{if(!r.ok)throw Error(file+' '+r.status);return r.arrayBuffer()}).then(unpack)
 packed.set(file,job);job.then(data=>here.set(file,data),()=>packed.delete(file))
 return job
}
// A picture for a material, filled in when it is here. `flip` is the usual way up
// for our own shapes; scans have their first row at v = 0. The packed copies are
// stored the way up each picture is used. `fine` goes over the limit of the level,
// for pictures full of lettering.
export function picture(file,{color=true,flip=true,repeat=true,sharp=1,fine=1}={}){
 let map
 if(isPacked(file)){
   map=new T.CompressedTexture([],4,4,T.RGB_ETC2_Format)
   const fill=({alpha,mips})=>{
     // Low takes the smaller copies inside.
     const fits=mips.findIndex(m=>Math.max(m.width,m.height)<=limit*fine)
     map.mipmaps=mips.slice(Math.max(0,fits));map.image={width:map.mipmaps[0].width,height:map.mipmaps[0].height}
     map.format=kinds[kind][alpha][1];map.needsUpdate=true
     // Unpacked pictures are large, so they go with the course that used them,
     // unless the next course has asked for this one in the meantime.
     const at=clock
     map.addEventListener('dispose',()=>{if(asked.get(file)<=at){packed.delete(file);here.delete(file)}})
   }
   // At once when the loading screen has fetched it already.
   if(here.has(file))fill(here.get(file))
   else loadPacked(file).then(fill).catch(e=>console.error('Picture unavailable',e))
 }else{
   const image=globalThis.boot.texture(file)
   map=new T.Texture(image);map.flipY=flip
   if(image.complete&&image.naturalWidth)map.needsUpdate=true
   else image.addEventListener('load',()=>{map.needsUpdate=true},{once:true})
 }
 if(color)map.colorSpace=T.SRGBColorSpace
 if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=sharp
 return map
}
