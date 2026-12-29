// The chicken corner of the vegetable garden: the hen house on its legs, the
// flock, the feeder and drinker, nests with eggs and the wire round the run.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,max,min,exp,hypot,atan2,floor,sqrt,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,k)=>a+(b-a)*k
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const dice=(seed=77)=>()=>(seed=seed*16807%2147483647)/2147483647
const C=h=>new T.Color(h),V=(...p)=>new T.Vector3(...p)
const paintAll=(g,at)=>{
 const p=g.attributes.position,rgb=new Float32Array(p.count*3),c=C(0xffffff),v=V(),flat=typeof at!=='function'&&C(at)
 for(let i=0;i<p.count;i++)(flat||at(v.fromBufferAttribute(p,i),c,i)||c).toArray(rgb,i*3)
 g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
}
const place=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(1,1,1))
// Collects painted shapes for one mesh.
const pile=(...keep)=>{const list=[];return {
 add(g,color,m){if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);for(const k in g.attributes)if(!['position','normal','color',...keep].includes(k))g.deleteAttribute(k);if(color!=null)paintAll(g,color);if(m)g.applyMatrix4(m);list.push(g);return g},
 // Doubled edge points and poles leave triangles without area: those go.
 done(){const g=mergeGeometries(list),p=g.attributes.position,ix=g.index.array,out=[],same=(a,b)=>abs(p.getX(a)-p.getX(b))+abs(p.getY(a)-p.getY(b))+abs(p.getZ(a)-p.getZ(b))<1e-5;for(let i=0;i<ix.length;i+=3){const [a,b,c]=[ix[i],ix[i+1],ix[i+2]];if(!same(a,b)&&!same(b,c)&&!same(a,c))out.push(a,b,c)}g.setIndex(out);return g}}}
const solid=(g,m,name)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;if(name)o.name=name;return o}
const lathe=(points,sides=40)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),sides)
const tube=(points,r,n=24,sides=7)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),n,r,sides)
// A small picture drawn here, once for each course.
const drawn=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
// A turned ring or pot keeps its edges when a corner's point is there twice.
const crisp=list=>list.flatMap((q,i)=>i&&i<list.length-1?[q,q]:[q])

// ---- Carpentry -------------------------------------------------------------------
// Boards go into one list, so that a whole building is one draw. A board is W wide
// (x), L long (y, from 0) and D thick (z), with worn edges and a saw cut at the
// top that may slope: `cut` is how much it rises over one unit of x.
const BARE=C(0xa68a6c)
function carpenter(rand){
 const p=[],n=[],u=[],c=[],ix=[],v=V(),w=V(),rgb=C(0),nm=new T.Matrix3()
 const put=(m,x,y,z,nx,ny,nz,s,t,color)=>{v.set(x,y,z).applyMatrix4(m);w.set(nx,ny,nz).applyMatrix3(nm).normalize();p.push(v.x,v.y,v.z);n.push(w.x,w.y,w.z);u.push(s,t);c.push(color.r,color.g,color.b);return p.length/3-1}
 const it={
   board(m,W,L,D,color,{back,cut=0,cutLow=0,worn=.55,tone=.13,bevel=min(.16,D*.3,W*.12),rag=0,chips=0,bare=BARE,low,plainly=D<.6||L<7,shell=false}={}){
     nm.getNormalMatrix(m)
     const paint=C(color).multiplyScalar(1-tone/2+rand()*tone),k=floor(rand()*8),t0=rand(),x=W/2,z=D/2,b=bevel,at=p.length/3
     const edge=paint.clone().lerp(bare,worn*(.5+.5*rand())),rear=back!=null?C(back):paint,foot=low!=null?C(low):null
     const lowRag=(rand()-.5)*rag,topRag=(rand()-.5)*rag,skewA=(rand()-.5)*rag*.35/W,skewB=(rand()-.5)*rag*.35/W
     // Eight points round it: two on each face, so that only the bevel is shaded round.
     const ring=[[x-b,z,0,1],[-x+b,z,0,1],[-x,z-b,-1,0],[-x,-z+b,-1,0],[-x+b,-z,0,-1],[x-b,-z,0,-1],[x,-z+b,1,0],[x,z-b,1,0]]
     const S=.031/(W>5?1.3:1)
     const rows=[[0,0,b,-1],[0,b,0,0],...(plainly||low==null?[]:[[.12,0,0,0]]),[1,-b,0,0],[1,0,b,1]]
     rows.forEach(([f,e,inn,cap])=>{for(const [X,Z,nx,nz] of ring){
       const qx=X-Math.sign(X)*inn,qz=Z-Math.sign(Z)*inn*min(1,D),lowY=lowRag+(skewA+cutLow)*qx,topY=L+topRag+(skewB+cut)*qx,y=mix(lowY,topY,f)+e
       const side=nx!==0
       rgb.copy(nz<0?rear:paint);if(side||cap)rgb.lerp(edge,cap?.9:.75)
       if(foot)rgb.lerp(foot,f===0?.55:f<.2?.25:0)
       if(!cap&&(f===0||f===1))rgb.lerp(edge,.25)
       put(m,qx,y,qz,cap?0:nx,cap||0,cap?0:nz,(k+.05+.9*(side?.5+Z/8:X/W+.5))/8,t0+y*S,rgb)
     }})
     // A shell has no back and no far end, for boards that lie on others.
     for(let r=0;r<rows.length-(shell?2:1);r++)for(let j=0;j<8;j++){if(shell&&j>2&&j<6)continue;const a=at+r*8+j,e=at+r*8+(j+1)%8;ix.push(a,a+8,e,e,a+8,e+8)}
     for(let j=1;j<7;j++){ix.push(at,at+j,at+j+1);if(shell)continue;const q=at+(rows.length-1)*8;ix.push(q,q+j+1,q+j)}
     // Chipped paint: bare wood in torn slivers along the grain, mostly from an
     // edge or near an end. Each is a strip of short, ragged steps.
     for(let i=0;i<chips;i++){
       const g=.5+rand()*rand()*3.2,h=(.12+rand()*.24)*sqrt(g),side=rand()<.45?rand()<.5?-1:1:0,lim=x-b,cx=side?side*lim:(rand()-.5)*2*(lim-h-.1),cy=rand()<.65?rand()<.6?g+.3+rand()*1.6:L-g-.3-rand()*1.6-abs(cut)*x:g+rand()*(L-2*g),mid=C(bare).multiplyScalar(.72+rand()*.3),N=7
       if(cy<g+b||cy>L-g-b-abs(cut)*x||lim<h*1.3)continue
       const o=p.length/3
       for(let j=0;j<=N;j++){
         const f=j/N*2-1,body=(1-f*f)**.6,Y=cy+(f+(rand()-.5)*.16)*g*.97
         for(const e of [-1,1]){const X=clamp(cx+e*h*body*(.45+.75*rand()),-lim,lim);put(m,X,Y,z+.022,0,0,1,(k+.05+.9*(X/W+.5))/8,t0+Y*S,mid)}
         if(j<N){const q=o+j*2;ix.push(q,q+1,q+2,q+1,q+3,q+2)}
       }
     }
     return it
   },
   done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g}
 }
 return it
}
// A board from a to b, `face` is the way its front looks.
const along=(a,b,face)=>{const y=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),z=V(...face),x=V().crossVectors(y,z).normalize();z.crossVectors(x,y);return new T.Matrix4().makeBasis(x,y,z).setPosition(...a)}
const far=(a,b)=>hypot(...a.map((v,i)=>v-b[i]))
const nailHead=()=>new T.SphereGeometry(.2,7,2,0,PI*2,0,PI/2).scale(1,.5,1).rotateX(PI/2)

function heart(r){const s=new T.Shape();s.moveTo(0,-r*.95);s.bezierCurveTo(-r*1.5,-r*.05,-r*.95,r*1.05,0,r*.42);s.bezierCurveTo(r*.95,r*1.05,r*1.5,-r*.05,0,-r*.95);return s}
// The cock of the weathervane, cut from sheet metal. It looks along +x.
function cock(){
 const s=new T.Shape();s.moveTo(-.4,0);s.lineTo(-.25,.9)
 s.bezierCurveTo(-1.6,1.1,-2.1,2,-2.3,2.7);s.bezierCurveTo(-3.3,2.5,-3.9,1.7,-3.8,.8);s.bezierCurveTo(-4.9,2,-4.7,3.9,-3.5,4.5);s.bezierCurveTo(-4.2,4.7,-4.3,5,-4.2,5.5);s.bezierCurveTo(-3,5.9,-1.7,5,-1.3,3.7)
 s.bezierCurveTo(-.5,3.3,.4,3.7,.7,4.9);s.bezierCurveTo(.8,5.4,.8,5.7,.75,6);s.lineTo(.5,6.7);s.lineTo(1.05,6.4);s.lineTo(1.25,7);s.lineTo(1.65,6.45);s.lineTo(2.05,6.85);s.lineTo(2.1,6.15)
 s.lineTo(2.95,5.65);s.lineTo(2.2,5.45);s.bezierCurveTo(2.4,5,2.2,4.6,1.95,4.55);s.bezierCurveTo(2.3,3.3,2.1,1.3,.35,.9);s.lineTo(.4,0);s.closePath()
 return new T.ExtrudeGeometry(s,{depth:.22,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:1,curveSegments:7}).translate(0,0,-.11)
}
// A cushion of moss: a low, lumpy pad with short sprigs standing out of it.
function moss(into,rand,m,r){
 const deep=C(0x2f451c),mid=C(0x486224),tip=C(0x71863a),N=16,g=new T.SphereGeometry(1,N,4,0,PI*2,0,PI/2),p=g.attributes.position,a0=rand()*7
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),a=atan2(z,x),k=1+.2*sin(a*3+a0)+.14*sin(a*5+a0*2)+.09*sin(a*7+a0*5);p.setXYZ(i,x*r*k,p.getY(i)*r*.2*(1+.35*sin(x*5+a0)*cos(z*4)),z*r*k*.72)}
 g.computeVertexNormals();into.add(g,(v,c)=>c.copy(deep).lerp(mid,clamp(v.y/(r*.2))),m)
 const q=[],col=[],ix=[]
 for(let i=0;i<round(r*22);i++){const a=rand()*7,e=sqrt(rand())*.95,x=cos(a)*e*r,z=sin(a)*e*r*.72,y=r*.17*sqrt(1-e*e),h=.16+rand()*.2,b=rand()*7,w=.07,o=q.length/3
   q.push(x+cos(b)*w,y-.05,z+sin(b)*w,x-cos(b)*w,y-.05,z-sin(b)*w,x+cos(a)*e*.2,y+h,z+sin(a)*e*.2);mid.toArray(col,o*3);mid.toArray(col,o*3+3);tip.toArray(col,o*3+6);ix.push(o,o+1,o+2,o,o+2,o+1)}
 const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(q,3));s.setAttribute('normal',new T.Float32BufferAttribute(q.map((_,i)=>i%3===1?1:0),3));s.setAttribute('color',new T.Float32BufferAttribute(col,3));s.setIndex(ix);into.add(s,null,m)
}

// ---- The hen house ------------------------------------------------------------------
export const FLOOR=9.8
export function coop({mat,paint,wooden}){
 const rand=dice(4177),wood=carpenter(rand),bits=pile(),glow=pile(),house=new T.Group()
 const reds=[0xa9503f,0x9b4639,0xb25c48,0x94443a],red=()=>reds[floor(rand()*4)],cream=0xe9d7ae,inner=0x6e4a30,beam=0x8d6b4b,shake=[0x8d8794,0x9b8f88,0x7a7583,0xa0968f,0x85807f]
 const HW=16,HD=12.5,APEX=41.5,K=.95,top=x=>APEX-K*abs(x),tilt=atan2(K,1),nail=(x,y,z,ry=0,rx=0)=>bits.add(nailHead(),rand()<.3?0x8a5a3c:0x5b5a62,place(x,y,z,rx,ry))
 // Legs on flat stones, with short braces out of a truck's way.
 for(const x of [-1,1])for(const z of [-1,1]){
   const X=x*14.1,Z=z*10.6
   wood.board(place(X,.3,Z),3.1,8.6,3.1,beam,{worn:.4,bevel:.3,low:0x5a5a48})
   bits.add(lathe(crisp([[2.6,-.6],[2.75,-.4],[2.65,.7],[2.35,.95],[0,.95]]),22).rotateY(rand()*3).scale(1,1,.94),(v,c)=>c.set(v.y>.8?0xb3aca0:0x8d8788).multiplyScalar(.93+.07*sin(v.x*3+v.z*2)),place(X,0,Z))
   for(const s of [0,1]){const a=s?[X,5.1,Z-z*1.4]:[X-x*1.4,5.1,Z],b=s?[X,8.3,Z-z*4.6]:[X-x*4.6,8.3,Z];wood.board(along(a,b,s?[x,0,0]:[0,0,z]),1.3,far(a,b),1.1,beam,{worn:.3})}
   nail(X-.6,6.9,Z+z*1.56,z<0?PI:0);nail(X+.6,7.6,Z+z*1.56,z<0?PI:0)
 }
 // The frame, the joists and the floor, seen from below by whoever drives there.
 for(const z of [-1,1])wood.board(along([-15.4,8.4,z*11.5],[15.4,8.4,z*11.5],[0,0,z]),1.3,30.8,1.1,beam,{worn:.3})
 for(const x of [-15,-7.5,0,7.5,15])wood.board(along([x,8.45,-11],[x,8.45,11],[1,0,0]),1.2,22,1,beam,{worn:.3})
 for(let i=0;i<8;i++)wood.board(along([-15.8,FLOOR-.4,-10.9+i*3.12],[15.8,FLOOR-.4,-10.9+i*3.12],[0,1,0]),3.04,31.6,.8,0xb58a5c,{back:0x8d6846,worn:.2})
 // Front and back in upright boards, one by one, their feet left uneven.
 for(const f of [1,-1])for(let i=0;i<8;i++){
   const x=-14+i*4,z=f*HD,w=3.8+rand()*.08,hole=f>0&&(i===1||i===2),pane=f>0&&(i===5||i===6),turn=f>0?0:PI,cut=x>0?-K:K
   const run=(y0,y1,o)=>wood.board(place(x,y0,z,0,turn,(rand()-.5)*.006),w,y1-y0,.8,red(),{back:inner,chips:1+floor(rand()*3),rag:.5,...o})
   const y1=top(x)-.1
   if(hole)run(20,y1,{cut:cut*f,rag:.1})
   else if(pane){run(8.5,17,{low:0x7a5a48});run(25,y1,{cut:cut*f,rag:.1})}
   else run(8.5,y1,{cut:cut*f,low:0x7a5a48})
   for(const s of [-1.1,1.1]){if(!hole)nail(x+s,9.6+rand()*.2,z+f*.41,turn);nail(x+s,min(top(x-2),top(x+2))-1.3,z+f*.41,turn);if(!pane&&!hole)nail(x+s,21+rand()*.2,z+f*.41,turn)}
 }
 // The two sides. Where the nest boxes hang the wall is open to them.
 for(const s of [1,-1])for(let i=0;i<6;i++){
   const z=-10.35+i*4.14,low=s>0&&i>0&&i<5?17.8:8.5
   wood.board(place(s*(HW-.5),low,z,0,s*PI/2,(rand()-.5)*.006),3.95,25.6-low,.8,red(),{back:inner,chips:2,rag:low>9?0:.5,low:low>9?null:0x7a5a48})
   for(const e of [-1.1,1.1]){nail(s*(HW-.09),low+1.1,z+e,s*PI/2);nail(s*(HW-.09),23.4,z+e,s*PI/2)}
 }
 // Cream corner boards.
 for(const x of [-1,1])for(const z of [-1,1]){
   wood.board(place(x*(HW-.75),8.2,z*(HD+.62),0,z>0?0:PI),2.3,17.6+(x<0?0:0),.5,cream,{chips:3,rag:.4,low:0xb9a888,cut:-K*x*z})
   wood.board(place(x*(HW+.12),8.2,z*(HD-.2),0,x*PI/2),2.1,17.2,.5,cream,{chips:3,rag:.4,low:0xb9a888})
   for(const y of [9.6,17,24])nail(x*(HW-.75),y,z*(HD+.88),z>0?0:PI)
 }
 // Pop hole: guides, sill, and the door pulled up on its cord.
 const FZ=HD+.4
 for(const s of [-1,1]){wood.board(place(-8+s*5.1,8.9,FZ+.45),1.5,20.5-(s<0?1.9:0),.9,cream,{chips:3,rag:.2,low:0xb9a888});wood.board(place(-8+s*4.6,9.6,FZ+.95),2.3,18.2,.35,cream,{chips:2});for(const y of [11,18.4,26])nail(-8+s*4.9,y,FZ+1.13)}
 wood.board(along([-12.6,FLOOR-.35,FZ+.5],[-3.4,FLOOR-.35,FZ+.5],[0,1,0]),2,9.2,.7,0xb58a5c,{worn:.6})
 for(let i=0;i<3;i++)wood.board(place(-10.75+i*2.75,18.4,FZ+.42),2.68,10.2,.5,0x3f7f86,{chips:3,rag:.12})
 for(const y of [20.3,26.4]){wood.board(along([-11.6,y,FZ+.86],[-4.4,y,FZ+.86],[0,0,1]),1.4,7.2,.4,cream,{chips:1});for(const x of [-10.75,-8,-5.25])nail(x,y,FZ+1.07)}
 bits.add(new T.TorusGeometry(.55,.13,8,20),0x4c4a54,place(-8,28.3,FZ+.9))
 bits.add(tube([[-8,28.7,FZ+1],[-8,29.9,FZ+1],[-7.9,31.1,FZ+.9]],.14,8),0xe8742a)
 bits.add(tube([[-7.9,31.1,FZ+.9],[-7.4,31.45,FZ+.8],[-6.6,31.1,FZ+.7],[-2,26.2,FZ+.5],[1.3,22.9,FZ+.6]],.14,26),0xe8742a)
 bits.add(new T.TorusGeometry(.5,.15,8,18),0x4c4a54,place(-7.5,31.3,FZ+.55,0,.5))
 // The cleat, with the rest of the cord wound round it.
 bits.add(new T.CapsuleGeometry(.24,2.2,4,10).rotateZ(.25),0x4c4a54,place(1.4,22.4,FZ+.62));bits.add(new T.CylinderGeometry(.25,.32,.7,10).rotateX(PI/2),0x4c4a54,place(1.4,22.4,FZ+.3))
 for(let i=0;i<3;i++)bits.add(new T.TorusGeometry(.62,.13,6,18).scale(.75,1.35,1).rotateZ(i*.5-.6),i%2?0xd9642a:0xe8742a,place(1.4,22.4,FZ+.6+i*.1))
 bits.add(tube([[1.7,21.8,FZ+.7],[1.95,20,FZ+.5],[1.65,18.2,FZ+.45],[1.8,17.2,FZ+.45]],.13,14),0xe8742a)
 // The window: light behind four panes, a frame, a sill with a drip edge.
 const WX=8,WY=21
 glow.add(new T.PlaneGeometry(8.6,8.6),null,place(WX,WY,HD-.15))
 for(const s of [-1,1]){
   wood.board(place(WX+s*4.4,WY-5,FZ+.35),1.7,10,.9,cream,{chips:2});wood.board(along([WX-5.3,WY+s*4.4,FZ+.3],[WX+5.3,WY+s*4.4,FZ+.3],[0,0,1]),1.7,10.6,1,cream,{chips:2})
 }
 wood.board(place(WX,WY-4,FZ),.7,8,.7,cream);wood.board(along([WX-4,WY,FZ],[WX+4,WY,FZ],[0,0,1]),.7,8,.7,cream)
 wood.board(along([WX-6,WY-5.35,FZ+.9],[WX+6,WY-5.35,FZ+.9],[0,1,.12]),2.3,12,.6,cream,{chips:3})
 // A horseshoe over it.
 {const r=1.25,pts=[];for(let i=0;i<=12;i++){const a=-PI*.5+(.62+i/12*(2*PI-1.24));pts.push([cos(a)*r*.92,sin(a)*r*1.1,0])}
  bits.add(tube(pts,.27,26,8).scale(1,1,.6),0x6b6873,place(WX-3.2,28.6,FZ+.18,0,0,PI+.12))}
 // The vent: a cream disc with a heart sawn out, warm behind.
 {const s=new T.Shape();s.absarc(0,0,3.1,0,PI*2);s.holes.push(heart(1.55))
  bits.add(new T.ExtrudeGeometry(s,{depth:.45,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:1,curveSegments:22}),(v,c)=>c.set(cream).multiplyScalar(hypot(v.x,v.y)>3.05?.86:v.z<.3?.7:1),place(0,33.4,FZ+.15))
  bits.add(new T.TorusGeometry(3.15,.3,6,40),0xa9503f,place(0,33.4,FZ+.35))
  glow.add(new T.PlaneGeometry(4,4),null,place(0,33.4,FZ+.1));for(const a of [.6,2.5,4.7])nail(cos(a)*2.45,33.4+sin(a)*2.45,FZ+.73)}
 // ---- Roof: boards below, shakes on top, a cream edge.
 const slope=hypot(1,K),RUN=19.5,RZ=15
 for(const s of [1,-1]){
   const down=d=>[s*d/slope,APEX-d*K/slope],out=[s*K/slope,1/slope],up=(d,h)=>{const [x,y]=down(d);return [x+out[0]*h,y+out[1]*h]},len=RUN*slope
   for(let i=0;i<7;i++){const [x,y]=up((i+.5)*len/7,.45);wood.board(along([x,y,-RZ+.2],[x,y,RZ-.2],[out[0],out[1],0]),len/7+.02,2*RZ-.4,.7,0xa88a6a,{back:0x9c7a58,worn:.3})}
   // A lath under the lowest shakes tips them up and closes the edge.
   {const [x,y]=up(len-.45,1.02);wood.board(along([x,y,-RZ],[x,y,RZ],[out[0],out[1],0]),1.3,2*RZ,.62,cream,{worn:.4})}
   // Rafter tails under the eaves.
   for(const z of [-9.4,0,9.4]){const a=up(len-.5,-.55),b=up(len-6.4,-.55);wood.board(along([...a,z],[...b,z],[0,0,1]),1.3,far(a,b),1.1,cream,{chips:1})}
   for(let r=0;r<7;r++){
     let z=-RZ-.5-rand()*1.6
     while(z<RZ+.3){
       const w=min(3+rand()*1.7,RZ+.55-z+.2),d=(r+1)*len/7+.55+(rand()-.5)*.4,L=5.7,lift=.95
       if(w>1){
         // From butt to top: a shake lies on the row below, so it leans a little.
         const a=up(d,lift+.42),b=up(d-L,lift-.12),wet=smooth(3,7,r+rand()*1.5)
         wood.board(along([...a,max(z,-RZ-.55)+w/2],[...b,max(z,-RZ-.55)+w/2],[out[0],out[1],0]),w-.14,L,.5,C(shake[floor(rand()*5)]).lerp(C(0x76804a),wet*.4),{worn:.25,tone:.22,bevel:.13,low:wet>.3?0x66753a:0x5f5a62,shell:true})
       }
       z+=w
     }
   }
   for(let i=0;i<15;i++){const edge=i<9,d=edge?len+.2-rand()*.9:len-4.2*(1+floor(rand()*2))-rand()*.4,[x,y]=up(d,1.55),z=(rand()*2-1)*(RZ-1.2),r=(edge?1:.7)+rand()*1.1
     moss(bits,rand,new T.Matrix4().makeBasis(V(0,0,-s),V(out[0],out[1],0),V(s*-1/slope,K/slope,0).multiplyScalar(-1)).setPosition(x,y,z),r)}
   for(const f of [1,-1]){
     const [x,y]=up(len+.2,.5),a=[x,y,f*(RZ+.25)],b=[s*.02,APEX+.72,f*(RZ+.25)]
     wood.board(along(a,b,[0,0,f]),2.7,far(a,b),.7,cream,{chips:6,cut:(s*f>0?-1:1)*-K,cutLow:0,rag:.1})
     for(const k of [.08,.36,.66,.92])nail(mix(a[0],b[0],k),mix(a[1],b[1],k),f*(RZ+.61),f>0?0:PI)
   }
   {const [x,y]=up(1.25,1.95);wood.board(along([x,y,-RZ-.6],[x,y,RZ+.6],[out[0],out[1],0]),3.1,2*RZ+1.2,.5,0x85808a,{worn:.4})}
 }
 // Where the two edge boards meet.
 for(const f of [1,-1]){wood.board(place(0,APEX-2.8,f*(RZ+.75),0,f>0?0:PI),2.2,5,.45,0xa9503f,{chips:2});nail(0,APEX+.8,f*(RZ+.98),f>0?0:PI);nail(0,APEX-2.6,f*(RZ+.98),f>0?0:PI)}
 // ---- Nest boxes on the right side, under one lid.
 {const X0=HW-.1,X1=20.8,Z=9.9,Y=10.6
  for(let i=0;i<2;i++){wood.board(along([X1,Y+1.75+i*3.55,-Z],[X1,Y+1.75+i*3.55,Z],[1,0,0]),3.45,2*Z,.7,red(),{back:inner,chips:6,low:null});for(const z of [-1,1])wood.board(along([X0,Y+1.75+i*3.55,z*(Z-.2)],[X1-.2,Y+1.75+i*3.55,z*(Z-.2)],[0,0,z]),3.45,X1-X0-.2,.7,red(),{back:inner,chips:2})}
  for(let i=0;i<2;i++)wood.board(along([X0+1.4+i*2.7,Y-.1,-Z],[X0+1.4+i*2.7,Y-.1,Z],[0,1,0]),2.6,2*Z,.6,beam,{worn:.3})
  for(const z of [-3.3,3.3])wood.board(place(X0+2.7,Y,z),5,7,.5,inner)
  for(const z of [-9.6,-3.3,3.3,9.6]){wood.board(place(X1+.55,Y-.5,z,0,PI/2),1.3,7.7,.45,cream,{chips:2,rag:.2});nail(X1+.8,Y+.4,z,PI/2);nail(X1+.8,Y+6.2,z,PI/2)}
  for(const z of [-7.6,7.6])wood.board(along([X0+.2,Y-3.4,z],[X1-.6,Y-.5,z],[0,0,1]),1.2,6.1,1.1,beam,{worn:.3})
  const a=[X0-.1,20.5],b=[X1+1.3,17.6],n=[b[1]-a[1],a[0]-b[0]].map(v=>-v/hypot(b[1]-a[1],b[0]-a[0])),at=(k,h)=>[mix(a[0],b[0],k)+n[0]*h,mix(a[1],b[1],k)+n[1]*h]
  for(let i=0;i<2;i++){const [x,y]=at(.25+i*.5,.3);wood.board(along([x,y,-Z-.9],[x,y,Z+.9],[n[0],n[1],0]),3.6,2*Z+1.8,.7,0x3f7f86,{chips:7,rag:.2,low:null})}
  for(const z of [-6.5,6.5]){const p=at(.03,.72),q=at(.8,.72);wood.board(along([...p,z],[...q,z],[n[0],n[1],0]),1,far(p,q),.16,0x4a4650,{worn:0,bare:C(0x8a5a3c)});for(const k of [.2,.45,.7]){const [x,y]=at(k,.82);bits.add(nailHead(),0x77747f,new T.Matrix4().makeBasis(V(0,0,1),V(-n[1],n[0],0),V(n[0],n[1],0)).setPosition(x,y,z))}
   bits.add(new T.CylinderGeometry(.34,.34,1.5,12).rotateX(PI/2),0x4a4650,place(...at(0,.75),z))}
  const h=at(.97,.55);bits.add(tube([[h[0],h[1],-1.5],[h[0]+.8,h[1]-.7,-1.1],[h[0]+1.05,h[1]-1.1,0],[h[0]+.8,h[1]-.7,1.1],[h[0],h[1],1.5]],.17,20),0xe8742a)}
 // A trap for cleaning on the left side.
 {for(let i=0;i<2;i++)wood.board(along([-HW-.35,12.2+i*3.7,-5.6],[-HW-.35,12.2+i*3.7,5.6],[-1,0,0]),3.6,11.2,.6,cream,{chips:4})
  for(const z of [-3.8,3.8]){wood.board(place(-HW-.72,10.6,z,0,-PI/2),1,8.6,.18,0x4a4650,{worn:0});nail(-HW-.82,11.6,z,-PI/2);nail(-HW-.82,15.4,z,-PI/2);nail(-HW-.82,18.6,z,-PI/2)}
  bits.add(new T.CapsuleGeometry(.3,2.2,4,10).rotateX(.5),0xb58a5c,place(-HW-1,10.6,0))}
 // Inside: perches, straw on the floor and a lamp.
 for(const [y,z] of [[14.8,-3.6],[18.8,-7.6]])bits.add(new T.CylinderGeometry(.6,.6,30.6,12).rotateZ(PI/2),0xa07848,place(0,y,z))
 straws(bits,rand,150,(i)=>{const door=i<34;return [door?-12+rand()*8:-14+rand()*28,FLOOR+.12+rand()*.25,door?HD-3+rand()*4.4:-11+rand()*21]})
 bits.add(lathe([[.4,2.2],[2,.4],[2.2,.3],[2.1,.6],[.5,2.4],[.3,3.2],[0,3.2]],24),0x3f7f86,place(1,25,2));bits.add(new T.CylinderGeometry(.12,.12,12,7),0x3a3036,place(1,34,2))
 glow.add(new T.SphereGeometry(.95,16,10),null,place(1,25.5,2))
 // ---- The weathercock.
 const VY=APEX+2.4,VZ=8
 bits.add(lathe(crisp([[.9,0],[.75,.7],[.35,.9],[.28,4]]),16),0x3f3d47,place(0,VY,VZ));bits.add(new T.SphereGeometry(.62,18,12),0xd9a23a,place(0,VY+2.4,VZ))
 for(const r of [0,PI/2]){bits.add(new T.CylinderGeometry(.11,.11,5,8).rotateZ(PI/2),0x3f3d47,place(0,VY+3.3,VZ,0,r));for(const s of [-1,1])bits.add(new T.SphereGeometry(.26,12,8),0xd9a23a,place(s*2.5*cos(r),VY+3.3,VZ+s*2.5*sin(r)))}
 const plain=mat(0xffffff,{vertexColors:true,roughness:.62}),vp=pile()
 vp.add(new T.CylinderGeometry(.16,.16,1.6,10),0x3f3d47,place(0,.6))
 vp.add(new T.CylinderGeometry(.15,.15,9,8).rotateZ(PI/2),0x3f3d47,place(0,.9))
 vp.add(cock(),(v,c)=>c.set(v.y>5.9||(v.y<5.2&&v.y>4.5&&v.x>1.75)?0xc4432f:v.x<-2.2?0x2f6b6c:0xd9963a),place(0,1))
 {const s=new T.Shape();s.moveTo(1.5,0);s.lineTo(0,.8);s.lineTo(.35,0);s.lineTo(0,-.8);s.closePath();const o={depth:.2,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:1};vp.add(new T.ExtrudeGeometry(s,o).translate(0,0,-.1),0xd9963a,place(4.3,.9))
  const f=new T.Shape();f.moveTo(0,0);f.lineTo(-.6,.85);f.lineTo(-2.1,.85);f.lineTo(-1.5,0);f.lineTo(-2.1,-.85);f.lineTo(-.6,-.85);f.closePath();vp.add(new T.ExtrudeGeometry(f,o).translate(0,0,-.1),0xd9963a,place(-3.6,.9))}
 const vane=solid(vp.done(),plain,'vane');vane.position.set(0,VY+3.9,VZ)
 // The lit pane: lamp light, and somebody already on the perch.
 const g=glow.done(),q=g.attributes.position,uv=new Float32Array(q.count*2)
 for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);uv.set(i<4?[(x-WX)/8.6+.5,(y-WY)/8.6+.5]:i<8?[.12,.55]:[.72,.86],i*2)}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.deleteAttribute('color')
 const lamp=paint(128,128,(c,w,h)=>{
   const l=c.createRadialGradient(92,20,4,80,40,120);l.addColorStop(0,'#fff0b8');l.addColorStop(.25,'#ffcf74');l.addColorStop(.6,'#f09a3e');l.addColorStop(1,'#a8501f');c.fillStyle=l;c.fillRect(0,0,w,h)
   c.fillStyle='#b05a2455';for(let i=0;i<4;i++)c.fillRect(i*32+30,0,2,h)
   c.fillStyle='#7a3516';c.fillRect(0,98,w,6)
   c.beginPath();c.moveTo(18,70);c.bezierCurveTo(20,58,30,62,38,68);c.bezierCurveTo(50,68,52,60,53,50);c.bezierCurveTo(53,42,63,41,66,47);c.lineTo(72,51);c.lineTo(66,53);c.bezierCurveTo(68,66,72,78,64,90);c.bezierCurveTo(56,102,36,102,29,92);c.bezierCurveTo(24,84,18,80,18,70);c.fill()
   for(const [x,y] of [[56,42],[60,40],[64,43]]){c.beginPath();c.arc(x,y,3,0,7);c.fill()}
 })
 const boards=wooden(0xffffff);boards.vertexColors=true
 const light=solid(g,mat(0x1c0d05,{roughness:.35,emissive:0xffffff,emissiveMap:lamp,emissiveIntensity:.8,side:T.DoubleSide}));light.castShadow=false
 house.add(solid(wood.done(),boards),solid(bits.done(),plain),light,vane)
 house.userData.update=t=>{vane.rotation.y=.7+.5*sin(t*.31)+.22*sin(t*.83+1)+.05*sin(t*2.9)}
 house.userData.update(0)
 return house
}
// Loose straws: three sided, bent once, in a few straw tones.
const STRAW=[0xe3b95a,0xd2a146,0xf0d07c,0xb98a3c].map(C)
function straws(into,rand,count,at,{long=3.4,thick=.085,dir}={}){
 const q=[],col=[],nor=[],ix=[]
 for(let i=0;i<count;i++){
   const [x,y,z]=at(i),a=dir?dir(i,x,z):rand()*7,L=long*(.6+rand()*.7),bend=(rand()-.5)*.5,rise=(rand()-.5)*.22*(dir?1.6:.6),w=thick*(.8+rand()*.5),t=STRAW[floor(rand()*4)],o=q.length/3
   for(let k=0;k<3;k++){const f=k/2-.5,A=a+bend*f*2,cx=x+cos(a)*f*L+cos(a+PI/2)*bend*f*f*L,cz=z+sin(a)*f*L+sin(a+PI/2)*bend*f*f*L,cy=y+rise*f*L,r=k%2?w:w*.6
     for(let j=0;j<3;j++){const b=j*2*PI/3+PI/2,s=cos(b),h=sin(b);q.push(cx-sin(A)*s*r,cy+h*r,cz+cos(A)*s*r);nor.push(-sin(A)*s,h,cos(A)*s);col.push(t.r*(h>0?1:.7),t.g*(h>0?1:.7),t.b*(h>0?1:.7))
       if(k<2){const c=o+k*3+j,d=o+k*3+(j+1)%3;ix.push(c,c+3,d,d,c+3,d+3)}}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);into.add(g,null)
}

// ---- The flock ----------------------------------------------------------------------
// Every kind of hen shares its shapes. A point of a shape holds how much of the
// bird's five tones it takes, and where it lies on its feather; the shader draws the
// feathers from that, with sharp edges at any distance.
// Tones of a kind: back, edge of a feather, neck, tail, breast.
const KINDS=[
 [0xa9582a,0xe0a05c,0xc87a34,0x54301f,0xbf7038],
 [0xf6e8cc,0xc9ab82,0xfbefd6,0xe6d2ae,0xfdf2dc],
 [0x565966,0xd9d6d2,0x6c6f7c,0x3d3f4c,0x777a86],
 [0x9a3f1e,0xe08a34,0xe8a236,0x0f3c40,0x1a3f3c]
]
function plumage(m){
 const tones=KINDS.flat().map(C)
 m.onBeforeCompile=s=>{
   s.uniforms.tones={value:tones}
   s.vertexShader='uniform vec3 tones[20];attribute vec3 plume,share;attribute vec2 bird;varying vec3 vPlume,vRim;varying float vBar;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vPlume=plume;vRim=vec3(0.);vBar=bird.x>1.5&&bird.x<2.5?1.:0.;
    if(plume.z>.5){
     int k=int(bird.x+.5)*5;float rest=1.-share.x-share.y-share.z;
     vec3 base=tones[k]*rest+tones[k+2]*share.x+tones[k+3]*share.y+tones[k+4]*share.z;
     vRim=mix(base*1.5+.012,tones[k+1],rest*.75+share.x*.4+(k==15?0.:share.z*.5))*color.rgb;
     vColor.rgb*=base*(.93+.14*bird.y);
    }`)
   s.fragmentShader='varying vec3 vPlume,vRim;varying float vBar;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 plumePx=fwidth(vPlume.xy);
    if(vPlume.z>.5){
     vec2 q=vPlume.xy,px=plumePx,at;float away=clamp(max(px.x,px.y)*1.6-.25,0.,1.),edge,shade=1.,mid;
     if(vPlume.z<2.5){
      // Rows of overlapping feathers: round ones on the body, long pointed ones on the neck.
      float neck=step(1.5,vPlume.z),row=floor(q.y)-1.;
      float x=fract(q.x+.5*mod(row,2.))-.5,tip=1.+mix(.62*sqrt(max(0.,1.-3.8*x*x)),.66*(1.-1.9*abs(x)),neck),e=q.y-row;
      if(e>tip){shade=1.-.5*(1.-smoothstep(0.,.36,e-tip));row+=1.;x=fract(q.x+.5*mod(row,2.))-.5;tip=1.+mix(.62*sqrt(max(0.,1.-3.8*x*x)),.66*(1.-1.9*abs(x)),neck);e=q.y-row;}
      edge=(tip-e)*mix(1.,.65,neck);at=vec2(x*2.,e*.5);mid=.13;
     }else{edge=min(1.-abs(q.x),(1.-q.y)*2.6);at=q;mid=.2;}
     float soft=max(px.x,px.y)*1.2+.015,rim=1.-smoothstep(mid-soft,mid+soft,edge);
     float quill=(1.-smoothstep(.03,.05+px.x*2.,abs(at.x)))*.35;
     float barb=sin((at.y*9.+abs(at.x)*2.6)*5.)*.05*(1.-away);
     float bars=vBar*smoothstep(.42,.52,abs(fract(at.y*(vPlume.z<2.5?3.:5.)+abs(at.x)*.3)-.5)*2.)*.62;
     vec3 vane=diffuseColor.rgb*(1.+barb)*mix(.86,1.08,clamp(at.y,0.,1.));
     vane=mix(vane,vRim,max(quill,bars));
     vane=mix(vane,vRim,rim*.85)*shade;
     diffuseColor.rgb=mix(vane,mix(diffuseColor.rgb,vRim,.28+.2*vBar)*.9,away);
    }`)
 }
 m.customProgramCacheKey=()=>'plumage'
 return m
}
// Color, feather (across, along, kind) and share of the tones for a shape.
const NONE=[0,0,0]
function dress(g,{color=0xffffff,plume=()=>NONE,share=()=>NONE}={}){
 const p=g.attributes.position,uv=g.attributes.uv,N=p.count,a=new Float32Array(N*3),b=new Float32Array(N*3),v=V()
 paintAll(g,color)
 for(let i=0;i<N;i++){v.fromBufferAttribute(p,i);const s=uv?uv.getX(i):0,t=uv?uv.getY(i):0;a.set(plume(v,s,t),i*3);b.set(share(v,s,t),i*3)}
 g.setAttribute('plume',new T.BufferAttribute(a,3));g.setAttribute('share',new T.BufferAttribute(b,3));g.deleteAttribute('uv');return g
}
// A smooth line through any list of points, whatever they hold.
const curve=(list,t)=>{const f=clamp(t,0,.99999)*(list.length-1),i=floor(f),u=f-i,at=k=>list[clamp(k,0,list.length-1)],a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);return b.map((_,d)=>.5*(2*b[d]+(c[d]-a[d])*u+(2*a[d]-5*b[d]+4*c[d]-e[d])*u*u+(3*b[d]-a[d]-3*c[d]+e[d])*u*u*u))}
const raw=(p,uv,ix)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
// A skin over ribs. A rib is [back y, back z, front y, front z, half width]: two
// points of the outline seen from the side, and how wide the bird is there.
function hide(ribs,sides,rows,swell){
 const p=[],uv=[],ix=[]
 for(let i=0;i<=rows;i++){
   const t=i/rows,[y1,z1,y2,z2,w]=curve(ribs,t)
   for(let j=0;j<=sides;j++){
     // Starts at the belly, so that the seam is never seen. Wider below the middle.
     const a=j/sides*2*PI,c=-cos(a),f=.5+.5*c,q=[sin(a)*max(0,w)*(1-.12*c),mix(y2,y1,f),mix(z2,z1,f)]
     swell?.(q,t);p.push(...q);uv.push(j/sides,t)
     if(i<rows&&j<sides){const o=i*(sides+1)+j,e=o+sides+1;ix.push(o,o+1,e,e,o+1,e+1)}
   }
 }
 // Whichever way the ribs run, the skin looks outward.
 let vol=0;const a=V(),b=V(),c=V();for(let i=0;i<ix.length;i+=3){a.fromArray(p,ix[i]*3);b.fromArray(p,ix[i+1]*3);c.fromArray(p,ix[i+2]*3);vol+=a.dot(b.cross(c))}
 if(vol<0)ix.reverse()
 const g=raw(p,uv,ix),n=g.attributes.normal
 for(let i=0;i<=rows;i++){const a=i*(sides+1),b=a+sides,v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,...v);n.setXYZ(b,...v)}
 return g
}
// How far out to the side a skin is at a height and a place along the bird.
function flank(ribs,from=0){
 const near=[];for(let i=0;i<=80;i++)for(let j=0;j<=40;j++){const q=curve(ribs,mix(from,1,i/80)),a=j/40*PI,c=-cos(a),f=.5+.5*c;near.push([sin(a)*q[4]*(1-.12*c),mix(q[2],q[0],f),mix(q[3],q[1],f)])}
 return (y,z)=>{let best=9,x=0;for(const q of near){const d=(q[1]-y)**2+(q[2]-z)**2;if(d<best){best=d;x=q[0]}}return x}
}
// One feather along a line of points, `w` half its width, `flat` the way it looks.
function feather(points,w,flat,share,{n=5,point=0,tint=1,cup=.14,ease=1.6}={}){
 const p=[],uv=[],ix=[],up=V(...flat).normalize()
 for(let i=0;i<=n;i++){
   // Rows lie closer together towards the round tip.
   const t=1-(1-i/n)**ease,at=curve(points,t),a=curve(points,max(0,t-.04)),b=curve(points,t+.04),dir=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),x=V().crossVectors(dir,up).normalize(),z=V().crossVectors(x,dir)
   const wide=w*(.55+.45*smooth(0,.35,t))*mix(sqrt(max(0,1-smooth(.55,1.07,t)**2.4)),(1-t)**.6,point*smooth(.2,.8,t))
   for(const s of [-1,0,1]){const c=s?-cup*wide:0;p.push(at[0]+x.x*s*wide+z.x*c,at[1]+x.y*s*wide+z.y*c,at[2]+x.z*s*wide+z.z*c);uv.push(s,t)}
   if(i<n)for(const j of [0,1]){const o=i*3+j;ix.push(o,o+1,o+3,o+1,o+4,o+3)}
 }
 return dress(raw(p,uv,ix),{color:C(0xffffff).multiplyScalar(tint),plume:(v,s,t)=>[s,t,3],share:()=>share})
}
const HIP=[1.25,4.3,-.25],NECK=[0,6.35,2.15],TAIL=[0,6.75,-3.7],WING=[2.35,6.35,1.7]
// Both ends are closed: a stretched neck shows where they meet.
const TRUNK=[[7.75,1.75,7.6,2.1,.02],[8.1,1.3,7.5,3.1,1],[7.75,.75,6.55,4.05,1.9],[7.3,.1,4.9,4.35,2.5],[6.95,-.8,3.3,3.1,2.8],[6.85,-1.8,2.55,1.1,2.85],[6.95,-2.7,2.65,-1.1,2.6],[7.15,-3.4,3.7,-2.9,2.05],[7.35,-4.1,5.3,-4,1.25],[7.3,-4.6,6.5,-4.75,.35]]
function body(){
 // Thighs swell under the feathers of the belly.
 const g=hide(TRUNK,22,16,q=>{for(const s of [-1,1])q[0]+=s*.38*exp(-(((q[0]-s*1.9)/.9)**2)-((q[1]-3.8)/1.1)**2-((q[2]+.1)/1.3)**2)})
 return dress(g,{color:(v,c)=>c.setScalar(mix(.74,1.04,smooth(2.4,6.6,v.y))),plume:(v,s,t)=>[s*18,t*10,1],
   share:(v,s,t)=>{const n=smooth(.34,.2,t),low=smooth(6.1,4.4,v.y-.25*max(0,v.z-1))*(1-n),d=smooth(.86,.97,t)*(1-n);return [n,d*(1-low),low*(1-d*.5)]}})
}
// Neck and head round the neck's own joint. The rooster's is taller, with a long
// golden hackle, a high comb and long wattles.
function crown(cocky){
 const list=[],k=cocky?1:0,up=k*1.3,fw=k*.1,R=(y1,z1,y2,z2,w)=>[y1-NECK[1],z1-NECK[2],y2-NECK[1],z2-NECK[2],w]
 const ribs=[R(5.3,1.5,4.9,2,.05),R(5.9,.9,4.9,2.9,1.3),R(6.6,.5,5.5,3.75,1.85),R(7.45,.85,6.5,3.95,1.62+k*.12),R(8.15+up*.6,1.3,7.45+up*.6,3.7,1.2+k*.1),R(8.85+up,1.7+fw,8.2+up,3.55+fw,.95),R(9.5+up,1.95+fw,8.7+up,3.75+fw,.92),R(9.98+up,2.6+fw,8.9+up,4.1+fw,.84),R(9.85+up,3.55+fw,9.05+up,4.3+fw,.56),R(9.6+up,4.05+fw,9.25+up,4.4+fw,.26)]
 const g=hide(ribs,16,13),HY=9.42+up-NECK[1],HZ=3.05+fw-NECK[2]
 // Feathers point down the neck, so they are counted from the head.
 list.push(dress(g,{color:(v,c)=>c.setScalar(mix(.82,1.05,smooth(-.5,2.5,v.y))),plume:(v,s,t)=>[s*(k?15:14),(1-t)*(k?7:8.5),2],share:()=>[1,0,0]}))
 // The rooster's lowest hackle feathers lie loose over his shoulders.
 // Places go from the middle of the back round the shoulder to the breast.
 const cape=[[[0,1.75,-1.05],[1.5,1.4,.5],[0,.75,1.85]],[[0,1.2,-1.75],[2.35,.35,.6],[0,-.25,2.5]],[[0,.95,-2.9],[2.62,-.9,.35],[0,-1.25,2.68]]]
 if(cocky)for(let r=1;r>=0;r--)for(let i=0;i<17;i++){
   const a=((i+.5*r)/17*2+1)%2-1,t=abs(a),turn=a*PI,x=sin(turn)
   list.push(feather(cape.map((c,k)=>{const q=curve(c,t);return [Math.sign(a)*max(0,q[0])*(1-.08*r*k),q[1]+.3*r*k*.5,q[2]*(1-.06*r*k)]}),.4,[x,.35+.4*cos(turn),-cos(turn)],[1,0,0],{n:4,point:1,tint:1-.12*r}))
 }
 // Things on the face follow the head's own skin.
 const out=flank(ribs,.51)
 for(const s of [-1,1]){
   const ey=HY+.12,ez=HZ+.38,ex=out(ey,ez),lean=atan2(out(ey,ez-.25)-out(ey,ez+.25),.5),wl=k?1.05:.55
   // Bare red skin round the eye, down to the wattle.
   {const p=[s*(ex+.06),ey,ez],ix=[],N=14;for(let r=1;r<=2;r++)for(let i=0;i<N;i++){const a=i/N*2*PI,w=r/2,y=ey-.08+sin(a)*w*(sin(a)<0?.62:.42),z=ez+.02+cos(a)*w*(.6+.1*sin(a*3));p.push(s*(out(y,z)+(r>1?-.03:.075)),y,z)}
    for(let i=0;i<N;i++){const j=(i+1)%N,q=[[0,1+i,1+j],[1+i,1+N+i,1+j],[1+j,1+N+i,1+N+j]];for(const [a,b,c] of q)s>0?ix.push(a,c,b):ix.push(a,b,c)}
    list.push(dress(raw(p,null,ix),{color:(v,c)=>c.set(0xc2321f).multiplyScalar(1-.16*sin(v.y*31+v.z*23)**2)}))}
   // A bead of an eye with an amber ring and a glint.
   const eye=(r,x,color,a,b,flat=.6,dy=0,dz=0)=>list.push(dress(new T.SphereGeometry(r,a,b).rotateZ(-PI/2).scale(flat,1,1).translate(x,dy,dz).rotateY(-lean*.8).scale(s,1,1).translate(s*(ex+.03),ey,ez),{color}))
   eye(.25,0,0xe88a1e,11,5);eye(.165,.105,0x140c0a,9,4,.38);eye(.045,.15,0xfff6e6,5,3,.6,.065,.05)
   if(s<0)for(const g of list.slice(-3)){const q=g.index.array;for(let i=0;i<q.length;i+=3)[q[i],q[i+1]]=[q[i+1],q[i]]}
   list.push(dress(new T.SphereGeometry(.17,7,4).scale(.5,1.3,1).translate(s*out(HY-.42,HZ-.25),HY-.42,HZ-.25),{color:k?0xf0e2cf:0xd8543c}))
   list.push(dress(new T.SphereGeometry(1,8,5).scale(.12,wl*.6,wl*.42).translate(0,-wl*.45,0).rotateX(-.1).rotateZ(s*.14).translate(s*.24,HY-.4,HZ+.98),{color:0xc8321f}))
 }
 // The beak: a hooked upper half over a shorter lower one.
 const beak=(ribs,color)=>dress(hide(ribs,8,5),{color:(v,c)=>c.set(color).lerp(C(0x8a5c2a),clamp((v.z-HZ-1.5)*.9)*.5)}),B=(y1,z1,y2,z2,w)=>R(y1+up,z1+fw,y2+up,z2+fw,w)
 list.push(beak([B(9.72,4,9.28,4,.36),B(9.66,4.3,9.27,4.3,.3),B(9.52,4.72,9.22,4.68,.2),B(9.3,5.02,9.08,4.92,.1),B(9.12,5.08,9.06,5.04,.02)],0xe6a63a),beak([B(9.3,4,9.02,4.05,.3),B(9.27,4.4,9.05,4.4,.22),B(9.23,4.78,9.14,4.76,.07),B(9.21,4.84,9.2,4.84,.01)],0xd4922e))
 // The comb: a blade with five points, thick at the root and thin at the edge.
 const h=k?1.55:.8,S=k?20:13,p=[],ix=[],rows=[[-.2,.17],[.25,.17],[.75,.12],[1,0],[.75,-.12],[.25,-.17],[-.2,-.17]]
 for(let i=0;i<=S;i++){
   const t=i/S,tall=h*sin(PI*clamp(t*.9+.07))**.6*(.42+.65*abs(cos(t*5*PI))**.9)
   for(const [f,x] of rows)p.push(x*(k?1.25:1)*(.4+.6*sin(PI*clamp(t*.94+.03))),HY+.42+.34*sin(PI*clamp(t*1.02+.1))-.5*t*t+f*tall,HZ+1.02-t*2.35-f*tall*(.1+.5*t))
   if(i<S)for(let j=0;j<6;j++){const a=i*7+j;ix.push(a,a+7,a+1,a+1,a+7,a+8)}
 }
 list.push(dress(raw(p,null,ix),{color:(v,c)=>c.set(0xd23a24).multiplyScalar(mix(.8,1.12,smooth(HY+.6,HY+1.2+k*.6,v.y)))}))
 return mergeGeometries(list)
}
// A leg round its hip: feathered thigh, scaled shank, three toes and one behind.
function leg(){
 const Y=-HIP[1],list=[],deep=C(0xb9761c),pale=C(0xf0b53c)
 list.push(dress(hide([[.6,-1.1,.6,1.2,.95],[-.9,-1.15,-1,1,1.02],[-1.95,-.75,-2.05,.55,.66],[-2.55,-.36,-2.55,.22,.27]],9,5),{color:C(0xffffff).multiplyScalar(.85),plume:(v,s,t)=>[s*8,t*5,1],share:()=>[0,0,1]}))
 const limb=(points,r,rings,sides)=>{
   const line=new T.CatmullRomCurve3(points.map(q=>V(...q))),g=new T.TubeGeometry(line,rings,1,sides),p=g.attributes.position,m=V(),q=V()
   for(let i=0;i<p.count;i++){const t=floor(i/(sides+1))/rings;line.getPointAt(t,m);q.fromBufferAttribute(p,i).sub(m).multiplyScalar(r(t)).add(m);p.setXYZ(i,q.x,q.y,q.z)}
   return g
 }
 list.push(dress(limb([[0,-2.1,-.1],[0,-2.5,-.1],[0,-3.2,.02],[0,Y+.3,.05]],t=>.23+.07*exp(-(((t-.2)/.14)**2))+.08*smooth(.8,1,t),5,7),{color:(v,c)=>c.copy(deep).lerp(pale,clamp(.62+.38*sin(v.y*21)+(v.z-.05)*.6))}))
 for(const [a,l] of [[0,1.75],[.62,1.4],[-.62,1.4],[PI-.1,.75]]){
   const s=sin(a),c=cos(a),q=(d,y)=>[s*d,Y+y,.05+c*d]
   list.push(dress(limb([q(-.05,.3),q(l*.3,.24),q(l*.7,.16),q(l,.13)],t=>.22-.08*t+.03*cos(t*4*PI),3,5),{color:(v,c)=>c.copy(deep).lerp(pale,clamp(.6+.4*sin(hypot(v.x,v.z)*17)))}))
   list.push(dress(new T.ConeGeometry(.1,.42,5,1,true).rotateX(PI/2+.35).rotateY(a).translate(s*(l+.13),Y+.11,.05+c*(l+.13)),{color:0x6b4a2c}))
 }
 return mergeGeometries(list)
}
// A folded wing round its shoulder, s = 1 for the one at +x. It lies on the flank,
// so it takes the body's own curve and stands out from that a little.
function wing(s){
 const list=[],out=flank(TRUNK),A=12,B=7,p=[],uv=[],ix=[],W=WING
 const top=[[6.35,2.55],[6.9,1.7],[6.72,.2],[6.6,-1.4],[6.6,-3],[6.35,-4.3]],foot=[[5.75,2.6],[4.75,2],[4.15,.7],[4.2,-1.1],[4.85,-2.9],[5.95,-4.3]]
 const at=(y,z,lift)=>[s*(out(y,z)+lift-W[0]),y-W[1],z-W[2]]
 for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){
   const t=i/A,q=j/B,[y1,z1]=curve(top,t),[y2,z2]=curve(foot,t),y=mix(y1,y2,q),z=mix(z1,z2,q),dome=(1-(2*q-1)**4)*smooth(-.02,.16,t)
   p.push(...at(y,z,-.12+.5*dome+.12*q*smooth(.2,.5,t)));uv.push(q,t)
   if(i<A&&j<B){const o=i*(B+1)+j,e=o+B+1;s>0?ix.push(o,o+1,e,e,o+1,e+1):ix.push(o,e,o+1,e,e+1,o+1)}
 }
 // Small feathers at the shoulder, long ones behind; the ends turn to the tail's tone.
 list.push(dress(raw(p,uv,ix),{color:(v,c)=>c.setScalar(mix(.9,1.06,smooth(-2.2,0,v.y))),plume:(v,q,t)=>[q*mix(6,4.6,t)+.1,5.2*t**.75,1],share:(v,q,t)=>[0,.55*smooth(.35,.95,t),0]}))
 // The flight feathers look out from under it behind.
 for(let i=0;i<4;i++)list.push(feather([at(5.35+i*.24,-2.5,.02+i*.03),at(5.62+i*.2,-4,.2+i*.05),at(5.98+i*.16,-5.75+.35*abs(i-1.5),.5-.05*i)].map((q,k)=>k<2?q:[s*(.95+i*.05-W[0]),q[1],q[2]]),.38,[s,.25,-.1],[0,1,0],{n:4,tint:.85+.05*i}))
 return mergeGeometries(list)
}
function tail(cocky){
 const list=[]
 for(let r=0;r<(cocky?1:2);r++)for(let i=0;i<5-r;i++)for(const s of [-1,1]){
   // A steep little fan, folded in the middle like a roof.
   const h=i/4,l=(r?2.5:3.7)*(1-.12*h),e=.35+h*.95,w=s*(.12+.68*(1-h)**.8)
   list.push(feather([[w*.7,-.1+h*.35-.5*(1-h),.5],[w*1.35,sin(e)*l*.55+h*.1-.4*(1-h),-cos(e)*l*.6],[w*(1.15+r*.25),sin(e)*l+h*.1-.4*(1-h),-cos(e)*l]],.56-r*.06,[s,.25*(1-h),.1],[0,r?.6:1,0],{n:4,tint:(r?1:.86)+.1*h}))
 }
 // Sickles: long, narrow and bent over like a fountain.
 if(cocky)for(let i=0;i<6;i++)for(const s of [-1,1]){const k=i/5,H=5.4-3.2*k-(s>0?.22:0),L=3.7+sin(k*3)-(s>0?.3:0),w=s*(.12+.17*i);list.push(feather([[w*.6,.1,.45],[w*1.3,H*.72,-.9-k*.4],[w*2,H,-L*.62],[w*2.4,H*.72,-L],[w*2.5,H*.2-.4*k,-L-.55+k*.4]],(.42-.07*k),[s,.35,-.1],[0,1,0],{n:12,ease:1.15,point:.7,tint:1+.3*(i%2)}))}
 // Saddle feathers close the root.
 for(let n=cocky?9:7,i=0;i<n;i++){
   const a=(i/(n-1)-.5)*(cocky?3:2.6),x=sin(a),y=cos(a)
   list.push(cocky?feather([[x*.9,-.1+y*.3,1.2],[x*1.3,-.05+y*.6,-.2],[x*1.4,-.75+y*.8,-1.7]],.3,[x,y,0],[1,0,0],{n:3,point:.9}):feather([[x*.75,-.05+y*.35,.7],[x*1.05,.1+y*.7,-.3],[x*1.05,.05+y*1.0,-1.3]],.4,[x,y,0],[0,.3,0],{n:3,tint:.92}))
 }
 return mergeGeometries(list)
}

const LOOK=0,WALK=1,PECK=2,SCRATCH=3,FLAP=4,FLEE=5,ALERT=6
// Draws the flock and lets it live. `near(x, z)`, if given, says whether a place is
// worth moving for; birds elsewhere stand still. Nothing is allocated in `update`.
export function flock({scene,mat,birds,ground=()=>0,near}){
 const rand=dice(9173),feathers=plumage(mat(0xffffff,{vertexColors:true,roughness:.78,side:T.DoubleSide,shadowSide:T.BackSide})),N=birds.length
 const list=birds.map((b,i)=>{
   const cock=b.kind===3,size=(cock?1.07:.93)*(cock?1:.95+rand()*.1)
   return {i,cock,size,x:b.x,z:b.z,x0:b.x,z0:b.z,y:b.perch??ground(b.x,b.z),a:b.a??0,roam:b.roam??0,perch:b.perch!=null,
    mode:LOOK,left:.4+rand()*2,tx:b.x,tz:b.z,speed:0,way:0,gait:0,fear:0,beat:0,turn:0,beats:0,
    pitch:0,toPitch:0,nod:0,toNod:0,yaw:0,toYaw:0,roll:0,spread:0,toSpread:0,kick:0,glance:rand(),seed:rand()*9,down:0,slot:0}
 })
 const cocks=list.filter(b=>b.cock),hens=list.filter(b=>!b.cock);for(const g of [cocks,hens])g.forEach((b,i)=>b.slot=i)
 // The nod that brings the beak to the ground when the body leans this far.
 const LEAN=.72,SQUAT=.55,REACH=.7
 const reach=cocky=>{let a=.2,b=1.6;for(let i=0;i<24;i++){const n=(a+b)/2,ty=2.72+REACH+(cocky?1.3:0),tz=2.82+(cocky?.1:0),y=ty*cos(n)-tz*sin(n)+NECK[1]-HIP[1],z=ty*sin(n)+tz*cos(n)+NECK[2]-HIP[2];HIP[1]-SQUAT+y*cos(LEAN)-z*sin(LEAN)>.2?a=n:b=n}return a}
 const down=[reach(false),reach(true)];for(const b of list)b.down=down[+b.cock]
 const x0=birds.reduce((s,b)=>s+b.x,0)/max(1,N),z0=birds.reduce((s,b)=>s+b.z,0)/max(1,N),R=birds.reduce((r,b)=>max(r,hypot(b.x-x0,b.z-z0)+(b.roam??0)+16),16)
 const part=(g,own,times=1)=>{
   const n=own.length*times;if(!n)return null
   const tag=new Float32Array(n*2);for(let k=0;k<n;k++){const b=own[k%own.length];tag[k*2]=birds[b.i].kind;tag[k*2+1]=(b.seed*7)%1}
   g.setAttribute('bird',new T.InstancedBufferAttribute(tag,2))
   const m=new T.InstancedMesh(g,feathers,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.castShadow=m.receiveShadow=true;m.boundingSphere=new T.Sphere(V(x0,ground(x0,z0)+6,z0),R+40);scene.add(m);return m
 }
 const bodies=part(body(),list),legs=part(leg(),list,2),lefts=part(wing(1),list),rights=part(wing(-1),list),necks=part(crown(false),hens),cockNecks=part(crown(true),cocks),tails=part(tail(false),hens),cockTails=part(tail(true),cocks)
 const meshes=[bodies,legs,lefts,rights,necks,cockNecks,tails,cockTails].filter(Boolean)
 const spots=list.map(b=>({x:b.x,z:b.z,y:b.y,r:b.perch&&b.y>ground(b.x,b.z)+4?0:3.4*b.size/.93}))
 const root=new T.Matrix4(),frame=new T.Matrix4(),m=new T.Matrix4(),q=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ')
 const local=(x,y,z,rx,ry,rz)=>{q.makeRotationFromEuler(e.set(rx,ry,rz));return q.setPosition(x,y,z)}
 const pose=b=>{
   root.makeRotationY(b.a);root.scale(e2.setScalar(b.size));root.setPosition(b.x,b.y,b.z)
   const step=b.mode===FLEE?3.4:2.3,f=b.way/(2*step),phase=2*f-floor(2*f),g=b.gait
   // The head stays where it is while the body walks on, then darts forward.
   const hold=phase<.68?.5-phase/.68:smooth(.68,1,phase)-.5,off=hold*1.5*g*(b.mode===FLEE?.5:1)
   // Low down it bends its legs and stretches its neck.
   const low=smooth(.45,1,b.pitch/LEAN),bob=.1*g*sin(phase*2*PI)-SQUAT*low-(b.perch?1.95:0)
   frame.copy(root).multiply(local(0,HIP[1]+bob,HIP[2],b.pitch,0,b.roll+.05*g*sin(f*2*PI)));frame.multiply(local(0,-HIP[1],-HIP[2],0,0,0))
   bodies.setMatrixAt(b.i,frame)
   m.multiplyMatrices(frame,local(0,NECK[1],NECK[2]+off*.5,b.nod+off*.17,b.yaw,0)).multiply(q.makeTranslation(0,REACH*low,0));(b.cock?cockNecks:necks).setMatrixAt(b.slot,m)
   m.multiplyMatrices(frame,local(0,TAIL[1],TAIL[2],-.25*b.pitch+.06*g*sin(phase*2*PI)+.25*b.spread,.05*g*sin(f*2*PI),0));(b.cock?cockTails:tails).setMatrixAt(b.slot,m)
   const w=b.spread,beat=sin(b.beat)
   for(const s of [1,-1]){m.multiplyMatrices(frame,local(s*(WING[0]-.35*w),WING[1]+.15*w,WING[2],-.35*w,-s*.95*w,s*(w*(1.0+.75*beat))));m.scale(e2.set(1,1+.25*w,1+.25*w));(s>0?lefts:rights).setMatrixAt(b.i,m)}
   for(let s=0;s<2;s++){
     let c=f+s*.5;c-=floor(c)
     let foot=c<.5?step*(.5-2*c):step*(smooth(.5,1,c)-.5),lift=c<.5?0:.95*sin((c-.5)*2*PI);foot*=g;lift*=g
     if(b.kick&&s===(b.kick>0?0:1)){const u=abs(b.kick)-1;foot+=mix(1.5,-1.9,u);lift+=.12+.5*sin(PI*u)}
     // A leg leans by sliding its layers, so that the toes stay flat.
     q.makeTranslation(s?-HIP[0]:HIP[0],HIP[1]+lift,HIP[2]);q.elements[6]=-foot/HIP[1]
     m.multiplyMatrices(root,q);legs.setMatrixAt(b.i+s*N,m)
   }
   const o=spots[b.i];o.x=b.x;o.z=b.z;o.y=b.y
 }
 const e2=V(1,1,1)
 const gap=(a,b)=>4.3*(a.size+b.size)
 // A step that brings a bird too close to another one, or out of its circle, does not happen.
 const free=(b,x,z)=>{
   if(hypot(x-b.x0,z-b.z0)>max(b.roam,hypot(b.x-b.x0,b.z-b.z0)))return false
   for(const o of list)if(o!==b&&abs(o.y-b.y)<9){const d=hypot(x-o.x,z-o.z);if(d<gap(b,o)&&d<hypot(b.x-o.x,b.z-o.z))return false}
   return true
 }
 const next=(b,mode,left)=>{b.mode=mode;b.left=left;b.beats=0;b.kick=0}
 const choose=b=>{
   const k=rand()
   if(b.perch)return next(b,LOOK,1+rand()*3)
   if(k<.42&&b.roam>1){const a=rand()*2*PI,r=sqrt(rand())*b.roam*.9;b.tx=b.x0+cos(a)*r;b.tz=b.z0+sin(a)*r;next(b,WALK,9)}
   else if(k<.72)next(b,PECK,1.6+rand()*2.6)
   else if(k<.82)next(b,SCRATCH,2.6)
   else if(k<.88)next(b,FLAP,1.1)
   else next(b,LOOK,1.2+rand()*2.4)
 }
 const flee=(b,car)=>{
   let best=-1e9
   for(let i=0;i<12;i++){const a=i*PI/6+.2,x=b.x0+cos(a)*b.roam*.94,z=b.z0+sin(a)*b.roam*.94,dx=x-b.x,dz=z-b.z,l=hypot(dx,dz)+.01,ahead=((car.x-b.x)*dx+(car.z-b.z)*dz)/l,score=hypot(x-car.x,z-car.z)-max(0,ahead)*1.2-.25*l;if(score>best){best=score;b.tx=x;b.tz=z}}
   if(b.mode!==FLEE)next(b,FLEE,1.6);b.left=max(b.left,.7)
 }
 const live=(b,t,dt,cars)=>{
   b.left-=dt;b.glance-=dt;b.fear-=dt
   if(!b.perch&&cars&&b.fear<=0)for(let i=0;i<cars.length;i++){const c=cars[i],d=hypot(c.x-b.x,c.z-b.z);if(d<14&&(abs(c.speed??9)>.6||d<6)){flee(b,c);b.fear=.25;break}}
   let want=0,turn=0
   if(b.mode===WALK||b.mode===FLEE){
     const dx=b.tx-b.x,dz=b.tz-b.z,d=hypot(dx,dz)
     if(d<.7||b.left<0){if(b.mode===FLEE){next(b,ALERT,1.4+rand());b.toYaw=0}else choose(b)}
     else{const off=atan2(sin(atan2(dx,dz)-b.a),cos(atan2(dx,dz)-b.a)),fast=b.mode===FLEE;turn=clamp(off*6,-(fast?9:2.4),fast?9:2.4);want=(fast?15:3.1*b.size)*clamp(1.25-abs(off)*(fast?.5:.9),0,1)}
   }else if(b.left<0)choose(b)
   b.speed+=(want-b.speed)*(1-exp(-dt*(b.mode===FLEE?9:7)))
   b.a+=turn*dt
   if(b.speed>.05){
     const s=b.speed*dt,x=b.x+sin(b.a)*s,z=b.z+cos(b.a)*s
     if(free(b,x,z)){b.x=x;b.z=z;b.y=ground(x,z)}
     else{
       // Something is in the way: round it, or give up for now.
       let gone=false
       for(const side of [1.1,-1.1]){const X=b.x+sin(b.a+side)*s*.8,Z=b.z+cos(b.a+side)*s*.8;if(free(b,X,Z)){b.x=X;b.z=Z;b.y=ground(X,Z);gone=true;break}}
       if(!gone){b.speed*=.3;if(b.mode===WALK)next(b,LOOK,.6+rand())}
     }
   }
   b.way+=(b.speed+abs(turn)*.9)*dt
   b.gait+=((b.speed>.3||abs(turn)>.3?1:0)-b.gait)*(1-exp(-dt*10))
   // What the body does. Heads move in jerks and then keep still.
   let pitch=0,nod=0,spread=0,quick=7
   if(b.glance<0){b.glance=.35+rand()*rand()*2.2;b.toYaw=b.mode===PECK||b.mode===SCRATCH?(rand()-.5)*.35:b.mode===WALK?(rand()-.5)*.6:b.mode===FLEE?0:(rand()-.5)*2.1;b.toNod=(rand()-.45)*.22}
   nod=b.toNod
   if(b.mode===PECK){
     // Lean down, then quick strikes with short pauses.
     const u=(t+b.seed)*2.6,c=u-floor(u),low=floor(u)%5!==0;pitch=b.left>.35?LEAN:.1;nod=b.left>.35?(low?b.down-.34*(c<.62?1:0):b.down*.55):0;quick=c>.62?26:12
   }else if(b.mode===SCRATCH){
     const u=(2.6-b.left)*3,c=u-floor(u);pitch=.32;nod=.3
     if(u<5){b.kick=(floor(u)%3===2?-1:1)*(1+smooth(0,.55,c)*(1-smooth(.75,1,c)));}else{b.kick=0;pitch=LEAN;nod=b.down-.2*(c<.5?1:0);quick=20}
   }else if(b.mode===FLAP){pitch=-.28;nod=-.12;spread=b.left>.25?1:0}
   else if(b.mode===FLEE){pitch=.16;nod=.12;spread=.85;quick=12}
   else if(b.mode===ALERT){pitch=-.1;nod=-.1;quick=10}
   b.beat+=dt*(b.mode===FLAP?22:30)
   const soft=1-exp(-dt*7),sharp=1-exp(-dt*quick),dart=1-exp(-dt*22)
   b.pitch+=(pitch-b.pitch)*soft;b.nod+=(nod-b.nod)*sharp;b.yaw+=(b.toYaw-b.yaw)*dart;b.spread+=(spread-b.spread)*(1-exp(-dt*11))
   b.roll+=((b.kick?(b.kick>0?.1:-.1):0)-b.roll)*soft
 }
 const send=()=>{for(const o of meshes)o.instanceMatrix.needsUpdate=true}
 for(const b of list)pose(b)
 send()
 return {spots,meshes,update(t,dt,cars){
   dt=min(dt,.05);let moved=false
   for(const b of list){if(near&&!near(b.x,b.z))continue;live(b,t,dt,cars);pose(b);moved=true}
   if(moved)send()
 },
 // For pictures and tests: holds a bird in one way of standing.
 set(i,o){Object.assign(list[i],o);pose(list[i]);send()},down}
}

// ---- Feeder and drinker -------------------------------------------------------------
// The frosty flakes of galvanised sheet, each a flat grey of its own.
const flakes=()=>{const t=drawn(128,128,(c,w)=>{
 const rand=dice(83),pts=Array.from({length:70},()=>[rand()*w,rand()*w,172+rand()*30])
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){let best=1e9,g=0;for(const [a,b,k] of pts){const dx=abs(x-a),dy=abs(y-b),d=min(dx,w-dx)**2+min(dy,w-dy)**2;if(d<best){best=d;g=k}}g=round(g);c.fillStyle=`rgb(${g},${g+5},${g+8})`;c.fillRect(x,y,1,1)}
});t.repeat.set(5,3);return t}
export function feeder({mat}){
 const rand=dice(311),tin=pile('uv'),rest=pile(),o=new T.Group()
 // Galvanised sheet: flakes of zinc a shade apart, and dirt towards the ground.
 const zinc=(v,c)=>c.set(0xffffff).lerp(C(0x9a7a58),.5*smooth(1.3,.1,v.y))
 // The pan, its rolled rim and the hopper with pressed rings.
 tin.add(lathe(crisp([[0,.25],[3.6,.25],[3.75,0],[3.95,.1],[4.3,1.55],[4.42,1.75],[4.36,1.92],[4.2,1.88],[4.1,1.6],[3.7,.5],[0,.5]]),52),zinc)
 const ring=y=>[[2.75,y-.26],[2.87,y-.12],[2.9,y],[2.87,y+.12],[2.75,y+.26]]
 tin.add(lathe([[2.35,1.15],[2.75,1.15],[2.75,1.2],...ring(2.2),...ring(4.4),...ring(6.3),[2.75,6.85],[2.6,6.95]],48),zinc)
 tin.add(lathe([[3.05,6.72],[3.12,6.82],[3.05,6.95],[2.2,7.55],[1,8],[.55,8.1],[.5,8.1],[.45,8.3],[0,8.34]],48),zinc)
 // A folded seam down the side with rivets, stays from hopper to pan, a wire bail.
 tin.add(new T.BoxGeometry(.5,5.3,.09,1,1,1),zinc,place(0,4.1,2.8));for(let i=0;i<6;i++)tin.add(nailHead().scale(.6,.6,.8),0xc4c8cc,place(.0,1.9+i*.9,2.85))
 for(let i=0;i<6;i++){const a=(i+.5)/6*2*PI;tin.add(tube([[cos(a)*2.7,2.1,sin(a)*2.7],[cos(a)*3.5,2.05,sin(a)*3.5],[cos(a)*4.3,1.8,sin(a)*4.3]],.09,8,6),0xd4d8dc)}
 {const p=[];for(let i=0;i<=14;i++){const a=i/14*PI;p.push([cos(a)*2.95,6.2+sin(a)*2.72,0])}tin.add(tube(p,.11,36,7),0xb4b8be);for(const s of [-1,1])tin.add(new T.SphereGeometry(.24,12,8),0xb4b8be,place(s*2.93,6.15,0))
  rest.add(new T.CapsuleGeometry(.24,1.3,4,12).rotateZ(PI/2),0xb58a5c,place(0,8.93,0))}
 // Grain: a heap that slid out of the hopper, with single corns on top.
 rest.add(lathe([[4.05,1.3],[3.5,1.42],[2.9,1.75],[2.4,2]],44),(v,c)=>c.set(0xc98f3e).multiplyScalar(.85+.15*sin(atan2(v.z,v.x)*9)))
 const tones=[0xe8b552,0xd99a3a,0xf2d083,0xb8742c]
 for(let i=0;i<150;i++){const a=rand()*2*PI,out=i>138,r=out?4.7+rand()*1.6:2.85+rand()*1.15,y=out?.08:mix(1.8,1.38,(r-2.85)/1.15);rest.add(new T.SphereGeometry(.13,5,3).scale(1.5,.75,1).rotateY(rand()*7),tones[i%4],place(cos(a)*r,y,sin(a)*r))}
 o.add(solid(tin.done(),mat(0xffffff,{vertexColors:true,map:flakes(),roughness:.4,metalness:.6,side:T.DoubleSide})),solid(rest.done(),mat(0xffffff,{vertexColors:true,roughness:.8})));return o
}
export function drinker({mat}){
 const p=pile(),o=new T.Group(),red=(v,c)=>c.set(0xc23b2b).multiplyScalar(.9+.1*smooth(0,1.4,v.y)).lerp(C(0x9a6f52),.45*smooth(.7,0,v.y))
 p.add(lathe(crisp([[0,.2],[3.4,.2],[3.7,0],[4.05,.12],[4.3,1.3],[4.42,1.55],[4.34,1.74],[4.15,1.7],[4,1.45],[3.75,.55],[3.05,.5],[3,1.9],[2.9,2]]),52),red)
 p.add(lathe([[4.02,1.3],[3.6,1.24],[3.04,1.3]],52),(v,c)=>c.set(0x6fa6bd).multiplyScalar(hypot(v.x,v.z)<3.7&&hypot(v.x,v.z)>3.5?1:1.25))
 // The tank is milky: the water inside shows as a deeper tone up to its level.
 const level=6.4,wall=[[2.9,1.7],[3.12,1.9],[3.15,2.3],[3.05,2.5],[3.05,4.1],[3.12,4.2],[3.12,4.45],[3.05,4.55],[3.05,level-.04],[3.05,level+.04],[3.05,6.9],[3.12,7],[3.12,7.25],[3.05,7.35],[3.02,8],[2.8,8.7],[2.2,9.2],[1.35,9.42],[1.3,9.6]]
 p.add(lathe(wall,52),(v,c)=>c.set(v.y<level?0xb9d3d6:0xe9e8da).multiplyScalar(v.y<2.4?.9:1))
 // Marks of a measure up the front.
 for(let i=0;i<9;i++){const w=i%4?.5:.95,g=new T.CylinderGeometry(3.075,3.075,.09,6,1,true,-w/6,w/3);p.add(g,0x4f7f92,place(0,3+i*.55,0))}
 p.add(lathe(crisp([[1.3,9.35],[1.75,9.35],[1.8,9.5],[1.8,10.05],[1.65,10.2],[0,10.25]]),36),(v,c)=>c.set(0xc23b2b).multiplyScalar(.94+.1*Math.sign(sin(atan2(v.z,v.x)*18))*(v.y<10.1&&hypot(v.x,v.z)>1.7?1:0)))
 p.add(tube([[-1.05,10.1,0],[-.95,10.7,0],[-.5,10.92,0],[.5,10.92,0],[.95,10.7,0],[1.05,10.1,0]],.17,24,8),0xa83226)
 // The lugs that lock the tank to its tray.
 for(let i=0;i<4;i++){const a=i*PI/2+.6;p.add(new T.CapsuleGeometry(.17,.55,3,8).rotateZ(PI/2).rotateY(PI/2),0xa83226,place(cos(a)*3.2,2.15,sin(a)*3.2,0,-a))}
 o.add(solid(p.done(),mat(0xffffff,{vertexColors:true,roughness:.38,side:T.DoubleSide})));return o
}

// ---- Eggs and nests -----------------------------------------------------------------
const SHELLS=[0xc98a5c,0xf3e6cc,0xb4d0cf]
// list: [{x, y, z, a, tone, s}], y where the egg lies. Lying eggs, 1.5 long.
export function eggs({mat,list}){
 const pts=[];for(let i=0;i<=14;i++){const a=i/14*PI,y=-cos(a);pts.push([max(0,sin(a))*.55*(1-.14*y),y*.75])}
 const g=paintAll(lathe(pts,20),(v,c)=>c.setScalar(1).multiplyScalar(.97+.04*sin(v.y*9+v.x*5))),m=new T.InstancedMesh(g.translate(0,0,0),mat(0xffffff,{vertexColors:true,roughness:.48}),list.length),o=new T.Object3D(),c=C(0)
 g.deleteAttribute('uv')
 list.forEach(({x,y=0,z,a=0,tone=0,s=1},i)=>{o.position.set(x,y+.53*s,z);o.rotation.set(0,a,PI/2-.1);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(SHELLS[tone%3]).multiplyScalar(.94+.1*((i*.618)%1)))})
 m.castShadow=m.receiveShadow=true;return m
}
// A ring of straw with a hollow. Eggs lie at about y = r * .12 inside r * .45.
export function nest({mat,r=5}){
 const rand=dice(1201),p=pile(),o=new T.Group(),prof=[],woven=pile('uv')
 for(let i=0;i<=12;i++){const b=i/12*PI*1.05-.1;prof.push([r*(.76+.23*cos(b)),r*.36*max(0,sin(b))])}
 prof.push([r*.4,r*.09],[0,r*.07])
 // Below the loose straws lies a ring with a picture of packed straw.
 {const g=lathe(prof,44),t=g.attributes.uv;for(let i=0;i<t.count;i++)t.setXY(i,t.getX(i)*5,t.getY(i)*1.5);woven.add(g,(v,c)=>c.setScalar(mix(.62,1,smooth(0,r*.3,v.y))))}
 const packed=drawn(256,256,(c,w)=>{const rand=dice(29);c.fillStyle='#7d5720';c.fillRect(0,0,w,w);c.lineCap='round';for(let i=0;i<620;i++){const x=rand()*w,y=rand()*w,l=30+rand()*60,a=(rand()-.5)*.7,col=['#e3b95a','#d2a146','#f0d07c','#b98a3c','#96692a'][floor(rand()*5)];for(const X of [x,x-w])for(const Y of [y,y-w])for(const [d,k,lw] of [[1.6,'#5d3f1a',5],[0,col,4]]){c.strokeStyle=k;c.lineWidth=lw;c.beginPath();c.moveTo(X,Y+d);c.lineTo(X+cos(a)*l,Y+d+sin(a)*l);c.stroke()}}})
 let b=0,a=0
 straws(p,rand,430,i=>{a=rand()*2*PI;if(i<60){const d=sqrt(rand())*r*.5;b=-1;return [cos(a)*d,r*.1+.08+rand()*.1,sin(a)*d]}b=rand()*PI*1.05-.08;const k=1+rand()*.1;return [cos(a)*r*(.76+.23*cos(b)*k),max(.08,r*.36*sin(b)*k),sin(a)*r*(.76+.23*cos(b)*k)]},{long:r*.62,thick:r*.0105,dir:()=>b<0?rand()*7:a+PI/2+(rand()-.5)*.6})
 o.add(solid(p.done(),mat(0xffffff,{vertexColors:true,roughness:.85})),solid(woven.done(),mat(0xffffff,{vertexColors:true,map:packed,roughness:.9})));return o
}

// ---- The run ------------------------------------------------------------------------
// One tile of chicken wire: two meshes wide, two rows high, each upright twisted.
const TILE=[3.2,2.8]
function mesh6(){
 return drawn(256,256,(k,W)=>{
 const a=W/2,b=W/2,h=34
 k.lineCap='round'
 const line=(x1,y1,x2,y2,w,color)=>{k.strokeStyle=color;k.lineWidth=w;k.beginPath();k.moveTo(x1,y1);k.lineTo(x2,y2);k.stroke()}
 for(const [w,color,d] of [[11,'#6d747d',0],[4,'#bcc3c8',-2]])for(let j=-1;j<4;j++)for(let i=-1;i<4;i++){const x=(i+(j&1)*.5)*a,y=(j+.5)*b;for(const s of [-1,1])line(x+d,y+h+d,x+s*a/2+d,y+b-h+d,w,color)}
 for(let j=-1;j<4;j++)for(let i=-1;i<4;i++){const x=(i+(j&1)*.5)*a,y=(j+.5)*b;line(x,y-h,x,y+h,17,'#6d747d');for(let n=-2;n<=2;n++)line(x-5,y+n*14+5,x+5,y+n*14-5,5,'#c6ccd0')}
 // Color goes on under the holes, so that small copies do not turn dark.
 k.globalCompositeOperation='destination-over';k.fillStyle='rgba(150,156,162,.004)';k.fillRect(0,0,W,W)
 })
}
// Give `wooden` as well and the timber has the grain of the other boards.
export function run({mat,wooden,line,ground=()=>0,h=26}){
 const rand=dice(557),wood=carpenter(rand),o=new T.Group(),p=[],uv=[],n=[],ix=[],tone=[0xa98760,0x997850,0xb5936a]
 let far0=0
 const post=(x,z,turn)=>{const y=ground(x,z);wood.board(place(x,y-1.5,z,0,turn,(rand()-.5)*.02),1.9,h+2.6+rand()*.5,1.9,tone[floor(rand()*3)],{worn:.4,bevel:.22,low:0x54483a})}
 for(let i=0;i<line.length-1;i++){
   const [ax,az]=line[i],[bx,bz]=line[i+1],L=hypot(bx-ax,bz-az),turn=atan2(bx-ax,bz-az)-PI/2,k=Math.ceil(L/15),face=[sin(turn),0,cos(turn)]
   for(let j=0;j<k;j++){
     const at=f=>[mix(ax,bx,f),mix(az,bz,f)],[x1,z1]=at(j/k),[x2,z2]=at((j+1)/k),y1=ground(x1,z1),y2=ground(x2,z2)
     if(j||!i)post(x1,z1,turn)
     const off=(y,q)=>[[x1+face[0]*q,y1+y,z1+face[2]*q],[x2+face[0]*q,y2+y,z2+face[2]*q]]
     for(const [y,q,w,d] of [[1.15,1.1,2.5,.6],[h-.2,1.12,1.7,.7]]){const [a,b]=off(y,q);wood.board(along(a,b,face),w,far(a,b)-.06,d,tone[floor(rand()*3)],{worn:.5,rag:.1,low:y<2?0x7d6a50:null})}
     // The wire follows the ground in short pieces, on the inner side of the boards.
     const S=max(1,Math.ceil(L/k/4)),o=p.length/3
     for(let s=0;s<=S;s++){const [x,z]=at((j+s/S)/k),y=ground(x,z),u=far0+s/S*L/k;for(const v of [.4,h]){p.push(x+face[0]*.99,mix(y1,y2,s/S)*(v>1?1:0)+(v>1?0:y)+v,z+face[2]*.99);n.push(...face);uv.push(u/TILE[0],v/TILE[1])}if(s<S){const e=o+s*2;ix.push(e,e+2,e+1,e+1,e+2,e+3)}}
     far0+=L/k
   }
   if(i===line.length-2&&hypot(bx-line[0][0],bz-line[0][1])>1)post(bx,bz,turn)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 const wire=mat(0xffffff,{map:mesh6(),alphaTest:.42,side:T.DoubleSide,roughness:.5,metalness:.3})
 // Smaller copies of the picture hold thinner alpha; without this the wire is gone
 // a few lengths away.
 wire.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 px=fwidth(vMapUv)*256.;diffuseColor.a*=1.+.55*max(0.,log2(max(px.x,px.y)));}`)}
 wire.customProgramCacheKey=()=>'wire'
 let timber;if(wooden){timber=wooden(0xffffff);timber.vertexColors=true}else timber=mat(0xffffff,{vertexColors:true,roughness:.85})
 o.add(solid(wood.done(),timber),solid(g,wire));return o
}
