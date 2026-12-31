// What pack.mjs packs, and where it stands. Models come from the Unreal version's export/ folder.
import fs from 'node:fs'
const M='kitchen/movers/',H='kitchen/hightrain/',SMALL=[.008,.03,.1],FOLK=[.012,.04,.13],BIG=[.02,.06,.2]
const whole=(name,file=M+name,errors=SMALL)=>({name,errors,files:[{file}]})
const LIMBS=['','_head','_left','_right']
// A person: body, head, left arm, right arm. `at`: where the last three hang, if their models do not know.
const folk=(name,limbs=LIMBS,{from=M,at=[[0,name==='egg0'?0:2.16,0]],errors=FOLK}={})=>({name,errors,files:limbs.map(l=>({file:from+name+l,part:LIMBS.indexOf(l),shift:at[LIMBS.indexOf(l)-1]}))})
const CARS=['engine','tender','popcorn','cocoa','cakes','fruit','dining','pit','van']
export const MODELS=[
 ...[0,1,2,3,4,5,6,7].map(i=>folk('peg'+i)),folk('angler',['','_head']),folk('egg0'),whole('egg1',M+'egg1',FOLK),whole('egg2',M+'egg2',FOLK),...[0,1,2].map(i=>whole('ginger'+i,M+'ginger'+i,FOLK)),
 whole('cat',M+'cat',[.04,.1,.3]),...['cat_ear','cat_ear_still','cat_tail','cat_eye'].map(n=>whole(n,M+n,[.035,.09,.25])),
 whole('mouse',M+'mouse',[.018,.05,.15]),...['bee','pinwheel0','pinwheel1','goldfish0','duck','cuckoo','cuckoo_hour','cuckoo_minute','pendulum','sew_pedal','sew_needle','sew_lever','sew_wheel','sew_reel'].map(n=>whole(n)),
 ...[0,1,2].map(i=>whole('balloon'+i,M+'balloon'+i,BIG)),
 ...CARS.map(n=>whole('train_'+n,H+n,n==='tender'||n==='popcorn'?[.05,.12,.3]:[.018,.05,.16])),
 ...['carousel','axle','driver','couple','main','cross','bell','kernel','flag0','arm','stop','go','mast','portal','bit0','bit1','bit2','bit3'].map(n=>whole('train_'+n,H+n,[.01,.04,.14])),
 whole('train_link',H+'link',[.01,.05,.2]),whole('train_bend',H+'bend',[.01,.05,.2]),
 // The crew: smaller, and their limbs begin at the joint.
 ...[0,1,2].map(i=>folk('crew'+i,LIMBS,{from:H,at:[[0,2.16,0],[-.5,1.86,0],[.5,1.86,0]],errors:[.008,.03,.1]}))]
const short=v=>+v.toFixed(3)
// The stands of a course were built for simpler people. Whoever has a double within 9 metres becomes the one whose own
// double is farthest away, as scripts/kitchen/crowd.py does in the Unreal version.
const SIZE=.82,KINDS=[0,1,2,3,6,7,4,5]
function crowd(list){
 const all=list.flatMap(e=>{const m=/life_peg(\d)$/.exec(e.file);return m?e.at.map(q=>[+m[1],q]):[]}),gap=(k,a)=>Math.min(1e9,...all.filter(o=>o!==a&&o[0]===k).map(o=>Math.hypot(...[0,1,2].map(i=>o[1][i]-a[1][i])))),have=new Set(all.map(a=>a[0]))
 for(const a of all){if(gap(a[0],a)>=9)continue;let best=a[0];for(const k of KINDS)if(have.has(k)&&gap(k,a)>gap(best,a)+.5)best=k;a[0]=best}
 return all.map(([k,q])=>['peg'+k,short(q[0]),short(q[1]),short(q[2]),short(q[3]+Math.PI/2),short(q[4]*SIZE),short(q[5])])
}
export function data(UNREAL){
 const read=f=>JSON.parse(fs.readFileSync(`${UNREAL}/export/${f}.json`)),room=read('kitchen/movers'),name=e=>e.file.split('/')[1]
 const limb=/_(head|left|right)$/,people=room.filter(e=>e.move==='cheer'),joints={}
 for(const e of room){const m=limb.exec(name(e));if(m){const j=joints[name(e).replace(limb,'')]??=[0,0,0];if(m[1]==='head')j[0]=e.at[0][6];else{j[1]=Math.abs(e.at[0][7]);j[2]=e.at[0][6]}}}
 const folk=people.flatMap(e=>e.at.map(q=>[name(e),...q.slice(0,6).map(short)])),angler=room.find(e=>name(e)==='angler');folk.push(['angler',...angler.at[0].slice(0,6).map(short)])
 const things=room.filter(e=>e.move!=='cheer'&&!limb.test(name(e))&&name(e)!=='angler').map(e=>({n:name(e).replace('goldfish1','goldfish0'),move:e.move,at:e.at.map(q=>q.map(v=>+v.toFixed(4)))}))
 const {numbers,hulls}=read('kitchen/hightrain')
 return {joints,folk,rampFolk:crowd(read('kitchen-ramp/life')),tunnelFolk:crowd(read('kitchen-tunnel/life')),things,train:{cars:CARS,...numbers},hulls:Object.fromEntries(Object.entries(hulls).map(([k,l])=>[k,l.map(p=>[0,1,2].flatMap(e=>[Math.min(...p.map(v=>v[e])),Math.max(...p.map(v=>v[e]))]))]))}
}
