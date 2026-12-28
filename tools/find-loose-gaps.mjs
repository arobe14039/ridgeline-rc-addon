// How far do the solid shapes of the Kitchen's loose things (clutter.js) stand out
// of what is drawn, seen from the side at the height of a car? In units.
//   node tools/find-loose-gaps.mjs [largest gap allowed, .25]
import {registerHooks} from 'node:module'
import fs from 'node:fs'
const app=new URL('../ridgeline/app/',import.meta.url),three=new URL('node_modules/three/',app).href
registerHooks({resolve:(name,context,next)=>name==='three'?{url:three+'build/three.module.js',shortCircuit:true}:name.startsWith('three/addons/')?{url:three+'examples/jsm/'+name.slice(13),shortCircuit:true}:next(name,context)})
const T=await import('three'),{things,blockScale}=await import(new URL('clutter.js',app)),{built,toyShape}=await import(new URL('toybox.js',app)),most=+(process.argv[2]??.25)
const bin=fs.readFileSync(new URL('scans-larder.bin',app)),n=bin.readUInt32LE(0),head=JSON.parse(bin.toString('utf8',4,4+n)),{PI,sin,cos,max}=Math
function drawn(id){
 if(built(id))return toyShape(id)
 const o=head[id],at=4+n,g=new T.BufferGeometry(),p=new Float32Array(o.vertices*3),i=[];for(let k=0;k<p.length;k++)p[k]=bin.readInt16LE(at+o.p+k*2)/32767*o.size[k%3]*(id.startsWith('block')?blockScale:1)
 for(let k=0;k<o.indices;k++)i.push(bin.readUInt16LE(at+o.i+k*2))
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(i);return g
}
const both=new T.MeshBasicMaterial({side:T.DoubleSide}),ray=new T.Raycaster(),away=60
for(const [id,[,,shapes]] of Object.entries(things)){
 const mesh=new T.Mesh(drawn(id),both),solid=new T.Group()
 for(const [type,s,at,,axis] of shapes){const m=new T.Mesh(type==='box'?new T.BoxGeometry(s[0]*2,s[1]*2,s[2]*2):type==='sphere'?new T.SphereGeometry(s[0],32,20):new T.CylinderGeometry(s[1],s[1],s[0]*2,40),both);if(axis==='z')m.rotation.x=PI/2;if(axis==='x')m.rotation.z=PI/2;m.position.set(...at);solid.add(m)}
 mesh.updateMatrixWorld();solid.updateMatrixWorld(true)
 const size=new T.Box3().setFromObject(solid),wall=[0,0,0],ghost=[0,0,0];let count=0
 // What a wide nose meets first between two heights: compare bands, not single rays.
 for(const y0 of [.1,.9,1.7])for(let a=0;a<24;a++){
   const d=new T.Vector3(-sin(a*PI/12),0,-cos(a*PI/12)),side=new T.Vector3(-d.z,0,d.x)
   for(let u=-6;u<=6;u+=.4){let s=Infinity,m=Infinity
     for(let v=-.4;v<=.41;v+=.2)for(let y=y0;y<y0+.8;y+=.2){ray.set(new T.Vector3(0,y,0).addScaledVector(d,-away).addScaledVector(side,u+v),d);s=Math.min(s,v>-.01&&v<.01?ray.intersectObject(solid)[0]?.distance??Infinity:Infinity);m=Math.min(m,ray.intersectObject(mesh)[0]?.distance??Infinity)}
     if(s<Infinity){const gap=(m===Infinity?away+size.max.length():m)-s;count++;if(gap>wall[0])wall.splice(0,3,gap,y0,a*15)}
     else if(m<Infinity){const deep=away+6-m;if(deep>ghost[0])ghost.splice(0,3,deep,y0,a*15)}
   }
 }
 if(wall[0]>most)console.log(id.padEnd(13),'stands out',wall[0].toFixed(2),'at height',wall[1],'from',wall[2],'degrees')
}
