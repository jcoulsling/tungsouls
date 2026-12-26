src=open('tools/sounds.py').read();i=src.index('# steps on concrete');exec(src[:i])
n=int(2.6*SR);t=np.arange(n)/SR;b=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,a,k in[(784,1,2.2),(1571,.5,3.4),(2360,.22,5),(3190,.12,7)]);b[:60]*=np.linspace(0,1,60);save('ding',nm(rev(b,1.6,.3)[:n],.6))
# the dark room: slowed breath played backwards, pig throat, metal being dragged, a far knock
n=int(13*SR);y=np.zeros(n)
def put(x,at,g):
    p=int(at*SR);m=min(len(x),n-p);y[p:p+m]+=x[:m]*g
br=nm(ld(E+'5-261464-A-23.wav'));put(fade(pit(br,.42)[::-1],.4,.6),0,.55);put(fade(pit(br,.5)[::-1],.4,.6),6.8,.5)
pg=nm(ld(E+'1-208757-A-2.wav'));put(fade(np.tanh(pit(pg,.33)*2),.2,.6),2.2,.4);put(fade(np.tanh(pit(pg,.4)[::-1]*2),.3,.6),8.6,.35)
dr=bp(ld(E+'3-94343-A-25.wav'),200,3500);put(fade(pit(nm(dr),.6),.3,.5),4.4,.3);dc=nm(ld(E+'3-103401-A-33.wav'));put(fade(pit(dc,.55)[:int(3.5*SR)],.2,.6),9.4,.35)
k=nm(ld(K+'impacts/impact-deep-soft.wav'));[put(k,a,.5) for a in(3.6,3.95,10.8)]
save('dark',loop(nm(rev(y,2.6,.7)[:n],.85),1.0),64)
