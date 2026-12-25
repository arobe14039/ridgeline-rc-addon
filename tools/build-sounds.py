#!/usr/bin/env python3
"""Build ridgeline/app/sounds/*.mp3.

Real recordings (CC0) supply the impacts, birds, water, mud, gravel and leaves.
Motors, gears, rotors and tire rumble are modelled from how the part works,
because their pitch must follow the simulation over a wide range.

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

# ---- Turning parts --------------------------------------------------------------------
def shaft(revs,hz):
    n=int(round(revs*SR/hz));return n,np.arange(n)*revs/n
def tooth(phase,teeth,error,sharp):
    """Gear mesh: one contact per tooth, each a little early, late, soft or hard."""
    t=phase*teeth;i=np.floor(t).astype(int)%len(error)
    u=t%1
    return (1+error[i])*(np.exp(-u*sharp)-(1-np.exp(-sharp))/sharp)
def brushed():
    # Three-slot motor: six commutations a turn, 14 tooth pinion on a 64 tooth spur.
    n,p=shaft(256,100)
    slots=np.array([0,.22,-.16,.09,-.2,.13])
    comm=tooth(p,6,slots,5)
    wander=1+.12*slow(n,9)
    mesh=tooth(p,14,np.tile(rng.normal(0,.16,14),1),4.5)*(1+.24*np.sin(TAU*p*14/64+1)+.1*np.sin(TAU*p))
    second=np.sin(TAU*p*14*2+.8*np.sin(TAU*p*14/64))
    # Sparking brushes hiss once for every commutator bar.
    hiss=spectrum(n,band(1800,9000,1))*np.exp(-((p*6)%1)*4)*(1+slots[np.floor(p*6).astype(int)%6]*2)
    x=(.5*comm+.62*mesh+.13*second+.05*np.sin(TAU*p)+.2*hiss)*wander
    return ring(x,lambda f:1/np.sqrt(1+(f/6500)**4))
def brushless():
    # Four poles and twelve slots under a 22 tooth pinion. Smoother, with a clear whine.
    n,p=shaft(384,150)
    drift=.35*slow(n,6)
    mesh=tooth(p,22,rng.normal(0,.11,22),3)*(1+.16*np.sin(TAU*p*22/66)+.05*np.sin(TAU*p))
    whine=np.sin(TAU*p*12+drift)+.35*np.sin(TAU*p*24+2*drift)+.12*np.sin(TAU*p*36)
    bearing=spectrum(n,band(2500,11000,1))*(1+.35*np.sin(TAU*p*3))
    x=(.62*mesh+.24*whine+.13*bearing+.1*np.sin(TAU*p))*(1+.09*slow(n,8))
    return ring(x,lambda f:1/np.sqrt(1+(f/9000)**4))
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
def gears():
    # Transmission, transfer case and axle gears, locked to wheel speed. Loose fits rattle.
    n,p=shaft(64,20)
    axle=tooth(p*3,8,rng.normal(0,.3,24),6)
    case=tooth(p*5,17,rng.normal(0,.2,85),5)*(1+.3*np.sin(TAU*p*5))
    joint=np.sin(TAU*p*2)**8
    rattle=spectrum(n,band(900,5200,1))*np.exp(-((p*24)%1)*7)*(.4+.6*joint)*(1+.5*slow(n,14))
    return ring(.6*axle+.45*case+.5*rattle,band(70,5500,1))
def rotor():
    # Two blades. Each pass is a pressure pulse followed by a swish of turbulent air.
    n,p=shaft(80,27)
    u=(p*2)%1;blade=np.floor(p*2).astype(int)%2
    d=np.minimum(u,1-u)
    slap=-np.exp(-(d/.055)**2)+.55*np.exp(-(((u-.12)%1)/.07)**2)
    slap=(slap-slap.mean())*(1+.16*blade)*(1+.08*slow(n,5))
    air=spectrum(n,lambda f:band(260,2600,1)(f)*(500/np.maximum(f,500))**.4)
    swish=air*(.22+np.exp(-(((u-.06)%1)/.22)**2))*(1+.12*blade)
    # The tail rotor turns 4.6 times as fast and sits in the main wash.
    v=(p*4.6*2)%1
    tail=np.exp(-(np.minimum(v,1-v)/.12)**2);tail=(tail-tail.mean())*(1+.4*np.exp(-(d/.2)**2))
    return ring(1.05*slap+.42*swish+.24*tail,band(38,7000,1))
def helimotor():
    # 10 tooth pinion on a 150 tooth main gear, seen from the rotor shaft.
    n,p=shaft(54,27)
    mesh=tooth(p,150,rng.normal(0,.12,150),2.6)*(1+.22*np.sin(TAU*p)+.12*np.sin(TAU*p*15))
    motor=np.sin(TAU*p*15*6+.3*slow(n,8))+.3*np.sin(TAU*p*15*12)
    air=spectrum(n,band(3000,10000,1))
    return ring(.8*mesh+.4*motor+.12*air,band(500,9500,1))
def prop():
    # Two-blade propeller on an outrunner. Sharp blade pulses give the snarl.
    n,p=shaft(240,100)
    u=(p*2)%1;blade=np.floor(p*2).astype(int)%2;d=np.minimum(u,1-u)
    pulse=-np.exp(-d/.05)+.5*np.exp(-(((u-.16)%1)/.1)**2)
    pulse=(pulse-pulse.mean())*(1+.2*blade)*(1+.1*slow(n,11))
    wash=spectrum(n,band(700,7000,1))*(.35+np.exp(-(u/.3)**2))
    whine=np.sin(TAU*p*42+.5*slow(n,7))
    return ring(pulse+.3*wash+.07*whine,band(60,8500,1))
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
def servo():
    n,p=shaft(120,90)
    mesh=tooth(p,9,rng.normal(0,.3,9),4)*(1+.4*np.sin(TAU*p*9/45))
    return ring(mesh+.25*spectrum(n,band(1500,8000,1))*(1+.6*np.sin(TAU*p)),band(350,8000,1))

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
for name,make,rate in [('brushed',brushed,'96k'),('brushless',brushless,'96k'),('gears',gears,'80k'),('rotor',rotor,'96k'),('helimotor',helimotor,'80k'),('prop',prop,'96k'),('servo',servo,'64k'),('thumper',thumper,'96k')]:save(name,level(make()),rate)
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
