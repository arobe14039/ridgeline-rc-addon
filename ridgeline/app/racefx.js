// Effects for races: smoke, dust, sparks, loose nuts, rings and confetti, all
// drawn as one batch of flat pictures that face the camera.
import * as T from 'three'
import {texture} from './vehicle.js'
const {sin,cos,min,max,abs,random,PI,floor,exp}=Math
const cells={puff:0,nut:1,glow:2,arc:3,ring:4,paper:5,smoke:6,spark:7,clod:8,blade:9,drop:10,lint:11,curl:12,scrap:13,ember:7,glint:14,brick:15}
// Drift sparks and boost flames share these: none, blue, orange, purple.
export const SPARKS=[0xffffff,0x4aa8ff,0xff8420,0xc266ff]
// Dust from the road, and smoke from tires and motors.
export const DUST=0xcbbda6,SMOKE=0xb9b9bb
const PARTY=[0xf0702b,0xe9e4da,0x3f7fa8,0xd9a53a,0x2c3138]

function atlas(){
 return texture(1024,1024,c=>{
   const S=256,at=(i,run)=>{c.save();c.beginPath();c.rect(i%4*S,floor(i/4)*S,S,S);c.clip();c.translate(i%4*S+S/2,floor(i/4)*S+S/2);run();c.restore()}
   const soft=(x,y,r,stops)=>{const g=c.createRadialGradient(x,y,0,x,y,r);for(const [at,a] of stops)g.addColorStop(at,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
   // Many faint blobs make a cloud with a ragged edge. The same one every time.
   const cloud=(seed,n,spread,a)=>{let k=seed;const rand=()=>(k=k*16807%2147483647)/2147483647;for(let i=0;i<n;i++){const t=rand()*7,d=rand()**.7*spread,r=22+rand()*34*(1-d/spread*.4);soft(d*cos(t),d*sin(t),r,[[0,a],[.5,a*.55],[1,0]])}}
   c.clearRect(0,0,1024,1024)
   at(0,()=>cloud(71,46,66,.2))
   at(1,()=>{
     c.beginPath();for(let i=0;i<6;i++)c.lineTo(104*sin(i*PI/3),104*cos(i*PI/3));c.closePath();c.arc(0,0,50,0,2*PI,true)
     const g=c.createLinearGradient(-90,-90,90,90);g.addColorStop(0,'#fff');g.addColorStop(.5,'#9a9aa0');g.addColorStop(1,'#55555c');c.fillStyle=g;c.fill('evenodd')
   })
   at(2,()=>soft(0,0,122,[[0,1],[.35,.5],[1,0]]))
   at(3,()=>{const line=[[8,-116],[-16,-70],[10,-38],[-12,2],[16,34],[-6,70],[4,116]];c.lineJoin='round';for(const [w,a] of [[26,.12],[13,.3],[5,1]]){c.beginPath();for(const [x,y] of line)c.lineTo(x,y);c.lineWidth=w;c.strokeStyle='rgba(255,255,255,'+a+')';c.stroke()}})
   at(4,()=>{const g=c.createRadialGradient(0,0,78,0,0,122);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.75,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-128,-128,256,256)})
   at(5,()=>{c.fillStyle='#fff';c.fillRect(-70,-42,140,84)})
   at(6,()=>cloud(29,60,58,.13))
   at(7,()=>soft(0,0,120,[[0,1],[.16,1],[.3,.35],[1,0]]))
   // What wheels throw up. White to grey, so that the color of the floor tints it.
   const shape=(list,fill='#fff')=>{c.beginPath();for(const [x,y] of list)c.lineTo(x,y);c.closePath();c.fillStyle=fill;c.fill()}
   at(8,()=>{shape([[-84,18],[-52,-62],[14,-88],[78,-44],[92,30],[34,84],[-44,76]]);shape([[-84,18],[-44,76],[34,84],[92,30],[20,22],[-30,40]],'#a9a9a9');shape([[-52,-62],[14,-88],[4,-38],[-34,-20]],'#fff')})
   at(9,()=>{const g=c.createLinearGradient(0,110,0,-110);g.addColorStop(0,'#9a9a9a');g.addColorStop(1,'#fff');c.beginPath();c.moveTo(-34,108);c.quadraticCurveTo(-52,-20,30,-112);c.quadraticCurveTo(46,-10,40,108);c.closePath();c.fillStyle=g;c.fill()})
   at(10,()=>{c.beginPath();c.arc(0,22,70,0,7);c.fillStyle='rgba(255,255,255,.78)';c.fill();shape([[-52,-22],[0,-108],[52,-22]],'rgba(255,255,255,.78)');c.beginPath();c.arc(-22,4,22,0,7);c.fillStyle='#fff';c.fill()})
   at(11,()=>{c.strokeStyle='#fff';c.lineWidth=9;c.lineCap='round';let k=5;const rand=()=>(k=k*16807%2147483647)/2147483647;for(let i=0;i<13;i++){const a=rand()*7,b=rand()*7;c.beginPath();c.moveTo(70*cos(a),70*sin(a));c.quadraticCurveTo(60*cos(b),60*sin(b),84*cos(a+2),84*sin(a+2));c.stroke()}})
   at(12,()=>{c.lineCap='round';for(const [w,s] of [[40,'#a4a4a4'],[24,'#fff']]){c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.arc(0,10,62,.4,5.2);c.stroke()}})
   at(13,()=>{shape([[-90,-50],[20,-74],[88,-30],[72,58],[-30,70],[-80,34]]);shape([[20,-74],[88,-30],[30,-22]],'#b4b4b4')})
   at(14,()=>{shape([[0,-112],[16,-16],[112,0],[16,16],[0,112],[-16,16],[-112,0],[-16,-16]])})
   at(15,()=>{shape([[-78,-30],[78,-30],[78,70],[-78,70]]);shape([[-78,30],[78,30],[78,70],[-78,70]],'#a6a6a6');for(const x of [-42,42])shape([[x-24,-62],[x+24,-62],[x+24,-28],[x-24,-28]],'#e4e4e4')})
 })
}
export function createRaceFx(height){
 const MOST=760,quad=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry()
 let limit=MOST,dots=[]
 g.index=quad.index;g.setAttribute('position',quad.attributes.position)
 const put=(name)=>{const a=new T.InstancedBufferAttribute(new Float32Array(MOST*4),4).setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a}
 const at=put('at'),tint=put('tint'),how=put('how')
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{map:{value:null}},
   vertexShader:`attribute vec4 at,tint,how;varying vec2 u;varying vec4 k;varying float glow;
void main(){float s=sin(how.x),c=cos(how.x);vec2 p=position.xy*vec2(how.w,1.)*at.w;vec4 m=modelViewMatrix*vec4(at.xyz,1.);m.xy+=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
float i=floor(how.y+.5);u=(vec2(mod(i,4.),3.-floor(i/4.))+position.xy*.98+.5)/4.;k=tint;
// Nothing right in front of the lens.
k.a*=smoothstep(1.2,3.6,-m.z);glow=how.z;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform sampler2D map;varying vec2 u;varying vec4 k;varying float glow;
void main(){vec4 t=texture2D(map,u);float a=t.a*k.a;if(a<.004)discard;gl_FragColor=vec4(t.rgb*k.rgb*(1.+glow*.6),1.);
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-glow*.75));}`})
 const o=new T.Mesh(g,material);o.frustumCulled=false;o.renderOrder=8;o.name='race-effects';o.userData.item=true
 const color=new T.Color()
 function add(kind,p,{v=[0,0,0],size=.5,grow=0,life=.5,tint:hue=0xffffff,alpha=1,spin=0,turn=0,fall=0,drag=0,glow=0,wide=1,ground=false,flutter=false}={}){
   if(dots.length>=limit){if(kind==='puff'||kind==='smoke'||cells[kind]>7)return;dots.shift()}
   color.setHex(hue)
   const [x,y,z]=Array.isArray(p)?p:[p.x,p.y,p.z]
   dots.push({x,y,z,vx:v[0],vy:v[1],vz:v[2],size,grow,life,left:life,r:color.r,g:color.g,b:color.b,alpha,spin,turn,fall,drag,glow,wide,ground,flutter,cell:cells[kind]})
 }
 const off=n=>(random()-.5)*2*n
 const api={object:o,add,off,
   // Fewer on slow devices.
   set simple(v){limit=v?230:MOST},
   ready(){material.uniforms.map.value??=atlas()},
   puffs(p,n=6,{tint=DUST,size=.7,force=2,life=.6,alpha=.5,v=[0,0,0]}={}){for(let i=0;i<n;i++)add('puff',[p.x+off(.4),p.y+random()*.25,p.z+off(.4)],{v:[v[0]+off(force),v[1]+.25+random()*force*.35,v[2]+off(force)],size:size*(.7+random()*.7),grow:1.2,life:life*(.7+random()*.6),alpha,tint,spin:off(1),turn:random()*6,drag:3.5})},
   // Hot sparks that fall, and now and then a nut that came loose.
   sparks(p,n=8,{force=4,tint=0xffc46a,nuts=0}={}){
     for(let i=0;i<n;i++){const a=random()*2*PI,f=force*(.4+random()*.8);add('spark',p,{v:[cos(a)*f,1+random()*force*.7,sin(a)*f],size:.12+random()*.12,life:.25+random()*.35,tint,glow:.8,fall:12,drag:.8})}
     for(let i=0;i<nuts;i++)add('nut',p,{v:[off(force*.6),2.4+random()*2,off(force*.6)],size:.14,life:.9,tint:i%2?0xc9ccd2:0xd9a53a,spin:off(12),fall:12,ground:true})
   },
   ring(p,size=6,tint=0xffffff,life=.4,alpha=.45){add('ring',p,{size:.6,grow:size/life,life,tint,alpha})},
   confetti(p,n=30,force=6){for(let i=0;i<n;i++)add('paper',[p.x+off(.6),p.y+.3,p.z+off(.6)],{v:[off(force),force*(.5+random()*.9),off(force)],size:.12+random()*.08,life:1.6+random()*1.2,tint:PARTY[i%PARTY.length],spin:off(9),turn:random()*6,fall:7,drag:1.7,flutter:true,ground:true})},
   // A handful thrown towards (dx, dz).
   toss(p,dx,dz,n=8,force=13){for(let i=0;i<n;i++){const f=force*(.45+random());add('paper',[p.x+off(.8),p.y+random()*.8,p.z+off(.8)],{v:[dx*f+off(3),7+random()*6,dz*f+off(3)],size:.5+random()*.3,life:2.6+random()*1.6,tint:PARTY[i%PARTY.length],spin:off(9),turn:random()*6,fall:7,drag:1.2,flutter:true,ground:true})}},
   clear(){dots=[]},
   update(dt){
     let n=0
     dots=dots.filter(d=>(d.left-=dt)>0)
     for(const d of dots){
       const k=exp(-d.drag*dt);d.vx*=k;d.vz*=k;d.vy=d.vy*k-d.fall*dt
       d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.turn+=d.spin*dt;d.size+=d.grow*dt
       if(d.ground&&d.vy<0&&d.y-height(d.x,d.z,d.y+1)<.05){d.vx=d.vz=d.vy=d.fall=d.spin=0;d.flutter=false}
       const s=d.size,a=d.alpha*min(1,d.left/d.life*3.2)
       at.setXYZW(n,d.x,d.y,d.z,s);tint.setXYZW(n,d.r,d.g,d.b,a)
       how.setXYZW(n++,d.turn,d.cell,d.glow,d.wide*(d.flutter?.15+.85*abs(sin(d.turn*1.7)):1))
     }
     g.instanceCount=n;o.visible=n>0
     if(n)for(const b of [at,tint,how]){b.clearUpdateRanges();b.addUpdateRange(0,n*4);b.needsUpdate=true}
   }}
 g.instanceCount=0
 return api
}
