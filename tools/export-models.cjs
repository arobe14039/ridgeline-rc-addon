// Writes the Gymkhana Subaru and the Kitchen Cup end of the Kitchen as .glb files,
// for trying them in another engine. One unit is one metre, y is up, nose toward -z.
// Needs three.js's exporter, which the game does not ship:
//   npm pack three@0.188.0, unpack it, and point THREE_DIR at the "package" folder.
// Start the game server, then:
//   GAME_URL=... CHROMIUM=... THREE_DIR=... OUT=... node tools/export-models.cjs [car|scene]
// Colors kept per corner become a small palette picture. Shader-made surface grain,
// lamp light and moving effects are not in the files.
const open=require('./course-page.cjs'),fs=require('node:fs'),path=require('node:path')
const OUT=path.resolve(process.env.OUT||'export'),JSM=path.join(process.env.THREE_DIR||'three/package','examples/jsm')
fs.mkdirSync(OUT,{recursive:true})
const helper=`
;{
window.GX=null
const REG={x:[-60.5,60.5],z:[6,99.5]}
const notes={materials:{}}
const canvasOf=(tex,W,H)=>{const im=tex.image,c=document.createElement('canvas');c.width=W||im.width;c.height=H||im.height;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c}
const texFrom=(c,src,srgb=true)=>{const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(src){t.wrapS=src.wrapS;t.wrapT=src.wrapT;t.repeat.copy(src.repeat);t.offset.copy(src.offset);t.rotation=src.rotation;t.center.copy(src.center);t.flipY=src.flipY}else t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const cells=new Map(),palette=document.createElement('canvas');palette.width=palette.height=512
const pctx=palette.getContext('2d')
const cell=(r,g,b)=>{const c=new T.Color(r,g,b).getHex(T.SRGBColorSpace)&0xf8f8f8;let i=cells.get(c);if(i===undefined){i=cells.size;cells.set(c,i);pctx.fillStyle='#'+c.toString(16).padStart(6,'0');pctx.fillRect(i%64*8,(i>>6)*8,8,8)}return [(i%64*8+4)/512,((i>>6)*8+4)/512]}
const palTex=texFrom(palette);palTex.flipY=false
const seen=new Map();let mid=0
const matFor=(m,extra='',tweak)=>{
 const k=m.uuid+extra;if(seen.has(k))return seen.get(k)
 const o=new (m.clearcoat>0?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({color:m.color??0xffffff,roughness:m.roughness??.8,metalness:m.metalness??0,side:m.side,transparent:m.transparent&&m.opacity<1||(m.transparent&&!!m.map),opacity:m.opacity,alphaTest:m.alphaTest})
 if(m.clearcoat>0){o.clearcoat=m.clearcoat;o.clearcoatRoughness=m.clearcoatRoughness}
 if(m.emissive&&m.emissive.getHex()){o.emissive.copy(m.emissive);o.emissiveIntensity=m.emissiveIntensity}
 if(m.isMeshBasicMaterial){o.emissive.copy(m.color);o.emissiveIntensity=1}
 for(const [f,s] of [['map',true],['normalMap',false]])if(m[f]?.image&&m[f].image.width){o[f]=texFrom(canvasOf(m[f]),m[f],s)}
 if(m.normalMap)o.normalScale.copy(m.normalScale)
 if(m.userData.tones){const t=m.userData.tones,c=o.map.image,x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height),q=d.data,L=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,G=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055,lut=Array.from({length:256},(_,i)=>L(i/255))
  for(let i=0;i<q.length;i+=4){const r=lut[q[i]],g=lut[q[i+1]],b=lut[q[i+2]],n=Math.max(0,1-r-g-b);for(let j=0;j<3;j++){const h='rgb'[j];q[i+j]=255*G(Math.min(1,t.first.value[h]*r+t.second.value[h]*g+t.accent.value[h]*b+t.dark.value[h]*n))}}
  x.putImageData(d,0,0)}
 o.name='M_'+String(mid++).padStart(3,'0')+'_'+(m.name||(o.map?'pic':'c'+o.color.getHexString()))+extra
 tweak?.(o);notes.materials[o.name]={custom:Object.hasOwn(m,'onBeforeCompile'),type:m.type,key:Object.hasOwn(m,'customProgramCacheKey')?m.customProgramCacheKey().slice(0,60):''}
 seen.set(k,o);return o}
// groups: material -> raw triangle arrays, in one local frame
const bag=()=>({mats:new Map()})
const v=new T.Vector3(),nm=new T.Matrix3()
function push(b,geo,mat,M,{crop=false,start=0,count=Infinity,first=0}={}){
 const P=geo.attributes.position,N=geo.attributes.normal,U=geo.attributes.uv,C=mat.vertexColors?geo.attributes.color:null,F=geo.attributes.finish,S=geo.attributes.stuff,I=geo.index
 const end=Math.min(I?I.count:P.count,start+count),flip=M.determinant()<0;nm.getNormalMatrix(M)
 const range=geo.drawRange;start=Math.max(start,range.start);
 const e=Math.min(end,range.start+range.count),p=[[],[],[]]
 for(let i=start;i+2<e;i+=3){
  const ix=[0,1,2].map(k=>I?I.getX(i+k):i+k)
  if(flip)ix.reverse()
  ix.forEach((a,k)=>{v.fromBufferAttribute(P,a).applyMatrix4(M);p[k][0]=v.x;p[k][1]=v.y;p[k][2]=v.z})
  if(crop){const cx=(p[0][0]+p[1][0]+p[2][0])/3,cz=(p[0][2]+p[1][2]+p[2][2])/3;if(cx<REG.x[0]||cx>REG.x[1]||cz<REG.z[0]||cz>REG.z[1])continue}
  let extra='',tw=null
  const a=ix[0]
  if(F){const r=F.getX(a).toFixed(2),m=F.getY(a).toFixed(2);extra='_r'+r+'m'+m;tw=o=>{o.roughness=+r;o.metalness=+m}}
  if(S){const s=Math.round(S.getX(a));extra='_stuff'+s;tw=o=>{o.roughness=s===3?.25:s===9?.35:.75;o.metalness=s===9?.8:0;if(s===5){o.emissive.set(0xffd9a0);o.emissiveIntensity=4}}}
  const pal=C&&!mat.map
  if(pal){extra+='_pal';const old=tw;tw=o=>{o.map=palTex;o.color.set(mat.color??0xffffff);old?.(o)}}
  const om=matFor(mat,extra,tw);let g=b.mats.get(om);if(!g)b.mats.set(om,g={p:[],n:[],u:[],c:[],hasC:!!C&&!pal})
  for(let k=0;k<3;k++){const a=ix[k];g.p.push(p[k][0],p[k][1],p[k][2])
   if(N){v.fromBufferAttribute(N,a).applyMatrix3(nm).normalize();g.n.push(v.x,v.y,v.z)}else g.n.push(0,1,0)
   if(pal)g.u.push(...cell(C.getX(ix[0]),C.getY(ix[0]),C.getZ(ix[0])));else if(U)g.u.push(U.getX(a),U.getY(a));else g.u.push(0,0)
   if(g.hasC)g.c.push(C.getX(a),C.getY(a),C.getZ(a))}
 }}
const nodes=(b,name,merge)=>{const root=new T.Group();root.name=name
 for(const [m,g] of b.mats){if(!g.p.length)continue;let G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(g.p,3));G.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));G.setAttribute('uv',new T.Float32BufferAttribute(g.u,2));if(g.hasC)G.setAttribute('color',new T.Float32BufferAttribute(g.c,3))
  G=weld(G);const o=new T.Mesh(G,m);o.name=name+'_'+root.children.length;root.add(o)}
 return root}
let weld=g=>g
const each=(o,f,b,M0,opt)=>{ // one mesh of any kind
 const G=o.geometry,E=new T.Matrix4(),list=[o.material].flat()
 const one=(M,r={})=>{if(list.length>1&&G.groups.length)for(const g of G.groups)push(b,G,list[g.materialIndex],M,{...opt,start:g.start,count:g.count});else push(b,G,list[0],M,{...opt,...r})}
 const W=new T.Matrix4().multiplyMatrices(M0,o.matrixWorld)
 if(o.isBatchedMesh){const n=o._instanceInfo.length;for(let i=0;i<n;i++){if(!o._instanceInfo[i].active)continue;o.getMatrixAt(i,E);const r=o.getGeometryRangeAt(o.getGeometryIdAt(i));f(i,new T.Matrix4().multiplyMatrices(W,E),{start:r.start,count:r.count})}}
 else if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,E);f(i,new T.Matrix4().multiplyMatrices(W,E))}
 else f(0,W)
}
const save=async root=>{log('save',root.name);const s=new T.Scene();s.add(root);const buf=await new GX().parseAsync(s,{binary:true,maxTextureSize:4096,onlyVisible:false});let r='';const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=32768)r+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(r)}
const log=(...a)=>console.log(((performance.now()/1000)|0)+'s',...a)
const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
window.prep=async()=>{GX=(await import('/gx/exporters/GLTFExporter.js')).GLTFExporter;const {mergeVertices}=await import('/gx/utils/BufferGeometryUtils.js');weld=g=>mergeVertices(g,1e-5);return true}
window.carOut=async()=>{
 const {buildVehicle,pose}=await import('/vehicle.js'),{vehicles}=await import('/models.js'),{tune}=await import('/tuning.js')
 const model=tune(vehicles.find(m=>m.id==='gymkhana-sti'),[]),stand=new T.Scene(),rig=buildVehicle(stand,model),ride=model.droop-9.81/(model.spring*4)
 pose(rig,new T.Vector3(0,ride+model.radius,0),new T.Quaternion(),0,0,Array(4).fill(ride));const p=rig.p;stand.updateMatrixWorld(true)
 const inv=p.matrixWorld.clone().invert(),root=new T.Group();root.name='GymkhanaSubaru'
 const body=bag(),wheels=rig.wheels.map(()=>bag()),tires=rig.wheels.map(w=>w.tire)
 p.traverse(o=>{if(!o.isMesh||!visible(o))return;const m=[o.material].flat()[0];if(m.isMeshBasicMaterial&&m.transparent)return
  let q=o,k=-1;while(q&&q!==p){k=tires.indexOf(q);if(k>=0)break;q=q.parent}
  const M0=k>=0?tires[k].matrixWorld.clone().invert():inv
  each(o,(i,M,r)=>push(k>=0?wheels[k]:body,o.geometry,m,M,r),null,M0)})
 log('car gathered');root.add(nodes(body,'Body'));log('car welded')
 const places=rig.wheels.map(w=>{const x=new T.Vector3();w.tire.getWorldPosition(x);return x.applyMatrix4(inv).toArray()})
 const files={car_body:await save(root)}
 for(let i=0;i<4;i++)files['car_wheel_'+i]=await save(nodes(wheels[i],'Wheel_'+i))
 const w=new T.Vector3();p.getWorldPosition(w)
 return {files,places,at:w.toArray(),model:Object.fromEntries(Object.entries(model).filter(([,x])=>typeof x==='number'||Array.isArray(x)&&x.length<8))}}
window.sceneOut=async()=>{
 const st=stages[1],s=st.scene;s.updateMatrixWorld(true)
 const I=new T.Matrix4(),fixed=bag(),counter=bag(),room=bag(),loose=[]
 const car=new Set();for(const r of rigs.values()){car.add(r.rig.p);if(r.root)car.add(r.root)}
 const isLoose=new Map((st.loose??[]).map((o,i)=>[o,i])),propBag=new Map()
 const under=(o,set)=>{for(;o;o=o.parent)if(set.has(o))return o;return null}
 // Loose props share batched meshes: map mesh+slot to a prop.
 const slot=new Map();(st.props??[]).forEach((item,i)=>item?.slots?.forEach(([m,id])=>slot.set(m.uuid+':'+id,i)))
 const put=(key,p,q)=>{if(!propBag.has(key))propBag.set(key,{b:bag(),p,q});return propBag.get(key)}
 let skipped=[]
 s.traverse(o=>{
  if(!o.isMesh||!visible(o)||under(o,car))return
  const m=[o.material].flat()[0]
  if(o.name==='room'||o.geometry.attributes.stuff){each(o,(i,M,r)=>push(room,o.geometry,m,M,r),null,I);return}
  if(m.isShaderMaterial||m.colorWrite===false||o.name==='golden-nuts'||m.isMeshBasicMaterial&&m.transparent||m.side===T.BackSide&&m.isMeshBasicMaterial){skipped.push([o.name,m.type,o.geometry.attributes.position?.count]);return}
  const L=under(o,isLoose)
  if(L){const w=L.position;if(w.x<REG.x[0]||w.x>REG.x[1]||w.z<REG.z[0]||w.z>REG.z[1])return
   const e=put('loose'+isLoose.get(L),L.position.clone(),L.quaternion.clone());each(o,(i,M,r)=>push(e.b,o.geometry,m,M,r),null,new T.Matrix4().compose(e.p,e.q,new T.Vector3(1,1,1)).invert());return}
  each(o,(i,M,r)=>{
   const k=slot.get(o.uuid+':'+i)
   if(k!==undefined){const p=new T.Vector3(),q=new T.Quaternion(),z=new T.Vector3();M.decompose(p,q,z);if(p.x<REG.x[0]||p.x>REG.x[1]||p.z<REG.z[0]||p.z>REG.z[1])return
    const e=put('prop'+k+'_'+(st.props[k].spec.larder||st.props[k].spec.scan||st.props[k].spec.kind),p,q);push(e.b,o.geometry,m,M.clone().premultiply(new T.Matrix4().compose(e.p,e.q,new T.Vector3(1,1,1)).invert()),r);return}
   push(m.customProgramCacheKey?.().includes?.('planks')?counter:fixed,o.geometry,m,M,{...r,crop:true})},null,I)
 })
 log('scene gathered');const lg=new T.Group();lg.name='Loose'
 for(const [k,e] of propBag){const g=nodes(e.b,k);if(!g.children.length)continue;g.position.copy(e.p);g.quaternion.copy(e.q);lg.add(g)}
 const size=b=>[...b.mats.values()].reduce((n,g)=>n+g.p.length/9,0)
 const info={fixed:size(fixed),counter:size(counter),room:size(room),loose:[...propBag].map(([k,e])=>[k,size(e.b),e.p.toArray().map(n=>+n.toFixed(2))]),skipped,palette:cells.size}
 return {files:{kitchen_fixed:await save(nodes(fixed,'Kitchen')),kitchen_counter:await save(nodes(counter,'Counter')),kitchen_room:await save(nodes(room,'Room')),kitchen_loose:await save(lg)},info,notes}}

}`
;(async()=>{
 const route=async page=>page.route('**/gx/**',r=>{const f=path.join(JSM,new URL(r.request().url()).pathname.slice(4));r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f,'utf8')})})
 console.log('opening');const {browser,page}=await open(1,helper,{level:'high'});await route(page);console.log('open',process.uptime())
 page.on('console',m=>console.log('>',m.text().slice(0,300)))
 await page.evaluate(()=>prep())
 const write=f=>{for(const [k,b] of Object.entries(f)){fs.writeFileSync(path.join(OUT,k+'.glb'),Buffer.from(b,'base64'))}}
 if(process.argv[2]!=='scene'){const c=await page.evaluate(()=>carOut());write(c.files);delete c.files;fs.writeFileSync(path.join(OUT,'car.json'),JSON.stringify(c,null,1));console.log(JSON.stringify(c))}
 if(process.argv[2]==='car'){await browser.close();return}
 const s=await page.evaluate(()=>sceneOut());write(s.files);delete s.files
 fs.writeFileSync(path.join(OUT,'scene.json'),JSON.stringify(s,null,1))
 console.log(JSON.stringify(s.info).slice(0,3500))
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
