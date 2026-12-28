#!/usr/bin/env python3
"""Build the mud: driving through it (roll-mud.mp3) and three plunges into it
(mudin-1 to 3.mp3).

  python3 tools/build-mud.py <folder>

Alex picked this from five options. A wet sponge pushed into a glass, slowed to
the weight of a truck, and a lump of clay that lands. Both are public domain
(CC0) and listed in tools/place-recordings.json; missing ones are downloaded.
"""
import hashlib,json,subprocess,sys,urllib.request
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfiltfilt
from scipy.ndimage import uniform_filter1d
SR=44100;PAD=.12;folder=Path(sys.argv[1]);out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
records=json.loads((Path(__file__).parent/'place-recordings.json').read_text())
def load(name):
    file=folder/(name+'.mp3')
    if not file.exists():file.write_bytes(urllib.request.urlopen(records[name]['source']).read())
    assert hashlib.sha256(file.read_bytes()).hexdigest()==records[name]['sha256'],name+' has changed'
    r=subprocess.run(['ffmpeg','-v','error','-i',str(file),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).astype(float)
def save(name,x,wrap):
    if wrap:n=int(PAD*SR);x=np.concatenate([x[-n:],x,x[:n]])
    assert abs(x).max()<1
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-map_metadata','-1','-b:a','80k',str(out/(name+'.mp3'))],input=x.astype(np.float32).tobytes(),check=True)
def cut(x,lo=None,hi=None):
    if lo:x=sosfiltfilt(butter(2,lo,'high',fs=SR,output='sos'),x)
    if hi:x=sosfiltfilt(butter(2,hi,'low',fs=SR,output='sos'),x)
    return x
def rate(x,s):n=int(len(x)/s);return np.interp(np.arange(n)*s,np.arange(len(x)),x)
def edge(x,a=.004,b=.12):
    x=x.copy();i,j=int(a*SR),min(len(x)//2,int(b*SR));x[:i]*=np.linspace(0,1,i);x[-j:]*=np.linspace(1,0,j)**1.5;return x
def norm(x):return x/abs(x).max()
def level(x,db=-20,top=.9):x=x*10**(db/20)/np.sqrt(np.mean(x**2));return top*np.tanh(x/top)
def pieces(x,long,gap=.25,most=14,before=.05):
    """The loudest separate events of a recording, each `long` seconds."""
    e=uniform_filter1d(x**2,int(.03*SR));found=[]
    for i in np.argsort(-e[::200])*200:
        if all(abs(i-j)>gap*SR for j in found) and i>before*SR and i+long*SR<len(x):found.append(i)
        if len(found)>=most:break
    return [edge(norm(x[int(i-before*SR):int(i+(long-before)*SR)]),.012,long*.45) for i in found]
def slog(parts,seconds,per_second,speeds,rng,spread=.5):
    """Lay whole events, unevenly spaced and overlapping, round a loop."""
    n=int(seconds*SR);y=np.zeros(n);count=int(seconds*per_second);last=-1
    for k in range(count):
        i=rng.integers(len(parts));i=(i+1)%len(parts) if i==last else i;last=i
        p=rate(parts[i],rng.uniform(*speeds))*rng.uniform(1-spread,1);at=int((k+rng.uniform(-.4,.4))/per_second*SR)
        np.add.at(y,(at+np.arange(len(p)))%n,p)
    return y
def stack(*layers):
    y=np.zeros(max(int(d*SR)+len(x) for x,g,d in layers))
    for x,g,d in layers:i=int(d*SR);y[i:i+len(x)]+=norm(x)*g
    # Loudest tenth of a second alike in all, peaks held.
    e=np.sqrt(uniform_filter1d(y**2,4410).max());y=y*min(10**(-13/20)/e,1.1/abs(y).max());return edge(.92*np.tanh(y/.92))
# The very shuffle that was picked.
rng=np.random.default_rng();rng.bit_generator.state={'bit_generator': 'PCG64', 'state': {'state': 211457430080119745705106423473894196482, 'inc': 233193750087604940414945475171846202189}, 'has_uint32': 1, 'uinteger': 3808876212}
glass=cut(load('sponge'),60);clay=load('clay');g=pieces(glass,.5,.45,14,.12)
save('roll-mud',level(cut(slog(g,6,4.5,(.5,.72),rng,.35),60,5500)),True)
for k in range(3):save(f'mudin-{k+1}',stack((rate(g[k],.55+.06*k),1,0),(rate(g[k+3],.45),.8,.22),(rate(clay,.8),.5,0)),False)
