// The Playroom's wooden and plastic toys, built from clean shapes: turned wood,
// rounded blocks, pegs and wheels. They replace simplified 3D scans, whose edges
// were lumpy and whose colors ran into each other. One unit is 3.5 cm, every toy
// stands on y = 0 in the middle of its outline and faces +z.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {PI,sin,cos,min,max,hypot}=Math,V=T.Vector3
const beech=0xe0b478,pale=0xf0cf98,dark=0x9a5f33,red=0xd6322a,orange=0xec7a22,yellow=0xf4bd2c,green=0x4fae3c,leafGreen=0x2f8c45
const blue=0x2f74cf,sky=0x3fb2dc,purple=0x8a4fc0,black=0x25272f,grey=0x9aa3ad,white=0xf3ead8,rubber=0x2b2c33

// ---- Shapes --------------------------------------------------------------------------
// Every piece is one shape in one color. `wood`: how strongly its grain shows, along
// its longest side.
function bench(){
 const list=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new V(1,1,1),tone=new T.Color()
 let base=null
 function put(g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,wood=0){
   g=g.index?g.toNonIndexed():g
   g.computeBoundingBox()
   const size=g.boundingBox.getSize(new V()),long=size.x>=size.y&&size.x>=size.z?0:size.y>=size.z?1:2
   const P=g.attributes.position,n=P.count,c=new Float32Array(n*3),grain=new Float32Array(n*4)
   tone.set(color);for(let i=0;i<n;i++){tone.toArray(c,i*3);const p=[P.getX(i),P.getY(i),P.getZ(i)];grain.set([p[(long+1)%3]+.8*sin(x*9+z*7),p[long],p[(long+2)%3],wood],i*4)}
   g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('grain',new T.BufferAttribute(grain,4));g.deleteAttribute('uv')
   m.compose(new V(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),one);if(base)m.premultiply(base)
   list.push(g.applyMatrix4(m));return g
 }
 const box=(color,x,y,z,w,h,d,r=.12,rx=0,ry=0,rz=0,wood=0)=>put(r?new RoundedBoxGeometry(w,h,d,max(w,h,d)<1.2||r<.07?1:2,min(r,w/2.02,h/2.02,d/2.02)):new T.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz,wood)
 // Turned on a lathe: [radius, height] from the bottom up.
 const turned=(color,points,x=0,y=0,z=0,rx=0,ry=0,rz=0,wood=0,k=30)=>put(toCreasedNormals(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),k),.7),color,x,y,z,rx,ry,rz,wood)
 // A round peg or disc with a softened rim, standing on its middle.
 const disc=(color,x,y,z,r,h,rx=0,ry=0,rz=0,wood=0,k=r<.25?14:26)=>{const b=min(.09,h*.3,r*.3);return turned(color,[[0,-h/2],[r-b,-h/2],[r-b*.3,-h/2+b*.3],[r,-h/2+b],[r,h/2-b],[r-b*.3,h/2-b*.3],[r-b,h/2],[0,h/2]],x,y,z,rx,ry,rz,wood,k)}
 const ball=(color,x,y,z,r,sy=1,sz=1,wood=0)=>put(new T.SphereGeometry(r,...r<.2?[12,8]:r<.6?[20,14]:[30,20]).scale(1,sy,sz),color,x,y,z,0,0,0,wood)
 // A side view, [z, y] points, cut `wide` thick and rounded.
 const cut=(color,points,wide,x=0,y=0,z=0,r=.1,wood=0,curve=false)=>{
   const s=new T.Shape(curve?new T.CatmullRomCurve3(points.map(([a,b])=>new V(a,b,0)),true,'centripetal').getPoints(points.length*7).map(p=>new T.Vector2(p.x,p.y)):points.map(p=>new T.Vector2(...p)))
   const g=new T.ExtrudeGeometry(s,{depth:wide-r*2,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:3,curveSegments:10}).translate(0,0,r-wide/2).rotateY(-PI/2)
   return put(toCreasedNormals(g,.6),color,x,y,z,0,0,0,wood)
 }
 const tube=(color,points,r,wood=0,k=10)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),points.length*7,r,k),color,0,0,0,0,0,0,wood)
 // An axle runs along x.
 const wheel=(x,y,z,r,w,tire=rubber,hub=pale,bolt=grey)=>{
   const b=w*.24
   turned(tire,[[r*.55,-w/2],[r-b,-w/2],[r-b*.3,-w/2+b*.3],[r,-w/2+b],[r,w/2-b],[r-b*.3,w/2-b*.3],[r-b,w/2],[r*.55,w/2]],x,y,z,0,0,PI/2)
   disc(hub,x,y,z,r*.6,w*1.02,0,0,PI/2,hub===pale?.6:0);disc(bolt,x,y,z,r*.17,w*1.12,0,0,PI/2,0,16)
 }
 // Pieces inside `make` are moved and turned together.
 const at=(x,y,z,turn,make,k=1)=>{const old=base;base=new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,turn,0)),new V(k,k,k));if(old)base.premultiply(old);make();base=old}
 return {put,box,turned,disc,ball,cut,tube,wheel,at,list}
}

// ---- Toys ----------------------------------------------------------------------------
const toys={
 excavator({box,cut,disc,wheel}){
   box(pale,0,1.02,-.3,1.5,.62,3.1,.16,0,0,0,1)
   for(const z of [.85,-1.45])for(const x of [-.98,.98])wheel(x,.66,z,.66,.46)
   box(sky,0,1.72,-.5,2.3,.78,3.2,.26)
   cut(sky,[[-2,2.0],[-2,3.1],[-1.6,3.62],[-.35,3.62],[.28,2.9],[.36,2.0]],1.86,0,0,0,.22)
   for(const s of [-1,1]){cut(0x24506b,[[-1.55,2.55],[-1.55,3.08],[-1.36,3.3],[-.52,3.3],[-.06,2.75],[-.06,2.55]],.1,s*.92,0,0,.04);for(let i=0;i<4;i++)disc(black,s*1.15,1.74,-1.75+i*.42,.11,.05,0,0,PI/2,0,14);disc(yellow,s*.72,1.72,1.09,.17,.1,PI/2,0,0,0,18)}
   box(sky,.0,2.35,.72,1.0,1.1,.8,.2)
   // Boom, stick and bucket, held by pegs.
   cut(pale,[[.3,2.2],[.82,2.05],[1.0,3.7],[1.5,4.5],[1.3,4.84],[.62,4.4]],.42,0,0,0,.11,1)
   for(const [y,z,r] of [[2.35,.62,.17],[4.55,1.32,.17]])disc(dark,0,y,z,r,.62,0,0,PI/2,0,18)
   cut(beech,[[1.16,4.66],[1.4,4.4],[2.0,3.1],[2.26,3.22],[1.56,4.74]],.3,.36,0,0,.08,1);cut(beech,[[1.16,4.66],[1.4,4.4],[2.0,3.1],[2.26,3.22],[1.56,4.74]],.3,-.36,0,0,.08,1)
   cut(pale,[[1.86,3.42],[1.5,2.9],[1.46,2.34],[1.8,2.02],[2.5,2.1],[2.42,2.4],[2.16,2.62],[2.24,3.4]],1.24,0,0,0,.12,1);disc(dark,0,3.16,2.1,.14,1.4,0,0,PI/2,0,18)
   for(const x of [-.42,0,.42])box(pale,x,2.12,2.5,.22,.16,.34,.05,.2,0,0,1)
 },
 roller({box,cut,disc,wheel}){
   turnedDrum(disc);function turnedDrum(d){d(beech,0,.88,1.12,.88,1.86,0,0,PI/2,1,44);d(dark,0,.88,1.12,.2,2.36,0,0,PI/2,0,18)}
   for(const s of [-1,1])cut(orange,[[-.5,.72],[-.5,1.6],[.2,1.68],[1.55,1.34],[1.7,.86],[1.4,.52],[.4,.5]],.26,s*1.12,0,0,.09)
   box(orange,0,1.42,-.52,1.94,.6,1.1,.16);for(const x of [-.98,.98])wheel(x,.74,-1.28,.74,.5)
   box(pale,0,.92,-1.28,1.42,.5,1.2,.14,0,0,0,1)
   box(orange,0,1.72,-.62,2.4,.5,2.7,.18)
   cut(orange,[[-1.72,1.9],[-1.72,2.62],[-1.44,2.98],[-.3,2.98],[.18,2.5],[.3,1.9]],1.9,0,0,0,.2)
   for(const s of [-1,1]){cut(0x6b3a1c,[[-1.4,2.2],[-1.4,2.56],[-1.24,2.74],[-.42,2.74],[-.08,2.4],[-.08,2.2]],.1,s*.94,0,0,.04);for(let i=0;i<4;i++)disc(black,s*1.2,1.72,-1.6+i*.38,.1,.05,0,0,PI/2,0,14);disc(yellow,s*.78,1.74,.73,.16,.1,PI/2,0,0,0,18)}
 },
 // A road roller, a loader and a digger on tracks.
 roadworks({box,cut,disc,wheel,at,turned}){
   const cab=(z,y)=>{box(yellow,0,y+.36,z,.62,.72,.6,.09);for(const s of [-1,1])box(0x4a5a78,s*.29,y+.44,z,.08,.36,.4,.03);box(0x4a5a78,0,y+.44,z+.28,.42,.36,.08,.03);box(yellow,0,y+.76,z,.74,.1,.72,.04)}
   at(-1.35,0,1.45,-.5,()=>{
     disc(beech,0,.36,.62,.36,.82,0,0,PI/2,1,36);for(const s of [-1,1])box(yellow,s*.46,.4,.36,.1,.16,.78,.04)
     box(yellow,0,.52,-.28,.74,.36,1.0,.09);cab(-.1,.66);for(const x of [-.42,.42])wheel(x,.32,-.52,.32,.2)
   })
   at(-.05,0,-1.42,-.35,()=>{
     box(yellow,0,.56,-.1,.72,.4,1.3,.1);cab(-.25,.72);for(const z of [.32,-.5])for(const x of [-.46,.46])wheel(x,.32,z,.32,.22)
     for(const s of [-1,1])cut(black,[[.1,.62],[.1,.76],[.95,.52],[.95,.38]],.1,s*.36,0,0,.03)
     cut(yellow,[[.86,.12],[.86,.82],[1.0,.84],[1.06,.3],[1.42,.16],[1.42,.1]],1.12,0,0,0,.04)
   })
   at(1.25,0,.62,-.6,()=>{
     for(const s of [-1,1]){cut(rubber,[[-.62,.02],[-.8,.2],[-.62,.42],[.62,.42],[.8,.2],[.62,.02]],.26,s*.36,0,0,.07);for(let i=0;i<4;i++)disc(grey,s*.5,.22,-.48+i*.32,.12,.06,0,0,PI/2,0,18)}
     box(black,0,.5,0,.5,.16,.6,.05);box(yellow,0,.74,-.2,.84,.36,1.16,.1);cab(.02,.86);box(black,0,1.0,-.56,.72,.3,.4,.08)
     cut(yellow,[[.3,.8],[.3,1.02],[.95,1.52],[1.2,1.44],[1.18,1.28],[.95,1.26],[.5,.8]],.2,.28,0,0,.05)
     cut(yellow,[[1.06,1.5],[1.22,1.48],[1.5,.62],[1.36,.58]],.17,.28,0,0,.05);cut(black,[[1.3,.66],[1.56,.68],[1.6,.3],[1.36,.12],[1.14,.24],[1.34,.38]],.42,.28,0,0,.05)
   })
 },
 rings({turned,ball}){
   turned(pale,[[0,0],[1.02,0],[1.1,.06],[1.12,.2],[1.08,.36],[.96,.48],[.6,.52],[0,.52]],0,0,0,0,0,0,1,48)
   ;[purple,sky,blue,green,yellow,red].forEach((c,i)=>{const r=1.12-i*.055,h=.58,y=.5+i*h;turned(c,Array.from({length:17},(_,k)=>{const a=-PI/2+k/16*PI;return [r-.3+.3*cos(a),y+h/2+h/2*sin(a)]}).concat([[0,y+h]]),0,0,0,0,0,0,.35,48)})
   turned(pale,[[.24,3.9],[.24,4.1]],0,0,0,0,0,0,1);ball(red,0,4.62,0,.72)
 },
 // Five monkeys to knock over and a ball.
 bowling({turned,ball,tube,disc,at}){
   ;[[-3.6,-1.4,green],[-2.2,.6,blue],[-.6,-1.9,red],[.4,.9,orange],[2.6,-.6,purple]].forEach(([x,z,c],i)=>at(x,0,z,.3+(i%3-1)*.35,()=>{
     turned(beech,[[0,0],[.62,0],[.74,.08],[.8,.6],[.78,1.3],[.68,2.1],[.52,2.8],[.42,3.15],[.4,3.35],[0,3.4]],0,0,0,0,0,0,1,40)
     for(let k=0;k<3;k++){const y=.95+k*.58,r=[.81,.75,.645][k];turned(c,[[r-.05,y-.17],[r+.02,y-.14],[r+.0,y+.14],[r-.09,y+.17]],0,0,0,0,0,0,0,40)}
     ball(beech,0,3.98,0,.86,.98,.94,1);ball(pale,0,3.78,.42,.5,.74,.9);ball(pale,0,4.16,.34,.56,.55,.98)
     for(const s of [-1,1]){disc(pale,s*.86,4.08,0,.27,.16,PI/2,0,0,0,24);ball(black,s*.21,4.2,.84,.075);ball(dark,s*.07,3.92,.86,.035);tube(beech,[[s*.6,2.65,0],[s*1.02,2.35,.12],[s*1.1,1.85,.24],[s*.78,1.5,.36]],.11,1);ball(pale,s*.76,1.5,.38,.17)}
     tube(dark,[[-.2,3.64,.86],[0,3.57,.9],[.2,3.64,.86]],.03)
   }))
   // Red, with a pale belt between two thin lines.
   at(-3.2,0,2.4,.5,()=>{const belt=(c,a,b,r)=>turned(c,Array.from({length:7},(_,i)=>{const t=a+(b-a)*i/6;return [r*cos(t),r*sin(t)]}),0,.86,0,.5,0,.4,c===pale?1:0,44);belt(red,-PI/2,-.3,.86);belt(pale,-.27,.27,.86);belt(red,.3,PI/2,.86);belt(dark,-.3,.3,.85)})
 },
 xylophone({box,cut,disc,turned,ball}){
   for(const s of [-1,1])cut(pale,[[-3.9,1.1],[-3.9,1.75],[-3.55,1.8],[-2.6,.62],[2.9,.4],[3.5,1.05],[3.9,1.02],[3.9,.55],[3.2,0],[-3.0,0]],.34,s*1.55,0,0,.1,1)
   box(pale,0,.2,0,2.9,.24,6.2,.08,0,0,0,1);for(const [z,y] of [[-3.72,1.42],[3.72,.8]])box(beech,0,y,z,3.3,.5,.3,.12,0,0,0,1)
   ;[purple,blue,sky,green,yellow,orange,red].forEach((c,i)=>{const z=-2.35+i*.79,w=3.5+i*.36,y=1.02-i*.03;box(c,0,y,z,w,.26,.66,.12);for(const s of [-1,1]){disc(white,s*1.55,y+.15,z,.12,.1,0,0,0,0,18)}})
   turned(dark,[[0,0],[.09,.02],[.1,.1],[.07,2.9],[0,2.95]],2.5,.36,1.7,PI/2+.05,.35,0,1,14);ball(red,1.52,.42,-1.1,.36)
 },
 fireengine({box,cut,disc,wheel,turned,at,put}){
   box(beech,0,1.0,0,1.5,.55,3.9,.14,0,0,0,1);for(const z of [1.2,-.42,-1.55])for(const x of [-1.25,1.25])wheel(x,.62,z,.62,.44)
   cut(red,[[.35,1.18],[.35,2.7],[.6,3.02],[1.55,3.02],[1.98,2.4],[2.12,1.95],[2.14,1.18]],2.5,0,0,0,.2);box(red,0,1.55,-1.0,2.5,.75,2.4,.16)
   for(const s of [-1,1]){cut(0x22384a,[[.62,2.1],[.62,2.62],[.76,2.76],[1.42,2.76],[1.76,2.26],[1.78,2.1]],.1,s*1.24,0,0,.04);disc(yellow,s*.86,1.56,2.13,.17,.1,PI/2,0,0,0,18);box(white,s*1.25,1.66,-1.0,.08,.16,2.1,.03);disc(blue,s*.5,3.12,1.05,.2,.24)}
   box(0x22384a,0,2.42,1.82,1.8,.5,.1,.04,-.56);box(white,0,1.28,2.16,2.3,.2,.14,.06)
   disc(grey,0,2.35,-.35,.62,1.7,0,0,PI/2,0,36);for(const s of [-1,1])disc(red,s*.86,2.35,-.35,.74,.14,0,0,PI/2,0,36)
   turned(red,[[0,1.9],[.72,1.9],[.78,2.0],[.7,2.3],[0,2.36]],0,0,-1.45);for(const s of [-1,1])cut(red,[[-1.8,2.2],[-1.72,3.0],[-1.42,3.0],[-1.1,2.2]],.2,s*.46,0,0,.07)
   // The ladder is raised over the back.
   for(const s of [-1,1])box(beech,s*.36,3.68,-1.62,.15,.2,3.6,.06,.62,0,0,1);for(let i=0;i<8;i++){const v=-1.5+i*.42;disc(pale,0,3.68-sin(.62)*v,-1.62+cos(.62)*v,.06,.72,0,0,PI/2,0,12)}
 },
 trainset({box,cut,disc,ball,turned,tube,wheel}){
   box(blue,0,.86,-.55,2.0,.5,4.4,.14);for(const z of [.85,-1.9])for(const s of [-1,1]){turned(red,[[0,-.2],[.62,-.2],[.72,-.12],[.74,0],[.72,.12],[.62,.2],[0,.2]],s*1.2,.74,z,0,0,PI/2,0,40);disc(yellow,s*1.2,.74,z,.2,.46,0,0,PI/2,0,20)}
   box(red,0,1.52,.45,1.9,.78,2.3,.16);box(green,0,1.52,-1.6,1.9,.78,1.6,.16)
   turned(orange,[[0,-1.15],[.62,-1.15],[.72,-1.05],[.72,.9],[.6,1.1],[.3,1.2],[0,1.22]],0,2.32,.42,PI/2,0,0,.3,40);cut(sky,[[-2.35,1.9],[-2.35,2.55],[-2.05,2.9],[-1.15,2.9],[-.85,2.55],[-.85,1.9]],1.8,0,0,0,.14)
   turned(green,[[.24,2.95],[.24,3.2],[.62,3.62],[.68,3.9],[.6,3.9],[.5,3.68],[0,3.5]],0,0,1.0,0,0,0,0,32)
   ball(beech,0,3.22,-1.6,.46,.95,1,1);turned(blue,[[0,3.45],[.5,3.45],[.56,3.5],[.62,3.8],[.52,3.92],[0,3.92]],0,0,-1.6);box(blue,0,3.5,-1.1,.66,.1,.4,.04)
   for(const s of [-1,1])ball(black,s*.16,3.28,-1.17,.05);ball(yellow,0,1.52,1.62,.13)
   tube(white,[[0,.86,1.6],[.1,.4,2.0],[.6,.1,2.4],[.2,.08,3.0],[-.6,.09,2.8],[-.4,.1,2.3],[.3,.13,2.5],[.5,.09,3.1],[.2,.08,3.35]],.07);ball(red,.1,.16,3.3,.17)
 },
 bear({turned,ball,disc,cut,tube}){
   turned(red,[[0,0],[1.18,0],[1.3,.1],[1.3,.4],[1.15,.55],[0,.58]],0,0,-.1,0,0,0,0,44);for(const s of [-1,1]){ball(red,s*.86,.36,.86,.56,.62,1.05);ball(yellow,s*.86,.42,1.16,.33,.62,.9)}
   ;[[purple,1.12,1.3],[blue,1.32,1.4],[green,1.42,1.4],[yellow,1.38,1.2]].forEach(([c,a,b],i)=>{const y=.58+i*.56;turned(c,[[0,y],[a-.12,y],[a-.02,y+.04],[a+.04,y+.13],[(a+b)/2+.07,y+.28],[b+.04,y+.43],[b-.02,y+.52],[b-.12,y+.56],[0,y+.56]],0,0,-.05,0,0,0,.3,40)})
   turned(red,[[0,2.8],[1.0,2.8],[1.12,2.9],[1.02,3.1],[.74,3.26],[0,3.3]],0,0,-.05,0,0,0,0,44)
   ball(red,0,4.08,0,1.06,.92,.96);ball(orange,0,3.86,.74,.54,.76,.72);ball(black,0,4.06,1.1,.14,.8,.7)
   for(const s of [-1,1]){disc(red,s*.78,4.76,-.02,.33,.24,PI/2,0,0,0,28);disc(orange,s*.78,4.76,.11,.2,.06,PI/2,0,0,0,24);ball(black,s*.36,4.34,.9,.09)}
   tube(dark,[[-.2,3.72,1.08],[0,3.64,1.13],[.2,3.72,1.08]],.03)
 },
 mushrooms({turned,ball,disc,tube}){
   turned(leafGreen,[[0,0],[2.2,0],[2.32,.08],[2.3,.4],[2.05,.86],[1.55,1.26],[.9,1.5],[0,1.56]],0,0,-.72,0,0,0,0,56)
   ;[[-.55,-1.1,red,2.62,.72],[.85,-.4,yellow,2.2,.76],[-.95,.45,blue,1.62,.62]].forEach(([x,z,c,y,r])=>{
     turned(beech,[[0,.6],[r*.42,.6],[r*.36,y-.4],[r*.44,y-.1],[0,y-.1]],x,0,z,0,0,0,1,28);turned(c,[[r*.4,y-.2],[r*.96,y-.18],[r,y-.08],[r*.94,y+.14],[r*.7,y+.4],[r*.34,y+.54],[0,y+.58]],x,0,z,0,0,0,0,40)
     for(let i=0;i<5;i++){const a=i*1.257+.3;disc(white,x+cos(a)*r*.62,y+.38,z+sin(a)*r*.62,.11,.1,sin(a)*.75,0,-cos(a)*.75,0,16)}
     disc(white,x,y+.56,z,.13,.08,0,0,0,0,18)
   })
   tube(beech,[[-2.6,.62,2.1],[-1,.66,2.0],[1.1,.7,1.75]],.15,1);ball(pale,1.15,.7,1.72,.7,1,1,1);ball(red,1.15,.7,1.72,.715,.3,1)
 },
 // A robot on the floor among its pieces: a studded pyramid, a cup and a comb.
 robot({box,ball,disc,turned,put,at}){
   at(-.4,0,-.4,.35,()=>{
     box(beech,0,1.35,0,1.6,1.5,1.2,.16,0,0,0,1);ball(red,-.12,1.5,.56,.17);ball(red,.12,1.5,.56,.17);disc(red,0,1.34,.56,.17,.12,PI/2,0,PI/4,0,4)
     disc(grey,0,2.18,0,.2,.2);ball(beech,0,2.86,0,.78,1,1,1);disc(red,0,3.62,0,.34,.36);for(const s of [-1,1]){disc(orange,s*.84,2.86,0,.2,.2,0,0,PI/2);ball(black,s*.27,2.98,.7,.1);ball(s<0?blue:orange,s*1.02,1.86,0,.34);turned(beech,[[0,-.6],[.17,-.6],[.17,.6],[0,.6]],s*1.35,1.3,.25,.5,0,s*.5,1,20);ball(blue,s*1.6,.8,.5,.24)
       turned(beech,[[0,-.75],[.25,-.75],[.25,.75],[0,.75]],s*.46,.42,1.2,PI/2,0,0,1,24);turned(red,[[0,-.22],[.42,-.22],[.5,-.12],[.5,.12],[.42,.22],[0,.22]],s*.46,.5,2.05,PI/2,0,0,0,32)}
     disc(red,0,2.74,.77,.09,.14,PI/2,0,0,0,16)
   })
   put(toCreasedNormals(new T.CylinderGeometry(.06,.86,1.4,4),.3),beech,-3.2,.7,.2,0,.5,0,1);for(let i=0;i<5;i++)ball([red,blue,yellow][i%3],-3.2+.52*cos(i*1.6),.35+.22*(i%3),.2+.52*sin(i*1.6),.12)
   turned(beech,[[0,0],[.66,0],[.72,.06],[.72,1.5],[.64,1.52],[.6,1.4],[.6,.6],[0,.6]],1.9,0,.9,0,0,0,1);disc(blue,1.9,1.2,.9,.58,.1);ball(blue,1.95,.8,1.66,.15)
   at(3.3,0,-.6,.4,()=>{box(beech,0,.5,0,1.3,1.0,1.1,.1,0,0,0,1);for(let i=0;i<5;i++)box(beech,-.5+i*.25,1.15,0,.12,.5,1.0,.04,0,0,0,1);ball(orange,.0,.55,.58,.15)})
 },
 hammerbox({box,turned,ball,disc,put}){
   const wall=(w,h,holes,x,z,turn)=>{const s=new T.Shape([[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]].map(p=>new T.Vector2(...p)));for(const f of holes){const p=new T.Path();f(p);s.holes.push(p)};put(toCreasedNormals(new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelOffset:-.05,bevelSegments:2,curveSegments:20}).translate(0,0,-.08),.6),beech,x,0,z,0,turn,0,1)}
   const round=(x,y,r)=>p=>p.absarc(x,y,r,0,PI*2,true),slot=(x,y,w,h)=>p=>{p.moveTo(x-w/2,y-h/2);p.lineTo(x-w/2,y+h/2);p.lineTo(x+w/2,y+h/2);p.lineTo(x+w/2,y-h/2);p.closePath()}
   wall(5,2.7,[slot(0,1.35,2.2,1)],0,1.65,0);wall(5,2.7,[slot(0,1.35,2.2,1)],0,-3.1,0);for(const s of [-1,1])wall(4.7,2.7,[round(0,1.35,.8)],s*2.42,-.72,PI/2)
   box(0x5b3620,0,1.2,-.72,4.5,2.2,4.3,.1);const top=new T.Shape([[-2.4,-2.3],[2.4,-2.3],[2.4,2.3],[-2.4,2.3]].map(p=>new T.Vector2(...p)));[[-1.1,-.95],[1.1,-.95],[0,1]].forEach(([x,z],i)=>{const p=new T.Path();p.absarc(x,z,.84,0,PI*2,true);top.holes.push(p);ball([red,blue,green][i],x,2.52,-.72-z,.78)})
   put(toCreasedNormals(new T.ExtrudeGeometry(top,{depth:.12,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelOffset:-.04,bevelSegments:2,curveSegments:24}),.6),orange,0,2.42,-.72,-PI/2,0,0,.7)
   turned(beech,[[0,-2.2],[.2,-2.18],[.24,-2],[.18,1.9],[0,1.95]],-.6,.56,2.75,PI/2,PI/2,0,1,20);turned(pale,[[0,-.72],[.48,-.72],[.56,-.6],[.56,.6],[.48,.72],[0,.72]],1.7,.56,2.75,PI/2,0,0,1,32)
 },
 sticks({turned,disc,put}){
   const plate=(x,z,y)=>turned(pale,[[0,y],[1.0,y],[1.1,y+.06],[1.1,y+.2],[1.0,y+.26],[0,y+.26]],x,0,z,0,0,0,1,44)
   const legs=(c,x,z,y,h,lean,n=3)=>{for(let i=0;i<n;i++){const a=i/n*PI*2+.4,r=.46;turned(c,[[0,0],[.2,0],[.24,.05],[.2,h-.05],[.16,h],[0,h]],x+cos(a)*r,y,z+sin(a)*r,-sin(a)*lean,0,cos(a)*lean,.4,20)}}
   plate(1.5,.05,0);turned(yellow,[[0,.26],[.5,.26],[.68,.6],[.74,1.0],[.68,1.4],[.5,1.74],[0,1.76]],1.5,0,.05,0,0,0,.3,36);plate(1.5,.05,1.74);legs(red,1.5,.05,2,2,0);plate(1.5,.05,4);legs(sky,1.5,.05,4.26,2.2,.05)
   plate(-1.55,0,0);legs(green,-1.55,0,.26,1.7,0,4);plate(-1.55,0,1.94);legs(orange,-1.55,0,2.2,1.9,0)
 },
 speedboat({cut,box,ball,put,turned,disc}){
   const hull=(color,rows,y0,y1)=>{const P=[],I=[],k=rows[0].length;rows.forEach(r=>r.forEach(p=>P.push(...p)));for(let j=0;j<rows.length-1;j++)for(let i=0;i<k;i++){const a=j*k+i,b=j*k+(i+1)%k;I.push(a,a+k,b,b,a+k,b+k)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);put(toCreasedNormals(g,.7),color,-.5,0,0,0,0,0,color===beech?1:0)}
   const ring=(w,l,y,n=40)=>Array.from({length:n},(_,i)=>{const a=i/n*PI*2,s=sin(a),c=cos(a),z=s*l;return [Math.sign(c)*Math.abs(c)**.7*w*(s>0?1-.72*s**2.2:1),y+(s>0?.22*s*s*y:0),z]}),dot=(y,n=40)=>Array.from({length:n},()=>[0,y,0])
   hull(beech,[dot(0),ring(.62,1.05,0),ring(.86,1.28,.18),ring(1.12,1.46,.62),ring(1.16,1.5,.74)]);hull(sky,[ring(1.16,1.5,.74),ring(1.2,1.54,.82),ring(1.18,1.52,1.0),ring(1.0,1.3,1.16),ring(.8,.9,1.2),dot(1.18)])
   box(white,-.5,1.44,.18,1.0,.5,.08,.03,-.5);box(dark,-.5,1.22,-.45,.9,.1,.9,.04,0,0,0,1);box(red,-.5,1.42,-.85,.86,.42,.2,.08);turned(black,[[.16,-.03],[.2,-.03],[.2,.03],[.16,.03]],-.5,1.5,-.08,-1,0,0,0,24);box(orange,-.5,1.2,.95,.16,.1,.7,.04)
   box(red,1.5,.75,.3,.5,1.5,.42,.12);ball(grey,1.5,1.4,.3,.36,.9,.8);for(const s of [-1,1])box(grey,1.5+s*.28,.14,.3,.4,.14,.3,.05,0,0,s*.4)
 },
 woodplane({turned,ball,box,wheel,disc,cut,put}){
   turned(red,[[0,-1.25],[.12,-1.24],[.2,-1.1],[.36,-.4],[.42,.3],[.38,.8],[.24,1.05],[0,1.1]],0,.72,0,PI/2,0,0,0,36);ball(red,0,.72,1.0,.27);box(pale,0,.66,.28,2.6,.12,.62,.06,0,0,0,1);box(pale,0,.86,-1.05,1.0,.08,.36,.04,0,0,0,1);cut(white,[[-1.28,.78],[-1.26,1.36],[-1.02,1.4],[-.78,.8]],.09,0,0,0,.03)
   for(const s of [-1,1]){turned(grey,[[0,-.4],[.12,-.36],[.18,-.05],[.17,.3],[.1,.42],[0,.43]],s*.82,.74,.4,PI/2,0,0,0,28);for(let i=0;i<3;i++)box(yellow,s*.82+cos(i*2.09)*.17,.74+sin(i*2.09)*.17,.86,.34,.09,.03,.012,0,0,i*2.09)}
   turned(yellow,[[0,0],[.3,0],[.32,.05],[.27,.4],[.12,.5],[0,.52]],0,.95,.1);ball(beech,0,1.55,.1,.27,1,1,1);ball(white,0,1.62,.06,.285,.8,1);for(const s of [-1,1]){ball(black,s*.09,1.56,.35,.035);box(pale,s*.36,.42,.45,.07,.42,.1,.03,0,0,s*.25,1);wheel(s*.44,.19,.45,.19,.13)}
 },
 redplane({turned,box,disc,cut,put,ball}){
   turned(red,[[0,-3.6],[.1,-3.6],[.16,-3.4],[.36,-1.2],[.5,.6],[.48,1.9],[.34,2.7],[0,2.8]],0,.55,.3,PI/2,0,0,0,36)
   const wing=(w,d,sweep,y,z,color=red,thick=.13)=>{const s=new T.Shape();s.moveTo(-w,-d*.28-sweep);s.quadraticCurveTo(-w-.12,0-sweep,-w,d*.3-sweep);s.lineTo(0,d*.5);s.lineTo(w,d*.3-sweep);s.quadraticCurveTo(w+.12,-sweep,w,-d*.28-sweep);s.lineTo(0,-d*.5);put(toCreasedNormals(new T.ExtrudeGeometry(s,{depth:thick*.4,bevelEnabled:true,bevelThickness:thick*.3,bevelSize:.09,bevelOffset:-.09,bevelSegments:3,curveSegments:8}),.7),color,0,y,z,PI/2,0,0)}
   wing(3.75,1.75,.15,.72,.7);wing(1.35,.95,.2,.72,-2.95);cut(red,[[-3.7,.6],[-3.75,1.36],[-3.3,1.4],[-2.5,.62]],.1,0,0,0,.035);cut(black,[[-.6,.8],[.1,1.2],[.9,1.22],[1.7,.82]],.56,0,0,0,.14)
   for(const s of [-1,1])for(const u of [1.5,2.5])box(white,s*u,.76,.62,.22,.05,1.2,.02,0,s*.08);disc(black,0,.55,3.2,.24,.24,PI/2,0,0,0,24);for(let i=0;i<3;i++)box(black,cos(i*2.09+.5)*.5,.55+sin(i*2.09+.5)*.5,3.3,.95,.2,.05,.02,.0,0,i*2.09+.5)
 },
 teaset({turned,ball,disc,tube}){
   const cup=(x,z,k,c=yellow)=>{turned(pale,[[0,.03],[.55*k,0],[1.0*k,.12],[1.05*k,.2],[.95*k,.2],[.5*k,.1],[0,.12]],x,0,z,0,0,0,1);turned(c,[[0,.12],[.42*k,.12],[.52*k,.2],[.66*k,.95],[.6*k,.97],[.48*k,.3],[0,.26]],x,0,z);disc(dark,x,.72,z,.58*k,.04);tube(green,[[x-.6*k,.8,z],[x-.95*k,.8,z],[x-.92*k,.45,z],[x-.52*k,.4,z]],.075)}
   cup(-2.5,.4,1);cup(1.9,-1.1,.95)
   turned(orange,[[0,0],[.78,0],[.86,.06],[1.0,1.8],[1.02,1.94],[.9,1.96],[0,1.94]],-.35,0,-.9,0,0,0,0,40);turned(pale,[[1.06,1.94],[1.1,2.02],[.8,2.3],[.3,2.46],[0,2.48]],-.35,0,-.9,0,0,0,1,40);ball(green,-.35,2.6,-.9,.18);tube(orange,[[.5,.8,-.9],[.95,1.2,-.9],[1.15,1.75,-.9]],.15);tube(orange,[[-1.2,1.6,-.9],[-1.75,1.5,-.9],[-1.7,.7,-.9],[-1.15,.5,-.9]],.12)
   for(const [x,z,h] of [[-.2,1.1,1.25],[2.3,1.05,1.5]]){turned(orange,[[0,0],[.66,0],[.74,.06],[.84,h],[.76,h],[.68,h-.1],[0,h-.12]],x,0,z,0,0,0,0,36);ball(green,x,.7,z+.84,.15)}
   turned(pale,[[0,1.52],[.9,1.5],[.94,1.58],[.6,1.76],[0,1.84]],2.3,0,1.05,0,0,0,1);ball(green,2.3,1.95,1.05,.15)
 },
 // Woven, with a white cloth folded over the rim.
 basket({box,put,tube}){
   const w=3.1,d=2.0,h=3.7
   for(let k=0;k<13;k++){const y=.14+k*.28,s=.88+.12*k/12;for(const a of [-1,1]){for(let i=0;i<9;i++){const u=-1+(i+.5)/4.5;box((i+k)%2?beech:pale,u*w*s,y,a*(d*s+((i+k)%2?.05:-.02)),w*s*2/9+.05,.25,.14,0,0,0,0,1)}for(let i=0;i<6;i++){const u=-1+(i+.5)/3;box((i+k)%2?beech:pale,a*(w*s+((i+k)%2?.05:-.02)),y,u*d*s,.14,.25,d*s*2/6+.05,0,0,0,0,1)}}}
   box(dark,0,.1,0,w*1.72,.16,d*1.72,.05);for(const a of [-1,1]){box(white,0,h,a*(d+.08),w*2+.36,.95,.2,.09);box(white,a*(w+.08),h,0,.2,.95,d*2+.2,.09);box(white,a*(w-.24),h-.8,0,.06,1.4,d*1.86,0);box(white,0,h-.8,a*(d-.24),w*1.86,1.4,.06,0)}
   box(0xd9cdb4,0,2.1,0,w*1.76,.1,d*1.74,0)
 }
}
export const chest=Object.keys(toys)
// One shape for toybox.js: position, normal, color, and as uv where in its picture
// the piece lies. `plain` is a white spot there, `bare` a white board with grain.
export function carve(id,plain,bare){
 const b=bench();toys[id](b);const g=mergeGeometries(b.list);g.computeBoundingBox();const {min:a,max:c}=g.boundingBox;g.translate(-(a.x+c.x)/2,-a.y,-(a.z+c.z)/2)
 const n=g.attributes.position.count,uv=new Float32Array(n*2),{position:P,normal:N,color:C,grain:G}=g.attributes,in01=v=>min(1,max(0,v))
 for(let i=0;i<n;i++){
   const wood=G.getW(i)>.3
   uv[i*2]=wood?bare[0]+bare[2]*in01(.5+G.getY(i)/9):plain[0];uv[i*2+1]=wood?bare[1]+bare[3]*in01(.5+(G.getX(i)+G.getZ(i))/7):plain[1]
   // Darker toward the ground and underneath, as the other toys.
   const v=min(1,.7+P.getY(i)*.35)*(N.getY(i)<-.5?.62:1);C.setXYZ(i,C.getX(i)*v,C.getY(i)*v,C.getZ(i)*v)
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.deleteAttribute('grain')
 return mergeVertices(g,1e-4)
}
