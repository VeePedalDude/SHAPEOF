#!/usr/bin/env python3
"""One sheet per character with four true directions, so arms stay on the right side of the body through a full turn.
Rows: down-left, down-right, up-left, up-right. Columns: idle, step1, step2. Cell 144x128. Run after make_backs.py, from the repo root.
Sides come from KC's character select art: Mara's tentacle is her LEFT arm; Morgan drags with the RIGHT and holds the book in the LEFT;
Daniel's plumb bob is tied to his LEFT wrist."""
import sys, cv2, numpy as np
from scipy import ndimage as ndi
from make_backs import A,X,Y,LINE,CREAM,ROBE,poly,oval,line,tone,cloth,seam,edge
def load(n,k): a=cv2.cvtColor(cv2.imread(f'{A}{n}/{n}{k}_sheet.png',-1),cv2.COLOR_BGRA2RGBA); return [a[:,i*144:i*144+144].copy() for i in range(3)]
def piece(im,m): p=np.zeros_like(im); m=m&(im[...,3]>0); p[m]=im[m]; return p
def put(p,dx,dy,flip=None):
    """Move a cut-out; flip = the column it is mirrored around first."""
    q=np.zeros_like(p); yy,xx=np.nonzero(p[...,3]); nx=(2*flip-xx if flip is not None else xx)+dx; ny=yy+dy; ok=(nx>=0)&(nx<144)&(ny>=0)&(ny<128); q[ny[ok],nx[ok]]=p[yy[ok],xx[ok]]; return q
def over(a,b): o=a.copy(); m=b[...,3]>0; o[m]=b[m]; return o

# ---- Mara: the tentacle arm is lifted off one side and hung on the other ----
ARM=[((20,60),(38,59),(54,40),(59,43),(62,50),(64,59),(59,66),(56,72),(51,73),(51,95),(20,95))]*3
ARM[1]=((10,60),(35,59),(51,41),(56,44),(59,52),(62,59),(58,66),(55,74),(48,74),(46,96),(10,96))
def mara(im,f,behind):
    m=poly(*ARM[f]); arm=piece(im,m); body=im.copy(); body[m]=0; sx=(0,-3,0)[f]; sy=(0,2,0)[f]
    bound=poly((61+sx,47+sy),(68+sx,46+sy),(70+sx,60+sy),(70+sx,70+sy),(64+sx,70+sy),(59+sx,62+sy),(58+sx,53+sy)); under=np.zeros_like(im)      # the other arm, strapped across
    if behind: tone_m=bound; cloth(body,tone_m&~((body[...,3]>0)&(Y<54+sy)),CREAM,81+f,67+sx,8,-.5,.60,.62); seam(body,tone_m,tone_m&(Y>=54+sy)&(X<66+sx)); body=over(body,under)
    else: cloth(under,bound,CREAM,81+f,68+sx,9,-.5,.55,.62); seam(under,bound,bound); body=over(under,body)
    if behind: r=over(put(arm,34+sx,2+sy-(0,2,0)[f],60),body)
    else: r=over(body,put(arm,31+sx+(0,5,0)[f],5,60))
    edge(r); return r

# ---- Morgan: which hand is on the floor, which hand has the book ----
REACH=[((22,88),(38,90),(41,79),(51,79),(51,93),(45,106),(22,106)),((14,100),(36,100),(41,86),(51,86),(50,98),(42,120),(14,120)),((40,98),(50,98),(50,82),(63,82),(64,98),(63,114),(40,114))]
BOOK=[(66,71,92,96),(81,73,107,100),(79,70,104,98)]
def lift(im,f):
    m=poly(*REACH[f])&(im[...,3]>0); L=im[...,:3].astype(int); skin=m&(L[...,0]>120)&(L[...,0]-L[...,2]>28); m&=ndi.binary_dilation(skin,iterations=2); arm=piece(im,m); b=im.copy(); b[m]=0
    if f==0: b[(X<44)&(Y>84)]=0
    edge(b); return b,arm
def morgan_front(im,f):
    b,arm=lift(im,f); x0,y0,x1,y1=BOOK[f]; c=b[y0:y1,x0:x1].copy(); fl=c[:,::-1]; g=(fl[...,3]>0)&(c[...,3]>0); keep=c.copy(); c[g]=fl[g]; c[:7,-6:]=keep[:7,-6:]; b[y0:y1,x0:x1]=c
    dx,dy=((38,14),(46,8),(34,13))[f]; a=put(arm,dx,dy); yy,xx=np.nonzero(a[...,3]); top=yy.min(); tx=xx[yy<top+4].mean()
    r=over(b,a); cuff=poly((tx-9,top-7),(tx+5,top-10),(tx+10,top-1),(tx+8,top+6),(tx,top+8),(tx-8,top+5)); cloth(r,cuff,ROBE,91+f,tx,9,-.8,.7,.5); seam(r,cuff,cuff); edge(r); return r

# ---- Daniel: facing right, the near wrist is the bare one ----
def daniel_front(im,f):
    L=im[...,:3].astype(int); m=(im[...,3]>0)&(L[...,0]-L[...,1]>45)&(L[...,1]<70)&(X>70+(0,-3,0)[f])&(Y>46)&(Y<70); r=im.copy()
    c=L[~m&(im[...,3]>0)&(L[...,0]>150)&(Y>52)&(Y<64)&(X<76)]; pal=np.unique(c,axis=0); pal=pal[np.argsort(pal.sum(1))]
    v=np.clip((L.sum(2)-90)/300,0,.99); r[m,:3]=pal[(v*len(pal)).astype(int)][m]; low=m&(Y>62); r[low,:3]=(42,28,24); return r

flip=lambda a:a[:,::-1]
for n in('mara','daniel','morgan'):
    F,B=load(n,''),load(n,'_back'); rows=[]
    for f in range(3):
        a,b=F[f],B[f]
        if n=='mara': v=(mara(a,f,False),flip(a),b,flip(mara(b,f,True)))
        elif n=='daniel': v=(a,flip(daniel_front(a,f)),b,flip(b))
        else: v=(a,flip(morgan_front(a,f)),lift(b,f)[0],flip(b))
        rows.append(np.vstack(v))
    s=np.hstack(rows); cv2.imwrite(f'{A}{n}/{n}_turn_sheet.png',cv2.cvtColor(s,cv2.COLOR_RGBA2BGRA))
    if len(sys.argv)>1:
        k=s[...,3:]/255.; q=(s[...,:3]*k+np.array([112,102,88])*(1-k)).astype(np.uint8); cv2.imwrite(f'{sys.argv[1]}/turn_{n}.png',cv2.resize(cv2.cvtColor(q,cv2.COLOR_RGB2BGR),None,fx=3,fy=3,interpolation=cv2.INTER_NEAREST))
