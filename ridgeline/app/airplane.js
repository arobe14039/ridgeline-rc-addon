// Swift A1, laid out like a 60 inch balsa and film aerobatic RC plane: slim
// slab-sided fuselage, open-bay wings under shrink covering, a fiberglass cowl,
// carbon landing gear and servo linkages you can see. It shares paint colours
// and hardware finishes with the helicopter. The nose points to -z.
import * as T from './node_modules/three/build/three.module.js'
import {toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {assembly,canvas,finishes,smear} from './helicopter.js'
import {GEAR,SPAN,flightOf} from './wings.js'
const {sin,cos,PI,abs,sign,min,max,sqrt,floor}=Math
const ORANGE='#ff6212',BLACK='#17191e',WHITE='#f6f3ea',RUBBER=0x191a1c,SILVER=0xc3ccd3,DARK=0x25282d

// Triangles from grids of points. `out(p)` says which way is outside, so
// mirrored parts need no special care. uv(p) is a flat projection of the paint.
export function skin(sheets){
 const pos=[],tex=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),mid=new T.Vector3()
 for(const {rows,uv,out} of sheets)for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<rows[j].length;i++){
   const [p,q,r,s]=[rows[j][i],rows[j][i+1],rows[j+1][i],rows[j+1][i+1]]
   for(const t of [[p,q,r],[q,s,r]]){
     a.set(...t[0]);b.set(...t[1]);c.set(...t[2])
     mid.copy(a).add(b).add(c).divideScalar(3)
     n.subVectors(b,a).cross(c.clone().sub(a))
     if(n.lengthSq()<1e-14)continue
     const o=out(mid.toArray())
     for(const v of n.x*o[0]+n.y*o[1]+n.z*o[2]<0?[t[0],t[2],t[1]]:t){pos.push(...v);tex.push(...(uv?.(v)??[0,0]))}
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 return toCreasedNormals(g,.75)
}

// ---- Paint ------------------------------------------------------------------
// Every canvas is a flat view in plane units, so stripes run straight across
// the gaps between a wing and its control surfaces.
// The lettering is drawn again once the game's display font has loaded.
const art=(w,h,draw)=>{
 const t=canvas(w,h,draw)
 document.fonts?.load('100px B').then(f=>{if(f.length){draw(t.image.getContext('2d'));t.needsUpdate=true}}).catch(()=>{})
 return t
}
const view=(g,x,y,w,h,x0,y0,x1,y1,draw,mirror)=>{
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y)
 if(mirror){g.translate(w,0);g.scale(-1,1)}
 g.scale(w/(x1-x0),h/(y1-y0));g.translate(-x0,-y0);draw(g);g.restore()
}
const shape=(g,color,points)=>{g.fillStyle=color;g.beginPath();points.forEach((p,i)=>p.length===2?g[i?'lineTo':'moveTo'](...p):g.bezierCurveTo(...p));g.closePath();g.fill()}
function label(g,text,x,y,size,color,{turn=0,flip=1,width}={}){
 g.save();g.translate(x,y);g.rotate(turn);g.scale(flip*size/100,size/100)
 g.font='100px B,"Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle'
 g.fillStyle=color;g.fillText(text,0,4,width&&width*100/size);g.restore()
}
const WZ=[-.58,.42]
const wingUV=top=>([x,,z])=>[(x+SPAN)/(2*SPAN),1-((z-WZ[0])/(WZ[1]-WZ[0])+(top?0:1))/2]
function wingArt(){
 return art(2048,1264,g=>{
   const each=draw=>{for(const s of [-1,1]){g.save();g.scale(s,1);draw(s);g.restore()}}
   view(g,0,0,2048,632,-SPAN,WZ[0],SPAN,WZ[1],()=>{
     g.fillStyle=WHITE;g.fillRect(-2,-1,4,2)
     each(()=>{
       shape(g,ORANGE,[[.66,-.6],[1.7,-.6],[1.7,.5],[1.12,.5]])
       shape(g,BLACK,[[.5,-.6],[.63,-.6],[1.09,.5],[.9,.5]])
       shape(g,ORANGE,[[.43,-.6],[.46,-.6],[.85,.5],[.81,.5]])
       shape(g,BLACK,[[1.44,-.6],[1.7,-.6],[1.7,.5],[1.56,.5]])
     })
     label(g,'SWIFT',-1.19,-.13,.27,WHITE);label(g,'A1',1.2,-.13,.3,WHITE)
   })
   // Underneath: bold bars, so the pilot can tell which way up it is.
   view(g,0,632,2048,632,-SPAN,WZ[0],SPAN,WZ[1],()=>{
     g.fillStyle=WHITE;g.fillRect(-2,-1,4,2)
     each(()=>{
       for(const x of [.36,.78])shape(g,BLACK,[[x,-.6],[x+.21,-.6],[x+.21,.5],[x,.5]])
       shape(g,ORANGE,[[1.2,-.6],[1.7,-.6],[1.7,.5],[1.2,.5]])
     })
   })
 })
}
// Shrink film sags between the ribs and lies flat on the sheeted leading edge.
const bays=()=>{
 const t=canvas(2048,632,g=>{
   const image=g.createImageData(2048,632)
   for(let i=0;i<2048;i++){
     const x=abs(i/2048*2-1)*SPAN,f=((x-.2)/.118%1+1)%1,rib=min(1,min(f,1-f)/.09),sag=rib*rib*(3-2*rib)
     for(let j=0;j<632;j++){
       const z=WZ[0]+(j%316)/316*(WZ[1]-WZ[0]),lead=-.49+.13*x/SPAN,open=max(0,min(1,(z-lead-.26)/.02))
       const v=235-130*sag*open-20*sin(i*.021+j*.03)*sin(j*.05)*open*sag*.5,k=(j*2048+i)*4
       image.data.set([v,v,v,255],k)
     }
   }
   g.putImageData(image,0,0)
 })
 t.colorSpace=T.NoColorSpace
 return t
}
const BZ=[-1.4,1.4],BY=[-.24,.28]
const bodyUV=([x,y,z])=>{const u=(z-BZ[0])/(BZ[1]-BZ[0]),v=(y-BY[0])/(BY[1]-BY[0])/2;return x<0?[u,v+.5]:[1-u,v]}
function bodyArt(){
 return art(2048,760,g=>{
   const side=()=>{
     g.fillStyle=WHITE;g.fillRect(-2,-1,4,2)
     // Drawn with y down, nose at the left.
     shape(g,ORANGE,[[-1.5,-.4],[-.5,-.4],[-.38,-.12,-.1,.02,.35,.02],[.9,.02,1.2,-.05,1.5,-.12],[1.5,-.03],[1.1,.06,.7,.1,.2,.1],[-.4,.12,-.8,.3,-1,.4],[-1.5,.4]])
     shape(g,BLACK,[[-1.5,.09],[-1.1,.1,-.6,.08,-.1,.1],[.5,.12,1,.07,1.5,-.02],[1.5,.4],[-1.5,.4]])
     shape(g,WHITE,[[-1.5,.075],[-1.1,.085,-.6,.06,-.1,.08],[.5,.1,1,.05,1.5,-.04],[1.5,-.02],[1,.07,.5,.125,-.1,.105],[-.6,.085,-1.1,.11,-1.5,.1]])
     // Black anti-glare panel around the cockpit.
     shape(g,BLACK,[[-1.5,-.4],[-1.5,-.16],[-.9,-.175,-.7,-.185,-.55,-.16],[-.3,-.12,.4,-.13,.62,-.2],[.62,-.4]])
     // Cowl joint, and the hatch the battery goes in through.
     g.strokeStyle='#0a0b0dcc';g.lineWidth=.007;g.beginPath();g.moveTo(-.94,-.4);g.lineTo(-.94,.4);g.stroke()
     g.lineWidth=.005;g.beginPath();g.moveTo(-.9,-.135);g.lineTo(.58,-.15);g.stroke()
   }
   for(const right of [0,1])view(g,0,right*380,2048,380,BZ[0],-BY[1],BZ[1],-BY[0],()=>{
     side()
     const at=(t,x,y,size,color)=>label(g,t,x,y,size,color,{flip:right?-1:1})
     at('SWIFT A1',.62,-.075,.15,BLACK);at('RIDGELINE RC',-.62,.152,.085,WHITE)
   },right)
 })
}
const FZ=[.8,1.72],FY=[-.16,.78]
const finUV=([x,y,z])=>{const u=(z-FZ[0])/(FZ[1]-FZ[0])/2,v=(y-FY[0])/(FY[1]-FY[0])/2;return [x<0?u:1-u,v+.5]}
const stabUV=top=>([x,,z])=>[(x+.7)/2.8+(top?0:.5),(1-(z-FZ[0])/(FZ[1]-FZ[0]))/2]
function tailArt(){
 return art(1024,1024,g=>{
   for(const right of [0,1])view(g,right*512,0,512,512,FZ[0],-FY[1],FZ[1],-FY[0],()=>{
     g.fillStyle=ORANGE;g.fillRect(0,-1,2,2)
     shape(g,BLACK,[[.7,-.16],[1.8,-.62],[1.8,-1],[.7,-1]])
     shape(g,WHITE,[[.7,-.12],[1.8,-.58],[1.8,-.62],[.7,-.16]])
     label(g,'A1',1.515,-.2,.22,WHITE,{flip:right?-1:1})
   },right)
   for(const under of [0,1])view(g,under*512,512,512,512,-.7,FZ[0],.7,FZ[1],()=>{
     g.fillStyle=WHITE;g.fillRect(-1,0,2,2)
     for(const s of [-1,1]){
       g.save();g.scale(s,1)
       shape(g,ORANGE,[[.36,.7],[.8,.7],[.8,1.8],[.52,1.8]])
       if(under)shape(g,BLACK,[[.12,.7],[.25,.7],[.25,1.8],[.12,1.8]])
       else shape(g,BLACK,[[.27,.7],[.33,.7],[.49,1.8],[.41,1.8]])
       g.restore()
     }
   })
 })
}

// ---- Shapes -----------------------------------------------------------------
const mix=(a,b,t)=>a+(b-a)*t
// Symmetric section, half thickness at chord fraction u.
const foil=u=>2.97*sqrt(u)-1.26*u-3.52*u*u+2.84*u**3-1.04*u**4
// Part of a flying surface between two chord fractions. Stations run outward:
// span, leading edge, trailing edge, thickness, first and last chord fraction.
function surface(stations,place,uv,steps=12){
 const side=k=>stations.map(([s,le,te,t,a,b])=>Array.from({length:steps+1},(_,i)=>{
   const v=i/steps,u=mix(a,b,a?v:v*v*(3-v)/2),h=max(.003,foil(u)*t*.5)
   return place(s,k*h,mix(le,te,u))
 }))
 const [over,under]=[side(1),side(-1)],lift=place(0,1,0),out=place(1,0,0)
 const down=lift.map(v=>-v),back=()=>[0,0,1],front=()=>[0,0,-1],edge=i=>[over.map(r=>r.at(i)),under.map(r=>r.at(i))]
 const cap=j=>[over.at(j),under.at(j)]
 return skin([{rows:over,uv:uv(true),out:()=>lift},{rows:under,uv:uv(false),out:()=>down},
  {rows:edge(-1),uv:uv(true),out:back},{rows:edge(0),uv:uv(true),out:front},
  {rows:cap(-1),uv:uv(true),out:()=>out},{rows:cap(0),uv:uv(true),out:()=>out.map(v=>-v)}])
}
// Half outlines from top to bottom: z, half width, top, bottom, squareness of
// the back and of the belly.
const hull=[
 [-1.372,.1,.105,-.1,2,2],[-1.368,.122,.128,-.122,2,2],[-1.345,.143,.15,-.143,2,2.1],[-1.29,.158,.168,-.162,2.1,2.3],[-1.18,.17,.184,-.182,2.2,2.6],
 [-.94,.176,.2,-.2,2.3,3],[-.6,.176,.212,-.212,2.3,3.4],[-.2,.168,.216,-.212,2.3,3.4],[.2,.152,.228,-.196,2.2,3.4],[.5,.133,.236,-.174,2.1,3.4],
 [.8,.105,.208,-.142,2,3.2],[1.1,.069,.16,-.1,2,3],[1.37,.027,.112,-.056,2,2.6]
]
function halves(stations,uv,steps=18,ends=true){
 const ring=([z,w,top,low,e,f],s)=>Array.from({length:steps+1},(_,i)=>{
   const a=i/steps*PI,c=cos(a),n=c>0?e:f,mid=mix(low,top,.46)
   return [s*w*sin(a)**(2/n),mid+(c>0?top-mid:mid-low)*sign(c)*abs(c)**(2/n),z]
 })
 // Extra rings between stations, on a smooth curve through them.
 const fine=[]
 for(let j=0;j+1<stations.length;j++)for(let k=0;k<3;k++){
   const at=i=>stations[max(0,min(stations.length-1,j+i))],[a,b,c,d]=[at(-1),at(0),at(1),at(2)],t=k/3
   fine.push(b.map((v,i)=>i?.5*(2*v+(c[i]-a[i])*t+(2*a[i]-5*v+4*c[i]-d[i])*t*t+(3*v-a[i]-3*c[i]+d[i])*t*t*t):mix(v,c[i],t)))
 }
 fine.push(stations.at(-1))
 const sheets=[]
 for(const s of [-1,1]){
   sheets.push({rows:fine.map(r=>ring(r,s)),uv,out:([x,y,z])=>[x,y,0]})
   if(ends)for(const [r,o] of [[fine[0],-1],[fine.at(-1),1]]){const q=ring(r,s);sheets.push({rows:[q,q.map(([,y,z])=>[0,y,z])],uv,out:()=>[0,0,o]})}
 }
 return skin(sheets)
}
// One propeller blade: thick and coarse at the root, thin and flat at the tip.
function propBlade(R,radii){
 const rows=radii.map(r=>{
   const f=r/R,chord=.092*(f<.12?.5:min(1,.45+1.6*f)*(1-max(0,f-.55)**1.6*1.2)*(r>R-.03?sqrt(max(.02,1-((r-R+.03)/.03)**2)):1)),turn=1.12-.86*f**.7,t=.024*(1-.72*f)
   return Array.from({length:13},(_,i)=>{
     const a=i/12*2*PI,x=cos(a)*chord/2+chord*.06,y=sin(a)*t/2*(1+.35*cos(a))
     return [x*cos(turn)-y*sin(turn),r,x*sin(turn)+y*cos(turn)]
   })
 })
 return skin([{rows,out:([x,y,z])=>{const r=rows.reduce((p,q)=>abs(q[0][1]-y)<abs(p[0][1]-y)?q:p),c=[0,1,2].map(k=>r.reduce((s,v)=>s+v[k],0)/13);return [x-c[0],0,z-c[2]]}},{rows:[rows.at(-1),rows.at(-1).map(()=>[0,R,0])],out:()=>[0,1,0]}])
}

const TRAIL=56
// Vapour ribbon that faces the camera.
function ribbon(parent){
 const g=new T.BufferGeometry(),pos=new Float32Array(TRAIL*6),col=new Float32Array(TRAIL*8).fill(1),index=[]
 for(let i=0;i+1<TRAIL;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
 g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('color',new T.BufferAttribute(col,4).setUsage(T.DynamicDrawUsage))
 g.setIndex(index)
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}))
 m.frustumCulled=false;m.renderOrder=3;parent.add(m)
 const points=[],d=new T.Vector3(),e=new T.Vector3()
 return {mesh:m,clear(){points.length=0;m.visible=false},
  push(p,strength,eye,dt){
   for(const q of points)q.age+=dt
   if(!points.length||points[0].p.distanceToSquared(p)>.09)points.unshift({p:p.clone(),s:strength,age:0})
   else{points[0].p.copy(p);points[0].s=max(points[0].s,strength)}
   if(points.length>TRAIL)points.pop()
   m.visible=points.length>2&&points.some(q=>q.s>.02&&q.age<.9)
   if(!m.visible)return
   for(let i=0;i<TRAIL;i++){
     const q=points[min(i,points.length-1)],n=points[min(i+1,points.length-1)],b=points[max(0,min(i,points.length)-1)]
     d.subVectors(b.p,n.p);e.subVectors(eye,q.p).cross(d)
     const fade=i>=points.length?0:max(0,1-q.age/.9)
     e.setLength(e.lengthSq()>1e-9?.035+.05*(1-fade):0)
     pos.set([q.p.x+e.x,q.p.y+e.y,q.p.z+e.z,q.p.x-e.x,q.p.y-e.y,q.p.z-e.z],i*6)
     col[i*8+3]=col[i*8+7]=q.s*fade*.62
   }
   g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
  }}
}
let paint
const paints=()=>paint??=(()=>{
 const film={metalness:0,roughness:.3,clearcoat:.85,clearcoatRoughness:.12}
 return {
   wing:new T.MeshPhysicalMaterial({...film,map:wingArt(),bumpMap:bays(),bumpScale:1.4}),
   tail:new T.MeshPhysicalMaterial({...film,map:tailArt()}),
   body:new T.MeshPhysicalMaterial({...film,roughness:.34,map:bodyArt()}),
   glass:new T.MeshPhysicalMaterial({color:0x1b2830,metalness:0,roughness:.05,clearcoat:1,clearcoatRoughness:.03,transparent:true,opacity:.5,depthWrite:false})
 }
})()
export function airplane(scene,model){
 const p=new T.Group(),paint=paints(),finish={...finishes(),...paint}
 scene.add(p)
 const {add,box,disc,rod,tube,ball,build}=assembly(finish)
 const solid=(g,m,parent)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 // Control surfaces turn about the true hinge line, which may be swept.
 function hinged(g,m,from,to,extra){
   const frame=new T.Group(),pivot=new T.Group(),x=new T.Vector3(...to).sub(new T.Vector3(...from)).normalize()
   frame.position.set(...from);frame.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),x)
   frame.updateMatrix();g.applyMatrix4(frame.matrix.clone().invert())
   solid(g,m,pivot)
   if(extra){const kit=assembly(finish);extra(kit);const o=new T.Group();kit.build(o);o.applyMatrix4(frame.matrix.clone().invert());pivot.add(o)}
   frame.add(pivot);p.add(frame);return pivot
 }

 // ---- Fuselage and cockpit ----
 add('body',0,halves(hull,bodyUV))
 const canopy=[[-.56,.02,.216,.19,2,2],[-.5,.075,.245,.18,2,2],[-.36,.122,.318,.17,2.1,2],[-.16,.143,.378,.17,2.2,2],[.06,.142,.397,.17,2.2,2],[.28,.126,.375,.17,2.1,2],[.46,.098,.325,.18,2,2],[.6,.055,.268,.2,2,2],[.68,.012,.226,.2,2,2]]
 const bubble=solid(halves(canopy,null,16,false),finish.glass,p)
 bubble.castShadow=false;bubble.renderOrder=2
 box('plastic',DARK,0,.24,-.33,.2,.075,.05,[.25,0,0],.02)
 for(const [x,r] of [[-.055,.02],[0,.024],[.055,.02]]){
   disc('metal',SILVER,x,.252,-.302,r+.004,.006,[PI/2+.25,0,0],18);disc('plastic',0x0b0c0e,x,.252,-.299,r,.006,[PI/2+.25,0,0],18)
 }
 box('plastic',0x2a2d31,0,.235,.02,.15,.03,.2,null,.012);box('plastic',0x2a2d31,0,.285,.15,.14,.13,.035,[-.28,0,0],.014)
 tube('metal',SILVER,[[-.085,.2,.24],[-.075,.32,.26],[0,.362,.265],[.075,.32,.26],[.085,.2,.24]],.007,18,6)
 for(const s of [-1,1])box('plastic',0xb3261e,s*.03,.292,.128,.014,.12,.006,[-.28,0,0],.002)

 // ---- Cowl, motor and spinner ----
 for(const s of [-1,1]){
   add('plastic',0x07080a,new T.SphereGeometry(1,20,10).scale(.034,.052,.01),s*.082,.012,-1.37)
   for(const [y,z] of [[.1,-.97],[-.1,-.97],[0,-.97]]){
     const x=s*(y?.166:.177)
     disc('metal',SILVER,x,y,z,.011,.006,[0,0,PI/2],10);disc('plastic',0x111214,x+s*.003,y,z,.005,.004,[0,0,PI/2],6)
   }
   // Cooling exits and the arming switch.
   box('plastic',0x0a0b0d,s*.07,-.207,-.78,.06,.014,.15,null,.006)
 }
 disc('metal',0x9aa3ab,0,.012,-1.39,.062,.05,[PI/2,0,0],28);disc('plastic',0x121316,0,.012,-1.386,.066,.02,[PI/2,0,0],28)
 box('plastic',0xc8281e,.17,-.05,-.7,.02,.03,.045,null,.004)

 // ---- Wing ----
 const flat=(x,y,z)=>[x,y,z],LE=x=>-.5+.16*x/SPAN,TE=x=>.37-.2*x/SPAN,thick=x=>mix(.125,.062,x/SPAN),HINGE=.74
 const wing=(x,a,b)=>[x,LE(x),TE(x),thick(x),a,b]
 const hinge=x=>mix(LE(x),TE(x),HINGE)
 const ailerons=[-1,1].map(s=>{
   const place=(x,y,z)=>[s*x,y,z],A=.22,B=1.5
   add('wing',0,surface([wing(.05,0,1),wing(A,0,1)],place,wingUV))
   add('wing',0,surface([wing(A,0,HINGE-.008),wing(.8,0,HINGE-.008),wing(B,0,HINGE-.008)],place,wingUV))
   // Rounded balsa tip.
   add('wing',0,surface([[B+.006,LE(B),TE(B),thick(B),0,1],[1.55,LE(B)+.014,TE(B)-.008,.056,0,1],[1.585,LE(B)+.04,TE(B)-.024,.044,0,1],[1.608,LE(B)+.075,TE(B)-.05,.028,0,1],[SPAN,LE(B)+.13,TE(B)-.1,.008,0,1]],place,wingUV))
   // Aileron servo set into the wing, with its arm and pushrod.
   const X=.82,Z=hinge(X)
   box('plastic',0x1a1b1e,s*X,-.042,Z-.2,.075,.012,.12,null,.003)
   box('plastic',WHITE,s*(X+.012),-.066,Z-.2,.012,.05,.022,null,.004)
   rod('metal',0x7d868f,[s*(X+.022),-.082,Z-.2],[s*(X+.022),-.078,Z+.045],.0045,.0045,6)
   for(const z of [Z-.2,Z+.045])box('plastic',0x111214,s*(X+.022),-.08,z,.014,.014,.03,null,.003)
   return hinged(surface([wing(A+.008,HINGE+.008,1),wing(.8,HINGE+.008,1),wing(B-.006,HINGE+.008,1)],place,wingUV,5),finish.wing,[s*A,0,hinge(A)],[s*B,0,hinge(B)],
     k=>k.box('carbon',0xffffff,s*(X+.01),-.05,Z+.045,.006,.075,.03,null,.002))
 })
 // Wing root fillet tape and hold-down bolts under the belly.
 for(const z of [-.32,.12])disc('plastic',WHITE,0,-.214,z,.02,.012,null,14)

 // ---- Tail ----
 const TY=.055,stab=(x,a,b)=>[x,mix(.98,1.12,x/.64),mix(1.46,1.4,x/.64),.034,a,b],half=.56
 const elevators=[-1,1].map(s=>{
   const place=(x,y,z)=>[s*x,y+TY,z]
   add('tail',0,surface([stab(.01,0,half-.01),stab(.5,0,half-.01)],place,stabUV))
   const z=x=>mix(stab(x)[1],stab(x)[2],half)
   const g=surface([stab(.045,half+.01,1),stab(.505,half+.01,1),stab(.507,.03,1),stab(.58,.05,1),[.61,1.14,1.39,.026,0,1],[.632,1.185,1.365,.014,0,1],[.638,1.24,1.32,.004,0,1]],place,stabUV,6)
   box('plastic',0x1a1b1e,s*.105,-.02,.86,.02,.045,.09,null,.004)
   rod('metal',0x7d868f,[s*.125,-.012,.86],[s*.125,TY-.055,z(.12)+.03],.0045,.0045,6)
   return hinged(g,finish.tail,[s*.045,TY,z(.045)],[s*.5,TY,z(.5)],k=>k.box('carbon',0xffffff,s*.122,TY-.035,z(.12)+.03,.006,.065,.028,null,.002))
 })
 const up=(h,t,z)=>[t,h,z],post=1.385
 add('tail',0,surface([[.09,.94,post,.034,0,1],[.3,1.09,post,.034,0,1],[.6,1.24,post,.028,0,1]],up,()=>finUV))
 const rudder=hinged(surface([[-.085,post+.012,1.56,.036,.02,1],[.06,post+.012,1.665,.036,.02,1],[.35,post+.012,1.645,.034,.02,1],[.607,post+.012,1.59,.03,.02,1],[.612,1.25,1.589,.03,0,1],[.66,1.272,1.577,.026,0,1],[.695,1.3,1.558,.02,0,1],[.718,1.345,1.53,.012,0,1],[.726,1.4,1.49,.004,0,1]],up,()=>finUV,8),finish.tail,[0,-.085,post],[0,.6,post],
   k=>k.box('carbon',0xffffff,0,.0,post+.045,.15,.006,.03,null,.002))
 for(const s of [-1,1])rod('metal',0x7d868f,[s*.115,.0,.55],[s*.07,.0,post+.045],.0028,.0028,5)

 // ---- Landing gear: a carbon bow, spatted wheels and a steerable tail wheel ----
 const TIRE=.098,AX=.53,AZ=-.4,AY=-GEAR+TIRE
 const bow=[];for(let i=0;i<=24;i++){
   const t=i/12-1,a=abs(t),y=-.212+(AY+.212)*max(0,(a-.17)/.83)**1.12
   bow.push([t*AX,y,mix(.085,.034,a),AZ+.02-.0*a])
 }
 const strap=(k,q)=>bow.map(([x,y,w,z])=>q.map(f=>[x,y+k*.009,z+f*w]))
 const up1=()=>[0,1,0],down1=()=>[0,-1,0],weave=([x,y,z])=>[x*1.6,z*1.6+y*1.6]
 add('carbon',0xffffff,skin([{rows:strap(1,[-1,0,1]),uv:weave,out:up1},{rows:strap(-1,[-1,0,1]),uv:weave,out:down1},
   ...[-1,1].map(f=>({rows:bow.map(([x,y,w,z])=>[[x,y+.009,z+f*w],[x,y-.009,z+f*w]]),uv:weave,out:()=>[0,0,f]}))]))
 for(const s of [-1,1]){
   const x=s*(AX+.045)
   add('plastic',RUBBER,new T.TorusGeometry(TIRE-.026,.026,10,30).rotateY(PI/2),x,AY,AZ)
   disc('plastic',0x2a2c30,x,AY,AZ,TIRE-.03,.04,[0,0,PI/2],24);disc('metal',SILVER,x,AY,AZ,.022,.075,[0,0,PI/2],12)
   rod('metal',0x7d868f,[s*(AX-.02),AY,AZ],[x+s*.05,AY,AZ],.009)
   // Slim fiberglass spat: open underneath, pointed at the back.
   const spat=[[-.17,.004,.03,.02],[-.16,.024,.055,-.005],[-.12,.042,.085,-.03],[-.05,.052,.108,-.045],[.03,.051,.108,-.045],[.12,.038,.082,-.03],[.22,.018,.045,-.005],[.29,.004,.022,.01]]
   add('plastic',ORANGE,halves(spat.map(([z,w,t,b])=>[z,w,t,b,2.2,2.6]),null,12),x,AY,AZ)
   disc('metal',SILVER,x+s*.054,AY,AZ,.012,.008,[0,0,PI/2],8)
 }
 rod('carbon',0xffffff,[0,-.09,1.18],[0,-.235,1.42],.012,.008,8)
 rod('metal',0x7d868f,[0,-.235,1.42],[0,-.272,1.44],.006)
 add('plastic',RUBBER,new T.TorusGeometry(.026,.013,8,18).rotateY(PI/2),0,-.272,1.44);disc('metal',SILVER,0,-.272,1.44,.018,.024,[0,0,PI/2],12)
 // Receiver aerials.
 for(const s of [-1,1])rod('plastic',0x101114,[s*.05,-.18,.42],[s*.09,-.235,.6],.004,.003,5)
 build(p)

 // ---- Propeller ----
 const prop=new T.Group(),spin=assembly(finish),R=.43;prop.position.set(0,.012,-1.43);p.add(prop)
 spin.add('metal',0xd4dadf,new T.LatheGeometry([[.001,.2],[.012,.196],[.034,.17],[.058,.125],[.076,.07],[.083,.02],[.083,0],[.001,0]].reverse().map(([r,y])=>new T.Vector2(r,y)),32).rotateX(-PI/2),0,0,.03)
 for(const s of [0,PI]){
   spin.add('plastic',0x1a1b1e,propBlade(R,[.05,.09,.14,.2,.27,.33,R-.05]),0,0,0,[0,0,s])
   spin.add('plastic',WHITE,propBlade(R,[R-.05,R-.03,R-.02,R-.01,R-.004,R]),0,0,0,[0,0,s])
 }
 spin.build(prop)
 const blur=smear(.09,R,[[.09,'#24272c'],[R-.045,'#f6f3ea']],.4)
 blur.rotation.x=-PI/2;prop.add(blur)
 const haze=blur.material;blur.visible=false
 const blades=prop.children.filter(o=>o.material===finish.plastic)
 return {p,model,fly(position,q,blend,dt=0,rpm=.6,stick){
   p.position.lerp(position,blend);p.quaternion.slerp(q,blend)
   prop.rotation.z-=dt*(4+rpm*62)
   for(const b of blades)b.visible=rpm<.5
   blur.visible=rpm>.12;haze.opacity=min(1,rpm*1.5)
   const ease=min(1,dt*18),x=stick?.stickX??0,y=stick?.stickY??0
   ailerons.forEach((f,i)=>f.rotation.x+=((i?1:-1)*x*.42-f.rotation.x)*ease)
   for(const f of elevators)f.rotation.x+=(-y*.42-f.rotation.x)*ease
   rudder.rotation.x+=((stick?.rudder||x*.3)*.42-rudder.rotation.x)*ease
 }}
}
// Ground shadow and wingtip vapour. They stay in the world, not on the plane.
export function airEffects(root,rig,ground){
 const {gear:GEAR,span:SPAN}=flightOf(rig.model)
 const map=canvas(128,128,c=>{
   c.filter='blur(5px)';c.fillStyle='#000'
   c.fillRect(6,46,116,24);c.fillRect(58,10,12,108);c.fillRect(42,100,44,13)
 })
 const blob=new T.Mesh(new T.PlaneGeometry(3.5,3.5).rotateX(-PI/2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}))
 blob.renderOrder=1;root.add(blob)
 const tips=[-1,1].map(s=>({x:s*SPAN,line:ribbon(root)})),tip=new T.Vector3(),n=new T.Vector3(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0)
 function draw(s,dt,eye){
   const {x,z}=s.p,h=ground(x,z,s.p.y-GEAR-1.5),high=s.p.y-GEAR-h,e=.5
   n.set(ground(x-e,z,h)-ground(x+e,z,h),2*e,ground(x,z-e,h)-ground(x,z+e,h)).normalize()
   blob.visible=high<40&&n.y>.6
   blob.position.set(x,h+.05,z)
   blob.quaternion.setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,s.yaw))
   blob.scale.setScalar(1+high*.025);blob.material.opacity=max(.16,.55-high*.022)
   const load=s.air&&!s.wreck?min(1,max(0,Math.hypot(s.omega.x,s.omega.y,s.omega.z)-1.1)*.8)*min(1,s.v.length()/9):0
   for(const {x,line} of tips)line.push(tip.set(x,0,-.1).applyQuaternion(s.q).add(s.p),load,eye,dt)
 }
 draw.clear=()=>{for(const {line} of tips)line.clear()}
 return draw
}
