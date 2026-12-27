#!/usr/bin/env python3
"""Level 3's bosses, off KC's sheets in assets/source/level3: the technician and the radiologist, every pose on the same spot so one can take the other's place; how they stand on their islands; the fight background; and the three pictures of the end (KC's art, put together here). Run from the repo root."""
import cv2, numpy as np; from pathlib import Path
A=Path('assets/source/level3'); O=Path('game/title/opening'); B=O/'battle'; I=O/'level3'; R=lambda n:cv2.imread(str(A/f'{n}.png')); save=lambda p,im,q=90:cv2.imwrite(str(p),im,[cv2.IMWRITE_WEBP_QUALITY,q])
def figures(im,T=11,least=9000):                        # everything that isn't the black round it, left to right
    d=(im.max(2)<T).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(d,connectivity=4); edge=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; m=(~np.isin(l,list(edge))).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(cv2.dilate(m,np.ones((7,7),np.uint8))); r=[]
    for i in sorted((i for i in range(1,n) if st[i,4]>least),key=lambda i:st[i,0]): x,y,w,h=st[i,:4]; r.append((x,y,np.dstack([im,((l==i)&(m>0)).astype(np.uint8)*255])[y:y+h,x:x+w]))
    return r
def small(im,k): f=im.astype(np.float32); a=f[...,3:]/255; f[...,:3]*=a; q=cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); a=q[...,3:]/255; q[...,:3]=q[...,:3]/np.maximum(a,.02); q[...,3]=np.where(a[...,0]>.5,255,0); return np.clip(q,0,255).astype(np.uint8)
def level(figs,left):                                   # the same size of picture for each, lined up on their feet, and on their left side or their middle
    H=max(f.shape[0] for _,_,f in figs); W=max(f.shape[1] for _,_,f in figs); out=[]
    for _,_,f in figs: o=np.zeros((H,W,4),np.uint8); x=0 if left else (W-f.shape[1])//2; o[H-f.shape[0]:,x:x+f.shape[1]]=f; out.append(o)
    return out
T=figures(R('the technician')); print('technician',[f.shape for _,_,f in T]); assert len(T)==5
for n,f in zip(('technician','technician_duck','technician_end'),level(T[:3],True)): save(B/f'{n}.webp',small(f,.9))
Q=figures(R('the radiologist')); print('radiologist',[f.shape for _,_,f in Q]); assert len(Q)==4
for n,f in zip(('radiologist','radiologist_mark','radiologist_up'),level(Q[:3],False)): save(B/f'{n}.webp',small(f,.82))
M=figures(R('the radiologist, transition')); print('transition',[f.shape for _,_,f in M]); assert len(M)==4
for i,f in list(enumerate(level(M,False)))[1:]: save(B/f'radiologist_turn{i}.webp',small(f,.82))
z=R('the radiologist, second phase'); c=520+int(np.argmin((z[:,520:600].max(2)>11).sum(0))); z[:,c-1:c+2]=0          # the first two touch: parted at the thinnest place
Z=figures(z); print('second',[f.shape for _,_,f in Z]); assert len(Z)==4; Z3=level(Z[:3],False)
for n,f in zip(('bore','bore_open','bore_shut'),Z3): save(B/f'{n}.webp',small(f,.82))
bg=R('fight background')
# ---- on their islands ----
save(I/'technician.webp',small(T[3][2],.40),92); save(I/'technician_down.webp',small(T[4][2],.40),92); save(I/'radiologist.webp',small(Q[3][2],.50),92); f=small(Z[3][2],.50); f[...,:3]=(f[...,:3]*np.float32([.62,.55,.50])).astype(np.uint8); save(I/'radiologist_down.webp',f,92)
# ---- the end, in three pictures ----
def over(im,f,cx,foot,k,dim=1.,turn=0.):
    f=small(f,k); h,w=f.shape[:2]
    if turn: q=cv2.getRotationMatrix2D((w/2,h),turn,1); q[:,2]+=(60,60); f=cv2.warpAffine(f,q,(w+120,h+90)); h,w=f.shape[:2]; foot+=30
    x,y=int(cx-w/2),int(foot-h); x0,y0,x1,y1=max(0,x),max(0,y),min(im.shape[1],x+w),min(im.shape[0],y+h); g=f[y0-y:y1-y,x0-x:x1-x]; a=(g[...,3:]>127); im[y0:y1,x0:x1]=np.where(a,g[...,:3]*dim,im[y0:y1,x0:x1]).astype(np.uint8); return im
room=lambda d:(cv2.resize(bg[150:941,470:1202],(600,648),interpolation=cv2.INTER_AREA)*d).astype(np.uint8)
a=over(room(1.),Z3[1],300,610,.92); g=np.zeros_like(a,np.float32); cv2.circle(g,(300,350),70,(255,236,206),-1); a=np.clip(a+cv2.GaussianBlur(g,(0,0),60)*.55,0,255).astype(np.uint8); save(O/'isle_fall0.webp',a)
save(O/'isle_fall1.webp',over(room(.72),Z3[2],300,620,.90,.86)); save(O/'isle_fall2.webp',over(room(.38),Z3[2],300,640,.86,.42,-4))
# ---- the fight background for a phone: its walls stand at the edges, so the empty middle is pulled together and the walls keep their shape ----
def narrow(im,w,p): H,W=im.shape[:2]; v=np.linspace(-1,1,w,dtype=np.float32); X=(W/2)*(1+v+p*np.sin(np.pi*v)/np.pi); X=np.clip(X,0,W-1).astype(np.float32); return cv2.remap(im,np.tile(X,(H,1)),np.repeat(np.arange(H,dtype=np.float32)[:,None],w,1),cv2.INTER_LINEAR)
save(B/'isles.webp',narrow(bg,980,.42),86); save(B/'isles_wide.webp',bg,82)
