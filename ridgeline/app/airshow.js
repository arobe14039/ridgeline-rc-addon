// How the toy planes fly. A flight is a loop of points and a cruising speed.
// The plane swaps height for speed, leans into each turn as far as its speed
// needs, and lifts its nose to carry the extra load. A paper dart glides on its
// own: swooping, slowing and sinking. All of it is worked out once and then
// looked up by the clock, so every player in a room sees the same.
const {PI,sin,cos,tan,atan2,hypot,min,max,round,exp,floor}=Math
const G=9.8,RATE=60,DAY=43200
const ease=x=>x*x*x*(x*(x*6-15)+10),clamp=(x,a,b)=>min(b,max(a,x))
// Smooth curve near the points, with no sudden change of turn. Round and round.
function trace(points,u){
 const n=points.length,i=floor(u),f=u-i,a=(1-f)**3/6,b=(3*f**3-6*f*f+4)/6,c=(-3*f**3+3*f*f+3*f+1)/6,d=f**3/6
 return [0,1,2].map(k=>a*points[(i+n-1)%n][k]+b*points[i%n][k]+c*points[(i+1)%n][k]+d*points[(i+2)%n][k])
}
// The average around each entry of a list that repeats.
function soften(list,width){
 const n=list.length,out=new Float32Array(n),reach=Math.ceil(width*2.5),weights=[]
 let sum=0
 for(let k=-reach;k<=reach;k++)sum+=weights[k+reach]=exp(-k*k/(2*width*width))
 for(let i=0;i<n;i++){let v=0;for(let k=-reach;k<=reach;k++)v+=list[((i+k)%n+n)%n]*weights[k+reach];out[i]=v/sum}
 return out
}
// A gentle unrest in the air, between -1 and 1.
const stir=(t,k)=>.5*sin(t*1.13+k)+.3*sin(t*2.41+k*2.3)+.2*sin(t*4.3+k*4.1)
// Body axes from the way it flies, its lean and how far the nose is lifted.
function pose(out,x,y,z,vx,vy,vz,bank,nose){
 const v=hypot(vx,vy,vz)||1,flat=hypot(vx,vz)||1
 let fx=vx/v,fy=vy/v,fz=vz/v
 // Right and up before leaning.
 const rx=-vz/flat,rz=vx/flat,ux=-rz*fy,uy=rz*fx-rx*fz,uz=rx*fy,c=cos(bank),s=sin(bank)
 let lx=ux*c+rx*s,ly=uy*c,lz=uz*c+rz*s
 const a=cos(nose),b=sin(nose),hx=fx*a+lx*b,hy=fy*a+ly*b,hz=fz*a+lz*b
 lx=lx*a-fx*b;ly=ly*a-fy*b;lz=lz*a-fz*b
 out.at[0]=x;out.at[1]=y;out.at[2]=z;out.nose[0]=hx;out.nose[1]=hy;out.nose[2]=hz;out.top[0]=lx;out.top[1]=ly;out.top[2]=lz
 out.bank=bank;out.speed=v
 return out
}
const blank=()=>({at:[0,0,0],nose:[0,0,-1],top:[0,1,0],bank:0,speed:0,shown:true})

// points: [x, y, z] each. `rolls`: where along the loop, from 0 to 1, it rolls over.
// `laps` a day can be set, so that two planes stay in step and never meet, and
// `late` moves one along by some seconds. Returns t=>[x,y,z], with pose(t) for
// the rest.
export function circuit({points,speed,laps,late=0,rolls=[],seed=0}){
 // Even steps along the curve.
 const fine=points.length*160,line=[],along=[0]
 for(let i=0;i<=fine;i++){line.push(trace(points,i/fine*points.length));if(i)along.push(along[i-1]+hypot(...line[i].map((v,k)=>v-line[i-1][k])))}
 const length=along[fine],steps=round(length*2),ds=length/steps,path=[]
 for(let i=0,j=0;i<steps;i++){while(along[j+1]<i*ds)j++;const f=(i*ds-along[j])/(along[j+1]-along[j]);path.push(line[j].map((v,k)=>v+(line[j+1][k]-v)*f))}
 // Down is faster, up is slower, and the motor pulls it back to cruise.
 const pace=new Float32Array(steps)
 let v=speed,time=0
 for(let lap=0;lap<3;lap++){time=0;for(let i=0;i<steps;i++){
   const climb=(path[(i+1)%steps][1]-path[i][1])/ds
   v=clamp(v+((speed-v)*.45-G*climb*.8)*ds/v,speed*.62,speed*1.5);pace[i]=v;time+=ds/v
 }}
 // A whole number of laps a day, so nothing jumps when the clock starts over.
 const period=DAY/(laps??round(DAY/time)),n=round(period*RATE),k=time/period,X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n)
 for(let i=0,j=0,passed=0;i<n;i++){
   const at=i/n*time
   while(passed+ds/pace[j]<at&&j<steps-1)passed+=ds/pace[j++]
   const f=(at-passed)*pace[j]/ds,a=path[j],b=path[(j+1)%steps];X[i]=a[0]+(b[0]-a[0])*f;Y[i]=a[1]+(b[1]-a[1])*f;Z[i]=a[2]+(b[2]-a[2])*f
 }
 const x=soften(X,5),y=soften(Y,5),z=soften(Z,5),h=n/period/2,rate=list=>list.map((_,i)=>(list[(i+1)%n]-list[(i+n-1)%n])*h)
 const vx=rate(x),vy=rate(y),vz=rate(z),ax=rate(vx),ay=rate(vy),az=rate(vz)
 // It leans a little before the turn begins, and never snaps over.
 const lean=ax.map((_,i)=>{const flat=hypot(vx[i],vz[i]);return atan2((az[i]*vx[i]-ax[i]*vz[i])/flat,G+ay[i])}),soft=soften(lean,16),lead=8
 const bank=soft.map((_,i)=>soft[(i+lead)%n])
 const nose=soften(ax.map((_,i)=>{const v2=vx[i]**2+vy[i]**2+vz[i]**2;return clamp(.075*(G+ay[i])/G/cos(clamp(lean[i],-1.1,1.1))*speed*speed/v2-.02,0,.3)}),12)
 const turnover=rolls.map(at=>[at*period,1.5])
 const mix=(list,i,f)=>list[i]+(list[(i+1)%n]-list[i])*f,out=blank()
 const where=t=>{const at=((t-late)%period+period)%period/period*n,i=min(n-1,floor(at));return [i,at-i]}
 const fly=t=>{const [i,f]=where(t);return [mix(x,i,f),mix(y,i,f)+.16*stir(t*1.3,seed),mix(z,i,f)]}
 fly.pose=t=>{
   const [i,f]=where(t),now=(i+f)/n*period
   let over=0
   for(const [start,long] of turnover)over+=2*PI*ease(clamp((now-start)/long,0,1))
   over%=2*PI
   return pose(out,mix(x,i,f),mix(y,i,f)+.16*stir(t*1.3,seed),mix(z,i,f),mix(vx,i,f),mix(vy,i,f)+.35*stir(t*1.7,seed+2),mix(vz,i,f),
     mix(bank,i,f)+over+.055*stir(t*1.9,seed+5),mix(nose,i,f)+.025*stir(t*2.3,seed+9)+.05*sin(over/2))
 }
 fly.period=period;fly.speed=speed
 return fly
}

// throws: {from: [x, y, z], heading, speed, bends: [[seconds, lean], …]}. One
// after the other. Past the counter's edge, `drop` seconds in, it noses down out
// of sight.
export function glide({throws,gap=24,late=0,floor:low=-14}){
 const flights=throws.map(({from,heading,speed,bends,drop=99})=>{
   const rows=[],dt=1/RATE,trim=9
   let [x,y,z]=from,v=speed,climb=.05,turn=heading,bank=0
   for(let t=0;t<gap-.5&&y>low;t+=dt){
     let want=0
     for(const [when,lean] of bends)if(t>=when)want=lean
     bank+=(want-bank)*dt*1.6
     // Lift grows with speed, so it noses up when fast and drops when slow.
     const lift=G*(v/trim)**2*(t>drop?max(.2,1-(t-drop)*1.2):1)
     v+=(-G*sin(climb)-G*.115*(.55*(v/trim)**2+.45*(trim/v)**2))*dt
     climb+=((lift*cos(bank)-G*cos(climb))/v-climb*.35)*dt;climb=clamp(climb,-1.2,.8)
     turn+=lift*sin(bank)/(v*cos(climb))*dt
     const flat=v*cos(climb),vx=sin(turn)*flat,vz=cos(turn)*flat,vy=v*sin(climb)
     x+=vx*dt;y+=vy*dt;z+=vz*dt
     rows.push([x,y,z,vx,vy,vz,-bank,clamp(.06*(trim/v)**2,0,.22)])
   }
   return rows
 }),out=blank(),row=new Array(8)
 const find=time=>{const t=time-late,n=floor(t/gap),rows=flights[(n%flights.length+flights.length)%flights.length],at=(t-n*gap)*RATE,i=floor(at);return i<rows.length-1?[rows[i],rows[i+1],at-i,at/RATE]:null}
 const fly=t=>{const hit=find(t);return hit?[0,1,2].map(k=>hit[0][k]+(hit[1][k]-hit[0][k])*hit[2]):null}
 fly.pose=t=>{
   const hit=find(t)
   if(!(out.shown=!!hit))return out
   for(let k=0;k<8;k++)row[k]=hit[0][k]+(hit[1][k]-hit[0][k])*hit[2]
   // Fresh from the hand it still wobbles.
   const loose=exp(-hit[3]*.9)
   return pose(out,...row.slice(0,6),row[6]+.06*stir(t*2.2,3)+.35*loose*sin(hit[3]*11),row[7]+.03*stir(t*2.6,8)+.1*loose*sin(hit[3]*9))
 }
 fly.gap=gap;fly.count=throws.length
 return fly
}
