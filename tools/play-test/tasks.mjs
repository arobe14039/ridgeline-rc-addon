// Writes lines.json: the middle of every way, from the Unreal game's play test, and the steps of the jobs and small games for the web
// game. node tools/play-test/tasks.mjs <ridgeline-unreal/scripts/playtest/plan.json>
import fs from 'node:fs'
const plan=JSON.parse(fs.readFileSync(process.argv[2])),F=-28,runs=plan.runs.filter(r=>r.kind==='lap'||r.kind==='task'&&r.line)
const task=(id,...steps)=>runs.push({id,kind:'task',steps})
// at: x, y, z and the nose's way, 0 toward +x, 90 toward +z. go: x, z, pace, how near, seconds.
task('crown',['at',184,F,-137,180],['go',168,-137,6,1,12],['wait',1],['check','on the crown',168,-27.1,-137,2.8,1.4],['at',168,F,-121,-90],['go',168,-137,3,1,20],['check','on the crown slowly',168,-27.1,-137,2.8,1.4])
task('chest',['at',-107,F,-160.5,90],['hook'],['pull',.6,8],['loose'],['wait',9],['at',-107,F,-152,-90],['go',-107,-172.2,6,1.5,15],['wait',.5],['job','chest'])
task('scale',['at',53.5,F,109,135],['go',47,116.8,3,1,12],['check','on the plate',47,-27.8,116.8,2.8,1.4])
task('rice',['at',48.5,F,116.9,180],['hook'],['go',42.6,114.9,3,1,10],['brake',1.5],['held','rice on the plate',47,116.8,3.6])
task('toast',['at',120,0,-187.9,0],['hook'],['pull',.7,2.5],['loose'],['at',120,0,-187.6,0],['go',132.6,-187.6,5,2,8],['brake',9],['job','toast'])
{const A=28*Math.PI/180,side=s=>{const d=[s*Math.sin(A),Math.cos(A)],x=160+s*(6.15+2.05*Math.sin(A)),z=37+2.05*Math.cos(A),p=k=>[x+d[0]*k,z+d[1]*k].map(v=>Math.round(v*100)/100),turn=Math.round(Math.atan2(d[1],d[0])*180/Math.PI);return k=>[['at',p(4.5+k)[0],F,p(4.5+k)[1],turn],['hook'],['pull',.7,5],['loose']]},r=side(1),l=side(-1)
 task('dome',...r(0),...l(0),...r(2),...l(2),['at',160,F,56,-90],['go',160,37,5,1.2,12],['wait',1],['job','reveal'])}
const game=(id,at,seconds,pace)=>task(id,['at',...at],['game',id],['play',id,seconds,pace],['wait',1])
game('butterfingers',[0,F,125,0],150,9);game('spill',[0,F,125,0],150,9);game('jam',[0,F,125,0],150,9);game('top-crumb',[183,F,-137,180],140,8);game('scrambled',[-109,F,32,-90],170,6);game('order-up',[47,F,106,90],90,4);game('party',[0,F,125,0],700,9)
// The books beside The Weigh-In stand at the end of the skittles' lane.
// The Big Chill's ramp stands where the way up the drawers began in Unreal, and the mouse hole at walking pace takes long.
for(const r of runs)for(const s of r.steps??[]){if(r.id==='skittles')r.line=r.line.filter(p=>p[0]>73);if(r.id==='up-drawers'&&s[0]==='at')s[1]=195;if(r.id==='mouse-hole'&&s[0]==='along')s[2]=220}
// A table leg stands half before the foot of the way up the boxes, and the foot's rope in the way to the Crumb Bowl: past both on the right.
{const along=(from,to,n)=>Array.from({length:n},(_,i)=>from.map((v,k)=>v+(to[k]-v)*i/n)),by=(id,steps)=>{const r=runs.find(r=>r.id===id);steps(r);for(const s of r.steps)if(s[0]==='at')s.splice(1,5,...r.line[0],id==='bowl'?95:125)}
 by('up-boxes',r=>{r.line=r.line.map((p,i)=>{const k=Math.max(0,1-i/16)*1.3;return [p[0]+.8*k,p[1],p[2]+.6*k]})})
 by('bowl',r=>{const on=r.line.findIndex(p=>p[0]>150);r.line=[...along([147.4,F,103],[147.4,F,116],13),...along([147.4,F,116],r.line[on],6),...r.line.slice(on)]})}
// Alone: the sugar holds the gate, the line brings it to the next plate.
{const on=(x,n)=>[['go',x,-62.5,3,.8,12],['check','on plate '+n,x,F,-62.5,2,2],['wait',1],['hook'],['wind',3],['go',x+(n===2?4.8:3.2),-62.5,3,.5,8],['brake',1],['loose']]
 task('grater',['at',153.8,F,-62.6,90],['hook'],['go',153.8,-57.6,2,.6,10],['brake',1],['loose'],['at',156.5,F,-62.5,0],...on(166.2,1),...on(178.2,2),['go',191,-62.5,4,1.5,12],['wait',1],['job','grater'])}
task('hop',['at',176.5,3.1,-36,180],['go',100,-36.8,99,6,12],['go',66,-37.3,14,3,10],['brake',5])
task('goal',['at',174,F,111.5,0],['go',208,111.5,19,3,10],['wait',3])
game('raid',[262,F,-123,0],240,9);game('hide',[0,F,125,0],240,9)
fs.writeFileSync(new URL('lines.json',import.meta.url),'{"runs":[\n'+runs.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n')
