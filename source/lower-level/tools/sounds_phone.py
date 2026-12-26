# phone alarm (four quick pips, small-speaker band), buzz on a table, key tick
src=open('tools/sounds.py').read();i=src.index('# steps on concrete');exec(src[:i])
def pip(f,d):
    n=int(d*SR);t=np.arange(n)/SR;y=np.sin(2*np.pi*f*t)+.45*np.sign(np.sin(2*np.pi*f*t))*.6+.3*np.sin(2*np.pi*f*2*t+.3);e=np.minimum(1,t/.003)*np.minimum(1,(d-t)/.012);return y*e
n=int(1.0*SR);y=np.zeros(n)
for k in range(4):
    p=int(k*.125*SR);x=pip(2093 if k%2==0 else 2637,.085);y[p:p+len(x)]+=x
save('ring',nm(bp(y,700,9000),.8))
n=int(.95*SR);y=np.zeros(n);rs=np.random.RandomState(3)
for a in(0,.42):
    m=int(.3*SR);t=np.arange(m)/SR;f=168+6*np.sin(t*31);x=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.6+rs.randn(m)*.12*(np.sin(2*np.pi*168*t)>0);x*=np.minimum(1,t/.025)*np.minimum(1,(.3-t)/.05);p=int(a*SR);y[p:p+m]+=x
save('buzz2',nm(bp(y,110,2400),.6))
n=int(.05*SR);t=np.arange(n)/SR;save('tick',nm(np.sin(2*np.pi*1500*t)*np.exp(-t*160)+rs.randn(n)*np.exp(-t*700)*.5,.4))
