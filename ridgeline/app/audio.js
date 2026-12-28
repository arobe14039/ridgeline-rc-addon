// Sound of the vehicle, the ground under it and the place around it.
// See tools/build-rc-audio.py and tools/build-sounds.py for the sample banks.
// Playback speed follows the simulation. Fixed filters model body resonances.
import {hits} from './sounds/hits.js'
import {clips} from './sounds/items.js'
import {raceBand} from './music.js'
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
 carton:['wood',.62],jar:['glass',.8],mug:['pot',1.25],cloth:['soft',.6],toy:['plastic',1.05],egg:['pot',1.9]}
// Electric recordings have a narrower natural pitch range than combustion loops.
const voices={
 crawler:{loop:'brushed',floor:.44,range:.8,level:.55,body:[[430,1.6,3],[1050,2,-1]]},
 // One bang per turn of the crank. The gearbox keeps it between the shift points.
 twostroke:{loop:'twostroke',base:75,idle:23,top:148,level:.5,cogs:[.17,.27,.39,.54,.74,1],body:[[230,2.2,5],[520,2.6,6],[1350,2.4,4]]},
 road:{loop:'brushless',floor:.49,range:1.05,level:.5,body:[[620,1.8,3],[1700,2,-1]]},
 // Big V8s, from the same recording turned fast enough for the bangs to run together.
 bigblock:{loop:'thumper',base:60,idle:36,top:152,level:.62,engine:true,body:[[95,1.4,6],[240,2,5],[900,2.5,3]]},
 smallblock:{loop:'thumper',base:60,idle:46,top:205,level:.56,engine:true,body:[[140,1.6,4],[460,2.2,5],[1700,2.5,4]]},
 // A four-stroke single idles at a stop, and its belt drive lets it rev ahead of the wheels.
 thumper:{loop:'thumper',base:60,idle:21,top:104,level:.6,engine:true,body:[[120,1.6,4],[330,2.4,4],[1250,2.5,2]]}
}
const voiceOf=model=>voices[model.voice]??voices[model.road?'road':'crawler']
const loops=['brushed','brushless','gears','rotor','helimotor','prop','servo','thumper','twostroke','scuff','slide','wind',...['dirt','grass','mud','water','wood','plastic','stone','carpet','paper'].map(n=>'roll-'+n)]

// Decoded recordings, shared by every engine on one context.
export function recordings(ctx,load){
 const buffers={}
 const ready=name=>buffers[name]??=load(name).then(async data=>{
   // decodeAudioData takes the bytes away, so hand it a copy.
   const buffer=await ctx.decodeAudioData(data.slice(0))
   if(name==='hits'||name==='items'){const d=buffer.getChannelData(0);ready.marker[name]=max(0,d.findIndex(v=>abs(v)>.3))/buffer.sampleRate}
   return ready[name]=buffer
 }).catch(error=>console.warn('Sound '+name+' is missing',error))
 ready.marker={hits:0,items:0}
 return ready
}
// quiet leaves out the background of the place, for a second seat in the same one.
export function engine(ctx,load,{ready=recordings(ctx,load),quiet=false}={}){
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
 chain(master,limiter,ctx.destination)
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
   const now=ctx.currentTime,length=.05+random()*.09
   const source=node('BufferSource',{buffer,playbackRate:.75+random()*.5}),gain=node('Gain',{gain:0})
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(power,now+.004);gain.gain.exponentialRampToValueAtTime(.0008,now+length)
   chain(source,gain,panned(pan));source.start(now,PAD+random()*(buffer.duration-PAD*2-.2),length+.1)
 }

 // ---- Vehicle ------------------------------------------------------------------
 const shells={}
 function shell(name){
   if(shells[name])return shells[name]
   const v=voices[name],entry=node('Gain')
   const cover=node('BiquadFilter',{type:'lowpass',frequency:4000,Q:.5})
   chain(entry,...v.body.map(([frequency,Q,gain])=>node('BiquadFilter',{type:'peaking',frequency,Q,gain})),cover,dry)
   return shells[name]={motor:loop(v.loop,entry),gears:loop('gears',entry),cover:cover.frequency}
 }
 const servo=loop('servo'),scuff=loop('scuff'),slide=loop('slide'),wind=loop('wind')
 const rotor=loop('rotor'),helimotor=loop('helimotor'),prop=loop('prop')
 const rolls={}
 let before=null,steer=0,gear,body='',lastHit=-9,lastLand=-9,lastTick=0,air=0,cog=0,lengths=[],travelled=0,next=.3,depth=0,wrecked=false,loaded=false,attached=false
 let ground='dirt',groundClock=0,flutter=0
 function land(power,speed){
   const now=ctx.currentTime
   if(power<.05||now-lastLand<.13)return
   lastLand=now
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
   for(const s of Object.values(shells)){s.motor(0);s.gears(0)}
   servo(0);scuff(0);slide(0)
 }
 function quietAircraft(){rotor(0);helimotor(0);prop(0)}
 // Tires on whatever is underneath, from separate crunches at a crawl to a steady roar.
 function tires(speed,contact,slip,dt,width=1){
   const pace=speed*contact,level=sqrt(unit(pace/9))*.42*unit(pace/1.2)
   rolls[ground]??=loop('roll-'+ground)
   for(const [name,voice] of Object.entries(rolls)){
     const on=name===ground
     voice(on?level*width*(loose.has(name)?1.15:.9):0,.62+.6*unit(speed/14),1100+speed*900,.07)
   }
   travelled+=(speed+slip*.5)*contact*dt
   if(travelled>next){
     travelled=0;next=.12+random()*(loose.has(ground)?.3:.9)
     crumb(ground,(.3+.25*random())*(1-unit(speed/6))*unit(speed+slip),random()*.7-.35)
   }
 }
 function car(s,{low,dt,impact,hit:struck}){
   const {model}=s,d=model.drive,pick=model.pick??{}
   const kind=model.voice in voices?model.voice:model.road?'road':'crawler',v=voices[kind]
   if(body!==kind){quietCars();body=kind}
   const same=before===s,speed=s.v.length(),wheel=abs(s.drive),throttle=abs(s.throttle)
   const rpm=min(1.5,wheel/(low?d.low:d.high)),load=unit(abs(throttle-rpm)*1.8)*throttle
   const {motor,gears,cover}=shell(kind)
   flutter+=dt
   if(v.cogs){
     // Up a gear near the top of the power, down again when it bogs. The clutch slips at a standstill.
     const need=rpm/v.cogs[cog]
     if(need>.97&&cog<v.cogs.length-1){cog++;hit('shift',.12,1.1)}
     else if(cog&&rpm/v.cogs[cog-1]<.68)cog--
     const revs=max(rpm/v.cogs[cog],cog?0:.5*throttle),busy=.2+.62*throttle+.18*load
     motor(v.level*busy*(.62+.38*unit(revs)),(v.idle+(v.top-v.idle)*min(1.08,revs)+.8*Math.sin(flutter*7.9)*(1-throttle))/v.base,undefined,.05)
     // The chain and gearbox whir under it.
     gears(unit(rpm*11)*(.03+.09*rpm),.5+rpm*1.2,undefined,.05)
     set(cover,1500+2600*unit(revs)+5200*throttle)
   }else{
     const force=.16+.36*throttle+.4*load+.42*unit(rpm)*(.2+.8*throttle)
     if(v.engine){
       const revs=v.idle+(v.top-v.idle)*min(1.05,.5*throttle+.5*rpm)+.7*Math.sin(flutter*9.1)+.5*Math.sin(flutter*23.7)
       motor(force*v.level,revs/v.base,undefined,.03)
     }else{
       // Limit transposition so even upgraded pinions retain the recorded texture.
       const trim=[1,.93,1.06,1.1,1.14][pick.motor]??1
       const rate=v.floor+v.range*min(1.1,rpm)*trim-.055*load
       motor(unit(rpm*11)*force*v.level,rate,1500+4600*unit(rpm)+1700*load,.045)
     }
     // A freewheeling transmission stays audible after throttle release.
     gears(unit(rpm*11)*(.05+.16*rpm+.13*load)*(kind==='road'?.45:1),.42+rpm*(low?.83:1.12),undefined,.04)
     set(cover,v.engine?1400+7500*unit(rpm)+900*load:1700+4200*unit(rpm)+4300*load)
   }
   const contact=unit(s.wheels.reduce((n,w)=>n+w.load,0)/9.81)
   const slip=max(0,...s.wheels.map(w=>w.load?w.slip:0))
   tires(speed,contact,slip,dt)
   const skid=unit((slip-.5)*.24)*contact,soft=loose.has(ground)
   slide(soft?skid*(ground==='grass'?.2:.34):0,.75+.35*unit(slip/9),1800+slip*900,.05)
   const squeal={wood:1,plastic:1,stone:.8,paper:.35,carpet:.12}[ground]??0
   scuff(skid*squeal*(kind==='road'?.42:.22),(kind==='road'?1:.72)+.22*unit(slip/8),1500+slip*700,.035)
   wind(unit((speed-7)/22)*.16,.8+speed*.02,900+speed*120,.15)
   const move=same?unit(abs(s.steer-steer)/max(.001,dt*d.rate)):0
   servo(v.cogs?0:move*.07,.85+.25*move,5200,.02)
   steer=s.steer
   if(same&&!v.cogs&&gear!==undefined&&gear!==low){hit('shift',.4);servo(.09,1.2,5200,.01)}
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
   if(deep>.05&&deep-depth>.03&&speed>1)hit(s.mud>0?'squish':'splash',unit(speed*.09)*.8,.8,random()*.6-.3)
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
 function airplane(s,{impact,hit:struck},dt){
   const spin=unit(s.rotor??0),speed=s.v.length(),toy=s.model.id==='balsa-biplane',paper=s.model.id==='paper-plane',pace=unit(speed/24),strain=unit(s.omega.length()*.28)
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
   if(before!==s){air=0;depth=0;wrecked=!!s.wreck}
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
 // Fetched when the first race starts. One-shots, and what is chasing somebody.
 let chasers=null
 function chase(vacuum,mouse){
   if(!chasers){if(!vacuum&&!mouse)return;chasers=[loop('vacuum'),loop('clockwork')]}
   ready('vacuum');ready('clockwork')
   chasers[0](min(1,vacuum)*.6,.96+.05*vacuum);chasers[1](min(1,mouse)*.7,1)
 }
 // A toy piano: a short, bright note, by its number on a keyboard.
 function note(key,level=.16){
   const now=ctx.currentTime,hz=440*2**((key-69)/12)
   for(const [partial,part,length] of [[1,1,.9],[2.01,.35,.45],[5.4,.16,.12]]){
     const voice=ctx.createOscillator(),env=ctx.createGain()
     voice.frequency.value=hz*partial;voice.connect(env).connect(master)
     env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(level*part,now+.004);env.gain.exponentialRampToValueAtTime(.0001,now+length)
     voice.start(now);voice.stop(now+length)
   }
 }
 // Something big going past close by: air that swells, drops in pitch and is gone.
 let gust=null
 function rush(level=.2){
   if(!gust){gust=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=gust.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
   const now=ctx.currentTime,source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),env=ctx.createGain()
   source.buffer=gust;band.type='bandpass';band.Q.value=1.6
   band.frequency.setValueAtTime(240,now);band.frequency.exponentialRampToValueAtTime(620,now+.24);band.frequency.exponentialRampToValueAtTime(170,now+.75)
   env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(level,now+.24);env.gain.exponentialRampToValueAtTime(.0001,now+.78)
   source.connect(band).connect(env).connect(master);source.start(now);source.stop(now+.8)
 }
 // With a pitch, the sound is a note and keeps to it.
 const item=(name,power,pan=0,pitch)=>{ready('items');strike('items',clips[name],name,power,pitch??1,pan,0,pitch!==undefined)}
 let band=null
 function music(level,course,last){
   if(quiet||!band&&!level)return
   band??=raceBand(ctx,master);band.set(level,course,last)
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
       chain(source,gain,master);source.start(0,PAD+random()*8);running.add(source);ambience[name]={gain}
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
         chain(n.source,n.gain,...n.pan?[n.pan]:[],master);n.source.start(0,PAD+random()*(buffer.duration-2*PAD));running.add(n.source)
       })
     }
     if(!n.gain)continue
     set(n.gain.gain,spot.level*close**1.6,.12)
     // Left and right as the camera sees it, in the middle when right beside it.
     if(n.pan&&cam){const e=cam.matrixWorld.elements;set(n.pan.pan,.75*(dx*e[0]+dz*e[2])/max(6,d),.12)}
   }
 }
 // One key of the toy piano, in half tones above middle C. Steel bars in a box,
 // or a brass bell: its hum lies below the note, its strike above.
 function pling(key,loud=1,pan=0,bell=false){
   if(quiet||ctx.state==='closed'||!(loud>.004))return
   const f=261.63*2**(key/12),t=ctx.currentTime+.004,out=node('Gain',{gain:.2*loud})
   if(ctx.createStereoPanner)chain(out,node('StereoPanner',{pan}),master);else chain(out,master)
   for(const [times,part,long] of bell?[[.5,.5,4.6],[1,1,3.4],[1.19,.42,2.6],[1.5,.24,1.8],[2,.5,1.7],[2.74,.22,.8],[5.4,.1,.25]]:[[1,1,1.5],[2,.3,.8],[4,.22,.32],[6.3,.08,.09]]){
     const bar=node('Oscillator'),gain=node('Gain',{gain:0})
     bar.frequency.value=f*times
     gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(part,t+.003);gain.gain.exponentialRampToValueAtTime(.0001,t+long)
     chain(bar,gain,out);bar.start(t);bar.stop(t+long+.02)
   }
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
 for(const name of ['hits',...loops])ready(name)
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
 return {drive,knock,visit,near,pling,tone,note,item,rush,chase,music,prime,stop,volume:v=>set(master.gain,v,.03)}
}

// A slow eight-bar phrase. Schedule against the audio clock so the camera
// tour and course loads don't determine the timing of individual notes.
export function homeTheme(ctx){
 const chords=[
   [38,57,61,66,69],[33,56,59,64,73],[35,54,57,62,69],[31,54,57,62,71],
   [38,57,61,66,76],[33,56,59,64,73],[31,54,57,62,71],[33,55,59,62,69]
 ]
 const bus=ctx.createGain()
 bus.gain.value=0
 bus.connect(ctx.destination)
 // Soft electric keys with a short, quiet overtone.
 function key(note,time,level,length){
   const hz=440*2**((note-69)/12)
   for(const partial of [1,2]){
     const voice=ctx.createOscillator(),env=ctx.createGain()
     voice.frequency.value=hz*partial
     voice.connect(env).connect(bus)
     const end=time+length/partial
     env.gain.setValueAtTime(0,time)
     env.gain.linearRampToValueAtTime(level/(partial===1?1:7),time+.065)
     env.gain.exponentialRampToValueAtTime(.00001,end)
     voice.start(time);voice.stop(end)
   }
 }
 let next=0,step=0,timer=null
 function fill(){
   const now=ctx.currentTime
   if(next<now)next=now+.04
   while(next<now+1.2){
     const bar=Math.floor(step/8),beat=step%8,c=chords[bar]
     if(!beat){
       key(c[0],next,.042,5)
       for(let i=1;i<=3;i++)key(c[i],next+i*.035,.021,4.8)
     }
     if(beat===3||beat===6||(beat===5&&bar%2===0)){
       key(beat===3?c[4]:beat===5?c[3]+12:c[2]+12,next,.019,2.8)
     }
     next+=.45
     step=(step+1)%64
   }
 }
 return (playing,level=1)=>{
   bus.gain.setTargetAtTime(playing?level:0,ctx.currentTime,playing ? .45 : .08)
   if(playing===(timer!==null))return
   if(playing){fill();timer=setInterval(fill,350)}
   else{clearInterval(timer);timer=null}
 }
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
 function volume(){
   theme?.(enabled&&!document.hidden&&document.body.classList.contains('home'),loud)
   for(const s of seats)s.mixer?.volume(enabled&&!s.paused&&!document.hidden ? .85*loud : 0)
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
 const seat=s=>{s.mixer=engine(ctx,load,{ready,quiet:s!==own})}
 function discard(){
   theme?.(false);theme=null
   ctx?.close().catch(()=>{})
   ctx=null;asked=0
   for(const s of seats)s.mixer=null
 }
 // An iPad short of memory can restart its audio. The old context then stays
 // stopped, or claims to run while its clock stands still. Only a new one plays.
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
       seats.forEach(seat)
       if(document.body.classList.contains('home'))theme=homeTheme(ctx)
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
     else if(quiet>.7)text=navigator.maxTouchPoints?'Tap to turn on sound':'Click or press any key to turn on sound'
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
     const voice=ctx.createOscillator(),level=ctx.createGain(),t=ctx.currentTime
     voice.connect(level);level.connect(ctx.destination)
     level.gain.setValueAtTime(0,t)
     level.gain.linearRampToValueAtTime(.09,t+.015)
     level.gain.exponentialRampToValueAtTime(.0001,t+.55)
     voice.start(t);voice.stop(t+.56)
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
 if(Audio&&enabled)for(const name of ['hits',...loops])load(name).catch(()=>{})
 // state: {low, course, dt, impact, hit, loaded, attached}. impact is how hard
 // the ground pushed back, hit is the closing speed against something upright.
 const heard=s=>enabled&&!s.paused&&!document.hidden&&ctx?.state==='running'?s.mixer:null
 const controls=s=>({menu,unlock,leaveHome(){if(s===own)theme?.(false)},update(sim,state,pause){
   if(pause!==s.paused){s.paused=pause;volume()}
   if(s.paused||document.hidden)return
   if(s===own)status(state.dt)
   const mixer=heard(s)
   if(mixer){mixer.visit(state.course);mixer.near(state.spots,sim.p,state.cam);mixer.drive(sim,state)}
 },knock(...args){heard(s)?.knock(...args)},pling(...args){heard(s)?.pling(...args)},tone(...args){heard(s)?.tone(...args)},
  note(...args){heard(s)?.note(...args)},item(...args){heard(s)?.item(...args)},rush(...args){heard(s)?.rush(...args)},chase(...args){heard(s)?.chase(...args)},
  // `on`: a race is running. Called every frame.
  music(on,course,last){s.mixer?.music(on&&tunes&&!s.paused?.5:0,course,last)}})
 // The second seat is a frame of its own. A tap there reaches only that window.
 function join(view){
   const s={paused:false,mixer:null}
   const enter=()=>{
     if(seats.has(s))return
     seats.add(s)
     if(ctx&&ctx.state!=='closed'){seat(s);volume()}
   }
   const leave=()=>{
     if(!seats.delete(s))return
     s.mixer?.stop();s.mixer=null
   }
   enter();listen(view)
   view.addEventListener('pagehide',leave);view.addEventListener('pageshow',enter)
   return {...controls(s),leave}
 }
 return {...controls(own),join}
}
