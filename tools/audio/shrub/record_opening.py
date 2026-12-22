"""Records the ROM's opening-screen MIDIs on SHRUB, one instrument at a time, with the title's approved sounds.
Run from the folder that holds rec.py, patches.py and audition.py. Writes opening/{screen}_{part}.npy (44.1 kHz, starts on the first beat)."""
from rec import rec; from patches import PATCH,C; from audition import seq; import numpy as np, mido, sys
from concurrent.futures import ThreadPoolExecutor as T
A='/home/claude/shapeof/reference/archive_2026-12-21/05_Audio/'
PATCH=dict(PATCH, pizz='EDIT e1:32 e3:17 EDIT e1:32 e0:2 e2:1 e3:7 '+C(c22=30,c25=0,c24=104,c27=0,c74=78,c71=6,c73=0,c75=46,c78=0,c72=40))   # music box, darker and shorter
S={'authorization':('01_Observer_Authorization.mid',{0:'strings',1:'counterpoint',2:'musicbox',3:'low'}),
   'selection':('02_Patient_Selection.mid',{0:'strings',1:'counterpoint',2:'musicbox',3:'low'}),
   'room':('03_Protected_Difference_Overworld.mid',{0:'pizz',1:'counterpoint',2:'glass',3:'low'}),
   'keypad':('Keypad_Frenetic_Inversion.mid',{0:'pizz',1:'musicbox',2:'glass',3:'low'})}
T0=10000
def one(j):
    s,c,n=j; k,t=seq(PATCH[n]); assert t<T0-300; now=0; mid=mido.MidiFile(A+S[s][0])
    for m in mid:
        now+=m.time
        if m.type in('note_on','note_off') and m.channel==c: on=m.type=='note_on' and m.velocity>0; k.append(f'{T0+round(now*1000)}:m{"90" if on else "80"}{m.note:02X}{m.velocity if on else 0:02X}')
    L=round(mid.length*1000)+7000; x,log=rec(k,T0+L,f'/tmp/op_{s}_{n}.raw'); x=x[len(x)-int(L/1000*44100):]
    np.save(f'opening/{s}_{n}.npy',x.astype(np.float32)/32768); print(s,n,'seconds',round(len(x)/44100,2),'peak',round(np.abs(x).max()/32768,2),[l for l in log.split('\n') if 'starved' in l][-1:],flush=True)
if __name__=='__main__':
    with T(2) as p: list(p.map(one,[(s,c,n) for s,(f,d) in S.items() if s in (sys.argv[1:] or S) for c,n in d.items()]))
    print('ALL DONE',flush=True)
