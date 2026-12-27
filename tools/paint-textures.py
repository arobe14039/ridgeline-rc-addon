# Turns photographed surfaces into painted ones, for the look of the maps.
# Small detail joins into flat patches with clean edges, as if brushed on, and
# colors get stronger. Shapes stay as they are.
#   python3 -I tools/paint-textures.py <in.webp> <out.webp> [brush 1-12] [color 0-2]
# Each run paints again over its input, so always start from an unpainted picture.
import sys
import numpy as np
from PIL import Image,ImageFilter
def box(a,r):
 # Mean over a window of 2r+1, repeating at the edges as the textures do.
 p=np.pad(a,((r+1,r),(r+1,r))+((0,0),)*(a.ndim-2),'wrap').cumsum(0,dtype='float64').cumsum(1);n=2*r+1
 return ((p[n:,n:]-p[:-n,n:]-p[n:,:-n]+p[:-n,:-n])/n**2).astype('float32')
def strokes(rgb,solid,r):
 # Kuwahara: every pixel takes the mean of the calmest patch beside it. Patches
 # are weighted so that calm ones win smoothly. `solid` leaves out empty areas.
 h=max(1,r//2);w=box(solid,h)+1e-4;mean=box(rgb*solid[...,None],h)/w[...,None]
 lum=rgb@np.array([.3,.59,.11],'float32');m=box(lum*solid,h)/w;var=np.maximum(box(lum*lum*solid,h)/w-m*m,0)
 total=np.zeros_like(rgb);weight=np.zeros(lum.shape,'float32')
 for i in range(8):
  a=i*np.pi/4;d=(round(np.sin(a)*(r-h+1)),round(np.cos(a)*(r-h+1)))
  k=np.roll(w,d,(0,1))/(1e-5+np.roll(var,d,(0,1)))**2.2
  total+=np.roll(mean,d,(0,1))*k[...,None];weight+=k
 return total/weight[...,None]
def grade(rgb,color):
 # Stronger colors, deeper middles, and a hint of warm light over cool shade.
 l=(rgb@np.array([.3,.59,.11],'float32'))[...,None];c=l+(rgb-l)*(1+.45*color)
 mid=(l*(rgb.any(2,keepdims=True))).sum()/max(1,rgb.any(2).sum());c=mid+(c-mid)*(1+.08*color)
 return np.clip(c+np.array([.018,.004,-.022],'float32')*color*np.clip((l-mid)*4,-1,1),0,1)
def paint(image,brush=5,color=1.):
 a=np.asarray(image.convert('RGB')).astype('float32')/255;alpha=image.getchannel('A') if 'A' in image.getbands() else None
 solid=(a.max(2)>.03).astype('float32')
 if solid.mean()>.97:solid[:]=1
 out=strokes(a,solid,brush);out=strokes(out,solid,max(2,round(brush*.7)))
 # Keep what is dark on purpose, such as seams, and do not paint over the gaps.
 out=grade(out,color);out=np.where(solid[...,None]>0,out,a)
 done=Image.fromarray((out*255).round().astype('uint8')).filter(ImageFilter.UnsharpMask(1.2,70,2))
 if alpha is not None:done.putalpha(alpha)
 return done
# Relief to match: broad forms stay, grain goes.
def smooth(image,r=2.2):return image.convert('RGB').filter(ImageFilter.GaussianBlur(r))
if __name__=='__main__':
 src,out,*rest=sys.argv[1:];brush=int(rest[0]) if rest else 5;color=float(rest[1]) if len(rest)>1 else 1
 im=Image.open(src);paint(im,brush,color).save(out,quality=88,method=6,alpha_quality=82,exact=True)
