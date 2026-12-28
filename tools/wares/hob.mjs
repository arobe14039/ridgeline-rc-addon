// The kitchen pack of offroadscape.js: what stands round the sink and the hob
// and lies in the trials. Tops that wheels use keep their height.
import {ware,turned,tube,box,loft,sheet,lump,mix,step,cloud,noise} from './kit.mjs'
const {PI,sin,cos,abs,hypot,atan2}=Math
const book=(art,W,H,D,cloth,dark)=>()=>{const w=ware(),t=.13,back=D/2
 const skin={art,at:(x,y,z)=>[.5-z/D*.96,.5+x/W*.96]}
 for(const y of [t/2,H-t/2])w.add(box(W,t,D-.16,.045,2),y>1e-9&&y>H/2?skin:'dry',y>H/2?'#ffffff':cloth,[0,y,-.08])
 // The rounded spine with two raised bands, and the pages, a little hollow.
 w.add(sheet((u,v)=>{const a=(u-.5)*PI;return [W*(v-.5),H/2+H/2*sin(a),back-.2+.2*cos(a)]},14,1,{flip:true}),'dry',cloth)
 for(const s of [-1,1])w.add(sheet((u,v)=>{const a=(u-.5)*PI;return [s*W/2,H/2+H/2*sin(a)*(1-v*.24),back-.2+.2*cos(a)*(1-v*.6)]},14,1,{flip:s>0}),'dry',dark)
 for(const x of [-.36,-.2,.2,.36])w.add(tube(Array.from({length:9},(_,i)=>{const a=(i/8-.5)*PI*.92;return [x*W,H/2+(H/2-.005)*sin(a),back-.2+.2*cos(a)]}),.03,{n:6,steps:10}),'satin','#d9ab56')
 const pages=([x,y,z])=>mix('#f1e4c6','#cbb184',.35+.65*abs(noise(x*.2,y*46,z*.2)))
 w.add(box(W-.24,H-2*t+.02,D-.42,.02,1),'dry',pages,[0,H/2,-.12])
 for(let i=1;i<9;i++)w.add(box(W-.225,.008,D-.405,.002,1),'dry','#b99c6c',[0,t+(H-2*t)*i/9,-.12])
 w.add(box(.2,.02,1.1,.006,1),'dry','#c8432f',[W*.14,H*.52,-back-.2],[.5,0,0]);return w}
export const hob={
 board(){const w=ware();w.add(box(12.86,1.18,7.04,.16,3),{art:'board',at:(x,y,z)=>[.5+x/13.2,.5+z/7.4*.93+(y-.59)*.03]},null,[0,.59,0]);return w},
 book1:book('cloth1',6.78,1.11,4.66,'#7d2f26','#5e211b'),book2:book('cloth2',6.78,.7,4.66,'#28585c','#1b4043'),
 casserole(){const w=ware(),C=([x,y,z],n)=>{let c=mix('#c4663a','#a24a27',.4+.6*cloud(x*.7,y*1.4,z*.7));return c},G='#e9d3a4'
   w.add(turned([[0,.1],[3.3,.08],[3.5,0,{k:3}],[3.8,.1],[4.12,.55],[4.24,1.2],[4.24,1.72,{k:2}],[4.32,1.78,{k:3}],[4.32,1.92,{k:3}],[4.2,1.98]],{n:88,color:C}),'satin',null)
   w.add(turned([[4.26,1.5],[4.285,1.55],[4.26,1.6]],{n:88,fine:1}),'glaze',G)
   for(const s of [-1,1])w.add(tube([[s*4.05,1.35,-1.15],[s*4.8,1.5,-.95],[s*5.05,1.55,0],[s*4.8,1.5,.95],[s*4.05,1.35,1.15]],t=>[.24,.17],{n:14,steps:24}),'satin',C)
   w.add(turned([[4.12,1.94],[4.2,1.98,{k:2}],[4.18,2.06,{k:2}],[3.7,2.24],[2.2,2.54],[.9,2.66],[.62,2.68]],{n:88,color:p=>{const r=hypot(p[0],p[2]);return abs(r-3.3)<.1||abs(r-1.6)<.07?G:C(p)}}),'satin',null)
   w.add(turned([[.62,2.66],[.42,2.72],[.4,2.8],[.72,2.9,{k:3}],[.74,3.0,{k:3}],[.5,3.09],[0,3.1]],{n:36,color:C}),'satin',null);return w}
}
