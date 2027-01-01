// What somebody made for the Kitchen with a knife, a roll of painter's tape and
// an afternoon: cardboard jumps, paper windmills and lanes of tape. Where they
// stand is in tabletop.js; this file only draws.
import {isLean} from './pictures.js'
import {lighter as T} from './lighter.js'
import {jumps,windmills,scoop,fruit} from './tabletop.js'
const {sin,cos,PI,atan2,hypot}=Math
const TOPS=.5   // the lower half of the picture is the top of a sheet
const colors=[0xe2632c,0x2f7d7c,0xf4b92e,0xc24a35,0x6b8440]

// Folded cartons to jump over, with tape on their edges and arrows up the front.
// jumps: {x, z, w, line, turn}: where it starts, its width and its outline as
// [along, height]. `turn`: 0 along x, -PI/2 along z.
export function cartons({mat,paint,rand,add,shade},jumps){
 // ---- Cardboard ---------------------------------------------------------------------
 const board=mat(0xffffff,{roughness:.9,map:paint(1024,512,(c,w,h)=>{
   c.fillStyle='#c18c54';c.fillRect(0,0,w,h)
   // Liner board with its flutes showing through, broad and faint.
   for(let x=0;x<w;x+=16){c.fillStyle='rgba(112,68,30,.10)';c.fillRect(x,0,8,h)}
   for(let i=0;i<26;i++){c.fillStyle=rand()<.5?'rgba(255,226,176,.05)':'rgba(96,54,22,.05)';c.beginPath();c.ellipse(rand()*w,rand()*h,60+rand()*150,14+rand()*40,rand(),0,7);c.fill()}
   // Sides, upper half: the box's print, and a dark lower edge.
   c.fillStyle='rgba(84,46,18,.28)';c.fillRect(0,h*.45,w,h*.05)
   c.save();c.translate(w*.2,h*.25);c.rotate(-.03);c.fillStyle=c.strokeStyle='#7c4124';c.lineWidth=5;c.strokeRect(-94,-46,188,92);c.font='800 44px sans-serif';c.textAlign='center';c.fillText('RC PARTS',0,0,170);c.font='600 26px sans-serif';c.fillText('KEEP DRY',0,32,150);c.restore()
   c.fillStyle='#7c4124';for(const x of [.62,.7]){c.beginPath();c.moveTo(w*x,h*.1);c.lineTo(w*x+26,h*.2);c.lineTo(w*x+9,h*.2);c.lineTo(w*x+9,h*.36);c.lineTo(w*x-9,h*.36);c.lineTo(w*x-9,h*.2);c.lineTo(w*x-26,h*.2);c.fill()}
 })})
 const tape=mat(0x2a6fd0,{roughness:.6}),yellow=mat(0xf4b92e,{roughness:.75})
 const flat=(m,turn,X,Z,a,b,c,d,uv=[0,0,1,0,1,1,0,1])=>{
   const g=new T.BufferGeometry(),p=[a,b,c,a,c,d],k=[0,1,2,0,2,3]
   g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3))
   g.setAttribute('uv',new T.Float32BufferAttribute(k.flatMap(i=>[uv[i*2],uv[i*2+1]]),2))
   if(turn)g.translate(-X,0,-Z).rotateY(turn).translate(X,0,Z)
   g.computeVertexNormals();add(g,m,0,0,0)
 }
 for(const {x,z,w,line,turn=0} of jumps){
   // Built along x, then turned about its start.
   const quad=(m,...rest)=>flat(m,turn,x,z,...rest)
   const half=w/2,thick=.13,total=line.at(-1)[0]
   turn?shade(x,z-sin(turn)*total/2,w+2.4,total+2.4):shade(x+total/2,z,total+2.4,w+2.4)
   for(let i=1;i<line.length;i++){
     const [a,p]=line[i-1],[b,q]=line[i],X=x+a,Y=x+b,s=half-.16
     // The sheet, a little wider than the box under it.
     quad(board,[X,p,z+half],[Y,q,z+half],[Y,q,z-half],[X,p,z-half],[a/9,0,b/9,0,b/9,TOPS,a/9,TOPS])
     for(const k of [-1,1]){
       const edge=[[X,p-thick,z+k*half],[Y,q-thick,z+k*half],[Y,q,z+k*half],[X,p,z+k*half]],side=[[X,0,z+k*s],[Y,0,z+k*s],[Y,q,z+k*s],[X,p,z+k*s]]
       const uv=[a/12,.55,b/12,.55,b/12,.55+q*.28,a/12,.55+p*.28]
       if(k>0){quad(board,...edge,[a/9,.48,b/9,.48,b/9,.5,a/9,.5]);quad(board,...side,uv)}
       else{quad(board,edge[1],edge[0],edge[3],edge[2],[b/9,.48,a/9,.48,a/9,.5,b/9,.5]);quad(board,side[1],side[0],side[3],side[2],[uv[2],uv[3],uv[0],uv[1],uv[6],uv[7],uv[4],uv[5]])}
       // Tape along both edges, a strip per slope.
       const slope=(q-p)/(b-a),e=.12,lift=.018,u=k>0?half-.02:-half+.32,at=v=>[x+v,p+slope*(v-a)+lift]
       if(b-a>2){const [m,n]=at(a+e+.3),[M,N]=at(b-e-.3);quad(tape,[m,n,z+u],[M,N,z+u],[M,N,z+u-.3],[m,n,z+u-.3])}
     }
     // Tape over the fold, bent down both sides.
     if(i>1){
       const [o,r]=line[i-2],before=(p-r)/(a-o),after=(q-p)/(b-a),t=.17,l=.026
       quad(tape,[X-t,p-before*t+l,z+half-.05],[X,p+l,z+half-.05],[X,p+l,z-half+.05],[X-t,p-before*t+l,z-half+.05])
       quad(tape,[X,p+l,z+half-.05],[X+t,p+after*t+l,z+half-.05],[X+t,p+after*t+l,z-half+.05],[X,p+l,z-half+.05])
     }
   }
   // Drawn on with a fat marker: arrows up the first slope.
   const [,[b,q]]=line,on=v=>[x+v,q/b*v+.022]
   for(let v=.8;v<b-.9;v+=1.15)for(const k of [-1,1]){const [m,n]=on(v),[M,N]=on(v+.42),[o,r]=on(v+.95),[O,R]=on(v+.53)
     const strip=[[m,n,z+k*1.15],[M,N,z+k*1.15],[o,r,z],[O,R,z]]
     k>0?quad(yellow,strip[0],strip[1],strip[2],strip[3]):quad(yellow,strip[3],strip[2],strip[1],strip[0])
   }
   // Flat on the worktop at both ends.
   for(const [v,s] of [[0,-1],[total,1]])for(const k of [-1.7,0,1.7]){
     const X=x+v+s*.32;quad(tape,[X-.42,.03,z+k+.24],[X+.42,.03,z+k+.24],[X+.42,.03,z+k-.24],[X-.42,.03,z+k-.24])
   }
 }
}
// Painter's tape for the floor: strips with torn ends, and arrows.
export function lanes({mat,add,rand}){
 const tape=mat(0x2a6fd0,{roughness:.6}),yellow=mat(0xf4b92e,{roughness:.75})
 const quad=(m,...points)=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>points[i]),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2))
   g.computeVertexNormals();add(g,m,0,0,0)
 }
 // A strip from one point to another, its ends torn at a slant.
 const strip=(m,x,z,X,Z,w=.3)=>{
   const l=hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l,h=w/2,t=.1*(rand()-.5)*w*8,y=.021
   quad(m,[x-v*h+u*t,y,z+u*h+v*t],[X-v*h,y,Z+u*h],[X+v*h+u*t,y,Z-u*h+v*t],[x+v*h,y,z-u*h])
 }
 const arrow=(x,z,a=0,s=1)=>{for(const k of [-1,1])strip(yellow,x-cos(a)*s*.9-sin(a)*k*s*.95,z-sin(a)*s*.9+cos(a)*k*s*.95,x,z,.34*s)}
 return {tape,yellow,strip,arrow}
}
export function papercraft(kit){
 const {scene,mat,rand,add,ground,shade}=kit
 cartons(kit,jumps)
 const {tape,strip,arrow}=lanes(kit)

 // ---- Lanes of tape on the worktop --------------------------------------------------------
 for(const k of [-1,1])for(let x=8.4;x<13;x+=1.7)strip(tape,x,-69+k*(2.9+(13-x)*.16),x+1.05,-69+k*(2.9+(11.95-x)*.16))
 for(const k of [-1,1])for(let x=27;x<31;x+=1.7)strip(tape,x,-69+k*2.75,x+1.05,-69+k*2.75)
 arrow(10.6,-69);arrow(12,-69);arrow(28.6,-69);arrow(30,-69)
 // Through the oranges: over one, under the next.
 const grove=fruit.filter(([x])=>x>20).sort((a,b)=>a[0]-b[0])
 for(let i=1;i<grove.length;i++){const [x,z]=grove[i-1],[X,Z]=grove[i];arrow((x+X)/2,(z+Z)/2,(i%2?.9:-.9),.8)}
 // Corners round the chopsticks.
 for(const [x,s] of [[-54.6,1],[-24.6,-1]])for(const [z,k] of [[-.6,1],[10.6,-1]]){strip(tape,x,z,x+s*2,z);strip(tape,x,z,x,z+k*2)}

 // ---- Windmills --------------------------------------------------------------------------------------
 const cork=mat(0xc99a63,{roughness:.95}),stick=mat(0xe9d3a6,{roughness:.7}),pin=mat(0xd9b25a,{roughness:.35,metalness:.3})
 const face=[]
 windmills.forEach(([x,z],i)=>{
   const y=ground(x,z),a=atan2(-x,20-z)+.5*sin(i*2.3)
   shade(x,z,2,2,y+.013)
   add(new T.LatheGeometry([[0,0],[.52,0],[.55,.04],[.5,.9],[.46,.95],[0,.95]].map(p=>new T.Vector2(...p)),40),cork,x,y,z)
   add(new T.CapsuleGeometry(.06,2.5,6,16),stick,x,y+2.1,z)
   add(new T.SphereGeometry(.12,10,8),pin,x+sin(a)*.42,y+3.2,z+cos(a)*.42)
   face.push([x+sin(a)*.12,y+3.2,z+cos(a)*.12,a])
 })
 const wheels=new T.InstancedMesh(sails(),mat(0xffffff,{side:T.DoubleSide,roughness:.65,vertexColors:true}),face.length),o=new T.Object3D()
 o.rotation.order='YXZ';wheels.castShadow=true;wheels.frustumCulled=false;scene.add(wheels)
 face.forEach((_,i)=>wheels.setColorAt(i,new T.Color(colors[i%colors.length])))

 // ---- The flour scoop --------------------------------------------------------------------------------------
 {
   const [x,z]=scoop.nose,[X,Z]=scoop.end,l=hypot(X-x,Z-z),turn=atan2(X-x,Z-z),y=ground(x+(X-x)*.25,z+(Z-z)*.25),end=ground(X,Z)+.62
   const enamel=mat(0x2f8583,{roughness:.32}),beech=mat(0xd99a5a,{roughness:.6}),rim=mat(0xf6ead0,{roughness:.35})
   const pitch=atan2(y+1-end,l),place=(g,m)=>add(g,m,x,y+1,z,pitch,turn)
   // Open at the top, rounded at the back, its lip cut at a slant.
   const N=isLean()?28:56,M=isLean()?15:30,pos=[],index=[],lip=[]
   for(const wall of [1,.945])for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
     const t=j/M,b=(i/N-.5)*PI*1.24,r=1.35*(t<.8?1:Math.sqrt(1-((t-.8)/.2)**2*.97)),v=(1-cos(b))*.62*(1-t)
     pos.push(sin(b)*r*wall,-cos(b)*r*wall,v+t*4.8-(wall<1&&t>.8?.07*(t-.8)*5:0))
   }
   for(let j=0;j<M;j++)for(let i=0;i<N;i++){const k=j*(N+1)+i;const q=k+(N+1)*(M+1);index.push(k,k+1,k+N+2,k,k+N+2,k+N+1,q,q+N+2,q+1,q,q+N+1,q+N+2)}
   const at=(j,i)=>{const k=(j*(N+1)+i)*3;return new T.Vector3(...[0,1,2].map(n=>(pos[k+n]+pos[k+n+(N+1)*(M+1)*3])/2))};for(let j=M-1;j>0;j-=3)lip.push(at(j,0));for(let i=0;i<=N;i+=4)lip.push(at(0,i));for(let j=2;j<M;j+=3)lip.push(at(j,N))
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(index);g.computeVertexNormals()
   place(g,enamel);place(new T.TubeGeometry(new T.CatmullRomCurve3(lip),110,.075,10),rim)
   place(new T.LatheGeometry(new T.SplineCurve([[.02,0],[.3,.02],[.34,.15],[.24,.4],[.3,1.4],[.42,3],[.44,4.4],[.36,4.85],[.2,5.06],[.01,5.1]].map(p=>new T.Vector2(...p))).getPoints(60),30).rotateX(PI/2).translate(0,0,4.7),beech)
   // What it was carrying.
   place(new T.SphereGeometry(1.2,40,24).scale(.98,.62,1.5).translate(0,-.45,2.6),mat(0xfff5e5,{roughness:.97}))
 }
 return time=>{
   face.forEach(([x,y,z,a],i)=>{
     // Gusts: now faster, now nearly still.
     o.position.set(x,y,z);o.rotation.set(0,a+.12*sin(time*.4+i),-time*(1.5+i%4*.35)-1.6*sin(time*.37+i*1.3));o.updateMatrix();wheels.setMatrixAt(i,o.matrix)
   })
   wheels.instanceMatrix.needsUpdate=true
 }
}
// Four sails cut from one square, each with a corner folded to the middle.
// Every other one is pale, tinted per windmill.
function sails(){
 const pos=[],color=[],R=1.42,N=isLean()?8:22,H=.34,on=(i,s,q,k)=>{ // q: toward the corner that stays, s: along the sheet that bends over; k: side of the sheet
   const a=i*PI/2,g=s=>[.47*sin(PI*Math.min(1,s))**.8+.0*s,H*(s-sin(2*PI*s)/(2*PI))],[x,z]=g(s),[x1,z1]=g(s+.01),[x0,z0]=g(Math.max(0,s-.01)),l=Math.hypot(x1-x0,z1-z0)||1,u=(x-k*.008*(z1-z0)/l)*R,v=q*R,w=z+.02+k*.008*(x1-x0)/l
   return [cos(a)*u-sin(a)*v,sin(a)*u+cos(a)*v,w]}
 const tone=(s,q,k)=>{const e=1-s-q;let c=k>0?.92:1.12;if(e<.085)c=k>0?1.5:.8;else if(k<0){const X=s*7.5,Y=q*7.5+(Math.floor(X)%2)*.5,d=Math.hypot(X-Math.floor(X)-.5,Y-Math.floor(Y)-.5);if(d<.27)c=1.6}return c*(.86+.14*Math.min(1,s*3+q))}
 const tri=(i,A,B,C,k)=>{for(const [s,q] of k>0?[A,B,C]:[A,C,B]){pos.push(...on(i,s,q,k));const c=tone(s,q,k);color.push(c,c,c)}}
 for(let i=0;i<4;i++)for(let a=0;a<N;a++)for(let b=0;a+b<N;b++){const p=(m,n)=>[m/N,n/N];for(const k of [1,-1]){tri(i,p(a,b),p(a+1,b),p(a,b+1),k);if(a+b+1<N)tri(i,p(a+1,b),p(a+1,b+1),p(a,b+1),k)}
   if(a+b+1===N){const A=p(a+1,b),B=p(a,b+1),q=[on(i,...A,1),on(i,...B,1),on(i,...B,-1),on(i,...A,-1)];for(const n of [0,3,1,1,3,2]){pos.push(...q[n]);color.push(1.4,1.4,1.4)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals()
 // One normal for corners at one place of one side.
 const at=new Map(),n=g.attributes.normal,key=i=>[0,1,2].map(j=>Math.round(pos[i*3+j]*4e3)).join();for(let i=0;i<n.count;i++){const k=key(i),v=at.get(k)??[0,0,0];v[0]+=n.getX(i);v[1]+=n.getY(i);v[2]+=n.getZ(i);at.set(k,v)}for(let i=0;i<n.count;i++){const v=at.get(key(i)),l=Math.hypot(...v)||1;n.setXYZ(i,v[0]/l,v[1]/l,v[2]/l)}
 return g
}
