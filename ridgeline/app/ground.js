// What a tire is rolling on, for the sound of it. Grip lives with each course.
import {offroadSurface,south} from './offroad.js'
import {table,tableSurface} from './pizzeria.js'
import {byCourse} from './stages.js'
const {abs}=Math
// By course number.
const courses=[,
 (x,z,y)=>{
   if(x>table.x0)return tableSurface(x,z)
   if(z<south)return offroadSurface(x,z,y)
   if(z< -3&&z> -47&&x> -55&&x< -23&&!(z< -33&&z> -41&&x> -26))return 'paper'
   if(z< -6&&z> -40&&abs(x-32)<4.6)return 'stone'
   if(abs(x-10)<5&&z<1&&z> -19)return 'paper'
   return 'wood'
 },
,
 ()=>'stone'
]
// What the offroad trials are made of. Everything not listed is wood.
const stuff={trough:'plastic',leaf:'grass',flowerpot:'stone',seedtray:'plastic',eggbox:'paper',travertine:'stone',hotpool:'stone',crust:'stone',tippy:'stone',raft:'stone',crater:'stone',walkbeam:'plastic',oildrum:'plastic',tin:'plastic',cushion:'carpet',sleeve:'paper',sleeves:'paper',chute:'plastic',funnel:'plastic',marblelift:'plastic',fader:'plastic',record:'plastic',flipper:'plastic',ravioli:'carpet',grissini:'paper',parmesan:'stone',gouda:'plastic',peel:'wood',moka:'plastic',mozzarella:'carpet',cracker:'paper',lasagna:'carpet',tagliatelle:'carpet',emmental:'plastic',rigatoni:'plastic',spanner:'plastic',hoist:'plastic',sander:'paper',level:'plastic',shaker:'plastic',barrier:'plastic',creeper:'carpet',airbag:'carpet',blade:'plastic',socket:'plastic',roller:'plastic',screwdriver:'plastic',belt:'carpet',turntable:'plastic',stamp:'stone',key:'plastic',bobber:'plastic',pan:'plastic',chrome:'plastic',cheek:'plastic',sponge:'carpet',toast:'paper',slab:'stone',sandstone:'stone',cinder:'stone',stone:'stone',potato:'dirt',sandbed:'dirt',book:'paper',storybook:'paper',can:'plastic',drum:'plastic',block:'plastic',crayon:'plastic',marble:'plastic',sluice:'stone',guttering:'plastic',spoil:'dirt',rubble:'stone',turf:'grass',eggtray:'paper',tent:'carpet',ruled:'plastic',xylophone:'plastic',shingle:'stone',jigsaw:'plastic',battlement:'plastic',cake:'carpet',skin:'carpet',plate:'plastic',bowl:'plastic',ball:'plastic',tyre:'carpet',raceway:'plastic',pipe:'plastic',wire:'plastic',rung:'plastic',steelbar:'plastic',coil:'plastic'}
const trial=(course,x,z,y)=>{
 const kit=byCourse[course],piece=kit?.on(x,z)
 // A board overhead is not what the tires are on.
 return piece&&kit.top(x,z)<=y+.3?stuff[piece.look]??'wood':null
}
// y is the chassis height, for bridges. height(x, z) is the course's ground.
export const groundAt=(course,x,z,y,height)=>trial(course,x,z,y)??courses[course]?.(x,z,y,height)??'dirt'
