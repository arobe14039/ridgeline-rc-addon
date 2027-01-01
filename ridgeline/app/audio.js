// Sound of the vehicle, the ground under it and the place around it.
// See tools/build-*.py for the recordings.
// Playback speed follows the simulation. Fixed filters model body resonances.
import {hits} from './sounds/hits.js'
import {clips} from './sounds/items.js'
import {clips as floorClips} from './sounds/kitchen.js'
import {raceSong,homeSong} from './music.js'
import {groundAt} from './ground.js'
import {choice,setChoice,cycle} from './menu.js'
const {abs,min,max,hypot,random,sqrt,exp}=Math
const unit=x=>min(1,max(0,x))
const PAD=.12
// Background loudness per course, under everything the vehicle does.
const calm=[.13,.45,.5,.4,.22,.45,.22,.3,.5]
const places=['desert','kitchen','bedroom','bench','garden','kitchen','garden','desert','bedroom']
// Room echo per course: seconds and how much of it. Nothing answers outdoors.
const rooms=[null,[.42,.2],[.3,.13],[.8,.2],null,[.42,.2],null,null,[.3,.13]]
const loose=new Set(['dirt','grass','mud','water'])
// First sound and quieter second sound of a landing or a dropped object.
const surfaces={dirt:['dirt','soft'],grass:['grass','soft'],mud:['squish','soft'],water:['splash','soft'],wood:['wood','soft'],
 plastic:['plastic','wood'],stone:['stone','plastic'],carpet:['carpet','soft'],paper:['book','soft']}
// Loose things and how deep they sound.
const materials={cereal:['plastic',2.1],sugar:['stone',1.8],domino:['wood',1.35],cone:['plastic',.8],bigcone:['plastic',.6],placard:['wood',1.1],sign:['wood',.75],chevron:['wood',.95],car:['plastic',1.25],brick:['plastic',1.3],
 block:['wood',.7],crayon:['plastic',1.7],marble:['glass',1.6],bale:['grass',.7],tire:['soft',1.1],stone:['stone',1.6],soda:['tin',1],battery:['plastic',.75],
 radio:['plastic',.6],driver:['plastic',.9],tennis:['soft',1.5],golf:['wood',1.7],soccer:['soft',.75],duck:['plastic',.8],pot:['pot',.8],paint:['tin',.6],
 bottle:['plastic',.7],pipe:['plastic',.65],stick:['wood',1.5],bone:['plastic',.9],sandal:['soft',.9],
 baseball:['wood',1.5],pumpkin:['wood',.7],spray:['tin',.8],tape:['plastic',1.1],tin:['tin',1],polish:['tin',1.3],branch:['wood',1.3],trowel:['tin',1.5],gloves:['soft',.8],mallow:['soft',1.9],skittle:['wood',1.15],hedgehog:['wood',1.5],croquet:['wood',.6],cracker:['wood',1.7],chocolate:['plastic',1.2],flag:['wood',1.8],lime:['soft',1.3],lemon:['soft',1.2],apple:['wood',1.3],
 carton:['wood',.62],jar:['glass',.8],mug:['pot',1.25],soft:['soft',.9],cloth:['soft',.6],toy:['plastic',1.05],egg:['pot',1.9]}
// The note of the motor in each recording, in Hz: at a crawl and flat out. See tools/build-motor.py.
const MOTOR=[650,1000]
const loops=[...MOTOR.map((_,i)=>'motor-'+(i+1)),'gears','rotor','helimotor','prop','servo','scuff','slide','wind',...['dirt','grass','mud','water','wood','plastic','stone','carpet','paper'].map(n=>'roll-'+n)]

const singles=['key-piano','key-bell','rush','mudin-1','mudin-2','mudin-3']

// Decoded recordings, shared by every engine on one context.
export function recordings(ctx,load){
 const buffers={}
 const ready=name=>buffers[name]??=load(name).then(async data=>{
   // decodeAudioData takes the bytes away, so hand it a copy.
   const buffer=await ctx.decodeAudioData(data.slice(0))
   if(name==='hits'||name==='items'||name==='kitchen'){const d=buffer.getChannelData(0);ready.marker[name]=max(0,d.findIndex(v=>abs(v)>.3))/buffer.sampleRate}
   return ready[name]=buffer
 }).catch(error=>console.warn('Sound '+name+' is missing',error))
 ready.marker={hits:0,items:0,kitchen:0}
 // A song takes some 25 MB once decoded, so it goes when another one plays.
 ready.forget=name=>{delete buffers[name];delete ready[name]}
 return ready
}
// quiet leaves out the background of the place, for a second seat in the same one.
export function engine(ctx,load,{ready=recordings(ctx,load),quiet=false,out=ctx.destination}={}){
 const node=(type,props={})=>{
   const n=ctx['create'+type]()
   for(const [k,v] of Object.entries(props))if(n[k] instanceof AudioParam)n[k].value=v;else n[k]=v
   return n
 }
 const chain=(...nodes)=>nodes.reduce((a,b)=>(a.connect(b),b))
 // A bad number from the simulation must never reach a parameter: some would
 // throw, and a filter fed one stays silent for good.
 const set=(param,value,lag=.04)=>{if(Number.isFinite(value))param.setTargetAtTime(value,ctx.currentTime,lag)}
 const master=node('Gain',{gain:0})
 const limiter=node('DynamicsCompressor',{threshold:-9,knee:8,ratio:8,attack:.003,release:.18})
 chain(master,limiter,out)
 // Music and the sound of the place belong to everybody on this screen.
 const common=node('Gain',{gain:0})
 common.connect(limiter)
 const dry=node('Gain'),send=node('Gain',{gain:0}),echo=node('Convolver')
 dry.connect(master);chain(dry,send,echo,master)
 const running=new Set()
 // A loop that starts playing the first time it is audible.
 function loop(name,target=dry){
   const gain=node('Gain',{gain:0}),tone=node('BiquadFilter',{type:'lowpass',frequency:12000,Q:.4})
   chain(tone,gain,target)
   let source=null
   return (level,rate=1,cut,lag=.05)=>{
     if(!source&&level>.0005&&ready[name]){
       source=node('BufferSource',{buffer:ready[name],loop:true,loopStart:PAD,loopEnd:ready[name].duration-PAD})
       source.connect(tone);source.start(0,PAD+random()*(source.loopEnd-PAD));running.add(source)
     }
     if(!source)return
     set(gain.gain,level,lag);set(source.playbackRate,min(6,max(.05,rate)),lag)
     if(cut)set(tone.frequency,min(18000,cut),lag)
   }
 }
 const panned=pan=>{
   if(!ctx.createStereoPanner||!pan)return dry
   const p=node('StereoPanner',{pan:max(-1,min(1,pan))});p.connect(dry);return p
 }
 const last={}
 // One recorded hit. Never the same take twice in a row, never quite the same pitch.
 function hit(name,power,pitch=1,pan=0,delay=0){
   strike('hits',hits[name],name,power,pitch,pan,delay)
 }
 function strike(bank,takes,name,power,pitch,pan,delay,exact=false){
   if(!takes||!ready[bank]||!(power>.01))return
   let i=Math.floor(random()*takes.length)
   if(i===last[name])i=(i+1)%takes.length
   last[name]=i
   const [at,length]=takes[i],rate=pitch*(exact?1:.92+random()*.16),when=ctx.currentTime+delay
   const source=node('BufferSource',{buffer:ready[bank],playbackRate:rate}),gain=node('Gain',{gain:min(1.3,power)})
   // Gentle knocks are duller than hard ones.
   chain(source,node('BiquadFilter',{type:'lowpass',frequency:1400+13000*unit(power*1.2),Q:.3}),gain,panned(pan))
   source.start(when,ready.marker[bank]+at,length)
 }
 // A short piece of a rolling loop: one tread block finding its place.
 function crumb(name,power,pan){
   const buffer=ready['roll-'+name]
   if(!buffer||!(power>.01))return
   const now=ctx.currentTime,length=name==='mud'?.2+random()*.2:.05+random()*.09
   const source=node('BufferSource',{buffer,playbackRate:.75+random()*.5}),gain=node('Gain',{gain:0})
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(power,now+.004);gain.gain.exponentialRampToValueAtTime(.0008,now+length)
   chain(source,gain,panned(pan));source.start(now,PAD+random()*(buffer.duration-PAD*2-.2),length+.1)
 }

 // ---- Vehicle ------------------------------------------------------------------
 // Every land vehicle has this electric motor. The whine rises only a
 // little, inside light gear and wheel noise, and once the car is up to speed the motor settles to a quieter hum.
 const speeds=MOTOR.map((hz,i)=>({hz,voice:loop('motor-'+(i+1))})),gears=loop('gears')
 let effort=0,pressed=0
 // Before the start the car stands still, but the motor answers the pedal: it
 // revs up and down while the gas is held and winds down when it is let go. After
 // the start that spin runs out while the wheels take over.
 let revs=0,surge=0
 function warmUp(gas,dt){
   surge=gas?surge+dt:0
   const to=gas*(surge%.62<.3?1:.2)
   return revs+=(to-revs)*min(1,dt*(to>revs?13:5.5))
 }
 function motor(rpm,throttle,load,dt,trim){
   const strain=load*1.4,f=speeds.at(-1).hz*trim*(.62+.38*min(1.1,rpm)**.75)*(1-.05*load)
   effort+=(unit(max(strain,abs(throttle-pressed)*20))-effort)*min(1,dt*(strain>effort?9:.9));pressed=throttle
   const power=unit(rpm*9)*(.17+.13*unit(rpm)+.24*effort)
   speeds.forEach(({hz,voice},i)=>{
     // Neighbouring recordings are blended at one pitch.
     const below=speeds[i-1]?.hz,above=speeds[i+1]?.hz
     let mix=1
     if(f<hz&&below)mix=unit(Math.log(f/below)/Math.log(hz/below))
     if(f>hz&&above)mix=1-unit(Math.log(f/hz)/Math.log(above/hz))
     voice(power*Math.sin(mix*Math.PI/2)*1.15,f/hz,3500+4500*unit(rpm)+3500*effort,.06)
   })
 }
 const servo=loop('servo'),scuff=loop('scuff'),slide=loop('slide'),wind=loop('wind')
 const rotor=loop('rotor'),helimotor=loop('helimotor'),prop=loop('prop')
 const rolls={}
 let before=null,steer=0,gear,body='',lastHit=-9,lastLand=-9,lastTick=0,air=0,lengths=[],travelled=0,next=.3,depth=0,wrecked=false,loaded=false,attached=false
 let ground='dirt',groundClock=0,flutter=0,lastPlunge=-9,plunge=0
 // Wheels plunge into mud: a different one of three recordings each time.
 const splat=power=>{plunge=plunge%3+1;single('mudin-'+plunge,power,.94+random()*.12,random()*.4-.2)}
 function land(power,speed){
   const now=ctx.currentTime
   if(power<.05||now-lastLand<.13)return
   lastLand=now
   if(ground==='mud'){splat(power*.7);return}
   const [a,b]=surfaces[ground]??surfaces.dirt
   hit(a,power,.95-.2*power);hit(b,power*.7,.9,0,.006)
   // Shocks bottom out and the body rattles on its posts.
   if(power>.25){hit('plastic',power*.42,.8,-.1,.018);hit('plastic',power*.22,1.2,.15,.055)}
   if(loose.has(ground)&&power>.3)crumb(ground==='water'?'water':ground,power*.8,0)
 }
 function crash(power,pan=0){
   const now=ctx.currentTime
   if(power<.05||now-lastHit<.1)return
   lastHit=now
   hit('plastic',power*1.1,.78,pan);hit('soft',power*.8,1.1,pan)
   if(power>.4){hit('plastic',power*.5,1.15,pan,.03);hit('shift',power*.25,1.2,pan,.05)}
 }
 function quietCars(){
   for(const {voice} of speeds)voice(0)
   gears(0);servo(0);scuff(0);slide(0)
 }
 function quietAircraft(){rotor(0);helimotor(0);prop(0)}
 // Tires on whatever is underneath, from separate crunches at a crawl to a steady roar.
 function tires(speed,contact,slip,dt,width=1){
   const pace=speed*contact,level=sqrt(unit(pace/9))*.42*unit(pace/1.2)
   rolls[ground]??=loop('roll-'+ground)
   for(const [name,voice] of Object.entries(rolls)){
     const on=name===ground
     voice(on?level*width*(name==='mud'?2.7:loose.has(name)?1.15:.9):0,.62+.6*unit(speed/14),1100+speed*900,.07)
   }
   travelled+=(speed+slip*.5)*contact*dt
   if(travelled>next){
     travelled=0;next=.12+random()*(loose.has(ground)?.3:.9)
     crumb(ground,(.3+.25*random())*(1-unit(speed/6))*unit(speed+slip),random()*.7-.35)
   }
 }
 function car(s,{low,dt,impact,hit:struck,rev=0}){
   const {model}=s,d=model.drive,pick=model.pick??{}
   const smooth=model.road&&!model.voice
   if(body!=='car'){quietCars();body='car'}
   const same=before===s,speed=s.v.length(),wheel=abs(s.drive),throttle=abs(s.throttle)
   const rpm=min(1.5,wheel/(low?d.low:d.high)),load=unit(abs(throttle-rpm)*1.8)*throttle
   const gas=unit(rev),spin=warmUp(gas,dt)
   motor(max(rpm,spin),max(throttle,gas),max(load,gas*spin*.6),dt,[1,.93,1.06,1.1,1.14][pick.motor]??1)
   // A freewheeling transmission stays audible after throttle release.
   gears(unit(rpm*11)*(.0125+.04*rpm+.0325*load),.42+rpm*(low?.83:1.12),undefined,.04)
   const contact=unit(s.wheels.reduce((n,w)=>n+w.load,0)/9.81)
   const slip=max(0,...s.wheels.map(w=>w.load?w.slip:0))
   tires(speed,contact,slip,dt)
   const skid=unit((slip-.5)*.24)*contact,soft=loose.has(ground)
   slide(soft?skid*(ground==='grass'?.2:ground==='mud'?0:.34):0,.75+.35*unit(slip/9),1800+slip*900,.05)
   const squeal={wood:1,plastic:1,stone:.8,paper:.35,carpet:.12}[ground]??0
   scuff(skid*squeal*(smooth?.42:.22),(smooth?1:.72)+.22*unit(slip/8),1500+slip*700,.035)
   wind(unit((speed-7)/22)*.16,.8+speed*.02,900+speed*120,.15)
   const move=same?unit(abs(s.steer-steer)/max(.001,dt*d.rate)):0
   servo(model.bike?0:move*.07,.85+.25*move,5200,.02)
   steer=s.steer
   if(same&&!model.bike&&gear!==undefined&&gear!==low){hit('shift',.4);servo(.09,1.2,5200,.01)}
   gear=low
   // Suspension: links click and the body ticks when the wheels work hard.
   const work=same&&dt?s.wheels.reduce((n,w,i)=>n+abs(w.length-(lengths[i]??w.length)),0)/dt:0
   s.wheels.forEach((w,i)=>lengths[i]=w.length)
   if(work>2.6&&ctx.currentTime>lastTick){
     lastTick=ctx.currentTime+.05+random()*.16
     hit('plastic',min(.2,.018*work),.95+random()*.7,random()*.6-.3)
   }
   const flown=air;air=contact?0:air+dt
   if(same){
     if(struck>.4)crash(unit(struck*.14))
     // Weight on the wheels rises on every bump. Only a real drop thumps.
     if(impact>.25)land(unit(impact*(flown>.12?.3:.17)))
   }
   const deep=s.depth??0
   // Once per plunge: a wheel goes on sinking for many frames.
   if(deep>.05&&deep-depth>.03&&speed>1&&ctx.currentTime>lastPlunge+.65){
     lastPlunge=ctx.currentTime
     if(s.mud>0)splat(min(1.3,.5+speed*.12));else hit('splash',unit(speed*.09)*.8,.8,random()*.6-.3)
   }
   depth+=(deep-depth)*min(1,dt*5)
 }
 function helicopter(s,{loaded:carrying},dt){
   const spin=s.rotor??0,work=s.throttle??.4,sink=unit(-s.v.y*.3)
   const wobble=1+.006*Math.sin((flutter+=dt)*7.3)
   // Blades bite harder with a load, and slap when settling into their own wash.
   rotor(spin*(.42+.26*work+.12*sink),spin*(.95+.1*work)*wobble,2600+4200*work+2200*sink,.08)
   helimotor(spin*(.055+.075*work),spin*(.95+.1*work)*wobble,9000,.08)
   wind(unit(s.v.length()/14)*.14,.8,1400,.2)
   for(const voice of Object.values(rolls))voice(0)
 }
 function airplane(s,{impact,hit:struck,rev=0},dt){
   const spin=max(unit(s.rotor??0),warmUp(unit(rev),dt)*.9),speed=s.v.length(),toy=s.model.id==='balsa-biplane',paper=s.model.id==='paper-plane',pace=unit(speed/24),strain=unit(s.omega.length()*.28)
   const running=s.wreck?0:1
   // The propeller unloads in a dive and labours in a climb.
   const rate=.42+.95*spin+.16*pace-.1*unit(s.v.y*.08)
   // A big soft propeller on a rubber band turns slower and whirs.
   // Two tiny propellers on toy motors buzz high and thin.
   prop(running*(.18+.48*spin)*(toy?.6:paper?.5:1),rate*(toy?.74:paper?1.42:1),(1500+6500*spin)*(toy?.6:paper?1.15:1),.06)
   wind(.34*pace*pace+.16*strain*pace,.75+.5*pace,700+3600*pace+1500*strain,.1)
   tires(s.air?0:speed,1,0,dt,.5)
   if(before===s){
     if(s.wreck&&!wrecked){hit('wood',1.1,.7);hit('plastic',1,.7,-.2,.03);hit('wood',.6,1.3,.3,.09);hit('plastic',.4,1.2,.1,.2)}
     else if(struck>.4)crash(unit(struck*.14))
     else if(!s.air&&air>.2)land(unit(.16+abs(impact)*.12))
   }
   air=s.air?air+dt:0;wrecked=!!s.wreck
 }
 function drive(s,state){
   const {dt}=state,kind=s.model.body
   if((groundClock-=dt)<=0){
     groundClock=.09
     ground=(s.depth??0)>.08?s.mud>0?'mud':'water':groundAt(state.course,s.p.x,s.p.z,s.p.y,s.height)
   }
   if(before!==s){revs=0;air=0;depth=0;wrecked=!!s.wreck}
   if(kind==='heli'){quietCars();prop(0);helicopter(s,state,dt);body=kind}
   else if(kind==='plane'){quietCars();rotor(0);helimotor(0);airplane(s,state,dt);body=kind}
   else{quietAircraft();car(s,state)}
   // The winch latches; the magnet clangs onto what it lifts.
   if(state.loaded&&!loaded)hit('clang',.55)
   else if(state.attached!==attached&&!state.loaded&&before===s)hit('shift',.45,.8)
   loaded=state.loaded;attached=state.attached
   before=s
 }
 // Something loose was knocked. distance is in world units from the vehicle.
 function knock(kind,power,distance,pan){
   const [name,pitch]=materials[kind]??['wood',1]
   hit(name,unit(power*.16)*.9/(1+distance*.16),pitch,pan)
 }

 // ---- Race items ------------------------------------------------------------------
 // One-shots, and what is chasing somebody. Fetched in the lobby of the first race:
 // one that is only fetched when it should sound is silent that time.
 const arm=()=>{for(const name of ['items','vacuum','clockwork'])ready(name)}
 let chasers=null
 function chase(vacuum,mouse){
   if(!chasers){if(!vacuum&&!mouse)return;chasers=[loop('vacuum'),loop('clockwork')]}
   ready('vacuum');ready('clockwork')
   chasers[0](min(1,vacuum)*.6,.96+.05*vacuum);chasers[1](min(1,mouse)*.7,1)
 }
 // One recording, played once at a chosen speed.
 function single(name,level,rate=1,pan=0,target=master){
   const buffer=ready[name]
   if(!(buffer instanceof AudioBuffer)||ctx.state==='closed')return
   const source=node('BufferSource',{buffer,playbackRate:rate}),gain=node('Gain',{gain:level})
   if(pan&&ctx.createStereoPanner)chain(source,gain,node('StereoPanner',{pan}),target);else chain(source,gain,target)
   source.start()
 }
 // The toy piano is recorded at middle C, 60 on a keyboard.
 function note(key,level=.16){single('key-piano',level*1.4,2**((key-60)/12))}
 // A vehicle's horn, loaded the first time somebody uses one.
 function honk(name,rate,level,pan){
   const play=()=>single(name,level,rate,pan)
   ready[name]?play():ready(name).then(buffer=>buffer&&play())
 }
 // Something big going past close by.
 function rush(level=.2){single('rush',level*.55,.95+random()*.1)}
 // With a pitch, the sound is a note and keeps to it.
 const item=(name,power,pan=0,pitch)=>{
   // The games on the Kitchen's floor have a recording of their own, fetched when the first of them sounds.
   if(floorClips[name]){ready('kitchen');strike('kitchen',floorClips[name],name,power,pitch??1,pan,0,pitch!==undefined);return}
   ready('items');strike('items',clips[name],name,power,pitch??1,pan,0,pitch!==undefined)}
 let band=null
 function music(level,course,last){
   if(quiet||!band&&!level)return
   band??=raceSong(ctx,common,ready);band.set(level,course,last)
 }

 // ---- Surroundings -----------------------------------------------------------------
 const ambience={}
 let here=-1
 function visit(course){
   if(course===here)return
   here=course
   for(const a of Object.values(ambience))set(a.gain.gain,0,.4)
   const name='place-'+places[course]
   if(!quiet)ready(name).then(buffer=>{
     if(!buffer)return
     if(!ambience[name]){
       const source=node('BufferSource',{buffer,loop:true,loopStart:PAD,loopEnd:buffer.duration-PAD}),gain=node('Gain',{gain:0})
       chain(source,gain,common);source.start(0,PAD+random()*8);running.add(source);ambience[name]={gain}
     }
     if(here===course)set(ambience[name].gain.gain,calm[course],.8)
   })
   const room=rooms[course]
   set(send.gain,room?room[1]:0,.1)
   if(room){
     const length=Math.floor(ctx.sampleRate*room[0]),ir=ctx.createBuffer(2,length,ctx.sampleRate)
     for(let c=0;c<2;c++){
       const d=ir.getChannelData(c)
       let smooth=0
       // Walls a few feet away: a short gap, then a tail that loses its highs first.
       for(let i=Math.floor(ctx.sampleRate*.006);i<length;i++){const t=i/length;smooth+=(random()*2-1-smooth)*(.75-.6*t);d[i]=smooth*exp(-6.5*t)}
     }
     echo.buffer=ir
   }
 }
 // Things that sound where they are, such as a fire: {x, z, sound, reach, level}.
 // `loop` names one of the running sounds instead, played at `rate`. Those that move
 // change their own x, z and level.
 const standing=new Map()
 function near(list,p,cam){
   for(const [spot,n] of standing)if(!list?.includes(spot)){
     standing.delete(spot)
     if(n.gain){set(n.gain.gain,0,.1);n.source.stop(ctx.currentTime+.6);running.delete(n.source)}
   }
   if(quiet)return
   for(const spot of list??[]){
     const dx=spot.x-p.x,dz=spot.z-p.z,d=Math.hypot(dx,dz),close=max(0,1-d/spot.reach)
     let n=standing.get(spot)
     if(!n){
       if(!close)continue
       standing.set(spot,n={})
       ready(spot.loop??'spot-'+spot.sound).then(buffer=>{
         if(!buffer||standing.get(spot)!==n)return
         n.source=node('BufferSource',{buffer,loop:true,loopStart:PAD,loopEnd:buffer.duration-PAD});n.gain=node('Gain',{gain:0});n.source.playbackRate.value=spot.rate??1
         if(ctx.createStereoPanner)n.pan=node('StereoPanner')
         chain(n.source,n.gain,...n.pan?[n.pan]:[],common);n.source.start(0,PAD+random()*(buffer.duration-2*PAD));running.add(n.source)
       })
     }
     if(!n.gain)continue
     set(n.gain.gain,spot.level*close**1.6,.12)
     // Left and right as the camera sees it, in the middle when right beside it.
     if(n.pan&&cam){const e=cam.matrixWorld.elements;set(n.pan.pan,.75*(dx*e[0]+dz*e[2])/max(6,d),.12)}
   }
 }
 // One key of the floor piano, in half tones above middle C, or a brass bell.
 function pling(key,loud=1,pan=0,bell=false){
   if(!quiet&&loud>.004)single(bell?'key-bell':'key-piano',(bell?.36:.24)*loud,2**(key/12),pan)
 }
 // Keep race timing and rumble in sync with the existing cue calls.
 function tone(pitch,length){
   if(length>.3){
     // Gate release, then the latch bouncing back.
     hit('shift',1.05,.82)
     hit('plastic',.78,.68,0,.028)
     hit('shift',.55,1.32,0,.105)
   }else if(pitch===660){
     hit('shift',.72,1.04)
   }else{
     hit('plastic',.42,pitch/1050)
     hit('shift',.32,pitch/1150,0,.018)
   }
 }
 for(const name of ['hits',...loops,...singles])ready(name)
 // WebKit needs a source started synchronously within the tap, before
 // the recorded loops have finished decoding.
 function prime(){
   const source=ctx.createBufferSource()
   source.buffer=ctx.createBuffer(1,1,ctx.sampleRate)
   source.connect(master)
   source.start()
 }
 function stop(){
   band?.stop()
   for(const source of running)source.stop()
   running.clear();limiter.disconnect()
 }
 return {drive,honk,knock,visit,near,pling,tone,note,arm,item,rush,chase,music,prime,stop,volume(v,all=v){set(master.gain,v,.03);set(common.gain,all,.03)}}
}

export function createSound(){
 const Audio=window.AudioContext||window.webkitAudioContext
 // Fetch early, so sound is there as soon as the browser allows it.
 const files=new Map(),urls=window.boot?.sounds??{}
 const load=name=>{
   const url=urls['sounds/'+name+'.mp3']
   if(!files.has(name))files.set(name,url?fetch(url,{priority:'low'}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}):Promise.reject(Error('No such file')))
   return files.get(name)
 }
 // One seat per player on this screen, each with its own engine and pause.
 const own={paused:false,mixer:null},seats=new Set([own])
 let ctx,ready,theme,enabled=true,failed=false,quiet=0,retry=0,remind=8
 const levels=[.25,.5,.75,1]
 let loud=1,tunes=true
 try{enabled=localStorage.getItem('sound')!=='off';loud=levels.find(v=>v===+localStorage.getItem('volume'))??1;tunes=localStorage.getItem('raceMusic')!=='off'}catch{}
 const hint=document.getElementById('soundHint')
 // Three or four vehicles together are as loud as two.
 const playing=()=>[...seats].some(s=>!s.paused)
 function volume(){
   theme?.(enabled&&!document.hidden&&document.body.classList.contains('home'),loud)
   const full=enabled&&!document.hidden?.85*loud:0,share=seats.size>2?Math.sqrt(2/seats.size):1
   for(const s of seats)s.mixer?.volume(s.paused?0:full*share,playing()?full:0)
   protect()
 }
 // Up to two engines go straight out. More can add up to more than the output
 // takes, so they pass a last limiter. The browser turns its limiters up, by .6 of
 // what they take off a full signal; `trim` turns that back down.
 let sum=null,guard=null
 function protect(){
   const on=seats.size>2
   if(!sum||on===!!guard)return
   sum.disconnect()
   if(on){
     guard=[ctx.createDynamicsCompressor(),ctx.createGain()]
     const [limit,trim]=guard
     for(const [k,v] of Object.entries({threshold:-4,knee:0,ratio:20,attack:.002,release:.15}))limit[k].value=v
     trim.gain.value=10**(-4*(1-1/20)*.6/20)
     sum.connect(limit);limit.connect(trim);trim.connect(ctx.destination)
   }else{for(const n of guard)n.disconnect();guard=null;sum.connect(ctx.destination)}
 }
 // iPadOS can route Web Audio through the ringer even in a Home Screen app.
 // Request media playback before constructing the context and after interruptions.
 function playback(){
   try{
     const session=navigator.audioSession
     if(session&&session.type!=='playback')session.type='playback'
   }catch{} // Optional API, unavailable on older Safari releases.
 }
 let needsTap=true,inBackground=false
 const seat=s=>{s.mixer=engine(ctx,load,{ready,quiet:s!==own,out:sum})}
 function discard(){
   theme?.(false);theme=null
   ctx?.close().catch(()=>{})
   ctx=sum=guard=null;asked=0
   for(const s of seats)s.mixer=null
 }
 // An iPad short of memory can restart its audio. The old context then stays
 // stopped, or claims to run while its clock stands still. Only a new one plays.
 // Chrome and Edge count a press on a controller like a click, others do not.
 let padded=0
 let asked=0,clock=0,frozen=0,patience=1.5
 function watch(dt){
   if(ctx?.state!=='running'){frozen=0;return}
   if(ctx.currentTime!==clock){clock=ctx.currentTime;frozen=0;return}
   if((frozen+=dt)<patience)return
   frozen=0;patience=min(30,patience*2)
   discard();needsTap=true;unlock()
 }
 function unlock(event){
   if(!Audio||!enabled||document.hidden||inBackground||failed&&!event)return
   if(ctx?.state==='running'&&!needsTap)return
   if(event?.type==='pad')padded||=performance.now()
   playback()
   try{
     if(event&&ctx){
       const now=performance.now()
       if(ctx.state==='running')asked=0
       else if(!asked)asked=now
       else if(now-asked>2000)discard()
     }
     if(!ctx||ctx.state==='closed'){
       discard()
       ctx=new Audio();ready=recordings(ctx,load)
       sum=ctx.createGain();sum.connect(ctx.destination)
       seats.forEach(seat)
       if(document.body.classList.contains('home'))theme=homeSong(ctx,ready)
       volume()
     }
     if(ctx.state!=='running')ctx.resume().catch(()=>{})
     if(needsTap||ctx.state!=='running')own.mixer.prime()
     needsTap=event?.type==='pointerdown'&&event.pointerType==='touch';failed=false
   }catch(error){
     failed=true;needsTap=true
     discard()
     console.warn('Sound will retry on the next tap',error)
   }
 }
 const listen=target=>{
   for(const event of ['touchend','pointerdown','pointerup','click','keydown'])
     target.addEventListener(event,unlock,{capture:true,passive:true})
 }
 listen(window)
 function background(){
   inBackground=true;needsTap=true
   theme?.(false);for(const s of seats)s.mixer?.volume(0)
   if(ctx?.state==='running'){
     const current=ctx
     current.suspend().then(()=>{
       if(current===ctx&&!document.hidden&&!inBackground&&enabled)return current.resume()
     }).catch(()=>{})
   }
 }
 function foreground(){
   if(document.hidden)return
   inBackground=false
   if(!ctx)return
   volume()
   if(enabled){
     playback()
     // A running context can still have a frozen clock on return to iPadOS.
     if(ctx.state!=='closed')ctx.resume().catch(()=>{})
     else unlock()
   }
 }
 document.addEventListener('visibilitychange',()=>document.hidden?background():foreground())
 window.addEventListener('pagehide',background)
 window.addEventListener('pageshow',foreground)
 function status(dt){
   watch(dt)
   const silent=enabled&&!failed&&ctx?.state!=='running'
   quiet=silent?quiet+dt:0
   if(silent&&(retry-=dt)<=0&&(ctx||navigator.userActivation?.hasBeenActive)){retry=1;unlock()}
   if(!enabled)remind-=dt
   let text=''
   if(Audio){
     if(!enabled&&remind>0)text='Sound is off. Turn it on in Settings'
     else if(enabled&&failed)text='Tap to retry sound'
     else if(quiet>.7)text=document.body.classList.contains('controller')?padded&&performance.now()-padded>2000?'This browser needs one click or key press before it plays sound':'Press any button to turn on sound':navigator.maxTouchPoints?'Tap to turn on sound':'Click or press any key to turn on sound'
   }
   if(!hint||hint.textContent===text)return
   hint.textContent=text;hint.hidden=!text
 }
 // Each seat's settings show the same switch.
 const labels=new Map()
 const relabel=()=>{for(const [button,update] of labels)button.isConnected?update():labels.delete(button)}
 function menu(container){
   const b=choice('Sound','',(by,e)=>{
     enabled=!enabled;remind=0
     try{localStorage.setItem('sound',enabled?'on':'off')}catch{}
     if(!enabled){
       needsTap=true
       try{if(navigator.audioSession?.type==='playback')navigator.audioSession.type='auto'}catch{}
     }
     unlock(e);volume();relabel()
   },{id:'sound'})
   const level=choice('Volume','',by=>{
     loud=cycle(levels,loud,by)
     try{localStorage.setItem('volume',loud)}catch{}
     volume();relabel()
   },{id:'volume',turns:true})
   const songs=choice('Race music','',()=>{
     tunes=!tunes
     try{localStorage.setItem('raceMusic',tunes?'on':'off')}catch{}
     relabel()
   },{id:'raceMusic'})
   const test=choice('Test sound',null,(by,e)=>{
     unlock(e)
     if(!ctx||!enabled)return
     // The settings menu mutes the driving mixer, so audition separately.
     const voice=ctx.createBufferSource(),level=ctx.createGain()
     level.gain.value=.4;voice.connect(level);level.connect(ctx.destination)
     ready('key-piano').then(buffer=>{if(buffer){voice.buffer=buffer;voice.start()}})
   },{id:'testSound'})
   const label=()=>{
     b.disabled=!Audio
     test.disabled=level.disabled=songs.disabled=!enabled||!Audio
     setChoice(songs,tunes?'On':'Off');songs.setAttribute('aria-pressed',String(tunes))
     setChoice(b,b.disabled?'Unavailable':enabled?'On':'Off');setChoice(level,Math.round(loud*100)+'%')
     b.setAttribute('aria-pressed',String(enabled))
   }
   // The menu is built anew each time it opens. Let go of the old one.
   for(const old of labels.keys())if(!old.isConnected)labels.delete(old)
   label();container.append(b,level,songs,test);labels.set(b,label)
 }
 if(Audio&&enabled)for(const name of ['hits',...loops,...singles])load(name).catch(()=>{})
 // state: {low, course, dt, impact, hit, loaded, attached, rev}. rev is the gas
 // pedal while a race counts down and the vehicle has to wait. impact is how hard
 // the ground pushed back, hit is the closing speed against something upright.
 const heard=s=>enabled&&!s.paused&&!document.hidden&&ctx?.state==='running'?s.mixer:null
 // The countdown, a blast or a falling cone reaches every player on this screen
 // at almost the same moment. It sounds once, unless a later copy is much louder.
 const lately=new Map()
 function first(s,key,power,within){
   if(seats.size<2)return true
   const now=performance.now(),last=lately.get(key)
   if(last&&last.seat!==s&&now-last.at<within&&power<last.power*1.4)return false
   lately.set(key,{seat:s,at:now,power});return true
 }
 // What chases a player is heard by the one it is closest to.
 function chase(s,...levels){
   s.near=levels
   heard(s)?.chase(...levels.map((v,i)=>[...seats].some(o=>o!==s&&heard(o)&&(o.near?.[i]??0)>v)?0:v))
 }
 const controls=s=>({menu,unlock,leaveHome(){if(s===own)theme?.(false)},update(sim,state,pause){
   if(pause!==s.paused){s.paused=pause;volume()}
   if(s.paused||document.hidden)return
   if(s===own)status(state.dt)
   const mixer=heard(s)
   if(mixer){mixer.visit(state.course);mixer.near(state.spots,sim.p,state.cam);mixer.drive(sim,state)}
 },knock(kind,power,distance,pan){if(heard(s)&&first(s,'knock '+kind,power/(1+distance*.16),100))s.mixer.knock(kind,power,distance,pan)},pling(...args){heard(s)?.pling(...args)},tone(pitch,length){if(heard(s)&&first(s,'tone '+pitch+' '+length,1,450))s.mixer.tone(pitch,length)},
  honk(...args){heard(s)?.honk(...args)},note(...args){heard(s)?.note(...args)},item(name,power,pan,pitch){if(heard(s)&&first(s,name+' '+(pitch??''),power,160))s.mixer.item(name,power,pan,pitch)},rush(...args){heard(s)?.rush(...args)},chase(...args){chase(s,...args)},
  // In a race room, from the lobby on. Called every frame.
  arm(){s.mixer?.arm()},
  // `on`: a race is running. Called every frame.
  music(on,course,last){s.mixer?.music(on&&tunes&&playing()?.5:0,course,last)}})
 // Every other seat is a frame of its own. A tap there reaches only that window.
 function join(view){
   const s={paused:false,mixer:null},page=view.document
   const enter=()=>{
     if(seats.has(s))return
     seats.add(s)
     if(ctx&&ctx.state!=='closed')seat(s)
     volume()
   }
   const leave=()=>{
     if(!seats.delete(s))return
     s.mixer?.stop();s.mixer=null
     // Its settings would keep the whole closed page in memory.
     for(const b of labels.keys())if(b.ownerDocument===page)labels.delete(b)
     for(const [key,last] of lately)if(last.seat===s)lately.delete(key)
     volume()
   }
   enter();listen(view)
   view.addEventListener('pagehide',leave);view.addEventListener('pageshow',enter)
   return {...controls(s),leave}
 }
 return {...controls(own),join}
}
