"""SHRUB recordings from record_opening.py -> KC's Daisy pedals -> looping music for the three opening screens."""
import numpy as np, subprocess, sys
from fractions import Fraction
from concurrent.futures import ThreadPoolExecutor as T
from scipy.signal import resample_poly, butter, sosfiltfilt
from scipy.io import wavfile
R=48000; BIN='/home/claude/audio/bin/'; CTL='/home/claude/shapeof/tools/audio/'; W='/home/claude/audio/opening/'; OUT='/home/claude/shapeof/game/title/opening/'
LAP={'authorization':96.,'selection':48.,'room':76.8,'keypad':160/3}
# part: (pedal, settings, dry level, wet level, low cut on the wet)
PARTS={'authorization':{'strings':('Tesseract','tesseract',-31,-25.5,120),'counterpoint':('GhostDoppler','doppler',-29,-28,150),'musicbox':('PS1VoidReverb','ps1',-41,-38,200),'low':('Menger','menger',-28,-30,45)}}
PARTS['selection']=PARTS['authorization']
PARTS['room']={'pizz':('PS1VoidReverb','ps1',-28,-32,160),'counterpoint':('GhostDoppler','doppler',-27.5,-28.5,150),'glass':('Tesseract','tesseract',-35,-32,200),'low':('Menger','menger',-28,-31,45)}
PARTS['keypad']={'pizz':('PS1VoidReverb','ps1',-27,-33,160),'musicbox':('GhostDoppler','doppler',-31,-32,200),'glass':('Tesseract','tesseract',-33,-31,200),'low':('Menger','menger',-27,-30,45)}
f=Fraction(160/147/1.0003998).limit_denominator(3000)
def laps(s,p):
    N=round(LAP[s]*R); raw=np.fromfile(f'/tmp/op_{s}_{p}.raw','<i2').reshape(-1,2).astype(np.float32)/32768; raw=raw[len(raw)-int((LAP[s]+7)*44100)-2205:]
    x=resample_poly(raw,f.numerator,f.denominator,axis=0); x=x[:N+int(6.5*R)]; x[-R//2:]*=np.linspace(1,0,R//2)[:,None]; y=np.zeros((2*N+R//4,2),np.float32)
    for k in range(2): n=min(len(x),len(y)-k*N); y[k*N:k*N+n]+=x[:n]
    return y,N
def wet(a):
    s,p,pedal,ctl,ear=a; o=f'{W}{s}_{p}_{ear}.wav'; r=subprocess.run(['/home/claude/veepedaldude/EARTHLING-/daisyrig','run',BIN+pedal,f'{W}{s}_{p}.wav',o,'--ctl',f'{CTL}{ctl}{ear}.ctl'],capture_output=True,text=True); assert r.returncode==0,r.stderr[-300:]
at=lambda z,db:z*10**(db/20)/max(1e-9,z.std())
def loop(y,N,X=int(1.5*R)):                 # second lap; its last 1.5s melts into the moment before that lap began
    if y.ndim==1: y=np.stack([y,y],1)
    z=y[N:2*N].astype(float).copy(); k=np.sin(np.linspace(0,np.pi/2,X))[:,None]**2; z[-X:]=z[-X:]*(1-k)+y[N-X:N]*k; return z
for s in sys.argv[1:] or LAP:
    dry={}
    for p in PARTS[s]: dry[p],N=laps(s,p); m=dry[p].mean(1); wavfile.write(f'{W}{s}_{p}.wav',R,(m/np.abs(m).max()*.35).astype(np.float32))
    with T(2) as P: list(P.map(wet,[(s,p,v[0],v[1],e) for p,v in PARTS[s].items() for e in 'LR']))
    m=0
    for p,(_,_,d,w,cut) in PARTS[s].items():
        z=np.stack([loop(wavfile.read(f'{W}{s}_{p}_{e}.wav')[1],N)[:,0] for e in 'LR'],1); z=sosfiltfilt(butter(2,cut,'high',fs=R,output='sos'),np.vstack([z,z,z]),axis=0)[N:2*N]; m=m+at(loop(dry[p],N),d)+at(z,w)
    g=10**(-20/20)/m.std(); m=np.tanh(m*g/.9)*.9; m*=min(1,.9/np.abs(m).max()); np.save(f'{W}{s}.npy',m.astype(np.float32))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a','112k',OUT+s+'.mp3'],input=np.vstack([m[-R:],m,m[:R]]).astype(np.float32).tobytes(),check=True)
    q=[round(20*np.log10(m[int(i*N/12):int((i+1)*N/12)].std()),1) for i in range(12)]; st=np.abs(np.diff(m,axis=0)).max(1)
    print(s,'secs',len(m)/R,'level',round(20*np.log10(m.std()),1),'peak',round(np.abs(m).max(),2),'width',round(1-np.corrcoef(m.T)[0,1],2),'levels',q,'loop step',round(np.abs(m[0]-m[-1]).max(),4),'normal 99.9%',round(np.quantile(st,.999),4),'nan',np.isnan(m).any(),flush=True)
