// The offroad trials on the newer land of The Backyard: the vegetable garden. See
// stages.js for how a trial is laid out: trial(id, 4, name, grade, [platinum, gold,
// silver], pen).
import {pen,skins,trial,EAST} from './trialkit.js'
const skin={...skins.yard,step:'nestbox',tip:'eggbox'}
// Up the ramp like the hens do, along their perches and over what they laid.
const henHouse=()=>pen({x:108.6,z:-92.6,a:EAST,w:3.5,skin,seed:83}).pace(3)
 .gate().soil(3).run(5.4,{rise:1.9,look:'henramp'}).run(3).gate()
 .pace(2.2).run(2).pipes(5,{r:.5,look:'perch'}).run(3).gate()
 .pace(2.4).run(1).sheet(7.6,'eggs',.36,{look:'eggcrate',n:5,across:3}).run(3).gate()
 .pace(2.2).run(1).pillars([[.3,0],[0,.34],[.34,.06],[.06,.34],[.3,0]],{each:1.7,look:'nestbox'}).run(3).pace(3).gate()
 .bend(1,90,{r:10,bank:.3}).gate().bend(1,90,{r:10,bank:.3}).run(1).gate()
 .pace(5.6).run(4.4).jump(1.6,{lip:.5}).run(4.8).gate()
 .pace(2.2).run(.8).sheet(6.4,'sag',.62,{look:'trough'}).run(2.4).gate()
 .pace(1.9).run(1).wobble(5,{tilt:.17,w:3}).run(2.4).gate()
 .pace(1.9).run(1.3).land(31).soil(3).gate()
// Up a giant's vegetable plot, and nothing there keeps still.
const beanstalk=()=>pen({x:111.4,z:94,a:EAST,w:2.9,skin:{...skin,step:'lid'},seed:89}).pace(6)
 .gate().soil(4).climb(3.6,43,{look:'lid'}).run(3).gate()
 .pace(2.2).run(1).sway(4,{tilt:.26,look:'label'}).run(3).gate()
 .pace(2.2).run(1).domes(8.2,[[-.72,1.4,1.05,.38],[.74,2.9,1.05,.44],[-.74,4.5,1.05,.48],[.72,6.2,1.05,.42]],{look:'flowerpot',edge:7}).run(3).gate()
 .pace(3.4).run(1).drums(4,{r:.76,spin:-.5,look:'churn'}).run(3).gate()
 .pace(6).run(3).climb(2.6,46,{look:'lid'}).run(3).pace(3).gate()
 .bend(-1,90,{r:10,bank:.8}).gate().bend(-1,90,{r:10,bank:.8}).run(1).gate()
 .pace(2.4).run(1).sheet(9.4,'ribbon',1.7,{look:'leaf',n:1}).run(3).gate()
 .pace(7.7).run(6.6).jump(2.2,{lip:.9,drop:.6}).run(5).gate()
 .pace(4).run(2.6).rotten(5,{each:1.5,hold:.8,look:'seedtray'}).run(3).pace(3).gate()
 .pace(1.6).run(1).climb(-3,27,{look:'lid'}).run(3.4).land(32).soil(3).gate()
export const yardTrials=[
 trial('hen-house',4,'The Hen House','Medium',[36,50,90],henHouse()),
 trial('beanstalk',4,'Beanstalk','Extreme',[50,70,125],beanstalk())
]
