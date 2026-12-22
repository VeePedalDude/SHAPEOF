import numpy as np, subprocess
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt
R=48000; N=144*R; X=int(1.5*R)
def loop(y):                       # second lap, its last 1.5s melted into the moment before that lap began
    if y.ndim==1: y=np.stack([y,y],1)
    z=y[N:2*N].astype(np.float64).copy(); k=np.sin(np.linspace(0,np.pi/2,X))[:,None]**2; z[-X:]=z[-X:]*(1-k)+y[N-X:N]*k; return z
dry=lambda n:loop(np.load(f'stems/{n}.npy')); wet=lambda n:np.stack([loop(wavfile.read(f'wet/{n}_{s}.wav')[1])[:,0] for s in 'LR'],1)
def at(z,db): return z*10**(db/20)/z.std()
hp=lambda z,f:sosfiltfilt(butter(2,f,'high',fs=R,output='sos'),z,axis=0)
swell=(np.sin(np.pi*np.arange(N)/N)**2)[:,None]
parts={'heart':at(dry('heart'),-23.5),'low':at(dry('low'),-28)+at(hp(wet('low'),45),-30),'strings':at(dry('strings'),-31)+at(hp(wet('strings'),120),-25.5),
 'glass':at(dry('glass'),-28)+at(hp(wet('glass'),150),-27.5),'boxes':at(at(dry('counterpoint'),-20)*.8+at(dry('musicbox'),-20),-29)+at(hp(wet('boxes'),200),-30.5),
 'ekg':at(dry('ekg'),-44)+at(hp(wet('ekg'),250),-37),'ghost':at(hp(wet('ghost'),220),-33)*swell}
dryonly=sum([at(dry('heart'),-23.5),at(dry('low'),-24),at(dry('strings'),-26),at(dry('glass'),-26),at(at(dry('counterpoint'),-20)*.8+at(dry('musicbox'),-20),-28),at(dry('ekg'),-40)])
m=sum(parts.values()); g=10**(-20.5/20)/m.std(); m=np.tanh(m*g/.9)*.9; m*=.92/np.abs(m).max()
print('level',round(20*np.log10(m.std()),1),'stereo width',round(1-np.corrcoef(m[:,0],m[:,1])[0,1],2))
b=sosfiltfilt(butter(4,[35,90],'band',fs=R,output='sos'),m.mean(1)); e=np.abs(b); T=np.arange(192)*.75
hit=np.mean([e[int(t*R):int((t+.12)*R)].mean() for t in T]); rest=np.mean([e[int((t+.45)*R):int((t+.6)*R)].mean() for t in T]); print('heartbeat over the bed',round(20*np.log10(hit/rest),1),'dB'); print('jump at loop',abs(m[0]-m[-1]).max().round(4),'typical step',np.abs(np.diff(m[:,0])).mean().round(4))
np.save('mix.npy',m.astype(np.float32))
enc=lambda z,o,b='160k':subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a',b,o],input=z.astype(np.float32).tobytes(),check=True)
enc(m,'Shape_Intro_SHRUB_and_Pedals.mp3'); enc(np.vstack([m[-R:],m,m[:R]]),'title_shrub.mp3','128k')
reel=[]; F=int(.15*R); gap=np.zeros((int(.5*R),2))
def seg(z,t,d=8): z=z[int(t*R):int((t+d)*R)].copy(); z*=.13/z.std(); z=np.tanh(z); r=np.linspace(0,1,F)[:,None]; z[:F]*=r; z[-F:]*=r[::-1]; return z
for a,w,t in(('strings','strings',30),('glass','glass',30),('low','low',30),('counterpoint','boxes',48),('ekg','ekg',30)): reel+=[seg(dry(a),t),gap,seg(wet(w),t),gap,gap]
reel+=[seg(wet('ghost'),70,12)]; enc(np.vstack(reel),'SHRUB_Parts_One_by_One.mp3')

q=dryonly*10**(-20.5/20)/dryonly.std(); q=np.tanh(q/.9)*.9; q*=.92/np.abs(q).max(); enc(q,'Shape_Intro_SHRUB_only.mp3')
