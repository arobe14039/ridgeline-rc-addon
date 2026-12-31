// The light in the Kitchen's room, worked out in the shader. Made by tools/kitchen-room/pack.mjs, do not edit.
export default "\n\
varying vec3 at,facing,tint;varying float kind;\n\
uniform float Dusk;uniform float time;uniform sampler2D noise;uniform vec3 low,high,sun,lampAt[23],lampColor[23];uniform vec4 pane[4];\n\
#include <common>\n\
#include <fog_pars_fragment>\n\
float grainLines(vec2 p){\n\
 float bend=texture2D(noise,p*vec2(.011,.0017)).r*7.+texture2D(noise,p*vec2(.05,.004)).r*1.2,r=fract(p.x*.16+bend);\n\
 return smoothstep(0.,.6,r)*smoothstep(1.,.82,r);\n\
}\n\
void main(){\n\
 vec3 n=normalize(facing),c=tint,q=abs(n);float gloss=.0;\n\
 vec2 flatUv=q.y>.6?at.xz:q.x>q.z?at.zy:at.xy;\n\
 if(kind<.5){}\n\
 else if(kind<2.5){\n\
  vec2 g=q.y>.6?(kind<1.5?at.xz:at.zx):(kind<1.5?flatUv:flatUv.yx);\n\
  float line=grainLines(g);c*=1.06-.26*line;c*=vec3(1.,1.-.03*line,1.-.08*line);gloss=.25;\n\
 }else if(kind<3.5){\n\
  // Glazed tiles in a running bond. Each one its own tone.\n\
  vec2 g=flatUv/vec2(7.4,3.7);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),f=abs(fract(g)-.5);\n\
  float tone=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453),w=max(fwidth(g.x),fwidth(g.y));\n\
  float joint=max(smoothstep(.485-w*.5-.01,.485+w*.5,f.x),smoothstep(.465-w*.7-.015,.465+w*.7,f.y));\n\
  c*=.78+.42*tone;c=mix(c,c*c*1.2+vec3(.02,.05,.06)*tone,.4*step(.8,tone));c=mix(c,vec3(.62,.58,.5),joint*.8);gloss=.8*(1.-joint);\n\
 }else if(kind<4.5){\n\
  // Floor: large slabs laid on the diagonal, two tones.\n\
  vec2 g=vec2(at.x+at.z,at.x-at.z)/27.,f=abs(fract(g)-.5);float w=max(fwidth(g.x),fwidth(g.y));\n\
  float odd=mod(floor(g.x)+floor(g.y),2.);c=mix(c,vec3(.24,.06,.025),odd);\n\
  c*=.86+.3*texture2D(noise,at.xz*.006).r;c=mix(c,vec3(.05,.035,.04),max(smoothstep(.485-w,.49,f.x),smoothstep(.485-w,.49,f.y)));gloss=.35;\n\
 }else if(kind<5.5){gl_FragColor=vec4(c*2.4,1.);\n\
  #include <tonemapping_fragment>\n\
  #include <colorspace_fragment>\n\
  return;\n\
 }else if(kind<6.5){\n\
  // Outside: evening sky over painted trees. No fog, always bright.\n\
  {vec3 keep=c;{\n\
#define SAT(v) clamp(v,0.,1.)\n\
#define KN(u,gx,gy) textureGrad(noise,u,gx,gy).r\n\
 vec3 p=at,x=dFdx(at),y=dFdy(at);\n\
#undef KH\n\
#define KH(u,s,g) KN((u)*(s),vec2((g)*(s),0),vec2(0,(g)*(s)))\n\
#undef KR\n\
#define KR(n) fract(sin((n)*12.9898+4.1)*43758.5453)\n\
// Leaves in three layers, a leaf to a cell of S metres, each with a light and a dark half: o is their brightness, dark where one looks in between them.\n\
#undef KLEAF\n\
#define KLEAF(u,ww,S,o) {float s0=(ww)/(S);o=.22;for(int l0=0;l0<3;l0++){float f1=float(l0);vec2 g0=vec2((u).x+(u).y*.4*(f1-1.),(u).y-(u).x*.3*(f1-1.))/(S)+f1*vec2(3.7,1.9),i0=floor(g0),f0=fract(g0)-.5;float k0=KR(i0.x*1.7+i0.y*9.1+f1*31.),a0=k0*6.283;f0-=.09*vec2(cos(a0*3.),sin(a0*5.));vec2 v0=vec2(cos(a0)*f0.x+sin(a0)*f0.y,cos(a0)*f0.y-sin(a0)*f0.x);o=mix(o,(.42+.20*f1)*mix(.80,1.18,smoothstep(-.04-s0,.04+s0,v0.y))*(.75+.5*fract(k0*7.)),smoothstep(s0+.05,-s0-.01,abs(v0.y)-.24*(1.-5.6*v0.x*v0.x))*SAT(1.5-s0*1.6));}o=mix(o,.52,SAT(s0*1.3-.3));}\n\
vec3 d=normalize(p-cameraPosition),c;float pix=max(length(x),length(y))/max(distance(p,cameraPosition),.1),dx=min(d.x,-.03);d.x=dx;\n\
float el=d.y/length(d.xz);\n\
c=mix(vec3(1.22,1.06,.88),vec3(.36,.64,1.12),smoothstep(-.05,.8,el));c+=vec3(.22,.17,.08)*exp(-9.*max(el,0.));\n\
// The evening (RidgeLight.cpp sets Dusk): fields and trees fall under a blue tint at the end, so the night's sky goes in here divided by it.\n\
vec3 blue=vec3(.055,.10,.21);\n\
if(Dusk>0.){\n\
 vec3 sky=mix(vec3(.13,.085,.17),vec3(.014,.034,.125),smoothstep(-.02,.42,el))+vec3(.46,.15,.025)*exp(-12.*max(el,0.));\n\
 vec2 sg=vec2(d.z/-d.x,el)*26.,si=floor(sg),sf=fract(sg)-.5;float sk=KR(si.x+si.y*57.);sf-=.6*(vec2(KR(si.x*3.+si.y),KR(si.y*5.+si.x))-.5);\n\
 float sr=max(.05,pix*38.);if(sk>.62)sky+=vec3(.75,.85,1.1)*smoothstep(sr,0.,length(sf))*(.35+.65*fract(sk*19.))*smoothstep(.10,.35,el)*(.75+.25*sin(time*(1.+sk*2.)+sk*90.));\n\
 float md=length(d-normalize(vec3(-.80,.44,-.41)));sky=mix(sky,vec3(1.7,1.55,1.2)*(.88+.24*KN(d.zy*2.7,vec2(pix,0),vec2(0,pix))),smoothstep(.038+pix,.038-pix,md));sky+=vec3(.10,.13,.22)*exp(-md*9.);\n\
 c=mix(c,pow(max(sky/(.8*blue),0.),1./vec3(1.45,1.4,1.3)),Dusk);\n\
}\n\
for(int L=0;L<3;L++){\n\
 float X=L==0?-6000.:(L==1?-900.:-430.),W=L==0?3300.:(L==1?210.:330.),t=(X-cameraPosition.x)/dx,w=t*pix;vec2 h=vec2(cameraPosition.z+d.z*t,cameraPosition.y+d.y*t);\n\
 if(L==1){\n\
  float t1=(-3600.-cameraPosition.x)/dx,w1=t1*pix+1.,z1=cameraPosition.z+d.z*t1,y1=cameraPosition.y+d.y*t1;\n\
  float r1=170.+190.*sin(z1*.0011+1.)+90.*sin(z1*.0027+.4);c=mix(c,mix(vec3(.50,.66,.62),vec3(.62,.78,.52),smoothstep(-300.,0.,y1-r1)),smoothstep(w1,-w1,y1-r1));\n\
  t1=(-1900.-cameraPosition.x)/dx;w1=t1*pix+.5;z1=cameraPosition.z+d.z*t1;y1=cameraPosition.y+d.y*t1;\n\
  r1=20.+80.*sin(z1*.0021+2.6)+26.*sin(z1*.0061);float bump=12.*sqrt(abs(sin(z1*.021)))+7.*sqrt(abs(sin(z1*.053+1.))),hedge=smoothstep(w1,-w1,y1-r1-bump);\n\
  c=mix(c,vec3(.30,.46,.27),hedge);float strip=smoothstep(.3,.7,KR(floor((z1+(y1-r1)*1.4)*.0045)));\n\
  c=mix(c,mix(vec3(.50,.62,.26),vec3(.78,.70,.30),strip),smoothstep(w1,-w1,y1-r1));\n\
  if(d.y<-.0005){float tg=(-36.-cameraPosition.y)/d.y;vec2 q=vec2(cameraPosition.x+dx*tg,cameraPosition.z+d.z*tg);if(q.x>-1900.){float fg=smoothstep(-300.,-1900.,q.x),wg=tg*pix/max(-d.y,.02),m1=smoothstep(-.25,.25,sin(q.y*.07+q.x*.02))*SAT(1.-wg*.02);\n\
   vec3 g=mix(vec3(.30,.52,.16),vec3(.42,.64,.20),mix(.5,m1,SAT(1.-wg*.02)));g*=.86+.28*KH(q,.011,wg);c=mix(g,vec3(.52,.64,.34),fg);}}\n\
 }\n\
 for(int j=-1;j<=1;j++){\n\
  float id=floor(h.x/W)+float(j)+float(L)*37.,cz=(floor(h.x/W)+float(j)+.5+.5*(KR(id)-.5))*W,k1=KR(id+7.3);\n\
  if(L==2&&k1<.25)continue;\n\
  float R=L==0?300.+260.*k1:(L==1?52.+26.*k1:78.+30.*k1),cy=L==0?1500.+1700.*KR(id+3.1):-36.+R*(L==1?1.5:1.75);if(L==0)cz+=time*14.-3300.*floor(time*14./3300.);\n\
  vec2 q=vec2(h.x-cz,h.y-cy);if(abs(q.x)>R*2.3||abs(q.y)>R*2.1)continue;\n\
  if(L>0){float bw=R*.085*(1.+.6*smoothstep(0.,-R*1.4,q.y));c=mix(c,vec3(.34,.22,.13)*(q.x>0.?1.15:.7),smoothstep(w,-w,abs(q.x)-bw)*step(q.y,0.)*smoothstep(-w,w,h.y+36.));}\n\
  float nz=L==0?KH(h,.0011,w)-.5:KH(h,.021,w)-.5;float best=1e9;vec2 n=vec2(0,0);\n\
  for(int i=0;i<7;i++){\n\
   float a1=float(i)*2.4+k1*6.,rr=R*(L==0?.34+.26*KR(id+float(i)*1.7):.44+.16*KR(id+float(i)*1.7));vec2 o=L==0?vec2((float(i)-3.)*.42*R,rr*.72-abs(float(i)-3.)*.04*R):vec2(cos(a1)*R*.52,sin(a1)*R*.42);\n\
   if(i==6&&L>0){o=vec2(0,0);rr=R*.72;}\n\
   vec2 v1=q-o;float e1=length(v1)-rr;if(e1<best){best=e1;n=v1/rr;}\n\
  }\n\
  best+=nz*R*(L==0?.12:.34);if(L==0){best=max(best,-q.y*.8-nz*R*.35);n=mix(n,vec2(q.x/(R*1.7),q.y/(R*.75)-.35),.8);}\n\
  float on=smoothstep(w+(L==0?20.:.4),L==0?-R*.22:-w,best),sh=SAT(.5+.5*dot(n,normalize(vec2(.45,.8)))+nz*.55);\n\
  vec3 leaf=L==0?mix(vec3(1.05,.95,.98),vec3(1.75,1.6,1.4),smoothstep(.2,.8,sh)):mix(vec3(.09,.20,.10),mix(vec3(.30,.48,.14),vec3(.62,.70,.22),KR(id+9.)),0.);\n\
  if(L>0&&on>0.){float lv;KLEAF(q,w,(L==1?9.:5.2),lv)leaf=mix(vec3(.07,.17,.07),mix(vec3(.30,.48,.14),vec3(.60,.68,.22),KR(id+9.)*.6+.4*sh),SAT(lv*(.25+1.25*smoothstep(.1,.95,sh))));}\n\
  if(L==1)leaf=mix(leaf,vec3(.60,.72,.52),.2);\n\
  if(L==2&&KR(id+5.)>.45){vec2 ap=q/13.,ai=floor(ap),af=fract(ap)-.5-.3*(vec2(KR(ai.x+ai.y*7.),KR(ai.x*3.+ai.y))-.5);float al=length(af)-.17;if(KR(ai.x*5.+ai.y*11.)>.55)leaf=mix(leaf,vec3(.92,.16,.08)*(1.1-1.6*dot(af,vec2(-.6,-1.))),smoothstep(w*.08,-w*.08,al));}\n\
  c=mix(c,leaf,on*(L==0?.92:1.));\n\
 }\n\
}\n\
// A white picket fence, flowers before it.\n\
float tf=(-310.-cameraPosition.x)/dx,wf=tf*pix;vec2 hf=vec2(cameraPosition.z+d.z*tf,cameraPosition.y+d.y*tf);\n\
float cell=(fract(hf.x/7.)-.5)*7.,top=6.-1.1*abs(cell);\n\
float pk=smoothstep(wf,-wf,max(abs(cell)-2.3,hf.y-top))*smoothstep(-wf,wf,hf.y+36.),rl=max(smoothstep(wf,-wf,abs(hf.y+3.)-1.7),smoothstep(wf,-wf,abs(hf.y+25.)-1.7));\n\
c=mix(c,vec3(.86,.80,.74)*.72,rl);c=mix(c,vec3(1.12,1.04,.94)*(cell>1.5?.78:1.),pk);\n\
float tb=(-296.-cameraPosition.x)/dx,wb=tb*pix;vec2 hb=vec2(cameraPosition.z+d.z*tb,cameraPosition.y+d.y*tb);\n\
wb+=.10; // a little soft, as far things are for a small camera\n\
float bh=-14.+7.*sin(hb.x*.031)+5.*sqrt(abs(sin(hb.x*.11)))+8.*(KH(hb,.013,wb)-.5),lv;\n\
if(hb.y<bh+4.){\n\
 // Round lumps of leaves, lit from the upper right (the slope of the noise) and dark at the foot.\n\
 KLEAF(hb,wb,2.1,lv)\n\
 float ball=SAT(.5+3.2*(KH(hb,.017,max(wb,.5))-KH(hb+vec2(2.6,3.8),.017,max(wb,.5)))+1.6*(KH(hb,.041,max(wb,.3))-KH(hb+vec2(1.1,1.7),.041,max(wb,.3)))),tall=SAT((hb.y+36.)/(bh+36.));\n\
 float lit=SAT(ball*(.35+.75*tall));\n\
 vec3 bush=mix(vec3(.045,.13,.055),mix(vec3(.26,.46,.14),vec3(.52,.64,.20),lit),SAT(lv*(.45+.95*lit)));\n\
 float bu=smoothstep(wb+.3,-wb,hb.y-bh-(lv-.5)*2.6);c=mix(c,bush,bu);\n\
 // Flowers in groups, two sizes, each with a shadow below, rounded petals and a raised middle.\n\
 for(int F=0;F<2;F++){\n\
  float size=F==0?6.3:4.1;vec2 fp=hb/size+float(F)*vec2(.37,.61),fi=floor(fp);float fk=KR(fi.x*3.+fi.y*17.+float(F)*5.),fz=.5+.5*fract(fk*31.);if(fract(fk*3.7)<.3)continue;\n\
  vec2 mid=(fi+.5-float(F)*vec2(.37,.61))*size;if(KH(mid,.019,1.)<.50+.1*fract(fk*7.)||mid.y>bh-1.2||mid.y<-34.)continue;\n\
  vec2 ff=fract(fp)-.5-.42*(1.25-fz)*(vec2(KR(fi.x+fi.y*13.),KR(fi.x*7.+fi.y))-.5);ff.y*=1.1+.45*fract(fk*13.);float ws=wb/size;\n\
  c*=1.-.45*smoothstep(.36*fz+ws,.12*fz,length(ff+vec2(.05,.10)));\n\
  float fa=atan(ff.y,ff.x)+fk*9.,fl=length(ff)/fz,petals=(fk>.5)?5.:8.,edge=.27+.055*cos(fa*petals);\n\
  vec3 fc=(fract(fk*5.)>.72)?vec3(1.15,.68,.10):((fract(fk*5.)>.48)?vec3(1.05,.30,.38):((fract(fk*5.)>.22)?vec3(1.12,1.04,.92):vec3(.56,.33,.82)));\n\
  fc*=(.62+.55*smoothstep(.03,.26,fl))*(.86+.16*cos(fa*petals))*(.80+.9*SAT(.25+dot(ff,vec2(.7,1.1))))*(.6+.5*lit);\n\
  fc=mix(fc,vec3(.95,.56,.08)*(.8+1.6*SAT(.3+dot(ff,vec2(2.,3.)))),smoothstep(.095+ws,.075-ws,fl));\n\
  c=mix(c,fc,smoothstep(edge+ws/fz+.02,edge-ws/fz,fl));\n\
 }\n\
}\n\
// Before the bushes the lawn goes on up to the house, on the real ground, with a few daisies.\n\
if(hb.y<-36.&&d.y<0.){\n\
 float tg=(-36.-cameraPosition.y)/d.y;vec2 q=vec2(cameraPosition.z+d.z*tg,cameraPosition.x+dx*tg);float wg=tg*pix/max(-d.y,.05);\n\
 float blades=mix(.5,KN(vec2(q.x*.30,q.y*.055),vec2(wg*.3,0),vec2(0,wg*.055)),SAT(1.4-wg*.25)),soft=KH(q,.009,wg);\n\
 vec3 lawn=mix(vec3(.13,.30,.07),vec3(.44,.62,.19),SAT(.25+(blades-.5)*1.5+(soft-.5)*.9+.12*smoothstep(-.3,.3,sin(q.x*.11))));\n\
 lawn*=mix(.45,1.,smoothstep(-296.,-284.,q.y)); // the bushes' shade\n\
 vec2 dp=q/9.,di=floor(dp),df=fract(dp)-.5;float dk=KR(di.x*5.3+di.y*3.1);df-=.5*(vec2(dk,fract(dk*17.))-.5);float dw=wg/9.,dl=length(df);\n\
 if(dk>.45)lawn=mix(lawn,mix(vec3(1.1,1.05,.96),vec3(1.,.62,.1),smoothstep(.05+dw,.04-dw,dl)),smoothstep(.12+dw,.10-dw,dl-.015*cos(atan(df.y,df.x)*8.))*SAT(1.6-dw*4.));\n\
 c=mix(c,lawn,smoothstep(-36.+wb,-36.-wb,hb.y));\n\
}\n\
c=pow(c,vec3(1.45,1.4,1.3))*.8;\n\
if(Dusk>0.){\n\
 // String lights along the fence, and fireflies over the flowers.\n\
 float bi=floor(hf.x/15.),lit=0.;\n\
 for(int b=-1;b<=1;b++){float bz=(bi+float(b)+.5)*15.,sag=fract(bz/105.)-.5,e1=length(hf-vec2(bz,7.+44.*sag*sag));lit+=1.5*smoothstep(1.3+wf,1.1-wf,e1)+.30*exp(-e1*.32);}\n\
 float wire=fract(hf.x/105.)-.5;c=mix(c,vec3(.02,.02,.02),smoothstep(.35+wf,.15,abs(hf.y-9.-44.*wire*wire))*Dusk*.8);\n\
 vec2 gi=floor(hb/30.);float fly=0.;\n\
 for(int gx=-1;gx<=1;gx++)for(int gy=-1;gy<=1;gy++){\n\
  vec2 gc=gi+vec2(float(gx),float(gy));float gk=KR(gc.x*3.7+gc.y*11.3);if(gk<.45||gc.y<-1.5||gc.y>1.5)continue;\n\
  vec2 at=(gc+.5)*30.+11.*vec2(sin(time*(.31+gk*.3)+gk*50.),cos(time*(.23+gk*.4)+gk*80.));float e1=length(hb-at),on=pow(max(sin(time*(.7+gk)+gk*60.),0.),3.);\n\
  fly+=on*(1.3*smoothstep(.75+wb,.55-wb,e1)+.28*exp(-e1*.55));}\n\
 c=c*mix(vec3(1.,1.,1.),blue,Dusk)+Dusk*(lit*vec3(1.5,.78,.27)+fly*vec3(.85,1.25,.25));\n\
}\n\
\n\
 keep=c;}c=keep;}\n\
  gl_FragColor=vec4(c,1.);\n\
  #include <tonemapping_fragment>\n\
  #include <colorspace_fragment>\n\
  return;\n\
 }else if(kind<7.5){c*=.95+.1*smoothstep(-.4,.4,sin(flatUv.x*2.2));}\n\
 else if(kind<8.5){c*=.93+.1*smoothstep(-.3,.3,sin(flatUv.y*.55));}\n\
 else if(kind<9.5)gloss=1.;\n\
 else if(kind>11.5){vec2 f=flatUv;float w=max(length(dFdx(f)),length(dFdy(f)))*.7;\n\
#ifndef SAT\n\
#define SAT(v) clamp(v,0.,1.)\n\
#endif\n\
{vec2 g=vec2(fract(f.x/9.)*9.-4.5,f.y);float col=floor(f.x/9.);\n\
 float wide=smoothstep(2.9+w,2.9-w,abs(g.x)),pin=smoothstep(.09+w,.09-w*.4,abs(abs(g.x)-3.35))*SAT(1.2-w*3.);\n\
 c*=mix(.93,1.05,wide);c=mix(c,c*vec3(.62,.74,.72),pin*.55);\n\
 g.y+=5.5*fract(col*.5)*2.;float row=floor(g.y/11.),fade=SAT(1.3-w*2.2);g.y=g.y-row*11.-5.5;g.x*=1.-4.*fract((row+col)*.5);\n\
 float stem=smoothstep(.11+w,.11-w*.5,abs(g.x-.28*sin(g.y*1.1-.4)))*step(-3.1,g.y)*step(g.y,1.3),leaf=0.;\n\
 for(int i=0;i<3;i++){float s=i==1?-1.:1.;vec2 q=g-vec2(s*.78,-2.1+float(i)*.95);q=vec2(q.x*.8+s*q.y*.6,s*-q.x*.6+q.y*.8);leaf=max(leaf,smoothstep(1.+w*2.,1.-w*2.,length(q*vec2(1.35,3.1))+.35*abs(q.x)));}\n\
 c=mix(c,vec3(.20,.33,.22),max(stem,leaf)*.62*fade);\n\
 vec2 o=g-vec2(.1,1.75);float r1=length(o),a1=atan(o.y,o.x),pet=1.12*(.74+.26*cos(a1*5.+col));\n\
 c=mix(c,mix(vec3(.80,.64,.47),vec3(.72,.33,.22),smoothstep(.75,.15,r1)*.7),smoothstep(pet+w,pet-w,r1)*.8*fade);\n\
 c=mix(c,vec3(.72,.46,.12),smoothstep(.34+w,.34-w,r1)*.9*fade);\n\
 o=g-vec2(-.95,.55);r1=length(o);c=mix(c,vec3(.72,.33,.22),smoothstep(.36+w,.36-w,r1)*.7*fade);}\n\
}\n\
 else if(kind<10.5){\n\
  // A wall somebody painted: ranges of hills, one behind the other, under stars.\n\
  float u=(q.x>q.z?at.z+300.:at.x),v=at.y;vec3 hill=c;\n\
  vec2 s=vec2(u,v)/9.,id=floor(s),f=fract(s)-.5;float dice=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);\n\
  f+=.5*vec2(dice-.5,fract(dice*7.)-.5);float a=atan(f.y,f.x),star=length(f)*9./(.55+.5*dice+.22*cos(a*5.+dice*6.));\n\
  c=mix(c,vec3(.92,.72,.34),step(.72,dice)*smoothstep(1.15,.95,star)*smoothstep(46.,54.,v));\n\
  for(int i=0;i<4;i++){\n\
   float k=float(i),h=40.0-k*7.5+(9.-k)*sin(u*(.021+.006*k)+k*2.1)+4.*sin(u*(.058+.011*k)+k*4.);\n\
   c=mix(c,hill*mix(vec3(.86,.84,.92),vec3(.30,.42,.50),k/3.),smoothstep(.3,-.3,v-h));\n\
   if(i==1){float peak=h-7.+2.2*sin(u*.5)+1.2*sin(u*1.1);c=mix(c,vec3(.80,.78,.78),smoothstep(.3,-.3,v-h)*smoothstep(-.3,.3,v-peak)*smoothstep(40.0-6.,40.0-2.,h));}\n\
  }\n\
 }\n\
 // Shade: violet from above and behind, a little warm light back off the floor.\n\
 vec3 light=mix(low,high,n.y*.5+.5);\n\
 // Corners, and the gap under the ceiling, get less of it.\n\
 vec3 room=min(at-vec3(-142.0,-28.0,-197.0),vec3(242.0,74.0,181.0)-at);\n\
 float corner=(1.-.42*exp(-room.x*.05)*(1.-q.x))*(1.-.42*exp(-room.z*.05)*(1.-q.z))*(1.-.45*exp(-room.y*.07)*(1.-q.y));\n\
 light*=corner;\n\
 // Low sun through the windows, with their bars.\n\
 float reach=(at.x-(-142.0))/-sun.x,lit=0.;vec3 hit=at+sun*reach;\n\
 for(int i=0;i<4;i++){\n\
  vec2 d=abs(hit.zy-pane[i].xy)-pane[i].zw,e=abs(hit.zy-pane[i].xy);\n\
  float in1=smoothstep(.9,-.9,max(d.x,d.y)),bars=smoothstep(.3,1.3,min(e.x,e.y));\n\
  lit=max(lit,in1*bars);\n\
 }\n\
 light+=vec3(3.5,1.5,.55)*lit*max(0.,dot(n,sun))*step((-142.0)+4.,at.x);\n\
 vec3 toEye=normalize(cameraPosition-at),shine=vec3(0.);\n\
 for(int i=0;i<23;i++){\n\
  vec3 d=lampAt[i]-at;float r2=dot(d,d);d*=inversesqrt(r2);\n\
  float fall=1./(1.+r2*.0011);fall*=fall;\n\
  light+=lampColor[i]*fall*max(0.,dot(n,d)*.8+.2);\n\
  shine+=lampColor[i]*fall*pow(max(0.,dot(n,normalize(d+toEye))),50.);\n\
 }\n\
 c=c*light+shine*gloss*.5;\n\
 gl_FragColor=vec4(c,1.);\n\
 #include <tonemapping_fragment>\n\
 #include <colorspace_fragment>\n\
 #include <fog_fragment>\n\
}"
