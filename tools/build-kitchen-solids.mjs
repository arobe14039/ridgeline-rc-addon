// Makes app/kitchensolids.js: everything that stands on the Kitchen counter, as
// upright discs that stay inside what is drawn. It opens the course in a browser,
// takes every triangle that stands still and rises above the driving surface, groups
// what belongs together and fills it with build-solids.mjs. Run it again whenever
// something in the Kitchen is added, moved or remodeled (server running):
//   GAME_URL=http://localhost:3000 CHROMIUM=/path node tools/build-kitchen-solids.mjs
// LIST=1 prints every group. Loose things, trials and whatever moves are left out:
// they have shapes of their own.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {fill} from './build-solids.mjs'
import {anchors} from '../ridgeline/app/shared.js'
const open=createRequire(import.meta.url)('./course-page.cjs'),out=new URL('../ridgeline/app/kitchensolids.js',import.meta.url),{floor,ceil,max,min,round,hypot}=Math
const STEP=.1,RISE=.25
const inPage=`
window.standing=async(RISE)=>{
 const stage=stages[1],{solid,scene}=stage,skip=new Set(stage.loose),off=o=>{if([o.material].flat()[0].userData.gives)return true;for(;o;o=o.parent)if(skip.has(o)||o.userData.loose||o.userData.trial)return true;return false}
 const {offTable}=await import('./tabletop.js')
 const e=[[0,0],[.17,0],[-.17,0],[0,.17],[0,-.17]],under=(x,y,z)=>e.reduce((h,[a,b])=>Math.max(h,solid(x+a,z+b,y,0)),-99)
 const out=[],flat=[],near=new Set(),mark=(x,z)=>Math.floor(x*2)*4096+Math.floor(z*2)
 triangles((name,soft,ax,ay,az,bx,by,bz,cx,cy,cz)=>{
   const x=(ax+bx+cx)/3,z=(az+bz+cz)/3
   if(soft||x>60||offTable(x,z,-1.5)||Math.min(ay,by,cy)>13)return
   const t=[ax,ay,az,bx,by,bz,cx,cy,cz];let up=0
   for(const [p,y,q] of [[ax,ay,az],[bx,by,bz],[cx,cy,cz]])up=Math.max(up,y-under(p,y,q))
   if(up<=RISE)return void(up>-.3&&Math.max(ax,bx,cx)-Math.min(ax,bx,cx)<12&&Math.max(az,bz,cz)-Math.min(az,bz,cz)<12&&Math.min(ay,by,cy)<solid(x,z,-Infinity,0)+.5&&flat.push([...t,0]))
   out.push(...t,up)
   for(let u=Math.min(ax,bx,cx);u<Math.max(ax,bx,cx)+.5;u+=.5)for(let v=Math.min(az,bz,cz);v<Math.max(az,bz,cz)+.5;v+=.5)near.add(mark(u,v))
 },off)
 // What hardly rises closes the things from below: the bottom of a box or a pan.
 for(const t of flat)if(near.has(mark((t[0]+t[3]+t[6])/3,(t[2]+t[5]+t[8])/3)))out.push(...t)
 return btoa(Array.from(new Uint8Array(new Float32Array(out).buffer),c=>String.fromCharCode(c)).join(''))
}
window.names=[]
window.roofs=list=>list.map(o=>stages[1].solid(o[0],o[1],o[4]+1.2,0))
window.floors=points=>points.map(([x,z])=>stages[1].solid(x,z,-Infinity,0))
`
// Flags give way: their material says so.
// The course without this file: its bare driving surface.
const {browser,page}=await open(1,inPage,{bare:'**/kitchensolids.js*',level:'high'})
const P=new Float32Array(Uint8Array.from(Buffer.from(await page.evaluate(r=>standing(r),RISE),'base64')).buffer),count=P.length/10
console.log(count,'triangles rise above the driving surface')
// ---- What touches what, seen from above -------------------------------------------------
const cells=new Map(),key=(x,z)=>(floor(x/STEP)+4096)*8192+floor(z/STEP)+4096,first=new Int32Array(count),each=(t,use)=>{
 const a=t*10,long=max(hypot(P[a]-P[a+3],P[a+2]-P[a+5]),hypot(P[a]-P[a+6],P[a+2]-P[a+8]),hypot(P[a+3]-P[a+6],P[a+5]-P[a+8])),m=ceil(long/STEP*2.4)||1
 for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=i/m,v=j/m,w=1-u-v;use(key(P[a]*w+P[a+3]*u+P[a+6]*v,P[a+2]*w+P[a+5]*u+P[a+8]*v))}
}
const boss=[],top=i=>{while(boss[i]!==i)i=boss[i]=boss[boss[i]];return i}
for(let t=0;t<count;t++){first[t]=-1;if(P[t*10+9])each(t,k=>{let id=cells.get(k);if(id===undefined){id=boss.length;boss.push(id);cells.set(k,id)}if(first[t]<0)first[t]=id;else{const a=top(first[t]),b=top(id);if(a!==b)boss[b]=a}})}
const groups=new Map()
// Flat ones go with whatever stands above them, but tie nothing together.
for(let t=0;t<count;t++)if(first[t]<0)each(t,k=>{if(first[t]<0&&cells.has(k))first[t]=cells.get(k)})
for(let t=0;t<count;t++)if(first[t]>=0){const g=top(first[t]);groups.get(g)?.tri.push(t)??groups.set(g,{tri:[t],cells:[]})}
for(const [k,id] of cells)groups.get(top(id)).cells.push([(floor(k/8192)-4096+.5)*STEP,(k%8192-4096+.5)*STEP])
// ---- Each group filled ----------------------------------------------------------------------
// Discs of two slices that lie on each other and hardly differ become one.
const join=list=>{const out=[];for(const o of list.sort((a,b)=>a[3]-b[3])){
 const d=out.find(p=>Math.abs(p[4]-o[3])<.02&&hypot(p[0]-o[0],p[1]-o[1])<max(.08,.07*o[2])&&Math.abs(p[2]-o[2])<max(.08,.08*o[2]))
 if(d){d[4]=o[4];d[2]=min(d[2],o[2])}else out.push(o)}return out}
const discs=[],report=[]
for(const {tri,cells} of groups.values()){
 const low=await page.evaluate(p=>floors(p),cells),pos=[],index=[];let rise=0
 for(const t of tri){for(let i=0;i<9;i++)pos.push(P[t*10+i]);rise=max(rise,P[t*10+9]);const k=pos.length/3;index.push(k-3,k-2,k-1)}
 let high=-99,ground=99;for(let i=1;i<pos.length;i+=3)high=max(high,pos[i]);for(const h of low)ground=min(ground,h)
 const xs=cells.map(c=>c[0]),zs=cells.map(c=>c[1]),box=[min(...xs),max(...xs),min(...zs),max(...zs)].map(v=>+v.toFixed(2)),wide=max(box[1]-box[0],box[3]-box[2],high-ground)
 if(rise<.5||cells.length<3)continue
 // Winch posts have their own solid in props.js.
 if(wide<1.6&&anchors[1].some(([x,z])=>hypot((box[0]+box[1])/2-x,(box[2]+box[3])/2-z)<.4))continue
 const at=new Map(cells.map(([x,z],i)=>[key(x,z),low[i]]))
 // The worktop closes everything from below.
 const size=wide>14?.14:wide>5?.1:.08
 cells.forEach(([x,z],i)=>{const k=pos.length/3,s=STEP/2,y=min(low[i]+.02,high);pos.push(x-s,y,z-s,x+s,y,z-s,x+s,y,z+s,x-s,y,z+s);index.push(k,k+1,k+2,k,k+2,k+3)
   // Steps in the ground, such as the bars of the hob.
   for(const [u,v] of [[1,0],[0,1]]){const o=at.get(key(x+u*STEP,z+v*STEP));if(o===undefined||Math.abs(o-low[i])<.05)continue;const q=pos.length/3,c=x+u*s,d=z+v*s,e=min(o+.02,high);pos.push(c-v*s,y,d-u*s,c+v*s,y,d+u*s,c+v*s,e,d+u*s,c-v*s,e,d-u*s);index.push(q,q+1,q+2,q,q+2,q+3)}
 })
 let list=fill({positions:pos,index},{cell:size,fine:ground+3.2,most:wide<1.6?5:120,crumb:.05,left:.008,differ:.18,above:{most:wide<1.6?3:14,left:.1,differ:.35},hollow:7.5,inward:.5,tight:true,slip:.2})
 list=join(list).map(([x,z,r,y0,y1])=>{const f=at.get(key(x,z))??Math.max(ground,...[-1,-.5,0,.5,1].flatMap(i=>[-1,-.5,0,.5,1].map(j=>at.get(key(x+i*STEP,z+j*STEP))??ground)));return [x,z,r,y0<f+.2?f-.3:y0,y1,f]}).filter(o=>o[4]>o[5]+RISE+.1)
 // What carries a deck ends well below it, or cars on the deck would touch it.
 for(const [i,roof] of (await page.evaluate(l=>roofs(l),list)).entries()){const o=list[i];if(roof>o[4]-.1&&roof<o[4]+.6)o[4]=Math.min(o[4],roof-.45)}
 discs.push(...list.filter(o=>o[4]>o[3]+.05).map(o=>o.slice(0,5).map(v=>round(v*100)/100)))
 report.push([list.length,((box[0]+box[1])/2).toFixed(1)+', '+((box[2]+box[3])/2).toFixed(1),(box[1]-box[0]).toFixed(1)+' x '+(box[3]-box[2]).toFixed(1),'y '+ground.toFixed(1)+' to '+high.toFixed(1),tri.length+' triangles'])
}
await browser.close()
report.sort((a,b)=>b[0]-a[0]);if(process.env.LIST)for(const r of report)console.log(r.join(' | '))
console.log(report.length,'things,',discs.length,'discs')
if(process.env.DRY)process.exit()
discs.sort((a,b)=>a[1]-b[1]||a[0]-b[0])
fs.writeFileSync(out,`// Made by tools/build-kitchen-solids.mjs from what the Kitchen draws. Everything that\n// stands on the counter, as upright discs: x, z, radius, bottom, top.\nconst discs=[${discs.map(d=>d.join()).join(',\n')}]\nexport const kitchenSolids=Array.from({length:discs.length/5},(_,i)=>({x:discs[i*5],z:discs[i*5+1],r:discs[i*5+2],y0:discs[i*5+3],y1:discs[i*5+4]}))\n`)
