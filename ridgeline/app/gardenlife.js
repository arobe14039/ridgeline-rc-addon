// Who lives and works in the vegetable garden: the scarecrow, crows, a mole, a
// toy tractor with its hay wagon, straw bales, glass cloches, a rake and a fork.
// Every builder stands its model on y = 0. Nothing here places anything.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {pumpkin,peel} from './pumpkins.js'
const {sin,cos,PI,abs,max,min,exp,hypot,atan2,floor,round,sqrt,sign}=Math
const V=T.Vector3,TAU=PI*2
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const dice=seed=>()=>(seed=seed*16807%2147483647)/2147483647
const lump=(x,y,z)=>(sin(x*1.7+y*.9+1)*sin(y*1.3-z*1.1)+sin(z*1.9+x*.7+2)*.6+sin(x*4.1-y*3.3+z*2.7)*.25)/1.6
// A smooth line through [x, y] points, read at x.
const through=points=>x=>{
 let i=0;while(i<points.length-2&&x>points[i+1][0])i++
 const [a,p]=points[i],[b,q]=points[i+1],t=clamp((x-a)/(b-a)),o=points[max(0,i-1)],n=points[min(points.length-1,i+2)]
 const m0=(q-o[1])/((b-o[0])||1)*(b-a),m1=(n[1]-p)/((n[0]-a)||1)*(b-a),t2=t*t,t3=t2*t
 return p*(2*t3-3*t2+1)+m0*(t3-2*t2+t)+q*(3*t2-2*t3)+m1*(t3-t2)
}

// ---- Shapes ------------------------------------------------------------------------
// All parts carry the same attributes, so that whatever shares a material can be
// one mesh: place, normal, uv, color and how far the wind moves it.
const shape=(xyz,ix,rgb,uv,sway)=>{
 const g=new T.BufferGeometry(),set=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k))
 set('position',xyz,3);set('uv',uv,2);set('color',rgb,3);set('sway',sway,1);g.setIndex(ix);return g
}
// Corners that share a place share a normal: no seam where a round shape closes.
const soften=g=>{
 g.computeVertexNormals()
 const p=g.attributes.position,n=g.attributes.normal,sum=new Map(),keys=[]
 for(let i=0;i<p.count;i++){
   const k=keys[i]=round(p.getX(i)*2e3)+','+round(p.getY(i)*2e3)+','+round(p.getZ(i)*2e3),s=sum.get(k)
   s?(s[0]+=n.getX(i),s[1]+=n.getY(i),s[2]+=n.getZ(i)):sum.set(k,[n.getX(i),n.getY(i),n.getZ(i)])
 }
 for(let i=0;i<p.count;i++){const s=sum.get(keys[i]),l=hypot(...s)||1;n.setXYZ(i,s[0]/l,s[1]/l,s[2]/l)}
 return g
}
// A net of (nu + 1) x (nv + 1) corners. `at(u, v, P, C, i, j)` sets the place and the
// color of one and may return [uv u, uv v, sway]. `turn` flips it inside out.
const net=(nu,nv,at,turn=false)=>{
 const xyz=[],rgb=[],uv=[],sway=[],ix=[],P=new V(),C=new T.Color()
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   C.setRGB(1,1,1);const [a=.06,b=.5,s=0]=at(i/nu,j/nv,P,C,i,j)??[]
   xyz.push(P.x,P.y,P.z);rgb.push(C.r,C.g,C.b);uv.push(a,b);sway.push(s)
   if(i<nu&&j<nv){const q=j*(nu+1)+i,w=q+nu+1;turn?ix.push(q,w,q+1,w,w+1,q+1):ix.push(q,q+1,w,w,q+1,w+1)}
 }
 return soften(shape(xyz,ix,rgb,uv,sway))
}
// Any three.js shape as a part. `color`: a color or (P, C, N) => sets C.
const part=(g,color=0xffffff,{uv=[.06,.5],sway=0}={})=>{
 const p=g.attributes.position,n=g.attributes.normal,rgb=[],sw=[],P=new V(),N=new V(),C=new T.Color()
 for(let i=0;i<p.count;i++){
   P.fromBufferAttribute(p,i);N.fromBufferAttribute(n,i);typeof color==='function'?color(P,C.setRGB(1,1,1),N):C.set(color)
   rgb.push(C.r,C.g,C.b);sw.push(typeof sway==='function'?sway(P):sway)
 }
 if(!g.index)g.setIndex([...Array(p.count).keys()])
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('sway',new T.Float32BufferAttribute(sw,1))
 if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(rgb.length/3*2,2)).attributes.uv.array.forEach((_,i,a)=>{a[i]=uv[i%2]})
 return g
}
// A round shape along a line. `ring`: list of [how far along 0..1, radius], so that a
// cuff can turn back into itself. `r(t, a)`: factor on the radius. Angle 0 is up
// (or +z for a line that stands).
const limb=(points,ring,{sides=8,color=0xffffff,r,uv,sway,flat=1}={})=>{
 const curve=points.getPointAt?points:new T.CatmullRomCurve3(points.map(p=>new V(...p))),N=120,frames=[],long=curve.getLength(),t0=curve.getTangentAt(0)
 let side=new V(0,abs(t0.y)>.8?0:1,abs(t0.y)>.8?1:0)
 for(let i=0;i<=N;i++){const t=curve.getTangentAt(i/N);side=side.clone().addScaledVector(t,-side.dot(t)).normalize();frames.push([side,t.clone().cross(side)])}
 if(typeof ring==='number'){const n=max(1,round(long/ring/3));ring=Array.from({length:n+1},(_,i)=>[i/n,ring])}
 const one=new T.Color(typeof color==='function'?0xffffff:color),O=new V()
 return net(sides,ring.length-1,(u,v,P,C,i,j)=>{
   const [t,w]=ring[j],a=u*TAU,[s,b]=frames[round(clamp(t)*N)],k=w*(r?r(t,a,j):1)
   curve.getPointAt(clamp(t),O);P.copy(O).addScaledVector(s,cos(a)*k).addScaledVector(b,sin(a)*k*flat)
   C.copy(one);if(typeof color==='function')color(t,a,C,P,j)
   return [uv?(uv[2]??0)+uv[0]*u:.06,uv?uv[1]*t:.5,typeof sway==='function'?sway(P):sway??0]
 })
}
const steps=(n,r,cap=true)=>{const l=Array.from({length:n+1},(_,i)=>[i/n,typeof r==='function'?r(i/n):r]);return cap?[[0,0],[0,l[0][1]],...l,[1,l[n][1]],[1,0]]:l}
// Straw: many thin stalks in one shape, cut off square at the tip.
const thatch=()=>{
 const xyz=[],ix=[],rgb=[],sway=[],A=new V(),D=new V(),S=new V(),B=new V(),C=new T.Color()
 return {
   stalk(from,to,{r=.075,sag=0,color=0xd9b255,dark=.55,move=0}={}){
     A.set(...from);D.set(...to).sub(A);S.set(D.z,.3,-D.x).cross(D).normalize();B.copy(D).normalize().cross(S)
     const base=xyz.length/3
     for(let j=0;j<3;j++)for(let i=0;i<3;i++){
       const t=j/2,a=i/3*TAU+j*.4,k=r*(j===2?.75:1)
       xyz.push(A.x+D.x*t+(S.x*cos(a)+B.x*sin(a))*k,A.y+D.y*t+(S.y*cos(a)+B.y*sin(a))*k+(j===1?-.0:-sag)*t+(j===1?sag*.15:0),A.z+D.z*t+(S.z*cos(a)+B.z*sin(a))*k)
       C.set(color).multiplyScalar(mix(dark,1,min(1,t*1.6))*(i===0?1.08:.9)).toArray(rgb,rgb.length)
       sway.push(typeof move==='function'?move(A.x+D.x*t,A.y+D.y*t,A.z+D.z*t):move)
     }
     for(let j=0;j<2;j++)for(let i=0;i<3;i++){const q=base+j*3+i,n=base+j*3+(i+1)%3;ix.push(q,n,q+3,n,n+3,q+3)}
     ix.push(base+6,base+7,base+8)
   },
   done(){const g=shape(xyz,ix,rgb,new Float32Array(xyz.length/3*2).fill(.06),sway);g.computeVertexNormals();return g}
 }
}
const straws=[0xe2bd62,0xcf9f45,0xf0d58a,0xb98a3c,0xd9b255]
const box=(w,h,d,r=.12)=>{
 // Edges rounded in two steps; the faces between them stay flat.
 const g=new T.BoxGeometry(w,h,d,5,5,5),p=g.attributes.position,n=g.attributes.normal,half=[w/2,h/2,d/2],c=[0,0,0],q=[0,0,0]
 for(let i=0;i<p.count;i++){
   for(let k=0;k<3;k++){const s=round((p.getComponent(i,k)/half[k]+1)*2.5);c[k]=sign(s-2.5)*(half[k]-r);q[k]=s===0?-1:s===5?1:s===1?-.42:s===4?.42:0}
   const l=hypot(...q)||1
   p.setXYZ(i,c[0]+q[0]/l*r,c[1]+q[1]/l*r,c[2]+q[2]/l*r);n.setXYZ(i,q[0]/l,q[1]/l,q[2]/l)
 }
 return g
}
const turned=(profile,sides=20)=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),sides)
const mesh=(list,m,name='')=>{const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=o.receiveShadow=true;o.name=name;return o}

// ---- Scarecrow ---------------------------------------------------------------------------
// The coat as one surface: half its width and depth by height. 0 is the front (+z).
const WIDE=through([[9.5,7.5],[11,7.1],[14,6.1],[17,5.1],[20.4,4.25],[24,4.9],[27.4,5.2],[29.2,4.5],[30.3,3.1],[31,2.1]])
const DEEP=through([[9.5,6.4],[11,6],[14,4.9],[17,4],[20.4,3.3],[24,3.6],[27.4,3.2],[29.2,2.6],[30.3,2.2],[31,1.9]])
const crease=(x,k=.7)=>abs(sin(x))**k
const fold=(a,y)=>{
 // Sharp valleys and round ridges: deep towards the hem, gathered by the rope, and
 // pulled from the armpits down to the buttons.
 const low=ease(20,11,y),w=a*5+1.1*sin(a*2+.6)+.45*sin(y*.4+a),f=crease(w),half=crease(a*11+sin(a*3)*1.4+y*.12)
 const waist=exp(-(((y-20.4)/2)**2)),g=crease(a*14+sin(a*3)+.3*sin(y)),up=ease(19.5,22,y)*ease(30,27.5,y),front=sin(a)
 const p=crease(y*1.15+3.4*abs(front)+.7*sin(a*2.6),.6),q=crease(y*.62-2.6*abs(front)+1.4*sin(a*1.7+1),.6),pull=up*(.35+.65*abs(front))
 return {out:low*(1.15*(f-.6)+.3*(half-.6))+.42*waist*(g-.55)+pull*(.3*(p-.6)+.34*(q-.6)),dark:low*((1-f)*.85+(1-half)*.35)+waist*(1-g)*.6+pull*((1-p)*.6+(1-q)*.6)}
}
const coatAt=(a,y,out,P)=>{const k=fold(a,y).out+out;return P.set(sin(a)*(WIDE(y)+k),y,cos(a)*(DEEP(y)+k))}
// The wind takes the coat below the rope, more the lower it hangs.
const swing=y=>.95*ease(20,9,y)**1.4
const herring=paint=>paint(256,256,(c,w,h)=>{
 c.fillStyle='#f2ecea';c.fillRect(0,0,w,h);c.lineWidth=3.4
 for(let b=0;b<8;b++)for(let i=-6;i<38;i++){
   c.save();c.beginPath();c.rect(b*32,0,32,h);c.clip();c.strokeStyle=i%2?'#a59caa':'#c0b7bf'
   c.beginPath();const y=i*8;b%2?(c.moveTo(b*32,y),c.lineTo(b*32+32,y+32)):(c.moveTo(b*32,y+32),c.lineTo(b*32+32,y));c.stroke();c.restore()
 }
 const r=dice(41);for(let i=0;i<170;i++){c.fillStyle=['#ffd9a0','#fff8e0','#8f86a0','#ffc27c'][i%4];c.fillRect(r()*250,r()*250,2+r()*3,2+r()*2)}
})
// White at the left for plain colors, wood grain in the rest.
const grained=(paint,more)=>paint(256,256,(c,w,h)=>{
 c.fillStyle='#fff';c.fillRect(0,0,w,h);c.save();c.beginPath();c.rect(32,0,224,h);c.clip();c.fillStyle='#e4d8cc';c.fillRect(32,0,224,h)
 const knots=[[90,60],[200,170]],r=dice(33)
 for(let i=0;i<44;i++){
   const x=30+i*5.3+r()*2;c.lineWidth=.8+2.2*r();c.strokeStyle=['#9a8272','#b8a292','#fff6ea','#8a7060'][i%4]+(i%4===2?'':'b0');c.beginPath()
   for(let y=-4;y<=h+4;y+=4){let o=2.5*sin(y/h*TAU+i*.35);for(const [a,b] of knots)o+=(x>a?1:-1)*15*exp(-(((x-a)/20)**2)-((y-b)/24)**2);c.lineTo(x+o,y)}c.stroke()
 }
 for(const [x,y] of knots){c.fillStyle='#7a5c48';c.beginPath();c.ellipse(x,y,6,9,.1,0,7);c.fill();c.strokeStyle='#5a4234';c.lineWidth=2;c.stroke()}
 c.strokeStyle='#54392c';for(const [x,y,l] of [[60,130,70],[150,20,60],[226,40,80]]){c.lineWidth=2.4;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+4,y+l/2,x-1,y+l);c.stroke()}
 c.restore()
 more?.(c)
})
const burlap=paint=>paint(128,128,(c,w,h)=>{
 const r=dice(97);c.fillStyle='#8d7a5c';c.fillRect(0,0,w,h)
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
   const over=(x+y)%2,k=226+floor(r()*29),X=x*8,Y=y*8
   c.fillStyle=`rgb(${k},${k-6},${k-18})`;over?c.fillRect(X-1,Y+1.2,10,5.6):c.fillRect(X+1.2,Y-1,5.6,10)
   c.fillStyle='#fff8';over?c.fillRect(X,Y+2,8,1.6):c.fillRect(X+2,Y,1.6,8)
 }
})
// Wind in the vertex shader. The shadow moves along, or the cloth would shade itself.
const windy=(m,clock)=>{
 const bend=s=>{
   s.uniforms.gust=clock
   s.vertexShader='attribute float sway;uniform float gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {float g=.65+.35*sin(gust*.43);
    transformed+=sway*g*vec3(.55*sin(gust*1.35+position.y*.22+position.z*.12)+.28*sin(gust*3.1+position.y*.5+position.x*.45),
     .22*sin(gust*2.3+position.x*.5),.6*sin(gust*1.1+position.x*.2+position.y*.18)+.42*sin(gust*3.7-position.x*.62+position.y*.3));}`)
 }
 m.onBeforeCompile=bend;m.customProgramCacheKey=()=>'garden wind'
 const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=bend;d.customProgramCacheKey=()=>'garden wind shadow'
 return [m,d]
}
// A round button with a rim, four holes and thread through them. Looks along +z.
const button=(r,color,thread=0xf3e3bd)=>{
 const rim=new T.Color(color),deep=rim.clone().multiplyScalar(.62),q=r*.24
 const list=[part(turned([[0,0],[r*.92,0],[r,r*.1],[r,r*.2],[r*.93,r*.3],[r*.8,r*.31],[r*.72,r*.22],[r*.3,r*.17],[0,r*.17]],28).rotateX(PI/2),(P,C)=>{const d=hypot(P.x,P.y)/r;C.copy(d>.68&&d<.8?deep:rim).multiplyScalar(.93+.12*sin(P.x*5/r+P.y*3/r))})]
 for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]])list.push(part(new T.CircleGeometry(r*.13,10).translate(x*q,y*q,r*.185),0x1d1714))
 for(const k of [-1,1])list.push(limb([[-q,-q*k,r*.16],[0,0,r*(k>0?.36:.3)],[q,q*k,r*.16]],r*.055,{sides:6,color:thread}))
 return list
}
const placed=(list,m)=>list.map(g=>g.applyMatrix4(m))
export function scarecrow({mat,paint}){
 const g=new T.Group(),rnd=dice(5021),clock={value:0},cloth=[],sacks=[],rest=[],P=new V(),Q=new V(),X=new V(),Y=new V(),N=new V(),M=new T.Matrix4()
 const violet=new T.Color(0x75699c),shade=new T.Color(0x332a55),worn=new T.Color(0xa79bc4),orange=0xe0762a,mustard=0xdba63a
 const dye=(C,{out,dark},k=1)=>C.copy(violet).lerp(worn,clamp(out*.55)).lerp(shade,clamp(dark)).multiplyScalar(k)
 const TALL=1.062 // Drawn a little shorter than it stands.
 const S=.25 // One picture of tweed is four units wide.

 // ---- The coat: a sheet that wraps round, laps over in front and gapes below the rope.
 const open=y=>y>19?-.2:mix(-.2,.34,ease(19,10,y)),HEM=a=>10.6+.35*sin(a*2+.7)+.2*sin(a*5)-.5*exp(-(((a-PI)/.8)**2))
 const span=(u,y)=>mix(open(y),TAU-open(y),u),lap=(u,y)=>.3*ease(.9,.99,u)*ease(17,20,y)
 cloth.push(net(96,52,(u,v,P,C,i,j)=>{
   // Rows 0 to 40 are the outside from the top down, the rest is the lining going up.
   const inside=j>41,t=inside?1-(j-42)/10*.55:min(1,j/40),a0=span(u,mix(31,10.6,t)),y=mix(31,HEM(a0),t),a=span(u,y)
   coatAt(a,y,lap(u,y)-(inside?.24:j===41?.12:0),P);if(j===41)P.y-=.07
   inside?C.copy(shade).multiplyScalar(.75):dye(C,fold(a,y),1-.3*ease(29.5,31,y)+.18*ease(11.6,10.7,y))
   return [a*5*S,-y*S,swing(y)]
 },true))
 // Bound edges.
 const binding=(pts,r=.15)=>cloth.push(limb(pts,steps(pts.length*3,r),{sides:6,color:0x453a68,sway:p=>swing(p.y)}))
 for(const u of [0,1])binding(Array.from({length:24},(_,i)=>{const t=i/23,y=mix(u?30.6:15,HEM(span(u,10.6)),t);return coatAt(span(u,y),y,lap(u,y)-.05,P).toArray()}))
 // ---- Sleeves, with a turned cuff and an open end.
 const arm=k=>new T.CatmullRomCurve3([[k*2.6,29,0],[k*6,28.6,.05],[k*10,28.1,.1],[k*14,27.7,0],[k*17,27.6,0]].map(p=>new V(...p)))
 const creases=(t,a)=>{const f=crease(t*12+2.4*cos(a+.5)+.9*sin(a*2+t*5)),h=crease(t*19-1.8*cos(a)+a*1.5,.6),k=.25+.75*max(exp(-(((t-.47)/.16)**2)),exp(-(((t-.06)/.12)**2)),.7*exp(-(((t-.8)/.08)**2)));return {out:((f-.6)*1.3+(h-.6)*.8)*k,dark:((1-f)*.7+(1-h)*.45)*k}}
 const loose=(t,a)=>1+.13*creases(t,a).out*ease(1,.8,t)+.2*max(0,-cos(a))**2*sin(PI*clamp(t))+.03*sin(a*3)
 const arms=[-1,1].map(k=>{
   const c=arm(k),ring=[...Array.from({length:38},(_,i)=>[i/37*.99,mix(2.75,1.9,(i/37)**.8)]),[.995,2],[.87,2.35],[.86,2.45],[.87,2.52],[.93,2.58],[.995,2.62],[1,2.55],[.995,2.42],[.97,1.8],[.8,1.65]]
   cloth.push(limb(c,ring,{sides:26,r:(t,a,j)=>j<38?loose(t,a):1+.03*sin(a*4+k),uv:[4,3.9],sway:p=>.16*ease(4,16,abs(p.x)),
     color:(t,a,C,p,j)=>{j<38?dye(C,creases(t,a),1-.22*max(0,-cos(a))-.35*ease(.8,.86,t)):j>45?C.copy(shade).multiplyScalar(.6):C.set(0x9a8fbd).multiplyScalar(.88+.12*cos(a))}}))
   return c
 })
 const surfaces={body:(a,y,out,P)=>coatAt(a,y,out,P)}
 for(const [name,c,k] of [['left',arms[0],-1],['right',arms[1],1]])surfaces[name]=(a,s,out,P)=>{
   // Angle 0 is up here; `s` runs from 0 to 1 along the arm.
   const t=c.getTangentAt(s),up=new V(0,1,0).addScaledVector(t,-t.y).normalize(),b=t.cross(up),r=mix(2.75,1.9,s**.8)*loose(s,a*k)+out
   return c.getPointAt(s,P).addScaledVector(up,cos(a*k)*r).addScaledVector(b,sin(a*k)*r)
 }
 // Lays something flat on a surface: x and y in units round (a, y).
 const lay=(on,a,y,turn=0)=>{
   const f=surfaces[on],R=on==='body'?(WIDE(y)*cos(a)**2+DEEP(y)*sin(a)**2):2.3,L=on==='body'?1:14.8,O=new V(),A=new V(),B=new V()
   return (x,h,out,P)=>{
     const X=x*cos(turn)-h*sin(turn),Y=x*sin(turn)+h*cos(turn),aa=a+X/R,yy=y+Y/L
     f(aa,yy,0,O);f(aa+.03,yy,0,A).sub(O);f(aa,yy+.2/L,0,B).sub(O);A.cross(B).normalize();if(on==='left')A.negate()
     return P.copy(O).addScaledVector(A,out)
   }
 }
 // A patch with a raised, slightly crooked edge, sewn on with thick thread.
 const patch=(on,a,y,w,h,turn,colors,thread,cells=0)=>{
   const at=lay(on,a,y,turn),n=max(12,round(w/.24)),m=max(12,round(h/.24)),sw=p=>on==='body'?swing(p.y):.16*ease(4,16,abs(p.x)),rag=(x,y)=>.06*sin(x*5+y*3+a*9)
   const c=colors.map(v=>new T.Color(v)),flip=on==='left'
   cloth.push(net(n+2,m+2,(u,v,P,C,i,j)=>{
     const edge=i===0||j===0||i===n+2||j===m+2,x=(clamp((i-1)/n)-.5)*w,z=(clamp((j-1)/m)-.5)*h,corner=1-.05*(abs(x/w*2)*abs(z/h*2))**4
     at(x*corner+rag(z,x),z*corner+rag(x,z),edge?-.15:.22,P)
     const k=cells?(floor((x/w+.5)*cells*.999)%2)+(floor((z/h+.5)*cells*h/w*.999)%2):0
     C.copy(c[min(k,c.length-1)]).multiplyScalar(edge?.6:i===1||j===1||i===n+1||j===m+1?1.12:.94+.1*sin(x*3+z*2))
     return [x*S*1.6,z*S*1.6,sw(P)]
   },flip))
   const around=[[-1,-1,1,0,w],[1,-1,0,1,h],[1,1,-1,0,w],[-1,1,0,-1,h]]
   for(const [sx,sy,dx,dy,l] of around){const k=round(l/.62);for(let i=0;i<k;i++){
     const f=(i+.5)/k*l,x=sx*w/2+dx*f,z=sy*h/2+dy*f,ox=dy*1,oz=-dx*1,j=(rnd()-.5)*.24,s=.24+rnd()*.08
     const a=at(x-ox*s+dx*j,z-oz*s+dy*j,.18,new V()).toArray(),b=at(x,z,.33,new V()).toArray(),e=at(x+ox*s,z+oz*s,.02,new V()).toArray()
     rest.push(limb([a,b,e],[[0,.05],[.2,.075],[.8,.075],[1,.05]],{sides:5,color:thread,sway:sw}))
   }}
 }
 patch('body',.62,15.4,3.6,3.3,.1,[orange,0xc8571c,0xa8431a],0xf6e6bf,6)
 patch('body',-.75,13.2,2.9,2.5,-.16,[mustard],0x7a2f1c)
 patch('body',2.5,16.2,3.7,4,.12,[mustard,0xc58f2c,0xa67424],0xf3e3bd,5)
 patch('body',-2.35,13.4,3.1,2.8,-.1,[orange],0xf6e6bf)
 patch('body',-2.9,24.6,3.2,3,.08,[0xb5482f,0xc9603a,0xe0a060],0xf3e3bd,6)
 patch('right',1.5,.56,2.9,2.4,.12,[mustard],0x7a2f1c)
 patch('left',1.9,.5,2.7,2.6,-.1,[orange,0xc8571c,0xa8431a],0xf6e6bf,6)
 patch('left',-1.7,.62,2.6,2.3,.1,[mustard],0x7a2f1c)
 patch('right',-1.6,.45,2.6,2.6,-.1,[orange],0xf6e6bf)
 // Lapels and a breast pocket of the same cloth, a shade lighter.
 const panel=(on,a,y,turn,outline,rows,lift,tone,cols=8)=>{
   const at=lay(on,a,y,turn)
   cloth.push(net(cols+2,rows,(u,v,P,C,i,j)=>{
     const [l,r,h]=outline(v),edge=i===0||i===cols+2,x=mix(l,r,clamp((i-1)/cols)),end=j===0||j===rows
     at(x,h,edge||end?0:lift+.05*sin(PI*clamp((i-1)/cols)),P);C.set(tone).multiplyScalar(edge||end?.55:i===1||i===cols+1?1.15:.95);return [x*S,h*S,0]
   },true))
 }
 for(const k of [-1,1])panel('body',k*.12,27,0,v=>{const h=3.4-v*6.2,out=v<.34?mix(1.5,2.75,v/.34):v<.4?mix(2.75,2.1,(v-.34)/.06):mix(2.1,.12,(v-.4)/.6),a=k*.1,b=k*out;return [min(a,b),max(a,b),h]},22,.34,0x8a7eb0)
 panel('body',.78,25.1,0,v=>[-1.05,1.05,.75-v*2.2],12,.2,0x7d71a6);panel('body',.78,25.7,0,v=>[-1.2,1.2,.45-v*.85],6,.36,0x978bbd)
 // Two buttons above the rope and one lost, with its thread still there.
 for(const [y,c] of [[23.4,0xe0762a],[21.9,0xe0762a]]){coatAt(.03,y,.42,P);rest.push(...placed(button(.52,c),M.makeRotationX(-.06).setPosition(P.x,P.y,P.z)))}
 // ---- The rope round the waist, twisted from two strands, with a knot and loose ends.
 const twine=(pts,r,turns,close=false)=>rest.push(limb(new T.CatmullRomCurve3(pts.map(p=>new V(...p)),close),steps(round(turns*6),r,!close),{sides:7,r:(t,a)=>1+.24*cos(2*(a-t*turns*PI)),sway:p=>swing(p.y),
   color:(t,a,C)=>C.set(0xd9b878).multiplyScalar(.66+.38*(.5+.5*cos(2*(a-t*turns*PI))))}))
 twine(Array.from({length:40},(_,i)=>{const a=i/40*TAU;return coatAt(a,20.4+.12*sin(a*3),.24+.34*exp(-((min(a,TAU-a)/.3)**2)),P).toArray()}),.33,46,true)
 const K=coatAt(-.5,20.3,.55,new V())
 {const at=(x,y,z)=>[K.x+x,K.y+y,K.z+z]
  twine([at(-.6,.1,-.05),at(-.35,.55,.3),at(.35,.45,.45),at(.6,-.15,.3),at(.1,-.5,.42),at(-.4,-.1,.5),at(-.1,.35,.6)],.3,9)
  twine([at(.1,-.1,.2),at(.25,-1.2,.55),at(.5,-2.6,.75),at(.55,-3.9,.9)],.27,9);twine([at(-.1,-.1,.2),at(-.5,-1,.5),at(-.75,-2.1,.65)],.27,6)}
 const hair=thatch();for(const [x,y,z] of [[.55,-3.9,.9],[-.75,-2.1,.65]])for(let i=0;i<14;i++){const a=i*2.4,r=.1+.13*(i%3)/2;hair.stalk([K.x+x+cos(a)*r,K.y+y+.1,K.z+z+sin(a)*r],[K.x+x+cos(a)*r*2.8,K.y+y-.9-.3*rnd(),K.z+z+sin(a)*r*2.8],{r:.05,color:0xd9b878,move:(x,y)=>swing(y)})}
 // ---- Poles: peeled wood with grain, cracks and a few knots.
 const wood=(a,b,r,sides,rows,seed,on=0)=>{
   const knots=[[.17,1.2],[.31,4.1],[.62,2.4]],pale=new T.Color(0xc99a68),dark=new T.Color(0x8a5c3a),l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   const grain=(t,q)=>{let d=0;for(const [h,s] of knots){const x=atan2(sin(q-s),cos(q-s))*r,y=(t-h)*l;d=max(d,exp(-(x*x*3+y*y*.8)*1.6))}const w=q*7+2.5*sin(t*l*.23+seed)+d*4;return {k:.5+.5*sin(w)*cos(q*3+t*l*.11),d,crack:exp(-((atan2(sin(q-2-.2*sin(t*9)),cos(q-2-.2*sin(t*9)))/.07)**2))*ease(.02,.1,t)*ease(.6,.4,t)}}
   rest.push(limb([a,b],[[0,0],...Array.from({length:rows+1},(_,i)=>[i/rows,r*(1.03-.1*i/rows)]),[1,r*.8],[1,0]],{sides,uv:[.86,l/9,.13],r:(t,q)=>{const n=grain(t,q);return 1+.035*n.k+.09*n.d-.16*n.crack+.03*sin(q*2+t*7)},
     color:(t,q,C,p,j)=>{const n=grain(t,q);C.copy(pale).lerp(dark,clamp(.75*(1-n.k)*.8+n.d*.6+n.crack));if(j>rows+1)C.set(0xd9b07a);C.lerp(new T.Color(0x4a3222),on*ease(1.6,0,p.y))}}))
 }
 wood([0,-4,0],[0,31,0],.86,30,34,1,.8)
 wood([-19.4,27.4,0],[19.4,27.4,0],.62,14,20,2)
 // The soil it was driven into, and what fell down.
 const heap=thatch()
 rest.push(net(28,6,(u,v,P,C)=>{const a=-u*TAU,r=v*(1.9+.35*sin(a*3)+.2*sin(a*7));P.set(cos(a)*r,.42*(1-v*v)+.05*sin(a*5+v*9)-.05,sin(a)*r);C.set(0x7a4a30).multiplyScalar(.72+.36*(.5+.5*sin(a*8+v*11)))}))
 for(let i=0;i<9;i++){const a=i*2.4,r=1.2+.9*rnd();rest.push(part(new T.IcosahedronGeometry(.13+.12*rnd(),1).scale(1,.7,1).translate(cos(a)*r,.1,sin(a)*r),0x7e4c32))}
 for(let i=0;i<16;i++){const a=rnd()*TAU,r=1.2+3*rnd(),b=rnd()*TAU,l=.8+rnd();heap.stalk([cos(a)*r,.1,sin(a)*r],[cos(a)*r+cos(b)*l,.08+.1*rnd(),sin(a)*r+sin(b)*l],{color:straws[i%5],dark:.9,r:.06})}
 // ---- Straw out of the cuffs, the hem and the collar, round a core that closes the view.
 const st=thatch(),core=(pts,ring,sides,sw)=>rest.push(limb(pts,ring,{sides,r:(t,a)=>1+.1*sin(a*7+t*3),sway:sw,color:(t,a,C)=>C.set(0xa8762c).multiplyScalar(.3+.3*(.5+.5*sin(a*sides/3+t*2)))}))
 for(const k of [-1,1]){
   core([[k*14,27.7,0],[k*18.6,27.2,0]],[[0,1.6],[.5,1.65],[.8,1.25],[1,.7]],21,.1)
   for(let i=0;i<190;i++){const a=i*2.4,r=1.75*sqrt((i+1)/190),l=2.4+rnd()*1.9-r*.35;st.stalk([k*16,27.6+cos(a)*r,sin(a)*r],[k*(16.4+l),27.6+cos(a)*r*1.5,sin(a)*r*1.65],{sag:.35+.9*rnd(),color:straws[i%5],r:.045+.035*rnd(),move:.25})}
 }
 core([[0,16.5,0],[0,10.6,0]],[[0,2.6],[.3,3.3],[.6,3.4],[.85,2.2],[1,.8]],30,p=>swing(p.y)*.7)
 for(let i=0;i<620;i++){
   const a=i*2.39996,r=.18+.62*sqrt((i+1)/620),W=WIDE(12),D=DEEP(12),y=12.2-1.1*r+rnd()*.9,l=(1.2+1.9*rnd())*(1.15-.35*r),o=(rnd()-.35)*1.1,z=(rnd()-.5)*.9
   st.stalk([sin(a)*W*r,y+1.2,cos(a)*D*r],[sin(a)*(W*r+o)+cos(a)*z,max(9.15,y-l),cos(a)*(D*r+o)-sin(a)*z],{color:straws[i%5],r:.045+.035*rnd(),dark:.42,move:(x,y)=>swing(y)*.9})
 }
 // Where the coat gapes.
 for(let i=0;i<110;i++){const x=(rnd()*2-1)*.62,y=17.6-3.4*rnd()-abs(x)*2,z=3.1+.5*rnd();st.stalk([x*3.4,y,z],[x*4.6+(rnd()-.5)*.8,y-2.6-1.6*rnd(),z+.7+.6*rnd()],{color:straws[i%5],r:.045+.035*rnd(),dark:.5,move:(x,y)=>swing(y)*.8})}
 for(let i=0;i<110;i++){const a=.95+(i*.618%1)*4.4,l=1.2+rnd()*1.1;st.stalk([sin(a)*1.9,30.4,cos(a)*1.7],[sin(a)*(2.4+l),30.7+l*.75*rnd(),cos(a)*(2.2+l)],{sag:.5*rnd(),color:straws[i%5],r:.055})}
 // A little comes out of the breast pocket and between the buttons.
 {const at=lay('body',.78,26,0);for(let i=0;i<13;i++){const x=-.8+i*.13,a=at(x,-.3,.12,P).toArray(),b=at(x*1.6,.7+rnd()*.7,.45+.3*rnd(),P).toArray();st.stalk(a,b,{color:straws[i%5],r:.07})}}

 // ---- The head: a stuffed sack, tied at the neck, with a sewn-up seam.
 const HY=through([[30.7,1.75],[31.3,1.45],[32,2.35],[33.2,3.55],[35,4.05],[37,3.85],[38.6,3.3],[40,1.8],[40.6,0]])
 const headAt=(a,y,out,P)=>{
   const q=abs(sin(a*7+.6*sin(a*2)))**.7,tied=ease(33.4,31.4,y),r=HY(y)*(1+.075*lump(sin(a)*2,y*.5,cos(a)*2))+tied*.32*(q-.5)+out
   return P.set(sin(a)*r*1.04,y+.12*sin(a*2)*ease(32,35,y),cos(a)*r*.96)
 }
 const seam=y=>1.42+.05*sin(y*1.1),jute=new T.Color(0xd8b684),brown=new T.Color(0x8a6238)
 sacks.push(net(64,48,(u,v,P,C)=>{
   const a=atan2(sin(u*TAU+1.42-PI),cos(u*TAU+1.42-PI)),y=mix(40.6,30.7,v),d=(atan2(sin(a-seam(y)),cos(a-seam(y))))*HY(y),near=exp(-((d/.17)**2)),lip=exp(-(((abs(d)-.34)/.17)**2))
   const m=y-33.5-.95*(a/.8)**2,mouth=(abs(a)<1?ease(1,.8,abs(a)):0),hang=mouth*exp(-(((m+.2)/.16)**2)),roll=mouth*exp(-(((m-.12)/.24)**2))
   headAt(a,y,.1*lip-.16*near+.12*roll-.1*hang,P)
   const q=abs(sin(a*7+.6*sin(a*2)))**.7;C.copy(jute).lerp(brown,clamp(ease(33.6,31.2,y)*(1.15-q)+.75*near+.6*hang+.3*ease(37.2,38.4,y))).multiplyScalar(1+.09*lump(P.x,P.y,P.z))
   return [a*4*.5,y*.5]
 },true))
 const face=(a,y,x,h,out,P)=>headAt(a+x/HY(y),y+h,out,P)
 for(let i=0;i<8;i++){const y=33+i*.72,a=seam(y);const p=[[-.42,-.12,-.03],[0,.02,.2],[.42,.16,-.03]].map(([x,h,o])=>face(a,y,x,h,o,P).toArray());rest.push(limb(p,[[0,.05],[.15,.085],[.85,.085],[1,.05]],{sides:6,color:0x7a4a2c}))}
 function sacksew(a,b,y,z){rest.push(limb([headAt(a,y,-.02,P).toArray(),headAt((a+b)/2,(y+z)/2,.1,P).toArray(),headAt(b,z,-.02,P).toArray()],[[0,.04],[.2,.07],[.8,.07],[1,.04]],{sides:5,color:0x7a4a2c}))}
 // Two buttons that never matched.
 for(const [a,y,r,c,th] of [[-.44,35.75,.84,0x3f6da6,0xf3e3bd],[.42,35.85,.68,0xd8913a,0x7a3322]]){
   face(a,y,0,0,.02,P);N.set(sin(a),.06,cos(a)).normalize();Q.copy(P).add(N);M.lookAt(Q,P,Y.set(0,1,0)).multiply(new T.Matrix4().makeRotationZ(a>0?.5:.12)).setPosition(P);rest.push(...placed(button(r,c,th),M))
 }
 // The mouth of the sack, folded over and sewn shut: it hangs in a soft curve.
 const sewn=a=>33.5+.95*(a/.8)**2
 for(let i=0;i<11;i++){const a=(i/10*2-1)*.72,b=a+.075,y=sewn(a);sacksew(a,b,y,sewn(b))}
 surfaces.head=(a,y,out,P)=>headAt(a,y,out,P)
 {const f=surfaces.body;surfaces.body=headAt;patch('body',-1.25,34.4,1.7,1.6,.2,[0xb5482f,0xc9603a,0xe0a060],0xf3e3bd,5);surfaces.body=f}

 // ---- The scarf: two rounds and an end that blows out to the side.
 const stripe=(t,n)=>{const k=(t*n)%1;return k<.62?0xb8432f:k<.72?0xf0dfba:k<.88?0xdba63a:0xf0dfba},knit=(C,a,k)=>C.multiplyScalar(.74+.3*abs(cos(a*k)))
 for(const [y,R,r,tip] of [[30.65,2.6,.92,.09],[31.6,2.15,.8,-.12]])
   cloth.push(limb(new T.CatmullRomCurve3(Array.from({length:14},(_,i)=>{const a=i/14*TAU;return new V(sin(a)*R*1.12,y+tip*3*cos(a+.6)+.1*sin(a*3),cos(a)*R)}),true),steps(56,r,false),{sides:16,r:(t,a)=>1+.09*sin(t*60+2*sin(a))+.05*cos(a*11),uv:[1.4,5],color:(t,a,C)=>knit(C.set(stripe(t,7)),a,5.5)}))
 const tail=(pts,w,seed)=>{
   const c=new T.CatmullRomCurve3(pts.map(p=>new V(...p))),n=44,long=c.getLength(),blow=p=>1.5*ease(2,13,hypot(p.x-pts[0][0],p.y-pts[0][1])),O=new V(),R=new V(),U=new V()
   const place=(t,a,P)=>{c.getPointAt(t,O);c.getTangentAt(t,R);U.set(-R.y,R.x,0).normalize();N.crossVectors(R,U);const k=w*(.62+.38*ease(0,.25,t)),x=cos(a),z=sign(sin(a))*abs(sin(a))**.6;return P.copy(O).addScaledVector(U,x*k).addScaledVector(N,z*.2+.42*sin(x*2.6+t*8+seed)*ease(0,.3,t)+.05*z*cos(x*k*9))}
   cloth.push(net(20,n+2,(u,v,P,C,i,j)=>{const t=clamp((j-1)/n),end=j===0||j===n+2;place(t,u*TAU,P);if(end)c.getPointAt(t,P);knit(C.set(stripe(t,long/3.6)),cos(u*TAU)*w*4.5,1);return [cos(u*TAU)*w*.5,t*long*.5,blow(P)]}))
   for(let i=0;i<13;i++){const x=(i/12*2-1)*.95,a=place(1,Math.acos(x),new V()),d=c.getTangentAt(1);st.stalk(a.toArray(),[a.x+d.x*1.3,a.y+d.y*1.3-.25*rnd(),a.z+d.z*1.3+.2*(rnd()-.5)],{r:.12,color:i%2?0xf0dfba:0xb8432f,dark:.9,move:blow(a)})}
 }
 tail([[1.6,30.6,2.6],[3.6,30.7,3.9],[7,29.6,4.8],[10.5,29.9,4.9],[14.5,28.8,5.4]],1.35,0)
 tail([[.9,30.4,2.9],[1.6,28.6,4.3],[2.4,26.4,4.6],[2.9,24.2,4.7]],1.15,2)

 // ---- A straw hat, plaited in rounds, with a ribbon and a sunflower.
 const hat=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.1,0,-.09)).setPosition(0,38.05,-.1),brim=(a,r)=>.55*sin(a*2+.8)*((r-3.6)/4.6)**2+.25*sin(a*3)*((r-3.6)/4.6)**2-.35*((r-3.6)/4.6)
 const line=[];for(let i=0;i<=18;i++)line.push([mix(3.5,8.1,i/18),-.14]);for(let i=0;i<=18;i++)line.push([mix(8.2,3.95,i/18),.14])
 for(let i=1;i<=16;i++){const t=i/16;line.push([3.95-.55*t-.35*t**6,.14+4.5*t])}for(let i=1;i<=7;i++){const t=i/7;line.push([mix(3,0,t),4.72+.35*sin(t*PI*.6)-.75*ease(.35,1,t)])}
 const straw=new T.Color(0xe6c679),crust=new T.Color(0xa87a36)
 rest.push(net(60,line.length-1,(u,v,P,C,i,j)=>{
   const a=u*TAU,[r,y]=line[j],k=j%2,plait=(i+(j>>1))%2,flat=j<38,ridge=k?.07:-.05,w=max(3.5,r)
   P.set(sin(a)*(r+(flat?0:ridge)),y+(flat?brim(a,w)+(j<19?-ridge:ridge):0)+(!flat?brim(a,3.95)*max(0,1-(y-.14)/2):0),cos(a)*(r+(flat?0:ridge)))
   C.copy(straw).lerp(crust,(k?0:.55)+(plait?.16:0)).multiplyScalar(j<19?.86:1)
 },true).applyMatrix4(hat))
 for(let i=0;i<54;i++){const a=i/54*TAU+rnd()*.1,l=.35+.75*rnd()**2,y=brim(a,8.1);st.stalk(P.set(sin(a)*7.9,y,cos(a)*7.9).applyMatrix4(hat).toArray(),P.set(sin(a+.09*(rnd()-.5))*(8.15+l),y+.3*(rnd()-.5),cos(a)*(8.15+l)).applyMatrix4(hat).toArray(),{r:.06,color:straws[i%5],dark:.9})}
 // Straw hair under the brim.
 for(let i=0;i<70;i++){const a=.95+i/69*(TAU-1.9),l=1.1+1.9*rnd();st.stalk(headAt(a,38.1,.1,P).toArray(),headAt(a+.14*(rnd()-.5),38.1-l,.35+.5*rnd(),P).toArray(),{r:.085,color:straws[i%5],dark:.6})}
 cloth.push(net(56,5,(u,v,P,C,i,j)=>{const a=u*TAU,y=[.1,.2,.65,1.2,1.62,1.7][j]+.05*sin(a*4),o=[0,.16,.2,.2,.16,0][j];P.set(sin(a)*(3.95-.07*y+o),y+brim(a,3.95)*max(0,1-y/2),cos(a)*(3.95-.07*y+o));C.set(0xd96a24).multiplyScalar(j===0||j===5?.7:1);return [a*4*S,y*S]}).applyMatrix4(hat))
 rest.push(...placed(bloom(2.5,rnd),new T.Matrix4().makeRotationFromEuler(new T.Euler(-.12,.62,.2,'YXZ')).setPosition(2.35,40.9,3.65)))
 rest.push(...[[-.1,.9],[2.6,.8]].map(([a,k])=>net(6,8,(u,v,P,C)=>{const w=sin(PI*v**.8)*.75*k*(1-.2*v),x=(u*2-1)*w;P.set(cos(a)*(1.4+v*2.1*k)-sin(a)*x,sin(a)*(1.4+v*2.1*k)+cos(a)*x,-.15+.3*abs(u*2-1)-.35*v*v);C.set(0x3d7a35).lerp(new T.Color(0x8fb84a),u===.5?.7:.12)}).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(-.12,.62,.2,'YXZ')).setPosition(2.35,40.9,3.55))))
 rest.push(st.done(),hair.done(),heap.done())

 const add=(list,m,name)=>{const [skin,dark]=windy(m,clock),o=mesh(list,skin,name);o.geometry.scale(1,TALL,1);o.customDepthMaterial=dark;g.add(o)}
 add(cloth,mat(0xffffff,{vertexColors:true,map:herring(paint),roughness:.95}),'coat')
 add(sacks,mat(0xffffff,{vertexColors:true,map:burlap(paint),roughness:.95}),'sack')
 add(rest,mat(0xffffff,{vertexColors:true,map:grained(paint),side:T.DoubleSide,roughness:.72}),'straw')
 g.update=g.userData.update=t=>{clock.value=t}
 return g
}
// A sunflower's head of radius r that looks along +z: two rows of pointed petals
// round a disc of seeds set in spirals.
function bloom(r,rnd){
 const list=[],gold=new T.Color(0xffc531),amber=new T.Color(0xd9761a)
 for(const [n,k,z,tilt] of [[15,1,-.05,.1],[14,.86,.12,.3]])for(let i=0;i<n;i++){
   const a=(i+(k<1?.5:0))/n*TAU+.12*(rnd()-.5),l=r*k*(.94+.12*rnd()),c=cos(a),s=sin(a)
   list.push(net(4,6,(u,v,P,C)=>{const w=.2*r*sin(PI*min(1,.12+v*.88)**.75),x=(u*2-1)*w,d=r*.36+(l-r*.36)*v,h=z+tilt*v*l*.4-.35*v*v*l*.3+.1*r*abs(u*2-1)*(1-v);P.set(c*d-s*x,s*d+c*x,h);C.copy(amber).lerp(gold,ease(0,.55,v)).multiplyScalar(u===.5?.86:1)}))
 }
 list.push(part(new T.SphereGeometry(r*.44,24,10,0,TAU,0,PI/2).rotateX(PI/2).scale(1,1,.5),(P,C)=>C.set(0x5a3018).lerp(new T.Color(0x2e1a10),ease(.32,.1,hypot(P.x,P.y)/r))))
 for(let i=0;i<90;i++){const a=i*2.39996,d=r*.43*sqrt((i+.5)/90),z=r*.22*sqrt(max(0,1-(d/(r*.44))**2));list.push(part(new T.TetrahedronGeometry(.038*r).translate(cos(a)*d,sin(a)*d,z+.02*r),i>55?0xc07a2c:0x6d4022))}
 return list
}

// ---- Crows -------------------------------------------------------------------------------
// They sit where `list` says, look about and hop. A car that comes near sends them up:
// they circle the center above 45 and come back once it is quiet.
const ink=new T.Color(0x14151d),sheen=new T.Color(0x38406e),soot=new T.Color(0x08080c)
// One feather along +x from the origin: a vane that arches over its quill, dark at
// the root, with a light edge.
const feather=(l,w,{tip=.35,arch=.16,rows=5,cols=4,pale=1}={})=>net(cols,rows,(u,v,P,C)=>{
 const k=u*2-1,s=w*ease(-.25,.3,v)*sqrt(max(0,1-ease(1-tip,1,v)**2.2)+.004)
 P.set(v*l,-arch*k*k*w*1.6+.03*(1-abs(k)),k*s);C.copy(ink).lerp(sheen,pale*(ease(.45,1,abs(k))*.6+ease(.75,1,v)*.45+.08)).multiplyScalar(.45+.55*ease(0,.35,v))
})
// Small feathers that lie like roof tiles: a lip at the end of each row, and every
// other row half a feather on.
const scales=(t,a,rows,round)=>{const y=t*rows,j=floor(y),q=(a/TAU*round+(j%2)*.5)%1,arc=1-(2*q-1)**2,f=clamp(y-j+.55*(arc-1)+.3);return {out:f,dark:1-f}}
function crowBody(){
 const list=[],M=new T.Matrix4(),at=(g,x,y,z,yaw=0,pitch=0,roll=0)=>list.push(g.applyMatrix4(M.makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')).setPosition(x,y,z)))
 // From the root of the tail up to the neck.
 const line=[[0,3.95,-3.5],[0,4.3,-1.9],[0,4.8,-.2],[0,5.65,1.2],[0,6.75,2.1]],girth=through([[0,.3],[.1,.8],[.25,1.32],[.42,1.62],[.58,1.62],[.74,1.34],[.88,1.12],[1,1.02]])
 list.push(limb(line,[[0,0],...Array.from({length:30},(_,i)=>[i/29,girth(i/29)]),[1,0]],{sides:26,flat:.93,r:(t,a)=>1+.05*(scales(1-t,a,13,13).out-.5),
   color:(t,a,C)=>{const back=cos(a),e=scales(1-t,a,13,13);C.copy(ink).lerp(sheen,clamp(e.out**3*(.3+.4*max(0,back)))).lerp(soot,.55*e.dark+.3*max(0,-back))}}))
 const flat=(g,x,y,z,yaw,roll,dip)=>list.push(g.applyMatrix4(M.makeRotationFromEuler(new T.Euler(roll,yaw,dip,'YZX')).setPosition(x,y,z)))
 // Folded wings: a smooth shoulder, coverts in rows and long quills that cross over
 // the root of the tail.
 for(const k of [-1,1]){
   const over=(t,h)=>{const z=mix(1.75,-2.6,t),w=mix(1.38,.62,t**1.5)*sqrt(max(.05,1-(h*.62)**2));return [k*(w+.3-.1*t),mix(5.85,4.35,t)+h*mix(1.15,.55,t),z]}
   list.push(net(8,10,(u,v,P,C)=>{const [x,y,z]=over(v*.95,u*2-1),e=(1-(2*u-1)**4)*sin(PI*min(1,.16+v*.9))**.5;P.set(x-k*.55*(1-e),y,z);C.copy(ink).lerp(sheen,.1)},k<0))
   for(let r=0;r<4;r++)for(let i=0;i<5;i++){
     const h=.86-i*.42-(r%2)*.18,t=.06+r*.15+.02*i,[x,y,z]=over(t,h),l=[1.05,1.25,1.6,2][r]
     flat(feather(l,.42+.03*r,{tip:.6,rows:4,arch:.2}),x+k*(.06+.03*(3-r)),y,z,PI/2+k*.1,k*(1.25-.6*h),-.36)
   }
   for(let i=0;i<7;i++){const [x,y,z]=over(.4+.02*i,.75-i*.26);flat(feather(4.3-.36*i,.36,{tip:.4,arch:.2}),x+k*(.02+.02*i),y,z,PI/2+k*(.17-.012*i),k*(.75+.09*i),-.25-.02*i)}
 }
 // A wedge of a tail: the middle feathers are longest.
 for(let i=-4;i<=4;i++)at(feather(3.2-.14*abs(i)-.035*i*i,.4,{tip:.3}),i*.13,3.98-.055*abs(i),-2.35,PI/2-i*.07,0,-.2)
 // Feathered thighs with a ragged end.
 for(const k of [-1,1]){
   list.push(limb([[k*.7,4.6,.1],[k*.78,3.7,.05],[k*.78,2.75,-.12]],[[0,.75],[.25,.8],[.5,.68],[.8,.42],[1,.24]],{sides:14,r:(t,a,j)=>1+.07*cos(a*7+j*PI),color:(t,a,C,p,j)=>C.copy(ink).lerp(sheen,.12+.2*max(0,cos(a*7+j*PI)))}))
   for(let i=0;i<7;i++){const a=i/7*TAU;at(feather(.8,.15,{tip:.8,rows:3,cols:2,pale:.5}),k*.78+.33*cos(a),3.12,.33*sin(a)-.05,-a,0,-1.62)}
 }
 return mergeGeometries(list)
}
function crowHead(){
 // The origin is where head and neck turn.
 const list=[],horn=new T.Color(0x1c1d24),shine=new T.Color(0x5b6078)
 list.push(net(26,18,(u,v,P,C)=>{
   const a=u*TAU,t=v*PI,s=sin(t),c=cos(t),front=max(0,cos(a)),e=scales(v,a,8,12)
   // A flat crown that runs down into the beak, full cheeks.
   P.set(sin(a)*s*(.93-.16*front*s),.5+c*(c>0?.8:1.05)-.1*front*s,cos(a)*s*(1.05+.33*front)+.12).multiplyScalar(1+.025*(e.out-.5))
   C.copy(ink).lerp(sheen,clamp(e.out**3*(.12+.4*max(0,c)))).lerp(soot,.4*e.dark+.6*exp(-((abs(P.x)-.75)**2+(P.y-.6)**2+(P.z-.85)**2)/.07))
 },true))
 // The neck goes over into the body; the throat is shaggy.
 list.push(limb([[0,.75,.1],[0,-.1,-.2],[0,-.95,-.75]],[[0,.55],[.18,.86],[.35,1],[.6,1.08],[1,1.02]],{sides:22,r:(t,a)=>1+.045*(scales(t,a,4,11).out-.5),color:(t,a,C)=>{const e=scales(t,a,4,11);C.copy(ink).lerp(sheen,e.out**3*.45*ease(.15,.4,t)).lerp(soot,.45*e.dark)}}))
 for(let r=0;r<3;r++)for(let i=0;i<7;i++){const a=(i/6-.5)*2+(r%2)*.16;list.push(feather(.62,.15,{tip:.85,rows:3,cols:2,pale:.45}).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(0,a-PI/2,-1.62-.1*r,'YXZ')).setPosition(sin(a)*(.93+.02*r),.05-.36*r,cos(a)*(.98)+.08-.13*r)))}
 // The beak: deep at the root, its ridge curved, a line where it opens.
 for(const top of [1,-1])list.push(net(12,8,(u,v,P,C)=>{
   const a=u*TAU,w=.4*(1-v)**.7+.012,y=sin(a),h=(top>0?.5:.3)*(1-v**1.8)+.015,l=top>0?2.05:1.85
   P.set(cos(a)*w*(top>0?1:.86),.34+(top>0?max(-.04,y*h):min(0,y*h))-(top>0?.24*v**2.2:.2*v**2),1.12+v*l);C.copy(horn).lerp(shine,top>0?ease(.6,1,y)*.75:.1).multiplyScalar(y*top<.1?.35:1)
 },true))
 for(let i=0;i<9;i++){const a=(i/8-.5)*2.5;list.push(feather(.8,.1,{tip:.8,rows:3,cols:2}).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(0,-PI/2-sin(a)*.12,-.2*cos(a),'YXZ')).setPosition(sin(a)*.42,.36+.5*cos(a),1.02)))}
 for(const k of [-1,1]){
   const E=[k*.735,.62,.93];list.push(part(new T.SphereGeometry(.165,12,9).translate(...E),(P,C)=>C.set(hypot(P.x-E[0]-k*.15,P.y-E[1],P.z-E[2]-.05)<.1?0x070505:0x3a2316)))
   list.push(part(new T.SphereGeometry(.035,6,5).translate(E[0]+k*.13,E[1]+.075,E[2]+.07),0xfff0d8))
 }
 return mergeGeometries(list)
}
// The right wing (+x), spread: an arm with rows of coverts and fingered quills.
function crowWing(k){
 const list=[],M=new T.Matrix4(),at=(g,x,y,z,yaw)=>list.push(g.applyMatrix4(M.makeRotationY(yaw).setPosition(x,y,z)))
 list.push(limb([[-.3,0,.1],[1.6,.12,.75],[3.4,.12,.45],[5.6,0,-.1]],[[0,.42],[.25,.46],[.5,.36],[.8,.2],[1,.04]],{sides:9,flat:.5,color:(t,a,C)=>C.copy(ink).lerp(sheen,.2+.2*cos(a*3+t*30))}))
 for(let i=0;i<8;i++)at(feather(3.1+.05*i,.5,{tip:.3}),.2+i*.46,-.04-.012*i,.45+.12*sin(i*.5),PI/2-.05*i)
 for(let i=0;i<8;i++){const f=i/7;at(feather(3.5+1.6*sin(f*2.2+.35),.42,{tip:.45}),3.5+f*1.9,-.12+.02*i,.35-.4*f,mix(PI/2-.35,.12,f))}
 for(let r=0;r<2;r++)for(let i=0;i<9;i++)at(feather(1.5-.3*r,.42,{tip:.6,rows:4}),.1+i*.56,.1+.07*r,.55+.18*sin(i*.45),PI/2-.07*i)
 const g=mergeGeometries(list)
 if(k<0){g.scale(-1,1,1);const I=g.index;for(let i=0;i<I.count;i+=3){const a=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,a)}}
 return g
}
function crowLegs(){
 const list=[],leg=new T.Color(0x23242c),pale=new T.Color(0x555a70),scaly=(t,a,C)=>C.copy(leg).lerp(pale,.5*(.5+.5*sin(t*40))*max(0,cos(a)))
 for(const k of [-1,1]){
   const x=k*.78
   list.push(limb([[x*.9,3.6,.1],[x,2.2,-.35],[x,.28,.12]],[[0,.3],[.3,.2],[.4,.21],[.6,.15],[.95,.15],[1,.19]],{sides:8,color:scaly}))
   for(const [a,l] of [[0,1.45],[k*.5,1.25],[-k*.42,1.3],[PI,.95]]){
     const s=sin(a),c=cos(a),p=(d,y)=>[x+s*d,y,.12+c*d]
     list.push(limb([p(0,.24),p(l*.35,.27),p(l*.8,.13),p(l,.15)],[[0,.16],[.25,.13],[.4,.16],[.65,.11],[.8,.14],[1,.09]],{sides:6,color:scaly}))
     list.push(limb([p(l*.95,.17),p(l*1.18,.17),p(l*1.32,.02)],[[0,.085],[.5,.06],[1,.008]],{sides:6,color:0x0e0e12}))
   }
 }
 return mergeGeometries(list)
}
const NONE=[]
export function crows({mat,list,center}){
 const g=new T.Group(),n=min(5,list.length),glossy=mat(0xffffff,{vertexColors:true,roughness:.36,side:T.DoubleSide})
 // Black feathers still show their shape against the sky: blue light runs along the edges.
 glossy.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float rim=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3(.045,.058,.115)*rim*rim*rim;}')}
 glossy.customProgramCacheKey=()=>'crow'
 const flock=['body','head','wing left','wing right','legs'].map((name,i)=>{
   const o=new T.InstancedMesh([crowBody,crowHead,()=>crowWing(-1),()=>crowWing(1),crowLegs][i](),glossy,n);o.name='crow '+name;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o
 })
 const [body,heads,left,right,legs]=flock,c=center??{x:0,y:0,z:0},C0=Array.isArray(c)?{x:c[0],z:c[c.length-1]}:c
 const HIGH=48,ROUND=30,RISE=3.6,FALL=4.2
 // state 0: sits, 1: is about to go, 2: flies, 3: comes back.
 const birds=list.slice(0,n).map((p,i)=>({p,i,state:0,since:-9,wait:0,start:0,k:0,from:0,yaw:p.a??0,pitch:0,roll:0,x:p.x,y:p.y,z:p.z,px:p.x,py:p.y,pz:p.z,spread:0,flap:0,phase:i*1.7}))
 const root=new T.Object3D(),joint=new T.Object3D(),out=new T.Matrix4();root.rotation.order=joint.rotation.order='YXZ'
 const die=(i,k)=>{const s=sin(i*127.1+k*311.7+4.7)*43758.5453;return s-floor(s)}
 const near=(b,cars,far)=>{for(let j=0;j<cars.length;j++){const o=cars[j],q=o.position??o,x=q.x-b.p.x,z=q.z-b.p.z;if(x*x+z*z<far*far&&abs((q.y??0)-b.p.y)<32)return true}return false}
 const set=(o,i,x,y,z,rx,ry,rz,s=1)=>{joint.position.set(x,y,z);joint.rotation.set(rx,ry,rz);joint.scale.setScalar(s);joint.updateMatrix();o.setMatrixAt(i,out.multiplyMatrices(root.matrix,joint.matrix))}
 const update=(t,dt=1/60,cars=NONE)=>{
   dt=min(.1,max(.001,dt))
   for(let i=0;i<n;i++){
     const b=birds[i],p=b.p,home=p.a??0;if(t<b.since)b.since=t
     if(b.state===0&&t>b.since+1.5&&near(b,cars,24)){b.state=1;b.since=t;b.wait=.08+.55*die(i,floor(t))}
     else if(b.state===1&&t>b.since+b.wait){b.state=2;b.since=t;b.start=atan2(p.z-C0.z,p.x-C0.x)}
     let crouch=0,look=0,nod=0,tilt=0,hop=0,tuck=0
     if(b.state<2){
       // A crow looks this way and that in jerks, and now and then hops round a little.
       const s=t*.75+i*3.3,m=floor(s),f=ease(0,.16,s-m);look=mix(die(i,m-1)-.5,die(i,m)-.5,f)*2.3;nod=mix(die(i+9,m-1),die(i+9,m),f)*.55-.3;tilt=mix(die(i+5,m-1)-.5,die(i+5,m)-.5,f)*.7
       const h=t*.23+i*.37,r=floor(h),q=(h-r)/.085,turn=mix((die(i+3,r-1)-.5)*1.1,(die(i+3,r)-.5)*1.1,ease(0,1,q))
       if(q<1){hop=sin(q*PI)*.85;crouch=-.12*sin(q*PI)}
       if(b.state===1){look*=.2;nod=-.25;crouch=.28}
       b.x=p.x;b.z=p.z;b.y=p.y+hop-crouch*1.1;b.yaw+=atan2(sin(home+turn-b.yaw),cos(home+turn-b.yaw))*min(1,dt*10);b.pitch=crouch*.6;b.roll=0;b.spread=max(0,b.spread-dt*5);b.flap=.2;tuck=0
       if(q>0&&q<1&&die(i,r)>.6)b.spread=.35*sin(q*PI)
     }else{
       const age=t-b.since;let k
       if(b.state===2){k=ease(0,RISE,age);if(age>RISE+TAU/.62*(.75+.7*die(i,floor(b.since)))&&!near(b,cars,34)){b.state=3;b.since=t}}
       else{k=1-ease(0,FALL,age);if(age>=FALL){b.state=0;b.since=t;k=0}}
       b.start+=dt*.62*(.35+.65*k)
       const R=ROUND+3*sin(i*2.1),cx=C0.x+cos(b.start)*R,cz=C0.z+sin(b.start)*R,up=k**.7
       b.px=b.x;b.py=b.y;b.pz=b.z
       b.x=mix(p.x,cx,k);b.z=mix(p.z,cz,k);b.y=mix(p.y,HIGH+i*1.6+1.2*sin(t*.9+i),up)
       const vx=(b.x-b.px)/dt,vy=(b.y-b.py)/dt,vz=(b.z-b.pz)/dt,flat=hypot(vx,vz),settle=b.state===3?ease(FALL-1.1,FALL-.1,age):0
       const want=flat>.8&&settle<.5?atan2(vx,vz):home,d=atan2(sin(want-b.yaw),cos(want-b.yaw));b.yaw+=d*min(1,dt*(settle>.5?7:4.5))
       b.pitch=mix(b.pitch,settle>0?-.75*sin(PI*min(1,settle*1.05)):clamp(-atan2(vy,max(6,flat)),-.7,.45),min(1,dt*6));b.roll=mix(b.roll,clamp(-d*1.4,-.55,.55),min(1,dt*4))
       b.spread=min(b.state===0?0:1,b.spread+dt*4.5)
       // They row hard on the way up and when they brake, and sail in between.
       const row=b.state===2&&age<RISE+.6?1:settle>0?.9:.18+.6*ease(.1,.7,sin(t*.8+i*2));b.phase+=dt*(b.state===2&&age<RISE?17:13)*(.55+.45*row);b.flap=mix(b.flap,row,min(1,dt*4))
       tuck=b.state===3?1-settle:ease(0,.5,age)
     }
     // Flying, the body lies level along the way it goes.
     const air=b.state>1?min(1,b.spread)*(1-(b.state===3?ease(FALL-1.1,FALL,t-b.since):0)):0
     root.position.set(b.x,b.y,b.z);root.rotation.set(b.pitch+.14*air,b.yaw,b.roll);root.updateMatrix()
     set(body,i,0,0,0,0,0,0);set(heads,i,0,6.55-.35*air,2.3+.5*air,nod-.25*air,look*(1-air),tilt*(1-air));set(legs,i,0,1.4*tuck,-1.7*tuck,1.15*tuck,0,0,1-.25*tuck)
     const beat=sin(b.phase)*.85*b.flap+.12+.1*(1-b.flap),sw=max(.001,b.spread),back=(1-sw)*1.25+.12*cos(b.phase)*b.flap
     set(right,i,.95,5.5,1.1,-.3,back,beat,sw);set(left,i,-.95,5.5,1.1,-.3,-back,-beat,sw)
   }
   for(let j=0;j<5;j++)flock[j].instanceMatrix.needsUpdate=true
 }
 g.update=g.userData.update=update;update(0);return g
}

// ---- Tractor and wagon --------------------------------------------------------------------
const ORANGE=0xe2701f,CREAM=0xf0d8a6,RUBBER=0x24222a,STEEL=0x9ea3ab
// A closed shape round the x axis from [x, radius] points.
const spun=(profile,sides,color,{uv,wave}={})=>net(sides,profile.length-1,(u,v,P,C,i,j)=>{
 const a=u*TAU,[x,r]=profile[j];P.set(x,cos(a)*r,sin(a)*r);typeof color==='function'?color(a,j,C,x,r):C.set(color);return uv??[.06,.45]
},true)
// A wheel that turns round x, its outer face on +x (k = 1) or -x. `lugs`: bars on
// each side of a field tire; without them the tire has ribs all round.
const tireWheel=(R,w,k,lugs,matt=[.06,.9])=>{
 const h=w/2,rim=R*.6,list=[],black=new T.Color(RUBBER),dust=new T.Color(0x6a5548)
 const tread=lugs?[[-h*.55,R*.905],[0,R*.92],[h*.55,R*.905]]:[-.62,-.42,-.36,-.12,-.06,.06,.12,.36,.42,.62].map((x,i)=>[x*h,R*(i%4===2||i%4===1&&i>0?.945:1)-(abs(x)>.5?R*.02:0)])
 list.push(spun([[-h*.7,rim*.93],[-h*.86,rim*1.02],[-h,R*.72],[-h*.98,R*.82],[-h*.8,R*.89],...tread,[h*.8,R*.89],[h*.98,R*.82],[h,R*.72],[h*.97,R*.7],[h*.86,rim*1.02],[h*.7,rim*.93]],42,(a,j,C,x,r)=>C.copy(black).lerp(dust,ease(R*.86,R,r)*.35+.06*sin(a*5)),{uv:matt}))
 if(lugs)for(const s of [-1,1])for(let i=0;i<lugs;i++){
   const a0=(i+(s>0?.5:0))/lugs*TAU
   // A bar from the middle out over the shoulder, swept back, narrower on top.
   list.push(net(8,7,(u,v,P,C,m,j)=>{
     const t=clamp((j-1)/5),end=j===0||j===7,q=[[-1,0],[-.72,1],[-.3,1.08],[.3,1.08],[.72,1],[1,0],[.6,-.3],[-.6,-.3],[-1,0]][m],x=s*mix(-.06*w,h*1.0,t),drop=ease(.55,1,t)
     const wide=(.075+.02*t)*R*(end?0:1),lift=end?.3:q[1],a=a0+t*.34+q[0]*wide/R,r=mix(R*.9,R*.8,drop)+lift*R*mix(.1,.085,drop)
     P.set(x+s*drop*lift*.06*w,cos(a)*r,sin(a)*r);C.copy(black).lerp(dust,lift>.9?.42:.08);return matt
   },s<0))
 }
 // A pressed steel disc: paint, a cream ring, nuts and a cap.
 const face=[[h*.7,rim*.94],[h*.82,rim*.96],[h*.84,rim*.9],[h*.78,rim*.86],[h*.78,rim*.86],[h*.42,rim*.78],[h*.36,rim*.66],[h*.42,rim*.5],[h*.62,rim*.42],[h*.7,rim*.36],[h*.7,rim*.2],[h*.7,rim*.2],[h*.95,rim*.19],[h*1.02,rim*.13],[h*1.04,0]]
 const tones=face.map((_,j)=>j<4||j>10?CREAM:ORANGE)
 list.push(spun(face,32,(a,j,C)=>C.set(tones[j]).multiplyScalar(j===5||j===10||j===11?.72:1),{uv:[.06,.35]}),spun([[-h*.72,0],[-h*.72,rim*.94]],24,0x8a4318))
 for(let i=0;i<6;i++){const a=i/6*TAU;list.push(part(new T.CylinderGeometry(R*.045,R*.045,h*.16,6).rotateZ(PI/2).translate(h*.78,cos(a)*rim*.29,sin(a)*rim*.29),STEEL,{uv:[.06,.35]}))
   list.push(part(new T.CircleGeometry(rim*.1,14).rotateY(PI/2).translate(h*.375,cos(a+.5)*rim*.64,sin(a+.5)*rim*.64),0x2a1810))}
 const g=mergeGeometries(list);return k<0?g.rotateY(PI):g
}
const axis=(name,x,y,z,parent)=>{const o=new T.Group();o.name=name;o.position.set(x,y,z);o.rotation.order='YXZ';parent.add(o);return o}
export function tractor({mat,paint}){
 const g=new T.Group(),body=[],tin=[.06,.32],soft=[.06,.75],orange=new T.Color(ORANGE),deep=new T.Color(0xa84410),cream=new T.Color(CREAM),bare=new T.Color(0x8d8f98)
 const map=grained(paint,c=>{
   // The maker's plate, laid on its side.
   c.fillStyle='#f3e4c2';c.fillRect(160,0,96,256);c.save();c.translate(208,128);c.rotate(-PI/2);c.fillStyle='#8f3514';c.beginPath();c.roundRect(-122,-40,244,80,22);c.fill();c.strokeStyle='#f3e4c2';c.lineWidth=4;c.beginPath();c.roundRect(-114,-32,228,64,16);c.stroke()
   c.fillStyle='#f7e9c8';c.textAlign='center';c.textBaseline='middle';c.font='italic 800 45px Georgia, serif';c.fillText('Brambel',4,-3);c.font='700 13px Georgia, serif';c.fillText('N\u00ba 7  \u00b7  FIELD TOYS',2,23);c.restore()
 })
 // How rough: read off the left column by height, wood and plate have their own.
 const rough=paint(64,64,(c,w,h)=>{const l=c.createLinearGradient(0,h,0,0);l.addColorStop(0,'#000');l.addColorStop(1,'#fff');c.fillStyle=l;c.fillRect(0,0,8,h);c.fillStyle='#b8b8b8';c.fillRect(8,0,32,h);c.fillStyle='#686868';c.fillRect(40,0,24,h)});rough.colorSpace=T.NoColorSpace
 const m=mat(0xffffff,{vertexColors:true,map,roughnessMap:rough,roughness:1,side:T.DoubleSide}),put=(geo,color,uv=tin)=>{const p=part(geo,color,{uv});body.push(p);return p}
 const plank=(w,h,d,x,y,z,color=0xe0b47c)=>{const p=part(box(w,h,d,.14),color),a=p.attributes.position,u=p.attributes.uv;for(let i=0;i<a.count;i++)u.setXY(i,.14+.46*clamp((a.getX(i)/w*.5+a.getY(i)/h*.35)+.5),a.getZ(i)/11);body.push(p.translate(x,y,z))}
 // Scratches: paint gives way to tin along edges.
 const lacquer=(base,edge)=>(P,C)=>C.copy(base).multiplyScalar(.94+.08*sin(P.z*.9+P.y*.7)).lerp(bare,edge(P)*ease(.15,.6,lump(P.x*3,P.y*3,P.z*2.2)))
 plank(2.3,1.1,12.4,0,3,.1);plank(5.6,.8,1,0,3.55,-3.6,0xcf9f66)
 // The hood: one bent sheet, flat sides under a round top, a rolled lip at both ends.
 const hood=[[.7,.96],[.72,1.035],[.86,1.035],[.92,1],[.92,1],[2.4,1],[2.4,1],[2.46,1.02],[2.62,1.02],[2.68,1],[2.68,1],[4.6,1],[6.2,.985],[6.9,.95],[7.15,.88],[7.22,.8]]
 body.push(net(36,hood.length-1,(u,v,P,C,i,j)=>{
   const [z,k]=hood[j],a=(u-.5)*PI*1.5,c=cos(a),s=sin(a),n=2.7,r=(abs(c)**n+abs(s)**n)**(-1/n),y=5.05+c*r*1.85
   P.set(s*r*1.62*k,5.05+(max(3.5,y)-5.05)*k,z);C.copy(j<4||j>5&&j<10?cream:orange).multiplyScalar(y<3.9?.75:1);if(i===0||i===36||j===0)C.lerp(bare,.6);C.lerp(bare,.8*ease(.35,.6,lump(P.x*2,P.y*3,z*3))*(j<5||j>12?1:0));return tin
 }))
 put(box(3,.2,6.1,.05).translate(0,3.62,3.8),0x4a2a1c,soft)
 // The grille with its frame and the plate behind.
 const nose=(q,o)=>{const a=q*TAU,c=cos(a),s=sin(a),r=(abs(c)**3+abs(s)**3)**(-1/3);return [s*r*(1.36-o),5.02+c*r*(1.5-o)]}
 body.push(net(40,5,(u,v,P,C,i,j)=>{const o=[-.06,-.1,0,.2,.26,.3][j],[x,y]=nose(u,o);P.set(x,y,[7,7.24,7.38,7.38,7.3,7.02][j]);C.copy(cream);return tin}))
 body.push(net(40,1,(u,v,P,C)=>{const [x,y]=nose(u,.28+v*1.0);P.set(v?0:x,v?5.02:y,7.04);C.set(0x3a1c12);return soft}))
 for(let i=-3;i<=3;i++){const x=i*.29,h=1.18*(1-(abs(x)/1.35)**3*.35);body.push(limb([[x,5.02-h,7.12],[x,5.02,7.26],[x,5.02+h,7.12]],[[0,.03],[.08,.075],[.92,.075],[1,.03]],{sides:6,color:CREAM}))}
 // Louvers pressed into the sides, and the plate over them.
 for(const k of [-1,1]){
   for(let i=0;i<5;i++)body.push(net(6,6,(u,v,P,C)=>{const e=sin(PI*v),b=sin(PI*u)*.13*e**.5;P.set(k*(1.6+b),4.1+v*1.05,5.0+i*.36+u*.24+.06*b);C.copy(u>.75?deep:orange).multiplyScalar(u>.75?.6:1.04);return tin}))
   const w=2.1,h=.7;body.push(net(1,1,(u,v,P,C)=>{P.set(k*1.655,4.68+(v-.5)*h*1.0,3.72+(k>0?.5-u:u-.5)*w*1.0);return [.63+.36*(1-v),.012+u*.976]},k>0))
   body.push(limb(new T.CatmullRomCurve3([[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([a,b])=>[[a*.9,b],[a,b*.8]].map(([a,b])=>new V(k*1.64,4.68+b*.38,3.72+a*1.1))).sort((p,q)=>atan2(p.y-4.68,p.z-3.72)-atan2(q.y-4.68,q.z-3.72)),true),steps(24,.05,false),{sides:5,color:CREAM}))
   for(const [y,z] of [[3.75,1.3],[3.75,3],[3.75,4.6],[3.75,6.4]])put(new T.SphereGeometry(.13,10,6,0,TAU,0,PI/2).rotateZ(-k*PI/2).translate(k*1.6,y,z),STEEL)
   // Lamps on short brackets.
   body.push(limb([[k*1.5,5.6,6.2],[k*1.95,5.75,6.25]],.12,{sides:7,color:STEEL}))
   put(turned([[0,-.5],[.3,-.42],[.52,-.1],[.55,.18],[.6,.24],[.56,.32],[.5,.3]],20).rotateX(PI/2).translate(k*2.2,5.8,6.35),P=>0,tin);{const p=body[body.length-1];const c=p.attributes.color;for(let i=0;i<c.count;i++){const q=p.attributes.position.getZ(i)>6.5?cream:orange;c.setXYZ(i,q.r,q.g,q.b)}}
   put(new T.SphereGeometry(.5,18,6,0,TAU,0,PI/2).rotateX(PI/2).scale(1,1,.35).translate(k*2.2,5.8,6.62),0xffe2a0,[.06,.15])
   // Mudguards: a sheet bent over the wheel, with a rolled edge.
   const wheelY=3.5,bow=(a,x,r)=>[k*x,wheelY+cos(a)*r,-3.6+sin(a)*r],A=[-1.55,1.05]
   body.push(net(28,11,(u,v,P,C,i,j)=>{const a=mix(...A,u),[x,r]=[[2,3.0],[2,3.72],[2.08,3.9],[2.3,3.96],[3.75,3.96],[3.75,3.96],[4.1,3.96],[4.28,3.9],[4.32,3.78],[4.24,3.76],[4.08,3.84],[4.08,3.84],[2.2,3.84]][j];P.set(...bow(a,x,r));C.copy(j>4&&j<10?cream:orange).multiplyScalar(j>9?.55:1);if(i===0||i===28)C.lerp(bare,.7);return tin},k<0))
   put(box(.5,.35,2,.1).translate(k*1.7,4.2,-3.6),STEEL)
 }
 // Tank cap, chimney with a rain flap, and what belongs under the hood.
 put(turned([[0,.42],[.34,.42],[.42,.32],[.42,.06],[.55,0],[.55,-.2]],20).translate(0,6.95,1.7),STEEL)
 body.push(limb([[.55,6.4,4.6],[.55,9.5,4.6]],[[0,.55],[.05,.55],[.09,.3],[.2,.3],[.22,.52],[.62,.52],[.65,.3],[.93,.3],[.94,.36],[.99,.36],[1,.3],[.97,.22],[.8,.2]],{sides:18,color:(t,a,C,P,j)=>{C.set(j>3&&j<7?0x4a4650:STEEL).multiplyScalar(j>10?.3:1)}}))
 put(turned([[0,.1],[.4,.06],[.42,0],[.38,-.03],[0,0]],20).rotateX(.5).translate(.55,9.72,4.72),0x4a4650)
 // Dash, column and wheel, seat on its spring.
 put(box(2.5,1.5,.35,.12).translate(0,5.2,.62),0x8d3a14);for(const x of [-.6,.6]){put(new T.CylinderGeometry(.34,.34,.1,20).rotateX(PI/2).translate(x,5.5,.42),CREAM);put(new T.CylinderGeometry(.27,.27,.12,18).rotateX(PI/2).translate(x,5.5,.41),0x2b2230);body.push(limb([[x,5.5,.33],[x+.1,5.66,.33]],.025,{sides:5,color:CREAM}))}
 body.push(limb([[0,4.9,.5],[0,6.55,-1.15]],.15,{sides:10,color:STEEL}))
 {const tilt=new T.Matrix4().makeRotationX(-.79).setPosition(0,6.6,-1.2),wheel=[part(new T.TorusGeometry(1.15,.15,9,36).rotateX(PI/2),0x2b2126,{uv:[.06,.5]}),part(turned([[0,.2],[.2,.16],[.28,0],[.2,-.12]],14),CREAM,{uv:tin})]
  for(let i=0;i<3;i++){const a=i/3*TAU+PI/2;wheel.push(limb([[cos(a)*.15,.02,sin(a)*.15],[cos(a)*1.12,0,sin(a)*1.12]],.085,{sides:7,color:STEEL}))}body.push(...placed(wheel,tilt))}
 body.push(limb(Array.from({length:40},(_,i)=>{const a=i/39*TAU*4;return [cos(a)*.42,3.75+i/39*1.0,-3.4+sin(a)*.42]}),steps(100,.085),{sides:5,color:STEEL}))
 body.push(net(28,14,(u,v,P,C,i,j)=>{const a=u*TAU,t=v<=.5?v*2:2-v*2,back=max(0,-cos(a)),r=t*1.55;P.set(sin(a)*r*1.08,4.85+.42*t**3*(1-.6*max(0,cos(a)))+1.35*back**2*t**5-(v>.5?.13:0),-3.4+cos(a)*r*.98);C.copy(v>.5?deep:orange);if(t>.9)C.lerp(bare,.35);return tin}))
 for(let i=0;i<3;i++)put(new T.CylinderGeometry(.13,.13,.08,12).translate((i-1)*.6,4.96+.02*abs(i-1),-3.3),0x5a2a16)
 // Hitch behind, a screw eye for the string in front, footboards and front beam.
 plank(1.2,.35,1.8,0,2.75,-6.4,0xcf9f66);put(turned([[0,.55],[.2,.5],[.22,.35],[.12,.3],[.12,-.5],[0,-.5]],12).translate(0,3.05,-6.95),STEEL)
 put(new T.TorusGeometry(.3,.085,8,20).rotateY(PI/2).translate(0,3.05,6.95),STEEL);put(new T.CylinderGeometry(.09,.09,.5,8).rotateX(PI/2).translate(0,3.05,6.45),STEEL)
 for(const k of [-1,1])plank(1.25,.3,3.1,k*1.75,3.45,-.7,0xcf9f66)
 put(new T.CylinderGeometry(.28,.28,5.6,12).rotateZ(PI/2).translate(0,3.5,-3.6),STEEL)
 g.add(mesh(body,m,'body'))
 for(const [n,k] of [['wheelRL',1],['wheelRR',-1]])axis(n,k*3.3,3.5,-3.6,g).add(mesh([tireWheel(3.5,2.3,k,17)],m))
 const steer=axis('steer',0,2,4.7,g),beam=[]
 {const p=part(box(5.2,.75,.9,.14),0xcf9f66),a=p.attributes.position,u=p.attributes.uv;for(let i=0;i<a.count;i++)u.setXY(i,.14+.46*(a.getY(i)/.75*.5+a.getZ(i)/.9*.35+.5),a.getX(i)/11);beam.push(p,part(new T.CylinderGeometry(.35,.35,.7,14).translate(0,.45,0),STEEL,{uv:tin}))}
 steer.add(mesh(beam,m,'beam'))
 for(const [n,k] of [['wheelFL',1],['wheelFR',-1]])axis(n,k*3.15,0,0,steer).add(mesh([tireWheel(2,1.35,k,0)],m))
 return g
}
// A board of a `wooden` material that also takes vertex colors: its own piece of the
// picture, grain along its longest side. n: which of the eight boards.
const slab=(w,h,d,x,y,z,color,n,shift=0,r=.1)=>{
 const p=part(box(w,h,d,r),color),a=p.attributes.position,u=p.attributes.uv,s=[w,h,d],l=s.indexOf(max(...s)),e=[0,1,2].filter(i=>i!==l).sort((i,j)=>s[j]-s[i])
 for(let i=0;i<a.count;i++)u.setXY(i,(n%8+.06+.88*clamp(a.getComponent(i,e[0])/s[e[0]]*.86+a.getComponent(i,e[1])/s[e[0]]*.86+.5))/8,a.getComponent(i,l)/15+shift)
 return p.translate(x,y,z)
}
const carrot=(l,r,rnd)=>{
 const gold=new T.Color(0xee7a1c),dark=new T.Color(0xa8480f),list=[limb([[0,0,0],[.04*l,-l*.5,.02*l],[0,-l,.05*l]],[[0,0],[.0,.5],[.02,.85],[.07,1],[.2,.97],[.3,.88],[.42,.8],[.55,.64],[.7,.48],[.85,.27],[.95,.1],[1,0]].map(([t,k])=>[t,k*r]),{sides:12,r:(t,a,j)=>1+.03*sin(a*3+j*2),color:(t,a,C,P,j)=>C.copy(gold).lerp(dark,(j%2)*.28+.35*ease(.05,0,t))})]
 for(let i=0;i<6;i++){const a=i*2.4,o=.35+.5*rnd(),h=1.2+.7*rnd();list.push(limb([[cos(a)*r*.2,-.05,sin(a)*r*.2],[cos(a)*o*.5,h*.55,sin(a)*o*.5],[cos(a)*o*1.3,h,sin(a)*o*1.3]],[[0,.08],[.6,.05],[1,.02]],{sides:4,color:0x6a9440}))
   for(let q=0;q<4;q++){const t=.45+q*.18,x=cos(a)*o*1.3*t,z=sin(a)*o*1.3*t;for(const s of [-1,1])list.push(net(2,2,(u,v,P,C)=>{const w=(u-.5)*.26*sin(PI*(.15+.8*v)),b=a+s*1.1;P.set(x+cos(b)*v*.5-sin(b)*w,h*t+.18*v,z+sin(b)*v*.5+cos(b)*w);C.set(0x3f7a33).lerp(new T.Color(0x86ad48),v*.6)}))}}
 return mergeGeometries(list)
}
export function wagon({mat,wooden}){
 const g=new T.Group(),wood=wooden(0xffffff,.8),plain=mat(0xffffff,{vertexColors:true,roughness:.6,side:T.DoubleSide}),timber=[],rest=[],rnd=dice(77),W=7.2,L=13.6
 wood.vertexColors=true
 for(let i=0;i<6;i++)timber.push(slab(W/6-.06,.45,L,(i-2.5)*W/6,4.2+.03*(i%2),0,[0xd8ae78,0xcfa269,0xe0ba86][i%3],i,i*.23))
 for(const z of [-4.6,4.4])timber.push(slab(W-1,.7,1,0,3.65,z,0xb98a56,2,.4))
 // Painted sides on stakes, worn at the edges.
 for(const k of [-1,1]){
   for(const [y,h,c] of [[5.05,1.05,ORANGE],[6.4,.85,CREAM]])timber.push(slab(.34,h,L-.1,k*(W/2+.1),y,0,c,y>6?4:1,k*.2+y))
   for(const z of [-6,-2.1,2.1,6])timber.push(slab(.34,3.5,.75,k*(W/2+.42),5.25,z,0xc79560,6,z*.1))
   for(const z of [-6,-2.1,2.1,6])for(const y of [5.05,6.4])rest.push(part(new T.SphereGeometry(.17,10,5,0,TAU,0,PI/2).rotateZ(-k*PI/2).scale(.7,1,1).translate(k*(W/2+.58),y,z),STEEL))
 }
 for(const k of [-1,1])for(const [y,h,c] of [[5.05,1.05,ORANGE],[6.4,.85,CREAM]])timber.push(slab(W-.35,h,.34,0,y,k*(L/2-.3),c,y>6?5:3,k*.3))
 rest.push(part(new T.CylinderGeometry(.24,.24,6.4,10).rotateZ(PI/2).translate(0,2,-4.6),STEEL))
 for(const k of [-1,1])rest.push(...[[k*2,2,-4.6]].map(p=>part(box(.7,1.9,.8,.14).translate(p[0],2.65,p[2]),0x8d4a22)))
 // The load: straw at the bottom, pumpkins, and carrots with their greens.
 const hay=thatch();rest.push(net(16,28,(u,v,P,C,i,j)=>{const x=u*2-1,z=v*2-1;P.set(x*W*.49,5.5+.9*(1-x*x)*(1-z**4)+.18*lump(x*7,1,z*13),z*(L/2-.5));C.set(0x9a702c).multiplyScalar(.6+.25*((i+j)%2))},true))
 for(let i=0;i<330;i++){const x=(rnd()*2-1)*W*.46,z=(rnd()*2-1)*(L/2-.7),a=rnd()*TAU,l=.6+rnd()*.9,y=5.55+.9*(1-(x/W*2)**2)*(1-(z/L*2)**4);hay.stalk([x-cos(a)*l*.5,y,z-sin(a)*l*.5],[x+cos(a)*l*.5,y+.1+.55*rnd(),z+sin(a)*l*.5],{r:.06,color:straws[i%5],dark:.75})}
 for(let i=0;i<26;i++){const k=i%2?1:-1,z=(rnd()*2-1)*6;hay.stalk([k*3.4,6.5,z],[k*(3.95+.7*rnd()),6.95-.8*rnd(),z+rnd()-.5],{sag:.3,r:.055,color:straws[i%5],dark:.8})}
 for(const [x,z,r,c,a] of [[-1.5,-3.9,1.95,0,.4],[1.75,-2.2,1.6,1,2],[-1.7,-.4,1.45,3,1.2]]){
   for(const {geometry} of pumpkin(mat,r,peel[c])){geometry.setAttribute('sway',new T.Float32BufferAttribute(geometry.attributes.position.count,1));geometry.computeBoundingBox();rest.push(geometry.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(.15*sin(a),a,.16*cos(a*3))).setPosition(x,6.35+r*.8,z)))}
 }
 for(let i=0;i<15;i++){
   const l=3+rnd()*1.2,row=i%6,q=carrot(l,.5+.14*rnd(),rnd),x=-2.75+row*1.08+.2*rnd(),lay=i<12?0:.8
   rest.push(q.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(-PI/2+.32+.2*rnd()+(i%2?.1:-.05),(rnd()-.5)*1.1,(rnd()-.5)*.3,'YXZ')).setPosition(x*.85,6.75+lay+.25*rnd(),(i<6?.3:i<12?3.1:1.7)+rnd()*.5-1.6)))
 }
 rest.push(hay.done())
 g.add(mesh(timber,wood,'boards'),mesh(rest,plain,'load'))
 for(const [n,k] of [['wheelRL',1],['wheelRR',-1]])axis(n,k*3.25,2,-4.6,g).add(mesh([tireWheel(2,1.35,k,0)],plain))
 // The front axle turns with the drawbar. Its eye lies `hitch` in front of the middle.
 const steer=axis('steer',0,2,4.4,g),beam=[]
 beam.push(part(new T.CylinderGeometry(.24,.24,6.3,10).rotateZ(PI/2),STEEL),part(new T.CylinderGeometry(1.1,1.1,.3,24).translate(0,1.1,0),0x6a6c74),part(box(1.6,.9,1,.14).translate(0,.5,0),0x8d4a22))
 beam.push(limb([[0,.1,.3],[0,.35,2.2],[0,.85,5.1]],[[0,0],[0,.34],[.1,.36],[.8,.29],[.8,.29],[.9,.27],[1,.2],[1,0]],{sides:12,color:(t,a,C,P,j)=>C.set(j>4?ORANGE:0xc99a62).multiplyScalar(.88+.12*sin(a*4+t*9))}),part(new T.TorusGeometry(.33,.11,8,22).rotateX(PI/2).translate(0,.88,5.45),STEEL))
 for(const k of [-1,1])beam.push(limb([[k*1.7,.1,.2],[k*.25,.32,2.3]],.14,{sides:8,color:STEEL}))
 steer.add(mesh(beam,plain,'drawbar'));for(const [n,k] of [['wheelFL',1],['wheelFR',-1]])axis(n,k*3.25,0,0,steer).add(mesh([tireWheel(2,1.35,k,0)],plain))
 g.userData.hitch=9.85;return g
}

// ---- Mole -------------------------------------------------------------------------------
export function mole({mat}){
 const g=new T.Group(),rnd=dice(913),soil=new T.Color(0x7a4a30),wet=new T.Color(0x43271c),dry=new T.Color(0xa9724a),earth=[]
 // Crumbly soil pushed up from below, with a hole in the top.
 earth.push(net(56,26,(u,v,P,C)=>{
   const a=-u*TAU,edge=4.35+.22*sin(a*3+1)+.14*sin(a*7),t=min(1,v/.8),r=v<.8?mix(edge,1.75,t):mix(1.75,.15,(v-.8)/.2),n=lump(cos(a)*r*1.9,3,sin(a)*r*1.9),m=lump(cos(a)*r*4.3,7,sin(a)*r*4.3)
   const h=v<.8?2.35*sin(t*PI/2)**.85*(1-.12*t**6)-.12:mix(1.95,.25,ease(0,.75,(v-.8)/.2))
   P.set(cos(a)*r,h+(.26*n+.17*m)*ease(0,.15,v)*ease(1,.75,v),sin(a)*r);C.copy(soil).lerp(dry,clamp(.25+.55*n+.35*m)).lerp(wet,clamp(ease(.74,.9,v)+.35*max(0,-n-m)+.2*(1-t)))
   return [.06,.5]
 }))
 for(let i=0;i<46;i++){
   const a=i*2.39996,big=i<13,t=big?(i%5)/6:(i%9)/9,r=mix(2.05,4.6,t**.8),s=big?.24+.2*rnd():.09+.12*rnd(),y=max(.02,2.35*sin(clamp((4.35-r)/2.6)*PI/2)**.85-.05),q=new T.IcosahedronGeometry(s,big?2:1),p=q.attributes.position,o=i*3.1
   for(let k=0;k<p.count;k++){const x=p.getX(k),Y=p.getY(k),z=p.getZ(k),f=1+.28*lump(x/s*1.6+o,Y/s*1.6,z/s*1.6);p.setXYZ(k,x*f,Y*f*.8,z*f)}
   const c=soil.clone().lerp(i%3?dry:wet,.12+.35*rnd());earth.push(soften(part(q.translate(cos(a)*r,y+s*.35,sin(a)*r),(P,C)=>C.copy(c).multiplyScalar(.85+.2*ease(-s,s,P.y-y)))))
 }
 const hill=mesh(earth,mat(0xffffff,{vertexColors:true,roughness:1}),'hill');g.add(hill)

 // Velvet catches the light along its edge.
 const skin=mat(0xffffff,{vertexColors:true,roughness:.85});skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float rim=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.,1.35)*rim*rim*1.3;}')};skin.customProgramCacheKey=()=>'mole velvet'
 const plush=new T.Color(0x4b4252),under=new T.Color(0x6e6070),pink=new T.Color(0xe89a92),rose=new T.Color(0xc76a68),claw=0xf3e2cf,tuft=(P,C,l=0)=>C.copy(plush).lerp(under,clamp(l)).multiplyScalar(.9+.13*sin(P.x*17+sin(P.y*9)*2)*sin(P.y*13+P.z*11))
 const body=[],head=[]
 body.push(limb([[0,-4,-.35],[0,-1.4,-.25],[0,.3,0],[0,1.75,.3]],[[0,0],[0,1.05],[.3,1.3],[.6,1.36],[.72,1.33],[.81,1.27],[.88,1.17],[.94,.98],[.98,.66],[1,.2]],{sides:28,r:(t,a)=>1+.018*sin(a*9+t*31),color:(t,a,C,P)=>tuft(P,C,.55*max(0,cos(a))*ease(.75,.5,t))}))
 // The head runs out into a long nose; `at 0` is the neck.
 const bow=new T.CatmullRomCurve3([[0,-.55,-.35],[0,.15,.1],[0,.62,.85],[0,.78,1.7],[0,.86,2.35]].map(p=>new V(...p)))
 head.push(limb(bow,[[0,0],[0,.3],[.1,.78],[.24,1.08],[.38,1.05],[.52,.82],[.64,.6],[.75,.43],[.85,.32],[.93,.27],[1,.22],[1,0]],{sides:28,flat:1.06,r:(t,a)=>1+.02*sin(a*8+t*37)*ease(.8,.6,t),
   color:(t,a,C,P)=>{tuft(P,C,.6*max(0,-cos(a))*ease(.2,.6,t));C.lerp(pink,ease(.8,.9,t))}}))
 // The nose, two nostrils and a small mouth below.
 head.push(part(new T.SphereGeometry(.3,18,14).scale(1.08,.92,.8).translate(0,.88,2.42),(P,C)=>C.copy(pink).lerp(rose,ease(2.45,2.7,P.z)*.6)))
 for(const k of [-1,1]){
   head.push(part(new T.SphereGeometry(.07,8,6).scale(1,1.15,.6).translate(k*.12,.88,2.635),0x5e2830))
   // Eyes no bigger than a pinhead, deep in the fur.
   head.push(part(new T.SphereGeometry(.085,10,8).translate(k*.6,1.12,1.27),0x0d0a10),part(new T.SphereGeometry(.024,5,4).translate(k*.655,1.17,1.325),0xffffff))
 }
 head.push(limb([[-.22,.6,1.98],[0,.545,2.12],[.22,.6,1.98]],[[0,.02],[.2,.035],[.8,.035],[1,.02]],{sides:6,color:0x8a4048}))
 const hairs=thatch();for(const k of [-1,1])for(let i=0;i<6;i++)hairs.stalk([k*.28,.74+.07*(i%3),1.85+.09*(i>>1)],[k*(1.05+.1*(i%2)),.62+.22*(i%3),2.05+.14*(i>>1)],{r:.011,color:0xd9ccd8,dark:.9,sag:.05});head.push(hairs.done())
 // Broad digging hands, palms turned out, with five claws each.
 const hands=[]
 for(const k of [-1,1]){
   const M=new T.Matrix4().makeRotationFromEuler(new T.Euler(.35,k*.35,-k*.18)).setPosition(k*1.18,.12,1.12),part1=[]
   part1.push(net(20,12,(u,v,P,C)=>{const a=u*TAU,t=v*PI;P.set(cos(a)*sin(t)*.52,cos(t)*.5,sin(a)*sin(t)*.26-.05*cos(a*2)*sin(t));C.copy(pink).lerp(rose,.5*ease(.05,.24,P.z)*(.5+.5*cos(P.x*9)))}))
   part1.push(limb([[-k*.75,-.5,-.55],[-k*.3,-.35,-.2],[0,-.2,0]],[[0,.5],[.5,.45],[.85,.34],[1,0]],{sides:14,color:(t,a,C,P)=>tuft(P,C).lerp(pink,ease(.8,.95,t))}))
   for(let i=-2;i<=2;i++){const x=i*.215,a=i*.2,l=.36-.045*abs(i),y=.36-.05*i*i,p=d=>[x+sin(a)*d,y+cos(a)*d,.1*d];
     part1.push(limb([p(-.1),p(l*.5),p(l)],[[0,.1],[.3,.125],[.8,.12],[1,.07],[1,0]],{sides:9,color:(t,a,C)=>C.copy(pink).lerp(rose,.25*ease(.5,1,t))}),limb([p(l*.75),[p(l*1.5)[0],p(l*1.5)[1],.09],[p(l*2.1)[0],p(l*2.1)[1],.2]],[[0,.075],[.5,.066],[1,.012]],{sides:7,color:claw}))}
   hands.push(...placed(part1,M))
 }
 const lift=new T.Group();lift.name='mole';g.add(lift)
 const trunk=mesh(body,skin,'body'),face=mesh(head,skin,'head'),paws=mesh(hands,skin,'hands');face.position.set(0,1.05,.15);face.rotation.order='YXZ';lift.add(trunk,face);g.add(paws)
 let up=0,goal=0,last=null,until=3,turn=0,look=0
 const update=(t,near=false)=>{
   const dt=last===null?0:clamp(t-last,0,.1);if(last===null||t<last)until=t+2.5;last=t
   if(near){goal=0;until=max(until,t+4)}
   else if(t>until){goal=goal?0:1;turn++;until=t+(goal?6.5+2*sin(turn*2.3):7+3*sin(turn*1.7))}
   up=goal?min(1,up+dt*1.15):max(0,up-dt*(near?7:1.5))
   const k=ease(0,1,up),h=mix(-3.7,2.15,k)+(goal&&up<1?.12*sin(t*21)*(1-k):0),pop=ease(.45,.95,up),want=1.05*sin(t*.7+turn)*ease(.2,.6,abs(sin(t*.31+turn)));look+=(want-look)*min(1,dt*4)
   const sniff=max(0,sin(t*.9+turn*1.3)),s=sin(t*26)*.045*sniff
   lift.position.y=h;lift.rotation.y=look*.25;face.rotation.set(-.12-.3*sniff*pop+s,look*pop,.12*sin(t*.8)*pop);trunk.scale.set(1+.012*sin(t*3),1,1+.012*sin(t*3))
   // The hands hold on to the rim and come a moment later than the nose.
   paws.position.set(0,mix(-3.6,2.18,ease(.3,.8,up)),mix(-.55,.12,ease(.6,1,up)));paws.rotation.x=mix(-.5,0,ease(.6,1,up))+.025*sin(t*5)*sniff
   lift.visible=paws.visible=up>.002
 }
 g.update=g.userData.update=update;update(0);return g
}

// ---- Straw bales ----------------------------------------------------------------------------
const strawSide=paint=>paint(256,256,(c,w,h)=>{
 const r=dice(311);c.fillStyle='#a87c36';c.fillRect(0,0,w,h);c.lineCap='butt'
 for(let i=0;i<620;i++){
   const y=r()*h,l=60+r()*150,x=r()*w,d=(r()-.5)*(i%6?16:70),q=2.2+r()*3
   for(const ox of [-w,0,w])for(const oy of [-h,0,h]){if(x+ox>w||x+ox+l<0||y+oy>h+30||y+oy<-30)continue
     const at=(o,style,wide)=>{c.strokeStyle=style;c.lineWidth=wide;c.beginPath();c.moveTo(x+ox,y+oy+o);c.quadraticCurveTo(x+ox+l/2,y+oy+o+d*.2,x+ox+l,y+oy+o+d);c.stroke()}
     at(1.3,'#74501f',q+.9);at(0,['#dcb458','#c99a40','#efd183','#e3bf68','#b98a38'][i%5],q);at(-q*.22,'#fff0b0a0',q*.28)}
 }
})
const strawEnds=paint=>paint(256,256,(c,w,h)=>{
 const r=dice(733);c.fillStyle='#4a2f14';c.fillRect(0,0,w,h)
 for(let i=0;i<1500;i++){const x=r()*w,y=r()*h,q=3+r()*3.6,s=.62+.38*r(),a=r()*3;for(const ox of [-w,0,w])for(const oy of [-h,0,h]){if(abs(x+ox-w/2)>w/2+8||abs(y+oy-h/2)>h/2+8)continue
   c.fillStyle='#5a3a18';c.beginPath();c.ellipse(x+ox+.8,y+oy+1.2,q,q*s,a,0,7);c.fill();c.fillStyle=['#e6c36c','#d2a64a','#f2d88e','#c4953f'][i%4];c.beginPath();c.ellipse(x+ox,y+oy,q*.92,q*s*.92,a,0,7);c.fill()
   if(i%3){c.fillStyle='#6b4519';c.beginPath();c.ellipse(x+ox,y+oy,q*.42,q*s*.42,a,0,7);c.fill()}}}
})
export function bales({mat,paint,list}){
 const g=new T.Group(),rnd=dice(171),n=list.length,H=3.5,D=4,X=[-7,-6.75,-5,-3.75,-3.4,-3.05,-.9,1.1,3.05,3.4,3.75,5,6.75,7],side=strawSide(paint)
 // Sixteen corners round: three on each edge of the bale and one between.
 const loop=[];for(const [y,z] of [[1,1],[-1,1],[-1,-1],[1,-1]]){const R=.5,cy=y*(H-R),cz=z*(D-R),a0=atan2(z,y);for(const o of [-.62,0,.62]){const a=a0+o;loop.push([cy+cos(a)*R*1.12,cz+sin(a)*R*1.12])}loop.push(y>0&&z>0?[0,D]:y<0&&z>0?[-H,0]:y<0?[0,-D]:[H,0])}
 // Around from the top front edge; seven pictures of straw go once round.
 const at=(i,x,P,pull=0)=>{const [y,z]=loop[i%16],cord=max(exp(-(((x-3.4)/.42)**2),0),exp(-(((x+3.4)/.42)**2))),plump=.32*cos(clamp(abs(abs(x)-3.4)/3.4)*PI+PI)*.5,e=ease(6.6,7,abs(x))*.28,k=1+(plump*(1-cord)-.27*cord-e+pull)/3.8,w=.1*lump(x*.8,y,z*.7);return P.set(x+(abs(x)>6.7?.12*lump(1,y,z):0),y*k+(abs(y)>1?sign(y)*w:0),z*k+(abs(z)>1?sign(z)*w:0))}
 const parts=[net(16,X.length-1,(u,v,P,C,i,j)=>{const x=X[j];at(i,x,P);const c=max(exp(-(((abs(x)-3.4)/.4)**2)),0);C.setScalar((1-.42*c)*(.82+.2*ease(-3.4,1,P.y))*(.95+.08*lump(x,P.y,P.z)));return [x/7.5,i/16*7]})]
 for(const x of [-3.4,3.4])parts.push(net(16,3,(u,v,P,C,i,j)=>{at(i,x,P,[-.02,.13,.13,-.02][j]);P.x+=[-.13,-.07,.07,.13][j];C.set(0xd0602a).multiplyScalar(j%3?1:.6);return [.5,.5]}))
 const tufts=thatch();for(let i=0;i<7;i++){const x=(rnd()*2-1)*6,s=i%2?1:-1,y=(rnd()*2-1)*2.5;i<5?tufts.stalk([x,y,s*3.9],[x+(rnd()-.5)*2.4,y-.5*rnd(),s*(4.5+.5*rnd())],{r:.07,color:straws[i%5],dark:.8}):tufts.stalk([x,3.4,s*2*rnd()],[x+1.4*(rnd()-.5),4+.3*rnd(),s*2],{r:.07,color:straws[i%5],dark:.8})}parts.push(tufts.done())
 const cut=[-1,1].map(k=>net(16,2,(u,v,P,C,i,j)=>{at(i,k*7,P);const f=[1,.62,0][j];P.y*=f;P.z*=f;P.x=k*(abs(P.x)+[0,.12,.17][j]);C.setScalar([.72,1,1.02][j]*(.85+.15*ease(-3,1,P.y)));return [P.z/5.2,P.y/5.2]},k<0))
 const crowd=(list,m,name,count=n)=>{const o=new T.InstancedMesh(list.length>1?mergeGeometries(list):list[0],m,count);o.name=name;o.castShadow=o.receiveShadow=true;g.add(o);return o}
 const straw=mat(0xffffff,{vertexColors:true,map:side,bumpMap:side,bumpScale:2.2,roughness:.85}),tips=strawEnds(paint)
 const body=crowd(parts,straw,'bales'),ends=crowd(cut,mat(0xffffff,{vertexColors:true,map:tips,bumpMap:tips,bumpScale:2,roughness:.9}),'cut ends')
 // Loose straw lies round the foot of those on the ground.
 const low=list.filter(b=>!list.some(o=>o!==b&&o.y<b.y-2&&hypot(o.x-b.x,o.z-b.z)<11)),litter=thatch()
 for(let i=0;i<46;i++){const q=i%4,e=(rnd()*2-1),out=.1+1.5*rnd()**1.6,x=q<2?(q?1:-1)*(7+out):e*7.4,z=q<2?e*4.4:(q>2?1:-1)*(4+out),a=rnd()*TAU,l=.8+1.3*rnd();litter.stalk([x-cos(a)*l/2,.06+.05*rnd(),z-sin(a)*l/2],[x+cos(a)*l/2,.07+.22*rnd()**2,z+sin(a)*l/2],{r:.055,color:straws[i%5],dark:.85})}
 const loose=low.length?crowd([litter.done()],mat(0xffffff,{vertexColors:true,roughness:.8}),'loose straw',low.length):null
 const o=new T.Object3D(),c=new T.Color();o.rotation.order='YXZ'
 list.forEach(({x,y,z,a=0,s=1,roll=0},i)=>{o.position.set(x,y+s*(abs(cos(roll))*H+abs(sin(roll))*D),z);o.rotation.set(roll,a,0);o.scale.setScalar(s);o.updateMatrix();body.setMatrixAt(i,o.matrix);ends.setMatrixAt(i,o.matrix);c.setRGB(1,.97+.03*sin(i*5),.9+.1*sin(i*3.7)).multiplyScalar(.95+.07*sin(i*2.3));body.setColorAt(i,c);ends.setColorAt(i,c)})
 low.forEach(({x,y,z,a=0,s=1,roll=0},i)=>{o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.set(s,s,s*(abs(sin(roll))>.7?H/D:1));o.updateMatrix();loose.setMatrixAt(i,o.matrix)})
 for(const m of g.children)m.computeBoundingSphere();return g
}

// ---- Glass cloches ----------------------------------------------------------------------------
export function cloches({mat,list}){
 const g=new T.Group(),n=list.length,glass=mat(0xd8efe6,{transparent:true,opacity:.3,roughness:.08,side:T.DoubleSide,depthWrite:false})
 // Clear in the middle, thick and green at the edge, with a window of light on it.
 glass.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 bell;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbell=position;')
   s.fragmentShader='varying vec3 bell;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {float edge=1.-abs(dot(normal,normalize(vViewPosition)));float round=atan(bell.x,bell.z);
    float pane=smoothstep(.0,.05,sin(round*1.+.6)-.8)*smoothstep(1.,1.5,bell.y)*smoothstep(5.4,4.6,bell.y)*(1.-.75*smoothstep(.04,.02,abs(bell.y-3.2)))*(1.-.75*smoothstep(.05,.03,abs(sin(round+.6)-1.)*8.));
    float foot=smoothstep(.55,.3,bell.y);
    diffuseColor.a=clamp(.07+.62*edge*edge*edge+.3*pane+.4*foot,0.,.85);
    totalEmissiveRadiance+=vec3(.75,.85,.8)*(.16*edge*edge+.4*pane)+vec3(.05,.12,.09)*foot;}`)
 }
 glass.customProgramCacheKey=()=>'cloche'
 const bell=turned([[2.95,.02],[3.05,.12],[3.02,.26],[2.86,.36],[2.78,.8],[2.7,1.8],[2.62,3],[2.45,4.1],[2.1,4.95],[1.5,5.55],[.8,5.82],[.35,5.9]],40)
 // The knob is solid glass; under the bell two rows of seedlings stand in fine soil.
 const inside=[part(turned([[0,7],[.3,6.97],[.55,6.8],[.66,6.5],[.56,6.22],[.34,6.05],[.36,5.92],[.6,5.84]].reverse(),22),(P,C)=>C.set(0x7fb5a2).lerp(new T.Color(0xe8fff4),ease(6.3,6.9,P.y)*.8+.25*ease(.3,.6,hypot(P.x,P.z))),{uv:null})]
 inside[0]=part(inside[0],(P,C)=>C.set(0x86b99a).lerp(new T.Color(0xeafff6),ease(6.35,6.95,P.y)*.8))
 inside.push(net(24,4,(u,v,P,C)=>{const a=-u*TAU,r=(1-v)*2.7;P.set(cos(a)*r,.02+.3*(1-(r/2.7)**4)+.06*lump(cos(a)*r*3,1,sin(a)*r*3),sin(a)*r);C.set(0x5a3524).multiplyScalar(.85+.25*lump(cos(a)*r*4,2,sin(a)*r*4))}))
 for(const [x,z,h,a0] of [[0,.1,2.9,.3],[-1.3,.7,1.9,1.4],[1.25,.8,2.1,2.2],[.7,-1.3,1.8,.9],[-.9,-1.1,2.2,2.8]]){
   inside.push(limb([[x,.2,z],[x+.08,h*.6,z],[x,h,z+.05]],[[0,.11],[.5,.08],[1,.06]],{sides:6,color:(t,a,C)=>C.set(0xb58a8a).lerp(new T.Color(0x8fb060),t)}))
   for(let i=0;i<6;i++){const a=a0+i*2.4+(i<2?i*.74:0),l=(i<2?.75:1.05-.08*i)*h/2.4,y=i<2?h*.62:h*(.8+.045*i),w=l*(i<2?.3:.36);inside.push(net(4,5,(u,v,P,C)=>{const q=u*2-1,e=sin(PI*clamp(.06+.94*v))**.7*(i<2?1:1+.14*sin(v*16)),X=v*l+.05,Z=q*w*e;P.set(x+cos(a)*X-sin(a)*Z,y+.35*l*v-.5*l*v*v+.12*l*abs(q)*e,z+sin(a)*X+cos(a)*Z);C.set(0x3f7f36).lerp(new T.Color(0x8fb84a),q===0?.75:.12+.3*v)}))}
 }
 const solid=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.55}),a=new T.InstancedMesh(mergeGeometries(inside),solid,n),b=new T.InstancedMesh(bell,glass,n),o=new T.Object3D()
 list.forEach(({x,y,z,a:turn=0,s=1},i)=>{o.position.set(x,y,z);o.rotation.set(0,turn,0);o.scale.setScalar(s);o.updateMatrix();a.setMatrixAt(i,o.matrix);b.setMatrixAt(i,o.matrix)})
 a.castShadow=a.receiveShadow=true;a.name='seedlings';b.name='glass';b.renderOrder=2;a.computeBoundingSphere();b.computeBoundingSphere();g.add(a,b);return g
}

// ---- Rake and fork ----------------------------------------------------------------------------
// Steel that has worked: dark where it was forged, bright towards the tips, a little
// soil and rust between.
const worked=(P,C)=>C.set(0x6f747e).lerp(new T.Color(0xc3c7cc),ease(3.4,.4,P.y)*.8).lerp(new T.Color(0x8a5232),.55*ease(.2,.7,lump(P.x*2,P.y*1.7,P.z*3)))
const shaft=(y0,y1,r)=>limb([[0,y0,0],[.05,(y0+y1)/2,0],[0,y1,0]],[[0,0],[0,r*.8],[.02,r*.95],...Array.from({length:15},(_,i)=>[.04+i/14*.9,r*(1+.1*sin(i/14*PI))]),[.965,r*1.08],[.99,r*.9],[1,r*.5],[1,0]],{sides:16,uv:[.115,(y1-y0)/15,.13],color:(t,a,C,P,j)=>C.set(0xd2a46a).multiplyScalar(t<.1?.7:.94+.08*sin(t*23)).lerp(new T.Color(0x9c6a3c),.35*exp(-(((t-.75)/.12)**2)))})
const tool=(mat,wooden,wood,metal)=>{
 const g=new T.Group(),m=wooden(0xffffff,.65);m.vertexColors=true;g.add(mesh(wood,m,'handle'),mesh(metal,mat(0xffffff,{vertexColors:true,roughness:.42,side:T.DoubleSide}),'head'));return g
}
const collar=(y,h,r)=>[part(turned([[r*.86,0],[r,.05],[r*1.02,h*.7],[r*1.12,h*.72],[r*1.12,h*.9],[r*1.02,h*.94],[r*.98,h]],18).translate(0,y,0),0xd9691f),part(new T.SphereGeometry(.12,10,6).translate(0,y+h*.4,r),0xb9bcc2)]
export function rake({mat,wooden}){
 const metal=[]
 // The bar lies across x, fourteen teeth hang from it and curve a little back.
 metal.push(limb([[-5.4,2.9,0],[5.4,2.9,0]],[[0,0],[0,.3],[.01,.36],[.99,.36],[1,.3],[1,0]],{sides:12,color:(t,a,C,P)=>worked(P,C)}))
 for(let i=0;i<14;i++){const x=(i/13-.5)*10.2;metal.push(limb([[x,2.9,.05],[x,1.5,.22],[x,0,-.25]],[[0,.2],[.2,.21],[.6,.17],[.9,.1],[1,.03],[1,0]],{sides:7,color:(t,a,C,P)=>worked(P,C)}))}
 for(const k of [-1,1])metal.push(limb([[k*4.3,3.1,0],[k*3.1,4.5,0],[k*1,5.4,0],[k*.15,6.7,0]],[[0,.24],[.5,.2],[1,.22]],{sides:9,color:(t,a,C,P)=>worked(P,C)}))
 metal.push(limb([[0,2.9,0],[0,6.7,0]],[[0,.26],[.8,.24],[1,.4]],{sides:10,color:(t,a,C,P)=>worked(P,C)}),...collar(6.2,2.1,.66))
 return tool(mat,wooden,[shaft(6.4,36,.56)],metal)
}
export function fork({mat,wooden}){
 const metal=[],wood=[shaft(10.2,32.8,.6)]
 for(const x of [-2.55,-.85,.85,2.55])metal.push(limb([[x,0,-.1],[x,3.6,.22],[x,6.6,.12],[x*.93,7.9,.02],[x*.55,8.8,0],[x*.1,9.5,0]],[[0,0],[.0,.03],[.05,.16],[.15,.27],[.6,.31],[.85,.34],[1,.36]],{sides:9,flat:.8,color:(t,a,C,P)=>worked(P,C)}))
 metal.push(limb([[0,8.6,0],[0,10.8,0]],[[0,.55],[.3,.42],[.8,.6],[1,.68]],{sides:14,color:(t,a,C,P)=>worked(P,C)}),...collar(10.4,2.4,.7))
 // A yoke of two bent straps holds the grip.
 for(const k of [-1,1])metal.push(limb([[k*.2,31.8,0],[k*.75,33,0],[k*1.6,34,0],[k*1.7,35.4,0]],[[0,.3],[.5,.3],[.9,.34],[1,.2]],{sides:10,color:0xd9691f}))
 metal.push(part(turned([[.7,0],[.72,.1],[.72,.9],[.66,1]],16).translate(0,31.6,0),0xd9691f))
 wood.push(limb([[-1.95,35.1,0],[1.95,35.1,0]],[[0,0],[0,.4],[.06,.5],[.5,.6],[.94,.5],[1,.4],[1,0]],{sides:16,uv:[.115,.3,.255],color:0xd2a46a}))
 return tool(mat,wooden,wood,metal)
}
