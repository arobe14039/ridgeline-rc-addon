// Cartoon effects for races: puffs, stars, sparks, rings, confetti and comic
// words, all drawn as one batch of flat pictures that face the camera.
import * as T from 'three'
import {texture} from './vehicle.js'
const {sin,cos,min,max,abs,random,PI,floor,exp}=Math
export const WORDS=['BONK!','ZAP!','SPLAT!','PFFT!','HONK!','POP!','YOINK!','WHOOPS!']
const cells={puff:0,star:1,glow:2,bolt:3,ring:4,paper:5,streak:6,spark:7}
WORDS.forEach((w,i)=>{cells[w]=8+i})
// Drift sparks and boost flames share these: none, blue, orange, purple.
export const SPARKS=[0xffffff,0x35b6ff,0xff7a00,0xd94dff]
const PARTY=[0xff3d6e,0xffd23c,0x37d67a,0x35b6ff,0xb45cff,0xff8a2a]

function atlas(){
 return texture(1024,1024,c=>{
   const S=256,at=(i,run)=>{c.save();c.beginPath();c.rect(i%4*S,floor(i/4)*S,S,S);c.clip();c.translate(i%4*S+S/2,floor(i/4)*S+S/2);run();c.restore()}
   const ink='#1b1226',spikes=(n,a,b,turn=0)=>{c.beginPath();for(let i=0;i<n*2;i++){const r=i%2?b:a,t=i/n*PI+turn;c.lineTo(r*sin(t),-r*cos(t))}c.closePath()}
   c.clearRect(0,0,1024,1024);c.lineJoin='round'
   at(0,()=>{
     const lobes=[[0,0,66],[-48,16,44],[48,18,46],[-24,-40,44],[30,-38,40],[2,46,40]]
     c.fillStyle='rgba(27,18,38,.55)';for(const [x,y,r] of lobes){c.beginPath();c.arc(x,y,r+7,0,7);c.fill()}
     c.fillStyle='#d4d4e2';for(const [x,y,r] of lobes){c.beginPath();c.arc(x,y,r,0,7);c.fill()}
     c.fillStyle='#fff';for(const [x,y,r] of lobes){c.beginPath();c.arc(x-5,y-9,r*.86,0,7);c.fill()}
   })
   at(1,()=>{spikes(5,108,50);c.strokeStyle=ink;c.lineWidth=20;c.stroke();c.fillStyle='#fff';c.fill()})
   at(2,()=>{const g=c.createRadialGradient(0,0,4,0,0,122);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-128,-128,256,256)})
   at(3,()=>{c.beginPath();for(const [x,y] of [[20,-112],[-58,14],[-8,14],[-28,112],[58,-22],[6,-22],[44,-112]])c.lineTo(x,y);c.closePath();c.strokeStyle=ink;c.lineWidth=18;c.stroke();c.fillStyle='#fff';c.fill()})
   at(4,()=>{c.lineWidth=20;c.strokeStyle='#fff';c.beginPath();c.arc(0,0,104,0,7);c.stroke();c.lineWidth=6;c.globalAlpha=.6;c.beginPath();c.arc(0,0,84,0,7);c.stroke()})
   at(5,()=>{c.fillStyle='#fff';c.fillRect(-70,-42,140,84)})
   at(6,()=>{const g=c.createLinearGradient(0,-120,0,120);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.7,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.ellipse(0,0,13,120,0,0,7);c.fill()})
   at(7,()=>{spikes(4,118,22);c.fillStyle='#fff';c.fill()})
   const paint=[['#ffd23c','#ff3b3b'],['#7df3ff','#5a2bff'],['#ff8ab3','#d4145a'],['#c8ff5a','#2f8f1a'],['#fff','#ff2f3a'],['#fff','#17a6e0'],['#ffe34a','#ff5a1f'],['#ffe34a','#7a3cff']]
   WORDS.forEach((w,i)=>at(8+i,()=>{
     spikes(12,126,88,.13);c.fillStyle=ink;c.fill();spikes(12,114,82,.13);c.fillStyle=paint[i][1];c.fill()
     c.rotate(-.12);let size=88;do c.font=--size+'px B';while(c.measureText(w).width>186)
     c.textAlign='center';c.textBaseline='middle';c.lineWidth=24;c.strokeStyle=ink;c.strokeText(w,0,4);c.fillStyle=paint[i][0];c.fillText(w,0,4)
   }))
 })
}
export function createRaceFx(height){
 const MOST=440,quad=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry()
 let limit=MOST,dots=[]
 g.index=quad.index;g.setAttribute('position',quad.attributes.position)
 const put=(name)=>{const a=new T.InstancedBufferAttribute(new Float32Array(MOST*4),4).setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a}
 const at=put('at'),tint=put('tint'),how=put('how')
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{map:{value:null}},
   vertexShader:`attribute vec4 at,tint,how;varying vec2 u;varying vec4 k;varying float glow;
void main(){float s=sin(how.x),c=cos(how.x);vec2 p=position.xy*vec2(how.w,1.)*at.w;vec4 m=modelViewMatrix*vec4(at.xyz,1.);m.xy+=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
float i=floor(how.y+.5);u=(vec2(mod(i,4.),3.-floor(i/4.))+position.xy*.98+.5)/4.;k=tint;glow=how.z;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform sampler2D map;varying vec2 u;varying vec4 k;varying float glow;
void main(){vec4 t=texture2D(map,u);float a=t.a*k.a;if(a<.004)discard;gl_FragColor=vec4(t.rgb*k.rgb*(1.+glow*.6),1.);
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-glow*.75));}`})
 const o=new T.Mesh(g,material);o.frustumCulled=false;o.renderOrder=8;o.name='race-effects';o.userData.item=true
 const color=new T.Color()
 function add(kind,p,{v=[0,0,0],size=.5,grow=0,life=.5,tint:hue=0xffffff,alpha=1,spin=0,turn=0,fall=0,drag=0,glow=0,wide=1,ground=false,pop=false,flutter=false}={}){
   if(dots.length>=limit){if(kind==='puff')return;dots.shift()}
   color.setHex(hue)
   const [x,y,z]=Array.isArray(p)?p:[p.x,p.y,p.z]
   dots.push({x,y,z,vx:v[0],vy:v[1],vz:v[2],size,grow,life,left:life,r:color.r,g:color.g,b:color.b,alpha,spin,turn,fall,drag,glow,wide,ground,pop,flutter,cell:cells[kind]})
 }
 const off=n=>(random()-.5)*2*n
 const api={object:o,add,off,
   // Fewer on slow devices.
   set simple(v){limit=v?170:MOST},
   ready(){material.uniforms.map.value??=atlas()},
   puffs(p,n=6,{tint=0xffffff,size=.7,force=2,life=.55,v=[0,0,0]}={}){for(let i=0;i<n;i++)add('puff',[p.x+off(.4),p.y+random()*.3,p.z+off(.4)],{v:[v[0]+off(force),v[1]+.4+random()*force*.6,v[2]+off(force)],size:size*(.6+random()*.7),grow:1.1,life:life*(.7+random()*.6),tint,spin:off(2),turn:random()*6,drag:3})},
   stars(p,n=7,{force=5,tint=0xffd83c,size=.42,life=.7}={}){for(let i=0;i<n;i++){const a=i/n*2*PI+random();add('star',p,{v:[cos(a)*force*(.6+random()*.5),2+random()*force*.8,sin(a)*force*(.6+random()*.5)],size:size*(.7+random()*.6),life:life*(.7+random()*.6),tint,spin:off(9),fall:11,drag:.6})}},
   word(w,p,size=2.1){add(w,[p.x,p.y+1.15,p.z],{v:[off(.4),1.3,off(.4)],size,life:.85,pop:true,drag:2})},
   ring(p,size=6,tint=0xffffff,life=.4){add('ring',p,{size:.6,grow:size/life,life,tint,glow:.4})},
   confetti(p,n=50,force=7){for(let i=0;i<n;i++)add('paper',[p.x+off(.6),p.y+.3,p.z+off(.6)],{v:[off(force),force*(.5+random()*.9),off(force)],size:.16+random()*.14,life:1.8+random()*1.6,tint:PARTY[i%PARTY.length],spin:off(12),turn:random()*6,fall:7,drag:1.7,flutter:true,ground:true})},
   party:PARTY,
   clear(){dots=[]},
   update(dt){
     let n=0
     dots=dots.filter(d=>(d.left-=dt)>0)
     for(const d of dots){
       const k=exp(-d.drag*dt);d.vx*=k;d.vz*=k;d.vy=d.vy*k-d.fall*dt
       d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.turn+=d.spin*dt;d.size+=d.grow*dt
       if(d.ground&&d.vy<0&&d.y-height(d.x,d.z,d.y+1)<.05){d.vx=d.vz=d.vy=d.fall=d.spin=0;d.flutter=false}
       const u=1-d.left/d.life
       let s=d.size,a=d.alpha*min(1,d.left/d.life*3.2)
       if(d.pop){s*=u<.16?u/.16*1.3:u<.3?1.3-.3*(u-.16)/.14:1;a=min(1,d.left*7)}
       at.setXYZW(n,d.x,d.y,d.z,s);tint.setXYZW(n,d.r,d.g,d.b,a)
       how.setXYZW(n++,d.pop?0:d.turn,d.cell,d.glow,d.wide*(d.flutter?.15+.85*abs(sin(d.turn*1.7)):1))
     }
     g.instanceCount=n;o.visible=n>0
     if(n)for(const b of [at,tint,how]){b.clearUpdateRanges();b.addUpdateRange(0,n*4);b.needsUpdate=true}
   }}
 g.instanceCount=0
 return api
}
