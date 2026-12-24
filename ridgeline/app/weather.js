import * as T from 'three'
const {min,max,cos,sin,PI}=Math
const smooth=T.MathUtils.smoothstep
const V=T.Vector3
let seed=309
const random=()=> (seed=seed*16807%2147483647)/2147483647

// Periodic multi-octave height texture shared by cloud layers and sandstone.
function turbulence(){
 const n=512,field=new Float32Array(n*n)
 for(let size=4;size<=512;size*=2){
  const values=Float32Array.from({length:size*size},()=>random()-.5)
  const gain=.54*(4/size)**.76
  for(let y=0;y<n;y++){
   const v=y*size/n,a=Math.floor(v)*size,b=(a+size)%values.length,f=smooth(v%1,0,1)
   for(let x=0;x<n;x++){
    const u=x*size/n,i=Math.floor(u),j=(i+1)%size,t=smooth(u%1,0,1)
    field[y*n+x]+=gain*((values[a+i]*(1-t)+values[a+j]*t)*(1-f)+(values[b+i]*(1-t)+values[b+j]*t)*f)
   }
  }
 }
 const tex=new T.DataTexture(Uint8Array.from(field,v=>min(255,max(0,128+v*255))),n,n,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=tex.needsUpdate=true
 return tex
}
const noise={value:turbulence()},storm={value:0},clock={value:0},burst={value:0},boltDir={value:new V()}
function atmosphere(scene){
 const sky=new T.Mesh(new T.SphereGeometry(288,36,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{noise,storm,clock,burst,boltDir},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 dir;
 uniform sampler2D noise;
 uniform float storm,clock,burst;
 uniform vec3 boltDir;
 float clouds(vec2 uv){
   float a=texture2D(noise,uv).r;
   return a*.71+texture2D(noise,uv*3.7+vec2(0.,clock*.0008)).r*.29;
 }
 void main(){
   vec3 d=normalize(dir),sun=normalize(vec3(-.39,.158,-1.));
   float r=distance(d,sun);
   float y=smoothstep(.0,.45,d.y);
   vec3 c=mix(vec3(1.,.34,.09),vec3(.07,.24,.48),y);
   c=mix(c,mix(vec3(.38,.32,.31),vec3(.018,.04,.085),y),storm);
   vec2 uv=.19*d.xz/(max(0.,d.y)+.14)+vec2(.085+clock*.003,.47);
   float density=clouds(uv)+.19*storm;
   float mask=smoothstep(.39,.55,density)*smoothstep(.01,.135,d.y);
   float edge=clamp((density-clouds(uv+vec2(.004,.012)))*7.,0.,1.);
   vec3 shade=mix(vec3(.13,.105,.15),vec3(.029,.044,.079),storm);
   vec3 lit=mix(vec3(1.,.36,.14),vec3(.39,.46,.58),storm);
   vec3 cloud=mix(lit,shade,smoothstep(.41,.66,density));
   cloud+=lit*edge*(1.-storm*.75);
   c=mix(c,cloud,mask);
   float streak=texture2D(noise,vec2(atan(d.x-sun.x,d.y-sun.y)*.79,.3+clock*.002)).r;
   float glow=(1.-.97*storm)*(1.-mask*.62);
   c+=vec3(1.,.56,.16)*glow*(exp(-r*4.)*(.45+streak*.69)+2.2*exp(-r*19.));
   c+=vec3(2.,1.8,1.6)*(1.-smoothstep(.031,.034,r))*(1.-smoothstep(.35,.9,storm));
   c+=vec3(.42,.54,.94)*burst*exp(-4.5*distance(d,boltDir));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`
 }))
 sky.renderOrder=-2;scene.add(sky)
 return sky
}

export function sandstone(map){
 const m=new T.MeshStandardMaterial({map,vertexColors:true,bumpMap:map,bumpScale:.014})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{weatherNoise:noise,storm})
  s.vertexShader='varying vec3 stonePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stonePos=position;')
  s.fragmentShader='uniform sampler2D weatherNoise;uniform float storm;varying vec3 stonePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float grit=texture2D(weatherNoise,stonePos.xz*.32).r;
   float patchiness=texture2D(weatherNoise,stonePos.xz*.051).r;
   float strata=texture2D(weatherNoise,vec2(stonePos.x*.03+stonePos.z*.05,stonePos.y*.65+patchiness*.48)).r;
   float wet=storm*smoothstep(.18,.76,patchiness+.23*grit);
   diffuseColor.rgb*=mix(.48,1.25,grit)*(.57+.82*patchiness)*(.47+1.09*strata)*(1.-.43*wet);
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.94,.51,wet);')
 }
 return m
}

// Jagged fluted rim, scree skirt and iron-rich horizontal bands.
export function mesaGeometry(){
 const g=new T.CylinderGeometry(1,1,1,48,26)
 const pos=g.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),t=pos.getY(i)+.5,a=Math.atan2(x,z)
  const ledge=sin(57*t)*.019+sin(102*t)*.014
  const f=.84+.1*cos(4*a)+.06*cos(11*a)+.056*sin(19*a)+ledge+1.12*(1-smooth(t,0,.49))-.09*smooth(t,.94,1)
  pos.setXYZ(i,x*f,t+.009*sin(5*a)*Math.hypot(x,z),z*f)
  const tone=.79+.18*sin(t*51)+.14*cos(t*17)+.055*sin(11*a)
  colors.push(tone,tone*.94,tone*.88)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 return g
}

function lightning(scene){
 const bolts=new T.Group();scene.add(bolts)
 const material=new T.MeshBasicMaterial({color:0xd3e5ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
 const halo=material.clone();halo.color.set(0x98bfff)
 let last=-1
 function branch(p,length,slope,radius,fork){
  const path=[p.clone()]
  for(let i=0;i<24;i++){
   p.add(new V(length*(slope+(random()-.5)*1.3)/24,-length/24,length*(random()-.5)/30))
   path.push(p.clone())
   if(fork&&(i===11||i===14||i===17))branch(p.clone(),length*.34,i===14?.78:-.72,.036,false)
  }
  const curve=new T.CurvePath()
  for(let i=1;i<path.length;i++)curve.add(new T.LineCurve3(path[i-1],path[i]))
  bolts.add(new T.Mesh(new T.TubeGeometry(curve,64,radius,4,false),material))
  if(fork)bolts.add(new T.Mesh(new T.TubeGeometry(curve,64,radius*4,6,false),halo))
 }
 return (time,cam,amount)=>{
  const cycle=Math.floor(time/9),age=time%9
  const flash=amount*Math.exp(-age*3.7)
  burst.value=flash
  bolts.visible=flash>.025
  if(!bolts.visible)return
  if(cycle!==last){
   last=cycle
   for(const child of bolts.children)child.geometry.dispose()
   bolts.clear()
   const dir=cam.getWorldDirection(new V());dir.y=0;dir.normalize()
   dir.applyAxisAngle(new V(0,1,0),cycle%2?.13:-.25)
   bolts.position.copy(cam.position).addScaledVector(dir,54)
   boltDir.value.copy(dir);boltDir.value.y=.29;boltDir.value.normalize()
   branch(new V(0,30,0),37,random()*.26-.13,.094,true)
  }
  material.opacity=min(1,flash*2)
  halo.opacity=flash*.24
 }
}

// Fixed particle pool in world space. Fading billboards stay behind the truck.
function spray(scene){
 const count=240,geo=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(count*3),3)
 const life=new T.BufferAttribute(new Float32Array(count),1)
 const speed=new Float32Array(count*3)
 geo.setAttribute('position',xyz);geo.setAttribute('life',life)
 const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms:{noise,storm,scale:{value:1}},
 vertexShader:`attribute float life; varying float fade; uniform float scale;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;fade=life;
   gl_PointSize=clamp((.09+.76*(1.-life))*scale/max(-p.z,.2),1.,184.);
 }`,
 fragmentShader:`varying float fade;uniform sampler2D noise;uniform float storm;
 void main(){
  if(fade<=0.)discard;
  float cloud=texture2D(noise,gl_PointCoord*.75+fade*.1).r;
  float a=(1.-smoothstep(.01,.5,length(gl_PointCoord-.5)))*fade*cloud;
  gl_FragColor=vec4(mix(vec3(.94,.53,.24),vec3(.45,.54,.65),storm),a*.67);
  #include <colorspace_fragment>
 }`})
 const points=new T.Points(geo,mat);points.frustumCulled=false;scene.add(points)
 const v=new V()
 let cursor=0,budget=0
 return (dt,car,sim,scale)=>{
  mat.uniforms.scale.value=scale
  for(let i=0;i<count;i++)if(life.array[i]>0){
    life.array[i]-=dt*(.71+storm.value)
    for(let j=0;j<3;j++)xyz.array[3*i+j]+=speed[3*i+j]*dt
  }
  budget+=min(115,Math.abs(sim.drive)*35)*dt
  while(budget>=1){
   budget--
   const k=Math.floor(random()*4)
   if(!sim.wheels[k].load)continue
   const i=cursor++%count
   car.wheels[k].mount.getWorldPosition(v)
   v.y-=sim.model.radius-.06
   xyz.setXYZ(i,v.x+(random()-.5)*.2,v.y,v.z+(random()-.5)*.2)
   life.setX(i,1)
   speed[i*3]=.43+random()*.48-sim.v.x*.22
   speed[i*3+1]=.22+random()*.55
   speed[i*3+2]=(random()-.5)*.72-sim.v.z*.22
  }
  xyz.needsUpdate=life.needsUpdate=true
 }
}

function precipitation(scene){
 const n=2200,geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(n*6),3)
 const droplets=Float32Array.from({length:n*3},random)
 geo.setAttribute('position',pos)
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc6dcf2,transparent:true,depthWrite:false}))
 rain.frustumCulled=false;scene.add(rain)
 return (time,center)=>{
  rain.visible=storm.value>.28
  if(!rain.visible)return
  rain.material.opacity=.32*smooth(storm.value,.28,1)
  const wrap=a=>a-Math.floor(a)-.5
  for(let i=0;i<n;i++){
   const x=center.x+wrap(droplets[i*3]+time*.22-center.x/22)*22
   const y=center.y+wrap(droplets[i*3+1]-time*1.43-center.y/13)*13
   const z=center.z+wrap(droplets[i*3+2]-center.z/22)*22
   pos.setXYZ(i*2,x,y,z);pos.setXYZ(i*2+1,x-.083,y+.31,z)
  }
  pos.needsUpdate=true
 }
}

// Ring of tread prints, projected on the actual terrain triangles.
function wheelMarks(scene){
 const count=680,points=new T.BufferAttribute(new Float32Array(count*18),3)
 const opacity=new T.BufferAttribute(new Float32Array(count*6),1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',points);geo.setAttribute('opacity',opacity)
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,
  vertexShader:`attribute float opacity;varying float shade;
  void main(){shade=opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float shade;
  void main(){gl_FragColor=vec4(.042,.018,.011,shade);
  #include <colorspace_fragment>
  }`})
 const stamps=new T.Mesh(geo,material)
 stamps.frustumCulled=false;scene.add(stamps)
 const last=Array.from({length:4},()=>new V(0,-100,0))
 const v=new V(),ttl=new Float32Array(count)
 let index=0
 const order=[[-1,-1],[1,-1],[-1,1],[1,-1],[1,1],[-1,1]]
 return (dt,car,sim)=>{
  for(let i=0;i<count;i++)if(ttl[i]>0){
   ttl[i]-=dt*(1+storm.value*3)
   opacity.array.fill(.28*smooth(ttl[i],0,5),6*i,6*i+6)
  }
  car.wheels.forEach(({mount},i)=>{
   mount.getWorldPosition(v)
   const prev=last[i],length=Math.hypot(v.x-prev.x,v.z-prev.z)
   if(!sim.wheels[i].load||prev.y<-50||length>.9){prev.copy(v);return}
   if(length<.1)return
   const dx=(v.x-prev.x)/length,dz=(v.z-prev.z)/length
   const steps=Math.ceil(length/.15)
   for(let k=0;k<steps;k++){
    const slot=index++%count
    ttl[slot]=14
    order.forEach(([s,t],j)=>{
     const offset=length*(k+.5+.41*t)/steps+s*.012
     const across=s*sim.model.width*.405
     const x=prev.x+dx*offset+dz*across,z=prev.z+dz*offset-dx*across
     points.setXYZ(slot*6+j,x,sim.height(x,z)+.008,z)
    })
   }
   prev.copy(v)
  })
  points.needsUpdate=opacity.needsUpdate=true
 }
}

function airParticles(scene){
 const n=560,geometry=new T.BufferGeometry()
 const data=new T.BufferAttribute(new Float32Array(3*n),3)
 const offset=Float32Array.from({length:n*3},random)
 geometry.setAttribute('position',data)
 const points=new T.Points(geometry,new T.PointsMaterial({color:0xffdb85,size:.022,
  blending:T.AdditiveBlending,depthWrite:false,transparent:true}))
 points.frustumCulled=false;scene.add(points)
 return (time,sim)=>{
  const wet=storm.value>.5
  points.material.opacity=.5*Math.abs(1-2*storm.value)
  points.material.color.set(wet?0xb6dafe:0xffd884)
  points.material.size=wet?.027:.017
  const wrap=a=>a-Math.floor(a)-.5
  for(let i=0;i<n;i++){
   const x=sim.p.x+wrap(offset[3*i]+(wet?0:time*.058)-sim.p.x/18)*18
   const z=sim.p.z+wrap(offset[3*i+1]-sim.p.z/18)*18
   let y
   if(wet){
    const t=(time*2.8+offset[3*i+2])%1
    y=t<.34?sim.height(x,z)+.105*sin(t*9.24):-30
   }else y=sim.p.y+offset[3*i+2]*4-.86+.28*sin(time*1.8+i)
   data.setXYZ(i,x,y,z)
  }
  data.needsUpdate=true
 }
}

export function createWeather(scene,sun,ambient){
 const sky=atmosphere(scene),strike=lightning(scene),rain=precipitation(scene),dust=spray(scene)
 const tracks=wheelMarks(scene),air=airParticles(scene)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let mode=0,flashes=!reduced
 const names=['Dynamic','Sunset','Storm']
 try{
   mode=max(0,names.indexOf(localStorage.weather))
   flashes=!reduced&&localStorage.lightning!=='off'
 }catch{}
 function menu(container){
  const buttons=[document.createElement('button'),document.createElement('button')]
  function labels(){
   buttons[0].textContent='Weather · '+names[mode]
   buttons[1].textContent='Lightning · '+(flashes?'On':'Off')
  }
  buttons[0].onclick=()=>{mode=(mode+1)%3;labels();try{localStorage.weather=names[mode]}catch{}}
  buttons[1].onclick=()=>{flashes=!flashes;labels();try{localStorage.lightning=flashes?'on':'off'}catch{}}
  labels();container.append(...buttons)
 }
 const sunset=new T.Color(0xffb383),rainFog=new T.Color(0x7888a1)
 const warm=new T.Color(0xffda9b),cool=new T.Color(0xc5d4f7)
 const fill=new T.SpotLight(0xffe1a8,0,14,.57,.66,1.6)
 scene.add(fill,fill.target)
 const forward=new V(),up=new V()
 function update(dt,camera,car,sim,height,seconds=Date.now()/1000){
  const time=seconds%3600
  clock.value=time
  const phase=seconds%120
  const amount=mode===0?smooth(phase,44,75)*(1-smooth(phase,97,120)):mode===2?1:0
  storm.value=amount
  sky.position.copy(camera.position)
  strike(time,camera,flashes?smooth(amount,.49,.94):0)
  scene.fog.color.copy(sunset).lerp(rainFog,amount)
  scene.fog.density=.015+.012*amount
  ambient.color.copy(cool).lerp(rainFog,amount*.4)
  ambient.intensity=1.65-.38*amount+burst.value*.82
  sun.color.copy(warm).lerp(cool,amount)
  sun.intensity=3.76-3.08*amount+burst.value*1.56
  sun.position.set(sim.p.x-13,sim.p.y+15+2*sin(time*.05236),sim.p.z-29)
  forward.set(0,0,-1).applyQuaternion(sim.q);up.set(0,1,0).applyQuaternion(sim.q)
  fill.position.copy(sim.p).addScaledVector(forward,1.57).addScaledVector(up,.27)
  fill.target.position.copy(fill.position).addScaledVector(forward,6).addScaledVector(up,-1.23)
  fill.intensity=amount*16+[0,24,42][sim.model.pick?.lights??0]
  rain(time,sim.p);if(!car.fly)dust(dt,car,sim,height)
  if(!car.fly)tracks(dt,car,sim);air(time,sim)
 }
 return {menu,update}
}

// Three connected ribbed stems share one instanced geometry. Units are plant heights.
export function saguaro(){
 const xyz=[],colors=[],indices=[]
 function stem(profile){
  const steps=36
  const curve=new T.CatmullRomCurve3(profile.map(([x,y,r])=>new V(x,y,r)))
  const rows=profile.length*3
  for(let i=0;i<=rows;i++){
   const t=i/rows,c=curve.getPoint(t),d=curve.getTangent(t)
   const len=Math.hypot(d.x,d.y)
   for(let j=0;j<=steps;j++){
    const a=2*PI*j/steps,k=xyz.length/3
    const r=max(.0001,c.z)*(j%2?1:.89)
    xyz.push(c.x+r*cos(a)*d.y/len,c.y-r*cos(a)*d.x/len,r*sin(a))
    const light=(j%2?1.12:.61)*(.62+c.y*.56)
    colors.push(light,light,light*.87)
    if(i<rows&&j<steps)indices.push(k,k+steps+1,k+1,k+1,k+steps+1,k+steps+2)
   }
  }
 }
 stem([[0,-.14,.044],[0,.21,.055],[.008,.65,.056],[0,.94,.051],[0,.985,.031],[0,1,.0001]])
 for(const s of [-1,1]){
  const y=.39+s*.076
  stem([[0,y,.034],[s*.1,y,.036],[s*.148,y+.034,.037],[s*.17,y+.15,.041],[s*.165,y+.34,.038],[s*.165,y+.369,.024],[s*.165,y+.38,.001]])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
export function grassMaterial(){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{clock,storm})
  s.vertexShader='uniform float clock,storm;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=instanceMatrix[3].x*.52+instanceMatrix[3].z*.81;
    transformed.z+=position.y*position.y*(.22+.32*storm)*sin(clock*3.+phase);
  `)
 }
 return mat
}
export function bladeGeometry(){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-.57,0,0,.57,0,0,-.36,.6,.19,.36,.6,.19,0,1,.52],3))
 g.setAttribute('color',new T.Float32BufferAttribute([.22,.17,.14,.22,.17,.14,.95,.92,.81,.95,.92,.81,1.4,1.4,1.4],3))
 g.setIndex([0,1,2,1,3,2,2,3,4])
 g.computeVertexNormals()
 return g
}
