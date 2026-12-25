# Builds ridgeline/app/photo-sky.webp, the view over the Backyard's fence, from
# two Poly Haven panoramas (CC0): clouds from kloofendal_48d_partly_cloudy_puresky
# and trees from symmetrical_garden. Covers 90 degrees up to 45 degrees down.
# Usage: python3 -I tools/pack-sky.py <folder with both tonemapped .jpg files>
import sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
root=Path(sys.argv[1]);W,H=4096,1536
def load(name):
 im=Image.open(root/(name+'.jpg')).convert('RGB').resize((W,W//2),Image.LANCZOS)
 return np.asarray(im).astype('float32')[:H]
clouds,garden=load('kloofendal_48d_partly_cloudy_puresky'),load('symmetrical_garden')
# Turn the photographed sun to where the course's sunlight comes from.
SUN=.097
bright=clouds[:900].mean(2);bright=np.asarray(Image.fromarray(bright.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(40)))
at=np.unravel_index(bright[300:700].argmax(),bright[300:700].shape)[1]
clouds=np.roll(clouds,int(SUN*W)-at,1)
print('sun was at',at/W)
# Lift the low clouds clear of the trees and the fence, less and less higher up.
e=90-np.arange(H)*180/2048;t=np.clip((60-e)/45,0,1);src=(90-(e-8*t*t*(3-2*t)))*2048/180
lo=np.clip(src.astype(int),0,H-2);k=np.clip(src-lo,0,1).astype('float32')[:,None,None]
clouds=clouds[lo]*(1-k)+clouds[lo+1]*k
# The tonemapped photo is a deep violet blue. Lift it to a summer sky, paler low down.
c=clouds/255;light=c.mean(2,keepdims=True);blue=np.clip((c[...,2:]-c[...,:1])*2.2,0,1)
up=np.clip(1-np.arange(H)/1024,0,1)[:,None,None]
azure=np.array([.60,.79,.95])*(1-up**.6)+np.array([.20,.46,.83])*up**.6
sky=(c**.72)*(1-blue)+azure*(.62+.62*light)*blue
# Trees: everything under the first run of leaves met from above.
r,g,b=garden[...,0],garden[...,1],garden[...,2]
leaf=((b-g<9)&(garden.mean(2)<150)).astype('uint8')*255
leaf[:560]=0
solid=np.asarray(Image.fromarray(leaf).filter(ImageFilter.MedianFilter(3)))>127
deep=np.cumsum(solid,0)>90
mask=Image.fromarray(((solid|deep)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))
mask=np.asarray(mask).astype('float32')[...,None]/255
trees=(garden/255)**.88*np.array([1.02,1.03,.86])
# Haze in the distance, and plain lawn straight down.
out=sky*(1-mask)+trees*mask
down=np.clip((np.arange(H)-1330)/200,0,1)[:,None,None]
out=out*(1-down)+np.array([.40,.45,.24])*down
Image.fromarray((out.clip(0,1)*255).astype('uint8')).save(Path(__file__).parent.parent/'ridgeline/app/photo-sky.webp',quality=82,method=6)
