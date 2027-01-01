// The contest at the Victory Hop: whoever drives over the tea towel fast enough jumps. The length counts from the red band to the
// wheel that comes down nearest to it, then there are some seconds to stop on the felt target. From ridgeline-unreal,
// Roam/RidgeHopRules.h. Metres and seconds. No renderer or DOM imports.
const {abs,max,min,round}=Math
export const HOP={lip:113.27,z:-36.9,goal:[66,-37.3],ring:6,gold:2.4,side:6.5,beside:8.5,least:4,time:.05,leaves:7,brakes:6,still:.4,stillFor:.35,pins:-45.55,apart:.66,again:8,
 // On The Big Dipper's last straight, 63 m before the red band.
 runUp:{x:176.5,y:3.1,z:-36,a:Math.PI/2}}
// along: metres past the band in the direction of the jump. across: from the towel's middle. touch: along of the wheel on the
// ground nearest to the band. speed, and way: how much of it goes along the jump. gap: from the target's middle.
export function createTry(){
 let up=0,since=0,rest=0
 const t={stage:'away',jump:0,gap:0,drop(){t.stage='away'},get left(){return max(0,HOP.brakes-since)},
   // What happened: lands, misses (beside the towel), stops, passes (it stands, but not on the target), late, or nothing.
   step({along,across,touch,speed,way,gap,air},dt){
     if(t.stage==='away'){if(!air&&along>-9&&along<-.5&&abs(across)<HOP.side&&way>6)t.stage='ramp'}
     else if(t.stage==='ramp'){
       // A long-legged truck's rear wheels leave the cloth when its middle is 3.5 m past the band.
       if(air&&along>-2.5){t.stage='air';up=dt;t.jump=0}
       else if(abs(across)>HOP.side+1||way<3||along>HOP.leaves||along<-10)t.drop()
     }else if(t.stage==='air'){
       if(air){if((up+=dt)>6)t.drop();return ''}
       const short=up<HOP.time||touch<HOP.least
       // Who only hopped over the band is still at the beginning.
       if(short&&along<HOP.leaves){t.stage='ramp';return ''}
       t.drop();if(short)return ''
       if(abs(across)>HOP.beside)return 'misses'
       t.jump=touch;since=rest=0;t.stage='rolls';return 'lands'
     }else{
       since+=dt;rest=speed<HOP.still&&!air?rest+dt:0
       if(rest>=HOP.stillFor){t.drop();t.gap=gap;return gap<=HOP.ring?'stops':'passes'}
       if(since>HOP.brakes){t.drop();return 'late'}
     }
     return ''
   }}
 return t
}
// Marks are kept apart for each kind of vehicle, as the vehicle menu sorts them: a race car flies twice as far as a truck.
export const KINDS=['Race cars','Dirt and air','Crawlers'],RIDES=['race car','dirt vehicle','crawler']
// What is kept and sent: centimetres. Of a stop one more, so that 0 is none.
export const jumpOf=m=>round(max(0,min(600,m))*100),stopOf=m=>round(max(0,min(HOP.ring,m))*100)+1
export const further=(now,old)=>now>old,nearer=(now,old)=>now>0&&(old<=0||now<old)
// Three times [jump, stop] as somebody's browser sends them, or null.
export const marksOf=l=>Array.isArray(l)&&l.length===3&&l.every(r=>Array.isArray(r)&&r.length===2&&r.every(n=>Number.isInteger(n)&&n>=0)&&r[0]<=60000&&r[1]<=HOP.ring*100+1&&(r[0]||!r[1]))?l.map(r=>[...r]):null
// Pins stand where somebody came down, but never too close to each other: the longer one moves on. Sorted from short to long.
export function spread(at){for(let i=1;i<at.length;i++)at[i]=max(at[i],at[i-1]+HOP.apart);return at}
// The board: of the kind driven here the longest and one's own, of each other kind who leads. rows: {id, kind, jump, stop}.
// [{head: kind} or {...row, lead, near}].
export function table(rows,kind,me,most){
 const out=[]
 for(const k of [kind,...[0,1,2].filter(n=>n!==kind)]){
   const l=rows.filter(r=>r.kind===k).sort((a,b)=>b.jump-a.jump||a.id-b.id);if(!l.length)continue
   const n=k===kind?most:1,show=l.slice(0,n),own=l.find(r=>r.id===me),best=min(...l.filter(r=>r.stop).map(r=>r.stop))
   if(k===kind&&own&&!show.includes(own))show[show.length-1]=own
   out.push({head:k},...show.map(r=>({...r,lead:r===l[0],near:r.stop===best})))
 }
 return out
}
