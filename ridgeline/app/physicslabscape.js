// Draws the Physics Lab (physicslab.js). Every shape comes from the layout: the plywood
// decks, their painted sides, ledges and rods follow the solid shape exactly, and what
// lies on them (tape, paint, name plates) is cut to the same triangles.
import * as T from './node_modules/three/build/three.module.js'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {grain} from './surface.js'
import {layout,hall,hallNets,NET,labTests} from './physicslab.js'
import {physicsFloor,groupColors} from './physicslabfloor.js'
const {PI,sin,cos,min,max,abs,floor,ceil,round,hypot}=Math
const cream='#f1e2be',ink='#2a3442'
const mix=(a,b,t)=>a.map((n,k)=>n+(b[k]-n)*t),unit=v=>{const l=hypot(...v)||1;return v.map(n=>n/l)}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],minus=(a,b)=>a.map((n,k)=>n-b[k]),dot=(a,b)=>a.reduce((s,n,k)=>s+n*b[k],0)
// Keeps the part of a convex outline where f is not negative.
const cut=(p,f)=>{const out=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],u=f(a),v=f(b);if(u>=0)out.push(a);if(u<0!==v<0)out.push(mix(a,b,u/(u-v)))});return out}
const oblong=(x0,x1,y0,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
const smooth=(x,y,w,h,r=min(w,h)*.14)=>[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].flatMap(([s,t,q])=>Array.from({length:6},(_,i)=>{const a=(q+i/5)*PI/2;return [x+s*(w/2-r)+r*cos(a),y+t*(h/2-r)+r*sin(a)]}))
const disc=(x,y,r,n=14)=>Array.from({length:n},(_,i)=>[x+r*cos(i*2*PI/n),y+r*sin(i*2*PI/n)])

export function physicsLab({scene,mat,paint,rand,add,shade,strip,tape,yellow,ply,wood,white,paints,steel,iron,lamplit}){
 const floorMoves=physicsFloor({scene,mat,paint,rand,lamplit,strip,tape})

 // ---- Materials and pieces ---------------------------------------------------------------
 const coat=new Map(),dark=mat(0x4a3230,{roughness:.9}),foam=mat(groupColors.steps,{roughness:.9})
 // Every group of stations has the color of its lanes on the floor.
 const painted=group=>{if(!coat.has(group))coat.set(group,grain(mat(groupColors[group],{roughness:.62}),{scale:1.3,tone:.05,bump:.003}));return coat.get(group)}
 const batten=grain(mat(0xffe3b4,{map:ply.map,roughness:.7}),{scale:1.1,tone:.05,bump:.002,gloss:.2})
 // Bent sheets: their planks follow the curve instead of the room.
 const bent=lamplit(grain(mat(0xffd9a2,{map:ply.map,roughness:.55}),{scale:1.1,tone:.05,bump:.002,gloss:.2}))
 // The cut edge of plywood: thin layers, light and dark, once per sheet.
 const layers=mat(0xffffff,{roughness:.8,map:paint(256,64,(c,w,h)=>{
   ;['#8f5a2e','#e6b679','#bd8148','#ecc186','#b87a42','#e2b071','#a96c38'].forEach((color,i)=>{c.fillStyle=color;c.fillRect(0,i*h/7,w,h/7+1)})
   for(let i=0;i<120;i++){c.fillStyle=i%2?'rgba(90,48,20,.16)':'rgba(255,230,184,.16)';c.fillRect(rand()*w,rand()*h,10+rand()*40,2)}
   c.fillStyle='rgba(50,26,14,.8)';c.fillRect(0,h-5,w,5)
 })})
 // Name plates, all in one picture.
 const short=v=>String(+v.toFixed(2)),words=[]
 for(const s of labTests){
   const solid=layout.solids.find(o=>o.id===s.solids[0]);if(!solid||!['ramp','step','ceiling'].includes(solid.part))continue
   const big=s.degrees&&s.group!=='curved'?s.degrees+'°':s.height&&s.group!=='bumps'?short(s.height):s.under?short(s.under):s.radius?'R'+s.radius:'×'+s.count
   words.push([s.id,big,({grades:'CLIMB',sides:'SIDE SLOPE',jumps:'KICKER',drops:'DROP',steps:'LEDGE'})[s.group]??s.name.toUpperCase(),groupColors[s.group]])
 }
 const COLS=4,ROWS=ceil(words.length/COLS)
 const plates=mat(0xffffff,{roughness:.6,map:paint(COLS*384,ROWS*192,c=>{
   c.textAlign='center';c.textBaseline='middle'
   words.forEach(([,big,small,color],i)=>{
     c.save();c.translate(i%COLS*384,floor(i/COLS)*192);c.fillStyle=color;c.fillRect(0,0,384,192);c.fillStyle=cream;c.beginPath();c.roundRect(12,12,360,168,18);c.fill()
     c.fillStyle=ink;c.font='900 104px sans-serif';c.fillText(big,192,76,330);c.fillStyle=color;c.fillRect(34,128,316,40);c.fillStyle=cream;c.font='800 32px sans-serif';c.fillText(small,192,149,296);c.restore()
   })
 })})
 // u and v from 0 to 1 on the plate of a station.
 const plateUv=id=>{const i=words.findIndex(w=>w[0]===id);return (u,v)=>[(i%COLS+u)/COLS,1-(floor(i/COLS)+1-v)/ROWS]}
 // Triangles are gathered per material and handed over once.
 const heaps=new Map()
 function face(m,corners){
   if(corners.length<3)return
   if(!heaps.has(m))heaps.set(m,[[],[],[]]);const [P,N,U]=heaps.get(m)
   for(let i=2;i<corners.length;i++){
     let t=[corners[0],corners[i-1],corners[i]];const n=cross(minus(t[1][0],t[0][0]),minus(t[2][0],t[0][0]));if(hypot(...n)<1e-7)continue
     if(dot(n,t[0][1])<0)t=[t[0],t[2],t[1]]
     for(const [p,q,uv] of t){P.push(...p);N.push(...q);U.push(...uv)}
   }
 }
 const box=(m,x,y,z,w,h,d,r=.05,n=2)=>add(new RoundedBoxGeometry(w,h,d,n,min(r,w/2.1,h/2.1,d/2.1)),m,x,y,z)

 // A deck from rows of points. Places on it are [across, along], measured on the sheet.
 function deck(rows,flat){
   const n=rows[0].length,mid=(n-1)/2,U=[0],S=[0]
   for(let j=1;j<n;j++)U.push(U[j-1]+hypot(rows[0][j][0]-rows[0][j-1][0],rows[0][j][2]-rows[0][j-1][2]))
   const center=r=>mix(r[floor(mid)],r[ceil(mid)],.5);for(let i=1;i<rows.length;i++)S.push(S[i-1]+hypot(...minus(center(rows[i]),center(rows[i-1]))))
   const tris=[],near=new Map()
   for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){
     const a=[i-1,j-1],b=[i-1,j],c=[i,j],d=[i,j-1]
     for(const k of [[a,b,c],[a,c,d]]){
       const p=k.map(([r,q])=>rows[r][q]);let N=cross(minus(p[1],p[0]),minus(p[2],p[0]));if(N[1]<0)N=N.map(v=>-v)
       const t={i,j,p,k:k.map(q=>q[0]*n+q[1]),N,first:k[1]===b};tris.push(t);for(const q of t.k)near.has(q)?near.get(q).push(t):near.set(q,[t])
     }
   }
   // Even shading across a bend, a hard line at a fold.
   for(const t of tris)t.n=t.k.map(q=>flat?unit(t.N):unit(near.get(q).filter(o=>dot(unit(o.N),unit(t.N))>.8).reduce((s,o)=>s.map((v,x)=>v+o.N[x]),[0,0,0])))
   const lay=(m,shape,lift=.018,uv=(u,s)=>[(rows[0][0][0]+u)/15,s/52])=>{
     const us=shape.map(p=>p[0]),ss=shape.map(p=>p[1]),u0=min(...us),u1=max(...us),s0=min(...ss),s1=max(...ss)
     for(const {i,j,p,n:N,first} of tris){
       if(U[j-1]>=u1||U[j]<=u0||S[i-1]>=s1||S[i]<=s0)continue
       const u=q=>(q[0]-U[j-1])/(U[j]-U[j-1]),v=q=>(q[1]-S[i-1])/(S[i]-S[i-1])
       const part=first?cut(cut(cut(shape,v),q=>1-u(q)),q=>u(q)-v(q)):cut(cut(cut(shape,u),q=>1-v(q)),q=>v(q)-u(q))
       face(m,part.map(q=>{
         const w=first?[1-u(q),u(q)-v(q),v(q)]:[1-v(q),u(q),v(q)-u(q)],at=k=>[0,1,2].map(x=>w[0]*k[0][x]+w[1]*k[1][x]+w[2]*k[2][x]),N1=unit(at(N))
         return [at(p).map((c,x)=>c+N1[x]*lift),N1,uv(q[0],q[1])]
       }))
     }
   }
   // Seen by somebody who drives along it, is `across` to the right?
   const a=minus(rows[0][n-1],rows[0][0]),b=minus(rows[1][0],rows[0][0]),right=a[2]*b[0]-a[0]*b[2]>0
   return {lay,U,S,wide:U[n-1],long:S.at(-1),right}
 }
 // The upright side under a row of points: places on it are [along, height].
 function side(points,inner,base=0){
   const D=[0],out=[];for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],e=[b[0]-a[0],0,b[2]-a[2]],l=hypot(...e);let n=[e[2]/l,0,-e[0]/l]
     if(dot(n,minus(a,inner[i-1]))<0)n=n.map(v=>-v)
     D.push(D[i-1]+l);out.push(n)
   }
   const at=i=>{const a=out[max(0,i-1)],b=out[min(out.length-1,i)];return dot(a,b)>.9?unit(a.map((v,k)=>v+b[k])):null}
   const round=points.map((_,i)=>at(i)),e=minus(points[1],points[0]),right=-out[0][2]*e[0]+out[0][0]*e[2]<0
   // `under` and `over`: only what lies that far below the top edge.
   const put=(m,shape,lift=.015,{under=0,over=0,uv=(d,y)=>[d/15,y/52]}={})=>{
     const lo=min(...shape.map(p=>p[0])),hi=max(...shape.map(p=>p[0]))
     for(let i=1;i<points.length;i++){
       if(D[i-1]>=hi||D[i]<=lo||max(points[i][1],points[i-1][1])-base<.004)continue
       const l=D[i]-D[i-1],t=q=>(q[0]-D[i-1])/l,top=q=>points[i-1][1]+(points[i][1]-points[i-1][1])*t(q)
       let p=cut(cut(cut(cut(shape,t),q=>1-t(q)),q=>q[1]-base),q=>top(q)-under-q[1]);if(over)p=cut(p,q=>q[1]-top(q)+over)
       const n=out[i-1],a=round[i-1]??n,b=round[i]??n
       face(m,p.map(q=>{const k=t(q),N=unit(mix(a,b,k)),P=mix(points[i-1],points[i],k);return [[P[0]+n[0]*lift,q[1],P[2]+n[2]*lift],N,uv(q[0],q[1],top(q))]}))
     }
   }
   const top=d=>{let i=1;while(i<D.length-1&&D[i]<d)i++;return points[i-1][1]+(points[i][1]-points[i-1][1])*(d-D[i-1])/(D[i]-D[i-1])}
   return {put,long:D.at(-1),high:max(...points.map(p=>p[1])),right,top}
 }
 const whole=o=>oblong(-1,o.long+1,-1,o.high+1)
 // Tape with dark slanted bars, `at` is where to lay it: [m, shape, lift].
 const hazard=(at,x0,x1,y0,y1,lift=.016,step=.8)=>{
   const h=y1-y0;at(yellow,oblong(x0,x1,y0,y1),lift)
   for(let x=x0-h;x<x1;x+=step){const p=cut(cut([[x,y0],[x+step/2,y0],[x+step/2+h,y1],[x+h,y1]],q=>q[0]-x0),q=>x1-q[0]);if(p.length>2)at(iron,p,lift+.008)}
 }
 const plate=(id,at,x,y,w,right,lift=.03)=>{const uv=plateUv(id),h=w/2;at(plates,smooth(x,y,w,h,h*.1),lift,(d,v)=>uv(right?(d-x)/w+.5:.5-(d-x)/w,(v-y)/h+.5))}
 const onSide=s=>(m,p,lift,uv)=>s.put(m,p,lift,uv?{uv}:{})

 // Painted plywood under a deck: the cut edge of the sheet on top, a cream line, and where
 // it is high enough a frame of battens with screws in them.
 function skirt(s,color,id,tag){
   if(s.high<.02)return
   const all=whole(s),t=min(.2,s.high*.4),along=(d,y)=>[y/15,d/52]
   s.put(color,all,0)
   s.put(layers,all,.012,{over:t,uv:(d,y,top)=>[d/6,1-(top-y)/t]})
   const tall=s.high>3,rail=.3
   if(!tall){if(s.high>.5)s.put(white,all,.012,{under:t+.14,over:t+.14+min(.22,s.high*.14)});s.put(dark,oblong(-1,s.long+1,-1,.07),.012)}
   else{
     s.put(batten,all,.018,{under:t,over:t+rail,uv:along});s.put(dark,all,.01,{under:t+rail,over:t+rail+.05});s.put(white,all,.01,{under:t+rail+.22,over:t+rail+.44})
     s.put(dark,oblong(0,s.long,rail,rail+.05),.01);s.put(batten,oblong(0,s.long,0,rail),.018,{uv:along})
     const n=max(1,round(s.long/3.4)),step=(s.long-rail)/n
     for(let k=0;k<=n;k++){
       const d=k*step,h=s.top(d+rail/2)-t;if(h<rail*2)continue
       s.put(dark,oblong(d-.05,d+rail+.05,0,99),.012,{under:t+rail});s.put(batten,oblong(d,d+rail,0,99),.024,{under:t})
       for(const y of [.15,h-.16])s.put(steel,disc(d+rail/2,y,.05,12),.03)
       // Struts across the high bays, to and fro.
       if(k<n){
         const a=d+rail,b=d+step,y=min(s.top(a),s.top(b))-t-rail
         if(y>4.6){const m=floor(y/3.6),H=(y-rail)/m;for(let q=0;q<m;q++){
           const lo=rail+q*H,flip=(k+q)%2,A=flip?b:a,B=flip?a:b,w=.13*(flip?-1:1)
           s.put(batten,[[A-w,lo],[A+w,lo],[B+w,lo+H],[B-w,lo+H]].map(([x,v])=>[min(b,max(a,x)),v]),.015)
           if(q)s.put(batten,oblong(a,b,lo-.13,lo+.13),.02,{uv:along})
         }}
       }
     }
   }
   if(tag){
     const [d,w]=tag,h=s.top(d);if(h>1)plate(id,onSide(s),d,max(w/4+.36,min(h-t-rail-(tag[2]?.08:.6)-w/4,tag[2]??2.6)),w,s.right)
   }
 }
 // An arrow head on a deck, its point at `s`.
 const chevron=(o,u,s,wide=1.7,thick=.5)=>{for(const k of [-1,1])o.lay(yellow,[[u,s],[u+k*wide,s-wide*.75],[u+k*wide,s-wide*.75-thick],[u,s-thick]],.022)}

 // ---- Ramps, slopes and curves --------------------------------------------------------------
 const station=s=>labTests.find(t=>t.id===s.station)
 for(const s of layout.solids){
   if(s.form!=='mesh')continue
   // The upper half of the points are the top, row by row. A row ends where the way turns back.
   const top=s.vertices.slice(0,s.vertices.length/2),e=minus(top[1],top[0]);let n=2;while(n<top.length&&dot(minus(top[n],top[n-1]),e)>0)n++
   const rows=Array.from({length:top.length/n},(_,i)=>top.slice(i*n,i*n+n)),{group}=station(s),color=painted(group)
   const straight=rows.length<9,o=deck(rows,straight),{wide:W,long:L}=o,curved=s.id==='bend'
   o.lay(curved?bent:ply,oblong(-1,W+1,-1,L+1),0)
   const col=j=>rows.map(r=>r[j]),lines=[[col(0),col(1)],[col(n-1),col(n-2)],[rows[0],rows[1]],[rows.at(-1),rows.at(-2)]]
   for(const [k,[line,inner]] of lines.entries()){
     const a=side(line,inner);if(a.high<.02)continue
     // Where the name goes: under the highest place of a side. Beside a side slope it stands high, above the lower neighbor.
     let best=0;for(let i=1;i<40;i++)if(a.top(i/40*a.long)>a.top(best)+1e-4)best=i/40*a.long
     const w=min(3.4,a.high*1.1,a.long*.5);let d=best
     if(k<2){if(group==='grades')d=best+4;else if(group==='drops')d=best+5;else if(group==='jumps')d=a.long-w/2-.45;else if(group==='sides')d=a.long/2}else d=a.long/2
     skirt(a,color,s.id==='bend'||s.id==='quarter'||group==='sides'||k<2||a.high>.9?s.station:null,s.id!=='whoops'&&w>.5?[min(d,a.long-w/2-.1),group==='sides'?1.4:w,group==='sides'?99:undefined]:null)
   }
   // Tape along both edges and over the folds.
   const b=W>4?.42:.2,g=W>4?.06:.04
   for(const u of [[g,g+b],[W-g-b,W-g]])o.lay(tape,oblong(...u,.12,L-(straight&&rows.at(-1)[0][1]>.1?.47:.05)))
   if(straight){
     for(const v of o.S.slice(1,-1))o.lay(tape,oblong(0,W,v-.22,v+.22),.026)
     const rise=o.S[1],drop=rows.at(-1)[0][1]>.1
     if(drop)hazard((m,p,l)=>o.lay(m,p,l),.04,W-.04,L-.46,L-.06,.014)
     if(W>4){
       const w=min(2.6,rise*.62);plate(s.station,(m,p,l,uv)=>o.lay(m,p,l,uv),W/2,w/4+.35,w,o.right,.024)
       const from=w/2+2.1,to=rise-.7,count=min(5,max(1,floor((to-from)/1.7)+1));for(let i=0;i<count;i++)if(from+i*1.7<=to+.3)chevron(o,W/2,min(to,from+i*1.7),1.5,.42)
     }else for(const v of [1.6,3,4.4,5.8])chevron(o,W/2,v,.55,.3)
   }else if(s.id==='whoops'){
     // A line on top of every hump, and where the first one starts.
     for(let k=0;k<8;k++){const v=(k+.5)*L/8;o.lay(k%2?white:yellow,oblong(.6,W-.6,v-.24,v+.24),.02)}
     for(const v of [1.7,2.05+L/8-.4])chevron(o,W/2,v,.8,.3)
   }else if(group==='sides'||curved){
     // Where to drive: a broken line in the middle.
     for(let v=curved?6:7.4;v<L-3;v+=2.4)if(!curved||floor(v/2.4)%5)o.lay(white,oblong(W/2-.08,W/2+.08,v,v+1.3),.02)
     for(const v of curved?[2.8,4.2,...[1,2,3,4].map(k=>6+k*(L-8)/5)]:[4,5.4,L-3.6])chevron(o,W/2,v,1.3,.4)
     plate(s.station,(m,p,l,uv)=>o.lay(m,p,l,uv),W/2,.95,2.4,o.right,.024)
     // Joints between the bent sheets.
     if(curved)for(let v=5.2,k=0;v<L-2;v+=5.2,k++)o.lay(dark,oblong(.5,W-.5,v-.025,v+.025),.006)
   }else{
     for(const u of [W*.25,W*.75])for(const v of [2.6,3.9,5.2])chevron(o,u,v,1.2,.4)
     plate(s.station,(m,p,l,uv)=>o.lay(m,p,l,uv),W/2,1,2.4,o.right,.024)
     o.lay(dark,oblong(W/2-.025,W/2+.025,2.4,L),.006)
     const v=o.S.at(-2);o.lay(steel,oblong(0,W,v-.16,v+.12),.02);o.lay(dark,oblong(0,W,v-.2,v-.16),.02)
   }
   const xs=top.map(p=>p[0]),zs=top.map(p=>p[2]),x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs)
   if(!curved)shade((x0+x1)/2,(z0+z1)/2,x1-x0+2.4,z1-z0+2.4,.014)
 }

 // ---- Ledges and the low ceiling ----------------------------------------------------------------
 for(const s of layout.solids){
   if(s.part!=='step'&&s.part!=='ceiling')continue
   const [x,y,z]=s.center,[w,h,d]=s.size,x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,Y=y+h/2,base=y-h/2
   const rows=[[[x0,Y,z1],[x1,Y,z1]],[[x0,Y,z0],[x1,Y,z0]]],o=deck(rows,true),roof=s.part==='ceiling'
   o.lay(ply,oblong(0,w,0,d),0)
   // As many sheets as it takes, every third one painted.
   const sheets=max(1,round(h/.1)),t=h/sheets
   for(const [k,[line,inner]] of [[rows[0],rows[1]],[rows[1],rows[0]],[rows.map(r=>r[0]),rows.map(r=>r[1])],[rows.map(r=>r[1]),rows.map(r=>r[0])]].entries()){
     const a=side(line,inner,base);a.put(layers,whole(a),0,{uv:(q,v)=>[q/6,(v-base)/t]})
     if(roof){hazard((m,p,l)=>a.put(m,p,l),.04,a.long-.04,base+.03,Y-.03,.012,.7);if(k<2){a.put(white,smooth(a.long/2,y,1.7,h-.02,.03),.022);sign(a,y)}continue}
     for(let i=1;i<sheets;i+=3)a.put(painted('steps'),oblong(0,a.long,base+i*t+.012,base+i*t+t-.018),.006)
     if(h>.3){const v=min(1.1,(h-.06)*2);for(const q of k<2?[.24,.76]:[.5])plate(s.station,onSide(a),a.long*q,Y-h/2,v,a.right,.014)}
     // The tape on the edge is folded over it.
     if(k<2)a.put(tape,whole(a),.012,{over:min(.05,h*.4)})
   }
   for(const v of [[0,.34],[d-.34,d]])o.lay(tape,oblong(.02,w-.02,...v),.014)
   for(const u of [[.02,.3],[w-.3,w-.02]])o.lay(tape,oblong(...u,.34,d-.34),.014)
   if(!roof){plate(s.station,(m,p,l,uv)=>o.lay(m,p,l,uv),w/2,1.5,2.4,o.right,.016);chevron(o,w/2,4.4,1.3,.4);shade(x,z,w+1.6,d+1.6,.014);continue}
   // Underneath, for those who fit: boards and a line of tape.
   const under=(m,shape,lift)=>face(m,shape.map(([u,v])=>[[u,base-lift,v],[0,-1,0],[u/15,v/52]]))
   under(ply,oblong(x0,x1,z0,z1),0);under(white,oblong(x-.08,x+.08,z0+.3,z1-.3),.012);for(const q of [z0,z1-.4])hazard(under,x0,x1,q,q+.4,.01)
   shade(x,z,w+1,d+1,.014)
 }
 // "2.2" on the edge of the low ceiling, with a mark that points at the height.
 function sign(a,y){
   const uv=plateUv('ceiling'),h=.25,w=.62;a.put(plates,oblong(a.long/2-w/2,a.long/2+w/2,y-h/2,y+h/2),.028,{uv:(d,v)=>{const u=(d-a.long/2)/w;return uv(.5+(a.right?u:-u)*.76,.4+.52*((v-y)/h+.5))}})
   for(const k of [-1,1])a.put(iron,[[a.long/2+k*.58,y-.08],[a.long/2+k*.72,y+.07],[a.long/2+k*.44,y+.07]],.028)
 }

 // ---- Rods, posts, the wall ------------------------------------------------------------------------
 const turned=(points,n)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
 let rods=0
 for(const s of layout.solids){
   if(s.form!=='cylinder')continue
   const [x,y,z]=s.center,{radius:r,height:h}=s
   if(s.part==='rod'){
     const c=min(.03,r*.2),i=rods++,m=s.station==='washboard'&&i%2?wood:paints[[4,1,0,2][i%4]],on=[]
     add(turned([[0,-h/2],[r-c,-h/2],[r,-h/2+c],[r,h/2-c],[r-c,h/2],[0,h/2]],28).rotateZ(PI/2),m,x,0,z)
     for(const k of [-1,1])add(new T.CylinderGeometry(r+.004,r+.004,.16,28,1,true).rotateZ(PI/2),steel,x+k*(h/2-.14),0,z)
     // Tape holds it: flat on the floor, up and over, and down again.
     const R=r+.011,line=[[-R-.5,.02,0,1],[-R,.02,0,1],...Array.from({length:15},(_,q)=>{const a=PI*(1-q/14);return [R*cos(a),R*sin(a),cos(a),sin(a)]}),[R,.02,0,1],[R+.5,.02,0,1]]
     for(let q=1;q<line.length;q++)if(q!==2&&q!==line.length-2)on.push([line[q-1],line[q]])
     for(const k of h>5?[-.4,.4]:[-.3,.3])for(const [a,b] of on){const X=x+k*h;face(tape,[[a,-.24],[b,-.24],[b,.24],[a,.24]].map(([p,w])=>[[X+w,p[1],z+p[0]],[0,p[3],p[2]],[0,0]]))}
     shade(x,z,h+.6,r*2+1.1,.013)
   }else if(h>2.5){
     // The post: steel in a foam sleeve, ring by ring, no wider than its radius.
     const b=.5,n=round(h/b);for(let i=0;i<n;i++){const a=y-h/2+i*h/n,e=a+h/n;add(turned([[r-.05,a+.005],[r-.015,a+.02],[r,a+.06],[r,e-.06],[r-.015,e-.02],[r-.05,e-.005]],48),i%2?white:foam,x,0,z)}
     add(turned([[r-.05,y-h/2],[r-.05,y+h/2-.03],[r-.09,y+h/2],[0,y+h/2]],40),steel,x,0,z);add(turned([[0,y+h/2+.012],[.2,y+h/2+.012]],28).scale(1,1,1),yellow,x,0,z)
     add(turned([[r+.36,0],[r+.36,.018],[r+.33,.026],[r-.02,.026]],48),steel,x,0,z);for(let i=0;i<8;i++){const a=(i+.5)*PI/4;add(turned([[.055,.026],[.05,.034],[0,.034]],12),iron,x+(r+.19)*cos(a),0,z+(r+.19)*sin(a))}
     shade(x,z,r*2+2.4,r*2+2.4,.014)
   }else{
     // Legs of the ceiling.
     add(turned([[r-.02,y-h/2],[r-.02,y+h/2]],28),steel,x,0,z)
     for(const [a,e,m] of [[.04,.34,iron],[.5,.9,yellow],[.94,1.34,foam],[1.38,1.78,yellow]])add(turned([[r-.02,a],[r,a+.02],[r,e-.02],[r-.02,e]],28),m,x,0,z)
     add(turned([[r+.1,0],[r+.1,.015],[r-.03,.025]],28),steel,x,0,z)
   }
 }
 for(const s of layout.solids){
   if(s.part!=='wall')continue
   // Pads strapped to a core, together exactly as large as the wall.
   const [x,y,z]=s.center,[w,h,d]=s.size,n=5,W=w/n,low=y-h/2
   box(iron,x,y,z,w-.12,h-.12,d-.24,.03,1)
   for(let i=0;i<n;i++)for(const [a,e,m] of [[0,.62,iron],[.62,h-.62,i%2?white:foam],[h-.62,h,i%2?foam:white]])box(m,x-w/2+(i+.5)*W,low+(a+e)/2,z,W,e-a,d,.09,3)
   for(const k of [-1,1]){
     const on=(m,shape,lift)=>face(m,shape.map(([u,v])=>[[x+u,v,z+k*(d/2+lift)],[0,0,k],[0,0]]))
     for(let i=0;i<n;i++)hazard(on,-w/2+i*W+.12,-w/2+(i+1)*W-.12,low+.13,low+.49,.008,.62)
     // Stitches along the pads, and the target in the middle.
     for(let i=0;i<n;i++)for(let q=0;q<9;q++)for(const v of [.76,h-.76]){const u=-w/2+i*W+.24+q*.23;on(i%2?paints[4]:white,oblong(u,u+.13,low+v-.016,low+v+.016),.008)}
     for(const [j,q] of [.66,.5,.34,.17].entries())on(j%2?foam:white,disc(0,y,q,48),.008+j*.006)
     for(const u of [-W*2,W*2])for(const q of [-1,1])on(yellow,[[u+q*.55,y+.42],[u,y],[u,y-.3],[u+q*.55,y+.12]],.01)
   }
   shade(x,z,w+2,d+2.6,.014)
 }

 // ---- Nets behind the barrier: string between poles, hung from a rope ------------------------------
 const cord=mat(cream,{roughness:.9})
 {
   const low=1.7,V=(...p)=>new T.Vector3(...p),up=V(0,1,0)
   const line=(m,a,b,r,n=3)=>{const d=minus(b,a),l=hypot(...d),o=new T.CylinderGeometry(r,r,l,n,1,true);o.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,V(...d).divideScalar(l)));add(o,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)}
   for(const [x0,z0,x1,z1] of hallNets){
     const l=hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l,mx=(hall.x0+hall.x1)/2,mz=(hall.z0+hall.z1)/2
     // Away from the hall.
     const s=(x0-mx)*-uz+(z0-mz)*ux>0?1:-1,ox=-uz*s,oz=ux*s,bays=max(2,round(l/8.5)),half=bays*3,N=half*2,M=11
     const at=(i,j)=>{const t=i/N,v=j/M,g=.1+.4*sin(t*bays*PI)**2*sin(v*PI);return [x0+ux*l*t+ox*g,low+(NET-low)*v-.25*sin(t*bays*PI)**2*v,z0+uz*l*t+oz*g]}
     const E=[0,3,6,9,M];for(let i=0;i<=N;i++)for(let k=1;k<E.length;k++)line(cord,at(i,E[k-1]),at(i,E[k]),.035)
     for(let j=0;j<=M;j++)for(let i=0;i<N;i++)line(cord,at(i,j),at(i+1,j),j===M?.09:j?.035:.06,j===M?6:3)
     for(let i=0;i<=bays;i++){
       const t=i/bays*l,x=x0+ux*t+ox*.55,z=z0+uz*t+oz*.55;add(new T.CylinderGeometry(.2,.24,NET+.6,18),i%2?wood:paints[1],x,(NET+.6)/2,z);add(new T.SphereGeometry(.34,18,12),paints[0],x,NET+.7,z)
       for(const v of [1.5,NET*.5,NET-.3])add(new T.CylinderGeometry(.25,.25,.24,18,1,true),tape,x,v,z)
     }
   }
 }

 for(const [m,[P,N,U]] of heaps){const g=new T.BufferGeometry();for(const [name,list,n] of [['position',P,3],['normal',N,3],['uv',U,2]])g.setAttribute(name,new T.Float32BufferAttribute(list,n));add(g,m)}
 return {update(dt){floorMoves?.update?.(dt)}}
}
