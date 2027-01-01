// Finds and what they open, and the card of three goals.
import test from 'node:test'
import assert from 'node:assert/strict'
import {earned,palette,EARNED,options,clean,slots,glint} from '../ridgeline/app/tuning.js'
import {reelsFor,partsOf} from '../ridgeline/app/garagebuilds.js'
import {news,open,next,createLooks,toppers} from '../ridgeline/app/roamlooks.js'
import {card,take,createSpecials} from '../ridgeline/app/roamspecials.js'
import {recruit} from '../ridgeline/app/crew.js'
const paint=slots.findIndex(([key])=>key==='paint')
test('Every paint has a color and a name, and travels like the old ones',()=>{
 assert.equal(options[paint].length,palette.length);assert.equal(options[paint][EARNED],earned[0][0])
 const build=clean([]);build[paint]=palette.length-1;assert.deepEqual(clean(build),build)
 for(const c of recruit(7,[1,2],{names:[],cars:[]}))assert.ok(c.settings[paint]<EARNED&&c.setup[0]<EARNED)
})
test('The garage locks what is not earned yet',()=>{
 const base={id:'x',road:true,body:'x'},cards=n=>reelsFor(base,[],n)[0].cards
 assert.equal(cards(0).filter(c=>c.locked).length,earned.length);assert.equal(cards(7).filter(c=>c.locked).length,earned.length-3);assert.equal(cards(99).filter(c=>c.locked).length,0)
 const build=clean([]);build[paint]=EARNED+2;assert.equal(partsOf(reelsFor(base,[],7),build)[0],EARNED+2)
})
test('Metal shines, and the next paint is as before',()=>{
 const p={metalness:.24,roughness:.3,userData:{}};glint(p,{paint:EARNED+6,finish:0});assert.ok(p.metalness>.6);glint(p,{paint:1,finish:0});assert.equal(p.metalness,.24)
})
test('News of prizes come once',()=>{
 assert.equal(news(0,0),null);assert.equal(news(0,1),'New: Cherry for the antenna. In the menu under Vehicle');assert.equal(news(1,3),'New: Butter paint. In the menu under Vehicle'.replace('Butter paint',open(3).slice(1).map(p=>p.name).join(' and ')));assert.match(news(0,5),/Butter paint and Mint paint and .* and 1 more/);assert.equal(news(open(5).length,5),null);assert.equal(next(32),undefined)
})
test('Toppers turn through what is open',()=>{
 let nuts=5;const sent=[],l=createLooks({nuts:()=>nuts,kept:{done:[]},keep(){},say(){},model:()=>null,tops:()=>({}),me:()=>1,send:p=>sent.push(p)})
 assert.equal(l.name,'None');assert.equal(l.turn(1),'Cherry');assert.equal(l.turn(1),'Cheese');assert.equal(l.turn(1),'None');l.turn(-1);l.update(1,{},new Map(),true);assert.deepEqual(sent,[{do:'wear',top:2}])
 nuts=0;assert.equal(l.mine(),0,'only what is earned');assert.equal(toppers.length,7)
})
test('Cards: never a goal twice in a row, and harder up to the twelfth',()=>{
 for(let n=0;n<60;n++){const a=card(n),b=card(n+1);assert.equal(new Set(a.map(g=>g.kind)).size,3);for(const g of a){assert.ok(g.most>0);assert.ok(!b.some(h=>h.kind===g.kind))}}
 assert.deepEqual(card(0).map(g=>[g.kind,g.most]),[['far',1000],['drift',50],['trial',1]]);assert.equal(card(12)[0].most,3000);assert.equal(card(13)[1].most,1.6)
 assert.deepEqual(take({kind:'far',most:10},8,5),[10,true]);assert.deepEqual(take({kind:'air',most:2},1.5,1),[1.5,false])
})
test('Driving fills the first card and brings a new one',()=>{
 const kept={},said=[],s=createSpecials({kept,keep(){},say:t=>said.push(t),sound(){},units:{distance:d=>Math.round(d)+' m',speed:v=>v+''}})
 const p={x:0,y:0,z:0},v={x:0,y:0,z:-10},at={id:'a',p,v,up:1,slip:.4,air:0,flies:false,tows:false,on:true}
 for(let i=0;i<60*102;i++){p.z-=10/60;s.update(1/60,at)}
 assert.match(said[0],/Special done: Drift for 50 m\. 1 of 3/);assert.match(said[1],/Drive 1000 m\. 2 of 3/);s.add('trial',1);assert.match(said[2],/card 1/);assert.equal(kept.card.n,1);assert.equal(kept.card.cards,1)
 const was=JSON.stringify(kept.card);p.x+=500;s.update(1/60,at);assert.equal(JSON.stringify(kept.card),was,'being put elsewhere is no way')
})
