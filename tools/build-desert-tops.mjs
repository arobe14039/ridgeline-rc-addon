// Writes app/deserttops.js: the shape of each scan that lies about on Red Rock
// Pass, seen from above, so that wheels roll over what is drawn. Run it after
// tools/pack-scans.mjs has packed the desert again: node tools/build-desert-tops.mjs
import fs from 'node:fs'
import {Euler,Matrix4,Vector3} from '../ridgeline/app/node_modules/three/build/three.module.js'
import {branchPose} from '../ridgeline/app/lying.js'
const app=new URL('../ridgeline/app/',import.meta.url),file=fs.readFileSync(new URL('scans-desert.bin',app)),size=file.readUInt32LE(0),head=JSON.parse(file.subarray(4,4+size)),at=4+size
// How many samples along the longer side.
const names={log:72,lump:40,block:44,pillars:50,branch:34,branchB:34}
const lines=Object.entries(names).map(([name,cells])=>{
 const pose=new Matrix4().makeRotationFromEuler(new Euler(...name.startsWith('branch')?branchPose:[0,0,0],'YXZ')),points=[],faces=[]
 for(const p of head[name].parts){
   const first=points.length
   for(let i=0;i<p.verts;i++)points.push(new Vector3(...[0,2,4].map(k=>file.readInt16LE(at+p.p+i*6+k)/32000)).applyMatrix4(pose))
   for(let i=0;i<p.count;i++)faces.push(first+(p.wide?file.readUInt32LE(at+p.i+i*4):file.readUInt16LE(at+p.i+i*2)))
 }
 const span=k=>[Math.min(...points.map(p=>p[k])),Math.max(...points.map(p=>p[k]))],[x0,x1]=span('x'),[z0,z1]=span('z'),[y0,y1]=span('y')
 const wide=Math.max(x1-x0,z1-z0)/(cells-1),cols=Math.ceil((x1-x0)/wide)+3,rows=Math.ceil((z1-z0)/wide)+3,X=x0-wide,Z=z0-wide,grid=new Float64Array(cols*rows).fill(-1)
 // Four looks between two samples, so that nothing thin slips through.
 const pitch=wide/4
 for(let f=0;f<faces.length;f+=3){
   const [a,b,c]=[0,1,2].map(k=>points[faces[f+k]]),area=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z)
   if(!area)continue
   for(let j=Math.max(0,Math.ceil((Math.min(a.z,b.z,c.z)-Z)/pitch));j<=(Math.max(a.z,b.z,c.z)-Z)/pitch;j++)for(let i=Math.max(0,Math.ceil((Math.min(a.x,b.x,c.x)-X)/pitch));i<=(Math.max(a.x,b.x,c.x)-X)/pitch;i++){
     const x=X+i*pitch,z=Z+j*pitch,u=((x-a.x)*(c.z-a.z)-(c.x-a.x)*(z-a.z))/area,v=((b.x-a.x)*(z-a.z)-(x-a.x)*(b.z-a.z))/area
     if(u<0||v<0||u+v>1)continue
     const k=Math.round(j/4)*cols+Math.round(i/4);grid[k]=Math.max(grid[k],a.y+u*(b.y-a.y)+v*(c.y-a.y)-y0)
   }
 }
 // 0 is outside; everything else is at least 1.
 const bytes=Buffer.from(Array.from(grid,h=>h<0?0:Math.max(1,Math.round(h/(y1-y0)*255))))
 return ` ${name}:[${cols},${rows},${[wide,X,Z,y0,y1-y0].map(v=>+v.toFixed(5))},'${bytes.toString('base64')}']`
})
fs.writeFileSync(new URL('deserttops.js',app),`// Written by tools/build-desert-tops.mjs. For each scan: samples across and along,
// their distance, the first one's x and z, the lowest point, the height, and one
// byte for the top at each sample. 0 is outside.
export const desertTops={
${lines.join(',\n')}
}
`)
