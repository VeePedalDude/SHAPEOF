# SHRUB recordings (152s at 44.1k) -> two laps at 48k, tails laid over the next lap, plus guitar-level mono feeds for the pedals
import numpy as np
from fractions import Fraction
from scipy.signal import resample_poly
from scipy.io import wavfile
R=48000; N=144*R; T=int(2.03*N); mono={}
for n in ('strings','glass','counterpoint','low','musicbox','ekg'):
    raw=np.fromfile(f'/tmp/full_{n}.raw','<i2').reshape(-1,2).astype(np.float32)/32768
    raw=raw[len(raw)-int(152.2*44100)+int(.2*44100)-2205:]                     # the first note starts 50 ms before the nominal start...
    f=Fraction(160/147/1.0003998).limit_denominator(3000); x=resample_poly(raw,f.numerator,f.denominator,axis=0); x=x[:int(151.5*R)]   # ...and the synth's clock runs 0.04% fast
    y=np.zeros((T+len(x),2),np.float32)
    x[-R//2:]*=np.linspace(1,0,R//2)[:,None]
    for k in range(3): 
        if k*N<T: y[k*N:k*N+len(x)]+=x
    y=y[:T]; np.save(f'stems/{n}.npy',y); m=y.mean(1); mono[n]=m/np.abs(m).max(); wavfile.write(f'stems/{n}.wav',R,(mono[n]*.35).astype(np.float32)); print(n,'rms',np.sqrt((y**2).mean()).round(4),'peak',np.abs(y).max().round(2),'width',round(1-np.corrcoef(y[:,0],y[:,1])[0,1],2))
# the heartbeat comes from heart.py
for o,a in (('boxes',('counterpoint','musicbox')),('fed',('strings','glass'))):
    m=mono[a[0]]*.7+mono[a[1]]*.7; wavfile.write(f'stems/{o}.wav',R,(m/np.abs(m).max()*.35).astype(np.float32))
