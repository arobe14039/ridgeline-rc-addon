// A trial several drive at once in free roam: a count of three, everybody on the same course, and the best time wins. As on any trial
// nobody is in the other's way. Rules from ridgeline-unreal, Roam/RidgeInviteRules.h. The server steps it; no DOM and no renderer.
export const COUNT=4,LONGEST=1200,AFTER=90,RESULT=6,OUT=-1
// `list`: who drives. A time is 0 while somebody drives, seconds with the faults in them, or OUT for who gave up or left.
export function createRun(event,list){
 const r={event,stage:'count',left:COUNT,rows:list.map(id=>[id,0])}
 const all=()=>r.rows.every(([,t])=>t)
 r.arrive=(id,time)=>{
   const row=r.rows.find(x=>x[0]===id);if(!row||row[1]||r.stage==='result')return
   row[1]=time>0?Math.round(time*100)/100:OUT;if(time>0)r.left=Math.min(r.left,AFTER)
 }
 // False once it is over and told.
 r.step=(here,dt)=>{
   for(const [id] of r.rows)if(!here(id))r.arrive(id,OUT)
   r.left-=dt
   if(r.stage==='count'&&r.left<=0){r.stage='on';r.left=LONGEST}
   if(r.stage==='on'&&(all()||r.left<=0)){for(const row of r.rows)row[1]||=OUT;r.stage='result';r.left=RESULT}
   return r.stage!=='result'||r.left>0
 }
 return r
}
// Best first; who did not arrive comes last.
export const ranked=rows=>[...rows].sort((a,b)=>(a[1]>0?a[1]:1e9)-(b[1]>0?b[1]:1e9))
