// Moulded shapes: figures and toys described as blended solids, meshed once at
// load. Colour is painted on per part, with grime worked into the creases.
import * as T from './node_modules/three/build/three.module.js'
const {hypot,min,max,abs,sin,sqrt,ceil,atan2}=Math
const clamp=(v,a,b)=>v<a?a:v>b?b:v
// Solids: distance from a point to the surface, negative inside.
export const orb=(X,Y,Z,rx,ry=rx,rz=rx)=>{
 const least=min(rx,ry,rz)
 return (x,y,z)=>(hypot((x-X)/rx,(y-Y)/ry,(z-Z)/rz)-1)*least
}
// A limb through points [x, y, z, radius].
export const limb=(...points)=>(x,y,z)=>{
 let best=1e9
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
   const t=clamp(((x-a[0])*u+(y-a[1])*v+(z-a[2])*w)/(u*u+v*v+w*w),0,1)
   best=min(best,hypot(x-a[0]-u*t,y-a[1]-v*t,z-a[2]-w*t)-a[3]-(b[3]-a[3])*t)
 }
 return best
}
export const block=(X,Y,Z,w,h,d,r=.05)=>(x,y,z)=>{
 const a=abs(x-X)-w/2+r,b=abs(y-Y)-h/2+r,c=abs(z-Z)-d/2+r
 return hypot(max(a,0),max(b,0),max(c,0))+min(max(a,b,c),0)-r
}
export const ring=(X,Y,Z,R,r)=>(x,y,z)=>hypot(hypot(x-X,z-Z)-R,y-Y)-r
export const pair=make=>{const a=make(1),b=make(-1);return (x,y,z)=>min(a(x,y,z),b(x,y,z))}
// parts: [{f, color, k, cut, fine}]. k: blend radius, fine: relief added to the solid.
export function sculpt(parts,{from,to,cell,paint,grime=.55}){
 const at=(x,y,z)=>{
   let d=1e9
   for(const {f,k=.02,cut,fine} of parts){
     let e=f(x,y,z)
     if(fine&&e<.4)e+=fine(x,y,z)
     if(cut){e=-e;const h=max(k-abs(d-e),0)/k;d=max(d,e)+h*h*k*.25}
     else{const h=max(k-abs(d-e),0)/k;d=min(d,e)-h*h*k*.25}
   }
   return d
 }
 const [nx,ny,nz]=[0,1,2].map(i=>ceil((to[i]-from[i])/cell)+1),B=4,grid=new Float32Array(nx*ny*nz).fill(1),id=(i,j,k)=>(k*ny+j)*nx+i
 // Blocks far from the surface are never filled in.
 for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=0;i<nx;i+=B){
   const c=at(from[0]+(i+B/2)*cell,from[1]+(j+B/2)*cell,from[2]+(k+B/2)*cell)
   const far=abs(c)>B*cell*1.6
   for(let c2=k;c2<min(k+B,nz);c2++)for(let b=j;b<min(j+B,ny);b++)for(let a=i;a<min(i+B,nx);a++)
     grid[id(a,b,c2)]=far?c:at(from[0]+a*cell,from[1]+b*cell,from[2]+c2*cell)
 }
 const slot=new Int32Array(nx*ny*nz).fill(-1),points=[],faces=[]
 const edges=[];for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b))edges.push([a,a|b])
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
   let inside=0
   for(let c=0;c<8;c++)if(grid[id(i+(c&1),j+(c>>1&1),k+(c>>2))]<0)inside++
   if(!inside||inside===8)continue
   let x=0,y=0,z=0,n=0
   for(const [a,b] of edges){
     const u=grid[id(i+(a&1),j+(a>>1&1),k+(a>>2))],v=grid[id(i+(b&1),j+(b>>1&1),k+(b>>2))]
     if(u<0===v<0)continue
     const t=u/(u-v);x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;n++
   }
   slot[id(i,j,k)]=points.length/3
   points.push(from[0]+(i+x/n)*cell,from[1]+(j+y/n)*cell,from[2]+(k+z/n)*cell)
 }
 const step=[1,nx,nx*ny]
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
   const o=id(i,j,k),here=grid[o]<0
   for(let axis=0;axis<3;axis++){
     if(here===grid[o+step[axis]]<0)continue
     const u=step[(axis+1)%3],v=step[(axis+2)%3],a=slot[o],b=slot[o-u],c=slot[o-u-v],d=slot[o-v]
     if(a<0||b<0||c<0||d<0)continue
     here?faces.push(a,b,c,a,c,d):faces.push(a,c,b,a,d,c)
   }
 }
 const count=points.length/3,normals=new Float32Array(count*3),colors=new Float32Array(count*3),E=cell*.35,tone=new T.Color(),part=new Uint8Array(count),inks=parts.map(p=>new T.Color(p.color??0xffffff))
 for(let i=0;i<count;i++){
   let x=points[i*3],y=points[i*3+1],z=points[i*3+2],a,b,c,l
   for(let pass=0;pass<2;pass++){
     const d=at(x,y,z)
     a=at(x+E,y,z)-d;b=at(x,y+E,z)-d;c=at(x,y,z+E)-d;l=hypot(a,b,c)||1;a/=l;b/=l;c/=l
     if(pass)break
     const pull=clamp(d,-cell*.5,cell*.5);x-=a*pull;y-=b*pull;z-=c*pull
   }
   points[i*3]=x;points[i*3+1]=y;points[i*3+2]=z;normals.set([a,b,c],i*3)
   let best=1e9
   parts.forEach((p,j)=>{if(p.cut)return;let e=p.f(x,y,z)-(p.over??0);if(e<best){best=e;part[i]=j;tone.copy(inks[j])}})
   paint?.(tone,x,y,z,[a,b,c])
   let shut=0
   for(const reach of [1.5,4])shut+=clamp(1-at(x+a*cell*reach,y+b*cell*reach,z+c*cell*reach)/(cell*reach),0,1)*.5
   tone.multiplyScalar(1-grime*sqrt(shut)).toArray(colors,i*3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('normal',new T.BufferAttribute(normals,3))
 g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2),2));g.setIndex(faces)
 g.userData={part,inks:parts.map(p=>p.color)}
 return g
}

// The same figure in another coat, without meshing it again.
export function recoat(g,from,to){
 const copy=g.clone(),c=copy.attributes.color,a=new T.Color(from),b=new T.Color(to),part=g.userData.part
 for(let i=0;i<c.count;i++)if(g.userData.inks[part[i]]===from)c.setXYZ(i,c.getX(i)/a.r*b.r,c.getY(i)/a.g*b.g,c.getZ(i)/a.b*b.b)
 return copy
}

export function gnomeShape(coat){
 const cloth=(x,y,z)=>y<2.9?.03*sin(atan2(x,z)*11+sin(y*2.4)*1.4)*clamp((2.9-y)*.8,0,1):0
 const hair=(x,y,z)=>.032*sin(x*24+sin(y*4.2+x*3)*1.9)+.012*sin(x*47+y*6)
 const body=limb([0,1.35,0,1.08],[0,2.2,.04,.98],[0,3.1,-.02,.6])
 return sculpt([
   {f:pair(s=>limb([s*.45,.34,-.1,.32],[s*.54,.3,.62,.4],[s*.56,.3,.95,.36])),color:0x2e1d12},
   {f:(x,y)=>y,cut:true},
   {f:pair(s=>limb([s*.46,.62,-.02,.44],[s*.4,1.4,0,.5])),color:0x564531,k:.05},
   {f:body,color:coat,k:.06,fine:cloth},
   {f:(x,y,z)=>max(body(x,y,z)-.075,abs(y-1.62)-.17),color:0x20140c,k:.03},
   {f:block(0,1.62,1.13,.52,.44,.16,.05),color:0xb08a3a,k:.03},{f:block(0,1.62,1.2,.28,.2,.2,.03),cut:true,k:.02},
   {f:pair(s=>limb([s*.66,2.88,0,.36],[s*1.13,2.2,.16,.35],[s*.78,1.98,.84,.27])),color:coat,k:.14,fine:(x,y)=>.022*sin(y*15+abs(x)*9)},
   {f:pair(s=>limb([s*.84,2.01,.74,.31],[s*.76,1.97,.88,.31])),color:0xd9cfb8,k:.03},
   {f:pair(s=>orb(s*.62,1.93,1.06,.22,.2,.2)),color:0xd59a78,k:.06},
   ...[0,1,2,3].map(i=>({f:pair(s=>limb([s*.6,2.04-i*.085,1.12,.07],[s*.42,2.02-i*.085,1.27,.062])),color:0xd59a78,k:.03})),
   {f:orb(0,3.78,.04,.7,.74,.68),color:0xd59a78,k:.05},
   {f:pair(s=>orb(s*.34,3.76,.5,.23,.19,.2)),color:0xcb7f68,k:.16},
   {f:pair(s=>orb(s*.7,3.74,.02,.12,.22,.15)),color:0xd08f70,k:.06},
   {f:pair(s=>orb(s*.25,4,.64,.15,.12,.12)),cut:true,k:.08},
   {f:pair(s=>orb(s*.25,4,.58,.115)),color:0xf1ece0,k:.02},{f:pair(s=>orb(s*.245,3.99,.65,.062)),color:0x1b1511,k:.01,over:.02},
   {f:orb(0,2.98,.5,.7,1.02,.42),color:0xe6e1d5,k:.1,fine:hair},{f:limb([0,2.6,.68,.46],[.03,1.98,.92,.12]),color:0xe6e1d5,k:.2,fine:hair},
   {f:pair(s=>limb([s*.05,3.52,.82,.15],[s*.38,3.42,.8,.13],[s*.66,3.5,.6,.04])),color:0xf2eee4,k:.05,fine:(x,y)=>.016*sin((abs(x)*.5+y)*42)},
   {f:pair(s=>limb([s*.14,4.17,.7,.06],[s*.38,4.2,.6,.05])),color:0xf2eee4,k:.04},
   {f:orb(0,3.78,.82,.19,.2,.2),color:0xc67a62,k:.09},
   {f:limb([0,4.34,-.02,.8],[0,5.1,-.06,.58],[.05,5.9,-.16,.32],[.2,6.5,-.28,.17],[.44,6.88,-.34,.09]),color:0xa8261d,k:.05,fine:(x,y,z)=>.035*sin(y*7+x*2.4+sin(z*3))*clamp((y-4.6)*.9,0,1)},
   {f:ring(0,4.3,-.02,.76,.12),color:0x8f1f18,k:.05}
 ],{from:[-1.7,-.1,-1.35],to:[1.7,7.1,1.6],cell:.09,grime:.7,paint(c,x,y,z,n){
   // Faded where the sun hits, green where the damp sits.
   const v=sin(x*5.1+z*3.3)*sin(y*4.3-x*2)*.5+.5
   if(n[1]>.45)c.lerp(sun,.14*v)
   if(y<1.1)c.lerp(moss,.4*(1.1-y)*v)
 }})
}
const sun=new T.Color(0xcfc4ae),moss=new T.Color(0x3a4424)

export function duckShape(dark){
 const skin=dark?0x25272c:0xf2b90f,beak=dark?0xc9441c:0xe4570f
 const feathers=(x,y,z)=>.014*sin(z*17+y*9)
 return sculpt([
   {f:orb(0,-.08,.1,.62,.52,.82),color:skin},{f:orb(0,.02,-.26,.48,.46,.46),color:skin,k:.25},
   {f:limb([0,.1,.62,.3],[0,.3,.92,.13],[0,.46,1.02,.05]),color:skin,k:.22},
   {f:pair(s=>orb(s*.53,.1,.22,.14,.27,.5)),color:skin,k:.05,fine:feathers},{f:pair(s=>limb([s*.55,.16,.55,.13],[s*.48,.32,.84,.04])),color:skin,k:.1},
   {f:orb(0,.8,-.32,.42,.4,.42),color:skin,k:.12},
   {f:orb(0,.76,-.78,.19,.055,.24),color:beak,k:.05},{f:orb(0,.68,-.72,.15,.045,.18),color:beak,k:.03},{f:limb([0,.8,-.7,.07],[0,.79,-.93,.05]),color:beak,k:.08},
   {f:pair(s=>orb(s*.23,.9,-.62,.1,.12,.07)),color:0xf5f2e8,k:.01,over:.01},{f:pair(s=>orb(s*.235,.9,-.665,.055,.075,.05)),color:0x0d0d0f,k:.01,over:.03},
   {f:(x,y)=>y+.56,cut:true,k:.05}
 ],{from:[-.85,-.75,-1.15],to:[.85,1.35,1.2],cell:.05,grime:.4})
}

export function flamingoShape(){
 const tip=new T.Color(0xf4a3ac),deep=new T.Color(0xc24f6e)
 return sculpt([
   {f:orb(0,4.6,.1,.7,.74,1.25),color:0xe0708a},{f:limb([0,4.7,.8,.5],[0,4.82,1.6,.2],[0,4.78,2,.06]),color:0xe0708a,k:.3},
   {f:pair(s=>orb(s*.6,4.72,.35,.2,.52,1.05)),color:0xe0708a,k:.06,fine:(x,y,z)=>.03*sin(z*9+abs(sin(y*7))*1.6)},
   {f:limb([0,4.75,-.85,.42],[0,5.2,-1.4,.27],[0,5.75,-1.62,.2],[0,6.3,-1.4,.175],[0,6.75,-1.24,.18],[0,7.05,-1.4,.2]),color:0xe0708a,k:.25},
   {f:orb(0,7.08,-1.55,.25,.25,.33),color:0xe0708a,k:.12},
   {f:limb([0,7.05,-1.8,.17],[0,6.96,-2.05,.13]),color:0xf0d9b8,k:.06},{f:limb([0,6.95,-2.07,.125],[0,6.7,-2.2,.05]),color:0x18161a,k:.03},
   {f:pair(s=>orb(s*.215,7.13,-1.66,.05,.06,.06)),color:0xf0c62a,over:.02,k:.01},{f:pair(s=>orb(s*.245,7.13,-1.67,.035)),color:0x0d0c0e,over:.04,k:.01}
 ],{from:[-1,3.7,-2.4],to:[1,7.5,2.2],cell:.075,grime:.5,paint(c,x,y,z){
   if(c.g>.3)return
   const v=.5+.5*sin(z*9+abs(sin(y*7))*1.6)
   c.lerp(y>5.2?tip:deep,y>5.2?.25*min(1,y-5.2):abs(x)>.5?.5*v:.12)
 }})
}

export const boneShape=()=>sculpt([
 {f:limb([-1.5,0,0,.31],[0,0,.03,.24],[1.5,0,0,.31]),color:0xe2cda2},
 ...[-1,1].flatMap(s=>[-1,1].map(t=>({f:orb(s*1.72,.02*t,t*.31,.4,.37,.34),color:0xe8d6b0,k:.16})))
],{from:[-2.3,-.6,-.8],to:[2.3,.6,.8],cell:.075,grime:.5,paint(c,x,y,z){const v=sin(x*9+z*7)*sin(y*11-x*4);if(v>.45)c.multiplyScalar(.72)}})

// Pistol-grip transmitter: foot, grip, trigger guard and head.
export function radioShape(){
 const shell=0x1d1f23
 return sculpt([
   {f:block(0,.3,.35,2.5,.56,2.9,.2),color:shell},{f:block(0,.66,.5,2,.5,2.2,.22),color:shell,k:.2},
   {f:limb([0,.7,.75,.55],[0,1.6,.95,.46],[0,2.4,.7,.52]),color:0x17181b,k:.22,fine:(x,y,z)=>y>.9&&y<2.1&&z>.7?.02*sin(y*38):0},
   {f:block(0,2.85,.25,1.9,1.05,2.5,.24),color:shell,k:.2},{f:block(0,3.25,-.4,1.5,.5,1.4,.18),color:0xd8520f,k:.06},
   {f:block(0,3.36,.85,1.55,.3,1.05,.08),color:0x0d0e10,k:.04},
   {f:limb([0,2.2,-.75,.12],[0,1.62,-.68,.11],[0,1.45,-.1,.11],[0,1.62,.6,.12]),color:shell,k:.1},
   {f:limb([0,2.4,-.2,.13],[0,1.95,-.28,.1],[0,1.72,-.12,.08]),color:0xb9bdc1,k:.03},
   {f:limb([.8,2.8,-.1,.32],[1.1,2.8,-.1,.3]),color:0x101113,k:.05},
   ...[0,1,2].map(i=>({f:block(-.5+i*.5,2.86,1.52,.24,.24,.12,.04),color:i===1?0xc22f1f:0x9a9ea3,k:.02}))
 ],{from:[-1.4,-.1,-1.4],to:[1.45,3.75,2],cell:.075,grime:.45})
}
