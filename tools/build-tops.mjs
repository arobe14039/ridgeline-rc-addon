// Measures the tops of the things the trucks climb in the Kitchen, from the models
// of scans-kitchen.bin, and writes app/tops.js. Run after build-wares.mjs.
import fs from 'node:fs'
const app=new URL('../ridgeline/app/',import.meta.url),file=new URL('tops.js',app),{tops}=await import(file),{floor,ceil,max,min}=Math
const raw=fs.readFileSync(new URL('scans-kitchen.bin',app)),bytes=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),long=raw.readUInt32LE(0),head=JSON.parse(raw.toString('utf8',4,4+long)),at=4+long
const lines=Object.entries(tops).map(([id,[cols,rows,pitch,was,text]])=>{
 const {size,vertices:n,indices,p,i}=head[id],P=Float32Array.from(new Int16Array(bytes,at+p,n*3),(v,k)=>v/32767*size[k%3]),I=new Uint16Array(bytes,at+i,indices),grid=new Float64Array(cols*rows);let h=0
 for(let k=1;k<P.length;k+=3)h=max(h,P[k])
 // Straight down onto every triangle.
 for(let t=0;t<I.length;t+=3){
   const [a,b,c]=[0,1,2].map(k=>{const q=I[t+k]*3;return [P[q]/pitch+(cols-1)/2,P[q+1],P[q+2]/pitch+(rows-1)/2]}),area=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])
   if(Math.abs(area)<1e-9)continue
   for(let z=max(0,ceil(min(a[2],b[2],c[2])));z<=min(rows-1,floor(max(a[2],b[2],c[2])));z++)for(let x=max(0,ceil(min(a[0],b[0],c[0])));x<=min(cols-1,floor(max(a[0],b[0],c[0])));x++){
     const u=((b[0]-x)*(c[2]-z)-(c[0]-x)*(b[2]-z))/area,v=((c[0]-x)*(a[2]-z)-(a[0]-x)*(c[2]-z))/area,w=1-u-v
     if(u>-1e-6&&v>-1e-6&&w>-1e-6)grid[z*cols+x]=max(grid[z*cols+x],u*a[1]+v*b[1]+w*c[1])
   }
 }
 const old=Buffer.from(text,'base64');let worst=0,mean=0,both=0;grid.forEach((q,k)=>{const o=old[k]/255*was;if(q&&o){both++;mean+=q-o;worst=max(worst,Math.abs(q-o))}})
 console.log(id,'height',was,'->',h.toFixed(3),'mean change',(mean/both).toFixed(3),'most',worst.toFixed(2))
 return ` ${id}:[${cols},${rows},${pitch},${h.toFixed(4)},'${Buffer.from(Array.from(grid,q=>Math.round(q/h*255))).toString('base64')}']`
})
fs.writeFileSync(file,`// Top surface of each object the trucks climb, so tires roll on the same shape that\n// is drawn. Written by tools/build-tops.mjs.\n// id: [columns, rows, spacing, height, one byte per sample].\nexport const tops={\n${lines.join(',\n')}\n}\n`)
