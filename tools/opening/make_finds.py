#!/usr/bin/env python3
"""The five things found on the other side of the mirrors: KC's sheet (assets/source/inspect/mirror finds.png, on magenta) -> game/title/opening/find/NAME.webp, cut out. Run from the repo root."""
import cv2, numpy as np
from pathlib import Path
O=Path('game/title/opening/find'); O.mkdir(exist_ok=True)
im=cv2.imread('assets/source/inspect/mirror finds.png'); f=im.astype(np.int32); b,g,r=f[...,0],f[...,1],f[...,2]
pink=np.minimum(b,r)-g                                    # how magenta a pixel is: 250 for the background, about 0 or less for everything drawn
a=np.clip((150-pink)/110,0,1); solid=(a>.5).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(solid,connectivity=8); big=sorted((i for i in range(1,n) if st[i][4]>20000),key=lambda i:(st[i][1]+st[i][3]//2>512,st[i][0])); assert len(big)==5,len(big)
for k,i in zip(('bill','portable','visitors','pass','dispute'),big):
    near=cv2.dilate((lab==i).astype(np.uint8),np.ones((3,3),np.uint8)); x,y,w,h=(int(v) for v in st[i][:4]); s=np.s_[max(0,y-3):min(1024,y+h+3),x-3:x+w+3]
    al=(a*near)[s]; c=f[s].copy(); over=np.clip(pink[s],0,None); edge=cv2.dilate((al<.98).astype(np.uint8),np.ones((5,5),np.uint8))>0   # take the pink out of the rim only
    for ch in (0,2): c[...,ch]=np.where(edge,c[...,ch]-over,c[...,ch])
    q=np.dstack([np.clip(c,0,255),(al*255)]).astype(np.uint8); cv2.imwrite(str(O/f'{k}.webp'),q,[cv2.IMWRITE_WEBP_QUALITY,92])
    d=cv2.imread(str(O/f'{k}.webp'),-1).astype(int); left=int(((np.minimum(d[...,0],d[...,2])-d[...,1]>40)&(d[...,3]>60)).sum()); print(k,q.shape[:2],'pink left',left)
