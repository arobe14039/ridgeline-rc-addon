// Packs the Kitchen's groceries, crockery and toys into one mesh file and two
// shared pictures, in the format tools/build-kitchen-scans.mjs writes.
//   npm i meshoptimizer sharp @gltf-transform/core playwright
//   node tools/build-larder.mjs <cache folder> [larder | hob | toys]
// Run it from a folder with those packages. It downloads what the cache lacks.
// Sources:
//   Google Scanned Objects (CC BY 4.0), YCB (CC BY 4.0), Poly Haven (CC0)
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
const from=createRequire(process.cwd()+'/x.js'),load=name=>import(pathToFileURL(from.resolve(name)))
const {MeshoptSimplifier}=await load('meshoptimizer'),sharp=from('sharp'),{NodeIO}=await load('@gltf-transform/core')
const cache=process.argv[2]||'scans',app=new URL('../ridgeline/app/',import.meta.url)
sharp.cache(false)
// One unit is 3.5 cm. Shapes keep their real size here; the game scales them.
const UNIT=.035,G='google',Y='ycb',P='polyhaven'
// id: [source, name, picture size in pixels, triangles, roughness, metal, options]
// cut: keep only what lies in this box [x0, x1, y0, y1], as scanned, in units.
// whole: keep separate pieces whole, by where their middle is.
const lists={larder:{
 honey:[G,'Vans_Cereal_Honey_Nut_Crunch_11_oz_box',900,140,.62,0],
 crackers:[G,'VANS_FIRE_ROASTED_VEGGIE_CRACKERS_GLUTEN_FREE',900,140,.62,0],
 cakemix:[G,'Nestle_Carnation_Cinnamon_Coffeecake_Kit_1913OZ',900,140,.6,0],
 fruitsnacks:[G,'Black_Forest_Fruit_Snacks_28_Pack_Grape',900,160,.55,0],
 tea:[G,'The_Coffee_Bean_Tea_Leaf_KCup_Packs_Jasmine_Green_Tea_16_count',620,200,.6,0],
 cocoa:[G,'Swiss_Miss_Hot_Cocoa_KCups_Milk_Chocolate_12_count',620,200,.55,0],
 cupcakes:[G,'Little_Debbie_Chocolate_Cupcakes_8_ct',620,200,.5,0],
 donutsticks:[G,'Little_Debbie_Donut_Sticks_6_cake_donuts_10_oz_total',520,180,.5,0],
 raisins:[G,'Nestle_Raisinets_Milk_Chocolate_35_oz_992_g',420,160,.5,0],
 cocoamix:[G,'Nestle_Nesquik_Chocolate_Powder_Flavored_Milk_Additive_109_Oz_Canister',560,900,.38,0],
 instant:[G,'Nescafe_Tasters_Choice_Instant_Coffee_Decaf_House_Blend_Light_7_oz',520,900,.3,0],
 sprinkles:[G,'Wilton_Pearlized_Sugar_Sprinkles_525_oz_Gold',420,700,.35,0],
 sauce:[G,'Weston_No_33_Signature_Sausage_Tonic_12_fl_oz',480,900,.2,0],
 plate:[G,'Threshold_Bistro_Ceramic_Dinner_Plate_Ruby_Ring',560,1100,.16,0],
 blueplate:[G,'Room_Essentials_Salad_Plate_Turquoise',420,900,.16,0],
 mug:[G,'ACE_Coffee_Mug_Kristen_16_oz_cup',640,2200,.2,0],
 cup:[G,'Cole_Hardware_Mug_Classic_Blue',360,1300,.2,0],
 redbowl:[G,'Bradshaw_International_11642_7_Qt_MP_Plastic_Bowl',460,2000,.3,0],
 earthbowl:[G,'Cole_Hardware_Deep_Bowl_Good_Earth_1075',420,1800,.45,0],
 tealbowl:[G,'Room_Essentials_Bowl_Turquiose',420,1600,.2,0],
 patternbowl:[G,'Now_Designs_Bowl_Akita_Black',560,2200,.2,0],
 sunbowl:[G,'Cole_Hardware_Bowl_Scirocco_YellowBlue',460,1800,.2,0],
 ramekin:[G,'45oz_RAMEKIN_ASST_DEEP_COLORS',420,1500,.18,0],
 butterdish:[G,'Cole_Hardware_Butter_Dish_Square_Red',460,1700,.16,0],
 dipper:[G,'Cole_Hardware_Mini_Honey_Dipper',300,700,.7,0],
 bundt:[G,'Nordic_Ware_Original_Bundt_Pan',460,2400,.42,.35],
 spatula:[G,'OXO_Cookie_Spatula',360,700,.45,0],
 squeezer:[G,'Focus_8643_Lime_Squeezer_10x35x188_Enamelled_Aluminum_Light',400,1300,.25,0],
 redcloth:[G,'Cole_Hardware_Dishtowel_Red',460,900,.95,0],
 bluecloth:[G,'Cole_Hardware_Dishtowel_BlueWhite',460,900,.95,0],
 greencloth:[G,'Tag_Dishtowel_Green',460,900,.95,0],
 cola:[G,'Diet_Pepsi_Soda_Cola12_Pack_12_oz_Cans',680,200,.4,0],
 soda:[G,'Fresca_Peach_Citrus_Sparkling_Flavored_Soda_12_PK',680,220,.4,0],
 redplane:[G,'Air_Hogs_Wind_Flyers_Set_Airplane_Red',560,1500,.5,0],
 woodplane:[G,'TURBOPROP_AIRPLANE_WITH_PILOT',560,2600,.5,0],
 bee:[G,'Fisher_price_Classic_Toys_Buzzy_Bee',560,2200,.4,0],
 engine:[G,'Thomas_Friends_Woodan_Railway_Henry',640,2600,.4,0,{cut:[-.8,9,-9,9]}],
 tender:[G,'Thomas_Friends_Woodan_Railway_Henry',640,900,.4,0,{cut:[-9,-.8,-9,9]}],
 wagonred:[G,'CAR_CARRIER_TRAIN',520,1500,.45,0,{cut:[-9,9,-1.2,.95]}],
 wagonblue:[G,'CAR_CARRIER_TRAIN',520,1500,.45,0,{cut:[-9,9,.95,9]}],
 bus:[G,'SCHOOL_BUS',480,1300,.45,0],
 taxi:[G,'CITY_TAXI_POLICE_CAR',460,1100,.35,0,{cut:[-9,9,-9,0],whole:true}],
 police:[G,'CITY_TAXI_POLICE_CAR',460,1100,.35,0,{cut:[-9,9,0,9],whole:true}],
 cargreen:[G,'CARSII',480,900,.35,0,{cut:[-9,.2,.25,9],whole:true}],
 carred:[G,'CARSII',480,900,.35,0,{cut:[.25,9,.25,9],whole:true}],
 caryellow:[G,'CARSII',480,900,.35,0,{cut:[-9,9,-9,0],whole:true}],
 bunny:[G,'BUNNY_RACER',420,1500,.55,0],
 chicken:[G,'CHICKEN_RACER',420,1500,.5,0],
 mouseteal:[G,'MOVING_MOUSE_PW_6PCSSET',460,900,.5,0,{cut:[.3,2,0,2],whole:true}],
 mousepink:[G,'MOVING_MOUSE_PW_6PCSSET',460,900,.5,0,{cut:[-.5,2.8,-2.1,-.9],whole:true}],
 mouseyellow:[G,'MOVING_MOUSE_PW_6PCSSET',460,900,.5,0,{cut:[-2.4,-.3,-.9,1],whole:true}],
 dog:[G,'Toysmith_Windem_Up_Flippin_Animals_Dog',380,1500,.5,0],
 clock:[G,'Crosley_Alarm_Clock_Vintage_Metal',520,2000,.42,.25],
 crayons:[G,'Crayola_Crayons_24_count',420,220,.5,0],
 sponge:[G,'Big_O_Sponges_Assorted_Cellulose_12_pack',320,700,.95,0],
 pencilcase:[G,'Olive_Kids_Robots_Pencil_Case',480,900,.75,0],
 gaffer:[G,'Shurtape_Gaffers_Tape_Silver_2_x_60_yd',440,900,.6,0],
 greentape:[G,'3M_Vinyl_Tape_Green_1_x_36_yd',360,800,.4,0],
 trex:[G,'Dino_3',560,2600,.6,0],
 triceratops:[G,'Dino_5',520,2400,.6,0],
 horse:[G,'Breyer_Horse_Of_The_Year_2015',480,2200,.5,0],
 soup:[Y,'005_tomato_soup_can',640,900,.34,.1],
 mustard:[Y,'006_mustard_bottle',520,1200,.35,0],
 sugar:[Y,'004_sugar_box',620,260,.6,0],
 meat:[Y,'010_potted_meat_can',420,500,.35,.1],
 tuna:[Y,'007_tuna_fish_can',360,600,.35,.2],
 cube:[Y,'077_rubiks_cube',360,300,.35,0],
 gelatin:[Y,'009_gelatin_box',360,200,.55,0],
 carrotcake:[P,'carrot_cake',560,2600,.75,0],
 berrycake:[P,'strawberry_chocolate_cake',560,2800,.6,0],
 kiwi:[P,'food_kiwi_01',260,500,.85,0],
 pomegranate:[P,'food_pomegranate_01',320,800,.5,0],
 avocado:[P,'food_avocado_01',300,700,.6,0],
 blocks:[G,'Wooden_ABC_123_Blocks_50_pack',760,0,.6,0]
},
// Only the Kitchen Grand Prix loads these.
hob:{
 toaster:[G,'Black_Decker_Stainless_Steel_Toaster_4_Slice',1024,3600,.28,.45],
 frypan:[G,'Calphalon_Kitchen_Essentials_12_Cast_Iron_Fry_Pan_Black',700,2600,.5,.2],
 brasspan:[P,'brass_pan_01',640,2400,.34,.85],
 brasspot:[P,'brass_pot_01',760,2800,.34,.85],
 kitchentools:[G,'BIA_Cordon_Bleu_White_Porcelain_Utensil_Holder_900028',420,1200,.2,0]
},
// The Playroom's toys. tools/paint-playroom.py paints them afterwards.
toys:{
 taxi:[G,'CITY_TAXI_POLICE_CAR',460,1100,.35,0,{cut:[-9,9,-9,0],whole:true}],
 police:[G,'CITY_TAXI_POLICE_CAR',460,1100,.35,0,{cut:[-9,9,0,9],whole:true}],
 cargreen:[G,'CARSII',480,900,.35,0,{cut:[-9,.2,.25,9],whole:true}],
 carred:[G,'CARSII',480,900,.35,0,{cut:[.25,9,.25,9],whole:true}],
 caryellow:[G,'CARSII',480,900,.35,0,{cut:[-9,9,-9,0],whole:true}],
 bus:[G,'SCHOOL_BUS',480,1300,.45,0],
 roller:[G,'MINI_ROLLER',480,1500,.45,0],
 fireengine:[G,'MINI_FIRE_ENGINE',520,1900,.45,0],
 excavator:[G,'MINI_EXCAVATOR',520,1900,.45,0],
 roadworks:[G,'ROAD_CONSTRUCTION_SET',620,2600,.45,0],
 rings:[G,'STACKING_RING',420,1500,.4,0],
 bear:[G,'STACKING_BEAR',460,1500,.45,0],
 trainset:[G,'SORTING_TRAIN',560,2200,.45,0],
 xylophone:[G,'OVAL_XYLOPHONE',520,1600,.4,0],
 castle:[G,'CASTLE_BLOCKS',860,3600,.5,0],
 robot:[G,'BUILD_A_ROBOT',560,2200,.5,0],
 mushrooms:[G,'POUNDING_MUSHROOMS',480,1500,.5,0],
 hammerbox:[G,'PUNCH_DROP',480,1300,.5,0],
 sticks:[G,'TOWER_TUMBLING',460,1600,.45,0],
 bowling:[G,'MONKEY_BOWLING',560,2600,.5,0],
 speedboat:[G,'SPEED_BOAT',460,1400,.45,0],
 woodplane:[G,'TURBOPROP_AIRPLANE_WITH_PILOT',560,2600,.5,0],
 redplane:[G,'Air_Hogs_Wind_Flyers_Set_Airplane_Red',480,1400,.5,0],
 trex:[G,'Dino_3',520,2200,.6,0],
 triceratops:[G,'Dino_4',520,2200,.6,0],
 teaset:[G,'TEA_SET',560,2400,.5,0],
 basket:[G,'Threshold_Basket_Natural_Finish_Fabric_Liner_Small',560,1500,.85,0],
 blocks:[G,'Wooden_ABC_123_Blocks_50_pack',760,0,.6,0]
}}
const set=process.argv[3]||'larder',list=lists[set]
const agent={headers:{'User-Agent':'asset-build/1.0'}}
const get=async url=>{const r=await fetch(url,agent);if(!r.ok)throw Error(r.status+' '+url);return Buffer.from(await r.arrayBuffer())}
async function keep(file,url){
 if(!fs.existsSync(file)){fs.mkdirSync(file.replace(/\/[^/]*$/,''),{recursive:true});fs.writeFileSync(file,await get(url))}
 return file
}
// ---- Reading: {pos, uv, idx, image}, metres, y up, v = 0 at the top of the picture.
function readObj(text){
 const v=[],t=[],pos=[],uv=[],idx=[],seen=new Map()
 for(const line of text.split('\n')){
   const [kind,...a]=line.trim().split(/\s+/)
   if(kind==='v')v.push([+a[0],+a[2],-a[1]])
   else if(kind==='vt')t.push([+a[0],1-a[1]])
   else if(kind==='f')for(let k=2;k<a.length;k++)for(const c of [a[0],a[k-1],a[k]]){
     const [p,q]=c.split('/'),key=p+'/'+q
     if(!seen.has(key)){seen.set(key,pos.length/3);pos.push(...v[p-1]);uv.push(...t[q-1])}
     idx.push(seen.get(key))
   }
 }
 return {pos,uv,idx}
}
const models=new Map()
async function read(source,name){
 if(models.has(name))return models.get(name)
 const dir=cache+'/'+name,out={}
 if(source===G){
   if(!fs.existsSync(dir+'/model.obj')){
     await keep(dir+'/model.zip',`https://fuel.gazebosim.org/1.0/GoogleResearch/models/${name}.zip`)
     execFileSync('unzip',['-qjo',dir+'/model.zip','meshes/model.obj','materials/textures/texture.png','-d',dir])
   }
   Object.assign(out,readObj(fs.readFileSync(dir+'/model.obj','utf8')),{image:dir+'/texture.png'})
 }else if(source===Y){
   if(!fs.existsSync(dir+'/google_16k/textured.obj')){
     await keep(dir+'/model.tgz',`https://ycb-benchmarks.s3.amazonaws.com/data/google/${name}_google_16k.tgz`)
     execFileSync('tar',['xzf',dir+'/model.tgz','-C',dir,'--strip-components=1',name+'/google_16k/textured.obj',name+'/google_16k/texture_map.png'])
   }
   Object.assign(out,readObj(fs.readFileSync(dir+'/google_16k/textured.obj','utf8')),{image:dir+'/google_16k/texture_map.png'})
 }else{
   const file=dir+'/'+name+'.gltf'
   if(!fs.existsSync(file)){
     const spec=JSON.parse(await get('https://api.polyhaven.com/files/'+name)).gltf['1k'].gltf
     for(const [path,{url}] of Object.entries(spec.include))await keep(dir+'/'+path,url)
     fs.writeFileSync(file,await get(spec.url))
   }
   const root=(await new NodeIO().read(file)).getRoot();Object.assign(out,{pos:[],uv:[],idx:[]})
   for(const n of root.listNodes()){
     const m=n.getWorldMatrix()
     for(const p of n.getMesh()?.listPrimitives()??[]){
       const base=out.pos.length/3,A=p.getAttribute('POSITION'),U=p.getAttribute('TEXCOORD_0'),I=p.getIndices()
       for(let i=0;i<A.getCount();i++){
         const [x,y,z]=A.getElement(i,[]);out.pos.push(...[0,1,2].map(k=>m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12]));out.uv.push(...U.getElement(i,[]))
       }
       for(let i=0;i<I.getCount();i++)out.idx.push(base+I.getScalar(i))
       out.image??=Buffer.from(p.getMaterial().getBaseColorTexture().getImage())
     }
   }
 }
 out.pos=Float32Array.from(out.pos,v=>v/UNIT);out.uv=Float32Array.from(out.uv);out.idx=Uint32Array.from(out.idx)
 models.set(name,out)
 return out
}
// Drops unused points.
function compact({pos,uv,idx}){
 const seen=new Map(),P=[],U=[],I=[]
 for(const i of idx){
   if(!seen.has(i)){seen.set(i,P.length/3);P.push(pos[3*i],pos[3*i+1],pos[3*i+2]);U.push(uv[2*i],uv[2*i+1])}
   I.push(seen.get(i))
 }
 return {pos:Float32Array.from(P),uv:Float32Array.from(U),idx:Uint32Array.from(I)}
}
// Joins touching triangles. Returns the middle [x, y] of the piece a point is in.
function pieces({pos,idx}){
 const root=new Map(),find=k=>{while(root.get(k)!==k)k=root.get(k);return k},key=i=>[0,1,2].map(k=>pos[3*i+k].toFixed(4)).join()
 const names=Array.from({length:pos.length/3},(_,i)=>key(i)),box=new Map(),grown=new Map()
 for(const n of names)root.set(n,n)
 for(let t=0;t<idx.length;t+=3)for(const j of [1,2]){const a=find(names[idx[t]]),b=find(names[idx[t+j]]);if(a!==b)root.set(a,b)}
 names.forEach((n,i)=>{const b=grown.get(find(n))??[9,9,-9,-9],x=pos[3*i],y=-pos[3*i+2];grown.set(find(n),[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)])})
 for(const [k,b] of grown)box.set(k,[(b[0]+b[2])/2,(b[1]+b[3])/2])
 return i=>box.get(find(names[i]))
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const minus=(a,b)=>a.map((v,k)=>v-b[k]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
// Smooth where faces nearly agree, sharp along the edges of a box.
function normals({pos,uv,idx},crease=.5){
 const at=i=>[pos[3*i],pos[3*i+1],pos[3*i+2]],where=new Map(),faces=[]
 for(let t=0;t<idx.length;t+=3){
   const [a,b,c]=[at(idx[t]),at(idx[t+1]),at(idx[t+2])],n=cross(minus(b,a),minus(c,a));faces.push({n,u:unit(n)})
   for(const p of [a,b,c]){const k=p.map(v=>v.toFixed(4)).join();where.has(k)||where.set(k,[]);where.get(k).push(t/3)}
 }
 const P=[],U=[],N=[],I=[],seen=new Map()
 for(let k=0;k<idx.length;k++){
   const i=idx[k],p=at(i),me=faces[k/3|0],sum=[0,0,0]
   for(const f of where.get(p.map(v=>v.toFixed(4)).join()))if(dot(faces[f].u,me.u)>crease)faces[f].n.forEach((v,j)=>sum[j]+=v)
   const n=unit(sum),key=i+'|'+n.map(v=>v.toFixed(1)).join()
   if(!seen.has(key)){seen.set(key,P.length/3);P.push(...p);U.push(uv[2*i],uv[2*i+1]);N.push(...n)}
   I.push(seen.get(key))
 }
 return {pos:P,uv:U,nor:N,idx:I}
}
await MeshoptSimplifier.ready
// Letter blocks: cubes whose six sides are photographs of real blocks, cut
// from the front and back of a scanned stack, seven wide; the lower three rows are complete.
function letterBlock(m,k){
 const {pos,uv,idx}=m,side=.88,at=i=>[pos[3*i],pos[3*i+1],pos[3*i+2]]
 const look=(x,y,back)=>{
   for(let t=0;t<idx.length;t+=3){
     const [a,b,c]=[0,1,2].map(j=>at(idx[t+j])),n=unit(cross(minus(b,a),minus(c,a)))
     if(back?n[2]>-.5:n[2]<.5)continue
     const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]),s=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,r=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
     if(Math.min(s,r,1-s-r)<-.04)continue
     return [0,1].map(j=>s*uv[2*idx[t]+j]+r*uv[2*idx[t+1]+j]+(1-s-r)*uv[2*idx[t+2]+j])
   }
 }
 const out={pos:[],uv:[],idx:[]},h=side/2,e=.05
 const axes=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,1,0],[0,0,-1]],[[0,0,-1],[0,1,0],[1,0,0]],[[0,0,1],[0,1,0],[-1,0,0]],[[1,0,0],[0,0,-1],[0,1,0]],[[1,0,0],[0,0,1],[0,-1,0]]]
 axes.forEach(([r,u,n],f)=>{
   const back=(f+k)%2===1,base=out.pos.length/3
   // An outer ring bends back a little, for softened edges.
   const rim=[[-1,-1,1,.88],[1,-1,1,.88],[1,1,1,.88],[-1,1,1,.88],[-1,-1,0,.94],[1,-1,0,.94],[1,1,0,.94],[-1,1,0,.94]]
   let seen
   // Skip a side whose photograph is cut in two.
   for(let cell=(k*4+f*8+k)%21,tries=0;!seen;cell=(cell+1)%21){
     if(tries++>20)throw Error('No whole side left')
     const cx=-3.05+side*((cell%7)+.5),cy=side*((cell/7|0)+.5),all=rim.map(([a,b,,s])=>look(cx+(back?-1:1)*a*h*s,cy+b*h*s,back)),away=(i,j)=>Math.hypot(all[i][0]-all[j][0],all[i][1]-all[j][1])
     if(all.every(Boolean)&&[[0,1],[1,2],[2,3],[3,0]].every(([i,j])=>Math.abs(away(i,j)/(away(0,2)/Math.SQRT2)-1)<.12))seen=all
   }
   rim.forEach(([a,b,d],i)=>{
     const q=d?h-e:h
     out.pos.push(...[0,1,2].map(j=>r[j]*a*q+u[j]*b*q+n[j]*(d?h:h-e)+(j===1?h:0)));out.uv.push(...seen[i])
   })
   out.idx.push(...[0,1,2,0,2,3].map(i=>base+i))
   for(let i=0;i<4;i++){const j=(i+1)%4;out.idx.push(base+4+i,base+4+j,base+j,base+4+i,base+j,base+i)}
 })
 return {...out,pos:Float32Array.from(out.pos),uv:Float32Array.from(out.uv),idx:Uint32Array.from(out.idx)}
}
const parts=[],tiles=new Map()
for(const [id,[source,name,pixels,triangles,rough,metal,{cut,whole}={}]] of Object.entries(list)){
 let m=await read(source,name)
 const image=m.image
 const crop=(p)=>{let t=tiles.get(name);if(!t)tiles.set(name,t={name,image,pixels,rough,metal,box:[1,1,0,0]});for(let i=0;i<p.uv.length;i++){t.box[i%2]=Math.min(t.box[i%2],p.uv[i]);t.box[2+i%2]=Math.max(t.box[2+i%2],p.uv[i])}return t}
 if(id==='blocks'){
   for(let k=0;k<6;k++){const b=letterBlock(m,k);parts.push({id:'block'+k,tile:crop(b),mesh:normals(b,.9)})}
   continue
 }
 if(cut){
   const [x0,x1,y0,y1]=cut,I=[],middle=whole&&pieces(m)
   for(let t=0;t<m.idx.length;t+=3){
     const mid=k=>(m.pos[3*m.idx[t]+k]+m.pos[3*m.idx[t+1]+k]+m.pos[3*m.idx[t+2]+k])/3,x=mid(0),y=-mid(2)
     const [u,w]=middle?middle(m.idx[t]):[x,y]
     if(u>=x0&&u<=x1&&w>=y0&&w<=y1)I.push(m.idx[t],m.idx[t+1],m.idx[t+2])
   }
   m=compact({...m,idx:I})
 }
 const count=m.idx.length/3
 if(count>triangles){
   const [idx]=MeshoptSimplifier.simplifyWithAttributes(m.idx,m.pos,3,m.uv,2,[.4,.4],null,triangles*3,.05)
   m=compact({...m,idx})
 }
 parts.push({id,tile:crop(m),mesh:normals(m,triangles<500?.5:.1),count})
}
// ---- One picture. Tallest first, on shelves; shorter ones fill what is left.
const WIDE=set==='larder'?4096:set==='toys'?3072:2048,PAD=6,todo=[]
for(const t of tiles.values()){
 const meta=await sharp(t.image,{limitInputPixels:false}).metadata(),[x0,y0,x1,y1]=t.box.map((v,k)=>Math.min(1,Math.max(0,v+(k<2?-.002:.002))))
 t.from={left:Math.floor(x0*meta.width),top:Math.floor(y0*meta.height)}
 t.from.width=Math.min(meta.width,Math.ceil(x1*meta.width))-t.from.left;t.from.height=Math.min(meta.height,Math.ceil(y1*meta.height))-t.from.top
 t.size=[meta.width,meta.height]
 todo.push(t)
}
// Phones stop at 4096 pixels, so everything shrinks a little until it fits.
let HIGH=Infinity
for(let share=1;HIGH>4096;share*=.985){
 const skyline=new Int32Array(WIDE);HIGH=0
 for(const t of todo){const s=share*Math.min(1,t.pixels/Math.max(t.from.width,t.from.height));t.w=Math.round(t.from.width*s);t.h=Math.round(t.from.height*s)}
 todo.sort((a,b)=>b.h-a.h)
 for(const t of todo){
   const w=t.w+PAD*2,h=t.h+PAD*2
   let best=Infinity,bx=0
   for(let x=0;x+w<=WIDE;x+=4){let y=0;for(let i=x;i<x+w;i+=4)y=Math.max(y,skyline[i]);if(y<best){best=y;bx=x}}
   t.x=bx+PAD;t.y=best+PAD;skyline.fill(best+h,bx,bx+w);HIGH=Math.max(HIGH,best+h)
 }
}
HIGH=Math.ceil(HIGH/128)*128
console.log('picture',WIDE,'x',HIGH)
const color=Buffer.alloc(WIDE*HIGH*3,119),SMALL=8,gloss=Buffer.alloc(WIDE/SMALL*HIGH/SMALL*3)
for(let i=0;i<gloss.length;i+=3){gloss[i]=255;gloss[i+1]=140}
await Promise.all(todo.map(async t=>{
 const {data}=await sharp(t.image,{limitInputPixels:false}).removeAlpha().extract(t.from).resize(t.w,t.h,{kernel:'lanczos3'}).raw().toBuffer({resolveWithObject:true})
 const W=t.w+PAD*2,H=t.h+PAD*2,px=new Uint8Array(W*H*3),known=new Uint8Array(W*H)
 for(let y=0;y<t.h;y++)for(let x=0;x<t.w;x++){
   const a=(y*t.w+x)*3,b=((y+PAD)*W+x+PAD)
   if(data[a]+data[a+1]+data[a+2]>9){known[b]=1;for(let k=0;k<3;k++)px[b*3+k]=data[a+k]}
 }
 // The scans leave black between the pieces. Pull their edges in, where
 // black has bled into them, and spread the colours outwards instead.
 const bare=new Uint8Array(known)
 for(let n=0;n<2;n++){
   const was=new Uint8Array(bare)
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(was[i]&&!(was[i-1]&&was[i+1]&&was[i-W]&&was[i+W]))bare[i]=0}
 }
 let front=[]
 for(let i=0;i<W*H;i++)if(!bare[i])front.push(i)
 for(let ring=0;ring<16&&front.length;ring++){
   const next=[],done=[]
   for(const i of front){
     const x=i%W,y=i/W|0;let n=0,r=0,g=0,b=0
     for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=x+u,Y=y+v,j=Y*W+X;if(X>=0&&X<W&&Y>=0&&Y<H&&bare[j]){n++;r+=px[j*3];g+=px[j*3+1];b+=px[j*3+2]}}
     if(n){px[i*3]=r/n;px[i*3+1]=g/n;px[i*3+2]=b/n;done.push(i)}else next.push(i)
   }
   for(const i of done)bare[i]=1
   front=next
 }
 let n=0,sum=[0,0,0];for(let i=0;i<W*H;i++)if(bare[i]){n++;for(let k=0;k<3;k++)sum[k]+=px[i*3+k]}
 for(const i of front)for(let k=0;k<3;k++)px[i*3+k]=sum[k]/n
 for(let y=0;y<H;y++)color.set(px.subarray(y*W*3,(y+1)*W*3),((t.y-PAD+y)*WIDE+t.x-PAD)*3)
 for(let y=(t.y-PAD)/SMALL|0;y<(t.y+t.h+PAD)/SMALL;y++)for(let x=(t.x-PAD)/SMALL|0;x<(t.x+t.w+PAD)/SMALL;x++){const i=(y*WIDE/SMALL+x)*3;gloss[i+1]=t.rough*255;gloss[i+2]=t.metal*255}
}))
// ---- Mesh file ---------------------------------------------------------------------------
const meshes={},blobs=[];let offset=0
const put=array=>{const at=offset,b=Buffer.from(array.buffer,array.byteOffset,array.byteLength);blobs.push(b);offset+=b.length;if(offset%4){const pad=Buffer.alloc(4-offset%4);blobs.push(pad);offset+=pad.length}return at}
let total=0
for(const {id,tile:t,mesh:{pos,uv,nor,idx},count} of parts){
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 pos.forEach((v,i)=>{lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v)})
 const mid=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2],p=pos.map((v,i)=>v-mid[i%3])
 const u=uv.map((v,i)=>i%2?(t.y+(v*t.size[1]-t.from.top)*t.h/t.from.height)/HIGH:(t.x+(v*t.size[0]-t.from.left)*t.w/t.from.width)/WIDE)
 const size=[0,1,2].map(k=>p.reduce((m,q,i)=>i%3===k?Math.max(m,Math.abs(q)):m,0))
 meshes[id]={size:size.map(n=>+n.toFixed(5)),vertices:p.length/3,indices:idx.length,
   p:put(Int16Array.from(p,(q,i)=>Math.round(q/size[i%3]*32767))),n:put(Int8Array.from(nor,q=>Math.round(q*127))),u:put(Uint16Array.from(u,q=>Math.round(q*65535))),i:put(Uint16Array.from(idx))}
 total+=idx.length/3
 console.log(id,size.map((n,k)=>(k===1?n:2*n).toFixed(2)).join(' x '),count??'','->',idx.length/3)
}
const head=Buffer.from(JSON.stringify(meshes)),size=Buffer.alloc(4),pad=Buffer.alloc((4-head.length%4)%4,32)
size.writeUInt32LE(head.length+pad.length)
fs.writeFileSync(new URL('scans-'+set+'.bin',app),Buffer.concat([size,head,pad,...blobs]))
await Promise.all([
 // Real labels: only for relabel.mjs, which writes the larder picture the game loads.
 set==='larder'?sharp(color,{raw:{width:WIDE,height:HIGH,channels:3}}).png({compressionLevel:3}).toFile(cache+'/larder-color.png')
  :sharp(color,{raw:{width:WIDE,height:HIGH,channels:3}}).webp({quality:80,effort:5}).toFile(new URL('scan-'+set+'-color.webp',app).pathname),
 sharp(gloss,{raw:{width:WIDE/SMALL,height:HIGH/SMALL,channels:3}}).webp({quality:85}).toFile(new URL('scan-'+set+'-gloss.webp',app).pathname)])
console.log(total,'triangles')
if(set==='larder')await import('./relabel.mjs')
