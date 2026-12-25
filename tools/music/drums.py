#!/usr/bin/env python3
"""KC's drum machine. Every drum is worked out from tones and noise: no samples, nothing to license.

  drums.py kits                              what kits there are
  drums.py play KIT [FILE.wav]               every drum in a kit, one after the other
  drums.py beat PATTERN.txt [FILE.wav]       a step pattern, played (add --mid FILE.mid to get it as MIDI too)

A kit is a text file in kits/ (or next to your song): one line per setting, DRUM.SETTING VALUE. Anything left out comes from DRUMS below.
In a song: "sounds": {"9": "drums"} and "drums": {"kit": "metal"}. All the usual General MIDI drum notes work.

A pattern looks like this. One letter per step: x = hit, X = hard, o = soft, . = nothing; spaces and | are ignored.
  tempo 172
  steps 4          (steps in each beat)
  kit metal
  swing 0
  kick   x.x.x.xx x.x.x.xx
  snare  ....X... ....X...
  hat    x.o.x.o. x.o.x.o."""
import sys, zlib; import numpy as np; from pathlib import Path
from scipy.signal import butter, sosfilt, resample_poly
R=48000; H=Path(__file__).resolve().parent; db=lambda v:10**(v/20)
# ---- the drums. tune = Hz (or a multiplier for the metal ones), length = seconds, level in dB, pan -1 to 1 ----
DRUMS=dict(
 kick =dict(level=0,  pan=0,   tune=48,  punch=190, drop=.028, length=.30, click=.55, click_hz=3400, beater=.35, drive=1.6),
 snare=dict(level=-2, pan=.04, tune=188, crack=.75, length=.19, wires=.95, wire_hz=5200, body=.65, drive=1.7, snap=.8),
 rim  =dict(level=-7, pan=.10, tune=820, length=.045, drive=1.2),
 clap =dict(level=-5, pan=-.08,tune=1300,length=.20, hands=4, drive=1.3),
 hat  =dict(level=-13,pan=.26, tune=1.0, length=.045,bright=7600, sizzle=.6, drive=1.0),
 open =dict(level=-12,pan=.26, tune=1.0, length=.42, bright=6600, sizzle=.8, drive=1.0),
 pedal=dict(level=-15,pan=.26, tune=.94, length=.07, bright=6000, sizzle=.5, drive=1.0),
 tom  =dict(level=-3, pan=0,   tune=1.0, length=.34, punch=.55, stick=.4, drive=1.4),
 crash=dict(level=-8, pan=-.36,tune=1.0, length=1.9, bright=3300, sizzle=.9, drive=1.1),
 china=dict(level=-9, pan=.42, tune=.82, length=1.1, bright=2300, sizzle=1.2, drive=2.2),
 ride =dict(level=-13,pan=.34, tune=1.12,length=1.2, bright=4600, sizzle=.35, ping=.7, drive=1.0),
 metal=dict(level=-9, pan=-.2, tune=410, length=.35, drive=2.2),
 shake=dict(level=-15,pan=-.3, tune=1.0, length=.07, bright=6800, drive=1.0),
 bus  =dict(squeeze=.5, drive=.35, room=.10, loose=1.0, crunch=0, bits=10, rate=16000))       # the whole kit: squeeze = parallel compression, loose = how much each hit differs,
                                                                # crunch = a wrecked copy mixed in, 0 to 1.5: hard clipped, then through an old sampler (bits, rate: lower = dirtier)
# ---- General MIDI notes: which drum, and for toms how high ----
NOTES={35:'kick',36:'kick',37:'rim',38:'snare',39:'clap',40:'snare',42:'hat',44:'pedal',46:'open',49:'crash',57:'crash',55:'crash',52:'china',51:'ride',53:'ride',59:'ride',54:'shake',56:'metal',58:'rim',69:'shake',70:'shake',80:'metal',81:'metal',
 41:('tom',74),43:('tom',88),45:('tom',104),47:('tom',128),48:('tom',152),50:('tom',182),60:('tom',300),61:('tom',235),62:('tom',330),63:('tom',310),64:('tom',215),65:('tom',360),66:('tom',260)}
NAME={'kick':36,'snare':38,'rim':37,'clap':39,'hat':42,'pedal':44,'open':46,'crash':49,'china':52,'ride':51,'metal':56,'shake':54,'tom1':50,'tom2':47,'tom3':45,'tom4':43,'floor':41}

def kit(name,folder=None):
    k={d:dict(v) for d,v in DRUMS.items()}; own=[p for p in((Path(folder)/f'{name}.txt') if folder else None,H/'kits'/f'{name}.txt') if p and p.exists()]; assert own,f"No kit called {name}. There is: {', '.join(p.stem for p in sorted((H/'kits').glob('*.txt')))}"
    for line in own[0].read_text().splitlines():
        w=line.split('#')[0].split()
        if w: d,s=w[0].split('.'); assert d in k and s in k[d],f'{own[0].name}: no setting called {w[0]}'; k[d][s]=float(w[1])
    return k
bp=lambda x,a,b,n=2:sosfilt(butter(n,[a,min(b,R*.49)],'band',fs=R,output='sos'),x); hp=lambda x,f,n=2:sosfilt(butter(n,f,'high',fs=R,output='sos'),x); lp=lambda x,f,n=2:sosfilt(butter(n,f,fs=R,output='sos'),x)
def drive(x,g):
    """Soft clipping at four times the rate, so it adds weight and not fizz."""
    if g<=1: return x
    p=np.abs(x).max()+1e-9; return resample_poly(np.tanh(resample_poly(x/p,4,1)*g*1.4)/np.tanh(g*1.4),1,4)[:len(x)]*p
def crunch(x,bits,rate):
    """The kit through a clipped preamp and an old sampler. Matched to the level of what went in; the low end is left out so the kick keeps its weight."""
    y=np.empty_like(x); r=lambda v:np.sqrt((v**2).mean())+1e-9; step=R/rate; hold=(np.floor(np.arange(len(x))/step)*step).astype(int)
    for c in range(x.shape[1]):
        u=hp(x[:,c],170); u=u+1.1*bp(u,900,3800,1); u=resample_poly(u/r(u),4,1).astype(np.float32); u=np.clip(u*2.6+.25,-1,.82)-.25*(np.abs(u)>.02); u=resample_poly(u,1,4)[:len(x)]
        q=2.**(bits-1); u=np.round(u*q)/q; u=.45*u+.55*u[hold]; u=lp(hp(u,190),9500); e=np.abs(x[:,c]); y[:,c]=u*r(hp(x[:,c],170))/r(u)
    return y
def metal(t,f,g,bright,n):
    """Six clashing square waves, the old drum machine way of making a cymbal, plus noise."""
    s=sum(np.sign(np.sin(2*np.pi*q*f*t+g.uniform(0,6))) for q in(205.3,304.4,369.6,522.7,540.,800.)); s=hp(s,bright*.75,3); return s/np.abs(s).max()*.8+hp(g.standard_normal(n),bright,2)*.16

def hit(d,p,vel,seed,hz=None):
    """One drum, once. The harder it is hit, the brighter it gets."""
    g=np.random.default_rng(seed); v=vel/127; L=p['length']; n=int((L*3.2+.05)*R); t=np.arange(n)/R; j=1+.012*g.normal(); br=.55+.6*v; fall=lambda s:np.exp(-t/s)
    if d=='kick':
        f=p['tune']*j+(p['punch']-p['tune'])*np.exp(-t/p['drop'])+900*np.exp(-t/.0016); y=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-(t/L)**1.5); y=drive(y,p['drive']); c=bp(g.standard_normal(n),p['click_hz']*.6,p['click_hz']*1.7)*np.exp(-t/.0035); y=y+p['click']*br*c/np.abs(c).max()+p['beater']*br*np.sin(2*np.pi*330*t)*np.exp(-t/.006)
    elif d=='snare':
        f=p['tune']*j; b=(np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t/.007)))/R)+.55*np.sin(2*np.pi*np.cumsum(f*1.72*(1+.5*np.exp(-t/.006)))/R)+.25*np.sin(2*np.pi*f*2.41*t))*fall(.055*(1+p['body']*.5)); w=hp(g.standard_normal(n),1500,2); w=w*.5+bp(w,p['wire_hz']*.55,p['wire_hz']*1.5)*1.1; w=w/np.abs(w).max()*(fall(L*.42)*.75+fall(.018)*p['snap']); k=bp(g.standard_normal(n),1800,6500)*np.exp(-t/.0022); y=p['body']*b+p['wires']*br*w*1.35+p['crack']*br*k/np.abs(k).max(); y=drive(y,p['drive'])
    elif d=='rim': y=drive((np.sin(2*np.pi*p['tune']*j*t)+.7*np.sin(2*np.pi*p['tune']*2.03*t))*fall(L*.35)+.5*bp(g.standard_normal(n),2000,8000)*np.exp(-t/.002),p['drive'])
    elif d=='clap': y=bp(g.standard_normal(n),p['tune']*.62,p['tune']*2.4)*(sum(np.where(t>=q*.0105,np.exp(-np.maximum(0,t-q*.0105)/.0045),0) for q in range(int(p['hands'])))+.8*np.where(t>.03,np.exp(-np.maximum(0,t-.03)/(L*.4)),0)); y=drive(y/np.abs(y).max(),p['drive'])
    elif d in('hat','open','pedal'): y=metal(t,p['tune']*j,g,p['bright']*(.85+.2*v),n)*fall(L*(.7+.4*v)*.55)+p['sizzle']*.35*hp(g.standard_normal(n),9000)*fall(L*.4); y=drive(y,p['drive'])
    elif d=='tom':
        f=(hz or 110)*p['tune']*j; y=np.sin(2*np.pi*np.cumsum(f*(1+p['punch']*np.exp(-t/.035)))/R)*np.exp(-(t/L)**1.2)+.3*np.sin(2*np.pi*np.cumsum(f*1.59*(1+p['punch']*np.exp(-t/.03)))/R)*fall(L*.3)+p['stick']*br*bp(g.standard_normal(n),900,5200)*np.exp(-t/.005); y=drive(y,p['drive'])
    elif d in('crash','china','ride'):
        y=metal(t,p['tune']*j*1.31,g,p['bright'],n)*.7; w=hp(g.standard_normal(n),p['bright']*1.1,2); y=y*fall(L*.30)+p['sizzle']*.42*w*(fall(L*.42)*.8+fall(.05)*.8); y=y*(1-np.exp(-t/.0008))
        if d=='ride': y=y*.6+p['ping']*(np.sin(2*np.pi*3120*j*t)+.6*np.sin(2*np.pi*4480*j*t))*fall(.16)
        if d=='china': y=drive(y*(1+.3*np.sin(2*np.pi*31*t)*fall(.3)),p['drive']*1.4)
        else: y=drive(y,p['drive'])
    elif d=='metal': y=drive(sum(a*np.sin(2*np.pi*p['tune']*j*q*t+q) for q,a in((1,.8),(1.48,.7),(2.31,.5),(3.67,.4),(5.12,.25)))*fall(L*.4)+.4*bp(g.standard_normal(n),1500,7000)*np.exp(-t/.004),p['drive'])
    else: y=hp(g.standard_normal(n),p['bright'],2)*np.minimum(1,t/.012)*fall(L*.6)
    k=min(n,int(.01*R)); y[-k:]*=np.linspace(1,0,k); return (y/np.abs(y).max()*v**1.35*db(p['level'])).astype(np.float32)

def play(notes,seconds,name='metal',folder=None,lap=None):
    """notes = (start, length, midi note, velocity). Gives back the whole kit in stereo, and the kick alone. lap = every lap gets exactly the same hits, so a loop joins."""
    K=kit(name,folder); N=int(seconds*R); out=np.zeros((N+4*R,2),np.float32); low=np.zeros(N+4*R,np.float32); send=np.zeros(N+4*R,np.float32); mem={}; ringing=None; loose=K['bus']['loose']
    for t,_,note,vel in sorted(notes):
        d=NOTES.get(note) or min(NOTES,key=lambda q:abs(q-note)); d=NOTES[d] if isinstance(d,int) else d; d,hz=d if isinstance(d,tuple) else (d,None); beat=t%lap if lap else t; r=zlib.crc32(f'{note}{beat:.3f}'.encode()); var=r%5; g=np.random.default_rng(r)
        v=int(np.clip(round((vel*(1+loose*.05*g.normal()))/4)*4,8,127)); key=(note,v,var)
        if key not in mem: mem[key]=hit(d,K[d],v,note*100+var,hz)
        y=mem[key]; i=max(0,int(round((t+loose*.0016*g.normal())*R))); 
        if i>=N: continue
        if ringing and d in('hat','open','pedal') and ringing[0]<i<ringing[0]+len(ringing[1]):                      # closing the hat stops the open one
            a,q,pl,pr=ringing; z=q[i-a:].copy(); f=min(len(z),480); z[:f]*=np.linspace(0,1,f); out[i:i+len(z),0]-=z*pl; out[i:i+len(z),1]-=z*pr; ringing=None
        p=K[d]['pan']+(0 if d!='tom' else np.interp(hz,[70,190],[.45,-.35])); l,r_=np.sqrt(.5*(1-p))*1.414,np.sqrt(.5*(1+p))*1.414; y=y[:len(out)-i]; out[i:i+len(y),0]+=y*l; out[i:i+len(y),1]+=y*r_
        if d=='open': ringing=(i,y,l,r_)
        if d=='kick': low[i:i+len(y)]+=y
        else: send[i:i+len(y)]+=y*(1 if d in('snare','clap','tom','rim') else .25)
    b=K['bus']
    if b['room']:                                           # a short, hard, tiled room
        g=np.random.default_rng(5); n=int(.38*R); tt=np.arange(n)/R; w=[]
        from scipy.signal import fftconvolve
        for _ in range(2): h=lp(hp(g.standard_normal(n),260),7200)*np.exp(-tt/.085); h[:int(.006*R)]=0; w.append(fftconvolve(send,h/np.sqrt((h**2).sum()))[:len(send)])
        out+=np.stack(w,1).astype(np.float32)*b['room']*2.2
    if b['squeeze']:                                        # crushed copy underneath: the hits stay, the space between them comes up
        m=np.abs(out).max(1); e=np.zeros(len(m)//48+1); x=0
        for i in range(len(e)-1): q=m[i*48:i*48+48].max(); x=max(q,x*.988); e[i]=x
        e=np.interp(np.arange(len(m)),np.arange(len(e))*48,e); gsq=1/np.maximum(e,.05)**.72; out=out+out*gsq[:,None].astype(np.float32)*b['squeeze']*.30
    if b['crunch']: out=out+crunch(out,b['bits'],b['rate'])*np.float32(b['crunch'])
    if b['drive']: pk=np.abs(out).max()+1e-9; k=1+2.2*b['drive']; out=(np.tanh(out/pk*k)/np.tanh(k)*pk).astype(np.float32)
    return out[:N],low[:N]

def pattern(f):
    """Reads a step pattern: notes for one lap, its length, and the kit."""
    s={'tempo':120.,'steps':4.,'swing':0.,'kit':'metal'}; rows={}
    for line in Path(f).read_text().splitlines():
        w=line.split('#')[0].split()
        if not w: continue
        if w[0] in s: s[w[0]]=w[1] if w[0]=='kit' else float(w[1])
        else: assert w[0] in NAME,f"no drum called {w[0]}. There is: {', '.join(NAME)}"; rows[w[0]]=rows.get(w[0],'')+''.join(w[1:]).replace('|','')
    st=60/s['tempo']/s['steps']; n=max(map(len,rows.values())); notes=[(i*st+(s['swing']*st*.5 if i%2 else 0),st*.9,NAME[d],{'x':96,'X':124,'o':58}[c]) for d,r in rows.items() for i in range(n) if (c:=r[i%len(r)])!='.']; return sorted(notes),n*st,s
def save(f,y): from scipy.io import wavfile; wavfile.write(f,R,(np.clip(y/max(1,np.abs(y).max()/.95),-1,1)*32767).astype(np.int16)); print('wrote',f)
def main(a):
    mid=a.pop(a.index('--mid')+1) if '--mid' in a else None; a=[x for x in a if x!='--mid']
    if not a: print(__doc__); return
    if a[0]=='kits': [print(p.stem,'-',p.read_text().splitlines()[0].lstrip('# ')) for p in sorted((H/'kits').glob('*.txt'))]
    elif a[0]=='play': n=[(i*.55,.2,NAME[d],108) for i,d in enumerate(NAME)]; save(a[2] if len(a)>2 else f'{a[1]}.wav',play(n,len(n)*.55+1.5,a[1])[0])
    elif a[0]=='beat':
        n,lap,s=pattern(a[1]); save(a[2] if len(a)>2 else Path(a[1]).with_suffix('.wav'),play([(t+k*lap,d,m,v) for k in range(4) for t,d,m,v in n],lap*4+1,s['kit'],Path(a[1]).parent,lap)[0])
        if mid:
            import mido; m=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=int(60e6/s['tempo']))); ev=sorted([(t,1,k,v) for t,_,k,v in n]+[(t+d,0,k,0) for t,d,k,_ in n]); last=0
            for t,on,k,v in ev: q=round(t*s['tempo']/60*480); tr.append(mido.Message('note_on' if on else 'note_off',channel=9,note=k,velocity=v,time=q-last)); last=q
            m.save(mid); print('wrote',mid)
    else: print(__doc__); sys.exit(2)
if __name__=='__main__': main(sys.argv[1:])
