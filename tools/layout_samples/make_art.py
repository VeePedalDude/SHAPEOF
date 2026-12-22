#!/usr/bin/env python3
"""Pictures for the three layout samples, from KC's art. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path; from scipy import ndimage as ndi
A=Path('reference/archive_2026-12-21/04_Artwork'); O=Path('tools/layout_samples/page'); save=lambda n,a,q=88:cv2.imwrite(str(O/n),a,[cv2.IMWRITE_WEBP_QUALITY,q])
a=cv2.imread(str(A/"Mara's Isometric Descent into Ward 03.png"))[:1066]
# Cover the painted Mara: measure how the floor tiles repeat, then rebuild each hidden pixel from the same spot on other tiles
g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(np.float32); H,W=g.shape; hall=np.zeros((H,W),np.uint8)
cv2.fillPoly(hall,[np.array([(1180,200),(1270,240),(1040,345),(800,478),(795,600),(930,625),(1130,705),(1070,740),(940,690),(745,772),(400,960),(300,890),(470,800),(600,800),(600,630),(400,515),(480,470),(520,500),(620,535),(655,525),(655,470),(990,310)],np.int32)],1); hall=hall>0
m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array([(664,524),(716,524),(722,600),(716,640),(720,684),(684,686),(640,664),(616,652),(618,618),(648,570)],np.int32)],1); m=ndi.binary_dilation(m>0,iterations=7)
sat=a.max(2).astype(int)-a.min(2); F=hall&~m&(g>84)&(sat<52); d=g-cv2.blur(g,(25,25)); d[~F]=0
def score(dx,dy): B=np.roll(d,(-dy,-dx),(0,1)); K=F&np.roll(F,(-dy,-dx),(0,1)); return (d[K]*B[K]).mean()/d[F].var()
def step(sign): return max((score(x,y),x,y) for x in range(40,56) for y in range(sign*x//2-6,sign*x//2+7))
u,v=step(1),step(-1); print('tiles repeat every',u,v)
low=cv2.GaussianBlur(np.where(F[...,None],a,0).astype(np.float32),(0,0),26)/np.maximum(cv2.GaussianBlur(F.astype(np.float32),(0,0),26),1e-3)[...,None]; det=a-low; Y,X=np.nonzero(m); S=[]
for i in range(-5,6):
    for j in range(-5,6):
        yy,xx=Y+i*u[2]+j*v[2],X+i*u[1]+j*v[1]; ok=(yy>=0)&(yy<H)&(xx>=0)&(xx<W); q=np.full((len(Y),3),np.nan,np.float32); yy,xx=yy.clip(0,H-1),xx.clip(0,W-1); ok&=F[yy,xx]; q[ok]=det[yy,xx][ok]; S.append((abs(i)+abs(j),q))
S=[q for _,q in sorted(S,key=lambda t:t[0])]; out=np.full((len(Y),3),np.nan,np.float32); stack=np.stack(S); n=np.cumsum(~np.isnan(stack[...,0]),0); stack[n>9]=np.nan; out=np.nanmedian(stack,0); out=np.nan_to_num(out)
f=a.astype(np.float32); f[Y,X]=low[Y,X]+out+np.random.default_rng(1).normal(0,1.5,(len(Y),1)); k=cv2.GaussianBlur(ndi.binary_erosion(m,iterations=2).astype(np.float32),(0,0),1.5)[...,None]; a=np.clip(f*k+a*(1-k),0,255).astype(np.uint8); save('ward.webp',a)
s=cv2.imread(str(A/'Six-wing SNES cosmic horror hospital.png'))[10:440,8:505]; save('supply.webp',s,92)
s=cv2.imread(str(A/'Protected Difference ward survey.png')); save('survey.webp',s[60:960,90:1420],86)
s=cv2.imread(str(A/'The Exit Opens to Endless Hospitals.png')); save('lobby.webp',s[0:504],88); save('roof.webp',s[516:1024],88)
save('room.webp',cv2.imread('game/title/opening/room.webp'),90) if 0 else (O/'room.webp').write_bytes(Path('game/title/opening/room.webp').read_bytes()); (O/'mara.png').write_bytes(Path('game/title/opening/turn_mara.png').read_bytes())
