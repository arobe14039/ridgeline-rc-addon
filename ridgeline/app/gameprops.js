// What stands in the games room: chess pieces, dice, draughts, cards, a pinball
// corner, a cloth snake, an hourglass, a spinner and a bowling lane. Their places
// and solid shapes are in gamesroom.js, and are drawn here exactly as they stop a car.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {drawDebris} from './debris.js'
import {grain} from './surface.js'
import {layout,chess,pieces,dice,gate,decks,draught,stacks,bumpers,snake,snakePoints,hourglass,glassShape,houseOfCards,cardTents,spinner,bowling,benches,stands,crowd,loose,things} from './gamesroom.js'
const {abs,min,max,sin,cos,hypot,PI,floor,round,atan2,sqrt}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const V=T.Vector3
// A turned outline with its corners rounded off, so that light runs over them.
export function soft(points,r=.22,steps=3){
 const out=[points[0]]
 for(let i=1;i<points.length-1;i++){
   const [a,b,c]=[points[i-1],points[i],points[i+1]],p=hypot(a[0]-b[0],a[1]-b[1]),q=hypot(c[0]-b[0],c[1]-b[1]),k=min(r,p*.45),l=min(r,q*.45)
   const A=[b[0]+(a[0]-b[0])*k/p,b[1]+(a[1]-b[1])*k/p],C=[b[0]+(c[0]-b[0])*l/q,b[1]+(c[1]-b[1])*l/q]
   for(let j=0;j<=steps;j++){const t=j/steps,u=1-t;out.push([u*u*A[0]+2*u*t*b[0]+t*t*C[0],u*u*A[1]+2*u*t*b[1]+t*t*C[1]])}
 }
 out.push(points.at(-1));return out
}
export function gameProps({world,scene,kit,small,oakwood,larder,shade,moving,lamplit,heart,spade,starry,chevron,words,rail}){
 const {rand,paint,mat,add,put,box,lathe,cylinder,rod,piece,show}=kit
 const part=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o}
 const ivory=mat(0xefdfba,{roughness:.36}),ebony=mat(0x5b2b36,{roughness:.34}),gold=mat(0xe0ae48,{roughness:.32,metalness:.5}),ink=mat(0x2a1c22,{roughness:.5}),felt=mat(0x2f7a60,{roughness:.95})
 const red=mat(0xc8432f,{roughness:.4}),blue=mat(0x2f5f9c,{roughness:.4}),yellow=mat(0xe8a92e,{roughness:.42}),green=mat(0x3f8a5c,{roughness:.42}),plum=mat(0x8a4a7a,{roughness:.42}),cream=mat(0xf4e8cb,{roughness:.42})
 const colors=[red,blue,yellow,green,plum]
 const walnut=grain(mat(0x8a5430,{map:oakwood,roughness:.45}),{scale:1.2,tone:.05,bump:.003,gloss:.25}),honey=grain(mat(0xe2a562,{map:oakwood,roughness:.48}),{scale:1.1,tone:.05,bump:.002,gloss:.2})

 // ---- Chess: turned from two woods, each with a gold ring and a felt foot -------------------------
 {
   // The knight's head, seen from its side, with a mane cut in steps.
   const outline=[[-1.55,3.8],[-1.75,5.4],[-1.7,7],[-1.45,8.6],[-1,9.9],[-.55,10.5],[-.35,11.4],[.15,10.7],[.75,10.2],[1.5,9.4],[2.35,8.5],[2.6,7.9],[2.35,7.2],[1.8,7.05],[1.15,7.45],[.55,7.1],[.75,6.2],[1.25,5.2],[1.35,3.8]]
   const horse=()=>{
     const s=new T.Shape(),n=outline.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],m0=mid(outline[0],outline[1]);s.moveTo(outline[0][0],outline[0][1]);s.lineTo(...m0)
     for(let i=1;i<n-1;i++){const m=mid(outline[i],outline[i+1]);s.quadraticCurveTo(...outline[i],...m)}
     s.lineTo(...outline[n-1]);s.closePath()
     return new T.ExtrudeGeometry(s,{depth:.9,bevelEnabled:true,bevelThickness:.42,bevelSize:.2,bevelSegments:4,curveSegments:5}).translate(0,0,-.45).rotateY(-PI/2)
   }
   for(const {kind,dark,x,z,turn,k} of pieces){
     const m=dark?ebony:ivory,other=dark?ivory:ebony,at=(g,mm,u=0,y=0,v=0,rx=0,ry=0,rz=0)=>{g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(u,y,v));g.scale(k,k,k);add(g,mm,x,0,z,0,turn)}
     const shape=soft(kind==='pawn'?[...chess.pawn.slice(0,-5),...Array.from({length:9},(_,i)=>{const a=-PI/2*.72+i/8*PI/2*1.72;return [max(0,1.62*cos(a)),8.4+1.68*sin(a)]})]:chess[kind],.24,2)
     at(new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),30),m)
     at(new T.CylinderGeometry(2.56,2.56,.16,30),felt,0,.07);at(new T.TorusGeometry(2.36,.13,7,30),gold,0,1.12,0,PI/2)
     const top=chess[kind].at(-1)[1]
     if(kind==='rook')for(let i=0;i<6;i++){const a=i*PI/3;at(new RoundedBoxGeometry(1.15,1,.62,1,.14),m,1.6*sin(a),11,1.6*cos(a),0,a)}
     if(kind==='king'){at(new RoundedBoxGeometry(.55,2.1,.5,1,.14),gold,0,top+.8);at(new RoundedBoxGeometry(1.6,.55,.5,1,.14),gold,0,top+.95);at(new T.TorusGeometry(1.56,.16,7,28),gold,0,11.15,0,PI/2)}
     if(kind==='queen'){for(let i=0;i<9;i++){const a=i*2*PI/9;at(new T.SphereGeometry(.34,10,8),gold,1.86*sin(a),14.05,1.86*cos(a))}at(new T.TorusGeometry(1.45,.15,7,28),gold,0,10.55,0,PI/2)}
     if(kind==='bishop'){at(new RoundedBoxGeometry(.24,2,1.7,1,.08),other,0,11.7,.85,-.6);at(new T.TorusGeometry(1.32,.15,7,28),gold,0,8.75,0,PI/2)}
     if(kind==='knight'){at(horse(),m);for(const s of [-1,1]){at(new T.SphereGeometry(.24,10,8),gold,s*.84,9.1,.75);at(new T.SphereGeometry(.13,8,6),ink,s*.86,7.95,2.2);at(new T.ConeGeometry(.42,1.2,8),m,s*.42,11,-.35,-.15)}for(let i=0;i<5;i++)at(new RoundedBoxGeometry(1.1,1,.5,1,.16),other,0,5.2+i*1.2,-1.72+.08*i*i*.5,-.12-i*.05)}
     shade(x,z,7.4*k,7.4*k,.11)
   }
 }
 // ---- Dice -------------------------------------------------------------------------------------------
 const dots={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,1],[-1,1],[1,-1]],5:[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],6:[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]}
 const sides=[[0,0,0],[0,PI/2,0],[0,PI,0],[0,-PI/2,0],[-PI/2,0,0],[PI/2,0,0]]
 const die=(x,y,z,s,turn,m,pip,face=0)=>{
   const M=new T.Matrix4().makeRotationY(turn).setPosition(x,y,z),lay=(g,mm)=>put(g.applyMatrix4(M),mm)
   lay(new RoundedBoxGeometry(s,s,s,3,s*.13),m)
   sides.forEach((r,i)=>{
     const n=[1,2,6,5,3,4][(i+face)%6],R=new T.Matrix4().makeRotationFromEuler(new T.Euler(...r,'YXZ'))
     // A pip is a shallow cup: a dark disc with a lighter rim.
     for(const [u,v] of dots[n]){const w=s*(n===1?.15:.105);lay(new T.CircleGeometry(w,18).translate(u*s*.25,v*s*.25,s/2+.012).applyMatrix4(R),pip);lay(new T.RingGeometry(w*.98,w*1.16,18).translate(u*s*.25,v*s*.25,s/2+.008).applyMatrix4(R),gold)}
   })
 }
 dice.forEach(({x,z,s,turn,face},i)=>{const m=[cream,red,blue,yellow,plum,green][i%6];die(x,s/2,z,s,turn,m,m===cream?ink:cream,face);shade(x,z,s*1.7,s*1.7,.06)})
 // The start: dice piled up on both sides, and a beam with the name of the race.
 {
   const {p,x,z,turn}=layout.beside(0),long=2*9.9+3.4
   gate.posts.forEach((o,k)=>{for(let i=0;i<4;i++){const m=[red,cream,blue,yellow][(i+k*2)%4];die(o.x,(i+.5)*o.s,o.z,o.s,-turn,m,m===cream?ink:cream,i+k)}shade(o.x,o.z,6,6,.06)})
   box(walnut,x,gate.high+1.8,z,long,3.6,1.7,.3,0,turn)
   const sign=mat(0xffffff,{roughness:.5,map:small(.75,2048,300,(c,w,h)=>{
     c.fillStyle='#1f4f8a';c.fillRect(0,0,w,h);c.fillStyle='#2a62a4';for(let i=0;i<16;i++)if(i%2)c.fillRect(i*w/16,0,w/16,h)
     c.strokeStyle='#e8b04a';c.lineWidth=16;c.strokeRect(16,16,w-32,h-32);c.fillStyle='#f8ecd0';words(c,'BOARD GAME BOULEVARD',w/2,h*.53,158);c.fillStyle='#e25a3c';for(const s of [-1,1]){heart(c,w/2+s*910,h/2,52)}
   })})
   for(const s of [-1,1])add(new T.PlaneGeometry(long-1,3),sign,x+sin(turn)*s*.88,gate.high+1.8,z+cos(turn)*s*.88,0,turn+(s<0?PI:0))
   for(let i=0;i<7;i++)add(new T.SphereGeometry(.42,14,10),gold,x+cos(turn)*(i-3)*3.6,gate.high+3.75,z-sin(turn)*(i-3)*3.6)
 }
 // ---- Playing cards ------------------------------------------------------------------------------------
 const suits=[['♥','#c23a2e'],['♠','#2a2230'],['♦','#c23a2e'],['♣','#2a2230']],diamond=(c,x,y,k)=>{c.beginPath();c.moveTo(x,y-k);c.lineTo(x+k*.72,y);c.lineTo(x,y+k);c.lineTo(x-k*.72,y);c.fill()},club=(c,x,y,k)=>{for(const [u,v] of [[0,-.48],[-.5,.18],[.5,.18]]){c.beginPath();c.arc(x+u*k,y+v*k,k*.46,0,7);c.fill()}c.beginPath();c.moveTo(x-k*.4,y+k);c.lineTo(x+k*.4,y+k);c.lineTo(x+k*.1,y);c.lineTo(x-k*.1,y);c.fill()}
 const mark=[heart,spade,diamond,club]
 // Eight pictures side by side: four faces, and the backs of four packs.
 const cards=mat(0xffffff,{roughness:.42,side:T.DoubleSide,map:small(.75,2048,1024,(c,w,h)=>{
   const W=w/4,H=h/2
   for(let i=0;i<8;i++){
     const x=(i%4)*W,y=floor(i/4)*H,X=x+W/2,Y=y+H/2,s=i%4;c.fillStyle='#f8efd8';c.fillRect(x,y,W,H)
     if(i<4){
       const letter=['A','K','7','Q'][s];c.fillStyle=suits[s][1];c.font='800 96px B, sans-serif';c.textAlign='center';c.textBaseline='middle'
       for(const k of [1,-1]){c.save();c.translate(X,Y);c.rotate(k>0?0:PI);c.fillText(letter,-W*.37,-H*.36);mark[s](c,-W*.37,-H*.19,26);c.restore()}
       if(s===2)for(const [u,v] of [[-1,-1.2],[1,-1.2],[-1,0],[1,0],[-1,1.2],[1,1.2],[0,-.6]])mark[s](c,X+u*76,Y+v*110,44)
       else mark[s](c,X,Y,s?104:124)
       if(s===1||s===3){c.strokeStyle='#d8a23c';c.lineWidth=9;c.strokeRect(X-138,Y-190,276,380);c.fillStyle='#d8a23c';c.beginPath();for(const [u,v] of [[-1,.6],[-1.2,-.5],[-.5,0],[0,-.8],[.5,0],[1.2,-.5],[1,.6]])c.lineTo(X+u*56,Y-138+v*34);c.fill()}
     }else{
       c.fillStyle=['#b8392f','#2c5590','#2f7a58','#7a3f6d'][s];c.beginPath();c.roundRect(x+26,y+26,W-52,H-52,30);c.fill();c.save();c.clip();c.strokeStyle='#f8efd86a';c.lineWidth=8
       for(let k=-12;k<14;k++){c.beginPath();c.moveTo(X+k*52-H/2,y);c.lineTo(X+k*52+H/2,y+H);c.moveTo(X+k*52+H/2,y);c.lineTo(X+k*52-H/2,y+H);c.stroke()}c.restore()
       c.fillStyle='#f8efd8';c.beginPath();c.arc(X,Y,78,0,7);c.fill();c.fillStyle=['#b8392f','#2c5590','#2f7a58','#7a3f6d'][s];starry(c,X,Y,54)
     }
     c.strokeStyle='#8a6a4a60';c.lineWidth=6;c.strokeRect(x+3,y+3,W-6,H-6)
   }
 })}),edge=mat(0xffffff,{roughness:.7,map:paint(64,512,(c,w,h)=>{c.fillStyle='#f4e9d0';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=10){c.fillStyle=y%60?'#cbb898':'#a3866a';c.fillRect(0,y,w,3)}})})
 // One card of w by h around its middle, `i` in front and `j` behind.
 const cell=(g,i,flip=false)=>{const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,((i%4)+(flip?1-uv.getX(k):uv.getX(k)))/4,1-(floor(i/4)+1-uv.getY(k))/2);return g}
 const card=(M,w,h,i,j)=>{for(const [s,k] of [[1,i],[-1,j]])put(cell(new T.PlaneGeometry(w,h),k).applyMatrix4(new T.Matrix4().makeRotationY(s>0?0:PI).setPosition(0,0,s*.07)).applyMatrix4(M),cards);put(new T.BoxGeometry(w,h,.12).applyMatrix4(M),cream)}
 {
   const {x,z,wide,tall,lean,tents}=houseOfCards,M=new T.Matrix4()
   cardTents().forEach(({foot,head,y},i)=>{
     const dx=head-foot,long=hypot(dx,tall);M.makeBasis(new V(0,0,1),new V(dx/long,tall/long,0),new V(-tall/long,dx/long,0)).setPosition((foot+head)/2,y+tall/2,z);card(M.clone(),wide,long,(i*3)%4,4+floor(y/10)%4)
   })
   for(let s=1;s<tents;s++){const w=(tents-s)*lean*1.03+.6,n=tents-s;for(let i=0;i<n;i++)card(new T.Matrix4().makeBasis(new V(0,0,1),new V(1,0,0),new V(0,1,0)).setPosition(x+(i-(n-1)/2)*(2*w/n),s*(tall+.35)-.17,z),wide,2*w/n,4+s%4,(i+s)%4)}
   shade(x,z,wide*2.9,wide*1.7,.06)
 }
 {
   const {x,z,turn,p}=layout.beside(424),h=decks[0].h
   for(const [k,o] of decks.entries()){
     const n=4;for(let i=0;i<n;i++){const y=h*i/n;add(new T.BoxGeometry(o.w,h/n-.08,o.d),edge,o.x,y+h/n/2,o.z,0,o.turn);box([red,blue][(i+k)%2],o.x,y+h/n-.05,o.z,o.w-.02,.1,o.d-.02,0,0,o.turn)}
     shade(o.x,o.z,7,11,.06)
     // A band round each deck.
     for(const y of [h*.3,h*.72])box(gold,o.x,y,o.z,o.w+.08,.7,o.d+.08,.05,0,o.turn)
   }
   // The bridge: cards laid side by side over the road.
   const n=5,W=27.6/n;for(let i=0;i<n;i++){const u=(i-(n-1)/2)*W,M=new T.Matrix4().makeRotationFromEuler(new T.Euler(-PI/2,turn,0,'YXZ')).setPosition(x+cos(turn)*u,h+.22+i%2*.08,z-sin(turn)*u);card(M,W+.3,8,i%4,4+i%2)}
   for(const s of [-1,1])box(walnut,x+sin(turn)*s*3.9,h+.2,z+cos(turn)*s*3.9,27.8,.36,.3,.08,0,turn)
 }
 // ---- Draughts in stacks ----------------------------------------------------------------------------------
 const {R,H}=draught,disc=(m,x,y,z,k=1)=>{const q=[[0,H*.9],[1.1,H*.9],[1.35,H*.74],[2,H*.74],[2.25,H],[2.85,H],[R,H*.82],[R,H*.62],[R-.12,H*.5],[R,H*.38],[R,.18],[2.95,0],[0,0]];lathe(m,soft(q,.1,2).map(([a,b])=>[a*k,b*k]).reverse(),x,y,z,34)}
 for(const [x,z,n,c] of stacks){for(let i=0;i<n;i++){disc((i+c)%2?cream:red,x,i*H,z);if(i===n-1)add(starFlat(.95),gold,x,(i+.9)*H+.02,z,-PI/2)}shade(x,z,9.6,9.6,.06)}
 function starFlat(r){const s=new T.Shape();for(let i=0;i<10;i++){const a=i*PI/5,q=i%2?r*.46:r;i?s.lineTo(q*sin(a),q*cos(a)):s.moveTo(0,q)}return new T.ShapeGeometry(s)}
 // ---- Pinball bumpers: they light up and ring when somebody comes close -------------------------------------
 const rings=bumpers.map(({x,z,r,h},i)=>{
   lathe([red,yellow,blue][i],soft([[0,0],[r*.8,0],[r*.8,.4],[r*.62,.8],[r*.62,h*.55],[0,h*.55]],.12,2),x,0,z,34)
   lathe(cream,soft([[r*.62,h*.5],[r*.86,h*.56],[r,h*.74],[r,h*.82],[r*.84,h*.95],[r*.3,h],[0,h]],.16,3),x,0,z,40)
   add(starFlat(r*.62).translate(0,0,.02),[red,blue,red][i],x,h,z,-PI/2)
   const m=mat([0xff7a4a,0xffd05a,0x6ab4ff][i],{emissive:[0xff4a20,0xffa820,0x2f8cff][i],emissiveIntensity:.35,roughness:.35})
   part(new T.TorusGeometry(r*.8,.34,12,44).rotateX(PI/2),m,x,h*.42,z);shade(x,z,r*3,r*3,.06)
   return {m,x,z,r,glow:0,wait:0}
 })
 // ---- The cloth snake ------------------------------------------------------------------------------------------
 const face=(()=>{
   // The tail closes in a round tip, and the neck rounds off inside the head.
   const [T0,T1]=snakePoints,back=hypot(T1[0]-T0[0],T1[1]-T0[1]),TIP=6,tip=Array.from({length:TIP},(_,i)=>{const a=i/TIP*PI/2,q=T0[2]*1.5*cos(a)/back;return [T0[0]-(T1[0]-T0[0])*q,T0[1]-(T1[1]-T0[1])*q,max(.004,T0[2]*sin(a))]})
   const N0=snakePoints.at(-1),N1=snakePoints.at(-2),step=hypot(N0[0]-N1[0],N0[1]-N1[1]),neck=Array.from({length:TIP},(_,i)=>{const a=(i+1)/TIP*PI/2,q=N0[2]*.9*sin(a)/step;return [N0[0]+(N0[0]-N1[0])*q,N0[1]+(N0[1]-N1[1])*q,max(.004,N0[2]*cos(a))]})
   const body=[...tip,...snakePoints,...neck],n=body.length,K=18,pos=[],uv=[],idx=[]
   for(let j=0;j<n;j++){
     const i=j-TIP,[x,z,r]=body[j],a=body[max(0,j-1)],b=body[min(n-1,j+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l
     // Sewn in sections: a small waist at every seam.
     const w=r*(1-.05*max(0,cos(i/10*2*PI))**10)
     for(let k=0;k<=K;k++){const t=k/K*2*PI,o=w*cos(t);pos.push(x+nx*o,w*.85+w*.85*sin(t),z+nz*o);uv.push(k/K*2,i/20)}
   }
   for(let i=0;i<n-1;i++)for(let k=0;k<K;k++){const a=i*(K+1)+k,b=a+K+1;idx.push(a,b,a+1,a+1,b,b+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
   const cloth=grain(mat(0xffffff,{roughness:.92,side:T.DoubleSide,map:paint(512,512,(c,w,h)=>{
     c.fillStyle='#7fae4a';c.fillRect(0,0,w,h);c.fillStyle='#e8b23c';for(let i=0;i<2;i++){c.beginPath();c.moveTo(0,h*(i*.5));c.lineTo(w,h*(i*.5));c.lineTo(w,h*(i*.5+.17));c.lineTo(0,h*(i*.5+.17));c.fill()}
     c.fillStyle='#d8583a';for(let i=0;i<2;i++)for(let k=0;k<4;k++){const X=(k+.5)*w/4,Y=h*(i*.5+.33);c.beginPath();c.moveTo(X,Y-34);c.lineTo(X+40,Y);c.lineTo(X,Y+34);c.lineTo(X-40,Y);c.fill()}
     c.strokeStyle='#f6ecce90';c.lineWidth=4;c.setLineDash([14,10]);for(const y of [.02,.15,.52,.65]){c.beginPath();c.moveTo(0,h*y);c.lineTo(w,h*y);c.stroke()}
   })}),{scale:3.4,tone:.06,bump:.014,gloss:.02});cloth.map.repeat.set(1,1)
   part(g,cloth);for(let i=4;i<snakePoints.length;i+=9)shade(snakePoints[i][0],snakePoints[i][1],6,6,.055)
   // The head turns to whoever comes by and shows its tongue.
   const [x,z]=snakePoints.at(-1),head=new T.Group(),skin=mat(0x7fae4a,{roughness:.9}),eye=mat(0xf8efd8,{roughness:.3}),lid=mat(0x6a963c,{roughness:.9});head.position.set(x+.4,0,z+2.2);scene.add(head)
   const on=(g,m,a,b,c)=>{const o=new T.Mesh(g,m);o.position.set(a,b,c);o.castShadow=o.receiveShadow=true;head.add(o);return o}
   on(new T.SphereGeometry(2.2,30,20).scale(1,.82,1.04),skin,0,1.84,0);on(new T.SphereGeometry(1.5,24,14).scale(1.05,.55,.8),mat(0xe8b23c,{roughness:.9}),0,1.25,1.0)
   for(const s of [-1,1]){on(new T.SphereGeometry(.72,18,14),eye,s*.95,2.95,.85);on(new T.SphereGeometry(.36,14,10),ink,s*1.02,3.05,1.38);on(new T.SphereGeometry(.11,8,6),ink,s*.42,1.7,2.12)}
   const lids=[-1,1].map(s=>on(new T.SphereGeometry(.79,18,10,0,2*PI,0,PI*.5),lid,s*.95,2.95,.85))
   const tongue=on((()=>{const s=new T.Shape();s.moveTo(-.2,0);s.lineTo(-.2,1.5);s.lineTo(-.62,2.3);s.lineTo(0,1.8);s.lineTo(.62,2.3);s.lineTo(.2,1.5);s.lineTo(.2,0);return new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false}).rotateX(PI/2)})(),red,0,1.2,1.7)
   shade(x+.4,z+2.4,7,7,.055)
   return {head,lids,tongue,awake:0,aim:0}
 })()
 // ---- Hourglass ------------------------------------------------------------------------------------------------------
 const sand=(()=>{
   const {x,z,r}=hourglass
   for(const [y,k] of [[0,1],[21,-1]])lathe(walnut,soft([[0,0],[r,0],[r,.7],[r-.35,1],[r-.35,1.3],[r-.8,2],[0,2]],.16,3),x,k>0?y:y,z,44)
   for(let i=0;i<4;i++){const a=PI/4+i*PI/2;lathe(honey,soft([[.3,2],[.5,2.3],[.55,3.4],[.34,4.2],[.34,9.4],[.55,10.4],[.55,12.6],[.34,13.6],[.34,18.8],[.55,19.6],[.5,20.7],[.3,21]],.2,2),x+5.4*cos(a),0,z+5.4*sin(a),14)}
   for(const y of [2.1,20.9])add(new T.TorusGeometry(5.1,.24,8,40),gold,x,y,z,PI/2);add(new T.TorusGeometry(1.12,.3,8,24),gold,x,11.5,z,PI/2)
   const shape=soft(glassShape,1.4,6),pane=new T.MeshStandardMaterial({color:0xdff0f4,transparent:true,opacity:.2,roughness:.06,metalness:.1,depthWrite:false,side:T.DoubleSide,envMapIntensity:2.4})
   const o=part(new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),44),pane,x,0,z);o.castShadow=false;o.renderOrder=2;shade(x,z,r*3,r*3,.06)
   const wide=y=>{for(let i=1;i<shape.length;i++)if(y<=shape[i][1]){const [a,b]=[shape[i-1],shape[i]];return a[0]+(b[0]-a[0])*clamp((y-a[1])/(b[1]-a[1]))}return shape.at(-1)[0]}
   const grains=mat(0xe8b860,{roughness:.95}),K=12
   const pile=()=>{const g=new T.LatheGeometry(Array.from({length:K},(_,i)=>new T.Vector2(1,i)),30);const m=part(g,grains,x,0,z);m.castShadow=false;m.frustumCulled=false;return m}
   const lower=pile(),upper=pile(),stream=part(new T.CylinderGeometry(.13,.16,1,8),grains,x,0,z)
   const form=(o,y0,y1,dome)=>{
     const P=o.geometry.attributes.position,rows=[]
     for(let i=0;i<K-3;i++){const y=y0+(y1-y0)*i/(K-4);rows.push([wide(y)*.955,y])}
     const e=rows.at(-1)[0];rows.push([e*.6,y1+dome*.45],[e*.25,y1+dome*.85],[0,y1+dome])
     for(let i=0;i<P.count;i++){const a=floor(i/K)/30*2*PI,[q,y]=rows[i%K];P.setXYZ(i,q*sin(a),y,q*cos(a))}
     P.needsUpdate=true;o.geometry.computeVertexNormals()
   }
   let last=-1
   return (t,px,pz)=>{
     if(hypot(px-x,pz-z)>170||abs(t-last)<.09)return;last=t
     // Fifty seconds down, then it runs back up within two.
     const c=t%52,k=c<50?c/50:1-ease((c-50)/2),low=2.05+5.2*sqrt(k)+.02,high=12.1+7*(1-k)**.62
     form(lower,2.05,low,1.1*min(1,k*8));form(upper,11.7,max(11.75,high),-1.1*min(1,(1-k)*6));upper.visible=k<.995
     const y0=low+.5,y1=11.8;stream.visible=k<.99;stream.scale.y=y1-y0;stream.position.y=(y0+y1)/2
   }
 })()
 // ---- The spinner: a wheel of eight answers under a big arrow ---------------------------------------------------------------
 const arrow=(()=>{
   const {x,z,r,arrow:y}=spinner
   lathe(walnut,soft([[0,0],[r,0],[r,.18],[r-.25,.3],[0,.3]],.08,2),x,0,z,72)
   const dial=lamplit(grain(mat(0xffffff,{roughness:.55,map:small(.66,1536,1536,(c,w)=>{
     const m=w/2,tone=['#c8432f','#f2e4c0','#2f5f9c','#e2a02c','#f2e4c0','#3f8a5c','#8a4a7a','#f2e4c0'];c.fillStyle='#4a2a1c';c.fillRect(0,0,w,w)
     for(let i=0;i<8;i++){
       const a=i*PI/4;c.fillStyle=tone[i];c.beginPath();c.moveTo(m,m);c.arc(m,m,m*.95,a,a+PI/4);c.fill();c.strokeStyle='#4a2a1c';c.lineWidth=12;c.stroke()
       c.save();c.translate(m,m);c.rotate(a+PI/8+PI/2);c.fillStyle=tone[i]==='#f2e4c0'?'#7a2f3a':'#f8ecd0';const Y=-m*.64
       if(i===0)words(c,'x2',0,Y,190);else if(i===1)starry(c,0,Y,118);else if(i===2){chevron(c,0,Y-50,84);chevron(c,0,Y+50,84)}else if(i===3)words(c,'?',0,Y,240);else if(i===4)heart(c,0,Y,104);else if(i===5)words(c,'GO',0,Y,170);else if(i===6)starry(c,0,Y,112,8);else spade(c,0,Y,112)
       c.restore()
     }
     c.fillStyle='#e8b04a';for(let i=0;i<48;i++){const a=i*PI/24;c.beginPath();c.arc(m+m*.975*cos(a),m+m*.975*sin(a),i%6?8:16,0,7);c.fill()}
   })}),{scale:1.4,tone:.03,bump:.002,gloss:.2}))
   show(new T.CircleGeometry(r-.3,72).rotateX(-PI/2).translate(x,.315,z),dial,{cut:false})
   lathe(gold,soft([[0,0],[1.5,0],[1.5,.6],[1.1,1.2],[.8,2],[.8,5.4],[1.3,6.2],[1.3,y-.6],[0,y-.6]],.2,3),x,.3,z,30);shade(x,z,6,6,.34)
   const L=15.4,s=new T.Shape([[-9.6,-1.5],[-7.4,0],[-9.6,1.5],[-4,1.15],[-2.2,2.1],[2.2,2.1],[4,1],[L-4.4,.85],[L-4.8,2.6],[L,0],[L-4.8,-2.6],[L-4.4,-.85],[4,-1],[2.2,-2.1],[-2.2,-2.1],[-4,-1.15]].map(p=>new T.Vector2(...p)))
   const g=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelThickness:.16,bevelSize:.16,bevelSegments:3}).rotateX(-PI/2),o=part(g,red,x,y-.35,z)
   const cap=new T.Mesh(new T.LatheGeometry(soft([[0,-.9],[1.5,-.9],[1.5,.7],[1.2,1.1],[.5,1.5],[0,1.6]],.2,3).map(p=>new T.Vector2(...p)),28),gold);cap.position.y=.5;o.add(cap)
   // Every fourteen seconds somebody flicks it.
   let from=0
   return t=>{const n=floor(t/14),stop=k=>k*(2*PI*4)+(k*k*37%8+.5)*PI/4,k=clamp((t-n*14)/9);o.rotation.y=stop(n)+(stop(n+1)-stop(n))*(1-(1-k)**3.2)+(k>=1?.02*sin(t*9)*max(0,1-(t-n*14-9)*1.4):0)}
 })()
 // ---- Bowling --------------------------------------------------------------------------------------------------------------------
 {
   const {x,z0,z1,half}=bowling,lane=lamplit(grain(mat(0xffffff,{roughness:.24,map:small(.75,1024,2048,(c,w,h)=>{
     const n=14;for(let i=0;i<n;i++){c.fillStyle=['#e8b878','#dda968','#efc48a','#e2b070'][i*5%4];c.fillRect(i*w/n,0,w/n+1,h);c.strokeStyle='#8a562c30';c.lineWidth=4;for(let k=0;k<3;k++){c.beginPath();c.moveTo((i+.25+k*.25)*w/n,0);c.bezierCurveTo((i+.2+k*.25)*w/n,h*.3,(i+.32+k*.25)*w/n,h*.7,(i+.25+k*.25)*w/n,h);c.stroke()}c.fillStyle='#7a4a2440';c.fillRect(i*w/n-1,0,3,h)}
     // The arrows, the dots and the foul line.
     c.fillStyle='#b5372b';for(let i=-3;i<=3;i++){const X=w/2+i*w*.12,Y=h*(.62+abs(i)*.028);c.beginPath();c.moveTo(X,Y-56);c.lineTo(X+22,Y+26);c.lineTo(X,Y+10);c.lineTo(X-22,Y+26);c.fill()}
     c.fillStyle='#2a1c22';for(let i=-4;i<=4;i++)if(i){c.beginPath();c.arc(w/2+i*w*.09,h*.8,11,0,7);c.fill()}c.fillStyle='#2a1c22';c.fillRect(0,h*.88,w,16)
     c.fillStyle='#00000018';for(let r=0;r<4;r++)for(let i=0;i<=r;i++){c.beginPath();c.arc(w/2+(i-r/2)*w*.2,h*(.215-r*.032),20,0,7);c.fill()}
   })}),{scale:1.1,tone:.03,bump:.001,gloss:.15}))
   const gutter=mat(0x4a3a44,{roughness:.35,metalness:.25}),us=[],a=half,b=half+1.9,c=half+2.6
   const sheet=(list,m,uv)=>{
     const rows=[z0+2.6,z0+8,z0+20,z0+34,z1-10,z1-2.4,z1-1.2,z1-.02],pos=[],tex=[],idx=[],W=list.length
     for(const z of rows)for(const u of list){pos.push(x+u,things(x+u*.9999,z)+.012,z);tex.push(...uv(u,z))}
     for(let r=0;r+1<rows.length;r++)for(let k=0;k+1<W;k++){const p=r*W+k;idx.push(p,p+W,p+1,p+1,p+W,p+W+1)}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);g.computeVertexNormals();show(g,m,{cut:false})
   }
   sheet([-half+.001,-half/2,0,half/2,half-.001],lane,(u,z)=>[(u+half)/2/half,1-(z-z0)/(z1-z0)])
   for(const s of [-1,1]){
     sheet(Array.from({length:9},(_,i)=>a+(b-a)*i/8).map(u=>s*u).sort((p,q)=>p-q),gutter,u=>[u,0])
     // The board beside the gutter, down to the floor at its near end.
     box(walnut,x+s*(b+c)/2,.45,(z0+z1-2.4)/2,c-b,.9,z1-z0-2.4,.1);add((()=>{const q=new T.Shape();q.moveTo(0,0);q.lineTo(2.4,0);q.lineTo(0,.9);return new T.ExtrudeGeometry(q,{depth:c-b,bevelEnabled:false}).rotateY(-PI/2)})(),walnut,x+s*(b+c)/2+(c-b)/2,0,z1-2.4)
   }
   // The mask behind the pins.
   box(walnut,x,6,z0+1.3,2*c,12,2.6,.3);const art=mat(0xffffff,{roughness:.5,map:small(.75,1024,680,(c,w,h)=>{
     c.fillStyle='#24406e';c.fillRect(0,0,w,h);c.fillStyle='#2f5488';for(let i=0;i<12;i++){c.beginPath();c.moveTo(w/2,h*.62);c.arc(w/2,h*.62,900,i*PI/6,i*PI/6+PI/12);c.fill()}
     c.strokeStyle='#e8b04a';c.lineWidth=16;c.strokeRect(18,18,w-36,h-36);c.fillStyle='#f8ecd0';words(c,'TOP TOY BOWL',w/2,120,118)
     const pin=(X,Y,k)=>{c.fillStyle='#f8ecd0';c.beginPath();c.moveTo(X-26*k,Y+150*k);c.bezierCurveTo(X-80*k,Y+30*k,X-24*k,Y,X-24*k,Y-60*k);c.bezierCurveTo(X-50*k,Y-130*k,X+50*k,Y-130*k,X+24*k,Y-60*k);c.bezierCurveTo(X+24*k,Y,X+80*k,Y+30*k,X+26*k,Y+150*k);c.fill();c.fillStyle='#c8432f';c.fillRect(X-24*k,Y-40*k,48*k,15*k);c.fillRect(X-26*k,Y-12*k,52*k,12*k)}
     for(const [X,Y,k] of [[230,420,1.1],[794,420,1.1],[370,430,1.3],[654,430,1.3]])pin(X,Y,k);c.fillStyle='#e25a3c';c.beginPath();c.arc(w/2,470,128,0,7);c.fill();c.fillStyle='#8a2a20';for(const [u,v] of [[-26,-40],[26,-40],[0,8]]){c.beginPath();c.arc(w/2+u,460+v,15,0,7);c.fill()}
   })});add(new T.PlaneGeometry(2*c-1.4,10.6),art,x,6.1,z0+2.63);add(new T.PlaneGeometry(2*c-1.4,10.6),art,x,6.1,z0-.03,0,PI)
   shade(x,z0+1.3,2*c+5,8,.055);shade(x,(z0+z1)/2,2*c+3.5,z1-z0+3,.05)
 }
 // ---- Benches full of toys who hop when somebody comes past ---------------------------------------------------------------------------------
 {
   benches.forEach(({x,z,w,d,h,turn},i)=>{box([mat(0x2f8a86,{roughness:.55}),honey][i%2],x,h-.2,z,w,.4,d,.1,0,turn);box(walnut,x,(h-.4)/2,z,w-.5,h-.4,d-.3,.06,0,turn);for(let k=0;k<5;k++)add(starFlat(.34),gold,x+cos(turn)*(k-2)*w/5+sin(turn)*(d/2-.13),(h-.3)/2,z-sin(turn)*(k-2)*w/5+cos(turn)*(d/2-.13),0,turn)})
   for(const {x,z,turn,w} of stands)shade(x-sin(turn)*3.4,z-cos(turn)*3.4,max(w,9)*1.1,max(w,9)*1.1,.05)
   const seats=['bear','trex','triceratops'].map(id=>crowd.filter(s=>s.id===id)),o=new T.Object3D()
   const teams=seats.map(list=>({mesh:larder.crowd(list[0].id,list.length),list}));let still=false;for(const {mesh} of teams)scene.add(mesh)
   moving.push((t,dt,px,pz)=>{
     const near=crowd.some(s=>hypot(px-s.x,pz-s.z)<44);if(!near&&still)return;still=!near
     for(const {mesh,list} of teams){list.forEach((s,i)=>{const q=clamp((40-hypot(px-s.x,pz-s.z))/22);o.position.set(s.x,s.y+q*abs(sin(t*5.6+s.beat*3))**1.4*.9,s.z);o.rotation.set(0,s.turn,q*.1*sin(t*5.6+s.beat*3));o.scale.setScalar(s.k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.instanceMatrix.needsUpdate=true}
   })
 }
 // ---- Loose things ---------------------------------------------------------------------------------------------------------------------------------
 const model={
   pin:()=>{lathe(cream,soft([[0,0],[.42,0],[.5,.16],[.66,1],[.62,1.7],[.42,2.6],[.3,3.2],[.32,3.7],[.44,4.2],[.42,4.55],[.24,4.78],[0,4.84]],.5,4),0,0,0,22);for(const [y,r] of [[3,.335],[3.4,.315]])add(new T.TorusGeometry(r,.075,8,22),red,0,y,0,PI/2)},
   domino:({w,h,d,tint})=>{
     const m=[ivory,red,blue,yellow,green][tint];box(m,0,h/2,0,w,h,d*.62,.14);box(tint?cream:ebony,0,h/2,0,w-.06,h-.06,d*.68,.1);for(const k of [-1,1])box(m,0,h/2,k*d*.34,w,h,d*.3,.11)
     add(starFlat(.62),gold,0,h*.68,-d*.5-.006,0,PI);add(starFlat(.34),gold,0,h*.32,-d*.5-.006,0,PI)
     const pip=tint?cream:ink,f=d*.49;box(pip,0,h/2,f,w*.78,.12,.02);for(const [n,y] of [[1+(tint*2+1)%6,h*.75],[1+tint,h*.25]])for(const [u,v] of dots[n])add(new T.CircleGeometry(.2,14),pip,u*w*.27,y+v*w*.27,d*.5+.006)
   },
   die:({tint})=>{const m=[red,cream,blue,yellow,green][tint];die(0,0,0,1.94,0,m,m===cream?ink:cream,tint)},
   draught:({tint})=>disc(tint?cream:red,0,0,0,1.9/R),
   ball:({tint})=>{add(new T.SphereGeometry(1.7,34,24),colors[tint%5],0,0,0);add(new T.TorusGeometry(1.695,.05,6,44),gold,0,0,0,PI/2);for(const [u,v] of [[-.36,.2],[.36,.2],[0,-.46]]){const n=new V(u,v,1.6).normalize();put(new T.CircleGeometry(.24,16).applyMatrix4(new T.Matrix4().compose(n.clone().multiplyScalar(1.702),new T.Quaternion().setFromUnitVectors(new V(0,0,1),n),new V(1,1,1))),ink)}}
 }
 // One material for everything loose, its colors painted on.
 const paintOne=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.05})
 const items=drawDebris(world,loose,spec=>{
   const parts=piece(()=>model[spec.kind](spec)).map(({geometry:g,material:m})=>{const f=g.index?g.toNonIndexed():g,n=f.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)m.color.toArray(rgb,i*3);for(const k of Object.keys(f.attributes))if(!['position','normal','uv'].includes(k))f.deleteAttribute(k);f.setAttribute('color',new T.BufferAttribute(rgb,3));return f})
   return [{geometry:mergeGeometries(parts),material:paintOne}]
 })
 // Pins that lie or are gone count for a strike.
 const pins=items.filter(o=>o.spec.kind==='pin'),up=new V()
 for(const item of pins){const draw=item.draw;item.draw=(p,q)=>{draw(p,q);item.down=up.set(0,1,0).applyQuaternion(q).y<.8||hypot(p.x-item.spec.x,p.z-item.spec.z)>1.6}}
 let first=-1,called=0
 moving.push((t,dt,px,pz)=>{
   sand(t,px,pz);arrow(t)
   for(const b of rings){b.glow=max(0,b.glow-dt*1.7);b.m.emissiveIntensity=.35+.25*max(0,sin(t*2.4+b.x))+3.2*b.glow}
   const h=face.head.position,dx=px-h.x,dz=pz-h.z,near=hypot(dx,dz)<34;face.awake+=((near?1:0)-face.awake)*min(1,dt*3.4)
   const want=near?clamp(atan2(dx,dz),-.7,.7):0;face.aim+=(want-face.aim)*min(1,dt*3);face.head.rotation.y=face.aim;face.head.rotation.z=.04*sin(t*1.3)*face.awake
   for(const o of face.lids)o.rotation.x=.75-1.55*face.awake
   const lick=t%3.1<.8?abs(sin(t%3.1/.8*3*PI)):0;face.tongue.scale.z=max(.02,face.awake*lick);face.tongue.visible=face.awake*lick>.04
 })
 let clock=0
 function touch(dt,movers,answer){
   clock+=dt
   for(const [i,b] of rings.entries()){
     b.wait-=dt
     if(b.wait<0&&movers.some(({p})=>p.y<8&&hypot(p.x-b.x,p.z-b.z)<b.r+2.6)){b.wait=.9;b.glow=1;answer.key(72+[0,4,7][i],.6,b,true);answer.cheer(b)}
   }
   const down=pins.reduce((n,o)=>n+!!o.down,0)
   if(!down){first=-1;called=0}
   else{
     if(first<0)first=clock
     if(down===10&&called<10){called=10;answer.notify(clock-first<4?'STRIKE! All ten pins':'SPARE! All ten pins',pinDeck);answer.cheer(pinDeck);for(const [i,k] of [72,76,79,84].entries())setTimeout(()=>answer.key(k,.55,pinDeck,true),i*110)}
     else if(clock-first>3.5&&!called&&down<10){called=down;answer.notify(down+(down===1?' pin':' pins'),pinDeck)}
   }
 }
 return {items,touch}
}
const pinDeck={x:bowling.x,z:bowling.z0+10}
