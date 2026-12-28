// Cuts a model into a few convex pieces. cut([x, y, z, x, y, z, …]) takes triangles
// and returns [['hull', corner points, [0, 0, 0]], …], as debris.js reads them.
const {abs,max,min,hypot,sqrt,cos,sin}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const n=hypot(...a)||1;return a.map(v=>v/n)}
// Where to look for corners: along the axes, across the edges, and all round.
const ways=[];for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1])if(x||y||z)ways.push(unit([x,y,z]))
for(let i=0;i<34;i++){const y=1-2*(i+.5)/34,a=i*2.39996,k=sqrt(1-y*y);ways.push([cos(a)*k,y,sin(a)*k])}
const tight=.004
function corners(points){
 const out=[]
 for(const w of ways){let best=null,far=-1e9;for(const p of points){const d=dot(p,w);if(d>far){far=d;best=p}}if(best&&!out.some(p=>hypot(...sub(p,best))<.02))out.push(best)}
 // A flat thing gets a little body.
 for(const k of [0,1,2]){const a=min(...out.map(p=>p[k])),b=max(...out.map(p=>p[k]));if(b-a<.06)for(const p of out.slice())for(const s of [-.03,.03]){const q=p.slice();q[k]=(a+b)/2+s;out.push(q)}}
 return out
}
// The faces round a cloud of points: [[outward normal, distance], …] and the volume.
function wrap(points){
 const faces=[],o=[0,1,2].map(k=>points.reduce((s,p)=>s+p[k],0)/points.length)
 let volume=0
 let a=points[0],b=a,c=null,d=null,far=0
 for(const p of points){const l=hypot(...sub(p,a));if(l>far){far=l;b=p}}
 far=0;for(const p of points){const l=hypot(...cross(sub(b,a),sub(p,a)));if(l>far){far=l;c=p}}
 if(!c)return {planes:[],volume:0,o}
 const n=unit(cross(sub(b,a),sub(c,a)));far=1e-5;for(const p of points){const l=abs(dot(n,sub(p,a)));if(l>far){far=l;d=p}}
 if(!d)return {planes:[],volume:0,o}
 const mid=[0,1,2].map(k=>(a[k]+b[k]+c[k]+d[k])/4)
 const face=(p,q,r)=>{let m=unit(cross(sub(q,p),sub(r,p))),w=dot(m,p);if(dot(m,mid)>w){[q,r]=[r,q];m=m.map(v=>-v);w=-w}return {p,q,r,m,w}}
 let list=[face(a,b,c),face(a,b,d),face(a,c,d),face(b,c,d)]
 for(const p of points){
   const seen=list.filter(f=>dot(f.m,p)>f.w+1e-6);if(!seen.length)continue
   const edges=[];for(const f of seen)for(const [u,v] of [[f.p,f.q],[f.q,f.r],[f.r,f.p]]){const i=edges.findIndex(([s,t])=>s===v&&t===u);if(i>=0)edges.splice(i,1);else edges.push([u,v])}
   list=list.filter(f=>!seen.includes(f))
   for(const [u,v] of edges){const m=cross(sub(v,u),sub(p,u));if(hypot(...m)>1e-10)list.push(face(u,v,p))}
 }
 for(const f of list){volume+=dot(sub(f.p,mid),cross(sub(f.q,mid),sub(f.r,mid)))/6;faces.push([f.m,f.w])}
 return {planes:faces,volume:abs(volume),o:mid}
}
function hull(flat){
 const points=[];for(let i=0;i<flat.length;i+=3)points.push(flat.slice(i,i+3))
 const {planes,o}=wrap(points),s=['hull',flat,[0,0,0]];s.planes=planes;s.middle=o;return s
}
// How far a point lies outside a shape, below 0 inside.
function signed(p,s){
 const [type,z,at]=s
 if(type==='hull')return max(...s.planes.map(([m,w])=>dot(m,p)-w))
 const [x,y,w]=sub(p,at)
 if(type==='sphere')return hypot(x,y,w)-z[0]
 const d=type==='box'?[abs(x)-z[0],abs(y)-z[1],abs(w)-z[2]]:[hypot(x,w)-z[1],abs(y)-z[0]]
 return hypot(...d.map(n=>max(n,0)))+min(max(...d),0)
}
// Both halves of a list of polygons, cut through at a[k] = v.
function halves(list,k,v){
 const out=[[],[]]
 for(const poly of list){
   const lo=min(...poly.map(p=>p[k])),hi=max(...poly.map(p=>p[k]))
   if(hi<=v+tight){out[0].push(poly);continue}if(lo>=v-tight){out[1].push(poly);continue}
   for(const s of [0,1]){const q=[],inside=p=>s?p[k]>=v:p[k]<=v
     poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length];if(inside(a))q.push(a);if(inside(a)!==inside(b)){const t=(v-a[k])/(b[k]-a[k]);q.push(a.map((n,j)=>n+(b[j]-n)*t))}})
     if(q.length>2)out[s].push(q)}
 }
 return out
}
// A piece that rounding made flat is no piece.
const sound=h=>h.planes.length>3&&h.planes.every(([,w])=>Number.isFinite(w))
function cut(tris,{most=12,gain=.018}={}){
 const list=[];for(let i=0;i<tris.length;i+=9)list.push([tris.slice(i,i+3),tris.slice(i+3,i+6),tris.slice(i+6,i+9)])
 const part=polys=>{const seen=new Map();for(const q of polys)for(const v of q)seen.set(v.join(),v);const p=corners([...seen.values()]),{volume}=wrap(p);return {polys,p,volume}}
 const best=one=>{
   if(one.best!==undefined)return one.best
   one.best=null
   for(const k of [0,1,2]){
     const a=min(...one.p.map(p=>p[k])),b=max(...one.p.map(p=>p[k]));if(b-a<.25)continue
     for(let i=1;i<10;i++){const h=halves(one.polys,k,a+(b-a)*i/10);if(!h[0].length||!h[1].length)continue
       const two=h.map(part),saved=one.volume-two[0].volume-two[1].volume;if(!one.best||saved>one.best.saved)one.best={saved,two}}
   }
   return one.best
 }
 const parts=[part(list)],whole=parts[0].volume
 while(parts.length<most){
   let at=-1,saved=whole*gain;parts.forEach((p,i)=>{const b=best(p);if(b&&b.saved>saved){saved=b.saved;at=i}})
   if(at<0)break
   parts.splice(at,1,...parts[at].best.two)
 }
 return parts.filter(p=>p.volume>1e-4).map(p=>hull(p.p.flat().map(n=>Math.round(n*100)/100))).filter(sound)
}
// Round and hollow things in wedges, like a cake, so that the hollow stays open.
cut.wedges=(tris,count=10,most=3)=>{
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<tris.length;i+=3){x0=min(x0,tris[i]);x1=max(x1,tris[i]);z0=min(z0,tris[i+2]);z1=max(z1,tris[i+2])}
 const X=(x0+x1)/2,Z=(z0+z1)/2,turn=(p,a,back)=>{const x=p[0]-(back?0:X),z=p[2]-(back?0:Z),q=[x*cos(a)-z*sin(a),p[1],x*sin(a)+z*cos(a)];return back?[q[0]+X,q[1],q[2]+Z]:q}
 const list=[];for(let i=0;i<tris.length;i+=9)list.push([0,3,6].map(k=>tris.slice(i+k,i+k+3)))
 return Array.from({length:count},(_,n)=>{
   // Turned so that the wedge lies along x: between the planes z = 0 and, turned on, z = 0 again.
   const a=n/count*2*Math.PI,step=2*Math.PI/count,one=halves(list.map(t=>t.map(p=>turn(p,a))),2,0)[1],two=halves(one.map(t=>t.map(([x,y,z])=>[x*cos(-step)-z*sin(-step),y,x*sin(-step)+z*cos(-step)])),2,0)[0]
   const flat=two.flatMap(poly=>poly.slice(2).flatMap((_,k)=>[poly[0],poly[k+1],poly[k+2]].flat()))
   return flat.length?cut(flat,{most,gain:.06}).map(h=>{const out=[];for(let i=0;i<h[1].length;i+=3)out.push(...turn(h[1].slice(i,i+3),step-a,true));return hull(out.map(n=>Math.round(n*100)/100))}):[]
 }).flat().filter(sound)
}
cut.hull=hull
// Fine models have more triangles than it takes: corners closer together than `size` become one.
function coarse(tris,size=.05){
 if(tris.length<9*1500)return tris
 const out=[],seen=new Set(),key=i=>[0,1,2].map(k=>Math.round(tris[i+k]/size)).join()
 for(let i=0;i<tris.length;i+=9){
   const c=[key(i),key(i+3),key(i+6)];if(c[0]===c[1]||c[1]===c[2]||c[0]===c[2])continue
   const id=c.slice().sort().join('|');if(seen.has(id))continue
   seen.add(id);out.push(...tris.slice(i,i+9))
 }
 return out.length>9*3000&&size<.12?coarse(tris,size*1.3):out
}
module.exports={cut,signed,coarse}
