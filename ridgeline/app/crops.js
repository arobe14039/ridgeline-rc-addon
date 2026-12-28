// The vegetables of the old kitchen garden, all instanced. Every kind is two
// geometries at most: `solid`, the closed bodies that a truck runs into, and
// `leaf`, all that is soft. They share one picture of veins, stripes and seeds.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {breeze} from './scans.js'
import {foldAway} from './debris.js'
const {sin,cos,PI,abs,max,min,exp,hypot,floor}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const C=h=>new T.Color(h),V=(x,y,z)=>new T.Vector3(x,y,z)
const dice=seed=>()=>(seed=seed*16807%2147483647)/2147483647

// ---- The picture -----------------------------------------------------------------
// Red is light and shade, and also the relief. Green is where a surface turns
// pale: veins, seeds. Leaves are stored as halves, from the midrib to the edge.
const CELLS={cabbage:[0,0,128,256],leaf:[128,128,64,128],corn:[192,128,64,128],melon:[128,0,64,128],seeds:[192,0,64,64],plain:[196,68,24,24],paper:[224,64,32,64],cane:[192,96,32,32]}
const spot=(name,u,v)=>{const [x,y,w,h]=CELLS[name];return [(x+1.5+clamp(u)*(w-3))/256,1-(y+h-1.5-clamp(v)*(h-3))/256]}
let atlas
function draw(g){
 const rand=dice(41)
 g.fillStyle='rgb(205,0,0)';g.fillRect(0,0,256,256)
 const inside=(name,f)=>{const [x,y,w,h]=CELLS[name];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y+h);g.scale(1,-1);f(w,h);g.restore()}
 const line=(pts,wide,style)=>{g.strokeStyle=style;g.lineWidth=wide;g.lineCap=g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
 const puff=(x,y,r,style)=>{const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,style);k.addColorStop(1,style.replace(/[\d.]+\)$/,'0)'));g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2)}
 // A vein lies in a soft crease, with a thin shade at its side.
 const vein=(pts,wide,pale)=>{for(const k of [5,3.2,2])line(pts,wide*k+1,'rgba(120,0,0,.16)');line(pts.map(([x,y])=>[x+wide*.3,y-wide*.6]),wide*1.2,'rgba(90,0,0,.4)');line(pts,wide,`rgba(255,${pale},0,.9)`)}
 inside('cabbage',(w,h)=>{
   for(let i=0;i<260;i++)puff(rand()*w,rand()*h,5+rand()*13,rand()<.5?'rgba(238,0,0,.3)':'rgba(150,0,0,.22)')
   // The fine net first, then the side veins with their forks.
   for(let i=0;i<110;i++){let x=rand()*w,y=rand()*h,a=rand()*PI*2;const p=[[x,y]];for(let k=0;k<4;k++){a+=(rand()-.5)*1.5;x+=cos(a)*5;y+=sin(a)*5;p.push([x,y])}line(p,.9,'rgba(236,40,0,.4)')}
   for(let i=0;i<9;i++){
     const y0=-12+i*25,rise=104-i*6,at=t=>[t*w*1.03,y0+rise*t**1.35*(1-.18*t)+3*sin(t*9+i)]
     for(const [t0,up] of [[.42,26],[.68,-16]]){const [x,y]=at(t0),p=[];for(let k=0;k<=6;k++)p.push([x+k/6*w*.36,y+up*(k/6)**.8+rise*.42*k/6]);vein(p,1.1,130)}
     const p=Array.from({length:16},(_,k)=>at(k/15));vein(p.slice(7),1.5,170);vein(p.slice(0,9),2.7,205)
   }
   g.fillStyle='rgba(110,0,0,.35)';g.beginPath();g.moveTo(0,0);g.lineTo(32,0);g.quadraticCurveTo(9,h*.5,4,h);g.lineTo(0,h);g.fill()
   g.fillStyle='rgb(255,215,0)';g.beginPath();g.moveTo(0,0);g.lineTo(26,0);g.quadraticCurveTo(6,h*.5,1.8,h);g.lineTo(0,h);g.fill()
   for(let i=0;i<5;i++)line([[3+i*4.5,0],[1+i*1.7,h*(.4-i*.05)]],.8,'rgba(190,150,0,.55)')
 })
 inside('leaf',(w,h)=>{
   for(let i=0;i<70;i++)puff(rand()*w,rand()*h,4+rand()*8,rand()<.5?'rgba(240,0,0,.3)':'rgba(140,0,0,.25)')
   for(let i=0;i<7;i++){const y0=5+i*16;vein(Array.from({length:7},(_,k)=>[k/6*w*1.02,y0+27*(k/6)**1.2]),1.3,120);vein([[w*.45,y0+10],[w*.7,y0+13],[w,y0+15]],.6,70)}
   vein([[0,0],[0,h]],3.4,175)
 })
 inside('corn',(w,h)=>{
   for(let x=5;x<w;x+=6.2){line([[x,0],[x,h]],1.6,'rgba(120,0,0,.4)');line([[x+2.4,0],[x+2.4,h]],1.2,'rgba(245,40,0,.55)')}
   for(let i=0;i<30;i++)puff(rand()*w,rand()*h,6+rand()*12,rand()<.5?'rgba(235,0,0,.25)':'rgba(140,0,0,.25)')
   line([[8,0],[6,h]],4,'rgba(100,0,0,.45)');g.fillStyle='rgb(250,190,0)';g.beginPath();g.moveTo(0,0);g.lineTo(8,0);g.lineTo(3,h);g.lineTo(0,h);g.fill()
 })
 // From the middle of one dark stripe to the middle of the pale one beside it.
 inside('melon',(w,h)=>{
   g.fillStyle='rgb(225,60,0)';g.fillRect(0,0,w,h)
   for(let i=0;i<60;i++)puff(rand()*w,rand()*h,3+rand()*6,rand()<.5?'rgba(255,110,0,.45)':'rgba(170,0,0,.4)')
   const edge=[];for(let y=0;y<=h;y+=2)edge.push([25+6*sin(y*.21)+4*sin(y*.53+1)+5*(rand()-.5),y])
   g.fillStyle='rgba(150,10,0,.6)';g.beginPath();g.moveTo(0,0);for(const [x,y] of edge)g.lineTo(x+7,y);g.lineTo(0,h);g.fill()
   g.fillStyle='rgb(92,0,0)';g.beginPath();g.moveTo(0,0);for(const [x,y] of edge)g.lineTo(x,y);g.lineTo(0,h);g.fill()
   for(let i=0;i<16;i++){const y=rand()*h;line([[20,y],[36+rand()*8,y+6-rand()*12],[48+rand()*12,y+10-rand()*20]],1.5,'rgba(110,0,0,.6)')}
   for(let i=0;i<26;i++)puff(rand()*18,rand()*h,3+rand()*4,'rgba(135,0,0,.5)')
 })
 inside('seeds',(w,h)=>{
   g.fillStyle='rgb(225,0,0)';g.fillRect(0,0,w,h)
   for(let j=0;j<4;j++)for(let i=0;i<5;i++){const x=(i+.5*(j%2))*w/4,y=(j+.5)*h/4;puff(x,y,7.5,'rgba(110,0,0,.95)');g.fillStyle='rgb(255,235,0)';g.beginPath();g.ellipse(x,y,1.7,2.8,0,0,7);g.fill()}
 })
 inside('paper',(w,h)=>{for(let i=0;i<15;i++){const x=rand()*w,b=(rand()-.5)*7;line([[x,0],[x+b,h*.5],[x+b*.4,h]],.7+rand()*1.4,rand()<.55?'rgba(125,0,0,.45)':'rgba(255,90,0,.45)')}})
 inside('cane',(w,h)=>{for(let i=0;i<18;i++){const x=rand()*w;line([[x,0],[x+2*rand(),h]],1,rand()<.5?'rgba(150,0,0,.4)':'rgba(245,40,0,.4)')}})
 g.fillStyle='rgb(255,0,0)';g.fillRect(193,65,30,30)
}
const picture=paint=>{
 if(atlas)return atlas
 if(paint)atlas=paint(256,256,draw)
 else{const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));atlas=new T.CanvasTexture(c);atlas.anisotropy=8}
 atlas.colorSpace=T.NoColorSpace;atlas.wrapS=atlas.wrapT=T.ClampToEdgeWrapping
 return atlas
}

// ---- Materials --------------------------------------------------------------------
function dress(mat,paint,soft){
 const map=picture(paint),m=mat(0xffffff,{vertexColors:true,map,bumpMap:map,bumpScale:1.3,roughness:soft?.62:.5,side:soft?T.DoubleSide:T.FrontSide})
 m.onBeforeCompile=s=>{
   // The last line moves the test for shade to the side that is seen, or the
   // backs of leaves would shade themselves.
   if(soft){
     s.uniforms.breeze=breeze
     s.vertexShader='uniform float breeze;attribute float sway;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      {vec3 root=instanceMatrix[3].xyz;float gust=.6+.4*sin(breeze*.41+root.x*.04+root.z*.05),turn=root.x*.31+root.z*.23+position.y*.35;
       transformed+=sway*gust*vec3(sin(breeze*1.5+turn+position.z*.5),.55*sin(breeze*2.1+turn*1.7+position.x*.6),cos(breeze*1.25+turn+position.x*.4));
       transformed.xz+=sway*.22*vec2(sin(breeze*5.3+position.z*2.1+turn),cos(breeze*4.7+position.x*2.3+turn));}
      #endif`).replace('#include <shadowmap_vertex>',`transformedNormal*=dot(transformedNormal,mvPosition.xyz)>0.?-1.:1.;
      #include <shadowmap_vertex>`)
   }
   // The picture tints the plant's own color, and its veins fade towards cream.
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`vec3 ink=diffuseColor.rgb;diffuseColor.rgb=vColor.rgb*(ink.r*1.32-.06);
     diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*.62+vec3(.3,.33,.2),ink.g*.72);`)
   // A leaf between the eye and the low sun glows.
   if(soft)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=diffuseColor.rgb*vec3(.05,.055,.02);
     #if NUM_DIR_LIGHTS>0
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.55,.16)*smoothstep(0.,.9,-dot(normal,directionalLights[0].direction));
     #endif`)
 }
 m.customProgramCacheKey=()=>'crops'+soft
 return soft?foldAway(m):m
}

// ---- Shapes -----------------------------------------------------------------------
// A sheet of R by S cells: f(t,u) gives [x,y,z, u,v in the picture, color, sway].
// `round` closes it, so its first and last columns share their normals.
function sheet(R,S,f,round){
 const xyz=[],uv=[],rgb=[],sway=[],ix=[],n=S+1
 for(let i=0;i<=R;i++)for(let j=0;j<=S;j++){const [x,y,z,at,c,k=0]=f(i/R,j/S);xyz.push(x,y,z);uv.push(...at);rgb.push(c.r,c.g,c.b);sway.push(k)}
 const same=(a,b)=>hypot(xyz[a*3]-xyz[b*3],xyz[a*3+1]-xyz[b*3+1],xyz[a*3+2]-xyz[b*3+2])<1e-5
 for(let i=0;i<R;i++)for(let j=0;j<S;j++){const q=i*n+j,w=q+n;if(!same(q,q+1))ix.push(q,w,q+1);if(!same(w,w+1))ix.push(w,w+1,q+1)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('sway',new T.Float32BufferAttribute(sway,1))
 g.setIndex(ix);g.computeVertexNormals()
 if(round){
   const N=g.attributes.normal,v=V(0,0,0)
   for(let i=0;i<=R;i++){
     const a=i*n,b=a+S
     if(same(a,a+1)){v.set(0,0,0);const m=i?a-n:a+n;for(let j=0;j<S;j++)v.add(V(N.getX(m+j),N.getY(m+j),N.getZ(m+j)));v.normalize();for(let j=0;j<=S;j++)N.setXYZ(a+j,...v)}
     else{v.set(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,...v);N.setXYZ(b,...v)}
   }
 }
 return g
}
// Turned about y from [radius,height] pairs. `col(t,a)` is its color.
const turned=(line,S,col,at=(t,a)=>spot('plain',.5,.5),warp=(t,a)=>1)=>sheet(line.length-1,S,(t,u)=>{
 const [r,y]=line[Math.round(t*(line.length-1))],a=u*PI*2,k=r*warp(t,a)
 return [-sin(a)*k,y,cos(a)*k,at(t,u),col(t,a)]
},true)
const ball=(R,S,rx,ry,col,at)=>turned(Array.from({length:R+1},(_,i)=>[i%R?rx*sin(i/R*PI):0,-ry*cos(i/R*PI)]),S,col,at)
// The picture `n` times around, each time mirrored so that no seam shows. The
// sides must be a multiple of 2n.
const fold=(u,n)=>abs((u*n)%1*2-1)
// A stem through the points, closed at both ends unless it is `open`.
function stalk(points,R,S,wide,col,{at=()=>spot('plain',.5,.5),open=false}={}){
 const line=new T.CatmullRomCurve3(points.map(p=>V(...p))),{normals,binormals}=line.computeFrenetFrames(R),P=line.getPoints(R),n=open?R:R+2
 return sheet(n,S,(t,u)=>{
   const i=Math.round(t*n),k=open?i:clamp(i-1,0,R),end=!open&&(i===0||i===n),a=u*PI*2,r=end?0:wide(k/R),p=P[k]
   return [p.x+(cos(a)*normals[k].x-sin(a)*binormals[k].x)*r,p.y+(cos(a)*normals[k].y-sin(a)*binormals[k].y)*r,p.z+(cos(a)*normals[k].z-sin(a)*binormals[k].z)*r,at(k/R,u),col(k/R,a)]
 },true)
}
// A thin stem that costs little: a strip folded lengthwise.
function strip(points,R,w,col){
 const line=new T.CatmullRomCurve3(points.map(p=>V(...p))),d=V(0,0,0),up=V(0,1,.01)
 return sheet(R,2,(t,u)=>{const p=line.getPoint(t),s=u*2-1;d.copy(line.getTangent(t)).cross(up).normalize();const n=d.clone().cross(line.getTangent(t));p.addScaledVector(d,s*w).addScaledVector(n,-abs(s)*w);return [p.x,p.y,p.z,spot('plain',.5,.5),col]})
}
// A leaf that runs along +z. `rib(t)` gives the midrib as [z,y], `half(t)` the
// half width, `lift` raises the edges, `wave` ruffles them, `teeth` notches
// them. Its rows are closer at both ends, so that few of them draw a round outline.
const egg=(p,q)=>t=>max(0,sin(PI*t**p)-1e-9)**q
const blade=({R,S=2,rib,half,lift=.25,wave=0,turns=2,teeth=0,col,cell='leaf',phase=0,even=false})=>sheet(R,S,(t0,u)=>{
 const s=u*2-1,e=abs(s),t=even?t0**1.2:(1-cos(PI*t0))/2,d=.01,[z,y]=rib(t),[z1,y1]=rib(min(1,t+d)),[z0,y0]=rib(max(0,t-d)),l=hypot(z1-z0,y1-y0)||1,w=half(t)*(1+(Math.round(t0*R)%2?teeth:-teeth))
 const h=lift*e*w+wave*e*e*w*sin(t*turns*PI*2+s*1.7+phase)
 return [s*w,y+(z1-z0)/l*h,z-(y1-y0)/l*h,spot(cell,e*.97,t),col(t,e)]
})
const mover=new T.Object3D()
// Moves a shape. Turns first about its own length and pitch, then about y.
const put=(g,x=0,y=0,z=0,{a=0,pitch=0,roll=0,s=1}={})=>{mover.position.set(x,y,z);mover.rotation.set(-pitch,a,roll,'YXZ');mover.scale.setScalar(s);mover.updateMatrix();return g.applyMatrix4(mover.matrix)}
// Each point gives way by how far it is from where its leaf holds on.
const hold=(g,x,y,z,k,most=9)=>{const p=g.attributes.position,s=g.attributes.sway;for(let i=0;i<p.count;i++)s.setX(i,k*min(most,hypot(p.getX(i)-x,p.getY(i)-y,p.getZ(i)-z))**1.3);return g}
// Darker towards the inside and the soil, where little light arrives.
const shade=(g,f)=>{const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const k=f(p.getX(i),p.getY(i),p.getZ(i));c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)}return g}
const join=list=>{const g=mergeGeometries(list);for(const o of list)o.dispose();return g}

const HEADS={
 green:{low:0x1c4a3e,high:0x34705a,rim:0x7fa886,wrap:0x4c8450,core:0xa3bf78},
 red:{low:0x35264c,high:0x5c3468,rim:0x96608e,wrap:0x5e2a5e,core:0x8a4a7c}
}
// Tight leaves wrap the ball and overlap. Around it four big ones lie over the
// soil and three stand up.
function cabbage(tone='green'){
 const {low,high,rim,wrap,core}=Object.fromEntries(Object.entries(HEADS[tone]).map(([k,v])=>[k,C(v)])),c=C(0),leaves=[],Y=1.98
 const solid=ball(7,16,1.68,1.68,t=>c.copy(core).multiplyScalar(mix(.35,.9,ease(.2,.75,t))),(t,u)=>spot('cabbage',fold(u,4),t)).translate(0,Y,0)
 // An outline like an egg with the blunt end up: [along, half width].
 const outline=(t,blunt,foot)=>{const p=t*PI,L=((1-cos(p))/2)**.86;return [L,max(foot*(1-t*1.4),t===1?0:sin(p*mix(1,.94,t))**blunt)]}
 // `e` is how far a point is from the midrib, and nothing at the tip, where all meet.
 for(let i=0;i<4;i++){
   const a=i*PI/2+.55+.25*sin(i*3),out=i/3,over=[2.75,2.4,2.62,2.3][i]
   leaves.push(sheet(9,6,(t,u)=>{
     const s=u*2-1,[L,W]=outline(t,.62,.3),e=abs(s)*W,m=max(e**4,ease(.8,1,L)),b=1.22*W*s,q=2.5-over*L+.12*b
     const r=1.76+.07*i+(i===3?m*(.13+.06*sin(b*3+L*7)):0)
     c.copy(wrap).lerp(core,mix(.8,.15,out)*ease(.25,.9,L)).lerp(rim,.5*m).multiplyScalar(mix(.4,1,ease(.1,.55,L)))
     return [-sin(b)*r,Y+cos(q)*cos(b)*r,sin(q)*cos(b)*r,spot('cabbage',abs(s)*.98,L-.2*e*e),c]
   }).rotateY(a))
 }
 for(let i=0;i<7;i++){
   const a=i<4?i*PI/2+.3+.2*sin(i*4):(i-4)*PI*2/3+.95,open=[.42,.2,.5,.3,.95,.75,.86][i],size=1-.05*(i%3)
   leaves.push(sheet(10,6,(t,u)=>{
     const s0=u*2-1,s=Math.sign(s0)*abs(s0)**.8,[L,W]=outline(t,.72,.24),e=abs(s)*W,m=max(e**3*ease(.15,.5,L),ease(.7,1,L)),b=.84*W*s
     // Out along the soil, up beside the ball, and slowly over again at the tip.
     const r=.45+mix(2.35,2.95,1-open)*L**.8*size+.19*m*sin(b*4.4+L*7+i*2.1)+.34*e**3+.25*ease(.7,1,L)*open,y=.16+mix(.8,2.75,open)*(ease(-.25,.95,L)-.155)*1.18-.2*ease(.72,1,L)+.25*m*cos(b*5+L*6+i)-1.05*open*e*e*L+.4*(1-open)*e*e
     c.copy(low).lerp(high,ease(.15,.9,L)).lerp(rim,.6*m*m).multiplyScalar(mix(.45,1,ease(.12,.6,L)))
     return [sin(b)*r,y,cos(b)*r,spot('cabbage',abs(s)*.98,L-.16*e*e),c,.055*L*L*(1+m)]
   }).rotateY(a))
 }
 return {solid,leaf:join(leaves)}
}
function lettuce(){
 const c=C(0),deep=C(0x3f7a2e),light=C(0x8fba48),heart=C(0xb4c96c),leaves=[]
 const solid=ball(4,8,.95,1.1,t=>c.copy(heart).multiplyScalar(.7),(t,u)=>spot('cabbage',fold(u,2),t)).translate(0,1.1,0)
 for(const [n,reach,tall,wide,from] of [[6,2.15,1.1,.72,0],[5,1.5,2.1,.8,.45],[3,.8,2.75,1.15,.85]])for(let i=0;i<n;i++)leaves.push(sheet(2,12,(t0,u)=>{
   const s=u*2-1,e=abs(s),t=t0**.7,L=t*(1-.3*e*e-.12*e**6),m=max(e**3,t**3),b=wide*s*(.42+.58*sin(L*PI*.5)),q=u*PI*4.6+i*2+from*3,frill=sin(q)*m
   const r=.35+reach*sin(L*PI/2)**.9+mix(.17,.3,from)*frill+.2*m,y=.15+tall*L**(1.5-from*.6)+mix(.32,.1,from)*cos(q)*m-.3*m*(1-from)
   c.copy(deep).lerp(light,.1+.75*m+.15*frill).lerp(heart,.4*from*(1-m)+.12*from).multiplyScalar(mix(.45,1.04,ease(.05,.8,L)))
   return [sin(b)*r,y,cos(b)*r,spot('cabbage',e*.6,.3+L*.6-.2*e*e),c,.05*L*L]
 }).rotateY(i/n*PI*2+from*1.1))
 return {solid,leaf:join(leaves)}
}
// A leaflet cut into fine points, like a comb with teeth on both sides, along +z.
function comb(l,w,n,a,b){
 const xyz=[],rgb=[],N=[],k=l*.82/n,tri=(...p)=>{for(const [x,y,z,c] of p){xyz.push(x,y,z);rgb.push(c.r,c.g,c.b);N.push(.35*Math.sign(x),.9,0)}}
 for(let i=0;i<n;i++)for(const s of [-1,1]){const z=i*k,r=w*(1-.55*i/n),p=[0,0,z,a],q=[0,0,z+k*.62,a],o=[s*r,.12*r,z+k*.75+r*.75,b];s>0?tri(p,q,o):tri(p,o,q)}
 tri([-l*.035,0,0,a],[0,0,l,b],[l*.035,0,0,a])
 const g=new T.BufferGeometry(),count=xyz.length/3
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(Array.from({length:count},()=>spot('plain',.5,.5)).flat(),2))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('sway',new T.Float32BufferAttribute(new Float32Array(count),1));g.setIndex([...Array(count).keys()])
 return g
}
// A feathery frond along the points: a stem and pairs of combs.
function frond(points,{pairs,long,wide,stem,low,high,from=.3,teeth=3}){
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),a=C(low),b=C(high),list=[strip(points,3,wide,C(stem))]
 for(let i=0;i<=pairs;i++)for(const side of i<pairs?[-1,1]:[0]){
   const t=min(1,from+(1-from)*(i+(side>0?.3:0))/pairs),p=curve.getPoint(t),d=curve.getTangent(t),l=long*(1-.6*(i/pairs)**1.2),k=.15+.6*t
   list.push(put(comb(l,l*.36,teeth,a.clone().lerp(b,k*.5),a.clone().lerp(b,k+.2)),p.x,p.y,p.z,{a:Math.atan2(d.x,d.z)+side*.95,pitch:Math.asin(clamp(d.y,-1,1))*(side?.6:1)-.1,roll:side*.35}))
 }
 return join(list)
}
function carrot(){
 const c=C(0),root=C(0xe06a14),pale=C(0xb8541c),green=C(0x66863a)
 const solid=turned([[0,-.6],[.5,-.5],[.7,.1],[.69,.45],[.5,.68],[.22,.7],[0,.62]],12,(t,a)=>c.copy(root).lerp(pale,.5*(1-t)+.2*sin(a*3)).lerp(green,.8*ease(.72,.9,t)),(t,u)=>spot('paper',t,fold(u,2)),(t,a)=>1+.035*sin(a*5+t*4)),list=[]
 for(let i=0;i<6;i++){
   const a=i*2.4,out=.9+.9*(i%3)/2,h=7-1.6*((i*2)%5)/4,x=sin(a),z=cos(a)
   list.push(hold(frond([[x*.1,.6,z*.1],[x*out*.35,h*.42,z*out*.35],[x*out*.9,h*.84,z*out*.9],[x*out*1.6,h*.98,z*out*1.6]],{pairs:6,long:2.1,wide:.06,stem:0x7a9444,low:0x2f6a28,high:0x6a9c3c,from:.3}),0,.6,0,.02))
 }
 return {solid,leaf:shade(join(list),(x,y,z)=>mix(.55,1,ease(.5,4.5,y)))}
}
function corn(){
 const c=C(0),green=C(0x4c7834),joint=C(0x9aa858),foot=C(0x6e4c40),solids=[],soft=[],NODE=6.2
 // Seven joints. Each length of stalk is a little slimmer than the one below.
 const line=[[0,-1],[.36,-1]];for(let i=1;i<7;i++){const y=i*NODE,r=.36-.034*i;line.push([r+.02,y-.35],[r*1.16+.02,y])}line.push([.09,43],[0,43.05])
 solids.push(turned(line,8,(t,a)=>{const i=Math.round(t*(line.length-1)),y=line[i][1];return c.copy(green).lerp(foot,.75*(1-ease(-1,6,y))).lerp(joint,i>2&&i%2?.7:.1)},(t,u)=>spot('cane',fold(u,2),t)))
 // Prop roots hold it up like the ropes of a mast.
 for(let i=0;i<4;i++){const a=i*PI/2+.3,r=.95+.25*(i%2),h=1+.45*(i%2);solids.push(stalk([[sin(a)*.2,h,cos(a)*.2],[sin(a)*r*.65,h*.62,cos(a)*r*.65],[sin(a)*r,-.4,cos(a)*r]],2,3,t=>.1-.02*t,t=>c.set(0x8c6a50).lerp(C(0x6d7f3a),.5*(1-t)),{open:true}))}
 for(let i=0;i<8;i++){
   const y=[5.2,9,13.2,17.6,23,28.6,34,39][i],a=i*PI+.5*sin(i*2.3)+i*.14,l=[9,14,16,17,17,15,12,8][i],dry=i?0:.8,up=i?6.4-.3*i:3,down=i?8.6+1.5*sin(i*2):5.4
   const rib=t=>[l*(1.06*t-.16*t*t),up*(2.2*t-1.2*t*t)-down*t**2.4]
   const g=blade({R:10,even:true,rib,half:t=>t>.995?0:1.2*(i?1:.7)*(.42+.58*ease(0,.22,t))*(1-t**2.2)**.85,lift:.38,wave:.16,turns:2.2,phase:i,cell:'corn',col:(t,e)=>c.set(0x28602c).lerp(C(0x65943a),.55*t+.2*e).lerp(C(0xa8884c),max(dry*ease(.05,.5,t),.75*ease(.88,1,t))).multiplyScalar(mix(.65,1,ease(0,.12,t)))})
   soft.push(hold(put(g,sin(a)*.16,y,cos(a)*.16,{a}),0,y,0,.022,14))
 }
 // The ears: green husks, one of them open, and the silk.
 for(const [y,a,open] of [[13.4,.9,1],[19.4,3.9,0]]){
   const parts=[],lean=.36,husk=t=>c.set(0x6a9040).lerp(C(0xa9b868),.45*t)
   parts.push(turned(open?[[0,-.3],[.5,.2],[.86,1.3],[.86,2.4],[.74,3.1],[0,3.2]]:[[0,-.3],[.6,.25],[.88,1.8],[.72,3.7],[0,5.7]],8,husk,(t,u)=>spot('corn',fold(u,4),t)))
   if(open){
     parts.push(turned([[.74,2.6],[.72,3.6],[.62,4.8],[.38,5.7],[0,6.1]],8,t=>c.set(0xe8a426).lerp(C(0xf4cf62),.5*t),(t,u)=>spot('seeds',fold(u,2),fold(t,2))))
     for(const b of [0,2.1,4.2])soft.push(put(put(blade({R:4,rib:t=>[.74+1.9*t*t,1.9+4.4*t-2*t*t],half:t=>.66*egg(.8,.7)(.25+.75*t),lift:-.3,cell:'corn',col:husk}),0,0,0,{a:b+.5}),sin(a)*.25,y,cos(a)*.25,{a,pitch:-lean}))
   }
   for(let k=0;k<3;k++)soft.push(hold(put(put(strip([[0,0,.05],[0,.8,.2+.1*(k%3)],[0,.7-.4*(k%2),.7+.25*(k%3)]],2,.07,c.set(k%2?0xa8632e:0x74391f).clone()),0,open?5.8:5.5,0,{a:k*2.1}),sin(a)*.25,y,cos(a)*.25,{a,pitch:-lean}),0,y,0,.012))
   solids.push(put(join(parts),sin(a)*.25,y,cos(a)*.25,{a,pitch:-lean}))
 }
 for(let k=0;k<5;k++){const a=k*2.4,o=k?2.2+.6*(k%2):.2,h=k?47-.9*(k%3):48;soft.push(hold(stalk([[0,42.6,0],[sin(a)*o*.45,45-.3*(k%2),cos(a)*o*.45],[sin(a)*o*1.45,h-1+(k?0:1),cos(a)*o*1.45]],2,3,t=>[.08,.2,.05][Math.round(t*2)],t=>c.set(0xa8954c).lerp(C(0xd8bc74),t),{open:true}),0,42,0,.03))}
 return {solid:join(solids),leaf:join(soft)}
}
// A bamboo cane, thicker at its joints, that stands in the soil.
function cane(a,b,r,joints,S){
 const c=C(0),light=C(0xb48c4c),dark=C(0x6e4a28),R=joints*2
 return stalk([a,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],b],R,S,t=>r*(1.05-.2*t)*(Math.round(t*R)%2?1:1.18),t=>c.copy(light).lerp(dark,Math.round(t*R)%2?.05:.6),{at:(t,u)=>spot('cane',fold(u,1),fold(t,2))})
}
// Two turns of string around whatever stands at x, z.
const twine=(x,y,z,r,R=10)=>{const c=C(0);return stalk(Array.from({length:9},(_,j)=>{const a=j*PI/2;return [x+sin(a)*r,y+j*.045+.1*sin(a),z+cos(a)*r]}),R,3,()=>.085,t=>c.set(0xb08a50).multiplyScalar(.85+.3*(Math.round(t*R)%2)))}
function tomato(){
 const c=C(0),wind=y=>[.42*sin(y*.24+.6),y,.42*cos(y*.24+.6)],soft=[],stem=C(0x55803a)
 const solids=[cane([0,-1,0],[.15,38,-.1],.27,3,6),stalk([-1,4,9,14,19,24,29,35].map(wind),9,4,t=>.27-.17*t,t=>c.set(0x486a34).lerp(C(0x6d943e),t)),...[6.2,20].map(y=>twine(.2*sin(y*.24+.6),y,.2*cos(y*.24+.6),.52,8))]
 for(let i=0;i<7;i++){
   const y=4+i*4.8,a=i*2.4+.4,l=(i>5?5.4:7.6)*(1-.07*(i%3)),[x,,z]=wind(y),rib=t=>[l*t*(1-.1*t),l*(.5*t-.62*t*t)],list=[strip([0,.4,.7,1].map(t=>[0,rib(t)[1],rib(t)[0]]),2,.08,stem)]
   for(const [t,side,s] of [[.38,-1,.8],[.44,1,.84],[.7,-1,.86],[.76,1,.8],[.95,0,1.05]]){
     const [q,h]=rib(t);list.push(put(blade({R:5,teeth:.13,rib:t=>[t,.12*t-.32*t*t],half:t=>.36*egg(.72,.8)(t),lift:.3,col:(t,e)=>c.set(0x1f5228).lerp(C(0x4c8236),.3*t+.45*e)}),0,h,q,{a:side*1.05,pitch:-.25-.2*t,roll:side*.2,s:3.7*s*l/7.6}))
   }
   soft.push(hold(put(join(list),x,y,z,{a}),x,y,z,.02))
 }
 // Trusses of fruit, ripest at the bottom.
 const ripe=[0xb81a10,0xc4260f,0xd65f14,0x7c9a34]
 for(const [y,a,n,S] of [[8.2,1.2,3,12],[17.4,3.7,2,10],[26,5.9,2,10]]){
   const [x,,z]=wind(y),list=[strip([[0,0,0],[0,.5,.8],[0,-.5,1.45],[0,-2,1.5]],4,.08,stem)],fine=[[0,-.84],[.64,-.65],[.98,-.05],[.8,.55],[.3,.7],[0,.55]],rough=[[0,-.84],[.75,-.5],[.95,.2],[.5,.72],[0,.55]]
   for(let k=0;k<n;k++){
     const r=(S>10?1.02:.95)-.09*k,own=ripe[min(3,k+(y>10?1:0)+(y>20?1:0))],px=[-.78,.88,.02][k],py=[-1.1,-1.35,-2.75][k],pz=[1.35,1.5,1.45][k]
     list.push(turned((S>10?fine:rough).map(([q,h])=>[q*r,h*r]),S,(t,b)=>c.set(own).lerp(C(0xcc7a24),.4*ease(.72,1,t)).multiplyScalar(.9+.1*cos(b*4)),undefined,(t,b)=>1+.03*cos(b*4)).translate(px,py,pz))
     for(let q=0;q<5;q++)list.push(put(sheet(1,1,(t,u)=>[(u-.5)*.34*(1-t),.12*t,t*.74*r,spot('plain',.5,.5),c.set(0x3f7030)]),px,py+.7*r,pz,{a:q*1.257,pitch:-.2}))
   }
   soft.push(hold(put(join(list),x,y,z,{a}),x,y,z,.012))
 }
 return {solid:join(solids),leaf:join(soft)}
}
function beans(){
 const c=C(0),solids=[],soft=[],n=5,TOP=42.5,R=7,rand=dice(9),green=C(0x5c8638)
 const on=(i,y)=>{const a=i/n*PI*2+.31,r=R*(1-y/TOP);return [sin(a)*r,y,cos(a)*r]}
 for(let i=0;i<n;i++)solids.push(cane(on(i,-1),on(i,45.2+.8*(i%2)),.29,1,6))
 // Twine where they cross.
 solids.push(twine(0,42.2,0,.64,12))
 for(let i=0;i<n;i++){
   const wind=y=>{const p=on(i,y),a=y*.5+i*1.3;return [p[0]+sin(a)*.36,y,p[2]+cos(a)*.36]},face=i/n*PI*2+.31
   soft.push(stalk(Array.from({length:15},(_,k)=>wind(-.4+k*2.95)),10,3,t=>.13-.06*t,t=>c.set(0x4a6c30).lerp(C(0x6d943e),t),{open:true}))
   for(let k=0;k<5;k++){
     const y=2.8+k*7.6+rand()*2.4+(i%2)*1.6,p=wind(y),a=face+(k%2?1.15:-1.15)+(rand()-.5)*1.1,s=3.9*(1-.07*k)*(.88+.22*rand()),l=1.4+.8*rand(),list=[strip([[0,0,0],[0,.8,l*.5],[0,.85,l]],1,.07,green)]
     for(const side of [-1,0,1])list.push(put(blade({R:5,rib:t=>[t,.08*t-.34*t*t],half:t=>.43*egg(.62,.75)(t),lift:.24,col:(t,e)=>c.set(0x1f5428).lerp(C(0x548a34),.35*t+.4*e)}),side*.08,.84,l+(side?-.1:.05),{a:side*1.4,pitch:-.5,roll:side*.18,s:s*(side?.92:1)}))
     soft.push(hold(put(join(list),...p,{a}),...p,.026))
   }
   for(const k of i%2?[1]:[0]){
     // Beans hang in pairs, with a small bend.
     const y=9+k*12+rand()*4,p=wind(y),a=face+(rand()-.5)*2.4,g=[]
     for(const side of [-1,1])g.push(stalk([[0,0,0],[side*.22,-.5,.6],[side*.36,-2.6,.75],[side*.22,-4.7,1.1]],3,3,t=>[.07,.3,.28,.03][Math.round(t*3)],t=>c.set(0x55822f).lerp(C(0x7da044),t),{open:true}))
     soft.push(hold(put(join(g),...p,{a}),...p,.02))
   }
   for(const y of i%3?[12+i*2.4,27+rand()*5]:[20+rand()*5]){
     // Red flowers on a spike.
     const p=wind(y),spike=[strip([[0,0,0],[0,.9,1],[0,3,1.6]],1,.05,green)]
     for(let q=0;q<4;q++)spike.push(put(sheet(1,2,(t,u)=>{const s=u*2-1;return [s*(t?.46:.16),t*.3-abs(s)*.2,t*.62,spot('plain',.5,.5),c.set(t?0xd23a20:0x8c1c18)]}),0,1+q*.38,1.05+q*.12,{a:q*2.4,pitch:.35}))
     soft.push(hold(put(join(spike),...p,{a:face+1.7}),...p,.02))
   }
 }
 return {solid:join(solids),leaf:join(soft)}
}
function strawberry(){
 const c=C(0),list=[],stem=C(0x76883e)
 for(let i=0;i<6;i++){
   const a=i*2.4,o=1.05+.35*(i%2),h=1.3+.8*((i*3)%4)/3,g=[strip([[0,0,0],[0,h*.65,o*.4],[0,h,o]],1,.08,stem)]
   for(const side of [-1,0,1])g.push(put(blade({R:5,teeth:.08,rib:t=>[t,.14*t-.3*t*t],half:t=>.47*egg(.95,.6)(t),lift:.3,col:(t,e)=>c.set(0x1d5030).lerp(C(0x4c8438),.3*t+.45*e)}),side*.08,h,o-.05,{a:side*1.5,pitch:-.1,roll:side*.12,s:1.42}))
   list.push(hold(put(join(g),0,0,0,{a}),0,0,0,.025))
 }
 for(const [a,o,y,s,ripe] of [[.5,2.05,.6,1.05,1],[1.3,2.1,.5,.85,.2],[3.6,2.05,.6,1,1]]){
   const g=[turned([[0,-.7],[.24,-.56],[.47,-.14],[.53,.18],[.36,.42],[0,.48]],12,t=>c.set(ripe>.5?0xb8160f:0xc8a868).lerp(C(0xd88a58),.3*ease(.75,1,t)),(t,u)=>spot('seeds',fold(u,3),t))]
   for(let q=0;q<6;q++)g.push(put(sheet(1,1,(t,u)=>[(u-.5)*.3*(1-t),.1*t,t*.55,spot('plain',.5,.5),c.set(0x4a7c36)]),0,.46,0,{a:q*1.047,pitch:-.3}))
   list.push(put(join([put(join(g),0,0,0,{pitch:.5,s}),strip([[0,.42*s,.2],[0,1.2,-.5],[0,.3,-o+.1]],3,.055,stem)]),sin(a)*o,y,cos(a)*o,{a}))
 }
 for(const [a,o,y] of [[2.3,1.5,2.3],[5.4,1.35,2.45]]){
   const g=[];for(let q=0;q<5;q++)g.push(put(sheet(2,2,(t,u)=>{const s=u*2-1;return [s*[.08,.29,.16][Math.round(t*2)],.12*t*t+.05*abs(s),.08+t*.5-(t===1?.07*abs(s):0),spot('plain',.5,.5),c.set(0xe8e0d0).multiplyScalar(.84+.16*t)]}),0,0,0,{a:q*1.257}))
   g.push(turned([[.2,-.02],[.17,.12],[0,.17]],7,()=>c.set(0xd8961e)))
   list.push(hold(put(join([put(join(g),0,0,0,{pitch:-.45}),strip([[0,-.02,0],[0,-.8,-.2],[0,-y,-o]],2,.05,stem)]),sin(a)*o,y,cos(a)*o,{a}),0,0,0,.02))
 }
 return {leaf:shade(join(list),(x,y,z)=>mix(.6,1,ease(.1,1.3,y)))}
}
// The body of a melon with its middle at the origin, radius 1.
function fruit(rows=12,sides=24){
 const c=C(0),skin=C(0x7c9c4c),pole=C(0xa8a05c)
 return turned(Array.from({length:rows+1},(_,i)=>{const q=i/rows*PI;return [i%rows?sin(q):0,-.94*cos(q)+(i===rows?-.05:0)]}),sides,(t,a)=>c.copy(skin).lerp(pole,.6*ease(.35,0,min(t,1-t)*2.6)).multiplyScalar(mix(.82,1,ease(0,.4,t))),(t,u)=>spot('melon',fold(u,12),t))
}
const nub=()=>{const c=C(0);return stalk([[0,.86,0],[.02,.98,.02],[.1,1.08,.05],[.22,1.1,.06]],2,4,t=>.075-.03*t,t=>c.set(0x66803a).lerp(C(0x8c7a44),t*.6))}
function melonPlant(){
 const c=C(0),R=2.5,solid=join([fruit(),nub()]).scale(R,R,R).translate(0,1.98,0),green=t=>c.set(0x66803a)
 const list=[stalk([[.5,4.73,.14],[1.5,4.68,.7],[2.5,3.3,1.5],[2.9,.7,2],[3.3,.14,2.9],[2.6,.2,4],[1.3,.12,4.6]],12,3,t=>.12-.05*t,green,{open:true})]
 // A tendril like a spring.
 list.push(stalk(Array.from({length:10},(_,i)=>{const a=i*1.5;return [2.95+i*.12,.9+.1*i+.24*sin(a),1.9+.24*cos(a)]}),8,3,t=>.045-.02*t,()=>c.set(0x86a048),{open:true}))
 for(const [x,y,z,a,s] of [[2.2,.2,4.3,-.75,2.5],[3.3,.2,2.9,1.2,2.6]]){
   list.push(strip([[x,y-.1,z],[x+sin(a)*.3,y+.9,z+cos(a)*.3],[x+sin(a)*.8,y+1.2,z+cos(a)*.8]],2,.08,c.set(0x66803a).clone()))
   list.push(hold(put(blade({R:8,S:4,rib:t=>[t*1.1-.2,.16*t-.42*t*t],half:t=>.6*egg(.7,.55)(t)*(1+.12*cos(t*13)),lift:.12,wave:.12,col:(t,e)=>c.set(0x1f5030).lerp(C(0x4c8238),.25*t+.45*e)}),x+sin(a)*.9,y+1.2,z+cos(a)*.9,{a,s}),x,y,z,.02))
 }
 return {solid,leaf:join(list)}
}
function chard(){
 const c=C(0),list=[],stems=[0xb01028,0xdc941a,0xc83070,0xc0260f,0xe0ac34,0xb01028,0xcc4a80]
 for(let i=0;i<7;i++){
   const a=i*2.4+.3,h=9-2.4*(i%3)/2,o=1.2+1.5*((i*2)%5)/4,hue=C(stems[i]),rib=t=>[.3+o*(.25*t+1.1*t**2.2),h*(1.12*t-.12*t**4)],B=.34
   const g=[stalk([0,.18,.36,.55,.75,.93].map(t=>[0,rib(t)[1],rib(t)[0]]),5,5,t=>mix(.29,.05,t**.8),t=>c.copy(hue).multiplyScalar(mix(.6,1.05,ease(0,.3,t))),{open:true})]
   g.push(sheet(8,4,(t0,u)=>{
     const s=u*2-1,e=abs(s),t=(1-cos(t0*PI))/2,L=B+(1-B)*t,[z,y]=rib(L),w=1.7*max(.12*(1-t),egg(.8,.62)(t)),ruf=e*e*min(1,w)*sin(t*13+s*2.4+i)
     c.set(0x163f28).lerp(C(0x3a7036),.35*t+.4*e).lerp(hue,.35*(1-e)**5)
     return [s*w,y+.2*ruf-.3*e*e*t*min(1,w),z+.4*e*w*.5+.3*ruf,spot('cabbage',e*.95+.04,.2+t*.75),c]
   }))
   list.push(hold(put(join(g),0,0,0,{a}),0,0,0,.012))
 }
 return {leaf:shade(join(list),(x,y,z)=>mix(.62,1,ease(0,2.5,y)))}
}
function onion(){
 const c=C(0),gold=C(0xc27426),pale=C(0xd8a860),green=C(0x98a868)
 const solid=turned([[0,-.5],[.7,-.3],[1.12,.2],[1.14,.62],[.8,1.12],[.42,1.5],[.34,2.2],[0,2.35]],16,(t,a)=>c.copy(gold).lerp(pale,.3+.25*sin(a*4+t*3)).lerp(green,ease(.7,.95,t)).multiplyScalar(mix(.72,1,ease(.1,.45,t))),(t,u)=>spot('paper',fold(u,4),t),(t,a)=>1+.025*sin(a*7)),list=[]
 for(let i=0;i<7;i++){
   const a=i*2.4,o=1.1+1.2*((i*3)%5)/4,h=9-1.6*((i*2)%5)/4,x=sin(a),z=cos(a),bent=i===3||i===6
   const line=bent?[[x*.12,1.7,z*.12],[x*.7,4.4,z*.7],[x*1.3,5.9,z*1.3],[x*2.2,5.5,z*2.2],[x*2.9,3.6,z*2.9]]:[[x*.12,1.7,z*.12],[x*o*.3,h*.45,z*o*.3],[x*o*.7,h*.78,z*o*.7],[x*o*1.15,h,z*o*1.15]]
   list.push(hold(stalk(line,6,6,t=>.21*(1+.35*sin(t*PI))*(1-.88*t**3),t=>c.set(0x7c9c60).lerp(C(0x2c6650),ease(0,.3,t)).lerp(C(0x5c8a54),.6*ease(.5,.9,t)).lerp(C(0xa8884c),.9*ease(.9,1,t)),{open:true,at:(t,u)=>spot('paper',fold(u,1),t)}),0,1.7,0,.022))
 }
 return {solid,leaf:join(list)}
}
function marigold(){
 const c=C(0),list=[]
 for(const [a,o,h,s] of [[.4,.5,4.35,1],[2.7,1.3,3.4,.9],[4.6,1.2,2.8,.8]]){
   const x=sin(a)*o,z=cos(a)*o,g=[strip([[-x,-h,-z],[-x*.4,-h*.5,-z*.4],[0,-.45,0]],3,.085,C(0x4a7032)),turned([[.1,-.8],[.34,-.55],[.5,-.2]],6,()=>c.set(0x44702f)),turned([[0,-.4],[.8,-.15],[.74,.45],[0,.86]],8,()=>c.set(0x9c3208))]
   // A pompom: ruffled petals point out all round, from the skirt to the crown.
   for(const [n,q,r,w] of [[9,1.72,1.12,.46],[9,1.3,1.15,.44],[7,.86,1.1,.42],[4,.42,1.06,.38]])for(let k=0;k<n;k++){
     const turn=(k+.5*(n===7||q>1.5))/n*PI*2+q,petal=sheet(1,2,(t,u)=>{
       const s=u*2-1,p=q+(t?.26:-.3)-.1*abs(s)*t,l=t?r+.07*sin(k*2.6)-.12*abs(s):.84,b=s*(t?w:w*.7)
       return [b,cos(p)*l,sin(p)*l,spot('plain',.5,.5),c.set(t?0xd96a0c:0x9a2c06).lerp(C(0xe8901c),t*(s?.7:.1))]
     }),N=petal.attributes.normal,P=petal.attributes.position,v=V(0,0,0)
     // Lit like the ball that they make together, with a little of their own.
     for(let i=0;i<N.count;i++){v.fromBufferAttribute(P,i).normalize();if(N.getX(i)*v.x+N.getY(i)*v.y+N.getZ(i)*v.z<0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));v.multiplyScalar(1.1).add(V(N.getX(i),N.getY(i),N.getZ(i))).normalize();N.setXYZ(i,...v)}
     g.push(petal.rotateY(turn))
   }
   list.push(hold(put(join(g),x,h,z,{s}),0,0,0,.018))
 }
 for(let i=0;i<5;i++){const a=i*2.4+1,x=sin(a),z=cos(a),y=.3+.34*i,o=2.1-.16*i;list.push(hold(frond([[0,y,0],[x*o*.5,y+.6,z*o*.5],[x*o,y+.65,z*o]],{pairs:3,long:1.15,wide:.05,stem:0x4a7032,low:0x1f5228,high:0x4a8236,from:.3,teeth:2}),0,0,0,.022))}
 return {leaf:join(list)}
}
export const shapes={cabbage,redcabbage:()=>cabbage('red'),lettuce,carrot,corn,tomato,beans,strawberry,melon:melonPlant,chard,onion,marigold}

// A loose melon for debris.js, around its own middle.
let rind
export function melon(mat,r){
 rind??=dress(mat,null,false)
 return [fruit(16,48),nub()].map(g=>({geometry:g.scale(r,r,r),material:rind}))
}

// Small differences of color between plants, for `tone` 0, 1, 2. Left out: by place.
const TONES=[[1,1,1],[.88,.95,1.04],[1.08,1.04,.9]]
export function crops({scene,mat,paint,plants,ground}){
 const looks={solid:dress(mat,paint,false),leaf:dress(mat,paint,true)},t=new T.Object3D(),c=new T.Color(),meshes=[]
 for(const [kind,list] of Object.entries(plants)){
   if(!list.length)continue
   const shape=shapes[kind](),groups=new Map()
   for(const p of list){const key=floor(p.x/40)+','+floor(p.z/40);groups.has(key)?groups.get(key).push(p):groups.set(key,[p])}
   for(const part of ['solid','leaf']){
     if(!shape[part])continue
     for(const some of groups.values()){
       const o=new T.InstancedMesh(shape[part],looks[part],some.length)
       some.forEach(({x,z,s=1,a=0,tone},i)=>{
         t.position.set(x,ground(x,z),z);t.rotation.set(0,a,0);t.scale.setScalar(s);t.updateMatrix();o.setMatrixAt(i,t.matrix)
         const k=.94+.1*abs(sin(x*7.1+z*3.7));o.setColorAt(i,c.setRGB(...TONES[(tone??floor(abs(sin(x*12.9+z*78.2))*2.99))%3]).multiplyScalar(k))
       })
       o.computeBoundingSphere();o.boundingSphere.radius+=1
       o.name=kind+' '+part;o.userData.soft=part==='leaf';o.castShadow=o.receiveShadow=true;scene.add(o);meshes.push(o)
     }
   }
 }
 return {meshes}
}
