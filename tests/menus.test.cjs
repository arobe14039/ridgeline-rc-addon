// Every menu on every shape of screen: nothing is cut off sideways, buttons fit
// a thumb, text size and a TV remote work, and settings open from home.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://localhost:3000'
const screens=[[1920,1080],[1366,768],[1180,820],[820,1180],[1024,640],[883,412],[863,360],[740,320],[667,375],[412,883],[360,640],[320,568]]
;(async()=>{
 const b=require('./driver.cjs')(await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']}))
 const errors=[],wrong=[],add=(label,list)=>wrong.push(...list.map(p=>label+': '+p))
 async function open(path,options){
   const page=await b.newPage({reducedMotion:'reduce',...options})
   page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.stack))
   await page.addInitScript(()=>localStorage.driverName='Tester')
   await page.route('**/game.js',async r=>{
     const response=await r.fetch()
     await r.fulfill({response,body:(await response.text()).replaceAll('requestAnimationFrame(frame)','').replaceAll('gl.compileAsync(','Promise.resolve(')
       .replace('if(quality.post)trailCamera','if(1);else if(quality.post)trailCamera')+'\nwindow.tick=()=>frame(last+1000/60);window.open_=show;window.map_=toggleMap;window.garage_=openGarage'})
   })
   await page.goto(url+path);await page.waitForFunction(()=>window.tick)
   return page
 }
 // What is wrong inside one box: sideways scrolling, and small or lost buttons.
 const problems=(page,root,strips='')=>page.evaluate(([root,strips])=>{
   const box=document.querySelector(root),out=[],edge=box.getBoundingClientRect()
   if(edge.left<-1||edge.right>innerWidth+1||edge.top<-1||edge.bottom>innerHeight+1)out.push('off screen')
   for(const e of [box,...box.querySelectorAll('*')])if(getComputedStyle(e).overflowY==='auto'&&e.clientWidth&&e.scrollWidth>e.clientWidth+1&&!(strips&&e.matches(strips)))out.push((e.id||e.className)+' scrolls sideways')
   for(const e of box.querySelectorAll('button')){
     if(!e.getClientRects().length||strips&&e.closest(strips))continue
     const r=e.getBoundingClientRect(),name=e.id||e.textContent.slice(0,24)
     if(r.left<edge.left-1||r.right>edge.right+1)out.push(name+' is cut off')
     if(r.height<43.5||r.width<43.5)out.push(name+' is small')
     if(e.scrollWidth>e.clientWidth+1)out.push(name+' text does not fit')
   }
   return [...new Set(out)]
 },[root,strips])
 async function room(){
   const page=await open('/?room=menus-'+Date.now()+'&course=1',{hasTouch:true})
   await page.waitForFunction(()=>(tick(),document.querySelector('#players').textContent.includes('ONLINE')))
   for(const size of ['Standard','Largest']){
     await page.evaluate(size=>{while(fitMenus(0)!==size)fitMenus(1)},size)
     for(const [width,height] of screens){
       await page.setViewportSize({width,height})
       const label=n=>[n,width,size].join(' ')
       for(const tab of ['drive','vehicle','course','online','settings','rescue']){
         await page.evaluate(t=>open_(t),tab);await page.waitForTimeout(220)
         add(label(tab),await problems(page,'#panel'))
       }
       await page.evaluate(()=>{document.querySelector('#panel').close();map_()})
       add(label('map'),await problems(page,'#atlas'))
       await page.evaluate(()=>{map_();garage_()})
       add(label('garage'),await problems(page,'#builder','.breels'))
       assert.ok(await page.evaluate(()=>document.querySelector('.bview').clientHeight>=100),label('the vehicle stays in view'))
       assert.ok(await page.evaluate(()=>document.querySelector('.breels').clientHeight>=100),label('the reels have room'))
       await page.click('#builder [data-key=back]')
     }
   }
   // Player one in a quarter of the screen, with a controller: the tabs, the map and the garage.
   await page.evaluate(()=>{while(fitMenus(0)!=='Standard')fitMenus(1);document.body.classList.add('duo','quad','controller')})
   for(const [width,height] of [[1280,720],[1920,1080],[3440,1440]]){
     await page.setViewportSize({width,height});await page.waitForTimeout(300)
     const inside=async(name,root,strips)=>{
       const list=await problems(page,root,strips),[right,bottom]=await page.evaluate(root=>{const r=document.querySelector(root).getBoundingClientRect();return [r.right,r.bottom]},root)
       // A thumb never presses these, so size does not matter.
       add(name+' in a quarter of '+width,[...list.filter(p=>!p.endsWith(' is small')),...right>width/2+1||bottom>height/2+1?['leaves its quarter']:[]])
     }
     for(const tab of ['drive','vehicle','course','online','settings','rescue']){await page.evaluate(t=>open_(t),tab);await page.waitForTimeout(220);await inside(tab,'#panel')}
     await page.evaluate(()=>{document.querySelector('#panel').close();map_()});await inside('map','#atlas')
     assert.ok(await page.evaluate(()=>document.querySelector('#relief').getBoundingClientRect().bottom<=document.querySelector('#atlas').getBoundingClientRect().bottom),'the whole map shows')
     await page.evaluate(()=>{map_();garage_()});await inside('garage','#builder','.breels');await page.click('#builder [data-key=back]')
   }
   await page.evaluate(()=>{document.body.classList.remove('duo','quad','controller');while(fitMenus(0)!=='Largest')fitMenus(1)})
   // A setting shows its value, and moves on with each press.
   await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>open_('settings'))
   assert.equal(await page.textContent('#textSize b'),'Largest')
   await page.click('#textSize');assert.equal(await page.textContent('#textSize b'),'Standard')
   assert.equal(await page.evaluate(()=>localStorage.textSize),'Standard')
   await page.click('#volume');assert.equal(await page.textContent('#volume b'),'25%')
   await page.close()
 }
 async function home(){
   const page=await open('/',{viewport:{width:1920,height:1080},userAgent:'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36'})
   await page.waitForFunction(()=>(tick(),!document.body.classList.contains('loading')))
   const at=()=>page.evaluate(()=>document.activeElement.id||document.activeElement.dataset.view)
   const back=()=>page.evaluate(()=>{const e=new KeyboardEvent('keydown',{bubbles:true,cancelable:true});Object.defineProperty(e,'keyCode',{value:10009});document.activeElement.dispatchEvent(e)})
   assert.ok(await page.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#hmenu span')).fontSize)>=24),'a TV shows larger text')
   // The arrows reach the menu and the buttons under it, and Back goes back.
   for(const [key,next] of [['Right','hrace'],['Down','create'],['Left','find'],['Right','create'],['Right','code'],['Left','create'],['Left','find'],['Down','homeName']]){await page.keyboard.press('Arrow'+key);assert.equal(await at(),next,key)}
   await page.keyboard.press('ArrowRight');assert.equal(await at(),'homeSettings')
   await page.keyboard.press('Enter');assert.ok(await page.isVisible('#panel.solo'))
   assert.equal(await page.isVisible('#mtabs'),false)
   await page.keyboard.press('ArrowDown');await page.keyboard.press('e');await page.keyboard.press('m')
   assert.equal(await page.isVisible('#builder')||await page.isVisible('#atlas'),false,'driving keys do nothing at home')
   await back();assert.equal(await page.isVisible('#panel'),false)
   await page.click('#hrace');await back();assert.equal(await page.isVisible('#hpanel'),false)
   for(const [width,height] of screens){
     await page.setViewportSize({width,height})
     // A busy computer can take a while to tell the page about its new size.
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));await page.waitForTimeout(400)
     add('home '+width,await problems(page,'#home'))
     add('home '+width,await page.evaluate(()=>{
       const [brand,menu,foot,card]=['.hbrand','#hmenu','.hfoot','#haccount'].map(s=>document.querySelector(s).getBoundingClientRect())
       return [brand.bottom>menu.top+1&&'the title is under the menu '+[brand.bottom,menu.top],menu.bottom>foot.top+1&&'the menu is over the bottom buttons',card.bottom>menu.top+1&&card.left<menu.right-1&&'the account is over the menu',card.left<document.querySelector('.hbrand h1').getBoundingClientRect().right&&card.top<brand.bottom-1&&'the account is over the title'].filter(Boolean)
     }))
     for(const s of ['#hrace','[data-view=find]','[data-view=create]','[data-view=code]']){
       await page.evaluate(s=>document.querySelector('#hmenu '+s+',#hmenu>'+s).click(),s);await page.waitForTimeout(420)
       add(s+' '+width,await problems(page,'#hpanel'))
       await page.click('#hback')
     }
   }
   await page.close()
 }
 // A menu that was closed must not stay in memory.
 async function memory(){
   const page=await open('/?room=menus-kept-'+Date.now()),cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable')
   const nodes=async()=>{
     for(let i=0;i<2;i++)await cdp.send('HeapProfiler.collectGarbage')
     return (await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='Nodes').value
   }
   await page.evaluate(()=>open_('settings'));const before=await nodes()
   await page.evaluate(()=>{for(let i=0;i<20;i++)open_(i%2?'settings':'drive')})
   const kept=await nodes()-before;assert.ok(kept<150,kept+' parts of closed menus are still in memory')
   await page.close()
 }
 try{await Promise.all([room(),home()]);await memory();assert.deepEqual(errors,[]);assert.deepEqual(wrong,[]);console.log('Menus on every screen, text size, TV remote and home settings passed')}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
