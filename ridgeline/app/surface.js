// World-space surface detail for static scenery. Real RC courses have grain at
// the size of a tire block, which printed canvas textures can't resolve.
import * as T from './node_modules/three/build/three.module.js'
import {noise,rich} from './weather.js'
// scale: features per unit, tone: color variation, bump: relief, gloss: roughness variation.
export function grain(material,{scale=1.4,tone=.16,bump=.02,gloss=.2}={}){
 const values=[scale,tone,bump,gloss].map(n=>n.toFixed(4))
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{grainNoise:noise,rich})
   s.vertexShader='varying vec3 grainPos,grainNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    grainPos=(modelMatrix*vec4(position,1.)).xyz;grainNormal=mat3(modelMatrix)*normal;`)
   s.fragmentShader=`uniform sampler2D grainNoise;uniform float rich;varying vec3 grainPos,grainNormal;float grainValue=.5;
   vec2 grainUv(){vec3 a=abs(grainNormal);return a.y>.5*max(a.x,a.z)?grainPos.xz:a.x>a.z?grainPos.zy:grainPos.xy;}
   float grainAt(vec2 p){return texture2D(grainNoise,p*${values[0]}*.13).r*.4+texture2D(grainNoise,mat2(.8,.6,-.6,.8)*p*${values[0]}*.57).r*.6;}
   // Explicit gradients keep the lookups stable inside branches.
   float grainNear(vec2 p,vec2 x,vec2 y){
    const mat2 turn=mat2(.8,.6,-.6,.8);const float a=${values[0]}*.13,b=${values[0]}*.57;
    return textureGrad(grainNoise,p*a,x*a,y*a).r*.4+textureGrad(grainNoise,turn*p*b,turn*x*b,turn*y*b).r*.6;
   }
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 grainP=grainUv(),grainX=dFdx(grainP),grainY=dFdy(grainP);
    if(rich>.5)grainValue=grainAt(grainP);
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
 material.customProgramCacheKey=()=>'grain'+values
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
    ${flat?'c=mix(c,textureGrad(lawnMap,p.xz*1.3,x.xz*1.3,y.xz*1.3),photoLawn);':''}
    return c;
   }
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 photoX=dFdx(photoPos),photoY=dFdy(photoPos),photoW=pow(abs(photoNormal),vec3(6.));photoW/=photoW.x+photoW.y+photoW.z+1e-6;
    ${flat?'photoLawn=smoothstep(1.05,1.6,vColor.g/max(vColor.r,.001));':''}
    vec4 photoTone=photoAt(photoPos,photoX,photoY,photoW);
    photoHigh=(photoTone.a-.4)/.6;
    diffuseColor.rgb*=photoTone.rgb*3.125*(.72+.5*photoHigh);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+(.5-photoHigh)*.24,.04,1.);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    if(rich>.5&&vViewPosition.z<26.*rich){
      // Up close a pixel is far smaller than one of the picture's, and steps
      // that small only show its 256 levels as terraces. Reach further then.
      float reach=max(1.,1.6/(float(textureSize(photoMap,0).x)*max(length(photoX),length(photoY))+1e-6));
      float hx=(photoAt(photoPos+photoX*reach,photoX,photoY,photoW).a-photoTone.a)/(.6*reach),hy=(photoAt(photoPos+photoY*reach,photoX,photoY,photoW).a-photoTone.a)/(.6*reach);
      vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
      float fade=1.-smoothstep(14.*rich,26.*rich,vViewPosition.z);
      normal=normalize(normal-sign(det)*(hx*r1+hy*r2)*${n(depth)}*fade/max(abs(det),1e-9));
    }`)
 }
 material.customProgramCacheKey=()=>'photo'+[scale,depth,uv,flat]
 return material
}
