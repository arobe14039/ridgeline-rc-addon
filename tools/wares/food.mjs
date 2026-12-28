// Fruit, vegetables, bread and cakes.
import {ware,turned,tube,box,sheet,loft,lump,mix,step,cloud,noise,T} from './kit.mjs'
const {PI,sin,cos,abs,min,max,hypot,atan2,sqrt}=Math
const dots=(x,y,z,f,at)=>step(at,at+.08,noise(x*f,y*f,z*f))
const leaf=(w,long,wide,color,at,turn)=>w.add(sheet((u,v)=>{const s=v*2-1,b=sin(PI*u**.8)*wide*(1-.15*sin(u*9));return [s*b,.16*long*sin(u*PI*.8)-abs(s)*b*-.25,u*long]},8,4),'matt',color,at,turn)
export const food={
 potato(){const w=ware(),eyes=[[.5,.7,.5],[-.7,.4,.6],[.1,.5,-.85],[-.4,.86,-.2],[.85,.1,-.4],[-.2,-.3,.93]].map(d=>{const l=hypot(...d);return d.map(v=>v/l)})
   w.add(lump([1.44,.84,.87],{n:26,m:15,axis:'x',bump:([x,y,z])=>{let k=1+.07*noise(x*1.6+2,y*1.6,z*1.6)+.05*x*y;for(const e of eyes)k-=.045*step(.965,.992,x*e[0]+y*e[1]+z*e[2]);return k},
     color:([x,y,z],n)=>{let c=mix('#c98f52','#a96f3a',.45+.7*cloud(x*1.5,y*1.5,z*1.5));for(const e of eyes)c=mix(c,'#7a4a28',.75*step(.972,.992,(x*e[0]/1.44+y*e[1]/.84+z*e[2]/.87)/hypot(x/1.44,y/.84,z/.87)));return c}}),{art:'freckles'});return w},
 onion(){const w=ware(),S=([x,y,z])=>{let c=mix('#d0702f','#a94a22',.4+.5*cloud(x*1.4,y*1.4,z*1.4));c=mix(c,'#e2a45a',step(.55,1.0,abs(x))*.8);return c}
   w.add(turned([[0,-.98],[.12,-.97],[.3,-.9],[.62,-.72],[.9,-.32],[.98,.08],[.84,.5],[.5,.78],[.22,.92],[.13,1.08],[.12,1.22],[.05,1.3],[0,1.31]],{n:26,fine:2,wave:(a,r)=>r*(1+.018*sin(a*7))}),{art:'veins',wrap:[-1.0,1.35]},([x,y,z])=>S([y,-x,z]),[0,0,0],[0,0,-PI/2])
   for(let i=0;i<7;i++){const a=i*.9;w.add(tube([[-.95,0,0],[-1.05,.05*cos(a),.05*sin(a)],[-1.12,.16*cos(a),.16*sin(a)]],.012,{n:4,steps:3}),'dry','#e6d3a8')}return w},
 ginger(){const w=ware(),C=([x,y,z],n)=>{const ring=.5+.5*sin(z*7+x*3+noise(x,y,z)*3);let c=mix('#e3b578','#bd8444',.35+.4*ring+.5*cloud(x*1.2,y*1.2,z*1.2));return mix(c,'#96602c',.55*step(.8,1,ring))}
   const knob=(stations,n=18)=>w.add(loft(stations,{n,rings:5,side:[1,0,0]}),'dry',C)
   const wob=(i,k)=>1+.09*sin(i*2.3+k)
   knob(Array.from({length:18},(_,i)=>{const t=.5-.5*cos(i/17*PI),e=Math.pow(max(0,1-abs(2*t-1)**3),.5);return [.5*sin(t*5),1.45+.25*sin(t*4),-8.1+16.2*t,max(.12,1.5*e*wob(t*19,0)*(1-.2*t)),max(.1,1.4*e*wob(t*14,1)*(1-.15*t))]}),24)
   for(const [z,a,l,r] of [[-4.6,1,3.1,1.05],[-1.4,-1,3.2,1.15],[2.4,1,2.9,.95],[4.8,-1,2.2,.8]])knob([0,.25,.5,.75,.93,1].map((t,i)=>[a*l*t,1.35+.35*sin(t*3)+(z<0?.7*t:.2*t),z+t*.9*(a>0?1:-1),r*[1,.92,.95,1,.7,.12][i],r*[1,.88,.92,.98,.68,.12][i]]))
   knob([[0,1.5,.4,.9,.9],[.2,2.6,.6,.85,.85],[.3,3.5,.7,.7,.7],[.3,4.0,.7,.42,.42],[.3,4.15,.7,.08,.08]],18)
   return w},
 lemon(){const w=ware();w.add(turned([[0,-1.37],[.1,-1.33],[.18,-1.2],[.36,-1.06],[.74,-.72],[.96,-.12],[.92,.36],[.68,.8],[.34,1.1],[.24,1.22],[.18,1.33],[0,1.37]],{n:30,fine:3,color:([x,y,z])=>{const c=mix('#f2c62a','#dc9f14',.35+.45*cloud(x*2,y*2,z*2));return mix(mix(c,'#a9a02c',step(1.08,1.3,abs(y))*.7),'#fbe06a',0)}}),{art:'freckles',wrap:[-1.4,1.4]},null,[0,0,0],[0,0,PI/2]);return w},
 lime(){const w=ware();w.add(turned([[0,-1.07],[.08,-1.04],[.16,-.98],[.44,-.84],[.76,-.44],[.86,.08],[.76,.54],[.46,.86],[.2,.97],[.13,1.0],[0,1.0]],{n:30,fine:3,color:([x,y,z])=>{const a=atan2(x,z);let c=mix('#76a53a','#4b7a26',.4+.35*sin(a*5)+.4*cloud(x*2,y*2,z*2));return mix(mix(c,'#b9c45a',step(.6,1,abs(y))*.55),'#a4cb62',0)}}),{art:'freckles',wrap:[-1.4,1.4]});w.add(turned([[.13,.98],[.15,1.04,{s:1}],[.07,1.07],[0,1.05]],{n:12}),'dry','#8a6a3a');return w},
 apple(){const w=ware();w.add(turned([[0,-.98],[.14,-1.0],[.34,-1.1],[.62,-1.08],[.98,-.7],[1.24,-.06],[1.32,.4],[1.18,.84],[.82,1.08],[.5,1.06],[.24,.88],[.08,.66],[0,.62]],{n:34,fine:3,wave:(a,r,y)=>r*(1+.03*cos(a*5)*(y<0?1:.4)),color:([x,y,z])=>{const a=atan2(x,z),r=hypot(x,z);let c=mix('#cf3a28','#a3211f',.3+.4*sin(a*13+noise(x,y,z)*4)*.6+.4*cloud(x,y,z));c=mix(c,'#e9b84a',.75*step(.35,1,sin(a*1+.6)*.7+.3*cloud(x*2,y,z*2))*step(-.9,.2,y));c=mix(c,'#c7b04a',step(.5,.12,r)*(y>0?1:0));return c}}),{art:'freckles',wrap:[-1.4,1.4]})
   w.add(tube([[0,.62,0],[.03,.95,.01],[.12,1.34,.04]],t=>.045+.03*t**3,{n:8,steps:8}),'matt','#5e3c22');leaf(w,.8,.24,'#6d9438',[.06,1.08,.02],[-.35,1.3,0]);return w},
 orange(){const w=ware();w.add(lump([.99,.96,.99],{n:40,m:24,bump:([x,y,z])=>1+.008*noise(x*16,y*16,z*16)-.05*step(.95,1,y)-.02*step(.97,1,-y),color:([x,y,z])=>mix(mix('#ee8a1e','#d8650f',.3+.5*cloud(x*2,y*2,z*2)),'#ffb450',0)}),{art:'freckles',wrap:[-1.0,1.0]})
   w.add(turned([[0,.9],[.09,.9,{s:1}],[.1,.95],[.05,.985],[0,.98]],{n:10,wave:(a,r)=>r*(1+.25*cos(a*5))}),'dry','#7f8a3c');return w},
 kiwi(){const w=ware();w.add(lump([.97,1.22,.93],{n:28,m:18,bump:([x,y,z])=>1+.02*noise(x*3,y*3,z*3),color:([x,y,z])=>mix(mix('#9a6f3c','#76502a',.4+.6*cloud(x*3,y*3,z*3)),'#c79d62',0)}),{art:'fuzz',wrap:[-1.3,1.3]})
   w.add(turned([[0,1.18],[.14,1.2,{s:1}],[.13,1.27],[0,1.25]],{n:12}),'dry','#5a3a1e');for(let i=0;i<6;i++)w.add(tube([[.08*cos(i),-1.18,.08*sin(i)],[.13*cos(i),-1.26,.13*sin(i)]],.02,{n:4,steps:1}),'dry','#5a3a1e');return w},
 pomegranate(){const w=ware();w.add(turned([[0,-1.36],[.3,-1.34],[.9,-1.14],[1.42,-.52],[1.6,.12],[1.46,.78],[1.0,1.24],[.5,1.38],[.3,1.42],[.3,1.5]],{n:36,wave:(a,r,y)=>r*(1+.03*cos(a*6)*(abs(y)<1.35?1:0)),color:([x,y,z])=>{let c=mix('#b8322c','#85201f',.3+.6*cloud(x*1.1,y*1.1,z*1.1));c=mix(c,'#dd8a4a',.55*step(.1,.6,cloud(x*.8+4,y*.8,z*.8)));return c}}),{art:'freckles',wrap:[-1.6,1.6]})
   for(let i=0;i<6;i++){const a=i*PI/3;w.add(loft([[.27*sin(a),1.36,.27*cos(a),.17,.05],[.3*sin(a),1.62,.3*cos(a),.13,.045],[.42*sin(a),1.88,.42*cos(a),.02,.02]],{n:8,rings:3,side:[cos(a),0,-sin(a)]}),'matt','#c25a32')}w.add(turned([[.26,1.4],[.1,1.44],[0,1.46]],{n:14}),'dry','#d9a24a');return w},
 avocado(){const w=ware();w.add(turned([[0,-2.04],[.4,-2.0],[.96,-1.68],[1.32,-.94],[1.34,-.3],[1.1,.44],[.78,1.06],[.56,1.6],[.36,1.9],[.14,1.99],[0,1.99]],{n:32,wave:(a,r)=>r*(1+.012*sin(a*5+1)),color:([x,y,z])=>{const c=mix('#4d6a30','#2f4522',.4+.7*cloud(x*2,y*2,z*2));return mix(c,'#7a8a3e',.5*step(1.0,1.9,y))}}),{art:'warts',wrap:[-2.1,2.1]});w.add(turned([[0,1.96],[.11,1.97,{s:1}],[.12,2.05],[0,2.05]],{n:10}),'dry','#8a6334');return w},
 // One hand of bananas, lying on its side.
 bananas(){const w=ware(),n=5
   for(let i=0;i<n;i++){
     const f=(i-(n-1)/2)/(n-1),lift=.62+(i%2)*.95+.35*(2-abs(i-2)),side=f*3.4
     // From the stem out, down and round.
     const P=[[f*.5,2.3+.12*i,-2.7],[f*1.2,2.2+lift*.4,-2.0],[side*.7,1.5+lift*.55,-.7],[side,.98+lift*.6,.7],[side*1.12,1.0+lift*.62,2.0],[side*1.08,1.36+lift*.66,2.95],[side*1.06,1.55+lift*.7,3.2]]
     w.add(tube(P,t=>{const k=t<.12?.2+.1*t/.12:t>.93?.1+.36*(1-t)/.07:.3+.38*sin(PI*min(1,(t-.08)/.86))**.5;return [k,k*1.02]},{n:12,steps:26}),{art:'spots'},([x,y,z])=>{const t=(z+2.7)/5.9;let c=mix('#f0c234','#d99e1c',.35+.5*cloud(x*1.4,y*1.4,z*1.4));c=mix(c,'#9aa83c',.6*step(.22,.05,t));c=mix(c,'#5a3a1c',step(.965,1,t));return c})
   }
   w.add(tube([[0,2.55,-2.3],[0,2.9,-2.75],[0,3.3,-3.05]],t=>[.75-.45*t,.34],{n:14,steps:8}),'matt',([x,y])=>mix('#a8a83c','#6b4a22',step(2.8,3.25,y)));return w},
 croissant(){const w=ware(),K=9,len=2.85
   // Rolled dough: thick in the middle, each turn a step over the next.
   const prof=t=>{const s=t*2-1,seg=(abs(s)*K/2),f=seg-Math.floor(seg);return (1-abs(s)**1.7*.72)*(1-.13*step(.55,1,f)*(1-step(.98,1,f))-.02)}
   const N=54;const st=Array.from({length:N+1},(_,i)=>{const t=i/N,s=t*2-1,end=sqrt(max(0,1-abs(s)**9)),k=prof(t)*end;return [s*len,.02+.86*k,.5*s*s,max(.03,.86*k),max(.03,.86*k)]})
   w.add(loft(st,{n:18,rings:1,side:[0,0,1]}),'satin',([x,y,z])=>{const s=abs(x)/len*K/2,f=s-Math.floor(s);let c=mix('#d98e3a','#b0611f',.25+.7*step(.0,.6,f)+.4*cloud(x*2,y*2,z*2));c=mix(c,'#f3cd86',.8*step(.8,.95,f));return mix(c,'#8f4a18',.45*step(.9,1.6,y))});return w},
 bun(){const w=ware();w.add(turned([[0,0],[.9,.01],[1.26,.12],[1.52,.46],[1.6,.86],[1.42,1.34],[.98,1.68],[.4,1.8],[0,1.81]],{n:34,fine:3,wave:(a,r)=>r*(1+.012*sin(a*4)),color:([x,y,z])=>{let c=mix('#e9c281','#b8692a',step(.35,1.25,y));return mix(c,'#8e4a1b',.4*step(.1,.7,cloud(x*1.5,y,z*1.5)+.4*step(1.2,1.8,y)))}}),{art:'sesame',at:(x,y,z)=>y<.7?[.02,.02]:[.5+x/3.3,.5+z/3.3]})
   return w},
 roll(){const w=ware();const slash=(x,z)=>max(0,1-abs(x*.8+z*.35)/.2)*step(1.25,.9,abs(z))
   w.add(sheet((u,v)=>{const a=u*2*PI,r=v,X=1.53*r*sin(a),Z=1.4*r*cos(a),h=1.63*(1-r**2.6)**.62;return [X,max(0,h-.16*slash(X,Z)*step(1,.6,r)),Z]},34,20,{solid:true,vs:[0,.06,.12,.18,.24,.3,.37,.44,.52,.6,.68,.76,.83,.89,.94,.97,.99,1]}),'dry',([x,y,z])=>{const s=slash(x,z);let c=mix('#e3b87a','#b06a2c',step(.2,1.3,y));c=mix(c,'#f7e3b8',s*.9);return mix(c,'#fbf2de',.6*step(.15,.5,cloud(x*2.2,y*2,z*2.2))*step(.8,1.4,y))});return w},
 // Cakes with a slice's worth of details that hold up beside a car.
 carrotcake(){const w=ware(),R=3.05,cream=(p)=>mix('#fff4dd','#f0dcb4',.3+.6*cloud(p[0]*2,p[1]*2,p[2]*2)),crumb=p=>{const c=mix('#d08a44','#a9662f',.4+.6*cloud(p[0]*1.2,p[1],p[2]*1.2));return c}
   for(const y of [0,1.12])w.add(turned([[0,y],[R-.12,y,{k:2}],[R-.02,y+.08],[R,y+.5],[R-.03,y+.9],[R-.12,y+.98],[0,y+.98]],{n:64,fine:2}),{art:'crumb',wrap:[y-.1,y+1.1]},crumb)
   w.add(turned([[R-.3,.94],[R+.0,.96],[R+.06,1.05],[R-.0,1.16],[R-.3,1.16]],{n:72,wave:(a,r)=>r+(r>2.9?.05*sin(a*17)+.03*sin(a*29):0)}),'satin',cream)
   w.add(turned([[R-.3,2.06],[R+.04,2.06],[R+.14,2.2],[R+.06,2.36],[R-.25,2.42],[2,2.4],[0,2.4]],{n:84,wave:(a,r,y)=>r+(r>2.9&&y<2.3?.06*sin(a*13)+.05*sin(a*23+1):0),fine:3,color:p=>cream(p)}),'satin',null)
   for(let i=0;i<14;i++){const a=i/14*2*PI;w.add(turned([[0,0],[.3,0],[.36,.1],[.3,.2],[.24,.24],[.14,.33],[0,.42]],{n:16,wave:(b,r,y)=>r*(1+.1*cos(b*6+y*9))}),'satin','#fff3da',[2.62*sin(a),2.38,2.62*cos(a)])
     if(i%2===0)w.add(lump([.12,.06,.2],{n:8,m:5}),'matt','#9a5f2e',[2.62*sin(a),2.74,2.62*cos(a)],[.3,a,0])}
   for(let i=0;i<7;i++){const a=i/7*2*PI+.2;w.add(turned([[0,-.42],[.1,-.36],[.17,-.06],[.15,.08],[0,.12]],{n:10}).rotateX(PI/2-.12),'satin','#e2762a',[1.2*sin(a),2.52,1.2*cos(a)],[0,a+PI,0]);for(const k of [-.35,0,.35])w.add(tube([[0,0,0],[k*.15,.05,.14],[k*.45,.08,.26]],.022,{n:4,steps:3}),'matt','#6d9438',[1.33*sin(a),2.52,1.33*cos(a)],[0,a,0])}
   for(let i=0;i<30;i++){const a=i*2.4,r=.9*sqrt(i/30);w.add(box(.13,.07,.17,.02,1),'dry',i%3?'#a86a34':'#d49a58',[r*sin(a),2.42,r*cos(a)],[0,i,0])}return w},
 berrycake(){const w=ware(),R=3.2,choc=p=>mix('#7f4727','#5a301b',.4+.6*cloud(p[0]*2,p[1]*2,p[2]*2)),cream='#fbeed8'
   w.add(turned([[0,0],[R+.2,0,{k:2}],[R+.27,.05],[R+.2,.1],[0,.1]],{n:72,fine:2}),'glaze','#f3e8d2')
   w.add(turned([[0,.1],[R-.1,.1,{k:2}],[R-.02,.2],[R-.02,.66],[R-.1,.72],[0,.72]],{n:64,fine:2}),{art:'crumb',wrap:[0,.86]},choc)
   w.add(turned([[R-.3,.68],[R,.7],[R+.05,.79],[R-.02,.88],[R-.3,.88]],{n:72,wave:(a,r)=>r+(r>3?.04*sin(a*19):0)}),'satin',cream)
   w.add(turned([[0,.86],[R-.1,.86,{k:2}],[R-.02,.94],[R-.02,1.3],[R-.1,1.38],[0,1.38]],{n:64,fine:2}),{art:'crumb',wrap:[.8,1.5]},choc)
   // Chocolate poured over the top, running down in drops.
   const drip=a=>.34+.3*max(0,sin(a*9+1.4*sin(a*2)))**1.4+.14*max(0,sin(a*23))
   w.add(sheet((u,v)=>{const a=u*2*PI,d=drip(a);if(v<.5){const r=v/.5*(R-.06);return [r*sin(a),1.5-.02*(v/.5)**6,r*cos(a)]}const t=(v-.5)/.5;const s=t*(d+.14),q=s<.14?s/.14:1;return [(R-.06+.13*sin(q*PI/2)-(t>.9?.06*((t-.9)/.1)**2:0))*sin(a),1.48-.1*(1-cos(q*PI/2))-max(0,s-.14),(R-.06+.13*sin(q*PI/2)-(t>.9?.06*((t-.9)/.1)**2:0))*cos(a)]},120,16,{vs:[0,.2,.4,.48,.5,.52,.55,.58,.62,.68,.75,.82,.88,.93,.97,1]}),'gloss','#4a2416')
   const berry=(x,y,z,s,t)=>{w.add(turned([[0,-.36],[.1,-.33],[.27,-.05],[.34,.2],[.26,.34],[0,.38]],{n:14,fine:2,color:([X,Y,Z])=>mix(mix('#d2302a','#a81d20',.4+.6*step(.1,-.3,Y)),'#f3cf6a',.8*step(.45,.5,noise(X*13,Y*13,Z*13)))}),'glaze',null,[x,y,z],t,[s,s,s]);w.add(shapeLeaf(),'matt','#5f8f36',[x,y,z],t,[s,s,s])}
   for(let i=0;i<11;i++){const a=i/11*2*PI;w.add(turned([[0,0],[.34,0],[.4,.1],[.32,.2],[.24,.24],[.12,.34],[0,.42]],{n:16,wave:(b,r,y)=>r*(1+.1*cos(b*6+y*9))}),'satin',cream,[2.62*sin(a),1.47,2.62*cos(a)]);berry(2.62*sin(a),2.0,2.62*cos(a),.62,[PI+.2*sin(i*3),i,.15])}
   for(let i=0;i<7;i++){const a=i*2.4,r=i?1.05:0;berry(r*sin(a),1.72,r*cos(a),.85,[PI-.5*(i?1:0),a,0])}
   for(let i=0;i<12;i++){const a=i*2.4+1,r=1.75+.1*sin(i*5);w.add(lump([.15,.14,.15],{n:12,m:8}),'satin','#39446e',[r*sin(a),1.6,r*cos(a)])}return w}
}
const shapeLeaf=()=>{const pos=[],idx=[];for(let i=0;i<6;i++){const a=i*PI/3,k=pos.length/3;pos.push(0,.37,0,.09*cos(a+1.2),.38,.09*sin(a+1.2),.3*cos(a),.33,.3*sin(a),.09*cos(a-1.2),.38,.09*sin(a-1.2));idx.push(k,k+1,k+2,k,k+2,k+3,k,k+2,k+1,k,k+3,k+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((v,i)=>i%3===1?1:0),3));g.setIndex(idx);return g}
