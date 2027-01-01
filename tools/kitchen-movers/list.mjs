// What pack.mjs packs, and where it stands. Models come from the Unreal version's export/ folder.
import fs from 'node:fs'
import {loose,ours} from './loose.mjs'
const M='kitchen/movers/',H='kitchen/hightrain/',SMALL=[.008,.03,.1],FOLK=[.012,.04,.13],BIG=[.02,.06,.2]
const whole=(name,file=M+name,errors=SMALL,hue=2)=>({name,errors,hue,files:[{file}]})
const LIMBS=['','_head','_left','_right']
// A person: body, head, left arm, right arm. `at`: where the last three hang, if their models do not know.
const folk=(name,limbs=LIMBS,{from=M,at=[[0,name==='egg0'?0:2.16,0]],errors=FOLK}={})=>({name,errors,files:limbs.map(l=>({file:from+name+l,part:LIMBS.indexOf(l),shift:at[LIMBS.indexOf(l)-1]}))})
const CARS=['engine','tender','popcorn','cocoa','cakes','fruit','dining','pit','van']
// A part of a course that moves. `solid`: the first file is what a car meets, as heights on a grid; the rest is only drawn.
const C='kitchen-chill/parts/',part=(name,from=C,more={})=>({name,errors:[.012,.05,.15],files:[{file:from+name}],solid:.15,...more}),dressed=(name,more)=>part(name,C,{files:[{file:C+name},{file:C+name+'_drawn'}],...more})
const PARTS=[...[0,1,2,3,4,5,6].map(i=>dressed('chocolate'+i)),dressed('celery'),part('sausage0'),dressed('fish',{solid:.2}),...[0,1,2,3,4,5].map(i=>dressed('salami'+i)),...[0,1,2,3].map(i=>dressed('eggs'+i)),dressed('ice0'),dressed('jelly',{solid:.2}),
 ...['netcheese','cherry0','cherry1'].map(n=>dressed(n,{solid:0})),part('fan',C,{solid:0}),part('susan',M,{solid:.2,errors:[.008,.025,.08],hue:30,lock:true}),part('mix_in',M),part('mix_out',M),part('seesaw',M),
 // The Scrub-a-Dub's brushes and roller, the gloves that keep the Crumb Bowl's goals, the Biscuit Ball's floor, the pantry's carousel up to `cut`.
 part('scrub_brush',M),part('scrub_roll',M),part('keeper_red',M),part('keeper_blue',M),part('ball_disc',M,{files:[{file:'kitchen-pantry/life/life_ball_disc'}],solid:.25,hue:30}),part('larder_carousel',M,{files:[{file:'kitchen-pantry/life/life_carousel'}],errors:[.02,.06,.18],solid:.2,cut:6}),
 ...['tray_board','tray_masher','tray_pin0'].map(n=>part(n,M)),...['tray_whisk','tray_egg','tray_ladle'].map(n=>part(n,M,{solid:0}))]
// The campsite under the table, and the mouse's den under the floor.
const L='kitchen-tunnel/life/life_',D='kitchen-mousehole/life/life_'
const PLACES=[...[0,1,2].map(i=>part('boat'+i,L)),part('toytrain',L,{files:[{file:L+'train'}],errors:[.02,.05,.15]}),...['flame0','flame1','spark','pinwheel'].map(n=>whole(n,L+n,[.004,.02,.08])),
 whole('mouse_star',D+'mouse_star',[.03,.07,.18]),whole('mirrorball',D+'mirrorball',[.03,.07,.15]),...[0,1,2].map(i=>whole('wax'+i,D+'wax'+i,[.02,.05,.15]))]
// The pantry behind the red door.
const PN='kitchen-pantry/life/life_',LARDER=[...['waltz0','waltz1','waltz2','waltz3','bride','band0','band1','band2','band3'].map(n=>whole(n,PN+n,[.012,.04,.13])),...['ride_horse','ride_duck','ride_bunny','ride_whale'].map(n=>whole('larder_'+n,PN+n,[.02,.06,.18])),...[0,1,2].map(i=>whole('herbs'+i,PN+'herbs'+i,[.02,.05,.15])),...['hour','minute','ladle'].map(n=>whole('clock_'+n,PN+'clock_'+n))]
// What lies loose: the finest shape is seen from close by only, a ball of wool is a hundred thousand triangles in the original.
const LOOSE=ours(loose(process.env.UNREAL)).map(n=>whole('loose_'+n,'kitchen/loose/'+n,/^wool/.test(n)?[.03,.08,.2]:/^floor/.test(n)?[.01,.04,.1]:[.012,.05,.14],/can|cup/.test(n)?14:2))
// The games on the floor (floorgames.js): bubbles, the xylophone's bars, toadstools with their timer, the clockwork mouse.
const GAMES=[whole('pop_full',M+'pop_full',[.012,.03,.07]),whole('pop_flat',M+'pop_flat',[.012,.03,.07]),...Array.from({length:15},(_,i)=>whole('chime_'+String(i).padStart(2,'0'))),part('chime_arm',M,{solid:0}),part('chime_deck',M),
 whole('patch_red',M+'patch_red',[.012,.04,.12]),whole('patch_gold',M+'patch_gold',[.012,.04,.12]),whole('patch_dial',M+'patch_dial',[.012,.04,.12],8),...['body','key','tail','wheel'].map(n=>whole('windup_'+n,M+'windup_'+n,[.01,.035,.11]))]
export const MODELS=[
 ...GAMES,
 ...PARTS,...PLACES,...LARDER,...LOOSE,whole('loose_block','kitchen/loose/plastic_cube',[.008,.03,.09]),
 ...[0,1,2,3,4,5,6,7].map(i=>folk('peg'+i)),folk('angler',['','_head']),folk('egg0'),whole('egg1',M+'egg1',FOLK),whole('egg2',M+'egg2',FOLK),...[0,1,2].map(i=>whole('ginger'+i,M+'ginger'+i,FOLK)),
 ...[0,1,2,3,4].map(i=>folk('fan'+i,[''])),whole('mixer_whisk',M+'mixer_whisk',[.01,.03,.1]),whole('mixer_batter',M+'mixer_batter',[.01,.03,.1]),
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
 // Two who watch the rug stand in the way into the car wash there; here they stand beside it.
 for(const e of room)for(const q of e.at)if(Math.abs(q[0]+84)<.2&&q[2]>58&&q[2]<73)q[0]+=7.5
 const folk=people.flatMap(e=>e.at.map(q=>[name(e),...q.slice(0,6).map(short)])),angler=room.find(e=>name(e)==='angler');folk.push(['angler',...angler.at[0].slice(0,6).map(short)])
 const things=room.filter(e=>e.move!=='cheer'&&!limb.test(name(e))&&name(e)!=='angler').map(e=>({n:name(e).replace('goldfish1','goldfish0'),move:e.move,at:e.at.map(q=>q.map(v=>+v.toFixed(4)))}))
 const {numbers,hulls}=read('kitchen/hightrain')
 const same=n=>n.replace(/^(scrub_brush)_.*$/,'$1').replace('life_','').replace(/^(ice|sausage)\d+$/,'$10').replace('tray_pin1','tray_pin0'),pieces=(f,course)=>read(f).pieces.map(p=>({n:same(p.name),course,move:p.move,at:p.at,axis:p.axis,amp:p.amp,period:p.period,phase:p.phase,...p.depth&&{depth:p.depth,down:p.down,up:p.up,box:p.box},...p.rope&&{rope:p.rope,r:p.r}}))
 const life=f=>read(f+'/life').filter(e=>!/life_peg/.test(e.file)).map(e=>({n:name(e).replace('life_','').replace(/^train$/,'toytrain'),move:e.move,at:e.at.map(q=>q.map(v=>+v.toFixed(4)))})),camp=life('kitchen-tunnel'),larder=life('kitchen-pantry').filter(e=>e.n!=='carousel').map(e=>({...e,n:e.n.replace(/^(ride_)/,'larder_$1')})),rings=/^(boat|train)$/
 const fair=read('kitchen-pantry/life').find(e=>e.move==='carousel')
 const saw=read('kitchen/seesaw').pieces[0]
 return {pieces:[...pieces('kitchen-chill/parts','chill'),...pieces('kitchen/susan','susan'),...pieces('kitchen/mix','bowl'),...pieces('kitchen/drawer','tray'),...pieces('kitchen/scrub','wash'),...pieces('kitchen/keepers','football'),...pieces('kitchen/chimes','chimes'),
  // The wheels run on one flat piece as high as the bars' tops: it is felt, never drawn.
  {n:'chime_deck',course:'chimes',move:'heave',at:read('kitchen/chimes').at,axis:[0,1,0],amp:0,period:1,phase:0,hidden:true},...pieces('kitchen-pantry/ball','ball'),{n:'larder_carousel',course:'fair',move:'spin',at:fair.at[0].slice(0,3),axis:[0,1,0],amp:1,period:2*Math.PI/fair.at[0][6],phase:0},{n:'seesaw',course:'seesaw',move:'tip',at:saw.place,a:saw.a,w:saw.w,d:saw.d,limit:saw.limit,gain:saw.gain,hit:saw.hit}],
 rings:camp.filter(e=>rings.test(e.move)).map(({n,at:[q]})=>({n,course:'camp',move:'ring',at:q.slice(0,3),axis:[0,1,0],amp:0,period:0,rate:q[6],phase:q[5],r:n==='toytrain'?9:5.6})),camp:camp.filter(e=>!rings.test(e.move)),den:life('kitchen-mousehole'),larder,
 joints,folk,rampFolk:crowd(read('kitchen-ramp/life')),tunnelFolk:crowd(read('kitchen-tunnel/life')),larderFolk:crowd(read('kitchen-pantry/life')),things,train:{cars:CARS,...numbers},hulls:Object.fromEntries(Object.entries(hulls).map(([k,l])=>[k,l.map(p=>[0,1,2].flatMap(e=>[Math.min(...p.map(v=>v[e])),Math.max(...p.map(v=>v[e]))]))]))}
}
