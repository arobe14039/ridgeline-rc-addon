// The big moments of the Toybox Grand Prix, one function each: the road that is a
// piano, outer space inside the cardboard fort, party poppers that greet whoever
// jumps off the bed, balloons at the start, chalk drawings on the floorboards and a
// train that crosses the road.
import * as T from './node_modules/three/build/three.module.js'
import {pianoKeys} from './playfloor.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {whole} from './playprops.js'
import {createRaceFx} from './racefx.js'
import {layout,fort,tower,COURSE} from './playprix.js'
import {hazards,hazardAt} from './hazards.js'
import {keys,run,createTune,hueOf} from './playtune.js'
const {sin,cos,PI,min,max,abs,floor,hypot}=Math
const {beside,near,length}=layout
const V=T.Vector3

// ---- The piano ---------------------------------------------------------------------------
export function pianoRun({kit,scene,moving,shade,timber,honey,brass}){
 const {mat,strip,show,road,rand,paint,by,put:batch}=kit,N=keys.length,lit=new Float32Array(N),long=run.to-run.from
 const TINTS=['#e2523a','#eda52b','#3fa35c','#2f79c9','#8a55b5']
 // The keys are painted on one sheet: ivory ones across the road, black ones over the
 // joints on the left, and a band on the right in the color of the note.
 const map=paint(512,4096,(c,w,h)=>{
   const Y=d=>h-(d-run.from)/long*h,u=h/long
   c.fillStyle='#2b2533';c.fillRect(0,0,w,h)
   keys.forEach(([a,b,note],k)=>{
     const top=Y(b)+.13*u,tall=(b-a-.26)*u,hue=TINTS[hueOf(note)],g=c.createLinearGradient(0,top,0,top+tall)
     g.addColorStop(0,'#c8b088');g.addColorStop(min(.3,.5*u/tall),'#ecdcb8');g.addColorStop(.62,'#e4d2ab');g.addColorStop(1-min(.3,.55*u/tall),'#dcc79c');g.addColorStop(1,'#a98f6a')
     c.fillStyle=g;c.beginPath();c.roundRect(12,top,w-24,tall,[8,8,12,12]);c.fill()
     c.fillStyle=hue;c.beginPath();c.roundRect(w*.83,top+.3*u,w*.115,tall-.6*u,10);c.fill();c.fillStyle='#ffffff30';c.fillRect(w*.835,top+.36*u,w*.105,.24*u)
     c.fillStyle='#8a7450';c.save();c.translate(w*.62,top+tall*.5);c.scale(.62,1);c.font='800 '+1.7*u+'px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('CCDDEFFGGAAB'[note%12],0,0);c.restore()
   })
   keys.forEach(([a,,note],k)=>{
     if(!k||k%7===3||k%5===0)return
     const top=Y(a+.8),tall=1.6*u;c.fillStyle='#3a254050';c.fillRect(8,top+.3*u,w*.4,tall)
     c.fillStyle='#26222e';c.beginPath();c.roundRect(8,top,w*.38,tall,8);c.fill();c.fillStyle='#4c4860';c.beginPath();c.roundRect(14,top+.28*u,w*.38-24,tall-.8*u,7);c.fill()
   })
 })
 const face=mat(0xffffff,{roughness:.45,map})
 face.onBeforeCompile=s=>{
   s.uniforms.lit={value:lit};s.uniforms.ends={value:new Float32Array(keys.map(k=>(k[1]-run.from)/long))};s.uniforms.hues={value:keys.map(k=>new T.Color(TINTS[hueOf(k[2])]))}
   s.fragmentShader='uniform float lit['+N+'],ends['+N+'];uniform vec3 hues['+N+'];\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float on=0.;vec3 hue=vec3(0.);float from=0.;for(int i=0;i<${N};i++){if(floorUv.y>=from&&floorUv.y<ends[i]){on=lit[i];hue=hues[i];}from=ends[i];}
diffuseColor.rgb=mix(diffuseColor.rgb,hue*(.35+.65*diffuseColor.r),on*.85);totalEmissiveRadiance+=hue*on*.5*diffuseColor.r;}`)
 }
 face.customProgramCacheKey=()=>'piano-run'
 {
   const part=d=>1-(d-run.from)/long
   pianoKeys(face,keys.map(([a,b])=>[12/512,part(b)+.13/long,1-24/512,(b-a-.26)/long]),keys.flatMap(([a],k)=>!k||k%7===3||k%5===0?[]:[[8/512,part(a+.8),.38,1.6/long]]))
 }
 show(strip(run.from,run.to,8,(p,t)=>{const o=(t*2-1)*(p.half+.1);return [o,road(p,o,.016)]},(o,d,t)=>[t,(d-run.from)/long]),face,{cut:false})
 // ---- A metronome that keeps the beat
 const wood=timber[1],swing=[]
 by(812,1,9.5,6,(x,y,z,a)=>{
   const H=17,home=new T.Matrix4().makeRotationY(a).setPosition(x,y,z),part=(g,m,x=0,y=0,z=0,to=home)=>batch(g.translate(x,y,z).applyMatrix4(to),m);shade(x,z,15,14)
   const body=new T.CylinderGeometry(2.3,5.2,H,4,1).rotateY(PI/4).toNonIndexed();body.computeVertexNormals()
   part(body,wood,0,H/2+1.2,0);part(new RoundedBoxGeometry(8.8,1.4,8.8,2,.3),honey,0,.7,0);part(new RoundedBoxGeometry(4.2,.9,4.2,2,.25),honey,0,H+1.5,0);part(new T.SphereGeometry(.9,18,12),brass,0,H+2.5,0)
   const front=home.clone().multiply(new T.Matrix4().makeRotationX(-Math.atan2((5.2-2.3)*.707,H)).setPosition(0,1.2,5.2*.707))
   part(new T.PlaneGeometry(3.1,13.4),mat(0xffffff,{roughness:.6,map:paint(256,1024,(c,w,h)=>{c.fillStyle='#f3e2bd';c.fillRect(0,0,w,h);c.strokeStyle='#c94f30';c.lineWidth=12;c.strokeRect(14,14,w-28,h-28);c.fillStyle='#2f3f5c';for(let i=0;i<17;i++)c.fillRect(i%2?84:56,70+i*54,i%2?88:144,8)})}),0,8.4,.06,front)
   const lean=new T.Group(),arm=whole([[new T.CylinderGeometry(.13,.13,15.4,8).translate(0,7.7,0),'#d9a050'],[new RoundedBoxGeometry(1.9,1.5,.7,2,.2).translate(0,10.4,0),'#c94f30'],[new T.CylinderGeometry(.55,.55,.7,18).rotateX(PI/2),'#d9a050']],.4)
   lean.applyMatrix4(front);arm.position.set(0,1.7,.5);lean.add(arm);scene.add(lean);swing.push(arm)
 })
 moving.push(t=>{for(const arm of swing)arm.rotation.z=.5*sin(t*4.6)})
 const heard=createTune()
 return {
   // Every car lights the keys. This driver hears their own, the others only faintly.
   drive(id,d,x,z,own,answer){
     for(const k of heard(id,d)){lit[k]=1;const q=beside(keys[k][0]);answer.key(keys[k][2]+4,own?.85:.13,own?{x,z}:q)}
   },
   update(dt){for(let i=0;i<N;i++)lit[i]=max(0,lit[i]-dt*1.7)}
 }
}

// ---- Outer space in the fort -----------------------------------------------------------------
export function space({kit,scene,moving,wide,H,windowOf}){
 const {mat,paint,rand,strip,show,add}=kit
 const starry=(w,h,few)=>paint(w,h,(c)=>{
   c.fillStyle='#1b2456';c.fillRect(0,0,w,h)
   // Broad brush strokes of blue and violet, then stars that glow in the dark.
   const wash=(x,y,r,color)=>{for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h]){const g=c.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(X-r,Y-r,2*r,2*r)}}
   for(let i=0;i<16;i++)wash(rand()*w,rand()*h,120+rand()*220,['#2f3f94a0','#4b2f86a0','#16204ca0','#255c8c80'][i%4])
   const star=(x,y,r,a,color)=>{c.fillStyle=color;c.beginPath();for(let k=0;k<10;k++){const q=a+k*PI/5,s=k%2?r*.46:r;c.lineTo(x+s*sin(q),y-s*cos(q))}c.closePath();c.lineJoin='round';c.lineWidth=r*.22;c.strokeStyle=color;c.stroke();c.fill()}
   for(let i=0;i<few;i++){const x=60+rand()*(w-120),y=60+rand()*(h-120),r=16+rand()*24;wash(x,y,r*2.6,'#c9f28a38');star(x,y,r,rand()*7,['#e2f7a0','#fff0b0','#bfeeb4'][i%3])}
   for(let i=0;i<few*4;i++){c.fillStyle='#e8f4c8';c.beginPath();c.arc(rand()*w,rand()*h,2.5+rand()*4,0,7);c.fill()}
 })
 const skin=(tex,glow)=>mat(0xffffff,{roughness:.9,side:T.DoubleSide,map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:glow}),sky=skin(starry(1024,1024,26),.62),night=skin(starry(1024,512,13),.5)
 show(strip(fort.from+.2,fort.to-.2,2,(p,t)=>[(t*2-1)*wide(p),H-.22],(o,d)=>[o/34,d/34]),sky,{cut:false})
 for(let d=fort.from,k=0;d<fort.to-1;d+=9.7,k++)for(const s of [-1,1]){
   const a=beside(d+4.85),v=beside(d+4.85,s*(wide(a.p)-.36)),g=new T.ExtrudeGeometry(windowOf(k),{depth:.12,bevelEnabled:false,curveSegments:20}).translate(0,0,-.06),uv=g.attributes.uv,P=g.attributes.position
   for(let i=0;i<uv.count;i++)uv.setXY(i,(P.getX(i)*-s+k*9.7)/29,P.getY(i)/14.5);add(g,night,v.x,-.1,v.z,0,a.turn+PI/2)
 }
 // ---- Planets of painted paper on threads
 const thread=mat(0xe8dcc0,{roughness:.9}),bands=(a,b,c0)=>paint(256,128,(c,w,h)=>{c.fillStyle=a;c.fillRect(0,0,w,h);for(let i=0;i<5;i++){c.fillStyle=i%2?b:c0;c.beginPath();const y=h*(i+.6)/5.4,t=5+i%3*5;for(let x=0;x<=w;x+=8)c.lineTo(x,y+3*sin(x/w*2*PI*2+i));for(let x=w;x>=0;x-=8)c.lineTo(x,y+t+3*sin(x/w*2*PI*2+i+1));c.fill()}})
 const worlds=[[609,-9.5,8.6,1.7,['#e07a3a','#f4c27a','#b8502a'],true],[613,8.8,9.4,1.15,['#c94f30','#e88a62','#8f3420']],[619,-12.6,8.4,1.35,['#4a9ad0','#d8f0e8','#3f9a62']],[637,9.8,8.8,1.9,['#7a5ab0','#b79be0','#54398a']],[643,-9,9.4,1.2,['#e6b23a','#fbe6a0','#c98a24']],[650,8,8.8,1.5,['#3fa39a','#a8e4d4','#2a7470'],true]]
 const spins=worlds.map(([d,o,y,r,[a,b,c],ring],i)=>{
   const v=beside(d,o),hang=new T.Group();hang.position.set(v.x,H-.2,v.z);scene.add(hang)
   const map=bands(a,b,c),ball=new T.Mesh(new T.SphereGeometry(r,28,20),mat(0xffffff,{map,roughness:.7,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.4}));ball.position.y=y-H;ball.castShadow=true;hang.add(ball)
   if(ring){const q=new T.Mesh(new T.RingGeometry(r*1.35,r*2,48).rotateX(-PI/2+.35),mat(0xf3d79a,{side:T.DoubleSide,roughness:.7,emissive:0x8a6a30,emissiveIntensity:.5}));q.position.y=y-H;hang.add(q)}
   hang.add(new T.Mesh(new T.CylinderGeometry(.05,.05,H-y,5).translate(0,(y-H)/2,0),thread));return [hang,ball,i]
 })
 // ---- A cardboard rocket that flies round the ring tower
 const red='#d2452f',cream='#f3e2bd',hull=(...points)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),22).rotateX(PI/2),parts=[[hull([0,-1.7],[.62,-1.7],[.78,-1],[.82,0],[.66,1]),cream],[hull([.67,1],[.46,1.7],[.2,2.2],[0,2.35]),red]]
 for(let i=0;i<3;i++){const fin=new T.Shape([[.6,-1.8],[1.7,-2.2],[1.6,-1.4],[.7,-.3]].map(p=>new T.Vector2(...p)));parts.push([new T.ExtrudeGeometry(fin,{depth:.12,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1}).translate(0,0,-.06).rotateX(PI/2).rotateZ(i*2*PI/3+PI/2),red])}
 for(const s of [-1,1])parts.push([new T.TorusGeometry(.26,.08,8,20).rotateY(PI/2).translate(s*.8,0,.2),red],[new T.CylinderGeometry(.24,.24,.1,18).rotateZ(PI/2).translate(s*.78,0,.2),'#8fc4e8'])
 const ship=whole(parts,.55),flame=new T.Mesh(new T.ConeGeometry(.5,1.9,14).rotateX(-PI/2),mat(0xffb03a,{emissive:0xff8a20,emissiveIntensity:2.4}));flame.position.z=-2.6;ship.add(flame)
 ship.scale.setScalar(1.25);scene.add(ship)
 const c=beside((tower.from+tower.to)/2)
 moving.push((t,dt,px,pz)=>{
   if(px!==undefined&&hypot(px-c.x,pz-c.z)>95)return
   for(const [o,ball,i] of spins){o.rotation.x=.05*sin(t*.8+i);o.rotation.z=.05*cos(t*.7+i*2);ball.rotation.y=t*(.35+i*.06)}
   const a=t*.85;ship.position.set(c.x+9.2*cos(a),9.3+.7*sin(t*1.3),c.z+12.5*sin(a));ship.rotation.set(-.075*cos(t*1.3),Math.atan2(-9.2*sin(a),12.5*cos(a)),.3,'YXZ');flame.scale.set(1,1,1+.25*sin(t*31))
 })
}

// ---- Party poppers and balloons -----------------------------------------------------------------
export function party({kit,scene,moving,tints}){
 const {mat,paint}=kit,fx=createRaceFx((x,z)=>layout.ground(x,z));scene.add(fx.object)
 const wrap=mat(0xffffff,{roughness:.45,side:T.DoubleSide,map:paint(256,256,(c,w,h)=>{c.fillStyle='#2f5f9c';c.fillRect(0,0,w,h);c.lineWidth=30;c.strokeStyle='#f4c23a';for(let i=-4;i<9;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64+128,h);c.stroke()}})}),gold=mat(0xe6a52a,{roughness:.4}),foot=mat(0xc94f30,{roughness:.5})
 // A paper cone on a block, its mouth over the road.
 const guns=[]
 for(const [d,out,size] of [[440,3.4,1],[449,3.6,.9],[2,6.8,.95]])for(const s of [-1,1]){
   const {p}=beside(d),wall=s>0?p.right:p.left,v=beside(d,s*(wall+out)),y=max(layout.land(v.x,v.z),d>300?6:0),o=new T.Group();o.position.set(v.x,y,v.z);o.rotation.y=v.turn;o.scale.setScalar(size);scene.add(o)
   for(const [g,m] of [[new RoundedBoxGeometry(3.4,3,3.4,2,.3).translate(0,1.4,0),foot],[new T.CylinderGeometry(.5,.7,2,14).translate(0,3.4,0),gold]])kit.put(g.scale(size,size,size).rotateY(v.turn).translate(v.x,y,v.z),m)
   const tube=new T.Mesh(mergeGeometries([new T.CylinderGeometry(2,.5,5.4,30,1,true).translate(0,1.6,0),new T.TorusGeometry(2,.2,10,34).rotateX(PI/2).translate(0,4.3,0),new T.CylinderGeometry(.62,.3,.8,16).translate(0,-1.4,0)]),wrap);tube.castShadow=true;tube.position.y=4.4;tube.rotation.z=s*.62;o.add(tube)
   const lean=s*.62,m=new V(-sin(lean)*4.4*size*cos(v.turn),y+(4.4+4.4*cos(lean))*size,sin(lean)*4.4*size*sin(v.turn))
   guns.push({d,tube,kick:0,rest:0,x:v.x+m.x,y:m.y,z:v.z+m.z,dx:v.dz*s,dz:-v.dx*s,sx:-v.dx,sz:-v.dz})
 }
 // Paper flies over the road, and along it as fast as the cars do.
 const paper=[0xf0702b,0xfff0c8,0x4aa0d8,0xf0b42c,0x58b06a,0xd8508a],off=n=>(Math.random()-.5)*2*n
 const burst=(g,n)=>{for(let i=0;i<n;i++){const f=5+Math.random()*13,on=4+Math.random()*17;fx.add('paper',[g.x+off(1),g.y+off(.8),g.z+off(1)],{v:[g.dx*f-g.sx*on+off(2),3+Math.random()*9,g.dz*f-g.sz*on+off(2)],size:.5+Math.random()*.5,life:2+Math.random()*1.6,tint:paper[i%6],spin:off(9),turn:Math.random()*6,fall:8,drag:.9,flutter:true,ground:true})}}
 // ---- Balloons that fly up from behind the start when the lights go green
 const COUNT=26,bag=new T.LatheGeometry([[0,-1.5],[.16,-1.5],[.1,-1.34],[.55,-.95],[1,-.2],[1.1,.4],[.9,.98],[.48,1.34],[0,1.46]].map(p=>new T.Vector2(...p)),18),bags=new T.InstancedMesh(bag,mat(0xffffff,{roughness:.28}),COUNT),e=new T.Object3D(),seats=Array.from({length:COUNT},(_,i)=>{const s=i%2?1:-1,v=beside(4+(i>>1)*2.1,s*(12.6+(i*7%5)*.8));bags.setColorAt(i,new T.Color(tints[i%6]));return [v.x,v.z,i*.618%1]})
 bags.frustumCulled=false;bags.castShadow=true;bags.count=0;scene.add(bags)
 let flown=Infinity,was=null,before=new Map()
 return {
   fx,
   go(live){if(live&&was===false)flown=0;was=live},
   drive(id,d,own,answer){
     const from=before.get(id);before.set(id,d)
     if(from===undefined)return
     for(const at of [440,2]){
       if(!(from<at+(at<9?length:0)&&(at<9?d<60&&d>=at&&from>length-60:d>=at&&d-from<20)))continue
       const mine=guns.filter(g=>g.d===at||at===440&&g.d===449)
       if(mine[0].rest>0)continue
       fx.ready()
       for(const g of mine){g.rest=own?.35:.9;g.kick=1;burst(g,own?46:14);fx.puffs({x:g.x,y:g.y,z:g.z},3,{size:1,force:3,alpha:.35})}
       answer.play?.('pop',own?.8:.3,mine[0])
     }
   },
   update(dt){
     fx.update(dt)
     for(const g of guns){g.rest-=dt;if(g.kick){g.kick=max(0,g.kick-dt*3.4);g.tube.position.y=4.4-.7*g.kick*g.kick;g.tube.scale.set(1+.16*g.kick,1-.14*g.kick,1+.16*g.kick)}}
     flown+=dt;bags.count=flown<11?COUNT:0
     if(bags.count){seats.forEach(([x,z,k],i)=>{const t=max(0,flown-k*1.1),y=t*(2+t*.9)*(.8+.4*k);e.position.set(x+1.4*sin(t*1.1+i),y-2.4,z+1.2*cos(t*.9+i));e.rotation.set(.16*sin(t*2+i),0,.16*cos(t*1.7+i));e.scale.setScalar(y>64||!t?0.001:1.25+.4*k);e.updateMatrix();bags.setMatrixAt(i,e.matrix)});bags.instanceMatrix.needsUpdate=true}
   }
 }
}

// ---- Chalk drawings on the floorboards, along the outside of the long slide -----------------------
export function chalk({kit}){
 const {mat,paint,strip,show,road,rand}=kit,from=98,to=206
 const map=paint(1024,4096,(c,w,h)=>{
   c.clearRect(0,0,w,h);c.lineCap=c.lineJoin='round'
   const line=(color,wide,draw)=>{c.strokeStyle=color;c.lineWidth=wide*1.5;c.beginPath();draw();c.stroke()},at=(x,y,k,draw)=>{c.save();c.translate(x*w,y*h);c.scale(k,k);draw();c.restore()}
   const W='#fffaf0',Y='#ffd65a',R='#ff8f7a',B='#9ad4ff',G='#b4eca0'
   // Drawn to be read by whoever drives up the picture.
   at(.72,.93,1.25,()=>{line(Y,15,()=>c.arc(0,0,62,0,7));for(let i=0;i<10;i++){const a=i*PI/5;line(Y,13,()=>{c.moveTo(88*cos(a),88*sin(a));c.lineTo(126*cos(a),126*sin(a))})}})
   at(.25,.8,1.3,()=>{for(let i=0;i<7;i++){const two=i%3===1;for(const s of two?[-1,1]:[0]){line([W,B,R][i%3],11,()=>c.rect(s*56-54,-i*112,108,104));c.fillStyle=W;c.font='800 74px B, sans-serif';c.textAlign='center';c.fillText([1,2,4,5,6,8,9][i]+(two&&s>0?1:0),s*56,-i*112+78)}}})
   at(.7,.72,1.5,()=>{line(R,15,()=>{c.moveTo(-150,30);c.lineTo(-128,-26);c.lineTo(-56,-36);c.lineTo(-20,-84);c.lineTo(62,-82);c.lineTo(92,-32);c.lineTo(150,-20);c.lineTo(154,30);c.closePath()});for(const x of [-84,88]){line(W,15,()=>c.arc(x,34,32,0,7))}line(Y,9,()=>{for(const y of [-60,-24,12]){c.moveTo(-190,y);c.lineTo(-250,y)}})})
   at(.3,.47,1.5,()=>{line(G,15,()=>{for(let i=0;i<=60;i++){const a=i*.24,r=8+i*1.35;c.lineTo(r*cos(a),r*sin(a)-20)}});line(G,15,()=>{c.moveTo(-90,68);c.lineTo(110,68);c.quadraticCurveTo(156,64,150,0)});line(G,9,()=>{c.moveTo(150,0);c.lineTo(170,-44);c.moveTo(146,0);c.lineTo(134,-46)});line(W,9,()=>{c.moveTo(-130,68);c.lineTo(-200,68)})})
   at(.72,.42,1.5,()=>{for(const [i,k] of [R,Y,G,B].entries())line(k,19,()=>c.arc(0,40,150-i*25,PI,2*PI));for(const s of [-1,1])line(W,13,()=>{for(const [x,y] of [[-30,0],[0,-16],[30,0]]){c.moveTo(s*112+x+24,48+y);c.arc(s*112+x,48+y,24,0,7)}})})
   at(.3,.21,1.5,()=>{line(B,15,()=>{c.moveTo(0,-140);c.quadraticCurveTo(66,-60,44,60);c.lineTo(-44,60);c.quadraticCurveTo(-66,-60,0,-140);c.moveTo(44,20);c.lineTo(92,84);c.lineTo(40,60);c.moveTo(-44,20);c.lineTo(-92,84);c.lineTo(-40,60)});line(W,13,()=>c.arc(0,-34,22,0,7));line(Y,13,()=>{c.moveTo(-26,80);c.lineTo(-14,128);c.lineTo(0,86);c.lineTo(14,128);c.lineTo(26,80)})})
   for(const [x,y,r,k] of [[.78,.24,50,Y],[.6,.13,36,W],[.86,.1,44,B],[.55,.86,36,B],[.52,.57,40,Y],[.86,.57,32,W],[.14,.33,36,R],[.5,.31,30,W]])at(x,y,1,()=>line(k,11,()=>{for(let i=0;i<=5;i++){const a=i*4*PI/5-PI/2;c.lineTo(r*cos(a),r*sin(a))}}))
   // The grain of the wood shows through.
   c.globalCompositeOperation='destination-out';for(let i=0;i<520;i++){c.fillStyle='rgba(0,0,0,'+(.12+rand()*.3)+')';c.fillRect(rand()*w,rand()*h,50+rand()*260,2+rand()*4)}c.globalCompositeOperation='source-over'
 })
 show(strip(from,to,10,(p,t)=>{const o=(t*2-1)*(p.half-1.2);return [o,road(p,o,.036)]},(o,d,t)=>[t,(d-from)/(to-from)]),mat(0xffffff,{map,transparent:true,opacity:.95,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1}),{order:1})
}

// ---- The toy train that crosses the road between two tunnels ----------------------------------------
// When it comes is settled in playprix.js, see hazards.js. Its lamps flash and its
// bell rings from a moment before it leaves the tunnel.
export const GATE={at:hazards[COURSE].find(h=>h.kind==='express').distance,half:2.95}
export function crossing({kit,scene,moving,shade,timber,honey,fx}){
 const {mat,paint,put,claim}=kit,h=hazards[COURSE].find(h=>h.kind==='express'),{p}=h,at={},home=beside(p.distance),floorAt=p.lift
 // From here on x runs along the road, z across it, positive to the right.
 const place=new T.Matrix4().makeBasis(new V(p.dx,0,p.dz),new V(0,1,0),new V(-p.dz,0,p.dx)).setPosition(p.x,0,p.z)
 const part=(g,m,x=0,y=0,z=0)=>put(g.translate(x,y,z).applyMatrix4(place),m),world=(x,y,z)=>new V(x,y,z).applyMatrix4(place)
 // ---- Wooden rails, let into the road and lying on the floor beside it
 const beech=mat(0xffffff,{roughness:.6,map:paint(256,512,(c,w,h)=>{
   c.fillStyle='#dcae70';c.fillRect(0,0,w,h);for(let i=0;i<9;i++){c.strokeStyle='#a8743c40';c.lineWidth=6;c.beginPath();const x=(i+.5)*w/9;for(let y=0;y<=h;y+=16)c.lineTo(x+5*sin(y/h*2*PI+i),y);c.stroke()}
   for(const x of [.2,.7]){c.fillStyle='#6b421f';c.fillRect(w*x,0,w*.1,h);c.fillStyle='#f3cf94';c.fillRect(w*x-5,0,5,h)}c.fillStyle='#5a341890';c.fillRect(0,0,w,7)})}),stripes=mat(0xffffff,{roughness:.85,map:paint(512,128,(c,w,h)=>{c.fillStyle='#f4b92e';c.fillRect(0,0,w,h);c.fillStyle='#26222e';for(let i=-1;i<9;i++){c.beginPath();c.moveTo(i*64,h);c.lineTo(i*64+32,h);c.lineTo(i*64+64,0);c.lineTo(i*64+32,0);c.fill()}})})
 const flat=(w,l,u,v)=>{const g=new T.PlaneGeometry(w,l,Math.ceil(w/1.2),Math.ceil(l/1.2)).rotateX(-PI/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);return g}
 // Pressed onto the road, which rises and leans a little here.
 const laid=(g,m,x,up,z)=>{g.translate(x,0,z).applyMatrix4(place);const P=g.attributes.position;for(let i=0;i<P.count;i++){const s=layout.near(P.getX(i),P.getZ(i));P.setY(i,(s?layout.level(s.p,max(-s.p.left,min(s.p.right,s.off))):floorAt)+up)}g.computeVertexNormals();put(g,m)}
 laid(flat(4.4,p.left+p.right,1,4),beech,0,.08,(p.right-p.left)/2)
 for(const s of [-1,1])laid(flat(p.half*2,.9,5,1).rotateY(PI/2),stripes,s*3.1,.05,0)
 for(const s of [-1,1]){
   const wall=s>0?p.right:p.left
   part(new RoundedBoxGeometry(4.4,.5,3,1,.08),honey,0,.1,s*(wall+1.4));part(flat(4.4,3,1,.6),beech,0,.36,s*(wall+1.4))
   // ---- A hill of painted wood with a hole through it
   const W=11,H=10.6,R=2.7,UP=3.3,LONG=15,hill=new T.Shape();hill.moveTo(-W/2,0);hill.lineTo(-R,0);hill.lineTo(-R,UP);hill.absarc(0,UP,R,PI,0,true);hill.lineTo(R,0);hill.lineTo(W/2,0);hill.bezierCurveTo(W/2,5.5,W/2-1.6,H-1.4,1.4,H);hill.bezierCurveTo(-W/2+2.6,H+.4,-W/2,6,-W/2,0)
   const from=wall+2.6,g=new T.ExtrudeGeometry(hill,{depth:LONG,bevelEnabled:true,bevelSize:.3,bevelThickness:.4,bevelSegments:3,curveSegments:20}),far=s*(from+LONG/2)
   if(s<0)g.rotateY(PI);part(g,mat(0x5f9a48,{roughness:.7}),0,0,s*from)
   part(new T.PlaneGeometry(2*R+.8,UP+R+.5).rotateY(s>0?PI:0),mat(0x120d14,{roughness:1}),0,(UP+R)/2,s*(from+2.4))
   // Stones round the mouth, two trees and a path of light green on top.
   const stones=[mat(0xe6d3aa,{roughness:.7}),mat(0xc9ab7c,{roughness:.7})]
   for(let i=0;i<9;i++){const a=PI*i/8;part(new RoundedBoxGeometry(1.25,1.1,.8,2,.14).rotateZ(a-PI/2),stones[i%2],(R+.55)*cos(a),UP+(R+.55)*sin(a),s*(from-.35))}
   for(const e of [-1,1])for(let i=0;i<3;i++)part(new RoundedBoxGeometry(1.25,1.02,.85,2,.14),stones[(i+1)%2],e*(R+.55),.52+i*1.05,s*(from-.35))
   for(const [x,z,k] of [[-1.6,4,1.1],[1.4,7.6,1.35],[-1.2,11.6,1]]){const y=H-.5,Z=s*(from+z);part(new T.CylinderGeometry(.36*k,.42*k,1.8*k,12),timber[2],x,y+.5,Z);for(const [Y,q,c] of [[1.2,1.6,0x3c8a4c],[2.4,1.25,0x63a548],[3.4,.9,0x3c8a4c]])part(new T.LatheGeometry([[0,0],[q*.86*k,0],[q*k,.1*k],[q*.97*k,.24*k],[q*.42*k,1.25*k],[0,1.34*k]].map(p=>new T.Vector2(...p)),20),mat(c,{roughness:.65}),x,y+Y*k,Z)}
   const c=world(0,0,far);shade(c.x,c.z,abs(p.dz)>.7?LONG+4:W+4,abs(p.dz)>.7?W+4:LONG+4)
   for(let z=1;z<LONG;z+=3){const q=world(0,0,s*(from+z));claim(q.x,q.z,6.4)}
 }
 // ---- Crossing lamps, on both sides
 const lamps=[0,1].map(()=>mat(0x7a1410,{emissive:0xff2a14,emissiveIntensity:.1,roughness:.3})),white=mat(0xf6ecd6,{roughness:.5}),black=mat(0x26222e,{roughness:.5}),red=mat(0xd2452f,{roughness:.45})
 for(const s of [-1,1]){
   const z=s*((s>0?p.right:p.left)+2.2),x=-6.4
   part(new T.CylinderGeometry(.2,.26,7,12),white,x,3.4,z);for(const y of [1.2,3.2])part(new T.CylinderGeometry(.27,.27,.8,12),red,x,y,z);part(new RoundedBoxGeometry(1.1,.5,1.1,2,.12),black,x,.25,z)
   for(const a of [-.72,.72])part(new RoundedBoxGeometry(.18,.7,3.9,2,.08).rotateX(a),white,x-.24-(a>0?.06:0),7,z)
   part(new RoundedBoxGeometry(.3,.4,3.2,2,.1),black,x-.1,5,z);for(const [i,e] of [-1,1].entries()){part(new T.CylinderGeometry(.72,.72,.24,24).rotateZ(PI/2),black,x-.24,5,z+e*1.05);part(new T.SphereGeometry(.5,18,12).scale(.45,1,1),lamps[i],x-.36,5,z+e*1.05)}
 }
 // ---- Gates in the barrier. The train pushes them open and they fall shut behind it.
 const plank=(w,h,d,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,.06).translate(x,y,z),leaf=whole([[plank(.2,1.45,.2,.1,.78,0),'#26222e'],...[.45,.95,1.45,1.95,2.45].map((x,i)=>[plank(.44,1.25+.12*sin((i+.5)/5*PI),.16,x,.76,0),i%2?'#f3e2bd':'#d2452f']),...[.42,1.1].map(y=>[plank(2.6,.2,.3,1.35,y,0),'#f0b42c'])],.45),leaves=new T.InstancedMesh(leaf.geometry,leaf.material,4),hinge=new T.Object3D();leaves.castShadow=leaves.receiveShadow=true;leaves.frustumCulled=false;scene.add(leaves)
 for(const s of [-1,1])for(const e of [-1,1]){const z=s*((s>0?p.right:p.left)+.7);part(new T.CylinderGeometry(.2,.24,2.1,12),red,e*2.85,1.05+floorAt,z);part(new T.SphereGeometry(.32,16,12),honey,e*2.85,2.3+floorAt,z)}
 const swing=side=>{
   let i=0
   for(const s of [-1,1])for(const e of [-1,1]){
     const z=s*((s>0?p.right:p.left)+.7),gap=side===null?9:abs(side-z)-h.long,open=1-min(1,max(0,gap/2.6)),a=open*open*(3-2*open)*1.5
     // From the post to the middle, and round with the train, which goes to the left.
     hinge.position.set(e*2.75,floorAt,z);hinge.rotation.set(0,e>0?PI-a:a,0);hinge.updateMatrix();leaves.setMatrixAt(i++,hinge.matrix.premultiply(place))
   }
   leaves.instanceMatrix.needsUpdate=true
 }
 swing(null);let shut=true
 // ---- The train itself, facing -z
 const model=group=>{
   const o=new T.Group(),R='#c94f30',B='#2f5f9c',Y='#e6a52a',G='#3f8458',C='#f3e2bd',D='#2a2632',A='#d9a050',tin=(r,l,z,y=2.5,top=r)=>new T.CylinderGeometry(top,r,l,26).rotateX(-PI/2).translate(0,y,z),block=(w,h,d,x,y,z,r=.16)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z),up=(points,x,y,z)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),22).translate(x,y,z)
   const parts=[[block(2.5,.6,5.2,0,1.25,-3.3,.2),D],[tin(1.12,3,-4.1),B],[tin(1.18,.34,-5.55),A],[tin(1.18,.26,-3.9),A],[tin(.98,.2,-5.78),D],[new T.SphereGeometry(.3,14,10).translate(0,2.5,-5.86),Y],
     [block(2.6,2.7,1.9,0,2.8,-1.75,.2),R],[block(3.1,.36,2.5,0,4.3,-1.75,.16),B],[block(2.64,.9,.9,0,3.3,-1.75,.1),'#ffd98a'],
     [up([[0,0],[.42,0],[.36,.9],[.72,1.5],[.74,1.75],[.5,1.78],[.46,1.5]],0,3.5,-5),D],[up([[.76,0],[.8,.1],[.76,.24],[.6,.26]],0,5,-5),A],[up([[0,0],[.5,0],[.52,.4],[.34,.78],[0,.92]],0,3.5,-3.8),A],[up([[0,0],[.14,0],[.12,.5],[.24,.6],[0,.72]],0,3.55,-2.95),A],
     [block(2.7,.34,.4,0,1.1,-6,.1),R]]
   for(let i=-2;i<=2;i++)parts.push([block(.24,.9,.3,i*.5,.72,-6.08+abs(i)*.12,.06),R])
   for(const s of [-1,1])parts.push([tin(.3,.24,-6.12,1.15),A])
   for(const [z,color] of [[1.1,G],[4.5,Y]]){parts.push([block(2.4,.5,3,0,1.2,z,.14),D],[block(.3,.3,.5,0,1.15,z-1.75,.08),A]);for(const s of [-1,1])parts.push([block(.22,1.3,3,s*1.2,2,z,.08),color],[block(2.4,1.3,.22,0,2,z+s*1.4,.08),color])}
   // A load of blocks and marbles.
   for(const [x,z,color,a] of [[-.5,.5,R,.2],[.55,.6,C,-.1],[-.4,1.7,B,.4],[.5,1.7,Y,0],[0,1.1,G,.5]])parts.push([block(.95,.95,.95,0,0,0,.12).rotateY(a).translate(x,x?2.2:3.1,z),color])
   for(const [x,y,z,color] of [[-.55,2.4,3.8,R],[.55,2.4,3.9,B],[0,2.4,4.6,G],[-.6,2.4,5.3,C],[.6,2.4,5.2,R],[0,3.2,4.2,A],[.1,3.15,5,B]])parts.push([new T.SphereGeometry(.56,18,14).translate(x,y,z),color])
   const body=whole(parts,.4);o.add(body)
   const rim=[[new T.CylinderGeometry(.72,.72,.3,22).rotateZ(PI/2),R],[new T.CylinderGeometry(.5,.5,.34,18).rotateZ(PI/2),C],[new T.CylinderGeometry(.17,.17,.44,12).rotateZ(PI/2),A]];for(let i=0;i<3;i++)rim.push([block(.4,.14,1,0,0,0,.05).rotateX(i*PI/3),R])
   const wheel=whole(rim,.45),spots=[-5,-3.5,-1.6,.2,2,3.6,5.4].flatMap(z=>[[-1.36,z],[1.36,z]]),wheels=new T.InstancedMesh(wheel.geometry,wheel.material,spots.length),e=new T.Object3D();wheels.castShadow=true;wheels.frustumCulled=false;o.add(wheels)
   const rods=whole([[block(.14,.2,2.2,-1.62,0,0,.05),A],[block(.14,.2,2.2,1.62,0,0,.05),A]],.35);o.add(rods);group.add(o)
   let puff=0,rolled=0,was=null
   return Object.assign(o,{go(t,side,speed){
     if(was!==null&&abs(side-was)<3)rolled+=abs(side-was);was=side
     const a=-rolled/.72;spots.forEach(([x,z],i)=>{e.position.set(x,.74,z);e.rotation.x=a;e.updateMatrix();wheels.setMatrixAt(i,e.matrix)});wheels.instanceMatrix.needsUpdate=true
     rods.position.set(0,.74+.36*cos(a),-4.25+.36*sin(a));body.position.y=.03*abs(sin(rolled*1.6))
     if(t-puff>.13||t<puff){puff=t;const q=new V(0,5.4,-5);o.updateMatrixWorld();q.applyMatrix4(o.matrixWorld);fx.ready();fx.add('smoke',q,{v:[0,2.6,0],size:.9,grow:1.7,life:1.3,alpha:.5,tint:0xf4ece0,drag:.6,turn:t*9%6,spin:.6})}
   }})
 }
 ;(scene.userData.roamers??={}).express=model
 const mid=world(0,3,0);let soon=false,coming=false,ring=0
 return {
   update(){
     const t=scene.userData.roam;coming=false
     if(t!==undefined){hazardAt(h,t,at);coming=at.here;soon=coming||hazardAt(h,t+1.6,at).here}else soon=false
     if(coming||!shut){swing(coming?at.side:null);shut=!coming}
     const beat=(t??0)*2.6%1<.5
     lamps[0].emissiveIntensity=soon&&beat?3:.1;lamps[1].emissiveIntensity=soon&&!beat?3:.1
   },
   // Its bell and whistle, for whoever is near.
   hear(dt,own,answer){
     const far=own?hypot(own.x-mid.x,own.z-mid.z):999,loud=max(0,1-far/75);ring-=dt
     if(soon&&loud&&ring<=0){ring=.38;answer.key(19,.42*loud,own,false)}
   }
 }
}
