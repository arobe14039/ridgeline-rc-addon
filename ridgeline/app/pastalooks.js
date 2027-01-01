// What the Kitchen's two dinner table trials are made of: pasta, cheese, crackers
// and coffee pots. stagescape.js hands over its tools; every shape here keeps to
// the outline that stagekit.js gives the wheels.
import * as T from './node_modules/three/build/three.module.js'
import {mergeVertices} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {PI,sin,cos,abs,min,max,ceil,round,floor,hypot}=Math

import {board} from './cheeseblocks.js'
import {isLean} from './pictures.js'
import {foodMaterials,CHEESE} from './foodkit.js'
let cheeses=0
export function pastaLooks({add,cube,shift,curved,rand,tone,painted,candy,crumb,steel,wood}){
 const YELLOW=[0xf2c65a,0xecbb4c,0xf6cf6c]
 const soft=(at,x,y,z,w,h,d,color,material,r)=>add(material,mergeVertices(new RoundedBoxGeometry(w,h,d,4,min(r,w/2.02,h/2.02,d/2.02)).translate(0,-h/2,0)),at.clone().multiply(shift(x,y,z)),color)
 const hole=(at,x,y,z,r,color,{side=0,long=1}={})=>{const g=new T.CircleGeometry(r,22).scale(long,1,1);side?g.rotateY(side*PI/2):g.rotateX(-PI/2);add(painted(),g,at.clone().multiply(shift(x,y,z)),color)}
 // Eyes in a cheese: a darker hollow with a lit lower rim.
 const eye=(at,x,z,r)=>{hole(at,x,.012,z,r,0xf7dc86,{long:1.12});hole(at,x+.02,.02,z-.03,r*.84,0xc98a26,{long:1.12})}
 const drawn={
   // A filled pillow with a crimped edge.
   ravioli(o,at){
     const h=o.thick,n=max(3,round(o.w/.24)),m=max(3,round(o.d/.24))
     cube(at,0,-h*.42,0,o.w,h*.3,o.d,YELLOW[1],crumb(),.05)
     soft(at,0,0,0,o.w-.3,h-.02,o.d-.3,YELLOW[2],candy(),.16)
     for(let i=0;i<n;i++)for(const k of [-1,1])add(crumb(),new T.CylinderGeometry(.05,.05,.2,8).rotateX(PI/2),at.clone().multiply(shift((i+.5)*o.w/n-o.w/2,-h*.42,k*(o.d/2-.1))),YELLOW[0])
     for(let i=0;i<m;i++)for(const k of [-1,1])add(crumb(),new T.CylinderGeometry(.05,.05,.2,8).rotateZ(PI/2),at.clone().multiply(shift(k*(o.w/2-.1),-h*.42,(i+.5)*o.d/m-o.d/2)),YELLOW[0])
     for(let i=0;i<5;i++)hole(at,(rand()-.5)*(o.w-.8),.006,(rand()-.5)*(o.d-.7),.05+rand()*.03,0x7d9a45,{long:1.6})
   },
   // Breadsticks side by side, baked unevenly, with sesame.
   grissini(o,at){
     const n=max(2,round(o.d/.34)),s=o.d/n
     for(let i=0;i<n;i++){
       const z=(i+.5)*s-o.d/2,r=o.thick/2,x=(rand()-.5)*.12,color=tone([0xd9994e,0xe0a75c,0xcd8a40])
       add(crumb(),mergeVertices(new T.CapsuleGeometry(r,o.w-2*r-.1,6,14).rotateZ(PI/2).scale(1,1,s*.96/(2*r))),at.clone().multiply(shift(x,-r,z)),color)
       for(let k=0;k<9;k++)add(painted(),new T.SphereGeometry(.035,6,5).scale(1.7,.5,1),at.clone().multiply(shift((rand()-.5)*(o.w-.5),-.012,z+(rand()-.5)*s*.4)),0xf8ecc9)
     }
   },
   // A block broken off the wheel: grainy inside, dark rind on the outer side.
   parmesan(o,at){
     const k=(o.at??0)&&o.tint%2?1:-1
     soft(at,0,0,0,o.w,o.thick,o.d,tone([0xf0d28a,0xecca7c,0xf4da9a]),crumb(),.1)
     cube(at,k*(o.w/2-.07),.004,0,.16,o.thick+.01,o.d-.02,0xb9782f,painted(),.04)
     for(let i=0;i<16;i++)add(painted(),new T.SphereGeometry(.03+rand()*.03,6,5).scale(1.4,.35,1),at.clone().multiply(shift((rand()-.5)*(o.w-.5),.002,(rand()-.5)*(o.d-.2))),0xfff3cd)
   },
   // A young cheese cut into a ramp, in red wax.
   gouda(o,at){
     const h=max(.5,o.thick),c=board(o.w,o.d,h,++cheeses,(isLean()?2.1:1.55)*(o.d>14?.075:.06)),g=new T.BufferGeometry();for(const [k,a,n] of [['position',c.pos,3],['normal',c.nor,3],['color',c.color,3],['finish',c.gloss.flatMap(q=>[CHEESE+min(1.9,q)*.49,1.5]),2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(c.index);g.userData.dressed=true;add(foodMaterials().food,g,at.clone())
     const spots=[];for(let i=0;i<o.w*o.d*2&&spots.length<o.w*o.d*.42;i++){const r=.09+rand()*.2,x=(rand()-.5)*(o.w-.9),z=(rand()-.5)*(o.d-.9);if(spots.every(p=>hypot(p[0]-x,p[1]-z)>p[2]+r+.16)){spots.push([x,z,r])}}
   },
   // The paddle that puts a pizza into the oven: pale wood, scorched at the rim.
   peel(o,at){
     const n=max(3,round(o.w/.62)),s=o.w/n
     for(let i=0;i<n;i++)cube(at,(i+.5)*s-o.w/2,-rand()*.006,0,s-.02,.2,o.d-.05,tone([0xe6b878,0xdcab68,0xecc48a]),wood(),.02)
     for(const e of [-1,1]){cube(at,0,.008,e*(o.d/2-.16),o.w-.02,.21,.34,0x9a6134,wood(),.03);cube(at,0,-.2,e*(o.d/2-1.4),o.w-.2,.1,.36,0xb97c42,wood(),.02)}
     for(let i=0;i<26;i++){const r=.05+rand()*.16;hole(at,(rand()-.5)*(o.w-.5),.008,(rand()-.5)*(o.d-.9),r,0xfbf3e2,{long:1+rand()})}
   },
   // Two little coffee pots with eight sides; the lid is where the wheels go.
   moka(o,at){
     cube(at,0,0,0,o.w,.16,o.d-.06,0xd5dade,steel(),.06)
     for(const u of [-1,1]){
       const x=u*o.w*.25,R=min(o.w*.22,(o.d-.1)/2),here=at.clone().multiply(shift(x,0,0)),part=(r0,r1,y0,y1,color,m=steel())=>add(m,new T.CylinderGeometry(r1,r0,y1-y0,8).rotateY(PI/8).translate(0,(y0+y1)/2,0),here,color)
       part(R*.8,R,-.62,-.16,0xc3c9ce);part(R*.84,R*.84,-.72,-.62,0x2d3034,painted());part(R*1.02,R*.8,-1.35,-.72,0xc9cfd4)
       add(painted(),new T.CylinderGeometry(.17,.17,.02,20).translate(0,.012,0),here,0x22252a);add(painted(),new T.TorusGeometry(.3,.025,8,28).rotateX(PI/2).translate(0,.006,0),here,0x8f979d)
       cube(at,u*(o.w/2+.1),-.22,0,.3,.14,.3,0x1f2226,painted(),.05);cube(at,u*(o.w/2+.2),-.22,0,.14,.62,.3,0x1f2226,painted(),.05)
     }
   },
   // Fresh mozzarella: white, wet and soft at every edge.
   mozzarella(o,at){
     soft(at,0,0,0,o.w,o.thick,o.d,0xfdf8ec,candy(),.3)
     for(const [x,z] of [[-.28,.22],[.3,-.26]]){
       for(let i=0;i<2;i++)add(candy(),new T.SphereGeometry(.34,14,8).scale(.6,.08,1.1).rotateY(x*4+i*1.9),at.clone().multiply(shift(x*o.w+i*.2,.01,z*o.d)),i?0x4f9a3c:0x3f8432)
     }
   },
   // Salted crackers, pricked in rows.
   cracker(o,at){
     const n=max(2,round(o.w/.95)),s=o.w/n
     for(let i=0;i<n;i++){
       const x=(i+.5)*s-o.w/2
       soft(at,x,0,0,s-.03,.2,o.d,tone([0xe2aa5a,0xd89c4a,0xeab769]),crumb(),.07)
       for(const a of [-1,0,1])for(const b of [-1,0,1])hole(at,x+a*s*.27,.008,b*o.d*.29,.045,0x9a6226)
       for(let k=0;k<5;k++)add(painted(),new T.BoxGeometry(.045,.03,.045).rotateY(rand()*3),at.clone().multiply(shift(x+(rand()-.5)*(s-.25),.008,(rand()-.5)*(o.d-.25))),0xffffff)
     }
     cube(at,0,-.2,0,o.w-.3,max(.12,o.thick-.2),o.d-.2,0xb97c42,wood(),.02)
   }
 }
 // Sheets: [what is drawn over the surface the tires feel].
 const sheets={
   lasagna(o,at,lift){
     const half=o.w/2,V=ceil(o.d*5)
     add(candy(),curved(at,[-half+.24,half-.24],[-o.d/2,o.d/2],8,V,.2,(u,t)=>[u*.2,t*.2]),null,YELLOW[0])
     // Its frilled edges.
     for(const k of [-1,1])add(candy(),curved((u,t)=>{const p=at(u,t),e=clamp((abs(u)-half+.3)/.3);p[1]+=.05*e*sin(t*7.5+k)+.012;return p},[k>0?half-.3:-half,k>0?half:-half+.3],[-o.d/2,o.d/2],4,V*2,.2,(u,t)=>[u*.2,t*.2]),null,YELLOW[2])
     for(const u of [-.66,0,.66])add(candy(),curved(lift(.012),[u-.05,u+.05],[-o.d/2+.1,o.d/2-.1],1,V,.03,(a,b)=>[a,b*.2]),null,0xdfa93a)
   },
   tagliatelle(o,at,lift){
     const n=7,s=o.w/n,V=ceil(o.d*4)
     for(let i=0;i<n;i++){const u=i*s-o.w/2;add(candy(),curved(lift(-rand()*.014),[u+.018,u+s-.018],[-o.d/2,o.d/2],2,V,.18,(a,b)=>[a*.2,b*.2]),null,YELLOW[(i*2+1)%3])}
     // A leaf of basil here and there.
     for(let i=0;i<5;i++){const t=(i+.5)*o.d/5-o.d/2+(rand()-.5),u=(rand()-.5)*(o.w-1.2);add(candy(),curved((a,b)=>{const p=at(u+a*max(0,1-(b/.36)**2)**.6,t+b);p[1]+=.025;return p},[-.2,.2],[-.36,.36],2,6,.012,(a,b)=>[a,b]),null,i%2?0x4f9a3c:0x3f8432)}
   },
   emmental(o,at,lift){
     const half=o.w/2
     add(candy(),curved(at,[-half,half],[-o.d/2,o.d/2],24,ceil(o.d*3),.45,(u,t)=>[u*.2,t*.2]),null,0xf6d568)
     const spots=[];for(let i=0;i<220&&spots.length<18;i++){const r=.13+rand()*.2,u=(rand()<.5?-1:1)*(.42+rand()*(half-.95)),t=(rand()-.5)*(o.d-1.4);if(spots.every(p=>hypot(p[0]-u,p[1]-t)>p[2]+r+.2)){spots.push([u,t,r])
       for(const [k,h,color] of [[1,.012,0xffeba6],[.84,.02,0xcf9630]])add(candy(),curved((a,b)=>{const c=b*2*PI,p=at(u+a*r*k*cos(c),t+a*r*k*sin(c));p[1]+=h;return p},[0,1],[0,1],2,18,.004,(x,y)=>[x,y]),null,color)}}
   }
 }
 const bars={
   // One big tube of pasta: ridged round about, open at both ends.
   rigatoni(o,at){
     const n=60,r=o.r,L=o.length,s=new T.Shape(),h=new T.Path()
     for(let i=0;i<=n*2;i++){const a=i/n*PI,R=r-.025+.025*cos(a*20);s[i?'lineTo':'moveTo'](R*cos(a),R*sin(a))}
     h.absarc(0,0,r*.72,0,2*PI,true);s.holes.push(h)
     const g=new T.ExtrudeGeometry(s,{depth:L-.06,bevelEnabled:true,bevelSize:.02,bevelThickness:.03,bevelSegments:1,curveSegments:36,steps:1}).translate(0,0,-L/2+.03).rotateY(PI/2)
     g.setIndex([...Array(g.attributes.position.count).keys()]);add(candy(),g,at,YELLOW[o.tint%3])
   }
 }
 const clamp=x=>max(0,min(1,x))
 return {drawn,sheets,bars}
}
