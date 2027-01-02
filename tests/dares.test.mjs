// The list of all dares (darebook.js), and dares driven alone from it (roamroom.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {createDareBook,PAGE} from '../ridgeline/app/darebook.js'
import {vehicles} from '../ridgeline/app/models.js'
import {createRoam} from '../ridgeline/app/roamroom.js'
const seat=(id,name,print)=>({id,name,print})
const dare=(more={})=>({time:20,start:[0,0,0],end:[40,0,0],yaw:1,name:'Ann',rig:'tall-order',...more})
test('Who beats a time leads, and it is still known by print after a new start of the server',()=>{
 let file='';const ann=seat(1,'Ann','a'),bo=seat(2,'Bo','b'),book=createDareBook({save:l=>{file=JSON.stringify(l)}}),d=book.add(ann,dare())
 assert.equal(book.ran(d,bo,{time:21,name:'Bo',rig:'x'}),false);assert.equal(book.ran(d,bo,{time:18.126,name:'Bo',rig:'quick'}),true)
 const again=createDareBook({saved:JSON.parse(file)}),e=again.find(d.n),seen=again.shown(e,[seat(77,'Bo','b')])
 assert.deepEqual([seen.time,seen.best,seen.bestName,seen.rig,seen.by,seen.name,seen.tries],[18.13,77,'Bo','quick',0,'Ann',2])
 assert.ok(!JSON.stringify(seen).includes('"b"'),'the print stays on the server')
 assert.equal(again.add(ann,dare()).n,d.n+1)
})
test('Full: the one nobody has driven for longest goes',()=>{
 let now=1;const s=seat(1,'Ann','a'),book=createDareBook({clock:()=>now++});for(let i=0;i<PAGE;i++)book.add(s,dare())
 book.ran(book.find(1),s,{time:30,name:'Ann'});book.add(s,dare())
 assert.equal(book.list.length,PAGE);assert.ok(book.find(1));assert.equal(book.find(2),null)
})
test('A broken file does not stop it',()=>{
 for(const saved of [null,{},[null,3,{n:1}],[{...dare(),n:1,by:'a',best:'a',bestName:'Ann',time:'x'}]])assert.equal(createDareBook({saved}).list.length,0)
})
test('In a room: one alone, others meanwhile, and everybody hears of a new best time',()=>{
 const room={course:1,revision:1,race:false,drivers:new Set},state=Object.assign(Array(55).fill(0),{11:1,18:vehicles.findIndex(m=>m.id==='tall-order')}),list=['Ann','Bo'].map((name,i)=>({id:i+1,name,print:name,state,lastUpdate:Date.now(),party:null}))
 const roam=createRoam(room,{hire:()=>99,world:()=>null});room.roam=roam
 for(const s of list)room.drivers.add(s)
 const heard=()=>{const t=roam.dares();return t&&JSON.parse(t)}
 const [ann,bo]=list;roam.message(ann,{do:'dare',time:20,start:[0,0,0],end:[40,0,0],yaw:1})
 assert.equal(heard()?.dares.length,1);assert.equal(heard(),null,'nothing new')
 roam.message(bo,{do:'tried',n:1,time:.1});assert.equal(heard(),null,'nobody is that fast')
 for(const time of [NaN,-1,'5',1e9])roam.message(bo,{do:'tried',n:1,time});assert.equal(heard(),null)
 roam.message(bo,{do:'tried',n:9,time:10});assert.equal(heard(),null,'no such dare')
 roam.message(bo,{do:'tried',n:1,time:10})
 const now=heard();assert.deepEqual([now.dares[0].best,now.dares[0].tries,now.told[0].name,now.told[0].time,now.told[0].led],[2,1,'Bo',10,1])
})
