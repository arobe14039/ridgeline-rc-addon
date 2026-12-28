// Draws the floor piano of floorpiano.js: a felt mat with printed keys that light
// up, and a board that names the song.
import * as T from './node_modules/three/build/three.module.js'
import {NOTES,blackBefore,createPiano,songs,whites} from './floorpiano.js'
import {piano,pianoBoard} from './playthings.js'
import {createRaceFx} from './racefx.js'
const {PI,sin}=Math
const TINTS=[0xe8502c,0xf0a01c,0x25a08c,0x2f6fd8,0x9a50cc]
export function floorPiano({scene,add,mat,paint,shade,box,walnut,cream}){
 const coral=mat(0xd9583a,{roughness:.6}),fx=createRaceFx(()=>0);scene.add(fx.object)
 const {x,z,long,deep,keys}=piano,rim=1.2,head=1.9
 // The mat round the keys, with its name along the top.
 add(new T.PlaneGeometry(long+2*rim,deep+rim+head),mat(0xffffff,{roughness:.95,map:paint(2048,Math.round(2048*(deep+rim+head)/(long+2*rim)),(c,w,h)=>{
   const u=w/(long+2*rim)
   c.fillStyle='#27406e';c.fillRect(0,0,w,h)
   c.strokeStyle='#f0b542';c.lineWidth=.16*u;c.strokeRect(.35*u,.35*u,w-.7*u,h-.7*u)
   c.setLineDash([.4*u,.3*u]);c.strokeStyle='rgba(255,244,220,.5)';c.lineWidth=.05*u;c.strokeRect(.6*u,.6*u,w-1.2*u,h-1.2*u);c.setLineDash([])
   c.fillStyle='#f6ead0';c.font='900 '+1.02*u+'px "Arial Black", Arial, sans-serif';c.textBaseline='middle';c.fillText('FLOOR PIANO',1.3*u,1.16*u)
   const note=(X,Y,s,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(X,Y,s*.3,s*.22,-.4,0,7);c.fill();c.fillRect(X+s*.2,Y-s*.95,s*.1,s*.95);c.beginPath();c.moveTo(X+s*.2,Y-s*.95);c.quadraticCurveTo(X+s*.75,Y-s*.7,X+s*.55,Y-s*.25);c.quadraticCurveTo(X+s*.55,Y-s*.6,X+s*.2,Y-s*.62);c.fill()}
   for(let i=0;i<13;i++)note((12+i*1.75)*u,(1.42+.16*sin(i*2.3))*u,1*u,['#f0704c','#f2b23c','#4fb3a4','#7fa6e8'][i%4])
 })}),x,.04,z-(head-rim)/2,-PI/2)
 shade(x,z-(head-rim)/2,long+2*rim+2,deep+rim+head+2,.012)
 // ---- Keys --------------------------------------------------------------------
 const lit={value:new Float32Array(NOTES)},goal={value:-1},beat={value:0},face=mat(0xffffff,{roughness:.8,map:paint(2048,560,(c,w,h)=>{
   const u=w/keys
   c.fillStyle='#f3ead6';c.fillRect(0,0,w,h)
   for(let i=0;i<keys;i++){
     // A little shade at the edge of each key and a soft worn middle.
     const g=c.createLinearGradient(i*u,0,(i+1)*u,0);g.addColorStop(0,'rgba(90,70,60,.3)');g.addColorStop(.09,'rgba(90,70,60,0)');g.addColorStop(.9,'rgba(90,70,60,0)');g.addColorStop(1,'rgba(90,70,60,.2)')
     c.fillStyle=g;c.fillRect(i*u,0,u,h);c.fillStyle='rgba(60,45,45,.75)';c.fillRect(i*u-3,0,6,h)
     c.fillStyle='rgba(70,60,80,.55)';c.font='800 58px Arial, sans-serif';c.textAlign='center';c.fillText('CDEFGAB'[i%7],(i+.5)*u,h-34)
   }
   for(let b=1;b<keys;b++)if(blackBefore(b)>=0){
     const r=piano.half/(long/keys)*u,H=h*piano.black
     c.fillStyle='rgba(40,25,40,.25)';c.beginPath();c.roundRect(b*u-r+7,-20,2*r,H+28,14);c.fill()
     c.fillStyle='#2a2a38';c.beginPath();c.roundRect(b*u-r,-20,2*r,H+20,12);c.fill()
     c.fillStyle='rgba(150,160,200,.22)';c.beginPath();c.roundRect(b*u-r*.7,-20,1.4*r,H-16,10);c.fill()
   }
 })})
 face.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{keyLit:lit,keyGoal:goal,keyBeat:beat})
   s.fragmentShader=`uniform float keyLit[${NOTES}];uniform float keyGoal,keyBeat;
const int WHITE[${keys}]=int[${keys}](${whites});const int BLACK[${keys}]=int[${keys}](${whites.map((_,b)=>blackBefore(b))});
const vec3 TINT[5]=vec3[5](${TINTS.map(t=>{const c=new T.Color(t);return `vec3(${[c.r,c.g,c.b].map(v=>v.toFixed(4))})`})});
`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float kw=vMapUv.x*${keys}.;int kb=int(floor(kw+.5)),ki=min(int(floor(kw)),${keys-1}),kn=WHITE[ki];
vec2 kp=vec2(abs(fract(kw)-.5)*2.,abs(vMapUv.y-.5)*2.);
if(1.-vMapUv.y<${piano.black}&&kb<${keys}&&BLACK[kb]>=0&&abs(kw-float(kb))<${(piano.half/(long/keys)).toFixed(4)}){kn=BLACK[kb];kp=vec2(0.,abs((1.-vMapUv.y)/${piano.black}-.5)*2.);}
float on=pow(keyLit[kn],.6),soft=(1.-.55*pow(kp.x,4.))*(1.-.5*pow(kp.y,6.));
diffuseColor.rgb=mix(diffuseColor.rgb,TINT[kn%5],on*.92);totalEmissiveRadiance+=TINT[kn%5]*on*.28*soft;
if(float(kn)==keyGoal){float g=(.45+.4*keyBeat);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.62,.08),.35+g*.7);totalEmissiveRadiance+=vec3(1.,.45,.02)*g*.42*soft;}}`)
 }
 face.customProgramCacheKey=()=>'floor-piano'
 const sheet=new T.Mesh(new T.PlaneGeometry(long,deep).rotateX(-PI/2).translate(x,.07,z),face);sheet.receiveShadow=true;scene.add(sheet)
 // ---- Board -------------------------------------------------------------------
 const B=pianoBoard,W=768,H=480
 const screen=paint(W,H,()=>{}),pen=screen.image.getContext('2d')
 for(const s of [-1,1]){box(walnut,B.x+s*2.6,B.foot/2+1.4,B.z-.2,.42,B.foot+2.8,.3);box(coral,B.x+s*2.6,.16,B.z,1,.32,2.2)}
 box(cream,B.x,B.foot+B.h/2,B.z,B.w+.5,B.h+.5,.26)
 add(new T.PlaneGeometry(B.w,B.h),mat(0xffffff,{map:screen,roughness:.85}),B.x,B.foot+B.h/2,B.z+.15)
 let shown=''
 const game=createPiano({sound:(...a)=>api?.key(...a,piano),done:song=>{
   api?.notify('You played '+song.name+'!',piano);api?.cheer(piano)
   fx.ready();for(let k=0;k<3;k++)fx.confetti({x:x+(k-1)*11,y:1,z},34,8)
 }})
 function write(){
   const {song,step,steps,encore}=game,c=pen
   c.fillStyle='#27406e';c.fillRect(0,0,W,H);c.fillStyle='#f0b542';c.fillRect(0,0,W,16);c.fillRect(0,H-16,W,16)
   c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle='#ffd98a';c.font='800 44px Arial, sans-serif';c.fillText(encore?'BRAVO!':'FOLLOW THE GOLD KEY',W/2,96)
   c.fillStyle='#fff4dc';let size=92;do c.font='900 '+(size-=4)+'px "Arial Black", Arial, sans-serif';while(c.measureText(song.name).width>W-70);c.fillText(song.name,W/2,222)
   for(let i=0;i<steps;i++){const X=W/2+(i-(steps-1)/2)*Math.min(58,(W-90)/steps);c.beginPath();c.arc(X,316,i<step?19:15,0,7);c.fillStyle=i<step||encore?'#f2b23c':'rgba(255,244,220,.25)';c.fill()}
   c.fillStyle='#a9c0ea';c.font='700 34px Arial, sans-serif';c.fillText('SONG '+(songs.indexOf(song)+1)+' OF '+songs.length,W/2,412)
   screen.needsUpdate=true
 }
 let api=null,time=0
 return {
   game,
   touch(dt,movers,next){
     api=next;game.update(dt,movers);fx.update(dt)
     const text=game.song.name+game.step+game.encore
     if(text!==shown){shown=text;write()}
     lit.value.set(game.lit);goal.value=game.next;time+=dt;beat.value=sin(time*4.4)
   }}
}
