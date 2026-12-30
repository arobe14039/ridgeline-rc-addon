import test from 'node:test'
import assert from 'node:assert/strict'
import {kindOf,suggest,isTight,createGovernor,createSentinel,below} from '../ridgeline/app/device.js'
const agents={
 iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
 ipad:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
 pixel:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
 galaxyTab:'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
 windows:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
 samsungTv:'Mozilla/5.0 (SMART-TV; LINUX; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/7.0 TV Safari/537.36',
 lgTv:'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.128 Safari/537.36 WebAppManager',
 fireTv:'Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120 Safari/537.36',
 googleTv:'Mozilla/5.0 (Linux; Android 12; BRAVIA 4K UR3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
}
test('devices are told apart',()=>{
 const kind=(name,more={})=>kindOf({agent:agents[name],...more})
 assert.equal(kind('iphone',{touchPoints:5}),'phone')
 assert.equal(kind('ipad',{touchPoints:5}),'tablet')
 assert.equal(kind('ipad',{touchPoints:0}),'computer','a Mac')
 assert.equal(kind('pixel',{mobile:true,short:412}),'phone')
 assert.equal(kind('galaxyTab',{short:800}),'tablet')
 assert.equal(kind('windows',{touchPoints:10}),'computer','a touch laptop')
 for(const name of ['samsungTv','lgTv','fireTv','googleTv'])assert.equal(kind(name),'tv',name)
})
test('each device starts on a level it can hold',()=>{
 const on=(name,more)=>suggest({agent:agents[name],...more})
 const nvidia='ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)',uhd='ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)'
 assert.equal(on('windows',{gpu:nvidia,memory:8,cores:12}),'high')
 assert.equal(on('windows',{gpu:uhd,memory:8,cores:8}),'medium')
 assert.equal(on('windows',{gpu:'ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics Direct3D11, D3D11)',memory:8,cores:12}),'high')
 assert.equal(on('windows',{gpu:'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)',memory:8,cores:8}),'low')
 assert.equal(on('windows',{gpu:uhd,memory:2,cores:2}),'low')
 assert.equal(on('windows',{}),'low','nothing known')
 assert.equal(on('ipad',{touchPoints:5,gpu:'Apple GPU',memory:8,cores:8}),'medium')
 assert.equal(on('ipad',{touchPoints:0,gpu:'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)',memory:8,cores:8}),'high')
 assert.equal(on('iphone',{touchPoints:5,gpu:'Apple GPU',memory:8,cores:4}),'medium')
 assert.equal(on('pixel',{gpu:'ANGLE (ARM, Mali-G715, OpenGL ES 3.2)',memory:8,cores:8}),'medium')
 assert.equal(on('pixel',{gpu:'Adreno (TM) 740',memory:8,cores:8}),'medium')
 assert.equal(on('pixel',{gpu:'Adreno (TM) 506',memory:4,cores:8}),'low')
 assert.equal(on('pixel',{gpu:'Mali-G52',memory:4,cores:8}),'low')
 assert.equal(on('samsungTv',{gpu:'Mali-G57',cores:4}),'low')
 assert.ok(isTight({agent:agents.ipad,touchPoints:5})&&isTight({agent:agents.windows,memory:4})&&!isTight({agent:agents.windows,memory:8,cores:8,gpu:nvidia})&&isTight({agent:agents.windows}))
 assert.equal(below('ultra'),'high');assert.equal(below('low'),'low')
})
// A device whose frame rate depends on the resolution, up to a limit.
function drive(governor,fps,windows=20,floor=.625){
 const log=[]
 for(let i=0;i<windows;i++)log.push({...governor.sample(fps(governor.scale),floor),scale:governor.scale})
 return log
}
test('resolution follows the graphics chip without going back and forth',()=>{
 const log=drive(createGovernor(),scale=>Math.min(60,33/scale**2),40)
 assert.ok(log.at(-1).scale<1&&log.at(-1).scale>=.625)
 assert.ok(log.filter(l=>l.changed).length<=7,'settles')
 assert.ok(!log.some(l=>l.strained))
 assert.ok(drive(createGovernor(),()=>60).every(l=>l.scale===1))
})
test('full resolution comes back after a slow moment',()=>{
 const governor=createGovernor()
 drive(governor,()=>25,1);assert.equal(governor.scale,.875)
 drive(governor,()=>60,8);assert.equal(governor.scale,1)
})
test('a display held at 30 FPS keeps its full resolution and level',()=>{
 const log=drive(createGovernor(),()=>30,40)
 assert.equal(log.at(-1).scale,1)
 assert.ok(!log.some(l=>l.strained))
})
test('a device that stays too slow is told so, whatever limits it',()=>{
 const busy=drive(createGovernor(),()=>19)
 assert.ok(busy.some(l=>l.strained),'processor');assert.equal(busy.at(-1).scale,1,'fewer pixels were no help')
 const weak=drive(createGovernor(),scale=>9/scale**2)
 assert.ok(weak.some(l=>l.strained),'graphics chip')
 assert.ok(!drive(createGovernor(),()=>19,3).some(l=>l.strained),'one bad moment is not enough')
 assert.ok(drive(createGovernor(),()=>19,8,0).every(l=>l.scale===1),'a benchmark is never scaled')
})
test('views that wait for the processor keep their resolution, and get a lower level',()=>{
 const governor=createGovernor()
 assert.deepEqual([19,19,19].map(fps=>governor.sample(fps,.625,true)),[false,false,true].map(strained=>({changed:false,strained})))
 for(let i=0;i<9;i++)assert.equal(governor.sample(55,.625,true).strained,false)
 // Lowered while the graphics chip was the limit: comes back.
 for(let i=0;i<2;i++)governor.sample(30-i,.625);assert.ok(governor.scale<1)
 for(let i=0;i<30;i++)governor.sample(35,.625,true);assert.equal(governor.scale,1)
})
test('a page that was killed is noticed once',()=>{
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
 let time=1e6
 const open=()=>createSentinel(store,()=>time)
 const first=open();assert.equal(first.crashed,false);first.mark('high')
 time+=5000
 const second=open();assert.equal(second.crashed,true);assert.equal(second.level,'high')
 second.mark('medium');second.clear()
 assert.equal(open().crashed,false,'left properly')
 open().mark('high',true);assert.equal(open().split,true,'with several players on it');open().mark('high');assert.equal(open().split,false)
 open().mark('high');time+=3600e3
 assert.equal(open().crashed,false,'long ago')
 assert.equal(createSentinel({getItem(){throw 1},setItem(){throw 1},removeItem(){throw 1}}).crashed,false,'storage is blocked')
})

test('Auto uses Low and limits caching on Xbox or incomplete hardware reports',()=>{
 const desktop={agent:agents.windows,gpu:'NVIDIA GeForce RTX 3060',cores:12,memory:8}
 for(const change of [{agent:'Mozilla/5.0 (Windows NT 10.0; Xbox; Xbox One) Edg/120'},
   {gpu:undefined},{gpu:''},{gpu:'WebKit WebGL'},{gpu:'Unknown GPU',memory:4},
   {memory:undefined},{memory:NaN},{memory:0},{cores:undefined},{cores:0},
   {agent:agents.pixel,gpu:''},{agent:agents.ipad,touchPoints:5,memory:undefined}]){
   const device={...desktop,...change}
   assert.equal(suggest(device),'low')
   assert.ok(isTight(device))
 }
})
