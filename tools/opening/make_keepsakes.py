#!/usr/bin/env python3
"""The one thing each patient carries from boss to boss, six stages each, from KC's sheets in assets/source/keepsakes (three across, two down, dark gaps). Writes opening/keep/<name><stage>.webp. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path
A=Path('assets/source/keepsakes'); O=Path('game/title/opening/keep'); O.mkdir(exist_ok=True)
for who,name in(('daniel','chalkboard, daniel'),('mara','puzzle, mara'),('morgan','altar, morgan')):
    p=A/f'{name}.png'
    if not p.exists(): print('not here yet:',p); continue
    im=cv2.imread(str(p)); h,w=im.shape[:2]; boxes=[]
    for i in range(6):                                                          # each panel's own edges, found in its sixth of the sheet
        y0,x0=i//3*h//2,i%3*w//3; m=im[y0:y0+h//2,x0:x0+w//3].max(2)>45; ys,xs=np.nonzero(m.mean(1)>.25)[0],np.nonzero(m.mean(0)>.25)[0]; boxes.append((x0+xs[0],y0+ys[0],xs[-1]-xs[0]+1,ys[-1]-ys[0]+1))
    W,H=min(b[2] for b in boxes),min(b[3] for b in boxes); print(who,W,H,boxes)
    for i,(x,y,_,_) in enumerate(boxes): cv2.imwrite(str(O/f'{who}{i+1}.webp'),cv2.resize(im[y:y+H,x:x+W],None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC),[cv2.IMWRITE_WEBP_QUALITY,84])
