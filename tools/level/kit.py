"""Cuts building pieces out of KC's paintings, at the paintings' own pixel size (4 picture pixels = 1 pixel here)."""
import cv2, numpy as np; from pathlib import Path; from scipy import ndimage as ndi
A=Path('reference/archive_2026-12-21/04_Artwork'); PX=4; T=(12,6); H=40
ward=cv2.imread('tools/layout_samples/page/ward.webp'); W3=cv2.imread(str(A/"Mara's Isometric Descent into Ward 03.png"))[:1064,:1340]
ward=ward[:1064,:1340]; small=cv2.resize(ward,(335,266),interpolation=cv2.INTER_AREA)
def poly(shape,pts): m=np.zeros(shape[:2],np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)],1); return m>0
def cut(img,pts,scale=1/PX,clear=None,keep=None):
    """A piece with its outline; scale brings it to the kit's pixel size. clear = colour test for background to drop."""
    p=np.array(pts); x0,y0=p.min(0); x1,y1=p.max(0); m=poly(img.shape,pts)[y0:y1,x0:x1]; c=img[y0:y1,x0:x1].copy()
    if clear is not None: k=clear(c)&m; k=k if keep is None else k&~poly(img.shape,keep)[y0:y1,x0:x1]; m=m&~ndi.binary_opening(k,iterations=1)
    w,h=max(1,round((x1-x0)*scale)),max(1,round((y1-y0)*scale)); a=cv2.resize(m.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA)>.5; pm=cv2.resize(c.astype(np.float32)*m[...,None],(w,h),interpolation=cv2.INTER_AREA)/np.maximum(cv2.resize(m.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA),1e-3)[...,None]
    return np.dstack([np.clip(pm,0,255).astype(np.uint8),a.astype(np.uint8)*255])
floorish=lambda c:(c.min(2)>112)&(c.max(2).astype(int)-c.min(2)<48)
flip=lambda p:p[:,::-1].copy()
# ---- floor: whole tiles sampled from the painting ----
U,V=np.array([46.4,23.9]),np.array([-46.8,23.9]); g=cv2.cvtColor(ward,cv2.COLOR_BGR2GRAY).astype(float)
hall=poly(ward.shape,[(1180,200),(1270,240),(1040,345),(800,478),(795,600),(930,625),(1130,705),(1070,740),(940,690),(745,772),(400,960),(300,890),(470,800),(600,800),(600,630),(400,515),(480,470),(520,500),(620,535),(655,525),(655,470),(990,310)])
inv=np.linalg.inv(np.stack([U,V],1)); ys,xs=np.nonzero(hall&(g>80)); q=inv@np.stack([xs-690.,ys-650.]); d=(g-cv2.blur(g,(25,25)))[ys,xs]
def phase(c): h=np.array([d[(np.abs((c-p+.5)%1-.5)<.05)].mean() for p in np.arange(0,1,.02)]); return np.argmin(h)*.02
pa,pb=phase(q[0]),phase(q[1]); print('floor lines at',round(pa,2),round(pb,2))
clean,stained=[],[]
def grab(i,j,n=12):
    aa,bb=np.meshgrid((np.arange(n)+.5)/n,(np.arange(n)+.5)/n,indexing='ij'); p=np.stack([U,V],1)@np.stack([(aa+i+pa).ravel(),(bb+j+pb).ravel()])+np.array([[690],[650]]); x,y=np.round(p).astype(int); 
    if x.min()<0 or y.min()<0 or x.max()>=1340 or y.max()>=1064: return None
    return hall[y,x].all(),ward[y,x].reshape(n,n,3)
for i in range(-12,8):
    for j in range(-16,11):
        r=grab(i,j)
        if not r or not r[0]: continue
        t=r[1].astype(int); lum=t.mean(2); red=(t[...,2]-t[...,1]>34).mean()
        if red>.06 and lum.mean()>95: stained.append(r[1])
        elif red<.01 and np.percentile(lum[2:-2,2:-2],4)>128: clean.append(r[1])
print('clean tiles',len(clean),'stained',len(stained)); tone=np.median(np.array(clean).reshape(-1,3),0); print('floor tone',tone)
# ---- doors, lamps and furniture ----
D=dict(
 door_b=cut(W3,[(508,332),(588,368),(588,522),(508,484)]), door_a=cut(W3,[(872,238),(948,202),(948,322),(872,362)]),
 lamp_a=cut(W3,[(98,290),(166,262),(166,288),(98,318)]), lamp_b=flip(cut(W3,[(98,290),(166,262),(166,288),(98,318)])),
 bed=cut(ward,[(120,330),(196,316),(212,336),(212,350),(352,398),(358,474),(340,480),(330,452),(300,470),(284,510),(264,510),(258,486),(160,428),(132,434),(120,420)],clear=floorish,keep=[(134,376),(206,342),(340,400),(262,456)]),
 bed2=cut(ward,[(226,668),(304,648),(318,690),(456,730),(462,810),(444,816),(434,790),(388,816),(380,850),(360,850),(354,824),(268,778),(268,704),(226,684)],clear=floorish,keep=[(262,704),(316,684),(456,732),(362,802),(266,752)]),
 stand=cut(ward,[(216,248),(270,244),(272,300),(262,308),(258,366),(236,366),(236,280),(216,268)]),
 drawers=cut(ward,[(262,334),(288,320),(318,334),(318,374),(292,392),(262,374)]),
 sink=cut(ward,[(400,380),(434,362),(468,382),(464,404),(444,412),(444,448),(426,450),(426,410),(402,398)]),
 curtain_b=cut(ward,[(736,92),(844,146),(844,238),(806,232),(742,196)]), curtain_front=cut(ward,[(138,646),(276,712),(276,882),(258,876),(154,824),(150,690),(138,684)]),
 cart=cut(ward,[(800,512),(822,488),(872,508),(902,534),(902,606),(876,624),(858,618),(804,584)],clear=floorish),
 paper=cut(ward,[(1194,440),(1252,468),(1252,528),(1194,498)]), notice=cut(ward,[(338,296),(376,312),(376,364),(338,346)]))
s6=cv2.imread(str(A/'Six-wing SNES cosmic horror hospital.png'))[10:440,8:505]; k6=.33
D.update(shelf=cut(s6,[(344,154),(362,141),(427,170),(427,290),(408,303),(344,284)],k6), cabinet=cut(s6,[(404,246),(424,236),(462,250),(462,322),(436,334),(404,318)],k6), basin=cut(s6,[(284,204),(306,190),(344,206),(344,272),(326,286),(288,268)],k6), trolley=cut(s6,[(316,320),(364,300),(394,316),(394,372),(346,390),(316,374)],k6), box6=cut(s6,[(231,204),(251,194),(268,202),(268,224),(248,234),(231,226)],k6))
tr=cv2.imread(str(A/'Treatment Room -  Restraints and Wires.png'))[116:506,18:758]; kt=.135; lightfloor=lambda c:(c.min(2)>118)&(c.max(2).astype(int)-c.min(2)<70)
D.update(chair=cut(tr,[(258,98),(296,92),(320,120),(352,160),(400,212),(420,250),(420,300),(404,304),(396,288),(330,320),(300,326),(296,286),(252,256),(246,226),(262,200),(244,150)],kt,lightfloor), monitor=cut(tr,[(24,54),(130,26),(130,112),(28,152)],kt), console=cut(tr,[(62,196),(82,168),(156,186),(156,256),(66,300)],kt), stool=cut(tr,[(186,300),(212,290),(238,300),(238,326),(226,350),(250,378),(238,392),(190,390),(184,374),(206,350),(188,322)],kt,lightfloor), panel=cut(tr,[(196,52),(222,32),(222,82),(196,98)],kt), machine=cut(tr,[(0,270),(24,244),(66,266),(66,330),(0,384)],kt), trays=cut(tr,[(86,328),(142,292),(194,318),(194,388),(94,388)],kt,lightfloor))
n=cv2.imread(str(A/'The Charge Nurse -  Ward Adjudicator.png'))[88:512,672:834]; f=n.astype(int); bg=(f.max(2)<23)&(f.max(2)-f.min(2)<9); l,_=ndi.label(bg); e=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; out=np.isin(l,list(e)); al=ndi.binary_fill_holes(ndi.binary_opening(~out,iterations=1)); k=.2
al=cv2.resize(al.astype(np.float32),None,fx=k,fy=k,interpolation=cv2.INTER_AREA); D['nurse']=np.dstack([cv2.resize(n,(al.shape[1],al.shape[0]),interpolation=cv2.INTER_AREA),(al>.5).astype(np.uint8)*255])
m=cv2.imread(str(A/"Mara\u2019s Escalating Restraint in the Mirror.png"))[33:375,118:421]; m=m.copy(); m[29:313,30:274]=(m[29:313,30:274]*.0+np.linspace(92,48,284)[:,None,None]).astype(np.uint8); m=cv2.resize(m,(12,17),interpolation=cv2.INTER_AREA); q=np.zeros((17+6,12,4),np.uint8)          # KC's mirror, hung on a back wall
for x in range(12): q[x//2:x//2+17,x]=np.dstack([m[:,x:x+1],np.full((17,1),255,np.uint8)])[:,0]
q[5:12,3,:3]=q[4:9,4,:3]=(168,172,170); D['mirror']=q
if __name__=='__main__':
    names=list(D); Z=5; cells=[]; W=0; sheet=np.full((900,1800,3),(60,90,40),np.uint8); x=y=h=8
    for nme in names:
        p=cv2.resize(D[nme],None,fx=Z,fy=Z,interpolation=cv2.INTER_NEAREST); ph,pw=p.shape[:2]
        if x+pw>1790: x=8; y+=h+24; h=0
        a=p[...,3:]>0; r=sheet[y:y+ph,x:x+pw]; r[:]=np.where(a[:r.shape[0],:r.shape[1]],p[:r.shape[0],:r.shape[1],:3],r); cv2.putText(sheet,nme,(x,y+ph+14),0,.45,(255,255,255),1); x+=pw+14; h=max(h,ph)
    for i,t in enumerate(clean[:12]+stained[:10]): sheet[y+h+30:y+h+90,8+i*66:68+i*66]=cv2.resize(t,(60,60),interpolation=cv2.INTER_NEAREST)
    cv2.imwrite('/tmp/w.png',sheet)
