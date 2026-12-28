#!/usr/bin/env python3
"""Build the race items' sounds: ridgeline/app/sounds/items.mp3, its table
items.js, and the loops of the robot vacuum and the clockwork mouse.

One-shots are made with ElevenLabs (tools/eleven-sounds.json), or are layers
of CC0 recordings from the same package as tools/build-sounds.py. An item
without its ElevenLabs file falls back to a sound modelled here.

  python3 tools/build-item-sounds.py /tmp/sfx/package/public/sounds <originals>
"""
import json,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;PAD=.12
src=Path(sys.argv[1]);originals=Path(sys.argv[2]);out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
rng=np.random.default_rng(1225)
def load(name,folder=None):
    r=subprocess.run(['ffmpeg','-v','error','-i',str((folder or src)/(name+'.mp3')),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    x=np.frombuffer(r.stdout,np.float32).astype(float)
    return sosfilt(butter(2,45,'high',fs=SR,output='sos'),x)
def save(name,x,rate):
    assert np.isfinite(x).all() and abs(x).max()<1,name
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,str(out/(name+'.mp3'))],input=x.astype(np.float32).tobytes(),check=True)
K,R,O,I,C='impact-sounds/','rpg-audio/','opengameart/','interface-sounds/','casino-audio/'
# ---- Sounds made here -----------------------------------------------------------------
TAU=2*np.pi
def T(length):return np.arange(int(length*SR))/SR
def tone(f,harmonics=(1,)):
    """A tone that follows the frequencies in f, with these harmonic levels."""
    ph=TAU*np.cumsum(f)/SR
    return sum(a*np.sin((k+1)*ph) for k,a in enumerate(harmonics) if a)
def fade(t,attack=.004,decay=6):return np.minimum(1,t/attack)*np.exp(-decay*t)
def hush(x,low,high):return sosfilt(butter(2,[low,high],'band',fs=SR,output='sos'),x)
def air(n):return rng.normal(size=n)
SAW=[1/k for k in range(1,15)];SQUARE=[1/k if k%2 else 0 for k in range(1,14)]
def boing(f=170,length=.75,wobble=13):
    t=T(length);return tone(f*(1+.25*t/length+.42*np.exp(-3*t)*np.sin(TAU*wobble*t)),(1,.5,.35,.2,.1))*fade(t,.003,4.5)
def whistle(a,b,length,shake=0):
    t=T(length);u=t/length;f=a*(b/a)**(u**.8)*(1+shake*np.sin(TAU*9*t))
    return (tone(f,(1,.06,.12))+.05*hush(air(len(t)),a*.7,a*2.5))*np.minimum(1,t/.02)*np.minimum(1,(length-t)/.05)
def coil():
    """A steel spring let go: a short twang with its overtones, settling fast."""
    t=T(.55);k=1+.10*np.exp(-7*t)*np.sin(TAU*19*t)
    return sum(a*np.sin(TAU*np.cumsum(f*k)/SR)*fade(t,.002,d) for f,a,d in ((196,1,7),(531,.45,10),(1043,.28,14),(1720,.16,20)))
def skid():
    """Small rubber tires that slide on a hard floor."""
    t=T(.7);f=880-180*t/.7+30*np.sin(TAU*23*t);return (tone(f,(1,.4,.25))*.5+hush(air(len(t)),700,3200))*np.minimum(1,t/.03)*np.exp(-3.2*t)
def bell(f,length=.5,partials=((1,1,5),(2.76,.5,9),(5.4,.25,16))):
    t=T(length);return sum(a*np.sin(TAU*f*k*t)*fade(t,.002,d) for k,a,d in partials)
def blast():
    t=T(.95);f=lambda k:k*(1-.10*np.exp(-22*t));x=sum(tone(f(k),SAW) for k in (233,311,370,466))
    return np.tanh(x*1.1)*np.minimum(1,t/.02)*np.minimum(1,(.95-t)/.09)
def swoosh(a,b,length,peak=.35):
    t=T(length);u=t/length;x=air(len(t));out=np.zeros(len(t));n=1024;w=np.hanning(n)
    for i in range(0,len(t)-n,n//2):
        c=a*(b/a)**(i/len(t));g=np.fft.rfft(x[i:i+n]*w);f=np.fft.rfftfreq(n,1/SR);out[i:i+n]+=np.fft.irfft(g*np.exp(-(np.log(np.maximum(f,1)/c)/.55)**2),n)*w
    return out/abs(out).max()*np.where(u<peak,(u/peak)**1.4,((1-u)/(1-peak))**1.4)
def zing(a,b,length=.32):
    t=T(length);return tone(a*(b/a)**(t/length),(1,0,.35,0,.15))*fade(t,.004,7)+.5*bell(b,length)
def zapping():
    t=T(.9);u=t/.9;f=1500*(.09)**u*(1+.3*np.sign(np.sin(TAU*31*t)))
    return tone(f,SQUARE)*fade(t,.003,2.2)+.7*hush(air(len(t)),2500,9000)*(np.sin(TAU*47*t)>.2)*fade(t,.003,4)
def notes(list_,step,voice=SAW,length=.16,last=.6):
    """A short brass call. Notes are MIDI numbers, None is a rest, a tuple a chord."""
    out=np.zeros(int((len(list_)*step+last+.1)*SR))
    for i,n in enumerate(list_):
        if n is None:continue
        end=i==len(list_)-1;d=last if end else length
        for m in n if isinstance(n,tuple) else (n,):
            t=T(d);f=440*2**((m-69)/12);x=tone(f*(1+.004*np.sin(TAU*5.5*t)*(t>.15)),voice)*np.minimum(1,t/.012)*np.minimum(1,(d-t)/.05)*(1 if not end else np.exp(-1.8*t))
            x=sosfilt(butter(2,min(9000,f*7),fs=SR,output='sos'),x);k=int(i*step*SR);out[k:k+len(x)]+=x
    return out
def sputter():
    t=T(.7);return hush(tone(np.full(len(t),70.),SAW)*(np.sin(TAU*(9+7*t)*t)>0),80,1200)*fade(t,.01,2.5)
made={'boing2':boing(210,.6,16),'rise':whistle(420,1900,.5),'flip':whistle(700,1700,.24),'coil':coil(),'skid':skid(),
 'cog':np.concatenate([bell(1865,.055),bell(2489,.42)]),'spark1':zing(700,1250),'spark2':zing(900,1750),'spark3':zing(1150,2500,.42),
 'whoosh':swoosh(500,3200,.75,.2),'whooshlow':swoosh(250,1600,.95,.25),'gust':swoosh(900,2600,.6,.5),'blast':blast(),'zapping':zapping(),'sputter':sputter(),
 'rocketing':swoosh(180,2800,1.5,.3)+.35*np.pad(whistle(500,2600,1.2),(0,int(.3*SR)))[:int(1.5*SR)],'growl':tone(90*(2.6)**(T(.6)/.6),SAW)*np.minimum(1,T(.6)/.03)*np.minimum(1,(.6-T(.6))/.15),
 'shrink':notes([84,81,77,74,69,65],.07,(1,0,.3),.08,.2),'grow':notes([48,53,57,60,65,69,72],.06,SQUARE,.08,.35),'up':notes([76,83],.075,(1,.15,.2),.09,.22),'down':notes([71,66],.09,(1,.15,.2),.1,.2),
 'final':notes([67,67,72,None,67,72,(76,79)],.115,SAW,.12,.7),'win':notes([67,72,76,79,None,76,(79,84),None,(77,81,86),(79,84,88)],.12,SAW,.13,1.3),'done':notes([72,71,69,(67,72,76)],.15,SAW,.15,.8),
 'pick':notes([72,76,79,84],.05,(1,.1,.3),.07,.25)}
M='made/'
# name: takes, each a list of layers (file, start, length, speed, level, delay).
clips={
 'box':[[(C+'cards-pack-open-1',.12,.3,1.1,.5,0),(O+'pop-1',0,.2,.9,.8,0),(M+'pick',0,.5,1,.5,.02)],[(C+'cards-pack-open-2',.1,.3,1.1,.5,0),(O+'pop-2',0,.2,.9,.8,0),(M+'pick',0,.5,1.06,.5,.02)]],
 'tick':[[(I+'tick_001',0,.05,1,1,0)]],
 'ready':[[(M+'cog',0,.4,.75,.7,0),(O+'pop-1',0,.2,1.2,.5,0)]],
 'deny':[[(I+'error_004',0,.1,.7,.7,0),(I+'error_004',0,.1,.6,.7,.12)]],
 'warn':[[(M+'spark1',0,.12,1.2,.7,0),(M+'spark1',0,.12,1.2,.7,.13)]],
 'cog':[[(M+'cog',0,.45,1,.8,0)]],
 'spark1':[[(M+'spark1',0,.32,1,.8,0)]],'spark2':[[(M+'spark2',0,.32,1,.8,0)]],'spark3':[[(M+'spark3',0,.42,1,.8,0)]],
 'boost':[[(M+'whoosh',0,.75,1,.9,0),(M+'growl',0,.6,1.3,.35,0)],[(M+'whoosh',0,.75,1.08,.9,0),(M+'growl',0,.6,1.4,.35,0)]],
 'draft':[[(M+'gust',0,.6,1,.8,0)]],'trick':[[(M+'flip',0,.24,1,.8,0)],[(M+'flip',0,.24,1.15,.8,0)]],
 'stall':[[(M+'sputter',0,.7,1,.8,0),(O+'pop-3',0,.3,.6,.5,.1)]],'flip':[[(M+'coil',0,.5,1.3,.6,0),(K+'impactGeneric_light_000',0,.3,1,.5,0)]],
 'up':[[(M+'up',0,.35,1,.7,0)]],'down':[[(M+'down',0,.35,1,.7,0)]],'final':[[(M+'final',0,1.5,1,.8,0)]],'win':[[(M+'win',0,2.5,1,.8,0)]],'done':[[(M+'done',0,1.4,1,.8,0)]],
 'lipo':[[(M+'whooshlow',0,.95,1,.9,0),(M+'growl',0,.6,1,.6,0),(O+'electric-1',3.1,.4,1.2,.4,0)]],
 'nitro':[[(O+'spray-2',1.3,.4,.8,.5,0),(M+'whoosh',0,.75,1,.9,.03),(M+'growl',0,.6,1.35,.4,.03)]],
 'mouse':[[(M+'spark2',0,.1,1.6,.6,0),(M+'spark2',0,.1,1.8,.6,.1),(O+'zipper-1',1.2,.5,.9,.5,.05)]],
 'band':[[(O+'whip-1',0,.35,1.1,.9,0),(M+'boing2',0,.3,1.9,.4,.01)]],
 'twang':[[(M+'boing2',0,.35,2,.8,0)],[(M+'boing2',0,.35,2.3,.8,0)]],
 'zapper':[[(M+'zapping',0,.9,1,.5,0),(O+'electric-1',3.1,.5,1,.8,0)]],
 'grow':[[(M+'grow',0,.8,1,.7,0)]],
 'vacuum':[[(I+'switch_001',0,.3,.9,.8,0),(O+'drill-1',0,1.1,.55,.6,.1),(M+'rise',0,.5,.7,.35,.1)]],
 'gulp':[[(O+'whoosh-3',.9,.55,1.3,.8,0),(O+'pop-3',0,.3,.6,.9,.42)]],
 'spit':[[(O+'pop-3',0,.3,.5,1,0),(M+'whoosh',0,.6,1.1,.6,.02),(K+'impactGeneric_light_001',0,.25,.9,.6,.02)]],
 'peel':[[(O+'squish-1',0,.3,1,.9,0),(O+'pop-4',0,.1,.8,.4,0)]],
 'throw':[[(M+'rise',0,.5,1.5,.6,0),(O+'whoosh-4',0,.4,1.3,.5,0)]],
 'slip':[[(M+'skid',0,.7,1,.9,0),(K+'impactGeneric_light_000',0,.25,1,.5,0)],[(M+'skid',0,.7,1.12,.9,0),(K+'impactGeneric_light_002',0,.25,1,.5,0)]],
 'marbles':[[(K+f'impactGlass_light_00{i%5}',0,.2,1.2+.09*(i*7%5),.75-.035*i,.045*i+.02*(i*3%4)) for i in range(14)]],
 'cushion':[[(K+'impactMetal_light_001',0,.25,.9,.6,0),(M+'coil',0,.5,1.5,.4,.03)]],
 'spring':[[(M+'coil',0,.55,1,1,0),(K+'impactMetal_medium_001',0,.25,1,.5,0),(M+'whoosh',0,.5,1.2,.4,.03)],[(M+'coil',0,.55,1.12,1,0),(K+'impactMetal_medium_002',0,.25,1,.5,0),(M+'whoosh',0,.5,1.3,.4,.03)]],
 'wrap':[[(O+'paper-1',0,.45,.9,.55,0)]+[(O+f'pop-{1+i%5}',0,.15,1.5+.2*(i%3),.4,.06+.07*i) for i in range(5)]],
 'pop':[[(O+f'pop-{1+i%5}',0,.2,1.05+.17*(i*3%5),.85-.05*i,.022*i+.012*(i%3)) for i in range(11)]],
 'magnet':[[(K+'impactMetal_medium_003',0,.25,.8,.9,0),(O+'electric-1',3.1,.4,.6,.35,.03)]],
 'monster':[[(M+'grow',0,.8,.9,.35,0),(O+'spray-2',1.3,.5,.6,.7,0),(O+'pop-3',0,.3,.45,.8,.4)]],
 'rocket':[[(M+'rocketing',0,1.5,1,1,0)]],
 'horn':[[(M+'blast',0,.95,1,1,0)]],
 'guard':[[(K+'impactGeneric_light_002',0,.3,1.2,.9,0),(K+'impactMetal_light_002',0,.25,1.1,.4,0)]],
 'squash':[[(K+'impactSoft_heavy_000',0,.4,.9,1,0),(K+'impactGeneric_light_001',0,.3,.8,.6,.03)]],
 'hit':[[(K+'impactGeneric_light_003',0,.3,.9,.9,0),(K+'impactPunch_medium_000',0,.35,.9,.8,0)],[(K+'impactGeneric_light_004',0,.3,.95,.9,0),(K+'impactPunch_medium_002',0,.35,.9,.8,0)]],
}
# ElevenLabs originals: name, then the speeds of its takes. A few serve twice.
E='eleven/'
for name,original,speeds in [('box','box',(1,1.06)),('ready','cog',(.75,)),('deny','deny',(1,)),('warn','warn',(1,)),('cog','cog',(1,)),
 ('spark1','spark',(1,)),('spark2','spark',(1.2,)),('spark3','spark',(1.42,)),('boost','boost',(1,1.08)),('draft','draft',(1,)),('trick','trick',(1,1.15)),
 ('stall','stall',(1,)),('flip','spring',(1.2,)),('up','up',(1,)),('down','down',(1,)),('final','final',(1,)),('win','win',(1,)),('done','done',(1,)),
 ('lipo','lipo',(1,)),('nitro','nitro',(1,)),('mouse','mouse',(1,)),('band','band',(1,)),('twang','band',(1.3,1.45)),('zapper','zapper',(1,)),('grow','grow',(1,)),
 ('vacuum','vacuum',(1,)),('throw','throw',(1,)),('slip','slip',(1,1.12)),('cushion','spring',(1.1,)),('spring','spring',(1,1.12)),('rocket','rocket',(1,)),('horn','horn',(1,)),
 ('peel','peel',(1,)),('marbles','marbles',(1,)),('gulp','gulp',(1,)),('spit','spit',(1,)),
 ('magnet','magnet',(1,)),('monster','monster',(1,)),('squash','squash',(1,)),('guard','guard',(1,))]:
    if (originals/f'item-{original}.mp3').exists():clips[name]=[[(E+original,0,3,speed,1,0)] for speed in speeds]
    else:print('modelled',name)
# A light plastic clack over the body of the knock.
if (originals/'item-hit.mp3').exists():
    clips['hit']=[[(E+'hit',0,1,speed,1,0),(K+f'impactPunch_medium_00{i}',0,.35,.9,.7,0)] for i,speed in ((0,1),(2,1.1))]
def eleven(name):
    x=load('item-'+name,originals)
    # Start on the attack and stop when it has died away.
    e=np.sqrt(np.convolve(x**2,np.ones(220)/220,'same'));live=np.nonzero(e>.015*e.max())[0]
    return x[max(0,live[0]-60):live[-1]+1]
def layer(file,start,length,speed,level,delay):
    x=made[file[5:]] if file.startswith('made/') else eleven(file[7:]) if file.startswith(E) else load(file);x=x[int(start*SR):int((start+length)*SR)];x=x/abs(x).max()
    n=int(len(x)/speed);x=np.interp(np.arange(n)*speed,np.arange(len(x)),x)
    k=min(n//3,int(.03*SR));x[-k:]*=np.linspace(1,0,k)
    if start:x[:220]*=np.linspace(0,1,220)
    return np.concatenate([np.zeros(int(delay*SR)),x*level])
def mix(layers):
    xs=[layer(*l) for l in layers];y=np.zeros(max(map(len,xs)))
    for x in xs:y[:len(x)]+=x
    # As loud as the knocks in hits.mp3 over the loudest tenth of a second.
    e=np.sqrt(np.convolve(y**2,np.ones(4410)/4410,'same').max());g=10**(-14/20)/e
    # A recorded snap is too short for that measure, and must keep its sharp edge.
    if any(l[0].startswith((E,M+'bubble')) for l in layers):g=min(g,1/abs(y).max())
    y*=g
    return .9*np.tanh(y/.9)
def snaps(x,most=8,long=.11):
    """Cut a recording of separate pops into single ones, loudest first."""
    e=np.sqrt(np.convolve(x**2,np.ones(90)/90,'same'));found=[]
    for i in np.argsort(-e):
        if len(found)==most or e[i]<.12*e.max():break
        if all(abs(i-k)>int(.09*SR) for k in found):found.append(i)
    out=[]
    for i in sorted(found):
        a=i-int(np.argmax((e[max(0,i-900):i+1]<.15*e[i])[::-1])) if i else 0
        y=x[max(0,a-40):a+int(long*SR)].copy();k=int(.04*SR);y[-k:]*=np.linspace(1,0,k)**2;out.append(y)
    return out
# Bubble wrap: real single pops. On a course each bubble plays alone, a
# different one each time. The Bubble Wrap item crackles, then bursts.
bubbles=[]
for name in ('bubble','pop','wrap'):
    if (originals/f'item-{name}.mp3').exists():
        for x in snaps(load('item-'+name,originals)):made[f'bubble{len(bubbles)}']=x;bubbles.append(M+f'bubble{len(bubbles)}')
if bubbles:
    pick=lambda i:bubbles[i%len(bubbles)]
    clips['bubble']=[[(b,0,.2,speed,1,0)] for speed in (.88,1,1.13) for b in bubbles]
    clips['wrap']=[[(O+'paper-1',0,.45,.9,.35,0)]+[(pick(i),0,.2,(1,1.12,.92)[i%3],.8-.1*(i%3),d) for i,d in enumerate((.05,.17,.23,.37))]]
    clips['pop']=[[(pick(i+k),0,.2,(1,.9,1.1,1.04)[(i+k)%4],1-.08*i,d) for i,d in enumerate((0,.034,.085,.112,.19,.27,.41))] for k in range(2)]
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
# With their originals, tools/build-eleven-sounds.py makes these two.
if (originals/'vacuum.mp3').exists() and (originals/'clockwork.mp3').exists():sys.exit()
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
