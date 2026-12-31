const fs=require('fs'),path=require('path'),Module=require('module')
const K=process.env.UNREAL+'/scripts/kitchen/export',APP=process.argv[2]??'/tmp/proto/app'
let src=fs.readFileSync(K+'/lib.cjs','utf8').replace(/^const note=.*$/m,"const note=()=>''").replaceAll('m.userData.ue.push({kind:\\"glazed\\"});','').replaceAll('m.userData.ue.push({kind:"glazed"});','').replace(/^const PAINT=.*$/m,"const PAINT=['function paint(w,h,draw){','function paint(w,h,draw){']")
const m=new Module(K+'/lib.cjs');m.filename=K+'/lib.cjs';m.paths=['/opt/node22/lib/node_modules',...Module._nodeModulePaths(K)];m._compile(src,K+'/lib.cjs')
const skip=new Set(['scans.js','life.js'])
for(const [f,c] of Object.entries(m.exports.edits)){if(skip.has(f))continue;const p=APP+'/'+f;try{let t=fs.readFileSync(p,'utf8');if(f==='kitchen.js')t=t.replace('lamps:dinnerLamps,run:RAMP?cardRun:null}','lamps:dinnerLamps}')
const n=c(t);fs.writeFileSync(p,n);console.log(f,t.length,n.length)}catch(e){console.log('FAIL',f,e.message.slice(0,200))}}

const name=f=>f==='drifts.mjs'?'driftmap.js':f.replace(/\.mjs$/,'.js')
const fix=t=>t.replace(/(from |import\()'\.\/([\w-]+\.mjs)'/g,(m,a,f)=>a+"'./"+name(f)+"'")
const added=[]
for(const f of fs.readdirSync(K+'/room'))if(/\.m?js$/.test(f)){fs.writeFileSync(APP+'/'+name(f),fix(fs.readFileSync(K+'/room/'+f,'utf8')));if(name(f)!=='kitchenroom.js')added.push(name(f))}
for(const f of Object.keys(m.exports.edits)){const p=APP+'/'+f;fs.writeFileSync(p,fix(fs.readFileSync(p,'utf8')))}
const s=APP+'/server.cjs';fs.writeFileSync(s,fs.readFileSync(s,'utf8').replace("const files=[","const files=["+added.map(f=>`'${f}'`).join()+","))


{const p=APP+'/roomkit.js';fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace('uniform float time;uniform sampler2D noise','#define Dusk 0.\nuniform float time;uniform sampler2D noise'))}
