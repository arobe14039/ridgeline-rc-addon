// Cheeses with real holes, by the same way as cheesewedge.mjs: a body described by its distance, balls of air cut out, a skin of triangles round the rest.
//  wheel(): the whole cheese beside the pasta, with a slice taken out and the slice beside it.
//  board(): the young cheeses of the trial "The Big Cheese", a slab in red wax. Wheels drive on it, so the eyes in its top are only `flat` metres deep,
//  while their light and color are those of a deep hole: Unreal's wheel feels with a thin ray and would drop into a real one.
// No three.js in here. All return {pos,nor,index,color,gloss}.
import {noise,st,mix} from './cheesewedge.js'
const {min,max,abs,hypot,floor,ceil,sin,cos,PI,round}=Math
const H=(x,y,s)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
const lin=h=>[16,8,0].map(b=>{const v=(h>>b&255)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),to=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const BODY=lin(0xf0b83c),PALE=lin(0xf8d777),DEEP=lin(0xe0951f),EYE=lin(0xc8730f)
// Skin where `f` is 0 (negative inside) on a lattice of `cell` metres; the eyes [x,y,z,r] are cut out of it, their rims rounded.
export function carve(f,[lo,hi],eyes,cell){
 const N=[0,1,2].map(k=>ceil((hi[k]-lo[k])/cell)+3),o=lo.map(v=>v-cell*1.3),[A,B,C]=N.map(n=>n+1),D=new Float32Array(A*B*C),at=(i,j,k)=>(k*B+j)*A+i
 for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)D[at(i,j,k)]=f(o[0]+i*cell,o[1]+j*cell,o[2]+k*cell)
 for(const [x,y,z,R] of eyes){const q=min(.07,R*.3),m=R*1.1+.15,r=[x,y,z].map((c,e)=>[max(0,floor((c-m-o[e])/cell)),min(N[e],ceil((c+m-o[e])/cell))])
  for(let k=r[2][0];k<=r[2][1];k++)for(let j=r[1][0];j<=r[1][1];j++)for(let i=r[0][0];i<=r[0][1];i++){const dx=o[0]+i*cell-x,dy=o[1]+j*cell-y,dz=o[2]+k*cell-z,b=R*(1+.05*sin(dx*5/R+z*3)+.04*sin(dy*4/R+dz*3/R))-hypot(dx,dy*1.06,dz),n=at(i,j,k),a=D[n],e=max(q-abs(a-b),0)/q;D[n]=max(a,b)+e*e*q*.25}}
 const pos=[],nor=[],id=new Int32Array(A*B*C).fill(-1),K=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],d=new Float32Array(8)
 for(let k=0;k<N[2];k++)for(let j=0;j<N[1];j++)for(let i=0;i<N[0];i++){let inn=0;for(let c=0;c<8;c++){d[c]=D[at(i+K[c][0],j+K[c][1],k+K[c][2])];if(d[c]<0)inn++}if(!inn||inn===8)continue
  const p=[0,0,0];let m=0;for(const [a,b] of E)if(d[a]<0!==d[b]<0){const t=d[a]/(d[a]-d[b]);for(let e=0;e<3;e++)p[e]+=mix(K[a][e],K[b][e],t);m++}for(let e=0;e<3;e++)p[e]/=m
  const g=[0,0,0];for(let c=0;c<8;c++){const w=K[c].map((v,e)=>v?p[e]:1-p[e]);for(let e=0;e<3;e++)g[e]+=(K[c][e]*2-1)*w[(e+1)%3]*w[(e+2)%3]*d[c]}const l=hypot(...g)||1
  id[at(i,j,k)]=pos.length/3;pos.push(...p.map((v,e)=>o[e]+([i,j,k][e]+v)*cell));nor.push(...g.map(v=>v/l))}
 const index=[],quad=(a,b,c,e,flip)=>{if(min(a,b,c,e)<0)return;flip?index.push(a,c,b,a,e,c):index.push(a,b,c,a,c,e)}
 for(let k=1;k<N[2];k++)for(let j=1;j<N[1];j++)for(let i=1;i<N[0];i++){const s=D[at(i,j,k)]<0,p=(a,b,c)=>id[at(i-a,j-b,k-c)]
  if(s!==D[at(i+1,j,k)]<0)quad(p(0,1,1),p(0,0,1),p(0,0,0),p(0,1,0),!s)
  if(s!==D[at(i,j+1,k)]<0)quad(p(1,0,1),p(1,0,0),p(0,0,0),p(0,0,1),!s)
  if(s!==D[at(i,j,k+1)]<0)quad(p(1,1,0),p(0,1,0),p(0,0,0),p(1,0,0),!s)}
 return {pos,nor,index}
}
// How deep in an eye, how near its rim: `below` = metres under the surface that the eye opens.
const eyeAt=(eyes,x,y,z,below)=>{let deep=0,lip=0;for(const [a,b,c,R] of eyes){const e=hypot(x-a,(y-b)*1.06,z-c);if(e<R*1.2){deep=max(deep,st(0,1.2*R,below)*st(1.2*R,1.02*R,e));lip=max(lip,st(1.2*R,1.0*R,e)*st(.35*R+.03,0,below))}}return [deep,lip]}
const paste=(x,y,z,deep,lip)=>{const a=noise(x/2.6+y*.4,z/2.6,31),b=noise(x/.7+y,z/.7-y*.8,32);let c=to(BODY,DEEP,.3*st(-.1,.9,a)+.1*max(0,b));c=to(c,PALE,.45*st(0,.8,-a)+.14*st(.2,.9,-b));return to(to(c,PALE,.5*lip*(1-deep)),EYE,.8*deep)}
const smax=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return max(a,b)+h*h*k*.25}

// Radius R, height T, from angle a0 to a1 (x = cos, z = sin). Its middle stands at 0; `rind` is the color outside.
export function wheel(a0,a1,R,T,rind,cell=.08,seed=1){
 const wide=a1-a0>PI,c0=cos(a0),s0=sin(a0),c1=cos(a1),s1=sin(a1),far=(x,z)=>{const p=x*s0-z*c0,q=z*c1-x*s1;return wide?min(p,q):smax(p,q,.1)}
 // The knife's faces are not flat: long waves, fine drag lines, crumbled spots.
 const knife=(x,y,z)=>.035*noise((x+z)/1.6,y/1.6,41+seed)+.012*noise((x+z)/.3,y/2.4,42+seed)+.02*st(.35,.8,noise((x-z)/.6,y/.6,43+seed))
 const round=(x,y,z)=>{const r=hypot(x,z)-R+.02*noise(x/1.5+y/2,z/1.5,44)-.012*sin(y*7.5)*st(.5,1,y)*st(T-.5,T-1,y),h=abs(y-T/2)-T/2+.012*noise(x/1.3,z/1.3,45),k=.38,a=r+k,b=h+k;return min(max(a,b),0)+hypot(max(a,0),max(b,0))-k}
 const eyes=[];let n=0;const rnd=()=>H(n++,91,seed)
 for(const [a,s] of [[a0,1],[a1,-1]])for(const [count,lo,hi] of [[5,.5,.72],[9,.26,.42],[22,.13,.2],[26,.09,.12]])for(let i=0,t=0;i<count&&t<900;t++){
  const r=mix(lo,hi,rnd()),u=mix(.5+r,R-.5-r,rnd()),y=mix(.4+r,T-.4-r,rnd()),d=(rnd()-.35)*r*.8,x=u*cos(a)-s*d*sin(a),z=u*sin(a)+s*d*cos(a)
  if(eyes.every(e=>hypot(e[0]-x,e[1]-y,e[2]-z)>e[3]+r+.08)){eyes.push([x,y,z,r]);i++}}
 const m=R+.1,g=carve((x,y,z)=>smax(round(x,y,z),far(x,z)+knife(x,y,z),.07),wide?[[-m,-.05,-m],[m,T+.05,m]]:[[-.1,-.05,min(R*s0,R*s1)-.1],[m,T+.05,max(R*s0,R*s1)+.1]],eyes,cell)
 const color=[],gloss=[],RIND=lin(rind),R2=to(RIND,lin(0x9a5a1c),.5)
 for(let i=0;i<g.pos.length;i+=3){const x=g.pos[i],y=g.pos[i+1],z=g.pos[i+2],out=-round(x,y,z),cut=-far(x,z),[deep,lip]=eyeAt(eyes,x,y,z,max(0,cut)),
  skin=st(.24,.05,out)*(1-deep),dry=st(.8,.2,out)*(1-deep);let c=to(paste(x,y,z,deep,lip),DEEP,.3*dry)
  c=to(c,to(RIND,R2,st(-.2,.8,noise(x/1.1+y,z/1.1,46))*.8),skin);c=to(c,R2,.35*skin*st(.5,.0,y));color.push(...c);gloss.push(max(.4,1.1-.4*deep+.2*dry-.25*skin+.12*noise(x/.9,z/.9+y,47)))}
 return {...g,color,gloss}
}
// A slab, w across and d along, its top at 0, h thick; wax on both sides. The top keeps its place within a centimetre.
export function board(w,d,h,seed=1,cell=.06,flat=.03){
 const W=w/2,L=d/2,wax=.18,k=.09,eyes=[];let n=0;const rnd=()=>H(n++,57,seed),area=w*d
 for(const [per,lo,hi] of [[.22,.2,.3],[.5,.11,.17],[1.3,.06,.09]])for(let i=0,t=0;i<area*per&&t<4000;t++){const open=mix(lo,hi,rnd()),r=open*mix(1.03,1.3,rnd()),x=(rnd()*2-1)*(W-wax-open-.12),z=(rnd()*2-1)*(L-open-.15),y=-Math.sqrt(r*r-open*open)
  if(r-y<h-.12&&L>open+.3&&W>open+.45&&eyes.every(e=>hypot(e[0]-x,e[2]-z)>e[3]+r+.09)){eyes.push([x,y,z,r]);i++}}
 // Some in the ends, where it was cut.
 for(const s of [-1,1])for(let i=0,t=0;i<w*h*2.2&&t<600;t++){const r=mix(.07,min(.22,h*.28),rnd()),x=(rnd()*2-1)*(W-wax-r-.08),y=-mix(r+.09,h-r-.09,rnd());if(h>.4&&eyes.every(e=>hypot(e[0]-x,e[1]-y,e[2]-s*L)>e[3]+r+.07)){eyes.push([x,y,s*(L-r*.1),r]);i++}}
 const lift=x=>.012*st(W-wax-.03,W-wax+.03,abs(x)),f=(x,y,z)=>{const a=abs(x)-W+k+.012*noise(z/.5,y/.4,51),b=abs(y+h/2)-h/2+k-lift(x)+.006*noise(x/.6,z/.6,52),c=abs(z)-L+k+.018*noise(x/.5,y/.4,53);return min(max(a,b,c),0)+hypot(max(a,0),max(b,0),max(c,0))-k}
 const g=carve(f,[[-W-.02,-h-.02,-L-.02],[W+.02,.03,L+.02]],eyes,cell),color=[],gloss=[],WAX=lin(0xc22d26),WAX2=lin(0x8f1d1c)
 for(let i=0;i<g.pos.length;i+=3){const x=g.pos[i],y=g.pos[i+1],z=g.pos[i+2],[deep,lip]=eyeAt(eyes,x,y,z,min(max(0,-y),max(0,L-abs(z)))),red=st(W-wax-.02,W-wax+.02,abs(x)+.015*noise(z/.4,y/.3,54))
  let c=to(paste(x,y+seed*3,z,deep,lip),PALE,.35*st(.14,.02,min(L-abs(z),-y+.02))*(1-deep));c=to(c,to(WAX,WAX2,.7*st(-.1,.8,noise(z/.8,y/.5+x,55))),red);color.push(...c);gloss.push(red?max(.4,.62+.15*noise(z/.5,y,56)):max(.4,1.1-.4*deep+.12*noise(x/.8,z/.8,57)))
  // The hole ends `flat` metres under the top for the wheels; the light on it stays that of the deep one.
  if(y<-flat&&y>-h*.75&&abs(x)<W-wax-.02&&L-abs(z)>.12)for(const [a,b,e,r] of eyes)if(abs(b)<r&&hypot(x-a,y-b,z-e)<r*1.12&&abs(z)<L-.12){g.pos[i+1]=-flat-.006*(-y-flat)/r;break}}
 return {...g,color,gloss}
}
