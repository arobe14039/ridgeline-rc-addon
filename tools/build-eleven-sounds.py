#!/usr/bin/env python3
"""Build the sounds made with ElevenLabs: sliding tires, rooms, music, the piano
and bell, and what runs in one place. The vehicles keep their own sounds: Alex
preferred those.

  python3 tools/build-eleven-sounds.py <originals> <game-sound-effects sounds>

<originals> holds the files as ElevenLabs made them, named as in
tools/eleven-sounds.json, which keeps their prompts. The second folder is the
CC0 package of tools/build-sounds.py: birds and the clock are laid over the new
room backgrounds. Run tools/build-item-sounds.py for the race items.

The originals were made on the free plan: not for commercial use. Make them
again from the same prompts on a paid plan before anything is sold.
"""
import subprocess,sys
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfiltfilt,fftconvolve
from scipy.ndimage import uniform_filter1d
SR=44100;PAD=.12
src=Path(sys.argv[1]);cc0=Path(sys.argv[2])
out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
rng=np.random.default_rng(1228)
db=lambda x:10**(x/20)
def read(path,channels=1):
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac',str(channels),'-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).astype(float).reshape(-1,channels).T
def save(name,x,rate,wrap=True):
    x=np.atleast_2d(x)
    if wrap:
        n=int(PAD*SR);x=np.concatenate([x[:,-n:],x,x[:,:n]],1)
    assert np.isfinite(x).all() and abs(x).max()<1,name
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(len(x)),'-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,str(out/(name+'.mp3'))],input=x.T.astype(np.float32).tobytes(),check=True)
    print(name,round(x.shape[1]/SR,1),'s',(out/(name+'.mp3')).stat().st_size//1024,'KB')
def level(x,rms=-20,top=.9):
    x=x*db(rms)/np.sqrt(np.mean(x**2));return top*np.tanh(x/top)
def cut(x,low,high=None):
    return sosfiltfilt(butter(2,low if high is None else [low,high],'high' if high is None else 'band',fs=SR,output='sos'),x)
def even(x,seconds,amount=.9):
    """Hold the loudness steady, without touching anything faster than `seconds`."""
    power=uniform_filter1d(np.mean(np.atleast_2d(x)**2,0),int(seconds*SR),mode='wrap')
    return x/(power+.02*power.mean())**(amount/2)
def circle(x,lap=.25):
    """Lay the end over the start, so that it loops."""
    x=np.atleast_2d(x);n=int(lap*SR);t=np.linspace(0,np.pi/2,n);y=x[:,:-n].copy()
    y[:,:n]=y[:,:n]*np.sin(t)+x[:,-n:]*np.cos(t);return y if len(y)>1 else y[0]
def part(name,start=0,end=None):
    x=read(src/(name+'.mp3'))[0];return x[int(start*SR):None if end is None else int(end*SR)]

# name: original, from, to (seconds), low cut, loudness, bit rate. Steady loops.
loops={
 'scuff':('scuff',0,None,200,-20,'80k'),
 'vacuum':('vacuum',0,None,70,-19,'80k'),'clockwork':('clockwork',0,None,150,-21,'80k'),
}
def steady():
    for name,(original,start,end,low,loud,rate) in loops.items():
        if not (src/(original+'.mp3')).exists():print('no',original);continue
        x=cut(part(original,start,end),low)
        save(name,level(circle(even(x,.5),.3),loud),rate)

# Things that sound in one place. Their own swells stay.
def places():
    for name in ('cicadas','sprinkler','train','radio','musicbox'):
        if not (src/f'spot-{name}.mp3').exists():print('no spot',name);continue
        x=part('spot-'+name)
        if name=='radio':x=np.tanh(1.2*cut(x,260,4200)/x.std()/2.4)
        save('spot-'+name,level(circle(cut(x,60) if name!='radio' else x,.5),-24),'64k')

def fade(x,a,b):
    x=x.copy();i,j=int(a*SR),int(b*SR);x[:i]*=np.linspace(0,1,i)**2;x[-j:]*=np.linspace(1,0,j)**2;return x
def far(x,lp,wet):
    low=lambda y,f:sosfiltfilt(butter(1,f,fs=SR,output='sos'),y)
    n=int(.9*SR);ir=low(rng.normal(size=n)*np.exp(-np.arange(n)/SR*7),2600);ir/=np.sqrt(np.sum(ir**2))
    x=low(x,lp);tail=fftconvolve(x,ir);tail[:len(x)]+=x/wet;return tail*wet
def put(bed,name,at,pan,gain,lp,low=0,short=None):
    x=read(cc0/('opengameart/'+name+'.mp3'))[0]
    if short:x=x[:int(short*SR)]
    if low:x=cut(x,low)
    x=far(fade(x,.005,.08),lp,.45);x*=db(gain)/np.sqrt(np.mean(x**2));i=(int(at*SR)+np.arange(len(x)))%bed.shape[1]
    np.add.at(bed[0],i,x*np.cos((pan+1)*np.pi/4));np.add.at(bed[1],i,x*np.sin((pan+1)*np.pi/4))
def bed(name,seconds,loud,low):
    """The background of a place, laid end to end to the length asked for."""
    x=read(src/(name+'.mp3'),2);x=circle(np.array([cut(c,low) for c in x]),1)
    x=np.tile(x,(1,int(np.ceil(seconds*SR/x.shape[1]))));x=x[:,:x.shape[1]]
    return x*db(loud)/np.sqrt(np.mean(x**2))
def rooms():
    crow,bird='crow-1',lambda i:f'bird-{i}'
    for name,air,seconds,loud,low,extra in [
        ('desert','air-outdoor',24,-19,60,[(crow,3.5,-.7,-36,2200),(crow,4.4,-.65,-38,2200),(bird(5),16,.8,-40,2200,900)]),
        ('garden','air-outdoor',26,-25,90,[(bird(1),1.2,-.6,-27,5200,900),(bird(5),7.5,.7,-30,7000,900),(bird(3),11,-.1,-31,4200,900),(bird(1),15.5,.45,-33,3000,900),(bird(5),19.5,-.8,-33,5000,900),(bird(2),23,.25,-34,3800,900)]),
        ('kitchen','air-kitchen',18,-34,40,[('clock_tick-1',s+.35,-.75,-42,3000,0,.3) for s in range(18)]),
        ('bedroom','air-bedroom',18,-36,40,[(bird(1),4,.7,-39,1300,900),(bird(3),13,.75,-41,1300,900)]),
        ('bench','air-bench',9,-34,40,[])]:
        if not (src/(air+'.mp3')).exists():print('no',air);continue
        x=bed(air,seconds,loud,low)
        for clip in extra:put(x,*clip)
        save('place-'+name,.9*np.tanh(x/.9),'96k')

def pitch(x,low,high):
    """The strongest steady tone between two frequencies, to a fraction of a hertz."""
    n=2**20;s=abs(np.fft.rfft(x*np.hanning(len(x)),n));f=np.fft.rfftfreq(n,1/SR);k=(f>low)&(f<high)
    return f[k][s[k].argmax()]
def keys():
    # Both are tuned to middle C. audio.js plays them faster or slower for other keys.
    for name,low,high,seconds in [('key-piano',180,1500,1.6),('key-bell',180,1500,4.6)]:
        if not (src/(name+'.mp3')).exists():print('no',name);continue
        x=cut(part(name),70);x=x[max(0,int(np.argmax(abs(x)>.08*abs(x).max()))-40):]
        f=pitch(x[int(.05*SR):int(1.2*SR)],low,high);octave=2**round(np.log2(f/261.63));speed=261.63*octave/f
        x=np.interp(np.arange(int(len(x)/speed))*speed,np.arange(len(x)),x)[:int(seconds*SR)]
        print(name,'was',round(f,1),'Hz')
        save(name,fade(x,.0005,.4)*.8/abs(x).max(),'80k',wrap=False)
    if (src/'rush.mp3').exists():
        x=part('rush');save('rush',fade(x,.01,.15)*.8/abs(x).max(),'80k',wrap=False)

def songs():
    """Cut each song to whole bars, where its end sounds most like its start."""
    for name,original,bpm,rate in [('song-race','music-race',150,'112k'),('song-home','music-home',66,'96k')]:
        if not (src/(original+'.mp3')).exists():print('no',original);continue
        x=read(src/(original+'.mp3'),2);mono=x.mean(0);hop=441
        frame=lambda i:abs(np.fft.rfft(mono[i:i+2048]*np.hanning(2048)))**.5
        spec=np.array([frame(i) for i in range(0,len(mono)-2048,hop)]);flux=np.maximum(0,np.diff(spec,axis=0)).sum(1);flux-=flux.mean()
        # The tempo as played, near the one asked for.
        ac=np.correlate(flux,flux,'full')[len(flux)-1:];fine=np.arange(bpm*.92,bpm*1.08,.02)
        score=[sum(np.interp(60/b*k*SR/hop,np.arange(len(ac)),ac) for k in (4,8,16,32)) for b in fine];real=fine[int(np.argmax(score))];bar=240/real
        best=None;look=int(2.5*SR/hop)
        for start in np.arange(.0,2*bar,.02):
            bars=int((len(mono)/SR-start-2.6)//bar);bars-=bars%4
            if bars<4:continue
            a=int(start*SR/hop);b=int((start+bars*bar)*SR/hop);u,v=spec[a:a+look],spec[b:b+look]
            if len(v)<look:continue
            like=float((u*v).sum()/np.sqrt((u*u).sum()*(v*v).sum()))
            if not best or like>best[0]:best=(like,start,bars)
        like,start,bars=best;a=int(start*SR);n=int(bars*bar*SR);lap=int(.06*SR);y=x[:,a:a+n].copy();t=np.linspace(0,np.pi/2,lap)
        y[:,:lap]=y[:,:lap]*np.sin(t)+x[:,a+n:a+n+lap]*np.cos(t)
        print(original,'tempo',round(real,2),'bars',bars,'from',round(start,2),'seam',round(like,3))
        save(name,level(y,-17),rate)

steady();places();rooms();keys();songs()
