# child sounds (CC0 recordings) and the mother's hum (synthesised, Brahms' Lullaby, 1868)
src=open('tools/sounds.py').read();i=src.index('# steps on concrete');exec(src[:i])
g=lambda n:nm(ld(E+n+'.wav'));cut=lambda x,a,b:x[int(a*SR):int(b*SR)]
a=g('1-187207-A-20');b=g('2-66637-A-20');h=g('2-151079-A-20');l=g('4-164243-A-26')
save('kid_want',nm(fade(np.concatenate([fade(bp(cut(a,2.85,3.6),150,6500),.03,.12),np.zeros(int(.12*SR)),fade(bp(pit(cut(a,2.85,3.6),1.06),150,6500),.03,.15)*.85]),.02,.1),.8))
save('kid_up',nm(fade(bp(pit(cut(b,.8,1.52),.94),150,6500),.03,.2),.8))
save('kid_no',nm(fade(bp(pit(cut(a,.48,1.36),1.08),150,7000),.01,.15),.85))
n=cut(b,2.3,2.62);save('kid_scared',nm(np.concatenate([fade(bp(n,200,5000),.04,.1),np.zeros(int(.1*SR)),fade(bp(pit(n,1.1),200,5000),.04,.12)*.8,np.zeros(int(.14*SR)),fade(bp(n,200,5000),.04,.12)*.6]),.7))
save('kid_yes',nm(fade(bp(cut(l,.99,1.75),200,8000),.02,.2),.75))
d=g('3-133977-A-29');e=np.convolve(abs(d),np.ones(800)/800,'same');p=int(np.argmax(e));save('sip',nm(fade(d[max(0,p-int(.25*SR)):p+int(.7*SR)],.02,.15),.8))
c=g('3-169907-A-29');e=np.convolve(abs(c),np.ones(800)/800,'same');p=int(np.argmax(e));save('crunch',nm(fade(c[max(0,p-int(.2*SR)):p+int(.8*SR)],.02,.15),.8))
# hum: glottal pulse through closed-mouth resonances, breath, slow vibrato, portamento
B=.62;M=[(64,.5),(64,.5),(67,2),(64,.5),(64,.5),(67,2),(64,.5),(67,.5),(72,1),(71,1.5),(69,.5),(69,1),(67,1),(62,.5),(64,.5),(65,1),(62,1),(62,.5),(64,.5),(65,2),(62,.5),(65,.5),(71,.5),(69,.5),(67,1),(71,1),(72,2.5)]
f=[];amp=[]
for m,q in M:
    n=int(q*B*SR);f+=[440*2**((m-12-69+5)/12)]*n;x=np.ones(n);k=int(.05*SR);x[-k:]*=np.linspace(1,.45,k);x[:k]*=np.linspace(.45,1,k);amp+=list(x)
f=np.array(f);amp=np.array(amp);k=int(.07*SR);f=np.convolve(np.pad(f,k,'edge'),np.ones(k)/k,'same')[k:-k];t=np.arange(len(f))/SR
f*=1+.006*np.sin(2*np.pi*5.1*t)*np.clip(np.sin(2*np.pi*.4*t)+.6,0,1)+.0025*bp(rng.standard_normal(len(t)),None,6)*20
ph=2*np.pi*np.cumsum(f)/SR;y=sum(np.sin(k*ph+k)*a for k,a in zip(range(1,9),[1,.42,.16,.09,.05,.03,.015,.01]));y+=bp(rng.standard_normal(len(t)),900,4500)*.035;y=bp(y*amp,120,2600)
save('hum',loop(nm(rev(y,.7,.12),.75)[:len(y)],.4),64)
# two more hums: "Ah vous dirai-je, maman" (1761) and the Brahms tune again, slower, lower and starting from its second half
def hum(M,B,tr):
    f=[];amp=[]
    for m,q in M:
        n=int(q*B*SR);f+=[440*2**((m-12-69+tr)/12)]*n;x=np.ones(n);k=int(.05*SR);x[-k:]*=np.linspace(1,.45,k);x[:k]*=np.linspace(.45,1,k);amp+=list(x)
    f=np.array(f);amp=np.array(amp);k=int(.07*SR);f=np.convolve(np.pad(f,k,'edge'),np.ones(k)/k,'same')[k:-k];t=np.arange(len(f))/SR
    f*=1+.006*np.sin(2*np.pi*4.9*t)*np.clip(np.sin(2*np.pi*.37*t)+.6,0,1)+.0025*bp(rng.standard_normal(len(t)),None,6)*20
    ph=2*np.pi*np.cumsum(f)/SR;y=sum(np.sin(k*ph+k)*a for k,a in zip(range(1,9),[1,.42,.16,.09,.05,.03,.015,.01]));y+=bp(rng.standard_normal(len(t)),900,4500)*.035;y=bp(y*amp,120,2600);return loop(nm(rev(y,.7,.12),.75)[:len(y)],.4)
A=[(60,1),(60,1),(67,1),(67,1),(69,1),(69,1),(67,2),(65,1),(65,1),(64,1),(64,1),(62,1),(62,1),(60,2)];Bb=[(67,1),(67,1),(65,1),(65,1),(64,1),(64,1),(62,2)]
save('hum.1',hum(A+Bb+Bb+A,.58,8),56);save('hum.2',hum(M[13:]+M[:13],.69,3),56)
