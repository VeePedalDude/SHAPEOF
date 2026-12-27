"""The quiet part of the light (KC: polish, the look stays): the dark where walls, floor and furniture meet, red thrown on walls by blood, wet blood that shines, and the beams under each wall tube.
Worked out here once; opening/light.js draws the beams, with drifting haze, as bright as their lamp is at that moment."""
import cv2, numpy as np
UP=14.7
CORNER=1.; BLEED=.16; WET=.34; BEAM=1.                                           # 0 turns one off, more is stronger

def shade(PA,PB,PZ,PN,walls,props,stains):
    """What to multiply the level by, r g b last, blue first."""
    ao=np.zeros(PN.shape,np.float32); fl=PN==0; wall=(PN==1)|(PN==2); add=lambda m,v:ao.__setitem__(m,1-(1-ao[m])*(1-np.clip(v[m]*CORNER,0,1)))
    def there(w,t): i=np.floor((t-w[2])*12).astype(int); ok=(i>=0)&(i<len(w[3])); r=np.zeros(t.shape,bool); r[ok]=w[3][i[ok]]; return r
    for w in walls:
        X,T=(PA,PB) if w[0]=='a' else (PB,PA); d=X-w[1]; m=(d>-.02)&(d<2.2)
        if not m.any(): continue
        m&=there(w,T); v=.40*np.exp(-np.maximum(d,0)/.30)+.13*np.exp(-np.maximum(d,0)); add(m&fl,v); add(m&(PN==(2 if w[0]=='a' else 1)),v*.85)      # the floor beside it, and the wall that meets it
    add(wall,.30*np.exp(-PZ/3.2)+.10*np.exp(-PZ/12))
    for _,a,b,r,h in props:
        if h<=0: continue
        d=np.hypot(PA-a,PB-b)-r; add((d<1.4)&(fl|(wall&(PZ<h))),.30*np.exp(-np.maximum(d,0)/.28)+.08*np.exp(-np.maximum(d,0)/.8))
    k=(1-np.clip(ao,0,.62))[...,None]*np.ones(3,np.float32); red=np.zeros(PN.shape,np.float32)
    for a,b,r in stains: d=np.hypot(PA-a,PB-b); m=wall&(d<r+1.6); red[m]=np.maximum(red[m],np.exp(-np.maximum(d[m]-r*.6,0)/.7)*np.exp(-PZ[m]/9))
    return k*(1-red[...,None]*BLEED*np.array([1.,1.,-.35],np.float32))

def wet(img,PN,dry):
    """How much each spot shines: fresh blood on the floor, in small broken pieces. dry = rooms whose whole floor is red."""
    m=(PN==0)&~dry&(img[...,2]-np.maximum(img[...,0],img[...,1])>34); yy,xx=np.mgrid[0:img.shape[0],0:img.shape[1]]; q=np.sin(xx*12.9898+yy*78.233)*43758.5453; q-=np.floor(q); return np.where(m,WET*np.clip((q-.45)*2.6,0,1),0).astype(np.float32)

def beams(PA,PB,PZ,PN,lamps,data,origin,path):
    """One beam for each tube on a wall, looked at through the air between you and whatever is behind it. Half size, packed in one picture; says in data where each one is."""
    H,W=PN.shape; yy,xx=np.mgrid[0:H,0:W]; by={tuple(round(float(k),2) for k in q['pos']):q for q in lamps if 'pos' in q}; tiles=[]
    for L in data:
        q=by.get(tuple(L['pos']))
        if not q or q.get('painted') or not q['plane'] or q['mood']=='dead': continue
        la,lb,lz=q['pos']; x=int(round((la-lb)*12+origin[0]))//2*2; y=int(round((la+lb)*6+origin[1]-lz))//2*2; s=slice(max(0,y-26),min(H,y+112)//2*2),slice(max(0,x-92),min(W,x+92)//2*2); a0,b0,z0,n=PA[s],PB[s],PZ[s],PN[s]; tot=np.zeros(a0.shape,np.float32)
        for c in np.arange(0,4.2,.07):
            o,t=(a0+c-la,b0+c-lb) if q['plane']=='a' else (b0+c-lb,a0+c-la); dz=(lz-z0-12*c)/UP; al=o*.68+dz*.733; pe=np.hypot(o*.733-dz*.68,np.maximum(0,np.abs(t)-q['half'])); far=np.maximum(al,0)
            k=np.clip((1.12-pe/(.05+.34*far))/.42,0,1); tot+=.07*k*k*(3-2*k)/(1+(far/2.3)**2)*np.clip(al/.10+.5,0,1)*np.clip((4.6-al)/2.6,0,1)*(.55+.45*np.cos(t/(q['half']+.30*far)*11+.6))*(o>-.03)
        e=np.minimum(np.minimum(xx[s]-s[1].start,s[1].stop-1-xx[s]),np.minimum(yy[s]-s[0].start,s[0].stop-1-yy[s]))/10; v=(1-np.exp(-tot*2.6*q['v']*BEAM))*np.clip(e,0,1)*np.select([n==3,n<0],[.12,.75],1.)          # furniture stays crisp; over the dark outside the room it shows best
        rgb=v[...,None]*np.array(q['c'],np.float32)[::-1]*225; tiles.append((L,s[1].start,s[0].start,cv2.resize(rgb,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)))
    x=y=row=0; sheet=np.zeros((4096,1024,3),np.float32)
    for L,X,Y,t in tiles:
        h,w=t.shape[:2]
        if x+w>1024: x=0; y+=row; row=0
        sheet[y:y+h,x:x+w]=t; L['air']=[int(X),int(Y),w,h,x,y]; x+=w+2; row=max(row,h+2)
    cv2.imwrite(str(path),np.clip(sheet[:y+row],0,255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]); print('beams',len(tiles),sheet[:y+row].shape)
