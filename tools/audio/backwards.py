#!/usr/bin/env python3
"""A MIDI loop with its notes in reverse: the last hit comes first. The sound is not reversed, only the order. Drums are mirrored around the first beat, so the backbeat stays put.
  python3 tools/audio/backwards.py IN.mid OUT.mid [BPM]          (the loop must be whole bars; BPM = play it at another tempo)"""
import sys, math, mido; from collections import defaultdict
m=mido.MidiFile(sys.argv[1]); out=mido.MidiFile(type=1,ticks_per_beat=m.ticks_per_beat); parts=[]
for t in m.tracks:
    k=0; on=defaultdict(list); notes=[]; head=[]
    for x in t:
        k+=x.time
        if x.type=='note_on' and x.velocity: on[x.note].append((k,x.velocity,x.channel))
        elif x.type in('note_on','note_off'): s,v,c=on[x.note].pop(0); notes.append((s,k-s,x.note,v,c))
        elif x.type!='end_of_track': head.append((k,x))
    parts.append((notes,head))
if len(sys.argv)>3: parts=[(n,[(k,x.copy(tempo=round(60e6/float(sys.argv[3]))) if x.type=='set_tempo' else x) for k,x in h]) for n,h in parts]
bar=m.ticks_per_beat*4; E=math.ceil(max(s+l for n,_ in parts for s,l,*_ in n)/bar)*bar
for notes,head in parts:
    flip=[((E-s)%E,l,n,v,c) for s,l,n,v,c in notes]; starts=sorted({q[0] for q in flip}); after=dict(zip(starts,starts[1:]+[E]))
    if notes and notes[0][4]!=9: flip=[(s,min(l,max(60,after[s]-s-5)),n,v,c) for s,l,n,v,c in flip]          # nothing runs into the next note
    ev=[(k,0,x) for k,x in head]+[(s,2,mido.Message('note_on',note=n,velocity=v,channel=c)) for s,l,n,v,c in flip]+[(s+l,1,mido.Message('note_off',note=n,velocity=0,channel=c)) for s,l,n,v,c in flip]; ev.sort(key=lambda e:e[:2]); tr=mido.MidiTrack(); last=0
    for k,_,x in ev: tr.append(x.copy(time=k-last)); last=k
    out.tracks.append(tr)
out.save(sys.argv[2]); print(sys.argv[2],sum(len(n) for n,_ in parts),'notes')
