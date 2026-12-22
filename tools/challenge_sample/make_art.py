#!/usr/bin/env python3
"""Pictures, surfaces and sounds for the challenge room sample. usage, from the repo root: make_art.py TITLE_TEXTURE_DIR"""
import sys, shutil, cv2; from pathlib import Path
A=Path('reference/archive_2026-12-21/04_Artwork'); O=Path('tools/challenge_sample/page'); T=Path(sys.argv[1]); G=Path('game/title/opening')
a=cv2.imread(str(A/'Protected difference treatment records.png'))
for n,(x0,y0,x1,y1) in dict(positioning=(22,108,672,464),monitoring=(690,108,1220,464),beam=(1511,109,1749,224),eye=(1511,240,1749,348)).items(): cv2.imwrite(str(O/f'{n}.webp'),a[y0:y1,x0:x1],[cv2.IMWRITE_WEBP_QUALITY,90])
for n in ('wallA','floor','concrete','metal','sheet','doorR'):
    t=cv2.imread(str(T/f'{n}.webp')); h,w=t.shape[:2]; k=512/max(h,w); t=cv2.resize(t,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); print(n,(w,h)); cv2.imwrite(str(O/f'{n}.webp'),cv2.cvtColor(t,cv2.COLOR_BGR2GRAY),[cv2.IMWRITE_WEBP_QUALITY,82])
for n in ('sfx.wav','keypad.mp3'): shutil.copy(G/n,O)
