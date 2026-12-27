#!/usr/bin/env python3
"""The pictures Inspect shows: KC's sheets of nine (assets/source/inspect/items sheet N.png, magenta lines between) -> game/title/opening/inspect/NAME.webp. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path
SHEETS={1:'broth saline salts wipe opinion slip block badge tooth',2:'shard clip token slipper form sticker transfusion ampoule adrenaline',3:'broad filter airjar glove control hairnet placebo pill lift',4:'dye collar barium dosimeter plugs bulb ring sixth band'}
O=Path('game/title/opening/inspect'); O.mkdir(exist_ok=True)
def runs(line):                                          # the stretches between magenta lines
    e=np.flatnonzero(np.diff(np.r_[0,(~line).astype(int),0])); return [(a,b) for a,b in zip(e[::2],e[1::2]) if b-a>150]
for n,names in SHEETS.items():
    f=Path(f'assets/source/inspect/items sheet {n}.png')
    if not f.exists(): continue
    im=cv2.imread(str(f)).astype(int); m=(im[...,2]>150)&(im[...,0]>150)&(im[...,1]<110); X,Y=runs(m.mean(0)>.6),runs(m.mean(1)>.6); assert len(X)==len(Y)==3,(n,X,Y)
    for i,k in enumerate(names.split()):
        (a,b),(c,d)=X[i%3],Y[i//3]; q=im[c+4:d-4,a+4:b-4].astype(np.uint8); s=min(q.shape[:2]); q=q[:s,:s]; left=((q[...,2].astype(int)-q[...,1]>70)&(q[...,0].astype(int)-q[...,1]>70)).sum()
        cv2.imwrite(str(O/f'{k}.webp'),q,[cv2.IMWRITE_WEBP_QUALITY,90]); print(k,q.shape[:2],'magenta left',left)
# the gold star: one sticker off KC's own sheet, for the corner of the fight screen
s=cv2.imread(str(O/'sticker.webp')); cx,cy,r=306,78,29; q=cv2.resize(s[cy-r-2:cy+r+2,cx-r-2:cx+r+2],(186,186),interpolation=cv2.INTER_CUBIC); m=np.zeros((186,186),np.uint8); cv2.circle(m,(93,93),86,255,-1,cv2.LINE_AA); cv2.imwrite(str(O/'star.webp'),np.dstack([q,m]),[cv2.IMWRITE_WEBP_QUALITY,92])
# the furniture up close: KC's sheets of nine with black lines between
on=[(3,416),(421,833),(838,1251)]
for f,names in(('level2/closeups.png','scope tank box suits drain fridge screen hollow drawer'),('closeups, level 1.png','under drip curtain jars fingers tools crate stool papers'),('level3/closeups.png','tunnel lightbox sono glass eye syringe aprons sheet hand')):
  im=cv2.imread('assets/source/'+f)
  for i,k in enumerate(names.split()):
    (a,b),(c,d)=on[i%3],on[i//3]; cv2.imwrite(str(O/f'{k}.webp'),cv2.resize(im[c+2:d-2,a+2:b-2],(405,405),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,90])
