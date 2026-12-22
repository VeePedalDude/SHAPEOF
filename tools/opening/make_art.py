#!/usr/bin/env python3
"""Cuts KC's archive art and copies the ROM's text into game/title/opening/. Run from the repo root."""
import io, json, zipfile
import cv2, numpy as np
from pathlib import Path
R=Path('reference/archive_2026-12-21'); A=R/'04_Artwork'; O=Path('game/title/opening'); O.mkdir(parents=True,exist_ok=True)
read=lambda n:cv2.imread(str(A/n))
save=lambda n,a,q=90:cv2.imwrite(str(O/n),a,[cv2.IMWRITE_WEBP_QUALITY,q])

# --- signature pad and hand (the two-cell sheet the ROM used) ---
s=read('Two-cell pad and stylus hand.png'); BG=np.array([36,38,39.])
def cut(a,seeds,tol=9):
    """Everything joined to a seed point and close to the backdrop colour becomes see-through."""
    near=(np.abs(a.astype(float)-BG).max(2)<tol).astype(np.uint8); n,lab=cv2.connectedComponents(near,connectivity=4)
    out=np.isin(lab,[lab[y,x] for x,y in seeds if near[y,x]]); return np.where(out,0,255).astype(np.uint8)
pad=s[28:740,41:1130].copy(); pad[:62,:140]=BG; m=cut(pad,[(5,300),(700,60),(1080,30),(20,690)])
m[:4]=m[-4:]=0; m[:,:4]=m[:,-4:]=0
save('pad.webp',np.dstack([pad,cv2.GaussianBlur(m,(3,3),0)]))
hand=s[124:740,1322:2010].copy(); m=cut(hand,[(20,20),(500,180),(300,600),(660,30),(670,250)])
# the sleeve stops at the edge of the sheet: carry it on down the arm so the cut never shows
h,w=hand.shape[:2]; E=900; big=np.zeros((h+E,w+E,3),np.uint8); al=np.zeros((h+E,w+E),np.uint8); big[:h,:w]=hand; al[:h,:w]=m
Y,X=np.mgrid[0:h+E,0:w+E]; dx,dy=1.,.82; k=np.maximum((X-(w-3))/dx,(Y-(h-3))/dy); k=np.maximum(k,0); sx=np.clip(X-k*dx,0,w-3).astype(int); sy=np.clip(Y-k*dy,0,h-3).astype(int)
out=k>0; big[out]=(hand[sy,sx][out]*(1-.45*np.clip(k[out]/80,0,1))[:,None]+17*np.clip(k[out]/80,0,1)[:,None]).astype(np.uint8); al[out]=m[sy,sx][out]
save('hand.webp',np.dstack([big,cv2.GaussianBlur(al,(3,3),0)]))

# --- three patients, one crop each, edges feathered into the page black ---
s=read('Three Shapes, One Choice.png')
for n,x0,x1 in(('mara',116,530),('daniel',537,942),('morgan',951,1404)):
    a=s[136:790,x0:x1].astype(float); h,w=a.shape[:2]; lum=a.max(2); alpha=np.clip((cv2.GaussianBlur(cv2.dilate((lum>26).astype(np.float32),np.ones((9,9))),(9,9),0)),0,1)
    ex=(np.minimum(np.arange(w),np.arange(w)[::-1])-(4 if n=='mara' else 9))/10; ey=np.minimum(np.arange(h)+99,np.arange(h)[::-1])/14
    save(f'{n}.webp',np.dstack([a,alpha*np.clip(ex,0,1)[None]*np.clip(ey,0,1)[:,None]*255]).astype(np.uint8),92)
s[915:985,530:940]=s[915:985,60:470][:,:,:]*0+np.array([7,9,9],np.uint8)      # the old button hints go; the page has its own
for x0,x1,y0,y1 in((30,92,994,1056),(1356,1418,994,1056),(120,480,885,922)): s[y0:y1,x0:x1][s[y0:y1,x0:x1].max(2)>70]=(7,9,9)
save('lines.webp',s[895:1086],80)

# --- first room, and the walking sprites ---
save('room.webp',read('Locked hospital room with floor blanket.png'),88)
for n in('mara','daniel','morgan'): cv2.imwrite(str(O/f'walk_{n}.png'),cv2.imread(f'assets/art/characters/{n}/{n}_sheet.png',-1)); cv2.imwrite(str(O/f'back_{n}.png'),cv2.imread(f'assets/art/characters/{n}/{n}_back_sheet.png',-1))

# --- the ROM's words, unchanged ---
z=zipfile.ZipFile(R/'02_Source/hospital_title_source.zip'); T=lambda f:z.read(next(n for n in z.namelist() if n.endswith('hospital_title/'+f))).decode('utf-8').strip()
bios=[b.split('\n') for b in T('character_bios.txt').split('\n\n')]; stats=[p['stats'] for p in json.loads(T('patient_data.json'))['patients']]
(O/'text.json').write_text(json.dumps({'contract':[p for p in T('authorization.txt').split('\n') if p.strip()],'bios':[{'title':b[0],'text':b[1:]} for b in bios],'stats':stats},ensure_ascii=False,indent=1))
print({p.name:p.stat().st_size for p in O.iterdir()}, len(bios), stats[0])
