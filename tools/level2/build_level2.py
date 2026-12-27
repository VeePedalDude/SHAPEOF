#!/usr/bin/env python3
"""Builds level 2 from plan.json and KC's sheets in assets/source/level2: the picture in squares, the light that runs along the seams, the furniture again (to draw over you when you stand behind it), and level2/plan.js. Run from the repo root."""
import json, cv2, numpy as np; from pathlib import Path
SRC=Path('assets/source/level2'); O=Path('game/title/opening/level2'); O.mkdir(exist_ok=True); [p.unlink() for p in O.iterdir() if p.stem not in('people','applicant','applicant_gone')]          # those three come from tools/opening
P=json.loads(Path('tools/level2/plan.json').read_text()); SP=P['spaces']; load=lambda n:cv2.imread(str(SRC/f'{n}.png'))
# ---- values to tweak ----
HW,HH=40,20.8                  # half a floor tile, in picture pixels (measured on the painting)
H=147; DIM=.86; ROOM_DIM=.90   # wall height; how dark walls and floors are before the lamps; the same for the painting, which has its own light
CORNER=1.                     # how dark it gets where walls, floors and furniture meet (0 = off)
BLUE=(255,170,40)              # blue, green, red
CH=512; RIM=26                 # size of one square of the picture; how deep the floor's front edge is
# -------------------------
pad=170; A0=min(s['rect'][0] for s in SP)
cor=[(a,b) for s in SP for a in s['rect'][::2] for b in s['rect'][1::2]]; OX=int(-min(a-b for a,b in cor)*HW)+40; OY=int(-min(a+b for a,b in cor)*HH)+pad+20; W=int(max(a-b for a,b in cor)*HW)+OX+40; HT=int(max(a+b for a,b in cor)*HH)+OY+RIM+30
pt=lambda a,b,z=0:((a-b)*HW+OX,(a+b)*HH+OY-z); print('picture',W,HT)
inside=lambda a,b,skip=None:any(s['rect'][0]<a<s['rect'][2] and s['rect'][1]<b<s['rect'][3] for s in SP if s is not skip)
def cutout(im,thr=14):
    """alpha: everything but the sheet's own background"""
    bg=np.median(im[:12].reshape(-1,3),0); d=np.abs(im.astype(int)-bg).max(2)<thr; n,l,st,_=cv2.connectedComponentsWithStats(d.astype(np.uint8),connectivity=4); big=np.isin(l,[i for i in range(1,n) if st[i,4]>500]); return (~big).astype(np.uint8)*255
def shrink(im,al,w):
    h=round(im.shape[0]*w/im.shape[1]); a=al.astype(np.float32)/255; q=cv2.resize(im.astype(np.float32)*a[...,None],(w,h),interpolation=cv2.INTER_AREA); k=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); return np.dstack([np.clip(q/np.maximum(k,1e-3)[...,None],0,255),np.where(k>.5,255,0)]).astype(np.uint8)
def pieces(im,al,cols,rows):
    """one picture per cell of a sheet, cropped to what is in it"""
    h,w=al.shape; n,l,st,c=cv2.connectedComponentsWithStats(cv2.dilate(al,np.ones((9,9),np.uint8)),connectivity=8); o={}
    for i in range(1,n):
        if st[i,4]<900: continue
        k=(int(c[i][1]*rows/h),int(c[i][0]*cols/w)); o.setdefault(k,[]).append(i)
    r={}
    for k,ids in o.items(): m=np.isin(l,ids)&(al>0); ys,xs=np.nonzero(m); s=slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1); r[k]=(im[s],m[s].astype(np.uint8)*255)
    return r
F=load('furniture'); fur=pieces(F,cutout(F),4,3); G=load('decontamination gear'); gear=pieces(G,cutout(G),3,3); print(sorted(fur),sorted(gear))
# piece: where on the sheet, and how much floor it takes (a, b, in tiles). Its size on screen follows from that
KIT={'bench':(fur,(0,0),.96,2.8),'tank':(fur,(0,1),.95,.95),'glove':(fur,(0,2),1.2,2.8),'rack':(fur,(0,3),1.1,3.1),'sink':(fur,(1,0),.8,1.9),'bed':(fur,(1,1),1.05,3.05),'fridge':(fur,(1,2),.8,1.5),'desk':(fur,(1,3),2.5,1.1),'cart':(fur,(2,0),.9,1.7),'mirror':(fur,(2,1),.6,1.1),'chair':(fur,(2,2),1.5,1.7),'files':(fur,(2,3),.45,1.05),
 'lever_up':(gear,(2,0),.65,.65),'lever_down':(gear,(2,1),.65,.65),'lamp_off':(gear,(1,2),.36,.36),'lamp_on':(gear,(2,2),.42,.42),'panel_green':(gear,(1,0),.42,.42),'panel_red':(gear,(1,1),.42,.42)}
D={k:shrink(*src[at],round((da+db)*HW)) for k,(src,at,da,db) in KIT.items()}
for k,at in(('arch_a',(0,0)),('arch_b',(0,1))): D[k]=shrink(*gear[at],round(3.5*HW))
im=load('lab director, in the room'); al=cutout(im); n,l,st,_=cv2.connectedComponentsWithStats(al); i=max(range(1,n),key=lambda i:st[i,3]); x,y,w,h=st[i,:4]; D['director']=shrink(im[y:y+h,x:x+w],(l[y:y+h,x:x+w]==i).astype(np.uint8)*255,round(w*205/h)); kd=205/h; i=max((j for j in range(1,n) if j!=i),key=lambda j:st[j,4]); x,y,w,h=st[i,:4]; D['director_dead']=shrink(im[y:y+h,x:x+w],(l[y:y+h,x:x+w]==i).astype(np.uint8)*255,round(w*kd)); print('lying',D['director_dead'].shape)
im=load('directors assistant'); al=cutout(im)          # the mini boss: standing, and asleep on her folders
for k,(x0,x1) in(('assistant',(640,980)),('assistant_asleep',(1030,1536))): c,m=im[:,x0:x1],al[:,x0:x1]; ys,xs=np.nonzero(m); q=slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1); D[k]=shrink(c[q],m[q],round((xs.max()+1-xs.min())*196/640)); print(k,D[k].shape)
# ---- wall and floor textures: straightened, so they can run as far as a wall needs ----
WF=load('walls and floor'); wa=cutout(WF)
def strip(x0,x1,ytop,rise):
    """the piece between two columns, sheared upright. ytop = its top edge at x0"""
    t=np.zeros((TALL,x1-x0,4),np.uint8)
    for i in range(x1-x0): y=int(round(ytop+rise*i)); t[:,i,:3]=WF[y:y+TALL,x0+i]; t[:,i,3]=wa[y:y+TALL,x0+i]
    return t
def top_at(x,y0,y1): return y0+int(np.argmax(wa[y0:y1,x]>0))
def straight(x0,x1,row): a,b=top_at(x0,*row),top_at(x1,*row); return strip(x0,x1,a,(b-a)/(x1-x0))
R1,R2=(30,340),(370,680); TALL=min(int((wa[30:345,x]>0).sum()) for x in range(90,335)); H=TALL; print('wall height',H)
T={'a':straight(80,281,R1),'b':straight(492,693,R1),'glass_a':straight(846,1040,R1),'glass_b':straight(1268,1462,R1),'round_a':straight(143,281,R2),'door_b':straight(494,626,R2),'lift_a':straight(908,1048,R2),'lift_open_b':straight(1259,1380,R2)}
T['round_b']=T['round_a'][:,::-1]; T['door_a']=T['door_b'][:,::-1]; T['lift_b']=T['lift_a'][:,::-1]; T['lift_open_a']=T['lift_open_b'][:,::-1]
def tiles(cx,cy,n=4,px=48):
    m=np.float32([[cx,cy],[cx+193*1.0,cy+100],[cx-193*1.0,cy+100]]); q=n*px; M=cv2.getAffineTransform(m,np.float32([[0,0],[q,0],[0,q]])); return cv2.warpAffine(WF,M,(q,q),flags=cv2.INTER_AREA)
FT,FV=tiles(513,757),tiles(1020,757)
# ---- floors ----
PX=48; amin,bmin=min(a for a,_ in cor)-2,min(b for _,b in cor)-2; na,nb=int(max(a for a,_ in cor)-amin)+3,int(max(b for _,b in cor)-bmin)+3
flat=np.zeros((nb*PX,na*PX,3),np.uint8); have=np.zeros(flat.shape[:2],np.uint8); rng=np.random.default_rng(4)
tone=np.median(FT.reshape(-1,3),0); PLAIN=np.tile(tone,(PX,PX,1)).astype(np.float32); PLAIN[:2]=PLAIN[:,:2]=tone*.86; PLAIN[2:3,2:]=PLAIN[2:,2:3]=np.minimum(255,tone*1.03); SHINE=PLAIN.copy(); k_=np.zeros((PX,PX),np.float32); k_[9:39,12:21]=1; k_[9:39,26:33]=.8; k_=cv2.GaussianBlur(k_,(0,0),1.6)[...,None]*.62; SHINE=SHINE*(1-k_)+252*k_; order=[(i,j) for i in range(4) for j in range(4)]
for i in range(na):
    for j in range(nb):
        u,v=order[rng.integers(16)]; t=PLAIN.copy() if rng.random()>.055 else SHINE.copy(); flat[j*PX:(j+1)*PX,i*PX:(i+1)*PX]=(t*rng.uniform(.972,1.0)).astype(np.uint8)
def box(r): return slice(int(round((r[1]-bmin)*PX)),int(round((r[3]-bmin)*PX))),slice(int(round((r[0]-amin)*PX)),int(round((r[2]-amin)*PX)))
for s in SP:
    if not s.get('painted'): have[box(s['rect'])]=255
for q in P['gas']:                                                              # vents where the gas comes up
    a0,b0,a1,b1=q['rect']; L_=(a1-a0) if q['across']=='a' else (b1-b0)
    for k in np.arange(1.6,L_-1,2.6): a,b=(a0+k,(b0+b1)/2) if q['across']=='a' else ((a0+a1)/2,b0+k); s=box([a-1,b-1,a+1,b+1]); v=FV[PX:PX*3,PX:PX*3]; q.setdefault('vents',[]).append([round(float(a),2),round(float(b),2)]); flat[s]=cv2.resize(v,(s[1].stop-s[1].start,s[0].stop-s[0].start))
M=np.float32([[HW/PX,-HW/PX,(amin-bmin)*HW+OX],[HH/PX,HH/PX,(amin+bmin)*HH+OY]]); fl=cv2.warpAffine(flat,M,(W,HT),flags=cv2.INTER_LINEAR); fm=cv2.warpAffine(have,M,(W,HT),flags=cv2.INTER_LINEAR)>127
img=np.zeros((HT,W,3),np.uint8); solid=np.zeros((HT,W),np.uint8); lit=np.zeros((HT//4+1,W//4+1),np.float32); SEAMS=[]; WALLS=[]; DEEP=np.full((HT,W),-999,np.float32)          # DEEP: how near what is drawn at each pixel stands (a+b), so light never shines through things
def seam(*p,d=None): SEAMS.append(([tuple(map(float,q)) for q in p],d))          # d: how near its two ends are
def rim():
    global img
    e=np.zeros_like(fm)
    for k in range(1,RIM+1):
        dn=np.roll(fm,k,0); dn[:k]=False; n=dn&~fm&~e; e|=n; img[n]=(204,196,200) if k<7 else (70,62,64) if k in(7,RIM) else (138,126,130); solid[n]=255
# ---- KC's painting ----
main=load('main room'); mal=cutout(main); px0,py0=OX-836,OY-165; keep=np.zeros(mal.shape,np.uint8); q=lambda a,b,z=0:[int((a-b)*HW+836),int((a+b)*HH+165-z)]
for poly in([q(-1.5,-1.5,170),q(18.9,-1.2,170),q(19.4,-.8),q(19.2,19),q(17,20.5,-40),q(-1.2,19.6),q(-1.2,18.9,170)],[q(-6.2,8,175),q(.5,7,175),q(.5,11.6),q(-6.2,11.6),q(-6.2,8)],[q(8.2,-8.3,175),q(7.6,.5,175),q(7.6,.5),q(12.2,.5),q(12.2,-8.3),q(8.2,-8.3)],[q(17,8,130),q(23,8,130),q(23,8),q(23,11.4,-14),q(17,11.4,-14)]): cv2.fillPoly(keep,[np.array(poly,np.int32)],255)
mal=np.where(keep>0,mal,0).astype(np.uint8)
def painting():
    ys,xs=slice(py0,py0+941),slice(px0,px0+1672); m=mal>0; r=img[ys,xs]; r[m]=main[m]; solid[ys,xs][m]=255; painted[ys,xs][m]=True; DEEP[ys,xs][m]=-999
painted=np.zeros((HT,W),bool); MEET=np.zeros((HT,W),np.float32); CORNERS=[s['rect'][:2] for s in SP if len(s.get('walls',''))>1]          # MEET: the dark where a wall meets the floor or another wall
# ---- walls ----
def hidden(pl,c,t):
    for k in np.arange(.4,H/HH/2+.2,.4):
        a,b=(c-k,t-k) if pl=='a' else (t-k,c-k)
        if any(s['rect'][0]<a<s['rect'][2] and s['rect'][1]<b<s['rect'][3] for s in SP if not s['id'].endswith('_in')): return True
    return False
def put(p,x0,y0,d=None):
    h,w=p.shape[:2]; ya,xa,yb,xb=max(0,y0),max(0,x0),min(HT,y0+h),min(W,x0+w); s=slice(ya,yb),slice(xa,xb); c=p[ya-y0:yb-y0,xa-x0:xb-x0]; m=c[...,3]>0; img[s][m]=c[...,:3][m]; solid[s][m]=255; painted[s][m]=False; MEET[s][m]=0; DEEP[s][m]=d if d is not None else DEEP[s][m]
def lay(tex,pl,c,t0,t1,low=False,at=None):
    """a texture along a wall from t0 to t1. pl a: b runs, rising to the right"""
    n=int(round((t1-t0)*HW)); tw=tex.shape[1]
    for i in range(n):
        t=t1-(i+.5)/HW if pl=='a' else t0+(i+.5)/HW; x,y=pt(c,t) if pl=='a' else pt(t,c); u=i if at is not None else int((-t if pl=='a' else t)*HW)%tw; col=tex[:,min(u,tw-1)]
        if low: col=np.concatenate([col[:14],col[TALL-26:]])
        x=int(np.floor(x)); y1=int(round(y))+1; y0=y1-len(col); m=col[:,3]>0; img[y0:y1,x][m]=col[m][:,:3]; solid[y0:y1,x][m]=255; painted[y0:y1,x][m]=False; DEEP[y0:y1,x][m]=c+t; near=min((t-(b0 if pl=='a' else a0) for a0,b0 in CORNERS if abs((a0 if pl=='a' else b0)-c)<.01 and t>=(b0 if pl=='a' else a0)-.05),default=9); z=np.arange(len(col))[::-1]; MEET[y0:y1,x][m]=(1-(1-.30*np.exp(-max(near,0)/.45))*(1-.20*np.exp(-z/11.)))[m]
def cap(pl,c,t):
    """the end of a wall, where it stops towards you"""
    x0,x1,row=(54,80,R1) if pl=='a' else (693,717,R1); y0=min(top_at(x,*row) for x in range(x0+3,x1-3)); p=np.dstack([WF[y0:y0+H+30,x0:x1],wa[y0:y0+H+30,x0:x1]]); X,Y=pt(c,t) if pl=='a' else pt(t,c); ref=top_at(80,*row) if pl=='a' else top_at(692,*row); put(p,int(X-(x1-x0)) if pl=='a' else int(X),int(round(Y))+1-H-(ref-y0),c+t)
stubs=[s for s in SP if s['id'].endswith('_in')]; DOORS=[]
LAMP={'a':(main[318:378,262:350],),'b':(main[122:176,176:254],)}
def lampcut(im): a=((im.min(2)>222)).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); a=cv2.dilate(a,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(a); i=1+int(np.argmax(st[1:,4])); ys,xs=np.nonzero(l==i); s=slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1); return np.dstack([im[s],(l[s]==i).astype(np.uint8)*255])
LAMP={k:lampcut(v[0]) for k,v in LAMP.items()}; jobs=[]; LAMPS=[]
for s in SP:
    for side in s.get('walls',''):
        a0,b0,a1,b1=s['rect']; pl,c,t0,t1=('a',a0,b0,b1) if side=='L' else ('b',b0,a0,a1); cuts=[]
        for q_ in SP:
            if q_ is s: continue
            r=q_['rect']; lo,hi,near,far=(r[1],r[3],r[2],r[0]) if pl=='a' else (r[0],r[2],r[3],r[1])
            if far<c-.3 and near>=c-.05 and hi>t0 and lo<t1: cuts.append((max(lo,t0),min(hi,t1),q_['id'].endswith('_in')))
        doors=[((lo+hi)/2) for lo,hi,d in cuts if d]; gaps=[(lo,hi) for lo,hi,d in cuts if not d]; dw=T['door_b'].shape[1]/HW/2
        lifts=[q_ for q_ in P['lifts'] if q_['wall']==pl and abs(q_['at'][0 if pl=='a' else 1]-c)<.01 and t0<q_['at'][1 if pl=='a' else 0]<t1]; lw=T['lift_a'].shape[1]/HW/2
        special=[(d-dw,d+dw,'door_'+pl) for d in doors]+[(q_['at'][1 if pl=='a' else 0]-lw,q_['at'][1 if pl=='a' else 0]+lw,'lift_'+pl) for q_ in lifts]
        style='glass_'+pl if s['id'] in P['glass'] else pl; edges=sorted({t0,t1,*[x for q_ in gaps for x in q_],*[x for q_ in special for x in q_[:2]]}); edges=[e for e in edges if t0<=e<=t1]; run=[]
        for lo,hi in zip(edges,edges[1:]):
            m=(lo+hi)/2
            if any(g[0]<=m<=g[1] for g in gaps): continue
            sp=next((q_ for q_ in special if q_[0]<=m<=q_[1]),None)
            if sp: jobs.append((c+m,lambda sp=sp,pl=pl,c=c:lay(T[sp[2]],pl,c,sp[0],sp[1],at=0))); run.append((lo,hi,True)); DOORS.append([pl,c,round(m,2)]) if sp[2][:4]=='door' else None; continue
            k=lo                                                                # tall where it hides nobody, low where it would
            while k<hi-1e-6:
                e=min(hi,k+.5); low=hidden(pl,c,(k+e)/2); f=e
                while f<hi-1e-6 and hidden(pl,c,min(hi,f+.5)-.25)==low: f=min(hi,f+.5)
                jobs.append((c+(k+f)/2,lambda pl=pl,c=c,k=k,f=f,low=low,style=style:lay(T[style if not low else pl],pl,c,k,f,low))); run.append((k,f,not low))
                if not low:
                    if s['id'] in P['round'] and f-k>5: jobs.append((c+(k+f)/2+.01,lambda pl=pl,c=c,m=(k+f)/2:lay(T['round_'+pl],pl,c,m-1.72,m+1.72,at=0)))
                    if style==pl:
                        ts=np.arange(k+2.2,f-1.6,7.5) if f-k>4.6 else []
                        for t in ts:
                            if s['id'] in P['round'] and abs(t-(k+f)/2)<2.6: continue
                            def lamp(t=t,pl=pl,c=c): p=LAMP[pl]; x,y=pt(c,t) if pl=='a' else pt(t,c); put(p,int(x-p.shape[1]/2),int(y-100-p.shape[0]/2)); LAMPS.append((x,y,pl))
                            jobs.append((c+t+.4,lamp))
                k=f
        for lo,hi,tall in run:
            if tall and not any(t and abs(l-hi)<.03 for l,_,t in run): jobs.append((c+hi+.02,lambda pl=pl,c=c,hi=hi:cap(pl,c,hi)))
        for lo,hi,tall in run:                                                  # the light in the seams: along the skirting and under the top
            f=lambda t,z:pt(c,t,z) if pl=='a' else pt(t,c,z); door=any(abs((lo+hi)/2-d)<.1 for d in doors)
            if not door: seam(f(lo,3),f(hi,3),d=(c+lo,c+hi))
            if tall: seam(f(lo,H-7),f(hi,H-7),d=(c+lo,c+hi))
            if door: m=(lo+hi)/2; seam(f(m-1.05,0),f(m-1.05,104),f(m+1.05,104),f(m+1.05,0),d=(c+m+.8,c+m+.8)); WALLS.append([pl,c,lo,hi,[round(m-1,2),round(m+1,2)]])
            elif tall: WALLS.append([pl,c,round(lo,2),round(hi,2),None])
rim(); 
walls_order=sorted(jobs,key=lambda j:j[0]); img[fm]=fl[fm]; solid[fm]=255
for d,go in walls_order: go()
painting()
sc=next(s for s in SP if s['id']=='sc')['rect']; m=cv2.warpAffine((lambda z:(z.__setitem__(box(sc),255),z)[1])(np.zeros_like(have)),M,(W,HT))>127; img[m]=fl[m]; painted[m]=False          # the way out at the front of the room, opened through its edge
# ---- furniture, drawn into the picture and kept apart too ----
da_=lambda r:.3*min(r[2]-r[0],r[3]-r[1])
SPR={}; COVERS=[]; BLOCKS=[]; SINKS=[]; MIRRORS=[]; CHAIR=None
def foot(k,mir): _,_,da,db=KIT[k]; return (db,da) if mir else (da,db)
def place(k,a,b,mir=0):
    p=D[k][:,::-1] if mir else D[k]; da,db=foot(k,mir); x0=int(round(pt(a-da/2,b+db/2)[0])); y1=int(round(pt(a+da/2,b+db/2)[1]))+1; return p,x0,y1-p.shape[0],(a-da/2,b-db/2,a+da/2,b+db/2)
props=sorted(P['props'],key=lambda q:q[1]+q[2])
for k,a,b,mir in props:
    p,x0,y0,r=place(k,a,b,mir); g=np.zeros((90,p.shape[1]+60),np.float32); cv2.fillPoly(g,[np.array([[pt(*c)[0]-x0+30,pt(*c)[1]-(y0+p.shape[0])+60] for c in((r[0],r[1]),(r[2],r[1]),(r[2],r[3]),(r[0],r[3]))],np.int32)],1); g=cv2.GaussianBlur(g,(0,0),6); ys,xs=slice(y0+p.shape[0]-60,y0+p.shape[0]+30),slice(x0-30,x0+p.shape[1]+30); img[ys,xs]=(img[ys,xs]*(1-.42*np.minimum(1,g))[...,None]).astype(np.uint8)
    put(p,x0,y0,a+b+da_(r)); BLOCKS.append([round(v,2) for v in r]); COVERS.append([k+('_m' if mir else ''),x0,y0,*[round(v,2) for v in r]]); SPR[k+('_m' if mir else '')]=p
    if k=='sink': SINKS.append([a,b,mir])
    if k=='mirror': MIRRORS.append([a,b,mir])
    if k=='chair': CHAIR=[a,b]
ARCH=[]
for q in P['gas']:                                                              # an arch at each end of a gas area, with a lamp on top
    a0,b0,a1,b1=q['rect']; ends=[('a',e,(b0+b1)/2) for e in(a0,a1)] if q['across']=='a' else [('b',(a0+a1)/2,e) for e in(b0,b1)]
    for pl,a,b in ends:
        p=D['arch_'+pl]; h,w=p.shape[:2]; x,y=pt(a,b); x0,y0=int(x-w/2),int(y+w*.26+6-h); ARCH.append((a+b,p,x0,y0,pl,a,b,q['id']))
for _,p,x0,y0,pl,a,b,g in sorted(ARCH,key=lambda q:q[0]): put(p,x0,y0,a+b+1.4); SPR['arch_'+pl]=p; COVERS.append(['arch_'+pl,x0,y0,a if pl=='a' else -99,b if pl=='b' else -99,a if pl=='a' else 99,b if pl=='b' else 99])
for k in('lever_up','lever_down','lamp_off','lamp_on','panel_green','panel_red','director','director_dead','assistant','assistant_asleep'): SPR[k]=D[k]
for q in P['gas']: a,b=q['lever']; BLOCKS.append([a-.4,b-.4,a+.4,b+.4])
# ---- light: lamps make pools, everything else is a little dark, so the seams show ----
yy,xx=np.mgrid[0:lit.shape[0],0:lit.shape[1]].astype(np.float32)*4
for x,y,pl in LAMPS:
    cx,cy=x+(70 if pl=='a' else -70),y+36; s=slice(max(0,int(cy-190)//4),int(cy+190)//4),slice(max(0,int(cx-330)//4),int(cx+330)//4); lit[s]+=.30*np.exp(-(((xx[s]-cx)/150)**2+((yy[s]-cy)/80)**2)); s=slice(max(0,int(y-210)//4),int(y+20)//4),slice(max(0,int(x-160)//4),int(x+160)//4); lit[s]+=.16*np.exp(-(((xx[s]-x)/60)**2+((yy[s]-(y-95))/42)**2))
fy,fx=np.nonzero(fm&(DEEP<-900)&~painted); fs=(fy+.5-OY)/HH; fd=(fx+.5-OX)/HW; fA,fB=((fs+fd)/2).astype(np.float32),((fs-fd)/2).astype(np.float32); keepv=np.ones(len(fA),np.float32)
for pl,c,lo,hi,_ in WALLS: u,t=(fA,fB) if pl=='a' else (fB,fA); m=(u>c-.05)&(u<c+2.4)&(t>lo-.02)&(t<hi+.02); d=np.maximum(u[m]-c,0); keepv[m]*=1-.26*np.exp(-d/.32)-.10*np.exp(-d/1.1)
for r in BLOCKS: m=(fA>r[0]-1.4)&(fA<r[2]+1.4)&(fB>r[1]-1.4)&(fB<r[3]+1.4); d=np.hypot(np.maximum(np.maximum(r[0]-fA[m],fA[m]-r[2]),0),np.maximum(np.maximum(r[1]-fB[m],fB[m]-r[3]),0)); keepv[m]*=1-.24*np.exp(-d/.22)-.08*np.exp(-d/.7)
MEET[fy,fx]=1-np.maximum(keepv,.42)
lum=cv2.resize(cv2.GaussianBlur(lit,(0,0),2),(W,HT)); lum=(np.where(painted,ROOM_DIM,DIM*.92+np.minimum(lum,.34))*np.where(painted,1,1-MEET*CORNER)).astype(np.float32)
for i in range(0,HT,256): img[i:i+256]=np.clip(img[i:i+256]*lum[i:i+256,:,None]*np.float32([1.02,1.,.985]),0,255).astype(np.uint8)
for k in list(SPR):                                                             # the loose pieces match the picture they are drawn over
    if k not in('lamp_on',): SPR[k]=SPR[k].copy(); SPR[k][...,:3]=(SPR[k][...,:3]*(.9)).astype(np.uint8)
# ---- the seams ----
for a in([(122,378),(836,20),(1262,236)],[(1250,318),(1528,458)],[(245,128),(430,216)],[(1240,216),(1440,118)],[(412,280),(680,146),(846,226)],[(412,280),(516,350),(572,354),(846,226)],[(420,492),(518,548),(588,550),(846,430)],[(112,548),(352,664)],[(1240,790),(1144,752)],[(1558,540),(1250,692)],[(418,300),(418,488)],[(577,384),(577,548)],[(836,250),(836,424)],[(836,60),(836,160)],[(1170,340),(1170,250),(1246,290),(1246,378)]): seam(*[(x+px0,y+py0) for x,y in a])
seam((352+px0,706+py0),pt(sc[0],18.5)); seam(pt(sc[2],18.5),(806+px0,918+py0),(1144+px0,752+py0))
for s in SP:                                                                    # and along the front edges of the floors
    if s.get('painted'): continue
    a0,b0,a1,b1=s['rect']
    for f,lo,hi in((lambda t:(a1,t),b0,b1),(lambda t:(t,b1),a0,a1)):
        k=None
        for t in np.arange(lo,hi+.01,.25):
            a,b=f(min(t+.12,hi)); out=t<hi-.1 and not inside(a+(.2 if f(0)[0]==a1 else 0),b+(.2 if f(0)[0]!=a1 else 0))
            if out and k is None: k=t
            if not out and k is not None: seam(pt(*f(k),-3),pt(*f(t),-3),d=(sum(f(k)),sum(f(t)))); k=None
def tile_of(x,y): d=(x-OX)/HW; s=(y-OY)/HH; return (s+d)/2,(s-d)/2
glow=np.zeros((HT//2+1,W//2+1),np.uint8); gz=[q['rect'] for q in P['gas']]
SHOWN=[]
for s,d in SEAMS:                                                               # only the stretches with nothing standing in front of them
    for i,(p,q) in enumerate(zip(s,s[1:])):
        n=max(2,int(np.hypot(q[0]-p[0],q[1]-p[1])/6)); k0=None
        for j in range(n+1):
            u=j/n; x,y=p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u; near=DEEP[min(HT-1,max(0,int(y))),min(W-1,max(0,int(x)))]; ok=near<=(d[0]+(d[-1]-d[0])*u+.35 if d else -900)
            if ok and k0 is None: k0=(x,y)
            if (not ok or j==n) and k0 is not None: SHOWN.append([k0,(x,y)]); k0=None
def lines(w,v,blur):
    c=np.zeros_like(glow)
    for s in SHOWN: cv2.polylines(c,[np.array([[int(x*8),int(y*8)] for x,y in s],np.int32)],False,int(v),w,cv2.LINE_AA,4)
    return cv2.GaussianBlur(c,(0,0),blur) if blur else c
glow=cv2.add(cv2.add(lines(1,205,0),cv2.convertScaleAbs(lines(2,255,2.2),alpha=.8)),cv2.convertScaleAbs(lines(5,255,13),alpha=.62)); cutm=np.zeros_like(glow)
for q in P['gas']:
    a0,b0,a1,b1=q['rect']; c4=[(a0,b0),(a1,b0),(a1,b1),(a0,b1)]; g_=np.array([[v/2 for v in pt(a,b,z)] for a,b in c4 for z in(H+12,-16)],np.float32); cv2.fillPoly(cutm,[cv2.convexHull(g_).astype(np.int32)],255); a,b=(a0+a1)/2,(b0+b1)/2; q['top']=64 if q['id'] in('g1','g3') else H-7 if not hidden('b' if q['across']=='a' else 'a',b0 if q['across']=='a' else a0,a if q['across']=='a' else b) else 22
glow=(glow*(1-cv2.GaussianBlur(cutm,(0,0),4).astype(np.float32)/255)).astype(np.uint8); off=cv2.resize(cv2.dilate(solid,np.ones((9,9),np.uint8)),(glow.shape[1],glow.shape[0])); glow=np.where(off>0,glow,glow//3).astype(np.uint8)
img[solid==0]=(20,14,14)
# ---- out ----
webp=lambda n,a,q:cv2.imwrite(str(O/n),a,[cv2.IMWRITE_WEBP_QUALITY,q]); CHUNKS=[]; CS=[]; GS=[]
G=4                                                                             # every square carries this much of its neighbours round it, so no line shows where they meet
wide=cv2.copyMakeBorder(img,G,CH+G,G,CH+G,cv2.BORDER_CONSTANT,value=(20,14,14)); blue=cv2.copyMakeBorder(np.clip(glow[...,None].astype(np.float32)/255*np.array(BLUE),0,255).astype(np.uint8),G,CH+G,G,CH+G,cv2.BORDER_CONSTANT)
for j in range(0,HT,CH):
    for i in range(0,W,CH):
        if not solid[j:j+CH,i:i+CH].any(): continue
        CS.append(wide[j:j+CH+2*G,i:i+CH+2*G]); GS.append(blue[j//2:j//2+CH//2+2*G,i//2:i//2+CH//2+2*G]); CHUNKS.append([i//CH,j//CH])
def sheet_of(cells,across,name,q):
    n=cells[0].shape[0]; s=np.zeros((((len(cells)+across-1)//across)*n,across*n,3),np.uint8)
    for i,c in enumerate(cells): s[i//across*n:i//across*n+n,i%across*n:i%across*n+n]=c
    webp(name,s,q)
for k in range(0,len(CS),16): sheet_of(CS[k:k+16],4,f'floor{k//16}.webp',86)          # sixteen squares to a sheet
sheet_of(GS,8,'seams.webp',74)
aw,x,y,row,at=1024,0,0,0,{}
for k in sorted(SPR,key=lambda k:-SPR[k].shape[0]):
    h,w=SPR[k].shape[:2]
    if x+w>aw: x=0; y+=row+2; row=0
    at[k]=[x,y,w,h]; x+=w+2; row=max(row,h)
sheet=np.zeros((y+row,aw,4),np.uint8)
for k,(x,y,w,h) in at.items(): sheet[y:y+h,x:x+w]=SPR[k]
webp('props.webp',sheet,92); lo={pl:T['lift_open_'+pl] for pl in'ab'}
lo['twin']=lo['store']=T['door_b']                                                         # the doors that aren't there until your FIT is high enough
for pl,t in lo.items():                                                         # the open elevator, back on its slant
    n=t.shape[1]; h=t.shape[0]; o=np.zeros((h+int(n*.52)+2,n,4),np.uint8)
    for i in range(n): y=int((n-1-i if pl=='a' else i)*.52); o[y:y+h,i]=t[:,i]
    if pl in('twin','store'):                                                              # as dark as the wall it stands in, column by column
        x0=int(round(pt(*P[pl])[0]-n/2))
        for i in range(n):
            y=int(pt(P[pl][0]+(i+.5-n/2)/HW,P[pl][1])[1]); k=img[y-H+30:y-20,x0+i].mean()/max(1,T['b'][30:H-20,(x0+i)%T['b'].shape[1],:3].mean()); o[:,i,:3]=np.clip(o[:,i,:3]*min(1,k),0,255).astype(np.uint8)
    else: o[...,:3]=(o[...,:3]*.92).astype(np.uint8)
    cv2.imwrite(str(O/(f'{pl}.png' if len(pl)>1 else f'lift_{pl}.png')),o)
E=P['escape']; mx,my=min(r[1][0] for r in E['rooms'])-1,min(r[1][1] for r in E['rooms'])-1; names=[r[0] for r in E['rooms']]
ESC=dict(start=E['start'],exit=E['exit'],size=[max(r[1][2] for r in E['rooms'])-mx+1,max(r[1][3] for r in E['rooms'])-my+1],rooms=[[r[0],r[1][0]-mx,r[1][1]-my,r[1][2]-r[1][0],r[1][3]-r[1][1],r[2]] for r in E['rooms']],ways=[dict(a=names.index(w['a']),b=names.index(w['b']),x=w['at'][0]-mx,y=w['at'][1]-my,across=w['across'],door=w['door'],cells=[[a-mx,b-my] for a,b in w['cells']]) for w in E['ways']])
data=dict(escape=ESC,size=[W,HT],origin=[OX,OY],hw=HW,hh=HH,wall=H,chunk=CH,gutter=G,chunks=CHUNKS,paint=[px0,py0],spaces=[{k:s[k] for k in('id','name','rect','painted') if k in s} for s in SP],doors=DOORS,walls=WALLS,blocks=[[round(v,2) for v in b] for b in BLOCKS],covers=sorted(COVERS,key=lambda c:c[3]+c[4]+c[5]+c[6]),sheet=at,gas=P['gas'],props=[[k,a,b,m] for k,a,b,m in P['props'] if k in('bench','tank','glove','rack','fridge','desk','bed','files')],sinks=SINKS,mirrors=MIRRORS,chair=CHAIR,lifts=P['lifts'],lamps=[[round(float(x)),round(float(y)),p] for x,y,p in LAMPS],start=P['start'],director=P['director'],assistant=P['assistant'],twin=P['twin'],store=P['store'])
(O/'plan.js').write_text('// Made by tools/level2/build_level2.py from tools/level2/plan.json. Change that file, not this one.\nwindow.LEVEL2 = '+json.dumps(data,separators=(',',':'),default=float)+'\n')
cv2.imwrite('/tmp/l2.png',img); cv2.imwrite('/tmp/l2g.png',cv2.add(img,cv2.resize(np.clip(glow[...,None].astype(np.float32)/255*np.array(BLUE),0,255).astype(np.uint8),(W,HT))))
print(len(CHUNKS),'squares',sum(p.stat().st_size for p in O.iterdir())//1024,'KB; walls',len(WALLS),'covers',len(COVERS))
