#!/usr/bin/env python3
"""Treatment pictures for each patient, the Charge Nurse's defeat, and the stand-in guard. Run from the repo root."""
import cv2, numpy as np; from pathlib import Path; from PIL import Image, ImageDraw
A=Path('reference/archive_2026-12-21/04_Artwork'); O=Path('game/title/opening'); q=[cv2.IMWRITE_WEBP_QUALITY,90]
rec=cv2.imread(str(A/'Protected difference treatment records.png')); wires=cv2.imread(str(A/'Treatment Room -  Restraints and Wires.png')); duty=cv2.imread(str(A/'Manic Charge Nurse -  Duty Concluded.png'))
SETS={'mara':(rec,dict(positioning=(22,108,672,464),monitoring=(690,108,1220,464),beam=(1511,109,1749,224),eye=(1511,240,1749,348))),
 'morgan':(rec,dict(positioning=(24,525,668,864),monitoring=(693,525,1222,866),beam=(1521,526,1748,640),eye=(1521,654,1748,768))),
 'daniel':(wires,dict(positioning=(24,119,756,503),monitoring=(782,119,1372,443),beam=(537,584,746,702),eye=(537,724,746,840)))}      # Daniel's sheet has its caption drawn in, so that strip is left out
for who,(im,parts) in SETS.items():
    for n,(x0,y0,x1,y1) in parts.items(): cv2.imwrite(str(O/'challenge'/f'{who}_{n}.webp'),im[y0:y1,x0:x1],q)
for i,(x0,x1) in enumerate(((988,1203),(1212,1451),(1461,1675))): cv2.imwrite(str(O/f'fall{i}.webp'),cv2.resize(duty[518:864,x0:x1],None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST),q)
# PLACEHOLDER guard: nobody has drawn him, so he is a dark back view and nothing more. Frames: stand, step, step, club up, club down. Feet at 80,158.
def guard(pose):
    im=Image.new('RGBA',(160,170)); d=ImageDraw.Draw(im); J,JS,JL,P,PS,B,K,C,CL,R,W,X=('#2b303b','#1a1d25','#434a59','#202229','#14151a','#0b0a0b','#8c6b59','#20242d','#3a4150','#7a1a14','#4a3324','#050506')
    f=lambda p,c:(d.line(p+[p[0],p[1]],fill=X,width=5,joint='curve'),d.polygon(p,fill=c))
    l,r={1:(-7,5),2:(6,-7)}.get(pose,(0,0))
    f([64,96,80,96,78,126+l//2,74,150+l,60,150+l,62,124],P); f([80,96,98,96,99,124,97,150+r,83,150+r,82,126+r//2],PS); f([58,147+l,76,147+l,77,158+l,55,158+l],B); f([82,147+r,99,147+r,104,158+r,82,158+r],B)
    def arm(p,c=JS): d.line(p,fill=X,width=17,joint='curve'); d.line(p,fill=c,width=12,joint='curve'); x,y=p[-2:]; d.ellipse((x-7,y-7,x+7,y+7),fill=X); d.ellipse((x-5,y-5,x+5,y+5),fill=K)
    def club(a,b): d.line(a+b,fill=X,width=11); d.line(a+b,fill=W,width=7); d.line([a[0]-1,a[1]-1,b[0]-1,b[1]-1],fill='#6e4e38',width=2)
    arm([60,56,50,76,52+l//2,98],J)
    if pose<3: club([110,78],[112-r//2,122]); arm([99,56,108,76,109-r//2,95])
    if pose==4: club([120,60],[142,96]); arm([98,54,112,58,121,62])
    f([56,48,68,43,92,43,104,48,104,70,100,100,60,100,56,70],J); d.polygon([84,44,92,43,104,48,104,70,100,100,86,100],fill=JS); d.line([61,50,59,70,62,92],fill=JL,width=2); d.line([80,46,80,88],fill=JS,width=2)
    f([59,88,101,88,101,96,59,96],B); d.rectangle((88,86,97,101),fill='#19191d'); d.rectangle((63,87,70,99),fill='#19191d'); d.line([64,45,56,50],fill=JL,width=3); d.line([95,45,103,50],fill=JL,width=3)
    if pose==3: arm([98,54,112,40,106,22]); club([106,24],[78,2])
    f([73,34,87,34,88,45,72,45],K); f([68,20,92,20,92,34,87,39,73,39,68,34],'#2a1d18'); d.rectangle((73,33,87,38),fill=K); f([62,14,70,8,90,8,98,14,95,23,65,23],C); d.rectangle((66,19,94,23),fill=R); d.line([68,11,86,10],fill=CL,width=2)
    return im
s=Image.new('RGBA',(800,170)); [s.paste(guard(i),(i*160,0)) for i in range(5)]; a=np.array(s).astype(float); rng=np.random.default_rng(3); y,x=np.mgrid[0:170,0:800]; k=.30+.34*np.clip(1-(x%160-50)/62,0,1)*np.clip(1.15-y/190,0,1)          # sunk in shadow, a little light down his left side
a[...,:3]=a[...,:3]*k[...,None]*[1.05,1,.96]+rng.normal(0,3,(85,400)).repeat(2,0).repeat(2,1)[...,None]; Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(O/'guard.png')
# the mirrors: KC's twelve stages, FIT 25, 50, 75 and 100, each the glass alone; and the frame they hang in
sheet=cv2.imread(str(A/"Mara\u2019s Escalating Restraint in the Mirror.png")); X=[(146,394),(492,728),(824,1060),(1156,1392)]; Y=dict(mara=(60,348),daniel=(412,694),morgan=(757,1039))
for n,(y0,y1) in Y.items():
    for i,(x0,x1) in enumerate(X): cv2.imwrite(str(O/f'mirror_{n}{i+1}.webp'),cv2.resize(sheet[y0:y1,x0:x1],None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST),q)
f=np.dstack([sheet[33:375,118:421],np.full((342,303),255,np.uint8)]); f[30:312,31:273,3]=0; cv2.imwrite(str(O/'mirror_frame.webp'),cv2.resize(f,None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST),q)
