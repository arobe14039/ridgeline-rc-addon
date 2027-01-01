// The Crumb Bowl: goals, first to five, and the ball back in the middle; the ball stays between the boards.
import assert from 'node:assert/strict'
import {createScore,createBowl,ball,floorAt,PITCH,DOME,holdUnder,words} from '../ridgeline/app/roambowl.js'
import {kitchenWorld} from '../ridgeline/app/room.js'
const run=(s,p,near,sec)=>{const l=[];for(let t=0;t<sec;t+=.05){const w=s.step(p,near,.05);if(w)l.push(w)}return l},mid=[ball.x,ball.y,ball.z],east=[PITCH.x+PITCH.long+2.5,ball.y,PITCH.z],west=[PITCH.x-PITCH.long-2.5,ball.y,PITCH.z]
{const s=createScore();assert.deepEqual(run(s,mid,true,5),[]);assert.deepEqual(run(s,east,true,2),['goal']);assert.deepEqual(s.goals,[1,0]);assert.deepEqual(run(s,mid,true,2),['home'])
 assert.equal(words(s.goals,false),'Goal! Red 1 : 0 Blue')
 for(let i=0;i<4;i++){run(s,west,true,2);run(s,mid,true,2)}
 assert.deepEqual(run(s,west,true,1),['win']);assert.equal(words(s.goals,true),'Blue wins 5 : 1!');assert.deepEqual(run(s,mid,true,6),['home']);assert.deepEqual(s.goals,[0,0])
 assert.deepEqual(run(s,[PITCH.x,ball.y,PITCH.z+22],true,3.5),['home'])
 run(s,east,true,1);run(s,mid,false,61);assert.deepEqual(s.goals,[0,0])}
assert.equal(floorAt(PITCH.x,PITCH.z),PITCH.y)
{// Pushed hard at the north boards, it comes back.
 const a=Array(60).fill(0);a[1]=PITCH.x;a[2]=PITCH.z+14;a[7]=-27.3;a[11]=1;const s={state:a},news=[],b=createBowl({who:()=>[s],cars:()=>[],news:w=>news.push(w),world:()=>kitchenWorld('bowl'),clock:()=>0})
 b.tick(1/60);for(let i=0;i<300&&!b.real;i++)await new Promise(r=>setTimeout(r,20));assert.ok(b.real)
 for(let i=0;i<20;i++){b.push(0,0,-400);b.tick(1/60)}
 let far=0;for(let i=0;i<240;i++){b.tick(1/60);far=Math.max(far,Math.abs(b.row[2]-PITCH.z))}
 assert.ok(far>6&&far<PITCH.wide,'went '+far)
 // Thrown up in many directions as hard as no car can, it stays under the dome and comes down again.
 for(let n=0;n<12;n++){const w=n*.52;for(let i=0;i<8;i++){b.push(1500*Math.cos(w),900,1500*Math.sin(w));b.tick(1/60)}
  for(let i=0;i<150;i++){b.tick(1/60);const [x,y,z]=b.row;assert.ok(Math.abs(x-PITCH.x)<PITCH.long+PITCH.deep+.3&&Math.abs(z-PITCH.z)<PITCH.wide&&y<PITCH.y+DOME.top,'out at '+[x,y,z])}}
 b.dispose()}
{// A car thrown at the dome from inside stays in, whichever way it lies; one that drops onto it from above falls in; one in the gate drives out; a plane feels nothing.
 const car=(x,y,z,vx,vy,vz,q={x:0,y:0,z:0,w:1},body='truck')=>({p:{x:PITCH.x+x,y:PITCH.y+y,z:PITCH.z+z},v:{x:vx,y:vy,z:vz},q,model:{body}}),box={w:1,front:2,rear:2,low:-.6,high:1.1}
 const fly=(c,sec,g=9.81)=>{let hard=0;for(let t=0;t<sec;t+=1/180){c.v.y-=g/180;for(const k of 'xyz')c.p[k]+=c.v[k]/180;if(c.p.y<PITCH.y+8.5&&c.v.y<0){c.p.y=PITCH.y+8.5;c.v.y=0}hard=Math.max(hard,holdUnder(c,box));assert.ok([c.p.x,c.p.y,c.p.z,c.v.x].every(Number.isFinite))}return hard},is=c=>Math.abs(c.p.x-PITCH.x)<PITCH.long&&Math.abs(c.p.z-PITCH.z)<PITCH.wide&&c.p.y<PITCH.y+DOME.top
 for(let n=0;n<40;n++){const w=n*.7,a=n*.4,c=car(0,8.7,0,34*Math.cos(w),n%5*5,34*Math.sin(w),{x:Math.sin(a)*.6,y:Math.sin(a)*.8,z:0,w:Math.cos(a)});const hard=fly(c,3);assert.ok(is(c),n+' got out to '+Object.values(c.p));assert.ok(hard>5)}
 {const c=car(5,30,3,0,0,0);fly(c,3);assert.ok(is(c));c.v.x=40;fly(c,2);assert.ok(is(c))}
 {const c=car(-PITCH.long+8,3,12.5,-15,0,0);for(let t=0;t<1.5;t+=1/180){c.p.x+=c.v.x/180;holdUnder(c,box)}assert.ok(c.p.x<PITCH.x-PITCH.long-8,'held in the gate')}
 {const c=car(PITCH.long-6,1,1,28,0,0);for(let t=0;t<1;t+=1/180){c.p.x+=c.v.x/180;holdUnder(c,box)}assert.ok(c.p.x>PITCH.x+PITCH.long&&c.p.x<PITCH.x+PITCH.long+PITCH.deep-1,'through the strings')}
 {const c=car(0,8,0,0,20,0,undefined,'plane');assert.equal(fly(c,1,0),0);assert.ok(c.p.y>PITCH.y+20)}}
console.log('roam bowl: all fine');process.exit()
