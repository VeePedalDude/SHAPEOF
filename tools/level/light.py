"""The light in the level. Every lamp is worked out on its own: how it falls on floors, walls and furniture, and what stands in its way.
The game adds the lamps up live (opening/light.js), so each can flicker or fail and take its own shadows with it."""
import cv2, numpy as np
UP=14.7                                                                          # picture pixels in one tile of height
AMBIENT=(.325,.335,.385)                                                         # r,g,b where no lamp reaches
# what the lamps look like in each kind of room: r,g,b, strength, reach in tiles
KIND={None:((1.,.95,.80),1.,7.5),'boss':((1.,.74,.60),.95,8.5),'lift':((.92,.97,.88),1.,7.5),'maintenance':((1.,.70,.38),1.05,6.5),'supply':((1.,.86,.62),.9,6.5),'containment':((.80,1.,.80),.95,7),
 'treatment':((.82,.95,1.),.95,7),'medication':((.78,.98,1.),1.,7),'unlisted':((1.,.70,.66),.9,7),'far':((.74,1.,.62),.95,7),'assessment':((.90,.97,1.),1.,7),'waiting':((1.,.93,.74),1.,7),'patient':((1.,.92,.76),1.,7)}
# steady, buzz = a small tremble, fail = stutters and drops out, dead = off. Shares of the lamps, halls and rooms
MOODS={'hall':(('steady',.42),('buzz',.26),('fail',.20),('dead',.12)),'room':(('steady',.55),('buzz',.30),('fail',.15),('dead',0))}
SOFT=5                                                                           # points along each tube: more = smoother shadow edges

def occlude(walls,props,L,P,skip,me):
    """1 where the lamp point L=(a,b,z) reaches P, 0 where something is in the way."""
    a,b,z=P; la,lb,lz=L; v=np.ones(a.shape,np.float32); da,db=a-la,b-lb
    for pl,c,t0,cells in walls:
        l0,d,m0,e=(la,da,lb,db) if pl=='a' else (lb,db,la,da)
        with np.errstate(divide='ignore',invalid='ignore'): k=(c-l0)/d
        k=np.where(np.isfinite(k),k,-1); hit=(k>1e-3)&(k<.985); i=((m0+k*e-t0)*12); i=np.where(hit,i,-1).astype(int); hit&=(i>=0)&(i<len(cells)); v[hit&cells[np.clip(i,0,len(cells)-1)]]=0
    n2=da*da+db*db+1e-6
    for idx,pa,pb,r,h in props:
        k=np.clip(((pa-la)*da+(pb-lb)*db)/n2,0,1); d=np.hypot(la+k*da-pa,lb+k*db-pb); d=np.where(k>=.999,9,d); zz=lz+k*(z-lz); s=np.clip((r-d)/.22+.5,0,1)*np.clip((h-zz)/3+.5,0,1); s[skip==idx]=0
        v*=1-.95*s
    return v

def bake(buf,walls,props,lamps,img,atlas_path,glow_path,valid,wet=None):
    A,B,Z,N,hid,E,X=buf; H,W=A.shape; tiles=[]
    for q in lamps:
        i=q['i']; r=q['r']; col=np.array(q['c'],np.float32); x,y=q['at']; x0,x1=max(0,int(x-r*17)),min(W,int(x+r*17)); y0,y1=max(0,int(y-r*8.5-50)),min(H,int(y+r*8.5+8)); s=slice(y0,y1),slice(x0,x1)
        if q.get('painted'):                                                      # KC's painting keeps its own shading; the lamp is a soft pool over it
            yy,xx=np.mgrid[y0:y1,x0:x1]; d=np.hypot((xx-x)/(r*12),(yy-y)/(r*7.2)); lum=np.clip(1-d,0,1)**1.25*q['v']; m=(N[s]==5); lum=np.where(m,lum,0); em=m&(np.hypot((xx-q['lamp'][0])/10,(yy-q['lamp'][1])/8)<1)&(cv2.morphologyEx((img[s].min(2)>135).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))>0) if 'lamp' in q else np.zeros_like(m)
            # the pool runs on over the floor next to the painting
            fl=(N[s]==0); lum=np.where(fl,np.clip(1-d,0,1)**1.25*q['v']*.8,lum)
        else:
            a,b,z,n,h=A[s],B[s],Z[s],N[s],hid[s]; la,lb,lz=q['pos']; near=[w for w in walls if abs(w[1]-(la if w[0]=='a' else lb))<r+1]; close=[p for p in props if np.hypot(p[1]-la,p[2]-lb)<r+1.5]; vis=0
            for k in np.linspace(-1,1,SOFT): t=k*q['half']; L=(la+(t if q['plane']=='b' else 0)+(k*.5 if q['plane'] is None else 0),lb+(t if q['plane']=='a' else 0)+(k*.5*(-1 if round(k*2)%2 else 1) if q['plane'] is None else 0),lz); vis=vis+occlude(near,close,L,(a,b,z),h,None)/SOFT
            da,db,dz=la-a,lb-b,(lz-z)/UP; d=np.sqrt(da*da+db*db+dz*dz)+1e-4; fall=1/(1+(d/3.0)**2)*np.clip(1-(d/r)**2,0,1)**.8*1.12
            facing=np.select([n==0,n==1,n==2,n==3],[.45+.55*np.clip(dz/d*2.2,0,1),.16+.62*np.clip(da/d*1.5,0,1),.16+.62*np.clip(db/d*1.5,0,1),.74+.34*np.clip((da-db)/d*.707*X[s],-1,1)],.16)
            lum=fall*facing*vis*q['v']; lum[n<0]=0
            if q['plane']: up=((n==1)|(n==2))&(np.hypot(da,db)<2.6); lum=lum+np.where(up,.26*np.exp(-((np.hypot(da,db)-.25)/1.0)**2-(np.maximum(0,z-lz)/9)**2-(np.maximum(0,lz-z)/17)**2),0)*q['v']*(vis>.3)       # the wash on its own wall
            em=E[s]==i+1
        lum=np.clip(lum,0,1.); lum=np.where(valid[s],lum,0); rgb=lum[...,None]*col; rgb[em]=(1.,.98,.92)
        # what shines back: a halo round the tube, and its reflection on the wet floor under it
        yy,xx=np.mgrid[y0:y1,x0:x1]; g=np.zeros(lum.shape,np.float32)
        if 'lamp' in q or q.get('plane'):
            cx,cy=q['lamp']; sl=.5*(1 if q.get('slope','b')=='b' else -1); u=xx-cx; w=yy-cy-sl*np.clip(u,-7,7); g=.34*np.exp(-(np.maximum(0,np.abs(u)-6)/7)**2-(w/7)**2)
        if q.get('plane'):
            yb=q['base'][1]; xb=q['base'][0]; m=N[s]==0; streak=np.exp(-((xx-xb)/4.2)**2)*np.exp(-((yy-(yb+18))/13)**2); g+=np.where(m,.34*streak*np.minimum(1,lum*2.2),0)*(.75+.25*np.sin(xx*2.1+yy*.7))
        if q['plane'] is None and not q.get('painted'): m=N[s]==0; g+=np.where(m,.13*np.exp(-((xx-x)/9)**2-((yy-y)/15)**2),0)
        if wet is not None: g+=wet[s]*np.clip(lum*1.5,0,1)**1.4          # fresh blood catches the lamp
        g=np.where(valid[s],g,0); gl=g[...,None]*col; keep=(rgb.max(2)>.012)|(gl.max(2)>.012)
        if not keep.any(): tiles.append(None); continue
        ys,xs=np.nonzero(keep); c=slice(ys.min(),ys.max()+1),slice(xs.min(),xs.max()+1); tiles.append((x0+xs.min(),y0+ys.min(),rgb[c],gl[c]))
    order=sorted((i for i,t in enumerate(tiles) if t),key=lambda i:-tiles[i][2].shape[0]); AW=2048; x=y=row=0; at={}
    for i in order:
        h,w=tiles[i][2].shape[:2]
        if x+w>AW: x=0; y+=row; row=0
        at[i]=(x,y); x+=w+2; row=max(row,h+2)
    AH=y+row; light=np.zeros((AH,AW,3),np.float32); glow=np.zeros_like(light); data=[]
    for i,q in enumerate(lamps):
        if tiles[i] is None: continue
        X0,Y0,l,g=tiles[i]; h,w=l.shape[:2]; u,v=at[i]; light[v:v+h,u:u+w]=l; glow[v:v+h,u:u+w]=g
        data.append(dict(at=[int(X0),int(Y0),w,h],src=[u,v],pos=[round(float(k),2) for k in q['pos']],mood=q['mood'],**({'secret':q['secret']} if q.get('secret') else {})))
    enc=lambda m:np.clip(np.sqrt(m) if False else m,0,1)[...,::-1]*255
    cv2.imwrite(str(atlas_path),enc(light).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88]); small=cv2.resize(enc(glow).astype(np.float32),(AW//2,AH//2),interpolation=cv2.INTER_AREA); cv2.imwrite(str(glow_path),small.round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
    print('lamps',len(data),'light sheet',AW,AH); return data

def preview(img,data,atlas_path,glow_path,out):
    L=cv2.imread(str(atlas_path)).astype(np.float32)/255; G=cv2.resize(cv2.imread(str(glow_path)),(L.shape[1],L.shape[0])).astype(np.float32); m=np.zeros(img.shape,np.float32)+np.array(AMBIENT[::-1],np.float32); g=np.zeros(img.shape,np.float32)
    for q in data:
        if q['mood']=='dead': continue
        x,y,w,h=q['at']; u,v=q['src']; m[y:y+h,x:x+w]+=L[v:v+h,u:u+w]; g[y:y+h,x:x+w]+=G[v:v+h,u:u+w]
    cv2.imwrite(out,np.clip(img*np.minimum(1,m)+g,0,255).astype(np.uint8))
