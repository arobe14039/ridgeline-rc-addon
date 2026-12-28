# Turns photographed surfaces into painted ones, for the look of the maps.
# Small detail joins into flat patches with clean edges, as if brushed on, and
# colors get stronger. Shapes stay as they are.
#   python3 -I tools/paint-textures.py <in.webp> <out.webp> [brush 1-12] [color 0-2]
# Each run paints again over its input, so always start from an unpainted picture.
import re,sys
from pathlib import Path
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
def boards(rgb,r):
 # For planks that stand upright in the picture: strokes run along the grain, and
 # the lines that are left get a little stronger. Edges across them stay put.
 lum=rgb@np.array([.3,.59,.11],'float32');n=2*r+1;total=np.zeros_like(rgb);weight=np.zeros(lum.shape,'float32')
 for i in range(-r,r+1):
  k=np.exp(-(np.roll(lum,i,0)-lum)**2/.012);total+=np.roll(rgb,i,0)*k[...,None];weight+=k
 long=total/weight[...,None];soft=box(long,max(2,r//5))
 return np.clip(soft+(long-soft)*1.25,0,1)
def grade(rgb,color,tint=None):
 # Stronger colors, deeper middles, and a hint of warm light over cool shade.
 lum=np.array([.3,.59,.11],'float32');l=(rgb@lum)[...,None];c=l+(rgb-l)*(1+.55*color)
 # A tint is the color the thing should have: hues lean to it, light and dark stay.
 if tint is not None:
  t=np.array(tint[:3],'float32');c+=(l*t/(t@lum)-c)*tint[3]
  if len(tint)>4:c=np.maximum(c,0)**(1/tint[4]);l=(c@lum)[...,None]
 mid=(l*(rgb.any(2,keepdims=True))).sum()/max(1,rgb.any(2).sum());c=mid+(c-mid)*(1+.08*color)
 return np.clip(c+np.array([.018,.004,-.022],'float32')*color*np.clip((l-mid)*4,-1,1),0,1)
def paint(image,brush=5,color=1.,tint=None):
 a=np.asarray(image.convert('RGB')).astype('float32')/255;alpha=image.getchannel('A') if 'A' in image.getbands() else None
 solid=(a.max(2)>.03).astype('float32')
 if solid.mean()>.97:solid[:]=1
 out=strokes(strokes(a,solid,brush),solid,max(2,round(brush*.7))) if brush>0 else boards(a,-brush) if brush else a
 # Keep what is dark on purpose, such as seams, and do not paint over the gaps.
 out=grade(out,color,tint);out=np.where(solid[...,None]>0,out,a)
 done=Image.fromarray((out*255).round().astype('uint8'))
 if brush>0:done=done.filter(ImageFilter.UnsharpMask(1.2,70,2))
 if alpha is not None:done.putalpha(alpha)
 return done
# Relief to match: broad forms stay at half strength, grain goes.
def smooth(image,r=2.2):
 a=np.asarray(image.convert('RGB').filter(ImageFilter.GaussianBlur(r))).astype('float32');return Image.fromarray((128+(a-128)*np.array([.55,.55,1],'float32')).clip(0,255).round().astype('uint8'))
# What a whole folder gets. brush: size at 1024 pixels, below zero for the
# length of strokes along upright planks, color: strength, and
# maybe a tint (red, green, blue, how much, and maybe a gamma to lift dark ones). First match wins.
GREEN=(.20,.44,.09,.62)
LOOKS=[
 (r'desert-barrel',5,.5,(.93,.90,.84,1,2.2)),
 (r'lubricant|leather-cleaner|cleaner-tin|compost|spray-paint|measuring|lifeboat|clamp|desert-metal|desert-portable',0,.5),    # lettering: color only
 (r'baseball|football',2,.5),
 (r'desert-.*(boulders|rocks|stones)-01',9,.8,(.52,.47,.46,.35)),(r'desert-quiver-tree-01-1|desert-(cheiri|crystal|othonna-cerarioides-1)',4,.9,(.30,.44,.20,.5)),
 (r'sprig|searsia|nettle|shrub|weed|rooibos|fern|potted-plant-0[12]-1',4,.9,GREEN),
 (r'periwinkle|gazania|ursinia|empodium|celandine|dandelion',3,1.3),
 (r'boulder|moon-rock',9,.8,(.52,.47,.46,.35)),(r'stump',3,1,(.60,.40,.22,.4)),(r'branches',8,1,(.52,.33,.18,.4)),
 (r'planter-box',-14,.35,(.62,.40,.22,.2)),(r'trash-can',5,.9,(.50,.56,.60,.5,1.7)),
 (r'crate|bench|ladder|stool|bucket|wicker|broom|table-chair|dead-tree|dead-quiver|quiver',6,1.2,(.62,.36,.17,.35)),
 (r'handsaw|hatchet',2,.9),(r'planter-pot|potted-plant',7,1.1,(.78,.36,.18,.5)),(r'gnome|duck|spino|shark|hat|boots|torch|mallet|dogbowl',4,1),(r'.',5,.9)]
if __name__=='__main__':
 src,out,*rest=sys.argv[1:]
 if not Path(src).is_dir():
  brush=int(rest[0]) if rest else 5;color=float(rest[1]) if len(rest)>1 else 1
  paint(Image.open(src),brush,color).save(out,quality=88,method=6,alpha_quality=82,exact=True);sys.exit()
 # A folder: python3 -I tools/paint-textures.py <originals> <app folder> [pattern]
 for f in sorted(Path(src).glob('scan-*.webp')):
  name=f.stem[5:]
  if rest and not re.search(rest[0],name):continue
  # Shared pictures of the other courses carry many labels: name them to paint them.
  if not rest and re.match('desert|kitchen|pantry|larder|hob|items',name):continue
  im=Image.open(f)
  if name.endswith('-n'):smooth(im,2.2*im.width/1024).save(Path(out)/f.name,quality=84,method=6);continue
  _,brush,color,*tint=next(k for k in LOOKS if re.search(k[0],name))
  paint(im,round(brush*im.width/1024) if brush<=0 else max(2,round(brush*im.width/1024)),color,tint[0] if tint else None).save(Path(out)/f.name,quality=86,method=6,alpha_quality=82,exact=True)
