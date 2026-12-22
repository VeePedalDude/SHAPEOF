#!/usr/bin/env python3
"""Pieces for the first room: mirror, pill cup, keypad, open door, clipboard, patient chart. Cut from KC's art. Run from the repo root after make_art.py."""
import json, zipfile, cv2, numpy as np
from pathlib import Path
from scipy import ndimage as ndi
R=Path('reference/archive_2026-12-21'); A=R/'04_Artwork'; O=Path('game/title/opening')
read=lambda n:cv2.imread(str(A/n)); save=lambda n,a,q=90:cv2.imwrite(str(O/n),a,[cv2.IMWRITE_WEBP_QUALITY,q])
def warp(src,quad,size,cell=3.4):
    """Paint src onto a wall-shaped quad, then snap it to the room's pixel size."""
    h,w=src.shape[:2]; M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32(quad)); k=max(1,int(w/np.hypot(quad[1][0]-quad[0][0],quad[1][1]-quad[0][1])/2)); b=cv2.blur(src,(k,k))
    a=cv2.warpPerspective(np.dstack([b,np.full((h,w),255,np.uint8)]) if src.shape[2]==3 else b,M,size,flags=cv2.INTER_AREA); s=(round(size[0]/cell),round(size[1]/cell)); return cv2.resize(cv2.resize(a,s,interpolation=cv2.INTER_AREA),size,interpolation=cv2.INTER_NEAREST)
def over(d,s): k=s[...,3:]/255.; k=(k>.5)*1.; d[:]=(s[...,:3]*k+d*(1-k)).astype(np.uint8)
room=read('Locked hospital room with floor blanket.png'); H,W=room.shape[:2]

# --- mirrors: a still frame with its scratches, and a reflection that shifts behind it ---
m=read('Scratched mirrors, broken helmet, oversized skull.png'); yy,xx=np.mgrid[0:738,0:550]; inside=(xx>50)&(xx<500)&(yy>50)&(yy<680)
keep=[(((xx-282)/206)**2+((yy-321)/244)**2<1)|((xx>188)&(xx<405)&(yy>516)),(((xx-278)/221)**2+((yy-351)/196)**2<1)|((xx>351)&(yy>162)&(yy<410))|((xx>293)&(xx<456)&(yy>446)),(xx>170)&(xx<416)&(yy>158)&(yy<598)]
for n,x0,k in(('mara',32,keep[0]),('daniel',668,keep[1]),('morgan',1300,keep[2])):
    a=m[19:757,x0:x0+550].copy(); hsv=a.max(2).astype(int)-a.min(2); scr=(a.min(2)>112)&(hsv<47)&inside&~k; scr=ndi.binary_dilation(ndi.binary_opening(scr,np.ones((2,2))),iterations=1)&(a.min(2)>85)&inside&~k
    refl=a.copy(); med=cv2.medianBlur(a,21); refl[scr]=med[scr]; refl[~inside]=cv2.copyMakeBorder(refl[52:679,52:499],52,59,52,51,cv2.BORDER_REPLICATE)[~inside]
    save(f'mirror_{n}.webp',refl,86); al=np.where(inside,np.where(scr,200,0),255).astype(np.uint8); save(f'glass_{n}.webp',np.dstack([a,al]),86)
fr=m[19:757,668:1218].copy(); fr[inside]=(47,50,44); sc=m[19:757,668:1218]; s2=(sc.min(2)>112)&inside&~keep[1]; fr[s2]=sc[s2]
for a,b in(((90,170),(300,90)),((110,640),(420,420)),((330,600),(470,470))): cv2.line(fr,a,b,(118,128,120),7)
q=[(400,436),(478,402),(478,590),(400,628)]; sh=np.zeros_like(room); cv2.fillPoly(room,[np.array([(x-9,y+8) for x,y in q],np.int32)],(26,31,33)); over(room,warp(fr,q,(W,H)))
save('room.webp',room,88)

# --- the door, open: the same leaf swung into the dark ---
leaf=read('Locked hospital room with floor blanket.png'); P=np.float32([[1004,266],[1140,328],[1140,688],[1004,628]]); M=cv2.getPerspectiveTransform(P,np.float32([[0,0],[272,0],[272,740],[0,740]])); flat=cv2.warpPerspective(leaf,M,(272,740))
hole=np.zeros((H,W),np.uint8); cv2.fillPoly(hole,[P.astype(np.int32)],1); d=leaf.copy(); y,x=np.mgrid[0:H,0:W]; dark=np.zeros_like(leaf); fl=628+(x-1004)*(60/136); g=np.clip((y-(fl-95))/95,0,1)*(1-(x-1004)/300)
dark[:]=np.stack([14+26*g,16+30*g,17+34*g],2); dark=cv2.resize(cv2.resize(dark,(W//4,H//4),interpolation=cv2.INTER_AREA),(W,H),interpolation=cv2.INTER_NEAREST); d[hole>0]=dark[hole>0]
sw=warp((flat[:, ::-1]*.42).astype(np.uint8),[(1004,266),(1060,238),(1060,588),(1004,628)],(W,H)); k=(sw[...,3]>127)&(hole>0); d[k]=sw[...,:3][k]; cv2.line(d,(1060,292),(1060,588),(8,9,10),4)
save('door_open.webp',d[230:720,970:1170],92)

# --- keypad lamp by the door turned green; pill cup drawn on the room's pixel grid ---
c=leaf[414:460,1172:1210].copy(); red=(c[...,2].astype(int)-c[...,1]>40); g=c.copy(); g[...,1]=np.where(red,np.clip(c[...,2]*.9,0,255),c[...,1]); g[...,2]=np.where(red,c[...,1]*.45,c[...,2]); g[...,0]=np.where(red,c[...,2]*.4,c[...,0]); cv2.imwrite(str(O/'lamp.png'),np.dstack([g,red*255]).astype(np.uint8))
C={'.':None,'k':(12,12,16),'w':(196,214,224),'s':(150,172,186),'r':(34,42,168),'d':(24,28,112),'p':(120,196,236),'o':(60,120,210)}
art=["..kkkkkkk..",".kpokwopwk.","kwwsswwsswk","krrrrrrrrdk",".krrrrrrdk.",".kwswswssk.",".kwswswssk.","..kwswssk..","..kkkkkkk.."]
cup=np.zeros((len(art),11,4),np.uint8)
for j,l in enumerate(art):
    for i,ch in enumerate(l):
        if C[ch]: cup[j,i]=(*C[ch],255)
cv2.imwrite(str(O/'cup.png'),cup)

# --- keypad plate with its screen cleared, so any sequence can be shown ---
a=read('Missing entry -  locked hospital keypad.png')[6:816,328:1012].copy(); px=8; X0,Y0=-8,-6
scr=(slice(76+Y0,300+Y0),slice(104+X0,596+X0)); base=np.median(a[scr].reshape(-1,3)[a[scr].reshape(-1,3).max(1)<70],0); z=a[scr]; lit=ndi.binary_dilation(z.max(2)>62,iterations=6); n=np.random.default_rng(3).integers(-2,3,(z.shape[0]//4+1,z.shape[1]//4+1)).repeat(4,0).repeat(4,1)[:z.shape[0],:z.shape[1],None]; z[lit]=np.clip(base+n,0,255).astype(np.uint8)[lit]
b=a[340+Y0:465+Y0,274+X0:426+X0]; r=ndi.binary_dilation((b[...,2].astype(int)-b[...,1]>70),iterations=2); b[r]=(28,32,33)
save('plate.webp',a,90); lk=a[372+Y0:466+Y0,578+X0:680+X0].copy(); rd=lk[...,2].astype(int)-lk[...,1]>28; lk[...,1]=np.where(rd,lk[...,2],lk[...,1]); lk[...,2]=np.where(rd,lk[...,2]*.25,lk[...,2]); lk[52:92,8:-8]=(16,20,14); save('unlocked.webp',lk,92)
wall=read('Missing entry -  locked hospital keypad.png')[0:820,0:330]; save('wall.webp',cv2.GaussianBlur(wall,(0,0),1),70)

# --- clipboard: stretchable sheet plus its metal clip ---
a=read('Worn Hospital Dialogue Clipboard.png'); g=(a.max(2)<14).astype(np.uint8); n,l=cv2.connectedComponents(g,connectivity=4); out=np.isin(l,[l[0,0],l[0,-1],l[-1,0],l[-1,-1]]); al=np.where(out,0,255).astype(np.uint8)
s=np.dstack([a,al]); clip=s[0:182,770:1310].copy(); hx,hy=np.meshgrid(np.arange(540),np.arange(182)); clip[...,3]=np.where((hy>76)&((hx<18)|(hx>522)),0,clip[...,3]); clip[...,3]=np.where((hy>176),0,clip[...,3])
s[0:215,745:1335]=cv2.resize(s[0:215,330:745],(590,215),interpolation=cv2.INTER_NEAREST); ys=np.nonzero(s[...,3].any(1))[0]; s=s[80:ys.max()+1]
save('sheet.webp',cv2.resize(s,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)); save('clip.webp',cv2.resize(clip,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))

# --- patient chart: tray with a blank sheet, paper, intake portraits ---
a=read('SNES cosmic hospital patient chart.png'); g=np.random.default_rng(12); N=512; low=sum(ndi.gaussian_filter(g.standard_normal((N,N)),q,mode='wrap')*q*w for q,w in((40,1.),(14,.7),(4,.35))); low/=low.std()
t=np.median(a[596:826,1012:1096].reshape(-1,3),0)+low[...,None]*np.array([6.5,5,3.6])+g.normal(0,2,(N,N,1)); t=cv2.resize(np.clip(t,0,255).astype(np.uint8)[::3,::3],(N,N),interpolation=cv2.INTER_NEAREST); save('paper.webp',t,88)
for n,x in(('mara',380),('daniel',622),('morgan',864)): save(f'intake_{n}.webp',a[239:440,x:x+190],90)
tile=np.tile(t,(2,2,1)); a[128:962,318:1128]=tile[:834,:810]; save('tray.webp',cv2.resize(a,None,fx=.8,fy=.8,interpolation=cv2.INTER_AREA),78)

# --- the ROM's words ---
z=zipfile.ZipFile(R/'02_Source/hospital_title_source.zip'); T=lambda f:z.read(next(n for n in z.namelist() if n.endswith('hospital_title/'+f))).decode('utf-8').strip()
j=json.loads((O/'text.json').read_text()); L=T('call_box.txt').split('\n'); j['call']={'title':L[0],'pages':[l for l in L[1:] if l[0]!='[']}; j['puzzle']=json.loads(T('puzzles.json'))[0]; j['pill']=json.loads(T('items.json'))['items'][0]
(O/'text.json').write_text(json.dumps(j,ensure_ascii=False,indent=1)); print(len(j['call']['pages']),j['puzzle']['answer'],sum(f.stat().st_size for f in O.iterdir())//1024,'KB')
