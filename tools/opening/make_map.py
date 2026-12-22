#!/usr/bin/env python3
"""Cuts KC's ward survey drawing into pieces the game can build a map from: floor, wall, furniture, blood, locks, paper. Run from the repo root."""
import json, cv2, numpy as np; from pathlib import Path; from scipy import ndimage as ndi
a=cv2.imread('reference/archive_2026-12-21/04_Artwork/Protected Difference ward survey.png'); O=Path('game/title/opening')
cut=lambda x0,y0,x1,y1:a[y0:y1,x0:x1].copy()
def solid(p): return np.dstack([p,np.full(p.shape[:2],255,np.uint8)])
def lift(p):
    """Furniture off its floor: anything light and warm that reaches the edge is floor."""
    b,g,r=(p[...,i].astype(int) for i in range(3)); floor=(r>150)&(r-b>14); l,n=ndi.label(floor); edge=set(np.r_[l[0],l[-1],l[:,0],l[:,-1]])-{0}; q=solid(p); q[np.isin(l,list(edge)),3]=0; return q
def stain(p): b,g,r=(p[...,i].astype(float) for i in range(3)); q=solid(p); q[...,3]=np.clip((r-g-42)*7,0,235); return q
f=cut(514,284,567,337); f=np.hstack([f,f[:,::-1]]); f=np.vstack([f,f[::-1]])                                   # mirrored, so it repeats without a seam
w=cut(912,415,1022,427); w=np.hstack([w,w[:,::-1]])
P={'floor':solid(f),'wall':solid(w),'lock':solid(cut(536,365,557,379)),
 'bed':lift(cut(744,182,780,251)),'cot':lift(cut(903,287,933,330)),'locker':lift(cut(722,168,737,201)),'monitor':lift(cut(769,265,785,287)),'desk':lift(cut(491,284,514,321)),'box':lift(cut(489,346,505,363)),
 'console':lift(cut(906,331,932,346)),'basin':lift(cut(480,428,502,456)),'typewriter':lift(cut(406,459,439,492)),'bench':lift(cut(699,512,751,545)),'screen':lift(cut(763,540,784,562)),'grate':lift(cut(300,568,321,602)),
 'toilet':lift(cut(1068,598,1088,624)),'sink':lift(cut(1067,541,1088,578)),'unit':lift(cut(935,662,957,709)),'chair':lift(cut(531,692,558,718)),
 'blood1':stain(cut(662,580,688,622)),'blood2':stain(cut(758,580,786,622)),'blood3':stain(cut(837,264,866,292))}
W=256; x=y=h=0; at={}; sheet=np.zeros((512,W,4),np.uint8)
for n,p in sorted(P.items(),key=lambda q:-q[1].shape[0]):
    ph,pw=p.shape[:2]
    if x+pw>W: x=0; y+=h+1; h=0
    sheet[y:y+ph,x:x+pw]=p; at[n]=[x,y,pw,ph]; x+=pw+1; h=max(h,ph)
cv2.imwrite(str(O/'map.png'),sheet[:y+h],[cv2.IMWRITE_PNG_COMPRESSION,9]); (O/'map.json').write_text(json.dumps(at))
# the paper: squared up, writing and map taken off, torn and stained edges kept for a stretchable border
S=(1240,840); M=cv2.getPerspectiveTransform(np.float32([[104,62],[1352,56],[1392,940],[46,930]]),np.float32([[0,0],[S[0],0],[S[0],S[1]],[0,S[1]]])); p=cv2.warpPerspective(a,M,S,flags=cv2.INTER_AREA)
r=np.random.default_rng(4); H,W=S[1],S[0]; low=sum(ndi.gaussian_filter(r.standard_normal((H//3,W//3)),q)*q*w for q,w in((26,1.),(9,.6),(3,.3))); low/=low.std(); t=p[600:700,60:160].reshape(-1,3); tone=np.median(t[t[:,2]>170],0)
fill=tone+low[...,None]*np.array([6,5,4])+r.normal(0,2.2,(H//3,W//3,1)); fill=cv2.resize(np.clip(fill,0,255).astype(np.uint8),(W,H),interpolation=cv2.INTER_NEAREST)
k=np.zeros((H,W),np.float32); cv2.rectangle(k,(40,44),(W-50,H-50),1,-1); cv2.rectangle(k,(56,27),(660,150),1,-1); cv2.rectangle(k,(1100,56),(1206,276),1,-1); cv2.rectangle(k,(46,745),(480,H-22),1,-1)
red=(p[...,2].astype(int)-p[...,1]>48); edge=np.ones((H,W),bool); edge[100:H-110,110:W-120]=False; red=ndi.binary_dilation(red&edge,iterations=2); red[:160,:700]=False; red[56:276,900:1200]=False; k[red]=0; k=cv2.GaussianBlur(k,(0,0),5)[...,None]; q=(p*(1-k)+fill*k).astype(np.uint8)
l,n=ndi.label(ndi.binary_opening((q.max(2)>78)&((q[...,2].astype(int)-q[...,0]>18)),iterations=2)); al=ndi.binary_fill_holes(l==np.bincount(l.ravel())[1:].argmax()+1)
cv2.imwrite(str(O/'survey.webp'),np.dstack([q,al.astype(np.uint8)*255]),[cv2.IMWRITE_WEBP_QUALITY,84])
