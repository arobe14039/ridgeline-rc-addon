# Called by pack-scans.mjs. Shrinks the textures and bakes crevice shading
# into the color. Prints average roughness and metalness for each material.
import json,sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image,ImageFilter
app=sys.argv[1]
# Makers' names on toys and tools: [left, top, right, bottom] as parts of the
# picture. Covered with the surface just beside them.
NAMES={'lifeboat':[(.53,.57,.62,.73)],'clamp':[(.305,.30,.355,.47),(.395,.31,.45,.45)],'felthat':[(.255,.895,.345,.97)],
 'rubber-boots-0':[(.43,.04,.495,.077),(.625,.382,.695,.422)]}
def cover(im,box):
 l,t,r,b=(int(v*im.size[i%2]) for i,v in enumerate(box));a=np.asarray(im).astype('float32').copy();h=b-t
 # Blend from the row above to the row below, or side to side when that is shorter.
 if h<=r-l:
  k=np.linspace(0,1,h)[:,None,None];a[t:b,l:r]=a[t-3:t-1,l:r].mean(0)[None]*(1-k)+a[b+1:b+3,l:r].mean(0)[None]*k
 else:
  k=np.linspace(0,1,r-l)[None,:,None];a[t:b,l:r]=a[t:b,l-3:l-1].mean(1)[:,None]*(1-k)+a[t:b,r+1:r+3].mean(1)[:,None]*k
 return Image.fromarray(a.clip(0,255).astype('uint8'))
def work(item):
 key,t=item
 base=Image.open(t['base']);alpha=None
 for box in NAMES.get(key,[]):base=cover(base.convert('RGB'),box)
 if t['alpha'] and 'A' in base.getbands():alpha=np.asarray(base.getchannel('A').resize((t['size'],)*2,Image.LANCZOS))
 if t['alpha'] and alpha is None:
  # Leaves photographed on black: cut them out and spread their color outward.
  full=base.convert('RGB');lum=np.asarray(full).max(2);mask=Image.fromarray(((lum>22)*255).astype('uint8')).filter(ImageFilter.MedianFilter(3))
  solid=full.copy()
  for r in (2,5,12,30):
   soft=full.copy();soft.putalpha(mask);m=np.asarray(mask.filter(ImageFilter.GaussianBlur(r))).astype('float32')/255
   c=np.asarray(Image.composite(full,Image.new('RGB',full.size),mask).filter(ImageFilter.GaussianBlur(r))).astype('float32')/np.maximum(m,.02)[...,None]
   hole=(np.asarray(mask)<128)&(m>.05)
   a=np.asarray(solid).copy();a[hole]=np.clip(c,0,255)[hole].astype('uint8') if r==2 else np.where((a[hole].max(1)<23)[:,None],np.clip(c,0,255)[hole].astype('uint8'),a[hole]);solid=Image.fromarray(a)
  base=solid;alpha=np.asarray(mask.resize((t['size'],)*2,Image.LANCZOS))
 color=np.asarray(base.convert('RGB').resize((t['size'],)*2,Image.LANCZOS)).astype('float32')
 look={'rough':.8,'metal':0.}
 if t.get('arm'):
  arm=np.asarray(Image.open(t['arm']).convert('RGB').resize((t['size'],)*2,Image.LANCZOS)).astype('float32')/255
  if 'arm' in t['arm']:color*=(.45+.55*arm[...,:1]);look={'rough':round(float(arm[...,1].mean()),2),'metal':round(min(.25,float((arm[...,2]>.5).mean())),2)}
  else:look['rough']=round(float(arm[...,1].mean()),2)
  # Bare metal is painted dark and lives off reflections the game keeps low.
  if look['metal'] and color.mean()<85:color*=min(3,85/color.mean())
 out=Image.fromarray(np.clip(color,0,255).astype('uint8'))
 if alpha is not None:out.putalpha(Image.fromarray(alpha))
 out.save(f'{app}scan-{key}.webp',quality=80,method=5)
 if t.get('normal'):
  Image.open(t['normal']).convert('RGB').resize((512,512),Image.LANCZOS).save(f'{app}scan-{key}-n.webp',quality=78,method=5);look['bumps']=1
 return key,look
with ThreadPoolExecutor(4) as pool:print(json.dumps(dict(pool.map(work,json.load(sys.stdin).items()))))
