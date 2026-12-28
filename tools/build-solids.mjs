// Cuts models into upright discs, so that what is solid follows what is drawn.
//   node tools/build-solids.mjs                 writes app/toysolids.js
//   import {fill} from './build-solids.mjs'     for a mesh of your own:
//     fill({positions, index}, {cell, fine, most}) returns [[x, z, r, y0, y1], …]
// Three steps: fill a grid of small cubes with the mesh and what it encloses, put
// slices that look alike together, cover each slice with discs that never leave it.
import fs from 'node:fs'
import path from 'node:path'
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
const {floor,ceil,min,max,hypot,round}=Math

function cubes({positions:P,index:I},c){
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 for(let i=0;i<P.length;i++){lo[i%3]=min(lo[i%3],P[i]);hi[i%3]=max(hi[i%3],P[i])}
 const o=lo.map(v=>v-c*1.5),n=hi.map((v,k)=>ceil((v-o[k])/c)+2),at=(x,y,z)=>x+n[0]*(z+n[2]*y),grid=new Uint8Array(n[0]*n[1]*n[2])
 // The mesh itself: points on every triangle, closer together than a cube.
 for(let t=0;t<I.length;t+=3){
   const [a,b,d]=[0,1,2].map(k=>[0,1,2].map(j=>P[I[t+k]*3+j])),long=max(...[[a,b],[b,d],[d,a]].map(([p,q])=>hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))),m=ceil(long/c*2.2)||1
   for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=i/m,v=j/m,w=1-u-v,q=[0,1,2].map(k=>floor((a[k]*w+b[k]*u+d[k]*v-o[k])/c));grid[at(...q)]=1}
 }
 // Whatever the air outside can't reach is inside.
 const stack=[0];grid[0]=2
 while(stack.length){
   const i=stack.pop(),x=i%n[0],z=floor(i/n[0])%n[2],y=floor(i/n[0]/n[2])
   for(const [X,Y,Z] of [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]])
     if(X>=0&&Y>=0&&Z>=0&&X<n[0]&&Y<n[1]&&Z<n[2]&&!grid[at(X,Y,Z)]){grid[at(X,Y,Z)]=2;stack.push(at(X,Y,Z))}
 }
 return {o,n,lo,layers:Array.from({length:n[1]},(_,y)=>{const l=new Uint8Array(n[0]*n[2]);for(let i=0;i<l.length;i++)l[i]=grid[i+l.length*y]===2?0:1;return l})}
}
// Distance from every filled cell to the nearest empty one.
function depth(mask,W,H){
 const D=new Float32Array(W*H),edge=[]
 for(let i=0;i<mask.length;i++)if(!mask[i]){const x=i%W,z=floor(i/W);if((x&&mask[i-1])||(x<W-1&&mask[i+1])||(z&&mask[i-W])||(z<H-1&&mask[i+W]))edge.push([x,z])}
 for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%W,z=floor(i/W);let d=1e9;for(const [a,b] of edge)d=min(d,(a-x)**2+(b-z)**2);D[i]=Math.sqrt(d)}
 return D
}
function cover(mask,W,H,left,most){
 const D=depth(mask,W,H),open=Uint8Array.from(mask),all=mask.reduce((a,b)=>a+b,0),discs=[];let rest=all
 const each=(i,f)=>{const x=i%W,z=floor(i/W),r=D[i]-.05,R=ceil(r);for(let b=max(0,z-R);b<=min(H-1,z+R);b++)for(let a=max(0,x-R);a<=min(W-1,x+R);a++)if((a-x)**2+(b-z)**2<=r*r&&open[a+b*W])f(a+b*W)}
 while(rest>all*left&&discs.length<most){
   let best=0,at=-1
   for(let i=0;i<mask.length;i++)if(mask[i]&&3.2*(D[i]+.4)**2>best){let n=0;each(i,()=>n++);if(n>best){best=n;at=i}}
   if(at<0)break
   each(at,j=>{open[j]=0;rest--});discs.push([at%W,floor(at/W),D[at]-.05])
 }
 return discs
}
// fine: up to this height slices stay thin and exact. most: discs for one slice.
export function fill(mesh,{cell,fine=1e9,most=14,left=.06,differ=.16}={}){
 const size=[0,1,2].map(k=>{let a=1e9,b=-1e9;for(let i=k;i<mesh.positions.length;i+=3){a=min(a,mesh.positions[i]);b=max(b,mesh.positions[i])}return b-a}),c=cell??max(...size)/110
 const {o,n:[W,,H],layers,lo}=cubes(mesh,c),out=[]
 let from=0,union=null,first=0
 const end=y=>{
   if(!union)return
   for(const [x,z,r] of cover(union,W,H,left,most))out.push([o[0]+(x+.5)*c,o[2]+(z+.5)*c,r*c,max(lo[1],o[1]+from*c),o[1]+y*c].map(v=>round(v*1000)/1000))
   union=null
 }
 layers.forEach((l,y)=>{
   const area=l.reduce((a,b)=>a+b,0)
   if(!area)return end(y)
   if(union){
     let other=0;for(let i=0;i<l.length;i++)other+=l[i]!==union[i]
     if(other/first>(o[1]+y*c>fine?differ*2.5:differ))end(y);else for(let i=0;i<l.length;i++)union[i]|=l[i]
   }
   if(!union){union=Uint8Array.from(l);from=y;first=area}
 })
 end(layers.length)
 return out
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const app=path.join(path.dirname(fileURLToPath(import.meta.url)),'../ridgeline/app'),three=pathToFileURL(path.join(app,'node_modules/three/build/three.module.js')).href
 registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
 const {toyShape}=await import(pathToFileURL(path.join(app,'toybox.js'))),{chest}=await import(pathToFileURL(path.join(app,'toychest.js'))),{drawnSolid}=await import(pathToFileURL(path.join(app,'playroom.js')))
 const car={most:6,differ:.3},wanted={trex:{fine:1.3,most:12,left:.1,differ:.35},triceratops:{fine:1.3,most:12,left:.1,differ:.3},taxi:car,police:car,carred:car,cargreen:car,caryellow:car,bus:car,...Object.fromEntries(chest.filter(id=>drawnSolid.has(id)).map(id=>[id,{fine:1.6,most:id==='xylophone'?26:14,left:.08,differ:.25}]))}
 const lines=Object.entries(wanted).map(([id,options])=>{
   const g=toyShape(id),list=fill({positions:g.attributes.position.array,index:g.index.array},options);g.computeBoundingBox();const {min:a,max:b}=g.boundingBox
   console.log(id,list.length,'discs',[a,b].map(v=>v.toArray().map(n=>n.toFixed(2)).join(' ')).join(' to '),g.index.count/3,'triangles')
   return ` ${id}:${JSON.stringify(list)}`
 })
 fs.writeFileSync(path.join(app,'toysolids.js'),`// Made by tools/build-solids.mjs: [x, z, radius, bottom, top] at the size of the\n// model. standing.js puts them in place.\nexport const solidShapes={\n${lines.join(',\n')}\n}\n`)
}
