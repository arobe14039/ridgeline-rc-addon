import {flourAt} from './tabletop.js'
import * as T from './node_modules/three/build/three.module.js'
import {choice,setChoice} from './menu.js'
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
export const noise={value:turbulence()}
// Fine relief: 0 off, 1 near the vehicle, 2 twice as far.
export const rich={value:1}
// Share of the usual rain and dust particles.
export const density={value:1}
const storm={value:0},clock={value:0},burst={value:0},boltDir={value:new V()}
const sunward=new V(-.39,.2,-1).normalize()
function atmosphere(scene){
 const capture={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(288,36,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{noise,storm,clock,burst,boltDir,capture,rich,sunward:{value:sunward}},
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 dir;
 uniform sampler2D noise;
 uniform float storm,clock,burst,capture,rich;
 uniform vec3 boltDir,sunward;
 float clouds(vec2 uv){
   // Rotated octaves hide the lattice of the periodic texture.
   mat2 turn=mat2(.8,.6,-.6,.8);
   float a=texture2D(noise,uv).r*.64;
   uv=turn*uv*2.13+.31;a+=texture2D(noise,uv).r*.27;
   if(rich<.5)return a+.095;
   uv=turn*uv*2.31+vec2(.17,clock*.0008);a+=texture2D(noise,uv).r*.06;
   return a+.015;
 }
 void main(){
   vec3 d=normalize(dir),sun=sunward;
   float r=distance(d,sun);
   float y=smoothstep(.0,.45,d.y);
   vec3 c=mix(vec3(.82,.40,.29),mix(vec3(.50,.46,.62),vec3(.07,.21,.56),smoothstep(.10,.52,d.y)),smoothstep(.0,.24,d.y));
   c=mix(c,vec3(1.35,.62,.2),.55*exp(-2.6*r)*(1.-y));
   c=mix(c,mix(vec3(.38,.32,.31),vec3(.018,.04,.085),y),storm);
   vec2 uv=.15*d.xz/(max(0.,d.y)+.2)+vec2(.085+clock*.003,.47);
   float density=clouds(uv)+.19*storm;
   float mask=smoothstep(.50,.565,density)*smoothstep(.02,.2,d.y);
   float edge=clamp((density-clouds(uv+vec2(.006,.016)))*9.,0.,1.);
   vec3 shade=mix(vec3(.42,.30,.44),vec3(.029,.044,.079),storm);
   vec3 lit=mix(vec3(1.15,.72,.46),vec3(.39,.46,.58),storm);
   vec3 cloud=mix(lit,shade,smoothstep(.5,.74,density));
   cloud+=lit*edge*(1.-storm*.75);
   c=mix(c,cloud,mask);
   float streak=texture2D(noise,vec2(atan(d.x-sun.x,d.y-sun.y)*.79,.3+clock*.002)).r;
   float glow=(1.-.97*storm)*(1.-mask*.62);
   c+=vec3(1.,.56,.16)*glow*(exp(-r*4.)*(.45+streak*.69)+2.2*exp(-r*19.));
   c+=vec3(26.,18.,9.)*(1.-smoothstep(.026,.034,r))*(1.-mask*.8)*(1.-smoothstep(.35,.9,storm));
   c+=vec3(.42,.54,.94)*burst*exp(-4.5*distance(d,boltDir));
   // Reflection probes see sunlit ground below the horizon.
   if(capture>.5)c=mix(c,mix(vec3(.42,.2,.11),vec3(.05,.055,.07),storm),smoothstep(.03,-.06,d.y));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
 }))
 sky.renderOrder=-2;scene.add(sky)
 // Bake a new probe only when the weather has visibly moved on.
 let baked=-1,probe=null
 function reflect(bake){
   if(Math.abs(storm.value-baked)<.24&&!(baked!==storm.value&&(storm.value===0||storm.value===1)))return
   baked=storm.value
   const parent=sky.parent,position=sky.position.clone(),old=probe,flash=burst.value,room=new T.Scene()
   capture.value=1;burst.value=0;sky.position.set(0,0,0);room.add(sky)
   probe=bake(room)
   parent.add(sky);sky.position.copy(position);capture.value=0;burst.value=flash
   scene.environment=probe.texture;old?.dispose()
 }
 return {sky,reflect,stale(){baked=-1},dispose(){probe?.dispose();probe=null}}
}

// Red Rock's ground, from two drawn pictures (tools/draw-surfaces.py): level beds on
// the steep faces and sand with flat stones on the flats. Their alpha holds the height,
// so sand settles in the cracks first. The colors are here: six beds and three sands.
export function sandstone(cliff,gravel){
 const m=new T.MeshStandardMaterial({vertexColors:true})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{weatherNoise:noise,storm,rich,cliff:{value:cliff},gravel:{value:gravel}})
  s.vertexShader='varying vec3 stonePos,stoneNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stonePos=position;stoneNormal=normal;\n #ifdef USE_INSTANCING\n stonePos=(instanceMatrix*vec4(position,1.)).xyz;stoneNormal=mat3(instanceMatrix)*normal;\n #endif')
  // Low has simple lighting, and reads half as many pictures for each pixel.
  const lean=s.fragmentShader.includes('#define LAMBERT')
  s.fragmentShader=`${lean?'#define LEAN':''}
  uniform sampler2D weatherNoise,cliff,gravel;uniform float storm,rich;varying vec3 stonePos,stoneNormal;
  const mat2 turn=mat2(.8,.6,-.6,.8);
  // 8a4a38 a9643f c48a60 9b533b b56e4b d0a478
  const vec3 beds[6]=vec3[6](vec3(.254,.069,.040),vec3(.397,.127,.050),vec3(.552,.254,.117),vec3(.328,.087,.044),vec3(.462,.156,.070),vec3(.631,.371,.188));
  float grain(vec2 p){return texture2D(weatherNoise,p).r;}
  float stoneSide,stoneBend;
  // Beds lie level, with a slow sag.
  #ifdef LEAN
  vec4 cliffTone(vec3 p){return texture2D(cliff,vec2(mix(p.x-p.z*.23,p.z+p.x*.23,step(.5,stoneSide)),p.y+stoneBend)*.115);}
  #else
  vec4 cliffTone(vec3 p){return mix(texture2D(cliff,vec2(p.x-p.z*.23,p.y+stoneBend)*.115),texture2D(cliff,vec2(p.z+p.x*.23,p.y+stoneBend)*.115),stoneSide);}
  // Heights for the relief, at a set sharpness and from the nearer side only.
  float stoneLod;
  float cliffHigh(vec3 p){return textureLod(cliff,vec2(mix(p.x-p.z*.23,p.z+p.x*.23,step(.5,stoneSide)),p.y+stoneBend)*.115,max(stoneLod,2.)).a;}
  float gravelHigh(vec3 p){return textureLod(gravel,p.xz*.14,stoneLod).a;}
  #endif
  float ripples(vec3 p,float warp){return sin((p.x*.55+p.z)*7.5+warp*26.);}
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 stoneUp=normalize(stoneNormal),stoneFace=pow(abs(stoneUp),vec3(5.));
   stoneSide=stoneFace.x/(stoneFace.x+stoneFace.z+1e-5);
   float patchiness=grain(stonePos.xz*.051),broad=grain(turn*stonePos.xz*.017);
   stoneBend=(broad-.5)*5.;
   vec4 faceTone=cliffTone(stonePos),floorTone=texture2D(gravel,stonePos.xz*.14);
   #ifdef LEAN
   float wider=.2+.3*broad;
   #else
   float wider=texture2D(gravel,turn*stonePos.xz*.037).g;
   #endif
   float faceHigh=(faceTone.a-.4)/.6,floorHigh=(floorTone.a-.4)/.6;
   float flatness=smoothstep(.7,.95,stoneUp.y);
   float cover=smoothstep(-.12,.2,flatness*1.3-faceHigh*(1.-flatness*.5)-.06);
   float stoneHigh=mix(faceHigh,floorHigh,cover);
   float strata=grain(vec2(stonePos.x*.03+stonePos.z*.05,stonePos.y*.65+patchiness*.48));
   #ifdef LEAN
   float bed=smoothstep(.36,.62,strata);
   #else
   float bed=smoothstep(.36,.62,grain(vec2(stonePos.x*.011+stonePos.z*.016,stonePos.y*.29+patchiness*.3)));
   #endif
   float wet=storm*smoothstep(.18,.76,patchiness+.23*floorHigh);
   // Six beds of sandstone, one above the other in long waves, everywhere at the same heights.
   float layer=(stonePos.y+stoneBend*1.6+(patchiness-.5)*1.4)/1.55,within=fract(layer);int bedAt=int(mod(floor(layer),6.));
   vec3 bedColor=mix(beds[bedAt],beds[(bedAt+1)%6],smoothstep(.72,.98,within));
   // Far away the beds run together, so that the way in front reads first.
   bedColor=mix(bedColor,vec3(.40,.155,.075),.55*smoothstep(35.,120.,vViewPosition.z));
   vec3 faceColor=bedColor*(faceTone.rgb*3.1)*(.9+.2*bed)*vColor.g;
   // Sand in three tones, with broad soft edges between them. Redder beside the rock.
   vec3 sand=mix(vec3(.584,.254,.084),vec3(.723,.423,.174),smoothstep(.5,.62,broad));
   sand=mix(sand,vec3(.462,.138,.045),max(smoothstep(.56,.40,patchiness)*.55,vColor.r*.62)*(1.-vColor.b));
   vec3 floorColor=sand*(floorTone.rgb*3.1)*(.86+.44*wider)*vColor.g;
   diffuseColor.rgb=mix(faceColor,floorColor,cover)*.84*(1.-.43*wet);
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.97-.16*stoneHigh*(1.-cover),mix(.52,.3,cover*smoothstep(.45,.75,patchiness)),wet);')
  .replace('#include <normal_fragment_maps>',lean?'#include <normal_fragment_maps>':`#include <normal_fragment_maps>
   if(rich>.5){
     vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),stoneX=dFdx(stonePos),stoneY=dFdy(stonePos);
     float warp=textureLod(weatherNoise,stonePos.xz*.043,0.).r;
     if(vViewPosition.z<40.*rich){
       vec3 ax=stonePos+stoneX,ay=stonePos+stoneY;
       stoneLod=log2(130.*max(length(stoneX),length(stoneY)))-.4;
       float hx=0.,hy=0.;
       if(cover<.99){float h=cliffHigh(stonePos);hx+=(cliffHigh(ax)-h)*.62*(1.-cover);hy+=(cliffHigh(ay)-h)*.62*(1.-cover);}
       if(cover>.01){float h=gravelHigh(stonePos);hx+=(gravelHigh(ax)-h)*.16*cover;hy+=(gravelHigh(ay)-h)*.16*cover;}
       float blown=.011*cover*smoothstep(.42,.6,warp),here=ripples(stonePos,warp);
       hx+=(ripples(ax,warp)-here)*blown;hy+=(ripples(ay,warp)-here)*blown;
       vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
       vec3 slope=sign(det)*(hx*r1+hy*r2)/max(abs(det),1e-9)*(1.-smoothstep(16.*rich,40.*rich,vViewPosition.z))*(1.-.5*storm);
       normal=normalize(normal-slope/(1.+.8*length(slope)));
     }
   }`)
 }
 return m
}

// Jagged fluted rim, scree skirt and iron-rich horizontal bands.
// Specks of dust: soft and round, and never large just before the lens.
export function mote(material){
 material.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n gl_PointSize=min(gl_PointSize,7.);')
  s.fragmentShader=s.fragmentShader.replace('#include <map_particle_fragment>','#include <map_particle_fragment>\n diffuseColor.a*=smoothstep(1.,.3,length(gl_PointCoord*2.-1.));')
 }
 return material
}
export function mesaGeometry(){
 const g=new T.CylinderGeometry(1,1,1,48,26)
 const pos=g.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),t=pos.getY(i)+.5,a=Math.atan2(x,z)
  const ledge=sin(57*t)*.019+sin(102*t)*.014
  const f=.84+.1*cos(4*a)+.06*cos(11*a)+.056*sin(19*a)+ledge+1.12*(1-smooth(t,0,.49))-.09*smooth(t,.94,1)
  pos.setXYZ(i,x*f,t+.009*sin(5*a)*Math.hypot(x,z),z*f)
  // The same six beds as the ground, thick and thin by turns.
  const c=new T.Color([0x8a4a38,0xa9643f,0xc48a60,0x9b533b,0xb56e4b,0xd0a478][Math.floor(11*t+.6*sin(17*t)+.35*sin(3*a)+20)%6]),tone=1+.06*sin(11*a)
  colors.push(c.r*tone,c.g*tone,c.b*tone)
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
 const strike=()=>branch(new V(0,30,0),37,random()*.26-.13,.094,true)
 // One from the start, so that the loading screen gets it ready.
 strike();bolts.visible=false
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
   strike()
  }
  material.opacity=min(1,flash*2)
  halo.opacity=flash*.24
 }
}

// Fixed particle pool in world space. Fading billboards stay behind the truck.
function spray(scene,{sunlit=[.94,.53,.24],wet=[.45,.54,.65],alpha=.67}={},emit=null){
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
  gl_FragColor=vec4(mix(vec3(${sunlit}),vec3(${wet}),storm)*(.72+.5*cloud),a*${alpha.toFixed(2)});
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
 const points=new T.Points(geo,mat);points.frustumCulled=false;scene.add(points)
 const v=new V()
 let cursor=0,budget=0,air=0,fall=0,burst=0
 return (dt,car,sim,scale)=>{
  mat.uniforms.scale.value=scale
  // A landing kicks up a ring of dust, more after a longer fall.
  if(!car||car.fly)air=fall=0
  else if(sim.wheels.every(w=>!w.load)){air+=dt;fall=-sim.v.y}
  else{if(air>.14&&fall>1.3)burst=Math.floor(min(44,8+fall*6));air=fall=0}
  for(let i=0;i<count;i++)if(life.array[i]>0){
    life.array[i]-=dt*(emit?1.25:.71+storm.value)
    for(let j=0;j<3;j++)xyz.array[3*i+j]+=speed[3*i+j]*dt
  }
  budget+=(!car?0:emit?emit(sim):min(115,Math.abs(sim.drive)*35))*dt
  while(budget>=1||burst>0){
   const ring=burst>0
   if(ring)burst--;else budget--
   const k=Math.floor(random()*4)
   if(!ring&&(!sim.wheels[k].load||emit&&sim.wheels[k].slip<1))continue
   const i=cursor++%count
   car.wheels[k].mount.getWorldPosition(v)
   v.y-=sim.model.radius-.06
   xyz.setXYZ(i,v.x+(random()-.5)*.2,v.y,v.z+(random()-.5)*.2)
   life.setX(i,1)
   speed[i*3]=.43+random()*.48-sim.v.x*.22
   speed[i*3+1]=.22+random()*.55
   speed[i*3+2]=(random()-.5)*.72-sim.v.z*.22
   if(ring){
    const a=random()*2*Math.PI,out=.9+random()*1.5
    speed[i*3]=Math.cos(a)*out+sim.v.x*.3;speed[i*3+1]=.15+random()*.5;speed[i*3+2]=Math.sin(a)*out+sim.v.z*.3
   }
  }
  xyz.needsUpdate=life.needsUpdate=true
 }
}

function precipitation(scene){
 const most=4400,geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(most*6),3)
 const droplets=Float32Array.from({length:most*3},random)
 geo.setAttribute('position',pos)
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc6dcf2,transparent:true,depthWrite:false}))
 rain.frustumCulled=false;scene.add(rain)
 return (time,center)=>{
  rain.visible=storm.value>.28
  if(!rain.visible)return
  const n=Math.floor(2200*density.value)
  geo.setDrawRange(0,n*2)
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
// free: places that show tracks of their own.
function wheelMarks(scene,slipOnly=false,color=[.042,.018,.011],free=null){
 const count=680,points=new T.BufferAttribute(new Float32Array(count*18),3)
 const opacity=new T.BufferAttribute(new Float32Array(count*6),1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',points);geo.setAttribute('opacity',opacity)
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,
  vertexShader:`attribute float opacity;varying float shade;
  void main(){shade=opacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float shade;
  void main(){gl_FragColor=vec4(${color},shade);
  #include <colorspace_fragment>
  }`})
 const stamps=new T.Mesh(geo,material)
 stamps.frustumCulled=false;scene.add(stamps)
 const last=Array.from({length:4},()=>new V(0,-100,0))
 const v=new V(),ttl=new Float32Array(count),depth=new Float32Array(count).fill(1)
 let index=0
 const order=[[-1,-1],[1,-1],[-1,1],[1,-1],[1,1],[-1,1]]
 return (dt,car,sim)=>{
  for(let i=0;i<count;i++)if(ttl[i]>0){
   ttl[i]-=dt*(1+storm.value*3)
   opacity.array.fill(depth[i]*(slipOnly?.42:.28)*smooth(ttl[i],0,5),6*i,6*i+6)
  }
  if(!car)for(const p of last)p.y=-100
  else car.wheels.forEach(({mount},i)=>{
   mount.getWorldPosition(v)
   const prev=last[i],length=Math.hypot(v.x-prev.x,v.z-prev.z)
   if(!sim.wheels[i].load||prev.y<-50||length>.9){prev.copy(v);return}
   if(length<.1)return
   const dx=(v.x-prev.x)/length,dz=(v.z-prev.z)/length
   const strength=slipOnly?smooth(sim.wheels[i].slip,.8,3.6):1
   if(strength<.03||free?.(v.x,v.z)){prev.copy(v);return}
   const steps=Math.ceil(length/.15)
   for(let k=0;k<steps;k++){
    const slot=index++%count
    ttl[slot]=14;depth[slot]=strength
    order.forEach(([s,t],j)=>{
     const offset=length*(k+.5+(slipOnly?.5:.41)*t)/steps+(slipOnly?0:s*.012)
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
 const most=1120,geometry=new T.BufferGeometry()
 const data=new T.BufferAttribute(new Float32Array(3*most),3)
 const offset=Float32Array.from({length:most*3},random)
 geometry.setAttribute('position',data)
 const points=new T.Points(geometry,mote(new T.PointsMaterial({color:0xffdb85,size:.022,
  blending:T.AdditiveBlending,depthWrite:false,transparent:true})))
 points.frustumCulled=false;scene.add(points)
 return (time,sim)=>{
  const wet=storm.value>.5,n=Math.floor(560*density.value)
  geometry.setDrawRange(0,n)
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
 const {sky,reflect,stale,dispose}=atmosphere(scene),strike=lightning(scene),rain=precipitation(scene),dust=spray(scene)
 const tracks=wheelMarks(scene),air=airParticles(scene)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let mode=0,flashes=!reduced
 const names=['Dynamic','Sunset','Storm']
 try{
   mode=max(0,names.indexOf(localStorage.weather))
   flashes=!reduced&&localStorage.lightning!=='off'
 }catch{}
 function menu(container){
  const buttons=[
   choice('Weather','',by=>{mode=(mode+by+3)%3;labels();try{localStorage.weather=names[mode]}catch{}},{turns:true}),
   choice('Lightning','',()=>{flashes=!flashes;labels();try{localStorage.lightning=flashes?'on':'off'}catch{}})]
  function labels(){
   setChoice(buttons[0],names[mode])
   setChoice(buttons[1],flashes?'On':'Off')
  }
  labels();container.append(...buttons)
 }
 const sunset=new T.Color(0xc88f88),rainFog=new T.Color(0x7888a1)
 const warm=new T.Color(0xffd2a0),cool=new T.Color(0xb0b2ff)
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
  scene.fog.density=.0078+.0162*amount
  ambient.color.copy(cool).lerp(rainFog,amount*.4)
  ambient.intensity=.62-.04*amount+burst.value*.82
  scene.environmentIntensity=.66+.64*amount
  sun.color.copy(warm).lerp(cool,amount)
  sun.intensity=3.9-3.2*amount+burst.value*1.56
  sun.position.set(sim.p.x-13,sim.p.y+11.5+1.5*sin(time*.05236),sim.p.z-29)
  forward.set(0,0,-1).applyQuaternion(sim.q);up.set(0,1,0).applyQuaternion(sim.q)
  fill.position.copy(sim.p).addScaledVector(forward,1.57).addScaledVector(up,.27)
  fill.target.position.copy(fill.position).addScaledVector(forward,6).addScaledVector(up,-1.23)
  fill.intensity=amount*16+[0,24,42][sim.model.pick?.lights??0]
  rain(time,sim.p);if(!car.fly)dust(dt,car,sim,height)
  if(!car.fly)tracks(dt,car,sim);air(time,sim)
 }
 return {menu,update,reflect,stale,dispose,direction:sunward,get storm(){return storm.value}}
}

// Indoor courses: rubber on hard corners, plus flour, lint or tire smoke.
export function tireEffects(scene,course){
 const [sunlit,color,alpha]=[null,[[.95,.78,.55],[.07,.03,.02],.42],[[.86,.84,.82],[.05,.03,.04],.3],[[.8,.84,.88],[.01,.012,.015],.42],[[.62,.46,.3],[.05,.03,.015],.45],[[.98,.97,.94],[.02,.018,.02],.4],[[.62,.46,.3],[.05,.03,.015],.45],[[.94,.53,.24],[.06,.03,.015],.5],[[.98,.93,.86],[.04,.025,.03],.35]][course]
 const puff=spray(scene,{sunlit,wet:sunlit,alpha},sim=>sim.wheels.reduce((n,w)=>n+(w.load?min(26,max(0,w.slip-1)*11):0),0))
 const marks=wheelMarks(scene,true,color,course===1?flourAt:null)
 return (dt,car,sim,scale)=>{puff(dt,car,sim,scale);marks(dt,car,sim)}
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
