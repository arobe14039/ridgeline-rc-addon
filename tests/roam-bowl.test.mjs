// The Crumb Bowl: goals, first to five, and the ball back in the middle; the ball stays between the boards.
import assert from 'node:assert/strict'
import {createScore,createBowl,ball,floorAt,PITCH,words} from '../ridgeline/app/roambowl.js'
import {kitchenWorld} from '../ridgeline/app/room.js'
const run=(s,p,near,sec)=>{const l=[];for(let t=0;t<sec;t+=.05){const w=s.step(p,near,.05);if(w)l.push(w)}return l},mid=[ball.x,ball.y,ball.z],east=[PITCH.x+31,ball.y,PITCH.z],west=[PITCH.x-31,ball.y,PITCH.z]
{const s=createScore();assert.deepEqual(run(s,mid,true,5),[]);assert.deepEqual(run(s,east,true,2),['goal']);assert.deepEqual(s.goals,[1,0]);assert.deepEqual(run(s,mid,true,2),['home'])
 assert.equal(words(s.goals,false),'Goal! Red 1 : 0 Blue')
 for(let i=0;i<4;i++){run(s,west,true,2);run(s,mid,true,2)}
 assert.deepEqual(run(s,west,true,1),['win']);assert.equal(words(s.goals,true),'Blue wins 5 : 1!');assert.deepEqual(run(s,mid,true,6),['home']);assert.deepEqual(s.goals,[0,0])
 assert.deepEqual(run(s,[PITCH.x,ball.y,PITCH.z+20],true,3.5),['home'])
 run(s,east,true,1);run(s,mid,false,61);assert.deepEqual(s.goals,[0,0])}
assert.equal(floorAt(PITCH.x,PITCH.z),PITCH.y)
{// Pushed hard at the north boards, it comes back.
 const a=Array(60).fill(0);a[1]=PITCH.x;a[2]=PITCH.z+10;a[7]=-27.3;a[11]=1;const s={state:a},news=[],b=createBowl({who:()=>[s],cars:()=>[],news:w=>news.push(w),world:()=>kitchenWorld('bowl'),clock:()=>0})
 b.tick(1/60);for(let i=0;i<300&&!b.real;i++)await new Promise(r=>setTimeout(r,20));assert.ok(b.real)
 for(let i=0;i<20;i++){b.push(0,0,-200);b.tick(1/60)}
 let far=0;for(let i=0;i<240;i++){b.tick(1/60);far=Math.max(far,Math.abs(b.row[2]-PITCH.z))}
 assert.ok(far>6&&far<PITCH.wide,'went '+far);b.dispose()}
console.log('roam bowl: all fine');process.exit()
