#!/usr/bin/env python3
"""Battle pictures from KC's art: the room, each patient's hands, the eight ward encounters, the Charge Nurse. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path; from scipy import ndimage as ndi
A=Path('reference/archive_2026-12-21/04_Artwork'); O=Path('game/title/opening/battle'); O.mkdir(exist_ok=True); q=[cv2.IMWRITE_WEBP_QUALITY,88]
R=lambda n:cv2.imread(str(A/n)); un=R("Morgan's Two Red ID Bracelets.png"); rem=R('Pixel battle against The Remainder.png'); ges=R('Three first-person gestures in a cosmic dungeon.png'); sheet=R('Twisted ward encounters.png'); boss=R('Charge Nurse -  White Strap Protocol.png')
H=765; W=1341
# the room, emptied: the floor on the right is the floor on the left turned over; the wall behind the patients is more of the same wall
b=un[:H].copy(); m=b[:,::-1].copy(); b[470:,770:]=m[470:,770:]
src=un[:H,392:428]; strip=np.concatenate([src,src[:,::-1]],1)
for x in range(420,782): b[88:470,x]=strip[88:470,(x-420)%72]
b[440:632,390:960]=cv2.resize(b[632:765,390:960],(570,192),interpolation=cv2.INTER_NEAREST)[::-1]*np.linspace(.42,.92,192)[:,None,None]
for x in range(420,782): b[440:470,x]=strip[440:470,(x-420)%72]
yy,xx=np.mgrid[0:H,0:W]; d=np.clip(1-np.hypot((xx-600)/330,(yy-360)/330),0,1)[...,None]; b=(b*(1-.72*d**.7)).astype(np.uint8); cv2.imwrite(str(O/'room.webp'),b,q)
def poly(im,pts,out,flood=None,scale=1):
    p=np.array(pts); x0,y0=p.min(0); x1,y1=p.max(0); m=np.zeros(im.shape[:2],np.uint8); cv2.fillPoly(m,[p.astype(np.int32)],255); c=im[y0:y1,x0:x1]; m=m[y0:y1,x0:x1]
    if flood: m=np.where(flood(c),0,m).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); l,n=ndi.label(m>0); s=ndi.sum(m>0,l,range(1,n+1)); m=np.where(np.isin(l,[i+1 for i in range(n) if s[i]>1500]),255,0).astype(np.uint8); m=(ndi.binary_fill_holes(m>0)*255).astype(np.uint8)
    o=np.dstack([c,m]); 
    if scale!=1: o=cv2.resize(o,None,fx=scale,fy=scale,interpolation=cv2.INTER_NEAREST)
    cv2.imwrite(str(O/out),o,q); return o
def grab(im,pts,sure,out,scale):          # a hand on a dark background: let the computer find its edge inside a rough outline
    p=np.array(pts); x0,y0=p.min(0)-6; x1,y1=p.max(0)+6; x0=max(0,x0); y0=max(0,y0); c=im[y0:y1,x0:x1].copy(); m=np.zeros(c.shape[:2],np.uint8); cv2.fillPoly(m,[(p-[x0,y0]).astype(np.int32)],cv2.GC_PR_FGD); hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV); f=c.astype(int)
    m[(m>0)&sure(f)]=cv2.GC_FGD; m[(m==cv2.GC_PR_FGD)&(c.max(2)<34)]=cv2.GC_PR_BGD; cv2.grabCut(c,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); a=np.isin(m,(1,3)); a=ndi.binary_closing(a,iterations=5); l,n=ndi.label(a); a=l==1+np.argmax(ndi.sum(a,l,range(1,n+1))); a=ndi.binary_dilation(ndi.binary_fill_holes(a) if out!='hand_mara.webp' else a,iterations=2); o=np.dstack([c,a.astype(np.uint8)*255]); cv2.imwrite(str(O/out),cv2.resize(o,None,fx=scale,fy=scale,interpolation=cv2.INTER_NEAREST),q)
grab(ges,[(1522,430),(1530,375),(1580,335),(1640,335),(1710,365),(1770,415),(1800,480),(1830,560),(1860,590),(1920,560),(1920,738),(1735,738),(1690,680),(1650,570),(1640,470),(1600,395),(1560,420),(1590,480),(1600,510),(1560,510)],lambda f:((f[...,2]-f[...,1]>26)&(f[...,2]>70))|(f.min(2)>120),'hand_mara.webp',1.42)
HAND=[(790,490),(805,472),(835,457),(895,460),(912,480),(935,500),(960,500),(985,520),(1010,525),(1030,548),(1050,560),(1070,605),(1085,625),(1120,638),(1140,670),(1165,693),(1230,713),(1245,738),(1300,748),(1341,780),(1341,838),(1014,838),(1016,800),(985,772),(955,742),(910,732),(860,702),(825,662),(780,627),(775,600),(785,584),(805,581),(830,590),(850,608),(868,616),(885,607),(880,600),(866,599),(852,585),(851,560),(863,545),(854,520),(847,497),(835,494),(812,508),(793,508)]
for n,edge in {0:[(1090,622),(1040,640),(990,670),(965,703),(957,742),(986,775)],1:[(1152,670),(1110,671),(1052,690),(1012,722),(1001,768),(1016,802)]}.items():          # FIT adds a red wristband every 25%: her sleeve covers the ones she hasn't earned
    c=un.copy(); m=cv2.fillPoly(np.zeros(un.shape[:2],np.uint8),[np.array(edge+[(1012,838),(1190,838),(1190,700),(1165,690)])],1)>0; cloth=un[772:836,1085:1330]; tile=np.tile(np.concatenate([cloth,cloth[::-1]],0),(10,6,1))[:un.shape[0],:W]; c[m]=tile[m]; cv2.polylines(c,[np.array(edge)],False,(14,14,18),6); poly(c,HAND,f'hand_morgan{n}.webp')
poly(un,HAND,'hand_morgan2.webp')
poly(rem,[(0,780),(50,753),(110,713),(145,703),(163,680),(193,625),(213,590),(235,576),(250,575),(256,552),(285,551),(299,570),(315,551),(335,551),(347,575),(360,558),(382,558),(411,585),(419,613),(410,624),(395,616),(388,600),(370,600),(352,630),(346,675),(360,679),(385,660),(405,649),(422,657),(421,677),(397,707),(342,742),(282,750),(247,766),(240,782),(246,845),(0,845)],'hand_daniel_l.webp')
poly(rem,[(1341,770),(1285,733),(1220,700),(1198,696),(1162,655),(1142,603),(1112,576),(1099,583),(1087,558),(1062,551),(1045,573),(1030,555),(1003,551),(990,568),(963,563),(923,598),(915,620),(912,697),(903,710),(901,735),(890,750),(893,777),(915,832),(922,832),(942,792),(950,760),(938,740),(936,712),(927,700),(926,625),(941,622),(955,609),(975,625),(990,650),(991,671),(980,668),(960,651),(943,656),(943,685),(983,727),(1020,747),(1080,754),(1090,782),(1092,845),(1341,845)],'hand_daniel_r.webp')
# the eight, off their cards
k=1.497; names=['remainder','kin','piece','examiner','unanimous','absolution','suitable','discharged']
for i,n in enumerate(names):
    x0,x1=[(16,238),(265,488),(513,737),(763,985)][i%4]; y0,y1=[(35,303),(349,641)][i//4]; c=sheet[int(y0*k)+3:int(y1*k)-3,int(x0*k)+3:int(x1*k)-3].copy(); h,w=c.shape[:2]; f=c.astype(int); red=(f[...,2]>f[...,1]*1.9)&(f[...,2]>60)
    for ya,xa in((0,0),(0,w-34),(h-34,0),(h-34,w-34)): z=red[ya:ya+34,xa:xa+34]; c[ya:ya+34,xa:xa+34][ndi.binary_dilation(z,iterations=2)]=0
    dark=c.max(2)<24; l,t=ndi.label(dark); e=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; e|=set(1+np.nonzero(ndi.sum(dark,l,range(1,t+1))>500)[0]) if n=='suitable' else set(); m=~np.isin(l,list(e)); l,t=ndi.label(m); s=ndi.sum(m,l,range(1,t+1)); m=np.isin(l,[j+1 for j in range(t) if s[j]>140]); ys,xs=np.nonzero(m); o=np.dstack([c,m.astype(np.uint8)*255])[ys.min():ys.max()+1,xs.min():xs.max()+1]; cv2.imwrite(str(O/f'{n}.webp'),cv2.resize(o,None,fx=1.5,fy=1.5,interpolation=cv2.INTER_NEAREST),q); print(n,o.shape)
cv2.imwrite(str(O/'boss.webp'),boss[58:442,862:1682],q); cv2.imwrite(str(O/'boss_line.webp'),boss[525:850,173:326],q); cv2.imwrite(str(O/'boss_recount.webp'),boss[525:850,656:821],q)
