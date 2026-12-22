#!/usr/bin/env python3
"""The ROM's own sound effects (same formulas as its audio.py, at a higher rate) plus the heartbeat. Writes sfx.wav and sfx.json."""
import json, sys; import numpy as np
from scipy.io import wavfile
sys.path.insert(0,'tools/audio/shrub'); from heart import thump,LUB,DUB
R=24000; O='game/title/opening/'; N=['cursor_click','button_press','rejection','mara_shuffle','daniel_step','morgan_plate','paper_turn','pen_scratch','success','mechanical_unlock']; out=[]; cue={}
for i,(n,d) in enumerate(zip(N,(.055,.095,.13,.105,.12,.19,.21,.12,.19,.30)),1):
    t=np.arange(int(R*d))/R; r=np.random.default_rng(170+i); z=np.interp(t*8000,np.arange(int(8000*d)+1),r.normal(0,1,int(8000*d)+1)); env=np.sin(np.pi*np.minimum(t/d,1))**.7; low=np.convolve(z,np.ones(39)/39,'same'); s=lambda f:np.sin(2*np.pi*f*t)
    y={1:lambda:s(1800)*np.exp(-t*85)+z*np.exp(-t*160)*.12,2:lambda:(s(950)+.3*s(1900))*np.exp(-t*35),3:lambda:(s(240)+.3*s(360))*env*np.exp(-t*13),4:lambda:low*env+z*.07*env,5:lambda:np.sin(2*np.pi*(85*t-90*t*t))*np.exp(-t*28)+low*np.exp(-t*22)*.5,
       6:lambda:(z-low)*env*.4+s(1300)*env*.08,7:lambda:(z-low)*env*(.35+.65*s(23)**2),8:lambda:(z-low)*env*(.3+.7*s(41)**2),9:lambda:(s(700)+s(1050)*.5)*env*np.exp(-t*6),10:lambda:low*env+.35*s(110)*np.exp(-t*10)+z*.13*env*s(18)**8}[i]()
    out.append((n,y/np.abs(y).max()*.6))
for n,k in(('tray',-1),('plastic',0),('admin',1),('damage',2),('restore',3)):        # the ROM's short clinical sounds
    if k<0: out.append((n,out[5][1][:2880]*.5)); continue
    t=np.arange(R//(16 if k<2 else 9))/R; z=np.random.default_rng(920+k).normal(0,1,len(t)); e=np.exp(-t*(110 if k<2 else 45)); s=lambda f:np.sin(2*np.pi*f*t)
    y=(z*.4+s(1800)*.3,z*.15+s(430)*.35,np.sin(2*np.pi*(160*t-900*t*t))*.55+z*.07,s(700)*.35+s(1050)*.25)[k]*e; out.append((n,y/np.abs(y).max()*.6))
for n,k in(('lub',LUB),('dub',DUB)): y=thump(**k)[::2]; out.append((n,y/.045*.6))
p=0; buf=[]
for n,y in out: y=y.copy(); y[-48:]*=np.linspace(1,0,48); cue[n]=[round(p/R,5),round(len(y)/R,5)]; buf+=[y,np.zeros(1200)]; p+=len(y)+1200
wavfile.write(O+'sfx.wav',R,(np.clip(np.concatenate(buf),-1,1)*32767).astype(np.int16)); json.dump(cue,open(O+'sfx.json','w')); print(cue)
