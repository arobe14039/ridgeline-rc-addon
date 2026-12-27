// Golden hour in the garden: the painted sky, the low sun, string lights and
// lantern glow. Every course in the garden calls this, so they match.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {follow} from './lighting.js'
const {cos,sin,PI,max,min}=Math

// Sky, haze, sun and shade for a scene. Call the result with the car's place
// every frame, so that the shadows follow it.
export function evening(scene){
 // The painting covers straight up to 45 degrees down, on a dome round the
 // camera. Its glow is where the sun is. See tools/draw-sky.py. Plain blue
 // until the picture is here.
 scene.background=new T.Color(0x86a9d8)
 const g=new T.PlaneGeometry(1,1,72,25),at=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<at.count;i++){
   const row=Math.floor(i/73),a=(uv.getX(i)-.5)*PI*2,up=row>24?-PI/2:PI*(.5-row/24*.75)
   at.setXYZ(i,100*cos(up)*cos(a),100*sin(up),100*cos(up)*sin(a));uv.setY(i,max(0,1-row/24))
 }
 const paper=new T.MeshBasicMaterial({side:T.DoubleSide,depthWrite:false,fog:false}),dome=new T.Mesh(g,paper)
 const source=globalThis.boot.texture('photo-sky.webp'),sky=new T.Texture(source)
 sky.colorSpace=T.SRGBColorSpace;sky.anisotropy=8
 dome.visible=false;dome.frustumCulled=false;dome.renderOrder=-2
 const show=()=>{sky.needsUpdate=true;paper.map=sky;dome.visible=true}
 if(source.complete&&source.naturalWidth)show();else source.addEventListener('load',show,{once:true})
 dome.onBeforeRender=(gl,s,camera)=>dome.matrixWorld.setPosition(camera.matrixWorld.elements[12],camera.matrixWorld.elements[13],camera.matrixWorld.elements[14])
 scene.add(dome)
 scene.fog=new T.FogExp2(0xd9c3bb,.0011)
 scene.environmentIntensity=.55
 scene.userData.studio={sky:0x8f9fe0,ground:0x5a4a34,ambient:1,panels:[[-2.53,.6,3.4,3,0xffd08a,46],[.8,1.1,9,5,0xc9d2ff,2.2]]}
 const sun=new T.DirectionalLight(0xffc27a,5.4)
 sun.castShadow=true;sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-30,top:30,near:.5,far:130})
 sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;sun.shadow.radius=2
 // Cool violet from the open sky against the warm sun.
 scene.add(sun,sun.target,new T.HemisphereLight(0xaeb4ff,0x9a7a5c,1.25))
 return (x,z)=>follow(sun,x,z,-29,29,-20)
}

// ---- Lamps ---------------------------------------------------------------------------
// Soft light in the air round a lamp: one flat disc each that faces the camera.
export function halos(scene,places,{color=0xffb858,size=5,strength=.5}={}){
 const g=new T.PlaneGeometry(1,1),m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{color:{value:new T.Color(color).multiplyScalar(strength)}},
   vertexShader:`varying vec2 spot;void main(){
     spot=uv*2.-1.;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);
     p.xy+=position.xy*s;p.z+=min(s*.2,-p.z*.5);gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec2 spot;uniform vec3 color;void main(){float r=min(1.,length(spot));gl_FragColor=vec4(color*pow(1.-r,2.6),1.);
     #include <colorspace_fragment>
   }`})
 const all=new T.InstancedMesh(g,m,places.length),t=new T.Matrix4()
 places.forEach(([x,y,z,s=1],i)=>all.setMatrixAt(i,t.makeScale(size*s,size*s,size*s).setPosition(x,y,z)))
 all.frustumCulled=false;all.renderOrder=3;scene.add(all)
 return all
}
// String lights: a sagging cable through the points with a bulb every `gap`.
export function festoon(scene,runs,{sag=.09,gap=5.2,bulb=.62,glow=6}={}){
 const cable=[],spots=[],P=new T.Vector3()
 for(const run of runs)for(let i=1;i<run.length;i++){
   const a=new T.Vector3(...run[i-1]),b=new T.Vector3(...run[i]),long=a.distanceTo(b),drop=long*sag
   const curve=new class extends T.Curve{getPoint(t,out=new T.Vector3()){out.lerpVectors(a,b,t);out.y-=4*drop*t*(1-t);return out}}
   cable.push(new T.TubeGeometry(curve,max(6,Math.round(long/3)),.09,5))
   const n=max(1,Math.round(long/gap));for(let k=0;k<n;k++){curve.getPoint((k+.5)/n,P);spots.push([P.x,P.y-.3,P.z])}
 }
 const wire=new T.Mesh(mergeGeometries(cable),new T.MeshStandardMaterial({color:0x2b2420,roughness:.8})),t=new T.Matrix4()
 const cap=new T.InstancedMesh(new T.CylinderGeometry(.24,.3,.62,10),wire.material,spots.length)
 const lamp=new T.InstancedMesh(new T.LatheGeometry([[0,-1.9],[.42,-1.78],[.82,-1.35],[.94,-.9],[.78,-.4],[.42,0]].map(p=>new T.Vector2(...p)),14),new T.MeshBasicMaterial({color:new T.Color(0xffc266).multiplyScalar(3.2)}),spots.length)
 spots.forEach(([x,y,z],i)=>{cap.setMatrixAt(i,t.makeTranslation(x,y,z));lamp.setMatrixAt(i,t.makeScale(bulb,bulb,bulb).setPosition(x,y-.28,z))})
 scene.add(wire,cap,lamp);halos(scene,spots.map(([x,y,z])=>[x,y-.8,z]),{size:glow})
 return spots
}
