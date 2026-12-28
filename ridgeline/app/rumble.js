// Controller rumble. `createFeel` turns what the vehicle does into motor levels
// and has no browser use, so the tests can run it. `createRumble` plays them.
// strong is the heavy, slow motor in the left grip and weak the light, fast one
// in the right. left and right are the motors in the triggers, where there are any.
import {groundAt} from './ground.js'
import {flightOf} from './wings.js'
const {abs,min,max,hypot,sqrt,random}=Math
// Anything that is not a number counts as nothing.
const unit=x=>x>0?min(1,x):0
const loose=new Set(['dirt','grass','mud','water'])
// Constant buzz of the surface at speed: heavy motor, light motor.
const grit={dirt:[.05,.13],grass:[.05,.07],mud:[.16,.08],water:[.12,.1],stone:[.02,.12],carpet:[.02,.03],paper:[0,.05],wood:[0,.04],plastic:[0,.04]}
// Engines shake the handlebars. Electric motors only hum under load.
const engines={twostroke:[.02,.17],thumper:[.12,.07],bigblock:[.14,.05],smallblock:[.09,.09]}

// Race items: the jolt when one takes hold (strong, weak, seconds), and the
// shake while it lasts.
const effects={
 lipo:[.7,.9,.35,.2,.34],nitro:[.75,.9,.3,.24,.36],pull:[.3,.6,.2,.12,.26],monster:[.8,.5,.35,.12,.05],wrap:[.1,.35,.08,0,0],rocket:[1,.9,.5,.34,.3],
 spin:[1,.8,.35,.3,.25],bump:[.9,.7,.3,.25,.2],toss:[1,1,.45,.1,.15],held:[.9,.9,.4,.45,.5],flat:[1,.8,.4,.1,.1],tiny:[.5,.9,.3,0,.08],launch:[.7,.85,.25,0,0]
}

export function createFeel(){
 const out={strong:0,weak:0,left:0,right:0}
 let pulses=[],before=null,at=null,lengths=[],work=0,air=0,settle=0,lastLand=9,lastHit=9,lastKnock=9
 let items={},low,depth=0,wrecked=false,flying=false,sink=0,loaded=false,attached=false,ground='dirt',clock=0,travelled=0,grain=1
 // A knock that fades out. Lengths are seconds.
 function pulse(strong,weak,length){pulses.push({strong:unit(strong),weak:unit(weak),length,left:length})}
 function land(power){
   if(power<.09||lastLand<.13)return
   lastLand=0;pulse(.12+power*.95,power*.55,.09+.2*power)
 }
 function crash(power){
   if(lastHit<.1)return
   lastHit=0;pulse(.3+power*.9,.25+power*.7,.14+.3*power)
 }
 // The surface is uneven, so its buzz comes and goes with the distance covered.
 function texture(speed,top,dt){
   if((travelled+=speed*dt)>.45){travelled=0;grain=.55+.9*random()}
   return sqrt(unit(speed/top))*grain
 }
 function car(s,{low:range,dt,impact=0,hit=0,brake,reel},same){
   const speed=s.v.length(),throttle=abs(s.throttle),d=s.model.drive
   const rpm=min(1.5,abs(s.drive)/(range?d.low:d.high)),load=unit(abs(throttle-rpm)*1.8)*throttle
   const contact=unit(s.wheels.reduce((n,w)=>n+w.load,0)/9.81)
   const slip=max(0,...s.wheels.map(w=>w.load?w.slip:0)),skid=unit((slip-.7)*.2)*contact
   // Suspension travel is the shape of the ground, felt through the shell.
   const moved=same?s.wheels.reduce((n,w,i)=>n+abs(w.length-(lengths[i]??w.length)),0)/dt:0
   s.wheels.forEach((w,i)=>lengths[i]=w.length)
   work+=(moved-work)*min(1,dt*24)
   const rough=contact?unit((work-.5)/8):0,pace=texture(speed,11,dt)*contact,[deep,fine]=grit[ground]??grit.dirt
   out.strong=rough*.55+deep*pace+skid*(loose.has(ground)?.24:.08)
   out.weak=rough*.35+fine*pace+skid*(loose.has(ground)?.16:.34)
   const engine=engines[s.model.voice]
   if(engine){
     const revs=throttle*(.55+.45*unit(rpm))
     out.strong+=engine[0]*revs;out.weak+=engine[1]*revs
   }else out.weak+=.1*load
   // Tires let go in the trigger that did it.
   if(brake||s.throttle*s.drive<0)out.left=skid*.6;else out.right=skid*.5*unit(throttle*2)+.08*load
   if(attached&&reel){out.weak+=.2;out.strong+=.06}
   const flown=air;air=contact?0:air+dt
   if(same){
     if(hit>.4)crash(unit(hit*.14))
     if(impact>.25)land(unit(impact*(flown>.12?.3:.17)))
     if(low!==range&&!s.model.bike)pulse(.15,.4,.07)
   }
   low=range
   const now=s.depth??0
   if(now>.05&&now-depth>.03&&speed>1)pulse(.35*unit(speed*.12),.2*unit(speed*.12),.16)
   depth+=(now-depth)*min(1,dt*5)
 }
 function helicopter(s,{hit=0,loaded:carrying,reel},same){
   const spin=s.rotor??0,effort=unit(((s.throttle??.4)-.38)*1.7)
   out.strong=spin*(.03+.13*effort+(carrying?.09:0));out.weak=spin*(.03+.07*effort)
   if(attached&&reel)out.weak+=.15
   if(same){
     if(hit>.4)crash(unit(hit*.14))
     // The skids stop the fall within one step.
     if(sink>.8&&s.v.y>-sink*.3)land(unit(.1+sink*.1))
   }
   sink=max(0,-s.v.y)
 }
 function airplane(s,{hit=0,impact=0,dt},same){
   const {stall}=flightOf(s.model),speed=s.v.length(),spin=s.wreck?0:unit(s.rotor??0)
   out.weak=.03+.15*spin*spin;if(s.wreck)out.weak=0
   if(!s.air&&!s.wreck){
     const [deep,fine]=grit[ground]??grit.dirt,pace=texture(speed,8,dt)
     out.strong=(.05+deep*1.2)*pace;out.weak+=fine*pace
   }else if(!s.wreck){
     // The airframe loads up in hard turns, and shudders when too slow to fly.
     const strain=unit((s.omega.length()-1.1)/2.4),slow=unit((stall-speed)/2)
     out.strong=.3*strain*unit(speed/stall)+.3*slow
     out.weak+=.14*unit((speed-16)/10)+.1*slow
   }
   if(same){
     if(s.wreck&&!wrecked)pulse(1,1,.6)
     else if(hit>.4)crash(unit(hit*.14))
     else if(flying&&!s.air&&!s.wreck)land(unit(.2+sink*.14))
     else if(s.wreck&&sink>1.5&&s.v.y>0)pulse(.5,.35,.14)
     else if(!s.air&&impact>.5)land(unit(impact*.15))
   }
   wrecked=!!s.wreck;flying=!!s.air;sink=max(0,-s.v.y)
 }
 // left: seconds left per item effect on this car.
 function item(left={}){
   for(const name in left){
     const e=effects[name],now=left[name],was=items[name]??0
     if(!e||!(now>0))continue
     // A second nitro while the first still burns kicks again.
     if(now>was+.15)pulse(e[0],e[1],e[2])
     out.strong=max(out.strong,e[3]);out.weak=max(out.weak,e[4])
   }
   // Bubble Wrap that goes before its time has taken a hit.
   if(items.wrap>.3&&!left.wrap)pulse(.6,.9,.2)
   items={...left}
 }
 // One frame of driving. Without a vehicle only the pulses play on.
 function update(dt,s,state){
   for(const p of pulses)p.left-=dt
   pulses=pulses.filter(p=>p.left>0)
   out.strong=out.weak=out.left=out.right=0
   lastLand+=dt;lastHit+=dt;lastKnock+=dt
   if(!s||!(dt>0)){before=null;items={}}
   else{
     // A recovery or a new vehicle is not a bump, nor is settling after one.
     const jumped=!at||!(hypot(s.p.x-at.x,s.p.y-at.y,s.p.z-at.z)<=max(2,s.v.length()*dt*3))
     if(before!==s||jumped){settle=.3;work=0;depth=s.depth??0;air=0;sink=0;wrecked=!!s.wreck;flying=!!s.air}
     settle-=dt
     const same=before===s&&settle<=0,kind=s.model.body
     at={x:s.p.x,y:s.p.y,z:s.p.z}
     if((clock-=dt)<=0){
       clock=.09
       ground=(s.depth??0)>.08?s.mud>0?'mud':'water':groundAt(state.course,s.p.x,s.p.z,s.p.y,s.height)
     }
     state={...state,dt}
     if(kind==='heli')helicopter(s,state,same)
     else if(kind==='plane')airplane(s,state,same)
     else car(s,state,same)
     item(state.fx)
     // The magnet clangs onto what it lifts. The winch hooks on and lets go.
     if(before===s){
       if(state.loaded&&!loaded)pulse(.7,.5,.16)
       else if(!!state.attached!==attached&&!state.loaded)pulse(.2,.45,.08)
     }
     loaded=!!state.loaded;attached=!!state.attached
     before=s
   }
   for(const p of pulses){
     const k=p.left/p.length
     // Over the top of the rest, so a crash is felt on rough ground too.
     out.strong=max(out.strong,p.strong*k);out.weak=max(out.weak,p.weak*k)
   }
   for(const k in out)out[k]=Number.isFinite(out[k])?unit(out[k]):0
   return out
 }
 return {update,pulse,
   // Something loose was knocked away. A pile falling over is one rattle.
   knock(power,distance){
     const p=unit(power*.16)/(1+distance*.5)
     if(p>.06&&lastKnock>.06){lastKnock=0;pulse(p*.5,.12+p*.6,.08)}
   },
   clear(){pulses=[]}}
}

export const strengths=[['Full',1],['Low',.5],['Off',0]]
const SEND=50,HOLD=220,FLOOR=.025
export function createRumble(key='rumble',now=()=>performance.now()){
 const feel=createFeel()
 let level=0,actuator=null,inUse=false,sent=-Infinity,last={strong:0,weak:0,left:0,right:0},still=true
 try{level=max(0,strengths.findIndex(([name])=>name===localStorage.getItem(key)))}catch{}
 const usable=pad=>typeof pad?.vibrationActuator?.playEffect==='function'?pad.vibrationActuator:null
 const quiet=promise=>promise?.catch?.(()=>{})
 function stop(){
   if(!still)try{quiet(actuator?.reset?.())}catch{}
   still=true;last={strong:0,weak:0,left:0,right:0}
 }
 function play(levels){
   const scale=strengths[level][1],next={}
   for(const k in levels)next[k]=levels[k]*scale<FLOOR?0:min(1,levels[k]*scale)
   const any=next.strong||next.weak||next.left||next.right
   if(!any)return stop()
   const t=now(),age=t-sent
   // Hits go out at once. The rest changes at most 20 times a second, because
   // Bluetooth queues up more. Each command ends by itself, so a page that
   // stalls never leaves the motors on.
   const kick=max(next.strong-last.strong,next.weak-last.weak)>.15
   const change=max(...Object.keys(next).map(k=>abs(next[k]-last[k])))
   if(!still&&age<(kick?16:SEND)||!still&&change<.02&&age<HOLD/2)return
   sent=t;last=next;still=false
   const triggers=actuator.effects?.includes?.('trigger-rumble')
   try{quiet(actuator.playEffect(triggers?'trigger-rumble':'dual-rumble',{startDelay:0,duration:HOLD,strongMagnitude:next.strong,weakMagnitude:next.weak,
     ...triggers&&{leftTrigger:next.left,rightTrigger:next.right}}))}catch{}
 }
 return {
   // pad: this player's controller, or null. sim: null while paused.
   update(dt,pad,sim,state){
     const next=usable(pad)
     if(next!==actuator){stop();actuator=next}
     if(pad&&(pad.buttons.some(b=>b.pressed||b.value>.1)||pad.axes.some(a=>abs(a)>.3)))inUse=true
     const levels=feel.update(dt,sim,state)
     // A controller lying on the desk stays still while someone uses the keys.
     if(!actuator||!inUse||!strengths[level][1])return stop()
     play(levels)
   },
   away(){inUse=false},
   pulse:feel.pulse,knock:feel.knock,clear:feel.clear,
   available:pad=>!!usable(pad),
   get name(){return strengths[level][0]},
   next(by=1){
     level=(level+by+strengths.length)%strengths.length
     try{localStorage.setItem(key,strengths[level][0])}catch{}
     feel.clear();inUse=true
     // Let the new strength be felt.
     if(strengths[level][1])feel.pulse(.8,.5,.35)
   }}
}
