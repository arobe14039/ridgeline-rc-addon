// The mole and the tire swing of Backyard Supercross. Each has go(), like the
// things in itemmodels.js: where they are follows from the time alone. Every
// surface carries its own colors, so that each of them is one or two things to draw.
import * as T from 'three'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {texture} from './vehicle.js'
const {PI,sin,cos,min,max,abs,hypot,atan2,exp,sqrt}=Math,V=T.Vector3
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const once=make=>{let made;return ()=>made??=make()}
// A picture that repeats.
const tiled=make=>once(()=>{const t=make();t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t})
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,t)=>a+(b-a)*t
const C=c=>new T.Color(c)
// Soft lumps, without seams round a ring.
const lump=(x,y,z)=>.5*sin(x*2.1+1.3*sin(z*1.7))*cos(z*2.3+y)+.3*sin(x*4.7+z*3.1+y*2)+.2*sin(z*7.9-x*5.3)

// Many shapes, each in a color (or color by place), as one. `at` is the place in
// the picture that plain parts take their white from.
function tinted(parts,at=[.02,.02]){
 const c=new T.Color(),v=new V()
 return mergeGeometries(parts.map(([shape,color,keep])=>{
   const g=shape.index?shape.toNonIndexed():shape,P=g.attributes.position,n=P.count,rgb=new Float32Array(n*3),plain=typeof color==='function'?null:c.set(color).clone()
   for(let i=0;i<n;i++){(plain??color(v.fromBufferAttribute(P,i),c)).toArray(rgb,i*3)}
   g.setAttribute('color',new T.BufferAttribute(rgb,3))
   if(!keep){const uv=new Float32Array(n*2);for(let i=0;i<n;i++)uv.set(at,i*2);g.setAttribute('uv',new T.BufferAttribute(uv,2))}
   for(const name of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(name))g.deleteAttribute(name)
   return g
 }))
}
// A surface through rings of points, closed all the way round. `turn` makes one ring's points.
function skin(rings){
 const n=rings[0].length,pos=[],uv=[],index=[]
 rings.forEach((r,j)=>{for(let i=0;i<=n;i++){pos.push(...r[i%n]);uv.push(i/n,j/(rings.length-1))}})
 for(let j=0;j+1<rings.length;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;index.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 // The seam gets one normal.
 const N=g.attributes.normal;for(let j=0;j<rings.length;j++){const a=j*(n+1),b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
 return g
}
// Rounds off the start or the end of a limb.
const round=(t,at=.18)=>sqrt(max(0,1-(1-clamp(t/at))**2))
// A tube along points, whose thickness changes: `r(t)`.
function limb(points,r,rows=16,sides=14,flat=1){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p))),frames=path.computeFrenetFrames(rows,false),rings=[]
 for(let j=0;j<=rows;j++){const t=j/rows,p=path.getPointAt(t),N=frames.normals[j],B=frames.binormals[j],k=max(.001,r(t));rings.push(Array.from({length:sides},(_,i)=>{const a=-i/sides*2*PI;return [p.x+(N.x*cos(a)+B.x*sin(a)*flat)*k,p.y+(N.y*cos(a)+B.y*sin(a)*flat)*k,p.z+(N.z*cos(a)+B.z*sin(a)*flat)*k]}))}
 return skin(rings)
}
const solid=(parent,g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o}

// ---- The mole --------------------------------------------------------------------------
// The hill: a ring of soil thrown up round a hole, crumbs running out over the ground.
const RIM=.82
const hillHeight=(r,a)=>{
 const out=(r-RIM)/(1.95-RIM),rough=lump(cos(a)*r*1.7,0,sin(a)*r*1.7)
 if(r<RIM)return mix(-.5,.5,ease((r-.42)/(RIM-.42)))+.05*rough
 return .54*(1-clamp(out))**1.35-.1*ease(out*1.2)+.11*rough*(1-clamp(out)**2)
}
const crumbs=tiled(()=>texture(256,256,(c,w,h)=>{
 const rand=seeded(51);c.fillStyle='#e4dcd4';c.fillRect(0,0,w,h)
 for(let i=0;i<520;i++){
   const x=rand()*w,y=rand()*h,r=2+rand()**2*8,a=rand()*3
   for(const X of [x-w,x,x+w])for(const Y of [y-h,y,y+h]){if(X<-20||Y<-20||X>w+20||Y>h+20)continue;for(const [o,k,f] of [[r*.4,1.1,'#5a463a70'],[0,1,i%3?'#cfc2b6':'#fff4e6'],[-r*.25,.5,'#ffffff40']]){c.fillStyle=f;c.beginPath();c.ellipse(X+o,Y+o,r*k,r*.75*k,a,0,7);c.fill()}}
 }
 c.fillStyle='#fff';c.fillRect(0,h-16,16,16)
}))
const hillShape=once(()=>{
 const rand=seeded(29),K=60,rings=[],dark=C(0x33211a),mid=C(0x563a27),light=C(0x7c573b)
 for(const r of [1.95,1.8,1.62,1.44,1.28,1.14,1.02,.92,.82,.74,.66,.56,.4,.01])rings.push(Array.from({length:K},(_,i)=>{const a=i/K*2*PI,w=r*(1+.055*sin(a*3+1)+.035*sin(a*7));return [cos(a)*w,hillHeight(r,a),sin(a)*w]}))
 const soil=(p,c)=>{const l=lump(p.x*2.6,p.y,p.z*2.6),r=hypot(p.x,p.z);return c.copy(mid).lerp(l>0?light:dark,clamp(abs(l)*1.1)).lerp(dark,r<RIM?ease((RIM-r)*3.2)*.9:0)}
 const ground=skin(rings),flat=ground.attributes,parts=[[ground,soil,true]]
 for(let i=0;i<flat.uv.count;i++)flat.uv.setXY(i,.5+flat.position.getX(i)*.42,.5+flat.position.getZ(i)*.42)
 // Clods: broken lumps, large ones on the slope and crumbs further out.
 for(let i=0;i<70;i++){
   const big=i<15,a=i*2.4+rand()*.6,r=big?1+rand()*.62:1.25+rand()*.95,s=big?.09+rand()*.1:.03+rand()*.05,g=new T.IcosahedronGeometry(s,big?2:1),P=g.attributes.position,k=rand()*9
   for(let j=0;j<P.count;j++){const x=P.getX(j),y=P.getY(j),z=P.getZ(j),f=1+.34*sin(x/s*2.3+k)*cos(z/s*2.1+k*2)+.14*sin(y/s*4+k);P.setXYZ(j,x*f,y*f*.85,z*f)}
   // Its faces share their corners, so it is a crumbly lump and not a cut stone.
   const N=g.attributes.normal,v=new V();for(let j=0;j<P.count;j++){v.fromBufferAttribute(P,j).normalize();N.setXYZ(j,v.x,v.y,v.z)}
   g.rotateY(rand()*7).translate(cos(a)*r,max(-.02,hillHeight(min(r,1.95),a))+s*.3,sin(a)*r)
   const tone=C(0).copy([mid,light,dark][i%3]).lerp(mid,.35);parts.push([g,tone.getHex()])
 }
 return tinted(parts)
})
// Short velvet: strokes that all lie one way. The corner stays white for plain parts.
const velvet=tiled(()=>texture(256,256,(c,w,h)=>{
 const rand=seeded(7);c.fillStyle='#e9e6ec';c.fillRect(0,0,w,h)
 for(let i=0;i<1500;i++){const x=rand()*w,y=rand()*h,l=10+rand()*18;c.strokeStyle=i%2?'rgba(255,255,255,.3)':'rgba(120,112,132,.2)';c.lineWidth=1.4+rand()*2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+rand()*5-2.5,y+l/2,x+rand()*6-3,y+l);c.stroke()}
 c.fillStyle='#fff';c.fillRect(0,h-16,16,16)
}))
const FUR=0x4d475a,PALE=0x776d80,SKIN=0xe79a90,DEEP=0xc06d68,CLAW=0xf4e2cc
// A hand like a spade: a broad palm and five thick claws, laid over the rim.
function hand(s){
 const parts=[],move=g=>g.rotateY(-s*.45).rotateX(-.12).translate(s*.87,.63,-.52)
 const palm=new T.SphereGeometry(1,28,18).scale(.34,.13,.33),P=palm.attributes.position
 for(let i=0;i<P.count;i++){const z=P.getZ(i);P.setX(i,P.getX(i)*(1-.22*z/.33))}
 palm.computeVertexNormals();parts.push([move(palm),SKIN])
 for(let i=0;i<5;i++){
   const u=(i-2)/2,a=u*.62,x=u*.3,z=-.2-.09*(1-u*u),lx=sin(a),lz=-cos(a)
   parts.push([move(limb([[x*.7,.01,z+.12],[x+lx*.08,.05,z+lz*.08],[x+lx*.18,.02,z+lz*.18]],t=>.088*(1-.18*t)*round(1-t,.3),12,12)),SKIN])
   parts.push([move(limb([[x+lx*.13,.035,z+lz*.13],[x+lx*.26,.03,z+lz*.26],[x+lx*.4,-.05,z+lz*.4]],t=>(.062*(1-t**1.7)+.009)*round(t,.14)*round(1-t,.05),18,12,.78)),CLAW])
 }
 return parts
}
const bodyShape=once(()=>{
 // A barrel of a chest with sloping shoulders; a mole has next to no neck.
 const rings=[],N=40
 for(let j=0;j<=22;j++){
   const t=j/22,y=mix(-1.1,1.5,t),r=.66+.07*sin(t*PI)-.36*ease((t-.62)/.42)
   rings.push(Array.from({length:N},(_,i)=>{const a=i/N*2*PI,front=max(0,-sin(a));return [cos(a)*r*1.04,y,sin(a)*r*(.94+.08*front*sin(t*PI))-.06*ease((t-.5)*2)]}))
 }
 const g=skin(rings),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.08+uv.getX(i)*3,.08+uv.getY(i)*2)
 const fur=C(FUR),pale=C(PALE),parts=[[g,(p,c)=>c.copy(fur).lerp(pale,.85*ease((-p.z-.3)*2.4)*(1-ease((abs(p.x)-.22)*3.4)))
   .multiplyScalar(mix(.62,1,ease((p.y+.1)*1.3))),true]]
 for(const s of [-1,1]){
   // Short arms, sleeves of fur down to the wrist.
   const arm=limb([[s*.42,1.02,-.05],[s*.74,.9,-.2],[s*.86,.72,-.4]],t=>(.25-.06*t)*round(1-t,.16),18,18),U=arm.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,.1+U.getX(i),.1+U.getY(i)*.6)
   parts.push([arm,FUR,true],[limb([[s*.8,.79,-.31],[s*.86,.7,-.42],[s*.87,.66,-.48]],t=>.15+.02*sin(t*PI),5,14),DEEP],...hand(s))
 }
 return tinted(parts,[.02,.02])
})
// The head around its own middle, looking along -z.
const headShape=once(()=>{
 const rings=[],N=36,M=30,line=t=>[.03+.1*t*t+.02*sin(t*5),mix(.5,-1.12,t)]
 // From the back of the skull to the tip of the snout.
 const thick=t=>t<.45?.5*sqrt(max(0,1-((.42-t)/.42)**2))*(1-.06*ease(t*2)):mix(.485,.1,ease((t-.4)/.5))
 for(let j=0;j<=M;j++){const t=j/M,[y,z]=line(t),r=max(.004,thick(t));rings.push(Array.from({length:N},(_,i)=>{const a=i/N*2*PI;return [cos(a)*r*1.06,y+sin(a)*r*(sin(a)<0?.88:.98),z]}))}
 const g=skin(rings.map(r=>r)),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.1+uv.getX(i)*2,.1+uv.getY(i)*1.6)
 // Skin starts where the fur thins out, half way along the snout.
 const fur=C(FUR),pale=C(PALE),pink=C(SKIN)
 const parts=[[g,(p,c)=>c.copy(fur).lerp(pale,.8*ease((-p.y-.02)*4)*ease((.15-p.z)*2.2)).lerp(pink,ease((-p.z-.7+.03*sin(p.x*60))*9)),true]]
 // The tip: a soft pad with two nostrils and a fold behind it.
 const [ty,tz]=line(1)
 parts.push([new T.SphereGeometry(1,22,16).scale(.17,.135,.11).translate(0,ty,tz-.01),SKIN])
 for(const s of [-1,1])parts.push([new T.SphereGeometry(1,12,8).scale(.034,.042,.03).rotateY(-s*.35).translate(s*.066,ty+.012,tz-.098),0x7d3f40])
 for(const z of [-.84,-.95]){const [y]=line((.5-z)/1.62);parts.push([new T.TorusGeometry(.135-.02*(-z-.84)*9,.02,8,26).scale(1.05,.95,1).translate(0,y,z),DEEP])}
 for(const s of [-1,1])parts.push([new T.SphereGeometry(.082,16,12).translate(s*.222,.18,-.575),PALE])
 // A small mouth under the snout with two front teeth.
 parts.push([limb([[-.16,-.2,-.5],[-.07,-.215,-.63],[0,-.2,-.68],[.07,-.215,-.63],[.16,-.2,-.5]],()=>.02,14,8),0x35222b])
 for(const s of [-1,1])parts.push([new T.CapsuleGeometry(.032,.04,4,8).scale(1,1,.6).translate(s*.036,-.235,-.685),0xf6ecd8])
 // Whiskers, bent by their own weight.
 for(const s of [-1,1])for(let i=0;i<4;i++){const y=.03-i*.05,z=-.6-.05*(i%2);parts.push([limb([[s*.16,y,z],[s*.42,y+.09-.05*i,z-.06],[s*.68,y+.05-.11*i,z+.02]],t=>.009*(1-.7*t),14,6),0xd9cfd2])}
 return tinted(parts,[.02,.02])
})
// Helmet and lamp share a material; what glows takes its light from the right half of a small picture.
const glow=once(()=>texture(8,4,c=>{c.fillStyle='#000';c.fillRect(0,0,4,4);c.fillStyle='#fff';c.fillRect(4,0,4,4)}))
const helmetShape=once(()=>{
 const yellow=C(0xf0b12a),worn=C(0xb98533),pale=C(0xf8cf6a),off=[.2,.5],lit=[.8,.5]
 // Shell, brim and a rolled edge in one outline.
 const line=[[0,.37],[.12,.365],[.24,.335],[.35,.27],[.42,.18],[.45,.07],[.455,.02],[.5,.005],[.6,-.02],[.625,-.035],[.62,-.06],[.59,-.065],[.44,-.045],[.41,0]].reverse().map(p=>new T.Vector2(...p))
 const shell=new T.LatheGeometry(new T.SplineCurve(line).getPoints(44),52),P=shell.attributes.position
 for(let i=0;i<P.count;i++){const y=P.getY(i),x=P.getX(i),z=P.getZ(i),r=hypot(x,z);P.setXYZ(i,x*.98,y-(r>.45?.05*(z/r)**2*0:0)+(r>.46?-.07*max(0,-z/r)*(r-.46)/.16:0),z*1.1)}
 shell.computeVertexNormals()
 const parts=[[shell,(p,c)=>c.copy(yellow).lerp(pale,.4*ease(p.y*3-.2)).lerp(worn,clamp((lump(p.x*5,p.y*4,p.z*5)-.42)*6)*.7+.55*ease((hypot(p.x,p.z/1.1)-.565)*30))]]
 // Three ribs over the top.
 for(const x of [-.17,0,.17])parts.push([limb([[x*1.25,.12,.46],[x*1.1,.3,.26],[x,.385-abs(x)*.22,0],[x*1.1,.3,-.26],[x*1.25,.14,-.44]],t=>.036*(1-.5*(2*t-1)**6),18,8),0xf6c040])
 // A leather band, the lamp's bracket and its housing.
 parts.push([new T.TorusGeometry(.452,.03,8,48).rotateX(PI/2).scale(.98,1.3,1.1).translate(0,.075,0),0x6a3e26])
 const lamp=g=>g.rotateX(-PI/2-.06).translate(0,.17,-.5)
 parts.push([lamp(new T.LatheGeometry([[0,-.03],[.12,-.02],[.15,.03],[.185,.12],[.2,.14],[.2,.17],[.165,.17],[.15,.13]].map(p=>new T.Vector2(...p)),30)),0x9aa0a4])
 parts.push([new T.CylinderGeometry(.03,.03,.12,8).translate(0,.37,-.5),0x4a4d52])
 const bright=[[lamp(new T.SphereGeometry(.158,24,10,0,2*PI,0,PI*.42).scale(1,.4,1).translate(0,.09,0)),0xffe0a0]]
 const wear=g=>g.scale(1.13,1.1,1.1).rotateX(.3).translate(0,.23,-.07)
 for(const p of [...parts,...bright])p[0]=wear(p[0])
 // The eyes: beads under the brim.
 for(const s of [-1,1])parts.push([new T.SphereGeometry(.062,20,14).translate(s*.25,.19,-.6),0x120e14],[new T.SphereGeometry(.016,8,6).translate(s*.262,.222,-.65),0xffffff])
 return mergeGeometries([tinted(parts,off),tinted(bright,lit)])
})
const stuff=once(()=>({
 soil:new T.MeshStandardMaterial({vertexColors:true,map:crumbs(),roughness:.97,envMapIntensity:.6}),
 fur:new T.MeshStandardMaterial({vertexColors:true,map:velvet(),roughness:.86,envMapIntensity:.9,emissive:0x4a3f58,emissiveIntensity:.1}),
 shell:new T.MeshStandardMaterial({vertexColors:true,roughness:.34,envMapIntensity:.9,emissive:0xffc45a,emissiveMap:glow(),emissiveIntensity:1.5}),
 rubber:new T.MeshStandardMaterial({vertexColors:true,roughness:.84,envMapIntensity:.8})
}))
// go(time, up, speed): up is 0 when it is hidden and 1 when it stands in the hole to its
// waist. Below LISTEN only the soil trembles. The hill stays, and is o.hill.
const LISTEN=.12
export function mole(parent){
 const o=new T.Group(),m=stuff(),all=new T.Group(),hill=new T.Group(),body=new T.Group(),head=new T.Group()
 parent.add(o);o.add(all);all.add(hill,body);all.scale.setScalar(1.25);solid(hill,hillShape(),m.soil).castShadow=false
 solid(body,bodyShape(),m.fur);solid(head,headShape(),m.fur);solid(head,helmetShape(),m.shell)
 head.position.set(0,1.42,-.2);body.add(head)
 let was=0
 return Object.assign(o,{hill,go(time,up,speed=0){
   const rise=clamp((up-LISTEN)/(1-LISTEN)),stir=up>.004&&up<.4?(up<LISTEN?up/LISTEN:1-(up-LISTEN)/(.4-LISTEN)):0,going=up-was;was=up
   hill.position.set(.035*stir*sin(time*47),.02*stir*abs(sin(time*39)),.035*stir*cos(time*53));hill.scale.y=1+.1*stir*sin(time*31)
   body.visible=rise>0
   if(!body.visible)return
   // Longer while it shoots up, broader while it drops back.
   const pull=sin(rise*PI)*(going<0?-.13:.16),idle=.012*sin(time*5.2)*rise
   body.position.y=-2.3*(1-rise);body.scale.set(1-pull*.5,1+pull+idle,1-pull*.5)
   // Left, right, and a sniff in between.
   const look=sin(time*1.9)+.35*sin(time*3.8+.6)
   head.rotation.set(.05+.07*sin(time*11)*(.5+.5*sin(time*1.3))-.18*(1-rise),.62*look*rise,.07*look*rise,'YXZ');body.rotation.y=.14*look*rise
 }})
}

// ---- The tire swing ----------------------------------------------------------------------
// From the pivot to the lowest point of the tire. The road is a little below that.
export const SWING={L:24,R:2.5,gap:.4}
const tireShape=once(()=>{
 const {L,R,gap}=SWING,W=.75,Y=-(L-R-gap),N=72,rand=seeded(83)
 // Outline from the bead over the shoulder and round to the other side, and back
 // along the inside: [across, radius]. The axle lies along x, the way the road runs.
 const half=[[.5,1.28],[.62,1.33],[.7,1.46],[.76,1.7],[.77,1.92],[.72,2.12],[.62,2.26],[.45,2.33],[.2,2.36]],curveOf=list=>new T.CatmullRomCurve3(list.map(([x,r])=>new V(x,r,0)))
 const outline=curveOf([...half,...half.slice().reverse().map(([x,r])=>[-x,r]),[-.42,1.36],[-.5,1.7],[-.42,2.02],[0,2.12],[.42,2.02],[.5,1.7],[.42,1.36],[.5,1.28]]).getPoints(92)
 const rubber=C(0x2b2930),dust=C(0x5e5049),cream=C(0xeadfc6),inner=C(0x1b191e)
 const rings=outline.map(p=>Array.from({length:N},(_,i)=>{const a=i/N*2*PI;return [p.x,Y+cos(a)*p.y,sin(a)*p.y]}))
 const g=skin(rings),color=(p,c)=>{
   const y=p.y-Y,r=hypot(y,p.z),a=atan2(p.z,y),l=lump(cos(a)*3+p.x,p.x*2,sin(a)*3)
   c.copy(rubber).lerp(dust,clamp(l*.5+.12))
   if(abs(p.x)<.56&&r<2.2)return c.copy(inner)
   // The painted ring, worn through in places.
   const ring=ease((r-1.6)*18)*(1-ease((r-1.93)*18))*ease((abs(p.x)-.6)*20)
   return c.lerp(cream,ring*(1-.75*clamp((lump(cos(a)*7,0,sin(a)*7)-.34)*5)))
 }
 const parts=[[g,color]]
 // Tread: blocks in two rows down the middle and lugs over both shoulders.
 const block=(w,h,d)=>{const s=new T.Shape(),b=.045;s.moveTo(-w/2+b,-d/2);s.lineTo(w/2-b,-d/2);s.lineTo(w/2,-d/2+b);s.lineTo(w/2,d/2-b);s.lineTo(w/2-b,d/2);s.lineTo(-w/2+b,d/2);s.lineTo(-w/2,d/2-b);s.lineTo(-w/2,-d/2+b);s.closePath();return new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.025,bevelThickness:.03,bevelSegments:1}).rotateX(-PI/2)}
 const K=26,top=C(0x47434b)
 for(let i=0;i<K;i++)for(const s of [-1,1]){
   const turn=(g,a)=>g.rotateX(a).translate(0,Y,0),worn=()=>top.clone().lerp(dust,rand()*.5).getHex()
   parts.push([turn(block(.36,.13,.36).rotateY(s*.3).translate(s*.23,2.31,0),(i+(s>0?.5:0))/K*2*PI),worn()])
   parts.push([turn(block(.3,.15,.34).rotateZ(-s*.55).translate(s*.62,2.2,0),(i+(s>0?0:.5))/K*2*PI),worn()])
 }
 // The rope: three strands laid round one another.
 const tan=C(0xc79a5c),deep=C(0x8a6234),edge=.17,twist=y=>y*3.1
 const rope=(points,rows,start=0)=>{
   const path=new T.CatmullRomCurve3(points.map(p=>new V(...p))),f=path.computeFrenetFrames(rows,false),long=path.getLength(),S=15,rs=[],tones=[]
   for(let j=0;j<=rows;j++){const t=j/rows,p=path.getPointAt(t),A=f.normals[j],B=f.binormals[j];rs.push(Array.from({length:S},(_,i)=>{const a=-i/S*2*PI,k=abs(cos(1.5*a+start+t*long*3.1)),r=edge*(.72+.36*k**.7);return [p.x+(A.x*cos(a)+B.x*sin(a))*r,p.y+(A.y*cos(a)+B.y*sin(a))*r,p.z+(A.z*cos(a)+B.z*sin(a))*r]}))
     for(let i=0;i<=S;i++)tones.push(abs(cos(1.5*(-i/S*2*PI)+start+t*long*3.1))**.7)}
   const g=skin(rs),rgb=new Float32Array(g.attributes.position.count*3),c=new T.Color();tones.forEach((k,i)=>c.copy(deep).lerp(tan,k).toArray(rgb,i*3));g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
 }
 const flat=g=>{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.02,.02);return g.toNonIndexed()}
 const y=Y+R,ropes=[rope([[0,0,0],[0,-6,0],[0,-12,0],[0,y+1.2,0]],210)]
 // Once round the tire through its middle, and a knot of three turns on top.
 const mid=Y+1.83;ropes.push(rope(Array.from({length:17},(_,i)=>{const a=PI/2+i/16*2*PI;return [cos(a)*.98,mid+sin(a)*(sin(a)>0?.86:.8),.05*sin(a*.5)]}),64))
 ropes.push(rope(Array.from({length:29},(_,i)=>{const a=i/28*3.3*2*PI;return [cos(a)*.27,mid+.98+i/28*.86,sin(a)*.27]}),76))
 ropes.push(rope([[.05,mid+1.0,.1],[.32,mid+1.12,.3],[.5,mid+.9,.42],[.56,mid+.4,.46]],14))
 // The end has come undone.
 for(let i=0;i<7;i++){const a=i*.9;parts.push([limb([[.56,mid+.44,.46],[.57+.06*cos(a),mid+.24,.46+.06*sin(a)],[.58+.13*cos(a),mid+.04-.03*(i%3),.46+.13*sin(a)]],t=>.045*(1-.6*t),4,6),i%2?0xc79a5c:0xa87b45])}
 return mergeGeometries([tinted(parts),...ropes.map(flat)])
})
// go(time, angle, speed): the angle in radians, to -z when it is positive. The
// object stands at the pivot, SWING.L above the road.
export function tireswing(parent){
 const o=new T.Group(),hang=new T.Group();parent.add(o);o.add(hang);solid(hang,tireShape(),stuff().rubber)
 return Object.assign(o,{go(time,angle,speed=0){
   hang.rotation.set(angle,.16*sin(time*.83)+.1*sin(time*1.9+1),.012*sin(time*1.3),'XYZ')
 }})
}
// Where the tire is for a given angle: [along -z, height of its lowest point over the road].
export const swingAt=angle=>[sin(angle)*(SWING.L-SWING.R-SWING.gap),SWING.gap+(SWING.L-SWING.R-SWING.gap)*(1-cos(angle))]

// The frame it hangs from: two posts outside the barriers, a beam from one to the
// other, and a board. `high` is the height of the pivot over the middle of the road.
export function swingframe({kit,layout,terrain,distance,high=SWING.L}){
 const {box,rod,add,cylinder,mat,paint,wooden,claim}=kit,{beside,level}=layout,q=beside(distance),p=q.p,top=level(p,0)+high+.75
 const post=wooden(0x8a5f38),beam=wooden(0xa87444),brace=wooden(0x9a6a3c),hemp=mat(0xc79a5c,{roughness:.95}),iron=mat(0x4a4d52,{roughness:.45,metalness:.5}),stone=mat(0x9a948c,{roughness:.95})
 const a=-(p.left+3.2),b=p.right+3.2,at=(side,along=0)=>[q.x-q.dz*side+q.dx*along,q.z+q.dx*side+q.dz*along]
 for(const s of [a,b]){
   const [x,z]=at(s),y=terrain(x,z),inward=s<0?1:-1;claim(x,z,2.6)
   box(post,x,(y-.6+top+1.4)/2,z,1.7,top+2-y,1.7,.16,0,q.turn);box(post,x,top+1.55,z,2.1,.3,2.1,.12,0,q.turn)
   // Its foot stands in a collar of concrete, and struts hold it both ways along the road.
   cylinder(stone,x,y+.1,z,1.9,.9,28,1.7)
   for(const k of [-1,1]){const [u,v]=at(s,k*7);rod(brace,[u,terrain(u,v)-.3,v],[...at(s,k*.7)].toSpliced(1,0,y+(top-y)*.62),.48,.42,14);claim(u,v,1.2)}
   const [i,j]=at(s+inward*5.4),[m,n]=at(s+inward*.6);rod(brace,[m,top-6,n],[i,top-.7,j],.46,.46,14)
   for(const h of [top-6,y+(top-y)*.62])for(const k of [-1,1]){const [X,Z]=at(s,k*.9);add(new T.CylinderGeometry(.2,.2,.14,6).rotateX(PI/2),iron,X,h,Z,0,q.turn)}
 }
 const mid=(a+b)/2,[x,z]=at(mid);box(beam,x,top,z,b-a+3.4,1.6,1.4,.2,0,q.turn)
 // The rope goes round the beam five times.
 for(let i=0;i<6;i++){const g=new T.TorusGeometry(1.02,.17,10,32),P=g.attributes.position
   // Pulled square by the beam's corners.
   for(let k=0;k<P.count;k++){const u=P.getX(k),v=P.getY(k),r=hypot(u,v),c=u/r,s=v/r,f=min(.82/max(.001,abs(c)),.92/max(.001,abs(s)),1.1);P.setXY(k,c*(f+r-1.02),s*(f+r-1.02))}
   g.computeVertexNormals();const [X,Z]=at((i-2.5)*.34);add(g.rotateY(PI/2),hemp,X,top,Z,0,q.turn,0)}
 // A board that somebody painted, for whoever arrives.
 const face=mat(0xffffff,{roughness:.75,map:paint(768,256,(c,w,h)=>{
   c.fillStyle='#1f5f5c';c.fillRect(0,0,w,h);for(let i=1;i<3;i++){c.fillStyle='#0f3a3a80';c.fillRect(0,i*h/3-2,w,4)}
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff3d6';c.font='italic 800 158px B, sans-serif';c.fillText('MIND THE TIRE',w/2,h/2+6,w-110)
   c.strokeStyle='#ffc22e';c.lineWidth=12;c.strokeRect(20,20,w-40,h-40)
 })})
 const [X,Z]=at(a+7.8,-.78);box(brace,X,top,Z,8.6,3.1,.3,.08,0,q.turn);const [U,W]=at(a+7.8,-.95);add(new T.PlaneGeometry(8.2,2.75),face,U,top,W,0,q.turn)
 return {x:q.x,y:level(p,0)+high,z:q.z,turn:q.turn}
}
