from rec import rec; from patches import PATCH; from audition import seq; import numpy as np, mido
from concurrent.futures import ThreadPoolExecutor as T
F={'strings':'1_strings','glass':'2_glass_theme','counterpoint':'3_counterpoint','low':'4_low_foundation','musicbox':'5_music_box','ekg':'6_heart_monitor'}; T0=10000
def one(n):
    k,t=seq(PATCH[n]); assert t<T0-300,(n,t); s=0
    for m in mido.MidiFile(f'/home/claude/shrub/SHRUB_parts/{F[n]}.mid'):
        s+=m.time
        if m.type in('note_on','note_off'): on=m.type=='note_on' and m.velocity>0; k.append(f'{T0+round(s*1000)}:m{"90" if on else "80"}{m.note:02X}{m.velocity if on else 0:02X}')
    end=T0+152000; x,log=rec(k,end,f'/tmp/full_{n}.raw'); lag=len(x)-int(152*44100)      # the recording ends exactly at `end`
    np.save(f'full_{n}.npy',x[lag:].astype(np.float32)/32768); print(n,'recorded',round(len(x)/44100-end/1000,3),'peak',round(np.abs(x).max()/32768,2),[l for l in log.split('\n') if 'starved' in l or 'real time' in l][-2:],flush=True)
with T(2) as p: list(p.map(one,['strings','low','glass','musicbox','counterpoint','ekg']))
print('ALL DONE',flush=True)
