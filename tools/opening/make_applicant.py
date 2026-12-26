#!/usr/bin/env python3
"""Level 2's creature in the tank (The Applicant), cut from KC's assets/source/level2/the applicant.png. Run from the repo root.
For the fight: waiting, copying (once without a face, once with it, so stage.js can let the face come in), and gone. For the room: the last two, smaller."""
import cv2, numpy as np; from pathlib import Path
S=cv2.imread('assets/source/level2/the applicant.png'); B=Path('game/title/opening/battle'); L=Path('game/title/opening/level2'); ROOM=250/575          # ROOM: how big it stands on the floor
d=(S.max(2)<14).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(d,connectivity=4); m=(~np.isin(l,[i for i in range(1,n) if st[i,4]>900])).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(m)
box=sorted([tuple(int(v) for v in st[i,:4])+(i,) for i in range(1,n) if st[i,4]>9000]); assert len(box)==4; cut=[np.dstack([S,(l==i).astype(np.uint8)*255])[y:y+h,x:x+w] for x,y,w,h,i in box]; wait,copy,room,gone=cut; assert wait.shape==copy.shape
save=lambda p,im:(cv2.imwrite(str(p),im,[cv2.IMWRITE_WEBP_QUALITY,92]),print(p,im.shape))
# the same picture without the face: smoothed over where the nose, mouth and eye begin, but not the crack or the fingers
x0,y0=box[1][:2]; mask=np.zeros(copy.shape[:2],np.float32); cv2.ellipse(mask,(702-x0,238-y0),(30,46),0,0,360,1,-1); mask[:,732-x0:]=0; mask=cv2.GaussianBlur(mask,(0,0),7)[...,None]; blank=copy.copy(); blank[...,:3]=np.clip(copy[...,:3]*(1-mask)+cv2.GaussianBlur(copy[...,:3],(0,0),17)*mask,0,255)
save(B/'applicant.webp',wait); save(B/'applicant_blank.webp',blank); save(B/'applicant_face.webp',copy); save(B/'applicant_gone.webp',gone)
def small(im): a=im[...,3:].astype(np.float32)/255; w,h=round(im.shape[1]*ROOM),round(im.shape[0]*ROOM); q=cv2.resize(im[...,:3]*a,(w,h),interpolation=cv2.INTER_AREA); k=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); return np.dstack([np.clip(q/np.maximum(k,1e-3)[...,None],0,255),np.where(k>.5,255,0)]).astype(np.uint8)
save(L/'applicant.webp',small(room)); save(L/'applicant_gone.webp',small(gone))
