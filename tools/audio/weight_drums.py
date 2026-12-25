"""Gets The Weight of Return ready for the rig: IN.mid OUT.mid. The lead is copied an octave up and an octave down, for its three layers, and the slow kit makes way for fast drums (KC): the song stays at 66, the kit plays as if it were 132. KC's own crashes stay.
  python3 tools/audio/weight_drums.py "assets/source/music/The_Shape_It_Wants_Us_In_The_Weight_of_Return.mid" assets/audio/weight_of_return.mid"""
import mido,random,sys
random.seed(7); m=mido.MidiFile(sys.argv[1])
src=next(t for t in m.tracks if any(getattr(e,'channel',None)==3 and e.type=='note_on' for e in t))
for ch,up in((10,12),(11,-12)):
    t=mido.MidiTrack()
    for e in src:
        e=e.copy()
        if hasattr(e,'channel'): e.channel=ch
        if e.type in('note_on','note_off'): e.note+=up
        t.append(e)
    m.tracks.append(t)
T=m.ticks_per_beat; keep=[]; out=[]
K,S,H,O,C,CH,RD=36,38,42,46,49,52,51; hit=lambda t,n,v:out.append((t,n,max(1,min(127,round(v+random.gauss(0,4))))))
for t in m.tracks:
    a=0; ours=False
    for e in t:
        a+=e.time
        if getattr(e,'channel',None)==9 and e.type=='note_on' and e.velocity: ours=True; e.note in(49,41,43,45) and keep.append((a/T,e.note,e.velocity))
def groove(b,busy):                                      # one bar (3 slow beats = 6 fast ones): snare on 2, 4, 6
    for k in range(6): hit(b+k/2,H if k%2 else RD,84); hit(b+k/2+.25,H,62)
    for k in(1,3,5): hit(b+k/2,S,118)
    pat={0:'x..x..x...x.x..x..x...x.',1:'xx.x..xxx.x.xx.x..xxx.xx',2:'xxxxxxxxxxxxxxxxxxxxxxxx'}[busy]
    for i,c in enumerate(pat): c=='x' and hit(b+i/8,K,112 if i%4==0 else 94)
def blast(b):                                            # kick and snare trading as fast as they go, ride on top
    for i in range(24): hit(b+i/8,K if i%2==0 else S,108 if i%8==0 else 92 if i%2==0 else 98)
    for k in range(6): hit(b+k/2,RD,92); hit(b+k/2+.25,RD,66)
def fill(b,long):                                        # the last beat of a bar, down the toms
    s=[S,S,48,48,45,45,43,41] if not long else [S,S,S,48,48,48,45,45,45,43,43,43,41,41,41,S]
    n=len(s)
    for i,q in enumerate(s): hit(b+3-n/8+i/8,q,96+i*24/n); i%2==0 and hit(b+3-n/8+i/8,K,100)
#      bar: 0..27. Each of the song's chords lasts two bars
plan='0 1 0 1 1 2 1 1 2 2 1 F B B B F 1 2 1 2 1 1 2 F B B B L'.split()
for i,p in enumerate(plan):
    b=i*3; n=len(out)
    if p=='B': blast(b)
    elif p in'FL': (blast if p=='L' else lambda q:groove(q,1))(b); cut=b+3-(2 if p=='L' else 1); out[:]=out[:n]+[q for q in out[n:] if q[0]<cut-1e-6]; fill(b,p=='L')
    else: groove(b,int(p))
    if i%4==0 or p=='B' and plan[i-1]!='B': hit(b,C,112)
    if p=='B' and i%2: hit(b,CH,96)
have={(round(t,2),n) for t,n,_ in out}; out+=[q for q in keep if (round(q[0],2),q[1]) not in have and q[1]==49]
tr=mido.MidiTrack(); ev=sorted([(int(t*T),1,n,v) for t,n,v in out if t<84]+[(int(t*T)+int(T*.06),0,n,0) for t,n,v in out if t<84]); a=0
for t,_,n,v in ev: tr.append(mido.Message('note_on',channel=9,note=n,velocity=v,time=t-a)); a=t
def strip(t):
    o=mido.MidiTrack(); c=0
    for e in t:
        c+=e.time
        if getattr(e,'channel',None)==9: continue
        o.append(e.copy(time=c)); c=0
    return o
m.tracks=[strip(t) for t in m.tracks]; m.tracks.append(tr); m.save(sys.argv[2]); print(len(out),'hits; fastest kicks',8*66/60,'a second')
