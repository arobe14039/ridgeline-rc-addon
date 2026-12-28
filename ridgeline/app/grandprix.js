// The Kitchen Grand Prix: a track for race mode only, in the Kitchen's own
// style. Layout, surfaces and contact; grandprixscape.js draws it.
// Distances run from the start line. One unit is about 3.5 cm.
import {islandSolids} from './raceislands.js'
import {layTrack} from './racetrack.js'
import {wildlife} from './clutter.js'
import {circuit,glide} from './airshow.js'
const {abs,max,sin,cos,PI}=Math
export const COURSE=5
export const title='Kitchen Grand Prix'
// The toaster stands in the middle of the road, in a stretch twice as wide.
export const toaster={from:157,to:169,half:4.4}
// Straight across the hob, over spilled sugar and between the flames: quicker only for
// whoever has a boost left.
const cut={name:'Across the Hob',from:446,to:528,side:-1,points:[[.2,-38.6],[-4,-43.4],[-11,-45.2],[-19,-45.2],[-26,-43.6],[-30.4,-40]],soft:80,wide:3.4,left:.5,right:.5,lift:2.35,cogs:[[14,0],[18,0],[24,0]],rough:true,surface:'sugar',material:'dirt'}
export const kitchen=layTrack({
 bounds:{x0:-130,x1:124,z0:-100,z1:90},
 start:[-26,66],
 corners:[[98,66,30],[94,-66,21],[51,-66,21],[55,23,22],[8,31,22],[4,-66,21],[-38,-66,21],[-34,-12,15],[-98,-22,20],[-104,30,22],[-84,66,20]],
 wide:[[0,9],[85,9],[110,9.5],[138,9],[154,14],[172,14],[192,9.4],[208,9.4],[250,9.5],[300,8.5],[330,9],[370,10],[405,9],[420,8.2],[452,8.2],[480,9.5],[520,9],[548,8.6],[600,9],[630,8.4],[655,8.4],[680,9.5],[715,9]],
 // Sugar: narrow outside, wide inside the bends for whoever has a boost to spare.
 left:[[0,1.8],[218,1.8],[236,4.2],[274,4.2],[292,1.8],[455,1.8],[474,4],[514,4],[530,1.8],[664,1.8],[680,3.4],[698,1.8]],
 right:[[0,1.8],[334,1.8],[352,4.4],[392,4.4],[410,1.8],[532,1.8],[542,2.6],[558,2.6],[570,1.8]],
 lift:[[0,.3],[90,.3],[140,3],[187,3],[226,-4.6],[266,-4.6],[306,.4],[438,.4],[470,2.6],[510,2.6],[548,.3]],
 bank:[[88,0],[106,2.4],[130,2.4],[148,0],[212,0],[238,5],[270,5],[298,0],[330,0],[352,-2.4],[392,-2.4],[412,0],[454,0],[476,3.8],[510,3.8],[530,0],[534,0],[544,-1.7],[558,-1.7],[570,0],[584,0],[596,2],[614,2],[628,0],[658,0],[674,2.6],[694,2.6],[712,0]],
 // Off the chopping board into the tablecloth bend.
 // Off the board into the sink, all of them, on every lap.
 ramps:[[177,188,.95,203],[300,315,1.3,331]],
 tall:[[184,232,9.5]],
 cuts:[cut],
 humps:[[630,.75,3.4],[641,.85,3.4],[652,.75,3.4]],
 islands:[[toaster.from,toaster.to,toaster.half,-1]]
})
export {kitchen as layout}
// [distance, place across the road]. Pads boost, so each asks for something.
export const pads=[[34,-5],[34,5],[163,9.4],[256,6.2],[298,-3.4],[298,3.4],[416,0],[492,6.4],[572,-4.5],[574,4.5],[708,0],[728,-5],[728,5]]
// [distance, first and last place across, how many].
export const boxes=[[62,-6.5,6.5,6],[163,-11.5,-7,3],[284,-5.6,5.6,5],[432,-6,6,6],[590,-6,6,6],[668,-5.6,5.6,5]]
export const cogs=[[20,0],[78,-4],[104,-5],[124,-6],[150,5],[178,-3],[214,0],[238,-5.5],[322,0],[346,5],[366,6],[386,5],[442,0],[470,-5.5],[504,-6],[532,4],[546,5],[602,-5],[624,3],[646,0],[684,-6],[718,-3.4]]

// ---- What moves over the road ---------------------------------------------------
// Copper ladles swing from the shelf in the Cereal Tunnel, a gas ring in the shortcut
// flares up, and two oranges roll over the flour. See hazards.js.
const drip=c=>{c.lineWidth=13;c.beginPath();c.moveTo(34,-58);c.lineTo(4,22);c.stroke();c.beginPath();c.arc(-10,18,34,-.35,2.8);c.closePath();c.fill();c.lineWidth=7;for(const s of [-1,1]){c.beginPath();c.arc(20,-60,118,PI/2+s*.42-.1,PI/2+s*.42+.1);c.stroke()}}
export const hazardKinds={
 ladle:{name:'ladle',radius:1.75,effect:'bump',high:1.7,sign:drip,dusty:false,voice:['roll-wood',1.6,.16,24]},
 duck:{name:'rubber duck',radius:2.1,effect:'bump',high:2,dusty:false,voice:['roll-wood',1.2,0,20],sign:c=>{c.beginPath();c.arc(-16,-24,24,0,7);c.fill();c.beginPath();c.ellipse(8,22,46,28,0,0,7);c.fill();c.beginPath();c.moveTo(-38,-30);c.lineTo(-64,-20);c.lineTo(-38,-12);c.fill();c.beginPath();c.moveTo(40,14);c.lineTo(66,-14);c.lineTo(52,32);c.fill()}},
 jelly:{name:'jelly',radius:2.3,effect:'launch',high:2.4,dusty:false,turns:false,voice:['roll-grass',.6,0,22],sign:c=>{c.beginPath();c.moveTo(-46,34);c.lineTo(-34,-2);c.lineTo(-20,-8);c.lineTo(-14,-34);c.lineTo(14,-34);c.lineTo(20,-8);c.lineTo(34,-2);c.lineTo(46,34);c.closePath();c.fill();c.beginPath();c.arc(0,-46,9,0,7);c.fill();c.lineWidth=7;for(const s of [-1,1]){c.beginPath();c.arc(s*46,-10,16,s>0?-1:PI-1,s>0?1:PI+1);c.stroke()}}},
 pepper:{name:'peppercorn',radius:1.5,effect:'spin',turns:false,voice:['roll-wood',.9,.4,32],sign:c=>{for(const [x,y,r] of [[-22,18,26],[26,24,20],[8,-26,24]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}for(const y of [-30,0,30]){c.beginPath();c.moveTo(-70,y);c.lineTo(-52,y);c.stroke()}}},
 flame:{name:'gas flame',radius:2,effect:'spin',board:false,dusty:false,voice:['roll-grass',2.2,.3,24]}
}
export const hazards=[
 ['ladle',423,4.4,0,{move:'swing',rope:10.6,wide:6.6}],['ladle',444,4.4,.3,{move:'swing',rope:10.6,wide:6.6}],
 ['flame',480,4.6,0,{move:'burst',cut:[0,19],warn:1.1,last:1.3}],
 ['jelly',78,9,.2],
 ['duck',243,11,0],
 ...[0,.13,.26].map(from=>['pepper',561,7.4,from,{move:'pass',share:.36,reach:5,hop:2.6}]),
 ['orange',603,7.6,.25],['orange',613,7.6,.75]
]

// ---- What the road is made of, from where on ----------------------------------
// [from, name, note, surface, sound under the tires]
export const sections=[
 [0,'Chalk Straight','Start and finish','slate','stone'],[98,'Breadboard Sweep','Banked left','board','wood'],
 [203,'The Sink','180 round the tap','steel','plastic'],[296,'Breadboard Jump','Trick off the end','board','wood'],
 [328,'Tablecloth Turn','Long drift right','cloth','carpet'],[411,'Cereal Tunnel','Under the shelf','slate','stone'],
 [455,'The Hob','Banked round the fire','iron','stone'],[529,'Peppercorn','Tight right','board','wood'],
 [582,'Flour Drifts','Rollers','flour','dirt'],[663,'Chalk Straight','Home','slate','stone']
]
export const {sectionAt,places,regionAt}=kitchen.name(sections,'The Counter')

// ---- The counter, for the map, the camera and the sounds ------------------------
const {bounds}=kitchen,chart={slate:[63,106,112],board:[190,120,62],steel:[150,166,176],cloth:[188,62,56],iron:[44,46,52],flour:[226,214,196]}
kitchen.chart={extent:130,z:(bounds.z0+bounds.z1)/2}
kitchen.colorAt=(x,z)=>{
 if(kitchen.outside(x,z,0))return null
 const s=kitchen.near(x,z),off=s?abs(s.off):99
 if(!s||off>max(s.p.left,s.p.right)||s.off>s.p.right||-s.off>s.p.left)return [146,104,66]
 return off>s.p.half||s.p.cut!==undefined?[238,226,206]:chart[sectionAt(s.p.distance)[3]]
}
// What the wheels throw up there, see kickup.js.
kitchen.surfaceAt=(x,z)=>{const s=kitchen.near(x,z);return !s?'board':s.p.cut!==undefined?'sugar':abs(s.off)>s.p.half?s.p.distance>216&&s.p.distance<290?'suds':'sugar':sectionAt(s.p.distance)[3]}
kitchen.materialAt=(x,z)=>{const s=kitchen.near(x,z);return !s?'wood':s.p.cut!==undefined||abs(s.off)>s.p.half?'dirt':sectionAt(s.p.distance)[4]}

// ---- Things in the way -----------------------------------------------------------
export const beside=kitchen.beside
export const posts=islandSolids[COURSE]
// Loose things on the sugar and round the toaster. A car sends them flying.
const cone=(d,side)=>{const {x,z}=beside(d,side);return {kind:'cone',x,z,mass:.07,core:.2,friction:.7,shapes:[['box',[.43,.06,.43],[0,.06,0],5],['cylinder',[.31,.25],[0,.43,0]],['cylinder',[.3,.12],[0,1.04,0]]]}}
const cube=(d,side,k)=>{const {x,z,turn}=beside(d,side),h=.42;return {kind:'sugar',x:x+.03*k,z,lift:h+k*h*2,turn:turn+k*.7+d,mass:.05,core:0,friction:.7,shapes:[['box',[h-.01,h-.01,h-.01],[0,0,0]]]}}
const pile=(d,side)=>[cube(d-.5,side,0),cube(d+.5,side,0),cube(d,side,1)]
export const loose=[
 ...[[149,0],[147,-1.6],[147,1.6],[173.5,0],[174.5,2.1]].map(([d,s])=>cone(d,s)),
 ...[[243,-11.5],[262,-11.5],[357,12.4],[372,12.4],[386,12.4],[482,-11.6],[496,-11.6],[508,-11.6]].flatMap(([d,s])=>pile(d,s)),
 ...[546,553,560].flatMap(d=>pile(d,-9.6))
]

// ---- What moves round the track -----------------------------------------------------
export const life=wildlife({
 rails:{x:-62,r:7,z0:22,z1:34},
 // In step with each other, so they never meet: see airshow.js.
 flights:{
   redplane:circuit({speed:16,laps:1250,rolls:[.02],points:[[0,20,5],[36,19,-30],[66,19,-54],[92,23,-30],[92,22,20],[66,18,52],[34,19,40],[0,20,5],[-36,18,-28],[-66,19,-54],[-94,23,-28],[-94,22,24],[-66,18,54],[-34,19,38]]}),
   woodplane:circuit({speed:10.5,laps:2250,late:8.4,seed:1,points:[[-24,17,6],[-32,15,30],[-54,17,38],[-80,15,30],[-94,17,6],[-82,15,-22],[-58,18,-34],[-36,16,-22]]}),
   dart:glide({gap:28.8,throws:[
     {from:[138,27,26],heading:-1,speed:12,bends:[[1,.06],[5,-.06],[9,.05]],drop:15.5},
     {from:[52,27,-114],heading:.55,speed:12.5,bends:[[1.5,-.08],[6,.08]],drop:15.5},
     {from:[-26,27,104],heading:-2.2,speed:12,bends:[[1,-.05],[5,.1],[9,-.08]],drop:15.5}
   ]})
 },
 rounds:[[[31,4.15,6],[26.7,1.54,-29.2],[40.6,2.89,-52]],[[-12,2.68,29],[-8,2.6,18],[-25,3.57,2],[-30,1.53,8]],[[74,4.5,34],[76,6.73,46],[79,3.07,5],[76,3.33,-9]],[[1,2.65,24],[-12,.9,3],[19,1.85,47.9]]],
 hives:[[31,6,6],[31,6,6],[31,6,6],[75,4,20],[75,4,20],[-28,4,34],[-28,4,34]],
 steam:[[31,5.2,7],[-17,5.4,-38]]
})
