// Four seats on one audio output: no louder than two, nothing doubled, one that
// pauses leaves the rest alone, and one that leaves takes its sounds along.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']})
 try{
   const p=await browser.newPage(),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:'export {}'}))
   await p.goto(process.env.GAME_URL||'http://localhost:3000')
   await p.evaluate(async()=>{
     const map=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports
     const from=name=>import(map[Object.keys(map).find(k=>k.endsWith('/'+name))])
     const [{createSound},{summit}]=await Promise.all([from('audio.js'),from('models.js')])
     const {tune}=await from('tuning.js'),T=await import('three')
     document.body.replaceChildren();document.body.className=''
     window.made=[]
     window.AudioContext=class extends AudioContext{constructor(){super();made.push(this);this.meter=this.createAnalyser();this.meter.fftSize=16384}}
     const connect=AudioNode.prototype.connect
     AudioNode.prototype.connect=function(to,...args){if(to===this.context.destination)connect.call(this,this.context.meter);return connect.call(this,to,...args)}
     // Sources that play now, loops and single sounds apart.
     window.loops=new Set();window.shots=0
     const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop
     AudioBufferSourceNode.prototype.start=function(...a){if(this.loop)loops.add(this);else if(this.buffer.length>1)shots++;return start.apply(this,a)}
     AudioBufferSourceNode.prototype.stop=function(...a){loops.delete(this);return stop.apply(this,a)}
     const sim=drive=>({model:tune(summit),p:new T.Vector3(0,1,20),v:new T.Vector3(0,0,-drive),omega:new T.Vector3(),yaw:0,height:()=>0,drive,throttle:1,steer:0,depth:0,mud:0,
       wheels:[0,1,2,3].map(()=>({load:2.45,slip:.1,length:.2}))})
     window.sound=createSound();window.seats=[sound];window.frames4=[];window.paused=[false,false,false,false]
     window.add=async()=>{
       const frame=document.createElement('iframe');frame.srcdoc='<body><div id=menu></div>'
       document.body.append(frame);await new Promise(r=>frame.onload=r)
       frames4.push(frame);seats.push(sound.join(frame.contentWindow));sound.unlock({type:'pad'})
     }
     window.drop=()=>{seats.pop().leave();frames4.pop().remove()}
     // Every engine at its own speed, as in a race.
     const cars=[5,6,6.6,7.2].map(sim),state={low:false,course:1,dt:.02,impact:0,hit:0}
     window.song=window.still=false
     setInterval(()=>still||seats.forEach((s,i)=>{s.update(cars[i],state,paused[i]);s.music(song,1,false)}),20)
     // The average and the highest level over a second or so.
     window.level=async(n=4)=>{let sum=0,top=0;for(let i=0;i<n;i++){await new Promise(r=>setTimeout(r,380));const d=new Float32Array(16384);made[0].meter.getFloatTimeDomainData(d);for(const v of d){sum+=v*v;top=Math.max(top,Math.abs(v))}}return {rms:Math.sqrt(sum/n/16384),top}}
     sound.unlock({type:'pad'})
   })
   const level=n=>p.evaluate(n=>level(n),n),settle=ms=>p.waitForTimeout(ms),count=()=>p.evaluate(()=>loops.size)
   await p.waitForFunction(()=>made.length&&loops.size>4);await settle(1500)
   const one=await level(),alone=await count()
   await p.evaluate(()=>add());await settle(1200)
   const two=await level(),pair=await count()
   await p.evaluate(async()=>{await add();await add()});await settle(1500)
   const four=await level(),all=await count()
   console.log(JSON.stringify({one,two,four,loops:[alone,pair,all]}))
   assert.ok(four.rms<two.rms*1.2&&four.rms>two.rms*.75,'four are as loud as two')
   assert.ok(four.top<1,'nothing clips')
   assert.ok(all-pair<=2*(pair-alone)+2,'each seat only adds its own vehicle')
   // The tires crunch now and then, which would count as well.
   await p.evaluate(()=>{for(const s of seats)s.arm();still=true});await settle(1500)
   // The countdown, a blast and a knock reach all four within a moment and sound once.
   const heard=run=>p.evaluate(async run=>{const from=shots;for(const s of seats){eval(run)(s);await new Promise(r=>setTimeout(r,15))}return shots-from},run)
   const solo=run=>p.evaluate(run=>{const from=shots;eval(run)(seats[0]);return shots-from},run)
   for(const run of ['s=>s.tone(660,.16)','s=>s.tone(1320,.6)','s=>s.item("horn",.8,0)','s=>s.knock("cone",6,3,0)']){
     await settle(500)
     const together=await heard(run);await settle(700)
     assert.equal(together,await solo(run),run);assert.ok(together>0,run)
   }
   // What only one player does, right after another, still sounds.
   await settle(300);assert.equal(await p.evaluate(()=>{const from=shots;seats[1].item('cog',.5,0,1);seats[2].item('cog',.5,0,1.5);return shots-from}),2)
   // A copy that is much closer is not lost.
   await settle(300);assert.equal(await p.evaluate(()=>{const from=shots;seats[1].item('hit',.1,0);seats[2].item('hit',1,0);return shots-from}),2)
   await p.evaluate(()=>still=false)
   // One vacuum cleaner behind two players.
   const before=await count()
   await p.evaluate(()=>{window.chaser=setInterval(()=>seats.forEach((s,i)=>s.chase([.2,.9,.5,0][i],0)),20)})
   await p.waitForFunction(n=>loops.size>n,before);await settle(800)
   const chasing=await count()
   assert.ok(chasing-before<=2,'one loop, not one for each: '+(chasing-before))
   await p.evaluate(()=>{clearInterval(chaser);seats.forEach(s=>s.chase(0,0))})
   // Music and the place play on while player one has a menu open, and stop with everybody.
   await p.evaluate(()=>{song=true;paused=[true,true,true,false]});await settle(2500)
   assert.ok((await level()).rms>.005,'the last one still hears it')
   assert.equal(await p.evaluate(()=>[...loops].filter(l=>l.buffer.duration>40).length),1,'one song')
   await p.evaluate(()=>paused=[true,true,true,true]);await settle(900)
   assert.ok((await level(1)).rms<.0005)
   await p.evaluate(()=>{song=false;paused=[false,false,false,false]});await settle(1500)
   const full=await count()
   await p.evaluate(()=>{seats[3].menu(frames4[2].contentDocument.body);drop()});await settle(500)
   assert.ok(await count()<full,'the sources of that seat stop')
   assert.ok((await level()).top<1)
   await p.evaluate(()=>{drop();drop()});await settle(1200)
   const last=await level()
   assert.ok(Math.abs(last.rms/one.rms-1)<.35,'alone again as before')
   assert.equal(await p.evaluate(()=>made.length),1)
   assert.deepEqual(errors,[])
   console.log('Four seats: level, shared sounds, pause and leaving passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
