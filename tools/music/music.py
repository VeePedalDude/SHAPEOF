#!/usr/bin/env python3
"""KC's music rig: MIDI in, finished track out. Our synth -> his CompletedFX pedals -> one shared room -> the finishing stage.

  music.py new SONG.mid [--once]        pick sounds, levels and pedals for every part; writes SONG.json next to it
  music.py make SONG.json [NAME...]     render it (NAME = which song, when the file holds several)
        --out FOLDER   where the WAV and MP3 go (default: next to the JSON)
        --set bass=7   try a finishing setting without editing the file; repeat for more
        --dry          skip the pedals      --plain   skip the finishing stage and the loose playing
  music.py check FILE [FILE...]         measure: loudness, bass, what a phone keeps, width, loop join
  music.py compare OLD NEW [--at 40]    16 s of each, back to back and equally loud, as "Old then new.mp3"
  music.py list                         every sound, pedal, knob setting and finishing setting

--once = a song with an ending. Without it, the song loops: the WAV repeats with no gap."""
import hashlib, json, os, threading, shutil, subprocess, sys; import numpy as np, mido; from pathlib import Path; from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfiltfilt; from scipy.io import wavfile
H=Path(__file__).resolve().parent; W=Path(os.environ.setdefault('MUSIC_BUILD',str(Path.home()/'.cache/kc-music-rig'))); sys.path[:0]=[str(H),str(H/'synth')]
REPOS={'completedfx':('https://github.com/VeePedalDude/CompletedFX','e2677cf'),'rig':('https://github.com/VeePedalDude/EARTHLING-','a1e6564')}   # the exact versions the mixes were made with
R=48000; TAIL=8; db=lambda v:10**(v/20)

# ---------- the pedals ----------
def fetch(n):
    """KC's repos: the copy packed with this tool if there is one, otherwise from his GitHub."""
    url,ver=REPOS[n]; d=W/f'{n}-{ver}'
    if d.exists(): return d
    W.mkdir(parents=True,exist_ok=True); t=W/f'{n}-{ver}.part'; shutil.rmtree(t,ignore_errors=True)
    if (H/'bundled'/n).exists():
        shutil.copytree(H/'bundled'/n,t); lib=t/'DaisyDuino.json'
        if lib.exists():                                         # the library's 187 small files travel as one; put them back
            for p,text in json.loads(lib.read_text()).items(): q=t/'third_party/DaisyDuino'/p; q.parent.mkdir(parents=True,exist_ok=True); q.write_text(text)
    else: subprocess.run(['git','clone','-q',url,t],check=True); subprocess.run(['git','-C',t,'checkout','-q',ver],check=True)
    t.rename(d); return d
def pedals(): return {p.stem:p.parent for p in sorted(fetch('completedfx').rglob('*.ino'))}
def daisyrig(*a): return subprocess.run([sys.executable,fetch('rig')/'daisyrig',*a],check=True,capture_output=True)
def build(name):
    b=W/'bin'/f"{name}-{REPOS['completedfx'][1]}"
    if not b.exists():
        p=pedals(); assert name in p,f"No pedal called {name}. There is: {', '.join(p)}"; b.parent.mkdir(exist_ok=True); print(f'building {name}',flush=True)
        t=b.with_suffix('.part'); daisyrig('build',p[name],'-o',t); t.rename(b)
    return b
GUARD=threading.Lock(); BUSY={}
def stomp(x,pedal,knobs):
    """One mono pass through one pedal. Remembered, so changing the mix doesn't mean waiting for every pedal again."""
    x=(x/max(1e-9,np.abs(x).max())*.35).astype(np.float32); b=build(pedal); C=W/'cache'; C.mkdir(exist_ok=True); k=hashlib.sha256(x.tobytes()+b.name.encode()+knobs.read_bytes()).hexdigest()[:20]; o=C/f'{k}.wav'
    with GUARD: turn=BUSY.setdefault(k,threading.Lock())
    with turn:                                               # two parts of a song may want the same pass at once: the second waits, then reuses it
        if o.exists(): o.touch()
        else: f=C/f'{k}_in.wav'; wavfile.write(f,R,x); daisyrig('run',b,f,C/f'{k}_part.wav','--ctl',knobs); (C/f'{k}_part.wav').rename(o); f.unlink()
    q=wavfile.read(o)[1]; return (q if q.ndim==1 else q[:,0]).astype(float)
def tidy(keep=3e9):
    """The remembered pedal passes are big: only the newest 3 GB stay."""
    s=0
    for f in sorted((W/'cache').glob('*.wav'),key=lambda f:-f.stat().st_mtime):
        s+=f.stat().st_size
        if s>keep: f.unlink()

# ---------- the notes ----------
def read(f):
    """Notes by MIDI channel ('0' to '15') and by track ('t1', 't2'...), as (start, length, note, velocity) in seconds."""
    m=mido.MidiFile(f); every=[]
    for i,t in enumerate(m.tracks):
        k=0
        for x in t: k+=x.time; every.append((k,i,x))
    every.sort(key=lambda e:e[0]); on={}; out={}; info={}; T=last=0; tempo=500000; sig=(4,4)
    for k,i,x in every:
        T+=mido.tick2second(k-last,m.ticks_per_beat,tempo); last=k
        if x.type=='set_tempo': tempo=x.tempo
        elif x.type=='time_signature': sig=(x.numerator,x.denominator)
        elif x.type=='program_change': info[f'prog{x.channel}']=x.program
        elif x.type=='track_name': info[f'name{i}']=x.name
        elif x.type in('note_on','note_off'):
            key=(i,x.channel,x.note)
            if key in on:
                t,v,_=on.pop(key); n=(t,max(.02,T-t),x.note,v); info['end']=k; info['end_s']=T
                for c in (str(x.channel),f't{i}'): out.setdefault(c,[]).append(n)
                info.setdefault('tracks',{}).setdefault(x.channel,set()).add(i)
            if x.type=='note_on' and x.velocity: on[key]=(T,x.velocity,k)
    for (i,c,n),(t,v,_) in on.items():
        for q in (str(c),f't{i}'): out.setdefault(q,[]).append((t,max(.02,T-t),n,v))
        info.setdefault('tracks',{}).setdefault(c,set()).add(i); info['end']=last; info['end_s']=T
    bar=m.ticks_per_beat*4*sig[0]/sig[1]; info['lap']=info.get('end_s',0)+mido.tick2second(int(max(1,np.ceil(info.get('end',0)/bar-.02))*bar)-info.get('end',0),m.ticks_per_beat,tempo); return out,info
def part(name,sound,notes,lap,laps,times,human,heart,extra,folder,kit=None):
    """Two laps in one take when it loops, so the tail of the first is already ringing when the second starts."""
    n=int(laps*lap*R)
    if sound=='drums':                                       # the drum machine: the whole kit in stereo, and the kick alone for the mix to lean on
        import drums; y,k=drums.play([(t+q*lap,d,m,v) for q in range(times) for t,d,m,v in notes if t+q*lap<n/R],n/R,(kit or {}).get('kit','metal'),folder,lap); return np.concatenate([y,k[:,None]],1)
    if sound=='heartbeat':
        from heart import thump,LUB,DUB; y=np.zeros(n+R); L,F,K,D=(heart.get(k,v) for k,v in (('longer',1),('tick',1),('pitch',1),('warm',0))); warm=lambda h,c:h if not D else np.tanh(h/c['level']*D)/np.tanh(D)*c['level']; hit={q:warm(thump(**{**c,'hold':c['hold']*L,'fade':c['fade']*L,'tick':c['tick']*F,'mid':c['mid']*K,'end':c['end']*K}),c) for q,c in ((36,LUB),(35,DUB))}
        for k in range(times):
            for t,_,note,_ in notes:
                j=round((t+k*lap)*R); h=hit.get(note)
                if h is not None and j<len(y): y[j:j+len(h)]+=h[:max(0,len(y)-j)]
        return np.stack([y[:n]]*2,1).astype(np.float32)
    import shape; g=np.random.default_rng(sum(map(ord,name))); loose=[(max(0,t+human*min(.02,abs(g.normal(0,.007)))),d,m,max(1,min(127,v*(1+human*g.normal(0,.09))))) for t,d,m,v in notes]     # a touch late, a touch uneven, the same every lap
    own=folder/f'{sound}.txt'; return shape.play(shape.sound(own if own.exists() else sound,extra),[(t+k*lap,d,m,v) for k in range(times) for t,d,m,v in loose if t+k*lap<n/R],n/R)

# ---------- the mix ----------
def songs(f):
    j={k:v for k,v in json.loads(Path(f).read_text()).items() if k[0]!='_'}
    if 'midi' in j: return {Path(f).stem:j}
    return {k:{**j[v['like']],**v} if 'like' in v else v for k,v in j.items()}
def make(name,s,folder,out,wet=True,fin=True,tweak=None):
    loops=s.get('loop',True); lap=s['lap'] if loops else s['lap']+TAIL; laps,times=(2.1,3) if loops else (1,1); N=round(lap*R); mid,_=read(folder/s['midi']); X=int(1.5*R)
    if s.get('stretch'): mid={c:[(a*s['stretch'],b*s['stretch'],*q) for a,b,*q in v] for c,v in mid.items()}          # the same notes, slower (above 1) or faster
    def turn(y):
        """The second lap; its last 1.5 s melts into the moment before that lap began. A song that ends just fades its tail."""
        if not loops: z=np.zeros((N,2),np.float32); z[:min(N,len(y))]=y[:N]; z[-4*R:]*=np.cos(np.linspace(0,np.pi/2,4*R))[:,None].astype(np.float32)**2; return z
        z=y[N:2*N].astype(np.float32); k=np.sin(np.linspace(0,np.pi/2,X))[:,None].astype(np.float32)**2; z[-X:]=z[-X:]*(1-k)+y[N-X:N]*k; return z
    missing=[c for c in s['sounds'] if c not in mid]; assert not missing,f"{s['midi']} has no notes on {missing}. It has: {sorted(mid)}"
    dry={p:part(p,p.split('#')[0],mid[c],lap,laps,times,0 if not fin else s.get('human',1),s.get('heartbeat',{}),s.get('tune',{}).get(p),folder,s.get('drums')) for c,p in s['sounds'].items()}
    for p,v in s.get('pan',{}).items(): dry[p]=dry[p]*np.float32([np.sqrt(1-v),np.sqrt(1+v)])          # -1 left, 1 right
    kick=None
    if 'drums' in dry: z=dry.pop('drums'); kick=z[:,2]; dry['drums']=z[:,:2]
    at=lambda z,l:z*np.float32(db(l)/max(1e-9,z.std(dtype=float))); d={p:at(turn(dry[p]),l) for p,l in s['dry'].items()}; heart=d.pop('heartbeat',None); kit=d.pop('drums',None); m=sum(d.values(),np.zeros((N,2),np.float32))
    if kit is not None: q=turn(np.stack([kick]*2,1))[:,0]; kick=q*np.float32(db(s['dry']['drums'])/max(1e-9,turn(dry['drums']).std(dtype=float)))
    def knobs(k): f=folder/f'{k}.ctl'; return f if f.exists() else H/'knobs'/f'{k}.ctl'
    def around(z,cut):
        E=2*R; return sosfiltfilt(butter(2,cut,'high',fs=R,output='sos'),np.vstack([z[-E:],z,z[:E]]),axis=0)[E:E+N].astype(np.float32)
    def pedal(x):
        mono=sum((lambda q:q/max(1e-9,np.abs(q).max()))(dry[p].mean(1,dtype=float)) for p in x['from']); ears=[]
        for e in 'LR':
            q=mono
            for p,k in [(x['pedal'],x['knobs']),*x.get('then',[])]: q=stomp(q,p,knobs(k+e))
            ears.append(q)
        z=at(around(turn(np.stack(ears,1)),x['lowcut']),x['level']); return z*(np.sin(np.pi*np.arange(N)/N)**2)[:,None].astype(np.float32) if x.get('swell') else z
    if wet:
        fetch('rig'); fetch('completedfx')
        for p in {q for x in s['pedals'] for q in [x['pedal'],*(t[0] for t in x.get('then',[]))]}|{'Grandfather'}: build(p)
        with ThreadPoolExecutor(2) as T:
            for z in T.map(pedal,s['pedals']): m+=z
    if wet and fin and s.get('room',-15):                        # everything shares one small room: KC's Grandfather
        q=m.mean(1,dtype=float)+(0 if heart is None else heart.mean(1,dtype=float)*.5)+(0 if kit is None else kit.mean(1,dtype=float)*.35); q=np.concatenate([q,q,q[:R]]) if loops else q
        z=around(turn(np.stack([stomp(q,'Grandfather',knobs('room'+e)) for e in 'LR'],1)),140); m+=at(z,20*np.log10(m.std())+s.get('room',-15))
    opt={**s.get('finish',{}),**(tweak or {})}
    if heart is not None:
        from finish import beat,DEFAULT; m=m*(1-(opt.get('duck',DEFAULT['duck']) if fin else 0)*beat(heart.mean(1)))[:,None]+heart
    if kit is not None:                                      # everything makes room for the kick, and the drums stay on top
        from finish import beat,DEFAULT; m=m*(1-(opt.get('duck',DEFAULT['duck']) if fin else 0)*beat(kick))[:,None]+kit
    low=[d[p] for p in d if p.split('#')[0] in('low','pickbass','subbass')]; dry.clear(); d.clear()
    k=db(s.get('level',-20))/m.std(); m=np.tanh(m*k/.9)*.9; c=min(1,s.get('limit',.9)/np.abs(m).max()); m*=c
    if fin:
        from finish import finish; m=finish(m,opt,([] if heart is None else [(heart.mean(1)*k*c,8.0)])+([] if kit is None else [(kick*k*c,2.0)])+[(q.mean(1)*k*c,1.1) for q in low])
    out.mkdir(parents=True,exist_ok=True); o=round(s.get('overlap',0)*R)    # overlap = extra seconds repeated at each end, for a player that crossfades the loop itself
    x=np.vstack([m[-o:],m,m[:o]]) if o else m; raw=x.astype(np.float32).tobytes(); F=['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-']
    subprocess.run([*F,'-b:a',f"{s.get('kbps',256)}k",out/f'{name}.mp3'],input=raw,check=True)
    if not o: subprocess.run([*F,'-c:a','pcm_s24le',out/f'{name}.wav'],input=raw,check=True)
    print(f'{name}: {len(m)/R:.2f}s, level {20*np.log10(m.std()):.1f} dB, peak {np.abs(m).max():.2f}'+(f', step at the loop {np.abs(m[0]-m[-1]).max():.4f} (ordinary {np.quantile(np.abs(np.diff(m,axis=0)),.999):.4f})' if loops else ''),flush=True); tidy(); return m

# ---------- a first cast for a new MIDI file ----------
VOICE={'strings':('Tesseract','tesseract',-25.5,120,-31),'glass':('Tesseract','tesseract',-32,200,-33),'counterpoint':('GhostDoppler','doppler',-28.5,150,-28),'musicbox':('GhostDoppler','doppler',-32,200,-31),
       'pizz':('PS1VoidReverb','ps1',-32,160,-28),'low':('Menger','menger',-30,45,-27)}    # sound: pedal, knobs, pedal level, low cut, dry level. From the mixes KC has approved
def new(f,once):
    mid,info=read(f); assert mid,'No notes in that file.'; tr=info.get('tracks',{}); seen={}; keys=[]
    for c,t in sorted(tr.items()): keys+=[(str(c),c,None)] if len(t)==1 or c==9 else [(f't{i}',c,i) for i in sorted(t)]     # several parts sharing a channel are told apart by track
    st={}; notices=[]
    for key,c,i in keys:
        n=mid[key]
        if c==9: st[key]=None; continue
        long=sum(d for _,d,_,_ in n); g=np.zeros(int(info['end_s']*20)+2); [g.__setitem__(slice(int(t*20),int((t+d)*20)+1),g[int(t*20):int((t+d)*20)+1]+1) for t,d,_,_ in n]
        st[key]=dict(pitch=np.mean([q[2] for q in n]),length=long/len(n),chords=g[g>0].mean() if (g>0).any() else 1,busy=(g>0).mean(),n=len(n),prog=info.get(f'prog{c}'))
    real={k:v for k,v in st.items() if v}; bass=min(real,key=lambda k:real[k]['pitch']) if real else None
    if bass and real[bass]['pitch']>=52: bass=None
    single=[k for k in real if k!=bass and real[k]['chords']<1.6]; tune=max(single,key=lambda k:real[k]['pitch']*(.5+min(1,real[k]['busy']))) if single else None
    s={'midi':os.path.relpath(f,Path(f).parent),'lap':round(info['lap'],6),'loop':not once,'level':-20,'sounds':{},'dry':{},'pedals':[]}; by={}
    for k,v in st.items():
        if v is None:
            if all(n[2] in(35,36) for n in mid[k]): s['sounds'][k]='heartbeat'; s['dry']['heartbeat']=-30.4; s['heartbeat']={'longer':1.7,'tick':.5,'pitch':1.12,'warm':1.2}
            else: s['sounds'][k]='drums'; s['dry']['drums']=-25; s['drums']={'kit':'metal'}; print(f"  {k:>4} {len(mid[k]):5} drum notes -> the drum machine, kit metal")
            continue
        w='low' if k==bass or (v['prog'] is not None and 32<=v['prog']<40) else 'strings' if v['chords']>=1.6 and v['length']>.6 else ('counterpoint' if v['length']>.3 else 'musicbox') if k==tune else ('musicbox' if v['pitch']>=76 else 'pizz') if v['length']<.3 else 'glass'
        seen[w]=seen.get(w,0)+1; p=w if seen[w]==1 else f'{w}#{seen[w]}'; s['sounds'][k]=p; quiet=max(-9,min(0,10*np.log10(max(.03,v['busy'])/.7)))   # a part that plays rarely would come out far too loud otherwise
        ped,kn,lv,cut,dl=VOICE[w]; s['dry'][p]=round(dl+quiet,1); by.setdefault((ped,kn,cut),[]).append((p,lv+quiet))
        if k==tune: s['melody']=p; s['_mel']=lv+quiet
        print(f"  {k:>4} {info.get('name'+str(int(k[1:]) if k[0]=='t' else min(tr[int(k)])),'')[:22]:22} {v['n']:5} notes, middle {v['pitch']:.0f} -> {p}"+('  (main melody)' if k==tune else ''))
    for (ped,kn,cut),ps in by.items(): s['pedals'].append({'pedal':ped,'knobs':kn,'from':[p for p,_ in ps],'level':round(max(l for _,l in ps),1),'lowcut':cut})
    if tune: s['pedals'].append({'pedal':'NESGrainShimmer','knobs':'grain','from':[s['melody']],'then':[['GhostDoppler','doppler']],'level':round(max(-34,s['_mel']-1),1),'lowcut':170,'note':'grain octaves on the main melody'})
    s.pop('_mel',None); s.pop('melody',None); s['finish']={}; o=Path(f).with_suffix('.json'); assert not o.exists(),f'{o} is already there. Move it first, or use it.'
    text=json.dumps(s,indent=1); import re; text=re.sub(r'\[\s+([^\[\]{}]*?)\s+\]',lambda q:'['+re.sub(r'\s+',' ',q[1])+']',text); o.write_text(text); print(f"wrote {o}: {s['lap']:.2f} s, {'plays once' if once else 'loops'}"); [print('NOTE:',n) for n in notices]
def main(a):
    def take(flag,n=1):
        v=[]
        while flag in a: i=a.index(flag); v.append(a[i+1] if n else True); del a[i:i+1+n]
        return v
    out,sets,once,dry,plain,when=take('--out'),take('--set'),take('--once',0),take('--dry',0),take('--plain',0),take('--at')
    if not a: print(__doc__); return
    what,*a=a
    if what=='new':
        for f in a: new(Path(f).resolve(),bool(once))
    elif what=='make':
        from finish import DEFAULT; f=Path(a[0]).resolve(); S=songs(f); tw={k:float(v) for k,v in (q.split('=') for q in sets)}; bad=[k for k in tw if k not in DEFAULT]; assert not bad,f'No finishing setting called {bad}. There is: {list(DEFAULT)}'
        for n in a[1:] or S: assert n in S,f'No song {n}. There is: {list(S)}'; make(n,S[n],f.parent,Path(out[0]) if out else f.parent,not dry,not plain,tw)
    elif what in('check','compare'): import check; check.check(a) if what=='check' else check.compare(a[0],a[1],float(when[0]) if when else None,Path(out[0]) if out else Path('.'))
    elif what=='list':
        print('Sounds: ',', '.join(sorted(p.stem for p in (H/'sounds').glob('*.txt'))),', heartbeat (kicks only), drums',sep=''); print('Drum kits:',', '.join(sorted(p.stem for p in (H/'kits').glob('*.txt')))); print('Knob settings:',', '.join(sorted({p.stem[:-1] for p in (H/'knobs').glob('*.ctl')}))); print('Pedals:',', '.join(pedals())); s=(H/'finish.py').read_text(); print('Finishing settings:\n'+s[s.index('DEFAULT=dict(')+14:s.index('\nlo=')])
    else: print(__doc__); sys.exit(2)
if __name__=='__main__': main(sys.argv[1:])
