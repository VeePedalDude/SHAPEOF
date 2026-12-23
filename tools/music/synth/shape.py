"""Plays the synth from Python. sound('strings') reads ../sounds/strings.txt; play(sound, notes, seconds) returns stereo audio."""
import ctypes as C, os, subprocess; import numpy as np; from pathlib import Path
D=Path(__file__).resolve().parent; B=Path(os.environ.get('MUSIC_BUILD',D/'build')); SO=B/'synth.so'; SR=48000
class Event(C.Structure): _fields_=[('t',C.c_float),('n',C.c_int32),('v',C.c_float)]
def load():
    src=[D/'synth.hpp',D/'host.cpp']
    if not SO.exists() or SO.stat().st_mtime<max(s.stat().st_mtime for s in src): B.mkdir(parents=True,exist_ok=True); subprocess.run(['g++','-O3','-ffast-math','-Wall','-Wextra','-std=c++17','-shared','-fPIC','-o',SO,D/'host.cpp'],check=True)
    l=C.CDLL(str(SO)); l.param_name.restype=C.c_char_p; l.param_default.restype=C.c_float; l.render.argtypes=[C.c_void_p,C.c_void_p,C.c_int,C.c_void_p,C.c_int,C.c_float]; return l
L=load(); NAMES=[L.param_name(i).decode() for i in range(L.param_count())]; DEFAULT={n:L.param_default(i) for i,n in enumerate(NAMES)}
AMP=dict(amp_drive=0,amp_tight=90,amp_mid=0,amp_bias=.12,amp_top=5200,amp_low=0,amp_double=0,amp_mix=1)          # see amp() below
WAVES=['sine','saw','square','triangle','hollow','vowel']
def sound(name,extra=None):
    """name = a sound in ../sounds, or the path of a .txt file. extra = settings changed for one song only."""
    s={**DEFAULT,**AMP}
    f=Path(name) if str(name).endswith('.txt') else D.parent/'sounds'/f'{name}.txt'
    for line in f.read_text().splitlines()+[f'{k} {v}' for k,v in (extra or {}).items()]:
        w=line.split('#')[0].split()
        if w: assert w[0] in s,f'{name}.txt: no setting called {w[0]}'; s[w[0]]=WAVES.index(w[1]) if w[1] in WAVES else float(w[1])
    return s
def amp(x,s,sr=SR):
    """A guitar amp and its cabinet, for sounds that set amp_drive. Settings:
    amp_drive  how hard it is pushed: 2 warm, 6 crunch, 20 metal     amp_tight  low notes cut before the drive, Hz: higher = tighter
    amp_mid    dB at 750 Hz before the drive (negative = scooped)    amp_bias   unevenness: more = more growl
    amp_top    where the speaker stops, Hz                           amp_low    dB of cabinet thump around 110 Hz
    amp_double two takes, one on each side                           amp_mix    1 = all amp, 0 = none"""
    from scipy.signal import butter, sosfilt, resample_poly; q=lambda y,f,k,n=2:sosfilt(butter(n,f,k,fs=sr,output='sos'),y,axis=0).astype(np.float32); x=x.astype(np.float32); out=np.empty_like(x); r=np.sqrt((x**2).mean())*4+1e-9
    y=q(x/r,s['amp_tight'],'high'); y=y+(10**(s['amp_mid']/20)-1)*q(y,[420,1300],'band',1); C=8*sr; e=512; g=s['amp_drive']; b=s['amp_bias']
    for i in range(0,len(y),C):                          # two stages, like a real one, at four times the rate so nothing folds back
        o=max(0,i-e); u=resample_poly(y[o:i+C+e],4,1,axis=0); u=np.tanh(u*g*.6+b)-np.tanh(b); u=np.tanh(u*(1+g*.22)-b*.5)+np.tanh(b*.5); out[i:i+C]=resample_poly(u,1,4,axis=0)[i-o:i-o+min(C,len(y)-i)]
    y=q(out,70,'high'); y=q(y,s['amp_top'],'low',4); y=y-.35*q(y,[380,560],'band',1)+.45*q(y,[2100,3400],'band',1)+(10**(s['amp_low']/20)-1)*q(y,[85,150],'band',1); return y*r*.5*s['amp_mix']+x*(1-s['amp_mix'])
def play(s,notes,seconds,sr=SR):
    if s.get('amp_double') and s.get('amp_drive'):       # played twice, never quite the same, left and right
        g=np.random.default_rng(3); a,b=({**s,'amp_double':0,'detune':s['detune']*k,'cutoff':s['cutoff']*c} for k,c in((1,1),(1.25,.93))); lap={}
        def late(n): return [(t+lap.setdefault((round(t%1e4,3),m),abs(g.normal(0,.0045))),d,m,max(1,v*(1+g.normal(0,.04)))) for t,d,m,v in n]
        A,B=play(a,notes,seconds,sr).mean(1),play(b,late(notes),seconds,sr).mean(1); w=s['amp_double']; return np.stack([A*(.5+w/2)+B*(.5-w/2),B*(.5+w/2)+A*(.5-w/2)],1).astype(np.float32)
    o=raw(s,notes,seconds,sr); return amp(o,s,sr) if s.get('amp_drive') else o
def raw(s,notes,seconds,sr=SR):
    """notes: (start, length, midi note, velocity 0-127)"""
    ev=sorted([(t,1,n,v/127) for t,_,n,v in notes]+[(t+d,0,n,0) for t,d,n,_ in notes]); e=(Event*len(ev))(*[(t,n,v) for t,_,n,v in ev]); p=np.array([s[n] for n in NAMES],np.float32); o=np.zeros((int(seconds*sr),2),np.float32)
    L.render(p.ctypes.data,e,len(ev),o.ctypes.data,len(o),sr); return o
