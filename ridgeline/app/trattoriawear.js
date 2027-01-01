// What the things on the dinner table are made of (version 34). The web game draws all of them in one glazed material; here each colour of each dish gets a surface of
// foodkit.js: willow, bread crust, tomato skin, papery garlic, linen, wood, wax; forks and brass become metal. lib.cjs puts this into trattoria.js and pizzascape.js.
import * as T from './node_modules/three/build/three.module.js'
import {foodMaterials,F,C,surfaceOf,SKIN,SHELL,CRUST,SPONGE,CHEESE,FIBRE,PEEL,GLAZE,CREAM,LEAFY,LINEN,WOOD,PAPER,ROPE,WAX,PAINTED,FACE,FELT} from './foodkit.js'
const {sin,cos,max,min,abs,hypot,atan2}=Math,STEEL=-1,BRASS=-2,OWN=0
const hash=(x,y,z)=>{const v=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v)},soft=t=>t*t*(3-2*t)
const noise=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=soft(x-X),b=soft(y-Y),c=soft(z-Z);let s=0;for(let i=0;i<8;i++){const u=i&1,v=i>>1&1,w=i>>2;s+=hash(X+u,Y+v,Z+w)*(u?a:1-a)*(v?b:1-b)*(w?c:1-c)}return s}
const LEAFS=F(LEAFY,1.5,1),STEM=F(FIBRE,1.2,1),TIMBER=C(WOOD,1,1.8),CLOTH=C(LINEN,1.1,1.1),WILLOW=C(ROPE,1.1,.7),CRUSTY=F(CRUST,2.6,1.1),CLAYPOT=F(SHELL,3,1.8),GRAPE=F(SKIN,1.5,1.35),TOMATO=F(SKIN,2.4,.62),DOUGH=F(CREAM,2.6,1.6),PASTA=F(SKIN,1.4,1.5)
// By the names in trattoria.js's `ink`.
const ALL={leaf:LEAFS,pale:LEAFS,basil:LEAFS,straw:WILLOW,reed:WILLOW,wax:C(WAX,1,2),walnut:TIMBER,oak:TIMBER,honey:TIMBER,terracotta:CLAYPOT,clay:CLAYPOT,crust:CRUSTY,toast:CRUSTY,crumb:F(SPONGE,1.1,1.1),pasta:PASTA,noodle:PASTA,sauce:F(GLAZE,1.6,.8),meat:F(CRUST,1.3,1.3),cheese:F(CHEESE,3,1),garlic:C(PAPER,.8,1.7),steel:STEEL,brass:BRASS,skin:C(FACE,1,2)}
const OF={garlic:{crumb:C(PAPER,.8,1.3)},
 colander:{noodle:PASTA},pastamaker:{reed:TIMBER},pastasheet:{pasta:DOUGH,noodle:DOUGH},flour:{white:F(CREAM,3,2)},grapes:{walnut:STEM},
 candle:{red:C(ROPE,1.1,.4),bottle:F(GLAZE,5,.5)},cook:{white:CLOTH,red:CLOTH,deep:CLOTH,green:CLOTH,oak:TIMBER},tomatoes:{tomato:TOMATO,green:STEM},
 mozzarella:{white:F(CREAM,2.4,.7)},cruet:{oil:F(GLAZE,4,.3)},napkin:{red:CLOTH,cream:CLOTH,deep:CLOTH},bread:{cream:CLOTH},chair:{teal:C(PAINTED,1.1,3),cream:C(PAINTED,1.1,3)},parmesan:{pasta:F(CHEESE,1,1.4)}}
// Colours by place, over what the web game gives: [r,g,b] of the corner in linear light, its place in the dish.
const mixTo=(c,r,g,b,t)=>{c[0]+=(r-c[0])*t;c[1]+=(g-c[1])*t;c[2]+=(b-c[2])*t}
const TONE={
 grapes:(c,x,y,z)=>{const n=noise(x*1.7,y*1.7,z*1.7),m=noise(x*5+3,y*5,z*5);mixTo(c,.42,.40,.62,.55*max(0,n-.38)*1.5*(.6+.4*m));mixTo(c,.30,.03,.10,.35*max(0,.42-n))},
 tomatoes:(c,x,y,z)=>{const n=noise(x*.8,y*.8,z*.8),s=noise(x*3.2,y*.6,z*3.2);mixTo(c,.86,.22,.03,.42*max(0,n-.45)*2);mixTo(c,.45,.02,.012,.3*max(0,.5-s)*2)},
 bread:(c,x,y,z)=>{const n=noise(x*1.1,y*1.4,z*1.1);mixTo(c,.30,.10,.025,.45*max(0,n-.5)*2)}}
const EVERY=(c,x,y,z,s)=>{if(s>0){const n=noise(x*.9+9,y*.9,z*.9)-.5,k=1+.22*n;c[0]*=k;c[1]*=k*(1-.04*n);c[2]*=k*(1-.1*n)}}
let ink=null,names=null,id=null
// Called by trattoria.js: `wear(name)` before a dish is built, `surf(colour)` for every piece of it.
export const wear=(name,colours)=>{id=name;ink=colours;names??=new Map(Object.entries(ink).map(([k,v])=>[v,k]))}
export const surf=color=>{if(!id||typeof color!=='number')return OWN;if(id==='grapes'&&!names.has(color))return GRAPE;if(id==='tomatoes'&&color===0xe56a2c)return TOMATO;if(id==='bread'&&color===0xd99a4c)return CRUSTY
 const n=names.get(color);return n===undefined?OWN:OF[id]?.[n]??ALL[n]??OWN}
export const tone=(g,name)=>{const P=g.attributes.position,Q=g.attributes.color,S=g.attributes.surf,f=TONE[name],c=[0,0,0];for(let i=0;i<P.count;i++){const s=S.getX(i);if(s<=0)continue;c[0]=Q.getX(i);c[1]=Q.getY(i);c[2]=Q.getZ(i);const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(f&&(name!=='bread'||s===CRUSTY)&&s!==LEAFS&&s!==STEM)f(c,x,y,z);EVERY(c,x,y,z,s);Q.setXYZ(i,...c)}return g}
// Lays a merged shape down: what keeps the web game's glaze through `slim`, the rest in the shared materials. `mat` is the web game's.
let metals=null
export function laid(g,{add,slim,clay,mat}){
 metals??=[mat(0xc3c8ce,{metalness:1,roughness:.24}),mat(0xe0ad52,{metalness:1,roughness:.24})]
 if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()])
 const S=g.attributes.surf,I=g.index.array,part=[[],[],[],[],[]],M=foodMaterials() // own, steel, brass, food, craft
 for(let i=0;i<I.length;i+=3){const s=S.getX(I[i]);part[s===OWN?0:s<0?-s:surfaceOf(s)[0]>15?4:3].push(I[i],I[i+1],I[i+2])}
 part.forEach((l,n)=>{if(!l.length)return;const map=new Map(),ix=l.map(i=>{let j=map.get(i);if(j===undefined)map.set(i,j=map.size);return j}),o=new T.BufferGeometry()
  for(const k of n===0?['position','normal','color','gloss']:n<3?['position','normal']:['position','normal','color']){const a=g.attributes[k],d=a.itemSize,r=new Float32Array(map.size*d);for(const [i,j] of map)for(let e=0;e<d;e++)r[j*d+e]=a.array[i*d+e];o.setAttribute(k,new T.BufferAttribute(r,d))}
  if(n>2){const r=new Float32Array(map.size*2);for(const [i,j] of map){const [t,size,gloss]=surfaceOf(S.getX(i));r[j*2]=t%16+min(.98,gloss*.49);r[j*2+1]=size}o.setAttribute('finish',new T.BufferAttribute(r,2))}
  if(n===1||n===2)o.setAttribute('uv',new T.BufferAttribute(new Float32Array(map.size*2),2))
  o.setIndex(ix);add(n?o:slim(o),[clay,...metals,M.food,M.craft][n],0,0,0)})
}
