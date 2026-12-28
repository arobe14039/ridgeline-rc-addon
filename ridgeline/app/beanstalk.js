// The beanstalk that gave its name to a trial: three stems wound round each other,
// taller than the fence, with leaves a truck could park under. Its foot is at 0.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,max,min,pow,sqrt}=Math
const mix=(a,b,t)=>a+(b-a)*t,V=(x,y,z)=>new T.Vector3(x,y,z)
export const STALK=66
// The middle line of stem k at t 0..1, and how thick it is there.
const spine=(k,t)=>{
 const a=k*2*PI/3+t*(9.5-k*.35)+.5*sin(t*7+k),r=mix(1.75,.42,pow(t,.7))+2.6*pow(max(0,1-t*9),2),lean=2.4*sin(t*4.4)*t
 return V(cos(a)*r+lean,mix(-.9,STALK*(1-.13*k),t),sin(a)*r+1.7*sin(t*3.6+1)*t)
}
const thick=(k,t)=>(mix(1.5,.17,pow(t,.8))+.9*pow(max(0,1-t*11),2))*(1-.13*k)
function shade(g,f){
 const P=g.attributes.position,N=g.attributes.normal,rgb=new Float32Array(P.count*3),c=new T.Color()
 for(let i=0;i<P.count;i++){f(c,P.getX(i),P.getY(i),P.getZ(i),N.getY(i),i);c.toArray(rgb,i*3)}
 g.setAttribute('color',new T.BufferAttribute(rgb,3));g.deleteAttribute('uv');return g
}
// A round body along a line of points: radius(t), and ribs that run with it.
function tube(at,radius,steps,sides,ribs=0){
 const pos=[],index=[],F=[],p=V(),n=V(0,0,1)
 for(let i=0;i<=steps;i++){
   const t=i/steps;at(t,p);const o=p.clone(),d=at(min(1,t+.004),V()).sub(at(max(0,t-.004),V())).normalize()
   n.addScaledVector(d,-n.dot(d)).normalize();const b=V().crossVectors(d,n)
   for(let j=0;j<sides;j++){const a=j/sides*2*PI,r=radius(t)*(1+ribs*cos(a*5));pos.push(o.x+(n.x*cos(a)+b.x*sin(a))*r,o.y+(n.y*cos(a)+b.y*sin(a))*r,o.z+(n.z*cos(a)+b.z*sin(a))*r)}
   if(i)for(let j=0;j<sides;j++){const q=(i-1)*sides,e=i*sides,m=(j+1)%sides;index.push(q+j,q+m,e+j,q+m,e+m,e+j)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g
}
// The leaf's picture: veins in soft creases, and a surface that swells between them.
const veins=paint=>paint(256,256,(c,w)=>{
 c.fillStyle='#4f9636';c.fillRect(0,0,w,w)
 const line=(p,wide,style)=>{c.strokeStyle=style;c.lineWidth=wide;c.lineCap='round';c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
 for(const s of [-1,1])for(let i=0;i<9;i++){
   const y0=12+i*25,at=t=>[128+s*t*132,y0+46*pow(t,1.5)-8*t],p=[...Array(13)].map((_,k)=>at(k/12)),low=p.map(([x,y])=>[x,y+13])
   line(low,17,'rgba(126,190,70,.34)');line(low,8,'rgba(150,208,86,.3)')
   for(const [q,a] of [[17,.13],[11,.16],[7,.22]])line(p,q,`rgba(24,74,26,${a})`)
   line(p.slice(0,8),4.4,'#b9d978');line(p.slice(6),2.8,'#a3c966')
   for(const t of [.42,.62,.8]){const [x,y]=at(t);line([[x,y],[x+s*9,y+13],[x+s*13,y+23]],1.5,'rgba(176,212,112,.7)')}
 }
 for(const [q,a] of [[26,.12],[17,.2]])line([[128,0],[128,w]],q,`rgba(24,74,26,${a})`)
 line([[128,0],[128,150],[128,w]],8,'#cbe28e')
})
// One heart of a leaf, `1` long from its stalk to its tip along +z, cupped. Two
// faces, so that it has an edge.
function heart(){
 const U=12,W=18,pos=[],index=[],uv=[]
 const half=v=>.56*pow(sin(PI*pow(v,.62)),.72)*(1-.3*v)+.0001
 for(const side of [1,-1])for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
   const v=j/W,u=i/U*2-1,w=half(v),x=u*w,back=.17*pow(abs(u),1.6)*pow(1-v,3)
   const rib=Math.exp(-((x/.03)**2)),y=x*x-.34*v*v+.12*v+.012*sin(v*15+u*5)*abs(u)+side*(.011+.02*rib*(1-v*.7))*(1-pow(abs(u),8)*.8)
   pos.push(x,y,v-back);uv.push(.5+x*.82,v)
 }
 const N=(U+1)*(W+1)
 for(const s of [0,1])for(let j=0;j<W;j++)for(let i=0;i<U;i++){const a=s*N+j*(U+1)+i,b=a+1,c=a+U+1,d=c+1;s?index.push(a,b,c,b,d,c):index.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals()
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g
}
// A pod, hanging down from 0, plump over every bean.
const pod=()=>shade(tube((t,p)=>(p??V()).set(.35*sin(t*2.6),-t*4.4,.2*t*t),t=>t<.04||t>.99?.05:.33*pow(sin(PI*min(1,.08+t*.93)),.45)*(1+.2*cos(t*2*PI*6)),44,12),(c,x,y)=>c.set(0x8fbf4d).lerp(new T.Color(0xc4dc7c),.5+.5*cos(-y/4.4*2*PI*6)))
export function beanstalk({mat,paint}){
 // Always the same plant: tools/build-garden-solids.mjs measured this one.
 let seed=4177
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const g=new T.Group(),skin=mat(0xffffff,{vertexColors:true,roughness:.62}),print=veins(paint),soft=mat(0xffffff,{map:print,roughness:.55,emissive:0x5f7a2c,emissiveMap:print,emissiveIntensity:.42,side:T.DoubleSide}),add=(geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 const parts=[],a=new T.Color(0x548a34),b=new T.Color(0xa3c85a),old=new T.Color(0x8b7a45)
 for(const k of [0,1,2])parts.push(shade(tube((t,p)=>(p??V()).copy(spine(k,t)),t=>t>.995?.03:thick(k,t),190,20,.11),(c,x,y,z,n,i)=>c.copy(a).lerp(b,pow(.5+.5*cos(i%20/20*2*PI*5),1.4)).lerp(old,max(0,.6-y/9)).multiplyScalar(.92+.1*sin(y*.8+k*2))))
 // Roots break out of the ground on every side.
 for(let i=0;i<7;i++){const q=i*.9+.3*rand(),R=5+rand()*2.6;parts.push(shade(tube((t,p)=>(p??V()).set(cos(q+.5*t*sin(i))*mix(1.6,R,t),1.5*pow(1-t,2)+.42*sin(t*PI)-.55*t,sin(q+.5*t*sin(i))*mix(1.6,R,t)),t=>mix(.85,.12,t),18,10,.05),c=>c.copy(old).lerp(a,.35)))}
 // Tendrils curl where they find nothing to hold.
 for(let i=0;i<9;i++){const t0=.14+i*.09,p0=spine(i%3,t0),q=i*2.3;parts.push(shade(tube((t,p)=>{const r=.35+1.5*pow(1-t,1.4),w=q+t*13,c=min(1,t*2.4),far=2.6*c;return (p??V()).set(p0.x+cos(q)*far+cos(w)*r*c*.7,p0.y+2.6*t+sin(w)*r*c*.7,p0.z+sin(q)*far+.8*t)},t=>mix(.13,.05,t),60,6),c=>c.copy(b)))}
 const leaf=heart(),leaves=[],pods=[],stems=[]
 for(let i=0;i<46;i++){
   const t=pow((i+1.2)/48,.92),k=i%3,p=spine(k,min(.985,t)),q=i*2.4+.4*rand(),y=p.y,size=y<19?0:mix(12.5,3.6,t)*(.86+.28*rand())
   if(!size)continue
   const long=size*.36,e=V(p.x+cos(q)*long,y+long*.75,p.z+sin(q)*long),s=p.clone()
   stems.push(shade(tube((w,o)=>(o??V()).copy(s).lerp(e,w).add(V(0,.5*sin(w*PI),0)),w=>mix(.24,.15,w)*(size/7),8,7),c=>c.copy(b)))
   leaves.push(new T.Matrix4().compose(e,new T.Quaternion().setFromEuler(new T.Euler(.14+.3*rand(),PI/2-q,(rand()-.5)*.4,'YXZ')),V(size,size,size)))
   if(i%4===1&&y>12)for(const d of [-.5,.45])pods.push(new T.Matrix4().compose(V(s.x+cos(q+d)*1.5,y+.3,s.z+sin(q+d)*1.5),new T.Quaternion().setFromEuler(new T.Euler(.12*rand(),q+d*3,.12)),V(1,1,1).multiplyScalar(.85+rand()*.5)))
 }
 const body=mergeGeometries([...parts,...stems]);add(body,skin).name='stem'
 const hung=mergeGeometries(pods.map(m=>pod().applyMatrix4(m)));add(hung,skin).name='pods'
 // Leaves nod a little, each in its own time.
 const crown=new T.InstancedMesh(leaf,soft,leaves.length);crown.castShadow=crown.receiveShadow=true;crown.name='leaves'
 leaves.forEach((m,i)=>{crown.setMatrixAt(i,m);crown.setColorAt(i,new T.Color().setHSL(.2+.04*rand(),.3,.8+.15*rand()))});g.add(crown)
 crown.computeBoundingSphere();crown.boundingSphere.radius+=1
 const nod=new T.Matrix4(),m=new T.Matrix4()
 g.userData.update=t=>{leaves.forEach((l,i)=>crown.setMatrixAt(i,m.multiplyMatrices(l,nod.makeRotationX(.055*sin(t*.9+i*1.7)+.03*sin(t*1.9+i)))));crown.instanceMatrix.needsUpdate=true}
 return g
}
