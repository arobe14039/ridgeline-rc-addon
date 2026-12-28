#!/usr/bin/env python3
"""Build ridgeline/app/sounds/*.mp3.

Real recordings (CC0) supply the impacts, birds, water, mud, gravel and leaves.
Run build-rc-audio.py separately for the recorded electric drivetrain and aircraft.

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
def sprinkler():
    # The arm turns every 1.26 seconds and the jet passes by twice.
    n=int(1.2566*6*SR);t=np.arange(n)/n*6
    sweep=.45+.55*np.maximum(0,np.cos(TAU*t))**3+.3*np.maximum(0,np.cos(TAU*(t+.5)))**5
    return spectrum(n,band(1700,8200,1))*sweep+.5*spectrum(n,band(500,1600,1))*sweep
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
def cicadas():
    # Dry buzz of insects in the heat. It swells, breaks off and starts again.
    n=12*SR;t=np.arange(n)/SR;x=np.zeros(n)
    for rate,lo,hi,start,long in [(87,4300,6100,.4,4.6),(96,5000,7000,5.6,3.4),(91,4600,6500,8.2,3.2)]:
        u=((t-start)%12)/long;swell=np.where(u<1,np.sin(np.pi*np.clip(u,0,1)**.7)**1.5,0)
        x+=spectrum(n,band(lo,hi,3))*swell*(.35+.65*np.abs(np.sin(np.pi*np.round(rate*12)/12*t))**3)
    return x+.05*spectrum(n,band(3000,9000,1))
def marbles():
    # Glass on wood: rolling in every gutter at once, a knock at each drop.
    n=int(20/9*4*SR);x=.3*spectrum(n,modes((310,3,1),(690,4,.8),(1250,5,.6),(2300,4,.35)))*(1+.4*slow(n,5))
    glass=[load('impact-sounds/impactGlass_light_00%d'%i) for i in range(5)];wood=[load('impact-sounds/impactWood_light_00%d'%i) for i in range(5)]
    for turn in range(4):
        for k in range(5):
            at=turn*20/9+k*20/45+rng.uniform(-.03,.03);d=(turn+k)%5
            lay(x,at,wood[d]/abs(wood[d]).max(),2.6);lay(x,at+.008,glass[d]/abs(glass[d]).max(),1.1);lay(x,at+rng.uniform(.09,.14),wood[(d+2)%5]/abs(wood[(d+2)%5]).max(),.9)
    return x
def toytrain():
    # A small motor with its gears, and wheels that cross the joints of a wooden track.
    n=int(6.4*SR);t=np.arange(n)/n;whine=sum(np.sin(TAU*np.round(f*6.4)*t+.8*np.sin(TAU*26*t))*g for f,g in [(118,.5),(236,.42),(472,.3),(1180,.14),(1416,.09)])
    x=whine*(1+.12*slow(n,4))*.6+.35*spectrum(n,modes((420,3,1),(980,4,.7)))
    wood=[load('impact-sounds/impactWood_medium_00%d'%i) for i in range(5)]
    for k in range(8):
        for j,late in enumerate((0,.11,.3,.41)):w=wood[(k+j)%5];lay(x,k*.8+late,w/abs(w).max(),(1.5,1.1,1.3,.9)[j])
    return x
note=lambda n:440*2**((n-69)/12)
def musicbox():
    # Steel tines over a small wooden box, and a tune of our own in three-four time.
    beat=.42;bars=[(67,[79,None,83,86,None,83]),(64,[81,None,79,76,None,None]),(60,[76,None,79,84,None,83]),(62,[81,None,None,78,None,None]),
        (67,[79,None,83,86,None,91]),(64,[88,None,86,83,None,None]),(60,[84,None,83,81,None,78]),(67,[79,None,None,None,None,None])]
    x=np.zeros(int(len(bars)*3*beat*SR))
    def tine(n,long):
        t=np.arange(int(long*SR))/SR;f=note(n)
        return (np.sin(TAU*f*t)*np.exp(-t*2.1)+.32*np.sin(TAU*f*2.0*t)*np.exp(-t*4)+.2*np.sin(TAU*f*6.27*t)*np.exp(-t*26)*(f*6.27<16000))*np.minimum(1,t/.0015)*np.clip((long-t)/.2,0,1)
    for b,(root,tune) in enumerate(bars):
        minor=root==64
        for k,step in enumerate((0,3 if minor else 4,7)):lay(x,(b*3+k)*beat+rng.uniform(0,.008),tine(root+step,2.2),.42)
        for k,n in enumerate(tune):
            if n:lay(x,(b*3+k/2)*beat+rng.uniform(0,.01),tine(n,2.8),.85)
    # The comb's box, and the click of the little drum with pins.
    return ring(x,lambda f:band(300,9000,1)(f)*(1+modes((620,3,.9),(1500,4,.5))(f)))+.012*spectrum(len(x),band(1500,6000,1))
def radio():
    # A slow swing on a small transistor radio: bass, brushes, vibraphone and a guitar line.
    beat=60/104;chords=[(48,(64,67,71)),(45,(64,67,72)),(50,(65,69,72)),(43,(65,69,71)),(48,(64,67,71)),(45,(61,67,69)),(50,(65,69,72)),(43,(65,68,71))]
    n=int(len(chords)*4*beat*SR);x=np.zeros(n)
    def tone(f,long,decay,parts):
        t=np.arange(int(long*SR))/SR;return sum(g*np.sin(TAU*f*k*t)*np.exp(-t*decay*k**.5) for k,g in parts)*np.minimum(1,t/.004)*np.clip((long-t)/.03,0,1)
    def pluck(f,long):
        # A plucked string: noise that runs round and loses its edge each time.
        d=int(SR/f);y=np.zeros(int(long*SR));y[:d]=np.convolve(rng.uniform(-1,1,d+8),np.ones(9)/9,'valid')
        for i in range(d,len(y),d):
            m=min(d,len(y)-i);prev=y[i-d:i];y[i:i+m]=(.996*(.5*prev+.5*np.roll(prev,1)))[:m]
        return y*np.clip((long*SR-np.arange(len(y)))/1500,0,1)
    swing=lambda b:(np.floor(b)+(b%1)*1.32 if b%1 else b)*beat
    walk=[(0,7,4,2),(0,3,7,8),(0,3,7,-1),(0,4,7,4)]
    tune=[(0,76),(1.5,74),(2,72),(3,67),(4.5,69),(5,72),(6,76),(8,77),(9.5,76),(10,74),(11,69),(12.5,71),(13,74),(14.5,71),
          (16,79),(17.5,76),(18,72),(19.5,74),(20,73),(21.5,69),(22,67),(24,69),(25,72),(25.5,74),(26.5,77),(28,76),(29,74),(30,71)]
    for b,(root,notes) in enumerate(chords):
        for k,step in enumerate(walk[b%4]):lay(x,swing(b*4+k),tone(note(root+step),beat*.95,3.2,[(1,1),(2,.55),(3,.3),(4,.14)]),.75)
        for k in (.5,2.5):
            for m in notes:lay(x,swing(b*4+k),tone(note(m),1.1,3,[(1,1),(4,.16)]),.17)
        for k in range(4):
            brush=spectrum(int(.2*SR),band(2500,9000,1))*np.exp(-np.arange(int(.2*SR))/SR*(34 if k%2 else 60));lay(x,swing(b*4+k),brush,.16 if k%2 else .07)
            if k%2:lay(x,swing(b*4+k+.5),brush,.06)
    for at,m in tune:lay(x,swing(at),pluck(note(m-12),.95),1.1)
    # The little speaker cuts both ends and is a touch too loud for itself.
    x=ring(x,band(330,3300,2));x=np.tanh(1.7*x/x.std()/2.4);return ring(x,lambda f:band(260,4200,1)(f)*(1+modes((900,2,.6),(2100,3,.4))(f)))+.012*spectrum(n,band(500,4000,1))
def spots():
    print('spots')
    for name,make in [('fire',fire),('pool',paddling),('sprinkler',sprinkler),('crickets',crickets),('creek',creek),('cicadas',cicadas),
        ('marbles',marbles),('train',toytrain),('musicbox',musicbox),('radio',radio)]:save('spot-'+name,level(make(),-24),'64k')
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

# ---- Places ---------------------------------------------------------------------------------
def fade(x,a=.25,b=.6):
    x=x.copy();i,j=int(a*SR),int(b*SR)
    x[:i]*=np.linspace(0,1,i)**2;x[-j:]*=np.linspace(1,0,j)**2
    return x
def far(x,lp,wet):
    """Distance: air takes the highs away and the surroundings answer."""
    x=sosfiltfilt(butter(1,lp,fs=SR,output='sos'),x)
    n=int(.9*SR);ir=rng.normal(size=n)*np.exp(-np.arange(n)/SR*7);ir/=np.sqrt(np.sum(ir**2))
    tail=np.convolve(x,sosfilt(butter(1,2600,fs=SR,output='sos'),ir)) if len(x)<SR*2 else np.fft.irfft(np.fft.rfft(x,len(x)+n)*np.fft.rfft(sosfilt(butter(1,2600,fs=SR,output='sos'),ir),len(x)+n))
    tail[:len(x)]+=x/max(wet,1e-6)
    return tail*wet
def place(bed,clip,at,pan,gain):
    n=bed.shape[1];i=(int(at*SR)+np.arange(len(clip)))%n
    clip=clip/np.sqrt(np.mean(clip**2))*db(gain)
    bed[0,i]+=clip*np.cos((pan+1)*np.pi/4);bed[1,i]+=clip*np.sin((pan+1)*np.pi/4)
def breeze(n,tone,gust,hz=.16):
    shared=slow(n,hz);sides=[]
    for _ in range(2):
        g=np.clip(1+gust*(.8*shared+.4*slow(n,hz*2)),.15,3)
        body=spectrum(n,lambda f:(1/(1+(f/tone)**2))**.75*(1/np.sqrt(1+(70/f)**4)))
        sides.append(body*g+.16*spectrum(n,band(900,3500,1))*g**2)
    return np.array(sides)
def hum(n,parts):
    t=np.arange(n)/SR;return sum(a*np.sin(TAU*round(f*n/SR)/n*SR*t+rng.uniform(0,6)) for f,a in parts)
def desert():
    n=24*SR;x=breeze(n,330,.55)*db(-27)
    for at,pan,name,g in [(3.5,-.7,'opengameart/crow-1',-44),(4.4,-.65,'opengameart/crow-1',-46),(16,.8,'opengameart/bird-5',-48)]:place(x,far(fade(load(name),.01,.1),2200,.5),at,pan,g)
    return x
def garden():
    n=26*SR;x=breeze(n,420,.4)*db(-33)
    # Leaves stir in the trees when the breeze picks up.
    rustle=scatter(26,[load(f'opengameart/leaves-{i}') for i in range(1,6)],60,(.08,.3),(.7,1.1),.4,900)*np.clip(1+.8*slow(n,.2),.1,3)
    x+=np.array([rustle,np.roll(rustle,SR*7)])*db(-44)
    for at,pan,name,g,lp in [(1.2,-.6,'bird-1',-35,5200),(7.5,.7,'bird-5',-38,7000),(11,-.1,'bird-3',-39,4200),(15.5,.45,'bird-1',-41,3000),(19.5,-.8,'bird-5',-41,5000),(23,.25,'bird-2',-42,3800)]:
        clip=load('opengameart/'+name);clip=sosfiltfilt(butter(3,900,'high',fs=SR,output='sos'),clip)
        place(x,far(fade(clip),lp,.45),at,pan,g)
    return x
def kitchen():
    n=20*SR;x=np.array([spectrum(n,lambda f:(90/np.maximum(f,90))**1.1) for _ in range(2)])*db(-43)
    fridge=hum(n,[(60,.35),(120,1),(180,.25),(240,.5),(360,.22),(480,.12),(720,.05)])*(1+.05*slow(n,1.5))+.4*spectrum(n,band(200,900,1))
    x+=np.array([.55*fridge,fridge])*db(-42)
    tick=load('opengameart/clock_tick-1')[:int(.3*SR)]
    for s in range(20):place(x,far(fade(tick,.001,.08),3000,.3),s+.35,-.75,-50)
    return x
def bedroom():
    n=24*SR;x=np.array([spectrum(n,lambda f:(80/np.maximum(f,80))**1.15) for _ in range(2)])*db(-43)
    # The garden, through a closed window.
    for at,pan,name,g in [(4,.7,'bird-1',-47),(13,.75,'bird-3',-49),(19,.6,'bird-1',-51)]:
        clip=sosfiltfilt(butter(3,900,'high',fs=SR,output='sos'),load('opengameart/'+name));place(x,far(fade(clip),1300,.5),at,pan,g)
    return x
def bench():
    n=12*SR
    return np.array([spectrum(n,lambda f:(140/np.maximum(f,140))**.9)*db(-42)+hum(n,[(120,1),(240,.4),(360,.3),(1080,.04)])*db(-46) for _ in range(2)])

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
print('places')
for name,make in [('desert',desert),('kitchen',kitchen),('bedroom',bedroom),('bench',bench),('garden',garden)]:
    x=make();save('place-'+name,np.clip(x*db(8),-.95,.95),'96k')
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
