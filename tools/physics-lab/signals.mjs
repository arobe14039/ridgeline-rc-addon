// What a test drive is measured by. Works on recorded rows alone, so rows recorded in
// another engine go through the same sums. Nothing here knows the game.
//
// A series is {columns:[...], rows:[[...]...]} at 60 rows a second. `base` lists the
// columns a recorder has to write. Everything else follows from them.
const {hypot,atan2,asin,sin,cos,abs,max,min,sign,sqrt,PI}=Math
const clamp=(x,l,h)=>max(l,min(h,x))
export const RATE=60
const wheels=['lf','lr','rf','rr']
export const base=['t','gas','steer','brake','pitchStick','rollStick','x','y','z','qx','qy','qz','qw','vx','vy','vz','wx','wy','wz','wheelAngle',
 ...wheels.map(k=>'length_'+k),...wheels.map(k=>'load_'+k),...wheels.map(k=>'spin_'+k),'hit']
// What each derived column is, in words, for whoever builds the other side.
export const derived={
 speed:['m/s','level speed, hypot(vx, vz)'],
 forward:['m/s','level speed along the nose. Negative is backwards'],
 sideways:['m/s','level speed to the right of the nose'],
 slip:['rad','angle from the nose to the way it moves, atan2(sideways, |forward|). 0 below 1 m/s'],
 yaw:['rad','heading since the first row, unwrapped. Left is positive'],
 course:['rad','direction of travel since the first row, unwrapped. Left is positive'],
 yawRate:['rad/s','wy, the turn rate about the world\'s up axis. Left is positive'],
 courseRate:['rad/s','how fast the path bends: (vz*ax - vx*az)/speed^2 with the level acceleration over 5 rows. 0 below 1 m/s'],
 pitch:['rad','nose up is positive: asin of the nose\'s height'],
 roll:['rad','leaning left is positive: atan2 of the right side\'s height and the up axis\' height'],
 upright:['','height of the body\'s up axis: 1 upright, 0 on its side, -1 on its roof'],
 pitchRate:['rad/s','turn rate about the body\'s right axis. Nose up is positive'],
 rollRate:['rad/s','turn rate about the body\'s nose axis, leaning left positive'],
 pitched:['rad','pitchRate added up since the first row. Unlike `pitch` it counts whole flips'],
 rolled:['rad','rollRate added up since the first row'],
 accelForward:['m/s2','change of `forward` over 5 rows'],
 accelSide:['m/s2','speed times courseRate: the pull toward the inside of the turn'],
 accelUp:['m/s2','change of vy over 5 rows'],
 along:['m','way made along the heading of the station'],
 across:['m','way made to the left of the heading of the station'],
 up:['m','height gained since the first row'],
 above:['m','height of the body\'s origin above the floor of the station'],
 path:['m','level distance driven'],
 grounded:['','number of wheels that carry load, 0 to 4'],
 loadFront:['share','share of the wheel load on the front wheels'],
 loadLeft:['share','share of the wheel load on the left wheels'],
 wheelSlip:['m/s','mean wheel surface speed minus `forward`']
}
export function expand({columns,rows,heading,floor=0}){
 const n=rows.length,col={}
 for(const [i,name] of columns.entries())col[name]=rows.map(r=>r[i])
 const make=f=>Array.from({length:n},(_,i)=>f(i))
 const vec=(i,x,y,z)=>{const a=col.qx[i],b=col.qy[i],c=col.qz[i],w=col.qw[i],u=2*(b*z-c*y),v=2*(c*x-a*z),t=2*(a*y-b*x);return [x+w*u+b*t-c*v,y+w*v+c*u-a*t,z+w*t+a*v-b*u]}
 const nose=make(i=>vec(i,0,0,-1)),right=make(i=>vec(i,1,0,0)),upAxis=make(i=>vec(i,0,1,0))
 const slope=(a,i)=>{const l=max(0,i-2),h=min(n-1,i+2);return h>l?(a[h]-a[l])*RATE/(h-l):0}
 const unwrap=(a)=>{let last=a[0],sum=0;return a.map(v=>{const d=atan2(sin(v-last),cos(v-last));last=v;return sum+=d})}
 const level=make(i=>{const [x,,z]=nose[i],k=hypot(x,z)||1;return [x/k,z/k]})
 col.speed=make(i=>hypot(col.vx[i],col.vz[i]))
 col.forward=make(i=>col.vx[i]*level[i][0]+col.vz[i]*level[i][1])
 col.sideways=make(i=>-col.vx[i]*level[i][1]+col.vz[i]*level[i][0])
 col.slip=make(i=>col.speed[i]<1?0:atan2(col.sideways[i],abs(col.forward[i])))
 col.yaw=unwrap(make(i=>atan2(-nose[i][0],-nose[i][2])))
 let way=atan2(-level[0][0],-level[0][1])
 col.course=unwrap(make(i=>col.speed[i]<1?way:way=atan2(-col.vx[i],-col.vz[i])))
 col.yawRate=make(i=>col.wy[i])
 col.courseRate=make(i=>{const v=col.speed[i];return v<1?0:(col.vz[i]*slope(col.vx,i)-col.vx[i]*slope(col.vz,i))/(v*v)})
 col.pitch=make(i=>asin(clamp(nose[i][1],-1,1)))
 col.roll=make(i=>atan2(right[i][1],upAxis[i][1]))
 col.upright=make(i=>upAxis[i][1])
 const about=(i,a)=>col.wx[i]*a[0]+col.wy[i]*a[1]+col.wz[i]*a[2]
 col.pitchRate=make(i=>about(i,right[i]));col.rollRate=make(i=>-about(i,nose[i]))
 const total=a=>{let s=0;return a.map((v,i)=>i?s+=(v+a[i-1])/2/RATE:0)}
 col.pitched=total(col.pitchRate);col.rolled=total(col.rollRate)
 col.accelForward=make(i=>slope(col.forward,i));col.accelSide=make(i=>col.speed[i]*col.courseRate[i]);col.accelUp=make(i=>slope(col.vy,i))
 const a=heading??atan2(-nose[0][0],-nose[0][2]),dx=make(i=>col.x[i]-col.x[0]),dz=make(i=>col.z[i]-col.z[0])
 col.along=make(i=>-dx[i]*sin(a)-dz[i]*cos(a));col.across=make(i=>-dx[i]*cos(a)+dz[i]*sin(a));col.up=make(i=>col.y[i]-col.y[0]);col.above=make(i=>col.y[i]-floor)
 let far=0;col.path=make(i=>i?far+=hypot(col.x[i]-col.x[i-1],col.z[i]-col.z[i-1]):0)
 const load=make(i=>wheels.reduce((s,k)=>s+col['load_'+k][i],0))
 col.grounded=make(i=>wheels.reduce((s,k)=>s+(col['load_'+k][i]>.02),0))
 col.loadFront=make(i=>load[i]>.1?(col.load_lf[i]+col.load_rf[i])/load[i]:.5);col.loadLeft=make(i=>load[i]>.1?(col.load_lf[i]+col.load_lr[i])/load[i]:.5)
 col.wheelSlip=make(i=>wheels.reduce((s,k)=>s+col['spin_'+k][i],0)/4-col.forward[i])
 return col
}
// The sums. Each takes a column over a stretch of time `from`..`to` (seconds, the end of
// the test if left out). They answer null where the thing never happened.
// Between two rows the moment is found on the straight line that joins them.
const crossing=(a,value,up)=>{const i=a.findIndex(x=>x*up>=value*up);return i<0?null:i?(i-1+(value-a[i-1])/(a[i]-a[i-1]))/RATE:0}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
export const sums={
 mean:['mean of the column',(a)=>mean(a)],
 max:['largest value',(a)=>max(...a)],
 min:['smallest value',(a)=>min(...a)],
 peak:['value furthest from 0, with its sign',(a)=>a.reduce((b,x)=>abs(x)>abs(b)?x:b,0)],
 size:['largest distance from 0',(a)=>max(...a.map(abs))],
 rms:['root of the mean square',(a)=>sqrt(mean(a.map(x=>x*x)))],
 change:['last value minus first value',(a)=>a.at(-1)-a[0]],
 first:['first value',(a)=>a[0]],
 last:['last value',(a)=>a.at(-1)],
 // Seconds since `from`.
 rise:['seconds until `share` of the largest distance from 0 is first reached',(a,m)=>{const b=a.map(abs),top=max(...b);return top>1e-6?crossing(b,m.share*top,1):null}],
 reach:['seconds until the column is first at or past `value`',(a,m)=>{return crossing(a,m.value,m.down?-1:1)}],
 calm:['seconds after which the column stays within `band` of its last value',(a,m)=>{const e=a.at(-1);let i=a.length-1;while(i>=0&&abs(a[i]-e)<=m.band)i--;return (i+1)/RATE}],
 share:['share of the time at or past `value`',(a,m)=>mean(a.map(x=>+(m.down?x<=m.value:x>=m.value)))],
 // With a second column `by`.
 ratio:['mean of the column divided by the mean of `by`, without signs',(a,m,b)=>{const d=abs(mean(b));return d>1e-4?abs(mean(a))/d:null}],
 when:['value of the column when `by` is first at or past `value`',(a,m,b)=>{const up=m.down?-1:1,i=b.findIndex(x=>x*up>=m.value*up);return i<0?null:a[i]}],
 gained:['change of the column from the first to the last row at which `by` is at or past `value`',(a,m,b)=>{const up=m.down?-1:1,on=b.map((x,i)=>x*up>=m.value*up?i:-1).filter(i=>i>=0);return on.length?a[on.at(-1)]-a[on[0]]:null}],
 // Jumps. A flight is a stretch of more than .1 s with no wheel loaded.
 flight:['change of the column over the longest flight',(a,m,b)=>{const f=longest(b);return f?a[f[1]]-a[f[0]]:0}],
 landing:['value of the column in the last row of the longest flight, before a wheel is loaded',(a,m,b)=>{const f=longest(b);return f?a[f[1]-1]:null}],
 takeoff:['value of the column at the start of the longest flight',(a,m,b)=>{const f=longest(b);return f?a[f[0]]:null}],
 aloft:['seconds without a loaded wheel in the 1.5 s after the longest flight. The column does not matter',(a,m,b)=>{const f=longest(b);return f?b.slice(f[1],f[1]+RATE*1.5).filter(n=>!n).length/RATE:null}],
 bounce:['largest value of the column in the 1 s after the longest flight',(a,m,b)=>{const f=longest(b);return f?max(...a.slice(f[1],f[1]+RATE+1)):null}]
}
export const flights=b=>{const list=[];let s=-1;for(let i=0;i<=b.length;i++){const off=i<b.length&&!b[i];if(off&&s<0)s=i;if(!off&&s>=0){if(i-s>RATE*.1&&i<b.length)list.push([max(0,s-1),i]);s=-1}}return list}
const longest=b=>flights(b).sort((p,q)=>(q[1]-q[0])-(p[1]-p[0]))[0]
// Measures with `of:"other"` are about the second car or the loose object.
export function measure(series,measures){
 const own=expand(series),far=series.other&&expand(series.other),out={}
 for(const m of measures){
   const col=m.of==='other'?far:own
   const from=m.from??0,on=col.t.map((t,i)=>t>=from-1e-6&&t<=(m.to??Infinity)+1e-6?i:-1).filter(i=>i>=0)
   const pick=k=>{if(!col[k])throw Error('no column '+k);return on.map(i=>col[k][i])}
   const by=m.by??(['flight','landing','takeoff','bounce','aloft'].includes(m.sum)?'grounded':null)
   const v=on.length?sums[m.sum][1](pick(m.column),m,by&&pick(by)):null
   out[m.id]=v===null||!Number.isFinite(v)?null:+v.toFixed(4)
 }
 return out
}
