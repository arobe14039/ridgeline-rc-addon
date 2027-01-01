// The offroad trials, from Medium to Extreme on each course. Each is one
// line of obstacles split into checkpoints, and every section can be driven
// from a standing start. Layout only: stagekit.js turns it into surfaces and
// stagescape.js draws it.
import {createStage} from './stagekit.js'
import {pen,skins,trial,EAST,NORTH,SOUTH} from './trialkit.js'
import {kitchenTrials} from './kitchentrials.js'
import {labTrials} from './labtrials.js'
const {min,hypot}=Math

// Every trial is a long way out, a sweeping bend and a way back. Wide ones have
// obstacles between the parts of the bend. No obstacle comes back in another
// trial of the same course, apart from ramps, ledges and gaps.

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

// Medal times in seconds: platinum, gold, silver. Finishing is bronze. Gold is a
// clean, careful run in any offroad vehicle and platinum takes real risks.
export const stages=[
 trial('chopping-block',1,'Chopping Block','Medium',[27,38,70],choppingBlock()),
 trial('sink-or-swim',1,'Sink or Swim','Hard',[33,46,90],sinkOrSwim()),
 trial('babel',1,'Tower of Books','Extreme',[38,53,100],towerOfBabel()),
 ...kitchenTrials,
 ...labTrials,
]
// How far a point is from the nearest trial on a course, up to its edge.
export const beside=(course,x,z)=>stages.reduce((d,s)=>s.course===course?s.path.reduce((d,p)=>min(d,hypot(p.x-x,p.z-z)-p.half),d):d,Infinity)
export const byCourse=[0,1,2,3].map(course=>createStage(stages.filter(s=>s.course===course)))
