#!/usr/bin/env python3
"""Build the one sound made with ElevenLabs: tires that slide (scuff.mp3).

  python3 tools/build-eleven-sounds.py <folder with ElevenLabs' scuff.mp3>

It was made on the free plan: not for commercial use. Before anything is sold,
make it again on a paid plan (words in tools/eleven-sounds.json) or replace it.
"""
import subprocess,sys
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfiltfilt
from scipy.ndimage import uniform_filter1d
SR=44100;PAD=int(.12*SR);LAP=int(.3*SR)
out=Path(__file__).resolve().parent.parent/'ridgeline/app/sounds/scuff.mp3'
raw=subprocess.run(['ffmpeg','-v','error','-i',str(Path(sys.argv[1])/'scuff.mp3'),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
x=sosfiltfilt(butter(2,200,'high',fs=SR,output='sos'),np.frombuffer(raw,np.float32).astype(float))
# Hold the loudness steady, then lay the end over the start so that it loops.
power=uniform_filter1d(x**2,int(.5*SR),mode='wrap');x=x/(power+.02*power.mean())**.45
t=np.linspace(0,np.pi/2,LAP);y=x[:-LAP].copy();y[:LAP]=y[:LAP]*np.sin(t)+x[-LAP:]*np.cos(t)
y=y*.1/np.sqrt(np.mean(y**2));y=.9*np.tanh(y/.9);y=np.concatenate([y[-PAD:],y,y[:PAD]])
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a','80k',str(out)],input=y.astype(np.float32).tobytes(),check=True)
