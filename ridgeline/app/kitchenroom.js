// The room around the Kitchen counter: olive cabinets, teal tiles, open shelves
// and windows in the late afternoon. Built, not photographed, so it belongs to
// the same toy world as everything on the counter. One draw per wall.
// The light in it (lamps, window sun, shade in the corners) is worked out in the
// shader, so it costs no light sources and looks the same on every graphics level.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {noise} from './weather.js'
import {cupPath} from './tabletop.js'
const {PI,sin,cos,abs,min,max,round,floor}=Math
const FLOOR=-28,TOP=74
// What a surface is made of, see the shader.
const PLAIN=0,UPRIGHT=1,LYING=2,TILE=3,SLAB=4,LAMP=5,GLASS=6,CARD=7,CLOTH=8,METAL=9
const olive=0x8b9a42,oliveDark=0x5d6a2b,honey=0xc98a45,walnut=0x7d4a26,teal=0x2f8a86,plaster=0x9cb0b2,cream=0xf0dfba,terracotta=0xc8623a,copper=0xd07a42,iron=0x2b2a33,tape=0x2b6fd6,orange=0xe8742a

const vertexShader=`
attribute float stuff;varying vec3 at,facing,tint;varying float kind;uniform float time;
#include <fog_pars_vertex>
void main(){
 kind=stuff;tint=color;
 vec4 p=modelMatrix*vec4(position,1.);
 // Curtains breathe a little.
 if(stuff>7.5&&stuff<8.5)p.xyz+=normal*sin(time*.9+p.y*.09+(p.x+p.z)*.13)*.5*smoothstep(50.,8.,p.y);
 at=p.xyz;facing=normalize(mat3(modelMatrix)*normal);
 vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;
 // Far corners stay in the picture beyond the end of the camera's range.
 gl_Position.z=min(gl_Position.z,gl_Position.w*.99995);
 #include <fog_vertex>
}`
const fragmentShader=`
varying vec3 at,facing,tint;varying float kind;
uniform float time;uniform sampler2D noise;uniform vec3 low,high,sun,lampAt[LAMPS],lampColor[LAMPS];uniform vec4 pane[PANES];
#include <common>
#include <fog_pars_fragment>
float grainLines(vec2 p){
 float bend=texture2D(noise,p*vec2(.011,.0017)).r*7.+texture2D(noise,p*vec2(.05,.004)).r*1.2,r=fract(p.x*.16+bend);
 return smoothstep(0.,.6,r)*smoothstep(1.,.82,r);
}
void main(){
 vec3 n=normalize(facing),c=tint,q=abs(n);float gloss=.0;
 vec2 flatUv=q.y>.6?at.xz:q.x>q.z?at.zy:at.xy;
 if(kind<.5){}
 else if(kind<2.5){
  vec2 g=q.y>.6?(kind<1.5?at.xz:at.zx):(kind<1.5?flatUv:flatUv.yx);
  float line=grainLines(g);c*=1.06-.26*line;c*=vec3(1.,1.-.03*line,1.-.08*line);gloss=.25;
 }else if(kind<3.5){
  // Glazed tiles in a running bond. Each one its own tone.
  vec2 g=flatUv/vec2(7.4,3.7);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),f=abs(fract(g)-.5);
  float tone=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453),w=max(fwidth(g.x),fwidth(g.y));
  float joint=max(smoothstep(.485-w*.5-.01,.485+w*.5,f.x),smoothstep(.465-w*.7-.015,.465+w*.7,f.y));
  c*=.78+.42*tone;c=mix(c,c*c*1.2+vec3(.02,.05,.06)*tone,.4*step(.8,tone));c=mix(c,vec3(.62,.58,.5),joint*.8);gloss=.8*(1.-joint);
 }else if(kind<4.5){
  // Floor: large slabs laid on the diagonal, two tones.
  vec2 g=vec2(at.x+at.z,at.x-at.z)/27.,f=abs(fract(g)-.5);float w=max(fwidth(g.x),fwidth(g.y));
  float odd=mod(floor(g.x)+floor(g.y),2.);c=mix(c,vec3(.24,.06,.025),odd);
  c*=.86+.3*texture2D(noise,at.xz*.006).r;c=mix(c,vec3(.05,.035,.04),max(smoothstep(.485-w,.49,f.x),smoothstep(.485-w,.49,f.y)));gloss=.35;
 }else if(kind<5.5){gl_FragColor=vec4(c*2.4,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  return;
 }else if(kind<6.5){
  // Outside: evening sky over painted trees. No fog, always bright.
  float u=(q.x>q.z?at.z:at.x),v=at.y,a=texture2D(noise,vec2(u,v)*.006).r,b=texture2D(noise,vec2(u+40.,v)*.017).r;
  vec3 sky=mix(vec3(1.5,.86,.42),vec3(.52,.62,.95),smoothstep(4.,58.,v));
  float cloud=smoothstep(.52,.6,texture2D(noise,vec2(u*.003+time*.0007,v*.011)).r);sky=mix(sky,vec3(1.6,1.1,.8),cloud*.6);
  float far=smoothstep(.6,-.6,v-12.-26.*(a-.3)-8.*b),near=smoothstep(.6,-.6,v+1.-34.*(a-.35)*sin(u*.05)-12.*b);
  c=mix(sky,mix(vec3(.36,.46,.24),vec3(.62,.6,.24),b),far);c=mix(c,mix(vec3(.10,.2,.07),vec3(.3,.4,.1),smoothstep(.4,.6,b)),near);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  return;
 }else if(kind<7.5){c*=.95+.1*smoothstep(-.4,.4,sin(flatUv.x*2.2));}
 else if(kind<8.5){c*=.93+.1*smoothstep(-.3,.3,sin(flatUv.y*.55));}
 else gloss=1.;
 // Shade: violet from above and behind, a little warm light back off the floor.
 vec3 light=mix(low,high,n.y*.5+.5);
 // Corners, and the gap under the ceiling, get less of it.
 vec3 room=min(at-BOX0,BOX1-at);
 float corner=(1.-.42*exp(-room.x*.05)*(1.-q.x))*(1.-.42*exp(-room.z*.05)*(1.-q.z))*(1.-.45*exp(-room.y*.07)*(1.-q.y));
 light*=corner;
 // Low sun through the windows, with their bars.
 float reach=(at.x-(WINDOWS))/-sun.x,lit=0.;vec3 hit=at+sun*reach;
 for(int i=0;i<PANES;i++){
  vec2 d=abs(hit.zy-pane[i].xy)-pane[i].zw,e=abs(hit.zy-pane[i].xy);
  float in1=smoothstep(.9,-.9,max(d.x,d.y)),bars=smoothstep(.3,1.3,min(e.x,e.y));
  lit=max(lit,in1*bars);
 }
 light+=vec3(3.5,1.5,.55)*lit*max(0.,dot(n,sun))*step((WINDOWS)+4.,at.x);
 vec3 toEye=normalize(cameraPosition-at),shine=vec3(0.);
 for(int i=0;i<LAMPS;i++){
  vec3 d=lampAt[i]-at;float r2=dot(d,d);d*=inversesqrt(r2);
  float fall=1./(1.+r2*.0011);fall*=fall;
  light+=lampColor[i]*fall*max(0.,dot(n,d)*.8+.2);
  shine+=lampColor[i]*fall*pow(max(0.,dot(n,normalize(d+toEye))),50.);
 }
 c=c*light+shine*gloss*.5;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`

// Where the lamps hang over a counter: [x, z, radius of the light on the worktop].
export function pendants({x0,x1,z0,z1}){
 const n=max(3,round((z1-z0)/70))
 return Array.from({length:n},(_,i)=>[(x0+x1)/2,z0+(i+.5)*(z1-z0)/n,27])
}
// counter: {x0,x1,z0,z1} of the worktop the course is on. Returns update(time).
export function kitchenRoom(scene,counter,{margin=82}={}){
 const x0=counter.x0-margin,x1=counter.x1+margin,z0=counter.z0-margin,z1=counter.z1+margin,mx=(x0+x1)/2,mz=(z0+z1)/2
 let seed=77
 const rand=()=>(seed=seed*16807%2147483647)/2147483647,pick=list=>list[floor(rand()*list.length)]
 const lamps=[],panes=[],walls=[],tone=new T.Color(),M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),P=new T.Vector3(),ONE=new T.Vector3(1,1,1)
 let clock=new T.Vector3(),list=[],wall=new T.Matrix4()
 // ---- Building blocks. Along a wall: u to the right, y up, w out into the room.
 function put(g,color,stuff,u,y,w,rx=0,ry=0,rz=0){
   g=g.index?g.toNonIndexed():g
   g.applyMatrix4(M.compose(P.set(u,y,w),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),ONE).premultiply(wall))
   const n=g.attributes.position.count,c=new Float32Array(n*3),k=new Float32Array(n).fill(stuff)
   tone.set(color);for(let i=0;i<n;i++)tone.toArray(c,i*3)
   g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('stuff',new T.BufferAttribute(k,1));g.deleteAttribute('uv')
   list.push(g)
 }
 const box=(color,stuff,u,y,w,a,b,c,r=0,rx=0,ry=0,rz=0)=>put(r?new RoundedBoxGeometry(a,b,c,1,min(r,a/2.01,b/2.01,c/2.01)):new T.BoxGeometry(a,b,c),color,stuff,u,y,w,rx,ry,rz)
 const rod=(color,stuff,u,y,w,r,h,rx=0,ry=0,rz=0,top=r)=>put(new T.CylinderGeometry(top,r,h,12),color,stuff,u,y,w,rx,ry,rz)
 const turned=(color,stuff,points,u,y,w,k=20,rx=0,ry=0,rz=0)=>put(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k),color,stuff,u,y,w,rx,ry,rz)
 const lamp=(u,y,w,color=0xffb560,strength=1)=>{const p=new T.Vector3(u,y,w).applyMatrix4(wall);lamps.push([p,new T.Color(color).multiplyScalar(strength)])}
 // The Kitchen Cup from above, north up, drawn with a fat marker.
 function plan(u,y,w,a,b,color=iron,line=orange){
   const xs=cupPath.map(p=>p.x),zs=cupPath.map(p=>p.z),x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs),k=min(a/(x1-x0),b/(z1-z0))
   const loop=new T.CatmullRomCurve3(cupPath.filter((_,i)=>i%9===0).map(p=>new T.Vector3((p.x-(x0+x1)/2)*k,-(p.z-(z0+z1)/2)*k,0)),true)
   put(new T.TubeGeometry(loop,150,a*.034,4,true).scale(1,1,.12),color,PLAIN,u,y,w);if(line)put(new T.TubeGeometry(loop,150,a*.009,3,true).scale(1,1,.3),line,PLAIN,u,y,w+.12)
 }
 // Start a wall that faces into the room. Its middle is u=0.
 function side(x,z,turn,build){
   list=[];wall=new T.Matrix4().makeRotationY(turn).setPosition(x,0,z);build();walls.push(mergeGeometries(list));list=[];wall=new T.Matrix4()
 }
 // A framed door or drawer front with a cup handle or knob.
 function front(u,y,w,a,b,{color=olive,drawer=false,glass=false,hinge=1}={}){
   const t=min(3,a*.2)
   if(glass){
     box(color,PLAIN,u-a/2+t/2,y,w,t,b,1.5,.35);box(color,PLAIN,u+a/2-t/2,y,w,t,b,1.5,.35)
     for(const s of [-1,1])box(color,PLAIN,u,y+s*(b/2-t/2),w,a-t*2+.2,t,1.5,.35)
     box(color,PLAIN,u,y,w,.8,b-t*2,.9);box(color,PLAIN,u,y+b*.05,w,a-t*2,.8,.9)
   }else{
     box(color,PLAIN,u,y,w,a,b,1.5,.4)
     // The panel sits back inside a raised frame.
     box(oliveDark,PLAIN,u,y,w+.62,a-t*2+.7,b-t*2+.7,.5);box(color,PLAIN,u,y,w+.8,a-t*2-.6,b-t*2-.6,.7,.3)
   }
   if(drawer)turned(copper,METAL,[[0,0],[2.4,0],[2.3,.8],[1.3,1.5],[0,1.7]],u,y+.4,w+1,14,PI/2)
   else turned(copper,METAL,[[0,0],[.5,0],[.45,.8],[.95,1.3],[.9,1.9],[0,2.2]],u+hinge*(a/2-t/2),y+(b>30?-b*.12:b*.22),w+.7,12,PI/2)
 }
 // Base cabinets from a to b with a wooden top. `gap`: [from,to] kept free.
 function base(a,b,{depth=21,top=honey,color=olive}={}){
   const n=max(1,round((b-a)/21)),s=(b-a)/n
   box(iron,PLAIN,(a+b)/2,FLOOR+2,depth/2-1,b-a,4,depth-3)
   box(oliveDark,PLAIN,(a+b)/2,(FLOOR+4-2)/2,depth/2-.6,b-a,-2-FLOOR-4,depth-1.2)
   for(let i=0;i<n;i++){
     const u=a+(i+.5)*s
     front(u,-6.6,depth-.4,s-.9,7.6,{drawer:true,color})
     if(i%3===2){front(u,-15.2,depth-.4,s-.9,7.8,{drawer:true,color});front(u,-22.2,depth-.4,s-.9,4.6,{color,drawer:true})}
     else front(u,-18,depth-.4,s-.9,13.4,{hinge:i%2?-1:1,color})
   }
   box(top,LYING,(a+b)/2,-1.1,depth/2+.6,b-a,2.2,depth+1.4,.5)
 }
 // Wall cupboards with a light strip underneath and things behind the glass.
 function uppers(a,b,y0,y1,{depth=12,glass=()=>false}={}){
   const n=max(1,round((b-a)/19)),s=(b-a)/n,h=y1-y0
   box(olive,PLAIN,(a+b)/2,y1+1.1,depth/2+1,b-a+2,2.2,depth+3.4,.6);box(olive,PLAIN,(a+b)/2,y1+3,depth/2+1.6,b-a+3.4,1.8,depth+5,.7)
   box(oliveDark,PLAIN,(a+b)/2,y0-.4,depth/2,b-a,.9,depth)
   for(let i=0;i<n;i++){
     const u=a+(i+.5)*s
     if(glass(i)){
       box(0x3a2a1c,PLAIN,u,(y0+y1)/2,.6,s,h,1.2);for(const k of [-1,1])box(olive,PLAIN,u+k*(s/2-.4),(y0+y1)/2,depth/2,.8,h,depth)
       for(const f of [0,.5]){const y=y0+f*h+.6;box(honey,LYING,u,y,depth/2-.6,s-1.4,.8,depth-2.2);stackOn(u,y+.4,depth/2-.4,s-5,h*.42)}
     }else box(olive,PLAIN,u,(y0+y1)/2,depth/2-.4,s,h,depth-1)
     front(u,(y0+y1)/2,depth,s-.8,h-.6,{glass:glass(i),hinge:i%2?-1:1})
   }
   box(0xffd9a0,LAMP,(a+b)/2,y0-1.1,depth-2.6,b-a-6,.5,.9)
   for(let u=a+16;u<b;u+=44)lamp(u,y0-3,depth-1,0xffa850,1.5)
 }
 const crockery=[cream,cream,teal,0xd9a441,0x9fc4bd,terracotta]
 const cup=(u,y,w,c=pick(crockery),k=1)=>{turned(c,METAL,[[0,0],[1.2*k,0],[1.7*k,.5*k],[1.9*k,3.2*k],[1.7*k,3.2*k],[1.5*k,.8*k],[0,.6*k]],u,y,w,14);put(new T.TorusGeometry(.95*k,.24*k,5,10),c,METAL,u+2.1*k,y+1.8*k,w)}
 const bowl=(u,y,w,c=pick(crockery),k=1)=>turned(c,METAL,[[0,0],[1.6*k,0],[1.8*k,.4*k],[3.4*k,2.2*k],[3.8*k,3.4*k],[3.5*k,3.4*k],[2.8*k,1.9*k],[0,.9*k]],u,y,w,18)
 const plates=(u,y,w,n,c=cream)=>{for(let i=0;i<n;i++)turned(i%3===2?teal:c,METAL,[[0,0],[2,0],[3.9,.6],[4,.85],[2.2,.4],[0,.4]],u,y+i*.55,w,18)}
 const jar=(u,y,w,c,h=6,lid=walnut)=>{turned(c,METAL,[[0,0],[2.1,0],[2.3,.4],[2.3,h*.8],[1.8,h*.92],[1.8,h],[0,h]],u,y,w,16);rod(lid,UPRIGHT,u,y+h+.5,w,2.05,1.2)}
 function stackOn(u,y,w,width,h){
   const k=floor(rand()*4)
   if(k===0){plates(u-width*.2,y,w,5+floor(rand()*5));cup(u+width*.32,y,w)}
   else if(k===1){bowl(u-width*.2,y,w);bowl(u-width*.2,y+1.2,w);jar(u+width*.32,y,w,pick([0xb5542a,0xd9a441,0x7f9a4a]),min(6,h*.6))}
   else if(k===2){for(const s of [-1,0,1])cup(u+s*width*.36,y,w,undefined,.9)}
   else{jar(u-width*.3,y,w,0xd9a441,5);jar(u+width*.05,y,w,0x9a4a2a,6.4);jar(u+width*.38,y,w,0x6f8a45,4.4)}
 }
 const spines=[0xa8392b,0x2f6f6a,0xd49a3a,0x3b4f86,0xe5d3ab,0x6b7a33,0x8a4a6b]
 function books(a,b,y,w,h=10){
   for(let u=a;u<b;){const t=1.1+rand()*1.6,k=h*(.72+.28*rand()),lean=rand()<.12?.16:0;box(pick(spines),PLAIN,u+t/2,y+k/2,w,t-.12,k,6.4+rand(),.2,0,0,lean);if(rand()<.4)box(0xe8c86a,PLAIN,u+t/2,y+k*.75,w+3.5+.1,t*.7,.5,.2);u+=t+lean*6}
 }
 // Broad leaves on bent stalks in a clay pot.
 function plant(u,y,w,k=1,{leaves=16,spread=1,color=[0x3f7a35,0x568f3a,0x2f6338]}={}){
   turned(terracotta,PLAIN,[[0,0],[2.6*k,0],[3.5*k,5*k],[4*k,5*k],[4*k,6.4*k],[3.4*k,6.4*k],[3.2*k,5.4*k],[0,5.4*k]],u,y,w,16)
   for(let i=0;i<leaves;i++){
     const a=i*2.4,up=(.35+.65*rand())*8*k,out=(2+rand()*4)*k*spread,g=new T.PlaneGeometry(3.4*k,8*k,2,5),p=g.attributes.position
     for(let j=0;j<p.count;j++){const v=p.getY(j)/(8*k)+.5,x=p.getX(j)*sin(PI*min(1,v*.93+.07))**.8;p.setXYZ(j,x,out*.4+v*7.6*k*.72,-abs(x)*.25+up*sin(v*2.1)*.5*-1+0);p.setXYZ(j,x,5*k+up*sin(v*2.2)*.9,out*.35+v*7.6*k*.8-abs(x)*.2)}
     g.computeVertexNormals();const back=g.clone().toNonIndexed(),q=back.attributes.position.array
     for(let j=0;j<q.length;j+=9)for(let m=0;m<3;m++){const t=q[j+m];q[j+m]=q[j+3+m];q[j+3+m]=t}
     back.computeVertexNormals();const c=pick(color);put(g,c,PLAIN,u,y,w,0,a);put(back,c,PLAIN,u,y,w,0,a)
   }
 }
 const frame=(u,y,w,a,b,inside)=>{box(walnut,UPRIGHT,u,y,w,a+2.4,b+2.4,1.2,.4);box(cream,PLAIN,u,y,w+.7,a,b,.2);inside?.(u,y,w+.9)}
 // Bare wall from the floor to the ceiling, with skirting and a rail.
 function plain(width,holes=[]){
   let edges=[-width/2,...holes.flatMap(([u,,a])=>[u-a/2,u+a/2]),width/2]
   for(let i=0;i<edges.length;i+=2)box(plaster,PLAIN,(edges[i]+edges[i+1])/2,(FLOOR+TOP)/2,-1,edges[i+1]-edges[i],TOP-FLOOR,2)
   for(const [u,y,a,b] of holes){box(plaster,PLAIN,u,(FLOOR+y-b/2)/2,-1,a,y-b/2-FLOOR,2);box(plaster,PLAIN,u,(TOP+y+b/2)/2,-1,a,TOP-y-b/2,2)}
   box(cream,PLAIN,0,TOP-2,.8,width,4,3.4,1);box(cream,PLAIN,0,TOP-5,.4,width,1.4,1.6,.5);box(cream,PLAIN,0,FLOOR+3,.5,width,6,1.6,.5)
 }
 const tiles=(a,b,y0,y1)=>box(teal,TILE,(a+b)/2,(y0+y1)/2,.35,b-a,y1-y0,.7)
 function windowAt(u,y,a,b,{curtain=true}={}){
   put(new T.PlaneGeometry(a+60,b+60),0xffffff,GLASS,u,y,-22)
   for(const s of [-1,1]){box(cream,PLAIN,u+s*(a/2+1.2),y,.6,3.2,b+5.6,3.4,.5);box(cream,PLAIN,u+s*a/2,y,-1.6,1.4,b,4)
     box(cream,PLAIN,u,y+s*(b/2+1.2),.6,a+5.6,3.2,3.4,.5)}
   box(cream,PLAIN,u,y,-1,1.5,b,2,.3);box(cream,PLAIN,u,y,-1,a,1.5,2,.3)
   for(const s of [-1,1]){box(cream,PLAIN,u+s*a/4,y,-1,.7,b,1.2);box(cream,PLAIN,u,y+s*b/4,-1,a,.7,1.2)}
   box(honey,LYING,u,y-b/2-2.6,3.4,a+10,1.8,9,.5)
   if(curtain){
     rod(copper,METAL,u,y+b/2+6,4.6,.5,a+30,0,0,PI/2)
     for(const s of [-1,1]){
       const wide=13,g=new T.PlaneGeometry(wide,b+12,26,8),p=g.attributes.position
       for(let j=0;j<p.count;j++){const v=(p.getY(j)/(b+12)+.5),x=p.getX(j),pinch=1-.45*Math.exp(-(((v-.36)/.16)**2));p.setXYZ(j,s*wide/2+(x-s*wide/2)*pinch,p.getY(j),1.3*sin(x*2.3)*(.6+.4*v))}
       g.computeVertexNormals();put(g,0xe39a35,CLOTH,u+s*(a/2+4),y,4.6)
       box(terracotta,CLOTH,u+s*(a/2+7),y-b*.17,4.8,9.4,2.2,3.6,.8)
     }
   }
 }
 // Cardboard track with blue tape on its edges, from one ledge to another.
 function track(points,w,width=9){
   for(let i=1;i<points.length;i++){
     const [a,b]=[points[i-1],points[i]],du=b[0]-a[0],dy=b[1]-a[1],long=Math.hypot(du,dy),turn=Math.atan2(dy,du),u=(a[0]+b[0])/2,y=(a[1]+b[1])/2
     box(0xd09a58,CARD,u,y,w,long+.4,1.1,width,.2,0,0,turn)
     // Strips over the edge, and one across every joint.
     const n=max(1,round(long/11));for(let k=0;k<n;k++){const t=(k+.5)/n;for(const s of [-1,1])box(tape,PLAIN,a[0]+du*t,a[1]+dy*t,w+s*(width/2-.7),4.2,1.4,1.9,0,0,0,turn)}
     box(tape,PLAIN,a[0],a[1]+.08,w,2.2,1.3,width+.3,0,0,0,turn)
     if(a[1]>4||b[1]>4)for(const t of [.3,.75]){const q=a[1]+dy*t;if(q>3)box(0xc08a4a,CARD,a[0]+du*t,q/2-.4,w,3.2,q-.6,width-2,.2)}
   }
 }
 const width=x1-x0,deep=z1-z0

 // ---- West: the windows, low cupboards and a deep sink ------------------------------
 side(x0,mz,PI/2,()=>{
   const n=deep>330?4:3,s=deep/n,holes=[]
   for(let i=0;i<n;i++)holes.push([-deep/2+(i+.5)*s,25,s*.5,40])
   plain(deep,holes);base(-deep/2+2,deep/2-2)
   for(const [i,[u,y,a,b]] of holes.entries()){
     windowAt(u,y,a,b);panes.push([mz-u,y,a/2,b/2])
     if(i<n-1){
       const v=u+s/2,h=s*.5-32
       tiles(v-s*.25+4,v+s*.25-4,0,12)
       if(h>8){for(const [k,y] of [[0,26],[1,41]]){box(honey,LYING,v,y,5,h,1.2,8,.3);for(const t of [-1,1])box(iron,METAL,v+t*h*.38,y-2.2,4,.7,4,6);if(k)books(v-h*.42,v+h*.1,y+.6,5,9);else{stackOn(v-h*.2,y+.6,5,h*.5,9);plant(v+h*.3,y+.6,5,.7)}if(k)bowl(v+h*.32,y+.6,5)}}
     }
     tiles(u-a/2-4,u+a/2+4,0,y-b/2-4)
     plant(u-a*.3,y-b/2-1.7,4.4,.8);if(i%2)plant(u+a*.31,y-b/2-1.7,4.4,.62,{color:[0x6d9a3c,0x86ab48,0x4d7f38]});else{jar(u+a*.3,y-b/2-1.7,4,0x8fc6c9,5);cup(u+a*.12,y-b/2-1.7,4,terracotta)}
   }
   // Along the worktop: bread bin, crock of spoons, a toy truck's garage.
   box(terracotta,PLAIN,-deep*.31,5.2,9,20,10,11,3);box(cream,PLAIN,-deep*.31,5.4,14.7,13,2.6,.4,.8)
   for(const [u,c] of [[-18,cream],[-11,0x9fc4bd],[-5,0xd9a441]])jar(u*1.3,0,8,c,9-(u+18)*.22,honey)
   turned(cream,METAL,[[0,0],[3,0],[3.4,1],[3.3,8],[2.9,8],[2.9,1],[0,1]],deep*.13,0,9,18);for(let i=0;i<6;i++)rod(i%2?honey:walnut,UPRIGHT,deep*.13+sin(i*2)*1.2,11,9+cos(i*2)*1.2,.4,13,cos(i*2)*.16,0,-sin(i*2)*.16)
   box(0xc99555,CARD,deep*.32,7,10,22,14,13,.3);box(iron,PLAIN,deep*.32,4.4,16.4,12,8.8,.4);box(tape,PLAIN,deep*.32,13.9,10,3,.4,13.3)
 })

 // ---- North: cooker, hood, fridge and glass cupboards ----------------------------------
 side(mx,z0,0,()=>{
   const h=width/2,cook=-width*.1,fridge=h-26
   plain(width);tiles(-h,fridge-20,-2,30);base(-h+2,cook-21);base(cook+21,fridge-19)
   uppers(-h+24,cook-24,28,58,{glass:i=>i%2===1});uppers(cook+24,fridge-22,28,58,{glass:i=>i%3!==0})
   // Cooker: cream enamel with brass knobs.
   box(cream,METAL,cook,(FLOOR+2)/2+.6,11,40,-FLOOR+1,23,1.6);box(iron,PLAIN,cook,-17,22.4,29,11,.8,1);box(0x7a3a18,PLAIN,cook,-17,22.9,24,7.6,.4,.8);rod(copper,METAL,cook,-9.4,24.4,.6,30,0,0,PI/2)
   for(let i=0;i<6;i++)rod(i%5?copper:terracotta,METAL,cook-14+i*5.6,-4.4,23.2,1.5,1.6,PI/2)
   for(const s of [-1,1])for(const t of [-1,1])put(new T.TorusGeometry(4.2,.5,6,18),iron,METAL,cook+s*9.5,3.2,11+t*5,PI/2)
   turned(copper,METAL,[[0,0],[6,0],[6.6,.6],[6.8,9],[7.2,9.4],[6.4,9.4],[6.2,1],[0,1]],cook-9.5,3.4,8,24);rod(copper,METAL,cook-9.5,13.4,8,6.6,.8);rod(iron,PLAIN,cook-9.5,14.6,8,1,1.6)
   turned(0xb23a2a,METAL,[[0,0],[5,0],[6.4,3],[5.6,7],[3,9],[0,9.6]],cook+10,3.4,7,22);put(new T.TorusGeometry(4,.5,6,16,PI),iron,METAL,cook+10,12,7);rod(0xb23a2a,METAL,cook+16.6,9,7,1.2,6,0,0,-.9,.7)
   // Hood, and pans on a rail below it.
   put(new T.CylinderGeometry(13,24,18,4,1).rotateY(PI/4).scale(1,1,.62),plaster,PLAIN,cook,48,10);box(honey,LYING,cook,38,10.4,36,3.4,23,.6);box(plaster,PLAIN,cook,65,7,18,18,12)
   box(0xffd9a0,LAMP,cook,36,11,16,.5,4);lamp(cook,33,13,0xffa850,2.2)
   rod(copper,METAL,cook,30,2.4,.45,38,0,0,PI/2);for(const [i,r] of [3.4,4.2,3,3.8].entries()){turned([copper,iron,copper,0xb23a2a][i],METAL,[[0,0],[r,0],[r+.3,.4],[r+.4,1.7],[r,1.7],[r-.2,.7],[0,.6]],cook-13+i*8.6,20,1.4,20,PI/2);rod(walnut,UPRIGHT,cook-13+i*8.6,20+r+3.4,2.2,.5,7)}
   // Fridge with round corners, a row of magnets and a drawing of the track.
   box(0x5fa8a0,METAL,fridge,10,13,36,-FLOOR*2+20,26,5);box(0x24524f,PLAIN,fridge,20,26,34,.8,.6);for(const [y,k] of [[27,9],[12,12]])box(0xf3e6c8,METAL,fridge-13,y,27.4,1.6,k,1.8,.7)
   box(cream,PLAIN,fridge+4,33,26.3,13,9,.3,0,0,0,.05);plan(fridge+4,33.2,26.45,10.6,6.6,tape,null);for(const [i,c] of [orange,0xd9a441,tape,0x7f9a4a].entries())rod(c,PLAIN,fridge-3+i*4.4,14+3*sin(i*2),26.3,1,.7,PI/2)
   box(0xc99555,CARD,fridge-4,46,11,16,8,13,.3,0,.2);box(tape,PLAIN,fridge-4,50.1,11,2.6,.3,13.2,0,0,.2);plant(fridge+10,42,12,1.1,{spread:1.6})
   // On the tops: jars, boards, bottles.
   for(let i=0;i<4;i++)jar(cook-38-i*6,0,8,pick([0xb5542a,0xd9a441,0xe5d3ab,0x7f9a4a]),10-i*1.6,honey);for(const [i,k] of [16,13].entries())box([honey,walnut][i],UPRIGHT,cook-72-i*5,k/2+.2,3+i*1.8,14-i*2,k,1.3,.6,-.14)
   for(const [i,c] of [0x3d6b35,0x8a3a1c,0xd9a441].entries())turned(c,METAL,[[0,0],[1.8,0],[1.9,.4],[1.9,7],[.7,10],[.7,12.6],[0,12.6]],cook+32+i*5,0,6+i%2*2,14)
   box(cream,METAL,cook+66,6,9,20,11.5,11,2);box(iron,PLAIN,cook+66,11.8,9,15,.4,2);box(iron,PLAIN,cook+66,11.9,12,15,.4,2)
   track([[cook+24,1],[cook+44,1.2],[cook+56,12.4],[cook+78,12.4],[cook+94,1]],16,8)
 })

 // ---- East: a tall dresser, a door and a wall of pictures ---------------------------------
 side(x1,mz,-PI/2,()=>{
   const e=deep/2,D=-deep*.06,W=108
   plain(deep)
   base(D-W/2,D+W/2,{depth:20,top:honey})
   // Open shelves up to a carved cornice.
   box(0x4b3520,UPRIGHT,D,29,1,W,58,1.4);for(const u of [-1,-1/3,1/3,1])box(honey,UPRIGHT,D+u*(W/2-1),29,6,2,58,11,.4)
   for(const [r,y] of [14,29,44].entries()){
     box(honey,LYING,D,y,6,W-2,1.4,11,.3)
     for(let c=0;c<3;c++){
       const u=D+(c-1)*(W/3),y2=y+.7,k=(r*2+c)%5
       if(k===0){books(u-13,u+4,y2,6);bowl(u+10,y2,6)}
       else if(k===1){for(const s of [-1,0,1])turned(s?cream:teal,METAL,[[0,0],[3,0],[5.2,.8],[5.2,1.1],[3,.5],[0,.5]],u+s*11,y2+5.3,3.2,22,PI/2-.16);cup(u-5,y2,8);cup(u+5,y2,8,terracotta)}
       else if(k===2){plant(u-8,y2,6,.75,{spread:1.2});jar(u+3,y2,6,0xb5542a,6);jar(u+9,y2,6,0xd9a441,7.5)}
       else if(k===3){for(const s of [-1,0,1])bowl(u+s*9.5,y2,6,[teal,cream,0xd9a441][s+1],1+.15*s)}
       else{box(0xc99555,CARD,u-6,y2+4,6,13,8,9,.3);box(tape,PLAIN,u-6,y2+8.1,6,2.2,.3,9.2);books(u+3,u+14,y2,6,9)}
     }
   }
   for(let c=0;c<3;c++){const u=D+(c-1)*W/3;stackOn(u,0,9,22,9);stackOn(u+12,0,12,8,9)}
   box(honey,LYING,D,59,7,W+4,2.4,15,.6);box(honey,LYING,D,61.4,7.6,W+8,2.2,17,.9)
   for(const c of [-1,0,1]){rod(0xffd9a0,LAMP,D+c*W/3,56.6,10,1.4,.7);lamp(D+c*W/3,52,13,0xffa850,1.5)}
   // A cardboard run comes down from the top shelf: somebody has been building.
   track([[D+W/2+34,-0.5],[D+W/2+22,-.5],[D+W/2-10,15.6],[D+W/2-34,15.6]],15,8)
   base(D+W/2+18,min(e-2,D+W/2+66),{depth:20,color:teal});plant(D+W/2+52,0,10,1.3,{leaves:22,spread:1.5});box(0xb23a2a,METAL,D+W/2+42,4.4,8,9,9,8,1.6)
   {
     const a=D+W/2+22,b=e-8,u=(a+b)/2,L=b-a
     for(const [i,y] of [24,42].entries()){
       const c=u+(i?-L*.12:L*.06),l=L*(i?.62:.8);box(honey,LYING,c,y,6,l,1.4,11,.3);for(const t of [-1,0,1])box(iron,METAL,c+t*l*.42,y-2.6,4,.8,5,7)
       if(i){books(c-l*.45,c-l*.12,y+.7,6,11);plant(c+l*.05,y+.7,6,.8,{spread:1.3});jar(c+l*.24,y+.7,6,0xb5542a,7);jar(c+l*.33,y+.7,6,0xd9a441,5.4);bowl(c+l*.44,y+.7,6,teal)}
       else{box(0xd09a58,CARD,c-l*.4,y+5.2,6,13,9,9,.3);box(tape,PLAIN,c-l*.4,y+9.8,6,2.4,.3,9.2);stackOn(c-l*.18,y+.7,6,16,9);turned(copper,METAL,[[0,0],[3,0],[4.4,2],[4,6],[2,7.4],[0,7.6]],c+l*.03,y+.7,6,18);books(c+l*.12,c+l*.3,y+.7,6,10);plant(c+l*.42,y+.7,6,.9,{spread:1.5,color:[0x6d9a3c,0x86ab48,0x4d7f38]})}
     }
     rod(0xffd9a0,LAMP,u,61,12,2.6,1);rod(teal,METAL,u,63,12,3.8,3.4,0,0,0,1.4);rod(iron,PLAIN,u,65,6,.5,14,PI/2);lamp(u,57,17,0xffa850,1.7)
     base(D+W/2+66,e-2,{depth:20,color:teal});box(cream,METAL,b-16,5.4,9,22,10.6,12,2.4);jar(b-34,0,9,0xb5542a,9,honey);jar(b-40,0,9,0xd9a441,7,honey)
   }
   // Door to the hall, painted terracotta.
   const door=D-W/2-32
   for(const s of [-1,1])box(cream,PLAIN,door+s*17,8,1,4,72,3.4,.6);box(cream,PLAIN,door,45,1.2,40,4.4,4,.7);box(0xb9552f,PLAIN,door,8,.4,30.4,70,1.6)
   for(const [y,b] of [[26,26],[-9,30]])for(const s of [-1,1]){box(0x7d3519,PLAIN,door+s*7,y,1.4,11.4,b,.5);box(0xc8623a,PLAIN,door+s*7,y,1.6,9.6,b-2,.7,.3)}
   turned(copper,METAL,[[0,0],[.8,0],[.7,1.6],[1.7,2.4],[1.6,3.8],[0,4.3]],door+12.6,7,1.2,14,PI/2)
   // Clock. Its hands are drawn below, since they move.
   clock=new T.Vector3(door-32,42,3.3).applyMatrix4(wall)
   rod(walnut,UPRIGHT,door-32,42,1.4,9.4,2.6,PI/2);rod(cream,PLAIN,door-32,42,2.6,8,1,PI/2);for(let i=0;i<12;i++)box(iron,PLAIN,door-32+6.6*sin(i*PI/6),42+6.6*cos(i*PI/6),3.2,i%3?.4:.8,1.7,.2,0,0,0,-i*PI/6)
   if(door-44>-e+6){const u=(door-20-e)/2-6;frame(u,14,1,24,17,(x,y,w)=>{box(0xe8a04a,PLAIN,x,y,w,22,15,.1);put(new T.CircleGeometry(4,24),0xfff0c0,PLAIN,x+4,y+1,w+.1);box(teal,PLAIN,x,y-5,w+.12,22,5,.1);put(new T.CircleGeometry(6,3,PI/2),oliveDark,PLAIN,x-5,y-1,w+.2)})}
 })

 // ---- South: board with race plans, shelves and a bench -------------------------------------
 side(mx,z1,PI,()=>{
   const h=width/2
   plain(width);base(-h+2,-h*.36);tiles(-h,-h*.36,-2,14);uppers(-h+24,-h*.4,28,58,{glass:i=>i%2===0});for(let i=0;i<3;i++)jar(-h+44+i*7,0,8,pick([0xb5542a,0xd9a441,0x7f9a4a]),9-i*1.5)
   box(0xc99555,CARD,-h*.55,6,10,17,12,13,.3,0,.25);box(tape,PLAIN,-h*.55,12.1,10,2.6,.3,13.2,0,0,.25)
   // Pinboard: the plan of the course, photos and a paper checkered flag.
   const B=h*.12
   box(walnut,UPRIGHT,B,31,.8,76,42,1.6,.5);box(0xc08a50,CARD,B,31,1.6,72,38,.6)
   box(cream,PLAIN,B-13,32,2.1,38,27,.2,0,0,0,.03);plan(B-13,32.4,2.3,33,20)
   for(const [u,y,c,t] of [[17,42,0xd9a441,-.1],[28,30,teal,.08],[15,24,terracotta,.05]]){box(cream,PLAIN,B+u,y,2.1,11,11,.2,0,0,0,t);box(c,PLAIN,B+u,y+1,2.3,9,7.4,.1,0,0,0,t);rod(0xb23a2a,PLAIN,B+u,y+5,2.8,.6,1.2,PI/2)}
   for(let i=0;i<8;i++)for(let j=0;j<4;j++)box((i+j)%2?iron:cream,PLAIN,B+18+i*2,14.4+j*2,2.2,2,2,.2)
   for(const s of [-1,1])rod(0xb23a2a,PLAIN,B-13+s*17,44,2.6,.7,1.2,PI/2)
   // Bench with cushions under it.
   box(honey,LYING,B,-9,10,84,2.6,19,.7);for(const s of [-1,1])box(walnut,UPRIGHT,B+s*37,-18.6,10,4,17,16,.5);for(const [i,c] of [terracotta,teal,0xd9a441,terracotta].entries())box(c,CLOTH,B-30+i*20,-1,6,16,14,6,2.4,-.3,0,.06*(i%2?1:-1))
   // Shelf of toys and models above a rail of aprons.
   const S=h*.7,L=h*.36
   for(const y of [22,40]){box(honey,LYING,S,y,6,L,1.4,11,.3);for(const t of [-1,1])box(iron,METAL,S+t*L*.4,y-2.6,4,.8,5,7)}
   books(S-L*.45,S-L*.1,22.7,6,11);plant(S+L*.3,22.7,6,.9,{spread:1.4});for(const [i,c] of [tape,orange].entries()){const u=S-L*.26+i*L*.42;box(c,METAL,u,44,6,11,3,6,.9);box(iron,PLAIN,u-.6,46.2,6,5.4,2,5,.7);for(const a of [-1,1])for(const b of [-1,1])rod(iron,PLAIN,u+a*3.7,42.6,6+b*3.2,1.9,1.8,PI/2)}
   plant(S+L*.42,40.7,6,.7);lamp(S,54,16,0xffa850,1.6);rod(0xffd9a0,LAMP,S,58,12,2.4,1);rod(iron,PLAIN,S,60,12,3.6,3,0,0,0,1.4);rod(iron,PLAIN,S,64,6,.5,14,PI/2)
   lamp(B,58,18,0xffa850,1.6);rod(0xffd9a0,LAMP,B,61,14,2.4,1);rod(iron,PLAIN,B,63,14,3.6,3,0,0,0,1.4);rod(iron,PLAIN,B,66,7,.5,16,PI/2)
   for(const [i,c] of [0xe39a35,teal].entries()){box(c,CLOTH,S-8+i*16,2,2,11,26,1.6,.8);rod(copper,METAL,S-8+i*16,16,2,.6,3,PI/2)}
   box(honey,LYING,S,17,1,L*.8,2.4,1.4,.4)
 })

 // ---- Floor, ceiling beams, lamps over the counter and the counter's own cupboards ------------
 list=[]
 box(0x9a7350,SLAB,mx,FLOOR-.5,mz,width+4,1,deep+4)
 box(cream,PLAIN,mx,TOP+.6,mz,width+4,1.2,deep+4)
 for(let i=0;i<5;i++)box(walnut,LYING,mx,TOP-2.4,z0+(i+.5)*deep/5,width,5,6,.5)
 {
   const cx=(counter.x0+counter.x1)/2,cz=(counter.z0+counter.z1)/2,cw=counter.x1-counter.x0,cd=counter.z1-counter.z0
   // Only the sides, so that a sink can hang in it.
   for(const s of [-1,1]){box(oliveDark,PLAIN,cx,(FLOOR-1.4)/2,cz+s*(cd/2-5),cw-8,-FLOOR-1.4,2);box(oliveDark,PLAIN,cx+s*(cw/2-5),(FLOOR-1.4)/2,cz,2,-FLOOR-1.4,cd-8)}
   box(iron,PLAIN,cx,FLOOR+1.5,cz,cw-12,3,cd-12)
   const hold=list
   for(const [x,z,turn,long] of [[cx,counter.z1-4,0,cw-8],[cx,counter.z0+4,PI,cw-8],[counter.x1-4,cz,PI/2,cd-8],[counter.x0+4,cz,-PI/2,cd-8]]){
     wall=new T.Matrix4().makeRotationY(turn).setPosition(x,0,z);const n=round(long/22),s=long/n
     for(let i=0;i<n;i++)front(-long/2+(i+.5)*s,-14.6,.2,s-1,22,{hinge:i%2?-1:1})
   }
   wall=new T.Matrix4();list=hold
   // Enamel shades on long flexes.
   for(const [i,[,z]] of pendants(counter).entries()){
     const c=[0x2f7f7a,0xd9853a,0x2f7f7a][i%3]
     rod(iron,PLAIN,cx,62,z,.35,24);turned(c,METAL,[[1.6,9],[2.2,8.6],[3,6.6],[8,3.4],[11,0],[11.3,-.3],[10.4,-.2],[7.4,2.8],[0,5]],cx,46,z,32)
     turned(cream,METAL,[[10.9,-.4],[11.6,-.4],[11.6,.3],[10.9,.3]],cx,46,z,32);put(new T.SphereGeometry(3.1,16,10),0xffd9a0,LAMP,cx,47.4,z)
     lamps.push([new T.Vector3(cx,42,z),new T.Color(0xffa850).multiplyScalar(1.7)])
   }
 }
 walls.push(mergeGeometries(list))

 const time={value:0},sun=new T.Vector3(-1,.13,-.42).normalize()
 const material=new T.ShaderMaterial({vertexColors:true,fog:true,vertexShader,fragmentShader:fragmentShader
   .replaceAll('LAMPS',lamps.length).replaceAll('PANES',panes.length).replaceAll('WINDOWS',x0.toFixed(1))
   .replaceAll('BOX0',`vec3(${[x0,FLOOR,z0].map(v=>v.toFixed(1))})`).replaceAll('BOX1',`vec3(${[x1,TOP,z1].map(v=>v.toFixed(1))})`),
   uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),low:{value:new T.Color(0x8a6468)},high:{value:new T.Color(0x7a7cac)},sun:{value:sun},time,noise,
     lampAt:{value:lamps.map(l=>l[0])},lampColor:{value:lamps.map(l=>l[1])},pane:{value:panes.map(p=>new T.Vector4(...p))}}})
 for(const g of walls){const o=new T.Mesh(g,material);o.name='room';o.matrixAutoUpdate=false;scene.add(o)}
 const ink=new T.MeshBasicMaterial({color:0x33283a}),hands=[[5,.9,60],[7,.55,1]].map(([l,w],i)=>{const o=new T.Mesh(new T.BoxGeometry(w,l,.2).translate(0,l*.4,i*.25),ink);o.position.copy(clock);o.rotation.set(0,-PI/2,0,'YXZ');scene.add(o);return o})
 const tell=()=>{const d=new Date(),m=d.getMinutes()+d.getSeconds()/60;hands[0].rotation.z=-(d.getHours()%12+m/60)*PI/6;hands[1].rotation.z=-m*PI/30}
 let told=0;tell()
 return t=>{if(t-told>1){told=t;tell()}time.value=t}
}
