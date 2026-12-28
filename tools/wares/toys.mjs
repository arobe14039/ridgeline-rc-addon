// Toys of wood and tin, and the rubber duck of the sink.
import {ware,turned,tube,box,sheet,loft,lump,mix,step,cloud,noise,cut,T} from './kit.mjs'
const {PI,sin,cos,abs,min,max,hypot,atan2,sqrt}=Math
const WOOD=([x,y,z])=>mix('#e0b277','#bd8243',.45+.8*noise(x*1.5,y*8,z*8)),INK='#2b2530',RED='#c8432f',BLUE='#3767ac',TEAL='#2f8583',YEL='#e9ae2e',CREAM='#f6ecd6',BLACK='#25262c'
// A turned wheel whose axle runs along x.
const wheel=(w,x,y,z,r,wide,side,tire,hub,skin='satin')=>{const h=wide/2;w.add(turned([[0,h*.7,{c:'#e0b052'}],[r*.12,h*.72],[r*.16,h*.4,{s:1,c:hub}],[r*.55,h*.5],[r*.62,h*.95,{s:1,c:tire}],[r*.88,h],[r,h*.6,{k:3}],[r,-h*.6,{k:3}],[r*.88,-h],[0,-h]].reverse().map(([a,b,o],i,l)=>[a,b,{s:o?.s,k:o?.k,c:i===0?tire:undefined}]),{n:r>.33?28:r>.2?22:18,fine:r>.2?2:1,color:([X,Y,Z])=>{const q=hypot(X,Z)/r;return Y>0&&q<.14?'#e0b052':Y>0&&q<.6?hub:tire}}).rotateZ(-side*PI/2),skin,null,[x,y,z])}
const eye=(w,at,r,look=[0,0,0])=>{w.add(lump([r,r,r],{n:14,m:10}),'gloss',INK,at,look)}
const wagon=(w,L)=>{ // A flat wooden wagon that runs along z.
 w.add(box(.86,.13,L*2-.1,.05),'matt',([x,y,z])=>mix('#e0b277','#bd8243',.45+.8*noise(x*8,y*8,z*1.2)),[0,.5,0]);for(const s of [-1,1])w.add(box(.96,.24,.16,.05),'matt',WOOD,[0,.57,s*(L-.13)])
 w.add(box(.5,.2,L*1.45,.05),'satin',BLACK,[0,.36,0])
 for(const s of [-1,1]){for(const z of [-.56,.56])wheel(w,s*.43,.28,z,.28,.2,s,BLACK,'#7a7f88');w.add(turned([[0,0],[.13,0,{k:2}],[.13,.1,{k:2}],[0,.11]],{n:18}).rotateX(s*PI/2),'chrome','#c9ccd0',[0,.36,s*(L-.09)])}}
const car=(w,kind,color,dark)=>{ // Rides on the wagon, nose toward +z. Wide .74, long 1.6.
 const y=.62,side=kind==='pickup'?[[-.8,.2],[-.78,.5],[-.12,.52],[-.08,.8],[.2,.82],[.42,.5],[.74,.42],[.8,.2],[.74,.1],[-.76,.1]]:[[-.8,.2],[-.78,.52],[-.6,.78],[.14,.82],[.42,.52],[.74,.44],[.8,.22],[.74,.1],[-.76,.1]]
 w.add(cut(side.map(([z,h])=>[z,h]),.7,.07,{k:3}).rotateY(-PI/2),'glaze',color,[0,y,0])
 const glass='#24344a',W=.352;const pane=kind==='pickup'?[[.0,.54],[.0,.74],[.17,.76],[.32,.54]]:[[-.62,.54],[-.5,.72],[-.26,.74],[-.26,.54]]
 for(const s of [-1,1]){w.add(cut(pane,.02,.006).rotateY(-PI/2),'gloss',glass,[s*W,y,0]);if(kind!=='pickup')w.add(cut([[-.18,.54],[-.18,.74],[.12,.75],[.3,.54]],.02,.006).rotateY(-PI/2),'gloss',glass,[s*W,y,0]);w.add(box(.02,.03,1.3,.008,1),'satin',CREAM,[s*W,y+.36,-.02]);w.add(lump([.055,.055,.03],{n:12,m:8}),'gloss','#fff0c4',[s*.24,y+.32,.775]);w.add(box(.1,.06,.03,.01,1),'gloss','#b01e1c',[s*.24,y+.36,-.79])
   for(const z of [-.47,.47]){w.add(turned([[0,.03],[.2,.03,{k:2}],[.21,0]],{n:22}).rotateZ(-s*PI/2),'dry',dark,[s*.335,y+.14,z]);wheel(w,s*.36,y+.12,z,.165,.12,s,BLACK,'#d8dbe0')}}
 const front=kind==='pickup'?[.31,.655,-.79]:[.28,.67,-.75];w.add(box(.52,.3,.02,.008,1),'gloss',glass,[0,y+front[1],front[0]],[front[2],0,0]);w.add(box(.52,.2,.02,.008,1),'gloss',glass,[0,y+.66,kind==='pickup'?-.105:-.7],[kind==='pickup'?.1:.62,0,0])
 w.add(box(.6,.06,.07,.025),'chrome','#d5d8dc',[0,y+.17,.8]);w.add(box(.6,.06,.07,.025),'chrome','#d5d8dc',[0,y+.17,-.8]);w.add(box(.3,.09,.02,.008,1),'chrome','#9da2aa',[0,y+.31,.785])
 if(kind==='pickup'){w.add(box(.54,.02,.56,.006,1),'dry',dark,[0,y+.525,-.46]);for(const s of [-1,1])w.add(box(.07,.13,.66,.03),'glaze',color,[s*.315,y+.57,-.45]);w.add(box(.66,.13,.07,.03),'glaze',color,[0,y+.57,-.76]);for(const z of [-.62,-.46,-.3])w.add(turned([[0,0],[.08,0,{k:2}],[.08,.4,{k:2}],[0,.4]],{n:12}).rotateZ(PI/2).translate(.2,0,0),'matt','#b67d40',[0,y+.6,z])}
 else{w.add(box(.5,.03,.6,.012,1),'chrome','#b9bdc4',[0,y+.85,-.18]);w.add(box(.4,.13,.42,.05),'matt','#b67d40',[0,y+.92,-.2]);for(const z of [-.32,-.08])w.add(box(.42,.14,.035,.012,1),'satin','#5a3520',[0,y+.92,z])}}
const mouse=(w,body,ear,tail,turn=0)=>{ // Nose toward +z, 1.1 wide and 1.9 long without the tail.
 const first=w.parts.length
 w.add(loft([[0,.34,-.92,.12,.12],[0,.5,-.8,.4,.36],[0,.57,-.35,.55,.46],[0,.54,.15,.52,.42],[0,.47,.6,.34,.29],[0,.42,.9,.15,.13],[0,.41,1.0,.05,.05]],{n:26,rings:5,side:[1,0,0]}),'satin',body)
 for(const s of [-1,1]){w.add(turned([[0,-.02],[.21,-.02,{k:2}],[.27,.03,{k:3}],[.23,.08,{k:2}],[.17,.05,{c:ear}],[0,.04]].map((p,i)=>i?p:[0,-.02,{c:body}]),{n:24,fine:2}).rotateX(PI/2-.2),'satin',null,[s*.34,.98,.22],[0,s*.3,-s*.25]);w.add(lump([.055,.06,.045],{n:10,m:8}),'gloss',INK,[s*.2,.62,.72])
   for(const z of [-.5,.42])wheel(w,s*.5,.18,z,.18,.13,s,BLACK,YEL)
   for(const h of [-.03,.05])w.add(tube([[s*.08,.39+h,.94],[s*.34,.43+h*2.4,.96]],.009,{n:4,steps:1}),'dry',INK)}
 w.add(lump([.09,.08,.075],{n:12,m:8}),'gloss',ear,[0,.44,1.02]);w.add(tube(tail,t=>.05-.025*t,{n:8,steps:22}),'satin',ear)
 for(const {g} of w.parts.slice(first))g.rotateY(turn)}
export const toys={
 bee(){const w=ware()
   // Nose toward -x is where the string hangs; it rolls on two wings and a wheel.
   w.add(sheet((u,v)=>{const a=u*2*PI,x=-1.9+3.3*v,r=.92*sqrt(max(0,1-abs((v-.52)/.52)**2.6));return [x,1.55+r*cos(a),r*.92*sin(a)]},36,30,{color:([x])=>x>.35?YEL:(Math.floor((x+1.9)*2.35)%2?YEL:'#3a2a20'),solid:true}),'satin',null)
   w.add(lump([.86,.86,.84],{n:32,m:20}),'satin',YEL,[1.15,1.78,0]);for(const s of [-1,1]){w.add(lump([.12,.2,.17],{n:14,m:10}),'gloss',CREAM,[1.72,2.04,s*.42]);eye(w,[1.82,2.05,s*.44],.1);w.add(tube([[1.2,2.5,s*.24],[1.3,2.86,s*.36],[1.36,2.96,s*.38]],.045,{n:8,steps:8}),'satin','#3a2a20');w.add(lump([.18,.18,.18],{n:16,m:10}),'glaze',RED,[1.38,3.02,s*.4])
     // Wings on the upper side, green wheels below.
     const wing=cut([[0,-.2],[.7,-.52],[1.35,-.3],[1.45,.2],[1.05,.55],[.35,.42]],.12,.05,{smooth:48}).rotateX(-PI/2);w.add(wing,'satin','#f4d98c',[-.15,2.15,s*.55],[s*.42,s>0?-PI/2:PI/2,0]);
     w.add(turned([[0,-.13,{c:'#6d9438'}],[.78,-.13,{k:2}],[.86,-.06,{k:2}],[.86,.06,{k:2}],[.78,.13,{k:2}],[.6,.13,{s:1}],[.56,.08],[.2,.08,{s:1}],[.18,.17,{c:YEL,k:2}],[0,.18]],{n:40,fine:2}).rotateX(s*PI/2),'satin',null,[.35,.86,s*1.12])}
   w.add(tube([[.35,.86,-1.1],[.35,.86,1.1]],.09,{n:10,steps:1}),'matt','#bd8243');w.add(box(.5,.9,.6,.1),'satin',YEL,[.35,1.0,0]);w.add(turned([[0,-.12],[.34,-.12,{k:2}],[.36,0],[.34,.12,{k:2}],[0,.12]],{n:28}).rotateX(PI/2),'satin','#6d9438',[-1.25,.36,0]);w.add(box(.3,.7,.1,.04),'satin','#3a2a20',[-1.25,.72,.18]);w.add(box(.3,.7,.1,.04),'satin','#3a2a20',[-1.25,.72,-.18])
   w.add(lump([.2,.16,.2],{n:14,m:8}),'satin',RED,[2.0,1.66,0])
   w.add(tube([[1.2,.98,.1],[1.8,.5,.3],[2.3,.08,.7],[2.7,.06,1.3],[2.3,.06,1.75],[1.6,.06,1.5],[1.7,.06,1.0],[2.3,.06,1.0]],.045,{n:7,steps:46}),'dry','#8a5a34');w.add(lump([.12,.12,.12],{n:12,m:8}),'glaze',RED,[2.36,.12,1.0]);return w},
 // The railway. The engine looks toward +x like the scan before it.
 engine(){const w=ware(),G=TEAL,K='#23262c'
   w.add(box(3.1,.14,.92,.05),'matt',WOOD,[-.06,.47,0]);w.add(box(2.5,.2,.5,.05),'satin',K,[-.05,.32,0])
   w.add(turned([[0,-1.0,{c:G}],[.36,-1.0,{k:2}],[.4,-.95],[.4,.5]],{n:36,fine:2}).rotateZ(-PI/2),'glaze',null,[.25,.9,0]);w.add(turned([[.4,.0,{c:K}],[.43,.02,{k:2}],[.43,.52,{k:2}],[.4,.56],[.32,.57,{s:1}],[.3,.6],[0,.62]],{n:36,fine:2}).rotateZ(-PI/2),'satin',null,[.75,.9,0])
   for(const x of [-.55,-.05,.45])w.add(turned([[.4,-.03],[.418,-.03,{k:2}],[.418,.03,{k:2}],[.4,.03]],{n:36,fine:1}).rotateZ(-PI/2),'brass','#e0b052',[x,.9,0])
   w.add(turned([[.13,1.2,{c:K}],[.14,1.34],[.19,1.4,{k:2}],[.2,1.44],[.15,1.45,{s:1}],[.12,1.38],[0,1.36]],{n:22}),'satin',null,[1.05,0,0]);w.add(turned([[.15,1.26],[.15,1.34],[.1,1.42],[0,1.44]],{n:20}),'brass','#e0b052',[.4,0,0]);w.add(turned([[.1,1.26],[.1,1.36,{k:2}],[0,1.4]],{n:16}),'glaze',RED,[-.2,0,0])
   w.add(turned([[0,0],[.1,0,{k:2}],[.1,.05,{k:2}],[.06,.09],[0,.09]],{n:16}).rotateZ(-PI/2),'brass','#fff0c4',[1.36,1.02,0])
   // The cab, open at the back, with a red roof.
   for(const s of [-1,1])w.add(cut([[-1.42,.54],[-.68,.54],[-.68,1.28],[-1.42,1.28]],.08,.02,{holes:[[-1.05,1.0,.16]]}),'glaze',G,[0,0,s*.4]);w.add(box(.08,.74,.8,.02),'glaze',G,[-.7,.91,0]);w.add(sheet((u,v)=>[-1.52+.96*v,1.26+.17*cos((u-.5)*2.4),(u-.5)*1.02],14,1,{flip:true}),'glaze',RED);w.add(sheet((u,v)=>[-1.52+.96*v,1.2+.17*cos((u-.5)*2.4),(u-.5)*1.02],14,1),'glaze','#8f2c20');for(const x of [-1.52,-.56])w.add(sheet((u,v)=>[x,1.2+.06*v+.17*cos((u-.5)*2.4),(u-.5)*1.02],14,1,{flip:x<-1}),'glaze',RED)
   for(const s of [-1,1]){for(const [x,r] of [[-1.05,.28],[-.35,.28],[.35,.28],[1.05,.22]])wheel(w,x,r,s*.42,r,.16,1,RED,YEL);w.parts.slice(-4).forEach(({g},i)=>{const [x,r]=[[-1.05,.28],[-.35,.28],[.35,.28],[1.05,.22]][i];g.translate(-x,-r,-s*.42).rotateY(-s*PI/2).translate(x,r,s*.42)});w.add(box(1.5,.05,.03,.012,1),'chrome','#c9ccd0',[-.35,.25,s*.515])}
   w.add(turned([[0,0],[.15,0,{k:2}],[.15,.12,{k:2}],[0,.13]],{n:18}).rotateZ(-PI/2),'chrome','#c9ccd0',[1.49,.4,0]);w.add(box(.1,.24,.9,.04),'satin',RED,[1.47,.44,0]);w.add(turned([[0,0],[.12,0,{k:2}],[.12,.1,{k:2}],[0,.1]],{n:18}).rotateZ(PI/2),'chrome','#c9ccd0',[-1.58,.4,0]);return w},
 tender(){const w=ware();w.add(box(1.6,.13,.92,.05),'matt',WOOD,[0,.5,0]);w.add(box(1.2,.2,.5,.05),'satin','#23262c',[0,.34,0]);w.add(box(1.44,.6,.84,.09,3),'glaze',TEAL,[0,.86,0]);for(const s of [-1,1]){w.add(turned([[0,.0],[.23,0,{s:1}],[.23,.012,{s:1}],[0,.012]],{n:28}).rotateX(s*PI/2).scale(1,1,1),{art:'number',at:(x,y)=>[.5+s*x/.5,.5-y/.5]},null,[0,.86,s*.416]);w.add(box(1.36,.03,.02,.008,1),'brass','#e0b052',[0,1.1,s*.42]);w.add(box(1.36,.03,.02,.008,1),'brass','#e0b052',[0,.62,s*.42])}
   for(let i=0;i<34;i++){const r=.09+.05*((i*7%5)/5);w.add(lump([r,r*.8,r*.9],{n:6,m:4,bump:d=>1+.25*noise(d[0]*2+i,d[1]*2,d[2]*2)}),'satin',i%4?'#2c2d34':'#43454e',[-.58+(i%8)*.166,1.17+.05*sin(i*3)+.05*((i*5)%3)/2,-.27+Math.floor(i/8)*.135],[i,i*2,0])}
   for(const s of [-1,1])for(const x of [-.46,.46]){const k=w.parts.length;wheel(w,0,0,0,.28,.16,1,RED,YEL);w.parts[k].g.rotateY(-s*PI/2).translate(x,.28,s*.42)}
   for(const s of [-1,1])w.add(turned([[0,0],[.12,0,{k:2}],[.12,.1,{k:2}],[0,.1]],{n:18}).rotateZ(-s*PI/2),'chrome','#c9ccd0',[s*.78,.4,0]);return w},
 wagonred(){const w=ware();wagon(w,1.1);car(w,'van',RED,'#6e2018');return w},
 wagonblue(){const w=ware();wagon(w,1.12);car(w,'pickup',BLUE,'#1e3a66');return w},
 bunny(){const w=ware(),F='#f1e3cc',S='#d9bf9a';kart(w,TEAL,'#1f5f5f');rider(w,F,S)
   for(const s of [-1,1]){w.add(loft([[s*.2,2.35,-.08,.1,.08],[s*.26,2.66,-.12,.16,.09],[s*.32,3.0,-.2,.13,.07],[s*.34,3.16,-.24,.04,.03]],{n:14,rings:4}),'dry',F);w.add(loft([[s*.205,2.44,-.0,.05,.03],[s*.262,2.68,-.045,.09,.03],[s*.315,2.95,-.135,.07,.03],[s*.33,3.06,-.18,.02,.02]],{n:10,rings:4}),'dry','#e6a08c')}
   w.add(lump([.08,.06,.06],{n:12,m:8}),'satin','#d9705c',[0,1.98,.56]);for(const s of [-1,1])w.add(lump([.13,.1,.1],{n:12,m:8}),'dry','#fbf3e2',[s*.09,1.88,.5]);w.add(box(.13,.11,.04,.02),'satin','#fffaf0',[0,1.78,.52]);w.add(lump([.18,.18,.18],{n:14,m:10}),'dry','#fbf3e2',[0,1.05,-1.12]);return w},
 chicken(){const w=ware(),F='#f6ecd6';kart(w,'#e2762a','#9c4a16');rider(w,F,'#e6d3ae')
   for(const [y,z,r] of [[2.56,.16,.15],[2.66,-.04,.17],[2.56,-.24,.14]])w.add(lump([.07,r*1.15,r],{n:14,m:10}),'satin',RED,[0,y,z]);w.add(loft([[0,1.98,.42,.16,.1],[0,1.96,.62,.12,.08],[0,1.92,.8,.02,.02]],{n:12,rings:4,side:[1,0,0]}),'satin',YEL);for(const s of [-1,1]){w.add(lump([.06,.12,.05],{n:10,m:8}),'satin',RED,[s*.06,1.77,.52]);w.add(loft([[s*.42,1.4,.1,.08,.16],[s*.56,1.25,-.1,.08,.24],[s*.58,1.15,-.4,.05,.12]],{n:12,rings:4}),'dry','#e6d3ae')}for(const a of [-.4,0,.4])w.add(loft([[a*.3,1.3,-.5,.1,.06],[a*.8,1.7,-.86,.12,.05],[a,1.95,-.9,.03,.03]],{n:10,rings:4}),'dry',F);return w},
 mouseteal(){const w=ware();mouse(w,TEAL,'#f0a78c',[[0,.36,-.88],[.05,.2,-1.3],[.45,.07,-1.5],[.95,.05,-1.3],[1.25,.05,-1.5]]);return w},
 mousepink(){const w=ware();mouse(w,'#d9708c','#f6d3c4',[[0,.36,-.88],[-.1,.22,-1.3],[.1,.12,-1.7],[-.05,.07,-2.05],[.05,.05,-2.2]],PI/2);return w},
 mouseyellow(){const w=ware();mouse(w,YEL,'#e2762a',[[0,.36,-.88],[-.1,.16,-1.15],[-.4,.07,-1.2],[-.66,.05,-1.05]],PI/4);return w},
 dog(){const w=ware(),F='#d9a05c',E='#7a4a28',C='#f6ecd6' // A tin puppy with a key in its side.
   w.add(loft([[0,.52,-.5,.1,.1],[0,.56,-.38,.26,.24],[0,.6,0,.3,.28],[0,.66,.26,.27,.26],[0,.7,.4,.1,.1]],{n:22,rings:5,side:[1,0,0]}),'glaze',F);w.add(lump([.32,.3,.29],{n:26,m:18}),'glaze',F,[0,1.06,.3]);w.add(lump([.18,.14,.17],{n:18,m:12}),'glaze',C,[0,.97,.55]);w.add(lump([.065,.05,.045],{n:12,m:8}),'gloss',INK,[0,1.05,.7])
   for(const s of [-1,1]){eye(w,[s*.13,1.13,.54],.042);w.add(loft([[s*.24,1.28,.24,.05,.1],[s*.36,1.16,.24,.05,.14],[s*.4,.94,.26,.04,.12],[s*.39,.86,.27,.02,.04]],{n:12,rings:4,side:[1,0,0]}),'glaze',E);for(const z of [-.28,.26]){w.add(tube([[s*.17,.5,z],[s*.19,.12,z]],t=>.1-.01*t,{n:12,steps:3}),'glaze',F);w.add(lump([.12,.09,.15],{n:14,m:8}),'glaze',C,[s*.19,.09,z+.04])}}
   w.add(tube([[0,.66,-.44],[0,.86,-.6],[0,1.06,-.58]],t=>.07-.03*t,{n:10,steps:8}),'glaze',E);w.add(turned([[.27,-.04],[.31,-.03,{k:2}],[.31,.03,{k:2}],[.27,.04]],{n:26,fine:1}),'satin',RED,[0,.82,.26],[.35,0,0]);w.add(lump([.05,.055,.03],{n:12,m:8}),'brass','#e0b052',[0,.72,.56])
   w.add(tube([[.28,.62,-.02],[.4,.62,-.02]],.028,{n:8,steps:1}),'chrome','#c9ccd0');for(const s of [-1,1])w.add(turned([[.05,-.014],[.095,-.014,{k:2}],[.095,.014,{k:2}],[.05,.014]],{n:16,fine:1}).rotateZ(PI/2),'brass','#e0b052',[.43,.62+s*.085,-.02]);return w},
 // A bath duck with a car's own sense of proportion.
 duck(){const w=ware(),Y=([x,y,z])=>mix('#f2be2e','#dd9a18',.25+.35*cloud(x*.6,y*.6,z*.6))
   w.add(sheet((u,v)=>{const a=u*2*PI,t=v,z=-4.0+7.3*t,up=t<.32?1.35*(1-t/.32)**1.6:0,r=sqrt(max(0,1-abs((t-.52)/(t<.52?.52:.48))**2.5)),h=2.35*r;return [3.02*r**.9*sin(a)*(t<.3?.35+.65*(t/.3)**.7:1),max(.0,2.1+up+h*(cos(a)>0?cos(a)*.86:cos(a)*.95)),z]},44,34,{solid:true}),'glaze',Y);w.add(loft([[0,3.1,.55,2.85,2.75],[0,3.55,.7,2.55,2.45],[0,4.05,.95,2.0,1.95],[0,4.6,1.2,1.62,1.6],[0,5.4,1.35,1.55,1.55]],{n:40,rings:5,side:[1,0,0]}),'glaze',Y)
   w.add(lump([2.02,1.98,1.98],{n:44,m:28}),'glaze',Y,[0,6.0,1.35])
   w.add(loft([[0,5.55,2.7,.95,.42],[0,5.5,3.3,1.0,.34],[0,5.55,3.85,.72,.22],[0,5.62,4.2,.2,.1]],{n:20,rings:6,side:[1,0,0]}),'glaze','#e2662a');w.add(loft([[0,5.18,2.7,.8,.3],[0,5.12,3.3,.8,.22],[0,5.16,3.72,.4,.12],[0,5.18,3.86,.1,.05]],{n:18,rings:5,side:[1,0,0]}),'glaze','#b94a1c')
   for(const s of [-1,1]){w.add(lump([.3,.4,.18],{n:20,m:14}),'gloss','#fbf5e6',[s*.82,6.5,2.98],[-.25,s*.38,0]);w.add(lump([.19,.27,.12],{n:16,m:12}),'gloss',INK,[s*.86,6.46,3.13],[-.25,s*.38,0]);w.add(lump([.06,.07,.05],{n:8,m:6}),'gloss','#ffffff',[s*.82,6.6,3.24]);
     w.add(loft([[s*2.62,3.3,1.35,.12,.2],[s*2.8,3.2,.95,.34,.72],[s*2.94,3.1,.1,.4,1.0],[s*2.86,3.3,-1.0,.34,.8],[s*2.62,3.65,-1.8,.24,.45],[s*2.45,3.95,-2.3,.08,.12]],{n:18,rings:6,side:[1,0,0]}),'glaze',Y);}
   w.add(turned([[0,0],[.7,0,{k:2}],[.7,.03]],{n:24}),'dry','#a8741a');return w}
}
// Two seats' worth of racing for a rabbit and a hen.
function kart(w,color,dark){
 w.add(loft([[0,.5,-1.08,.3,.12],[0,.55,-.95,.72,.26],[0,.58,-.2,.82,.32],[0,.52,.5,.66,.27],[0,.44,1.05,.38,.18],[0,.42,1.22,.08,.05]],{n:26,rings:6,side:[1,0,0]}),'glaze',color)
 for(const s of [-1,1]){w.add(box(.07,.02,1.5,.008,1),'satin',CREAM,[s*.2,.86,-.1]);for(const [z,r] of [[-.72,.38],[.72,.32]])wheel(w,s*1.08,r,z,r,.4,s,BLACK,CREAM,'satin')}
 for(const z of [-.72,.72])w.add(tube([[-1,z<0?.38:.32,z],[1,z<0?.38:.32,z]],.07,{n:10,steps:1}),'chrome','#b9bdc4')
 w.add(turned([[0,0],[.16,0,{k:2}],[.17,.02],[0,.03]],{n:22}).rotateX(PI/2-.7),'satin',CREAM,[0,.66,.93]);w.add(turned([[.62,.8,{c:dark}],[.68,.84,{k:3}],[.66,.95,{k:3}],[.58,.93]],{n:36,fine:2}),'satin',null,[0,0,-.18]);w.add(tube([[0,.8,.44],[0,1.16,.28]],.045,{n:8,steps:1}),'chrome','#b9bdc4');w.add(turned([[.17,-.035],[.24,-.035,{k:3}],[.24,.035,{k:3}],[.17,.035]],{n:26,fine:2}),'satin',BLACK,[0,1.17,.27],[.9,0,0]);w.add(tube([[.45,.55,-.85],[.55,.6,-1.18]],.08,{n:12,steps:2}),'chrome','#c9ccd0');w.add(tube([[-.45,.55,-.85],[-.55,.6,-1.18]],.08,{n:12,steps:2}),'chrome','#c9ccd0')
}
function rider(w,fur,dark){
 w.add(lump([.52,.62,.46],{n:26,m:18}),'dry',([x,y,z])=>z>.2&&abs(x)<.32?mix(fur,'#ffffff',.3):fur,[0,1.16,-.2]);w.add(lump([.52,.48,.48],{n:30,m:20}),'dry',fur,[0,2.08,.04]);for(const s of [-1,1]){w.add(tube([[s*.42,1.42,-.1],[s*.5,1.22,.12],[s*.22,1.2,.3]],t=>.12-.02*t,{n:12,steps:10}),'dry',dark);w.add(lump([.12,.12,.12],{n:12,m:8}),'dry',fur,[s*.2,1.2,.32]);eye(w,[s*.2,2.16,.46],.07);w.add(lump([.022,.025,.02],{n:6,m:5}),'gloss','#ffffff',[s*.18,2.2,.52])}
 w.add(turned([[.3,-.06],[.37,-.05,{k:3}],[.37,.05,{k:3}],[.3,.06]],{n:30,fine:2}),'dry',RED,[0,1.66,-.06]);w.add(loft([[.1,1.66,-.4,.1,.06],[.26,1.6,-.72,.13,.05],[.3,1.66,-1.0,.14,.04],[.32,1.68,-1.04,.04,.02]],{n:12,rings:4,side:[1,0,0]}),'dry',RED)
}
