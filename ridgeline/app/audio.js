// Continuous Web Audio voices follow shaft speed, motor load and tire contact.
// No samples, streaming or network traffic. Create the graph on a user gesture.
const {abs,min,max}=Math
const unit=x=>min(1,max(0,x))
function engine(ctx){
 const master=ctx.createGain()
 master.gain.value=0
 const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-13
 limiter.ratio.value=5
 master.connect(limiter).connect(ctx.destination)
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 function voice(type,q){
   const gain=ctx.createGain()
   gain.gain.value=0
   gain.connect(master)
   let source,filter
   if(q){
     source=ctx.createBufferSource()
     source.buffer=noise;source.loop=true
     filter=ctx.createBiquadFilter();filter.type=type;filter.Q.value=q
     source.connect(filter).connect(gain)
   }else{
     source=ctx.createOscillator();source.type=type;source.connect(gain)
   }
   source.start()
   return (pitch,level,lag=.035)=>{
     const now=ctx.currentTime
     ;(filter||source).frequency.setTargetAtTime(pitch,now,lag)
     gain.gain.setTargetAtTime(level,now,lag)
   }
 }
 const shaft=voice('triangle'),pinion=voice('sine'),brush=voice('bandpass',2)
 const tread=voice('lowpass',.85),scrub=voice('bandpass',1.3)
 const servo=voice('triangle'),resonance=voice('sine')
 let lastHit=-1
 function knock(power,hz){
   const now=ctx.currentTime
   if(power<.07||now-lastHit<.09||ctx.state!=='running')return
   lastHit=now
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain()
   src.buffer=noise
   filter.type='lowpass';filter.Q.value=3.4
   filter.frequency.setValueAtTime(hz*3,now)
   filter.frequency.exponentialRampToValueAtTime(hz,now+.048)
   env.gain.setValueAtTime(.001,now)
   env.gain.exponentialRampToValueAtTime(power,now+.003)
   env.gain.exponentialRampToValueAtTime(.001,now+.16)
   src.connect(filter).connect(env).connect(master)
   src.start(now);src.stop(now+.17)
 }
 let last,steer=0,gear
 function drive(sim,low,table,dt,impact){
   const {pick,drive:d}=sim.model
   if(sim.model.body==='heli'){
     const hz=64+sim.throttle*42,beat=.65+.35*Math.sin(ctx.currentTime*hz*2)
     shaft(hz,.14);pinion(hz*6,.04);brush(620,.23*beat)
     tread(145,.2*beat);scrub(1100,0);resonance(hz*.5,.09);servo(540,0)
     last=sim;steer=0;return
   }
   if(sim.model.body==='plane'){
     // Prop buzz follows the motor. Wind and G load come in with speed.
     const pace=unit(sim.v.length()/22),load=unit(sim.omega.length()*.3),hz=58+sim.rotor*118+pace*22
     shaft(hz,.05+.1*sim.rotor);pinion(hz*2.98,.012+.03*sim.rotor);brush(420+sim.rotor*980,.05+.13*sim.rotor)
     tread(260+pace*520,sim.air?.2*pace*pace+.08*load*pace:.2*pace);scrub(1500+pace*900,.03*pace+.07*load*pace)
     resonance(hz*.5,.06*sim.rotor);servo(540,0)
     if(last===sim)knock(unit(impact*.34),table?155:108)
     last=sim;steer=0;return
   }
   const speed=sim.v.length(),wheel=abs(sim.drive)
   const rpm=wheel/(low?d.low:d.high),throttle=abs(sim.throttle)
   const load=unit(abs(throttle-rpm)*1.8)*throttle
   const rev=min(1.45,rpm)*[1,.79,1.29][pick.motor]*(pick.battery===2?1.16:1)
   const power=unit(rpm*7)*(.27+.55*throttle)+.18*load
   const hz=74+430*rev+load*29
   shaft(hz,power*.115)
   pinion(hz*(pick.motor===2?3.94:3.03),power*(.035+.03*load))
   brush(460+rev*1500,power*(pick.motor===2?.06:.14))
   const contact=unit(sim.wheels.reduce((n,w)=>n+w.load,0)/9.81)
   const travel=unit(speed/7)*contact
   const slip=unit((Math.max(...sim.wheels.map(w=>w.slip))-.12)*.34)*contact
   tread((table?170:360)+travel*510,Math.sqrt(travel)*(table?.16:.27))
   scrub((table?1250:710)+slip*450,slip*(table?.21:.32))
   resonance(83+travel*36,table?travel*.039:0)
   const motion=last===sim?unit(abs(sim.steer-steer)/max(.001,dt*d.rate)):0
   servo(540+motion*266+pick.servo*62,motion*.036,.016)
   if(gear!==undefined&&gear!==low)knock(.52,580)
   if(last===sim)knock(unit(impact*.34),table?155:108)
   last=sim;gear=low;steer=sim.steer
 }
 return {drive,volume:v=>master.gain.setTargetAtTime(v,ctx.currentTime,.023)}
}

export function createSound(){
 const Audio=window.AudioContext||window.webkitAudioContext
 let ctx,mixer,paused=false,enabled=true,failed=false
 try{enabled=localStorage.getItem('sound')!=='off'}catch{}
 function volume(){
   mixer?.volume(enabled&&!paused&&!document.hidden ? .68 : 0)
 }
 function unlock(){
   if(!Audio||failed||!enabled)return
   try{
     if(!ctx){ctx=new Audio();mixer=engine(ctx);volume()}
     if(ctx.state!=='running')ctx.resume().catch(()=>{})
   }catch{failed=true}
 }
 for(const event of ['pointerdown','pointerup','keydown'])window.addEventListener(event,unlock,{capture:true})
 document.addEventListener('visibilitychange',volume)
 function menu(container){
   const b=document.createElement('button')
   b.id='sound'
   const label=()=>{
     b.disabled=!Audio||failed
     b.textContent=b.disabled?'Sound unavailable':'Sound · '+(enabled?'On':'Off')
     b.setAttribute('aria-pressed',String(enabled))
   }
   b.onclick=()=>{
     enabled=!enabled
     try{localStorage.setItem('sound',enabled?'on':'off')}catch{}
     unlock();volume();label()
   }
   label();container.append(b)
 }
 return {menu,unlock,update(sim,low,course,dt,impact,pause){
   if(pause!==paused){paused=pause;volume()}
   if(enabled&&!paused&&!document.hidden&&ctx?.state==='running')mixer?.drive(sim,low,course,dt,impact)
 }}
}
