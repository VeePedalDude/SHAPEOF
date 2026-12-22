from rec import rec; from patches import PATCH; import numpy as np, sys
from PIL import Image; from concurrent.futures import ThreadPoolExecutor as T
from scipy.io import wavfile
N={'strings':[50,57,65,76],'glass':[74],'counterpoint':[65],'low':[38],'musicbox':[80],'ekg':[81]}
def seq(p,t=5200,step=110):
    k=[]
    for c in p.split():
        if c[0] in 'em': k.append(f'{t}:{c}'); t+=step if c[0]=='e' else 12
        else: k+=[f'{t}:{c}',f'{t+50}:{c}^']; t+=step
    return k,t
def one(n):
    k,t=seq(PATCH[n]); t0=t+500; k+=[f'{t0}:m90{x:02X}48' for x in N[n]]+[f'{t0+2500}:m80{x:02X}00' for x in N[n]]
    k1,t1=seq(PATCH[n]+' HOME'); x,_=rec(k+[f'{t+200}:EDIT',f'{t+260}:EDIT^'],t0+4500,f'/tmp/au_{n}.raw',f'/tmp/v/au_{n}.ppm'); x=x[-int(4.5*44100):]; wavfile.write(f'au_{n}.wav',44100,x.astype(np.int16)); return n,x
if __name__=='__main__':
    names=sys.argv[1:] or list(N)
    with T(2) as p: R=list(p.map(one,names))
    for n,x in R:
        y=x.mean(1); e=[round(y[int(i*.4*44100):int((i+1)*.4*44100)].std()) for i in range(11)]; F=np.abs(np.fft.rfft(y[13000:110000]*np.hanning(97000))); f=np.fft.rfftfreq(97000,1/44100)
        print(f'{n:13} level by 0.4s {e} centre {round((f*F**2).sum()/((F**2).sum()+1))}Hz strongest {round(f[F.argmax()])}Hz max {abs(x).max():.0f}')
    P=[Image.open(f'/tmp/v/au_{n}.ppm').crop((370,40,850,520)).resize((360,360)) for n,_ in R]; o=Image.new('RGB',(364*len(P),360)); [o.paste(q,(i*364,0)) for i,q in enumerate(P)]; o.save('/tmp/v/panel.png')
