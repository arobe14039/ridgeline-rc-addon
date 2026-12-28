// Skittles beside the bog: a boarded lane, ten turned pins, a wooden ball that
// a truck can shove, and a chalkboard. Whoever rolled the ball gets the score.
import * as T from './node_modules/three/build/three.module.js'
import {alley,alleyBoard} from './yard.js'
const {sin,cos,PI,abs,hypot,max}=Math
const saved=()=>{try{const [best,strikes]=JSON.parse(localStorage.getItem('ridgeline.skittles'))??[];return [best|0,strikes|0]}catch{return [0,0]}}

// Profiles as [radius, height], from the foot up. Each band is its own turning,
// so that paint ends in a clean line.
const foot=[[0,0],[.3,0],[.34,.04],[.36,.16]],belly=[[.36,.16],[.45,.44],[.52,.78],[.53,.98],[.48,1.28],[.37,1.62],[.285,1.88]]
const bands=[[[.285,1.88],[.25,2.0]],[[.243,2.08],[.246,2.2]]],gap=[[.25,2.0],[.243,2.08]],head=[[.246,2.2],[.275,2.33],[.325,2.52],[.335,2.66],[.3,2.8],[.21,2.89],[.09,2.925],[0,2.93]]
export function skittleModels({mat,turn,wood}){
 const enamel=mat(0xf4eee0,{roughness:.34}),stripe=mat(0xc8321f,{roughness:.34})
 // A croquet ball: painted all over, with a cream band round the middle.
 const skin=mat(0xffffff,{roughness:.3})
 skin.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 onBall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nonBall=position;')
   s.fragmentShader='varying vec3 onBall;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 onSkin=normalize(onBall);float belt=smoothstep(.2,.185,abs(onSkin.y)),dent=sin(onSkin.x*23.+sin(onSkin.y*17.)*2.)*sin(onSkin.z*21.+onSkin.y*13.);
   diffuseColor.rgb=mix(vec3(.022,.12,.42),vec3(.86,.80,.66),belt);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.25,.12),smoothstep(.86,.95,dent)*.75);`)
 }
 skin.customProgramCacheKey=()=>'croquet'
 return {
   skittle(){turn(wood,0,0,0,foot,28);turn(enamel,0,0,0,belly,28);turn(enamel,0,0,0,gap,28);turn(enamel,0,0,0,head,28);for(const b of bands)turn(stripe,0,0,0,b.map(([r,y])=>[r+.004,y]),28)},
   croquet:r=>[{geometry:new T.SphereGeometry(r,40,28),material:skin}]
 }
}

export function skittles({scene,mat,paint,box,cylinder,wood,plank,screw,party}){
 const {x,half,from,to,line,top,rail,pins}=alley,long=from-to
 // Nine boards side by side, joined at staggered places and screwed down.
 const N=9,wide=half*2/N
 for(let i=0;i<N;i++){
   const u=x-half+(i+.5)*wide,joint=from-long*[.36,.62,.48][i%3]
   for(const [a,b] of [[from,joint],[joint,to]]){
     const d=a-b-.05;box(plank[(i*2+(a===from?0:1))%plank.length],u,top-.16,(a+b)/2,wide-.045,.32,d,.03)
     for(const e of [a-.45,b+.45])for(const s of [-1,1])cylinder(screw,u+s*wide*.27,top+.004,e,.055,.02,8)
   }
 }
 // Side timbers keep the ball in, and a board behind the pins stops it.
 for(const s of [-1,1])box(wood,x+s*(half+rail/2),.36,(line+to)/2,rail,1.56,line-to,.09)
 for(const y of [.95,2.35])box(plank[1],x,y,to-.35,half*2+rail*2,1.3,.3,.05)
 for(const s of [-1,0,1])box(wood,x+s*(half+.1),1.35,to-.72,.5,3.5,.42,.05)
 // Painted on: the line, arrows and a spot for every pin.
 const M=1346,W=208,marks=paint(W,M,(c,w,h)=>{
   c.clearRect(0,0,w,h);const at=z=>(z-to)/long*h,X=u=>w/2+u/half*w/2
   const brush=(color,draw)=>{c.fillStyle=c.strokeStyle=color;draw()}
   brush('#f6efe0',()=>c.fillRect(0,at(line)-7,w,14))
   brush('#ffc61e',()=>{for(const [u,z] of [[0,7.4],[-1.3,6.4],[1.3,6.4],[-2.5,5.4],[2.5,5.4]]){const p=X(u),q=at(line-z);c.beginPath();c.moveTo(p,q-20);c.lineTo(p+10,q+14);c.lineTo(p,q+7);c.lineTo(p-10,q+14);c.fill()}})
   brush('#2f6fc4',()=>{c.lineWidth=5;c.beginPath();c.arc(w/2,at(alley.ball),23,0,7);c.stroke()})
   brush('rgba(60,34,18,.4)',()=>{for(const [u,z] of pins){c.beginPath();c.arc(X(u-x),at(z),11,0,7);c.fill()}})
   // Where the ball lands, the paint has worn off.
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<700;i++){const n=abs(sin(i*12.9898)*43758.5453)%1,m=abs(sin(i*78.233)*24634.6345)%1;c.globalAlpha=.25+.5*m;c.fillRect(n*w,m*h,1+n*3,3+(n*m)*22)}
 })
 {
   const g=new T.PlaneGeometry(half*2,long).rotateX(-PI/2)
   const o=new T.Mesh(g,mat(0xffffff,{map:marks,transparent:true,depthWrite:false,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
   o.position.set(x,top+.012,(from+to)/2);o.receiveShadow=true;scene.add(o)
 }

 // ---- The chalkboard ----------------------------------------------------------------
 let [best,strikes]=saved(),last=null
 const slate=paint(512,512,()=>{}),pen=slate.image.getContext('2d')
 // Ten rings as the pins stand, filled where one fell.
 function write(fallen=[]){
   const c=pen;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1
   c.fillStyle='#2b3a38';c.fillRect(0,0,512,512)
   for(let i=0;i<46;i++){c.fillStyle='rgba(214,226,216,'+(.015+(i%5)*.006)+')';c.save();c.translate((i*97)%512,(i*151)%512);c.rotate(-.5+(i%7)*.16);c.fillRect(-120,-14,240,28);c.restore()}
   c.textAlign='center';c.fillStyle='#f4efdf';c.font='800 62px B, sans-serif';c.fillText('SKITTLES',256,78)
   c.strokeStyle='#ffd24a';c.lineWidth=5;c.beginPath();c.moveTo(96,98);c.quadraticCurveTo(250,88,418,100);c.stroke()
   pins.forEach(([u,z],i)=>{
     const p=150+(u-x)*34,q=162+(z-pins[9][1])*34
     c.strokeStyle='#f4efdf';c.lineWidth=5;c.beginPath();c.arc(p,q,16,.2,6.6);c.stroke()
     if(fallen.includes(i)){c.strokeStyle='#ff8a5c';c.lineWidth=7;c.beginPath();c.moveTo(p-12,q-12);c.lineTo(p+12,q+12);c.moveTo(p+12,q-12);c.lineTo(p-12,q+12);c.stroke()}
   })
   c.fillStyle='#ffd24a';c.font='800 150px B, sans-serif';c.fillText(last??'-',376,262)
   c.fillStyle='#f4efdf';c.font='700 34px sans-serif';c.fillText('LAST ROLL',376,306)
   c.font='700 38px sans-serif';c.fillText('BEST '+best+'     STRIKES '+strikes,256,386)
   c.fillStyle='#a9d3e6';c.font='700 31px sans-serif';c.fillText('ROLL THE BALL. STAY',256,442);c.fillText('BEHIND THE WHITE LINE.',256,480)
   slate.needsUpdate=true
 }
 write()
 {
   const g=new T.Group(),{x,z,a}=alleyBoard;g.position.set(x,0,z);g.rotation.y=a;scene.add(g)
   const part=(m,u,y,v,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(u,y,v);o.castShadow=o.receiveShadow=true;g.add(o)}
   part(mat(0x33403e,{roughness:.95}),0,3.9,-.06,5,5,.16)
   const face=new T.Mesh(new T.PlaneGeometry(4.9,4.9),mat(0xffffff,{map:slate,roughness:.95}));face.position.set(0,3.9,.03);face.receiveShadow=true;g.add(face)
   for(const s of [-1,1]){part(wood,s*2.6,3.2,-.02,.34,6.6,.34);part(wood,0,3.9+s*2.55,.0,4.9,.3,.3)}
   part(wood,0,1.28,.24,4.4,.12,.36)
 }

 // ---- One roll ------------------------------------------------------------------------
 const up=new T.Vector3(),middle=pins[4][1]
 let list=null,ball=null,turn=null,lost=0
 const fell=o=>up.set(0,1,0).applyQuaternion(o.q).y<.82||hypot(o.p.x-o.home.p.x,o.p.z-o.home.p.z)>.9
 const onLane=p=>abs(p.x-x)<half+.3&&p.z<line+.4&&p.z>to-1
 // loose: what lies about, from debris.js. at: the driver's own vehicle.
 return function play(dt,loose,at,say){
   if(list?.loose!==loose.items){list=loose.items.filter(o=>o.spec.kind==='skittle');list.loose=loose.items;ball=loose.items.find(o=>o.spec.kind==='croquet');turn=null}
   if(!ball?.p)return
   if(hypot(at.x-x,at.z-middle)>90&&!turn)return
   const over=onLane(at)&&at.z<line-3.5
   if(!turn){
     const rolled=ball.own&&ball.awake&&onLane(ball.p)&&ball.p.z<line-1
     if(rolled||list.some(o=>o.own&&o.moved&&fell(o)))turn={rolled,time:0,still:0,over:false,shown:0}
     else{
       // A ball left on the grass finds its way back to its ring.
       const away=ball.own&&ball.moved&&!ball.awake&&ball.p.distanceTo(ball.home.p)>4&&hypot(ball.p.x-at.x,ball.p.z-at.z)>9
       if((lost=away?lost+dt:0)>8){lost=0;loose.send(ball)}
       return
     }
   }
   turn.time+=dt;turn.over||=over
   if(!turn.shown){
     turn.still=[ball,...list].some(o=>o.awake&&o.own)?0:turn.still+dt
     if(turn.still<.6&&turn.time<14)return
     turn.shown=turn.time
     if(!turn.rolled)return
     const fallen=list.flatMap((o,i)=>fell(o)?[i]:[]),n=fallen.length
     if(turn.over){say('Over the white line, so that roll does not count');return}
     const before=saved(),strike=n===10
     last=n;best=max(before[0],n);strikes=before[1]+(strike?1:0)
     try{localStorage.setItem('ridgeline.skittles',JSON.stringify([best,strikes]))}catch{/* Private windows keep no score. */}
     write(fallen)
     if(strike)party([x-half,1,middle],[x+half,1,middle],90)
     say(strike?'Strike! All ten down':n?n+(n===1?' skittle down':' skittles down'):'Missed them all',strike)
     return
   }
   // Pins stand up again once the way is clear.
   if(turn.time-turn.shown<2.4||hypot(at.x-x,at.z-middle)<7.5)return
   for(const o of [ball,...list])if(o.moved)loose.send(o)
   turn=null
 }
}
