#!/usr/bin/env python3
"""Level 3, imaging: cuts KC's islands and machines (assets/source/level3) into opening/level3 and writes plan.js from plan.json. Run from the repo root:  python3 tools/level3/build_level3.py [show]
show also writes .work/shots/level3_floors.png: every island with the floor you can walk on, what stands there, and the vessels' ends."""
import json, sys, cv2, numpy as np
from pathlib import Path
SRC=Path('assets/source/level3'); OUT=Path('game/title/opening/level3'); OUT.mkdir(parents=True,exist_ok=True); P=json.load(open('tools/level3/plan.json'))
def cut(path,T,amin):                                   # every separate drawing on black, with see-through surroundings
    S=cv2.imread(str(path)); d=(S.max(2)<T).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(d,connectivity=4); bg=np.isin(l,[i for i in range(1,n) if st[i,4]>250]); m=(~bg).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(cv2.dilate(m,np.ones((9,9),np.uint8))); r=[]
    for i in range(1,n):
        if st[i,4]<amin: continue
        x,y,W,H=st[i,:4]; r.append((x,y,np.dstack([S,((l==i)&(m>0)).astype(np.uint8)*255])[y:y+H,x:x+W]))
    return r
def small(im,k):                                        # shrinks with soft edges kept clean
    f=im.astype(np.float32); a=f[...,3:]/255; f[...,:3]*=a; q=cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); a=q[...,3:]/255; q[...,:3]=np.where(a>.02,q[...,:3]/np.maximum(a,.02),0); return np.clip(q,0,255).astype(np.uint8)
save=lambda n,im:cv2.imwrite(str(OUT/n),im,[cv2.IMWRITE_WEBP_QUALITY,90])
# ---- the four empty shapes ----
sheet=cut(SRC/'empty islands.png',10,9000); near=lambda x,y:min(sheet,key=lambda q:abs(q[0]+q[2].shape[1]/2-x)+abs(q[1]+q[2].shape[0]/2-y)); pics={}
for k,(x,y) in {'square':(440,230),'hall':(1230,240),'ell':(440,680),'bare':(1230,700)}.items(): X,Y,im=near(x,y); pics[k]=(im,X,Y,1)
q=pics['bare'][0]; k=q[:120,int(q.shape[1]*.5):]; lum=k[...,:3].max(2).astype(np.float32); k[...,3]=np.where(lum<34,np.clip((lum-8)*5,0,255),k[...,3]).astype(np.uint8)          # the glow round the lamp is painted on black: let the dark through
# ---- his first island: everything outside its outline is painted vessels, which the game draws itself ----
S=cv2.imread(str(SRC/'first island.png')); m=np.zeros(S.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(P['outline'])],255); dark=(S.max(2)<30)&(cv2.dilate(m,np.ones((3,3)))>0); n,l,st,_=cv2.connectedComponentsWithStats(dark.astype(np.uint8),connectivity=4); m[np.isin(l,[i for i in range(1,n) if st[i,4]>60])&(np.arange(S.shape[0])[:,None]>P['under'])]=0
ys,xs=np.where(m>0); x0,y0,x1,y1=xs.min(),ys.min(),xs.max()+1,ys.max()+1; K=P['first']; pics['proc']=(small(np.dstack([S,m])[y0:y1,x0:x1],K),x0,y0,K)
# ---- the dark where walls meet the floor and each other, and which spots shine (KC: light comes from things in the world) ----
CORNER=1.                                               # 0 = off
SHINE={}
for k,(im,X,Y,s) in pics.items():
    h,w=im.shape[:2]; yy,xx=np.mgrid[:h,:w].astype(np.float32); keep=np.ones((h,w),np.float32); b=im[...,:3].astype(int)
    if k!='bare':
        f=[(float(a-X)*s,float(c-Y)*s) for a,c in P['shapes'][k]['floor']]; back=[(34,265),(382,143),(729,268)] if k=='proc' else [(x,y-9) for x,y in f[:3]]
        for (ax,ay),(bx,by) in zip(back,back[1:]):
            L2=(bx-ax)**2+(by-ay)**2; t=np.clip(((xx-ax)*(bx-ax)+(yy-ay)*(by-ay))/L2,0,1); d=np.hypot(xx-ax-t*(bx-ax),(yy-ay-t*(by-ay))*1.5); keep*=1-.26*np.exp(-(d/15)**1.3)*CORNER
        x,y=back[1]; keep*=1-.26*np.exp(-np.abs(xx-x)/15)*np.clip((y+6-yy)/12,0,1)*CORNER
    cold=((b[...,0]>205)&(b.min(2)>150)&(im[...,3]>200)); warm=((b[...,2]>215)&(b[...,0]<140)&(b[...,1]>110)&(im[...,3]>200)); out=[]
    for m,c in((cold,'cold'),(warm,'warm')):
        n,l,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(m.astype(np.uint8),np.ones((7,7),np.uint8)))
        for i in range(1,n):
            if st[i,4]>140: out.append([int(ce[i][0]),int(ce[i][1]),c,int(st[i,2])])
    SHINE[k]=out; keep=np.where(cold|warm,1,keep); im[...,:3]=np.clip(im[...,:3]*keep[...,None],0,255).astype(np.uint8); print(k,out)
for k,(im,*_) in pics.items(): save(f'{k}.webp',im)
# ---- the machines, on one sheet ----
eq=sorted(cut(SRC/'equipment.png',9,2500),key=lambda q:(int((q[1]+q[2].shape[0]/2)//313),q[0])); names='ct mri desk films xray echo injector cabinet shield stretcher sink files'.split(); assert len(eq)==12; box={}; x=y=row=0; W=1000; put=[]
for k,(_,_,im) in zip(names,eq):
    q=small(im,P['machine']); h,w=q.shape[:2]
    if x+w>W: x,y,row=0,y+row+2,0
    put.append((q,x,y)); box[k]=[x,y,w,h]; x+=w+2; row=max(row,h)
A=np.zeros((y+row,W,4),np.uint8)
for q,x,y in put: A[y:y+q.shape[0],x:x+q.shape[1]]=q
save('machines.webp',A)
# ---- the plan: floors measured on KC's sheets, turned into each picture's own pixels ----
shapes={}
for k,(im,X,Y,s) in pics.items(): shapes[k]={'w':im.shape[1],'h':im.shape[0],'shine':SHINE[k],**{f:[[round(float(a-X)*s,1),round(float(b-Y)*s,1)] for a,b in P['shapes'][k][f]] for f in('floor','edge')},**({'door':[round(float(P['shapes'][k]['door'][0]-X)*s,1),round(float(P['shapes'][k]['door'][1]-Y)*s,1)]} if 'door' in P['shapes'][k] else {})}
plan={'shapes':shapes,'machines':box,'islands':P['islands'],'vessels':P['vessels']}
(OUT/'plan.js').write_text('// Made by tools/level3/build_level3.py from tools/level3/plan.json. Change it there.\nwindow.LEVEL3 = '+json.dumps(plan,separators=(',',':'))+'\n')
if 'show' in sys.argv:
    tiles=[]
    for q in P['islands']:
        im=pics[q['shape']][0].copy(); fl=shapes[q['shape']]; f=np.array(fl['floor'],np.int32); o=np.full((560,800,3),40,np.uint8); h,w=im.shape[:2]; a=im[...,3:]/255.; o[:h,:w]=im[...,:3]*a+o[:h,:w]*(1-a); 
        for k,x,y in [p[:3] for p in q.get('props',[])]:
            u,v,ww,hh=box[k]; g=A[v:v+hh,u:u+ww]; X,Y=int(x-ww/2),int(y-hh+12); X0,Y0=max(X,0),max(Y,0); g=g[Y0-Y:,X0-X:][:560-Y0,:800-X0]; al=g[...,3:]/255.; o[Y0:Y0+g.shape[0],X0:X0+g.shape[1]]=g[...,:3]*al+o[Y0:Y0+g.shape[0],X0:X0+g.shape[1]]*(1-al)
        cv2.polylines(o,[f],True,(0,255,255),1); cv2.polylines(o,[np.array(fl['edge'],np.int32)],False,(255,0,255),2); cv2.putText(o,q['id'],(8,550),0,.8,(255,255,255),2); tiles.append(o)
    while len(tiles)%3: tiles.append(np.zeros_like(tiles[0]))
    cv2.imwrite('.work/shots/level3_floors.png',cv2.resize(np.vstack([np.hstack(tiles[i:i+3]) for i in range(0,len(tiles),3)]),None,fx=.7,fy=.7,interpolation=cv2.INTER_AREA))
print({k:(v['w'],v['h']) for k,v in shapes.items()},box)
# ---- the galaxy far behind everything ----
rng=np.random.default_rng(3); N=900; a=np.zeros((N,N),np.float32)
for k in range(2):
    for t in np.linspace(.02,1,16000):
        th=t*6.6+k*np.pi; R=t*N*.42; x,y=N/2+R*np.cos(th)+rng.normal(0,6+26*t),N/2+R*np.sin(th)+rng.normal(0,6+26*t)
        if 0<=x<N and 0<=y<N: a[int(y),int(x)]+=(1-t)**.7
yy,xx=np.mgrid[:N,:N]; r=np.hypot(xx-N/2,yy-N/2); g=cv2.GaussianBlur(a,(0,0),1)*1.5+cv2.GaussianBlur(a,(0,0),7)*6+cv2.GaussianBlur(a,(0,0),26)*7; g=g/np.percentile(g,99.7); g=np.clip(g,0,1.2)+1.1*np.exp(-(r/34)**2)+.3*np.exp(-(r/95)**2); warm=np.exp(-(r/120)**2)[...,None]; g*=np.clip((N*.5-r)/60,0,1)
save('galaxy.webp',np.clip(g[...,None]*(np.array((150,132,110.))*(1-warm)+np.array((165,196,222.))*warm),0,255).astype(np.uint8))
