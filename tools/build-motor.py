#!/usr/bin/env python3
"""Build the motor of every land vehicle: motor-1.mp3 at a crawl, motor-2.mp3 flat out.

  python3 tools/build-motor.py <folder>

Alex picked this from three rounds of options. It is a real RC car driving around
(CC0, 455105 in tools/rc-recordings.json), with a soft whine added on top. The whine
rises from 650 to 1000 Hz inside light gear and wheel noise, and there is almost
nothing under 400 Hz, like the recordings of real cars it was measured against.
Needs numpy, scipy and ffmpeg. A missing recording is downloaded.
"""
import hashlib,json,subprocess,sys,urllib.request
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfiltfilt,welch
from scipy.ndimage import uniform_filter1d
SR=44100;PAD=.12;tools=Path(__file__).resolve().parent;out=tools.parent/'ridgeline/app/sounds'
record=json.loads((tools/'rc-recordings.json').read_text())['455105'];file=Path(sys.argv[1])/'455105.mp3'
if not file.exists():file.write_bytes(urllib.request.urlopen(record['source']).read())
assert hashlib.sha256(file.read_bytes()).hexdigest()==record['sha256'],'the recording has changed'
car=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(file),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
rng=np.random.default_rng(7)
# The dice as they stood when the picked version was made, so that it can be made again.
rng.bit_generator.state={'bit_generator': 'PCG64', 'state': {'state': 249298176342737689628540666358723003320, 'inc': 261136684632268670825940853076396136793}, 'has_uint32': 0, 'uinteger': 1559618376}
def filt(x,order,f,kind):return sosfiltfilt(butter(order,f,kind,fs=SR,output='sos'),x)
def wrap(x):
    """Loop where the sound matches itself best, laid over by .18 seconds."""
    l=int(.18*SR);n=len(x);a=x[:l];best=max(range(int(.6*n),n-l,3),key=lambda k:float(a@x[k:k+l]))
    t=np.linspace(0,np.pi/2,l);y=x[:best].copy();y[:l]=y[:l]*np.sin(t)+x[best:best+l]*np.cos(t);return y
def spread(x,long=6,g=.2):
    """Lay pieces of a steady stretch over each other in a new order, each one where it
    fits the last best, so that a short recording runs for seconds without a pulse."""
    n=int(g*SR);h=n//2;w=np.sin(np.pi*(np.arange(n)+.5)/n)**2;m=int(long*SR)//h;y=np.zeros(m*h+n);reach=int(.004*SR);last=-1
    for k in range(m):
        for _ in range(20):
            p=int(rng.integers(reach,len(x)-n-reach))
            if last<0 or abs(p-last-h)>n//3 or len(x)<3*n:break
        if k:
            t=y[k*h:k*h+h];c=[float(t@(x[p+d:p+d+h]*w[:h])) for d in range(-reach,reach,2)];p+=2*int(np.argmax(c))-reach
        y[k*h:k*h+n]+=x[p:p+n]*w;last=p
    return wrap(y[h:-n])
def level(y,s=.25):
    e=uniform_filter1d(y**2,int(s*SR),mode='wrap');y=y/np.sqrt(e+.05*e.mean());return y/y.std()
def calm(y,s=.05,much=.7):
    """Even out each band by itself, so that the laid over pieces do not gurgle."""
    n=len(y);Y=np.tile(y,3);z=np.zeros(n);low=filt(Y,2,1200,'low');high=filt(Y,2,2800,'high')
    for b in (low,Y-low-high,high):
        b=b[n:2*n];e=uniform_filter1d(b**2,int(s*SR),mode='wrap');z+=b*(e.mean()/(e+.02*e.mean()))**(much/2)
    return z/z.std()
def cut(a,b):return calm(level(spread(filt(filt(car[int(a*SR):int(b*SR)],3,380,'high'),1,9000,'low'))))
def whine(hz,n,shake=.004):
    """The motor's note, with the small unevenness of real gears."""
    def slow(c):
        f=np.fft.rfftfreq(n,1/SR);z=np.fft.irfft((rng.normal(size=len(f))+1j*rng.normal(size=len(f)))*np.exp(-(f/c)**2)*(f>0),n);return z/z.std()
    turn=np.cumsum(hz*(1+shake*slow(5)));turn*=round(turn[-1]/SR)/turn[-1];y=np.zeros(n)
    # (overtone, strength); every one makes whole turns, so the loop has no seam.
    for r,a in [(1,1),(.5,.35),(2,.28),(3,.12),(1.17,.2)]:
        whole=round(turn[-1]*r);y+=a*(1+.35*slow(16))*np.sin(2*np.pi*turn*whole/turn[-1]+rng.uniform(0,6))
    return y/y.std()
def balance(y,want):
    """Tilt the loop toward the balance measured from the real car, in dB for each band."""
    f,P=welch(np.tile(y,2),SR,nperseg=4096);e=[(400,700),(700,1400),(1400,2800),(2800,5600),(5600,11000)]
    have=np.array([10*np.log10(P[(f>=a)&(f<b)].sum()/P.sum()) for a,b in e]);g=np.clip(np.array(want)-have,-9,9)
    F=np.fft.rfftfreq(len(y),1/SR);y=np.fft.irfft(np.fft.rfft(y)*10**(np.interp(np.log2(F+1),np.log2([np.sqrt(a*b) for a,b in e]),g)/20),len(y));return y/y.std()
def save(name,y):
    y=.9*np.tanh(y*.12/.9);n=int(PAD*SR);y=np.concatenate([y[-n:],y,y[:n]])
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-map_metadata','-1','-b:a','96k',str(out/(name+'.mp3'))],input=y.astype(np.float32).tobytes(),check=True)
fast=cut(42.0,43.7);slow=cut(17.3,20.3)
save('motor-1',balance(slow+.55*whine(650,len(slow)),[-6,-3.5,-7,-10,-13]))
save('motor-2',balance(fast+.6*whine(1000,len(fast)),[-9,-4,-5.5,-8,-10]))
