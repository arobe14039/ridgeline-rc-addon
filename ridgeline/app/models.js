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

export const summit=defineVehicle({
 id:'summit-01',handling:{flex:.12,expo:.32,center:1.12,hold:1.23,roll:1.6},massDrop:.18,body:'expedition',color:0xffa412,
 track:1.61,wheelbase:1.88,radius:.44,width:.38,
 droop:.335,bump:.045,spring:19.62,offset:.08,
 inertia:[.92,1.05,.44],shell
})

// Real cars are drawn in inches at this scale.
export const inch=1.88/83.5
// Wheel of a 1976 CJ: the narrow Trail runner option in the garage.
export const classic=Object.freeze({id:'classic-15',radius:14*inch,width:7.5*inch})
// Axial SCX30 Chevrolet K10. Normalize the 99 mm wheelbase to the trail fleet.
// Body coordinates use millimeters above the ground at static ride height.
const mm=1.88/99
const settle=.087,jeepShell=[]
for(const s of [-1,1]){
 for(const z of [-18,4,26])jeepShell.push([s*26,29,z,3])
 for(const z of [32,74])jeepShell.push([s*26,46.5,z,3])
 for(const z of [4,36,62])jeepShell.push([s*23,73,z,2])
 jeepShell.push([s*17,49,-54,4],[s*14,31,-66,3],[s*24,33,74,4])
}
jeepShell.push([0,23,0,5],[0,34,-63,4],[0,32,74,4])
// Axial SCX30 Jeep CJ-7 on the same chassis as the K10. The id is older than
// this model: saved builds and lap times depend on it.
export const cj7=defineVehicle({
 id:'cj5-1976',handling:{flex:.08,expo:.24,center:1.06,hold:1.14,roll:1.2},massDrop:.22,body:'jeep',color:0xd01712,mm,
 wheelbase:99*mm,track:59.8*mm,radius:19.3*mm,width:15*mm,
 offset:-29.3*mm,droop:10*mm+settle,bump:.122,spring:9.81/(4*settle),roof:47.4*mm,inertia:[.84,.97,.34],
 shell:jeepShell.map(([x,y,z,r])=>[x*mm,(y-29.3)*mm,z*mm,r*mm])
})
// Axial SCX30 Jeep Wrangler JLU Rubicon, on the same chassis with 34 x 12.5 mm
// tires. The contact shell leaves out the mirrors, tools and antenna.
const hardtop=[]
for(const s of [-1,1]){
 for(const z of [-20,4,28])hardtop.push([s*24.5,28,z,3])
 for(const z of [-14,20,60])hardtop.push([s*20,68,z,3.5])
 hardtop.push([s*17,43,-58,4],[s*13,28.5,-68,4],[s*21,33,64,4],[s*8,44,77,5])
}
hardtop.push([0,20.5,0,5],[0,37,-71,4],[0,28,66,4],[0,43,75,8])
export const wrangler=defineVehicle({
 id:'scx30-rubicon',handling:{flex:.09,expo:.32,center:1.12,hold:1.22,roll:1.55},massDrop:.2,body:'wrangler',color:0x84cc00,mm,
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
export const k10=defineVehicle({
 id:'scx30-k10',handling:{flex:.1,expo:.39,center:1.18,hold:1.3,roll:1.85},body:'k10',color:0x69b3b2,massDrop:.18,mm,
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
// 1972 MG Midget, drawn in inches: 80 in wheelbase, 137 in long, 13 in wheels.
// The contact shell leaves out the bumpers, mirrors and antenna.
const roadster=[],midgetRide=.1,axleHeight=11.4*inch
for(const s of [-1,1]){
 for(const z of [-57,-24,0,24,59])roadster.push([s*19,11.4,z,4])
 for(const z of [-50,-24,34,58])roadster.push([s*20,24.6,z,4])
 roadster.push([s*18,41.4,5.5,1.6])
}
roadster.push([0,41.8,3.5,1.6],[0,17,-61,3],[0,17,66,3],[0,11.5,0,3])
export const midget=defineVehicle({
 id:'mg-midget-1972',body:'midget',road:true,color:0x8a0814,massDrop:.15,ride:midgetRide,
 wheelbase:80*inch,track:46.3*inch,rearTrack:44.75*inch,radius:axleHeight,width:6.1*inch,
 droop:midgetRide+.052,bump:.034,spring:9.81/(4*.052),offset:0,
 inertia:[.76,.94,.2],halfLength:1.55,roof:43.4*inch-midgetRide-axleHeight,
 shell:roadster.map(([x,y,z,r])=>[x*inch,y*inch-midgetRide-axleHeight,z*inch,r*inch])
})
// 2020 Gymkhana Subaru WRX STI: 104.3 in wheelbase, 184 in long, 25 in tires.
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
export const gymkhana=defineVehicle({
 id:'gymkhana-sti',body:'gymkhana',road:true,rally:true,color:0x1559e0,massDrop:.22,ride:stageRide,
 wheelbase:104.3*rallyInch,track:66*rallyInch,rearTrack:66*rallyInch,radius:stageHub,width:9.7*rallyInch,
 droop:stageRide+.085,bump:.05,spring:9.81/(4*.085),offset:0,
 inertia:[.8,.98,.24],halfLength:1.66,roof:55*rallyInch-stageRide-stageHub,
 shell:stage.map(([x,y,z,r])=>[x*rallyInch,y*rallyInch-stageRide-stageHub,z*rallyInch,r*rallyInch])
})
// 2025 Polaris Sportsman 570: 50.5 in wheelbase, 26 in tires. Drawn in inches at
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
export const sportsman=defineVehicle({
 id:'sportsman-570',handling:{flex:.1,expo:.3,center:1.1,hold:1.2,roll:1.5},body:'atv',voice:'thumper',color:0x7b8a8c,massDrop:.24,ride:quadRide,
 wheelbase:50.5*atvInch,track:39*atvInch,rearTrack:38*atvInch,radius:quadHub,width:9*atvInch,
 offset:0,droop:quadRide+.14,bump:.03,spring:9.81/(4*.14),
 inertia:[.62,.7,.3],halfLength:1.28,roof:44*atvInch-quadRide-quadHub,
 shell:quad.map(([x,y,z,r])=>[x*atvInch,(y-2)*atvInch-quadRide-quadHub,z*atvInch,r*atvInch])
})
// 1987 Kawasaki KDX200: 56 in wheelbase, 21 in front and 18 in rear wheels, 10.6 in
// of travel. Drawn in inches. One wheel per axle, so there is no track: see motorbike.js.
// The contact shell is what touches down in a fall: bars, pegs, seat, tail and pipe.
export const bikeInch=.0245
const falls=[],bikeSag=.085,bikeRide=.3-bikeSag,bikeHub=13.3*bikeInch
for(const s of [-1,1])falls.push([s*15,48,-8.5,1.4],[s*6,15.6,6.3,1],[s*6,33,-8,2],[s*4.5,26,22,2],[s*4,36,18,2])
falls.push([0,51.5,-14,1.6],[0,37,40,1.6],[0,41,8,1.4],[0,15.8,-3,1.6])
export const kdx=defineVehicle({
 id:'kdx200-1987',body:'kdx',road:true,bike:true,voice:'twostroke',color:0x5cb92b,
 wheelbase:56*bikeInch,track:0,rearTrack:0,radius:bikeHub,width:4.2*bikeInch,
 droop:.3,bump:.04,spring:9.81/(4*bikeSag),offset:0,ride:bikeRide,
 inertia:[.3,.27,.085],halfLength:42*bikeInch,halfWidth:.17,roof:50*bikeInch-bikeRide-bikeHub,
 shell:falls.map(([x,y,z,r])=>[x*bikeInch,y*bikeInch-bikeRide-bikeHub,z*bikeInch,r*bikeInch])
})
// Stable multiplayer IDs, including the existing aircraft at index 2.
export const fleet=[summit,cj7,k10,wrangler]
export const vehicles=[summit,cj7,{...summit,id:'kestrel-h1',body:'heli'},racer,k10,{...summit,id:'swift-a1',body:'plane'},midget,gymkhana,sportsman,kdx,{...summit,id:'balsa-biplane',body:'plane'},wrangler,{...summit,id:'paper-plane',body:'plane'}]
