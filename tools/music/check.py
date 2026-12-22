"""Measures a finished track, and cuts old/new comparisons."""
import subprocess; import numpy as np; from pathlib import Path; from scipy.signal import butter, sosfilt; from finish import lufs, R
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ar',str(R),'-ac','2','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(float)
def check(files):
    dB=lambda p:10*np.log10(p+1e-12)
    for f in files:
        x=load(f); m=x.mean(1); q=np.abs(np.fft.rfft(m))**2; h=np.fft.rfftfreq(len(m),1/R); K=q[(h>300)&(h<3000)].sum(); b=lambda a,c:dB(q[(h>=a)&(h<c)].sum()/K); ph=sosfilt(butter(4,[350,9000],'band',fs=R,output='sos'),m); s=x.std(axis=0)
        print(f"{Path(f).name}: {len(x)/R:.1f} s, loudness {lufs(x):.1f} LUFS, peak {20*np.log10(np.abs(x).max()):.1f} dB, width {1-np.corrcoef(x.T)[0,1] if s.min()>1e-9 else 0:.2f}, a phone keeps {dB((ph**2).mean()/(m**2).mean()):.1f} dB")
        print('  against the mids: '+', '.join(f'{n} {b(a,c):.1f}' for n,a,c in(('rumble 25-40',25,40),('car bass 40-90',40,90),('upper bass 90-140',90,140),('low mids 140-300',140,300),('top 5k-12k',5000,12000)))+' dB')
        print(f"  end into start: step {np.abs(x[0]-x[-1]).max():.4f}, ordinary step {np.quantile(np.abs(np.diff(x,axis=0)),.999):.4f} (only means something for a loop, and in the WAV)")
def compare(old,new,at,out):
    a,b=load(old),load(new); n=16*R; at=min(len(a),len(b))/R*.3 if at is None else at; i=int(max(0,min(at*R,min(len(a),len(b))-n))); g=10**((lufs(a)-lufs(b))/20); f=np.linspace(0,1,R//4)[:,None]; y=[]
    for z in(a[i:i+n].copy(),b[i:i+n]*g): z[:R//4]*=f; z[-R//4:]*=f[::-1]; y+=[z,np.zeros((R,2))]
    y=np.vstack(y); y*=min(1,.95/np.abs(y).max()); out.mkdir(parents=True,exist_ok=True); o=out/'Old then new.mp3'; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a','256k',o],input=y.astype(np.float32).tobytes(),check=True); print(f'wrote {o}: old at 0:00, new at 0:17, both from {i/R:.0f} s into the track')
