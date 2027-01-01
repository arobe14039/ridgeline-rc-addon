import {defineVehicle} from './models.js'

// From KIT on, a wheel or bumper is one of the five race parts in racekit.js.
export const KIT=3
const kits='|Kit 1|Kit 2|Kit 3|Kit 4|Kit 5'
// The winch bumper and the loaded rear pull harder. Only trucks have them.
const strong=v=>v===2||v===KIT+1
export const pullOf=(base,v)=>!base?.road&&strong(v)?68:46
// How far the body reaches forward and back of its center, for contacts.
export const noseOf=m=>m.halfLength??(m.pick?.front&&m.pick.front<KIT?1.76:1.54)
export const tailOf=m=>m.halfLength??(m.pick?.rear&&m.pick.rear<KIT?1.76:1.57)
// Motors from here on are for fun: race laps driven with one are not saved.
export const WILD=3
export const isWild=build=>build[slots.findIndex(([key])=>key==='motor')]>=WILD
// Offroad trials are about control, not speed. There every motor counts.
export const counts=(event,build)=>!!event.offroad||!isWild(build)
// Paints for what a player finds in free roam, see roamlooks.js: name, color, how many finds they take, and whether they are metal, and how rough, as in the Unreal version.
export const earned=[['Butter',0xeac561,2,0,.28],['Mint',0x7ccba6,4,0,.28],['Blueberry',0x3c55ad,7,0,.25],['Beetroot',0xa22165,10,0,.25],['Paprika',0xce451d,14,0,.25],['Copper Pan',0xe19973,18,1,.3],['Kettle',0xdddee1,23,1,.16],['Burnt Toast',0x291f19,28,0,.45],['Golden Nut',0xe39c22,32,1,.2]]
// Stable order for saves and network packets. Each row is one independent socket.
export const slots=[
 ['paint','Body paint','Finish','Factory|Glacier|Obsidian|Lagoon|Rally red|Saffron|Juniper|Cobalt|Copper'+earned.map(([name])=>'|'+name).join(''),'Body color only.'],
 ['finish','Clear coat','Finish','Factory gloss|Satin|Mirror gloss','Surface reflections only.'],
 ['wheel','Wheel finish','Finish','Factory|Graphite|Champagne|Polished','Rim color only.'],
 ['tire','Tires','Wheels','Factory|Rock claws|Trail runner','Soft rubber grips stone. Firmer tires reduce rolling resistance.'],
 ['size','Tire size','Wheels','Standard|Tall profile|Wide flotation','Taller tires raise gearing and clearance. Wider tires add grip and weight.'],
 ['rim','Wheel assembly','Wheels','Factory|Forged alloy|Steel beadlock'+kits,'Light rims accelerate quicker. Beadlocks add rotating mass and traction.'],
 ['axle','Axles','Wheels','Standard|Wide stance|Narrow trail','Wider tracks resist rollovers. Narrow axles fit tighter gaps.'],
 ['motor','Motor','Drive','Trail 35T|Torque 55T|Brushless 3300|Modified 5700|Insane 8000','Higher revs raise top speed. Torque windings pull harder on climbs.'],
 ['gear','Final drive','Drive','Balanced|Underdrive|Overdrive','Short gearing multiplies wheel force at the expense of speed.'],
 ['battery','Battery','Drive','Standard 2S|Compact 2S|High output 3S','A smaller pack sheds weight. Higher voltage adds speed and torque.'],
 ['esc','Speed controller','Drive','Linear|Feather|Race','Sets how fast the throttle reaches full power.'],
 ['brake','ESC brake','Drive','Trail|Hill hold|Coast','Changes how hard the drivetrain brakes when you release the trigger.'],
 ['servo','Steering servo','Chassis','Standard|High angle|Quick steer','Changes steering lock and response speed.'],
 ['lift','Ride height','Chassis','Factory|Trail lift|Low stance','More clearance helps over ledges but raises rollover risk.'],
 ['spring','Springs','Chassis','Standard|Soft flex|Heavy duty','Soft springs settle lower. Heavy springs support accessories.'],
 ['shock','Dampers','Chassis','Standard|Long travel|Firm control','Alters wheel extension and resistance to suspension motion.'],
 ['front','Front bumper','Armor','Factory|Brush guard|Winch bumper'+kits,'The winch bumper raises anchor pull from 46 to 68 N. Longer bumpers reduce approach space.'],
 ['rear','Rear bumper','Armor','Factory|Tube guard|Tow package'+kits,'The tow package raises towing pull from 46 to 68 N. Adds overhang and mass.'],
 ['rails','Rock sliders','Armor','None|Tube sliders|Steel steps','Adds rocker contacts and mass on both sides.'],
 ['lights','Auxiliary lights','Armor','Factory|Twin spots|LED bar','Adds forward lighting and mounting weight.'],
 ['trim','Cabin & trim','Body','Factory|Saddle tan|Arctic grey','Seat upholstery on the Mud Newt and Crumpet, trim on the Hay Bale and Rock Toad. Cosmetic only.'],
 ['glass','Glazing','Body','Factory|Smoke|Ice blue','Windshield and window tint. Cosmetic only.'],
 ['cargo','Cargo','Body','Empty|Tool chest|Expedition kit','Storage on the rack or rear deck adds weight and changes roll inertia.'],
 ['skid','Skid plate','Body','Factory|Alloy skid|Steel belly pan','A flat underbody contact surface adds mass and reduces clearance.'],
 ['ballast','Ballast','Chassis tuning','None|Brass hubs|Competition hubs','Hub weights increase mass and resist roll acceleration.'],
 ['response','Tire inserts','Chassis tuning','Standard|Soft foam|Dual stage','Changes the lateral and longitudinal compliance of the tire contact patch.'],
]
export const palette=[null,0xe9ecdc,0x191e26,0x087c86,0xcb2418,0xffad19,0x436044,0x1b4fd4,0xba5936,...earned.map(([,color])=>color)]
// Those before `EARNED` everybody has.
export const EARNED=9
// Metal paint shines like metal; any other gets back what the vehicle's paint is made of.
export function glint(paint,pick){
 const own=earned[(pick?.paint??0)-EARNED],metal=!!own?.[3];paint.userData.plain??=paint.metalness
 paint.metalness=metal?.72:paint.userData.plain;if(own&&!pick.finish)paint.roughness=own[4]
}
export const options=slots.map(s=>s[3].split('|'))
export const clean=values=>options.map((list,i)=>Number.isInteger(values?.[i])&&values[i]>=0&&values[i]<list.length?values[i]:0)
export const stockDrive={low:2.45,high:7.7,thrust:1,loss:.16,spinMass:.19,drag:10,ramp:4,lock:.62,rate:3.7,grip:1.32,damping:1}
export function tune(base,values){
 const settings=clean(values)
 const pick=Object.fromEntries(slots.map(([k],i)=>[k,settings[i]]))
 const {motor,gear,battery,esc,brake,servo,tire,size,axle,lift,spring,shock,rails,lights,cargo,skid,ballast,response}=pick
 // Race parts are looks, apart from the winch and the tow gear.
 const weigh=v=>v<KIT?v:!base.road&&strong(v)?2:0
 const rim=pick.rim<KIT?pick.rim:0,front=weigh(pick.front),rear=weigh(pick.rear)
 const racing=base.road,classic=base.body==='crumpet'
 const stock=base.tuned?.mass??(base.bike?1.18:classic?1.62:base.rally?1.74:racing?1.28:base.body==='thistlejack'?2.81:base.body==='brackenback'?2.94:base.body==='furrowby'?3.08:base.body==='atv'?2.95:3.42)
 const grams=[0,64,85,85,85][motor]+[0,-174,192][battery]+[0,34,-28][tire]+[0,118,132][size]+[0,-122,215][rim]+[0,82,-29][axle]+[0,42,-14][lift]+[0,44,21][shock]+[0,125,258][front]+[0,87,172][rear]+[0,102,190][rails]+[0,48,72][lights]+[0,22,14][servo]+[0,118,265][cargo]+[0,68,165][skid]+[0,110,230][ballast]
 const mass=stock+grams/1000,ratio=stock/mass
 const radius=base.radius*[1,1.085,1][size],width=base.width*[1,1.04,1.24][size]
 const gearing=[1,.78,1.24][gear]*radius/base.radius
 // The cars are quick already, so their wild motors gain less.
 const speed=(base.road?[1,.79,1.29,1.55,1.9]:[1,.79,1.29,1.85,2.6])[motor]*gearing*[1,1,1.16][battery]
 const thrust=ratio*[1,1.28,1.08,1.55,2.1][motor]*[1,1,1.15][battery]/gearing
 const trackChange=base.bike?0:[0,.19,-.086][axle]+(width-base.width)*.8
 const height=(racing?[0,.026,-.014]:[0,.102,-.038])[lift]+(radius-base.radius)
 const extension=[0,racing?.026:.079,0][shock]
 const drive={stiffness:[105,76,136][response],low:stockDrive.low*speed,high:stockDrive.high*speed,thrust,
  loss:[.16,.235,.105][tire]+[0,.018,.036][size],
  spinMass:[.19,.15,.255][rim]+[0,.017,.021][size],
  grip:1.32+[0,.22,-.13][tire]+[0,0,.08][size]+[0,0,.055][rim],
  ramp:[4,1.55,8][esc],drag:[10,18,3][brake]*ratio,
  rate:[3.7,3.1,6.8][servo],lock:[.62,.72,.58][servo],
  damping:[1,.88,1.32][shock]*ratio}
 if(racing){
   drive.high=17.8*speed;drive.low=9.6*speed
   drive.thrust*=1.54;drive.loss*=.72;drive.drag*=.4
   drive.grip+=.21;drive.rate*=1.54;drive.ramp*=1.45
   drive.damping*=1.42
   // Narrow treaded tires and a milder motor: slower than the Apex, slides sooner.
   if(classic){drive.high*=.88;drive.thrust*=.9;drive.grip-=.09}
   // Rear-wheel drive on knobbies. thrust scales the engine in motorbike.js.
   if(base.bike){drive.high=16*speed;drive.low=8*speed;drive.thrust/=1.54;drive.grip+=.2;drive.rate*=1.1;drive.lock*=1.2;drive.damping/=1.42}
   // Rally tires, all-wheel drive and a quick rack: bites on dirt and keeps
   // more of its steering at speed.
   if(base.rally){drive.grip+=.47;drive.rate*=1.4;drive.fade=.006;drive.thrust*=1.12;drive.damping*=1.2}
 }
 // A light quad on long independent springs: quicker than the trucks in 4H.
 if(base.body==='atv'){drive.high*=1.4;drive.thrust*=1.2;drive.rate*=1.2}
 // The game's own designs carry their numbers with them, as factors on the stock
 // truck or road car. Grip is added.
 for(const [key,by] of Object.entries(base.tuned??{}))if(key!=='mass')key==='grip'||key==='fade'?drive[key]=(drive[key]??0)+by:drive[key]*=by
 const shell=base.shell.slice(),brackenback=base.body==='brackenback',thistlejack=base.body==='thistlejack'||brackenback
 if(skid)for(const z of [-.35,0,.35])shell.push([0,-.19-skid*.025,z,.094])
 if(cargo)shell.push([0,(brackenback?.93:thistlejack?.38:1.27)+(cargo===2?.14:0),brackenback?.66:thistlejack?1.24:.44,.19])
 const offset=base.offset
 const bumperY=thistlejack?0:-.07
 for(const s of [-1,1]){
  if(front&&pick.front<KIT)shell.push([s*.48,bumperY,-1.64,.12])
  if(rear&&pick.rear<KIT)shell.push([s*.48,brackenback?-.12:bumperY,brackenback?1.43:1.65,.11])
  if(rails)shell.push([s*(thistlejack?.715:.83),-.114,0,.086])
 }
 const model=defineVehicle({...base,base,settings,pick,drive,mass,shell,width,radius,offset,
  track:base.track+trackChange,rearTrack:(base.rearTrack??base.track)+trackChange,
  bump:base.bump+height,droop:base.droop+height+extension,
  spring:base.spring*ratio*[1,.81,1.26][spring],
  inertia:base.inertia.map((n,i)=>n*(1+(mass/stock-1)*(i===2?.45:.77)+(i===2?cargo*.055+ballast*.043:0)))})
 return model
}
// Free roam. Every land vehicle climbs to its top speed more gradually: `EASE` is the
// share of its pull a motor has lost by then. Trucks also have twice the top speed
// in 4H, up to that of the wildest road car, and `quick` turns on the help in
// physics.js that keeps them in hand. 4L, offroad trials and races keep the drive
// from tune().
const FASTEST=52,EASE=.6
export const isTruck=model=>!model.road&&!['atv','plane','heli'].includes(model.body)
export function roamTune(model){
 if(['plane','heli'].includes(model.body))return model
 const {high}=model.drive,ease={...model.drive,ease:EASE}
 // The Quick Finch is the fastest of all, whatever the others carry.
 if(model.formula)ease.high=Math.min(FASTEST*1.1,high)
 if(!isTruck(model))return Object.freeze({...model,drive:ease})
 return Object.freeze({...model,quick:true,drive:{...ease,reverse:high,high:Math.max(high,Math.min(FASTEST,high*2))}})
}
// The Kitchen and the Proving Ground outside of races: higher top speeds and wings that press every
// land vehicle down harder the faster it goes, on the ground and in the air. [top speed in m/s, push of the wings
// there as a share of the weight]. top² / (gravity + push) is 50 m for all, so whoops and jumps fit every one of them.
// The numbers come from ridgeline-unreal, scripts/vehicles/faster.mjs; the Kitchen's courses are built for them.
export const FAST={
 'whirligust-88':[28.5,.66],'apex-27':[28.8,.69],'crumpet':[27.5,.54],'skitter-8':[28.5,.66],'clay-comet':[28.5,.66],
 'fernowl-71':[32.2,1.11],'furrowby':[27,.49],'thistlejack':[27,.49],'brackenback':[27,.49],'cragjack':[27.5,.54],
 'dust-baron':[28.5,.66],'tall-order':[28,.6],'tussock-500':[27,.49]
}
export const fastCourse=course=>course===1||course===3
export function fastTune(model){
 const aim=FAST[model.id],roam=roamTune(model)
 if(!aim)return roam
 const wings=aim[1]*9.81/aim[0]**2
 return Object.freeze({...roam,downforce:wings,airDown:wings,drive:{...roam.drive,high:aim[0]*1.02,thrust:roam.drive.thrust*1.15}})
}
// Free-running equilibrium of the same motor and rolling drag used by Crawler.
export function stats(model){
 const d=model.drive
 const top=(range,gain)=>3.6*d[range]/(1+d.loss/(gain*d.thrust))
 const ride=model.droop-9.81/(4*model.spring)
 const clearance=model.radius+ride+Math.min(...model.shell.map(([,y,,r])=>y-r))
 const list={
  'Top speed · 4H':[top('high',3),'km/h',1,model.road?125:55],
  'Top speed · 4L':[top('low',10),'km/h',1,model.road?65:18],
  'Weight':[model.mass,'kg',2,5,-1],
  'Traction':[d.grip,'μ',2,model.rally?2.4:1.75],
  'Wheel force · 4L':[15*d.thrust*model.mass,'N',1,96],
  'Clearance':[clearance*100,'cm',1,80],
  'Travel':[(model.droop-model.bump)*100,'cm',1,42],
  'Track width':[model.track*100,'cm',1,205],
  'Steering lock':[d.lock*180/Math.PI,'°',1,48],
  'Servo speed':[d.rate*180/Math.PI,'°/s',0,410],
  'Throttle ramp':[1000/d.ramp,'ms',0,700,-1],
  'Drag brake':[d.drag*model.mass,'N',1,70],
  'Damping':[d.damping*100,'%',0,160],
  'Wheel inertia':[d.spinMass/.19*100,'%',0,165,-1],
  'Spring rate':[model.spring*model.mass,'N/m',1,115],
  'Insert stiffness':[d.stiffness,'N/m/kg',0,150],
  'Roll inertia':[model.inertia[2]*model.mass,'kg·m²',2,3],
  'Lamp power':[[0,24,42][model.pick.lights],'cd',0,45]
 }
 // No low range, track, winch gear or work lights on two wheels.
 if(model.bike)for(const name of ['Top speed · 4L','Wheel force · 4L','Track width','Throttle ramp','Drag brake','Lamp power'])delete list[name]
 return list

}
