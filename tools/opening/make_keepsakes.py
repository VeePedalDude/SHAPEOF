#!/usr/bin/env python3
"""The one thing each patient carries from boss to boss, six stages each, from KC's sheets in assets/source/keepsakes (three across, two down, dark gaps). Writes opening/keep/<name><stage>.webp. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path
A=Path('assets/source/keepsakes'); O=Path('game/title/opening/keep'); O.mkdir(exist_ok=True)
# spill = how many pixels round the frame to keep, for a last stage that goes over its edges
for who,name,spill in(('daniel','chalkboard, daniel',0),('mara','puzzle, mara',19)):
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
# ---- the altar has no frame, and its table is not the same size in every panel: each is scaled and moved so the cloth's hanging corners land in one place ----
p=A/'altar, morgan.png'
if p.exists():
    im=cv2.imread(str(p)); T=W=512; CW=456; DROP=470; BOT=510                    # the picture's width, how wide the cloth ends up, where its corners hang to, and where the picture ends
    for i in range(6):
        c=im[i//3*504+(8 if i>2 else 0):(i//3+1)*504+(16 if i>2 else 0),i%3*512:(i%3+1)*512]; lum=c.max(2); rows=slice(415,462) if i<3 else slice(425,474); cols=np.nonzero((lum[rows]>70).sum(0)>3)[0]; x0,x1=cols[0],cols[-1]; side=np.r_[x0:x0+22]; low=np.nonzero((lum[:,side]>60).sum(1)>2)[0]; low=low[low<492][-1]
        k=CW/(x1-x0); M=np.float32([[k,0,W/2-k*(x0+x1)/2],[0,k,DROP-k*low]]); print('altar',i+1,x0,x1,low,round(k,3))
        M*=1.6; o=cv2.warpAffine(c,M,(int(W*1.6),int(BOT*1.6)),flags=cv2.INTER_CUBIC); a=np.clip(o.max(2).astype(np.float32)/34,0,1); a[-60:]*=np.linspace(1,0,60)[:,None]; cv2.imwrite(str(O/f'morgan{i+1}.webp'),np.dstack([o,(a*255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,84])
else: print('not here yet:',p)
