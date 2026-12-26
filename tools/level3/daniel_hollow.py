#!/usr/bin/env python3
"""Daniel's level 3 treatment: the valentine-shaped gap in his X-ray becomes a hole with a sky in it (KC: "Make it more cosmic"). Reads assets/source/level3/treatment, daniel.png, writes assets/art/level3/treatment, daniel.png. Run from the repo root."""
import cv2, numpy as np
S=cv2.imread('assets/source/level3/treatment, daniel.png').astype(np.float32); rng=np.random.default_rng(11); CX,CY,DX=1362,455,544; N=190          # DX: how far panel 4 is from panel 3
yy,xx=np.mgrid[-N//2:N//2,-N//2:N//2].astype(np.float32); th=np.arctan2(yy,xx); r=np.hypot(xx/1.0,yy/1.12)
edge=56+5*np.sin(th*3+.6)+3.2*np.sin(th*5+2.1)+2.2*np.sin(th*9+.3)+1.5*np.sin(th*17+1.2); inside=np.clip((edge-r)/5+.5,0,1); depth=np.clip(r/edge,0,1)
sky=np.zeros((N,N,3),np.float32); sky[:]=(9,5,4)
arm=np.zeros((N,N),np.float32)
for k in range(2):                                      # a small spiral, far down, seen at a slant
    for t in np.linspace(.15,1,900):
        a=t*7.2+k*np.pi; R=t*40; x=R*np.cos(a)+rng.normal(0,1.2+2.5*t); y=R*np.sin(a)*.52+rng.normal(0,.8+1.6*t); c,s=np.cos(-.45),np.sin(-.45); X,Y=int(N/2+x*c-y*s),int(N/2+x*s+y*c)
        if 0<=X<N and 0<=Y<N: arm[Y,X]+=.55*(1-t*.6)
g=cv2.GaussianBlur(arm,(0,0),1.0)*1.6+cv2.GaussianBlur(arm,(0,0),5)*3.2; sky+=g[...,None]*np.array((235,205,170),np.float32)*.44; core=np.exp(-((xx*.9)**2+(yy*1.5)**2)/70); sky+=core[...,None]*np.array((150,190,235),np.float32)*.5
for _ in range(210): X,Y=rng.integers(0,N,2); v=rng.uniform(60,230)*rng.random()**1.1; sky[Y,X]=np.maximum(sky[Y,X],(v,v*.94,v*.86))
sky*=(1-.75*depth**5)[...,None]; rim=np.exp(-((r-edge)/4.5)**2)[...,None]*np.array((190,165,140),np.float32)*.5
for q in (0,1):
    x0,y0=CX+q*DX-N//2,CY-N//2; P=S[y0:y0+N,x0:x0+N].copy(); fill=P*(1-inside[...,None])+sky*inside[...,None]; fill=np.maximum(fill,rim)
    if q:                                               # the plumb bob and its cord stay in front
        am=((P[...,2]-P[...,0])>26).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(cv2.dilate(am,np.ones((3,3),np.uint8))); big=np.isin(l,[i for i in range(1,n) if st[i,4]>40]); body=cv2.morphologyEx((big&(am>0)).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); a=cv2.GaussianBlur(body.astype(np.float32),(0,0),.6)[...,None]; fill=fill*(1-a)+P*a
    S[y0:y0+N,x0:x0+N]=fill
cv2.imwrite('assets/art/level3/treatment, daniel.png',np.clip(S,0,255).astype(np.uint8))
