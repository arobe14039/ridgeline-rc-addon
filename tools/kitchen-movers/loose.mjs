// What lies loose in the Kitchen's room in the Unreal version and nowhere on the web's own table: dominoes, skittles, wool,
// cups, cutters, marshmallows, what the pantry keeps on its floor, and the small bits under the furniture.
//   UNREAL=<ridgeline-unreal> node tools/kitchen-movers/loose.mjs [ridgeline/app]
// Writes loosedata.js. Their looks are packed by pack.mjs (ONLY='^loose_').
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const short=(v,n=3)=>+v.toFixed(n)
export const loose=UNREAL=>JSON.parse(fs.readFileSync(UNREAL+'/export/kitchen/loose.json'))
// The ball of the Crumb Bowl belongs to its game.
export const ours=({kinds})=>Object.keys(kinds).filter(k=>kinds[k].web==='none'&&k!=='football')
// Unit quaternion of a turned, unscaled matrix, column by column.
function turned(m){
 const [a,b,c,,d,e,f,,g,h,i]=m,t=a+e+i;let x,y,z,w
 if(t>0){const s=Math.sqrt(t+1)*2;w=s/4;x=(f-h)/s;y=(g-c)/s;z=(b-d)/s}
 else if(a>e&&a>i){const s=Math.sqrt(1+a-e-i)*2;w=(f-h)/s;x=s/4;y=(d+b)/s;z=(g+c)/s}
 else if(e>i){const s=Math.sqrt(1+e-a-i)*2;w=(g-c)/s;x=(d+b)/s;y=s/4;z=(h+f)/s}
 else{const s=Math.sqrt(1+i-a-e)*2;w=(b-d)/s;x=(g+c)/s;y=(h+f)/s;z=s/4}
 return [x,y,z,w].map(v=>short(v,4))
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const all=loose(process.env.UNREAL),names=ours(all),app=process.argv[2]??path.join(path.dirname(fileURLToPath(import.meta.url)),'../../ridgeline/app')
 const kinds=Object.fromEntries(names.map(n=>{const k=all.kinds[n];return [n,{sound:k.sound,mass:k.massWeb,middle:k.middle,drag:[k.linearDamping,k.angularDamping],bounce:k.bounce,grip:short((+/_(\d+)_\d+$/.exec(k.surface)?.[1]||90)/100),
  ...k.spheres.length?{ball:k.spheres[0].radius}:{hulls:k.hulls.map(h=>h.flat().map(v=>short(v)))}}]}))
 const places=all.places.filter(p=>names.includes(p.kind)).map(p=>{const m=p.matrix,size=Math.hypot(m[0],m[1],m[2]);if(Math.abs(size-1)>.001)throw Error(p.kind+' is scaled')
  return [names.indexOf(p.kind),...m.slice(12,15).map(v=>short(v)),turned(m),p.again,short(p.reach,2)]})
 fs.writeFileSync(path.join(app,'loosedata.js'),'// What lies loose in the Kitchen beside the table\'s own things. Made by tools/kitchen-movers/loose.mjs, do not edit.\n// kinds: what each is made of, in metres about its own middle. places: [kind, x, y, z, turn as a quaternion, seconds until it stands again (0: stays), reach].\nexport const kinds='+JSON.stringify(kinds)+'\nexport const places='+JSON.stringify(places)+'\n')
 // The games on the floor: bubble wrap, xylophone, Toadstool Patch, clockwork mouse, Cookie Crane, Biscuit Ball.
 const read=f=>JSON.parse(fs.readFileSync(`${process.env.UNREAL}/export/${f}.json`)),{pieces,...chimes}=read('kitchen/chimes'),{sounds,box,...pops}=read('kitchen/pops'),{sounds:_,...mouse}=read('kitchen/windup'),{pieces:__,...ball}=read('kitchen-pantry/ball')
 fs.writeFileSync(path.join(app,'floordata.js'),'// Where the games on the Kitchen\'s floor are and their numbers. Made by tools/kitchen-movers/loose.mjs, do not edit.\n'+Object.entries({chimes,pops,patch:read('kitchen/patch'),mouse,crane:read('kitchen/crane'),ball}).map(([k,v])=>`export const ${k}=${JSON.stringify(v)}\n`).join(''))
 console.log(names.length,'kinds',places.length,'places')
}
