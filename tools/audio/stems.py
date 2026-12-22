import mido, numpy as np, tinysoundfont as t, sys
from scipy.io import wavfile
M='/home/claude/shapeof/reference/archive_2026-12-21/05_Audio/The_Shape_Intro_Music_Box_Heartbeat.mid'
SF='/usr/share/sounds/sf2/TimGM6mb.sf2'; R=48000; LAP=144.0
names={0:'strings',1:'glass',2:'counterpoint',3:'low',4:'musicbox',5:'ekg',9:'heart'}
ev=[]; T=0
for m in mido.MidiFile(M):
    T+=m.time
    if not m.is_meta and hasattr(m,'channel'): ev.append((T,m))
def render(ch,laps=2.03):
    s=t.Synth(samplerate=R,gain=0); f=s.sfload(SF); s.program_select(ch,f,128 if ch==9 else 0,0)

    allv=sorted(((k*LAP+a,i,m) for k in range(3) for i,(a,m) in enumerate(ev) if m.channel==ch),key=lambda x:x[:2]); out=[]; pos=0; N=int(laps*LAP*R)
    for a,_,m in allv:
        n=min(int(a*R),N)
        if n>pos: out.append(np.frombuffer(s.generate(n-pos),np.float32).reshape(-1,2).copy()); pos=n
        if pos>=N: break
        if m.type=='program_change' and ch!=9: s.program_change(ch,m.program)
        elif m.type=='note_on' and m.velocity: s.noteon(ch,m.note,m.velocity)
        elif m.type in('note_off','note_on'): s.noteoff(ch,m.note)
        elif m.type=='control_change': s.control_change(ch,m.control,m.value)
    if pos<N: out.append(np.frombuffer(s.generate(N-pos),np.float32).reshape(-1,2).copy())
    return np.vstack(out)
print('cc',{(m.channel,m.control,m.value) for _,m in ev if m.type=='control_change'})
for c,n in names.items():
    y=render(c); print(n,y.shape,'peak',np.abs(y).max().round(3),'rms',np.sqrt((y**2).mean()).round(4)); np.save(f'stems/{n}.npy',y)
