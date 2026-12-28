// What the race items look like: things from an RC workshop and a kitchen drawer,
// a little larger than life so that they read at speed. Nothing here needs a download.
import * as T from 'three'
import {RoundedBoxGeometry} from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {texture,group,mesh,bake} from './vehicle.js'
const {PI,sin,cos,min,max,abs,sqrt}=Math,V=T.Vector3
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
const once=make=>{let made;return ()=>made??=make()}
// A strip of quads through rows of points, with texture positions.
function sheet(rows,uvs){
 const n=rows[0].length,g=new T.BufferGeometry(),index=[]
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs.flat(2),2))
 for(let j=0;j+1<rows.length;j++)for(let i=0;i+1<n;i++){const a=j*n+i;index.push(a,a+1,a+n,a+1,a+n+1,a+n)}
 g.setIndex(index);g.computeVertexNormals()
 return g
}

// ---- Materials ------------------------------------------------------------------------
const paints=new Map()
function paint(color,{map=null,rough=.45,glow=.05,metal=0,side=T.FrontSide}={}){
 const key=[color,map?.uuid,rough,glow,metal,side].join()
 if(!paints.has(key)){
   const m=new T.MeshStandardMaterial({color,map,roughness:rough,metalness:metal,envMapIntensity:.9,emissive:color,emissiveIntensity:glow,side})
   if(map)m.emissiveMap=map
   paints.set(key,m)
 }
 return paints.get(key)
}
const part=(p,g,color,x=0,y=0,z=0,look={})=>mesh(p,g,paint(color,look),x,y,z)
const STEEL={metal:.8,rough:.35},BLACK=0x1e2125
const ball=(r,n=20)=>new T.SphereGeometry(r,n,Math.ceil(n*.7)),rod=(a,b,h,n=20)=>new T.CylinderGeometry(a,b,h,n)
// Turned on a lathe from [radius, height, rounding] around y, without a hard corner.
function turned(profile,n=40){
 const out=[]
 profile.forEach(([x,y,round=0],i)=>{
   const a=profile[i-1],b=profile[i+1]
   if(!round||!a||!b)return out.push([x,y])
   const to=([u,v],d)=>{const l=Math.hypot(u-x,v-y);return [x+(u-x)*min(.5,d/l),y+(v-y)*min(.5,d/l)]},p=to(a,round),q=to(b,round)
   out.push(to(a,round*1.35),p)
   for(const t of [.35,.65])out.push([0,1].map(k=>(1-t)**2*p[k]+2*t*(1-t)*[x,y][k]+t*t*q[k]))
   out.push(q,to(b,round*1.35))
 })
 return new T.LatheGeometry(out.map(a=>new T.Vector2(...a)),n)
}
// A flat outline with thickness and soft edges, lying in x and y.
function plate(points,deep,soft,{curves=true}={}){
 const o=new T.Shape(),n=points.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
 if(curves){o.moveTo(...mid(points[n-1],points[0]));points.forEach((p,i)=>o.quadraticCurveTo(...p,...mid(p,points[(i+1)%n])))}
 else points.forEach((p,i)=>i?o.lineTo(...p):o.moveTo(...p))
 return toCreasedNormals(new T.ExtrudeGeometry(o,{depth:deep,bevelEnabled:true,bevelSize:soft,bevelThickness:soft,bevelSegments:3,curveSegments:6}).translate(0,0,-deep/2),.7)
}
// The same lying flat, seen from above: x across and z along.
const lying=(points,deep,soft)=>plate(points,deep,soft).rotateX(PI/2)
const finish=p=>bake(p)
// Merged shapes are kept: each new one of a kind shares them.
const kept=new Map()
function copy(parent,name,make){
 if(!kept.has(name)){const g=new T.Group();make(g);kept.set(name,finish(g))}
 const p=group(parent)
 for(const o of kept.get(name).children)mesh(p,o.geometry,o.material)
 return p
}

// ---- The mystery box ------------------------------------------------------------------
const face=once(()=>texture(256,256,(c,w)=>{
 // A parts box: printed card with a white band and a question mark.
 c.fillStyle='#f4f1ea';c.fillRect(0,0,w,w)
 c.fillStyle='rgba(20,18,16,.13)';c.fillRect(0,0,w,10);c.fillRect(0,w-10,w,10);c.fillRect(0,0,10,w);c.fillRect(w-10,0,10,w)
 c.fillStyle='rgba(20,18,16,.78)';c.fillRect(0,w*.8,w,w*.075)
 c.font='190px B';c.textAlign='center';c.fillStyle='rgba(255,255,255,.95)';c.strokeStyle='rgba(20,18,16,.85)';c.lineWidth=16;c.lineJoin='round'
 c.strokeText('?',w/2-6,176);c.fillText('?',w/2-6,176)
}))
// Shapes and materials for the rows of boxes, which are drawn as instances. Each
// box has a color of its own.
export function crate(){
 const S=1.3,body=new RoundedBoxGeometry(S,S,S,2,.06).translate(0,S/2+.12,0)
 // The whole picture on each side.
 const at=body.attributes.position,n=body.attributes.normal,uv=body.attributes.uv
 for(let i=0;i<at.count;i++){
   const x=at.getX(i)/S,y=(at.getY(i)-.12)/S-.5,z=at.getZ(i)/S,[a,b,c]=[n.getX(i),n.getY(i),n.getZ(i)]
   const [u,v]=abs(a)>=abs(b)&&abs(a)>=abs(c)?[-z*Math.sign(a),y]:abs(b)>=abs(c)?[x,-z*Math.sign(b)]:[x*Math.sign(c),y]
   uv.setXY(i,u+.5,v+.5)
 }
 const skin=new T.MeshStandardMaterial({map:face(),emissiveMap:face(),emissive:0xffffff,emissiveIntensity:.1,roughness:.5,envMapIntensity:.8})
 // Glows in its own color.
 skin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance*=vColor.rgb*2.;\n#endif')}
 return {body,skin}
}
// ---- Gold cogs -------------------------------------------------------------------------
export function cog(){
 const s=new T.Shape(),N=8
 for(let i=0;i<N;i++)for(const [t,r] of [[.0,.34],[.16,.34],[.24,.46],[.52,.46],[.6,.34],[1,.34]]){const a=(i+t)/N*2*PI;i||t?s.lineTo(r*cos(a),r*sin(a)):s.moveTo(r,0)}
 s.holes.push(new T.Path().absarc(0,0,.14,0,2*PI,true))
 const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:20}).translate(0,.62,-.05)
 return {shape:toCreasedNormals(g,.7),gold:new T.MeshStandardMaterial({color:0xffc21f,metalness:.75,roughness:.3,emissive:0xff9a00,emissiveIntensity:.2})}
}

// ---- Boost pad -------------------------------------------------------------------------
// A conveyor belt let into the road: a dark rubber bed between two painted rails with
// running lights, and thick arrows that leap along it. All pads of a track are three
// draws. `list` holds {x,y,z,a}, `under(p,u,w)` is how far the road is above the middle
// of pad p, u to its side and w along it.
const bed=(wide,long)=>{
 const parts=[],tint=(g,color,low=1)=>{
   g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k)
   const c=new T.Color(color),n=g.attributes.position.count,rgb=new Float32Array(n*3);for(let i=0;i<n;i++)c.clone().multiplyScalar(g.attributes.normal.getY(i)>.5?1:low).toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g)}
 // Thick enough to reach into the ground where the road bends away under it.
 tint(new RoundedBoxGeometry(wide-.3,.5,long-.1,2,.04).translate(0,-.21,0),0x1b2430)
 // Ribs across the rubber, and a roller at each end.
 for(let z=-long/2+.42;z<long/2-.3;z+=.2)tint(new T.BoxGeometry(wide-.62,.03,.07).translate(0,.052,z),0x2f3d4f)
 for(const s of [-1,1]){
   tint(new T.CylinderGeometry(.13,.13,wide-.4,16).rotateZ(PI/2).translate(0,-.01,s*(long/2-.12)),0xe9e2d2)
   for(let i=-2;i<3;i++)tint(new T.CylinderGeometry(.136,.136,.2,16).rotateZ(PI/2).translate(i*.52,-.01,s*(long/2-.12)),0xd8432e)
   tint(new RoundedBoxGeometry(.34,.62,long+.16,3,.09).translate(s*(wide/2-.09),-.2,0),0x2467cf,.72)
   for(const z of [-1,1])tint(new T.CylinderGeometry(.075,.075,.03,6).translate(s*(wide/2-.09),.12,z*(long/2-.06)),0xe9e2d2)
 }
 return mergeGeometries(parts)
}
const leaping=(wide)=>{
 const s=new T.Shape(),w=wide/2-.42;s.moveTo(0,.42);s.lineTo(w,-.14);s.lineTo(w,-.44);s.lineTo(0,.08);s.lineTo(-w,-.44);s.lineTo(-w,-.14);s.closePath()
 const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:true,bevelSize:.04,bevelThickness:.035,bevelSegments:2}).rotateX(-PI/2)
 // Lit from inside: bright on top, deeper down the sides.
 const at=g.attributes.position,up=g.attributes.normal,n=at.count,rgb=new Float32Array(n*3),top=new T.Color(0xffd23a),side=new T.Color(0xe8501c),c=new T.Color()
 for(let i=0;i<n;i++)c.lerpColors(side,top,max(0,up.getY(i))).toArray(rgb,i*3)
 g.setAttribute('color',new T.BufferAttribute(rgb,3));return g
}
export function boostPads(parent,list,wide,long,under){
 const ARROWS=3,LAMPS=7,root=new T.Group();parent.add(root)
 if(!list.length)return {root,update(){},hit(){},dispose(){}}
 const many=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.receiveShadow=true;o.frustumCulled=false;root.add(o);return o}
 const beds=many(bed(wide,long),new T.MeshStandardMaterial({vertexColors:true,roughness:.55}),list.length)
 const glow=()=>new T.MeshBasicMaterial({vertexColors:true}),run=many(leaping(wide),glow(),list.length*ARROWS),lamps=many(new T.SphereGeometry(.085,10,6),new T.MeshBasicMaterial({color:0xffffff}),list.length*LAMPS*2)
 const up=new T.Vector3(),ahead=new T.Vector3(),right=new T.Vector3(),local=new T.Matrix4(),o=new T.Object3D(),color=new T.Color(),places=list.map((p,i)=>{
   // It lies as the road does: banked in a bend, tilted on a slope.
   const u=wide*.4,w=long*.4,dx=(under(p,u,0)-under(p,-u,0))/(2*u),dz=(under(p,0,w)-under(p,0,-w))/(2*w),c=cos(p.a),s=sin(p.a)
   right.set(c,dx,-s).normalize();ahead.set(s,dz,c).normalize();up.crossVectors(ahead,right).normalize();ahead.crossVectors(right,up)
   const m=new T.Matrix4().makeBasis(right,up,ahead).setPosition(p.x,p.y+.02,p.z);beds.setMatrixAt(i,m)
   return {m,x:p.x,y:p.y,z:p.z,heat:0,phase:0}
 })
 beds.computeBoundingSphere()
 const rail=wide/2-.09
 return {root,
   // A car drove over it: it blazes, and its arrows race.
   hit(x,y,z){for(const p of places)if(Math.hypot(x-p.x,z-p.z)<2.1&&abs(y-p.y)<2)p.heat=1},
   update(dt,t){
     places.forEach((p,i)=>{
       p.heat=max(0,p.heat-dt*1.7);p.phase=(p.phase+dt*(.62+2.4*p.heat))%1
       for(let k=0;k<ARROWS;k++){
         const f=(k+p.phase)/ARROWS,end=min(1,f*7,(1-f)*7),leap=max(0,sin((f*2-t*.9)*2*PI))*.16*(1-p.heat)
         o.position.set(0,.05+leap*end,(.5-f)*(long-.7)+.05);o.rotation.set(0,0,0);o.scale.set(.6+.4*end,max(.01,end),.6+.4*end);o.updateMatrix()
         run.setMatrixAt(i*ARROWS+k,local.multiplyMatrices(p.m,o.matrix));run.setColorAt(i*ARROWS+k,color.setScalar(.82+.5*f+.9*p.heat))
       }
       for(let k=0;k<LAMPS*2;k++){
         const row=k%LAMPS,s=k<LAMPS?-1:1,lit=max(0,cos((row/LAMPS+t*(1.1+p.heat))*2*PI))**3
         o.position.set(s*rail,.115,(.5-(row+.5)/LAMPS)*(long-.3));o.scale.setScalar(1);o.updateMatrix()
         lamps.setMatrixAt(i*LAMPS*2+k,local.multiplyMatrices(p.m,o.matrix));lamps.setColorAt(i*LAMPS*2+k,color.setRGB(.35+1.3*lit+p.heat,.2+1.1*lit+p.heat,.12+.55*lit+p.heat))
       }
     })
     run.instanceMatrix.needsUpdate=lamps.instanceMatrix.needsUpdate=run.instanceColor.needsUpdate=lamps.instanceColor.needsUpdate=true
   },
   dispose(){root.removeFromParent();for(const o of [beds,run,lamps]){o.geometry.dispose();o.material.dispose();o.dispose()}}}
}

// ---- Banana peel ----------------------------------------------------------------------
const peelShape=once(()=>{
 const skin=[],inside=[],rand=seeded(12),ROWS=22,COLS=8
 // The stalk end stands up and four flaps of skin fall away from it.
 for(let k=0;k<4;k++){
   const a=k*PI/2+(rand()-.5)*.5,long=.92+rand()*.24,curl=(rand()-.3)*.34,sway=(rand()-.5)*.5,lift=.42+rand()*.06
   for(const [list,gap] of [[skin,.022],[inside,0]]){
     const rows=[],uvs=[]
     for(let j=0;j<=ROWS;j++){
       const t=j/ROWS
       // Up over the shoulder, down to the ground and out along it.
       const r=.05+long*(t<.3?t*.62:.186+(t-.3)*1.163),y=.03+(t<.12?lift+.06*cos(t/.12*PI/2):lift*max(0,cos(min(1,(t-.12)/.42)*PI)+1)/2)+max(0,t-.74)**2*curl*7
       const wide=.075+.16*sin(min(1,t*1.9)*PI/2)*(1-max(0,(t-.72)/.28)**2.2*.93)
       const turn=a+sway*t*t
       const row=[],uv=[]
       for(let i=0;i<=COLS;i++){
         const s=i/COLS*2-1,arch=(1-s*s)*(.085*(1-t*.55))
         const x=r,z=s*wide,h=y+arch+gap+.012*sin(s*5+t*9+k)
         row.push([x*cos(turn)-z*sin(turn),h,x*sin(turn)+z*cos(turn)])
         uv.push([i/COLS,t])
       }
       rows.push(row);uvs.push(uv)
     }
     list.push(sheet(rows,uvs))
   }
 }
 const stalk=new T.CylinderGeometry(.05,.075,.26,9,3),p=stalk.attributes.position
 for(let i=0;i<p.count;i++){const y=p.getY(i)+.13;p.setX(i,p.getX(i)+y*y*.9)}
 stalk.translate(0,.44,0);stalk.computeVertexNormals()
 const outer=mergeGeometries([...skin,stalk.toNonIndexed()].map(g=>g.index?g.toNonIndexed():g))
 return [outer,mergeGeometries(inside.map(g=>g.toNonIndexed()))]
})
export const peel=parent=>copy(parent,'peel',p=>{
 const [outer,inner]=peelShape(),o=part(p,outer,0xe8bd2c,0,0,0,{side:T.DoubleSide,glow:.08}),i=part(p,inner,0xeee0b0,0,0,0,{side:T.DoubleSide})
 part(p,rod(.075,.1,.16),0x5c431f,.02,.62,0)
 for(const q of [o,i])q.scale.setScalar(1.3)
})

// ---- Giant marbles --------------------------------------------------------------------
// Clear glass over twisted colored vanes, followed through the ball in the shader.
const glass=once(()=>{
 const m=new T.MeshStandardMaterial({roughness:.045,metalness:0,envMapIntensity:1.35})
 m.onBeforeCompile=s=>{
   s.vertexShader='attribute vec4 ball;attribute vec3 vane;varying vec3 vIn,vEye,vVane;varying float vSpin;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vIn=(position-ball.xyz)/ball.w;vVane=vane;vSpin=ball.x*17.+ball.z*31.;
    vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vEye=position-eye;`)
   s.fragmentShader='varying vec3 vIn,vEye,vVane;varying float vSpin;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 at=normalize(vIn),way=refract(normalize(vEye),at,.67);
    float reach=-2.*dot(at,way),hit=0.,deep=0.;
    mat2 tip=mat2(cos(vSpin),sin(vSpin),-sin(vSpin),cos(vSpin));
    for(int i=0;i<12;i++){
      vec3 q=at+way*reach*(float(i)+.5)/12.;
      q.xy=tip*q.xy;q.yz=tip*q.yz;
      float t=q.y*2.6,u=q.x*cos(t)-q.z*sin(t),v=q.x*sin(t)+q.z*cos(t);
      float body=smoothstep(.1,.03,abs(u))*smoothstep(.6,.45,abs(v));
      body*=smoothstep(.8,.6,abs(q.y));
      if(body>hit){hit=body;deep=float(i)/12.;}
    }
    vec3 clear=mix(vec3(.30,.36,.35),vec3(.62,.72,.70),pow(1.-abs(dot(at,normalize(vEye))),2.));
    diffuseColor.rgb=mix(clear*.55,vVane*(1.1-.5*deep),min(1.,hit));`)
 }
 m.customProgramCacheKey=()=>'marble'
 return m
})
const vanes=[0xffb01f,0x2a7bff,0xff3b3b,0x23c45e,0xffffff,0xb04dff,0x17d1e0].map(c=>new T.Color(c))
const pile=once(()=>{
 const parts=[[0,0,.46],[.95,.35,.36],[-.9,.5,.4],[.35,-1.05,.42],[-.6,-.8,.33],[1.45,-.5,.3],[-1.55,-.25,.34],[.2,1.15,.35],[-.5,1.5,.27]].map(([x,z,r],k)=>{
   const g=new T.SphereGeometry(r,20,14).translate(x,r,z),n=g.attributes.position.count,c=vanes[k%vanes.length]
   g.setAttribute('ball',new T.Float32BufferAttribute(Array.from({length:n},()=>[x,r,z,r]).flat(),4))
   g.setAttribute('vane',new T.Float32BufferAttribute(Array.from({length:n},()=>[c.r,c.g,c.b]).flat(),3))
   return g
 })
 return mergeGeometries(parts)
})
export function marbles(parent){
 const p=group(parent),g=pile().clone(),flat=pile().attributes.position
 mesh(p,g,glass())
 // Each one rests on the ground under it.
 return Object.assign(p,{settle(ground){
   const at=g.attributes.position,ball=g.attributes.ball
   let x=NaN,z=NaN,y=0
   for(let i=0;i<at.count;i++){
     if(ball.getX(i)!==x||ball.getZ(i)!==z){x=ball.getX(i);z=ball.getZ(i);y=ground(x,z)}
     at.setY(i,flat.getY(i)+y);ball.setY(i,ball.getW(i)+y)
   }
   at.needsUpdate=ball.needsUpdate=true;g.computeBoundingSphere()
 }})
}

// ---- Shock spring ------------------------------------------------------------------------
class Coil extends T.Curve{
 constructor(r,h,n){super();Object.assign(this,{r,h,n})}
 getPoint(t,to=new V()){const a=t*this.n*2*PI,flat=min(1,min(t,1-t)*this.n*1.2);return to.set(this.r*cos(a),this.h*(t+.03*(1-flat)*(t<.5?-1:1)),this.r*sin(a))}
}
// A big coil spring off a shock, with its cups. It pops up what drives over it.
export function spring(parent){
 const p=group(parent),coil=group(p,0,.12,0)
 copy(p,'cup',q=>{
   part(q,turned([[0,0],[1,0,.04],[1,.1,.04],[.9,.13,.03],[.86,.09,.02],[0,.09]],40),BLACK,0,0,0,{rough:.6})
   part(q,turned([[.5,.08],[.5,.2,.03],[.4,.36,.05],[0,.36]],40),0x8d9299,0,0,0,STEEL)
   for(let i=0;i<6;i++){const a=i*PI/3;part(q,turned([[.06,.08],[.06,.14,.02],[0,.15]],12),0xb8bcc2,.66*cos(a),0,.66*sin(a),STEEL)}
 })
 copy(coil,'coil',q=>part(q,new T.TubeGeometry(new Coil(.72,.78,4),150,.09,10),0xe0561f,0,.06,0,{rough:.28,glow:.08}))
 const lid=copy(p,'lid',q=>{
   part(q,turned([[0,-.06],[.86,-.06,.03],[.92,.02,.04],[.88,.07,.03],[.7,.07,.02],[.66,.04,.02],[0,.04]],40),BLACK,0,0,0,{rough:.6})
   part(q,turned([[.34,.03],[.34,.13,.03],[.2,.15,.03],[.17,.1,.02],[0,.1]],40),0x8d9299,0,0,0,STEEL)
   part(q,new T.TorusGeometry(.79,.022,8,56).rotateX(PI/2),0xe0561f,0,.07,0,{glow:.12})
 })
 lid.position.y=1.02
 // Trembles a little under its load.
 return Object.assign(p,{tick(t){const s=1+.025*sin(t*6);coil.scale.y=s;lid.position.y=.24+.78*s}})
}

// ---- Wind-up mouse ----------------------------------------------------------------------
function windKey(parent){
 const k=group(parent)
 for(const s of [-1,1])part(k,new T.TorusGeometry(.15,.04,12,30),0xb8924a,s*.17,.4,0,STEEL)
 part(k,rod(.045,.045,.4),0xb8924a,0,.18,0,STEEL)
 return finish(k)
}
export function mouse(parent){
 const p=group(parent),body=group(p)
 // Tin and felt, on rubber wheels.
 copy(body,'mouse',q=>{
   const tin={rough:.38,metal:.35}
   const egg=part(q,ball(.6,28),0x858b94,0,.5,.15,tin);egg.scale.set(.88,.78,1.5)
   const snout=part(q,ball(.36,20),0x858b94,0,.44,-.62,tin);snout.scale.set(.85,.8,1.3)
   for(const s of [-1,1]){
     const ear=part(q,turned([[0,-.03],[.24,-.03,.025],[.24,.035,.025],[0,.02]],36).rotateX(-PI/2),0x6a6f77,s*.36,.98,-.22);ear.rotation.y=-s*.3
     const pink=part(q,turned([[.18,.02],[.175,.032,.008],[0,.024]],32).rotateX(-PI/2),0xb98a86,s*.36,.98,-.22);pink.rotation.y=-s*.3
     part(q,ball(.055,12),0x0c0d0f,s*.2,.66,-.88,{rough:.12})
     for(const [x,z] of [[.5,.55],[.44,-.35]])part(q,turned([[0,-.06],[.2,-.065,.04],[.2,.065,.04],[0,.06]],32).rotateZ(PI/2),BLACK,s*x,.2,z,{rough:.8})
     for(const y of [.2,.55])part(q,rod(.08,.08,.15,24).rotateZ(PI/2),0xb8bcc2,s*(y>.3?.5:.44),.2,y>.3?.55:-.35,STEEL)
   }
   part(q,ball(.075,14),0x2b2224,0,.46,-1.08)
   part(q,new T.TubeGeometry(new T.CatmullRomCurve3([[0,.42,.95],[.1,.3,1.35],[-.08,.32,1.7],[.08,.42,2]].map(a=>new V(...a))),20,.035,7),0x4a4446)
 })
 const key=windKey(body);key.position.set(0,.88,.3)
 return Object.assign(p,{move(dt){
   const t=p.userData.t=(p.userData.t??0)+dt
   key.rotation.y-=dt*9
   body.rotation.y=.06*sin(t*17);body.rotation.z=.03*sin(t*23);body.position.y=.03*abs(sin(t*19))
 }})
}

// ---- Robot vacuum -------------------------------------------------------------------------
export function vacuum(parent){
 const p=group(parent),body=group(p),sweeps=[]
 copy(body,'vacuum',q=>{
   part(q,turned([[0,.1],[1.2,.1,.06],[1.27,.3,.12],[1.2,.52,.08],[0,.53]],64),0xdfe2e5,0,0,0,{rough:.3})
   part(q,new T.TorusGeometry(1.26,.075,10,48,PI).rotateX(-PI/2),0x33383e,0,.28,0)
   part(q,turned([[1,.5],[1,.545,.015],[0,.55]],64),0x2b3036,0,0,0,{rough:.22});part(q,new T.TorusGeometry(.86,.014,6,64).rotateX(PI/2),0x5ad1e6,0,.548,0,{glow:.9})
   part(q,turned([[.33,.53],[.32,.7,.05],[0,.72]],40),0xdfe2e5,0,0,.3,{rough:.3});part(q,turned([[.325,.58],[.345,.59,.01],[.34,.65,.01],[.32,.66]],40),BLACK,0,0,.3,{rough:.2})
   for(const s of [-1,1])part(q,turned([[.07,.54],[.07,.565,.01],[0,.57]],20),0xb8bcc2,s*.24,0,-.6,STEEL)
   for(const s of [-1,1])part(q,rod(.24,.24,.12,20).rotateZ(PI/2),BLACK,s*.95,.18,.1)
 })
 for(const s of [-1,1])sweeps.push(Object.assign(copy(body,'sweep',q=>{
   part(q,turned([[.1,-.02],[.1,.05,.02],[0,.06]],20),0xe8662a)
   // Three arms, each with a tuft that spreads out and droops to the floor.
   for(let i=0;i<3;i++)for(let j=-3;j<=3;j++){const a=i*2.094+j*.03,b=i*2.094+j*.085,l=.62-.02*j*j;part(q,new T.TubeGeometry(new T.QuadraticBezierCurve3(new V(.06*cos(a),.02,.06*sin(a)),new V(.35*cos(a),.03,.35*sin(a)),new V(l*cos(b),-.055,l*sin(b))),6,.013,5),j%2?0x3b4046:0x59616a,0,0,0,{rough:.9})}
 }),{side:s}))
 for(const o of sweeps)o.position.set(o.side*.85,.08,-.95)
 const lamp=part(body,rod(.09,.09,.03,18),0xff4a2a,0,.555,-.6,{glow:1.4})
 return Object.assign(p,{move(dt,speed,holding){
   const t=p.userData.t=(p.userData.t??0)+dt
   body.rotation.y=holding?body.rotation.y+dt*7:.04*sin(t*7)
   for(const o of sweeps)o.rotation.y+=o.side*dt*16
   lamp.scale.setScalar(1+.25*max(0,sin(t*9)))
 }})
}

// ---- What crosses the race tracks by itself, see hazards.js ---------------------------------
const zest=once(()=>texture(512,256,(c,w,h)=>{
 const rand=seeded(41)
 c.fillStyle='#f08a24';c.fillRect(0,0,w,h)
 for(let i=0;i<14;i++){const x=rand()*w,y=rand()*h,r=40+rand()*60,g=c.createRadialGradient(x,y,4,x,y,r);g.addColorStop(0,i%2?'#ffab3c70':'#d9661a60');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h)}
 for(let i=0;i<420;i++){c.fillStyle=i%3?'#c9591638':'#ffc56a50';c.beginPath();c.arc(rand()*w,rand()*h,1.6+rand()*2.2,0,7);c.fill()}
 // A sticker, as on every piece of fruit.
 c.save();c.translate(w*.3,h*.46);c.rotate(-.2);c.fillStyle='#2f6fd0';c.beginPath();c.ellipse(0,0,42,34,0,0,7);c.fill();c.fillStyle='#f6e6c4';c.beginPath();c.ellipse(0,0,34,26,0,0,7);c.fill();c.fillStyle='#2f6f45';c.font='800 24px B';c.textAlign='center';c.fillText('ZING',0,9);c.restore()
}))
// A knobbly tire of radius R around z, turned to stand across x for a wheel. The
// blocks sit in two rows, half a step apart, and reach round the shoulder.
function tire(parent,R,wide,{lugs=16,rim=0xb8bcc2,turn=0,letters=false,smooth=48}={}){
 const q=group(parent),w=wide/2,add=(g,color,look,x=0,y=0,z=0)=>part(q,g,color,x,y,z,look),RUB={rough:.88,glow:0}
 q.rotation.y=turn
 const r=R*.9,hole=R*.5
 add(turned([[hole,-w*.72],[hole*1.12,-w*.86,w*.12],[r*.84,-w,w*.3],[r,-w*.72,w*.3],[r,w*.72,w*.3],[r*.84,w,w*.3],[hole*1.12,w*.86,w*.12],[hole,w*.72]],smooth).rotateX(PI/2),BLACK,RUB)
 const block=new RoundedBoxGeometry(R*.24,R*.15,w*.98,1,R*.04),side=new RoundedBoxGeometry(R*.17,R*.24,w*.2,1,R*.028)
 for(let i=0;i<lugs*2;i++){
   const s=i%2?1:-1,a=i/lugs*PI,k=add(block,0x2a2d31,RUB,(r+R*.03)*cos(a),(r+R*.03)*sin(a),s*w*.5);k.rotation.set(0,s*.32,a+PI/2,'ZYX')
   const e=add(side,0x2a2d31,RUB,r*.93*cos(a),r*.93*sin(a),s*w*.95);e.rotation.z=a+PI/2;e.rotation.order='ZYX';e.rotation.x=s*.25
 }
 for(const s of [-1,1]){
   if(letters)add(new T.TorusGeometry(r*.76,R*.012,6,56),0xe9e4da,{rough:.8},0,0,s*w*.985)
   // The ring that clamps the tire, with its bolts, and a dish with round holes.
   const face=g=>g.rotateX(s*PI/2)
   add(face(turned([[hole*1.14,w*.8],[hole*1.1,w*.98,R*.02],[hole*.88,w*.98,R*.02],[hole*.86,w*.4]],smooth)),rim,{rough:.35,metal:rim===0xb8bcc2?.8:.1})
   for(let i=0;i<10;i++){const a=(i+.5)/10*2*PI;add(face(turned([[R*.028,0],[R*.028,R*.03,R*.008],[0,R*.034]],6)),0x5a6068,STEEL,hole*cos(a),hole*sin(a),s*w*.96)}
   add(face(turned([[hole*.9,w*.5],[hole*.62,w*.34,R*.05],[hole*.3,w*.55,R*.03],[0,w*.55]],smooth)),rim,{rough:.38,metal:rim===0xb8bcc2?.8:.1})
   for(let i=0;i<6;i++){const a=i/6*2*PI;add(new T.SphereGeometry(hole*.12,10,6),0x14161a,{rough:.9,glow:0},hole*.62*cos(a),hole*.62*sin(a),s*w*.36).scale.z=.35}
   add(face(turned([[R*.12,w*.5],[R*.12,w*.72,R*.02],[0,w*.74]],6)),0xe8662a,{rough:.35})
 }
 return q
}
// Each of them has go(time, side, speed): how far across the road it is, and how fast it goes.
export function orange(parent){
 const R=1.15,p=group(parent),body=group(p,0,R,0)
 copy(body,'orange',q=>{
   part(q,ball(R,36),0xffffff,0,0,0,{map:zest(),rough:.6}).scale.y=.95
   part(q,rod(.1,.17,.12,8),0x5c7a35,0,R*.95,0,{rough:.8});const leaf=part(q,new T.SphereGeometry(.4,14,8).scale(1,.09,.5),0x4f8c3c,.36,R*.98,0,{rough:.6});leaf.rotation.z=.12
 })
 return Object.assign(p,{go(t,side){body.rotation.z=.35;body.rotation.x=-side/R}})
}
export function mower(parent){
 const p=group(parent),body=group(p),wheels=[]
 copy(body,'mower',q=>{
   // Seen from above: round at the nose, straight at the tail.
   const hull=(w,l)=>[[-w*.72,-l],[w*.72,-l],[w,-l*.45],[w,l*.5],[w*.86,l],[-w*.86,l],[-w,l*.5],[-w,-l*.45]]
   part(q,lying(hull(.93,1.12),.1,.07),BLACK,0,.4,0,{rough:.8})
   part(q,lying(hull(.8,1),.16,.17),0xf2dfb8,0,.64,0,{rough:.35});part(q,lying(hull(.62,.76),.1,.13),0x2f8a86,0,.9,.08,{rough:.3})
   part(q,lying(hull(.4,.3).map(([x,z])=>[x,z]),.02,.02),0xf4b92e,0,1.04,.48,{rough:.45})
   for(let i=-2;i<=2;i++)part(q,new T.CapsuleGeometry(.018,.3,3,8).rotateX(PI/2),BLACK,i*.13,1.075,.48)
   part(q,turned([[.3,0],[.3,.05,.02],[.24,.12,.04],[0,.13]],36),0xd2452f,0,1.02,-.25,{rough:.35})
   // Lights and a grille make a face.
   for(const s of [-1,1]){const eye=part(q,turned([[.13,0],[.13,.06,.02],[.1,.07,.01],[0,.05]],24).rotateX(-PI/2),0xb8bcc2,s*.42,.68,-1.1,STEEL);eye.rotation.y=-s*.18;part(q,ball(.09,16),0xfff0c4,s*.425,.68,-1.12,{glow:.9}).scale.z=.5}
   for(let i=-1;i<=1;i++)part(q,new T.CapsuleGeometry(.022,.3,3,8).rotateZ(PI/2),BLACK,0,.66+i*.07,-1.185)
   part(q,new T.TubeGeometry(new T.CatmullRomCurve3([[-.55,.95,1],[-.5,1.28,1.12],[0,1.36,1.16],[.5,1.28,1.12],[.55,.95,1]].map(a=>new V(...a))),30,.045,10),0xb8bcc2,0,0,0,STEEL)
   part(q,rod(.022,.03,.85,10),0xb8bcc2,.6,1.32,.72,STEEL);part(q,ball(.045,12),0xe8662a,.6,1.76,.72)
   const wave=t=>.05*sin(t*7),rows=[0,1].map(j=>Array.from({length:13},(_,i)=>[.6+i/12*.56,1.72-j*.34+(j?1:-1)*i/12*.05,.72+wave(i/12)*(i/12)]))
   part(q,sheet(rows,rows.map(row=>row.map(()=>[0,0]))),0xe8662a,0,0,0,{side:T.DoubleSide,glow:.2})
 })
 for(const s of [-1,1])wheels.push(copy(p,'mowerwheel',q=>{tire(q,.52,.3,{lugs:11,rim:0xe8662a,turn:PI/2,smooth:28})}))
 wheels.forEach((o,i)=>o.position.set(i?1.02:-1.02,.46,.6))
 const lamp=part(p,ball(.12,14),0xffa726,0,1.2,-.25,{glow:1.6})
 return Object.assign(p,{go(t,side){
   for(const o of wheels)o.rotation.x=-side/.46
   body.position.y=.02*sin(t*31);body.rotation.z=.012*sin(t*27);lamp.scale.setScalar(sin(t*7)>0?1.25:.7)
 }})
}
export function tumbleweed(parent){
 const R=1.1,p=group(parent),body=group(p,0,R,0)
 copy(body,'tumbleweed',q=>{
   const rand=seeded(77),tones=[0xc49a5a,0xa87b42,0xdab878,0x8f6534]
   for(let i=0;i<26;i++){
     const r=R*(.55+.45*rand()),g=new T.TorusGeometry(r,.026+.024*rand(),7,40,PI*(1+rand())),o=part(q,g,tones[i%4],0,0,0,{rough:.95})
     o.rotation.set(rand()*7,rand()*7,rand()*7)
     if(i%3===0){const k=part(q,rod(.008,.036,.55,7),tones[(i+1)%4],0,0,0,{rough:.95}),a=rand()*7,b=acosOf(rand);k.position.set(R*.92*sin(b)*cos(a),R*.92*cos(b),R*.92*sin(b)*sin(a));k.quaternion.setFromUnitVectors(new V(0,1,0),k.position.clone().normalize())}
   }
 })
 return Object.assign(p,{go(t,side){body.rotation.x=-side/R*.8;body.rotation.z=.4*sin(side*.5)}})
}
const acosOf=rand=>Math.acos(2*rand()-1)
export function robot(parent){
 const o=group(parent),p=group(o),body=group(p,0,.95,0),legs=[],arms=[]
 p.scale.setScalar(1.35)
 copy(body,'tinrobot',q=>{
   const TIN={rough:.32,metal:.25},body=new RoundedBoxGeometry(1.15,1.05,.84,4,.27),at=body.attributes.position
   // Broad at the shoulders, like a toy of pressed tin.
   for(let i=0;i<at.count;i++){const k=1+.13*at.getY(i);at.setX(i,at.getX(i)*k);at.setZ(i,at.getZ(i)*k)}
   part(q,body,0x3a7fa8,0,.55,0,TIN);part(q,new T.TorusGeometry(1,.03,8,56).scale(.5,.36,1).rotateX(PI/2),0xb8bcc2,0,.1,0,STEEL)
   part(q,plate([[-.38,-.26],[.38,-.26],[.38,.26],[-.38,.26]],.03,.02),0xf2dfb8,0,.6,-.415,{rough:.4})
   for(const x of [-.34,.34])for(const y of [.38,.82])part(q,ball(.026,10),0xb8bcc2,x*.9,y,-.445,STEEL)
   for(const [x,c] of [[-.2,0xd2452f],[.02,0xf4b92e],[.24,0x3f8f52]]){part(q,turned([[.085,0],[.085,.03,.01],[.06,.035]],20).rotateX(-PI/2),0xb8bcc2,x,.73,-.44,STEEL);part(q,ball(.062,14),c,x,.73,-.465,{glow:.35}).scale.z=.7}
   // A gauge with its needle.
   part(q,turned([[.17,0],[.17,.05,.015],[.135,.055,.01],[.13,.03]],32).rotateX(-PI/2),0xb8bcc2,.02,.48,-.44,STEEL);part(q,rod(.135,.135,.02,28).rotateX(PI/2),0xf8f2e2,.02,.48,-.46);const hand=part(q,new T.CapsuleGeometry(.011,.1,3,6),0xd2452f,.045,.5,-.48);hand.rotation.z=-.7
   for(let i=0;i<3;i++)part(q,new T.TorusGeometry(.17,.045,10,28).rotateX(PI/2),0xb8bcc2,0,1.1+i*.055,0,STEEL)
   part(q,turned([[.3,1.24],[.46,1.27,.05],[.47,1.58,.1],[.36,1.84,.18],[0,1.9]],44).scale(1,1,.86),0xe07a2c,0,0,0,{rough:.32,metal:.2});part(q,new T.TorusGeometry(.468,.025,8,48).scale(1,.86,1).rotateX(PI/2),0xb8bcc2,0,1.33,0,STEEL)
   for(const s of [-1,1]){
     part(q,turned([[.17,0],[.17,.07,.02],[.13,.08,.01],[.12,.03]],28).rotateX(-PI/2),0xb8bcc2,s*.2,1.6,-.34,STEEL);part(q,ball(.125,18),0xffd98a,s*.2,1.6,-.37,{glow:1.3}).scale.z=.6
     part(q,turned([[.15,0],[.15,.05,.02],[.06,.08,.02],[.05,.18,.02],[0,.19]],24).rotateZ(-s*PI/2),0xb8bcc2,s*.43,1.56,0,STEEL)
     part(q,turned([[.24,0],[.22,.08,.03],[0,.1]],28).rotateZ(-s*PI/2),0x2c6386,s*.55,.88,0,TIN)
   }
   for(let i=-2;i<=2;i++)part(q,new T.CapsuleGeometry(.018,.05,3,8),BLACK,i*.075,1.385,-.4+.008*i*i)
   part(q,rod(.02,.03,.3,10),0xb8bcc2,0,2.02,0,STEEL);part(q,ball(.085,16),0xd2452f,0,2.2,0,{glow:.5})
 })
 for(const s of [-1,1]){
   legs.push(Object.assign(copy(p,'robotleg',q=>{part(q,rod(.12,.12,.7,20),0xb8bcc2,0,.55,0,STEEL);for(let i=0;i<4;i++)part(q,new T.TorusGeometry(.12,.035,8,24).rotateX(PI/2),0x8d9299,0,.38+i*.13,0,STEEL);const boot=part(q,ball(.3,26),0xe07a2c,0,.12,-.1,{rough:.35});boot.scale.set(.76,.75,1.28);part(q,lying([[-.2,-.42],[.2,-.42],[.24,0],[.2,.3],[-.2,.3],[-.24,0]],.05,.025),BLACK,0,.05,-.08,{rough:.9})}),{side:s}))
   arms.push(Object.assign(copy(body,'robotarm',q=>{part(q,rod(.09,.09,.6,18),0xb8bcc2,0,-.32,0,STEEL);for(let i=0;i<4;i++)part(q,new T.TorusGeometry(.09,.03,8,22).rotateX(PI/2),0x8d9299,0,-.2-i*.1,0,STEEL);part(q,ball(.18,22),0xe07a2c,0,0,0,{rough:.35});part(q,turned([[.09,-.64],[.14,-.62,.03],[.14,-.54,.03],[.09,-.52]],24),0xe07a2c,0,0,0,{rough:.35});part(q,new T.TorusGeometry(.15,.06,14,28,PI*1.4).rotateZ(2.7),0xe07a2c,0,-.78,0,{rough:.35});for(const a of [2.7,2.7+PI*1.4])part(q,ball(.06,12),0xe07a2c,.15*cos(a),-.78+.15*sin(a),0,{rough:.35})}),{side:s}))
 }
 const key=copy(body,'robotkey',q=>{part(q,rod(.05,.05,.3,10).rotateX(PI/2),0xd9a050,0,0,.15,STEEL);for(const s of [-1,1])part(q,new T.TorusGeometry(.17,.055,12,30),0xd9a050,s*.19,0,.32,STEEL)})
 key.position.set(0,.6,.4)
 return Object.assign(o,{go(t,side){
   const w=side*1.9
   legs.forEach(o=>o.position.set(o.side*.3,max(0,.24*sin(w*o.side)),.24*cos(w)*o.side))
   arms.forEach(o=>{o.position.set(o.side*.72,.88,0);o.rotation.x=-.6*cos(w)*o.side})
   body.rotation.z=.09*sin(w);body.position.y=.95+.05*abs(sin(w));key.rotation.z=t*2.4
 }})
}
// A warning board with a picture of what crosses the road ahead.
const alert=(kind,draw)=>texture(256,256,c=>{
 c.translate(128,128);c.rotate(PI/4);c.fillStyle='#1f2226';c.beginPath();c.roundRect(-84,-84,168,168,16);c.fill();c.fillStyle='#f4b92e';c.beginPath();c.roundRect(-76,-76,152,152,12);c.fill();c.rotate(-PI/4)
 c.fillStyle=c.strokeStyle='#1f2226';c.lineWidth=9;c.lineCap='round'
 if(kind==='orange'){c.beginPath();c.arc(8,8,38,0,7);c.fill();c.beginPath();c.ellipse(24,-36,18,8,-.4,0,7);c.fill();for(const y of [-10,10,30]){c.beginPath();c.moveTo(-66,y);c.lineTo(-44,y);c.stroke()}}
 else if(kind==='mower'){c.beginPath();c.roundRect(-52,-22,104,38,16);c.fill();for(const x of [-28,30]){c.beginPath();c.arc(x,22,15,0,7);c.fill()}c.beginPath();c.moveTo(30,-22);c.lineTo(30,-44);c.stroke()}
 else if(kind==='tumbleweed'){c.lineWidth=6;for(let i=0;i<7;i++){c.beginPath();c.ellipse(8,6,40,14+i*4,i*.9,0,5.4);c.stroke()}for(const y of [-14,8,30]){c.beginPath();c.moveTo(-68,y);c.lineTo(-46,y);c.stroke()}}
 else if(draw)draw(c)
 else if(kind!=='robot'){c.beginPath();c.moveTo(-13,-54);c.lineTo(13,-54);c.lineTo(8,16);c.lineTo(-8,16);c.closePath();c.fill();c.beginPath();c.arc(0,40,12,0,7);c.fill()}
 else{c.fillRect(-26,-8,52,42);c.fillRect(-20,-44,40,30);c.fillRect(-22,36,16,16);c.fillRect(6,36,16,16);c.fillRect(-42,-6,11,32);c.fillRect(31,-6,11,32);c.fillRect(-2,-58,4,14);c.fillStyle='#f4b92e';for(const x of [-9,9]){c.beginPath();c.arc(x,-30,5,0,7);c.fill()}}
})
// `draw(c)` puts the picture of a hazard that belongs to one track on its board, 90 units high around the middle.
export function warning(parent,kind,draw){
 const p=group(parent)
 part(p,rod(.13,.16,3.4,10),0x8a5c34,0,1.7,0,{rough:.8})
 const face=mesh(p,new T.PlaneGeometry(3.3,3.3),new T.MeshStandardMaterial({map:alert(kind,draw),alphaTest:.5,roughness:.6,emissive:0xffffff,emissiveMap:null,emissiveIntensity:0,side:T.DoubleSide}),0,4,.16)
 return Object.assign(p,{face})
}

// ---- Rubber band ----------------------------------------------------------------------------
export function band(parent){
 const p=group(parent),spin=group(p,0,.4,0)
 copy(spin,'band',q=>{
   // A flat band with one half twist in it, so its shine runs round.
   const rows=[],N=72,M=16
   for(let j=0;j<=N;j++){const a=j/N*2*PI,turn=PI/2+j/N*PI;rows.push(Array.from({length:M+1},(_,i)=>{const b=-i/M*2*PI,u=.15*Math.sign(cos(b))*abs(cos(b))**.7,v=.055*Math.sign(sin(b))*abs(sin(b))**.7,x=.68+u*cos(turn)-v*sin(turn);return [x*cos(a),u*sin(turn)+v*cos(turn),x*sin(a)]}))}
   part(q,sheet(rows,rows.map(row=>row.map(()=>[0,0]))),0xd2452f,0,0,0,{rough:.5,glow:.12,side:T.DoubleSide})
 })
 return Object.assign(p,{move(dt){const t=p.userData.t=(p.userData.t??0)+dt;spin.rotation.y+=dt*11;spin.rotation.z=.16*sin(t*9);const s=.1*sin(t*20);spin.scale.set(1+s,1,1-s)}})
}

// ---- Things for the button, and what a driver wears ----------------------------------------
const packLabel=once(()=>texture(512,256,(c,w,h)=>{
 c.fillStyle='#20252c';c.fillRect(0,0,w,h);c.fillStyle='#e8662a';c.fillRect(0,h*.62,w,h*.2);c.fillStyle='#d9d5cc';c.fillRect(0,h*.82,w,6)
 c.fillStyle='#f4f1ea';c.textAlign='left';c.font='118px B';c.fillText('LiPo',34,132);c.font='700 38px A';c.textAlign='right';c.fillText('11.1 V',w-34,84);c.fillText('5000 mAh',w-34,132)
}))
export const lipo=parent=>copy(parent,'lipo',p=>{
 part(p,new RoundedBoxGeometry(1.7,.62,.74,3,.07),0xffffff,0,.36,0,{map:packLabel(),rough:.35})
 for(const [z,c] of [[.14,0xb3261e],[-.14,0x17191c]])part(p,new T.TubeGeometry(new T.CatmullRomCurve3([[.82,.5,z],[1.05,.56,z],[1.15,.8,z*.7]].map(a=>new V(...a))),14,.055,8),c)
 part(p,new RoundedBoxGeometry(.2,.26,.36,2,.03),0xe0b23a,1.15,.9,0)
})
const canLabel=once(()=>texture(512,256,(c,w,h)=>{
 c.fillStyle='#b8281f';c.fillRect(0,0,w,h);c.fillStyle='#f1eee7';c.fillRect(0,h*.2,w,h*.46)
 for(let i=0;i<32;i++)for(const j of [0,1]){c.fillStyle=(i+j)%2?'#f1eee7':'#1e2125';c.fillRect(i*16,h*.76+j*16,16,16)}
 c.font='88px B';c.textAlign='center';c.fillStyle='#1e2125';for(const x of [w*.25,w*.75])c.fillText('NITRO',x,h*.55)
}))
const nitro=parent=>copy(parent,'nitro',p=>{
 part(p,rod(.5,.5,1.2,36),0xffffff,0,.68,0,{map:canLabel(),rough:.3,metal:.2})
 part(p,new T.SphereGeometry(.5,32,10,0,2*PI,0,PI/2),0xc4c8cd,0,1.28,0,STEEL).scale.y=.4
 part(p,new T.TorusGeometry(.49,.035,8,36).rotateX(PI/2),0xc4c8cd,0,.09,0,STEEL);part(p,new T.TorusGeometry(.49,.035,8,36).rotateX(PI/2),0xc4c8cd,0,1.28,0,STEEL)
 part(p,rod(.14,.14,.2,28),0xc4c8cd,0,1.52,0,STEEL);part(p,turned([[.2,1.57],[.2,1.75,.03],[0,1.76]],36),BLACK)
 for(let i=0;i<20;i++){const a=i*PI/10;part(p,new T.CapsuleGeometry(.014,.11,3,6),BLACK,.2*cos(a),1.65,.2*sin(a))}
})
// A pistol transmitter with its wheel, trigger and aerial.
const zapper=parent=>copy(parent,'zapper',p=>{
 part(p,new RoundedBoxGeometry(.5,.46,1,3,.1),0x2c3138,0,1.12,-.05);part(p,new RoundedBoxGeometry(.52,.1,.7,2,.04),0xe8662a,0,1.3,-.05)
 const grip=part(p,new RoundedBoxGeometry(.32,.8,.36,3,.12),BLACK,0,.6,.2);grip.rotation.x=.18
 part(p,new RoundedBoxGeometry(.62,.2,.8,3,.08),0x2c3138,0,.16,.22)
 const guard=part(p,new T.TorusGeometry(.17,.035,8,22),BLACK,0,.78,-.18);guard.rotation.y=PI/2
 part(p,new T.TorusGeometry(.31,.09,12,30).rotateY(PI/2),BLACK,.4,1.12,.05,{rough:.9})
 part(p,turned([[.1,.36],[.09,.47,.02],[0,.48]],28).rotateZ(-PI/2),0xb8bcc2,0,1.12,.05,STEEL);part(p,turned([[.25,.34],[.25,.4,.02],[.2,.41]],36).rotateZ(-PI/2),0xb8bcc2,0,1.12,.05,STEEL)
 for(let i=0;i<5;i++){const a=i*1.2566,k=part(p,new T.CapsuleGeometry(.028,.16,4,10),0xb8bcc2,.4,1.12+.15*cos(a),.05+.15*sin(a),STEEL);k.rotation.x=a}
 for(let i=0;i<26;i++){const a=i/26*2*PI;part(p,new T.CapsuleGeometry(.018,.09,3,6).rotateZ(PI/2),0x2c3138,.4,1.12+.395*cos(a),.05+.395*sin(a),{rough:.9})}
 // The little screen and two trim knobs.
 part(p,new RoundedBoxGeometry(.34,.03,.26,2,.012),0x0f1418,-.02,1.355,.14,{rough:.15});for(const [w,z] of [[.22,.08],[.15,.13],[.24,.18]])part(p,new T.CapsuleGeometry(.009,w,2,6).rotateZ(PI/2),0x6fe3c0,-.03,1.372,z,{glow:1})
 for(const z of [-.12,.36])part(p,turned([[.05,0],[.05,.04,.01],[0,.045]],18),0xb8bcc2,.15,1.35,z,STEEL)
 const aerial=part(p,rod(.018,.022,.95,8),0xb8bcc2,-.12,1.75,-.3,STEEL);aerial.rotation.x=-.22
 part(p,ball(.045,10),0xe8662a,-.12,2.22,-.41);part(p,ball(.04,10),0x5fe08a,.12,1.37,-.25,{glow:1.2})
})
const bubble=parent=>{const p=group(parent);const s=mesh(p,new T.SphereGeometry(.8,40,28),film(),0,.8,0);s.castShadow=false;return p}
export const magnet=parent=>copy(parent,'magnet',p=>{
 const R=.5
 part(p,new T.TorusGeometry(R,.19,24,48,PI),0xb8281f,0,.95,0,{rough:.35})
 for(const x of [-R,R]){part(p,rod(.19,.19,.4,32),0xb8281f,x,.75,0,{rough:.35});part(p,turned([[0,.25],[.193,.25,.025],[.193,.55]],32),0xc4c8cd,x,0,0,STEEL)}
})
const monster=parent=>copy(parent,'monster',p=>{const q=group(p,0,1,0);tire(q,1,.78,{lugs:16,letters:true});q.rotation.y=.45})
const stripes=once(()=>texture(256,128,(c,w,h)=>{c.fillStyle='#e9e4da';c.fillRect(0,0,w,h);c.fillStyle='#2f5d85';for(const x of [0,128])c.fillRect(x,0,64,h)}))
// Points forward, -z, and is about three units long.
export const rocket=parent=>copy(parent,'rocket',p=>{
 part(p,rod(.34,.34,1.7,44).rotateX(PI/2),0xffffff,0,.5,.1,{map:stripes(),rough:.7})
 part(p,turned([[0,0],[.35,0,.03],[.33,.22,.12],[.2,.55,.2],[.03,.8,.03],[0,.81]],40).rotateX(-PI/2),0xb8281f,0,.5,-.75,{rough:.35});part(p,new T.TorusGeometry(.345,.025,8,40),0xe0b23a,0,.5,-.72,{rough:.4})
 part(p,turned([[0,-.02],[.355,-.02,.02],[.355,.06,.02],[.26,.07,.01],[.25,.01]],40).rotateX(PI/2),0xb8bcc2,0,.5,.9,STEEL);part(p,turned([[.16,0],[.17,.1],[.26,.24,.02],[.22,.24,.01],[.13,.1]],32).rotateX(PI/2),BLACK,0,.5,.93)
 part(p,rod(.045,.045,2.9,8).rotateX(PI/2),0xb99566,0,.12,.75,{rough:.8})
 for(let i=0;i<3;i++){const a=i*2.094+PI/2,f=part(p,plate([[0,0],[.12,.08],[.42,.5],[.45,.8],[.3,.86],[0,.66]],.02,.018).rotateX(PI/2),0xb8281f,.31*cos(a),.5+.31*sin(a),.22,{rough:.35});f.rotation.z=a}
})
const horn=parent=>copy(parent,'horn',p=>{
 part(p,rod(.36,.36,.95,30),0xe9e4da,0,.5,.25,{rough:.3});part(p,rod(.363,.363,.36,30),0xb8281f,0,.52,.25,{rough:.3})
 part(p,new T.TorusGeometry(.35,.03,8,30).rotateX(PI/2),0xc4c8cd,0,.04,.25,STEEL);part(p,new T.TorusGeometry(.35,.03,8,30).rotateX(PI/2),0xc4c8cd,0,.97,.25,STEEL)
 part(p,rod(.16,.2,.24),BLACK,0,1.08,.25)
 const bell=[[.12,-.5],[.13,-.1],[.18,.25],[.32,.5],[.5,.6]].map(a=>new T.Vector2(...a))
 part(p,new T.LatheGeometry(bell,32).rotateX(-PI/2),0xb8281f,0,1.25,-.25,{side:T.DoubleSide})
 part(p,ball(.17,18),BLACK,0,1.25,.3)
})

// ---- Things for planes --------------------------------------------------------------------
// A dart folded from the page of a manual, nose along -z, with its tail in racing orange.
const page=once(()=>texture(256,256,(c,w)=>{
 c.fillStyle='#f4f0e4';c.fillRect(0,0,w,w)
 c.fillStyle='#9aa3ad';for(let y=20;y<w*.6;y+=15)c.fillRect(16,y,w*(.55+.3*sin(y)),5)
 c.fillStyle='#e8662a';c.fillRect(0,w*.68,w,w*.2);c.fillStyle='#c23b2e';c.fillRect(0,w*.88,w,w*.12)
}))
export const dart=parent=>copy(parent,'dart',p=>{
 // Each wing with its fold down to the keel.
 for(const s of [-1,1])part(p,sheet([[[0,.12,-1.35],[s*.02,.12,-1.35],[s*.04,.13,-1.33]],[[0,-.3,.95],[s*.1,.12,.95],[s*.92,.24,1]]],[[[.5,0],[.5,0],[.5,0]],[[.5,1],[.6,1],[1,1]]]),0xffffff,0,0,0,{map:page(),rough:.8,glow:.12,side:T.DoubleSide})
})
// A rubber balloon with its knot, round the origin.
const skinOf=r=>mergeGeometries([new T.SphereGeometry(r,22,16).scale(1,1.14,1),new T.ConeGeometry(r*.13,r*.2,8).translate(0,-r*1.2,0)])
const RUBBER={rough:.22,glow:.12}
export const balloons=parent=>copy(parent,'balloons',p=>{
 const list=[[0,.75,0,.62,0xe23b2e],[.85,.3,.25,.56,0xffc21f],[-.8,.25,-.2,.58,0x2a7bff],[.3,.05,-.8,.52,0x23c45e],[-.3,-.1,.75,.54,0xff7a1f]]
 for(const [x,y,z,r,color] of list){
   part(p,skinOf(r),color,x,y,z,RUBBER)
   part(p,new T.TubeGeometry(new T.LineCurve3(new V(x,y-r*1.25,z),new V(0,-1.75,0)),2,.018,5),0xf4f0e4,0,0,0,{rough:.9})
 }
 // The wheel nut that holds them together.
 part(p,rod(.17,.17,.16,6),0xb8bcc2,0,-1.8,0,STEEL)
})
// What a mystery box hangs from in the air: a balloon with its string.
export const lifter=()=>mergeGeometries([skinOf(.8).translate(0,2.95,0),new T.CylinderGeometry(.02,.02,.7,5).translate(0,1.7,0)])

// ---- The bubble -------------------------------------------------------------------------------
const film=once(()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},
 vertexShader:'varying vec3 vn,ve,vp;uniform float time;void main(){vec3 p=position;p+=normal*.012*sin(p.y*5.+time*5.)*(1.+sin(p.x*4.+time*3.));vp=p;vec4 q=modelViewMatrix*vec4(p,1.);vn=normalMatrix*normal;ve=q.xyz;gl_Position=projectionMatrix*q;}',
 fragmentShader:'varying vec3 vn,ve,vp;uniform float time;void main(){vec3 n=normalize(vn),e=normalize(-ve);float f=1.-abs(dot(n,e));vec3 c=.72+.28*cos(6.28*(f*1.3+vp.y*.18+time*.12+vec3(0.,.33,.67)));float s=pow(max(0.,dot(reflect(-e,n),normalize(vec3(-.45,.8,.5)))),60.);float a=.04+.42*pow(f,2.4)+s*.8;gl_FragColor=vec4(mix(c,vec3(1.),s),min(1.,a));}'}))
export function shell(parent,{long,wide,low,high}){
 const p=group(parent),o=mesh(p,new T.SphereGeometry(1,36,24),film(),0,(low+high)/2,0)
 o.scale.set(max(wide*1.5,1.1),max((high-low)*.8,.95),long*1.22);o.castShadow=o.receiveShadow=false;o.renderOrder=6
 return p
}
export const breathe=t=>{film().uniforms.time.value=t}

// ---- Boost flame --------------------------------------------------------------------------------
// A flame that adds its light and fades out towards the tip.
const tongue=once(()=>{
 const g=new T.LatheGeometry([[0,0],[.75,.04],[1,.2],[.8,.5],[.42,.8],[0,1]].map(a=>new T.Vector2(...a)),16).rotateX(PI/2),at=g.attributes.position
 g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:at.count},(_,i)=>Array(3).fill((1-at.getZ(i))**1.5)).flat(),3))
 return g
})
export function jet(parent){
 const p=group(parent),make=(color,order)=>{const o=mesh(p,tongue(),new T.MeshBasicMaterial({color,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));o.castShadow=o.receiveShadow=false;o.renderOrder=order;return o}
 const outer=make(0xff6a1a,4),inner=make(0xfff0d0,5)
 return Object.assign(p,{burn(t,size,color){const f=1+.14*sin(t*61)+.1*sin(t*97+1);outer.scale.set(.13*sqrt(size),.13*sqrt(size),size*.8*f);inner.scale.set(.07*sqrt(size),.07*sqrt(size),size*.4*(2-f));outer.material.color.setHex(color)}})
}
// The picture of each item on the button, and what a driver holds.
export const pictures={lipo,nitro,mouse,band,zapper,vacuum,peel,marbles,cushion:spring,wrap:bubble,magnet,monster,rocket,horn,dart,balloons}
