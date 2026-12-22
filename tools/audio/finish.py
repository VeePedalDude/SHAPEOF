"""The last step: makes a mix hold up on a phone speaker and feel bigger on headphones. Settings are in songs.json under "finish".
Each stage can be turned off with 0. Everything repeats exactly once per lap, so the loop stays seamless."""
import numpy as np
from scipy.signal import butter, sosfiltfilt, sosfilt, resample_poly
R=48000; db=lambda v:10**(v/20)
DEFAULT=dict(
 phantom=1.0,   # low notes and heartbeat get overtones a phone can play; the ear fills in the missing low note
 duck=.3,       # everything else steps back this much for an instant on each heartbeat
 body=.28,      # warmth: the low mids, gently overdriven and tucked underneath
 air=.6,        # a little new sparkle above 5 kHz, made from the sound itself
 width=.75,     # sides opened up above 300 Hz; mono listeners lose nothing, because only the left-right difference changes
 glue=.5,       # pulls the three ranges together so quiet parts stay audible at low volume
 loud=-16.0,    # loudness target, LUFS. -16 suits phones; streaming music is about -14
 ceiling=-1.0)  # highest peak, dB
lo=lambda x,f,n=2:sosfiltfilt(butter(n,f,'low',fs=R,output='sos'),x,axis=0)
hi=lambda x,f,n=2:sosfiltfilt(butter(n,f,'high',fs=R,output='sos'),x,axis=0)
band=lambda x,a,b,n=2:sosfiltfilt(butter(n,[a,b],'band',fs=R,output='sos'),x,axis=0)
def follow(x,ms):
    n=max(1,int(ms*R/1000)); k=np.ones(n)/n; return np.sqrt(np.convolve(np.pad(x**2,n,mode='wrap'),k,'same')[n:-n]+1e-12)
def phantom(b,amt,edge=2.6):
    """Overtones of a low part, kept to 220-950 Hz where a phone speaker starts to work, following the part's own loudness."""
    b=lo(hi(b,28),130,3); e=follow(b,14); n=np.clip(b/(e*1.45),-1.2,1.2); k=np.tanh(edge*3*(n+.18))-np.tanh(edge*.54); return band(k,220,950)*e*amt
def beat(h):
    """How hard the heartbeat is hitting, 0 to 1: up at once, gone in about a quarter of a second."""
    e=np.abs(h); n=int(.004*R); e=np.convolve(np.pad(e,n,mode='wrap'),np.ones(n)/n,'same')[n:-n]; g=np.exp(-1/(.09*R)); y=np.empty_like(e); v=0
    for q in range(2):
        for a in range(0,len(e),48): v=max(v*g**48,e[a:a+48].max()); y[a:a+48]=v
    y=np.convolve(np.pad(y,240,mode='wrap'),np.hanning(480)/np.hanning(480).sum(),'same')[240:-240]; return y/max(y.max(),1e-9)
def lufs(x):
    y=sosfilt(np.array([[1.53512485958697,-2.69169618940638,1.19839281085285,1,-1.69065929318241,.73248077421585],[1,-2,1,1,-1.99004745483398,.99007225036621]]),x,axis=0)
    n,h=int(.4*R),int(.1*R); c=np.cumsum(np.vstack([[0,0],y**2]),0); p=((c[n::h][:len(c[:-n:h])]-c[:-n:h])/n).sum(1); L=lambda q:-.691+10*np.log10(q+1e-12); p=p[L(p)>-70]; p=p[L(p)>L(p.mean())-10]; return L(p.mean())
def limit(x,ceil):
    """Looks 3 ms ahead, so peaks are turned down before they arrive. Measured between samples too."""
    pk=np.empty(len(x)); C=4*R; e=256                                                                                                    # in 4-second pieces, to go easy on memory
    for i in range(0,len(x),C): q=x[max(0,i-e):i+C+e]; u=np.abs(resample_poly(q,4,1,axis=0)).max(1).reshape(-1,4).max(1); k0=i-max(0,i-e); pk[i:i+C]=u[k0:k0+min(C,len(x)-i)]
    need=np.minimum(1,ceil/np.maximum(pk,1e-9)); w=int(.003*R)
    from scipy.ndimage import minimum_filter1d; g=minimum_filter1d(need,2*w+1); k=np.hanning(2*w+1); k/=k.sum(); g=np.convolve(np.pad(g,w,mode='edge'),k,'valid'); return x*g[:,None]
def finish(m,opt=None,lows=()):
    """m = the mix. lows = the low parts on their own, at the level they have in the mix."""
    o={**DEFAULT,**(opt or {})}; N=len(m); P=min(N,6*R); x=np.vstack([m[-P:],m,m[:P]]); x=hi(x,24); M,S=x.mean(1),(x[:,0]-x[:,1])/2             # a little of the lap before and after, so filters are already settled
    S=hi(S,110)                                                                                                                             # low notes stay dead centre
    for b,g in lows: b=np.concatenate([b[-P:],b,b[:P]]); M=M+phantom(b,o['phantom']*g)
    if o['body']: b=band(M,190,650); r=b.std()+1e-9; M=M+o['body']*band(np.tanh(b/r*1.6+.25)-np.tanh(.25),200,1600)*r*.6
    if o['width']:                                                                                                                          # two different smears of the middle, subtracted: width without echo
        d=np.zeros_like(M); u=band(M,320,9000)
        for ms,g in((7.3,.5),(11.9,-.42),(17.1,.33),(23.3,-.26)): d+=np.roll(u,int(ms*R/1000))*g
        S=S*(1+.35*o['width'])+d*.42*o['width']
    if o['air']: h=hi(M,2600); r=h.std()+1e-9; a=hi(np.abs(h)/r+np.tanh(h/r*2),5200)*r*.35*o['air']; M=M+a; S=S+np.roll(a,31)*.5
    x=np.stack([M+S,M-S],1)
    if o['glue']:
        a,c=lo(x,190).astype(np.float32),hi(x,2200).astype(np.float32); y=np.zeros_like(x); b=(x-a-c).astype(np.float32); del x
        for q,t,ratio in((a,30,1.5),(b,20,1.6),(c,12,1.5)): e=follow(q.mean(1)*.7+np.abs(q).max(1)*.3,t*4); ref=np.sqrt((e**2).mean()); y+=q*(((e/ref)+.18)**(-(1-1/ratio)*o['glue']))[:,None]
        x=y
    for _ in range(3): x=x*db(o['loud']-lufs(x[P:P+N])); x=limit(x,db(o['ceiling']))
    return x[P:P+N]
