#!/usr/bin/env python3
"""MIDI in, finished looping music out.   make_music.py setup | SONG [SONG...] [--out FOLDER] [--dry] [--plain]
--dry skips the pedals, --plain skips the finishing stage.
Songs and mixes are in songs.json, sounds in ../synth/sounds, pedal knobs in the .ctl files here. Everything it needs is this repo,
KC's two public repos at the exact versions below, and: python3 with numpy scipy mido, g++, ffmpeg."""
import hashlib, json, subprocess, sys; import numpy as np, mido; from pathlib import Path; from concurrent.futures import ThreadPoolExecutor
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
    for p in sorted({q for s in SONGS.values() for x in s['pedals'] for q in [x['pedal'],*(t[0] for t in x.get('then',[]))]}|{'Grandfather'}):
        ino=next((W/'completedfx').rglob(p+'.ino')); subprocess.run([W/'rig/daisyrig','build',ino.parent,'-o',W/'bin'/p],check=True); print('built',p)
def songs():
    j={k:v for k,v in json.loads((H/'songs.json').read_text()).items() if k[0]!='_'}; return {k:{**j[v['like']],**v} if 'like' in v else v for k,v in j.items()}
SONGS=songs()
def part(name,notes,lap,laps=2.1,human=0,heart={}):
    """Two laps in one take, so the tail of the first is already ringing when the second starts."""
    n=int(laps*lap*R)
    if name=='heartbeat':
        from heart import thump,LUB,DUB; y=np.zeros(n+R); L,F,K,D=(heart.get(k,v) for k,v in (('longer',1),('tick',1),('pitch',1),('warm',0))); warm=lambda h,c:h if not D else np.tanh(h/c['level']*D)/np.tanh(D)*c['level']; hit={n:warm(thump(**{**c,'hold':c['hold']*L,'fade':c['fade']*L,'tick':c['tick']*F,'mid':c['mid']*K,'end':c['end']*K}),c) for n,c in ((36,LUB),(35,DUB))}
        for k in range(3):
            for t,_,note,_ in notes: j=round((t+k*lap)*R); h=hit[note]; y[j:j+len(h)]+=h[:max(0,len(y)-j)]
        return np.stack([y[:n]]*2,1).astype(np.float32)
    import shape; g=np.random.default_rng(sum(map(ord,name))); loose=[(max(0,t+human*min(.02,abs(g.normal(0,.007)))),d,m,max(1,min(127,v*(1+human*g.normal(0,.09))))) for t,d,m,v in notes]     # a touch late, a touch uneven, the same every lap
    ev=[(t+k*lap,d,m,v) for k in range(3) for t,d,m,v in loose if t+k*lap<n/R]; return shape.play(shape.sound(name),ev,n/R)
def loop(y,N,X=int(1.5*R)):
    """The second lap; its last 1.5 s melts into the moment before that lap began."""
    z=y[N:2*N].astype(np.float32); k=np.sin(np.linspace(0,np.pi/2,X))[:,None].astype(np.float32)**2; z[-X:]=z[-X:]*(1-k)+y[N-X:N]*k; return z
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
def make(name,out,wet=True,fin=True):
    s=SONGS[name]; N=round(s['lap']*R); mid=read(MIDI/s['midi']); dry={p:part(p,mid[int(c)],s['lap'],human=0 if '--plain' in sys.argv else s.get('human',1),heart=s.get('heartbeat',{})) for c,p in s['sounds'].items()}; at=lambda z,l:z*np.float32(db(l)/max(1e-9,z.std(dtype=float))); d={p:at(loop(dry[p],N),l) for p,l in s['dry'].items()}; heart=d.pop('heartbeat',None); m=sum(d.values())
    def stomp(x,pedal,ctl):
        """One mono pass through one of KC's pedals. Remembered, so changing the mix doesn't mean waiting for every pedal again."""
        x=(x/np.abs(x).max()*.35).astype(np.float32); b=W/'bin'/pedal; c=H/f'{ctl}.ctl'; k=hashlib.sha256(x.tobytes()+b.read_bytes()+c.read_bytes()).hexdigest()[:20]; (W/'cache').mkdir(exist_ok=True); f,o=W/'cache'/f'{k}_in.wav',W/'cache'/f'{k}.wav'
        if not o.exists(): wavfile.write(f,R,x); subprocess.run([W/'rig/daisyrig','run',b,f,W/'cache'/f'{k}_part.wav','--ctl',c],check=True,capture_output=True); (W/'cache'/f'{k}_part.wav').rename(o); f.unlink()
        q=wavfile.read(o)[1]; return (q if q.ndim==1 else q[:,0]).astype(float)
    def pedal(x):
        mono=sum((lambda q:q/np.abs(q).max())(dry[p].mean(1,dtype=float)) for p in x['from']); ears=[]
        for e in 'LR':
            q=mono
            for name_,knobs in [(x['pedal'],x['knobs']),*x.get('then',[])]: q=stomp(q,name_,knobs+e)
            ears.append(q)
        z=loop(np.stack(ears,1),N); E=2*R; z=sosfiltfilt(butter(2,x['lowcut'],'high',fs=R,output='sos'),np.vstack([z[-E:],z,z[:E]]),axis=0)[E:E+N].astype(np.float32); z=at(z,x['level']); return z*(np.sin(np.pi*np.arange(N)/N)**2)[:,None].astype(np.float32) if x.get('swell') else z
    if wet:
        with ThreadPoolExecutor(2) as T: 
            for z in T.map(pedal,s['pedals']): m+=z
    if wet and fin and s.get('room',-15):                        # everything shares one small room: KC's Grandfather
        q=m.mean(1,dtype=float)+(0 if heart is None else heart.mean(1,dtype=float)*.5); q=np.concatenate([q,q,q[:R]]); z=loop(np.stack([stomp(q,'Grandfather','room'+e) for e in 'LR'],1),N); E=2*R; z=sosfiltfilt(butter(2,140,'high',fs=R,output='sos'),np.vstack([z[-E:],z,z[:E]]),axis=0)[E:E+N].astype(np.float32); m+=at(z,20*np.log10(m.std())+s.get('room',-15))
    if heart is not None:
        from finish import beat,DEFAULT; m=m*(1-(s.get('finish',{}).get('duck',DEFAULT['duck']) if fin else 0)*beat(heart.mean(1)))[:,None]+heart
    low=d.get('low'); dry.clear(); d.clear()
    k=db(s['level'])/m.std(); m=np.tanh(m*k/.9)*.9; c=min(1,s.get('limit',.9)/np.abs(m).max()); m*=c
    if fin:
        from finish import finish; m=finish(m,s.get('finish'),[(q.mean(1)*k*c,g) for q,g in ((heart,8.0),(low,1.1)) if q is not None])
    out.mkdir(parents=True,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a',f"{s.get('kbps',112)}k",out/f'{name}.mp3'],input=np.vstack([m[-R:],m,m[:R]]).astype(np.float32).tobytes(),check=True)   # a second of overlap at each end, for the game's loop
    print(f'{name}: {len(m)/R:.2f}s, level {20*np.log10(m.std()):.1f} dB, peak {np.abs(m).max():.2f}, step at the loop {np.abs(m[0]-m[-1]).max():.4f} (ordinary {np.quantile(np.abs(np.diff(m,axis=0)),.999):.4f})',flush=True); return m
if __name__=='__main__':
    a=sys.argv[1:]; out=Path(a[a.index('--out')+1]) if '--out' in a else W/'music'
    if 'setup' in a: setup()
    for n in [x for x in a if x in SONGS]: make(n,out,'--dry' not in a,'--plain' not in a)
    if not a: print(__doc__,'\nSongs:',', '.join(SONGS))
