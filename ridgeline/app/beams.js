// Shafts of sunlight, as in the Unreal game (scripts/look/beams.py there): one soft-edged beam for the window that the sun looks through and
// four over the course, each above a sunny patch. A beam is a box whose back faces march through the beam behind it, ten steps, without a
// shadow map. render.js draws them at half size into a picture of their own and lays it over the course. High and Epic only.
import * as T from './node_modules/three/build/three.module.js'
const V=T.Vector3,STRENGTH=1.9
// sun: the way its light travels. bars: width, depth, middle, pane, wall between two windows and height, as in windows() of lighting.js.
// windows: middle, width and height, the way they face. top: height of the roof. course: corners. at: where over it, as shares.
const ROOMS={
 1:{sun:[.538479,-.623502,.56682],bars:{width:300,depth:280,x:0,z:-8,pane:[17,23],wall:11,height:19},windows:[{at:[-142,25,133.75],size:[47.25,40],facing:[1,0,0]}],top:78,
  course:[[-60,-115],[160,99]],at:[[.16,.3],[.42,.72],[.66,.25],[.9,.7]],window:.007,over:.005,reach:65},
 3:{sun:[-.356495,-.67105,.650079],bars:{width:334,depth:290,x:82,z:60,pane:[21,29],wall:12,height:26},windows:[-49,49,114,208].map(x=>({at:[x,41,-78],size:[36,24],facing:[0,0,1]})),top:66,
  course:[[-64,-64],[230,192]],at:[[.2,.75],[.45,.4],[.7,.8],[.88,.35]],window:.008,over:.005,reach:70}
}
export function shafts({sun:s,bars:b,windows,top,course:[[x0,z0],[x1,z1]],at,window,over,reach}){
 const sun=new V(...s).normalize(),out=[]
 for(const w of windows){
  const f=new V(...w.facing);if(sun.dot(f)<.15)continue
  out.push({at:new V(...w.at),side:new V(f.z,0,-f.x).multiplyScalar(w.size[0]/2),up:new V(0,w.size[1]/2,0),length:reach,bars:[3,2],strength:window})
 }
 // Sunny patches lie between two thick bars and between two walls.
 const mx=b.x-sun.x/sun.y*b.height,mz=b.z-sun.z/sun.y*b.height,[pu,pv]=b.pane,cells=[]
 for(let i=0;i<Math.floor(b.width/pu);i++)for(let j=1;j<=Math.floor(b.depth/pv/2);j++)cells.push([mx-b.width/2+pu*(i+.5),mz-b.depth/2+pv*2*j])
 for(const [u,v] of at){
  const X=x0+(x1-x0)*u,Z=z0+(z1-z0)*v,far=([x,z])=>(x-X)**2+(z-Z)**2,cell=cells.reduce((a,c)=>far(c)<far(a)?c:a);cells.splice(cells.indexOf(cell),1)
  const k=-top/sun.y
  out.push({at:new V(cell[0],0,cell[1]).addScaledVector(sun,-k),side:new V((pu-1.9)/2,0,0),up:new V(0,0,-(pv*2-b.wall)/2),length:k*1.02,bars:[2,5],strength:over})
 }
 return out.map(q=>({...q,sun}))
}
const vertexShader=`varying vec3 P;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
const fragmentShader=`varying vec3 P;
uniform vec3 At,Side,Up,Sun,Tone;uniform float Long,Strength,Clock;uniform vec2 Bars,nearFar,size;uniform sampler2D depthMap,Noise;
void main(){
 float own=-(viewMatrix*vec4(P,1.)).z,z=texture2D(depthMap,gl_FragCoord.xy/size).r,depth=nearFar.x*nearFar.y/mix(nearFar.y,nearFar.x,z);
 vec3 C=cameraPosition,R=P-C,F=normalize(cross(Side,Up));float k=1./dot(Sun,F),far=length(R),hw=length(Side),hh=length(Up);
 float s0=dot(C-At,F)*k,ds=dot(R,F)*k;vec3 w0=C-At-Sun*s0,dw=R-Sun*ds;
 vec3 a=vec3(dot(w0,Side)/(hw*hw),dot(w0,Up)/(hh*hh),s0/Long*2.-1.),b=vec3(dot(dw,Side)/(hw*hw),dot(dw,Up)/(hh*hh),ds/Long*2.);
 b+=vec3(lessThan(abs(b),vec3(1e-6)))*2e-6;vec3 e=(-1.-a)/b,g=(1.-a)/b,lo=min(e,g),hi=max(e,g);
 float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(min(hi.x,hi.y),min(hi.z,min(1.,depth/max(own,.01))));
 if(t1<=t0)discard;
 float roll=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.;
 for(int i=0;i<10;i++){
  float t=mix(t0,t1,(float(i)+roll)*.1);vec3 q=a+b*t;vec2 n=abs(q.xy),m=abs(fract((q.xy*.5+.5)*Bars)-.5);
  float d=smoothstep(1.,.78,n.x)*smoothstep(1.,.78,n.y)*smoothstep(.5,.4,m.x)*smoothstep(.5,.4,m.y);
  float s=q.z*.5+.5;d*=smoothstep(0.,.02,s)*(1.-smoothstep(.45,1.,s))*smoothstep(3.,18.,t*far);
  vec2 u=vec2(q.x*hw,s*Long)*.03+vec2(Clock*.004,-Clock*.002);
  sum+=d*(.55+.9*texture2D(Noise,u+q.y*.13).r);
 }
 float toward=clamp(dot(R/far,-Sun)*.5+.5,0.,1.);
 gl_FragColor=vec4(Tone*(sum*.1*(t1-t0)*far*Strength*mix(.6,1.9,toward*toward)),1.);
}`
// Soft clouds of dust, the same at every border.
function dust(){
 const n=64,data=new Uint8Array(n*n*4),wave=[];for(let i=0;i<14;i++)wave.push([1+i%4,1+(i*5)%3,Math.sin(i*12.9)*40,1/(1+i*.3),i%2?1:-1])
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,w=0;for(const [a,b,p,k,s] of wave){v+=k*Math.sin((a*x+s*b*y)/n*2*Math.PI+p);w+=k}data.fill(Math.round(255*Math.min(1,Math.max(0,.5+v/w*1.3))),(y*n+x)*4,(y*n+x)*4+4)}
 const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
// The beams of one course in a scene of their own, or null where the sun does not come in.
export function createBeams(index,{depthMap,nearFar,size}){
 const room=ROOMS[index];if(!room)return null
 const scene=new T.Scene();scene.background=new T.Color(0)
 const box=new T.BoxGeometry(),noise={value:dust()},clock={value:0},tone={value:new T.Color(0xffd8a6)}
 const all=shafts(room).map(q=>{
  const around=new T.Box3();for(const m of [-1,1])for(const o of [-1,1])for(const z of [0,q.length])around.expandByPoint(q.at.clone().addScaledVector(q.side,m).addScaledVector(q.up,o).addScaledVector(q.sun,z))
  const mesh=new T.Mesh(box,new T.ShaderMaterial({vertexShader,fragmentShader,side:T.BackSide,blending:T.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
   uniforms:{At:{value:q.at},Side:{value:q.side},Up:{value:q.up},Sun:{value:q.sun},Tone:tone,Long:{value:q.length},Strength:{value:0},Clock:clock,Bars:{value:new T.Vector2(...q.bars)},nearFar,size,depthMap,Noise:noise}}))
  around.getCenter(mesh.position);around.getSize(mesh.scale);scene.add(mesh);return [mesh.material.uniforms.Strength,q.strength*STRENGTH]
 })
 // day: 1 in full sun, 0 in the evening.
 return {scene,set(day,seconds){clock.value=seconds%1000;for(const [u,k] of all)u.value=k*day}}
}
