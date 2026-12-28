// The buildings and machines of Geyser Basin: the Last Drop filling station, the old
// oil field and the timber bridge of the Copperhead. Shapes only, on y = 0 in world
// units, with one material for all of it (desertkit.js). tools/build-basin-solids.mjs
// cuts what is solid from them, so run that after changing one.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {kit} from './desertkit.js'
import {bridge,bridgeLegs,railY} from './basin.js'
const {PI,sin,cos,min,max,abs,hypot,floor}=Math
const both=f=>{f(-1);f(1)}
const TEAL=0x2f8a86,CREAM=0xf3e6c6,CORAL=0xd9583a,MUSTARD=0xeab044,INK=0x3a2a2c,STEEL=0xb9bec6,BRASS=0xd9a441,RUST=0xa8553a
const WOOD=[0xc48a52,0xb47a45,0xd29a60],GREY=[0xb9a083,0xa88f73,0xc7af90]
// Darker close to the ground, as everything here.
function whole(k,shade=.7,to=1.6){
 const g=mergeGeometries(k.list),p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color
 for(let i=0;i<p.count;i++){const v=min(1,shade+(1-shade)*p.getY(i)/to)*(n.getY(i)<-.5?.66:1);c.setXYZ(i,c.getX(i)*v,c.getY(i)*v,c.getZ(i)*v)}
 return g
}
// Four legs that lean in, with crossed braces. `open`: height below which it is free to drive through.
function tower(k,{half,top,h,rows,open=0,r=.17,colors=WOOD}){
 const at=(s,t,y)=>{const w=half+(top-half)*y/h;return [s*w,y,t*w]}
 both(s=>both(t=>k.rod(colors[0],'matte',at(s,t,-.5),at(s,t,h),r,12)))
 for(let i=0;i<rows;i++){
  const a=open+(h-open)*i/rows,b=open+(h-open)*(i+1)/rows
  for(let q=0;q<4;q++){
   const turn=q*PI/2,spin=([x,y,z])=>[x*cos(turn)+z*sin(turn),y,z*cos(turn)-x*sin(turn)]
   if(a>0)k.rod(colors[1],'matte',spin(at(-1,1,a)),spin(at(1,1,a)),r*.72,10)
   k.rod(colors[2],'matte',spin(at(-1,1,a)),spin(at(1,1,b)),r*.5,8);k.rod(colors[1],'matte',spin(at(1,1,a)),spin(at(-1,1,b)),r*.5,8)
  }
 }
 for(let q=0;q<4;q++){const turn=q*PI/2,spin=([x,y,z])=>[x*cos(turn)+z*sin(turn),y,z*cos(turn)-x*sin(turn)];k.rod(colors[0],'matte',spin(at(-1,1,h)),spin(at(1,1,h)),r*.8,10)}
 // Plates and bolts at the feet.
 both(s=>both(t=>{const [x,,z]=at(s,t,0);k.box(STEEL,'metal',[x,.06,z],[r*4,.12,r*4],.03);both(u=>both(v=>k.turned(INK,'satin',[[0,0],[.06,0],[.06,.07],[0,.08]],[x+u*r*1.5,.12,z+v*r*1.5],10)))}))
}

const shapes={
 // The house stands behind a canopy with two pumps. Its front looks along +z.
 station(k){
  const W=12,D=5.6,H=4.7
  k.box(0xe9dcc0,'matte',[0,H/2,0],[W-.2,H,D-.2],.08)
  // Boards that overlap, in three nearly equal tones.
  for(let i=0;i<9;i++){const y=.3+i*.52,c=[0x8cc4b8,0x82bbb0,0x97ccc0][i%3];both(s=>{k.board(c,[0,y,s*D/2],[W+.1,.56,.13],[s*.1,0,0],.03);k.board(c,[s*W/2,y,0],[.13,.56,D+.1],[0,0,-s*.1],.03)})}
  both(s=>both(t=>k.board(CREAM,[s*(W/2+.03),H/2,t*(D/2+.03)],[.4,H+.05,.4],undefined,.05)))
  // A false front with steps, and the flat roof behind it.
  k.box(0x8f6a55,'matte',[0,H+.05,0],[W+.7,.24,D+.7],.08)
  for(const [w,y,h] of [[W+.5,H+.6,1.1],[W*.72,H+1.5,.9],[W*.4,H+2.15,.6]]){k.board(CORAL,[0,y,D/2+.12],[w,h,.3],undefined,.06);k.board(CREAM,[0,y+h/2+.06,D/2+.14],[w+.24,.16,.46],undefined,.05)}
  // Door with a pane and a bell, two wide windows with a flower box each.
  k.box(CORAL,'satin',[0,1.75,D/2+.12],[1.75,3.4,.16],.06);k.box(0xffdd94,'gloss',[0,2.35,D/2+.19],[1.15,1.5,.1],.04);k.box(CREAM,'satin',[0,2.35,D/2+.25],[.09,1.5,.06],.02);k.box(BRASS,'metal',[.62,1.55,D/2+.26],[.1,.3,.1],.03)
  both(s=>{const x=s*3.7;k.box(CREAM,'satin',[x,2.55,D/2+.13],[3.2,2.1,.16],.06);k.box(0xffdd94,'gloss',[x,2.55,D/2+.2],[2.8,1.72,.08],.04);for(const u of [-.47,.47])k.box(CREAM,'satin',[x+u,2.55,D/2+.25],[.09,1.72,.06],.02);k.box(CREAM,'satin',[x,2.55,D/2+.25],[2.8,.09,.06],.02)
   k.box(WOOD[0],'wood',[x,1.25,D/2+.36],[3,.42,.46],.06);for(let i=0;i<9;i++)k.add(new T.IcosahedronGeometry(.19+.05*sin(i*3),2),[CORAL,MUSTARD,0x7fa65f][i%3],'matte',[x-1.25+i*.31,1.55+.07*sin(i*5),D/2+.36+.08*sin(i*7)])})
  // The canopy: a deck with rounded corners on two posts, and stripes round its edge.
  const Y=5.05,z0=D/2+.3,z1=D/2+7.4,mid=(z0+z1)/2,deep=z1-z0
  k.box(CREAM,'satin',[0,Y+.32,mid],[11,.5,deep],.2);k.box(CORAL,'satin',[0,Y+.36,mid],[11.16,.2,deep+.16],.09);k.box(0xe3d3ae,'matte',[0,Y+.03,mid],[10.3,.1,deep-.7],.04)
  both(s=>{k.turned(CREAM,'satin',[[0,0],[.42,0],[.42,.18],[.26,.34],[.2,.6],[.2,4.4],[.3,4.7],[.5,5.05],[0,5.05]],[s*4.2,0,D/2+5.5],24);for(const y of [1.1,1.4])k.turned(CORAL,'satin',[[.2,y],[.225,y+.03],[.225,y+.17],[.2,y+.2]],[s*4.2,0,D/2+5.5],24)
   for(const x of [-3.2,0,3.2])k.turned(0xffe7b4,'gloss',[[0,0],[.18,.02],[.26,.1],[.27,.16],[0,.16]],[x,Y-.16,mid+s*1.7],18)})
  k.box(0xcabfae,'matte',[0,.03,D/2+5.5],[7.6,.07,1.9],.03)
  // The pumps, with a globe on top, a dial and a hose.
  both(s=>{
   const x=s*1.7,z=D/2+5.5
   k.turned(INK,'satin',[[0,0],[.62,0],[.62,.16],[.5,.24],[0,.24]],[x,0,z],28)
   k.box(CORAL,'satin',[x,1.35,z],[.96,2.3,.78],.2);k.box(CREAM,'satin',[x,2.02,z],[1.02,.86,.84],.18);k.turned(CORAL,'satin',[[0,0],[.5,0],[.46,.16],[.2,.26],[.16,.42],[0,.42]],[x,2.5,z],26)
   k.turned(0xfff0c8,'gloss',[[0,0],[.2,.02],[.4,.2],[.44,.42],[.4,.62],[.22,.8],[0,.84]],[x,2.88,z],28);k.add(new T.TorusGeometry(.43,.045,8,32),MUSTARD,'satin',[x,3.29,z])
   both(t=>{k.add(new T.CircleGeometry(.32,28),0xffffff,'dial',[x,2.05,z+t*.427],[0,t<0?PI:0,0]);k.add(new T.TorusGeometry(.33,.035,8,30),STEEL,'metal',[x,2.05,z+t*.425])
    k.box(MUSTARD,'satin',[x,1.15,z+t*.395],[.66,.5,.05],.03)})
   k.pipe(INK,'satin',[[x+s*.5,1.7,z],[x+s*.72,1.5,z+.1],[x+s*.78,.8,z+.2],[x+s*.66,.42,z+.18],[x+s*.6,.9,z+.05],[x+s*.55,1.35,z]],.05,{steps:44,n:9})
   k.box(STEEL,'metal',[x+s*.55,1.42,z],[.13,.4,.13],.04,[0,0,s*.2])
  })
  // Beside the house: a bench, tires, a cool box and a rack with cans of oil.
  k.board(WOOD[0],[4.9,.72,D/2+.95],[2,.12,.7]);k.board(WOOD[2],[4.9,1.25,D/2+.62],[2,.5,.1],[-.15,0,0]);both(s=>k.board(WOOD[1],[4.9+s*.8,.36,D/2+.95],[.14,.72,.6]))
  const tire=(x,y,z,r=.62)=>{k.turned(INK,'matte',[[r*.5,.03],[r*.85,0],[r,.08],[r,.3],[r*.85,.38],[r*.5,.35],[r*.46,.19],[r*.5,.03]],[x,y,z],30);k.turned(CREAM,'satin',[[r*.62,.372],[r*.72,.392],[r*.8,.372]],[x,y,z],30)}
  for(let i=0;i<4;i++)tire(-6.9+.05*sin(i*4),i*.38,1.4+.05*cos(i*3));tire(-6.8,0,2.9);tire(-6.85,.38,2.86)
  k.box(CORAL,'satin',[-4.9,.75,D/2+.85],[1.7,1.3,1],.16);k.box(CREAM,'satin',[-4.9,1.46,D/2+.85],[1.76,.16,1.06],.07);k.box(CREAM,'satin',[-4.9,.8,D/2+1.36],[1.2,.5,.03],.01);k.box(STEEL,'metal',[-4.9,1.4,D/2+1.42],[.34,.1,.08],.03)
  // On the roof: a vent that is bent over and the aerial of a radio.
  k.pipe(STEEL,'metal',[[3.6,H,-1.2],[3.6,H+.9,-1.2],[3.6,H+1.2,-1],[3.6,H+1.2,-.6]],.2,{steps:18,n:14});k.rod(INK,'satin',[-4,H,-1.4],[-4,H+3.6,-1.4],.05,8);k.add(new T.SphereGeometry(.15,14,10),CORAL,'gloss',[-4,H+3.7,-1.4])
  return [.72,1.6]
 },
 // The pole of the big sign. What turns on it is `sign`.
 signpost(k){
  k.turned(CREAM,'satin',[[0,-.4],[.7,-.4],[.7,.22],[.42,.4],[.27,.8],[.22,8.6],[.36,8.7],[.36,8.9],[0,8.9]],[0,0,0],28)
  for(let i=0;i<5;i++)k.turned(i%2?CREAM:CORAL,'satin',[[.24,1.2+i*.5],[.262,1.24+i*.5],[.262,1.68+i*.5],[.24,1.7+i*.5]],[0,0,0],28)
  for(let i=0;i<6;i++){const a=i*PI/3;k.turned(STEEL,'metal',[[0,0],[.07,0],[.07,.1],[0,.12]],[cos(a)*.56,.27,sin(a)*.56],10)}
  return [.75,1.4]
 },
 // A drop with a ring round it, twice as high as a truck.
 sign(k){
  const s=new T.Shape();s.moveTo(0,2.9);s.bezierCurveTo(.5,1.9,1.75,.9,1.75,-.3);s.bezierCurveTo(1.75,-1.35,.95,-2,0,-2);s.bezierCurveTo(-.95,-2,-1.75,-1.35,-1.75,-.3);s.bezierCurveTo(-1.75,.9,-.5,1.9,0,2.9)
  k.add(new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelSize:.16,bevelThickness:.16,bevelSegments:4,curveSegments:26}).translate(0,2,-.25),CORAL,'satin')
  k.box(CREAM,'satin',[0,1.5,0],[5.6,1.5,1.02],.2);k.box(TEAL,'satin',[0,1.5,0],[5.9,1.16,.9],.18);k.turned(STEEL,'metal',[[0,-.5],[.3,-.5],[.3,.1],[0,.1]],[0,0,0],20)
  for(let i=0;i<14;i++)both(t=>k.add(new T.SphereGeometry(.1,10,8),0xfff0c0,'gloss',[-2.6+i*.4,i%2?2.2:.8,t*.52]))
  return [1,1]
 },
 watertower(k){
  tower(k,{half:1.7,top:1.25,h:5.4,rows:2,open:0,r:.16});k.box(WOOD[1],'wood',[0,5.5,0],[3.5,.24,3.5],.06)
  // Staves with iron hoops, a conical roof and a spout.
  for(let i=0;i<22;i++){const a=i/22*2*PI;k.board(WOOD[i%3],[sin(a)*1.52,7.15,cos(a)*1.52],[.45,3.1,.16],[0,a,0],.04)}
  k.turned(0x7c5a3c,'matte',[[0,5.6],[1.5,5.6],[1.5,8.6],[0,8.6]],[0,0,0],26)
  for(const y of [6,7.1,8.2])k.add(new T.TorusGeometry(1.625,.055,8,44).rotateX(PI/2),0x6d6a66,'metal',[0,y,0])
  k.turned(TEAL,'satin',[[0,10.1],[.12,10.05],[.2,9.85],[1.98,8.72],[2,8.62],[1.5,8.62]],[0,0,0],30);k.add(new T.SphereGeometry(.17,14,10),MUSTARD,'gloss',[0,10.2,0])
  k.pipe(STEEL,'metal',[[1.4,6,0],[2,6,0],[2.4,5.7,0],[2.5,4.9,0]],.14,{steps:20,n:12})
  return [.72,1.6]
 },
 // A wind pump: a slim tower with a trough beside it. `rotor` and `vane` turn on it.
 windpump(k){
  tower(k,{half:1.3,top:.3,h:9.4,rows:4,r:.1,colors:[STEEL,0xa3a9b2,0xc9cdd3]});k.rod(INK,'satin',[0,0,0],[0,9.4,0],.06,10)
  k.turned(STEEL,'metal',[[0,9.3],[.36,9.3],[.36,9.5],[.2,9.6],[.2,9.9],[0,9.9]],[0,0,0],20)
  const L=[];for(const [r,y] of [[1.15,0],[1.2,.08],[1.2,.85],[1.27,.9],[1.27,.98],[1.1,.98],[1.08,.2],[0,.2]])L.push([r,y])
  k.turned(0x8b9aa0,'metal',L,[2.9,0,.4],36);k.turned(0x3f9c9a,'gloss',[[0,.8],[1.09,.8]],[2.9,0,.4],36);k.pipe(STEEL,'metal',[[.1,1.6,0],[1,1.6,.1],[2.1,1.6,.3],[2.3,1.3,.34]],.07,{steps:20,n:10})
  return [.72,1.4]
 },
 rotor(k){
  k.turned(CORAL,'satin',[[0,-.2],[.3,-.2],[.34,0],[.2,.24],[0,.3]],[0,0,0],20,[PI/2,0,0])
  for(let i=0;i<16;i++){const a=i/16*2*PI,c=cos(a),s=sin(a),g=new T.BoxGeometry(.66,1.6,.05,2,3,1),p=g.attributes.position;for(let j=0;j<p.count;j++)p.setX(j,p.getX(j)*(.72+.28*(p.getY(j)/.8)))
   g.rotateY(.5).translate(0,1.75,0).rotateZ(-a);k.add(g,i%4?CREAM:CORAL,'satin');k.rod(STEEL,'metal',[0,0,-.06],[s*1.1,c*1.1,-.06],.035,6)}
  for(const r of [1.05,2.3])k.add(new T.TorusGeometry(r,.035,6,60),STEEL,'metal',[0,0,-.1])
  return [1,1]
 },
 vane(k){
  k.rod(STEEL,'metal',[0,0,0],[0,0,-2.6],.06,8);const s=new T.Shape([[-1,0],[-.2,.24],[.9,.85],[.9,-.85],[-.2,-.24]].map(p=>new T.Vector2(...p)))
  k.add(new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2}).rotateY(PI/2).translate(-.02,0,-3.1),CORAL,'satin');k.turned(STEEL,'metal',[[0,-.2],[.24,-.2],[.24,.2],[0,.2]],[0,0,0],18)
  return [1,1]
 },
 // The drilling tower of planed beams, with a floor for the crew below its top.
 derrick(k){
  tower(k,{half:3.1,top:.8,h:17,rows:5,open:3.4,r:.24})
  for(let i=0;i<7;i++)k.board(WOOD[i%3],[-2.1+i*.7,11.1,0],[.66,.16,4.4]);both(s=>{k.rod(WOOD[1],'matte',[-2.2,12,s*2.1],[2.2,12,s*2.1],.07,8);for(const x of [-2.1,0,2.1])k.rod(WOOD[0],'matte',[x,11,s*2.1],[x,12,s*2.1],.07,8)})
  k.box(WOOD[0],'wood',[0,17.1,0],[2.2,.36,2.2],.08);both(s=>k.board(WOOD[1],[0,17.7,s*.5],[1.5,1,.18]));k.turned(RUST,'metal',[[0,-.3],[.62,-.3],[.5,-.12],[.5,.12],[.62,.3],[0,.3]],[0,18,0],28,[PI/2,0,0])
  k.rod(INK,'satin',[.5,18,0],[.5,5.4,0],.045,8);k.turned(RUST,'metal',[[0,0],[.2,.04],[.3,.4],[.3,1],[.16,1.3],[0,1.35]],[.5,4.2,0],20)
  // A flag at the very top.
  k.rod(STEEL,'metal',[0,17.9,-.5],[0,20.6,-.5],.05,8)
  // A ladder up one side.
  const at=(y,s)=>[(3.1-2.3*y/17)*.55+s*.32,y,3.1-2.3*y/17+.2];both(s=>k.rod(GREY[0],'matte',at(0,s),at(11,s),.055,8));for(let y=.5;y<11;y+=.55)k.rod(GREY[1],'matte',at(y,-1),at(y,1),.04,6)
  return [.66,3]
 },
 // The part of a nodding pump that stands still. The beam lies along x.
 pumpjack(k){
  k.box(0x8b7f74,'matte',[-.6,.12,0],[8.4,.3,2.1],.06);both(s=>k.box(INK,'satin',[-.6,.4,s*.72],[8.2,.32,.24],.05))
  both(s=>{k.rod(TEAL,'satin',[-.9,.5,s*.92],[.1,4.5,s*.2],.17,12);k.rod(TEAL,'satin',[1.4,.5,s*.92],[.1,4.5,s*.2],.17,12);k.rod(TEAL,'satin',[-.55,1.9,s*.68],[.95,1.9,s*.68],.09,10)});k.rod(TEAL,'satin',[-.55,1.9,-.68],[-.55,1.9,.68],.09,10);k.rod(TEAL,'satin',[.95,1.9,-.68],[.95,1.9,.68],.09,10)
  k.turned(STEEL,'metal',[[0,-.42],[.2,-.42],[.2,.42],[0,.42]],[.1,4.6,0],18,[PI/2,0,0])
  // Gear case and engine with a belt guard.
  k.box(CORAL,'satin',[-2.7,1.15,0],[1.2,1.4,.8],.16);k.turned(CORAL,'satin',[[0,-.44],[.5,-.44],[.56,-.36],[.56,.36],[.5,.44],[0,.44]],[-2.7,1.75,0],26,[PI/2,0,0])
  k.box(MUSTARD,'satin',[-4.1,1,0],[1.1,.95,1],.14);for(let i=0;i<5;i++)k.box(INK,'satin',[-4.45+i*.18,1.5,0],[.07,.1,.86],.02);k.pipe(STEEL,'metal',[[-4.2,1.4,.3],[-4.2,2.1,.3],[-4.3,2.4,.3],[-4.6,2.5,.3]],.08,{steps:16,n:10})
  k.box(INK,'satin',[-3.4,1.15,.56],[1.9,.75,.16],.07)
  // The well: flanges, a valve wheel and a pipe that leaves along the sand.
  k.turned(RUST,'metal',[[0,-.2],[.34,-.2],[.34,.1],[.2,.12],[.2,.5],[.32,.52],[.32,.64],[.18,.66],[.18,1.1],[.26,1.12],[.26,1.24],[.1,1.3],[0,1.3]],[4.15,0,0],22);k.pipe(RUST,'metal',[[4.15,.85,0],[4.15,.85,.7],[4.15,.6,1.1],[4.15,.16,1.4],[4,.1,2.2],[3.4,.02,2.9],[2.8,-.3,3.2]],.1,{steps:34,n:10})
  k.add(new T.TorusGeometry(.26,.045,8,26),CORAL,'satin',[4.15,.85,-.42]);k.rod(STEEL,'metal',[4.15,.85,-.42],[4.15,.85,0],.05,8);for(const a of [0,PI/2])k.rod(CORAL,'satin',[4.15-.25*cos(a),.85-.25*sin(a),-.42],[4.15+.25*cos(a),.85+.25*sin(a),-.42],.03,6)
  return [.7,1.6]
 },
 // Turns about the origin: the beam with its horse head.
 beam(k){
  k.box(MUSTARD,'satin',[-.1,.3,0],[7.4,.5,.34],.08);both(s=>k.box(0xf4c566,'satin',[-.1,.3+s*.24,0],[7.4,.1,.56],.04))
  const s=new T.Shape();s.moveTo(-.5,1);s.quadraticCurveTo(.4,.95,.62,0);s.quadraticCurveTo(.6,-.9,.2,-1.35);s.lineTo(-.25,-1.2);s.quadraticCurveTo(.05,-.6,-.5,-.35);s.lineTo(-.5,1)
  k.add(new T.ExtrudeGeometry(s,{depth:.46,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:3,curveSegments:16}).translate(3.55,.3,-.23),CORAL,'satin')
  both(t=>k.add(new T.CircleGeometry(.13,18),INK,'gloss',[3.72,.68,t*.315],[0,t<0?PI:0,0]))
  k.box(TEAL,'satin',[-3.6,.3,0],[.5,.75,.9],.1);return [1,1]
 },
 crank(k){both(s=>{k.box(TEAL,'satin',[.55,0,s*.58],[1.7,.36,.18],.07);const g=new T.CylinderGeometry(.75,.75,.3,30,1,false,0,PI).rotateX(PI/2).rotateZ(-PI/2);k.add(g,INK,'satin',[1.05,0,s*.6])});return [1,1]},
 tank(k){
  // A tank on its side, on two saddles.
  k.turned(CREAM,'satin',[[0,-3.1],[.7,-3.05],[1.2,-2.85],[1.4,-2.5],[1.4,2.5],[1.2,2.85],[.7,3.05],[0,3.1]],[0,2,0],36,[0,0,PI/2])
  for(const x of [-2.1,-.7,.7,2.1])k.add(new T.TorusGeometry(1.415,.05,8,40).rotateY(PI/2),x*x<1?CORAL:STEEL,x*x<1?'satin':'metal',[x,2,0]);k.turned(CORAL,'satin',[[1.402,-.66],[1.412,-.64],[1.412,.64],[1.402,.66]],[0,2,0],36,[0,0,PI/2])
  both(s=>{k.box(WOOD[0],'wood',[s*1.8,.5,0],[.5,1.1,2.5],.06);k.box(WOOD[1],'wood',[s*1.8,.1,0],[.8,.3,2.9],.05)})
  k.turned(STEEL,'metal',[[0,3.3],[.36,3.3],[.36,3.6],[.42,3.62],[.42,3.72],[0,3.76]],[.2,0,0],22);k.pipe(RUST,'metal',[[3,1.4,0],[3.5,1.4,0],[3.7,1.1,0],[3.7,.2,0]],.11,{steps:18,n:10})
  both(s=>k.rod(STEEL,'metal',[-.5+s*.28,0,1.62],[-.5+s*.28,3.3,1.5],.05,8));for(let y=.4;y<3.2;y+=.44)k.rod(STEEL,'metal',[-.78,y,1.6],[-.22,y,1.6],.035,6)
  return [.7,1.6]
 },
 // The bridge around its middle, with y = 0 on the deck. The floor is the top of the boards.
 bridge(k){
  const {half,wide,thick}=bridge,L=half*2,n=48,step=L/n
  // Every row is three boards long, with the joints in turn on one beam or the next.
  for(let i=0;i<n;i++){const ends=[-wide,-4+i%2*1.9,2.1+i%2*1.9,wide];for(let j=0;j<3;j++)k.board(WOOD[(i*7+j*2)%3],[-half+(i+.5)*step,-.09+.006*sin(i*5+j),(ends[j]+ends[j+1])/2],[step-.035,.18,ends[j+1]-ends[j]-.03],undefined,.025)}
  for(let v=-6;v<=6;v+=2)k.board(GREY[abs(v)%3],[0,-.34,v],[L,.32,.34],undefined,.04)
  // Bents: legs on both sides of the road below, a beam across and crossed braces.
  for(const s of [-1,1]){
   const x=s*9.3;k.board(WOOD[1],[x,-.68,0],[.5,.36,wide*2-.4],undefined,.05)
   for(const l of bridgeLegs)if((l.x-bridge.x)*s>0)k.rod(WOOD[0],'bark',[x,-9,l.z-bridge.z],[x,-.5,l.z-bridge.z],l.r,14)
   for(const [a,b] of [[-6.4,-2.2],[2.2,6.4]])for(const t of [-1,1])k.rod(WOOD[2],'matte',[x+t*.24,-.9,t<0?a:b],[x+t*.24,-4.6,t<0?b:a],.12,8)
   // Struts that lean out under the deck, high over the road.
   for(const v of [-6.4,-2.2,2.2,6.4])k.rod(WOOD[1],'matte',[x,-2.4,v],[x-s*2.1,-.5,v],.13,8)
  }
  // Rails: posts, a top beam in orange tape bands, and a kick board.
  for(const s of [-1,1]){
   const z=s*(wide-.2);k.board(WOOD[2],[0,railY[1],z],[L+.3,.24,.26],undefined,.05);k.board(WOOD[0],[0,railY[0]-.16,z],[L+.2,.2,.16],undefined,.04);k.board(WOOD[1],[0,.14,z],[L,.28,.2],undefined,.04)
   for(let i=0;i<=10;i++){const x=-half+.12+i*(L-.24)/10;k.board(WOOD[0],[x,.4,z],[.26,1.46,.3],undefined,.04);if(i%2===0)k.box(i%4?TEAL:0xe8742a,'satin',[x+.6,railY[1],z],[.34,.27,.29],.03)}
  }
  return [1,1]
 }
}
export const basinShape=name=>{const k=kit(),look=shapes[name](k);return whole(k,...look)}
