#!/usr/bin/env python3
"""Treatment pictures for each patient, the Charge Nurse's defeat and the mirrors. The guard is make_guard.py. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path; from PIL import Image, ImageDraw
A=Path('reference/archive_2026-12-21/04_Artwork'); O=Path('game/title/opening'); q=[cv2.IMWRITE_WEBP_QUALITY,90]
rec=cv2.imread(str(A/'Protected difference treatment records.png')); wires=cv2.imread(str(A/'Treatment Room -  Restraints and Wires.png')); duty=cv2.imread(str(A/'Manic Charge Nurse -  Duty Concluded.png'))
SETS={'mara':(rec,dict(positioning=(22,108,672,464),monitoring=(690,108,1220,464),beam=(1511,109,1749,224),eye=(1511,240,1749,348))),
 'morgan':(rec,dict(positioning=(24,525,668,864),monitoring=(693,525,1222,866),beam=(1521,526,1748,640),eye=(1521,654,1748,768))),
 'daniel':(wires,dict(positioning=(24,119,756,503),monitoring=(782,119,1372,443),beam=(537,584,746,702),eye=(537,724,746,840)))}      # Daniel's sheet has its caption drawn in, so that strip is left out
for who,(im,parts) in SETS.items():
    for n,(x0,y0,x1,y1) in parts.items(): cv2.imwrite(str(O/'challenge'/f'{who}_{n}.webp'),im[y0:y1,x0:x1],q)
for i,(x0,x1) in enumerate(((988,1203),(1212,1451),(1461,1675))): cv2.imwrite(str(O/f'fall{i}.webp'),cv2.resize(duty[518:864,x0:x1],None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST),q)
# the mirrors: KC's twelve stages, FIT 25, 50, 75 and 100, each the glass alone; and the frame they hang in
sheet=cv2.imread(str(A/"Mara\u2019s Escalating Restraint in the Mirror.png")); X=[(146,394),(492,728),(824,1060),(1156,1392)]; Y=dict(mara=(60,348),daniel=(412,694),morgan=(757,1039))
for n,(y0,y1) in Y.items():
    for i,(x0,x1) in enumerate(X): cv2.imwrite(str(O/f'mirror_{n}{i+1}.webp'),cv2.resize(sheet[y0:y1,x0:x1],None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST),q)
f=np.dstack([sheet[33:375,118:421],np.full((342,303),255,np.uint8)]); f[30:312,31:273,3]=0; cv2.imwrite(str(O/'mirror_frame.webp'),cv2.resize(f,None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST),q)
