#!/usr/bin/env python3
"""Build the race items' sounds: ridgeline/app/sounds/items.mp3, its table
items.js, and the loops of the robot vacuum and the clockwork mouse.

One-shots are layers of CC0 recordings from the same package as
tools/build-sounds.py. The loops are modelled, so that they repeat cleanly.

  python3 tools/build-item-sounds.py /tmp/sfx/package/public/sounds
"""
import json,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;PAD=.12
src=Path(sys.argv[1]);out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
rng=np.random.default_rng(1225)
def load(name):
    r=subprocess.run(['ffmpeg','-v','error','-i',str(src/(name+'.mp3')),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    x=np.frombuffer(r.stdout,np.float32).astype(float)
    return sosfilt(butter(2,45,'high',fs=SR,output='sos'),x)
def save(name,x,rate):
    assert np.isfinite(x).all() and abs(x).max()<1,name
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,str(out/(name+'.mp3'))],input=x.astype(np.float32).tobytes(),check=True)
K,R,O,I,C='impact-sounds/','rpg-audio/','opengameart/','interface-sounds/','casino-audio/'
# name: takes, each a list of layers (file, start, length, speed, level, delay).
clips={
 'box':[[(C+'cards-pack-open-1',.12,.4,1,.8,0),(O+'pop-1',0,.2,.8,.8,0),(R+'cloth1',.08,.3,1.3,.5,.05)],[(C+'cards-pack-open-2',.1,.4,1,.8,0),(O+'pop-2',0,.2,.8,.8,0)]],
 'tick':[[(I+'tick_001',0,.05,1,1,0)]],
 'ready':[[(R+'metalLatch',0,.3,1.1,.7,0),(O+'ding-1',0,.5,1,.45,.05)]],
 'deny':[[(I+'error_004',0,.1,.7,.7,0),(I+'error_004',0,.1,.6,.7,.12)]],
 'warn':[[(O+'clock_tick-1',0,.5,1.4,.8,0),(I+'error_004',0,.1,1.2,.6,0),(I+'error_004',0,.1,1.2,.6,.16)]],
 'lipo':[[(O+'electric-1',3.1,.55,1,.7,0),(O+'whoosh-4',0,.9,.8,.8,.05)]],
 'nitro':[[(O+'spray-2',1.3,.55,.8,.8,0),(O+'whoosh-1',0,.7,.62,.9,.04)]],
 'mouse':[[(O+'zipper-1',1.2,.5,.9,.5,0),(O+'clock_tick-2',0,.6,2.4,.8,.1)]],
 'band':[[(O+'spring-3',0,.3,1.2,.8,0),(O+'whip-1',0,.35,1.1,.6,.01)]],
 'twang':[[(O+'spring-3',0,.25,1.5,.8,0)],[(O+'spring-2',0,.25,1.3,.8,0)]],
 'jammer':[[(R+'metalClick',.25,.2,1,.7,0),(O+'electric-1',.4,.9,1.35,.7,.08),(I+'glitch_001',0,.02,.5,.6,.1)]],
 'static':[[(O+'electric-1',1.6,.7,1.6,.8,0)]],
 'vacuum':[[(I+'switch_001',0,.3,.9,.8,0),(O+'drill-1',0,1.1,.55,.6,.1)]],
 'gulp':[[(O+'whoosh-3',.9,.55,1.3,.8,0),(O+'pop-3',0,.3,.6,.9,.42),(K+'impactPunch_medium_000',0,.3,.8,.6,.44)]],
 'peel':[[(O+'squish-1',0,.3,1,.9,0),(O+'pop-4',0,.1,.8,.4,0)]],
 'slip':[[(O+'squish-2',0,.35,1.2,.7,0),(O+'spring-1',0,.7,.8,.35,.04)]],
 'marbles':[[(K+f'impactGlass_light_00{i%5}',0,.2,1.2+.09*(i*7%5),.75-.035*i,.045*i+.02*(i*3%4)) for i in range(14)]],
 'tape':[[(O+'zipper-1',1.1,.75,.62,.9,0),(O+'paper-1',.1,.3,1,.3,.1)]],
 'wrap':[[(O+'paper-1',0,.45,.9,.55,0)]+[(O+f'pop-{1+i%5}',0,.15,1.5+.2*(i%3),.4,.06+.07*i) for i in range(5)]],
 'pop':[[(O+f'pop-{1+i%5}',0,.2,1.05+.17*(i*3%5),.85-.05*i,.022*i+.012*(i%3)) for i in range(11)]],
 'magnet':[[(K+'impactMetal_medium_003',0,.25,.8,.9,0),(K+'impactMetal_light_000',0,.3,.7,.6,.03)]],
 'monster':[[(O+'spray-2',.2,.6,.6,.7,0),(O+'pop-3',0,.3,.45,.9,.35),(O+'spring-4',0,.5,.7,.5,.38)]],
 'hit':[[(K+'impactPunch_medium_000',0,.35,.9,.9,0),(K+'impactGeneric_light_001',0,.3,.8,.8,.01),(K+'impactPlate_light_000',0,.25,1,.5,.03)],[(K+'impactPunch_medium_002',0,.35,.9,.9,0),(K+'impactGeneric_light_003',0,.3,.8,.8,.012)]],
}
def layer(file,start,length,speed,level,delay):
    x=load(file);x=x[int(start*SR):int((start+length)*SR)];x=x/abs(x).max()
    n=int(len(x)/speed);x=np.interp(np.arange(n)*speed,np.arange(len(x)),x)
    k=min(n//3,int(.03*SR));x[-k:]*=np.linspace(1,0,k)
    if start:x[:220]*=np.linspace(0,1,220)
    return np.concatenate([np.zeros(int(delay*SR)),x*level])
def mix(layers):
    xs=[layer(*l) for l in layers];y=np.zeros(max(map(len,xs)))
    for x in xs:y[:len(x)]+=x
    # As loud as the knocks in hits.mp3 over the loudest tenth of a second.
    e=np.sqrt(np.convolve(y**2,np.ones(4410)/4410,'same').max());y*=10**(-14/20)/e
    return .9*np.tanh(y/.9)
strip=[np.zeros(int(.1*SR))];strip[0][int(.05*SR):int(.05*SR)+40]=.9
table={};at=.1
for name,takes in clips.items():
    table[name]=[]
    for take in takes:
        x=mix(take);gap=np.zeros(int(.09*SR))
        table[name].append([round(at-.05,4),round(len(x)/SR,3)]);strip+=[x,gap];at+=(len(x)+len(gap))/SR
save('items',np.concatenate(strip),'96k')
(out/'items.js').write_text('// Written by tools/build-item-sounds.py: [start, length] in seconds after the marker click.\nexport const clips='+json.dumps(table,separators=(',',':'))+'\n')
# ---- Loops ----
def noise(n,shape):
    f=np.maximum(np.fft.rfftfreq(n,1/SR),1);z=(rng.normal(size=f.size)+1j*rng.normal(size=f.size))*shape(f);z[0]=0
    x=np.fft.irfft(z,n);return x/x.std()
def loop(name,x,rms):
    x=x/x.std()*10**(rms/20);x=.95*np.tanh(x/.95);n=int(PAD*SR);save(name,np.concatenate([x[-n:],x,x[:n]]),'80k')
n=3*SR;t=np.arange(n)/SR
# A small fan at 340 turns a second, its blades, rushing air and the brush roller.
fan=sum(a*np.sin(2*np.pi*f*t+p) for f,a,p in [(340,.7,0),(680,.35,1),(1020,.2,2),(2380,.28,.5),(2720,.12,1.5)])*(1+.06*np.sin(2*np.pi*3*t))
air=noise(n,lambda f:1/np.sqrt((1+(500/f)**2)*(1+(f/3800)**4)))
brush=noise(n,lambda f:1/np.sqrt((1+(120/f)**4)*(1+(f/500)**4)))*(1+.6*np.sin(2*np.pi*22*t))
loop('vacuum',.5*fan+.75*air+.45*brush,-19)
# Clockwork: an escapement at 26 ticks a second over a thin gear whir.
n=2*SR;x=.05*noise(n,lambda f:1/np.sqrt((1+(1800/f)**4)*(1+(f/6000)**4)))
for i in range(52):
    a=int(i*n/52);l=int(.03*SR);u=np.arange(l)/SR;g=(1 if i%2 else .7)*(.85+.3*rng.random())
    tick=g*np.exp(-u*230)*(np.sin(2*np.pi*3150*u)+.7*np.sin(2*np.pi*5230*u+1)+.5*rng.normal(size=l))
    x[(a+np.arange(l))%n]+=tick
loop('clockwork',x,-21)
print({k:[v[1] for v in t] for k,t in table.items()});print([(f,(out/f).stat().st_size//1024) for f in ('items.mp3','vacuum.mp3','clockwork.mp3')])
