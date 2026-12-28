// Draws the summit bells of bells.js: a gate of rough poles, a brass bell that
// swings, a rope to brush past and a flag that shows from the valley.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {GATE,createBells,summits} from './bells.js'
import {kitShape} from './desertkit.js'
import {createRaceFx} from './racefx.js'
const {sin,cos,PI}=Math
const FLAGS=[0xe8742a,0x2f8a86,0xeab044,0xd9583a,0x3f78b8]
const tinted=(g,color,shade=()=>1)=>{
 g=g.index?g.toNonIndexed():g
 const c=new T.Color(color),p=g.attributes.position,list=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){const s=shade(p.getX(i),p.getY(i),p.getZ(i));list.set([c.r*s,c.g*s,c.b*s],i*3)}
 g.setAttribute('color',new T.BufferAttribute(list,3));g.deleteAttribute('uv');return g
}
export function summitBells(scene,ground){
 const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),brass=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.55})
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide}),clock={value:0}
 cloth.onBeforeCompile=s=>{s.uniforms.clock=clock;s.vertexShader='uniform float clock;attribute float loose;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;float flap=clock*5.+position.x*1.1+position.z*.9;transformed+=vec3(sin(flap)*.5,sin(flap*.7)*.18,cos(flap)*.5)*loose;')}
 cloth.customProgramCacheKey=()=>'summit-flag'
 const up=new T.Vector3(0,1,0),timber=[],flags=[],{half,tall,mouth}=GATE
 // A peeled pole: thicker at one end, with knots, bands of cord where two meet.
 const pole=(list,m,a,b,r,color=0x8a5c3a)=>{
   const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),long=d.length()
   const g=tinted(new T.CylinderGeometry(r*.86,r,long,18,6),color,(x,y)=>.86+.2*sin(y*2.3+x*5)**2+(y<-long/2+.5?-.16:0))
   list.push(g.translate(0,long/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(...a).applyMatrix4(m))
 }
 const cord=(m,x,y)=>{for(let k=0;k<3;k++)timber.push(tinted(new T.TorusGeometry(.27,.055,10,28).rotateX(PI/2+.12*(k-1)).translate(x,y+(k-1)*.12,0),0xe6d3a6).applyMatrix4(m))}
 const place=summits.map(({x,z,turn},i)=>{
   const y=ground(x,z),m=new T.Matrix4().makeRotationY(turn).setPosition(x,y,z),foot=s=>ground(x+s*half*cos(turn),z-s*half*sin(turn))-y
   for(const s of [-1,1]){
     pole(timber,m,[s*half,foot(s)-.5,0],[s*(half-.12),tall,0],.24);cord(m,s*(half-.1),tall-.5)
     // Stones hold each foot.
     for(let k=0;k<5;k++){const a=k*1.26+i,g=kitShape('stone'+'ABCD'[(k+i)%4]).clone();g.scale(.8,.8,.8).rotateY(a).translate(s*half+.5*cos(a),foot(s)-.12,.5*sin(a));timber.push(tinted(g,k%2?0xb86a45:0xcf8558).applyMatrix4(m))}
   }
   pole(timber,m,[-half-.7,tall-.5,0],[half+.7,tall-.42,0],.2,0x7a4f32)
   for(const s of [-1,1])pole(timber,m,[s*(half-.1),tall-1.7,0],[s*(half-1.25),tall-.5,0],.1,0x9a6a44)
   // The flag flies from the longer left post.
   const high=9.4,s=i%2?1:-1;pole(timber,m,[s*(half-.12),tall-.4,0],[s*(half-.12),high,0],.12,0xb07a4c)
   // Narrow at its end, held at the pole and free further out.
   const g=new T.PlaneGeometry(3.4,1.7,10,3).translate(1.7,0,0),p=g.attributes.position,loose=new Float32Array(p.count)
   for(let k=0;k<p.count;k++){loose[k]=p.getX(k)/3.4;p.setY(k,p.getY(k)*(1-loose[k]*.8))}
   g.setAttribute('loose',new T.BufferAttribute(loose,1))
   flags.push(tinted(g,FLAGS[i],X=>X>1.1&&X<1.9?1.4:1).translate(s*(half-.12),high-.95,0).applyMatrix4(m))
   return {x,y,z,turn}
 })
 for(const [list,m] of [[timber,wood],[flags,cloth]]){const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=o.receiveShadow=true;scene.add(o)}
 // ---- The bells hang from the crossbeam and swing across the gate ----
 const hang=tall-.62,low=mouth-hang,profile=[[.02,-.18],[.3,-.2],[.42,-.34],[.5,-.7],[.58,-1.15],[.72,-1.5],[.94,low+.02],[.9,low-.04],[.8,low+.02],[.62,-1.45],[.46,-1.1],[.3,-.5]]
 const bell=mergeGeometries([
   tinted(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),36),0xe0a33a,(x,y)=>y<-1.42&&y>-1.56?.62:y>-.62&&y<-.5?.7:1),
   tinted(new T.TorusGeometry(.2,.07,8,18).translate(0,-.06,0),0xb9802c),tinted(new T.SphereGeometry(.2,14,10).translate(0,low-.02,0),0x6d4a2a),
   tinted(new T.CylinderGeometry(.04,.04,1.3,6).translate(0,low-.65,0),0xf0ddb0),tinted(new T.ConeGeometry(.17,.42,10).translate(0,low-1.4,0),0xd9583a)])
 const hung=new T.InstancedMesh(bell,brass,summits.length);hung.castShadow=true;hung.frustumCulled=false;scene.add(hung)
 const fx=createRaceFx(ground);scene.add(fx.object)
 const pose=new T.Matrix4(),tilt=new T.Matrix4(),lift=new T.Matrix4().makeTranslation(0,hang,0)
 let api=null
 const game=createBells({height:ground,
   ring:(b,loud)=>{api?.key(b.note,loud,b,true);fx.ready();fx.ring({x:b.x,y:b.y+3.4,z:b.z},7,0xffdc8a,.7,.4)},
   rang(n,b){api?.notify(n<summits.length?'Summit bell '+n+' of '+summits.length:'All '+n+' summit bells!',b);if(n<summits.length)api?.cheer(b)},
   all(last){api?.cheer(last);fx.ready();for(const b of game.bells)fx.confetti({x:b.x,y:b.y+4,z:b.z},40,8)}})
 const draw=()=>{game.bells.forEach((b,i)=>{const q=place[i];pose.makeRotationY(q.turn).setPosition(q.x,q.y,q.z).multiply(lift).multiply(tilt.makeRotationX(b.swing*.75*sin(b.time*4.6)));hung.setMatrixAt(i,pose)});hung.instanceMatrix.needsUpdate=true}
 draw()
 return (dt,movers,answer)=>{
   api=answer;clock.value+=dt;game.update(dt,movers);fx.update(dt)
   if(game.bells.some(b=>b.swing>.003))draw()
 }
}
