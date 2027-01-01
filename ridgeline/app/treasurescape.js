// Draws the golden nuts of treasure.js and hands them over: a slow spin, a soft
// glow, and a burst of sparks for whoever drives through one.
import * as T from 'three'
import {createRaceFx} from './racefx.js'
import {countOf,MOST,KEY,caught,hidden,joined,nutsOn,pack,parse} from './treasure.js'
const {cos,sin,PI,max,min}=Math

// A hexagon nut with rounded edges and a thread inside, upright, 1.2 across.
function nutShape(){
 const s=new T.Shape(),r=.6
 for(let i=0;i<6;i++){const a=i*PI/3+PI/6;s[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}
 s.closePath()
 const hole=new T.Path();hole.absarc(0,0,.29,0,2*PI,true);s.holes.push(hole)
 const g=new T.ExtrudeGeometry(s,{depth:.15,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelOffset:-.07,bevelSegments:3,curveSegments:24})
 g.translate(0,0,-.075);return g
}
// Polished brass without any light of its own from the course: the same gold on
// every graphics level, also in the shade under a bridge.
const gold=()=>new T.ShaderMaterial({
 vertexShader:`varying vec3 n,e;
void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*mat3(instanceMatrix)*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 n,e;
void main(){vec3 N=normalize(n),R=reflect(-normalize(e),N);
vec3 c=mix(vec3(.36,.13,.01),vec3(.95,.55,.06),smoothstep(-.7,.5,R.y));
c=mix(c,vec3(1.,.8,.3),smoothstep(.4,.75,R.y)*.7);
c+=vec3(1.,.93,.72)*pow(max(dot(R,normalize(vec3(-.45,.6,.66))),0.),18.);
c+=vec3(.5,.24,.03)*pow(1.-max(dot(N,normalize(e)),0.),3.);
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})
// Light round each nut, with four thin rays that breathe.
function halo(){
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1)
 g.index=quad.index;g.setAttribute('position',quad.attributes.position)
 const at=new T.InstancedBufferAttribute(new Float32Array(MOST*4),4).setUsage(T.DynamicDrawUsage);g.setAttribute('at',at)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0}},
   vertexShader:`attribute vec4 at;varying vec2 u;varying float s;
void main(){u=position.xy*2.;s=at.w;vec4 p=modelViewMatrix*vec4(at.xyz,1.);p.xy+=position.xy*3.4*(.6+.4*min(at.w,1.));p.z+=.1;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform float time;varying vec2 u;varying float s;
void main(){float r=length(u),k=.5+.5*sin(time*2.1);
float a=.34*pow(max(1.-r,0.),2.2)+(.16+.16*k)*max(0.,1.-r)*(exp(-abs(u.x)*34.)+exp(-abs(u.y)*34.));
gl_FragColor=vec4(vec3(1.,.72,.22)*a*min(s,1.),1.);}`})
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=7;o.name='golden-glow'
 return {o,g,at,m}
}

export function createTreasure({sound,pulse,notify,ground,tell,store=localStorage}){
 const read=()=>{try{return store.getItem(KEY)}catch{return null}}
 let found=parse(read()),list=[],course=-1,time=0
 const nuts=new T.InstancedMesh(nutShape(),gold(),MOST),glow=halo(),fx=createRaceFx(ground),group=new T.Group(),dummy=new T.Object3D()
 nuts.frustumCulled=false;nuts.name='golden-nuts';group.add(nuts,glow.o,fx.object);group.visible=false
 const has=i=>found[course].includes(i)
 // Found on another device of this player, or by the other half of the screen.
 function load(){found=parse(read())}
 globalThis.addEventListener?.('storage',e=>{if(e.key===KEY)load()})
 // `friend`: whose find it was, somebody close by. Own finds are told to the others.
 function take(i,nut,friend=''){
   // Two players on one screen share what they find.
   found=parse(joined(read(),pack(found)))
   if(!has(i)){found[course].push(i);found[course].sort((a,b)=>a-b)}
   try{store.setItem(KEY,pack(found))}catch{/* Private windows forget. */}
   const n=found[course].length,COUNT=countOf(course),all=n===COUNT
   if(!friend)tell?.(i)
   sound.item?.('cog',.8,0,.9+n*.06);if(all)sound.item?.('win',.8)
   pulse?.(.4,.6,.18)
   fx.ready();fx.ring(nut,all?9:5,0xffd76a,.45,.6);fx.sparks(nut,all?40:16,{force:all?7:4,tint:0xffc84a,nuts:all?14:4})
   if(all)fx.confetti(nut,80,8)
   const every=found.every((l,c)=>l.length===countOf(c))
   notify(every?'Every golden nut on every course. You found all '+hidden.reduce((n,l)=>n+l.length,0)+'!':all?'All '+COUNT+' golden nuts on this course found!':(friend?'Found with '+friend+': golden nut ':'Golden nut ')+n+' of '+COUNT)
 }
 return {
   load,
   // A friend beside this player has found one: it counts for both. False when it was found already.
   together(i,friend){const nut=list[i];if(!nut||has(i))return false;take(i,nut,friend);nut.gone=true;return true},
   get count(){return found[course]?.length??0},
   get total(){return list.length},
   // On every course together.
   get all(){return found.reduce((n,l)=>n+l.length,0)},
   // For the map: those found, and near the end also where the last ones are.
   get marks(){return list.map((nut,i)=>({x:nut.x,z:nut.z,found:has(i)})).filter(m=>m.found||found[course].length>=countOf(course)-3)},
   open(next,scene,height){
     course=next;list=nutsOn(course,height);load()
     for(const [i,nut] of list.entries()){nut.size=has(i)?0:1;nut.gone=has(i)}
     fx.clear();scene.add(group);group.visible=false
   },
   // allowed: free roam with somebody at the wheel. wide: aircraft reach further.
   update(dt,p,allowed,wide=0){
     group.visible=allowed&&list.length>0
     if(!group.visible)return
     time+=dt;fx.update(dt)
     let n=0
     for(const [i,nut] of list.entries()){
       if(!nut.gone&&has(i))nut.gone=true
       if(!nut.gone&&caught(nut,p,wide)){take(i,nut);nut.gone=true}
       // One that was taken swells for a moment and is gone.
       nut.size=nut.gone?max(0,nut.size-dt*3.4):min(1,nut.size+dt*3)
       if(!nut.size)continue
       const s=nut.gone?nut.size*(1+1.6*sin(nut.size*PI)):nut.size,bob=.12*sin(time*1.7+i*2)
       dummy.position.set(nut.x,nut.y+bob+(nut.gone?(1-nut.size)*1.4:0),nut.z)
       dummy.rotation.set(0,time*(nut.gone?14:1.5)+i,.22);dummy.scale.setScalar(max(.001,s));dummy.updateMatrix()
       nuts.setMatrixAt(n,dummy.matrix);glow.at.setXYZW(n,nut.x,dummy.position.y,nut.z,s);n++
     }
     nuts.count=n;glow.g.instanceCount=n;nuts.visible=glow.o.visible=n>0
     nuts.instanceMatrix.needsUpdate=glow.at.needsUpdate=true;glow.m.uniforms.time.value=time
   }}
}
