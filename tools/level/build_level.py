#!/usr/bin/env python3
"""Builds the whole connected level from plan.json: one picture, what hides what, where you can walk, doors, keys and furniture. Run from the repo root."""
import json, sys, cv2, numpy as np; from pathlib import Path; sys.path.insert(0,'tools/level'); import kit; from kit import D,H
O=Path('game/title/opening/level'); O.mkdir(exist_ok=True); plan=json.loads(Path('tools/level/plan.json').read_text()); SP=plan['spaces']; rng=np.random.default_rng(12)
A0,B0,A1,B1=(f(s['rect'][i] for s in SP) for f,i in((min,0),(min,1),(max,2),(max,3))); pad=8
OX=int(np.ceil((B1-A0)*12))+pad; OY=int(np.ceil(-min(s['rect'][0]+s['rect'][1] for s in SP)*6))+H+pad; W=int(np.ceil((A1-B0)*12))+OX+pad; HH=int(np.ceil(max(s['rect'][2]+s['rect'][3] for s in SP)*6))+OY+pad+70
W+=-W%2; HH+=-HH%2; pt=lambda a,b,z=0:((a-b)*12+OX,(a+b)*6+OY-z); print('picture',W,HH,'pixels')
img=np.zeros((HH,W,3),np.float32); hid=np.zeros((HH,W),np.uint8); planes=[None]          # hid = which wall or piece covers a pixel; 0 = nothing
yy,xx=np.mgrid[0:HH,0:W]; S=(xx+.5-OX)/12; Q=(yy+.5-OY)/6; FA=(S+Q)/2; FB=(Q-S)/2; kit_noise=rng.normal(0,1,(HH,W)).astype(np.float32)
# ---- floors ----
own=np.zeros((HH,W),np.int16)
for i,s in enumerate(SP):
    if s.get('painted'): continue
    a0,b0,a1,b1=s['rect']; own[(FA>=a0)&(FA<a1)&(FB>=b0)&(FB<b1)]=i+1
floor=own>0; ia,ib=np.floor(FA).astype(int),np.floor(FB).astype(int); tile=((np.sin(ia*127.1+ib*311.7)*43758.5)%1+1)%1; fa,fb=FA-ia,FB-ib
base=np.array([158,171,182],np.float32); f=base*(1+(tile[...,None]-.5)*.13)+kit_noise[...,None]*2.6; f[tile>.93]*=.80; line=((fa<1/11)|(fb<1/11)); f[line]*=.80
KIND={'unlisted':(.62,.60,.78),'far':(.52,.66,.62),'boss':(.40,.40,.66),'lift':(.86,.9,.9),'maintenance':(.72,.74,.76),'supply':(.86,.88,.9),'containment':(.92,.95,.9),'treatment':(.98,1.0,.98),'medication':(.95,1.,.97)}
for i,s in enumerate(SP):
    if s.get('kind') in KIND: f[own==i+1]*=np.array(KIND[s['kind']],np.float32)
img[floor]=f[floor]
def splat(a,b,size,wet=1.):
    for _ in range(int(26*size)):
        x,y=pt(a+rng.normal(0,.42*size),b+rng.normal(0,.42*size)); q=int(x),int(y); w=rng.integers(1,2+int(3*size)); r=slice(max(0,q[1]),q[1]+max(1,w//2)),slice(max(0,q[0]),q[0]+w); m=own[r]>0; img[r][m]=img[r][m]*(1-.62*wet)+np.array([26,28,104])*.62*wet
for i,s in enumerate(SP):
    if s.get('painted'): continue
    a0,b0,a1,b1=s['rect']; n=max(1,int((a1-a0)*(b1-b0)/30)) if s['id'][-3:]!='_in' else 0
    if s.get('kind')=='boss': n=12
    for _ in range(n): splat(rng.uniform(a0+.6,a1-.6),rng.uniform(b0+.6,b1-.6),rng.uniform(.5,1.5))
# front edges: the slab's thickness
edge=np.zeros_like(floor)
for k in range(1,5): dn=np.roll(floor,k,0); dn[:k]=False; e=dn&~floor&~edge; img[e]=np.array([74,78,82] if k<2 else [46,48,50],np.float32); edge|=e
# ---- light: pools under the lamps, dim between ----
lamps=[]
def light(a,b,r=5.5,v=1.): lamps.append((a,b,r,v))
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
SECRET={q['id']:set() for q in plan['secrets']}; MIR=[(q['b'],q['a']) for q in plan['mirrors']]; near_mirror=lambda pl,c,t:pl=='b' and any(abs(c-b)<.01 and abs(t-a)<1.9 for b,a in MIR)
def wall(plane,c,t0,t1,doors,space):
    """plane a: a=c, runs along b (rises to the right). plane b: b=c, runs along a (falls to the right)."""
    meet=lambda t:space is not None and walk_cells(*((c-.25,t) if plane=='a' else (t,c-.25))) and all(abs(t-d)>1.55 for d in doors)
    n=int(round((t1-t0)*12)); streak=rng.uniform(.0,1,n); streak=np.convolve(streak,np.ones(3)/3,'same'); segs=[]
    for k in range(n):
        t=t0+(k+.5)/12; dr=next((d for d in doors if abs(t-d)<2.0),None); tall=dr is not None or not hides(plane,c,t)
        if not meet(t): segs.append((k,t,H if tall else 5,dr))
    x_=lambda t:pt(c,t) if plane=='a' else pt(t,c)
    pid=None
    def go(m,idx=len(planes)):                                                  # drawn a tile at a time, so furniture near the wall is never cut off by it
        for k,t,h,dr in segs:
            if int(np.floor(t))!=m: continue
            x,y=x_(t); x=int(np.floor(x)); y=int(round(y)); g=streak[k]
            for z in range(h):
                if dr is not None and abs(t-dr)<.82 and z<35: 
                    continue                                                    # the doorway: what is behind shows through
                v=face(plane,z,t,0)
                if g>.62 and z<h-2: v=v*(1-.28*(g-.62)/.38*min(1,(h-z)/18+.25))
                if dr is not None and abs(t-dr)<1.0: v=np.array([70,72,76],np.float32)*(1.25 if abs(t-dr)<.9 else .8)
                if 0<=y-z-1<HH and 0<=x<W: img[y-z-1,x]=v+kit_noise[y-z-1,x]*2.2; hid[y-z-1,x]=idx
            for z in range(h,h+4):                                              # the wall's dark top
                if 0<=y-z-1<HH and 0<=x<W: img[y-z-1,x]=(30,30,31) if z<h+3 else (62,62,63); hid[y-z-1,x]=idx
    if space and space.get('secret'): SECRET[space['secret']].add(len(planes))
    planes.append((plane,c)); draw.extend((c+m,lambda m=m:go(m)) for m in sorted({int(np.floor(t)) for _,t,_,_ in segs}))
    # lamps, papers and stains on the wall, away from the doors
    t=t0+2.2
    while t<t1-1.4:
        u=0; i=min(range(len(segs)),key=lambda i:abs(segs[i][1]-t)); ok=segs[i][2]==H and abs(segs[i][1]-t)<.2 and all(abs(t-d)>2.3 for d in doors)
        if ok and near_mirror(plane,c,t): t+=2; ok=False
        if ok: stick(plane,c,t,'lamp_'+plane,27); light(*((c+1.2,t) if plane=='a' else (t,c+1.2)))
        t+=rng.uniform(6,8.5) if t1-t0>14 else rng.uniform(4,5.5)
        u=t-rng.uniform(2,3)
        if plane=='b' and t0+1<u<t1-1.5 and not hides(plane,c,u) and not near_mirror(plane,c,u) and not meet(u) and all(abs(u-d)>2.6 for d in doors) and rng.random()<.6: stick(plane,c,u,rng.choice(['paper','notice']),15)
def stick(plane,c,t,name,z):
    p=D[name]
    def go():
        x,y=pt(c,t) if plane=='a' else pt(t,c); h,w=p.shape[:2]; x0=int(x-w/2); y0=int(y-z-h/2-4); put(p,x0,y0,None)
    draw.append((c+t+.76,go))
def put(p,x0,y0,idx):
    h,w=p.shape[:2]; ya,xa=max(0,y0),max(0,x0); yb,xb=min(HH,y0+h),min(W,x0+w); q=p[ya-y0:yb-y0,xa-x0:xb-x0]; m=q[...,3]>0; img[ya:yb,xa:xb][m]=q[...,:3][m]
    if idx: hid[ya:yb,xa:xb][m]=idx
BASINS=[]
def prop(name,a,b,foot,rad=(1,1),mirror=False,shadow=True):
    """foot = where the piece's middle touches the floor, as a share of its width and height. rad = the floor it takes up, in tiles."""
    p=D[name][:,::-1].copy() if mirror else D[name]; idx=len(planes); planes.append(('p',a+b)); 
    for s in SP:
        if s.get('secret') and s['rect'][0]<a<s['rect'][2] and s['rect'][1]<b<s['rect'][3]: SECRET[s['secret']].add(idx)
    def go():
        x,y=pt(a,b); h,w=p.shape[:2]
        if shadow: e=(((xx-x)/(w*.52))**2+((yy-y)/(w*.2))**2<1)&floor; img[e]*=.72
        put(p,int(x-w*foot[0]),int(y-h*foot[1]),idx)
    draw.append((a+b,go)); blocks.append([a,b,rad[0],rad[1]])
    if name in('sink','basin'): BASINS.append([round(a,2),round(b,2)])
# walls and their doors
DO=plan['doors']
for s in SP:
    a0,b0,a1,b1=s['rect']
    for c in s.get('walls',''):
        pl,cc,t0,t1=('a',a0,b0,b1) if c=='L' else ('b',b0,a0,a1); wall(pl,cc,t0,t1,[(d['at'][1] if pl=='a' else d['at'][0]) for d in DO if d['wall']==pl and abs((d['at'][0] if pl=='a' else d['at'][1])-cc)<.01],s)
for d in DO:                                                                    # gates standing across a hall
    if d['id'] in('east','west'): t=d['at'][0]; wall('b',d['at'][1],t-1.5,t+1.5,[t],None)
R={s['id']:s['rect'] for s in SP}; C=lambda i,u,v:(R[i][0]+(R[i][2]-R[i][0])*u,R[i][1]+(R[i][3]-R[i][1])*v)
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
prop('nurse',*C('boss',.5,.34),(.5,.97),(1.6,1.3)); NURSE=[len(planes)-1,len(blocks)-1]
AFTER={}                                                                        # the same spot once she is beaten: no nurse standing, KC's picture of her lying still
def nurse_down(old=draw[-1][1]):
    x,y=(int(v) for v in pt(*C('boss',.5,.34))); box=(slice(y-100,y+24),slice(x-46,x+46)); keep_=img[box].copy(); keep_h=hid[box].copy()
    duty=cv2.imread(str(kit.A/'Manic Charge Nurse -  Duty Concluded.png'))[455:,974:]; body=kit.cut(duty,[(v//2,w//2) for v,w in((985,640),(1050,600),(1110,540),(1180,486),(1240,520),(1310,556),(1396,575),(1398,650),(1385,700),(1398,770),(1330,806),(1200,775),(1140,800),(1080,770),(1000,730))],.36)
    img[box]*=1; h,w=body.shape[:2]; put(body,x-w//2,y-h//2-6,None); AFTER.update(box=box,img=img[box].copy(),at=[x-46,y-100]); img[box]=keep_; hid[box]=keep_h; old()
draw[-1]=(draw[-1][0],nurse_down)
for u in(.08,.2,.8,.92): prop('cabinet',*C('boss',u,.06),(.5,.85),(.7,.7))
for v in(.25,.45,.7): prop('machine',*C('boss',.05,v),(.5,.8),(.7,.7))
bed('boss',.24,.62); bed('boss',.8,.62,'bed2'); prop('trolley',*C('boss',.33,.2),(.5,.82),(.9,.8)); prop('trays',*C('boss',.68,.2),(.5,.85),(.6,.5)); prop('stand',*C('boss',.14,.5),(.5,.95),(.4,.4),shadow=False); light(*C('boss',.5,.42),9,1.35)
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
            if v is not None: img[y-z-1,x]=np.minimum(255,v)+kit_noise[y-z-1,x]*2
    x,y=pt(c,t); x,y=int(x),int(y)-H+2; img[y-2:y+3,x-7:x+7]=(20,20,22); img[y-1:y+2,x-5:x-3]=(40,40,215); img[y-1:y+2,x-1:x+1]=(26,26,60); img[y-1:y+2,x+3:x+5]=(26,26,60)     # floor lamps, one lit
    x,y=pt(c,t+3.6); x,y=int(x),int(y); img[y-23:y-13,x-2:x+3]=(58,62,66); img[y-21:y-19,x-1:x+2]=(40,40,225); img[y-17:y-15,x-1:x+2]=(30,32,60)                                    # call plate
draw.append((R['lift'][0]+sum(R['lift'][1::2])/2+.02,lift)); light(R['lift'][0]+2,-33.5,5,1.2)
# KC's painting goes in the middle, whole
src=kit.ward.astype(np.float32); blk=(kit.ward.max(2)<14).astype(np.uint8); _,l=cv2.connectedComponents(blk,connectivity=4); bg=np.isin(l,np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]])); bg&=blk>0
door1=kit.poly(kit.ward.shape,[(1183,74),(1237,98),(1237,206),(1183,182)])          # the far door, cut open: a leaf covers it while it is shut
pm=~(bg|door1); sm=cv2.resize(pm.astype(np.float32),(335,266),interpolation=cv2.INTER_AREA)>.5; PXO,PYO=OX-172.5,OY-162.5
WARD=len(planes); planes.append(('w',0))
def painting():
    x0,y0=int(round(PXO)),int(round(PYO)); r=img[y0:y0+266,x0:x0+335]; r[sm]=kit.small.astype(np.float32)[sm]; hid[y0:y0+266,x0:x0+335][sm]=WARD
draw.append((-1.,painting))
for _,go in sorted(draw,key=lambda q:q[0]): go()
# light the floor and walls the level builder made; the painting keeps its own light
g=np.full((HH,W),.56,np.float32)
for a,b,r,v in lamps: x,y=pt(a,b); g=np.maximum(g,(.56+.58*v*np.clip(1-np.hypot((xx-x)/(r*13),(yy-y+8)/(r*8)),0,1)**.8).astype(np.float32))
bay=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],np.float32)/16; g=np.floor(g*20+np.tile(bay,(HH//4+1,W//4+1))[:HH,:W])/20; keep=np.zeros((HH,W),bool); x0,y0=int(round(PXO)),int(round(PYO)); keep[y0:y0+266,x0:x0+335]=sm; keep&=hid==WARD; g[keep]=1.05; img*=np.minimum(1.12,g)[...,None]; cv2.imwrite(str(O/'after.png'),np.clip(AFTER['img']*np.minimum(1.12,g)[AFTER['box']][...,None],0,255).astype(np.uint8))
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
data=dict(size=[W,HH],origin=[OX,OY],ward=[x0_:=int(round(PXO)),int(round(PYO))],planes=planes,blocks=[[round(v,2) for v in b] for b in blocks],spaces=[{k:s[k] for k in('id','name','rect','kind','painted','walls','secret') if k in s} for s in SP],links=plan['links'],doors=DO,keys=plan['keys'],start=plan['start'],nurse=C('boss',.5,.34),nurse_i=NURSE,after=AFTER['at'],basins=BASINS,secrets=secret,mirrors=plan['mirrors'],lift=[R['lift'][0],sum(R['lift'][1::2])/2],chair=C('treat',.5,.5),directory=C('supply',.12,.36),
  escape=dict(size=[73,82],rooms=[[q[0],q[1][0]+ox,q[1][1]+oy,q[1][2]-q[1][0],q[1][3]-q[1][1],q[2]] for q in E['rooms']],ways=ways))
(O/'plan.js').write_text('// Made by tools/level/build_level.py from tools/level/plan.json. Change that file, not this one.\nwindow.LEVEL = '+json.dumps(data,separators=(',',':'))+'\n')
print('walls and pieces',len(planes)-1,{p.name:p.stat().st_size//1024 for p in O.iterdir()})
