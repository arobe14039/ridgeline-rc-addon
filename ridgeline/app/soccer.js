// A goal on the lawn for the balls the dog left behind: white pipe, a string
// net that gives, and a cardboard score that is written up by hand.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {lengthText} from './units.js'
import {createRaceFx} from './racefx.js'
import {goal,goalBoard} from './yard.js'
const {sin,cos,PI,abs,hypot,max,min}=Math
const PAPER=[0xf0702b,0xf6efe0,0x2f6fc4,0xffd24a,0x3f9a5a]
const BALLS=new Set(['soccer','tennis','baseball'])
const saved=()=>{try{const [goals,far]=JSON.parse(localStorage.getItem('ridgeline.soccer'))??[];return [goals|0,+far||0]}catch{return [0,0]}}

// Twelve pentagons and twenty hexagons, stitched. The panel a point lies on is
// the one that sticks out furthest there, and seams run where two are level.
const G=(1+Math.sqrt(5))/2,pents=[[0,1,G],[0,-1,G],[1,G,0],[-1,G,0],[G,0,1],[G,0,-1]],hexes=[[1,1,1],[1,1,-1],[1,-1,1],[-1,1,1],[1/G,0,G],[-1/G,0,G],[0,G,1/G],[0,-G,1/G],[G,1/G,0],[-G,1/G,0]]
// Hexagon centres are the corners of a dodecahedron turned to match.
const faces=[...pents.map(p=>[p,2.32744]),...hexes.map(p=>[p,2.26728])]
export function leatherBall(mat,r){
 const skin=mat(0xffffff,{roughness:.42})
 skin.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 onBall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nonBall=position;')
   s.fragmentShader=`varying vec3 onBall;
   void panel(vec3 p,vec3 n,float d,float dark,inout vec3 best){float k=abs(dot(p,n))/d;if(k>best.x)best=vec3(k,best.x,dark);else best.y=max(best.y,k);}
   vec3 panels(vec3 p){vec3 best=vec3(0.);
   ${faces.map(([p,d],i)=>{const n=hypot(...p);return `panel(p,vec3(${p.map(v=>(v/n).toFixed(5)).join()}),${d},${i<6?'1.':'0.'},best);`}).join('\n')}
   return best;}
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 onPanel=normalize(onBall),stitched=panels(onPanel);float seam=smoothstep(.0,.0085,stitched.x-stitched.y),puff=smoothstep(.0,.05,stitched.x-stitched.y);
   // A season on the lawn: a little grass and soil, no more.
   float scuff=sin(onPanel.x*7.+sin(onPanel.y*9.))*sin(onPanel.y*6.+sin(onPanel.z*8.))*sin(onPanel.z*7.+onPanel.x*3.);
   diffuseColor.rgb=mix(vec3(.80,.77,.69),vec3(.022,.026,.036),stitched.z);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.36,.22),vec3(.05,.045,.04),stitched.z),smoothstep(.18,.62,scuff)*.5);
   diffuseColor.rgb*=mix(.32,1.,seam)*mix(.86,1.,puff);`)
 }
 skin.customProgramCacheKey=()=>'leather'
 return [{geometry:new T.SphereGeometry(r,48,32),material:skin}]
}

export function soccer({scene,mat,paint,rod,ball,box,wood,cardboard,ground}){
 const {x,z,half,h,depth}=goal,y=ground(x,z),white=mat(0xf1efe8,{roughness:.35}),tape=mat(0x2f6fc4,{roughness:.6}),top=y+h,back=z-depth,low=h*.42
 // Frame: posts, bar, and the bars behind that hold the net.
 rod(white,[x-half,top,z],[x+half,top,z],.22)
 rod(white,[x-half,y+low,back],[x+half,y+low,back],.14)
 for(const s of [-1,1]){
   const u=x+s*half,g=ground(u,z)
   rod(white,[u,g-.3,z],[u,top,z],.22);ball(white,u,top,z,.27)
   rod(white,[u,top,z],[u,y+low,back],.14);rod(white,[u,ground(u,back)-.3,back],[u,y+low,back],.14);ball(white,u,y+low,back,.17)
   for(const t of [.16,.84])rod(tape,[u,y+h*t,z],[u,y+h*t+.34,z],.235)
 }
 for(const s of [-.5,.5])rod(tape,[x+s*half-.2,top,z],[x+s*half+.2,top,z],.235)
 // The net. Strings sag between the bars and swing back when a ball hits them.
 const strings=[],pull={value:new T.Vector4(x,y+2,0,0)}
 const string=(at,n=10)=>{
   const points=Array.from({length:n+1},(_,i)=>new T.Vector3(...at(i/n)))
   strings.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),n,.032,3))
 }
 const slack=(u,v)=>.32*sin(u*PI)*sin(v*PI)
 // Roof from the bar down to the low bar, then the back down to the grass.
 const roof=(u,v)=>[x-half+u*half*2,top+(y+low-top)*v-slack(u,v),z-depth*v]
 const wall=(u,v)=>[x-half+u*half*2,y+low-(low-.05)*v,back-slack(u,v)*1.3]
 for(let i=0;i<=22;i++)string(t=>t<.6?roof(i/22,t/.6):wall(i/22,(t-.6)/.4),12)
 for(let i=1;i<=8;i++)string(t=>roof(t,i/8))
 for(let i=1;i<=5;i++)string(t=>wall(t,i/5))
 for(const s of [-1,1]){
   const u=x+s*half
   for(let i=1;i<7;i++){const w=i/7,Y=top+(y+low-top)*w;string(t=>[u+s*slack(t,w)*.7,y+(Y-y)*t,z-depth*w],6)}
   for(let i=1;i<9;i++){const Y=h*i/9,reach=Y<low?1:(h-Y)/(h-low);string(t=>[u+s*slack(i/9,t)*.7,y+Y,z-depth*reach*t],6)}
 }
 const cord=mat(0xf6f3ea,{roughness:.9})
 cord.onBeforeCompile=s=>{
   s.uniforms.pull=pull
   s.vertexShader='uniform vec4 pull;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;float give=exp(-dot(position.xy-pull.xy,position.xy-pull.xy)*.09)*pull.z;transformed.z-=give*smoothstep('+z.toFixed(2)+','+(z-1.4).toFixed(2)+',position.z);')
 }
 cord.customProgramCacheKey=()=>'net'
 const net=new T.Mesh(mergeGeometries(strings),cord);net.castShadow=true;scene.add(net)
 for(const g of strings)g.dispose()

 // The score, in marker pen on the side of a carton.
 let [goals,far]=saved(),fresh=null,written=''
 const W=512,H=384
 const face=paint(W,H,()=>{}),pen=face.image.getContext('2d')
 function write(){
   const c=pen;c.setTransform(1,0,0,1,0,0)
   c.fillStyle='#c79a64';c.fillRect(0,0,W,H)
   c.fillStyle='#b98a55';for(let i=0;i<W;i+=16)c.fillRect(i,0,5,H)
   c.fillStyle='#2f6fc4';c.fillRect(0,0,W,26)
   c.fillStyle='#2a2320';c.textAlign='center';c.font='900 54px "Arial Black",Arial,sans-serif'
   c.save();c.translate(W/2,92);c.rotate(-.025);c.fillText('BACKYARD CUP',0,0);c.restore()
   c.fillStyle='#c23b22';c.font='900 '+(goals>99?130:168)+'px "Arial Black",Arial,sans-serif';c.fillText(goals,W/2,250)
   c.fillStyle='#2a2320';c.font='800 34px Arial,sans-serif';c.fillText(goals===1?'YOUR GOAL':'YOUR GOALS',W/2,298)
   if(far){c.fillStyle='#235a9e';c.font='800 32px Arial,sans-serif';c.fillText('LONGEST SHOT  '+lengthText(far),W/2,350)}
   written=lengthText(far)
   face.needsUpdate=true
 }
 write()
 {
   const g=new T.Group(),{x,z,a}=goalBoard;g.position.set(x,ground(x,z),z);g.rotation.y=a;scene.add(g)
   const plate=new T.Mesh(new T.BoxGeometry(5.6,4.2,.16),[cardboard,cardboard,cardboard,cardboard,mat(0xffffff,{map:face,roughness:.9}),cardboard]);plate.position.y=4.1
   g.add(plate)
   for(const s of [-1,1]){const leg=new T.Mesh(new T.BoxGeometry(.34,6,.24),wood);leg.position.set(s*1.9,2.7,-.21);g.add(leg)}
   g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 }

 const fx=createRaceFx(ground);scene.add(fx.object)
 const track=new WeakMap();let swing=0
 const inside=p=>abs(p.x-x)<half-.2&&p.y<top&&p.z<z-.2&&p.z>back-1
 // loose: what lies about, from debris.js. at: the driver's own vehicle.
 function play(dt,loose,at,cheer){
   if(swing>0){swing=max(0,swing-dt*.8);pull.value.z=1.1*swing*swing*cos((1-swing)*21)}
   fx.update(dt)
   // Meters or feet, whichever the player reads now.
   if(written!==lengthText(far))write()
   for(const item of loose.items){
     if(!BALLS.has(item.spec.kind)||!item.p)continue
     let t=track.get(item);if(!t)track.set(item,t={from:null,won:0})
     if(t.won){
       // It lies in the net for a moment, then somebody rolls it back out.
       if((t.won-=dt)<=0){t.won=0;t.from=null;loose.send(item)}
       continue
     }
     // Only the driver who pushed it last can score with it.
     if(!item.own)t.from=null
     if(!item.awake||!item.own){
       // One that was left in the bushes finds its way back after a minute.
       if(item.spec.kind==='soccer'&&item.own&&item.moved&&hypot(item.p.x-at.x,item.p.z-at.z)>16&&item.p.distanceTo(item.home.p)>6){if((t.idle=(t.idle??0)+dt)>60){t.idle=0;loose.send(item)}}else t.idle=0
       continue
     }
     t.idle=0
     // A ball that already lies in the net has to come out first.
     if(!inside(item.p)&&hypot(item.p.x-at.x,item.p.z-at.z)<item.reach+3)t.from=hypot(item.p.x-x,item.p.z-z)
     if(t.from===null||!inside(item.p))continue
     const shot=t.from,before=saved()
     // Two players on one screen write on the same board.
     goals=max(goals,before[0])+1;far=max(far,before[1])
     t.won=2.6;fresh=shot>far;if(fresh)far=shot
     try{localStorage.setItem('ridgeline.soccer',JSON.stringify([goals,+far.toFixed(1)]))}catch{/* Private windows keep no score. */}
     pull.value.x=item.p.x;pull.value.y=item.p.y;swing=1;write()
     fx.ready()
     for(const s of [-1,1])for(let i=0;i<(fresh?90:55);i++)fx.add('paper',[x+s*half,top,z],{v:[fx.off(5)-s*4,5+Math.random()*9,3+fx.off(5)],size:.26+Math.random()*.2,life:2+Math.random()*1.6,tint:PAPER[i%PAPER.length],spin:fx.off(9),turn:Math.random()*6,fall:8,drag:1.1,flutter:true})
     cheer('Goal! '+lengthText(shot)+(fresh?', your longest yet':''),fresh)
   }
 }
 // Paper over any line, for others who have something to celebrate.
 const party=([ax,ay,az],[bx,by,bz],n)=>{fx.ready();for(let i=0;i<n;i++){const t=Math.random();fx.add('paper',[ax+(bx-ax)*t,ay+(by-ay)*t,az+(bz-az)*t],{v:[fx.off(5),7+Math.random()*9,fx.off(5)],size:.26+Math.random()*.2,life:2+Math.random()*1.6,tint:PAPER[i%PAPER.length],spin:fx.off(9),turn:Math.random()*6,fall:8,drag:1.1,flutter:true})}}
 return {play,party}
}
