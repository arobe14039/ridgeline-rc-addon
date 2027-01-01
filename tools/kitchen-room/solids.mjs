// What of the Kitchen's room is solid, for wheels, walls and roofs: kitchen-solid.bin, read by roomsolid.js.
//   node tools/kitchen-room/solids.mjs <folder of capture.cjs> <folders of ways.cjs: tunnel, mouse hole, pantry>
// A plumb line every quarter of a metre through all triangles of the room, as finely as they were made. What it passes
// through on each line is a list of solid pieces from the top down, each with its top and its underside in centimetres.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {family,read,placed} from './pack.mjs'
const RAW=process.argv[2],WAYS=process.argv.slice(3),APP=process.env.APP??path.join(path.dirname(fileURLToPath(import.meta.url)),'../../ridgeline/app'),{min,max,ceil,floor,abs,round}=Math
// Wider than the room: the mouse's den lies behind the west wall, its tunnel comes out behind the east one, and there is the pantry.
const X0=-160,Z0=-197,STEP=.25,W=2064,D=1513,MOST=16,DEEP=-46,meta=JSON.parse(fs.readFileSync(RAW+'/meta.json'))
// Hits of the lines, one list for all: line, height, sign (1: a face that looks up).
let N=1<<24,at=0,line=new Uint32Array(N),high=new Float32Array(N),sign=new Int8Array(N)
const grow=()=>{N*=2;const a=new Uint32Array(N),b=new Float32Array(N),c=new Int8Array(N);a.set(line);b.set(high);c.set(sign);line=a;high=b;sign=c}
function tri(ax,ay,az,bx,by,bz,cx,cy,cz){
 const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);if(abs(det)<1e-7)return
 const i0=max(0,ceil((min(ax,bx,cx)-X0)/STEP)),i1=min(W-1,floor((max(ax,bx,cx)-X0)/STEP)),j0=max(0,ceil((min(az,bz,cz)-Z0)/STEP)),j1=min(D-1,floor((max(az,bz,cz)-Z0)/STEP))
 for(let j=j0;j<=j1;j++){const z=Z0+j*STEP;for(let i=i0;i<=i1;i++){const x=X0+i*STEP+.0007,u=((x-ax)*(cz-az)-(z+.0011-az)*(cx-ax))/det,v=((bx-ax)*(z+.0011-az)-(bz-az)*(x-ax))/det;if(u<0||v<0||u+v>1)continue
  if(at===N)grow();line[at]=j*W+i;high[at]=ay+u*(by-ay)+v*(cy-ay);sign[at++]=det<0?1:-1}}
}
let count=0
for(const o of meta.list){const fam=family(o);if(!fam||fam==='print'||o.soft)continue
 const {position:P,index:I,stuff:S}=read(RAW,o)
 // The sky behind the windows, leaves and cloth give way.
 for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(S){const s=S[I[t]];if(s>5.5&&s<6.5||s>7.5&&s<8.5||s>10.5&&s<11.5)continue}tri(P[a],P[a+1],P[a+2],P[b],P[b+1],P[b+2],P[c],P[c+1],P[c+2]);count++}}
{const b=fs.readFileSync(RAW+'/under.f32'),U=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));for(let t=0;t<U.length;t+=9)if(U[t]>62)tri(...U.subarray(t,t+9))}
{const o=meta.list.find(o=>o.name==='wall worktops'),{position:P,index:I}=read(RAW,o);for(let t=0;t<I.length;t+=3)tri(...[0,1,2].flatMap(k=>[...P.subarray(I[t+k]*3,I[t+k]*3+3)]))}
for(const dir of WAYS)for(const o of JSON.parse(fs.readFileSync(dir+'/meta.json')).list){if(o.soft)continue
 for(const {position:P,index:I} of placed(read(dir,o),o))for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;tri(P[a],P[a+1],P[a+2],P[b],P[b+1],P[b+2],P[c],P[c+1],P[c+2]);count++}}
console.log(count,'triangles,',at,'hits')
// By line, then from the top down.
const first=new Uint32Array(W*D+1);for(let i=0;i<at;i++)first[line[i]+1]++;for(let i=0;i<W*D;i++)first[i+1]+=first[i]
const order=new Uint32Array(at),next=first.slice();for(let i=0;i<at;i++)order[next[line[i]]++]=i
const GAP=.85,most=new Uint8Array(W*D),tops=[],lows=[];let odd=0
for(let k=0;k<W*D;k++){
 const l=[...order.subarray(first[k],first[k+1])].sort((a,b)=>high[b]-high[a]),out=[]
 for(let i=0,deep=0,top=0,last=0;i<l.length;i++){const y=high[l[i]]
  if(sign[l[i]]>0){
   // An open sheet: nothing closed it, and the next thing begins well below.
   if(deep&&last-y>2.5){out.push([top,last-.25]);deep=0;odd++}
   if(!deep)top=y;deep++}
  else if(deep){deep--;if(!deep)out.push([top,y])}
  else out.push([y+.05,y]) // seen from below only
  last=y;if(i===l.length-1&&deep)out.push([top,last-.25])}
 // What nothing fits between is one piece; thin loose bits (a cable, a thread) are left out.
 const all=[];for(const [t,b] of out){const p=all.at(-1);if(p&&p[1]-t<GAP)p[1]=min(p[1],b);else all.push([t,b])}
 const keep=all.filter(([t,b])=>t-b>.04||t<-27.5).slice(-MOST)
 // Nobody may get out on top of the mouse's tunnel: it is solid up to the floor above it, and behind the walls up to where nobody comes.
 const X=k%W*STEP+X0,larder=X>=242&&((k/W)|0)*STEP+Z0<-62
 if(larder);else if(keep.length&&!(k%W*STEP+X0>=-142&&k%W*STEP+X0<242))keep[0][0]=0
 else{const f=keep.findIndex(([t])=>t<-27.5&&t>-28.6);if(f>=0&&keep[f+1]?.[0]<-31){keep[f][1]=keep[f+1][1];keep.splice(f+1,1)}}
 most[k]=keep.length;for(const [t,b] of keep){tops.push(round(max(DEEP,t)*100));lows.push(round(max(DEEP-1,min(b,t-.02))*100))}}
// Gaps between planks that are narrower than two lines are only drawn: where both neighbors to one side and the other have
// a floor at about the same height and this line has none, it gets one.
{const at=new Uint32Array(W*D+1);for(let k=0;k<W*D;k++)at[k+1]=at[k]+most[k]
 const near=(k,y)=>{for(let q=at[k];q<at[k+1];q++)if(abs(tops[q]-y)<45)return q;return -1},add=new Map();let filled=0
 for(let j=1;j<D-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(most[k]>=MOST)continue
  for(const s of [1,W])for(let q=at[k-s];q<at[k-s+1];q++){const r=near(k+s,tops[q]);if(r<0||tops[q]<-2750)continue;const y=round((tops[q]+tops[r])/2),b=max(lows[q],lows[r]);if(y-b>300)continue
   let free=near(k,y)<0;for(let e=at[k];e<at[k+1]&&free;e++)if(tops[e]>y-45&&lows[e]<y+20)free=false
   const l=add.get(k)??[];if(!free||l.some(p=>abs(p[0]-y)<45)||l.length+most[k]>=MOST)continue;l.push([y,b]);add.set(k,l);filled++}}
 const T=[],L=[];for(let k=0;k<W*D;k++){const l=[];for(let q=at[k];q<at[k+1];q++)l.push([tops[q],lows[q]]);const m=add.get(k);if(m){l.push(...m);l.sort((a,b)=>b[0]-a[0]);most[k]=l.length}for(const [t,b] of l){T.push(t);L.push(b)}}
 tops.length=lows.length=0;for(const v of T)tops.push(v);for(const v of L)lows.push(v);console.log(filled,'narrow gaps closed')}
// Each list as differences along the row, which packs well.
const T=Int16Array.from(tops),L=Int16Array.from(lows);
const head=Buffer.alloc(32);[X0,Z0,STEP,W,D,T.length].forEach((v,i)=>head.writeFloatLE(v,i*4))
const file=path.join(APP,'kitchen-solid.bin');const pad=Buffer.alloc((4-W*D%4)%4)
// High and low bytes apart, difference to the same layer of the line before.
const delta=A=>{const out=Buffer.alloc(A.length*2),was=new Int16Array(MOST+1);let n=0;for(let k=0;k<W*D;k++)for(let i=0;i<most[k];i++,n++){const j=most[k]-1-i,d=A[n]-was[j];was[j]=A[n];const z=(d<<1)^(d>>31);out[n]=z&255;out[A.length+n]=(z>>8)&255}return out}
const all=Buffer.concat([head,Buffer.from(most),pad,delta(T),delta(L)]);fs.writeFileSync(file,all)
// Poles and hollow legs, which wheels must not climb.
console.log((await import('./thin.mjs')).thin(file),'thin things')
const zlib=await import('node:zlib');console.log(T.length,'pieces,',odd,'open sheets,',(all.length/1048576).toFixed(1),'MB, packed',(zlib.brotliCompressSync(all,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:9}}).length/1048576).toFixed(2))
const h=[];for(const m of most)h[m]=(h[m]??0)+1;console.log('lines by number of pieces',h.join(' '))
