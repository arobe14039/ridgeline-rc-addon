#!/usr/bin/env python3
"""Build the race items' sounds: ridgeline/app/sounds/items.mp3, its table
items.js, and the loops of the robot vacuum and the clockwork mouse.

Every sound but the notes of the mystery box is cut and layered from public domain (CC0) recordings: Freesound
ones listed in tools/item-recordings.json, and Kenney and OpenGameArt ones from
the same package as tools/build-sounds.py.

  python3 tools/build-item-sounds.py /tmp/sfx/package/public/sounds <folder>

Recordings missing from the folder are downloaded into it.
"""
import hashlib,json,subprocess,sys,urllib.request
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;PAD=.12
src=Path(sys.argv[1]);folder=Path(sys.argv[2]);out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
records=json.loads((Path(__file__).parent/'item-recordings.json').read_text())
def freesound(i):
    file=folder/(i+'.mp3')
    if not file.exists():file.write_bytes(urllib.request.urlopen(records[i]['source']).read())
    assert hashlib.sha256(file.read_bytes()).hexdigest()==records[i]['sha256'],i+' has changed'
    return file
def load(name):
    file=freesound(name[1:]) if name[0]=='#' else src/(name+'.mp3')
    r=subprocess.run(['ffmpeg','-v','error','-i',str(file),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    x=np.frombuffer(r.stdout,np.float32).astype(float)
    return sosfilt(butter(2,45,'high',fs=SR,output='sos'),x)
def save(name,x,rate):
    assert np.isfinite(x).all() and abs(x).max()<1,name
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,str(out/(name+'.mp3'))],input=x.astype(np.float32).tobytes(),check=True)
K,O,I,C='impact-sounds/','opengameart/','interface-sounds/','casino-audio/'
# Recordings by what they are.
WRAP,PEEL,SPLAT,MARBLES,SKID='#214675','#398763','#445109','#648957','#104026'
AIR,WHOOSH,SWISH,SWING,SPRAY='#131302','#60013','#719637','#389590','#267709'
COIL,DOORSTOP,RULER,BAND,SLIDE='#472477','#361374','#873218','#187354','#586529'
BELL,TING,HONK,AIRHORN,TADA,CROWD='#116779','#452379','#188039','#131930','#256128','#462362'
ARC,WHISTLER,IGNITION,CRANK='#403252','#140726','#587173','#141533'
BALLOON,CORK,LIPS,SUCTION,VACUUM,WINDUP='#263809','#392624','#202230','#855977','#154783','#586150'
TOY,CUP,BOTTLE='#566117','#401773','#762424'
def chime():
    """Four quick rising notes for the mystery box, made here. Alex chose them over a real bell."""
    x=np.zeros(int(.55*SR))
    for i,m in enumerate((72,76,79,84)):
        d=.25 if i==3 else .07;t=np.arange(int(d*SR))/SR;f=440*2**((m-69)/12)
        phase=2*np.pi*np.cumsum(f*(1+.004*np.sin(2*np.pi*5.5*t)*(t>.15)))/SR
        y=sum(a*np.sin(k*phase) for k,a in ((1,1),(2,.1),(3,.3)))*np.minimum(1,t/.012)*np.minimum(1,(d-t)/.05)*(np.exp(-1.8*t) if i==3 else 1)
        y=sosfilt(butter(2,min(9000,f*7),fs=SR,output='sos'),y);k=int(i*.05*SR);x[k:k+len(y)]+=y
    return x
# ---- One-shots ----
# Each take is layers of (file, start, length, speed, level, delay).
clips={
 'box':[[(C+f'cards-pack-open-{i}',a,.3,1.1,.5,0),(O+f'pop-{i}',0,.2,.9,.8,0),(chime(),0,.5,s,.5,.02)] for i,a,s in ((1,.12,1),(2,.1,1.06))],
 'tick':[[(I+'tick_001',0,.05,1,1,0)]],
 'ready':[[(BELL,.27,.7,1,1,0)]],
 'deny':[[(HONK,.15,.13,.72,1,0)]],
 'warn':[[(HONK,0,.28,1.1,1,0)]],
 'cog':[[(TING,0,.5,.9,1,0)]],
 'spark1':[[(ARC,.79,.3,1,1,0)]],'spark2':[[(ARC,1.66,.35,1.12,1,0)]],'spark3':[[(ARC,2.24,.45,1.25,1,0)]],
 'boost':[[(AIR,.26,.55,s,.7,0),(WHOOSH,0,.4,.55*s,1,0)] for s in (1,1.08)],
 'draft':[[(WHOOSH,0,.4,.5,1,0)]],
 'trick':[[(SWISH,.04,.25,.9,1,0)],[(SWING,.02,.2,.9,1,0)]],
 'stall':[[(CRANK,.02,.62,1,.8,0),(LIPS,.19,.2,.6,.7,.6)]],
 'flip':[[(COIL,0,.6,1.2,.8,0),(TOY,0,.2,1,.5,0)]],
 'up':[[(SLIDE,2.35,.75,1.9,1,0)]],'down':[[(SLIDE,.95,.75,1.9,1,0)]],
 'final':[[(BELL,.27,d,1,1,t) for t,d in ((0,.5),(.3,.5),(.6,1.1))]],
 'win':[[(TADA,.27,2.6,1,1,0),(CROWD,.3,3,1,.45,.3)]],
 'done':[[(CROWD,.3,1.8,1,1,0)]],
 'lipo':[[(ARC,.79,.4,.9,1,0),(ARC,2.24,.4,1.1,.6,.12),(WHOOSH,0,.4,.5,.8,.1)]],
 'nitro':[[(SPRAY,1.05,.9,1.05,.8,0),(WHOOSH,0,.4,.6,1,0)]],
 'mouse':[[(WINDUP,3.65,.9,1.25,1,0)]],
 'band':[[(BAND,.57,.16,.9,1,0),(O+'whip-1',0,.35,1.1,.5,0)]],
 'twang':[[(RULER,.03,.5,s,1,0)] for s in (1.25,1.45)],
 'zapper':[[(ARC,.79,.5,1,1,0),(ARC,1.66,.4,1,.9,.3),(O+'electric-1',3.1,.5,1,.6,.05)]],
 'grow':[[(BALLOON,.3,.9,1.15,1,0)]],
 'vacuum':[[(I+'switch_001',0,.3,.9,.6,0),(VACUUM,.9,2,1.1,1,.03)]],
 'gulp':[[(SUCTION,1.75,.65,1,1,0)]],
 'spit':[[(CORK,.13,.35,.85,1,0),(TOY,0,.2,.9,.5,.03),(AIR,.3,.2,1.2,.25,.02)]],
 'peel':[[(SPLAT,0,.34,.95,1,0),(PEEL,.1,.25,1,.35,0)]],
 'throw':[[(SWING,.02,.2,.75,1,0)]],
 'slip':[[(SKID,.04,1,s,1,0)] for s in (1.35,1.5)],
 'marbles':[[(MARBLES,.17,1.2,1.05,1,0)]],
 'cushion':[[(K+'impactMetal_light_001',0,.25,.9,.5,0),(COIL,0,.5,.95,1,.02)]],
 'spring':[[(DOORSTOP,.84,.75,s,.9,0),(K+f'impactMetal_medium_00{i}',0,.25,1,.45,0),(SWISH,.04,.25,.7,.5,.02)] for i,s in ((1,1),(2,1.12))],
 'magnet':[[(K+'impactMetal_medium_003',0,.25,.8,.9,0),(O+'electric-1',3.1,.4,.6,.35,.03)]],
 'monster':[[(BALLOON,1.2,.6,.9,.8,0),(K+'impactSoft_heavy_000',0,.4,.7,1,.5)]],
 'rocket':[[(WHISTLER,.02,1.3,.9,.6,0),(IGNITION,.6,1.4,1,1,0)]],
 'horn':[[(AIRHORN,.37,.95,1.12,1,0)]],
 'guard':[[(TOY,0,.2,1.2,1,0),(K+'impactMetal_light_002',0,.25,1.1,.4,0)]],
 'squash':[[(BOTTLE,0,.5,1,.9,0),(K+'impactSoft_heavy_000',0,.4,.9,.8,0)]],
 'hit':[[(TOY,0,.2,.9,1,0),(K+f'impactPunch_medium_00{i}',0,.35,.9,.7,0),(CUP,0,.35,s,.4,.02)] for i,s in ((0,1),(2,1.15))],
}
def layer(file,start,length,speed,level,delay):
    x=file if isinstance(file,np.ndarray) else load(file);x=x[int(start*SR):int((start+length)*SR)];x=x/abs(x).max()
    n=int(len(x)/speed);x=np.interp(np.arange(n)*speed,np.arange(len(x)),x)
    k=min(n//3,int(.03*SR));x[-k:]*=np.linspace(1,0,k)
    if start:x[:220]*=np.linspace(0,1,220)
    return np.concatenate([np.zeros(int(delay*SR)),x*level])
def mix(layers):
    xs=[layer(*l) for l in layers];y=np.zeros(max(map(len,xs)))
    for x in xs:y[:len(x)]+=x
    # As loud as the knocks in hits.mp3 over the loudest tenth of a second. A
    # snap is too short for that measure, and must keep its sharp edge.
    e=np.sqrt(np.convolve(y**2,np.ones(4410)/4410,'same').max());y*=min(10**(-14/20)/e,1.15/abs(y).max())
    return .9*np.tanh(y/.9)
def snaps(x,most,long=.11):
    """Cut a recording of separate pops into single ones, loudest first."""
    e=np.sqrt(np.convolve(x**2,np.ones(90)/90,'same'));found=[]
    for i in np.argsort(-e):
        if len(found)==most:break
        if all(abs(i-k)>int(.13*SR) for k in found):found.append(i)
    out=[]
    for i in found:
        near=e[max(0,i-900):i+1]<.12*e[i];a=i-int(np.argmax(near[::-1])) if near.any() else i-300
        y=x[max(0,a-40):a+int(long*SR)].copy();k=int(.05*SR);y[-k:]*=np.linspace(1,0,k)**2;out.append(y)
    return out
# Bubble wrap: one bubble at a time on a course, a different one each time. The
# Bubble Wrap item crackles as it goes on and bursts when it takes a hit.
pops=snaps(load(WRAP),12)
clips['bubble']=[[(x,0,.2,1,1,0)] for x in pops]
clips['wrap']=[[(O+'paper-1',0,.45,.9,.35,0)]+[(pops[i],0,.2,1,.8-.1*i,d) for i,d in enumerate((.05,.17,.23,.37))]]
clips['pop']=[[(pops[(i+k)%12],0,.2,1,1-.07*i,d) for i,d in enumerate((0,.034,.085,.112,.19,.27,.35,.46))] for k in (0,5)]
strip=[np.zeros(int(.1*SR))];strip[0][int(.05*SR):int(.05*SR)+40]=.9
table={};at=.1
for name,takes in clips.items():
    table[name]=[]
    for take in takes:
        x=mix(take);gap=np.zeros(int(.12*SR))
        table[name].append([round(at-.05,4),round(len(x)/SR,3)]);strip+=[x,gap];at+=(len(x)+len(gap))/SR
save('items',np.concatenate(strip),'96k')
(out/'items.js').write_text('// Written by tools/build-item-sounds.py: [start, length] in seconds after the marker click.\nexport const clips='+json.dumps(table,separators=(',',':'))+'\n')
# ---- Loops ----
def loop(name,file,start,length,speed,rms):
    x=load(file)[int(start*SR):int((start+length)*SR)];n=int(len(x)/speed);x=np.interp(np.arange(n)*speed,np.arange(len(x)),x)
    # Even out slow swells, then fade the end into the beginning.
    k=int(.25*SR);swell=np.sqrt(np.convolve(np.pad(x,k,'reflect')**2,np.hanning(2*k)/np.hanning(2*k).sum(),'same')[k:-k]);x=x/(swell+.05*swell.max())
    f=int(.12*SR);t=np.linspace(0,np.pi/2,f);y=x[:-f].copy();y[:f]=y[:f]*np.sin(t)+x[-f:]*np.cos(t)
    y=y/y.std()*10**(rms/20);y=.95*np.tanh(y/.95);p=int(PAD*SR);save(name,np.concatenate([y[-p:],y,y[:p]]),'80k')
loop('vacuum',VACUUM,6,4,1.15,-19)
loop('clockwork',WINDUP,3.65,1.2,1.1,-21)
print({k:[v[1] for v in t] for k,t in table.items()});print([(f,(out/f).stat().st_size//1024) for f in ('items.mp3','vacuum.mp3','clockwork.mp3')])
