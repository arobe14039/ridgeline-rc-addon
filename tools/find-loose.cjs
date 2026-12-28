// Measures the loose things, those that move when hit: how far their solid shape
// lies from what is drawn. `early`: a vehicle stops this far before the drawing. The one
// in ten that is worse is mostly the inside of an open thing, such as a pot.
// `sunk`: this much of the drawing sticks out of the solid shape, so a bumper sinks in.
// BUILD=1 cuts new solid shapes for all that are off by more than SMALLEST, and writes
// them to app/loosesolids.js. Run it after changing the model of a loose thing.
// GAME_URL=http://localhost:3100 CHROMIUM=/path [BUILD=1] node tools/find-loose.cjs [course ...]
const open=require('./course-page.cjs'),fs=require('fs'),path=require('path'),{cut,signed,coarse}=require('./convex.cjs')
const smallest=+(process.env.SMALLEST??.2),file=path.join(__dirname,'../ridgeline/app/loosesolids.js')
// Each kind is drawn far away from everything, and what turns up there is its model.
const inPage=`
window.looseModels=async()=>{
 const {looseName}=await import('./props.js'),stage=stages[course],items=course?stage.props??[]:[...stoneItems(),...rally.props],scene=stage?.scene??desert,seen=new Map(),e=new T.Matrix4(),v=new T.Vector3()
 for(const item of items){
   const {spec}=item;if(spec.flex||!spec.shapes)continue
   const name=looseName(spec),old=seen.get(name);if(old){old.count++;continue}
   const spot=new T.Vector3(3000+seen.size*100,3000,3000);item.draw(spot,new T.Quaternion())
   // The lowest point where it stands at the start, over the ground or what it is on.
   seen.set(name,{name,spot,count:1,at:[spec.x,spec.z],shapes:spec.shapes,solid:spec.solid,home:item.home?[item.home.p.y-(spec.y??(stage?stage.height(spec.x,spec.z):0)),...item.home.q.toArray()]:null,tris:[]})
 }
 const list=[...seen.values()]
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
   if(!o.isMesh)return
   const paint=[o.material].flat()[0];if(paint.colorWrite===false||paint.transparent&&!paint.depthWrite)return
   const P=o.geometry.attributes.position,I=o.geometry.index,total=I?I.count:P?.count??0
   const add=(from,count)=>{
     e.premultiply(o.matrixWorld);const n=Math.round((e.elements[12]-3000)/100),one=list[n]
     if(!one||Math.hypot(e.elements[12]-one.spot.x,e.elements[13]-3000,e.elements[14]-3000)>20)return
     for(let i=from;i<from+count;i++){v.fromBufferAttribute(P,I?I.getX(i):i).applyMatrix4(e).sub(one.spot);one.tris.push(...v.toArray().map(n=>Math.round(n*1000)/1000))}
   }
   if(o.isBatchedMesh)o._instanceInfo.forEach((info,id)=>{if(!info.active)return;o.getMatrixAt(id,e);const r=o.getGeometryRangeAt(o.getGeometryIdAt(id));add(r.start,r.count)})
   else if(o.isInstancedMesh)for(let n=0;n<o.count;n++){o.getMatrixAt(n,e);add(0,total)}
   else{e.identity();add(0,total)}
 })
 return list
}`
async function collect(course){
 const {browser,page}=await open(course,inPage)
 const list=await page.evaluate(()=>looseModels());await browser.close();return list
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],{abs,max,min,hypot,sqrt,ceil,floor}=Math
// Distance from a point to a triangle, squared.
function away(p,a,b,c){
 const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap),far=(u,v)=>{const q=[0,1,2].map(k=>ap[k]-ab[k]*u-ac[k]*v);return dot(q,q)}
 if(d1<=0&&d2<=0)return far(0,0)
 const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return far(1,0)
 const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return far(d1/(d1-d3||1),0)
 const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return far(0,1)
 const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return far(0,d2/(d2-d6||1))
 const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/(d4-d3+d5-d6||1);return far(1-w,w)}
 const n=va+vb+vc||1;return far(vb/n,vc/n)
}
// Points on the outside of a list of shapes.
function skin(shapes){
 const out=[],n=max(50,ceil(600/shapes.length)),solid=p=>min(...shapes.map(s=>signed(p,s)))
 for(const s of shapes)for(let i=0;i<n;i++){
   const y=1-2*(i+.5)/n,a=i*2.39996,k=sqrt(1-y*y),d=[Math.cos(a)*k,y,Math.sin(a)*k],[type,z,at]=s
   let p
   if(type==='hull'){let t=1e9;const o=s.middle;for(const [m,w] of s.planes){const f=dot(m,d);if(f>1e-6)t=min(t,(w-dot(m,o))/f)}p=o.map((v,k)=>v+d[k]*t)}
   else{const f=type==='sphere'?z[0]:type==='box'?1/max(...d.map(abs)):1/max(hypot(d[0],d[2]),abs(d[1])),w=type==='sphere'?[1,1,1]:type==='box'?z:[z[1],z[0],z[1]];p=d.map((v,k)=>v*f*w[k]+at[k])}
   if(solid(p)>-.004)out.push(p)
 }
 return out
}
function measure({tris},shapes){
 const list=[];for(let i=0;i<tris.length;i+=9)list.push([tris.slice(i,i+3),tris.slice(i+3,i+6),tris.slice(i+6,i+9)])
 const far=skin(shapes).map(p=>{let best=1e9;for(const t of list){if(best<1e-4)break;best=min(best,away(p,...t))}return sqrt(best)}).sort((a,b)=>a-b)
 let sunk=0;for(let i=0;i<list.length;i+=max(1,floor(list.length/4000))){const t=list[i];sunk=max(sunk,min(...shapes.map(s=>signed([0,1,2].map(k=>(t[0][k]+t[1][k]+t[2][k])/3),s))))}
 return {early:far.at(-1)??0,usual:far[floor(far.length*.9)]??0,sunk,triangles:list.length}
}
const show=(m,n)=>`early ${m.early.toFixed(2)} (nine in ten under ${m.usual.toFixed(2)}) sunk ${m.sunk.toFixed(2)} pieces ${n}`
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads')
function judge(one,build){
 const name=one.name.padEnd(24);if(!one.tris.length)return {line:name+' not found in the drawing'}
 one.tris=coarse(one.tris)
 const old=!build&&one.solid?.map(points=>cut.hull(points)),now=measure(one,old||one.shapes)
 // Round things keep their plain shape, which rolls better, as long as it fits.
 if(max(now.usual,now.sunk)<=smallest)return {}
 if(!build)return {line:name+' '+show(now,(old||one.shapes).length)}
 let pieces=cut(one.tris),next=measure(one,pieces)
 const off=m=>m.usual+m.sunk
 // Hollow things, such as cups and plates, take more and thinner pieces.
 if(max(next.usual,next.sunk)>.25){const fine=cut(one.tris,{most:20,gain:.004}),m=measure(one,fine);if(off(m)<off(next)-.05){pieces=fine;next=m}}
 if(max(next.usual,next.sunk)>.25){const fine=cut.wedges(one.tris),m=measure(one,fine);if(off(m)<off(next)-.05){pieces=fine;next=m}}
 const better=off(next)<off(now)
 return {line:`${name} ${show(now,one.shapes.length)} -> ${show(next,pieces.length)}${better?'':' KEPT'}`,pieces:better&&pieces.map(p=>p[1].map(n=>Math.round(n*100)/100))}
}
if(!isMainThread)parentPort.on('message',one=>parentPort.postMessage(judge(one,workerData)))
else if(require.main===module)(async()=>{
 const courses=process.argv.slice(2).map(Number),found={},build=!!process.env.BUILD,jobs=[]
 for(const list of await Promise.all((courses.length?courses:[2]).map(async c=>{const l=await collect(c);console.log(`Course ${c}: ${l.length} kinds of loose things.`);return l})))jobs.push(...list)
 jobs.sort((a,b)=>b.tris.length-a.tris.length)
 await Promise.all(Array.from({length:Math.max(1,require('os').cpus().length-1)},()=>new Promise((done,fail)=>{
   const w=new Worker(__filename,{workerData:build});let one
   const next=()=>{one=jobs.shift();if(one)w.postMessage(one);else{w.terminate();done()}}
   w.on('error',fail);w.on('message',r=>{if(r.line)console.log(r.line);if(r.pieces)found[one.name]=r.pieces;next()});next()
 })))
 if(build){
   const all=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8').match(/=(\{[\s\S]*\})/)[1]):{};Object.assign(all,found)
   fs.writeFileSync(file,`// Written by tools/find-loose.cjs (BUILD=1): the solid shape of things that move when
// hit, cut from their models. A few convex pieces each, as corner points x, y, z.
export const looseSolids={\n${Object.keys(all).sort().map(k=>JSON.stringify(k)+':'+JSON.stringify(all[k])).join(',\n')}\n}\n`)
   console.log('Written:',fs.statSync(file).size,'bytes')
 }
})().catch(e=>{console.error(e);process.exit(1)})
if(isMainThread)module.exports={collect,measure}
