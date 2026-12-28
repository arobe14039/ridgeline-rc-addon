// Opens a course in a browser without its frame loop, for tools that measure what
// is drawn against what is solid. window.tick(n) runs frames; `script` is added to
const {chromium}=require('playwright')
// window.triangles(use): every solid looking triangle of the course that stands still.
// use(mesh name, is it soft, nine numbers). skip(mesh) leaves some out.
const everything=`
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60);return !joining}
window.triangles=(use,skip)=>{
 const stage=stages[course],scene=stage?.scene??desert,v=new T.Vector3(),e=new T.Matrix4(),far=new Set(course===0?[...details,rally.root,rally.copper]:[])
 const cars=new Set([...rigs.values()].map(r=>r.rig.p)),loose=new Set(stage?.loose??[]),was=new Map()
 const each=(o,f)=>{if(cars.has(o)||!(o.visible||far.has(o)||o.isInstancedMesh&&o.boundingSphere))return;f(o);for(const c of o.children)each(c,f)}
 // Whatever moves by itself is left out: birds, insects, blades. Loose toys count where they are.
 const pose=o=>{o.updateWorldMatrix(false,false);return o.matrixWorld.elements.map(n=>Math.round(n*500)).join()+(o.isInstancedMesh?Array.from(o.instanceMatrix.array.slice(0,3200),n=>Math.round(n*500)).join():'')}
 // Moving parts of a trial (belts, drums, trays) are solid where they were drawn before the clock ran on.
 const piece=o=>{for(;o;o=o.parent)if(o.userData.piece)return true;return false}
 const still=new Map()
 scene.updateMatrixWorld(true);each(scene,o=>{if(o.isMesh){was.set(o,pose(o));if(piece(o))still.set(o,o.matrixWorld.clone())}})
 tick(12);scene.updateMatrixWorld(true)
 each(scene,o=>{
   if(!o.isMesh||o.isBatchedMesh||!o.geometry.attributes.position||was.get(o)!==pose(o)&&!piece(o)||skip?.(o))return
   const m=[o.material].flat()[0],P=o.geometry.attributes.position,I=o.geometry.index,total=I?I.count:P.count
   if(m.transparent&&!m.depthWrite||m.colorWrite===false||m.side===T.BackSide||!total)return
   const name=[o.name,m.name,m.color?.getHexString?.(),o.isInstancedMesh?'x'+o.count:''].filter(Boolean).join(' ')||'mesh',soft=m.alphaTest>0||m.customProgramCacheKey?.()==='lawn'||!!m.userData?.soft
   const W=new Float32Array(P.count*3),range=o.geometry.drawRange,from=range.start,to=Math.min(total,range.start+range.count)
   for(let n=0;n<(o.isInstancedMesh?o.count:1);n++){
     if(o.isInstancedMesh){o.getMatrixAt(n,e);e.premultiply(still.get(o)??o.matrixWorld)}else e.copy(still.get(o)??o.matrixWorld)
     for(let q=0;q<P.count;q++){v.fromBufferAttribute(P,q).applyMatrix4(e);W[q*3]=v.x;W[q*3+1]=v.y;W[q*3+2]=v.z}
     for(let q=from;q+2<to;q+=3){const a=(I?I.getX(q):q)*3,b=(I?I.getX(q+1):q+1)*3,c=(I?I.getX(q+2):q+2)*3;use(name,soft,W[a],W[a+1],W[a+2],W[b],W[b+1],W[b+2],W[c],W[c+1],W[c+2])}
   }
 })
}
`
module.exports=async(course,script,{level='low',bare}={})=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-features=LocalNetworkAccessChecks','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(600000);const told=new Set();page.on('pageerror',e=>{if(!/textContent/.test(e.message)&&!told.has(e.message)){told.add(e.message);console.log('Error',e.message)}})
 await page.addInitScript(l=>{localStorage.driverName='Finder';localStorage.setItem('ridgeline.level',l)},level)
 const track=course>4,edit=(name,change)=>page.route(name,async r=>{const res=await r.fetch();await r.fulfill({response:res,body:change(await res.text())})})
 // The race tracks have no room of their own outside a race.
 if(track)await edit(u=>u.pathname==='/',t=>t.replace('const initial=1,','const initial='+course+','))
 // `bare`: a list of solids that is being made afresh.
 if(bare)await edit(bare,t=>t.replace(/\nexport const (\w+)=[^]*/,'\nexport const $1=[]').replace(/^export const (\w+)=.*/,'export const $1=[]'))
 await edit('**/game.js',t=>t.replaceAll('requestAnimationFrame(frame)','')
   .replace('function receive(msg){',track?'function receive(msg){if(msg&&msg.course===1)msg.course='+course+';if(msg?.objects)msg.objects=[];':'function receive(msg){')
   .replace('await (quality.post?trailCamera.compile():gl.compileAsync(scene,cam))','')
   .replace(/ if\(quality\.post\)trailCamera/,' if(!window.draw);else if(quality.post)trailCamera')
   +everything+script)
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=tool-'+Date.now()+'-'+process.pid+'&create=1&course='+(track?1:course))
 await page.waitForFunction(()=>window.tick&&window.tick(1));await page.waitForLoadState('networkidle');await page.waitForTimeout(2500)
 await page.evaluate(()=>tick(20))
 return {browser,page}
}
