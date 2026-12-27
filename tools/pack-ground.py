# Makes Red Rock Pass's two ground pictures from Poly Haven textures (CC0).
# Usage: python3 tools/pack-ground.py <folder for downloads>
# Writes ridgeline/app/photo-cliff.webp and photo-gravel.webp. The color is evened
# out to a neutral mean, so the course's own tint decides it. Alpha holds height.
import json,os,sys,urllib.request
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
cache=Path(sys.argv[1]);cache.mkdir(exist_ok=True)
app=Path(__file__).resolve().parent.parent/'ridgeline/app'
def fetch(url):
 return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'asset-fetch/1.0'}),timeout=120).read()
def download(name):
 files=json.loads(fetch('https://api.polyhaven.com/files/'+name))
 for part in ('Diffuse','Displacement'):
  path=cache/f'{name}-{part}.jpg'
  if not path.exists():path.write_bytes(fetch(files[part]['2k']['jpg']['url']))
def linear(v):return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def encoded(v):return np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,1e-6)**(1/2.4)-.055)
def make(name,out,size=1024,even=.75):
 download(name)
 photo=Image.open(cache/f'{name}-Diffuse.jpg').convert('RGB').resize((size,)*2,Image.LANCZOS)
 color=linear(np.asarray(photo).astype('float32')/255)
 # Broad light and dark patches would show as a pattern once the picture repeats.
 tiled=Image.fromarray(np.tile(np.asarray(photo.resize((128,128))),(3,3,1)))
 broad=linear(np.asarray(tiled.filter(ImageFilter.GaussianBlur(20)).crop((128,128,256,256)).resize((size,)*2,Image.BICUBIC)).astype('float32')/255)
 color*=(color.mean((0,1))/np.maximum(broad,.02))**even
 color=color/color.mean((0,1))*.32
 light=color.mean(2,keepdims=True);color=light+(color-light)*.6
 height=np.asarray(Image.open(cache/f'{name}-Displacement.jpg').convert('L').resize((size,)*2,Image.LANCZOS)).astype('float32')
 low,high=np.percentile(height,(1,99));height=np.clip((height-low)/(high-low),0,1)
 image=np.dstack([encoded(np.clip(color,0,1))*255,(.4+.6*height)*255]).round().astype('uint8')
 Image.fromarray(image,'RGBA').save(app/out,quality=82,method=5,exact=True)
make('cliff_side','photo-cliff.webp')
make('dry_ground_rocks','photo-gravel.webp')
