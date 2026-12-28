// Two quieter parts of the Toybox Grand Prix brought to life: the building site on
// the brick plate, with a ball that swings over the road from a gantry and a digger at
// work, and the bedtime mobile that turns above the quilt.
import * as T from './node_modules/three/build/three.module.js'
import {whole,block,pin,brick} from './playprops.js'
import {layout,COURSE} from './playprix.js'
import {hazards} from './hazards.js'
const {sin,cos,PI,max,hypot,atan2}=Math
const {beside,level}=layout
const V=T.Vector3
const RED='#c94f30',BLUE='#2f5f9c',YELLOW='#e6a52a',GREEN='#3f8458',CREAM='#f3e2bd',DARK='#2a2632',GOLD='#d9a050'

export function yard({kit,scene,moving,shade}){
 const {mat,paint,claim,strip,show,road}=kit,h=hazards[COURSE].find(h=>h.kind==='wrecker'),{p}=h
 // From here on x runs along the road, z across it, positive to the right.
 const frame=new T.Group();frame.matrixAutoUpdate=false;frame.matrix.makeBasis(new V(p.dx,0,p.dz),new V(0,1,0),new V(-p.dz,0,p.dx)).setPosition(p.x,0,p.z);scene.add(frame);frame.updateMatrixWorld(true)
 // ---- The gantry: two towers of bricks and posts, with a beam that the ball hangs from
 const BALL=1.75,TOP=level(p,h.side)+BALL*2+h.rope,left=-p.left-4,right=p.right+4,wide=right-left,mid=(left+right)/2,parts=[]
 for(const [i,z] of [left,right].entries()){
   for(let r=0;r<3;r++)for(const [e,k] of [[-1,0],[1,1]])parts.push(...(r%2?brick(2,4,e*1.2,.75+r*1.5,z,[RED,BLUE,GREEN][(r+k+i)%3]):brick(4,2,0,.75+r*1.5,z+e*1.2,[RED,BLUE,GREEN][(r+k+i)%3])))
   for(const a of [-1,1])for(const b of [-1,1])parts.push([block(.8,TOP-4.4,.8,a*1.5,4.4+(TOP-4.4)/2,z+b*1.5,.1),YELLOW])
   for(let y=7.5,k=0;y<TOP;y+=3.6,k++)for(const s of [-1,1]){parts.push([block(3.8,.6,.8,0,y,z+s*1.5,.08),YELLOW],[block(.8,.6,3.8,s*1.5,y,z,.08),YELLOW]);parts.push([block(.36,4.4,.36,0,0,0,.06).rotateZ(k%2?.72:-.72).translate(0,y-1.8,z+s*1.5),CREAM],[block(.36,4.4,.36,0,0,0,.06).rotateX(k%2?.72:-.72).translate(s*1.5,y-1.8,z),CREAM])}
   parts.push(...brick(4,4,0,TOP+.75,z,RED))
   const q=new V(0,0,z).applyMatrix4(frame.matrix);claim(q.x,q.z,4.4);shade(q.x,q.z,11,11)
 }
 for(const s of [-1,1])parts.push([block(.6,.6,wide-4.6,s*1.2,TOP+.4,mid,.1),YELLOW],[block(.6,.6,wide-4.6,s*1.2,TOP+3,mid,.1),YELLOW])
 for(let z=left+3,k=0;z<right-3;z+=2.2,k++)for(const s of [-1,1])parts.push([block(.3,3.2,.3,0,0,0,.05).rotateX(k%2?.7:-.7).translate(s*1.2,TOP+1.7,z+1),CREAM])
 // The trolley with its wheel.
 parts.push([block(3,1,2.6,0,TOP-.3,h.side,.15),BLUE],[pin(1,.5,0,0,0,1,24).rotateZ(PI/2).translate(0,TOP-.8,h.side),DARK],[pin(.3,.9,0,0,0,.3,12).rotateZ(PI/2).translate(0,TOP-.8,h.side),GOLD])
 frame.add(whole(parts))
 const sign=mat(0xffffff,{roughness:.6,map:paint(1024,192,(c,w,h)=>{
   c.fillStyle='#e6a52a';c.fillRect(0,0,w,h);c.fillStyle='#2a2632';for(let i=-1;i<18;i++)for(const y of [0,h-30]){c.beginPath();c.moveTo(i*64,y+30);c.lineTo(i*64+32,y+30);c.lineTo(i*64+64,y);c.lineTo(i*64+32,y);c.fill()}
   c.font='800 112px B, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BRICK YARD',w/2,h/2+5)})})
 const board=new T.Mesh(new T.PlaneGeometry(15,2.8).rotateY(-PI/2),sign);board.position.set(-1.72,TOP+1.7,h.side);frame.add(board)
 const back=whole([[block(.2,3.1,15.3,-1.58,TOP+1.7,h.side,.06),DARK]]);frame.add(back)
 // ---- Lines on the road where it comes down
 const hatch=mat(0xffffff,{roughness:.7,map:paint(512,64,(c,w,h)=>{c.fillStyle='#f4b92e';c.fillRect(0,0,w,h);c.fillStyle='#26222e';for(let i=-1;i<9;i++){c.beginPath();c.moveTo(i*64,h);c.lineTo(i*64+32,h);c.lineTo(i*64+64,0);c.lineTo(i*64+32,0);c.fill()}})})
 for(const e of [-1,1])show(strip(h.distance+e*3-.5,h.distance+e*3+.5,8,(p,t)=>{const o=(t*2-1)*p.half;return [o,road(p,o,.03)]},(o,d,t)=>[t*5,d-h.distance]),hatch,{cut:false})
 // ---- The ball. The chain runs from the trolley to wherever it is.
 const hook=new V(0,TOP-1.4,h.side).applyMatrix4(frame.matrix),links=[];for(let i=0;i<20;i++)links.push([new T.TorusGeometry(.26,.09,6,12).scale(.75,1.5,1).rotateY(i%2*PI/2).translate(0,(i+.5)/20,0),DARK])
 const chain=whole(links.map(([g,c],i)=>[g.translate(0,-(i+.5)/20,0).scale(1,1/12,1).translate(0,(i+.5)/20,0),c]),.4);chain.frustumCulled=false;scene.add(chain)
 const up=new V(0,1,0),A=new V(),D=new V(),pull=(x,y,z)=>{A.set(x,y,z);D.subVectors(hook,A);const l=D.length();chain.position.copy(A);chain.quaternion.setFromUnitVectors(up,D.divideScalar(l));chain.scale.set(1,l,1)}
 pull(hook.x,hook.y-h.rope+1,hook.z)
 ;(scene.userData.roamers??={}).wrecker=group=>{
   const o=new T.Group(),skin=new T.Mesh(new T.SphereGeometry(BALL,36,26),mat(0xffffff,{roughness:.35,map:paint(1024,512,(c,w,h)=>{
     c.fillStyle='#c94f30';c.fillRect(0,0,w,h);c.fillStyle='#f3e2bd';c.fillRect(0,h*.34,w,h*.32);c.fillStyle='#2f5f9c';c.fillRect(0,h*.33,w,10);c.fillRect(0,h*.65,w,10)
     for(let k=0;k<6;k++){c.fillStyle=k%2?'#e6a52a':'#2f5f9c';c.beginPath();for(let i=0;i<10;i++){const r=i%2?26:62,a=i*PI/5-PI/2;c.lineTo((k+.5)*w/6+r*cos(a),h/2+r*sin(a))}c.closePath();c.fill()}})}))
   skin.castShadow=true;skin.position.y=BALL;o.add(skin,whole([[pin(.6,.5,0,BALL*2,0,.42,20),GOLD],[new T.TorusGeometry(.34,.11,8,18).translate(0,BALL*2+.5,0),DARK]],.35));group.add(o)
   return Object.assign(o,{go(t){skin.rotation.y=.5*sin(t*.7);pull(o.position.x,o.position.y+BALL*2+.6,o.position.z)}})
 }
 // ---- A digger on the inside of the bend, loading loose bricks
 {
   const v=beside(708,-(beside(708).p.left+13)),root=new T.Group();root.position.set(v.x,max(0,layout.land(v.x,v.z)),v.z);root.rotation.y=5.5;root.scale.setScalar(1.1);scene.add(root);claim(v.x,v.z,9);shade(v.x,v.z,16,16)
   const base=[[block(3.2,.9,3,0,1.1,0,.2),DARK]];for(const s of [-1,1]){base.push([block(1.1,1.6,5.4,s*1.9,.85,0,.55),DARK]);for(let i=-2;i<=2;i++)base.push([pin(.5,.16,0,0,0,.5,16).rotateZ(PI/2).translate(s*2.5,.85,i*1.02),GOLD])}
   root.add(whole(base,.5))
   const cab=new T.Group();cab.position.y=1.75;root.add(cab)
   cab.add(whole([[pin(1.2,.4,0,0,0,1.2,24),DARK],[block(4,1.5,4.4,0,.95,.6,.3),YELLOW],[block(3.6,1.3,1.3,0,1.2,2.6,.35),RED],[block(1.9,2.4,2.3,-.95,2.8,-.2,.2),YELLOW],[block(1.5,1.3,.1,-.95,3.1,-1.36,.04),'#cfe6ee'],[block(.1,1.3,1.6,-1.92,3.1,-.2,.04),'#cfe6ee'],[block(2.2,.3,2.6,-.95,4.1,-.2,.12),RED],[pin(.2,1.4,1.2,2.3,1.6),DARK]]))
   const boom=new T.Group(),stick=new T.Group(),scoop=new T.Group();boom.position.set(.95,1.4,-1.4);cab.add(boom);stick.position.set(0,0,-5);boom.add(stick);scoop.position.set(0,0,-3.4);stick.add(scoop)
   const joint=()=>[pin(.42,1,0,0,0,.42,18).rotateZ(PI/2),DARK]
   boom.add(whole([[block(.7,.9,5.2,0,0,-2.5,.2),YELLOW],[pin(.16,3,0,0,0).rotateX(PI/2).translate(0,.72,-2.3),GOLD],joint()]));stick.add(whole([[block(.6,.7,3.6,0,0,-1.7,.18),YELLOW],joint()]))
   scoop.add(whole([[block(2,.22,1.5,0,-.75,-.35,.08),RED],[block(2,1.5,.22,0,-.05,.3,.08),RED],...[-1,1].map(s=>[block(.2,1.3,1.3,s*.92,-.2,-.35,.08),RED]),...[-.6,0,.6].map(x=>[block(.24,.2,.5,x,-.75,-1.2,.05),CREAM]),joint()]))
   const load=whole(brick(2,1,0,0,0,BLUE,1,.7));load.position.set(0,-.1,-.35);scoop.add(load)
   const heap=[];for(const [x,z,a,c,y] of [[-1.6,0,.3,RED,0],[.4,.6,1.2,GREEN,0],[1.9,-.5,.6,YELLOW,0],[.2,-1.4,2.1,BLUE,0],[-.4,-.2,.8,YELLOW,1.05],[1.1,-.2,1.9,RED,1.05]])heap.push(...brick(2,3,0,.5,0,c,1,.75).map(([g,c])=>[g.rotateY(a).translate(x,y,z),c]))
   const pile=whole(heap);pile.position.set(6.4,0,-3.6);const tray=whole([[block(4.6,.4,3.6,0,.5,0,.1),DARK],...[-1,1].flatMap(s=>[[block(4.6,1.6,.3,0,1.2,s*1.7,.1),GREEN],[block(.3,1.6,3.6,s*2.2,1.2,0,.1),GREEN]]),...brick(2,3,-.8,1.4,0,RED,1,.75),...brick(2,2,1,1.4,.3,YELLOW,1,.75)]);tray.position.set(-6,0,-4);root.add(pile,tray)
   const ease=x=>{x=max(0,Math.min(1,x));return x*x*(3-2*x)}
   moving.push((t,dt,px,pz)=>{
     if(px!==undefined&&hypot(px-v.x,pz-v.z)>110)return
     // Down into the heap, up, round to the tray, tip, and back.
     const c=t%9,dig=ease(c/1.5)-ease((c-2.2)/1.1)+ease((c-4.9)/.8)*.55-ease((c-6.6)/.8)*.55,turn=ease((c-3)/1.7)-ease((c-7.1)/1.8),full=c>1.8&&c<5.8
     cab.rotation.y=-1.05+2.05*turn;boom.rotation.x=.62-.34*dig;stick.rotation.x=-1.35-.25*dig;scoop.rotation.x=(full?.75:.15)+.5*sin(PI*Math.min(1,max(0,(c-1.2)/1.2)))-1.1*(ease((c-5.4)/.5)-ease((c-6.5)/.6));load.visible=full
   })
 }
}

// ---- The bedtime mobile: a moon that glows, sheep, clouds and stars, over the bend on the bed ---------
export function bedtime({kit,scene,moving,honey}){
 const {mat}=kit,X=60,Z=-85,Y=28.5,CEILING=78,mobile=new T.Group(),cord=mat(0xe8dcc0,{roughness:.9}),bits=[];mobile.position.set(X,Y,Z);scene.add(mobile)
 const line=(x,z,from,l)=>{const q=new T.Mesh(new T.CylinderGeometry(.07,.07,l,5).translate(0,-l/2,0),cord);q.position.set(x,from,z);mobile.add(q)}
 line(0,0,CEILING-Y,CEILING-Y+3)
 for(let i=0;i<3;i++){const q=new T.Mesh(new T.CylinderGeometry(.24,.24,36,10).rotateZ(PI/2).rotateY(i*PI/3),honey);q.castShadow=true;mobile.add(q);for(const s of [-1,1]){const k=new T.Mesh(new T.SphereGeometry(.5,14,10).translate(s*18*cos(i*PI/3),0,-s*18*sin(i*PI/3)),honey);mobile.add(k)}}
 // A crescent moon with a sleepy face.
 const crescent=new T.Shape();crescent.absarc(0,0,4.6,.75,2*PI-.75,false);crescent.absarc(2.35,0,3.3,-1.25,1.25,true)
 const moon=new T.Group();moon.position.y=-7.6;mobile.add(moon)
 const gold=mat(0xffd070,{emissive:0xffa838,emissiveIntensity:.75,roughness:.5}),ink=mat(0x6a4420,{roughness:.6});const disc=new T.Mesh(new T.ExtrudeGeometry(crescent,{depth:.9,bevelEnabled:true,bevelSize:.3,bevelThickness:.35,bevelSegments:4,curveSegments:36}).translate(0,0,-.45),gold);disc.castShadow=true;moon.add(disc)
 for(const s of [-1,1]){moon.add(new T.Mesh(new T.TorusGeometry(.55,.12,6,14,PI).rotateZ(PI).translate(-2.6,.9,s*.86),ink),new T.Mesh(new T.TorusGeometry(.5,.11,6,14,PI*.7).rotateZ(PI*1.15).translate(-2.1,-1.5,s*.86),ink))}
 const puff=(list,color)=>list.map(([x,y,z,r])=>[new T.SphereGeometry(r,18,14).translate(x,y,z),color])
 const sheep=()=>whole([...puff([[0,0,0,1.5],[-1.1,.25,0,1.15],[1.1,.2,0,1.15],[-.5,.9,.5,1],[.5,.9,-.5,1],[.2,.2,1,1],[-.2,.2,-1,1]],'#f6ecd8'),[new T.SphereGeometry(.85,18,14).scale(1.15,.95,.85).translate(2.4,.55,0),'#5a4658'],...puff([[2,1.35,0,.55]],'#f6ecd8'),...[-1,1].flatMap(s=>[[new T.SphereGeometry(.4,12,10).scale(.7,.5,1.4).translate(2.1,.8,s*.95),'#5a4658'],[new T.SphereGeometry(.13,10,8).translate(3.05,.8,s*.42),'#fff4dc'],[pin(.22,1.2,-.8,-1.6,s*.6),'#5a4658'],[pin(.22,1.2,.9,-1.6,s*.6),'#5a4658']])],.9)
 const cloud=()=>whole(puff([[0,0,0,1.7],[-1.8,-.35,.1,1.25],[1.8,-.3,-.1,1.35],[-.8,.8,0,1.2],[.9,.75,0,1.25],[-3,-.7,0,.75],[3.1,-.7,0,.8]],'#dfe9f4'),.95)
 const star=()=>{const s=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.95:2,a=i*PI/5+PI/2;s[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}const q=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.45,bevelEnabled:true,bevelSize:.2,bevelThickness:.2,bevelSegments:3}).translate(0,0,-.22),gold);q.castShadow=true;return q}
 for(let i=0;i<6;i++){
   const a=i*PI/3,l=[8,5.5,9,6,8.5,5][i],q=[sheep,star,cloud][i%3](),r=[1.6,2,1.8][i%3]
   q.position.set(17.4*cos(a),-l-r,-17.4*sin(a));q.rotation.y=a+PI/2;mobile.add(q);line(17.4*cos(a),-17.4*sin(a),0,l);bits.push(q)
   if(i%2){const m=star();m.scale.setScalar(.6);m.position.set(9*cos(a),-6.4,-9*sin(a));mobile.add(m);line(9*cos(a),-9*sin(a),0,5.3);bits.push(m)}
 }
 moving.push(t=>{mobile.rotation.y=-t*.13;moon.rotation.y=.35*sin(t*.4)+t*.13+.6;bits.forEach((q,i)=>{q.rotation.z=.09*sin(t*1.1+i*1.7)})})
}
