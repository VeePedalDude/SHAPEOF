#!/usr/bin/env python3
"""The inside of the elevator, from KC's sheet: doors shut, doors open. Lines the two up. Run from the repo root."""
import cv2, numpy as np
im=cv2.imread('assets/source/elevator.png'); lum=(im.max(2)>24); col=lum[40:1100].mean(0)>.35; e=np.flatnonzero(np.diff(np.r_[0,col.astype(int),0])); print('edges',e)
a=im[4:1178,4:608]; g=lambda x:cv2.cvtColor(x[0:300],cv2.COLOR_BGR2GRAY).astype(np.float32); b=im[4:1178,722:1326]; (dx,dy),_=cv2.phaseCorrelate(g(b),g(a)); print('open picture is off by',dx,dy); b=im[4-round(dy):1178-round(dy),722-round(dx):1326-round(dx)] if 722-round(dx)+604<=im.shape[1] else cv2.warpAffine(b,np.float32([[1,0,dx],[0,1,dy]]),(604,1174),borderMode=cv2.BORDER_REPLICATE)
for n,p in(('shut',a),('open',b)): print(n,p.shape); cv2.imwrite(f'game/title/opening/cabin_{n}.webp',p,[cv2.IMWRITE_WEBP_QUALITY,86])
cv2.imwrite('/tmp/ab.png',np.hstack([a,b,cv2.absdiff(a,b)*3]))
