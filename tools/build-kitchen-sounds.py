#!/usr/bin/env python3
"""Sounds of the games on the Kitchen's floor, from the recordings of the Unreal version (all CC0).
  python3 tools/build-kitchen-sounds.py <ridgeline-unreal>
Writes sounds/kitchen.mp3 with kitchen.js (one-shots as in items.js), and the loops spot-clockwork.mp3 and spot-waltz.mp3."""
import json,subprocess,sys
from pathlib import Path
import numpy as np
SR=44100;PAD=.12;src=Path(sys.argv[1])/'export';out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds'
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',str(src/f),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True);return np.frombuffer(r.stdout,np.float32).astype(float)
def save(name,x,rate):
    assert np.isfinite(x).all() and abs(x).max()<1,name
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',rate,str(out/(name+'.mp3'))],input=x.astype(np.float32).tobytes(),check=True)
K='kitchen/'
clips={**{f'chime{i}':[f'{K}chimes/chime_{i:02}.wav'] for i in range(15)},'bubbles':[f'{K}pops/pop_{i:02}.wav' for i in range(10)],
 'rise':[f'{K}patch/patch_{i:02}.wav' for i in (0,1)],'flat':[f'{K}patch/patch_{i:02}.wav' for i in (2,3,4,5)],'timer':[f'{K}patch/patch_06.wav'],'wound':[f'{K}mouse/mouse_01.wav'],'squeak':[f'{K}mouse/mouse_02.wav']}
# A click first: where it is heard tells the game how much silence the decoder put before it.
strip=[np.zeros(int(.1*SR))];strip[0][int(.05*SR):int(.05*SR)+40]=.9
table={};at=.1
for name,files in clips.items():
    table[name]=[]
    for f in files:
        x=load(f);x=.97*x/max(1,abs(x).max());gap=np.zeros(int(.12*SR));table[name].append([round(at-.05,4),round(len(x)/SR,3)]);strip+=[x,gap];at+=(len(x)+len(gap))/SR
save('kitchen',np.concatenate(strip),'80k')
(out/'kitchen.js').write_text('// Written by tools/build-kitchen-sounds.py: [start, length] in seconds after the marker click.\nexport const clips='+json.dumps(table,separators=(',',':'))+'\n')
for name,f,fade in (('spot-clockwork',K+'mouse/mouse_00.wav',0),('spot-waltz','kitchen-pantry/waltz/waltz_00.wav',0)):
    x=load(f);x=.97*x/max(1,abs(x).max());p=int(PAD*SR);save(name,np.concatenate([x[-p:],x,x[:p]]),'64k')
print({f.name:f.stat().st_size//1024 for f in sorted(out.glob('*')) if f.stem in('kitchen','spot-clockwork','spot-waltz')})
