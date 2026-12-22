#!/usr/bin/env python3
"""MIDI in, finished looping music out.   make_music.py setup | SONG [SONG...] [--out FOLDER] [--dry]
Songs and mixes are in songs.json, sounds in ../synth/sounds, pedal knobs in the .ctl files here. Everything it needs is this repo,
KC's two public repos at the exact versions below, and: python3 with numpy scipy mido, g++, ffmpeg."""
import json, subprocess, sys; import numpy as np, mido; from pathlib import Path; from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfiltfilt; from scipy.io import wavfile
H=Path(__file__).resolve().parent; ROOT=H.parents[1]; W=H/'build'; MIDI=ROOT/'reference/archive_2026-12-21/05_Audio'; sys.path[:0]=[str(H.parent/'synth'),str(H/'shrub')]
REPOS={'completedfx':('https://github.com/VeePedalDude/CompletedFX','e2677cf'),'rig':('https://github.com/VeePedalDude/EARTHLING-','a1e6564')}
R=48000; db=lambda v:10**(v/20)
def setup():
    W.mkdir(exist_ok=True)
    for n,(url,ver) in REPOS.items():
        if not (W/n).exists(): subprocess.run(['git','clone','-q',url,W/n],check=True)
        subprocess.run(['git','-C',W/n,'checkout','-q',ver],check=True)
    subprocess.run([W/'rig/daisyrig','setup'],check=True); (W/'bin').mkdir(exist_ok=True)
    for p in sorted({x['pedal'] for s in SONGS.values() for x in s['pedals']}):
        ino=next((W/'completedfx').rglob(p+'.ino')); subprocess.run([W/'rig/daisyrig','build',ino.parent,'-o',W/'bin'/p],check=True); print('built',p)
def songs():
    j={k:v for k,v in json.loads((H/'songs.json').read_text()).items() if k[0]!='_'}; return {k:{**j[v['like']],**v} if 'like' in v else v for k,v in j.items()}
SONGS=songs()
def part(name,notes,lap,laps=2.1):
    """Two laps in one take, so the tail of the first is already ringing when the second starts."""
    n=int(laps*lap*R)
    if name=='heartbeat':
        from heart import thump,LUB,DUB; y=np.zeros(n+R); hit={36:thump(**LUB),35:thump(**DUB)}
        for k in range(3):
            for t,_,note,_ in notes: j=round((t+k*lap)*R); h=hit[note]; y[j:j+len(h)]+=h[:max(0,len(y)-j)]
        return np.stack([y[:n]]*2,1)
    import shape; ev=[(t+k*lap,d,m,v) for k in range(3) for t,d,m,v in notes if t+k*lap<n/R]; return shape.play(shape.sound(name),ev,n/R).astype(float)
def loop(y,N,X=int(1.5*R)):
    """The second lap; its last 1.5 s melts into the moment before that lap began."""
    z=y[N:2*N].copy(); k=np.sin(np.linspace(0,np.pi/2,X))[:,None]**2; z[-X:]=z[-X:]*(1-k)+y[N-X:N]*k; return z
def read(f):
    on={}; out={}; T=0; m=mido.MidiFile(f)
    for x in m:
        T+=x.time
        if x.type in('note_on','note_off'):
            k=(x.channel,x.note)
            if k in on: t,v=on.pop(k); out.setdefault(x.channel,[]).append((t,max(.02,T-t),x.note,v))
            if x.type=='note_on' and x.velocity: on[k]=(T,x.velocity)
    for (c,n),(t,v) in on.items(): out.setdefault(c,[]).append((t,T-t,n,v))
    return out
def make(name,out,wet=True):
    s=SONGS[name]; N=round(s['lap']*R); mid=read(MIDI/s['midi']); dry={p:part(p,mid[int(c)],s['lap']) for c,p in s['sounds'].items()}; at=lambda z,l:z*db(l)/max(1e-9,z.std()); m=sum(at(loop(dry[p],N),l) for p,l in s['dry'].items())
    def pedal(i,x):
        f=W/f'{name}_{i}.wav'; mono=sum((lambda q:q/np.abs(q).max())(dry[p].mean(1)) for p in x['from']); wavfile.write(f,R,(mono/np.abs(mono).max()*.35).astype(np.float32)); ears=[]
        for e in 'LR':
            o=W/f'{name}_{i}{e}.wav'; subprocess.run([W/'rig/daisyrig','run',W/'bin'/x['pedal'],f,o,'--ctl',H/f"{x['knobs']}{e}.ctl"],check=True,capture_output=True); q=wavfile.read(o)[1]; ears.append(q if q.ndim==1 else q[:,0])
        z=loop(np.stack(ears,1).astype(float),N); z=sosfiltfilt(butter(2,x['lowcut'],'high',fs=R,output='sos'),np.vstack([z]*3),axis=0)[N:2*N]; z=at(z,x['level']); return z*(np.sin(np.pi*np.arange(N)/N)**2)[:,None] if x.get('swell') else z
    if wet:
        with ThreadPoolExecutor(2) as T: m=m+sum(T.map(lambda a:pedal(*a),enumerate(s['pedals'])))
    m*=db(s['level'])/m.std(); m=np.tanh(m/.9)*.9; m*=min(1,s.get('limit',.9)/np.abs(m).max()); out.mkdir(parents=True,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a',f"{s.get('kbps',112)}k",out/f'{name}.mp3'],input=np.vstack([m[-R:],m,m[:R]]).astype(np.float32).tobytes(),check=True)   # a second of overlap at each end, for the game's loop
    print(f'{name}: {len(m)/R:.2f}s, level {20*np.log10(m.std()):.1f} dB, peak {np.abs(m).max():.2f}, step at the loop {np.abs(m[0]-m[-1]).max():.4f} (ordinary {np.quantile(np.abs(np.diff(m,axis=0)),.999):.4f})',flush=True); return m
if __name__=='__main__':
    a=sys.argv[1:]; out=Path(a[a.index('--out')+1]) if '--out' in a else W/'music'
    if 'setup' in a: setup()
    for n in [x for x in a if x in SONGS]: make(n,out,'--dry' not in a)
    if not a: print(__doc__,'\nSongs:',', '.join(SONGS))
