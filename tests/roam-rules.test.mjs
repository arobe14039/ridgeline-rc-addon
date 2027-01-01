// The rules of free roam's small games, party and invitations: node tests/roam-rules.test.mjs
import assert from 'node:assert/strict'
import * as R from '../ridgeline/app/roamrules.js'
const at=(x,z,nx=0,nz=-1,y=0)=>({x,y,z,nx,nz}),seats=(...l)=>Array.from({length:R.SEATS},(_,i)=>l[i]??null)
const run=(g,drivers,time,dt=1/30,extra)=>{const news=[];for(let t=0;t<time&&g.step(typeof drivers==='function'?drivers(t):drivers,dt,extra);t+=dt)news.push(...g.news);return news}
const middle={x:0,y:0,z:0}
{ // Butter: a bump hands it over once, both cannot swap it at once, the winner has more points.
 const g=R.createGame('butter',seats(at(0,0),at(30,0)),{middle,dice:0});assert.equal(g.holder,0)
 run(g,seats(at(0,0),at(30,0)),R.COUNT_IN+5);assert.equal(g.stage,'on');assert.ok(g.points[0]>=4&&!g.points[1])
 const news=[];for(let k=0;k<42;k++){g.step(seats(at(0,0),at(30-k*.7,0)),1/30);news.push(...g.news)}
 assert.deepEqual(news.filter(n=>n==='taken'),['taken']);assert.equal(g.holder,1)
 // Teleporting away does not save it: it goes to the nearest.
 g.step(seats(at(0,0),at(200,0)),1/30);assert.equal(g.holder,0)
}
{ // Alone it goes from dish to dish and gets time for each.
 const g=R.createGame('butter',seats(at(0,0)),{middle:{x:20,y:0,z:0}});g.next({x:20,y:0,z:0})
 run(g,seats(at(0,0)),R.COUNT_IN+1);run(g,t=>seats(at(t*10,0)),2.2);assert.equal(g.points[0],1);assert.ok(g.wants&&g.left>30)
}
{ // Spill: six on board, a bump spills three, all away ends it early and pays the seconds alone.
 const spots=Array.from({length:12},(_,i)=>({x:20+i,y:0,z:0})),g=R.createGame('spill',seats(at(0,-20)),{middle,spots})
 run(g,seats(at(0,-20)),R.COUNT_IN+.1);const drive=(a,b)=>run(g,t=>seats(at(a+(b-a)*Math.min(1,t/2),0)),2)
 run(g,t=>seats(at(0,-20+10*t)),2);drive(0,32);assert.equal(g.purse[0],6);drive(32,0);assert.equal(g.points[0],6);drive(0,32);drive(32,0);assert.equal(g.stage,'over');assert.ok(g.points[0]>12)
 assert.equal(R.createGame('spill',seats(at(0,0)),{middle,spots:[]}),null)
 const h=R.createGame('spill',seats(at(20,0),at(60,0)),{middle,spots});run(h,seats(at(20,0),at(60,0)),R.COUNT_IN+.2);assert.ok(h.purse[0]>=3)
 const had=h.purse[0];run(h,t=>seats(at(20,0),at(60-20*t,0)),2);assert.ok(h.purse[0]<=had-1)
}
{ // Jam: passing it on, all jammed begins anew.
 const g=R.createGame('jam',seats(at(0,0),at(20,0)),{middle,dice:0});run(g,seats(at(0,0),at(20,0)),R.COUNT_IN+3)
 assert.ok(g.points[1]>=2&&!g.points[0]);run(g,t=>seats(at(0,0),at(Math.max(1.8,20-10*t),0)),2);assert.equal(g.points[0],R.CATCH);assert.deepEqual(g.purse.slice(0,2),[0,1])
}
{ // Hide and seek: found by sight, then the found one seeks.
 const g=R.createGame('hide',seats(at(0,0),at(0,-40),at(40,0)),{middle,dice:0}),spots=seats(at(0,0),at(0,-40),at(40,0))
 run(g,spots,R.COUNT_IN+R.TIME.hide+5);assert.equal(g.gone,1);assert.ok(g.points[1]>=4)
 run(g,t=>seats(at(0,-14*t),at(0,-40),at(40,0)),2.4,1/30,{sees:()=>false});assert.equal(g.purse[1],0)
 run(g,seats(at(0,-34),at(0,-40),at(40,0)),1);assert.equal(g.purse[1],1);assert.equal(g.points[0],R.FIND)
 run(g,seats(at(0,-34),at(0,-40),at(40,0)),R.HUNT);assert.equal(g.gone,2);assert.ok(g.points[2]>=R.UNSEEN&&g.purse[1]&&!g.purse[0])
}
{ // Bowl: out is out, last one in gets most, a new round.
 const g=R.createGame('bowl',seats(at(5,0),at(-5,0),at(0,5)),{middle});run(g,seats(at(5,0),at(-5,0),at(0,5)),R.COUNT_IN+3)
 run(g,t=>seats(at(5,0),at(-5-4*t,0),at(0,5)),1.5);run(g,t=>seats(at(5+4*t,0),at(-11,0),at(0,5)),1.5);assert.deepEqual(g.points.slice(0,3),[1,0,3]);run(g,seats(at(5,0),at(-5,0),at(0,5)),3.2);assert.equal(g.gone,2);assert.equal(g.purse[0],0)
}
{ // Order Up!: every order can be filled, and brings time.
 const g=R.createGame('order',seats(at(0,0)),{middle,dice:5});let on=0;run(g,seats(at(0,0)),R.COUNT_IN+.1,1/30,{plate:0,on})
 for(let n=0;n<14;n++){let flip=0;for(let f=1;f<32;f++)if(R.sum(on^f)===g.want){flip=f;break}assert.ok(flip,'order '+g.want);on^=flip;run(g,seats(at(0,0)),1.2,1/30,{plate:R.sum(on),on});assert.equal(g.filled,n+1)}
}
{ // Party: four votes, no game twice while there are others, equal points share, the last game counts double.
 for(let dice=0;dice<60;dice++){const p=R.createParty([0,1,2],['butter','spill','jam','hide','top','bowl']),seen=[]
  while(p.next(dice*7919+13)){assert.notEqual(p.pick[0],p.pick[1]);assert.ok(p.pick.every(k=>!seen.includes(k)));p.vote(0,0);p.vote(1,0);p.vote(2,1);let t=0;while(!p.count(.1,[0,1,2],dice))t+=.1;assert.ok(t<3.6);assert.equal(p.chosen,p.pick[0]);seen.push(p.chosen);const k=p.chosen;p.pick=null;p.award(k,[9,9,0],[0,1,2])}
  assert.equal(seen.length,4);assert.deepEqual(p.sum.slice(0,3),[25,25,5])}
}
{ // Invitations.
 const v=R.createInvite('party',1,[1,2,3]);v.answer(2,true);assert.equal(v.stage,'asking');v.answer(3,false);assert.equal(v.stage,'set');assert.deepEqual(v.yes(),[1,2])
 let begun=false;for(let t=0;t<3;t+=.1)begun=v.step(()=>true,.1)||begun;assert.ok(begun)
 const alone=R.createInvite('spill',4,[4]);assert.equal(alone.stage,'set')
 const off=R.createInvite('jam',1,[1,2]);off.answer(1,false);assert.equal(off.stage,'off')
 const late=R.createInvite('jam',1,[1,2]);for(let t=0;t<R.ASK+.5;t+=.1)late.step(()=>true,.1);assert.equal(late.stage,'set');assert.deepEqual(late.yes(),[1])
}
console.log('roam rules: all fine')
{ // Pantry Raid: teams by lot, take one, bring it home, a bump sends it back, and the empty team gets somebody.
 const [M,C]=R.MATS,start=seats(at(M.x,M.z+9,0,-1,-28),at(C.x,C.z+9,0,-1,-28),at(200,-120,0,-1,-28),at(210,-120,0,-1,-28))
 const g=R.createGame('raid',start,{middle,dice:5});assert.equal(g.in.filter((x,i)=>x&&g.gone>>i&1).length,2);assert.deepEqual(g.points.slice(0,4),[6,6,6,6])
 const pos=start.map(d=>d&&{...d}),mint=[0,1,2,3].filter(i=>!(g.gone>>i&1)),cherry=[0,1,2,3].filter(i=>g.gone>>i&1)
 const go=(i,x,z)=>{const d=pos[i],n=Math.ceil(Math.hypot(x-d.x,z-d.z)/1.5)+1,x0=d.x,z0=d.z,news=[];for(let k=1;k<=n;k++){pos[i]={...d,x:x0+(x-x0)*k/n,z:z0+(z-z0)*k/n};g.step(pos,1/30);news.push(...g.news)}return news}
 const park=(i,x,z)=>{pos[i]={...pos[i],x,z};g.step(pos,1/30)};mint.forEach((i,k)=>park(i,M.x-20-8*k,M.z+20));cherry.forEach((i,k)=>park(i,C.x+20+8*k,C.z-20))
 for(let t=0;t<R.COUNT_IN+.2;t+=1/30)g.step(pos,1/30);assert.equal(g.stage,'on')
 const [thief]=mint,[guard]=cherry;assert.ok(go(thief,C.x,C.z).includes('taken'));assert.equal(g.purse[thief],1);assert.equal(g.points[guard],5)
 go(thief,300,-140);assert.ok(go(thief,M.x,M.z).includes('banked'));assert.equal(g.points[thief],7)
 go(thief,C.x,C.z);go(thief,C.x-40,C.z);assert.equal(g.purse[thief],1);assert.ok(go(guard,C.x-38,C.z).includes('spilt'));assert.equal(g.purse[thief],0);assert.equal(g.points[guard],5)
 for(const i of cherry)pos[i]=null;for(let t=0;t<4;t+=1/30)g.step(pos,1/30);assert.equal(new Set(mint.map(i=>g.gone>>i&1)).size,2)
}
{ // Its drivers: two teams of them on the flat way, steal, and guard what they have.
 const {wish,along,laneAt,route}=await import('../ridgeline/app/roamrivals.js')
 assert.ok(Math.abs(along(laneAt(40))-40)<1e-6);assert.ok(Math.hypot(route(R.MATS[0],R.MATS[1]).x-laneAt(9).x,route(R.MATS[0],R.MATS[1]).z-laneAt(9).z)<1e-6)
 const pos=seats(...R.MATS.flatMap(m=>[at(m.x+7,m.z,0,-1,-28),at(m.x-7,m.z,0,-1,-28)])),g=R.createGame('raid',pos,{middle,dice:3});let stolen=0,saved=0
 for(let t=0;t<125&&g.stage!=='over';t+=1/30){
   const all=[0,1,2,3].map(i=>({id:i,x:pos[i].x,z:pos[i].z,h:0,purse:g.purse[i],side:g.gone>>i&1,bot:true}))
   if(g.stage==='on')all.forEach((d,i)=>{const w=wish(g,all,i);if(!w.go)return;const x=w.to.x-d.x,z=w.to.z-d.z,l=Math.hypot(x,z)||1,v=Math.min(l,(9+i)/30);pos[i]={...pos[i],x:d.x+x/l*v,z:d.z+z/l*v,nx:x/l,nz:z/l}})
   g.step(pos,1/30);for(const n of g.news){stolen+=n==='taken';saved+=n==='spilt'}
 }
 assert.ok(stolen>=6&&saved>=3,'stolen '+stolen+', saved '+saved)
}
{ // A bump goes by the real size of both: the side of a wide truck reaches farther than that of the dirt bike, and somebody from another browser is given more.
 const one=(x,o)=>({x,y:0,z:0,nx:0,nz:-1,by:1,...o}),truck={long:1.7,wide:1.1},bike={long:1,wide:.3}
 assert.ok(R.touch(one(0,truck),one(2.5,truck)));assert.ok(!R.touch(one(0,bike),one(2.5,bike)));assert.ok(R.touch(one(0,bike),one(.9,bike)))
 assert.ok(!R.touch(one(0,truck),one(3,truck)));assert.ok(R.touch(one(0,truck),one(3,{...truck,by:2})));assert.ok(!R.touch(one(0,truck),{...one(0,truck),z:4}));assert.ok(R.touch(one(0,truck),{...one(0,truck),z:3.7}))
}
