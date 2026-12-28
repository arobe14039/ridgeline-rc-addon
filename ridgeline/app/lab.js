// The Proving Ground's floor: where the test lanes are and how high they stand.
// labscape.js draws it.
const {PI}=Math,slopes=[15,25,35],clamp=n=>Math.min(1,Math.max(0,n))
export const stations=[
 ...slopes.map((a,i)=>[a+'°',-45+13*i,-4,'Grade']),
 ['Cross steps',-6,-4,'Articulation'],['Brake',8,30,'Stop at zero'],
 ['Launch',24,3,'Air trim'],['Skidpad',45,30,'R13']
]
// Free practice beside the lanes: cardboard jumps that run along z, and large
// things from the workbench as [kind, x, z, radius, height, turn].
export const cartonJumps=[
 {x:-46,z:16,w:5.4,turn:-PI/2,line:[[0,0],[4.6,1.5],[7.6,1.5],[12.2,0]]},
 {x:-32,z:20,w:5.4,turn:-PI/2,line:[[0,0],[3,.95],[3.7,.95],[6.4,.12],[7,.12],[9.7,.95],[10.4,.95],[13.4,0]]},
 {x:-18,z:16,w:5.4,turn:-PI/2,line:[[0,0],[5.2,1.9],[9,1.9],[14.2,0]]}
]
export const giants=[
 ['tin',44,-50,3.5,7.6,0],['tin',52,-46,3.5,7.6,1],['spray',36.5,-52,1.7,9.6,0],['roll',44,-36,3.9,3.2,0],['roll',52.5,-34,3.1,2.6,1],
 ['nut',36,-24,2.5,2,.2],['nut',41.5,-20,2.5,2,.6],['nut',37,-15.6,2.5,2,1],['cotton',53,-20,3,6.4,0]
]
const onCartons=(x,z)=>{
 for(const j of cartonJumps){
   const s=z-j.z
   if(Math.abs(x-j.x)>j.w/2||s<0||s>j.line.at(-1)[0])continue
   const i=Math.max(1,j.line.findIndex(([a])=>a>=s)),[a,p]=j.line[i-1],[b,q]=j.line[i]
   return p+(q-p)*(s-a)/(b-a)
 }
 return 0
}
export function labHeight(x,z){
 const d=-z-10
 if(z>10)return onCartons(x,z)
 if(d<=0||d>=44)return 0
 for(let i=0;i<6;i++){
   const dx=x-stations[i][1],edge=clamp((6-Math.abs(dx))/2)
   if(!edge)continue
   if(i<3)return edge*Math.min(d,14,44-d)*Math.tan(slopes[i]*Math.PI/180)
   if(i===3){
     let h=0
     for(let j=0;j<6;j++)h+=(.09+.025*j)*clamp((d-2-j*4+dx*(j%2?.3:-.3))/.36)
     return edge*h*clamp((44-d)/10)
   }
   if(i===5)return edge*(d<8?d*d/42:d<11?(64/42)*(11-d)/3:0)
 }
 return 0
}
labHeight.grip=()=>1

// 180 Hz contact detection, 20 Hz samples, last 90 seconds per attempt.
export class Recorder {
 constructor(){this.reset()}
 reset(){this.rows=[];this.tick=this.air=this.rebound=this.window=0}
 step(s){
   if(!s.wheels.some(w=>w.load))this.air++
   else{
     if(this.air>=18){this.window=72;this.rebound=0}
     this.air=0
   }
   if(this.window>0){this.window--;this.rebound=Math.max(this.rebound,s.v.y)}
   if(++this.tick%9)return
   const {x,y,z,w}=s.q
   const roll=Math.asin(Math.min(1,Math.max(-1,2*(w*z+x*y))))*180/Math.PI
   const row={seconds:this.tick/180,speed:s.v.length(),roll,rebound:this.rebound,
     wheels:s.wheels.map(t=>({newtons:t.load*s.model.mass,slip:t.slip,travel:t.length}))}
   this.rows.push(row)
   if(this.rows.length>1800)this.rows.shift()
   const values=k=>row.wheels.map(t=>t[k].toFixed(1)).join('  ')
   return 'ROLL '+roll.toFixed(1)+'°   REBOUND '+row.rebound.toFixed(2)+' m/s\nLOAD N    '+values('newtons')+'\nSLIP m/s  '+values('slip')
 }
}
