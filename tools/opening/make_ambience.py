#!/usr/bin/env python3
"""The sound of the ward itself: lamps, air, water, floors, doors, and whoever is in the next room. All made here from tones and noise.
Writes game/title/opening/ambience.wav and ambience.json (where each sound starts and how long it is). Run from the repo root."""
import json; import numpy as np
from scipy.io import wavfile; from scipy.signal import butter, sosfilt
R=24000; O='game/title/opening/'; rng=np.random.default_rng(77); T=lambda d:np.arange(int(R*d))/R; N=lambda d:rng.normal(0,1,int(R*d))
band=lambda y,lo,hi,o=2:sosfilt(butter(o,[lo,hi],'band',fs=R,output='sos'),y); low=lambda y,f,o=2:sosfilt(butter(o,f,fs=R,output='sos'),y); high=lambda y,f,o=2:sosfilt(butter(o,f,'high',fs=R,output='sos'),y)
S=lambda f,t,p=0:np.sin(2*np.pi*f*t+p); ring=lambda t,fs,ds,am:sum(a*S(f,t,f)*np.exp(-t*d) for f,d,a in zip(fs,ds,am))
def at(L,parts):                                     # lays short sounds along a longer one
    y=np.zeros(int(R*L))
    for s,p in parts: i=int(s*R); n=min(len(p),len(y)-i); y[i:i+n]+=p[:n]
    return y
def loop(y,x): n=int(R*x); k=np.linspace(0,1,n); y=y.copy(); y[:n]=y[:n]*np.sqrt(k)+y[-n:]*np.sqrt(1-k); return y[:-n]          # the end melts into the start
out={}
t=T(2); out['hum']=sum(a*S(120*k,t,k*k) for k,a in zip((1,2,3,4,5,6,8,10,13),(.5,1,.25,.55,.12,.3,.18,.10,.06)))+.35*band(np.tile(N(.5),4),2500,7000)*np.abs(S(60,t))**6
v=low(N(9),190)*3+band(N(9),300,520)*.16; q=T(9); v*=.75+.25*S(1/3,q)*S(.11,q); out['vent']=loop(v+.05*S(57,q)*(1+.4*S(.4,q)),1)
t=T(.11); out['tile']=high(N(.11),1800)*np.exp(-t*95)*.5+ring(t,(870,1730,2950),(60,75,90),(.5,.25,.15))+S(140,t)*np.exp(-t*55)*.5
t=T(.14); out['soft']=low(N(.14),420)*np.exp(-t*34)*3+S(78,t)*np.exp(-t*30)*.5
t=T(.16); out['grit']=band(N(.16)*(rng.random(len(t))>.86),1200,6500)*np.exp(-t*18)*1.6+low(N(.16),700)*np.exp(-t*40)*1.4
t=T(.2); out['wet']=low(N(.2),1500)*np.exp(-t*24)*(.5+.5*S(38,t)**2)*1.6+np.sin(2*np.pi*(260*t+900*t*t))*np.exp(-t*26)*.35
t=T(.35); out['tink']=ring(t,(3150,4720,6310,2210),(24,32,40,18),(.5,.35,.2,.2))+high(N(.35),3000)*np.exp(-t*220)*.6
t=T(.8); g=np.where(((t<.07)|((t>.17)&(t<.25))|(t>.36)),1.,0.)*np.where(t>.36,np.exp(-(t-.36)*6),1); out['strike']=(S(120,t)+.7*S(240,t,1)+.5*S(360,t,2)+.3*S(720,t))*low(g,300,1)*.5+at(.8,[(s,ring(T(.2),(2900,4400,5900),(38,46,60),(.5,.3,.2))) for s in(0,.17,.36)])
def drop(f,d): t=T(d); return np.sin(2*np.pi*(f*t+f*3.2*t*t))*np.exp(-t*30)*(1-np.exp(-t*900))
out['drip']=at(.42,[(0,drop(1150,.2)),(.05,drop(1900,.12)*.35),(.13,drop(1500,.14)*.18)]); out['drip2']=at(.42,[(0,drop(820,.24)),(.07,drop(1350,.14)*.4)]); t=T(.05); out['iv']=drop(2300,.05)*np.exp(-t*40)
t=T(2.4); out['door_far']=low(N(2.4),230)*np.exp(-t*13)*5+ring(t,(71,96,143,221,309),(3.6,3,3.4,4.6,6),(.8,.9,.6,.35,.15))+at(2.4,[(.16,low(N(.4),300)*np.exp(-T(.4)*18)*2)])
t=T(1.5); st=np.clip(S(7.3,t)+S(11.7,t)*.6,0,1); out['drag']=low(band(N(1.5),180,1500)*(.15+st)+S(190,t+.002*S(9,t))*st*.25,1300)*np.sin(np.pi*t/1.5)**.5
k=lambda a:(low(N(.18),620)*np.exp(-T(.18)*42)*3+S(118,T(.18))*np.exp(-T(.18)*34))*a; out['knock']=at(1.1,[(0,k(1)),(.27,k(.8)),(.62,k(1.1))])
p=lambda a:low(N(.22),520)*np.sin(np.pi*np.minimum(1,T(.22)/.2))*a*2; out['pace']=at(2.2,[(0,p(.5)),(.46,p(.8)),(.95,p(1)),(1.42,p(.9)),(1.95,p(.6))])
t=T(3.1); e=np.where(t<1.3,np.sin(np.pi*np.clip(t/1.3,0,1))**1.5*.6,np.sin(np.pi*np.clip((t-1.5)/1.6,0,1))**1.2); out['breath']=(band(N(3.1),420,1500)+.5*band(N(3.1),1900,3000)*(t<1.3))*e+S(63,t)*e*(.5+.5*S(23,t))*.18
c=lambda a:(ring(T(.12),(410,760,1290,2140),(40,46,58,70),(.6,.5,.35,.2))+band(N(.12),600,4500)*np.exp(-T(.12)*70)*.8)*a; out['rattle']=at(.55,[(0,c(1)),(.07,c(.7)),(.15,c(.95)),(.22,c(.6)),(.31,c(.8)),(.38,c(.3))])
t=T(.7); out['cloth']=band(N(.7),500,3200)*np.sin(np.pi*t/.7)**2*(.6+.4*S(6,t))
t=T(.4); out['bolt']=at(.4,[(0,c(.6)),(.09,low(N(.3),500)*np.exp(-T(.3)*26)*3+ring(T(.3),(160,245,520),(16,20,30),(.7,.5,.3)))])
p=0; buf=[]; cue={}
for n,y in out.items():
    y=np.asarray(y)/np.abs(y).max()*.7
    if n not in('hum','vent'): m=min(len(y)//4,240); y[-m:]*=np.linspace(1,0,m)
    cue[n]=[round(p/R,5),round(len(y)/R,5)]; g=np.zeros(1200) if n not in('hum','vent') else y[:1200]; buf+=[y,g]; p+=len(y)+1200          # loops run on a little past their end
wavfile.write(O+'ambience.wav',R,(np.clip(np.concatenate(buf),-1,1)*32767).astype(np.int16)); json.dump(cue,open(O+'ambience.json','w')); print(len(cue),'sounds',round(p/R,1),'seconds')
