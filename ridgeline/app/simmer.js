// The Kitchen's hob and sink at work: gas flames under the pans, soup that
// bubbles, a tap that drips and soap bubbles off the washing-up. Looks only.
import * as T from './node_modules/three/build/three.module.js'
import {hob,burners,tap,basin} from './offroad.js'
const {PI,sin,cos,min,max,floor,sqrt}=Math
// Rainbow skin of a soap bubble. For instanced spheres.
export const soapFilm=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 n,v;void main(){vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
 fragmentShader:'varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));vec3 tint=.62+.38*cos(6.28*(f*1.6+vec3(0.,.33,.67))+n.y*2.);float shine=pow(max(0.,dot(normalize(n),normalize(vec3(-.4,.8,.5)))),40.);gl_FragColor=vec4(mix(vec3(1.),tint,.75),.05+.55*f*f*f+shine);\n#include <colorspace_fragment>\n}'})
// The two burners with a pan on them, and the soup in the open one.
const lit=[burners[0],burners[3]],soup={x:41,z:-105.4,y:hob.top+2.05,r:3.92}
export function simmer({scene,mat,paint,rand,ground}){
 const time={value:0},m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),up=new T.Vector3(0,1,0)
 const crowd=(g,material,n)=>{const o=new T.InstancedMesh(g,material,n);o.frustumCulled=false;scene.add(o);return o}
 // ---- Gas ---------------------------------------------------------------------
 {
   const each=34,flame=new T.ConeGeometry(.17,1,9,5,true).translate(0,.5,0)
   const gas=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{time},
     vertexShader:`varying float h,edge;uniform float time;
      void main(){h=uv.y;float k=instanceMatrix[3].x*7.1+instanceMatrix[3].z*3.7;vec3 a=position;
       a.y*=.86+.1*sin(time*17.+k)+.07*sin(time*31.+k*2.3);a.x+=.05*h*h*sin(time*11.+k*1.7);a.z+=.05*h*h*sin(time*13.+k);
       vec4 e=modelViewMatrix*instanceMatrix*vec4(a,1.);vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);edge=abs(dot(n,normalize(e.xyz)));gl_Position=projectionMatrix*e;}`,
     fragmentShader:`varying float h,edge;void main(){vec3 c=mix(vec3(.10,.42,1.),vec3(.22,.2,.95),h)+vec3(.35,.6,.5)*pow(1.-h,5.);
      gl_FragColor=vec4(c*1.25,(1.-smoothstep(.35,1.,h))*(.25+.6*edge));
      #include <colorspace_fragment>
     }`})
   const flames=crowd(flame,gas,each*lit.length),out=new T.Vector3()
   lit.forEach(([x,z,r],j)=>{for(let i=0;i<each;i++){
     const a=(i+.5)/each*2*PI
     // They leave the ports sideways, then stand up.
     out.set(cos(a),.24,sin(a)).normalize()
     flames.setMatrixAt(j*each+i,m.compose(p.set(x+cos(a)*(r*.98),hob.y+.1,z+sin(a)*(r*.98)),q.setFromUnitVectors(up,out),s.set(1.15,1.9+.2*sin(i*2.6),1.15)))
   }})
   flames.renderOrder=2
   const halo=paint(128,128,(c,w,h)=>{
     c.clearRect(0,0,w,h);const g=c.createRadialGradient(64,64,20,64,64,63);g.addColorStop(0,'#2f7dff2a');g.addColorStop(.45,'#3f7dff44');g.addColorStop(1,'#2036ff00');c.fillStyle=g;c.fillRect(0,0,w,h)
   }),glow=new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
   for(const [x,z,r] of lit){const o=new T.Mesh(new T.PlaneGeometry(r*4.6,r*4.6).rotateX(-PI/2),glow);o.position.set(x,hob.y+.03,z);o.renderOrder=1;scene.add(o)}
 }
 // ---- Tomato soup --------------------------------------------------------------------
 const broth=paint(512,512,(c,w,h)=>{
   const g=c.createRadialGradient(256,256,40,256,256,256);g.addColorStop(0,'#d2521c');g.addColorStop(.8,'#b83c12');g.addColorStop(1,'#8a2a0c');c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<160;i++){c.strokeStyle=rand()<.5?'#f08a3c30':'#7a1f0826';c.lineWidth=2+rand()*9;c.beginPath();c.arc(256+rand()*90-45,256+rand()*90-45,20+rand()*230,rand()*7,rand()*7);c.stroke()}
   // Oil and herbs.
   for(let i=0;i<120;i++){const x=rand()*w,y=rand()*h,r=2+rand()*8;c.fillStyle='#ffb14a3a';c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle='#ffd58a55';c.lineWidth=1;c.stroke()}
   for(let i=0;i<150;i++){c.save();c.translate(rand()*w,rand()*h);c.rotate(rand()*7);c.fillStyle=['#2f5a1e','#47752a','#1f4216'][i%3];c.beginPath();c.ellipse(0,0,2+rand()*6,1+rand()*2.4,0,0,7);c.fill();c.restore()}
 })
 const liquid=mat(0xffffff,{map:broth,roughness:.16}),pool=new T.Mesh(new T.CircleGeometry(soup.r,56).rotateX(-PI/2),liquid)
 pool.position.set(soup.x,soup.y,soup.z);pool.receiveShadow=true;scene.add(pool)
 const N=30,blisters=crowd(new T.SphereGeometry(1,14,7,0,2*PI,0,PI/2),mat(0xc9501c,{roughness:.12}),N)
 // ---- Tap ------------------------------------------------------------------------------
 const wet=mat(0xdff2f8,{roughness:.04,metalness:.1,transparent:true,opacity:.72}),bead=new T.LatheGeometry([[0,-.16],[.09,-.14],[.15,-.05],[.14,.05],[.08,.16],[.03,.25],[0,.3]].map(v=>new T.Vector2(...v)),14)
 const drop=new T.Mesh(bead,wet),splash=crowd(new T.SphereGeometry(.05,6,5),wet,9),rings=[0,1].map(()=>{const o=new T.Mesh(new T.RingGeometry(.86,1,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xf2fbff,transparent:true,opacity:0,depthWrite:false}));o.renderOrder=3;scene.add(o);return o})
 scene.add(drop)
 const spout=[tap.x,9.1,tap.z+6.2],G=26,EVERY=2.7,HANG=1.5
 let beat=-1,floorY=0
 // ---- Soap bubbles -----------------------------------------------------------------------
 const B=26,bubbles=crowd(new T.SphereGeometry(1,16,12),soapFilm(),B);bubbles.renderOrder=4
 const seeds=Array.from({length:B},(_,i)=>[basin.x+(rand()-.5)*(basin.w-6),basin.z+(rand()-.5)*(basin.d-6),.12+.4*rand()**2,i*1.7])
 q.identity()
 return t=>{
   time.value=t%1000
   for(let i=0;i<N;i++){
     // Each blister swells, bursts, and the next one comes up elsewhere.
     const clock=t*(.9+.5*((i*.37)%1))+i*.618,n=floor(clock),f=clock-n,a=(n*2.4+i*1.9)%(2*PI),r=soup.r*.86*sqrt((n*.618+i*.29)%1),size=(.1+.26*((n*.41+i*.7)%1))*min(1,f*1.5)*(f>.92?0:1)+1e-4
     blisters.setMatrixAt(i,m.compose(p.set(soup.x+r*cos(a),soup.y-.03,soup.z+r*sin(a)),q,s.set(size,size*.75,size)))
   }
   blisters.instanceMatrix.needsUpdate=true
   const k=floor(t/EVERY),u=t-k*EVERY
   if(k!==beat){beat=k;floorY=ground(spout[0],spout[2])}
   const fall=sqrt(2*max(.1,spout[1]-floorY)/G),f=u-HANG
   drop.position.set(...spout)
   if(f<0){const g=min(1,u/HANG);drop.scale.set(g,g*(.7+.5*g**4),g);drop.position.y-=.12*g}
   else if(f<fall){drop.scale.set(.9,1.15,.9);drop.position.y-=.12+.5*G*f*f}
   else drop.scale.setScalar(1e-4)
   const w=(f-fall)/.7
   rings.forEach((o,i)=>{const v=w-i*.22,on=v>0&&v<1;o.position.set(spout[0],floorY+.03,spout[2]);o.scale.setScalar(on?.1+1.1*v:1e-4);o.material.opacity=on?.55*(1-v)**1.5:0})
   for(let i=0;i<9;i++){
     const v=w*2.1,a=i*2.4+k,on=v>0&&v<1,d=(.3+.45*((i*.618)%1))*v
     splash.setMatrixAt(i,m.compose(p.set(spout[0]+cos(a)*d,floorY+.05+(1.6+(i%3)*.7)*v*(1-v),spout[2]+sin(a)*d),q,s.setScalar(on?1-.5*v:1e-4)))
   }
   splash.instanceMatrix.needsUpdate=true
   seeds.forEach(([x,z,r,h],i)=>{
     const f=(t*.05+i*.273)%1,grow=min(1,f*8)*(f>.985?0:1)
     bubbles.setMatrixAt(i,m.compose(p.set(x+1.4*sin(t*.5+h)+2.4*f*sin(h*3),basin.water+.3+f*17,z+1.4*cos(t*.43+h)+2.4*f*cos(h*2)),q,s.setScalar(max(1e-4,r*grow*(1+.03*sin(t*5+h))))))
   })
   bubbles.instanceMatrix.needsUpdate=true
 }
}
