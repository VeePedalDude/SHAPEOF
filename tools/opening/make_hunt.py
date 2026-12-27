#!/usr/bin/env python3
"""The Observer for the first-person hunt, off KC's own sheet of it (assets/source/level6/the observer.png, the closed one). hunt_kit.js builds it as a solid thing and lays these pieces on it. Writes opening/hunt/observer.webp: the screen as drawn with its three windows cut out, and down the right side the three faces and the three hands."""
from pathlib import Path
import cv2, numpy as np
R=Path(__file__).resolve().parents[2]; O=R/'game/title/opening/hunt'; O.mkdir(exist_ok=True); K=2.5
s=cv2.imread(str(R/'assets/source/level6/the observer.png'))[90:620,0:470]; W,H=580,530
WIN=[(199,99,272,146),(164,213,236,261),(243,339,315,385)]; HAND=[(228,134,268,170),(163,244,208,286),(272,369,313,407)]          # x0, y0, x1, y1 on the crop
big=lambda im,k=K:cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
out=np.zeros((round(H*K),round(W*K),4),np.uint8); base=s.copy(); hands=[]
for x0,y0,x1,y1 in HAND:
    c=s[y0:y1,x0:x1].astype(int); m=((c[...,2]>c[...,0]*1.42)&(c[...,2]>62)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+np.argmax(st[1:,4])).astype(np.uint8); hands.append((s[y0:y1,x0:x1].copy(),m)); f=np.zeros(s.shape[:2],np.uint8); f[y0:y1,x0:x1]=cv2.dilate(m,np.ones((5,5),np.uint8)); base=cv2.inpaint(base,f,4,cv2.INPAINT_TELEA)
q=big(base); out[:q.shape[0],:q.shape[1],:3]=q; a=np.full(q.shape[:2],255,np.uint8)
for x0,y0,x1,y1 in WIN: a[round(y0*K):round(y1*K),round(x0*K):round(x1*K)]=0
out[:q.shape[0],:q.shape[1],3]=a
for i,(x0,y0,x1,y1) in enumerate(WIN):                                         # the faces: the hand is gone from in front of them, and what it hid is dark
    c=s[y0:y1,x0:x1].copy(); hx0,hy0,hx1,hy1=HAND[i]; f=np.zeros(s.shape[:2],np.uint8); f[hy0:hy1,hx0:hx1]=cv2.dilate(hands[i][1],np.ones((5,5),np.uint8)); c=cv2.inpaint(c,f[y0:y1,x0:x1],5,cv2.INPAINT_TELEA).astype(np.float32); c=np.clip((c/255)**.74*255,0,255).astype(np.uint8); c=big(cv2.resize(c,(100,68),interpolation=cv2.INTER_CUBIC)); y=round((i*70+1)*K); x=round(475*K); out[y:y+c.shape[0],x:x+c.shape[1],:3]=c; out[y:y+c.shape[0],x:x+c.shape[1],3]=255
for i,(c,m) in enumerate(hands): c=big(c); m=cv2.resize(m*255,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_CUBIC); y=round((220+i*50)*K); x=round(480*K); out[y:y+c.shape[0],x:x+c.shape[1]]=np.dstack([c,np.where(m>128,255,0).astype(np.uint8)])
cv2.imwrite(str(O/'observer.webp'),out,[cv2.IMWRITE_WEBP_QUALITY,90]); print(out.shape)
