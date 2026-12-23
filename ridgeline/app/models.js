// Chassis origin at the center of mass. +Y up, -Z forward. LF, LR, RF, RR.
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
 id:'summit-01',body:'expedition',color:0xffa412,
 track:1.61,wheelbase:1.88,radius:.44,width:.38,
 droop:.335,bump:.045,spring:19.62,offset:.08,
 inertia:[.92,1.05,.44],shell
})

// CJ body coordinates are inches, with y=0 through the axles at ride height.
export const inch=1.88/83.5
const ride=.19
const jeepShell=[]
for(const s of [-1,1]){
 for(const z of [-66,0,66])jeepShell.push([s*21,4,z,3])
 for(const z of [22,56])jeepShell.push([s*25,22,z,4])
 jeepShell.push([s*24,49,22,2],[s*23,49,-5,2],[s*16,23,-48,4])
}
jeepShell.push([0,0,0,4],[0,49,22,2],[0,49,-5,2],[0,16,70,5])
export const cj5=defineVehicle({
 id:'cj5-1976',body:'jeep',color:0xb92312,
 wheelbase:83.5*inch,track:51.5*inch,rearTrack:50*inch,
 radius:14*inch,width:7.5*inch,offset:-ride,
 droop:.277,bump:.122,spring:9.81/(4*(.277-ride)),inertia:[.84,.97,.34],
 shell:jeepShell.map(([x,y,z,r])=>[x*inch,y*inch-ride,z*inch,r*inch])
})
export const fleet=[summit,cj5]
