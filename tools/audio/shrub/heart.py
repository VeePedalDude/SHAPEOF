"""The heartbeat, made from pure math: no samples, nothing to license. Writes stems/heart.npy.
Each thump is a sine that falls in pitch, plus a tiny tick of noise on the front.
Tweak: start/end = pitch in Hz, fall = how fast it drops, hold/fade = length in seconds, tick = click level."""
import numpy as np
R=48000; BEAT=.75; SECOND=.191; LAPS=292.32
LUB=dict(level=0.03704,start=142.3,mid=93.96,end=39.6,fall=0.003411,fall2=0.03974,hold=0.03154,fade=0.01353,tick=0.8066,seed=1)
DUB=dict(level=0.02365,start=484.4,mid=97.42,end=37.79,fall=0.001019,fall2=0.03651,hold=0.04687,fade=0.01292,tick=0.7834,seed=2)
def thump(level,start,mid,end,fall,fall2,hold,fade,tick,seed):
    t=np.arange(int(.18*R))/R
    f=end+(mid-end)*np.exp(-t/fall2)+(start-mid)*np.exp(-t/fall)
    body=np.sin(2*np.pi*np.cumsum(f)/R)*(1-np.exp(-t/.0006))
    body*=np.where(t<hold,1,np.exp(-(np.maximum(t-hold,0)/fade)**1.25))
    n=np.random.default_rng(seed).standard_normal(len(t)); k=np.hanning(24)*np.cos(2*np.pi*2900*np.arange(-12,12)/R)   # noise around 2.9 kHz
    n=np.convolve(n,k,'same')*np.exp(-t/.0014)*(1-np.exp(-t/.0002)); click=n/np.abs(n).max()
    y=level*(body+tick*click); k=int(.03*R); y[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2
    return y
if __name__=='__main__':
    y=np.zeros(int(LAPS*R)); a,b=thump(**LUB),thump(**DUB)
    for i in range(int(LAPS/BEAT)):
        for s,at in((a,i*BEAT),(b,i*BEAT+SECOND)):
            j=round(at*R); e=min(len(y),j+len(s)); y[j:e]+=s[:e-j]
    np.save('stems/heart.npy',np.stack([y,y],1).astype(np.float32))
