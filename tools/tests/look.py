#!/usr/bin/env python3
"""A picture of every room, on one sheet: .work/shots/rooms.png. python3 tools/tests/look.py [0|1|2 = Mara, Daniel, Morgan]"""
import sys; from PIL import Image; from game import *
AT=dict(ward=(0,-2),north=(-3.5,-24),upper=(8,-32.5),treatment=(-1,-42),office=(17,-45),waiting=(33,-14),assessment=(32,3),containment_a=(12,-22),containment_b=(-17,4),maintenance=(13,-9),supply=(9,14),patient=(-18,-11),lift=(-28,-33),medication=(-13,-24),unlisted=(32.4,-28),behind_glass=(32,17))
with sync_playwright() as p:
    g=Game(p,int(sys.argv[1]) if len(sys.argv)>1 else 0); g.js("['unlisted','far'].forEach(k=>__room.Ward.shown.add(k));__room.my.fit=12"); o=Image.new('RGB',(560*4,424*4))
    for i,(n,q) in enumerate(AT.items()): g.put(*q); g.wait(300); g.shot('room_'+n); o.paste(Image.open(SHOTS/f'room_{n}.png').convert('RGB').resize((560,424)),(560*(i%4),424*(i//4)))
    o.save(SHOTS/'rooms.png'); print('frames a second',g.js("new Promise(k=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t>2500?k(Math.round(n/2.5)):requestAnimationFrame(f)};f()})"),'errors',g.errors); g.close(); sys.exit(bool(g.errors))
