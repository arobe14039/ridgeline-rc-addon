// The offroad trials in the garage's second bay. See stages.js for how a trial
// is laid out.
import {pen,skins,trial,EAST} from './trialkit.js'
// Across the workbench: sockets, spanners, a tape measure and a belt sander.
const toolTime=()=>pen({x:80,z:-57,a:EAST,w:3.5,skin:skins.lab,seed:31}).pace(3)
 .gate().soil(3).run(5,{rise:1.5}).run(2.4).gate()
 .pace(2.4).domes(8,[[-.75,1.5,.85,.4],[.75,3.1,.85,.4],[-.75,4.7,.85,.4],[.75,6.3,.85,.4]],{look:'socket',edge:6,hole:.4}).run(2.6).gate()
 .pace(2).run(1.3).rails(7,{wide:.86,look:'spanner'}).run(2.4).gate()
 .pace(2.2).ride(5.4,{rise:2.6,look:'hoist'}).run(3).gate()
 .pace(2.8).run(1).sheet(10,'ribbon',1.1,{look:'blade',n:1.5}).run(2.6).gate()
 .pace(5).belt(7,1.8,{look:'sander'}).run(1.6).jump(1.9,{lip:.6,drop:.3}).run(5).pace(3).gate()
 .bend(1,90,{r:9}).gate().bend(1,90,{r:9}).run(2).gate()
 .pace(2.4).logs(4,{h:.36,space:2.2,look:'screwdriver'}).run(2.6).gate()
 .pace(1.8).run(.8).seesaw(7.4,{tilt:.2,look:'level',w:2.8}).run(2.8).gate()
 .pace(2.2).twist(4,{h:.34,space:2,look:'offcut'}).run(2.8).gate()
 .pace(2.4).run(6,{rise:-1.4}).run(1.5).land(26).soil(5).gate()
// What a car has to survive before it may leave the garage.
const crashTest=()=>pen({x:106,z:57,a:EAST,w:3.3,skin:skins.lab,seed:32}).pace(3)
 .gate().soil(3).climb(2.6,34).run(2.6).gate()
 .pace(2.6).drums(4,{r:.85,spin:-1,look:'roller'}).run(3).gate()
 .pace(2.4).shakers(4,{swing:.3,period:2,wave:.3,look:'shaker'}).run(3).gate()
 .pace(2.6).swing(9,{look:'mallet',side:-1}).run(2).gate()
 .pace(2.4).ladder(3.6,5.2,{look:'steelbar',each:1}).run(3).gate()
 .pace(3).bend(-1,90,{r:9}).gate().bend(-1,90,{r:9}).run(2).gate()
 .pace(2.2).pumps(4,{swing:.34,period:3}).run(3).gate()
 .pace(6.6).run(6).jump(2.3,{lip:.8,drop:.6}).run(5.6).pace(3).gate()
 .pace(2.6).trampolines(3,{each:3,depth:.42,look:'airbag'}).run(3).gate()
 .pace(1.9).run(.8).wobble(4.6,{tilt:.17,look:'creeper'}).run(1).wobble(4.6,{tilt:.17,look:'creeper'}).run(2.8).gate()
 .pace(2).pillars([[0,.34],[.34,0],[.4,.06],[.06,.4]],{each:1.7,look:'barrier'}).run(2.6).gate()
 .pace(1.8).climb(-2.4,34).run(2).land(34).soil(5).gate()
export const labTrials=[
 trial('tool-time',3,'Tool Time','Medium',[47,67,110],toolTime()),
 trial('crash-test',3,'Crash Test','Hard',[53,80,140],crashTest())
]
