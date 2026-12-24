#!/usr/bin/env python3
"""KC's guard, the same one on every floor: five back views cut from assets/source/characters/guard.png into opening/guard.png. Run from the repo root.
Frames, 200 x 210 each, feet at (100, 198): stand, step, stand (the drawn second step is nearly the same as the first, so he passes through standing), club up, club down."""
import cv2, numpy as np; from scipy import ndimage as ndi
S=cv2.imread('assets/source/characters/guard.png'); H,W=S.shape[:2]; SCALE,GROUND=.306,632          # GROUND: the row his soles stand on
bg=np.abs(S.astype(int)-np.median(S[:40].reshape(-1,3),0)).max(2)<11; l,_=ndi.label(bg); edge=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; solid=~np.isin(l,list(edge)); solid=ndi.binary_opening(solid,iterations=1)
l,_=ndi.label(ndi.binary_dilation(solid,iterations=5)); size=ndi.sum(solid,l,range(1,l.max()+1)); who=[i+1 for i in np.argsort(size)[-5:]]; who.sort(key=lambda i:ndi.center_of_mass(l==i)[1]); poses=[]
for i in who:
    m=(l==i)&solid; m=ndi.binary_fill_holes(m)&~((l!=i)); ys,xs=np.where(m[560:GROUND+4]); cx=(xs.min()+xs.max())/2; im=np.dstack([S,m.astype(np.uint8)*255]).astype(np.float32); im[...,:3]*=m[...,None]
    q=cv2.warpAffine(im,np.float32([[SCALE,0,100-cx*SCALE],[0,SCALE,198-GROUND*SCALE]]),(200,210),flags=cv2.INTER_AREA) if False else cv2.resize(im,None,fx=SCALE,fy=SCALE,interpolation=cv2.INTER_AREA); f=np.zeros((210,200,4),np.float32); x0,y0=round(100-cx*SCALE),round(198-GROUND*SCALE)
    h,w=q.shape[:2]; a0,a1=max(0,y0),min(210,y0+h); b0,b1=max(0,x0),min(200,x0+w); f[a0:a1,b0:b1]=q[a0-y0:a1-y0,b0-x0:b1-x0]; al=f[...,3:]/255; f[...,:3]=np.where(al>.02,f[...,:3]/np.maximum(al,.02),0); f[...,3]=np.where(f[...,3]>110,255,0); poses.append(f)
out=np.hstack([poses[i] for i in(0,1,0,3,4)]); cv2.imwrite('game/title/opening/guard.png',np.clip(out,0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9]); print('guard.png',out.shape,'cut off at an edge:',[bool(p[0,:,3].any() or p[:,0,3].any() or p[:,-1,3].any()) for p in poses])
