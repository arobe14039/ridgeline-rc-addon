// The old glasshouse that the vegetable garden's track runs through, and what
// stands about it: the water wheel, the plank bridge, the wheelbarrow, the rain
// barrel, the cold frame, raised beds, seed trays and plant labels.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {breeze} from './scans.js'
import {grain} from './surface.js'
const {sin,cos,PI,abs,max,min,exp,hypot,atan2,sqrt,floor,sign,round,acos:acosOf}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z),mixed=(a,b,k)=>a+(b-a)*k,clamp=(x,l=0,h=1)=>max(l,min(h,x))
const at=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?V(s,s,s):V(...s))
const CREAM=0xf3dda6,IRON=0x3d3f45,CLAY=0xc26a3e,SOIL=0x4e3222,OAK=0xa9794a,BRASS=0xc9973f

// ---- Materials ---------------------------------------------------------------------
// Six for the whole file, made once per course.
const kept=new WeakMap()
function stuff({mat,paint,wooden}){
 let own=kept.get(mat);if(!own)kept.set(mat,own={})
 const lazy=(name,make)=>({get:()=>own[name]??=make(),enumerable:true})
 return Object.defineProperties({},{
   // Sawn wood. Everything takes its color from its vertices.
   wood:lazy('wood',()=>{const m=wooden(0xffffff,.84);m.vertexColors=true;m.userData.wood=false;return m}),
   plain:lazy('plain',()=>grain(mat(0xffffff,{vertexColors:true,roughness:.82}),{scale:1.5,tone:.13,bump:.014,gloss:.16})),
   // For what moves: the grain above is fixed in the world and would swim.
   smooth:lazy('smooth',()=>mat(0xffffff,{vertexColors:true,roughness:.6})),
   coat:lazy('coat',()=>coated(mat,paint)),
   green:lazy('green',()=>foliage(mat)),
   windy:lazy('windy',()=>foliage(mat,true)),
   glass:lazy('glass',()=>glazing(mat,paint))
 })
}
// Old paint. The picture is white where the paint holds and brown where it came
// off, so one picture does for every color. Its left half is lightly worn.
function coated(mat,paint){
 const rand=dice(41)
 const map=paint(256,256,(c,w,h)=>{
   c.fillStyle='#f6f6f6';c.fillRect(0,0,w,h)
   // Brush strokes along the board.
   for(let i=0;i<150;i++){c.fillStyle=rand()<.5?'rgba(255,255,255,.3)':'rgba(190,190,196,.16)';const y=rand()*h,l=30+rand()*90,x=rand()*w;c.fillRect(x,y,1+rand()*2,l);c.fillRect(x,y-h,1,l)}
   const chip=(x,y,a,b)=>{
     const n=9,ring=Array.from({length:n},(_,i)=>{const t=i/n*2*PI,k=.62+.5*rand();return [x+cos(t)*a*k,y+sin(t)*b*k]})
     for(const dy of [-h,0,h]){
       const draw=(ox,oy,s)=>{c.fillStyle=s;c.beginPath();ring.forEach(([X,Y])=>c.lineTo(X+ox,Y+dy+oy));c.closePath();c.fill()}
       draw(-.8,-.5,'rgba(120,120,128,.5)');draw(.6,.4,'rgba(255,255,255,.3)');draw(0,0,rand()<.5?'#8a5a34':'#7a4c2c')
     }
   }
   // It comes off along the edges, a few flakes together, and hardly ever between.
   for(const [lane,spots,big] of [[0,2,.8],[1,4,1.05]]){
     const l=lane*128
     for(const e of [l+1,l+127])for(let i=0;i<spots;i++){const y=(i+rand()*.8)/spots*h;for(let k=0;k<4;k++)chip(e+(rand()-.5)*3,y+(rand()-.5)*30,(1+rand()*rand()*8)*big,(1.5+rand()*6)*big)}
     for(let i=0;i<lane*3;i++){const x=l+24+rand()*80,y=rand()*h;chip(x,y,1.5+rand()*3,2+rand()*3);chip(x+3,y+5,1+rand()*2,1+rand()*2)}
   }
 })
 const m=mat(0xffffff,{map,vertexColors:true,roughness:.62})
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   {vec3 coat=texture2D(map,vMapUv).rgb;diffuseColor.rgb=mix(coat*vColor.rgb,min(coat*1.25,vec3(.32,.145,.055)),smoothstep(.07,.17,coat.r-coat.b));}`)}
 m.customProgramCacheKey=()=>'old paint'
 return m
}
// Leaves draw their own veins from the place on the leaf: x runs from -1 to 1
// across, y along. Stems and fruit have x at 5 and stay plain.
function foliage(mat,wind=false){
 const m=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.66})
 m.onBeforeCompile=s=>{
   s.uniforms.breeze=breeze
   s.vertexShader='varying vec2 blade;uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    blade=uv;${wind?`
    #ifdef USE_INSTANCING
    transformed.xz+=max(0.,position.y-1.2)*vec2(.08*sin(breeze*1.7+instanceMatrix[3].x*.4+position.x),.06*sin(breeze*2.3+instanceMatrix[3].z*.4+position.z));
    #endif`:''}`)
   s.fragmentShader='varying vec2 blade;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(blade.x<2.){
     float side=abs(blade.x),rib=1.-smoothstep(.03,.1,side),row=abs(fract((blade.y-side*.24)*5.5)-.5),fine=1.-smoothstep(.03,.12,row);
     diffuseColor.rgb*=.86+.2*smoothstep(.0,.42,row)*(1.-side*.5);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+vec3(.045,.05,.012),max(rib,fine*.55*(1.-side*.6)));
    }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    // Evening sun shines through them.
    if(blade.x<2.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.13,.12,.03);`)
 }
 m.customProgramCacheKey=()=>'glasshouse leaves'+wind
 return m
}
// One picture with four panes: two clean ones, one with a swirl of shading paint
// and one with a crack. The low sun leaves a warm sheen on whatever faces it.
function glazing(mat,paint){
 const rand=dice(7)
 const map=paint(256,256,(c)=>{
   c.clearRect(0,0,256,256)
   for(let k=0;k<4;k++){
     const x=k%2*128,y=(k>>1)*128,g=c.createLinearGradient(x,y,x+70,y+128)
     g.addColorStop(0,'rgba(255,226,186,.27)');g.addColorStop(.35,'rgba(196,228,222,.17)');g.addColorStop(1,'rgba(158,212,210,.15)')
     c.save();c.beginPath();c.rect(x,y,128,128);c.clip();c.fillStyle=g;c.fillRect(x,y,128,128)
     // Rain streaks and the old putty along the edge.
     for(let i=0;i<7;i++){c.fillStyle='rgba(240,248,244,'+(.03+rand()*.05)+')';c.fillRect(x+rand()*128,y,2+rand()*7,128)}
     c.strokeStyle='rgba(120,150,120,.34)';c.lineWidth=7;c.strokeRect(x,y,128,128)
     if(k===2){c.lineCap='round';for(let i=0;i<9;i++){c.strokeStyle=i%4?'rgba(246,226,198,.34)':'rgba(214,138,98,.34)';c.lineWidth=9+rand()*8;c.beginPath();c.arc(x+26+i%3*38+rand()*8,y+30+floor(i/3)*36,20+rand()*7,2.6+rand()*.6,7.2+rand()*.8);c.stroke()}}
     if(k===3){const X=x+34,Y=y+92;for(let i=0;i<8;i++){let a=i*.79+rand()*.4,px=X,py=Y;c.lineWidth=i%3?1.1:1.9;c.strokeStyle='rgba(255,255,255,.85)';c.beginPath();c.moveTo(px,py);for(let j=0;j<6;j++){a+=(rand()-.5)*.5;px+=cos(a)*(9+rand()*11);py+=sin(a)*(9+rand()*11);c.lineTo(px,py)}c.stroke()}
       c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.9;for(const r of [9,17]){c.beginPath();for(let i=0;i<=8;i++)c.lineTo(X+cos(i*.785)*r*(1+.2*sin(i*3)),Y+sin(i*.785)*r);c.stroke()}}
     c.restore()
   }
 })
 const m=mat(0xffffff,{map,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.12})
 m.forceSinglePass=true
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec3 sun=normalize((viewMatrix*vec4(-.636,.636,-.438,0.)).xyz),see=normalize(vViewPosition),back=reflect(-see,normal);
    float shine=pow(max(0.,dot(back,sun)),5.),rim=pow(1.-abs(dot(see,normal)),3.);
    totalEmissiveRadiance+=vec3(1.,.72,.4)*shine*.8+vec3(.42,.52,.62)*rim*.35;diffuseColor.a=min(.8,diffuseColor.a+shine*.14+rim*.06);}`)}
 m.customProgramCacheKey=()=>'glasshouse panes'
 return m
}

// ---- Shapes ------------------------------------------------------------------------
const dice=seed=>()=>(seed=seed*16807%2147483647)/2147483647
function shape(xyz,nor,uv,ix){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 // Every face looks the way its normals do.
 const p=k=>V(xyz[k*3],xyz[k*3+1],xyz[k*3+2]),n=k=>V(nor[k*3],nor[k*3+1],nor[k*3+2])
 for(let i=0;i<ix.length;i+=3){const [a,b,c]=[ix[i],ix[i+1],ix[i+2]],o=p(a);if(p(b).sub(o).cross(p(c).sub(o)).dot(n(a).add(n(b)).add(n(c)))<0){ix[i+1]=c;ix[i+2]=b}}
 g.setIndex(ix);return g
}
// Where a board lies in its picture: a random length of one plank or paint strip.
// Middle of a plank with straight grain, for eased edges.
const CALM=.494
function laying(kind,rand,worn,narrow){
 const lane=kind==='wood'?narrow?rand()<.5?2:6:floor(rand()*8):worn?1:0,wide=kind==='wood'?1/8:1/2,edge=kind==='wood'?.13:.035,off=rand()*7
 return (u,v,W)=>[(lane+edge+(1-2*edge)*clamp(u/W+.5))*wide,off+v/(kind==='wood'?max(16,W*9):max(20,W*4))]
}
// Which faces of a sweep's section meet where: eight points, two on every side.
const section=(w,h,r)=>{const a=w/2,b=h/2;return [[-a+r,b,0,1],[a-r,b,0,1],[a,b-r,1,0],[a,-b+r,1,0],[a-r,-b,0,-1],[-a+r,-b,0,-1],[-a,-b+r,-1,0],[-a,b-r,-1,0]]}

// Collects parts by material and hands them over as one mesh each.
function shop(seed){
 const lots=new Map(),rand=dice(seed),c=new T.Color(),v=new T.Vector3(),n=new T.Vector3()
 // color: a number, or (place in the shape, color, normal, vertex number) => sets it.
 // soiled: how much the foot of the thing is stained by splashed earth.
 const put=(kind,g,color,m,{vary=.1,soiled=.5,plain=true}={})=>{
   g=g.index?g:g.clone().setIndex([...Array(g.attributes.position.count).keys()])
   // Lathes leave triangles without any size at their axis.
   {const a=g.index.array,p=g.attributes.position,same=(i,j)=>abs(p.getX(i)-p.getX(j))+abs(p.getY(i)-p.getY(j))+abs(p.getZ(i)-p.getZ(j))<1e-6,keep=[];for(let i=0;i<a.length;i+=3)if(!same(a[i],a[i+1])&&!same(a[i+1],a[i+2])&&!same(a[i],a[i+2]))keep.push(a[i],a[i+1],a[i+2]);if(keep.length<a.length)g.setIndex(keep)}
   const p=g.attributes.position,q=g.attributes.normal,rgb=new Float32Array(p.count*3),tone=1+(rand()-.5)*2*vary,warm=1+(rand()-.5)*vary*.5,far=m??at()
   for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i);n.fromBufferAttribute(q,i)
     if(typeof color==='function')color(v,c.setRGB(1,1,1),n,i);else c.set(color)
     c.multiplyScalar(tone);c.b/=warm;c.r*=warm
     v.applyMatrix4(far);const low=soiled*exp(-max(0,v.y)/1.7);c.lerp(mud,low*.8)
     c.toArray(rgb,i*3)
   }
   g.setAttribute('color',new T.BufferAttribute(rgb,3))
   if(kind==='green'&&plain){const uv=new Float32Array(p.count*2).fill(5);g.setAttribute('uv',new T.BufferAttribute(uv,2))}
   for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k)
   if(m)g.applyMatrix4(m)
   if(!lots.has(kind))lots.set(kind,[]);lots.get(kind).push(g);return g
 }
 // A board with its edges taken off, 44 triangles. The bevel runs from one
 // face's normal to the next one's, so it catches light as if it were round.
 const block=(kind,w,h,d,color,m,{r=.1,worn=false,ends=.8,...o}={})=>{
   r=min(r,w*.3,h*.3,d*.3)
   const half=[w/2,h/2,d/2],xyz=[],nor=[],uv=[],ix=[],side=[],lay=laying(kind,rand,worn,[w,h,d].sort((a,b)=>a-b)[1]<1.35),dims=[w,h,d],long=dims.indexOf(max(w,h,d)),at3=new Map()
   const add=(p,q,t)=>{xyz.push(...p);nor.push(...q);uv.push(...t);return xyz.length/3-1}
   for(let a=0;a<3;a++)for(const s of [-1,1]){
     const rest=[0,1,2].filter(k=>k!==a),cAxis=rest.includes(long)?long:rest[1],bAxis=rest.find(k=>k!==cAxis),q=[0,0,0];q[a]=s
     const W=a===long?max(dims[bAxis],dims[cAxis]):kind==='coat'?dims[bAxis]:max(dims[bAxis],.55*max(...dims.filter((_,k)=>k!==long)))
     const ids=[];for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
       const p=[0,0,0];p[a]=s*half[a];p[bAxis]=i*(half[bAxis]-r);p[cAxis]=j*(half[cAxis]-r)
       const id=add(p,q,lay(p[bAxis],p[cAxis],W)),corner=[0,1,2].map(k=>k===a?s:k===bAxis?i:j);ids.push(id);side[id]=a===long
       at3.set([a,...corner].join(),id)
     }
     ix.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3])
   }
   for(const [a,b,e] of [[0,1,2],[1,2,0],[2,0,1]])for(const i of [-1,1])for(const j of [-1,1]){
     const key=(f,k)=>{const co=[0,0,0];co[a]=i;co[b]=j;co[e]=k;return at3.get([f,...co].join())}
     const A=key(a,-1),B=key(a,1),C=key(b,-1),D=key(b,1),lo=a===long?b:a,ref=lo===a?[A,B]:[C,D]
     // The bevel keeps the picture's edge, where paint wears off first.
     const copy=(k,like)=>{const t=add(xyz.slice(k*3,k*3+3),nor.slice(k*3,k*3+3),[kind==='wood'?CALM:uv[like*2],uv[like*2+1]]);side[t]=false;return t}
     const q=[copy(A,ref[0]),copy(B,ref[1]),copy(C,ref[0]),copy(D,ref[1])];ix.push(q[0],q[1],q[3],q[0],q[3],q[2])
   }
   for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])ix.push(...[0,1,2].map(f=>at3.get([f,i,j,k].join())))
   const base=color;color=(p,c,q,i)=>{typeof base==='function'?base(p,c,q,i):c.set(base);if(side[i]&&kind==='wood')c.multiplyScalar(ends)}
   return put(kind,shape(xyz,nor,uv,ix),color,m,o)
 }
 // Slimmer kinds. A bar has square cut ends; a brick has its two faces eased.
 const bar=(kind,w,h,d,color,m,{r=.1,...o}={})=>{
   const long=max(w,h,d),X=long===w,Z=long===d&&!X,turn=X?at(0,0,0,0,PI/2,0):Z?at():at(0,0,0,PI/2,0,0)
   return beam(kind,[V(0,0,-long/2),V(0,0,long/2)],X?d:w,X||Z?h:d,color,m?m.clone().multiply(turn):turn,{r,...o})
 }
 const brick=(w,h,d,color,m,{r=.14,...o}={})=>{
   const a=w/2,b=h/2,c=d/2,xyz=[],nor=[],ix=[],quad=(pts,ns)=>{const k=xyz.length/3;pts.forEach((p,i)=>{xyz.push(...p);nor.push(...(ns[i]??ns[0]))});ix.push(k,k+1,k+2,k,k+2,k+3)}
   for(const e of [-1,1]){const F=[[-1,-1],[1,-1],[1,1],[-1,1]],I=F.map(([x,y])=>[x*(a-r),y*(b-r),e*c]),O=F.map(([x,y])=>[x*a,y*b,e*(c-r)]);quad(I,[[0,0,e]])
     for(let i=0;i<4;i++){const j=(i+1)%4,n=[[0,-1,0],[1,0,0],[0,1,0],[-1,0,0]][i];quad([I[i],I[j],O[j],O[i]],[[0,0,e],[0,0,e],n,n]);if(e>0)quad([O[i],O[j],[...O[j].slice(0,2),r-c],[...O[i].slice(0,2),r-c]],[n])}}
   return put('plain',shape(xyz,nor,new Array(xyz.length/3*2).fill(0),ix),color,m,o)
 }
 // The round head of a screw or bolt, looking along +y.
 const stud=(r,color,m,o)=>put('plain',new T.SphereGeometry(r,6,2,0,2*PI,0,PI/2).scale(1,.6,1),color,m,o)
 // A beam along a line of points. `across` is the direction of its width.
 const beam=(kind,line,w,h,color,m,{r=.1,across=V(1,0,0),worn=false,...o}={})=>{
   const S=section(w,h,min(r,w*.3,h*.3)),xyz=[],nor=[],uv=[],ix=[],lay=laying(kind,rand,worn,max(w,h)<1.35),N=line.length;let run=0
   const frame=line.map((p,i)=>{const t=line[min(N-1,i+1)].clone().sub(line[max(0,i-1)]).normalize();return {p,t,s:across,u:t.clone().cross(across).normalize()}})
   frame.forEach(({p,s,u},i)=>{if(i)run+=p.distanceTo(line[i-1])
     for(let k=0;k<8;k++)for(const e of [0,1]){const [x,y,a,b]=S[(k+e)%8],q=p.clone().addScaledVector(s,x).addScaledVector(u,y),nn=s.clone().multiplyScalar(a).addScaledVector(u,b)
       xyz.push(...q);nor.push(...nn);const flat=k%2===0,wide=k%4===0?w:h;const q2=lay(flat?(e-.5)*wide:wide/2,run,flat&&kind==='wood'?max(w,h):wide);uv.push(!flat&&kind==='wood'?CALM:q2[0],q2[1])}
     if(i)for(let k=0;k<8;k++){const a=(i-1)*16+k*2,b=a+16;ix.push(a,a+1,b+1,a,b+1,b)}
   })
   for(const [i,way] of [[0,-1],[N-1,1]]){const {p,t,s,u}=frame[i],b=xyz.length/3;for(const [x,y] of S){xyz.push(...p.clone().addScaledVector(s,x).addScaledVector(u,y));nor.push(...t.clone().multiplyScalar(way));uv.push(...lay(x,y,max(w,h)))}for(let k=1;k<7;k++)ix.push(b,b+k,b+k+1)}
   return put(kind,shape(xyz,nor,uv,ix),color,m,o)
 }
 const up=V(0,1,0)
 // A round bar between two points, with closed ends.
 const rod=(kind,a,b,r,color,{r2=r,sides=8,m,...o}={})=>{
   a=V(...a);b=V(...b);const long=a.distanceTo(b),g=new T.CylinderGeometry(r2,r,long,sides,1,kind==='green'),q=new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()),V(1,1,1))
   if(kind==='wood'){const uv=g.attributes.uv,l=floor(rand()*8);for(let i=0;i<uv.count;i++)uv.setXY(i,(l+.06+.88*uv.getX(i))/8,uv.getY(i)*long/14)}
   if(kind==='coat'){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.51+.48*uv.getX(i),uv.getY(i)*long/9)}
   return put(kind,g,color,m?q.premultiply(m):q,o)
 }
 const tube=(kind,line,r,color,{sides=6,steps=line.length*4,closed=false,m,...o}={})=>put(kind,new T.TubeGeometry(new T.CatmullRomCurve3(line.map(p=>V(...p)),closed),steps,r,sides,closed),color,m,o)
 const lathe=(kind,line,color,m,{sides=20,...o}={})=>put(kind,new T.LatheGeometry(line.map(p=>new T.Vector2(...p)),sides),color,m,o)
 const ball=(kind,r,color,m,{sides=12,rows=8,...o}={})=>put(kind,new T.SphereGeometry(r,sides,rows),color,m,o)
 const done=(own,{cast=true}={})=>{
   const g=new T.Group();for(const [kind,list] of lots){const o=new T.Mesh(mergeGeometries(list),own[kind]);o.name=kind;o.castShadow=cast&&kind!=='glass';o.receiveShadow=kind!=='glass';if(kind==='glass')o.renderOrder=2;g.add(o)}
   return g
 }
 return {put,block,bar,brick,stud,beam,rod,tube,lathe,ball,rand,done,lots}
}
const mud=new T.Color(0x5b4030)

// ---- Plants and pots ----------------------------------------------------------------
// One leaf from the origin along +z: folded at its rib, bowed, with a soft point.
function leafShape(long,wide,{rows=4,cols=2,bow=.35,fold=.3,point=1,ruffle=0,start=.12,blunt=false}={}){
 const xyz=[],uv=[],ix=[],L=cols
 for(let i=0;i<=rows;i++)for(let j=0;j<=L;j++){
   const t=blunt?1-(1-i/rows)**1.6:i/rows,u=j/L*2-1,w=wide/2*(blunt?t<.6?mixed(start,1,sin(t/.6*PI/2)):sqrt(max(.03,1-((t-.6)/.41)**2)):(start*(1-t)+sin(PI*t**(.72*point))**.8*(1-start*.4))*(t>.99?.02:1))
   xyz.push(u*w,abs(u)*w*fold-bow*long*t*t+ruffle*wide*u*u*sin(t*19+u*4),t*long*(1-.12*bow*t));uv.push(u,t)
   if(i<rows&&j<L){const q=i*(L+1)+j,r=q+L+1;ix.push(q,r,q+1,r,r+1,q+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
const DEEP=new T.Color(0x2f6a2c),FRESH=new T.Color(0x74a83f),toned=(a=DEEP,b=FRESH,long=1)=>(v,c)=>c.copy(a).lerp(b,clamp(.15+.75*v.z/long))
function leafAt(s,m,long,wide,o={},a,b){return s.put('green',leafShape(long,wide,o),toned(a,b,long),m,{vary:.13,soiled:0,plain:false})}
const lime=new T.Color(0xe6c3a2),wet=new T.Color(0x9a4a2b),earth=new T.Color(SOIL)
// A clay pot of height h with earth in it, or empty.
function pot(s,m,h,{full=true,sides=15,color=CLAY,kind='plain',fine=false,rim=false}={}){
 const r=h*.52,k=s.rand()*7,line=[[0,0],[.6*r,0],[.65*r,.02*h],[.85*r,.7*h],[.86*r,.715*h],[.98*r,.72*h],[r,.75*h],[r,.97*h],[.97*r,h],[.89*r,h],[.86*r,.95*h],[full?.84*r:.6*r,full?.88*h:.1*h],[0,full?.92*h:.08*h]].filter((_,i)=>rim?i>3&&i<11:fine?i!==3:![2,3,10].includes(i))
 return s.lathe(kind,line,(v,c)=>{
   const d=hypot(v.x,v.z),a=atan2(v.z,v.x)
   if(full&&v.y>.8*h&&d<.855*r)return c.copy(earth).multiplyScalar(d<.1?1.25:.8)
   // Lime blooms on old clay, and the foot stays damp.
   c.set(color).lerp(lime,.34*clamp(sin(a*2+k)+sin(v.y/h*5+k*2)*.8)).lerp(wet,.45*clamp(1-v.y/h*2.4));if(!full&&d<.88*r&&v.y>.05*h)c.multiplyScalar(.6)
 },m,{sides,vary:.12,soiled:.3})
}
// Round, crimped leaves with a dark ring, and heads of small flowers with petals.
function geranium(s,m,k,bloom){
 const {rand}=s,N=10,blade=()=>{
   const xyz=[0,0,0],rgb=[0],ix=[];for(const [r,h] of [[.55,.05],[1,.24]])for(let j=0;j<N;j++){const a=j/N*2*PI,c=r*(1+(r>.9?.09*(j%2*2-1):0))*(1-.45*exp(-(((PI-abs(a-PI))/.3)**2)));xyz.push(sin(a)*c,h+.08*sin(a*3),-cos(a)*c);rgb.push(r)}
   for(let j=0;j<N;j++){const a=1+j,b=1+(j+1)%N;ix.push(0,b,a,a,b,b+N,a,b+N,a+N)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);g.computeVertexNormals();return [g,rgb]
 }
 for(let i=0;i<10;i++){
   const a=i*2.4,r=(.45+.42*sqrt(i))*k,h=(2.5-.22*i)*k,[g,ring]=blade()
   s.put('green',g,(v,c,n,j)=>ring[j]===0?c.copy(FRESH):ring[j]<.9?c.copy(DEEP).multiplyScalar(.8):c.copy(DEEP).lerp(FRESH,.75),at(cos(a)*r,h,sin(a)*r,.3+rand()*.35,PI/2-a,0,(.92+.2*rand())*k).premultiply(m),{vary:.12,soiled:0})
   s.rod('green',[0,0,0],[cos(a)*r,h,sin(a)*r],.055*k,0x7c9c48,{sides:3,m,soiled:0})
 }
 const star=[],ix=[];for(let j=0;j<5;j++){const a=j/5*2*PI,o=star.length/3;for(const [r,b,y] of [[.04,0,0],[.34,-.5,.05],[.5,0,.1],[.34,.5,.05]])star.push(cos(a+b)*r,y,sin(a+b)*r);ix.push(o,o+2,o+1,o,o+3,o+2)}
 for(let i=0;i<4;i++){
   const a=i*1.7+.4,x=cos(a)*1.15*k,z=sin(a)*1.15*k,h=(3.5+.6*rand())*k;s.rod('green',[0,.4*k,0],[x,h,z],.07*k,0x86a850,{sides:4,m,soiled:0})
   for(let j=0;j<8;j++){
     const t=j/8,e=acosOf(1-1.45*t),b=j*2.4,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(star,3));g.setIndex(ix);g.computeVertexNormals()
     s.put('green',g,(v,c)=>c.set(bloom).multiplyScalar(.72+.5*clamp(hypot(v.x,v.z)*2)),at(x+sin(e)*cos(b)*.62*k,h+cos(e)*.5*k,z+sin(e)*sin(b)*.62*k,e,PI/2-b,0,k*.95).premultiply(m),{vary:.16,soiled:0})
   }
 }
}
// A rosette of lettuce.
function salad(s,m,k,a,b,n=8){for(let i=0;i<n;i++){const t=i/n;leafAt(s,at(0,.12*k,0,-(.3+.95*t),i*2.4,0).premultiply(m),k*(1.4-.45*t),k*(1.35-.4*t),{bow:.42-.75*t,fold:.3,ruffle:.055,rows:4,cols:4,start:.3,blunt:true},a,b)}}
// A tomato plant that climbs a string up to `top`.
function tomato(s,x,y,z,top,lean,ripe){
 const {rand}=s,H=(top-y)*.8,P=t=>V(x+lean*t+.35*sin(t*15),y+H*t,z+.35*cos(t*15)),line=Array.from({length:9},(_,i)=>[...P(i/8)])
 s.rod('plain',[x,y,z],[x+lean*1.25,top,z],.045,0xd8bd8a,{sides:4,soiled:0});s.tube('green',line,.13,0x6f9440,{sides:4,steps:15,soiled:0})
 const n=floor(H/1.35);for(let i=1;i<=n;i++){
   const t=i/n,p=P(t),a=i*2.4+rand(),long=(2.8-1.5*t)*(t<.15?.7:1),stem=at(p.x,p.y,p.z,.1-.5*t,a,0)
   for(const [d,b,l] of [[.98,0,1.5],[.62,.95,1.15],[.66,-.95,1.15]])leafAt(s,at(0,-.1*d*d*long,d*long*.8,.35*d,b,0).premultiply(stem),l*(1.25-.35*t),.8*l*(1.25-.35*t),{bow:.3,fold:.3,rows:3})
   s.rod('green',[0,0,0],[0,-.1*long,long*.8],.05,0x7fa04a,{sides:4,m:stem,soiled:0})
   if(i%3===1&&t<.85)for(let j=0;j<2;j++){const q=stem.clone().multiply(at((j-.5)*.95,-.75-.45*j,.8)),tone=ripe[(i+j)%ripe.length];s.ball('green',.52,(v,c)=>c.set(tone).multiplyScalar(.82+.3*clamp(v.y+.5)),q,{sides:8,rows:6,soiled:0})}
 }
}
const seedling=(s,m,k,a,b,rows=2)=>{
 s.rod('green',[0,0,0],[0,.84*k,0],.05*k,0x9dbb62,{r2:.018*k,sides:4,m,soiled:0})
 for(let i=0;i<4;i++)leafAt(s,at(0,(i<2?.72:.84)*k,0,i<2?-.15:-.6,i*PI+(i>1?PI/2:0),0).premultiply(m),(i<2?.75:.6)*k,(i<2?.46:.42)*k,{bow:.2,fold:.25,rows,blunt:true,start:.2},a,b)
}
const TRAY=0x2f3134
// A black tray with cells of earth, 9 x 5 x 1.2. Its rim is open at the top.
function tray(s,m,kind='plain',split=true){
 const b=(w,h,d,x,y,z,c,o)=>split?s.block(kind,w,h,d,c,at(x,y,z).premultiply(m),{r:.07,soiled:.15,vary:.04,...o}):s.brick(w,h,d,c,at(x,y,z).premultiply(m),{r:.05,soiled:0,vary:.04})
 b(8.5,.16,4.5,0,.09,0,TRAY);for(const e of [-1,1]){b(9,1.15,.17,0,.6,e*2.4,TRAY);b(.17,1.15,4.7,e*4.4,.6,0,TRAY);b(9.1,.13,.34,0,1.14,e*2.42,0x44474b);b(.34,.13,5,e*4.4,1.14,0,0x44474b)}
 b(8.65,.75,4.65,0,.5,0,0x4c3427,{soiled:0});if(!split)return
 for(let i=1;i<6;i++)b(.13,1,4.6,-4.35+i*1.45,.55,0,TRAY);for(let i=1;i<3;i++)b(8.6,1,.13,0,.54,-2.35+i*1.57,TRAY)
}
const cells=[];for(let i=0;i<6;i++)for(let j=0;j<3;j++)cells.push([-3.62+i*1.45,-1.56+j*1.57])

// ---- The glasshouse ------------------------------------------------------------------
export const GLASSHOUSE={wide:46,long:66,eaves:30,ridge:46,door:18,doorHigh:28}
export function glasshouse(kit){
 const own=stuff(kit),s=shop(1871),{block,rod,tube,lathe,put,rand}=s,E=23,L=33,EAVE=30,TOP=46,slope=(TOP-EAVE)/E,tilt=Math.atan(slope),roofAt=x=>TOP-abs(x)*slope
 const cream=(w,h,d,m,o={})=>s.bar('coat',w,h,d,CREAM,m,{r:.09,vary:.045,...o})
 // Bricks, laid with whole and half ones in turn, and mortar that lies back.
 {
   const tones=[0xa55c38,0x964f30,0xaf6840,0xa8623d,0x8f5038,0xb57850]
   const wall=(alongZ,fixed,from,to,row,back=0)=>{
     const y=.95+row*1.9;let a=from-back
     for(;a<to-.3;a+=5.3){const l=max(from,a),r=min(to,a+5);if(r-l<.9)continue
       const w=r-l,tone=tones[floor(rand()*6)],k=rand()*9,m=alongZ?at(fixed+(rand()-.5)*.12,y,(l+r)/2,0,PI/2+(rand()-.5)*.012):at((l+r)/2,y,fixed+(rand()-.5)*.12,0,(rand()-.5)*.012)
       s.brick(w,1.62,2.36,(v,c)=>c.set(tone).multiplyScalar(.93+.12*sin(v.x*1.3+k)+.05*sin(v.y*5+k)),m,{vary:.07,soiled:.55})}
   }
   for(let row=0;row<5;row++)for(const e of [-1,1]){
     const odd=row%2,g=odd?2.7:0;wall(true,e*(E-1.2),-L+g,L-g,row)
     for(const f of [-1,1]){const a=10.8,b=odd?E:E-2.7;f>0?wall(false,e*(L-1.2),a,b,row,odd*2.65):wall(false,e*(L-1.2),-b,-a,row)}
   }
   const lime=0xa8966f
   for(const e of [-1,1]){s.brick(1.98,9.45,65.6,lime,at(e*(E-1.2),4.72,0),{r:.05,soiled:.6});for(const f of [-1,1])s.brick(11.9,9.45,1.98,lime,at(f*16.85,4.72,e*(L-1.2)),{r:.05,soiled:.6})}
 }
 const glass=[],cell=(k,u,v)=>[(k%2+.015+.97*u)/2,1-((k>>1)+1-(.015+.97*v))/2]
 const pane=(a,b,c,d,k=0)=>{// Four corners, from below left and round.
   const n=V(...b).sub(V(...a)).cross(V(...d).sub(V(...a))).normalize(),nor=[n,n,n,n].flatMap(q=>[...q]);glass.push(shape([...a,...b,...c,...d],nor,[cell(k,0,0),cell(k,1,0),cell(k,1,1),cell(k,0,1)].flat(),[0,1,2,0,2,3]))
 }
 const BAY=5.4,bars=Array.from({length:13},(_,i)=>(i-6)*BAY)
 for(const e of [-1,1]){
   // Long sides: sill, posts, glazing bars, eaves.
   cream(3.1,.75,66.6,at(e*(E-1.1),9.9,0),{worn:true,r:.2});cream(1.7,1.4,66,at(e*(E-1.2),EAVE-.9,0),{worn:true,r:.14})
   bars.forEach((z,i)=>{const main=i%2===0;cream(main?1.25:.5,18.4,main?1.25:.62,at(e*(E-1.2),19.4,z),{worn:main,r:main?.14:.08})})
   cream(.62,.5,64.6,at(e*(E-1.2),19.9,0),{r:.08})
   for(let i=0;i<12;i++)for(const [y0,y1,j] of [[10.2,19.8,0],[20,28.5,1]]){const x=e*(E-1.2),k=e<0&&i===3&&!j?3:j&&[2,7,8].includes((i+(e>0?0:3))%12)?2:(i+j)%2,z=bars[i];pane([x,y0,z],[x,y0,z+BAY],[x,y1,z+BAY],[x,y1,z],k)}
   // The gutter, its brackets and the pipe down to the ground.
   {const g=new T.CylinderGeometry(.85,.85,67,10,1,true,0,PI).rotateZ(PI/2).rotateY(PI/2);put('plain',g.clone(),IRON,at(e*(E+.75),EAVE-.4,0));const inner=g.clone();inner.scale(.88,.88,1);inner.index.array.reverse();const q=inner.attributes.normal;for(let i=0;i<q.count;i++)q.setXYZ(i,-q.getX(i),-q.getY(i),-q.getZ(i));put('plain',inner,0x2c2e33,at(e*(E+.75),EAVE-.4,0))}
   for(const z of [-33.4,33.4])put('plain',new T.CylinderGeometry(.85,.85,.16,12),IRON,at(e*(E+.75),EAVE-.42,z,PI/2,0,0))
   tube('plain',[[e*(E+.75),EAVE-1,-31],[e*(E+.75),EAVE-2.2,-31],[e*(E+.62),24,-31],[e*(E+.62),3,-31],[e*(E+.75),1.6,-31],[e*(E+1.7),.9,-31]],.5,IRON,{sides:7,steps:12});for(const y of [5,15,25])put('plain',new T.CylinderGeometry(.64,.64,.55,12),IRON,at(e*(E+.62),y,-31))
 }
 // The roof: rafters over the posts, thin bars between, panes that lap like slates.
 const alongRoof=hypot(E,TOP-EAVE),onRoof=(e,t,lift=0)=>[e*(E*(1-t)+lift*sin(tilt)),mixed(EAVE,TOP,t)+lift*cos(tilt)],VENTS=[[1,4],[-1,8]]
 for(const e of [-1,1]){
   bars.forEach((z,i)=>{const main=i%2===0,[x,y]=onRoof(e,.485,-.05);cream(alongRoof*.985,main?1.15:.7,main?1:.46,at(x,y,z,0,0,-e*tilt),{worn:main,r:.08})})
   for(let i=0;i<12;i++)for(let j=0;j<3;j++){
     if(j===2&&VENTS.some(([f,b])=>f===e&&(b===i||b+1===i)))continue
     const [x0,y0]=onRoof(e,j/3-(j?.014:-.01),.42),[x1,y1]=onRoof(e,(j+1)/3-.012*(j===2),.26),z=bars[i],k=[[1,6,1],[-1,2,1],[1,9,0],[-1,10,0]].some(q=>q[0]===e&&q[1]===i&&q[2]===j)?2:(i+j)%2;pane([x0,y0,z],[x0,y0,z+BAY],[x1,y1,z+BAY],[x1,y1,z],k)}
   const [px,py]=onRoof(e,.5,-1.2);cream(1.1,1.1,65,at(px,py,0,0,0,-e*tilt),{r:.12})
 }
 cream(1.1,2.2,67,at(0,TOP-.2,0),{worn:true,r:.15});block('plain',2.4,.3,67.2,0x6f7a80,at(0,TOP+1.05,0),{r:.1})
 // Cast iron crest: a row of small hoops with a ball on each, a spire at each end.
 for(let i=0;i<18;i++){const z=-31.45+i*3.7;put('plain',new T.TorusGeometry(1.15,.13,3,7,PI),IRON,at(0,TOP+1.15,z,0,PI/2));put('plain',new T.SphereGeometry(.34,5,3),IRON,at(0,TOP+2.55,z))}
 for(const z of [-33.2,33.2])lathe('plain',[[0,0],[.75,0],[.8,.3],[.3,.6],[.28,1.4],[.62,1.75],[.8,2.2],[.6,2.7],[.22,3],[.18,3.6],[.34,3.8],[.16,4.1],[0,6]],IRON,at(0,TOP+1.1,z),{sides:9})
 // Two vents stand open on their stays.
 for(const [e,b] of VENTS){
   const z=bars[b+1],long=alongRoof/3-.3,wide=BAY*2-.5,[hx,hy]=onRoof(e,.985,.75),a=-e*(tilt-.62),m=at(hx,hy,z,0,0,a),f=(w,h,d,x,y,q)=>cream(w,h,d,at(x,y,q).premultiply(m),{worn:true})
   for(const q of [-1,0,1])f(long,.6,q?.8:.4,e*long/2,0,q*(wide/2-.4));for(const x of [.4,long-.4])f(.8,.62,wide,e*x,0,0)
   for(const q of [0,1])pane(...[[.4,(q-1)*wide/2+.3],[.4,q*wide/2-.3+(q?0:.3)],[long-.4,q*wide/2-.3+(q?0:.3)],[long-.4,(q-1)*wide/2+.3]].map(([x,w])=>[...V(e*x,.05,w).applyMatrix4(m)]),q)
   const tip=V(e*(long-.7),-.3,0).applyMatrix4(m),[sx,sy]=onRoof(e,.67,.4);rod('plain',[sx,sy,z],[...tip],.13,IRON,{sides:6});for(const q of [-3,3]){const h=V(e*.1,.4,q).applyMatrix4(m);s.brick(1.3,.16,.7,IRON,at(h.x,h.y,h.z,0,0,a),{r:.05})}
   const [cx,cy]=onRoof(e,.665,.25);cream(.6,.7,wide+.5,at(cx,cy,z,0,0,-e*tilt),{r:.08})
 }
 // The ends: door posts, header, bars that run up to the slope.
 for(const f of [-1,1]){
   const z=f*(L-1.2)
   for(const e of [-1,1]){
     cream(1.7,29,1.7,at(e*9.86,14.5,z),{worn:true,r:.16});cream(1.5,19.8,1.5,at(e*(E-1.15),19.5,z),{worn:true,r:.14})
     cream(12.4,.75,3.1,at(e*16.95,9.9,f*(L-1.1)),{worn:true,r:.2});cream(11.6,.5,.62,at(e*16.5,19.9,z),{r:.08})
     for(const x of [13.9,17.9])cream(.5,19,.62,at(e*x,19.4,z),{r:.08})
     const X=[10.6,13.9,17.9,21.4];for(let i=0;i<3;i++)for(const [y0,y1,j] of [[10.2,19.8,0],[20,28.2,1]])pane([e*X[i],y0,z],[e*X[i+1],y0,z],[e*X[i+1],y1,z],[e*X[i],y1,z],f>0&&e>0&&i===1&&j?2:(i+j)%2)
     // The slope's edge board, cut to the roof.
     const [x,y]=onRoof(e,.49,-.55);cream(alongRoof*1.02,2.1,.7,at(x,y,f*(L+.15),0,0,-e*tilt),{worn:true,r:.12})
     const G=[0,4.6,9.2,13.8,18.4,21.8];for(let i=1;i<5;i++){const h=roofAt(G[i])-30.4;cream(i===2?.9:.5,h,.62,at(e*G[i],30+h/2,z),{r:.08})}
     for(let i=0;i<5;i++)pane([e*G[i],30,z],[e*G[i+1],30,z],[e*G[i+1],roofAt(G[i+1])-.4,z],[e*G[i],roofAt(G[i])-.4,z],f<0&&i===1?2:i%2)
   }
   cream(44.6,1.7,1.7,at(0,29.15,z),{worn:true,r:.16});cream(1.1,15,1.1,at(0,37.6,z),{r:.12})
   // Somebody hung a horseshoe over the door.
   const shoe=Array.from({length:9},(_,i)=>{const a=-.95+i/8*(PI+1.9);return [cos(a)*(1.15-.12*(i===0||i===8)),sin(a)*-1.35,0]});tube('plain',shoe,.25,0x6d5a50,{sides:5,steps:14,m:at(0,31.6,f*(L-.35),0,0,0)})
   // Double doors, folded right back against the wall.
   for(const e of [-1,1]){
     const D=f*(L+.85),W=9,x0=10.9,mid=e*(x0+W/2),lean=e*f*-.02,m=at(mid,.45,D,0,lean),b=(w,h,d,x,y,q=0,o={})=>cream(w,h,d,at(x,y,q).premultiply(m),{worn:true,r:.12,...o})
     for(const q of [-1,1])b(1.25,27.2,.95,q*(W/2-.62),13.6);b(W-2.4,1.9,.9,0,.95);b(W-2.4,1.4,.9,0,11);b(W-2.4,1.3,.9,0,26.55)
     for(let i=0;i<5;i++)b(1.29,8.7,.5,-2.6+i*1.3,6.1,0,{r:.1})
     b(.4,14.4,.6,0,18.8,0,{r:.07});for(const y of [16.6,21.3])b(W-2.4,.4,.6,0,y,0,{r:.07})
     for(let i=0;i<2;i++)for(let j=0;j<3;j++){const y=11.7+j*4.75;pane(...[[i*3.3-3.3,y],[i*3.3,y],[i*3.3,y+4.7],[i*3.3-3.3,y+4.7]].map(([x,h])=>[...V(x,h,0).applyMatrix4(m)]),(i+j)%2)}
     // Strap hinges by the post, a ring handle at the far edge, a hook on the wall.
     for(const y of [3,24.6]){s.brick(4.6,.62,.14,IRON,at(-e*2.3,y,f*.55).premultiply(m),{r:.04});rod('plain',[-e*4.75,y-.7,f*.1],[-e*4.75,y+.7,f*.1],.33,IRON,{m});for(const q of [-3.4,-1])s.stud(.2,0x6d6c6c,at(e*q,y,f*.62,f*PI/2).premultiply(m))}
     s.brick(.8,2.4,.16,IRON,at(e*3.9,12.6,f*.55).premultiply(m),{r:.05});put('plain',new T.TorusGeometry(.62,.13,5,13),0x5c5f66,at(e*3.9,12.2,f*.74,.2).premultiply(m))
   }
 }
 // Iron ties across at the eaves, a rod up to the ridge, scrolled brackets.
 bars.forEach((z,i)=>{if(i%4!==2)return
   rod('plain',[-21.6,29.4,z],[21.6,29.4,z],.17,IRON,{sides:6});rod('plain',[0,29.4,z],[0,TOP-1,z],.15,IRON,{sides:6});put('plain',new T.SphereGeometry(.42,10,7),IRON,at(0,29.4,z))
   for(const e of [-1,1]){tube('plain',[[e*21.1,22.6,z],[e*20.5,25.4,z],[e*18.4,28,z],[e*15.8,29.2,z]],.17,IRON,{sides:6,steps:10});put('plain',new T.TorusGeometry(.95,.13,4,11),IRON,at(e*20,27.8,z))}
 })
 staging(s)
 // A string of small bulbs, from tie to tie.
 const lamps=[]
 {
   const pts=[];for(const [a,b,xa,xb] of [[-32,-21.6,2.8,-3.6],[-21.6,0,-3.6,3.6],[0,21.6,3.6,-3.6],[21.6,32,-3.6,2.8]])for(let i=0;i<8;i++){const t=i/8;pts.push([mixed(xa,xb,t),29.1-(b-a>12?1.5:.7)*4*t*(1-t),mixed(a,b,t)])}pts.push([2.8,29.1,32])
   tube('plain',pts,.075,0x2b2a2c,{sides:3,steps:56});for(let i=1;i<32;i+=1.85){const k=floor(i),p=V(...pts[k]).lerp(V(...pts[k+1]),i-k);lamps.push(p);put('plain',new T.CylinderGeometry(.17,.21,.42,6),0x2b2a2c,at(p.x,p.y-.22,p.z))}
 }
 const g=s.done(own)
 {const o=new T.Mesh(mergeGeometries(glass),own.glass);o.name='glass';o.renderOrder=2;g.add(o)}
 const bulb=new T.LatheGeometry([[0,-.98],[.22,-.93],[.4,-.7],[.45,-.46],[.34,-.18],[.18,0]].map(p=>new T.Vector2(...p)),7),o=new T.Mesh(mergeGeometries(lamps.map(p=>bulb.clone().translate(p.x,p.y-.38,p.z))),kit.mat(0xffc266,{emissive:0xff9426,emissiveIntensity:1.5,roughness:.4}))
 o.name='bulbs';g.add(o)
 g.name='glasshouse';return g
}
// Slatted benches along both sides and all that grows and lies on them.
function staging(s){
 const {block,bar,rod,tube,put,lathe,ball,rand}=s,H=13
 for(const e of [-1,1]){
   for(let j=0;j<3;j++){const z=(j-1)*20.4
     for(let i=0;i<7;i++)bar('wood',1.16,.5,20.1,[0xb98d5c,0xa97c4e,0xc69a68][floor(rand()*3)],at(e*(11.7+i*1.43),H-.25,z+(rand()-.5)*.2),{r:.09})
     for(const q of [-9,0,9]){for(const x of [11.9,20.1])bar('wood',1.15,H-.5,1.15,0x94693f,at(e*x,(H-.5)/2,z+q),{r:.13});bar('wood',8.2,1.3,.7,0x9c7247,at(e*16,H-1.2,z+q),{r:.1})}
     for(const x of [11.35,20.65])bar('wood',.55,1.5,20,0xa87b4c,at(e*x,H-1.3,z),{r:.1})
     bar('wood',.6,1,18.6,0x94693f,at(e*20.1,3.4,z),{r:.1})
     // Screw heads that a truck driver sees from below.
     for(const q of [-9,0,9])s.stud(.2,0x8c8174,at(e*11.07,H-1.3,z+q,0,0,e*PI/2))
   }
 }
 const T0=H,on=(x,z,a=0,y=T0)=>at(x,y,z,0,a)
 // Left side, from the front: tomatoes on strings, herbs, trays, the can.
 const ripe=[0xd8432a,0xe8702a,0x9cb84a]
 for(const [x,z,h] of [[-17.4,-26,4.6],[-18,-19.5,4.4],[17.8,8,4.6],[17.4,15,4.4]]){pot(s,on(x,z),h);tomato(s,x,T0+h*.9,z,29,-sign(x)*.6,ripe)}
 for(const [x,z,h,c] of [[-13.3,4.5,3.4,0xe8702a],[13.4,-3,3.3,0xf0d9c4],[13.2,27.5,3.4,0xd9452f],[13.6,-28,3.6,0xe8702a]]){pot(s,on(x,z),h);geranium(s,on(x,z,x,T0+h*.88),1,c)}
 for(const [x,z,h] of [[-13.2,-22.6,2.9],[-13.6,9,3],[13.5,2,2.9],[13.3,21.6,3]]){pot(s,on(x,z),h);salad(s,on(x,z,z,T0+h*.88),1.9,z>5?new T.Color(0x5c2c3c):DEEP,z>5?new T.Color(0xa9654e):new T.Color(0x8fb84a))}
 for(const [x,z,a] of [[-14.2,-13,PI/2],[14,-13.5,PI/2+.06],[14.2,-22.5,PI/2]]){const m=on(x,z,a);tray(s,m,'plain',false);cells.forEach(([u,w],i)=>{if((i*7+floor(z))%9)seedling(s,at(u+.15*sin(i*3),.88,w,0,i*1.3).premultiply(m),1.25+.3*rand())})}
 // Pots in stacks, one stack lying down.
 const stack=(m,n,h)=>{for(let i=0;i<n;i++)pot(s,at(0,i*h*.3,0,0,i).premultiply(m),h,{full:false,fine:i===n-1,rim:i>0&&i<n-1})}
 stack(on(-13.6,15.6),3,3.2);stack(on(18.5,-7),3,3.2);stack(at(13.3,T0+1.35,8.2,PI/2,-.35),4,2.6)
 // A small watering can in old blue paint.
 {
   const m=on(-14.2,22.4,1.1),blue=0x4f86ad,o={m,soiled:0}
   lathe('plain',[[0,0],[1.85,0],[1.95,.15],[1.8,3.1],[1.9,3.2],[1.9,3.4],[1.7,3.4],[1.55,3.1],[0,3]],(v,c)=>c.set(v.y<.2||v.y>3.15?0x3f6f94:blue).multiplyScalar(.9+.12*clamp(v.y/3)),m,{sides:24})
   rod('plain',[1.6,.9,0],[4.6,4.3,0],.42,blue,{r2:.24,sides:10,...o});rod('plain',[4.5,4.2,0],[5.1,4.85,0],.3,BRASS,{r2:.82,sides:16,...o});rod('plain',[2,2.9,0],[3.3,2.9,0],.12,blue,{sides:6,...o})
   tube('plain',[[-1.7,.7,0],[-3.3,1.8,0],[-3.2,4,0],[-1.2,5.2,0],[1.2,4.5,0],[1.6,3.2,0]],.24,0x3f6f94,{sides:8,steps:14,...o})
 }
 // Twine: a ball wound round and round, its end over the edge.
 for(const [x,z] of [[13,13.6]]){ball('plain',1.25,0xc9a468,on(x,z,0,T0+1.25),{sides:11,rows:7});for(let i=0;i<4;i++)put('plain',new T.TorusGeometry(1.23,.13,3,13),i%2?0xdabb82:0xb58e54,at(x,T0+1.25,z,i*.5,i*1.3));tube('plain',[[x,T0+.2,z+1],[x-sign(x)*1.2,T0+.12,z+1.7],[x-sign(x)*2.05,T0-.3,z+1.9],[x-sign(x)*2,T0-3.4,z+2.1]],.09,0xdabb82,{sides:5,steps:12})}
 // Below: big pots on the ground, some lying, with room to drive between.
 for(const [x,z,h] of [[-16.4,-25,6.4],[-17.2,7.4,5.6],[16.8,-17,6.2],[16.2,22.6,5.4]])pot(s,at(x,0,z,0,z),h,{full:h>6,sides:20,fine:true})
 salad(s,at(-16.4,5.6,-25),3,DEEP,FRESH,12);salad(s,at(16.8,5.4,-17),2.9,DEEP,new T.Color(0x86b04a),12)
 pot(s,at(17,2.05,4,PI/2-.13,-.9),4.4,{full:false,sides:20});pot(s,at(-15.6,1.9,-6.4,PI/2-.13,2.2),4.1,{full:false,sides:20})
 // Hanging baskets on the ridge, coconut lining, trailing stems.
 for(const z of [-12.6,14]){
   const y=30.2,r=3.1
   lathe('plain',[[0,0],[.9,.1],[2,.75],[2.8,1.8],[r,2.9],[r,3.1],[r-.3,3.1],[2.5,2.8],[0,3]],(v,c)=>c.set(v.y>2.7&&hypot(v.x,v.z)<2.7?SOIL:0x8a6038).multiplyScalar(.85+.2*abs(sin(atan2(v.z,v.x)*9+v.y*4))),at(0,y-.1,z),{sides:22})
   for(const [R,h] of [[r+.1,3.1],[2.9,1.8],[2.1,.75]])put('plain',new T.TorusGeometry(R,.11,3,16),IRON,at(0,y-.1+h,z,PI/2))
   for(let i=0;i<3;i++){const a=i*2.094;rod('plain',[cos(a)*r,y+3,z+sin(a)*r],[0,y+10,z],.07,IRON,{sides:4})}rod('plain',[0,y+10,z],[0,TOPS,z],.09,IRON,{sides:5})
   geranium(s,at(0,y+2.8,z),1.25,z<0?0xe8702a:0xd9452f)
   for(let i=0;i<7;i++){const a=i*.9,long=2.4+1.3*(i%3),P=t=>[cos(a)*(r-.3+1.3*sin(min(1,t*1.6)*1.5)),y+3.1+.5*sin(t*PI)-long*t*t,z+sin(a)*(r-.3+1.3*sin(min(1,t*1.6)*1.5))]
     tube('green',[0,.33,.66,1].map(P),.07,0x86a850,{sides:4,steps:6,soiled:0});for(let j=1;j<6;j++){const p=P(j/5);leafAt(s,at(...p,.5,PI/2-a+(j%2?.8:-.8),0),1.2,.95,{bow:.25,fold:.25,rows:3})}}
 }
}
const TOPS=45

// ---- The water wheel ----------------------------------------------------------------
// It hangs across x: the flume comes from behind and the front side goes down.
export const AXLE=10
export function waterwheel(kit){
 const own=stuff(kit),s=shop(733),w=shop(97),moss=new T.Color(0x71863c),wet=new T.Color(0x6b4a30)
 const damp=(tone,k=.5)=>(v,c)=>c.set(tone).lerp(wet,.25).lerp(moss,k*clamp(sin(v.x*1.9+v.y*.8)+sin(v.z*1.3+v.y*1.7)-.5))
 // The wheel around its own middle. Angle 0 is the top, and it turns towards +z.
 const arc=(r,a,x=0)=>V(x,cos(a)*r,sin(a)*r),wd=(...a)=>w.block('wood',...a)
 for(const x of [-1.85,1.85]){
   for(let i=0;i<8;i++){
     const a0=(i+.012+(x>0?.5:0))/8*2*PI,a1=a0+.976/8*2*PI
     w.beam('wood',Array.from({length:7},(_,k)=>arc(8.05,mixed(a0,a1,k/6),x)),.55,1.55,damp([0xa9794a,0x9b6d42,0xb78754][i%3],.35),null,{soiled:0,r:.1})
     const a=(i+.5)/8*2*PI;wd(.62,6.6,.95,damp([0xb58450,0xa6764a][i%2],.12),at(x,cos(a)*4.4,sin(a)*4.4,a),{soiled:0,r:.12})
     for(const q of [-.05,.05])w.rod('smooth',[x*1.13,cos(a+q)*8,sin(a+q)*8],[x*1.2,cos(a+q)*8,sin(a+q)*8],.17,0x6a6058,{sides:8,soiled:0})
   }
   w.beam('smooth',Array.from({length:49},(_,k)=>arc(8.92,k/48*2*PI,x)),.75,.16,0x54433a,null,{soiled:0,r:.04})
 }
 for(let i=0;i<24;i++){const a=(i+.5)/24*2*PI;wd(3.2,.3,1.93,damp([0x94683f,0x86603c,0xa1744a][i%3],.6),at(0,...arc(7.35,a).toArray().slice(1),a),{soiled:0,r:.06})}
 for(let i=0;i<12;i++){
   const a=i/12*2*PI,A=arc(7.4,a),B=arc(8.15,a),C=arc(8.93,a-.26),mid=(p,q)=>p.clone().add(q).multiplyScalar(.5)
   for(const [p,q] of [[A,B],[B,C]]){const m=mid(p,q),d=q.clone().sub(p);wd(3.2,d.length()+.16,.26,damp(0xa77a4c,.7),at(m.x,m.y,m.z,atan2(d.z,d.y)),{soiled:0,r:.05})}
 }
 w.rod('wood',[-2.7,0,0],[2.7,0,0],1.35,0x8d6440,{sides:20,soiled:0});for(const x of [-2.45,2.45])w.put('smooth',new T.CylinderGeometry(1.45,1.45,.4,24),0x4b4643,at(x,0,0,0,0,PI/2),{soiled:0})
 w.rod('smooth',[-5.5,0,0],[5.5,0,0],.42,0x77777a,{sides:14,soiled:0});for(const x of [-5.45,5.45])w.put('smooth',new T.CylinderGeometry(.72,.72,.35,6),0x4b4643,at(x,0,0,0,0,PI/2),{soiled:0})
 // Two trestles carry the axle, and posts on them carry the end of the flume.
 const span=(a,b,wide,deep,tone,o={})=>{a=V(...a);b=V(...b);const d=b.clone().sub(a),m=new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),V(1,1,1));return s.block('wood',wide,d.length(),deep,tone,m,{r:.14,...o})}
 const bolt=(x,y,z)=>{const e=sign(x);s.put('plain',new T.CylinderGeometry(.3,.3,.14,12),0x81766b,at(x,y,z,0,0,PI/2));s.put('plain',new T.CylinderGeometry(.17,.17,.26,6),0x4b4643,at(x+e*.05,y,z,0,0,PI/2))}
 for(const e of [-1,1]){
   const x=e*4.5;for(const f of [-1,1]){span([x,-.3,f*7.6],[x,9.7,f*.75],1.15,1.3,OAK);bolt(x+e*.62,3.7,f*4.75)}
   s.block('wood',1,1.1,12.4,0xb58450,at(x,3.7,0),{r:.13});s.block('wood',1.5,1.5,3,0x9b6d42,at(x,9.55-.65,0),{r:.16})
   // The bearing: an iron saddle with its cap.
   s.block('plain',1.1,.5,2.3,IRON,at(x,9.68,0),{r:.08});s.put('plain',new T.TorusGeometry(.62,.2,8,18),IRON,at(x,10,0,0,PI/2));for(const f of [-.85,.85])s.rod('plain',[x,9.8,f],[x,10.3,f],.17,0x6a6058,{sides:6})
   s.block('wood',.9,9.6,.95,OAK,at(x+e*.05,14.9,-1.15),{r:.12});span([x,10.2,-.9],[x,8.6,-1.3],.88,.9,OAK);span([x,14,-1.3],[e*2.6,19.2,-1.2],.5,.6,0xb58450)
 }
 for(const f of [-1,1])s.block('wood',9.8,.95,.8,0xa9794a,at(0,1.5,f*6.75),{r:.12})
 // The flume: floor, two sides, straps, on two more pairs of legs.
 const F0=-15,F1=1,mz=(F0+F1)/2
 s.block('wood',10,.6,.95,0xa9794a,at(0,19.6,-1.15),{r:.1})
 for(const x of [-.95,.95])s.block('wood',1.86,.42,16,damp(0x9b6d42,.7),at(x,20.1,mz),{r:.07});for(const e of [-1,1]){for(const j of [0,1])s.block('wood',.42,1.12,16-(j&&e>0?.1:0),damp([0xb58450,0xa9794a][j],.4),at(e*2.1,20.42+j*1.14,mz),{r:.08})
   for(const z of [-13.4,-9.9,-5.5,-1.15])s.block('wood',.5,3,.75,0x9b6d42,at(e*2.55,21,z),{r:.1})}
 for(const z of [-13.4,-9.9,-5.5,-1.15])s.block('wood',5.9,.42,.75,0xb58450,at(0,22.65,z),{r:.09})
 for(const z of [-13.4,-9.9]){s.block('wood',6.6,.6,.9,0xa9794a,at(0,19.6,z),{r:.1});for(const e of [-1,1])span([e*4,-.3,z],[e*2.6,19.4,z],1,1,OAK);s.block('wood',7,.85,.6,0xb58450,at(0,6,z+.72),{r:.1});for(const e of [-1,1])s.put('plain',new T.CylinderGeometry(.26,.26,.2,8),0x6a6058,at(e*3.5,6,z+1.05,PI/2))}
 for(const e of [-1,1]){span([e*4.25,5.6,-9.5],[e*3.5,15.9,-13.8],.45,.85,0xb58450);bolt(e*4.45,6.5,-9.9);bolt(e*3.78,15,-13.4)}
 const g=s.done(own),wheel=w.done(own);wheel.name='wheel';wheel.position.y=AXLE;g.add(wheel)
 // Thin water off the lip into the buckets, and what they lose further down.
 const map=kit.paint(64,128,(c,W,H)=>{const rand=dice(5);c.clearRect(0,0,W,H);c.fillStyle='rgba(190,224,232,.2)';c.fillRect(0,0,W,H);for(let i=0;i<46;i++){const x=rand()*W,y=rand()*H,l=20+rand()*60;c.fillStyle='rgba(244,252,255,'+(.12+rand()*.4)+')';for(const d of [0,-H])c.fillRect(x,y+d,.8+rand()*2.4,l)}})
 const xyz=[],uv=[],ix=[],sheet=(line,wide,from)=>line.forEach(([z,y],i)=>{const b=xyz.length/3;for(let j=0;j<=4;j++){const u=j/4-.5;xyz.push(u*wide(i/(line.length-1)),y,z+.12*cos(u*9)*(i?1:0));uv.push(from+(u+.5)*.96,-i*.22)}if(i)for(let j=0;j<4;j++)ix.push(b+j-5,b+j,b+j-4,b+j-4,b+j,b+j+1)})
 sheet([[.7,20.42],[1.3,20.4],[2,20.1],[2.7,19.4],[3.3,18.6],[3.75,17.7]],t=>3.5-.7*t,0);sheet([[8.75,8],[9,6],[9.1,4],[9.15,2],[9.2,.05]],t=>2.6+.5*t,.3)
 const water=new T.BufferGeometry();water.setAttribute('position',new T.Float32BufferAttribute(xyz,3));water.setAttribute('uv',new T.Float32BufferAttribute(uv,2));water.setIndex(ix);water.computeVertexNormals()
 const wm=kit.mat(0xffffff,{map,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.15});wm.forceSinglePass=true
 const fall=new T.Mesh(water,wm);fall.name='fall';fall.renderOrder=2;g.add(fall)
 g.userData.update=t=>{map.offset.y=(t*.95)%1;wheel.rotation.x=(t*.42)%(2*PI)}
 g.name='waterwheel';return g
}

// ---- The plank bridge -----------------------------------------------------------------
export const BRIDGE={wide:13,long:26,crown:5.5}
// Height of the deck. It leaves the ground flat at both ends.
export const bridgeTop=z=>abs(z)>=13?0:5.5*cos(PI*z/26)**2
export function footbridge(kit){
 const own=stuff(kit),s=shop(415),N=20,W=26/N,tones=[0xb98a55,0xa87a4a,0xc79a62,0xad8252]
 for(let i=0;i<N;i++){
   // Every plank bends a little with the arch, so that its top is the curve.
   const z0=-13+i*W,long=13+.35*(s.rand()-.5),g=s.block('wood',long,.5,W-.09,0,at(0,-.25,z0+W/2),{r:.06}),p=g.attributes.position,q=g.attributes.normal,c=g.attributes.color,tone=new T.Color(tones[floor(s.rand()*4)]),k=.9+.2*s.rand()
   for(let j=0;j<p.count;j++){const z=p.getZ(j),d=(bridgeTop(z+.01)-bridgeTop(z-.01))/.02;p.setY(j,p.getY(j)+bridgeTop(z));if(q.getY(j)*q.getY(j)>.2){const n=V(q.getX(j),q.getY(j),q.getZ(j)-d*q.getY(j)).normalize();q.setXYZ(j,...n)}
     // Tires have worn the middle pale.
     const e=k*(abs(q.getX(j))>.5?.7:1);c.setXYZ(j,tone.r*e,tone.g*e,tone.b*e)}
   for(const e of [-1,1])for(const d of [-.3,.3]){const z=z0+W/2+d;s.put('plain',new T.CylinderGeometry(.13,.13,.05,6),0x5d5550,at(e*6.05,bridgeTop(z)+.012,z,-Math.atan((bridgeTop(z+.1)-bridgeTop(z-.1))/.2)))}
 }
 const line=(from,to,n,lift,k=1)=>Array.from({length:n+1},(_,i)=>{const z=mixed(from,to,i/n);return V(0,bridgeTop(z)*k+lift,z)}),bolt=(x,y,z)=>{s.put('plain',new T.CylinderGeometry(.27,.27,.12,9),0x81766b,at(x,y,z,0,0,PI/2));s.put('plain',new T.CylinderGeometry(.15,.15,.26,6),0x4b4643,at(x,y,z,0,0,PI/2))}
 for(const e of [-1,1]){
   s.beam('wood',line(-11,11,16,-1.18),.95,1.35,0x8f6640,at(e*6.05,0,0),{r:.12})
   s.beam('wood',line(-11.7,11.7,18,6.5,.74),1.35,.55,0xc09058,at(e*7.05,0,0),{r:.16,ends:.8});s.beam('wood',line(-11,11,16,3.4,.86),.5,.8,0xb0824e,at(e*6.85,0,0),{r:.1})
   for(const z of [-10.4,-5.2,0,5.2,10.4]){
     const t=bridgeTop(z)*.74+6.25,b=abs(z)>10?-.4:bridgeTop(z)-2.1;s.block('wood',.95,t-b,.95,OAK,at(e*7.03,(t+b)/2,z),{r:.13});bolt(e*7.54,bridgeTop(z)-1.1,z);bolt(e*7.54,bridgeTop(z)*.86+3.4,z)
     // Rope is wound round the posts under the rail.
     if(z%10.4===0)for(let i=0;i<4;i++)s.put('plain',new T.TorusGeometry(.67,.115,4,14),i%2?0xdabb82:0xc9a468,at(e*7.03,bridgeTop(z)*.74+5.1+i*.2,z,PI/2+.05,PI/4))
   }
 }
 const g=s.done(own);g.name='footbridge';return g
}

// ---- Things that stand about ------------------------------------------------------------
// Loose earth over a rectangle or an oval, with walls down to `foot`.
function heap(s,w,d,high,foot,m,{oval=false,step=1.1,lump=.22,tilt=0}={}){
 const nx=max(6,Math.ceil(w/step)),nz=max(6,Math.ceil(d/step)),xyz=[],ix=[],k=s.rand()*20
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){let u=i/nx*2-1,v=j/nz*2-1;const rim=max(abs(u),abs(v)),k4=oval&&rim?rim/(u**4+v**4)**.25:1,x=u*k4,z=v*k4,X=x*w/2,Z=z*d/2
   xyz.push(X,-tilt*Z+(rim===1?foot:high(x,z)+lump*(1.2*abs(sin(X*.9+k+.6*sin(Z*.7))*sin(Z*.85+k*2+.5*sin(X*.8)))+.5*sin(X*2.1+Z*1.3+k)+.4*sin(Z*2.3-X*1.7))),Z);if(i<nx&&j<nz){const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,b,a+1,b,b+1,a+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(xyz.length/3*2),2));g.setIndex(ix);g.computeVertexNormals()
 const crumb=new T.Color(0x7a5236);s.put('plain',g,(v,c)=>c.copy(earth).lerp(crumb,clamp(.4+.5*sin(v.x*2.3+k)*sin(v.z*2.6)+.25*sin(v.x*5+v.z*4))),m,{soiled:0,vary:.04})
}
// Clods on top of a bed, half sunk.
function clods(s,w,d,y,n){for(let i=0;i<n;i++){const r=.16+.26*s.rand()**2;s.put('plain',new T.SphereGeometry(r,6,4),(v,c)=>c.set(0x674429).multiplyScalar(.8+.3*clamp(v.y/r+.5)),at((s.rand()-.5)*w,y+(s.rand()-.8)*.3,(s.rand()-.5)*d,s.rand()*3,s.rand()*6,0,[1.1,.6,1.3]),{soiled:0})}}
// A cabbage of radius r: a wrapped heart and leaves that open round it.
function cabbage(s,m,r,a=new T.Color(0x4f8a4a),b=new T.Color(0xa9c878)){
 s.ball('green',r*.74,(v,c)=>c.copy(b).multiplyScalar(.8+.2*v.y/r+.06*sin(atan2(v.z,v.x)*9+v.y*3)),at(0,r*.85,0).premultiply(m),{sides:18,rows:12,soiled:0})
 for(let i=0;i<12;i++){
   const open=i<5?.05:i<9?.34:.74,R=6,C=6,xyz=[],uv=[],ix=[]
   for(let q=0;q<=R;q++)for(let j=0;j<=C;j++){
     // Broad and round at the end, hemmed with a slow ruffle.
     const t=1-(1-q/R)**1.5,u=j/C*2-1,wide=t<.55?mixed(.45,1.08,sin(t/.55*PI/2)):1.08*sqrt(max(.02,1-((t-.55)/.46)**2)),hem=max(0,max(abs(u),t)-.6)/.4
     const e=.35+t*(2.3-open*.75),w=u*wide,rr=r*(.8+.04*(i%3)+open*t*t*1.05+.05*sin(u*5+t*6+i*2)*hem-.03*(1-min(1,abs(u)*6)))
     xyz.push(sin(w)*sin(e)*rr,r*.85-cos(e)*rr*(1-open*.35*t),cos(w)*sin(e)*rr);uv.push(u,t);if(q<R&&j<C){const A=q*(C+1)+j,B=A+C+1;ix.push(A,A+1,B,B,A+1,B+1)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
   s.put('green',g,(v,c,n,k)=>c.copy(i<5?b:a).lerp(i<5?a:b,(i<5?.3:.15)+.4*abs(uv[k*2])*uv[k*2+1]),at(0,0,0,0,i*2.4,0).premultiply(m),{vary:.08,soiled:0,plain:false})
 }
}
// Rounded rings laid over each other, smooth all the way round.
function loft(rings,N=48,turns=2){
 const xyz=[],uv=[],ix=[];rings.forEach(({x,z,y,r,cz=0,u,tip=0},q)=>{
   for(let j=0;j<=N;j++){const a=j/N*2*PI,e=r,C=cos(a),S=sin(a),k=(abs(C)**e+abs(S)**e)**(-1/e);const X=C*k*x,Z=S*k*z+cz;xyz.push(X,y-tip*Z,Z);uv.push(u,j/N*turns);if(q&&j<N){const b=q*(N+1)+j,o=b-N-1;ix.push(o,b,o+1,b,b+1,o+1)}}
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 const n=g.attributes.normal;for(let q=0;q<rings.length;q++){const a=q*(N+1),b=a+N,v=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,...v);n.setXYZ(b,...v)}
 return g
}
// The wheel is at +z, the handles at -z.
export function barrow(kit){
 const own=stuff(kit),s=shop(289),GREEN=0x4f8f5c,tip=.14,{rod,put,tube}=s
 // One skin of steel: under the floor, up the outside, over the rolled rim, down inside.
 const ring=(k,y,u,grow=0)=>({x:mixed(4.6,8,k)+grow,z:mixed(5.6,9.6,k)+grow,cz:mixed(-.6,.3,k),y:8.2+y,r:mixed(3.6,4.4,k),u,tip})
 put('coat',loft([{x:.01,z:.01,cz:-.6,y:8.2,r:3,u:.75,tip},ring(-.12,0,.62),ring(0,.12,.54),ring(.03,.4,.515),ring(.3,2.4,.62),ring(.65,5,.76),ring(.95,7.2,.93),ring(1,7.5,.975,.12),ring(1,7.55,.985,.5),ring(1,7.85,.99,.66),ring(1,8.12,.985,.42),ring(1,8.1,.97,.05),ring(1,7.8,.95,-.2),ring(.7,5.4,.8,-.2),ring(.5,3.6,.7,-.2)]),GREEN,null,{soiled:.25})
 {const k=.7,X=mixed(4.6,8,k)-.12,Z=mixed(5.6,9.6,k)-.12,cz=mixed(-.6,.3,k),y=8.2+5.4;heap(s,X*2,Z*2,(x,z)=>y+.2+1.5*max(0,1-x*x-z*z),y-.05-tip*cz,at(0,0,cz),{oval:true,step:1.1,tilt:tip})}
 clods(s,10,13,13.9,16)
 for(const [x,z,r,a] of [[-3.3,-3.4,3,.3],[3.1,-1.5,2.75,1.4],[-2.3,3.4,2.7,2.6],[3.4,4.7,2.3,4]])cabbage(s,at(x,14.1-z*tip+.5*(1-abs(x)/5),z,.16*sin(a*3),a,.2*cos(a*2)),r)
 // Ash shafts from the axle to the grips.
 for(const e of [-1,1]){
   const A=V(e*2.1,4.5,14),B=V(e*6.6,10.6,-13.2),d=B.clone().sub(A),m=new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,0,-1),d.clone().normalize()),V(1,1,1))
   s.block('wood',1.05,1.35,d.length(),0xb98a55,m,{r:.2});const C=B.clone().add(d.clone().normalize().multiplyScalar(3.8));rod('wood',[...B],[...C],.52,0xc79a62,{sides:14});rod('plain',[...B.clone().lerp(C,.25)],[...C.clone().add(d.clone().normalize().multiplyScalar(.05))],.66,0xc4572c,{sides:14});for(let i=0;i<4;i++){const p=B.clone().lerp(C,.35+i*.17);put('plain',new T.TorusGeometry(.66,.07,4,14),0xa8451f,new T.Matrix4().compose(p,new T.Quaternion().setFromUnitVectors(V(0,0,1),d.clone().normalize()),V(1,1,1)))}
   // A leg bent from one bar, with a foot, and its stay.
   tube('coat',[[e*5.6,9.2,-5],[e*5.9,5,-6.4],[e*6,.75,-7],[e*6,.42,-7.6],[e*6,.42,-9.4],[e*6,.9,-9.9],[e*5.95,5,-9.9],[e*6.1,9.9,-9.9]],.42,GREEN,{sides:9,steps:34});rod('coat',[e*5.95,4.4,-9.9],[e*5.7,4.6,-6.4],.26,GREEN)
   rod('coat',[e*2.6,5,12.2],[e*4.6,13.2,9.3],.3,GREEN);block3(s,e)
 }
 rod('coat',[-5.95,4.6,-9.9],[5.95,4.6,-9.9],.3,GREEN)
 // The wheel: a fat tire with blocks, a pressed rim and a hub.
 {
   const m=at(0,4.3,12.7,0,0,PI/2),R=0x3a3634,rubber=(v,c)=>c.set(R).multiplyScalar(.85+.4*exp(-(((hypot(v.x,v.z)-3.3)/.3)**2)))
   s.lathe('plain',[[2.75,-.7],[3.1,-1.05],[3.7,-1.05],[4.1,-.72],[4.18,0],[4.1,.72],[3.7,1.05],[3.1,1.05],[2.75,.7],[2.75,-.7]],rubber,m,{sides:40,soiled:.35})
   for(let i=0;i<26;i++)for(const e of [-1,1]){const a=(i+(e>0?.5:0))/26*2*PI;s.brick(.62,.8,.42,R,at(cos(a)*4.14,e*.42,sin(a)*4.14,0,PI/2-a,0).premultiply(m).multiply(at(0,0,0,0,0,e*.35)),{r:.08,soiled:.4})}
   s.lathe('coat',[[0,-.75],[.9,-.75],[1,-.3],[2,-.12],[2.5,-.5],[2.85,-.72],[2.9,-.6],[2.9,.6],[2.85,.72],[2.5,.5],[2,.12],[1,.3],[.9,.75],[0,.75]],0xc4572c,m,{sides:30});rod('plain',[-2.7,4.3,12.7],[2.7,4.3,12.7],.36,0x81766b,{sides:10})
   for(const e of [-1,1])put('plain',new T.CylinderGeometry(.62,.62,.35,6),IRON,at(e*2.75,4.3,12.7,0,0,PI/2))
 }
 const g=s.done(own);g.name='barrow';return g
}
// Bolts that hold the tray to the shafts.
function block3(s,e){for(const z of [-4,3.4]){const y=mixed(4.5,10.6,(14-z)/27.2),x=mixed(2.1,6.6,(14-z)/27.2);s.block('plain',.16,1.9,1,IRON,at(e*(x+.6),y+.35,z,0,-e*.16),{r:.05});for(const q of [-.3,.75])s.put('plain',new T.SphereGeometry(.2,8,6),0x81766b,at(e*(x+.7),y+q,z))}}

export function butt(kit){
 const own=stuff(kit),s=shop(561),N=22,H=20.6,R=y=>6.1+1.25*sin(PI*clamp(y/H))**.9,{put,rod}=s,tones=[0xa9794a,0x97693f,0xb78653,0x8d623c]
 for(let i=0;i<N;i++){
   // Each stave is its own board: a flat arc with a groove on both sides.
   const xyz=[],uv=[],ix=[],Q=12,lane=floor(s.rand()*8),off=s.rand()*5,cols=[[0,-.16],[.06,-.02],[.35,.02],[.65,.02],[.94,-.02],[1,-.16]],C=cols.length
   for(let q=0;q<=Q;q++)for(const [u,o] of cols){const y=q/Q*H,a=(i+u)/N*2*PI,r=R(y)+o-(q===0||q===Q?.12:0);xyz.push(cos(a)*r,y,sin(a)*r);uv.push((lane+.05+.9*u)/8,off+y/18)}
   for(let q=0;q<Q;q++)for(let j=0;j<C-1;j++){const a=q*C+j,b=a+C;ix.push(a,b,a+1,b,b+1,a+1)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
   const k=i*1.7,tone=tones[i*7%4],damp=new T.Color(0x5f4a34);put('wood',g,(v,c,n,j)=>{c.set(tone).lerp(damp,.55*exp(-v.y/2.5)+.2*clamp(sin(v.y*.9+k)));if([0,C-1].includes(j%C))c.multiplyScalar(.42)},null,{vary:.06})
 }
 for(const y of [1.7,5.6,15,18.9]){
   const h=y<3||y>18?1.15:.95,f=.13;s.lathe('plain',[[R(y-h/2)-.1,y-h/2],[R(y-h/2)+f,y-h/2],[R(y-h/2)+f+.04,y-h/2+.05],[R(y+h/2)+f+.04,y+h/2-.05],[R(y+h/2)+f,y+h/2],[R(y+h/2)-.1,y+h/2]],(v,c)=>c.set(0x55504e).lerp(RUST,.6*clamp(sin(atan2(v.z,v.x)*5+y)+.4*sin(v.y*7))),null,{sides:44,soiled:.2})
   const a=.9+y;for(const d of [-.045,.045])for(const q of [-.22,.22])put('plain',new T.SphereGeometry(.17,8,6),0x7a7370,at(cos(a+d)*(R(y)+f+.04),y+q,sin(a+d)*(R(y)+f+.04)))
 }
 // The lid: five boards sawn round, two battens and a handle.
 const lid=6.55;for(let i=0;i<5;i++){
   const w=lid*2/5,a=-lid+i*w+.04,b=a+w-.08,arc=new T.Shape(),edge=x=>sqrt(max(0,lid*lid-x*x));for(let k=0;k<=8;k++){const x=mixed(a,b,k/8);k?arc.lineTo(x,edge(x)):arc.moveTo(x,edge(x))}for(let k=8;k>=0;k--){const x=mixed(a,b,k/8);arc.lineTo(x,-edge(x))}
   const g=new T.ExtrudeGeometry(arc,{depth:.5,bevelEnabled:true,bevelSize:.06,bevelThickness:.08,bevelSegments:1,curveSegments:1}),p=g.attributes.position,uv=g.attributes.uv,lane=[2,5,6,0,3][i];for(let j=0;j<p.count;j++)uv.setXY(j,(lane+.06+.88*clamp((p.getX(j)-a)/w))/8,p.getY(j)/20+i*.3)
   put('wood',g,[0xb98a55,0xa87a4a,0xc09058][i%3],at(0,H+.02,0,-PI/2))
 }
 for(const z of [-3.4,3.4])s.block('wood',10.4,.42,1.2,0x9b6d42,at(0,H+.78,z),{r:.1});for(const e of [-1,1])s.block('wood',.7,.6,.9,0x8d623c,at(e*1.5,H+.8,0),{r:.1});s.block('wood',4.2,.5,.9,0xc09058,at(0,H+1.15,0),{r:.16})
 // A brass tap low at the front.
 {const y=3.9,z=R(3.9);put('plain',new T.CylinderGeometry(.95,.95,.3,18),BRASS,at(0,y,z+.12,PI/2));rod('plain',[0,y,z],[0,y,z+2.5],.42,BRASS,{sides:14});s.ball('plain',.68,BRASS,at(0,y,z+1.9),{sides:14,rows:10});s.tube('plain',[[0,y,z+2.2],[0,y-.05,z+2.9],[0,y-.5,z+3.25],[0,y-1.3,z+3.3]],.4,BRASS,{sides:12,steps:12});put('plain',new T.TorusGeometry(.42,.13,8,16),BRASS,at(0,y-1.3,z+3.3,PI/2))
  rod('plain',[0,y+.5,z+1.9],[0,y+1.4,z+1.9],.2,BRASS);s.block('plain',2.1,.3,.5,0x9c3a2a,at(0,y+1.5,z+1.9),{r:.13});put('plain',new T.SphereGeometry(.2,10,7),BRASS,at(0,y+1.68,z+1.9))}
 const g=s.done(own);g.name='butt';return g
}
const RUST=new T.Color(0x8a4f2c)

// Front, the low side, at +z.
export function coldframe(kit){
 const own=stuff(kit),s=shop(877),{block}=s,tones=[0xa9794a,0xb98a55,0x9b6d42]
 for(let j=0;j<2;j++)block('wood',26,2.44,.9,tones[j],at(0,1.24+j*2.5,7.55),{r:.12});for(let j=0;j<3;j++)block('wood',26,2.6,.9,tones[(j+1)%3],at(0,1.31+j*2.66,-7.55),{r:.12})
 for(const e of [-1,1]){
   block('wood',.9,2.44,14.1,tones[2],at(e*12.55,1.24,0),{r:.12})
   // The upper board is sawn on the slant.
   const q=new T.Shape([[-7,2.6],[7,2.6],[7,4.98],[-7,7.85]].map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(q,{depth:.74,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1}),p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++)uv.setXY(i,(2.05+.9*clamp((p.getY(i)-2.5)/5.5))/8,p.getX(i)/22);s.put('wood',g,tones[1],at(e*12.55-.37,0,0,0,-PI/2))
   for(const [z,h] of [[6.5,4.6],[-6.5,7.3]])block('wood',1.3,h,1.3,0x8d623c,at(e*11.5,h/2,z),{r:.12});for(const [z,n,x] of [[8.02,2,11.5],[-8.02,3,11.5]])for(let j=0;j<n;j++)for(const d of [-.6,.6])s.put('plain',new T.CylinderGeometry(.17,.17,.08,8),0x8c8174,at(e*x,1.25+j*2.55+d,z,PI/2))
 }
 heap(s,24.4,14.4,(x,z)=>3+.25*sin(z*9),0,null,{lump:.18,step:1.3})
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){const x=-9.4+i*4.7,z=-4.4+j*4.4;salad(s,at(x+.3*sin(i*5+j),3,z,0,i+j*2),2+.25*sin(i*3+j*7),(i+j)%3?DEEP:new T.Color(0x5c2c3c),(i+j)%3?new T.Color(0x8fb84a):new T.Color(0xa9654e),9)}
 // The lid is hinged at the back and stands on a notched stick.
 const long=16.6,open=.3,m=at(0,8.1,-7.9,-open),B=(w,h,d,x,z,o)=>block('coat',w,h,d,CREAM,at(x,.35,z).premultiply(m),{worn:true,soiled:0,vary:.04,...o})
 for(const e of [-1,1])B(1.4,.75,long,e*12.5,long/2);for(const x of [-4.1,4.1])B(.6,.6,long-2,x,long/2);B(23.8,.75,1.4,0,.7);B(23.8,.75,1.4,0,long-.7)
 const panes=[];for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x0=-11.9+i*8,x1=x0+7.8,z0=1.3+j*7,z1=z0+7.1,k=i===2&&j===1?3:(i+j)%2,P=[[x0,z1],[x1,z1],[x1,z0],[x0,z0]].map(([x,z])=>[...V(x,.36+.12*j,z).applyMatrix4(m)]),n=V(0,1,0).transformDirection(m)
   panes.push(shape(P.flat(),[n,n,n,n].flatMap(q=>[...q]),[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[(k%2+.02+.96*u)/2,1-((k>>1)+1-(.02+.96*v))/2]).flat(),[0,1,2,0,2,3]))}
 for(const e of [-1,1]){const h=V(e*8,.1,0).applyMatrix4(m);block('plain',2.4,.2,1.7,IRON,at(h.x,h.y+.72,h.z+.8,-open),{r:.06});s.rod('plain',[e*8-1.3,h.y+.5,h.z],[e*8+1.3,h.y+.5,h.z],.3,IRON)}
 const tipAt=V(9.2,0,long-.8).applyMatrix4(m),foot=V(9.2,5,7.4),d=tipAt.clone().sub(foot);block('wood',.9,d.length(),.7,0xc79a62,new T.Matrix4().compose(foot.clone().add(tipAt).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),V(1,1,1)),{r:.1})
 const g=s.done(own),o=new T.Mesh(mergeGeometries(panes),own.glass);o.name='glass';o.renderOrder=2;g.add(o);g.name='coldframe';return g
}

// w along x, d along z, both over the boards.
export function bed(kit){
 const {w,d,h=3}=kit,own=stuff(kit),s=shop(1000+floor(w*7+d*13)),n=max(1,round(h/1.7)),H=h/n,tones=[0xa9794a,0xb98a55,0x9b6d42,0xb07f4c],pick=()=>tones[floor(s.rand()*4)]
 for(let j=0;j<n;j++){
   const y=(j+.5)*H,o={r:.13,soiled:.7}
   // Long sides are made of several boards, joined at a stake.
   for(const [long,alongX,off] of [[w,true,d/2-.45],[d-1.8,false,w/2-.45]])for(const e of [-1,1]){const k=max(1,Math.ceil(long/40)),L=long/k;for(let i=0;i<k;i++){const q=-long/2+(i+.5)*L;block2(s,alongX,L-.05,H-.06,q,y,e*off,pick(),o)}}
 }
 for(const x of [-1,1])for(const z of [-1,1]){const X=x*(w/2-1.55),Z=z*(d/2-1.55);s.block('wood',1.4,h+.7,1.4,0x8d623c,at(X,(h+.7)/2,Z),{r:.18});for(let j=0;j<n;j++)for(const q of [-.3,.3])for(const [a,b,c] of [[X+q,z*(d/2+.01),0],[x*(w/2+.01),Z+q,1]])s.put('plain',new T.CylinderGeometry(.15,.15,.08,8),0x8c8174,c?at(a,(j+.5)*H,b,0,0,PI/2):at(a,(j+.5)*H,b,PI/2))}
 heap(s,w-1.7,d-1.7,(x,z)=>h-.55+.35*(1-max(abs(x),abs(z))**4),0,null,{step:max(.85,sqrt(w*d/1300))})
 clods(s,w-3,d-3,h-.1,min(60,round(w*d/16)))
 const g=s.done(own);g.name='bed';return g
}
function block2(s,alongX,long,high,along,y,off,tone,o){alongX?s.block('wood',long,high,.9,tone,at(along,y,off),o):s.block('wood',.9,high,long,tone,at(off,y,along),o)}

// list: {x,y=0,z,a=0,s=1}. Two draws for all of them.
export function trays(kit){
 const {list}=kit,own=stuff(kit),s=shop(67),I=at();tray(s,I,'smooth')
 cells.forEach(([u,w],i)=>{if(i!==7&&i!==16)seedling(s,at(u+.15*sin(i*3),.88,w+.1*cos(i*5),0,i*1.3).premultiply(I),1.35+.45*s.rand(),i%5?DEEP:new T.Color(0x57843a),new T.Color(i%5?0x8fb84a:0xa8bb5a),3)})
 const leaves=own.windy
 return placed('trays',[...s.lots].map(([kind,parts])=>[mergeGeometries(parts),kind==='green'?leaves:own[kind]]),list)
}
function placed(name,parts,list,more){
 const g=new T.Group();g.name=name
 for(const [geometry,material] of parts){const o=new T.InstancedMesh(geometry,material,list.length);list.forEach((p,i)=>{o.setMatrixAt(i,at(p.x,p.y??0,p.z,p.rx??0,p.a??0,p.rz??0,p.s??1));more?.(o,p,i)});o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();g.add(o)}
 return g
}
export const NAMES=['cabbage','beans','sweetcorn','tomatoes','carrots','pumpkins','lettuce','radishes','peas']
// Brush letters: [width, strokes]. Phones have no handwriting font of their own.
const HAND={
 a:[9,'M7-9C2-11 0-7 0-4C0 1 5 1 7-4M7-10L7-2Q7 0 8.5-.3'],b:[9.5,'M1-17L1 0M1-6C3-11 9-10 8-4C7 1 2 1 1-2'],c:[8.5,'M7-8C4-12 0-8 0-4C0 1 5 1 7-2'],d:[9.5,'M7-9C2-11 0-7 0-4C0 1 5 1 7-4M7-17L7 0'],
 e:[9,'M.5-5L7-6C7-11 0-11 0-4C0 1 5 1 7-2'],g:[9.5,'M7-9C2-11 0-7 0-4C0 1 5 1 7-4M7-10L7 2C7 7 1 7 0 4'],h:[9.5,'M1-17L1 0M1-6C3-11 7-11 7-6L7 0'],i:[4.5,'M1-9.5L1 0M1-14L1.3-14.3'],k:[8.5,'M1-17L1 0M7-10L1-4L7 0'],
 l:[5,'M1-17L1-2Q1 0 3 0'],m:[14,'M1-10L1 0M1-6C3-11 6-11 6-6L6 0M6-6C8-11 11-11 11-6L11 0'],n:[9.5,'M1-10L1 0M1-6C3-11 7-11 7-6L7 0'],o:[9.8,'M4-10C-1-10-1 0 4 0C9 0 9-10 4-10'],p:[10,'M1-10L1 6M1-6C3-11 9-10 8-4C7 1 2 1 1-2'],
 r:[7.8,'M1-10L1 0M1-5C2-9 4-11 6-9'],s:[8,'M6-9C2-12-1-7 3-5.5C8-4 6 1 0-1'],t:[7.6,'M3-15L3-3C3 0 5 0 6-1M0-10L6-10'],u:[9.8,'M1-10L1-4C1 1 6 1 7-4M7-10L7 0'],w:[12,'M0-10L2.5 0L5-8L7.5 0L10-10']
}
// list: {x,y=0,z,a=0,s=1,name,color}. name: one of NAMES or its number. One draw.
// Three words lie over each other in the picture, one in each color channel.
export function labels(kit){
 const {list}=kit,s=shop(29),wd=(w,h,d,x,y,z,tone,rz=0)=>s.block('plain',w,h,d,tone,at(x,y,z,0,0,rz),{r:.1,soiled:.5,vary:.05})
 const map=kit.paint(256,256,(c,W,H)=>{
   c.fillStyle='#000';c.fillRect(0,0,W,H);c.globalCompositeOperation='lighter';c.textAlign='center';c.textBaseline='middle';c.lineCap='round'
   NAMES.forEach((word,i)=>{
     c.fillStyle=c.strokeStyle=['#f00','#0f0','#00f'][i%3];const y=38+floor(i/3)*85;c.save();c.translate(128,y);c.rotate((i%4-1.5)*.018)
     const letters=[...word].map(l=>HAND[l]),long=letters.reduce((n,[w])=>n+w,0)-1.5,k=min(3.15,226/long);c.scale(k,k);c.lineWidth=2.15;c.lineJoin='round';let x=-long/2
     letters.forEach(([w,d],n)=>{c.save();c.translate(x,5.2+.5*sin(n*2.3+i));c.rotate(.035*sin(n*3.7+i));c.stroke(new Path2D(d));c.restore();x+=w});c.restore()
     c.lineWidth=3.5;c.beginPath();for(let k=0;k<=20;k++)c.lineTo(46+k*8.2,y+33+2*sin(k*.9+i));c.stroke()
   })
 });map.colorSpace=T.NoColorSpace
 // White parts take each label's own color, the stake stays wood.
 wd(5.4,1.95,.36,0,4.95,.2,0xffffff);wd(.85,5.6,.42,0,2.7,-.18,0xb98a55);for(const x of [-.22,.22])s.put('plain',new T.CylinderGeometry(.12,.12,.06,8),0x6f6a66,at(x,5.7-(x>0?1.5:0),.4,PI/2),{soiled:0})
 const g=mergeGeometries([...s.lots.get('plain')]),p=g.attributes.position,uv=g.attributes.uv,board=new Float32Array(p.count),n=g.attributes.normal,first=s.lots.get('plain')[0].attributes.position.count
 for(let i=0;i<p.count;i++){board[i]=i<first?1:0;uv.setXY(i,p.getX(i)/5.4+.5,i<first&&n.getZ(i)>.5?(p.getY(i)-3.975)/1.95:-9)}
 g.setAttribute('board',new T.BufferAttribute(board,1))
 const word=new Float32Array(list.length),tone=new Float32Array(list.length*3),c=new T.Color()
 list.forEach((l,i)=>{word[i]=typeof l.name==='number'?l.name:max(0,NAMES.indexOf(l.name));c.set(l.color??[0xf2dcae,0xe9b872,0xf2dcae,0x9fc0cf][i%4]).toArray(tone,i*3)})
 g.setAttribute('word',new T.InstancedBufferAttribute(word,1));g.setAttribute('tone',new T.InstancedBufferAttribute(tone,3))
 const m=kit.mat(0xffffff,{map,vertexColors:true,roughness:.75})
 m.onBeforeCompile=q=>{
   q.vertexShader='attribute float board,word;attribute vec3 tone;varying vec4 sign;varying vec3 spot,coat;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float line=floor(word/3.+.01),lane=word-line*3.;coat=mix(vec3(1.),tone,board);spot=position;
    sign=vec4(lane<.5,lane>.5&&lane<1.5,lane>1.5,board);vMapUv=vec2(uv.x,uv.y<-1.?-9.:1.-(line+1.-uv.y)*.332);`)
   q.fragmentShader='varying vec4 sign;varying vec3 spot,coat;\n'+q.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`#include <color_fragment>
    diffuseColor.rgb*=coat;
    float along=sign.w>.5?spot.y:spot.x,far=sign.w>.5?spot.x:spot.y,wave=sin(along*21.+1.3*sin(far*1.1)+.8*sin(along*3.+far*.5));
    diffuseColor.rgb*=1.-.13*smoothstep(.35,1.,wave);
    float ink=vMapUv.y<-1.?0.:dot(texture2D(map,vMapUv).rgb,sign.xyz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.05,.075),smoothstep(.3,.62,ink));`)
 }
 m.customProgramCacheKey=()=>'plant labels'
 return placed('labels',[[g,m]],list)
}
