// What rooms are built of: a small kit of shapes along a wall, and one material
// for all of them. The light in a room (lamps, window sun, shade in the corners)
// is worked out in the shader, so it costs no light sources and looks the same
// on every graphics level. Used by the Kitchen and the Playroom.
import {indexed} from './indexed.js'
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {noise} from './weather.js'
import {shelfCar} from './toybox.js'
const {PI,sin,cos,abs,min,max,round,floor}=Math
// What a surface is made of, see the shader.
export const PLAIN=0,UPRIGHT=1,LYING=2,TILE=3,SLAB=4,LAMP=5,GLASS=6,CARD=7,CLOTH=8,METAL=9,MURAL=10
export const honey=0xc98a45,walnut=0x7d4a26,teal=0x2f8a86,cream=0xf0dfba,terracotta=0xc8623a,copper=0xd07a42,iron=0x2b2a33,tape=0x2b6fd6,orange=0xe8742a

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
 else if(kind<9.5)gloss=1.;
 else{
  // A wall somebody painted: ranges of hills, one behind the other, under stars.
  float u=(q.x>q.z?at.z+300.:at.x),v=at.y;vec3 hill=c;
  vec2 s=vec2(u,v)/9.,id=floor(s),f=fract(s)-.5;float dice=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
  f+=.5*vec2(dice-.5,fract(dice*7.)-.5);float a=atan(f.y,f.x),star=length(f)*9./(.55+.5*dice+.22*cos(a*5.+dice*6.));
  c=mix(c,vec3(.92,.72,.34),step(.72,dice)*smoothstep(1.15,.95,star)*smoothstep(46.,54.,v));
  for(int i=0;i<4;i++){
   float k=float(i),h=HILLS-k*7.5+(9.-k)*sin(u*(.021+.006*k)+k*2.1)+4.*sin(u*(.058+.011*k)+k*4.);
   c=mix(c,hill*mix(vec3(.86,.84,.92),vec3(.30,.42,.50),k/3.),smoothstep(.3,-.3,v-h));
   if(i==1){float peak=h-7.+2.2*sin(u*.5)+1.2*sin(u*1.1);c=mix(c,vec3(.80,.78,.78),smoothstep(.3,-.3,v-h)*smoothstep(-.3,.3,v-peak)*smoothstep(HILLS-6.,HILLS-2.,h));}
  }
 }
 // Shade: violet from above and behind, a little warm light back off the floor.
 vec3 light=mix(low,high,n.y*.5+.5);
 // Corners, and the gap under the ceiling, get less of it.
 vec3 room=min(at-BOX0,BOX1-at);
 float corner=(1.-.42*exp(-room.x*.05)*(1.-q.x))*(1.-.42*exp(-room.z*.05)*(1.-q.z))*(1.-.45*exp(-room.y*.07)*(1.-q.y));
 light*=corner;
 // Low sun through the windows, with their bars.
 float reach=(at.SIDE-(WINDOWS))/-sun.SIDE,lit=0.;vec3 hit=at+sun*reach;
 for(int i=0;i<PANES;i++){
  vec2 d=abs(hit.ACROSS-pane[i].xy)-pane[i].zw,e=abs(hit.ACROSS-pane[i].xy);
  float in1=smoothstep(.9,-.9,max(d.x,d.y)),bars=smoothstep(.3,1.3,min(e.x,e.y));
  lit=max(lit,in1*bars);
 }
 light+=vec3(3.5,1.5,.55)*lit*max(0.,dot(n,sun))*step((WINDOWS)+4.,at.SIDE);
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

// The room reaches from x0 to x1 and z0 to z1, FLOOR to TOP. `wallColor`: bare
// walls. `curtains`: cloth and the band that holds it.
export function roomKit({x0,x1,z0,z1,FLOOR,TOP,wallColor=0x9cb0b2,wallKind=PLAIN,curtains=[0xe39a35,terracotta],seed=77}){
 const rand=()=>(seed=seed*16807%2147483647)/2147483647,pick=list=>list[floor(rand()*list.length)]
 const lamps=[],panes=[],walls=[],tone=new T.Color(),M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),P=new T.Vector3(),ONE=new T.Vector3(1,1,1)
 let list=[],wall=new T.Matrix4()
 // ---- Building blocks. Along a wall: u to the right, y up, w out into the room.
 function put(g,color,stuff,u,y,w,rx=0,ry=0,rz=0){
   g=indexed(g)
   g.applyMatrix4(M.compose(P.set(u,y,w),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')),ONE).premultiply(wall))
   const n=g.attributes.position.count,c=new Float32Array(n*3),k=new Float32Array(n).fill(stuff)
   tone.set(color);for(let i=0;i<n;i++)tone.toArray(c,i*3)
   g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('stuff',new T.BufferAttribute(k,1));g.deleteAttribute('uv')
   list.push(g)
 }
 const box=(color,stuff,u,y,w,a,b,c,r=0,rx=0,ry=0,rz=0)=>put(r?new RoundedBoxGeometry(a,b,c,1,min(r,a/2.01,b/2.01,c/2.01)):new T.BoxGeometry(a,b,c),color,stuff,u,y,w,rx,ry,rz)
 const rod=(color,stuff,u,y,w,r,h,rx=0,ry=0,rz=0,top=r)=>put(new T.CylinderGeometry(top,r,h,max(r,top)>1?28:14),color,stuff,u,y,w,rx,ry,rz)
 const turned=(color,stuff,points,u,y,w,k=20,rx=0,ry=0,rz=0)=>put(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k),color,stuff,u,y,w,rx,ry,rz)
 const lamp=(u,y,w,color=0xffb560,strength=1)=>{const p=new T.Vector3(u,y,w).applyMatrix4(wall);lamps.push([p,new T.Color(color).multiplyScalar(strength)])}
 // Where a place on this wall is in the room, for things that move.
 const spot=(u,y,w)=>new T.Vector3(u,y,w).applyMatrix4(wall)
 // Start a wall that faces into the room. Its middle is u=0.
 function side(x,z,turn,build){
   list=[];wall=new T.Matrix4().makeRotationY(turn).setPosition(x,0,z);build();walls.push(mergeGeometries(list));list=[];wall=new T.Matrix4()
 }
 const crockery=[cream,cream,teal,0xd9a441,0x9fc4bd,terracotta]
 const cup=(u,y,w,c=pick(crockery),k=1)=>{turned(c,METAL,[[0,0],[1.2*k,0],[1.7*k,.5*k],[1.9*k,3.2*k],[1.7*k,3.2*k],[1.5*k,.8*k],[0,.6*k]],u,y,w,14);put(new T.TorusGeometry(.95*k,.24*k,5,10),c,METAL,u+2.1*k,y+1.8*k,w)}
 const bowl=(u,y,w,c=pick(crockery),k=1)=>turned(c,METAL,[[0,0],[1.6*k,0],[1.8*k,.4*k],[3.4*k,2.2*k],[3.8*k,3.4*k],[3.5*k,3.4*k],[2.8*k,1.9*k],[0,.9*k]],u,y,w,18)
 const plates=(u,y,w,n,c=cream)=>{for(let i=0;i<n;i++)turned(i%3===2?teal:c,METAL,[[0,0],[2,0],[3.9,.6],[4,.85],[2.2,.4],[0,.4]],u,y+i*.55,w,18)}
 const jar=(u,y,w,c,h=6,lid=walnut)=>{turned(c,METAL,[[0,0],[2.1,0],[2.3,.4],[2.3,h*.8],[1.8,h*.92],[1.8,h],[0,h]],u,y,w,28);rod(lid,UPRIGHT,u,y+h+.5,w,2.05,1.2)}
 const spines=[0xa8392b,0x2f6f6a,0xd49a3a,0x3b4f86,0xe5d3ab,0x6b7a33,0x8a4a6b]
 function books(a,b,y,w,h=10){
   // One that leans takes the room it needs, and none stands past the end of the row.
   for(let u=a;u<b;){
     const t=1.1+rand()*1.6,k=h*(.72+.28*rand()),lean=rand()<.12?.16:0,wide=t+k*lean,m=u+wide/2,c=pick(spines),deep=6.4+rand(),band=rand()<.4;u+=wide
     if(u>b+.1)continue
     box(c,PLAIN,m,y+k/2+t*lean/2,w,t-.12,k,deep,.2,0,0,lean);if(band)box(0xe8c86a,PLAIN,m-k*.25*lean,y+k*.75,w+3.5+.1,t*.7,.5,.2)
   }
 }
 // Broad leaves on bent stalks in a clay pot.
 // Beside a wall it grows away from it: `w` is the way to the wall.
 function plant(u,y,w,k=1,{leaves=16,spread=1,color=[0x3f7a35,0x568f3a,0x2f6338]}={}){
   turned(terracotta,PLAIN,[[0,0],[2.6*k,0],[3.5*k,5*k],[4*k,5*k],[4*k,6.4*k],[3.4*k,6.4*k],[3.2*k,5.4*k],[0,5.4*k]],u,y,w,28)
   for(let i=0;i<leaves;i++){
     const a=i*2.4,up=(.35+.65*rand())*8*k,out=(2+rand()*4)*k*spread,reach=-cos(a)*(out*.35+6.1*k),room=w-2.4-1.8*k*abs(sin(a)),f=w<20&&reach>room?max(.1,room/reach):1,g=new T.PlaneGeometry(3.4*k,8*k,2,5),p=g.attributes.position
     for(let j=0;j<p.count;j++){const v=p.getY(j)/(8*k)+.5,x=p.getX(j)*sin(PI*min(1,v*.93+.07))**.8;p.setXYZ(j,x,out*.4+v*7.6*k*.72,-abs(x)*.25+up*sin(v*2.1)*.5*-1+0);p.setXYZ(j,x,5*k+up*sin(v*2.2)*.9,(out*.35+v*7.6*k*.8)*f-abs(x)*.2)}
     g.computeVertexNormals();const back=g.clone().toNonIndexed(),q=back.attributes.position.array
     for(let j=0;j<q.length;j+=9)for(let m=0;m<3;m++){const t=q[j+m];q[j+m]=q[j+3+m];q[j+3+m]=t}
     back.computeVertexNormals();const c=pick(color);put(g,c,PLAIN,u,y,w,0,a);put(back,c,PLAIN,u,y,w,0,a)
   }
 }
 const frame=(u,y,w,a,b,inside)=>{box(walnut,UPRIGHT,u,y,w,a+2.4,b+2.4,1.2,.4);box(cream,PLAIN,u,y,w+.7,a,b,.2);inside?.(u,y,w+.9)}
 // Bare wall from the floor to the ceiling, with skirting and a rail.
 function plain(width,holes=[],doors=[]){
   let edges=[-width/2,...holes.flatMap(([u,,a])=>[u-a/2,u+a/2]),width/2]
   for(let i=0;i<edges.length;i+=2)box(wallColor,wallKind,(edges[i]+edges[i+1])/2,(FLOOR+TOP)/2,-1,edges[i+1]-edges[i],TOP-FLOOR,2)
   for(const [u,y,a,b] of holes){box(wallColor,wallKind,u,(FLOOR+y-b/2)/2,-1,a,y-b/2-FLOOR,2);box(wallColor,wallKind,u,(TOP+y+b/2)/2,-1,a,TOP-y-b/2,2)}
   box(cream,PLAIN,0,TOP-2,.8,width,4,3.4,1);box(cream,PLAIN,0,TOP-5,.4,width,1.4,1.6,.5)
   // The skirting leaves the doors free: [from, to] along the wall.
   const ends=[-width/2,...doors.flat(),width/2]
   for(let i=0;i<ends.length;i+=2)box(cream,PLAIN,(ends[i]+ends[i+1])/2,FLOOR+3,.5,ends[i+1]-ends[i],6,1.6,.5)
 }
 const tiles=(a,b,y0,y1)=>box(teal,TILE,(a+b)/2,(y0+y1)/2,.35,b-a,y1-y0,.7)
 // `sill`: how deep it is. What stands on a bench below needs a narrow one.
 function windowAt(u,y,a,b,{curtain=true,sill=9}={}){
   put(new T.PlaneGeometry(a+60,b+60),0xffffff,GLASS,u,y,-22)
   for(const s of [-1,1]){box(cream,PLAIN,u+s*(a/2+1.2),y,.6,3.2,b+5.6,3.4,.5);box(cream,PLAIN,u+s*a/2,y,-1.6,1.4,b,4)
     box(cream,PLAIN,u,y+s*(b/2+1.2),.6,a+5.6,3.2,3.4,.5)}
   box(cream,PLAIN,u,y,-1,1.5,b,2,.3);box(cream,PLAIN,u,y,-1,a,1.5,2,.3)
   for(const s of [-1,1]){box(cream,PLAIN,u+s*a/4,y,-1,.7,b,1.2);box(cream,PLAIN,u,y+s*b/4,-1,a,.7,1.2)}
   box(honey,LYING,u,y-b/2-2.6,sill/2-1.1,a+10,1.8,sill,.5)
   if(curtain){
     rod(copper,METAL,u,y+b/2+6,4.6,.5,a+30,0,0,PI/2)
     for(const s of [-1,1]){
       const wide=13,g=new T.PlaneGeometry(wide,b+7.4,26,8),p=g.attributes.position
       for(let j=0;j<p.count;j++){const v=(p.getY(j)/(b+7.4)+.5),x=p.getX(j),pinch=1-.45*Math.exp(-(((v-.36)/.16)**2));p.setXYZ(j,s*wide/2+(x-s*wide/2)*pinch,p.getY(j),1.3*sin(x*2.3)*(.6+.4*v))}
       g.computeVertexNormals();put(g,curtains[0],CLOTH,u+s*(a/2+4),y+2.3,4.6)
       box(curtains[1],CLOTH,u+s*(a/2+7),y-b*.17,4.8,9.4,2.2,3.6,.8)
     }
   }
 }
 let small=null
 // A small car seen from the side, turned by `turn`.
 function toyCar(u,y,w,c,k=1,turn=0){
   const paints={body:[c,METAL],glass:[0x27364a,METAL],dark:[iron,PLAIN],trim:[c===cream?honey:cream,METAL],lamp:[0xc23a2c,METAL]}
   for(const [g,part] of small??=shelfCar())put(g.clone().scale(2.05*k,2.05*k,2.05*k),...paints[part],u,y,w,0,turn)
 }
 // Cardboard track with blue tape on its edges, from one ledge to another. It
 // stands on legs, but not where a point says that it lies on something: [u, y, true].
 function track(points,w,width=9){
   for(let i=1;i<points.length;i++){
     const [a,b]=[points[i-1],points[i]],du=b[0]-a[0],dy=b[1]-a[1],long=Math.hypot(du,dy),turn=Math.atan2(dy,du),u=(a[0]+b[0])/2,y=(a[1]+b[1])/2
     box(0xd09a58,CARD,u,y,w,long+.4,1.1,width,.2,0,0,turn)
     // Strips over the edge, and one across every joint.
     const n=max(1,round(long/11));for(let k=0;k<n;k++){const t=(k+.5)/n;for(const s of [-1,1])box(tape,PLAIN,a[0]+du*t,a[1]+dy*t,w+s*(width/2-.7),4.2,1.4,1.9,0,0,0,turn)}
     box(tape,PLAIN,a[0],a[1]+.08,w,2.2,1.3,width+.3,0,0,0,turn)
     if(!a[2]&&(a[1]>4||b[1]>4))for(const t of [.3,.75]){const q=a[1]+dy*t;if(q>3)box(0xc08a4a,CARD,a[0]+du*t,q/2-.4,w,3.2,q-.6,width-2,.2)}
   }
 }

 // Things that stand free in the room, in its own coordinates. Inside, `facing`
 // builds a part that looks some way.
 function middle(build){
   list=[];wall=new T.Matrix4()
   build((x,z,turn,part)=>{wall=new T.Matrix4().makeRotationY(turn).setPosition(x,0,z);part();wall=new T.Matrix4()})
   walls.push(mergeGeometries(list));list=[]
 }
 // One shape of its own, for something that moves.
 function loose(build){list=[];wall=new T.Matrix4();build();const g=mergeGeometries(list);list=[];return g}
 // Everything into the scene. sun: the way to it. windows: the axis the windows
 // face and where their wall is. Returns update(time), with the material on it.
 function finish(scene,{sun:to,windows:[axis,at],low=0x8a6468,high=0x7a7cac,hills=40}){
 const time={value:0},sun=new T.Vector3(...to).normalize()
 const material=new T.ShaderMaterial({vertexColors:true,fog:true,vertexShader,fragmentShader:fragmentShader
   .replaceAll('LAMPS',lamps.length).replaceAll('PANES',panes.length).replaceAll('WINDOWS',at.toFixed(1)).replaceAll('SIDE',axis).replaceAll('ACROSS',axis==='x'?'zy':'xy').replaceAll('HILLS',hills.toFixed(1))
   .replaceAll('BOX0',`vec3(${[x0,FLOOR,z0].map(v=>v.toFixed(1))})`).replaceAll('BOX1',`vec3(${[x1,TOP,z1].map(v=>v.toFixed(1))})`),
   uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),low:{value:new T.Color(low)},high:{value:new T.Color(high)},sun:{value:sun},time,noise,
     lampAt:{value:lamps.map(l=>l[0])},lampColor:{value:lamps.map(l=>l[1])},pane:{value:panes.map(p=>new T.Vector4(...p))}}})
 for(const g of walls){const o=new T.Mesh(g,material);o.name='room';o.matrixAutoUpdate=false;scene.add(o)}
 return Object.assign(t=>{time.value=t},{material})
 }
 return {rand,pick,lamps,panes,put,box,rod,turned,lamp,spot,side,middle,loose,finish,cup,bowl,plates,jar,books,plant,frame,plain,tiles,windowAt,track,toyCar}
}
