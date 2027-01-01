// World-space surface detail for static scenery. Real RC courses have grain at
// the size of a tire block, which printed canvas textures can't resolve.
import * as T from './node_modules/three/build/three.module.js'
import {noise,rich} from './weather.js'
import {boards,road} from './roomsurface.js'
// scale: features per unit, tone: color variation, bump: relief, gloss: roughness variation.
// vary: no two places alike, for wide open surfaces. Without it the noise
// repeats every few units, which shows as rows of the same blotch.
export function grain(material,{scale=1.4,tone=.16,bump=.02,gloss=.2,vary=false}={}){
 const values=[scale,tone,bump,gloss].map(n=>n.toFixed(4))
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{grainNoise:noise,rich})
   s.vertexShader='varying vec3 grainPos,grainNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    grainPos=(modelMatrix*vec4(position,1.)).xyz;grainNormal=mat3(modelMatrix)*normal;`)
   s.fragmentShader=`uniform sampler2D grainNoise;uniform float rich;varying vec3 grainPos,grainNormal;float grainValue=.5;
   vec2 grainUv(){vec3 a=abs(grainNormal);return a.y>.5*max(a.x,a.z)?grainPos.xz:a.x>a.z?grainPos.zy:grainPos.xy;}
   ${vary?`
   // Two shifted copies, chosen by slow noise and blended where that changes.
   vec4 grainPick;
   void grainPlace(vec2 p){
    float k=textureLod(grainNoise,p*.061,2.).r*14.,i=floor(k);
    grainPick=vec4(i,i+1.,smoothstep(.25,.75,k-i),0.);
   }
   vec2 grainShift(float i){return fract(sin(vec2(i*12.9898,i*78.233))*43.7585);}
   float grainOne(vec2 q,vec2 x,vec2 y){
    return mix(textureGrad(grainNoise,q+grainShift(grainPick.x),x,y).r,textureGrad(grainNoise,q+grainShift(grainPick.y),x,y).r,grainPick.z);
   }
   float grainNear(vec2 p,vec2 x,vec2 y){
    const mat2 turn=mat2(.8,.6,-.6,.8);const float a=${values[0]}*.13,b=${values[0]}*.57;
    return grainOne(p*a,x*a,y*a)*.4+grainOne(turn*p*b,turn*x*b,turn*y*b)*.6;
   }`:`float grainAt(vec2 p){return texture2D(grainNoise,p*${values[0]}*.13).r*.4+texture2D(grainNoise,mat2(.8,.6,-.6,.8)*p*${values[0]}*.57).r*.6;}
   // Explicit gradients keep the lookups stable inside branches.
   float grainNear(vec2 p,vec2 x,vec2 y){
    const mat2 turn=mat2(.8,.6,-.6,.8);const float a=${values[0]}*.13,b=${values[0]}*.57;
    return textureGrad(grainNoise,p*a,x*a,y*a).r*.4+textureGrad(grainNoise,turn*p*b,turn*x*b,turn*y*b).r*.6;
   }`}
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 grainP=grainUv(),grainX=dFdx(grainP),grainY=dFdy(grainP);
    ${vary?'if(rich>.5){grainPlace(grainP);grainValue=grainNear(grainP,grainX,grainY);}':'if(rich>.5)grainValue=grainAt(grainP);'}
    diffuseColor.rgb*=1.+min(rich,1.)*(grainValue-.5)*2.*${values[1]};`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+(grainValue-.5)*${values[3]},.04,1.);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    // Derivatives are undefined inside the distance branch: GPUs drew its edge as a line.
    vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
    if(rich>.5&&vViewPosition.z<16.*rich){
      float hx=grainNear(grainP+grainX,grainX,grainY)-grainValue,hy=grainNear(grainP+grainY,grainX,grainY)-grainValue;
      vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
      float fade=1.-smoothstep(9.*rich,16.*rich,vViewPosition.z);
      vec3 slope=sign(det)*(hx*r1+hy*r2)*${values[2]}*fade;
      normal=normalize(normal-slope/max(abs(det),1e-9));
    }`)
 }
 material.customProgramCacheKey=()=>'grain'+values+vary
 return material
}
// Without reflections greens come out harsher. Calms them on Low.
export const SOFT=(part,light=1)=>`#ifdef LAMBERT
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb*vec3(1.06,.94,1.1),.82)*${light.toFixed(2)},${part});
#endif`
// Lays a grained wood in planks: each its own tone and its own piece of the
// picture, with a dark seam between. For tops that lie flat, grain along z.
// width, long: size of a plank.
export function planks(material,{width=5,long=46,tone=.2}={}){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey(),n=v=>v.toFixed(3)
 material.onBeforeCompile=(s,gl)=>{
   before.call(material,s,gl)
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec2 plankAt=vec2(grainPos.x/${n(width)},grainPos.z/${n(long)});float plankRow=floor(plankAt.x);plankAt.y+=fract(sin(plankRow*12.9898)*43758.5453);
    vec2 plankId=vec2(plankRow,floor(plankAt.y)),plankIn=abs(fract(plankAt)-.5)*vec2(${n(width)},${n(long)}),plankPx=fwidth(grainPos.xz)+.0001;
    float plankDice=fract(sin(dot(plankId,vec2(127.1,311.7)))*43758.5453);
    vec4 plankWood=textureGrad(map,vMapUv+vec2(plankDice*3.7,plankDice*7.3),dFdx(vMapUv),dFdy(vMapUv));
    vec2 plankGap=smoothstep(vec2(${n(width/2)},${n(long/2)})-.05-plankPx,vec2(${n(width/2)},${n(long/2)})-.02,plankIn)*min(vec2(1.),.12/plankPx);
    diffuseColor*=plankWood;diffuseColor.rgb*=1.+${n(tone)}*(plankDice*2.-1.)*vec3(1.,1.04,1.1);diffuseColor.rgb*=1.-.62*max(plankGap.x,plankGap.y);`)
 }
 material.customProgramCacheKey=()=>'planks'+[width,long,tone]+key
 return material
}
// What the Unreal version adds for a car's height, in its own words (roomsurface.js): `boards` on planks, `road` on the
// printed road. Only where fine relief is on. Unreal counts in centimetres with z up; grained materials only.
const closer=(material,name,top,ask,color)=>{
 const before=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.onBeforeCompile=(s,gl)=>{
   before.call(material,s,gl)
   s.fragmentShader=s.fragmentShader.replace('void main() {',()=>top+'void main() {').replace('#include <color_fragment>',()=>`#include <color_fragment>
    vec4 close=vec4(0.);{vec3 P=grainPos.xzy*100.,Px=dFdx(P),Py=dFdy(P);if(rich>.5&&vViewPosition.z<60.){close=${ask};${color}}}`)
    .replace('#include <roughnessmap_fragment>',()=>`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+${name==='road'?'.10-close.z*.30':'close.w'},.05,1.);`)
    .replace('#include <normal_fragment_maps>',()=>`#include <normal_fragment_maps>
    {vec3 slope=(viewMatrix*vec4(close.x,0.,close.y,0.)).xyz;slope-=dot(slope,normal)*normal;normal=normalize(normal-slope*min(1.,1.5/max(length(slope),.001)));}`)
 }
 material.customProgramCacheKey=()=>name+key
 return material
}
export const nearBoards=(material,width=5,long=46,wear=1)=>closer(material,'boards'+[width,long,wear],boards,`boards(P,Px,Py,grainNormal.xzy,${width.toFixed(2)},${long.toFixed(2)},${wear.toFixed(2)})`,
 'diffuseColor.rgb*=1.+close.z*(close.z<0.?vec3(.85,1.,1.2):vec3(.9,1.,1.05));')
export const nearRoad=material=>closer(material,'road',road,'road(P,Px,Py,grainNormal.xzy,vMapUv)','diffuseColor.rgb=roadColor(diffuseColor.rgb,close);')
// Warm circles of lamp light on a grained surface, for lamps that hang too high
// to be worth a light source. spots: [x, z, radius].
export function pools(material,spots,{color=[1.,.56,.2],strength=.9}={}){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey(),n=v=>v.toFixed(3)
 material.onBeforeCompile=(s,gl)=>{
   before.call(material,s,gl)
   s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    float poolLight=0.;${spots.map(([x,z,r])=>`{float d=length(grainPos.xz-vec2(${n(x)},${n(z)}))/${n(r)};poolLight+=smoothstep(1.05,.55,d)*(1.-.45*d*d);}`).join('')}
    reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(${color.map(n)})*poolLight*${n(strength)};`)
 }
 material.customProgramCacheKey=()=>'pools'+spots+color+strength+key
 return material
}
// A photographed surface over a tinted material. The picture is evened out, so
// the material's own color decides the tint; its alpha holds the height.
// scale: repeats per unit, depth: relief. uv: follow the shape's own mapping.
// lawn: a second picture for ground that is painted green.
export function photo(material,{map,scale=.16,depth=.1,uv=false,lawn=null}){
 const flat=!!lawn,n=v=>v.toFixed(4)
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{photoMap:{value:map},lawnMap:{value:lawn},rich})
   s.vertexShader='varying vec3 photoPos,photoNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    ${uv?'photoPos=vec3(uv,0.)':`photoPos=(modelMatrix*vec4(position,1.)).xyz*${n(scale)}`};photoNormal=mat3(modelMatrix)*normal;`)
   const pick=(call)=>uv||flat?call('photoMap',uv?'xy':'xz'):`${call('photoMap','zy')}*w.x+${call('photoMap','xz')}*w.y+${call('photoMap','xy')}*w.z`
   s.fragmentShader=`uniform sampler2D photoMap${flat?',lawnMap':''};uniform float rich;varying vec3 photoPos,photoNormal;float photoHigh=.5,photoLawn=0.;
   vec4 photoAt(vec3 p,vec3 x,vec3 y,vec3 w){
    vec4 c=${pick((t,a)=>`textureGrad(${t},p.${a},x.${a},y.${a})`)};
    // Banks are too steep for a picture laid from above.
    ${flat?'if(w.y<.97){vec4 bank=mix(textureGrad(photoMap,p.xy,x.xy,y.xy),textureGrad(photoMap,p.zy,x.zy,y.zy),w.x/(w.x+w.z+1e-6));c=mix(bank,c,smoothstep(.1,.9,w.y));}':''}
    ${flat?'c=mix(c,textureGrad(lawnMap,p.xz*1.3,x.xz*1.3,y.xz*1.3),photoLawn);':''}
    return c;
   }
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 photoX=dFdx(photoPos),photoY=dFdy(photoPos),photoW=pow(abs(photoNormal),vec3(6.));photoW/=photoW.x+photoW.y+photoW.z+1e-6;
    ${flat?'photoLawn=smoothstep(1.05,1.6,vColor.g/max(vColor.r,.001));':''}
    vec4 photoTone=photoAt(photoPos,photoX,photoY,photoW);
    photoHigh=(photoTone.a-.4)/.6;
    ${flat?'photoTone.rgb=mix(photoTone.rgb,vec3(.32),.75*smoothstep(12.,70.,vViewPosition.z));':''}
    diffuseColor.rgb*=photoTone.rgb*3.125*(.72+.5*photoHigh);
    ${flat?SOFT('photoLawn'):''}`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+(.5-photoHigh)*.24,.04,1.);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    if(rich>.5&&vViewPosition.z<26.*rich){
      // Up close a pixel is far smaller than one of the picture's, and steps
      // that small only show its 256 levels as terraces. Reach further then.
      float reach=max(1.,3./(float(textureSize(photoMap,0).x)*max(length(photoX),length(photoY))+1e-6));
      float hx=(photoAt(photoPos+photoX*reach,photoX,photoY,photoW).a-photoTone.a)/(.6*reach),hy=(photoAt(photoPos+photoY*reach,photoX,photoY,photoW).a-photoTone.a)/(.6*reach);
      vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
      float fade=1.-smoothstep(14.*rich,26.*rich,vViewPosition.z);
      normal=normalize(normal-sign(det)*(hx*r1+hy*r2)*${n(depth)}*fade/max(abs(det),1e-9));
    }`)
 }
 material.customProgramCacheKey=()=>'photo'+[scale,depth,uv,flat]
 return material
}
