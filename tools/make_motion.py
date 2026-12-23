#!/usr/bin/env python3
"""Makes the walking and standing animation from the three drawn poses, without repainting anyone. Run after make_turns.py, from the repo root.
In: assets/art/characters/NAME/NAME_turn_sheet.png (3 poses x 4 directions). Out: game/title/opening/turn_NAME.png: 12 standing frames, then 8 walking ones, same 4 rows, cell 144x128.
In-between steps are the drawn poses pulled part of the way toward each other, row by row, whole pixels only. Loose parts (Mara's tentacle, Daniel's plumb bob, Morgan's hair) are lifted off and moved on their own."""
import sys, cv2, numpy as np
from scipy import ndimage as ndi
IDLE,WALK=12,8; W,H=144,128; Y,X=np.mgrid[0:H,0:W]; A='assets/art/characters/'; OUT='game/title/opening/'
wave=lambda i,n,p=0.:np.sin(2*np.pi*(i/n+p))

def loose(im,name):
    """The part that swings, as a mask, and where it hangs from."""
    r,g,b,a=(im[...,i].astype(int) for i in range(4)); on=a>0
    if name=='mara':
        red=on&(r-g>38)&(r>70)&(b<g+45)&(Y>34); l,n=ndi.label(ndi.binary_dilation(red,iterations=1)&on)
        if not n: return None
        k=1+np.argmax(ndi.sum(red,l,range(1,n+1))); core=l==k; m=core|(ndi.binary_dilation(core,iterations=1)&on&(np.maximum(r,g)<58)); ys,xs=np.nonzero(core); i=np.argsort(ys)[:12]; return m,(xs[i].mean(),ys[i].mean())
    if name=='daniel':
        gold=on&(r>120)&(g>75)&(b<95)&(r-b>70)&(Y>50)&(Y<100); string=on&(r-g>45)&(g<75)&(Y>50)&(Y<100); l,n=ndi.label(ndi.binary_dilation(gold,iterations=2))
        if not n: return None
        k=1+np.argmax(ndi.sum(gold,l,range(1,n+1))); ys,xs=np.nonzero(gold&(l==k)); cx,top,bot=xs.mean(),ys.min(),ys.max()
        line=string&(abs(X-cx)<13)&(Y<=top+2)&(Y>=top-18); l2,_=ndi.label(ndi.binary_dilation(line,iterations=1)); tip=l2[max(0,top-3):top+2,int(cx)-5:int(cx)+6]; ks=[q for q in np.unique(tip) if q]; line&=np.isin(l2,ks) if ks else True
        wide=np.array([line[y].sum() for y in range(H)]); ys=[y for y in range(top-18,top+2) if 0<wide[y]<=5]; first=top
        for y in range(top+1,top-18,-1):                  # up the string until it reaches the wrist
            if wide[y]>5 or (y<top-2 and wide[y]==0): break
            first=y
        s=line&(Y>=first+1); ax=np.nonzero(line[first])[0]; at=(ax.mean() if len(ax) else cx,first); dark=on&(np.maximum(r,g)<62)
        near=ndi.binary_dilation(l==k,iterations=3)&(Y>=top-2); m=s|(ndi.binary_dilation(s,iterations=1)&dark&(Y>=first+1))|(near&on&(dark|((r-b>38)&(r>95)&(g>48)&(r-g<75)))); m|=ndi.binary_dilation(gold&(l==k),iterations=1)&on&(gold|dark); return m,at
def lift(im,m):
    """Takes a part off and closes the hole it leaves inside the body."""
    p=np.zeros_like(im); p[m]=im[m]; b=im.copy(); b[m]=0; solid=ndi.binary_closing(np.pad(b[...,3]>0,6),iterations=3)[6:-6,6:-6]; hole=m&solid
    if hole.any(): i=ndi.distance_transform_edt(b[...,3]==0,return_distances=False,return_indices=True); b[hole]=b[i[0][hole],i[1][hole]]
    l,n=ndi.label(b[...,3]>0,np.ones((3,3))); size=ndi.sum(b[...,3]>0,l,range(1,n+1)); b[np.isin(l,1+np.nonzero(size<40)[0])]=0          # crumbs
    return b,p
def moved(p,dx,dy):
    """Pulls a loose part by a smooth field (dx, dy for every pixel), sampling whole pixels so it stays crisp."""
    m=p[...,3]>0
    if not m.any(): return p
    d,i=ndi.distance_transform_edt(~m,return_indices=True); fx,fy=dx[i[0],i[1]],dy[i[0],i[1]]; sx,sy=np.round(X-fx).astype(int),np.round(Y-fy).astype(int); ok=(sx>=0)&(sx<W)&(sy>=0)&(sy<H)&(d<8); o=np.zeros_like(p); o[ok]=p[sy[ok],sx[ok]]; return o
def over(a,b): o=a.copy(); m=b[...,3]>0; o[m]=b[m]; return o

def shape(im):
    """Top, bottom, and the middle, left and right edge of the figure on every row, smoothed. The feet (or the board) count as one solid piece."""
    on=im[...,3]>0; ys=np.nonzero(on.any(1))[0]; t,b=ys[0],ys[-1]; l=np.zeros(H); r=np.zeros(H)
    for y in range(t,b+1): xs=np.nonzero(on[y])[0] if on[y].any() else xs; l[y],r[y]=xs[0],xs[-1]
    l[:t],l[b:]=l[t],l[b]; r[:t],r[b:]=r[t],r[b]; c=ndi.gaussian_filter1d((l+r)/2,4); z=int(b-.17*(b-t)); xs=np.nonzero(on[z:b+1].any(0))[0]; l[z:],r[z:]=xs[0],xs[-1]; return t,b,c,ndi.gaussian_filter1d(l,5),ndi.gaussian_filter1d(r,5),z
def toward(a,sa,sb,k,soft=.16):
    """Pose a, pulled k of the way to pose b. The left edge moves by its own amount and the right by its own, so boots slide without stretching."""
    ta,ba=sa[:2]; tb,bb=sb[:2]; t,b=ta+(tb-ta)*k,ba+(bb-ba)*k; u=np.clip((np.arange(H)-t)/(b-t),-.1,1.1); ya=ta+u*(ba-ta); yb=tb+u*(bb-tb); g=lambda v,y:np.interp(y,np.arange(H),v)
    dl,dr=(np.clip((g(sb[n],yb)-g(sa[n],ya))*k,-14,14) for n in(3,4)); z=int(np.interp(sa[5],ya,np.arange(H))); dl[z:],dr[z:]=dl[min(z+2,H-1)],dr[min(z+2,H-1)]; m=(g(sa[3],ya)+dl+g(sa[4],ya)+dr)/2; w=np.maximum(3,(g(sa[4],ya)+dr-g(sa[3],ya)-dl)*soft)
    q=np.clip((X-m[:,None])/(2*w[:,None])+.5,0,1); sx=np.round(X-(dl[:,None]*(1-q)+dr[:,None]*q)).astype(int); sy=np.repeat(np.round(ya).astype(int)[:,None],W,1); ok=(sx>=0)&(sx<W)&(sy>=0)&(sy<H); o=np.zeros_like(a); o[ok]=a[sy[ok],sx[ok]]; return o,None
def breathe(im,i,name,row):
    """One breath over the standing frames: the chest fills, the head rides on it, the feet stay put."""
    t,b,c=shape(im)[:3]; q=(wave(i,IDLE,-.25)+1)/2; tall=b-t; hip,neck={'mara':(.52,.36),'daniel':(.50,.40),'morgan':(.78,.45)}[name]; u=(np.arange(H)-t)/tall
    up=q*1.6*np.clip((hip-u)/(hip-neck),0,1); sy=np.round(np.arange(H)+up).astype(int).clip(0,H-1); wide=1+.045*q*np.exp(-((u-(hip+neck)/2)/.11)**2); lean=.7*wave(i,IDLE,.1)*np.clip((neck-u)/neck,0,1)*(1.5 if name=='morgan' else 1)
    sx=np.round(c[:,None]+(X-lean[:,None]-c[:,None])/wide[:,None]).astype(int).clip(0,W-1); o=im[np.repeat(sy[:,None],W,1),sx]; return o,-q*1.6
def swing(p,at,name,i,n,walk,side):
    """The loose part's own movement. at = where it hangs from."""
    d=np.hypot(X-at[0],Y-at[1]); far=np.clip(d/46,0,1.2)
    if name=='mara':                                      # a slow wave runs down the tentacle and the tip curls
        s=1.0 if not walk else 1.25; k=d/30; dx=s*(3.1*far*np.sin(2*np.pi*(i/n-k*.45))+1.2*far**2*np.sin(4*np.pi*(i/n)-k*2)); dy=s*(2.1*far*np.sin(2*np.pi*(i/n-k*.45)+1.2)-1.3*far**2); return moved(p,dx,dy)
    ang=(.10 if not walk else .34)*wave(i,n if not walk else n,.12); return moved(p,-np.sin(ang)*(Y-at[1]),(np.cos(ang)-1)*(Y-at[1])*.6)          # a weight on a string
def hair(im,i,n,walk):
    """Morgan's hair hangs a little behind whatever the head does."""
    t,b,c=shape(im)[:3]; u=(np.arange(H)-t)/(b-t); r,g,bl=(im[...,k].astype(int) for k in range(3)); dark=(im[...,3]>0)&(r<95)&(r-bl<42); a=np.clip((u-.12)/.4,0,1)*np.clip((.72-u)/.2,0,1); out=im.copy()
    dx=np.round((1.0 if not walk else 1.7)*a[:,None]*np.sin(2*np.pi*(i/n)-u[:,None]*5)+0*X).astype(int); sx=(X-dx).clip(0,W-1); src=im[Y,sx]; m=dark&(dx!=0)&dark[Y,sx]; out[m]=src[m]; return out

for name in ('mara','daniel','morgan'):
    S=cv2.cvtColor(cv2.imread(f'{A}{name}/{name}_turn_sheet.png',-1),cv2.COLOR_BGRA2RGBA); rows=[]
    for r in range(4):
        P=[S[r*H:r*H+H,k*W:k*W+W].copy() for k in range(3)]; L=[loose(p,name) if name!='morgan' else None for p in P]; parts=[lift(p,l[0]) if l else (p,None) for p,l in zip(P,L)]; body=[q[0] for q in parts]; sh=[shape(q) for q in body]; cells=[]
        for i in range(IDLE):
            f,dy=breathe(body[0],i,name,r)
            if name=='morgan': f=hair(f,i,IDLE,False)
            if L[0]:
                p=swing(parts[0][1],L[0][1],name,i,IDLE,False,r); s=int(round(dy)); q=np.zeros_like(p); q[max(0,-0):H+s,:]=p[-s:,:] if s else p; f=over(f,q)
            cells.append(f)
        for i in range(WALK):                             # stand, going out, step, coming back, and again on the other foot
            step=1 if i<4 else 2; j=i%4; a,b,k={0:(0,step,0),1:(0,step,.55) if name=='mara' else (step,0,.62 if name=='morgan' else .5),2:(step,0,0),3:(step,0,.45 if name=='mara' else .34)}[j]
            f,_=toward(body[a],sh[a],sh[b],k,.5 if name=='morgan' else .16) if k else (body[a].copy(),None); bob=0 if j in(0,2) else -1; f=np.roll(f,bob,0) if name!='morgan' and j==1 else f
            if name=='morgan': f=hair(f,i,WALK,True)
            if L[a]:
                at=L[a][1]; y=int(at[1]); p=swing(parts[a][1],at,name,i,WALK,True,r); u=(y-sh[a][0])/(sh[a][1]-sh[a][0]); half=lambda s:(s[2][min(H-1,int(s[0]+u*(s[1]-s[0])))],s[0]+u*(s[1]-s[0])); (x0,y0),(x1,y1)=half(sh[a]),half(sh[b]); dx,dy=int(round((x1-x0)*k)),int(round((y1-y0)*k))+(bob if j==1 else 0); f=over(f,np.roll(np.roll(p,dx,1),dy,0))
            cells.append(f)
        rows.append(np.hstack(cells))
    s=np.vstack(rows); s[...,:3][s[...,3]==0]=0; cv2.imwrite(f'{OUT}turn_{name}.png',cv2.cvtColor(s,cv2.COLOR_RGBA2BGRA),[cv2.IMWRITE_PNG_COMPRESSION,9])
    if len(sys.argv)>1:                                   # a look at every frame on grey
        k=s[...,3:]/255.; q=(s[...,:3]*k+np.array([92,98,90])*(1-k)).astype(np.uint8); cv2.imwrite(f'{sys.argv[1]}/motion_{name}.png',cv2.cvtColor(q,cv2.COLOR_RGB2BGR))
    print(name,s.shape)
