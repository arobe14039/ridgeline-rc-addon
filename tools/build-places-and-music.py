#!/usr/bin/env python3
"""Build what plays around the driver from free recordings: the background of
each course, sounds that belong to one place, the music, the toy piano, the
brass bell, the rush of something big swinging past and the sliding tires.

  python3 tools/build-places-and-music.py /tmp/sfx/package/public/sounds <folder>

All of it is public domain (CC0). tools/place-recordings.json lists every
source; missing ones are downloaded into the folder. Birds and the clock come
from the same package as tools/build-sounds.py.
"""
import hashlib,json,subprocess,sys,urllib.request
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfiltfilt
from scipy.ndimage import uniform_filter1d
SR=44100;PAD=.12
src=Path(sys.argv[1]);folder=Path(sys.argv[2]);out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
records=json.loads((Path(__file__).parent/'place-recordings.json').read_text())
db=lambda x:10**(x/20)
def read(path,channels):
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-ac',str(channels),'-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).astype(float).reshape(-1,channels).T
def load(name,start=0,end=None,channels=2):
    file=folder/(name+'.mp3')
    if not file.exists():file.write_bytes(urllib.request.urlopen(records[name]['source']).read())
    assert hashlib.sha256(file.read_bytes()).hexdigest()==records[name]['sha256'],name+' has changed'
    return read(file,channels)[:,int(start*SR):None if end is None else int(end*SR)]
def save(name,x,rate,wrap=True):
    x=np.atleast_2d(x)
    if wrap:
        n=int(PAD*SR);x=np.concatenate([x[:,-n:],x,x[:,:n]],1)
    assert np.isfinite(x).all() and abs(x).max()<1,name
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(len(x)),'-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,str(out/(name+'.mp3'))],input=x.T.astype(np.float32).tobytes(),check=True)
    print(name,round(x.shape[1]/SR,1),'s',(out/(name+'.mp3')).stat().st_size//1024,'KB')
def level(x,rms,top=.9):
    x=x*db(rms)/np.sqrt(np.mean(x**2));return top*np.tanh(x/top)
def cut(x,low=None,high=None):
    if low:x=sosfiltfilt(butter(2,low,'high',fs=SR,output='sos'),x)
    if high:x=sosfiltfilt(butter(2,high,'low',fs=SR,output='sos'),x)
    return x
def even(x,seconds,amount=.9):
    """Hold the loudness steady, without touching anything faster than `seconds`."""
    power=uniform_filter1d(np.mean(x**2,0),int(seconds*SR),mode='reflect');return x/(power+.02*power.mean())**(amount/2)
def circle(x,lap):
    """Lay the end over the start, so that it loops."""
    n=int(lap*SR);t=np.linspace(0,np.pi/2,n);y=x[:,:-n].copy();y[:,:n]=y[:,:n]*np.sin(t)+x[:,-n:]*np.cos(t);return y
def place(bed,name,at,pan,gain,low=900,high=5000):
    """Set a recording into a background, `gain` against the background."""
    clip=cut(read(src/('opengameart/'+name+'.mp3'),1)[0],low,high);k=int(.03*SR);clip[:k]*=np.linspace(0,1,k);clip[-k:]*=np.linspace(1,0,k)
    clip*=db(gain)/np.sqrt(np.mean(clip**2));i=(int(at*SR)+np.arange(len(clip)))%bed.shape[1]
    bed[0,i]+=clip*np.cos((pan+1)*np.pi/4);bed[1,i]+=clip*np.sin((pan+1)*np.pi/4)
def unit(x):return x/np.sqrt(np.mean(x**2))

# ---- The background of each course ---------------------------------------------------
desert=unit(circle(load('desert-wind'),2))
for at,pan,name,g in [(5,-.7,'crow-1',-14),(6.1,-.65,'crow-1',-17),(24,.8,'bird-5',-16)]:place(desert,name,at,pan,g)
save('place-desert',level(desert,-20.5),'96k')
garden=unit(circle(cut(load('backyard',6,38),120),2))
for at,pan,name,g in [(1.2,-.6,'bird-1',-4),(8,.7,'bird-5',-8),(13,-.1,'bird-3',-8),(18.5,.45,'bird-1',-11),(23,-.8,'bird-5',-10),(27,.25,'bird-2',-11)]:place(garden,name,at,pan,g)
save('place-garden',level(garden,-24.5),'96k')
kitchen=unit(circle(cut(load('fridge',4,29),45),1))
tick=read(src/'opengameart/clock_tick-1.mp3',1)[0][:int(.3*SR)];tick*=np.linspace(1,0,len(tick))/abs(tick).max()
for s in range(24):
    i=int((s+.35)*SR)+np.arange(len(tick));kitchen[0,i]+=1.1*tick;kitchen[1,i]+=.3*tick
save('place-kitchen',level(kitchen,-32),'96k')
save('place-bedroom',level(circle(cut(load('bedroom',4,34),50),2),-34),'96k')
save('place-bench',level(circle(cut(load('workshop',20,46),50),2),-33),'96k')

# ---- One place in a course -----------------------------------------------------------
mono=lambda name,start,end:load(name,start,end,1)
save('spot-cicadas',level(circle(even(cut(mono('cicadas',4,18),1500),4,.5),1.5),-24),'64k')
save('spot-hens',level(circle(even(cut(mono('hens',28.5,42.5),220),1.2,.6),1),-24),'64k')
save('spot-sprinkler',level(circle(cut(mono('sprinkler',.3,6.9),500),.4),-24),'64k')
save('spot-train',level(circle(even(cut(mono('train',2,10),150),1.5),.8),-24),'64k')
save('spot-musicbox',level(circle(cut(mono('musicbox',0,None),200),.3),-24),'64k')
save('spot-marbles',level(circle(cut(mono('marbles',1.3,8.7),90),.6),-24),'64k')
# A slow blues on a small transistor radio, which cuts both ends.
radio=unit(circle(mono('blues',3,43),.5));radio=cut(cut(np.tanh(.7*radio),320,3300),320,3300)
save('spot-radio',level(radio,-24),'64k')

# ---- Notes and the rush --------------------------------------------------------------
def note(name,hz,target,long,rms):
    x=mono(name,0,None)[0];on=np.nonzero(abs(x)>.08*abs(x).max())[0][0];x=x[max(0,on-60):]
    speed=target/hz;t=np.arange(int(min(long,len(x)/SR/speed-.01)*SR))*speed;x=np.interp(t,np.arange(len(x)),x)
    k=int(.25*len(x));x[-k:]*=np.linspace(1,0,k)**2;return cut(x[None],70)*rms/abs(x).max()
# Tuned to middle C, the bell to the C above it: the game makes the other notes.
save('key-piano',note('toy-piano',265.1,261.63,1.6,.8),'80k',False)
save('key-bell',note('handbell',1576.8,523.25,4.5,.8),'80k',False)
swing=cut(mono('swing',0,None),60)[0];n=int(len(swing)/.45);swing=np.interp(np.arange(n)*.45,np.arange(len(swing)),swing)
save('rush',cut(swing[None],60,1400)*.8/abs(cut(swing[None],60,1400)).max(),'80k',False)

# ---- Sliding tires: a car's, played faster because these are small ---------------------
skid=cut(mono('tires',10,14),200)[0];n=int(len(skid)/1.35);skid=np.interp(np.arange(n)*1.35,np.arange(len(skid)),skid)
save('scuff',level(circle(even(skid[None],.5),.3),-20),'80k')

# ---- Music ---------------------------------------------------------------------------
def song(name,file,start,length,rate='96k'):
    """Whole bars. The exact length is where the song matches itself best."""
    x=load(file);m=x.mean(0);s=int(start*SR);w=int(1.5*SR);a=m[s:s+w]
    if (s+int(length*SR)+w)<len(m):
        near=range(int((length-.04)*SR),int((length+.04)*SR));n=max(near,key=lambda k:float(a@m[s+k:s+k+w]))
    else:n=int(length*SR)
    f=int(.03*SR);t=np.linspace(0,np.pi/2,f);y=x[:,s:s+n].copy()
    tail=x[:,s+n:s+n+f]
    if tail.shape[1]==f:y[:,:f]=y[:,:f]*np.sin(t)+tail*np.cos(t)
    print('  length',round(n/SR,4));save('song-'+name,level(y,-17),rate)
song('kitchen','barriers',39.938,65.039)
song('backyard','detour',157.269,47.996)
song('canyon','action-track',9.033,50.527)
song('playroom','midnight-cruiser',11.958,66.525)
song('home','funked-up',0,66.207)
