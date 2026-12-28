# Gives the Kitchen's pictures the painted look of the maps (paint-textures.py).
# The scans of a set share one picture, so each square is painted by itself:
# print and labels stay as they are. oak.jpg is drawn from scratch.
#   git show cbc6dbf:ridgeline/app/scan-kitchen-color.webp > originals/scan-kitchen-color.webp   (and -hob-, -pantry-, -larder-)
#   python3 -I tools/paint-kitchen.py <originals> [oak kitchen hob pantry larder]
import sys,importlib.util
from pathlib import Path
import numpy as np
from PIL import Image
here=Path(__file__).resolve().parent;app=here.parent/'ridgeline/app'
spec=importlib.util.spec_from_file_location('paint',here/'paint-textures.py');tool=importlib.util.module_from_spec(spec);spec.loader.exec_module(tool)
src=Path(sys.argv[1]) if len(sys.argv)>1 else None;wanted=sys.argv[2:]
HONEY=(.80,.50,.22,.55);WICKER=(.62,.40,.20,.6)
def squares(name,places,quality=88):
 im=Image.open(src/f'scan-{name}-color.webp').convert('RGB')
 for (x,y,w,h),brush,color,*tint in places:im.paste(tool.paint(im.crop((x,y,x+w,y+h)),brush,color,tint[0] if tint else None),(x,y))
 im.save(app/f'scan-{name}-color.webp',quality=quality,method=6);print(name,(app/f'scan-{name}-color.webp').stat().st_size>>10,'KB')
def kitchen():
 c=lambda i,j,w=1,h=1:(i*512,j*512,w*512,h*512)
 squares('kitchen',[
  (c(0,0),6,1.2),(c(1,0),7,1.2),(c(2,0),6,.5),((1536,0,576,1024),8,1.1,HONEY),((2112,0,448,1024),8,1.1,(.86,.66,.40,.5)),(c(5,0),5,1),(c(6,0),3,.8),(c(7,0),7,1.1),
  (c(0,1),8,1.1,(.80,.60,.36,.45)),(c(1,1),8,1,(.62,.44,.28,.5)),(c(2,1),7,1),(c(5,1),3,.8),(c(7,1),8,1,(.98,.78,.12,.7,1.35)),
  (c(0,2),9,1),(c(1,2),9,1),(c(2,2),5,1.2,WICKER),(c(3,2),8,1,(.66,.42,.25,.45)),(c(4,2),4,1.1,(.74,.50,.28,.35)),(c(5,2),5,.8),
  (c(0,3),5,.6),(c(1,3),8,1),(c(3,3,2,1),9,.9,(.86,.48,.30,.4))])
 glaze(c(5,1))
def glaze(box):
 """The tea set's sprigs, which the brush smears, put back in cobalt blue."""
 x,y,w,h=box;old=np.asarray(Image.open(src/'scan-kitchen-color.webp').convert('L').crop((x,y,x+w,y+h))).astype('float32')
 path=app/'scan-kitchen-color.webp';im=Image.open(path).convert('RGB');new=im.crop((x,y,x+w,y+h))
 # Only the three sprigs: darker than the glaze round them.
 for u,v,U,V in [(116,70,256,136),(108,136,176,250),(232,250,292,384)]:
  part=np.asarray(new.crop((u,v,U,V))).astype('float32');base=np.median(part.reshape(-1,3),0);line=np.clip((192-old[v:V,u:U])/60,0,1)[...,None]
  new.paste(Image.fromarray((base*(1-line)+np.array([34,72,150])*line).astype('uint8')),(u,v))
 # And the band round the saucer.
 b,a=np.mgrid[:h,:w];ring=np.clip(4-np.abs(np.hypot(a-201,b-444)-58)*.55,0,1)[...,None];full=np.asarray(new).astype('float32')
 line=np.clip((186-old)/50,0,1)[...,None];blue=np.array([222,212,194])*(1-line)+np.array([34,72,150])*line
 new=Image.fromarray((full*(1-ring)+blue*ring).astype('uint8'))
 im.paste(new,(x,y));im.save(path,quality=88,method=6);print('tea set')
def hob():squares('hob',[((0,0,2048,1536),5,.9)])
def pantry():squares('pantry',[((0,1024,1024,512),10,.9),((0,1536,512,512),8,.6),((1024,1024,1024,1024),4,.6)])
def larder():squares('larder',[((1658,1259,522,522),7,1.1),((2548,1259,530,522),7,1.1),((1013,1953,510,490),5,.8),((2776,2303,390,440),6,1.1),((0,1443,522,522),5,1)],84)   # cake, dinosaurs, rolls, berries: the rest is print
def oak():
 """Oak veneer drawn as clean bands: pale early wood, a crisp darker line, a few long flames."""
 S=2048;rng=np.random.default_rng(12);y,x=np.mgrid[:S,:S].astype('float32')
 def noise(sx,sy):
  fx=np.fft.fftfreq(S)[None];fy=np.fft.fftfreq(S)[:,None]
  a=np.fft.ifft2(np.fft.fft2(rng.standard_normal((S,S)))*np.exp(-2*((np.pi*fx*sx*.5)**2+(np.pi*fy*sy*.5)**2))).real
  return ((a-a.mean())/a.std()).astype('float32')
 smooth=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
 # Rings cut lengthwise: contour lines of a slow hill stretched along the grain.
 ring=x*44/S+noise(230,1500)*3.4+noise(70,900)*.4+noise(22,300)*.08;r=ring%1;k=np.floor(ring)%44
 line=(.45*smooth(.1,.85,r)+.55*smooth(.70,.74,r))*smooth(1.,.975,r);tone=rng.uniform(-1,1,45)[k.astype(int)]
 fleck=smooth(1.25,1.5,noise(3,110));broad=noise(260,700)
 light=np.array([206,160,104.]);dark=np.array([158,106,58.])
 c=light+(dark-light)*np.clip(.66*line+.12*tone+.10*broad+.3*fleck,0,1)[...,None]
 Image.fromarray(c.clip(0,255).astype('uint8')).save(app/'oak.jpg',quality=88);print('oak',(app/'oak.jpg').stat().st_size>>10,'KB')
for f in(oak,kitchen,hob,pantry,larder):
 if not wanted or f.__name__ in wanted:f()
