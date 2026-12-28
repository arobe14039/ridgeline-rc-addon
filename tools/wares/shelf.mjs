// What stands on the worktop beside the hob and the sink: pots and pans, the
// tea things, tins, a bottle of cleaner, and the tires of the stacks.
import {ware,turned,tube,box,sheet,cut,crease,mix,step,cloud,noise,T} from './kit.mjs'
import {can} from './goods.mjs'
const {PI,sin,cos,abs,max,hypot,exp,atan2}=Math
const pack=(a,b,q=5)=>t=>{const s=sin(t),c=cos(t);return (abs(s/a)**q+abs(c/b)**q)**(-1/q)}
const WOOD=([x,y,z])=>mix('#b9793e','#8a5226',.45+.8*noise(x*1.3,y*5,z*5)),CREAM='#f5ecd8',GOLD='#cf9a45'
// Moves the corners of a part: for spouts and lips a lathe cannot turn.
const bend=(g,f)=>{const P=g.attributes.position;for(let i=0;i<P.count;i++)P.setXYZ(i,...f(P.getX(i),P.getY(i),P.getZ(i)));return g}
export const shelf={
 pot(){const w=ware(),C=([x,y,z])=>mix('#d8824c','#b05c30',.4+.7*cloud(x*.5,y*.35,z*.5)),n=84
   w.add(turned([[0,.12],[3.2,.1],[3.42,0,{k:3}],[3.66,.12,{k:4}],[3.78,.5],[3.8,1.4],[3.8,4.9],[3.84,5.02,{k:3}],[3.96,5.08,{k:3}],[3.98,5.2,{k:3}],[3.9,5.28,{k:3}],[3.78,5.28]],{n,color:C}),'brass',null)
   w.add(turned([[3.98,5.3],[4.06,5.34,{k:3}],[4.06,5.46,{k:3}],[3.96,5.52,{k:3}],[3.5,5.66],[3.36,5.8,{k:3}],[2.9,6.1],[1.6,6.55],[.5,6.72],[0,6.74]],{n,color:C}),'brass',null)
   w.add(turned([[.62,6.66,{c:GOLD}],[.64,6.76,{k:3}],[.4,6.84],[.3,7.05],[.34,7.2,{s:1}]],{n:36}),'brass')
   w.add(turned([[.36,7.14],[.7,7.3,{k:4}],[.86,7.62],[.8,7.98],[.5,8.24],[0,8.31]],{n:36,color:WOOD}),'satin',null)
   for(const s of [-1,1]){
     w.add(tube([[s*3.72,4.1,-1.05],[s*4.3,4.24,-1.0],[s*4.72,4.32,-.5],[s*4.8,4.34,0],[s*4.72,4.32,.5],[s*4.3,4.24,1.0],[s*3.72,4.1,1.05]],.19,{n:14,steps:36}),'brass',GOLD)
     for(const z of [-1,1]){w.add(cut([[-.42,-.34],[.42,-.34],[.42,.34],[-.42,.34]],.1,.045,{smooth:20}),'brass',GOLD,[s*3.66,4.1,z*1.05],[0,s*(PI/2-z*s*.27*s),0]);for(const y of [-.17,.17])w.add(turned([[.09,0],[.08,.05,{k:2}],[0,.08]],{n:12}).rotateX(PI/2),'brass','#e2b566',[s*3.73*cos(z*.28),4.1+y,s*3.73*sin(z*.28)*s],[0,s*(PI/2-z*s*.28*s),0])}}
   return w},
 // Teal enamel, chipped nowhere, with a wooden grip on a steel bow.
 kettle(){const w=ware(),n=80,D='#1d4a52',T=([x,y,z])=>mix(mix('#3f9a96','#26777c',.4+.6*cloud(x*.6,y*.6,z*.6)),D,step(.5,.1,y)*.6)
   w.add(turned([[0,.14],[2.9,.12],[3.1,0,{k:3}],[3.36,.1,{k:4}],[3.52,.5],[3.54,1.1],[3.38,2.2],[2.94,3.3],[2.3,4.2],[1.86,4.62]],{n,color:T}),'gloss',null)
   w.add(turned([[1.86,4.6,{c:D}],[1.98,4.64,{k:3}],[2.0,4.74,{k:3}],[1.9,4.8,{k:3}],[1.8,4.8]],{n:64}),'gloss')
   w.add(turned([[1.78,4.78],[1.74,4.92,{k:3}],[1.3,5.16],[.6,5.32],[.3,5.36]],{n:64,color:T}),'gloss',null)
   w.add(turned([[.28,5.34],[.2,5.46],[.42,5.6,{k:3}],[.46,5.78],[.34,5.94],[0,6.0]],{n:32,color:WOOD}),'satin',null)
   w.add(tube([[2.6,1.5,0],[3.6,1.86,0],[4.3,2.7,0],[4.74,3.7,0],[5.3,4.4,0],[5.62,4.62,0]],t=>.74-.44*step(0,.85,t),{n:20,steps:34,caps:false}),'gloss',T)
   w.add(tube([[5.4,4.48,0],[5.66,4.65,0]],.35,{n:20,steps:2}),'gloss',D)
   w.add(tube([[5.6,4.612,0],[5.72,4.69,0]],.24,{n:16,steps:1}),'dry','#0e2226')
   for(const s of [-1,1]){w.add(tube([[s*2.1,4.3,0],[s*2.42,4.9,0],[s*2.5,5.9,0],[s*2.32,7.0,0],[s*1.86,7.9,0],[s*1.2,8.36,0]],[.11,.2],{n:10,steps:30}),'steel','#b9bdc2');w.add(turned([[.3,0],[.3,.1,{k:2}],[.2,.17,{k:2}],[0,.19]],{n:20}).rotateZ(-s*PI/2),'steel','#8f949b',[s*2.3,4.62,0]);w.add(tube([[s*1.62,4.62,0],[s*2.36,4.62,0]],.2,{n:12,steps:1}),'gloss',D)}
   w.add(tube([[-1.5,8.28,0],[-.8,8.4,0],[0,8.44,0],[.8,8.4,0],[1.5,8.28,0]],t=>.26+.05*sin(t*PI),{n:18,steps:26}),'satin',WOOD)
   return w},
 jug(){const w=ware(),n=88,lip=a=>exp(-((((a+PI/2)%(2*PI)-PI)/.42)**2)),wave=(a,r,y)=>r+1.35*step(4.0,6.0,y)*lip(a)
   const rise=(x,y,z)=>[x,y+.34*step(5.0,6.0,y)*max(0,x/3.2)**2,z]
   w.add(bend(turned([[0,.12,{c:CREAM}],[1.4,.12],[1.46,0,{s:1}],[1.72,0,{s:1}],[1.84,.14],[2.12,.7],[2.2,.9]],{n,wave}),rise),'gloss')
   w.add(bend(turned([[2.2,.9],[2.39,1.7],[2.36,2.6],[2.1,3.5],[1.94,3.9]],{n,fine:4,wave}),rise),{art:'meadow',wrap:[.9,3.9]})
   w.add(bend(turned([[1.94,3.9,{c:CREAM}],[1.86,4.3],[1.9,5.0],[2.06,5.62],[2.1,5.7,{c:'#2f8583',k:3}],[2.12,5.8,{k:3}],[2.04,5.86,{k:3}],[1.96,5.78,{c:CREAM}],[1.76,5.0],[1.72,4.3],[2.1,2.8],[2.2,1.6],[1.7,.6],[0,.4]],{n,fine:4,wave}),rise),'gloss')
   w.add(tube([[-1.72,5.1,0],[-2.5,5.5,0],[-3.4,5.2,0],[-3.86,4.2,0],[-3.6,3.0,0],[-2.9,2.1,0],[-2.2,1.76,0]],t=>[.32+.06*abs(2*t-1)**3,.19+.07*abs(2*t-1)**4],{n:16,steps:44,caps:false}),'gloss',CREAM)
   return w},
 teapot(){const w=ware(),n=80
   w.add(turned([[0,.14,{c:CREAM}],[1.1,.14],[1.16,0,{s:1}],[1.42,0,{s:1}],[1.46,.1,{c:'#2c5f9e',k:3}],[1.36,.24],[1.5,.42,{c:CREAM}],[1.72,.62]],{n}),'gloss')
   w.add(turned([[1.72,.62],[2.18,1.2],[2.35,1.9],[2.18,2.6],[1.72,3.1]],{n,fine:5}),{art:'bluebells',wrap:[.62,3.1]})
   w.add(turned([[1.72,3.1,{c:CREAM}],[1.46,3.26],[1.4,3.34,{c:'#2c5f9e',k:3}],[1.46,3.42,{k:3}],[1.36,3.48,{k:3}],[1.28,3.5,{c:CREAM}],[1.0,3.74],[.5,3.94],[.22,4.0]],{n}),'gloss')
   w.add(turned([[.22,3.98,{c:CREAM}],[.15,4.1],[.32,4.26,{c:'#2c5f9e'}],[.34,4.44],[.22,4.63],[0,4.69]],{n:32}),'gloss')
   w.add(tube([[0,1.1,1.7],[0,1.3,2.6],[0,2.1,3.2],[0,2.9,3.55],[0,3.4,4.1]],t=>.58-.34*step(0,.9,t),{n:20,steps:34,caps:false}),'gloss',CREAM)
   w.add(tube([[0,3.25,3.93],[0,3.44,4.15]],.275,{n:20,steps:2}),'gloss','#2c5f9e');w.add(tube([[0,3.4,4.1],[0,3.49,4.2]],.18,{n:16,steps:1}),'dry','#3a2a20')
   w.add(tube([[0,2.86,-1.75],[0,3.3,-2.3],[0,3.3,-3.0],[0,2.7,-3.42],[0,1.8,-3.2],[0,1.2,-2.5],[0,1.12,-1.98]],t=>[.24+.06*abs(2*t-1)**3,.15+.07*abs(2*t-1)**4],{n:16,steps:42,caps:false}),'gloss',CREAM)
   return w},
 teacup(){const w=ware(),n=64
   w.add(turned([[0,.1,{c:CREAM}],[.62,.1],[.66,0,{s:1}],[.82,0,{s:1}],[.84,.08,{c:'#2c5f9e',k:3}],[.76,.16],[.86,.28,{c:CREAM}]],{n}),'gloss')
   w.add(turned([[.86,.28],[1.22,.62],[1.42,1.1],[1.5,1.72]],{n,fine:4}),{art:'bluebells',wrap:[.28,1.72]})
   w.add(turned([[1.5,1.72,{c:'#2c5f9e'}],[1.53,1.84,{k:4}],[1.5,1.92,{k:4}],[1.43,1.86,{c:CREAM}],[1.32,1.1],[1.06,.62],[.6,.36],[0,.3]],{n}),'gloss')
   w.add(tube([[0,1.5,-1.4],[0,1.66,-1.85],[0,1.42,-2.22],[0,.94,-2.16],[0,.62,-1.7],[0,.66,-1.22]],t=>[.15+.04*abs(2*t-1)**3,.09+.05*abs(2*t-1)**4],{n:14,steps:32,caps:false}),'gloss',CREAM);return w},
 tomatoes(){const w=ware();can(w,1.59,3.39,'tomatoes',.2,3.19,{n:64});return w},
 beans(){const w=ware();can(w,1.23,4.22,'beans',.2,4.02);return w},
 cleaner(){const w=ware(),B='#2f8583',D='#1f5f60',n=72,f=pack(2.24,1.68,3.4),lean=(x,y,z)=>[x-.72*step(4.6,7.2,y),y,z]
   const wave=(a,r,y)=>{const k=step(7.1,5.0,y);return r*(f(a)*k+(1-k))}
   w.add(turned([[0,.1,{c:D}],[.84,.08],[.9,0,{k:3}],[.97,.08,{k:3}],[1,.34,{c:B}],[1,.56],[.985,.62]],{n,wave,fine:3}),'satin')
   w.add(turned([[.985,.62],[.985,2.4],[.985,4.1]],{n,wave,fine:1,start:PI}),{art:'cleaner',wrap:[.62,4.1]})
   w.add(bend(turned([[1,4.1,{c:B}],[1.0,4.5],[.93,5.1],[.86,5.7],[.9,6.4],[.78,7.0],[.66,7.4],[.64,7.6]],{n,wave,fine:5}),lean),'satin')
   w.add(tube([[-.4,6.9,0],[.6,7.0,0],[1.5,6.6,0],[1.86,5.7,0],[1.76,4.7,0],[1.4,4.1,0]],t=>[.52,.34],{n:18,steps:36}),'satin',B)
   w.add(turned([[.66,7.5,{c:'#a83a25'}],[.86,7.52,{k:3}],[.9,7.6],[.9,8.2],[.84,8.3,{k:3}],[.5,8.36,{c:'#c8432f'}],[.42,8.44],[.34,8.98,{k:3}],[.26,9.12,{k:3}],[0,9.12]],{n:44}),'satin',null,[-.72,0,0])
   w.add(turned([[.908,7.64],[.908,8.18]],{n:44,fine:1}),{art:'ribs',wrap:[7.64,8.18]},'#c8432f',[-.72,0,0]);return w},
 sardines(){const w=ware(),n=80,f=pack(1.82,1.09,4.4),wave=(a,r)=>r*f(a),TIN='#d2d4d6'
   w.add(turned([[0,.04,{c:'#9a9fa5'}],[.88,.03],[.93,0,{k:3}],[.97,.05,{k:3}],[.975,.12]],{n,wave}),'steel')
   for(const [a,b,c] of [[.12,.3,'#c8432f'],[.3,.4,'#f3cf5a'],[.4,.6,'#c8432f']])w.add(turned([[.975,a],[.975,b]],{n,wave,fine:1}),'satin',c)
   w.add(turned([[.975,.6,{c:TIN}],[1.02,.66,{k:3}],[1.02,.73,{k:3}],[.98,.78,{k:3}],[.94,.76,{k:3}],[.91,.7,{s:1}]],{n,wave}),'steel')
   w.add(turned([[.91,.7],[.5,.705],[0,.71]],{n,wave,fine:1}),{art:'sardines',at:(x,y,z)=>[.5+x/3.6,.5+z/2.2]})
   w.add(cut([[-.1,-.3],[.1,-.3],[.15,-.1],[.15,.2],[.09,.3],[-.09,.3],[-.15,.2],[-.15,-.1]],.05,.02,{smooth:24,holes:[[0,.12,.08]]}).rotateX(-PI/2),'steel','#8f949b',[1.18,.74,0],[0,PI/2,0]);return w},
 milk(){const w=ware(),W=2.86,D=2.04,H=5.0,S='#fbf4e4',R='#2f8583'
   // One drawing: the front, then a side.
   const skin={art:'milk',at:(x,y,z,ny,nx,nz)=>abs(nx)>.7?[.5+.5*(.5+(nx>0?-z:z)/D),1-y/H]:[.5*(.5+(nz>0?x:-x)/W),1-y/H]}
   w.add(box(W,H,D,.05,2).translate(0,H/2,0),skin)
   // The gable: two sloping sides, the ends tucked in, and the crimped fin.
   const top=6.34,g=[],q=(a,b,c,d)=>g.push(...a,...b,...c,...a,...c,...d),x=W/2-.02,z=D/2-.02,y=H-.03
   for(const s of [-1,1]){q([-x*s,y,z*s],[x*s,y,z*s],[x*s,top,.06*s],[-x*s,top,.06*s]);const k=s*x,i=s*(x-.62);g.push(k,y,z*s,k,y,-z*s,i,y+.5,0);g.push(k,y,-z*s,k,top,0,i,y+.5,0);g.push(k,top,0,k,y,z*s,i,y+.5,0)}
   const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(g,3));G.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.length/3*2),2));G.computeVertexNormals();w.add(G,'satin',([X,Y,Z])=>Y>5.9?'#e9dfc9':S)
   w.add(box(W-.02,.52,.13,.04,2),'satin',R,[0,6.53,0]);for(const dy of [-.12,0,.12])w.add(box(W-.1,.035,.15,.01,1),'satin','#246a69',[0,6.53+dy,0])
   w.add(turned([[.42,0,{c:'#a83a25'}],[.42,.05,{k:2}],[.36,.07,{s:1,c:'#c8432f'}],[.36,.27],[.31,.32,{k:2}],[0,.32]],{n:28}).rotateX(PI/2),'satin',null,[0,5.62,.56],[-.63,0,0]);return w},
 // Willow, woven round upright rods, with a plaited rim.
 basket(){const w=ware(),N=28,f=pack(5.28,4.02,3.6),wide=y=>.885+.115*step(-.6,3.2,y)
   const T1=([x,y,z])=>mix('#d39a52','#a56c30',.45+.9*noise(x*1.1,y*4,z*1.1)),rod=(R,Y,r,n,m,c)=>w.add(sheet((u,v)=>{const a=u*2*PI,b=-v*2*PI,k=(f(a)*wide(Y(a))+R(a)+r*cos(b));return [k*sin(a),Y(a)+r*sin(b),k*cos(a)]},n,m),'dry',c)
   for(let i=0;i<12;i++)rod(a=>.105*(i%2?1:-1)*sin(a*N/2),()=>.3+i*.215,.108,N*3,4,([x,y,z])=>mix('#d9a25a','#a56c30',.35+.12*(i%3)+.7*noise(x*1.1,i*3,z*1.1)))
   for(let i=0;i<N;i++){const a=(i+0)/N*2*PI,at=y=>{const k=f(a)*wide(y);return [k*sin(a),y,k*cos(a)]};w.add(tube([.12,1.1,2.1,3.05].map(at),.1,{n:5,steps:3}),'dry','#94602c')}
   for(const s of [0,PI])rod(a=>.13*cos(a*N/2+s),a=>3.05+.13*sin(a*N/2+s),.16,N*5,5,T1)
   rod(()=>0,()=>.13,.13,N*2,5,T1)
   w.add(turned([[0,.1],[.9,.1],[.9,.2],[0,.2]].map(([r,y],i)=>[r,y,{s:1}]),{n:48,fine:1,wave:(a,r)=>r*f(a)}),{art:'weave',at:(x,y,z)=>[.5+x/10.6,.5+z/8.2]});return w},
 // A toy truck's tire with real lugs: two rows of blocks and shoulders between them.
 tire(){const w=ware(),K='#2a292d',G='#1f1e22',n=44
   w.add(turned([[.6,.1,{c:K}],[.56,.03,{k:3}],[.6,.0,{k:3}],[.74,.015],[.86,.05],[.925,.12,{c:G}],[.935,.2],[.935,.35],[.925,.43],[.86,.5,{c:K}],[.74,.535],[.6,.55,{k:3}],[.56,.52,{k:3}],[.6,.45,{c:G}],[.6,.1]],{n:40,fine:1}),'matt')
   for(const [y,t] of [[.005,'#6d6a70'],[.545,'#6d6a70']])w.add(turned([[.735,y],[.75,y+(y>.2?.012:-.0)],[.765,y]].map(([r,h])=>[r,h,{c:t}]),{n,fine:1}),'matt')
   // One lug: a block that leans over the shoulder. Outward x, up y; no underside.
   const lug=()=>{const O=[[.82,.165],[.89,.195],[.985,.1],[1.0,.055],[1.0,-.07],[.985,-.085],[.92,-.09]],g=[],q=(a,b,c,d)=>g.push(...a,...c,...b,...a,...d,...c),at=(k,z)=>[O[k][0],O[k][1],z*(k>1&&k<5?.044:.056)]
     for(let k=0;k<6;k++)q(at(k,1),at(k,-1),at(k+1,-1),at(k+1,1))
     for(const z of [-1,1])for(let k=0;k<6;k++){const A=at(k,z),B=at(k+1,z),C=[.9,B[1],z*.056],D=[.9,A[1],z*.056];z>0?q(A,B,C,D):q(D,C,B,A)}
     const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(g,3));G.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.length/3*2),2));G.computeVertexNormals();return crease(G,.5)}
   const N=22;for(const s of [-1,1])for(let i=0;i<N;i++){const a=(i+(s>0?.5:0))/N*2*PI;w.add(lug(),'matt',([x,y,z])=>x>.96?'#4a484e':K,[0,.275+s*.045,0],[s>0?0:PI,a,0])}
   return w}
}
