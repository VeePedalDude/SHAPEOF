#!/usr/bin/env python3
"""Level 2's fight and treatment pictures, from KC's sheets in assets/source/level2. Run from the repo root. (The level itself is tools/level2.)"""
import cv2, numpy as np; from pathlib import Path
A=Path('assets/source/level2'); O=Path('game/title/opening'); B=O/'battle'; C=O/'challenge'; R=lambda n:cv2.imread(str(A/f'{n}.png')); save=lambda p,im,q=88:cv2.imwrite(str(p),im,[cv2.IMWRITE_WEBP_QUALITY,q])
# ---- the Lab Director, cut out. The middle of the picture is the middle of his face (x = 512), so he can come apart down it ----
im=R('lab director, fight'); bg=np.median(im[:10].reshape(-1,3),0); d=np.abs(im.astype(int)-bg).max(2)<16; n,l,st,_=cv2.connectedComponentsWithStats(d.astype(np.uint8),connectivity=4); al=(~np.isin(l,[i for i in range(1,n) if st[i,4]>400])).astype(np.uint8)*255
al=cv2.erode(al,np.ones((3,3),np.uint8)); c,a=im[20:1536,512-262:512+262],al[20:1536,512-262:512+262]; k=.62; w,h=round(524*k/2)*2,round(1516*k); f=a.astype(np.float32)/255; p=cv2.resize(c.astype(np.float32)*f[...,None],(w,h),interpolation=cv2.INTER_AREA); f=cv2.resize(f,(w,h),interpolation=cv2.INTER_AREA)
save(B/'director.webp',np.dstack([np.clip(p/np.maximum(f,1e-3)[...,None],0,255),np.where(f>.5,255,0)]).astype(np.uint8),90); save(B/'lab.webp',R('fight background'),84)
# ---- sheets of panels: found by their dark gaps ----
def panels(im):
    m=im.max(2)>40; ys=np.nonzero(m.mean(1)>.5)[0]; y0,y1=ys[0]+3,ys[-1]-2; col=m[y0:y1].mean(0)>.25; e=np.flatnonzero(np.diff(np.r_[0,col.astype(int),0])); return [im[y0:y1,a+3:b-3] for a,b in zip(e[::2],e[1::2]) if b-a>200]
P=panels(R('lab director, attacks and defeat')); print('director',[p.shape for p in P]); assert len(P)==5
save(B/'director_hand.webp',P[0]); save(B/'director_exam.webp',P[1])
for i in range(3): save(O/f'lab_fall{i}.webp',P[2+i],90)
for who in('mara','daniel','morgan'):
    Q=panels(R('treatment, '+who)); print(who,[q.shape for q in Q]); assert len(Q)==4; h,w=min(q.shape[0] for q in Q),min(q.shape[1] for q in Q); Q=[q[:h,:w] for q in Q]
    for i,q in enumerate(Q): save(C/f'lab_{who}{i+1}.webp',q,88)
    if who!='daniel': continue
    # the plumb bob, swung from crooked to straight: lifted off the third panel and turned about its knot
    a=Q[2]; zone=np.zeros((h,w),np.uint8); cv2.fillPoly(zone,[np.array([(185,178),(192,171),(200,174),(310,366),(345,382),(366,484),(334,480),(286,400),(284,366)],np.int32)],255)
    wall=cv2.medianBlur(a,61); m=((np.abs(a.astype(int)-wall).max(2)>16)&(zone>0)).astype(np.uint8)*255; m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(l,[i for i in range(1,n) if st[i,4]>60]).astype(np.uint8)*255
    q=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]; m[374:]=cv2.drawContours(np.zeros_like(m),q,-1,255,-1)[374:]          # the weight's bright spots belong to it
    base=cv2.inpaint(a,cv2.dilate(m,np.ones((7,7),np.uint8)),4,cv2.INPAINT_TELEA); e=np.zeros((h,w),np.uint8); cv2.fillPoly(e,[np.array([(186,181),(198,176),(203,184),(302,350),(280,366),(196,222),(186,194)],np.int32)],255); e=e>0; base[e]=np.roll(a,-28,1)[e]; piv=(188.,172.)          # behind the cord: the same plain wall, from just beside it
    for i,t in enumerate((6,17,28,35,31,27.5,29.5)):                              # degrees turned: past straight, back, and settling
        M=cv2.getRotationMatrix2D(piv,-t,1); s=cv2.warpAffine(a,M,(w,h),flags=cv2.INTER_LINEAR); k=cv2.warpAffine(m,M,(w,h),flags=cv2.INTER_LINEAR)>95; o=base.copy(); o[k]=s[k]; save(C/f'lab_daniel_swing{i}.webp',o,86)
# ---- level 2's own enemies, off KC's "Ward Encounters II" (The Observer lives behind the mirrors: make_hunt.py) ----
W=cv2.imread('reference/archive_2026-12-21/04_Artwork/Ward Encounters II -  Eight impossible hospital forms.png'); X=[(14,372),(396,756),(780,1140),(1164,1524)]; Y=[(70,464),(524,944)]
for i,n in enumerate(['revision','appointment','balance','consent',None,'fasting','reassurance','return']):
    if not n: continue
    (x0,x1),(y0,y1)=X[i%4],Y[i//4]; c=W[y0:y1,x0:x1].copy(); h,w=c.shape[:2]; f=c.astype(int); red=(f[...,2]>f[...,1]*2)&(f[...,2]>70)
    for a in(slice(0,24),slice(h-24,h)):                                        # the card's red corners
        for b in(slice(0,24),slice(w-24,w)): z=cv2.dilate(red[a,b].astype(np.uint8),np.ones((5,5),np.uint8))>0; c[a,b][z]=0
    dark=(c.max(2)<30).astype(np.uint8); k,l,st,_=cv2.connectedComponentsWithStats(dark,connectivity=4); edge=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; out=np.isin(l,[j for j in range(1,k) if j in edge or (st[j,4]>260 and n!='return')])&(dark>0); m=(~out).astype(np.uint8)
    k,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=8); m=np.isin(l,[j for j in range(1,k) if st[j,4]>150]); ys,xs=np.nonzero(m); o=np.dstack([c,m.astype(np.uint8)*255])[ys.min():ys.max()+1,xs.min():xs.max()+1]; save(B/f'{n}.webp',cv2.resize(o,None,fx=1.4,fy=1.4,interpolation=cv2.INTER_NEAREST)); print(n,o.shape)
# ---- the laboratory's own, KC's sheet of eight. He left the last one out (the gas handle head) ----
W=R('enemies'); X=[(40,340),(420,740),(770,1140),(1160,1536)]; Y=[(0,506),(510,1024)]
for i,n in enumerate(['suit','tank','scope','glovebox','slides','three','fridge']):
    (x0,x1),(y0,y1)=X[i%4],Y[i//4]; c=W[y0:y1,x0:x1]; dark=(c.max(2)<13).astype(np.uint8); k,l,st,_=cv2.connectedComponentsWithStats(dark,connectivity=4); edge=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; holes=[j for j in range(1,k) if n in('tank','glovebox','three') and st[j,4]>90 and st[j,1]+st[j,3]<(130 if n=='three' else 90)]; m=(~(np.isin(l,[*edge,*holes])&(dark>0))).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    k,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=8); m=np.isin(l,[j for j in range(1,k) if st[j,4]>400]); ys,xs=np.nonzero(m); o=np.dstack([c,m.astype(np.uint8)*255])[ys.min():ys.max()+1,xs.min():xs.max()+1]; save(B/f'{n}.webp',o,90); print(n,o.shape)
# ---- the Director's assistant (mini boss), KC's sheet: fighting, standing, asleep. tools/level2 takes the last two for the room itself ----
def figures(im):
    d=(np.abs(im.astype(int)-np.median(im[:8].reshape(-1,3),0)).max(2)<9).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(d,connectivity=4); edge=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; fat=cv2.erode(d,np.ones((7,7),np.uint8)); holes=set(l[fat>0])-{0}; m=(~np.isin(l,[*edge,*holes])).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=8); m=np.isin(l,[j for j in range(1,n) if st[j,4]>12]).astype(np.uint8)*255; col=m.max(0)>0; e=np.flatnonzero(np.diff(np.r_[0,col.astype(int),0])); out=[]
    for a,b in zip(e[::2],e[1::2]):
        if b-a<100: continue
        ys=np.nonzero(m[:,a:b].max(1))[0]; out.append(np.dstack([im,m])[ys[0]:ys[-1]+1,a:b])
    return out
Q=figures(R('directors assistant')); print('assistant',[q.shape for q in Q]); assert len(Q)==3; save(B/'assistant.webp',Q[0],92); save(B/'assistant_asleep.webp',Q[2],92)
