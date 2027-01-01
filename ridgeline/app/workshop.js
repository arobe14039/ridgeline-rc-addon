import {grain} from './surface.js'
import {isLean} from './pictures.js'
import {lighter as T} from './lighter.js'
import {cupBounds,cupPath,cookies,waffles,arches,dishes,fruit,bowls,jars,towers,pins,highRoad} from './tabletop.js'
import {noise} from './weather.js'
import {poles} from './props.js'
import {stock} from './pantry.js'
const {sin,cos,PI,max,min,hypot}=Math

export function furnish({ground,lamplit,shadow,part,endPart,scene,patches,box,mat,add,paint,ring,cylinder,shade,foil,cream,card,dark,red,blue,yellow,rand,larder,bakes}){
 const porcelain=mat(0xfff8df,{roughness:.17}),ink=mat(0x1f6a72),mint=mat(0x73cbbb,{roughness:.23})
 const orange=mat(0xfa5617),rubber=mat(0x1d2224),steel=mat(0xb1b9b9,{metalness:.72,roughness:.32})
 const glow=mat(0xffefb2,{emissive:0xffab49,emissiveIntensity:2.1})
 const colors=[red,blue,yellow,mint]
 const speckle=paint(512,512,(c,w,h)=>{
   c.fillStyle='#ede6db';c.fillRect(0,0,w,h)
   for(let i=0;i<58000;i++){c.fillStyle=rand()<.52?'#583e271d':'#ffffffa3';c.fillRect(rand()*w,rand()*h,rand()*3,rand()*2)}
 })
 speckle.repeat.set(7,9)
 function tube(m,points,r=.05){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
   add(new T.TubeGeometry(path,32,r,7),m,0,0,0)
 }
 function label(m,x,y,z,w,h,turn=0){
   add(new T.PlaneGeometry(w,h),m,x,y,z,0,turn)
 }
 const cloth=paint(512,512,(c,w,h)=>{
   c.fillStyle='#fff2d4';c.fillRect(0,0,w,h)
   c.fillStyle='#cb262492'
   for(let i=0;i<8;i++){c.fillRect(i*64,0,32,h);c.fillRect(0,i*64,w,32)}
   c.fillStyle='#46190736'
   for(let i=0;i<w;i+=3){c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
 })
 cloth.repeat.set(2,6)
 // Wind ripples drawn on the flour: short strokes that taper off, crisp from
 // close by and from above. They thin out where they would shimmer.
 function ripples(m){
   m.onBeforeCompile=s=>{
     s.uniforms.rippleNoise=noise
     s.vertexShader='varying vec3 ripplePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nripplePos=(modelMatrix*vec4(position,1.)).xyz;')
     s.fragmentShader='uniform sampler2D rippleNoise;varying vec3 ripplePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=ripplePos.xz;float bend=textureLod(rippleNoise,q*.021,3.5).r,patches=textureLod(rippleNoise,q*.034+.4,3.).r;
      float wave=q.x*.34+q.y*.86+bend*5.5+ripplePos.y*.55,wide=fwidth(wave);
      float line=abs(fract(wave)-.5),thick=.13*smoothstep(.46,.66,patches);
      float stroke=(1.-smoothstep(thick,thick+max(.035,wide*1.2),line))*step(.002,thick)*(1.-smoothstep(.16,.42,wide));
      diffuseColor.rgb*=1.-stroke*vec3(.15,.18,.06);`)
   }
   m.customProgramCacheKey=()=>'ripples';return m
 }
 // Flour: hollows turn violet, crests warm, and somebody has driven here before.
 function dusted(g,data,cols,rows){
   const color=new Float32Array(data.length),far=9,y=(i,j)=>data[(max(0,min(rows-1,j))*cols+max(0,min(cols-1,i)))*3+1],smooth=v=>{v=max(0,min(1,v));return v*v*(3-2*v)}
   const tracks=[t=>[-54+30*t,-20+5*sin(t*7)],t=>[-37+4.6*sin(t*5),-46+42*t]],marks=new Float32Array(cols*rows)
   for(const track of tracks)for(let n=0;n<=900;n++){
     const [x,z]=track(n/900),[X,Z]=track((n+1)/900),l=hypot(X-x,Z-z)
     for(const s of [-1,1]){
       const u=(x-s*(Z-z)/l*.92-data[0])/.2,v=(z+s*(X-x)/l*.92-data[2])/.2
       for(let j=Math.floor(v)-1;j<v+2;j++)for(let i=Math.floor(u)-1;i<u+2;i++)if(i>=0&&j>=0&&i<cols&&j<rows)marks[j*cols+i]=max(marks[j*cols+i],1-smooth(hypot(i-u,j-v)/1.7))
     }
   }
   // Two flat tones with a soft edge between them, as if laid on with a brush,
   // and thin bright crests: one smooth ramp looks out of focus from above.
   const ring=(i,j,far)=>{let sum=0;for(let k=0;k<8;k++)sum+=y(i+Math.round(far*cos(k*PI/4)),j+Math.round(far*sin(k*PI/4)))/8;return sum-y(i,j)}
   const step=(v,at,soft)=>smooth((v-at)/soft+.5)
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     const k=j*cols+i,wide=ring(i,j,far),near=ring(i,j,3)
     const low=step(wide,.07,.06)*.45+step(wide,.27,.08)*.4,crest=step(-near,.022,.014)*(1-low)
     const shade=min(1,low+step(marks[k],.45,.5)*.5)
     color.set([1-.30*shade+.05*crest,.955-.35*shade+.05*crest,.875-.10*shade+.08*crest],k*3)
   }
   g.setAttribute('color',new T.BufferAttribute(color,3))
 }
 // Print the curbs, skid marks and racing line from the suspension path.
 const finerFlour=(g,cols,rows)=>{const s2=isLean()?1:2,c=cols+1,C=s2*cols+1,R=s2*rows+1,out=new T.BufferGeometry(),w=[-1/16,9/16,9/16,-1/16];for(const name of ['position','uv','color']){const s=g.attributes[name],n=s.itemSize,A=new Float32Array(C*R*n),q=(i,j,k)=>s.array[(Math.min(rows,Math.max(0,j))*c+Math.min(cols,Math.max(0,i)))*n+k],cubic=name!=='uv'
   for(let J=0;J<R;J++)for(let I=0;I<C;I++){const i=s2>1?I>>1:I,j=s2>1?J>>1:J,a=s2>1?I&1:0,b=s2>1?J&1:0,edge=!cubic||i<1||j<1||i>cols-2||j>rows-2;for(let k=0;k<n;k++){let v=0
     const row=(j,k)=>!a?q(i,j,k):edge||(name==='position'&&k!==1)?(q(i,j,k)+q(i+1,j,k))/2:w.reduce((t,m,o)=>t+m*q(i-1+o,j,k),0)
     v=!b?row(j,k):edge||(name==='position'&&k!==1)?(row(j,k)+row(j+1,k))/2:w.reduce((t,m,o)=>t+m*row(j-1+o,k),0);A[(J*C+I)*n+k]=v}}
   out.setAttribute(name,new T.BufferAttribute(A,n))}
  const P=out.attributes.position.array,sin=Math.sin,I=[];for(let k=0;k<P.length;k+=3){const x=P[k],y=P[k+1],z=P[k+2],l=Math.max(0,sin(x*5.3+2*sin(z*2.9))*sin(z*6.1+1.7*sin(x*3.7)))**2;P[k+1]=y<-.014?-.014+(y+.014)*6:y+.028*l*Math.min(1,Math.max(0,y)/.3)}
  for(let j=0;j<R-1;j++)for(let i=0;i<C-1;i++){const a=j*C+i,b=a+C,y=k=>P[k*3+1];if(Math.max(y(a),y(a+1),y(b),y(b+1))<-.02)continue;I.push(a,b,a+1,b,b+1,a+1)}
  out.setIndex(I);out.computeVertexNormals();return out}
 const race=paint(isLean()?2560:4096,isLean()?2560:4096,(c,w,h)=>{
   c.translate(w/2,h/2);c.scale(w/cupBounds.w,h/cupBounds.d);c.translate(-cupBounds.x,-cupBounds.z)
   c.lineJoin='round'
   c.beginPath()
   for(const p of cupPath)c.lineTo(p.x,p.z)
   c.closePath()
   c.save();c.clip();c.fillStyle='#7d9a58';c.fillRect(-60,12,112,80);c.fillStyle='#8cab64';for(let i=-30;i<40;i+=2){c.beginPath();c.moveTo(i*4,12);c.lineTo(i*4+4,12);c.lineTo(i*4+44,92);c.lineTo(i*4+40,92);c.fill()}
    {let s=5;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<150;i++){const x=R()*112-60,z=R()*80+12,k=.2+.14*R(),a=R()*6.28;c.fillStyle=['#fff6e2','#fff6e2','#f7cf5a'][i%3];for(let j=0;j<5;j++){c.beginPath();c.arc(x+Math.cos(a+j*1.2566)*k,z+Math.sin(a+j*1.2566)*k,k*.62,0,6.2832);c.fill()}c.fillStyle=i%3===2?'#c8502e':'#f0b030';c.beginPath();c.arc(x,z,k*.5,0,6.2832);c.fill()}}c.restore();c.beginPath();for(const p of cupPath)c.lineTo(p.x,p.z);c.closePath()
   for(const [size,color,dash] of [[11.95,'#205a54',[]],[10.3,'#102e31',[]],[10,'#ffe8bd',[]],[10,'#da4627',[1.15,1.15]],[8.18,'#173638',[]],[7.9,'#587480',[]],[.075,'#fff6c9',[1,1.1]]]){
     c.lineWidth=size;c.strokeStyle=color;c.setLineDash(dash);c.stroke()
   }
   c.save()
   c.globalCompositeOperation='source-atop'
   for(let i=0;i<95000;i++){
     c.fillStyle=rand()<.5?'#fff1':'#26160b10';c.globalAlpha=.4
     c.fillRect(rand()*112-60,rand()*80+12,.03+rand()*.18,.05)
   }
   {let s=77;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<60000;i++){c.fillStyle=['#fff4dc','#22303a','#3d5663','#8fb0ba'][i%4];c.globalAlpha=.05+.13*R();const x=R()*112-60,z=R()*80+12,a=R()*7,l=.03+.09*R();c.save();c.translate(x,z);c.rotate(a);c.fillRect(-l,-.009,2*l,.018);c.restore()}}
   c.globalAlpha=1;c.setLineDash([])
   for(let i=0;i<13;i++){
     c.beginPath()
     for(const p of cupPath){
       const d=(i%2?1:-1)*(.54+.11*i)+.36*sin(p.distance*.29+i)
       const x=p.x-p.dz*d,z=p.z+p.dx*d
       if(Math.abs(p.bank)<1.6)c.moveTo(x,z)
       else c.lineTo(x,z)
     }
     c.lineWidth=.13;c.strokeStyle='#1a242c2e';c.stroke()
   }
   c.restore()
   for(let i=0;i<16;i++)for(let j=0;j<2;j++){
     c.fillStyle=(i+j)%2?'#fff9dc':'#121922'
     c.fillRect((j-1)*.5,40+i*.5,.5,.5)
   }
   for(let i=16;i<cupPath.length;i+=31){
     const p=cupPath[i]
     if(Math.abs(p.x)<3&&Math.abs(p.z-44)<2)continue
     c.save();c.translate(p.x,p.z);c.rotate(Math.atan2(p.dz,p.dx))
     c.fillStyle='#ffb81f'
     for(let j=0;j<3;j++){
       c.beginPath();c.moveTo(0,-1);c.lineTo(.55,0);c.lineTo(0,1);c.lineTo(.38,1);c.lineTo(.93,0);c.lineTo(.38,-1);c.fill();c.translate(.72,0)
     }
     c.restore()
   }
   // Short ochre bars make the jump crests visible from a low chase camera.
   for(const [z,xs] of [[44,[-6,5,16]],[84,[-23,-16,-9]],[64,[-6,4]],[20,[-16,-9]]]){
     for(const x of xs)for(const side of [-1,1]){
       c.fillStyle='#ffe987';c.fillRect(x-.2,z+side*2.87-.8,.4,1.6)
     }
   }
 })
 race.flipY=false;race.anisotropy=8
 const road=lamplit(grain(mat(0xffffff,{map:race,roughness:.8,alphaTest:.5}),{scale:4.6,tone:.1,bump:.016,gloss:.2,vary:true}))
 const surfaces=[ripples(mat(0xfff5e5,{map:speckle,bumpMap:speckle,bumpScale:.02,roughness:.97,vertexColors:true})),road,
   mat(0xffffff,{map:cloth,bumpMap:cloth,bumpScale:.048})]
 patches.forEach(({x,z,w,d,cols,rows,data},i)=>{
   if(i===0){data=data.slice();for(let k=0;k<data.length;k+=3){const [X,y,Z]=[data[k],data[k+1],data[k+2]],q=Math.sin(X*.83+1.4*Math.sin(Z*.61))+Math.sin(Z*.94+1.7*Math.sin(X*.52+2)),r=Math.sin(X*2.7+Z*1.9+q)*Math.sin(Z*3.1-X*1.3),c=Math.max(.016,.042+.017*q+.012*r);data[k+1]=y-c*Math.max(0,1-Math.max(0,y-.15)/.5)}}
   const g=new T.PlaneGeometry(w,d,cols,rows)
   g.setAttribute('position',new T.BufferAttribute(data,3))
   const uv=g.attributes.uv
   for(let k=0;k<uv.count;k++)uv.setY(k,1-uv.getY(k))
   g.computeVertexNormals()
   if(i===0)dusted(g,data,cols+1,rows+1)
   const item=new T.Mesh(i===0?finerFlour(g,cols,rows):g,surfaces[i])
   item.position.y=.012;item.castShadow=item.receiveShadow=true
   scene.add(item)
 })
 // Real packets, sized up to the family boxes the course was laid out for.
 for(const [k,[x,z]] of [[31,-48],...towers.slice(1)].entries()){ // the first stood where the camera needs room at the start of Sink or Swim

   shade(x,z,12,7)
   const turn=k%2?PI:0
   if(k%4===0)for(const s of [-1,1])larder.stand('honey',x,0,z+s*.85,s<0?PI:0,[1.315,1.294,1.07])
   else larder.stand(...[,['crackers',x,0,z,turn,[1.9,1.742,1.99]],['cakemix',x,0,z,turn,[1.78,1.87,1.675]],['fruitsnacks',x,0,z,turn,[1.225,1.417,1.37]]][k%4])
 }
 // Coffee cans, oranges and tires are scans: see pantry.js.
 const gone=()=>{},{standing,oranges,settle}=stock(scene,shadow)
 for(const [i,[x,z]] of jars.entries()){
   shade(x,z,5.4,5.4)
   standing('coffee',x,0,z,i*2.4+.5)
 }
 // The high road is made of plywood sheets strapped to food cartons.
 for(const s of [-1,1]){
   const angle=-s*Math.atan(.5)
   gone()
   for(const z of [-39.8,-34.2])gone()
   for(let i=0;i<11;i++)gone()
   larder.stand('tea',s*4,0,-37,s*PI/2,[1.378,1.502,1.394])
   for(const j of [0,1])larder.stand('cocoa',s*10,j*3.1,-37,s*PI/2+j*PI,[1.372,1.1,1.394])
 }
 for(let i=0;i<32;i++){
   const x=-12.4+i*.8
   gone()
   for(const z of [-39.87,-34.13])gone()
 }
 for(const z of [-41,-33]){
   for(const x of [-14,14]){
     gone()
     cylinder(glow,x,10,z,.17,.32,12)
   }
   gone()
   for(let i=-8;i<=8;i++){
     const x=i*1.6,y=9+(x/14)**2
     cylinder(dark,x,y-.14,z,.065,.3,8)
     add(new T.SphereGeometry(.145,10,7),glow,x,y-.36,z)
   }
 }
 bowls.forEach(([x,z,r,h],i)=>{
   shade(x,z,r*2.6,r*2.6)
   const [id,wide,tall]=[['redbowl',8.1,4.4],['earthbowl',8.09,3.76],['tealbowl',4.48,2.36],['patternbowl',4.55,2.14],['sunbowl',3.26,1.77]][i],k=2*r/wide
   if(i)larder.stand(id,x,0,z,i*1.9,[k,h/tall,k])
 })
 // Flour scoop and balloon whisk rising out of a mixing bowl.
 const whisk=v=>v.applyAxisAngle(new T.Vector3(0,0,1),-.7156).applyAxisAngle(new T.Vector3(0,1,0),-2.5133).add(new T.Vector3(-47.2023,.7,-50.4531))
 for(let i=0;i<6;i++){
   const a=i*PI/6
   const loop=[]
   for(let k=0;k<=20;k++){
     const u=PI*k/10,r=1.5*sin(u)
     loop.push(whisk(new T.Vector3(cos(a)*r,2.35+2.35*cos(u),sin(a)*r)).toArray())
   }
   tube(foil,loop,.058)
 }
 add(new T.LatheGeometry([[0,0],[.2,0],[.24,.5],[.3,.9],[.36,2.4],[.42,4.2],[.4,5.5],[.3,6.1],[.12,6.3],[0,6.3]].map(([r,h])=>new T.Vector2(r*.9,h*.72)),36).translate(0,4.62,0).rotateZ(-.7156).rotateY(-2.5133).translate(-47.2023,.7,-50.4531),dark,0,0,0)
 // Glazed stoneware trays, and dinner plates drying in a wire rack.
 dishes.forEach(([x,z,w,d,y],i)=>bakes.tray(x,z,w,d,y,i))
 for(let i=0;i<4;i++){
   const x=40,z=-39+i*8
   shade(x,z,8,2.6)
   i%2?larder.stand('blueplate',x,2.8,z-.3,PI,[.88,.88,.88],-PI/2+.05):larder.stand('plate',x,2.8,z-.3,0,[.715,.715,.715],PI/2-.05)
   for(const s of [-1,1]){
     tube(steel,[[x+s*1.5,.18,z+.6],[x+s*1.5,1.5,z+.58],[x+s*1.5,2.1,z+.54]],.07)
     tube(steel,[[x+s*1.5,.18,z-.6],[x+s*1.5,1.5,z-.58],[x+s*1.5,2.1,z-.54]],.07)
   }
 }
 for(const x of [38.5,41.5])box(steel,x,.093,-27,.22,.19,29,.09)
 for(const [i,[x,z,r]] of pins.entries()){
   bakes.chopstick(x,z,r,i)
   shade(x,z,1.05,11)
 }
 fruit.forEach(([x,z],i)=>{
   oranges(part(4+i),x,z,i)
   endPart()
 })
 // A pit mat, battery packs with silicone leads, and stacks of spare tires.
 // Keep the mat and ruler beyond the paddock runway lamps (z=29.72).
 const matEdge=30,matBack=37
 gone()
 for(let i=-22;i<=22;i++)gone()
 const sticker=paint(1024,256,(c,w,h)=>{
   c.fillStyle='#162633';c.fillRect(0,0,w,h);c.fillStyle='#ff5c13'
   c.fillRect(0,0,24,h);c.fillRect(w-24,0,24,h)
   c.font='italic bold 124px sans-serif';c.fillStyle='#fff';c.textAlign='center';c.fillText('RIDGELINE RC',512,139,935)
   c.fillStyle='#ffc144';c.font='bold 48px sans-serif';c.fillText('K I T C H E N    •    C U P',512,214)
 })
 const logo=mat(0xffffff,{map:sticker})
 for(const side of [-1,1]){
   const x=side*8
   gone()
   for(const v of [-1,1]){
     gone()
     gone()
     label(logo,x,1.13,32+v*1.334,4.86,1.29,v>0?0:PI)
   }
   gone()
   for(const u of [-2,0,2])for(let j=0;j<3;j++){
     // Stacked by hand, so never quite straight.
     const turn=u*3.1+j*2.3+side
     standing('tire',18*side+u*1.36+.035*sin(turn*5),.04+j*.79,32+.035*cos(turn*7),turn,1.33,1.46,.76+.12*((j*3+u+5)%4))
   }
 }
 // The start banner hangs between two wooden rulers, ahead of the first jump and
 // high enough for whoever takes off early.
 for(const z of [39.4,48.6]){bakes.ruler(-9,z,7.8,.86,.16,PI/2);box(card,-9,.14,z,1.5,.28,1.5,.05)}
 box(dark,-9,6.5,44,.59,2.36,9.74,.08)
 for(const side of [-1,1])label(logo,-9+side*.31,6.5,44,9.43,2.29,side*PI/2)
 // Cakes, ramekins and rolls of tape around the infield. Their tops match the
 // colliders in tabletop.js: `n` steps of .63.
 const sweet=['carrotcake','butterdish','tape','ramekins','carrotcake','berrycake','butterdish','tape']
 cookies.forEach(([x,z,n],i)=>{
   const h=n*.63,turn=i*2.1
   shade(x,z,6.3,6.3)
   if(sweet[i]==='tape')larder.stand('gaffer',x,0,z,turn,[.98,h/1.45,.98])
   else if(sweet[i]==='ramekins')for(const k of [0,1])larder.stand('ramekin',x+k*.05,k*h/2,z,turn+k,[1.67,h/2/1.25,1.67])
   else{
     const [wide,tall]={carrotcake:[6.44,2.79],butterdish:[3.6,2.43],berrycake:[6.94,2.2]}[sweet[i]]
     // The berry cake keeps its shape and stands on a glazed foot.
     const lift=sweet[i]==='berrycake'?h-tall*4.3/wide:0
     if(lift)add(new T.LatheGeometry([[0,0],[1.5,0],[1.6,.05],[1.5,.12],[.72,.24],[.4,.42],[.36,lift*.62],[.6,lift-.2],[2.2,lift-.13],[2.36,lift-.02],[2.4,lift+.06],[2.32,lift+.08],[2.2,lift],[0,lift]].map(p=>new T.Vector2(...p)),56),mint,x,0,z)
     larder.stand(sweet[i],x,lift,z,turn,[4.3/wide,(h-lift)/tall,4.3/wide])
   }
 })
 waffles.forEach(([x,z],i)=>{
   shade(x,z,11,11);larder.stand('plate',x,0,z,i,[1.15,.6,1.15])
   bakes.waffle(x,.3,z,.3+i)
 })
 arches.forEach(([x,z,r],i)=>{
   bakes.doughnut(x,z,i,r)
   for(const k of [-1,1])shade(x,z+k*r,4.6,4.6)
 })
 // Bunting on toothpicks along the long straights.
 // Each pennant hangs over the string with a hem, narrows to a tip and curls in the draft.
 const bunting=mat(0xffffff,{vertexColors:true,roughness:.92,side:T.DoubleSide}),pennant=(tint,sway)=>{
   const pos=[],col=[],uv=[],index=[],base=new T.Color(tint),c=new T.Color(),N=6
   for(let j=0;j<=N;j++)for(let i=0;i<=4;i++){
     const t=j/N,u=i/2-1,wide=.52*(1-t*.93)
     pos.push(u*wide+.05*t*sway,.03-1.08*t,.03+.16*t*t*sway+.05*Math.sin(u*2.4+t*3)*(.3+t))
     c.copy(base).multiplyScalar(j===0?1.18:j===1?.72:1-.16*t+.08*u);col.push(c.r,c.g,c.b);uv.push(i/4,t)
     if(j<N&&i<4){const k=j*5+i;index.push(k,k+5,k+1,k+1,k+5,k+6)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
 }
 bunting.userData.gives=true
 for(const [z,left,right] of poles){
   const mid=(left+right)/2
   for(const x of [left,right]){cylinder(card,x,2.8,z,.092,5.6,10);cylinder(red,x,.12,z,.63,.24,16)}
   tube(cream,[[left,5.4,z],[mid,4.1,z],[right,5.4,z]],.043)
   for(let j=1;j<=11;j++){
     const x=left+(right-left)*j/12,y=4.1+1.3*((j-6)/6)**2
     add(pennant(colors[j%4].color,Math.sin(j*2.1+z)),bunting,x,y,z)
   }
 }
 // Crumbs of toast swept to the edges of the road.
 {
   const g=new T.DodecahedronGeometry(1,0),m=new T.MeshStandardMaterial({roughness:.9}),n=520,crumbs=new T.InstancedMesh(g,m,n),o=new T.Object3D(),tint=new T.Color()
   for(let i=0;i<n;i++){
     const p=cupPath[Math.floor(rand()*cupPath.length)],d=(rand()<.5?-1:1)*(2.3+1.9*rand()**.6),x=p.x-p.dz*d,z=p.z+p.dx*d,s=.035+.11*rand()**3
     o.position.set(x,ground(x,z)+s*.3+.012,z);o.rotation.set(rand()*7,rand()*7,rand()*7);o.scale.set(s*1.4,s*.8,s);o.updateMatrix();crumbs.setMatrixAt(i,o.matrix)
     crumbs.setColorAt(i,tint.set([0xe0a75c,0xb9752f,0xf0cb8a,0x8f5524][i%4]))
   }
   crumbs.receiveShadow=true;crumbs.frustumCulled=false;scene.add(crumbs)
 }
 return {settle}
}
