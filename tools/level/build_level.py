#!/usr/bin/env python3
"""Builds the whole connected level from plan.json: one picture, what hides what, where you can walk, doors, keys and furniture. Run from the repo root."""
import json, sys, cv2, numpy as np; from pathlib import Path; sys.path.insert(0,'tools/level'); import kit, light as LT, detail as DT, air as AIR; from kit import D,H
O=Path('game/title/opening/level'); O.mkdir(exist_ok=True); plan=json.loads(Path('tools/level/plan.json').read_text()); SP=plan['spaces']; rng=np.random.default_rng(12)
A0,B0,A1,B1=(f(s['rect'][i] for s in SP) for f,i in((min,0),(min,1),(max,2),(max,3))); pad=8
OX=int(np.ceil((B1-A0)*12))+pad; OY=int(np.ceil(-min(s['rect'][0]+s['rect'][1] for s in SP)*6))+H+pad; W=int(np.ceil((A1-B0)*12))+OX+pad; HH=int(np.ceil(max(s['rect'][2]+s['rect'][3] for s in SP)*6))+OY+pad+70
W+=-W%2; HH+=-HH%2; pt=lambda a,b,z=0:((a-b)*12+OX,(a+b)*6+OY-z); print('picture',W,HH,'pixels')
img=np.zeros((HH,W,3),np.float32); hid=np.zeros((HH,W),np.uint8); planes=[None]          # hid = which wall or piece covers a pixel; 0 = nothing
yy,xx=np.mgrid[0:HH,0:W]; S=(xx+.5-OX)/12; Q=(yy+.5-OY)/6; FA=(S+Q)/2; FB=(Q-S)/2; kit_noise=rng.normal(0,1,(HH,W)).astype(np.float32)
# ---- floors ----
own=np.zeros((HH,W),np.int16)
# where every pixel is in the world, for the light: tile a, tile b, height, what it is (0 floor, 1 and 2 walls, 3 furniture, 4 dark edges, 5 KC's painting, -1 nothing), which lamp's tube it is, and how far left or right on its piece
PA,PB,PZ=FA.astype(np.float32),FB.astype(np.float32),np.zeros((HH,W),np.float32); PN=np.full((HH,W),-1,np.int8); PE=np.zeros((HH,W),np.int16); PX_=np.zeros((HH,W),np.float32); WALLS=[]; PROPS=[]; LAMPS=[]; dice=np.random.default_rng(23)
for i,s in enumerate(SP):
    if s.get('painted'): continue
    a0,b0,a1,b1=s['rect']; own[(FA>=a0)&(FA<a1)&(FB>=b0)&(FB<b1)]=i+1
floor=own>0; ia,ib=np.floor(FA).astype(int),np.floor(FB).astype(int); tile=((np.sin(ia*127.1+ib*311.7)*43758.5)%1+1)%1; fa,fb=FA-ia,FB-ib
base=np.array([158,171,182],np.float32); f=base*(1+(tile[...,None]-.5)*.13)+kit_noise[...,None]*2.6; f[tile>.93]*=.80; line=((fa<1/11)|(fb<1/11)); f[line]*=.80
KIND={'unlisted':(.62,.60,.78),'far':(.52,.66,.62),'boss':(.40,.40,.66),'lift':(.86,.9,.9),'maintenance':(.72,.74,.76),'supply':(.86,.88,.9),'containment':(.92,.95,.9),'treatment':(.98,1.0,.98),'medication':(.95,1.,.97)}
for i,s in enumerate(SP):
    if s.get('kind') in KIND: f[own==i+1]*=np.array(KIND[s['kind']],np.float32)
for i,s in enumerate(SP):                                                       # what each kind of room has on its floor
    if s.get('painted') or s['id'][-3:]=='_in': continue
    a0,b0,a1,b1=s['rect']; m=own==i+1; q=DT.floor(s.get('kind'),a1-a0,b1-b0,900+i,None if s.get('kind') else 'a' if a1-a0>b1-b0 else 'b'); u,v=np.clip(((FA[m]-a0)*12).astype(int),0,q.h-1),np.clip(((FB[m]-b0)*12).astype(int),0,q.w-1); k=q.a[u,v][:,None]; f[m]=f[m]*q.tint[u,v]*(1-k)+q.ink[u,v]*k*(np.array(KIND.get(s.get('kind'),(1,1,1)))*.25+.75)
img[floor]=f[floor]; PN[floor]=0
STAINS=[]; STANDS=[]; CLOTHS=[]; TAPS=[]; SCREENS=[]
def splat(a,b,size,wet=1.):
    if size>.65: STAINS.append([round(float(a),2),round(float(b),2),round(float(.9*size),2)])          # you can tread in it
    for _ in range(int(26*size)):
        x,y=pt(a+rng.normal(0,.42*size),b+rng.normal(0,.42*size)); q=int(x),int(y); w=rng.integers(1,2+int(3*size)); r=slice(max(0,q[1]),q[1]+max(1,w//2)),slice(max(0,q[0]),q[0]+w); m=own[r]>0; img[r][m]=img[r][m]*(1-.62*wet)+np.array([26,28,104])*.62*wet
for i,s in enumerate(SP):
    if s.get('painted'): continue
    a0,b0,a1,b1=s['rect']; n=max(1,int((a1-a0)*(b1-b0)/30)) if s['id'][-3:]!='_in' else 0
    if s.get('kind')=='boss': n=12
    for _ in range(n): splat(rng.uniform(a0+.6,a1-.6),rng.uniform(b0+.6,b1-.6),rng.uniform(.5,1.5))
# front edges: the slab's thickness
edge=np.zeros_like(floor)
for k in range(1,5): dn=np.roll(floor,k,0); dn[:k]=False; e=dn&~floor&~edge; img[e]=np.array([74,78,82] if k<2 else [46,48,50],np.float32); edge|=e; PN[e]=4
# ---- light: pools under the lamps, dim between ----
def mood(space):
    m=LT.MOODS['room' if space and space.get('kind') else 'hall']; k=dice.random()
    for n,p in m:
        if k<p: return n
        k-=p
    return m[0][0]
def light(a,b,space,plane=None,z=27,v=1.,m=None,r=None):
    """A lamp on a wall (plane a or b), or one in the ceiling (plane None)."""
    c,s_,r_=LT.KIND.get((space or {}).get('kind'),LT.KIND[None]); x,y=pt(a,b); off={'a':(.28,0),'b':(0,.28),None:(0,0)}[plane]
    LAMPS.append(dict(i=len(LAMPS),pos=(a+off[0],b+off[1],z),plane=plane,half=.7,c=c,v=v*s_,r=r or r_,at=(x,y),mood=m or mood(space),secret=(space or {}).get('secret'),slope='b' if plane=='b' else 'a',**({'lamp':(x,y-z-4),'base':(x,y)} if plane else {}))); return len(LAMPS)
# ---- things that stand up, drawn from the back to the front ----
draw=[]; blocks=[]
walk_cells=lambda a,b:any(s['rect'][0]<a<s['rect'][2] and s['rect'][1]<b<s['rect'][3] for s in SP)
def hides(plane,c,t):
    """Would a tall wall here cover floor somebody walks on?"""
    for back in np.arange(.5,H/12,.5):                                         # straight up the screen = back along both directions equally
        a,b=(c-back,t-back) if plane=='a' else (t-back,c-back)
        if walk_cells(a,b): return True
    return False
def face(plane,h,u,red):
    lit=np.array([150,160,168] if plane=='b' else [132,141,149],np.float32); low=np.array([98,104,109] if plane=='b' else [84,90,95],np.float32); t=lit if h>15 else low
    v=t*(1+.05*np.sin(u*2.1)+.04*np.sin(u*7.7+1))*(1-.10*max(0,(h-28)/12)); 
    if h in(15,16): v=low*.62
    if h<2: v=low*.5
    if abs(u%4)<.08: v=v*.78
    return v
def mark(y,x,c,t,z,plane): PA[y,x],PB[y,x]=(c,t) if plane=='a' else (t,c); PZ[y,x]=z; PN[y,x]=1 if plane=='a' else 2; PE[y,x]=0
SECRET={q['id']:set() for q in plan['secrets']}; MIR=[(q['b'],q['a']) for q in plan['mirrors']]; near_mirror=lambda pl,c,t:pl=='b' and any(abs(c-b)<.01 and abs(t-a)<1.9 for b,a in MIR)
def wall(plane,c,t0,t1,doors,space):
    """plane a: a=c, runs along b (rises to the right). plane b: b=c, runs along a (falls to the right)."""
    meet=lambda t:space is not None and walk_cells(*((c-.25,t) if plane=='a' else (t,c-.25))) and all(abs(t-d)>1.55 for d in doors)
    n=int(round((t1-t0)*12)); streak=rng.uniform(.0,1,n); streak=np.convolve(streak,np.ones(3)/3,'same'); segs=[]
    for k in range(n):
        t=t0+(k+.5)/12; dr=next((d for d in doors if abs(t-d)<2.0),None); tall=dr is not None or not hides(plane,c,t)
        if not meet(t): segs.append((k,t,H if tall else 5,dr))
    x_=lambda t:pt(c,t) if plane=='a' else pt(t,c)
    full=np.zeros(n,bool); full[[q[0] for q in segs]]=True; WALLS.append((plane,c,t0,full))
    taken=[]; art=[]
    def go(m,idx=len(planes)):                                                  # drawn a tile at a time, so furniture near the wall is never cut off by it
        for k,t,h,dr in segs:
            if int(np.floor(t))!=m: continue
            x,y=x_(t); x=int(np.floor(x)); y=int(round(y)); g=streak[k]
            for z in range(h):
                if dr is not None and abs(t-dr)<.82 and z<35: 
                    continue                                                    # the doorway: what is behind shows through
                v=face(plane,z,t,0)
                k_=min(n-1,int((t-t0)*12)); w_=art[0]; v=v*w_.tint[H-1-z,k_]; q_=w_.a[H-1-z,k_]; v=v*(1-q_)+w_.ink[H-1-z,k_]*q_ if h==H else v
                if g>.62 and z<h-2: v=v*(1-.28*(g-.62)/.38*min(1,(h-z)/18+.25))
                if dr is not None and abs(t-dr)<1.0: v=np.array([70,72,76],np.float32)*(1.25 if abs(t-dr)<.9 else .8)
                if 0<=y-z-1<HH and 0<=x<W: img[y-z-1,x]=v+kit_noise[y-z-1,x]*2.2; hid[y-z-1,x]=idx; mark(y-z-1,x,c,t,z,plane)
            for z in range(h,h+4):                                              # the wall's dark top
                if 0<=y-z-1<HH and 0<=x<W: img[y-z-1,x]=(30,30,31) if z<h+3 else (62,62,63); hid[y-z-1,x]=idx; PN[y-z-1,x]=4; PE[y-z-1,x]=0
    if space and space.get('secret'): SECRET[space['secret']].add(len(planes))
    planes.append((plane,c)); draw.extend((c+m,lambda m=m:go(m)) for m in sorted({int(np.floor(t)) for _,t,_,_ in segs}))
    # lamps, papers and stains on the wall, away from the doors
    t=t0+2.2
    while t<t1-1.4:
        u=0; i=min(range(len(segs)),key=lambda i:abs(segs[i][1]-t)); ok=segs[i][2]==H and abs(segs[i][1]-t)<.2 and all(abs(t-d)>2.3 for d in doors)
        if ok and near_mirror(plane,c,t): t+=2; ok=False
        if ok: taken.append(t-t0); stick(plane,c,t,'lamp_'+plane,27,light(*((c,t) if plane=='a' else (t,c)),space,plane))
        t+=rng.uniform(6,8.5) if t1-t0>14 else rng.uniform(4,5.5)
        u=t-rng.uniform(2,3)
        if plane=='b' and t0+1<u<t1-1.5 and not hides(plane,c,u) and not near_mirror(plane,c,u) and not meet(u) and all(abs(u-d)>2.6 for d in doors) and rng.random()<.6: taken.append(u-t0); stick(plane,c,u,rng.choice(['paper','notice']),15)
    taken+=[a-t0 for b,a in MIR if plane=='b' and abs(b-c)<.01]; art.append(DT.wall((space or {}).get('kind'),n,H,[d-t0 for d in doors],taken,plane,int(abs(c*131+t0*17))+(7 if plane=='a' else 0),np.isin(np.arange(n),[q[0] for q in segs if q[2]==H])))
def stick(plane,c,t,name,z,lamp=0):
    p=D[name]
    def go():
        x,y=pt(c,t) if plane=='a' else pt(t,c); h,w=p.shape[:2]; x0=int(x-w/2); y0=int(y-z-h/2-4); put(p,x0,y0,None)
        if lamp: q=(p[...,3]>0)&(p[...,:3].min(2)>140); PE[y0:y0+h,x0:x0+w][q]=lamp
    draw.append((c+t+.76,go))
def put(p,x0,y0,idx,at=None):
    h,w=p.shape[:2]; ya,xa=max(0,y0),max(0,x0); yb,xb=min(HH,y0+h),min(W,x0+w); q=p[ya-y0:yb-y0,xa-x0:xb-x0]; m=q[...,3]>0; img[ya:yb,xa:xb][m]=q[...,:3][m]
    if idx: hid[ya:yb,xa:xb][m]=idx
    if at:
        u=(xx[ya:yb,xa:xb]-(x0+w/2))/(w/2)
        for buf,v in((PA,at[0]),(PB,at[1]),(PZ,np.maximum(0,at[2]-yy[ya:yb,xa:xb])),(PN,3),(PE,0),(PX_,u)): buf[ya:yb,xa:xb][m]=v[m] if isinstance(v,np.ndarray) else v
BASINS=[]; LOOKS=[['papers',7.7,12.5],['papers',35.5,-15]]          # what can be looked at up close: which picture, and where. The loose papers lie on the floor
LOOK=dict(bed='under',bed2='under',stand='drip',curtain_front='curtain',shelf='jars',cabinet='fingers',cart='tools',trolley='tools',box6='crate',drawers='crate',stool='stool')
def prop(name,a,b,foot,rad=(1,1),mirror=False,shadow=True):
    """foot = where the piece's middle touches the floor, as a share of its width and height. rad = the floor it takes up, in tiles."""
    p=D[name][:,::-1].copy() if mirror else D[name]; idx=len(planes); planes.append(('p',a+b)); 
    for s in SP:
        if s.get('secret') and s['rect'][0]<a<s['rect'][2] and s['rect'][1]<b<s['rect'][3]: SECRET[s['secret']].add(idx)
    def go():
        x,y=pt(a,b); h,w=p.shape[:2]
        ao=np.exp(-(((xx-x)/(rad[0]*13))**2+((yy-y)/(rad[0]*6.5))**2)**1.4)*(.5 if shadow else .3); ao[PN!=0]=0; img[:]*=1-ao[...,None]          # where it touches the floor
        x0,y0=int(x-w*foot[0]),int(y-h*foot[1]); put(p,x0,y0,idx,(a,b,y)); sec=next((s['secret'] for s in SP if s.get('secret') and s['rect'][0]<a<s['rect'][2] and s['rect'][1]<b<s['rect'][3]),None); m_=lambda q:w-1-q if mirror else q
        if name=='stand': STANDS.append([x0+m_(9),y0+15,y0+27,sec])                                # the line under the bag
        if name in('sink','basin'): TAPS.append([x0+8,y0+4,y0+8,sec])
        if name=='monitor': SCREENS.append([x0,y0,sec])
        if name=='curtain_front': CLOTHS.append(dict(plane=idx,poly=[[x0+m_(q),y0+z] for q,z in((5,7),(30,19),(30,50),(5,38))],secret=sec))
    draw.append((a+b,go)); blocks.append([a,b,rad[0],rad[1]]); PROPS.append((idx,a,b,min(rad)*.72+(.35 if rad[0]>1.5 else 0),p.shape[0]*foot[1]*(.8 if rad[0]>1.5 else .92) if foot[1]<1.5 else 0))
    if name in LOOK: LOOKS.append([LOOK[name],round(a,2),round(b,2)])
    if name in('sink','basin'): BASINS.append([round(a,2),round(b,2)])
# walls and their doors
DO=plan['doors']
for s in SP:
    a0,b0,a1,b1=s['rect']
    for c in s.get('walls',''):
        pl,cc,t0,t1=('a',a0,b0,b1) if c=='L' else ('b',b0,a0,a1); wall(pl,cc,t0,t1,[(d['at'][1] if pl=='a' else d['at'][0]) for d in DO if d['wall']==pl and abs((d['at'][0] if pl=='a' else d['at'][1])-cc)<.01],s)
for d in DO:                                                                    # gates standing across a hall
    if d['id'] in('east','west'): t=d['at'][0]; wall('b',d['at'][1],t-1.5,t+1.5,[t],None)
SID={s['id']:s for s in SP}; R={s['id']:s['rect'] for s in SP}; C=lambda i,u,v:(R[i][0]+(R[i][2]-R[i][0])*u,R[i][1]+(R[i][3]-R[i][1])*v)
def bed(i,u,v,k='bed'): prop(k,*C(i,u,v),(.5,.72),(1.7,1.1))
for i in('pat','conta','contb'): bed(i,.34,.3); prop('drawers',*C(i,.72,.12),(.5,.8),(.7,.7)); prop('stand',*C(i,.1,.55),(.5,.95),(.4,.4),shadow=False)
bed('pat',.36,.78,'bed2'); prop('sink',*C('pat',.9,.12),(.5,.95),(.5,.5)); prop('curtain_front',*C('contb',.8,.62),(.5,.75),(1.2,.4)); prop('cart',*C('conta',.8,.6),(.5,.8),(.8,.7))
for u in(.2,.45,.7): prop('shelf',*C('med',u,.1),(.55,.86),(.9,.6))
prop('cabinet',*C('med',.1,.42),(.5,.85),(.7,.7)); prop('trolley',*C('med',.72,.66),(.5,.82),(.9,.8)); prop('basin',*C('med',.92,.12),(.5,.85),(.6,.6))
for u in(.18,.42,.66,.9): prop('shelf',*C('supply',u,.1),(.55,.86),(.9,.6))
prop('box6',*C('supply',.2,.62),(.5,.7),(.6,.6)); prop('box6',*C('supply',.34,.72),(.5,.7),(.6,.6)); prop('cabinet',*C('supply',.12,.36),(.5,.85),(.7,.7))
prop('chair',*C('treat',.5,.5),(.56,.8),(1.3,1.1)); prop('monitor',*C('treat',.03,.3),(.4,2.2),(.1,.1),shadow=False); prop('console',*C('treat',.12,.32),(.5,.8),(.7,.7)); prop('machine',*C('treat',.08,.62),(.5,.8),(.7,.7)); prop('stool',*C('treat',.72,.62),(.5,.9),(.4,.4)); prop('trays',*C('treat',.3,.75),(.5,.85),(.6,.5))
for u in(.55,.75): prop('cabinet',*C('treat',u,.09),(.5,.85),(.7,.7))
for v in(.3,.5,.7): prop('drawers',*C('wait',.1,v),(.5,.8),(.6,.6))
prop('trolley',*C('wait',.6,.16),(.5,.82),(.9,.8)); prop('sink',*C('wait',.86,.1),(.5,.95),(.5,.5)); prop('stool',*C('wait',.45,.5),(.5,.9),(.4,.4)); prop('stool',*C('wait',.65,.55),(.5,.9),(.4,.4)); prop('stool',*C('wait',.45,.75),(.5,.9),(.4,.4))
prop('chair',*C('assess',.36,.38),(.56,.8),(1.3,1.1)); prop('cabinet',*C('assess',.12,.2),(.5,.85),(.7,.7)); prop('basin',*C('assess',.82,.1),(.5,.85),(.6,.6)); prop('cart',*C('assess',.78,.72),(.5,.8),(.8,.7))
for v in(.2,.45,.7): prop('machine',*C('maint',.1,v),(.5,.8),(.7,.7))
for u in(.35,.6,.85): prop('cabinet',*C('maint',u,.1),(.5,.85),(.7,.7))
prop('box6',*C('maint',.5,.7),(.5,.7),(.6,.6))
prop('nurse',*C('boss',.5,.34),(.5,.97),(1.6,1.3)); NURSE=[len(planes)-1,len(blocks)-1]; PROPS.pop(); cv2.imwrite(str(O/'nurse.png'),D['nurse'])          # she is drawn live: she breathes
AFTER={}                                                                        # the same spot once she is beaten: no nurse standing, KC's picture of her lying still
def nurse_down(old=draw[-1][1]):
    x,y=(int(v) for v in pt(*C('boss',.5,.34))); box=(slice(y-100,y+44),slice(x-84,x+84)); keep_=img[box].copy(); keep_h=hid[box].copy()
    duty=cv2.imread(str(kit.A/'Manic Charge Nurse -  Duty Concluded.png'))[455:,974:]; body=kit.cut(duty,[(v//2,w//2) for v,w in((985,640),(1050,600),(1110,540),(1180,486),(1240,520),(1310,556),(1396,575),(1398,650),(1385,700),(1398,770),(1330,806),(1200,775),(1140,800),(1080,770),(1000,730))],.33)
    h,w=body.shape[:2]; X,Y=x-w//2,y-h//2-6; m=np.zeros(img.shape[:2],np.float32); m[Y:Y+h,X:X+w]=(body[...,3]>60).astype(np.float32); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); own=np.random.default_rng(41)
    yy,xx=np.mgrid[:m.shape[0],:m.shape[1]].astype(np.float32); n=cv2.resize(own.random((60,80)).astype(np.float32),(m.shape[1],m.shape[0]),interpolation=cv2.INTER_CUBIC); q=((xx-x-10)/50)**2+((yy-y-9)/20)**2+(cv2.GaussianBlur(n,(0,0),5)-.5)*2.2; pool=np.clip((1-q)*9,0,1)[...,None]*.86          # what came out of her
    img[:]=img*(1-pool)+np.array([16,10,62],np.float32)*pool*(.75+.5*(q[...,None]>.72))
    for dy,s,k in((3,1.6,.85),(6,5,.6)): img[:]*=1-k*cv2.GaussianBlur(np.roll(m,(dy,-2),(0,1)),(0,0),s)[...,None]                                         # the dark right under her, then the soft one
    f=body[...,:3].astype(np.float32)*np.array([.62,.60,.70]); edge=cv2.GaussianBlur((body[...,3]>60).astype(np.float32),(0,0),3.2); f*=(.45+.75*np.clip(edge*1.35-.35,0,1))[...,None]*np.linspace(1.12,.74,h,dtype=np.float32)[:,None,None]; body=body.copy(); body[...,:3]=np.clip(f,0,255).astype(body.dtype); put(body,X,Y,None)
    LYING=[]; a0,b0=C('boss',.5,.34); o_=pt(a0,b0); solid=cv2.erode(m,np.ones((3,3),np.uint8))
    for i in range(-14,15):
        for j in range(-14,15):
            a,b=a0+i*.5,b0+j*.5; u,v=(int(round(t)) for t in pt(a,b))
            if solid[v,u]>.5: LYING.append([round(a,2),round(b,2),.42,.42])
    AFTER.update(box=box,img=img[box].copy(),at=[x-84,y-100],lying=LYING,was=keep_,under=keep_h); img[box]=keep_; hid[box]=keep_h
draw[-1]=(draw[-1][0],nurse_down)
for u in(.08,.2,.8,.92): prop('cabinet',*C('boss',u,.06),(.5,.85),(.7,.7))
for v in(.25,.45,.7): prop('machine',*C('boss',.05,v),(.5,.8),(.7,.7))
bed('boss',.24,.62); bed('boss',.8,.62,'bed2'); prop('trolley',*C('boss',.33,.2),(.5,.82),(.9,.8)); prop('trays',*C('boss',.68,.2),(.5,.85),(.6,.5)); prop('stand',*C('boss',.14,.5),(.5,.95),(.4,.4),shadow=False); light(*C('boss',.5,.42),SID['boss'],z=56,v=1.1,m='buzz',r=10); light(*C('treat',.5,.5),SID['treat'],z=56,v=1.1,m='steady',r=6)
for i,a,b,k in(('h2',-13,-33.2,'cart'),('h2',5.2,-33.3,'drawers'),('h2',20.5,-33.2,'trolley'),('h3',21.8,-3,'cart'),('h3',21.8,17,'drawers'),('h6',4.3,22.8,'trolley'),('h9',-14,12.8,'cart'),('h10',-29.2,-20,'drawers'),('h10',-29.2,-2,'cart'),('lift',-26,-37,'cabinet')): prop(k,a,b,(.5,.82),(.8,.6))
# rooms that are not there at first
prop('bed',*C('unl',.32,.34),(.5,.72),(1.7,1.1)); prop('bed2',*C('unl',.36,.78),(.5,.72),(1.7,1.1)); prop('stand',*C('unl',.12,.55),(.5,.95),(.4,.4),shadow=False); prop('machine',*C('unl',.08,.2),(.5,.8),(.7,.7)); prop('box6',*C('unl',.8,.2),(.5,.7),(.6,.6))
prop('chair',*C('far',.3,.5),(.56,.8),(1.3,1.1),mirror=True); prop('shelf',*C('far',.18,.1),(.55,.86),(.9,.6),mirror=True); prop('cabinet',*C('far',.85,.12),(.5,.85),(.7,.7),mirror=True); prop('curtain_front',*C('far',.78,.66),(.5,.75),(1.2,.4),mirror=True)
for q in plan['mirrors']: assert not hides('b',q['b'],q['a']),q; stick('b',q['b'],q['a'],'mirror',17)
# the elevator: steel doors on the outer edge of the level
def lift():
    c,t=R['lift'][0],(R['lift'][1]+R['lift'][3])/2
    for k in range(-34,34):
        x,y=pt(c,t+(k+.5)/12); x=int(np.floor(x)); y=int(round(y)); m=abs(k)
        for z in range(H):
            v=None
            if m>=30 and z<37 or 33<=z<37: v=np.array([44,46,50])*(1.5 if m==30 or z==33 else 1)         # frame
            elif m<30 and z<33:                                                                       # two steel leaves
                v=np.array([126,134,138])*(1.12-.014*z)*(.84+.16*abs(np.sin(k*.42)));
                if m<2: v=np.array([16,16,18])
                elif m in(2,16,29): v=v*.62
                elif m==3 or z in(1,31): v=v*1.25
                if z<3: v=np.array([60,56,50])*(1 if (k//2)%2 else .6)
                if 4<z<17 and np.sin(k*1.7)+np.sin(k*.61+2)>1.15-(z<11)*.5: v=v*.45+np.array([18,20,78])*.55   # stains
            if v is not None: img[y-z-1,x]=np.minimum(255,v)+kit_noise[y-z-1,x]*2; mark(y-z-1,x,c,t+(k+.5)/12,z,'a')
    x,y=pt(c,t); x,y=int(x),int(y)-H+2; img[y-2:y+3,x-7:x+7]=(20,20,22); img[y-1:y+2,x-5:x-3]=(40,40,215); img[y-1:y+2,x-1:x+1]=(26,26,60); img[y-1:y+2,x+3:x+5]=(26,26,60)     # floor lamps, one lit
    x,y=pt(c,t+3.6); x,y=int(x),int(y); img[y-23:y-13,x-2:x+3]=(58,62,66); img[y-21:y-19,x-1:x+2]=(40,40,225); img[y-17:y-15,x-1:x+2]=(30,32,60)                                    # call plate
draw.append((R['lift'][0]+sum(R['lift'][1::2])/2+.02,lift)); light(R['lift'][0]+2.4,-33.5,SID['lift'],z=50,v=.8,m='steady',r=6)
# KC's painting goes in the middle, whole
src=kit.ward.astype(np.float32); blk=(kit.ward.max(2)<14).astype(np.uint8); _,l=cv2.connectedComponents(blk,connectivity=4); bg=np.isin(l,np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]])); bg&=blk>0
door1=kit.poly(kit.ward.shape,[(1183,74),(1237,98),(1237,206),(1183,182)])          # the far door, cut open: a leaf covers it while it is shut
pm=~(bg|door1); sm=cv2.resize(pm.astype(np.float32),(335,266),interpolation=cv2.INTER_AREA)>.5; PXO,PYO=OX-172.5,OY-162.5
def FLOORP():                                                                   # the painting's floor: light, grey, and inside KC's halls and rooms (same outline as ward.js)
    m=np.zeros(kit.ward.shape[:2],np.uint8)
    for q in([(1195,192),(1290,240),(1172,292),(1030,350),(1030,372),(795,488),(790,570),(905,632),(935,600),(1150,704),(1072,752),(945,690),(745,778),(598,850),(598,640),(470,572),(362,510),(470,456),(515,498),(575,530),(628,540),(655,528),(655,468),(880,362),(945,330),(985,312)],[(598,735),(745,776),(392,966),(280,896),(380,858),(462,816),(500,790),(590,806)],[(372,520),(470,456),(438,448),(358,484),(262,514),(222,530),(268,548)]): cv2.fillPoly(m,[np.array(q,np.int32)],1)
    g=np.zeros((HH,W),bool); x0,y0=int(round(PXO)),int(round(PYO)); g[y0:y0+266,x0:x0+335]=(cv2.resize(m,(335,266),interpolation=cv2.INTER_AREA)>0)&sm; return g
WARD=len(planes); planes.append(('w',0))
def painting():
    x0,y0=int(round(PXO)),int(round(PYO)); r=img[y0:y0+266,x0:x0+335]; r[sm]=kit.small.astype(np.float32)[sm]; hid[y0:y0+266,x0:x0+335][sm]=WARD; PN[y0:y0+266,x0:x0+335][sm]=5; PE[y0:y0+266,x0:x0+335][sm]=0
draw.append((-1.,painting))
for _,go in sorted(draw,key=lambda q:q[0]): go()
# corners and edges are darker: floor beside walls, walls near the floor, the ceiling and each other
near=np.full((HH,W),9.,np.float32)
for pl,c,t0,full in WALLS:
    u,v=(PA,PB) if pl=='a' else (PB,PA); i=np.clip(((v-t0)*12).astype(int),0,len(full)-1); on=(v>=t0)&(v<t0+len(full)/12)&full[i]; same=PN==(1 if pl=='a' else 2); near=np.where(on&~same&(PN>=0)&(PN<3),np.minimum(near,np.abs(u-c)),near)
ao=1-.42*np.exp(-near/.55); w_=(PN==1)|(PN==2); ao*=np.where(w_,1-.30*np.exp(-PZ/3.)-.16*np.exp(-np.maximum(0,H-PZ)/4.),1); ao[PN>2]=1; img*=ao[...,None]*np.where((PN>=0)&(PN<5),1.32,1.)[...,None]
# KC's painted lamps, and the ones his floor reflections say are in the ceiling: where the pool lies, where the tube is (pixels of the painting)
x0,y0=int(round(PXO)),int(round(PYO)); PL=[((230,400),(135,293),7.5,.72,'buzz'),((690,270),(621,149),7.5,.72,'steady'),((1120,250),(1082,109),6.5,.55,'steady'),((1210,190),(1207,55),5,.4,'fail'),((330,740),(226,619),7.5,.72,'fail'),((880,850),(886,779),6.5,.6,'buzz'),((875,420),None,8.5,.52,'steady'),((885,655),None,9,.62,'steady'),((540,800),None,7,.42,'buzz'),((1140,500),None,6.5,.45,'steady'),((610,560),None,8,.38,'steady')]
for (x,y),q,r,v,m in PL:
    x,y=x/4+x0,y/4+y0; s_=(x-OX)/12; q_=(y-OY)/6; LAMPS.append(dict(i=len(LAMPS),painted=True,pos=((s_+q_)/2,(q_-s_)/2,30 if q else 56),plane=None,c=(1.,.94,.80),v=v,r=r,at=(x,y),mood=m,slope='a',**({'lamp':(q[0]/4+x0,q[1]/4+y0)} if q else {})))
LAMPS[-8]['slope']='b'
MEET=AIR.shade(PA,PB,PZ,PN,WALLS,PROPS,STAINS); WETS=AIR.wet(img,PN,np.isin(own,[i+1 for i,s in enumerate(SP) if s.get('kind') in('boss','unlisted')])); img*=MEET                                   # the dark where things meet
LIGHTS=LT.bake((PA,PB,PZ,PN,hid,PE,PX_),WALLS,[p for p in PROPS if p[4]>0],LAMPS,img,O/'light.webp',O/'glow.webp',PN>=0,WETS); AIR.beams(PA,PB,PZ,PN,LAMPS,LIGHTS,(OX,OY),O/'air.webp')
cv2.imwrite(str(O/'after.png'),np.dstack([np.clip(AFTER['img']*1.32*MEET[AFTER['box']],0,255),255*((np.abs(AFTER['img']-AFTER['was']).max(2)>.6)&(hid[AFTER['box']]==AFTER['under']))]).astype(np.uint8));          # only what changed, and nothing that stands in front
cv2.imwrite(str(O/'floor.png'),np.dstack([np.zeros((HH,W,3),np.uint8),((PN==0)|((PN==5)&FLOORP())).astype(np.uint8)*255])); LT.preview(np.clip(img,0,255),LIGHTS,O/'light.webp',O/'glow.webp','/tmp/op/lit.png')
secret=[]                                                                       # a black cover for each hidden place, taken off when it appears
for q in plan['secrets']:
    m=np.isin(own,[i+1 for i,s in enumerate(SP) if s.get('secret')==q['id']]); e=m.copy()
    for k in range(1,5): dn=np.roll(m,k,0); e|=dn&(own==0)
    planes_q=np.isin(hid,list(SECRET[q['id']])); m=(e&((hid==0)|planes_q))|planes_q; ys,xs=np.nonzero(m); y0_,y1_,x0__,x1_=ys.min(),ys.max()+1,xs.min(),xs.max()+1; c=np.zeros((y1_-y0_,x1_-x0__,4),np.uint8); c[...,3]=m[y0_:y1_,x0__:x1_]*255; cv2.imwrite(str(O/f"hide_{q['id']}.png"),c); secret.append(dict(q,at=[int(x0__),int(y0_)],size=[int(x1_-x0__),int(y1_-y0_)],planes=sorted(SECRET[q['id']])))
out=np.clip(img,0,255).astype(np.uint8); cv2.imwrite(str(O/'level.png'),out,[cv2.IMWRITE_PNG_COMPRESSION,9])
big=np.zeros((1064,1340,4),np.uint8); big[...,:3]=kit.ward; top=(hid[y0:y0+266,x0:x0+335]==WARD).astype(np.uint8); big[...,3]=(pm&(cv2.resize(top,(1340,1064),interpolation=cv2.INTER_NEAREST)>0))*255; leafy=np.dstack([kit.W3[66:212,1176:1244],kit.poly(kit.ward.shape,[(1183,74),(1237,98),(1237,206),(1183,182)])[66:212,1176:1244].astype(np.uint8)*255]); cv2.imwrite(str(O/'far_door.png'),leafy); cv2.imwrite(str(O/'ward.webp'),big,[cv2.IMWRITE_WEBP_QUALITY,90]); cv2.imwrite(str(O/'hidden.png'),np.repeat(hid[...,None],3,2),[cv2.IMWRITE_PNG_COMPRESSION,9])
leaf=lambda p:p; doors=[]
for n in('door_a','door_b'): cv2.imwrite(str(O/f'{n}.png'),D[n])
assert len(planes)<256,len(planes)
E=plan['escape']; names=[q[0] for q in E['rooms']]; dd={d['id']:d for d in DO}; ox,oy=33+1,55+1; ways=[]
for a,b,how in E['ways']:
    cells=[]
    if isinstance(how,list): A,B=(R2:={q[0]:q[1] for q in E['rooms']})[a],R2[b]; across=A[2]==B[0] or B[2]==A[0]; x,y=how; door=None
    else:
        d=dd.get(how); door=how if d else None; box=R.get(how+'_in') or R.get(how)
        if how in('east','west'): across=False; x,y=int(np.floor(d['at'][0])),int(np.floor(d['at'][1])); cells=[[x,y]]
        elif how=='north': across=False; x,y=-4,-16
        else:
            x0,y0,x1,y1=map(int,box); across=(d['wall']=='a') if d else True; mid=int(np.floor(d['at'][1 if across else 0])) if d else (y0+1); cells=[[c,mid] for c in range(x0,x1)] if across else [[mid,c] for c in range(y0,y1)]; x,y=cells[-1] if d else cells[1]
    ways.append(dict(a=names.index(a),b=names.index(b),x=x+ox,y=y+oy,across=bool(across),door=door,cells=[[c+ox,e+oy] for c,e in cells]))
for i,(a,b,ra,rb) in enumerate(blocks):                                         # nothing standing by a back wall leaves a strip behind it to squeeze into (KC's note, 2026-12-24)
    q=next((s['rect'] for s in SP if not s.get('painted') and s['rect'][0]<a<s['rect'][2] and s['rect'][1]<b<s['rect'][3]),None)
    if not q or i==NURSE[1]: continue
    if 0<b-rb-q[1]<.95: b,rb=(b+rb+q[1])/2,(b+rb-q[1])/2
    if 0<a-ra-q[0]<.95: a,ra=(a+ra+q[0])/2,(a+ra-q[0])/2
    blocks[i]=[a,b,ra,rb]
data=dict(size=[W,HH],origin=[OX,OY],ward=[x0_:=int(round(PXO)),int(round(PYO))],planes=planes,blocks=[[round(v,2) for v in b] for b in blocks],spaces=[{k:s[k] for k in('id','name','rect','kind','painted','walls','secret') if k in s} for s in SP],links=plan['links'],doors=DO,keys=plan['keys'],start=plan['start'],nurse=C('boss',.5,.34),nurse_i=NURSE,after=AFTER['at'],lying=AFTER['lying'],stains=STAINS,stands=STANDS,taps=TAPS,screens=SCREENS,cloths=CLOTHS,basins=BASINS,looks=LOOKS,secrets=secret,mirrors=plan['mirrors'],lights=LIGHTS,ambient=LT.AMBIENT,lift=[R['lift'][0],sum(R['lift'][1::2])/2],chair=C('treat',.5,.5),directory=C('supply',.12,.36),
  escape=dict(size=[73,82],rooms=[[q[0],q[1][0]+ox,q[1][1]+oy,q[1][2]-q[1][0],q[1][3]-q[1][1],q[2]] for q in E['rooms']],ways=ways))
(O/'plan.js').write_text('// Made by tools/level/build_level.py from tools/level/plan.json. Change that file, not this one.\nwindow.LEVEL = '+json.dumps(data,separators=(',',':'))+'\n')
print('walls and pieces',len(planes)-1,{p.name:p.stat().st_size//1024 for p in O.iterdir()})
