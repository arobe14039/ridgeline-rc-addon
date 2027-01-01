// Shapes shared by haybale.js, rocktoad.js and liftmagnet.js: cushions with round edges, frames, panes and signs.
import * as T from 'three'
import {mat,texture,mesh,bake,box as block} from './vehicle.js'
import {thin} from './crowd.js'
import {small} from './rigkit.js'
const {PI,abs,max,min,cos,round,hypot}=Math,V=T.Vector3

export const box=(p,m,x,y,z,w,h,d,r=0)=>{const a=block(p,m,x,y,z,w,h,d,r);if(r){a.geometry.dispose();a.geometry=pillow(w,h,d,min(r,w/2-.001,h/2-.001,d/2-.001),{fine:3})}return a}
// Normals shared by all corners at one place, so that a surface made of several patches is smooth.
export function soften(g){
 g=g.index?g.toNonIndexed():g;const P=g.attributes.position,sum=new Map(),a=new V(),b=new V(),c=new V(),key=i=>[P.getX(i),P.getY(i),P.getZ(i)].map(v=>round(v*2e3)).join()
 for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1).sub(a);c.fromBufferAttribute(P,i+2).sub(a);b.cross(c);for(let k=0;k<3;k++){const q=key(i+k);sum.set(q,(sum.get(q)??new V()).add(b))}}
 const N=new Float32Array(P.count*3);for(let i=0;i<P.count;i++)a.copy(sum.get(key(i))).normalize().toArray(N,i*3)
 g.setAttribute('normal',new T.BufferAttribute(N,3));return g
}
// A block with round edges. "bend" moves its points afterwards: crowns, pleats, curved bumpers.
export function pillow(w,h,d,r,{fine=3,cut=[1,1,1],bend}={}){
 const n=cut.map(c=>c+2*fine),g=new T.BoxGeometry(1,1,1,...n),P=g.attributes.position,half=[w/2,h/2,d/2],v=[0,0,0]
 const line=(t,k)=>{const i=round((t+.5)*n[k]),H=half[k];if(i<=fine)return -H+r*(1-cos(i/fine*PI/2)*1)*1;if(i>=n[k]-fine)return H-r*(1-cos((n[k]-i)/fine*PI/2));return -H+r+(i-fine)/cut[k]*(2*H-2*r)}
 for(let i=0;i<P.count;i++){
  for(let k=0;k<3;k++)v[k]=line(P.getComponent(i,k),k)
  const c=v.map((q,k)=>max(-half[k]+r,min(half[k]-r,q))),e=v.map((q,k)=>q-c[k]),l=hypot(...e)||1;let o=c.map((q,k)=>q+e[k]/l*r)
  if(bend)o=bend(...o);P.setXYZ(i,...o)
 }
 return soften(g)
}
export const soft=(p,m,x,y,z,w,h,d,r,o)=>mesh(p,pillow(w,h,d,r,o),m,x,y,z)
// A flat ring or plate from outlines in x and y, "deep" thick about z = 0.
export function rounded(pts,r){
 const s=new T.Shape(),n=pts.length
 pts.forEach((q,i)=>{const a=new T.Vector2(...pts[(i+n-1)%n]),b=new T.Vector2(...q),c=new T.Vector2(...pts[(i+1)%n]),u=a.sub(b).setLength(r).add(b),w=c.sub(b).setLength(r).add(b);i?s.lineTo(u.x,u.y):s.moveTo(u.x,u.y);s.quadraticCurveTo(b.x,b.y,w.x,w.y)})
 s.closePath();return s
}
export function cutout(p,m,outer,inner,deep,bevel=.12){
 if(inner)outer.holes=[inner]
 const g=new T.ExtrudeGeometry(outer,{depth:deep-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:8});g.translate(0,0,-deep/2+bevel);return mesh(p,g,m)
}
// A pane has two sides with a little air between, so that both reflect.
export function pane(p,m,outline,deep=.16){const g=new T.ExtrudeGeometry(outline,{depth:deep,bevelEnabled:false,curveSegments:8});g.translate(0,0,-deep/2);return mesh(p,g,m)}
// A surface over a grid of points.
export function skin(p,m,us,ws,at){
 const pos=[],uv=[],ix=[],n=ws.length;us.forEach((u,i)=>ws.forEach((w,j)=>{pos.push(...at(u,w));uv.push(i/(us.length-1),j/(n-1));const k=i*n+j;if(i&&j)ix.push(k-n-1,k,k-1,k-n-1,k-n,k)}))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return mesh(p,g,m)
}
export const steps=(a,b,n)=>[...Array(n+1)].map((_,i)=>a+(b-a)*i/n),ease=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export function sign2(p,m,x,y,z,w,h,text,back,front,font='700 82px A'){
 const t=texture(round(w/h*128),128,(c,W,H)=>{c.fillStyle=back;c.fillRect(0,0,W,H);c.fillStyle=front;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2+5,W*.94)})
 return mesh(p,new T.PlaneGeometry(w,h),mat(0xffffff,.1,.4,{map:t}),x,y,z)
}
// Phones, tablets and low picture quality draw the same parts with fewer triangles: corners closer together than "cell" become one.
export function lighter(p,cell){
 bake(p);if(small())p.traverse(o=>{if(o.isMesh)o.geometry=thin(o.geometry,cell,!!o.material.map)})
 return p
}
