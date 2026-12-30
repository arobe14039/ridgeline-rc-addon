// Cuts what stands round the Big Dipper, the Kitchen's mega ramp, into upright discs.
//   node tools/build-ramp-solids.mjs      writes app/megarampsolids.js, in a few seconds
// Run it again after every tools/sync-mega-ramp.mjs. It draws the ramp with rampmodels.js and takes every
// solid part that is neither ground (rampTop in megaramp.js) nor held by its walls and fences (guards):
// legs, braces, the tower, the bridge, signs, poles, the cake, the soup and the crowd. The lamps that hang
// from the ceiling come along, as planes get up there.
//   LIST=1 prints the discs of every part, CHECK=1 how far they stand out of the drawing.
import fs from 'node:fs'
import path from 'node:path'
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {fill,pack} from './build-solids.mjs'
const app=path.join(path.dirname(fileURLToPath(import.meta.url)),'../ridgeline/app'),of=file=>pathToFileURL(path.join(app,file)).href,three=of('node_modules/three/build/three.module.js')
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
const T=await import(three),{abs,min,max,hypot,ceil,floor,round,PI}=Math
// The signs' picture is painted on a canvas. Here any material will do.
globalThis.window={rampArt:new T.MeshStandardMaterial()}
const {build}=await import(of('rampmodels.js')),{FLOOR}=await import(of('rampcourse.js')),{TOP,UP,DECK,height,upPoint,upLength}=await import(of('ramplayout.js'))
const {pendants}=await import(of('kitchenroom.js')),{dinnerLamps}=await import(of('pizzascape.js')),{tableWidth}=await import(of('tabletop.js')),{north}=await import(of('offroad.js'))
const scene=new T.Scene(),names=fs.readFileSync(path.join(app,'rampmodels.js'),'utf8').match(/const M=\{(.*?)\}/)[1].match(/'(.*?)'/g).map(s=>s.slice(1,-1))
for(const name of names)scene.add(new T.Mesh(new T.BufferGeometry(),Object.assign(new T.MeshStandardMaterial(),{name})))
const {parts}=build(T,scene,{material:m=>m.name})

// ---- Every closed piece of a part by itself: triangles that share a corner.
// Timbers, bar() in rampmodels.js, are told by the order of their 48 corners: two that meet end to end stay two.
function pieces(list){
 const bars=[]
 list=list.map(g=>{
   const P=g.attributes.position.array,p=i=>[P[i*3],P[i*3+1],P[i*3+2]],same=(i,j)=>[0,1,2].every(k=>P[i*3+k]===P[j*3+k]),bar=new Set()
   for(let i=0;i+48<=P.length/3;i++)if([0,1,2,3,4,5,6,7].every(k=>same(i+4*k+1,i+(4*k+4)%32)&&same(i+4*k+2,i+(4*k+7)%32)&&same(i+4*k,i+32+k)&&same(i+4*k+3,i+40+k))){
     const points=Array.from({length:16},(_,k)=>p(i+32+k)),mid=e=>[0,1,2].map(k=>points.slice(e*8,e*8+8).reduce((s,q)=>s+q[k]/8,0));bars.push({points,faces:[],ends:[mid(0),mid(1)],first:i})
     for(let k=0;k<48;k++)bar.add(i+k)
     i+=47
   }
   const rest=[],own=bars.filter(o=>!o.done),find=new Map(own.map(o=>[o.first,o]));for(const o of own)o.done=true
   for(let i=0;i<g.index.count;i+=3){const f=[0,1,2].map(k=>g.index.array[i+k]);if(!bar.has(f[0]))rest.push(...f);else{let b=f[0];while(!find.has(b))b--;find.get(b).faces.push(f.map(p))}}
   return {attributes:g.attributes,index:{array:rest,count:rest.length}}
 })
 const at=new Map(),points=[],up=[],find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},faces=[]
 for(const g of list){
   const P=g.attributes.position.array,ids=Array.from({length:P.length/3},(_,i)=>{const p=[P[i*3],P[i*3+1],P[i*3+2]],k=p.map(v=>round(v*2000)).join();let n=at.get(k);if(n===undefined){n=points.length;at.set(k,n);points.push(p);up.push(n)}return n})
   for(let i=0;i<g.index.count;i+=3){const f=[0,1,2].map(k=>ids[g.index.array[i+k]]);faces.push(f);up[find(f[1])]=find(f[0]);up[find(f[2])]=find(f[0])}
 }
 const all=new Map(),get=i=>{const r=find(i);if(!all.has(r))all.set(r,{points:[],faces:[]});return all.get(r)}
 points.forEach((p,i)=>get(i).points.push(p));for(const f of faces)get(f[0]).faces.push(f.map(i=>points[i]))
 return [...all.values(),...bars].filter(o=>o.faces.length).map(o=>{const lo=[0,1,2].map(k=>min(...o.points.map(p=>p[k]))),hi=[0,1,2].map(k=>max(...o.points.map(p=>p[k])));return {...o,lo,hi}})
}
// Back to a mesh for build-solids.mjs.
const mesh=list=>{const positions=[];for(const o of list)for(const f of o.faces)for(const p of f)positions.push(...p);return {positions,index:positions.map((_,i)=>i).filter(i=>i<positions.length/3)}}
// A straight timber or rod: all its corners lie at one of two ends. Returns the middles of both, or null.
function timber({points:P,ends}){
 if(ends){const [a,b]=ends,l=hypot(...b.map((v,k)=>v-a[k])),d=b.map((v,k)=>(v-a[k])/l);return {a,b,l,d,off:P.map((p,i)=>p.map((v,k)=>v-(i<8?a:b)[k]))}}
 if(P.length>40||P.length%2)return null
 const m=[0,1,2].map(k=>P.reduce((s,p)=>s+p[k],0)/P.length)
 let best=null
 // Which way is long: the line from a corner to the one across that splits them cleanly.
 for(const q of P){
   const e=P[0].map((v,k)=>q[k]-v),l=hypot(...e);if(l<.05)continue
   const d=e.map(v=>v/l),t=P.map(p=>p.reduce((s,v,k)=>s+(v-m[k])*d[k],0)),a=min(...t),b=max(...t)
   if(t.filter(v=>v-a<.002).length!==P.length/2||t.filter(v=>b-v<.002).length!==P.length/2)continue
   if(!best||b-a>best.l)best={l:b-a,d}
 }
 if(!best)return null
 const {l,d}=best,off=P.map(p=>{const t=p.reduce((s,v,k)=>s+(v-m[k])*d[k],0);return p.map((v,k)=>v-m[k]-t*d[k])})
 return {a:m.map((v,k)=>v-d[k]*l/2),b:m.map((v,k)=>v+d[k]*l/2),l,d,off}
}
// How far a disc may stand out, and how far apart they are on a slanted or lying timber: its ends are at
// others, so a vehicle never fits through.
const OUT=.12,APART=3.4
function cut(piece){
 const t=timber(piece);if(!t)return null
 const {a,b,l,d,off}=t,run=hypot(b[0]-a[0],b[2]-a[2]),rise=abs(b[1]-a[1]),list=[]
 const wide=(x,z)=>max(...off.map(p=>p[0]*x+p[2]*z)),at=f=>a.map((v,k)=>v+(b[k]-v)*f)
 // Upright, or nearly.
 if(run<rise*.12){
   const r=min(...Array.from({length:8},(_,i)=>wide(Math.cos(i*PI/8),Math.sin(i*PI/8))))+OUT*.6,n=max(1,ceil(run/.34))
   // A flat board on end: a row of thin ones.
   const [flat,far]=[0,1,2,3,4,5,6,7].map(i=>{const x=Math.cos(i*PI/8),z=Math.sin(i*PI/8);return [wide(x,z),x,z]}).reduce(([p,q],w)=>[w[0]<p[0]?w:p,w[0]>q[0]?w:q],[[9],[0]])
   const row=far[0]>flat[0]*2.2?ceil((far[0]-r)/.45):0
   for(let i=0;i<n;i++){const [x,,z]=at((i+.5)/n),y=[at(i/n)[1],at((i+1)/n)[1]].sort((p,q)=>p-q);for(let k=-row;k<=row;k++){const u=row?k/row*(far[0]-r):0;list.push([x+far[1]*u,z+far[2]*u,r,...y])}}
   return list
 }
 const nx=-d[2]/hypot(d[0],d[2]),nz=d[0]/hypot(d[0],d[2]),half=wide(nx,nz),steep=rise/l,flat=run/l
 // Across the way it runs, and how far it reaches above its middle at one place.
 const tall=max(...off.map(p=>abs(p[1])))/flat/flat,r=half>.5?half:half+OUT,thin=half<=.5&&tall<=1
 // As high as the timber is there, less the corners that a slanted one leaves.
 const h=steep>.05?max(.1,tall-max(0,r*steep/flat-.12/flat)):tall,n=max(1,round(thin?l/APART:(l-2*r*flat)/(half>.5?r*1.3:.8)+1))
 for(let i=0;i<n;i++){const m=max(r*flat*.8,h*steep)/l,f=thin?(i+.5)/n:n>1?m+(1-2*m)*i/(n-1):.5,[x,y,z]=at(f);list.push([x,z,r,y-h,y+h])}
 return list
}
const box=o=>[0,1,2].map(k=>o.hi[k]-o.lo[k])
// Pieces whose boxes touch belong together.
function groups(list,gap=0){
 const out=[];let rest=[...list]
 while(rest.length){const g=[rest.pop()];for(let i=0;i<g.length;i++){const o=g[i];rest=rest.filter(q=>{if([0,1,2].some(k=>q.lo[k]>o.hi[k]+gap||q.hi[k]<o.lo[k]-gap))return true;g.push(q);return false})}out.push(g)}
 return out
}

// ---- Part by part
const byName=new Map(),count={}
for(const p of parts)if(p.class==='solid'){const l=byName.get(p.name)??[];l.push(p.mesh.geometry);byName.set(p.name,l)}
const soup=parts.find(p=>p.name==='soup_top').mesh.geometry
// The paper flags of the crowd give way.
let discs=[];const drawn=[]
for(const [name,list] of byName){
 const frame=/_frame$/.test(name),side=/_side$/.test(name)
 // The lane, the way up, the joins and the deck are ground, their walls and fences guards.
 if(!frame&&!side&&!['deck','signs','lights_poles','cake','soup','crowd'].includes(name))continue
 const own=pieces(name==='soup'?[...list,soup]:list).filter(o=>(name!=='crowd'||min(...box(o))>.1)&&max(...box(o))>.5&&o.hi[1]>FLOOR+1&&(name!=='deck'||(o.lo[1]+o.hi[1])/2<TOP-1.3)),made=[]
 if(side)for(const o of own)made.push(...pack(mesh([o]),{cell:.1,out:.1,gap:.3}))
 else if(name==='soup'||name==='cake'){
   // Legs and rungs of the stool, candles, and the rest in one.
   const legs=[],rest=[];for(const o of own){const c=cut(o);if(c&&(o.hi[1]<o.lo[1]+30&&max(...box(o))>4||name==='cake'))made.push(...c);else rest.push(o)}
   // Cherries and cream by themselves, or their tops would be those of the whole tier.
   const small=o=>name==='cake'&&max(...box(o))<1.5&&max(...box(o))>.65
   for(const o of rest.filter(small))made.push(...fill(mesh([o]),{cell:.07,most:1,left:.2,differ:.4}))
   for(const g of groups(rest.filter(o=>!small(o))))made.push(...name==='soup'?pack(mesh(g),{cell:.14,out:.08,gap:.34}):fill(mesh(g),{cell:.12,most:9,left:.05,differ:.08}))
 }else{
   const rest=[];for(const o of own){const c=cut(o);if(c)made.push(...c);else if(max(...box(o))>.8)rest.push(o)}
   // People, knobs on poles.
   for(const g of groups(rest,-.02))made.push(...fill(mesh(g),{cell:.09,most:2,differ:.35,left:.2}))
 }
 count[name]=made.length;for(const d of made)discs.push([...d,name]);drawn.push(...own)
}
// The lamps over the counter and the table, as kitchenroom.js draws them.
for(const [x,z] of [...pendants({x0:-tableWidth/2,x1:tableWidth/2,z0:north,z1:99}),...dinnerLamps])for(const [r,y0,y1] of [[11.4,45.6,47.2],[8.8,47.2,49.2],[5.4,49.2,51.4],[2.4,51.4,55],[.45,55,74]])discs.push([x,z,r,y0,y1,'lamps'])
count.lamps=discs.filter(d=>d[5]==='lamps').length

// What a vehicle drives on at a place: the lane and the joins, the way up, the deck.
const climb=Array.from({length:ceil(upLength*4)+1},(_,i)=>upPoint(min(upLength,i/4),0))
function floors(x,z){
 const list=[],h=height(x,z);if(h>FLOOR&&h!==0)list.push(h)
 if(z>UP.from-3&&x<DECK.x1){let d=UP.half**2,y;for(const p of climb){const e=(p.x-x)**2+(p.z-z)**2;if(e<d){d=e;y=p.y}}if(y!==undefined)list.push(y)}
 if(x>UP.top-.1&&x<=DECK.x1&&abs(z-UP.z)<=UP.half||x>=DECK.x0&&x<=DECK.x1&&z>=DECK.z0&&z<=DECK.z1)list.push(TOP)
 return list
}
// Below a floor a disc ends lower than anything a vehicle has at that end of it: it leans with the floor, a disc
// does not. Above a floor there are 2 units of room. What stands beside it stays.
const ROOM=2.05,SIDE=1.9
function rampSpace([x,z,r,y0,y1]){
 const under=[],around=[]
 for(const e of [0,.5,.97])for(let i=0;i<(e?12:1);i++)under.push(...floors(x+Math.cos(i*PI/6)*r*e,z+Math.sin(i*PI/6)*r*e))
 for(const e of [.1,.7,1.3,SIDE])for(let i=0;i<16;i++)around.push(...floors(x+Math.cos(i*PI/8)*(r+e),z+Math.sin(i*PI/8)*(r+e)))
 for(const t of under)if((y0+y1)/2>t+.6)y0=max(y0,t+ROOM)
 const over=under.filter(t=>t+.6>=(y0+y1)/2);for(const t of over)y1=min(y1,t-.45)
 const beside=over.length?over:around.filter(t=>t>y1-.5&&t<y1+3)
 if(beside.length){const T=min(...beside);for(const t of around)if(abs(t-T)<6)y1=min(y1,t-.35)}
 return [y0,y1]
}
// ---- Nothing may reach into the room of whoever drives on the ramp.
const before=discs.length;discs=discs.flatMap(d=>{const y=rampSpace(d);return y&&y[1]>y[0]+.1?[[d[0],d[1],d[2],...y,d[5]]]:[]})
// What lies inside another one is not needed.
const bins=new Map(),key=(x,z)=>floor(x/8)*1e4+floor(z/8);for(const d of discs)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=key(d[0]+i*8,d[1]+j*8);bins.has(k)?bins.get(k).push(d):bins.set(k,[d])}
discs=discs.filter(d=>!bins.get(key(d[0],d[1])).some(o=>o!==d&&hypot(o[0]-d[0],o[1]-d[1])+d[2]<=o[2]+.06&&o[3]<=d[3]+.06&&o[4]>=d[4]-.06&&(o[2]>d[2]||o[4]-o[3]>d[4]-d[3])))
// Two timbers that cross need one there.
{const kept=new Map();discs=discs.sort((a,b)=>b[4]-b[3]-a[4]+a[3]).filter(d=>{const l=kept.get(key(d[0],d[1]))??[];if(d[2]<.4&&l.some(o=>hypot(o[0]-d[0],o[1]-d[1])<.6&&abs(o[3]+o[4]-d[3]-d[4])<.8))return false;l.push(d);kept.set(key(d[0],d[1]),l);return true})}
if(process.env.LIST)console.log(count)
console.log(before,'discs made,',discs.length,'kept')
if(process.env.CHECK){
 // From points on the outside of every disc to the nearest triangle that is drawn.
 const near=new Map(),C=2,k3=(x,y,z)=>(floor(x/C)+300)*4e6+(floor(y/C)+300)*2e3+floor(z/C)+300,tri=new T.Triangle(),v=new T.Vector3(),q=new T.Vector3()
 for(const o of drawn)for(const f of o.faces){const lo=[0,1,2].map(k=>min(...f.map(p=>p[k]))),hi=[0,1,2].map(k=>max(...f.map(p=>p[k])));for(let x=lo[0]-1;x<hi[0]+1+C;x+=C)for(let y=lo[1]-1;y<hi[1]+1+C;y+=C)for(let z=lo[2]-1;z<hi[2]+1+C;z+=C){const k=k3(x,y,z);near.has(k)?near.get(k).push(f):near.set(k,[f])}}
 // Inside something drawn: more faces look up than down on the way to the ceiling.
 const columns=new Map();for(const o of drawn)for(const f of o.faces){const [a,b,c]=f,s=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);if(s)for(let i=floor(min(a[0],b[0],c[0]));i<=max(a[0],b[0],c[0]);i++)for(let j=floor(min(a[2],b[2],c[2]));j<=max(a[2],b[2],c[2]);j++){const k=i*1e4+j;columns.has(k)?columns.get(k).push([f,s]):columns.set(k,[[f,s]])}}
 const inside=(x,y,z)=>{let n=0;for(const [[a,b,c],s] of columns.get(floor(x)*1e4+floor(z))??[]){const u=((z-a[2])*(c[0]-a[0])-(x-a[0])*(c[2]-a[2]))/s,v=((b[2]-a[2])*(x-a[0])-(b[0]-a[0])*(z-a[2]))/s;if(u>=0&&v>=0&&u+v<=1&&a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v>y)n+=Math.sign(s)}return n!==0}
 const worst={};for(const [x,z,r,y0,y1,name] of discs)if(name!=='lamps')for(let i=0;i<8;i++)for(const y of [y0+.02,(y0+y1)/2,y1-.02]){
   v.set(x+Math.cos(i*PI/4)*r,y,z+Math.sin(i*PI/4)*r);let d=1
   for(const f of near.get(k3(v.x,v.y,v.z))??[]){tri.a.set(...f[0]);tri.b.set(...f[1]);tri.c.set(...f[2]);tri.closestPointToPoint(v,q);d=min(d,q.distanceTo(v))}
   const w=worst[name]??={most:0,over:0,n:0};w.n++;if(d>.2&&inside(v.x,v.y,v.z))continue;if(d>.25)w.over++;if(d>w.most){w.most=d;w.at=[x,y,z,r].map(n=>+n.toFixed(1)).join()}
 }
 console.table(worst)
}
const text=discs.sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(([x,z,r,y0,y1])=>[x,z,r,y0,y1-y0].map(v=>round(v*20)).join()).join(',\n')
fs.writeFileSync(path.join(app,'megarampsolids.js'),`// Made by tools/build-ramp-solids.mjs from rampmodels.js: what stands round the Big Dipper beside its lane and
// its fences, as upright discs: x, z, radius, bottom and height in twentieths.
import {RAMP} from './megaramp.js'
import {createTops} from './covers.js'
import {discs as counters} from './wallcounters.js'
const discs=[${text}]
export const rampSolids=RAMP?Array.from({length:discs.length/5},(_,i)=>({x:discs[i*5]/20,z:discs[i*5+1]/20,r:discs[i*5+2]/20,y0:discs[i*5+3]/20,y1:(discs[i*5+3]+discs[i*5+4])/20})).concat(counters.map(([x,z,r,y0,y1])=>({x,z,r,y0,y1}))):[]
// What of it is wide enough to come down on: (x, z, ground, y), as in covers.js.
export const rampTops=createTops(rampSolids.filter(o=>o.r>.6))
`)
console.log('megarampsolids.js',round(fs.statSync(path.join(app,'megarampsolids.js')).size/1024),'KB')
