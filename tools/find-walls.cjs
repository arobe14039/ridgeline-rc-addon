// Finds invisible walls: places where a vehicle is stopped although nothing is
// drawn there, and things that are drawn but not solid. It spreads out from the
// start over all ground a wheel can reach. Wherever a post or a step in the ground
// stops it, it measures how far away the nearest drawn surface at bumper height is.
// Everything counts as drawn that the scene shows, so there is nothing to list by hand.
// GAME_URL=http://localhost:3100 CHROMIUM=/path node tools/find-walls.cjs [course] [x,z,reach ...]
// SMALLEST=0.25 is the gap that counts. OUT=file.json keeps the full list.
// Each x,z,reach draws a map: # stopped far from anything drawn, | stopped at a drawn
// surface, o drawn but driven through, + drawn, . free, blank not reached.
const {chromium}=require('playwright'),fs=require('fs')
const course=+(process.argv[2]??2),smallest=+(process.env.SMALLEST??.25)
const inPage=`
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.walls=(smallest,STEP=.1,LOW=.12,TOP=1.8)=>{
 const stage=stages[course],scene=stage?.scene??desert,height=stage?stage.height:rockHeight,half=Math.ceil(Math.max(extent+4,edgeOf[course]??0,20))
 // Longer than wide courses: the drive starts anywhere, so the net covers both.
 const N=Math.round(half*2/STEP),cz=[45,typeof tableCenter==='number'?tableCenter:0][course]??mapZ??0,X=i=>-half+(i+.5)*STEP,Z=j=>cz-half+(j+.5)*STEP
 const cell=(x,z)=>Math.floor((x+half)/STEP)+Math.floor((z-cz+half)/STEP)*N
 const layers=[0,1].map(()=>({f:new Float32Array(N*N).fill(NaN)})),stops=[]
 const RIDE=1,HEAD=1.2
 const stuck=(x,z,f)=>{const near=fixed.near(x,z);if(near)for(const p of near)if((p.x-x)**2+(p.z-z)**2<p.r*p.r&&p.y1>f+.2&&p.y0<f+TOP)return p;return null}
 const queue=[],enter=(k,f)=>{
   for(const l of layers){const g=l.f[k];if(g!==g){l.f[k]=f;queue.push(k,f,l===layers[0]?0:1);return}if(Math.abs(g-f)<1.3)return}
 }
 enter(cell(sim.p.x,sim.p.z),height(sim.p.x,sim.p.z,sim.p.y,HEAD))
 for(let q=0;q<queue.length;q+=3){
   const k=queue[q],f=queue[q+1],i=k%N,j=(k-i)/N
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const I=i+a,J=j+b;if(I<0||J<0||I>=N||J>=N)continue
     const x=X(I),z=Z(J),h=height(x,z,f+RIDE,HEAD)
     if(h<f-25)continue
     const p=stuck(x,z,h)??stuck(x,z,f)
     if(p&&p.y1>f+.2||h>f+.35){stops.push([J*N+I,f,p,h]);continue}
     enter(J*N+I,h)
   }
 }
 // The level of the nearest reached ground, up to 6 units into everything solid.
 const wide=layers.map((l,n)=>{
   const f=l.f.slice();let edge=[]
   for(const [k,at] of stops)if(f[k]!==f[k]){f[k]=at;edge.push(k)}
   for(let r=0;r<6/STEP&&edge.length;r++){const next=[];for(const k of edge){const i=k%N;for(const d of [1,-1,N,-N]){const q=k+d;if(q<0||q>=N*N||Math.abs(q%N-i)>1||f[q]===f[q])continue;f[q]=f[k];next.push(q)}}edge=next}
   return f
 })
 const TILE=32,M=Math.ceil(N/TILE),lo=new Float32Array(M*M).fill(1e9),hi=new Float32Array(M*M).fill(-1e9)
 for(const f of wide)for(let k=0;k<N*N;k++)if(f[k]===f[k]){const t=Math.floor(Math.floor(k/N)/TILE)*M+Math.floor(k%N/TILE);if(f[k]<lo[t])lo[t]=f[k];if(f[k]>hi[t])hi[t]=f[k]}
 const drawn=layers.map(()=>new Uint16Array(N*N)),felt=layers.map(()=>new Uint16Array(N*N)),names=[''],soft=[true]
 let id=0,count=0
 const mark=(x,y,z)=>{
   const k=cell(x,z)
   for(const n of [0,1]){const d=y-wide[n][k];if(d>LOW&&d<TOP){if(!drawn[n][k]||soft[drawn[n][k]])drawn[n][k]=id;if(d>.4&&d<1.6&&!soft[id])felt[n][k]=id}}
 }
 const part=(ax,ay,az,bx,by,bz,cx,cy,cz_)=>{
   const x0=Math.min(ax,bx,cx),x1=Math.max(ax,bx,cx),z0=Math.min(az,bz,cz_),z1=Math.max(az,bz,cz_),y0=Math.min(ay,by,cy),y1=Math.max(ay,by,cy)
   const i0=Math.max(0,Math.floor((x0+half)/STEP/TILE)),i1=Math.min(M-1,Math.floor((x1+half)/STEP/TILE)),j0=Math.max(0,Math.floor((z0-cz+half)/STEP/TILE)),j1=Math.min(M-1,Math.floor((z1-cz+half)/STEP/TILE))
   let l=1e9,h=-1e9
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const t=j*M+i;if(lo[t]<l)l=lo[t];if(hi[t]>h)h=hi[t]}
   if(y1<l+LOW||y0>h+TOP)return
   const ab=(ax-bx)**2+(ay-by)**2+(az-bz)**2,bc=(bx-cx)**2+(by-cy)**2+(bz-cz_)**2,ca=(cx-ax)**2+(cy-ay)**2+(cz_-az)**2,m=Math.max(ab,bc,ca)
   if(m<.0081){if(x0>-half&&x1<half&&z0>cz-half&&z1<cz+half)mark((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz_)/3);return}
   if(m===ab){const x=(ax+bx)/2,y=(ay+by)/2,z=(az+bz)/2;part(ax,ay,az,x,y,z,cx,cy,cz_);part(x,y,z,bx,by,bz,cx,cy,cz_)}
   else if(m===bc){const x=(bx+cx)/2,y=(by+cy)/2,z=(bz+cz_)/2;part(ax,ay,az,bx,by,bz,x,y,z);part(ax,ay,az,x,y,z,cx,cy,cz_)}
   else{const x=(ax+cx)/2,y=(ay+cy)/2,z=(az+cz_)/2;part(ax,ay,az,bx,by,bz,x,y,z);part(x,y,z,bx,by,bz,cx,cy,cz_)}
 }
 const cars=new Set([...rigs.values()].map(r=>r.rig.p)),v=new T.Vector3(),e=new T.Matrix4()
 const moving=new Set([...(stage?.loose??[]),...cars])
 scene.updateMatrixWorld(true)
 const visit=o=>{
   if(!o.visible||moving.has(o))return
   if(o.isMesh&&!o.isBatchedMesh&&o.geometry.attributes.position){
     const m=[o.material].flat()[0],P=o.geometry.attributes.position,I=o.geometry.index,total=I?I.count:P.count
     if(!(m.transparent&&!m.depthWrite)&&m.colorWrite!==false&&total){
       id=names.length;names.push([o.name,m.name,m.color?.getHexString?.(),o.isInstancedMesh?'x'+o.count:''].filter(Boolean).join(' ')||'mesh');soft.push(m.alphaTest>0||m.customProgramCacheKey?.()==='lawn'||m.userData?.soft)
       const size=P.count,W=new Float32Array(size*3)
       const range=o.geometry.drawRange,from=range.start,to=Math.min(total,range.start+range.count)
       for(let n=0;n<(o.isInstancedMesh?o.count:1);n++){
         if(o.isInstancedMesh){o.getMatrixAt(n,e);e.premultiply(o.matrixWorld)}else e.copy(o.matrixWorld)
         if(o.isInstancedMesh&&total>300||!o.isInstancedMesh||true){
           for(let q=0;q<size;q++){v.fromBufferAttribute(P,q).applyMatrix4(e);W[q*3]=v.x;W[q*3+1]=v.y;W[q*3+2]=v.z}
         }
         for(let q=from;q+2<to;q+=3){const a=(I?I.getX(q):q)*3,b=(I?I.getX(q+1):q+1)*3,c=(I?I.getX(q+2):q+2)*3;count++;part(W[a],W[a+1],W[a+2],W[b],W[b+1],W[b+2],W[c],W[c+1],W[c+2])}
       }
     }
   }
   for(const c of o.children)visit(c)
 }
 visit(scene)
 // Distance to the nearest drawn surface, exact enough: grow by one cell at a time.
 const FAR=8/STEP
 const reach=drawn.map(d=>{
   const from=new Int32Array(N*N).fill(-1);let edge=[]
   for(let k=0;k<N*N;k++)if(d[k]){from[k]=k;edge.push(k)}
   const gap=(k,s)=>Math.hypot(k%N-s%N,Math.floor(k/N)-Math.floor(s/N))
   for(let r=0;r<FAR&&edge.length;r++){const next=[];for(const k of edge)for(const q of [k+1,k-1,k+N,k-N,k+N+1,k+N-1,k-N+1,k-N-1]){if(q<0||q>=N*N||Math.abs(q%N-k%N)>1)continue;if(from[q]<0||gap(q,from[k])<gap(q,from[q])-1e-6){const fresh=from[q]<0;from[q]=from[k];if(fresh||true)next.push(q)}}edge=next}
   return k=>from[k]<0?[99,0]:[gap(k,from[k])*STEP,d[from[k]]]
 })
 const bad=new Map(),good=new Set()
 for(const [k,f,p,h] of stops){
   let gap=99,name=0
   for(const n of [0,1])if(Math.abs(wide[n][k]-f)<.5){const [g,m]=reach[n](k);if(g<gap){gap=g;name=m}}
   if(gap>smallest){const old=bad.get(k);if(!old||old.gap<gap)bad.set(k,{gap,name,f,h,p})}else good.add(k)
 }
 const cluster=(set,info)=>{
   const left=new Set(set),out=[]
   for(const s of set){
     if(!left.delete(s))continue
     const stack=[s],list=[]
     while(stack.length){const k=stack.pop();list.push(k);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const q=k+a+b*N;if(left.delete(q))stack.push(q)}}
     const xs=list.map(k=>X(k%N)),zs=list.map(k=>Z(Math.floor(k/N)))
     out.push({x:+((Math.min(...xs)+Math.max(...xs))/2).toFixed(1),z:+((Math.min(...zs)+Math.max(...zs))/2).toFixed(1),wide:+(Math.max(...xs)-Math.min(...xs)).toFixed(1),deep:+(Math.max(...zs)-Math.min(...zs)).toFixed(1),cells:list.length,...info(list)})
   }
   return out
 }
 const most=list=>{const n={};for(const k of list)n[k]=(n[k]??0)+1;return Object.entries(n).sort((a,b)=>b[1]-a[1])[0]?.[0]}
 const walls=cluster([...bad.keys()],list=>{const l=list.map(k=>bad.get(k)),w=l.reduce((a,b)=>a.gap>b.gap?a:b);return {gap:+w.gap.toFixed(2),mean:+(l.reduce((n,o)=>n+o.gap,0)/l.length).toFixed(2),level:+w.f.toFixed(1),by:w.p?'post r'+w.p.r.toFixed(2)+' at '+w.p.x.toFixed(1)+','+w.p.z.toFixed(1)+' y'+w.p.y0.toFixed(1)+' to '+w.p.y1.toFixed(1):'ground up to '+w.h.toFixed(1),nearest:names[w.name]}}).sort((a,b)=>b.gap*b.cells-a.gap*a.cells)
 const through=new Map()
 for(const n of [0,1])for(let k=0;k<N*N;k++)if(felt[n][k]&&layers[n].f[k]===layers[n].f[k])through.set(k,felt[n][k])
 const ghosts=cluster([...through.keys()],list=>({nearest:names[most(list.map(k=>through.get(k)))]})).filter(o=>o.cells>=8).sort((a,b)=>b.cells-a.cells)
 window.shown=(x,z,r,D)=>{let t='';D??=Math.max(.1,r/40);const c=Math.round(D/STEP);for(let j=Math.round((z-r-cz+half)/STEP);j<(z+r-cz+half)/STEP;j+=c){for(let i=Math.round((x-r+half)/STEP);i<(x+r+half)/STEP;i+=c){let s=' ',rank=0;const put=(q,n)=>{if(n>rank){rank=n;s=q}};for(let b=0;b<c;b++)for(let a=0;a<c;a++){const k=(j+b)*N+i+a;if(bad.has(k))put('#',6);else if(through.has(k))put('o',5);else if(good.has(k))put('|',4);else if(drawn[0][k]||drawn[1][k])put('+',3);else if(layers[0].f[k]===layers[0].f[k])put('.',2)}t+=s}t+=String.fromCharCode(10)}return t}
 return {walls,ghosts,reached:Math.round(queue.length/3*STEP*STEP),triangles:count}
}
const edgeOf=[]
`
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const page=await b.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>console.log('Error',e.message))
 await page.addInitScript(()=>{localStorage.driverName='Finder';localStorage.setItem('ridgeline.level','low')})
 await page.route('**/game.js',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replaceAll('requestAnimationFrame(frame)','')+inPage})})
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=walls-'+Date.now()+'&create=1&course='+course);await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 await page.evaluate(()=>tick(30));await page.waitForLoadState('networkidle');await page.waitForTimeout(3000);await page.evaluate(()=>tick(20))
 const {walls,ghosts,reached,triangles}=await page.evaluate(s=>walls(s),smallest)
 if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify({walls,ghosts},null,1))
 console.log(`Course ${course}: ${reached} square units reached, ${triangles} triangles. ${walls.length} invisible walls, ${ghosts.length} things driven through.`)
 for(const o of walls.slice(0,+(process.env.MOST??60)))console.log('WALL ',`${o.x}, ${o.z}`.padEnd(16),`${o.wide} x ${o.deep}`.padEnd(13),`gap ${o.gap} mean ${o.mean}`.padEnd(21),`floor ${o.level}`.padEnd(11),o.by,'| nearest',o.nearest)
 for(const o of ghosts.slice(0,+(process.env.MOST??60)))console.log('GHOST',`${o.x}, ${o.z}`.padEnd(16),`${o.wide} x ${o.deep}`.padEnd(13),`cells ${o.cells}`.padEnd(12),o.nearest)
 for(const spot of process.argv.slice(3)){console.log(spot);console.log(await page.evaluate(a=>shown(...a),spot.split(',').map(Number)))}
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
