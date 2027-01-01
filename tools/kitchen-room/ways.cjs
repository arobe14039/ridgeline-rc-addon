// Draws the two ways that go with the room, Crumbtown Express under the table and the mouse's den and tunnel, and writes their shapes like
// capture.cjs: node ways.cjs <ridgeline-unreal> <app folder of mat.cjs> <out> tunnel|hole|pantry
// and the pantry behind the red door (pantry).
// Their drawing code runs as it is; what it asks of the Kitchen's own materials becomes one of the 32 surfaces (SURF).
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright')
const [,,UE,APP,OUT,WHICH='tunnel']=process.argv;fs.mkdirSync(OUT,{recursive:true})
// [surface, metres that one picture covers, roughness times this, color]
const SURF={ply:[24,5,1,[.62,.42,.24]],oak:[24,5,.8,[.8,.62,.42]],paint:[23,5,.8],gloss:[26,4,.6],steel:[26,4,.45],tape:[28,4,.8],matt:[23,3,1.8],top:[24,5,.8,[.8,.45,.2]],teal:[23,5,.9,[.05,.21,.26]],card:[28,4,1.6,[.64,.36,.14]],crumb:[2,2.6,1.4]}
// Materials with pictures of their own: a surface, a picture ('print' or one that repeats), or nothing.
const NAMED={tunnelboard:[28,4,1.6,[.64,.36,.14]],tunnelflute:[28,1,1.6,[.42,.22,.08]],tunnelcloth:[17,1.7,1.6,[.8,.77,.72]],tunnelfelt:[16,2.2,1.8,[.72,.72,.68]],tunnelknit:[18,2.2,1.6,[.7,.67,.62]],tunnelbark:[24,3,1.6,[.68,.56,.46]],tunnelink:null,tunnelflame:null,
 tunnel:'signs',tunnelpaper:'paper',jarglass:'glass',mouseglass:'glass',cloth:'cloth'}
let code=require(`${UE}/scripts/kitchen-${{hole:'mousehole'}[WHICH]??WHICH}/export-lib.cjs`).code()
const was=code;code=code.replace(/^for\(const \[k,n\] of Object\.entries\(M\)\)\{.*$/m,()=>`for(const [k,[surf,size,gloss,tone]] of Object.entries(${JSON.stringify(SURF)}))M[k]={surf,size,gloss,tone};M.room=new T.MeshStandardMaterial({name:'room'});M.cloth=new T.MeshStandardMaterial({name:'cloth'})`)
if(code===was)throw Error('no materials found')
const page0=`<!doctype html><script type=importmap>{"imports":{"three":"./node_modules/three/build/three.module.js"}}</script><script type=module>
import * as T from './node_modules/three/build/three.module.js'
import {foodMaterials} from './foodkit.js'
const NAMED=${JSON.stringify(NAMED)},send=(n,b)=>fetch('/put?n='+n,{method:'POST',body:b}),list=[]
window.T=T;window.scene=new T.Scene();window.EX={material:()=>''}
window.go=async()=>{const kit=foodMaterials(),built=rampBuild(T,scene,EX),pics={}
 for(const {name,class:cls,mesh,at} of built.parts){if(cls==='moving'||cls==='loose'||at&&!at.length||!at&&/^(potato|onion|apple|lemon|biscuit)[0-9]*$/.test(name))continue
  const m=mesh.material,g=mesh.geometry,n=g.attributes.position.count,a={position:g.attributes.position.array,normal:g.attributes.normal.array,color:g.attributes.color.array};let kind,F=g.attributes.finish?.array
  mesh.updateMatrixWorld(true)
  if(m===kit.food)kind='Food';else if(m===kit.craft)kind='Craft';else if(m.name==='room'){kind='room';a.stuff=g.attributes.stuff.array}
  else{const to=m.name in NAMED?NAMED[m.name]:'pic-'+m.name;if(!to)continue
   if(Array.isArray(to)){const [s,size,gloss,c]=to;kind=s>15?'Craft':'Food';F=new Float32Array(n*2);for(let i=0;i<n;i++){F[i*2]=s%16+Math.min(.98,gloss*.49);F[i*2+1]=size;for(let e=0;e<3;e++)a.color[i*3+e]*=c[e]}}
   else{kind=to==='glass'?'FoodGlass':to;if(to!=='glass'){a.uv=g.attributes.uv.array;if(m.map&&!pics[to]){pics[to]=1;await send(to+'.png',await new Promise(r=>m.map.image.toBlob(r)))}}}}
  if(F)a.finish=F
  const info={id:list.length,kind,name,soft:cls==='soft',under:cls==='under'||undefined,attr:{},M:mesh.matrixWorld.toArray(),at:at??undefined},parts=[];let o=0
  const add=q=>{const u=new Uint8Array(q.buffer,q.byteOffset,q.byteLength),r={at:o,n:q.length,t:q.constructor.name};parts.push(u);o+=u.length;while(o%4){parts.push(new Uint8Array(1));o++}return r}
  for(const [k,v] of Object.entries(a))info.attr[k]=add(v);info.index=add(g.index.array);list.push(info);await send(info.id+'.bin',new Blob(parts))}
 await send('meta.json',JSON.stringify({list,lamps:built.lamps,life:built.life}));return list.length}
window.ready=1
</script>`
const mime={js:'text/javascript',png:'image/png',webp:'image/webp',json:'application/json'}
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');if(q.method==='POST'){const f=fs.createWriteStream(path.join(OUT,path.basename(u.searchParams.get('n'))));q.pipe(f);f.on('finish',()=>r.end('ok'));return}
 if(u.pathname==='/bake.html'){r.setHeader('content-type','text/html');return r.end(page0)}
 fs.readFile(path.join(APP,decodeURIComponent(u.pathname)),(e,b)=>{if(e){console.log('404',u.pathname);r.statusCode=404;return r.end()}r.setHeader('content-type',mime[u.pathname.split('.').pop()]??'application/octet-stream');r.end(b)})})
srv.listen(0,async()=>{const b=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--js-flags=--max-old-space-size=8192']})
 try{const p=await b.newPage();p.setDefaultTimeout(200000);p.on('pageerror',e=>console.log('ERR',e.message,(e.stack+'').slice(0,600)));p.on('console',m=>m.type()==='error'&&console.log('CON',m.text().slice(0,300)))
 await p.goto(`http://localhost:${srv.address().port}/bake.html`);await p.waitForFunction(()=>window.ready,null,{timeout:25000});console.log(await p.evaluate(code),await p.evaluate(()=>go()),'shapes')}catch(e){console.log(e.message.slice(0,1500));process.exitCode=1}finally{await b.close();srv.close()}})
