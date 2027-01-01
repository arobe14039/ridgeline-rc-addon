// Chassis origin at the suspension datum. massDrop lowers the Jolt frame relative to it. +Y up, -Z forward. LF, LR, RF, RR.
export function defineVehicle(config){
 const {track,wheelbase}=config
 const corners=[-1,1].flatMap(s=>[-1,1].map(end=>[s*(end>0?config.rearTrack??track:track)/2,end*wheelbase/2]))
 return Object.freeze({...config,corners})
}
const shell=[]
for(const s of [-1,1]){
  for(const z of [-1.39,0,1.39])shell.push([s*.66,-.09,z,.14])
  for(const z of [-.52,.28,1.22])shell.push([s*.58,1.04,z,.15])
  for(const z of [-1.27,1.29])shell.push([s*.62,.38,z,.14])
}
shell.push([0,.42,1.54,.32],[0,-.12,0,.13],[0,.38,-1.28,.16])

// Summit 01 is no longer in the game. Its numbers stay: the aircraft build on
// them, and the physics tests measure against them.
export const summit=defineVehicle({
 id:'summit-01',handling:{flex:.12,expo:.32,center:1.12,hold:1.23,roll:1.6},massDrop:.18,body:'expedition',color:0xffa412,
 track:1.61,wheelbase:1.88,radius:.44,width:.38,
 droop:.335,bump:.045,spring:19.62,offset:.08,
 inertia:[.92,1.05,.44],shell
})

// Real cars are drawn in inches at this scale.
export const inch=1.88/83.5
// A small old trail wheel: the narrow Trail runner option in the garage.
export const classic=Object.freeze({id:'classic-15',radius:14*inch,width:7.5*inch})
// The Hay Bale pickup crawler. Normalize the 99 mm wheelbase to the trail fleet.
// Body coordinates use millimeters above the ground at static ride height.
const mm=1.88/99
const settle=.087,thistlejackShell=[]
for(const s of [-1,1]){
 for(const z of [-18,4,26])thistlejackShell.push([s*26,29,z,3])
 for(const z of [32,74])thistlejackShell.push([s*26,46.5,z,3])
 for(const z of [4,36,62])thistlejackShell.push([s*23,73,z,2])
 thistlejackShell.push([s*17,49,-54,4],[s*14,31,-66,3],[s*24,33,74,4])
}
thistlejackShell.push([0,23,0,5],[0,34,-63,4],[0,32,74,4])
// The Mud Newt on the same chassis as the Hay Bale.
export const thistlejack=defineVehicle({
 id:'thistlejack',handling:{flex:.08,expo:.24,center:1.06,hold:1.14,roll:1.2},massDrop:.22,body:'thistlejack',color:0xd01712,mm,
 wheelbase:99*mm,track:59.8*mm,radius:19.3*mm,width:15*mm,
 offset:-29.3*mm,droop:10*mm+settle,bump:.122,spring:9.81/(4*settle),roof:47.4*mm,inertia:[.84,.97,.34],
 shell:thistlejackShell.map(([x,y,z,r])=>[x*mm,(y-29.3)*mm,z*mm,r*mm])
})
// The Rock Toad, on the same chassis with 34 x 12.5 mm
// tires. The contact shell leaves out the mirrors, tools and antenna.
const hardtop=[]
for(const s of [-1,1]){
 for(const z of [-20,4,28])hardtop.push([s*24.5,28,z,3])
 for(const z of [-14,20,60])hardtop.push([s*20,68,z,3.5])
 hardtop.push([s*17,43,-58,4],[s*13,28.5,-68,4],[s*21,33,64,4],[s*8,44,77,5])
}
hardtop.push([0,20.5,0,5],[0,37,-71,4],[0,28,66,4],[0,43,75,8])
export const brackenback=defineVehicle({
 id:'brackenback',handling:{flex:.09,expo:.32,center:1.12,hold:1.22,roll:1.55},massDrop:.2,body:'brackenback',color:0x84cc00,mm,
 wheelbase:99*mm,track:57.5*mm,radius:17*mm,width:12.5*mm,
 offset:-27*mm,droop:10*mm+settle,bump:.1,spring:9.81/(4*settle),roof:45.6*mm,inertia:[.9,1.03,.38],
 shell:hardtop.map(([x,y,z,r])=>[x*mm,(y-27)*mm,z*mm,r*mm])
})
const pickupShell=[]
for(const s of [-1,1]){
 for(const z of [-71,-18,17,77])pickupShell.push([s*26,36,z,4])
 for(const z of [-12,6])pickupShell.push([s*18,70,z,5])
 for(const z of [-68,70])pickupShell.push([s*25,51,z,5])
}
pickupShell.push([0,22,0,5],[0,37,-72,4],[0,36,81,4])
export const furrowby=defineVehicle({
 id:'furrowby',handling:{flex:.1,expo:.39,center:1.18,hold:1.3,roll:1.85},body:'furrowby',color:0x69b3b2,massDrop:.18,mm,
 wheelbase:99*mm,track:61*mm,radius:19*mm,width:16*mm,
 offset:-29*mm,droop:10*mm+.108,bump:.072,spring:9.81/(4*.108),
 roof:46*mm,inertia:[.91,1.04,.395],
 shell:pickupShell.map(([x,y,z,r])=>[x*mm,(y-29)*mm,z*mm,r*mm])
})

// Compact die-cast touring car. Keep the antenna and rear wing out of the contact shell.
const raceShell=[]
for(const s of [-1,1]){
 for(const z of [-1.04,-.46,.45,1.03])raceShell.push([s*.43,-.035,z,.116])
 for(const z of [-.24,.49])raceShell.push([s*.31,.355,z,.116])
}
export const racer=defineVehicle({
 id:'apex-27',massDrop:.12,body:'racer',road:true,color:0x008ec7,track:1.08,rearTrack:1.1,wheelbase:1.46,
 radius:.223,width:.183,droop:.151,bump:.036,spring:48,offset:0,
 inertia:[.44,.57,.175],shell:raceShell,halfLength:1.17,roof:.49
})
// The Crumpet roadster, drawn in inches: 80 in wheelbase, 137 in long, 13 in wheels.
// The contact shell leaves out the bumpers, mirrors and antenna.
const roadster=[],crumpetRide=.1,axleHeight=11.4*inch
for(const s of [-1,1]){
 for(const z of [-57,-24,0,24,59])roadster.push([s*19,11.4,z,4])
 for(const z of [-50,-24,34,58])roadster.push([s*20,24.6,z,4])
 roadster.push([s*18,41.4,5.5,1.6])
}
roadster.push([0,41.8,3.5,1.6],[0,17,-61,3],[0,17,66,3],[0,11.5,0,3])
export const crumpet=defineVehicle({
 id:'crumpet',body:'crumpet',road:true,color:0x8a0814,massDrop:.15,ride:crumpetRide,
 wheelbase:80*inch,track:46.3*inch,rearTrack:44.75*inch,radius:axleHeight,width:6.1*inch,
 droop:crumpetRide+.052,bump:.034,spring:9.81/(4*.052),offset:0,
 inertia:[.76,.94,.2],halfLength:1.55,roof:43.4*inch-crumpetRide-axleHeight,
 shell:roadster.map(([x,y,z,r])=>[x*inch,y*inch-crumpetRide-axleHeight,z*inch,r*inch])
})
// The Gravel Hare rally car: 104.3 in wheelbase, 184 in long, 25 in tires.
// Drawn in inches at the size of a large rally RC car. The contact shell leaves
// out the splitter, canards, wing and antenna.
export const rallyInch=.018
const stage=[],stageRide=.1,stageHub=12.5*rallyInch
for(const s of [-1,1]){
 for(const z of [-76,-26,0,26,76])stage.push([s*27,13,z,5.5])
 for(const z of [-66,-34,36,74])stage.push([s*26,30,z,4.5])
 for(const z of [-6,20,42])stage.push([s*17,48.5,z,4])
}
stage.push([0,51,8,4],[0,51,28,4],[0,14,-82,5],[0,15,82,5],[0,11,0,5])
export const whirligust=defineVehicle({
 id:'whirligust-88',body:'whirligust',road:true,rally:true,color:0x5f33d6,massDrop:.22,ride:stageRide,
 wheelbase:104.3*rallyInch,track:66*rallyInch,rearTrack:66*rallyInch,radius:stageHub,width:9.7*rallyInch,
 droop:stageRide+.085,bump:.05,spring:9.81/(4*.085),offset:0,
 inertia:[.8,.98,.24],halfLength:1.66,roof:55*rallyInch-stageRide-stageHub,
 shell:stage.map(([x,y,z,r])=>[x*rallyInch,y*rallyInch-stageRide-stageHub,z*rallyInch,r*rallyInch])
})
// The Bog Badger 500 quad: 50.5 in wheelbase, 26 in tires. Drawn in inches at
// the size of a large RC quad. The contact shell leaves out the racks' rails,
// the handlebar and the antenna.
export const atvInch=.03
const quad=[],quadRide=.13,quadHub=13*atvInch
for(const s of [-1,1]){
 for(const z of [-28,-8,8,28])quad.push([s*6,14,z,3])
 for(const z of [-28,-16,20,36])quad.push([s*16,35,z,4])
 quad.push([s*18.5,16,4,3],[s*13,46.5,-7,2],[s*8,24,-36,3.5])
}
quad.push([0,45,-15,4],[0,36,8,4],[0,15,34,3.5])
export const tussock=defineVehicle({
 id:'tussock-500',handling:{flex:.1,expo:.3,center:1.1,hold:1.2,roll:1.5},body:'atv',voice:'thumper',color:0xb58a4c,massDrop:.24,ride:quadRide,
 wheelbase:50.5*atvInch,track:39*atvInch,rearTrack:38*atvInch,radius:quadHub,width:9*atvInch,
 offset:0,droop:quadRide+.14,bump:.03,spring:9.81/(4*.14),
 inertia:[.62,.7,.3],halfLength:1.28,roof:44*atvInch-quadRide-quadHub,
 shell:quad.map(([x,y,z,r])=>[x*atvInch,(y-2)*atvInch-quadRide-quadHub,z*atvInch,r*atvInch])
})
// The Dirt Cricket 200 dirt bike: 56 in wheelbase, 21 in front and 18 in rear wheels, 10.6 in
// of travel. Drawn in inches. One wheel per axle, so there is no track: see motorbike.js.
// The contact shell is what touches down in a fall: bars, pegs, seat, tail and pipe.
export const bikeInch=.0245
const falls=[],bikeSag=.085,bikeRide=.3-bikeSag,bikeHub=13.3*bikeInch
for(const s of [-1,1])falls.push([s*15,48,-8.5,1.4],[s*6,15.6,6.3,1],[s*6,33,-8,2],[s*4.5,26,22,2],[s*4,36,18,2])
falls.push([0,51.5,-14,1.6],[0,37,40,1.6],[0,41,8,1.4],[0,15.8,-3,1.6])
export const nettlewasp=defineVehicle({
 id:'nettlewasp-200',body:'nettlewasp',road:true,bike:true,voice:'twostroke',color:0x149c98,
 wheelbase:56*bikeInch,track:0,rearTrack:0,radius:bikeHub,width:4.2*bikeInch,
 droop:.3,bump:.04,spring:9.81/(4*bikeSag),offset:0,ride:bikeRide,
 inertia:[.3,.27,.085],halfLength:42*bikeInch,halfWidth:.17,roof:50*bikeInch-bikeRide-bikeHub,
 shell:falls.map(([x,y,z,r])=>[x*bikeInch,y*bikeInch-bikeRide-bikeHub,z*bikeInch,r*bikeInch])
})
// ---- The game's own RC designs, drawn in millimeters of the model at `unit` each.
// Shell rows are [x, height above the ground, z, radius] on one side of the car.
const design=({unit,wheelbase,track,rearTrack=track,radius,width,ride,sag,up,long,roof,shell,...config})=>{
 const base=ride+radius*unit
 return defineVehicle({...config,unit,wheelbase:wheelbase*unit,track:track*unit,rearTrack:rearTrack*unit,radius:radius*unit,width:width*unit,
  ride,droop:ride+sag,bump:ride-up,spring:9.81/(4*sag),offset:0,halfLength:long*unit,roof:roof*unit-base,
  shell:shell.flatMap(([x,y,z,r])=>(x?[-1,1]:[1]).map(s=>[s*x*unit,y*unit-base,z*unit,r*unit]))})
}
// Solid-axle monster truck with a diner on its mind.
export const tallorder=design({
 id:'tall-order',voice:'bigblock',wheelie:1,air:1.7,slide:{angle:.42},
 tuned:{mass:4.6,high:1.5,low:1.15,thrust:1.4,grip:.04,rate:1.15,lock:1.05,damping:.95,ramp:1.6},
 body:'monster',unit:.0054,color:0xc4161c,massDrop:.3,handling:{flex:.1,expo:.2,center:1.2,hold:1.1,roll:1.7},
 wheelbase:343,track:290,radius:84,width:96,ride:.3,sag:.15,up:.2,long:236,roof:336,inertia:[1,1.1,.62],
 shell:[[46,112,0,9],[46,112,-60,9],[46,112,60,9],[92,182,-215,12],[96,176,0,14],[92,182,210,12],[84,245,-190,10],[88,245,195,10],[66,318,-10,10],[66,318,42,10],[0,205,-230,12],[0,205,224,12]]
})
// Four-wheel-drive off-road race buggy.
export const skitter=design({
 id:'skitter-8',air:1.35,downforce:.002,tuned:{mass:1.75,high:.95,thrust:1.12,grip:.08,rate:1.15,damping:.95},
 body:'buggy',road:true,buggy:true,unit:.0049,color:0x0fb0ab,massDrop:.13,
 wheelbase:325,track:266,radius:57,width:43,ride:.16,sag:.07,up:.13,long:238,roof:128,inertia:[.62,.6,.22],
 shell:[[26,32,-150,6],[52,32,-60,6],[56,32,20,6],[50,32,90,6],[24,34,150,6],[20,62,-168,8],[22,118,-150,8],[20,110,0,8],[24,122,158,8],[60,150,205,10],[24,52,190,8]]
})
// Winged dirt sprint car: rear-wheel drive and never quite straight.
export const comet=design({
 id:'clay-comet',voice:'smallblock',tail:.6,downforce:.006,tuned:{mass:1.6,high:.95,thrust:1.12,grip:.02,rate:1.3,lock:1.12,damping:.9},
 body:'sprint',road:true,sprint:true,unit:.0058,color:0x1436a8,massDrop:.12,
 wheelbase:262,track:196,rearTrack:206,radius:45,width:46,ride:.13,sag:.06,up:.1,long:210,roof:268,inertia:[.6,.7,.24],
 shell:[[24,26,-120,6],[34,26,-30,6],[36,26,50,6],[26,30,120,6],[28,54,-165,8],[24,84,-60,8],[30,182,52,8],[30,180,8,8],[26,64,165,8],[84,212,-46,8],[84,238,60,8]]
})
// Stable multiplayer IDs, including the existing aircraft at index 2.
export const fleet=[thistlejack,furrowby,brackenback]
// Rear-engined tube rock bouncer on portal axles. Both ends steer.
export const cragjack=design({
 id:'cragjack',voice:'smallblock',slide:{angle:.46},
 tuned:{mass:3.6,high:1.25,low:1.2,thrust:1.45,grip:.2,rate:1.5,lock:.95,damping:.75,ramp:1.8},
 body:'crag',unit:.0058,color:0x8fc31f,massDrop:.3,rearSteer:.6,handling:{flex:.25,expo:.2,center:1.1,hold:1.1,roll:1.2},
 wheelbase:354,track:270,radius:70,width:52,ride:.33,sag:.15,up:.22,long:216,roof:286,inertia:[.9,1,.5],
 shell:[[44,98,-84,7],[44,98,0,7],[44,98,66,7],[40,130,-150,7],[33,154,-208,7],[33,178,-212,7],[40,132,150,7],[35,148,208,7],[35,202,202,7],[60,172,-70,7],[58,160,40,7],[42,266,-32,7],[43,270,50,7],[44,206,-94,7]]
})
// Long-travel desert race truck: arms in front, live axle behind.
export const baron=design({
 id:'dust-baron',voice:'bigblock',eager:true,slide:{angle:.44,loose:.8,turn:8},
 tuned:{mass:3.9,high:1.48,low:1.15,thrust:1.35,grip:.1,rate:1.2,damping:.5,loss:.8,ramp:1.4},
 body:'desert',unit:.0062,color:0xd9601a,massDrop:.26,handling:{flex:.1,expo:.2,center:1.15,hold:1.1,roll:1.5},
 wheelbase:330,track:258,radius:58,width:42,ride:.3,sag:.16,up:.25,long:272,roof:264,inertia:[1.05,1.15,.55],
 shell:[[40,88,-60,8],[40,88,70,8],[96,92,-60,8],[96,92,70,8],[0,92,-240,10],[100,140,-245,12],[112,178,-165,12],[112,180,165,12],[108,150,255,12],[0,150,262,12],[70,250,-10,10],[72,250,62,10]]
})
// The Quick Finch 71 as a 1:10 car. `downforce` presses it down with speed, so it
// takes fast bends flat out. The shell leaves out the wings, the mirrors and the halo.
export const fernowl=design({
 id:'fernowl-71',formula:true,downforce:.012,tuned:{mass:1.45,high:1.75,loss:2,low:1,thrust:1.9,grip:.5,rate:1.2,lock:1.25,damping:1.1},
 body:'formula',road:true,unit:.00575,color:0xc24a1f,massDrop:.09,
 wheelbase:340,track:162,rearTrack:152.5,radius:35.4,width:33,ride:.1,sag:.035,up:.065,long:266,roof:98,inertia:[.6,.7,.2],
 shell:[[16,22,-60,6],[46,22,-20,6],[46,22,40,6],[24,24,120,6],[8,30,-262,6],[12,42,-190,7],[56,42,0,9],[24,58,-60,7],[0,88,20,6],[16,38,160,7],[50,80,222,7],[0,42,222,6]]
})
// A vehicle's place in this list is its number in room messages, so one that is
// taken out of the game keeps its place as `retired`: nobody can pick or drive it,
// and its best times stay on the boards.
export const vehicles=[{...summit,retired:true},thistlejack,{...summit,id:'kestrel-h1',body:'heli'},racer,furrowby,{...summit,id:'swift-a1',body:'plane'},crumpet,whirligust,tussock,{...nettlewasp,retired:true},{...summit,id:'balsa-biplane',body:'plane'},brackenback,{...summit,id:'paper-plane',body:'plane'},tallorder,skitter,comet,cragjack,baron,fernowl]
// The first vehicle of a new player, and of one whose vehicle is gone. It also
// drives the ghosts of a retired one.
export const START=vehicles.indexOf(whirligust)
