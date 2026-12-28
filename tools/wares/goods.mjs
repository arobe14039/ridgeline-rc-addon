// What comes out of the shop: tins, jars, bottles, tape, sponges and blocks.
// The labels are drawn by ../label-art.js and art.js.
import {ware,turned,tube,box,sheet,loft,lump,mix,step,cloud,noise,cut,T} from './kit.mjs'
const {PI,sin,cos,abs,min,max,hypot,atan2,sqrt}=Math
const TIN='#c9ccd0',DARK='#8f949b'
// A steel can: rolled rims, ridges in the lid, a label from y0 to y1.
export function can(w,r,h,art,y0,y1,{n=56,x=0,z=0}={}){
 const at=[x,0,z]
 w.add(turned([[0,.07,{c:DARK}],[r-.12,.07],[r-.1,.0,{k:3}],[r+.0,.0,{k:3}],[r+.03,.045,{k:3}],[r-.0,.09],[r-.03,y0-.01,{s:1}],[r-.02,y0]],{n,fine:2}),'steel',null,at)
 w.add(turned([[r-.02,y0],[r-.02,(y0+y1)/2],[r-.02,y1]],{n,fine:1,start:PI}),{art,wrap:[y0,y1]},null,at)
 w.add(turned([[r-.02,y1,{c:TIN}],[r-.03,y1+.01,{s:1}],[r-.0,h-.09],[r+.03,h-.045,{k:3}],[r+.0,h,{k:3}],[r-.07,h,{k:3}],[r-.1,h-.09,{s:1}],[r-.2,h-.1,{s:1}],[r-.24,h-.07,{k:3}],[r-.3,h-.07,{k:3}],[r-.34,h-.1,{s:1}],[r*.52,h-.1,{s:1}],[r*.48,h-.07],[r*.42,h-.1,{s:1}],[0,h-.1]],{n,fine:2}),'steel',null,at)
}
// The outline of a rounded rectangle, by angle.
const pack=(a,b,q=5)=>t=>{const s=sin(t),c=cos(t);return (abs(s/a)**q+abs(c/b)**q)**(-1/q)}
export const goods={
 soup(){const w=ware();can(w,.94,2.91,'soup',.17,2.74);return w},
 tuna(){const w=ware();can(w,1.19,.96,'tuna',.14,.82);w.add(cut([[-.1,-.34],[.1,-.34],[.17,-.1],[.17,.22],[.1,.34],[-.1,.34],[-.17,.22],[-.17,-.1]],.04,.015,{smooth:24,holes:[[0,.14,.09]]}).rotateX(-PI/2),'steel',DARK,[0,.91,.42],[.06,0,0]);w.add(turned([[.09,0],[.09,.05,{k:2}],[.05,.07],[0,.07]],{n:12}),'steel',TIN,[0,.87,.78]);return w},
 meat(){const w=ware(),f=pack(1.42,.83,4.2),wave=(a,r)=>r*f(a),n=72
   w.add(turned([[0,.06,{c:DARK}],[.93,.06],[.94,0,{k:3}],[1,.0,{k:3}],[1.02,.05,{k:3}],[1,.1],[.985,.14,{s:1}],[.985,.16]],{n,wave,fine:2}),'steel')
   w.add(turned([[.985,.16],[.985,1.2],[.985,2.22]],{n,wave,fine:1,start:PI}),{art:'meat',wrap:[.16,2.22]})
   w.add(turned([[.985,2.22,{c:TIN}],[.985,2.25,{s:1}],[1,2.28],[1.02,2.33,{k:3}],[1,2.38,{k:3}],[.94,2.38,{k:3}],[.92,2.3,{s:1}],[.8,2.29,{s:1}],[.77,2.32,{k:2}],[.72,2.32,{k:2}],[.7,2.29,{s:1}],[0,2.29]],{n,wave,fine:2}),'steel')
   w.add(cut([[-.1,-.34],[.1,-.34],[.17,-.1],[.17,.22],[.1,.34],[-.1,.34],[-.17,.22],[-.17,-.1]],.04,.015,{smooth:24,holes:[[0,.14,.09]]}).rotateX(-PI/2),'steel',DARK,[.72,2.33,0],[0,PI/2,0]);return w},
 cocoamix(){const w=ware(),f=pack(.86,1.5,4),wave=(a,r)=>r*f(a),n=72,B='#7b4022',L='#e9c98a'
   w.add(turned([[0,.05,{c:'#4a2110'}],[.9,.05],[.93,0,{k:2}],[.97,.02,{k:2}],[.99,.1]],{n,wave,fine:2}),'satin')
   w.add(turned([[.99,.1],[.99,1.8],[.99,3.36]],{n,wave,fine:1,start:-PI/2}),{art:'cocoamix',wrap:[.1,3.36]})
   w.add(turned([[.99,3.36,{c:B}],[.97,3.42,{s:1}],[.95,3.44,{s:1}],[.95,3.5,{s:1}],[1.01,3.52,{c:L,k:2}],[1.02,3.6,{k:2}],[1.01,3.92],[.97,4.03,{k:3}],[.86,4.07,{k:2}],[.82,4.03,{s:1}],[.6,4.03],[0,4.03]],{n,wave,fine:2}),'satin')
   w.add(box(.5,.09,1.1,.04),'satin','#d8b472',[0,4.055,0]);return w},
 instant(){const w=ware(),f=pack(1.32,1.07,3.6),wave=(a,r)=>r*f(a),n=72,glass='#3a2115'
   w.add(turned([[0,.08,{c:glass}],[.86,.05],[.92,0,{k:3}],[.98,.08,{k:3}],[1.03,.3],[1.0,.5],[.985,.62]],{n,wave,fine:2}),'gloss')
   w.add(turned([[.985,.62],[.985,2.2],[.985,3.56]],{n,wave,fine:1,start:PI}),{art:'instant',wrap:[.62,3.56]})
   w.add(turned([[.985,3.56,{c:glass}],[1.03,3.8],[1.0,4.1],[.86,4.36],[.8,4.42]],{n,wave,fine:3}),'gloss')
   w.add(turned([[.76,4.4,{c:'#d9a646'}],[.94,4.42,{k:2}],[.96,4.48,{s:1}],[.95,4.5,{s:1}],[.95,5.1,{s:1}],[.96,5.12],[.92,5.26,{k:3}],[.82,5.31,{k:3}],[.76,5.27,{s:1}],[0,5.27]],{n:72,wave:(a,r)=>r*pack(1.32,1.07,3)(a),fine:2}),'satin')
   w.add(turned([[.965,4.5],[.965,5.1]],{n:72,fine:1,wave:(a,r)=>r*pack(1.32,1.07,3)(a)}),{art:'ribs',wrap:[4.5,5.1]},'#e2b04e')
   w.add(cut(Array.from({length:24},(_,i)=>{const a=i/24*2*PI,r=i%4<2?.3:.24;return [r*sin(a),r*cos(a)]}),.05,.01).rotateX(-PI/2),'satin','#b9832c',[0,5.28,0]);return w},
 sprinkles(){const w=ware(),beads=(a,b)=>({art:'beads',wrap:[a,b]})
   w.add(turned([[0,.04],[.52,.04],[.56,0,{k:2}],[.6,.04,{k:2}],[.62,.14],[.62,.86]],{n:44,fine:3}),beads(.0,1.2))
   w.add(turned([[.625,.86],[.625,1.6],[.625,2.42]],{n:44,fine:1,start:PI}),{art:'sprinkles',wrap:[.86,2.42]})
   w.add(turned([[.62,2.42],[.61,2.72],[.54,2.86],[.46,2.92]],{n:44}),beads(2.0,3.2))
   w.add(turned([[.44,2.9,{c:'#c7472f'}],[.55,2.91,{k:2}],[.565,2.96],[.565,3.62],[.53,3.78,{k:3}],[.44,3.84,{k:3}],[.38,3.81,{s:1}],[0,3.81]],{n:44,fine:2}),'satin')
   w.add(turned([[.573,2.98],[.573,3.6]],{n:44,fine:1}),{art:'ribs',wrap:[2.98,3.6]},'#d0523a')
   for(let i=0;i<7;i++){const a=i*PI/3,r=i<6?.2:0;w.add(turned([[.045,0],[.045,.006],[0,.006]],{n:10}),'dry','#6e2417',[r*sin(a),3.81,r*cos(a)])}return w},
 sauce(){const w=ware(),glass='#4a1410',n=48
   w.add(turned([[0,.1,{c:glass}],[.6,.06],[.74,0,{k:3}],[.86,.08,{k:3}],[.88,.24],[.88,.3]],{n}),'gloss')
   w.add(turned([[.885,.3],[.885,1.8],[.885,3.44]],{n,fine:1,start:PI}),{art:'sauce',wrap:[.3,3.44]})
   w.add(turned([[.88,3.44,{c:glass}],[.86,3.62],[.7,3.92],[.46,4.2],[.36,4.5],[.33,4.8],[.34,4.86]],{n}),'gloss')
   w.add(turned([[.36,4.62,{c:'#e9d6a8'}],[.37,4.64,{k:2}],[.36,4.84]],{n:32}),'matt')
   w.add(turned([[.3,4.84,{c:'#d0452b'}],[.39,4.85,{k:2}],[.4,4.9],[.4,5.5],[.37,5.62,{k:3}],[.3,5.67,{k:3}],[0,5.67]],{n:40,fine:2}),'satin');w.add(turned([[.407,4.92],[.407,5.48]],{n:40,fine:1}),{art:'ribs',wrap:[4.92,5.48]},'#d8522f');return w},
 mustard(){const w=ware(),Y='#eab321',f=pack(1.36,.9,2.7),n=72
   const wave=(a,r,y)=>{const k=step(4.5,3.5,y);return r*(f(a)*k+(1-k))}
   w.add(turned([[0,.1,{c:'#c98f14'}],[.8,.08],[.86,0,{k:3}],[.94,.05,{k:3}],[1,.3],[1.0,.5]],{n,wave,fine:2}),'satin')
   w.add(turned([[1,.5],[.985,1.2],[.95,2.0],[.985,2.8],[.99,3.3]],{n,wave,fine:3,start:PI}),{art:'mustard',wrap:[.5,3.3]})
   w.add(turned([[.99,3.3,{c:Y}],[.93,3.6],[.7,3.94],[.5,4.1],[.46,4.18],[.46,4.24,{s:1}],[.52,4.25,{c:'#c43a26',k:2}],[.54,4.3],[.54,4.52],[.48,4.64,{k:3}],[.36,4.7],[.25,4.82],[.16,5.2],[.11,5.4,{k:2}],[.08,5.46,{k:2}],[0,5.46]],{n,wave:(a,r,y)=>y<4.24?wave(a,r,y):r,fine:3}),'satin')
   w.add(turned([[.545,4.32],[.56,4.4],[.545,4.48]],{n:40,fine:1}),{art:'ribs',wrap:[4.32,4.48]},'#c43a26');return w},
 soap(){const w=ware(),B='#8fc0b4',n=56
   w.add(turned([[0,.08,{c:'#5f9488'}],[1.0,.06],[1.1,0,{k:3}],[1.2,.08,{k:3}],[1.22,.4],[1.22,.7]],{n}),'glaze')
   w.add(turned([[1.225,.7],[1.225,2],[1.225,3.5]],{n,fine:1,start:PI}),{art:'soap',wrap:[.7,3.5]})
   w.add(turned([[1.22,3.5,{c:B}],[1.2,3.86],[1.02,4.2],[.68,4.44],[.52,4.52]],{n}),'glaze')
   w.add(turned([[.5,4.5,{c:'#f1ead9'}],[.6,4.51,{k:2}],[.62,4.56],[.62,4.98],[.57,5.08,{k:3}],[.3,5.12,{s:1}],[.24,5.14],[.2,5.8,{s:1}],[.34,5.82,{k:2}],[.36,5.88]],{n:44,fine:2}),'satin');w.add(turned([[.628,4.58],[.628,4.96]],{n:44,fine:1}),{art:'ribs',wrap:[4.58,4.96]},'#f1ead9')
   w.add(loft([[0,6.1,-.36,.28,.12],[0,6.14,-.1,.36,.28],[0,6.18,.3,.33,.28],[0,6.22,.75,.21,.18],[0,6.17,1.15,.15,.13],[0,5.98,1.5,.12,.11]],{n:18,rings:5,side:[1,0,0]}),'satin','#f1ead9')
   w.add(turned([[.075,0],[.075,.02],[0,.02]],{n:12}),'dry','#4a5450',[0,5.965,1.545],[2.4,0,0]);return w},
 cheesebox(){const w=ware(),C='#f4d27a',E='#d9a83e'
   // A crate lid of pale wood with half a wheel of cheese and its wedges.
   const W=([x,y,z])=>mix('#d8a866','#b67d40',.45+.8*noise(x*.5,y*5,z*6)),W2=([x,y,z])=>mix('#d8a866','#b67d40',.45+.8*noise(x*6,y*5,z*.5))
   for(const z of [-1,-.5,0,.5,1])w.add(box(6.6,.14,.46,.04),'dry',W,[0,.07,z*1.2])
   for(const s of [-1,1]){w.add(box(6.86,.56,.16,.05),'dry',W,[0,.28,s*1.44]);w.add(box(.18,.7,2.72,.05),'dry',W2,[s*3.34,.35,0]);for(const z of [-1,1])w.add(turned([[0,0],[.05,0],[.04,.03],[0,.035]],{n:8}).rotateZ(-s*PI/2),'steel',DARK,[s*3.43,.36,z*.9])}
   // Straw-colored paper under the cheese.
   const rind=(X,Z,ny,nx,nz)=>abs(ny)<.5&&nx*X+nz*Z>.6*hypot(X,Z)
   const wedge=(x,z,turn,r,arc,h)=>{const s=[[0,0]];for(let i=0;i<=14;i++){const a=-arc/2+arc*i/14;s.push([r*sin(a),r*cos(a)])}
     const g=cut(s,h,.05,{curve:4}).rotateX(PI/2);w.add(g,{art:'cheese',at:(X,y,Z,ny,nx,nz)=>rind(X,Z,ny,nx,nz)?[.01,.01]:abs(ny)>.5?[.5+X/2.8,.96-Z/2.8]:[.04+hypot(X,Z)/2.8,.5-y/2]},([X,y,Z],n)=>{const e=rind(X,Z,n[1],n[0],n[2]);if(e)return mix(E,'#b9822a',.4+.6*cloud(X*3,y*3,Z*3));return mix(C,'#efc25a',.4+.5*cloud(X,y,Z))},[x,.15+h/2,z],[0,turn,0])}
   wedge(-2.9,-.9,.86,2.5,.86,1.55);wedge(-.72,1.0,PI-.12,2.1,.82,1.35);wedge(.5,-1.0,.36,2.15,.7,1.68);wedge(3.0,.95,-PI/2-.72,2.3,.8,1.45)
   for(const [x,z,r] of [[-.3,-.75,.27],[2.7,-.85,.3],[2.1,-.95,.25],[-2.2,.95,.28],[1.45,.98,.24]])w.add(lump([r,r,r*.95],{n:16,m:10,color:([X,y,Z])=>mix('#7c3a5c','#4f2342',.5+.6*cloud(X*3,y*3,Z*3))}),'glaze',null,[x,.16+r,z]);return w},
 gaffer(){const w=ware(),S='#8d9399';roll(w,2.18,1.3,1.45,S,'#6f757c');return w},
 greentape(){const w=ware();roll(w,1.57,1.2,.76,'#3f8f56','#2f7043');return w},
 sponge(){const w=ware(),Y=([x,y,z])=>mix('#f4cb55','#dda22c',.4+.6*cloud(x*2,y*2,z*2))
   const pores=g=>{const P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){const d=.03*step(.28,.5,noise(P.getX(i)*7,P.getY(i)*7,P.getZ(i)*7));P.setXYZ(i,P.getX(i)-N.getX(i)*d,P.getY(i)-N.getY(i)*d,P.getZ(i)-N.getZ(i)*d)}return g}
   const top=.36,f=(u,v)=>{const a=u*2*PI,q=(abs(sin(a))**7+abs(cos(a))**7)**(-1/7),r=min(1,v*1.18),h=v<.82?top:top-(top-.02)*min(1,(v-.82)/.18);const b=v<.7?0:.05*step(.7,.9,v);return [.98*q*sin(a)*r*(1-b*.4),v<.82?top-.05*step(.6,.82,v)*step(.6,.82,v):h-.05,1.77*q*cos(a)*r*(1-b*.2)]}
   w.add(pores(sheet(f,64,22,{solid:true})),{art:'pores',at:(x,y,z)=>[.5+x/2.4+y*.2,.5+z/4.2]},Y);w.add(turned([[0,0],[.95,.0,{k:2}],[1.0,.05],[1.0,.12],[.96,.15],[0,.15]],{n:64,fine:2,wave:(a,r)=>r*(abs(sin(a)/.99)**7+abs(cos(a)/1.78)**7)**(-1/7),color:([x,y,z])=>mix('#4f8f58','#356b40',.5+.5*noise(x*12,y*12,z*12))}),'dry',null,[0,.36,0]);return w},
 cube(){const w=ware(),S=1.62,c=S/3,ink=['#f2c22b','#f4efe4','#d23b2c','#e8792a','#3b9c58','#2f67b8'],pick=(f,i,j)=>ink[(f*5+i*7+j*3+i*j*(f+2)+f*i)%6]
   w.add(box(S-.05,S-.05,S-.05,.08,3),'satin','#1c1c22',[0,S/2,0])
   for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const t=()=>box(c-.075,.05,c-.075,.02,1);[[[i*c,S-.02,j*c],[0,0,0]],[[i*c,.02,j*c],[0,0,0]],[[i*c,S/2+j*c,S/2-.02],[PI/2,0,0]],[[i*c,S/2+j*c,-S/2+.02],[PI/2,0,0]],[[S/2-.02,S/2+j*c,i*c],[0,0,PI/2]],[[-S/2+.02,S/2+j*c,i*c],[0,0,PI/2]]].forEach(([at,turn],f)=>w.add(t(),'glaze',pick(f,i+1,j+1),at,turn))}
   return w},
 clock(){const w=ware(),B='#2f8583',D='#256a69',Y='#e0b052'
   w.add(turned([[0,-.62,{c:D}],[1.1,-.62],[1.34,-.56,{k:3}],[1.46,-.3],[1.46,.42],[1.42,.5]],{n:64}).rotateX(PI/2),'glaze',null,[0,1.92,0])
   w.add(turned([[1.36,.44,{c:Y}],[1.5,.44,{k:3}],[1.54,.54,{k:3}],[1.48,.64,{k:3}],[1.36,.64,{k:3}],[1.28,.54]],{n:64}).rotateX(PI/2),'brass',null,[0,1.92,0])
   w.add(turned([[1.3,.55],[.7,.55],[0,.551]],{n:64,fine:1}).rotateX(PI/2),{art:'clock',at:(x,y)=>[.5+x/2.62,.5-y/2.62]},'#ffffff',[0,1.92,0])
   for(const [l,r,t] of [[.62,.07,-1.05],[.95,.05,.95]])w.add(cut([[-r,-.14],[r,-.14],[r*.9,l*.8],[0,l],[-r*.9,l*.8]],.03,.01),'satin','#23262c',[0,1.92,.6],[0,0,-t]);w.add(turned([[0,0],[.1,0,{k:2}],[.1,.05,{k:2}],[0,.07]],{n:16}).rotateX(PI/2),'brass',Y,[0,1.92,.6])
   for(const s of [-1,1]){w.add(tube([[s*.72,.95,0],[s*.95,.3,.02],[s*1.05,.1,.03]],t=>.15-.03*t,{n:12,steps:8}),'glaze',D);w.add(lump([.17,.12,.17],{n:14,m:8}),'glaze',D,[s*1.06,.12,.03])
     w.add(turned([[.0,.52],[.3,.48],[.54,.3],[.66,.0,{k:3}],[.62,-.03,{s:1}],[.5,.22],[0,.4]].reverse(),{n:36}),'brass',Y,[s*.72,3.5,0],[0,0,-s*.42]);w.add(tube([[s*.56,3.2,0],[s*.72,3.56,0]],.05,{n:8,steps:2}),'steel',DARK);w.add(lump([.09,.09,.09],{n:12,m:8}),'brass',Y,[s*.94,4.0,0])}
   w.add(tube([[0,3.3,0],[0,3.72,0]],.045,{n:8,steps:2}),'steel',DARK);w.add(box(.34,.16,.2,.06),'steel',DARK,[0,3.78,0])
   w.add(tube([[-.86,3.96,0],[-.7,4.4,0],[0,4.58,0],[.7,4.4,0],[.86,3.96,0]],.06,{n:10,steps:24}),'brass',Y)
   for(const [x,y] of [[-.5,.3],[.5,.3],[0,-.45]])w.add(turned([[0,0],[.16,0,{k:2}],[.17,.1],[.13,.16,{k:2}],[0,.16]],{n:18}).rotateX(-PI/2),'brass',Y,[x,1.92+y,-.6]);return w},
 pencilcase(){const w=ware(),B='#3f5fa8',ring=(a,k,x=0)=>{const q=(abs(sin(a))**2.6+abs(cos(a))**3)**(-1/2.8);return [x,1.28+1.28*cos(a)*q*k,1.18*sin(a)*q*k]}
   // Creased cloth, smooth under the zip and where it is sewn to the ends.
   w.add(sheet((u,v)=>{const a=u*2*PI,x=v*2-1,e=.9+.1*(1-abs(x)**9)**.5,flat=(1-max(0,(cos(a)-.72)/.28)**.5)*(1-x**8),s=(.03*sin(x*22+3*sin(a*2))*abs(cos(a))+.02*noise(x*5,sin(a)*2,cos(a)*2))*flat,[,y,z]=ring(a,e+s);return [x*3.1,y,z]},56,40,{solid:true}),{art:'stars',at:(x,y,z)=>[.5+x/6.4,(.5+atan2(z,y-1.28)/(2*PI))]},'#ffffff')
   for(const s of [-1,1]){
     w.add(sheet((u,v)=>{const p=ring(u*2*PI,.9*v);p[0]=s*(3.1+.16*(1-v**4));return p},56,8,{flip:s>0}),'dry',B)
     w.add(tube(Array.from({length:28},(_,i)=>ring(i/28*2*PI,.9,s*3.1)),.07,{n:8,steps:84,closed:true}),'dry','#e8792a')
     w.add(box(.5,.05,.42,.02),'dry','#e8792a',[s*2.62,2.6,0])
   }
   w.add(box(5.2,.07,.4,.03),'dry','#22315c',[0,2.56,0]);for(let i=0;i<39;i++)w.add(box(.07,.05,.16,0),'brass','#e0b052',[-2.4+i*.127,2.61,0]);w.add(box(.34,.12,.24,.04),'brass','#e0b052',[1.6,2.66,0]);w.add(tube([[1.75,2.69,0],[2.05,2.71,.2],[2.3,2.6,.55],[2.4,2.3,.9]],[.09,.025],{n:8,steps:10}),'dry','#e8792a');return w},
}
// A roll: turned edges with fine rings, a cardboard core, one end of the tape loose.
function roll(w,R,r,h,color,dark){
 const n=72,rings=[];for(let i=0;i<=7;i++){const q=r+.02+(R-.05-r)*i/7;rings.push([q,h-.015*(i%2)])}
 w.add(turned([[r+.02,.01,{c:dark}],[R-.05,.0,{k:2}],[R,.05,{c:color,k:2}],[R,h-.05,{k:2}],[R-.05,h,{c:dark,s:1}],...rings.reverse().map(p=>[p[0],p[1]])],{n,fine:1}),'satin')
 w.add(turned([[r-.13,0,{c:'#c79a62'}],[r+.03,0,{s:1}],[r+.03,.02,{s:1}],[r+.03,h-.01,{s:1}],[r+.02,h],[r-.13,h,{s:1}],[r-.16,h-.04,{s:1}],[r-.16,.04,{s:1}],[r-.13,0]],{n,fine:1}),'dry')
 w.add(sheet((u,v)=>{const a=.5*u,q=R+.012+.22*u*u;return [q*sin(a),.03+(h-.06)*v,q*cos(a)]},10,1),'satin',color);w.add(sheet((u,v)=>{const a=.5*u,q=R+.004+.22*u*u;return [q*sin(a),.03+(h-.06)*v,q*cos(a)]},10,1,{flip:true}),'satin',dark)
}
// Letter blocks: soft edges, a colored frame and a raised picture on all six sides.
for(let k=0;k<6;k++)goods['block'+k]=()=>{
 const w=ware(),S=.88,ink=['#c8432f','#2f8583','#e0a23a','#4a6fae','#6d9438','#b8568a'],W=([x,y,z])=>mix('#e8c58e','#d2a366',.4+.9*noise(x*9+k,y*2,z*9))
 w.add(box(S,S,S,.055,2),'satin',W,[0,S/2,0])
 const sides=[[[0,S/2,S/2],[0,0,0]],[[0,S/2,-S/2],[0,PI,0]],[[S/2,S/2,0],[0,PI/2,0]],[[-S/2,S/2,0],[0,-PI/2,0]],[[0,S,0],[-PI/2,0,0]],[[0,0,0],[PI/2,0,0]]]
 sides.forEach(([at,turn],f)=>{const n=(k*6+f),c=ink[(k+f*2+(f>3?1:0))%6]
   w.add(sheet((u,v)=>[(u-.5)*.72,(v-.5)*.72,.0035],1,1),{art:'letters',at:(x,y)=>[((n%6)+.5+x/.72*.94)/6,(Math.floor(n/6)+.5-y/.72*.94)/6]},c,at,turn)})
 return w}
