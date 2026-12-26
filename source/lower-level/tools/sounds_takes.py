# More takes of everything that repeats. Every recording is CC0 (raw/esc/cc0.json lists them, sfx-brain kit is CC0). name.1, name.2 ... sit beside name.
import json,glob,sys
src=open('tools/sounds.py').read();i=src.index('# steps on concrete');exec(src[:i])
CC=json.load(open('raw/esc/cc0.json'));kit={os.path.basename(f)[:-4]:f for f in glob.glob('raw/sfx/package/audio/**/*.wav',recursive=True)}
g=lambda f:nm(ld(E+f));kt=lambda n:nm(ld(kit[n]),.9)
def ref(n):
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'assets/snd/{n}.mp3','-ar',str(SR),'-ac','1','/tmp/r.wav'],check=True);r,x=wavfile.read('/tmp/r.wav');return x/32768
def loud(x):
    e=np.sqrt(np.convolve(x**2,np.ones(1600)/1600,'same'));return np.sqrt((e[e>e.max()*.3]**2).mean())+1e-9
def like(x,n):  # as loud as the take the mix was set with
    return np.tanh(x*loud(ref(n))/loud(x)*1.02)*.97 if abs(x).max()*loud(ref(n))/loud(x)>.97 else x*loud(ref(n))/loud(x)
cnt={}
_f=fade
def fade(x,a=.005,b=.03):return _f(x,min(a,len(x)/SR*.2),min(b,len(x)/SR*.4))
def take(n,x,br=56,base=None):
    k=cnt[n]=cnt.get(n,0)+1;save(f'{n}.{k}',like(fade(x,.006,.06),base or n),br)
def feat(x):
    S=abs(np.fft.rfft(x*np.hanning(len(x))))**2;f=np.fft.rfftfreq(len(x),1/SR);b=(f>120)&(f<9000);c=np.exp((np.log(f[b])*S[b]).sum()/S[b].sum())
    a=x[len(x)//4:len(x)//4+8192];a=a-a.mean();r=np.correlate(a,a,'full')[len(a)-1:];lo,hi=int(SR/900),int(SR/180);p=lo+int(np.argmax(r[lo:hi]));return len(x)/SR,c,SR/p,r[p]/(r[0]+1e-9)
def cries(files,lo=.3,hi=3.2):
    o=[]
    for f in files:
        x=bp(g(f),150,7500);e=np.sqrt(np.convolve(x**2,np.ones(1280)/1280,'same'));on=e>e.max()*.13;j=np.flatnonzero(np.diff(np.r_[0,on.astype(int),0]));a=list(zip(j[::2],j[1::2]));m=[]
        for s,t in a:
            if m and s-m[-1][1]<.07*SR:m[-1][1]=t
            else:m.append([s,t])
        for s,t in m:
            if lo<(t-s)/SR<hi*1.6 and e[s:t].max()>.05:
                y=x[max(0,s-int(.03*SR)):min(t,s+int(hi*SR))+int(.05*SR)];o.append((f,y,feat(y),e[s:t].max()))
    return o
# ---- the children. Every cry is cut at its own breath, then sorted by how close it is to the first take of each kind. One recording never plays two kinds.
C=[c for c in cries(CC['crying_baby']) if c[2][3]>.35];print('cries',len(C));used=set()
kinds={'kid_want':(.35,1.0),'kid_up':(.45,1.0),'kid_no':(.55,1.3),'kid_cry':(1.2,2.6),'kid_cry2':(1.2,2.8),'kid_whine':(.7,1.6)};R={k:feat(ref(k)) for k in kinds}
for rd in range(6):
    for k,(a,b) in kinds.items():
        r=R[k];best=None
        for i,c in enumerate(C):
            if i in used or not a<=c[2][0]<=b:continue
            d=abs(np.log(c[2][1]/r[1]))*1.2+abs(np.log(c[2][2]/r[2]))+(.25 if any(C[u][0]==c[0] and K==k for u,K in used_by) else 0) if (used_by:=globals().setdefault('used_by',[])) is not None else 0
            if best is None or d<best[0]:best=(d,i)
        if best and best[0]<1.6:
            i=best[1];used.add(i);used_by.append((i,k));y=C[i][1]
            if k=='kid_want':y=np.concatenate([fade(y,.02,.1),np.zeros(int((.08+.1*rng.random())*SR)),fade(pit(y[:int(.8*len(y))],1.03+.06*rng.random()),.02,.12)*.85])   # a small double ask, like the first take
            take(k,y)
q=[c for c in cries(CC['crying_baby'],.16,.5) if c[3]<.6];rng.shuffle(q) if 0 else None
for k in range(4):  # short scared breaths
    y=[bp(q[(k*5+j)%len(q)][1],200,5000)*(1-.22*j) for j in range(3)];take('kid_scared',np.concatenate([np.r_[fade(v,.03,.08),np.zeros(int((.07+.1*rng.random())*SR))] for v in y])[:int(1.3*SR)])
L=[c for c in cries([f for f in CC['laughing']],.35,1.2) if feat(c[1])[2]>240 and feat(c[1])[3]>.3];L.sort(key=lambda c:-c[2][2]);seen=[]
for c in L:
    if len(seen)>=5:break
    if seen.count(c[0])<2:seen.append(c[0]);take('kid_yes',c[1])
# ---- her
B=[f for f in CC['breathing']]
def hot(x,ln):  # loudest stretch
    e=np.convolve(abs(x),np.ones(int(ln*SR))/ln/SR,'valid');i=int(np.argmax(e));return x[i:i+int(ln*SR)]
for f in ('5-234335-A-23.wav','3-166125-A-23.wav','4-205526-B-23.wav'):take('mum_fear',loop(nm(bp(g(f),120,7000),.9),.4))
for f in ('1-30709-C-23.wav','1-30709-B-23.wav','5-232816-A-23.wav'):take('mum_run',loop(nm(bp(g(f),120,7000),.9),.4))
# ---- feet
s=[x for f in CC['footsteps'] if '155858' in f for x in onsets(g(f),7)];[take('step0',bp(x,60,9000),48) for x in s[8:22]]
s=[x for f in ('1-51147-A-25.wav','5-51149-A-25.wav') for x in onsets(g(f),5)];[take('wet0',x,48) for x in s[2:8]]
s=[x for f in ('4-198962-B-25.wav','4-117630-A-25.wav','1-155858-D-25.wav') for x in onsets(g(f),4)];d=[bp(g(f),80,3000) for f in ('3-94342-A-25.wav','3-94344-A-25.wav')]
for k,x in enumerate(s[:9]):
    x=pit(x,.5+.12*rng.random());y=d[k%2][int((.3+.45*k)*SR):][:int(.7*SR)];n=max(len(x),len(y));z=np.zeros(n);z[:len(x)]+=nm(x);z[:len(y)]+=nm(y)*.35*np.hanning(len(y));take('mstep0',z)
# ---- it
for f,k in (('4-207116-A-23.wav',.58),('3-108160-A-23.wav',.55),('2-95567-A-23.wav',.6)):take('mbreath',nm(rev(np.tanh(bp(pit(g(f),k),50,3500)*3),1.2,.25))[:int(6*SR)],56)
cr=sorted(CC['door_wood_creaks'],key=lambda f:-feat(g(f))[3])
for k,f in enumerate([f for f in cr if f!='1-51805-A-33.wav'][:5]):
    c=hot(pit(g(f),.40+.05*rng.random()),4.2);t=np.arange(len(c))/SR;y=np.tanh(nm(c)*2.2)*(1+.5*np.sin(2*np.pi*(27+4*k)*t));b=pit(g(CC['crying_baby'][k*3+1]),.33);b=hot(bp(b,60,1500),4.2)[:len(y)];y[:len(b)]+=nm(b)*.6;take('mcry',nm(rev(y,2.6,.5),.95)[:int(4.6*SR)],56)
for f in cr[6:10]:take('mcreak0',rev(hot(pit(g(f),.6),2.8),1.6,.3)[:int(4*SR)])
for f in cr[1:5]:take('squeak',hot(pit(g(f),2.0),.5))
# ---- animals
P=[x for f in CC['pig'] for x in [hot(g(f),.95)]];[take('pig0',x) for x in P[4:14]]
for f in CC['pig'][5:9]:take('pigscream',nm(rev(np.tanh(pit(hot(g(f),2.2),.62)*2.6),1.8,.35))[:int(3.6*SR)])
for f in CC['pig'][9:12]:take('pigbreath',loop(nm(np.tanh(bp(pit(hot(g(f),3.2),.6),60,3000)*2)),.4))
D=[f for f in CC['dog']];[take('bark0',hot(g(f),.7)) for f in D[4:13]]
for f in D[13:17]:take('dogscream',nm(rev(np.tanh(pit(hot(g(f),1.9),.52)*2.8),1.8,.35))[:int(3.6*SR)])
for k in range(4):take('bughurt',pit(ref('bughurt'),.78+.13*k+.05*(k>1)))
# ---- eating, drinking
dr=[f for f in CC['drinking_sipping']];[take('sip',hot(g(f),.85)) for f in ('4-188191-C-29.wav','4-188191-B-29.wav','5-243036-A-29.wav','5-207836-A-29.wav','4-194808-A-29.wav')]
x=g('3-169907-A-29.wav')
for a in (0,.9,1.75,3.2,4.0):
    y=x[int(a*SR):int((a+.95)*SR)]
    if len(y)>.8*SR:take('crunch',y)
# ---- things
def fam(n,L,lo=None,hi=None):
    for q in L:
        k,p=(q if isinstance(q,tuple) else (q,1));x=kt(k);take(n,bp(pit(x,p),lo,hi) if lo or hi else pit(x,p))
fam('thud',['impact-deep-soft','impact-medium-firm',('impact-heavy-soft',.8),('impact-deep-firm',.88),('impact-medium-soft',.8)]);fam('bang',['impact-heavy-firm',('impact-heavy-hard',.9),('impact-deep-hard',1)])
fam('cloth',['foley-fabric-touch',('foley-fabric-slide',1.12),('foley-fabric-slide',.88),('foley-fabric-touch',.85)]);fam('latch',['mechanical-latch-light',('mechanical-latch-heavy',.9),'mechanical-lock-heavy',('mechanical-latch-light',.85)])
fam('breaker',[('mechanical-switch-heavy',.92),('mechanical-switch-heavy',1.08),('mechanical-lock-heavy',.9)]);fam('torch',['click-toggle-on-firm','click-toggle-off-firm','click-toggle-medium','click-button-medium']);fam('pick',['mechanical-lock-light' ,('mechanical-latch-light',1.1),('mechanical-lock-light',.9)][1:])
fam('swing',['whoosh-fast-soft','whoosh-fast-medium','swish-medium','swish-hard']);fam('smack',['impact-medium-hard','impact-light-hard',('impact-medium-hard',.88),('impact-light-hard',.8)]);fam('sting',[('cinematic-metal-massive',.93),'cinematic-metal-big',('cinematic-metal-big',.88)])
for k,(a,p) in enumerate((('impact-light-firm',1.1),('mechanical-latch-light',1.25),('impact-light-hard',1.2))):x=kt(a);save('fusein'+(f'.{k}' if k else ''),nm(pit(x,p),.6))
for k,(a,p) in enumerate((('click-snap-firm',.8),('click-snap-medium',.75),('click-clip-firm',.8))):x=kt(a);save('fuseout'+(f'.{k}' if k else ''),nm(pit(x,p),.55))
for f in ('foley-plastic-slide','swipe-fast-firm','foley-paper-slide'):pass
save('tape',nm(kt('props-tape'),.7));take('tape',pit(kt('props-tape'),1.12));take('tape',pit(kt('props-tape'),.9))
KN=[x for f in CC['door_wood_knock'][:12] for x in onsets(g(f),2,ln=.6)];[take('pound',rev(pit(nm(x),.55+.1*rng.random()),.8,.3)[:int(1.3*SR)]) for x in KN[:8]]
G2=[f for f in CC['glass_breaking']];[take('shatter',hot(g(f),2.6)) for f in G2[4:8]];[take('crack0',hot(bp(g(f),700),.45)) for f in G2[8:14]];[take('crash',nm(rev(hot(pit(g(f),.6),1.6),1.2,.3))) for f in G2[14:16]]
for f in ('5-261464-A-23.wav',):pass
W=[f for f in CC['water_drops']];[take('drips',loop(nm(rev(bp(g(f),150),2.4,.35),.8)[:int(6*SR)],.8)) for f in W[3:6]]
# buzz of the tubes, second machine
print(cnt)
