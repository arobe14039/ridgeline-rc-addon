// Nothing may poke through the front of a sign. Looks straight at every
// lettered surface on each course and reports parts standing just in front.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 try{
 const visit=async course=>{
   const page=await b.newPage({viewport:{width:640,height:360}})
   page.setDefaultTimeout(90000)
   await page.addInitScript(()=>{
     const fill=CanvasRenderingContext2D.prototype.fillText
     CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
       (this.canvas.words??=[]).push(text)
       const {x,y}=this.getTransform().transformPoint(new DOMPoint(rest[0],rest[1]));(this.canvas.spots??=[]).push([x,y])
       return fill.call(this,text,...rest)
     }
   })
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(!window.draw);else if(quality.post)trailCamera')+`
window.ready=wanted=>{frame(last+1000/60);return !!debris&&!joining&&course===wanted}
// Not signs: alphabet blocks touch each other, newspaper covers the paper
// hills, and printed products have rims, handles, wires, fuzz or neighbors.
// Skewers hold up the plain backs of the kitchen placards, clear of the stamp.
const lettered=words=>words?.some(w=>/[A-Z]{3}/i.test(w))&&!['THE DAILY RC','Fizz','LiPo','RIDGE CELL','YARD & DECK','PVC','BIRDIE','COURT 2','Polar King','RC-0117'].some(w=>words.join(' ').includes(w))&&words
// All toy cars, dinosaurs and castles share one picture (toybox.js). Only the
// parts of it with letters are signs.
const onLetters=(mesh,index,i)=>{
 const {image}=mesh.material.map,uv=mesh.geometry.attributes.uv
 if(!image.words.includes('SCHOOL BUS'))return true
 // Plain paint is a single point of the picture.
 const at=k=>index?index.getX(i+k):i+k
 if([1,2].every(k=>uv.getX(at(k))===uv.getX(at(0))&&uv.getY(at(k))===uv.getY(at(0))))return false
 const [x,y]=['getX','getY'].map(get=>[0,1,2].reduce((sum,k)=>sum+uv[get](at(k))/3,0))
 return image.spots.some(([X,Y])=>Math.abs(X-x*image.width)<64&&Math.abs(Y-(mesh.material.map.flipY?1-y:y)*image.height)<40)
}
window.inspect=()=>{
 const own=new Set([car.root??car,...rigs.keys()]),faces=[],cells=new Map(),SIZE=2,DEPTH=.35
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),m=new T.Matrix4()
 const take=(mesh,p,index,start,count,matrix)=>{
   const words=lettered(mesh.material.map?.image?.words)
   for(let i=start;i<start+count;i+=3){
     const [A,B,C]=[a,b,c].map((v,k)=>v.fromBufferAttribute(p,index?index.getX(i+k):i+k).applyMatrix4(matrix).clone())
     n.subVectors(B,A).cross(m0.subVectors(C,A))
     if(n.lengthSq()<1e-10)continue
     const t={mesh,A,B,C,n:n.clone().normalize(),words:words&&onLetters(mesh,index,i)?words:null}
     // Printed floors and rugs have things standing on them.
     if(t.words&&t.n.y<.7)faces.push(t)
     if(mesh.material.transparent)continue
     const lo=A.clone().min(B).min(C),hi=A.clone().max(B).max(C)
     // Ground and walls span many cells and are never sign parts.
     if(hi.distanceTo(lo)>30)continue
     for(let x=Math.floor(lo.x/SIZE);x<=Math.floor(hi.x/SIZE);x++)for(let y=Math.floor(lo.y/SIZE);y<=Math.floor(hi.y/SIZE);y++)for(let z=Math.floor(lo.z/SIZE);z<=Math.floor(hi.z/SIZE);z++){
       const key=x+','+y+','+z
       if(!cells.has(key))cells.set(key,[])
       cells.get(key).push(t)
     }
   }
 }
 const m0=new T.Vector3()
 scene.updateMatrixWorld(true)
 const walk=o=>{
   if(own.has(o)||!o.visible)return
   if(o.isBatchedMesh){
     for(let i=0;i<o.instanceCount;i++){
       const range=o.getGeometryRangeAt(o.getGeometryIdAt(i))
       take(o,o.geometry.attributes.position,o.geometry.index,range.start,range.count,o.getMatrixAt(i,m).premultiply(o.matrixWorld))
     }
   }else if(o.isInstancedMesh){
     const g=o.geometry
     for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);take(o,g.attributes.position,g.index,0,(g.index??g.attributes.position).count,m.premultiply(o.matrixWorld))}
   }else if(o.isMesh&&!Array.isArray(o.material)){
     const g=o.geometry
     take(o,g.attributes.position,g.index,0,(g.index??g.attributes.position).count,o.matrixWorld)
   }
   o.children.forEach(walk)
 }
 walk(scene)
 const ray=new T.Ray(),hit=new T.Vector3(),found={},signs=new Set()
 for(const f of faces){
   signs.add(f.words.join(' '))
   const steps=Math.min(30,Math.max(2,Math.ceil(Math.max(f.A.distanceTo(f.B),f.B.distanceTo(f.C),f.A.distanceTo(f.C))/.06)))
   for(let i=0;i<steps;i++)for(let j=0;j<steps-i;j++){
     const u=(i+.33)/steps,v=(j+.33)/steps
     const p=f.A.clone().multiplyScalar(1-u-v).addScaledVector(f.B,u).addScaledVector(f.C,v)
     ray.origin.copy(p).addScaledVector(f.n,DEPTH);ray.direction.copy(f.n).negate()
     const seen=new Set()
     for(const at of [p,ray.origin])for(const t of cells.get([at.x,at.y,at.z].map(k=>Math.floor(k/SIZE)).join())??[]){
       if(t.mesh===f.mesh||seen.has(t))continue
       seen.add(t)
       if(!ray.intersectTriangle(t.A,t.B,t.C,false,hit))continue
       const gap=DEPTH-hit.distanceTo(ray.origin)
       if(gap>.003){
         const key=f.words.join(' ')+' @ '+p.toArray().map(k=>Math.round(k/4)*4)
         const o=found[key]??={samples:0,gap:0,by:t.mesh.material.color?.getHexString(),at:p.toArray().map(k=>+k.toFixed(2)),normal:f.n.toArray().map(k=>+k.toFixed(2))}
         o.samples++;o.gap=Math.max(o.gap,+gap.toFixed(3))
       }
     }
   }
 }
 return {signs:[...signs],found}
}`})
   })
   await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=signs-'+course+'-'+Date.now()+'&course='+course)
   await page.waitForFunction(wanted=>window.ready&&document.querySelector('#players').textContent.includes('ONLINE')&&ready(wanted),course)
   const result=await page.evaluate(()=>inspect())
   await page.close()
   return result
 }
 const results=await Promise.all([0,1,2,3,4].map(visit))
 results.forEach((r,course)=>console.log('Course',course,'lettered surfaces:',r.signs.length,process.env.LIST?r.signs:'',r.found))
 assert.ok(results[1].signs.some(s=>s.includes('PAPER PEAKS'))&&results[2].signs.some(s=>s.includes('SKY HELIX'))&&results[4].signs.some(s=>s.includes('HOG WALLOW')),'Signs were inspected')
 results.forEach((r,course)=>assert.deepEqual(Object.keys(r.found),[],'Course '+course+' has something in front of a sign'))
 console.log('Every sign is clear')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
