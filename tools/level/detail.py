"""What is on the walls and floors, room by room: pipes, cracks, vents, tile, signs, stains, wear. Pictures only, no words.
Every room kind has its own list in WALLS and FLOORS below: change those to change a room. Colours are blue, green, red.
Walls are painted flat, 12 pixels to a tile and 1 to a step of height, with the floor at the bottom; build_level.py folds them into place before the light is worked out."""
import cv2, numpy as np
# (what, how many per 10 tiles of wall) ; a plain word covers the whole wall
WALLS={None:['rail',('crack',.9),('damp',.7),('vent',.45),('arrow',.35),('scuff',2.2),('chip',1.6),'conduit'],
 'maintenance':['pipes',('valve',1.6),('gauge',1.3),('rust',3),('crack',.8),('hatch',1)],
 'containment':['plates',('scratch',2.6),('tally',1.3),('hand',.9),('peephole',.8)],
 'treatment':['tiles',('rust',1),('socket',2),('chip',2.6),('spray',.9)],
 'medication':['tiles',('cross',.8),('chip',1.4),('damp',.6),('socket',1)],
 'supply':['conduit',('damp',1.6),('crack',1.5),('rust',1.2),('numbers',1)],
 'boss':['panel',('crack',1.6),('hand',.7),('frames',1.0),('spray',.6)],
 'waiting':[('eyesign',.6),('damp',1.5),('scuff',3.4),('chip',2),('vent',.7),'rail'],
 'assessment':[('eyechart',.7),('height',.7),('chip',1.6),('socket',1.4),('crack',.7)],
 'patient':[('tally',1.1),('damp',1.8),('crack',1.3),('hand',.5),('socket',1)],
 'lift':['pipes',('arrow',.8),('rust',1.5),('crack',.8)],
 'unlisted':[('hand',4.5),('tally',2.2),('crack',2.2),('damp',2)],
 'far':['mold',('crack',2.4),('eyesign',1.2),('scratch',1.6)]}
FLOORS={None:['line','tracks',('broken',.35),('gone',.10),('scuff',.5)],'maintenance':['hazard',('oil',1.2),('gone',.5),('broken',.8),('drain',.25)],'containment':[('drain',.3),('claw',1.1),('broken',.4),'edge'],
 'treatment':['ringdrain',('broken',.2),'tracks'],'medication':[('broken',.4),('glass',.7),('scuff',.6)],'supply':[('sheet',1.7),('gone',.4),('broken',.7),'edge'],'boss':['inlay',('broken',.3),('drag',.12)],
 'waiting':['worn',('gone',.45),('broken',.7),('sheet',.4)],'assessment':['ring',('scuff',.8),('broken',.3)],'patient':[('drag',.3),('broken',.6),('scuff',.6),'edge'],'lift':['threshold','tracks',('broken',.4)],'unlisted':[('drag',.7),('gone',.6),'edge'],'far':['mold',('gone',.9),('broken',.8)]}

class Sheet:
    """A flat picture laid over a wall or floor: a tint that multiplies, and paint on top."""
    def __init__(s,h,w,rng): s.h,s.w,s.r=h,w,rng; s.tint=np.ones((h,w,3),np.float32); s.ink=np.zeros((h,w,3),np.float32); s.a=np.zeros((h,w),np.float32)
    def paint(s,m,c,a=1.): m=m.astype(np.float32)*a; s.ink=s.ink*(1-m[...,None])+np.array(c,np.float32)*m[...,None]; s.a=s.a*(1-m)+m
    def dim(s,m,c): s.tint*=1-m[...,None]*(1-np.array(c,np.float32))
    def rect(s,x0,y0,x1,y1): m=np.zeros((s.h,s.w),bool); m[max(0,int(y0)):max(0,int(y1)),max(0,int(x0)):max(0,int(x1))]=1; return m
    def line(s,pts,t=1): m=np.zeros((s.h,s.w),np.uint8); cv2.polylines(m,[np.array(pts,np.float32).round().astype(np.int32)],False,1,t); return m>0
    def disc(s,x,y,rx,ry=None): yy,xx=np.mgrid[0:s.h,0:s.w]; return ((xx-x)/rx)**2+((yy-y)/(ry or rx))**2<=1
    def blob(s,x,y,rx,ry): yy,xx=np.mgrid[0:s.h,0:s.w]; n=cv2.GaussianBlur(s.r.normal(0,1,(s.h,s.w)).astype(np.float32),(0,0),2.2)*3; return np.clip(1.25-np.hypot((xx-x)/rx,(yy-y)/ry)+n*.22,0,1)
    def crack(s,x,y,n,down=1.,fork=.12):
        p=[(x,y)]; d=s.r.uniform(-.8,.8)
        for _ in range(n): d=np.clip(d+s.r.normal(0,.55),-1.4,1.4); x+=d*1.4; y+=down*s.r.uniform(.6,1.7); p.append((x,y)); (s.r.random()<fork and n>5) and s.crack(x,y,n//2,down,0)
        m=s.line(p); s.paint(np.roll(m,1,1)&~m,(176,186,194),.30); s.paint(m,(34,37,40),.85)

def wall(kind,n,H,doors,taken,plane,seed,stands=None):
    """doors, taken = places along the wall (in tiles from its start) to keep clear."""
    r=np.random.default_rng(seed); s=Sheet(H,n,r); Y=lambda z:H-1-z; L=n/12; k=1. if plane=='b' else .88; col=lambda *c:tuple(v*k for v in c); STEEL,DARK=col(118,122,124),col(48,50,52)
    up=np.ones(n,bool) if stands is None else stands
    clear=lambda t,w:up[max(0,int((t-w)*12)-2):int((t+w)*12)+3].all() and .5<t-w and t+w<L-.4 and all(abs(t-d)>1.15+w for d in doors) and all(abs(t-d)>.85+w for d in taken)
    used=[]
    def spot(w):
        for _ in range(14):
            t=r.uniform(.6+w,max(.7+w,L-.6-w))
            if clear(t,w) and all(abs(t-u)>w+v+.15 for u,v in used): used.append((t,w)); return t*12
    def pipe(z,rad,c,gap=26):
        c=np.array(col(*c)); s.dim(s.rect(0,Y(z-rad-3),n,Y(z-rad)+1),(.62,.62,.62)); 
        for q in range(-rad,rad+1): s.paint(s.rect(0,Y(z+q),n,Y(z+q)+1),c*(1.28-.55*abs(q-rad*.4)/max(1,rad)-(.35 if q==-rad else 0)))
        for x in range(int(r.integers(4,gap)),n,gap): s.paint(s.rect(x,Y(z+rad+1),x+3,Y(z-rad-1)+1),c*.62); s.paint(s.rect(x,Y(z+rad),x+1,Y(z-rad)),c*1.3)
        for x in range(int(r.integers(8,40)),n,int(r.integers(38,70))): m=s.blob(x,Y(z),7,2.2)>.55; s.paint(m&s.rect(0,Y(z+rad),n,Y(z-rad)+1),col(38,62,112),.55); s.dim(s.rect(x,Y(z-rad),x+1,Y(z-rad)+int(r.integers(4,12))),(.55,.62,.80))
    def one(what):
        if what=='crack': x=spot(.5); x and s.crack(x,Y(r.uniform(24,37)),int(r.integers(7,18)))
        elif what=='chip':                                                       # plaster gone, brick behind
            x=spot(.35); 
            if x: z=r.uniform(4,34); m=s.blob(x,Y(z),r.uniform(2.5,5),r.uniform(1.6,3.2))>.5; s.paint(np.roll(m,-1,0)&~m,col(188,196,202),.6); yy,xx=np.nonzero(m); s.paint(m,col(66,74,92)); b=np.zeros_like(m); b[yy,xx]=((yy%4)==0)|((xx+(yy//4%2)*4)%8==0); s.paint(b,col(44,48,56))
        elif what=='damp': x=spot(.4); x and s.dim(s.blob(x,0,r.uniform(9,20),r.uniform(12,26)),(.70,.80,.82)); x and s.dim(s.rect(x,0,x+1,r.uniform(14,30)),(.6,.7,.74))
        elif what=='rust': x=spot(.2); x and [s.dim(s.rect(x+q,Y(z0:=r.uniform(22,36)),x+q+1,Y(z0)+int(r.uniform(6,20))),(.42,.55,.86)) for q in range(int(r.integers(1,4)))]
        elif what=='vent':
            x=spot(.75)
            if x: z=r.choice([5,6]); s.paint(s.rect(x-8,Y(z+7),x+8,Y(z-2)),DARK); s.paint(s.rect(x-8,Y(z+7),x+8,Y(z+6)),STEEL); [s.paint(s.rect(x-7,Y(z+q),x+7,Y(z+q)+1),col(92,96,98)) for q in(0,2,4)]; s.dim(s.blob(x,Y(z-4),8,4),(.62,.62,.62))
        elif what=='arrow':                                                      # painted way-finding: a red arrow, or a red cross
            x=spot(.7)
            if x: z=22; d=r.choice([-1,1]); s.paint(s.rect(x-7,Y(z+4),x+8,Y(z-4)),col(196,204,208)); s.paint(s.rect(x-7,Y(z+4),x+8,Y(z+3)),col(120,124,128)); s.paint(s.rect(x-4,Y(z)-0,x+4,Y(z)+2),col(34,34,150)); [s.paint(s.rect(x+d*(4-q),Y(z)-q,x+d*(4-q)+1,Y(z)+2+q),col(34,34,150)) for q in range(4)]
        elif what=='cross':
            x=spot(.6)
            if x: s.paint(s.rect(x-6,Y(27),x+7,Y(15)),col(206,212,214)); s.paint(s.rect(x-1,Y(25),x+2,Y(16)),col(40,40,158)); s.paint(s.rect(x-4,Y(22),x+5,Y(19)),col(40,40,158)); s.dim(s.rect(x+1,Y(16),x+2,Y(6)),(.5,.5,.85))
        elif what=='eyesign':
            x=spot(.75)
            if x: s.paint(s.rect(x-8,Y(29),x+9,Y(17)),col(188,196,200)); s.paint(s.disc(x,Y(23),7,3.4),col(40,42,44)); s.paint(s.disc(x,Y(23),5.6,2.3),col(210,214,216)); s.paint(s.disc(x,Y(23),2,2.2),col(36,34,140)); s.paint(s.rect(x,Y(23),x+1,Y(22)),(10,10,12))
        elif what=='scuff': x=spot(.5); x and s.dim(s.line([(x-r.uniform(4,12),Y(z:=r.uniform(6,14))),(x+r.uniform(4,12),Y(z+r.uniform(-2,2)))]),(.62,.62,.62))
        elif what=='scratch':                                                    # fingers, going down
            x=spot(.6)
            if x: z=r.uniform(16,30); l=r.uniform(8,15); d=r.uniform(-4,4); [(s.paint(s.line([(x+q*2.2,Y(z)+abs(q-1.5)*1.2),(x+q*2.2+d,Y(z)+l-abs(q-1.5)*2)]),col(48,50,54),.9),s.paint(s.line([(x+q*2.2+1,Y(z)+abs(q-1.5)*1.2),(x+q*2.2+d+1,Y(z)+l-3)]),col(196,202,206),.35)) for q in range(4)]; r.random()<.6 and s.dim(s.blob(x+d+3,Y(z)+l,5,5),(.55,.55,.92))
        elif what=='tally':
            x=spot(.8)
            if x: z=r.uniform(17,26); [[s.paint(s.line([(x+g*11+q*2,Y(z)+j*8),(x+g*11+q*2,Y(z)+5+j*8)]),col(52,54,58),.9) for q in range(4)]+[s.paint(s.line([(x+g*11-1,Y(z)+4+j*8),(x+g*11+7,Y(z)+1+j*8)]),col(52,54,58),.9)] for g in range(int(r.integers(1,3))) for j in range(int(r.integers(1,3)))]
        elif what=='hand':
            x=spot(.45)
            if x: z=r.uniform(15,29); c=col(34,34,112); s.paint(s.disc(x,Y(z),2.6,2.4),c,.8); [s.paint(s.line([(x+q*1.5,Y(z)-2),(x+q*2.0,Y(z)-5-(q in(0,1)))]),c,.8) for q in(-1,0,1,2)]; s.paint(s.line([(x-2,Y(z)),(x-4,Y(z)-2)]),c,.8); s.dim(s.rect(x-1,Y(z)+2,x+2,Y(z)+int(r.uniform(4,12))),(.6,.6,.92))
        elif what=='spray': x=spot(.6); x and [s.paint(s.disc(x+r.normal(0,5),Y(20)+r.normal(0,5),r.uniform(.6,1.8)),col(30,30,104),.8) for _ in range(16)]
        elif what=='socket': x=spot(.3); x and (s.paint(s.rect(x-2,Y(11),x+3,Y(6)),col(176,184,188)),s.paint(s.rect(x-1,Y(9),x,Y(8)),(20,20,22)),s.paint(s.rect(x+1,Y(9),x+2,Y(8)),(20,20,22)),s.dim(s.blob(x,Y(12),3,5),(.6,.6,.62)))
        elif what=='peephole': x=spot(.7); x and (s.paint(s.rect(x-6,Y(28),x+7,Y(22)),DARK),s.paint(s.rect(x-5,Y(27),x+6,Y(23)),(14,15,16)),[s.paint(s.rect(x+q,Y(27),x+q+1,Y(23)),STEEL) for q in(-3,0,3)])
        elif what=='gauge': x=spot(.35); x and (s.paint(s.disc(x,Y(26),3.6),STEEL),s.paint(s.disc(x,Y(26),2.6),col(202,210,212)),s.paint(s.line([(x,Y(26)),(x+r.choice([-2,1,2]),Y(27))]),(24,24,150)),s.paint(s.rect(x,Y(30)-2,x+1,Y(30)+1),STEEL))
        elif what=='valve': x=spot(.4); x and (s.paint(s.rect(x-1,Y(38),x+2,Y(6)),col(82,92,104)),s.paint(s.rect(x-1,Y(38),x,Y(6)),col(120,130,140)),s.paint(s.disc(x,Y(17),4.4),col(30,34,132)),s.paint(s.disc(x,Y(17),2.8),col(70,76,84)),s.paint(s.rect(x-4,Y(17),x+5,Y(16)),col(34,38,142)),s.paint(s.rect(x,Y(21),x+1,Y(12)),col(34,38,142)))
        elif what=='hatch': x=spot(.7); x and (s.paint(s.rect(x-7,Y(15),x+7,Y(3)),col(88,96,102)),s.paint(s.rect(x-7,Y(15),x+7,Y(14)),col(130,138,142)),s.paint(s.rect(x+3,Y(10),x+5,Y(7)),(26,26,28)),s.dim(s.rect(x-7,Y(3),x+7,Y(1)),(.5,.5,.5)))
        elif what=='numbers':                                                    # stock marks: bars, nothing readable
            x=spot(.7); x and [s.paint(s.rect(x-6+q,Y(27),x-6+q+int(r.integers(1,3)),Y(21)),col(44,46,50),.85) for q in range(0,13,3)]
        elif what=='eyechart': x=spot(.6); x and (s.paint(s.rect(x-6,Y(33),x+7,Y(13)),col(204,212,214)),[s.paint(s.rect(x+int(q),Y(30-j*4),x+int(q)+max(1,3-j),Y(30-j*4)+max(1,3-j)),(26,28,30)) for j in range(5) for q in np.linspace(-1-j,1+j,j+1)],s.paint(s.rect(x-6,Y(13),x+7,Y(12)),DARK))
        elif what=='height': x=spot(.5); x and (s.paint(s.rect(x-1,Y(37),x+1,Y(3)),col(44,48,52),.9),[s.paint(s.rect(x-(5 if z%8==0 else 3),Y(z),x+1,Y(z)+1),col(44,48,52),.9) for z in range(4,37,2)],s.paint(s.rect(x-9,Y(29),x+4,Y(29)+1),col(34,34,150)),s.paint(s.rect(x-9,Y(13),x+4,Y(13)+1),col(34,34,150)))
        elif what=='frames': x=spot(.7); x and (s.paint(s.rect(x-6,Y(33),x+7,Y(18)),col(40,58,74)),s.paint(s.rect(x-6,Y(33),x+7,Y(32)),col(76,112,140)),s.paint(s.rect(x-4,Y(31),x+5,Y(20)),col(30,32,36)),s.paint(s.disc(x,Y(27),2,2.6),col(120,132,146)),s.paint(s.rect(x-3,Y(24),x+4,Y(20)),col(66,70,78)),s.paint(s.line([(x-2,Y(28)),(x+3,Y(26))],2),col(20,20,90)))
    xx=np.arange(n)[None]; yy=np.arange(H)[:,None]; zz=H-1-yy
    for w in WALLS.get(kind,WALLS[None]):
        if isinstance(w,tuple):
            for _ in range(int(w[1]*L/10+r.random())): one(w[0])
        elif w=='rail': s.dim(s.rect(0,Y(12),n,Y(10)),(.62,.62,.62)); s.paint(s.rect(0,Y(15),n,Y(13)),col(58,72,92)); s.paint(s.rect(0,Y(15),n,Y(14)),col(98,118,142)); [s.paint(s.rect(x,Y(14),x+2,Y(11)),DARK) for x in range(6,n,22)]
        elif w=='conduit': s.dim(s.rect(0,Y(35),n,Y(34)),(.7,.7,.7)); s.paint(s.rect(0,Y(36),n,Y(35)),col(104,108,112)); [s.paint(s.rect(x,Y(37),x+2,Y(34)),DARK) for x in range(9,n,31)]
        elif w=='pipes': pipe(35,2,(96,106,112)); pipe(30,1,(62,84,122),34)
        elif w=='tiles': g=(((zz%5)==0)|(((xx+(zz//5%2)*4)%8)==0))&(zz<31); s.tint*=np.where((zz<31)[...,None],np.array([1.08,1.10,1.06],np.float32),1); s.dim(g.astype(np.float32),(.76,.78,.80)); s.paint(np.broadcast_to(zz==31,(H,n)),col(92,104,84)); v=((np.sin(np.floor((xx+(zz//5%2)*4)/8)*91.7+np.floor(zz/5)*37.3)*43758.5)%1); s.dim(((v>.93)&(zz<31)).astype(np.float32),(.72,.74,.72))
        elif w=='plates': g=((xx%22)==0)|(zz==20); s.dim(np.broadcast_to(g,(H,n)).astype(np.float32),(.55,.55,.55)); s.dim(np.broadcast_to(((xx%22)==1)|(zz==19),(H,n)).astype(np.float32),(1.18,1.18,1.18)); b=((xx%22)%19==2)&((zz%20)%16==2); s.paint(np.broadcast_to(b,(H,n)),col(58,62,64)); s.tint*=np.array([.96,1.0,.95],np.float32)
        elif w=='panel': s.tint[Y(18):]*=np.array([.46,.50,.72],np.float32); g=((xx%16)<1)&(zz<17)&(zz>2); s.dim(np.broadcast_to(g,(H,n)).astype(np.float32),(.5,.5,.5)); s.paint(np.broadcast_to(zz==18,(H,n)),col(52,66,96)); st=((xx%12)<5)&(zz>18); s.dim(np.broadcast_to(st,(H,n)).astype(np.float32),(.84,.82,.95)); s.tint[:Y(18)]*=np.array([.86,.84,.98],np.float32)
        elif w=='mold': [s.dim(s.blob(r.uniform(0,n),Y(r.uniform(0,40)),r.uniform(6,16),r.uniform(4,12)),(.48,.62,.46)) for _ in range(int(L*1.4))]
    return s

def floor(kind,w,h,seed,long=None,skip=()):
    """w tiles along a, h along b. long = 'a' or 'b' for a hall. skip = (a,b,r) places to leave alone."""
    r=np.random.default_rng(seed); W,H=int(w*12),int(h*12); s=Sheet(W,H,r); area=w*h/10; ii,jj=np.mgrid[0:W,0:H]; edge=np.minimum(np.minimum(ii,W-1-ii),np.minimum(jj,H-1-jj))/12
    def tile(): a,b=int(r.integers(0,max(1,int(w)))),int(r.integers(0,max(1,int(h)))); return a*12,b*12
    def one(what):
        a,b=tile(); x,y=b+6,a+6
        if what=='broken': m=s.rect(b,a,b+12,a+12); s.dim(m.astype(np.float32),(.90,.90,.90)); p=[(b+r.uniform(0,12),a),(x+r.normal(0,2),y+r.normal(0,2)),(b+r.uniform(0,12),a+12)]; s.paint(s.line(p),(58,62,66),.9); s.paint(s.line([p[1],(b+(12 if r.random()<.5 else 0),a+r.uniform(0,12))]),(58,62,66),.9)
        elif what=='gone': m=s.rect(b+1,a+1,b+13,a+13); s.paint(m,(64,70,76)); s.paint(m&(r.random((W,H))<.25),(80,86,92)); s.paint(s.rect(b+1,a+1,b+13,a+3),(30,32,35)); s.paint(s.rect(b+1,a+1,b+3,a+13),(36,38,41))
        elif what=='scuff': q=r.uniform(0,3.1); l=r.uniform(5,14); s.dim(s.line([(x-np.cos(q)*l,y-np.sin(q)*l),(x+np.cos(q)*l,y+np.sin(q)*l)],2).astype(np.float32),(.80,.80,.80))
        elif what=='oil': m=s.blob(x,y,r.uniform(8,16),r.uniform(8,16)); s.dim(m,(.42,.40,.38))
        elif what=='drain': s.paint(s.disc(x,y,7),(70,74,78)); s.paint(s.disc(x,y,5.6),(24,25,27)); [s.paint(s.rect(x-5,y+q,x+6,y+q+1)&s.disc(x,y,5.6),(92,98,102)) for q in(-4,-1,2)]; s.dim(np.clip(s.blob(x,y,18,18)-.2,0,1),(.72,.70,.74))
        elif what=='claw': q=r.uniform(0,6.3); l=r.uniform(9,18); c,d=np.cos(q),np.sin(q); [s.paint(s.line([(x-d*k,y+c*k),(x-d*k+c*l,y+c*k+d*l)]),(70,74,80),.85) for k in(-5,-2,1,4)]
        elif what=='glass': [s.paint(s.rect(u:=x+r.normal(0,6),v:=y+r.normal(0,6),u+1.6,v+1.6),(222,226,216),.9) for _ in range(9)]
        elif what=='sheet': q=r.uniform(0,3.1); m=np.zeros((W,H),np.uint8); cv2.fillPoly(m,[cv2.boxPoints(((float(x),float(y)),(9.,13.),float(np.degrees(q)))).round().astype(np.int32)],1); s.dim(np.roll(m,1,0).astype(np.float32),(.7,.7,.7)); s.paint(m>0,(188,200,208)); e=cv2.erode(m,np.ones((3,3)))>0; s.paint(e&(((ii*np.cos(q)-jj*np.sin(q)).astype(int)%4)==0),(120,128,136),.8)
        elif what=='drag': q=r.uniform(0,6.3); l=r.uniform(22,46); c,d=np.cos(q),np.sin(q); m=s.line([(x,y),(x+c*l*.5-d*3,y+d*l*.5+c*3),(x+c*l,y+d*l)],6); s.paint(m&(r.random((W,H))<.72),(30,30,96),.62)
    for f in FLOORS.get(kind,FLOORS[None]):
        if isinstance(f,tuple):
            for _ in range(int(f[1]*area+r.random())): one(f[0])
        elif f=='line' and long:                                                 # the painted line you are meant to follow, worn through in places
            m=((jj//1)//12*0+abs(jj-H*.68)<1.7) if long=='a' else (abs(ii-W*.68)<1.7); worn=cv2.GaussianBlur(r.normal(0,1,(W,H)).astype(np.float32),(0,0),4)*6; s.paint(m&(worn<.55),(44,46,132),.72)
        elif f=='tracks':
            for _ in range(max(1,int(area/3))):
                o=r.uniform(.2,.6); p=lambda k:o+.05*np.sin(k*.05+o*9); [s.dim((abs((jj/H if long!='b' else ii/W)-p(ii if long!='b' else jj)-g/(H if long!='b' else W))*(H if long!='b' else W)<.9).astype(np.float32),(.86,.86,.86)) for g in(0,9)]
        elif f=='edge': s.dim(np.clip(1-edge/1.1,0,1).astype(np.float32),(.74,.72,.70))
        elif f=='hazard': m=(edge<.9)&(edge>.35); s.paint(m&(((ii+jj)//6%2)==0),(52,150,178),.62); s.paint(m&(((ii+jj)//6%2)==1),(38,40,44),.62)
        elif f=='threshold': m=(ii<34)&(ii>8)&(abs(jj-H/2)<34); e=m&((ii<13)|(ii>29)|(abs(jj-H/2)>29)); s.paint(e&(((ii+jj)//6%2)==0),(52,160,190),.75); s.paint(e&(((ii+jj)//6%2)==1),(34,36,40),.75)
        elif f=='ringdrain':                                                     # everything in here runs to one place
            x,y=H*.5,W*.5+34; s.dim(s.blob(x,W*.5+18,16,26),(.50,.48,.78)); s.paint(s.disc(x,y,7),(74,78,82)); s.paint(s.disc(x,y,5.6),(20,20,24)); [s.paint(s.rect(x-5,y+q,x+6,y+q+1)&s.disc(x,y,5.6),(96,100,104)) for q in(-4,-1,2)]
        elif f=='ring': d=np.hypot(ii-W*.38,jj-H*.36)/12; s.paint((abs(d-2.7)<.11)|((abs(d-2.35)<.06)),(46,48,136),.65)
        elif f=='worn': d=abs((ii/W)-(jj/H)*.6-.25)*w; s.dim(np.clip(1-d/1.4,0,1).astype(np.float32),(.80,.80,.80))
        elif f=='inlay':
            m=(abs(edge-1.6)<.13)|(abs(edge-2.0)<.06); s.paint(m,(70,104,132),.7); d=np.hypot(ii-W*.5,jj-H*.42)/12; t=np.arctan2(ii-W*.5,jj-H*.42); lid=np.hypot((ii-jj-(W*.5-H*.42))/12/4.6,(ii+jj-(W*.5+H*.42))/12/2.3); s.paint((abs(lid-1)<.055)|(abs(d-1.55)<.10)|((d<4.6)&(d>3.4)&(lid>1.1)&(abs((t*8/np.pi)%1-.5)<.10)),(70,104,132),.62)          # an eye, laid into the floor under her
        elif f=='mold': [s.dim(s.blob(r.uniform(0,H),r.uniform(0,W),r.uniform(12,30),r.uniform(12,30)),(.55,.70,.52)) for _ in range(int(area*1.6))]
    return s
