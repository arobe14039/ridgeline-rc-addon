// Image-based lighting. Rooms reflect a photographed kitchen with HDR windows
// and softboxes so toy paint, chrome and varnish pick up shaped highlights.
import * as T from './node_modules/three/build/three.module.js'
const generators=new WeakMap()
export function bake(gl,scene,far=100,previous=null){
 if(!generators.has(gl))generators.set(gl,new T.PMREMGenerator(gl))
 const result=generators.get(gl).fromScene(scene,.012,.1,far)
 previous?.dispose()
 return result
}
// panels: [azimuth, elevation, width, height, color, intensity] on a 10 unit sphere.
export function studio({pano=null,sky=0x9fb4c8,ground=0x5b4634,ambient=1,panels=[]}){
 const scene=new T.Scene()
 const dome=new T.Mesh(new T.SphereGeometry(20,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
   uniforms:{photo:{value:pano},hasPhoto:{value:pano?1:0},sky:{value:new T.Color(sky)},ground:{value:new T.Color(ground)},ambient:{value:ambient}},
   vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;uniform sampler2D photo;uniform float hasPhoto,ambient;uniform vec3 sky,ground;
   void main(){
     vec3 d=normalize(dir),c=mix(ground,sky,smoothstep(-.25,.35,d.y));
     if(hasPhoto>.5){
       c=texture2D(photo,vec2(atan(d.z,d.x)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5)).rgb;
       // The photo clips at white. Give its windows back some of their energy.
       c*=1.+5.*smoothstep(.72,1.,dot(c,vec3(.3333)));
     }
     gl_FragColor=vec4(c*ambient,1.);
   }`}))
 scene.add(dome)
 for(const [azimuth,elevation,w,h,color,intensity] of panels){
   const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),side:T.DoubleSide}))
   panel.position.setFromSphericalCoords(10,Math.PI/2-elevation,azimuth);panel.lookAt(0,0,0);scene.add(panel)
 }
 return scene
}
// Scenes describe their reflections in userData.studio. Baked once per course.
export function light(gl,scene){
 const spec=scene.userData.studio
 if(!spec)return
 const image=spec.pano?.image
 if(image&&!(image.complete&&image.naturalWidth)){
   if(!spec.waiting){spec.waiting=true;image.addEventListener('load',()=>{if(scene.userData.studio)light(gl,scene)},{once:true})}
   return
 }
 delete scene.userData.studio
 scene.userData.lit=spec
 const room=studio(spec)
 const target=bake(gl,room)
 scene.userData.baked=target;scene.environment=target.texture
 room.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 // A panorama that is not also the view is done with. relight() sends it again.
 if(scene.background!==spec.pano)spec.pano?.dispose()
}
// A lost graphics context takes baked reflections with it, and with them all the
// light in the shadows. Everything else is uploaded again by three.js.
export function relight(gl,scenes){
 generators.delete(gl)
 for(const scene of scenes){
   const data=scene.userData
   if(!data.lit)continue
   data.studio=data.lit
   light(gl,scene)
 }
}
// Move a shadow camera with the player in whole texels so edges never crawl.
const right=new T.Vector3(),up=new T.Vector3(),back=new T.Vector3(),center=new T.Vector3()
export function follow(sun,x,z,dx,dy,dz,y=0){
 const texel=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x
 back.set(dx,dy,dz).normalize();right.set(0,1,0).cross(back).normalize();up.crossVectors(back,right)
 center.set(x,y,z)
 const a=center.dot(right),b=center.dot(up)
 center.addScaledVector(right,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b)
 sun.target.position.copy(center)
 sun.position.set(dx,dy,dz).add(center)
}
// Off-screen window frames that only exist for the shadow map. They break flat
// room light into sunlit panes across the course. `wall`: width of the shade
// between two windows.
export function windows(scene,{width,depth,height,x=0,z=0,pane=[17,23],wall=0}){
 const matrices=[],o=new T.Object3D()
 const bar=(u,v,w,d)=>{o.position.set(x+u,height,z+v);o.scale.set(w,.2,d);o.updateMatrix();matrices.push(o.matrix.clone())}
 for(let u=-width/2,i=0;u<=width/2;u+=pane[0]/2,i++)bar(u,0,i%2?.4:1.9,depth)
 for(let v=-depth/2,i=0;v<=depth/2;v+=pane[1]/3,i++)bar(0,v,width,i%3?.4:wall&&i%6===3?wall:2.2)
 const frames=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),matrices.length)
 matrices.forEach((m,i)=>frames.setMatrixAt(i,m))
 frames.castShadow=true;scene.add(frames)
}
