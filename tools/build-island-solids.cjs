// What stands in the middle of the race tracks (toaster, stump, pillar, ring tower,
// arrow signs) is solid as it is drawn. This cuts the drawn meshes into upright
// discs and writes app/raceislands.js. Run it again after changing any of them:
//   GAME_URL=http://localhost:3100 CHROMIUM=/path node tools/build-island-solids.cjs [course ...]
// Courses that are not named keep their discs.
const fs=require('fs'),path=require('path'),open=require('./course-page.cjs')
const file=path.join(__dirname,'../ridgeline/app/raceislands.js'),HIGH=6,DEEP=.35
const script=`window.islandMeshes=(HIGH)=>{
 const {layout:l,loose=[]}=raceCourses[course],out=[],height=stages[course].height
 for(const [from,to,half] of l.islands){
   const list=[];out.push(list)
   triangles((name,soft,...t)=>{
     if(soft)return
     let above=false
     for(let k=0;k<9;k+=3){
       const s=l.near(t[k],t[k+2]);if(!s)return
       const d=s.p.distance+s.along;if(d<from-7||d>to+7||Math.abs(s.off)>half+1.6)return
       // The ramp beside it is road.
       if(l.kickers.some(([a,b,,lo,hi])=>d>a-1&&d<b+3&&s.off>lo-.7&&s.off<hi+.7))return
       if(t[k+1]-l.level(s.p,s.off)>.16)above=true
     }
     if(!above||Math.min(t[1],t[4],t[7])>l.level(l.beside(from).p,0)+HIGH)return
     if(loose.some(o=>Math.hypot(o.x-t[0],o.z-t[2])<.75))return
     list.push(...t.map(v=>+v.toFixed(3)))
   })
 }
 return out
}`
// Triangles that touch, seen from above, belong together.
const groups=T=>{
 const CELL=.25,own=new Map(),up=[],root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},of=[]
 for(let t=0;t<T.length;t+=9){
   const id=up.push(up.length)-1;of.push(id)
   const p=[0,3,6].map(k=>[T[t+k],T[t+k+2]]),n=Math.ceil(Math.max(...p.map((a,i)=>Math.hypot(a[0]-p[(i+1)%3][0],a[1]-p[(i+1)%3][1])))/CELL*1.5)||1
   for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
     const a=i/n,b=j/n,c=1-a-b,key=Math.floor((p[0][0]*c+p[1][0]*a+p[2][0]*b)/CELL)+','+Math.floor((p[0][1]*c+p[1][1]*a+p[2][1]*b)/CELL)
     if(own.has(key))up[root(id)]=root(own.get(key));else own.set(key,id)
   }
 }
 const all=new Map();of.forEach((id,i)=>{const r=root(id);if(!all.has(r))all.set(r,[]);all.get(r).push(...T.slice(i*9,i*9+9))})
 return [...all.values()]
}
;(async()=>{
 const {fill}=await import('./build-solids.mjs'),old=fs.existsSync(file)?(await import(file)).islandSolids:{},wanted=process.argv.slice(2).map(Number),out={...old}
 for(const c of wanted.length?wanted:[5,6,7,8]){
   const {browser,page}=await open(c,script,{level:'high'}),islands=await page.evaluate(h=>islandMeshes(h),HIGH);await browser.close()
   out[c]=[]
   for(const T of islands)for(const g of groups(T)){
     const x=[],y=[],z=[];for(let i=0;i<g.length;i+=3){x.push(g[i]);y.push(g[i+1]);z.push(g[i+2])}
     const least=a=>a.reduce((m,v)=>Math.min(m,v),1e9),most=a=>a.reduce((m,v)=>Math.max(m,v),-1e9)
     const box=[least(x),most(x),least(z),most(z)],floor=least(y),wide=Math.hypot(box[1]-box[0],box[3]-box[2]),cell=wide>6?.1:.07,top=Math.min(most(y)+cell*3,floor+HIGH+1),P=[...g]
     if(wide<.3)continue
     // A lid above and a floor below, so that what is open there still counts as full.
     for(const h of [floor-DEEP,top]){const [a,b,c,d]=box;P.push(a,h,c,b,h,c,b,h,d,a,h,c,b,h,d,a,h,d)}
     const flat=P.map((v,i)=>i%3===1?Math.min(v,top):v),discs=fill({positions:flat,index:flat.slice(flat.length/3*2).map((_,i)=>i)},{cell,most:wide>6?18:12,left:.04,differ:c===5&&wide>6?.05:wide>6?.4:.3,fine:floor+(c===5?2.1:3.4)})
     const kept=discs.filter(d=>d[3]>floor-DEEP+cell*1.6&&d[4]<top-cell*.6);out[c].push(...kept.map(d=>d[3]<floor+.3?[...d.slice(0,3),+(floor-DEEP).toFixed(3),d[4]]:d))
     console.log('course',c,'at',((box[0]+box[1])/2).toFixed(1),((box[2]+box[3])/2).toFixed(1),(box[1]-box[0]).toFixed(1)+' x '+(box[3]-box[2]).toFixed(1),g.length/9,'triangles',kept.length,'discs')
   }
 }
 const text=Object.entries(out).map(([c,l])=>` ${c}:${JSON.stringify(l.map(d=>d.map(v=>+v.toFixed(2))))}`)
 fs.writeFileSync(file,`// Made by tools/build-island-solids.cjs: what stands in the middle of each race\n// track as upright discs, [x, z, radius, bottom, top].\nexport const islandSolids={\n${text.join(',\n')}\n}\n`)
})()
