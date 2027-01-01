// The cheese to fly off on the Pizza Run, as a true shape (Alex, 2026-12-30: "cheese still looks flat, give it some actual texture"): a block with worn,
// uneven edges and a rind, out of which balls of air are cut, then a skin of triangles round what is left. No picture has to pretend depth.
// Two skins from the same numbers. What is drawn has every eye. What the wheels feel (`felt`) has the big ones in the flanks and the soft waves of the
// top, but small eyes in the top are closed there: a wheel spans them (the smallest has a radius of .22 m), while Unreal's wheel feels with a thin ray and would drop in.
// Local metres: x across (-half .. half), y up, z = -v, v along the lane from the foot. No three.js in here.
const {min,max,abs,sqrt,hypot,floor,ceil,exp,sin,cos,PI}=Math
const H=(x,y,s)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
const sm=t=>t*t*(3-2*t),st=(a,b,x)=>sm(max(0,min(1,(x-a)/(b-a)))),mix=(a,b,t)=>a+(b-a)*t
export const noise=(x,y,s=0)=>{const i=floor(x),j=floor(y),f=sm(x-i),g=sm(y-j);return mix(mix(H(i,j,s),H(i+1,j,s),f),mix(H(i,j+1,s),H(i+1,j+1,s),f),g)*2-1}
// Lumps of curd pressed together: distance to the seam between the two nearest.
const seam=(x,y,s)=>{const i=floor(x),j=floor(y);let a=9,b=9;for(let p=-1;p<2;p++)for(let q=-1;q<2;q++){const e=hypot(i+p+.5+.85*(H(i+p,j+q,s)-.5)-x,j+q+.5+.85*(H(i+p,j+q,s+7)-.5)-y);if(e<a){b=a;a=e}else if(e<b)b=e}return b-a}
export function wedge({half,line,bands=[],rind=1}){
 const L=line.at(-1)[0],raw=v=>{if(v<=0||v>=L)return 0;const i=max(1,line.findIndex(p=>p[0]>=v)),[a,p]=line[i-1],[b,q]=line[i];return p+(q-p)*(v-a)/(b-a)}
 // The bends of the top are rounded over 90 cm.
 const top=v=>{let s=0;for(let i=-4;i<=4;i++)s+=raw(v+i*.11);return v<.5||v>L-.5?raw(v):s/9}
 // The top's own relief: slow waves, pressed curd, a few dents. Dies out toward both feet, where a low car touches first.
 const relief=(u,v)=>{const k=st(.12,.7,top(v))*bands.reduce((a,b)=>a*st(.22,.6,abs(b-v)),1);return k?k*(.020*noise(u/2.3,v/2.3,1)+.012*noise(u/.8,v/.8,2)-.010*st(.10,.0,seam(u/1.35+.35*noise(u/.8,v/.8,3),v/1.35+.35*noise(u/.8,v/.8,6),4))*st(-.1,.4,noise(u/2,v/2,7))+.008*noise(u/.28,v/.28,8)):0}
 const flank=(s,v,y)=>half+.10*noise(v/2.6,s*3+y/3,11)+.03*noise(v/.75,y/.6+s*9,12)+.012*noise(v/.25,y/.2+s*9,16)-.02*st(.14,0,seam(v/1.1,y/.9+s*20,14))
 const worn=(s,v)=>.20+.10*noise(v/1.7,s*7,13)+.16*st(.25,.8,noise(v/.9,s*5,15))
 // ---- The eyes: [x,y,z,radius,felt?]
 const eyes=[],free=(x,y,z,R,gap)=>eyes.every(e=>hypot(e[0]-x,e[1]-y,e[2]-z)>e[3]+R+gap);let n=0;const rnd=()=>H(n++,77,5)
 const near=v=>bands.some(b=>abs(b-v)<.5)
 // In the flanks: big ones first, some open to the top as well, as a knife leaves them.
 const more=L/19.5;for(const [count,lo,hi] of [[7,.58,.8],[13,.3,.48],[40,.14,.26],[70,.06,.12]])for(let i=0,t=0;i<count*more&&t<3000;t++){const s=rnd()<.5?1:-1,v=1.6+rnd()*(L-3.2),R=mix(lo,hi,rnd()),h=top(v),d=mix(.1,.62,rnd())*R;if(s===rind)continue
  const y=R<.3?mix(R*.6,h-R-.12,rnd()):mix(.2,h-R*mix(.55,1.1,rnd()),rnd());if(h<R*1.7||y<.12||near(v)&&y+R>h-.1||!free(s*(half+d*.5),y,-v,R,.07))continue;eyes.push([s*(half+d*.5),y,-v,R,R>.12]);i++}
 // In the top: openings up to 34 cm wide, in loose groups, and a few of 50 cm along the edges.
 for(const [count,lo,hi] of [[14,.19,.25],[46,.13,.17],[90,.085,.13],[260,.05,.08]])for(let i=0,t=0;i<count*more&&t<9000;t++){const v=1.3+rnd()*(L-2.6),u=(rnd()*2-1)*(half-.55);if(noise(u/2.4,v/2.4,21)<-.12+(lo>.18?-.2:0)||lo>.18&&abs(u)<half-1.5)continue
  const open=mix(lo,hi,rnd()),R=open*mix(1.02,1.35,rnd()),h=top(v)+relief(u,v),y=h-sqrt(R*R-open*open);if(h<R*2+.12||near(v)||!free(u,y,-v,R,.05))continue;eyes.push([u,y,-v,R,false]);i++}
 // ---- Skin: surface nets on a lattice of `cell` metres. Negative = cheese.
 const skin=(felt,cell)=>{
  const x0=-half-.36,z0=-L-.3,y0=-.3,X=ceil((2*half+.72)/cell),Z=ceil((L+.6)/cell),Y=ceil((max(...line.map(p=>p[1]))+.3-y0)/cell),A=X+1,B=Y+1,D=new Float32Array(A*B*(Z+1)),at=(i,j,k)=>(k*B+j)*A+i
  for(let k=0;k<=Z;k++){const v=-(z0+k*cell),h0=top(v),tilt=1/hypot(1,(top(v+.05)-top(v-.05))/.1),up=new Float32Array(A);for(let i=0;i<=X;i++)up[i]=h0+relief(x0+i*cell,v)
   const w=[worn(-1,v),worn(1,v)].map(r=>min(r,max(.02,h0*.42)))
   for(let j=0;j<=Y;j++){const y=y0+j*cell,f=[flank(-1,v,y),flank(1,v,y)];for(let i=0;i<=X;i++){const u=x0+i*cell,s=u>0?1:0,r=w[s],a=(y-up[i])*tilt+r,b=abs(u)-f[s]+r;D[at(i,j,k)]=min(max(a,b),0)+hypot(max(a,0),max(b,0))-r}}}
  for(const [x,y,z,R,real] of eyes){if(felt&&!real)continue;const q=min(.06,R*.3),m=R+.2;const [i0,i1,j0,j1,k0,k1]=[[x,x0,X],[y,y0,Y],[z,z0,Z]].flatMap(([c,o,N])=>[max(0,floor((c-m-o)/cell)),min(N,ceil((c+m-o)/cell))])
   for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=x0+i*cell-x,dy=y0+j*cell-y,dz=z0+k*cell-z,wob=1+.05*sin(dx*5/R+z)+.04*sin(dy*4/R+dz*3/R),b=R*wob-hypot(dx,dy*1.08,dz),o=at(i,j,k),a=D[o],e=max(q-abs(a-b),0)/q;D[o]=max(a,b)+e*e*q*.25}}
  const pos=[],nor=[],id=new Int32Array(A*B*(Z+1)).fill(-1),C=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],d=new Float32Array(8)
  for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++){let inn=0;for(let c=0;c<8;c++){d[c]=D[at(i+C[c][0],j+C[c][1],k+C[c][2])];if(d[c]<0)inn++}if(!inn||inn===8)continue
   let x=0,y=0,z=0,m=0;for(const [a,b] of E)if(d[a]<0!==d[b]<0){const t=d[a]/(d[a]-d[b]);x+=mix(C[a][0],C[b][0],t);y+=mix(C[a][1],C[b][1],t);z+=mix(C[a][2],C[b][2],t);m++}x/=m;y/=m;z/=m
   let gx=0,gy=0,gz=0;for(let c=0;c<8;c++){const wx=C[c][0]?x:1-x,wy=C[c][1]?y:1-y,wz=C[c][2]?z:1-z,sx=C[c][0]*2-1,sy=C[c][1]*2-1,sz=C[c][2]*2-1;gx+=sx*wy*wz*d[c];gy+=sy*wx*wz*d[c];gz+=sz*wx*wy*d[c]}const g=hypot(gx,gy,gz)||1
   id[at(i,j,k)]=pos.length/3;pos.push(x0+(i+x)*cell,y0+(j+y)*cell,z0+(k+z)*cell);nor.push(gx/g,gy/g,gz/g)}
  const index=[],quad=(a,b,c,e,flip)=>{if(min(a,b,c,e)<0)return;if(max(pos[a*3+1],pos[b*3+1],pos[c*3+1],pos[e*3+1])<-.05)return;flip?index.push(a,c,b,a,e,c):index.push(a,b,c,a,c,e)}
  for(let k=1;k<Z;k++)for(let j=1;j<Y;j++)for(let i=1;i<X;i++){const o=D[at(i,j,k)]<0,p=(a,b,c)=>id[at(i-a,j-b,k-c)]
   if(o!==D[at(i+1,j,k)]<0)quad(p(0,1,1),p(0,0,1),p(0,0,0),p(0,1,0),!o)
   if(o!==D[at(i,j+1,k)]<0)quad(p(1,0,1),p(1,0,0),p(0,0,0),p(0,0,1),!o)
   if(o!==D[at(i,j,k+1)]<0)quad(p(1,1,0),p(0,1,0),p(0,0,0),p(1,0,0),!o)}
  // Only corners that a triangle uses.
  const map=new Map(),P=[],N=[],I=index.map(q=>{let r=map.get(q);if(r===undefined){map.set(q,r=map.size);for(let e=0;e<3;e++){P.push(pos[q*3+e]);N.push(nor[q*3+e])}}return r});return {pos:P,nor:N,index:I}}
 // How deep in an eye a point lies (0 to 1), and how near its rim.
 const eyeAt=(x,y,z)=>{let deep=0,lip=0;for(const [a,b,c,R] of eyes){if(abs(a-x)>R*1.4||abs(c-z)>R*1.4||abs(b-y)>R*1.4)continue;const e=hypot(x-a,(y-b)*1.08,z-c);if(e<R*1.16){const v=-c,below=min(top(v)-y,half-abs(x));deep=max(deep,st(.0,1.3*R,below)*st(1.16*R,1.05*R,e));lip=max(lip,st(1.35*R,1.05*R,e)*st(.12,.0,below))}}return [deep,lip]}
 return {L,top,relief,flank,skin,eyes,eyeAt,edge:(x,y,z)=>max(abs(x)-half+.0,y-top(-z))}
}
export {st,mix}
