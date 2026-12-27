# Draws ridgeline/app/photo-sky.webp, the evening sky and the tree line over the
# Backyard's fence: soft painted clouds, neighbours' roofs, three rows of trees.
# Covers 90 degrees up to 45 degrees down. Usage: python3 -I tools/draw-sky.py
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
W,H=4096,1536
SUN=.097                                       # where the course's sunlight comes from
rng=np.random.default_rng(11)
row=lambda deg:(90-deg)*2048/180
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rgb=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],'f4')/255
y,x=np.mgrid[:H,:W].astype('f4')
def noise(size,h=H):
 a=rng.standard_normal((h//8,W//8)).astype('f4');fy,fx=np.fft.fftfreq(h//8)[:,None],np.fft.fftfreq(W//8)[None]
 a=np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*((np.pi*size/16)**2*(fx**2+fy**2)))).real;a=(a/a.std()*.2+.5).astype('f4')
 return np.asarray(Image.fromarray(a).resize((W,h),Image.BICUBIC))
# ---- Air: violet blue overhead, peach over the trees, gold round the sun.
e=(90-y*180/2048)
stops=[(-45,'f3c89a'),(10,'f6c793'),(24,'f3cfa6'),(36,'cfd3d6'),(52,'8fb6e0'),(90,'4e7fc8')]
at=np.array([s[0] for s in stops],'f4');sky=np.stack([np.interp(e[:,0],at,[rgb(s[1])[i] for s in stops]) for i in range(3)],-1)[:,None].repeat(W,1).astype('f4')
away=np.abs((x/W-SUN+.5)%1-.5)*360
glow=np.exp(-((away*np.cos(np.radians(e))/38)**2+((e-34)/26)**2))[...,None]
sky=sky*(1-.62*glow)+rgb('ffdd9a')*.62*glow
def puffs(items,wobble,light,z=.55):
 """Heaps of round tufts as one relief. items: (x, y, radius). Gives cover, light, depth."""
 top=np.full((H,W),-1e4,'f4');nx=np.zeros((H,W),'f4');ny=np.zeros((H,W),'f4');dx,dy=wobble
 for cx,cy,r in items:
  for ox in(-W,0,W):
   a,b,c,d=int(cx+ox-r*1.3),int(cx+ox+r*1.3)+1,int(cy-r*1.3),int(cy+r*1.3)+1
   a,b,c,d=max(a,0),min(b,W),max(c,0),min(d,H)
   if a>=b or c>=d:continue
   s=np.s_[c:d,a:b];u=(x[s]+dx[s]-cx-ox)/r;v=(y[s]+dy[s]-cy)/r;q=1-u*u-v*v
   h=np.sqrt(np.clip(q,0,1))*r+cy*.10
   on=(q>0)&(h>top[s]);top[s][on]=h[on];nx[s][on]=u[on];ny[s][on]=v[on]
 cover=top>-1e3;nz=np.sqrt(np.clip(1-nx*nx-ny*ny,0,1))
 return cover,nx*light[0]+ny*light[1]+nz*light[2],nz
soft=lambda m,r:np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype('f4')/255
# ---- Clouds: a flat base, a heaped top, lit from the sun's side.
heaps=[]
for i in range(24):
 cx,deg=(i+rng.uniform(-.3,.3))*W/24,rng.choice([36,40,45,52,60],p=[.26,.26,.22,.16,.10])+rng.uniform(-2,2)
 wide=rng.uniform(90,230)*(1 if deg<50 else 1.25);base=row(deg)
 for k in range(int(wide/6)):
  u=rng.normal(0,.42);u=np.clip(u,-1.1,1.1);r=wide*rng.uniform(.10,.26)*(1.12-.6*abs(u))
  heaps.append((cx+u*wide,base-abs(rng.normal(0,.24))*wide*(1.1-abs(u))-r*.35,r))
bend=((noise(46)-.5)*30+(noise(17)-.5)*13,(noise(46)-.5)*30+(noise(17)-.5)*13)
toward=((x/W-SUN+.5)%1-.5);side=-np.sign(toward)*np.minimum(1,np.abs(toward)*9)
cover,_,nz=puffs(heaps,bend,(0,0,1))
# Normals once more with the light on the correct side of the sky.
_,lx,_=puffs(heaps,bend,(1,0,0));_,ly,_=puffs(heaps,bend,(0,1,0))
lit=.52*lx*side-.62*ly+.34*nz;shade=soft(.5+.5*lit,7)
cloud=rgb('a9a6cf')*(1-smooth(.30,.56,shade))[...,None]+rgb('ffe6c4')*smooth(.30,.56,shade)[...,None]
cloud=cloud*(1-smooth(.62,.86,shade)[...,None])+rgb('fffaf0')*smooth(.62,.86,shade)[...,None]
thin=(soft(cover,5)*(.72+.2*smooth(28,46,e)))[...,None]
sky=sky*(1-thin)+cloud*thin
# ---- Trees: far rows pale and blue, the near one deep green with lit crowns.
S=2
def leafage(d,cx,cy,r,look,leaf,sun):
 """One clump of foliage: small leaves laid from the shaded underside to the lit top."""
 n=int(26+(r/leaf)**2*3.1);a=rng.random(n)*2*np.pi;q=np.sqrt(rng.random(n))*(1+.12*np.sin(a*5+cx));u,v=np.cos(a)*q,np.sin(a)*q
 lit=.46*u*sun-.62*v+.30*np.sqrt(np.clip(1-q*q,0,1))+rng.normal(0,.13,n);order=np.argsort(lit)
 d.ellipse([(cx-r*.86)*S,(cy-r*.86)*S,(cx+r*.86)*S,(cy+r*.86)*S],fill=look[0])
 for i in order:
  k=0 if lit[i]<-.12 else 1 if lit[i]<.22 else 2 if lit[i]<.52 else 3;t=rng.random()*np.pi;l=leaf*rng.uniform(.8,1.35);px,py=(cx+u[i]*r)*S,(cy+v[i]*r)*S
  c,z=np.cos(t)*l*S,np.sin(t)*l*S;d.polygon([(px-c,py-z),(px-z*.42,py+c*.42),(px+c,py+z),(px+z*.42,py-c*.42)],fill=look[k])
def trees(count,deg,spread,size,look,haze,leaf,firs=0):
 global sky
 look=[tuple(int(v*255) for v in rgb(c)*(1-haze)+rgb('f0c79c')*haze) for c in look];im=Image.new('RGB',(W*S,H*S),look[1]);cover=Image.new('L',(W*S,H*S),0)
 class Both:                                     # paints the picture and its outline together
  def __getattr__(self,name):return lambda *a,fill=None:(getattr(one,name)(*a,fill=fill),getattr(two,name)(*a,fill=255))
 one,two=ImageDraw.Draw(im),ImageDraw.Draw(cover);d=Both()
 poplar=rng.random(count)<firs
 for i in rng.permutation(count):
  cx=(i+rng.uniform(-.35,.35))*W/count;top=row(deg+rng.normal(0,spread));wide=size*rng.uniform(.8,1.25)
  for ox in(-W,0,W):
   x0=cx+ox
   if x0<-wide*2 or x0>W+wide*2:continue
   keep=rng.bit_generator.state;sun=1. if ((cx/W-SUN+.5)%1-.5)<0 else -1.
   if poplar[i]:
    for k in range(60):
     t=k/59;w=wide*.30*np.sin(np.pi*min(1,.12+t*.62))
     leafage(d,x0+rng.uniform(-1,1)*w*.7,top-wide*.5+t*wide*2.5,w*.55+wide*.05,look,leaf*.85,sun)
   else:
    clumps=[(rng.random()*2*np.pi,np.sqrt(rng.random())) for _ in range(42)]
    for j in range(26):leafage(d,x0+rng.normal(0,.55)*wide,top+wide*rng.uniform(1.3,3.),wide*rng.uniform(.2,.32),[look[0],look[0],look[1],look[1]],leaf,sun)
    for a,q in sorted(clumps,key=lambda c:-np.sin(c[0])*c[1]):leafage(d,x0+np.cos(a)*q*wide*.86,top+wide*.9+np.sin(a)*q*wide*.78,wide*rng.uniform(.15,.27),look,leaf,sun)
   if ox!=W:rng.bit_generator.state=keep
 two.rectangle((0,int(row(deg)+size*2.2)*S,W*S,H*S),fill=255)
 c=np.asarray(im.resize((W,H),Image.LANCZOS)).astype('f4')/255;m=np.asarray(cover.resize((W,H),Image.LANCZOS)).astype('f4')[...,None]/255;sky=sky*(1-m)+c*m
trees(34,26,1.6,110,('5d7690','6f8c9a','a0ac94','d8c890'),.30,4.5,.3)
# Neighbours' roofs between the rows.
im=Image.new('RGBA',(W*S,H*S),(0,0,0,0));d=ImageDraw.Draw(im)
def house(u,deg,w,roof,wall,lamp):
 cx,t=u*W*S,row(deg)*S;w*=S;h=w*.42
 d.rectangle((cx-w*.86,t+h*.96,cx+w*.86,H*S),fill=wall)
 d.polygon([(cx-w,t+h),(cx-w*.72,t),(cx+w*.72,t),(cx+w,t+h)],fill=roof)
 for i in range(1,7):yy=t+h*i/7;k=.72+.28*i/7;d.line((cx-w*k,yy,cx+w*k,yy),fill=tuple(int(v*.86) for v in roof[:3])+(255,),width=3)
 d.rectangle((cx+w*.3,t-h*.42,cx+w*.46,t+h*.3),fill=(150,92,74,255));d.rectangle((cx+w*.28,t-h*.48,cx+w*.48,t-h*.38),fill=(112,70,60,255))
 d.rectangle((cx-w,t+h*.95,cx+w,t+h*1.03),fill=(240,226,205,255))
 for k in(-.5,.1,.55):
  if k<.5 or lamp:d.rectangle((cx+w*k-w*.1,t+h*1.25,cx+w*k+w*.1,t+h*1.9),fill=(255,214,130,255) if lamp else (110,128,160,255),outline=(240,226,205,255),width=6)
house(.33,30,170,(146,92,84,255),(222,196,160,255),1);house(.60,29,200,(96,104,132,255),(214,200,178,255),0);house(.88,31,160,(158,104,72,255),(196,206,196,255),1)
for u in(.20,.47,.745):
 cx,t=u*W*S,row(37)*S;d.rectangle((cx-7,t,cx+7,H*S),fill=(104,82,78,255));d.rectangle((cx-70,t+30,cx+70,t+42),fill=(104,82,78,255));[d.rectangle((cx+k-5,t+18,cx+k+5,t+30),fill=(90,130,140,255)) for k in(-60,-30,30,60)]
im=np.asarray(im.resize((W,H),Image.LANCZOS)).astype('f4')/255;m=im[...,3:];sky=sky*(1-m)+(im[...,:3]*.88+rgb('f0c79c')*.12)*m
trees(22,24,3,140,('24503f','3d7048','7c9a4c','d3c25c'),.10,6,.25)
trees(14,20,4.5,185,('17402f','2c6236','6f9636','c9c24a'),0,8)
down=smooth(-8,-20,e)[...,None];sky=sky*(1-down)+rgb('5d7a34')*down
im=Image.fromarray((sky.clip(0,1)*255+.5).astype('uint8'));im.save(Path(__file__).resolve().parent.parent/'ridgeline/app/photo-sky.webp',quality=84,method=6)
