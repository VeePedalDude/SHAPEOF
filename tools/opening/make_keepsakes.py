#!/usr/bin/env python3
"""The one thing each patient carries from boss to boss, six stages each, from KC's sheets in assets/source/keepsakes (three across, two down, dark gaps). Writes opening/keep/<name><stage>.webp. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path
A=Path('assets/source/keepsakes'); O=Path('game/title/opening/keep'); O.mkdir(exist_ok=True)
# spill = how many pixels round the frame to keep, for a last stage that goes over its edges
for who,name,spill in(('daniel','chalkboard, daniel',0),('mara','puzzle, mara',19),('morgan','altar, morgan',0)):
    p=A/f'{name}.png'
    if not p.exists(): print('not here yet:',p); continue
    im=cv2.imread(str(p)); h,w=im.shape[:2]; boxes=[]
    for i in range(6):                                                          # each panel's own edges, found in its sixth of the sheet
        y0,x0=i//3*h//2,i%3*w//3; m=im[y0:y0+h//2,x0:x0+w//3].max(2)>45; ys,xs=np.nonzero(m.mean(1)>.25)[0],np.nonzero(m.mean(0)>.25)[0]; boxes.append((x0+xs[0],y0+ys[0],xs[-1]-xs[0]+1,ys[-1]-ys[0]+1))
    W,H=min(b[2] for b in boxes),min(b[3] for b in boxes); print(who,W,H,boxes)
    pad=cv2.copyMakeBorder(im,spill,spill,spill,spill,cv2.BORDER_CONSTANT)
    for i,(x,y,_,_) in enumerate(boxes):
        c=cv2.resize(pad[y:y+H+2*spill,x:x+W+2*spill],None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC)
        if spill:                                                               # nothing but the thing itself: the black round it goes
            k,l=cv2.connectedComponents((c.max(2)<20).astype(np.uint8),connectivity=4); e=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; m=(~(np.isin(l,list(e)))).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(l,[j for j in range(1,n) if st[j,4]>300]); c=np.dstack([c,m.astype(np.uint8)*255])
        cv2.imwrite(str(O/f'{who}{i+1}.webp'),c,[cv2.IMWRITE_WEBP_QUALITY,84])
