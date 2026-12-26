#!/usr/bin/env python3
"""The people you can talk to, cut from KC's sheets: level 1 into opening/people.png, level 2 into opening/level2/people.webp. Run from the repo root.
Six across, two down (waiting, reaching). Each 130 x 150, feet at (72, 140)."""
import cv2, numpy as np; from scipy import ndimage as ndi
SCALE,W,H,FX,FY=.295,130,150,72,140
def cut(src,to,LIFT):          # LIFT: brighter than drawn, so they read in dark halls
    S=cv2.imread(src)
    dark=S.max(2)<=2; l,_=ndi.label(dark); size=np.bincount(l.ravel()); gap=dark&(size[l]>25); solid=~gap          # his wheels are see-through too
    l,n=ndi.label(ndi.binary_dilation(solid,iterations=6)); size=ndi.sum(solid,l,range(1,n+1)); who=[int(i)+1 for i in np.argsort(size)[-12:]]; mid={i:ndi.center_of_mass(l==i) for i in who}
    rows=[sorted([i for i in who if (mid[i][0]>512)==r],key=lambda i:mid[i][1]) for r in(False,True)]; assert [len(r) for r in rows]==[6,6]; out=np.zeros((H*2,W*6,4),np.float32)
    for r in range(2):
        for c,i in enumerate(rows[r]):
            m=(l==i)&solid; ys,xs=np.where(m); base=ys.max(); feet=xs[ys>base-26]; cx=(feet.min()+feet.max())/2; im=np.dstack([S,np.full(m.shape,255,np.uint8)]).astype(np.float32)*m[...,None]
            q=cv2.warpAffine(cv2.GaussianBlur(im,(0,0),.9),np.float32([[SCALE,0,FX-cx*SCALE],[0,SCALE,FY-base*SCALE]]),(W,H),flags=cv2.INTER_LINEAR); al=q[...,3:]/255; q[...,:3]=np.where(al>.02,q[...,:3]/np.maximum(al,.02),0); q[...,3]=np.where(q[...,3]>105,255,0); q[...,:3]*=(q[...,3:]>0)*LIFT
            ys,xs=np.where(q[...,3]>0); print(r,c,'x',xs.min(),xs.max(),'top',ys.min()); out[r*H:(r+1)*H,c*W:(c+1)*W]=q
    cv2.imwrite(to,np.clip(out,0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9] if to.endswith('png') else [cv2.IMWRITE_WEBP_QUALITY,101])
cut('assets/source/characters/people, level 1.png','game/title/opening/people.png',1.3)
cut('assets/source/level2/people.png','game/title/opening/level2/people.webp',.88)
