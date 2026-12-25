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
