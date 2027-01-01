// Apex 27, our own race car. The same model as in the Unreal game (scripts/vehicles/models/apex.js there).
// One unit is 5 mm: y = 0 on the ground at ride height, z = 0 midway between the axles, nose toward -z.
import * as T from 'three'
import {mat} from './vehicle.js'
import {facet,decal} from './whirligust.js'
import {word} from './livery.js'
import {lighter} from './bodyparts.js'
import {finishes,smooth,range,group,mesh,box,sheet,bake,sweep,rod,ball,lathe,barrel,screw,plate,tire,sidewall,turned,driver,aerofoil,sheetOf,liveryPaint,key,stickers,area,assemble,small} from './rigkit.js'
const {PI,sin,cos,abs,min,max,hypot,sign,floor,sqrt}=Math,tau=2*PI
const UNIT=.005,HUB=44.6,AXLE=146,ARCH={y:47,r:54},FRONT=-234,REAR=236,EDGE=9
const CREAM=0xfff2d5,ORANGE=0xff5016

// ---- Surfaces ---------------------------------------------------------------------
// Stations are [z, [[x,y], ...]] from the lower edge up to the middle of the car. Smooth both ways.
function hull(stations){
 const n=stations[0][1].length,zs=stations.map(s=>s[0]),N=zs.length
 const lines=range(0,n-1,n-1).map(k=>[0,1].map(j=>{
  const v=stations.map(s=>s[1][k][j]),d=v.slice(1).map((q,i)=>(q-v[i])/(zs[i+1]-zs[i])),t=v.map((_,i)=>!i?d[0]:i===N-1?d.at(-1):d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))
  return z=>{let i=0;while(i<N-2&&z>zs[i+1])i++;const h=zs[i+1]-zs[i],u=min(1,max(0,(z-zs[i])/h));return (2*u**3-3*u*u+1)*v[i]+(u**3-2*u*u+u)*h*t[i]+(3*u*u-2*u**3)*v[i+1]+(u**3-u*u)*h*t[i+1]}
 }))
 const corner=(k,z)=>{
  if(k<0){const a=corner(0,z),b=corner(1,z);return [2*a[0]-b[0],2*a[1]-b[1]]}
  if(k>=n){const b=corner(2*n-2-k,z);return [-b[0],b[1]]}
  return lines[k].map(f=>f(z))
 }
 const flat=(z,c)=>{const k=min(n-2,max(0,floor(c))),t=c-k,p=[-1,0,1,2].map(i=>corner(k+i,z));return [0,1].map(j=>.5*(2*p[1][j]+(p[2][j]-p[0][j])*t+(2*p[0][j]-5*p[1][j]+4*p[2][j]-p[3][j])*t*t+(3*p[1][j]-p[0][j]-3*p[2][j]+p[3][j])*t**3))}
 // e is the side, -1 left and 1 right. lift moves out along the skin.
 const at=(z,c,lift=0)=>{
  const [x,y]=flat(z,c);if(!lift)return [x,y]
  const a=flat(z,max(0,c-.03)),b=flat(z,min(n-1,c+.03)),l=hypot(b[0]-a[0],b[1]-a[1])||1
  return [x+(b[1]-a[1])/l*lift,y-(b[0]-a[0])/l*lift]
 }
 return {at,n}
}
const shape=hull([
 [-234,[[101,31],[105,40],[107,52],[106,65],[97,76],[58,82],[0,84]]],
 [-196,[[111,31],[115,42],[117,58],[116,79],[104,94],[62,89.5],[0,90.5]]],
 [-146,[[117,31],[125,44],[128,64],[127,93],[111,112],[70,99],[0,98]]],
 [-98,[[112,31],[116,42],[119,60],[118,85],[106,104],[68,104],[0,105]]],
 [-50,[[108,31],[110,42],[111,60],[110,84],[102,101],[70,108],[0,110]]],
 [20,[[108,31],[110,42],[111,60],[111,86],[104,104],[72,111],[0,113]]],
 [78,[[112,31],[116,44],[119,62],[119,92],[110,111],[74,115],[0,116]]],
 [146,[[119,31],[127,45],[130,66],[129,98],[114,117.5],[74,118],[0,118]]],
 [196,[[114,33],[121,46],[123,64],[122,93],[111,113],[72,118],[0,119]]],
 [236,[[106,37],[111,48],[113,64],[112,88],[103,106],[68,114],[0,115]]]
])
// The two ends are faces z(x,y); the body's last sections follow them, with a rounded edge between.
const nose=(x,y)=>FRONT+.0019*x*x+.22*max(0,y-56)+.0035*(max(0,y-56))**2-3*smooth(57,51,y)+.25*max(0,37-y)
const stern=(x,y)=>REAR-.0011*x*x-.34*max(0,56-y)-.1*max(0,y-60)+5*smooth(100,113,y)
const near=(z,y)=>min(hypot(z+AXLE,y-ARCH.y),hypot(z-AXLE,y-ARCH.y))-ARCH.r
// A point on the body. s runs from the nose (FRONT) to the tail (REAR), c round the section.
function skin(e,s,c,lift=0){
 const a=max(0,1-(s-FRONT)/EDGE),b=max(0,1-(REAR-s)/EDGE),in_=EDGE*(1-sqrt(max(0,1-max(a,b)**2)))
 let [x,y]=shape.at(s,c,lift-in_*smooth(-.2,.8,c))
 const d=near(s,y),low=smooth(96,60,y);x+=3.2*smooth(16,0,d)*(.35+.65*low)*(c<3.6?1:smooth(4.6,3.6,c))
 const f=smooth(FRONT+110,FRONT,s),g=smooth(REAR-90,REAR,s)
 return [e*x,y,s+f*(nose(x,y)-FRONT)+g*(stern(x,y)-REAR)]
}
const seek=(f,want,a,b)=>{const up=f(b)>f(a);for(let i=0;i<30;i++){const m=(a+b)/2;(f(m)<want)===up?a=m:b=m}return (a+b)/2}
// The same skin by place: on the flank at height y, on top at distance x from the middle.
const flank=(e,z,y,lift=0)=>skin(e,z,seek(c=>shape.at(z,c)[1],y,0,4),lift)
const top=(z,x,lift=0)=>skin(sign(x)||1,z,seek(c=>shape.at(z,c)[0],abs(x),4,6),lift)
const face=(x,y,lift=0)=>[x,y,nose(x,y)-lift],back=(x,y,lift=0)=>[x,y,stern(x,y)+lift]

const cabin=hull([
 [-114,[[88,98],[87,99],[85,100.5],[76,102.5],[0,106]]],
 [-72,[[95,102],[90.5,112],[82,123.5],[73,130],[0,135]]],
 [-36,[[97,103.5],[88.5,126],[77.5,147],[67.5,154],[0,159]]],
 [-10,[[97.5,104.5],[87.5,130],[75,154],[63.5,162.4],[0,167]]],
 [50,[[98,107],[88,131],[75.5,154.6],[64,162.8],[0,167.4]]],
 [84,[[98,109],[89.5,129],[78,148],[67,155.5],[0,159.6]]],
 [122,[[96,112],[90.5,122],[82.5,133],[72,138.6],[0,142]]],
 [166,[[90,115],[88,116],[84,117],[75,118],[0,119.5]]]
])
const roof=(e,z,c,lift=0)=>{const [x,y]=cabin.at(z,c,lift);return [e*x,y,z]}

// Rounded openings: a loop of points and a field that is positive inside.
const hole=(x0,x1,y0,y1,r,{kx=1,ky=1,bend}={})=>{
 const cx=(x0+x1)/2,cy=(y0+y1)/2,w=(x1-x0)/2*kx,h=(y1-y0)/2*ky,off=bend??(()=>0)
 const inside=(x,y)=>{const u=abs((x-cx)*kx)-w+r,v=abs((y-off(x)-cy)*ky)-h+r;return -(hypot(max(u,0),max(v,0))+min(max(u,v),0)-r)}
 const loop=(grow=0,n=9)=>{const out=[];for(const [sx,sy,a] of [[1,1,0],[-1,1,PI/2],[-1,-1,PI],[1,-1,1.5*PI]]){
   for(let i=0;i<=n;i++){const q=a+i/n*PI/2,x=cx+(sx*(w-r)+(r+grow)*cos(q))/kx;out.push([x,cy+(sy*(h-r)+(r+grow)*sin(q))/ky+off(x)])}}
  // Long sides need points of their own to follow the curve of the body.
  return out.flatMap((p,i)=>{const q=out[(i+1)%out.length],l=hypot((q[0]-p[0])*kx,(q[1]-p[1])*ky),k=max(1,Math.ceil(l/3));return range(0,1,k).slice(0,k).map(t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])})}
 return {inside,loop,x0,x1,y0,y1}
}
const both=h=>[-1,1].map(e=>({inside:(x,y)=>h.inside(e*x,y),loop:(...a)=>h.loop(...a).map(([x,y])=>[e*x,y])}))
const outside=list=>(x,y)=>min(...list.map(h=>-h.inside(x,y)))
// Walls and floor behind an opening, and a rubber or painted lip round it.
function recess(p,at,h,depth,wall,floor,{lip,r=.5,shrink=.93}={}){
 const l=h.loop();l.push(l[0]);const c=l.reduce((a,b)=>[a[0]+b[0]/l.length,a[1]+b[1]/l.length],[0,0]),to=(q,t)=>[c[0]+(q[0]-c[0])*t,c[1]+(q[1]-c[1])*t]
 sheet(p,wall,[l.map(q=>at(...q)),l.map(q=>at(...to(q,shrink),-depth))]);if(floor)sheet(p,floor,[0,.5,1].map(t=>l.map(q=>at(...to(q,shrink*t),-depth))))
 if(lip)sweep(p,lip,r,l.slice(0,-1).map(q=>at(...q,.1)),7,true)
}

const LIGHT=hole(61,97,57.5,72,4,{bend:x=>(abs(x)-79)*-.06}),GRILLE=hole(-55,55,57,71.5,4),INTAKE=hole(-60,60,35.5,50,4),DUCT=hole(70,94,36.5,49.5,4)
const NOSE=[GRILLE,INTAKE,...both(LIGHT),...both(DUCT)]
const PANEL=hole(-98,98,70,93,5),MESH=hole(-52,52,46,64,4),TAIL=[PANEL,MESH]
// On the bonnet in [z, x]: two outlets behind the radiator. On the flank in [z, y]: a duct before the rear wheel.
const OUTLET=hole(-171,-127,26,60,5,{bend:z=>(z+150)*.16}),SCOOP=hole(66,84,58,86,5,{bend:z=>(z-75)*.3}),VENT=hole(-88,-76,56,84,4,{bend:z=>(z+82)*.35})
// On the cabin in [z, c], c scaled to about its size in units.
const WIND=hole(-107,-38,-.98,.98,7,{ky:72}),GLASS=hole(60,150,-.97,.97,8,{ky:70}),DOOR=hole(-90,16,.2,2.12,5,{ky:23}),QUARTER=hole(27,118,.22,2.05,6,{ky:23})

// ---- Paint ------------------------------------------------------------------------
const S={x:[-250,250],y:[24,122]}
function sides(e){return {...S,draw(c){
 // Drawn from the nose (left) to the tail; the exporter's u runs along z on both flanks.
 const say=(f,x,w)=>{c.save();if(e>0){c.translate(2*x+w,0);c.scale(-1,1)}f(x,w);c.restore()}
 c.fillStyle=key.paint;c.fillRect(-260,0,520,140)
 area(c,key.black,[[-260,0],[260,0],[260,38],[-260,38]]);area(c,key.accent,[[-260,38],[260,38],[260,40.4],[-260,40.4]]);area(c,key.second,[[-260,41.6],[260,41.6],[260,42.6],[-260,42.6]])
 // Three bands sweep up behind the door to the tail.
 for(const [k,a,b] of [['second',0,15],['accent',18,24],['black',27,30]])area(c,key[k],[[40+a,42.6],[40+b,42.6],[92+b,122],[92+a,122]])
 say((x,w)=>{c.fillStyle=key.black;c.beginPath();c.roundRect(x,52,w,46,3);c.fill();c.fillStyle=key.accent;c.fillRect(x,52,4,46);c.fillRect(x+w-4,52,4,46);word(c,'27',x+8,59,w-16,32,key.second,{weight:.22,lean:.14})},-53,55)
 say((x,w)=>stickers(c,x,44.5,6.4,['TUMBLE TIRES','OLD KETTLE OIL'],w),-72,86)
 say((x,w)=>stickers(c,x,99,6,['HONEY HUBS'],w),176,40)
 say((x,w)=>stickers(c,x,58,6.4,['SIXPENNY SHOCKS'],w),206,26)
}}}
const SHEET=sheetOf({
 left:sides(-1),right:sides(1),
 top:{x:S.x,y:[-122,122],draw(c){
  c.fillStyle=key.paint;c.fillRect(-260,-130,520,260)
  c.fillStyle=key.second;c.fillRect(-260,-23,520,32);c.fillStyle=key.accent;c.fillRect(-260,14,520,9)
  // Under the glass: a black cowl in front and a black shelf behind.
  c.fillStyle=key.black;c.fillRect(-103,-84,60,168);c.fillRect(100,-72,56,144)
  // Number on the bonnet and the roof, read from in front of the car.
  const say=(z,x,turn,f)=>{c.save();c.translate(z,x);c.rotate(turn);f();c.restore()}
  for(const [z,x,k] of [[-213,-50,.8],[16,-46,1.15]])say(z,x,-PI/2,()=>{c.scale(k,k);c.fillStyle=key.second;c.beginPath();c.arc(0,0,14,0,tau);c.fill();c.strokeStyle=key.black;c.lineWidth=1.2;c.beginPath();c.arc(0,0,12.4,0,tau);c.stroke();word(c,'27',-9.4,-7,18.8,14,key.black,{weight:.22,lean:.1})})
  say(16,46,-PI/2,()=>{word(c,'BISCUIT',-17,3,34,7,key.second,{weight:.2});word(c,'AND BOLT',-17,-8,34,7,key.second,{weight:.2})})
 }},
 ends:{x:S.x,y:[24,122],draw(c){
  // Nose from -240 to 0, tail from 0 to 240, both seen from outside.
  c.fillStyle=key.paint;c.fillRect(-260,0,520,140)
  c.fillStyle=key.second;c.fillRect(-125-9,0,32,140);c.fillStyle=key.accent;c.fillRect(-125-23,0,9,140);c.fillStyle=key.second;c.fillRect(125-23,0,32,140);c.fillStyle=key.accent;c.fillRect(125+14,0,9,140)
  area(c,key.black,[[-260,0],[0,0],[0,33],[-260,33]]);area(c,key.black,[[0,0],[260,0],[260,44],[0,44]])
 }}
},7.9)
// Small parts in plain body color: point them at a spot of the sheet that has nothing on it.
const plain=o=>{const u=o.geometry.attributes.uv,q=SHEET.uv('top',-60,-100);for(let i=0;i<u.count;i++)u.setXY(i,...q);return o}

// ---- Body -------------------------------------------------------------------------
function build(){
 const m=finishes(),body=new T.Group(),wing=new T.Group(),carbon=mat(0x15171b,.3,.34,{side:T.DoubleSide}),orange=mat(ORANGE,.1,.32,{side:T.DoubleSide}),cream=mat(CREAM,.05,.34,{side:T.DoubleSide})
 const clear=new T.MeshPhysicalMaterial({color:0xdfe9ee,roughness:.03,metalness:0,transparent:true,opacity:.16,clearcoat:1,side:T.DoubleSide}),seal=mat(0x0c0d0f,0,.6,{side:T.DoubleSide}),cloth=mat(0x1b1d22,0,.9,{side:T.DoubleSide})
 // Phones and low picture quality get a skin of half as many points each way.
 const few=a=>small()?a.filter((_,i)=>!(i%2)||i===a.length-1):a
 const panel=(at,rows,cols,o)=>{const g=facet(at,few(rows),few(cols),o);mesh(body,g,m.paint);mesh(body,g.clone(),m.lining)}
 const S0=[...range(0,EDGE,8).map(t=>FRONT+EDGE*(1-cos(t/EDGE*PI/2))),...range(FRONT+EDGE+2,REAR-EDGE-2,200),...range(0,EDGE,8).map(t=>REAR-EDGE+EDGE*sin(t/EDGE*PI/2))]
 for(const e of [-1,1]){
  const name=e<0?'left':'right'
  panel((s,c)=>skin(e,s,c),S0,range(0,4,36),{turn:e<0,keep:(s,c)=>{const y=shape.at(s,c)[1];return min(near(s,y),-SCOOP.inside(s,y),-VENT.inside(s,y))},uv:(s,c,o)=>SHEET.uv(name,s,o[1])})
  panel((s,c)=>skin(e,s,c),S0,range(4,6,26),{turn:e<0,keep:(s,c)=>{const x=shape.at(s,c)[0];return min(-OUTLET.inside(s,x),max(hypot(max(0,abs(s-20)-96),0)-.01,x-80))},uv:(s,c,o)=>SHEET.uv('top',s,o[0])})
  // Nose and tail: across from the middle to the edge that the skin ends in.
  const rim=(s,at,shift,flip)=>(t,c)=>{const [x,y]=skin(1,s,c);return at(e*x*t,y)}
  const fill=(s,at,shift,mirror,holes,turn)=>panel(rim(s,at),range(0,1,64),range(0,6,60),{turn,keep:(t,c,o)=>outside(holes)(o[0],o[1]),uv:(t,c,o)=>SHEET.uv('ends',shift+mirror*o[0],o[1])})
  fill(FRONT,face,-125,-1,NOSE,e<0);fill(REAR,back,125,1,TAIL,e>0)
  // Rolled edge and liner of each wheel arch.
  for(const z of [-AXLE,AXLE]){
   const low=Math.asin((31.5-ARCH.y)/ARCH.r),ang=range(low,PI-low,64),arc=k=>ang.map(a=>[z+cos(a)*(ARCH.r+k),ARCH.y+sin(a)*(ARCH.r+k)])
   const on=([s,y],lift)=>flank(e,s,min(y,109),lift),edge=arc(.2).map(q=>on(q,.1))
   plain(sweep(body,m.paint,1.5,edge,10))
   const deep=arc(-4).map(([s,y])=>[e*84,y,s]);sheet(body,m.dark,[edge,edge.map((q,i)=>q.map((v,j)=>v+(deep[i][j]-v)*.5)),deep])
   sheet(body,m.dark,[deep,deep.map(([x])=>[x,ARCH.y-10,z])])
  }
  // Skirt, its orange blade and the jacking points.
  const run=range(-88,88,36);sweep(body,carbon,3.4,run.map(z=>flank(e,z,32,.4)),12)
  sheet(body,orange,[29.2,31.2].map(y=>run.map(z=>{const q=flank(e,z,33);return [q[0]+e*(5.6),y,q[2]]})));sheet(body,carbon,[[-6,30],[5.6,29.2],[5.6,27.8],[-6,27.8]].map(([x,y])=>run.map(z=>{const q=flank(e,z,33);return [q[0]+e*x,y,q[2]]})))
  // Side duct with vanes, vent behind the front wheel with louvers, bonnet outlets with fins.
  const on=(s,y,l)=>flank(e,s,y,l),lid=(s,x,l)=>top(s,e*x,l)
  recess(body,on,SCOOP,9,m.dark,m.dark,{lip:seal,r:.7});recess(body,on,VENT,6,m.dark,m.dark,{lip:seal,r:.6});recess(body,lid,OUTLET,7,m.dark,m.dark,{lip:seal,r:.6})
  for(let i=0;i<3;i++){const y=65+i*7;sweep(body,carbon,.7,range(68,83,4).map(z=>on(z,y+(z-75)*.3,-1.6)),6)}
  for(let i=0;i<5;i++){const y=60+i*5.1;sheet(body,carbon,[[-1.2,-3.6],[1.7,.3],[2.1,.1],[-.8,-3.8]].map(([d,l])=>range(-87,-77,4).map(z=>on(z,y+d+(z+82)*.35,l))))}
  for(let i=0;i<8;i++){const z=-166+i*5.1;sheet(body,carbon,[[-1.6,-4.4],[2.4,.5],[2.9,.2],[-1.1,-4.8]].map(([d,l])=>range(27.5,58.5,8).map(x=>lid(z+d,x+(z+150)*.16,l))))}
  // Shut lines: door, fuel flap, bonnet.
  const line=(at,pts,closed)=>sweep(body,seal,.42,pts.map(q=>at(...q,-.16)),5,closed)
  line(on,[...range(103,50,20).map(y=>[-62+smooth(80,50,y)*5,y]),...range(-50,20,26).map(z=>[z,46]),...range(50,104,20).map(y=>[24+smooth(60,46,y)*-4,y])])
  line(lid,[...range(-196,-110,30).map(z=>[z,70+(z+196)*.13])]);line(lid,range(0,69,24).map(x=>[-196-(70-x)*.02,x]))
  line(lid,range(176,226,20).map(z=>[z,76]));line(lid,range(0,76,20).map(x=>[176,x]))
  // Bonnet and boot pins, tow strap, handle, badge repeater, mirror.
  for(const [z,x] of [[-188,46],[-118,52],[214,52]]){const q=top(z,e*x,.2);lathe(body,m.alloy,q,[0,1,0],[[4,0],[4.2,.5],[1.6,.7],[1.6,2.2],[1.1,2.8],[0,2.9]],20);sweep(body,m.steel,.35,[[q[0]-3,q[1]+1.7,q[2]],[q[0]+3.6,q[1]+1.7,q[2]+1],[q[0]+4.6,q[1]+1.6,q[2]+3]],6)}
  {const h=hole(4,17,87,92,2);recess(body,on,h,2,seal,seal,{lip:seal,r:.35});sweep(body,m.black,.9,[[5.5,90.6],[11,90.9],[15.6,90.6]].map(q=>on(...q,.4)),8)}
  {const q=on(-196,66,0);lathe(body,orange,q,[e,0,-.1],[[2.8,-.2],[2.6,.8],[1.4,1.4],[0,1.5]],18)}
  {const h=hole(152,166,100,109,3);line(on,h.loop().map(([z,y])=>[z,min(108,y)]),true)}
  const mx=e*113,my=119,mz=-62;sweep(body,carbon,t=>2-t*.5,[[e*94,106,-60],[e*101,112.5,-61],[mx-e*4,my-3,mz]],8)
  const pod=group(body,mx,my,mz);plain(sheet(pod,m.paint,range(0,PI*.62,10).map(a=>range(0,tau,28).map(b=>{const k=sin(a);return [11*k*sign(cos(b))*abs(cos(b))**.7,6.4*k*sign(sin(b))*abs(sin(b))**.7,-9*cos(a)]}))))
  const glassy=mat(0xc8d6de,1,.04);sheet(pod,seal,[1,.9].map(k=>range(0,tau,28).map(b=>[10.6*k*sign(cos(b))*abs(cos(b))**.7,6.1*k*sign(sin(b))*abs(sin(b))**.7,3.4])));sheet(pod,glassy,[.9,.4,0].map(k=>range(0,tau,28).map(b=>[10.6*k*sign(cos(b))*abs(cos(b))**.7,6.1*k*sign(sin(b))*abs(sin(b))**.7,3.2])))
  // Fender blades that keep the air off the front wheel.
  for(const [y,l] of [[46,20],[56,16]])sheet(body,carbon,[[0,0],[1,0],[1,.7],[0,.7]].map(([u,t])=>range(0,1,8).map(k=>{const q=skin(e,-232+EDGE+k*l,seek(c=>shape.at(-220,c)[1],y+k*k*6,0,4),0);return [q[0]+e*u*(.6+7.4*k**.7),q[1]+t,q[2]]})))
 }
 // ---- Nose ----
 recess(body,face,GRILLE,8,m.dark,m.dark,{lip:seal});recess(body,face,INTAKE,12,m.dark,m.dark,{lip:seal});for(const h of both(DUCT))recess(body,face,h,14,m.dark,m.dark,{lip:seal})
 for(let i=-15;i<=15;i++){const x=i*3.5;box(body,m.gun,x,64.3,nose(x,64)+3.4,.9,13.4,3,.3)}
 box(body,m.gun,0,64.3,nose(0,64)+2,108,1.1,2,.3)
 for(let i=-14;i<=14;i++)for(const k of [-1,1])rod(body,m.nylon,.38,face(i*4.2-k*3.6,36.2,-2.2),face(i*4.2+k*3.6,49.4,-2.2),5)
 for(const s of [-1,1])for(let i=0;i<4;i++)rod(body,m.nylon,.38,face(s*(74+i*5.4),37.4,-2.4),face(s*(74+i*5.4),48.8,-2.4),5)
 decal(body,(x,y)=>face(9-x,y+60.4,1.2-2.4),18,8,c=>{c.fillStyle='#15171b';c.fillRect(-1,-1,22,12);word(c,'A27',1.5,1.4,15,5.2,'#ff5016',{weight:.22,lean:.16})},{px:24,solid:true})
 for(const [e,h] of [[-1,both(LIGHT)[0]],[1,both(LIGHT)[1]]]){
  recess(body,face,h,11,m.black,m.black,{lip:seal,shrink:.96})
  for(const [k,r] of [[70.5,5.9],[86,5.9]]){
   const q=[e*k,64.8+(k-79)*-.06,nose(k,65)+8.5];lathe(body,m.chrome,q,[0,0,-1],[[0,-3],[r*.45,-2.6],[r*.82,0],[r,3.4],[r*1.06,3.6],[r*1.08,2.6]],36)
   lathe(body,m.beam,q,[0,0,-1],[[r*.44,-1.2],[r*.4,.6],[r*.24,1.5],[0,1.8]],28);lathe(body,m.gun,q,[0,0,-1],[[r*1.02,3.3],[r*1.2,3.1],[r*1.2,1]],36)
   lathe(body,clear,q,[0,0,-1],[[r,3.4],[r*.8,4.4],[r*.4,5.1],[0,5.3]],30)
  }
  sweep(body,m.beam,.6,range(63,95,12).map(x=>[e*x,59.8-(x-79)*.06,nose(x,60)+1.6]),6)
  const g=facet((x,y)=>face(x,y,.15),range(e>0?60:-98,e>0?98:-60,16),range(55,74,8),{turn:true,keep:(x,y)=>h.inside(x,y)});mesh(body,g,clear)
 }
 // Splitter on two stays, with end fences.
 {const out=[];for(const x of range(-112,112,40))out.push([x,nose(x,40)-10+6*smooth(88,112,abs(x))]);const o=plate(body,carbon,'y',[...out,[112,-196],[-112,-196]],[0,28.6,0],1.6,{round:3});o.updateMatrix()
  sweep(body,orange,.8,out.map(([x,z])=>[x,28.8,z-.2]),6)
  for(const s of [-1,1]){rod(body,m.steel,.7,[s*36,29,nose(36,40)-6.5],face(s*36,53,.2),8);barrel(body,m.gun,[s*36,30,nose(36,40)-6.5],[0,1,0],1.6,1.6,12);box(body,carbon,s*112,34,-203,1.4,11,24,.5)}}
 // ---- Tail ----
 recess(body,back,PANEL,3,m.black,m.black,{lip:seal,shrink:.99});recess(body,back,MESH,8,m.dark,m.dark,{lip:seal})
 for(let i=-12;i<=12;i++)for(const k of [-1,1])rod(body,m.nylon,.38,back(i*4.2-k*4.2,47,-2.4),back(i*4.2+k*4.2,63,-2.4),5)
 for(const s of [-1,1]){
  for(const x of [57,82]){
   const q=[s*x,81.4,stern(x,81)-2.6];lathe(body,m.gun,q,[0,0,1],[[10.8,0],[10.8,3.6],[10.2,4],[9.7,3.4],[9.7,1]],44);lathe(body,m.lamp,q,[0,0,1],[[9.5,2.2],[8.6,3.2],[7.2,3.4],[6.4,2.6]],44)
   lathe(body,m.chrome,q,[0,0,1],[[6.2,2.6],[4.6,.8],[2,.2]],36);lathe(body,m.lamp,q,[0,0,1],[[2.6,.4],[2.1,2],[0,2.6]],24)
   lathe(body,new T.MeshPhysicalMaterial({color:0x5a0a05,roughness:.05,transparent:true,opacity:.35,clearcoat:1,side:T.DoubleSide}),q,[0,0,1],[[9.8,3.5],[6,4.5],[0,4.9]],36)
  }
  // Exhausts in heat shields.
  const q=[s*72,51,stern(72,50)];lathe(body,m.dark,[q[0],q[1],q[2]+.1],[0,0,1],[[12,.4],[9.6,.4],[9.4,-7]],40);lathe(body,m.alloy,[q[0],q[1],q[2]+.2],[0,0,1],[[12.4,0],[12,1.1],[9.6,1.1]],40)
  lathe(body,m.steel,q,[0,0,1],[[6.8,-14],[6.9,5.5],[7.5,8],[7.1,8.3],[6.4,7.6],[6.1,-14]],40);lathe(body,mat(0x5d5a78,.95,.28,{side:T.DoubleSide}),q,[0,0,1],[[7.62,8.1],[7.05,5.4],[7,3]],40);lathe(body,m.dark,[q[0],q[1],q[2]-8],[0,0,1],[[6.2,0],[0,0]],24)
  box(body,orange,s*104,62,stern(104,62)+.4,9,3,1,.4)
 }
 decal(body,(x,y)=>back(x-30,y+75.4,-2.7),60,12,c=>{c.fillStyle='#0d0f12';c.fillRect(-1,-1,64,14);word(c,'APEX 27',3,2,54,8,'#fff2d5',{weight:.2,lean:.16})},{px:14,solid:true})
 // Diffuser: a ramp with fins under the tail.
 sheet(body,carbon,[[178,30],[205,31],[226,36],[238,42.5]].map(([z,y])=>range(-94,94,12).map(x=>[x,y,z-.0011*x*x])));sheet(body,carbon,[[238,42.5],[238.6,44.6],[226,45]].map(([z,y])=>range(-94,94,12).map(x=>[x,y,z-.0011*x*x])))
 for(let i=-3;i<=3;i++){const x=i*26;plate(body,carbon,'x',[[186,31],[238,43],[241,42],[241,30],[232,26.5],[190,27]],[x,0,-.0011*x*x],1.2,{round:3})}
 lathe(body,m.lamp,[0,36,239],[0,0,1],[[0,1.4],[4.6,1.2],[5,0]],4);box(body,m.black,0,36,237,13,7.6,3,.8)
 // Floor and firewalls.
 plate(body,m.black,'y',[[-108,-92],[108,-92],[108,92],[72,92],[72,200],[-72,200],[-72,92],[-108,92]],[0,31.5,0],1.6);plate(body,m.black,'y',[[-72,-222],[72,-222],[72,-92],[-72,-92]],[0,31,0],1.6)

 // ---- Cabin ----
 const windows=(z,c)=>{const u=4-c;return min(-WIND.inside(z,u),-GLASS.inside(z,u),-DOOR.inside(z,c),-QUARTER.inside(z,c))}
 for(const e of [-1,1]){
  const zs=range(-114,166,140),cs=[...range(0,2.4,30),...range(2.5,4,22)]
  panel((z,c)=>roof(e,z,c),zs,cs,{turn:e<0,keep:windows,uv:(z,c,o)=>SHEET.uv('top',z,sign(o[0])*min(abs(o[0]),118))})
  for(const [h,upper] of [[DOOR],[QUARTER],[WIND,1],[GLASS,1]]){
   const f=(z,c)=>h.inside(z,upper?4-c:c)+1.2;mesh(body,facet((z,c)=>roof(e,z,c,-.7),range(h.x0-2,h.x1+2,50),upper?range(2.95,4,14):range(.1,2.2,18),{turn:e<0,keep:f}),upper&&h===WIND?clear:m.glass)
   if(upper&&e<0)continue
   const loop=h.loop().map(([z,c])=>upper?roof(sign(c)||1,z,4-abs(c),-.1):roof(e,z,c,-.1));sweep(body,seal,.95,loop,7,true)
  }
  sweep(body,seal,.8,range(-104,160,60).map(z=>{const [x,y]=cabin.at(z,.02);return [e*(x+.4),y+.4,z]}),6)
  // Slats across the quarter window, sliding panel in the door glass, net behind it.
  for(let i=0;i<5;i++){const c=.5+i*.34,l=range(33,min(112,122-i*7),12);sheet(body,carbon,[[-.09,.2],[.05,2.6],[.08,2.3],[-.06,-.1]].map(([d,o])=>l.map(z=>roof(e,z,c+d,o))))}
  sweep(body,seal,.55,hole(-34,8,.42,1.55,4,{ky:23}).loop().map(([z,c])=>roof(e,z,c,-.3)),6,true)
  // Cage: main hoop, front legs, sills.
  const cage=cream;sweep(body,cage,2.1,[[e*90,36,26],[e*88,104,26],[e*70,148,26],[e*58,157,26],[0,160,26]],12)
  sweep(body,cage,2,[[e*88,40,-88],[e*84,103,-86],[e*71,146,-34],[e*60,157,-12],[e*58,157,26]],12);rod(body,cage,1.8,[e*89,50,26],[e*87,78,-86]);rod(body,cage,1.8,[e*88,82,26],[e*87,52,-86]);rod(body,cage,1.9,[e*62,154,26],[e*64,60,140])
 }
 rod(body,cream,1.9,[-58,157,-12],[58,157,-12]);rod(body,cream,1.8,[-60,156,25],[80,50,27]);rod(body,cream,1.8,[-66,66,-84],[66,66,-84])
 // Sun strip along the top of the windscreen, wiper, roof vent, tear-off light.
 {const strip=facet((z,x)=>{const c=seek(q=>cabin.at(z,q)[0],abs(x),2.9,4);return roof(sign(x)||1,z,c,.12)},range(-52,-37.6,8),range(-68,68,40),{turn:true});mesh(body,strip,mat(0x0c1626,.1,.3))}
 {const at=(x,t)=>roof(sign(x)||1,t,seek(q=>cabin.at(t,q)[0],abs(x),2.9,4),1.2);sweep(body,m.nylon,.8,[[4,103,-112],at(10,-100),at(20,-78),at(26,-66)],7);sweep(body,seal,.6,[at(14,-92),at(22,-72),at(31,-50)],5)}
 {const q=group(body,0,166.5,-2);plain(sheet(q,m.paint,range(0,1,8).map(t=>range(0,PI,16).map(a=>[-(11+3*t)*cos(a),(1.2+4.2*sin(t*PI/2)*(1-.25*t))*sin(a)**.6,-9+20*t-.4]))));sheet(q,m.dark,[0,1].map(t=>range(0,PI,16).map(a=>[-13.6*cos(a)*t,4*sin(a)**.6*t,10.4])))}
 // Inside: dash, wheel, two shells of a seat, driver, tunnel, fire bottle.
 box(body,cloth,0,96,-80,172,20,22,6);box(body,m.nylon,-34,102,-66,42,12,8,3);box(body,m.black,0,40,0,176,6,176,2);box(body,m.black,0,50,-10,26,20,150,5)
 for(const [x,c] of [[-46,0x20d0a0],[-34,0xff8a2a],[-22,0x20d0a0]])lathe(body,new T.MeshBasicMaterial({color:c}),[x,102.5,-61.6],[0,0,1],[[3,0],[2.6,.1]],20)
 for(let i=0;i<6;i++)barrel(body,i%2?m.red:m.alloy,[-6+i*5,100,-67.6],[0,0,1],1.1,3,10)
 rod(body,m.steel,1.2,[2,58,-22],[-4,82,-26]);ball(body,m.black,[-4,84,-26],3.4);barrel(body,m.red,[48,52,6],[0,0,1],7,34,24)
 {const s=group(body,-40,52,6);const shell=(k,mt)=>sheet(s,mt,[[-30,2,17],[-10,0,20],[4,3,21],[10,18,21],[14,44,22],[17,66,20],[19,84,13],[19.5,88,9]].map(([z,y,w])=>range(-1,1,12).map(t=>[w*k*sign(t)*abs(t)**.8,y+(z<8?1:0)*9*t**6+(1-k)*8,z-(z>8?1:0)*13*t**6-(1-k)*20])));shell(1,carbon);shell(.94,cloth)}
 driver(body,[-40,64,6],.84,{suit:0x1d4e86,second:CREAM,helmet:CREAM,stripe:ORANGE,wheel:[0,40,-48]})

 // ---- Wing: two elements, gurney, end plates, stands with swan necks. ----
 {const w=group(wing,0,150,178);w.rotation.x=0
  const main=plate(w,carbon,'x',aerofoil(40,4.4,-3.2,22),[0,0,0],236,{bevel:0});main.rotation.x=.12
  const flap=plate(w,carbon,'x',aerofoil(17,2.6,-1.8,16),[0,6.4,37],234,{bevel:0});flap.rotation.x=-.32
  sheet(w,cream,[[11.2,52.4],[14.2,53.2],[14.2,53.8],[11.2,53]].map(([y,z])=>range(-117,117,8).map(x=>[x,y,z])))
  for(const s of [-1,1]){
   plate(w,orange,'x',[[-8,-7],[-6,9],[14,15],[58,20],[60,-2],[44,-10]],[s*119.5,0,0],1.3,{round:4});for(const [y,z] of [[1,6],[1,24],[9,44]])screw(w,m.steel,[s*120.4,y,z],[s,0,0],1.3)
   for(const y of [-4,2])box(w,carbon,s*121,y,34,2.2,.7,30,.3)
   const x=s*62,foot=-32.4;plate(w,carbon,'x',[[-6,foot],[26,foot],[33,2],[30,8],[12,8],[14,-2]],[x,0,0],2,{round:4,holes:[[12,foot+7,3],[17,foot+15,2.6]]});box(w,m.gun,x,foot+.4,10,9,1.4,34,.6);for(const z of [-3,23])for(const k of [-3,3])screw(w,m.steel,[x+k,foot+1.1,z],[0,1,0],1.1)
  }
 }
 for(const g of [body,wing])bake(g);return {body,wing}
}

// ---- Wheels -----------------------------------------------------------------------
function wheel(){
 const m=finishes(),g=new T.Group(),W=36.6,rimR=31.5,s={R:HUB,W,rim:rimR,high:.35,square:4.6}
 // Nearly slick: two grooves round and fine cuts toward the shoulders.
 const cuts=[];for(const e of [-1,1])cuts.push({path:[[e*.36,0],[e*.52,.42],[e*.66,.86]],wide:4.2,high:.35,taper:.93,sink:.6})
 cuts.push({path:[[-.22,0],[0,.5],[.22,1]],wide:5.4,high:.35,taper:.94,sink:.6})
 tire(g,m,s,cuts,26);sidewall(g,s,'TUMBLE TIRES',{from:.72,to:.9,color:'#f2e9d2',size:.8,turns:2,raise:.28})
 const lip=W/2-1.6,barrelOf=mt=>lathe(g,mt,[0,0,0],[0,0,1],[[rimR+.6,-lip],[rimR,-lip+1],[rimR-3,-lip+4],[rimR-4,2],[rimR-3.4,lip-9],[rimR-2.4,lip-8],[rimR-1.8,lip-1.6],[rimR-.4,lip],[rimR+.8,lip-.2]],72);barrelOf(m.alloy)
 lathe(g,m.rim,[0,0,0],[0,0,1],[[rimR-3,lip-9],[rimR-2.8,lip-7.2],[rimR-5.4,lip-6.6],[rimR-6.2,lip-8.4]],72)
 turned(g,24,p=>screw(p,m.steel,[rimR-4.2,0,lip-7],[0,0,1],.75))
 // Eight spokes that split in two on their way out.
 turned(g,8,p=>{for(const k of [-1,1])sheet(p,m.rim,[[-1,-3.4],[-.86,0],[-.5,.75],[0,.95],[.5,.75],[.86,0],[1,-3.4]].map(([a,h])=>range(0,1,12).map(t=>{const r=7+t*(rimR-11.4),q=k*(.6+t*t*3.4),w=2.4-1.05*t**.7;return [r,q+a*w,lip-6.6-3.6*sin(t*PI*.62)*(1-.35*t)+h-.8]})))})
 lathe(g,m.rim,[0,0,lip-10],[0,0,1],[[9.4,-3],[9.2,1],[8,2.4],[5.4,2.8],[5,2]],40);lathe(g,m.coat,[0,0,lip-8],[0,0,1],[[5.4,0],[5.4,2.6],[4.6,3.4],[2.6,3.4],[2.4,1.6],[0,1.6]],6)
 // Brake disc: two faces, vanes between, drilled look by dark dots, bell in the middle.
 for(const z of [-5,-1.4])lathe(g,m.steel,[0,0,z],[0,0,1],[[14,-.8],[25,-.8],[25.2,0],[25,.8],[14,.8]],64);turned(g,36,p=>box(p,m.gun,19.5,0,-3.2,10,.7,2.4))
 turned(g,18,p=>{for(const [r,a] of [[17,0],[20,.11],[23,.22]])lathe(p,m.dark,[r*cos(a),r*sin(a),-.55],[0,0,1],[[.8,0],[0,.02]],8)})
 lathe(g,m.orange,[0,0,-1],[0,0,1],[[14.4,0],[13.4,3],[8,3.6]],40);lathe(g,m.dark,[0,0,-9],[0,0,1],[[rimR-3.6,0],[0,0]],40)
 return bake(g),g
}
// What does not turn: the brake caliper. x points out of the car.
function hub(){
 const m=finishes(),g=new T.Group(),pads=mat(ORANGE,.25,.35,{side:T.DoubleSide}),out=x=>x
 const arc=(r,a,x)=>[x,r*sin(a),r*cos(a)],A=range(-.5,.5,10).map(a=>a+.35)
 sheet(g,pads,[[16,3.4],[17,4.6],[25.6,4.6],[27.2,3.2],[27.2,-8.2],[25.6,-9.6],[17,-9.6],[16,-8.4]].map(([r,x])=>A.map(a=>arc(r,a,x))))
 for(const a of [A[0],A.at(-1)])sheet(g,pads,[[16,3.4],[17,4.6],[25.6,4.6],[27.2,3.2]].map(([r,x],i)=>[arc(r,a,x),arc(r,a,[-8.4,-9.6,-9.6,-8.2][i])]))
 for(const a of [.05,.35,.65])lathe(g,m.steel,arc(21.4,a,4.5),[1,0,0],[[2.3,0],[2.2,.5],[1.4,.7],[0,.7]],16);sweep(g,m.black,.6,[arc(26,.7,-6),[-16,20,10],[-24,14,0]],6)
 return bake(g),g
}
let kit
export function buildApex(scene,model){
 if(!kit){kit={...build(),wheel:wheel(),hub:hub()};for(const [part,cell] of [['body',.8],['wing',.8],['wheel',1],['hub',1.2]])lighter(kit[part],cell);kit.map=SHEET.paint(small())}
 // The springs settle here: the racer has no ride height of its own.
 const {body,wing,wheel:w,hub:h}=kit,base=model.base??model,ride=model.droop-9.81/(model.spring*4)
 return assemble(scene,{...model,base:{...base,ride}},{unit:UNIT,body,wing,wheels:[w,w],hubs:[h,h],moving:[],livery:color=>liveryPaint(kit.map,color,CREAM,ORANGE,0x0c1626),frame:ORANGE,rim:mat(0xede6cb,.35,.3,{side:T.DoubleSide}),antenna:{at:[45,117,168],size:.8}})
}
