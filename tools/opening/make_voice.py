#!/usr/bin/env python3
"""The call box's robot voice, and the intercom's: reads the pages of "callbox" and of "people" > "notices" in combat.json with Flite (apt-get install flite; its kal voice, BSD-style license), flattens the pitch, and puts it through a cheap wall speaker. Writes voice0.mp3, voice_staff0.mp3, voice_patient0.mp3 ..."""
import json, subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly
# ---- values to tweak ----
PITCH, WOBBLE, SLOW = 92, 1.5, 1.08      # Hz, how much the pitch moves (a person is about 15), how drawn out
RING, RING_MIX = 47, .32                 # the metal in the voice: Hz, how much
BAND, DRIVE = (320, 3300), 2.6           # what the speaker lets through, how hard it is pushed
# -------------------------
O=Path(__file__).resolve().parents[2]/'game/title/opening'; R=32000
C=json.loads((O/'battle/combat.json').read_text())
for i,words in [(f'{k}{i}',w) for k,q in [('',C['callbox']),*(('_'+k,q) for p in ('people','people2') for k,q in C[p]['notices'].items())] for i,w in enumerate(q['pages'])]:
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['flite','-voice','kal16','--setf',f'int_f0_target_mean={PITCH}','--setf',f'int_f0_target_stddev={WOBBLE}','--setf',f'duration_stretch={SLOW}','-t',words,'-o',d+'/a.wav'],check=True)
        r,x=wavfile.read(d+'/a.wav'); x=resample_poly(x/32768,R//1000,r//1000); x=np.concatenate([np.zeros(R//8),x,np.zeros(R//3)]); t=np.arange(len(x))/R
        x=x/np.abs(x).max(); x=x*(1-RING_MIX)+x*np.sin(2*np.pi*RING*t)*RING_MIX*1.6; x=np.repeat(x[::3],3)[:len(x)]                       # ring, then a cheap converter
        for ms,k in((7.3,.42),(11.9,-.3)): n=int(R*ms/1000); y=x.copy(); y[n:]+=k*x[:-n]; x=y                                            # the box it sits in
        x=np.tanh(sosfilt(butter(3,BAND,'band',fs=R,output='sos'),x)*DRIVE); x+=.004*np.sin(2*np.pi*120*t)+.003*np.random.default_rng(int(i[-1])).standard_normal(len(x)); x*=.62/np.abs(x).max()
        wavfile.write(d+'/b.wav',R,(x*32767).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',d+'/b.wav','-ac','1','-b:a','48k',O/f'voice{i}.mp3'],check=True)
        print(f'voice{i}.mp3',round(len(x)/R,1),'s, loudness',round(20*np.log10(np.sqrt((x**2).mean())),1),'dB')
