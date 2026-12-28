import * as T from './node_modules/three/build/three.module.js'
import {heightField} from './height.js'
import {byCourse} from './stages.js'
import {spring,springGap,camper} from './landmarks.js'
import {scatter,stand,camp,basinArea} from './wild.js'
import {layField} from './lying.js'
import {basin,basinRelief,basinRoom,copperRoads,copperLine,copperHalf,copperGap,prismGap,geysers,ways,wayAt,cutWays,bridgeTop,bridgeRoof,onBridge} from './basin.js'
import {rallyLine,rallyRoad,rallyHalf,rallyGap,valley} from './rally.js'
const {sin,cos,abs,max,min,hypot,floor,round,PI}=Math
const smooth=T.MathUtils.smoothstep
// The older desert is 216 wide. It runs from 108 north of camp to 198 south.
// Geyser Basin (basin.js) joins it in the east.
export const extent=108, south=198, cells=720, rows=1020
export const offWest=(x,z,pad=0)=>abs(x)>extent-pad||z<pad-extent||z>south-pad
export const offWorld=(x,z,pad=0)=>offWest(x,z,pad)&&(x<extent-pad||x>basin.x1-pad||z<basin.z0+pad||z>basin.z1-pad)
export const places=[
 ['Base Camp',0,0,'Open sand'],
 ['Staircase',-44,-50,'Stepped slabs'],
 ['Razorback',49,-53,'Narrow ridge'],
 ['Split Rock',-54,44,'Slot canyon'],
 ['Devil’s Garden',54,49,'Boulder field'],
 ['High Mesa',0,-81,'Summit climb'],
 ['Dry Lake',0,76,'Salt flats'],
 ['Red Rock Rally',2,120,'Dirt circuit'],
 ['Stone Arch',24,5.6,'Drive below it'],
 ['The Spring',26,42,'Water in the sand'],
 ['Geyser Basin',160,-15,'Hot springs'],
 ['Copperhead',184,16,'Dirt figure eight'],
 ['Last Drop',203,54,'Filling station'],
 ['Black Gold',216,-50,'Old oil field'],
 ['Boiling Point',142,72,'Steaming terraces']
]
export function region(x,z){
 return places.reduce((p,q)=>hypot(x-p[1],z-p[2])<hypot(x-q[1],z-q[2])?p:q)
}
// Homemade jumps of folded cartons in the washes: where they start, their width and
// outline [along, height], as papercraft.js draws them. They run along z. The
// sand under them is raked level.
export const cartonJumps=[
 {x:2,z:29,w:5.4,turn:-PI/2,line:[[0,0],[4.6,1.5],[7.6,1.5],[12.2,0]]},
 {x:0,z:-42.7,w:5.4,turn:-PI/2,line:[[0,0],[3,.95],[3.7,.95],[6.4,.12],[7,.12],[9.7,.95],[10.4,.95],[13.4,0]]},
 {x:-6.2,z:55.4,w:5.4,turn:-PI/2,line:[[0,0],[4.8,1.7],[8.4,1.7],[13.2,0]]}
]
// The two washes cross at camp. They meander independently of the high lines.
export function wash(x,z){
 return min(abs(x-5*sin(z*.083)-3*sin(z*.18)),abs(z-6*sin(x*.094)+2*sin(x*.24)))
}
// Distance to the nearest open way through the outcrops: the washes, the two
// ridges and the trails up their flanks.
export function openLane(x,z){
 const spine=min(abs(x-48+6*sin(z*.115))+max(0,z-1),abs(x+52-4*sin(z*.18))+max(0,-z-1))
 const flank=min(abs(x+46)+max(0,z-1),abs(x-54)+max(0,-z-1))
 return min(spine-(x>0?2*smooth(-z,48,66):0),flank,wash(x,z))
}
const plateau=(d,w)=>1-smooth(d,0,w)
// The wall of rock round the land, by how far out it is.
const rim=(x,z)=>{const sway=2*sin(z*.25)+1.7*sin(x*.22);return edge=>smooth(edge+sway,89,104)*(12+2.2*sin(x*.3+z*.4))+smooth(edge,99,106)*10}
function relief(x,z){
 const d=wash(x,z),r=hypot(x,z)
 const roll=1.34*sin(x*.083)*cos(z*.074)+.71*sin(.19*x+.12*z)
 let h=roll+.25*sin(z*.56+x*.22)+.13*cos(x*.92-z*.66)
 // NW: successive sandstone benches, shallower along the west flank.
 const north=-z+sin(.24*x)*1.6
 const west=plateau(abs(x+46)-12,19)
 for(let i=0;i<8;i++){
  const start=17+6.6*i
  h+=west*(.94*smooth(north,start,start+3.8)+.3*smooth(north,start+3.6,start+4.3))
 }
 // NE: a high spine with a winding, narrow crown and two saddles.
 const lateral=abs(x-48-6*sin(z*.115))
 h*=1-.7*plateau(lateral-2,5)*plateau(abs(z+52)-23,21)
 h+=(8.6+1.23*cos(z*.19))*plateau(lateral-2.3-2*smooth(-z,48,66),13)*plateau(abs(z+52)-15,31)
 // SW: twin fins leave a tight twisting slot with side exits.
 const slot=x+52-4*sin(z*.18)
 h+=9*plateau(abs(abs(slot)-10)-1.6,7.1)*plateau(abs(z-49)-17,15)*(.48+.52*smooth(abs(z-47),1,7))
 // SE: alternating diagonal shelves load opposing wheels.
 h+=plateau(hypot(x-54,z-49)-16,19)*(2.2+(.32+.26*smooth(abs(x-54),1,7))*sin(x*1.05+z*.42)*cos(z*.87)+.13*sin(z*2.31))
 const basin=plateau(hypot(x*.75,z-76)-12,15)
 h=h*(1-basin)-basin*1.9
 const easy=smooth(d,2,13)
 h=h*(.45+.55*easy)+easy*1.6
 h+=16*plateau(hypot(x*.87,z+84)-9,36)
 // South of the ridge the ground follows the rally road.
 const beyond=smooth(z,100,111)
 if(beyond)h+=(valley(x,z)+.55*roll+.2*sin(z*.56+x*.22)-h)*beyond
 const wall=rim(x,z)
 // A lower ridge splits the two halves. The pass follows the wash through it.
 const gap=smooth(abs(x-5*sin(z*.083)-3*sin(z*.18)),4,12)
 h+=max(wall(max(abs(x),-z,z-90)),gap*wall(98-abs(z-98)))
 return smooth(r,2,11)*h+.038*sin(4*x+2*z)*cos(z*2.4)
}

const raked=cartonJumps.map(j=>{const long=j.line.at(-1)[0],z=j.z+long/2;return {...j,mid:z,long,y:relief(j.x,z)}})
// How far a spot is from the nearest one: below zero under it.
export const jumpGap=(x,z)=>raked.reduce((d,j)=>min(d,max(abs(x-j.x)-j.w/2,abs(z-j.mid)-j.long/2)),Infinity)
const rake=(x,z,h)=>{for(const j of raked){const d=max(abs(x-j.x)-j.w/2,abs(z-j.mid)-j.long/2);if(d<5.6)h+=(j.y-h)*(1-smooth(d,1.5,5.6))}return h}
// The spring lies in a hollow with a level rim.
const hollow=(x,z,h)=>{
 // The camper stands on a level patch.
 const out=max(abs(x-camper.x)-4.4,abs(z-camper.z)-7)
 // So do the fire and what stands around it.
 const round=hypot(x-camp.x,z-camp.z)
 if(round<camp.level+3.4)h+=(camp.y-h)*(1-smooth(round,camp.level,camp.level+3.4))
 if(out<4)return h+(camper.y-h)*(1-smooth(out,0,4))
 if(abs(x-spring.x)>14||abs(z-spring.z)>14)return h
 const d=springGap(x,z)
 if(d>6)return h
 return h+(spring.level+.16*smooth(d,-.4,1.6)-spring.depth*(1-smooth(d,-2.6,.3))-h)*(1-smooth(d,1.4,6))
}
function onCartons(x,z){
 for(const j of raked){
  const s=z-j.z
  if(abs(x-j.x)>j.w/2||s<0||s>j.long)continue
  const i=max(1,j.line.findIndex(([a])=>a>=s)),[a,p]=j.line[i-1],[b,q]=j.line[i]
  return j.y+p+(q-p)*(s-a)/(b-a)
 }
 return -Infinity
}
export function buildWorld(){
 const job=worldSteps()
 let result
 do{result=job.next()}while(!result.done)
 return result.value
}
export function* worldSteps(){
 const terrain=new T.PlaneGeometry(extent*2,extent+south,cells,rows).rotateX(-Math.PI/2)
 const pos=terrain.attributes.position,stride=cells+1
 for(let i=0;i<pos.count;i++)pos.setZ(i,floor(i/stride)*(extent+south)/rows-extent)
 const hills=new Float32Array(pos.count)
 let seed=237
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 let left=-extent,top=-extent,row=stride,into=hills
 const stamp=(x,z,r,h,k)=>{
  const u=(x-left)/.3,v=(z-top)/.3,w=r/.3
  for(let j=Math.ceil(v-w);j<=v+w;j++)for(let i=Math.ceil(u-w);i<=u+w;i++){
   const dx=(i-u)/w,dz=(j-v)/w
   const q=(dx+dz*sin(k)*.56)**2+dz*dz*(1+.88*cos(k*.72)**2)+.07*sin(i*.4)*cos(j*.48)
   if(q>1)continue
   const idx=j*row+i
   into[idx]=max(into[idx],h*min(.85+dx*.13,(1-q)*1.12)*(.96+.04*sin(i*.94+j*.57)))
  }
 }
 // Stamp rock outcrops into the mesh itself so a tire can climb each face.
 for(let k=0;k<1450;k++){
  if(k%128===0)yield
  const x=rand()*188-94,z=rand()*188-94,d=wash(x,z)
  if(hypot(x,z)<8||d<3.8||hypot(x*.75,z-76)<15)continue
  if((z>15&&abs(x+52-4*sin(z*.18))<8)||(z< -12&&abs(x-48-6*sin(z*.115))<7))continue
  const garden=hypot(x-54,z-49)<30
  const r=min(d-2,garden?1+rand()*1.9:1.1+rand()**3*6)
  const h=r*(.25+rand()*(garden?.39:.94))
  stamp(x,z,r,h,k)
 }
 // The rally valley has its own outcrops, so the older trails never change.
 let turn=911
 const roll=()=> (turn=turn*16807%2147483647)/2147483647
 for(let k=0;k<760;k++){
  if(k%64===0)yield
  const x=roll()*188-94,z=106+roll()*82,size=1.1+roll()**2.4*6.4,h=roll(),room=rallyGap(x,z)-rallyHalf-1.6
  if(room<1||abs(x-4)<9&&z<113)continue
  const r=min(size,room)
  stamp(x,z,r,r*(.3+h*.9),k)
 }
 const colors=new Float32Array(pos.count*3)
 // Not colors: how much rock there is, and how light it is. sandstone() paints with them.
 for(let i=0;i<pos.count;i++){
  if(i%4096===0)yield
  const x=pos.getX(i),z=pos.getZ(i)
  // Keep alternate approaches open through the outcrops.
  const corridor=openLane(x,z)
  const road=rallyRoad(x,z)
  const beyond=smooth(z,103,110)
  hills[i]*=max(beyond,smooth(corridor,1.9,5.4))
  let h=relief(x,z)+hills[i]
  if(road)h+=(road.y+.022*sin(x*2.3+z*1.7)*cos(z*2.9-x)-h)*road.blend
  h=hollow(x,z,rake(x,z,byCourse[0].bed(x,z,h)))
  pos.setY(i,h)
  colors[i*3]=min(1,max(smooth(wash(x,z),1,10),beyond)*(1-(road?.blend??0))*.69+hills[i]*.39*(1-(road?.blend??0)))
  // Darker where the sand is wet.
  colors[i*3+1]=(.93+.05*sin(h*2.6)+.06*cos(.32*x+z*.21))*(hypot(x-spring.x,z-spring.z)<12?.62+.38*smooth(springGap(x,z),.1,1.7):1)
  colors[i*3+2]=road?.blend??0
 }
 terrain.setAttribute('color',new T.BufferAttribute(colors,3))
 const west=heightField(pos.array,cells,rows,-extent,-extent)
 yield
 // Planned on the ground as it was, so that everything keeps its place.
 const first=scatter(west)
 yield
 // The ways into Geyser Basin, cut through the wall in the east.
 for(const way of ways){const [a,,b]=[way.line[0],0,way.line.at(-1)];way.ends=[west(...a),basinRelief(...b,rim(...b))]}
 const cut=new Uint8Array(pos.count)
 for(let j=0;j<=rows;j++)for(let i=floor((66+extent)/.3);i<=cells;i++){
  const k=j*stride+i,x=pos.getX(k),z=pos.getZ(k),h=pos.getY(k),y=cutWays(x,z,h)
  if(y>h-.004)continue
  pos.setY(k,y);cut[k]=1
  const at=wayAt(x,z),wall=smooth(at.d-at.way.half,-.4,1.2)
  colors[k*3]+=(.08+.62*wall-colors[k*3])*min(1,(h-y)*3);colors[k*3+1]=.93+.05*sin(y*2.6)+.06*cos(.32*x+z*.21)
 }
 const near=(x,z,r)=>{
  if(x<62)return false
  for(let u=-r;u<=r;u+=.3)for(let v=-r;v<=r;v+=.3){const i=Math.round((x+u+extent)/.3),j=Math.round((z+v+extent)/.3);if(i<=cells&&j>=0&&j<=rows&&cut[j*stride+i])return true}
  return false
 }
 first.things=first.things.filter(o=>!near(o.x,o.z,min(3,o.s*.4)));first.posts=first.posts.filter(([x,z,r])=>!near(x,z,min(3,r)))
 yield
 // ---- Geyser Basin ----
 const land=new T.PlaneGeometry(basin.x1-basin.x0,basin.z1-basin.z0,basin.cols,basin.rows).rotateX(-PI/2)
 land.deleteAttribute('uv')
 const P=land.attributes.position,line=basin.cols+1,tint=new Float32Array(P.count*3)
 into=new Float32Array(P.count);left=basin.x0;top=basin.z0;row=line
 let dice=4181
 const cast=()=> (dice=dice*16807%2147483647)/2147483647
 for(let k=0;k<1250;k++){
  if(k%64===0)yield
  const x=118+cast()*124,z=-86+cast()*196,size=1.1+cast()**2.6*6.2,h=cast(),r=min(size,basinRoom(x,z)-.4,z>0?basin.z1-2-z:z-basin.z0-2,x-111)
  if(r>.9)stamp(x,z,r,r*(.3+h*.85),k)
 }
 for(let i=0;i<P.count;i++){
  if(i%4096===0)yield
  const x=basin.x0+(i%line)*.3,z=basin.z0+floor(i/line)*.3
  P.setX(i,x);P.setZ(i,z)
  const seam=smooth(x,108,121),wall=rim(x,z),gap=copperGap(x,z)
  let h=seam<1?relief(x,z):0,rock=(1-seam)*max(smooth(wash(x,z),1,10),smooth(z,103,110)),road=0
  if(seam>0)h+=(basinRelief(x,z,wall)-h)*seam
  h=byCourse[0].bed(x,z,h+into[i])
  rock+=smooth(gap,9,22)*seam
  let lift=into[i]*.39
  for(const lane of copperRoads(x,z)??[]){
   h+=(lane.y+.022*sin(x*2.3+z*1.7)*cos(z*2.9-x)-h)*lane.blend
   road=max(road,lane.blend);rock*=1-lane.blend
  }
  const y=cutWays(x,z,h)
  if(y<h-.004){const at=wayAt(x,z);rock+=(.1+1*smooth(at.d-at.way.half,-.4,1.2)-rock)*min(1,(h-y)*3);h=y}
  P.setY(i,h)
  tint[i*3]=min(1,rock*.69+lift*(1-road))
  // Pale crust round the hot water.
  let crust=1-smooth(prismGap(x,z),1.5,9)
  for(const g of geysers)crust=max(crust,1-smooth(hypot(x-g.x,z-g.z),g.r*.9,g.r*2.1))
  tint[i*3]*=1-crust;tint[i*3+1]=(.93+.05*sin(h*2.6)+.06*cos(.32*x+z*.21))*(1+.5*crust);tint[i*3+2]=max(road,crust)
 }
 land.setAttribute('color',new T.BufferAttribute(tint,3))
 // Both nets have the same points along the seam.
 for(let j=0;j<=basin.rows;j++){const a=j*line,b=(j+round((basin.z0+extent)/.3))*stride+cells;P.setXYZ(a,pos.getX(b),pos.getY(b),pos.getZ(b));for(const n of [0,1,2])tint[a*3+n]=colors[b*3+n]}
 terrain.deleteAttribute('uv')
 terrain.computeVertexNormals();land.computeVertexNormals()
 const N=terrain.attributes.normal,M=land.attributes.normal
 for(let j=0;j<=basin.rows;j++){
  const a=j*line,b=(j+round((basin.z0+extent)/.3))*stride+cells,x=N.getX(b)+M.getX(a),y=N.getY(b)+M.getY(a),z=N.getZ(b)+M.getZ(a),l=hypot(x,y,z)
  N.setXYZ(b,x/l,y/l,z/l);M.setXYZ(a,x/l,y/l,z/l)
 }
 const east=heightField(P.array,basin.cols,basin.rows,basin.x0,basin.z0)
 // Beyond the edges the nearer of the two goes on level.
 const floorAt=(x,z)=>x-extent>max(0,basin.z0-z,z-basin.z1)?east(x,z):west(x,z)
 for(const g of geysers)g.y=floorAt(g.x,g.z)
 // Loose sandstone relative to dry wood. The race tracks are packed dirt.
 floorAt.grip=(x,z)=>abs(rallyLine(x,z))<rallyHalf||abs(copperLine(x,z))<copperHalf||onBridge(x,z,Infinity)?1:.96
 // `ground` is the bare desert, without the trials built over it.
 yield
 // Fallen trees, branches and boulders are ground as well.
 const second=scatter(floorAt,basinArea),wild=floorAt.planned=stand(floorAt,{things:[...first.things,...second.things],posts:[...first.posts,...second.posts]})
 yield
 const lying=layField(wild.things,floorAt)
 const jumps=(x,z,y,head)=>max(floorAt(x,z),onCartons(x,z),lying(x,z),bridgeTop(x,z,y,head));jumps.grip=floorAt.grip;jumps.roof=bridgeRoof
 const height=byCourse[0].over(jumps)
 height.ground=floorAt
 return {terrain,land,height,wild}
}

// Shared vertex buffers, independent index ranges for frustum culling. Each tile
// has coarser versions of itself for when it is far away, see distance.js.
const SIDE=60
// With `shade` a tile also carries its first coarser version behind its own corners,
// for `coarseShadow`.
// The normals take 8 bytes a corner instead of 12.
export function tiles(terrain,wide=cells,shade=false){
 const own={...terrain.attributes},{normal}=own
 if(normal){
  const short=new Int16Array(normal.count*4)
  for(let i=0;i<normal.count;i++){short[i*4]=round(normal.getX(i)*32767);short[i*4+1]=round(normal.getY(i)*32767);short[i*4+2]=round(normal.getZ(i)*32767)}
  own.normal=new T.BufferAttribute(short,4,true)
 }
 const pieces=[],indices=terrain.index.array,line=wide+1,P=terrain.attributes.position,box=new T.Box3(),v=new T.Vector3()
 for(let row=0;row<indices.length/6/wide;row+=SIDE)for(let col=0;col<wide;col+=SIDE){
  const shape=index=>{
   const g=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(own))g.setAttribute(name,attr)
   g.setIndex(new T.BufferAttribute(new Uint32Array(index),1))
   return g
  }
  const part=new Uint32Array(SIDE*SIDE*6)
  for(let i=0;i<SIDE;i++){
   const start=((row+i)*wide+col)*6
   part.set(indices.subarray(start,start+SIDE*6),i*SIDE*6)
  }
  const g=shape(part),first=row*line+col
  box.makeEmpty()
  for(let i=0;i<=SIDE;i++)for(let j=0;j<=SIDE;j++)box.expandByPoint(v.fromBufferAttribute(P,first+i*line+j))
  const ball=g.boundingSphere=box.getBoundingSphere(new T.Sphere())
  g.userData.coarser=[2,4].map(step=>{const c=shape(coarse(first,line,step));c.boundingSphere=ball;return c})
  if(shade){
   // One list for both, so the coarser version costs no memory of its own.
   const c=g.userData.coarser[0],near=part.length,more=c.index.count,both=new Uint32Array(near+more)
   both.set(part);both.set(c.index.array,near)
   const index=new T.BufferAttribute(both,1)
   g.setIndex(index).setDrawRange(0,near);c.setIndex(index).setDrawRange(near,more);g.userData.shade=[near,more]
  }
  pieces.push(g)
 }
 return pieces
}
// Shadows show no difference between the ground and its first coarser version, which
// has a quarter of the triangles.
export function coarseShadow(mesh){
 mesh.onBeforeShadow=(gl,o,cam,sun,g)=>{if(g.userData.shade)g.setDrawRange(...g.userData.shade)}
 mesh.onAfterShadow=(gl,o,cam,sun,g)=>{if(g.userData.shade)g.setDrawRange(0,g.userData.shade[0])}
}
// The same tile in squares of `step` cells. Its rim keeps every corner, so there is
// no gap beside a tile with more detail.
export function coarse(first,line,step){
 const list=[],at=(i,j)=>first+i*line+j
 for(let i=0;i<SIDE;i+=step)for(let j=0;j<SIDE;j+=step){
  const n=i+step,m=j+step
  if(i&&j&&n<SIDE&&m<SIDE){list.push(at(i,j),at(n,j),at(i,m),at(n,j),at(n,m),at(i,m));continue}
  // Once round the square, with every corner that lies on the rim.
  const ring=[],run=(on,point)=>{for(let s=0;s<step;s+=on?1:step)ring.push(point(s))}
  run(j===0,s=>at(i+s,j));run(n===SIDE,s=>at(n,j+s));run(m===SIDE,s=>at(n-s,m));run(i===0,s=>at(i,m-s))
  const middle=at(i+step/2,j+step/2)
  ring.forEach((a,k)=>list.push(middle,a,ring[(k+1)%ring.length]))
 }
 return list
}
