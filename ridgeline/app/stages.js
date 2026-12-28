// The offroad trials: three on each course, from Medium to Extreme. Each is one
// line of obstacles split into checkpoints, and every section can be driven
// from a standing start. Layout only: stagekit.js turns it into surfaces and
// stagescape.js draws it.
import {pen,createStage} from './stagekit.js'
const {PI,abs,min,max,hypot}=Math
const EAST=-PI/2,WEST=PI/2,NORTH=0,SOUTH=PI

const skins={
 desert:{deck:'plank',beam:'sleeper',step:'slab',bar:'log',rock:'sandstone',tray:'sandbed',tip:'plank',bend:'plank'},
 kitchen:{deck:'board',beam:'ruler',step:'book',bar:'pin',drum:'can',rock:'chocolate',tray:'traybake',tip:'chopping',bend:'beech'},
 toys:{deck:'rulerwood',beam:'track',step:'block',bar:'crayon',drum:'drum',rock:'marble',tray:'crate',tip:'rulerwood',bend:'raceway'},
 yard:{deck:'board',beam:'timber',step:'cinder',bar:'log',rock:'stone',tray:'pallet',tip:'ply',bend:'board'}
}
// Drivers line up a little behind the first checkpoint.
const trial=(id,course,name,grade,medals,p)=>{
 const s=p.done(),[g]=s.gates
 return {id,course,name,grade,medals,start:{x:g.x-g.dx*2.4,z:g.z-g.dz*2.4,y:g.y+.8,a:Math.atan2(-g.dx,-g.dz)},...s}
}

// Every trial is a long way out, a sweeping bend and a way back. Wide ones have
// obstacles between the parts of the bend. No obstacle comes back in another
// trial of the same course, apart from ramps, ledges and gaps.

// ---- Red Rock Pass ---------------------------------------------------------------------
// Through the old mine: ties, an ore lift, a sluice and what the diggers left.
const prospector=()=>pen({x:45,z:13,a:SOUTH,y:2.2,floor:2.2,w:3.5,skin:skins.desert,seed:11}).pace(3.2)
 .gate().soil(3).rungs(9,{space:.72,flat:.46,look:'tie'}).run(3).gate()
 .pace(2.2).ride(5.4,{rise:3}).run(3).gate()
 .pace(2.2).rocks(7,{h:[.3,.5]}).run(3).gate()
 .pace(2.8).run(1).sheet(9,'gutter',.75,{look:'sluice'}).run(3).gate()
 .pace(5.5).run(4.4).jump(1.5,{lip:.45}).run(4.6).pace(3).gate()
 .bend(-1,60).pace(2.5).run(1).sheet(7,'eggs',.38,{look:'spoil',n:4}).run(2).gate()
 .pace(3).bend(-1,60).pace(2).run(1).pillars([[0,.3],[.3,0],[.05,.35],[.35,.05]],{each:1.75,look:'dynamite'}).run(2).gate()
 .pace(3).bend(-1,60).run(3).gate()
 .pace(2.4).logs(3,{h:.36,space:2.2}).run(2.4).run(4,{rise:-1.4}).run(3).gate()
 .pace(2.4).domes(8,[[-.7,1.5,.8,.42],[.8,3,.8,.42],[-.7,4.5,.8,.42],[.8,6,.8,.42]],{look:'keg',edge:5}).run(2.6).gate()
 .pace(2).ground(3.7).land(30).soil(5).gate()
// A railway bridge that lost most of itself, high over the ridge.
const trestle=()=>pen({x:58,z:5,a:NORTH,y:1,floor:1,w:3,skin:skins.desert,seed:21}).pace(4)
 .gate().soil(3).climb(3,38).run(3).gate()
 .pace(2.2).run(1.5).rails(8,{rise:1.2,wide:.86}).run(3).gate()
 .pace(2.2).run(1).sheet(11,'ribbon',1.15,{n:1}).run(3).gate()
 .pace(7.7).run(6.4).jump(2.4,{lip:.8,drop:.3}).run(5).pace(3.2).gate()
 .pace(4).run(3).rotten(6,{hold:1}).run(3).pace(3).gate()
 .bend(1,90,{r:10}).gate().bend(1,90,{r:10}).run(3).gate()
 .pace(2).run(1).hopper(9,.42,{n:3}).run(3).gate()
 .pace(2).run(2,{rise:-.5}).sway(5,{tilt:.17}).run(2,{rise:.5}).run(3).gate()
 .pace(1.8).run(1.5).climb(-3,40).run(3.4).gate()
 .pace(4).swing(4.8,{look:'bucket',rise:.75,t:3.2}).pace(1.8).run(1.8,{rise:.2}).gate()
 .pace(1.6).land(40).soil(5).gate()
// Straight up the mesa, one wall after another.
const ladder=()=>pen({x:-51,z:-3,a:NORTH,y:2.6,floor:2.6,w:2.8,skin:skins.desert,seed:31}).pace(6)
 .gate().soil(4).climb(4,38).run(2.5).gate()
 .pace(3).step(.36,3.4).step(.4,2.5).run(2.1,{rise:.5}).run(1).gate()
 .pace(2.4).run(1).stamps(5).run(3).gate()
 .pace(2.6).boulder(1.5,.85).run(1.6).boulder(1.6,.95).run(3).gate()
 .pace(6).run(3).climb(4.4,45).run(3).gate()
 .pace(1.9).run(1.3).pipes(7,{r:.44}).run(3).gate()
 .pace(6).run(3).climb(3.2,48).run(3).pace(3).gate()
 .bend(1,90,{r:10,bank:.8}).gate().bend(1,90,{r:10,bank:.8}).run(1).gate()
 .pace(7.7).run(7).jump(2.9,{lip:1,drop:.6}).run(5.5).gate()
 .pace(1.9).run(1).lean(8,1.15).run(3).gate()
 .pace(2).run(1).sheet(9,'ridge',.47,{look:'rubble'}).run(3).gate()
 .pace(1.6).run(1).climb(-3.4,32).run(3.4).gate()
 .pace(2).step(-.6,2.6).step(-.65,2.6).step(-.6,3).gate()
 .pace(1.5).run(1).climb(-4.4,31).run(3).ground(1.2).land(40).soil(5).gate()

// ---- Kitchen ---------------------------------------------------------------------------
// Baking day, all over the chopping block.
const choppingBlock=()=>pen({x:14,z:-62.2,a:EAST,w:3.4,skin:skins.kitchen,seed:41}).pace(3)
 .gate().soil(2.6).stairs(3,.32,2.4).run(3).gate()
 .pace(2.2).logs(3,{h:.36,space:2.1}).run(3).gate()
 .pace(2.4).sheet(7.5,'eggs',.34,{look:'eggtray',n:5,across:3}).run(3).pace(3).gate()
 .bend(-1,90,{r:8}).gate().bend(-1,90,{r:8}).run(1).gate()
 .pace(2).scale(4.2,{depth:.38}).run(1.8).gate()
 .pace(5).run(3.4).jump(1.4,{lip:.45}).run(3).gate()
 .pace(2.2).domes(5.4,[[.3,1.4,1.35,.24],[-.3,4,1.35,.34]],{look:'plate',edge:8}).run(2).gate()
 .pace(2).land(30).soil(3.6).gate()
// Across the dirty dishes. The water is a long way down.
const sinkOrSwim=()=>pen({x:-18,z:-55.1,a:NORTH,w:3,skin:skins.kitchen,seed:47}).pace(3)
 .gate().soil(3).step(.36,3.2).step(.42,3.6).gate()
 .pace(2.2).run(1.5,{rise:.65}).run(1.3).pipes(6,{r:.4,look:'pipe'}).run(2.4).gate()
 .pace(3).sponges(5,{depth:.55,speed:.4}).run(2.4).gate()
 .pace(2.2).domes(6.4,[[-.5,1.5,1.15,.55],[.55,4.2,1.15,.6]],{look:'bowl'}).run(2).pace(3).gate()
 .bend(1,90,{r:8.5}).gate().bend(1,90,{r:8.5}).run(1).gate()
 .pace(7).run(5.2).jump(2.1,{lip:.7,drop:.3}).run(4.4).gate()
 .pace(2.2).run(1.3).rungs(10,{space:.58,r:.13,look:'wire'}).run(2.4).gate()
 .pace(4).run(.6).swing(7.5,{look:'mug',t:4}).run(2.4).gate()
 .pace(1.6).land(38).soil(3.9).gate()
// Every pot, book and tin the kitchen owns, stacked as high as it goes.
const towerOfBabel=()=>pen({x:-53,z:-59.5,a:NORTH,w:2.7,skin:skins.kitchen,seed:53}).pace(2.6)
 .gate().soil(4.1).step(.36,4,{w:3.3}).pace(4).climb(3.21,37,{w:3.3}).run(3).gate()
 .pace(3).run(1).ladder(2.4,3.2,{r:.2,proud:.1,each:.75,look:'steelbar'}).run(3).gate()
 .pace(2.4).rocks(7,{h:[.45,.72],r:[.85,1.3]}).run(3).gate()
 .pace(2.2).run(1).ride(5.2,{rise:2.7,speed:4.5,look:'toast'}).run(3).pace(3).gate()
 .bend(1,90,{r:10,bank:.7}).pace(1.8).run(1).wobble(5,{tilt:.24,w:2.4}).run(2).gate()
 .pace(3).bend(1,90,{r:10,bank:.7}).run(1).gate()
 .pace(7.7).run(7).jump(2.6,{lip:1,drop:.9}).run(5,{w:3.4}).gate()
 .pace(1.8).step(-.6,2.4,{look:'cake'}).step(-.65,2.9,{look:'cake'}).gate()
 .pace(1.6).run(1).climb(-4,33).run(3).land(38).soil(3).gate()

// ---- Playroom ------------------------------------------------------------------------
// Music, crayons and half a set of balls.
const toyBox=()=>pen({x:-104,z:100,a:EAST,w:3.6,skin:skins.toys,seed:3}).pace(3)
 .gate().soil(3).run(2.6,{rise:1}).run(1).logs(4,{h:.27,space:1.9}).run(3).gate()
 .pace(2.2).keys(10).run(3).gate()
 .pace(3).run(3,{rise:.7}).run(1).sheet(9,'wave',.55,{n:2,look:'ruled'}).run(3).pace(3.2).gate()
 .bend(-1,60,{r:9}).pace(2.2).run(1).domes(5.6,[[-.7,1,.85,.42],[.75,2.6,.85,.42],[-.7,4.3,.85,.42]],{look:'ball'}).run(2.2).gate()
 .pace(3).bend(-1,60,{r:9}).pace(1.8).seesaw(7,{tilt:.17}).run(2).gate()
 .pace(3).bend(-1,60,{r:9}).run(3).gate()
 .pace(6).run(5).jump(1.6,{lip:.5}).run(5.5).gate()
 .pace(2.2).run(1).pillars([[.24,0],[0,.24],[.26,0],[0,.26]],{each:1.8,look:'jigsaw'}).run(3).gate()
 .pace(1.8).step(-.5,2.4,{look:'storybook'}).step(-.5,3,{look:'storybook'}).run(1).land(28).soil(4).gate()
// Everything on the shelf, balanced on something else.
const shelfLife=()=>pen({x:7,z:97.6,a:EAST,w:3,skin:skins.toys,seed:8}).pace(3)
 .gate().soil(3).step(.36).step(.4).step(.44,3).gate()
 .pace(2).run(1).stamps(6,{look:'bobber',swing:.36,period:2.7}).run(3).gate()
 .pace(3).run(1).shingles(6,{h:.3,rise:1.4,each:1.6,look:'xylophone'}).run(3).gate()
 .pace(2.4).run(1).rails(7,{rise:.8,wide:.86}).run(3).pace(3).gate()
 .bend(-1,60,{r:8.2}).pace(2.4).run(1).trampolines(2,{depth:.3}).run(2.2).gate()
 .pace(3).bend(-1,60,{r:8.2}).pace(4).run(1).swing(6,{look:'bauble',t:3.4}).run(2).gate()
 .pace(3).bend(-1,60,{r:8.2}).run(2).gate()
 .pace(7).run(6).jump(2,{lip:.8,drop:.5}).run(6).gate()
 .pace(3.4).run(1).ladder(1.9,4.4,{r:.24,proud:.1,each:.8,look:'coil'}).ladder(-1.9,4.4,{r:.24,proud:.1,each:.8,look:'coil'}).run(3).gate()
 .pace(1.6).run(1).climb(-3,30).run(3).land(34).soil(4).gate()
// Towers of blocks with very little between them.
const blockParty=()=>pen({x:12,z:-62,a:EAST,w:2.7,skin:skins.toys,seed:5}).pace(3)
 .gate().soil(3).step(.34,3,{w:3.4}).step(.36,3,{w:3.4}).step(.38,3,{w:3.4}).run(3,{rise:.69,w:3.4}).run(2).gate()
 .pace(5).run(3).run(4,{rise:4.2}).run(3).gate()
 .pace(2).run(1).pillars([[0,.36],[.36,0],[.1,.44],[.44,.1],[0,.36]],{each:1.7,thick:1}).run(3).gate()
 .pace(4.6).run(2).rotten(6,{each:1.53,hold:.8,look:'block'}).run(3).gate()
 .pace(6).run(3).climb(3,46).run(3).pace(3).gate()
 .bend(-1,90,{r:12,bank:.8}).gate().bend(-1,90,{r:12,bank:.8}).gate()
 .pace(7.7).run(7).jump(2.2,{lip:.9,drop:.6}).run(5).gate()
 .pace(3.4).run(1).drums(6,{r:.84,rise:.06}).run(3).gate()
 .pace(1.8).run(1).wobble(4.6,{tilt:.24,w:2.3}).run(1.5,{w:2.4}).seesaw(7,{tilt:.26,w:2.4}).run(3).gate()
 .pace(2.6).rungs(7,{space:1.2,flat:.84,look:'battlement'}).run(3).gate()
 .pace(1.5).run(1).climb(-4.6,29).run(3.4).land(38).soil(4).gate()

// ---- Backyard ----------------------------------------------------------------------------
// Half a woodpile and whatever the shed was hiding.
const timberYard=()=>pen({x:46,z:34,a:SOUTH,w:3.5,skin:skins.yard,seed:61}).pace(3)
 .gate().soil(3).stairs(3,.34,2.5).run(3).gate()
 .pace(2.4).run(1).pile(4).run(3).gate()
 .pace(2.4).domes(8,[[-.75,1.3,.85,.3],[.75,2.6,.85,.42],[-.75,4,.85,.46],[.75,5.4,.85,.42],[-.75,6.8,.85,.3]],{look:'stump',edge:9}).run(3).pace(3).gate()
 .bend(-1,90,{r:10}).gate().bend(-1,90,{r:10}).run(2).gate()
 .pace(2.4).rungs(8,{space:.86,flat:.62,look:'slat'}).run(3).gate()
 .pace(5.6).run(4.6).jump(1.6,{lip:.5}).run(5).gate()
 .pace(2.2).domes(8.4,[[0,1.9,1.55,.38],[0,5.7,1.55,.38]],{look:'tyre',hole:.62}).run(3).gate()
 .pace(1.9).run(1).land(32).soil(5).gate()
// Every obstacle lifts one wheel.
const frameTwister=()=>pen({x:-71,z:-31,a:NORTH,w:3,skin:skins.yard,seed:67}).pace(2.4)
 .gate().soil(3).step(.38).step(.44,4).gate()
 .pace(2).run(1).pumps(5,{swing:.21}).run(3).gate()
 .pace(2.2).logs(4,{h:.37,space:2.2,skew:.32}).run(3).gate()
 .pace(2).run(1).sheet(10,'moguls',.5,{n:5,look:'turf'}).run(3).pace(3).gate()
 .bend(1,90).gate().bend(1,90).run(1).gate()
 .pace(7).run(6).jump(2.2,{lip:.8,drop:.4}).run(5).gate()
 .pace(2.4).run(1).sheet(9,'gutter',.85,{look:'guttering'}).run(3).gate()
 .pace(4).run(1.3).swing(7.38,{look:'tyre',t:4.6}).run(3).gate()
 .pace(2).twist(4,{h:.46,round:true}).run(3).gate()
 .pace(1.6).land(40).soil(4.6).gate()
// Up the steep side of the dirt pile and off the top.
const widowmaker=()=>pen({x:0,z:-36,a:NORTH,w:2.8,skin:skins.yard,seed:71}).pace(6)
 .gate().soil(4).climb(3.9,41).run(3).gate()
 .pace(6).run(3).climb(2.7,47).run(3,{w:3.2}).gate()
 .pace(3).run(1).step(.42,3).step(.46,2.8).ladder(2.6,3.1,{proud:.12}).run(3).pace(2.6).gate()
 .bend(-1,60,{r:12,bank:.8}).pace(2.2).rocks(6,{h:[.38,.6],r:[.85,1.3]}).run(2.2).gate()
 .pace(2.6).bend(-1,60,{r:12,bank:.8}).pace(1.6).run(1).seesaw(7,{tilt:.26,w:2.4}).run(2.4).gate()
 .pace(2).run(1.3).rails(5,{wide:.86}).run(2).gate()
 .pace(2.6).bend(-1,60,{r:12,bank:.8}).run(1).gate()
 .pace(1.6).run(.8).shingles(5,{h:.26,rise:-2.2,each:1.5,look:'shingle'}).run(2).gate()
 .pace(1.5).run(1.2).climb(-3.6,36).run(2.3).gate()
 .pace(6.2).run(4).jump(2.1,{lip:.8,drop:.8}).pace(2.2).run(4.2).gate()
 .pace(1.5).land(33).soil(2.9).gate()

// Medal times in seconds: platinum, gold, silver. Finishing is bronze. Gold is a
// clean, careful run in any offroad vehicle and platinum takes real risks.
export const stages=[
 trial('prospector',0,'Prospector’s Trail','Medium',[46,64,105],prospector()),
 trial('trestle',0,'Broken Trestle','Hard',[48,66,115],trestle()),
 trial('ladder',0,'Devil’s Ladder','Extreme',[62,84,145],ladder()),
 trial('chopping-block',1,'Chopping Block','Medium',[27,38,70],choppingBlock()),
 trial('sink-or-swim',1,'Sink or Swim','Hard',[33,46,90],sinkOrSwim()),
 trial('babel',1,'Tower of Books','Extreme',[38,53,100],towerOfBabel()),
 trial('toy-box',2,'Toy Box Trail','Medium',[42,58,100],toyBox()),
 trial('shelf-life',2,'Shelf Life','Hard',[43,59,105],shelfLife()),
 trial('block-party',2,'Block Party','Extreme',[55,78,135],blockParty()),
 trial('timber-yard',4,'Timber Yard','Medium',[34,48,85],timberYard()),
 trial('frame-twister',4,'Frame Twister','Hard',[46,66,115],frameTwister()),
 trial('widowmaker-climb',4,'The Widowmaker','Extreme',[50,70,125],widowmaker())
]
// How far a point is from the nearest trial on a course, up to its edge.
export const beside=(course,x,z)=>stages.reduce((d,s)=>s.course===course?s.path.reduce((d,p)=>min(d,hypot(p.x-x,p.z-z)-p.half),d):d,Infinity)
export const byCourse=[0,1,2,3,4,5].map(course=>createStage(stages.filter(s=>s.course===course)))
