import numpy as np,subprocess,os
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,resample,fftconvolve
SR=32000;rng=np.random.default_rng(4);E='raw/esc/';K='raw/sfx/package/audio/'
def ld(f):
    r,x=wavfile.read(f);x=x.astype(float);x=x if x.ndim==1 else x.mean(1);x/=max(1,abs(x).max());return resample(x,int(len(x)*SR/r))
def bp(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo,'hp',fs=SR,output='sos'),x)
    if hi:x=sosfilt(butter(o,hi,'lp',fs=SR,output='sos'),x)
    return x
def pit(x,k): return resample(x,int(len(x)/k))
def nm(x,p=.85): return x/max(1e-9,abs(x).max())*p
def fade(x,a=.005,b=.03):
    x=x.copy();n=int(a*SR);m=int(b*SR);x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m);return x
def loop(x,c=.6):
    n=int(c*SR);t=np.linspace(0,1,n);y=x[:-n].copy();y[:n]=x[:n]*np.sqrt(t)+x[-n:]*np.sqrt(1-t);return y
def ir(T,lo=120,hi=4200):
    n=int(T*SR);return bp(rng.standard_normal(n)*np.exp(-6.9*np.arange(n)/n),lo,hi)
def rev(x,T,w):
    i=ir(T);i/=np.sqrt((i**2).sum());y=np.zeros(len(x)+len(i)-1);y[:len(x)]=x;return y+w*fftconvolve(x,i)
def save(n,x,br=64):
    x=np.clip(x,-1,1);wavfile.write('/tmp/s.wav',SR,(x*32767).astype(np.int16));subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/s.wav','-ac','1','-b:a',f'{br}k',f'assets/snd/{n}.mp3'],check=True);print(n,round(len(x)/SR,2),os.path.getsize(f'assets/snd/{n}.mp3')//1000,'KB')
def onsets(x,k,gap=.35,pre=.012,ln=.34):
    e=np.convolve(abs(bp(x,150)),np.ones(200)/200,'same');o=[]
    for i in np.argsort(-e):
        if all(abs(i-j)>gap*SR for j in o): o.append(i)
        if len(o)>=k:break
    r=[]
    for i in o:
        s=i-int(.04*SR);w=e[max(0,s):i+1];a=max(0,s)+int(np.argmax(w>w.max()*.25))-int(pre*SR);seg=x[max(0,a):max(0,a)+int(ln*SR)]
        if len(seg)>int(.2*SR): r.append(fade(nm(seg),.003,.12))
    return r
# steps on concrete, recorded in a real factory hall
st=onsets(ld(E+'1-155858-A-25.wav'),5)+onsets(ld(E+'1-155858-C-25.wav'),3)
for i,s in enumerate(st[:6]): save(f'step{i}',nm(bp(s,60,9000)))
wet=onsets(ld(E+'1-51147-A-25.wav'),4)
for i,s in enumerate(wet[:2]): save(f'wet{i}',nm(s,.7))
# monster: the same feet, pitched down and dragged
dr=bp(ld(E+'3-94343-A-25.wav'),80,3000)
for i in range(3):
    s=pit(st[i],.55);d=dr[int((.6+i*.9)*SR):][:int(.7*SR)];n=max(len(s),len(d));y=np.zeros(n);y[:len(s)]+=nm(s);y[:len(d)]+=nm(d)*.35*np.hanning(len(d));save(f'mstep{i}',nm(fade(y,.003,.1)))
w=ld(E+'5-261464-A-23.wav');w=nm(w);g=pit(w,.62);save('mbreath',nm(rev(np.tanh(bp(g,50,3500)*3),1.2,.25),.9)[:int(6*SR)],72)
c=ld(E+'1-51805-A-33.wav');c=pit(nm(c),.42);t=np.arange(len(c))/SR;c=np.tanh(c*2.2)*(1+.5*np.sin(2*np.pi*31*t));b=pit(nm(ld(E+'4-185575-A-20.wav')),.33)[:len(c)];y=c.copy();y[:len(b)]+=bp(b,60,1500)*.6;save('mcry',nm(rev(y[int(1.6*SR):int(6*SR)],2.6,.5),.95)[:int(6.5*SR)],72)
save('mcreak0',nm(rev(pit(nm(ld(E+'3-103401-A-33.wav')),.6)[:int(3*SR)],1.6,.3),.8))
# mother and kids
save('mum_fear',loop(nm(bp(ld(E+'3-112557-A-23.wav'),120,7000),.9),.4))
save('mum_run',loop(nm(bp(ld(E+'5-235593-A-23.wav'),120,7000),.9),.4))
k=ld(E+'3-151081-A-20.wav');save('kid_whine',nm(fade(bp(k[int(.5*SR):int(1.75*SR)],150,6500),.05,.2),.8));save('kid_cry',nm(fade(bp(k[int(2.7*SR):int(4.9*SR)],150,6500),.05,.25),.9))
k=ld(E+'4-185575-A-20.wav');save('kid_cry2',nm(fade(bp(k[int(1.5*SR):int(3.3*SR)],150,6500),.05,.25),.9))
# the place
d=ld(E+'5-262641-A-15.wav');save('drips',loop(nm(rev(bp(d,150),2.4,.35),.8)[:int(6.5*SR)],.8))
n=int(12*SR);t=np.arange(n)/SR;v=pit(nm(ld(E+'5-141683-A-35.wav')),.35);v=np.tile(v,3)[:n];rm=bp(rng.standard_normal(n),30,190)*.5+bp(v,30,260)*.8;rm+=.05*np.sin(2*np.pi*60*t)+.03*np.sin(2*np.pi*120*t);rm*=1+.25*np.sin(2*np.pi*t/6);save('room',loop(nm(rm,.7),1.5),56)
n=int(3*SR);t=np.arange(n)/SR;bz=np.sign(np.sin(2*np.pi*120*t))*.3+np.sin(2*np.pi*240*t)*.2;bz=bp(bz,300,6000)*(1+.3*bp(rng.standard_normal(n),None,20)*8)+bp(rng.standard_normal(n),2500,7000)*.05;save('buzz',loop(nm(bz,.6),.3),48)
# stroller: rubber on concrete plus a loose rattle, seamless
n=int(5*SR);r=bp(rng.standard_normal(n),70,900)*.8+bp(rng.standard_normal(n),1200,3500)*.12;rt=nm(ld(K+'mechanical/mechanical-ratchet-light.wav') if os.path.exists(K+'mechanical/mechanical-ratchet-light.wav') else st[0])
for i in range(26):
    p=int(rng.uniform(0,4.3)*SR);s=pit(rt[:int(.12*SR)],rng.uniform(.8,1.5));s=fade(s,.002,.03)*rng.uniform(.05,.25)
    r[p:p+len(s)]+=s[:len(r)-p]
save('wheels',loop(nm(r,.7),.5))
sq=pit(nm(ld(E+'1-51805-A-33.wav')),2.1);save('squeak',nm(fade(sq[int(.35*SR):int(.85*SR)],.03,.1),.5))
# machinery
h=ld(E+'2-125520-A-43.wav');e=abs(h)>.3*abs(h).max();i=np.argmax(e);hh=fade(nm(h[i:i+int(.42*SR)]),.01,.05);al=np.zeros(int(.84*SR));al[:len(hh)]=hh;save('alarm',rev(nm(al,.8),.5,.12)[:int(.84*SR)])
rh=ld(K+'mechanical/mechanical-ratchet-heavy.wav');n=int(4*SR);s=np.zeros(n);p=0
while p<n-SR//4:
    q=pit(rh[:int(.3*SR)],rng.uniform(.45,.62));q=fade(q,.002,.05);m=min(len(q),n-p);s[p:p+m]+=q[:m]*rng.uniform(.6,1);p+=int(rng.uniform(.13,.17)*SR)
en=np.tile(pit(nm(ld(E+'4-186935-A-44.wav')),.8),2)[:n];s=nm(s,.7)+bp(en,40,900)*.45+bp(rng.standard_normal(n),200,1500)*.05;save('shutter',loop(nm(rev(s,1.2,.25)[:n],.9),.4),72)
def kk(a,b):
    import glob;f=glob.glob(f'raw/sfx/package/audio/**/{a}.wav',recursive=True);assert f,a;save(b,nm(ld(f[0]),.9))
for a,b in [('mechanical-switch-heavy','breaker'),('mechanical-latch-heavy','latch'),('click-toggle-firm','torch'),('impact-heavy-hard','bang'),('cinematic-metal-massive','sting'),('digital-power-down','powerdown'),('impact-deep-firm','thud'),('foley-fabric-slide','cloth'),('mechanical-lock-light','pick')]: kk(a,b)
# tension bed: bowed-metal cluster, loops, faded in by code
n=int(16*SR);t=np.arange(n)/SR;y=np.zeros(n)
for f,a in [(46.2,1),(49,.8),(69.3,.5),(92.6,.3),(98.1,.3),(311,.05),(329,.05),(466,.03),(494,.03)]: y+=a*np.sin(2*np.pi*f*t+3*np.sin(2*np.pi*.13*t+f))*(1+.6*np.sin(2*np.pi*(round(f*.01*16)/16+1/16)*t+f))
y+=bp(rng.standard_normal(n),60,240)*.6;save('dread',loop(nm(y,.8),2),64)
hb=np.zeros(int(1.0*SR));tt=np.arange(int(.16*SR))/SR
for p,a in [(.02,1),(.27,.7)]: hb[int(p*SR):int(p*SR)+len(tt)]+=a*np.sin(2*np.pi*(58-90*tt)*tt)*np.exp(-tt*26)
save('heart',nm(hb,.9))
