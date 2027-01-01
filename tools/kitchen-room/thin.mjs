// Things in kitchen-solid.bin no wider than a metre that stand higher than a step: poles, and the corners of
// hollow table legs, of which a plumb line finds only the edge. A wheel would be lifted to their top and the vehicle thrown
// into the air. They are listed at the end of the file: the wheels pass them by and the body is held out (roomsolid.js).
//   node tools/kitchen-room/thin.mjs        solids.mjs does it at its end
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {openSolid,solidGrid} from '../../ridgeline/app/roomsolid.js'
const STEP=55,WIDE=5,REACH=120,LEVEL=50
export function thin(file){
 const b=fs.readFileSync(file),[x0,z0,,w,d,n]=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+24)),size=32+w*d+(4-w*d%4)%4+n*4,bare=b.subarray(0,size)
 openSolid(bare.buffer.slice(bare.byteOffset,bare.byteOffset+size))
 const {most,tops,lows}=solidGrid(),at=new Uint32Array(w*d+1);for(let k=0;k<w*d;k++)at[k+1]=at[k]+most[k]
 const out=[],AROUND=[1,-1,w,-w,w+1,w-1,-w+1,-w-1],had=new Set()
 // The piece that stands in the way over the ground at height g, or -1.
 const blocks=(k,g)=>{for(let q=at[k];q<at[k+1];q++)if(lows[q]<g+REACH&&tops[q]>g+STEP)return q;return -1}
 const level=(k,g)=>{for(let q=at[k];q<at[k+1];q++)if(Math.abs(tops[q]-g)<LEVEL)return tops[q];return NaN}
 const climbed=k=>x0+k%w*.25>198&&z0+((k/w)|0)*.25<-170 // the food in The Big Chill
 for(let k=w+1;k<w*d-w-1;k++)for(const s of [1,-1,w,-w])for(let e=at[k+s];e<at[k+s+1];e++){
   const g=tops[e];if(e>at[k+s]&&lows[e-1]-g<REACH)continue
   const q=blocks(k,g);if(q<0||had.has(q))continue
   // All that stands there, until it is too wide.
   const all=[[k,q]],own=new Set([k]),ring=new Set();let a=k%w,b=a,c=(k/w)|0,e1=c,wide=climbed(k)
   for(let i=0;i<all.length&&!wide;i++)for(const r of AROUND){const m=all[i][0]+r;if(m<0||m>=w*d||own.has(m)||ring.has(m))continue
     const p=blocks(m,g);if(p<0){ring.add(m);continue}
     own.add(m);all.push([m,p]);const x=m%w,z=(m/w)|0;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);e1=Math.max(e1,z);if(b-a>=WIDE||e1-c>=WIDE){wide=true;break}}
   // Only what stands on ground that goes on all round it.
   if(wide)continue
   const round=[...ring].map(m=>level(m,g)).filter(t=>!isNaN(t));if(round.length<ring.size*.75)continue
   const foot=Math.max(...round)
   for(const [c,p] of all)if(!had.has(p)){had.add(p);out.push([c,p-at[c],foot])}
 }
 out.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 fs.writeFileSync(file,Buffer.concat([bare,Buffer.from(Int32Array.from([out.length,...out.flat()]).buffer)]))
 return out.length
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href)console.log(thin(path.join(path.dirname(fileURLToPath(import.meta.url)),'../../ridgeline/app/kitchen-solid.bin')),'thin things')
