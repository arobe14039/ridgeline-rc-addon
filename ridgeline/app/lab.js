// The Proving Ground's floor: where the test lanes are and how high they stand.
// labscape.js draws it.
const {PI}=Math,slopes=[15,25,35],clamp=n=>Math.min(1,Math.max(0,n))
export const stations=[
 ...slopes.map((a,i)=>[a+'°',-45+13*i,-4,'Grade']),
 ['Cross steps',-6,-4,'Articulation'],['Brake',8,30,'Stop at zero'],
 ['Launch',24,3,'Air trim'],['Skidpad',45,30,'R13'],
 ['Cardboard jumps',-25,38.5,'Table, double, big table'],['Paint shelf',40,-8,'Giant tins and nuts']
]
// Free practice beside the lanes: cardboard jumps that run north, and large
// things from the workbench as [kind, x, z, radius, height, turn].
export const cartonJumps=[
 {x:-45,z:32,w:5.4,turn:PI/2,line:[[0,0],[4.6,1.5],[7.6,1.5],[12.2,0]]},
 {x:-25,z:34,w:5.4,turn:PI/2,line:[[0,0],[3,.95],[3.7,.95],[6.4,.12],[7,.12],[9.7,.95],[10.4,.95],[13.4,0]]},
 {x:-12,z:32,w:5.4,turn:PI/2,line:[[0,0],[5.2,1.9],[9,1.9],[14.2,0]]}
]
export const giants=[
 ['tin',44,-50,3.5,7.6,0],['tin',52,-46,3.5,7.6,1],['spray',36.5,-52,1.7,9.6,0],['roll',44,-36,3.9,3.2,0],['roll',52.5,-34,3.1,2.6,1],
 ['nut',36,-24,2.5,2,.2],['nut',41.5,-20,2.5,2,.6],['nut',37,-15.6,2.5,2,1],['cotton',53,-20,3,6.4,0]
]
const onCartons=(x,z)=>{
 for(const j of cartonJumps){
   const s=j.z-z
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
export function labRegion(x,z){
 if(z>14&&x<-8)return stations[7]
 if(x>32&&z<-10)return stations[8]
 return stations.slice(0,7).find(([,u,v])=>Math.abs(u-x)<5&&z<v+5)??['Test Division']
}
// Colors on the map.
export function labChart(x,z){
 if(onCartons(x,z)>.02)return [214,158,92]
 if(giants.some(([,u,v,r])=>(x-u)**2+(z-v)**2<r*r))return [236,214,170]
 const i=stations.slice(0,6).findIndex(([,u])=>Math.abs(x-u)<4.4)
 if(i>=0&&z<-2&&z>-54||i===4&&z>-3&&z<34)return i===4?[28,64,72]:labHeight(x,z)>.02?[212,150,84]:[[47,154,146],[224,160,46],[217,89,58],[150,76,108],[0,0,0],[217,89,58]][i]
 const r=Math.hypot(x-32,z-30)
 if(r>10&&r<16)return Math.abs(r-13)<.3?[240,178,58]:[28,64,72]
 return [38,132,112]
}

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
