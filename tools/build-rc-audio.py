"""Build electric vehicle loops from CC0 field recordings.

Download each source in rc-recordings.json as <id>.mp3 in a working folder.
Run python3 tools/build-rc-audio.py <folder> with numpy, scipy and ffmpeg.
No network access is required by the game or the builder.
"""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfiltfilt

SR = 44100
tools = Path(__file__).resolve().parent
out = tools.parent / 'ridgeline/app/sounds'
samples = {}
for key, meta in json.loads((tools / 'rc-recordings.json').read_text()).items():
    path = Path(sys.argv[1]) / (key + '.mp3')
    if hashlib.sha256(path.read_bytes()).hexdigest() != meta['sha256']:
        raise ValueError('Check recording and licence before replacing ' + key)
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    samples[int(key)] = np.frombuffer(raw, dtype='<f4')


def layer(key, start, seconds, low, high):
    i = round(start * SR)
    x = samples[key][i:i + round(seconds * SR)]
    band = butter(3, [low, high], 'bandpass', fs=SR, output='sos')
    x = sosfiltfilt(band, x)
    # Even out changes in microphone distance without flattening gear chatter.
    power = uniform_filter1d(x*x, size=SR//6)
    x /= (power + .08 * power.mean()) ** .36
    return x / np.sqrt(np.mean(x*x))


def save(name, x):
    # Equal-power overlap, then wrap both ends beyond audio.js's loop points.
    pad = round(.12 * SR)
    t = np.linspace(0, np.pi/2, pad)
    seam = x[-pad:] * np.cos(t) + x[:pad] * np.sin(t)
    x = np.concatenate((seam, x[pad:-pad]))
    x = .75 * np.tanh(.137 * x / np.sqrt(np.mean(x*x)))
    raw = np.pad(x, pad, mode='wrap').astype('<f4').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR),
                    '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k',
                    str(out / (name + '.mp3'))], input=raw, check=True)


save('brushed', layer(455105, 41.74, 1.21, 160, 4700)
     + .65 * layer(846905, 6, 1.21, 100, 720))
save('brushless', layer(592498, 1.53, 1.68, 200, 5400)
     + .48 * layer(846905, 7, 1.68, 170, 1200))
save('gears', layer(869543, 3, 5.5, 260, 5200))
save('servo', layer(188821, 15.6, 2.3, 350, 4300))
save('rotor', layer(188243, 6, 5.7, 65, 1800)
     + .38 * layer(148627, 10.1, 5.7, 450, 2900))
save('helimotor', layer(148627, 11, 4, 320, 3100))
save('prop', layer(188243, 46.25, 3.4, 110, 3700))
