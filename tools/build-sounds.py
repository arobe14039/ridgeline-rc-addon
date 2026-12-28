#!/usr/bin/env python3
"""Build ridgeline/app/sounds/*.mp3.

Real recordings (CC0) supply the impacts, birds, water, mud, gravel and leaves.
Run build-rc-audio.py separately for the recorded electric drivetrain and aircraft,
and build-places-and-music.py for the backgrounds, the music and the notes.

  mkdir /tmp/sfx && curl -s https://registry.npmjs.org/game-sound-effects/-/game-sound-effects-0.2.5.tgz | tar xz -C /tmp/sfx
  pip install numpy scipy
  python3 tools/build-sounds.py /tmp/sfx/package/public/sounds

Everything here is measured in tests/sound.test.cjs. Loops carry PAD seconds of wrapped sound at both ends, so the delay an MP3
decoder adds never reaches the loop points. hits.mp3 opens with a click that
the game uses to line up its table of offsets.
"""
import json,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly

SR=44100
PAD=.12
src=Path(sys.argv[1])
out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
out.mkdir(exist_ok=True)
rng=np.random.default_rng(72)
TAU=2*np.pi
def db(x):return 10**(x/20)
def load(name):
    r=subprocess.run(['ffmpeg','-v','error','-i',str(src/(name+'.mp3')),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True)
    x=np.frombuffer(r.stdout,np.float32).astype(float)
    return sosfilt(butter(2,45,'high',fs=SR,output='sos'),x)
def save(name,x,rate='80k',wrap=True):
    x=np.atleast_2d(x)
    if wrap:
        n=int(PAD*SR);x=np.concatenate([x[:,-n:],x,x[:,:n]],1)
    assert np.isfinite(x).all() and abs(x).max()<1,name
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(len(x)),'-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,str(out/(name+'.mp3'))],input=x.T.astype(np.float32).tobytes(),check=True)
def level(x,rms=-20,peak=-1):
    """Set loudness, then round off the few peaks that would clip."""
    x=x*db(rms)/np.sqrt(np.mean(x**2));top=db(peak)
    return top*np.tanh(x/top) if abs(x).max()>top*.8 else x

# ---- Circular helpers: everything below loops without a seam ----------------------
def spectrum(n,shape):
    """Loopable noise with the given amplitude response, shape(frequency)."""
    f=np.fft.rfftfreq(n,1/SR)
    z=(rng.normal(size=f.size)+1j*rng.normal(size=f.size))*shape(np.maximum(f,1))
    z[0]=0
    x=np.fft.irfft(z,n)
    return x/x.std()
def ring(x,shape):
    return np.fft.irfft(np.fft.rfft(x)*shape(np.maximum(np.fft.rfftfreq(len(x),1/SR),1)),len(x))
def band(lo,hi,a=2):return lambda f:1/np.sqrt((1+(lo/f)**(2*a))*(1+(f/hi)**(2*a)))
def modes(*list):
    """Resonances of a panel or shell: (frequency, Q, gain)."""
    return lambda f:sum(g/np.sqrt((1-(f/c)**2)**2+(f/c/q)**2)/q for c,q,g in list)
def slow(n,hz):
    x=spectrum(n,lambda f:np.where(f<hz,1,(hz/f)**3))
    return x
def pulses(n,phase,shape):
    """Sum a waveform written as a function of phase in turns."""
    return shape(phase%1)

# Sounds that belong to one place in a course. `--spots` builds only these.
def circle(x,lap=.7):
    """Lay the end of a recording over its start, so that it loops."""
    n=int(lap*SR);t=np.linspace(0,1,n);y=x[:-n].copy();y[:n]=y[:n]*np.sqrt(t)+x[-n:]*np.sqrt(1-t);return y
def fire():
    x=circle(load('opengameart/campfire-1'))
    return x/np.sqrt(np.mean(x**2))+.35*spectrum(len(x),band(60,340,1))*(1+.3*slow(len(x),3))
def paddling():
    # The pool: water that laps at a rubber wall.
    x=circle(load('opengameart/water_flow-2'));return ring(x,band(160,2600,1))*(1+.35*slow(len(x),.6))
def crickets():
    x=circle(load('opengameart/crickets-1'));return sosfiltfilt(butter(2,1500,'high',fs=SR,output='sos'),x)
def lay(x,at,y,gain=1):
    """Add y to the loop x from a time in seconds, round its end."""
    np.add.at(x,(int(at*SR)+np.arange(len(y)))%len(x),y*gain)
def creek():
    # The spring at Red Rock: thin water over stone, with single drops.
    x=circle(load('opengameart/water_flow-3'));x=ring(x/x.std(),band(420,5200,1))*(1+.25*slow(len(x),.8))
    for i in range(9):lay(x,rng.uniform(0,len(x)/SR),load('freesound/drip-%d'%(1+i%4))[:int(.5*SR)],rng.uniform(3,7))
    return x
def spots():
    print('spots')
    for name,make in [('fire',fire),('pool',paddling),('crickets',crickets),('creek',creek)]:save('spot-'+name,level(make(),-24),'64k')
if '--spots' in sys.argv:spots();sys.exit()

# ---- Turning parts --------------------------------------------------------------------
def shaft(revs,hz):
    n=int(round(revs*SR/hz));return n,np.arange(n)*revs/n
def tooth(phase,teeth,error,sharp):
    """Gear mesh: one contact per tooth, each a little early, late, soft or hard."""
    t=phase*teeth;i=np.floor(t).astype(int)%len(error)
    u=t%1
    return (1+error[i])*(np.exp(-u*sharp)-(1-np.exp(-sharp))/sharp)
def twostroke():
    # Single-cylinder two-stroke: one bang per turn through an expansion chamber.
    # No two burn alike, and the chamber rings between them.
    n,p=shaft(300,75)
    i=np.floor(p).astype(int)%300;u=p%1
    burn=1+rng.normal(0,.16,300);burn[rng.random(300)<.05]*=.5
    late=rng.normal(0,.012,300)
    v=np.maximum(0,u-.03-late[i])
    bang=burn[i]*(1-np.exp(-v*90))*(np.exp(-v*7.5)-.32*np.exp(-((v-.42)/.13)**2)+.16*np.exp(-((v-.72)/.1)**2))
    bang-=bang.mean()
    chamber=ring(bang,modes((190,3,1),(410,5,.8),(780,6,.5),(1650,5,.3)))
    crackle=spectrum(n,band(700,7000,1))*burn[i]*np.exp(-v*11)
    # Cooling fins and piston tick, the metal in ring-a-ding.
    tick=spectrum(n,modes((2900,9,1),(4300,11,.7)))*np.exp(-((u-.55)%1)*26)
    x=(bang/bang.std()+.8*chamber/chamber.std()+.34*crackle/crackle.std()+.13*tick/tick.std())*(1+.05*slow(n,5))
    return ring(x,lambda f:band(45,7500,1)(f))
def thumper():
    # Four-stroke single: one firing every second turn, each a little stronger or
    # weaker, through a long muffler. Then the intake gulp, valves and belt drive.
    dice=np.random.default_rng(570)
    def air(shape):
        f=np.fft.rfftfreq(n,1/SR);x=np.fft.irfft((dice.normal(size=f.size)+1j*dice.normal(size=f.size))*shape(np.maximum(f,1)),n)
        return x/x.std()
    n,p=shaft(256,60)
    stroke=p/2;u=stroke%1;fire=np.floor(stroke).astype(int)
    power=1+dice.normal(0,.09,128);late=dice.normal(0,.006,128)
    v=(u+late[fire])%1
    bang=np.exp(-v/.055)-.42*np.exp(-((v-.2)/.07)**2)+.2*np.exp(-((v-.36)/.06)**2)
    bang=bang*power[fire];bang-=bang.mean()
    gulp=np.exp(-((u-.62)/.09)**2);gulp-=gulp.mean()
    blow=air(band(180,1500,1))*(np.exp(-v/.09)*power[fire]+.06)
    valves=air(band(1800,6500,1))*(np.exp(-((u-.3)%1)*46)+.8*np.exp(-((u-.55)%1)*46)+.05)
    belt=np.sin(TAU*p*9+.5*np.sin(TAU*p/4))*(1+.2*np.sin(TAU*p))
    return ring(bang+.3*gulp+.95*blow+.5*valves+.06*belt,lambda f:band(80,6500,1)(f)*(1+modes((96,3,2.2),(205,4,1.6),(410,4,.8))(f)))
# ---- Tires -------------------------------------------------------------------------------
def scatter(seconds,sources,per_second,length=(.03,.11),pitch=(.75,1.4),spread=.7,low=90):
    """Thousands of tiny pieces of real recordings, laid down like stones under a tread."""
    n=int(seconds*SR);x=np.zeros(n)
    clips=[c/np.sqrt(np.mean(c**2)) for c in sources]
    for _ in range(int(seconds*per_second)):
        c=clips[rng.integers(len(clips))];rate=np.exp(rng.uniform(np.log(pitch[0]),np.log(pitch[1])))
        size=int(rng.uniform(*length)*SR);need=int(size*rate)+2
        if need>=len(c):continue
        # Start pieces on the loud parts, where the material was moving.
        starts=rng.integers(0,len(c)-need,6);start=max(starts,key=lambda s:np.sum(c[s:s+need]**2))
        g=np.interp(np.arange(size)*rate,np.arange(need),c[start:start+need])
        w=np.minimum(1,np.arange(size)/90)*np.cos(np.linspace(0,np.pi/2,size))**1.5
        x[(rng.integers(n)+np.arange(size))%n]+=g*w*np.exp(rng.normal(0,spread))
    return ring(x/x.std(),band(low,14000,2))
def tread(n,lugs,depth):
    """Tread blocks slap the ground in a pattern that repeats unevenly."""
    turns=round(n/SR*3)
    p=np.arange(n)/n*turns
    return tooth(p,lugs,rng.normal(0,.35,lugs),6)*depth
def rolling(seconds,shape,lugs,depth,grit,modes_=None):
    n=int(seconds*SR)
    base=spectrum(n,shape)*(1+.2*slow(n,7))+tread(n,lugs,depth)
    if modes_:base=.35*base/base.std()+ring(base,modes_)/ring(base,modes_).std()
    # Grit: sparse sharp ticks from dust caught in the tread.
    ticks=np.zeros(n);k=rng.integers(0,n,int(seconds*grit));ticks[k]=rng.normal(0,1,len(k))*np.exp(rng.normal(0,.6,len(k)))
    ticks=ring(ticks,band(1800,8000,2))
    return base/base.std()+.35*ticks/max(ticks.std(),1e-9)
def scuff():
    n=int(3*SR);f=np.cumsum(820*(1+.035*slow(n,11)));f*=round(f[-1]/SR)*SR/f[-1]
    p=f/SR;grab=np.clip(.6+.45*slow(n,16),0,1.6)
    tone=sum(np.sin(TAU*p*k+k)/k**1.15 for k in range(1,9))
    return ring(.42*tone*grab+.9*spectrum(n,band(600,3600,1))*(.5+.5*grab),band(420,6500,2))

# ---- Everything that hits something -------------------------------------------------------
K,R,O='impact-sounds/','rpg-audio/','opengameart/'
hits={
 'wood':[K+f'impactWood_light_00{i}' for i in range(5)]+[K+f'impactWood_medium_00{i}' for i in range(3)],
 'plastic':[K+f'impactGeneric_light_00{i}' for i in range(5)]+[O+'plastic-2'],
 'tin':[K+f'impactTin_medium_00{i}' for i in range(5)],
 'metal':[K+f'impactMetal_light_00{i}' for i in range(5)],
 'clang':[K+f'impactMetal_medium_00{i}' for i in range(3)],
 'glass':[K+f'impactGlass_light_00{i}' for i in range(4)],
 'pot':['freesound/porcelain-1','freesound/porcelain-3',K+'impactPlate_medium_000',K+'impactPlate_medium_002'],
 'stone':[K+f'impactMining_00{i}' for i in range(5)],
 'soft':[K+f'impactSoft_medium_00{i}' for i in range(5)],
 'book':[R+f'bookPlace{i}' for i in range(1,4)],
 'dirt':[K+f'footstep_snow_00{i}' for i in range(5)],
 'grass':[K+f'footstep_grass_00{i}' for i in range(5)],
 'carpet':[K+f'footstep_carpet_00{i}' for i in range(5)],
 'splash':[O+f'splash-{i}' for i in (1,2,3,5)],
 'squish':[O+f'squish-{i}' for i in range(1,6)],
 'shift':[R+'metalClick',R+'metalLatch'],
}
def strike(name):
    x=load(name);x=x/abs(x).max()
    # Start on the attack.
    i=max(0,int(np.argmax(abs(x)>.06))-60);x=x[i:i+int(.85*SR)]
    e=np.convolve(x**2,np.ones(441)/441,'same')**.5
    live=np.nonzero(e>.004)[0];x=x[:min(len(x),live[-1]+1)]
    k=min(len(x)//2,int(.03*SR));x[-k:]*=np.linspace(1,0,k)
    # Equal loudness over the first tenth of a second.
    m=x[:int(.1*SR)];return x*min(.9,db(-15)/np.sqrt(np.mean(m**2))/1*abs(x).max())/abs(x).max()

print('turning parts')
# Skip the random draws formerly used by the electric loops to keep all
# subsequent seeded combustion, terrain and room assets reproducible.
rng.bit_generator.advance(1698023)
save('thumper',level(thumper()),'96k')
print('tires')
stones=[load(O+'dig-1')]+[sosfiltfilt(butter(2,500,'high',fs=SR,output='sos'),load(O+f'ice-{i}')) for i in range(1,5)]+[load(O+'sprinkle-1')]
leaves=[load(O+f'leaves-{i}') for i in range(1,6)]
wet=[load(O+f'squish-{i}') for i in range(1,6)]
water=[load(O+'splash-1'),load(O+'splash-2'),load(O+'splash-3'),load(O+'swim-1'),load(O+'water_flow-1')]
n5=5*SR
ground=lambda lo,hi:spectrum(n5,band(lo,hi,1))*(1+.25*slow(n5,6))
save('roll-dirt',level(scatter(5,stones,520,(.012,.07),(.7,1.7),.9,160)+.55*ground(70,420)+.5*tread(n5,26,1)))
save('roll-grass',level(ring(scatter(5,leaves,260,(.03,.12),(.55,1),.6,200),band(200,6500,1))+.6*ground(60,300)))
paper=[load(O+f'paper-{i}') for i in range(1,6)]+[load(O+f'page_turn-{i}') for i in range(1,4)]
save('roll-paper',level(scatter(5,paper,150,(.02,.1),(.7,1.3),.7,150)+.6*ground(90,500)))
save('roll-mud',level(scatter(5,wet,70,(.06,.24),(.45,.9),.6,90)*.9+.7*ground(80,600)+.25*scatter(5,water,60,(.05,.2),(.5,.9),.6,120)))
save('roll-water',level(scatter(5,water,90,(.08,.3),(.7,1.2),.5,120)))
save('roll-wood',level(rolling(5,band(120,1500,1),30,.7,60,modes((118,7,1),(187,8,.9),(296,9,.8),(455,9,.5),(760,8,.3)))))
save('roll-plastic',level(rolling(5,band(200,2600,1),34,.6,30,modes((210,9,.7),(385,10,1),(690,11,.8),(1180,12,.5),(1900,10,.25)))))
save('roll-stone',level(rolling(5,band(160,2300,1),30,.6,260)))
save('roll-carpet',level(ring(rolling(5,band(90,650,1),20,.2,0),band(70,2200,1))))
save('scuff',level(scuff()))
save('slide',level(scatter(4,stones,1500,(.015,.09),(.6,1.3),.6,220)))
save('wind',level(ring(spectrum(6*SR,lambda f:(1/(1+(f/420)**2))**.6),band(90,5000,1))*(1+.25*slow(6*SR,2.5))))
print('hits')
strip=[np.zeros(int(.1*SR))];strip[0][int(.05*SR):int(.05*SR)+40]=.9
table={};at=.1
for name,files in hits.items():
    table[name]=[]
    for f in files:
        x=strike(f);gap=np.zeros(int(.09*SR))
        table[name].append([round(at-.05,4),round(len(x)/SR,3)])
        strip+=[x,gap];at+=(len(x)+len(gap))/SR
save('hits',np.concatenate(strip),'112k',wrap=False)
(out/'hits.js').write_text('// Written by tools/build-sounds.py: [start, length] in seconds after the marker click.\nexport const hits='+json.dumps(table,separators=(',',':'))+'\n')
# Added later: its own seed keeps every file above as it was.
rng=np.random.default_rng(87);save('twostroke',level(twostroke()),'96k')
print(sum(f.stat().st_size for f in out.iterdir())//1024,'KB')
spots()
