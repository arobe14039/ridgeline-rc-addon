// Cuts models into upright discs, so that what is solid follows what is drawn.
//   node tools/build-solids.mjs                 writes app/toysolids.js
//   import {fill} from './build-solids.mjs'     for a mesh of your own:
//     fill({positions, index}, {cell, fine, most}) returns [[x, z, r, y0, y1], …]
//     pack({positions, index}, {cell, out, gap}) does the same to a given error
// Three steps: fill a grid of small cubes with the mesh and what it encloses, put
// slices that look alike together, cover each slice with discs that never leave it.
import fs from 'node:fs'
import path from 'node:path'
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
const {floor,ceil,min,max,hypot,round}=Math

function cubes({positions:P,index:I},c,tight){
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 for(let i=0;i<P.length;i++){lo[i%3]=min(lo[i%3],P[i]);hi[i%3]=max(hi[i%3],P[i])}
 const edge=tight?3:1,o=lo.map(v=>v-c*(edge+.5)),n=hi.map((v,k)=>ceil((v-o[k])/c)+edge+1),at=(x,y,z)=>x+n[0]*(z+n[2]*y),grid=new Uint8Array(n[0]*n[1]*n[2])
 // The mesh itself: points on every triangle, closer together than a cube.
 for(let t=0;t<I.length;t+=3){
   const [a,b,d]=[0,1,2].map(k=>[0,1,2].map(j=>P[I[t+k]*3+j])),long=max(...[[a,b],[b,d],[d,a]].map(([p,q])=>hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))),m=ceil(long/c*2.2)||1
   for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=i/m,v=j/m,w=1-u-v,q=[0,1,2].map(k=>floor((a[k]*w+b[k]*u+d[k]*v-o[k])/c));grid[at(...q)]=1}
 }
 // Whatever the air outside can't reach is inside.
 // `tight`: the air keeps one cube away from the mesh first, so it can't leak in
 // between two points of a thin wall, and moves up to it afterwards.
 const wall=[],air=[]
 if(tight){
   for(let y=0;y<n[1];y++)for(let z=0;z<n[2];z++)for(let x=0;x<n[0];x++)if(grid[at(x,y,z)]===1)wall.push([x,y,z])
   for(const [x,y,z] of wall)for(const [X,Y,Z] of [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]])if(X>=0&&Y>=0&&Z>=0&&X<n[0]&&Y<n[1]&&Z<n[2]&&!grid[at(X,Y,Z)]){grid[at(X,Y,Z)]=3;air.push([X,Y,Z])}
 }
 const stack=[0];grid[0]=2
 while(stack.length){
   const i=stack.pop(),x=i%n[0],z=floor(i/n[0])%n[2],y=floor(i/n[0]/n[2])
   for(const [X,Y,Z] of [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]])
     if(X>=0&&Y>=0&&Z>=0&&X<n[0]&&Y<n[1]&&Z<n[2]&&!grid[at(X,Y,Z)]){grid[at(X,Y,Z)]=2;stack.push(at(X,Y,Z))}
 }
 for(const [x,y,z] of air)for(const [X,Y,Z] of [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]])if(X>=0&&Y>=0&&Z>=0&&X<n[0]&&Y<n[1]&&Z<n[2]&&grid[at(X,Y,Z)]===2){grid[at(x,y,z)]=4;break}
 for(let i=0;i<grid.length;i++)if(grid[i]===4)grid[i]=2
 return {o,n,lo,layers:Array.from({length:n[1]},(_,y)=>{const l=new Uint8Array(n[0]*n[2]);for(let i=0;i<l.length;i++)l[i]=grid[i+l.length*y]===2?0:1;return l})}
}
// Distance from every filled cell to the nearest empty one.
function depth(mask,W,H){
 const D=new Float32Array(W*H),edge=[]
 for(let i=0;i<mask.length;i++)if(!mask[i]){const x=i%W,z=floor(i/W);if((x&&mask[i-1])||(x<W-1&&mask[i+1])||(z&&mask[i-W])||(z<H-1&&mask[i+W]))edge.push([x,z])}
 for(let i=0;i<mask.length;i++)if(mask[i]){const x=i%W,z=floor(i/W);let d=1e9;for(const [a,b] of edge)d=min(d,(a-x)**2+(b-z)**2);D[i]=Math.sqrt(d)}
 return D
}
function cover(mask,W,H,left,most,crumb=1e9){
 const D=depth(mask,W,H),open=Uint8Array.from(mask),all=mask.reduce((a,b)=>a+b,0),discs=[];let rest=all
 const each=(i,f)=>{const x=i%W,z=floor(i/W),r=D[i]-.05,R=ceil(r);for(let b=max(0,z-R);b<=min(H-1,z+R);b++)for(let a=max(0,x-R);a<=min(W-1,x+R);a++)if((a-x)**2+(b-z)**2<=r*r&&open[a+b*W])f(a+b*W)}
 while((rest>all*left||crumb<1e9)&&rest&&discs.length<most){
   let best=0,at=-1
   for(let i=0;i<mask.length;i++)if(mask[i]&&3.2*(D[i]+.4)**2>best){let n=0;each(i,()=>n++);if(n>best){best=n;at=i}}
   if(at<0||rest<=all*left&&best<crumb)break
   each(at,j=>{open[j]=0;rest--});discs.push([at%W,floor(at/W),D[at]-.05])
 }
 return discs
}
// Holes in a slice that are smaller than `area` (in square units) are closed.
function close(mask,W,H,area,thick=0){
 const seen=Uint8Array.from(mask),fat=[]
 for(let s=0;s<mask.length;s++)if(!seen[s]){
   const list=[s];seen[s]=1;let edge=false
   for(let q=0;q<list.length;q++){const i=list[q],x=i%W,z=floor(i/W);if(!x||!z||x===W-1||z===H-1)edge=true;for(const [X,Z] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])if(X>=0&&Z>=0&&X<W&&Z<H&&!seen[X+Z*W]){seen[X+Z*W]=1;list.push(X+Z*W)}}
   if(edge)continue
   if(list.length<area)for(const i of list)mask[i]=1
   // The wall of a bowl grows inward, where nobody drives: a few large discs do for it then.
   else if(thick){let rim=new Set(list.filter(i=>mask[i+1]||mask[i-1]||mask[i+W]||mask[i-W])),all=new Set(rim),own=new Set(list)
     for(let r=1;r<thick;r++){const next=new Set();for(const i of rim)for(const k of [i+1,i-1,i+W,i-W])if(own.has(k)&&!all.has(k)){all.add(k);next.add(k)}rim=next}
     fat.push(...all)}
 }
 for(const i of fat)mask[i]=1
}
// fine: up to this height slices stay thin and exact. most: discs for one slice.
// left: the share of a slice that may stay open. above: {most, left, differ} for what
// is higher than `fine`. crumb: past `left`, go on for discs that add this much. hollow: size of the cups
// and jars that count as full. inward: how far the walls of larger ones may grow inward.
// slip: how far a merged slice may reach beyond its middle layer; without it, it holds all that any layer has.
export function fill(mesh,{cell,fine=1e9,most=14,left=.06,differ=.16,above,hollow=0,crumb=1e9,tight=false,inward=0,slip=0}={}){
 const size=[0,1,2].map(k=>{let a=1e9,b=-1e9;for(let i=k;i<mesh.positions.length;i+=3){a=min(a,mesh.positions[i]);b=max(b,mesh.positions[i])}return b-a}),c=cell??max(...size)/110
 const {o,n:[W,,H],layers,lo}=cubes(mesh,c,tight),out=[],high=above??{most,left,differ:differ*2.5}
 if(hollow)for(const l of layers)close(l,W,H,hollow/c/c,round(inward/c))
 let from=0,union=null,first=0
 const end=y=>{
   if(!union)return
   if(slip){
     let near=layers[(from+y)>>1]
     for(let r=round(slip/c);r>0;r--)near=near.map((v,i)=>v|near[i-1]|near[i+1]|near[i-W]|near[i+W])
     for(let i=0;i<union.length;i++)union[i]&=near[i]
   }
   const {most:n,left:open,crumb:least=1e9}=o[1]+(slip?from:(from+y)/2)*c>fine?high:{most,left,crumb}
   for(const [x,z,r] of cover(union,W,H,open,n,least/c/c))out.push([o[0]+(x+.5)*c,o[2]+(z+.5)*c,r*c,max(lo[1],o[1]+from*c),o[1]+y*c].map(v=>round(v*1000)/1000))
   union=null
 }
 layers.forEach((l,y)=>{
   const area=l.reduce((a,b)=>a+b,0)
   if(!area)return end(y)
   if(union){
     let other=0;for(let i=0;i<l.length;i++)other+=l[i]!==union[i]
     if(other/first>(o[1]+y*c>fine?high.differ:differ))end(y);else for(let i=0;i<l.length;i++)union[i]|=l[i]
   }
   if(!union){union=Uint8Array.from(l);from=y;first=area}
 })
 end(layers.length)
 return out
}
// A slice without its holes: nothing gets into them from the side.
function closed(mask,W,H){
 const out=new Uint8Array(W*H).fill(1),stack=[0];out[0]=0
 while(stack.length){const i=stack.pop(),x=i%W;for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<W*H&&out[j]&&!mask[j]){out[j]=0;stack.push(j)}}
 return out
}
// Squared distance to the nearest empty cell, for a whole slice at once.
function reach(mask,W,H){
 const D=new Float32Array(W*H),line=(at,step,n)=>{
   const f=Array.from({length:n},(_,i)=>D[at+i*step]),v=[0],z=[-1e9,1e9];let k=0
   for(let q=1;q<n;q++){let s;while((s=(f[q]+q*q-f[v[k]]-v[k]*v[k])/(2*q-2*v[k]))<=z[k])k--;k++;v[k]=q;z[k]=s;z[k+1]=1e9}
   k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;D[at+q*step]=(q-v[k])**2+f[v[k]]}
 }
 for(let i=0;i<D.length;i++)D[i]=mask[i]?1e7:0
 for(let x=0;x<W;x++)line(x,W,H);for(let z=0;z<H;z++)line(z*W,1,W)
 return D
}
// Like fill, but with a known error and far fewer discs for open or leaning things.
// Of all upright discs that nowhere stand out of the mesh by more than `out`, take
// the one that accounts for most of it, until all of it lies within `gap` of a disc.
// from, to: only this part of the height. full: also fill what a slice encloses.
export function pack(mesh,{cell:c,out=.12,gap=.25,from=-1e9,to=1e9,full=false}){
 const {o,n:[W,,H],layers,lo}=cubes(mesh,c),first=max(0,floor((from-o[1])/c)),used=layers.slice(first,max(first,ceil((to-o[1])/c))).map(l=>full?closed(l,W,H):l),N=used.length
 if(!N)return []
 const D=used.map(l=>reach(l,W,H)),open=used.map(l=>l.slice()),list=[],all=[]
 const each=([i,d,a,b],f)=>{
   const x=i%W,z=floor(i/W),r=Math.sqrt(d)-.5+(out+gap)/c,R=ceil(r)
   for(let v=max(0,z-R);v<=min(H-1,z+R);v++)for(let u=max(0,x-R);u<=min(W-1,x+R);u++)if((u-x)**2+(v-z)**2<=r*r)for(let y=max(0,a-1);y<=min(N-1,b+1);y++)if(open[y][u+v*W])f(y,u+v*W)
 }
 for(let i=0;i<W*H;i++)for(let y=0;y<N;y++){
   const d=D[y][i];if(!d||y&&D[y-1][i]===d)continue
   // Next to a clearly better place this one is not worth a try.
   const r=Math.sqrt(d);if([1,-1,W,-W].some(s=>Math.sqrt(D[y][i+s])>r+.85)||[W+1,W-1,-W-1,1-W].some(s=>Math.sqrt(D[y][i+s])>r+1.2))continue
   let a=y,b=y;while(a&&D[a-1][i]>=d)a--;while(b<N-1&&D[b+1][i]>=d)b++
   all.push([i,d,a,b,3.15*(r+(out+gap)/c)**2*(b-a+3)])
 }
 // The best first; what one is worth only ever goes down.
 const up=i=>{const q=all[i];while(i){const p=i-1>>1;if(all[p][4]>=q[4])break;all[i]=all[p];i=p}all[i]=q}
 const down=i=>{const q=all[i];for(;;){let k=i*2+1;if(k>=all.length)break;if(k+1<all.length&&all[k+1][4]>all[k][4])k++;if(all[k][4]<=q[4])break;all[i]=all[k];i=k}all[i]=q}
 all.forEach((_,i)=>up(i))
 while(all.length){
   const best=all[0];let count=0;each(best,()=>count++)
   if(!count){const end=all.pop();if(all.length){all[0]=end;down(0)}continue}
   if(count<best[4]*.97){best[4]=count;down(0);continue}
   each(best,(y,i)=>open[y][i]=0)
   const [i,d,a,b]=best
   list.push([o[0]+(i%W+.5)*c,o[2]+(floor(i/W)+.5)*c,(Math.sqrt(d)-.5)*c+out,max(lo[1],o[1]+(first+a)*c),o[1]+(first+b+1)*c].map(v=>round(v*1000)/1000))
 }
 return list
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const app=path.join(path.dirname(fileURLToPath(import.meta.url)),'../ridgeline/app'),three=pathToFileURL(path.join(app,'node_modules/three/build/three.module.js')).href
 registerHooks({resolve:(name,context,next)=>name==='three'?{url:three,shortCircuit:true}:next(name,context)})
 const {toyShape}=await import(pathToFileURL(path.join(app,'toybox.js'))),{chest}=await import(pathToFileURL(path.join(app,'toychest.js'))),{drawnSolid}=await import(pathToFileURL(path.join(app,'playroom.js')))
 const car={most:6,differ:.3},wanted={trex:{fine:1.3,most:12,left:.1,differ:.35},triceratops:{fine:1.3,most:12,left:.1,differ:.3},taxi:car,police:car,carred:car,cargreen:car,caryellow:car,bus:car,...Object.fromEntries(chest.filter(id=>drawnSolid.has(id)&&id!=='fireengine').map(id=>[id,{fine:1.6,most:id==='xylophone'?26:14,left:.08,differ:.25}]))}
 const lines=Object.entries(wanted).map(([id,options])=>{
   const g=toyShape(id),list=fill({positions:g.attributes.position.array,index:g.index.array},options);g.computeBoundingBox();const {min:a,max:b}=g.boundingBox
   console.log(id,list.length,'discs',[a,b].map(v=>v.toArray().map(n=>n.toFixed(2)).join(' ')).join(' to '),g.index.count/3,'triangles')
   return ` ${id}:${JSON.stringify(list)}`
 })
 fs.writeFileSync(path.join(app,'toysolids.js'),`// Made by tools/build-solids.mjs: [x, z, radius, bottom, top] at the size of the\n// model. standing.js puts them in place.\nexport const solidShapes={\n${lines.join(',\n')}\n}\n`)
}
