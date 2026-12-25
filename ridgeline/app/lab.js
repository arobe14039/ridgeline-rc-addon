import {follow} from './lighting.js'
import {grain} from './surface.js'
import * as T from './node_modules/three/build/three.module.js'

const slopes=[15,25,35],clamp=n=>Math.min(1,Math.max(0,n))
export const stations=[
 ...slopes.map((a,i)=>[a+'°',-45+13*i,-4,'Grade']),
 ['Cross steps',-6,-4,'Articulation'],['Brake',8,30,'Stop at zero'],
 ['Launch',24,3,'Air trim'],['Skidpad',45,30,'R13']
]
export function labHeight(x,z){
 const d=-z-10
 if(d<=0||d>=44)return 0
 for(let i=0;i<6;i++){
   const dx=x-stations[i][1],edge=clamp((6-Math.abs(dx))/2)
   if(!edge)continue
   if(i<3)return edge*Math.min(d,14,44-d)*Math.tan(slopes[i]*Math.PI/180)
   if(i===3){
     let h=0
     for(let j=0;j<6;j++)h+=(.09+.025*j)*clamp((d-2-j*4+dx*(j%2?.3:-.3))/.36)
     return edge*h*clamp((44-d)/10)
   }
   if(i===5)return edge*(d<8?d*d/42:d<11?(64/42)*(11-d)/3:0)
 }
 return 0
}
labHeight.grip=()=>1
export function buildLab(){
 const scene=new T.Scene()
 scene.background=new T.Color(0x8fb4cc)
 scene.fog=new T.FogExp2(0x8fb4cc,.007)
 scene.userData.studio={sky:0x7fa9c8,ground:0x2c333b,ambient:.9,panels:[[2.5,.9,5,5,0xffe3bd,16],[-.5,1.1,2,10,0xd8ecff,8]]}
 const key=new T.DirectionalLight(0xffdcae,4.4)
 key.castShadow=true;key.shadow.mapSize.set(4096,4096)
 Object.assign(key.shadow.camera,{left:-28,right:28,bottom:-28,top:28,near:.5,far:120})
 key.shadow.bias=-.0002;key.shadow.normalBias=.04
 scene.add(key,key.target,new T.HemisphereLight(0xeaffff,0x94847a,.3))
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2048
 const c=canvas.getContext('2d')
 c.scale(16,16);c.translate(64,64)
 const paint=(color,x,z,w,h)=>{c.fillStyle=color;c.fillRect(x,z,w,h)}
 const ice='#d2e7ed',gold='#ffae35',mint='#55ded7'
 paint('#354452',-64,-64,128,128)
 for(let i=-64;i<64;i+=4){
   paint('#425563',i,-64,.06,128);paint('#425563',-64,i,128,.06)
 }
 const label=(text,x,z,size,color)=>{
   c.textAlign='center';c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.fillText(text,x,z,10)
 }
 for(const [i,[name,x]] of stations.slice(0,6).entries()){
   const accent=i<4?gold:mint
   paint('#25313b',x-4,-54,8,i===4?88:52)
   for(const side of [-4,4])paint(accent,x+side,-54,.13,i===4?88:52)
   for(let j=0;j<=40;j+=5){
     paint(i===4&&j===0?gold:ice,x-4,-10-j,8,j===0?.36:.07)
     if(i===4)label(String(j),x-3,-10.4-j,.95,ice)
   }
   label(name.toUpperCase(),x,-6,1.65,accent)
   label('0'+(i+1),x,-2.6,2.6,ice)
 }
 for(const r of [10,13,16]){
   c.strokeStyle=r===13?gold:ice;c.lineWidth=.14
   c.setLineDash(r===13?[1,1]:[])
   c.beginPath();c.arc(32,30,r,0,Math.PI*2);c.stroke()
 }
 label('R / 13',32,31,3,ice)
 c.fillStyle=ice;c.fillText('RIDGELINE   /   TEST DIVISION',-26,22)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const geo=new T.PlaneGeometry(128,128,512,512).rotateX(-Math.PI/2)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,labHeight(p.getX(i),p.getZ(i)))
 geo.computeVertexNormals()
 const floor=new T.Mesh(geo,grain(new T.MeshStandardMaterial({map,roughness:.78}),{scale:2.6,tone:.34,bump:.03,gloss:.4}))
 floor.receiveShadow=true;scene.add(floor)
 const barrier=new T.InstancedMesh(new T.BoxGeometry(4,1.4,.6),new T.MeshStandardMaterial({roughness:.4}),128)
 barrier.castShadow=barrier.receiveShadow=true
 const o=new T.Object3D()
 for(let i=0;i<128;i++){
   o.rotation.y=Math.floor(i/32)*Math.PI/2
   o.position.set(i%32*4-62,.7,63).applyEuler(o.rotation)
   o.updateMatrix();barrier.setMatrixAt(i,o.matrix)
   barrier.setColorAt(i,new T.Color(i%2?0xe2eff5:0xff8314))
 }
 scene.add(barrier)
 return {scene,items:[],loose:[],solid:labHeight,height:labHeight,update(dt,x=0,z=0){follow(key,x,z,20,34,-15,56/4096)}}
}

// 180 Hz contact detection, 20 Hz samples, last 90 seconds per attempt.
export class Recorder {
 constructor(){this.reset()}
 reset(){this.rows=[];this.tick=this.air=this.rebound=this.window=0}
 step(s){
   if(!s.wheels.some(w=>w.load))this.air++
   else{
     if(this.air>=18){this.window=72;this.rebound=0}
     this.air=0
   }
   if(this.window>0){this.window--;this.rebound=Math.max(this.rebound,s.v.y)}
   if(++this.tick%9)return
   const {x,y,z,w}=s.q
   const roll=Math.asin(Math.min(1,Math.max(-1,2*(w*z+x*y))))*180/Math.PI
   const row={seconds:this.tick/180,speed:s.v.length(),roll,rebound:this.rebound,
     wheels:s.wheels.map(t=>({newtons:t.load*s.model.mass,slip:t.slip,travel:t.length}))}
   this.rows.push(row)
   if(this.rows.length>1800)this.rows.shift()
   const values=k=>row.wheels.map(t=>t[k].toFixed(1)).join('  ')
   return 'ROLL '+roll.toFixed(1)+'°   REBOUND '+row.rebound.toFixed(2)+' m/s\nLOAD N    '+values('newtons')+'\nSLIP m/s  '+values('slip')
 }
}
