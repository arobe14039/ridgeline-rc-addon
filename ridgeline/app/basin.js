// Geyser Basin: the land east of Red Rock Pass, and the Copperhead, the race
// track that crosses itself in it. Where everything is and how high the ground
// lies. world.js makes the terrain of it. No renderer imports.
import {basinSolids} from './basinsolids.js'
import {createCovers,plank} from './covers.js'
const {abs,min,max,hypot,sin,cos,PI,floor,ceil,atan2,tan,acos,exp,sign,round}=Math
const clamp=(x,l=0,h=1)=>max(l,min(h,x))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const smooth=(x,a,b)=>ease((x-a)/(b-a))
// The land and its net of ground samples, .3 apart like the older part.
export const basin={x0:108,x1:252,z0:-96,z1:120,cols:480,rows:720}
export const inBasin=(x,z,pad=0)=>x>=basin.x0&&x<=basin.x1-pad&&z>=basin.z0+pad&&z<=basin.z1-pad

// ---- The Copperhead ------------------------------------------------------------------
// Half the driven width, the flat shoulder and where the desert takes over.
export const copperHalf=6,shoulder=8.2,copperEdge=11.6
// Corners in driving order: [x, z, radius, how much more it is banked].
const corners=[
 [134,-48,11],[156,-48,10.6],[156,-70,10.6],[186,-70,15],[186,-34,34],[184,-8,34],[184,82,16],
 [227,82,17,1.7],[229,58,22],[219,38,16],[227,16,11],[134,16,14]
]
// Height of the road at points along the lap, as [share of the lap, height].
// It passes under itself at one share and over at the other.
const profile=[[0,1.2],[.09,1.4],[.17,4],[.24,6.4],[.295,6.4],[.385,.5],[.42,.4],[.49,.6],[.55,2.4],[.62,3],[.68,3.2],[.76,3.4],[.824,6.4],[.888,6.4],[.965,2.6]]
// Crests to fly over: [x, z, height, length].
const crests=[[134,-26,1.2,4.6],[186,-52,1.2,4.6],[184,40,.62,2.1],[184,46.5,.7,2.1],[184,53,.7,2.1],[184,59.5,.62,2.1],[206,82,1.15,4.6],[160,16,.8,4.6]]
const START=[134,-6]
const line=[]
{
 const n=corners.length,raw=[]
 const parts=corners.map(([x,z,r,more=1],i)=>{
   const [ax,az]=corners[(i+n-1)%n],[bx,bz]=corners[(i+1)%n]
   const p=hypot(x-ax,z-az),q=hypot(bx-x,bz-z),ux=(x-ax)/p,uz=(z-az)/p,vx=(bx-x)/q,vz=(bz-z)/q
   const turn=acos(clamp(ux*vx+uz*vz,-1,1)),cut=r*tan(turn/2),side=sign(ux*vz-uz*vx)
   return {turn,side,r,more,from:[x-ux*cut,z-uz*cut],to:[x+vx*cut,z+vz*cut],cx:x-ux*cut-uz*side*r,cz:z-uz*cut+ux*side*r}
 })
 parts.forEach((p,i)=>{
   const [x0,z0]=parts[(i+n-1)%n].to,[x1,z1]=p.from,steps=max(1,ceil(hypot(x1-x0,z1-z0)/.4))
   for(let k=0;k<steps;k++)raw.push([x0+(x1-x0)*k/steps,z0+(z1-z0)*k/steps,0,1])
   const a=atan2(z1-p.cz,x1-p.cx),bends=ceil(p.r*p.turn/.4)
   for(let k=0;k<bends;k++){const t=a+p.side*p.turn*k/bends;raw.push([p.cx+p.r*cos(t),p.cz+p.r*sin(t),p.side/p.r,p.more])}
 })
 const first=raw.reduce((best,p,i)=>hypot(p[0]-START[0],p[1]-START[1])<hypot(raw[best][0]-START[0],raw[best][1]-START[1])?i:best,0)
 let distance=0
 raw.forEach((_,i)=>{
   const [x,z,curve,more]=raw[(i+first)%raw.length],[u,v]=raw[(i+first+1)%raw.length],length=hypot(u-x,v-z)
   line.push({i,x,z,curve,more,length,dx:(u-x)/length,dz:(v-z)/length,distance})
   distance+=length
 })
}
export const copperPath=line
export const copperLength=line.at(-1).distance+line.at(-1).length
// Where it crosses itself, and the timber bridge there: its half length and thickness.
export const bridge={x:184,z:16,half:12.4,wide:7.1,thick:.5}
{
 const n=line.length
 const level=s=>{
   let i=profile.length-1
   while(profile[i][0]>s)i--
   const [a,h]=profile[i],[b,g]=profile[i+1]??[1,profile[0][1]]
   return h+(g-h)*ease((s-a)/(b-a))
 }
 line.forEach((p,i)=>{
   let bank=0
   for(let k=-12;k<=12;k++){const q=line[(i+k+n)%n];bank+=q.curve*q.more/25}
   p.bank=-bank*20
   p.base=level(p.distance/copperLength)
   p.y=p.base
   for(const [x,z,h,w] of crests){const d=hypot(p.x-x,p.z-z);if(d<w*3)p.y+=h*exp(-((d/w)**2))}
   // On the bridge: no ground of its own.
   p.over=abs(p.z-bridge.z)<1&&abs(p.dz)<.2&&abs(p.x-bridge.x)<bridge.half
 })
}
bridge.y=line.reduce((a,p)=>p.over&&hypot(p.x-bridge.x,p.z-bridge.z)<hypot(a.x-bridge.x,a.z-bridge.z)?p:a,line.find(p=>p.over)).y
// The deck, open below. It lies along x.
export const bridgeDeck=plank({x:bridge.x,z:bridge.z,w:bridge.wide*2,d:bridge.half*2,from:bridge.y,thick:bridge.thick,a:PI/2})
const deck=createCovers([bridgeDeck]),byBridge=(x,z)=>abs(x-bridge.x)<16&&abs(z-bridge.z)<11
export const bridgeTop=(x,z,y,head)=>byBridge(x,z)?deck.top(x,z,y,head):-Infinity
export const onBridge=(x,z,y)=>y>bridge.y-.2&&abs(x-bridge.x)<bridge.half&&abs(z-bridge.z)<bridge.wide
export const bridgeRoof=(x,z,y,head)=>byBridge(x,z)?deck.roof(x,z,y,head):Infinity
const CELL=4,bins=new Map(),key=(i,j)=>(i+64)*256+j
for(const p of line)for(let i=floor((p.x-12)/CELL);i<=floor((p.x+12)/CELL);i++)for(let j=floor((p.z-12)/CELL);j<=floor((p.z+12)/CELL);j++){
 if(hypot((i+.5)*CELL-p.x,(j+.5)*CELL-p.z)>14.8)continue
 const k=key(i,j)
 if(!bins.has(k))bins.set(k,[])
 bins.get(k).push(p)
}
// Closest point of the road within reach that `keep` accepts, or null.
export function nearCopper(x,z,keep){
 if(x<108)return null
 const bin=bins.get(key(floor(x/CELL),floor(z/CELL)))
 let best=copperEdge**2,hit=null
 if(bin)for(const p of bin){
   if(keep&&!keep(p))continue
   const d=(p.x-x)**2+(p.z-z)**2
   if(d<best){best=d;hit=p}
 }
 return hit
}
const signed=(p,x,z)=>(z-p.z)*p.dx-(x-p.x)*p.dz
// Signed distance from the middle of the road. Positive is to the right.
export function copperLine(x,z){const p=nearCopper(x,z);return p?signed(p,x,z):Infinity}
const part=p=>{const s=p.distance/copperLength;return p.over?2:s>.3&&s<.55?1:0}
// Road height and how far to blend it over the desert, or null.
function lay(p,x,z){
 if(!p)return null
 const n=line.length,across=signed(p,x,z),along=(x-p.x)*p.dx+(z-p.z)*p.dz
 const q=line[(p.i+(along<0?-1:1)+n)%n],f=clamp(abs(along)/(along<0?q.length:p.length))
 const d=hypot(x-p.x,z-p.z),bank=p.bank+(q.bank-p.bank)*f
 const lift=abs(bank)*ease((sign(bank)*across+1.5)/8.5)
 return {p,d,across,blend:1-ease((d-shoulder)/(copperEdge-shoulder)),y:p.y+(q.y-p.y)*f+lift}
}
// The lower road is dug through the bank that carries the upper one.
export function copperRoads(x,z){
 const p=nearCopper(x,z)
 if(!p)return null
 if(abs(x-bridge.x)>25||abs(z-bridge.z)>20)return [lay(p,x,z)]
 return [lay(nearCopper(x,z,p=>part(p)===0),x,z),lay(nearCopper(x,z,p=>part(p)===1),x,z)].filter(Boolean)
}
const nodes=line.filter((_,i)=>i%10===0)
export const copperGap=(x,z)=>x<90?Infinity:nodes.reduce((d,p)=>min(d,hypot(p.x-x,p.z-z)),Infinity)
export const beside=(p,lat)=>[p.x-p.dz*lat,p.z+p.dx*lat]
export const copperStart=(p=>({x:p.x,z:p.z,a:atan2(-p.dx,-p.dz)}))(line.at(-16))

// The start gantry, like the one of the rally, and the timber legs and rails of the bridge.
export const copperGantry={reach:7.7,top:4.3,r:.26}
export const bridgeLegs=[-1,1].flatMap(s=>[-6.4,-2.2,2.2,6.4].map(v=>({x:bridge.x+s*9.3,z:bridge.z+v,r:.27})))
export const railY=[.62,1.12]
export const copperPosts=[-1,1].map(s=>[...beside(line[0],s*copperGantry.reach),copperGantry.r,copperGantry.top+.8])
export const copperSpans=(()=>{
 const p=line[0],a=atan2(-p.dx,-p.dz),top=p.y+copperGantry.top,y=bridge.y,out=[]
 for(let i=-16;i<=16;i++){const u=i*.489;out.push([p.x+u*cos(a),p.z-u*sin(a),.31,top-.5,top+.85])}
 for(const {x,z,r} of bridgeLegs)out.push([x,z,r,-3,y-bridge.thick])
 // Both rails, in one row of round posts as thick as the beams.
 for(const s of [-1,1])for(let u=-bridge.half;u<=bridge.half+.01;u+=.31)out.push([bridge.x+u,bridge.z+s*(bridge.wide-.2),.16,y-.4,y+railY[1]+.12])
 return out
})()
// Off every road, and not on or under the bridge.
export const copperFree=(x,z)=>copperGap(x,z)>copperHalf+.4&&(abs(x-bridge.x)>bridge.half+1||abs(z-bridge.z)>10)

// ---- What the land holds ----------------------------------------------------------------
// The Prism, a hot spring in all colors on a mound of its own: middle, how far
// the water reaches, its level and how deep it is, and how far the mound goes.
export const prism={x:160,z:-15,r:7.6,level:3.3,depth:.45,foot:17}
export const prismShore=a=>prism.r*(1+.1*sin(2*a+1)+.06*sin(3*a+.4)+.025*sin(7*a))
export const prismGap=(x,z)=>{const u=x-prism.x,v=z-prism.z;return hypot(u,v)-prismShore(atan2(v,u))}
// Geysers: x, z, cone radius and height, how high they blow, seconds from one
// time to the next, and when in that time.
export const geysers=[
 {x:150,z:-33,r:2.6,h:1.5,blow:15,every:26,at:0},{x:171,z:-1,r:2.2,h:1.2,blow:10,every:19,at:7},
 {x:146,z:2,r:1.7,h:.9,blow:6,every:13,at:4},
 {x:147,z:66,r:2.8,h:1.6,blow:17,every:31,at:15},{x:165,z:94,r:1.8,h:1,blow:7,every:15,at:9}
]
// How strong it blows right now, 0 to 1, and for how long already. It follows the
// clock, so everybody in a room sees the same.
const LASTS=6.5
export function geyserAt(g,time){
 const since=(time+g.at)%g.every
 if(since<LASTS)return [ease(since/.8)*ease((LASTS-since)/2.2)*(.93+.07*sin(since*9)),since]
 // It splutters before the next one.
 const left=g.every-since
 return left<3?[.13*abs(sin(left*4.6)),since]:[0,since]
}
// What it does to a vehicle over it: up it goes, slowly enough to come down on its wheels.
export function geyserLift(rig,time,dt){
 const {p,v}=rig
 if(p.x<130||p.x>180)return 0
 for(const g of geysers){
   const d=hypot(p.x-g.x,p.z-g.z)
   if(d>g.r*.9+.4)continue
   const [power]=geyserAt(g,time),y=p.y-g.y,top=g.blow*.42*power
   if(power<.3||y>top||y<-1)return 0
   const want=min(9,3+(top-y)*1.6)
   v.y+=max(0,want-v.y)*min(1,dt*9);return power
 }
 return 0
}
// Level ground for buildings: middle, size and the soft edge around it.
export const pads=[{x:203.6,z:54,w:20,d:32,edge:5},{x:213,z:-6.5,w:27,d:15,edge:6},{x:212,z:-24.5,w:9,d:9,edge:5},{x:160,z:32,w:7,d:6,edge:4},{x:214,z:-66,w:7,d:7,edge:4}]
const padGap=(o,x,z)=>max(abs(x-o.x)-o.w/2,abs(z-o.z)-o.d/2)
// What stands there, built by basinkit.js: [shape, x, z, which way it faces].
export const stands=[
 ['station',207.4,60,-PI/2],['signpost',198.8,41.8,PI/2+.5],['watertower',204.9,42.6,.3],['windpump',160,32,.4],
 ['derrick',212,-24.5,.12],['pumpjack',214,-66,1.2],['pumpjack',206.5,-7,.35],['pumpjack',216.5,-4.6,-2.5],['tank',222,-11.6,.2]
]
// Broad ground level: near the road it follows the road. Not beside the deep cut.
const level=(x,z)=>{let sum=.0008,total=.0016;for(const p of nodes){if(part(p))continue;const w=1/((p.x-x)**2+(p.z-z)**2+30)**2;sum+=w*32;total+=w*32*p.base}return total/sum}
for(const o of pads)o.y=level(o.x,o.z)

// The ways in: a canyon east of the stone arch, and a gap from the rally valley.
// Each is a line of [x, z, height], as wide as `half` at the bottom.
export const ways=[
 {half:5.2,line:[[82,5.2],[90,4],[98,.6],[108,-2.6],[117,-3.6],[126,-4]]},
 {half:4.6,line:[[74,111],[84,109],[96,108.4],[108,103],[119,97.4],[128,93]]}
]
export function wayAt(x,z){
 let best=null
 for(const way of ways){
   const l=way.line
   if(x<l[0][0]-14||x>l.at(-1)[0]+14||abs(z-l[2][1])>40)continue
   let along=0
   for(let i=0;i+1<l.length;i++){
     const [ax,az]=l[i],[bx,bz]=l[i+1],n=hypot(bx-ax,bz-az),t=clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/n**2),d=hypot(ax+(bx-ax)*t-x,az+(bz-az)*t-z)
     if(!best||d<best.d)best={way,d,along:along+t*n}
     along+=n
   }
   way.length=along
 }
 return best
}
// Cuts the ways into ground of height h. `ends` holds the heights at both ends of each.
export function cutWays(x,z,h){
 const at=wayAt(x,z);if(!at||at.d>30)return h
 const {way,d,along}=at,[a,b]=way.ends,out=max(0,d-way.half)
 // Canyon walls: ledges, one bed of stone after the other.
 const wall=out*1.35+.55*floor(out/1.5)+.55*smooth(out%1.5,.9,1.5)+(out>0?.12*sin(x*1.1+z*.7)*min(1,out):0)
 return min(h,a+(b-a)*ease(along/way.length)+.07*sin(x*.9)*cos(z*1.1)+.05*min(d,way.half)**2/6+wall)
}

// How high the land lies without rocks. `rim(edge)` is the wall round Red Rock Pass.
export function basinRelief(x,z,rim){
 let h=level(x,z)
 const gap=copperGap(x,z),wild=smooth(gap,9,26)
 h+=wild*(1.5*sin(x*.071+1)*cos(z*.083)+.8*sin(.17*x-.13*z)+.9)+.22*sin(z*.5+x*.25)+.12*cos(x*.92-z*.66)
 // Benches of stone in the north east and the south west.
 for(const [cx,cz,r,top] of buttes){
   const d=hypot(x-cx,z-cz)+1.4*sin(atan2(z-cz,x-cx)*3+cx)+.7*sin(atan2(z-cz,x-cx)*7)
   for(let i=0;i<top;i++)h+=1.9*(1-smooth(d,r-i*2.3-.9,r-i*2.3+.5))
 }
 for(const o of pads){const d=padGap(o,x,z);if(d<o.edge)h+=(o.y-h)*(1-smooth(d,0,o.edge))}
 {
   // The mound of the Prism, in rounded steps like a stack of plates.
   const d=prismGap(x,z)
   if(d<prism.foot-prism.r){
     const t=clamp(d/(prism.foot-prism.r)),steps=5,s=t*steps,step=(floor(s)+smooth(s%1,.55,1))/steps
     h=max(h,prism.level+.12+(level(x,z)-prism.level-.12)*step)
     if(d<1.4)h=prism.level+.12*smooth(d,-.3,.5)-prism.depth*(1-smooth(d,-2.6,.2))
   }
 }
 for(const g of geysers){
   const d=hypot(x-g.x,z-g.z)
   if(d<g.r*2.4)h+=g.h*exp(-((d/g.r)**2)*1.5)*1.25-g.h*.75*exp(-((d/(g.r*.3))**2))
 }
 return h+max(rim(x-144),rim(-z+12),rim(z-12),rim(216-x))
}
// What is solid of it, from the shapes in basinsolids.js.
export const standsSolid=ground=>stands.flatMap(([name,x,z,a])=>{
 const c=cos(a),s=sin(a),y=ground(x,z)
 return basinSolids[name].map(([u,v,r,y0,y1])=>({x:x+u*c+v*s,z:z+v*c-u*s,r,y0:y+y0-(y0<.1?.4:0),y1:y+y1}))
})
// Flat-topped rocks: x, z, radius and how many benches high.
export const buttes=[[214,-50,7.6,3],[242,-40,8,3],[120,50,7,3],[206,108,10,2]]
// Free ground around a spot: road, ways in, spring, geysers, buildings.
export function basinRoom(x,z){
 if(!inBasin(x,z,10)||x<116)return -1
 let room=copperGap(x,z)-copperHalf-2
 const way=wayAt(x,z);if(way)room=min(room,way.d-way.way.half-.4)
 room=min(room,prismGap(x,z)-3)
 for(const g of geysers)room=min(room,hypot(x-g.x,z-g.z)-g.r-2.4)
 for(const o of pads)room=min(room,padGap(o,x,z)-1)
 return room
}
