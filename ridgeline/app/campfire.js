// A campfire by the pool: a ring of field stones, charred logs, painted flames,
// sparks and smoke, sticks with marshmallows and what goes with them. All of it
// moves in the shaders, from the garden's clock.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries,mergeVertices} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {halos} from './evening.js'
import {fire} from './yard.js'
const {sin,cos,PI,abs,hypot,max,min}=Math
const noise=`float cell(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float drift(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cell(i),cell(i+vec2(1.,0.)),f.x),mix(cell(i+vec2(0.,1.)),cell(i+1.),f.x),f.y);}
float flicker(float t){return .78+.16*sin(t*9.1)*sin(t*5.3)+.14*drift(vec2(t*4.,3.));}
`
export function campfire({scene,mat,add,rod,barkPhoto,rockPhoto,photo,wood,ground,clock}){
 const {x,z,r}=fire,y=ground(x,z)
 let seed=77
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 // Things round the fire catch its light on the side that faces it.
 const warm=(m,key,{reach=3.6,power=1.5,embers=false}={})=>{
   const before=m.onBeforeCompile
   m.onBeforeCompile=(s,gl)=>{
     before?.(s,gl);s.uniforms.clock=clock
     s.vertexShader='varying vec3 byFire;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     { vec4 q=vec4(transformed,1.);
       #ifdef USE_INSTANCING
       q=instanceMatrix*q;
       #endif
       byFire=(modelMatrix*q).xyz-vec3(${x.toFixed(2)},${(y+1.3).toFixed(2)},${z.toFixed(2)}); }`)
     s.fragmentShader='varying vec3 byFire;uniform float clock;\n'+noise+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     { float far=length(byFire);vec3 toFire=normalize((viewMatrix*vec4(-byFire,0.)).xyz);
       float lit=pow(max(0.,1.-far/${(r+reach).toFixed(1)}),1.4)*(.25+.75*max(0.,dot(normal,toFire)))*flicker(clock);
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(3.2,1.15,.3)*lit*${power.toFixed(2)};
       ${embers?`float crack=smoothstep(.62,.78,drift(byFire.xz*3.1+byFire.y*2.3)+.18*drift(byFire.zy*9.));
       totalEmissiveRadiance+=vec3(3.4,.62,.05)*crack*smoothstep(2.5,.7,far)*(.65+.35*sin(clock*2.1+byFire.x*3.));
       diffuseColor.rgb*=mix(.1,1.,smoothstep(1.4,3.6,far));`:''} }`)
   }
   m.customProgramCacheKey=()=>'warm'+key
   return m
 }
 // ---- Stones, ash and logs --------------------------------------------------------
 const stones=[],tone=new T.Color(),N=12
 for(let i=0;i<N;i++){
   const a=i/N*PI*2+rand()*.12,size=r*.27*(.86+rand()*.34),g=mergeVertices(new T.IcosahedronGeometry(1,3).deleteAttribute('uv').deleteAttribute('normal')),p=g.attributes.position
   // Cut flat on a few sides, like split field stone, with the corners worn round.
   const cuts=Array.from({length:9},()=>new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize().multiplyScalar(1)),v=new T.Vector3()
   for(let k=0;k<p.count;k++){
     v.fromBufferAttribute(p,k)
     for(const c of cuts){const over=v.dot(c)-.7;if(over>0)v.addScaledVector(c,-over*.97)}
     v.multiplyScalar(size);v.set(v.x*(1+.18*sin(i*2.1)),v.y*.86,v.z*1.12);p.setXYZ(k,v.x,v.y,v.z)
   }
   g.computeVertexNormals()
   g.rotateY(-a+PI/2+rand()*.4)
   const X=x+cos(a)*r,Z=z+sin(a)*r;g.translate(X,ground(X,Z)+size*.5,Z)
   tone.setHSL(.07+rand()*.04,.1+rand()*.1,.3+rand()*.16)
   const paintwork=new Float32Array(p.count*3)
   for(let k=0;k<p.count;k++){
     // Soot where the smoke licks the inner faces.
     const near=hypot(p.getX(k)-x,p.getZ(k)-z),soot=min(1,max(.22,(near-r*.8)/(r*.3)))
     paintwork.set([tone.r*soot,tone.g*soot,tone.b*soot],k*3)
   }
   g.setAttribute('color',new T.BufferAttribute(paintwork,3));stones.push(g)
 }
 const ring=new T.Mesh(mergeGeometries(stones),warm(photo(mat(0xffffff,{vertexColors:true,roughness:.92}),{map:rockPhoto,scale:.3,depth:.25}),'stone'));ring.castShadow=ring.receiveShadow=true;scene.add(ring)
 const ash=new T.CircleGeometry(r,28,0,PI*2).rotateX(-PI/2),at=ash.attributes.position
 for(let i=0;i<at.count;i++){const X=at.getX(i),Z=at.getZ(i),d=hypot(X,Z);at.setY(i,ground(x+X,z+Z)-y+.06+.4*max(0,1-d/r)**1.5+.05*sin(X*5)*cos(Z*4))}
 ash.computeVertexNormals()
 const bed=new T.Mesh(ash,warm(mat(0x4a4540,{roughness:1}),'ash',{embers:true}));bed.position.set(x,y,z);bed.receiveShadow=true;scene.add(bed)
 const bark=warm(photo(mat(0x8a6d50,{roughness:.95}),{map:barkPhoto,uv:true,depth:.2}),'log',{embers:true}),cut=warm(mat(0xb98d5c,{roughness:.9}),'cut',{embers:true})
 const barks=[],ends=[],one=new T.Vector3(1,1,1)
 for(let i=0;i<6;i++){
   const a=i/6*PI*2+.35+rand()*.3,long=r*(1.02+rand()*.2),thick=.32+rand()*.12,foot=new T.Vector3(x+cos(a)*r*.74,y+.25,z+sin(a)*r*.74),tip=new T.Vector3(x-cos(a)*.35,y+long*.74,z-sin(a)*.35)
   const g=new T.CylinderGeometry(thick*.86,thick,1,14,6,true),uv=g.attributes.uv,length=foot.distanceTo(tip)
   for(let k=0;k<uv.count;k++)uv.setXY(k,abs(uv.getX(k)*2-1)*.22+i*.17,uv.getY(k)*length*.16+i*.3)
   const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),tip.clone().sub(foot).normalize()),lie=new T.Matrix4().compose(foot.clone().lerp(tip,.5),turn,one)
   g.scale(1,length,1);barks.push(g.applyMatrix4(lie))
   for(const s of [-1,1])ends.push(new T.CircleGeometry(s<0?thick:thick*.86,14).rotateX(-s*PI/2).translate(0,s*length/2,0).applyMatrix4(lie))
 }
 for(const [list,m] of [[barks,bark],[ends,cut]]){const o=new T.Mesh(mergeGeometries(list),m);o.castShadow=o.receiveShadow=true;scene.add(o)}
 // ---- Flames ------------------------------------------------------------------------
 const card=new T.PlaneGeometry(1,1).translate(0,.5,0),tongues=[[0,0,2.7,5.6],[-.8,.3,2,4],[.85,-.2,2.1,4.3],[.2,.9,1.9,3.5],[-.3,-.9,2,3.8],[1.25,.7,1.3,2.3],[-1.3,-.5,1.35,2.5]]
 const flames=new T.InstancedMesh(card,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock},
   vertexShader:`varying vec3 spot;void main(){
     vec4 root=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float wide=length(instanceMatrix[0].xyz),tall=length(instanceMatrix[1].xyz);
     vec2 side=normalize(vec2(cameraPosition.z-root.z,root.x-cameraPosition.x));
     spot=vec3(position.x*2.,position.y,root.x*3.7+root.z*1.9);
     vec3 p=root.xyz+vec3(side.x,0.,side.y)*position.x*wide+vec3(0.,position.y*tall,0.);
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 spot;uniform float clock;${noise}
   void main(){
     float up=spot.y,t=clock*1.35+spot.z,x=spot.x;
     x+=(drift(vec2(spot.z,up*2.1-t*1.5))-.5)*1.25*up;
     float wide=.74*pow(max(0.,1.-up),.72)*smoothstep(-.16,.24,up);
     float body=wide-abs(x)+(drift(vec2(x*2.6+spot.z,up*3.2-t*2.4))-.5)*.62*(up+.12);
     if(body<.005)discard;
     // Three painted tones with soft edges: red rim, orange body, pale heart.
     vec3 tone=mix(vec3(.9,.055,.006),vec3(1.,.22,.012),smoothstep(.02,.13,body));
     tone=mix(tone,vec3(1.,.5,.07),smoothstep(.16,.26,body*(1.25-up)));
     tone=mix(tone,vec3(1.,.8,.34),smoothstep(.34,.46,body*(1.2-up)));
     // Without the picture pass the light is mapped right here, which bleaches it.
     #ifdef TONE_MAPPING
     tone*=vec3(1.9,1.05,.5);
     #else
     tone*=2.;
     #endif
     gl_FragColor=vec4(tone,smoothstep(.005,.06,body)*smoothstep(0.,.1,up)*.94);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`}),tongues.length),t=new T.Matrix4()
 tongues.forEach(([u,w,wide,tall],i)=>flames.setMatrixAt(i,t.makeScale(wide,tall,1).setPosition(x+u*r*.3,y+.35,z+w*r*.3)))
 flames.frustumCulled=false;flames.renderOrder=4;scene.add(flames)
 // ---- Smoke and sparks, each on a loop of its own ----------------------------------------
 const puffs=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock},
   vertexShader:`varying vec3 puff;varying float fade;uniform float clock;void main(){
     float id=instanceMatrix[3].x,age=fract(clock*.075+id*.111),size=1.4+age*5.6;
     vec3 p=vec3(${x.toFixed(2)},${(y+4.4).toFixed(2)},${z.toFixed(2)})+vec3(age*age*5.+sin(age*7.+id)*.6*age,age*19.,-age*2.4+cos(age*6.+id*2.)*.5*age);
     fade=smoothstep(0.,.14,age)*pow(1.-age,1.5);puff=vec3(position.xy*2.,id*3.1+clock*.12);
     vec4 q=viewMatrix*vec4(p,1.);q.xy+=position.xy*size;gl_Position=projectionMatrix*q;}`,
   fragmentShader:`varying vec3 puff;varying float fade;${noise}
   void main(){float d=length(puff.xy)+(drift(puff.xy*1.7+puff.z)-.5)*.75;float a=smoothstep(1.,.25,d)*smoothstep(1.,.85,length(puff.xy))*fade*.3;if(a<.004)discard;
     gl_FragColor=vec4(mix(vec3(.42,.38,.44),vec3(.78,.68,.62),drift(puff.xy*2.+puff.z*1.3)),a);
     #include <colorspace_fragment>
   }`}),9)
 for(let i=0;i<9;i++)puffs.setMatrixAt(i,t.makeTranslation(i,0,0))
 puffs.frustumCulled=false;puffs.renderOrder=5;scene.add(puffs)
 const M=34,seeds=new Float32Array(M*3).map(()=>rand()),specks=new T.BufferGeometry();specks.setAttribute('position',new T.BufferAttribute(seeds,3))
 const sparks=new T.Points(specks,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},
   vertexShader:`varying float hot;uniform float clock;void main(){
     float age=fract(clock*(.24+position.x*.22)+position.y*7.),a=position.z*40.;
     vec3 p=vec3(${x.toFixed(2)},${(y+1.2).toFixed(2)},${z.toFixed(2)})+vec3(cos(a)*(.5+age*1.6)+sin(age*9.+a)*.4*age,age*(6.+position.x*7.),sin(a)*(.5+age*1.6)+cos(age*8.+a)*.4*age);
     hot=(1.-age)*smoothstep(0.,.1,age)*(.6+.4*sin(clock*20.+a));vec4 q=viewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*q;gl_PointSize=clamp((.55+position.y*.5)*110./max(-q.z,1.),1.5,16.);}`,
   fragmentShader:`varying float hot;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(2.4,.9,.18)*smoothstep(1.,.2,d)*hot,1.);
     #include <colorspace_fragment>
   }`}))
 sparks.frustumCulled=false;sparks.renderOrder=6;scene.add(sparks)
 halos(scene,[[x,y+2.2,z]],{color:0xff8a36,size:17,strength:.3})
 // ---- Marshmallows on sticks, pushed into the lawn ------------------------------------
 const peeled=warm(wood,'stick',{power:.8})
 fire.sticks.forEach(([a,far,toast],i)=>{
   const X=x+cos(a)*far,Z=z+sin(a)*far,foot=[X,ground(X,Z)-.2,Z],tip=[x+cos(a)*r*.42,y+4.1+i*.25,z+sin(a)*r*.42]
   rod(peeled,foot,tip,.11,.07,8)
   const o=new T.Mesh(marshmallow(),warm(mat([0xfff3e2,0xe0a75c,0xf7dcae][toast],{roughness:.75}),'sweet'+toast));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(tip[0]-foot[0],tip[1]-foot[1],tip[2]-foot[2]).normalize());o.position.set(...tip);o.castShadow=true;scene.add(o)
 })
}
export function marshmallow(r=.56,h=.98){
 const points=[[0,0],[r*.78,0],[r*.95,h*.05],[r,h*.17],[r*.965,h*.5],[r,h*.83],[r*.95,h*.95],[r*.78,h],[0,h]].map(([u,v])=>new T.Vector2(u,v-h/2))
 return new T.LatheGeometry(new T.SplineCurve(points).getPoints(28).map(p=>new T.Vector2(max(0,p.x),p.y)),22)
}
// What lies ready beside it, light enough to be knocked about.
export function treats({add,mat,paint,box,RoundedBoxGeometry}){
 const sugar=[mat(0xfff6ea,{roughness:.8}),mat(0xffc3c4,{roughness:.8})],dark=mat(0x4a2413,{roughness:.35}),paper=mat(0x2c6f6a,{roughness:.55}),foil=mat(0xc9ccd4,{metalness:.8,roughness:.3})
 let biscuit,sleeve
 return {
   mallow({tint}){add(marshmallow(),sugar[tint],0,0,0)},
   cracker(){
     biscuit??=mat(0xffffff,{roughness:.85,map:paint(256,256,(c,w)=>{
       c.fillStyle='#c98b46';c.fillRect(0,0,w,w)
       for(let i=0;i<500;i++){c.fillStyle=i%2?'#a8692b55':'#e6b06a55';c.beginPath();c.arc(Math.random()*w,Math.random()*w,1+Math.random()*5,0,7);c.fill()}
       c.strokeStyle='#8f5722';c.lineWidth=6;c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,w);c.moveTo(0,w/2);c.lineTo(w,w/2);c.stroke()
       c.fillStyle='#7a4718';for(let i=0;i<6;i++)for(let j=0;j<6;j++){c.beginPath();c.arc((i+.5)*w/6,(j+.5)*w/6,5,0,7);c.fill()}
     })})
     add(new RoundedBoxGeometry(2.3,.2,2.3,2,.07),biscuit,0,0,0)
   },
   chocolate(){
     sleeve??=mat(0xffffff,{roughness:.55,map:paint(512,256,(c,w,h)=>{c.fillStyle='#2c6f6a';c.fillRect(0,0,w,h);c.fillStyle='#ffd24a';c.fillRect(0,18,w,10);c.fillRect(0,h-28,w,10);c.textAlign='center';c.fillStyle='#fff3da';c.font='800 92px B, sans-serif';c.fillText('MUDSLIDE',w/2,150,460);c.font='700 34px sans-serif';c.fillText('MILK CHOCOLATE',w/2,204,400)})})
     // Printed on top only, so that no lettering is squeezed onto the edges.
     add(new RoundedBoxGeometry(2.3,.3,1.56,2,.05),paper,.45,0,0);add(new T.PlaneGeometry(2.2,1.46),sleeve,.45,.156,0,-PI/2)
     add(new RoundedBoxGeometry(1.3,.24,1.44,1,.04),foil,-.98,0,0)
     for(let i=0;i<2;i++)for(let j=0;j<3;j++)add(new RoundedBoxGeometry(.44,.26,.42,1,.06),dark,-1.45-i*.47,.01,(j-1)*.46)
   }
 }
}
