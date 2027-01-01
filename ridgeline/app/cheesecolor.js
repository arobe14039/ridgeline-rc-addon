// The colors of cheesewedge.mjs, by place: pale and dry where air and wheels were, deep and wet in the eyes, a rind on one side.
import {noise,st,mix} from './cheesewedge.js'
const lin=h=>[16,8,0].map(b=>{const v=(h>>b&255)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),to=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const BODY=lin(0xefb236),PALE=lin(0xf6d06c),DEEP=lin(0xdf8e1c),EYE=lin(0xc8700f),RIND=lin(0x8e4a1c),RIND2=lin(0xb56d2a),DUST=lin(0xb99a62)
const {abs,max,min}=Math
export function dress(w,{pos,nor},rind=1,half=5.7){
 const color=[],gloss=[],n=pos.length/3
 for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],ny=nor[i*3+1],[deep,lip]=w.eyeAt(x,y,z),v=-z,h=w.top(v)
  const a=noise(x/3.4+y*.3,z/3.4,31),b=noise(x/.9+y,z/.9-y*.7,32),up=st(.5,.9,ny)
  let c=to(BODY,DEEP,.34*st(-.1,.9,a)+.12*b*(b>0?1:0));c=to(c,PALE,.5*st(.0,.8,-a)*(.5+.5*up)+.14*st(.2,.9,-b))
  // Worn, dry edges; low down on the flanks it has soaked up what lies on the table.
  const edge=st(.42,.06,abs(half-abs(x)))*st(.45,.05,abs(h-y));c=to(c,PALE,.6*edge*(1-deep));c=to(c,DUST,.45*st(.34,.0,y)*(1-up*.6))
  c=to(c,PALE,.55*lip*(1-deep));c=to(c,EYE,.82*deep)
  const r=x*rind>0?st(half-.34+.10*noise(z/1.3,y*2,33),half-.12,abs(x))*(1-deep*.7):0;if(r)c=to(c,to(RIND,RIND2,.5+.5*noise(z/1.6,y/.5,34)),r)
  color.push(...c.map(q=>max(.01,min(1,q))));gloss.push(max(.4,min(1.7,1.12+.22*a+.12*b+.3*edge-.42*deep+.25*r)))}
 return {color,gloss,size:1.5}}
