// What stands at the trials' starts and finishes, made finer (version 33): the two pencils that carry the banner and the covers of the cookbooks one drives over.
// lib.cjs puts both into the web game's stagescape.js; places, heights and thickness stay the web game's, so nothing on a way changes.
import * as T from './node_modules/three/build/three.module.js'
import {isLean} from './pictures.js'
const {PI,sin,cos,abs,min,max,round,floor,hypot,sqrt}=Math
const hash=(a,b)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-floor(v)},S=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
// Rings [[height, f(angle) => radius]..] of n points; the last one is closed to a middle point when `lid`.
const skin=(R,n,lid=false,from=0,to=2*PI)=>{if(isLean()&&n>20)n=n===72||n===48?24:n===84?28:18;const P=[],U=[],I=[],round_=to-from>6.28,m=round_?n:n+1
 for(const [y,f] of R)for(let i=0;i<m;i++){const a=from+(to-from)*i/n,r=f(a,y);P.push(cos(a)*r,y,sin(a)*r);U.push(i/n,y)}
 for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){const a=j*m+i,b=j*m+(i+1)%m;I.push(a,a+m,b,b,a+m,b+m)}
 if(lid){const c=P.length/3,j=R.length-1;P.push(0,R[j][0],0);U.push(.5,0);for(let i=0;i<n;i++)I.push(j*m+i,c,j*m+(i+1)%m)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
// A pencil as tall as H, its foot at 0: six rounded sides with dark edges, gold bands, tooth marks near the top, a crimped ferrule, a rubbed eraser, a lump of
// modelling clay that holds it. put(kind,geometry,color): kind 0 paint, 1 metal, 2 rubber.
export function pencil(put,H,color,k=0){
 const top=H-.5,hex=a=>{const q=((a%(PI/3))+PI/3)%(PI/3)-PI/6;return .1255*(1+.095*(1/cos(q)-1)/.1547*.98)} // flat sides, soft edges
 const bites=Array.from({length:7},(_,i)=>[top-.35-1.1*hash(i,k+1),2*PI*hash(i,k+2),.05+.03*hash(i,k+3)])
 const body=(a,y)=>{let r=hex(a);for(const [b,t,w] of bites){const d=abs(((a-t+PI)%(2*PI)+2*PI)%(2*PI)-PI)*.13,e=(y-b);r-=.011*S(1-hypot(d/.06,e/w))}return r}
 const Y=[0];for(let y=.4;y<top-1.6;y+=.8)Y.push(y);for(let y=top-1.6;y<top;y+=isLean()?.1:.028)Y.push(y);Y.push(top)
 put(0,skin(Y.map(y=>[y,body]),72),color)
 const dark=new T.Color(color).multiplyScalar(.34).getHex(),gold=0xe8c46a
 for(let i=0;i<6;i++){const m=(i+.5)*PI/3+PI/6-PI/6;put(0,skin([[.03,a=>body(a,.03)+.0085],[top-1.7,a=>hex(a)+.0085]],4,false,i*PI/3-.13,i*PI/3+.13),dark)}
 for(const [y,h] of [[top-.09,.05],[top-.2,.1],[top-1.72,.06],[top-1.84,.03],[1.15,.03],[1.25,.07]])put(0,skin([[y-h/2,a=>hex(a)+.004],[y-h/2+.004,a=>hex(a)+.0125],[y+h/2-.004,a=>hex(a)+.0125],[y+h/2,a=>hex(a)+.004]],48),gold)
 // Ferrule: two crimped rings and a row of pressed notches.
 const F=[];for(let i=0,f=isLean()?9:26;i<=f;i++){const t=i/f,y=top-.03+.27*t,rib=.006*sin(t*PI*9)*(abs(t-.5)>.16?1:0);F.push([y,a=>.137+rib-(abs(t-.5)<.12?.007*S(.5+1.2*cos(a*14)):0)])}
 put(1,skin([[top-.03,()=>.122],...F,[top+.24,()=>.118]],84),0xd9c08a)
 // Eraser: rubbed down more on one side, smudged by graphite.
 const E=[[0,.119],[.1,.121],[.17,.119],[.215,.108],[.245,.085],[.26,.05]].map(([y,r])=>[top+.23+y,(a)=>r*(1+.03*sin(a*3+k)*S((y-.1)/.1))]);const e=skin(E,36,true),p=e.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>top+.33)p.setY(i,y-.38*(y-top-.33)*S(.5+4*(p.getX(i)*cos(k+1)+p.getZ(i)*sin(k+1))))}e.computeVertexNormals()
 put(2,e,0xe58a86)
 // The clay: pressed on with thumbs, low, no wider than the tape further up needs.
 const C=[];for(let i=0;i<=12;i++){const t=i/12;C.push([.15+.17*t-.02,a=>.255-.11*S(t)+.018*sin(a*5+k)*(1-t)+.012*sin(a*9+2*k)*(1-t)-.02*S(1-abs(t-.4)/.3)*max(0,sin(a*4+k*2))])}
 put(0,skin([[-.05,a=>.24],...C],60),[0x3f8f8a,0xd9603a][k%2])
}
// Worn cloth over what the web game printed: weave, a fold by the spine, rubbed corners and edges, two stains, one thumb. Drawn on the finished sheet of 2 x 2.
export function worn(c,w,h){
 const W=w/2,H=h/2,d=c.getImageData(0,0,w,h),p=d.data
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const q=(j*w+i)*4,b=(i>=W?1:0)+(j>=H?2:0),x=i%W,y=j%H,e=min(x,W-1-x,y,H-1-y)/H,cx=min(x,W-1-x)/H,cy=min(y,H-1-y)/H
  const n=.5+.25*sin(x*.021+b*2+2*sin(y*.017))+.25*sin(y*.033-x*.012+b),weave=(((i>>1)+(j>>1))&1?1:-1)*.035+.03*sin(i*1.57)+.02*(hash(i,j)-.5)
  const rub=max(0,1-e/(.004+.009*n+.012*hash(i>>1,j>>1)))*.8+max(0,1-hypot(cx,cy)/(.035+.03*n))*.9+(hash(i>>1,(j>>1)+b*77)>.9965?.5:0)
  const fold=-.2*max(0,1-abs(y/H-.945)/.006)+.1*max(0,1-abs(y/H-.957)/.006),light=1+weave+fold+.12*(n-.5)
  const stain=.16*S(1-abs(hypot(x/H-(.35+.6*hash(b,3)),y/H-(.2+.3*hash(b,4)))-.085)/.008)
  for(let k=0;k<3;k++){const v=p[q+k]*light*(1-stain*[.6,.9,1.2][k]);p[q+k]=max(0,min(255,v+(([214,196,164][k])-v)*min(.75,rub)))}
 }
 c.putImageData(d,0,0)
}
