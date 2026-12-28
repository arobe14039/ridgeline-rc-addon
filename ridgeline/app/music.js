// The music of a race: a small band played live by the browser, so that it can
// speed up for the last lap. No recordings and nothing borrowed.
const {pow,random,max}=Math
// Four eight-note phrases a line, one bar each. 0 is a rest, - holds.
const tune=[
 'C4 0 E4 G4 0 E4 G4 0','A4 0 G4 E4 0 C4 E4 0','F4 0 A4 C5 0 A4 F4 0','G4 0 B4 D5 B4 G4 0 D4',
 'C4 0 E4 G4 0 C5 - G4','G#4 0 B4 E5 0 B4 G#4 0','A4 C5 0 A4 F4 0 A4 0','G4 G4 0 B4 D5 0 G5 -',
 'F5 0 E5 D5 0 C5 A4 0','D5 0 C5 B4 0 G4 B4 0','E5 0 D5 B4 0 G4 E4 0','C5 0 B4 A4 0 E4 A4 0',
 'F4 0 A4 D5 0 A4 F4 0','C5 0 A4 F4 0 A4 C5 0','D5 0 B4 G4 0 B4 D5 0','G5 0 G5 0 D5 E5 F5 F#5'
].map(bar=>bar.split(' '))
const chords='C Am F G C E F G F G Em Am Dm F G G'.split(' ')
const names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
const midi=note=>names.indexOf(note.slice(0,-1))+12*(+note.at(-1)+2)
const chord=name=>{const minor=name.endsWith('m'),root=48+names.indexOf(minor?name.slice(0,-1):name);return [root,root+(minor?3:4),root+7]}
// Key and pace of each course.
const moods=[[-3,146],[0,150],[2,160],[0,150],[-5,142],[0,156],[-5,154],[2,150],[4,158]]
const STEPS=tune.length*16
export function raceBand(ctx,out){
 const bus=ctx.createGain(),noise=ctx.createBuffer(1,ctx.sampleRate/2,ctx.sampleRate),d=noise.getChannelData(0)
 for(let i=0;i<d.length;i++)d[i]=random()*2-1
 bus.gain.value=0;bus.connect(out)
 const hz=n=>440*pow(2,(n-69)/12)
 function voice(type,note,time,length,level,cut,slide=0){
   const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain()
   o.type=type;o.frequency.setValueAtTime(hz(note+slide),time);if(slide)o.frequency.exponentialRampToValueAtTime(hz(note),time+.05)
   f.type='lowpass';f.frequency.setValueAtTime(cut*1.8,time);f.frequency.exponentialRampToValueAtTime(cut,time+.12)
   g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(level,time+.008);g.gain.setTargetAtTime(level*.55,time+.03,.08);g.gain.setTargetAtTime(0,time+length,.025)
   o.connect(f).connect(g).connect(bus);o.start(time);o.stop(time+length+.2)
 }
 function hiss(time,length,level,type,cut){
   const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
   s.buffer=noise;f.type=type;f.frequency.value=cut;g.gain.setValueAtTime(level,time);g.gain.exponentialRampToValueAtTime(.0005,time+length)
   s.connect(f).connect(g).connect(bus);s.start(time,random()*.2);s.stop(time+length+.02)
 }
 function kick(time){
   const o=ctx.createOscillator(),g=ctx.createGain()
   o.frequency.setValueAtTime(150,time);o.frequency.exponentialRampToValueAtTime(46,time+.09)
   g.gain.setValueAtTime(.62,time);g.gain.exponentialRampToValueAtTime(.001,time+.2)
   o.connect(g).connect(bus);o.start(time);o.stop(time+.22)
 }
 // One sixteenth note of the song at `time`.
 function play(step,time,beat,key){
   const bar=Math.floor(step/16)%tune.length,s=step%16,[root,third,fifth]=chord(chords[bar]).map(n=>n+key),fill=bar%8===7&&s>=12
   if(s===0||s===6||s===8||s===14&&bar%2)kick(time)
   if(s===4||s===12||fill){hiss(time,.13,.24,'highpass',1500);voice('triangle',55,time,.03,.16,2000,7)}
   if(s%2===0)hiss(time,s%4===2?.07:.03,.075,'highpass',7500)
   // Bass walks, the guitar chops on the off beat.
   if(s%2===0){const n=[root,0,root+12,root,fifth,0,root+12,fifth][s/2];if(n)voice('sawtooth',n-12,time,beat*.4,.2,520)}
   if(s%8===4||s%8===2&&bar%4===3)for(const n of [root,third,fifth])voice('square',n+12,time,.05,.045,2600)
   if(s%2===0){
     const line=tune[bar],i=s/2,note=line[i]
     if(note!=='0'&&note!=='-'){
       const long=line[i+1]==='-'?.95:.42
       voice('sawtooth',midi(note)+key,time,beat*long,.105,2700,-1);voice('square',midi(note)+key,time,beat*long,.05,3400)
       // Bells double the second half.
       if(bar>=8)voice('triangle',midi(note)+key+12,time,.1,.07,6000)
     }
   }
 }
 let step=0,next=0,timer=null,mood=[0,150],hot=false
 function fill(){
   const now=ctx.currentTime
   if(next<now)next=now+.06
   while(next<now+.6){
     const beat=60/(mood[1]*(hot?1.17:1))
     // A little swing.
     play(step,next+(step%4===2?beat*.045:0),beat,mood[0]+(hot?2:0));next+=beat/4;step=(step+1)%STEPS
   }
 }
 return {play,bus,
   // Call it every frame. `level` 0 is silence.
   set(level,course=1,last=false){
     const on=level>0
     if(on&&(moods[course]??moods[1])!==mood){mood=moods[course]??moods[1];step=0}
     if(on&&last&&!hot)step-=step%16
     hot=last
     if(on!==(timer!==null)){
       bus.gain.setTargetAtTime(on?level:0,ctx.currentTime,on?.05:.12)
       if(on){step=0;next=max(next,ctx.currentTime+.1);fill();timer=setInterval(fill,200)}else{clearInterval(timer);timer=null}
     }
   },
   stop(){clearInterval(timer);timer=null}}
}
