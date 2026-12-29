// Writes the layout of the Physics Lab, the hall south of the Proving Ground where
// every part of the handling is measured. Unreal builds the same place from the same file.
//   node tools/build-physics-lab.mjs [--check]
// ridgeline/app/data/physics-lab.json is for other programs, physicslabdata.js holds
// the same for the game (older browsers cannot import JSON). Never edit those two:
// change this file, raise `version` when a shape, place or grip changes, and run it.
import fs from 'node:fs'
const {PI,sin,cos,tan,sqrt,min,max}=Math,rad=a=>a*PI/180
export const version=1
const WIDE=8,FIRST=126,START=136
const stations=[],solids=[],loose=[],surfaces=[]
const round=v=>typeof v==='number'?+v.toFixed(4)+0:Array.isArray(v)?v.map(round):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,round(x)])):v
// `clear` is what must stay empty for a run: from the run-up to where a vehicle stops.
function station(id,group,name,start,more={}){
 const {x,z,yaw=0,runup=0}=start,{to=z-40,half=WIDE/2,high=6,...values}=more
 stations.push({id,group,name,start:{x,y:0,z,yaw},runup,clear:{min:[x-half,0,min(to,z)],max:[x+half,high,max(to,z)+runup]},...values,solids:[]})
}
const put=(at,id,solid)=>{solids.push({id,station:at,...solid});stations.find(s=>s.id===at).solids.push(id)}
const box=(at,id,part,center,size)=>put(at,id,{form:'box',part,center,size,yaw:0,pitch:0,roll:0})
const cylinder=(at,id,part,center,radius,height,axis)=>put(at,id,{form:'cylinder',part,center,radius,height,axis})

// A closed solid from rows of points on its top. It goes straight down to the floor.
function sheet(at,id,part,rows){
 const vertices=[],indices=[],n=rows[0].length,add=p=>vertices.push(p)-1
 const top=rows.map(r=>r.map(add)),low=rows.map(r=>r.map(([x,,z])=>add([x,0,z])))
 const tri=(a,b,c,out)=>{
   const [p,q,r]=[a,b,c].map(i=>vertices[i]),u=q.map((v,i)=>v-p[i]),v=r.map((w,i)=>w-p[i])
   const m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
   if(Math.hypot(...m)<1e-9)return
   indices.push(...m[0]*out[0]+m[1]*out[1]+m[2]*out[2]<0?[a,c,b]:[a,b,c])
 }
 const away=(a,b)=>{const p=vertices[a],q=vertices[b];return [p[0]-q[0],0,p[2]-q[2]]}
 const quad=(a,b,c,d,out)=>{tri(a,b,c,out);tri(a,c,d,out)}
 for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){
   quad(top[i-1][j-1],top[i-1][j],top[i][j],top[i][j-1],[0,1,0])
   quad(low[i-1][j-1],low[i-1][j],low[i][j],low[i][j-1],[0,-1,0])
 }
 for(let i=1;i<rows.length;i++)for(const [j,k] of [[0,1],[n-1,n-2]])quad(top[i-1][j],top[i][j],low[i][j],low[i-1][j],away(low[i][j],low[i][k]))
 for(let j=1;j<n;j++)for(const [i,k] of [[0,1],[rows.length-1,rows.length-2]])quad(top[i][j-1],top[i][j],low[i][j],low[i][j-1],away(low[i][j],low[k][j]))
 put(at,id,{form:'mesh',part,vertices,indices})
}
// The same line of [distance, height] all the way across, from z in direction `way`.
const profile=(at,id,part,x0,x1,z,line,way=-1)=>sheet(at,id,part,line.map(([d,h])=>[[x0,h,z+way*d],[x1,h,z+way*d]]))
const lane=(at,id,part,x,z,line,w=WIDE)=>profile(at,id,part,x-w/2,x+w/2,z,line)

// ---- Level ground -------------------------------------------------------------------
export const hall={x0:-62.3,x1:230,z0:64,z1:192}
const field={x0:-60,x1:214,z0:131,z1:191}
station('flat','flat','Flat field',{x:-56,z:161,yaw:-PI/2},{to:161,half:0})
Object.assign(stations.at(-1),{runup:0,clear:{min:[field.x0,0,field.z0],max:[field.x1,40,field.z1]}})
station('runway','air','Runway',{x:0,z:182,yaw:-PI/2},{to:182})
Object.assign(stations.at(-1),{clear:{min:[-4,0,176],max:[60,40,188]},strip:{center:[28,0,182],length:60,width:12}})
surfaces.push({name:'tarmac',grip:1,everywhere:true})
for(const [id,name,x,parts] of [['grip-split','Half ice',62,[['ice',.3,-6,0]]],['grip-60','Wet floor',75,[['wet',.6,-6,6]]],['grip-30','Ice',88,[['ice',.3,-6,6]]]]){
 station(id,'grip',name,{x,z:START,runup:54},{to:66,half:6})
 for(const [surface,grip,a,b] of parts)surfaces.push({name:surface,grip,station:id,min:[x+a,66],max:[x+b,FIRST]})
}

// ---- Slopes ---------------------------------------------------------------------------
for(const [i,a] of [15,25,35,45].entries()){
 const x=138+9*i,run=20*cos(rad(a)),h=20*sin(rad(a))
 station('grade-'+a,'grades',a+'° climb',{x,z:START,runup:50},{to:66,high:h+6,degrees:a,slope:20,rise:h})
 lane('grade-'+a,'grade-'+a,'ramp',x,FIRST,[[0,0],[run,h],[run+8,h],[2*run+8,0]])
}
// Across a slope. The first and last 8 units turn from level to tilted. `down` is the
// side of the low edge: -1 is west.
for(const [a,x,down] of [[15,100.5,-1],[25,108.5,1],[35,119.5,-1],[45,127.5,1]]){
 station('side-'+a,'sides',a+'° side slope',{x,z:START,runup:50},{to:66,high:14,degrees:a,down,long:30})
 const rows=[]
 for(let s=0;s<=46;s+=s<8||s>=38?1:30){
   const t=min(1,s/8,(46-s)/8),k=t*t*(3-2*t)
   rows.push([0,1,2,3,4].map(j=>{const u=-4+2*j;return [x+u,(down<0?u+4:4-u)*tan(rad(a))*k,FIRST-s]}))
 }
 sheet('side-'+a,'side-'+a,'ramp',rows)
}

// ---- Steps and bumps ----------------------------------------------------------------------
for(const [x,list] of [[10,[[10,126,136],[20,108,117],[35,90,99]]],[20,[[50,126,136],[80,108,117]]]])for(const [h,z,start] of list){
 const id='step-'+h
 station(id,'steps','Step '+h/100,{x,z:start},{to:z-9,height:h/100,deep:6})
 box(id,id,'step',[x,h/200,z-3],[WIDE,h/100,6])
}
station('bump','bumps','One bump',{x:30,z:START,runup:50},{to:116,radius:.3})
cylinder('bump','bump','rod',[30,0,FIRST],.3,WIDE,'x')
station('twist','bumps','Twist ramp',{x:30,z:122},{to:98,degrees:20,side:'left'})
profile('twist','twist','ramp',27.8,29.8,114,[[0,0],[8*cos(rad(20)),8*sin(rad(20))]])
station('cross','bumps','Left and right',{x:30,z:103.5},{to:72,radius:.3,spacing:2,count:8})
for(let i=0;i<8;i++)cylinder('cross','cross-'+(i+1),'rod',[30+(i%2?2:-2),0,95-2*i],.3,3.8,'x')
station('whoops','bumps','Whoops',{x:40,z:START,runup:50},{to:70,length:5,height:.35,count:8})
lane('whoops','whoops','ramp',40,FIRST,Array.from({length:161},(_,i)=>[i/4,.175*(1-cos(i/4*2*PI/5))]))
station('washboard','bumps','Rods',{x:50,z:START,runup:50},{to:80,count:16,spacing:1.9})
for(let i=0;i<16;i++)cylinder('washboard','rod-'+(i+1),'rod',[50,0,FIRST-1.9*i],.1+.013*i,WIDE,'x')

// ---- Jumps and drops ------------------------------------------------------------------------
for(const [a,h,x] of [[10,.6,175.5],[20,1.4,185],[30,2.4,194.5]]){
 station('kicker-'+a,'jumps',a+'° kicker',{x,z:START,runup:54},{to:66,high:24,degrees:a,rise:h})
 lane('kicker-'+a,'kicker-'+a,'ramp',x,FIRST+4,[[0,0],[h/tan(rad(a)),h]])
}
for(const [h,x] of [[1,204.5],[2.5,214],[5,223.5]]){
 const id='drop-'+h*100,run=h/tan(rad(20))
 station(id,'drops','Drop '+h,{x,z:START},{to:66,high:h+6,height:h,edge:FIRST-run-10})
 lane(id,id,'ramp',x,FIRST,[[0,0],[run,h],[run+10,h]])
}

// ---- Curved ---------------------------------------------------------------------------------------
{
 const R=14,X=-42,Z=85,LEAD=16,rows=[],width=[-4,-2,0,2,4]
 station('bend','curved','Banked turn',{x:X+R,z:START,runup:50},{to:66,radius:R,degrees:30,turn:'left',exit:{x:X-R,z:Z+LEAD}})
 const row=(at,k)=>rows.push(width.map(u=>{const [x,z]=at(R+u);return [x,(u+4)*tan(rad(30))*k,z]})),ease=t=>t*t*(3-2*t)
 for(let s=0;s<LEAD;s++)row(r=>[X+r,Z+LEAD-s],ease(s/LEAD))
 for(let i=0;i<=60;i++){const a=i*PI/60;row(r=>[X+r*cos(a),Z-r*sin(a)],1)}
 for(let s=1;s<=LEAD;s++)row(r=>[X-r,Z+s],ease(1-s/LEAD))
 sheet('bend','bend','ramp',rows)
}
station('quarter','curved','Quarter pipe',{x:223,z:172,yaw:PI,runup:0},{to:191.5,high:12,radius:8})
stations.at(-1).clear={min:[218,0,150],max:[228,14,191.5]}
profile('quarter','quarter','ramp',218,228,184,[...Array.from({length:29},(_,i)=>[i/4,8-sqrt(64-(i/4)**2)]),[7.5,8-sqrt(15)]],1)

// ---- Walls and loose things ---------------------------------------------------------------------------
station('wall','walls','Crash wall',{x:-42,z:START,runup:54},{to:104,half:6})
box('wall','wall','wall',[-42,1.5,103.5],[12,3,1])
station('wall-angled','walls','Crash wall at 30°',{x:-42-24*tan(rad(30)),z:128,yaw:-rad(30)},{to:104,half:16,degrees:30})
stations.at(-1).solids.push('wall')
station('post','walls','Post',{x:0,z:87},{to:70,radius:.5})
cylinder('post','post','post',[0,1.5,78],.5,3,'y')
station('ceiling','walls','Low ceiling',{x:20,z:99},{to:78,under:2.2})
box('ceiling','ceiling','ceiling',[20,2.35,87],[WIDE,.3,6])
for(const [i,[u,v]] of [[-1,-1],[1,-1],[-1,1],[1,1]].entries())cylinder('ceiling','ceiling-leg-'+(i+1),'post',[20+u*3.75,1.1,87+v*2.75],.2,2.2,'y')
const stand=(kind,name,z,start,mass,friction,shapes,more={})=>{
 station('loose-'+kind,'loose',name,{x:0,z:start},{to:z-7});loose.push({id:'loose-'+kind,station:'loose-'+kind,kind,start:{x:0,y:0,z,yaw:0},mass,friction,bounce:.18,shapes,...more})
}
stand('box','Push a box',120,START,.4,.6,[{form:'box',center:[0,.5,0],size:[1,1,1]}])
stand('ball','Push a ball',111,118,.2,.5,[{form:'sphere',center:[0,.5,0],radius:.5}])
stand('cone','Hit a cone',102,109,.07,.7,[{form:'box',center:[0,.06,0],size:[.86,.12,.86]},{form:'cylinder',center:[0,.43,0],radius:.25,height:.62,axis:'y'},{form:'cylinder',center:[0,1.04,0],radius:.12,height:.6,axis:'y'}],{compound:'shapes[0] is 5 times as dense as the others'})
stand('block','Push a heavy block',93,100,2,.7,[{form:'box',center:[0,.5,0],size:[1.6,1,1]}])

export const layout=round({
 name:'Ridgeline Physics Lab',version,
 units:'Metres, kilograms, radians. y is up. Yaw 0 looks toward -z and grows to the left (counterclockwise from above). Angles named `degrees` are in degrees.',
 notes:['The floor is level at y 0 over the whole hall.','mesh: closed, triangles counterclockwise seen from outside, flat faces, straight sides.','box: center and full size. cylinder: center, radius and full height along its axis; rods lie half in the floor. sphere (loose things only): center and radius.','Solids never use pitch or roll (always 0) and at present no yaw either. If they ever do: yaw about y first, then pitch about the turned x axis, then roll about the turned z axis.','Centers of the shapes of a loose thing are measured from its start point, on the floor under it.','bounce and friction of loose things are those of the web game; mass is on the scale of the web vehicles, whose masses are in its models.','Solids have grip 1. `grip` multiplies the tire grip of a vehicle.'],
 bounds:{min:[hall.x0,0,hall.z0],max:[hall.x1,40,hall.z1]},field:{min:[field.x0,field.z0],max:[field.x1,field.z1]},gravity:9.81,
 surfaces,stations,solids,loose
})
const line=v=>JSON.stringify(v)
const json='{\n'+Object.entries(layout).map(([k,v])=>`"${k}":`+(Array.isArray(v)&&typeof v[0]==='object'?'[\n'+v.map(o=>' '+line(o)).join(',\n')+'\n]':line(v))).join(',\n')+'\n}\n'
const files={'ridgeline/app/data/physics-lab.json':json,'ridgeline/app/physicslabdata.js':'// Written by tools/build-physics-lab.mjs, the same as data/physics-lab.json. Do not edit.\nexport default '+json}
if(process.argv[1]&&import.meta.url.endsWith('/'+process.argv[1].split(/[\\/]/).at(-1))){
 const root=new URL('../',import.meta.url)
 for(const [name,text] of Object.entries(files)){
   if(process.argv.includes('--check')){if(fs.readFileSync(new URL(name,root),'utf8')!==text){console.error(name+' is out of date');process.exitCode=1}}
   else fs.writeFileSync(new URL(name,root),text)
 }
 console.log(`${stations.length} stations, ${solids.length} solids, ${loose.length} loose, ${(json.length/1024).toFixed(0)} KB`)
}
export {files}
