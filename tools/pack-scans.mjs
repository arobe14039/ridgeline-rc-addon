// Packs Poly Haven scans (CC0) and Google Scanned Objects (CC BY 4.0) into
// ridgeline/app/scans.bin and scan-*.webp.
// Usage: node tools/pack-scans.mjs <folder with one glTF or OBJ folder per model> [set]
// Sets: yard (the default) for the Backyard, desert for Red Rock Pass, which goes
// to scans-desert.bin and scan-desert-*.webp.
// Needs `npm i meshoptimizer` next to the models and python3 with
// Pillow and numpy. Each model is fitted so its longest listed side is `size`.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
const root=process.argv[2],need=createRequire(root+'/')
const {MeshoptSimplifier:simplifier}=need('meshoptimizer'),T=await import('../ridgeline/app/node_modules/three/build/three.module.js')
const app=new URL('../ridgeline/app/',import.meta.url).pathname
// name: [model, parts to keep, triangles, color texture size, centered, thin]
// thin: leave out whole leaves and enlarge the rest, for bushes.
const sets={yard:{
 gnome:['garden_gnome',/./,4200,1024],duck:['rubber_duck_toy',/./,1500,512,1],soccer:['football',/_inflated/,1920,1024,1],baseball:['baseball_01',/./,1400,512,1],
 pot:['planter_pot_clay',/./,1300,512],plant:['potted_plant_02',/./,9000,1024],ivy:['potted_plant_01',/./,11000,512],
 spade:['rusted_spade_01',/./,1600,512],tyre:['old_tyre',/./,2880,1024,1],sprinklerBody:['garden_sprinkler_01',/body|wheels/,2400,512],sprinklerArm:['garden_sprinkler_01',/spinner|nozel/,1500,512,1],
 driver:['flathead_screwdriver',/./,1000,512,1],chair:['outdoor_table_chair_set_01',/chair_01$/,3752,1024],table:['outdoor_table_chair_set_01',/_table$/,2324,1024],
 compost:['compost_bags',/floorstacked/,2600,1024],compostUp:['compost_bags',/standing/,2600,1024],stump:['tree_stump_01',/./,5200,1024],
 gloves:['garden_gloves_01',/./,2800,1024,1],trowel:['trowel_01',/./,1600,512,1],tape:['measuring_tape_01',/./,1500,512],
 sprayA:['spray_paint_bottles',/bottles$/,1500,512],sprayB:['spray_paint_bottles_02',/02$/,1800,512],sprayC:['lubricant_spray',/tin|tape/,1700,512],
 tin:['cleaner_tin_01',/./,1500,512],polish:['leather_cleaner_can',/./,1300,512],can:['watering_can_metal_01',/./,3600,1024],
 lantern:['Lantern_01',/^Lantern_01$/,2000,512],crate:['wooden_crate_01',/./,3200,1024],propane:['propane_tank',/./,2600,1024],toolbox:['metal_toolbox',/./,5000,1024],
 bucket:['wooden_bucket_01',/./,2600,512],hose:['garden_hose_wall_mounted_01',/./,6000,512],bin:['metal_trash_can',/can$|can_lid|can_handle/,3200,1024],basket:['plastic_crate_02',/./,5840,512],
 branchA:['dry_branches_medium_01',/_a$/,1000,512,1],branchB:['dry_branches_medium_01',/_b$/,1000,512,1],branchC:['dry_branches_medium_01',/_c$/,1000,512,1],
 rockA:['namaqualand_boulder_03',/./,3000,1024],rockB:['namaqualand_boulder_05',/./,3000,1024],rockC:['moon_rock_03',/./,1500,512],
 fernA:['fern_02',/_b/,2384,512],fernB:['fern_02',/_a/,784,512],
 gazaniaA:['flower_gazania',/_h_/,2200,512],gazaniaB:['flower_gazania',/_f_/,1700,512],gazaniaC:['flower_gazania',/_c_/,752,512],
 periwinkle:['periwinkle_plant',/_05_/,1900,512],periwinkleB:['periwinkle_plant',/_06_/,1478,512],ursinia:['flower_ursinia',/_c_/,1700,512],sorrel:['shrub_sorrel_01',/_d$/,990,512],
 weed:['weed_plant_02',/_a_/,1500,512],dandelion:['dandelion_01',/_d_/,1300,512],
 // Beds and borders.
 sumac:['searsia_lucida',/_c_/,9000,1024,0,1],sumacB:['searsia_lucida',/_e_/,5000,1024,0,1],nettle:['nettle_plant',/tall_a/,2300,512,0,1],
 empodium:['flower_empodium',/_a_/,758,512],empodiumB:['flower_empodium',/_c_/,933,512],
 celandine:['celandine_01',/_a_/,622,512],celandineB:['celandine_01',/_b_/,599,512],
 // Tools and furniture along the house and the fence.
 broom:['wooden_broom',/^wooden_broom/,1900,512],bench:['painted_wooden_bench',/./,630,1024],ladder:['wooden_ladder',/./,2600,1024],handtruck:['hand_truck',/./,4200,1024],
 boots:['rubber_boots',/rubber_boots_[lr]$/,3400,512],wicker:['wicker_basket_01',/./,4200,512],planter:['planter_box_02',/./,2400,1024],planterTall:['planter_box_03',/./,2800,1024],
 hatchet:['hatchet',/./,1300,512,1],handsaw:['handsaw_wood',/./,1200,512,1],campstool:['folding_wooden_stool',/./,2000,1024],aircon:['exterior_aircon_unit',/unit$/,4200,1024],
 walllamp:['industrial_wall_lamp',/./,2000,512,1],
 // Toys left outside.
 lifeboat:['COAST_GUARD_BOAT',/./,2200,512],shark:['Weisshai_Great_White_Shark',/./,1800,512,1],spino:['Schleich_Spinosaurus_Action_Figure',/./,3600,512],
 felthat:['DPC_Handmade_Hat_Brown',/./,2200,512],dogbowl:['Grreat_Choice_Dog_Double_Dish_Plastic_Blue',/./,1600,512],mallet:['Cole_Hardware_Hammer_Black',/./,1300,512,1],
 torch:['HeavyDuty_Flashlight',/./,1700,512,1],clamp:['Pony_C_Clamp_1440',/./,1700,512,1]
},desert:{
 quiverA:['quiver_tree_01',/./,12000,1024],quiverB:['quiver_tree_02',/./,9000,1024],
 succulentA:['cheiridopsis_succulent',/_b_/,1500,512],succulentB:['cheiridopsis_succulent',/_d_/,2600,512],
 rooibosA:['wild_rooibos_bush',/_a/,3600,512],rooibosB:['wild_rooibos_bush',/_c/,1800,512],rooibosC:['wild_rooibos_bush',/_e/,900,512],
 gazaniaA:['flower_gazania',/_h_/,2200,512],gazaniaC:['flower_gazania',/_c_/,752,512],iceplant:['crystalline_iceplant',/_e_/,900,512],scrubA:['shrub_02',/_a/,2600,512],scrubB:['shrub_02',/_c/,2600,512],
 heliophila:['flower_heliophila',/small/,3000,512],othonna:['othonna_cerarioides',/_d/,3200,512],
 pillars:['namaqualand_boulder_02',/./,3600,1024],block:['namaqualand_boulder_04',/./,2600,1024],lump:['namaqualand_boulder_06',/./,2600,1024],
 stoneA:['namaqualand_boulders_01',/_a/,90,512],stoneB:['namaqualand_boulders_01',/_b/,90,512],stoneC:['namaqualand_rocks_01',/_c/,90,512],stoneD:['namaqualand_stones_01',/_c/,90,512],
 gritA:['namaqualand_boulders_01',/_a/,26,512],gritB:['namaqualand_boulders_01',/_b/,26,512],gritC:['namaqualand_rocks_01',/_c/,26,512],gritD:['namaqualand_stones_01',/_c/,26,512],
 branch:['dead_quiver_branch_01',/./,900,512,1],branchB:['dead_quiver_branch_02',/./,900,512,1],log:['dead_tree_trunk_02',/./,3600,1024],
 fire:['stone_fire_pit',/./,2400,512],jerrycan:['metal_jerrycan_green',/./,3200,512],lamp:['Lantern_01',/^Lantern_01$/,2000,512],stool:['folding_wooden_stool',/./,2600,512],chest:['metal_tool_chest',/./,4200,1024],
 barrel:['Barrel_02',/./,1800,1024],crate:['wooden_crate_01',/./,2400,512],oldcan:['can_rusted',/./,900,512,1],hat:['fishermans_hat',/./,2400,512],pump:['tire_pump',/./,3000,512],generator:['portable_generator',/./,5200,1024]
}}
// A Google scan as a glTF scene: one mesh and one picture, z up.
function wavefront(dir){
 const P=[],N=[],U=[],seen=new Map(),xyz=[],nrm=[],uv=[],ix=[]
 for(const line of fs.readFileSync(dir+'meshes/model.obj','utf8').split('\n')){
   const [kind,...rest]=line.trim().split(/\s+/)
   if(kind==='v')P.push(rest.map(Number));else if(kind==='vn')N.push(rest.map(Number));else if(kind==='vt')U.push(rest.map(Number))
   else if(kind==='f'){
     const corner=rest.map(key=>{
       if(!seen.has(key)){
         const [p,t,n]=key.split('/').map(k=>k-1),[x,y,z]=P[p],[a,b,c]=N[n]
         seen.set(key,seen.size);xyz.push(x,z,-y);nrm.push(a,c,-b);uv.push(U[t][0],1-U[t][1])
       }
       return seen.get(key)
     })
     for(let k=2;k<corner.length;k++)ix.push(corner[0],corner[k-1],corner[k])
   }
 }
 return {materials:[{name:'scan',pbrMetallicRoughness:{baseColorTexture:{index:0}}}],textures:[{source:0}],images:[{uri:'materials/textures/texture.png'}],group:{xyz,nrm,uv,ix}}
}
// Leaves out whole leaves, evenly, and grows those that stay to cover for them.
function thinned(xyz,ix,want){
 const root=new Map(),key=k=>[0,1,2].map(j=>Math.round(xyz[k*3+j]*2e4)).join(),find=k=>{while(root.get(k)!==k){root.set(k,root.get(root.get(k)));k=root.get(k)}return k}
 const at=Array.from({length:xyz.length/3},(_,k)=>key(k))
 for(const k of at)root.set(k,k)
 for(let i=0;i<ix.length;i+=3)for(const j of [1,2]){const a=find(at[ix[i]]),b=find(at[ix[i+j]]);if(a!==b)root.set(b,a)}
 const leaves=new Map()
 for(let i=0;i<ix.length;i+=3){const r=find(at[ix[i]]);if(!leaves.has(r))leaves.set(r,[]);leaves.get(r).push(ix[i],ix[i+1],ix[i+2])}
 const list=[...leaves.values()],big=list.filter(l=>l.length>900),small=list.filter(l=>l.length<=900),budget=want-big.reduce((n,l)=>n+Math.min(l.length,900),0)
 const total=small.reduce((n,l)=>n+l.length,0),part=Math.min(1,Math.max(.02,budget/total)),grow=Math.min(2.6,part**-.5),out=[],put=xyz.slice()
 let owed=0
 for(const l of small){
   owed+=part;if(owed<1)continue;owed--
   const c=[0,0,0],own=new Set(l);for(const k of own)for(let j=0;j<3;j++)c[j]+=xyz[k*3+j]/own.size
   for(const k of own)for(let j=0;j<3;j++)put[k*3+j]=c[j]+(xyz[k*3+j]-c[j])*grow
   out.push(...l)
 }
 return {xyz:put,ix:Uint32Array.from([...out,...big.flat()])}
}
const set=process.argv[3]??'yard',list=sets[set],tag=set==='yard'?'':set+'-',only=process.argv[4]?.split(','),head={},blobs=[],textures=new Map();let offset=0
const push=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4,at=offset;blobs.push(b,Buffer.alloc(pad));offset+=b.length+pad;return at}
await simplifier.ready
simplifier.useExperimentalFeatures=true
for(const [name,[model,keep,budget,size,centered,thin]] of Object.entries(list)){
 if(only&&!only.includes(name))continue
 const dir=root+'/'+model+'/',gltf=fs.existsSync(dir+'scene.gltf')?JSON.parse(fs.readFileSync(dir+'scene.gltf')):wavefront(dir),buffers=gltf.buffers?.map(b=>fs.readFileSync(dir+b.uri))
 const read=i=>{
   const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],[Kind,bytes]={5121:[Uint8Array,1],5123:[Uint16Array,2],5125:[Uint32Array,4],5126:[Float32Array,4]}[a.componentType]
   const out=new Kind(a.count*n),src=buffers[v.buffer],step=v.byteStride||n*bytes,at=(v.byteOffset||0)+(a.byteOffset||0)
   for(let k=0;k<a.count;k++)for(let j=0;j<n;j++){const o=at+k*step+j*bytes;out[k*n+j]=bytes===1?src[o]:bytes===2?src.readUInt16LE(o):Kind===Float32Array?src.readFloatLE(o):src.readUInt32LE(o)}
   return out
 }
 const groups=new Map()
 const walk=(i,parent)=>{
   const node=gltf.nodes[i],m=new T.Matrix4()
   if(node.matrix)m.fromArray(node.matrix);else m.compose(new T.Vector3(...node.translation??[0,0,0]),new T.Quaternion(...node.rotation??[0,0,0,1]),new T.Vector3(...node.scale??[1,1,1]))
   m.premultiply(parent)
   if(node.mesh!==undefined&&(keep.test(node.name??'')||keep.test(gltf.meshes[node.mesh].name??'')))for(const p of gltf.meshes[node.mesh].primitives){
     if(gltf.materials[p.material]?.alphaMode==='BLEND'&&!/plant|flower|fern|shrub|dandelion|lantern|celandine|searsia|bush|quiver|succulent|rooibos/i.test(model))continue
     if(!groups.has(p.material))groups.set(p.material,{xyz:[],nrm:[],uv:[],ix:[]})
     const g=groups.get(p.material),base=g.xyz.length/3,P=read(p.attributes.POSITION),N=read(p.attributes.NORMAL),U=read(p.attributes.TEXCOORD_0),v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(m)
     for(let k=0;k<P.length;k+=3){v.fromArray(P,k).applyMatrix4(m);g.xyz.push(v.x,v.y,v.z);v.fromArray(N,k).applyMatrix3(nm).normalize();g.nrm.push(v.x,v.y,v.z)}
     for(const u of U)g.uv.push(u)
     for(const k of read(p.indices))g.ix.push(k+base)
   }
   for(const c of node.children??[])walk(c,m)
 }
 if(gltf.group)groups.set(0,gltf.group);else gltf.scenes[gltf.scene??0].nodes.forEach(i=>walk(i,new T.Matrix4()))
 const box=new T.Box3(),total=[...groups.values()].reduce((n,g)=>n+g.ix.length/3,0),v=new T.Vector3()
 for(const g of groups.values())for(let k=0;k<g.xyz.length;k+=3)box.expandByPoint(v.fromArray(g.xyz,k))
 const c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());if(!centered)c.y=box.min.y
 const parts=[]
 for(const [material,g] of groups){
   const m=gltf.materials[material],pbr=m.pbrMetallicRoughness??{},uri=t=>t&&gltf.images[gltf.textures[t.index].source].uri
   let xyz=new Float32Array(g.xyz);const nrm=new Float32Array(g.nrm),uv=new Float32Array(g.uv);let ix=new Uint32Array(g.ix)
   const want=Math.floor(ix.length/3*Math.min(1,budget/total))*3
   if(thin&&want<ix.length)({xyz,ix}=thinned(xyz,ix,want))
   if(want*1.15<ix.length){
     const attr=new Float32Array(xyz.length/3*5);for(let k=0;k<xyz.length/3;k++){attr.set(nrm.subarray(k*3,k*3+3),k*5);attr.set(uv.subarray(k*2,k*2+2),k*5+3)}
     ix=simplifier.simplifyWithAttributes(ix,xyz,3,attr,5,[.35,.35,.35,.6,.6],null,want,.2,[])[0]
     if(ix.length>want*1.4)ix=simplifier.simplifySloppy(ix,xyz,3,null,want,budget<100?.4:.05)[0]
   }
   // Keep used vertices only.
   const map=new Map(),order=[];const compact=Uint32Array.from(ix,k=>{if(!map.has(k)){map.set(k,order.length);order.push(k)}return map.get(k)})
   const long=Math.max(s.x,s.y,s.z),P=new Int16Array(order.length*3),N=new Int8Array(order.length*3),U=new Uint16Array(order.length*2);let u0=1/0,v0=1/0,u1=-1/0,v1=-1/0
   for(const k of order){u0=Math.min(u0,uv[k*2]);u1=Math.max(u1,uv[k*2]);v0=Math.min(v0,uv[k*2+1]);v1=Math.max(v1,uv[k*2+1])}
   order.forEach((k,i)=>{
     for(let j=0;j<3;j++){P[i*3+j]=Math.round((xyz[k*3+j]-c.getComponent(j))/long*32000);N[i*3+j]=Math.round(nrm[k*3+j]*127)}
     U[i*2]=Math.round((uv[k*2]-u0)/((u1-u0)||1)*65535);U[i*2+1]=Math.round((uv[k*2+1]-v0)/((v1-v0)||1)*65535)
   })
   const base=uri(pbr.baseColorTexture),leafy=/plant|flower|fern|shrub|dandelion|celandine/.test(model)&&!/pot|planter/.test(m.name??''),shared=tag?gltf.materials.findIndex(o=>o.pbrMetallicRoughness?.baseColorTexture?.index===pbr.baseColorTexture?.index):thin?0:material,key=(tag+(gltf.group?name:gltf.materials.length>1?model+'-'+shared:model)).toLowerCase().replaceAll('_','-')
   if(base){const old=textures.get(key);textures.set(key,{base:dir+base,normal:uri(m.normalTexture)&&dir+uri(m.normalTexture),arm:uri(pbr.metallicRoughnessTexture)&&dir+uri(pbr.metallicRoughnessTexture),size:Math.max(size,old?.size??0),alpha:old?.alpha||m.alphaMode==='MASK'||m.alphaMode==='BLEND'||leafy})
     // Leaves and pebbles are too small to show relief.
     if(tag&&(m.alphaMode||budget<1000))delete textures.get(key).normal}
   parts.push({map:base?key:null,cut:m.alphaMode==='MASK'||m.alphaMode==='BLEND'||leafy?1:0,two:m.doubleSided?1:0,verts:order.length,count:compact.length,wide:order.length>65535?1:0,p:push(P),n:push(N),u:push(U),i:push(order.length>65535?compact:Uint16Array.from(compact)),uv:[u0,v0,u1-u0,v1-v0].map(x=>+x.toFixed(5))})
 }
 const long=Math.max(s.x,s.y,s.z);head[name]={size:s.toArray().map(x=>+(x/long).toFixed(4)),meters:+long.toFixed(3),parts}
 console.log(name,'tris',parts.reduce((n,p)=>n+p.count/3,0),'of',total,'size',s.toArray().map(x=>x.toFixed(2)).join(),parts.map(p=>p.map+(p.cut?' cut':'')).join())
}
const out=execFileSync('python3',['-I',new URL('pack-scans.py',import.meta.url).pathname,app],{input:JSON.stringify(Object.fromEntries(textures)),maxBuffer:1e8}).toString()
const looks=JSON.parse(out.slice(out.indexOf('{')))
for(const m of Object.values(head))for(const p of m.parts)if(p.map)Object.assign(p,looks[p.map])
const file=tag?'scans-'+set+'.bin':'scans.bin',text=Buffer.from(JSON.stringify(head)),pad=Buffer.alloc((4-(text.length+4)%4)%4,32),size=Buffer.alloc(4);size.writeUInt32LE(text.length+pad.length)
fs.writeFileSync(app+file,Buffer.concat([size,text,pad,...blobs]))
console.log(file,fs.statSync(app+file).size>>10,'KB; textures',fs.readdirSync(app).filter(f=>f.startsWith('scan-'+tag)).reduce((n,f)=>n+fs.statSync(app+f).size,0)>>10,'KB')
