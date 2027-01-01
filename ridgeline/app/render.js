// High and Ultra image pipeline: linear HDR scene, contact shading, miniature
// depth of field, bloom and one film curve shared with Low and Medium.
import * as T from './node_modules/three/build/three.module.js'

// Half of the curve acts on the brightest channel, which keeps toy colors from
// drifting towards yellow as they get bright.
const filmic=`vec3 filmCurve(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 filmic(vec3 c){
 vec3 x=max(vec3(0.),c)*.66;
 float peak=max(max(x.r,x.g),max(x.b,.0001));
 return mix(filmCurve(x),x/peak*filmCurve(vec3(peak)),.55);
}`
// Direct-to-screen rendering (Low, Medium, garage) uses the curve inside materials.
const original='vec3 CustomToneMapping( vec3 color ) { return color; }'
if(!T.ShaderChunk.tonemapping_pars_fragment.includes(original))console.warn('Film curve unavailable in this three.js build')
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(original,
 filmic+'\nvec3 CustomToneMapping( vec3 color ) { return filmic( toneMappingExposure * color ); }')

const vertexShader='varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}'
const common=`
varying vec2 tex;
uniform vec2 nearFar;
float linearDepth(float z){return nearFar.x*nearFar.y/mix(nearFar.y,nearFar.x,z);}
float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`
// Blur radius in full-resolution pixels, only behind the vehicle. What stands in
// front of it stays sharp: blurred edges let the view through and look like glass.
const lens=`
uniform float focus,aperture;
float blurAt(float d){
 float back=focus*1.22+.7;
 return d>back?aperture*(1.-back/d):0.;
}
`
export function createPipeline(gl,cam){
 const has=name=>gl.extensions.has(name)
 const type=has('EXT_color_buffer_float')||has('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType
 const buffer=(options={})=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,...options})
 const target=buffer({depthBuffer:true,samples:Math.min(4,gl.capabilities.maxSamples),depthTexture:new T.DepthTexture(1,1)})
 const occlusion=buffer(),smoothed=buffer(),half=buffer(),bokeh=buffer()
 const levels=Array.from({length:5},()=>buffer())
 const nearFar={value:new T.Vector2(cam.near,cam.far)},focus={value:4},aperture={value:0},glowing={value:1}
 const texture=t=>({value:t.texture}),vec=()=>({value:new T.Vector2()})
 const camera=new T.Camera(),plane=new T.PlaneGeometry(2,2)
 const passes=[]
 function pass(fragmentShader,uniforms,options={}){
   const quad=new T.Mesh(plane,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,defines:{},...options}))
   quad.frustumCulled=false;passes.push(quad)
   return quad
 }
 const draw=(quad,out)=>{gl.setRenderTarget(out);gl.render(quad,camera)}
 // Half resolution obscurance from reconstructed positions, then a depth-aware blur.
 const shading=pass(common+`
 uniform sampler2D depthMap;uniform vec2 size,extent;
 vec3 at(vec2 uv){float d=linearDepth(texture2D(depthMap,uv).r);return vec3((uv*2.-1.)*extent*d,-d);}
 void main(){
   vec3 p=at(tex);
   if(-p.z>42.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
   vec2 px=1./size;
   vec3 l=p-at(tex-vec2(px.x,0.)),r=at(tex+vec2(px.x,0.))-p,b=p-at(tex-vec2(0.,px.y)),t=at(tex+vec2(0.,px.y))-p;
   vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
   float spin=dither(gl_FragCoord.xy)*6.2832,sum=0.,radius=.52+.012*-p.z;
   vec2 reach=radius/(extent*2.*-p.z);
   for(int i=0;i<TAPS;i++){
     float k=(float(i)+.6)/float(TAPS),a=spin+float(i)*2.39996;
     vec3 v=at(tex+vec2(cos(a),sin(a))*reach*k)-p;
     float d2=dot(v,v);
     float f=max(0.,1.-d2/(radius*radius));
     sum+=f*f*max(0.,dot(v,n)-.006*-p.z*.35-.004)/(sqrt(d2)+.006);
   }
   gl_FragColor=vec4(clamp(1.-sum*3.2/float(TAPS),.12,1.),-p.z,0.,1.);
 }`,{depthMap:{value:target.depthTexture},size:vec(),extent:vec(),nearFar})
 const soften=pass(common+`
 uniform sampler2D source;uniform vec2 size;
 void main(){
   float d=texture2D(source,tex).g,sum=0.,weight=0.;
   for(int y=0;y<4;y++)for(int x=0;x<4;x++){
     vec2 s=texture2D(source,tex+(vec2(float(x),float(y))-1.5)/size).rg;
     float w=max(.0001,1.-abs(s.g-d)/(.03*d+.02));
     sum+=s.r*w;weight+=w;
   }
   gl_FragColor=vec4(sum/weight,d,0.,1.);
 }`,{source:texture(occlusion),size:vec(),nearFar})
 const prefilter=pass(common+lens+`
 uniform sampler2D photo,depthMap,shade;uniform vec2 size;
 void main(){
   vec3 sum=vec3(0.);float weight=0.;
   for(int i=0;i<4;i++){
     vec3 c=min(texture2D(photo,tex+(vec2(float(i%2),float(i/2))-.5)/size).rgb,vec3(4.));
     float w=1./(1.+max(c.r,max(c.g,c.b)));
     sum+=c*w;weight+=w;
   }
   gl_FragColor=vec4(sum/weight*texture2D(shade,tex).r,blurAt(linearDepth(texture2D(depthMap,tex).r)));
 }`,{photo:texture(target),depthMap:{value:target.depthTexture},shade:texture(smoothed),size:vec(),nearFar,focus,aperture})
 // Disc gather. Sharp pixels never bleed outwards.
 const gather=pass(common+`
 uniform sampler2D source;uniform vec2 size;uniform float aperture;
 void main(){
   vec4 mid=texture2D(source,tex);
   vec3 sum=mid.rgb;float weight=1.,spin=dither(gl_FragCoord.xy)*6.2832;
   for(int i=0;i<TAPS;i++){
     float k=sqrt((float(i)+.7)/float(TAPS)),a=spin*.35+float(i)*2.39996,r=aperture*k;
     vec4 s=texture2D(source,tex+vec2(cos(a),sin(a))*r/size);
     float c=min(s.a,mid.a*1.6);
     float w=smoothstep(r-.8,r+.8,c);
     sum+=mix(sum/weight,s.rgb,w);weight+=1.;
   }
   gl_FragColor=vec4(sum/weight,smoothstep(.5,1.9,mid.a));
 }`,{source:texture(half),size:vec(),aperture,nearFar})
 const shrink=pass(`varying vec2 tex;uniform sampler2D source;uniform vec2 size;uniform float knee;
 void main(){
   vec3 c=texture2D(source,tex).rgb*.25;
   for(int i=0;i<4;i++){
     vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)/size;
     c+=texture2D(source,tex+o).rgb*.1875;
   }
   float l=max(c.r,max(c.g,c.b));
   c*=mix(1.,smoothstep(.75,2.1,l),knee);
   gl_FragColor=vec4(c,1.);
 }`,{source:{value:null},size:vec(),knee:{value:0}})
 const grow=pass(`varying vec2 tex;uniform sampler2D source;uniform vec2 size;
 void main(){
   vec3 c=vec3(0.);
   for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)
     c+=texture2D(source,tex+vec2(float(x),float(y))/size).rgb*float((2-abs(x))*(2-abs(y)))/16.;
   gl_FragColor=vec4(c*.82,1.);
 }`,{source:{value:null},size:vec()},{blending:T.AdditiveBlending,transparent:true})
 const develop=pass(common+lens+filmic+`
 uniform sampler2D photo,depthMap,shade,blurred,glow;uniform float glowing;
 uniform vec2 size,sun;uniform float exposure,rays,aspect;uniform vec3 rayTint;
 void main(){
   float depth=linearDepth(texture2D(depthMap,tex).r);
   vec3 c=texture2D(photo,tex).rgb*texture2D(shade,tex).r;
   if(aperture>.2){vec4 b=texture2D(blurred,tex);c=mix(c,b.rgb,b.a);}
   c+=texture2D(glow,tex).rgb*.1*glowing;
   // Dusty shafts: march the bloom buffer towards the sun.
   if(rays>.01){
     vec2 ray=(sun-tex)*.8;float jitter=dither(gl_FragCoord.xy);vec3 shaft=vec3(0.);
     for(int i=0;i<TAPS;i++)shaft+=texture2D(glow,tex+ray*(float(i)+jitter)/float(TAPS)).rgb;
     float reach=exp(-1.7*length((sun-tex)*vec2(aspect,1.)));
     c+=rayTint*shaft/float(TAPS)*rays*reach;
   }
   vec2 q=(tex-.5)*vec2(min(aspect,1.8)/1.6,1.);
   c*=exposure*(1.-.46*dot(q,q));
   c=filmic(c);
   // Cool shadows, warm highlights.
   float l=dot(c,vec3(.2126,.7152,.0722));
   c+=mix(vec3(-.005,.001,.010),vec3(.010,.002,-.010),smoothstep(.05,.7,l))*(1.-l);
   gl_FragColor=vec4(clamp(c,0.,1.),1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(dither(gl_FragCoord.xy+17.)-.5)/255.;
 }`,{photo:texture(target),depthMap:{value:target.depthTexture},shade:texture(smoothed),blurred:texture(bokeh),glow:texture(levels[0]),glowing,
  size:vec(),sun:vec(),exposure:{value:1},rays:{value:0},aspect:{value:1},rayTint:{value:new T.Color()},nearFar,focus,aperture})
 const size=new T.Vector2(),halfSize=new T.Vector2(),sunPoint=new T.Vector3()
 function resize(){
   gl.getDrawingBufferSize(size)
   if(target.width===size.x&&target.height===size.y)return
   target.setSize(size.x,size.y)
   halfSize.set(Math.max(1,size.x>>1),Math.max(1,size.y>>1))
   for(const t of [occlusion,smoothed,half,bokeh])t.setSize(halfSize.x,halfSize.y)
   levels.forEach((t,i)=>t.setSize(Math.max(1,halfSize.x>>i+1),Math.max(1,halfSize.y>>i+1)))
 }
 // look: {distance, blur (px at 800 lines), sun?: direction, rays?, tint?}
 function render(scene,{distance,blur,sun,rays=0,tint}){
   resize()
   nearFar.value.y=cam.far;focus.value=distance;aperture.value=api.fx.focus===false?0:blur*size.y/800
   glowing.value=api.fx.glow===false?0:1
   gl.setRenderTarget(target);gl.render(scene,cam)
   shading.material.uniforms.size.value.copy(halfSize)
   const tan=Math.tan(cam.fov*Math.PI/360)
   shading.material.uniforms.extent.value.set(tan*cam.aspect,tan)
   draw(shading,occlusion)
   soften.material.uniforms.size.value.copy(halfSize);draw(soften,smoothed)
   prefilter.material.uniforms.size.value.copy(size);draw(prefilter,half)
   if(aperture.value>.2){gather.material.uniforms.size.value.copy(size);draw(gather,bokeh)}
   let from=half
   levels.forEach((to,i)=>{
     const u=shrink.material.uniforms
     u.source.value=from.texture;u.size.value.set(from.width,from.height);u.knee.value=i?0:1
     draw(shrink,to);from=to
   })
   const clear=gl.autoClear;gl.autoClear=false
   for(let i=levels.length-1;i>0;i--){
     const u=grow.material.uniforms
     u.source.value=levels[i].texture;u.size.value.set(levels[i].width,levels[i].height)
     draw(grow,levels[i-1])
   }
   gl.autoClear=clear
   const u=develop.material.uniforms
   u.size.value.copy(size);u.exposure.value=gl.toneMappingExposure;u.aspect.value=size.x/size.y
   u.rays.value=0
   if(sun&&rays>.01){
     sunPoint.copy(sun).transformDirection(cam.matrixWorldInverse)
     const facing=T.MathUtils.smoothstep(-sunPoint.z,.25,.6)
     if(facing>0){
       u.sun.value.set(.5-.5*sunPoint.x/(sunPoint.z*tan*cam.aspect),.5-.5*sunPoint.y/(sunPoint.z*tan))
       u.rays.value=rays*facing;u.rayTint.value.copy(tint)
     }
   }
   draw(develop,null)
 }
 function sampling({occlusion,bokeh,shafts}){
   for(const [quad,n] of [[shading,occlusion],[gather,bokeh],[develop,shafts]]){
     if(quad.material.defines.TAPS===n)continue
     quad.material.defines.TAPS=n;quad.material.needsUpdate=true
   }
 }
 function release(){
   for(const t of [target,occlusion,smoothed,half,bokeh,...levels])t.setSize(1,1)
 }
 // Compile against the HDR target: its output encoding differs from the screen.
 function compile(scene){
   gl.setRenderTarget(target)
   const jobs=[gl.compileAsync(scene,cam)]
   for(const quad of passes)if(quad!==develop)jobs.push(gl.compileAsync(quad,camera))
   gl.setRenderTarget(null)
   jobs.push(gl.compileAsync(develop,camera))
   return Promise.all(jobs)
 }
 sampling({occlusion:10,bokeh:20,shafts:14})
 const api={target,render,release,compile,sampling,
  // Switched off in the settings: {focus:false} the blurred distance, {glow:false} the glow of bright things.
  fx:{}}
 return api
}
