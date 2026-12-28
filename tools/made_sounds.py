"""Race sounds made here instead of recorded. Alex compared each of them with a
real recording and chose these (2026-12-28), so keep them as they are.
tools/build-item-sounds.py mixes them with recordings.
"""
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;TAU=2*np.pi
rng=np.random.default_rng(1225)
def T(length):return np.arange(int(length*SR))/SR
def air(n):return rng.normal(size=n)
def skip(*lengths):
    """Pass over noise that sounds no longer in use took, so that the rest stay the same."""
    for length in lengths:air(len(T(length)))
def tone(f,harmonics=(1,)):
    """A tone that follows the frequencies in f, with these harmonic levels."""
    ph=TAU*np.cumsum(f)/SR
    return sum(a*np.sin((k+1)*ph) for k,a in enumerate(harmonics) if a)
def fade(t,attack=.004,decay=6):return np.minimum(1,t/attack)*np.exp(-decay*t)
def hush(x,low,high):return sosfilt(butter(2,[low,high],'band',fs=SR,output='sos'),x)
SAW=[1/k for k in range(1,15)];SQUARE=[1/k if k%2 else 0 for k in range(1,14)]
def coil():
    """A steel spring let go: a short twang with its overtones, settling fast."""
    t=T(.55);k=1+.10*np.exp(-7*t)*np.sin(TAU*19*t)
    return sum(a*np.sin(TAU*np.cumsum(f*k)/SR)*fade(t,.002,d) for f,a,d in ((196,1,7),(531,.45,10),(1043,.28,14),(1720,.16,20)))
def skid():
    """Small rubber tires that slide on a hard floor."""
    t=T(.7);f=880-180*t/.7+30*np.sin(TAU*23*t);return (tone(f,(1,.4,.25))*.5+hush(air(len(t)),700,3200))*np.minimum(1,t/.03)*np.exp(-3.2*t)
def bell(f,length=.5,partials=((1,1,5),(2.76,.5,9),(5.4,.25,16))):
    t=T(length);return sum(a*np.sin(TAU*f*k*t)*fade(t,.002,d) for k,a,d in partials)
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
made={'coil':coil(),'spark1':zing(700,1250),'spark2':zing(900,1750),'spark3':zing(1150,2500,.42),'sputter':sputter(),
 'grow':notes([48,53,57,60,65,69,72],.06,SQUARE,.08,.35),'final':notes([67,67,72,None,67,72,(76,79)],.115,SAW,.12,.7),'pick':notes([72,76,79,84],.05,(1,.1,.3),.07,.25)}
skip(.5,.24);made['skid']=skid()
made['whoosh']=swoosh(500,3200,.75,.2)
skip(.95,.6);made['zapping']=zapping()
