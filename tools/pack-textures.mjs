// Compressed copies of the scenery pictures, for Low and Medium. The graphics chip
// reads them as they are, so they take 4 to 8 times less graphics memory than a
// .webp, which has to be unpacked first. High and Ultra keep the .webp files.
// Run it after changing a picture. The server leaves out a copy whose picture has
// changed since, and the game then uses the picture itself.
//   npm install --no-save ktx2-encoder sharp
//   node tools/pack-textures.mjs [part of a name]
import fs from 'node:fs'
import {availableParallelism} from 'node:os'
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {encodeToKTX2} from 'ktx2-encoder'
const app=new URL('../ridgeline/app/',import.meta.url),list=new URL('packed.json',app)
const LARGEST=2048
// Left out: pictures the game paints with or bakes light from, and tiny ones.
const wanted=name=>/^(scan-.*|photo-(rock|bark|soil|grass|concrete|brick|sack|cliff|gravel))\.webp$|^oak\.jpg$/.test(name)&&!/^scan-(sprig|.*-gloss)\./.test(name)
const known=fs.existsSync(list)?JSON.parse(fs.readFileSync(list)):{}
const names=fs.readdirSync(app).filter(wanted)
const copyOf=name=>new URL('packed/'+name.replace(/\.\w+$/,'.ktx2'),app)
const shaOf=name=>createHash('sha256').update(fs.readFileSync(new URL(name,app))).digest('hex').slice(0,16)
if(isMainThread){
 // A few at a time: a large picture takes ten seconds.
 const jobs=names.filter(name=>(process.argv[2]&&name.includes(process.argv[2]))||known[name]!==shaOf(name)||!fs.existsSync(copyOf(name)))
 await Promise.all(Array.from({length:Math.min(jobs.length,Math.max(1,availableParallelism()-1))},()=>new Promise((done,fail)=>{
   const w=new Worker(new URL(import.meta.url),{stdout:true}),next=()=>{const name=jobs.shift();if(name)w.postMessage(name);else w.terminate().then(done)}
   w.on('message',({name,note})=>{known[name]=shaOf(name);console.log(note);next()});w.on('error',fail);next()
 })))
 for(const name of Object.keys(known))if(!names.includes(name)){delete known[name];fs.rmSync(copyOf(name),{force:true})}
 fs.writeFileSync(list,JSON.stringify(Object.fromEntries(Object.entries(known).sort()),null,1)+'\n')
}else parentPort.on('message',async name=>parentPort.postMessage({name,note:await pack(name)}))
async function pack(name){
 const data=fs.readFileSync(new URL(name,app))
 const bumps=/-(n|relief)\./.test(name),data3=/^photo-(rock|bark|concrete|sack|brick)/.test(name)
 // Scans keep the glTF convention, first row at v = 0. The others are drawn upside down.
 let picture=sharp(data);if(!name.startsWith('scan-'))picture=picture.flip()
 const {width,height}=await sharp(data).metadata()
 if(Math.max(width,height)>LARGEST)picture=sharp(await picture.png({compressionLevel:1}).toBuffer()).resize({width:width>=height?LARGEST:null,height:height>width?LARGEST:null})
 const {data:pixels,info}=await picture.ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const packed=await encodeToKTX2(new Uint8Array(pixels),{isUASTC:false,generateMipmap:true,isNormalMap:bumps,isPerceptual:!bumps,isSetKTX2SRGBTransferFunc:!bumps&&!data3,
   qualityLevel:/^scan-(larder|kitchen)-color/.test(name)?240:bumps?190:128,   // these are full of lettering
  compressionLevel:2,imageDecoder:async()=>({width:info.width,height:info.height,data:new Uint8Array(pixels)})})
 fs.mkdirSync(new URL('packed/',app),{recursive:true});fs.writeFileSync(copyOf(name),packed)
 return [name,info.width+'x'+info.height,(data.length/1024|0)+' kB to',(packed.length/1024|0)+' kB'].join(' ')
}
