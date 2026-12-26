#!/usr/bin/env python3
"""Cuts The Observer's reveal (floor 6, not in the game yet) from KC's assets/source/level6/the observer.png into assets/art/observer. Run from the repo root.
Five drawings: closed, folded, writing, turning, looking. Each pair or three that belongs together shares one frame size and lines up, so the game can switch between them in place."""
import cv2, numpy as np; from scipy import ndimage as ndi
S=cv2.imread('assets/source/level6/the observer.png'); T=6; dark=S.max(2)<=T
l,n=ndi.label(dark); size=np.bincount(l.ravel()); solid=~(dark&(size[l]>60)); cols=[(0,470),(480,950),(960,1365),(1370,1775),(1780,2172)]; names=['closed','folded','writing','turning','looking']
def piece(a,b):
    m=np.zeros_like(solid); m[:,a:b]=solid[:,a:b]; g,k=ndi.label(ndi.binary_dilation(m,iterations=4)); z=ndi.sum(m,g,range(1,k+1)); m=m&np.isin(g,[i+1 for i in range(k) if z[i]>150])
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))>0          # dark cloth, hair and the seat are his, not holes
    g,k=ndi.label(~m); z=np.bincount(g.ravel()); return m|(z[g]<4500)          # and so are the windows. The open side of the frame stays open
cut={k:piece(*c) for k,c in zip(names,cols)}; box=lambda m:(lambda y,x:(x.min(),y.min(),x.max()+1,y.max()+1))(*np.where(m)); lum=S.max(2).astype(np.float32)
def shift(a,b,part):                                    # how far b sits from a, going by a part that does not move (the desk; the frame)
    x0,y0,x1,y1=part; t=S[y0:y1,x0:x1]; X,Y=box(cut[b])[:2]; ax,ay=box(cut[a])[:2]; g=(x0-ax+X,y0-ay+Y); w=S[max(0,y0-60):y1+60,max(0,g[0]-60):g[0]+x1-x0+60]; r=cv2.matchTemplate(w,t,cv2.TM_CCOEFF_NORMED); _,v,_,p=cv2.minMaxLoc(r); return max(0,g[0]-60)+p[0]-x0,max(0,y0-60)+p[1]-y0,round(float(v),3)
def group(ks,part):
    off={ks[0]:(0,0,1.)}; off.update({k:shift(ks[0],k,part) for k in ks[1:]}); print(off); bs=[np.array(box(cut[k]))-[off[k][0],off[k][1]]*2 for k in ks]; x0,y0=min(b[0] for b in bs)-4,min(b[1] for b in bs)-4; x1,y1=max(b[2] for b in bs)+4,max(b[3] for b in bs)+4
    for k in ks:
        dx,dy=off[k][:2]; im=np.dstack([S,cut[k].astype(np.uint8)*255]); im=cv2.warpAffine(im,np.float32([[1,0,-x0-dx],[0,1,-y0-dy]]),(int(x1-x0),int(y1-y0)),flags=cv2.INTER_NEAREST); cv2.imwrite(f'assets/art/observer/{k}.png',im); print(k,im.shape)
group(['closed','folded'],(75,540,440,606)); group(['writing','turning','looking'],(998,398,1340,600))
