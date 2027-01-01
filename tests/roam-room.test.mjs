// The free roam games in one room of the server: a game of two, a party against the computer, votes and the podium.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRoam} from '../ridgeline/app/roamroom.js'
import {vehicles} from '../ridgeline/app/models.js'
const truck=vehicles.findIndex(m=>m.id==='tall-order')
const state=(id,x,z)=>{const s=Array(55).fill(0);s[0]=id;s[1]=x;s[2]=z;s[7]=.6;s[11]=1;s[18]=truck;return s}
function setup(n){
 const drivers=new Set,room={drivers,race:false,revision:3},roam=createRoam(room,{hire:()=>++setup.id});room.roam=roam
 const list=Array.from({length:n},(_,i)=>{const s={id:i+1,state:state(i+1,i*4,0),lastUpdate:Date.now(),party:null};drivers.add(s);return s})
 const run=(sec,each)=>{let out=[];for(let i=0;i<sec*30;i++){for(const s of list)s.lastUpdate=Date.now();roam.tick(1/30);const t=roam.text();if(t){const m=JSON.parse(t);assert.equal(m.revision,3);out.push(m.roam);each?.(m.roam)}}return out}
 return {roam,room,list,run,view:()=>JSON.parse(roam.hello()).roam}
}
setup.id=100
const spots=Array.from({length:12},(_,i)=>[10*Math.cos(i*.52),0,10*Math.sin(i*.52)])
test('Two play Spill!, and a third who says no stays out',()=>{
 const {roam,list,run,view}=setup(3)
 roam.message(list[0],{do:'offer',what:'spill',middle:[0,0,0],spots})
 assert.equal(view().invite.said.length,3)
 roam.message(list[1],{do:'answer',round:view().round,yes:true})
 roam.message(list[2],{do:'answer',round:view().round,yes:false})
 run(6);assert.equal(view().game.kind,'spill');assert.deepEqual(view().game.rows.map(r=>r[0]),[1,2])
 run(6);assert.equal(view().game.stage,'on')
 list[1].state[1]=0;list[1].state[2]=-9;for(const x of [4,7,10,6,3,0]){list[0].state[1]=x;run(.1)}
 assert.equal(view().game.rows[0][1],1,'the candy counts on the doily')
 run(200);assert.equal(view().game,undefined);assert.equal(roam.busy,false)
})
test('A party alone fills up with computer drivers, votes and ends on the podium',()=>{
 const {roam,list,run,view}=setup(1),me=list[0],kinds=new Set
 roam.message(me,{do:'offer',what:'party',middle:[0,0,0],spots:[],pool:['butter','spill','jam','hide']})
 assert.equal(view().bots.list.length,3);let token=0,podium=null,votes=0
 const play=r=>{
   for(const [id,k] of r.bots?.list??[])roam.message(me,{do:'bot',id,state:state(id,6+k*3,5).slice(1)})
   if(r.needs&&r.needs.token!==token){token=r.needs.token;assert.equal(r.needs.to,1);roam.message(me,{do:'place',token,middle:[0,0,0],spots,yaw:0})}
   if(r.party?.pick&&!r.party.chosen){votes++;assert.equal(r.party.pick.length,2);roam.message(me,{do:'vote',which:0})}
   if(r.game)kinds.add(r.game.kind);if(r.party?.podium)podium=r.party
 }
 roam.message(me,{do:'answer',round:view().round,yes:true})
 run(900,play)
 assert.ok(podium,'reaches the podium');assert.equal(podium.podium.length,4);assert.ok(podium.stand);assert.ok(kinds.size>=3);assert.ok(votes)
 assert.equal(roam.busy,false);run(20);assert.equal(roam.cars.length,0,'the computer drivers have left')
})
test('Nonsense from a browser does nothing',()=>{
 const {roam,list,run,view}=setup(2)
 for(const m of [null,1,{do:'offer',what:'x',middle:[0,0,0]},{do:'offer',what:'jam',middle:[0,'a',0]},{do:'vote'},{do:'sees',ids:[1]},{do:'bot',id:4,state:[]},{do:'place'},{do:'stop'},{do:'join'},{do:'leave'}])roam.message(list[0],m)
 run(1);assert.equal(roam.busy,false);assert.equal(view().game,undefined)
})
test('A trial together: a count, times with faults, and who gives up is last',()=>{
 const {roam,list,run,view}=setup(3)
 roam.message(list[0],{do:'trial',event:'no good!'});assert.equal(roam.busy,false)
 roam.message(list[0],{do:'trial',event:'spud-quarry'});assert.equal(view().invite.event,'spud-quarry')
 roam.message(list[1],{do:'answer',round:view().round,yes:true});roam.message(list[2],{do:'answer',round:view().round,yes:false})
 run(.2);assert.deepEqual(view().run.rows,[[1,0],[2,0]]);assert.equal(view().run.stage,'count');assert.equal(roam.busy,false,'the third may play something')
 run(4.2);assert.equal(view().run.stage,'on');list[0].trial=list[1].trial=true
 roam.message(list[1],{do:'ran',time:41.234});roam.message(list[2],{do:'ran',time:1});run(.2);assert.deepEqual(view().run.rows,[[1,0],[2,41.23]]);assert.ok(view().run.left<=90)
 roam.message(list[0],{do:'ran',time:-1});run(.2);assert.equal(view().run.stage,'result');run(11);assert.equal(view().run,undefined)
 // Nobody says yes: whoever asked drives alone.
 list[0].trial=list[1].trial=false
 roam.message(list[0],{do:'trial',event:'1'});for(const i of [1,2])roam.message(list[i],{do:'answer',round:view().round,yes:false});run(.2);assert.deepEqual(view().run.rows,[[1,0]])
})
test('A dare: kept alone, asked with others, and the best time stays to be beaten',()=>{
 const one=setup(1),[me]=one.list;one.room.course=1
 const set={do:'dare',time:23.413,start:[0,0,0],end:[40,0,0],yaw:1}
 one.roam.message(me,{...set,end:[9,0,0]});assert.equal(one.view().dare,undefined,'too short')
 one.roam.message(me,set);assert.equal(one.view().dare.time,23.41);assert.equal(one.view().run,undefined,'just driven, so it only stays')
 one.roam.message(me,{do:'dare'});assert.equal(one.view().run.event,'dare');one.run(5);assert.equal(one.view().run.stage,'on')
 one.roam.message(me,{do:'ran',time:20});one.run(.2);assert.equal(one.view().dare.time,20);assert.equal(one.view().run.stage,'result')
 const {roam,list,run,view,room}=setup(3);room.course=1;list[0].name='Ann';list[1].name='Bo'
 roam.message(list[0],set);assert.equal(view().invite.what,'dare')
 roam.message(list[1],{do:'answer',round:view().round,yes:true});roam.message(list[2],{do:'answer',round:view().round,yes:false})
 run(5);assert.deepEqual(view().run.rows,[[1,0],[2,0]])
 roam.message(list[1],{do:'ran',time:22.5});run(.2);assert.ok(view().run.left<=36,'one and a half times the time to beat');assert.equal(view().dare.time,23.41)
 roam.message(list[0],{do:'ran',time:-1});run(.2);assert.deepEqual([view().dare.time,view().dare.bestName,view().dare.name],[22.5,'Bo','Ann'])
 // Asked again while the result still stands, and it outlives whoever set it.
 room.drivers.delete(list[0]);roam.message(list[1],{do:'dare'});assert.equal(view().invite.what,'dare')
})
