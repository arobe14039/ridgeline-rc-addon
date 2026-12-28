// Finds scenery that is drawn but not felt: looks straight down on a course, cut
// off at bumper height, and compares every tenth of a unit with what stops a truck.
// GAME_URL=http://localhost:3100 CHROMIUM=/path node tools/find-ghosts.cjs [course] [half width] [x,z,reach ...]
// MID=160 looks at the part of a course round x 160 instead of its middle.
// Loose objects and leaves are left out. What it lists is worth a look, not always wrong.
const {chromium}=require('playwright')
const course=+(process.argv[2]??4),half=+(process.argv[3]??100)
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const page=await b.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(180000);page.on('pageerror',e=>console.log('Error',e.message))
 await page.addInitScript(()=>{localStorage.driverName='Finder';localStorage.setItem('ridgeline.level','low')})
 await page.route('**/game.js',async r=>{const res=await r.fetch();const body=(await res.text()).replaceAll('requestAnimationFrame(frame)','').replace(' fixed=solidField(posts',' window.posts=posts;fixed=solidField(posts')+`
window.tick=n=>{for(let i=0;i<n;i++)frame(last+1000/60)}
window.ghosts=(half,CUT=1.6,LOW=.45,STEP=.1,MID=${+(process.env.MID??0)})=>{
 const N=Math.round(half*2/STEP),stage=stages[course]??{scene:desert,floor:rockFloor,height:rockHeight},scene=stage.scene,ground=stage.floor??stage.solid,G=801
 const land=new Float32Array(G*G);for(let j=0;j<G;j++)for(let i=0;i<G;i++)land[j*G+i]=ground(MID-half+i/(G-1)*half*2,-half+j/(G-1)*half*2)
 const map=new T.DataTexture(land,G,G,T.RedFormat,T.FloatType);map.needsUpdate=true
 const meshes=[],kept=[]
 scene.traverseVisible(o=>{
   if(o.isLight||o.isScene||o.isGroup||!o.isMesh&&!o.isPoints&&!o.isSprite&&!o.isLine)return
   const m=[o.material].flat()[0],key=m.customProgramCacheKey?.()??''
   const skip=!o.isMesh||o.isBatchedMesh||m.transparent&&!m.depthWrite||m.alphaTest>0||m.colorWrite===false||key==='lawn'||String(key).startsWith('glass')
   kept.push([o,o.material,o.visible]);if(skip){o.visible=false;return}
   meshes.push(o)
 })
 const materials=meshes.map((o,i)=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{land:{value:map},half:{value:half},cut:{value:CUT},id:{value:i}},
   vertexShader:'#include <common>\\n#include <batching_pars_vertex>\\nvarying vec3 w;void main(){\\n#include <batching_vertex>\\n#include <begin_vertex>\\nvec4 p=vec4(transformed,1.);\\n#ifdef USE_BATCHING\\np=batchingMatrix*p;\\n#endif\\n#ifdef USE_INSTANCING\\np=instanceMatrix*p;\\n#endif\\np=modelMatrix*p;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
   fragmentShader:'uniform sampler2D land;uniform float half,cut,id;varying vec3 w;void main(){float h=w.y-texture2D(land,(w.xz-vec2(${(+(process.env.MID??0)).toFixed(1)},0.)+half)/(2.*half)).r;if(h>cut)discard;gl_FragColor=vec4(h,id,w.y,1.);}'.replaceAll('half','wide')}))
 for(const m of materials){m.uniforms.wide=m.uniforms.half;delete m.uniforms.half}
 meshes.forEach((o,i)=>o.material=materials[i])
 const view=new T.OrthographicCamera(-half,half,half,-half,.1,400);view.position.set(MID,200,0);view.up.set(0,0,-1);view.lookAt(MID,0,0);view.updateMatrixWorld()
 const target=new T.WebGLRenderTarget(N,N,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),background=scene.background;scene.background=null
 const auto=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false
 gl.setRenderTarget(target);gl.setClearColor(0,0);gl.clear();gl.render(scene,view);gl.setRenderTarget(null);gl.shadowMap.autoUpdate=auto;scene.background=background
 const out=new Float32Array(N*N*4);gl.readRenderTargetPixels(target,0,0,N,N,out)
 for(const [o,m,v] of kept){o.material=m;o.visible=v}
 const bad=new Uint8Array(N*N),at=i=>[MID-half+((i%N)+.5)*STEP,half-(Math.floor(i/N)+.5)*STEP]
 const grid=new Map(),cell=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8)
 for(const p of posts)for(const dx of [-1,0,1])for(const dz of [-1,0,1]){const k=cell(p.x+dx*8,p.z+dz*8);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}
 for(let i=0;i<N*N;i++){
   if(!out[i*4+3]||out[i*4]<LOW)continue
   const [x,z]=at(i),y=out[i*4+2]
   if(stage.height(x,z,y+.2)>y-LOW)continue
   if(grid.get(cell(x,z))?.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+.3&&p.y1>y-.5&&p.y0<y+.3))continue
   bad[i]=1
 }
 window.shown=(X,Z,R,D=.4)=>{let t='';for(let z=Z-R;z<=Z+R;z+=D){for(let x=X-R;x<=X+R;x+=D){let any=0,on=0;for(let a=0;a<D-.01;a+=STEP)for(let c=0;c<D-.01;c+=STEP){const k=Math.floor((x+a-MID+half)/STEP)+Math.floor((half-z-c)/STEP)*N;any||=bad[k];on||=out[k*4]>=LOW}t+=any?'#':on?'+':'.'}t+=String.fromCharCode(10)}return t}
 const found=[]
 for(let i=0;i<N*N;i++)if(bad[i]===1){
   const stack=[i],ids={};bad[i]=2;let n=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=0
   while(stack.length){
     const k=stack.pop(),[x,z]=at(k);n++;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);top=Math.max(top,out[k*4]);const id=out[k*4+1];ids[id]=(ids[id]??0)+1
     for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++){const q=k+a+c*N;if(bad[q]===1){bad[q]=2;stack.push(q)}}
   }
   if(n<6)continue
   const o=meshes[+Object.entries(ids).sort((a,b)=>b[1]-a[1])[0][0]],m=[kept.find(k=>k[0]===o)[1]].flat()[0]
   found.push({x:+((x0+x1)/2).toFixed(1),z:+((z0+z1)/2).toFixed(1),wide:+(x1-x0).toFixed(1),deep:+(z1-z0).toFixed(1),area:+(n*STEP*STEP).toFixed(2),high:+top.toFixed(1),mesh:[o.name,m.name,m.color?.getHexString(),o.isInstancedMesh?'x'+o.count:''].filter(Boolean).join(' ')})
 }
 return found.sort((a,b)=>b.area-a.area)
}`
  await r.fulfill({response:res,body})})
 await page.goto((process.env.GAME_URL||'http://localhost:3000')+'/?room=ghosts-'+Date.now()+'&create=1&course='+course);await page.waitForFunction(()=>window.tick&&document.querySelector('#players').textContent.includes('ONLINE'))
 await page.evaluate(()=>tick(200));await page.waitForTimeout(4000);await page.evaluate(()=>tick(60))
 const list=await page.evaluate(h=>ghosts(h),half)
 console.log(list.length,'places drawn but not felt on course',course);for(const o of list)console.log(`${o.x}, ${o.z}`.padEnd(16),`${o.wide} x ${o.deep}`.padEnd(14),'area',o.area,'high',o.high,o.mesh)
 // Any further arguments, x,z,reach, are drawn: # not felt, + felt.
 for(const spot of process.argv.slice(4)){console.log(spot);console.log(await page.evaluate(a=>shown(...a),spot.split(',').map(Number)))}
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
