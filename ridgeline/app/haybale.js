// Hay Bale (furrowby), our own classic pickup: clear panes with a real cab behind them, seams cut into the metal, a crowned hood and roof,
// fine lamps, bumpers, bed and tailgate. The same model as in the Unreal game (scripts/vehicles/models/haybale.js there).
// One unit is 1.88 m / 99, y = 0 is the ground, nose toward -z. Wheels, axles and springs are in vehicle.js and driveline.js.
import * as T from 'three'
import {mat,texture,group,mesh,box as block,ring} from './vehicle.js'
import {box,soft,rounded,cutout,pane,skin,sign2,steps,ease,lighter} from './bodyparts.js'
import {sweep,rod,lathe,ball,barrel,screw} from './rigkit.js'
const {PI,abs,max,min,sin,cos,sqrt}=Math

export function buildHayBale(b,model,paint,lamp){
 const p=group(b);p.scale.setScalar(model.mm)
 const trim=mat(0x151619,.25,.37),seal=mat(0x090a0c,0,.71),steel=mat(0x929599,.85,.26),chrome=mat(0xd9dde2,.95,.12),red=mat(0xce230c,.4,.25),amber=mat(0xee6818,.3,.22),bright=mat(0xe7ebf0,.72,.19),liner=mat(0x1c2127,.12,.71),rubber=mat(0x141416,0,.68)
 const led=new T.MeshBasicMaterial({color:0xfff8da}),vinyl=mat(0x8f5a30,0,.52),cream=mat(0xe9dfc6,0,.55),carpet=mat(0x24211f,0,.95),felt=mat(0xc9c2b2,0,.9),straw=mat(0xd9b45a,0,.85),cloth=mat(0xb3271e,0,.85)
 const clear=new T.MeshPhysicalMaterial({color:0xcfe0dd,roughness:.04,metalness:0,transparent:true,opacity:.2,clearcoat:1})

 // ---- Sides: one skin from the sill to the shoulder, with the seams of door, cab and bed cut into it. ----
 const DOOR=[-25,9.5],BED=13,cuts=[...DOOR,BED],zs=[]
 for(let i=0;i<=312;i++){const z=-74+i*.5;if(cuts.every(c=>abs(z-c)>.4))zs.push(z)}
 for(const c of cuts)zs.push(...[-.32,-.17,-.12,.12,.17,.32].map(q=>c+q))
 zs.sort((a,b)=>a-b)
 for(const s of [-1,1]){
  const rows=[],lip=[]
  for(const z of zs){
   const d=abs(abs(z)-49.5),low=31+17*sqrt(max(0,1-(d/18.4)**2)),flare=max(0,1-d/21)
   const near=min(...cuts.map(c=>abs(z-c))),slot=.6*ease(.3,.13,near),sill=z>DOOR[0]&&z<DOOR[1]?.6:0
   const a=low+.65,e=max(low+1,39),side=y=>30.2+flare+.4*(y-a)/(e-a),seam=[[33.7,0],[33.85,1],[34.1,1],[34.25,0]].map(([y,k],i)=>{const h=max(a+.02*(i+1),y);return [side(h)-max(slot,sill*k),h]})
   const out=[[27,low,0],[29.5+flare,low,1],[30.2+flare,a,1],...seam.map(([x,y])=>[x,y,0]),[30.6+flare,e,1],[30.15,max(low+1.3,40),1],[30.65,51.5,1],[30.85,52,1],[30.4,52.7,1],[29,54.4,1],[28.7,56-slot*.8,0],[26.9,56-slot*.8,0],[26.9,low,0]]
   rows.push(out.map(([x,y,k])=>[s*(x-k*slot),y,z]));if(d<19)lip.push([s*(30.26+flare),low+.38,z])
  }
  const pos=[],uv=[],ix=[],n=rows[0].length
  rows.forEach((row,i)=>row.forEach((v,j)=>{pos.push(...v);uv.push(i/(rows.length-1),j/(n-1));const k=i*n+j;if(i&&j)ix.push(...(s>0?[k-n-1,k-n,k,k-n-1,k,k-1]:[k-n-1,k,k-n,k-n-1,k-1,k]))}))
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();mesh(p,g,paint)
  for(const e of [0,1]){const row=rows.at(e-1).slice(0,-1).map(([x,y])=>new T.Vector2(x,y)),z=e?rows[0][0][2]:rows.at(-1)[0][2],cap=new T.ShapeGeometry(new T.Shape(row));cap.translate(0,0,z);if(e){const I=cap.index.array;for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];cap.computeVertexNormals()}mesh(p,cap,paint)}
  for(const e of [-1,1])sweep(p,paint,.5,lip.filter(v=>v[2]*e>0),10)
  // What one sees at the bottom of a seam is dark.
  const strip=(w,at)=>skin(p,seal,s>0?[0,1]:[1,0],w,at),mid=c=>rows[zs.findIndex(z=>z>c-.121)]
  for(const c of cuts)strip([...Array(11)].map((_,k)=>k+1),(u,k)=>{const q=mid(c)[k];return [q[0]+s*.12,q[1]+(k>8?.12:0),c+(u-.5)*.26]})
  strip(DOOR,(u,z)=>{const q=rows[zs.findIndex(v=>v>-8)];return [s*(abs(q[4][0])+.12),33.83+u*.29,z]})
  const face=group(p,s*30.72,0,0);face.rotation.y=s*PI/2 // here x runs to the car's front or rear, z outward
  const F=z=>-s*z
  // Handle: a cup in the door, a pull across it, the lock below.
  lathe(p,seal,[s*30.72,52.1,5.6],[s,0,0],[[0,.02],[1.35,.02],[1.5,.1]],24)
  soft(face,chrome,F(3),52.4,.55,6.4,1,.55,.27,{cut:[8,1,1],bend:(x,y,z)=>[x,y,z+.28*(1-(x/3.2)**2)]});for(const q of [.4,5.6])barrel(p,chrome,[s*30.95,52.4,q],[s,0,0],.42,.7,12)
  barrel(p,chrome,[s*30.72,50.2,5.7],[s,0,0],.5,.24,18);barrel(p,seal,[s*30.86,50.2,5.7],[s,0,0],.16,.06,8)
  sign2(face,0,F(-20),51.4,.14,9,2,'4 X 4','#252c32','#eeeeee');box(face,chrome,F(-20),51.4,.03,9.5,2.5,.18,.08)
  sign2(face,0,F(-32),46.6,.3,4.6,1.7,'V8','#c1c6cc','#19222a');box(face,chrome,F(-32),46.6,.16,5,2.1,.24,.1)
  for(const z of [-69,77]){box(face,chrome,F(z),46,0,5.3,2.7,.53,.25);box(face,z<0?amber:red,F(z),46,.3,4.6,2,.4,.18);for(const q of [-2.45,2.45])screw(p,steel,[s*31.02,46,z+q],[s,0,0],.16)}
  // Mirror on two stays.
  for(const y of [55.4,59.5])sweep(p,chrome,.3,[[s*28.4,y===55.4?55.2:59.8,-19],[s*31.5,y+.9,-19.6],[s*34,y+1.4,-20]],10)
  soft(p,chrome,s*34.2,58.8,-20.2,4.6,6.2,1.5,.7,{cut:[4,4,1],bend:(x,y,z)=>[x,y,z<0?z-.7*(1-(x/2.3)**2)*(1-(y/3.1)**2):z]});box(p,mat(0xaebac2,.95,.03),s*34.2,58.8,-19.42,3.9,5.4,.1,.04)
  // Mud flaps behind the rear wheels.
  box(p,rubber,s*28.4,27.4,70.6,6.6,8,.45,.18);for(const q of [-2,2])screw(p,steel,[s*28.4+q,30.6,70.9],[0,0,1],.3)
  // Stake pockets along the bed rail.
  for(const z of [21,48,75])box(p,seal,s*27.8,55.98,z,1,.1,2.2)
 }
 lathe(p,chrome,[-30.45,49.4,22.5],[-1,0,0],[[2.3,0],[2.3,.3],[1.9,.5],[1.8,.95],[1.5,1.15],[0,1.2]],32);box(p,chrome,-31.75,49.4,22.5,.3,.5,2.6,.12)

 // ---- Hood: crowned, with a raised middle, over a dark gap. Then the cowl with its air slots. ----
 const HOOD=[-72.8,-31.7],hood=(x,z)=>{const e=max(abs(x)-25.9,0,HOOD[0]+.6-z,z-HOOD[1]+.6);return 55.75+.75*(1-(x/26.5)**2)+.8*ease(16.4,14.6,abs(x))*ease(HOOD[0]+3,HOOD[0]+7,z)-.45*max(0,min(1,e/.6))**2}
 const xs=[-26.5,-26.35,-26.1,-25.9,...steps(-25,-17,5),...steps(-16.6,-14.4,8),...steps(-13,13,12),...steps(14.4,16.6,8),...steps(17,25,5),25.9,26.1,26.35,26.5],hz=[HOOD[0],HOOD[0]+.15,HOOD[0]+.4,HOOD[0]+.6,...steps(HOOD[0]+2,HOOD[0]+8,8),...steps(HOOD[0]+11,HOOD[1]-2,8),HOOD[1]-.6,HOOD[1]-.4,HOOD[1]-.15,HOOD[1]]
 skin(p,paint,xs,hz,(x,z)=>[x,hood(x,z),z])
 for(const e of [0,1])skin(p,paint,e?[1,0]:[0,1],xs,(u,x)=>[x,hood(x,HOOD[e])-u*1.6,HOOD[e]])
 for(const s of [-1,1])skin(p,paint,s>0?[0,1]:[1,0],hz,(u,z)=>[s*26.5,hood(s*26.5,z)-u*1.6,z])
 box(p,seal,0,51.4,-50.4,53.6,5.2,46,.3);box(p,liner,0,47.4,-47,55,1.4,52,.5)
 box(p,paint,0,53.3,-28.6,53.6,5,5.6,.4)
 for(const s of [-1,1])for(let i=0;i<11;i++)box(p,seal,s*(6+i*1.55),55.78,-29.4,.7,.12,2.3,.05)
 for(const s of [-1,1])lathe(p,trim,[s*9,55.8,-30.6],[0,1,0],[[.75,0],[.65,.35],[.3,.6],[0,.62]],14) // washers

 // ---- Cab: floor, firewall and doors first, then the frames of the panes and the roof. ----
 const FLOOR=36
 box(p,liner,0,FLOOR-.7,-7.6,54,1.4,37);box(p,carpet,0,FLOOR+.1,-7.6,51.5,.5,35.4,.2)
 box(p,liner,0,(FLOOR+55)/2,-26.6,53.6,55-FLOOR,1)
 box(p,liner,0,(31.2+FLOOR)/2,-7.6,53.4,FLOOR-31.2,37)
 soft(p,carpet,0,FLOOR+1,-14,9,3,24,1.2,{cut:[6,1,1]}) // over the gearbox
 // Windshield: its frame leans back with the glass. In this group y runs up the glass and -z is outside.
 const front=group(p,0,55.5,-26.4);front.rotation.x=.586
 const screen=k=>[[-26.9+k,-.3+k],[26.9-k,-.3+k],[23.8-k,20.9-k],[-23.8+k,20.9-k]]
 cutout(front,paint,rounded(screen(0),1),rounded(screen(1.25),1.9),1.7,.3);cutout(front,seal,rounded(screen(1.1),1.9),rounded(screen(1.95),1.6),1.2,.25);pane(front,clear,rounded(screen(1.6),1.7))
 cutout(front,chrome,rounded(screen(1.32),1.85),rounded(screen(1.52),1.75),1.34,.05)
 for(const x of [-11.5,8.5]){ // wipers, at rest
  barrel(front,trim,[x-6,.5,-1.1],[0,0,-1],.75,1.1,16);rod(front,trim,.24,[x-6,.5,-1.7],[x+3.4,3,-1.45],8);soft(front,trim,x+3.6,3.05,-1.1,15,.42,.42,.18,{}).rotation.z=.035;box(front,rubber,x+3.6,3.05,-.78,15,.2,.5).rotation.z=.035}
 // Rear wall with its own pane.
 const back=group(p,0,0,10.9),wall=[[-27.2,54],[27.2,54],[24,73],[-24,73]],hole=k=>[[-22.6+k,57.5+k],[22.6-k,57.5+k],[21.6-k,71.4-k],[-21.6+k,71.4-k]]
 cutout(back,paint,rounded(wall,.6),rounded(hole(0),1.7),1.6,.2);cutout(back,seal,rounded(hole(-.5),1.9),rounded(hole(.55),1.5),2,.35);pane(back,clear,rounded(hole(.2),1.6));cutout(back,chrome,rounded(hole(-.12),1.8),rounded(hole(.06),1.7),2.1,.04)
 box(p,liner,0,(FLOOR+54.6)/2,10.9,53.4,54.6-FLOOR,1.5);box(p,paint,0,43,12,53.4,22,.7,.3)
 for(const s of [-1,1]){
  // Door glass: x here runs to the front, z outward.
  const door=group(p,s*27.1,55.1,0);door.rotation.z=s*.181;const f=group(door);f.rotation.y=PI/2
  const win=k=>[[26-k*1.7,k*.7],[14.6-k*.75,17.2-k],[-7.6+k,17.2-k],[-7.6+k,k*.7]]
  cutout(f,paint,rounded(win(-.5),1.2),rounded(win(.75),1.3),1.3,.22);cutout(f,seal,rounded(win(.6),1.35),rounded(win(1.15),1.1),.9,.2);pane(f,clear,rounded(win(.9),1.2))
  for(const q of [-.35,.35])rod(f,q*s>0?chrome:seal,.3,[16.6,.7,q],[14.6,16.2,q],10)
  box(f,chrome,9,.05,s*.75,34,.45,.3,.14)
  sweep(p,paint,1.45,[[s*27.4,54.8,-26.6],[s*25.8,63.6,-21.2],[s*24.1,72.6,-15.4]],16);sweep(p,paint,1.6,[[s*27.5,54.8,9.4],[s*25.7,63.6,9.2],[s*23.9,72.6,8.9]],16)
  // Door card with armrest, crank and pull.
  box(p,vinyl,s*26.5,45,-7.8,.9,19.6,33,.3);box(p,cream,s*26.05,50.5,-7.8,.5,4.6,31,.2);soft(p,vinyl,s*24.8,47,-3,2.6,1.7,11,.8,{});for(let i=0;i<9;i++)box(p,seal,s*26.02,42,-21+i*3.3,.1,7,.14)
  barrel(p,chrome,[s*25.6,45.5,-14],[s,0,0],.7,.8,16);rod(p,chrome,.24,[s*25.2,45.5,-14],[s*25,42.4,-13],8);ball(p,trim,[s*24.6,42.3,-13],.55,12);rod(p,chrome,.3,[s*25.4,51.8,-9],[s*25.4,51.8,-5.5],8)
  soft(p,felt,s*11.5,71.2,-13.6,17,.7,5,.33,{}).rotation.x=.22 // sun visors
 }
 soft(p,paint,0,73.35,-3,49.6,3.3,28.4,1.62,{fine:6,cut:[10,1,8],bend:(x,y,z)=>[x,y>0?y+.85*(1-(x/24.8)**2)*(1-((z)/14.2)**2):y,z]});box(p,felt,0,71.55,-3,46.6,.5,26,.2)
 for(const s of [-1,1])sweep(p,paint,.36,[[s*25,72.1,-15.9],[s*25.2,72.5,-8],[s*25.2,72.5,4],[s*25,72.2,10.4]],8) // rain gutters
 // Bench seat with pleats, light piping, two lap belts.
 const pleat=(n,deep)=>(x,y,z)=>[x,y+(y>0?-deep*abs(cos(x*n))**12+.5*(1-(z/7.6)**2):0),z]
 soft(p,vinyl,0,FLOOR+7.2,-.4,46,5.6,15.2,2.2,{fine:4,cut:[92,1,6],bend:pleat(PI/3.8,.4)});box(p,seal,0,FLOOR+2.6,.4,42,4,12,.3)
 const rest=group(p,0,FLOOR+17,7.1);rest.rotation.x=.14;soft(rest,vinyl,0,0,0,46,16,4.6,2.1,{fine:4,cut:[92,8,1],bend:(x,y,z)=>[x,y,z+(z<0?.4*abs(cos(x*PI/3.8))**12*(y<4?1:0)-.35*(1-(y/8)**2):0)]})
 sweep(rest,cream,.24,[[-21.6,7.6,-1.6],[0,7.9,-1.7],[21.6,7.6,-1.6]],8);sweep(p,cream,.24,[[-21.4,FLOOR+9.3,-7.3],[0,FLOOR+9.5,-7.5],[21.4,FLOOR+9.3,-7.3]],8)
 for(const x of [-7,7]){sweep(p,trim,.5,[[x,FLOOR+10.6,4.4],[x*.97,FLOOR+10.9,0],[x*.92,FLOOR+10,-4.6]],6);box(p,chrome,x*.92,FLOOR+10.2,-4.4,2,.6,1.5,.2)}
 // Dashboard, gauges, glove box, radio, wheel, shift stick, mirror.
 soft(p,paint,0,50.2,-23.6,52,7,5,1.4,{fine:4});soft(p,trim,0,54.1,-22.7,51.6,1.9,7,.85,{fine:3})
 const dial=texture(1024,256,(c,W,H)=>{c.fillStyle='#101316';c.fillRect(0,0,W,H);for(const [x,r,n,at] of [[190,104,12,.35],[512,104,10,.6],[790,60,5,.5],[930,60,5,.7]]){c.strokeStyle='#eae6d8';c.lineWidth=5;c.beginPath();c.arc(x,128,r,PI*.75,PI*2.25);c.stroke();for(let i=0;i<=n;i++){const a=PI*(.75+1.5*i/n);c.lineWidth=i%2?3:6;c.beginPath();c.moveTo(x+cos(a)*r,128+sin(a)*r);c.lineTo(x+cos(a)*r*.82,128+sin(a)*r*.82);c.stroke()}
  const a=PI*(.75+1.5*at);c.strokeStyle='#ff5a2a';c.lineWidth=7;c.beginPath();c.moveTo(x,128);c.lineTo(x+cos(a)*r*.8,128+sin(a)*r*.8);c.stroke();c.fillStyle='#2a2e33';c.beginPath();c.arc(x,128,r*.14,0,7);c.fill()}})
 box(p,chrome,-12.4,50.7,-21.1,18.6,4.9,.5,.2);mesh(p,new T.PlaneGeometry(17.8,4.3),mat(0xffffff,0,.35,{map:dial}),-12.4,50.7,-20.8)
 box(p,seal,13.4,50.2,-21.12,15.4,4.6,.3,.1);box(p,paint,13.4,50.2,-21.1,15,4.2,.5,.2);barrel(p,chrome,[13.4,51.4,-20.75],[0,0,1],.5,.4,16)
 box(p,trim,1.4,50.2,-21.1,7,3.4,.5,.2);for(const x of [-1.2,4])barrel(p,chrome,[x,50.2,-20.7],[0,0,1],.55,.6,16);box(p,led,1.4,50.8,-20.83,3.2,.9,.06)
 rod(p,trim,.95,[-12.2,49.3,-22],[-12.2,54.3,-14.6],14);const wheel=group(p,-12.2,54.5,-14.3);wheel.rotation.x=-.98;ring(wheel,trim,0,0,0,6.3,.42,40);lathe(wheel,chrome,[0,0,0],[0,0,1],[[1.7,-.3],[1.6,.3],[.8,.65],[0,.7]],24);for(const a of [0,PI*.78,PI*1.22])rod(wheel,chrome,.3,[sin(a)*1.2,cos(a)*1.2,.1],[sin(a)*6.2,cos(a)*6.2,0],8)
 sweep(p,chrome,.32,[[2,FLOOR+2,-14],[2.2,FLOOR+8,-13.4],[2.6,FLOOR+12.4,-10.8]],8);ball(p,trim,[2.6,FLOOR+13,-10.5],1,16)
 for(const x of [-15.5,-11.6,-7.8])box(p,trim,x,FLOOR+3.4,-23.6,x>-8?2:2.6,x>-8?4.6:2,.5,.2).rotation.x=-.4
 rod(p,chrome,.22,[0,71.4,-15.5],[0,69.4,-14.6],8);soft(p,trim,0,68.7,-14.3,8.6,2.6,.9,.42,{})
 // A straw hat, left on the passenger's side.
 const hat=group(p,13,FLOOR+10.25,-.6);hat.rotation.set(.05,.5,-.03);lathe(hat,straw,[0,0,0],[0,1,0],[[0,.02],[4,.02],[6.8,.55],[7,.75],[6.8,.8],[4,.3],[3.8,.5],[3.6,2.5],[2.9,3.4],[1.4,3.2],[0,3]],40);lathe(hat,mat(0x2c5a60,0,.85),[0,0,0],[0,1,0],[[3.9,.35],[3.92,.4],[3.74,1.5],[3.6,1.5]],40)

 // ---- Bed: ribbed floor, wheel tubs, sport bars, tie-down rings. ----
 box(p,liner,0,42,47,55,3,68,.8);for(let x=-24;x<=24;x+=2)box(p,trim,x,43.6,47,1,.82,67,.35);box(p,liner,0,49,13.6,53.4,13,1.4,.4)
  for(const s of [-1,1]){
  soft(p,liner,s*14.5,45.6,52,9.4,8.4,13,1.8,{fine:5}) // over the tops of the shocks
  box(p,liner,s*26.6,49,47,1.4,13,68,.48);soft(p,liner,s*22,45,49.5,12,10,34,3,{fine:5});box(p,trim,s*27.6,56.3,47.4,2.5,.7,69,.3)
  sweep(p,chrome,1.35,[[s*21,74,17],[s*23.4,64.6,31],[s*25.5,56.2,44]],18);box(p,chrome,s*26,56.8,44,5.5,.8,6,.35);for(const q of [-2.2,2.2])screw(p,steel,[s*26.4,57.15,44+q],[0,1,0],.4)
  for(const z of [24,71]){const r=group(p,s*25.7,51.5,z);r.rotation.y=PI/2;ring(r,steel,0,-.9,0,1.05,.2,20);box(r,steel,0,.2,0,1.4,.7,.5,.2)}
 }
 for(const z of [15,18.3])sweep(p,chrome,1.27,[[-23,55,z],[-22.4,64,z],[-22,70.5,z],[-21.2,72.7,z],[-19.5,73.6,z],[-16,73.75,z],[0,73.75,z],[16,73.75,z],[19.5,73.6,z],[21.2,72.7,z],[22,70.5,z],[22.4,64,z],[23,55,z]],18)

 // ---- Tailgate between two posts, with letters in the body's color. ----
 box(p,seal,0,44.6,81,58.4,21.4,1.8,.3)
 for(const s of [-1,1])soft(p,paint,s*28,44.7,81.2,3.9,22.4,3,1,{fine:4})
 soft(p,paint,0,44.8,81.2,51.2,21.8,3,.8,{fine:4});soft(p,paint,0,44.4,82.5,47,14,1.25,.6,{fine:4});soft(p,paint,0,54.6,82.4,50,1.7,1.4,.6,{fine:4})
 const glyphs={H:[5,5,7,5,5],E:[7,4,7,4,7],A:[7,5,7,5,5],Y:[5,5,2,2,2],B:[6,5,6,5,6],L:[4,4,4,4,7],' ':[]}
 // Letters of whole strokes, not of loose squares: join what stands side by side, then what stands on top of each other.
 Array.from('HAY BALE').forEach((letter,i)=>glyphs[letter].forEach((bits,j,all)=>{for(let k=0;k<3;k++)if(bits&(4>>k)){
  const x=4.82*(i-3.5)+1.12*(k-1),y=44.2+1.35*(2-j);block(p,cream,x,y,83.2,1.121,1.351,.6)}}))
 box(p,seal,0,52.6,82.68,7.4,1.9,.3,.12);soft(p,chrome,0,52.75,82.95,6.4,1.1,.5,.24,{})
 for(const s of [-1,1])for(const x of [22.4,24.4])screw(p,steel,[s*x,35.2,82.75],[0,0,1],.35)

 // ---- Front: grille, badge, lamps. ----
 soft(p,bright,0,43,-73.4,59.7,16.7,2.4,1,{fine:4});box(p,seal,0,43,-74.65,56.8,14.5,.7,.33)
 for(let i=-19;i<=19;i++)box(p,steel,i*.93,43,-75.05,.3,12.8,.7,.1);for(const y of [38.4,47.6])box(p,steel,0,y,-74.95,36,.3,.5,.1)
 box(p,paint,0,43,-75.55,36.4,5,1,.4);const name=sign2(p,0,0,43,-76.08,28,3.78,'H A Y   B A L E','#23282d','#eef1ee');name.rotation.y=PI
 soft(p,paint,0,52.7,-74,61.2,6.2,2,.95,{fine:4,cut:[8,1,1]})
 for(const [m,k,z] of [[chrome,1,-75],[mat(0xb3271e,.1,.35),.78,-75.35]]){const barn=rounded([[-2.5,-1.7],[2.5,-1.7],[2.5,.2],[1.7,1.3],[0,2],[-1.7,1.3],[-2.5,.2]].map(([x,y])=>[x*k,y*k]),.12);cutout(p,m,barn,null,.7,.12).position.set(0,52,z)}
 box(p,bright,0,51.35,-75.78,1.1,1.5,.2,.05)
 for(const s of [-1,1]){
  const x=s*23,f=group(p,x,44,-75.2);f.rotation.y=PI
  const sq=(w,h)=>[[-w,-h],[w,-h],[w,h],[-w,h]]
  soft(p,chrome,x,43,-74.7,11,14.3,1.1,.5,{fine:4});cutout(f,chrome,rounded(sq(5,4.6),1.3),rounded(sq(4.2,3.8),1),1.9,.3);cutout(f,led,rounded(sq(4.25,3.85),1),null,.9,.05)
  for(let k=-3;k<=3;k++)box(f,bright,k*1.15,0,.5,.13,7.2,.16);box(f,bright,0,0,.52,8,.13,.16);for(const [a,c] of [[-4.6,-4.2],[4.6,-4.2],[-4.6,4.2],[4.6,4.2]])screw(f,steel,[a,c,.8],[0,0,1],.22)
  box(p,seal,x,37.6,-75.3,7.6,2.1,.5,.2);box(p,amber,x,37.6,-75.7,7,1.5,.65,.3)
  soft(p,chrome,s*28.1,44,82.7,3.9,15,1.9,.89,{fine:4});box(p,lamp,s*28.1,43,83.62,3.05,10.8,.92,.42);box(p,bright,s*28.1,49.5,83.61,3,2,.65,.3)
  for(const y of [39,41,43,45,46.8])box(p,red,s*28.1,y,84.1,3.05,.22,.14,.05);for(const y of [37,51])screw(p,steel,[s*28.1,y,83.7],[0,0,1],.24)
  // Tow hooks.
  sweep(p,cloth,.6,[[s*15,31.6,-72],[s*15,31.2,-76.4],[s*15,29.8,-77.8],[s*15,28.6,-76.6],[s*15,28.8,-75.2]],10)
 }
 // Bumpers that curve back at their ends.
 for(const [z,e] of [[-74.6,1],[82.6,-1]]){soft(p,chrome,0,33,z,62.4,5.2,4,1.5,{fine:5,cut:[24,1,1],bend:(x,y,q)=>[x,y,q+e*2.6*abs(x/31.2)**5]});for(const x of [-19,-9,9,19])lathe(p,steel,[x,33,z-e*2],[0,0,-e],[[.8,0],[.7,.25],[.35,.42],[0,.45]],14)}
 box(p,chrome,0,33.3,84.75,9.4,4.7,.3,.12);sign2(p,0,0,33.3,84.93,8.8,4.1,'HAY 71','#e9dfc6','#b3271e','700 92px A')
 box(p,trim,0,29,82.4,6.2,2.6,3,.4);barrel(p,chrome,[0,28.5,86.6],[0,1,0],.5,1.6,12);ball(p,chrome,[0,29.6,86.6],1.05,18);box(p,trim,0,27.7,85,2.6,.9,4.8,.3)
 sweep(p,steel,1.05,[[17,30.4,66],[18.6,29.4,74],[19,28.6,79]],14);lathe(p,chrome,[19,28.45,81.4],[0,-.06,1],[[1.3,-2.6],[1.42,-2.4],[1.5,2.4],[1.36,2.5],[1.2,2.3],[1.15,-1]],24);lathe(p,seal,[19,28.5,81],[0,-.06,1],[[1.16,0],[0,0]],16)
 lighter(p,.4)
}
