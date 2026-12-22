"""Plays the synth from Python. sound('strings') reads ../sounds/strings.txt; play(sound, notes, seconds) returns stereo audio."""
import ctypes as C, os, subprocess; import numpy as np; from pathlib import Path
D=Path(__file__).resolve().parent; B=Path(os.environ.get('MUSIC_BUILD',D/'build')); SO=B/'synth.so'; SR=48000
class Event(C.Structure): _fields_=[('t',C.c_float),('n',C.c_int32),('v',C.c_float)]
def load():
    src=[D/'synth.hpp',D/'host.cpp']
    if not SO.exists() or SO.stat().st_mtime<max(s.stat().st_mtime for s in src): B.mkdir(parents=True,exist_ok=True); subprocess.run(['g++','-O3','-ffast-math','-Wall','-Wextra','-std=c++17','-shared','-fPIC','-o',SO,D/'host.cpp'],check=True)
    l=C.CDLL(str(SO)); l.param_name.restype=C.c_char_p; l.param_default.restype=C.c_float; l.render.argtypes=[C.c_void_p,C.c_void_p,C.c_int,C.c_void_p,C.c_int,C.c_float]; return l
L=load(); NAMES=[L.param_name(i).decode() for i in range(L.param_count())]; DEFAULT={n:L.param_default(i) for i,n in enumerate(NAMES)}
WAVES=['sine','saw','square','triangle','hollow','vowel']
def sound(name,extra=None):
    """name = a sound in ../sounds, or the path of a .txt file. extra = settings changed for one song only."""
    s=dict(DEFAULT)
    f=Path(name) if str(name).endswith('.txt') else D.parent/'sounds'/f'{name}.txt'
    for line in f.read_text().splitlines()+[f'{k} {v}' for k,v in (extra or {}).items()]:
        w=line.split('#')[0].split()
        if w: assert w[0] in s,f'{name}.txt: no setting called {w[0]}'; s[w[0]]=WAVES.index(w[1]) if w[1] in WAVES else float(w[1])
    return s
def play(s,notes,seconds,sr=SR):
    """notes: (start, length, midi note, velocity 0-127)"""
    ev=sorted([(t,1,n,v/127) for t,_,n,v in notes]+[(t+d,0,n,0) for t,d,n,_ in notes]); e=(Event*len(ev))(*[(t,n,v) for t,_,n,v in ev]); p=np.array([s[n] for n in NAMES],np.float32); o=np.zeros((int(seconds*sr),2),np.float32)
    L.render(p.ctypes.data,e,len(ev),o.ctypes.data,len(o),sr); return o
