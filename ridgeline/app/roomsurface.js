// The painted surfaces of the Kitchen's room. Made by tools/kitchen-room/surface.mjs from the Unreal version, do not edit.
export default "uniform float rich;\n\
#define SATU(v) clamp(v,0.,1.)\n\
#define KT(u,ux,uy) textureGrad(noise,u,ux,uy).r\n\
// On Low (rich is 0) the patterns stay and the fine grain goes: no look at the noise.\n\
#define KN(u,ux,uy) (rich>.5?KT(u,ux,uy):.5)\n\
#define KTURN(v) vec2((v).x*.4943+(v).y*.3589,(v).y*.4943-(v).x*.3589)\n\
#define KFLECK(u) KN(KTURN(u)+.21,KTURN(fx),KTURN(fy))\n\
#define KLINE(g,gx,gy,l) {vec2 b0=vec2(.011,.0017),b1=vec2(.05,.004);float bend=KT((g)*b0,(gx)*b0,(gy)*b0)*7.+KN((g)*b1,(gx)*b1,(gy)*b1)*1.2,r0=fract((g).x*.16+bend);l=smoothstep(0.,.6,r0)*smoothstep(1.,.82,r0);}\n\
const float Drift=1.,Depth=500.;\n\
vec4 roomColor(vec3 P,vec3 N,vec3 Px,vec3 Py,vec3 Nx,vec3 Ny,vec3 Tint,float Kind){\n\
vec3 p=P.xzy*.01,x=Px.xzy*.01,y=Py.xzy*.01,a=abs(N.xzy);\n\
int k=int(floor(Kind+.5));int m=a.y>.6?0:(a.x>a.z?1:2);\n\
vec2 f=m==0?p.xz:(m==1?p.zy:p.xy),fx=m==0?x.xz:(m==1?x.zy:x.xy),fy=m==0?y.xz:(m==1?y.zy:y.xy);\n\
float wpx=max(max(length(fx),length(fy)),.0005),near=SATU(1.25-wpx*9.),mid=SATU(1.3-wpx*2.2);\n\
float bow=dot(Nx.xzy,x)/max(dot(x,x),1e-7)*.5+dot(Ny.xzy,y)/max(dot(y,y),1e-7)*.5;\n\
float mottle=KN(f*.057+.37,fx*.057,fy*.057),spot=KN(f*.21,fx*.21,fy*.21),fleck=KFLECK(f);\n\
float rub=smoothstep(1.2,5.5,bow)*mid,nook=smoothstep(-.8,-5.,bow)*mid,sub=Kind-float(k);\n\
float side=min(1.-max(abs(N.x),max(abs(N.y),abs(N.z))),.24);\n\
vec3 c=Tint;float r=.85;\n\
if(k==0&&sub>.12){\n\
 float hair=KN(f*vec2(2.1,.045),fx*vec2(2.1,.045),fy*vec2(2.1,.045)),flow=KN(f*vec2(.35,.02),fx*vec2(.35,.02),fy*vec2(.35,.02));\n\
 c*=1.+(mottle-.5)*.07+(flow-.5)*.07+(hair-.5)*.05*near;c=mix(c,c*1.12+.012,rub*.5);c*=1.-.14*nook;\n\
 r=.34+(hair-.5)*.08+(spot-.5)*.05+.1*nook;\n\
 if(distance(Tint,vec3(.095,.262,.070))<.03&&abs(N.z)<.3){vec2 n=N.xy;float u=-1e4;\n\
 if((abs(p.x+100.3)<.12&&n.x>.9)||(abs(p.x-32.7)<.12&&n.x<-.9)||(abs(p.x-149.63)<.12&&n.x>.9))u=p.z;\n\
 if((abs(p.z-147.3)<.12&&n.y<-.9)||(abs(p.z+154.3)<.12&&n.y>.9)||(abs(p.z+79.38)<.12&&n.y<-.9)||(abs(p.z+28.7)<.12&&n.y>.9))u=p.x;\n\
 for(int i=0;i<3;i++){vec3 o=i==0?vec3(-59.33,-113.28,37.02):(i==1?vec3(-61.39,108.33,34.87):vec3(169.35,-113.36,36.95));\n\
  vec2 d=p.xz-o.xy;float l=length(d);if(abs(l-o.z-.12)<.34&&dot(n,d)<-.9*l)u=o.z*atan(d.y,abs(d.x))+o.y;}\n\
 if(u>-9e3){float w=.02+wpx*.7;u/=2.6;float b=floor(u),e=min(u-b,b+1.-u)*2.6,h=p.y+28.,odd=fract(b*.5)*2.;\n\
  float rail=smoothstep(w,-w,abs(h-7.3)-.34),low=smoothstep(w,-w,h-7.3),foot=smoothstep(w,-w,h-1.3);vec3 mint=vec3(.52,.70,.40),cream=vec3(.87,.75,.53),wall=odd>.5?cream:mint;\n\
  float v=(h-8.3)/8.4+fract(b*.25),row=floor(v),t=fract(b*.25+row*.5),up=step(odd,.5)*step(fract(b*.25)>.2?1.:0.,v)*step(8.3,h);\n\
  if(p.x>149.&&(b+.5)*2.6<(p.x<150.?-122.:-146.))up=0.;\n\
  vec2 q=vec2((u-b-.5)*2.6,(v-row)*8.4-4.9);float l=length(q),A=atan(q.x,q.y);\n\
  float petal=smoothstep(w,-w,l-(.66+.30*cos(A*5.))),eye=smoothstep(w,-w,l-.27),stem=smoothstep(w,-w,abs(q.x)-.06)*step(-3.,q.y)*step(q.y,0.);\n\
  vec2 g=vec2(abs(q.x)-.5,q.y+2.15);g=vec2(.77*g.x+.64*g.y,.77*g.y-.64*g.x);float leaf=smoothstep(w,-w,abs(g.y)-.24*SATU(1.-g.x*g.x*3.2))*step(abs(g.x),.56);\n\
  wall=mix(wall,vec3(.09,.30,.15),max(stem,leaf)*up*.9);wall=mix(wall,t>.45?vec3(.68,.09,.05):vec3(.86,.44,.05),petal*up);wall=mix(wall,t>.45?vec3(.90,.58,.12):cream,eye*up);\n\
  wall=mix(wall,mix(vec3(.17,.44,.11),cream,smoothstep(w,-w,length(vec2(q.x,h-6.96))-1.12)),low);\n\
  wall*=1.-.45*smoothstep(.05+w,.02,e)*SATU(1.3-wpx*3.);wall=mix(wall,vec3(.70,.10,.05),rail);wall=mix(wall,vec3(.035,.24,.22),foot);\n\
  c*=wall/Tint;}}\n\
}else if(k==0){\n\
 float dust=KN(KTURN(f)*3.1,KTURN(fx)*3.1,KTURN(fy)*3.1);\n\
 c*=1.+(mottle-.5)*.18+(spot-.5)*.10+(dust-.5)*.16*near;c=mix(c,c*vec3(1.06,1.,.88),smoothstep(.45,.75,mottle)*.5);\n\
 c=mix(c,c*1.18+.015,rub*.45);c*=1.-.35*nook;\n\
 r=.70+(spot-.5)*.26+(dust-.5)*.2*near-.1*rub;\n\
 float edge=smoothstep(3.1,4.1,bow)*mid,knock=step(.05,sub)*smoothstep(.60,.63,fleck*.55+spot*.35+mottle*.1+.85*side-.13)*edge;\n\
 c=mix(c,mix(c,vec3(.60,.55,.46),.4)*(.8+.4*dust),knock);r=mix(r,.88,knock);\n\
 bool over=k==0&&sub<.05&&N.z<-.9&&p.y>73.5&&p.y<74.5;float cw=wpx*.7,cu=fract(f.y/2.6),cb=min(cu,1.-cu)*2.6;if(over){float row=floor(f.y/2.6),tone=fract(sin(row*12.9898)*43758.5453);\n\
  c=Tint*(1.+(tone-.5)*.10)*(1.+(mottle-.5)*.08+(dust-.5)*.06*near);c*=1.-.55*smoothstep(.10+cw,.03,cb)*SATU(1.3-cw*4.);r=.62;\n\
  vec2 cg=vec2(f.x/7.8,f.y/7.8),ci=floor(cg),q=(fract(cg)-.5)*7.8;float odd=fract((ci.x+ci.y)*.5)*2.,w=.05+cw,l=length(q),A=atan(q.y,q.x),dry=.72+.28*smoothstep(.35,.6,spot*.6+dust*.4);\n\
  float petal=smoothstep(w,-w,l-(.75+1.05*abs(cos(A*3.)))),eye=smoothstep(w,-w,l-.52),ring=smoothstep(w,-w,abs(l-2.45)-.07);\n\
  vec2 h=vec2(abs(q.x)-1.05,q.y);h=vec2(.8*h.x+.6*h.y,.8*h.y-.6*h.x);float leaf=smoothstep(w,-w,abs(h.y)-.42*SATU(1.-h.x*h.x))*step(abs(h.x),1.),berry=smoothstep(w,-w,l-.38);\n\
  float turn=fract(ci.x*.5+floor(ci.y*.5)*.5);vec3 bloom=turn>.25?vec3(.58,.13,.07):vec3(.80,.42,.08);\n\
  c=mix(c,odd>.5?bloom:vec3(.10,.33,.27),(odd>.5?petal:leaf)*.8*dry);c=mix(c,odd>.5?vec3(.86,.62,.22):vec3(.62,.16,.08),(odd>.5?eye:berry)*.85*dry);\n\
  c=mix(c,vec3(.10,.33,.27),ring*odd*.55*dry);}}\n\
if(k==0&&sub<.05&&m==0&&abs(p.x-233.)<7.02&&abs(p.z+123.2)<16.02&&abs(p.y+27.625)<.075){\n\
 float cseen=SATU(1.6-wpx*11.),hgt=0.,tuft=.5;vec2 lean=vec2(0,0),cx=vec2(.9553,.2955);\n\
 for(int ci=0;ci<6;ci++){vec2 cu=vec2(f.x*cx.x+f.y*cx.y,f.y*cx.x-f.x*cx.y)*vec2(3.6,15.)+vec2(.37,.71)*float(ci);cu.x+=.38*floor(cu.y);vec2 cn=floor(cu);\n\
  vec2 cd=fract(sin(vec2(dot(cn,vec2(12.9898,78.233)),dot(cn,vec2(39.346,11.135)))+float(ci)*3.1)*43758.5453),cq=cu-cn-.5;\n\
  cq.y+=(cd.x-.5)*.7*cq.x+(cd.y-.5)*1.5*(cq.x*cq.x-.08);float cw=cq.y*2.7;float ch=SATU(1.-4.4*cq.x*cq.x-cw*cw)*(.5+.5*fract(cd.y*5.7+cd.x));\n\
  if(ch>hgt){hgt=ch;tuft=fract(cd.y*7.3+cd.x);lean=cw*vec2(-cx.y,cx.x);}\n\
  cx=vec2(cx.x*.4536-cx.y*.8912,cx.x*.8912+cx.y*.4536);}\n\
 float trod=smoothstep(.42,.66,mottle*.6+spot*.4);vec3 dye=mix(Tint*1.05+.006,Tint*1.55+vec3(.025,.017,.008),trod*.6);\n\
 vec3 fib=dye*(.62+.76*tuft)*mix(vec3(1.,1.,1.),vec3(1.12,1.,.78),step(.7,tuft));c=mix(dye*.72,fib*mix(.16,1.12,smoothstep(.0,.75,hgt)),cseen);c*=1.+(mottle-.5)*.35;r=.95;\n\
}\n\
if(k==1||k==2){\n\
 vec2 g=(k==2)?f.yx:f,gx=(k==2)?fx.yx:fx,gy=(k==2)?fy.yx:fy;\n\
 float l;vec2 kc=vec2(9.,26.),ki=floor(g/kc),kd=fract(sin(vec2(dot(ki,vec2(12.9898,78.233)),dot(ki,vec2(39.346,11.135))))*43758.5453);\n\
 vec2 ke=(g/kc-ki-.25-.5*kd)*kc/vec2(.42+.3*kd.y,.95+.7*kd.x);float kl=length(ke),kon=step(.45,fract(kd.x*7.3+kd.y)),core=kon*smoothstep(1.,.55,kl);\n\
 g.x+=kon*ke.x*1.9*exp(-.42*kl*kl)*(1.-core);KLINE(g,gx,gy,l)\n\
 c*=1.06-.26*l;c*=vec3(1.,1.-.03*l,1.-.08*l);vec2 t=vec2(1.9,.07);float s=KN(g*t,gx*t,gy*t);c*=1.+(s-.5)*.30;r=.36+.1*l+(s-.5)*.14;\n\
 float pore=KN(g*vec2(4.1,.085),gx*vec2(4.1,.085),gy*vec2(4.1,.085));c*=1.-.30*smoothstep(.62,.76,pore)*near;\n\
 c=mix(c,c*vec3(.40,.30,.24)*(.8+.4*sin(kl*17.)),core);c*=1.+(mottle-.5)*.26;\n\
 float thin=smoothstep(.58,.70,spot*.7+mottle*.3+.12*rub)*mid;c=mix(c,c*vec3(1.22,1.17,1.08)+.012,SATU(thin*.6+rub*.5));r+=.26*thin+(spot-.5)*.16;\n\
 c*=1.-.4*nook*(.6+.8*spot);\n\
 vec2 sc=vec2(1.31,.052),sg=g+vec2(g.y*.045,0);float scr=KN(sg*sc+.4,(gx+vec2(gx.y*.045,0))*sc,(gy+vec2(gy.y*.045,0))*sc),run1=smoothstep(.40,.66,mottle);\n\
 c=mix(c,c*1.30+.012,smoothstep(.66,.74,scr)*(.15+.35*run1)*near);c*=1.-.34*smoothstep(.34,.26,scr)*(.3+.6*run1)*near;\n\
 c=mix(c,dot(c,vec3(.35,.5,.15))*vec3(1.05,.98,.88),.07*run1);r+=.12*run1;\n\
 vec2 st=vec2(.8*f.x-.6*f.y,.6*f.x+.8*f.y),stx=vec2(.8*fx.x-.6*fx.y,.6*fx.x+.8*fx.y),sty=vec2(.8*fy.x-.6*fy.y,.6*fy.x+.8*fy.y);\n\
 c*=1.-.20*smoothstep(.60,.80,KN(st*.47,stx*.47,sty*.47)*.5+KN(f*.29+.13,fx*.29,fy*.29)*.5)*smoothstep(.53,.65,KN(st*.041+.6,stx*.041,sty*.041))*near;\n\
}else if(k==3){\n\
 vec2 d=vec2(7.4,3.7),g=f/d,w2=(abs(fx)+abs(fy))/d;g.x+=.5*(floor(g.y)-2.*floor(g.y*.5));vec2 id=floor(g),q=abs(fract(g)-.5);\n\
 float tone=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453),w=max(w2.x,w2.y);\n\
 float joint=max(smoothstep(.485-w*.5-.01,.485+w*.5,q.x),smoothstep(.465-w*.7-.015,.465+w*.7,q.y));\n\
 c*=.78+.42*tone;c=mix(c,c*c*1.2+vec3(.02,.05,.06)*tone,.4*step(.8,tone));c=mix(c,vec3(.62,.58,.5),joint*.8);r=mix(.14+.08*tone,.85,joint);\n\
}else if(k==4){\n\
 vec2 t0=vec2(p.x+p.z,p.x-p.z)*.70710678,id=floor(t0/19.0919),t=t0-(id+.5)*19.0919;\n\
 vec2 s=vec2((t.x<0.)?-1.:1.,(t.y<0.)?-1.:1.),q=t-s*9.54595;\n\
 float W=max(length(x.xz),length(y.xz)),cor=abs(q.x)+abs(q.y),ed=min(abs(q.x),abs(q.y));bool small=(cor<3.3);\n\
 vec2 cid=id+s*.5;float dice=fract(sin(small?dot(cid,vec2(39.346,11.135)):dot(id,vec2(12.9898,78.233)))*43758.5453),dice2=fract(dice*71.7);\n\
 vec2 v=p.xz+dice*37.,vx=x.xz,vy=y.xz;float worn=KN(p.xz*.21,vx*.21,vy*.21),blot=KN(p.xz*.013,vx*.013,vy*.013);\n\
 float d=small?(3.3-cor)*.70710678:min(ed,(cor-3.3)*.70710678);d-=.30*smoothstep(.64,.80,worn)*smoothstep(.35,.7,KN(p.xz*.037,vx*.037,vy*.037))*smoothstep(1.,.2,d);\n\
 float joint=1.-smoothstep(.17-W,.25+W,d);\n\
 vec2 c1=v/.31,i1=floor(c1),o1=fract(sin(vec2(dot(i1,vec2(127.1,311.7)),dot(i1,vec2(269.5,183.3))))*43758.5453),to=c1-i1-.25-o1*.5;\n\
 to=(to+(KN(v*1.3,vx*1.3,vy*1.3)-.5)*.16)*vec2(1.,1.+.8*fract(o1.x*9.1));float nest=smoothstep(.50,.70,KN(v*.071+.3,vx*.071,vy*.071));\n\
 vec2 c2=v/.13,i2=floor(c2),o2=fract(sin(vec2(dot(i2,vec2(113.5,271.9)),dot(i2,vec2(246.1,124.6))))*43758.5453),to2=c2-i2-.25-o2*.5;\n\
 float r1=.035+.15*o1.x*o1.x*o1.y,w1=W/.31,pit=(1.-smoothstep(r1-.04-w1*.5,r1+.04+w1*.5,length(to)))*step(.93-.68*max(nest,joint),o1.x)*SATU(1.4-w1*2.6);\n\
 float w2=W/.13,speck=(1.-smoothstep(.06-w2*.5,.15+w2*.5,length(to2*vec2(1.,1.+o2.x))))*step(.80-.45*max(nest,joint),o2.y)*SATU(1.4-w2*2.6);\n\
 float cd=(t.x*(dice-.5)+t.y*(dice2-.5))/max(length(vec2(dice-.5,dice2-.5)),.02)+(KN(v*.031,vx*.031,vy*.031)-.5)*7.+(worn-.5)*1.1;\n\
 float crack=(small||fract(dice*13.7)>.17)?0.:(1.-smoothstep(.018,.045+W,abs(cd)))*SATU(1.2-W*9.);\n\
 vec2 u=vec2(.81*v.x-.59*v.y,.59*v.x+.81*v.y),ux=vec2(.81*vx.x-.59*vx.y,.59*vx.x+.81*vx.y),uy=vec2(.81*vy.x-.59*vy.y,.59*vy.x+.81*vy.y);\n\
 float cloud=KN(v*.026,vx*.026,vy*.026),fire=KN(u*.083,ux*.083,uy*.083),streak=KN(u*vec2(.05,.62),ux*vec2(.05,.62),uy*vec2(.05,.62)),sand=KN(v*.83,vx*.83,vy*.83),far=smoothstep(.02,.16,W);\n\
 bool dark=fract((id.x+id.y)*.5)>.25;vec3 clay=dark?vec3(.235,.055,.026):vec3(.52,.275,.165);\n\
 clay=mix(clay,dark?vec3(.33,.095,.035):vec3(.60,.36,.215),smoothstep(.35,.72,cloud)*.75);clay=mix(clay,dark?vec3(.13,.034,.026):vec3(.42,.185,.105),smoothstep(.52,.8,fire)*.6);\n\
 clay*=(.84+.32*dice)*(1.+(streak-.5)*.34)*vec3(1.,1.+.1*(dice2-.5),1.+.2*(dice2-.5));clay*=1.+(mix(sand,.5,far)-.5)*.42;clay*=1.+(KN(u*3.7,ux*3.7,uy*3.7)-.5)*.44*SATU(1.3-W*45.);\n\
 clay=mix(clay,dark?vec3(.06,.03,.025):vec3(.21,.10,.07),(1.-far)*smoothstep(.70,.80,KN(u*.31,ux*.31,uy*.31)*.72+KN(v*.047,vx*.047,vy*.047)*.38)*.28);\n\
 r=.30+.20*(cloud-.3)+.26*smoothstep(.48,.72,blot)+.14*(streak-.5);\n\
 if(small){ \n\
  float l=length(q),A=atan(q.y,q.x);vec3 glaze=mix(vec3(.022,.155,.155),vec3(.03,.205,.19),fire)*(.85+.3*dice);\n\
  float petal=.42+1.05*abs(cos(A*2.)),wd=.03+W;float in1=smoothstep(petal+wd,petal-wd,l);\n\
  float ring=smoothstep(.07+wd,.07-wd,abs(l-1.72)),dot1=smoothstep(.30+wd,.30-wd,l);\n\
  clay=mix(glaze,vec3(.80,.70,.50),max(in1,ring)*(.86+.14*sand));clay=mix(clay,vec3(.55,.17,.05),dot1);r=.13+.1*blot+.12*(sand-.5);\n\
  float line1=max(1.-smoothstep(.02,.055+W,abs(l-petal)),1.-smoothstep(.015,.04+W,abs(abs(l-1.72)-.085)))*step(.3,l)*SATU(1.3-W*8.);clay=mix(clay,vec3(.012,.075,.085),line1*.75);\n\
  clay*=1.-.26*max(in1,ring)*SATU(1.3-W*14.)*(KN(vec2(A*1.9,l*.16),vec2(W,W)*1.9,vec2(-W,W)*1.9)-.35);\n\
  float fine=SATU(1.2-W*22.),ck=min(abs(KN(q*.19,x.xz*.19,y.xz*.19)-.5),abs(KN(q.yx*.23+.4,x.zx*.23,y.zx*.23)-.47));clay=mix(clay,clay*.42,(1.-smoothstep(.002,.012,ck))*fine*.55);}\n\
 else{clay=mix(clay,clay*(dark?vec3(.36,.34,.36):vec3(.42,.36,.32)),pit*.7);clay=mix(clay,(o2.x>.55)?clay*.45:clay*1.35+.03,speck*.6);\n\
  clay=mix(clay,clay*.22,crack*.85);r=mix(r,.85,max(pit,crack)*.8);}\n\
 float rim=1.-smoothstep(.12,.62,d),raw=smoothstep(.64,.74,worn)*(1.-smoothstep(.0,.3,d))*(1.-far);\n\
 clay=mix(clay,clay*1.22+.018,rim*(1.-raw)*.8);clay=mix(clay,dark?vec3(.42,.16,.08):vec3(.66,.42,.28),raw*.8);r=mix(r,.78,max(raw,rim*.4));\n\
 float grime=(1.-smoothstep(.2,2.6,d))*smoothstep(.35,.75,KN(p.xz*.055,vx*.055,vy*.055));clay*=1.-.30*grime;r+=.12*grime;\n\
 vec3 grout=vec3(.085,.066,.058)*(.72+.56*sand);grout=mix(grout,(o1.x>.7)?vec3(.17,.14,.115):vec3(.05,.041,.038),pit*.7);grout=mix(grout,(o2.x>.5)?vec3(.20,.17,.14):vec3(.035,.03,.028),speck*.7);grout*=1.-.45*smoothstep(.0,.22,d);\n\
 c=mix(clay,grout,joint);r=mix(r,.93,joint);\n\
}else if(k==6){c=vec3(.02,.02,.025);r=.08;}\n\
else if(k==7){\n\
 float flute=sin(f.x*14.96),shown=SATU(1.5-wpx*8.)*(.35+.9*mottle);\n\
 vec2 h1=vec2(3.7,.55),h2=vec2(.47,1.7);float fib=KN(f*h1,fx*h1,fy*h1),fib2=KN(KTURN(f)*h2+.3,KTURN(fx)*h2,KTURN(fy)*h2);\n\
 c*=1.+(mottle-.5)*.24+(spot-.5)*.14+.06*flute*shown;c*=1.+((fib-.5)*.26+(fib2-.5)*.20)*near;\n\
 c=mix(c,c*vec3(.52,.42,.34),smoothstep(.72,.80,fib2*.7+fleck*.3)*.4*near);c=mix(c,c*1.3+.03,smoothstep(.70,.78,fib)*.5*near);\n\
 float fluff=SATU(rub*.7+smoothstep(.56,.70,fleck*.6+spot*.4)*.55*mid);c=mix(c,c*vec3(1.22,1.25,1.30)+.02,fluff);\n\
 c*=1.-.22*nook;r=.86+.1*fluff-.1*(spot-.5);}\n\
else if(k==8){\n\
 vec2 wf=f/.075+.55*(vec2(spot,mottle)-.5),wi=floor(wf),wq=wf-wi-.5;bool up=fract((wi.x+wi.y)*.5)<.25;vec2 wv=up?wq:wq.yx;\n\
 float line1=up?wi.x:wi.y,seen=SATU(1.7-wpx*30.);\n\
 float h=cos(3.1416*wv.x)*(.6+.4*cos(3.1416*wv.y)),t1=fract(sin(line1*12.9898+(up?3.1:7.7))*43758.5453);\n\
 vec2 h1=up?vec2(2.3,.11):vec2(.11,2.3);float slub=KN(f*h1,fx*h1,fy*h1);\n\
 vec3 dye=c*(1.+(t1-.5)*.34+(slub-.5)*.44)*(up?vec3(1.03,1.03,1.03):vec3(.96,.95,.93));\n\
 dye*=mix(1.,.70+.38*h,seen);dye=mix(dye,dye*vec3(1.12,1.1,1.05)+.008,smoothstep(.62,.72,slub)*.5*near);\n\
 c=dye*(1.+(mottle-.5)*.22);c*=1.-.3*nook;c=mix(c,c*1.15+.01,rub*.4);r=.94;}\n\
else if(k==9){ \n\
 vec2 sf=f.x*vec2(.03,1.9)+f.y*vec2(.8,.05),sx=fx.x*vec2(.03,1.9)+fx.y*vec2(.8,.05),sy=fy.x*vec2(.03,1.9)+fy.y*vec2(.8,.05);\n\
 float hairs=smoothstep(.62,.72,KN(sf,sx,sy))*near;c*=1.+(mottle-.5)*.16+(spot-.5)*.10;c=mix(c,c*1.16+.02,rub*.35);c*=1.-.25*nook;\n\
 r=.17+.07*smoothstep(.45,.72,spot)+.04*hairs+.04*(mottle-.5);}\n\
else if(k==10){\n\
 float u=m==1?p.z+300.:p.x,v=p.y,H=40.;vec3 hill=c;vec2 s=vec2(u,v)/9.,id=floor(s),q=fract(s)-.5;\n\
 float dice=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);q+=.5*vec2(dice-.5,fract(dice*7.)-.5);\n\
 float an=atan(q.y,q.x),star=length(q)*9./(.55+.5*dice+.22*cos(an*5.+dice*6.));\n\
 c=mix(c,vec3(.92,.72,.34),step(.72,dice)*smoothstep(1.15,.95,star)*smoothstep(46.,54.,v));\n\
 for(int i=0;i<4;i++){float j=float(i),h=H-j*7.5+(9.-j)*sin(u*(.021+.006*j)+j*2.1)+4.*sin(u*(.058+.011*j)+j*4.);\n\
  c=mix(c,hill*mix(vec3(.86,.84,.92),vec3(.30,.42,.50),j/3.),smoothstep(.3,-.3,v-h));\n\
  if(i==1){float peak=h-7.+2.2*sin(u*.5)+1.2*sin(u*1.1);c=mix(c,vec3(.80,.78,.78),smoothstep(.3,-.3,v-h)*smoothstep(-.3,.3,v-peak)*smoothstep(H-6.,H-2.,h));}}\n\
}else if(k==12){float w=max(length(fx),length(fy))*.7;\n\
{vec2 g=vec2(fract(f.x/9.)*9.-4.5,f.y);float col=floor(f.x/9.);\n\
 float wide=smoothstep(2.9+w,2.9-w,abs(g.x)),pin=smoothstep(.09+w,.09-w*.4,abs(abs(g.x)-3.35))*SATU(1.2-w*3.);\n\
 c*=mix(.93,1.05,wide);c=mix(c,c*vec3(.62,.74,.72),pin*.55);\n\
 g.y+=5.5*fract(col*.5)*2.;float row=floor(g.y/11.),fade=SATU(1.3-w*2.2);g.y=g.y-row*11.-5.5;g.x*=1.-4.*fract((row+col)*.5);\n\
 float stem=smoothstep(.11+w,.11-w*.5,abs(g.x-.28*sin(g.y*1.1-.4)))*step(-3.1,g.y)*step(g.y,1.3),leaf=0.;\n\
 for(int i=0;i<3;i++){float s=i==1?-1.:1.;vec2 q=g-vec2(s*.78,-2.1+float(i)*.95);q=vec2(q.x*.8+s*q.y*.6,s*-q.x*.6+q.y*.8);leaf=max(leaf,smoothstep(1.+w*2.,1.-w*2.,length(q*vec2(1.35,3.1))+.35*abs(q.x)));}\n\
 c=mix(c,vec3(.20,.33,.22),max(stem,leaf)*.62*fade);\n\
 vec2 o=g-vec2(.1,1.75);float r1=length(o),a1=atan(o.y,o.x),pet=1.12*(.74+.26*cos(a1*5.+col));\n\
 c=mix(c,mix(vec3(.80,.64,.47),vec3(.72,.33,.22),smoothstep(.75,.15,r1)*.7),smoothstep(pet+w,pet-w,r1)*.8*fade);\n\
 c=mix(c,vec3(.72,.46,.12),smoothstep(.34+w,.34-w,r1)*.9*fade);\n\
 o=g-vec2(-.95,.55);r1=length(o);c=mix(c,vec3(.72,.33,.22),smoothstep(.36+w,.36-w,r1)*.7*fade);}\n\
 float s=KN(f*.31,fx*.31,fy*.31);c*=1.+(s-.5)*.06;r=.86+(s-.5)*.1;}\n\
vec3 q0=p*.45,q1=q0*.41+2.6*sin(q0.yzx*.19+vec3(.3,2.1,4.2)),q2=(q0+.7*q0.yzx-.7*q0.zxy)*.6+2.2*sin(q0.zxy*.31+vec3(1.7,.4,3.3));\n\
float s1=dot(sin(q1),vec3(.4,.25,.35)),s2=dot(sin(q2),vec3(.35,.3,.35)),lift=.055*s1+.04*s2,warm=.012*sin(q1.x-q2.z*.5+1.);\n\
vec3 slow=1.+Drift*(lift+warm*vec3(1.,.1,-1.1));\n\
if(k!=5&&k!=6&&k!=10)c*=slow;\n\
return vec4(SATU(c),r);\n\
}\n\
vec3 roomSlope(vec3 P,vec3 N,vec3 Px,vec3 Py,vec3 Nx,vec3 Ny,vec3 Tint,float Kind){\n\
vec3 p=P.xzy*.01,x=Px.xzy*.01,y=Py.xzy*.01,a=abs(N.xzy);\n\
int k=int(floor(Kind+.5));int m=a.y>.6?0:(a.x>a.z?1:2);\n\
vec2 f=m==0?p.xz:(m==1?p.zy:p.xy),fx=m==0?x.xz:(m==1?x.zy:x.xy),fy=m==0?y.xz:(m==1?y.zy:y.xy);\n\
float wpx=max(max(length(fx),length(fy)),.0005),near=SATU(1.25-wpx*9.),mid=SATU(1.3-wpx*2.2);\n\
float bow=dot(Nx.xzy,x)/max(dot(x,x),1e-7)*.5+dot(Ny.xzy,y)/max(dot(y,y),1e-7)*.5;\n\
float mottle=KN(f*.057+.37,fx*.057,fy*.057),spot=KN(f*.21,fx*.21,fy*.21),fleck=KFLECK(f);\n\
float rub=smoothstep(1.2,5.5,bow)*mid,nook=smoothstep(-.8,-5.,bow)*mid,sub=Kind-float(k);\n\
float side=min(1.-max(abs(N.x),max(abs(N.y),abs(N.z))),.24);\n\
float e=max(max(length(fx),length(fy)),.004);vec2 b=vec2(0);\n\
if(k==5||k==6)return vec3(0,0,0);\n\
if(k==3){\n\
 vec2 d=vec2(7.4,3.7),g=f/d;g.x+=.5*(floor(g.y)-2.*floor(g.y*.5));vec2 id=floor(g),q=fract(g)-.5,w=(abs(fx)+abs(fy))/d;\n\
 vec2 dice=fract(sin(vec2(dot(id,vec2(12.9898,78.233)),dot(id,vec2(39.346,11.135))))*43758.5453)-.5;\n\
 vec2 lip=smoothstep(vec2(.46,.42)-w,vec2(.485,.465),abs(q))*sign(q);\n\
 b=dice*.05-lip*.5*SATU(1.-max(w.x,w.y)*4.);\n\
 float s=KN(f*.05,fx*.05,fy*.05);b+=vec2(KN((f+vec2(.08,0))*.05,fx*.05,fy*.05)-s,KN((f+vec2(0,.08))*.05,fx*.05,fy*.05)-s)*.7;\n\
}else if(k==4){\n\
 vec2 t0=vec2(p.x+p.z,p.x-p.z)*.70710678,id=floor(t0/19.0919),t=t0-(id+.5)*19.0919;\n\
 vec2 s=vec2((t.x<0.)?-1.:1.,(t.y<0.)?-1.:1.),q=t-s*9.54595;\n\
 float W=max(length(x.xz),length(y.xz)),cor=abs(q.x)+abs(q.y),ed=min(abs(q.x),abs(q.y));bool small=(cor<3.3);\n\
 vec2 cid=id+s*.5;float dice=fract(sin(small?dot(cid,vec2(39.346,11.135)):dot(id,vec2(12.9898,78.233)))*43758.5453),dice2=fract(dice*71.7);\n\
 vec2 v=p.xz+dice*37.,vx=x.xz,vy=y.xz;float worn=KN(p.xz*.21,vx*.21,vy*.21),blot=KN(p.xz*.013,vx*.013,vy*.013);\n\
 float d=small?(3.3-cor)*.70710678:min(ed,(cor-3.3)*.70710678);d-=.30*smoothstep(.64,.80,worn)*smoothstep(.35,.7,KN(p.xz*.037,vx*.037,vy*.037))*smoothstep(1.,.2,d);\n\
 float joint=1.-smoothstep(.17-W,.25+W,d);\n\
 vec2 c1=v/.31,i1=floor(c1),o1=fract(sin(vec2(dot(i1,vec2(127.1,311.7)),dot(i1,vec2(269.5,183.3))))*43758.5453),to=c1-i1-.25-o1*.5;\n\
 to=(to+(KN(v*1.3,vx*1.3,vy*1.3)-.5)*.16)*vec2(1.,1.+.8*fract(o1.x*9.1));float nest=smoothstep(.50,.70,KN(v*.071+.3,vx*.071,vy*.071));\n\
 vec2 c2=v/.13,i2=floor(c2),o2=fract(sin(vec2(dot(i2,vec2(113.5,271.9)),dot(i2,vec2(246.1,124.6))))*43758.5453),to2=c2-i2-.25-o2*.5;\n\
 float r1=.035+.15*o1.x*o1.x*o1.y,w1=W/.31,pit=(1.-smoothstep(r1-.04-w1*.5,r1+.04+w1*.5,length(to)))*step(.93-.68*max(nest,joint),o1.x)*SATU(1.4-w1*2.6);\n\
 float w2=W/.13,speck=(1.-smoothstep(.06-w2*.5,.15+w2*.5,length(to2*vec2(1.,1.+o2.x))))*step(.80-.45*max(nest,joint),o2.y)*SATU(1.4-w2*2.6);\n\
 float cd=(t.x*(dice-.5)+t.y*(dice2-.5))/max(length(vec2(dice-.5,dice2-.5)),.02)+(KN(v*.031,vx*.031,vy*.031)-.5)*7.+(worn-.5)*1.1;\n\
 float crack=(small||fract(dice*13.7)>.17)?0.:(1.-smoothstep(.018,.045+W,abs(cd)))*SATU(1.2-W*9.);\n\
 float near=SATU(1.-W*7.);vec2 n1=small?vec2((q.x<0.)?1.:-1.,(q.y<0.)?1.:-1.)*.7071:(ed<(cor-3.3)*.7071?(abs(q.x)<abs(q.y)?vec2(-s.x,0):vec2(0,-s.y)):-s*.7071);\n\
 vec2 g=n1*.62*smoothstep(.52+W,.2,d)*smoothstep(.10,.22,d)*near;\n\
 vec2 tilt=(vec2(dice,dice2)-.5)*.014;float h0=KN(v*.16,vx*.16,vy*.16),h1=KN(v*.83,vx*.83,vy*.83);\n\
 vec2 wave=vec2(KN((v+vec2(.1,0))*.16,vx*.16,vy*.16)-h0,KN((v+vec2(0,.1))*.16,vx*.16,vy*.16)-h0)*.55,grain=vec2(KN((v+vec2(.02,0))*.83,vx*.83,vy*.83)-h1,KN((v+vec2(0,.02))*.83,vx*.83,vy*.83)-h1);\n\
 g+=tilt+(small?.25:1.)*(wave+grain*mix(.55,1.6,joint)*SATU(1.-W*20.));\n\
 vec2 dip=to/max(length(to),.03)*pit*smoothstep(.02,r1,length(to))*mix(.55,-.5,joint);if(small)dip*=joint;\n\
 b=vec2(g.x+g.y,g.x-g.y)*.7071+dip;\n\
}else if(k==1||k==2){\n\
 vec2 g=(k==2)?f.yx:f,gx=(k==2)?fx.yx:fx,gy=(k==2)?fy.yx:fy,t=vec2(1.9,.07);\n\
 float l,l1;vec2 kc=vec2(9.,26.),ki=floor(g/kc),kd=fract(sin(vec2(dot(ki,vec2(12.9898,78.233)),dot(ki,vec2(39.346,11.135))))*43758.5453);\n\
 vec2 ke=(g/kc-ki-.25-.5*kd)*kc/vec2(.42+.3*kd.y,.95+.7*kd.x);float kl=length(ke),kon=step(.45,fract(kd.x*7.3+kd.y)),core=kon*smoothstep(1.,.55,kl);\n\
 g.x+=kon*ke.x*1.9*exp(-.42*kl*kl)*(1.-core);KLINE(g,gx,gy,l) KLINE(g+vec2(e,0),gx,gy,l1)\n\
 float s=KN(g*t,gx*t,gy*t),s1=KN((g+vec2(e,0))*t,gx*t,gy*t);float p0=KN(g*vec2(4.1,.085),gx*vec2(4.1,.085),gy*vec2(4.1,.085)),p1=KN((g+vec2(.012,0))*vec2(4.1,.085),gx*vec2(4.1,.085),gy*vec2(4.1,.085));float d=((l-l1)*.02+(s1-s)*.02)/e+(smoothstep(.60,.74,p0)-smoothstep(.60,.74,p1))*.5*near;b=(k==2)?vec2(0,d):vec2(d,0);\n\
}else if(k==0&&sub<.05&&m==0&&abs(p.x-233.)<7.02&&abs(p.z+123.2)<16.02&&abs(p.y+27.625)<.075){\n\
 float cseen=SATU(1.6-wpx*11.),hgt=0.,tuft=.5;vec2 lean=vec2(0,0),cx=vec2(.9553,.2955);\n\
 for(int ci=0;ci<6;ci++){vec2 cu=vec2(f.x*cx.x+f.y*cx.y,f.y*cx.x-f.x*cx.y)*vec2(3.6,15.)+vec2(.37,.71)*float(ci);cu.x+=.38*floor(cu.y);vec2 cn=floor(cu);\n\
  vec2 cd=fract(sin(vec2(dot(cn,vec2(12.9898,78.233)),dot(cn,vec2(39.346,11.135)))+float(ci)*3.1)*43758.5453),cq=cu-cn-.5;\n\
  cq.y+=(cd.x-.5)*.7*cq.x+(cd.y-.5)*1.5*(cq.x*cq.x-.08);float cw=cq.y*2.7;float ch=SATU(1.-4.4*cq.x*cq.x-cw*cw)*(.5+.5*fract(cd.y*5.7+cd.x));\n\
  if(ch>hgt){hgt=ch;tuft=fract(cd.y*7.3+cd.x);lean=cw*vec2(-cx.y,cx.x);}\n\
  cx=vec2(cx.x*.4536-cx.y*.8912,cx.x*.8912+cx.y*.4536);}\n\
 b=lean*.75*cseen*step(.01,hgt)*(1.-.4*smoothstep(.42,.66,mottle*.6+spot*.4));\n\
}else if(k==0&&sub>.12){\n\
 vec2 w1=vec2(2.1,.045);float h0=KN(f*w1,fx*w1,fy*w1),h1=KN((f+vec2(.03,0))*w1,fx*w1,fy*w1),j=max(e,.02);\n\
 vec2 ox=vec2(j,0),oy=vec2(0,j);float m0=spot,m1=KN((f+ox)*.21,fx*.21,fy*.21),m2=KN((f+oy)*.21,fx*.21,fy*.21);\n\
 b=vec2(h1-h0,0)*.20*near+vec2(m1-m0,m2-m0)/j*.018*mid;\n\
}else if(k==8){\n\
 vec2 wf=f/.075+.55*(vec2(spot,mottle)-.5),wi=floor(wf),wq=wf-wi-.5;bool up=fract((wi.x+wi.y)*.5)<.25;vec2 wv=up?wq:wq.yx;\n\
 float line1=up?wi.x:wi.y,seen=SATU(1.7-wpx*30.);\n\
 vec2 d=vec2(-sin(3.1416*wv.x)*(.6+.4*cos(3.1416*wv.y)),-.4*cos(3.1416*wv.x)*sin(3.1416*wv.y))*.40*seen;b=up?d:d.yx;\n\
 vec2 oz=vec2(.12,0);b+=vec2(KN((f+oz)*.21,fx*.21,fy*.21)-spot,KN((f+oz.yx)*.21,fx*.21,fy*.21)-spot)*.30*mid;\n\
}else if(k==7){\n\
 float flute=sin(f.x*14.96),shown=SATU(1.5-wpx*8.)*(.35+.9*mottle);\n\
 b.x=.12*cos(f.x*14.96)*shown;vec2 o1=vec2(.06,0),h1=vec2(3.7,.55);\n\
 b+=vec2(KN((f+o1)*.21,fx*.21,fy*.21)-spot,KN((f+o1.yx)*.21,fx*.21,fy*.21)-spot)*.45*mid;b.x+=(KN((f+vec2(.012,0))*h1,fx*h1,fy*h1)-KN(f*h1,fx*h1,fy*h1))*.5*near;\n\
}else{\n\
 float t=.7,z=k==9?.0015:.006;float s=KN(f*t,fx*t,fy*t);float j=max(e,1./(512.*t));\n\
 b=vec2(KN((f+vec2(j,0))*t,fx*t,fy*t)-s,KN((f+vec2(0,j))*t,fx*t,fy*t)-s)/j*z;\n\
 if(k==0){vec2 o1=vec2(.05,0);b+=vec2(KN((f+o1)*.21,fx*.21,fy*.21)-spot,KN((f+o1.yx)*.21,fx*.21,fy*.21)-spot)*.30*mid;\n\
  vec2 o2=vec2(.012,0);float d0=KN(KTURN(f)*3.1,KTURN(fx)*3.1,KTURN(fy)*3.1);b+=vec2(KN(KTURN(f+o2)*3.1,KTURN(fx)*3.1,KTURN(fy)*3.1)-d0,KN(KTURN(f+o2.yx)*3.1,KTURN(fx)*3.1,KTURN(fy)*3.1)-d0)*.45*near;\n\
  bool over=k==0&&sub<.05&&N.z<-.9&&p.y>73.5&&p.y<74.5;float cw=wpx*.7,cu=fract(f.y/2.6),cb=min(cu,1.-cu)*2.6;if(over)b=b*.3+vec2(0,(cu<.5?-1.:1.)*.45*smoothstep(.14+cw,.04,cb)*SATU(1.-cw*5.));}\n\
}\n\
vec3 o=m==0?vec3(b.x,0,b.y):(m==1?vec3(0,b.y,b.x):vec3(b.x,b.y,0));return o.xzy;\n\
}\n\
#undef KN\n\
"
// The painted boards on the backs of The Big Dipper's cabinets.
export const mural="#define SATU(v) clamp(v,0.,1.)\n\
vec3 mural(vec3 Tint,vec3 N,vec3 p,float wpx){\n\
vec3 c=Tint;if(distance(Tint,vec3(.095,.262,.070))<.03&&abs(N.z)<.3){vec2 n=N.xy;float u=-1e4;\n\
 if((abs(p.x+100.3)<.12&&n.x>.9)||(abs(p.x-32.7)<.12&&n.x<-.9)||(abs(p.x-149.63)<.12&&n.x>.9))u=p.z;\n\
 if((abs(p.z-147.3)<.12&&n.y<-.9)||(abs(p.z+154.3)<.12&&n.y>.9)||(abs(p.z+79.38)<.12&&n.y<-.9)||(abs(p.z+28.7)<.12&&n.y>.9))u=p.x;\n\
 for(int i=0;i<3;i++){vec3 o=i==0?vec3(-59.33,-113.28,37.02):(i==1?vec3(-61.39,108.33,34.87):vec3(169.35,-113.36,36.95));\n\
  vec2 d=p.xz-o.xy;float l=length(d);if(abs(l-o.z-.12)<.34&&dot(n,d)<-.9*l)u=o.z*atan(d.y,abs(d.x))+o.y;}\n\
 if(u>-9e3){float w=.02+wpx*.7;u/=2.6;float b=floor(u),e=min(u-b,b+1.-u)*2.6,h=p.y+28.,odd=fract(b*.5)*2.;\n\
  float rail=smoothstep(w,-w,abs(h-7.3)-.34),low=smoothstep(w,-w,h-7.3),foot=smoothstep(w,-w,h-1.3);vec3 mint=vec3(.52,.70,.40),cream=vec3(.87,.75,.53),wall=odd>.5?cream:mint;\n\
  float v=(h-8.3)/8.4+fract(b*.25),row=floor(v),t=fract(b*.25+row*.5),up=step(odd,.5)*step(fract(b*.25)>.2?1.:0.,v)*step(8.3,h);\n\
  if(p.x>149.&&(b+.5)*2.6<(p.x<150.?-122.:-146.))up=0.;\n\
  vec2 q=vec2((u-b-.5)*2.6,(v-row)*8.4-4.9);float l=length(q),A=atan(q.x,q.y);\n\
  float petal=smoothstep(w,-w,l-(.66+.30*cos(A*5.))),eye=smoothstep(w,-w,l-.27),stem=smoothstep(w,-w,abs(q.x)-.06)*step(-3.,q.y)*step(q.y,0.);\n\
  vec2 g=vec2(abs(q.x)-.5,q.y+2.15);g=vec2(.77*g.x+.64*g.y,.77*g.y-.64*g.x);float leaf=smoothstep(w,-w,abs(g.y)-.24*SATU(1.-g.x*g.x*3.2))*step(abs(g.x),.56);\n\
  wall=mix(wall,vec3(.09,.30,.15),max(stem,leaf)*up*.9);wall=mix(wall,t>.45?vec3(.68,.09,.05):vec3(.86,.44,.05),petal*up);wall=mix(wall,t>.45?vec3(.90,.58,.12):cream,eye*up);\n\
  wall=mix(wall,mix(vec3(.17,.44,.11),cream,smoothstep(w,-w,length(vec2(q.x,h-6.96))-1.12)),low);\n\
  wall*=1.-.45*smoothstep(.05+w,.02,e)*SATU(1.3-wpx*3.);wall=mix(wall,vec3(.70,.10,.05),rail);wall=mix(wall,vec3(.035,.24,.22),foot);\n\
  c*=wall/Tint;}}\n\
\n\
return c;}\n\
"
// Boards seen from a car's height: round edges, plugs, rings of glasses, cuts.
export const boards="#define SATU(v) clamp(v,0.,1.)\n\
vec4 boards(vec3 P,vec3 Px,vec3 Py,vec3 N,float Width,float Long,float Wear){\n\
float up=smoothstep(.6,.9,normalize(N).z);vec4 o=vec4(0,0,0,0);if(up<=0.)return o;\n\
vec2 p=P.xy*.01,w=vec2(Width,Long),dx=Px.xy*.01,dy=Py.xy*.01;vec2 wide=max(abs(dx),abs(dy))+.0001;\n\
vec2 at=p/w;float row=floor(at.x);at.y+=fract(sin(row*12.9898)*43758.5453);\n\
vec2 id=vec2(row,floor(at.y)),q=(fract(at)-.5)*w,e=w*.5-abs(q);vec2 s=vec2(1.,1.);if(q.x<0.)s.x=-1.;if(q.y<0.)s.y=-1.;\n\
float dice=fract(sin(dot(id,vec2(39.346,11.135)))*43758.5453);\n\
vec2 b=SATU(1.-(e-.03)/.17);b*=b*min(vec2(1.,1.),.1/wide);\n\
o.xy=-s*b*.9;o.x-=q.x/w.x*.05*dice;o.z=.16*max(b.x,b.y);o.w=(dice-.5)*.09+.1*max(b.x,b.y);\n\
vec2 k=vec2(abs(abs(q.x)-w.x*.27),e.y-.75);float l=length(k)+.0001,px=dot(wide,abs(k)/l),rim=(1.-smoothstep(.015,.03+px,abs(l-.26)))*min(1.,.045/px),plug=1.-smoothstep(.26-px,.26+px,l);\n\
float turn=1.;if((abs(q.x)-w.x*.27)*q.x<0.)turn=-1.;\n\
o.z-=.42*rim+(.24+.05*sin(k.x*46.))*plug*(1.-rim);o.w+=.08*plug;o.xy-=vec2(k.x*turn,-k.y*s.y)*plug*.55*smoothstep(.1,.26,l);\n\
if(Wear>0.){\n\
 float n=textureGrad(grainNoise,p*.043,dx*.043,dy*.043).r;\n\
 vec2 c=p/21.,i=floor(c);vec3 d=fract(sin(vec3(dot(i,vec2(12.9898,78.233)),dot(i,vec2(39.346,11.135)),dot(i,vec2(73.156,52.235))))*43758.5453);\n\
 vec2 v=(c-i-.25-.5*d.xy)*21.;float big=2.+1.1*fract(d.z*9.7),m=length(v)+.0001,pr=dot(wide,abs(v)/m),a=atan(v.y,v.x);\n\
 float open=smoothstep(-.35,.5,sin(a+d.x*6.283)+.45*sin(a*3.+d.y*6.283)),on=step(.5,d.z)*Wear;\n\
 float ring=(1.-smoothstep(.05,.13+pr,abs(m-big-.05*sin(a*2.+d.x*9.))))*open*min(1.,.2/pr),wet=(1.-smoothstep(big-.4,big,m));\n\
 o.z-=on*(.24*ring+.035*wet);o.w+=on*(.16*ring+.05*wet);\n\
 for(int j=0;j<2;j++){\n\
  vec2 g=(p+vec2(float(j))*vec2(5.3,2.1))/vec2(2.6,2.6),t=floor(g);vec3 h=fract(sin(vec3(dot(t,vec2(12.9898,78.233)),dot(t,vec2(39.346,11.135)),dot(t,vec2(73.156,52.235))))*43758.5453);\n\
  vec2 z=(g-t-.5)*2.6;z-=(h.xy-.5)*.7;vec2 f=floor(p/17.);float ang=fract(sin(dot(f,vec2(12.9898,78.233)))*43758.5453)*3.1416+(h.z-.5)*.7,ca=cos(ang),sa=sin(ang);\n\
  vec2 y=vec2(ca*z.x+sa*z.y,ca*z.y-sa*z.x);float halfway=.3+.55*h.x,pc=dot(wide,vec2(abs(sa),abs(ca)));\n\
  float cut=(1.-smoothstep(.009,.018+pc,abs(y.y)))*(1.-smoothstep(halfway*.6,halfway,abs(y.x)))*min(1.,.022/pc)*smoothstep(.52,.62,n)*step(.3,h.y)*Wear;\n\
  o.z+=.2*cut;o.w+=.12*cut;o.xy+=vec2(-sa,ca)*((y.y<0.)?-1.:1.)*cut*.25;}\n\
}\n\
return o*up;\n\
}\n\
"
// The road of the dinner table: small stones, worn paint, hairline cracks.
export const road="#define SATU(v) clamp(v,0.,1.)\n\
vec4 road(vec3 P,vec3 Px,vec3 Py,vec3 N,vec2 UV){\n\
vec2 p=P.xy*.01,dx=Px.xy*.01,dy=Py.xy*.01,wide=max(abs(dx),abs(dy));float px=max(wide.x,wide.y)+.0001,side=abs(UV.x-.5);vec4 o=vec4(0,0,0,0);\n\
float on=(1.-smoothstep(.382,.386,side))*smoothstep(.5,.8,normalize(N).z);if(on<=0.)return o;\n\
float n=textureGrad(grainNoise,p*.083,dx*.083,dy*.083).r,m=textureGrad(grainNoise,p*.61+.3,dx*.61,dy*.61).r;\n\
float fine=1.-smoothstep(.012,.04,px),high=.45;\n\
if(fine>0.){\n\
 vec2 g=p/.072,i=floor(g),f=g-i,to=vec2(0,0);float near=9.,dice=0.;\n\
 for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 c=i+vec2(float(a),float(b)),h=fract(sin(vec2(dot(c,vec2(12.9898,78.233)),dot(c,vec2(39.346,11.135))))*43758.5453);\n\
  vec2 v=vec2(float(a),float(b))+.05+.9*h-f;float s=fract(h.x*7.3+h.y*3.1),d=dot(v,v)/(.10+.34*s*s);if(d<near){near=d;to=v;dice=s;}}\n\
 float rise=(1.-smoothstep(.45,1.,near))*(.35+.65*dice),tone=fract(dice*17.3),hill=smoothstep(.30,.65,near)*(1.-smoothstep(.75,1.05,near));high=mix(.45,rise,fine);\n\
 o.xy=to*1.15*hill*(.35+.65*dice)*fine;o.z=(rise*(.10+.42*(tone-.35))-.13+.45*step(.96,tone)*rise)*fine;\n\
}\n\
float crack=(1.-smoothstep(.004,.010+px*.09,abs(n-.52+(m-.5)*.05)))*smoothstep(.55,.64,textureGrad(grainNoise,p*.017+.6,dx*.017,dy*.017).r)*min(1.,.05/px);\n\
o.z-=.6*crack;o.z+=(m-.5)*.16;o.w=SATU(smoothstep(.56,.74,n*.62+m*.38+(high-.40)*.22)*.8+crack);\n\
o*=on;if(side>.343){o.xy*=.35;o.z*=.35;}return o;\n\
}\n\
vec3 roadColor(vec3 Base,vec4 Road){\n\
float light=smoothstep(.12,.30,max(Base.r,max(Base.g,Base.b)));vec3 c=Base*(1.+Road.z*mix(1.,.3,light));return mix(c,vec3(.050,.068,.085)*(1.+Road.z),Road.w*light);\n\
}\n\
"
