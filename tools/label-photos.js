// Product photographs for the made-up packaging in label-art.js, rendered from
// the game's own scans (Poly Haven, CC0) and simple shapes. Runs in a browser.
import * as T from 'three'
import {RoundedBoxGeometry} from '/ridgeline/app/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {PI,sin,cos,hypot,sqrt}=Math,app='/ridgeline/app/'
let seed=7
const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const standard=(color,roughness=.5,more={})=>new T.MeshPhysicalMaterial({color,roughness,...more})
async function scans(set){
 const map=await new T.TextureLoader().loadAsync(app+`scan-${set}-color.webp`),b=await(await fetch(app+`scans-${set}.bin`)).arrayBuffer()
 map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8
 const n=new DataView(b).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),at=4+n,skin=standard(0xffffff,.45,{map})
 return (id,size,x=0,y=0,z=0,turn=0,tip=0)=>{
   const m=head[id],P=new Int16Array(b,at+m.p,m.vertices*3),N=new Int8Array(b,at+m.n,m.vertices*3),U=new Uint16Array(b,at+m.u,m.vertices*2),g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(Float32Array.from(P,(v,i)=>v/32767*m.size[i%3]),3))
   g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(N,v=>v/127),3))
   g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(U,v=>v/65535),2))
   g.setIndex(new T.BufferAttribute(new Uint16Array(b,at+m.i,m.indices),1));g.center()
   const o=new T.Mesh(g,skin);g.computeBoundingBox();const s=g.boundingBox.getSize(new T.Vector3()),k=size/Math.max(s.x,s.y,s.z)
   o.scale.setScalar(k);o.rotation.set(tip,turn,0,'YXZ');o.updateMatrixWorld();const low=new T.Box3().setFromObject(o,true).min.y
   o.position.set(x,y-low,z);return o
 }
}
// Baked brown with darker blisters and flecks of seed.
const baked=(a,b,flecks)=>{
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,512,512)
 for(let i=0;i<150;i++){const u=rand()*512,v=rand()*512,r=10+rand()*46,g=x.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,b+'70');g.addColorStop(1,b+'00');x.fillStyle=g;x.fillRect(u-r,v-r,2*r,2*r)}
 for(let i=0;i<900;i++){x.fillStyle=flecks[i%flecks.length];x.globalAlpha=.7;x.beginPath();x.ellipse(rand()*512,rand()*512,1+rand()*3,1+rand()*2,rand()*3,0,7);x.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
export async function takePhotos(){
 const kitchen=await scans('kitchen'),larder=await scans('larder'),pantry=await scans('pantry')
 const gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=.96
 // A light tent: bright panels above and beside, a warm floor.
 const tent=new T.Scene();tent.background=new T.Color(.42,.42,.44)
 for(const [x,y,z,w,h,k] of [[0,6,0,6,6,5],[-6,3,2,4,5,3],[6,2,3,3,5,2],[0,2,-7,8,3,1.4]]){const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k,k),side:T.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);tent.add(p)}
 const light=new T.PMREMGenerator(gl).fromScene(tent,.03).texture
 const photos={}
 function shoot(name,w,h,things,{from=[0,2.6,6],at=[0,.8,0],lens=30}={}){
   const s=new T.Scene();s.environment=light;s.environmentIntensity=.8
   const sun=new T.DirectionalLight(0xfff2dd,2.6);sun.position.set(-4,8,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=9;Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5});sun.shadow.normalBias=.03;s.add(sun)
   const floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.34}));floor.rotation.x=-PI/2;floor.receiveShadow=true;s.add(floor)
   for(const o of things.flat(9))if(o){s.add(o);o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})}
   const eye=new T.PerspectiveCamera(lens,w/h,.1,60);eye.position.set(...from);eye.lookAt(...at)
   gl.setSize(w,h);gl.render(s,eye)
   const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(gl.domElement,0,0);photos[name]=c
 }
 const mesh=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');return o}
 const lathe=(points,m,...at)=>mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),64),m,...at)
 const lumpy=(g,k,f=3)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+k*(sin(x*f+y*2)+sin(y*f*1.3+z*3)+sin(z*f*1.1+x*2.3))/3;p.setXYZ(i,x*n,y*n,z*n)}g.computeVertexNormals();return g}
 const china=color=>standard(color,.14,{clearcoat:1,clearcoatRoughness:.08,side:T.DoubleSide})
 const bowl=(color,r=2.1,h=1.35)=>lathe([[0,.06],[r*.42,.06],[r*.45,0],[r*.5,.06],[r*.78,h*.4],[r*.96,h*.8],[r,h],[r*.96,h*1.01],[r*.9,h*.82],[r*.72,h*.44],[r*.4,.16],[0,.14]],china(color))
 const cup=(color,drink,x=0,z=0)=>{const g=new T.Group();g.add(lathe([[0,.05],[.55,.05],[.6,0],[.66,.08],[.98,.5],[1.12,1.1],[1.16,1.62],[1.12,1.64],[1.07,1.1],[.9,.5],[.5,.16],[0,.14]],china(color)),mesh(new T.TorusGeometry(.44,.11,14,40,PI*1.15),china(color),1.12,.92,0,0,0,-PI*.58),mesh(new T.CircleGeometry(1.11,48),Object.assign(drink,{envMapIntensity:.18,specularIntensity:.3,clearcoat:0}),0,1.38,0,-PI/2),lathe([[0,.02],[1.1,.03],[1.75,.2],[1.78,.24],[1.1,.09],[0,.07]],china(color)));g.position.set(x,0,z);return g}
 const oven=baked('#d99a4e','#8a4a16',['#6b3a14','#f0cf94','#3c2410']),toast=standard(0xffffff,.72,{map:oven})
 // Cereal rings with spokes, like little wheels.
 const wheel=()=>{const g=new T.Group();g.add(mesh(new T.TorusGeometry(.34,.13,12,28),toast));for(let k=0;k<3;k++)g.add(mesh(new T.CapsuleGeometry(.07,.44,4,8),toast,0,0,0,0,0,k*PI/3));return g}
 const pile=(make,n,r,y,h)=>Array.from({length:n},(_,i)=>{const o=make(i),a=i*2.4,q=r*sqrt((i+.5)/n);o.position.set(q*cos(a),y+h*(1-(q/r)**2)+.1*rand(),q*sin(a));o.rotation.set(-PI/2+rand()*1.5-.75,rand()*.9-.45,rand()*6);return o})
 const milk=mesh(new T.CircleGeometry(1.92,64),standard(0xfffaf0,.2),0,1.12,0,-PI/2)
 shoot('cereal',1100,900,[bowl(0x2f7f8c),milk,pile(wheel,64,1.72,1.16,.55),pile(wheel,5,.5,.2,0).map((o,i)=>{o.position.set([-2.6,-2.1,2.4,2.9,2.2][i],.16,[1.2,2,1.6,.7,2.3][i]);o.rotation.x=-PI/2+.2;return o})],{from:[0,4.6,7.4],at:[0,.72,0],lens:34})
 const crispShape=new T.Shape();crispShape.moveTo(0,1.15);crispShape.quadraticCurveTo(.1,1.15,.16,1.02);crispShape.lineTo(1.05,-.6);crispShape.quadraticCurveTo(1.1,-.75,.94,-.76);crispShape.lineTo(-.94,-.76);crispShape.quadraticCurveTo(-1.1,-.75,-1.05,-.6);crispShape.lineTo(-.16,1.02);crispShape.quadraticCurveTo(-.1,1.15,0,1.15)
 const crisp=()=>{const g=new T.ExtrudeGeometry(crispShape,{depth:.08,bevelSize:.05,bevelThickness:.05,bevelSegments:3,curveSegments:10}),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){uv.setXY(i,p.getX(i)*.42+.5,p.getY(i)*.42+.5);p.setZ(i,p.getZ(i)+.09*sin(p.getX(i)*2.6)*cos(p.getY(i)*2.2))}g.computeVertexNormals();return new T.Mesh(g,standard(0xffffff,.7,{map:baked('#dfa04c','#a4481a',['#8c2f16','#f4d9a0','#44602a'])}))}
 const pepper=(color,x,z,turn,s=1)=>{const g=new T.Group(),body=new T.SphereGeometry(1,64,48),p=body.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i),r=hypot(p.getX(i),p.getZ(i)),k=(1+.13*Math.abs(cos(a*2))-.06)*(1-.16*(y<0?-y:0));p.setXYZ(i,cos(a)*r*k*.86,y*(1.02-.34*(1-r)*(y>0?1:.3)),sin(a)*r*k*.86)}body.computeVertexNormals();g.add(mesh(body,standard(color,.16,{clearcoat:1}),0,0,0),mesh(new T.CylinderGeometry(.09,.17,.55,10),standard(0x5d8a34,.6),0,.92,0,0,0,.2));g.scale.setScalar(s);g.position.set(x,s*.95,z);g.rotation.y=turn;return g}
 shoot('crisps',1100,900,[[[-1.5,.95,.1,.25,.3],[1.2,1,-.4,-.35,-.25],[-.1,1.5,-.9,.1,.05],[.1,.86,.7,.05,-.12]].map(([x,y,z,ry,rz])=>{const o=crisp();o.position.set(x,y,z);o.rotation.set(-.32,ry,rz);o.scale.setScalar(1.12);return o}),pepper(0xc8160c,-2.5,-.2,.4,.72),pepper(0xe8920c,2.55,-.1,1.2,.66)],{from:[0,2.6,8],at:[0,1.05,0],lens:34})
 shoot('cake',1100,900,[larder('carrotcake',5,0,.12,0,.5),lathe([[0,.05],[2.6,.05],[3.2,.24],[3.24,.3],[2.6,.13],[0,.12]],china(0xf4efe4))],{from:[0,4.2,9.4],at:[0,.9,0],lens:38})
 shoot('fruit',1400,900,[kitchen('apple',2,-2.3,0,-.5,.4),pantry('orange',2,-.5,0,-1),kitchen('lemon',1.9,1.4,0,-.4,.5),kitchen('lime',1.4,2.9,0,.3,1),larder('pomegranate',1.8,.3,0,.7,.6),larder('kiwi',1.3,-1.3,0,1.2,.6),kitchen('lime',1.1,1.9,0,1.3,2.2)],{from:[0,2.3,8],at:[0,.85,0],lens:32})
 const petal=new T.SphereGeometry(1,20,14);petal.scale(.34,.06,.62);petal.translate(0,0,.6)
 const blossom=(x,y,z,s,tip=.3)=>{const g=new T.Group();for(let k=0;k<5;k++){const o=mesh(petal,standard(0xfffdf6,.5,{sheen:1}));o.rotation.set(-.3,k*PI*.4,0,'YXZ');g.add(o)}g.add(mesh(new T.SphereGeometry(.15,12,10),standard(0xf2c230,.6),0,.08,0));g.scale.setScalar(s);g.position.set(x,y,z);g.rotation.set(tip,.4,0);return g}
 const leaf=(x,z,turn,s=1,color=0x4f8a2a)=>{const g=new T.SphereGeometry(1,24,12);g.scale(.42,.04,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const v=p.getZ(i);p.setX(i,p.getX(i)*(1-.35*v));p.setY(i,p.getY(i)+.16*v*v+.1*Math.abs(p.getX(i)))}g.computeVertexNormals();const o=mesh(g,standard(color,.45),x,.08,z,0,turn);o.scale.setScalar(s);return o}
 shoot('tea',1000,900,[cup(0xfdfbf4,standard(0xb9a52a,.05,{clearcoat:1})),leaf(-1.9,.9,.9,1.1),leaf(-2.3,.2,1.7,.9),leaf(1.9,1.3,-.9,1),blossom(-1.5,.3,1.6,.85),blossom(1.5,.25,1.8,.62,.5),blossom(.2,1.42,.1,.5,.1)],{from:[0,3.2,7.4],at:[0,.75,0],lens:36})
 const mallow=standard(0xfff6ee,.7)
 shoot('cocoa',1000,900,[cup(0xc93a2b,standard(0x5a2f18,.22)),[[-.35,.2],[.25,.35],[.1,-.3],[-.4,-.4],[.55,-.1],[-.1,.7]].map(([x,z],i)=>mesh(new RoundedBoxGeometry(.36,.3,.36,4,.09),mallow,x,1.46,z,i*.13,i*1.3,.1)),[[-2.1,1.1],[-1.7,1.7],[2,1.5]].map(([x,z],i)=>mesh(new RoundedBoxGeometry(.52,.24,.52,3,.05),standard(0x3f1f10,.3,{clearcoat:.6}),x,.13,z,0,i))],{from:[0,3.3,6.6],at:[0,.75,0],lens:34})
 shoot('coffee',1000,900,[cup(0xf6f1e6,standard(0x2a130a,.08,{clearcoat:1})),Array.from({length:26},(_,i)=>{const a=i*2.4,r=1.9+.55*rand(),o=lathe([[0,-.2],[.09,-.17],[.13,0],[.09,.17],[0,.2]],standard(0x3b1c0d,.3,{clearcoat:.5}),r*cos(a),.12,r*sin(a),PI/2,rand()*6,0);o.scale.set(1,1,.75);return o})],{from:[0,3.1,6.8],at:[0,.75,0],lens:34})
 const swirl=(()=>{const pts=Array.from({length:90},(_,i)=>{const t=i/89;return new T.Vector3(sin(t*PI*5)*.62*(1-t*.86),t*.8,cos(t*PI*5)*.62*(1-t*.86))});return new T.TubeGeometry(new T.CatmullRomCurve3(pts),180,.26,12)})()
 const cake=(x,z,turn,s=1,ice=0xfff4e6)=>{const g=new T.Group(),paper=new T.CylinderGeometry(.98,.72,1,72,1,true),p=paper.attributes.position;for(let i=0;i<p.count;i++){const k=1+.035*(i%2?1:-1);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}paper.computeVertexNormals();g.add(mesh(paper,standard(0x4a2413,.7,{side:T.DoubleSide}),0,.5,0),mesh(lumpy(new T.SphereGeometry(1.02,40,24,0,7,0,PI/2),.03,7).scale(1,.42,1),standard(0x35180b,.85),0,.96,0),mesh(swirl,standard(ice,.42),0,1.42,0));for(let i=0;i<16;i++){const a=i*2.4,t=(i+1)/17;g.add(mesh(new T.CapsuleGeometry(.03,.13,3,6),standard([0xd83a2c,0xf5b52a,0x2f8f9c][i%3],.35),cos(a)*.8*(1-t*.75),1.62+t*.72,sin(a)*.8*(1-t*.75),rand()*3,rand()*3,0))}g.scale.setScalar(s);g.position.set(x,0,z);g.rotation.y=turn;return g}
 shoot('cupcakes',1400,900,[cake(-1.75,.2,.3),cake(1.8,.1,1.4,1,0x4b2412),cake(0,1.1,2.4,1.08),cake(.1,-1.6,.9,.98,0xf2a7b4)],{from:[0,3.1,8.2],at:[0,1,0],lens:32})
 const ring=(x,z,color,s=1,y=0,tip=0)=>{const g=new T.Group(),dough=mesh(new T.TorusGeometry(.92,.48,28,72),standard(0xcf8a3c,.62),0,0,0,PI/2),top=new T.TorusGeometry(.92,.5,28,120),p=top.attributes.position,n=[];for(let i=0;i<p.count;i++){const a=Math.atan2(p.getY(i),p.getX(i)),h=-p.getZ(i),edge=.02+.07*sin(a*5)+.05*sin(a*9+1);if(h<edge){const r=hypot(p.getX(i),p.getY(i)),d=r-.92,k=.8;p.setXYZ(i,cos(a)*(.92+d*k),sin(a)*(.92+d*k),p.getZ(i)*k)}n.push(0)}top.computeVertexNormals();g.add(dough,mesh(top,standard(color,.2,{clearcoat:.8}),0,.03,0,PI/2));for(let i=0;i<46;i++){const a=rand()*7,b=(rand()-.5)*1.7;g.add(mesh(new T.CapsuleGeometry(.026,.12,3,6),standard([0xffffff,0xf5b52a,0x2f8f9c,0xe0452f][i%4],.35),cos(a)*(.92+sin(b)*.51),.03+cos(b)*.51,sin(a)*(.92+sin(b)*.51),PI/2,rand()*6,0))}g.scale.setScalar(s);g.position.set(x,.48*s+y,z);g.rotation.set(tip,0,0);return g}
 shoot('doughnuts',1500,800,[ring(-2.1,0,0xf08aa4),ring(.05,.5,0x4a2211,1.05),ring(2.2,0,0xfbf4e8),ring(-1,-1.7,0xfbf4e8,.95),ring(1.2,-1.7,0xf08aa4,.95)],{from:[0,4.2,7.2],at:[0,.4,-.2],lens:30})
 const choc=standard(0x3a1a0c,.2,{clearcoat:.9})
 shoot('raisins',1400,700,[Array.from({length:44},(_,i)=>{const a=i*2.4,r=2.5*sqrt((i+.5)/44),o=mesh(lumpy(new T.SphereGeometry(.36,24,18),.16,8),choc,r*cos(a)*1.3,.3+.8*(1-r/2.5)*(i%2),r*sin(a)*.8,rand()*3,rand()*6,0);o.scale.set(1.15,.85,.9);return o}),[[-1.6,1.9],[1.4,2.1],[2.9,1.5]].map(([x,z],i)=>mesh(lumpy(new T.SphereGeometry(.3,24,18),.3,12),standard(0x5a2a2a,.6),x,.24,z,0,i))],{from:[0,3.2,7.6],at:[0,.4,.1],lens:32})
 const tomato=(x,z,s,turn=0)=>{const g=new T.Group(),b=new T.SphereGeometry(1,64,40),p=b.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i),r=hypot(p.getX(i),p.getZ(i)),k=1+.035*cos(a*5)*(y>0?1:.4);p.setXYZ(i,p.getX(i)*k,y*.84-(y>0?.2*Math.exp(-r*r*9):0),p.getZ(i)*k)}b.computeVertexNormals();g.add(mesh(b,standard(0xd41e0e,.14,{clearcoat:1})));for(let k=0;k<6;k++){const l=new T.SphereGeometry(1,12,8);l.scale(.09,.03,.34);l.translate(0,0,.32);g.add(mesh(l,standard(0x4c7f2a,.6),0,.68,0,.16,k*PI/3,0))}g.add(mesh(new T.CylinderGeometry(.05,.07,.3,8),standard(0x4c7f2a,.6),0,.82,0,.2));g.scale.setScalar(s);g.position.set(x,.84*s,z);g.rotation.y=turn;return g}
 shoot('tomatoes',1000,900,[tomato(-1.15,0,1.15),tomato(1.2,-.1,1.05,.5),tomato(.1,1.3,.8,.2),leaf(-1.6,1.6,.7,.8,0x3f8a34),leaf(1.7,1.4,-.6,.75,0x3f8a34),leaf(1.2,1.8,-1.2,.6,0x3f8a34)],{from:[0,3,6.6],at:[0,.8,0],lens:36})
 const jelly=standard(0xe0162c,.06,{transmission:0,clearcoat:1,transparent:true,opacity:.84,emissive:0x7a0410,emissiveIntensity:.5})
 shoot('gelatin',1000,900,[Array.from({length:16},(_,i)=>{const a=i*2.4,r=1.7*sqrt((i+.4)/16);return mesh(new RoundedBoxGeometry(.98,.98,.98,4,.09),jelly,r*cos(a),.52+1.15*(1-r/1.7)*(i<7),r*sin(a),.3*rand(),rand()*6,.2*rand())})],{from:[0,3.6,6.4],at:[0,.8,0],lens:36})
 const loaf=(x,z,y=0,tip=0)=>mesh(new RoundedBoxGeometry(2.6,1.7,.42,5,.16),standard(0xffffff,.42,{map:baked('#e79a86','#c96a5a',['#f6c9b8','#c25c50','#f3b9a4'])}),x,.86+y,z,tip,.35)
 shoot('meat',1300,900,[kitchen('board',6.6,0,0,0,0),loaf(-.9,-.6,.25,-.08),loaf(-.6,.05,.25,-.3),loaf(-.2,.75,.14,-.62),tomato(2.2,-.3,.72),leaf(1.7,1,-.5,.8,0x4e9a34),leaf(2.3,.9,-1.2,.7,0x4e9a34),leaf(-2.4,.9,.7,.8,0x4e9a34)].map((o,i)=>{if(i)o.position.y+=.22;return o}),{from:[0,3.6,8.4],at:[0,.9,0],lens:38})
 const chili=(x,z,turn,s=1,color=0xc4140a)=>{const path=new T.CatmullRomCurve3([[-1.4,0,0],[-.6,.05,.16],[.3,0,.12],[1.1,-.02,-.25],[1.5,-.02,-.62]].map(p=>new T.Vector3(...p))),g=new T.TubeGeometry(path,60,1,18),p=g.attributes.position,c=new T.Vector3();for(let i=0;i<p.count;i++){const t=Math.floor(i/19)/60;path.getPointAt(t,c);const r=.27*Math.pow(1-t,.55)*Math.min(1,.35+t*9);p.setXYZ(i,c.x+(p.getX(i)-c.x)*r,c.y+(p.getY(i)-c.y)*r,c.z+(p.getZ(i)-c.z)*r)}g.computeVertexNormals();const o=new T.Group();o.add(mesh(g,standard(color,.14,{clearcoat:1})),mesh(new T.CylinderGeometry(.05,.13,.5,10),standard(0x4e7f2a,.6),-1.6,.02,0,0,0,PI/2));o.position.set(x,.27*s,z);o.rotation.y=turn;o.scale.setScalar(s);return o}
 shoot('chili',1200,800,[chili(-.3,-.5,.2),chili(.3,.35,-.25,1.05),chili(-.1,1.2,.5,.9,0xe07a10)],{from:[0,4,5.6],at:[0,.1,.25],lens:34})
 shoot('sugar',1000,800,[Array.from({length:12},(_,i)=>mesh(new RoundedBoxGeometry(.9,.72,.72,3,.05),standard(0xfffdf8,.85),[-1.1,0,1.1,-.55,.55,0,-1.7,1.75,.2,-.9,1,.1][i],[.36,.36,.36,1.08,1.08,1.8,.36,.36,.36,.36,.36,.36][i],[0,0,0,0,0,0,.7,.6,1.1,1.5,1.5,-.9][i],0,[.1,-.1,.2,.05,-.15,.3,.7,-.5,.5,-.3,.9,.2][i]))],{from:[0,3,6.6],at:[0,.85,.2],lens:34})
 // Drinks cans, wearing their own label.
 const can=(draw,x,z,turn,lean=0,s=1)=>{
   const c=document.createElement('canvas');c.width=1024;c.height=800;draw(c.getContext('2d'),1024,800);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
   const g=new T.Group(),metal=standard(0xd8dadd,.22,{metalness:1});g.add(mesh(new T.CylinderGeometry(1,1,3,72,1,true),standard(0xffffff,.24,{map,metalness:.35,clearcoat:.6}),0,1.8,0,0,PI),lathe([[0,.12],[.7,.02],[.78,0],[1,.3]],metal),lathe([[1,3.3],[.84,3.62],[.86,3.68],[.8,3.7],[.77,3.6],[0,3.6]],metal),mesh(new T.TorusGeometry(.17,.045,8,24),metal,0,3.66,.1,PI/2))
   g.position.set(x,0,z);g.rotation.set(0,turn,lean);g.scale.setScalar(s);return g}
 photos.can=can;photos.shoot=shoot;photos.kitchen=kitchen;photos.pantry=pantry
 return photos
}
