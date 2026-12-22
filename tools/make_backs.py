#!/usr/bin/env python3
"""Paints the back view of each walking sprite over its front view, so size, colours and steps match exactly.
Interpreted by Claude at KC's request (2026-12-22). Run from the repo root.
Writes assets/art/characters/NAME/NAME_back_sheet.png (idle, step1, step2; facing up-left)."""
import cv2, numpy as np
from scipy import ndimage as ndi
A='assets/art/characters/'; Y,X=np.mgrid[0:128,0:144].astype(float); LINE=(13,10,12)
HAIR=[(13,10,12),(22,14,13),(35,22,20),(49,31,26),(63,40,33),(77,51,42),(90,62,51),(104,74,60)]
CREAM=[(70,51,43),(111,85,69),(146,118,95),(177,147,120),(191,161,133),(204,175,146),(214,185,155),(223,194,164),(229,203,174)]
SHELL=[(13,10,12),(35,22,18),(53,37,31),(70,51,43),(89,69,60),(111,85,69),(128,102,84),(146,118,95)]
ROBE=[(22,14,13),(35,22,20),(49,31,26),(63,40,33),(78,43,32),(92,53,37),(104,59,40),(113,66,43)]
SHIRT=[(60,41,33),(94,68,58),(136,100,84),(155,118,98),(174,146,122),(202,170,142),(214,177,152),(220,190,164),(227,201,175)]
SKIN=[(94,68,58),(136,100,84),(174,128,107),(192,141,119),(202,157,133)]
rnd=lambda s:np.random.default_rng(s)
def poly(*p): m=np.zeros((128,144),np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],1); return m>0
def oval(cx,cy,rx,ry): return ((X-cx)/rx)**2+((Y-cy)/ry)**2<=1
def line(im,ok,p,c,w=1): m=np.zeros((128,144),np.uint8); cv2.polylines(m,[np.array(p,np.int32)],False,1,w); im[(m>0)&ok,:3]=c
def tone(im,m,v,ramp,seed,grain=.05): v=np.clip(v+rnd(seed).normal(0,grain,v.shape),0,.999); im[m,:3]=np.array(ramp,np.uint8)[(v*len(ramp)).astype(int)][m]; im[m,3]=255
def noise1(u,seed): t=rnd(seed).random(4096); i=np.floor(u).astype(int); f=u-i; return t[i%4096]*(1-f)+t[(i+1)%4096]*f
def hair(im,m,src,box,shade,lean=0):
    """Fills m with strands copied from drawn hair in box (x0, y0, x1, y1) of src, folded so no seam shows."""
    x0,y0,x1,y1=box; q=src[y0:y1,x0:x1].astype(int); ok=(q[...,3]>0)&(q[...,0]-q[...,2]<38)&(q[...,0]<120)
    i=ndi.distance_transform_edt(~ok,return_distances=False,return_indices=True); q=q[i[0],i[1],:3]; h,w=q.shape[:2]
    yy=Y.astype(int)-y0; xx=X.astype(int)-x0+np.round(lean*(Y-y0)).astype(int); col=np.floor_divide(xx,w); yy=yy+col*11
    fx=np.where(col%2,w-1-xx%w,xx%w); fy=np.where((yy//h)%2,h-1-yy%h,yy%h); c=q[fy,fx]
    pal=np.array(HAIR); k=np.abs(c[...,None,:]-pal).sum(-1).argmin(-1); lvl=np.clip(np.round(k*np.clip(shade,.3,1.2)+(rnd(5).random(Y.shape)-.5)*.4),0,len(pal)-1).astype(int)
    flat=ndi.uniform_filter(np.where(m,lvl,3).astype(float),5)<1.3; alt=pal[np.clip(np.roll(k,(9,13),(0,1))-1,1,5)]      # never a solid black patch
    im[m,:3]=np.where(flat[...,None],alt,pal[lvl])[m]; im[m,3]=255
def cloth(im,m,ramp,seed,cx,w,slant=.35,base=.72,wrinkle=.17):
    """Rounded cloth, lit from the upper left, with slanting folds."""
    n=(X-cx)/w; v=base-.30*np.clip(n+.15,-1,1)**2-.14*n; k=noise1((Y+X*slant)/3.1+40,seed); tone(im,m,v+wrinkle*(k-.5)*2*(noise1((X-Y*.4)/9+60,seed+1)*.7+.3),ramp,seed)
def trim(im,m): im[m]=0
def edge(im):
    """Close the outline again after anything was cut away."""
    s=im[...,3]>0; lab,n=ndi.label(s,np.ones((3,3)))
    if n>1:
        z=ndi.sum(s,lab,range(1,n+1))
        for i in range(n):
            if z[i]<12: im[lab==i+1]=0
    s=im[...,3]>0; im[s&~ndi.binary_erosion(s),:3]=LINE
def seam(im,m,ok): im[(m&~ndi.binary_erosion(m))&ok,:3]=LINE     # dark line around a painted part

def mara(im,f):
    dy=(0,2,0)[f]; dx=(0,-3,0)[f]; s=im[...,3]>0; x,y=lambda v:v+dx,lambda v:v+dy
    body=poly((x(64),y(52)),(x(84),y(48)),(x(97),y(48)),(x(100),y(58)),(x(98),y(68)),(x(94),y(73)),(x(66),y(73)),(x(62),y(62)))&s
    cloth(im,body,CREAM,11+f,x(80),21,.25)
    for p in(((66,54),(92,73)),((92,50),(66,73))): line(im,body,[(x(a),y(b)) for a,b in p],(35,22,18),5); line(im,body,[(x(a),y(b)) for a,b in p],(99,62,40),3); line(im,body,[(x(a),y(b)-1) for a,b in p],(128,102,84),1)
    im[oval(x(79),y(62.5),4,4)&body,:3]=(35,22,18); im[oval(x(79),y(62.5),2.6,2.6)&body,:3]=(155,105,65); im[oval(x(78.4),y(62),1.2,1.2)&body,:3]=(221,175,118)
    line(im,body,[(x(92),y(54)),(x(93),y(62)),(x(91),y(71))],(70,51,43),1)                                # near arm, bound to the side
    belt=poly((x(63),y(71)),(x(96),y(71)),(x(96),y(74)),(x(63),y(74)))&s; tone(im,belt,np.full(Y.shape,.4),SHELL,3); im[belt&(Y==y(71)),:3]=LINE
    ear=oval(x(90.5),y(41),7.2,9)
    h=oval(x(73.5),y(36),18.2,18.4)&s&~ear; a,b=(X-x(68))/21,(Y-y(29))/22; tone(im,h,.80-.62*np.hypot(a,b)**1.3,SHELL,21+f,.035); seam(im,h,s)
    for o,c in((0,(155,105,65)),(1,(35,22,18))): line(im,h,[(x(77)+o,y(18)),(x(75)+o,y(28)),(x(74)+o,y(40)),(x(75)+o,y(54))],c,1)     # seam down the back of the helmet
    line(im,h,[(x(56),y(33)),(x(66),y(37)),(x(76),y(38)),(x(86),y(37))],(35,22,18),4); line(im,h,[(x(56),y(33)),(x(66),y(37)),(x(76),y(38)),(x(86),y(37))],(99,62,40),2)   # strap between the ear pads
    for a in(23,29,45,50):
        if h[int(y(a)),int(x(72))]: im[int(y(a)),int(x(72)),:3]=(194,139,85); im[int(y(a)),int(x(79)),:3]=(155,105,65)
    c=poly((x(62),y(50)),(x(86),y(50)),(x(85),y(54)),(x(64),y(54)))&s&~ear; tone(im,c,.55-.012*np.abs(X-x(72))-.1*(Y-y(51)),SHELL,5); im[c&(Y==y(54)),:3]=LINE; im[c&(Y==y(51))&(X.astype(int)%4==0),:3]=(155,105,65)

def daniel(im,f):
    dy=(0,2,3)[f]; dx=(0,-3,0)[f]; x,y=lambda v:v+dx,lambda v:v+dy; keep=im.copy(); L=keep[...,:3].astype(int)
    drawn=(keep[...,3]>0)&(X<x(60))&(Y<y(48))&(L[...,0]<100)                                              # hair that is already there
    head=oval(x(59.5),y(28.5),21,18.6)
    trim(im,(X>x(66))&(Y<y(34))&~head&(X<x(86))&(Y-y(27)<(X-x(77))*.75))                                  # nose and chin
    trim(im,(X<x(66))&(Y>y(47))&(Y<y(63))&~drawn)                                                        # the hands are in front of him now
    s=im[...,3]>0
    back=poly((x(66),y(46)),(x(76),y(32)),(x(83),y(28)),(x(89),y(32)),(x(90),y(45)),(x(89),y(56)),(x(91),y(66)),(x(71),y(65)),(x(66),y(57)))
    fore=poly((x(78),y(56)),(x(90),y(56)),(x(93),y(67)),(x(78),y(67)))&s; back|=fore&(L[...,0]-L[...,2]>38)
    cloth(im,back,SHIRT,31+f,x(76),19,-.9,.70,.42)
    line(im,back,[(x(81),y(35)),(x(83),y(45)),(x(82),y(56)),(x(81),y(64))],SHIRT[2],2); line(im,back,[(x(80),y(35)),(x(81),y(45)),(x(80),y(56))],SHIRT[8],1)     # spine under the shirt
    line(im,back|s,[(x(88),y(36)),(x(89),y(46)),(x(88),y(55)),(x(90),y(65))],SHIRT[0],1)                  # where the near sleeve starts
    seam(im,back,back&(X<x(80)))
    belt=poly((x(70),y(64)),(x(97),y(66)),(x(96),y(69)),(x(70),y(67)))&(im[...,3]>0); tone(im,belt,np.full(Y.shape,.40),HAIR,4); line(im,im[...,3]>0,[(x(70),y(64)),(x(96),y(65))],LINE,1)
    col=poly((x(72),y(44)),(x(80),y(31)),(x(86),y(30)),(x(77),y(46))); tone(im,col,.95-.02*(Y-y(30)),SHIRT,8,.03); seam(im,col,col)
    line(im,np.ones_like(col),[[(x(66),y(62)),(x(66),y(74))],[(66,64),(60,67),(56,71)],[(68,66),(63,70),(59,76)]][f],(143,39,39),1); im[...,3][(im[...,:3]==(143,39,39)).all(2)]=255
    h=head|((keep[...,3]>0)&(X<x(60))&(Y<y(48))); im[drawn]=keep[drawn]; new=h&~drawn|((im[...,3]>0)&(L[...,0]>100)&(Y<y(24))&(X<x(76)))
    hair(im,new,keep,(x(39),y(14),x(56),y(42)),1.05-.22*np.clip((X-x(66))/16,0,1)-.012*np.maximum(Y-y(34),0))
    nape=oval(x(75.5),y(40),4.5,4)&~h; tone(im,nape,.75-.05*(Y-y(38)),SKIN,7); seam(im,nape,nape&(Y>y(41)))
    for k in range(9): line(im,np.ones_like(h),[(x(64)+k*2,y(45)-k*1.3),(x(63)+k*2.1,y(48)-k*1.2+k%3)],HAIR[1+k%3],1); 
    im[...,3][(X>x(60))&(X<x(84))&(Y>y(34))&(Y<y(52))&(im[...,:3].sum(2)>0)]=255

def morgan(im,f):
    src=im.copy(); s=im[...,3]>0; L=im[...,:3].astype(int); rx,ry=((63,27),(59,38),(60,26))[f]; lo=(107,105,103)[f]
    robe=(poly((66,66),(90,62),(92,78),(94,98),(96,108),(78,108),(62,103),(56,92)),
          poly((80,72),(104,70),(108,84),(112,104),(92,105),(78,99),(70,88)),
          poly((74,64),(100,62),(104,78),(108,98),(108,106),(90,103),(76,96),(68,84)))[f]&s
    cx=(80,98,94)[f]; cloth(im,robe,ROBE,61+f,cx,26,-1.1,.62,.55)
    for o in(-15,-6,4,13): line(im,robe,[(cx+o*.5,lo-40),(cx+o*.9+1,lo-20),(cx+o*1.2,lo)],ROBE[0],1); line(im,robe,[(cx+o*.5-1,lo-38),(cx+o*.9,lo-20),(cx+o*1.2-1,lo-2)],ROBE[6],1)   # folds down the back
    hem=robe&~ndi.binary_erosion(robe)&(Y>lo-12); im[hem,:3]=LINE
    tips=(((46,36),(48,74),(53,86),(57,79),(61,93),(66,82),(70,95),(75,83),(80,92),(84,80),(89,84),(91,68),(88,50),(76,33),(56,32)),
          ((40,48),(46,84),(52,94),(57,84),(62,95),(68,85),(74,94),(80,84),(86,92),(91,80),(98,84),(103,72),(100,56),(82,43),(52,42)),
          ((42,34),(48,74),(54,87),(60,77),(65,89),(71,79),(77,90),(83,79),(90,86),(95,73),(101,74),(103,58),(94,45),(76,31),(52,31)))[f]
    h=poly(*tips)&s; skin=(L[...,0]>125)&(L[...,0]-L[...,2]>30)
    near=ndi.binary_dilation(skin&h,iterations=5)|((X>rx-9)&(Y>ry+18)); near&=h; near=ndi.binary_opening(ndi.binary_closing(near,iterations=3)|(skin&h),iterations=1)|(skin&h); near&=~((X<(50,46,64)[f])&(Y>(80,88,82)[f]))
    im[(ndi.shift(near.astype(float),(3,2),order=0)>0)&robe&~near,:3]=ROBE[0]
    hair(im,near,src,((60,28,80,56),(62,40,84,64),(63,27,85,50))[f],1.04-.16*np.clip((X-rx-6)/26,0,1)-.004*np.maximum(Y-ry-20,0),-.12)
    im[near&~ndi.binary_erosion(near)&(ndi.shift(robe.astype(float),(-1,0),order=0)>0)&(Y>ry+38),:3]=LINE

if __name__=="__main__":
    out=[]
    for n,paint in(('mara',mara),('daniel',daniel),('morgan',morgan)):
        a=cv2.cvtColor(cv2.imread(f'{A}{n}/{n}_sheet.png',-1),cv2.COLOR_BGRA2RGBA); fr=[]
        for f in range(3): im=a[:,f*144:f*144+144].copy(); paint(im,f); edge(im); fr.append(im)
        b=np.hstack(fr); cv2.imwrite(f'{A}{n}/{n}_back_sheet.png',cv2.cvtColor(b,cv2.COLOR_RGBA2BGRA)); out+=[a,b]
    def pic(p):
        r=[]
        for i in range(0,6,2): r.append(np.hstack([out[i],out[i+1]]))
        v=np.vstack(r); k=v[...,3:]/255.; v=(v[...,:3]*k+np.array([112,102,88])*(1-k)).astype(np.uint8); cv2.imwrite(p,cv2.resize(cv2.cvtColor(v,cv2.COLOR_RGB2BGR),None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST))
    import sys
    if len(sys.argv)>1: pic(sys.argv[1])
