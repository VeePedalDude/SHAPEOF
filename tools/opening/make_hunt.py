#!/usr/bin/env python3
"""Cuts The Observer out of KC's "Ward Encounters II" sheet for the first-person hunt. Writes opening/hunt/observer.webp."""
from pathlib import Path
import cv2, numpy as np
from PIL import Image
R=Path(__file__).resolve().parents[2]; O=R/'game/title/opening/hunt'; O.mkdir(exist_ok=True)
m=np.array(Image.open(next((R/'reference').rglob('Ward Encounters II*.png'))).convert('RGB')); BOX=(24,534,382,944)          # x0, y0, x1, y1 inside the red border
c=m[BOX[1]:BOX[3],BOX[0]:BOX[2]].copy(); lum=c.max(2).astype(np.uint8); solid=cv2.morphologyEx((lum>34).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); pad=cv2.copyMakeBorder(solid,1,1,1,1,cv2.BORDER_CONSTANT,value=0)
f=pad.copy(); cv2.floodFill(f,None,(0,0),2); a=(f[1:-1,1:-1]!=2).astype(np.uint8); n,l,s,_=cv2.connectedComponentsWithStats(a); keep=np.isin(l,[i for i in range(1,n) if s[i][4]>400]); ys,xs=np.where(keep)
out=np.dstack([c,(keep*255).astype(np.uint8)])[ys.min():ys.max()+1,xs.min():xs.max()+1]; Image.fromarray(out).save(O/'observer.webp',quality=90); print(out.shape)
