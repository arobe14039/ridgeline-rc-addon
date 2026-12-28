// Homemade and hung out: washing on a line, paper windmills and chalk on the
// patio. Everything here moves with the garden's breeze or lies flat.
import * as T from './node_modules/three/build/three.module.js'
import {mergeGeometries} from './node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import {breeze} from './scans.js'
const {sin,cos,PI,max,min}=Math

// ---- Washing -------------------------------------------------------------------------
// One picture holds every piece, side by side: x, width and what is on it.
const reds='#c8402f',blues='#2f6f8f',cream='#f3e6cb',gold='#eab03a'
const pieces=[
 {w:9,h:17,draw(c,w,h){c.fillStyle=cream;c.fillRect(0,0,w,h);c.fillStyle=blues;for(const y of [.07,.13,.16,.8,.83,.89])c.fillRect(0,y*h,w,h*(y===.07||y===.89?.045:.016));hem(c,w,h)}},
 {w:10,h:12,shirt:true,draw(c,w,h){tee(c,w,h,'#d9622b');c.fillStyle=cream;c.font=`800 ${h*.36}px B, sans-serif`;c.textAlign='center';c.fillText('08',w/2,h*.7)}},
 {w:4,h:6,sock:true,draw(c,w,h){sock(c,w,h,gold,reds)}},
 {w:4,h:6,sock:true,draw(c,w,h){sock(c,w,h,gold,reds)}},
 {w:12,h:14,draw(c,w,h){c.fillStyle='#3f8a7c';c.fillRect(0,0,w,h);const n=4;for(let i=0;i<n;i++)for(let j=0;j<5;j++){c.fillStyle='#f3e6cb';c.beginPath();c.arc((i+.5+(j%2)*.5-.25)*w/n,(j+.5)*h/5,w*.05,0,7);c.fill()}hem(c,w,h)}},
 {w:9,h:11,shirt:true,draw(c,w,h){tee(c,w,h,cream);c.save();c.beginPath();c.rect(w*.22,h*.3,w*.56,h*.68);c.clip();c.fillStyle=reds;for(let y=.34;y<1;y+=.13)c.fillRect(0,y*h,w,h*.06);c.restore()}},
 {w:10,h:15,draw(c,w,h){c.fillStyle='#f6efe0';c.fillRect(0,0,w,h);c.fillStyle='#26292e';for(let i=0;i<6;i++)for(let j=0;j<9;j++)if((i+j)%2)c.fillRect(i*w/6,j*h/9,w/6+1,h/9+1);hem(c,w,h)}},
 {w:4,h:6,sock:true,draw(c,w,h){sock(c,w,h,'#4c78a8',cream)}},
 {w:9,h:16,draw(c,w,h){c.fillStyle=gold;c.fillRect(0,0,w,h);c.fillStyle='#d9862b';for(let i=0;i<9;i++)c.fillRect(i*w/9,0,w/22,h);hem(c,w,h)}}
]
const hem=(c,w,h)=>{c.strokeStyle='#0000002a';c.lineWidth=2;for(const d of [5,h-9])c.strokeRect(-9,d,w+18,h);c.setLineDash([5,4]);c.strokeStyle='#ffffff66';c.beginPath();c.moveTo(0,h-5);c.lineTo(w,h-5);c.stroke();c.setLineDash([])}
// Pegged by the hem, so shirts hang upside down.
function tee(c,w,h,color){
 c.translate(w,h);c.rotate(PI)
 const p=new Path2D();p.moveTo(w*.34,h*.02);p.quadraticCurveTo(w*.5,h*.15,w*.66,h*.02);p.lineTo(w*.8,h*.06);p.lineTo(w*.995,h*.34);p.lineTo(w*.83,h*.44);p.lineTo(w*.77,h*.34);p.lineTo(w*.78,h);p.lineTo(w*.22,h);p.lineTo(w*.23,h*.34);p.lineTo(w*.17,h*.44);p.lineTo(w*.005,h*.34);p.lineTo(w*.2,h*.06);p.closePath()
 c.fillStyle=color;c.fill(p);c.save();c.clip(p);c.strokeStyle='#00000030';c.lineWidth=3;c.beginPath();c.moveTo(w*.23,h*.36);c.quadraticCurveTo(w*.18,h*.2,w*.22,h*.05);c.moveTo(w*.77,h*.36);c.quadraticCurveTo(w*.82,h*.2,w*.78,h*.05);c.moveTo(0,h*.965);c.lineTo(w,h*.965);c.stroke()
 c.lineWidth=5;c.beginPath();c.moveTo(w*.33,h*.02);c.quadraticCurveTo(w*.5,h*.17,w*.67,h*.02);c.stroke();c.restore()
}
function sock(c,w,h,color,trim){
 const p=new Path2D();p.moveTo(w*.22,0);p.lineTo(w*.66,0);p.lineTo(w*.66,h*.55);p.quadraticCurveTo(w*.68,h*.66,w*.86,h*.76);p.quadraticCurveTo(w*1.03,h*.9,w*.82,h*.98);p.quadraticCurveTo(w*.7,h*1.01,w*.55,h*.93);p.lineTo(w*.3,h*.78);p.quadraticCurveTo(w*.2,h*.7,w*.22,h*.55);p.closePath()
 c.fillStyle=color;c.fill(p);c.save();c.clip(p);c.fillStyle=trim;c.fillRect(0,0,w,h*.07);c.fillRect(0,h*.12,w,h*.035);c.beginPath();c.arc(w*.88,h*.93,w*.26,0,7);c.arc(w*.2,h*.72,w*.17,0,7);c.fill();c.restore()
}
// Hangs the line from a to b. Returns nothing: the shader moves the cloth.
export function washing({scene,paint,mat,peg,a,b,sag=3}){
 const along=new T.Vector3(b[0]-a[0],0,b[2]-a[2]),long=along.length();along.normalize()
 const out=new T.Vector3(-along.z,0,along.x),lineAt=u=>a[1]+(b[1]-a[1])*u/long-4*sag*(u/long)*(1-u/long)
 const PX=28,wide=pieces.reduce((n,p)=>n+p.w,0)*PX+pieces.length*4,tall=17*PX
 const map=paint(1024,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.scale(w/wide,h/tall);let x=2;for(const p of pieces){c.save();c.translate(x,0);p.draw(c,p.w*PX,p.h*PX);c.restore();p.x=x;x+=p.w*PX+4}})
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 const sheets=[],pegs=[],full=pieces.reduce((n,p)=>n+p.w,0),room=(long-8-full)/pieces.length;let u=4+room/2
 pieces.forEach((p,k)=>{
   const turned=p.w,g=new T.PlaneGeometry(turned,p.h,14,12),at=g.attributes.position,uv=g.attributes.uv,hang=new Float32Array(at.count)
   for(let i=0;i<at.count;i++){
     const s=uv.getX(i),v=1-uv.getY(i),U=u+s*p.w,drop=v*p.h
     // It dips between the pegs, and folds run down from them.
     const slack=.35*sin(s*PI)**2*(1-v*.5),fold=.42*min(1,.25+v)*sin(s*PI*(p.sock?1:3.4)+k*1.7)+.2*v*sin(s*17+k)
     at.setXYZ(i,a[0]+along.x*U+out.x*fold,lineAt(U)-drop-slack,a[2]+along.z*U+out.z*fold)
     hang[i]=drop;uv.setXY(i,(p.x+1+s*(p.w*PX-2))/wide,1-(v*(p.h*PX-3)+1)/tall)
   }
   g.computeVertexNormals();g.setAttribute('hang',new T.BufferAttribute(hang,1));sheets.push(g)
   for(const s of p.sock?[.45]:p.w>9.5?[.24,.5,.76]:[.26,.74]){const U=u+s*p.w;pegs.push(new T.BoxGeometry(.26,1.5,.5).rotateY(-Math.atan2(along.z,along.x)).translate(a[0]+along.x*U,lineAt(U)+.1,a[2]+along.z*U))}
   u+=p.w+room
 })
 const cloth=mat(0xffffff,{map,alphaTest:.5,side:T.DoubleSide,roughness:.95,envMapIntensity:.6})
 cloth.onBeforeCompile=s=>{
   s.uniforms.breeze=breeze
   s.vertexShader='uniform float breeze;attribute float hang;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float along=dot(position.xz,vec2(${along.x.toFixed(4)},${along.z.toFixed(4)})),gust=.55+.45*sin(breeze*.43+along*.02);
    transformed.xz+=vec2(${out.x.toFixed(4)},${out.z.toFixed(4)})*gust*hang*(.11+.1*sin(breeze*1.3+along*.13)+.035*sin(breeze*3.6+along*.9-hang*.35));
    transformed.y+=gust*hang*.018*(1.+sin(breeze*1.3+along*.13));`)
   // Low sun shines through thin cotton.
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.2,.14,.09);')
 }
 cloth.customProgramCacheKey=()=>'washing'
 const curve=new class extends T.Curve{getPoint(t,p=new T.Vector3()){return p.set(a[0]+(b[0]-a[0])*t,lineAt(t*long),a[2]+(b[2]-a[2])*t)}}
 const sheet=new T.Mesh(mergeGeometries(sheets),cloth),line=new T.Mesh(new T.TubeGeometry(curve,40,.13,6),mat(0xe9e2d2,{roughness:.8})),clips=new T.Mesh(mergeGeometries(pegs),peg)
 for(const o of [sheet,line,clips]){o.castShadow=o.receiveShadow=true;scene.add(o)}
}

// ---- Paper windmills -----------------------------------------------------------------
// Four corners of a square sheet, each curled back to the pin.
function sails(tones){
 const xyz=[],rgb=[],ix=[],N=10,M=12,R=2.6
 for(let k=0;k<4;k++){
   const a=k*PI/2,front=new T.Color(tones[2]),back=new T.Color(tones[k%2]),base=xyz.length/3
   for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
     const u=i/N,v=j/M,r=.3*R*u,f=max(0,v-.3)/.7*PI*1.12,x=R*u,y=v<.3?-R*.42*u*(1-v/.3):r*sin(f),z=v<.3?0:r*(1-cos(f))
     xyz.push(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z+.1);(v<.34?front:back).toArray(rgb,rgb.length)
     if(i<N&&j<M){const p=base+i*(M+1)+j,q=p+M+1;ix.push(p,q,p+1,q,q+1,p+1)}
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals()
 return g
}
// places: [x, y, z, heading]. Call the result with the time.
export function windmills({scene,mat,rod,stick,places,tall=9}){
 const paper=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.8}),brass=mat(0xe8b040,{metalness:.6,roughness:.35})
 const palettes=[[0xd9502f,0xf0b43c,0xf6eedb],[0x2f7f8f,0x5fb8a8,0xf6eedb],[0xe39a26,0xc8402f,0xf6eedb]],t=new T.Object3D()
 const sets=palettes.map((tones,k)=>{
   const own=places.filter((_,i)=>i%3===k),wheel=new T.InstancedMesh(sails(tones),paper,own.length)
   wheel.castShadow=true;wheel.frustumCulled=false;if(own.length)scene.add(wheel);return [wheel,own]
 })
 const pins=new T.InstancedMesh(new T.SphereGeometry(.24,12,10),brass,places.length)
 places.forEach(([x,y,z,a],i)=>{
   rod(stick,[x,y-1,z],[x,y+tall,z],.17,.14,10);t.position.set(x+sin(a)*.85,y+tall-.4,z+cos(a)*.85);t.rotation.set(0,0,0);t.updateMatrix();pins.setMatrixAt(i,t.matrix)
 })
 scene.add(pins);t.rotation.order='YXZ'
 return time=>{
   for(const [wheel,own] of sets){
     own.forEach(([x,y,z,a],i)=>{t.position.set(x+sin(a)*.25,y+tall-.4,z+cos(a)*.25);t.rotation.set(0,a,-(time*2.6+2.2*sin(time*.37+x*.05)+i*1.3));t.updateMatrix();wheel.setMatrixAt(i,t.matrix)})
     wheel.instanceMatrix.needsUpdate=true
   }
 }
}

// ---- Chalk ---------------------------------------------------------------------------
// What children leave on the slabs. w and d in units, drawn at 30 pixels each. Meant to be read from the lawn, where +z is up.
export function chalk({scene,paint,mat,rand,x,y,z,w,d}){
 const map=paint(2048,1024,(c,W,H)=>{
   c.clearRect(0,0,W,H);c.scale(W/w,H/d);c.lineCap=c.lineJoin='round'
   // A stick of chalk skips over the grain, so each line is many faint ones.
   const line=(color,points,wide=.5)=>{for(let n=0;n<9;n++){c.strokeStyle=color;c.globalAlpha=.4+rand()*.3;c.lineWidth=wide*(.16+rand()*.36);const j=()=>(rand()-.5)*wide*.7;c.beginPath();points.forEach(([px,py],i)=>i?c.lineTo(px+j(),py+j()):c.moveTo(px+j(),py+j()));c.stroke()}c.globalAlpha=1}
   const ring=(color,px,py,r,wide,from=0,to=PI*2)=>line(color,Array.from({length:25},(_,i)=>{const a=from+(to-from)*i/24;return [px+cos(a)*r,py+sin(a)*r]}),wide)
   const text=(color,s,px,py,size,turn=0)=>{c.save();c.translate(px,py);c.rotate(turn);c.font=`800 ${size}px B, sans-serif`;c.textAlign='center';c.lineWidth=.16;c.strokeStyle=c.fillStyle=color;c.globalAlpha=.55;c.fillText(s,0,0);c.globalAlpha=.8;for(let n=0;n<3;n++)c.strokeText(s,(rand()-.5)*.14,(rand()-.5)*.14);c.restore()}
   const [white,pink,blue,yellow,green]=['#fffaf0','#ff9db0','#8fd0ff','#ffd95a','#a8e08a']
   // The road out: two edges, dashes and arrows down to the lawn.
   for(const s of [-1,1])line(white,Array.from({length:14},(_,i)=>[34+s*4+1.2*sin(i*.5),23+i*.85]),.6)
   for(const v of [24,28,32]){const m=34+1.2*sin((v-23)/.85*.5);line(yellow,[[m,v-1],[m,v+1.6]],.6);line(yellow,[[m-1.2,v+.5],[m,v+1.8],[m+1.2,v+.5]],.6)}
   // Parking bays.
   for(let i=0;i<4;i++)line(blue,[[44+i*5,23.2],[44+i*5,31]],.5);line(blue,[[44,23.2],[59,23.2]],.5)
   for(const [i,s] of ['1','2','3'].entries())text(blue,s,46.5+i*5,29.4,3.6)
   text(white,'PIT',51.5,22.3,3.8,-.05)
   // Hopscotch.
   for(const [i,[u,v]] of [[0,0],[1,0],[2,-.5],[2,.5],[3,0],[4,-.5],[4,.5],[5,0]].entries()){const q=3,X=9+u*q,Y=27+v*q;line(i%2?pink:yellow,[[X,Y],[X+q,Y],[X+q,Y+q],[X,Y+q],[X,Y]],.42);text(white,String(i+1),X+q/2,Y+q*.72,2)}
   // A sun, a truck and some flowers.
   ring(yellow,49,10,2.2,.6);for(let i=0;i<10;i++){const a=i*PI/5+.1;line(yellow,[[49+cos(a)*3,10+sin(a)*3],[49+cos(a)*4.3,10+sin(a)*4.3]],.5)}
   {const X=23,Y=10.5;line(green,[[X-6,Y+2],[X-6,Y-1],[X-3,Y-1.3],[X-2,Y-4],[X+2.2,Y-4],[X+2.6,Y-1.2],[X+5.6,Y-1],[X+5.6,Y+2],[X-6,Y+2]],.6);line(green,[[X-1.6,Y-1.2],[X-1.1,Y-3],[X+1.4,Y-3],[X+1.6,Y-1.2]],.36);for(const s of [-3.5,3.3]){ring(white,X+s,Y+2.4,1.7,.7);ring(white,X+s,Y+2.4,.6,.4)}line(pink,[[X-3.2,Y-1.6],[X-4.6,Y-6]],.3)}
   for(const [X,Y,k] of [[4,23,pink],[61,11,blue],[64.5,22,pink]]){for(let i=0;i<5;i++)ring(k,X+cos(i*1.257)*.95,Y+sin(i*1.257)*.95,.7,.4);ring(yellow,X,Y,.4,.5);line(green,[[X,Y+1.6],[X+.2,Y+4]],.4)}
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=8
 const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-PI/2).rotateY(PI).translate(x,y,z),mat(0xffffff,{map,transparent:true,depthWrite:false,roughness:1,envMapIntensity:.4,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
 o.receiveShadow=true;scene.add(o)
}
