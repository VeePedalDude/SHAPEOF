#!/usr/bin/env python3
"""KC's sounds (assets/source/sound, never changed) -> small copies the game loads: game/title/opening/sound/. Run from the repo root.
Loops become an mp3 each, with half a second of the loop repeated on both sides, because mp3 blurs its ends; the game loops the middle, so there is no seam. Short sounds go in one wav per floor. Loudness between takes of the same sound is evened out here.
SETS says which version of each sound is in use: change V01 to V02 there when a remake arrives."""
import json, subprocess, numpy as np; from pathlib import Path; from collections import defaultdict
from scipy.signal import resample_poly, butter, sosfilt; from scipy.io import wavfile
SRC=Path('assets/source/sound'); OUT=Path('game/title/opening/sound'); R=32000; ROLL=.5
SETS={'level3':['AMB_RADIOLOGY_VOID_LOOP_*_V01','MEC_RADIOLOGY_VESSEL_FLOW_LOOP_*_V01','MEC_RADIOLOGY_MRI_IDLE_LOOP_*_V01','FOL_RADIOLOGY_STONETILE_STEP_*_V01','ANM_RADIOLOGY_VESSEL_ENTER_*_V01','ANM_RADIOLOGY_VESSEL_RIDE_LOOP_*_V01','ANM_RADIOLOGY_VESSEL_EXIT_*_V01','MEC_RADIOLOGY_CONTRAST_INJECT_*_V01','MEC_RADIOLOGY_GUIDEWIRE_ADVANCE_*_V01','MEC_RADIOLOGY_GUIDEWIRE_WRONGTURN_*_V01','ANM_RADIOLOGY_BLOCKAGE_CLEAR_*_V01']}
def load(f):
    q=json.loads(subprocess.run(['ffprobe','-v','error','-show_streams','-of','json',str(f)],capture_output=True,text=True,check=True).stdout)['streams'][0]
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',str(f),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,q['channels']),int(q['sample_rate'])
ear=butter(2,300,'high',fs=R,output='sos'); OUT.mkdir(exist_ok=True)
for n,want in SETS.items():
    loops={}; shots=defaultdict(list); buf=[]; p=0
    for w in want:
        fs=sorted(SRC.rglob(f'TSIWUI_{w}.wav')); assert fs,w; name='_'.join(w.split('_')[1:-2])
        if name.endswith('LOOP'):
            a,r=load(fs[0]); k=int(r*ROLL); a=np.vstack([a[-k:],a,a[:k]]); f=f'{n}_{name.lower()}.mp3'
            subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(r),'-ac',str(a.shape[1]),'-i','-','-b:a','96k' if a.shape[1]>1 else '64k',str(OUT/f)],input=a.astype(np.float32).tobytes(),check=True); loops[name]=[f,ROLL,round((len(a)-2*k)/r,6)]; continue
        takes=[]
        for f in fs: a,r=load(f); g=np.gcd(R,r); takes.append(resample_poly(a.mean(1),R//g,r//g))
        loud=[np.sqrt((sosfilt(ear,a)**2).mean()) for a in takes]
        for a,l in zip(takes,loud): shots[name].append([round(p/R,5),round(len(a)/R,5),round(float(min(loud)/l),3)]); buf+=[a,np.zeros(R//20)]; p+=len(a)+R//20
    wavfile.write(OUT/f'{n}.wav',R,(np.clip(np.concatenate(buf),-1,1)*32767).astype(np.int16)); (OUT/f'{n}.json').write_text(json.dumps({'loops':loops,'shots':shots}))
    print(n,{q.name:q.stat().st_size//1024 for q in OUT.glob(n+'*')}); print(json.dumps(shots))
