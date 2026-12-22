# Panel moves: EDIT/ENV/LFO buttons, e0 = page, e1 = wavetable/type, e2-e5 = the four knobs. cc(n, v) = SHRUB's MIDI map.
cc=lambda n,v:f'mB0{n:02X}{v:02X}'
C=lambda **k:' '.join(cc(int(a[1:]),v) for a,v in k.items())
PATCH={
 # Solina Viola + vowel table, four detuned voices, slow swell, table drifting
 'strings':'EDIT e1:4 e0:1 e2:3 EDIT e1:29 e0:1 e2:1 '+C(c28=34,c30=88,c20=30,c25=52,c24=84,c74=80,c71=14,c73=60,c78=112,c72=84,c79=20)+' LFO e4:1 e5:14 '+C(c76=22),
 # glass: sine bent by a second sine two octaves up
 'glass':'EDIT e1:32 e3:17 EDIT e1:32 e0:2 e2:2 '+C(c22=34,c25=0,c24=100,c74=104,c71=6,c73=14,c75=92,c78=30,c72=92,c80=64),
 # hollow, breathy counter-line
 'counterpoint':'EDIT e1:12 e0:1 e2:1 '+C(c28=26,c20=46,c24=92,c27=16,c74=86,c71=22,c73=34,c75=88,c78=70,c72=72),
 # weight: Model D and a sine sub, Monster 1 growling underneath
 'low':'EDIT e1:3 EDIT e1:26 '+C(c24=88,c25=34,c26=72,c21=40,c74=64,c71=26,c70=50,c73=58,c78=118,c72=70),
 # music box: short bent sine, a little noise on the pin
 'musicbox':'EDIT e1:32 e3:17 EDIT e1:32 e0:2 e2:1 e3:7 '+C(c22=50,c25=0,c24=104,c27=6,c74=112,c71=4,c73=0,c75=62,c78=0,c72=66),
 # heart monitor: plain hard beep
 'ekg':'EDIT e1:1 '+C(c20=70,c24=90,c74=96,c71=30,c73=4,c75=50,c78=0,c72=40)}
