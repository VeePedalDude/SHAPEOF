#!/usr/bin/env python3
"""Level 2's music, written for the game by Claude; KC asked for clean, cold, glassy, a slow pulse and almost no drums (2026-12-24). Writes tools/audio/lab.mid.
The tune is KC's own four notes from the title and level 1 (D F E A), turned upside down (D B C G). Halfway through the right way up comes back, and at the end both play at once, a little apart.
    python3 tools/audio/lab_song.py && python3 tools/music/music.py make tools/audio/songs.json lab --out .work/music"""
import mido; from pathlib import Path
# ---- values to tweak ----
BEAT=.75; BARS=32                      # seconds a beat, bars of four: one lap is 96 seconds
N=lambda s:{'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[s[0]]+s.count('#')+12*(int(s[-1])+1)
# every four bars: bass, then the held notes
CHORDS=[('D2','A3 D4 E4'),('B1','G3 D4 A4'),('C2','G3 D4 B4'),('A1','G3 C4 E4'),('F1','A3 E4 B4'),('G1','A3 D4 B4'),('E2','G3 D4 B4'),('C#2','G3 B3 F4')]
# bar (from 0), beat, note, beats long, how hard
TUNE=[(0,0,'D5',5,84),(1,2,'B4',5,74),(3,0,'C5',4,78),(4,0,'G5',7,86),(8,0,'G5',5,78),(9,2,'C5',5,72),(11,0,'B4',4,74),(12,0,'D5',7,80),
      (16,0,'D5',5,84),(17,2,'F5',5,78),(19,0,'E5',4,80),(20,0,'A4',7,86),(24,0,'D5',5,84),(25,2,'B4',5,74),(27,0,'C5',4,78),(28,0,'G5',7,80)]
OTHER=[(24,1,'D5',5,58),(25,3,'F5',5,58),(27,1,'E5',4,58),(28,2,'A4',6,62),(6,2,'A5',3,46),(14,2,'E6',3,44),(22,2,'B5',3,48),(30,2,'F5',4,50)]          # the second half of him, an instant behind
DRIP=[(0,'A5',62),(3,'E5',44),(5,'B5',50),(8,'A5',54),(11,'D6',40)]; ROUND=13          # the machines: this many half beats, then again, so it never lines up with the bars
# -------------------------
out=[]; add=lambda c,at,n,long,v:out.extend([(at*BEAT,1,c,N(n),v),((at+long)*BEAT,0,c,N(n),0)])
for i,(low,held) in enumerate(CHORDS):
    for n in held.split(): add(0,i*16,n,15.6,66)
    for b in range(4): add(3,i*16+b*4,low,3.1,86 if b%2==0 else 66)
for bar,b,n,l,v in TUNE: add(1,bar*4+b,n,l,v)
for bar,b,n,l,v in OTHER: add(2,bar*4+b,n,l,v)
k=0
while k*ROUND/2<BARS*4-6.5:
    for e,n,v in DRIP:
        at=(k*ROUND+e)/2; q=int(at//16)%8
        if at<BARS*4-.6: add(4,at,{4:'E5',5:'G5'}.get(q,n) if n=='E5' else ('F5' if q==7 and n!='D6' else n),.4,v-(10 if q in(0,1) else 0))
    k+=1
for bar in range(BARS):                                  # almost no drums: something heavy, far off, and one tap of metal
    if bar%2==0: out+= [(bar*4*BEAT,1,9,36,58),(bar*4*BEAT+.3,0,9,36,0)]
    if bar%8==5: out+= [((bar*4+2.5)*BEAT,1,9,37,34),((bar*4+2.5)*BEAT+.2,0,9,37,0)]
m=mido.MidiFile(ticks_per_beat=480); t=mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo',tempo=int(BEAT*1e6))); was=0
for at,on,c,n,v in sorted(out,key=lambda e:(e[0],e[1])): k=round(at/BEAT*480); t.append(mido.Message('note_on',channel=c,note=n,velocity=v,time=k-was)); was=k
t.append(mido.MetaMessage('end_of_track',time=max(0,round(BARS*4*480)-was))); f=Path(__file__).with_name('lab.mid'); m.save(f); print(f,round(m.length,2),'seconds')
