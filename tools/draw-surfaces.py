# Draws the tiling surfaces every course shares: ridgeline/app/photo-*.webp.
# Made up from scratch: two or three tones and one large pattern each, so they
# read as clean painted scenery beside the cars and never as photo noise.
# Color is evened out (the material tints it); alpha holds the height.
# Usage: python3 -I tools/draw-surfaces.py [names]   needs numpy, scipy, Pillow
import sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.spatial import cKDTree
app=Path(__file__).resolve().parent.parent/'ridgeline/app'
rng=np.random.default_rng(7)
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(w,h,sx,sy=None):
 """Soft tiling noise, 0 to 1; sx and sy are the size of a blob in pixels."""
 sy=sy or sx;fx=np.fft.fftfreq(w)[None];fy=np.fft.fftfreq(h)[:,None]
 a=np.fft.ifft2(np.fft.fft2(rng.standard_normal((h,w)))*np.exp(-2*((np.pi*fx*sx*.5)**2+(np.pi*fy*sy*.5)**2))).real
 return np.clip(.5+(a-a.mean())/a.std()*.2,0,1)
def cells(w,h,n,sx=1,sy=1,wx=0,wy=0):
 """Distances to the three nearest of n scattered points (tiling), and which."""
 p=np.empty((0,2));size=np.array([w,h]);k=np.array([sx,sy])
 while len(p)<n:                              # evenly scattered, never two at one spot
  c=rng.random((24,2))*size
  if len(p):
   d=np.abs(c[:,None]-p);d=np.minimum(d,size-d)/k;c=c[[np.argmax((d**2).sum(2).min(1))]]
  p=np.vstack([p,c[:1]])
 y,x=np.mgrid[:h,:w].astype(float);q=np.stack([(x+wx)%w,(y+wy)%h],-1).reshape(-1,2)
 tiled=np.vstack([p+[i*w,j*h] for i in(-1,0,1) for j in(-1,0,1)])
 d,at=cKDTree(tiled/k).query(q/k,k=3)
 return d.reshape(h,w,3),at.reshape(h,w,3)%n,(q[:,None]-tiled[at]).reshape(h,w,3,2)
def blend(c,to,k):return c+(np.array(to)-c)*np.asarray(k)[...,None]
def save(name,c,height,size=None,relief=1):
 """c: linear-ish color around 1, height: 0 to 1."""
 c=np.broadcast_to(c,height.shape+(3,)).astype(float)
 if size:c=np.stack([np.asarray(Image.fromarray(c[...,i].astype('f4')).resize(size,Image.BOX)) for i in range(3)],-1);height=np.asarray(Image.fromarray(height.astype('f4')).resize(size,Image.BOX))
 c=np.clip(c*.32/c.mean((0,1)),0,1)
 c=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
 lo,hi=np.percentile(height,[.5,99.5]);a=.7+.6*relief*(np.clip((height-lo)/(hi-lo),0,1)-.5)
 # Half a step of noise hides the 256 levels of a gentle slope.
 im=Image.fromarray((np.dstack([c,a+(rng.random(a.shape)-.5)/255]).clip(0,1)*255+.5).astype('uint8'),'RGBA')
 im.save(app/f'photo-{name}.webp',quality=86,alpha_quality=90,method=6,exact=True)
 print(name,im.size,(app/f'photo-{name}.webp').stat().st_size>>10,'KB')
def boards():
 """Eight boards side by side, grain running down. Long calm lines, a knot or two."""
 w,h=1024,1024;y,x=np.mgrid[:h,:w].astype(float);out=np.ones((h,w,3));high=np.ones((h,w))
 wander=noise(w,h,90,420);fine=noise(w,h,5,300);broad=noise(w,h,40,500)
 for b in range(8):
  s=slice(b*128,b*128+128);u=(x[:,s]-b*128-64);v=y[:,s]
  ring=(u+rng.uniform(-90,90))*.075+(wander[:,s]-.5)*10
  for k in range([1,2,0,1,2,1,0,2][b]):
   kx,ky,r=rng.uniform(-34,34),rng.uniform(0,h),rng.uniform(9,17)
   dy=(v-ky+h/2)%h-h/2;d=np.hypot((u-kx)/r,dy/(r*1.5))
   push=np.exp(-(((u-kx)/(r*2.4))**2+(dy/(r*5))**2));ring=ring*(1-push)+push*(d*2.6)
   knot=smooth(1.05,.75,d);high[:,s]-=.25*knot
   out[:,s]=blend(out[:,s],[.42,.34,.28],knot*.85)
  phase=ring%1;line=smooth(.0,.62,phase)*smooth(1.,.86,phase)      # soft early wood, crisp late wood
  tone=.86+.22*rng.random()+.10*(broad[:,s]-.5)
  hue=np.array([1+.05*rng.uniform(-1,1),1,1+.06*rng.uniform(-1,1)])
  shade=1-.30*line-.12*smooth(.58,.72,fine[:,s])
  out[:,s]*=(shade*tone)[...,None]*hue*(1-np.array([0,.05,.10])*line[...,None])
  high[:,s]-=.30*line+.12*smooth(.58,.72,fine[:,s])
  # Worn, paler edges; a dark hairline between two boards.
  edge=64-np.abs(u);chip=5+7*noise(128,h,26,60)
  out[:,s]=blend(out[:,s],[1.16,1.13,1.07],.55*smooth(chip+3,chip-3,edge));high[:,s]-=.25*smooth(8,0,edge)
  out[:,s]*=(1-.6*smooth(2,0,edge))[...,None]
 save('boards',out,high)
def bark():
 """Broad plates with soft furrows between them, calm enough to read from afar."""
 w,h=1024,1024;wx=(noise(w,h,70,190)-.5)*64+(noise(w,h,13,48)-.5)*22;wy=(noise(w,h,110)-.5)*60+(noise(w,h,20)-.5)*80
 d,at,_=cells(w,h,72,1,7,wx,wy);gap=d[...,1]-d[...,0]
 plate=smooth(-3,18,gap);tone=rng.random(90)[at[...,0]];grain=noise(w,h,11,170);moss=noise(w,h,170,260)
 high=plate*(.66+.16*tone)+.2*(grain-.5)*plate
 c=np.ones((h,w,3))*(.88+.17*tone+.15*(smooth(.36,.64,grain)-.5))[...,None]
 c=blend(c,[1.24,1.18,1.07],.34*smooth(10,17,gap)*smooth(32,17,gap))    # a lit rim on every plate
 c=blend(c,[.92,1.12,.56],.36*smooth(.62,.8,moss)*plate)
 c=blend(c,[.60,.51,.44],(1-plate)*.8)
 save('bark',c,high)
def soil():
 """Packed earth: soft lumps, a few cracks and rounded pebbles of two sizes."""
 w,h=1024,1024;lump=noise(w,h,130);small=noise(w,h,34);high=.30*lump+.16*small
 c=np.ones((h,w,3))*(.74+.46*smooth(.3,.7,lump)+.16*(smooth(.42,.58,small)-.5))[...,None]
 wx=(noise(w,h,40)-.5)*46;wy=(noise(w,h,40)-.5)*46
 d,_,_=cells(w,h,22,1,1,wx,wy);crack=smooth(17,3,d[...,1]-d[...,0])*smooth(.55,.72,noise(w,h,170))
 c*=(1-.17*crack)[...,None];high-=.07*crack
 clump=noise(w,h,150)>.56                                          # stones lie in groups
 yy,xx=np.mgrid[:h,:w]
 bx,by=(noise(w,h,20)-.5)*15,(noise(w,h,20)-.5)*15               # broken stones, not marbles
 for n,size,seed in((420,(3,8),0),(90,(9,19),1)):
  d,at,v=cells(w,h,n,1,1,bx,by);r=rng.uniform(*size,n);keep=rng.random(n)<(.5 if seed else .42);a=rng.random(n)*np.pi;flat=rng.uniform(.62,.95,n);i=at[...,0]
  p,q=v[...,0,0],v[...,0,1];s,t=np.cos(a[i]),np.sin(a[i]);e=np.hypot(p*s+q*t,(q*s-p*t)/flat[i])/r[i]
  home=clump[(np.round(yy+by-q)%h).astype(int),(np.round(xx+bx-p)%w).astype(int)];e=np.where(keep[i]&home,e,9);on=smooth(1.04,.92,e);dome=smooth(1.,.45,e)
  tone=rng.uniform(.86,1.36,n)[i];warm=rng.uniform(-.08,.08,n)[i]
  c*=(1-.12*smooth(1.7,1.,e)*(1-on))[...,None]                    # each sits in its own dent
  c=c*(1-on)[...,None]+on[...,None]*(tone*(.80+.28*dome))[...,None]*np.stack([1+warm,np.ones_like(warm),1-warm],-1)
  high=high*(1-on)+on*(high*.5+.12+(.22 if seed else .13)*dome)
 save('soil',c,high,relief=.7)
def rock():
 """Broad flat faces meeting in soft worn edges, and a few cracks."""
 w,h=1024,1024;wx=(noise(w,h,120)-.5)*90;wy=(noise(w,h,120)-.5)*90
 n=30;d,at,v=cells(w,h,n,1,1,wx,wy);tilt=rng.normal(0,.0042,(n,2));lift=rng.random(n)
 face=lambda k:lift[at[...,k]]*.5+(v[...,k,:]*tilt[at[...,k]]).sum(-1)
 gap=d[...,1]-d[...,0];mix=smooth(-34,34,gap)
 high=face(0)*mix+face(1)*(1-mix);tone=rng.uniform(.84,1.14,n);tone=tone[at[...,0]]*mix+tone[at[...,1]]*(1-mix)
 stain=noise(w,h,110,70);speck=noise(w,h,16)
 c=np.ones((h,w,3))*(tone+.16*(smooth(.4,.6,stain)-.5)+.07*(smooth(.45,.55,speck)-.5))[...,None]
 c=blend(c,[1.25,1.22,1.16],.07*smooth(14,1,gap))
 d2,_,_=cells(w,h,9,1,1,wx*1.4+30*(speck-.5),wy*1.4);crack=smooth(12,2,d2[...,1]-d2[...,0])*smooth(.54,.66,noise(w,h,150))
 c=blend(c,[.62,.58,.57],.55*crack);high-=.16*crack-.05*(speck-.5)
 save('rock',c,high,relief=.8)
def grass():
 """The mat under the standing blades: short leaves lying over one another."""
 S=2048;im=Image.new('RGB',(S,S),(88,96,70));hi=Image.new('L',(S,S),40);a,b=ImageDraw.Draw(im),ImageDraw.Draw(hi);n=6500
 tones=np.array([[118,140,82],[140,164,92],[164,184,108],[186,204,128],[150,160,104]])
 for i in range(n):
  x,y=rng.random(2)*S;t=rng.random()*2*np.pi;l=rng.uniform(80,170);k=rng.uniform(8,14);bend=rng.uniform(-.5,.5);q=i/n
  c=tuple((tones[rng.integers(5)]*(.80+.14*q)).astype(int));z=int(50+190*q)
  mid=np.array([np.cos(t+bend*.5),np.sin(t+bend*.5)])*l*.55;tip=mid+np.array([np.cos(t+bend),np.sin(t+bend)])*l*.45;side=np.array([-np.sin(t),np.cos(t)])*k
  pts=np.array([-side*.7,mid-side,tip,mid+side,side*.7])+[x,y]
  for ox in(-S,0,S):
   for oy in(-S,0,S):
    q2=pts+[ox,oy]
    if q2[:,0].max()<0 or q2[:,1].max()<0 or q2[:,0].min()>S or q2[:,1].min()>S:continue
    a.polygon([tuple(p) for p in q2],fill=c);b.polygon([tuple(p) for p in q2],fill=z)
 c=(np.asarray(im).astype(float)/255)**2.2;c=c.mean(2,keepdims=True)*(1-.45)+c*.45
 save('grass',c,np.asarray(hi)/255.,(1024,1024),relief=.26)
def concrete():
 """Cast slab: large soft patches, a few pale chips and round pits."""
 w,h=512,512;patch=noise(w,h,120);mid=noise(w,h,26)
 c=np.ones((h,w,3))*(.93+.14*smooth(.35,.65,patch)+.05*(smooth(.42,.58,mid)-.5))[...,None];high=.5+.2*patch+.1*mid
 d,at,_=cells(w,h,110);r=rng.uniform(2,4.6,110)[at[...,0]];kind=rng.random(110)[at[...,0]];on=smooth(1.1,.8,d[...,0]/r)
 c=blend(c,[1.22,1.2,1.15],on*(kind<.36));c=blend(c,[.82,.80,.79],on*((kind>.36)&(kind<.62)));high-=.3*on*(kind>.9);c*=(1-.25*on*(kind>.9))[...,None]
 save('concrete',c,high)
def brick():
 """Eight fired bricks standing side by side: rubbed corners, a chip or two."""
 w,h=1024,512;c=np.ones((h,w,3));high=np.ones((h,w));y,x=np.mgrid[:h,:w].astype(float);cloud=noise(w,h,60);grit=noise(w,h,12)
 for b in range(8):
  s=slice(b*128,b*128+128);u=np.abs(x[:,s]-b*128-63.5);e=np.minimum(64-u,20)+14*(noise(128,h,30)-.5)
  t=rng.uniform(.84,1.14);c[:,s]*=(t+.24*(smooth(.35,.65,cloud[:,s])-.5)+.10*(smooth(.45,.55,grit[:,s])-.5))[...,None]*np.array([1,1+rng.uniform(-.05,.05),1+rng.uniform(-.08,.04)])
  c[:,s]=blend(c[:,s],[1.32,1.2,1.1],.5*smooth(11,4,e));high[:,s]=.8-.5*smooth(10,-2,e)+.18*grit[:,s]
 d,at,_=cells(w,h,120);on=smooth(1.1,.8,d[...,0]/rng.uniform(3,8,120)[at[...,0]])*(rng.random(120)[at[...,0]]<.4)
 c*=(1-.35*on)[...,None];high-=.35*on
 save('brick',c,high)
def sack():
 """Burlap: thick threads over and under."""
 w=h=512;n=26;y,x=np.mgrid[:h,:w].astype(float);wx,wy=(noise(w,h,70)-.5)*10,(noise(w,h,70)-.5)*10
 u,v=(x+wx)*n/w,(y+wy)*n/h;i,j=np.floor(u).astype(int)%n,np.floor(v).astype(int)%n;fu,fv=u%1-.5,v%1-.5;over=(i+j)%2==0
 thick=rng.uniform(.36,.47,(2,n));ta,tb=thick[0][i],thick[1][j]
 up=np.sqrt(np.clip(1-(fu/ta)**2,0,1))*(.55+.45*np.cos(fv*np.pi));across=np.sqrt(np.clip(1-(fv/tb)**2,0,1))*(.55+.45*np.cos(fu*np.pi))
 a=np.where(over,up,across);b=np.where(over,across,up)*.45;high=np.maximum(a,b)
 tone=np.where(over,rng.uniform(.86,1.14,n)[i],rng.uniform(.86,1.14,n)[j])
 save('sack',np.ones((h,w,3))*((.42+.68*high)*tone)[...,None],high)
def cliff():
 """Red Rock's cliff: level beds of sandstone, worn round, with a shaded gap under each."""
 w,h=1024,1024;y,x=np.mgrid[:h,:w].astype(float)
 sag=(noise(w,h,420,200)-.5)*52+(noise(w,h,90,60)-.5)*15;v=(y+sag)%h
 cuts=[0];                                                            # thick and thin beds by turns
 for t in(118,40,88,30,150,52,34,126,46,96,28,132):cuts.append(cuts[-1]+t)
 cuts=np.array(cuts)*h/cuts[-1];n=len(cuts)-1;i=np.zeros((h,w),int);u=np.full((h,w),1e4)
 for b in range(n):                                                   # every bed swells and thins out on its own
  d=(v-cuts[b]-(noise(w,8,190)[:1]-.5)*62)%h;on=d<u;i[on]=b;u=np.where(on,d,u)
 under=np.full((h,w),1e4)
 for k in range(1,48):                                                # pixels above the foot of the bed
  under=np.where((np.roll(i,-k,0)!=i)&(under>k),k,under)
 out=rng.uniform(.25,1,n);tone=np.array([1.08,.80,1.0,.74,1.16,.86,1.2,.94,.76,1.1,.82,1.02])[i]
 wear=noise(w,h,150,70);u+=(wear-.5)*8
 lip=smooth(0,16,u);under=smooth(0,20,under-(wear-.5)*8)                       # round top, undercut foot
 high=(.42+.5*out[i])*(.35+.65*np.minimum(lip,.3+.7*under))
 # Upright breaks: a few in each thick bed, at places of its own.
 gap=np.full((h,w),99.)
 for b in range(n):
  if cuts[b+1]-cuts[b]<45:continue
  m=i==b
  for k in range(rng.integers(1,4)):
   at=rng.uniform(0,w);d=np.abs((x+(wear-.5)*60-at+w/2)%w-w/2);gap=np.where(m,np.minimum(gap,d),gap)
 joint=smooth(15,2,gap)*smooth(.42,.62,noise(w,h,120,150));corner=smooth(34,8,gap)*(1-joint)
 fine=noise(w,h,260,9);stain=noise(w,h,60,190)
 c=np.ones((h,w,3))*(tone*(1+.13*(smooth(.44,.58,fine)-.5)+.20*(smooth(.4,.62,stain)-.5)))[...,None]
 c=blend(c,[1.42,1.36,1.26],.5*smooth(3,9,u)*smooth(26,10,u))         # light catches the worn top
 c=blend(c,[.44,.36,.38],.78*(1-under)*(.45+.55*smooth(.36,.6,noise(w,h,170,90))))
 c=blend(c,[.62,.52,.50],.34*joint);c=blend(c,[1.25,1.2,1.12],.08*corner)
 high-=.10*joint+.05*(fine-.5)
 save('cliff',c,high)
def gravel():
 """Red Rock's floor: smooth sand in broad drifts with flat stones lying in groups."""
 w,h=1024,1024;yy,xx=np.mgrid[:h,:w];lump=noise(w,h,190,130);small=noise(w,h,46,30);high=.26*lump+.06*small
 c=np.ones((h,w,3))*(.86+.24*smooth(.34,.66,lump)+.07*(smooth(.42,.58,small)-.5))[...,None]
 wx,wy=(noise(w,h,60)-.5)*60,(noise(w,h,60)-.5)*60
 d,_,_=cells(w,h,16,1,1,wx,wy);crack=smooth(13,3,d[...,1]-d[...,0])*smooth(.56,.7,noise(w,h,190));c*=(1-.14*crack)[...,None];high-=.06*crack
 bx,by=(noise(w,h,22)-.5)*16,(noise(w,h,22)-.5)*16;clump=noise(w,h,130)>.54
 for n,size,seed in((520,(4,10),0),(90,(12,27),1)):
  d,at,v=cells(w,h,n,1,1,bx,by);r=rng.uniform(*size,n);keep=rng.random(n)<(.55 if seed else .5);a=rng.random(n)*np.pi;flat=rng.uniform(.58,.92,n);i=at[...,0]
  p,q=v[...,0,0],v[...,0,1];s,t=np.cos(a[i]),np.sin(a[i]);e=np.hypot(p*s+q*t,(q*s-p*t)/flat[i])/r[i]
  home=clump[(np.round(yy+by-q)%h).astype(int),(np.round(xx+bx-p)%w).astype(int)];e=np.where(keep[i]&home,e,9);on=smooth(1.04,.9,e);dome=smooth(1.,.5,e)
  tone=rng.uniform(.72,1.42,n)[i];warm=rng.uniform(-.05,.09,n)[i]
  c*=(1-.16*smooth(1.6,1.,e)*(1-on))[...,None]
  c=c*(1-on)[...,None]+on[...,None]*(tone*(.82+.24*dome))[...,None]*np.stack([1+warm,np.ones_like(warm),1-warm],-1)
  high=high*(1-on)+on*(high*.5+.12+(.24 if seed else .13)*dome)
 save('gravel',c,high,relief=.75)
made=dict(boards=boards,bark=bark,soil=soil,rock=rock,grass=grass,concrete=concrete,brick=brick,sack=sack,cliff=cliff,gravel=gravel)
if __name__=='__main__':
 for i,(name,draw) in enumerate(made.items()):
  if len(sys.argv)<2 or name in sys.argv[1:]:rng=np.random.default_rng(70+i);draw()
