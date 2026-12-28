// Backyard Supercross: a track for race mode only, dug through a garden. Hills,
// berms and jumps instead of the Kitchen's smooth bends. Layout, surfaces and
// contact; gardenscape.js draws it. One unit is about 4 cm.
import {islandSolids} from './raceislands.js'
import {layTrack} from './racetrack.js'
const {abs,max,min,sin,cos,exp,PI}=Math
export const COURSE=6
export const title='Backyard Supercross'
// A rotten stump stands in the middle of the road, which splits round it.
export const stump={from:527,to:538,half:4.6}
// The paddling pool behind the Mound: cars at full speed fly over it and come down
// on the water slide. Slow ones splash through and climb out. `level` is the water.
export const pool={from:459,to:471.4,level:4.5},slide={from:472,to:504}
// Mounds and hollows of the garden around the track.
const land=(x,z)=>.35*sin(x*.052+1)*cos(z*.047)+.25*sin(x*.11-z*.08)-.1
// The way through the vegetable patch: deep mud, quicker than the berm only with a boost.
const patch={name:'The Veg Patch',from:64,to:169,side:-1,points:[[-84.5,-72.5],[-89.2,-66],[-91,-58],[-90.3,-50],[-86.8,-42.8]],soft:60,wide:3.5,left:.5,right:.5,lift:1.15,humps:[[27,.3,2.4],[33.5,.3,2.4],[40,.3,2.4]],rough:true,surface:'loam',cogs:[[13,0],[18,0],[45,0]]}
export const layout=layTrack({
 bounds:{x0:-142,x1:138,z0:-106,z1:104},land,skirt:9,
 start:[-6,-80],
 corners:[[-114,-80,25],[-107,-30,21],[-20,-38,20],[-28,19,21],[-112,11,20],[-108,72,23],[-16,78,70],[42,60,60],[108,75,27],[99,-20,24],[44,-13,20],[49,-80,20]],
 wide:[[0,9.2],[60,9.2],[90,10],[140,10],[165,8.8],[190,8.8],[215,10],[262,10],[288,9],[312,9],[335,9.6],[385,9.6],[415,8.8],[478,10],[500,10.4],[520,14.4],[543,14.4],[566,9.8],[585,10.5],[625,9],[668,9.6],[708,9.2],[764,9.2]],
 // Long grass beside the road, wide inside the bends for whoever has a boost to spare.
 left:[[0,1.9],[84,1.9],[100,4.2],[136,4.2],[152,1.9],[318,1.9],[334,3.6],[386,3.6],[400,1.9],[568,1.9],[580,3.8],[602,3.8],[616,1.9],[748,1.9],[758,3],[772,3],[784,1.9]],
 right:[[0,1.9],[200,1.9],[214,4],[264,4],[280,1.9],[692,1.9],[702,3.2],[718,3.2],[730,1.9]],
 lift:[[0,.4],[76,.4],[116,2.2],[158,.5],[192,.5],[236,3.2],[276,2.4],[318,.4],[360,1.4],[402,.7],[447,6.1],[456.2,6.1],[459.2,3.9],[467.5,3.9],[472.5,4.8],[475,4.75],[503,.4],[560,.4],[590,1.2],[634,4.4],[735,4.4],[776,.5]],
 // Berms: thrown up on the outside of every bend.
 bank:[[72,0],[94,4.6],[142,4.6],[162,0],[190,0],[210,-4.2],[264,-4.2],[284,0],[312,0],[332,4],[392,4],[410,0],[560,0],[580,4.6],[602,4.6],[622,0],[644,0],[656,2.8],[676,2.8],[688,0],[692,0],[702,-2.2],[718,-2.2],[728,0],[746,0],[756,2.8],[772,2.8],[784,0]],
 // The tabletop, and the leap off the mound.
 ramps:[[283,295,1.7,316],[444,456,1.5,459.2]],
 humps:[[162,.62,3.4],[172,.72,3.4],[182,.72,3.4],[192,.55,3.4]],
 // A plank ramp flies past the stump on the right.
 kickers:[[528,538,1.2,6.6,12.6]],
 cuts:[patch],
 islands:[[stump.from,stump.to,stump.half,-1]]
})
const {near,level,path,beside}=layout
// [distance, place across the road]. Pads boost, so each asks for something.
export const pads=[[36,-5.2],[36,5.2],[124,7.2],[238,-7],[276,3.4],[278,-3.4],[366,6.6],[430,0],[488,-4.6],[488,4.6],[518,9.4],[594,7.2],[628,-4],[630,4],[740,0],[792,-5],[792,5]]
// [distance, first and last place across, how many].
export const boxes=[[58,-6.5,6.5,6],[210,-6.4,6.4,5],[306,-6,6,6],[414,-5.6,5.6,5],[532,-12,-7.4,3],[640,-5.8,5.8,5],[734,-5.8,5.8,5]]
export const cogs=[[18,0],[70,-4],[98,-6],[116,-6.4],[134,-6],[166,3],[182,-3],[220,6],[240,6.6],[262,5],[286,0],[338,-6],[356,-6],[376,-6],[420,0],[446,3],[482,0],[497,0],[548,-6],[558,3],[576,-6],[598,-6.4],[616,3],[664,-6],[706,6],[722,-3],[762,-6],[784,0]]
// ---- What the road is made of, from where on ----------------------------------
// [from, name, note, surface, sound under the tires]
export const sections=[
 [0,'Fence Line','Start and finish','clay','dirt'],[78,'Compost Berm','Ride the wall','loam','dirt'],[156,'The Whoops','Skip across the tops','clay','dirt'],
 [196,'Sprinkler Turn','Long slide right','turf','grass'],[279,'The Tabletop','Big stunt','clay','dirt'],[316,'Flowerpot Bend','Brick banking','brick','stone'],
 [405,'The Mound','Leap off the top','loam','dirt'],[457,'Duck Pond','Fly over the pool','pool','water'],[474,'Splash Slide','Hang on','slide','water'],[505,'Stump Split','Boxes or boost','clay','dirt'],[562,'Sandbox','Wide and deep','sand','dirt'],
 [622,'The Decking','Boards up high','deck','wood'],[780,'Fence Line','Home','clay','dirt']
]
export const {sectionAt,places,regionAt}=layout.name(sections,'The Lawn')
const chart={clay:[168,112,70],loam:[104,68,44],turf:[112,150,66],brick:[160,86,66],sand:[222,196,146],deck:[176,130,86],pool:[72,176,214],slide:[246,196,62]}
layout.chart={extent:143,z:-1}
layout.colorAt=(x,z)=>{
 if(layout.outside(x,z,0))return null
 const s=near(x,z)
 if(!s||s.off>s.p.right||-s.off>s.p.left)return [78,112,52]
 if(s.p.cut!==undefined)return [92,58,40]
 return abs(s.off)>s.p.half?[126,152,78]:chart[sectionAt(s.p.distance)[3]]
}
layout.materialAt=(x,z)=>{const s=near(x,z);return !s?'grass':s.p.cut!==undefined?'dirt':abs(s.off)>s.p.half?'grass':sectionAt(s.p.distance)[4]}
// ---- Things in the way -----------------------------------------------------------
// What the wheels throw up there, see kickup.js.
layout.surfaceAt=(x,z)=>{const s=layout.near(x,z);return !s||s.p.cut===undefined&&Math.abs(s.off)>s.p.half?'grass':s.p.cut!==undefined?'mud':s.p.distance>pool.from&&s.p.distance<slide.to?'water':sectionAt(s.p.distance)[3]}
export const posts=islandSolids[COURSE]
const cone=(d,side)=>{const {x,z}=beside(d,side);return {kind:'cone',x,z,mass:.07,core:.2,friction:.7,shapes:[['box',[.43,.06,.43],[0,.06,0],5],['cylinder',[.31,.25],[0,.43,0]],['cylinder',[.3,.12],[0,1.04,0]]]}}
const ball=(d,side,r,kind)=>{const {x,z}=beside(d,side);return {kind,x,z,lift:r,r,mass:.05,core:.1,friction:.6,shapes:[['sphere',[r],[0,0,0]]]}}
export const loose=[
 ...[[519,0],[517,-1.7],[517,1.7],[542,0]].map(([d,s])=>cone(d,s)),
 ...[[98,-12.6],[136,-12.8],[214,12.6],[262,12.8],[336,-12],[384,-12],[578,-13],[604,-13]].map(([d,s],i)=>i%2?ball(d,s,.72,'baseball'):cone(d,s))
]

// ---- What moves on the road, see hazards.js -------------------------------------------
// Moles that throw a car into the air, and a tire that swings across the sand.
export const SWING_ROPE=21.1
export const hazardKinds={
 mole:{name:'mole',radius:1.9,effect:'launch',voice:['roll-grass',.7,0,30],dusty:false,sign(c){
   c.beginPath();c.moveTo(-60,34);c.quadraticCurveTo(-34,8,-24,6);c.lineTo(24,6);c.quadraticCurveTo(34,8,60,34);c.fill()
   c.beginPath();c.arc(0,-8,25,PI,0);c.lineTo(25,8);c.lineTo(-25,8);c.fill();for(const s of [-1,1]){c.beginPath();c.ellipse(s*34,2,11,7,s*.4,0,7);c.fill()}
   c.fillStyle='#f4b92e';c.beginPath();c.ellipse(0,-6,8,6,0,0,7);c.fill()}},
 tireswing:{name:'tire swing',radius:2.3,effect:'spin',turns:false,dusty:false,voice:['wind',1.3,.3,30],sign(c){
   c.beginPath();c.moveTo(0,-50);c.lineTo(20,-8);c.stroke();c.lineWidth=15;c.beginPath();c.arc(29,14,21,0,7);c.stroke()
   c.lineWidth=6;c.beginPath();c.arc(0,-50,64,PI*.62,PI*.78);c.stroke()}}
}
export const hazards=[
 ['mower',140,10.4,.1],['mower',152,10.4,.6],
 ['mole',249,5.2,0,{move:'burst',side:5.4,warn:1.1,last:1.7}],['mole',257,5.2,.36,{move:'burst',side:-1.6,warn:1.1,last:1.7}],['mole',265,5.2,.7,{move:'burst',side:4.6,warn:1.1,last:1.7}],
 ['tireswing',609,5.4,0,{move:'swing',rope:SWING_ROPE,wide:8.6}]
]
