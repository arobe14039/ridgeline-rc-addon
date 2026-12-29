// Renders the real sound engine offline, one scripted drive at a time, and
// measures it: every vehicle is heard, motors rise with speed, surfaces
// differ, nothing clips, and no bad number can silence it.
// Set SHOTS to a folder to keep the renders as WAV files.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {writeFileSync}=require('node:fs')
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']}))
 try{
 const page=await b.newPage()
 const url=process.env.GAME_URL||'http://localhost:3000',problems=[]
 page.on('pageerror',e=>problems.push(e.message));page.on('console',m=>m.type()==='warning'&&problems.push(m.text()))
 // Same modules and files as the game, without the game itself.
 await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:'export {}'}))
 // The same dice for every render, so two of them differ only in what is tested.
 await page.addInitScript(()=>{let n=1;window.sameLuck=()=>{n=1};Math.random=()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}})
 await page.goto(url)
 await page.evaluate(async()=>{
   const map=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports
   const from=name=>import(map[Object.keys(map).find(k=>k.endsWith('/'+name))])
   const [{engine,recordings},{summit,racer,crumpet,furrowby,vehicles},{tune},{groundAt}]=await Promise.all(['audio.js','models.js','tuning.js','ground.js'].map(from))
   const {homeSong}=await from('music.js')
   const T=await import('three'),V=T.Vector3
   const bytes=new Map()
   const load=async name=>{if(!bytes.has(name))bytes.set(name,await (await fetch(boot.sounds['sounds/'+name+'.mp3'])).arrayBuffer());return bytes.get(name)}
   window.groundAt=groundAt
   window.fleetSize=vehicles.length
   const spots={dirt:[0,0,-40],wood:[1,0,20],plastic:null,carpet:[2,26,17],stone:[3,0,0],grass:[4,30,-20],paper:[1,-40,-20]}
   const menu=new OfflineAudioContext(1,2*44100,44100),songs=recordings(menu,load),play=homeSong(menu,songs)
   play(true)
   await songs('song-home')
   menu.suspend(.8).then(()=>{play(false);menu.resume()})
   const samples=(await menu.startRendering()).getChannelData(0)
   const peak=part=>part.reduce((v,x)=>Math.max(v,Math.abs(x)),0)
   if(!(peak(samples)>.005&&peak(samples)<.15&&peak(samples.slice(70000))<.00001))
     throw Error('Home music must be quiet, audible and fade to silence on exit')
   window.render=async({vehicle=0,seconds=3,at='wood',script,mute,quiet=false,items=false})=>{
     sameLuck()
     const ctx=new OfflineAudioContext(2,seconds*44100,44100),mixer=engine(ctx,load,{quiet})
     const [course,x,z]=Array.isArray(at)?at:spots[at],model=vehicles[vehicle].body==='heli'||vehicles[vehicle].body==='plane'?vehicles[vehicle]:tune(vehicles[vehicle])
     const sim={model,p:new V(x,1,z),v:new V(),omega:new V(),yaw:0,height:()=>0,drive:0,throttle:0,steer:0,rotor:.2,depth:0,mud:0,
       wheels:[0,1,2,3].map(()=>({load:2.45,slip:0,length:.2}))}
     mixer.volume(mute?0:.85);mixer.visit(course)
     // visit starts the course ambience decode. Give it the same head start as vehicle loops.
     // The race items are one long file, so it takes longer to read.
     if(items)mixer.item('tick',0)
     await new Promise(r=>setTimeout(r,items?5000:900))
     const step=1024/44100
     for(let t=step;t<seconds;t+=step)ctx.suspend(t).then(()=>{
       const state={course,low:false,dt:step,impact:0,hit:0,...eval('('+script+')')(sim,t,mixer)}
       mixer.drive(sim,state);ctx.resume()
     })
     const out=await ctx.startRendering(),d=out.getChannelData(0)
     const slice=(a,b)=>{
       const from=Math.floor(a*44100),n=16384,re=new Float64Array(n),im=new Float64Array(n)
       let sum=0,peak=0
       for(let i=from;i<Math.floor(b*44100);i++){sum+=d[i]*d[i];peak=Math.max(peak,Math.abs(d[i]))}
       // Spectral centre from a windowed transform.
       for(let i=0;i<n;i++)re[i]=(d[from+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/n))
       for(let i=1,j=0;i<n;i++){let k=n>>1;for(;j&k;k>>=1)j^=k;j^=k;if(i<j){const t=re[i];re[i]=re[j];re[j]=t}}
       for(let len=2;len<=n;len<<=1)for(let i=0;i<n;i+=len)for(let k=0;k<len/2;k++){
         const a=-2*Math.PI*k/len,c=Math.cos(a),s=Math.sin(a),p=i+k,q=p+len/2,tr=re[q]*c-im[q]*s,ti=re[q]*s+im[q]*c
         re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti}
       let num=0,den=0
       for(let i=2;i<n/2;i++){const m=Math.hypot(re[i],im[i]);num+=m*i;den+=m}
       // The motor's whine: the clearest note between 550 and 1150 Hz.
     let note=0,top=0
     for(let i=Math.round(550*n/44100);i<1150*n/44100;i++){const m=Math.hypot(re[i],im[i]);if(m>top){top=m;note=i*44100/n}}
     return {rms:Math.sqrt(sum/((b-a)*44100)),peak,centre:num/den*44100/n,note}
     }
     let bin=''
     if(window.keep){const pcm=new Int16Array(d.length*2),r=out.getChannelData(1);d.forEach((v,i)=>{pcm[i*2]=Math.max(-1,Math.min(1,v))*32767;pcm[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767})
       const u=new Uint8Array(pcm.buffer);for(let i=0;i<u.length;i+=8192)bin+=String.fromCharCode(...u.subarray(i,i+8192));bin=btoa(bin)}
     return {early:slice(.6,1),late:slice(seconds-.6,seconds),all:slice(.2,seconds),finite:d.every(Number.isFinite),bin}
   }
 })
 const keep=process.env.SHOTS
 if(keep)await page.evaluate(()=>window.keep=true)
 const render=async(name,options)=>{
   const r=await page.evaluate(o=>render(o),{...options,script:options.script.toString()})
   if(keep){const pcm=Buffer.from(r.bin,'base64'),h=Buffer.alloc(44)
     h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(176400,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
     writeFileSync(keep+'/'+name+'.wav',Buffer.concat([h,pcm]))}
   assert.ok(r.finite,name+' stays finite');assert.ok(r.all.peak<1,name+' does not clip: '+r.all.peak)
   const db=x=>(20*Math.log10(x+1e-9)).toFixed(1).padStart(6)
   console.log(name.padEnd(20),'start',db(r.early.rms),'end',db(r.late.rms),'peak',db(r.all.peak),'centre',Math.round(r.early.centre),'to',Math.round(r.late.centre),'note',Math.round(r.early.note),'to',Math.round(r.late.note))
   return r
 }
 const steering=await render('steering',{quiet:true,at:'dirt',script:(s,t)=>{
   s.steer=Math.sin(Math.min(t,1.5)*12)*.5
 }})
 assert.ok(steering.early.rms>.001&&steering.late.peak<.0001,'servo sounds during steering and stops at a held angle')
 const gate=await render('start-gate',{seconds:4,script:(s,t,m)=>{
   const light=Math.floor(t)
   if(light!==s.light){s.light=light;light===3?m.tone(1320,.6):m.tone(660,.16)}
 }})
 assert.ok(gate.all.peak>.12,'start gate is audible')
 // Full throttle from a stop.
 const launch=(s,t)=>{const top=s.model.drive.high,k=Math.min(1,t/2.4);s.throttle=1;s.drive=top*k;s.v.z=-s.drive*.96;s.wheels.forEach(w=>w.slip=.2)}
 const count=await page.evaluate(()=>fleetSize)
 for(const v of Array.from({length:count},(_,i)=>i).filter(i=>i!==2&&i!==5&&i!==10&&i!==12)){
   const r=await render('launch-'+v,{vehicle:v,script:launch})
   assert.ok(r.late.rms>.03,'vehicle '+v+' is audible at speed');assert.ok(r.late.note>r.early.note*1.12,'the whine of vehicle '+v+' rises with speed: '+r.early.note+' to '+r.late.note)
 }
 // The gas before the start: heard while the car stands still, up and down, and gone again.
 for(const v of [0,14,5]){
   const rest=await render('waiting-'+v,{vehicle:v,seconds:4,script:(s,t)=>({rev:0})})
   const revs=await render('revs-'+v,{vehicle:v,seconds:4,script:(s,t)=>({rev:t>.3&&t<2?1:0})})
   assert.ok(revs.early.rms>rest.early.rms*(v===5?1.4:2.5),'vehicle '+v+' revs before the start '+[revs,rest].map(r=>r.early.rms.toFixed(4)))
   assert.ok(revs.late.rms<rest.late.rms*1.2,'and is quiet again without gas')
 }
 const coast=(s,t)=>{s.v.z=-6;s.drive=6;s.wheels.forEach(w=>w.slip=.1)}
 const heard={}
 for(const at of ['dirt','wood','carpet','stone','grass','paper'])heard[at]=await render('coast-'+at,{at,script:coast})
 assert.ok(heard.carpet.all.centre<heard.wood.all.centre&&heard.stone.all.centre>heard.carpet.all.centre*1.3,'surfaces sound different')
 for(const r of Object.values(heard))assert.ok(r.all.rms>.008,'tires are audible')
 await render('crawl-stone',{at:'stone',seconds:5,script:(s,t)=>{s.throttle=.35;s.drive=1.1+.5*Math.sin(t*3);s.v.z=-1}})
 await render('mud',{at:'dirt',script:(s,t)=>{s.depth=.5;s.mud=.5;s.throttle=.9;s.drive=6;s.v.z=-2;s.wheels.forEach(w=>w.slip=4)}})
 // A wheel sinks into the bog for a second and a half: a few plunges, not one for every frame.
 await page.evaluate(()=>{window.starts=0;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(!this.loop&&this.buffer.duration>.3&&this.buffer.duration<4&&a.length<2)window.starts++;return start.apply(this,a)}})
 await render('plunge',{at:'dirt',script:(s,t)=>{s.depth=Math.min(1,Math.max(0,t-.5)/1.5);s.mud=s.depth;s.drive=5;s.v.z=-5}})
 const plunges=await page.evaluate(()=>window.starts)
 assert.ok(plunges>=1&&plunges<=4,'plunges: '+plunges)
 const slid=await render('drift-wood',{vehicle:3,script:(s,t)=>{s.throttle=.8;s.drive=9;s.v.z=-8;s.wheels.forEach(w=>w.slip=t>1.5?5:0)}})
 assert.ok(slid.late.rms>slid.early.rms*1.05,'a slide is heard')
 const jump=await render('landing-wood',{script:(s,t)=>{const up=t>1&&t<1.5;s.v.z=-6;s.drive=6;s.wheels.forEach(w=>{w.load=up?0:2.45});return {impact:t>1.5&&t<1.53?2.5:0}}})
 assert.ok(jump.all.peak>.2,'a landing thumps')
 await render('crash-wood',{script:(s,t)=>{s.v.z=t<1.5?-7:0;s.drive=t<1.5?7:0;return {hit:t>1.5&&t<1.53?6:0}}})
 const heli=await render('helicopter',{vehicle:2,at:[1,0,20],script:(s,t)=>{s.rotor=Math.min(1,t);s.throttle=t>2?.9:.4;s.v.y=t>2?4:0;return {loaded:t>2.3,attached:t>2}}})
 const plane=await render('plane',{vehicle:5,at:'dirt',seconds:4,script:(s,t)=>{s.rotor=Math.min(1,.22+t*.4);s.air=t>2;s.v.z=-Math.min(20,t*6)}})
 const balsa=await render('biplane',{vehicle:10,at:'dirt',seconds:4,script:(s,t)=>{s.rotor=Math.min(1,.22+t*.4);s.air=t>2;s.v.z=-Math.min(14,t*6)}})
 const paper=await render('paper plane',{vehicle:12,at:'dirt',seconds:4,script:(s,t)=>{s.rotor=Math.min(1,.22+t*.4);s.air=t>2;s.v.z=-Math.min(12,t*6)}})
 assert.ok(heli.late.rms>.03&&plane.late.rms>.03&&balsa.late.rms>.02&&paper.late.rms>.015,'aircraft are audible')
 await render('knocks',{seconds:5,script:(s,t,m)=>{const n=Math.floor(t/.25);if(n!==s.n){s.n=n;m.knock(['cone','soda','pot','brick','stone','tennis','bale','marble','block','pipe','sign','car','tire','bottle','duck','unknown'][n%16],6,2,0)}}})
 for(const [course,at] of [[0,'dirt'],[1,'wood'],[2,'carpet'],[3,'stone'],[4,'grass']]){
   const r=await render('place-'+course,{at,seconds:6,script:()=>{}})
   assert.ok(r.all.rms>.0008&&r.all.rms<.06,'course '+course+' has a quiet background')
 }
 // A campfire is heard beside it, fades with distance and stops when the course is left.
 const beside=await render('fire-near',{at:'grass',seconds:6,script:(s,t,m)=>{window.camp??=[{x:30,z:-20,sound:'fire',reach:34,level:.6}];m.near(window.camp,s.p)}})
 const away=await render('fire-far',{at:'grass',seconds:6,script:(s,t,m)=>{s.p.x=60;m.near(window.camp,s.p)}})
 const left=await render('fire-left',{at:'grass',seconds:6,script:(s,t,m)=>{m.near(t<3?window.camp:null,s.p)}})
 assert.ok(beside.late.rms>away.late.rms*1.5&&beside.late.rms>left.late.rms*1.5,'a fire is heard near it, not elsewhere '+[beside,away,left].map(r=>r.late.rms.toFixed(4)))
 assert.ok(beside.late.rms<.12,'and does not drown the motor')
 // What crosses a race track is heard as it comes near, on the background's own terms.
 for(const [kind,loop,rate,level] of [['orange','roll-wood',.62,.5],['mower','brushed',.55,.34],['tumbleweed','roll-grass',1.25,.5]]){
   const pass=await render(kind,{at:'grass',seconds:4,script:`(s,t,m)=>{const w=s.wild??={x:0,z:0,loop:'${loop}',rate:${rate},reach:34,level:${level}};w.x=s.p.x+(t<1.6?60:4);w.z=s.p.z;m.near([w],s.p)}`})
   assert.ok(pass.late.rms>pass.early.rms*1.3,kind+' is heard when it is near '+[pass.early.rms,pass.late.rms]);assert.ok(pass.late.rms<.15,kind+' does not drown the race')
 }
 // One key of the floor piano: heard at once, gone after two seconds.
 const calm=await render('calm',{at:'wood',seconds:3,script:()=>({})}),rush=await render('rush',{at:'wood',seconds:3,script:(s,t,m)=>{if(t>1&&!s.gone){s.gone=true;m.rush(.9)}return {}}})
 console.log('swing going past: rms',rush.all.rms.toFixed(4),'still',calm.all.rms.toFixed(4),'peak',rush.all.peak.toFixed(2))
 assert.ok(rush.all.rms>calm.all.rms*1.2&&rush.all.peak<.7,'a weight swinging past is heard and never harsh')
 const key=await render('piano',{at:'carpet',seconds:4,script:(s,t,m)=>{if(t>.5&&!s.key){s.key=true;for(const n of [0,4,7])m.pling(n,1)}}})
 const still=await render('no-piano',{at:'carpet',seconds:4,script:()=>{}})
 assert.ok(key.all.peak>still.all.peak*1.5&&key.all.peak<.7&&key.late.rms<still.late.rms*1.4,'piano keys ring and die away '+[key,still].map(r=>[r.all.peak,r.late.rms].map(v=>v.toFixed(3))))
 // Bubble wrap: separate pops, each over at once, not one long rattle.
 const popped=await render('bubble-wrap',{at:'carpet',seconds:5,items:true,script:(s,t,m)=>{const n=Math.floor(t/.3);if(t<4&&n!==s.n){s.n=n;m.item('bubble',.45,0,1)}}})
 assert.ok(popped.all.peak>still.all.peak*2&&popped.all.peak<.7&&popped.late.rms<still.late.rms*1.4,'bubbles pop and are gone '+[popped,still].map(r=>[r.all.peak,r.late.rms].map(v=>v.toFixed(4))))
 const hurt=await render('bad-numbers',{script:(s,t)=>{const bad=t>.8&&t<1.2;s.throttle=.8;s.drive=bad?NaN:6;s.v.z=bad?Infinity:-6;s.wheels.forEach(w=>w.slip=bad?NaN:.1);return {impact:bad?NaN:0,hit:bad?NaN:0}}})
 assert.ok(hurt.late.rms>.02,'sound survives bad numbers')
 const quiet=await render('muted',{mute:true,script:launch});assert.ok(quiet.all.peak<1e-3,'off is silent')
 assert.deepEqual(problems,[])
 console.log('Sound passed')
 }finally{await b.close()}
})()
