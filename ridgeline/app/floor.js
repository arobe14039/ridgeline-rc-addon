// Floors with real depth. A second picture says how high every spot of a surface is, and
// the shader looks down into it: planks have gaps, studs stand up, tiles have edges, and
// all of it moves past itself as the camera does. White is the top, where the wheels are;
// black lies `deep` units below. The road itself stays as it is, so nothing drives
// differently and no triangle is added.
//   relief(material,draw,{deep:.2,size:512})   draw(c,s) paints the heights, s wide and high
// It follows the material's own picture (`map` and its uv) and works on top of other
// changes to the shader, so call it last. Shapes for `draw` are below.
import * as T from './node_modules/three/build/three.module.js'
import {rich} from './weather.js'
const {min,max,cos,sin,PI}=Math
function heights(draw,size){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size
 const c=canvas.getContext('2d',{willReadFrequently:true});c.fillStyle='#fff';c.fillRect(0,0,size,size);draw(c,size)
 // One number for each spot is enough, and a quarter of the memory.
 const from=c.getImageData(0,0,size,size).data,to=new Uint8Array(size*size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)to[(size-1-y)*size+x]=from[(y*size+x)*4]
 const t=new T.DataTexture(to,size,size,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.unpackAlignment=1;t.needsUpdate=true
 return t
}
export function relief(material,draw,{deep=.2,size=512,shade=.5,far=34}={}){
 const picture={value:heights(draw,size)},before=Object.hasOwn(material,'onBeforeCompile')?material.onBeforeCompile:null,key=material.customProgramCacheKey(),n=v=>v.toFixed(4)
 material.onBeforeCompile=(s,gl)=>{
   before?.call(material,s,gl)
   Object.assign(s.uniforms,{floorHigh:picture,floorRich:rich})
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D floorHigh;uniform float floorRich;vec2 floorUv;vec3 floorSlope=vec3(0.);`)
   .replace('#include <map_fragment>',`
{vec3 eye=normalize(vViewPosition),up=normalize(vNormal),px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,up),r2=cross(up,px);
float det=dot(px,r1);det=abs(det)<1e-9?1e-9:det;
vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);
// How the picture runs over the ground, for each unit of way.
vec3 gu=(gx.x*r1+gy.x*r2)/det,gv=(gx.y*r1+gy.y*r2)/det;
// One size of the picture for all looks on the way down: much cheaper than measuring anew.
float lod=max(0.,log2(max(length(gx),length(gy))*${n(size)})-1.4);
float dist=length(vViewPosition),near=1.-smoothstep(${n(far*.4)},${n(far*.8)},dist),h=texture2D(floorHigh,vMapUv).r;floorUv=vMapUv;
// Low and Medium look at the heights only this once, and the slope comes from the pixels
// beside. Measured before the branch: inside one, some graphics cards draw lines.
floorSlope=(dFdx(h)*r1+dFdy(h)*r2)/det*${n(deep)};
if(floorRich<.5)diffuseColor*=texture2D(map,vMapUv);
// The same far away, where nobody sees the depth.
else if(near<=0.)diffuseColor*=textureGrad(map,vMapUv,gx,gy);
else{
 vec2 way=-vec2(dot(eye,gu),dot(eye,gv))/max(dot(eye,up),.16)*${n(deep)}*near;
 float k=0.,was=0.,old=1.,step=1./mix(4.,10.,near*(1.-.5*max(dot(eye,up),0.)));h=1.;
 for(int i=0;i<11;i++){
   h=textureLod(floorHigh,vMapUv+way*k,lod).r;
   if(1.-k<=h)break;
   was=k;old=h;k=min(1.,k+step);
 }
 // Between the last two steps, where the line of sight meets the ground.
 float a=max(1.-was-old,0.),b=max(h-(1.-k),0.);k=min(1.,mix(was,k,a/max(a+b,1e-4)));
 floorUv=vMapUv+way*k;
h=textureLod(floorHigh,floorUv,lod).r;
float e=max(${n(1.4/size)},.7*max(length(gx),length(gy)));
float hu=textureLod(floorHigh,floorUv+vec2(e,0.),lod).r-h,hv=textureLod(floorHigh,floorUv+vec2(0.,e),lod).r-h;
floorSlope=mix(floorSlope,(hu*gu+hv*gv)/e*${n(deep)},min(1.,near*3.));
diffuseColor*=textureGrad(map,floorUv,gx,gy);
}
float dark=1.-h;
#if NUM_DIR_LIGHTS>0
// The edges throw shadows into what lies lower; the tops need no look at all.
if(floorRich>.5&&near>0.&&h<.95){
 vec3 sun=directionalLights[0].direction;vec2 to=vec2(dot(sun,gu),dot(sun,gv))/max(dot(sun,up),.25)*${n(deep)};float cover=0.;
 for(int i=1;i<4;i++){float q=float(i)*.27*(1.-h);cover=max(cover,textureLod(floorHigh,floorUv+to*q,lod).r-h-q);}
 dark=max(dark,near*smoothstep(0.,.22,cover));
}
#endif
diffuseColor.rgb*=1.-${n(shade)}*dark;}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
normal=normalize(normal-floorSlope);`)
 }
 material.customProgramCacheKey=()=>'relief'+[deep,size,shade,far]+key
 material.userData.relief=picture.value
 return material
}

// ---- Shapes for the heights -----------------------------------------------------------
const gray=v=>{const k=Math.round(max(0,min(1,v))*255);return `rgb(${k},${k},${k})`}
// Draws again across each edge, so that the picture repeats without a seam.
export const wrapped=(c,s,draw)=>{for(const u of [-s,0,s])for(const v of [-s,0,s]){c.save();c.translate(u,v);draw();c.restore()}}
// A block with soft edges: `top` inside, falling to what is there over `edge`.
export function block(c,x,y,w,h,top=1,edge=5,round=0){
 const steps=max(2,Math.ceil(edge))
 for(let i=0;i<=steps;i++){const t=i/steps,q=t*edge;c.fillStyle=gray(top*(1-(1-t)**2));c.beginPath();c.roundRect(x+q,y+q,max(0,w-2*q),max(0,h-2*q),max(0,round-q*.5));c.fill()}
}
// A round stud, `top` in its middle on ground of height `foot`.
export function stud(c,x,y,r,foot=.3,top=1){
 const g=c.createRadialGradient(x,y,0,x,y,r);for(const t of [0,.3,.55,.75,.9,1])g.addColorStop(t,gray(foot+(top-foot)*Math.sqrt(1-t*t)))
 c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
}
// A groove along a line, with sloping sides. `level` is the height of its bottom.
export function groove(c,points,wide=8,level=0,soft=3){
 c.lineCap=c.lineJoin='round'
 for(let i=0;i<=soft;i++){const t=soft?i/soft:1;c.strokeStyle=`rgba(${[0,0,0].fill(Math.round(level*255))},${.35+.65*t})`;c.lineWidth=wide*(1.5-t*.9);c.beginPath();points.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
}
// Soft hills and hollows, `by` up or down.
export function swell(c,s,rand,count,by=.2,from=.06,to=.2){
 for(let i=0;i<count;i++){const x=rand()*s,y=rand()*s,r=(from+rand()*(to-from))*s,v=i%2?0:255;wrapped(c,s,()=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${v},${v},${v},${by})`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)})}
}
export const lucky=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
