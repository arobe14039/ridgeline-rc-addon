// Butterflies, bees and ants. Where they fly comes from insects() in clutter.js, so
// all players in a room see the same. Nothing here stops a vehicle.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {PI,sin,cos,exp,abs,hypot,min,max}=Math
const V=T.Vector3
export function flutter({scene,mat,paint,rand,life:{butterflies,butterflyAt,bees,beeAt}}){
 const one=new V(1,1,1),up=new V(0,1,0),facing=new T.Quaternion()
 // ---- Butterflies ------------------------------------------------------------------------
 // Half a butterfly seen from above, body on the left. White where the colour goes.
 const wings=paint(512,512,(c,w,h)=>{
   c.clearRect(0,0,w,h)
   const fore=new Path2D('M8 262 C40 190 150 60 330 26 C420 8 498 22 500 62 C502 112 452 170 398 222 C320 292 120 296 8 276 Z')
   const hind=new Path2D('M8 268 C90 262 250 262 330 300 C392 332 398 400 352 446 C300 494 210 500 150 462 C84 420 30 340 8 286 Z')
   for(const [p,cx,cy] of [[hind,60,276],[fore,40,262]]){
     c.save();c.clip(p);c.fillStyle='#14100e';c.fillRect(0,0,w,h)
     c.save();c.translate(cx,cy);c.scale(.86,.84);c.translate(-cx,-cy)
     const g=c.createRadialGradient(cx,cy,20,cx,cy,430);g.addColorStop(0,'#c9c2ba');g.addColorStop(.35,'#ffffff');g.addColorStop(1,'#e4d6c4');c.fillStyle=g;c.fill(p);c.restore()
     // Veins fan out from the root.
     c.strokeStyle='#17110d';c.lineCap='round'
     const fan=p===fore?[-.98,-.84,-.7,-.56,-.42,-.28,-.14,0]:[.02,.2,.4,.6,.8,1,1.2]
     for(const t of fan){c.lineWidth=5.5;c.beginPath();c.moveTo(cx,cy);c.quadraticCurveTo(cx+190*cos(t+.1),cy+190*sin(t+.1),cx+520*cos(t),cy+520*sin(t));c.stroke()}
     c.lineWidth=7;c.beginPath();p===fore?c.ellipse(cx+120,cy-82,120,34,-.6,0,7):c.ellipse(cx+90,cy+70,86,36,.75,0,7);c.stroke()
     if(p===fore){c.fillStyle='#14100e';c.beginPath();c.moveTo(512,0);c.lineTo(300,0);c.quadraticCurveTo(360,110,470,190);c.lineTo(512,120);c.fill()}
     c.restore()
     c.save();c.clip(p);c.fillStyle='#fffdf4'
     for(let i=0;i<64;i++){
       const t=(p===fore?-1.02+1.1*i/64:-.05+1.35*i/64),k=p===fore?1:.86
       for(const [r,s] of [[.93,4.6],[.86,3.6]]){const q=[cx+cos(t)*(p===fore?482:348)*r*k,cy+sin(t)*(p===fore?330:262)*r*k];c.beginPath();c.arc(...q,s*(i%2?1:.7),0,7);c.fill()}
     }
     if(p===fore)for(const [x,y,s] of [[400,70,9],[430,92,8],[372,60,7],[404,118,7],[452,60,6]]){c.beginPath();c.ellipse(x,y,s*1.5,s,-.6,0,7);c.fill()}
     c.restore()
   }
 })
 wings.wrapS=wings.wrapT=T.ClampToEdgeWrapping
 const scale=mat(0xffffff,{map:wings,alphaTest:.5,side:T.DoubleSide,roughness:.75}),tints=[0xff8a1e,0x4a9cff,0xffd84a,0xff8a1e,0xf4f1e6,0xff7a1a,0x57b8ff]
 const size=1.45,sheet=new T.PlaneGeometry(size,size,4,1).rotateX(-PI/2).translate(size/2,0,0),P=sheet.attributes.position
 for(let i=0;i<P.count;i++)P.setY(i,.09*sin(P.getX(i)/size*PI))
 sheet.computeVertexNormals()
 const other=sheet.clone().scale(-1,1,1)
 {const I=other.index;for(let i=0;i<I.count;i+=3){const k=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,k)}other.computeVertexNormals()}
 const crowd=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=true;scene.add(o);return o}
 const right=crowd(sheet,scale,butterflies.length),left=crowd(other,scale,butterflies.length)
 const furry=mat(0x1d1612,{roughness:.95})
 const trunk=new T.LatheGeometry([[0,-.62],[.035,-.55],[.05,-.3],[.045,-.05],[.075,.08],[.07,.22],[.045,.28],[.06,.34],[.045,.41],[0,.43]].map(([r,y])=>new T.Vector2(r*1.35,y)),10).rotateX(-PI/2)
 // Feelers with a knob, and six thin legs that bend at the knee.
 const twig=(a,b,r,s=r)=>{
   const from=new V(...a),to=new V(...b),g=new T.CylinderGeometry(s,r,from.distanceTo(to),5,1,true)
   return g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,to.clone().sub(from).normalize())).translate(...from.add(to).multiplyScalar(.5).toArray())
 }
 const feelers=[-1,1].flatMap(k=>[twig([k*.02,.03,-.38],[k*.13,.17,-.62],.011,.008),twig([k*.13,.17,-.62],[k*.24,.21,-.86],.008),new T.SphereGeometry(.017,6,5).translate(k*.24,.21,-.87)])
 const trunks=crowd(mergeGeometries([trunk,...feelers]),furry,butterflies.length)
 const STAND=.34,legs=crowd(mergeGeometries([-1,1].flatMap(k=>[[-.24,-.2],[-.14,.03],[-.03,.26]].flatMap(([z,reach])=>{
   const hip=[k*.045,-.03,z],knee=[k*.21,.05,z+reach*.5],ankle=[k*.3,.04-STAND,z+reach],toe=[k*.335,.012-STAND,z+reach*1.25]
   return [twig(hip,knee,.021,.016),twig(knee,ankle,.016,.011),twig(ankle,toe,.012,.008)]
 }))),mat(0x241a14,{roughness:.8}),butterflies.length)
 tints.forEach((v,i)=>{const color=new T.Color(v);right.setColorAt(i,color);left.setColorAt(i,color)})

 // ---- Bees ------------------------------------------------------------------------------------
 const fuzz=paint(16,128,(c,w,h)=>{
   c.fillStyle='#1c1208';c.fillRect(0,0,w,h);c.fillStyle='#e09a1c'
   for(const [y,n] of [[8,12],[30,11],[52,12],[74,22]])c.fillRect(0,h-y-n,w,n)
   for(let i=0;i<500;i++){c.fillStyle=rand()<.5?'#0003':'#ffd87a33';c.fillRect(rand()*w,rand()*h,1,3)}
 })
 const beeBody=new T.LatheGeometry([[0,-.3],[.05,-.26],[.1,-.16],[.12,-.04],[.1,.05],[.07,.08],[.11,.15],[.1,.23],[.06,.26],[.075,.31],[.05,.37],[0,.39]].map(p=>new T.Vector2(...p)),12).rotateX(-PI/2)
 const swarm=crowd(beeBody,mat(0xffffff,{map:fuzz,roughness:.95}),bees.length)
 const gauze=new T.MeshBasicMaterial({color:0xf3f6ff,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false})
 const beeWings=new T.InstancedMesh(new T.CircleGeometry(.19,12).rotateX(-PI/2).scale(1,1,.55).translate(.2,0,0),gauze,bees.length*2)
 beeWings.frustumCulled=false;scene.add(beeWings)

 const p=new V(),q=new T.Quaternion(),w=new T.Quaternion(),m=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ'),spread=new V()
 // What a butterfly stands on. Fruit rolls and books slide, so for those it
 // looks straight down on the way in, and now and then while it sits.
 const tuck=new V(),ray=new T.Raycaster(),down=new V(0,-1,0)
 const perches=butterflies.map(()=>({sit:0,found:false,stop:null,when:-9,point:new V(),normal:new V(0,1,0)}))
 function feel(perch,{stop,land},t){
   const [x,y,z,moves]=stop
   if(stop!==perch.stop){perch.stop=stop;perch.when=-9;perch.found=!moves;if(!moves){perch.point.set(x,y,z);perch.normal.copy(up)}}
   if(!moves||!land||abs(t-perch.when)<.4)return
   perch.when=t
   ray.set(spread.set(x,y+.6,z),down);ray.far=1.4
   let best=null
   for(const o of scene.children)if(o.isGroup&&hypot(o.position.x-x,o.position.z-z)<9)for(const hit of ray.intersectObject(o,true))if(hit.face&&!hit.object.material.transparent&&!(hit.distance>best?.distance))best=hit
   if(perch.found=!!best){perch.point.copy(best.point);perch.normal.copy(best.face.normal).transformDirection(best.object.matrixWorld).lerp(up,.4).normalize()}
 }
 return {perches,crowd,twig,update(t,dt){
   for(const i of butterflies){
     const at=butterflyAt(t,i),perch=perches[i]
     feel(perch,at,t)
     // It only settles while there is something under its feet.
     perch.sit+=((perch.found?at.land:0)-perch.sit)*(1-exp(-dt*9))
     const sit=perch.sit,stroke=t*(21+i),beat=(.35+.95*sin(stroke))*(1-sit)+(1.02+.4*sin(t*1.1+i*2))*sit
     p.set(at.x,at.y+1.1*(at.land-sit)-.1*sin(stroke)*(1-sit),at.z)
     if(sit>0)p.lerp(spread.copy(perch.point).addScaledVector(perch.normal,STAND),sit)
     q.setFromEuler(e.set(.3*(1-sit),at.turn+PI,0))
     w.setFromUnitVectors(up,perch.normal);q.premultiply(facing.identity().slerp(w,sit))
     trunks.setMatrixAt(i,m.compose(p,q,one))
     // In the air the legs fold up under the body.
     legs.setMatrixAt(i,m.compose(p,q,tuck.set(.55+.45*sit,.3+.7*sit,1)))
     right.setMatrixAt(i,m.compose(p,w.copy(q).multiply(facing.setFromAxisAngle(spread.set(0,0,1),beat)),one))
     left.setMatrixAt(i,m.compose(p,w.copy(q).multiply(facing.setFromAxisAngle(spread.set(0,0,1),-beat)),one))
   }
   for(const i of bees){
     const at=beeAt(t,i)
     p.set(at.x,at.y,at.z);q.setFromEuler(e.set(.35,at.turn+PI,.2*sin(t*5+i)))
     swarm.setMatrixAt(i,m.compose(p,q,one))
     for(const s of [0,1]){
       w.copy(q).multiply(facing.setFromEuler(e.set(-.2,s?PI:0,.35+.5*sin(t*97+i*3))))
       beeWings.setMatrixAt(i*2+s,m.compose(spread.set(0,.1,0).applyQuaternion(q).add(p),w,one))
     }
   }
   for(const o of [trunks,legs,right,left,swarm,beeWings])o.instanceMatrix.needsUpdate=true
 }}
}

// ---- Ants -------------------------------------------------------------------------
// One line goes to the crumbs, the other carries them home, down over the edge
// of the counter. They make way for a vehicle and find their trail again.
export function antTrail({ants,ground,crowd,twig,mat,add,rand}){
 const N=46,LANE=.17,DROP=1.7,PACE=.85,WIDE=3
 const curve=new T.CatmullRomCurve3(ants.map(([x,z])=>new V(x,0,z))),flat=curve.getLength(),way=flat+DROP,bend=PI*LANE,lap=2*way+bend
 // Gaster, waist, thorax and head, about 14 mm long, nose towards -z.
 const lump=(r,z,y,long,tall=1)=>new T.SphereGeometry(r,10,8).scale(1,tall,long).translate(0,y,z)
 const chitin=mat(0x2a1009,{roughness:.32}),y0=.085
 const body=mergeGeometries([lump(.062,.125,y0+.012,1.5,.95),lump(.02,.02,y0,1.3),lump(.034,-.055,y0+.008,1.75,1),lump(.046,-.165,y0+.012,1.15,.85),
   ...[-1,1].flatMap(k=>[twig([k*.02,y0+.03,-.2],[k*.07,y0+.075,-.27],.006),twig([k*.07,y0+.075,-.27],[k*.085,y0+.02,-.36],.005),twig([k*.018,y0,-.205],[k*.004,y0-.01,-.24],.008,.004)])])
 // Three legs at a time, as ants walk: front and back of one side with the middle of the other.
 const legs=[1,-1].map(way=>mergeGeometries([[-.085,-.13,way],[-.05,.01,-way],[-.015,.15,way]].flatMap(([z,reach,k])=>{
   const hip=[k*.02,y0,z],knee=[k*.1,y0+.055,z+reach*.45],foot=[k*.17,0,z+reach]
   return [twig(hip,knee,.009,.007),twig(knee,foot,.007,.004)]
 })))
 const bodies=crowd(body,chitin,N),pairs=legs.map(g=>crowd(g,chitin,N))
 const crumb=()=>{const g=new T.IcosahedronGeometry(1,1),P=g.attributes.position,lumps=new Map();for(let i=0;i<P.count;i++){const k=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>v.toFixed(3)).join();if(!lumps.has(k))lumps.set(k,.7+rand()*.5);const s=lumps.get(k);P.setXYZ(i,P.getX(i)*s,P.getY(i)*s*.8,P.getZ(i)*s)}g.computeVertexNormals();return g}
 const cake=mat(0x7a4522,{roughness:.95,flatShading:true}),loads=crowd(crumb(),cake,N)
 // What they are after.
 {
   const [x,z]=ants.at(-1)
   for(let i=0;i<22;i++){const a=rand()*7,d=.15+rand()*.95,s=.05+rand()**2*.17,u=x-.5+d*cos(a),v=z-.7+d*sin(a);add(crumb().scale(s,s,s),cake,u,ground(u,v)+s*.45,v,0,rand()*7)}
 }
 const flee=Array.from({length:N},()=>new V()),size=Array.from({length:N},()=>.85+rand()*.35)
 const p=new V(),nose=new V(),top=new V(),side=new V(),spot=new V(),basis=new T.Matrix4(),q=new T.Quaternion(),turn=new T.Quaternion(),swing=new T.Quaternion(),up=new V(0,1,0),m=new T.Matrix4(),k3=new V()
 // Where the trail is at `d` from its hidden start, `off` to the right of it.
 const place=(d,off)=>{
   if(d<DROP){p.set(ants[0][0]+.01,d-DROP,ants[0][1]+off);nose.set(0,1,0);top.set(1,0,0)}
   else{
     const u=min(1,(d-DROP)/flat);curve.getPointAt(u,p);curve.getTangentAt(u,nose)
     p.x-=nose.z*off;p.z+=nose.x*off;top.copy(up)
   }
   // Over the edge in a bend, not in a snap.
   const k=min(1,max(0,(d-DROP)/.24+.5));if(k>0&&k<1){top.set(1-k,k,0).normalize();nose.set(-k,1-k,0).normalize()}
 }
 return (t,dt,x,z)=>{
   for(let i=0;i<N;i++){
     const s=((t*PACE+i*lap/N+.12*sin(t*.9+i*2.4))%lap+lap)%lap,home=s>way+bend/2
     if(s<way){place(s,LANE)}
     else if(s<way+bend){
       // Round the end of the trail, from one lane to the other.
       const a=(s-way)/LANE;place(way,LANE*cos(a));p.addScaledVector(nose,LANE*sin(a))
       nose.applyAxisAngle(up,a)
     }else{place(lap-s,-LANE);nose.negate()}
     const run=flee[i]
     if(top.y>.9){
       const dx=p.x-x,dz=p.z-z,d=hypot(dx,dz)
       if(d<WIDE)run.lerp(spot.set(dx,0,dz).multiplyScalar((WIDE-d)/max(d,.2)),1-exp(-dt*7));else run.multiplyScalar(exp(-dt*.8))
       p.x=min(ants[0][0]-.05,p.x+run.x);p.z+=run.z;p.y=ground(p.x,p.z)+.012
       const slope=.25;top.set(ground(p.x-slope,p.z)-ground(p.x+slope,p.z),2*slope,ground(p.x,p.z-slope)-ground(p.x,p.z+slope)).normalize()
       // They look about as they go.
       nose.applyAxisAngle(up,.16*sin(t*2.6+i*3))
     }
     side.crossVectors(top,nose).normalize().negate();nose.crossVectors(top,side)
     q.setFromRotationMatrix(basis.makeBasis(side,top,k3.copy(nose).negate()))
     const f=size[i],step=t*PACE*34+i
     bodies.setMatrixAt(i,m.compose(p,q,k3.setScalar(f)))
     pairs.forEach((o,j)=>o.setMatrixAt(i,m.compose(p,swing.copy(q).multiply(turn.setFromAxisAngle(up,(j?-.24:.24)*sin(step))),k3)))
     const load=home?.052+.03*((i*.618)%1):0
     loads.setMatrixAt(i,m.compose(spot.copy(p).addScaledVector(nose,.29*f).addScaledVector(top,.1*f),q,k3.setScalar(load||1e-5)))
   }
   for(const o of [bodies,...pairs,loads])o.instanceMatrix.needsUpdate=true
 }
}
