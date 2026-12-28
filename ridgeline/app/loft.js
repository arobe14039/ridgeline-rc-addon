import * as T from './node_modules/three/build/three.module.js'
const {PI,sin,cos,abs,min,max,floor}=Math
// A round body through stations [x, y, z, half width, half height, corners]. The
// uv runs along it and from the back (0) over the flank to the belly (1).
export function loft(stations,{n=22,rings=6,side=[0,0,1]}={}){
 const path=new T.CatmullRomCurve3(stations.map(s=>new T.Vector3(...s)),false,'centripetal'),K=(stations.length-1)*rings,R=n+1,pos=[],uv=[],index=[]
 const t=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ref=new T.Vector3(...side)
 // Sizes between the stations, as smooth as the path.
 const soft=(k,v)=>{const at=i=>stations[max(0,min(stations.length-1,i))][k]??2,j=min(stations.length-2,floor(v)),u=v-j,[p,q,r,s]=[at(j-1),at(j),at(j+1),at(j+2)];return max(.001,.5*(2*q+(r-p)*u+(2*p-5*q+4*r-s)*u*u+(3*q-p-3*r+s)*u*u*u))}
 for(let i=0;i<=K;i++){
   const v=i/rings,u=v/(stations.length-1);path.getPoint(u,c);path.getTangent(u,t)
   a.copy(ref).addScaledVector(t,-ref.dot(t)).normalize();b.crossVectors(a,t).normalize()
   const w=soft(3,v),h=soft(4,v),e=2/soft(5,v)
   for(let j=0;j<=n;j++){const o=j/n*2*PI,s=sin(o),k=cos(o),x=Math.sign(s)*abs(s)**e*w,y=Math.sign(k)*abs(k)**e*h;pos.push(c.x+a.x*x+b.x*y,c.y+a.y*x+b.y*y,c.z+a.z*x+b.z*y);uv.push(u,1-(o>PI?2*PI-o:o)/PI)}
 }
 for(let i=0;i<K;i++)for(let j=0;j<n;j++){const p=i*R+j;index.push(p,p+1,p+R,p+1,p+R+1,p+R)}
 for(const [i,u] of [[0,0],[K,1]]){path.getPoint(u,c);const m=pos.length/3;pos.push(c.x,c.y,c.z);uv.push(u,.5);for(let j=0;j<n;j++)i?index.push(i*R+j,i*R+j+1,m):index.push(j+1,j,m)}
 // Back and belly change places when the path runs the other way.
 path.getTangent(.5,t);a.copy(ref).addScaledVector(t,-ref.dot(t));if(b.crossVectors(a,t).y<-1e-6)for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i]
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 // One seam runs along the back: the same normal on both sides of it.
 const N=g.attributes.normal;for(let i=0;i<=K;i++){const p=i*R,q=p+n;a.fromBufferAttribute(N,p).add(b.fromBufferAttribute(N,q)).normalize();N.setXYZ(p,a.x,a.y,a.z);N.setXYZ(q,a.x,a.y,a.z)}
 return g
}
